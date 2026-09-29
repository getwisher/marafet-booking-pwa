/**
 * POST /functions/v1/my-booking — клиент смотрит или отменяет свою запись по секретному токену
 * (он хранится только в браузере клиента). Регистрация не нужна.
 */
import { z } from "zod";
import { canClientCancel } from "../_shared/core/booking.ts";
import { bookingPublicFromRow, type BookingRow } from "../_shared/core/rows.ts";
import { loadStudio, serviceClient } from "../_shared/server/db.ts";
import { handler, HttpError, json, parseBody } from "../_shared/server/http.ts";

const schema = z.object({
  studioSlug: z.string().min(2).max(60),
  id: z.string().uuid(),
  token: z.string().uuid(),
  action: z.enum(["get", "cancel"]).default("get"),
});

Deno.serve(
  handler(async (req) => {
    const body = await parseBody(req, schema);
    const db = serviceClient();
    const studio = await loadStudio(db, body.studioSlug);
    if (!studio) throw new HttpError(404, "studio_not_found");
    const hours = studio.config.booking.cancelUntilHours;
    const { data, error } = await db
      .from("bookings")
      .select("*")
      .eq("studio_id", studio.id)
      .eq("id", body.id)
      .eq("access_token", body.token)
      .maybeSingle<BookingRow>();
    if (error) throw error;
    if (!data) throw new HttpError(404, "booking_not_found");

    if (body.action === "cancel") {
      if (!canClientCancel(data.status, new Date(data.starts_at), new Date(), hours)) {
        throw new HttpError(409, "cannot_cancel", `Отменить онлайн можно не позднее чем за ${hours} ч. Позвоните в студию.`);
      }
      const upd = await db.from("bookings").update({ status: "cancelled" }).eq("id", data.id).select("*").single<BookingRow>();
      if (upd.error) throw upd.error;
      return json(req, { booking: bookingPublicFromRow(upd.data, body.studioSlug, hours) });
    }
    return json(req, { booking: bookingPublicFromRow(data, body.studioSlug, hours) });
  }),
);
