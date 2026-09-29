import { formatInTimeZone } from "date-fns-tz";
import { ru } from "date-fns/locale";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function fmtDateLong(iso: string, tz: string): string {
  return cap(formatInTimeZone(new Date(iso), tz, "EEEE, d MMMM", { locale: ru }));
}
export function fmtTime(iso: string, tz: string): string {
  return formatInTimeZone(new Date(iso), tz, "HH:mm");
}
export function fmtDateTime(iso: string, tz: string): string {
  return formatInTimeZone(new Date(iso), tz, "d MMMM, HH:mm", { locale: ru });
}

function utcNoon(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

/** Для ленты дат: «пн», «5», «окт» — дата задаётся строкой ГГГГ-ММ-ДД (день студии). */
export function dayParts(date: string): { weekday: string; day: string; month: string } {
  const dt = utcNoon(date);
  return {
    weekday: formatInTimeZone(dt, "UTC", "EEEEEE", { locale: ru }),
    day: String(dt.getUTCDate()),
    month: formatInTimeZone(dt, "UTC", "LLL", { locale: ru }).replace(".", ""),
  };
}

export function fmtDayTitle(date: string): string {
  return cap(formatInTimeZone(utcNoon(date), "UTC", "EEEE, d MMMM", { locale: ru }));
}

export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
