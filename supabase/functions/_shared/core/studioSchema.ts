/**
 * Схема файла настроек студии (tenants/<имя>/studio.ts) и данных студии в базе.
 * Один источник правды: её используют интерфейс, команды studio:* и серверные функции.
 * Модуль чистый (только zod) — работает в браузере, Node и Deno.
 */
import { z } from "zod";

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Время в формате ЧЧ:ММ");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Дата в формате ГГГГ-ММ-ДД");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Цвет в формате #RRGGBB");
/** Внешние ссылки студии — только https: javascript:/data:-ссылка в кнопке «Написать» выполнилась бы у клиента */
const httpsUrl = z.url({ protocol: /^https$/, error: "Ссылка должна начинаться с https://" });
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{1,40}$/, "Латиница, цифры и дефис");

export const dayHoursSchema = z
  .object({ open: hhmm, close: hhmm })
  .refine((d) => d.open < d.close, { message: "Открытие должно быть раньше закрытия" });

export const scheduleSchema = z.object({
  /** null — выходной день недели */
  week: z.object(Object.fromEntries(WEEKDAYS.map((d) => [d, dayHoursSchema.nullable()])) as Record<Weekday, z.ZodNullable<typeof dayHoursSchema>>),
  /** Разовые выходные (праздники, отпуск) */
  closedDates: z.array(isoDate).default([]),
});
export type Schedule = z.infer<typeof scheduleSchema>;

export const priceSchema = z
  .object({
    amount: z.number().int().nonnegative(),
    /** верхняя граница диапазона «2 500–3 500 ₽» */
    to: z.number().int().positive().optional(),
    /** цена «от» */
    from: z.boolean().default(false),
  })
  .refine((p) => p.to === undefined || p.to > p.amount, { message: "Верхняя граница цены должна быть больше нижней" });
export type Price = z.infer<typeof priceSchema>;

export const serviceSchema = z.object({
  id: slug,
  name: z.string().min(2).max(80),
  category: z.string().min(2).max(40),
  description: z.string().max(400).default(""),
  price: priceSchema,
  /** Чистое рабочее время в минутах (в часах работы студии). */
  durationMinutes: z.number().int().min(15).max(60 * 24 * 5),
  /** Работа может продолжаться на следующий рабочий день (машина остаётся в боксе). */
  multiDay: z.boolean().default(false),
  /** false — услуга только в прайсе, онлайн-запись на неё не ведётся */
  bookable: z.boolean().default(true),
  active: z.boolean().default(true),
});
export type Service = z.infer<typeof serviceSchema>;

export const boxSchema = z.object({ id: slug, name: z.string().min(1).max(40), active: z.boolean().default(true) });
export type Box = z.infer<typeof boxSchema>;

export const galleryItemSchema = z.object({
  id: slug,
  /** путь к файлу внутри папки студии (photos/x.jpg) или полный URL */
  photo: z.string().min(3),
  caption: z.string().max(160),
  alt: z.string().max(200).default(""),
});
export type GalleryItem = z.infer<typeof galleryItemSchema>;

export const infoCardSchema = z.object({ title: z.string().min(2).max(60), text: z.string().min(2).max(240) });

/** Акция со сроком: действует до конца дня endsOn по часовому поясу студии, потом скрывается сама */
export const promoSchema = z
  .object({
    id: slug,
    title: z.string().min(2).max(80),
    description: z.string().max(400).default(""),
    /** услуги, на которые действует акция (id из services) */
    serviceIds: z.array(z.string().min(1)).min(1).max(30),
    /** цена по акции, ₽ (необязательна: акции вроде «3+1» без цены) */
    price: z.number().int().positive().optional(),
    oldPrice: z.number().int().positive().optional(),
    /** последний день акции, ГГГГ-ММ-ДД */
    endsOn: isoDate,
    /** путь к фото внутри папки студии или полный URL */
    photo: z.string().min(3).optional(),
    /** владелец может выключить акцию, не удаляя её */
    active: z.boolean().default(true),
  })
  .refine((p) => p.oldPrice === undefined || p.price === undefined || p.oldPrice > p.price, {
    message: "Старая цена должна быть больше цены по акции",
    path: ["oldPrice"],
  });
