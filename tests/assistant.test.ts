import { describe, expect, it } from "vitest";
import marafet from "../tenants/marafet45/studio.ts";
import { studioSchema } from "../supabase/functions/_shared/core/studioSchema.ts";
import {
  answerClientFallback,
  answerOwnerFallback,
  describeSchedule,
  matchServices,
  runClientTool,
  type ClientToolContext,
  type OwnerToolContext,
} from "../supabase/functions/_shared/core/assistant.ts";
import { findNearestSlots, zonedInstant } from "../supabase/functions/_shared/core/slots.ts";
import type { BookingFull, Payment } from "../supabase/functions/_shared/core/booking.ts";

const nb = (s: string) => s.replace(/\s/g, " ");
const studio = studioSchema.parse(marafet);
const now = zonedInstant("2026-10-05", "08:00", studio.timezone);
const ctx: ClientToolContext = {
  studio,
  now,
  async nearestSlots(serviceId, fromDate, limit) {
    const svc = studio.services.find((s) => s.id === serviceId)!;
    return findNearestSlots({
      service: svc,
      rules: { ...studio.booking, timezone: studio.timezone, schedule: studio.schedule },
      boxIds: studio.boxes.map((b) => b.id),
      busy: [],
      now,
      fromDate,
      limit,
    }).map((x) => ({ date: x.date, start: x.slot.start, time: x.slot.time }));
  },
};

describe("клиентский помощник, запасной режим", () => {
  it("«Сколько стоит полировка?» — обе полировки с реальными ценами", async () => {
    const r = await answerClientFallback("Сколько стоит полировка?", ctx);
    expect(r.mode).toBe("fallback");
    expect(r.text).toContain("Полировка фар");
    expect(r.text).toContain("Полировка кузова");
    expect(nb(r.text)).toContain("от 10 000 ₽");
  });

  it("«Когда ближайшее окно?» без услуги — уточняющий вопрос", async () => {
    const r = await answerClientFallback("Когда ближайшее окно?", ctx);
    expect(r.text).toMatch(/На какую услугу/);
    expect(r.suggestions.length).toBeGreaterThan(1);
  });

  it("окно для конкретной услуги — из расчёта, с кнопкой записи", async () => {
    const r = await answerClientFallback("Ближайшее окно: Химчистка салона", ctx);
    expect(r.text).toContain("10:00");
    expect(r.actions[0]).toMatchObject({ kind: "book", serviceId: "himchistka" });
  });

  it("«Как найти студию?» — адрес и маршрут", async () => {
    const r = await answerClientFallback("Как найти студию?", ctx);
    expect(r.text).toContain("Кремлёва, 6б");
    expect(r.actions.map((a) => a.kind)).toEqual(["route", "call", "vk"]);
  });

  it("непонятный вопрос — честно предлагает позвонить или написать", async () => {
    const r = await answerClientFallback("Расскажи анекдот", ctx);
    expect(r.actions.map((a) => a.kind)).toEqual(["call", "vk"]);
  });

  it("инструменты не отдают данные клиентов", async () => {
    const info = (await runClientTool("studio_info", {}, ctx)) as Record<string, unknown>;
    expect(Object.keys(info)).not.toContain("bookings");
    expect(await runClientTool("list_bookings", {}, ctx)).toEqual({ error: "unknown tool" });
  });

  it("график описывается по-человечески, услуги находятся по словам", () => {
    expect(describeSchedule(studio)).toBe("ежедневно 10:00–20:00");
    expect(matchServices("тонировка лобового", studio.services).map((s) => s.id)).toEqual(["tint-windshield"]);
  });
});

describe("помощник владельца, запасной режим", () => {
  const b = (id: string, date: string, time: string, status: BookingFull["status"], paid = 0): BookingFull => {
    const t = zonedInstant(date, time, studio.timezone).toISOString();
    return {
      id,
      studioSlug: "marafet45",
      serviceId: "himchistka",
      serviceName: "Химчистка салона",
      start: t,
      finish: t,
      blockedUntil: t,
      status,
      customerName: "Иван",
      car: "Kia Rio",
      priceText: "от 1 500 ₽",
      boxId: "box-2",
      phone: "+79190000000",
      comment: "",
      source: "online",
      createdAt: now.toISOString(),
      paid,
      refunded: 0,
    };
  };
  const bookings = [b("1", "2026-10-05", "10:00", "done", 3000), b("2", "2026-10-06", "12:00", "booked"), b("3", "2026-10-07", "12:00", "cancelled")];
  const payments: Payment[] = [
    { id: "p1", bookingId: "1", kind: "payment", amount: 3000, method: "cash", createdAt: zonedInstant("2026-10-05", "15:00", studio.timezone).toISOString() },
    { id: "p2", bookingId: "1", kind: "refund", amount: 500, method: "cash", createdAt: zonedInstant("2026-10-05", "16:00", studio.timezone).toISOString() },
  ];
  const octx: OwnerToolContext = {
    timezone: studio.timezone,
    now,
    async bookings(from, to) {
      return bookings.filter((x) => x.start >= from && x.start < to);
    },
    async payments(from, to) {
      return payments.filter((x) => x.createdAt >= from && x.createdAt < to);
    },
  };

  it("«Что у меня завтра?»", async () => {
    const r = await answerOwnerFallback("Что у меня завтра?", octx);
    expect(r.text).toContain("Записи завтра (1)");
    expect(r.text).toContain("12:00");
  });

  it("«Сколько машин было на неделе?»", async () => {
    const r = await answerOwnerFallback("Сколько машин было на неделе?", octx);
    expect(r.text).toContain("записей 2");
    expect(r.text).toContain("отмен 1");
  });

  it("«Сколько денег получено?» — оплаты минус возвраты", async () => {
    const r = await answerOwnerFallback("Сколько денег получено на неделе?", octx);
    expect(nb(r.text)).toContain("итого 2 500 ₽");
  });
});
