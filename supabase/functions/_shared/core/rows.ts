/**
 * Преобразование строк базы Supabase в модели приложения и обратно.
 * Используется серверными функциями, адаптером данных интерфейса и командой studio:publish.
 */
import { canClientCancel, type BookingFull, type BookingPublic, type BookingStatus, type Payment } from "./booking.ts";
import type { StudioConfig } from "./studioSchema.ts";

export interface StudioRow {
  id: string;
  slug: string;
  status: "sample" | "ready";
  /** у студий, опубликованных до тарифов, колонка появляется миграцией со значением free */
  plan?: "free" | "studio";
  published: boolean;
  timezone: string;
  settings: StudioSettings;
}

/** Всё, что хранится в studios.settings (jsonb). */
export type StudioSettings = Omit<StudioConfig, "slug" | "status" | "plan" | "timezone" | "boxes" | "services" | "gallery">;

export interface ServiceRow {
  id: string;
  studio_id: string;
  key: string;
  name: string;
  category: string;
  description: string;
  price_amount: number;
  price_to: number | null;
  price_from: boolean;
  duration_minutes: number;
  multi_day: boolean;
  bookable: boolean;
  active: boolean;
  sort: number;
}

export interface BoxRow {
  id: string;
  studio_id: string;
  key: string;
  name: string;
  active: boolean;
  sort: number;
}

export interface GalleryRow {
  id: string;
  studio_id: string;
  key: string;
  photo_url: string;
  caption: string;
  alt: string;
  sort: number;
}

export interface BookingRow {
  id: string;
  studio_id: string;
  box_id: string;
  service_id: string;
  service_name: string;
  price_text: string;
  starts_at: string;
  finishes_at: string;
  blocked_until: string;
  status: BookingStatus;
  /** null — контакты в «сейфе» (РФ), см. contact_ref */
  customer_name: string | null;
  customer_phone: string | null;
  contact_ref: string | null;
  phone_hash: string | null;
  promo_id: string | null;
  car: string;
  comment: string;
  source: "online" | "manual";
  idempotency_key: string | null;
  access_token: string;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  studio_id: string;
  booking_id: string;
  kind: "payment" | "refund";
  amount: number;
  method: "cash" | "card" | "transfer";
  note: string | null;
  created_at: string;
}

const byKeyThenSort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;

/** В базе id услуг/боксов — uuid; в модели приложения используем их же как id. */
export function studioFromRows(studio: StudioRow, services: ServiceRow[], boxes: BoxRow[], gallery: GalleryRow[]): StudioConfig {
  return {
    ...studio.settings,
    // у студий, опубликованных до появления акций, поля нет
    promos: studio.settings.promos ?? [],
    slug: studio.slug,
    status: studio.status,
    plan: studio.plan ?? "free",
    timezone: studio.timezone,
    boxes: [...boxes].sort(byKeyThenSort).map((b) => ({ id: b.id, name: b.name, active: b.active })),
    services: [...services].sort(byKeyThenSort).map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      description: s.description,
      price: { amount: s.price_amount, to: s.price_to ?? undefined, from: s.price_from },
      durationMinutes: s.duration_minutes,
      multiDay: s.multi_day,
      bookable: s.bookable,
      active: s.active,
    })),
    gallery: [...gallery].sort(byKeyThenSort).map((g) => ({ id: g.id, photo: g.photo_url, caption: g.caption, alt: g.alt })),
  };
}

export function settingsFromConfig(c: StudioConfig): StudioSettings {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { slug, status, plan, timezone, boxes, services, gallery, ...settings } = c;
  return settings;
}

export function bookingPublicFromRow(r: BookingRow, studioSlug: string, cancelUntilHours: number, now = new Date()): BookingPublic {
  return {
    id: r.id,
    studioSlug,
    serviceId: r.service_id,
    serviceName: r.service_name,
    start: new Date(r.starts_at).toISOString(),
    finish: new Date(r.finishes_at).toISOString(),
    status: r.status,
    customerName: r.customer_name ?? "",
    car: r.car,
    priceText: r.price_text,
    contactRef: r.contact_ref ?? undefined,
    promoId: r.promo_id ?? undefined,
    token: r.access_token,
    canCancel: canClientCancel(r.status, new Date(r.starts_at), now, cancelUntilHours),
  };
}

export function paymentFromRow(p: PaymentRow): Payment {
  return {
    id: p.id,
    bookingId: p.booking_id,
    kind: p.kind,
    amount: p.amount,
    method: p.method,
    note: p.note ?? undefined,
    createdAt: new Date(p.created_at).toISOString(),
  };
}

export function bookingFullFromRow(r: BookingRow, studioSlug: string, payments: PaymentRow[]): BookingFull {
  const own = payments.filter((p) => p.booking_id === r.id);
  return {
    id: r.id,
    studioSlug,
    serviceId: r.service_id,
    serviceName: r.service_name,
    start: new Date(r.starts_at).toISOString(),
    finish: new Date(r.finishes_at).toISOString(),
    blockedUntil: new Date(r.blocked_until).toISOString(),
    status: r.status,
    customerName: r.customer_name ?? "",
    car: r.car,
    priceText: r.price_text,
    contactRef: r.contact_ref ?? undefined,
    promoId: r.promo_id ?? undefined,
    boxId: r.box_id,
    phone: r.customer_phone ?? "",
    comment: r.comment,
    source: r.source,
    createdAt: new Date(r.created_at).toISOString(),
    paid: own.filter((p) => p.kind === "payment").reduce((s, p) => s + p.amount, 0),
    refunded: own.filter((p) => p.kind === "refund").reduce((s, p) => s + p.amount, 0),
  };
}

/** Какие статусы занимают бокс (совпадает с условием exclusion constraint в базе). */
export const BLOCKING_STATUSES: BookingStatus[] = ["booked", "arrived"];
