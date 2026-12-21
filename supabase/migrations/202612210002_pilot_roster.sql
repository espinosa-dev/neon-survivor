begin;
alter table neon_private.pilots add column pilot_seats text[] not null default array['explorer','explorer','explorer','explorer']
  check (cardinality(pilot_seats)=4 and array_position(pilot_seats,null) is null
    and pilot_seats <@ array['explorer','aurora','bastion','vector','harpoon']);
create table neon_private.pilot_configs (
  user_id uuid not null references neon_private.pilots(user_id) on delete cascade,
  pilot_id text not null check (pilot_id in ('explorer','aurora','bastion','vector','harpoon')),
  levels smallint[] not null default array[0,0,0,0,0,0,0,0]::smallint[]
    check (cardinality(levels)=8 and array_position(levels,null) is null and 0<=all(levels) and 5>=all(levels)),
  starter_slots smallint not null default 0 check (starter_slots between 0 and 2),
  starter text[] not null default array[null,null]::text[] check (cardinality(starter)=2),
  exclusion_slots smallint not null default 0 check (exclusion_slots between 0 and 2),
  exclusions text[] not null default array[null,null]::text[] check (cardinality(exclusions)=2),
  primary_unlocked boolean not null default false,
  primary_weapon text not null default 'standard' check (primary_weapon in ('standard','rockets','burst','lance','scatter')),
  auto_unlocked boolean not null default false,
  auto_enabled boolean not null default false,
  skin text not null default 'default',
  suit jsonb not null default '{}'::jsonb check (jsonb_typeof(suit)='object'),
  pilot_look jsonb not null default '{}'::jsonb check (jsonb_typeof(pilot_look)='object'),
  primary key(user_id,pilot_id),
  check (primary_unlocked or primary_weapon='standard'),
  check (auto_unlocked or not auto_enabled)
);
alter table neon_private.pilot_configs enable row level security;
revoke all on neon_private.pilot_configs from public,anon,authenticated;

create function neon_private.class_skill(p_pilot text,p_skill text)
returns boolean language sql immutable strict set search_path = '' as $$
 select coalesce(p_skill=any(case p_pilot
   when 'aurora' then array['aurora_tonic','aurora_prism','aurora_sanctum','aurora_pulse','aurora_suture']
   when 'bastion' then array['bastion_aegis','bastion_ram','bastion_quake','bastion_ricochet','bastion_contract']
   when 'vector' then array['vector_reversal','vector_lens','vector_slingshot','vector_split','vector_overdrive']
   when 'harpoon' then array['harpoon_needle','harpoon_salvo','harpoon_lance','harpoon_mine','harpoon_scatter'] end),false);
$$;
create function neon_private.pilot_config_json(p neon_private.pilot_configs)
returns jsonb language sql immutable set search_path = '' as $$
 select jsonb_build_object('hp',p.levels[1],'dmg',p.levels[2],'speed',p.levels[3],'regen',p.levels[4],
  'armor',p.levels[5],'ability',p.levels[6],'xp',p.levels[7],'mag',p.levels[8],
  'starterSlots',p.starter_slots,'starter',p.starter,'skillExclusionUnlocked',p.exclusion_slots,
  'skillExclusions',p.exclusions,'primaryUnlocked',p.primary_unlocked,'primaryWeapon',p.primary_weapon,
  'autoSkillUnlocked',p.auto_unlocked,'autoSkill',p.auto_enabled,'skin',p.skin,'suit',p.suit,'pilotLook',p.pilot_look);
$$;
create function neon_private.pilot_roster(p neon_private.pilots)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
 unlocked text[];
 configs jsonb;
 look jsonb;
