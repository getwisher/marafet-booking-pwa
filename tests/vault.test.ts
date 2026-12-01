import { describe, expect, it } from "vitest";
import { formatSlot, handle, type SendPush, type VaultEnv } from "../vault/src/handler.ts";
import { MemoryStore } from "../vault/src/contacts.ts";

const env: VaultEnv = {
  SUPABASE_URL: "https://sb.test",
  SUPABASE_ANON_KEY: "anon",
  VAULT_SECRET: "vault-secret",
  VAULT_HMAC_KEY: "hmac-key",
  VAULT_ADMIN_SECRET: "admin-secret",
};
const NOW = new Date("2026-10-01T05:00:00Z");
const OWNER = "owner-token";
const STUDIO_ID = "00000000-0000-4000-8000-00000000000a";
const BOOKING = {
  id: "10000000-0000-4000-8000-000000000001",
  start: "2026-10-05T05:00:00.000Z",
  finish: "2026-10-05T06:00:00.000Z",
  serviceName: "Полоса на лобовое",
};

interface Call {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | null;
}

/** Поддельный Supabase: запоминает запросы и отвечает как настоящий. */
function fakeSupabase(opts: { bookStatus?: number; bookBody?: unknown; ownerOk?: boolean; plan?: "free" | "studio"; infoStatus?: number } = {}) {
  const calls: Call[] = [];
  const fakeFetch = (async (url: string, init?: RequestInit): Promise<Response> => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url, headers, body });
    const ok = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
    const isOwner = headers.Authorization === `Bearer ${OWNER}` && opts.ownerOk !== false;
    if (url.endsWith("/functions/v1/book")) return ok(opts.bookBody ?? { booking: { ...BOOKING, contactRef: body.contactRef } }, opts.bookStatus ?? 201);
    if (url.endsWith("/auth/v1/user")) return isOwner ? ok({ id: "user-1" }) : ok({ msg: "bad jwt" }, 401);
    if (url.includes("/rest/v1/studios?slug=eq.marafet45") && url.includes("select=timezone"))
      return opts.infoStatus ? ok({ message: "column studios.plan does not exist" }, opts.infoStatus) : ok([{ timezone: "Asia/Yekaterinburg", plan: opts.plan ?? "studio" }]);
    if (url.includes("/rest/v1/studios?slug=eq.marafet45")) return ok(isOwner || headers.Authorization === "Bearer anon" ? [{ id: STUDIO_ID }] : []);
    if (url.includes("/rest/v1/studio_members")) return ok(isOwner ? [{ user_id: "user-1" }] : []);
    if (url.endsWith("/rest/v1/rpc/create_booking"))
      return opts.bookStatus && opts.bookStatus >= 400
        ? ok({ message: "slot_taken" }, opts.bookStatus)
        : ok({ id: BOOKING.id, starts_at: BOOKING.start, contact_ref: body.p_contact_ref }, 200);
    if (url.includes("/rest/v1/studios?select=id")) return ok([{ id: STUDIO_ID }]);
    return ok({ error: "unexpected" }, 500);
  }) as typeof globalThis.fetch;
  return { fetch: fakeFetch, calls };
}

const post = (body: unknown, headers: Record<string, string> = {}) => ({ httpMethod: "POST", headers: { Origin: "https://app.test", ...headers }, body: JSON.stringify(body) });

const bookBody = {
  action: "book",
  studioSlug: "marafet45",
  serviceId: "tint-strip",
  start: BOOKING.start,
  idempotencyKey: "20000000-0000-4000-8000-000000000001",
  name: "Иван Петров",
  phone: "8 919 584-64-37",
  car: "Kia Rio А123ВС45",
  comment: "позвоните заранее",
};

