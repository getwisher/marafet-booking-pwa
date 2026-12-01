/**
 * «Сейф» контактов (Yandex Cloud Function, РФ). Имя, телефон и комментарий клиента записываются сначала здесь
 * (152-ФЗ, ч. 5 ст. 18), а в Supabase (ЕС) уходит запись без контактов — со ссылкой contactRef.
 *
 * POST { action: "book", ...данные записи }               — клиент записывается (без входа)
 * POST { action: "ownerBook", studioSlug, rpc, name, phone, comment } + X-Owner-Token — запись вручную
 * POST { action: "contacts", studioSlug, refs }           + X-Owner-Token — контакты для кабинета
 * Токен владельца (Supabase) — в X-Owner-Token: заголовок Authorization шлюз Yandex Cloud Functions
 * забирает себе (проверяет как IAM-токен) и отвечает 403, не вызывая функцию.
 * POST { action: "export" }                               + x-vault-admin — резервная копия
 * POST { action: "pushSubscribe" | "pushUnsubscribe" | "pushTest", studioSlug, ... } + X-Owner-Token — уведомления на телефон
 * POST { action: "notify", studioSlug, event, bookingId, serviceName, start, finish } + x-vault-secret — от Supabase (отмена)
 * Уведомления: новая онлайн-запись (сразу после неё) и отмена клиентом. Без имени и телефона клиента — только услуга и время.
 * Только для тарифа «Студия»: на бесплатном подписка отклоняется (403 plan_feature), а уведомления не отправляются.
 * Таймер (без httpMethod)                                  — «будильник»: бесплатный Supabase не засыпает
 */
import { formatInTimeZone } from "date-fns-tz";
import { ru } from "date-fns/locale";
import { z } from "zod";
import { createBookingSchema, customerSchema } from "../../supabase/functions/_shared/core/booking.ts";
import { hasFeature, type Plan } from "../../supabase/functions/_shared/core/plan.ts";
import { scrubPersonal } from "../../supabase/functions/_shared/core/privacy.ts";
import type { ContactStore } from "./contacts.ts";

/** Отправка одного push-уведомления; в облаке — web-push (VAPID), в тестах — подделка. */
export type SendPush = (subscriptionJson: string, payload: string) => Promise<{ statusCode: number }>;

export interface PushPayload {
  title: string;
  body: string;
  /** что открыть по нажатию */
  url: string;
  /** уведомления об одной записи заменяют друг друга */
  tag: string;
}

export interface VaultEnv {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  /** общий секрет с функцией book в Supabase: запись без контактов принимается только от «сейфа» */
  VAULT_SECRET: string;
  /** ключ для хэша телефона (лимит «3 записи на номер» в Supabase без самого номера) */
  VAULT_HMAC_KEY: string;
  /** ключ для выгрузки резервной копии */
  VAULT_ADMIN_SECRET: string;
  ALLOWED_ORIGINS?: string;
}

export interface VaultDeps {
  store: ContactStore;
  env: VaultEnv;
  fetch: typeof fetch;
  sendPush?: SendPush;
  now?: () => Date;
}

export interface HttpEvent {
  httpMethod?: string;
  headers?: Record<string, string>;
  body?: string;
  isBase64Encoded?: boolean;
}

export interface HttpResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const PENDING_MS = 60 * 60_000;
const RETENTION_YEARS = 3;

class VaultError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message?: string) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
}

const ownerBookSchema = customerSchema.extend({
  studioSlug: z.string().min(2).max(60),
  rpc: z.object({
    p_service: z.string().uuid(),
    p_box_ids: z.array(z.string().uuid()).min(1).max(20),
    p_starts: z.string(),
    p_finishes: z.string(),
    p_blocked_until: z.string(),
    p_idempotency_key: z.string().uuid(),
  }),
});

const contactsSchema = z.object({ studioSlug: z.string().min(2).max(60), refs: z.array(z.string().uuid()).max(300) });

const pushSubSchema = z.object({
  studioSlug: z.string().min(2).max(60),
  subscription: z.object({
    endpoint: z.url({ protocol: /^https$/ }).max(1000),
    keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
  }),
});
const pushEndpointSchema = z.object({ studioSlug: z.string().min(2).max(60), endpoint: z.url().max(1000) });
const notifySchema = z.object({
  studioSlug: z.string().min(2).max(60),
  event: z.enum(["new", "cancel"]),
  bookingId: z.string().max(60),
  serviceName: z.string().max(120),
  start: z.string(),
  finish: z.string(),
});

