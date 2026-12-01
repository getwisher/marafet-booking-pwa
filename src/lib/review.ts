/**
 * Отзывы о студии на картах: ссылки из настроек и текст просьбы.
 * Никаких автоматических отправок: владелец копирует текст и сам отправляет клиенту.
 * Просьба одинаковая для всех клиентов и не отсеивает недовольных: правила 2ГИС и Яндекса такое запрещают.
 */
import { hasFeature } from "@core/plan.ts";
import { safeHref, type StudioConfig } from "@core/studioSchema.ts";

export interface ReviewTarget {
  id: "gis" | "yandex";
  label: string;
  url: string;
}

/** Ссылки на отзывы. На бесплатном тарифе их нет: просьбы об отзыве — функция «Студии». */
export function reviewTargets(studio: Pick<StudioConfig, "reviewLinks" | "plan">): ReviewTarget[] {
  if (!hasFeature(studio.plan, "reviews")) return [];
  const l = studio.reviewLinks;
  const list: { id: ReviewTarget["id"]; label: string; url: string | undefined }[] = [
    { id: "gis", label: "2ГИС", url: safeHref(l?.gis) },
    { id: "yandex", label: "Яндекс Карты", url: safeHref(l?.yandex) },
  ];
  return list.filter((x): x is ReviewTarget => !!x.url);
}

/** Короткий текст для мессенджера: без имени клиента и без данных о визите */
export function reviewRequestText(studio: Pick<StudioConfig, "shortName">, targets: ReviewTarget[]): string {
  return [
    `Спасибо, что были у нас в «${studio.shortName}»! Если вам понравилось, оставьте, пожалуйста, отзыв — это займёт минуту и очень нам поможет:`,
    ...targets.map((t) => `${t.label}: ${t.url}`),
  ].join("\n");
}
