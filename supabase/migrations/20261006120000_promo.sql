-- Акции: метка в записи, по какой акции пришёл клиент. Сам список акций лежит в studios.settings.promos (jsonb).
-- Колонка необязательная — существующие записи не меняются. В метке нет персональных данных, поэтому она в Supabase.

alter table public.bookings add column promo_id text check (promo_id is null or length(promo_id) <= 41);

create index bookings_studio_promo_idx on public.bookings (studio_id, promo_id) where promo_id is not null;

drop function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text, uuid, text);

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
  p_source text default 'online',
  p_contact_ref uuid default null,
  p_phone_hash text default null,
  p_promo_id text default null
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
        customer_name, customer_phone, car, comment, source, idempotency_key, contact_ref, phone_hash, promo_id
      ) values (
        p_studio, v_box, p_service, v_service.name,
        case
          when v_service.price_to is not null then v_service.price_amount || '–' || v_service.price_to || ' ₽'
          when v_service.price_from then 'от ' || v_service.price_amount || ' ₽'
          else v_service.price_amount || ' ₽'
        end,
        p_starts, p_finishes, p_blocked_until,
        p_name, p_phone, p_car, coalesce(p_comment, ''), p_source, p_idempotency_key, p_contact_ref, p_phone_hash, p_promo_id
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

revoke all on function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text, uuid, text, text) from public, anon;
grant execute on function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text, uuid, text, text) to authenticated, service_role;
