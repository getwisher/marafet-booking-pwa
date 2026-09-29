import { useState } from "react";
import type { GalleryItem } from "@core/studioSchema.ts";
import { useOwnerMutation } from "../../data/hooks.ts";
import { api } from "../../data/index.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { Field } from "../../components/ui.tsx";

/** Фото работ: добавить карточку, заменить конкретное фото, изменить подпись конкретного фото. */
export function GalleryTab() {
  const { studio } = useStudioCtx();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const add = useOwnerMutation(studio.slug, () => api.addGalleryItem(studio.slug, file!, caption.trim()));

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <form
        className="card inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          add.mutate(undefined, {
            onSuccess: () => {
              setFile(null);
              setCaption("");
              (e.target as HTMLFormElement).reset();
            },
            onError: (err) => setError(err.message),
          });
        }}
      >
        <h2 style={{ fontSize: 20, width: "100%" }}>Новая карточка</h2>
        <Field id="g-new-file" label="Фото">
          <input id="g-new-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
        <Field id="g-new-caption" label="Подпись" error={error ?? undefined}>
          <input id="g-new-caption" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={160} placeholder="Марка · работа" />
        </Field>
        <button className="btn btn-primary btn-sm" type="submit" disabled={!file || !caption.trim() || add.isPending}>
          {add.isPending ? "Загружаем…" : "Добавить"}
        </button>
      </form>
      <div className="gallery-admin">
        {studio.gallery.map((g) => (
          <GalleryCard key={g.id} item={g} />
        ))}
      </div>
    </div>
  );
}

function GalleryCard({ item }: { item: GalleryItem }) {
  const { studio } = useStudioCtx();
  const [caption, setCaption] = useState(item.caption);
  const [error, setError] = useState<string | null>(null);
  const replace = useOwnerMutation(studio.slug, (f: File) => api.replaceGalleryPhoto(studio.slug, item.id, f));
  const saveCaption = useOwnerMutation(studio.slug, () => api.updateGalleryCaption(studio.slug, item.id, caption.trim()));
  const remove = useOwnerMutation(studio.slug, () => api.removeGalleryItem(studio.slug, item.id));
  const onErr = { onError: (e: Error) => setError(e.message) };
  const id = `g-${item.id}`;

  return (
    <div className="card" data-testid="gallery-card">
      <img src={item.photo} alt={item.alt || item.caption} loading="lazy" />
      <label className="btn btn-secondary btn-sm" htmlFor={`${id}-file`} style={{ cursor: "pointer" }}>
        {replace.isPending ? "Загружаем…" : "Заменить фото"}
      </label>
      <input
        id={`${id}-file`}
        className="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) replace.mutate(f, onErr);
        }}
      />
      <Field id={`${id}-cap`} label="Подпись" error={error ?? undefined}>
        <input id={`${id}-cap`} value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={160} />
      </Field>
      <div className="btn-row">
        <button
          className="btn btn-primary btn-sm"
          disabled={caption.trim() === item.caption || !caption.trim() || saveCaption.isPending}
          onClick={() => saveCaption.mutate(undefined, onErr)}
        >
          Сохранить подпись
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => confirm("Убрать эту работу с сайта?") && remove.mutate(undefined, onErr)}>
          Убрать
        </button>
      </div>
    </div>
  );
}
