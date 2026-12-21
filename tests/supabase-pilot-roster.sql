-- Database integration checks. All test identities and changes are rolled back.
begin;
-- Force the four unlocks for this roster/gear fixture. Batch odds are tested separately.
create or replace function neon_private.recruit_random(p_upper int)
returns int language sql volatile security invoker set search_path = '' as $$ select 0; $$;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172a701','authenticated','authenticated','roster-one@example.invalid','{"display_name":"roster_one"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172a702','authenticated','authenticated','roster-two@example.invalid','{"display_name":"roster_two"}');
set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a701',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a701","role":"authenticated"}',true);
do $$
declare p jsonb:=public.neon_profile();
begin
 if p->'pilotsUnlocked' is distinct from '["explorer"]'::jsonb then raise exception 'Piloto base incorrecto: %',p; end if;
 begin
  perform public.neon_draw_pilot();
  raise exception 'Se pudo girar sin neones.';
 exception when invalid_parameter_value then null; end;
 begin
  perform public.neon_select_pilot(1,'aurora');
  raise exception 'Se seleccionó un piloto bloqueado.';
 exception when invalid_parameter_value then null; end;
end;
$$;
reset role;
update neon_private.pilots set neons=42000,hp=2,auto_skill_unlocked=true,auto_skill_enabled=true
where user_id='c9dd9819-2183-4ea6-9abc-9138c172a701';
set local role authenticated;
do $$
declare
 p jsonb;
 cfg jsonb;
 owned text[]:=array['explorer'];
 d text;
 n int;
begin
 for i in 1..4 loop
  p:=public.neon_draw_pilot();
  d:=p->>'drawnPilot'; n:=(p->>'neons')::int;
  if d is null or d=any(owned) or n<>42000-i*1500 or not ((p->'pilotsUnlocked')?d) then
   raise exception 'Sorteo, cobro o unicidad incorrectos: %',p;
  end if;
  owned:=array_append(owned,d);
 end loop;
 if public.neon_profile()->>'neons' is distinct from '36000' then raise exception 'Saldo tras cuatro desbloqueos incorrecto.'; end if;

 p:=public.neon_select_pilot(1,'aurora');
 if p->'pilotSeats' is distinct from '["explorer","aurora","explorer","explorer"]'::jsonb then
  raise exception 'Se modificó otro asiento: %',p->'pilotSeats';
 end if;
 begin
  perform public.neon_select_pilot(4,'aurora');
  raise exception 'Asiento fuera del intervalo.';
 exception when invalid_parameter_value then null; end;

 for i in 1..5 loop
  p:=public.neon_configure_pilot('aurora','buy','hp',null);
  if p->'pilotConfigs'->'aurora'->>'hp' is distinct from i::text
    or p->>'neons' is distinct from (36000-30*i*(i+1))::text then
   raise exception 'Balance o precio de mejora incorrectos: %',p;
  end if;
 end loop;
 begin
  perform public.neon_configure_pilot('aurora','buy','hp',null);
  raise exception 'Se superó el nivel cinco.';
 exception when invalid_parameter_value then null; end;
 p:=public.neon_configure_pilot('bastion','buyTraining','xp',null);
 if p->'pilotConfigs'->'bastion'->>'xp' is distinct from '1' or p->'pilotConfigs'->'aurora'->>'xp' is distinct from '0'
   or p->'pilotConfigs'->'bastion'->>'hp' is distinct from '0' or p->'pilotConfigs'->'explorer'->>'hp' is distinct from '2'
   or p->'pilotConfigs'->'explorer'->>'autoSkill' is distinct from 'true' then
  raise exception 'Se mezclaron las mejoras entre pilotos: %',p;
 end if;

 perform public.neon_configure_pilot('aurora','buyTraining','starter1',null);
 perform public.neon_configure_pilot('aurora','starter','1','"aurora_prism"');
 perform public.neon_configure_pilot('aurora','buyExclusion','0',null);
 begin
  perform public.neon_configure_pilot('aurora','exclusion','0','"aurora_prism"');
  raise exception 'Se pudo excluir una habilidad equipada.';
 exception when invalid_parameter_value then null; end;
 begin
  perform public.neon_configure_pilot('aurora','starter','1','"vector_lens"');
  raise exception 'Se pudo equipar una habilidad ajena a la clase.';
 exception when invalid_parameter_value then null; end;
 perform public.neon_configure_pilot('aurora','exclusion','0','"aurora_pulse"');
 perform public.neon_configure_pilot('aurora','weapon',null,null);
 perform public.neon_configure_pilot('aurora','weapon',null,'"lance"');
 perform public.neon_configure_pilot('aurora','autoSkill',null,null);
 perform public.neon_configure_pilot('aurora','autoSkill',null,'false');
 p:=public.neon_configure_pilot('aurora','look','color','"sakura"');
 cfg:=p->'pilotConfigs'->'aurora';
 if cfg->'starter' is distinct from '["aurora_prism",null]'::jsonb
   or cfg->'skillExclusions' is distinct from '["aurora_pulse",null]'::jsonb
   or cfg->>'primaryWeapon' is distinct from 'lance'
   or cfg->>'autoSkill' is distinct from 'false'
   or cfg->>'autoSkillUnlocked' is distinct from 'true'
   or cfg->'pilotLook'->>'color' is distinct from 'sakura' then
  raise exception 'No se guardó completo el equipamiento: %',cfg;
 end if;
 begin
  perform public.neon_configure_pilot('aurora','look','color','"acid"');
  raise exception 'Se aceptó una apariencia de otra clase.';
 exception when invalid_parameter_value then null; end;
 begin
  perform 1 from neon_private.pilot_configs;
  raise exception 'Se accedió directamente a la tabla privada.';
 exception when insufficient_privilege then null; end;
end;
$$;

select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a702',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a702","role":"authenticated"}',true);
do $$
declare p jsonb:=public.neon_profile();
begin
 if p->'pilotsUnlocked' is distinct from '["explorer"]'::jsonb then raise exception 'Se filtró el roster de otro usuario.'; end if;
 begin
  perform public.neon_configure_pilot('aurora','look','color','"sakura"');
  raise exception 'Se modificó un piloto no poseído.';
 exception when invalid_parameter_value then null; end;
end;
$$;
reset role;
set local role anon;
do $$
begin
 begin perform public.neon_draw_pilot(); raise exception 'Un invitado pudo girar en la base.';
 exception when insufficient_privilege then null; end;
end;
$$;
rollback;
