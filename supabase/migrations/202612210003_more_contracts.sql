-- Expand the daily and weekly contracts without changing their original slots.
begin;
-- Pause ticket writes while installing the trigger and backfilling the two open periods.
set local lock_timeout='5s';
lock table neon_private.run_tickets in exclusive mode;
alter table neon_private.recurring_progress
 add column damage bigint not null default 0 check (damage>=0),
 add column skill_uses bigint not null default 0 check (skill_uses>=0),
 add column echo_kills bigint not null default 0 check (echo_kills>=0),
 add column shots bigint not null default 0 check (shots>=0),
 add column score bigint not null default 0 check (score>=0),
 add column max_level bigint not null default 0 check (max_level>=0);

alter function neon_private.recurring_catalog(timestamptz) rename to recurring_legacy_catalog;
create function neon_private.recurring_catalog(at_time timestamptz)
returns table(id text,cadence text,period_start date,period_end date,metric text,goal integer,reward integer)
language sql stable security invoker set search_path = '' as $$
 with legacy as (select * from neon_private.recurring_legacy_catalog(at_time)),
 periods as (
  select distinct l.cadence,l.period_start,l.period_end,
   case l.cadence when 'daily' then l.period_start-date '1970-01-01'+2
   else (l.period_start-date '1970-01-05')/7 end as idx from legacy l
 ),
 cards(slot,metric,daily_goal,daily_reward,weekly_goal,weekly_reward) as (values
  (0,'damage',5000,110,40000,300),(1,'skills',20,100,160,280),(2,'echoKills',15,120,100,320),
  (3,'shots',180,105,1500,270),(4,'score',18000,115,150000,310),(5,'level',12,110,32,300)
 )
 select l.* from legacy l
 union all
 select p.cadence||':'||to_char(p.period_start,'YYYY-MM-DD')||':'||c.metric,p.cadence,p.period_start,p.period_end,c.metric,
  case p.cadence when 'daily' then c.daily_goal else c.weekly_goal end,
  case p.cadence when 'daily' then c.daily_reward else c.weekly_reward end
 from periods p join cards c on (((c.slot-p.idx)%6+6)%6)<2;
$$;

create function neon_private.contract_stat(p_stats jsonb,p_key text)
returns bigint language sql immutable set search_path = '' as $$
 select case when jsonb_typeof(p_stats->p_key)='number' and (p_stats->>p_key) ~ '^[0-9]{1,10}$'
  then (p_stats->>p_key)::bigint else 0 end;
$$;
create function neon_private.contract_flight(p neon_private.run_tickets)
returns table(damage bigint,skill_uses bigint,echo_kills bigint,shots bigint,score bigint,max_level bigint)
language sql immutable set search_path = '' as $$
 select
  least(neon_private.contract_stat(p.run_stats,'damageDealt'),3000+600::bigint*greatest(0,p.run_seconds)),
  least(neon_private.contract_stat(p.run_stats,'skillsUsed'),10+5::bigint*greatest(0,p.run_seconds)),
  least(neon_private.contract_stat(p.run_stats,'echoKills'),greatest(0,p.run_kills)::bigint),
  least(neon_private.contract_stat(p.run_stats,'shotsFired'),50+20::bigint*greatest(0,p.run_seconds)),
  greatest(0,p.run_score)::bigint,
  least(neon_private.contract_stat(p.run_stats,'level'),2+greatest(0,p.run_seconds)::bigint/2);
$$;
create function neon_private.contract_progress(p neon_private.recurring_progress,p_metric text)
returns bigint language sql immutable set search_path = '' as $$
 select case p_metric when 'runs' then p.runs when 'kills' then p.kills when 'rifts' then p.rifts when 'time' then p.seconds
  when 'damage' then p.damage when 'skills' then p.skill_uses when 'echoKills' then p.echo_kills
  when 'shots' then p.shots when 'score' then p.score when 'level' then p.max_level end;
$$;

-- Reconstruct only new counters for active periods, independently of already
-- credited/claimed daily and weekly legacy contracts.
with periods as (
 select distinct cadence,period_start,period_end from neon_private.recurring_catalog(statement_timestamp())
)
insert into neon_private.recurring_progress as dst
 (user_id,cadence,period_start,damage,skill_uses,echo_kills,shots,score,max_level)
