/** Хранилище контактов в YDB (Yandex Cloud, РФ). В функции — вход через метаданные её сервисного аккаунта. */
import { Driver, MetadataAuthService, TokenAuthService, TypedData, TypedValues, Types, type IAuthService, type TableSession } from "ydb-sdk";
import type { Contact, ContactStore } from "./contacts.ts";

export { CREATE_TABLE_YQL } from "./contacts.ts";
export { Driver, TokenAuthService };

export class YdbStore implements ContactStore {
  private driver: Driver;
  private ready: Promise<boolean>;

  constructor(endpoint: string, database: string, authService: IAuthService = new MetadataAuthService()) {
    this.driver = new Driver({ endpoint, database, authService });
    this.ready = this.driver.ready(10_000);
  }

  close() {
    return this.driver.destroy();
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
