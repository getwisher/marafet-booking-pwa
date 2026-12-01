/**
 * Тарифы студии. free — онлайн-записей не больше FREE_MONTHLY_ONLINE в календарный месяц студии
 * и подпись «Запись через Бокс» на сайте; studio — без ограничений и без подписи, плюс STUDIO_FEATURES.
 * Считаются только онлайн-записи клиентов (не ручные записи владельца) и не отменённые.
 * Модуль чистый — работает в браузере, Node и Deno.
 */
import type { BookingStatus } from "./booking.ts";
import { localDate, zonedInstant } from "./slots.ts";

export const PLANS = ["free", "studio"] as const;
export type Plan = (typeof PLANS)[number];

export const FREE_MONTHLY_ONLINE = 30;
export const STUDIO_MONTHLY_RUB = 2490;

/**
 * Что есть только в «Студии»: push-уведомления владельцу, напоминание клиенту через календарь,
 * акции и просьбы об отзыве на картах.
 */
export const STUDIO_FEATURES = ["push", "reminders", "promos", "reviews"] as const;
export type StudioFeature = (typeof STUDIO_FEATURES)[number];

// все функции из списка открываются одним тарифом; аргумент feature оставлен, чтобы в местах вызова было видно, что проверяется
export function hasFeature(plan: Plan, _feature: StudioFeature): boolean {
  return plan === "studio";
}

/** Начало текущего календарного месяца по часовому поясу студии */
export function monthStart(now: Date, timezone: string): Date {
  return zonedInstant(`${localDate(now, timezone).slice(0, 8)}01`, "00:00", timezone);
}

/** Запись расходует лимит бесплатного тарифа в месяце, начатом в from */
export function countsTowardLimit(b: { source: "online" | "manual"; status: BookingStatus; createdAt: string }, from: Date): boolean {
  return b.source === "online" && b.status !== "cancelled" && new Date(b.createdAt) >= from;
}

export function limitReached(plan: Plan, usedThisMonth: number): boolean {
  return plan === "free" && usedThisMonth >= FREE_MONTHLY_ONLINE;
}

/** Что увидит клиент, когда лимит исчерпан: запись не теряется — студии можно позвонить */
export function limitMessage(phoneDisplay: string): string {
  return `Онлайн-запись в эту студию на этот месяц закрыта. Позвоните, запишут по телефону: ${phoneDisplay}.`;
}
