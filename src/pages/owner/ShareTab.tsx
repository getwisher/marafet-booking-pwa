import { useEffect, useMemo, useState } from "react";
import { CaretDown, Check, Copy, DownloadSimple, Info } from "@phosphor-icons/react";
import { activePromos } from "@core/promos.ts";
import { bookingPost, promoPost, shareLinks, type ShareLink } from "../../lib/share.ts";
import { copyText } from "../../lib/clipboard.ts";
import { qrPng } from "../../lib/qr.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";

function CopyButton({ text, label = "Скопировать", testId, block = false }: { text: string; label?: string; testId?: string; block?: boolean }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button
      type="button"
      className={`btn btn-secondary btn-sm share-copy${block ? " btn-block" : ""}`}
      data-state={state}
      data-testid={testId}
      onClick={async () => setState((await copyText(text)) ? "ok" : "fail")}
      aria-live="polite"
    >
      {state === "ok" ? <Check size={18} weight="bold" aria-hidden /> : state === "idle" ? <Copy size={18} aria-hidden /> : null}
      {state === "ok" ? "Скопировано" : state === "fail" ? "Не вышло, выделите вручную" : label}
    </button>
  );
}

function QrCard({ link, slug }: { link: ShareLink; slug: string }) {
  const [withCaption, setWithCaption] = useState(true);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    qrPng(link.url, withCaption ? link.caption : undefined)
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setPreview(url);
        setError(null);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [link.url, link.caption, withCaption]);

  const switchId = `qr-cap-${link.id}`;
  return (
    <div className="qr-card" data-testid="qr-card">
      <strong className="qr-title">{link.label}</strong>
      <div className="qr-preview">{preview ? <img src={preview} alt={`QR-код: ${link.label}`} /> : <div className="skeleton qr-skeleton" />}</div>
      <label className="qr-switch" htmlFor={switchId}>
        <span>
          Подпись под кодом
          <span className="small muted">для стойки; для визитки уберите</span>
        </span>
        <input id={switchId} type="checkbox" className="switch" checked={withCaption} onChange={(e) => setWithCaption(e.target.checked)} />
      </label>
      {error && <p className="alert alert-error">{error}</p>}
      {preview && (
        <a className="btn btn-primary btn-block" href={preview} download={`qr-${slug}-${link.id}.png`} data-testid="qr-download">
          <DownloadSimple size={20} weight="bold" aria-hidden /> Скачать PNG
        </a>
      )}
    </div>
  );
}

function PostBlock({ title, text, testId }: { title: string; text: string; testId: string }) {
  return (
    <div className="share-post">
      <h3 className="share-sub">{title}</h3>
      <div className="share-post-card">
        <textarea readOnly value={text} rows={Math.min(14, text.split("\n").length + 1)} data-testid={testId} onFocus={(e) => e.currentTarget.select()} aria-label={title} />
        <CopyButton text={text} label="Скопировать текст" block />
      </div>
    </div>
  );
}

/** Раздел «Поделиться»: ссылки с копированием, QR-коды для печати, готовые тексты постов и подсказки по размещению */
export function ShareTab() {
  const { studio } = useStudioCtx();
  const origin = window.location.origin;
  const now = useMemo(() => new Date(), []);
  const links = shareLinks(studio, origin, now);
  const book = links.find((l) => l.id === "book")!;
  const promos = activePromos(studio, now);
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);

  return (
    <div className="share-layout">
      {local && (
        <p className="share-note" role="note">
          <Info size={20} aria-hidden />
          <span>
            Локальный адрес ({origin}): для клиентов ссылки и QR заработают после публикации сайта, тогда скачайте QR заново.
          </span>
        </p>
      )}

      <section className="share-flat share-links" aria-labelledby="sh-links">
        <h2 id="sh-links" className="share-h">
          Ссылки
        </h2>
        <p className="muted small">Для ВК, 2ГИС, Яндекс Карт и Telegram. Ссылки на акции видны, пока акции действуют.</p>
        {links.map((l) => (
          <div key={l.id} className="share-row" data-testid="share-link">
            <label htmlFor={`sh-${l.id}`}>{l.label}</label>
            <textarea id={`sh-${l.id}`} className="share-url" readOnly rows={2} value={l.url} spellCheck={false} onFocus={(e) => e.currentTarget.select()} />
            <CopyButton text={l.url} testId={`copy-${l.id}`} block />
          </div>
        ))}
      </section>

      <section className="card share-qr" aria-labelledby="sh-qr">
        <h2 id="sh-qr" className="share-h">
          QR-коды для печати
        </h2>
        <p className="muted small">
          Клиент наводит камеру и попадает на запись. Код создаётся в браузере и никуда не отправляется. Перед тиражом проверьте образец камерой.
        </p>
        <div className="qr-grid">
          {links
            .filter((l) => l.qr)
            .map((l) => (
              <QrCard key={l.id} link={l} slug={studio.slug} />
            ))}
        </div>
      </section>

      <section className="share-flat share-posts" aria-labelledby="sh-posts">
        <h2 id="sh-posts" className="share-h">
          Готовые тексты
        </h2>
        <div className="share-post-row">
          <PostBlock title="Пост в группу ВК: «Теперь можно записаться онлайн»" text={bookingPost(studio, book.url)} testId="post-book" />
          {promos.map((p) => (
            <PostBlock key={p.id} title={`Пост про акцию «${p.title}»`} text={promoPost(studio, p, links.find((l) => l.id === `promo-${p.id}`)!.url, now)} testId={`post-promo-${p.id}`} />
          ))}
        </div>
      </section>

      <details className="share-where">
        <summary>
          <h2 className="share-h">Куда поставить ссылку</h2>
          <CaretDown size={20} weight="bold" aria-hidden className="share-caret" />
        </summary>
        <div className="share-where-body">
          <div>
            <h3 className="share-sub">Группа ВКонтакте</h3>
            <ol className="share-steps">
              <li>Опубликуйте пост выше и закрепите его.</li>
              <li>Управление сообществом → «Кнопка действия» → включите её и вставьте ссылку на запись (тип кнопки — переход на сайт или запись, названия в ВК иногда меняются).</li>
              <li>Добавьте ссылку на запись в блок «Ссылки» и в описание группы.</li>
              <li>Под каждым постом про акцию оставляйте ссылку на страницу акции из списка выше, а не «пишите в личку».</li>
            </ol>
          </div>
          <div>
            <h3 className="share-sub">Карточка в 2ГИС и на Яндекс Картах</h3>
            <ol className="share-steps">
              <li>Войдите в кабинет для бизнеса на сайте 2ГИС (для Яндекса — Яндекс Бизнес).</li>
              <li>В карточке организации найдите поле сайта или ссылки на запись и вставьте ссылку на запись. Если отдельной кнопки записи нет, ссылка в поле «Сайт» тоже подойдёт.</li>
              <li>Правки карточки проходят проверку: ссылка появляется не сразу.</li>
            </ol>
          </div>
          <p className="muted small">Названия пунктов в кабинетах 2ГИС и Яндекса меняются, сверяйтесь с подсказками на их страницах.</p>
        </div>
      </details>
    </div>
  );
}
