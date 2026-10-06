/**
 * Проверка миграций на настоящем Postgres (PGlite, WASM): таблицы, RLS, неделимое создание записи,
 * защита от двойной брони и идемпотентность. Схемы auth/storage Supabase заменены минимальными заглушками.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { beforeAll, describe, expect, it } from "vitest";

const SUPABASE_STUBS = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create schema cron;
create table cron.job (jobname text primary key, schedule text, command text);
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$
  insert into cron.job values (n, s, c) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command;
  select 1::bigint
$$;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
`;

const GRANTS = `
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
`;

let db: PGlite;
const ids = {
  studioA: "00000000-0000-4000-8000-00000000000a",
  studioB: "00000000-0000-4000-8000-00000000000b",
  ownerA: "00000000-0000-4000-8000-0000000000a1",
  ownerB: "00000000-0000-4000-8000-0000000000b1",
  box1: "00000000-0000-4000-8000-000000000b01",
  box2: "00000000-0000-4000-8000-000000000b02",
  service: "00000000-0000-4000-8000-000000000501",
  serviceB: "00000000-0000-4000-8000-000000000502",
  boxB: "00000000-0000-4000-8000-000000000b03",
};

async function as(role: "anon" | "authenticated" | "service_role", sub: string | null, sql: string, params: unknown[] = []) {
  await db.exec("reset role");
  await db.query(`select set_config('request.jwt.claim.role', $1, false), set_config('request.jwt.claim.sub', $2, false)`, [role, sub ?? ""]);
  await db.exec(`set role ${role}`);
  try {
    return await db.query<Record<string, unknown>>(sql, params);
  } finally {
    await db.exec("reset role");
  }
}

const book = (start: string, finish: string, blocked: string, key: string, boxes = [ids.box1]) =>
  as(
    "service_role",
    null,
    `select id, box_id, status from public.create_booking($1, $2, $3::uuid[], $4, $5, $6, 'Иван', '+79190000000', 'Kia Rio', '', $7, 'online')`,
    [ids.studioA, ids.service, boxes, start, finish, blocked, key],
  );

const uuid = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

beforeAll(async () => {
  db = new PGlite({ extensions: { btree_gist, pgcrypto } });
  await db.exec(SUPABASE_STUBS);
  const dir = join(import.meta.dirname, "..", "supabase", "migrations");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    // pg_cron в PGlite нет — расписание подменено заглушкой cron.schedule выше
    await db.exec(readFileSync(join(dir, f), "utf8").replace(/create extension if not exists pg_cron;/, ""));
  }
  await db.exec(GRANTS);
  await db.exec(`
    insert into auth.users values ('${ids.ownerA}'), ('${ids.ownerB}');
    insert into public.studios (id, slug, published, settings) values
      ('${ids.studioA}', 'studio-a', true, '{}'), ('${ids.studioB}', 'studio-b', true, '{}');
    insert into public.studio_members values ('${ids.studioA}', '${ids.ownerA}', 'owner', now()), ('${ids.studioB}', '${ids.ownerB}', 'owner', now());
    insert into public.boxes (id, studio_id, key, name) values
      ('${ids.box1}', '${ids.studioA}', 'box-1', 'Бокс 1'), ('${ids.box2}', '${ids.studioA}', 'box-2', 'Бокс 2'), ('${ids.boxB}', '${ids.studioB}', 'box-1', 'Бокс');
    insert into public.services (id, studio_id, key, name, price_amount, price_from, duration_minutes) values
      ('${ids.service}', '${ids.studioA}', 'himchistka', 'Химчистка салона', 1500, true, 120),
      ('${ids.serviceB}', '${ids.studioB}', 'polish', 'Полировка', 5000, false, 120);
  `);
}, 60_000);

describe("неделимое создание записи", () => {
  it("создаёт запись и считает цену", async () => {
    const r = await book("2026-10-05T05:00:00Z", "2026-10-05T07:00:00Z", "2026-10-05T07:30:00Z", uuid(1));
    expect(r.rows).toHaveLength(1);
    const row = await db.query<{ price_text: string }>(`select price_text from public.bookings where id = $1`, [r.rows[0].id]);
    expect(row.rows[0].price_text).toBe("от 1500 ₽");
  });

  it("повторное «Подтвердить» с тем же ключом не создаёт копию", async () => {
    const first = await db.query<{ id: string }>(`select id from public.bookings where idempotency_key = $1`, [uuid(1)]);
    const again = await book("2026-10-05T05:00:00Z", "2026-10-05T07:00:00Z", "2026-10-05T07:30:00Z", uuid(1));
    expect(again.rows[0].id).toBe(first.rows[0].id);
    const count = await db.query<{ n: number }>(`select count(*)::int n from public.bookings`);
    expect(count.rows[0].n).toBe(1);
  });

  it("то же время на тот же бокс другим человеком — отклоняется", async () => {
    await expect(book("2026-10-05T05:00:00Z", "2026-10-05T07:00:00Z", "2026-10-05T07:30:00Z", uuid(2))).rejects.toThrow(/slot_taken/);
    // частичное пересечение, в том числе с временем подготовки
    await expect(book("2026-10-05T07:00:00Z", "2026-10-05T09:00:00Z", "2026-10-05T09:30:00Z", uuid(3))).rejects.toThrow(/slot_taken/);
  });

  it("после подготовки бокс снова свободен", async () => {
    const r = await book("2026-10-05T07:30:00Z", "2026-10-05T09:30:00Z", "2026-10-05T10:00:00Z", uuid(4));
    expect(r.rows).toHaveLength(1);
  });

  it("если первый бокс занят — запись уходит во второй", async () => {
    const r = await book("2026-10-05T05:00:00Z", "2026-10-05T07:00:00Z", "2026-10-05T07:30:00Z", uuid(5), [ids.box1, ids.box2]);
    expect(r.rows[0].box_id).toBe(ids.box2);
  });

  it("многодневная запись блокирует оба дня", async () => {
    await book("2026-10-10T05:00:00Z", "2026-10-11T15:00:00Z", "2026-10-11T15:30:00Z", uuid(6));
    await expect(book("2026-10-11T06:00:00Z", "2026-10-11T07:00:00Z", "2026-10-11T07:30:00Z", uuid(7))).rejects.toThrow(/slot_taken/);
  });

  it("отменённая запись освобождает время", async () => {
    await db.exec(`update public.bookings set status = 'cancelled' where idempotency_key = '${uuid(6)}'`);
    const r = await book("2026-10-11T06:00:00Z", "2026-10-11T07:00:00Z", "2026-10-11T07:30:00Z", uuid(8));
    expect(r.rows).toHaveLength(1);
  });

  it("база сама не даёт пересечь записи даже прямым UPDATE", async () => {
    await expect(
      db.exec(`update public.bookings set starts_at = '2026-10-05T06:00:00Z', finishes_at = '2026-10-05T08:00:00Z', blocked_until = '2026-10-05T08:30:00Z' where idempotency_key = '${uuid(4)}'`),
    ).rejects.toThrow(/bookings_no_overlap/);
  });

  it("чужой бокс или услуга другой студии не принимаются", async () => {
    await expect(
      as("service_role", null, `select public.create_booking($1, $2, $3::uuid[], now() + interval '1 day', now() + interval '1 day 1 hour', now() + interval '1 day 2 hours', 'Иван', '+79190000000', 'Kia', '', $4)`, [
        ids.studioA,
        ids.serviceB,
        [ids.box1],
        uuid(9),
      ]),
    ).rejects.toThrow(/service_not_found/);
    await expect(
      as("service_role", null, `select public.create_booking($1, $2, $3::uuid[], '2026-11-01T05:00:00Z', '2026-11-01T06:00:00Z', '2026-11-01T06:30:00Z', 'Иван', '+79190000000', 'Kia', '', $4)`, [
        ids.studioA,
        ids.service,
        [ids.boxB],
        uuid(10),
      ]),
    ).rejects.toThrow(/slot_taken/);
  });
});

describe("права (RLS)", () => {
  it("гость не видит записи и не может создать запись напрямую", async () => {
    const r = await as("anon", null, `select count(*)::int n from public.bookings`);
    expect(r.rows[0].n).toBe(0);
    await expect(
      as("anon", null, `select public.create_booking($1, $2, $3::uuid[], '2026-11-02T05:00:00Z', '2026-11-02T06:00:00Z', '2026-11-02T06:30:00Z', 'Иван', '+79190000000', 'Kia', '', $4)`, [
        ids.studioA,
        ids.service,
        [ids.box1],
        uuid(11),
      ]),
    ).rejects.toThrow(/permission denied/);
  });

  it("гость видит опубликованные услуги", async () => {
    const r = await as("anon", null, `select count(*)::int n from public.services`);
    expect(r.rows[0].n).toBe(2);
  });

  it("владелец видит только свою студию", async () => {
    const mine = await as("authenticated", ids.ownerA, `select count(*)::int n from public.bookings`);
    expect(mine.rows[0].n).toBeGreaterThan(0);
    const other = await as("authenticated", ids.ownerB, `select count(*)::int n from public.bookings`);
    expect(other.rows[0].n).toBe(0);
    const upd = await as("authenticated", ids.ownerB, `update public.bookings set status = 'done' returning id`);
    expect(upd.rows).toHaveLength(0);
  });

  it("владелец создаёт запись вручную в своей студии, но не в чужой", async () => {
    const ok = await as(
      "authenticated",
      ids.ownerA,
      `select id from public.create_booking($1, $2, $3::uuid[], '2026-11-03T05:00:00Z', '2026-11-03T06:00:00Z', '2026-11-03T06:30:00Z', 'Пётр', '+79190000001', 'Lada', '', $4, 'manual')`,
      [ids.studioA, ids.service, [ids.box1], uuid(12)],
    );
    expect(ok.rows).toHaveLength(1);
    await expect(
      as(
        "authenticated",
        ids.ownerB,
        `select id from public.create_booking($1, $2, $3::uuid[], '2026-11-04T05:00:00Z', '2026-11-04T06:00:00Z', '2026-11-04T06:30:00Z', 'Пётр', '+79190000001', 'Lada', '', $4, 'manual')`,
        [ids.studioA, ids.service, [ids.box1], uuid(13)],
      ),
    ).rejects.toThrow(/forbidden/);
  });

  it("оплата — только к записи своей студии; владелец не меняет slug и публикацию", async () => {
    const b = await db.query<{ id: string }>(`select id from public.bookings where studio_id = $1 limit 1`, [ids.studioA]);
    const pay = await as("authenticated", ids.ownerA, `insert into public.payments (studio_id, booking_id, kind, amount) values ($1, $2, 'payment', 3000) returning id`, [
      ids.studioA,
      b.rows[0].id,
    ]);
    expect(pay.rows).toHaveLength(1);
    await expect(
      as("authenticated", ids.ownerB, `insert into public.payments (studio_id, booking_id, kind, amount) values ($1, $2, 'payment', 3000)`, [ids.studioB, b.rows[0].id]),
    ).rejects.toThrow();
    await expect(as("authenticated", ids.ownerA, `update public.studios set published = false where id = $1`, [ids.studioA])).rejects.toThrow(/studio:publish/);
    const settings = await as("authenticated", ids.ownerA, `update public.studios set settings = '{"name":"x"}' where id = $1 returning id`, [ids.studioA]);
    expect(settings.rows).toHaveLength(1);
  });

  it("журнал обращений к модели недоступен клиентам", async () => {
    const r = await as("anon", null, `select count(*)::int n from public.ai_usage`);
    expect(r.rows[0].n).toBe(0);
  });

  it("старые записи и журнал помощника удаляются по сроку, свежие остаются", async () => {
    const insert = (start: string) =>
      as(
        "service_role",
        null,
        `insert into public.bookings (studio_id, box_id, service_id, service_name, price_text, starts_at, finishes_at, blocked_until, customer_name, customer_phone, car)
         values ($1, $2, $3, 'Химчистка', '1000 ₽', $4::timestamptz, $4::timestamptz + interval '1 hour', $4::timestamptz + interval '1 hour', 'Старый', '+79190000009', 'Lada') returning id`,
        [ids.studioA, ids.box2, ids.service, start],
      );
    const old = (await insert(new Date(Date.now() - 4 * 365 * 864e5).toISOString())).rows[0].id;
    const fresh = (await insert(new Date(Date.now() - 400 * 864e5).toISOString())).rows[0].id;
    await as("service_role", null, `insert into public.payments (studio_id, booking_id, kind, amount) values ($1, $2, 'payment', 1000)`, [ids.studioA, old]);
    await as("service_role", null, `insert into public.ai_usage (studio_id, scope, client_key, created_at) values ($1, 'client', 'k', now() - interval '100 days'), ($1, 'client', 'k', now())`, [ids.studioA]);

    await expect(as("authenticated", ids.ownerA, `select public.purge_expired()`)).rejects.toThrow();
    // pg_cron запускает чистку от владельца базы
    await db.exec("reset role");
    await db.query(`select public.purge_expired()`);

    const left = await db.query<{ id: string }>(`select id from public.bookings where id = any($1::uuid[])`, [[old, fresh]]);
    expect(left.rows.map((r) => r.id)).toEqual([fresh]);
    expect((await db.query<{ n: number }>(`select count(*)::int n from public.payments where booking_id = $1`, [old])).rows[0].n).toBe(0);
    expect((await db.query<{ n: number }>(`select count(*)::int n from public.ai_usage where client_key = 'k'`)).rows[0].n).toBe(1);
    expect((await db.query<{ schedule: string }>(`select schedule from cron.job where jobname = 'purge-expired'`)).rows[0].schedule).toBe("17 3 * * *");
  });

  it("«сейф»: запись без имени и телефона принимается только со ссылкой на контакт", async () => {
    const ref = "70000000-0000-4000-8000-000000000001";
    const hash = "a".repeat(40);
    const vaultBook = (name: string | null, phone: string | null, contactRef: string | null, phoneHash: string | null, key: string) =>
      as(
        "service_role",
        null,
        `select id, customer_name, customer_phone, contact_ref, phone_hash from public.create_booking($1, $2, $3::uuid[], '2026-12-01T05:00:00Z', '2026-12-01T06:00:00Z', '2026-12-01T06:30:00Z', $4, $5, 'Kia Rio', '', $6, 'online', $7, $8)`,
        [ids.studioA, ids.service, [ids.box1, ids.box2], name, phone, key, contactRef, phoneHash],
      );
    const r = await vaultBook(null, null, ref, hash, uuid(40));
    expect(r.rows[0]).toMatchObject({ customer_name: null, customer_phone: null, contact_ref: ref, phone_hash: hash });
    await expect(vaultBook(null, null, null, null, uuid(41))).rejects.toThrow(/bookings_contact_present/);
    await expect(vaultBook(null, null, "70000000-0000-4000-8000-000000000002", "not-a-hash", uuid(42))).rejects.toThrow(/phone_hash/);
  });
});

describe("акции", () => {
  it("метка акции сохраняется в записи, у старых записей её нет", async () => {
    const r = await as(
      "service_role",
      null,
      `select promo_id from public.create_booking($1, $2, $3::uuid[], '2026-11-20T05:00:00Z', '2026-11-20T06:00:00Z', '2026-11-20T06:30:00Z', 'Иван', '+79190000000', 'Kia', '', $4, 'online', null, null, 'autumn')`,
      [ids.studioA, ids.service, [ids.box1], uuid(60)],
    );
    expect(r.rows[0].promo_id).toBe("autumn");
    const plain = await as(
      "service_role",
      null,
      `select promo_id from public.create_booking($1, $2, $3::uuid[], '2026-11-21T05:00:00Z', '2026-11-21T06:00:00Z', '2026-11-21T06:30:00Z', 'Иван', '+79190000000', 'Kia', '', $4)`,
      [ids.studioA, ids.service, [ids.box1], uuid(61)],
    );
    expect(plain.rows[0].promo_id).toBeNull();
  });
});
