-- A TON victory may award one cosmetic, never currency or ranking progress.
begin;

create function neon_private.claim_ton_suit(p_run uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.user_id();
declare pilot neon_private.pilots;
begin
  select p.* into pilot from neon_private.pilots p where p.user_id = uid for update;
  if not found then raise exception using errcode = '22023', message = 'No hay un piloto activo.'; end if;
  if 'ton-darkness' = any(pilot.skins) then return neon_private.profile_json(pilot); end if;
  -- The existing game resolves combat on the host. A run ticket binds its
  -- cosmetic-only victory claim to the calling account, not to another pilot.
  if not exists (
    select 1 from neon_private.run_tickets r
    where r.id = p_run and r.user_id = uid and r.submitted_at is null
      and r.started_at <= clock_timestamp() - interval '12 seconds'
      and r.started_at >= clock_timestamp() - interval '1 day'
  ) then raise exception using errcode = '22023', message = 'No hay una partida activa para guardar el aspecto.'; end if;
  update neon_private.pilots p set skins = array_append(p.skins,'ton-darkness')
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function public.neon_claim_ton_suit(p_run uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select neon_private.claim_ton_suit(p_run) || neon_private.recurring_profile();
$$;

create or replace function neon_private.suit_equip(p_slot text, p_value text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_slot is null or p_value is null or not (
    neon_private.suit_price(p_slot,p_value) is not null or
    (p_slot in ('helmet','body','boots','visor') and p_value in ('void', 'holiday','ton-darkness'))
  ) then raise exception using errcode = '22023', message = 'Pieza no válida.'; end if;
  select p.* into strict pilot from neon_private.pilots p where p.user_id = uid for update;
  if not neon_private.suit_owns(pilot,p_slot,p_value) then
    raise exception using errcode = '22023', message = 'Primero desbloquea esta pieza.'; end if;
  update neon_private.pilots p set suit = jsonb_set(p.suit,array[p_slot],to_jsonb(p_value),true)
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

revoke all on function neon_private.claim_ton_suit(uuid), public.neon_claim_ton_suit(uuid) from public, anon, authenticated;
grant execute on function neon_private.claim_ton_suit(uuid), public.neon_claim_ton_suit(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
