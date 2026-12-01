import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarPlus, CheckCircle, Star } from "@phosphor-icons/react";
import { STATUS_LABEL, type BookingPublic } from "@core/booking.ts";
import { hasFeature } from "@core/plan.ts";
import { localDate } from "@core/slots.ts";
import { api } from "../data/index.ts";
import { useStudioCtx } from "../components/StudioLayout.tsx";
import { ContactButtons, StatusPill } from "../components/ui.tsx";
import { downloadIcs, googleCalendarUrl, type CalendarEvent } from "../lib/calendar.ts";
import { fmtDateLong, fmtTime } from "../lib/format.ts";
import { forgetBooking, listMyBookings } from "../lib/myBookings.ts";
import { reviewTargets } from "../lib/review.ts";

export function MyBookingPage() {
  const { studio, base } = useStudioCtx();
  const [params] = useSearchParams();
  const highlight = params.get("id");
  const isNew = params.get("new") === "1";
  const refs = listMyBookings(studio.slug);
  const results = useQueries({
    queries: refs.map((r) => ({
      queryKey: ["my-booking", studio.slug, r.id],
      queryFn: () => api.getMyBooking(studio.slug, r.id, r.token),
      retry: 0,
    })),
  });
  const loaded = results.map((r, i) => ({ ref: refs[i], q: r }));
  const now = Date.now();
  // выполненная запись две недели остаётся на виду: на ней блок «Как прошёл визит?»
  const recent = (b: BookingPublic) => new Date(b.finish).getTime() > now - 864e5 || (b.status === "done" && new Date(b.finish).getTime() > now - 14 * 864e5);
  const upcoming = loaded.filter((x) => x.q.data && recent(x.q.data));
  const past = loaded.filter((x) => x.q.data && !recent(x.q.data));

  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <div className="page-head">
        <h1 style={{ fontSize: "clamp(32px, 7vw, 56px)" }}>Моя запись</h1>
      </div>
      {isNew && (
        <div className="alert alert-ok" role="status" style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16 }}>
          <CheckCircle size={24} weight="fill" color="var(--accent)" aria-hidden />
          <span>
            <strong>Вы записаны.</strong> Ждём вас в {studio.shortName}.
          </span>
        </div>
      )}
      {refs.length === 0 && (
        <div className="card" style={{ display: "grid", gap: 14 }}>
          <p>На этом устройстве пока нет записей.</p>
          <Link to={`${base}/zapis`} className="btn btn-primary">
            Записаться
          </Link>
        </div>
      )}
      {loaded
        .filter((x) => x.q.isLoading)
        .map(({ ref }) => (
          <BookingSkeleton key={ref.id} />
        ))}
      {upcoming.map(({ ref, q }) => (
        <BookingCard key={ref.id} booking={q.data!} highlight={ref.id === highlight} offerReminder={isNew && ref.id === highlight} />
      ))}
      {past.length > 0 && (
        <details style={{ marginTop: 24 }}>
          <summary style={{ cursor: "pointer", minHeight: 44 }}>Прошлые записи ({past.length})</summary>
          {past.map(({ ref, q }) => (
            <BookingCard key={ref.id} booking={q.data!} highlight={false} offerReminder={false} />
          ))}
        </details>
      )}
      {loaded
        .filter((x) => x.q.isError)
        .map(({ ref }) => (
          <div key={ref.id} className="alert" style={{ marginTop: 12 }}>
            Запись от {new Date(ref.start).toLocaleDateString("ru-RU")} не найдена.{" "}
            <button className="btn btn-ghost btn-sm" onClick={() => forgetBooking(studio.slug, ref.id)}>
              Убрать
            </button>
          </div>
        ))}
      <div className="section my-contacts" style={{ display: "grid", gap: 12 }}>
        <p className="muted">Вопросы по записи — по телефону или в VK.</p>
        <ContactButtons studio={studio} route />
      </div>
    </div>
  );
}

/** Каркас карточки записи той же высоты, что настоящая (заголовок, 4 строки, напоминание, кнопка) */
function BookingSkeleton() {
  return (
    <div className="card sk-card" aria-hidden>
      <span className="skeleton sk-text sk-h" />
      <div className="summary">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="summary-row">
            <span className="skeleton sk-text" style={{ width: 96 }} />
            <span className="skeleton sk-text" style={{ width: 150 }} />
          </div>
        ))}
      </div>
      <span className="skeleton sk-note" />
      <span className="skeleton sk-btn" />
    </div>
  );
}