export type Promo = z.infer<typeof promoSchema>;

export const brandSchema = z.object({
  scheme: z.enum(["dark", "light"]),
  colors: z.object({
    bg: hexColor,
    surface: hexColor,
    surfaceRaised: hexColor,
    border: hexColor,
    text: hexColor,
    textMuted: hexColor,
    /** цвет основной кнопки */
    primary: hexColor,
    primaryHover: hexColor,
    onPrimary: hexColor,
    /** дополнительный акцент (бейджи, выделение выбранного) */
    accent: hexColor,
  }),
  /** Оттенок стекла нижней панели и кнопки на фото, rgba() */
  glassTint: z.string().regex(/^rgba\(/),
  fonts: z.object({
    heading: z.string().min(2),
    body: z.string().min(2),
  }),
  /** вид оформления: classic — фото на весь экран и стекло, editorial — журнальная вёрстка (серифный заголовок, строгая сетка) */
  style: z.enum(["classic", "editorial"]).default("classic"),
  /** радиус кнопок и карточек, px */
  radius: z.number().int().min(0).max(24),
  logo: z.string().min(3),
  logoWide: z.string().min(3).optional(),
  heroPhoto: z.string().min(3),
  /** уменьшенное главное фото для телефонов (studio:publish делает сам) */
  heroPhotoSmall: z.string().min(3).optional(),
});
export type Brand = z.infer<typeof brandSchema>;

/** Ширины главного фото, px: полное и для телефонов (srcset на главной, studio:publish) */
export const HERO_W = 1600;
export const HERO_SMALL_W = 828;

export const studioSchema = z.object({
  slug,
  /** sample — образец: данные графика/боксов типовые, до проверки студией. ready — проверено. */
  status: z.enum(["sample", "ready"]),
  /** тариф: free — до 30 онлайн-записей в месяц и подпись «Запись через Бокс»; studio — без ограничений. Меняет только studio:publish */
  plan: z.enum(["free", "studio"]).default("free"),
  sampleNote: z.string().max(300).optional(),
  /** вид бизнеса: от него зависят слова в приложении (автомобиль и бокс — только в детейлинге) */
  niche: z.enum(["detailing", "beauty"]).default("detailing"),
  name: z.string().min(2).max(60),
  shortName: z.string().min(2).max(30),
  tagline: z.string().min(2).max(120),
  description: z.string().min(10).max(600),
  city: z.string().min(2),
  address: z.string().min(3),
  timezone: z.string().min(3),
  contacts: z.object({
    phoneDisplay: z.string().min(5),
    phoneE164: z.string().regex(/^\+\d{10,15}$/),
    vk: httpsUrl.optional(),
    vkMessage: httpsUrl.optional(),
    telegram: httpsUrl.optional(),
    mapUrl: httpsUrl.optional(),
  }),
  brand: brandSchema,
  /** карточки студии на картах, куда клиент идёт за отзывом после визита (только https) */
  reviewLinks: z
    .object({
      gis: httpsUrl.optional(),
      yandex: httpsUrl.optional(),
    })
    .optional(),
  /** реквизиты для политики конфиденциальности (оператор персональных данных — студия). Обязательны для status: ready */
  legal: z
    .object({
      /** «ИП Иванов Иван Иванович» или «ООО „Марафет“» */
      operator: z.string().min(5).max(200),
      inn: z.string().regex(/^\d{10}(\d{2})?$/, "ИНН — 10 или 12 цифр"),
      /** почта для запросов клиентов о их данных */
      email: z.email(),
    })
    .optional(),
  infoCards: z.array(infoCardSchema).length(3),
  /** акции со сроком: блок «Акции» на главной, страница /promo/<id>, метка в записи */
  promos: z.array(promoSchema).max(20).default([]),
  /** необязательный блок «О мастере / О студии»: фото берётся из галереи по id */
  about: z
    .object({
      title: z.string().min(2).max(60),
      photoId: z.string().optional(),
      paragraphs: z.array(z.string().min(2).max(500)).min(1).max(4),
    })
    .optional(),
  booking: z.object({
    slotStepMinutes: z.number().int().min(10).max(120),
    /** подготовка бокса между машинами */
    bufferMinutes: z.number().int().min(0).max(240),
    /** за сколько минут до начала ещё можно записаться онлайн */
    minLeadMinutes: z.number().int().min(0).max(60 * 48),
    /** на сколько дней вперёд открыта запись */
    horizonDays: z.number().int().min(1).max(120),
    /** клиент может отменить онлайн не позднее чем за N часов */
    cancelUntilHours: z.number().int().min(0).max(168),
    rules: z.array(z.string().max(200)).max(6).default([]),
  }),
  schedule: scheduleSchema,
  boxes: z.array(boxSchema).min(1),
  services: z.array(serviceSchema).min(1),
  gallery: z.array(galleryItemSchema).default([]),
  assistant: z.object({
    clientExamples: z.array(z.string().max(80)).min(1).max(4),
  }),
  pwa: z.object({
    shortName: z.string().min(2).max(12),
    icon: z.string().min(3),
  }),
});
export type StudioConfig = z.infer<typeof studioSchema>;
export type StudioConfigInput = z.input<typeof studioSchema>;

/** Хелпер для tenants/<имя>/studio.ts — даёт подсказки редактора и проверку типов. */
export function defineStudio(config: StudioConfigInput): StudioConfigInput {
  return config;
}

/** Данные, которые владелец может менять в кабинете (без slug/status). */
export const studioEditableSchema = studioSchema.pick({
  name: true,
  shortName: true,
  tagline: true,
  description: true,
  address: true,
  contacts: true,
  brand: true,
  legal: true,
  reviewLinks: true,
  infoCards: true,
  promos: true,
  schedule: true,
  booking: true,
});
export type StudioEditable = z.infer<typeof studioEditableSchema>;
/**
 * Частичное сохранение из кабинета. promos здесь без значения по умолчанию: у .partial() зашитое «[]»
 * подставилось бы при любом сохранении и стёрло акции.
 */
export const studioPatchSchema = studioEditableSchema.partial().extend({ promos: z.array(promoSchema).max(20).optional() });

// ---------- контраст (WCAG) ----------

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Пары цветов, которые обязаны проходить WCAG AA (4.5:1). */
export function brandContrastIssues(brand: Brand): string[] {
  const c = brand.colors;
  const pairs: [string, string, string][] = [
    ["Текст на фоне", c.text, c.bg],
    ["Текст на карточке", c.text, c.surface],
    ["Вторичный текст на фоне", c.textMuted, c.bg],
    ["Вторичный текст на карточке", c.textMuted, c.surface],
    ["Надпись основной кнопки", c.onPrimary, c.primary],
    ["Надпись основной кнопки (наведение)", c.onPrimary, c.primaryHover],
  ];
  return pairs
    .filter(([, fg, bg]) => contrastRatio(fg, bg) < 4.5)
    .map(([label, fg, bg]) => `${label}: контраст ${contrastRatio(fg, bg).toFixed(2)}:1 < 4.5:1 (${fg} на ${bg})`);
}

/**
 * Защита при показе: настройки владелец может записать и в обход проверки схемы (прямой запрос к базе),
 * поэтому ссылки проверяются ещё раз перед тем, как попасть в href. Разрешены https и tel.
 */
export function safeHref(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (/^tel:\+?\d{5,15}$/.test(url)) return url;
  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}
