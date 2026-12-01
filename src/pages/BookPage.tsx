import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "@phosphor-icons/react";
import { customerSchema, formatDuration, formatPrice } from "@core/booking.ts";
import { priceClass } from "../lib/price.ts";
import { activePromos, promoPriceText, promoUntilText } from "@core/promos.ts";
import { localDate } from "@core/slots.ts";
import { useDays, usePrefetchDays, useSlots } from "../data/hooks.ts";
import { api, ApiError } from "../data/index.ts";
import { useStudioCtx } from "../components/StudioLayout.tsx";
import { ContactButtons, Field, Skeletons } from "../components/ui.tsx";
import { dayParts, fmtDateLong, fmtDayTitle, fmtTime } from "../lib/format.ts";
import { rememberBooking } from "../lib/myBookings.ts";
import { viewTransition } from "../lib/viewTransition.ts";

type Step = 0 | 1 | 2;

const REASON: Record<string, string> = { busy: "занято", past: "прошло", "no-fit": "не успеть", "beyond-horizon": "позже" };

export function BookPage() {
  const { studio, base } = useStudioCtx();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const tz = studio.timezone;
  const bookable = studio.services.filter((s) => s.active && s.bookable);

  // ?promo=<id>: пришли с акции — показываем только её услуги и сохраняем метку в записи
  const promoParam = params.get("promo");
  const promo = promoParam ? activePromos(studio, new Date()).find((p) => p.id === promoParam) : undefined;
  const listed = promo ? bookable.filter((s) => promo.serviceIds.includes(s.id)) : bookable;
  const categories = [...new Set(listed.map((s) => s.category))];

  const serviceId = params.get("service") ?? undefined;
  const service = bookable.find((s) => s.id === serviceId);
  const appliedPromo = promo && service && promo.serviceIds.includes(service.id) ? promo : undefined;
  const presetStart = params.get("start") ?? undefined;
  const [date, setDate] = useState<string | undefined>(presetStart ? localDate(new Date(presetStart), tz) : undefined);
  const [start, setStart] = useState<string | undefined>(presetStart);
  const [step, setStep] = useState<Step>(service ? 1 : 0);
  const beauty = studio.niche === "beauty";
  const [form, setForm] = useState({ name: "", phone: "", car: beauty ? "Без уточнений" : "", comment: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // один ключ на выбранное время: повторное «Подтвердить» не создаст вторую запись
  const idemKey = useRef<string>(crypto.randomUUID());

  const days = useDays(studio.slug, service?.id);
  const prefetchDays = usePrefetchDays(studio.slug);
  const slots = useSlots(studio.slug, service?.id, date);

  // первая дата со свободным временем
  useEffect(() => {
    if (!date && days.data) {
      const first = days.data.find((d) => d.open && d.free > 0);
      if (first) setDate(first.date);
    }
  }, [date, days.data]);

  useEffect(() => {
    idemKey.current = crypto.randomUUID();
  }, [service?.id, start]);

  const chosenSlot = useMemo(() => slots.data?.find((s) => s.start === start), [slots.data, start]);

  function pickService(id: string) {
    viewTransition(() => {
      setParams(promo ? { service: id, promo: promo.id } : { service: id }, { replace: true });
      setDate(undefined);
      setStart(undefined);
      setStep(1);
    });
  }
  const goStep = (s: Step) => viewTransition(() => setStep(s));

  function validate(): boolean {
    const r = customerSchema.safeParse(form);
    if (r.success) {
      setErrors({});
      return true;
    }
    const e: Record<string, string> = {};
    for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
    setErrors(e);
    return false;
  }

  async function confirm(ev: FormEvent) {
    ev.preventDefault();
    if (submitting || !service || !start) return;
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const booking = await api.createBooking(studio.slug, {
        serviceId: service.id,
        start,
        idempotencyKey: idemKey.current,
        promoId: appliedPromo?.id,
        ...form,
      });
      rememberBooking(studio.slug, { id: booking.id, token: booking.token, start: booking.start });
      await Promise.all([qc.invalidateQueries({ queryKey: ["slots", studio.slug] }), qc.invalidateQueries({ queryKey: ["days", studio.slug] })]);
      await qc.invalidateQueries({ queryKey: ["days", studio.slug] });
      viewTransition(() => navigate(`${base}/moya-zapis?id=${booking.id}&new=1`));
    } catch (e) {
      if (e instanceof ApiError && e.code === "slot_taken") {
        setSubmitError("Это время только что заняли. Выберите другое — список обновлён.");
        setStart(undefined);
        await slots.refetch();
        await days.refetch();
        setStep(1);
      } else {
        setSubmitError(e instanceof Error ? e.message : "Не удалось записаться. Попробуйте ещё раз или позвоните.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <div className="page-head">
        <h1 style={{ fontSize: "clamp(32px, 7vw, 56px)" }}>Запись в студию</h1>
        <p className="muted">
          {studio.name} · {studio.address}
        </p>
      </div>
      {promo && (
        <aside className="promo-banner" aria-label="Акция">
          <strong>{promo.title}</strong>
          <span>
            {[promoPriceText(promo), promoUntilText(promo)].filter(Boolean).join(" · ")}
          </span>
        </aside>
      )}
      <div className="steps" aria-hidden>
        <span className={step >= 0 ? "done" : ""} />
        <span className={step >= 1 ? "done" : ""} />
        <span className={step >= 2 ? "done" : ""} />
      </div>

      {submitError && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
          {submitError}
        </div>
      )}

      {step === 0 && (
        <section aria-labelledby="st-service">
          <h2 id="st-service" style={{ fontSize: 24, marginBottom: 16 }}>
            1. Услуга
          </h2>
          {categories.map((cat) => (
            <div key={cat} style={{ marginBottom: 20 }}>
              <p className="kicker" style={{ marginBottom: 8, color: "var(--text-muted)" }}>
                {cat}
              </p>
              <div className="service-pick">
                {listed
                  .filter((s) => s.category === cat)
                  .map((s) => (
                    <button
                      key={s.id}
                      className="service-option"
                      aria-pressed={s.id === serviceId}
                      onPointerDown={() => prefetchDays(s.id)}
                      onClick={() => pickService(s.id)}
                    >
                      <span className="name">{s.name}</span>
                      <span className={priceClass(s.price)}>{formatPrice(s.price)}</span>
                      <span className="meta">
                        {formatDuration(s.durationMinutes, s.multiDay)}
                        {s.multiDay && s.durationMinutes > 600 ? (beauty ? " · на несколько визитов" : " · машина остаётся в боксе") : ""}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          ))}
          <p className="muted small" style={{ margin: "8px 0 12px" }}>
            Другие работы — по телефону:
          </p>
          <ContactButtons studio={studio} size="btn-sm" />
        </section>
      )}

      {step === 1 && service && (
        <section aria-labelledby="st-time">
          <button className="btn btn-ghost" onClick={() => goStep(0)} style={{ marginLeft: -12 }}>
            <ArrowLeft size={18} aria-hidden /> {service.name} · {formatPrice(service.price)}
          </button>
          <h2 id="st-time" style={{ fontSize: 24, margin: "12px 0 16px" }}>
            2. Дата и время
          </h2>
          {/* каркас на месте дат, заголовка дня и окон: ничего не прыгает, когда придут данные */}
          {days.isLoading && (
            <div aria-hidden>
              <div className="date-strip">
                <Skeletons n={8} className="sk-day" />
              </div>
              <p style={{ margin: "12px 0" }}>
                <span className="skeleton sk-text" style={{ width: 190 }} />
              </p>
              <div className="slot-grid">
                <Skeletons n={12} className="sk-slot" />
              </div>
            </div>
          )}
          {days.data && (
            <div className="date-strip" role="group" aria-label="Дата">
              {days.data.map((d) => {
                const p = dayParts(d.date);
                const disabled = !d.open || d.free === 0;
                return (
                  <button
                    key={d.date}
                    className="date-btn"
                    aria-pressed={d.date === date}
                    disabled={disabled}
                    aria-label={`${fmtDayTitle(d.date)}${!d.open ? ", выходной" : d.free === 0 ? ", всё занято" : `, свободно ${d.free}`}`}
                    onClick={() => {
                      setDate(d.date);
                      setStart(undefined);
                    }}
                  >
                    <span className="wd">{p.weekday}</span>
                    <span className="d">{p.day}</span>
                    <span className="m">{p.month}</span>
                    <span className="free">{!d.open ? "выходной" : d.free === 0 ? "занято" : ""}</span>
                  </button>
                );
              })}
            </div>
          )}
          {date && (
            <>
              <p style={{ margin: "12px 0", fontWeight: 600 }}>{fmtDayTitle(date)}</p>
              {slots.isLoading && (
                <div className="slot-grid" aria-hidden>
                  <Skeletons n={12} className="sk-slot" />
                </div>
              )}
              {slots.data && slots.data.length === 0 && <p className="muted">В этот день студия не работает.</p>}
              {slots.data && slots.data.length > 0 && (
                <>
                  <div className="slot-grid" role="group" aria-label="Время начала">
                    {slots.data
                      .filter((s) => s.reason !== "past" && s.reason !== "no-fit")
                      .map((s) => (
                        <button
                          key={s.start}
                          className={`slot ${s.available ? "" : "busy"}`}
                          disabled={!s.available}
                          aria-pressed={s.start === start}
                          aria-label={`${s.time}${s.available ? "" : ", занято"}`}
                          onClick={() => setStart(s.start)}
                        >
                          <span className="t">{s.time}</span>
                          {!s.available && <span className="lbl">{REASON[s.reason ?? "busy"]}</span>}
                        </button>
                      ))}
                  </div>
                  {slots.data.every((s) => !s.available) && <p className="muted" style={{ marginTop: 12 }}>На этот день всё занято — выберите другую дату.</p>}
                  <p className="legend">
                    <span>
                      <i /> свободно
                    </span>
                    <span>
                      <i className="busy" /> занято
                    </span>
                  </p>
                </>
              )}
            </>
          )}
          <div className="sticky-actions glass">
            <button className="btn btn-primary" disabled={!chosenSlot?.available} onClick={() => goStep(2)}>
              {chosenSlot ? `Дальше · ${chosenSlot.time}` : "Выберите время"}
            </button>
          </div>
        </section>
      )}

      {step === 2 && service && start && (
        <section aria-labelledby="st-data">
          <button className="btn btn-ghost" onClick={() => goStep(1)} style={{ marginLeft: -12 }}>
            <ArrowLeft size={18} aria-hidden /> Изменить время
          </button>
          <h2 id="st-data" style={{ fontSize: 24, margin: "12px 0 16px" }}>
            3. Ваши данные
          </h2>
          <form className="form-grid" onSubmit={confirm} noValidate>
            <Field id="b-name" label="Имя" error={errors.name}>
              <input id="b-name" autoComplete="given-name" value={form.name} onChange={set("name")} aria-invalid={!!errors.name} />
            </Field>
            <Field id="b-phone" label="Телефон" error={errors.phone} hint="Позвоним, если что-то изменится">
              <input
                id="b-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+7 900 000-00-00"
                value={form.phone}
                onChange={set("phone")}
                aria-invalid={!!errors.phone}
              />
            </Field>
            {!beauty && (
              <Field id="b-car" label="Автомобиль" error={errors.car} hint="Марка и модель, например Kia Rio">
                <input id="b-car" value={form.car} onChange={set("car")} aria-invalid={!!errors.car} />
              </Field>
            )}
            <Field id="b-comment" label="Комментарий (необязательно)" error={errors.comment}>
              <textarea id="b-comment" value={form.comment} onChange={set("comment")} maxLength={300} />
            </Field>

            <div className="card summary" aria-label="Проверьте запись">
              <div className="summary-row">
                <span>Услуга</span>
                <span>{service.name}</span>
              </div>
              <div className="summary-row">
                <span>Когда</span>
                <span>
                  {fmtDateLong(start, tz)}, {fmtTime(start, tz)}
                </span>
              </div>
              {chosenSlot?.finish && (
                <div className="summary-row">
                  <span>Готово примерно</span>
                  <span>
                    {localDate(new Date(chosenSlot.finish), tz) !== localDate(new Date(start), tz) ? `${fmtDateLong(chosenSlot.finish, tz)}, ` : ""}
                    {fmtTime(chosenSlot.finish, tz)}
                  </span>
                </div>
              )}
              <div className="summary-row">
                <span>Стоимость</span>
                <span>{formatPrice(service.price)}</span>
              </div>
              {appliedPromo && (
                <div className="summary-row">
                  <span>Акция</span>
                  <span>{[appliedPromo.title, promoPriceText(appliedPromo)].filter(Boolean).join(" · ")}</span>
                </div>
              )}
              <div className="summary-row" style={{ borderBottom: 0 }}>
                <span>Адрес</span>
                <span>{studio.address}</span>
              </div>
              {studio.booking.rules.map((r) => (
                <p key={r} className="small muted">
                  {r}
                </p>
              ))}
            </div>
            <p className="small muted consent-note">
              Нажимая «Подтвердить запись», вы соглашаетесь с{" "}
              <Link to={`${base}/privacy`} target="_blank">
                политикой обработки персональных данных
              </Link>
              .
            </p>
            <div className="sticky-actions glass">
              <button className="btn btn-primary" type="submit" disabled={submitting} aria-busy={submitting}>
                {submitting ? "Записываем…" : "Подтвердить запись"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
