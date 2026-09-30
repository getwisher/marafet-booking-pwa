/**
 * POST /functions/v1/slots
 *   { studioSlug, serviceId, date }            → слоты дня (занятые отмечены)
 *   { studioSlug, serviceId, mode: "days" }    → по дням горизонта: работает ли студия, есть ли свободное время,
 *                                                и сразу окна каждого рабочего дня (один запрос вместо двух)
 *   { studioSlug, serviceId, mode: "nearest" } → ближайшие свободные окна
 */
import { z } from "zod";
import { findNearestSlots, getDaySlots, nextDate, upcomingDates, zonedInstant } from "../_shared/core/slots.ts";
import { activeBoxIds, loadBusy, loadStudio, serviceClient, slotRules } from "../_shared/server/db.ts";
import { handler, HttpError, json, parseBody } from "../_shared/server/http.ts";

const schema = z.object({
  studioSlug: z.string().min(2).max(60),
  serviceId: z.string().min(2).max(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mode: z.enum(["day", "days", "nearest"]).default("day"),
});

Deno.serve(
  handler(async (req) => {
    const body = await parseBody(req, schema);
    const db = serviceClient();
    const studio = await loadStudio(db, body.studioSlug);
    if (!studio) throw new HttpError(404, "studio_not_found");
    const service = studio.config.services.find((s) => s.id === body.serviceId && s.active && s.bookable);
    if (!service) throw new HttpError(404, "service_not_found");
    const rules = slotRules(studio.config);
    const now = new Date();
    const boxIds = activeBoxIds(studio.config);
    const tz = studio.config.timezone;

    if (body.mode === "day") {
      if (!body.date) throw new HttpError(422, "invalid", "date обязателен");
      const from = zonedInstant(body.date, "00:00", tz);
      const busy = await loadBusy(db, studio.id, from, zonedInstant(nextDate(body.date, 7), "00:00", tz));
      const slots = getDaySlots({ date: body.date, service, rules, boxIds, busy, now }).map(({ freeBoxIds: _f, ...s }) => s);
      return json(req, { slots });
    }

    const horizonEnd = zonedInstant(nextDate(body.date ?? new Date().toISOString().slice(0, 10), rules.horizonDays + 7), "00:00", tz);
    const busy = await loadBusy(db, studio.id, now, horizonEnd);
    if (body.mode === "nearest") {
      const list = findNearestSlots({ service, rules, boxIds, busy, now, fromDate: body.date, limit: 5 });
      return json(req, { slots: list.map((x) => ({ date: x.date, start: x.slot.start, time: x.slot.time })) });
    }
    const days = upcomingDates(now, rules).map((d) => {
      if (!d.open) return { ...d, free: 0 };
      const slots = getDaySlots({ date: d.date, service, rules, boxIds, busy, now }).map(({ freeBoxIds: _f, ...s }) => s);
      return { ...d, free: slots.filter((s) => s.available).length, slots };
    });
    return json(req, { days });
  }),
);
