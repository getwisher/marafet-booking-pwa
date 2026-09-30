/**
 * POST /functions/v1/assistant — помощник клиента.
 * Модель получает сведения только через инструменты (услуги, окна, информация о студии) —
 * записи и данные клиентов ей недоступны. Без ключа, при превышении лимитов или ошибке модели —
 * честный запасной режим по тем же данным.
 */
import { z } from "zod";
import {
  answerClientFallback,
  CLIENT_TOOLS,
  clientSystemPrompt,
  runClientTool,
  type AssistantAction,
  type AssistantReply,
  type ClientToolContext,
} from "../_shared/core/assistant.ts";
import { scrubPersonal } from "../_shared/core/privacy.ts";
import { safeHref } from "../_shared/core/studioSchema.ts";
import { findNearestSlots, nextDate, zonedInstant } from "../_shared/core/slots.ts";
import { activeBoxIds, loadBusy, loadStudio, serviceClient, slotRules } from "../_shared/server/db.ts";
import { clientKey, handler, HttpError, json, parseBody } from "../_shared/server/http.ts";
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
    const db = serviceClient();
    const studio = await loadStudio(db, body.studioSlug);
    if (!studio) throw new HttpError(404, "studio_not_found");
    const now = new Date();
    const c = studio.config;
    const rules = slotRules(c);

    const ctx: ClientToolContext = {
      studio: c,
      now,
      async nearestSlots(serviceId, fromDate, limit) {
        const service = c.services.find((s) => s.id === serviceId && s.active && s.bookable);
        if (!service) return [];
        const until = zonedInstant(nextDate(fromDate ?? now.toISOString().slice(0, 10), rules.horizonDays + 7), "00:00", c.timezone);
        const busy = await loadBusy(db, studio.id, now, until);
        return findNearestSlots({ service, rules, boxIds: activeBoxIds(c), busy, now, fromDate, limit }).map((x) => ({
          date: x.date,
          start: x.slot.start,
          time: x.slot.time,
        }));
      },
    };

    const question = body.messages.filter((m) => m.role === "user").at(-1)!.content;
    const key = await clientKey(req, studio.id);
    const fallback = async (reason: AssistantReply["fallbackReason"]) => json(req, { reply: await answerClientFallback(question, ctx, reason) });

    if (!llmConfig()) return fallback("no-key");
    if ((await recentCount(db, studio.id, "client", key)) >= LIMITS.clientPer10Min) return fallback("rate-limit");
    if ((await tokensToday(db, studio.id)) >= LIMITS.dailyTokensPerStudio) return fallback("budget");

    try {
      const result = await runToolChat({
        system: clientSystemPrompt(c, now),
        // телефон/почту/госномер клиент мог написать в чат — в модель они не уходят
        messages: body.messages.map((m) => ({ ...m, content: scrubPersonal(m.content) })),
        tools: CLIENT_TOOLS,
        exec: (name, args) => runClientTool(name, args, ctx),
      });
      await recordUsage(db, studio.id, "client", key, result.tokens);
      if (!result.text) return fallback("error");
      const actions: AssistantAction[] = [];
      const slotCall = result.toolCalls.findLast((t) => t.name === "find_free_slots");
      const slots = (slotCall?.result as { slots?: { start: string }[] } | undefined)?.slots;
      const serviceId = (slotCall && c.services.find((s) => s.name === (slotCall.result as { service?: string }).service)?.id) || undefined;
      if (slots?.length && serviceId) actions.push({ kind: "book", label: "Выбрать время и записаться", serviceId, start: slots[0].start });
      actions.push({ kind: "call", label: "Позвонить", href: `tel:${c.contacts.phoneE164}` });
      const vk = safeHref(c.contacts.vkMessage ?? c.contacts.vk);
      if (vk) actions.push({ kind: "vk", label: "Написать в VK", href: vk });
      const reply: AssistantReply = { text: result.text, actions, suggestions: [], mode: "ai" };
      return json(req, { reply });
    } catch (e) {
      console.error("assistant llm error", e);
      return fallback("error");
    }
  }),
);
