/**
 * «Сейф» контактов в Yandex Cloud (РФ). Нужна утилита yc с выполненным `yc init`.
 *
 *   pnpm vault:build     — собрать функцию в vault/dist
 *   pnpm vault:setup     — создать в каталоге yc: сервисный аккаунт, базу YDB (serverless), таблицу, функцию,
 *                          таймер-«будильник»; секреты — в .secrets/vault*.env (не коммитятся, в консоль не выводятся)
 *   pnpm vault:deploy    — выложить новую версию функции
 *   pnpm vault:migrate   — перенести контакты уже созданных записей из Supabase в «сейф» (и стереть их в Supabase)
 *   pnpm vault:backup    — выгрузить контакты в .secrets/backups/<дата>/contacts.json
 *
 * Повторный запуск setup безопасен: существующее не пересоздаётся.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { randomBytes, createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
// ydb-sdk стоит в vault/node_modules (npm install --prefix vault) — берём через модуль «сейфа»
import { createVaultTables, Driver, TokenAuthService, YdbStore } from "../vault/src/ydb-store.ts";
import { generateVapidKeys } from "../vault/src/vapid.ts";

const ROOT = resolve(import.meta.dirname, "..");
const SECRETS = join(ROOT, ".secrets");
const VAULT_ENV = join(SECRETS, "vault.env");
const SUPABASE_ENV = join(SECRETS, "vault-supabase.env");
const NAME = { sa: "marafet-vault", db: "marafet-vault", fn: "marafet-vault", trigger: "marafet-wake" };

for (const f of [".env.local", ".env"]) if (existsSync(join(ROOT, f))) process.loadEnvFile(join(ROOT, f));

// Яндекс — в РФ, ходим напрямую: через локальный прокси/VPN соединение с YDB (gRPC) не проходит
for (const k of ["NO_PROXY", "no_proxy"]) process.env[k] = [process.env[k], ".yandexcloud.net", ".yandex.net"].filter(Boolean).join(",");

const ok = (s: string) => console.log(`  ✓ ${s}`);
const fail = (s: string): never => {
  console.error(`  ✗ ${s}`);
  process.exit(1);
};

const YC = process.env.YC_PATH ?? (existsSync(join(homedir(), "yandex-cloud", "bin", "yc.exe")) ? join(homedir(), "yandex-cloud", "bin", "yc.exe") : "yc");

function yc<T = unknown>(args: string[]): T {
  try {
    const out = execFileSync(YC, [...args, "--format", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return (out.trim() ? JSON.parse(out) : null) as T;
  } catch (e) {
    const err = e as { stderr?: string; message: string };
    throw new Error((err.stderr || err.message).trim().split("\n").slice(-3).join(" "));
  }
}
const tryYc = <T>(args: string[]): T | null => {
  try {
    return yc<T>(args);
  } catch {
    return null;
  }
};

function readEnvFile(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .filter((l) => /^[A-Z_]+=/.test(l))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
}
const writeEnvFile = (file: string, env: Record<string, string>, note: string) =>
  writeFileSync(file, `# ${note}\n${Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n")}\n`);

function build() {
  const out = join(ROOT, "vault", "dist");
  mkdirSync(out, { recursive: true });
  execFileSync(
    process.execPath,
    [join(ROOT, "node_modules", "esbuild", "bin", "esbuild"), "vault/src/index.ts", "--bundle", "--platform=node", "--target=node22", "--format=cjs", "--external:ydb-sdk", "--external:web-push", `--outfile=${join(out, "index.js")}`, "--log-level=warning"],
    { cwd: ROOT, stdio: "inherit" },
  );
  copyFileSync(join(ROOT, "vault", "package.json"), join(out, "package.json"));
  ok("функция собрана: vault/dist");
}

function folderId(): string {
  const id = tryYc<string>(["config", "get", "folder-id"]) ?? execFileSync(YC, ["config", "get", "folder-id"], { encoding: "utf8" }).trim();
  if (!id) fail("yc не настроена: выполните `yc init` и выберите каталог");
  return String(id).trim();
}

async function setup() {
  const folder = folderId();
  console.log(`Настройка «сейфа» в каталоге ${folder}`);

  // сервисный аккаунт: от его имени функция ходит в YDB, таймер вызывает функцию
  let sa = tryYc<{ id: string }>(["iam", "service-account", "get", NAME.sa]);
  if (!sa) sa = yc<{ id: string }>(["iam", "service-account", "create", "--name", NAME.sa, "--description", "«Сейф» контактов: YDB + функция"]);
  for (const role of ["ydb.editor", "functions.functionInvoker"]) {
    tryYc(["resource-manager", "folder", "add-access-binding", folder, "--role", role, "--subject", `serviceAccount:${sa.id}`]);
  }
  ok(`сервисный аккаунт ${NAME.sa}`);

  // база YDB serverless (бесплатно: 1 ГБ, 1 млн операций в месяц)
  const db =
    tryYc<{ endpoint: string }>(["ydb", "database", "get", NAME.db]) ?? yc<{ endpoint: string }>(["ydb", "database", "create", "--name", NAME.db, "--serverless"]);
  const [endpoint, database] = parseYdb(db.endpoint);
  ok(`база YDB ${NAME.db}`);

  const created = await createTable(endpoint, database);
  ok(`таблицы contacts, push_subs: ${created.length ? `созданы ${created.join(", ")}` : "уже есть"}`);

  const fn =
    tryYc<{ id: string; http_invoke_url: string }>(["serverless", "function", "get", NAME.fn]) ??
    yc<{ id: string; http_invoke_url: string }>(["serverless", "function", "create", "--name", NAME.fn, "--description", "«Сейф» контактов клиентов (РФ)"]);
  tryYc(["serverless", "function", "allow-unauthenticated-invoke", NAME.fn]);

  // секреты: общий с Supabase, ключ хэша телефона, ключ выгрузки, ключи push-уведомлений
  const secrets = readEnvFile(VAULT_ENV);
  const vapid = secrets.VAPID_PRIVATE_KEY ? { publicKey: secrets.VAPID_PUBLIC_KEY, privateKey: secrets.VAPID_PRIVATE_KEY } : generateVapidKeys();
  const env = {
    SUPABASE_URL: process.env.SUPABASE_URL ?? fail("нет SUPABASE_URL в .env.local"),
    SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY ?? fail("нет VITE_SUPABASE_ANON_KEY в .env.local"),
    VAULT_SECRET: secrets.VAULT_SECRET ?? randomBytes(32).toString("base64url"),
    VAULT_HMAC_KEY: secrets.VAULT_HMAC_KEY ?? randomBytes(32).toString("base64url"),
    VAULT_ADMIN_SECRET: secrets.VAULT_ADMIN_SECRET ?? randomBytes(32).toString("base64url"),
    YDB_ENDPOINT: endpoint,
    YDB_DATABASE: database,
    VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
    // контакт отправителя уведомлений (требование Web Push) — адрес самой функции
    VAPID_SUBJECT: fn.http_invoke_url,
  };
  mkdirSync(SECRETS, { recursive: true });
  writeEnvFile(VAULT_ENV, env, "Настройки функции «сейфа» (Yandex Cloud). Не коммитить, не пересылать.");
  writeEnvFile(
    SUPABASE_ENV,
    { VAULT_SECRET: env.VAULT_SECRET, VAULT_URL: fn.http_invoke_url },
    "Для Supabase: npx.cmd supabase secrets set --env-file .secrets/vault-supabase.env",
  );
  ok("секреты — в .secrets/vault.env и .secrets/vault-supabase.env");

  deployVersion(sa.id, env);
  ok(`функция ${NAME.fn}: ${fn.http_invoke_url}`);

  if (!tryYc(["serverless", "trigger", "get", NAME.trigger])) {
    yc([
      "serverless", "trigger", "create", "timer",
      "--name", NAME.trigger,
      "--cron-expression", "0 3 ? * * *",
      "--invoke-function-name", NAME.fn,
      "--invoke-function-service-account-id", sa.id,
    ]);
  }
  ok("будильник: раз в сутки в 03:00 UTC обращается к Supabase, чтобы тот не засыпал");

  setLocalEnv("VITE_VAULT_URL", fn.http_invoke_url);
  setLocalEnv("VITE_VAPID_PUBLIC_KEY", vapid.publicKey);
  console.log(`Готово. Дальше:
  1) npx.cmd supabase db push                         — миграция «запись без контактов»
  2) npx.cmd supabase secrets set --env-file .secrets/vault-supabase.env
  3) npx.cmd supabase functions deploy book owner-assistant slots assistant
  4) pnpm vault:migrate                               — перенести контакты текущих записей
  VITE_VAULT_URL и VITE_VAPID_PUBLIC_KEY записаны в .env.local — локальная версия уже ходит в «сейф».`);
}

function deployVersion(saId: string, env: Record<string, string>) {
  build();
  yc([
    "serverless", "function", "version", "create",
    "--function-name", NAME.fn,
    "--runtime", "nodejs22",
    "--entrypoint", "index.handler",
    "--memory", "256m",
    "--execution-timeout", "15s",
    "--source-path", join(ROOT, "vault", "dist"),
    "--service-account-id", saId,
    "--environment", Object.entries(env).map(([k, v]) => `${k}=${v}`).join(","),
  ]);
}

function deploy() {
  const env = readEnvFile(VAULT_ENV);
  if (!env.VAULT_SECRET) fail("сначала pnpm vault:setup");
  const sa = yc<{ id: string }>(["iam", "service-account", "get", NAME.sa]);
  deployVersion(sa.id, env);
  ok("новая версия функции выложена");
}

/** endpoint из yc: grpcs://ydb.serverless.yandexcloud.net:2135/?database=/ru-central1/... */
function parseYdb(full: string): [string, string] {
  const u = new URL(full);
  const database = u.searchParams.get("database") ?? fail(`не разобрать адрес YDB: ${full}`);
  return [`${u.protocol}//${u.host}`, database];
}

