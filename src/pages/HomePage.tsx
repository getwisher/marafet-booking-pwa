import { Link } from "react-router";
import { ArrowRight, ChatsCircle, Clock, MapPin, Phone } from "@phosphor-icons/react";
import { describeSchedule } from "@core/assistant.ts";
import { formatDuration, formatPrice } from "@core/booking.ts";
import { priceClass } from "../lib/price.ts";
import { fitVars } from "../lib/brand.ts";
import { HERO_SMALL_W, HERO_W } from "@core/studioSchema.ts";
import { PromoSection } from "../components/PromoSection.tsx";
import { useStudioCtx } from "../components/StudioLayout.tsx";
import { ContactButtons, Reveal } from "../components/ui.tsx";
import { HomeEditorial } from "./HomeEditorial.tsx";

export function HomePage() {
  const { studio, base, openAssistant } = useStudioCtx();
  if (studio.brand.style === "editorial") return <HomeEditorial />;
  const bookable = studio.services.filter((s) => s.active && s.bookable);
  const popular = bookable.slice(0, 5);
  const schedule = describeSchedule(studio);
  const aboutPhoto = studio.about?.photoId ? studio.gallery.find((g) => g.id === studio.about?.photoId) : undefined;
  const galleryItems = studio.gallery.filter((g) => g.id !== aboutPhoto?.id);

  return (
    <>
      <section className="hero" aria-label={studio.name}>
        <img
          className="hero-photo"
          src={studio.brand.heroPhoto}
          srcSet={studio.brand.heroPhotoSmall && `${studio.brand.heroPhotoSmall} ${HERO_SMALL_W}w, ${studio.brand.heroPhoto} ${HERO_W}w`}
          sizes={studio.brand.heroPhotoSmall && "100vw"}
          alt=""
          fetchPriority="high"
        />
        <div className="container hero-content">
          <img className="hero-logo" src={studio.brand.logo} alt={`Логотип ${studio.name}`} width={56} height={56} />
          <p className="kicker">
            {studio.city} · {studio.tagline.split(":")[0]}
          </p>
          <h1 className="fit-type" style={fitVars(studio.name, studio.brand.fonts.heading)}>
            {studio.name}
          </h1>
          <p className="hero-lead">{studio.description}</p>
          <div className="hero-meta">
            <span>
              <MapPin size={16} aria-hidden /> {studio.address}
            </span>
            <span>
              <Clock size={16} aria-hidden /> {schedule}
            </span>
          </div>
          <Link to={`${base}/zapis`} className="hero-cta glass">
            Записаться
            <span className="hero-cta-arrow" aria-hidden>
              <ArrowRight size={22} weight="bold" />
            </span>
          </Link>
          <a className="hero-call" href={`tel:${studio.contacts.phoneE164}`}>
            <Phone size={18} aria-hidden /> Позвонить {studio.contacts.phoneDisplay}
          </a>
        </div>
      </section>

      <section className="section" aria-labelledby="book-title">
        <div className="container">
          <Reveal className="card booking-card">
            <div style={{ display: "grid", gap: 12 }}>
              <h2 id="book-title">Запись в студию</h2>
              <p className="muted">Выберите услугу, дату и свободное время — без звонков и регистрации. Занятое время видно сразу.</p>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <div className="chip-row" aria-label="Популярные услуги">
                {popular.map((s) => (
                  <Link key={s.id} className="chip" to={`${base}/zapis?service=${s.id}`}>
                    {s.name}
                  </Link>
                ))}
              </div>
              <Link to={`${base}/zapis`} className="btn btn-primary btn-block">
                Выбрать время
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <PromoSection />

      <section className="section" style={{ paddingTop: 0 }} aria-label="Коротко о студии">
        <div className="container info-grid">
          {studio.infoCards.map((c, i) => (
            <Reveal key={c.title} className="card info-card">
              <span className="num">0{i + 1}</span>
              <h3>{c.title}</h3>
              <p className="muted">{c.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {studio.about && (
        <section className="section" aria-labelledby="about-title" style={{ paddingTop: 0 }}>
          <div className="container">
            <Reveal className="card about-card">
              {aboutPhoto && <img className="about-photo" src={aboutPhoto.photo} alt={aboutPhoto.alt || studio.about.title} loading="lazy" />}
              <div className="about-text">
                <h2 id="about-title">{studio.about.title}</h2>
                {studio.about.paragraphs.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="price-title" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="section-head">
            <p className="kicker">Цены</p>
            <h2 id="price-title">Услуги и цены</h2>
          </Reveal>
          <Reveal>
            {studio.services
              .filter((s) => s.active)
              .slice(0, 7)
              .map((s) => (
                <div key={s.id} className="price-row">
                  <span className="name">{s.name}</span>
                  <span className={priceClass(s.price)}>{formatPrice(s.price)}</span>
                  <span className="meta">
                    {s.bookable ? (
                      <>
                        <span>{formatDuration(s.durationMinutes, s.multiDay)}</span>
                        <Link to={`${base}/zapis?service=${s.id}`}>Записаться →</Link>
                      </>
                    ) : (
                      <span>Запись по телефону</span>
                    )}
                  </span>
                </div>
              ))}
            <div style={{ marginTop: 20 }}>
              <Link className="btn btn-secondary" to={`${base}/uslugi`}>
                Все услуги и цены
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {galleryItems.length > 0 && (
        <section className="section" aria-labelledby="works-title" style={{ paddingTop: 0 }}>
          <div className="container">
            <Reveal className="section-head">
              <p className="kicker">Работы</p>
              <h2 id="works-title">Фото работ</h2>
            </Reveal>
            <Reveal className="gallery">
              {galleryItems.map((g) => (
                <figure key={g.id}>
                  <img src={g.photo} alt={g.alt || g.caption} loading="lazy" decoding="async" />
                  <figcaption>{g.caption}</figcaption>
                </figure>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="ask-title" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="card" >
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <ChatsCircle size={32} weight="duotone" color="var(--accent)" aria-hidden />
                <h2 id="ask-title" style={{ fontSize: "clamp(22px, 4vw, 32px)" }}>
                  Спросите помощника
                </h2>
              </div>
              <p className="muted">Отвечает по услугам, ценам и свободному времени {studio.shortName}.</p>
              <div className="chip-row">
                {studio.assistant.clientExamples.map((q) => (
                  <button key={q} className="chip" onClick={() => openAssistant(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section" aria-labelledby="contacts-title" style={{ paddingTop: 0 }}>
        <div className="container contacts">
          <Reveal>
            <div className="section-head">
              <p className="kicker">Контакты</p>
              <h2 id="contacts-title">{studio.address}</h2>
            </div>
            <div className="contact-list">
              <div className="contact-item">
                <MapPin size={22} aria-hidden />
                <div>
                  <strong>Адрес</strong>
                  <p className="muted">
                    {studio.city}, {studio.address}
                  </p>
                </div>
              </div>
              <div className="contact-item">
                <Clock size={22} aria-hidden />
                <div>
                  <strong>Время работы</strong>
                  <p className="muted">{schedule}</p>
                </div>
              </div>
              <div className="contact-item">
                <Phone size={22} aria-hidden />
                <div>
                  <strong>Телефон</strong>
                  <p>
                    <a href={`tel:${studio.contacts.phoneE164}`}>{studio.contacts.phoneDisplay}</a>
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal className="card" >
            <div style={{ display: "grid", gap: 16 }}>
              <h3>Удобнее голосом?</h3>
              <p className="muted">Позвоните или напишите в VK — подберём время и назовём точную цену.</p>
              <ContactButtons studio={studio} route />
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="footer">
        <p className="container wordmark" aria-hidden>
          <span className="fit-type" style={fitVars(studio.shortName, studio.brand.fonts.heading)}>
            {studio.shortName}
          </span>
        </p>
        <div className="container" style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "space-between" }}>
          <span>
            © {studio.name}, {studio.city}
          </span>
          <Link to={`${base}/kabinet`}>Кабинет владельца</Link>
        </div>
      </footer>
    </>
  );
}
