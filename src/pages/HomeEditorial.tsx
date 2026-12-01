import type { CSSProperties } from "react";
import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, ChatsCircle, Clock, MapPin, Phone } from "@phosphor-icons/react";
import { describeSchedule } from "@core/assistant.ts";
import { formatDuration, formatPrice } from "@core/booking.ts";
import { HERO_SMALL_W, HERO_W } from "@core/studioSchema.ts";
import { priceClass } from "../lib/price.ts";
import { fitVars } from "../lib/brand.ts";
import { PromoSection } from "../components/PromoSection.tsx";
import { useStudioCtx } from "../components/StudioLayout.tsx";
import { ContactButtons, Reveal } from "../components/ui.tsx";

/**
 * Журнальная главная (brand.style = "editorial"): светлая бумага, серифный заголовок, строгая сетка.
 * Только вёрстка и CSS (src/styles/editorial.css): без скриптов и тяжёлых эффектов.
 */
export function HomeEditorial() {
  const { studio, base, openAssistant } = useStudioCtx();
  const schedule = describeSchedule(studio);
  const services = studio.services.filter((s) => s.active);
  const aboutPhoto = studio.about?.photoId ? studio.gallery.find((g) => g.id === studio.about?.photoId) : undefined;
  const works = studio.gallery.filter((g) => g.id !== aboutPhoto?.id);
  const brand = studio.brand;
  const shown = services.slice(0, 10);

  return (
    <>
      <section className="ed-hero container" aria-label={studio.name}>
        <p className="ed-eyebrow ed-hero-eyebrow">
          {studio.city} · {studio.tagline}
        </p>
        <h1 className="fit-type" style={fitVars(studio.name, brand.fonts.heading)}>
          {studio.name}
        </h1>
        <div className="ed-hero-text">
          <p className="ed-lead">{studio.description}</p>
          <div className="ed-actions">
            <Link to={`${base}/zapis`} className="ed-btn">
              Записаться
              <ArrowRight size={18} weight="bold" aria-hidden />
            </Link>
            <a className="ed-link" href={`tel:${studio.contacts.phoneE164}`}>
              <Phone size={16} aria-hidden /> {studio.contacts.phoneDisplay}
            </a>
          </div>
        </div>
        <figure className="ed-hero-photo">
          <img
            src={brand.heroPhoto}
            srcSet={brand.heroPhotoSmall && `${brand.heroPhotoSmall} ${HERO_SMALL_W}w, ${brand.heroPhoto} ${HERO_W}w`}
            sizes={brand.heroPhotoSmall && "(min-width: 900px) 48vw, 100vw"}
            alt=""
            fetchPriority="high"
            width={1100}
            height={1375}
          />
        </figure>
        <dl className="ed-meta">
          <div>
            <dt>
              <MapPin size={14} aria-hidden /> Адрес
            </dt>
            <dd>{studio.address}</dd>
          </div>
          <div>
            <dt>
              <Clock size={14} aria-hidden /> Часы работы
            </dt>
            <dd>{schedule}</dd>
          </div>
        </dl>
      </section>

      <PromoSection editorial />

      <section className="ed-notes" aria-label="Коротко о студии">
        <div className="container ed-notes-grid">
          {studio.infoCards.map((c, i) => (
            <Reveal key={c.title} className="ed-note">
              <span className="ed-num">0{i + 1}</span>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="ed-section ed-split container" aria-labelledby="price-title">
        <Reveal className="ed-head">
          <p className="ed-eyebrow">Прайс</p>
          <h2 id="price-title">Услуги и цены</h2>
          <p className="ed-sub">Выберите услугу, дату и свободное время. Без звонков и регистрации.</p>
        </Reveal>
        <div>
          <Reveal className="ed-list">
            {shown.map((s, i) => (
              <Link key={s.id} className="ed-row" to={s.bookable ? `${base}/zapis?service=${s.id}` : `${base}/uslugi`}>
                <span className="ed-row-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="ed-row-main">
                  <span className="ed-row-name">{s.name}</span>
                  <span className="ed-row-meta">
                    {s.bookable ? formatDuration(s.durationMinutes, s.multiDay) : "Запись по телефону"}
                  </span>
                </span>
                <span className={`ed-row-price ${priceClass(s.price)}`}>{formatPrice(s.price)}</span>
                <ArrowUpRight className="ed-row-arrow" size={18} aria-hidden />
              </Link>
            ))}
          </Reveal>
          {services.length > shown.length && (
            <Link className="ed-link ed-more" to={`${base}/uslugi`}>
              Весь прайс <ArrowRight size={16} aria-hidden />
            </Link>
          )}
        </div>
      </section>

      {studio.about && (
        <section className="ed-section ed-about container" aria-labelledby="about-title">
          {aboutPhoto && (
            <Reveal className="ed-about-photo">
              <img src={aboutPhoto.photo} alt={aboutPhoto.alt || studio.about.title} loading="lazy" decoding="async" />
            </Reveal>
          )}
          <Reveal className="ed-about-text">
            <p className="ed-eyebrow">Студия</p>
            <h2 id="about-title">{studio.about.title}</h2>
            {studio.about.paragraphs.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </Reveal>
        </section>
      )}

      {works.length > 0 && (
        <section className="ed-section container" aria-labelledby="works-title">
          <Reveal className="ed-head">
            <p className="ed-eyebrow">Работы</p>
            <h2 id="works-title">Атмосфера и работы</h2>
          </Reveal>
          <Reveal className="ed-gallery" style={{ "--ed-cols": works.length >= 6 ? 3 : Math.min(works.length, 4) } as CSSProperties}>
            {works.map((g) => (
              <figure key={g.id}>
                <img src={g.photo} alt={g.alt || g.caption} loading="lazy" decoding="async" />
              </figure>
            ))}
          </Reveal>
        </section>
      )}

      <section className="ed-cta" aria-labelledby="cta-title">
        <div className="container ed-cta-inner">
          <h2 id="cta-title">Выберите время, которое удобно вам</h2>
          <p>Свободные окна видно сразу. Запись занимает минуту.</p>
          <Link to={`${base}/zapis`} className="ed-btn ed-btn-light">
            Записаться онлайн
            <ArrowRight size={18} weight="bold" aria-hidden />
          </Link>
        </div>
      </section>

      <section className="ed-section container ed-ask" aria-labelledby="ask-title">
        <Reveal>
          <div className="ed-ask-head">
            <ChatsCircle size={28} weight="duotone" aria-hidden />
            <h2 id="ask-title">Спросите помощника</h2>
          </div>
          <p className="ed-sub">Отвечает по услугам, ценам и свободному времени {studio.shortName}.</p>
          <div className="chip-row" style={{ marginTop: 16 }}>
            {studio.assistant.clientExamples.map((q) => (
              <button key={q} className="chip" onClick={() => openAssistant(q)}>
                {q}
              </button>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="ed-section container ed-contacts" aria-labelledby="contacts-title">
        <Reveal className="ed-head">
          <p className="ed-eyebrow">Контакты</p>
          <h2 id="contacts-title">Как нас найти</h2>
        </Reveal>
        <Reveal className="ed-contact-grid">
          <dl className="ed-contact-list">
            <div>
              <dt>Адрес</dt>
              <dd>
                {studio.city}, {studio.address}
              </dd>
            </div>
            <div>
              <dt>Часы работы</dt>
              <dd>{schedule}</dd>
            </div>
            <div>
              <dt>Телефон</dt>
              <dd>
                <a href={`tel:${studio.contacts.phoneE164}`}>{studio.contacts.phoneDisplay}</a>
              </dd>
            </div>
          </dl>
          <div className="ed-contact-actions">
            <p className="ed-sub">Удобнее голосом? Позвоните или напишите в VK: подберём время и назовём точную цену.</p>
            <ContactButtons studio={studio} route />
          </div>
        </Reveal>
      </section>

      <footer className="ed-footer">
        <p className="container wordmark" aria-hidden>
          <span className="fit-type" style={fitVars(studio.shortName, brand.fonts.heading)}>
            {studio.shortName}
          </span>
        </p>
        <div className="container ed-footer-inner">
          <img src={brand.logo} alt="" width={44} height={44} />
          <span>
            © {studio.name}, {studio.city}
          </span>
          <Link to={`${base}/kabinet`}>Кабинет владельца</Link>
        </div>
      </footer>
    </>
  );
}
