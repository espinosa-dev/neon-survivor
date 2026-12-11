-- Persistent cosmetic inventory. A full suit unlocks its individual colours.
begin;

alter table neon_private.pilots
  add column suit_parts text[] not null default '{}'::text[],
  add column suit jsonb not null default '{}'::jsonb check (jsonb_typeof(suit) = 'object');

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit
  );
$$;

create function neon_private.suit_price(p_slot text, p_value text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_slot in ('helmet', 'body', 'boots', 'visor') then
    case p_value when 'default' then 0 when 'ember' then 35 when 'ion' then 60 end
  when p_slot = 'pattern' then
    case p_value when 'none' then 0 when 'stripe' then 30 when 'circuit' then 55
      when 'stars' then 70 when 'flare' then 85 end
  end;
$$;

create function neon_private.suit_owns(pilot neon_private.pilots, p_slot text, p_value text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(neon_private.suit_price(p_slot,p_value) = 0, false)
    or (p_slot || ':' || p_value) = any(pilot.suit_parts)
    or case when p_slot = 'pattern' then
      coalesce((case p_value when 'stripe' then 'ember' when 'circuit' then 'ion'
        when 'stars' then 'void' end) = any(pilot.skins), false)
      else p_slot in ('helmet','body','boots','visor') and p_value = any(pilot.skins)
    end;
$$;

create or replace function neon_private.equip(p_skin text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  update neon_private.pilots as p set skin = p_skin, suit = '{}'::jsonb
  where p.user_id = uid and p_skin = any(p.skins)
  returning p.* into pilot;
  if not found then raise exception using errcode = '22023', message = 'Primero desbloquea este aspecto.'; end if;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.suit_buy(p_slot text, p_value text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
declare price integer := neon_private.suit_price(p_slot,p_value);
begin
  if price is null then raise exception using errcode = '22023', message = 'Pieza no disponible.'; end if;
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  if neon_private.suit_owns(pilot,p_slot,p_value) then return neon_private.profile_json(pilot); end if;
  if pilot.neons < price then raise exception using errcode = '22023', message = 'No tienes suficientes neones.'; end if;
  update neon_private.pilots as p
  set neons = p.neons - price, suit_parts = array_append(p.suit_parts,p_slot || ':' || p_value)
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.suit_equip(p_slot text, p_value text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_slot is null or p_value is null or not (
    neon_private.suit_price(p_slot,p_value) is not null or
    (p_slot in ('helmet','body','boots','visor') and p_value = 'void')
  ) then raise exception using errcode = '22023', message = 'Pieza no válida.'; end if;
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  if not neon_private.suit_owns(pilot,p_slot,p_value) then
    raise exception using errcode = '22023', message = 'Primero desbloquea esta pieza.';
  end if;
  update neon_private.pilots as p set suit = jsonb_set(p.suit,array[p_slot],to_jsonb(p_value),true)
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function public.neon_suit_buy(p_slot text,p_value text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.suit_buy(p_slot,p_value);
  return payload || neon_private.recurring_profile();
end;
$$;
create function public.neon_suit_equip(p_slot text,p_value text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.suit_equip(p_slot,p_value);
  return payload || neon_private.recurring_profile();
end;
$$;

revoke all on function neon_private.suit_price(text,text),
  neon_private.suit_owns(neon_private.pilots,text,text),
  neon_private.suit_buy(text,text), neon_private.suit_equip(text,text),
  public.neon_suit_buy(text,text), public.neon_suit_equip(text,text) from public, anon, authenticated;
grant execute on function neon_private.suit_buy(text,text), neon_private.suit_equip(text,text),
  public.neon_suit_buy(text,text), public.neon_suit_equip(text,text) to authenticated;

notify pgrst, 'reload schema';
commit;
