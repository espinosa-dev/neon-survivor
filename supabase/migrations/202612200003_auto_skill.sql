begin;

alter table neon_private.pilots
  add column auto_skill_unlocked boolean not null default false,
  add column auto_skill_enabled boolean not null default false,
  add constraint neon_auto_skill_locked check (auto_skill_unlocked or not auto_skill_enabled);

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 3,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two),
    'primaryUnlocked', p.primary_unlocked, 'primaryWeapon', p.primary_weapon,
    'autoSkillUnlocked', p.auto_skill_unlocked, 'autoSkill', p.auto_skill_enabled
  );
$$;

-- NULL requests the permanent unlock and activates it, a boolean toggles it for free.
create function neon_private.auto_skill(p_enabled boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  if p_enabled is null then
    if pilot.auto_skill_unlocked then return neon_private.profile_json(pilot); end if;
    if pilot.neons < 3000 then
      raise exception using errcode = '22023', message = 'No tienes suficientes neones.';
    end if;
    update neon_private.pilots as p set neons = p.neons - 3000, auto_skill_unlocked = true, auto_skill_enabled = true
      where p.user_id = uid returning p.* into pilot;
  else
    if not pilot.auto_skill_unlocked then
      raise exception using errcode = '22023', message = 'Desbloquea primero Autohabilidad.';
    end if;
    update neon_private.pilots as p set auto_skill_enabled = p_enabled
      where p.user_id = uid returning p.* into pilot;
  end if;
  return neon_private.profile_json(pilot);
end;
$$;

create function public.neon_auto_skill(p_enabled boolean)
returns jsonb language sql security invoker set search_path = '' as $$
  select neon_private.auto_skill(p_enabled);
$$;

revoke all on function neon_private.auto_skill(boolean), public.neon_auto_skill(boolean) from public, anon, authenticated;
grant execute on function neon_private.auto_skill(boolean), public.neon_auto_skill(boolean) to authenticated;
notify pgrst, 'reload schema';
commit;
