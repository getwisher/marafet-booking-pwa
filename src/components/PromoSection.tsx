import { Link } from "react-router";
import { ArrowRight, Clock } from "@phosphor-icons/react";
import { activePromos, promoDaysLeft, promoLeftText, promoUntilText } from "@core/promos.ts";
import type { Promo } from "@core/studioSchema.ts";
import { useStudioCtx } from "./StudioLayout.tsx";
import { Reveal } from "./ui.tsx";

const nf = new Intl.NumberFormat("ru-RU");

export function PromoPriceLine({ promo }: { promo: Pick<Promo, "price" | "oldPrice"> }) {
  if (promo.price === undefined) return null;
  return (
    <p className="promo-price">
      <strong>{nf.format(promo.price)} ₽</strong>
      {promo.oldPrice && <s aria-label={`вместо ${nf.format(promo.oldPrice)} рублей`}>{nf.format(promo.oldPrice)} ₽</s>}
    </p>
  );
}

/** «Вы экономите 1 250 ₽ (−50%)» — только когда старая цена больше цены по акции */
export function PromoSaving({ promo }: { promo: Pick<Promo, "price" | "oldPrice"> }) {
  if (promo.price === undefined || !promo.oldPrice || promo.oldPrice <= promo.price) return null;
  const diff = promo.oldPrice - promo.price;
  const pct = Math.round((diff / promo.oldPrice) * 100);
  return (
    <p className="promo-saving">
      Вы экономите {nf.format(diff)} ₽{pct > 0 ? ` (−${pct}%)` : ""}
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
    <div className={`promo-grid${promos.length > 1 ? " is-multi" : ""}`}>
      {promos.map((p) => {
        const urgent = promoDaysLeft(p, now, studio.timezone) <= 3;
        return (
          <Link key={p.id} to={`${base}/promo/${p.id}`} className="promo-card" data-testid="promo-card">
            {p.photo && <img className="promo-photo" src={p.photo} alt="" loading="lazy" width={640} height={400} />}
            <div className="promo-body">
              <p className={`promo-until${urgent ? " is-urgent" : ""}`}>
                <Clock size={15} weight="bold" aria-hidden />
                <span>
                  <span className="promo-until-date">{promoUntilText(p)}</span> · {promoLeftText(p, now, studio.timezone)}
                </span>
              </p>
              <h3>{p.title}</h3>
              {p.description && <p className="promo-text">{p.description}</p>}
              <div className="promo-foot">
                <PromoPriceLine promo={p} />
                <span className="promo-cta">
                  Записаться <ArrowRight size={16} weight="bold" aria-hidden />
                </span>
              </div>
            </div>
          </Link>
        );
      })}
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
    <section className="section promo-section" aria-labelledby="promo-title">
      <div className="container">
        <h2 id="promo-title" className="promo-section-title">
          Акции
        </h2>
        {cards}
      </div>
    </section>
  );
}
