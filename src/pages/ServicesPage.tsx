import { priceClass } from "../lib/price.ts";
import { Link } from "react-router";
import { formatDuration, formatPrice } from "@core/booking.ts";
import { useStudioCtx } from "../components/StudioLayout.tsx";
import { ContactButtons, Reveal } from "../components/ui.tsx";

export function ServicesPage() {
  const { studio, base } = useStudioCtx();
  const active = studio.services.filter((s) => s.active);
  const categories = [...new Set(active.map((s) => s.category))];
  return (
    <div className="container">
      <div className="page-head">
        <p className="kicker">Прайс</p>
        <h1 style={{ fontSize: "clamp(34px, 7vw, 60px)" }}>Услуги и цены</h1>
        {studio.booking.rules.map((r) => (
          <p key={r} className="muted">
            {r}
          </p>
        ))}
      </div>
      <div style={{ marginTop: 24 }}>
        {categories.map((cat) => (
          <Reveal key={cat} className="price-group">
            <h3>{cat}</h3>
            {active
              .filter((s) => s.category === cat)
              .map((s) => (
                <div key={s.id} className="price-row">
                  <span className="name">{s.name}</span>
                  <span className={priceClass(s.price)}>{formatPrice(s.price)}</span>
                  {s.description && <span className="desc">{s.description}</span>}
                  <span className="meta">
                    {s.bookable ? (
                      <>
                        <span>Время работы: {formatDuration(s.durationMinutes, s.multiDay)}</span>
                        <Link to={`${base}/zapis?service=${s.id}`} aria-label={`Записаться: ${s.name}`}>
                          Записаться →
                        </Link>
                      </>
                    ) : (
                      <span>Запись по телефону</span>
                    )}
                  </span>
                </div>
              ))}
          </Reveal>
        ))}
      </div>
      <div className="section" style={{ display: "grid", gap: 12 }}>
        <p className="muted">Не нашли нужное или хотите уточнить цену?</p>
        <ContactButtons studio={studio} />
      </div>
    </div>
  );
}
