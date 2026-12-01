import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ChatCircleText, MapPin, Phone } from "@phosphor-icons/react";
import { safeHref } from "@core/studioSchema.ts";
import type { Studio } from "../data/index.ts";

/** Плавное появление при прокрутке; при «уменьшить движение» — сразу видно (см. CSS). */
export function Reveal({ children, className = "", as: Tag = "div", style }: { children: ReactNode; className?: string; as?: "div" | "section"; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={style}>
      {children}
    </Tag>
  );
}

export function ContactButtons({ studio, route: showRoute = false, size = "" }: { studio: Studio; route?: boolean; size?: "" | "btn-sm" }) {
  const c = studio.contacts;
  const vk = safeHref(c.vkMessage ?? c.vk);
  const route = safeHref(c.mapUrl);
  return (
    <div className="btn-row">
      <a className={`btn btn-secondary ${size}`} href={`tel:${c.phoneE164}`}>
        <Phone size={20} weight="bold" aria-hidden /> Позвонить
      </a>
      {vk && (
        <a className={`btn btn-secondary ${size}`} href={vk} target="_blank" rel="noreferrer">
          <ChatCircleText size={20} weight="bold" aria-hidden /> Написать в VK
        </a>
      )}
      {showRoute && route && (
        <a className={`btn btn-secondary ${size}`} href={route} target="_blank" rel="noreferrer">
          <MapPin size={20} weight="bold" aria-hidden /> Маршрут
        </a>
      )}
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  children,
  hint,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="small muted">{hint}</span>}
      {error && (
        <span className="err" id={`${id}-err`} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

/** n одинаковых заглушек-скелетонов (размеры — в app.css: .sk-day, .sk-slot, …) */
export function Skeletons({ n, className }: { n: number; className: string }) {
  return Array.from({ length: n }, (_, i) => <span key={i} className={`skeleton ${className}`} />);
}

export function StatusPill({ status, label }: { status: string; label: string }) {
  return <span className={`status-pill status-${status}`}>{label}</span>;
}
