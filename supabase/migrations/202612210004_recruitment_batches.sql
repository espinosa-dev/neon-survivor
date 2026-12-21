-- Cosmetic recruitment only. Uses earned gameplay neons, never cash or transferable value.
begin;

-- Uniform bounded integers despite 100 or 3 not dividing the 256 byte values.
create function neon_private.recruit_random(p_upper int)
returns int language plpgsql volatile security invoker set search_path = '' as $$
declare
 datum int;
 bound int;
begin
 if p_upper is null or p_upper not between 1 and 256 then
  raise exception using errcode='22023',message='Intervalo de reclutamiento no válido.';
 end if;
 if p_upper=1 then return 0; end if;
 bound:=256-(256%p_upper);
 loop
  datum:=get_byte(uuid_send(gen_random_uuid()),0);
  exit when datum<bound;
 end loop;
 return datum%p_upper;
end;
$$;

create function neon_private.draw_pilots(p_count int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 uid uuid:=neon_private.ensure_pilot();
 balance bigint;
 charge int;
 refunded int:=0;
 per_refund int;
 locked_ids text[];
 owned_ids text[];
 chosen text;
 repeated boolean;
 draws jsonb:='[]'::jsonb;
begin
 if p_count is null or p_count not in (1,5,10) then
  raise exception using errcode='22023',message='Elige 1, 5 o 10 tiradas.';
 end if;
 charge:=1500*p_count;
 -- Other wallet and pilot mutations take this same owner row lock. Refunds
 -- cannot finance batches: the full gross cost must be available upfront.
 select p.neons into strict balance from neon_private.pilots p where p.user_id=uid for update;
 if balance<charge then
  raise exception using errcode='22023',message='No tienes los neones necesarios para todas las tiradas.';
 end if;
 select array['explorer'] ||
   coalesce(array_agg(c.pilot_id order by c.pilot_id),array[]::text[])
 into owned_ids from neon_private.pilot_configs c where c.user_id=uid and c.pilot_id<>'explorer';
 select array(select v.id from (values ('aurora'),('bastion'),('vector'),('harpoon')) v(id)
   where not (v.id=any(owned_ids)) order by v.id)
 into locked_ids;

 for i in 1..p_count loop
  if cardinality(locked_ids)>0 and neon_private.recruit_random(100)<8 then
   chosen:=locked_ids[1+neon_private.recruit_random(cardinality(locked_ids))];
   insert into neon_private.pilot_configs(user_id,pilot_id) values(uid,chosen);
   locked_ids:=array_remove(locked_ids,chosen);
   owned_ids:=array_append(owned_ids,chosen);
   repeated:=false;
   per_refund:=0;
  else
   chosen:=owned_ids[1+neon_private.recruit_random(cardinality(owned_ids))];
   repeated:=true;
   per_refund:=450;
   refunded:=refunded+per_refund;
  end if;
  draws:=draws||jsonb_build_array(jsonb_build_object('pilot',chosen,'duplicate',repeated,'refund',per_refund));
 end loop;
 update neon_private.pilots p set neons=p.neons-charge+refunded where p.user_id=uid;
 return jsonb_build_object('draws',draws,'spent',charge,'refunded',refunded);
end;
$$;

-- Older clients and any previously granted private callable cannot use the old
-- guaranteed-unlock path. The alias returns the same weighted x1 receipt.
create or replace function neon_private.draw_pilot()
returns text language sql security definer set search_path = '' as $$
 select neon_private.draw_pilots(1)->'draws'->0->>'pilot';
$$;
create function public.neon_draw_pilots(p_count int)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare receipt jsonb:=neon_private.draw_pilots(p_count);
begin
 if p_count=1 then receipt:=receipt||jsonb_build_object('drawnPilot',receipt->'draws'->0->>'pilot'); end if;
 return public.neon_profile()||receipt;
end;
$$;
create or replace function public.neon_draw_pilot()
returns jsonb language sql security invoker set search_path = '' as $$
 select public.neon_draw_pilots(1);
$$;

revoke all on function neon_private.recruit_random(int),neon_private.draw_pilots(int),
 neon_private.draw_pilot(),public.neon_draw_pilots(int),public.neon_draw_pilot() from public,anon,authenticated;
grant execute on function neon_private.draw_pilots(int),public.neon_draw_pilots(int),public.neon_draw_pilot() to authenticated;
notify pgrst,'reload schema';
commit;
