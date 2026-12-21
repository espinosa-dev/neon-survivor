-- Development-only fixtures and deterministic RNG substitution in a rollback transaction.
begin;
create or replace function neon_private.recruit_random(p_upper int)
returns int language plpgsql volatile security invoker set search_path = '' as $$
declare
 next_idx int;
 seq text[];
begin
 if p_upper=100 then
  seq:=string_to_array(current_setting('neon.test.rolls'),',');
  next_idx:=coalesce(nullif(current_setting('neon.test.roll_index',true),''),'0')::int+1;
  perform set_config('neon.test.roll_index',next_idx::text,true);
  if seq[next_idx] is null then raise exception 'Unexpected recruitment roll at index %',next_idx; end if;
  return seq[next_idx]::int;
 end if;
 return case current_setting('neon.test.pool') when 'last' then p_upper-1 else 0 end;
end;
$$;
insert into auth.users(id,aud,role,email,raw_user_meta_data)
values ('c9dd9819-2183-4ea6-9abc-9138c172a901','authenticated','authenticated','recruitment@example.invalid','{"display_name":"recruitment"}');
insert into neon_private.pilots(user_id,display_name,neons)
values('c9dd9819-2183-4ea6-9abc-9138c172a901','Recruit Test',45000);
set local role authenticated;
select set_config('request.jwt.claim.sub','c9dd9819-2183-4ea6-9abc-9138c172a901',true);
select set_config('request.jwt.claims','{"sub":"c9dd9819-2183-4ea6-9abc-9138c172a901","role":"authenticated"}',true);
select set_config('neon.test.rolls','8,7,7,8,7,92,7',true);
select set_config('neon.test.roll_index','0',true);
select set_config('neon.test.pool','last',true);
do $$
declare p jsonb;
 rows jsonb;
begin
 begin perform public.neon_draw_pilots(2); raise exception 'Se aceptó un lote de 2.';
 exception when invalid_parameter_value then null; end;
 begin perform public.neon_draw_pilots(null); raise exception 'Se aceptó un lote nulo.';
 exception when invalid_parameter_value then null; end;

 p:=public.neon_draw_pilot();
 if p->>'drawnPilot' is distinct from 'explorer' or p->>'spent' is distinct from '1500'
   or p->>'refunded' is distinct from '450' or p->>'neons' is distinct from '43950'
   or p->'draws' is distinct from '[{"pilot":"explorer","duplicate":true,"refund":450}]'::jsonb then
  raise exception 'La tirada clásica no usa la nueva probabilidad ni devuelve el duplicado: %',p;
 end if;
 p:=public.neon_draw_pilots(1);
 if p->'draws'->0->>'duplicate' is distinct from 'false' or p->'draws'->0->>'refund' is distinct from '0'
   or p->>'neons' is distinct from '42450' or jsonb_array_length(p->'pilotsUnlocked')<>2 then
  raise exception 'El valor 7 debe desbloquear sin devolución: %',p;
 end if;

 p:=public.neon_draw_pilots(5);
 rows:=p->'draws';
 if jsonb_array_length(rows)<>5 or jsonb_array_length(p->'pilotsUnlocked')<>5
   or p->>'spent' is distinct from '7500' or p->>'refunded' is distinct from '900'
   or p->>'neons' is distinct from '35850' or p ? 'drawnPilot' then
  raise exception 'El saldo, total o tamaño del lote x5 no coincide: %',p;
 end if;
 if (select jsonb_agg(row->'duplicate' order by n) from jsonb_array_elements(rows) with ordinality as j(row,n))
     is distinct from '[false,true,false,true,false]'::jsonb
   or rows->0->>'pilot' is distinct from rows->1->>'pilot'
   or rows->2->>'pilot' is distinct from rows->3->>'pilot'
   or rows->0->>'pilot'=rows->4->>'pilot'
   or rows->2->>'pilot'=rows->4->>'pilot' then
  raise exception 'No se preservó el orden o el pool no se actualizó tras cada desbloqueo: %',rows;
 end if;
end;
$$;

reset role;
update neon_private.pilots p set neons=14999 where p.user_id='c9dd9819-2183-4ea6-9abc-9138c172a901';
set local role authenticated;
do $$
begin
 begin perform public.neon_draw_pilots(10); raise exception 'Se financió el lote con devoluciones.';
 exception when invalid_parameter_value then null; end;
 if public.neon_profile()->>'neons' is distinct from '14999' then raise exception 'Se debitó un lote rechazado.'; end if;
end;
$$;
reset role;
update neon_private.pilots p set neons=15000 where p.user_id='c9dd9819-2183-4ea6-9abc-9138c172a901';
set local role authenticated;
select set_config('neon.test.pool','first',true);
do $$
declare p jsonb:=public.neon_draw_pilots(10);
begin
 if p->>'spent' is distinct from '15000' or p->>'refunded' is distinct from '4500'
   or p->>'neons' is distinct from '4500' or jsonb_array_length(p->'draws')<>10
   or exists (select from jsonb_array_elements(p->'draws') d where
    d is distinct from '{"pilot":"explorer","duplicate":true,"refund":450}'::jsonb) then
  raise exception 'El caso de plantilla completa debe ser 100%% repetidos con Explorer en el pool: %',p;
 end if;
 begin perform neon_private.draw_pilot(); raise exception 'El atajo privado no debe estar expuesto.';
 exception when insufficient_privilege then null; end;
end;
$$;
reset role;
set local role anon;
do $$
begin
 begin perform public.neon_draw_pilots(1); raise exception 'La ruleta de cuenta está expuesta sin autenticación.';
 exception when insufficient_privilege then null; end;
end;
$$;
rollback;