describe("«сейф»: запись клиента", () => {
  it("контакты остаются в РФ, в Supabase — запись без имени и телефона", async () => {
    const store = new MemoryStore();
    const sb = fakeSupabase();
    const r = await handle(post(bookBody), { store, env, fetch: sb.fetch, now: () => NOW });
    expect(r.statusCode).toBe(201);
    expect(JSON.parse(r.body).booking.customerName).toBe("Иван Петров");

    const [c] = await store.all();
    expect(c).toMatchObject({ studioSlug: "marafet45", name: "Иван Петров", phone: "+79195846437", comment: "позвоните заранее", bookingId: BOOKING.id });
    expect(c.expiresAt.toISOString()).toBe("2029-10-05T05:00:00.000Z"); // 3 года с даты записи

    const call = sb.calls.find((x) => x.url.endsWith("/functions/v1/book"))!;
    expect(call.headers["x-vault-secret"]).toBe("vault-secret");
    expect(call.body).toMatchObject({ contactRef: c.id, car: "Kia Rio [номер скрыт]" });
    expect(call.body!.phoneHash).toMatch(/^[0-9a-f]{40}$/);
    expect(JSON.stringify(call.body)).not.toMatch(/Иван|919|позвоните/);
  });

  it("время занято — контакт сразу удаляется, ответ Supabase передаётся клиенту", async () => {
    const store = new MemoryStore();
    const sb = fakeSupabase({ bookStatus: 409, bookBody: { error: "slot_taken", message: "Это время только что заняли" } });
    const r = await handle(post(bookBody), { store, env, fetch: sb.fetch, now: () => NOW });
    expect(r.statusCode).toBe(409);
    expect(JSON.parse(r.body).message).toBe("Это время только что заняли");
    expect(await store.all()).toHaveLength(0);
  });

  it("повторное «Подтвердить»: запись уже со своим контактом — новый не копится", async () => {
    const store = new MemoryStore();
    const sb = fakeSupabase({ bookBody: { booking: { ...BOOKING, contactRef: "30000000-0000-4000-8000-000000000001" } } });
    const r = await handle(post(bookBody), { store, env, fetch: sb.fetch, now: () => NOW });
    expect(r.statusCode).toBe(201);
    expect(await store.all()).toHaveLength(0);
  });

  it("неверные данные — 422, в Supabase ничего не уходит", async () => {
    const sb = fakeSupabase();
    const r = await handle(post({ ...bookBody, phone: "123" }), { store: new MemoryStore(), env, fetch: sb.fetch });
    expect(r.statusCode).toBe(422);
    expect(sb.calls).toHaveLength(0);
  });
});

describe("«сейф»: владелец", () => {
  it("контакты выдаются только владельцу этой студии", async () => {
    const store = new MemoryStore();
    await handle(post(bookBody), { store, env, fetch: fakeSupabase().fetch, now: () => NOW });
    const [c] = await store.all();
    await store.put({ ...c, id: "40000000-0000-4000-8000-000000000001", studioSlug: "other", name: "Чужой" });

    const refs = [c.id, "40000000-0000-4000-8000-000000000001"];
    const ok = await handle(post({ action: "contacts", studioSlug: "marafet45", refs }, { "X-Owner-Token": OWNER }), {
      store,
      env,
      fetch: fakeSupabase().fetch,
    });
    expect(ok.statusCode).toBe(200);
    expect(JSON.parse(ok.body).contacts).toEqual({ [c.id]: { name: "Иван Петров", phone: "+79195846437", comment: "позвоните заранее" } });

    const anon = await handle(post({ action: "contacts", studioSlug: "marafet45", refs }), { store, env, fetch: fakeSupabase().fetch });
    expect(anon.statusCode).toBe(401);
    const stranger = await handle(post({ action: "contacts", studioSlug: "marafet45", refs }, { "X-Owner-Token": OWNER }), {
      store,
      env,
      fetch: fakeSupabase({ ownerOk: false }).fetch,
    });
    expect(stranger.statusCode).toBe(401);
  });

  it("запись вручную: контакт в РФ, в базу — ссылка; время занято — контакт удалён", async () => {
    const body = {
      action: "ownerBook",
      studioSlug: "marafet45",
      name: "Анна",
      phone: "+7 900 111-22-33",
      car: "Lada Vesta",
      comment: "",
      rpc: {
        p_service: "50000000-0000-4000-8000-000000000001",
        p_box_ids: ["60000000-0000-4000-8000-000000000001"],
        p_starts: BOOKING.start,
        p_finishes: "2026-10-05T06:00:00.000Z",
        p_blocked_until: "2026-10-05T06:30:00.000Z",
        p_idempotency_key: "20000000-0000-4000-8000-000000000002",
      },
    };
    const store = new MemoryStore();
    const sb = fakeSupabase();
    const r = await handle(post(body, { "X-Owner-Token": OWNER }), { store, env, fetch: sb.fetch, now: () => NOW });
    expect(r.statusCode).toBe(201);
    const rpc = sb.calls.find((x) => x.url.endsWith("/rpc/create_booking"))!;
    expect(rpc.headers.Authorization).toBe(`Bearer ${OWNER}`);
    expect(rpc.body).toMatchObject({ p_studio: STUDIO_ID, p_source: "manual" });
    expect(rpc.body!.p_name).toBeUndefined();
    expect(rpc.body!.p_contact_ref).toBe((await store.all())[0].id);

    const busy = new MemoryStore();
    const r2 = await handle(post(body, { "X-Owner-Token": OWNER }), { store: busy, env, fetch: fakeSupabase({ bookStatus: 409 }).fetch });
    expect(JSON.parse(r2.body).error).toBe("slot_taken");
    expect(await busy.all()).toHaveLength(0);
  });
});

