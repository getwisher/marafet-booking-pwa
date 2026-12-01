import { useEffect, useState } from "react";
import { CaretDown, Check, PencilSimple, Trash } from "@phosphor-icons/react";
import { hasFeature } from "@core/plan.ts";
import { isPromoActive, promoLeftText, promoUntilText } from "@core/promos.ts";
import { promoSchema, type Promo } from "@core/studioSchema.ts";
import { localDate, nextDate } from "@core/slots.ts";
import { useOwnerMutation } from "../../data/hooks.ts";
import { api } from "../../data/index.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { Field } from "../../components/ui.tsx";
import { StudioOnly } from "./StudioOnly.tsx";

interface Draft {
  id: string;
  title: string;
  description: string;
  serviceIds: string[];
  price: string;
  oldPrice: string;
  endsOn: string;
  photo?: string;
  active: boolean;
}

const toDraft = (p: Promo): Draft => ({
  id: p.id,
  title: p.title,
  description: p.description,
  serviceIds: p.serviceIds,
  price: p.price ? String(p.price) : "",
  oldPrice: p.oldPrice ? String(p.oldPrice) : "",
  endsOn: p.endsOn,
  photo: p.photo,
  active: p.active,
});

const digits = (v: string) => v.replace(/\D/g, "");

export function PromosTab() {
  const { studio } = useStudioCtx();
  return hasFeature(studio.plan, "promos") ? <PromosEditor /> : <StudioOnly feature="promos" />;
}

