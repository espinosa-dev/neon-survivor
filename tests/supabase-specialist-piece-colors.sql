-- Development-only fixtures; all changes rolled back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172a921','authenticated','authenticated','piece-a@example.invalid','{"display_name":"piece_a"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172a922','authenticated','authenticated','piece-b@example.invalid','{"display_name":"piece_b"}');
insert into neon_private.pilots(user_id,display_name,neons)
values ('c9dd9819-2183-4ea6-9abc-9138c172a921','Piece A',1500),('c9dd9819-2183-4ea6-9abc-9138c172a922','Piece B',1500);
insert into neon_private.pilot_configs(user_id,pilot_id,pilot_look)
values
 ('c9dd9819-2183-4ea6-9abc-9138c172a921','aurora','{"color":"sakura","pattern":"bloom","shape":"wings"}'),
 ('c9dd9819-2183-4ea6-9abc-9138c172a922','aurora','{"color":"tidal"}');

set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a921',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a921","role":"authenticated"}',true);
do $$
declare
 p jsonb:=public.neon_profile();
 look jsonb;
begin
 if p->'pilotConfigs'->'aurora'->'pilotLook' is distinct from '{"color":"sakura","pattern":"bloom","shape":"wings"}'::jsonb then
  raise exception 'Se modificó el diseño antiguo o se materializaron piezas sin elegir.';
 end if;
 p:=public.neon_configure_pilot('aurora','look','helmet','"sunlit"');
 look:=p->'pilotConfigs'->'aurora'->'pilotLook';
 if look->>'helmet' is distinct from 'sunlit' or look->>'color' is distinct from 'sakura'
    or look ?| array['body','boots','visor'] then
  raise exception 'El casco sustituyó el color general u otras piezas: %',look;
 end if;

 perform public.neon_configure_pilot('aurora','look','body','"tidal"');
 perform public.neon_configure_pilot('aurora','look','boots','"base"');
 p:=public.neon_configure_pilot('aurora','look','visor','"sakura"');
 look:=p->'pilotConfigs'->'aurora'->'pilotLook';
 if look is distinct from '{"color":"sakura","pattern":"bloom","shape":"wings","helmet":"sunlit","body":"tidal","boots":"base","visor":"sakura"}'::jsonb then
  raise exception 'No se guardaron las cuatro piezas sin tocar el diseño anterior: %',look;
 end if;
 if p->>'neons' is distinct from '1500' or p->'pilotsUnlocked' is distinct from '["explorer","aurora"]'::jsonb then
  raise exception 'Cambiar colores alteró el saldo o los desbloqueos: %',p;
 end if;

 begin perform public.neon_configure_pilot('aurora','look','helmet','"acid"'); raise exception 'Se aceptó el color de otra clase.';
 exception when invalid_parameter_value then null; end;
 begin perform public.neon_configure_pilot('aurora','look','body','"bloom"'); raise exception 'Se aceptó un estampado como color.';
 exception when invalid_parameter_value then null; end;
 begin perform public.neon_configure_pilot('aurora','look','pattern','"tidal"'); raise exception 'Se aceptó un color como estampado.';
 exception when invalid_parameter_value then null; end;
 begin perform public.neon_configure_pilot('bastion','look','boots','"granite"'); raise exception 'Se modificó un piloto no desbloqueado.';
 exception when invalid_parameter_value then null; end;
end;
$$;

select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a922',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a922","role":"authenticated"}',true);
do $$
begin
 if public.neon_profile()->'pilotConfigs'->'aurora'->'pilotLook' is distinct from '{"color":"tidal"}'::jsonb then
  raise exception 'Se filtraron piezas de otra cuenta.';
 end if;
end;
$$;

reset role;
set local role anon;
do $$
begin
 begin perform public.neon_configure_pilot('aurora','look','helmet','"sunlit"'); raise exception 'Una sesión no identificada guardó un color.';
 exception when insufficient_privilege then null; end;
end;
$$;
rollback;
