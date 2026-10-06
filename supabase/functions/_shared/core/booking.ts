/**
 * Записи: статусы, проверка ввода клиента и владельца (zod), форматирование.
 */
import { z } from "zod";
import type { Price } from "./studioSchema.ts";

export const BOOKING_STATUSES = ["booked", "arrived", "done", "cancelled", "no_show"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const STATUS_LABEL: Record<BookingStatus, string> = {
  booked: "Записан",
  arrived: "Машина принята",
  done: "Готово",
  cancelled: "Отменена",
  no_show: "Не приехал",
};

/** Приводит российский номер к +7XXXXXXXXXX или возвращает null. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))) return `+7${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("9")) return `+7${digits}`;
  return null;
}

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Введите имя").max(60, "Слишком длинное имя"),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const p = normalizePhone(v);
      if (!p) {
        ctx.addIssue({ code: "custom", message: "Номер в формате +7 900 000-00-00" });
        return z.NEVER;
      }
      return p;
    }),
  car: z.string().trim().min(2, "Укажите марку и модель").max(80, "Слишком длинно"),
  comment: z.string().trim().max(300, "До 300 символов").optional().default(""),
});
export type CustomerInput = z.input<typeof customerSchema>;

export const createBookingSchema = customerSchema.extend({
  studioSlug: z.string().min(2),
  serviceId: z.string().min(2),
  start: z.iso.datetime({ offset: true }),
  /** ключ идемпотентности: повторное «Подтвердить» с тем же ключом вернёт ту же запись */
  idempotencyKey: z.string().uuid(),
  /** акция, по которой пришёл клиент (id из promos студии); сервер сохранит метку, только если акция действует */
  promoId: z.string().max(41).optional(),
});
export type CreateBookingInput = z.input<typeof createBookingSchema>;

export const manualBookingSchema = createBookingSchema.omit({ studioSlug: true }).extend({
  boxId: z.string().optional(),
  source: z.literal("manual").default("manual"),
});

export const paymentSchema = z.object({
  bookingId: z.string().min(1),
  kind: z.enum(["payment", "refund"]),
  amount: z.number().int().positive("Сумма больше нуля").max(10_000_000),
  method: z.enum(["cash", "card", "transfer"]).default("cash"),
  note: z.string().max(200).optional(),
});
export type PaymentInput = z.input<typeof paymentSchema>;

export interface BookingPublic {
  id: string;
  studioSlug: string;
  serviceId: string;
  serviceName: string;
  start: string;
  finish: string;
  status: BookingStatus;
  customerName: string;
  car: string;
  priceText: string;
  /** контакты клиента лежат в «сейфе» (РФ) под этим номером; имя и телефон подставляются из «сейфа» */
  contactRef?: string;
  /** акция, по которой пришла запись */
  promoId?: string;
  /** секрет для просмотра/отмены без регистрации */
  token: string;
  canCancel: boolean;
}

export interface BookingFull extends Omit<BookingPublic, "token" | "canCancel"> {
  boxId: string;
  blockedUntil: string;
  phone: string;
  comment: string;
  source: "online" | "manual";
  createdAt: string;
  paid: number;
  refunded: number;
}

export interface Payment {
  id: string;
  bookingId: string;
  kind: "payment" | "refund";
  amount: number;
  method: "cash" | "card" | "transfer";
  note?: string;
  createdAt: string;
}

const rub = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
export function formatRub(n: number): string {
  return `${rub.format(n)} ₽`;
}

export function formatPrice(p: Price): string {
  if (p.amount === 0 && !p.to) return "цена по запросу";
  if (p.to) return `${rub.format(p.amount)}–${rub.format(p.to)} ₽`;
  return `${p.from ? "от " : ""}${rub.format(p.amount)} ₽`;
}

export function formatDuration(minutes: number, multiDay: boolean, dayMinutes = 600): string {
  if (multiDay && minutes > dayMinutes) {
    const days = Math.ceil(minutes / dayMinutes);
    return days === 2 ? "до 2 дней" : `до ${days} дней`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} мин`;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

/** Можно ли клиенту отменить запись онлайн. */
export function canClientCancel(status: BookingStatus, start: Date, now: Date, cancelUntilHours: number): boolean {
  if (status !== "booked") return false;
  return start.getTime() - now.getTime() >= cancelUntilHours * 3_600_000;
}
