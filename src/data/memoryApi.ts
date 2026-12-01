/**
 * Тестовая реализация слоя данных: всё хранится в localStorage браузера.
 * Повторяет правила сервера: тот же расчёт окон (общий модуль), идемпотентность записи,
 * отказ при занятом времени. Нужна для разработки интерфейса и проверок без базы.
 */
import { answerClientFallback, answerOwnerFallback, type ClientToolContext, type OwnerToolContext } from "@core/assistant.ts";
import {
  canClientCancel,
  formatPrice,
  type BookingFull,
  type BookingPublic,
  type Payment,
  paymentSchema,
} from "@core/booking.ts";
import { countsTowardLimit, limitMessage, limitReached, monthStart } from "@core/plan.ts";
import { resolvePromoId } from "@core/promos.ts";
import { BLOCKING_STATUSES } from "@core/rows.ts";
import { checkSlot, computeFinish, findNearestSlots, getDaySlots, upcomingDates, type BusyRange, type SlotRules } from "@core/slots.ts";
import { brandContrastIssues, studioPatchSchema, type StudioConfig } from "@core/studioSchema.ts";
import { blobToDataUrl, downscaleImage } from "../lib/image.ts";
import { ApiError, type DataApi, type NewBooking, type OwnerSession } from "./api.ts";
import { loadTenant, tenantSlugs } from "./tenants.ts";

interface StoredBooking extends BookingFull {
  token: string;
  idempotencyKey: string;
}

interface Store {
  overrides: Partial<StudioConfig>;
  bookings: StoredBooking[];
  payments: Payment[];
}

const KEY = (slug: string) => `detailing-booking:memory:v1:${slug}`;
const SESSION_KEY = "detailing-booking:memory:owner";
const LATENCY = 250;

const wait = (ms = LATENCY) => new Promise((r) => setTimeout(r, ms));

function read(slug: string): Store {
  try {
    const raw = localStorage.getItem(KEY(slug));
    if (raw) return JSON.parse(raw) as Store;
  } catch {
    /* пустое хранилище */
  }
  return { overrides: {}, bookings: [], payments: [] };
}

function write(slug: string, store: Store) {
  try {
    localStorage.setItem(KEY(slug), JSON.stringify(store));
  } catch {
    throw new ApiError("storage_full", "В тестовом режиме закончилось место в браузере. Удалите лишние фото.");
  }
}

function studio(slug: string): StudioConfig {
  const base = loadTenant(slug);
  if (!base) throw new ApiError("studio_not_found", "Студия не найдена");
  return { ...base, ...read(slug).overrides };
}

function rulesOf(s: StudioConfig): SlotRules {
  return { timezone: s.timezone, schedule: s.schedule, ...s.booking };
}

function busyOf(store: Store, exceptId?: string): BusyRange[] {
  return store.bookings
    .filter((b) => BLOCKING_STATUSES.includes(b.status) && b.id !== exceptId)
    .map((b) => ({ boxId: b.boxId, start: new Date(b.start), end: new Date(b.blockedUntil) }));
}

const boxIds = (s: StudioConfig) => s.boxes.filter((b) => b.active).map((b) => b.id);

function toPublic(b: StoredBooking, s: StudioConfig): BookingPublic {
  return {
    id: b.id,
    studioSlug: b.studioSlug,
    serviceId: b.serviceId,
    serviceName: b.serviceName,
    start: b.start,
    finish: b.finish,
    status: b.status,
    customerName: b.customerName,
    car: b.car,
    priceText: b.priceText,
    promoId: b.promoId,
    token: b.token,
    canCancel: canClientCancel(b.status, new Date(b.start), new Date(), s.booking.cancelUntilHours),
  };
}

function withPayments(b: StoredBooking, payments: Payment[]): BookingFull {
  const own = payments.filter((p) => p.bookingId === b.id);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { token, idempotencyKey, ...rest } = b;
  return {
    ...rest,
    paid: own.filter((p) => p.kind === "payment").reduce((a, p) => a + p.amount, 0),
    refunded: own.filter((p) => p.kind === "refund").reduce((a, p) => a + p.amount, 0),
  };
}

