import { Link, useParams } from "react-router";
import { ArrowLeft } from "@phosphor-icons/react";
import { formatDuration, formatPrice } from "@core/booking.ts";
import { isPromoActive, promoLeftText, promoUntilText } from "@core/promos.ts";
import { useStudioCtx } from "../components/StudioLayout.tsx";
import { PromoPriceLine } from "../components/PromoSection.tsx";
import { ContactButtons } from "../components/ui.tsx";

/** Страница акции: срок и кнопка «Записаться» (запись открывается с выбранной услугой и меткой акции) */
export function PromoPage() {
  const { id } = useParams();
  const { studio, base } = useStudioCtx();
  const promo = studio.promos.find((p) => p.id === id);
  const now = new Date();

  if (!promo || !promo.active || !isPromoActive(promo, now, studio.timezone)) {
    return (
      <div className="container promo-page">
        <Link to={base} className="btn btn-ghost" style={{ marginLeft: -12 }}>
          <ArrowLeft size={18} aria-hidden /> На главную
        </Link>
        <h1 style={{ fontSize: "clamp(28px, 6vw, 44px)" }}>{promo ? "Акция закончилась" : "Акция не найдена"}</h1>
        <p className="muted">Но записаться на обычных условиях можно в любой момент.</p>
        <div className="btn-row">
          <Link to={`${base}/zapis`} className="btn btn-primary">
            Записаться
          </Link>
          <ContactButtons studio={studio} size="btn-sm" />
        </div>
      </div>
    );
  }

  const services = studio.services.filter((s) => s.active && s.bookable && promo.serviceIds.includes(s.id));
  const target = services.length === 1 ? `${base}/zapis?service=${services[0].id}&promo=${promo.id}` : `${base}/zapis?promo=${promo.id}`;

  return (
    <div className="container promo-page">
      <Link to={base} className="btn btn-ghost" style={{ marginLeft: -12 }}>
        <ArrowLeft size={18} aria-hidden /> На главную
      </Link>
      {promo.photo && <img className="promo-hero" src={promo.photo} alt="" width={960} height={600} />}
      <p className="promo-until" data-testid="promo-deadline">
        <span>{promoUntilText(promo)}</span> · {promoLeftText(promo, now, studio.timezone)}
      </p>
      <h1 style={{ fontSize: "clamp(30px, 7vw, 52px)" }}>{promo.title}</h1>
      {promo.description && <p className="promo-lead">{promo.description}</p>}
      <PromoPriceLine promo={promo} />
      {services.length > 0 && (
        <section aria-labelledby="promo-services">
          <h2 id="promo-services" style={{ fontSize: 20, marginBottom: 8 }}>
            {services.length === 1 ? "Услуга" : "Услуги по акции"}
          </h2>
          <ul className="promo-services">
            {services.map((s) => (
              <li key={s.id}>
                <span>{s.name}</span>
                <span className="muted small">
                  {formatDuration(s.durationMinutes, s.multiDay)} · {formatPrice(s.price)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="btn-row">
        <Link to={target} className="btn btn-primary" data-testid="promo-book">
          Записаться
        </Link>
      </div>
    </div>
  );
}
