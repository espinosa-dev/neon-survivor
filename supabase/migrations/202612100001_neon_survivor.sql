-- NEON SURVIVOR: cuentas, progresión, clasificación casual y salas privadas.
-- Solo se expone el contrato RPC. Las tablas son privadas y las operaciones
-- con privilegios verifican auth.uid() en cada consulta/mutación.
begin;

create schema neon_private;
revoke all on schema neon_private from public, anon, authenticated;
grant usage on schema neon_private to anon, authenticated;
grant usage on schema public to anon, authenticated;

create table neon_private.pilots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  neons bigint not null default 0 check (neons >= 0),
  skins text[] not null default array['default']::text[],
  skin text not null default 'default' check (skin = any (skins)),
  hp integer not null default 0 check (hp between 0 and 5),
  dmg integer not null default 0 check (dmg between 0 and 5),
  speed integer not null default 0 check (speed between 0 and 5),
  runs bigint not null default 0 check (runs >= 0),
  kills bigint not null default 0 check (kills >= 0),
  rifts bigint not null default 0 check (rifts >= 0),
  total_time bigint not null default 0 check (total_time >= 0),
  claimed text[] not null default array[]::text[],
  best_time integer not null default 0,
  best_time_score integer not null default 0,
  best_score integer not null default 0,
  best_score_time integer not null default 0
);

create index neon_pilots_time_idx
  on neon_private.pilots (best_time desc, best_time_score desc, user_id)
  where runs > 0;
create index neon_pilots_score_idx
  on neon_private.pilots (best_score desc, best_score_time desc, user_id)
  where runs > 0;

create table neon_private.run_tickets (
  id uuid primary key,
  user_id uuid not null references neon_private.pilots(user_id) on delete cascade,
  started_at timestamptz not null default clock_timestamp(),
  submitted_at timestamptz
);
create index neon_run_tickets_user_idx on neon_private.run_tickets (user_id, started_at desc);

create table neon_private.rooms (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  topic text unique not null default ('neon-room:' || gen_random_uuid()::text),
  host_id uuid unique not null references auth.users(id) on delete cascade,
  guest_id uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default (clock_timestamp() + interval '4 hours'),
  check (guest_id is distinct from host_id)
);
create index neon_rooms_guest_idx on neon_private.rooms (guest_id) where guest_id is not null;
create index neon_rooms_expiry_idx on neon_private.rooms (expires_at);

alter table neon_private.pilots enable row level security;
alter table neon_private.run_tickets enable row level security;
alter table neon_private.rooms enable row level security;
revoke all on all tables in schema neon_private from public, anon, authenticated;

-- No se confía en metadatos de usuario para autorizar. No se admiten
-- sesiones anónimas en la economía ni en las salas.
create function neon_private.user_id()
returns uuid language plpgsql stable security invoker set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or coalesce(auth.jwt()->>'is_anonymous', 'false') = 'true' then
    raise exception using errcode = '42501', message = 'Inicia sesión con una cuenta.';
  end if;
  return uid;
end;
$$;

create function neon_private.ensure_pilot()
returns uuid language plpgsql security invoker set search_path = '' as $$
declare uid uuid := neon_private.user_id();
declare label text;
begin
  if not exists (select 1 from neon_private.pilots as p where p.user_id = uid) then
    select coalesce(u.raw_user_meta_data->>'display_name', u.raw_user_meta_data->>'name', '')
      into label from auth.users as u where u.id = uid;
    label := left(btrim(regexp_replace(coalesce(label, ''), '[^[:alnum:] _.-]', '', 'g')), 24);
    if char_length(label) < 2 then
      label := 'Piloto-' || upper(left(uid::text, 6));
    end if;
    insert into neon_private.pilots(user_id, display_name) values (uid, label)
      on conflict (user_id) do nothing;
  end if;
  return uid;
end;
$$;

create function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed
  );
$$;

create function neon_private.profile()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
begin
  return (select neon_private.profile_json(p) from neon_private.pilots as p where p.user_id = uid);
end;
$$;