function requireOwner(slug: string) {
  const raw = sessionStorage.getItem(SESSION_KEY);
  const s = raw ? (JSON.parse(raw) as OwnerSession) : null;
  if (!s || s.studioSlug !== slug) throw new ApiError("unauthorized", "Войдите в кабинет");
}

function insertBooking(slug: string, input: NewBooking & { boxId?: string }, source: "online" | "manual"): StoredBooking {
  const s = studio(slug);
  const store = read(slug);
  const existing = store.bookings.find((b) => b.idempotencyKey === input.idempotencyKey);
  if (existing) return existing;
  if (source === "online") {
    const from = monthStart(new Date(), s.timezone);
    if (limitReached(s.plan, store.bookings.filter((b) => countsTowardLimit(b, from)).length)) {
      throw new ApiError("plan_limit", limitMessage(s.contacts.phoneDisplay));
    }
  }
  const service = s.services.find((x) => x.id === input.serviceId && x.active && (x.bookable || source === "manual"));
  if (!service) throw new ApiError("service_not_found", "Услуга не найдена");
  const start = new Date(input.start);
  const check = checkSlot({ service, rules: rulesOf(s), boxIds: boxIds(s), busy: busyOf(store), now: new Date(), start });
  if (!check.ok) throw new ApiError("slot_taken", "Это время только что заняли. Выберите другое.");
  const boxId = input.boxId && check.freeBoxIds.includes(input.boxId) ? input.boxId : check.freeBoxIds[0];
  const booking: StoredBooking = {
    id: crypto.randomUUID(),
    studioSlug: slug,
    serviceId: service.id,
    serviceName: service.name,
    start: start.toISOString(),
    finish: check.finish.toISOString(),
    blockedUntil: check.blockedUntil.toISOString(),
    status: "booked",
    customerName: input.name.trim(),
    car: input.car.trim(),
    priceText: formatPrice(service.price),
    promoId: resolvePromoId(s, input.promoId, service.id, new Date()) ?? undefined,
    boxId,
    phone: input.phone,
    comment: input.comment ?? "",
    source,
    createdAt: new Date().toISOString(),
    paid: 0,
    refunded: 0,
    token: crypto.randomUUID(),
    idempotencyKey: input.idempotencyKey,
  };
  store.bookings.push(booking);
  write(slug, store);
  return booking;
}

async function toDataUrl(file: File, maxSide = 1600): Promise<string> {
  return blobToDataUrl(await downscaleImage(file, maxSide));
}

function patchStudio(slug: string, patch: Partial<StudioConfig>) {
  const store = read(slug);
  store.overrides = { ...store.overrides, ...patch };
  write(slug, store);
}