function ydbToken(): string {
  return execFileSync(YC, ["iam", "create-token"], { encoding: "utf8" }).trim();
}

async function withDriver<T>(endpoint: string, database: string, fn: (d: Driver) => Promise<T>): Promise<T> {
  const driver = new Driver({ endpoint, database, authService: new TokenAuthService(ydbToken()) });
  try {
    if (!(await driver.ready(15_000))) fail("YDB не отвечает");
    return await fn(driver);
  } finally {
    await driver.destroy();
  }
}

async function createTable(endpoint: string, database: string) {
  return withDriver(endpoint, database, (d) => createVaultTables(d));
}

/** Контакты записей, созданных до «сейфа»: в YDB, затем стереть в Supabase. */
async function migrate() {
  const env = readEnvFile(VAULT_ENV);
  if (!env.YDB_ENDPOINT) fail("сначала pnpm vault:setup");
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) fail("нужны SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в .env.local");
  const sb = createClient(url!, key!, { auth: { persistSession: false } });
  const { data: rows, error } = await sb
    .from("bookings")
    .select("id, starts_at, customer_name, customer_phone, comment, studio_id, studios(slug)")
    .is("contact_ref", null)
    .not("customer_phone", "is", null);
  if (error) fail(error.message);
  console.log(`Перенос контактов: ${rows!.length} записей`);
  // в облаке функция ходит в YDB через метаданные; здесь — временный токен текущего пользователя yc
  const store = new YdbStore(env.YDB_ENDPOINT, env.YDB_DATABASE, new TokenAuthService(ydbToken()));
  for (const r of rows as unknown as { id: string; starts_at: string; customer_name: string; customer_phone: string; comment: string; studios: { slug: string } }[]) {
    const id = crypto.randomUUID();
    const expires = new Date(r.starts_at);
    expires.setFullYear(expires.getFullYear() + 3);
    await store.put({ id, studioSlug: r.studios.slug, bookingId: r.id, name: r.customer_name, phone: r.customer_phone, comment: r.comment ?? "", createdAt: new Date(), expiresAt: expires });
    await store.link(id, r.id, expires);
    const phoneHash = createHmac("sha256", env.VAULT_HMAC_KEY).update(r.customer_phone).digest("hex").slice(0, 40);
    const upd = await sb.from("bookings").update({ contact_ref: id, phone_hash: phoneHash, customer_name: null, customer_phone: null, comment: "" }).eq("id", r.id);
    if (upd.error) fail(`запись ${r.id}: ${upd.error.message}`);
  }
  ok(`перенесено: ${rows!.length}; в Supabase имён и телефонов не осталось`);
  await store.close();
}

