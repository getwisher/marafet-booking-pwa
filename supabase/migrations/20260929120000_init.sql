-- Приложение записи для детейлинг-студий: схема, права (RLS), неделимое создание записи.
-- Каждая строка принадлежит студии (studio_id); владелец видит и меняет только свою студию.

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- студии

create table public.studios (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,40}$'),
  -- sample — образец (типовые график/боксы), ready — данные подтверждены студией
  status text not null default 'sample' check (status in ('sample', 'ready')),
  -- false — студия скрыта (ещё не прошла проверку настроек)
  published boolean not null default false,
  timezone text not null default 'Asia/Yekaterinburg',
  -- всё публичное: название, адрес, контакты, бренд, карточки, график, правила записи, помощник, PWA
  settings jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.studio_members (
  studio_id uuid not null references public.studios (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  primary key (studio_id, user_id)
);
create index studio_members_user_idx on public.studio_members (user_id);

create table public.boxes (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  key text not null,
  name text not null,
  active boolean not null default true,
  sort int not null default 0,
  unique (studio_id, key),
  unique (id, studio_id)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  key text not null,
  name text not null check (length(name) between 2 and 80),
  category text not null default 'Услуги',
  description text not null default '',
  price_amount int not null check (price_amount >= 0),
  price_to int check (price_to is null or price_to > price_amount),
  price_from boolean not null default false,
  duration_minutes int not null check (duration_minutes between 15 and 7200),
  multi_day boolean not null default false,
  bookable boolean not null default true,
  active boolean not null default true,
  sort int not null default 0,
  unique (studio_id, key),
  unique (id, studio_id)
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  key text not null,
  photo_url text not null,
  caption text not null default '',
  alt text not null default '',
  sort int not null default 0,
  updated_at timestamptz not null default now(),
  unique (studio_id, key)
);

-- ---------------------------------------------------------------- записи и оплаты

create type public.booking_status as enum ('booked', 'arrived', 'done', 'cancelled', 'no_show');

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  box_id uuid not null,
  service_id uuid not null,
  service_name text not null,
  price_text text not null,
  starts_at timestamptz not null,
  finishes_at timestamptz not null,
  -- конец занятости бокса: окончание работы + подготовка к следующей машине
  blocked_until timestamptz not null,
  during tstzrange generated always as (tstzrange(starts_at, blocked_until, '[)')) stored,
  status public.booking_status not null default 'booked',
  customer_name text not null check (length(customer_name) between 2 and 60),
  customer_phone text not null check (customer_phone ~ '^\+\d{10,15}$'),
  car text not null check (length(car) between 2 and 80),
  comment text not null default '' check (length(comment) <= 300),
  source text not null default 'online' check (source in ('online', 'manual')),
  -- повторное «Подтвердить» с тем же ключом возвращает ту же запись
  idempotency_key uuid,
  -- секрет клиента для просмотра и отмены без регистрации
  access_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_box_fk foreign key (box_id, studio_id) references public.boxes (id, studio_id),
  constraint bookings_service_fk foreign key (service_id, studio_id) references public.services (id, studio_id),
  constraint bookings_time_ok check (starts_at < finishes_at and finishes_at <= blocked_until),
  constraint bookings_idempotency unique (studio_id, idempotency_key),
  -- главная защита от двойной брони: у одного бокса занятость активных записей не пересекается,
  -- даже если два запроса пришли одновременно
  constraint bookings_no_overlap exclude using gist (box_id with =, during with &&)
    where (status in ('booked', 'arrived'))
);
create index bookings_studio_start_idx on public.bookings (studio_id, starts_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind text not null check (kind in ('payment', 'refund')),
  amount int not null check (amount > 0 and amount <= 10000000),
  method text not null default 'cash' check (method in ('cash', 'card', 'transfer')),
  note text check (note is null or length(note) <= 200),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index payments_studio_created_idx on public.payments (studio_id, created_at);

-- Учёт обращений к модели: лимит частоты и дневной бюджет токенов (пишут только серверные функции).
create table public.ai_usage (
  id bigint generated always as identity primary key,
  studio_id uuid not null references public.studios (id) on delete cascade,
  scope text not null check (scope in ('client', 'owner', 'booking')),
  client_key text not null,
  tokens int not null default 0,
  created_at timestamptz not null default now()
);
create index ai_usage_lookup_idx on public.ai_usage (studio_id, scope, created_at);

-- ---------------------------------------------------------------- служебное

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger studios_touch before update on public.studios for each row execute function public.touch_updated_at();
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();
create trigger gallery_touch before update on public.gallery_items for each row execute function public.touch_updated_at();

-- Оплата должна относиться к записи той же студии.
create or replace function public.payments_check_studio() returns trigger
language plpgsql as $$
begin
  if not exists (select 1 from public.bookings b where b.id = new.booking_id and b.studio_id = new.studio_id) then
    raise exception 'booking does not belong to studio';
  end if;
  return new;
end $$;
create trigger payments_check before insert or update on public.payments for each row execute function public.payments_check_studio();

create or replace function public.is_studio_member(p_studio uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.studio_members m where m.studio_id = p_studio and m.user_id = auth.uid());
$$;
revoke all on function public.is_studio_member(uuid) from public;
grant execute on function public.is_studio_member(uuid) to anon, authenticated, service_role;

create or replace function public.is_public_studio(p_studio uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.studios s where s.id = p_studio and s.published);
$$;
grant execute on function public.is_public_studio(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------- RLS

alter table public.studios enable row level security;
alter table public.studio_members enable row level security;
alter table public.boxes enable row level security;
alter table public.services enable row level security;
alter table public.gallery_items enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.ai_usage enable row level security;

-- Публичная витрина: опубликованные студии, их услуги, боксы (имена), фото работ.
create policy studios_read on public.studios for select using (published or public.is_studio_member(id));
create policy studios_owner_update on public.studios for update
  using (public.is_studio_member(id)) with check (public.is_studio_member(id));

create policy members_read_own on public.studio_members for select using (user_id = auth.uid());

create policy boxes_read on public.boxes for select using (public.is_public_studio(studio_id) or public.is_studio_member(studio_id));
create policy boxes_owner_write on public.boxes for all
  using (public.is_studio_member(studio_id)) with check (public.is_studio_member(studio_id));

create policy services_read on public.services for select using (public.is_public_studio(studio_id) or public.is_studio_member(studio_id));
create policy services_owner_write on public.services for all
  using (public.is_studio_member(studio_id)) with check (public.is_studio_member(studio_id));

create policy gallery_read on public.gallery_items for select using (public.is_public_studio(studio_id) or public.is_studio_member(studio_id));
create policy gallery_owner_write on public.gallery_items for all
  using (public.is_studio_member(studio_id)) with check (public.is_studio_member(studio_id));

-- Записи и оплаты: только владелец своей студии. Клиенты — через серверные функции.
create policy bookings_owner_all on public.bookings for all
  using (public.is_studio_member(studio_id)) with check (public.is_studio_member(studio_id));

create policy payments_owner_read on public.payments for select using (public.is_studio_member(studio_id));
create policy payments_owner_insert on public.payments for insert with check (public.is_studio_member(studio_id));

-- ai_usage: политик нет — доступ только у service_role (серверные функции).

-- Владелец не может сменить slug/статус/публикацию своей студии — только настройки.
create or replace function public.studios_guard() returns trigger
language plpgsql as $$
begin
  if auth.role() <> 'service_role' and (new.slug <> old.slug or new.status <> old.status or new.published <> old.published) then
    raise exception 'slug/status/published меняются только командой studio:publish';
  end if;
  return new;
end $$;
create trigger studios_guard before update on public.studios for each row execute function public.studios_guard();

-- ---------------------------------------------------------------- неделимое создание записи

-- Пробует боксы по очереди; пересечение с другой записью ловит exclusion constraint.
-- Повтор с тем же ключом идемпотентности возвращает уже созданную запись.
create or replace function public.create_booking(
  p_studio uuid,
  p_service uuid,
  p_box_ids uuid[],
  p_starts timestamptz,
  p_finishes timestamptz,
  p_blocked_until timestamptz,
  p_name text,
  p_phone text,
  p_car text,
  p_comment text,
  p_idempotency_key uuid,
  p_source text default 'online'
) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v public.bookings;
  v_service public.services;
  v_box uuid;
begin
  if auth.role() <> 'service_role' and not public.is_studio_member(p_studio) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_idempotency_key is not null then
    select * into v from public.bookings where studio_id = p_studio and idempotency_key = p_idempotency_key;
    if found then
      return v;
    end if;
  end if;

  select * into v_service from public.services where id = p_service and studio_id = p_studio and active;
  if not found then
    raise exception 'service_not_found' using errcode = 'P0002';
  end if;

  foreach v_box in array p_box_ids loop
    if not exists (select 1 from public.boxes where id = v_box and studio_id = p_studio and active) then
      continue;
    end if;
    begin
      insert into public.bookings (
        studio_id, box_id, service_id, service_name, price_text, starts_at, finishes_at, blocked_until,
        customer_name, customer_phone, car, comment, source, idempotency_key
      ) values (
        p_studio, v_box, p_service, v_service.name,
        case
          when v_service.price_to is not null then v_service.price_amount || '–' || v_service.price_to || ' ₽'
          when v_service.price_from then 'от ' || v_service.price_amount || ' ₽'
          else v_service.price_amount || ' ₽'
        end,
        p_starts, p_finishes, p_blocked_until,
        p_name, p_phone, p_car, coalesce(p_comment, ''), p_source, p_idempotency_key
      ) returning * into v;
      return v;
    exception
      when exclusion_violation then
        null; -- бокс занят — пробуем следующий
      when unique_violation then
        -- одновременный повтор с тем же ключом: вернуть запись, созданную первым запросом
        select * into v from public.bookings where studio_id = p_studio and idempotency_key = p_idempotency_key;
        if found then
          return v;
        end if;
        raise;
    end;
  end loop;

  raise exception 'slot_taken' using errcode = 'P0001', hint = 'Это время уже занято';
end $$;

revoke all on function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text) from public, anon;
grant execute on function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------- фото (Storage)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-media', 'studio-media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- путь файла: <studio_id>/<...>
create policy studio_media_read on storage.objects for select using (bucket_id = 'studio-media');
create policy studio_media_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'studio-media' and public.is_studio_member(((storage.foldername(name))[1])::uuid));
create policy studio_media_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'studio-media' and public.is_studio_member(((storage.foldername(name))[1])::uuid));
create policy studio_media_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'studio-media' and public.is_studio_member(((storage.foldername(name))[1])::uuid));