describe("«сейф»: служебное", () => {
  it("выгрузка — только с ключом администратора", async () => {
    const store = new MemoryStore();
    await handle(post(bookBody), { store, env, fetch: fakeSupabase().fetch, now: () => NOW });
    expect((await handle(post({ action: "export" }), { store, env, fetch: fakeSupabase().fetch })).statusCode).toBe(403);
    const r = await handle(post({ action: "export" }, { "X-Vault-Admin": "admin-secret" }), { store, env, fetch: fakeSupabase().fetch });
    expect(JSON.parse(r.body).contacts).toHaveLength(1);
  });

  it("таймер будит Supabase; preflight отвечает CORS", async () => {
    const sb = fakeSupabase();
    const r = await handle({}, { store: new MemoryStore(), env, fetch: sb.fetch });
    expect(JSON.parse(r.body)).toEqual({ wake: 200 });
    const opt = await handle({ httpMethod: "OPTIONS", headers: { Origin: "https://app.test" } }, { store: new MemoryStore(), env, fetch: sb.fetch });
    expect(opt.statusCode).toBe(204);
    expect(opt.headers["Access-Control-Allow-Origin"]).toBe("*");
  });
});

describe("«сейф»: уведомления на телефон владельца", () => {
  const sub = (n: number) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/device-${n}`, keys: { p256dh: "p256dh-key-0123456789", auth: "auth-key-01" } });
  const pushLog = () => {
    const sent: { json: string; payload: Record<string, string> }[] = [];
    const sendPush: SendPush = async (json, payload) => {
      sent.push({ json, payload: JSON.parse(payload) });
      return { statusCode: JSON.parse(json).endpoint.endsWith("gone") ? 410 : 201 };
    };
    return { sent, sendPush };
  };

  it("подписаться может только владелец студии", async () => {
    const store = new MemoryStore();
    const anon = await handle(post({ action: "pushSubscribe", studioSlug: "marafet45", subscription: sub(1) }), { store, env, fetch: fakeSupabase().fetch });
    expect(anon.statusCode).toBe(401);
    const ok = await handle(post({ action: "pushSubscribe", studioSlug: "marafet45", subscription: sub(1) }, { "X-Owner-Token": OWNER }), {
      store,
      env,
      fetch: fakeSupabase().fetch,
    });
    expect(ok.statusCode).toBe(200);
    expect(await store.pushList("marafet45")).toHaveLength(1);
  });

  it("новая запись — уведомление на все телефоны студии, без имени и телефона клиента", async () => {
    const store = new MemoryStore();
    await store.pushAdd({ endpoint: sub(1).endpoint, studioSlug: "marafet45", json: JSON.stringify(sub(1)), createdAt: NOW });
    await store.pushAdd({ endpoint: sub(2).endpoint, studioSlug: "marafet45", json: JSON.stringify(sub(2)), createdAt: NOW });
    await store.pushAdd({ endpoint: "https://x.test/other", studioSlug: "other", json: JSON.stringify({ ...sub(3), endpoint: "https://x.test/other" }), createdAt: NOW });
    const push = pushLog();
    const r = await handle(post(bookBody), { store, env, fetch: fakeSupabase().fetch, sendPush: push.sendPush, now: () => NOW });
    expect(r.statusCode).toBe(201);
    expect(push.sent).toHaveLength(2);
    expect(push.sent[0].payload).toEqual({
      title: "Новая запись",
      body: "Полоса на лобовое · пн, 5 октября, 10:00–11:00",
      url: "/s/marafet45/kabinet",
      tag: `booking-${BOOKING.id}`,
    });
    expect(JSON.stringify(push.sent)).not.toMatch(/Иван|919|А123/);
  });

  it("телефон отписался (410) — подписка удаляется; сбой уведомлений запись не ломает", async () => {
    const store = new MemoryStore();
    const gone = { ...sub(1), endpoint: "https://fcm.googleapis.com/fcm/send/gone" };
    await store.pushAdd({ endpoint: gone.endpoint, studioSlug: "marafet45", json: JSON.stringify(gone), createdAt: NOW });
    const push = pushLog();
    expect((await handle(post(bookBody), { store, env, fetch: fakeSupabase().fetch, sendPush: push.sendPush, now: () => NOW })).statusCode).toBe(201);
    expect(await store.pushList("marafet45")).toHaveLength(0);

    await store.pushAdd({ endpoint: sub(1).endpoint, studioSlug: "marafet45", json: JSON.stringify(sub(1)), createdAt: NOW });
    const broken: SendPush = async () => {
      throw new Error("network");
    };
    expect((await handle(post({ ...bookBody, idempotencyKey: "20000000-0000-4000-8000-000000000009" }), { store: new MemoryStore(), env, fetch: fakeSupabase().fetch, sendPush: broken })).statusCode).toBe(201);
  });

  it("отмена клиентом — от Supabase только с секретом «сейфа»", async () => {
    const store = new MemoryStore();
    await store.pushAdd({ endpoint: sub(1).endpoint, studioSlug: "marafet45", json: JSON.stringify(sub(1)), createdAt: NOW });
    const push = pushLog();
    const body = { action: "notify", studioSlug: "marafet45", event: "cancel", bookingId: BOOKING.id, serviceName: "Химчистка салона", start: BOOKING.start, finish: "2026-10-05T10:00:00.000Z" };
    expect((await handle(post(body), { store, env, fetch: fakeSupabase().fetch, sendPush: push.sendPush })).statusCode).toBe(403);
    const r = await handle(post(body, { "x-vault-secret": "vault-secret" }), { store, env, fetch: fakeSupabase().fetch, sendPush: push.sendPush });
    expect(JSON.parse(r.body)).toEqual({ sent: 1 });
    expect(push.sent[0].payload).toMatchObject({ title: "Клиент отменил запись", body: "Химчистка салона · пн, 5 октября, 10:00–15:00" });
  });

  it("бесплатный тариф: подписка отклоняется, уведомления о записях не уходят", async () => {
    const store = new MemoryStore();
    const free = fakeSupabase({ plan: "free" }).fetch;
    const subscribe = await handle(post({ action: "pushSubscribe", studioSlug: "marafet45", subscription: sub(1) }, { "X-Owner-Token": OWNER }), { store, env, fetch: free });
    expect(subscribe.statusCode).toBe(403);
    expect(JSON.parse(subscribe.body).error).toBe("plan_feature");
    expect(await store.pushList("marafet45")).toHaveLength(0);

    // подписка осталась с тех времён, когда тариф был «Студия»
    await store.pushAdd({ endpoint: sub(1).endpoint, studioSlug: "marafet45", json: JSON.stringify(sub(1)), createdAt: NOW });
    const push = pushLog();
    expect((await handle(post(bookBody), { store, env, fetch: free, sendPush: push.sendPush, now: () => NOW })).statusCode).toBe(201);
    expect(push.sent).toHaveLength(0);
    const unsubscribe = await handle(post({ action: "pushUnsubscribe", studioSlug: "marafet45", endpoint: sub(1).endpoint }, { "X-Owner-Token": OWNER }), { store, env, fetch: free });
    expect(unsubscribe.statusCode).toBe(200);
  });

  it("тариф не прочитался (нет колонки, сбой Supabase) — уведомления не блокируются", async () => {
    const store = new MemoryStore();
    await store.pushAdd({ endpoint: sub(1).endpoint, studioSlug: "marafet45", json: JSON.stringify(sub(1)), createdAt: NOW });
    const push = pushLog();
    await handle(post(bookBody), { store, env, fetch: fakeSupabase({ infoStatus: 400 }).fetch, sendPush: push.sendPush, now: () => NOW });
    expect(push.sent).toHaveLength(1);
    // пояс не прочитался — московский по умолчанию
    expect(push.sent[0].payload.body).toBe("Полоса на лобовое · пн, 5 октября, 08:00–09:00");
  });

  it("время — в поясе студии; работа на два дня — с датой окончания", () => {
    expect(formatSlot("2026-10-05T05:00:00Z", "2026-10-06T08:00:00Z", "Asia/Yekaterinburg")).toBe("пн, 5 октября, 10:00 — вт, 6 октября, 13:00");
  });
});

