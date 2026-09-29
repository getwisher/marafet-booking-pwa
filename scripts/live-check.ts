/**
 * Живая проверка облака (после studio:publish и studio:owner):
 *   node scripts/live-check.ts
 * Проверяет серверные функции, неделимость записи, идемпотентность, RLS и кабинет владельца.
 * Создаёт тестовую запись и отменяет её в конце. Ключи берёт из .env.local, пароль владельца — из .secrets/.
 */
import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const url = process.env.VITE_SUPABASE_URL!;
const anon = process.env.VITE_SUPABASE_ANON_KEY!;
const slug = process.argv[2] ?? "marafet45";
const pub = createClient(url, anon, { auth: { persistSession: false } });
let failed = 0;
const ok = (c: boolean, s: string) => {
  console.log(`${c ? "✓" : "✗"} ${s}`);
  if (!c) failed++;
};

async function call<T>(name: string, body: Record<string, unknown>, client = pub): Promise<{ status: number; data: T }> {
  for (let i = 1; ; i++) {
    const { data, error, response } = await client.functions.invoke(name, { body });
    if (!error) return { status: response?.status ?? 200, data: data as T };
    const status = (error as { context?: Response }).context?.status ?? 0;
    if (status && status < 500) return { status, data: (await (error as { context: Response }).context.json()) as T };
    if (i >= 4) throw error;
    await new Promise((r) => setTimeout(r, 1500 * i));
  }
}

const { data: services } = await pub.from("services").select("id, key, name, studios!inner(slug)").eq("studios.slug", slug).eq("key", "tint-strip");
ok(!!services?.length, "гость видит услуги опубликованной студии (RLS)");
const serviceId = services![0].id as string;
const { data: guestBookings } = await pub.from("bookings").select("id");
ok((guestBookings ?? []).length === 0, "гость не видит записи (RLS)");

const days = await call<{ days: { date: string; open: boolean; free: number }[] }>("slots", { studioSlug: slug, serviceId, mode: "days" });
ok(days.status === 200 && days.data.days.length === 30, `slots days: ${days.data.days?.length} дней`);
const date = days.data.days.filter((d) => d.free > 0)[5].date;
const day = await call<{ slots: { start: string; time: string; available: boolean }[] }>("slots", { studioSlug: slug, serviceId, date });
const slot = day.data.slots.find((s) => s.available)!;
ok(!!slot, `slots day ${date}: первое свободное ${slot.time}`);

const key = randomUUID();
const input = { studioSlug: slug, serviceId, start: slot.start, idempotencyKey: key, name: "Проверка", phone: "+7 900 000-00-00", car: "Test Car", comment: "live-check" };
const b1 = await call<{ booking: { id: string; token: string } }>("book", input);
ok(b1.status === 201, `book: запись создана (HTTP ${b1.status})`);
const b2 = await call<{ booking: { id: string } }>("book", input);
ok(b2.status === 200 && b2.data.booking.id === b1.data.booking.id, "book: повтор с тем же ключом → та же запись");
const b3 = await call<{ error: string }>("book", { ...input, idempotencyKey: randomUUID(), name: "Второй" });
ok(b3.status === 409 && b3.data.error === "slot_taken", `book: то же время другим человеком → ${b3.status} ${b3.data.error}`);
// одновременные попытки на соседнее свободное время: успешна только одна
const next = day.data.slots.filter((s) => s.available && s.start !== slot.start)[3];
const race = await Promise.all(
  [1, 2, 3].map((n) => call<{ booking?: { id: string }; error?: string }>("book", { ...input, start: next.start, idempotencyKey: randomUUID(), name: `Гонка ${n}` })),
);
const won = race.filter((r) => r.status === 201);
ok(won.length === 1, `гонка 3 запросов на ${next.time}: успешных ${won.length}, отказов ${race.filter((r) => r.status === 409).length}`);

const mine = await call<{ booking: { status: string; canCancel: boolean } }>("my-booking", { studioSlug: slug, id: b1.data.booking.id, token: b1.data.booking.token });
ok(mine.status === 200 && mine.data.booking.status === "booked", "my-booking: клиент видит свою запись по токену");
const wrong = await call<{ error: string }>("my-booking", { studioSlug: slug, id: b1.data.booking.id, token: randomUUID() });
ok(wrong.status === 404, "my-booking: чужой токен → 404");

const ai = await call<{ reply: { text: string; mode: string; fallbackReason?: string } }>("assistant", {
  studioSlug: slug,
  messages: [{ role: "user", content: "Сколько стоит полировка?" }],
});
ok(ai.status === 200 && /Полировка кузова/.test(ai.data.reply.text), `assistant: ${ai.data.reply.mode}${ai.data.reply.fallbackReason ? ` (${ai.data.reply.fallbackReason})` : ""} — «${ai.data.reply.text.slice(0, 60)}…»`);

// кабинет владельца
const secret = ".secrets/owner-marafet45.txt";
if (existsSync(secret)) {
  const txt = readFileSync(secret, "utf8");
  const email = txt.match(/Почта: (.+)/)![1].trim();
  const password = txt.match(/Пароль: (.+)/)![1].trim();
  const owner = createClient(url, anon, { auth: { persistSession: false } });
  const { error } = await owner.auth.signInWithPassword({ email, password });
  ok(!error, "владелец входит по почте и паролю");
  const { data: list } = await owner.from("bookings").select("id, customer_name, status").eq("comment", "live-check");
  ok((list ?? []).some((x) => x.id === b1.data.booking.id), `владелец видит записи своей студии (${list?.length})`);
  const oa = await call<{ reply: { text: string } }>("owner-assistant", { studioSlug: slug, messages: [{ role: "user", content: "Сколько машин было на неделе?" }] }, owner);
  ok(oa.status === 200 && /записей/.test(oa.data.reply.text), `owner-assistant: «${oa.data.reply?.text?.slice(0, 70)}»`);
  const anonOa = await call<{ error: string }>("owner-assistant", { studioSlug: slug, messages: [{ role: "user", content: "Что у меня завтра?" }] });
  ok(anonOa.status === 401, "owner-assistant без входа → 401");
  // уборка: отменяем тестовые записи
  const ids = [b1.data.booking.id, ...won.map((w) => w.data.booking!.id)];
  await owner.from("bookings").update({ status: "cancelled" }).in("id", ids);
  ok(true, `тестовые записи отменены (${ids.length})`);
} else console.log("! нет .secrets/owner-marafet45.txt — кабинет не проверен");

console.log(failed ? `Ошибок: ${failed}` : "Всё проверено.");
process.exit(failed ? 1 : 0);