export const memoryApi: DataApi = {
  mode: "memory",

  async listStudios() {
    return tenantSlugs().map((slug) => {
      const s = studio(slug);
      return { slug, name: s.name, tagline: s.tagline, status: s.status };
    });
  },

  async getStudio(slug) {
    await wait(60);
    return studio(slug);
  },

  async getDays(slug, serviceId) {
    await wait(80);
    const s = studio(slug);
    const service = s.services.find((x) => x.id === serviceId);
    if (!service) throw new ApiError("service_not_found", "Услуга не найдена");
    const now = new Date();
    const busy = busyOf(read(slug));
    return upcomingDates(now, rulesOf(s)).map((d) => {
      if (!d.open) return { ...d, free: 0 };
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const slots = getDaySlots({ date: d.date, service, rules: rulesOf(s), boxIds: boxIds(s), busy, now }).map(({ freeBoxIds, ...rest }) => rest);
      return { ...d, free: slots.filter((x) => x.available).length, slots };
    });
  },

  async getSlots(slug, serviceId, date) {
    await wait(80);
    const s = studio(slug);
    const service = s.services.find((x) => x.id === serviceId);
    if (!service) throw new ApiError("service_not_found", "Услуга не найдена");
    return getDaySlots({ date, service, rules: rulesOf(s), boxIds: boxIds(s), busy: busyOf(read(slug)), now: new Date() }).map(
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      ({ freeBoxIds, ...rest }) => rest,
    );
  },

  async createBooking(slug, input) {
    await wait();
    return toPublic(insertBooking(slug, input, "online"), studio(slug));
  },

  async getMyBooking(slug, id, token) {
    await wait(60);
    const b = read(slug).bookings.find((x) => x.id === id && x.token === token);
    if (!b) throw new ApiError("booking_not_found", "Запись не найдена");
    return toPublic(b, studio(slug));
  },

  async cancelMyBooking(slug, id, token) {
    await wait();
    const s = studio(slug);
    const store = read(slug);
    const b = store.bookings.find((x) => x.id === id && x.token === token);
    if (!b) throw new ApiError("booking_not_found", "Запись не найдена");
    if (!canClientCancel(b.status, new Date(b.start), new Date(), s.booking.cancelUntilHours)) {
      throw new ApiError("cannot_cancel", `Отменить онлайн можно не позднее чем за ${s.booking.cancelUntilHours} ч. Позвоните в студию.`);
    }
    b.status = "cancelled";
    write(slug, store);
    return toPublic(b, s);
  },

  async askAssistant(slug, messages) {
    await wait(300);
    const s = studio(slug);
    const now = new Date();
    const ctx: ClientToolContext = {
      studio: s,
      now,
      async nearestSlots(serviceId, fromDate, limit) {
        const service = s.services.find((x) => x.id === serviceId);
        if (!service) return [];
        return findNearestSlots({ service, rules: rulesOf(s), boxIds: boxIds(s), busy: busyOf(read(slug)), now, fromDate, limit }).map((x) => ({
          date: x.date,
          start: x.slot.start,
          time: x.slot.time,
        }));
      },
    };
    const q = messages.filter((m) => m.role === "user").at(-1)?.content ?? "";
    // В тестовом режиме модели нет: честный запасной режим по реальным данным.
    return answerClientFallback(q, ctx, "no-key");
  },

  // ---------------- владелец ----------------

  async ownerSession(slug) {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const s = raw ? (JSON.parse(raw) as OwnerSession) : null;
    return s && s.studioSlug === slug ? s : null;
  },

  async signIn(slug, login, password) {
    await wait();
    const demoLogin = import.meta.env.VITE_DEMO_OWNER_LOGIN;
    const demoPassword = import.meta.env.VITE_DEMO_OWNER_PASSWORD;
    if (!demoLogin || login.trim().toLowerCase() !== demoLogin || password !== demoPassword) {
      throw new ApiError("invalid_login", "Неверный логин или пароль");
    }
    const session = { login: demoLogin, studioSlug: slug };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },

  async signOut() {
    sessionStorage.removeItem(SESSION_KEY);
  },

  async listBookings(slug, fromIso, toIso) {
    requireOwner(slug);
    await wait(80);
    const store = read(slug);
    return store.bookings
      .filter((b) => b.start < toIso && b.blockedUntil > fromIso)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((b) => withPayments(b, store.payments));
  },

  async listPayments(slug, fromIso, toIso) {
    requireOwner(slug);
    return read(slug).payments.filter((p) => p.createdAt >= fromIso && p.createdAt < toIso);
  },

  async createManualBooking(slug, input) {
    requireOwner(slug);
    await wait();
    const b = insertBooking(slug, input, "manual");
    return withPayments(b, read(slug).payments);
  },

  async rescheduleBooking(slug, id, start) {
    requireOwner(slug);
    await wait();
    const s = studio(slug);
    const store = read(slug);
    const b = store.bookings.find((x) => x.id === id);
    if (!b) throw new ApiError("booking_not_found", "Запись не найдена");
    const service = s.services.find((x) => x.id === b.serviceId) ?? { durationMinutes: 60, multiDay: false };
    const check = checkSlot({ service, rules: { ...rulesOf(s), minLeadMinutes: 0 }, boxIds: boxIds(s), busy: busyOf(store, id), now: new Date(), start: new Date(start) });
    if (!check.ok) throw new ApiError("slot_taken", "Это время занято или вне графика");
    b.start = new Date(start).toISOString();
    b.finish = check.finish.toISOString();
    b.blockedUntil = check.blockedUntil.toISOString();
    b.boxId = check.freeBoxIds.includes(b.boxId) ? b.boxId : check.freeBoxIds[0];
    write(slug, store);
    return withPayments(b, store.payments);
  },

  async setBookingStatus(slug, id, status) {
    requireOwner(slug);
    await wait(120);
    const store = read(slug);
    const b = store.bookings.find((x) => x.id === id);
    if (!b) throw new ApiError("booking_not_found", "Запись не найдена");
    if (BLOCKING_STATUSES.includes(status) && !BLOCKING_STATUSES.includes(b.status)) {
      // возврат отменённой записи: время могли уже занять
      const s = studio(slug);
      const service = s.services.find((x) => x.id === b.serviceId);
      const finish = service && computeFinish(new Date(b.start), service, rulesOf(s));
      const clash = busyOf(store).some((x) => x.boxId === b.boxId && x.start < new Date(b.blockedUntil) && new Date(b.start) < x.end);
      if (!finish || clash) throw new ApiError("slot_taken", "Это время уже занято другой записью");
    }
    b.status = status;
    write(slug, store);
  },

  async addPayment(slug, input) {
    requireOwner(slug);
    const p = paymentSchema.parse(input);
    await wait(120);
    const store = read(slug);
    if (!store.bookings.some((b) => b.id === p.bookingId)) throw new ApiError("booking_not_found", "Запись не найдена");
    store.payments.push({ id: crypto.randomUUID(), ...p, createdAt: new Date().toISOString() });
    write(slug, store);
  },

  async updateStudio(slug, patch) {
    requireOwner(slug);
    const merged = studioPatchSchema.parse(patch);
    if (merged.brand) {
      const issues = brandContrastIssues(merged.brand);
      if (issues.length) throw new ApiError("contrast", issues.join("\n"));
    }
    await wait(120);
    patchStudio(slug, merged as Partial<StudioConfig>);
  },

  async saveServices(slug, services) {
    requireOwner(slug);
    await wait(120);
    patchStudio(slug, { services });
  },

  async saveBoxes(slug, boxes) {
    requireOwner(slug);
    if (!boxes.some((b) => b.active)) throw new ApiError("invalid", "Нужен хотя бы один работающий бокс");
    await wait(120);
    patchStudio(slug, { boxes });
  },

  async uploadBrandImage(slug, kind, file) {
    requireOwner(slug);
    const url = await toDataUrl(file, kind === "logo" ? 512 : 1600);
    const s = studio(slug);
    patchStudio(slug, { brand: { ...s.brand, [kind]: url, ...(kind === "heroPhoto" ? { heroPhotoSmall: undefined } : {}) } });
  },

  async addGalleryItem(slug, file, caption) {
    requireOwner(slug);
    const url = await toDataUrl(file);
    const s = studio(slug);
    patchStudio(slug, { gallery: [...s.gallery, { id: `g-${Date.now().toString(36)}`, photo: url, caption, alt: caption }] });
  },

  async replaceGalleryPhoto(slug, id, file) {
    requireOwner(slug);
    const url = await toDataUrl(file);
    const s = studio(slug);
    // меняется только одна карточка — остальные работы остаются на месте
    patchStudio(slug, { gallery: s.gallery.map((g) => (g.id === id ? { ...g, photo: url } : g)) });
  },

  async updateGalleryCaption(slug, id, caption) {
    requireOwner(slug);
    const s = studio(slug);
    patchStudio(slug, { gallery: s.gallery.map((g) => (g.id === id ? { ...g, caption, alt: g.alt || caption } : g)) });
  },

  async removeGalleryItem(slug, id) {
    requireOwner(slug);
    const s = studio(slug);
    patchStudio(slug, { gallery: s.gallery.filter((g) => g.id !== id) });
  },

  pushKey: null,
  async pushSubscribe() {
    throw new ApiError("unavailable", "Уведомления на телефон работают только с облачной базой");
  },
  async pushUnsubscribe() {},
  async pushTest() {
    return 0;
  },

  async askOwnerAssistant(slug, messages) {
    requireOwner(slug);
    await wait(300);
    const s = studio(slug);
    const ctx: OwnerToolContext = {
      timezone: s.timezone,
      now: new Date(),
      bookings: async (from, to) => (await memoryApi.listBookings(slug, from, to)).filter((b) => b.start >= from),
      payments: (from, to) => memoryApi.listPayments(slug, from, to),
    };
    const q = messages.filter((m) => m.role === "user").at(-1)?.content ?? "";
    return answerOwnerFallback(q, ctx, "no-key");
  },
};
