-- Development-only coverage; all changes roll back.
begin;
insert into auth.users(id,aud,role,email)
values ('5f989daa-43b7-4879-b313-732beae1ce21','authenticated','authenticated','unique-colors@example.invalid');
insert into neon_private.pilots(user_id,display_name,neons)
values ('5f989daa-43b7-4879-b313-732beae1ce21','Color Test',4000);
insert into neon_private.pilot_configs(user_id,pilot_id,pilot_look)
select '5f989daa-43b7-4879-b313-732beae1ce21', id, '{}'::jsonb
from unnest(array['aurora','bastion','vector','harpoon']) as u(id);
set local role authenticated;
select set_config('request.jwt.claim.sub','5f989daa-43b7-4879-b313-732beae1ce21',true);
select set_config('request.jwt.claims','{"sub":"5f989daa-43b7-4879-b313-732beae1ce21","role":"authenticated"}',true);
do $$
declare item record; outfit text; p jsonb; before_look jsonb; balance integer:=4000;
begin
  for item in select * from (values
    ('cobalt',105),
    ('coral',110),
    ('moss',115),
    ('sand',120),
    ('glacier',125),
    ('orchid',130),
    ('obsidian',135),
    ('citrine',140)
  ) t(id,price) loop
    balance:=balance-item.price;
    p:=public.neon_suit_buy('visor',item.id);
    if p->>'neons' is distinct from balance::text or public.neon_suit_buy('visor',item.id) is distinct from p
       or public.neon_suit_equip('visor',item.id)->'suit'->>'visor' is distinct from item.id then
      raise exception 'Incorrect Explorer color: %',item.id; end if;
  end loop;
  for item in select * from (values
    ('aurora','lavender'),
    ('aurora','apricot'),
    ('aurora','pearl'),
    ('aurora','fern'),
    ('aurora','berry'),
    ('aurora','aqua'),
    ('aurora','topaz'),
    ('aurora','iris'),
    ('bastion','iron'),
    ('bastion','brass'),
    ('bastion','clay'),
    ('bastion','olive'),
    ('bastion','arctic'),
    ('bastion','carbon'),
    ('bastion','rust'),
    ('bastion','sapphire'),
    ('vector','volt'),
    ('vector','ultramarine'),
    ('vector','emberjet'),
    ('vector','iceblue'),
    ('vector','magenta'),
    ('vector','silver'),
    ('vector','lime'),
    ('vector','violet'),
    ('harpoon','obsidian'),
    ('harpoon','copper'),
    ('harpoon','seafoam'),
    ('harpoon','plum'),
    ('harpoon','bone'),
    ('harpoon','smoke'),
    ('harpoon','scarlet'),
    ('harpoon','amethyst')
  ) t(pilot,id) loop
    p:=public.neon_configure_pilot(item.pilot,'look','helmet',to_jsonb(item.id));
    if p->>'neons' is distinct from balance::text or p->'pilotConfigs'->item.pilot->'pilotLook'->>'helmet' is distinct from item.id then
      raise exception 'Incorrect specialist color: % / %',item.pilot,item.id; end if;
  end loop;
  begin perform public.neon_configure_pilot('aurora','look','visor','"volt"'); raise exception 'Cross-class color accepted';
    exception when invalid_parameter_value then null; end;
  begin perform public.neon_configure_pilot('aurora','look','outfit','"bogus"'); raise exception 'Unknown outfit accepted';
    exception when invalid_parameter_value then null; end;
  foreach outfit in array array['holiday','ton-darkness'] loop
    begin perform public.neon_configure_pilot('aurora','look','outfit',to_jsonb(outfit)); raise exception 'Unowned outfit accepted';
      exception when invalid_parameter_value then null; end;
  end loop;
  p:=public.neon_buy('holiday');
  balance:=balance-2000;
  if p->>'neons' is distinct from balance::text then raise exception 'Legacy outfit price changed'; end if;
  perform public.neon_configure_pilot('aurora','look','shape','"triage"');
  before_look:=public.neon_profile()->'pilotConfigs'->'aurora'->'pilotLook';
  p:=public.neon_configure_pilot('aurora','look','outfit','"holiday"');
  if p->>'neons' is distinct from balance::text or p->'pilotConfigs'->'aurora'->'pilotLook' is distinct from (before_look||'{"outfit":"holiday"}'::jsonb) then
    raise exception 'Switching outfits changes prices or individual selections'; end if;
end;
$$;
reset role;
-- Simulate the account entitlement awarded by the existing TON achievement RPC test.
update neon_private.pilots set skins=array_append(skins,'ton-darkness') where user_id='5f989daa-43b7-4879-b313-732beae1ce21';
set local role authenticated;
do $$
declare pilot text; outfit text; p jsonb; saved jsonb; balance text;
begin
  p:=public.neon_profile(); balance:=p->>'neons';
  foreach pilot in array array['aurora','bastion','vector','harpoon'] loop
    saved:=(p->'pilotConfigs'->pilot->'pilotLook') - 'outfit'::text;
    foreach outfit in array array['holiday','ton-darkness','none'] loop
      p:=public.neon_configure_pilot(pilot,'look','outfit',to_jsonb(outfit));
      if p->>'neons' is distinct from balance or p->'pilotConfigs'->pilot->'pilotLook' is distinct from (saved||jsonb_build_object('outfit',outfit)) then
        raise exception 'Outfit not shared or old options discarded: % / %',pilot,outfit; end if;
    end loop;
  end loop;
  if p->>'skin' is distinct from 'default' or p->'suit'->>'visor' is distinct from 'citrine' then
    raise exception 'Specialist outfits affected Explorer'; end if;
end;
$$;
rollback;
