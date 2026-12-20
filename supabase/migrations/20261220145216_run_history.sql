-- Per-flight records: private telemetry, shared rankings, and half-rate withdrawals.
begin;

alter table neon_private.run_tickets
  add column run_seconds integer,
  add column run_score integer,
  add column run_kills integer,
  add column run_rifts integer,
  add column run_mode text,
  add column run_eternity integer,
  add column run_abandoned boolean,
  add column run_won boolean,
  add column run_stats jsonb;

-- Only the historical personal bests exist before this migration. Keep those
-- marks, without pretending to reconstruct old individual runs or telemetry.
create table neon_private.legacy_run_marks (
  user_id uuid not null references neon_private.pilots(user_id) on delete cascade,
  category text not null check (category in ('time','score','eternity')),
  seconds integer not null,
  score integer not null,
  eternity integer not null,
  primary key(user_id, category)
);
alter table neon_private.legacy_run_marks enable row level security;
revoke all on neon_private.legacy_run_marks from public, anon, authenticated;

insert into neon_private.legacy_run_marks(user_id,category,seconds,score,eternity)
select p.user_id, m.category, m.seconds, m.score, m.eternity
from neon_private.pilots p
cross join lateral (values
  ('time', p.best_time, p.best_time_score, 0),
  ('score',p.best_score_time,p.best_score,0),
  ('eternity',p.best_eternity_time,0,p.best_eternity_damage)
) m(category,seconds,score,eternity)
where (m.category <> 'eternity' and p.runs > 0) or m.eternity > 0;

create index neon_flight_history_idx on neon_private.run_tickets(user_id,submitted_at desc,id)
  where run_seconds is not null;
create index neon_flight_time_idx on neon_private.run_tickets(run_seconds desc,run_score desc,id)
  where run_seconds is not null and run_abandoned = false;
create index neon_flight_score_idx on neon_private.run_tickets(run_score desc,run_seconds desc,id)
  where run_seconds is not null and run_abandoned = false;
create index neon_flight_eternity_idx on neon_private.run_tickets(run_eternity desc,run_seconds,id)
  where run_abandoned = false and run_eternity > 0;

-- Accept only compact, typed, known telemetry; no arbitrary JSON is persisted.
create function neon_private.clean_flight_stats(p_stats jsonb, p_time int, p_won boolean)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare cleaned jsonb;
declare defeat integer;
begin
  if p_stats is null or jsonb_typeof(p_stats) <> 'object' or pg_column_size(p_stats) > 1024 then
    raise exception using errcode='22023', message='Estadísticas de partida inválidas.';
  end if;
  select coalesce(jsonb_object_agg(f.key, p_stats->f.key), '{}'::jsonb) into cleaned
  from (values
    ('damageDealt', 1000000000), ('damageTaken', 1000000000), ('level', 10000),
    ('shotsFired', 10000000), ('skillsUsed', 10000000), ('echoKills', 350000),
    ('eternityDefeatedAt',28800)
  ) f(key,max_value)
  where case when jsonb_typeof(p_stats->f.key) = 'number' and
    (p_stats->>f.key) ~ '^[0-9]{1,10}$'
    then (p_stats->>f.key)::numeric <= f.max_value else false end;
  defeat := (cleaned->>'eternityDefeatedAt')::integer;
  if not p_won or defeat is null or defeat < 2400 or defeat > p_time then
    cleaned := cleaned - 'eternityDefeatedAt';
  end if;
  return cleaned;
end;
$$;

