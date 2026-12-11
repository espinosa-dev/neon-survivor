-- The Nochebuena set costs 2000 neons; its colours are not sold individually.
begin;
create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 3
  );
$$;



create or replace function neon_private.buy(p_item text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
declare item_level int;
declare price int;
begin
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  case p_item
    when 'ember' then price := 120;
    when 'ion' then price := 220;
    when 'void' then price := 340;
    when 'holiday' then price := 2000;
    when 'hp' then item_level := pilot.hp;
    when 'dmg' then item_level := pilot.dmg;
    when 'speed' then item_level := pilot.speed;
    when 'regen' then item_level := pilot.regen;
    when 'armor' then item_level := pilot.armor;
    when 'ability' then item_level := pilot.ability;
    else raise exception using errcode = '22023', message = 'Artículo no disponible.';
  end case;
  if item_level is not null then
    if item_level >= 5 then
      raise exception using errcode = '22023', message = 'Ya tienes el nivel máximo.';
    end if;
    price := 60 * (item_level + 1);
  elsif p_item = any(pilot.skins) then
    return neon_private.profile_json(pilot);
  end if;
  if pilot.neons < price then
    raise exception using errcode = '22023', message = 'No tienes suficientes neones.';
  end if;
  update neon_private.pilots as p
  set neons = p.neons - price,
    hp = p.hp + case when p_item = 'hp' then 1 else 0 end,
    dmg = p.dmg + case when p_item = 'dmg' then 1 else 0 end,
    speed = p.speed + case when p_item = 'speed' then 1 else 0 end,
    regen = p.regen + case when p_item = 'regen' then 1 else 0 end,
    armor = p.armor + case when p_item = 'armor' then 1 else 0 end,
    ability = p.ability + case when p_item = 'ability' then 1 else 0 end,
    skins = case when item_level is null then array_append(p.skins, p_item) else p.skins end
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;



create or replace function neon_private.suit_equip(p_slot text, p_value text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_slot is null or p_value is null or not (
    neon_private.suit_price(p_slot,p_value) is not null or
    (p_slot in ('helmet','body','boots','visor') and p_value in ('void', 'holiday'))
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


notify pgrst, 'reload schema';
commit;
