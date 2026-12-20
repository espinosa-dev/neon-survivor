-- Ejecutar solo en la base de desarrollo con los privilegios de migración.
-- Crea tres identidades sintéticas y termina en rollback, incluso si falla.
begin;

insert into auth.users(id, aud, role, email, raw_user_meta_data)
values
  ('b27eba3a-3b59-4264-8e51-a35ca755bf01', 'authenticated','authenticated','neon-alpha@example.invalid','{"display_name":"<Alpha!>"}'),
  ('b27eba3a-3b59-4264-8e51-a35ca755bf02', 'authenticated','authenticated','neon-beta@example.invalid','{"name":"Beta"}'),
  ('b27eba3a-3b59-4264-8e51-a35ca755bf03', 'authenticated','authenticated','neon-gamma@example.invalid','{}');

set local role authenticated;
select set_config('request.jwt.claim.sub','b27eba3a-3b59-4264-8e51-a35ca755bf01',true);
select set_config('request.jwt.claims','{"sub":"b27eba3a-3b59-4264-8e51-a35ca755bf01","role":"authenticated"}',true);

do $$
declare start_profile jsonb;
  after_run jsonb;
  receipt jsonb;
  ticket constant uuid := 'b27eba3a-3b59-4264-8e51-a35ca755be11';
begin
  start_profile := public.neon_profile();
  if start_profile->>'neons' <> '0' or start_profile->'skins' <> '["default"]'::jsonb then
    raise exception 'Perfil nuevo incorrecto: %', start_profile;
  end if;
  begin
    perform public.neon_claim('veteran');
    raise exception 'Se concedió una misión sin cumplirla';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_buy('hp');
    raise exception 'Se compró una mejora sin neones';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.neon_equip('void');
    raise exception 'Se equipó un aspecto bloqueado';
  exception when invalid_parameter_value then null;
  end;

  receipt := public.neon_start_run(ticket);
  if receipt->>'run' <> ticket::text or public.neon_start_run(ticket) <> receipt then
    raise exception 'Inicio de partida no idempotente';
  end if;
  begin
    perform public.neon_submit_run(ticket, 1000, 40, 4, 1, 'solo');
    raise exception 'Se aceptó un tiempo imposible';
  exception when invalid_parameter_value then null;
  end;
  after_run := public.neon_submit_run(ticket, 8, 1500, 4, 1, 'solo');
  if after_run->>'neons' <> '76' or after_run->>'runReward' <> '76' or after_run->>'runs' <> '1' or after_run->>'rifts' <> '1' then
    raise exception 'Premio de partida incorrecto: %',after_run;
  end if;
  if public.neon_submit_run(ticket, 8, 2000, 4, 1, 'solo') <> after_run then
    raise exception 'Se pudo modificar o cobrar dos veces la partida';
  end if;
  begin
    perform public.neon_claim('first_run');
    raise exception 'Se concedió una misión retirada incluso después de cumplirla';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile() is distinct from (after_run - 'runReward') then raise exception 'La misión retirada alteró el perfil'; end if;
end;
$$;

-- Model a player who collected legacy rewards before they were retired.
reset role;
update neon_private.pilots set neons = 207, skins = array_append(skins,'void'), claimed = array_append(claimed,'singularity')
where user_id = 'b27eba3a-3b59-4264-8e51-a35ca755bf01';
set local role authenticated;
do $$
declare receipt jsonb;
  room jsonb;
begin
  perform public.neon_buy('ember');
  receipt := public.neon_buy('hp');
  if receipt->>'neons' <> '27' or receipt->>'hp' <> '1' or not ((receipt->'skins') ? 'ember') then
    raise exception 'La compra o su saldo son incorrectos: %',receipt;
  end if;
  if public.neon_buy('ember') <> receipt then raise exception 'Un aspecto volvió a cobrarse'; end if;
  if public.neon_equip('void')->>'skin' <> 'void' then raise exception 'No se equipó el aspecto adquirido'; end if;
  if exists (select 1 from public.neon_rankings() as rankings where rankings::text like '%example.invalid%') then
    raise exception 'La clasificación expone un correo';
  end if;
  begin
    perform 1 from neon_private.pilots;
    raise exception 'La tabla de perfiles se puede leer directamente';
  exception when insufficient_privilege then null;
  end;

  room := public.neon_room_create();
  if room->>'role' <> 'host' or room->>'code' !~ '^[A-HJ-NP-Z2-9]{6}$'
    or room->>'topic' not like 'neon-room:%' or not neon_private.is_room_member(room->>'topic') then
    raise exception 'La sala no se creó con el anfitrión correcto: %',room;
  end if;
  perform set_config('neon.test.code', room->>'code', true);
  perform set_config('neon.test.topic', room->>'topic', true);
end;
$$;