function PromosEditor() {
  const { studio } = useStudioCtx();
  const tz = studio.timezone;
  const [items, setItems] = useState<Draft[]>(studio.promos.map(toDraft));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // раскрытые списки услуг: у новых акций список открыт, у сохранённых свёрнут до чипов
  const [openPickers, setOpenPickers] = useState<Set<string>>(new Set());
  const togglePicker = (id: string, open: boolean) =>
    setOpenPickers((s) => {
      const next = new Set(s);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  useEffect(() => setItems(studio.promos.map(toDraft)), [studio.promos]);
  const save = useOwnerMutation(studio.slug, (list: Promo[]) => api.updateStudio(studio.slug, { promos: list }));
  const bookable = studio.services.filter((s) => s.active && s.bookable);

  const update = (i: number, patch: Partial<Draft>) => setItems((l) => l.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const add = () => {
    const id = `promo-${Date.now().toString(36)}`;
    togglePicker(id, true);
    setItems((l) => [
      ...l,
      {
        id,
        title: "",
        description: "",
        serviceIds: [],
        price: "",
        oldPrice: "",
        endsOn: nextDate(localDate(new Date(), tz), 14),
        active: true,
      },
    ]);
  };

  function onSave() {
    const parsed: Promo[] = [];
    for (const [i, d] of items.entries()) {
      const r = promoSchema.safeParse({
        id: d.id,
        title: d.title.trim(),
        description: d.description.trim(),
        serviceIds: d.serviceIds,
        price: d.price ? Number(d.price) : undefined,
        oldPrice: d.oldPrice ? Number(d.oldPrice) : undefined,
        endsOn: d.endsOn,
        photo: d.photo,
        active: d.active,
      });
      if (!r.success) {
        const what = r.error.issues[0].path[0];
        const hint =
          what === "title" ? "введите название" : what === "serviceIds" ? "выберите хотя бы одну услугу" : what === "endsOn" ? "укажите дату окончания" : r.error.issues[0].message;
        setMsg({ ok: false, text: `Акция ${i + 1} «${d.title || "без названия"}»: ${hint}.` });
        return;
      }
      parsed.push(r.data);
    }
    save.mutate(parsed, {
      onSuccess: () => {
        setOpenPickers(new Set());
        setMsg({ ok: true, text: "Сохранено. Действующие акции уже на главной." });
      },
      onError: (e) => setMsg({ ok: false, text: e.message }),
    });
  }


  const now = new Date();
  return (
    <div className="promo-admin">
      <p className="muted promo-admin-lead">
        Акция показывается на главной до конца последнего дня и скрывается сама. Кнопка «Записаться» открывает запись с выбранными услугами, в записи останется метка акции.
      </p>
      {items.length === 0 && (
        <div className="promo-empty">
          <strong>Акций пока нет</strong>
          <p className="muted small">Добавьте первую: название, цена и последний день. Она появится на главной со сроком, а записи по ней будут видны во вкладке «Записи».</p>
        </div>
      )}
      {items.map((p, i) => {
        const promo = studio.promos.find((x) => x.id === p.id);
        const live = promo && isPromoActive(promo, now, tz);
        const expired = !!promo && promo.active && !live;
        const state = !promo ? "new" : !promo.active ? "off" : live ? "live" : "ended";
        const pickerOpen = openPickers.has(p.id) || p.serviceIds.length === 0;
        const chosen = bookable.filter((s) => p.serviceIds.includes(s.id));
        return (
          <section key={p.id} className="card promo-editor" data-testid="promo-editor" data-state={state} aria-label={`Акция ${i + 1}`}>
            <details open={!expired}>
              <summary className="promo-editor-head">
                <span className="promo-editor-title">
                  <strong>{p.title.trim() || "Новая акция"}</strong>
                  <span className="small promo-editor-status">
                    {!promo
                      ? "Новая, ещё не сохранена"
                      : !promo.active
                        ? "Выключена"
                        : live
                          ? `Действует: ${promoUntilText(promo)}, ${promoLeftText(promo, now, tz)}`
                          : "Срок закончился, на сайте не показывается"}
                  </span>
                </span>
                <CaretDown size={20} weight="bold" aria-hidden className="promo-caret" />
              </summary>
              <div className="promo-editor-body form-grid">
                <Field id={`p-title-${i}`} label="Заголовок">
                  <input id={`p-title-${i}`} value={p.title} maxLength={80} onChange={(e) => update(i, { title: e.target.value })} />
                </Field>
                <Field id={`p-desc-${i}`} label="Описание">
                  <textarea id={`p-desc-${i}`} value={p.description} maxLength={400} rows={3} onChange={(e) => update(i, { description: e.target.value })} />
                </Field>
                <fieldset className="field promo-services-field">
                  <legend>Услуги по акции</legend>
                  {pickerOpen ? (
                    <>
                      <div className="svc-picker">
                        {bookable.map((s) => (
                          <label key={s.id} className="svc-option">
                            <input
                              type="checkbox"
                              checked={p.serviceIds.includes(s.id)}
                              onChange={(e) => update(i, { serviceIds: e.target.checked ? [...p.serviceIds, s.id] : p.serviceIds.filter((x) => x !== s.id) })}
                            />
                            <span>{s.name}</span>
                          </label>
                        ))}
                      </div>
                      {p.serviceIds.length > 0 && (
                        <button type="button" className="btn btn-ghost btn-sm promo-picker-done" onClick={() => togglePicker(p.id, false)}>
                          <Check size={18} weight="bold" aria-hidden /> Свернуть, выбрано: {p.serviceIds.length}
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="svc-chosen">
                      {chosen.map((s) => (
                        <span key={s.id} className="svc-chip">
                          {s.name}
                        </span>
                      ))}
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => togglePicker(p.id, true)}>
                        <PencilSimple size={18} aria-hidden /> Изменить
                      </button>
                    </div>
                  )}
                </fieldset>
                <div className="promo-fields">
                  <Field id={`p-price-${i}`} label="Цена по акции, ₽">
                    <input id={`p-price-${i}`} inputMode="numeric" value={p.price} onChange={(e) => update(i, { price: digits(e.target.value) })} />
                  </Field>
                  <Field id={`p-old-${i}`} label="Старая цена, ₽">
                    <input id={`p-old-${i}`} inputMode="numeric" value={p.oldPrice} onChange={(e) => update(i, { oldPrice: digits(e.target.value) })} />
                  </Field>
                  <Field id={`p-end-${i}`} label="Последний день акции">
                    <input id={`p-end-${i}`} type="date" value={p.endsOn} onChange={(e) => update(i, { endsOn: e.target.value })} />
                  </Field>
                </div>
                <p className="small muted promo-fields-hint">Цену по акции можно оставить пустой.</p>
                <div className="promo-editor-foot">
                  <label className="check">
                    <input type="checkbox" checked={p.active} onChange={(e) => update(i, { active: e.target.checked })} /> включена
                  </label>
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))}>
                    <Trash size={18} aria-hidden /> Удалить
                  </button>
                </div>
              </div>
            </details>
          </section>
        );
      })}
      {msg && (
        <div className={`alert ${msg.ok ? "alert-ok" : "alert-error"}`} role={msg.ok ? "status" : "alert"}>
          {msg.text}
        </div>
      )}
      <div className="promo-savebar">
        <button className="btn btn-secondary" type="button" onClick={add}>
          Добавить акцию
        </button>
        <button className="btn btn-primary" type="button" onClick={onSave} disabled={save.isPending}>
          Сохранить акции
        </button>
      </div>
    </div>
  );
}
