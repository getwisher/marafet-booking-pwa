import { describe, expect, it } from "vitest";
import marafet from "../tenants/marafet45/studio.ts";
import { brandContrastIssues, contrastRatio, studioSchema } from "../supabase/functions/_shared/core/studioSchema.ts";
import { canClientCancel, createBookingSchema, formatDuration, formatPrice, normalizePhone } from "../supabase/functions/_shared/core/booking.ts";

const nb = (s: string) => s.replace(/\s/g, " ");

describe("настройки студии", () => {
  it("МАРАФЕТ_45 проходит схему и помечен как образец", () => {
    const s = studioSchema.parse(marafet);
    expect(s.status).toBe("sample");
    expect(s.boxes).toHaveLength(1);
    expect(s.booking.bufferMinutes).toBe(30);
    expect(s.schedule.week.mon).toEqual({ open: "10:00", close: "20:00" });
  });

  it("цены Марафета совпадают с сайтом", () => {
    const s = studioSchema.parse(marafet);
    const price = (id: string) => nb(formatPrice(s.services.find((x) => x.id === id)!.price));
    expect(price("himchistka")).toBe("от 1 500 ₽");
    expect(price("motor")).toBe("2 500–3 500 ₽");
    expect(price("polirovka")).toBe("от 10 000 ₽");
    expect(price("tint-strip")).toBe("800 ₽");
  });

  it("фирменные цвета проходят WCAG AA", () => {
    const s = studioSchema.parse(marafet);
    expect(brandContrastIssues(s.brand)).toEqual([]);
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });

  it("ошибки схемы указывают на поле", () => {
    const bad = studioSchema.safeParse({ ...marafet, slug: "Марафет", boxes: [] });
    expect(bad.success).toBe(false);
    const paths = bad.error!.issues.map((i) => i.path.join("."));
    expect(paths).toContain("slug");
    expect(paths).toContain("boxes");
  });
});

describe("ввод клиента", () => {
  it("телефон приводится к +7", () => {
    expect(normalizePhone("8 (919) 584-64-37")).toBe("+79195846437");
    expect(normalizePhone("9195846437")).toBe("+79195846437");
    expect(normalizePhone("12345")).toBeNull();
  });

  it("запись проверяется целиком", () => {
    const ok = createBookingSchema.safeParse({
      studioSlug: "marafet45",
      serviceId: "himchistka",
      start: "2026-10-05T05:00:00.000Z",
      idempotencyKey: "0f8fad5b-d9cb-469f-a165-70867728950e",
      name: "Иван",
      phone: "+7 919 000-00-00",
      car: "Kia Rio",
    });
    expect(ok.success).toBe(true);
    const bad = createBookingSchema.safeParse({
      studioSlug: "marafet45",
      serviceId: "x",
      start: "завтра",
      idempotencyKey: "1",
      name: "",
      phone: "1",
      car: "",
    });
    expect(bad.success).toBe(false);
    expect(bad.error!.issues.length).toBeGreaterThanOrEqual(5);
  });

  it("длительность и правила отмены", () => {
    expect(formatDuration(1200, true)).toBe("до 2 дней");
    expect(formatDuration(90, false)).toBe("1 ч 30 мин");
    const start = new Date("2026-10-05T05:00:00Z");
    expect(canClientCancel("booked", start, new Date("2026-10-05T01:00:00Z"), 3)).toBe(true);
    expect(canClientCancel("booked", start, new Date("2026-10-05T03:00:00Z"), 3)).toBe(false);
    expect(canClientCancel("done", start, new Date("2026-10-01T00:00:00Z"), 3)).toBe(false);
  });
});

describe("юридическое", () => {
  it("образец закрыт от поисковиков, подтверждённая студия — нет", async () => {
    const { headFor } = await import("../build/tenantPwa.ts");
    const s = studioSchema.parse(marafet);
    expect(headFor(s)).toContain('name="robots" content="noindex, nofollow"');
    expect(headFor({ ...s, status: "ready" })).not.toContain("robots");
  });

  it("реквизиты: ИНН 10 или 12 цифр, почта обязательна", () => {
    const legal = { operator: "ИП Иванов Иван Иванович", inn: "450100000000", email: "studio@example.ru" };
    expect(studioSchema.parse({ ...marafet, legal }).legal?.inn).toBe("450100000000");
    expect(studioSchema.safeParse({ ...marafet, legal: { ...legal, inn: "12345" } }).success).toBe(false);
    expect(studioSchema.safeParse({ ...marafet, legal: { ...legal, email: "" } }).success).toBe(false);
  });
});
