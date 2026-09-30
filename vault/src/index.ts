/** Точка входа Yandex Cloud Function. Настройки — переменные окружения функции (см. scripts/vault.ts). */
import { handle, type HttpEvent, type VaultEnv } from "./handler.ts";
import { ContextTokenAuth, YdbStore } from "./ydb-store.ts";

interface FunctionContext {
  token?: { access_token: string };
}

const auth = new ContextTokenAuth();
let store: YdbStore | undefined;

export async function handler(event: HttpEvent, context?: FunctionContext) {
  if (context?.token?.access_token) auth.token = context.token.access_token;
  store ??= new YdbStore(process.env.YDB_ENDPOINT!, process.env.YDB_DATABASE!, auth);
  try {
    return await handle(event, { store, env: process.env as unknown as VaultEnv, fetch });
  } finally {
    // подключение не поднялось — следующий вызов попробует заново, а не будет вечно отвечать ошибкой
    if (!(await store.isReady())) store = undefined;
  }
}
