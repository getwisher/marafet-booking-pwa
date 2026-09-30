/**
 * Фирменный стиль студии → CSS-переменные. Переменные Astryx (--color-*, --font-*, --radius-*)
 * переопределяются теми же токенами, поэтому компоненты Astryx тоже в цветах студии.
 */
import type { CSSProperties } from "react";
import { safeFontsHref, type Brand } from "@core/studioSchema.ts";

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function brandStyle(brand: Brand): CSSProperties {
  const c = brand.colors;
  const heading = `"${brand.fonts.heading}", "Arial Narrow", system-ui, sans-serif`;
  const body = `"${brand.fonts.body}", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const vars: Record<string, string> = {
    "--bg": c.bg,
    "--surface": c.surface,
    "--surface-raised": c.surfaceRaised,
    "--border": c.border,
    "--text": c.text,
    "--text-muted": c.textMuted,
    "--primary": c.primary,
    "--primary-hover": c.primaryHover,
    "--on-primary": c.onPrimary,
    "--accent": c.accent,
    "--accent-soft": rgba(c.accent, 0.14),
    "--primary-soft": rgba(c.primary, 0.18),
    "--glass-tint": brand.glassTint,
    "--radius": `${brand.radius}px`,
    "--radius-lg": `${Math.min(brand.radius * 2, 24)}px`,
    "--font-heading": heading,
    "--font-body": body,
    // Astryx
    "--color-background-body": c.bg,
    "--color-background-surface": c.surface,
    "--color-background-card": c.surface,
    "--color-background-popover": c.surfaceRaised,
    "--color-background-muted": c.surfaceRaised,
    "--color-text-primary": c.text,
    "--color-text-secondary": c.textMuted,
    "--color-icon-primary": c.text,
    "--color-icon-secondary": c.textMuted,
    "--color-border": c.border,
    "--color-border-emphasized": c.textMuted,
    "--color-accent": c.primary,
    "--color-on-accent": c.onPrimary,
    "--color-text-accent": c.accent,
    "--font-family-body": body,
    "--font-family-heading": heading,
    "--radius-element": `${brand.radius}px`,
    "--radius-inner": `${Math.max(brand.radius - 2, 0)}px`,
    "--radius-container": `${Math.min(brand.radius * 2, 24)}px`,
    colorScheme: brand.scheme,
  };
  return vars as CSSProperties;
}

/** Подключает шрифты студии и цвет системной панели телефона. */
export function applyDocumentBrand(brand: Brand, title: string) {
  document.documentElement.style.background = brand.colors.bg;
  document.documentElement.style.colorScheme = brand.scheme;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = brand.colors.bg;
  const href = safeFontsHref(brand.fonts.href);
  if (href && !document.querySelector(`link[data-brand-fonts="${CSS.escape(href)}"]`)) {
    const pre = document.createElement("link");
    pre.rel = "preconnect";
    pre.href = "https://fonts.gstatic.com";
    pre.crossOrigin = "";
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.brandFonts = href;
    document.head.append(pre, link);
  }
  document.title = title;
}
