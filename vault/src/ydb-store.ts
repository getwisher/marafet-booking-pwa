/**
 * Хранилище контактов в YDB (Yandex Cloud, РФ). В функции — вход токеном её сервисного аккаунта, который
 * Yandex Cloud передаёт в каждом вызове (context.token). MetadataAuthService не подходит: ему нужен
 * отдельный пакет @yandex-cloud/nodejs-sdk, без него подключение молча не поднимается.
 */
import { Column, Driver, TableDescription, TokenAuthService, TypedData, TypedValues, Types, type IAuthService, type TableSession } from "ydb-sdk";
import type { Contact, ContactStore, PushSub } from "./contacts.ts";

export { Driver, TokenAuthService };

/** Токен, который обновляется каждым вызовом функции (у TokenAuthService он неизменяемый). */
export class ContextTokenAuth implements IAuthService {
  token = "";
  getAuthMetadata() {
    return new TokenAuthService(this.token).getAuthMetadata();
  }
}

/**
 * Таблицы «сейфа» (DDL в YDB — отдельным вызовом, не запросом):
 *   contacts  — контакты клиентов; TTL: строка удаляется, когда наступает expires_at;
 *   push_subs — подписки телефонов владельцев на уведомления.
 */
export async function createVaultTables(driver: Driver): Promise<string[]> {
  const text = Types.optional(Types.UTF8);
  const time = Types.optional(Types.TIMESTAMP);
  const contacts = new TableDescription()
    .withColumns(
      new Column("id", Types.UTF8),
      new Column("studio_slug", text),
      new Column("booking_id", text),
      new Column("name", text),
      new Column("phone", text),
      new Column("comment", text),
      new Column("created_at", time),
      new Column("expires_at", time),
    )
    .withPrimaryKey("id")
    .withTtl("expires_at", 0);
  const pushSubs = new TableDescription()
    .withColumns(new Column("endpoint", Types.UTF8), new Column("studio_slug", text), new Column("json", text), new Column("created_at", time))
    .withPrimaryKey("endpoint");
  const created: string[] = [];
  for (const [name, description] of [
    ["contacts", contacts],
    ["push_subs", pushSubs],
  ] as const) {
    await driver.tableClient.withSessionRetry(async (s) => {
      try {
        await s.describeTable(name);
      } catch {
        await s.createTable(name, description);
        created.push(name);
      }
    });
  }
  return created;
}

export class YdbStore implements ContactStore {
  private driver: Driver;
  private ready: Promise<boolean>;

  constructor(endpoint: string, database: string, authService: IAuthService) {
    this.driver = new Driver({ endpoint, database, authService });
    this.ready = this.driver.ready(10_000);
  }

  close() {
    return this.driver.destroy();
  }

  isReady(): Promise<boolean> {
    return this.ready.catch(() => false);
  }

  private async run<T>(fn: (s: TableSession) => Promise<T>): Promise<T> {
    if (!(await this.ready)) throw new Error("YDB недоступна");
    return this.driver.tableClient.withSessionRetry(fn);
  }

  put(c: Contact) {
    return this.run(async (s) => {
      await s.executeQuery(
        `DECLARE $id AS Utf8; DECLARE $slug AS Utf8; DECLARE $name AS Utf8; DECLARE $phone AS Utf8; DECLARE $comment AS Utf8;
         DECLARE $created AS Timestamp; DECLARE $expires AS Timestamp;
         UPSERT INTO contacts (id, studio_slug, booking_id, name, phone, comment, created_at, expires_at)
         VALUES ($id, $slug, NULL, $name, $phone, $comment, $created, $expires);`,
        {
          $id: TypedValues.utf8(c.id),
          $slug: TypedValues.utf8(c.studioSlug),
          $name: TypedValues.utf8(c.name),
          $phone: TypedValues.utf8(c.phone),
          $comment: TypedValues.utf8(c.comment),
          $created: TypedValues.timestamp(c.createdAt),
          $expires: TypedValues.timestamp(c.expiresAt),
        },
      );
    });
  }

