/**
 * Плавные переходы между экранами «как в приложении» (View Transitions API).
 * Проп viewTransition у Link/navigate в react-router 7 работает только с data-router (он тяжелее на ~15 КБ gzip),
 * а у нас BrowserRouter — поэтому обёртка своя: document.startViewTransition + flushSync,
 * а BrowserRouter обновляет адрес синхронно (useTransitions={false}, main.tsx).
 * Нет поддержки, вкладка скрыта или «уменьшить движение» — обычное мгновенное обновление, без ошибок.
 * Имена общих элементов (фото, заголовок, панели) включаются только на время перехода: html[data-vt], см. app.css.
 */
import type { MouseEvent } from "react";
import { flushSync } from "react-dom";

type VT = { finished: Promise<void>; ready: Promise<void> };
type VTDoc = Document & { startViewTransition?: (update: () => void) => VT };

/** Элементы, которые «перелетают»; вне экрана не участвуют — полёт из-за края выглядит рывком. */
const SHARED = ".hero-photo,.ed-hero-photo img,.promo-hero,.hero h1,.ed-hero h1,.page-head h1,.promo-page-title";

const canAnimate = () =>
  "startViewTransition" in document && document.visibilityState === "visible" && !matchMedia("(prefers-reduced-motion: reduce)").matches;

export function viewTransition(update: () => void, from?: Element | null): void {
  if (!canAnimate()) return update();
  const root = document.documentElement;
  const touched: HTMLElement[] = [];
  const name = (el: HTMLElement, n: string) => {
    el.style.viewTransitionName = n;
    touched.push(el);
  };
  for (const el of document.querySelectorAll<HTMLElement>(SHARED)) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) name(el, "none");
  }
  // карточка акции с фото: летит её фото, а не главное
  const card = from?.querySelector<HTMLElement>(".promo-photo");
  if (card) {
    document.querySelectorAll<HTMLElement>(".hero-photo,.ed-hero-photo img").forEach((el) => name(el, "none"));
    name(card, "vt-photo");
  }
  root.dataset.vt = "";
  const done = () => {
    delete root.dataset.vt;
    for (const el of touched) el.style.viewTransitionName = "";
  };
  try {
    const t = (document as VTDoc).startViewTransition!(() => flushSync(update));
    // переход может быть пропущен браузером (вкладка скрыта, повторное нажатие) — это не ошибка
    t.ready.catch(() => {});
    t.finished.finally(done);
  } catch {
    done();
    update();
  }
}

/** Один перехватчик нажатий по внутренним ссылкам студии вместо правки каждой Link (onClickCapture в StudioLayout). */
export function linkTransition(e: MouseEvent, base: string, go: (to: string) => void): void {
  const a = (e.target as Element).closest("a");
  if (!a || !canAnimate() || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download") || a.origin !== location.origin) return;
  const to = a.pathname + a.search;
  if (!a.pathname.startsWith(base) || to === location.pathname + location.search) return;
  e.preventDefault();
  viewTransition(() => go(to), a);
}
