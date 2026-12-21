-- Development-only fixtures, all changes rolled back.
begin;
do $$
declare count_extra int;
begin
 if exists (
  select * from neon_private.recurring_legacy_catalog('2026-12-11T12:00:00Z')
  except select * from neon_private.recurring_catalog('2026-12-11T12:00:00Z')
 ) then raise exception 'Se modificaron contratos anteriores.'; end if;
 select count(*) into count_extra from neon_private.recurring_catalog('2026-12-11T12:00:00Z')
 where metric not in ('kills','runs','rifts','time');
 if count_extra<>4 then raise exception 'No hay dos contratos adicionales por período.'; end if;
 if (select count(distinct metric) from generate_series(timestamp '2026-12-07',timestamp '2026-12-12',interval '1 day') d
   cross join lateral neon_private.recurring_catalog(d at time zone 'UTC') c
   where c.cadence='daily' and c.metric not in ('kills','runs','rifts','time'))<>6
 then raise exception 'No rotan los seis tipos nuevos.'; end if;
end;
$$;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values ('c9dd9819-2183-4ea6-9abc-9138c172a801','authenticated','authenticated','many-contracts@example.invalid','{"display_name":"many_contracts"}');
set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a801',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a801","role":"authenticated"}',true);
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a811');
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a812');
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a813');
select public.neon_start_run('c9dd9819-2183-4ea6-9abc-9138c172a814');
reset role;
update neon_private.run_tickets r set started_at=clock_timestamp()-interval '25 minutes'
where r.user_id='c9dd9819-2183-4ea6-9abc-9138c172a801';

insert into neon_private.recurring_progress(user_id,cadence,period_start,runs,kills,rifts,seconds,claimed)
select 'c9dd9819-2183-4ea6-9abc-9138c172a801',c.cadence,c.period_start,4,50,5,1200,array_agg(c.metric)
from neon_private.recurring_legacy_catalog(statement_timestamp()) c group by c.cadence,c.period_start;

set local role authenticated;
do $$
declare x jsonb;
 rows jsonb;
 mission jsonb;
 before_balance bigint;
 receipt jsonb;
 historic jsonb;
 a constant uuid:='c9dd9819-2183-4ea6-9abc-9138c172a811';
 b constant uuid:='c9dd9819-2183-4ea6-9abc-9138c172a812';
 c constant uuid:='c9dd9819-2183-4ea6-9abc-9138c172a813';
 d constant uuid:='c9dd9819-2183-4ea6-9abc-9138c172a814';
 stats constant jsonb:='{"damageDealt":900000,"skillsUsed":10000,"echoKills":200,"shotsFired":999999,"level":70}';
begin
 rows:=public.neon_profile()->'recurring';
 if exists (select from jsonb_array_elements(rows) with ordinality as j(item,n)
   where (n<=4) is distinct from ((item->>'metric') in ('runs','kills','rifts','time'))) then
  raise exception 'El prefijo de cuatro contratos no es compatible con los clientes anteriores.';
 end if;
 if jsonb_array_length(rows)<>8 or (select count(*) from jsonb_array_elements(rows) e where e->>'claimed'='true')<>4 then
  raise exception 'El catálogo no preserva las antiguas reclamaciones o no muestra ocho contratos.';
 end if;
 select e into historic from jsonb_array_elements(rows) e where e->>'claimed'='true' limit 1;
 select e into mission from jsonb_array_elements(rows) e where e->>'period'='daily' and e->>'claimed'='false' limit 1;
 begin perform public.neon_claim(mission->>'id'); raise exception 'Se abonó un contrato pendiente.';
 exception when invalid_parameter_value then null; end;
 x:=public.neon_submit_flight(a,1200,20000,100,1,'solo',0,false,false,stats);
 if not exists(select 1 from jsonb_array_elements(x->'recurring') e
  where e->>'id'=mission->>'id' and e->>'progress'=e->>'goal') then
  raise exception 'La respuesta del vuelo no contiene el progreso de telemetría.';
 end if;
 perform public.neon_submit_flight(a,1200,50000,100,1,'solo',0,false,false,stats);
 perform public.neon_submit_flight(b,1200,50000,200,1,'solo',0,true,false,stats);
 perform public.neon_submit_run(c,1200,1000,4,1,'solo');
 perform public.neon_submit_flight(d,1200,0,0,0,'solo',0,false,false,'{"level":20}');
 before_balance:=(public.neon_profile()->>'neons')::bigint;
 receipt:=public.neon_claim(historic->>'id');
 if (receipt->>'neons')::bigint<>before_balance then raise exception 'Se volvió a pagar un contrato anterior.'; end if;
 receipt:=public.neon_claim(mission->>'id');
 if (receipt->>'neons')::bigint <> before_balance+(mission->>'reward')::bigint
  or not exists(select 1 from jsonb_array_elements(receipt->'recurring') e where e->>'id'=mission->>'id' and e->>'claimed'='true') then
  raise exception 'Recompensa nueva no abonada correctamente.';
 end if;
 if public.neon_claim(mission->>'id')<>receipt then raise exception 'Se duplicó una recompensa nueva.'; end if;
end;
$$;
reset role;
do $$
declare r neon_private.recurring_progress;
begin
 for r in select p.* from neon_private.recurring_progress p where p.user_id='c9dd9819-2183-4ea6-9abc-9138c172a801'
 loop
  if (r.damage,r.skill_uses,r.echo_kills,r.shots,r.score,r.max_level) is distinct from
     (723000::bigint,6010::bigint,100::bigint,24050::bigint,21000::bigint,70::bigint)
  then raise exception 'Límites, mejor nivel o idempotencia incorrectos: %',r; end if;
 end loop;
end;
$$;
rollback;
