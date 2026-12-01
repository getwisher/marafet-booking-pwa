/**
 * Акции со сроком: действует ли акция, сколько осталось, подписи и учёт записей по акциям.
 * Срок считается по часовому поясу студии: акция действует весь день endsOn и скрывается с полуночи.
 * Модуль чистый — работает в браузере, Node и Deno.
 */
import { formatInTimeZone } from "date-fns-tz";
import { ru } from "date-fns/locale";
import { formatRub } from "./booking.ts";
import { hasFeature } from "./plan.ts";
import { localDate } from "./slots.ts";
import type { Promo, StudioConfig } from "./studioSchema.ts";

const dayNumber = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

/** Сколько дней осталось: 0 — сегодня последний день, отрицательное — акция закончилась */
export function promoDaysLeft(promo: Pick<Promo, "endsOn">, now: Date, timezone: string): number {
  return dayNumber(promo.endsOn) - dayNumber(localDate(now, timezone));
}

export function isPromoActive(promo: Pick<Promo, "endsOn" | "active">, now: Date, timezone: string): boolean {
  return promo.active && promoDaysLeft(promo, now, timezone) >= 0;
}

/** Акции, которые видит клиент. На бесплатном тарифе их нет: акции — функция «Студии». */
export function activePromos(studio: Pick<StudioConfig, "promos" | "timezone" | "plan">, now: Date): Promo[] {
  if (!hasFeature(studio.plan, "promos")) return [];
  return studio.promos.filter((p) => isPromoActive(p, now, studio.timezone)).sort((a, b) => a.endsOn.localeCompare(b.endsOn));
}

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

/** «до 25 октября» */
export function promoUntilText(promo: Pick<Promo, "endsOn">): string {
  const [y, m, d] = promo.endsOn.split("-").map(Number);
  return `до ${formatInTimeZone(new Date(Date.UTC(y, m - 1, d, 12)), "UTC", "d MMMM", { locale: ru })}`;
}

/** «осталось 3 дня», «остался 1 день», «последний день» */
export function promoLeftText(promo: Pick<Promo, "endsOn">, now: Date, timezone: string): string {
  const n = promoDaysLeft(promo, now, timezone);
  if (n <= 0) return "последний день";
  return `${n % 10 === 1 && n % 100 !== 11 ? "остался" : "осталось"} ${n} ${plural(n, "день", "дня", "дней")}`;
}

/** «1 250 ₽ вместо 2 500 ₽» */
export function promoPriceText(promo: Pick<Promo, "price" | "oldPrice">): string | null {
  if (promo.price === undefined) return null;
  return promo.oldPrice ? `${formatRub(promo.price)} вместо ${formatRub(promo.oldPrice)}` : formatRub(promo.price);
}

/**
 * Какую метку акции сохранить в записи: только действующую акцию, которая относится к выбранной услуге.
 * Иначе null — запись создаётся без метки, клиент об этом не узнаёт и запись не отклоняется.
 */
export function resolvePromoId(
  studio: Pick<StudioConfig, "promos" | "timezone" | "plan">,
  promoId: string | undefined,
  serviceId: string,
  now: Date,
): string | null {
  if (!promoId) return null;
  const promo = activePromos(studio, now).find((p) => p.id === promoId);
  return promo && promo.serviceIds.includes(serviceId) ? promo.id : null;
}

/** Ошибки согласованности акций с остальными настройками студии (для studio:check и тестов) */
export function promoIssues(studio: Pick<StudioConfig, "promos" | "services">): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  const serviceIds = new Set(studio.services.map((s) => s.id));
  for (const p of studio.promos) {
    if (ids.has(p.id)) issues.push(`акция «${p.id}»: повторяется id`);
    ids.add(p.id);
    for (const s of p.serviceIds) {
      const svc = studio.services.find((x) => x.id === s);
      if (!serviceIds.has(s)) issues.push(`акция «${p.id}»: нет услуги «${s}»`);
      else if (!svc?.bookable) issues.push(`акция «${p.id}»: на услугу «${s}» нет онлайн-записи`);
    }
  }
  return issues;
}

export interface PromoStat {
  promoId: string;
  title: string;
  /** записей по акции без отменённых и «не приехал» */
  count: number;
  cancelled: number;
}

/** Сколько записей пришло по каждой акции (в том числе по уже выключенным и удалённым) */
export function promoStats(bookings: { promoId?: string; status: string }[], promos: Pick<Promo, "id" | "title">[]): PromoStat[] {
  const map = new Map<string, PromoStat>();
  for (const b of bookings) {
    if (!b.promoId) continue;
    const stat = map.get(b.promoId) ?? { promoId: b.promoId, title: promos.find((p) => p.id === b.promoId)?.title ?? b.promoId, count: 0, cancelled: 0 };
    if (b.status === "cancelled" || b.status === "no_show") stat.cancelled++;
    else stat.count++;
    map.set(b.promoId, stat);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}