select t.user_id,p.cadence,p.period_start,sum(f.damage),sum(f.skill_uses),sum(f.echo_kills),sum(f.shots),sum(f.score),max(f.max_level)
from periods p join neon_private.run_tickets t
 on t.submitted_at >= (p.period_start::timestamp at time zone 'UTC')
 and t.submitted_at < (p.period_end::timestamp at time zone 'UTC')
 and t.run_seconds is not null and t.run_abandoned is false
cross join lateral neon_private.contract_flight(t) f
group by t.user_id,p.cadence,p.period_start
on conflict (user_id,cadence,period_start) do update set
 damage=excluded.damage,skill_uses=excluded.skill_uses,echo_kills=excluded.echo_kills,
 shots=excluded.shots,score=excluded.score,max_level=excluded.max_level;

create function neon_private.contract_on_flight()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into neon_private.recurring_progress as p
  (user_id,cadence,period_start,damage,skill_uses,echo_kills,shots,score,max_level)
 select new.user_id,c.cadence,c.period_start,f.damage,f.skill_uses,f.echo_kills,f.shots,f.score,f.max_level
 from (select distinct cadence,period_start from neon_private.recurring_catalog(statement_timestamp())) c
 cross join lateral neon_private.contract_flight(new) f
 on conflict (user_id,cadence,period_start) do update set
  damage=p.damage+excluded.damage,skill_uses=p.skill_uses+excluded.skill_uses,
  echo_kills=p.echo_kills+excluded.echo_kills,shots=p.shots+excluded.shots,
  score=p.score+excluded.score,max_level=greatest(p.max_level,excluded.max_level);
 return new;
end;
$$;
create trigger neon_contract_on_flight after update of submitted_at on neon_private.run_tickets
 for each row when (old.submitted_at is null and new.submitted_at is not null
  and new.run_seconds is not null and new.run_abandoned is false)
 execute function neon_private.contract_on_flight();

create or replace function neon_private.recurring_profile()
returns jsonb language sql stable security definer set search_path = '' as $$
 select jsonb_build_object('recurring',coalesce(jsonb_agg(jsonb_build_object(
  'id',c.id,'period',c.cadence,'metric',c.metric,'goal',c.goal,'reward',c.reward,
  'progress',least(c.goal,coalesce(neon_private.contract_progress(r,c.metric),0)),
  'claimed',coalesce(c.metric=any(r.claimed),false),
  'starts',to_char(c.period_start,'YYYY-MM-DD')||'T00:00:00Z',
  'ends',to_char(c.period_end,'YYYY-MM-DD')||'T00:00:00Z'
 ) order by (c.metric not in ('runs','kills','rifts','time')),c.cadence,c.metric),'[]'::jsonb))
 from neon_private.recurring_catalog(statement_timestamp()) c
 cross join (select neon_private.user_id() uid) u
 left join neon_private.recurring_progress r
  on r.user_id=u.uid and r.cadence=c.cadence and r.period_start=c.period_start;
$$;

create or replace function neon_private.claim_recurring(p_mission text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 uid uuid:=neon_private.ensure_pilot();
 mission record;
 progress neon_private.recurring_progress;
 pilot neon_private.pilots;
begin
 select c.* into mission from neon_private.recurring_catalog(statement_timestamp()) c where c.id=p_mission;
 if not found then raise exception using errcode='22023',message='Ese contrato no pertenece al período activo.'; end if;
 select p.* into strict pilot from neon_private.pilots p where p.user_id=uid for update;
 select r.* into progress from neon_private.recurring_progress r
 where r.user_id=uid and r.cadence=mission.cadence and r.period_start=mission.period_start for update;
 if not found then raise exception using errcode='22023',message='Todavía no has completado el contrato.'; end if;
 if mission.metric=any(progress.claimed) then return neon_private.profile_json(pilot); end if;
 if coalesce(neon_private.contract_progress(progress,mission.metric),0)<mission.goal then
  raise exception using errcode='22023',message='Todavía no has completado el contrato.';
 end if;
 update neon_private.recurring_progress r set claimed=array_append(r.claimed,mission.metric)
 where r.user_id=uid and r.cadence=mission.cadence and r.period_start=mission.period_start;
 update neon_private.pilots p set neons=p.neons+mission.reward where p.user_id=uid returning p.* into pilot;
 return neon_private.profile_json(pilot);
end;
$$;
revoke all on function neon_private.recurring_catalog(timestamptz),neon_private.contract_stat(jsonb,text),
 neon_private.contract_flight(neon_private.run_tickets),neon_private.contract_progress(neon_private.recurring_progress,text),
 neon_private.contract_on_flight() from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
