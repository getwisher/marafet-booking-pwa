/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: "memory" | "supabase";
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** адрес «сейфа» контактов в Yandex Cloud (РФ); без него контакты пишутся в Supabase как раньше */
  readonly VITE_VAULT_URL?: string;
  /** открытый ключ push-уведомлений (VAPID) — создаёт vault:setup */
  readonly VITE_VAPID_PUBLIC_KEY?: string;
  /** страница сервиса для владельцев (ссылка подписи «Запись через Бокс» у бесплатного тарифа) */
  readonly VITE_BOKS_URL?: string;
  readonly VITE_DEMO_OWNER_LOGIN?: string;
  readonly VITE_DEMO_OWNER_PASSWORD?: string;
}
