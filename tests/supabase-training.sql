begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('5bc43794-efbd-4c0a-bd80-b75d22f499f1','authenticated','authenticated','pilot-training-1@example.invalid','{"display_name":"Training Alpha"}'),
 ('5bc43794-efbd-4c0a-bd80-b75d22f499f2','authenticated','authenticated','pilot-training-2@example.invalid','{"display_name":"Training Beta"}');
insert into neon_private.pilots(user_id,display_name,neons)
values ('5bc43794-efbd-4c0a-bd80-b75d22f499f1','Training Alpha',10000),('5bc43794-efbd-4c0a-bd80-b75d22f499f2','Training Beta',3);
set local role authenticated;
select set_config('request.jwt.claim.sub','5bc43794-efbd-4c0a-bd80-b75d22f499f1',true);
select set_config('request.jwt.claims','{"sub":"5bc43794-efbd-4c0a-bd80-b75d22f499f1","role":"authenticated"}',true);
do $$
declare receipt jsonb;
begin
  if public.neon_profile()->'starter' is distinct from '[null,null]'::jsonb then raise exception 'Unexpected default starter'; end if;
  begin
    perform public.neon_buy_training('starter2'); raise exception 'Bought slot 2 before slot 1';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_select_starter(1,'nova'); raise exception 'Selected a locked slot';
  exception when invalid_parameter_value then null;
  end;
  receipt:=public.neon_buy_training('starter1');
  if receipt->>'neons' is distinct from '7000' or receipt->>'starterSlots' is distinct from '1' or
    public.neon_buy_training('starter1') is distinct from receipt then raise exception 'Invalid first-slot charge'; end if;
  perform public.neon_select_starter(1,'nova');
  receipt:=public.neon_buy_training('starter2');
  if receipt->>'neons' is distinct from '1000' or receipt->>'starterSlots' is distinct from '2' then raise exception 'Invalid second-slot charge'; end if;
  begin
    perform public.neon_select_starter(2,'nova'); raise exception 'Duplicate ability accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_select_starter(2,'unknown'); raise exception 'Unknown ability accepted';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_select_starter(2,'dash');
  if public.neon_profile()->'starter' is distinct from '["nova","dash"]'::jsonb then raise exception 'Selections not preserved'; end if;
  perform public.neon_select_starter(1,null);
  perform public.neon_buy_training('xp');
  perform public.neon_buy_training('xp');
  receipt:=public.neon_buy_training('mag');
  if receipt->>'xp' is distinct from '2' or receipt->>'mag' is distinct from '1' or
    receipt->>'neons' is distinct from '760' or receipt->'starter' is distinct from '[null,"dash"]'::jsonb then
    raise exception 'Bad balance, upgrades, or clear operation: %',receipt; end if;
end;
$$;
select set_config('request.jwt.claim.sub','5bc43794-efbd-4c0a-bd80-b75d22f499f2',true);
select set_config('request.jwt.claims','{"sub":"5bc43794-efbd-4c0a-bd80-b75d22f499f2","role":"authenticated"}',true);
do $$
begin
  begin
    perform public.neon_buy_training('starter1'); raise exception 'Bought without funds';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile()->>'starterSlots' is distinct from '0' then raise exception 'Inventory leaked'; end if;
end;
$$;
reset role;
set local role anon;
do $$
begin
  begin
    perform public.neon_buy_training('xp'); raise exception 'Anonymous training allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