export async function handle(event: HttpEvent, deps: VaultDeps): Promise<HttpResult> {
  const h = lower(event.headers ?? {});
  const cors = corsHeaders(h.origin ?? "", deps.env.ALLOWED_ORIGINS);
  const reply = (status: number, body: unknown): HttpResult => ({
    statusCode: status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
  });

  if (!event.httpMethod) return reply(200, await wake(deps));
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: cors, body: "" };
  if (event.httpMethod !== "POST") return reply(405, { error: "method_not_allowed" });

  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString("utf8") : (event.body ?? "");
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new VaultError(400, "bad_json");
    }
    switch (body.action) {
      case "book":
        return reply(...(await book(body, h, deps)));
      case "ownerBook":
        return reply(...(await ownerBook(body, h, deps)));
      case "contacts":
        return reply(200, await contacts(body, h, deps));
      case "pushSubscribe": {
        const input = pushSubSchema.parse(body);
        await requireOwner(h, input.studioSlug, deps);
        await requirePush(input.studioSlug, deps);
        const now = (deps.now ?? (() => new Date()))();
        await deps.store.pushAdd({ endpoint: input.subscription.endpoint, studioSlug: input.studioSlug, json: JSON.stringify(input.subscription), createdAt: now });
        return reply(200, { ok: true });
      }
      case "pushUnsubscribe": {
        const input = pushEndpointSchema.parse(body);
        await requireOwner(h, input.studioSlug, deps);
        await deps.store.pushRemove(input.endpoint);
        return reply(200, { ok: true });
      }
      case "pushTest": {
        const input = pushEndpointSchema.parse(body);
        await requireOwner(h, input.studioSlug, deps);
        await requirePush(input.studioSlug, deps);
        const sub = (await deps.store.pushList(input.studioSlug)).find((s) => s.endpoint === input.endpoint);
        if (!sub) throw new VaultError(404, "not_subscribed", "Этот телефон не подписан на уведомления");
        const payload = { title: "Уведомления работают", body: "Сюда будут приходить новые записи и отмены", url: `/s/${input.studioSlug}/kabinet`, tag: "test" };
        return reply(200, { sent: await sendAll([sub], payload, deps) });
      }
      case "notify": {
        if (!h["x-vault-secret"] || h["x-vault-secret"] !== deps.env.VAULT_SECRET) throw new VaultError(403, "forbidden");
        const input = notifySchema.parse(body);
        return reply(200, { sent: await notifyStudio(input.studioSlug, input.event, input, deps) });
      }
      case "export":
        if (!h["x-vault-admin"] || h["x-vault-admin"] !== deps.env.VAULT_ADMIN_SECRET) throw new VaultError(403, "forbidden");
        return reply(200, { contacts: await deps.store.all() });
      default:
        throw new VaultError(400, "unknown_action");
    }
  } catch (e) {
    if (e instanceof VaultError) return reply(e.status, { error: e.code, message: e.message });
    if (e instanceof z.ZodError) return reply(422, { error: "invalid", message: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
    console.error("vault error", e);
    return reply(500, { error: "internal" });
  }
}

// ---------------------------------------------------------------- запись клиента

async function book(body: Record<string, unknown>, h: Record<string, string>, deps: VaultDeps): Promise<[number, unknown]> {
  const input = createBookingSchema.parse(body);
  const now = (deps.now ?? (() => new Date()))();
  const id = crypto.randomUUID();
  await deps.store.put({
    id,
    studioSlug: input.studioSlug,
    bookingId: null,
    name: input.name,
    phone: input.phone,
    comment: input.comment ?? "",
    createdAt: now,
    expiresAt: new Date(now.getTime() + PENDING_MS),
  });

  const res = await deps.fetch(`${deps.env.SUPABASE_URL}/functions/v1/book`, {
    method: "POST",
    headers: {
      ...supabaseHeaders(deps.env),
      "x-vault-secret": deps.env.VAULT_SECRET,
      "x-client-key": await clientKey(h, input.studioSlug),
    },
    body: JSON.stringify({
      studioSlug: input.studioSlug,
      serviceId: input.serviceId,
      start: input.start,
      idempotencyKey: input.idempotencyKey,
      // марка и модель — не персональные данные сами по себе; госномер и телефон, если их вписали, вырезаются
      car: scrubPersonal(input.car),
      contactRef: id,
      phoneHash: await hmac(deps.env.VAULT_HMAC_KEY, input.phone),
      promoId: input.promoId,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { booking?: { id: string; start: string; contactRef?: string } };
  if (!res.ok || !data.booking) {
    await deps.store.remove(id);
    return [res.status || 502, data];
  }
  if (data.booking.contactRef && data.booking.contactRef !== id) {
    // повторное «Подтвердить»: запись уже есть со своими контактами — новые не нужны
    await deps.store.remove(id);
  } else {
    await deps.store.link(id, data.booking.id, retentionUntil(data.booking.start));
    // новая запись — владельцу на телефон; сбой уведомления запись не отменяет
    const b = data.booking as { id: string; start: string; finish?: string; serviceName?: string };
    await notifyStudio(input.studioSlug, "new", { bookingId: b.id, serviceName: b.serviceName ?? "", start: b.start, finish: b.finish ?? b.start }, deps);
  }
  return [res.status, { booking: { ...data.booking, customerName: input.name } }];
}

// ---------------------------------------------------------------- владелец

async function ownerBook(body: Record<string, unknown>, h: Record<string, string>, deps: VaultDeps): Promise<[number, unknown]> {
  const input = ownerBookSchema.parse(body);
  const owner = await requireOwner(h, input.studioSlug, deps);
  const now = (deps.now ?? (() => new Date()))();
  const id = crypto.randomUUID();
  await deps.store.put({
    id,
    studioSlug: input.studioSlug,
    bookingId: null,
    name: input.name,
    phone: input.phone,
    comment: input.comment ?? "",
    createdAt: now,
    expiresAt: new Date(now.getTime() + PENDING_MS),
  });
  const res = await deps.fetch(`${deps.env.SUPABASE_URL}/rest/v1/rpc/create_booking`, {
    method: "POST",
    headers: { ...supabaseHeaders(deps.env), Authorization: `Bearer ${owner.token}` },
    body: JSON.stringify({
      ...input.rpc,
      p_studio: owner.studioId,
      p_car: scrubPersonal(input.car),
      p_comment: "",
      p_source: "manual",
      p_contact_ref: id,
      p_phone_hash: await hmac(deps.env.VAULT_HMAC_KEY, input.phone),
    }),
  });
  const row = (await res.json().catch(() => ({}))) as { id?: string; starts_at?: string; contact_ref?: string; message?: string };
  if (!res.ok || !row.id) {
    await deps.store.remove(id);
    return [res.status || 502, /slot_taken|bookings_no_overlap/.test(row.message ?? "") ? { error: "slot_taken", message: "Это время уже занято" } : row];
  }
  if (row.contact_ref && row.contact_ref !== id) await deps.store.remove(id);
  else await deps.store.link(id, row.id, retentionUntil(row.starts_at!));
  return [201, { booking: row }];
}

async function contacts(body: Record<string, unknown>, h: Record<string, string>, deps: VaultDeps) {
  const input = contactsSchema.parse(body);
  await requireOwner(h, input.studioSlug, deps);
  const list = await deps.store.getMany(input.studioSlug, input.refs);
  return { contacts: Object.fromEntries(list.map((c) => [c.id, { name: c.name, phone: c.phone, comment: c.comment }])) };
}

/** Владелец этой студии? Проверка — в Supabase: пользователь по токену + членство (права базы, RLS). */
async function requireOwner(h: Record<string, string>, studioSlug: string, deps: VaultDeps) {
  const token = h["x-owner-token"] ?? "";
  if (!token) throw new VaultError(401, "unauthorized");
  const auth = { ...supabaseHeaders(deps.env), Authorization: `Bearer ${token}` };
  const user = await deps.fetch(`${deps.env.SUPABASE_URL}/auth/v1/user`, { headers: auth });
  if (!user.ok) throw new VaultError(401, "unauthorized");
  const { id: userId } = (await user.json()) as { id: string };
  const studio = await deps.fetch(`${deps.env.SUPABASE_URL}/rest/v1/studios?slug=eq.${encodeURIComponent(studioSlug)}&select=id`, { headers: auth });
  const [row] = studio.ok ? ((await studio.json()) as { id: string }[]) : [];
  if (!row) throw new VaultError(403, "forbidden");
  const member = await deps.fetch(
    `${deps.env.SUPABASE_URL}/rest/v1/studio_members?studio_id=eq.${row.id}&user_id=eq.${userId}&select=user_id`,
    { headers: auth },
  );
  const rows = member.ok ? ((await member.json()) as unknown[]) : [];
  if (!rows.length) throw new VaultError(403, "forbidden");
  return { token, userId, studioId: row.id };
}

// ---------------------------------------------------------------- уведомления на телефон

/**
 * Пояс и тариф студии. Без кэша: тариф может смениться в любой момент, а запрос один на уведомление.
 * Если Supabase не ответил (или колонки plan ещё нет), уведомления не блокируются — это не платная граница, а удобство.
 */
async function studioInfo(slug: string, deps: VaultDeps): Promise<{ timezone: string; plan: Plan }> {
  const info: { timezone: string; plan: Plan } = { timezone: "Europe/Moscow", plan: "studio" };
  try {
    const r = await deps.fetch(`${deps.env.SUPABASE_URL}/rest/v1/studios?slug=eq.${encodeURIComponent(slug)}&select=timezone,plan`, { headers: supabaseHeaders(deps.env) });
    const [row] = r.ok ? ((await r.json()) as { timezone?: string; plan?: Plan }[]) : [];
    if (row?.timezone) info.timezone = row.timezone;
    if (row?.plan) info.plan = row.plan;
  } catch (e) {
    console.error("studio info", e);
  }
  return info;
}

async function requirePush(slug: string, deps: VaultDeps) {
  if (!hasFeature((await studioInfo(slug, deps)).plan, "push")) throw new VaultError(403, "plan_feature", "Уведомления на телефон — в тарифе «Студия»");
}

/** «пт, 2 октября, 10:00–15:00» в часовом поясе студии. */
export function formatSlot(startIso: string, finishIso: string, tz: string): string {
  const start = new Date(startIso);
  const finish = new Date(finishIso);
  const day = (d: Date) => formatInTimeZone(d, tz, "EEEEEE, d MMMM", { locale: ru });
  const time = (d: Date) => formatInTimeZone(d, tz, "HH:mm");
  if (finish <= start) return `${day(start)}, ${time(start)}`;
  return day(start) === day(finish) ? `${day(start)}, ${time(start)}–${time(finish)}` : `${day(start)}, ${time(start)} — ${day(finish)}, ${time(finish)}`;
}

async function notifyStudio(
  slug: string,
  event: "new" | "cancel",
  b: { bookingId: string; serviceName: string; start: string; finish: string },
  deps: VaultDeps,
): Promise<number> {
  try {
    const subs = await deps.store.pushList(slug);
    if (!subs.length) return 0;
    const info = await studioInfo(slug, deps);
    if (!hasFeature(info.plan, "push")) return 0;
    const when = formatSlot(b.start, b.finish, info.timezone);
    const payload = {
      title: event === "new" ? "Новая запись" : "Клиент отменил запись",
      body: `${b.serviceName ? `${b.serviceName} · ` : ""}${when}`,
      url: `/s/${slug}/kabinet`,
      tag: `booking-${b.bookingId}`,
    };
    return await sendAll(subs, payload, deps);
  } catch (e) {
    console.error("notify", e);
    return 0;
  }
}

/** Разослать на телефоны; подписки, которых больше нет (404/410), удаляются. Возвращает число доставленных. */
async function sendAll(subs: { endpoint: string; json: string }[], payload: PushPayload, deps: VaultDeps): Promise<number> {
  if (!deps.sendPush) return 0;
  const results = await Promise.allSettled(subs.map((s) => deps.sendPush!(s.json, JSON.stringify(payload))));
  let sent = 0;
  for (const [i, r] of results.entries()) {
    const code = r.status === "fulfilled" ? r.value.statusCode : ((r.reason as { statusCode?: number }).statusCode ?? 0);
    if (code >= 200 && code < 300) sent++;
    else if (code === 404 || code === 410) await deps.store.pushRemove(subs[i].endpoint);
    else console.error("push", code, r.status === "rejected" ? String(r.reason).slice(0, 200) : "");
  }
  return sent;
}

// ---------------------------------------------------------------- служебное

async function wake(deps: VaultDeps) {
  const r = await deps.fetch(`${deps.env.SUPABASE_URL}/rest/v1/studios?select=id&limit=1`, { headers: supabaseHeaders(deps.env) });
  return { wake: r.status };
}

function retentionUntil(startIso: string): Date {
  const d = new Date(startIso);
  d.setFullYear(d.getFullYear() + RETENTION_YEARS);
  return d;
}

function supabaseHeaders(env: VaultEnv): Record<string, string> {
  return { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`, "Content-Type": "application/json" };
}

async function hmac(key: string, value: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(value));
  return Buffer.from(sig).toString("hex").slice(0, 40);
}

/** Анонимный ключ клиента для лимитов в Supabase: хэш IP + студии (сам IP дальше не уходит). */
async function clientKey(h: Record<string, string>, salt: string): Promise<string> {
  const ip = (h["x-forwarded-for"] ?? "").split(",")[0].trim() || h["x-real-ip"] || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
  return Buffer.from(digest).toString("hex").slice(0, 24);
}

function corsHeaders(origin: string, allowed = "*"): Record<string, string> {
  const list = allowed.split(",").map((s) => s.trim());
  const allow = list.includes("*") ? "*" : list.includes(origin) ? origin : list[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "x-owner-token, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function lower(h: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(h).map(([k, v]) => [k.toLowerCase(), v]));
}
