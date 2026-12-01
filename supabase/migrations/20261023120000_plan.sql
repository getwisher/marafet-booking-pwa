-- Тарифы: free — до 30 онлайн-записей в месяц (проверяет функция book) и подпись «Запись через Бокс»;
-- studio — без ограничений. Тариф хранится отдельной колонкой, а не в settings: settings владелец правит сам,
-- а тариф меняет только studio:publish (service_role) — так же, как slug/status/published.
alter table public.studios
  add column plan text not null default 'free' check (plan in ('free', 'studio'));

create or replace function public.studios_guard() returns trigger
language plpgsql as $$
begin
  if auth.role() <> 'service_role'
     and (new.slug <> old.slug or new.status <> old.status or new.published <> old.published or new.plan <> old.plan) then
    raise exception 'slug/status/published/plan меняются только командой studio:publish';
  end if;
  return new;
end $$;

-- Подсчёт расходованного лимита: онлайн-записи студии с начала месяца
create index if not exists bookings_studio_source_created on public.bookings (studio_id, source, created_at);
