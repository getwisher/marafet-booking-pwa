/**
 * Реализация слоя данных на Supabase. В коде сайта только публичные URL и anon-ключ;
 * права проверяет база (RLS), запись клиента и помощники — серверные функции.
 */
import { createClient, FunctionsHttpError, type SupabaseClient } from "@supabase/supabase-js";
import type { AssistantReply } from "@core/assistant.ts";
import { paymentSchema, type BookingFull, type BookingPublic } from "@core/booking.ts";
import {
  bookingFullFromRow,
  paymentFromRow,
  settingsFromConfig,
  studioFromRows,
  type BookingRow,
  type BoxRow,
  type GalleryRow,
  type PaymentRow,
  type ServiceRow,
  type StudioRow,
} from "@core/rows.ts";
import { checkSlot, type BusyRange } from "@core/slots.ts";
import { brandContrastIssues, HERO_SMALL_W, HERO_W, studioEditableSchema, type StudioConfig } from "@core/studioSchema.ts";
import { emailToOwnerLogin, isOwnerLogin, ownerLoginToEmail } from "@core/ownerLogin.ts";
import { downscaleImage } from "../lib/image.ts";
import { ApiError, type DataApi, type DayAvailability, type PublicSlot } from "./api.ts";

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  if (!client) {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) throw new ApiError("config", "Не заданы VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY");
    client = createClient(url, key, { auth: { persistSession: true, storageKey: "detailing-booking-auth" } });
  }
  return client;
}

async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await sb().functions.invoke(name, { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = (await error.context.json().catch(() => ({}))) as { error?: string; message?: string };
      throw new ApiError(payload.error ?? "error", payload.message ?? "Ошибка сервера");
    }
    throw new ApiError("network", "Нет связи с сервером. Проверьте интернет.");
  }
  return data as T;
}

// ---------------- «сейф» контактов (РФ) ----------------

const VAULT_URL = import.meta.env.VITE_VAULT_URL;

async function vault<T>(action: string, body: Record<string, unknown>, asOwner = false): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (asOwner) {
    const { data } = await sb().auth.getSession();
    if (!data.session) throw new ApiError("unauthorized", "Войдите в кабинет");
    // не Authorization: его шлюз Yandex Cloud Functions проверяет как свой IAM-токен и отвечает 403
    headers["X-Owner-Token"] = data.session.access_token;
  }
  let res: Response;
  try {
    res = await fetch(VAULT_URL!, { method: "POST", headers, body: JSON.stringify({ ...body, action }) });
  } catch {
    throw new ApiError("network", "Нет связи с сервером. Проверьте интернет.");
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string };
  if (!res.ok) throw new ApiError(data.error ?? "error", data.message ?? "Ошибка сервера");
  return data;
}

type VaultContacts = Record<string, { name: string; phone: string; comment: string }>;

async function vaultContacts(slug: string, refs: string[]): Promise<VaultContacts> {
  if (!VAULT_URL || !refs.length) return {};
  try {
    return (await vault<{ contacts: VaultContacts }>("contacts", { studioSlug: slug, refs: [...new Set(refs)] }, true)).contacts;
  } catch (e) {
    console.error("vault contacts", e);
    return {};
  }
}

/** Записи из «сейфа» приходят без имени и телефона — подставляем их из РФ. */
async function withContacts(slug: string, list: BookingFull[]): Promise<BookingFull[]> {
  const need = list.filter((b) => b.contactRef && !b.customerName).map((b) => b.contactRef!);
  if (!need.length) return list;
  const c = await vaultContacts(slug, need);
  return list.map((b) => {
    const x = b.contactRef ? c[b.contactRef] : undefined;
    if (b.customerName || !b.contactRef) return b;
    return x ? { ...b, customerName: x.name, phone: x.phone, comment: x.comment } : { ...b, customerName: "контакты недоступны" };
  });
}

