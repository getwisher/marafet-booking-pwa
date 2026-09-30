-- «Сейф» контактов в РФ (Yandex Cloud): запись в Supabase может быть без имени и телефона —
-- тогда в ней ссылка contact_ref на контакт в «сейфе» и хэш телефона для лимита «N записей на номер».
-- Старые записи с контактами продолжают работать (переносятся в «сейф» отдельной командой).

alter table public.bookings
  add column contact_ref uuid unique,
  add column phone_hash text check (phone_hash is null or phone_hash ~ '^[0-9a-f]{40}$'),
  alter column customer_name drop not null,
  alter column customer_phone drop not null,
  add constraint bookings_contact_present check (contact_ref is not null or (customer_name is not null and customer_phone is not null));

create index bookings_studio_phone_hash_idx on public.bookings (studio_id, phone_hash) where phone_hash is not null;

drop function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text);

-- Пробует боксы по очереди; пересечение с другой записью ловит exclusion constraint.
-- Повтор с тем же ключом идемпотентности возвращает уже созданную запись.
-- Контакты: либо p_name + p_phone (без «сейфа»), либо p_contact_ref (+ p_phone_hash).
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
  p_phone_hash text default null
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
        customer_name, customer_phone, car, comment, source, idempotency_key, contact_ref, phone_hash
      ) values (
        p_studio, v_box, p_service, v_service.name,
        case
          when v_service.price_to is not null then v_service.price_amount || '–' || v_service.price_to || ' ₽'
          when v_service.price_from then 'от ' || v_service.price_amount || ' ₽'
          else v_service.price_amount || ' ₽'
        end,
        p_starts, p_finishes, p_blocked_until,
        p_name, p_phone, p_car, coalesce(p_comment, ''), p_source, p_idempotency_key, p_contact_ref, p_phone_hash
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

revoke all on function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text, uuid, text) from public, anon;
grant execute on function public.create_booking(uuid, uuid, uuid[], timestamptz, timestamptz, timestamptz, text, text, text, text, uuid, text, uuid, text) to authenticated, service_role;
