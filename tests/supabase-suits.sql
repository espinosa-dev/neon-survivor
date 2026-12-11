-- Development-only SQL smoke test for cosmetic migration 202612110003.
-- All temporary profiles and purchases are rolled back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('074e8be4-b1c1-499a-9589-6afb8134d201','authenticated','authenticated','suit-alpha@example.invalid','{"display_name":"Suit Alpha"}'),
 ('074e8be4-b1c1-499a-9589-6afb8134d202','authenticated','authenticated','suit-beta@example.invalid','{"display_name":"Suit Beta"}');
insert into neon_private.pilots(user_id,display_name,neons)
values ('074e8be4-b1c1-499a-9589-6afb8134d201','Suit Alpha',400),('074e8be4-b1c1-499a-9589-6afb8134d202','Suit Beta',0);

set local role authenticated;
select set_config('request.jwt.claim.sub','074e8be4-b1c1-499a-9589-6afb8134d201',true);
select set_config('request.jwt.claims','{"sub":"074e8be4-b1c1-499a-9589-6afb8134d201","role":"authenticated"}',true);
do $$
declare receipt jsonb;
begin
  if public.neon_profile()->'suit' is distinct from '{}'::jsonb then raise exception 'New loadout should be empty'; end if;
  begin
    perform public.neon_suit_equip('visor','ion'); raise exception 'Unowned visor equipped';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_suit_buy('body','void'); raise exception 'Mission-only colour purchased';
  exception when invalid_parameter_value then null;
  end;
  receipt:=public.neon_suit_buy('helmet','ember');
  if receipt->>'neons' is distinct from '365' or receipt->'suitParts' is distinct from '["helmet:ember"]'::jsonb
    or public.neon_suit_buy('helmet','ember') is distinct from receipt then raise exception 'Invalid or duplicate purchase'; end if;
  receipt:=public.neon_suit_equip('helmet','ember');
  if receipt->'suit'->>'helmet' is distinct from 'ember' then raise exception 'Helmet not equipped'; end if;
  perform public.neon_suit_buy('pattern','flare');
  receipt:=public.neon_suit_equip('pattern','flare');
  if receipt->>'neons' is distinct from '280' or receipt->'suit' is distinct from '{"helmet":"ember","pattern":"flare"}'::jsonb then
    raise exception 'Mixed suit not persisted: %', receipt; end if;
  perform public.neon_buy('ion');
  receipt:=public.neon_equip('ion');
  if receipt->>'neons' is distinct from '60' or receipt->>'skin' is distinct from 'ion' or receipt->'suit' is distinct from '{}'::jsonb then
    raise exception 'Equipping a set did not clear overrides: %', receipt; end if;
  if public.neon_suit_buy('visor','ion') is distinct from receipt or public.neon_suit_buy('pattern','circuit') is distinct from receipt
    then raise exception 'Full set should own its colours and pattern'; end if;
  if public.neon_suit_equip('helmet','ember')->'suit'->>'helmet' is distinct from 'ember' then raise exception 'Former piece ownership was lost'; end if;
end;
$$;

select set_config('request.jwt.claim.sub','074e8be4-b1c1-499a-9589-6afb8134d202',true);
select set_config('request.jwt.claims','{"sub":"074e8be4-b1c1-499a-9589-6afb8134d202","role":"authenticated"}',true);
do $$
begin
  if public.neon_profile()->'suitParts' is distinct from '[]'::jsonb then raise exception 'Inventories not isolated'; end if;
  begin
    perform public.neon_suit_buy('helmet','ember'); raise exception 'Cosmetic bought without funds';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile()->>'neons' is distinct from '0' then raise exception 'Failed purchase changed balance'; end if;
end;
$$;
reset role;
set local role anon;
do $$
begin
  begin
    perform public.neon_suit_equip('helmet','default'); raise exception 'Anonymous equip allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
