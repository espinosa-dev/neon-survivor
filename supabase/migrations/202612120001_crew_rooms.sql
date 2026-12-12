
-- Four-pilot Internet lobbies. Legacy two-pilot rooms and LAN stay compatible.
alter table neon_private.rooms add column crew_room boolean not null default false;
alter table neon_private.rooms add column crew_started boolean not null default false;

create table neon_private.crew_seats (
  code text not null references neon_private.rooms(code) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  pilot_id uuid not null references auth.users(id) on delete cascade,
  leased_until timestamptz not null default (clock_timestamp() + interval '55 seconds'),
  primary key (code, slot),
  unique (code, pilot_id)
);
alter table neon_private.crew_seats enable row level security;
revoke all on neon_private.crew_seats from public, anon, authenticated;

create function neon_private.crew_connect(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare room neon_private.rooms;
declare result jsonb;
declare seat integer;
declare code_value text := upper(btrim(p_code));
begin
  if p_code is null then
    result := neon_private.room_create();
    update neon_private.rooms set crew_room = true where code = result->>'code';
    return result || jsonb_build_object('slot', 0);
  end if;
  if code_value !~ '^[A-HJ-NP-Z2-9]{6}$' then
    raise exception using errcode = '22023', message = 'Introduce un código válido de seis caracteres.';
  end if;
  select r.* into room from neon_private.rooms r where r.code = code_value
    and r.crew_room and r.expires_at > clock_timestamp() for update;
  if not found then raise exception using errcode = '22023', message = 'La sala no existe, ha caducado o usa una versión anterior.'; end if;
  if room.crew_started then raise exception using errcode = '22023', message = 'La partida ya ha empezado.'; end if;
  if room.host_id = uid then
    return jsonb_build_object('code', room.code, 'topic', room.topic, 'role', 'host', 'slot', 0);
  end if;
  delete from neon_private.crew_seats as cs where cs.code = code_value and cs.leased_until <= clock_timestamp();
  select cs.slot into seat from neon_private.crew_seats cs where cs.code = code_value and cs.pilot_id = uid;
  if seat is null then
    select s into seat from generate_series(1,3) s where not exists (
      select 1 from neon_private.crew_seats cs where cs.code = code_value and cs.slot = s
    ) order by s limit 1;
    if seat is null then raise exception using errcode = '22023', message = 'La sala ya tiene cuatro pilotos.'; end if;
    insert into neon_private.crew_seats(code, slot, pilot_id) values (code_value, seat, uid);
  end if;
  return jsonb_build_object('code', room.code, 'topic', room.topic, 'role', 'guest', 'slot', seat);
end;
$$;

create function neon_private.crew_launch(p_code text, p_slots integer[])
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.user_id();
declare room neon_private.rooms;
begin
  select r.* into room from neon_private.rooms r where r.code = p_code
    and r.crew_room and r.host_id = uid and r.expires_at > clock_timestamp() for update;
  if not found or room.crew_started then return false; end if;
  if p_slots is null or cardinality(p_slots) not between 1 and 3
    or cardinality(p_slots) <> (select count(distinct s) from unnest(p_slots) s)
    or exists (select 1 from unnest(p_slots) s where not exists (
      select 1 from neon_private.crew_seats cs where cs.code = p_code and cs.slot = s
    )) then return false; end if;
  update neon_private.rooms set crew_started = true where code = p_code;
  return true;
end;
$$;

create function neon_private.crew_leave(p_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.user_id();
begin
  perform 1 from neon_private.rooms r where r.code = p_code and r.crew_room for update;
  if not found then return false; end if;
  delete from neon_private.rooms r where r.code = p_code and r.host_id = uid;
  if found then return true; end if;
  delete from neon_private.crew_seats cs where cs.code = p_code and cs.pilot_id = uid;
  return found;
end;
$$;

create or replace function neon_private.is_room_member(p_topic text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()->>'is_anonymous') <> 'true', true)
    and exists (
      select 1 from neon_private.rooms r
      where r.topic = p_topic and r.expires_at > statement_timestamp() and (
        (select auth.uid()) = r.host_id
        or (not r.crew_room and (select auth.uid()) = r.guest_id)
        or (r.crew_room and exists (select 1 from neon_private.crew_seats cs
          where cs.code = r.code and cs.pilot_id = (select auth.uid()) and (r.crew_started or cs.leased_until > statement_timestamp())))
      )
    );
$$;

create function public.neon_crew_connect(p_code text default null)
returns jsonb language sql set search_path = '' as $$ select neon_private.crew_connect(p_code); $$;
create function public.neon_crew_launch(p_code text, p_slots integer[])
returns boolean language sql set search_path = '' as $$ select neon_private.crew_launch(p_code,p_slots); $$;
create function public.neon_crew_leave(p_code text)
returns boolean language sql set search_path = '' as $$ select neon_private.crew_leave(p_code); $$;

revoke all on function neon_private.crew_connect(text), neon_private.crew_launch(text,integer[]),
  neon_private.crew_leave(text), public.neon_crew_connect(text), public.neon_crew_launch(text,integer[]),
  public.neon_crew_leave(text) from public, anon, authenticated;
grant execute on function neon_private.crew_connect(text), neon_private.crew_launch(text,integer[]),
  neon_private.crew_leave(text), public.neon_crew_connect(text), public.neon_crew_launch(text,integer[]),
  public.neon_crew_leave(text) to authenticated;

create or replace function neon_private.room_join(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.user_id();
declare room neon_private.rooms;
declare code_value text := upper(btrim(p_code));
begin
  if code_value is null or code_value !~ '^[A-HJ-NP-Z2-9]{6}$' then
    raise exception using errcode = '22023', message = 'Introduce un código válido de seis caracteres.';
  end if;
  select r.* into room from neon_private.rooms as r
    where r.code = code_value and not r.crew_room and r.expires_at > clock_timestamp() for update;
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


create function neon_private.crew_touch(p_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.user_id();
begin
  update neon_private.crew_seats cs set leased_until = clock_timestamp() + interval '55 seconds'
  where cs.code = p_code and cs.pilot_id = uid;
  return found;
end;
$$;
create function public.neon_crew_touch(p_code text)
returns boolean language sql set search_path = '' as $$ select neon_private.crew_touch(p_code); $$;
revoke all on function neon_private.crew_touch(text), public.neon_crew_touch(text) from public, anon, authenticated;
grant execute on function neon_private.crew_touch(text), public.neon_crew_touch(text) to authenticated;