begin
 select array['explorer'] || coalesce(array_agg(c.pilot_id order by c.pilot_id),array[]::text[]),
  coalesce(jsonb_object_agg(c.pilot_id,neon_private.pilot_config_json(c)),'{}'::jsonb)
 into unlocked,configs from neon_private.pilot_configs c where c.user_id=p.user_id and c.pilot_id<>'explorer';
 select c.pilot_look into look from neon_private.pilot_configs c where c.user_id=p.user_id and c.pilot_id='explorer';
 return jsonb_build_object('pilotsUnlocked',unlocked,'pilotSeats',p.pilot_seats,'pilotConfigs',
  configs || jsonb_build_object('explorer',jsonb_build_object(
   'hp',p.hp,'dmg',p.dmg,'speed',p.speed,'regen',p.regen,'armor',p.armor,'ability',p.ability,'xp',p.xp,'mag',p.mag,
   'starterSlots',p.starter_slots,'starter',jsonb_build_array(p.starter_one,p.starter_two),
   'skillExclusionUnlocked',p.skill_exclusion_unlocked,'skillExclusions',jsonb_build_array(p.skill_exclusion_one,p.skill_exclusion_two),
   'primaryUnlocked',p.primary_unlocked,'primaryWeapon',p.primary_weapon,
   'autoSkillUnlocked',p.auto_skill_unlocked,'autoSkill',p.auto_skill_enabled,
   'skin',p.skin,'suit',p.suit,'pilotLook',coalesce(look,'{}'::jsonb))));
end;
$$;
create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 3,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two),
    'primaryUnlocked', p.primary_unlocked, 'primaryWeapon', p.primary_weapon,
    'autoSkillUnlocked', p.auto_skill_unlocked, 'autoSkill', p.auto_skill_enabled,
    'skillExclusionUnlocked', p.skill_exclusion_unlocked,
    'skillExclusions', jsonb_build_array(p.skill_exclusion_one, p.skill_exclusion_two)
  ) || neon_private.pilot_roster(p);
$$;
create function neon_private.draw_pilot()
returns text language plpgsql security definer set search_path = '' as $$
declare
 uid uuid:=neon_private.ensure_pilot();
 balance bigint;
 eligible text[];
 drawn text;
 datum int;
 bound int;
begin
 select p.neons into strict balance from neon_private.pilots p where p.user_id=uid for update;
 select array_agg(v.id order by v.id) into eligible from (values ('aurora'),('bastion'),('vector'),('harpoon')) v(id)
 where not exists (select 1 from neon_private.pilot_configs c where c.user_id=uid and c.pilot_id=v.id);
 if eligible is null then raise exception using errcode='22023', message='Ya tienes a todos los pilotos.'; end if;
 if balance<1500 then raise exception using errcode='22023', message='No tienes suficientes neones.'; end if;
 -- Rejection sampling retains uniformity when three pilots remain.
 bound:=256-(256%cardinality(eligible));
 loop
  datum:=get_byte(uuid_send(gen_random_uuid()),0);
  exit when datum<bound;
 end loop;
 drawn:=eligible[1+(datum%cardinality(eligible))];
 insert into neon_private.pilot_configs(user_id,pilot_id) values(uid,drawn);
 update neon_private.pilots p set neons=p.neons-1500 where p.user_id=uid;
 return drawn;
