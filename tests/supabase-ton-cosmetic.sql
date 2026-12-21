-- Development only. Test fixtures never leave this rollback.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172ae91','authenticated','authenticated','ton-one@example.invalid','{"display_name":"ton_one"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172ae92','authenticated','authenticated','ton-two@example.invalid','{"display_name":"ton_two"}');
insert into neon_private.pilots(user_id,display_name,neons,skins)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172ae91','ton_one',55,ARRAY['default','ion','holiday']),
 ('c9dd9819-2183-4ea6-9abc-9138c172ae92','ton_two',25,ARRAY['default']);
insert into neon_private.run_tickets(id,user_id,started_at,submitted_at)
values
 ('120ddee3-b1b4-40b5-8d35-fceb395887a1','c9dd9819-2183-4ea6-9abc-9138c172ae91', clock_timestamp() - interval '90 seconds',null),
 ('120ddee3-b1b4-40b5-8d35-fceb395887a2','c9dd9819-2183-4ea6-9abc-9138c172ae91', clock_timestamp() - interval '90 seconds',clock_timestamp()),
 ('120ddee3-b1b4-40b5-8d35-fceb395887a3','c9dd9819-2183-4ea6-9abc-9138c172ae92', clock_timestamp() - interval '60 seconds',null);
set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172ae91',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172ae91","role":"authenticated"}',true);
do $$
declare receipt jsonb;
begin
  begin
    perform public.neon_suit_equip('visor','ton-darkness'); raise exception 'Locked visor equipped';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_claim_ton_suit('120ddee3-b1b4-40b5-8d35-fceb395887a2'); raise exception 'Ended run accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_claim_ton_suit('120ddee3-b1b4-40b5-8d35-fceb395887a3'); raise exception 'Foreign run accepted';
  exception when invalid_parameter_value then null;
  end;
  receipt := public.neon_claim_ton_suit('120ddee3-b1b4-40b5-8d35-fceb395887a1');
  if receipt->>'neons' is distinct from '55' or receipt->>'runs' is distinct from '0'
    or receipt->'skins' is distinct from '["default","ion","holiday","ton-darkness"]'::jsonb then raise exception 'Unexpected reward: %',receipt; end if;
  if public.neon_claim_ton_suit('120ddee3-b1b4-40b5-8d35-fceb395887a1')->'skins' is distinct from receipt->'skins' then
    raise exception 'Trophy duplicated'; end if;
  if public.neon_equip('ton-darkness')->>'skin' is distinct from 'ton-darkness' then raise exception 'Could not equip set'; end if;
  begin
    perform public.neon_suit_equip('visor','ton-darkness'); raise exception 'TON visor equippable as piece';
  exception when invalid_parameter_value then null;
  end;
end;
$$;
reset role;
set local role anon;
do $$
begin
  begin
    perform public.neon_claim_ton_suit('120ddee3-b1b4-40b5-8d35-fceb395887a1'); raise exception 'Anonymous claim accepted';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
