import { createContext, lazy, Suspense, useContext, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { CalendarCheck, House, ListBullets } from "@phosphor-icons/react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { useSlug, useStudio } from "../data/hooks.ts";
import type { Studio } from "../data/index.ts";
import { applyDocumentBrand, brandStyle } from "../lib/brand.ts";

// помощник открывается по кнопке — его код подгружается при первом нажатии
const AssistantSheet = lazy(() => import("./Assistant.tsx").then((m) => ({ default: m.AssistantSheet })));

interface StudioCtx {
  studio: Studio;
  base: string;
  openAssistant: (question?: string) => void;
}

const Ctx = createContext<StudioCtx | null>(null);

export function useStudioCtx(): StudioCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStudioCtx вне StudioLayout");
  return v;
}

export function StudioLayout() {
  const slug = useSlug();
  const { data: studio, error, isLoading } = useStudio(slug);
  const [assistant, setAssistant] = useState<{ open: boolean; question?: string }>({ open: false });
  const location = useLocation();
  const base = `/s/${slug}`;

  useEffect(() => {
    if (studio) applyDocumentBrand(studio.brand, `${studio.name} — онлайн-запись`);
  }, [studio]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  if (isLoading) {
    return (
      <div className="catalog">
        <div className="container">
          <div className="skeleton" style={{ height: 320 }} />
        </div>
      </div>
    );
  }
  if (error || !studio) {
    return (
      <div className="catalog">
        <div className="container" style={{ display: "grid", gap: 16 }}>
          <h1 style={{ fontSize: 32 }}>Студия не найдена</h1>
          <p>Проверьте ссылку или попробуйте позже.</p>
        </div>
      </div>
    );
  }

  const isOwner = location.pathname.startsWith(`${base}/kabinet`);

  return (
    <Theme theme={neutralTheme} mode={studio.brand.scheme}>
      <Ctx.Provider value={{ studio, base, openAssistant: (question) => setAssistant({ open: true, question }) }}>
        <div className="studio-root" data-style={studio.brand.style} style={brandStyle(studio.brand)}>
          {studio.status === "sample" && (
            <div className="sample-banner" role="note">
              <details className="container">
                <summary>
                  <strong>Образец сайта</strong> · цены и график ориентировочные <span className="sample-more">подробнее</span>
                </summary>
                <p>{studio.sampleNote ?? "Данные записи типовые и ещё не подтверждены студией."}</p>
              </details>
            </div>
          )}
          <header className="topbar">
            <div className="container topbar-inner">
              <NavLink to={base} end className="topbar-logo" aria-label={`${studio.name} — главная`}>
                <img src={studio.brand.logo} alt="" width={36} height={36} />
                <span>{studio.name}</span>
              </NavLink>
              <nav className="topbar-links" aria-label="Разделы">
                <NavLink to={base} end>
                  Главная
                </NavLink>
                <NavLink to={`${base}/uslugi`}>Услуги</NavLink>
                <NavLink to={`${base}/moya-zapis`}>Моя запись</NavLink>
              </nav>
              {!isOwner && (
                <NavLink to={`${base}/zapis`} className="btn btn-primary btn-sm topbar-cta">
                  Записаться
                </NavLink>
              )}
            </div>
          </header>
          <main>
            <Outlet />
          </main>
          {!isOwner && (
            <nav className="bottom-nav glass" aria-label="Навигация">
              <NavLink to={base} end>
                <House size={22} weight="bold" aria-hidden />
                Главная
              </NavLink>
              <NavLink to={`${base}/uslugi`}>
                <ListBullets size={22} weight="bold" aria-hidden />
                Услуги
              </NavLink>
              <NavLink to={`${base}/moya-zapis`}>
                <CalendarCheck size={22} weight="bold" aria-hidden />
                Моя запись
              </NavLink>
            </nav>
          )}
          {assistant.open && (
            <Suspense fallback={null}>
              <AssistantSheet mode="client" initialQuestion={assistant.question} onClose={() => setAssistant({ open: false })} />
            </Suspense>
          )}
        </div>
      </Ctx.Provider>
    </Theme>
  );
}
