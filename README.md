# Онлайн-запись для детейлинг-студий (PWA)

![React](https://img.shields.io/badge/React-149ECA?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white)
![Playwright](https://img.shields.io/badge/e2e-Playwright-2EAD33?logo=playwright&logoColor=white)

Ссылка вида `/s/<студия>/`: клиент записывается без регистрации, владелец ведёт записи в кабинете `/s/<студия>/kabinet`.
ТЗ — `SPEC.md`. Первая студия — МАРАФЕТ_45 (`tenants/marafet45/`, статус «образец»).

## Запуск локально

```bash
npx pnpm@9 install
npx pnpm@9 dev                  # http://127.0.0.1:5180/s/marafet45/ — тестовые данные в браузере (memory)
npx vite --mode supabase --port 5183   # то же, но с облачной базой (ключи в .env.local)
```

Вход владельца в тестовом режиме — из `.env.development`. В облаке — `.secrets/owner-<студия>.txt` (не коммитится).

## Проверки

```bash
npx pnpm@9 typecheck && npx pnpm@9 lint && npx pnpm@9 test   # tsc, eslint, Vitest (+ миграции на PGlite)
npx pnpm@9 build
npx playwright test                                           # телефон 390 px, компьютер 1440 px, PWA
CLOUD=1 npx playwright test --project=cloud                   # интерфейс против облака (нужен vite --mode supabase на 5183)
node scripts/live-check.ts                                    # серверные функции, гонка записей, RLS, кабинет
```

## Новая студия (без изменения кода)

1. `npx pnpm@9 studio:new <имя> "<Название>"` — папка `tenants/<имя>/` из шаблона.
2. Заполнить `tenants/<имя>/studio.ts`: название, адрес, телефон, VK, цены (только из прайса студии), график, боксы,
   длительности, цвета, три карточки. Положить логотип (квадрат 512 px) и фото в папку.
3. `npx pnpm@9 studio:check <имя>` — схема, файлы, контраст цветов WCAG AA.
4. `npx pnpm@9 studio:publish <имя>` — загрузить в Supabase (нужен `.env.local` с `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY`).
5. `npx pnpm@9 studio:owner <имя> [логин]` — создать владельца или сбросить пароль (логин по умолчанию = имя студии; вход по логину, почта не нужна); пароль — в `.secrets/owner-<имя>.txt`.
6. После публикации сайта: `npx pnpm@9 studio:verify-url https://<домен>/s/<имя>/`.

Пока в файле `status: "sample"`, студия показывается с плашкой «Образец». После того как студия подтвердит график и боксы —
`status: "ready"` и повторить `studio:publish` (он перезаписывает услуги/боксы/фото из файла).

## Устройство

- `supabase/functions/_shared/core/` — общий чистый код: схема настроек, расчёт окон (`slots.ts`), помощники, записи.
  Используется интерфейсом, командами и серверными функциями.
- `supabase/migrations/` — таблицы, RLS по `studio_id`, `create_booking` (неделимая запись: exclusion constraint по
  `tstzrange` на бокс + ключ идемпотентности).
- `supabase/functions/` — `slots`, `book`, `my-booking`, `assistant`, `owner-assistant` (Deno).
- `src/data/` — слой данных: `memoryApi` (тест, localStorage) и `supabaseApi`; переключается `VITE_DATA_MODE`.
- ИИ: секреты функций `OPENAI_API_KEY`, `OPENAI_MODEL` (по умолчанию gpt-4.1-mini), лимиты `AI_CLIENT_PER_10MIN`,
  `AI_OWNER_PER_10MIN`, `AI_DAILY_TOKENS_PER_STUDIO`, `BOOKING_PER_10MIN`. Без ключа — запасной режим по реальным данным.
