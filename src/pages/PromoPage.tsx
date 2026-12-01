import { Link, useParams } from "react-router";
import { ArrowLeft, ArrowRight, Clock } from "@phosphor-icons/react";
import { formatDuration, formatPrice } from "@core/booking.ts";
import { activePromos, promoDaysLeft, promoLeftText, promoUntilText } from "@core/promos.ts";
import { useStudioCtx } from "../components/StudioLayout.tsx";
import { PromoPriceLine, PromoSaving } from "../components/PromoSection.tsx";
import { ContactButtons } from "../components/ui.tsx";

/** Страница акции: срок и кнопка «Записаться» (запись открывается с выбранной услугой и меткой акции) */
export function PromoPage() {
  const { id } = useParams();
  const { studio, base } = useStudioCtx();
  const now = new Date();
  const promo = activePromos(studio, now).find((p) => p.id === id);
  const ended = !promo && studio.plan === "studio" && studio.promos.some((p) => p.id === id);

  if (!promo) {
    return (
      <div className="container promo-page">
        <Link to={base} className="btn btn-ghost promo-back">
          <ArrowLeft size={18} aria-hidden /> На главную
        </Link>
        <h1 className="promo-page-title">{ended ? "Акция закончилась" : "Акция не найдена"}</h1>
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
  const urgent = promoDaysLeft(promo, now, studio.timezone) <= 3;
  const photo = promo.photo ?? studio.brand.heroPhotoSmall ?? studio.brand.heroPhoto;

  return (
    <div className="container promo-page">
      <Link to={base} className="btn btn-ghost promo-back">
        <ArrowLeft size={18} aria-hidden /> На главную
      </Link>
      {photo && <img className="promo-hero" src={photo} alt="" width={960} height={540} />}
      <p className={`promo-chip${urgent ? " is-urgent" : ""}`} data-testid="promo-deadline">
        <Clock size={16} weight="bold" aria-hidden />
        <span>{promoUntilText(promo)}</span> · {promoLeftText(promo, now, studio.timezone)}
      </p>
      <h1 className="promo-page-title">{promo.title}</h1>
      {promo.description && <p className="promo-lead">{promo.description}</p>}
      {promo.price !== undefined && (
        <div className="promo-offer">
          <PromoPriceLine promo={promo} />
          <PromoSaving promo={promo} />
        </div>
      )}
      {services.length > 0 && (
        <section aria-labelledby={services.length > 1 ? "promo-services" : undefined} aria-label={services.length === 1 ? "Услуга по акции" : undefined}>
          {services.length > 1 && (
            <h2 id="promo-services" className="promo-services-title">
              Услуги по акции
            </h2>
          )}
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
      <div className="promo-book-bar">
        <Link to={target} className="btn btn-primary btn-block" data-testid="promo-book">
          Записаться по акции <ArrowRight size={18} weight="bold" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
