
-- Development-only flight history tests; all records use synthetic accounts and roll back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172af01','authenticated','authenticated','flight-one@example.invalid','{"display_name":"flight_one"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172af02','authenticated','authenticated','flight-two@example.invalid','{"display_name":"flight_two"}');

set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172af01',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172af01","role":"authenticated"}',true);
select public.neon_start_run(('c9dd9819-2183-4ea6-9abc-9138c172ae' || lpad(i::text,2,'0'))::uuid)
from generate_series(1,14) as i;

reset role;
update neon_private.run_tickets
set started_at=clock_timestamp()-interval '1 hour'
where user_id='c9dd9819-2183-4ea6-9abc-9138c172af01';

set local role authenticated;
do $$
declare
  a constant uuid := 'c9dd9819-2183-4ea6-9abc-9138c172ae01';
  b constant uuid := 'c9dd9819-2183-4ea6-9abc-9138c172ae02';
  c constant uuid := 'c9dd9819-2183-4ea6-9abc-9138c172ae03';
  prior jsonb;
  after_run jsonb;
  history jsonb;
  marks jsonb;
begin
  perform public.neon_submit_flight(a,2450,12000,35,2,'solo',35000,false,true,
    '{"damageDealt":90000,"damageTaken":500,"level":48,"shotsFired":1500,"skillsUsed":25,"echoKills":12,"eternityDefeatedAt":2450,"forgedUserId":"hidden"}');
  prior := public.neon_submit_flight(b,2420,10000,25,1,'local',32000,false,false,'{"eternityDefeatedAt":2420}');
  after_run := public.neon_submit_flight(c,2600,15000,24,1,'solo',37000,true,false,'{"skillsUsed":12,"level":-3,"damageTaken":"x"}');
  if (after_run->>'runReward')::int <> 1091 or (after_run->>'neons')::int-(prior->>'neons')::int <> 1091
    or after_run->'runs' <> prior->'runs' or after_run->'recurring' <> prior->'recurring' then
    raise exception 'La retirada no pagó solo el 50%% o alteró los contratos: %',after_run;
  end if;
  if public.neon_submit_flight(c,2600,15000,24,1,'solo',37000,false,false,'{}') <> after_run then
    raise exception 'Se pudo cambiar una retirada ya asentada';
  end if;
  history := public.neon_run_history();
  if jsonb_array_length(history) <> 3 or history#>>'{0,abandoned}' <> 'true'
    or history#>>'{1,eternityDefeatedAt}' is not null or history#>>'{2,eternityDefeatedAt}' <> '2450'
    or history#>>'{2,damageDealt}' <> '90000' or history#>>'{0,skillsUsed}' <> '12'
    or history#>>'{0,level}' is not null or history#>>'{0,damageTaken}' is not null
    or history::text like '%forgedUserId%' then
    raise exception 'Historial o validación de datos incorrectos: %',history;
  end if;
  marks := public.neon_rankings();
  if marks#>>'{time,0,time}' <> '2450' or marks#>>'{time,1,time}' <> '2420'
    or marks#>>'{time,0,name}' <> 'flight_one' or marks#>>'{time,1,name}' <> 'flight_one'
    or marks#>>'{eternity,0,eternityDamage}' <> '35000'
    or marks::text like '%damageTaken%' then
    raise exception 'Clasificación agregada, retirada pública o fuga de telemetría: %',marks;
  end if;
end;
$$;

do $$
begin
  -- Same normal result on different tickets must remain two separate runs.
  for i in 4..14 loop
    perform public.neon_submit_run(('c9dd9819-2183-4ea6-9abc-9138c172ae' || lpad(i::text,2,'0'))::uuid, 20,200,7,0,'solo');
  end loop;
  if jsonb_array_length(public.neon_run_history()) <> 10 then
    raise exception 'El historial no se limitó a las últimas diez';
  end if;
  if (select count(*) from jsonb_array_elements(public.neon_rankings()->'time') r where r->>'time'='20') <> 8 then
    raise exception 'Se colapsaron o perdieron partidas distintas con misma marca';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172af02',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172af02","role":"authenticated"}',true);
do $$
begin
  if public.neon_run_history() <> '[]'::jsonb then raise exception 'Se filtró el historial de otro piloto'; end if;
  begin
    perform public.neon_submit_flight('c9dd9819-2183-4ea6-9abc-9138c172ae01',20,200,7,0,'solo',0,false,false,'{}');
    raise exception 'Se accedió a un ticket ajeno';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform 1 from neon_private.run_tickets limit 1;
    raise exception 'Se pudo consultar directamente la tabla privada';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{"role":"anon"}',true);
do $$
begin
  if public.neon_rankings()#>>'{time,0,name}' <> 'flight_one' then raise exception 'Clasificación pública rota'; end if;
  begin
    perform public.neon_run_history();
    raise exception 'Se pudo leer el historial sin cuenta';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;