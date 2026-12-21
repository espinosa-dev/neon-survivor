-- Reuse the Explorer pool whitelist for both starter and exclusion validation.
begin;

create or replace function neon_private.select_starter(p_slot int,p_skill text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_slot is null or p_slot not between 1 and 2
    or (p_skill is not null and not neon_private.exclude_skill_id(p_skill)) then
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

commit;
