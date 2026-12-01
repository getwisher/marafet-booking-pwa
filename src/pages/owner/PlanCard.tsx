import { useQuery } from "@tanstack/react-query";
import { Gauge } from "@phosphor-icons/react";
import { formatRub } from "@core/booking.ts";
import { countsTowardLimit, FREE_MONTHLY_ONLINE, monthStart, STUDIO_MONTHLY_RUB } from "@core/plan.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { api } from "../../data/index.ts";
import { BOKS_URL } from "../../data/platform.ts";

const MONTH_IN = ["январе", "феврале", "марте", "апреле", "мае", "июне", "июле", "августе", "сентябре", "октябре", "ноябре", "декабре"];

/** Бесплатный тариф: сколько онлайн-записей осталось в этом месяце. У тарифа «Студия» карточки нет. */
export function PlanCard() {
  const { studio } = useStudioCtx();
  const now = new Date();
  const from = monthStart(now, studio.timezone);
  // запись, созданная в этом месяце, стоит не позже конца месяца плюс горизонт записи
  const fromIso = from.toISOString();
  const toIso = new Date(from.getTime() + (32 + studio.booking.horizonDays) * 86_400_000).toISOString();
  const bookings = useQuery({
    queryKey: ["plan-usage", studio.slug, fromIso, toIso],
    queryFn: () => api.listBookings(studio.slug, fromIso, toIso),
    enabled: studio.plan === "free",
  });

  if (studio.plan !== "free" || !bookings.data) return null;

  const used = bookings.data.filter((b) => countsTowardLimit(b, from)).length;
  const left = Math.max(0, FREE_MONTHLY_ONLINE - used);
  const month = MONTH_IN[Number(from.toLocaleString("en-US", { timeZone: studio.timezone, month: "numeric" })) - 1];
  const full = left === 0;

  return (
    <section className="card push-card plan-card" aria-labelledby="plan-title">
      <div className="push-card-head">
        <Gauge size={24} weight="bold" aria-hidden />
        <div>
          <h2 id="plan-title">
            Бесплатный тариф: {Math.min(used, FREE_MONTHLY_ONLINE)} из {FREE_MONTHLY_ONLINE} онлайн-записей в {month}
          </h2>
          <p className="small muted">
            {full
              ? "Лимит на этот месяц исчерпан: новые клиенты видят просьбу позвонить. Записи по телефону вносите вручную, они не ограничены."
              : `Осталось ${left}. Записи, которые вы вносите вручную, и отменённые не считаются. В начале месяца счётчик обнуляется.`}
          </p>
        </div>
      </div>
      <div
        className="plan-meter"
        role="meter"
        aria-label="Израсходовано онлайн-записей"
        aria-valuemin={0}
        aria-valuemax={FREE_MONTHLY_ONLINE}
        aria-valuenow={Math.min(used, FREE_MONTHLY_ONLINE)}
        data-full={full || undefined}
      >
        <span style={{ width: `${Math.min(100, (used / FREE_MONTHLY_ONLINE) * 100)}%` }} />
      </div>
      {(full || left <= 5) && (
        <p className="small" style={{ margin: 0 }}>
          Без ограничений, без подписи «Запись через Бокс», с уведомлениями, акциями и отзывами — тариф «Студия», {formatRub(STUDIO_MONTHLY_RUB)} в месяц.{" "}
          <a href={BOKS_URL} target="_blank" rel="noopener">
            Подключить
          </a>
        </p>
      )}
    </section>
  );
}
