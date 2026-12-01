/**
 * Помощники клиента и владельца: инструменты (только чтение), их исполнение и запасной режим без модели.
 *
 * Правила:
 * - ответы строятся ТОЛЬКО из данных, которые вернули инструменты (услуги, окна, записи, оплаты);
 * - клиентскому помощнику недоступны записи и клиенты; помощнику владельца недоступны изменения;
 * - запасной режим (нет ключа модели / превышен лимит) отвечает детерминированно по тем же данным
 *   и предлагает позвонить или написать в VK, ничего не выдумывая.
 */
import { formatInTimeZone } from "date-fns-tz";
import { ru } from "date-fns/locale";
import { formatPrice, formatRub, STATUS_LABEL, type BookingFull, type Payment } from "./booking.ts";
import { activePromos, promoLeftText, promoPriceText, promoUntilText } from "./promos.ts";
import { REF, scrubPersonal, type Pseudonyms } from "./privacy.ts";
import { localDate, nextDate, weekdayOf, zonedInstant } from "./slots.ts";
import { safeHref, WEEKDAYS, type Promo, type Service, type StudioConfig } from "./studioSchema.ts";

export type AssistantAction =
  | { kind: "call"; label: string; href: string }
  | { kind: "vk"; label: string; href: string }
  | { kind: "route"; label: string; href: string }
  | { kind: "book"; label: string; serviceId?: string; start?: string; promoId?: string };

export interface AssistantReply {
  text: string;
  actions: AssistantAction[];
  /** быстрые ответы-кнопки (уточняющий вопрос) */
  suggestions: string[];
  mode: "ai" | "fallback";
  /** почему запасной режим: нет ключа, лимит, ошибка модели */
  fallbackReason?: "no-key" | "rate-limit" | "budget" | "error";
  /** метки клиентов «[К1]» → contactRef: имена из «сейфа» (РФ) подставляет браузер владельца */
  labels?: Record<string, string>;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

type StudioInfo = Pick<StudioConfig, "name" | "address" | "city" | "contacts" | "schedule" | "timezone" | "booking" | "plan"> & {
  services: Service[];
  /** действующие и прошедшие акции; помощник называет только действующие */
  promos?: Promo[];
};

export interface ClientToolContext {
  studio: StudioInfo;
  now: Date;
  /** ближайшие свободные окна; реализация — расчёт по базе на сервере */
  nearestSlots(serviceId: string, fromDate?: string, limit?: number): Promise<{ date: string; start: string; time: string }[]>;
}

export interface OwnerToolContext {
  timezone: string;
  now: Date;
  bookings(fromIso: string, toIso: string): Promise<BookingFull[]>;
  payments(fromIso: string, toIso: string): Promise<Payment[]>;
  /** задано, когда ответ готовит внешняя модель: имена — метками, номера машин скрыты */
  pseudonyms?: Pseudonyms;
}

// ---------- общее ----------

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е");

function stems(name: string): string[] {
  return norm(name)
    .split(/[^a-zа-я0-9]+/)
    .filter((w) => w.length >= 4)
    .map((w) => w.slice(0, Math.min(w.length, 6)));
}

/** Услуги, упомянутые в вопросе. */
export function matchServices(question: string, services: Service[]): Service[] {
  const q = norm(question);
  const scored = services
    .filter((s) => s.active)
    .map((s) => ({ s, score: stems(s.name).filter((st) => q.includes(st)).length }))
    .filter((x) => x.score > 0);
  const best = Math.max(0, ...scored.map((x) => x.score));
  return scored.filter((x) => x.score === best).map((x) => x.s);
}

export function formatSlotHuman(startIso: string, timezone: string): string {
  return formatInTimeZone(new Date(startIso), timezone, "EEEEEE, d MMMM, HH:mm", { locale: ru });
}

function contactActions(studio: StudioInfo): AssistantAction[] {
  const a: AssistantAction[] = [{ kind: "call", label: "Позвонить", href: `tel:${studio.contacts.phoneE164}` }];
  const vk = safeHref(studio.contacts.vkMessage ?? studio.contacts.vk);
  if (vk) a.push({ kind: "vk", label: "Написать в VK", href: vk });
  return a;
}

const DAY_RU: Record<string, string> = { mon: "пн", tue: "вт", wed: "ср", thu: "чт", fri: "пт", sat: "сб", sun: "вс" };

export function describeSchedule(studio: Pick<StudioConfig, "schedule">): string {
  const parts: string[] = [];
  let i = 0;
  while (i < WEEKDAYS.length) {
    const h = studio.schedule.week[WEEKDAYS[i]];
    let j = i;
    while (j + 1 < WEEKDAYS.length && JSON.stringify(studio.schedule.week[WEEKDAYS[j + 1]]) === JSON.stringify(h)) j++;
    const days = i === j ? DAY_RU[WEEKDAYS[i]] : `${DAY_RU[WEEKDAYS[i]]}–${DAY_RU[WEEKDAYS[j]]}`;
    parts.push(h ? `${days} ${h.open}–${h.close}` : `${days} выходной`);
    i = j + 1;
  }
  if (parts.length === 1 && parts[0].startsWith("пн–вс")) return `ежедневно ${parts[0].slice(6)}`;
  return parts.join(", ");
}

// ---------- инструменты клиента ----------

export const CLIENT_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "list_services",
      description: "Список услуг студии с ценами и длительностью. Вызывай перед ответом о ценах и услугах.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "find_free_slots",
      description:
        "Ближайшие свободные окна для записи на конкретную услугу. Обязательно вызывай перед тем, как называть время. Без service_id не вызывай — сначала уточни услугу.",
      parameters: {
        type: "object",
        properties: {
          service_id: { type: "string", description: "id услуги из list_services" },
          from_date: { type: "string", description: "ГГГГ-ММ-ДД, с какой даты искать (необязательно)" },
        },
        required: ["service_id"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "list_promos",
      description: "Действующие акции студии: условия, цена, срок, услуги. Вызывай, когда спрашивают про акции, скидки и выгодные предложения.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "studio_info",
      description: "Адрес, как добраться, телефон, VK, график работы и правила записи/отмены.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
];

/** Действующие акции для ответа клиенту: без персональных данных, сроки уже в тексте */
function promoList(studio: StudioInfo, now: Date) {
  const tz = studio.timezone;
  return activePromos({ promos: studio.promos ?? [], timezone: tz, plan: studio.plan }, now).map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    price: promoPriceText(p),
    valid: `${promoUntilText(p)}, ${promoLeftText(p, now, tz)}`,
    services: p.serviceIds.map((id) => studio.services.find((s) => s.id === id)?.name).filter(Boolean),
  }));
}

