-- Desarrollo: fixtures sintéticos y rollback. Requiere la migración de La Eternidad.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172a601','authenticated','authenticated','eternity-one@example.invalid','{"display_name":"eternity_one"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172a602','authenticated','authenticated','eternity-two@example.invalid','{"display_name":"eternity_two"}');
set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a601',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a601","role":"authenticated"}',true);
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a611');
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a612');
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a613');

select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a602',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a602","role":"authenticated"}',true);
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a614');

reset role;
update neon_private.run_tickets set started_at=clock_timestamp()-interval '25 minutes'
where id in ('c9dd9819-2183-4ea6-9abc-9138c172a611','c9dd9819-2183-4ea6-9abc-9138c172a612',
 'c9dd9819-2183-4ea6-9abc-9138c172a613','c9dd9819-2183-4ea6-9abc-9138c172a614');

set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a601',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a601","role":"authenticated"}',true);
do $$
declare
  a constant uuid := 'c9dd9819-2183-4ea6-9abc-9138c172a611';
  b constant uuid := 'c9dd9819-2183-4ea6-9abc-9138c172a612';
  c constant uuid := 'c9dd9819-2183-4ea6-9abc-9138c172a613';
  progress jsonb;
  roster jsonb;
begin
  begin
    perform public.neon_submit_eternity(a,1199,250,10,0,'solo',900);
    raise exception 'Se aceptó daño antes del minuto 20';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_submit_eternity(a,1230,250,10,0,'solo',100000001);
    raise exception 'Se aceptó daño fuera del intervalo';
  exception when invalid_parameter_value then null;
  end;
  progress := public.neon_submit_eternity(a,1230,250,10,0,'solo',100);
  if progress->>'neons' <> '1420' or progress->>'runReward' <> '1420' or progress->>'runs' <> '1' or not (progress ? 'recurring') then
    raise exception 'Perdió el progreso normal o añadió premio extra: %',progress;
  end if;
  if public.neon_submit_eternity(a,1230,250,10,0,'solo',50000) <> progress then
    raise exception 'La partida no es idempotente';
  end if;
  roster := public.neon_rankings()->'eternity';
  if not exists (select from jsonb_array_elements(roster) x where x->>'name'='eternity_one' and x->>'eternityDamage'='100') then
    raise exception 'El reintento sustituyó indebidamente el primer resultado: %',roster;
  end if;
  perform public.neon_submit_eternity(b,1220,400,15,0,'host',200);
  perform public.neon_submit_eternity(c,1210,350,18,0,'guest',200);
  roster := public.neon_rankings()->'eternity';
  if (select count(*) from jsonb_array_elements(roster) x where x->>'name'='eternity_one') <> 3
    or not exists (select from jsonb_array_elements(roster) x where x->>'name'='eternity_one' and x->>'time'='1210' and x->>'eternityDamage'='200') then
    raise exception 'No conserva las tres partidas de un piloto ni desempata por menor tiempo: %',roster;
  end if;
end;
$$;

select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a602',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a602","role":"authenticated"}',true);
do $$
begin
  begin
    perform public.neon_submit_eternity('c9dd9819-2183-4ea6-9abc-9138c172a611',1201,900,20,0,'cloud',900);
    raise exception 'Se pudo modificar la marca de otra cuenta';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_submit_eternity('c9dd9819-2183-4ea6-9abc-9138c172a614',1201,900,20,0,'cloud',150);
end;
$$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{"role":"anon"}',true);
do $$
declare result jsonb := public.neon_rankings();
begin
  if not (result ?& array['time','score','eternity']) or result::text like '%example.invalid%' then
    raise exception 'El ranking público expone datos privados o perdió clasificaciones: %',result;
  end if;
  if not exists (
    select from jsonb_array_elements(result->'eternity') with ordinality as a(value,pos)
    join jsonb_array_elements(result->'eternity') with ordinality as b(value,pos) on a.pos < b.pos
    where a.value->>'name'='eternity_one' and b.value->>'name'='eternity_two'
  ) then raise exception 'Orden de daño incorrecto: %',result; end if;
  begin
    perform public.neon_submit_eternity('c9dd9819-2183-4ea6-9abc-9138c172a611',1201,900,20,0,'cloud',900);
    raise exception 'Un visitante sin cuenta consiguió publicar daño';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