async function backup() {
  const env = readEnvFile(VAULT_ENV);
  const vaultUrl = readEnvFile(join(ROOT, ".env.local")).VITE_VAULT_URL;
  if (!env.VAULT_ADMIN_SECRET || !vaultUrl) fail("сначала pnpm vault:setup");
  const res = await fetch(vaultUrl, { method: "POST", headers: { "Content-Type": "application/json", "x-vault-admin": env.VAULT_ADMIN_SECRET }, body: JSON.stringify({ action: "export" }) });
  if (!res.ok) fail(`выгрузка: HTTP ${res.status}`);
  const data = (await res.json()) as { contacts: unknown[] };
  const dir = join(SECRETS, "backups", new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-"));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "contacts.json"), JSON.stringify(data.contacts, null, 1));
  ok(`контакты: ${data.contacts.length} → ${dir}`);
}

function setLocalEnv(key: string, value: string) {
  const file = join(ROOT, ".env.local");
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  const line = `${key}=${value}`;
  writeFileSync(file, new RegExp(`^${key}=.*$`, "m").test(text) ? text.replace(new RegExp(`^${key}=.*$`, "m"), line) : `${text.trimEnd()}\n${line}\n`);
}

const cmd = process.argv[2];
switch (cmd) {
  case "build":
    build();
    break;
  case "setup":
    await setup();
    break;
  case "deploy":
    deploy();
    break;
  case "migrate":
    await migrate();
    break;
  case "backup":
    await backup();
    break;
  default:
    console.log(readFileSync(import.meta.filename, "utf8").split("*/")[0]);
}
