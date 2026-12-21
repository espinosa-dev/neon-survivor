-- Development-only coverage; no permanent accounts or purchases.
begin;
insert into auth.users(id,aud,role,email)
values ('72008416-65cc-4bc4-9a7e-1718f0b3e500','authenticated','authenticated','shapes@example.invalid');
insert into neon_private.pilots(user_id,display_name,neons,suit_parts,suit)
values ('72008416-65cc-4bc4-9a7e-1718f0b3e500','Shapes',1450,array['shape:scout'],'{"shape":"scout"}');
insert into neon_private.pilot_configs(user_id,pilot_id,pilot_look)
select '72008416-65cc-4bc4-9a7e-1718f0b3e500', id, '{}'::jsonb
from unnest(array['aurora','bastion','vector','harpoon']) as u(id);
set local role authenticated;
select set_config('request.jwt.claim.sub','72008416-65cc-4bc4-9a7e-1718f0b3e500',true);
select set_config('request.jwt.claims','{"sub":"72008416-65cc-4bc4-9a7e-1718f0b3e500","role":"authenticated"}',true);
do $$
declare
  item record;
  balance integer := 1450;
  p jsonb;
begin
  if public.neon_profile()->'suit'->>'shape' is distinct from 'scout' then
    raise exception 'Previous shape was discarded'; end if;
  for item in select * from (values ('pathfinder',210),('sentinel',240),('diver',270),('nomad',300),('comet',330)) t(id,price) loop
    begin perform public.neon_suit_equip('shape',item.id); raise exception 'Not owned: %',item.id;
    exception when invalid_parameter_value then null; end;
    balance := balance-item.price;
    p := public.neon_suit_buy('shape',item.id);
    if p->>'neons' is distinct from balance::text or not (p->'suitParts' ? ('shape:' || item.id))
       or public.neon_suit_buy('shape',item.id) is distinct from p then
      raise exception 'Incorrect price or duplicate charge: %',item.id; end if;
    if public.neon_suit_equip('shape',item.id)->'suit'->>'shape' is distinct from item.id then
      raise exception 'Failed equip: %',item.id; end if;
  end loop;
  begin perform public.neon_suit_buy('shape','citadel'); raise exception 'Specialist shape sold to Explorer';
    exception when invalid_parameter_value then null; end;
  begin perform public.neon_configure_pilot('aurora','look','shape','"citadel"'); raise exception 'Accepted foreign specialist shape';
    exception when invalid_parameter_value then null; end;
  begin perform public.neon_configure_pilot('vector','look','shape','"pathfinder"'); raise exception 'Accepted Explorer shape on specialist';
    exception when invalid_parameter_value then null; end;
  for item in select * from (values
    ('aurora','triage'),
    ('aurora','seraph'),
    ('aurora','sanctuary'),
    ('aurora','dronebay'),
    ('aurora','lighthouse'),
    ('bastion','citadel'),
    ('bastion','rampart'),
    ('bastion','siege'),
    ('bastion','colossus'),
    ('bastion','fortress'),
    ('vector','dart'),
    ('vector','swept'),
    ('vector','stinger'),
    ('vector','razor'),
    ('vector','afterburner'),
    ('harpoon','marksman'),
    ('harpoon','lancer'),
    ('harpoon','warden'),
    ('harpoon','crossrail'),
    ('harpoon','longscope')
  ) t(pilot,id) loop
    p := public.neon_configure_pilot(item.pilot,'look','shape',to_jsonb(item.id));
    if p->>'neons' is distinct from '100' or p->'pilotConfigs'->item.pilot->'pilotLook'->>'shape' is distinct from item.id then
      raise exception 'Specialist equip failed or spent neons: % / %',item.pilot,item.id; end if;
  end loop;
  p := public.neon_profile();
  if p->'suit'->>'shape' is distinct from 'comet' or coalesce((p->>'suitVersion')::int,0) < 5
     or p->'pilotConfigs'->'harpoon'->'pilotLook'->>'shape' is distinct from 'longscope' then
     raise exception 'Shapes not present on refreshed profile';
  end if;
end;
$$;
rollback;
