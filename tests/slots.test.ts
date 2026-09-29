import { describe, expect, it } from "vitest";
import {
  checkSlot,
  computeFinish,
  findNearestSlots,
  getDaySlots,
  localDate,
  type BusyRange,
  type SlotRules,
  zonedInstant,
} from "../supabase/functions/_shared/core/slots.ts";
import type { Schedule } from "../supabase/functions/_shared/core/studioSchema.ts";

const TZ = "Asia/Yekaterinburg"; // UTC+5, без перехода на летнее время
const day = { open: "10:00", close: "20:00" };
const everyDay: Schedule = {
  week: { mon: day, tue: day, wed: day, thu: day, fri: day, sat: day, sun: day },
  closedDates: [],
};
const rules = (over: Partial<SlotRules> = {}): SlotRules => ({
  timezone: TZ,
  schedule: everyDay,
  slotStepMinutes: 30,
  bufferMinutes: 30,
  minLeadMinutes: 60,
  horizonDays: 30,
  ...over,
});
const at = (date: string, time: string) => zonedInstant(date, time, TZ);
const busy = (boxId: string, date: string, from: string, toDate: string, to: string): BusyRange => ({
  boxId,
  start: at(date, from),
  end: at(toDate, to),
});
// «сейчас» — накануне вечером, чтобы весь следующий день был в будущем
const NOW = at("2026-10-04", "18:00"); // вс
const D = "2026-10-05"; // пн
const short = { durationMinutes: 120, multiDay: false };

const free = (slots: ReturnType<typeof getDaySlots>) => slots.filter((s) => s.available).map((s) => s.time);

describe("часовой пояс Asia/Yekaterinburg", () => {
  it("10:00 по Кургану — это 05:00 UTC", () => {
    const slots = getDaySlots({ date: D, service: short, rules: rules(), boxIds: ["b1"], busy: [], now: NOW });
    expect(slots[0].time).toBe("10:00");
    expect(slots[0].start).toBe("2026-10-05T05:00:00.000Z");
  });

  it("дата определяется по времени студии, а не UTC", () => {
    // 19:30 UTC 1 октября = 00:30 2 октября в Кургане
    expect(localDate(new Date("2026-10-01T19:30:00Z"), TZ)).toBe("2026-10-02");
    const nearest = findNearestSlots({ service: short, rules: rules(), boxIds: ["b1"], busy: [], now: new Date("2026-10-01T19:30:00Z"), limit: 1 });
    expect(nearest[0].date).toBe("2026-10-02");
    expect(nearest[0].slot.time).toBe("10:00");
  });
});

describe("график и длительность", () => {
  it("пустой день: старты с открытия, последний — чтобы успеть до закрытия", () => {
    const slots = getDaySlots({ date: D, service: short, rules: rules(), boxIds: ["b1"], busy: [], now: NOW });
    expect(slots).toHaveLength(20); // 10:00…19:30 с шагом 30
    const f = free(slots);
    expect(f[0]).toBe("10:00");
    expect(f.at(-1)).toBe("18:00"); // 18:00 + 2 ч = 20:00
    expect(slots.find((s) => s.time === "18:30")?.reason).toBe("no-fit");
  });

  it("выходной день недели и разовый выходной — слотов нет", () => {
    const closedMonday = rules({ schedule: { ...everyDay, week: { ...everyDay.week, mon: null } } });
    expect(getDaySlots({ date: D, service: short, rules: closedMonday, boxIds: ["b1"], busy: [], now: NOW })).toEqual([]);
    const holiday = rules({ schedule: { ...everyDay, closedDates: [D] } });
    expect(getDaySlots({ date: D, service: short, rules: holiday, boxIds: ["b1"], busy: [], now: NOW })).toEqual([]);
  });

  it("прошедшее время и минимальный запас до начала недоступны", () => {
    const now = at(D, "12:10");
    const slots = getDaySlots({ date: D, service: short, rules: rules(), boxIds: ["b1"], busy: [], now });
    expect(slots.find((s) => s.time === "13:00")?.reason).toBe("past");
    expect(free(slots)[0]).toBe("13:30"); // 12:10 + 60 мин = 13:10
  });

  it("не открывает запись дальше горизонта", () => {
    const slots = getDaySlots({ date: "2026-12-01", service: short, rules: rules({ horizonDays: 7 }), boxIds: ["b1"], busy: [], now: NOW });
    expect(slots.every((s) => s.reason === "beyond-horizon")).toBe(true);
  });
});