create function neon_private.submit_flight(
  p_run uuid, p_time int, p_score int, p_kills int, p_rifts int, p_mode text,
  p_eternity_damage int, p_abandoned boolean, p_won boolean, p_stats jsonb
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare ticket neon_private.run_tickets;
declare pilot neon_private.pilots;
declare reward integer;
declare details jsonb;
declare now_at timestamptz;
begin
  select r.* into ticket from neon_private.run_tickets r
    where r.id=p_run and r.user_id=uid for update;
  if not found then
    raise exception using errcode='22023', message='No hay una partida iniciada con este identificador.';
  end if;
  if ticket.submitted_at is not null then
    return (select neon_private.profile_json(p) from neon_private.pilots p where p.user_id=uid)
      || jsonb_build_object('runReward', ticket.reward_neons);
  end if;

  now_at := clock_timestamp();
  if p_mode is null or p_mode not in ('solo','local','host','guest','lan','cloud')
    or p_abandoned is null or p_won is null or (p_won and p_abandoned)
    or p_time is null or p_time not between (case when p_abandoned then 0 else 1 end) and 28800
    or p_score is null or p_score not between 0 and 288500000
    or p_kills is null or p_kills not between 0 and 350000
    or p_rifts is null or p_rifts not between 0 and 3000
    or p_eternity_damage is null or p_eternity_damage not between 0 and 100000000
    or (p_eternity_damage > 0 and p_time < 1200)
    or p_score > 500000 + p_time * 10000
    or p_kills > 30 + p_time * 12
    or p_rifts > 2 + p_time / 15
    or now_at - ticket.started_at > interval '12 hours'
    or p_time > extract(epoch from (now_at - ticket.started_at)) + 15
  then raise exception using errcode='22023', message='El resultado no coincide con la partida iniciada.'; end if;

  details := neon_private.clean_flight_stats(p_stats,p_time,p_won);
  reward := neon_private.run_reward(p_time,p_kills,p_rifts);
  if p_abandoned then
    reward := reward / 2;
    -- The runs trigger drives contract credits; leave it and all competitive stats untouched.
    update neon_private.pilots p set neons=p.neons+reward where p.user_id=uid returning p.* into pilot;
  else
    update neon_private.pilots p set
      neons=p.neons+reward, runs=p.runs+1, total_time=p.total_time+p_time,
      kills=p.kills+p_kills, rifts=p.rifts+p_rifts,
      best_time=greatest(p.best_time,p_time),
      best_time_score=case when (p_time,p_score) > (p.best_time,p.best_time_score) then p_score else p.best_time_score end,
      best_score=greatest(p.best_score,p_score),
      best_score_time=case when (p_score,p_time) > (p.best_score,p.best_score_time) then p_time else p.best_score_time end,
      best_eternity_damage=greatest(p.best_eternity_damage,p_eternity_damage),
      best_eternity_time=case when p_eternity_damage>0 and
        (p_eternity_damage>p.best_eternity_damage or (p_eternity_damage=p.best_eternity_damage and p_time<p.best_eternity_time))
        then p_time else p.best_eternity_time end
    where p.user_id=uid returning p.* into pilot;
  end if;

  update neon_private.run_tickets r set submitted_at=now_at,reward_neons=reward,
    run_seconds=p_time,run_score=p_score,run_kills=p_kills,run_rifts=p_rifts,run_mode=p_mode,
    run_eternity=p_eternity_damage,run_abandoned=p_abandoned,run_won=p_won,run_stats=details
    where r.id=ticket.id;
  return neon_private.profile_json(pilot) || jsonb_build_object('runReward',reward);
end;
$$;

-- Older clients can still settle a normal run. Newer clients send telemetry.
create or replace function neon_private.submit_run(
  p_run uuid,p_time int,p_score int,p_kills int,p_rifts int,p_mode text
)
returns jsonb language sql security invoker set search_path = '' as $$
  select neon_private.submit_flight(p_run,p_time,p_score,p_kills,p_rifts,p_mode,0,false,false,'{}'::jsonb);
$$;

create or replace function neon_private.submit_eternity(
  p_run uuid,p_time int,p_score int,p_kills int,p_rifts int,p_mode text,p_eternity_damage int
)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  if p_eternity_damage is null or p_eternity_damage <= 0 then
    raise exception using errcode='22023', message='La marca de daño no corresponde a una partida de La Eternidad.';
  end if;
  return neon_private.submit_flight(p_run,p_time,p_score,p_kills,p_rifts,p_mode,p_eternity_damage,false,false,'{}'::jsonb);
end;
$$;

create function neon_private.run_history()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(r.run_stats || jsonb_build_object(
    'time',r.run_seconds,'score',r.run_score,'kills',r.run_kills,'rifts',r.run_rifts,'mode',r.run_mode,
    'eternityDamage',r.run_eternity,'abandoned',r.run_abandoned,'won',r.run_won,
    'endedAt',r.submitted_at,'runReward',r.reward_neons
  ) order by r.submitted_at desc,r.id),'[]'::jsonb)
  from (
    select * from neon_private.run_tickets t
    where t.user_id=(select neon_private.user_id()) and t.run_seconds is not null
    order by t.submitted_at desc,t.id limit 10
  ) r;
