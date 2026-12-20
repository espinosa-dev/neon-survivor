begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('5bc43794-efbd-4c0a-bd80-b75d22f49abc','authenticated','authenticated','pilot-auto-1@example.invalid','{"display_name":"Auto Alpha"}'),
 ('5bc43794-efbd-4c0a-bd80-b75d22f49abd','authenticated','authenticated','pilot-auto-2@example.invalid','{"display_name":"Auto Beta"}');
insert into neon_private.pilots(user_id,display_name,neons)
values ('5bc43794-efbd-4c0a-bd80-b75d22f49abc','Auto Alpha',3001),('5bc43794-efbd-4c0a-bd80-b75d22f49abd','Auto Beta',2999);
set local role authenticated;
select set_config('request.jwt.claim.sub','5bc43794-efbd-4c0a-bd80-b75d22f49abc',true);
select set_config('request.jwt.claims','{"sub":"5bc43794-efbd-4c0a-bd80-b75d22f49abc","role":"authenticated"}',true);
do $$
declare receipt jsonb;
begin
  if public.neon_profile()->>'autoSkill' is distinct from 'false' then raise exception 'Autocast enabled by default'; end if;
  begin
    perform public.neon_auto_skill(true); raise exception 'Autocast enabled without unlock';
  exception when invalid_parameter_value then null;
  end;
  receipt:=public.neon_auto_skill(null);
  if receipt->>'neons' is distinct from '1' or receipt->>'autoSkillUnlocked' is distinct from 'true'
     or receipt->>'autoSkill' is distinct from 'true'
     or public.neon_auto_skill(null) is distinct from receipt then raise exception 'Bad charge or duplicate purchase'; end if;
  perform public.neon_auto_skill(false);
  if public.neon_profile()->>'autoSkill' is distinct from 'false' then raise exception 'Manual mode did not persist'; end if;
  perform public.neon_auto_skill(true);
  if public.neon_profile()->>'neons' is distinct from '1' or public.neon_profile()->>'autoSkill' is distinct from 'true'
    then raise exception 'Switching should be free'; end if;
end;
$$;
select set_config('request.jwt.claim.sub','5bc43794-efbd-4c0a-bd80-b75d22f49abd',true);
select set_config('request.jwt.claims','{"sub":"5bc43794-efbd-4c0a-bd80-b75d22f49abd","role":"authenticated"}',true);
do $$
begin
  begin
    perform public.neon_auto_skill(null); raise exception 'Purchased without funds';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile()->>'autoSkillUnlocked' is distinct from 'false' or public.neon_profile()->>'neons' is distinct from '2999'
    then raise exception 'Unlock or balance leaked between accounts'; end if;
end;
$$;
reset role;
set local role anon;
do $$
begin
  begin
    perform public.neon_auto_skill(null); raise exception 'Anonymous purchase allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
