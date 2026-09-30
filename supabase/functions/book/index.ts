/**
 * POST /functions/v1/book — запись клиента.
 * 1) проверка ввода (zod); 2) повтор с тем же ключом идемпотентности → та же запись;
 * 3) проверка времени по графику и занятости (общий модуль slots);
 * 4) неделимая вставка RPC create_booking — пересечения отсекает exclusion constraint базы.
 */
import { createBookingSchema } from "../_shared/core/booking.ts";
import { bookingPublicFromRow, type BookingRow } from "../_shared/core/rows.ts";
import { checkSlot, localDate, nextDate, zonedInstant } from "../_shared/core/slots.ts";
import { activeBoxIds, loadBusy, loadStudio, serviceClient, slotRules } from "../_shared/server/db.ts";
import { clientKey, handler, HttpError, json, parseBody } from "../_shared/server/http.ts";
import { LIMITS, recentCount, recordUsage } from "../_shared/server/limits.ts";

Deno.serve(
  handler(async (req) => {
    const input = await parseBody(req, createBookingSchema);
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

    const key = await clientKey(req, studio.id);
    if ((await recentCount(db, studio.id, "booking", key)) >= LIMITS.bookingPer10Min) {
      throw new HttpError(429, "rate_limited", "Слишком много записей подряд. Позвоните в студию.");
    }

    const [byPhone, lastHour] = await Promise.all([
      db
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("studio_id", studio.id)
        .eq("customer_phone", input.phone)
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
        p_comment: input.comment ?? "",
        p_idempotency_key: input.idempotencyKey,
        p_source: "online",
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
