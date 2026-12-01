/**
 * Ссылки студии и готовые тексты для публикации: главная, запись, акции.
 * Чистые функции — проверяются тестами без браузера.
 */
import { describeSchedule } from "@core/assistant.ts";
import { activePromos, promoLeftText, promoPriceText, promoUntilText } from "@core/promos.ts";
import type { Promo, StudioConfig } from "@core/studioSchema.ts";

export interface ShareLink {
  id: string;
  label: string;
  url: string;
  /** на эту ссылку делается QR-код для печати */
  qr: boolean;
  /** подпись под QR-кодом на печатной картинке */
  caption: string;
}

/** Корень сайта студии: https://домен/s/<имя> */
export function studioRoot(origin: string, slug: string): string {
  return `${origin.replace(/\/+$/, "")}/s/${slug}`;
}

/** Ссылки: главная, запись и каждая действующая акция */
export function shareLinks(studio: Pick<StudioConfig, "slug" | "promos" | "timezone" | "plan" | "shortName">, origin: string, now: Date): ShareLink[] {
  const root = studioRoot(origin, studio.slug);
  return [
    { id: "home", label: "Главная страница", url: `${root}/`, qr: false, caption: studio.shortName },
    { id: "book", label: "Онлайн-запись", url: `${root}/zapis`, qr: true, caption: `${studio.shortName} · запись онлайн` },
    ...activePromos(studio, now).map((p) => ({
      id: `promo-${p.id}`,
      label: `Акция: ${p.title}`,
      url: `${root}/promo/${p.id}`,
      qr: true,
      caption: p.title,
    })),
  ];
}

/** Пост в группу ВК: «Теперь можно записаться онлайн…» */
export function bookingPost(studio: Pick<StudioConfig, "name" | "address" | "city" | "schedule">, url: string): string {
  return [
    "Теперь можно записаться онлайн!",
    "",
    "Выберите услугу и свободное время — без звонков и переписки, запись приходит нам сразу. Если планы изменятся, запись можно отменить по той же ссылке.",
    "",
    `Записаться: ${url}`,
    "",
    `${studio.name} · ${studio.city}, ${studio.address}`,
    `Работаем: ${describeSchedule(studio)}`,
  ].join("\n");
}

/** Пост об акции со сроком и ссылкой */
export function promoPost(studio: Pick<StudioConfig, "name" | "timezone">, promo: Promo, url: string, now: Date): string {
  const price = promoPriceText(promo);
  return [
    `${promo.title}`,
    ...(promo.description ? ["", promo.description] : []),
    "",
    [price, `${promoUntilText(promo)}, ${promoLeftText(promo, now, studio.timezone)}`].filter(Boolean).join(" · "),
    "",
    `Записаться онлайн: ${url}`,
    "",
    studio.name,
  ].join("\n");
}