end;
$$;
create function neon_private.select_pilot(p_seat int,p_pilot text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid:=neon_private.ensure_pilot();
begin
 if p_seat is null or p_seat not between 0 and 3 or p_pilot is null
  or p_pilot not in ('explorer','aurora','bastion','vector','harpoon') then
  raise exception using errcode='22023',message='Asiento o piloto no válido.';
 end if;
 perform 1 from neon_private.pilots p where p.user_id=uid for update;
 if p_pilot<>'explorer' and not exists (select 1 from neon_private.pilot_configs c where c.user_id=uid and c.pilot_id=p_pilot) then
  raise exception using errcode='22023',message='Desbloquea primero este piloto.';
 end if;
 update neon_private.pilots p set pilot_seats[p_seat+1]=p_pilot where p.user_id=uid;
end;
$$;
create function neon_private.valid_pilot_look(pilot text,slot text,value text)
returns boolean language sql immutable strict set search_path = '' as $$
 select coalesce(value=any(case pilot||':'||slot
  when 'aurora:color' then array['base','sakura','sunlit','tidal']
  when 'aurora:pattern' then array['base','bloom','pulsewave','droplets']
  when 'aurora:shape' then array['base','halo','wings']
  when 'bastion:color' then array['base','granite','acid','emergency']
  when 'bastion:pattern' then array['base','checker','stripes','plate']
  when 'bastion:shape' then array['base','tower','crawler']
  when 'vector:color' then array['base','thermal','neon','jade']
  when 'vector:pattern' then array['base','racer','arrow','signal']
  when 'vector:shape' then array['base','fin','needles']
  when 'harpoon:color' then array['base','dusk','polar','phantom']
  when 'harpoon:pattern' then array['base','reticle','runes','bandolier']
  when 'harpoon:shape' then array['base','antenna','bayonet'] end),false);
$$;
create function neon_private.configure_pilot(p_pilot text,p_action text,p_slot text,p_value jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
 uid uuid:=neon_private.ensure_pilot();
 p neon_private.pilots;
 c neon_private.pilot_configs;
 price int:=0;
 n int;
 v text;
 choice boolean;
begin
 if p_pilot is null or p_pilot not in ('explorer','aurora','bastion','vector','harpoon') or p_action is null
  or (p_value is not null and jsonb_typeof(p_value) not in ('null','string','boolean')) then
  raise exception using errcode='22023',message='Configuración de piloto no válida.';
 end if;
 if jsonb_typeof(p_value)='string' then v:=p_value #>> '{}'; end if;
 if jsonb_typeof(p_value)='boolean' then choice:=(p_value::text)::boolean; end if;
 if (p_action='autoSkill' and v is not null) or (p_action<>'autoSkill' and choice is not null) then
  raise exception using errcode='22023',message='Valor de piloto no válido.';
 end if;
 if p_action in ('starter','buyExclusion','exclusion') and (p_slot is null or p_slot !~ '^[012]$') then
  raise exception using errcode='22023',message='Ranura no válida.';
 end if;
 -- All mutations that can debit or select acquire the owner row first.
 select row.* into strict p from neon_private.pilots row where row.user_id=uid for update;
 if p_pilot='explorer' then
  case p_action
   when 'buy' then
    if p_slot in ('xp','mag') then perform neon_private.buy_training(p_slot);
    elsif p_slot in ('hp','dmg','speed','regen','armor','ability') then perform neon_private.buy(p_slot);
    else raise exception using errcode='22023',message='Mejora no válida.'; end if;
   when 'buyTraining' then perform neon_private.buy_training(p_slot);
   when 'starter' then perform neon_private.select_starter(p_slot::int,v);
   when 'weapon' then perform neon_private.primary_weapon(v);
   when 'autoSkill' then perform neon_private.auto_skill(choice);
   when 'buyExclusion' then perform neon_private.buy_skill_exclusion(p_slot::int);
   when 'exclusion' then perform neon_private.set_skill_exclusion(p_slot::int,v);
   when 'equip' then perform neon_private.equip(v);
   when 'equipSuit' then perform neon_private.suit_equip(p_slot,v);
   else raise exception using errcode='22023',message='Opción de piloto no válida.';
  end case;
  return;
 end if;

 select cfg.* into c from neon_private.pilot_configs cfg where cfg.user_id=uid and cfg.pilot_id=p_pilot for update;
 if not found then raise exception using errcode='22023',message='Desbloquea primero este piloto.'; end if;
 if p_action in ('buy','buyTraining') then
  n:=array_position(array['hp','dmg','speed','regen','armor','ability','xp','mag'],p_slot);
  if n is not null then
   if c.levels[n]>=5 then raise exception using errcode='22023',message='Ya tienes el nivel máximo.'; end if;
   price:=60*(c.levels[n]+1); c.levels[n]:=c.levels[n]+1;
  elsif p_action='buyTraining' and p_slot in ('starter1','starter2') then
   n:=right(p_slot,1)::int;
   if c.starter_slots>=n then return; end if;
   if c.starter_slots<>n-1 then raise exception using errcode='22023',message='Desbloquea primero la ranura anterior.'; end if;
   price:=3000*n; c.starter_slots:=n;
  else raise exception using errcode='22023',message='Mejora no válida.'; end if;
 elsif p_action='starter' then
  n:=p_slot::int;
  if n not between 1 and 2 or n>c.starter_slots then
   raise exception using errcode='22023',message='Desbloquea primero esta ranura.';
  end if;
  if v is not null and (not neon_private.class_skill(p_pilot,v) or v=c.starter[3-n] or v=any(c.exclusions)) then
   raise exception using errcode='22023',message='Habilidad inicial no válida o ya reservada.';
  end if;
  c.starter[n]:=v;
 elsif p_action='buyExclusion' then
  n:=p_slot::int+1;
  if n not between 1 and 2 then raise exception using errcode='22023',message='Ranura no válida.'; end if;
  if c.exclusion_slots>=n then return; end if;
  if c.exclusion_slots<>n-1 then raise exception using errcode='22023',message='Desbloquea primero la ranura anterior.'; end if;
  price:=3000*n; c.exclusion_slots:=n;
 elsif p_action='exclusion' then
  n:=p_slot::int+1;
  if n not between 1 and 2 or n>c.exclusion_slots then
   raise exception using errcode='22023',message='Desbloquea primero esta ranura.';
  end if;
  if v is not null and (not neon_private.class_skill(p_pilot,v) or v=c.exclusions[3-n] or v=any(c.starter)) then
   raise exception using errcode='22023',message='Exclusión no válida o ya reservada.';
  end if;
  c.exclusions[n]:=v;
 elsif p_action='weapon' then
  if v is null then
   if c.primary_unlocked then return; end if;
   price:=10000; c.primary_unlocked:=true;
  else
   if not c.primary_unlocked or v not in ('standard','rockets','burst','lance','scatter') then
    raise exception using errcode='22023',message='Arma no válida o selector bloqueado.';
   end if;
   c.primary_weapon:=v;
  end if;
 elsif p_action='autoSkill' then
  if choice is null then
   if c.auto_unlocked then return; end if;
   price:=3000; c.auto_unlocked:=true; c.auto_enabled:=true;
  else
   if not c.auto_unlocked then raise exception using errcode='22023',message='Desbloquea primero Autohabilidad.'; end if;
   c.auto_enabled:=choice;
  end if;
 elsif p_action='equip' then
  if v is null or not (v=any(p.skins)) then raise exception using errcode='22023',message='Primero desbloquea este aspecto.'; end if;
  c.skin:=v; c.suit:='{}'::jsonb;
 elsif p_action='equipSuit' then
  if p_slot is null or v is null or not coalesce(neon_private.suit_owns(p,p_slot,v),false) then
   raise exception using errcode='22023',message='Pieza no válida o bloqueada.';
  end if;
  c.suit:=jsonb_set(c.suit,array[p_slot],to_jsonb(v),true);
 elsif p_action='look' then
  if not coalesce(neon_private.valid_pilot_look(p_pilot,p_slot,v),false) then
   raise exception using errcode='22023',message='Diseño no válido para este piloto.';
  end if;
  c.pilot_look:=jsonb_set(c.pilot_look,array[p_slot],to_jsonb(v),true);
 else raise exception using errcode='22023',message='Opción de piloto no válida.';
 end if;
 if p.neons<price then raise exception using errcode='22023',message='No tienes suficientes neones.'; end if;
 if price>0 then update neon_private.pilots row set neons=row.neons-price where row.user_id=uid; end if;
 update neon_private.pilot_configs cfg set
  levels=c.levels, starter_slots=c.starter_slots, starter=c.starter, exclusion_slots=c.exclusion_slots, exclusions=c.exclusions,
  primary_unlocked=c.primary_unlocked,primary_weapon=c.primary_weapon,auto_unlocked=c.auto_unlocked,auto_enabled=c.auto_enabled,
  skin=c.skin,suit=c.suit,pilot_look=c.pilot_look where cfg.user_id=uid and cfg.pilot_id=p_pilot;
end;
$$;
create function public.neon_draw_pilot()
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare drawn text:=neon_private.draw_pilot();
begin return public.neon_profile() || jsonb_build_object('drawnPilot',drawn); end;
$$;
create function public.neon_select_pilot(p_seat int,p_pilot text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin perform neon_private.select_pilot(p_seat,p_pilot); return public.neon_profile(); end;
$$;
create function public.neon_configure_pilot(p_pilot text,p_action text,p_slot text,p_value jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin perform neon_private.configure_pilot(p_pilot,p_action,p_slot,p_value); return public.neon_profile(); end;
$$;
revoke all on function neon_private.class_skill(text,text),neon_private.valid_pilot_look(text,text,text),
 neon_private.pilot_config_json(neon_private.pilot_configs),neon_private.pilot_roster(neon_private.pilots),
 neon_private.draw_pilot(),neon_private.select_pilot(int,text),neon_private.configure_pilot(text,text,text,jsonb),
 public.neon_draw_pilot(),public.neon_select_pilot(int,text),public.neon_configure_pilot(text,text,text,jsonb)
 from public,anon,authenticated;
grant execute on function neon_private.draw_pilot(),neon_private.select_pilot(int,text),
 neon_private.configure_pilot(text,text,text,jsonb),
 public.neon_draw_pilot(),public.neon_select_pilot(int,text),public.neon_configure_pilot(text,text,text,jsonb)
 to authenticated;
notify pgrst,'reload schema';
commit;
