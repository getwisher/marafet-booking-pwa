import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import marafet from "../tenants/marafet45/studio.ts";
import { qrMatrix, qrRgba } from "../src/lib/qr.ts";
import { bookingPost, promoPost, shareLinks, studioRoot } from "../src/lib/share.ts";
import { zonedInstant } from "../supabase/functions/_shared/core/slots.ts";
import { promoSchema, studioSchema } from "../supabase/functions/_shared/core/studioSchema.ts";

// акции — функция тарифа «Студия»; бесплатный тариф проверяется в plan.test.ts
const base = studioSchema.parse({ ...marafet, plan: "studio" });
const promo = promoSchema.parse({ id: "autumn", title: "Осенний комплекс", description: "Мест мало.", serviceIds: ["himchistka"], price: 1250, oldPrice: 2500, endsOn: "2026-10-25" });
const old = promoSchema.parse({ id: "old", title: "Старая", serviceIds: ["himchistka"], endsOn: "2026-10-01" });
const studio = { ...base, promos: [promo, old] };
const now = zonedInstant("2026-10-22", "12:00", base.timezone);

describe("ссылки студии", () => {
  it("главная, запись и только действующие акции", () => {
    const links = shareLinks(studio, "https://example.ru/", now);
    expect(links.map((l) => l.url)).toEqual(["https://example.ru/s/marafet45/", "https://example.ru/s/marafet45/zapis", "https://example.ru/s/marafet45/promo/autumn"]);
    expect(links.filter((l) => l.qr).map((l) => l.id)).toEqual(["book", "promo-autumn"]);
    expect(studioRoot("https://example.ru///", "x")).toBe("https://example.ru/s/x");
  });
  it("без акций — две ссылки", () => {
    expect(shareLinks(base, "https://example.ru", now)).toHaveLength(2);
  });
});

describe("готовые тексты", () => {
  it("пост о записи содержит ссылку, адрес и график", () => {
    const t = bookingPost(studio, "https://example.ru/s/marafet45/zapis");
    expect(t).toContain("Теперь можно записаться онлайн");
    expect(t).toContain("https://example.ru/s/marafet45/zapis");
    expect(t).toContain(studio.address);
    expect(t).toMatch(/Работаем: .*\d{2}:\d{2}/);
  });
  it("пост об акции: цена, срок, ссылка — и ничего лишнего", () => {
    const t = promoPost(studio, promo, "https://example.ru/s/marafet45/promo/autumn", now).replace(/\s/g, " ");
    expect(t).toContain("Осенний комплекс");
    expect(t).toContain("1 250 ₽ вместо 2 500 ₽");
    expect(t).toContain("до 25 октября, осталось 3 дня");
    expect(t).toContain("https://example.ru/s/marafet45/promo/autumn");
  });
});

describe("QR-код читается", () => {
  for (const url of ["https://example.ru/s/marafet45/zapis", "https://klub-krasoty-api.vercel.app/s/api-chelyabinsk/promo/akciya-3-plus-1-osen-2026"]) {
    it(`расшифровывается в ту же ссылку: ${url.length} символов`, async () => {
      const m = await qrMatrix(url);
      const { data, size } = qrRgba(m, 8);
      const decoded = jsQR(data, size, size);
      expect(decoded?.data).toBe(url);
    });
  }
});
