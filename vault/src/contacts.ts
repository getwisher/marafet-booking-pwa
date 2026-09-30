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

/** Подписка телефона владельца на push-уведомления (Web Push): куда слать и ключи шифрования. */
export interface PushSub {
  endpoint: string;
  studioSlug: string;
  /** PushSubscription.toJSON() целиком: endpoint + keys.p256dh + keys.auth */
  json: string;
  createdAt: Date;
}

export interface ContactStore {
  put(c: Contact): Promise<void>;
  /** привязать к созданной записи и продлить срок хранения */
  link(id: string, bookingId: string, expiresAt: Date): Promise<void>;
  remove(id: string): Promise<void>;
  getMany(studioSlug: string, ids: string[]): Promise<Contact[]>;
  all(): Promise<Contact[]>;
  pushAdd(s: PushSub): Promise<void>;
  pushRemove(endpoint: string): Promise<void>;
  pushList(studioSlug: string): Promise<PushSub[]>;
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
  subs = new Map<string, PushSub>();
  async pushAdd(s: PushSub) {
    this.subs.set(s.endpoint, { ...s });
  }
  async pushRemove(endpoint: string) {
    this.subs.delete(endpoint);
  }
  async pushList(studioSlug: string) {
    return [...this.subs.values()].filter((s) => s.studioSlug === studioSlug);
  }
}

