
-- Development only. All synthetic accounts and room rows are rolled back.
begin;
insert into auth.users(id, aud, role, email, raw_user_meta_data)
select ('d49be3d3-6724-4876-b03c-56ac771f9c0' || n)::uuid, 'authenticated',
  'authenticated', 'neon-crew-'||n||'@example.invalid', jsonb_build_object('display_name','crew' || n)
from generate_series(1,5) n;

set local role authenticated;
do $$
declare room jsonb;
declare next jsonb;
declare uid_prefix constant text := 'd49be3d3-6724-4876-b03c-56ac771f9c0';
declare room_code text;
declare room_topic text;
declare i integer;
begin
  perform set_config('request.jwt.claim.sub',uid_prefix||1,true);
  room := public.neon_crew_connect();
  if (room->>'slot')::int <> 0 then raise exception 'Host not in slot zero'; end if;
  room_code := room->>'code';
  room_topic := room->>'topic';
  for i in 2..4 loop
    perform set_config('request.jwt.claim.sub',uid_prefix||i,true);
    next := public.neon_crew_connect(room_code);
    if (next->>'slot')::int <> i-1 or public.neon_crew_connect(room_code) <> next then
      raise exception 'Missing unique stable seat';
    end if;
    if not neon_private.is_room_member(room_topic) then raise exception 'Member denied realtime'; end if;
    if public.neon_crew_launch(room_code,array[1,2,3]) then raise exception 'Guest can launch'; end if;
  end loop;
  perform set_config('request.jwt.claim.sub',uid_prefix||5,true);
  if neon_private.is_room_member(room_topic) then raise exception 'Outsider granted realtime'; end if;
  begin
    perform public.neon_crew_connect(room_code);
    raise exception 'Fifth pilot accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.neon_room_join(room_code);
    raise exception 'Legacy client accepted';
  exception when invalid_parameter_value then null; end;
  perform set_config('request.jwt.claim.sub',uid_prefix||3,true);
  if not public.neon_crew_leave(room_code) then raise exception 'Seat not released'; end if;
  if neon_private.is_room_member(room_topic) then raise exception 'Seat remains authorized'; end if;
  perform set_config('request.jwt.claim.sub',uid_prefix||5,true);
  next := public.neon_crew_connect(room_code);
  if (next->>'slot')::int <> 2 then raise exception 'Free seat not reused'; end if;
  perform set_config('request.jwt.claim.sub',uid_prefix||1,true);
  if not public.neon_crew_launch(room_code,array[1,2,3]) then raise exception 'Host failed to launch'; end if;
  if public.neon_crew_launch(room_code,array[1,2,3]) then raise exception 'Room launched twice'; end if;
  perform set_config('request.jwt.claim.sub',uid_prefix||3,true);
  begin
    perform public.neon_crew_connect(room_code);
    raise exception 'Seat issued after start';
  exception when invalid_parameter_value then null; end;
  perform set_config('request.jwt.claim.sub',uid_prefix||1,true);
  if not public.neon_crew_leave(room_code) then raise exception 'Room not closed'; end if;
  if neon_private.is_room_member(room_topic) then raise exception 'Closed room remains authorized'; end if;
end;
$$;
rollback;
