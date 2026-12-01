import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CaretLeft, CaretRight, ChatCircleText, Check, Tag, WarningCircle } from "@phosphor-icons/react";
import { formatRub, STATUS_LABEL, type BookingFull, type BookingStatus } from "@core/booking.ts";
import { hasFeature } from "@core/plan.ts";
import { promoStats } from "@core/promos.ts";
import { localDate, nextDate, weekdayOf, zonedInstant } from "@core/slots.ts";
import { WEEKDAYS } from "@core/studioSchema.ts";
import { useOwnerMutation, useSlots } from "../../data/hooks.ts";
import { api } from "../../data/index.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { Field, Skeletons, StatusPill } from "../../components/ui.tsx";
import { copyText } from "../../lib/clipboard.ts";
import { fmtDayTitle, fmtTime, plural } from "../../lib/format.ts";
import { reviewRequestText, reviewTargets } from "../../lib/review.ts";

type Period = "day" | "week";

export function BookingsTab() {
  const { studio } = useStudioCtx();
  const tz = studio.timezone;
  const today = localDate(new Date(), tz);
  const [period, setPeriod] = useState<Period>("day");
  const [anchor, setAnchor] = useState(today);

  const from = period === "day" ? anchor : nextDate(anchor, -WEEKDAYS.indexOf(weekdayOf(anchor)));
  const to = period === "day" ? anchor : nextDate(from, 6);
  const fromIso = zonedInstant(from, "00:00", tz).toISOString();
  const toIso = zonedInstant(nextDate(to), "00:00", tz).toISOString();

  const bookings = useQuery({ queryKey: ["bookings", studio.slug, fromIso, toIso], queryFn: () => api.listBookings(studio.slug, fromIso, toIso) });
  const payments = useQuery({ queryKey: ["payments", studio.slug, fromIso, toIso], queryFn: () => api.listPayments(studio.slug, fromIso, toIso) });

  const list = bookings.data ?? [];
  const startedHere = list.filter((b) => b.start >= fromIso);
  const arrived = startedHere.filter((b) => b.status === "arrived" || b.status === "done").length;
  const done = startedHere.filter((b) => b.status === "done").length;
  const received = (payments.data ?? []).reduce((s, p) => s + (p.kind === "payment" ? p.amount : -p.amount), 0);
  const active = list.filter((b) => b.status !== "cancelled");
  const cancelled = list.filter((b) => b.status === "cancelled");

  const byPromo = promoStats(startedHere, studio.promos);
  const shift = (dir: 1 | -1) => setAnchor(nextDate(anchor, dir * (period === "day" ? 1 : 7)));

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
        <div className="chip-row" role="group" aria-label="Период">
          <button className="chip" aria-pressed={period === "day"} onClick={() => setPeriod("day")}>
            День
          </button>
          <button className="chip" aria-pressed={period === "week"} onClick={() => setPeriod("week")}>
            Неделя
          </button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button className="btn btn-ghost" onClick={() => shift(-1)} aria-label="Назад">
            <CaretLeft size={20} aria-hidden />
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setAnchor(today)}>
            Сегодня
          </button>
          <button className="btn btn-ghost" onClick={() => shift(1)} aria-label="Вперёд">
            <CaretRight size={20} aria-hidden />
          </button>
        </div>
      </div>
      <h2 style={{ fontSize: 22, marginTop: 12 }}>
        {period === "day" ? fmtDayTitle(from) : `${fmtDayTitle(from)} — ${fmtDayTitle(to)}`}
      </h2>

      <div className="stats" aria-label="Итоги периода">
        <div className="stat">
          <b data-testid="stat-arrived">{arrived}</b>
          <span>{plural(arrived, "заезд", "заезда", "заездов")}</span>
        </div>
        <div className="stat">
          <b data-testid="stat-done">{done}</b>
          <span>завершено</span>
        </div>
        <div className="stat">
          <b data-testid="stat-money">{formatRub(received)}</b>
          <span>получено</span>
        </div>
      </div>

      {byPromo.length > 0 && (
        <section className="card promo-stats" aria-label="Записи по акциям" data-testid="promo-stats">
          <h3>
            <Tag size={18} aria-hidden /> Записи по акциям
          </h3>
          <ul>
            {byPromo.map((s) => (
              <li key={s.promoId}>
                <span className="promo-stats-title">{s.title}</span>
                <span className="promo-stats-count">
                  <b>{s.count}</b>
                  <span className="muted small">
                    {plural(s.count, "запись", "записи", "записей")}
                    {s.cancelled > 0 && ` (+${s.cancelled} отменено)`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bookings.isLoading && (
        <div aria-hidden>
          <Skeletons n={3} className="booking-item sk-item" />
        </div>
      )}
      {bookings.data && active.length === 0 && <p className="muted">Записей нет.</p>}
      {active.map((b) => (
        <BookingItem key={b.id} booking={b} showDate={period === "week" || localDate(new Date(b.start), tz) !== from} />
      ))}
      {cancelled.length > 0 && (
        <details style={{ marginTop: 16 }}>
          <summary style={{ cursor: "pointer", minHeight: 44 }}>Отменённые ({cancelled.length})</summary>
          {cancelled.map((b) => (
            <BookingItem key={b.id} booking={b} showDate />
          ))}
        </details>
      )}
    </div>
  );
}

function BookingItem({ booking: b, showDate }: { booking: BookingFull; showDate: boolean }) {
  const { studio } = useStudioCtx();
  const tz = studio.timezone;
  const [panel, setPanel] = useState<null | "pay" | "move">(null);
  const [error, setError] = useState<string | null>(null);
  const status = useOwnerMutation(studio.slug, (s: BookingStatus) => api.setBookingStatus(studio.slug, b.id, s));
  const run = (s: BookingStatus) => {
    setError(null);
    status.mutate(s, { onError: (e) => setError(e.message) });
  };
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  // подтверждение «скопировано» — лёгкое, само исчезает; ошибку оставляем, пока не исправят
  useEffect(() => {
    if (!note?.ok) return;
    const t = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(t);
  }, [note]);
  async function askReview() {
    const targets = reviewTargets(studio);
    if (!targets.length) return setNote({ ok: false, text: "Сначала добавьте ссылки на отзывы: вкладка «Студия» → «Отзывы после визита»." });
    const ok = await copyText(reviewRequestText(studio, targets));
    setNote(ok ? { ok: true, text: "Текст скопирован. Отправьте его клиенту в мессенджер." } : { ok: false, text: "Не удалось скопировать. Попробуйте ещё раз." });
  }
  const box = studio.boxes.find((x) => x.id === b.boxId)?.name;
  const multi = localDate(new Date(b.finish), tz) !== localDate(new Date(b.start), tz);

  return (
    <article className="booking-item" data-testid="owner-booking">
      <div className="top">
        <div>
          <div className="time">
            {showDate && <span>{fmtDayTitle(localDate(new Date(b.start), tz))}, </span>}
            {fmtTime(b.start, tz)}–{multi ? `${fmtDayTitle(localDate(new Date(b.finish), tz))} ` : ""}
            {fmtTime(b.finish, tz)}
          </div>
          <strong>{b.serviceName}</strong>{studio.niche === "beauty" ? "" : ` · ${b.car}`}
        </div>
        <StatusPill status={b.status} label={STATUS_LABEL[b.status]} />
      </div>
      {b.promoId && (
        <p className="promo-tag" data-testid="promo-tag">
          Акция: {studio.promos.find((p) => p.id === b.promoId)?.title ?? "удалена"}
        </p>
      )}
      <div className="small muted">
        {b.customerName} · <a href={`tel:${b.phone}`}>{b.phone}</a>
        {box ? ` · ${box}` : ""} · {b.priceText} · {b.source === "manual" ? "вручную" : "онлайн"}
        {b.comment ? ` · «${b.comment}»` : ""}
      </div>
      {(b.paid > 0 || b.refunded > 0) && (
        <div className="small">
          Оплачено {formatRub(b.paid)}
          {b.refunded > 0 ? `, возврат ${formatRub(b.refunded)}` : ""}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <div className="btn-row booking-actions">
        {b.status === "booked" && (
          <button className="btn btn-primary btn-sm" onClick={() => run("arrived")} disabled={status.isPending}>
            {studio.niche === "beauty" ? "Клиент пришёл" : "Машина принята"}
          </button>
        )}
        {b.status === "arrived" && (
          <button className="btn btn-primary btn-sm" onClick={() => run("done")} disabled={status.isPending}>
            Готово
          </button>
        )}
        {b.status === "done" && hasFeature(studio.plan, "reviews") && (
          <button className="btn btn-secondary btn-sm" onClick={askReview} data-testid="ask-review">
            <ChatCircleText size={18} aria-hidden /> Попросить отзыв
          </button>
        )}
        {b.status !== "cancelled" && (
          <button className="btn btn-secondary btn-sm" onClick={() => setPanel(panel === "pay" ? null : "pay")}>
            Оплата / возврат
          </button>
        )}
        {(b.status === "booked" || b.status === "arrived") && (
          <button className="btn btn-secondary btn-sm" onClick={() => setPanel(panel === "move" ? null : "move")}>
            Перенести
          </button>
        )}
        {b.status === "booked" && (
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => run("no_show")}>
              Не приехал
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => run("cancelled")}>
              Отменить
            </button>
          </>
        )}
        {(b.status === "cancelled" || b.status === "no_show") && (
          <button className="btn btn-ghost btn-sm" onClick={() => run("booked")}>
            Вернуть запись
          </button>
        )}
      </div>
      {note && (
        <p className={`inline-note${note.ok ? " is-ok" : ""}`} role="status">
          {note.ok ? <Check size={18} weight="bold" aria-hidden /> : <WarningCircle size={18} aria-hidden />}
          <span>{note.text}</span>
        </p>
      )}
      {panel === "pay" && <PaymentForm booking={b} onDone={() => setPanel(null)} />}
      {panel === "move" && <MoveForm booking={b} onDone={() => setPanel(null)} />}
    </article>
  );
}

function PaymentForm({ booking, onDone }: { booking: BookingFull; onDone: () => void }) {
  const { studio } = useStudioCtx();
  const [kind, setKind] = useState<"payment" | "refund">("payment");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"cash" | "card" | "transfer">("cash");
  const [error, setError] = useState<string | null>(null);
  const m = useOwnerMutation(studio.slug, () => api.addPayment(studio.slug, { bookingId: booking.id, kind, amount: Math.round(Number(amount)), method }));
  const id = `pay-${booking.id}`;
  return (
    <form
      className="inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        m.mutate(undefined, { onSuccess: onDone, onError: (err) => setError(err.message.includes("Сумма") ? "Сумма больше нуля" : err.message) });
      }}
    >
      <Field id={`${id}-kind`} label="Операция">
        <select id={`${id}-kind`} value={kind} onChange={(e) => setKind(e.target.value as "payment" | "refund")}>
          <option value="payment">Оплата</option>
          <option value="refund">Возврат</option>
        </select>
      </Field>
      <Field id={`${id}-amount`} label="Сумма, ₽" error={error ?? undefined}>
        <input id={`${id}-amount`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
      </Field>
      <Field id={`${id}-method`} label="Способ">
        <select id={`${id}-method`} value={method} onChange={(e) => setMethod(e.target.value as "cash" | "card" | "transfer")}>
          <option value="cash">Наличные</option>
          <option value="card">Карта</option>
          <option value="transfer">Перевод</option>
        </select>
      </Field>
      <button className="btn btn-primary btn-sm" type="submit" disabled={m.isPending || !amount}>
        Сохранить
      </button>
    </form>
  );
}

function MoveForm({ booking, onDone }: { booking: BookingFull; onDone: () => void }) {
  const { studio } = useStudioCtx();
  const tz = studio.timezone;
  const [date, setDate] = useState(localDate(new Date(booking.start), tz));
  const [start, setStart] = useState("");
  const [error, setError] = useState<string | null>(null);
  const slots = useSlots(studio.slug, booking.serviceId, date);
  const m = useOwnerMutation(studio.slug, () => api.rescheduleBooking(studio.slug, booking.id, start));
  const id = `move-${booking.id}`;
  return (
    <form
      className="inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        m.mutate(undefined, { onSuccess: onDone, onError: (err) => setError(err.message) });
      }}
    >
      <Field id={`${id}-date`} label="Дата">
        <input id={`${id}-date`} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field id={`${id}-time`} label="Время" error={error ?? undefined}>
        <select id={`${id}-time`} value={start} onChange={(e) => setStart(e.target.value)}>
          <option value="">—</option>
          {(slots.data ?? [])
            .filter((s) => s.available)
            .map((s) => (
              <option key={s.start} value={s.start}>
                {s.time}
              </option>
            ))}
        </select>
      </Field>
      <button className="btn btn-primary btn-sm" type="submit" disabled={!start || m.isPending}>
        Перенести
      </button>
    </form>
  );
}
