import { useEffect, useState } from "react";
import type { Service } from "@core/studioSchema.ts";
import { useOwnerMutation } from "../../data/hooks.ts";
import { api } from "../../data/index.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { Field } from "../../components/ui.tsx";

export function ServicesTab() {
  const { studio } = useStudioCtx();
  const [items, setItems] = useState<Service[]>(studio.services);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setItems(studio.services), [studio.services]);
  const save = useOwnerMutation(studio.slug, (list: Service[]) => api.saveServices(studio.slug, list));

  const update = (i: number, patch: Partial<Service>) => setItems((l) => l.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const num = (v: string) => Math.max(0, Math.round(Number(v.replace(/\D/g, "")) || 0));

  function onSave() {
    const bad = items.find((s) => s.name.trim().length < 2 || s.durationMinutes < 15 || (s.price.to !== undefined && s.price.to <= s.price.amount));
    if (bad) {
      setMsg({ ok: false, text: `Проверьте «${bad.name || "без названия"}»: название, длительность от 15 минут, цена «до» больше «от».` });
      return;
    }
    save.mutate(items, {
      onSuccess: () => setMsg({ ok: true, text: "Сохранено. Цены и длительности уже на сайте." }),
      onError: (e) => setMsg({ ok: false, text: e.message }),
    });
  }

  return (
    <div className="editor-table">
      <p className="muted">Длительность — чистое рабочее время. «На несколько дней» — машина остаётся в боксе до следующего рабочего дня.</p>
      {items.map((s, i) => (
        <div key={s.id} className="editor-row">
          <Field id={`s-name-${i}`} label="Название">
            <input id={`s-name-${i}`} value={s.name} onChange={(e) => update(i, { name: e.target.value })} />
          </Field>
          <Field id={`s-cat-${i}`} label="Раздел">
            <input id={`s-cat-${i}`} value={s.category} onChange={(e) => update(i, { category: e.target.value })} />
          </Field>
          <Field id={`s-price-${i}`} label="Цена, ₽">
            <input id={`s-price-${i}`} inputMode="numeric" value={s.price.amount} onChange={(e) => update(i, { price: { ...s.price, amount: num(e.target.value) } })} />
          </Field>
          <Field id={`s-to-${i}`} label="До, ₽">
            <input
              id={`s-to-${i}`}
              inputMode="numeric"
              value={s.price.to ?? ""}
              onChange={(e) => update(i, { price: { ...s.price, to: e.target.value ? num(e.target.value) : undefined } })}
            />
          </Field>
          <Field id={`s-dur-${i}`} label="Минут">
            <input id={`s-dur-${i}`} inputMode="numeric" value={s.durationMinutes} onChange={(e) => update(i, { durationMinutes: num(e.target.value) })} />
          </Field>
          <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
            <label className="check">
              <input type="checkbox" checked={s.price.from} onChange={(e) => update(i, { price: { ...s.price, from: e.target.checked } })} /> цена «от»
            </label>
            <label className="check">
              <input type="checkbox" checked={s.multiDay} onChange={(e) => update(i, { multiDay: e.target.checked })} /> на несколько дней
            </label>
            <label className="check">
              <input type="checkbox" checked={s.bookable} onChange={(e) => update(i, { bookable: e.target.checked })} /> онлайн-запись
            </label>
            <label className="check">
              <input type="checkbox" checked={s.active} onChange={(e) => update(i, { active: e.target.checked })} /> показывать
            </label>
          </div>
        </div>
      ))}
      <div className="btn-row">
        <button
          className="btn btn-secondary"
          onClick={() =>
            setItems((l) => [
              ...l,
              {
                id: `svc-${Date.now().toString(36)}`,
                name: "",
                category: l.at(-1)?.category ?? "Услуги",
                description: "",
                price: { amount: 0, from: true },
                durationMinutes: 60,
                multiDay: false,
                bookable: true,
                active: true,
              },
            ])
          }
        >
          Добавить услугу
        </button>
        <button className="btn btn-primary" onClick={onSave} disabled={save.isPending}>
          {save.isPending ? "Сохраняем…" : "Сохранить услуги"}
        </button>
      </div>
      {msg && (
        <div className={`alert ${msg.ok ? "alert-ok" : "alert-error"}`} role="status">
          {msg.text}
        </div>
      )}
    </div>
  );
}
