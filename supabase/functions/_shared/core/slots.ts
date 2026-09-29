/**
 * Расчёт свободного времени. Чистый модуль без ввода-вывода:
 * одинаково работает в браузере (тестовый режим), в Vitest и в серверных функциях Supabase (Deno).
 *
 * Модель:
 * - работа занимает `durationMinutes` рабочих минут (только в часы работы студии);
 * - услуга с multiDay=true продолжается на следующий рабочий день, машина остаётся в боксе на ночь,
 *   поэтому бокс занят непрерывно от начала до окончания работы — оба (все) дня заняты;
 * - после окончания работы бокс занят ещё `bufferMinutes` (подготовка к следующей машине);
 * - занятость бокса = полуинтервал [start, finish + buffer). Два интервала одного бокса не пересекаются —
 *   это же правило в базе обеспечивает exclusion constraint по tstzrange.
 */
import { addDays, addMinutes, differenceInMinutes, format } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import type { Schedule, Weekday } from "./studioSchema.ts";

export interface BusyRange {
  boxId: string;
  start: Date;
  /** конец занятости, включая подготовку */
  end: Date;
}

export interface SlotService {
  durationMinutes: number;
  multiDay: boolean;
}

export interface SlotRules {
  timezone: string;
  schedule: Schedule;
  slotStepMinutes: number;
  bufferMinutes: number;
  minLeadMinutes: number;
  horizonDays: number;
}

export type SlotUnavailableReason = "past" | "busy" | "no-fit" | "beyond-horizon";

export interface Slot {
  /** ЧЧ:ММ по времени студии */
  time: string;
  /** ISO-время начала (UTC) */
  start: string;
  /** ISO-время окончания работы (без подготовки) */
  finish: string | null;
  available: boolean;
  reason?: SlotUnavailableReason;
  /** свободные боксы на это время, в порядке предпочтения */
  freeBoxIds: string[];
}

const WEEKDAY_BY_ISO: Record<string, Weekday> = {
  "1": "mon",
  "2": "tue",
  "3": "wed",
  "4": "thu",
  "5": "fri",
  "6": "sat",
  "7": "sun",
};

/** Календарная дата (ГГГГ-ММ-ДД) момента времени в часовом поясе студии. */
export function localDate(instant: Date, timezone: string): string {
  return formatInTimeZone(instant, timezone, "yyyy-MM-dd");
}

export function localTime(instant: Date, timezone: string): string {
  return formatInTimeZone(instant, timezone, "HH:mm");
}

/** Момент времени для «дата + ЧЧ:ММ» по часам студии. */
export function zonedInstant(date: string, time: string, timezone: string): Date {
  return fromZonedTime(`${date}T${time}:00`, timezone);
}

/** Следующая календарная дата (строкой, без часовых поясов). */
export function nextDate(date: string, days = 1): string {
  const [y, m, d] = date.split("-").map(Number);
  return format(addDays(new Date(y, m - 1, d, 12), days), "yyyy-MM-dd");
}

export function weekdayOf(date: string): Weekday {
  const [y, m, d] = date.split("-").map(Number);
  const iso = new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7;
  return WEEKDAY_BY_ISO[String(iso)];
}

/** Рабочий интервал дня или null, если студия не работает. */
export function workingInterval(date: string, rules: Pick<SlotRules, "schedule" | "timezone">): { open: Date; close: Date } | null {
  if (rules.schedule.closedDates.includes(date)) return null;
  const hours = rules.schedule.week[weekdayOf(date)];
  if (!hours) return null;
  return { open: zonedInstant(date, hours.open, rules.timezone), close: zonedInstant(date, hours.close, rules.timezone) };
}

/** Максимум дней, на которые может растянуться работа (защита от бесконечного цикла при пустом графике). */
const MAX_SPAN_DAYS = 21;

/**
 * Когда закончится работа, начатая в `start`. null — если начало вне часов работы
 * или однодневная работа не помещается до закрытия.
 */
export function computeFinish(
  start: Date,
  service: SlotService,
  rules: Pick<SlotRules, "schedule" | "timezone">,
): Date | null {
  let date = localDate(start, rules.timezone);
  const first = workingInterval(date, rules);
  if (!first || start < first.open || start >= first.close) return null;

  let remaining = service.durationMinutes;
  let cursor = start;
  let close = first.close;
  for (let i = 0; i <= MAX_SPAN_DAYS; i++) {
    const available = differenceInMinutes(close, cursor);
    if (remaining <= available) return addMinutes(cursor, remaining);
    if (!service.multiDay) return null;
    remaining -= available;
    // следующий рабочий день
    let next: { open: Date; close: Date } | null = null;
    for (let j = 0; j < MAX_SPAN_DAYS && !next; j++) {
      date = nextDate(date);
      next = workingInterval(date, rules);
    }
    if (!next) return null;
    cursor = next.open;
    close = next.close;
  }
  return null;
}

