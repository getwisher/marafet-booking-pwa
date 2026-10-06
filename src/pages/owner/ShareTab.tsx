import { useEffect, useMemo, useState } from "react";
import { activePromos } from "@core/promos.ts";
import { bookingPost, promoPost, shareLinks, type ShareLink } from "../../lib/share.ts";
import { qrPng } from "../../lib/qr.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // запасной путь: старые браузеры и страницы без https
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function CopyButton({ text, label = "Скопировать", testId }: { text: string; label?: string; testId?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button type="button" className="btn btn-secondary btn-sm" data-testid={testId} onClick={async () => setState((await copyText(text)) ? "ok" : "fail")} aria-live="polite">
      {state === "ok" ? "Скопировано ✓" : state === "fail" ? "Не вышло, выделите вручную" : label}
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

  return (
    <div className="qr-card" data-testid="qr-card">
      <div className="qr-preview">
        {preview ? <img src={preview} alt={`QR-код: ${link.label}`} width={160} /> : <div className="skeleton" style={{ width: 160, height: 160 }} />}
      </div>
      <div className="qr-actions">
        <strong>{link.label}</strong>
        <label className="check">
          <input type="checkbox" checked={withCaption} onChange={(e) => setWithCaption(e.target.checked)} /> с подписью (для стойки; для визитки уберите)
        </label>
        {error && <p className="alert alert-error">{error}</p>}
        {preview && (
          <a className="btn btn-primary btn-sm" href={preview} download={`qr-${slug}-${link.id}.png`} data-testid="qr-download">
            Скачать PNG
          </a>
        )}
      </div>
    </div>
  );
}

function PostBlock({ title, text, testId }: { title: string; text: string; testId: string }) {
  return (
    <div className="share-post">
      <h3 style={{ fontSize: 16 }}>{title}</h3>
      <textarea readOnly value={text} rows={Math.min(12, text.split("\n").length + 1)} data-testid={testId} onFocus={(e) => e.currentTarget.select()} aria-label={title} />
      <div className="btn-row">
        <CopyButton text={text} label="Скопировать текст" />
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
    <div style={{ display: "grid", gap: 24, maxWidth: 820 }}>
      {local && (
        <div className="alert alert-ok" role="note">
          Сейчас приложение открыто на локальном адресе ({origin}). Ссылки и QR-коды ниже заработают для клиентов только после публикации сайта на настоящем адресе. Тогда откройте этот раздел
          снова и скачайте QR-коды заново.
        </div>
      )}

      <section className="card form-grid" aria-labelledby="sh-links">
        <h2 id="sh-links" style={{ fontSize: 20 }}>
          Ссылки
        </h2>
        <p className="muted small">Ссылку на запись удобно ставить в ВК, 2ГИС, Яндекс Карты, Telegram и в подпись к фото работ. Акции появляются здесь, пока они действуют.</p>
        {links.map((l) => (
          <div key={l.id} className="share-row" data-testid="share-link">
            <label htmlFor={`sh-${l.id}`}>{l.label}</label>
            <div className="share-field">
              <input id={`sh-${l.id}`} readOnly value={l.url} onFocus={(e) => e.currentTarget.select()} />
              <CopyButton text={l.url} testId={`copy-${l.id}`} />
            </div>
          </div>
        ))}
      </section>

      <section className="card form-grid" aria-labelledby="sh-qr">
        <h2 id="sh-qr" style={{ fontSize: 20 }}>
          QR-коды для печати
        </h2>
        <p className="muted small">
          Распечатайте и поставьте на стойку, положите в пакет с чеком или добавьте на визитку: клиент наводит камеру и сразу попадает на запись. Код создаётся в вашем браузере и никуда не
          отправляется. Перед тиражом проверьте печатный образец камерой телефона.
        </p>
        <div className="qr-grid">
          {links
            .filter((l) => l.qr)
            .map((l) => (
              <QrCard key={l.id} link={l} slug={studio.slug} />
            ))}
        </div>
      </section>

      <section className="card form-grid" aria-labelledby="sh-posts">
        <h2 id="sh-posts" style={{ fontSize: 20 }}>
          Готовые тексты
        </h2>
        <PostBlock title="Пост в группу ВК: «Теперь можно записаться онлайн»" text={bookingPost(studio, book.url)} testId="post-book" />
        {promos.map((p) => (
          <PostBlock key={p.id} title={`Пост про акцию «${p.title}»`} text={promoPost(studio, p, links.find((l) => l.id === `promo-${p.id}`)!.url, now)} testId={`post-promo-${p.id}`} />
        ))}
      </section>

      <section className="card" aria-labelledby="sh-where" style={{ display: "grid", gap: 12 }}>
        <h2 id="sh-where" style={{ fontSize: 20 }}>
          Куда поставить ссылку
        </h2>
        <div>
          <h3 style={{ fontSize: 16 }}>Группа ВКонтакте</h3>
          <ol className="share-steps">
            <li>Опубликуйте пост выше и закрепите его.</li>
            <li>Управление сообществом → «Кнопка действия» → включите её и вставьте ссылку на запись (тип кнопки — переход на сайт или запись, названия в ВК иногда меняются).</li>
            <li>Добавьте ссылку на запись в блок «Ссылки» и в описание группы.</li>
            <li>Под каждым постом про акцию оставляйте ссылку на страницу акции из списка выше, а не «пишите в личку».</li>
          </ol>
        </div>
        <div>
          <h3 style={{ fontSize: 16 }}>Карточка в 2ГИС и на Яндекс Картах</h3>
          <ol className="share-steps">
            <li>Войдите в кабинет для бизнеса на сайте 2ГИС (для Яндекса — Яндекс Бизнес).</li>
            <li>В карточке организации найдите поле сайта или ссылки на запись и вставьте ссылку на запись. Если отдельной кнопки записи нет, ссылка в поле «Сайт» тоже подойдёт.</li>
            <li>Правки карточки проходят проверку: ссылка появляется не сразу.</li>
          </ol>
          <p className="muted small">Названия пунктов в кабинетах 2ГИС и Яндекса меняются, сверяйтесь с подсказками на их страницах.</p>
        </div>
      </section>
    </div>
  );
}
