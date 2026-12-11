-- Retire only non-rotating contracts. Never modify previous claims, balances or unlocks.
begin;
create or replace function public.neon_claim(p_mission text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  if not coalesce(p_mission like 'daily:%' or p_mission like 'weekly:%', false) then
    raise exception using errcode = '22023', message = 'Este contrato ya no está disponible.';
  end if;
  payload := neon_private.claim_recurring(p_mission);
  return payload || neon_private.recurring_profile();
end;
$$;
revoke execute on function neon_private.claim(text) from public, anon, authenticated;
notify pgrst, 'reload schema';
commit;
