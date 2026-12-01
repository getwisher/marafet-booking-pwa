/**
 * POST /functions/v1/book — запись клиента.
 * 1) проверка ввода (zod); 2) повтор с тем же ключом идемпотентности → та же запись;
 * 3) проверка времени по графику и занятости (общий модуль slots);
 * 4) неделимая вставка RPC create_booking — пересечения отсекает exclusion constraint базы.
 *
 * С «сейфом» (секрет VAULT_SECRET задан): запись принимается только от «сейфа» в РФ (заголовок x-vault-secret),
 * без имени и телефона — со ссылкой contactRef и хэшем телефона. Прямая запись с контактами отклоняется,
 * чтобы персональные данные не попадали в базу за рубежом.
 *
 * Бесплатный тариф: не больше 30 онлайн-записей за календарный месяц студии (отменённые не считаются).
 */
import { z } from "zod";
import { createBookingSchema } from "../_shared/core/booking.ts";
import { limitMessage, limitReached, monthStart } from "../_shared/core/plan.ts";
import { resolvePromoId } from "../_shared/core/promos.ts";
import { scrubPersonal } from "../_shared/core/privacy.ts";
import { bookingPublicFromRow, type BookingRow } from "../_shared/core/rows.ts";
import { checkSlot, localDate, nextDate, zonedInstant } from "../_shared/core/slots.ts";
import { activeBoxIds, loadBusy, loadStudio, serviceClient, slotRules } from "../_shared/server/db.ts";
import { clientKey, handler, HttpError, json, parseBody } from "../_shared/server/http.ts";
import { LIMITS, recentCount, recordUsage } from "../_shared/server/limits.ts";

const VAULT_SECRET = Deno.env.get("VAULT_SECRET");

const vaultBookingSchema = z.object({
  studioSlug: z.string().min(2),
  serviceId: z.string().min(2),
  start: z.iso.datetime({ offset: true }),
  idempotencyKey: z.string().uuid(),
  car: z.string().trim().min(2).max(80),
  contactRef: z.string().uuid(),
  phoneHash: z.string().regex(/^[0-9a-f]{40}$/),
  promoId: z.string().max(41).optional(),
});

type Input = {
  studioSlug: string;
  serviceId: string;
  start: string;
  idempotencyKey: string;
  car: string;
  comment: string;
  name: string | null;
  phone: string | null;
  contactRef: string | null;
  phoneHash: string | null;
  promoId?: string;
};

async function readInput(req: Request): Promise<{ input: Input; key: string | null }> {
  if (!VAULT_SECRET) {
    const x = await parseBody(req, createBookingSchema);
    return { input: { ...x, comment: x.comment ?? "", car: scrubPersonal(x.car), contactRef: null, phoneHash: null }, key: null };
  }
  if (req.headers.get("x-vault-secret") !== VAULT_SECRET) throw new HttpError(403, "vault_only", "Запись принимается только через сервис записи");
  const x = await parseBody(req, vaultBookingSchema);
  return { input: { ...x, comment: "", name: null, phone: null }, key: req.headers.get("x-client-key") };
}

Deno.serve(
  handler(async (req) => {
    const { input, key: vaultKey } = await readInput(req);
    const db = serviceClient();
    const studio = await loadStudio(db, input.studioSlug);
    if (!studio) throw new HttpError(404, "studio_not_found");
    const cancelHours = studio.config.booking.cancelUntilHours;

    const existing = await db
      .from("bookings")
      .select("*")
      .eq("studio_id", studio.id)
      .eq("idempotency_key", input.idempotencyKey)
      .maybeSingle<BookingRow>();
    if (existing.data) return json(req, { booking: bookingPublicFromRow(existing.data, input.studioSlug, cancelHours) });

    const key = vaultKey ?? (await clientKey(req, studio.id));
    if ((await recentCount(db, studio.id, "booking", key)) >= LIMITS.bookingPer10Min) {
      throw new HttpError(429, "rate_limited", "Слишком много записей подряд. Позвоните в студию.");
    }

    const [byPhone, lastHour] = await Promise.all([
      db
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("studio_id", studio.id)
        .eq(input.phoneHash ? "phone_hash" : "customer_phone", (input.phoneHash ?? input.phone)!)
        .in("status", ["booked", "arrived"])
        .gte("starts_at", new Date().toISOString()),
      db
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("studio_id", studio.id)
        .eq("source", "online")
        .gte("created_at", new Date(Date.now() - 3_600_000).toISOString()),
    ]);
    if (byPhone.error) throw byPhone.error;
    if (lastHour.error) throw lastHour.error;
    if ((byPhone.count ?? 0) >= LIMITS.bookingActivePerPhone) {
      throw new HttpError(429, "too_many_active", "На этот номер уже есть несколько записей. Позвоните в студию — поможем.");
    }
    if ((lastHour.count ?? 0) >= LIMITS.bookingPerHourStudio) {
      throw new HttpError(429, "rate_limited", "Сейчас много записей подряд. Позвоните в студию.");
    }

    if (studio.config.plan === "free") {
      const month = await db
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("studio_id", studio.id)
        .eq("source", "online")
        .neq("status", "cancelled")
        .gte("created_at", monthStart(new Date(), studio.config.timezone).toISOString());
      if (month.error) throw month.error;
      if (limitReached("free", month.count ?? 0)) {
        throw new HttpError(403, "plan_limit", limitMessage(studio.config.contacts.phoneDisplay));
      }
    }

    const service = studio.config.services.find((s) => s.id === input.serviceId && s.active && s.bookable);
    if (!service) throw new HttpError(404, "service_not_found");
    const start = new Date(input.start);
    const tz = studio.config.timezone;
    const day = localDate(start, tz);
    const busy = await loadBusy(db, studio.id, zonedInstant(day, "00:00", tz), zonedInstant(nextDate(day, 7), "00:00", tz));
    const check = checkSlot({ service, rules: slotRules(studio.config), boxIds: activeBoxIds(studio.config), busy, now: new Date(), start });
    if (!check.ok) throw new HttpError(409, "slot_taken", `Время недоступно (${check.reason})`);

    const { data, error } = await db
      .rpc("create_booking", {
        p_studio: studio.id,
        p_service: service.id,
        p_box_ids: check.freeBoxIds,
        p_starts: start.toISOString(),
        p_finishes: check.finish.toISOString(),
        p_blocked_until: check.blockedUntil.toISOString(),
        p_name: input.name,
        p_phone: input.phone,
        p_car: input.car,
        p_comment: input.comment,
        p_idempotency_key: input.idempotencyKey,
        p_source: "online",
        p_contact_ref: input.contactRef,
        p_phone_hash: input.phoneHash,
        // метка акции — только действующая и относящаяся к этой услуге; иначе запись без метки
        p_promo_id: resolvePromoId(studio.config, input.promoId, service.id, new Date()),
      })
      .single<BookingRow>();
    if (error) {
      if (/slot_taken/.test(error.message)) throw new HttpError(409, "slot_taken", "Это время только что заняли");
      throw error;
    }
    await recordUsage(db, studio.id, "booking", key);
    return json(req, { booking: bookingPublicFromRow(data, input.studioSlug, cancelHours) }, 201);
  }),
);
