-- Development-only coverage; all fixtures and purchases roll back.
begin;
insert into auth.users(id,aud,role,email)
values ('5f989daa-43b7-4879-b313-732beae1ce31','authenticated','authenticated','hero-a@example.invalid'),
       ('5f989daa-43b7-4879-b313-732beae1ce32','authenticated','authenticated','hero-b@example.invalid');
insert into neon_private.pilots(user_id,display_name,neons,skins,suit)
values ('5f989daa-43b7-4879-b313-732beae1ce31','Hero A',11100,array['default','holiday','ton-darkness'],'{"helmet":"holiday","visor":"ton-darkness"}'),
       ('5f989daa-43b7-4879-b313-732beae1ce32','Hero B',100,array['default'],'{}');
insert into neon_private.pilot_configs(user_id,pilot_id,pilot_look)
select '5f989daa-43b7-4879-b313-732beae1ce31', id, '{"shape":"base","helmet":"base","pattern":"base"}'
from unnest(array['aurora','bastion','vector','harpoon']) as u(id);
set local role authenticated;
select set_config('request.jwt.claim.sub','5f989daa-43b7-4879-b313-732beae1ce31',true);
select set_config('request.jwt.claims','{"sub":"5f989daa-43b7-4879-b313-732beae1ce31","role":"authenticated"}',true);
do $$
declare item record; pilot text; piece text; outfit text; p jsonb; look jsonb; neons int:=11100;
begin
  if public.neon_profile()->'suit' is distinct from '{"helmet":"holiday","visor":"ton-darkness"}'::jsonb then
    raise exception 'Previously saved special pieces were removed'; end if;
  for item in select * from (values ('fantastic-four',2500),('thor',3500),('iron-man',4000)) t(id,price) loop
    begin perform public.neon_equip(item.id); raise exception 'Unowned Explorer outfit equipped';
      exception when invalid_parameter_value then null; end;
    begin perform public.neon_configure_pilot('aurora','look','outfit',to_jsonb(item.id)); raise exception 'Unowned specialist outfit equipped';
      exception when invalid_parameter_value then null; end;
    neons:=neons-item.price;
    p:=public.neon_buy(item.id);
    if p->>'neons' is distinct from neons::text or not(p->'skins' ? item.id)
       or public.neon_buy(item.id) is distinct from p then
      raise exception 'Wrong price, entitlement, or repeat charge for %',item.id; end if;
    if public.neon_equip(item.id)->>'skin' is distinct from item.id then
      raise exception 'Full Explorer outfit not equipped'; end if;
    foreach pilot in array array['aurora','bastion','vector','harpoon'] loop
      look:=(public.neon_profile()->'pilotConfigs'->pilot->'pilotLook') - 'outfit'::text;
      p:=public.neon_configure_pilot(pilot,'look','outfit',to_jsonb(item.id));
      if p->>'neons' is distinct from neons::text or p->'pilotConfigs'->pilot->'pilotLook' is distinct from (look||jsonb_build_object('outfit',item.id)) then
        raise exception 'Specialist outfitting charged or altered customization'; end if;
    end loop;
  end loop;
  foreach outfit in array array['fantastic-four','thor','iron-man','holiday','ton-darkness'] loop
    foreach piece in array array['helmet','body','boots','visor','pattern','shape'] loop
      begin perform public.neon_suit_buy(piece,outfit); raise exception 'Full outfit sold as piece: % %',piece,outfit;
        exception when invalid_parameter_value then null; end;
      begin perform public.neon_suit_equip(piece,outfit); raise exception 'Full outfit equipped as piece: % %',piece,outfit;
        exception when invalid_parameter_value then null; end;
      begin perform public.neon_configure_pilot('aurora','equipSuit',piece,to_jsonb(outfit)); raise exception 'Old specialist piece route allowed full outfit: % %',piece,outfit;
        exception when invalid_parameter_value then null; end;
      begin perform public.neon_configure_pilot('aurora','look',piece,to_jsonb(outfit)); raise exception 'Class wardrobe allowed outfit as piece: % %',piece,outfit;
        exception when invalid_parameter_value then null; end;
    end loop;
  end loop;
  p:=public.neon_configure_pilot('aurora','look','outfit','"none"');
  if p->'pilotConfigs'->'aurora'->'pilotLook' is distinct from '{"outfit":"none","shape":"base","helmet":"base","pattern":"base"}'::jsonb
    or p->>'suitVersion' is distinct from '6' or p->>'neons' is distinct from '1100' then
      raise exception 'Clear did not restore customization or profile contract changed'; end if;
end;
$$;
select set_config('request.jwt.claim.sub','5f989daa-43b7-4879-b313-732beae1ce32',true);
select set_config('request.jwt.claims','{"sub":"5f989daa-43b7-4879-b313-732beae1ce32","role":"authenticated"}',true);
do $$
begin
  begin perform public.neon_buy('thor'); raise exception 'Insufficient funds allowed purchase';
    exception when invalid_parameter_value then null; end;
  begin perform public.neon_equip('iron-man'); raise exception 'Another account received the entitlement';
    exception when invalid_parameter_value then null; end;
  if public.neon_profile()->>'neons' is distinct from '100' or public.neon_profile()->'skins' is distinct from '["default"]'::jsonb then
    raise exception 'A rejected purchase changed the profile'; end if;
end;
$$;
rollback;
