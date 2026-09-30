/**
 * POST /functions/v1/owner-assistant — помощник владельца. Требует вход владельца (JWT).
 * Инструменты только читают записи и оплаты ЕГО студии; менять данные помощник не может.
 */
import { z } from "zod";
import {
  answerOwnerFallback,
  OWNER_TOOLS,
  ownerSystemPrompt,
  runOwnerTool,
  type AssistantReply,
  type OwnerToolContext,
} from "../_shared/core/assistant.ts";
import { Pseudonyms, scrubPersonal } from "../_shared/core/privacy.ts";
import { bookingFullFromRow, paymentFromRow, type BookingRow, type PaymentRow } from "../_shared/core/rows.ts";
import { loadStudio, serviceClient, userClient } from "../_shared/server/db.ts";
import { handler, HttpError, json, parseBody } from "../_shared/server/http.ts";
import { LIMITS, recentCount, recordUsage, tokensToday } from "../_shared/server/limits.ts";
import { llmConfig, runToolChat } from "../_shared/server/llm.ts";

const schema = z.object({
  studioSlug: z.string().min(2).max(60),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(600) }))
    .min(1)
    .max(12),
});

Deno.serve(
  handler(async (req) => {
    const body = await parseBody(req, schema);
    const { data: auth } = await userClient(req).auth.getUser();
    if (!auth.user) throw new HttpError(401, "unauthorized");
    const db = serviceClient();
    const studio = await loadStudio(db, body.studioSlug);
    if (!studio) throw new HttpError(404, "studio_not_found");
    const member = await db.from("studio_members").select("user_id").eq("studio_id", studio.id).eq("user_id", auth.user.id).maybeSingle();
    if (!member.data) throw new HttpError(403, "forbidden");

    const tz = studio.config.timezone;
    const ctx: OwnerToolContext = {
      timezone: tz,
      now: new Date(),
      async bookings(from, to) {
        const b = await db.from("bookings").select("*").eq("studio_id", studio.id).gte("starts_at", from).lt("starts_at", to).order("starts_at").returns<BookingRow[]>();
        if (b.error) throw b.error;
        const ids = (b.data ?? []).map((r) => r.id);
        // оплаты только этих записей, а не всей истории студии
        const p = ids.length ? await db.from("payments").select("*").in("booking_id", ids).returns<PaymentRow[]>() : { data: [], error: null };
        if (p.error) throw p.error;
        return (b.data ?? []).map((r) => bookingFullFromRow(r, body.studioSlug, p.data ?? []));
      },
      async payments(from, to) {
        const { data, error } = await db.from("payments").select("*").eq("studio_id", studio.id).gte("created_at", from).lt("created_at", to).returns<PaymentRow[]>();
        if (error) throw error;
        return (data ?? []).map(paymentFromRow);
      },
    };

    const question = body.messages.filter((m) => m.role === "user").at(-1)!.content;
    const key = auth.user.id;
    // имена клиентов — метками: в модель уходят только метки; у записей из «сейфа» (РФ) имён тут нет вовсе,
    // их метки подставит браузер владельца. История диалога уже содержит настоящие имена — метим их заново
    const pseudonyms = new Pseudonyms();
    const around = (days: number) => new Date(ctx.now.getTime() + days * 864e5).toISOString();
    const known = await db.from("bookings").select("customer_name").eq("studio_id", studio.id).not("customer_name", "is", null).gte("starts_at", around(-92)).lt("starts_at", around(92));
    if (known.error) throw known.error;
    for (const r of known.data ?? []) pseudonyms.alias(r.customer_name as string);
    const finish = (reply: AssistantReply) => {
      const labels = pseudonyms.refLabels();
      return json(req, { reply: { ...reply, text: pseudonyms.restore(reply.text), ...(Object.keys(labels).length ? { labels } : {}) } satisfies AssistantReply });
    };
    const fallback = async (reason: AssistantReply["fallbackReason"]) => finish(await answerOwnerFallback(question, { ...ctx, pseudonyms }, reason));

    if (!llmConfig()) return fallback("no-key");
    if ((await recentCount(db, studio.id, "owner", key)) >= LIMITS.ownerPer10Min) return fallback("rate-limit");
    if ((await tokensToday(db, studio.id)) >= LIMITS.dailyTokensPerStudio) return fallback("budget");

    try {
      const result = await runToolChat({
        system: ownerSystemPrompt(studio.config.name, tz, ctx.now),
        messages: body.messages.map((m) => ({ ...m, content: pseudonyms.hide(scrubPersonal(m.content)) })),
        tools: OWNER_TOOLS,
        exec: (name, args) => runOwnerTool(name, args, { ...ctx, pseudonyms }),
      });
      await recordUsage(db, studio.id, "owner", key, result.tokens);
      if (!result.text) return fallback("error");
      return finish({ text: result.text, actions: [], suggestions: [], mode: "ai" });
    } catch (e) {
      console.error("owner assistant llm error", e);
      return fallback("error");
    }
  }),
);
