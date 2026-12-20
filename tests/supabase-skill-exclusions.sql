-- Development-only fixtures; balances and identities are synthetic and rolled back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172ae91','authenticated','authenticated','exclude-one@example.invalid','{"display_name":"exclusion_one"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172ae92','authenticated','authenticated','exclude-two@example.invalid','{"display_name":"exclusion_two"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172ae93','authenticated','authenticated','exclude-three@example.invalid','{"display_name":"exclusion_three"}');
insert into neon_private.pilots(user_id,display_name,neons,starter_slots,starter_one)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172ae91','exclusion_one',10000,1,'dash'),
 ('c9dd9819-2183-4ea6-9abc-9138c172ae92','exclusion_two',2999,0,null),
 ('c9dd9819-2183-4ea6-9abc-9138c172ae93','exclusion_three',8999,0,null);
set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172ae91',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172ae91","role":"authenticated"}',true);
do $$
declare receipt jsonb;
declare skill text;
begin
  receipt := public.neon_profile();
  if receipt->>'skillExclusionUnlocked' is distinct from '0'
    or receipt->'skillExclusions' is distinct from '[null,null]'::jsonb then
    raise exception 'Los pilotos existentes no empiezan con las dos ranuras vacías: %',receipt;
  end if;
  begin
    perform public.neon_buy_skill_exclusion(1); raise exception 'Bought tier 2 before tier 1';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_set_skill_exclusion(0,'nova'); raise exception 'Selected a locked slot';
  exception when invalid_parameter_value then null;
  end;
  receipt := public.neon_buy_skill_exclusion(0);
  if receipt->>'neons' is distinct from '7000' or receipt->>'skillExclusionUnlocked' is distinct from '1'
    or public.neon_buy_skill_exclusion(0) is distinct from receipt then raise exception 'Invalid first charge: %',receipt; end if;
  begin
    perform public.neon_set_skill_exclusion(0,'dash'); raise exception 'Excluded a starter';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_select_starter(1,null);
  foreach skill in array array['dash','nova','missiles','mend','blink','cryo','rail','aegis','surge','vortex','barrage','warp',
    'solar','starfall','mirror','rescue','jammer','compass','overclock','harpoon'] loop
    receipt := public.neon_set_skill_exclusion(0,skill);
    if receipt#>>'{skillExclusions,0}' is distinct from skill or receipt->>'neons' is distinct from '7000' then
      raise exception 'Could not freely choose %: %',skill,receipt;
    end if;
  end loop;
  begin
    perform public.neon_set_skill_exclusion(0,'made-up'); raise exception 'Unknown skill accepted';
  exception when invalid_parameter_value then null;
  end;
  receipt := public.neon_buy_skill_exclusion(1);
  if receipt->>'neons' is distinct from '1000' or receipt->>'skillExclusionUnlocked' is distinct from '2'
    or public.neon_buy_skill_exclusion(1) is distinct from receipt then raise exception 'Invalid second charge: %',receipt; end if;
  begin
    perform public.neon_set_skill_exclusion(1,'harpoon'); raise exception 'Repeated skill allowed across slots';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_set_skill_exclusion(1,'nova');
  begin
    perform public.neon_select_starter(1,'nova'); raise exception 'Equipped an excluded skill as starter';
  exception when invalid_parameter_value then null;
  end;
  receipt := public.neon_set_skill_exclusion(0,null);
  if receipt->'skillExclusions' is distinct from '[null,"nova"]'::jsonb
    or receipt->>'neons' is distinct from '1000' then raise exception 'Unselect changed another slot or charged: %',receipt; end if;
  perform public.neon_set_skill_exclusion(1,null);
  perform public.neon_select_starter(1,'nova');
  if public.neon_profile()->'starter' is distinct from '["nova",null]'::jsonb then raise exception 'Clearing did not enable starter'; end if;
end;
$$;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172ae92',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172ae92","role":"authenticated"}',true);
do $$
begin
  begin
    perform public.neon_buy_skill_exclusion(0); raise exception 'Tier 1 bought without funds';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile()->>'skillExclusionUnlocked' is distinct from '0' then raise exception 'Ownership leaked across accounts'; end if;
end;
$$;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172ae93',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172ae93","role":"authenticated"}',true);
do $$
begin
  perform public.neon_buy_skill_exclusion(0);
  begin
    perform public.neon_buy_skill_exclusion(1); raise exception 'Tier 2 bought without funds';
  exception when invalid_parameter_value then null;
  end;
end;
$$;
reset role;
set local role anon;
do $$
begin
  begin
    perform public.neon_buy_skill_exclusion(0); raise exception 'Anonymous purchase accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.neon_set_skill_exclusion(0,'nova'); raise exception 'Anonymous mutation accepted';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;