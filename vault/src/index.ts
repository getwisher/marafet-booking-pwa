/** Точка входа Yandex Cloud Function. Настройки — переменные окружения функции (см. vault/README.md). */
import { handle, type HttpEvent, type VaultEnv } from "./handler.ts";
import { YdbStore } from "./ydb-store.ts";

let store: YdbStore | undefined;

export async function handler(event: HttpEvent) {
  store ??= new YdbStore(process.env.YDB_ENDPOINT!, process.env.YDB_DATABASE!);
  return handle(event, { store, env: process.env as unknown as VaultEnv, fetch });
}
