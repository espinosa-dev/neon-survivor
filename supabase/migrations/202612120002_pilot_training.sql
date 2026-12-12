begin;

alter table neon_private.pilots
  add column xp smallint not null default 0 check (xp between 0 and 5),
  add column mag smallint not null default 0 check (mag between 0 and 5),
  add column starter_slots smallint not null default 0 check (starter_slots between 0 and 2),
  add column starter_one text,
  add column starter_two text,
  add constraint neon_starter_slot_one check (starter_slots >= 1 or starter_one is null),
  add constraint neon_starter_slot_two check (starter_slots >= 2 or starter_two is null),
  add constraint neon_starter_unique check (starter_one is null or starter_two is null or starter_one <> starter_two);

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 3,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two)
  );
$$;

create function neon_private.buy_training(p_item text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
declare item_level int;
declare price int;
begin
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  case p_item
    when 'xp' then item_level := pilot.xp;
    when 'mag' then item_level := pilot.mag;
    when 'starter1' then
      if pilot.starter_slots >= 1 then return neon_private.profile_json(pilot); end if;
      price := 3000;
    when 'starter2' then
      if pilot.starter_slots >= 2 then return neon_private.profile_json(pilot); end if;
      if pilot.starter_slots <> 1 then raise exception using errcode = '22023', message = 'Primero desbloquea la primera habilidad.'; end if;
      price := 6000;
    else raise exception using errcode = '22023', message = 'Entrenamiento desconocido.';
  end case;
  if item_level is not null then
    if item_level >= 5 then raise exception using errcode = '22023', message = 'Ya tienes el nivel máximo.'; end if;
    price := 60 * (item_level + 1);
  end if;
  if pilot.neons < price then raise exception using errcode = '22023', message = 'No tienes suficientes neones.'; end if;
  update neon_private.pilots as p set
    neons = p.neons - price,
    xp = p.xp + case when p_item = 'xp' then 1 else 0 end,
    mag = p.mag + case when p_item = 'mag' then 1 else 0 end,
    starter_slots = p.starter_slots + case when p_item in ('starter1','starter2') then 1 else 0 end
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.select_starter(p_slot int,p_skill text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_slot is null or p_slot not between 1 and 2
    or (p_skill is not null and p_skill not in ('dash','nova','missiles','mend','blink','cryo','rail','aegis','surge','vortex','barrage','warp')) then
    raise exception using errcode = '22023', message = 'Habilidad inicial no válida.';
  end if;
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  if pilot.starter_slots < p_slot then raise exception using errcode = '22023', message = 'Primero desbloquea esta ranura.'; end if;
  if p_skill is not null and p_skill = (case p_slot when 1 then pilot.starter_two else pilot.starter_one end) then
    raise exception using errcode = '22023', message = 'Las habilidades iniciales deben ser distintas.';
  end if;
  update neon_private.pilots as p set
    starter_one = case p_slot when 1 then p_skill else p.starter_one end,
    starter_two = case p_slot when 2 then p_skill else p.starter_two end
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function public.neon_buy_training(p_item text)
returns jsonb language sql set search_path = '' as $$
  select neon_private.buy_training(p_item);
$$;
create function public.neon_select_starter(p_slot int,p_skill text)
returns jsonb language sql set search_path = '' as $$
  select neon_private.select_starter(p_slot,p_skill);
$$;

revoke all on function neon_private.buy_training(text), neon_private.select_starter(int,text),
  public.neon_buy_training(text), public.neon_select_starter(int,text) from public, anon, authenticated;
grant execute on function neon_private.buy_training(text), neon_private.select_starter(int,text),
  public.neon_buy_training(text), public.neon_select_starter(int,text) to authenticated;
notify pgrst, 'reload schema';
commit;
