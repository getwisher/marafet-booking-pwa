import { describe, expect, it } from "vitest";
import marafet from "../tenants/marafet45/studio.ts";
import { reviewRequestText, reviewTargets } from "../src/lib/review.ts";
import { studioSchema } from "../supabase/functions/_shared/core/studioSchema.ts";

const base = studioSchema.parse(marafet);
const gis = "https://2gis.ru/kurgan/firm/123/tab/reviews";
const yandex = "https://yandex.ru/maps/org/marafet/456/reviews/";

describe("ссылки на отзывы", () => {
  it("поле необязательное: студии без него проходят схему", () => {
    expect(base.reviewLinks).toBeUndefined();
    expect(reviewTargets(base)).toEqual([]);
  });

  it("принимает только https", () => {
    expect(studioSchema.safeParse({ ...marafet, reviewLinks: { gis, yandex } }).success).toBe(true);
    expect(studioSchema.safeParse({ ...marafet, reviewLinks: { gis: "http://2gis.ru/x" } }).success).toBe(false);
    expect(studioSchema.safeParse({ ...marafet, reviewLinks: { yandex: "javascript:alert(1)" } }).success).toBe(false);
  });

  it("кнопки: только заданные ссылки, 2ГИС раньше Яндекса", () => {
    expect(reviewTargets({ plan: "studio", reviewLinks: { gis, yandex } }).map((t) => t.label)).toEqual(["2ГИС", "Яндекс Карты"]);
    expect(reviewTargets({ plan: "studio", reviewLinks: { yandex } }).map((t) => t.label)).toEqual(["Яндекс Карты"]);
    // даже если в базу записали небезопасную ссылку в обход схемы, кнопки не будет
    expect(reviewTargets({ plan: "studio", reviewLinks: { gis: "javascript:alert(1)" } as never })).toEqual([]);
  });

  it("текст просьбы короткий, со ссылками и без имён", () => {
    const text = reviewRequestText(base, reviewTargets({ plan: "studio", reviewLinks: { gis, yandex } }));
    expect(text).toContain(`«${base.shortName}»`);
    expect(text).toContain(`2ГИС: ${gis}`);
    expect(text).toContain(`Яндекс Карты: ${yandex}`);
    expect(text.length).toBeLessThan(400);
  });
});
