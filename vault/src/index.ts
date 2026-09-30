/** Точка входа Yandex Cloud Function. Настройки — переменные окружения функции (см. scripts/vault.ts). */
import webpush from "web-push";
import { handle, type HttpEvent, type SendPush, type VaultEnv } from "./handler.ts";
import { ContextTokenAuth, YdbStore } from "./ydb-store.ts";

interface FunctionContext {
  token?: { access_token: string };
}

const auth = new ContextTokenAuth();
let store: YdbStore | undefined;

const env = process.env as unknown as VaultEnv & { VAPID_PUBLIC_KEY?: string; VAPID_PRIVATE_KEY?: string; VAPID_SUBJECT?: string };

/** Web Push: текст шифруется для конкретного телефона — служба доставки (Google, Apple) его не читает. */
const sendPush: SendPush | undefined =
  env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY
    ? (json, payload) =>
        webpush.sendNotification(JSON.parse(json), payload, {
          vapidDetails: { subject: env.VAPID_SUBJECT!, publicKey: env.VAPID_PUBLIC_KEY!, privateKey: env.VAPID_PRIVATE_KEY! },
          TTL: 24 * 3600,
          urgency: "high",
        })
    : undefined;

export async function handler(event: HttpEvent, context?: FunctionContext) {
  if (context?.token?.access_token) auth.token = context.token.access_token;
  store ??= new YdbStore(process.env.YDB_ENDPOINT!, process.env.YDB_DATABASE!, auth);
  try {
    return await handle(event, { store, env, fetch, sendPush });
  } finally {
    // подключение не поднялось — следующий вызов попробует заново, а не будет вечно отвечать ошибкой
    if (!(await store.isReady())) store = undefined;
  }
}