select set_config('request.jwt.claim.sub','b27eba3a-3b59-4264-8e51-a35ca755bf02',true);
select set_config('request.jwt.claims','{"sub":"b27eba3a-3b59-4264-8e51-a35ca755bf02","role":"authenticated"}',true);
do $$
declare room jsonb;
declare mine jsonb;
declare t constant uuid := 'b27eba3a-3b59-4264-8e51-a35ca755be12';
begin
  if neon_private.is_room_member(current_setting('neon.test.topic')) then raise exception 'Un no miembro entró en Realtime'; end if;
  if public.neon_profile()->>'neons' <> '0' then raise exception 'Los saldos no están aislados'; end if;
  begin
    perform public.neon_submit_run('b27eba3a-3b59-4264-8e51-a35ca755be11', 9, 250, 1, 0, 'solo');
    raise exception 'Se usó el ticket de otra cuenta';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_start_run(t);
  mine := public.neon_submit_run(t, 12, 900, 2, 0, 'cloud');
  if mine->>'neons' <> '7' or mine->>'runReward' <> '7' then raise exception 'Premio Beta incorrecto: %',mine; end if;
  if public.neon_rankings()->'time'->0->>'name' <> 'Beta'
    or public.neon_rankings()->'score'->0->>'name' <> 'Alpha' then
    raise exception 'Orden incorrecto o el alias no se saneó';
  end if;
  room := public.neon_room_join(current_setting('neon.test.code'));
  if room->>'role' <> 'guest' or not neon_private.is_room_member(room->>'topic') then
    raise exception 'El invitado correcto no se autorizó';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub','b27eba3a-3b59-4264-8e51-a35ca755bf03',true);
select set_config('request.jwt.claims','{"sub":"b27eba3a-3b59-4264-8e51-a35ca755bf03","role":"authenticated"}',true);
do $$
begin
  begin
    perform public.neon_room_join(current_setting('neon.test.code'));
    raise exception 'Un tercer jugador entró en la sala';
  exception when invalid_parameter_value then null;
  end;
  if neon_private.is_room_member(current_setting('neon.test.topic')) then raise exception 'El tercero puede suscribirse'; end if;
  if public.neon_room_leave(current_setting('neon.test.code'))->>'left' <> 'false' then
    raise exception 'Un tercero consiguió cerrar la sala';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub','b27eba3a-3b59-4264-8e51-a35ca755bf02',true);
select set_config('request.jwt.claims','{"sub":"b27eba3a-3b59-4264-8e51-a35ca755bf02","role":"authenticated"}',true);
do $$
begin
  if public.neon_room_leave(current_setting('neon.test.code'))->>'left' <> 'true' then
    raise exception 'El invitado no ha podido salir';
  end if;
  if neon_private.is_room_member(current_setting('neon.test.topic')) then
    raise exception 'El invitado sigue autorizado después de salir';
  end if;
end;
$$;

-- Exercise the upgrade RPC with a fixture allowance; this transaction is rolled back.
reset role;
update neon_private.pilots set neons = 1200
where user_id = 'b27eba3a-3b59-4264-8e51-a35ca755bf01';
set local role authenticated;
select set_config('request.jwt.claim.sub','b27eba3a-3b59-4264-8e51-a35ca755bf01',true);
select set_config('request.jwt.claims','{"sub":"b27eba3a-3b59-4264-8e51-a35ca755bf01","role":"authenticated"}',true);
do $$
declare receipt jsonb;
declare existing jsonb := public.neon_profile();
begin
  if existing->>'hp' is distinct from '1' or existing->>'skin' is distinct from 'void'
    or existing->>'regen' is distinct from '0' or existing->>'armor' is distinct from '0'
    or existing->>'ability' is distinct from '0' then
    raise exception 'La migración no conservó la carga previa ni inicializó las nuevas mejoras: %', existing;
  end if;
  for i in 1..5 loop
    receipt := public.neon_buy('regen');
    if receipt->>'regen' is distinct from i::text or
      receipt->>'neons' is distinct from (1200 - 30 * i * (i + 1))::text then
      raise exception 'Nivel o precio de reparación incorrecto: %', receipt;
    end if;
  end loop;
  begin
    perform public.neon_buy('regen');
    raise exception 'Se compró el nivel seis';
  exception when invalid_parameter_value then null;
  end;
  perform public.neon_buy('ability');
  receipt := public.neon_buy('armor');
  if receipt->>'ability' is distinct from '1' or receipt->>'armor' is distinct from '1'
    or receipt->>'neons' is distinct from '180' or receipt <> public.neon_profile() then
    raise exception 'Las compras no se guardaron correctamente: %',receipt;
  end if;
end;
$$;
select set_config('request.jwt.claim.sub','b27eba3a-3b59-4264-8e51-a35ca755bf02',true);
select set_config('request.jwt.claims','{"sub":"b27eba3a-3b59-4264-8e51-a35ca755bf02","role":"authenticated"}',true);
do $$
declare receipt jsonb := public.neon_profile();
begin
  if receipt->>'regen' is distinct from '0' or receipt->>'armor' is distinct from '0'
    or receipt->>'ability' is distinct from '0' then raise exception 'Las mejoras no están aisladas por cuenta'; end if;
  begin
    perform public.neon_buy('armor');
    raise exception 'Se compró blindaje sin saldo';
  exception when invalid_parameter_value then null;
  end;
  if public.neon_profile() <> receipt then raise exception 'La compra rechazada modificó el perfil'; end if;
end;
$$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{"role":"anon"}',true);
do $$
begin
  if not (public.neon_rankings() ? 'score') then raise exception 'No hay ranking público'; end if;
  begin
    perform public.neon_profile();
    raise exception 'Un visitante anónimo pudo leer un perfil';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
