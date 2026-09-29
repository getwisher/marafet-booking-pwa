import { describe, expect, it } from "vitest";
import { Pseudonyms, scrubPersonal } from "../supabase/functions/_shared/core/privacy.ts";
import { runOwnerTool, type OwnerToolContext } from "../supabase/functions/_shared/core/assistant.ts";
import type { BookingFull } from "../supabase/functions/_shared/core/booking.ts";

describe("scrubPersonal — что не уходит в модель", () => {
  it("телефоны в любом написании", () => {
    for (const p of ["+7 919 584-64-37", "89195846437", "8 (919) 584 64 37", "+79195846437", "919-584-64-37"]) {
      expect(scrubPersonal(`мой номер ${p}, перезвоните`)).toBe("мой номер [телефон скрыт], перезвоните");
    }
  });

  it("почта и госномер", () => {
    expect(scrubPersonal("пишите ivan.p@mail.ru")).toBe("пишите [почта скрыта]");
    expect(scrubPersonal("Лада Веста А123ВС45")).toBe("Лада Веста [номер скрыт]");
    expect(scrubPersonal("Kia Rio a 123 bc 145")).toBe("Kia Rio [номер скрыт]");
  });

  it("цены, время, даты и модели машин не трогает", () => {
    const s = "Химчистка от 15 000 ₽, завтра с 10:00 до 20:00, 2026-10-05, BMW X5, Лада 2107, Audi A4";
    expect(scrubPersonal(s)).toBe(s);
  });
});

describe("Pseudonyms — имена клиентов метками", () => {
  it("одно имя — одна метка, обратная замена в ответе", () => {
    const p = new Pseudonyms();
    expect(p.alias("Иван Петров")).toBe("[К1]");
    expect(p.alias("Анна")).toBe("[К2]");
    expect(p.alias("иван петров")).toBe("[К1]");
    expect(p.restore("В 10:00 [К1], в 12:00 [К2]; [К9] не знаем")).toBe("В 10:00 Иван Петров, в 12:00 Анна; [К9] не знаем");
  });

  it("история диалога с настоящими именами снова метится", () => {
    const p = new Pseudonyms();
    p.alias("Анна");
    p.alias("Анна Смирнова");
    expect(p.hide("Завтра Анна Смирнова и Анна. Анналы не трогаем")).toBe("Завтра [К2] и [К1]. Анналы не трогаем");
  });
});

describe("помощник владельца: в модель не уходят имена и номера", () => {
  const booking = {
    id: "1",
    studioSlug: "marafet45",
    serviceId: "himchistka",
    serviceName: "Химчистка салона",
    start: "2026-10-06T07:00:00.000Z",
    finish: "2026-10-06T12:00:00.000Z",
    blockedUntil: "2026-10-06T12:30:00.000Z",
    status: "booked",
    customerName: "Иван Петров",
    car: "Kia Rio А123ВС45",
    priceText: "от 1 500 ₽",
    boxId: "box-2",
    phone: "+79190000000",
    comment: "",
    source: "online",
    createdAt: "2026-10-01T00:00:00.000Z",
    paid: 0,
    refunded: 0,
  } satisfies BookingFull;
  const ctx: OwnerToolContext = {
    timezone: "Asia/Yekaterinburg",
    now: new Date("2026-10-05T06:00:00.000Z"),
    bookings: async () => [booking],
    payments: async () => [],
  };

  it("с метками — ни имени, ни госномера, ни телефона", async () => {
    const pseudonyms = new Pseudonyms();
    const out = JSON.stringify(await runOwnerTool("bookings_for_period", { from_date: "2026-10-06" }, { ...ctx, pseudonyms }));
    expect(out).toContain("[К1]");
    expect(out).toContain("Kia Rio");
    expect(out).not.toMatch(/Иван|А123ВС45|79190000000/);
    expect(pseudonyms.restore("Завтра [К1]")).toBe("Завтра Иван Петров");
  });

  it("без меток (запасной режим, ответ не покидает сервер) — имя как есть", async () => {
    const out = JSON.stringify(await runOwnerTool("bookings_for_period", { from_date: "2026-10-06" }, ctx));
    expect(out).toContain("Иван Петров");
  });
});