function check<T>(res: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (res.error.code === "23P01" || /slot_taken|bookings_no_overlap/.test(res.error.message)) {
      throw new ApiError("slot_taken", "Это время уже занято");
    }
    throw new ApiError(res.error.code ?? "db", res.error.message);
  }
  return res.data as T;
}

const studioCache = new Map<string, { id: string; config: StudioConfig }>();

async function loadStudio(slug: string): Promise<{ id: string; config: StudioConfig }> {
  const db = sb();
  const row = check(await db.from("studios").select("*").eq("slug", slug).maybeSingle<StudioRow>());
  if (!row) throw new ApiError("studio_not_found", "Студия не найдена");
  const [services, boxes, gallery] = await Promise.all([
    db.from("services").select("*").eq("studio_id", row.id).returns<ServiceRow[]>(),
    db.from("boxes").select("*").eq("studio_id", row.id).returns<BoxRow[]>(),
    db.from("gallery_items").select("*").eq("studio_id", row.id).returns<GalleryRow[]>(),
  ]);
  const loaded = { id: row.id, config: studioFromRows(row, check(services), check(boxes), check(gallery)) };
  studioCache.set(slug, loaded);
  return loaded;
}

async function studioId(slug: string): Promise<string> {
  return (studioCache.get(slug) ?? (await loadStudio(slug))).id;
}

async function uploadToStorage(slug: string, folder: string, file: File, maxSide = 1600): Promise<string> {
  const id = await studioId(slug);
  const blob = await downscaleImage(file, maxSide);
  const ext = blob.type === "image/png" ? "png" : "jpg";
  const path = `${id}/${folder}/${crypto.randomUUID()}.${ext}`;
  check(await sb().storage.from("studio-media").upload(path, blob, { contentType: blob.type, upsert: false }));
  return sb().storage.from("studio-media").getPublicUrl(path).data.publicUrl;
}

async function updateSettings(slug: string, patch: Partial<StudioConfig>) {
  const { id, config } = studioCache.get(slug) ?? (await loadStudio(slug));
  const settings = settingsFromConfig({ ...config, ...patch });
  check(await sb().from("studios").update({ settings }).eq("id", id));
  studioCache.delete(slug);
}

async function busyExcept(studio: string, bookingId: string, fromIso: string, toIso: string): Promise<BusyRange[]> {
  const rows = check(
    await sb()
      .from("bookings")
      .select("id, box_id, starts_at, blocked_until")
      .eq("studio_id", studio)
      .in("status", ["booked", "arrived"])
      .lt("starts_at", toIso)
      .gt("blocked_until", fromIso)
      .returns<{ id: string; box_id: string; starts_at: string; blocked_until: string }[]>(),
  );
  return rows.filter((r) => r.id !== bookingId).map((r) => ({ boxId: r.box_id, start: new Date(r.starts_at), end: new Date(r.blocked_until) }));
}

