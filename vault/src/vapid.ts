/** Ключи Web Push (VAPID): открытый — в приложении, закрытый — только в «сейфе». Создаются один раз в vault:setup. */
import webpush from "web-push";

export function generateVapidKeys(): { publicKey: string; privateKey: string } {
  return webpush.generateVAPIDKeys();
}