create function neon_private.rankings()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'time', coalesce((
      select jsonb_agg(jsonb_build_object('name', r.display_name, 'time', r.best_time, 'score', r.best_time_score)
        order by r.best_time desc, r.best_time_score desc, r.user_id)
      from (
        select p.display_name, p.best_time, p.best_time_score, p.user_id
        from neon_private.pilots as p where p.runs > 0
        order by p.best_time desc, p.best_time_score desc, p.user_id limit 10
      ) as r
    ), '[]'::jsonb),
    'score', coalesce((
      select jsonb_agg(jsonb_build_object('name', r.display_name, 'time', r.best_score_time, 'score', r.best_score)
        order by r.best_score desc, r.best_score_time desc, r.user_id)
      from (
        select p.display_name, p.best_score_time, p.best_score, p.user_id
        from neon_private.pilots as p where p.runs > 0
        order by p.best_score desc, p.best_score_time desc, p.user_id limit 10
      ) as r
    ), '[]'::jsonb)
  );
$$;

create function neon_private.buy(p_item text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
declare item_level int;
declare price int;
begin
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  case p_item
    when 'ember' then price := 120;
    when 'ion' then price := 220;
    when 'hp' then item_level := pilot.hp;
    when 'dmg' then item_level := pilot.dmg;
    when 'speed' then item_level := pilot.speed;
    else raise exception using errcode = '22023', message = 'Artículo no disponible.';
  end case;
  if item_level is not null then
    if item_level >= 5 then
      raise exception using errcode = '22023', message = 'Ya tienes el nivel máximo.';
    end if;
    price := 60 * (item_level + 1);
  elsif p_item = any(pilot.skins) then
    return neon_private.profile_json(pilot);
  end if;
  if pilot.neons < price then
    raise exception using errcode = '22023', message = 'No tienes suficientes neones.';
  end if;
  update neon_private.pilots as p
  set neons = p.neons - price,
    hp = p.hp + case when p_item = 'hp' then 1 else 0 end,
    dmg = p.dmg + case when p_item = 'dmg' then 1 else 0 end,
    speed = p.speed + case when p_item = 'speed' then 1 else 0 end,
    skins = case when item_level is null then array_append(p.skins, p_item) else p.skins end
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.equip(p_skin text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  update neon_private.pilots as p set skin = p_skin
  where p.user_id = uid and p_skin = any(p.skins)
  returning p.* into pilot;
  if not found then
    raise exception using errcode = '22023', message = 'No has desbloqueado ese aspecto.';
  end if;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.claim(p_mission text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
declare reward integer;
declare ready boolean;
begin
  select p.* into strict pilot from neon_private.pilots as p where p.user_id = uid for update;
  case p_mission
    when 'first_run' then reward := 45; ready := pilot.runs >= 1;
    when 'hunter' then reward := 100; ready := pilot.kills >= 100;
    when 'singularity' then reward := 130; ready := pilot.rifts >= 1;
    when 'veteran' then reward := 150; ready := pilot.total_time >= 300;
    else raise exception using errcode = '22023', message = 'Misión desconocida.';
  end case;
  if p_mission = any(pilot.claimed) then return neon_private.profile_json(pilot); end if;
  if not ready then
    raise exception using errcode = '22023', message = 'Todavía no has completado la misión.';
  end if;
  update neon_private.pilots as p
  set claimed = array_append(p.claimed, p_mission),
    neons = p.neons + reward,
    skins = case when p_mission = 'singularity' and not ('void' = any(p.skins))
      then array_append(p.skins, 'void') else p.skins end
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.start_run(p_run uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare ticket neon_private.run_tickets;
begin
  if p_run is null then raise exception using errcode = '22023', message = 'Falta el identificador de partida.'; end if;
  select r.* into ticket from neon_private.run_tickets as r where r.id = p_run and r.user_id = uid;
  if not found then
    if (select count(*) from neon_private.run_tickets as r
        where r.user_id = uid and r.started_at >= clock_timestamp() - interval '10 minutes') >= 30 then
      raise exception using errcode = '22023', message = 'Demasiadas partidas iniciadas. Espera un poco.';
    end if;
    insert into neon_private.run_tickets(id, user_id) values (p_run, uid)
      on conflict (id) do nothing;
    select r.* into ticket from neon_private.run_tickets as r where r.id = p_run and r.user_id = uid;
    if not found then
      raise exception using errcode = '22023', message = 'Identificador de partida no disponible.';
    end if;
  end if;
  return jsonb_build_object('run', ticket.id, 'startedAt', ticket.started_at);
end;
$$;

create function neon_private.submit_run(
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
    return (select neon_private.profile_json(p) from neon_private.pilots as p where p.user_id = uid);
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

  reward := least(250, p_time / 8 + p_kills / 4 + p_rifts * 30);
  update neon_private.pilots as p set
    neons = p.neons + reward, runs = p.runs + 1, total_time = p.total_time + p_time,
    kills = p.kills + p_kills, rifts = p.rifts + p_rifts,
    best_time = greatest(p.best_time, p_time),
    best_time_score = case when (p_time,p_score) > (p.best_time,p.best_time_score) then p_score else p.best_time_score end,
    best_score = greatest(p.best_score, p_score),
    best_score_time = case when (p_score,p_time) > (p.best_score,p.best_score_time) then p_time else p.best_score_time end
  where p.user_id = uid returning p.* into pilot;
  update neon_private.run_tickets as r set submitted_at = now_at where r.id = ticket.id;
  return neon_private.profile_json(pilot);
end;
$$;

create function neon_private.room_create()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare room neon_private.rooms;
declare alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
declare entropy bytea;
declare new_code text;
declare attempt integer;
declare i integer;
begin
  -- Serializa la creación para un mismo anfitrión; no bloquea a otros anfitriones.
  perform 1 from neon_private.pilots as p where p.user_id = uid for update;
  delete from neon_private.rooms as r where r.host_id = uid or r.expires_at <= clock_timestamp();
  for attempt in 1..16 loop
    entropy := uuid_send(gen_random_uuid());
    new_code := '';
    for i in 0..5 loop
      new_code := new_code || substr(alphabet, 1 + get_byte(entropy, i) % 32, 1);
    end loop;
    insert into neon_private.rooms(code, host_id) values(new_code, uid)
      on conflict (code) do nothing returning * into room;
    if found then
      return jsonb_build_object('code', room.code, 'topic', room.topic, 'role', 'host');
    end if;
  end loop;
  raise exception using errcode = '22023', message = 'No se pudo reservar un código. Inténtalo otra vez.';
end;
$$;

create function neon_private.room_join(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.user_id();
declare room neon_private.rooms;
declare code_value text := upper(btrim(p_code));
begin
  if code_value is null or code_value !~ '^[A-HJ-NP-Z2-9]{6}$' then
    raise exception using errcode = '22023', message = 'Introduce un código válido de seis caracteres.';
  end if;
  select r.* into room from neon_private.rooms as r
    where r.code = code_value and r.expires_at > clock_timestamp() for update;
  if not found then raise exception using errcode = '22023', message = 'La sala no existe o ha caducado.'; end if;
  if room.host_id = uid then
    return jsonb_build_object('code', room.code, 'topic', room.topic, 'role', 'host');
  end if;
  if room.guest_id is not null and room.guest_id <> uid then
    raise exception using errcode = '22023', message = 'La sala ya está llena.';
  end if;
  if room.guest_id is null then
    update neon_private.rooms as r set guest_id = uid where r.code = code_value;
  end if;
  return jsonb_build_object('code', room.code, 'topic', room.topic, 'role', 'guest');
end;
$$;

create function neon_private.room_leave(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.user_id();
declare code_value text := upper(btrim(p_code));
begin
  delete from neon_private.rooms as r where r.code = code_value and r.host_id = uid;
  if found then return jsonb_build_object('left', true); end if;
  update neon_private.rooms as r set guest_id = null where r.code = code_value and r.guest_id = uid;
  return jsonb_build_object('left', found);
end;
$$;

create function neon_private.is_room_member(p_topic text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()->>'is_anonymous') <> 'true', true)
    and exists (
      select 1 from neon_private.rooms as r
      where r.topic = p_topic and r.expires_at > statement_timestamp()
        and (select auth.uid()) in (r.host_id, r.guest_id)
    );
$$;

-- Políticas restrictivas evitan que políticas amplias de otro módulo de este
-- proyecto den acceso a temas neon-room:* por OR entre políticas permisivas.
create policy neon_room_realtime_select_guard on realtime.messages as restrictive
for select to authenticated using (
  coalesce((select realtime.topic()),'') not like 'neon-room:%'
  or (extension in ('broadcast','presence') and (select neon_private.is_room_member(realtime.topic())))
);
create policy neon_room_realtime_insert_guard on realtime.messages as restrictive
for insert to authenticated with check (
  coalesce((select realtime.topic()),'') not like 'neon-room:%'
  or (extension in ('broadcast','presence') and (select neon_private.is_room_member(realtime.topic())))
);
create policy neon_room_realtime_select on realtime.messages as permissive
for select to authenticated using (
  extension in ('broadcast','presence') and (select neon_private.is_room_member(realtime.topic()))
);
create policy neon_room_realtime_insert on realtime.messages as permissive
for insert to authenticated with check (
  extension in ('broadcast','presence') and (select neon_private.is_room_member(realtime.topic()))
);
create policy neon_room_realtime_anon_deny_select on realtime.messages as restrictive
for select to anon using (coalesce((select realtime.topic()),'') not like 'neon-room:%');
create policy neon_room_realtime_anon_deny_insert on realtime.messages as restrictive
for insert to anon with check (coalesce((select realtime.topic()),'') not like 'neon-room:%');

-- PostgREST expone estas funciones SECURITY INVOKER, no las funciones
-- SECURITY DEFINER internas. No se exponen tablas ni se conceden permisos
-- para ejecutar funciones auxiliares.
create function public.neon_profile() returns jsonb language sql set search_path = '' as $$
  select neon_private.profile();
$$;
create function public.neon_rankings() returns jsonb language sql stable set search_path = '' as $$
  select neon_private.rankings();
$$;
create function public.neon_buy(p_item text) returns jsonb language sql set search_path = '' as $$
  select neon_private.buy(p_item);
$$;
create function public.neon_equip(p_skin text) returns jsonb language sql set search_path = '' as $$
  select neon_private.equip(p_skin);
$$;
create function public.neon_claim(p_mission text) returns jsonb language sql set search_path = '' as $$
  select neon_private.claim(p_mission);
$$;
create function public.neon_start_run(p_run uuid) returns jsonb language sql set search_path = '' as $$
  select neon_private.start_run(p_run);
$$;
create function public.neon_submit_run(p_run uuid, p_time int, p_score int, p_kills int, p_rifts int, p_mode text)
returns jsonb language sql set search_path = '' as $$
  select neon_private.submit_run(p_run, p_time, p_score, p_kills, p_rifts, p_mode);
$$;
create function public.neon_room_create() returns jsonb language sql set search_path = '' as $$
  select neon_private.room_create();
$$;
create function public.neon_room_join(p_code text) returns jsonb language sql set search_path = '' as $$
  select neon_private.room_join(p_code);
$$;
create function public.neon_room_leave(p_code text) returns jsonb language sql set search_path = '' as $$
  select neon_private.room_leave(p_code);
$$;

revoke all on all functions in schema neon_private from public, anon, authenticated;
grant execute on function neon_private.rankings() to anon, authenticated;
grant execute on function neon_private.profile(), neon_private.buy(text), neon_private.equip(text),
  neon_private.claim(text), neon_private.start_run(uuid), neon_private.submit_run(uuid,int,int,int,int,text),
  neon_private.room_create(), neon_private.room_join(text), neon_private.room_leave(text),
  neon_private.is_room_member(text) to authenticated;

revoke all on function public.neon_profile(), public.neon_rankings(), public.neon_buy(text),
  public.neon_equip(text), public.neon_claim(text), public.neon_start_run(uuid),
  public.neon_submit_run(uuid,int,int,int,int,text), public.neon_room_create(),
  public.neon_room_join(text), public.neon_room_leave(text) from public, anon, authenticated;
grant execute on function public.neon_rankings() to anon, authenticated;
grant execute on function public.neon_profile(), public.neon_buy(text), public.neon_equip(text),
  public.neon_claim(text), public.neon_start_run(uuid), public.neon_submit_run(uuid,int,int,int,int,text),
  public.neon_room_create(), public.neon_room_join(text), public.neon_room_leave(text) to authenticated;

notify pgrst, 'reload schema';
commit;