export async function runClientTool(name: string, args: Record<string, unknown>, ctx: ClientToolContext): Promise<unknown> {
  const { studio } = ctx;
  switch (name) {
    case "list_services":
      return studio.services
        .filter((s) => s.active)
        .map((s) => ({
          id: s.id,
          name: s.name,
          category: s.category,
          price: formatPrice(s.price),
          duration_minutes: s.durationMinutes,
          online_booking: s.bookable,
          description: s.description,
        }));
    case "find_free_slots": {
      const svc = studio.services.find((s) => s.id === args.service_id && s.active && s.bookable);
      if (!svc) return { error: "Нет такой услуги с онлайн-записью. Уточни услугу у клиента." };
      const from = typeof args.from_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.from_date) ? args.from_date : undefined;
      const slots = await ctx.nearestSlots(svc.id, from, 5);
      return {
        service: svc.name,
        slots: slots.map((s) => ({ start: s.start, human: formatSlotHuman(s.start, studio.timezone) })),
        note: slots.length ? undefined : "Свободных окон в горизонте записи нет — предложи позвонить.",
      };
    }
    case "list_promos": {
      const list = promoList(studio, ctx.now);
      return list.length ? list : { note: "Сейчас действующих акций нет." };
    }
    case "studio_info":
      return {
        name: studio.name,
        address: `${studio.city}, ${studio.address}`,
        map: studio.contacts.mapUrl,
        phone: studio.contacts.phoneE164,
        vk: studio.contacts.vk,
        schedule: describeSchedule(studio),
        cancel_rule: `Отменить онлайн можно не позднее чем за ${studio.booking.cancelUntilHours} ч до начала`,
        rules: studio.booking.rules,
      };
    default:
      return { error: "unknown tool" };
  }
}