$$;

-- Top ten by actual flight, not by player. Only the public alias and mark
-- leave this function; no ticket IDs, timestamps, profile IDs or telemetry.
create function neon_private.flight_rankings()
returns jsonb language sql stable security definer set search_path = '' as $$
  with
  time_runs as (
    (select r.user_id,r.run_seconds as seconds,r.run_score as score,r.id from neon_private.run_tickets r
      where r.run_seconds is not null and r.run_abandoned=false
      order by r.run_seconds desc,r.run_score desc,r.id limit 10)
    union all
    (select m.user_id,m.seconds,m.score,m.user_id from neon_private.legacy_run_marks m
      where m.category='time' order by m.seconds desc,m.score desc,m.user_id limit 10)
  ),
  score_runs as (
    (select r.user_id,r.run_seconds as seconds,r.run_score as score,r.id from neon_private.run_tickets r
      where r.run_seconds is not null and r.run_abandoned=false
      order by r.run_score desc,r.run_seconds desc,r.id limit 10)
    union all
    (select m.user_id,m.seconds,m.score,m.user_id from neon_private.legacy_run_marks m
      where m.category='score' order by m.score desc,m.seconds desc,m.user_id limit 10)
  ),
  eternity_runs as (
    (select r.user_id,r.run_seconds as seconds,r.run_eternity as damage,r.id from neon_private.run_tickets r
      where r.run_eternity>0 and r.run_abandoned=false
      order by r.run_eternity desc,r.run_seconds,r.id limit 10)
    union all
    (select m.user_id,m.seconds,m.eternity,m.user_id from neon_private.legacy_run_marks m
      where m.category='eternity' order by m.eternity desc,m.seconds,m.user_id limit 10)
  )
  select jsonb_build_object(
    'time', coalesce((select jsonb_agg(jsonb_build_object('name',p.display_name,'time',r.seconds,'score',r.score)
      order by r.seconds desc,r.score desc,r.id)
      from (select * from time_runs order by seconds desc,score desc,id limit 10) r
      join neon_private.pilots p using(user_id)), '[]'::jsonb),
    'score', coalesce((select jsonb_agg(jsonb_build_object('name',p.display_name,'time',r.seconds,'score',r.score)
      order by r.score desc,r.seconds desc,r.id)
      from (select * from score_runs order by score desc,seconds desc,id limit 10) r
      join neon_private.pilots p using(user_id)), '[]'::jsonb),
    'eternity', coalesce((select jsonb_agg(jsonb_build_object('name',p.display_name,'time',r.seconds,'eternityDamage',r.damage)
      order by r.damage desc,r.seconds,r.id)
      from (select * from eternity_runs order by damage desc,seconds,id limit 10) r
      join neon_private.pilots p using(user_id)), '[]'::jsonb)
  );
$$;

create or replace function public.neon_rankings()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select neon_private.flight_rankings();
$$;
create function public.neon_run_history()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select neon_private.run_history();
$$;
create function public.neon_submit_flight(
  p_run uuid,p_time int,p_score int,p_kills int,p_rifts int,p_mode text,
  p_eternity_damage int,p_abandoned boolean,p_won boolean,p_stats jsonb
)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.submit_flight(p_run,p_time,p_score,p_kills,p_rifts,p_mode,p_eternity_damage,p_abandoned,p_won,p_stats);
  return payload || neon_private.recurring_profile();
end;
$$;

revoke all on function neon_private.clean_flight_stats(jsonb,int,boolean),
  neon_private.submit_flight(uuid,int,int,int,int,text,int,boolean,boolean,jsonb),
  neon_private.run_history(),neon_private.flight_rankings(),
  public.neon_run_history(),public.neon_submit_flight(uuid,int,int,int,int,text,int,boolean,boolean,jsonb)
  from public,anon,authenticated;
grant execute on function neon_private.submit_flight(uuid,int,int,int,int,text,int,boolean,boolean,jsonb),
  neon_private.run_history(),public.neon_run_history(),
  public.neon_submit_flight(uuid,int,int,int,int,text,int,boolean,boolean,jsonb)
  to authenticated;
grant execute on function neon_private.flight_rankings() to anon,authenticated;

notify pgrst,'reload schema';
commit;
