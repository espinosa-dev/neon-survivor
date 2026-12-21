-- Development-only fixture, rolled back after verifying the Explorer RPC.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values ('ef312885-7b6f-4bbf-9f7f-1e3309f191f1','authenticated','authenticated','explorer-kit@example.invalid','{"display_name":"explorer_kit"}');
insert into neon_private.pilots(user_id,display_name,neons,starter_slots,skill_exclusion_unlocked)
values ('ef312885-7b6f-4bbf-9f7f-1e3309f191f1','Explorer Kit',2000,2,2);
set local role authenticated;
select set_config('request.jwt.claim.sub','ef312885-7b6f-4bbf-9f7f-1e3309f191f1',true);
select set_config('request.jwt.claims','{"sub":"ef312885-7b6f-4bbf-9f7f-1e3309f191f1","role":"authenticated"}',true);
do $$
declare s text; p jsonb;
begin
  foreach s in array array['solar','starfall','mirror','rescue','jammer','compass','overclock','harpoon'] loop
    p:=public.neon_configure_pilot('explorer','starter','1',to_jsonb(s));
    if p->'starter'->>0 is distinct from s or p->>'neons' is distinct from '2000' then
      raise exception 'Explorer skill % was not saved for free: %',s,p;
    end if;
  end loop;
  p:=public.neon_select_starter(2,'starfall');
  if p->'starter' is distinct from '["harpoon","starfall"]'::jsonb then raise exception 'Legacy RPC mismatch: %',p; end if;
  perform public.neon_set_skill_exclusion(0,'solar');
  begin perform public.neon_select_starter(1,'solar'); raise exception 'Equipped an excluded skill.';
  exception when invalid_parameter_value then null; end;
  begin perform public.neon_select_starter(1,'starfall'); raise exception 'Duplicated a skill.';
  exception when invalid_parameter_value then null; end;
  begin perform public.neon_select_starter(1,'aurora_lattice'); raise exception 'Equipped another class skill.';
  exception when invalid_parameter_value then null; end;
end;
$$;
rollback;
