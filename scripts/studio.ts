/**
 * Команды для студий (Node 24 запускает TypeScript напрямую):
 *
 *   pnpm studio:new <имя> "<Название>"   — создать папку tenants/<имя>/ из шаблона
 *   pnpm studio:check <имя>              — проверить настройки, файлы и контраст цветов
 *   pnpm studio:publish <имя>            — загрузить студию в Supabase (нужен .env.local с SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY)
 *   pnpm studio:owner <имя> [логин]      — создать владельца или сбросить ему пароль (логин по умолчанию = имя студии;
 *                                          почта не нужна — в Supabase только служебный адрес, см. core/ownerLogin.ts)
 *   pnpm studio:verify-url <ссылка>      — проверить готовую ссылку: страница, манифест, иконки, service worker, расчёт окон
 *   pnpm studio:backup                   — резервная копия всех студий из Supabase в .secrets/backups/ (там данные клиентов —
 *                                          папка не коммитится; хранятся последние 30 копий)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { promoIssues } from "../supabase/functions/_shared/core/promos.ts";
import { brandContrastIssues, HERO_SMALL_W, HERO_W, studioSchema, type StudioConfig } from "../supabase/functions/_shared/core/studioSchema.ts";
import { settingsFromConfig } from "../supabase/functions/_shared/core/rows.ts";
import { isOwnerLogin, ownerLoginToEmail } from "../supabase/functions/_shared/core/ownerLogin.ts";

const ROOT = resolve(import.meta.dirname, "..");
const TENANTS = join(ROOT, "tenants");

for (const f of [".env.local", ".env"]) {
  if (existsSync(join(ROOT, f))) process.loadEnvFile(join(ROOT, f));
}

const ok = (s: string) => console.log(`  ✓ ${s}`);
const warn = (s: string) => console.log(`  ! ${s}`);
const fail = (s: string): never => {
  console.error(`  ✗ ${s}`);
  process.exit(1);
};

async function loadConfig(slug: string): Promise<{ raw: unknown; config: StudioConfig }> {
  const file = join(TENANTS, slug, "studio.ts");
  if (!existsSync(file)) fail(`нет файла tenants/${slug}/studio.ts`);
  const mod = (await import(pathToFileURL(file).href)) as { default: unknown };
  const parsed = studioSchema.safeParse(mod.default);
  if (!parsed.success) {
    for (const i of parsed.error.issues) console.error(`  ✗ ${i.path.join(".") || "(корень)"}: ${i.message}`);
    process.exit(1);
  }
  return { raw: mod.default, config: parsed.data };
}

function localFiles(c: StudioConfig): string[] {
  const list = [c.brand.logo, c.brand.heroPhoto, c.pwa.icon, ...(c.brand.logoWide ? [c.brand.logoWide] : []), ...c.gallery.map((g) => g.photo), ...c.promos.flatMap((p) => (p.photo ? [p.photo] : []))];
  return [...new Set(list.filter((p) => !/^https?:/.test(p)))];
}

async function check(slug: string): Promise<StudioConfig> {
  console.log(`Проверка tenants/${slug}`);
  const { config: c } = await loadConfig(slug);
  ok("файл настроек проходит схему");
  if (c.slug !== slug) fail(`slug "${c.slug}" должен совпадать с именем папки "${slug}"`);
  for (const p of localFiles(c)) {
    const full = join(TENANTS, slug, p);
    if (!existsSync(full)) fail(`нет файла ${p}`);
    const kb = statSync(full).size / 1024;
    if (kb > 1500) warn(`${p}: ${Math.round(kb)} КБ — лучше уменьшить до 500 КБ`);
  }
  ok(`файлы на месте (${localFiles(c).length})`);
  const issues = brandContrastIssues(c.brand);
  if (issues.length) issues.forEach((i) => console.error(`  ✗ ${i}`));
  else ok("контраст цветов WCAG AA");
  const bookable = c.services.filter((s) => s.active && s.bookable);
  if (!bookable.length) fail("нет ни одной услуги с онлайн-записью");
  ok(`услуг ${c.services.length}, с онлайн-записью ${bookable.length}`);
  if (!c.boxes.some((b) => b.active)) fail("нет работающих боксов");
  const days = Object.values(c.schedule.week).filter(Boolean).length;
  if (!days) fail("в графике нет рабочих дней");
  ok(`боксов ${c.boxes.filter((b) => b.active).length}, рабочих дней в неделе ${days}`);
  const ids = c.services.map((s) => s.id);
  if (new Set(ids).size !== ids.length) fail("повторяются id услуг");
  const promoProblems = promoIssues(c);
  promoProblems.forEach((i) => console.error(`  ✗ ${i}`));
  if (promoProblems.length) process.exit(1);
  if (c.promos.length) ok(`акций ${c.promos.length}`);
  c.services.filter((s) => s.price.amount === 0).forEach((s) => warn(`«${s.name}»: цена 0 ₽`));
  if (c.legal) ok(`реквизиты для политики: ${c.legal.operator}`);
  else if (c.status === "ready") fail("status: ready требует legal (оператор, ИНН, почта) — без них нет политики конфиденциальности");
  else warn("нет legal — в политике конфиденциальности стоят заглушки (для образца допустимо)");
  if (c.status === "sample") warn("status: sample — студия показывается как образец (график/боксы не подтверждены)");
  ok(c.plan === "free" ? "тариф: бесплатный (до 30 онлайн-записей в месяц, подпись «Запись через Бокс»)" : "тариф: «Студия» (без ограничений)");
  if (issues.length) process.exit(1);
  console.log("Готово: настройки в порядке.");
  return c;
}

async function createNew(slug: string, name: string) {
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) fail("имя папки — латиница, цифры, дефис");
  const dir = join(TENANTS, slug);
  if (existsSync(dir)) fail(`tenants/${slug} уже существует`);
  const tpl = join(TENANTS, "_template");
  mkdirSync(join(dir, "photos"), { recursive: true });
  for (const f of readdirSync(tpl, { recursive: true, withFileTypes: true })) {
    if (!f.isFile()) continue;
    const rel = join(f.parentPath, f.name).slice(tpl.length + 1);
    if (rel === "studio.ts") continue;
    mkdirSync(join(dir, rel, ".."), { recursive: true });
    copyFileSync(join(tpl, rel), join(dir, rel));
  }
  const src = readFileSync(join(tpl, "studio.ts"), "utf8").replaceAll("__SLUG__", slug).replaceAll("__NAME__", name);
  writeFileSync(join(dir, "studio.ts"), src);
  console.log(`Создано tenants/${slug}/. Дальше:
  1) заполните tenants/${slug}/studio.ts (цены, адрес, телефон, цвета);
  2) замените logo.png и photos/hero.jpg на логотип и фото студии;
  3) pnpm studio:check ${slug}
  Адрес студии: /s/${slug}/`);
}

function admin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) fail("нужны SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в .env.local (файл не коммитится)");
  return createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function retry<T>(label: string, fn: () => Promise<T>, attempts = 4): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= attempts) throw e;
      warn(`${label}: ${(e as Error).message} — повтор ${i}/${attempts - 1}`);
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

function must<R extends { data: unknown; error: { message: string } | null }>(r: R, label: string): R["data"] {
  if (r.error) throw new Error(`${label}: ${r.error.message}`);
  return r.data;
}

/** карточки работ не шире ~360px — 1000px хватает и для плотных экранов */
const GALLERY_W = 1000;

const MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

async function publish(slug: string) {
  const c = await check(slug);
  const db = admin();
  console.log(`Публикация ${slug} в Supabase`);
  const existing = await retry("studio", async () => must(await db.from("studios").select("id, settings").eq("slug", slug).maybeSingle(), "studios"));
  let studioId = (existing as { id: string } | null)?.id;
  if (!studioId) {
    const created = await retry("insert studio", async () =>
      must(await db.from("studios").insert({ slug, status: c.status, plan: c.plan, published: false, timezone: c.timezone, settings: settingsFromConfig(c) }).select("id").single(), "insert"),
    );
    studioId = (created as { id: string }).id;
  }
  ok(`студия ${studioId}`);

  // картинки → Storage; пути в настройках заменяются на публичные URL.
  // Фото (главное и работ) уходят в WebP нужной ширины — из РФ до Storage медленно; логотипы и иконки как есть.
  const put = async (path: string, body: Buffer, contentType: string) => {
    await retry(`upload ${path}`, async () => must(await db.storage.from("studio-media").upload(`${studioId}/tenant/${path}`, body, { upsert: true, contentType }), "upload"));
    return db.storage.from("studio-media").getPublicUrl(`${studioId}/tenant/${path}`).data.publicUrl;
  };
  const webp = (p: string, width: number) =>
    sharp(join(TENANTS, slug, p)).rotate().resize({ width, height: width, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  const photos = new Set([c.brand.heroPhoto, ...c.gallery.map((g) => g.photo), ...c.promos.flatMap((p) => (p.photo ? [p.photo] : []))]);
  const urls = new Map<string, string>();
  let before = 0;
  let after = 0;
  for (const p of localFiles(c)) {
    const orig = readFileSync(join(TENANTS, slug, p));
    before += orig.length;
    if (!photos.has(p) || extname(p).toLowerCase() === ".svg") {
      urls.set(p, await put(p, orig, MIME[extname(p).toLowerCase()] ?? "application/octet-stream"));
      after += orig.length;
      continue;
    }
    const base = p.slice(0, -extname(p).length);
    const body = await webp(p, p === c.brand.heroPhoto ? HERO_W : GALLERY_W);
    urls.set(p, await put(`${base}.webp`, body, "image/webp"));
    after += body.length;
  }
  let heroSmall: string | undefined;
  if (urls.has(c.brand.heroPhoto)) {
    const body = await webp(c.brand.heroPhoto, HERO_SMALL_W);
    heroSmall = await put(`${c.brand.heroPhoto.slice(0, -extname(c.brand.heroPhoto).length)}-${HERO_SMALL_W}.webp`, body, "image/webp");
    after += body.length;
  }
  ok(`фото загружены (${urls.size}): ${Math.round(before / 1024)} → ${Math.round(after / 1024)} КБ`);
  const u = (p: string) => urls.get(p) ?? p;
  const withUrls: StudioConfig = {
    ...c,
    brand: {
      ...c.brand,
      logo: u(c.brand.logo),
      heroPhoto: u(c.brand.heroPhoto),
      heroPhotoSmall: heroSmall ?? c.brand.heroPhotoSmall,
      logoWide: c.brand.logoWide && u(c.brand.logoWide),
    },
    pwa: { ...c.pwa, icon: u(c.pwa.icon) },
    promos: c.promos.map((p) => ({ ...p, photo: p.photo && u(p.photo) })),
  };

  await retry("services", async () =>
    must(
      await db.from("services").upsert(
        c.services.map((s, i) => ({
          studio_id: studioId,
          key: s.id,
          name: s.name,
          category: s.category,
          description: s.description,
          price_amount: s.price.amount,
          price_to: s.price.to ?? null,
          price_from: s.price.from,
          duration_minutes: s.durationMinutes,
          multi_day: s.multiDay,
          bookable: s.bookable,
          active: s.active,
          sort: i,
        })),
        { onConflict: "studio_id,key" },
      ),
      "services",
    ),
  );
  await retry("boxes", async () =>
    must(await db.from("boxes").upsert(c.boxes.map((b, i) => ({ studio_id: studioId, key: b.id, name: b.name, active: b.active, sort: i })), { onConflict: "studio_id,key" }), "boxes"),
  );
  await retry("gallery", async () =>
    must(
      await db
        .from("gallery_items")
        .upsert(c.gallery.map((g, i) => ({ studio_id: studioId, key: g.id, photo_url: u(g.photo), caption: g.caption, alt: g.alt, sort: i })), { onConflict: "studio_id,key" }),
      "gallery",
    ),
  );
  // в базе услуги называются по uuid, в файле студии — по ключу: акции ссылаются на услуги по uuid
  const serviceRows = await retry("service ids", async () => must(await db.from("services").select("id, key").eq("studio_id", studioId), "services"));
  const keyToId = new Map((serviceRows as { id: string; key: string }[]).map((r) => [r.key, r.id]));
  withUrls.promos = withUrls.promos.map((p) => ({ ...p, serviceIds: p.serviceIds.map((x) => keyToId.get(x) ?? x) }));
  await retry("settings", async () =>
    must(await db.from("studios").update({ status: c.status, plan: c.plan, published: true, timezone: c.timezone, settings: settingsFromConfig(withUrls) }).eq("id", studioId), "studios"),
  );
  ok(`услуги ${c.services.length}, боксы ${c.boxes.length}, фото работ ${c.gallery.length}`);
  console.log(`Опубликовано: /s/${slug}/ (${c.status === "sample" ? "как образец" : "проверено"}).
  Внимание: повторная публикация перезаписывает услуги/боксы/фото из файла — правки владельца в кабинете для них будут заменены.`);
}

async function owner(slug: string, login: string) {
  if (!isOwnerLogin(login)) fail("логин: латиница, цифры, точка, дефис, от 2 символов");
  const email = ownerLoginToEmail(login);
  const db = admin();
  const studio = await retry("studio", async () => must(await db.from("studios").select("id").eq("slug", slug).maybeSingle(), "studios"));
  if (!studio) fail(`студия ${slug} не опубликована — сначала studio:publish`);
  const studioId = (studio as { id: string }).id;
  const password = randomBytes(12).toString("base64url");
  const list = await retry("users", async () => must(await db.auth.admin.listUsers({ perPage: 1000 }), "listUsers"));
  const members = (await retry("members", async () => must(await db.from("studio_members").select("user_id").eq("studio_id", studioId), "members"))) as {
    user_id: string;
  }[];
  // уже есть владелец этой студии (в том числе старый, с настоящей почтой) — переводим его на логин, доступ не теряется
  let user =
    list.users.find((x) => x.email?.toLowerCase() === email) ?? (members.length === 1 ? list.users.find((x) => x.id === members[0].user_id) : undefined);
  if (user) {
    await retry("update user", async () => must(await db.auth.admin.updateUserById(user!.id, { email, password, email_confirm: true }), "updateUser"));
  } else {
    const created = await retry("create user", async () => must(await db.auth.admin.createUser({ email, password, email_confirm: true }), "createUser"));
    user = created.user ?? undefined;
    if (!user) fail("не удалось создать пользователя");
  }
  await retry("member", async () =>
    must(await db.from("studio_members").upsert({ studio_id: studioId, user_id: user!.id, role: "owner" }, { onConflict: "studio_id,user_id" }), "studio_members"),
  );
  mkdirSync(join(ROOT, ".secrets"), { recursive: true });
  const file = join(ROOT, ".secrets", `owner-${slug}.txt`);
  writeFileSync(file, `Кабинет: /s/${slug}/kabinet\nЛогин: ${login}\nПароль: ${password}\n`);
  ok(`владелец «${login}» привязан к ${slug}; пароль записан в .secrets/owner-${slug}.txt (файл не коммитится)`);
}

async function verifyUrl(url: string) {
  const base = url.replace(/\/?$/, "/");
  const origin = new URL(base).origin;
  console.log(`Проверка ${base}`);
  const page = await fetch(base);
  if (!page.ok) fail(`страница: HTTP ${page.status}`);
  const html = await page.text();
  ok("страница открывается");
  const manifestHref = html.match(/<link rel="manifest" href="([^"]+)"/)?.[1];
  if (!manifestHref) fail("нет ссылки на манифест");
  const manifest = (await (await fetch(new URL(manifestHref!, origin))).json()) as { name: string; start_url: string; icons: { src: string }[] };
  ok(`манифест: ${manifest.name}, start_url ${manifest.start_url}`);
  for (const i of manifest.icons) {
    const r = await fetch(new URL(i.src, origin));
    if (!r.ok) fail(`иконка ${i.src}: HTTP ${r.status}`);
  }
  ok(`иконки (${manifest.icons.length})`);
  const sw = await fetch(new URL("/sw.js", origin));
  if (!sw.ok) fail("нет /sw.js");
  ok("service worker");
  const slug = new URL(base).pathname.match(/\/s\/([a-z0-9-]+)/)?.[1];
  const sbUrl = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const anon = process.env.VITE_SUPABASE_ANON_KEY;
  if (slug && sbUrl && anon) {
    const db = createClient(sbUrl, anon);
    const svc = must(await db.from("services").select("id, studio_id, studios!inner(slug)").eq("studios.slug", slug).eq("bookable", true).limit(1), "services") as { id: string }[];
    if (!svc.length) fail("в базе нет услуг студии");
    const r = await db.functions.invoke("slots", { body: { studioSlug: slug, serviceId: svc[0].id, mode: "nearest" } });
    if (r.error) fail(`функция slots: ${r.error.message}`);
    ok(`расчёт окон отвечает (${(r.data as { slots: unknown[] }).slots.length} ближайших окон)`);
  } else warn("VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY не заданы — серверные функции не проверены");
  console.log("Ссылка готова.");
}

const BACKUP_TABLES = ["studios", "studio_members", "boxes", "services", "gallery_items", "bookings", "payments"] as const;
const BACKUP_KEEP = 30;

async function backup() {
  const db = admin();
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const root = join(ROOT, ".secrets", "backups");
  const dir = join(root, stamp);
  mkdirSync(dir, { recursive: true });
  console.log(`Резервная копия → .secrets/backups/${stamp}/`);
  for (const table of BACKUP_TABLES) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const page = (await retry(table, async () => must(await db.from(table).select("*").range(from, from + 999), table))) as unknown[];
      rows.push(...page);
      if (page.length < 1000) break;
    }
    writeFileSync(join(dir, `${table}.json`), JSON.stringify(rows, null, 1));
    ok(`${table}: ${rows.length}`);
  }
  // старые копии — прочь, чтобы данные клиентов не копились дольше нужного
  const old = readdirSync(root).filter((d) => /^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}$/.test(d)).sort().slice(0, -BACKUP_KEEP);
  for (const d of old) rmSync(join(root, d), { recursive: true, force: true });
  if (old.length) ok(`удалены старые копии: ${old.length}`);
  console.log("Готово. Фото студий не копируются — они восстанавливаются из tenants/ командой studio:publish.");
}

const [cmd, a, b] = process.argv.slice(2);
switch (cmd) {
  case "new":
    if (!a || !b) fail('pnpm studio:new <имя> "<Название>"');
    await createNew(a, b);
    break;
  case "check":
    if (!a) fail("pnpm studio:check <имя>");
    await check(a);
    break;
  case "publish":
    if (!a) fail("pnpm studio:publish <имя>");
    await publish(a);
    break;
  case "owner":
    if (!a) fail("pnpm studio:owner <имя> [логин]");
    await owner(a, (b ?? a).toLowerCase());
    break;
  case "backup":
    await backup();
    break;
  case "verify-url":
    if (!a) fail("pnpm studio:verify-url <https://…/s/<имя>/>");
    await verifyUrl(a);
    break;
  default:
    console.log(readFileSync(import.meta.filename, "utf8").split("*/")[0]);
}