function BookingCard({ booking, highlight, offerReminder }: { booking: BookingPublic; highlight: boolean; offerReminder: boolean }) {
  const { studio } = useStudioCtx();
  const qc = useQueryClient();
  const tz = studio.timezone;
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reviews = reviewTargets(studio);
  const multiDay = localDate(new Date(booking.finish), tz) !== localDate(new Date(booking.start), tz);

  const event: CalendarEvent = {
    uid: booking.id,
    title: `${booking.serviceName} — ${studio.name}`,
    description: `${studio.niche === "beauty" ? "" : `${booking.car}. `}Стоимость ${booking.priceText}. Телефон студии ${studio.contacts.phoneDisplay}.`,
    location: `${studio.city}, ${studio.address}`,
    start: booking.start,
    end: booking.finish,
  };

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await api.cancelMyBooking(studio.slug, booking.id, booking.token);
      await qc.invalidateQueries({ queryKey: ["my-booking", studio.slug, booking.id] });
      await qc.invalidateQueries({ queryKey: ["slots", studio.slug] });
      setConfirming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отменить");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card" style={{ display: "grid", gap: 14, marginTop: 12, borderColor: highlight ? "var(--accent)" : undefined }} aria-label="Запись">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div>
          <h2 style={{ fontSize: 22, textTransform: "none" }}>{booking.serviceName}</h2>
          {studio.niche !== "beauty" && <p className="muted">{booking.car}</p>}
        </div>
        <StatusPill status={booking.status} label={STATUS_LABEL[booking.status]} />
      </div>
      <div className="summary">
        <div className="summary-row">
          <span>Начало</span>
          <span>
            {fmtDateLong(booking.start, tz)}, {fmtTime(booking.start, tz)}
          </span>
        </div>
        <div className="summary-row">
          <span>Готово примерно</span>
          <span>
            {multiDay ? `${fmtDateLong(booking.finish, tz)}, ` : ""}
            {fmtTime(booking.finish, tz)}
          </span>
        </div>
        <div className="summary-row">
          <span>Стоимость</span>
          <span>{booking.priceText}</span>
        </div>
        <div className="summary-row" style={{ borderBottom: 0 }}>
          <span>Адрес</span>
          <span>{studio.address}</span>
        </div>
      </div>

      {booking.status === "done" && reviews.length > 0 && (
        <div className="review-block" data-testid="review-block">
          <strong className="review-title">Как прошёл визит?</strong>
          <p className="small muted">Оставьте отзыв на карте: он помогает другим выбрать студию. Это займёт минуту.</p>
          <div className="review-actions" data-count={reviews.length}>
            {reviews.map((t) => (
              <a key={t.id} className="btn btn-secondary review-link" href={t.url} target="_blank" rel="noreferrer">
                <Star size={20} weight="fill" aria-hidden />
                <span className="sr-only">Оставить отзыв: </span>
                {t.label}
              </a>
            ))}
          </div>
        </div>
      )}

      {booking.status === "booked" && hasFeature(studio.plan, "reminders") && (
        <div className="card card-raised" style={{ display: "grid", gap: 10, padding: 16 }}>
          <strong style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Bell size={20} aria-hidden /> {offerReminder ? "Напомнить за сутки?" : "Напоминание за сутки"}
          </strong>
          <p className="small muted">Добавьте запись в календарь — телефон напомнит за 24 часа до начала.</p>
          <div className="btn-row">
            <button className="btn btn-secondary btn-sm" onClick={() => downloadIcs(event)}>
              <CalendarPlus size={18} aria-hidden /> В календарь телефона
            </button>
            <a className="btn btn-secondary btn-sm" href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">
              Google Календарь
            </a>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {booking.status === "booked" &&
        (booking.canCancel ? (
          confirming ? (
            <div className="btn-row">
              <button className="btn btn-danger" onClick={cancel} disabled={busy}>
                {busy ? "Отменяем…" : "Да, отменить запись"}
              </button>
              <button className="btn btn-ghost" onClick={() => setConfirming(false)}>
                Не отменять
              </button>
            </div>
          ) : (
            <button className="btn btn-secondary" onClick={() => setConfirming(true)}>
              Отменить запись
            </button>
          )
        ) : (
          <p className="small muted">
            Отменить онлайн можно не позднее чем за {studio.booking.cancelUntilHours} ч до начала. Сейчас — только по телефону.
          </p>
        ))}
    </article>
  );
}