export function blockedUntil(finish: Date, bufferMinutes: number): Date {
  return addMinutes(finish, bufferMinutes);
}

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Свободные боксы для интервала [start, end). */
export function freeBoxes(boxIds: string[], busy: BusyRange[], start: Date, end: Date): string[] {
  return boxIds.filter((id) => !busy.some((b) => b.boxId === id && overlaps(start, end, b.start, b.end)));
}

export interface DaySlotsInput {
  date: string;
  service: SlotService;
  rules: SlotRules;
  boxIds: string[];
  busy: BusyRange[];
  now: Date;
}

/** Все стартовые времена дня с отметкой, свободно ли. Пустой массив — студия в этот день не работает. */
export function getDaySlots({ date, service, rules, boxIds, busy, now }: DaySlotsInput): Slot[] {
  const interval = workingInterval(date, rules);
  if (!interval) return [];
  const earliest = addMinutes(now, rules.minLeadMinutes);
  const horizonEnd = zonedInstant(nextDate(localDate(now, rules.timezone), rules.horizonDays), "00:00", rules.timezone);
  const slots: Slot[] = [];
  for (let t = interval.open; t < interval.close; t = addMinutes(t, rules.slotStepMinutes)) {
    const base = { time: localTime(t, rules.timezone), start: t.toISOString() };
    const finish = computeFinish(t, service, rules);
    if (t < earliest) {
      slots.push({ ...base, finish: finish?.toISOString() ?? null, available: false, reason: "past", freeBoxIds: [] });
      continue;
    }
    if (t >= horizonEnd) {
      slots.push({ ...base, finish: finish?.toISOString() ?? null, available: false, reason: "beyond-horizon", freeBoxIds: [] });
      continue;
    }
    if (!finish) {
      slots.push({ ...base, finish: null, available: false, reason: "no-fit", freeBoxIds: [] });
      continue;
    }
    const free = freeBoxes(boxIds, busy, t, blockedUntil(finish, rules.bufferMinutes));
    slots.push({
      ...base,
      finish: finish.toISOString(),
      available: free.length > 0,
      reason: free.length > 0 ? undefined : "busy",
      freeBoxIds: free,
    });
  }
  return slots;
}

export interface NearestInput extends Omit<DaySlotsInput, "date"> {
  fromDate?: string;
  days?: number;
  limit?: number;
}

/** Ближайшие свободные окна (для помощника и кнопки «ближайшее время»). */
export function findNearestSlots(input: NearestInput): { date: string; slot: Slot }[] {
  const start = input.fromDate ?? localDate(input.now, input.rules.timezone);
  const days = Math.min(input.days ?? input.rules.horizonDays, input.rules.horizonDays);
  const limit = input.limit ?? 3;
  const result: { date: string; slot: Slot }[] = [];
  for (let i = 0; i < days && result.length < limit; i++) {
    const date = nextDate(start, i);
    for (const slot of getDaySlots({ ...input, date })) {
      if (slot.available) result.push({ date, slot });
      if (result.length >= limit) break;
    }
  }
  return result;
}

export type SlotCheck =
  | { ok: true; finish: Date; blockedUntil: Date; freeBoxIds: string[] }
  | { ok: false; reason: SlotUnavailableReason | "not-on-grid" | "closed" };

/**
 * Проверка конкретного времени перед созданием записи (на сервере и в тестовом слое).
 * База данных дополнительно гарантирует отсутствие пересечений, даже при одновременных запросах.
 */
export function checkSlot(input: Omit<DaySlotsInput, "date"> & { start: Date }): SlotCheck {
  const date = localDate(input.start, input.rules.timezone);
  const slots = getDaySlots({ ...input, date });
  if (slots.length === 0) return { ok: false, reason: "closed" };
  const slot = slots.find((s) => s.start === input.start.toISOString());
  if (!slot) return { ok: false, reason: "not-on-grid" };
  if (!slot.available || !slot.finish) return { ok: false, reason: slot.reason ?? "busy" };
  const finish = new Date(slot.finish);
  return { ok: true, finish, blockedUntil: blockedUntil(finish, input.rules.bufferMinutes), freeBoxIds: slot.freeBoxIds };
}

/** Дни, в которые студия работает, начиная с сегодняшнего (для ленты дат). */
export function upcomingDates(now: Date, rules: SlotRules): { date: string; open: boolean }[] {
  const today = localDate(now, rules.timezone);
  return Array.from({ length: rules.horizonDays }, (_, i) => {
    const date = nextDate(today, i);
    return { date, open: workingInterval(date, rules) !== null };
  });
}