export function clientSystemPrompt(studio: StudioInfo, now: Date): string {
  return [
    `Ты — помощник детейлинг-студии «${studio.name}» (${studio.city}). Отвечай по-русски, коротко (до 5 предложений), дружелюбно, без эмодзи.`,
    `Сейчас ${formatInTimeZone(now, studio.timezone, "yyyy-MM-dd HH:mm, EEEE", { locale: ru })} по времени студии.`,
    "Факты бери ТОЛЬКО из результатов инструментов. Никогда не придумывай цены, свободное время, скидки, адреса или услуги.",
    "Перед ответом о ценах вызови list_services, о времени — find_free_slots, об адресе/графике — studio_info, об акциях и скидках — list_promos.",
    "Если непонятно, на какую услугу нужно время — задай уточняющий вопрос и перечисли 2–4 подходящие услуги.",
    "Ты не видишь чужие записи и данные клиентов и не можешь записать сам — предложи кнопку записи в приложении.",
    "Если вопрос не про студию — вежливо верни разговор к услугам студии.",
  ].join("\n");
}

// ---------- запасной режим клиента ----------

const RX = {
  price: /(сколько|цен|стоит|стоимост|прайс|почем)/,
  slot: /(окн|окош|свобод|ближайш|когда|записат|запис|время|сегодня|завтра)/,
  place: /(где|адрес|найти|добрат|доехат|проехат|маршрут|карт|находит)/,
  hours: /(график|часы|во сколько|работает|режим|открыт)/,
  promo: /(акци|скидк|выгодн|спецпредложен)/,
  phone: /(телефон|позвон|номер|связат|вк|vk)/,
};

export async function answerClientFallback(
  question: string,
  ctx: ClientToolContext,
  reason: AssistantReply["fallbackReason"] = "no-key",
): Promise<AssistantReply> {
  const { studio } = ctx;
  const q = norm(question);
  const matched = matchServices(question, studio.services);
  const base = { mode: "fallback" as const, fallbackReason: reason, suggestions: [] as string[] };

  if (RX.promo.test(q)) {
    const promos = activePromos({ promos: studio.promos ?? [], timezone: studio.timezone, plan: studio.plan }, ctx.now);
    if (promos.length === 0) {
      return { ...base, text: "Сейчас действующих акций нет. Обычные цены можно посмотреть в прайсе.", actions: contactActions(studio) };
    }
    const lines = promos.map((p) => [p.title, promoPriceText(p), `${promoUntilText(p)}, ${promoLeftText(p, ctx.now, studio.timezone)}`].filter(Boolean).join(" — "));
    const first = promos[0];
    const serviceId = first.serviceIds.length === 1 ? first.serviceIds[0] : undefined;
    return {
      ...base,
      text: `Действующие акции: ${lines.join("; ")}.`,
      actions: [{ kind: "book" as const, label: `Записаться по акции «${first.title}»`, serviceId, promoId: first.id }, ...contactActions(studio)],
    };
  }
  if (RX.place.test(q) && matched.length === 0) {
    const actions: AssistantAction[] = [];
    if (safeHref(studio.contacts.mapUrl)) actions.push({ kind: "route", label: "Маршрут", href: safeHref(studio.contacts.mapUrl)! });
    return {
      ...base,
      text: `Мы находимся по адресу: ${studio.city}, ${studio.address}. Работаем: ${describeSchedule(studio)}.`,
      actions: [...actions, ...contactActions(studio)],
    };
  }
  if (RX.hours.test(q) && matched.length === 0 && !RX.slot.test(q.replace(/работает/, ""))) {
    return { ...base, text: `График работы: ${describeSchedule(studio)}.`, actions: contactActions(studio) };
  }
  if (RX.slot.test(q)) {
    const bookable = matched.filter((s) => s.bookable);
    if (bookable.length !== 1) {
      const options = (bookable.length ? bookable : studio.services.filter((s) => s.active && s.bookable)).slice(0, 4);
      return {
        ...base,
        text: "На какую услугу подобрать время? От этого зависит длительность работы.",
        actions: [],
        suggestions: options.map((s) => `Ближайшее окно: ${s.name}`),
      };
    }
    const svc = bookable[0];
    const slots = await ctx.nearestSlots(svc.id, undefined, 3);
    if (slots.length === 0) {
      return {
        ...base,
        text: `На «${svc.name}» свободных окон в ближайшие ${studio.booking.horizonDays} дней нет. Позвоните — постараемся найти время.`,
        actions: contactActions(studio),
      };
    }
    return {
      ...base,
      text: `Ближайшие свободные окна на «${svc.name}»: ${slots.map((s) => formatSlotHuman(s.start, studio.timezone)).join("; ")}.`,
      actions: [
        { kind: "book", label: `Записаться на ${slots[0].time}`, serviceId: svc.id, start: slots[0].start },
        ...contactActions(studio),
      ],
    };
  }
  if (RX.price.test(q) || matched.length > 0) {
    if (matched.length === 0) {
      return {
        ...base,
        text: "Цена зависит от услуги. Какая интересует?",
        actions: [],
        suggestions: studio.services.filter((s) => s.active).slice(0, 4).map((s) => `Сколько стоит ${s.name.toLowerCase()}?`),
      };
    }
    const lines = matched.map((s) => `${s.name} — ${formatPrice(s.price)}`);
    const exact = matched.some((s) => s.price.from || s.price.to) ? " Точную сумму мастер назовёт по машине и степени загрязнения." : "";
    const bookable = matched.find((s) => s.bookable);
    return {
      ...base,
      text: `${lines.join("; ")}.${exact}`,
      actions: [
        ...(bookable ? [{ kind: "book" as const, label: "Записаться", serviceId: bookable.id }] : []),
        ...contactActions(studio),
      ],
    };
  }
  if (RX.phone.test(q)) {
    return { ...base, text: `Телефон: ${studio.contacts.phoneE164}. Можно написать в VK.`, actions: contactActions(studio) };
  }
  return {
    ...base,
    text: "Сейчас я отвечаю в упрощённом режиме: подскажу цены, ближайшие окна и адрес. С другим вопросом лучше позвонить или написать в VK.",
    actions: contactActions(studio),
    suggestions: ["Когда ближайшее окно?", "Сколько стоит полировка?", "Как найти студию?"],
  };
}

