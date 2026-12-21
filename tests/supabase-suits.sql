-- Development-only SQL smoke test for the complete cosmetic catalogue, including 202612110005.
-- All temporary profiles and purchases are rolled back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('074e8be4-b1c1-499a-9589-6afb8134d201','authenticated','authenticated','suit-alpha@example.invalid','{"display_name":"Suit Alpha"}'),
 ('074e8be4-b1c1-499a-9589-6afb8134d202','authenticated','authenticated','suit-beta@example.invalid','{"display_name":"Suit Beta"}');
insert into neon_private.pilots(user_id,display_name,neons)
values ('074e8be4-b1c1-499a-9589-6afb8134d201','Suit Alpha',1000),('074e8be4-b1c1-499a-9589-6afb8134d202','Suit Beta',0);

set local role authenticated;
select set_config('request.jwt.claim.sub','074e8be4-b1c1-499a-9589-6afb8134d201',true);
select set_config('request.jwt.claims','{"sub":"074e8be4-b1c1-499a-9589-6afb8134d201","role":"authenticated"}',true);
do $$
declare receipt jsonb; before_change jsonb;
begin
  if public.neon_profile()->'suit' is distinct from '{}'::jsonb then raise exception 'New loadout should be empty'; end if;
  begin
    perform public.neon_suit_equip('visor','ion'); raise exception 'Unowned visor equipped';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_suit_buy('body','unknown'); raise exception 'Unknown colour purchased';
  exception when invalid_parameter_value then null;
  end;
  receipt:=public.neon_suit_buy('helmet','ember');
  if receipt->>'neons' is distinct from '965' or receipt->'suitParts' is distinct from '["helmet:ember"]'::jsonb
    or public.neon_suit_buy('helmet','ember') is distinct from receipt then raise exception 'Invalid or duplicate purchase'; end if;
  receipt:=public.neon_suit_equip('helmet','ember');
  if receipt->'suit'->>'helmet' is distinct from 'ember' then raise exception 'Helmet not equipped'; end if;
  perform public.neon_suit_buy('pattern','flare');
  receipt:=public.neon_suit_equip('pattern','flare');
  if receipt->>'neons' is distinct from '880' or receipt->'suit' is distinct from '{"helmet":"ember","pattern":"flare"}'::jsonb then
    raise exception 'Mixed suit not persisted: %', receipt; end if;
  perform public.neon_buy('ion');
  receipt:=public.neon_equip('ion');
  if receipt->>'neons' is distinct from '660' or receipt->>'skin' is distinct from 'ion' or receipt->'suit' is distinct from '{}'::jsonb then
    raise exception 'Equipping a set did not clear overrides: %', receipt; end if;
  if public.neon_suit_buy('visor','ion') is distinct from receipt or public.neon_suit_buy('pattern','circuit') is distinct from receipt
    then raise exception 'Full set should own its colours and pattern'; end if;
  if public.neon_suit_equip('helmet','ember')->'suit'->>'helmet' is distinct from 'ember' then raise exception 'Former piece ownership was lost'; end if;
  if coalesce((public.neon_profile()->>'suitVersion')::int,0) < 5 then raise exception 'Missing catalog version'; end if;
  if jsonb_array_length(public.neon_profile()->'recurring') <> 8 then raise exception 'Recurring missions lost'; end if;
  before_change := public.neon_profile();
  begin
    perform public.neon_claim('first_run'); raise exception 'Legacy mission still claims';
  exception when invalid_parameter_value then null;
  end;
  if has_function_privilege(current_user,'neon_private.claim(text)','EXECUTE') then raise exception 'Legacy claim still callable'; end if;
  begin
    perform public.neon_suit_equip('shape','bulwark'); raise exception 'Unowned shape equipped';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile() is distinct from before_change then raise exception 'Rejected changes mutated state'; end if;
  receipt:=public.neon_suit_buy('shape','bulwark');
  if receipt->>'neons' is distinct from '500' or receipt->'suit' ? 'shape' then raise exception 'Purchase equipped automatically or charged incorrectly'; end if;
  if public.neon_suit_buy('shape','bulwark') is distinct from receipt then raise exception 'Shape bought twice'; end if;
  perform public.neon_suit_buy('pattern','hazard');
  perform public.neon_suit_equip('shape','bulwark');
  receipt:=public.neon_suit_equip('pattern','hazard');
  if receipt->>'neons' is distinct from '375' or receipt->'suit'->>'shape' is distinct from 'bulwark' or receipt->'suit'->>'pattern' is distinct from 'hazard' then
    raise exception 'Mixed new suit failed: %', receipt;
  end if;
  receipt:=public.neon_buy('void');
  if receipt->>'neons' is distinct from '35' or not (receipt->'skins' ? 'void') then raise exception 'Void set purchase failed'; end if;
  if public.neon_buy('void') is distinct from receipt then raise exception 'Void set bought twice'; end if;
  receipt:=public.neon_equip('void');
  if receipt->'suit' is distinct from '{}'::jsonb or receipt->>'skin' is distinct from 'void' then raise exception 'Void set equip failed'; end if;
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
update neon_private.pilots set neons=2250 where user_id='074e8be4-b1c1-499a-9589-6afb8134d201';
set local role authenticated;
select set_config('request.jwt.claim.sub','074e8be4-b1c1-499a-9589-6afb8134d201',true);
select set_config('request.jwt.claims','{"sub":"074e8be4-b1c1-499a-9589-6afb8134d201","role":"authenticated"}',true);
do $$
declare receipt jsonb;
begin
  begin
    perform public.neon_suit_buy('helmet','holiday'); raise exception 'Christmas helmet sold separately';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_suit_equip('helmet','holiday'); raise exception 'Unowned Christmas helmet equipped';
  exception when invalid_parameter_value then null;
  end;
  receipt:=public.neon_buy('holiday');
  if receipt->>'neons' <> '250' or not (receipt->'skins' ? 'holiday') or receipt->>'skin' = 'holiday' then
    raise exception 'Christmas set was incorrectly priced or auto-equipped: %', receipt;
  end if;
  if public.neon_buy('holiday') is distinct from receipt then raise exception 'Christmas set bought twice'; end if;
  if public.neon_equip('holiday')->>'skin' <> 'holiday' then raise exception 'Could not equip Christmas set'; end if;
  begin
    perform public.neon_suit_equip('helmet','holiday'); raise exception 'Christmas helmet equippable as piece';
  exception when invalid_parameter_value then null;
  end;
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
