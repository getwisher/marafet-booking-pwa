import { describe, expect, it } from "vitest";
import marafet from "../tenants/marafet45/studio.ts";
import { reviewTargets } from "../src/lib/review.ts";
import { countsTowardLimit, FREE_MONTHLY_ONLINE, hasFeature, limitMessage, limitReached, monthStart, STUDIO_FEATURES } from "../supabase/functions/_shared/core/plan.ts";
import { activePromos, resolvePromoId } from "../supabase/functions/_shared/core/promos.ts";
import { settingsFromConfig, studioFromRows, type StudioRow } from "../supabase/functions/_shared/core/rows.ts";
import { zonedInstant } from "../supabase/functions/_shared/core/slots.ts";
import { studioPatchSchema, studioSchema } from "../supabase/functions/_shared/core/studioSchema.ts";

const base = studioSchema.parse(marafet);
const tz = base.timezone; // Курган, UTC+5

describe("тариф в настройках студии", () => {
  it("по умолчанию бесплатный, studio тоже проходит, чужие значения — нет", () => {
    expect(base.plan).toBe("free");
    expect(studioSchema.parse({ ...marafet, plan: "studio" }).plan).toBe("studio");
    expect(studioSchema.safeParse({ ...marafet, plan: "gold" }).success).toBe(false);
  });
  it("владелец не может сменить тариф из кабинета: поля нет в схеме сохранения", () => {
    const patch = studioPatchSchema.parse({ plan: "studio", tagline: "Новая строка" });
    expect(patch).not.toHaveProperty("plan");
  });
  it("тариф хранится колонкой, а не в settings; старые строки без колонки читаются как free", () => {
    expect(settingsFromConfig({ ...base, plan: "studio" })).not.toHaveProperty("plan");
    const row: StudioRow = { id: "s1", slug: base.slug, status: base.status, published: true, timezone: tz, settings: settingsFromConfig(base) };
    expect(studioFromRows(row, [], [], []).plan).toBe("free");
    expect(studioFromRows({ ...row, plan: "studio" }, [], [], []).plan).toBe("studio");
  });
});

describe("месяц считается по часовому поясу студии", () => {
  it("1-е число начинается в полночь студии", () => {
    expect(monthStart(zonedInstant("2026-10-23", "13:00", tz), tz).toISOString()).toBe(zonedInstant("2026-10-01", "00:00", tz).toISOString());
  });
  it("19:30 UTC 31 октября — уже ноябрь в Кургане, но ещё октябрь в Москве", () => {
    const instant = new Date("2026-10-31T19:30:00Z");
    expect(monthStart(instant, tz).toISOString()).toBe(zonedInstant("2026-11-01", "00:00", tz).toISOString());
    expect(monthStart(instant, "Europe/Moscow").toISOString()).toBe(zonedInstant("2026-10-01", "00:00", "Europe/Moscow").toISOString());
  });
});

describe("что расходует лимит", () => {
  const from = zonedInstant("2026-10-01", "00:00", tz);
  const inMonth = zonedInstant("2026-10-05", "10:00", tz).toISOString();
  const before = zonedInstant("2026-09-30", "23:59", tz).toISOString();
  it("только онлайн-записи этого месяца, кроме отменённых", () => {
    expect(countsTowardLimit({ source: "online", status: "booked", createdAt: inMonth }, from)).toBe(true);
    expect(countsTowardLimit({ source: "online", status: "done", createdAt: inMonth }, from)).toBe(true);
    expect(countsTowardLimit({ source: "online", status: "no_show", createdAt: inMonth }, from)).toBe(true);
    expect(countsTowardLimit({ source: "online", status: "cancelled", createdAt: inMonth }, from)).toBe(false);
    expect(countsTowardLimit({ source: "manual", status: "booked", createdAt: inMonth }, from)).toBe(false);
    expect(countsTowardLimit({ source: "online", status: "booked", createdAt: before }, from)).toBe(false);
  });
  it("бесплатный тариф закрывается на 30-й записи, «Студия» — никогда", () => {
    expect(FREE_MONTHLY_ONLINE).toBe(30);
    expect(limitReached("free", 29)).toBe(false);
    expect(limitReached("free", 30)).toBe(true);
    expect(limitReached("studio", 500)).toBe(false);
  });
  it("клиенту предлагают позвонить и показывают телефон студии", () => {
    expect(limitMessage(base.contacts.phoneDisplay)).toContain(base.contacts.phoneDisplay);
  });
});

describe("функции «Студии» на бесплатном тарифе закрыты", () => {
  const now = zonedInstant("2026-10-23", "13:00", tz);
  const service = base.services.find((s) => s.bookable)!;
  const promo = { id: "autumn", title: "Осень", description: "", serviceIds: [service.id], endsOn: "2026-10-31", active: true };
  const withExtras = { ...base, promos: [promo], reviewLinks: { gis: "https://2gis.ru/kurgan/firm/1/tab/reviews" } };
  const free = { ...withExtras, plan: "free" as const };
  const studio = { ...withExtras, plan: "studio" as const };

  it("push, напоминания, акции и отзывы — только в «Студии»", () => {
    expect(STUDIO_FEATURES).toEqual(["push", "reminders", "promos", "reviews"]);
    for (const f of STUDIO_FEATURES) {
      expect(hasFeature("free", f)).toBe(false);
      expect(hasFeature("studio", f)).toBe(true);
    }
  });
  it("акции: клиент их не видит, а запись по ссылке акции проходит без метки", () => {
    expect(activePromos(free, now)).toEqual([]);
    expect(resolvePromoId(free, "autumn", service.id, now)).toBeNull();
    expect(activePromos(studio, now).map((p) => p.id)).toEqual(["autumn"]);
    expect(resolvePromoId(studio, "autumn", service.id, now)).toBe("autumn");
  });
  it("отзывы: ссылки заданы, но кнопок нет", () => {
    expect(reviewTargets(free)).toEqual([]);
    expect(reviewTargets(studio)).toHaveLength(1);
  });
});
