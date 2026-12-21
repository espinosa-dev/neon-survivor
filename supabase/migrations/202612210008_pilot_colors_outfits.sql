-- Add per-pilot colors and shared, account-owned event outfits.
-- Equipping an outfit writes a separate key and preserves every customized piece.
begin;
create or replace function neon_private.suit_price(p_slot text, p_value text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_slot in ('helmet','body','boots','visor') then
    case p_value when 'default' then 0 when 'ember' then 35 when 'ion' then 60
      when 'void' then 80 when 'aurora' then 90 when 'eclipse' then 100
      when 'cobalt' then 105 when 'coral' then 110 when 'moss' then 115 when 'sand' then 120 when 'glacier' then 125 when 'orchid' then 130 when 'obsidian' then 135 when 'citrine' then 140 end
  when p_slot = 'pattern' then
    case p_value when 'none' then 0 when 'stripe' then 30 when 'circuit' then 55
      when 'stars' then 70 when 'flare' then 85 when 'chevron' then 95
      when 'nebula' then 110 when 'hazard' then 125 end
  when p_slot = 'shape' then
    case p_value when 'standard' then 0 when 'scout' then 120 when 'bulwark' then 160 when 'spectre' then 190
      when 'pathfinder' then 210 when 'sentinel' then 240 when 'diver' then 270 when 'nomad' then 300 when 'comet' then 330 end
  end;
$$;

create or replace function neon_private.valid_pilot_look(pilot text,slot text,value text)
returns boolean language sql immutable strict set search_path = '' as $$
 select coalesce(value=any(case pilot||':'||(case when slot in ('helmet','body','boots','visor') then 'color' else slot end)
  when 'aurora:outfit' then array['none','holiday','ton-darkness']
  when 'aurora:color' then array['base','sakura','sunlit','tidal','lavender','apricot','pearl','fern','berry','aqua','topaz','iris']
  when 'aurora:pattern' then array['base','bloom','pulsewave','droplets']
  when 'aurora:shape' then array['base','halo','wings','triage','seraph','sanctuary','dronebay','lighthouse']
  when 'bastion:outfit' then array['none','holiday','ton-darkness']
  when 'bastion:color' then array['base','granite','acid','emergency','iron','brass','clay','olive','arctic','carbon','rust','sapphire']
  when 'bastion:pattern' then array['base','checker','stripes','plate']
  when 'bastion:shape' then array['base','tower','crawler','citadel','rampart','siege','colossus','fortress']
  when 'vector:outfit' then array['none','holiday','ton-darkness']
  when 'vector:color' then array['base','thermal','neon','jade','volt','ultramarine','emberjet','iceblue','magenta','silver','lime','violet']
  when 'vector:pattern' then array['base','racer','arrow','signal']
  when 'vector:shape' then array['base','fin','needles','dart','swept','stinger','razor','afterburner']
  when 'harpoon:outfit' then array['none','holiday','ton-darkness']
  when 'harpoon:color' then array['base','dusk','polar','phantom','obsidian','copper','seafoam','plum','bone','smoke','scarlet','amethyst']
  when 'harpoon:pattern' then array['base','reticle','runes','bandolier']
  when 'harpoon:shape' then array['base','antenna','bayonet','marksman','lancer','warden','crossrail','longscope'] end),false);
$$;

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 5,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two),
    'primaryUnlocked', p.primary_unlocked, 'primaryWeapon', p.primary_weapon,
    'autoSkillUnlocked', p.auto_skill_unlocked, 'autoSkill', p.auto_skill_enabled,
    'skillExclusionUnlocked', p.skill_exclusion_unlocked,
    'skillExclusions', jsonb_build_array(p.skill_exclusion_one, p.skill_exclusion_two)
  ) || neon_private.pilot_roster(p);
$$;

create or replace function neon_private.configure_pilot(p_pilot text,p_action text,p_slot text,p_value jsonb)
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
  if p_slot='outfit' and v<>'none' and not (v=any(p.skins)) then
   raise exception using errcode='22023',message='Desbloquea primero este traje en tu cuenta.';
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

notify pgrst,'reload schema';
commit;