export const supabaseApi: DataApi = {
  mode: "supabase",

  async listStudios() {
    const rows = check(await sb().from("studios").select("slug, status, settings").eq("published", true).returns<StudioRow[]>());
    return rows.map((r) => ({ slug: r.slug, name: r.settings.name, tagline: r.settings.tagline, status: r.status }));
  },

  async getStudio(slug) {
    return (await loadStudio(slug)).config;
  },

  async getDays(slug, serviceId) {
    return (await invoke<{ days: DayAvailability[] }>("slots", { studioSlug: slug, serviceId, mode: "days" })).days;
  },

  async getSlots(slug, serviceId, date) {
    return (await invoke<{ slots: PublicSlot[] }>("slots", { studioSlug: slug, serviceId, date, mode: "day" })).slots;
  },

  async createBooking(slug, input) {
    if (VAULT_URL) return (await vault<{ booking: BookingPublic }>("book", { ...input, studioSlug: slug } as Record<string, unknown>)).booking;
    return (await invoke<{ booking: BookingPublic }>("book", { ...input, studioSlug: slug } as Record<string, unknown>)).booking;
  },

  async getMyBooking(slug, id, token) {
    return (await invoke<{ booking: BookingPublic }>("my-booking", { studioSlug: slug, id, token, action: "get" })).booking;
  },

  async cancelMyBooking(slug, id, token) {
    return (await invoke<{ booking: BookingPublic }>("my-booking", { studioSlug: slug, id, token, action: "cancel" })).booking;
  },

  async askAssistant(slug, messages) {
    return (await invoke<{ reply: AssistantReply }>("assistant", { studioSlug: slug, messages })).reply;
  },

  // ---------------- владелец ----------------

  async ownerSession(slug) {
    const { data } = await sb().auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const id = await studioId(slug).catch(() => null);
    if (!id) return null;
    const member = await sb().from("studio_members").select("studio_id").eq("studio_id", id).eq("user_id", user.id).maybeSingle();
    return member.data ? { login: emailToOwnerLogin(user.email ?? ""), studioSlug: slug } : null;
  },

  async signIn(slug, login, password) {
    if (!isOwnerLogin(login)) throw new ApiError("invalid_login", "Неверный логин или пароль");
    const { error } = await sb().auth.signInWithPassword({ email: ownerLoginToEmail(login), password });
    if (error) throw new ApiError("invalid_login", "Неверный логин или пароль");
    studioCache.delete(slug);
    const session = await supabaseApi.ownerSession(slug);
    if (!session) {
      await sb().auth.signOut();
      throw new ApiError("forbidden", "У этой учётной записи нет доступа к студии");
    }
    return session;
  },

  async signOut() {
    await sb().auth.signOut();
  },

  async listBookings(slug, fromIso, toIso) {
    const id = await studioId(slug);
    const rows = check(
      await sb().from("bookings").select("*").eq("studio_id", id).lt("starts_at", toIso).gt("blocked_until", fromIso).order("starts_at").returns<BookingRow[]>(),
    );
    const ids = rows.map((r) => r.id);
    const payments = ids.length ? check(await sb().from("payments").select("*").in("booking_id", ids).returns<PaymentRow[]>()) : [];
    return withContacts(
      slug,
      rows.map((r) => bookingFullFromRow(r, slug, payments)),
    );
  },

  async listPayments(slug, fromIso, toIso) {
    const id = await studioId(slug);
    const rows = check(await sb().from("payments").select("*").eq("studio_id", id).gte("created_at", fromIso).lt("created_at", toIso).returns<PaymentRow[]>());
    return rows.map(paymentFromRow);
  },

  async createManualBooking(slug, input) {
    const { id, config } = studioCache.get(slug) ?? (await loadStudio(slug));
    const service = config.services.find((s) => s.id === input.serviceId);
    if (!service) throw new ApiError("service_not_found", "Услуга не найдена");
    const start = new Date(input.start);
    const busy = await busyExcept(id, "", new Date(start.getTime() - 7 * 864e5).toISOString(), new Date(start.getTime() + 14 * 864e5).toISOString());
    const c = checkSlot({
      service,
      rules: { timezone: config.timezone, schedule: config.schedule, ...config.booking, minLeadMinutes: 0 },
      boxIds: config.boxes.filter((b) => b.active).map((b) => b.id),
      busy,
      now: new Date(),
      start,
    });
    if (!c.ok) throw new ApiError("slot_taken", "Это время занято или вне графика");
    const boxIds = input.boxId ? [input.boxId, ...c.freeBoxIds.filter((b) => b !== input.boxId)] : c.freeBoxIds;
    if (VAULT_URL) {
      // контакты — сначала в «сейф» (РФ), он же создаёт запись от имени владельца
      const { booking } = await vault<{ booking: BookingRow }>(
        "ownerBook",
        {
          studioSlug: slug,
          name: input.name,
          phone: input.phone,
          car: input.car,
          comment: input.comment ?? "",
          rpc: {
            p_service: service.id,
            p_box_ids: boxIds,
            p_starts: start.toISOString(),
            p_finishes: c.finish.toISOString(),
            p_blocked_until: c.blockedUntil.toISOString(),
            p_idempotency_key: input.idempotencyKey,
          },
        },
        true,
      );
      return (await withContacts(slug, [bookingFullFromRow(booking, slug, [])]))[0];
    }
    const row = check(
      await sb()
        .rpc("create_booking", {
          p_studio: id,
          p_service: service.id,
          p_box_ids: boxIds,
          p_starts: start.toISOString(),
          p_finishes: c.finish.toISOString(),
          p_blocked_until: c.blockedUntil.toISOString(),
          p_name: input.name,
          p_phone: input.phone,
          p_car: input.car,
          p_comment: input.comment ?? "",
          p_idempotency_key: input.idempotencyKey,
          p_source: "manual",
        })
        .single<BookingRow>(),
    );
    return bookingFullFromRow(row, slug, []);
  },

  async rescheduleBooking(slug, bookingId, startIso) {
    const { id, config } = studioCache.get(slug) ?? (await loadStudio(slug));
    const current = check(await sb().from("bookings").select("*").eq("id", bookingId).single<BookingRow>());
    const service = config.services.find((s) => s.id === current.service_id) ?? { durationMinutes: 60, multiDay: false };
    const start = new Date(startIso);
    const busy = await busyExcept(id, bookingId, new Date(start.getTime() - 7 * 864e5).toISOString(), new Date(start.getTime() + 14 * 864e5).toISOString());
    const c = checkSlot({
      service,
      rules: { timezone: config.timezone, schedule: config.schedule, ...config.booking, minLeadMinutes: 0 },
      boxIds: config.boxes.filter((b) => b.active).map((b) => b.id),
      busy,
      now: new Date(),
      start,
    });
    if (!c.ok) throw new ApiError("slot_taken", "Это время занято или вне графика");
    const box = c.freeBoxIds.includes(current.box_id) ? current.box_id : c.freeBoxIds[0];
    // окончательную защиту от пересечения даёт exclusion constraint в базе
    const row = check(
      await sb()
        .from("bookings")
        .update({ starts_at: start.toISOString(), finishes_at: c.finish.toISOString(), blocked_until: c.blockedUntil.toISOString(), box_id: box })
        .eq("id", bookingId)
        .select("*")
        .single<BookingRow>(),
    );
    return (await withContacts(slug, [bookingFullFromRow(row, slug, [])]))[0];
  },

  async setBookingStatus(_slug, id, status) {
    check(await sb().from("bookings").update({ status }).eq("id", id));
  },

  async addPayment(slug, input) {
    const p = paymentSchema.parse(input);
    check(
      await sb().from("payments").insert({ studio_id: await studioId(slug), booking_id: p.bookingId, kind: p.kind, amount: p.amount, method: p.method, note: p.note ?? null }),
    );
  },

  async updateStudio(slug, patch) {
    const merged = studioEditableSchema.partial().parse(patch);
    if (merged.brand) {
      const issues = brandContrastIssues(merged.brand);
      if (issues.length) throw new ApiError("contrast", issues.join("\n"));
    }
    await updateSettings(slug, merged as Partial<StudioConfig>);
  },

  async saveServices(slug, services) {
    const id = await studioId(slug);
    const rows = services.map((s, i) => ({
      ...(/^[0-9a-f-]{36}$/.test(s.id) ? { id: s.id } : {}),
      studio_id: id,
      key: s.id,
      name: s.name,
      category: s.category,
      description: s.description,
      price_amount: s.price.amount,
      price_to: s.price.to ?? null,
      price_from: s.price.from,
      duration_minutes: s.durationMinutes,
      multi_day: s.multiDay,
      bookable: s.bookable,
      active: s.active,
      sort: i,
    }));
    const existing = rows.filter((r) => "id" in r);
    const fresh = rows.filter((r) => !("id" in r));
    if (existing.length) check(await sb().from("services").upsert(existing));
    if (fresh.length) check(await sb().from("services").insert(fresh));
    studioCache.delete(slug);
  },

  async saveBoxes(slug, boxes) {
    if (!boxes.some((b) => b.active)) throw new ApiError("invalid", "Нужен хотя бы один работающий бокс");
    const id = await studioId(slug);
    const rows = boxes.map((b, i) => ({ ...(/^[0-9a-f-]{36}$/.test(b.id) ? { id: b.id } : {}), studio_id: id, key: b.id, name: b.name, active: b.active, sort: i }));
    const existing = rows.filter((r) => "id" in r);
    const fresh = rows.filter((r) => !("id" in r));
    if (existing.length) check(await sb().from("boxes").upsert(existing));
    if (fresh.length) check(await sb().from("boxes").insert(fresh));
    studioCache.delete(slug);
  },

  async uploadBrandImage(slug, kind, file) {
    if (kind === "logo") {
      const url = await uploadToStorage(slug, "brand", file, 512);
      const { config } = studioCache.get(slug) ?? (await loadStudio(slug));
      await updateSettings(slug, { brand: { ...config.brand, logo: url } });
      return;
    }
    // главное фото: полное + уменьшенное для телефонов (старое уменьшенное иначе показывалось бы вместо нового)
    const [url, small] = await Promise.all([uploadToStorage(slug, "brand", file, HERO_W), uploadToStorage(slug, "brand", file, HERO_SMALL_W)]);
    const { config } = studioCache.get(slug) ?? (await loadStudio(slug));
    await updateSettings(slug, { brand: { ...config.brand, heroPhoto: url, heroPhotoSmall: small } });
  },

  async addGalleryItem(slug, file, caption) {
    const url = await uploadToStorage(slug, "gallery", file);
    const id = await studioId(slug);
    const count = check(await sb().from("gallery_items").select("id").eq("studio_id", id)).length;
    check(await sb().from("gallery_items").insert({ studio_id: id, key: `g-${Date.now().toString(36)}`, photo_url: url, caption, alt: caption, sort: count }));
  },

  async replaceGalleryPhoto(slug, itemId, file) {
    const url = await uploadToStorage(slug, "gallery", file);
    // обновляется только эта карточка — остальные работы не трогаем
    check(await sb().from("gallery_items").update({ photo_url: url }).eq("id", itemId));
  },

  async updateGalleryCaption(_slug, itemId, caption) {
    check(await sb().from("gallery_items").update({ caption }).eq("id", itemId));
  },

  async removeGalleryItem(_slug, itemId) {
    check(await sb().from("gallery_items").delete().eq("id", itemId));
  },

  pushKey: VAULT_URL && import.meta.env.VITE_VAPID_PUBLIC_KEY ? import.meta.env.VITE_VAPID_PUBLIC_KEY : null,

  async pushSubscribe(slug, subscription) {
    await vault("pushSubscribe", { studioSlug: slug, subscription }, true);
  },

  async pushUnsubscribe(slug, endpoint) {
    await vault("pushUnsubscribe", { studioSlug: slug, endpoint }, true);
  },

  async pushTest(slug, endpoint) {
    return (await vault<{ sent: number }>("pushTest", { studioSlug: slug, endpoint }, true)).sent;
  },

  async askOwnerAssistant(slug, messages) {
    const reply = (await invoke<{ reply: AssistantReply }>("owner-assistant", { studioSlug: slug, messages })).reply;
    if (!reply.labels) return reply;
    // имена клиентов из «сейфа» (РФ) подставляются здесь, на устройстве владельца
    const c = await vaultContacts(slug, Object.values(reply.labels));
    const text = reply.text.replace(/\[К\d+\]/g, (a) => (reply.labels![a] ? (c[reply.labels![a]]?.name ?? "клиент") : a));
    return { ...reply, text, labels: undefined };
  },
};
