import { useState } from "react";
import { hasFeature } from "@core/plan.ts";
import { brandContrastIssues, WEEKDAYS, type Box, type StudioEditable, type Weekday } from "@core/studioSchema.ts";
import { useOwnerMutation } from "../../data/hooks.ts";
import { api } from "../../data/index.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { Field } from "../../components/ui.tsx";
import { StudioOnly } from "./StudioOnly.tsx";

const DAY: Record<Weekday, string> = { mon: "Пн", tue: "Вт", wed: "Ср", thu: "Чт", fri: "Пт", sat: "Сб", sun: "Вс" };
const COLOR_LABEL: Record<string, string> = {
  bg: "Фон",
  surface: "Карточки",
  surfaceRaised: "Карточки (выше)",
  border: "Линии",
  text: "Текст",
  textMuted: "Вторичный текст",
  primary: "Основная кнопка",
  primaryHover: "Кнопка при наведении",
  onPrimary: "Надпись на кнопке",
  accent: "Акцент",
};

const legalOf = (d: Omit<StudioEditable, "promos">) => d.legal ?? { operator: "", inn: "", email: "" };

export function StudioTab() {
  const { studio } = useStudioCtx();
  const [d, setD] = useState<Omit<StudioEditable, "promos">>({
    name: studio.name,
    shortName: studio.shortName,
    tagline: studio.tagline,
    description: studio.description,
    address: studio.address,
    contacts: studio.contacts,
    brand: studio.brand,
    legal: studio.legal,
    reviewLinks: studio.reviewLinks,
    infoCards: studio.infoCards,
    schedule: studio.schedule,
    booking: studio.booking,
  });
  const [boxes, setBoxes] = useState<Box[]>(studio.boxes);
  const [closed, setClosed] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // все три поля реквизитов пустые — значит реквизитов нет (образец), а не ошибка проверки
  const save = useOwnerMutation(studio.slug, () =>
    api.updateStudio(studio.slug, { ...d, legal: d.legal && Object.values(d.legal).some(Boolean) ? d.legal : undefined }),
  );
  const saveBoxes = useOwnerMutation(studio.slug, () => api.saveBoxes(studio.slug, boxes));
  const upload = useOwnerMutation(studio.slug, (v: { kind: "logo" | "heroPhoto"; file: File }) => api.uploadBrandImage(studio.slug, v.kind, v.file));
  const issues = brandContrastIssues(d.brand);
  const reviewErr: { gis?: string; yandex?: string } = {};
  for (const k of ["gis", "yandex"] as const) {
    const v = d.reviewLinks?.[k];
    if (v && !/^https:\/\/[^\s/]+\.[^\s/]+/.test(v)) reviewErr[k] = "Ссылка должна начинаться с https://";
  }
  const setReview = (k: "gis" | "yandex", v: string) => {
    const next = { ...d.reviewLinks, [k]: v.trim() || undefined };
    setD({ ...d, reviewLinks: next.gis || next.yandex ? next : undefined });
  };
  const report = { onSuccess: () => setMsg({ ok: true, text: "Сохранено." }), onError: (e: Error) => setMsg({ ok: false, text: e.message }) };

  const setWeek = (day: Weekday, v: { open: string; close: string } | null) =>
    setD((x) => ({ ...x, schedule: { ...x.schedule, week: { ...x.schedule.week, [day]: v } } }));

  return (
    <div style={{ display: "grid", gap: 24, maxWidth: 820 }}>
      <section className="card form-grid">
        <h2 style={{ fontSize: 20 }}>Основное</h2>
        <Field id="st-name" label="Название">
          <input id="st-name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
        </Field>
        <Field id="st-tagline" label="Коротко (под названием)">
          <input id="st-tagline" value={d.tagline} onChange={(e) => setD({ ...d, tagline: e.target.value })} />
        </Field>
        <Field id="st-desc" label="Описание на главной">
          <textarea id="st-desc" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
        </Field>
        <Field id="st-address" label="Адрес">
          <input id="st-address" value={d.address} onChange={(e) => setD({ ...d, address: e.target.value })} />
        </Field>
        <div className="inline-form">
          <Field id="st-phone" label="Телефон (как показывать)">
            <input id="st-phone" value={d.contacts.phoneDisplay} onChange={(e) => setD({ ...d, contacts: { ...d.contacts, phoneDisplay: e.target.value } })} />
          </Field>
          <Field id="st-phone164" label="Телефон для звонка" hint="+79990000000">
            <input id="st-phone164" value={d.contacts.phoneE164} onChange={(e) => setD({ ...d, contacts: { ...d.contacts, phoneE164: e.target.value } })} />
          </Field>
        </div>
        <Field id="st-vk" label="Ссылка VK">
          <input id="st-vk" value={d.contacts.vk ?? ""} onChange={(e) => setD({ ...d, contacts: { ...d.contacts, vk: e.target.value || undefined } })} />
        </Field>
      </section>

      {hasFeature(studio.plan, "reviews") ? (
        <section className="card form-grid">
          <h2 style={{ fontSize: 20 }}>Отзывы после визита</h2>
          <p className="small muted" style={{ margin: 0 }}>
            Ссылки на карточку студии в 2ГИС и на Яндекс Картах (страница, где клиент пишет отзыв). Они появятся у клиента на странице «Моя запись» после визита, а у выполненной записи в кабинете
            будет кнопка «Попросить отзыв».
          </p>
          <Field id="st-gis" label="Ссылка на отзыв в 2ГИС" error={reviewErr.gis}>
            <input id="st-gis" inputMode="url" placeholder="https://2gis.ru/…" value={d.reviewLinks?.gis ?? ""} onChange={(e) => setReview("gis", e.target.value)} />
          </Field>
          <Field id="st-yandex" label="Ссылка на отзыв на Яндекс Картах" error={reviewErr.yandex}>
            <input id="st-yandex" inputMode="url" placeholder="https://yandex.ru/maps/…" value={d.reviewLinks?.yandex ?? ""} onChange={(e) => setReview("yandex", e.target.value)} />
          </Field>
          {!d.reviewLinks?.gis && !d.reviewLinks?.yandex && (
            <p className="small muted review-links-empty">Пока ссылок нет, клиенты не видят блок «Как прошёл визит?». Хватит одной из двух.</p>
          )}
        </section>
      ) : (
        <StudioOnly feature="reviews" />
      )}

      <section className="card form-grid">
        <h2 style={{ fontSize: 20 }}>Реквизиты для политики конфиденциальности</h2>
        <p className="small muted" style={{ margin: 0 }}>
          Студия — оператор персональных данных клиентов. Реквизиты показываются в{" "}
          <a href={`/s/${studio.slug}/privacy`} target="_blank" rel="noreferrer">
            политике
          </a>
          , ссылка на неё — под кнопкой записи.
        </p>
        <Field id="st-operator" label="ИП или организация" hint="ИП Иванов Иван Иванович">
          <input id="st-operator" value={d.legal?.operator ?? ""} onChange={(e) => setD({ ...d, legal: { ...legalOf(d), operator: e.target.value } })} />
        </Field>
        <div className="inline-form">
          <Field id="st-inn" label="ИНН">
            <input id="st-inn" inputMode="numeric" value={d.legal?.inn ?? ""} onChange={(e) => setD({ ...d, legal: { ...legalOf(d), inn: e.target.value.replace(/\D/g, "") } })} />
          </Field>
          <Field id="st-legal-email" label="Почта для запросов клиентов">
            <input id="st-legal-email" type="email" value={d.legal?.email ?? ""} onChange={(e) => setD({ ...d, legal: { ...legalOf(d), email: e.target.value.trim() } })} />
          </Field>
        </div>
      </section>

      <section className="card form-grid">
        <h2 style={{ fontSize: 20 }}>Часы работы и выходные</h2>
        {WEEKDAYS.map((day) => {
          const h = d.schedule.week[day];
          return (
            <div key={day} className="inline-form" style={{ alignItems: "center" }}>
              <strong style={{ width: 32 }}>{DAY[day]}</strong>
              <label className="check">
                <input type="checkbox" checked={!!h} onChange={(e) => setWeek(day, e.target.checked ? { open: "10:00", close: "20:00" } : null)} /> работаем
              </label>
              {h && (
                <>
                  <input aria-label={`${DAY[day]} открытие`} type="time" value={h.open} onChange={(e) => setWeek(day, { ...h, open: e.target.value })} style={{ minHeight: 44 }} />
                  <input aria-label={`${DAY[day]} закрытие`} type="time" value={h.close} onChange={(e) => setWeek(day, { ...h, close: e.target.value })} style={{ minHeight: 44 }} />
                </>
              )}
            </div>
          );
        })}
        <div className="inline-form">
          <Field id="st-closed" label="Разовый выходной">
            <input id="st-closed" type="date" value={closed} onChange={(e) => setClosed(e.target.value)} />
          </Field>
          <button
            className="btn btn-secondary btn-sm"
            disabled={!closed}
            onClick={() => {
              setD({ ...d, schedule: { ...d.schedule, closedDates: [...new Set([...d.schedule.closedDates, closed])].sort() } });
              setClosed("");
            }}
          >
            Добавить
          </button>
        </div>
        <div className="chip-row">
          {d.schedule.closedDates.map((c) => (
            <button
              key={c}
              className="chip"
              onClick={() => setD({ ...d, schedule: { ...d.schedule, closedDates: d.schedule.closedDates.filter((x) => x !== c) } })}
              aria-label={`Убрать выходной ${c}`}
            >
              {c} ✕
            </button>
          ))}
        </div>
        <div className="inline-form">
          <Field id="st-buffer" label={studio.niche === "beauty" ? "Пауза между клиентами, мин" : "Подготовка между машинами, мин"}>
            <input
              id="st-buffer"
              inputMode="numeric"
              value={d.booking.bufferMinutes}
              onChange={(e) => setD({ ...d, booking: { ...d.booking, bufferMinutes: Number(e.target.value.replace(/\D/g, "")) || 0 } })}
            />
          </Field>
          <Field id="st-cancel" label="Отмена онлайн не позже, ч">
            <input
              id="st-cancel"
              inputMode="numeric"
              value={d.booking.cancelUntilHours}
              onChange={(e) => setD({ ...d, booking: { ...d.booking, cancelUntilHours: Number(e.target.value.replace(/\D/g, "")) || 0 } })}
            />
          </Field>
        </div>
      </section>

      <section className="card form-grid">
        <h2 style={{ fontSize: 20 }}>Три карточки на главной</h2>
        {d.infoCards.map((c, i) => (
          <div key={i} className="form-grid">
            <Field id={`st-card-${i}`} label={`Карточка ${i + 1}: заголовок`}>
              <input
                id={`st-card-${i}`}
                value={c.title}
                onChange={(e) => setD({ ...d, infoCards: d.infoCards.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })}
              />
            </Field>
            <Field id={`st-cardt-${i}`} label="Текст">
              <textarea
                id={`st-cardt-${i}`}
                value={c.text}
                onChange={(e) => setD({ ...d, infoCards: d.infoCards.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })}
              />
            </Field>
          </div>
        ))}
      </section>

      <section className="card form-grid">
        <h2 style={{ fontSize: 20 }}>Фирменный стиль</h2>
        <div className="color-row">
          {Object.entries(d.brand.colors).map(([k, v]) => (
            <Field key={k} id={`st-color-${k}`} label={COLOR_LABEL[k] ?? k}>
              <input
                id={`st-color-${k}`}
                type="color"
                value={v}
                onChange={(e) => setD({ ...d, brand: { ...d.brand, colors: { ...d.brand.colors, [k]: e.target.value } } })}
              />
            </Field>
          ))}
        </div>
        {issues.length > 0 && (
          <div className="alert alert-error" role="alert">
            Текст будет плохо читаться (нужно не меньше 4.5:1):
            <ul>
              {issues.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="inline-form">
          <Field id="st-logo" label="Логотип (квадратный)">
            <input id="st-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && upload.mutate({ kind: "logo", file: e.target.files[0] }, report)} />
          </Field>
          <Field id="st-hero" label="Главное фото">
            <input id="st-hero" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && upload.mutate({ kind: "heroPhoto", file: e.target.files[0] }, report)} />
          </Field>
        </div>
      </section>

      <div className="btn-row">
        <button className="btn btn-primary" disabled={save.isPending || issues.length > 0 || Object.keys(reviewErr).length > 0} onClick={() => save.mutate(undefined, report)}>
          {save.isPending ? "Сохраняем…" : "Сохранить настройки"}
        </button>
      </div>

      <section className="card form-grid">
        <h2 style={{ fontSize: 20 }}>{studio.niche === "beauty" ? "Мастера и кабинеты" : "Боксы"}</h2>
        {boxes.map((b, i) => (
          <div key={b.id} className="inline-form" style={{ alignItems: "center" }}>
            <Field id={`box-${i}`} label="Название">
              <input id={`box-${i}`} value={b.name} onChange={(e) => setBoxes(boxes.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            </Field>
            <label className="check">
              <input type="checkbox" checked={b.active} onChange={(e) => setBoxes(boxes.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))} /> работает
            </label>
          </div>
        ))}
        <div className="btn-row">
          <button className="btn btn-secondary btn-sm" onClick={() => setBoxes([...boxes, { id: `box-${Date.now().toString(36)}`, name: `${studio.niche === "beauty" ? "Мастер" : "Бокс"} ${boxes.length + 1}`, active: true }])}>
            {studio.niche === "beauty" ? "Добавить мастера" : "Добавить бокс"}
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => saveBoxes.mutate(undefined, report)} disabled={saveBoxes.isPending}>
            {studio.niche === "beauty" ? "Сохранить" : "Сохранить боксы"}
          </button>
        </div>
      </section>

      {msg && (
        <div className={`alert ${msg.ok ? "alert-ok" : "alert-error"}`} role="status">
          {msg.text}
        </div>
      )}
    </div>
  );
}
