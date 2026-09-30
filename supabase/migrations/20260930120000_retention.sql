-- Срок хранения (политика конфиденциальности, src/data/platform.ts): записи клиентов — 3 года с даты записи,
-- журнал обращений к помощнику (хэши IP для лимитов) — 90 дней. Чистка раз в сутки ночью.

create extension if not exists pg_cron;

create or replace function public.purge_expired() returns void
language sql security definer set search_path = public as $$
  -- оплаты удаляются вместе с записью (on delete cascade)
  delete from public.bookings where starts_at < now() - interval '3 years';
  delete from public.ai_usage where created_at < now() - interval '90 days';
$$;
revoke all on function public.purge_expired() from public, anon, authenticated;

select cron.schedule('purge-expired', '17 3 * * *', 'select public.purge_expired()');
