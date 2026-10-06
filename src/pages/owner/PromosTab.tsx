import { useEffect, useState } from "react";
import { isPromoActive, promoLeftText, promoUntilText } from "@core/promos.ts";
import { promoSchema, type Promo } from "@core/studioSchema.ts";
import { localDate, nextDate } from "@core/slots.ts";
import { useOwnerMutation } from "../../data/hooks.ts";
import { api } from "../../data/index.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { Field } from "../../components/ui.tsx";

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
  const tz = studio.timezone;
  const [items, setItems] = useState<Draft[]>(studio.promos.map(toDraft));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setItems(studio.promos.map(toDraft)), [studio.promos]);
  const save = useOwnerMutation(studio.slug, (list: Promo[]) => api.updateStudio(studio.slug, { promos: list }));
  const bookable = studio.services.filter((s) => s.active && s.bookable);

  const update = (i: number, patch: Partial<Draft>) => setItems((l) => l.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const add = () =>
    setItems((l) => [
      ...l,
      {
        id: `promo-${Date.now().toString(36)}`,
        title: "",
        description: "",
        serviceIds: [],
        price: "",
        oldPrice: "",
        endsOn: nextDate(localDate(new Date(), tz), 14),
        active: true,
      },
    ]);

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
      onSuccess: () => setMsg({ ok: true, text: "Сохранено. Действующие акции уже на главной." }),
      onError: (e) => setMsg({ ok: false, text: e.message }),
    });
  }

  const now = new Date();
  return (
    <div className="editor-table" style={{ maxWidth: 820 }}>
      <p className="muted">
        Акция показывается на главной до конца последнего дня и скрывается сама. Кнопка «Записаться» открывает запись с выбранными услугами, в записи останется метка акции.
      </p>
      {items.length === 0 && <p>Акций пока нет.</p>}
      {items.map((p, i) => {
        const promo = studio.promos.find((x) => x.id === p.id);
        const live = promo && isPromoActive(promo, now, tz);
        return (
          <section key={p.id} className="card form-grid" data-testid="promo-editor" aria-label={`Акция ${i + 1}`}>
            <p className="small muted">
              {!promo
                ? "Новая, ещё не сохранена"
                : !promo.active
                  ? "Выключена"
                  : live
                    ? `Действует: ${promoUntilText(promo)}, ${promoLeftText(promo, now, tz)}`
                    : "Срок закончился, на сайте не показывается"}
            </p>
            <Field id={`p-title-${i}`} label="Заголовок">
              <input id={`p-title-${i}`} value={p.title} maxLength={80} onChange={(e) => update(i, { title: e.target.value })} />
            </Field>
            <Field id={`p-desc-${i}`} label="Описание">
              <textarea id={`p-desc-${i}`} value={p.description} maxLength={400} onChange={(e) => update(i, { description: e.target.value })} />
            </Field>
            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ marginBottom: 4 }}>Услуги по акции</legend>
              {bookable.map((s) => (
                <label key={s.id} className="check">
                  <input
                    type="checkbox"
                    checked={p.serviceIds.includes(s.id)}
                    onChange={(e) => update(i, { serviceIds: e.target.checked ? [...p.serviceIds, s.id] : p.serviceIds.filter((x) => x !== s.id) })}
                  />{" "}
                  {s.name}
                </label>
              ))}
            </fieldset>
            <div className="inline-form">
              <Field id={`p-price-${i}`} label="Цена по акции, ₽" hint="можно оставить пустой">
                <input id={`p-price-${i}`} inputMode="numeric" value={p.price} onChange={(e) => update(i, { price: digits(e.target.value) })} />
              </Field>
              <Field id={`p-old-${i}`} label="Старая цена, ₽">
                <input id={`p-old-${i}`} inputMode="numeric" value={p.oldPrice} onChange={(e) => update(i, { oldPrice: digits(e.target.value) })} />
              </Field>
              <Field id={`p-end-${i}`} label="Последний день акции">
                <input id={`p-end-${i}`} type="date" value={p.endsOn} onChange={(e) => update(i, { endsOn: e.target.value })} />
              </Field>
            </div>
            <div className="btn-row">
              <label className="check">
                <input type="checkbox" checked={p.active} onChange={(e) => update(i, { active: e.target.checked })} /> включена
              </label>
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))}>
                Удалить
              </button>
            </div>
          </section>
        );
      })}
      <div className="btn-row">
        <button className="btn btn-secondary" type="button" onClick={add}>
          Добавить акцию
        </button>
        <button className="btn btn-primary" type="button" onClick={onSave} disabled={save.isPending}>
          Сохранить акции
        </button>
      </div>
      {msg && (
        <div className={`alert ${msg.ok ? "alert-ok" : "alert-error"}`} role={msg.ok ? "status" : "alert"}>
          {msg.text}
        </div>
      )}
    </div>
  );
}
