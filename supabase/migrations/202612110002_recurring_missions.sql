-- Contratos recurrentes de NEON SURVIVOR: UTC, rotación y cobro único por período.
begin;
create table neon_private.recurring_progress (
  user_id uuid not null references neon_private.pilots(user_id) on delete cascade,
  cadence text not null check (cadence in ('daily','weekly')),
  period_start date not null,
  runs bigint not null default 0 check (runs >= 0),
  kills bigint not null default 0 check (kills >= 0),
  rifts bigint not null default 0 check (rifts >= 0),
  seconds bigint not null default 0 check (seconds >= 0),
  claimed text[] not null default array[]::text[],
  primary key(user_id,cadence,period_start)
);
alter table neon_private.recurring_progress enable row level security;
revoke all on neon_private.recurring_progress from public, anon, authenticated;

-- El identificador incluye el inicio del período y no se reutiliza al rotar.
-- Dos cartas consecutivas del catálogo, avanzando una posición cada período.
create function neon_private.recurring_catalog(at_time timestamptz)
returns table(id text,cadence text,period_start date,period_end date,metric text,goal integer,reward integer)
language sql stable security invoker set search_path = '' as $$
  with utc as (select (at_time at time zone 'UTC')::date as today),
  dates as (select today, today - (extract(isodow from today)::int - 1) as monday from utc),
  periods as (
    select 'daily'::text as cadence,today as starts,today+1 as ends,
      ((today-date '1970-01-01') % 3 + 3) % 3 as rotation,3 as size from dates
    union all
    select 'weekly',monday,monday+7,(((monday-date '1970-01-05')/7) % 4 + 4) % 4,4 from dates
  ),
  cards(cadence,slot,metric,goal,reward) as (values
    ('daily',0,'kills',25,80),('daily',1,'time',120,90),('daily',2,'rifts',1,110),
    ('weekly',0,'kills',180,200),('weekly',1,'time',900,240),
    ('weekly',2,'rifts',4,270),('weekly',3,'runs',8,220)
  )
  select p.cadence || ':' || to_char(p.starts,'YYYY-MM-DD') || ':' || c.metric,
    p.cadence,p.starts,p.ends,c.metric,c.goal,c.reward
  from periods as p join cards as c on c.cadence=p.cadence
    and ((c.slot-p.rotation+p.size) % p.size) < 2;
$$;

create function neon_private.recurring_profile()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('recurring',coalesce(jsonb_agg(jsonb_build_object(
    'id',c.id,'period',c.cadence,'metric',c.metric,'goal',c.goal,'reward',c.reward,
    'progress',least(c.goal,coalesce(case c.metric
      when 'runs' then r.runs when 'kills' then r.kills
      when 'rifts' then r.rifts when 'time' then r.seconds end,0)),
    'claimed',coalesce(c.metric=any(r.claimed),false),
    'starts',to_char(c.period_start,'YYYY-MM-DD') || 'T00:00:00Z',
    'ends',to_char(c.period_end,'YYYY-MM-DD') || 'T00:00:00Z'
  ) order by c.cadence,c.metric),'[]'::jsonb))
  from neon_private.recurring_catalog(statement_timestamp()) as c
  cross join (select neon_private.user_id() as uid) as u
  left join neon_private.recurring_progress as r
    on r.user_id=u.uid and r.cadence=c.cadence and r.period_start=c.period_start;
$$;

-- El resultado validado ya se acredita de forma idempotente en submit_run.
-- Capturamos el delta en esa misma transacción; no se añade otra entrada pública.
create function neon_private.recurring_on_run()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into neon_private.recurring_progress as p
    (user_id,cadence,period_start,runs,kills,rifts,seconds)
  select new.user_id,c.cadence,c.period_start,new.runs-old.runs,new.kills-old.kills,
    new.rifts-old.rifts,new.total_time-old.total_time
  from (select distinct cadence,period_start
    from neon_private.recurring_catalog(statement_timestamp())) as c
  on conflict (user_id,cadence,period_start) do update set
    runs=p.runs+excluded.runs,kills=p.kills+excluded.kills,
    rifts=p.rifts+excluded.rifts,seconds=p.seconds+excluded.seconds;
  return new;
end;
$$;
create trigger neon_recurring_on_run after update of runs on neon_private.pilots
for each row when (new.runs > old.runs) execute function neon_private.recurring_on_run();

create function neon_private.claim_recurring(p_mission text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := neon_private.ensure_pilot();
  mission record;
  progress neon_private.recurring_progress;
  pilot neon_private.pilots;
  amount bigint;
begin
  select c.* into mission from neon_private.recurring_catalog(statement_timestamp()) as c where c.id=p_mission;
  if not found then
    raise exception using errcode='22023', message='Ese contrato no pertenece al período activo.';
  end if;
  -- Bloquear piloto antes que progreso igual que en submit_run + trigger.
  select p.* into strict pilot from neon_private.pilots as p where p.user_id=uid for update;
  select r.* into progress from neon_private.recurring_progress as r
  where r.user_id=uid and r.cadence=mission.cadence and r.period_start=mission.period_start
  for update;
  if not found then
    raise exception using errcode='22023', message='Todavía no has completado el contrato.';
  end if;
  if mission.metric=any(progress.claimed) then return neon_private.profile_json(pilot); end if;
  amount := case mission.metric when 'runs' then progress.runs when 'kills' then progress.kills
    when 'rifts' then progress.rifts when 'time' then progress.seconds end;
  if amount < mission.goal then
    raise exception using errcode='22023', message='Todavía no has completado el contrato.';
  end if;
  update neon_private.recurring_progress as r set claimed=array_append(r.claimed,mission.metric)
  where r.user_id=uid and r.cadence=mission.cadence and r.period_start=mission.period_start;
  update neon_private.pilots as p set neons=p.neons+mission.reward where p.user_id=uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create or replace function public.neon_profile()
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.profile();
  return payload || neon_private.recurring_profile();
end;
$$;
create or replace function public.neon_claim(p_mission text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  if p_mission like 'daily:%' or p_mission like 'weekly:%' then
    payload := neon_private.claim_recurring(p_mission);
  else
    payload := neon_private.claim(p_mission);
  end if;
  return payload || neon_private.recurring_profile();
end;
$$;

-- Las operaciones anteriores siguen devolviendo el mismo perfil completo.
create or replace function public.neon_buy(p_item text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.buy(p_item);
  return payload || neon_private.recurring_profile();
end;
$$;
create or replace function public.neon_equip(p_skin text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.equip(p_skin);
  return payload || neon_private.recurring_profile();
end;
$$;
create or replace function public.neon_submit_run(p_run uuid,p_time int,p_score int,p_kills int,p_rifts int,p_mode text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.submit_run(p_run,p_time,p_score,p_kills,p_rifts,p_mode);
  return payload || neon_private.recurring_profile();
end;
$$;

revoke all on function neon_private.recurring_catalog(timestamptz),
 neon_private.recurring_profile(),neon_private.recurring_on_run(),neon_private.claim_recurring(text)
 from public, anon, authenticated;
grant execute on function neon_private.recurring_profile(),neon_private.claim_recurring(text) to authenticated;
notify pgrst,'reload schema';
commit;
