import { describe, expect, it } from "vitest";
import marafet from "../tenants/marafet45/studio.ts";
import { answerClientFallback, clientSystemPrompt, runClientTool, type ClientToolContext } from "../supabase/functions/_shared/core/assistant.ts";
import { activePromos, isPromoActive, promoDaysLeft, promoIssues, promoLeftText, promoPriceText, promoStats, promoUntilText, resolvePromoId } from "../supabase/functions/_shared/core/promos.ts";
import { zonedInstant } from "../supabase/functions/_shared/core/slots.ts";
import { promoSchema, studioSchema, type Promo } from "../supabase/functions/_shared/core/studioSchema.ts";

// акции — функция тарифа «Студия»; бесплатный тариф проверяется в plan.test.ts
const base = studioSchema.parse({ ...marafet, plan: "studio" });
const tz = base.timezone; // Курган, UTC+5
const promo = (over: Partial<Promo> = {}): Promo =>
  promoSchema.parse({ id: "autumn", title: "Осенний комплекс", serviceIds: ["himchistka"], price: 1250, oldPrice: 2500, endsOn: "2026-10-25", ...over });
const studio = { ...base, promos: [promo(), promo({ id: "old", title: "Старая", endsOn: "2026-10-01" }), promo({ id: "off", title: "Выключена", active: false })] };
const at = (date: string, time: string) => zonedInstant(date, time, tz);

describe("схема акций", () => {
  it("студии без promos проходят схему, список пустой", () => {
    expect(base.promos).toEqual([]);
    expect(promo().active).toBe(true);
  });
  it("цена по акции необязательна, старая цена должна быть больше", () => {
    expect(promoSchema.safeParse({ id: "a3", title: "3+1", serviceIds: ["x"], endsOn: "2026-10-25" }).success).toBe(true);
    const bad = promoSchema.safeParse({ id: "ab", title: "Акция", serviceIds: ["x"], price: 3000, oldPrice: 2500, endsOn: "2026-10-25" });
    expect(bad.success).toBe(false);
    expect(promoSchema.safeParse({ id: "ab", title: "Акция", serviceIds: [], endsOn: "2026-10-25" }).success).toBe(false);
    expect(promoSchema.safeParse({ id: "ab", title: "Акция", serviceIds: ["x"], endsOn: "25.10.2026" }).success).toBe(false);
  });
});

describe("срок акции по часовому поясу студии", () => {
  const p = promo();
  it("действует весь последний день и гаснет в полночь студии", () => {
    expect(isPromoActive(p, at("2026-10-25", "23:59"), tz)).toBe(true);
    expect(isPromoActive(p, at("2026-10-26", "00:00"), tz)).toBe(false);
    expect(isPromoActive(p, at("2026-10-20", "09:00"), tz)).toBe(true);
  });
  it("часовой пояс важен: 19:30 UTC — уже завтра в Кургане", () => {
    const instant = new Date("2026-10-25T19:30:00Z"); // 00:30 26 октября в Кургане
    expect(isPromoActive(p, instant, tz)).toBe(false);
    expect(isPromoActive(p, instant, "Europe/Moscow")).toBe(true);
  });
  it("выключенная акция не действует", () => {
    expect(isPromoActive(promo({ active: false }), at("2026-10-20", "09:00"), tz)).toBe(false);
  });
  it("считает дни и подписывает срок", () => {
    expect(promoDaysLeft(p, at("2026-10-22", "12:00"), tz)).toBe(3);
    expect(promoUntilText(p)).toBe("до 25 октября");
    expect(promoLeftText(p, at("2026-10-22", "12:00"), tz)).toBe("осталось 3 дня");
    expect(promoLeftText(p, at("2026-10-24", "12:00"), tz)).toBe("остался 1 день");
    expect(promoLeftText(p, at("2026-10-25", "12:00"), tz)).toBe("последний день");
    expect(promoLeftText(p, at("2026-10-15", "12:00"), tz)).toBe("осталось 10 дней");
    expect(promoLeftText(p, at("2026-10-04", "12:00"), tz)).toBe("остался 21 день");
  });
  it("в списке только действующие", () => {
    expect(activePromos(studio, at("2026-10-05", "12:00")).map((x) => x.id)).toEqual(["autumn"]);
  });
  it("цена текстом", () => {
    expect(promoPriceText(p)?.replace(/\s/g, " ")).toBe("1 250 ₽ вместо 2 500 ₽");
    expect(promoPriceText(promo({ oldPrice: undefined }))?.replace(/\s/g, " ")).toBe("1 250 ₽");
    expect(promoPriceText(promo({ price: undefined, oldPrice: undefined }))).toBeNull();
  });
});

describe("метка акции в записи", () => {
  const now = at("2026-10-05", "12:00");
  it("сохраняется только для действующей акции и её услуги", () => {
    expect(resolvePromoId(studio, "autumn", "himchistka", now)).toBe("autumn");
    expect(resolvePromoId(studio, "autumn", "motor", now)).toBeNull();
    expect(resolvePromoId(studio, "old", "himchistka", now)).toBeNull();
    expect(resolvePromoId(studio, "off", "himchistka", now)).toBeNull();
    expect(resolvePromoId(studio, "nope", "himchistka", now)).toBeNull();
    expect(resolvePromoId(studio, undefined, "himchistka", now)).toBeNull();
  });
  it("проверка согласованности: услуги из акции должны существовать", () => {
    expect(promoIssues(studio)).toEqual([]);
    expect(promoIssues({ ...studio, promos: [promo({ serviceIds: ["net-takoy"] })] })[0]).toContain("нет услуги");
    expect(promoIssues({ ...studio, promos: [promo(), promo()] }).join()).toContain("повторяется");
  });
  it("считает записи по акциям без отменённых", () => {
    const stats = promoStats(
      [
        { promoId: "autumn", status: "booked" },
        { promoId: "autumn", status: "done" },
        { promoId: "autumn", status: "cancelled" },
        { promoId: "gone", status: "booked" },
        { status: "booked" },
      ],
      studio.promos,
    );
    expect(stats).toEqual([
      { promoId: "autumn", title: "Осенний комплекс", count: 2, cancelled: 1 },
      { promoId: "gone", title: "gone", count: 1, cancelled: 0 },
    ]);
  });
});

describe("помощник клиента и акции", () => {
  const now = at("2026-10-05", "12:00");
  const ctx: ClientToolContext = { studio, now, nearestSlots: async () => [] };
  it("отвечает про действующую акцию и не называет истёкшую", async () => {
    const r = await answerClientFallback("Есть акции?", ctx);
    expect(r.text).toContain("Осенний комплекс");
    expect(r.text).toContain("до 25 октября");
    expect(r.text).not.toContain("Старая");
    expect(r.text).not.toContain("Выключена");
    expect(r.actions[0]).toMatchObject({ kind: "book", promoId: "autumn", serviceId: "himchistka" });
  });
  it("без акций честно говорит, что их нет", async () => {
    const r = await answerClientFallback("какие скидки", { ...ctx, studio: base });
    expect(r.text).toContain("нет");
  });
  it("инструмент list_promos возвращает только действующие и без выдумок", async () => {
    const out = (await runClientTool("list_promos", {}, ctx)) as { id: string; services: string[] }[];
    expect(out.map((x) => x.id)).toEqual(["autumn"]);
    expect(out[0].services).toEqual(["Химчистка салона"]);
    expect(await runClientTool("list_promos", {}, { ...ctx, studio: base })).toHaveProperty("note");
    expect(clientSystemPrompt(studio, now)).toContain("list_promos");
  });
});