// ---------- помощник владельца ----------

export const OWNER_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "bookings_for_period",
      description: "Записи студии за период (включительно), без отменённых, с суммами оплат. Даты — ГГГГ-ММ-ДД по времени студии.",
      parameters: {
        type: "object",
        properties: { from_date: { type: "string" }, to_date: { type: "string" } },
        required: ["from_date", "to_date"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "stats_for_period",
      description: "Сводка за период: заезды, завершённые работы, отмены, получено денег, возвраты, итого. Даты — ГГГГ-ММ-ДД.",
      parameters: {
        type: "object",
        properties: { from_date: { type: "string" }, to_date: { type: "string" } },
        required: ["from_date", "to_date"],
        additionalProperties: false,
      },
    },
  },
];

function periodIso(from: string, to: string, tz: string): [string, string] {
  return [zonedInstant(from, "00:00", tz).toISOString(), zonedInstant(nextDate(to), "00:00", tz).toISOString()];
}

export interface PeriodStats {
  from: string;
  to: string;
  bookings: number;
  arrivedOrDone: number;
  done: number;
  cancelled: number;
  received: number;
  refunded: number;
  net: number;
}

export async function periodStats(ctx: OwnerToolContext, from: string, to: string): Promise<PeriodStats> {
  const [a, b] = periodIso(from, to, ctx.timezone);
  const [bookings, payments] = await Promise.all([ctx.bookings(a, b), ctx.payments(a, b)]);
  const received = payments.filter((p) => p.kind === "payment").reduce((s, p) => s + p.amount, 0);
  const refunded = payments.filter((p) => p.kind === "refund").reduce((s, p) => s + p.amount, 0);
  return {
    from,
    to,
    bookings: bookings.filter((x) => x.status !== "cancelled").length,
    arrivedOrDone: bookings.filter((x) => x.status === "arrived" || x.status === "done").length,
    done: bookings.filter((x) => x.status === "done").length,
    cancelled: bookings.filter((x) => x.status === "cancelled").length,
    received,
    refunded,
    net: received - refunded,
  };
}

export async function runOwnerTool(name: string, args: Record<string, unknown>, ctx: OwnerToolContext): Promise<unknown> {
  const from = String(args.from_date ?? "");
  const to = String(args.to_date ?? from);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return { error: "Даты в формате ГГГГ-ММ-ДД" };
  if (name === "bookings_for_period") {
    const [a, b] = periodIso(from, to, ctx.timezone);
    const list = await ctx.bookings(a, b);
    return list
      .filter((x) => x.status !== "cancelled")
      .map((x) => ({
        time: formatSlotHuman(x.start, ctx.timezone),
        service: x.serviceName,
        car: ctx.pseudonyms ? scrubPersonal(x.car) : x.car,
        customer: ctx.pseudonyms ? ctx.pseudonyms.alias(x.customerName || `${REF}${x.contactRef}`) : x.customerName,
        status: STATUS_LABEL[x.status],
        paid: x.paid - x.refunded,
      }));
  }
  if (name === "stats_for_period") return periodStats(ctx, from, to);
  return { error: "unknown tool" };
}

