/**
 * Студии из папки tenants/: файл настроек и картинки собираются в приложение автоматически.
 * Добавление студии не требует правок кода — только папка tenants/<имя>/.
 */
import { studioSchema, type StudioConfig, type StudioConfigInput } from "@core/studioSchema.ts";

const configs = import.meta.glob<{ default: StudioConfigInput }>("/tenants/*/studio.ts", { eager: true });
const assets = import.meta.glob<string>("/tenants/*/**/*.{png,jpg,jpeg,webp,svg}", {
  eager: true,
  query: "?url",
  import: "default",
});

function slugFromPath(path: string): string {
  return path.split("/")[2];
}

export function tenantSlugs(): string[] {
  return Object.keys(configs).map(slugFromPath).filter((s) => !s.startsWith("_"));
}

export function resolveAsset(slug: string, path: string): string {
  if (/^(https?:|data:|blob:|\/)/.test(path)) return path;
  const url = assets[`/tenants/${slug}/${path}`];
  if (!url) throw new Error(`tenants/${slug}: нет файла ${path}`);
  return url;
}

/** Настройки студии из файла, с проверкой и готовыми URL картинок. */
export function loadTenant(slug: string): StudioConfig | null {
  const mod = configs[`/tenants/${slug}/studio.ts`];
  if (!mod) return null;
  const c = studioSchema.parse(mod.default);
  const r = (p: string) => resolveAsset(slug, p);
  return {
    ...c,
    brand: { ...c.brand, logo: r(c.brand.logo), logoWide: c.brand.logoWide && r(c.brand.logoWide), heroPhoto: r(c.brand.heroPhoto), heroPhotoSmall: c.brand.heroPhotoSmall && r(c.brand.heroPhotoSmall) },
    gallery: c.gallery.map((g) => ({ ...g, photo: r(g.photo) })),
    promos: c.promos.map((p) => ({ ...p, photo: p.photo && r(p.photo) })),
    pwa: { ...c.pwa, icon: r(c.pwa.icon) },
  };
}
