begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('5bc43794-efbd-4c0a-bd80-b75d22f49aac','authenticated','authenticated','pilot-primary-1@example.invalid','{"display_name":"Primary Alpha"}'),
 ('5bc43794-efbd-4c0a-bd80-b75d22f49aad','authenticated','authenticated','pilot-primary-2@example.invalid','{"display_name":"Primary Beta"}');
insert into neon_private.pilots(user_id,display_name,neons)
values ('5bc43794-efbd-4c0a-bd80-b75d22f49aac','Primary Alpha',10007),('5bc43794-efbd-4c0a-bd80-b75d22f49aad','Primary Beta',9999);
set local role authenticated;
select set_config('request.jwt.claim.sub','5bc43794-efbd-4c0a-bd80-b75d22f49aac',true);
select set_config('request.jwt.claims','{"sub":"5bc43794-efbd-4c0a-bd80-b75d22f49aac","role":"authenticated"}',true);
do $$
declare receipt jsonb;
begin
  if public.neon_profile()->>'primaryWeapon' is distinct from 'standard' then raise exception 'Incorrect default weapon'; end if;
  begin
    perform public.neon_primary_weapon('scatter'); raise exception 'Changed a locked weapon';
  exception when invalid_parameter_value then null;
  end;
  receipt:=public.neon_primary_weapon(null);
  if receipt->>'neons' is distinct from '7' or receipt->>'primaryUnlocked' is distinct from 'true'
     or public.neon_primary_weapon(null) is distinct from receipt then raise exception 'Bad charge or duplicate purchase'; end if;
  begin
    perform public.neon_primary_weapon('constructor'); raise exception 'Unknown weapon accepted';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_primary_weapon('lance');
  if public.neon_profile()->>'primaryWeapon' is distinct from 'lance' then raise exception 'Selection not saved'; end if;
  perform public.neon_primary_weapon('standard');
  if public.neon_profile()->>'neons' is distinct from '7' or public.neon_profile()->>'primaryWeapon' is distinct from 'standard'
    then raise exception 'Changing weapon should be free'; end if;
end;
$$;
select set_config('request.jwt.claim.sub','5bc43794-efbd-4c0a-bd80-b75d22f49aad',true);
select set_config('request.jwt.claims','{"sub":"5bc43794-efbd-4c0a-bd80-b75d22f49aad","role":"authenticated"}',true);
do $$
begin
  begin
    perform public.neon_primary_weapon(null); raise exception 'Purchased without funds';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile()->>'primaryUnlocked' is distinct from 'false' or public.neon_profile()->>'neons' is distinct from '9999'
    then raise exception 'Weapon or balance leaked between accounts'; end if;
end;
$$;
reset role;
set local role anon;
do $$
begin
  begin
    perform public.neon_primary_weapon(null); raise exception 'Anonymous purchase allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