export function ownerSystemPrompt(studioName: string, timezone: string, now: Date): string {
  const today = localDate(now, timezone);
  return [
    `Ты — помощник владельца детейлинг-студии «${studioName}». Отвечай по-русски, кратко, цифрами, без эмодзи.`,
    `Сегодня ${today} (${formatInTimeZone(now, timezone, "EEEE", { locale: ru })}), часовой пояс студии ${timezone}. Неделя — с понедельника по воскресенье.`,
    "Все цифры бери ТОЛЬКО из инструментов bookings_for_period и stats_for_period. Ничего не придумывай.",
    "Ты только читаешь данные: не можешь создавать, менять или отменять записи и оплаты — если просят, объясни, где это сделать в кабинете.",
    "Если период непонятен — уточни.",
    "Клиенты обозначены метками вида [К1] — пиши их ровно так, в квадратных скобках, без склонения и пояснений.",
  ].join("\n");
}

function weekRange(today: string): [string, string] {
  const idx = WEEKDAYS.indexOf(weekdayOf(today));
  const monday = nextDate(today, -idx);
  return [monday, nextDate(monday, 6)];
}

export async function answerOwnerFallback(
  question: string,
  ctx: OwnerToolContext,
  reason: AssistantReply["fallbackReason"] = "no-key",
): Promise<AssistantReply> {
  const q = norm(question);
  const today = localDate(ctx.now, ctx.timezone);
  const base = { mode: "fallback" as const, fallbackReason: reason, actions: [] as AssistantAction[], suggestions: [] as string[] };

  let from = today;
  let to = today;
  let label = "сегодня";
  if (/завтра/.test(q)) {
    from = to = nextDate(today);
    label = "завтра";
  } else if (/вчера/.test(q)) {
    from = to = nextDate(today, -1);
    label = "вчера";
  } else if (/прошл\w* недел/.test(q)) {
    [from, to] = weekRange(nextDate(today, -7));
    label = "на прошлой неделе";
  } else if (/недел/.test(q)) {
    [from, to] = weekRange(today);
    label = "на этой неделе";
  } else if (/месяц/.test(q)) {
    from = `${today.slice(0, 8)}01`;
    to = today;
    label = "в этом месяце";
  }

  if (/(денег|деньг|получ|выручк|оплат|заработ|касс)/.test(q)) {
    const s = await periodStats(ctx, from, to);
    return {
      ...base,
      text: `Получено ${label}: ${formatRub(s.received)}${s.refunded ? `, возвраты ${formatRub(s.refunded)}, итого ${formatRub(s.net)}` : ""}.`,
    };
  }
  if (/(сколько|машин|заезд|статист|итог)/.test(q) && !/(что у меня|какие запис)/.test(q)) {
    const s = await periodStats(ctx, from, to);
    return {
      ...base,
      text: `${label[0].toUpperCase()}${label.slice(1)}: записей ${s.bookings}, машин принято или готово ${s.arrivedOrDone}, завершено ${s.done}, отмен ${s.cancelled}. Получено ${formatRub(s.net)}.`,
    };
  }
  if (/(что у меня|запис|план|расписан|сегодня|завтра)/.test(q)) {
    const list = (await runOwnerTool("bookings_for_period", { from_date: from, to_date: to }, ctx)) as {
      time: string;
      service: string;
      car: string;
      customer: string;
      status: string;
    }[];
    if (list.length === 0) return { ...base, text: `Записей ${label} нет.` };
    return {
      ...base,
      text: `Записи ${label} (${list.length}):\n${list.map((x) => `• ${x.time} — ${x.service}, ${x.car}, ${x.customer} (${x.status})`).join("\n")}`,
    };
  }
  return {
    ...base,
    text: "В упрощённом режиме я отвечаю про записи на день и неделю, количество машин и полученные деньги.",
    suggestions: ["Что у меня завтра?", "Сколько машин было на неделе?", "Сколько денег получено?"],
  };
}
