import { Link } from "react-router";
import { ArrowRight } from "@phosphor-icons/react";
import { activePromos, promoLeftText, promoUntilText } from "@core/promos.ts";
import type { Promo } from "@core/studioSchema.ts";
import { useStudioCtx } from "./StudioLayout.tsx";
import { Reveal } from "./ui.tsx";

export function PromoPriceLine({ promo }: { promo: Pick<Promo, "price" | "oldPrice"> }) {
  if (promo.price === undefined) return null;
  const nf = new Intl.NumberFormat("ru-RU");
  return (
    <p className="promo-price">
      <strong>{nf.format(promo.price)} ₽</strong>
      {promo.oldPrice && <s aria-label={`вместо ${nf.format(promo.oldPrice)} рублей`}>{nf.format(promo.oldPrice)} ₽</s>}
    </p>
  );
}

/** Блок «Акции» на главной: только действующие акции, истёкшие скрываются сами (по часовому поясу студии) */
export function PromoSection({ editorial = false }: { editorial?: boolean }) {
  const { studio, base } = useStudioCtx();
  const now = new Date();
  const promos = activePromos(studio, now);
  if (promos.length === 0) return null;

  const cards = (
    <div className="promo-grid">
      {promos.map((p) => (
        <Link key={p.id} to={`${base}/promo/${p.id}`} className="promo-card" data-testid="promo-card">
          {p.photo && <img className="promo-photo" src={p.photo} alt="" loading="lazy" width={640} height={400} />}
          <div className="promo-body">
            <p className="promo-until">
              <span>{promoUntilText(p)}</span> · {promoLeftText(p, now, studio.timezone)}
            </p>
            <h3>{p.title}</h3>
            {p.description && <p className="promo-text">{p.description}</p>}
            <PromoPriceLine promo={p} />
            <span className="promo-cta">
              Записаться <ArrowRight size={16} weight="bold" aria-hidden />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );

  if (editorial) {
    return (
      <section className="ed-section container" aria-labelledby="promo-title">
        <Reveal className="ed-head">
          <p className="ed-eyebrow">Акции</p>
          <h2 id="promo-title">Выгодно сейчас</h2>
        </Reveal>
        {cards}
      </section>
    );
  }
  return (
    <section className="section" style={{ paddingTop: 0 }} aria-labelledby="promo-title">
      <div className="container">
        <h2 id="promo-title" style={{ marginBottom: 16 }}>
          Акции
        </h2>
        {cards}
      </div>
    </section>
  );
}
