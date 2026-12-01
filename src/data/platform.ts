/**
 * Сведения о самом сервисе записи (общие для всех студий) — для политики конфиденциальности.
 * При переезде базы или смене обработчика правится только этот файл.
 */
export const PLATFORM = {
  /** кто обрабатывает данные по поручению студии */
  processor: "разработчик сервиса онлайн-записи (обработчик по поручению студии, ст. 6 ч. 3 152-ФЗ)",
  /** где хранятся данные: контакты — «сейф» в РФ (Yandex Cloud), запись без контактов — Supabase (ЕС) */
  dataLocation:
    "так: имя, телефон и комментарий — в базе данных Yandex Cloud на территории Российской Федерации; " +
    "сведения о записи без контактов (услуга, время, уточнение клиента) — в облачной базе Supabase (Ирландия, ЕС)",
  /** дата текущей редакции политики */
  policyDate: "30.09.2026",
  /** сколько хранятся данные записи */
  retentionYears: 3,
};

/**
 * Страница сервиса для владельцев студий — на неё ведёт подпись «Запись через Бокс» у бесплатного тарифа.
 * Пока у страницы нет своего домена, адрес задаётся VITE_BOKS_URL при сборке; без него подпись ведёт в Telegram.
 */
export const BOKS_URL = import.meta.env.VITE_BOKS_URL || "https://t.me/makarow_k";

/** Ссылка подписи с меткой студии: в заявках видно, с чьего сайта пришёл владелец */
export function boksBadgeHref(studioSlug: string): string {
  if (!BOKS_URL.startsWith("https://") || BOKS_URL.startsWith("https://t.me/")) return BOKS_URL;
  const u = new URL(BOKS_URL);
  u.searchParams.set("utm_source", "studio");
  u.searchParams.set("utm_medium", "badge");
  u.searchParams.set("utm_campaign", studioSlug);
  return u.toString();
}
