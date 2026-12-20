-- Two permanent per-pilot filters for future random skill offers.
begin;

create function neon_private.exclude_skill_id(p_skill text)
returns boolean language sql immutable strict security invoker set search_path = '' as $$
  select p_skill = any(array[
    'dash','nova','missiles','mend','blink','cryo','rail','aegis','surge','vortex','barrage','warp',
    'solar','starfall','mirror','rescue','jammer','compass','overclock','harpoon'
  ]::text[]);
$$;

alter table neon_private.pilots
  add column skill_exclusion_unlocked smallint not null default 0
    check (skill_exclusion_unlocked between 0 and 2),
  add column skill_exclusion_one text check (neon_private.exclude_skill_id(skill_exclusion_one)),
  add column skill_exclusion_two text check (neon_private.exclude_skill_id(skill_exclusion_two)),
  add constraint neon_exclusion_unlocked check (
    (skill_exclusion_one is null or skill_exclusion_unlocked >= 1)
    and (skill_exclusion_two is null or skill_exclusion_unlocked >= 2)
  ),
  add constraint neon_exclusion_no_conflicts check (
    skill_exclusion_one <> skill_exclusion_two
    and skill_exclusion_one <> starter_one and skill_exclusion_one <> starter_two
    and skill_exclusion_two <> starter_one and skill_exclusion_two <> starter_two
  );

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 3,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two),
    'primaryUnlocked', p.primary_unlocked, 'primaryWeapon', p.primary_weapon,
    'autoSkillUnlocked', p.auto_skill_unlocked, 'autoSkill', p.auto_skill_enabled,
    'skillExclusionUnlocked', p.skill_exclusion_unlocked,
    'skillExclusions', jsonb_build_array(p.skill_exclusion_one, p.skill_exclusion_two)
  );
$$;

create function neon_private.buy_skill_exclusion(p_slot int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
declare price int;
begin
  if p_slot is null or p_slot not between 0 and 1 then
    raise exception using errcode='22023', message='La ranura de exclusión no existe.';
  end if;
  select p.* into strict pilot from neon_private.pilots p where p.user_id=uid for update;
  if pilot.skill_exclusion_unlocked > p_slot then return neon_private.profile_json(pilot); end if;
  if pilot.skill_exclusion_unlocked < p_slot then
    raise exception using errcode='22023', message='Desbloquea primero la exclusión 1.';
  end if;
  price := case p_slot when 0 then 3000 else 6000 end;
  if pilot.neons < price then raise exception using errcode='22023', message='No tienes suficientes neones.'; end if;
  update neon_private.pilots p set neons=p.neons-price, skill_exclusion_unlocked=p_slot+1
    where p.user_id=uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.set_skill_exclusion(p_slot int,p_skill text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_slot is null or p_slot not between 0 and 1 or (p_skill is not null and not neon_private.exclude_skill_id(p_skill)) then
    raise exception using errcode='22023', message='La exclusión de habilidad no es válida.';
  end if;
  select p.* into strict pilot from neon_private.pilots p where p.user_id=uid for update;
  if pilot.skill_exclusion_unlocked <= p_slot then
    raise exception using errcode='22023', message='Primero desbloquea esta ranura de exclusión.';
  end if;
  if p_skill in (pilot.starter_one,pilot.starter_two) then
    raise exception using errcode='22023', message='Quita esta habilidad de tus habilidades iniciales antes de excluirla.';
  end if;
  if p_skill = (case p_slot when 0 then pilot.skill_exclusion_two else pilot.skill_exclusion_one end) then
    raise exception using errcode='22023', message='Las habilidades excluidas deben ser distintas.';
  end if;
  update neon_private.pilots p set
    skill_exclusion_one=case p_slot when 0 then p_skill else p.skill_exclusion_one end,
    skill_exclusion_two=case p_slot when 1 then p_skill else p.skill_exclusion_two end
    where p.user_id=uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create or replace function neon_private.select_starter(p_slot int,p_skill text)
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
  if p_skill in (pilot.skill_exclusion_one,pilot.skill_exclusion_two) then
    raise exception using errcode = '22023', message = 'Quita esta habilidad de tus exclusiones antes de equiparla.';
  end if;
  update neon_private.pilots as p set
    starter_one = case p_slot when 1 then p_skill else p.starter_one end,
    starter_two = case p_slot when 2 then p_skill else p.starter_two end
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function public.neon_buy_skill_exclusion(p_slot int)
returns jsonb language sql security invoker set search_path = '' as $$
  select neon_private.buy_skill_exclusion(p_slot);
$$;
create function public.neon_set_skill_exclusion(p_slot int,p_skill text)
returns jsonb language sql security invoker set search_path = '' as $$
  select neon_private.set_skill_exclusion(p_slot,p_skill);
$$;

revoke all on function neon_private.exclude_skill_id(text),
  neon_private.buy_skill_exclusion(int),neon_private.set_skill_exclusion(int,text),
  public.neon_buy_skill_exclusion(int),public.neon_set_skill_exclusion(int,text)
  from public,anon,authenticated;
grant execute on function neon_private.buy_skill_exclusion(int),neon_private.set_skill_exclusion(int,text),
  public.neon_buy_skill_exclusion(int),public.neon_set_skill_exclusion(int,text)
  to authenticated;
notify pgrst,'reload schema';
commit;
