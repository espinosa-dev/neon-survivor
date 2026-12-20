-- Survival payout, shared between ordinary runs and La Eternidad. Damage never affects neons.
begin;

alter table neon_private.run_tickets
  add column reward_neons integer check (reward_neons between 0 and 3000);

create function neon_private.run_reward(p_time int, p_kills int, p_rifts int)
returns int language sql immutable strict set search_path = '' as $$
  select least(3000, p_time / 2 + p_kills / 2 + p_rifts * 70
    + case when p_time >= 300 then 100 else 0 end
    + case when p_time >= 600 then 150 else 0 end
    + case when p_time >= 900 then 200 else 0 end
    + case when p_time >= 1200 then 350 else 0 end);
$$;
revoke all on function neon_private.run_reward(int,int,int) from public, anon, authenticated;

create or replace function neon_private.submit_run(
  p_run uuid, p_time int, p_score int, p_kills int, p_rifts int, p_mode text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare ticket neon_private.run_tickets;
declare pilot neon_private.pilots;
declare reward integer;
declare now_at timestamptz := clock_timestamp();
begin
  select r.* into ticket from neon_private.run_tickets as r where r.id = p_run and r.user_id = uid for update;
  if not found then
    raise exception using errcode = '22023', message = 'No hay una partida iniciada con este identificador.';
  end if;
  if ticket.submitted_at is not null then
    return (select neon_private.profile_json(p) from neon_private.pilots as p where p.user_id = uid)
      || jsonb_build_object('runReward', ticket.reward_neons);
  end if;
  -- Estos límites detectan incoherencias evidentes; no son un sistema antitrampas.
  if p_mode is null or p_mode not in ('solo', 'local', 'host', 'guest', 'lan', 'cloud')
    or p_time is null or p_time not between 1 and 28800
    or p_score is null or p_score not between 0 and 288500000
    or p_kills is null or p_kills not between 0 and 350000
    or p_rifts is null or p_rifts not between 0 and 3000
    or p_score > 500000 + p_time * 10000
    or p_kills > 30 + p_time * 12
    or p_rifts > 2 + p_time / 15
    or now_at - ticket.started_at > interval '12 hours'
    or p_time > extract(epoch from (now_at - ticket.started_at)) + 15
  then raise exception using errcode = '22023', message = 'El resultado no coincide con la partida iniciada.'; end if;

  reward := neon_private.run_reward(p_time, p_kills, p_rifts);
  update neon_private.pilots as p set
    neons = p.neons + reward, runs = p.runs + 1, total_time = p.total_time + p_time,
    kills = p.kills + p_kills, rifts = p.rifts + p_rifts,
    best_time = greatest(p.best_time, p_time),
    best_time_score = case when (p_time,p_score) > (p.best_time,p.best_time_score) then p_score else p.best_time_score end,
    best_score = greatest(p.best_score, p_score),
    best_score_time = case when (p_score,p_time) > (p.best_score,p.best_score_time) then p_time else p.best_score_time end
  where p.user_id = uid returning p.* into pilot;
  update neon_private.run_tickets as r set submitted_at = now_at, reward_neons = reward where r.id = ticket.id;
  return neon_private.profile_json(pilot) || jsonb_build_object('runReward', reward);
end;
$$;

create or replace function neon_private.submit_eternity(
  p_run uuid, p_time int, p_score int, p_kills int, p_rifts int, p_mode text, p_eternity_damage int
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := neon_private.user_id();
  ticket neon_private.run_tickets;
  payload jsonb;
begin
  -- Igual que submit_run(): el ticket del piloto se bloquea antes del perfil.
  -- Un reintento no registra ni sustituye una marca del ticket ya consumido.
  select r.* into ticket from neon_private.run_tickets r
    where r.id=p_run and r.user_id=uid for update;
  if not found then
    raise exception using errcode='22023', message='No hay una partida iniciada con este identificador.';
  end if;
  if ticket.submitted_at is not null then
    return neon_private.profile() || jsonb_build_object('runReward', ticket.reward_neons);
  end if;
  if p_time is null or p_time < 1200 or p_eternity_damage is null
    or p_eternity_damage not between 1 and 100000000 then
    raise exception using errcode='22023', message='La marca de daño no corresponde a una partida de La Eternidad.';
  end if;

  -- Reutiliza el control de duración, ticket, progreso y premios en esta
  -- misma transacción; la marca es declarada por el juego, no un antitrampas.
  payload := neon_private.submit_run(p_run,p_time,p_score,p_kills,p_rifts,p_mode);
  update neon_private.pilots as p
    set best_eternity_damage=p_eternity_damage, best_eternity_time=p_time
    where p.user_id=uid and (
      p_eternity_damage > p.best_eternity_damage
      or (p_eternity_damage = p.best_eternity_damage and p_time < p.best_eternity_time)
    );
  return payload;
end;
$$;

notify pgrst,'reload schema';
commit;
