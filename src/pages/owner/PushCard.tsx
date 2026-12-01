import { useEffect, useState } from "react";
import { BellRinging, BellSlash } from "@phosphor-icons/react";
import { hasFeature } from "@core/plan.ts";
import { useStudioCtx } from "../../components/StudioLayout.tsx";
import { api } from "../../data/index.ts";
import { currentSubscription, pushSupport, subscribePush } from "../../lib/push.ts";
import { StudioOnly } from "./StudioOnly.tsx";

type State = "loading" | "off" | "on" | "denied" | "ios-install" | "unsupported";

/** «Уведомления на этот телефон»: новые записи и отмены приходят как push, даже когда приложение закрыто. Только в «Студии». */
export function PushCard() {
  const { studio } = useStudioCtx();
  return hasFeature(studio.plan, "push") ? <PushSettings /> : <StudioOnly feature="push" />;
}

function PushSettings() {
  const { studio } = useStudioCtx();
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const support = pushSupport();
    if (support !== "ok") return setState(support);
    if (Notification.permission === "denied") return setState("denied");
    currentSubscription()
      .then((s) => setState(s ? "on" : "off"))
      .catch(() => setState("off"));
  }, []);

  if (!api.pushKey || state === "loading") return null;

  async function run(fn: () => Promise<string>) {
    setBusy(true);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Не получилось" });
    } finally {
      setBusy(false);
    }
  }

  const enable = () =>
    run(async () => {
      const sub = await subscribePush(api.pushKey!);
      await api.pushSubscribe(studio.slug, sub.toJSON());
      setState("on");
      const sent = await api.pushTest(studio.slug, sub.endpoint).catch(() => 0);
      return sent ? "Готово — проверочное уведомление уже на телефоне." : "Уведомления включены.";
    });

  const disable = () =>
    run(async () => {
      const sub = await currentSubscription();
      if (sub) {
        await api.pushUnsubscribe(studio.slug, sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
      return "Уведомления на этом телефоне выключены.";
    });

  const test = () =>
    run(async () => {
      const sub = await currentSubscription();
      if (!sub) throw new Error("Этот телефон не подписан — включите уведомления заново.");
      const sent = await api.pushTest(studio.slug, sub.endpoint);
      return sent ? "Отправили проверочное уведомление." : "Не удалось доставить — выключите и включите уведомления снова.";
    });

  return (
    <section className="card push-card" aria-labelledby="push-title">
      <div className="push-card-head">
        {state === "on" ? <BellRinging size={24} weight="bold" aria-hidden /> : <BellSlash size={24} weight="bold" aria-hidden />}
        <div>
          <h2 id="push-title">Уведомления на этот телефон</h2>
          <p className="small muted">
            {state === "on" && "Включены: новые записи и отмены приходят сразу, даже когда приложение закрыто."}
            {state === "off" && "Новые записи и отмены — сразу на телефон. Имя и телефон клиента смотрите в кабинете."}
            {state === "denied" && "Уведомления запрещены в настройках браузера — разрешите их для этого сайта и обновите страницу."}
            {state === "ios-install" &&
              "На iPhone уведомления работают, когда кабинет открыт с экрана «Домой»: «Поделиться» → «На экран „Домой“», затем откройте его оттуда."}
            {state === "unsupported" && "Этот браузер не умеет уведомления. Откройте кабинет в Chrome или Яндекс Браузере."}
          </p>
        </div>
      </div>
      {(state === "off" || state === "on") && (
        <div className="btn-row">
          {state === "off" && (
            <button className="btn btn-primary btn-sm" onClick={enable} disabled={busy}>
              Включить уведомления
            </button>
          )}
          {state === "on" && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={test} disabled={busy}>
                Проверить
              </button>
              <button className="btn btn-ghost btn-sm" onClick={disable} disabled={busy}>
                Выключить
              </button>
            </>
          )}
        </div>
      )}
      {msg && (
        <p className={`small ${msg.ok ? "muted" : "alert alert-error"}`} role={msg.ok ? "status" : "alert"} style={{ margin: 0 }}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
