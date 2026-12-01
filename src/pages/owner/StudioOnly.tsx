import { LockSimple } from "@phosphor-icons/react";
import { formatRub } from "@core/booking.ts";
import { STUDIO_MONTHLY_RUB, type StudioFeature } from "@core/plan.ts";
import { BOKS_URL } from "../../data/platform.ts";

const TEXT: Record<StudioFeature, { title: string; body: string }> = {
  push: {
    title: "Уведомления на телефон — в тарифе «Студия»",
    body: "Новая запись или отмена сразу приходит на телефон, даже когда кабинет закрыт. Пока записи видны только здесь, в кабинете.",
  },
  reminders: {
    title: "Напоминание клиенту — в тарифе «Студия»",
    body: "Клиент добавляет запись в календарь, и телефон напоминает ему за сутки. Меньше клиентов забывают про визит.",
  },
  promos: {
    title: "Акции — в тарифе «Студия»",
    body: "Акции со сроком на главной странице, своя страница и ссылка для каждой акции, учёт записей по акциям.",
  },
  reviews: {
    title: "Просьбы об отзыве — в тарифе «Студия»",
    body: "После визита клиент видит кнопки отзыва на 2ГИС и Яндекс Картах, а у выполненной записи в кабинете — «Попросить отзыв».",
  },
};

/** Заглушка на месте функции «Студии» в кабинете бесплатного тарифа: что даёт функция и как подключить. */
export function StudioOnly({ feature }: { feature: StudioFeature }) {
  const t = TEXT[feature];
  return (
    <section className="card push-card" aria-labelledby={`studio-only-${feature}`} data-testid={`studio-only-${feature}`}>
      <div className="push-card-head">
        <LockSimple size={24} weight="bold" aria-hidden />
        <div>
          <h2 id={`studio-only-${feature}`}>{t.title}</h2>
          <p className="small muted">{t.body}</p>
        </div>
      </div>
      <p className="small" style={{ margin: 0 }}>
        «Студия» — {formatRub(STUDIO_MONTHLY_RUB)} в месяц: без лимита записей и без подписи «Запись через Бокс».{" "}
        <a href={BOKS_URL} target="_blank" rel="noopener">
          Подключить
        </a>
      </p>
    </section>
  );
}
