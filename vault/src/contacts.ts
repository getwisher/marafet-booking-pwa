/**
 * Хранилище контактов клиентов. В облаке — YDB (РФ), в тестах — память.
 * Срок хранения задаёт expiresAt: YDB удаляет строки сама (TTL) — незавершённые записи через час,
 * завершённые через 3 года после даты записи (как в политике конфиденциальности).
 */
export interface Contact {
  id: string;
  studioSlug: string;
  bookingId: string | null;
  name: string;
  phone: string;
  comment: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface ContactStore {
  put(c: Contact): Promise<void>;
  /** привязать к созданной записи и продлить срок хранения */
  link(id: string, bookingId: string, expiresAt: Date): Promise<void>;
  remove(id: string): Promise<void>;
  getMany(studioSlug: string, ids: string[]): Promise<Contact[]>;
  all(): Promise<Contact[]>;
}

export class MemoryStore implements ContactStore {
  rows = new Map<string, Contact>();
  async put(c: Contact) {
    this.rows.set(c.id, { ...c });
  }
  async link(id: string, bookingId: string, expiresAt: Date) {
    const c = this.rows.get(id);
    if (c) this.rows.set(id, { ...c, bookingId, expiresAt });
  }
  async remove(id: string) {
    this.rows.delete(id);
  }
  async getMany(studioSlug: string, ids: string[]) {
    return ids.map((id) => this.rows.get(id)).filter((c): c is Contact => !!c && c.studioSlug === studioSlug);
  }
  async all() {
    return [...this.rows.values()];
  }
}

/** Таблица: contacts(id Utf8 PK, studio_slug, booking_id?, name, phone, comment, created_at, expires_at) + TTL по expires_at. */
export const CREATE_TABLE_YQL = `
CREATE TABLE contacts (
  id Utf8 NOT NULL,
  studio_slug Utf8 NOT NULL,
  booking_id Utf8,
  name Utf8 NOT NULL,
  phone Utf8 NOT NULL,
  comment Utf8 NOT NULL,
  created_at Timestamp NOT NULL,
  expires_at Timestamp NOT NULL,
  PRIMARY KEY (id)
) WITH (TTL = Interval("PT0S") ON expires_at);
`;