  link(id: string, bookingId: string, expiresAt: Date) {
    return this.run(async (s) => {
      await s.executeQuery(
        `DECLARE $id AS Utf8; DECLARE $booking AS Utf8; DECLARE $expires AS Timestamp;
         UPDATE contacts SET booking_id = $booking, expires_at = $expires WHERE id = $id;`,
        { $id: TypedValues.utf8(id), $booking: TypedValues.utf8(bookingId), $expires: TypedValues.timestamp(expiresAt) },
      );
    });
  }

  remove(id: string) {
    return this.run(async (s) => {
      await s.executeQuery(`DECLARE $id AS Utf8; DELETE FROM contacts WHERE id = $id;`, { $id: TypedValues.utf8(id) });
    });
  }

  getMany(studioSlug: string, ids: string[]) {
    if (!ids.length) return Promise.resolve([]);
    return this.run(async (s) => {
      const r = await s.executeQuery(
        `DECLARE $ids AS List<Utf8>; DECLARE $slug AS Utf8;
         SELECT * FROM contacts WHERE id IN $ids AND studio_slug = $slug;`,
        { $ids: TypedValues.list(Types.UTF8, ids), $slug: TypedValues.utf8(studioSlug) },
      );
      return rowsToContacts(r.resultSets[0] ? TypedData.createNativeObjects(r.resultSets[0]) : []);
    });
  }

  all() {
    return this.run(async (s) => {
      const r = await s.executeQuery(`SELECT * FROM contacts;`);
      return rowsToContacts(r.resultSets[0] ? TypedData.createNativeObjects(r.resultSets[0]) : []);
    });
  }

  pushAdd(p: PushSub) {
    return this.run(async (s) => {
      await s.executeQuery(
        `DECLARE $endpoint AS Utf8; DECLARE $slug AS Utf8; DECLARE $json AS Utf8; DECLARE $created AS Timestamp;
         UPSERT INTO push_subs (endpoint, studio_slug, json, created_at) VALUES ($endpoint, $slug, $json, $created);`,
        {
          $endpoint: TypedValues.utf8(p.endpoint),
          $slug: TypedValues.utf8(p.studioSlug),
          $json: TypedValues.utf8(p.json),
          $created: TypedValues.timestamp(p.createdAt),
        },
      );
    });
  }

  pushRemove(endpoint: string) {
    return this.run(async (s) => {
      await s.executeQuery(`DECLARE $endpoint AS Utf8; DELETE FROM push_subs WHERE endpoint = $endpoint;`, { $endpoint: TypedValues.utf8(endpoint) });
    });
  }

  pushList(studioSlug: string) {
    return this.run(async (s) => {
      const r = await s.executeQuery(`DECLARE $slug AS Utf8; SELECT * FROM push_subs WHERE studio_slug = $slug;`, { $slug: TypedValues.utf8(studioSlug) });
      const rows = (r.resultSets[0] ? TypedData.createNativeObjects(r.resultSets[0]) : []) as unknown as Record<string, unknown>[];
      return rows.map((x) => ({
        endpoint: String(x.endpoint),
        studioSlug: String(x.studio_slug ?? x.studioSlug),
        json: String(x.json),
        createdAt: new Date((x.created_at ?? x.createdAt) as string | Date),
      }));
    });
  }
}

function rowsToContacts(rows: unknown[]): Contact[] {
  return (rows as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    studioSlug: String(r.studio_slug ?? r.studioSlug),
    bookingId: (r.booking_id ?? r.bookingId ?? null) as string | null,
    name: String(r.name),
    phone: String(r.phone),
    comment: String(r.comment ?? ""),
    createdAt: new Date((r.created_at ?? r.createdAt) as string | Date),
    expiresAt: new Date((r.expires_at ?? r.expiresAt) as string | Date),
  }));
}
