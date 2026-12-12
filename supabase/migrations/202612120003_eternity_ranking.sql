-- Clasificación casual por daño a La Eternidad. Nunca concede neones extra.
begin;

alter table neon_private.pilots
  add column best_eternity_damage integer not null default 0
    check (best_eternity_damage between 0 and 100000000),
  add column best_eternity_time integer not null default 0
    check (best_eternity_time = 0 or best_eternity_time between 1200 and 28800),
  add constraint neon_eternity_mark_complete
    check ((best_eternity_damage = 0) = (best_eternity_time = 0));

create index neon_pilots_eternity_idx
  on neon_private.pilots (best_eternity_damage desc, best_eternity_time, user_id)
  where best_eternity_damage > 0;

create function neon_private.eternity_rankings()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('eternity', coalesce(jsonb_agg(
    jsonb_build_object('name', r.display_name, 'time', r.best_eternity_time,
      'eternityDamage', r.best_eternity_damage)
    order by r.best_eternity_damage desc, r.best_eternity_time, r.user_id
  ), '[]'::jsonb))
  from (
    select p.display_name, p.best_eternity_time, p.best_eternity_damage, p.user_id
    from neon_private.pilots p where p.best_eternity_damage > 0
    order by p.best_eternity_damage desc, p.best_eternity_time, p.user_id
    limit 10
  ) r;
$$;

create function neon_private.submit_eternity(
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
  if ticket.submitted_at is not null then return neon_private.profile(); end if;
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

create or replace function public.neon_rankings()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select neon_private.rankings() || neon_private.eternity_rankings();
$$;
create function public.neon_submit_eternity(
  p_run uuid, p_time int, p_score int, p_kills int, p_rifts int, p_mode text, p_eternity_damage int
)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare payload jsonb;
begin
  payload := neon_private.submit_eternity(p_run,p_time,p_score,p_kills,p_rifts,p_mode,p_eternity_damage);
  return payload || neon_private.recurring_profile();
end;
$$;

revoke all on function neon_private.eternity_rankings(),
  neon_private.submit_eternity(uuid,int,int,int,int,text,int),
  public.neon_submit_eternity(uuid,int,int,int,int,text,int) from public, anon, authenticated;
grant execute on function neon_private.eternity_rankings() to anon, authenticated;
grant execute on function neon_private.submit_eternity(uuid,int,int,int,int,text,int),
  public.neon_submit_eternity(uuid,int,int,int,int,text,int) to authenticated;
notify pgrst,'reload schema';
commit;
