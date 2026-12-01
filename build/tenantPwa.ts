/**
 * Vite-плагин: у каждой студии свой адрес /s/<имя>/, свой манифест установки, иконки и заголовок.
 * - dev: отдаёт /s/<имя>/manifest.webmanifest и иконки на лету, подставляет теги в index.html;
 * - build: пишет dist/s/<имя>/{index.html,manifest.webmanifest,icon-*.png}.
 * Данные берутся из tenants/<имя>/studio.ts — код приложения при добавлении студии не меняется.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import type { Plugin } from "vite";
import { studioSchema, type StudioConfig } from "../supabase/functions/_shared/core/studioSchema.ts";

const ROOT = process.cwd();
const TENANTS = join(ROOT, "tenants");
const ICON_SIZES = [180, 192, 512] as const;
const PLACEHOLDER = "<!--tenant-head-->";

export async function loadTenants(): Promise<StudioConfig[]> {
  const out: StudioConfig[] = [];
  for (const dir of readdirSync(TENANTS, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith("_")) continue;
    const file = join(TENANTS, dir.name, "studio.ts");
    if (!existsSync(file)) continue;
    const mod = (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)) as { default: unknown };
    const parsed = studioSchema.safeParse(mod.default);
    if (!parsed.success) {
      throw new Error(`tenants/${dir.name}/studio.ts: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    }
    if (parsed.data.slug !== dir.name) throw new Error(`tenants/${dir.name}: slug "${parsed.data.slug}" должен совпадать с именем папки`);
    out.push(parsed.data);
  }
  return out;
}

export function manifestFor(s: StudioConfig) {
  const base = `/s/${s.slug}/`;
  return {
    id: base,
    name: s.name,
    short_name: s.pwa.shortName,
    description: s.tagline,
    lang: "ru",
    dir: "ltr",
    start_url: base,
    scope: base,
    display: "standalone",
    orientation: "portrait",
    background_color: s.brand.colors.bg,
    theme_color: s.brand.colors.bg,
    icons: [
      { src: `${base}icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${base}icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${base}icon-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

export function headFor(s: StudioConfig): string {
  const base = `/s/${s.slug}/`;
  const c = s.brand.colors; // формат #RRGGBB проверен схемой — безопасно вставлять в <style>
  return [
    `<title>${escapeHtml(s.name)} — онлайн-запись</title>`,
    `<meta name="description" content="${escapeHtml(s.tagline)}. ${escapeHtml(s.city)}, ${escapeHtml(s.address)}.">`,
    `<link rel="manifest" href="${base}manifest.webmanifest">`,
    `<meta name="theme-color" content="${s.brand.colors.bg}">`,
    `<link rel="icon" type="image/png" href="${base}icon-192.png">`,
    `<link rel="apple-touch-icon" href="${base}icon-180.png">`,
    `<meta name="apple-mobile-web-app-capable" content="yes">`,
    `<meta name="mobile-web-app-capable" content="yes">`,
    `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`,
    `<meta name="apple-mobile-web-app-title" content="${escapeHtml(s.pwa.shortName)}">`,
    // цвета и вид студии до загрузки скрипта: фон без вспышки и каркас-скелетон в цветах студии (StudioLayout)
    `<meta name="studio-style" content="${s.brand.style}">`,
    `<style>:root{--bg:${c.bg};--surface:${c.surface};--surface-raised:${c.surfaceRaised};--border:${c.border};--text:${c.text};--radius:${s.brand.radius}px;color-scheme:${s.brand.scheme}}</style>`,
    // образец собран на фото и логотипе студии до договора — поисковикам его не показываем
    ...(s.status === "sample" ? [`<meta name="robots" content="noindex, nofollow">`] : []),
  ].join("\n    ");
}

export async function iconFor(s: StudioConfig, size: number): Promise<Buffer> {
  const src = join(TENANTS, s.slug, s.pwa.icon);
  return sharp(src).resize(size, size, { fit: "contain", background: s.brand.colors.bg }).png().toBuffer();
}

// каталог всех студий — служебная страница, в поиск не нужна
const DEFAULT_HEAD = `<title>Онлайн-запись в детейлинг-студии</title>
    <meta name="theme-color" content="#111214">
    <meta name="robots" content="noindex, nofollow">`;

export function tenantPwa(): Plugin {
  let tenants: StudioConfig[] = [];
  let outDir = "dist";
  return {
    name: "tenant-pwa",
    async configResolved(cfg) {
      outDir = resolve(cfg.root, cfg.build.outDir);
      tenants = await loadTenants();
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const m = req.url?.match(/^\/s\/([a-z0-9-]+)\/(manifest\.webmanifest|icon-(\d+)\.png)(\?.*)?$/);
        if (!m) return next();
        tenants = await loadTenants();
        const t = tenants.find((x) => x.slug === m[1]);
        if (!t) return next();
        if (m[2] === "manifest.webmanifest") {
          res.setHeader("Content-Type", "application/manifest+json");
          res.end(JSON.stringify(manifestFor(t), null, 2));
          return;
        }
        res.setHeader("Content-Type", "image/png");
        res.end(await iconFor(t, Number(m[3])));
      });
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        // В dev подставляем теги студии по адресу; в сборке — оставляем метку для writeBundle.
        if (ctx.server) {
          const slug = ctx.originalUrl?.match(/^\/s\/([a-z0-9-]+)/)?.[1];
          const t = tenants.find((x) => x.slug === slug);
          return html.replace(PLACEHOLDER, t ? headFor(t) : DEFAULT_HEAD);
        }
        return html;
      },
    },
    async writeBundle() {
      const indexPath = join(outDir, "index.html");
      const html = readFileSync(indexPath, "utf8");
      writeFileSync(indexPath, html.replace(PLACEHOLDER, DEFAULT_HEAD));
      for (const t of tenants) {
        const dir = join(outDir, "s", t.slug);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, "index.html"), html.replace(PLACEHOLDER, headFor(t)));
        writeFileSync(join(dir, "manifest.webmanifest"), JSON.stringify(manifestFor(t), null, 2));
        for (const size of ICON_SIZES) writeFileSync(join(dir, `icon-${size}.png`), await iconFor(t, size));
      }
    },
  };
}
