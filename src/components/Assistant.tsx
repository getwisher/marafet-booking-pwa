import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { PaperPlaneRight, X } from "@phosphor-icons/react";
import type { AssistantAction, AssistantReply, ChatMessage } from "@core/assistant.ts";
import { safeHref } from "@core/studioSchema.ts";
import { api } from "../data/index.ts";
import { useStudioCtx } from "./StudioLayout.tsx";

interface Entry {
  role: "user" | "assistant";
  text: string;
  reply?: AssistantReply;
}

const ownerExamples = (beauty: boolean) => ["Что у меня завтра?", beauty ? "Сколько клиентов было на неделе?" : "Сколько машин было на неделе?", "Сколько денег получено?"];

const FALLBACK_NOTE: Record<NonNullable<AssistantReply["fallbackReason"]>, string> = {
  "no-key": "упрощённый режим",
  "rate-limit": "упрощённый режим: много вопросов подряд",
  budget: "упрощённый режим: дневной лимит",
  error: "упрощённый режим: модель недоступна",
};

export function AssistantChat({ mode, initialQuestion }: { mode: "client" | "owner"; initialQuestion?: string }) {
  const { studio, base } = useStudioCtx();
  const navigate = useNavigate();
  const [log, setLog] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  const examples = mode === "client" ? studio.assistant.clientExamples : ownerExamples(studio.niche === "beauty");

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const next: Entry[] = [...log, { role: "user", text: q }];
    setLog(next);
    setInput("");
    setBusy(true);
    const messages: ChatMessage[] = next.slice(-10).map((e) => ({ role: e.role, content: e.text }));
    try {
      const reply = mode === "client" ? await api.askAssistant(studio.slug, messages) : await api.askOwnerAssistant(studio.slug, messages);
      setLog((l) => [...l, { role: "assistant", text: reply.text, reply }]);
    } catch {
      setLog((l) => [
        ...l,
        {
          role: "assistant",
          text: "Не получилось ответить — нет связи. Позвоните или напишите в VK.",
          reply: {
            text: "",
            mode: "fallback",
            suggestions: [],
            actions: [{ kind: "call", label: "Позвонить", href: `tel:${studio.contacts.phoneE164}` }],
          },
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialQuestion && !asked.current) {
      asked.current = true;
      void ask(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [log, busy]);

  function onAction(a: AssistantAction) {
    if (a.kind === "book") {
      const p = new URLSearchParams();
      if (a.serviceId) p.set("service", a.serviceId);
      if (a.start) p.set("start", a.start);
      if (a.promoId) p.set("promo", a.promoId);
      navigate(`${base}/zapis?${p.toString()}`);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(input);
  }

  return (
    <>
      <div className="assistant-log" ref={logRef} aria-live="polite">
        {log.length === 0 && (
          <div className="msg msg-bot">
            {mode === "client"
              ? `Здравствуйте! Я помощник ${studio.name}. Подскажу цены, свободное время и как нас найти.`
              : `Спросите про записи, ${studio.niche === "beauty" ? "клиентов" : "машины"} и деньги — отвечу по данным вашей студии.`}
          </div>
        )}
        {log.map((e, i) => (
          <div key={i} className={`msg ${e.role === "user" ? "msg-user" : "msg-bot"}`}>
            {e.text}
            {e.reply && (e.reply.actions.length > 0 || e.reply.suggestions.length > 0) && (
              <div className="msg-actions">
                {e.reply.actions.map((a, j) =>
                  a.kind === "book" ? (
                    <button key={j} className="btn btn-primary btn-sm" onClick={() => onAction(a)}>
                      {a.label}
                    </button>
                  ) : (
                    <a key={j} className="btn btn-secondary btn-sm" href={safeHref(a.href)} target={a.kind === "call" ? undefined : "_blank"} rel="noreferrer">
                      {a.label}
                    </a>
                  ),
                )}
                {e.reply.suggestions.map((s) => (
                  <button key={s} className="chip" onClick={() => void ask(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {e.reply?.mode === "fallback" && e.reply.fallbackReason && (
              <div style={{ marginTop: 8 }}>
                <span className="mode-badge">{FALLBACK_NOTE[e.reply.fallbackReason]}</span>
              </div>
            )}
          </div>
        ))}
        {busy && <div className="msg msg-bot muted">Смотрю данные…</div>}
      </div>
      <div className="chip-row" style={{ padding: "0 12px 8px" }}>
        {examples.map((q) => (
          <button key={q} className="chip" onClick={() => void ask(q)} disabled={busy}>
            {q}
          </button>
        ))}
      </div>
      <form className="assistant-form" onSubmit={submit}>
        <label className="sr-only" htmlFor={`ask-${mode}`}>
          Вопрос помощнику
        </label>
        <input
          id={`ask-${mode}`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Напишите вопрос"
          maxLength={500}
          autoComplete="off"
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !input.trim()} aria-label="Отправить">
          <PaperPlaneRight size={20} weight="bold" aria-hidden />
        </button>
      </form>
      {mode === "client" && (
        <p className="small muted" style={{ margin: 0, padding: "0 12px 10px" }}>
          {studio.niche === "beauty" ? "Не пишите сюда телефон — для записи есть форма." : "Не пишите сюда телефон и номер машины — для записи есть форма."}
        </p>
      )}
    </>
  );
}

export function AssistantSheet({ mode, initialQuestion, onClose }: { mode: "client" | "owner"; initialQuestion?: string; onClose: () => void }) {
  const { studio } = useStudioCtx();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="assistant-sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="assistant-panel" role="dialog" aria-modal="true" aria-label="Помощник студии">
        <div className="assistant-header">
          <img src={studio.brand.logo} alt="" width={32} height={32} style={{ borderRadius: "var(--radius)" }} />
          <div style={{ flex: 1 }}>
            <strong>Помощник</strong>
            <div className="small muted">Отвечает по услугам и графику {studio.shortName}</div>
          </div>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Закрыть">
            <X size={22} aria-hidden />
          </button>
        </div>
        <AssistantChat mode={mode} initialQuestion={initialQuestion} />
      </div>
    </div>
  );
}
