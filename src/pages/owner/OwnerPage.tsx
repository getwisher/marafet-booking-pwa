import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useOwnerSession } from "../../data/hooks.ts";
import { api, DATA_MODE } from "../../data/index.ts";
import { AssistantChat } from "../../components/Assistant.tsx";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { BookingsTab } from "./BookingsTab.tsx";
import { GalleryTab } from "./GalleryTab.tsx";
import { ManualBookingTab } from "./ManualBookingTab.tsx";
import { PromosTab } from "./PromosTab.tsx";
import { ShareTab } from "./ShareTab.tsx";
import { ServicesTab } from "./ServicesTab.tsx";
import { PlanCard } from "./PlanCard.tsx";
import { PushCard } from "./PushCard.tsx";
import { StudioTab } from "./StudioTab.tsx";

const TABS = [
  ["bookings", "Записи"],
  ["new", "Новая запись"],
  ["services", "Услуги"],
  ["promos", "Акции"],
  ["share", "Поделиться"],
  ["gallery", "Фото работ"],
  ["studio", "Студия"],
  ["assistant", "Помощник"],
] as const;
type Tab = (typeof TABS)[number][0];

export function OwnerPage() {
  const { studio } = useStudioCtx();
  const session = useOwnerSession(studio.slug);
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("bookings");

  if (session.isLoading) return <div className="container section"><div className="skeleton" style={{ height: 200 }} /></div>;
  if (!session.data) return <Login />;

  return (
    <div className="container" style={{ paddingTop: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <p className="kicker">Кабинет владельца</p>
          <h1 style={{ fontSize: "clamp(26px, 5vw, 40px)" }}>{studio.name}</h1>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={async () => {
            await api.signOut();
            await qc.invalidateQueries({ queryKey: ["owner-session", studio.slug] });
          }}
        >
          Выйти ({session.data.login})
        </button>
      </div>
      <PlanCard />
      <PushCard />
      <OwnerTabs tab={tab} onChange={setTab} />
      <div role="tabpanel" style={{ paddingBottom: 40 }}>
        {tab === "bookings" && <BookingsTab />}
        {tab === "new" && <ManualBookingTab onDone={() => setTab("bookings")} />}
        {tab === "services" && <ServicesTab />}
        {tab === "promos" && <PromosTab />}
        {tab === "share" && <ShareTab />}
        {tab === "gallery" && <GalleryTab />}
        {tab === "studio" && <StudioTab />}
        {tab === "assistant" && (
          <div className="card" style={{ padding: 0, display: "flex", flexDirection: "column", height: "min(70svh, 640px)" }}>
            <AssistantChat mode="owner" />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Вкладки кабинета. На телефоне все 8 не помещаются: лента листается, края гаснут градиентом
 * (видно, что есть ещё), выбранная вкладка сама прокручивается в центр.
 */
function OwnerTabs({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > 4;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>('[aria-selected="true"]');
    if (active && el.scrollWidth > el.clientWidth) {
      const left = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
    }
    measure();
  }, [tab, measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <div className="owner-tabs-wrap" data-fade-start={edges.start || undefined} data-fade-end={edges.end || undefined}>
      <div className="owner-tabs" role="tablist" ref={ref} onScroll={measure}>
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => onChange(id)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Login() {
  const { studio } = useStudioCtx();
  const qc = useQueryClient();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.signIn(studio.slug, login, password);
      await qc.invalidateQueries({ queryKey: ["owner-session", studio.slug] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось войти");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container section" style={{ maxWidth: 460 }}>
      <form className="card astryx-touch field-lg" onSubmit={submit} style={{ display: "grid", gap: 16 }}>
        <p className="kicker">Кабинет владельца</p>
        <h1 style={{ fontSize: 30 }}>Вход</h1>
        <TextInput label="Логин" value={login} onChange={setLogin} autoComplete="username" isRequired />
        <TextInput label="Пароль" type="password" value={password} onChange={setPassword} autoComplete="current-password" isRequired />
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        <Button label={busy ? "Входим…" : "Войти"} type="submit" variant="primary" isLoading={busy} className="btn-astryx-lg" />
        {DATA_MODE === "memory" && <p className="small muted">Тестовый режим: вход владельца-образца из файла .env.development.</p>}
      </form>
    </div>
  );
}
