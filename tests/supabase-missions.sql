-- Ejecutar solo en una base de desarrollo con los privilegios de migración.
-- Rueda toda escritura de prueba al final.
begin;

do $$
declare sample jsonb;
begin
  select jsonb_agg(jsonb_build_array(metric,goal,reward) order by metric) into sample
  from neon_private.recurring_legacy_catalog('2026-12-11T12:00:00Z') where cadence='daily';
  if sample <> '[["kills",25,80],["rifts",1,110]]'::jsonb then
    raise exception 'La rotación SQL diaria no coincide con el catálogo JS: %',sample;
  end if;
  if (select count(*) from neon_private.recurring_legacy_catalog('2026-12-14T00:00:00Z')
       where (cadence='weekly' and period_start=date '2026-12-14' and period_end=date '2026-12-21')
          or (cadence='daily' and period_start=date '2026-12-14' and period_end=date '2026-12-15')) <> 4 then
    raise exception 'Reinicio diario/semanal incorrecto en el cambio a lunes';
  end if;
  if (select count(*) from neon_private.recurring_legacy_catalog('2026-12-13T23:59:59Z')
       where (cadence='weekly' and period_start=date '2026-12-07' and period_end=date '2026-12-14')
          or (cadence='daily' and period_start=date '2026-12-13' and period_end=date '2026-12-14')) <> 4 then
    raise exception 'Las ventanas empiezan antes del cambio UTC';
  end if;
end;
$$;

insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172a101','authenticated','authenticated','mission-one@example.invalid','{"display_name":"Pilot One"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172a102','authenticated','authenticated','mission-two@example.invalid','{"display_name":"Pilot Two"}');

set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a101',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a101","role":"authenticated"}',true);
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a111');
reset role;
update neon_private.run_tickets set started_at=clock_timestamp()-interval '122 seconds'
where id='c9dd9819-2183-4ea6-9abc-9138c172a111';

set local role authenticated;
do $$
declare rows jsonb;
  mission jsonb;
  result jsonb;
  total_before bigint;
  prior_start date;
  ticket constant uuid := 'c9dd9819-2183-4ea6-9abc-9138c172a111';
begin
  rows := (select jsonb_agg(x order by n) from jsonb_array_elements(public.neon_profile()->'recurring') with ordinality as j(x,n) where x->>'metric' in ('runs','kills','rifts','time'));
  if jsonb_array_length(rows) <> 4 or exists (select from jsonb_array_elements(rows) x where x->>'progress' <> '0') then
    raise exception 'Los contratos nuevos no empiezan en cero';
  end if;
  begin
    perform public.neon_claim(rows->0->>'id');
    raise exception 'Se concedió una recompensa sin completar';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_submit_run(ticket,120,1250,26,1,'solo');
  rows := (select jsonb_agg(x order by n) from jsonb_array_elements(public.neon_profile()->'recurring') with ordinality as j(x,n) where x->>'metric' in ('runs','kills','rifts','time'));
  if (select count(*) from jsonb_array_elements(rows) x where x->>'progress' <> '0') <> 4 then
    raise exception 'Una run no acreditó los dos períodos: %',rows;
  end if;
  perform public.neon_submit_run(ticket,120,1250,26,1,'solo');
  if (select jsonb_agg(x order by n) from jsonb_array_elements(public.neon_profile()->'recurring') with ordinality as j(x,n) where x->>'metric' in ('runs','kills','rifts','time')) <> rows then raise exception 'La repetición de una run se registró otra vez'; end if;

  select x into mission from jsonb_array_elements(rows) x where x->>'period'='daily' limit 1;
  total_before := (public.neon_profile()->>'neons')::bigint;
  result := public.neon_claim(mission->>'id');
  if (result->>'neons')::bigint <> total_before+(mission->>'reward')::bigint then
    raise exception 'La recompensa no pasó a la cartera';
  end if;
  if not exists (select from jsonb_array_elements(result->'recurring') x
      where x->>'id'=mission->>'id' and x->>'claimed'='true') then
    raise exception 'No se marcó el contrato como reclamado';
  end if;
  if public.neon_claim(mission->>'id') <> result then raise exception 'Se duplicó el premio'; end if;
  prior_start := left(mission->>'starts',10)::date-1;
  begin
    perform public.neon_claim('daily:'||to_char(prior_start,'YYYY-MM-DD')||':'||(mission->>'metric'));
    raise exception 'Se pudo cobrar una misión caducada';
  exception when invalid_parameter_value then null;
  end;

  begin
    perform 1 from neon_private.recurring_progress;
    raise exception 'Se pudo acceder directamente a las filas privadas';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a102',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a102","role":"authenticated"}',true);
do $$
begin
  if exists (select from jsonb_array_elements(public.neon_profile()->'recurring') x
    where x->>'progress'<>'0' or x->>'claimed'<>'false') then
    raise exception 'El progreso de otro piloto no está aislado';
  end if;
end;
$$;
rollback;
