begin;

alter table neon_private.pilots
  add column primary_unlocked boolean not null default false,
  add column primary_weapon text not null default 'standard',
  add constraint neon_primary_valid check (primary_weapon in ('standard','rockets','burst','lance','scatter')),
  add constraint neon_primary_locked check (primary_unlocked or primary_weapon = 'standard');

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 3,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two),
    'primaryUnlocked', p.primary_unlocked, 'primaryWeapon', p.primary_weapon
  );
$$;

-- NULL requests the permanent unlock; an explicit weapon ID only changes the loadout.
create function neon_private.primary_weapon(p_weapon text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_weapon is not null and p_weapon not in ('standard','rockets','burst','lance','scatter') then
    raise exception using errcode = '22023', message = 'Arma principal no válida.';
  end if;
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  if p_weapon is null then
    if pilot.primary_unlocked then return neon_private.profile_json(pilot); end if;
    if pilot.neons < 10000 then
      raise exception using errcode = '22023', message = 'No tienes suficientes neones.';
    end if;
    update neon_private.pilots as p set neons = p.neons - 10000, primary_unlocked = true
      where p.user_id = uid returning p.* into pilot;
  else
    if not pilot.primary_unlocked then
      raise exception using errcode = '22023', message = 'Desbloquea primero el selector de armas.';
    end if;
    update neon_private.pilots as p set primary_weapon = p_weapon
      where p.user_id = uid returning p.* into pilot;
  end if;
  return neon_private.profile_json(pilot);
end;
$$;

create function public.neon_primary_weapon(p_weapon text)
returns jsonb language sql security invoker set search_path = '' as $$
  select neon_private.primary_weapon(p_weapon);
$$;

revoke all on function neon_private.primary_weapon(text), public.neon_primary_weapon(text) from public, anon, authenticated;
grant execute on function neon_private.primary_weapon(text), public.neon_primary_weapon(text) to authenticated;
notify pgrst, 'reload schema';
commit;