describe("подготовка между машинами", () => {
  const existing = [busy("b1", D, "12:00", D, "14:30")]; // работа 12:00–14:00 + 30 мин подготовки

  it("новая работа не может закончиться вплотную к следующей: нужна подготовка", () => {
    const slots = getDaySlots({ date: D, service: short, rules: rules(), boxIds: ["b1"], busy: existing, now: NOW });
    // 10:00–12:00 + 30 мин = 12:30 → пересекается с 12:00
    expect(slots.find((s) => s.time === "10:00")?.available).toBe(false);
    expect(slots.find((s) => s.time === "09:30")).toBeUndefined();
    // после чужой работы — только после подготовки
    expect(slots.find((s) => s.time === "14:00")?.available).toBe(false);
    expect(slots.find((s) => s.time === "14:30")?.available).toBe(true);
  });

  it("без подготовки работы стыкуются встык", () => {
    const noBuffer = [busy("b1", D, "12:00", D, "14:00")];
    const slots = getDaySlots({ date: D, service: short, rules: rules({ bufferMinutes: 0 }), boxIds: ["b1"], busy: noBuffer, now: NOW });
    expect(slots.find((s) => s.time === "10:00")?.available).toBe(true);
    expect(slots.find((s) => s.time === "14:00")?.available).toBe(true);
  });

  it("второй бокс свободен — время доступно, возвращается свободный бокс", () => {
    const slots = getDaySlots({ date: D, service: short, rules: rules(), boxIds: ["b1", "b2"], busy: existing, now: NOW });
    const s = slots.find((x) => x.time === "12:00")!;
    expect(s.available).toBe(true);
    expect(s.freeBoxIds).toEqual(["b2"]);
  });
});

describe("работы на 2 дня", () => {
  const polish = { durationMinutes: 1200, multiDay: true }; // 20 рабочих часов = 2 полных дня по 10 ч

  it("работа переносится на следующий рабочий день", () => {
    expect(computeFinish(at(D, "10:00"), polish, rules())?.toISOString()).toBe(at("2026-10-06", "20:00").toISOString());
    expect(computeFinish(at(D, "15:00"), polish, rules())?.toISOString()).toBe(at("2026-10-07", "15:00").toISOString());
  });

  it("выходной между днями пропускается (машина стоит в боксе)", () => {
    const r = rules({ schedule: { ...everyDay, closedDates: ["2026-10-06"] } });
    expect(computeFinish(at(D, "10:00"), polish, r)?.toISOString()).toBe(at("2026-10-07", "20:00").toISOString());
  });

  it("однодневная услуга не переносится через ночь", () => {
    expect(computeFinish(at(D, "19:00"), short, rules())).toBeNull();
  });

  it("многодневная запись занимает оба дня", () => {
    const check = checkSlot({ service: polish, rules: rules(), boxIds: ["b1"], busy: [], now: NOW, start: at(D, "10:00") });
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    const booked: BusyRange[] = [{ boxId: "b1", start: at(D, "10:00"), end: check.blockedUntil }];
    const day1 = getDaySlots({ date: D, service: short, rules: rules(), boxIds: ["b1"], busy: booked, now: NOW });
    const day2 = getDaySlots({ date: "2026-10-06", service: short, rules: rules(), boxIds: ["b1"], busy: booked, now: NOW });
    const day3 = getDaySlots({ date: "2026-10-07", service: short, rules: rules(), boxIds: ["b1"], busy: booked, now: NOW });
    expect(free(day1)).toEqual([]);
    expect(free(day2)).toEqual([]);
    expect(free(day3)[0]).toBe("10:00");
  });

  it("многодневную работу нельзя начать, если на второй день бокс занят", () => {
    const tomorrow = [busy("b1", "2026-10-06", "12:00", "2026-10-06", "14:30")];
    const slots = getDaySlots({ date: D, service: polish, rules: rules(), boxIds: ["b1"], busy: tomorrow, now: NOW });
    expect(free(slots)).toEqual([]);
  });
});

describe("проверка времени перед записью", () => {
  it("занятое время отклоняется", () => {
    const existing = [busy("b1", D, "10:00", D, "12:30")];
    const r = checkSlot({ service: short, rules: rules(), boxIds: ["b1"], busy: existing, now: NOW, start: at(D, "11:00") });
    expect(r).toEqual({ ok: false, reason: "busy" });
  });

  it("время не по сетке и нерабочее время отклоняются", () => {
    expect(checkSlot({ service: short, rules: rules(), boxIds: ["b1"], busy: [], now: NOW, start: at(D, "10:10") })).toEqual({
      ok: false,
      reason: "not-on-grid",
    });
    const closed = rules({ schedule: { ...everyDay, closedDates: [D] } });
    expect(checkSlot({ service: short, rules: closed, boxIds: ["b1"], busy: [], now: NOW, start: at(D, "10:00") })).toEqual({
      ok: false,
      reason: "closed",
    });
  });

  it("свободное время возвращает конец работы и конец занятости с подготовкой", () => {
    const r = checkSlot({ service: short, rules: rules(), boxIds: ["b1"], busy: [], now: NOW, start: at(D, "10:00") });
    expect(r.ok && r.finish.toISOString()).toBe(at(D, "12:00").toISOString());
    expect(r.ok && r.blockedUntil.toISOString()).toBe(at(D, "12:30").toISOString());
  });
});
