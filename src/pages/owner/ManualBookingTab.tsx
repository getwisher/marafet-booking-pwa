import { useRef, useState, type FormEvent } from "react";
import { customerSchema, formatPrice } from "@core/booking.ts";
import { localDate } from "@core/slots.ts";
import { useOwnerMutation, useSlots } from "../../data/hooks.ts";
import { api } from "../../data/index.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { Field } from "../../components/ui.tsx";

export function ManualBookingTab({ onDone }: { onDone: () => void }) {
  const { studio } = useStudioCtx();
  const services = studio.services.filter((s) => s.active);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(localDate(new Date(), studio.timezone));
  const [start, setStart] = useState("");
  const beauty = studio.niche === "beauty";
  const [form, setForm] = useState({ name: "", phone: "", car: beauty ? "Без уточнений" : "", comment: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const key = useRef(crypto.randomUUID());
  const slots = useSlots(studio.slug, serviceId, date);
  const m = useOwnerMutation(studio.slug, () =>
    api.createManualBooking(studio.slug, { serviceId, start, idempotencyKey: key.current, ...form }),
  );

  function submit(e: FormEvent) {
    e.preventDefault();
    const r = customerSchema.safeParse(form);
    const errs: Record<string, string> = {};
    if (!r.success) for (const i of r.error.issues) errs[String(i.path[0])] ??= i.message;
    if (!start) errs.start = "Выберите время";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    m.mutate(undefined, {
      onSuccess: () => {
        key.current = crypto.randomUUID();
        onDone();
      },
      onError: (err) => setErrors({ start: err.message }),
    });
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form className="form-grid" onSubmit={submit} style={{ maxWidth: 620 }} noValidate>
      <h2 style={{ fontSize: 22 }}>Запись вручную</h2>
      <Field id="m-service" label="Услуга">
        <select
          id="m-service"
          value={serviceId}
          onChange={(e) => {
            setServiceId(e.target.value);
            setStart("");
          }}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} — {formatPrice(s.price)}
            </option>
          ))}
        </select>
      </Field>
      <div className="inline-form">
        <Field id="m-date" label="Дата">
          <input
            id="m-date"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setStart("");
            }}
          />
        </Field>
        <Field id="m-time" label="Время" error={errors.start}>
          <select id="m-time" value={start} onChange={(e) => setStart(e.target.value)}>
            <option value="">—</option>
            {(slots.data ?? []).map((s) => (
              <option key={s.start} value={s.start} disabled={!s.available}>
                {s.time}
                {s.available ? "" : " — занято"}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="m-name" label="Имя клиента" error={errors.name}>
        <input id="m-name" value={form.name} onChange={set("name")} />
      </Field>
      <Field id="m-phone" label="Телефон" error={errors.phone}>
        <input id="m-phone" type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} />
      </Field>
      {!beauty && (
        <Field id="m-car" label="Автомобиль" error={errors.car}>
          <input id="m-car" value={form.car} onChange={set("car")} />
        </Field>
      )}
      <Field id="m-comment" label="Комментарий">
        <textarea id="m-comment" value={form.comment} onChange={set("comment")} maxLength={300} />
      </Field>
      <button className="btn btn-primary" type="submit" disabled={m.isPending}>
        {m.isPending ? "Сохраняем…" : "Добавить запись"}
      </button>
    </form>
  );
}
