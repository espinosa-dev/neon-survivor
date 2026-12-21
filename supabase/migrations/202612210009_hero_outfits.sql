-- Three account-wide, earned-neon outfits. Existing owned sets and pieces are untouched.
-- Explorer uses full-set equip only; specialists retain their customized pieces below the outfit.
begin;
create or replace function neon_private.buy(p_item text)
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
    when 'void' then price := 340;
    when 'holiday' then price := 2000;
    when 'fantastic-four' then price := 2500;
    when 'thor' then price := 3500;
    when 'iron-man' then price := 4000;
    when 'hp' then item_level := pilot.hp;
    when 'dmg' then item_level := pilot.dmg;
    when 'speed' then item_level := pilot.speed;
    when 'regen' then item_level := pilot.regen;
    when 'armor' then item_level := pilot.armor;
    when 'ability' then item_level := pilot.ability;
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
    regen = p.regen + case when p_item = 'regen' then 1 else 0 end,
    armor = p.armor + case when p_item = 'armor' then 1 else 0 end,
    ability = p.ability + case when p_item = 'ability' then 1 else 0 end,
    skins = case when item_level is null then array_append(p.skins, p_item) else p.skins end
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

create or replace function neon_private.valid_pilot_look(pilot text,slot text,value text)
returns boolean language sql immutable strict set search_path = '' as $$
 select coalesce(value=any(case pilot||':'||(case when slot in ('helmet','body','boots','visor') then 'color' else slot end)
  when 'aurora:outfit' then array['none','holiday','ton-darkness','fantastic-four','thor','iron-man']
  when 'aurora:color' then array['base','sakura','sunlit','tidal','lavender','apricot','pearl','fern','berry','aqua','topaz','iris']
  when 'aurora:pattern' then array['base','bloom','pulsewave','droplets']
  when 'aurora:shape' then array['base','halo','wings','triage','seraph','sanctuary','dronebay','lighthouse']
  when 'bastion:outfit' then array['none','holiday','ton-darkness','fantastic-four','thor','iron-man']
  when 'bastion:color' then array['base','granite','acid','emergency','iron','brass','clay','olive','arctic','carbon','rust','sapphire']
  when 'bastion:pattern' then array['base','checker','stripes','plate']
  when 'bastion:shape' then array['base','tower','crawler','citadel','rampart','siege','colossus','fortress']
  when 'vector:outfit' then array['none','holiday','ton-darkness','fantastic-four','thor','iron-man']
  when 'vector:color' then array['base','thermal','neon','jade','volt','ultramarine','emberjet','iceblue','magenta','silver','lime','violet']
  when 'vector:pattern' then array['base','racer','arrow','signal']
  when 'vector:shape' then array['base','fin','needles','dart','swept','stinger','razor','afterburner']
  when 'harpoon:outfit' then array['none','holiday','ton-darkness','fantastic-four','thor','iron-man']
  when 'harpoon:color' then array['base','dusk','polar','phantom','obsidian','copper','seafoam','plum','bone','smoke','scarlet','amethyst']
  when 'harpoon:pattern' then array['base','reticle','runes','bandolier']
  when 'harpoon:shape' then array['base','antenna','bayonet','marksman','lancer','warden','crossrail','longscope'] end),false);
$$;

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 6,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two),
    'primaryUnlocked', p.primary_unlocked, 'primaryWeapon', p.primary_weapon,
    'autoSkillUnlocked', p.auto_skill_unlocked, 'autoSkill', p.auto_skill_enabled,
    'skillExclusionUnlocked', p.skill_exclusion_unlocked,
    'skillExclusions', jsonb_build_array(p.skill_exclusion_one, p.skill_exclusion_two)
  ) || neon_private.pilot_roster(p);
$$;

create or replace function neon_private.suit_owns(pilot neon_private.pilots, p_slot text, p_value text)
returns boolean language sql immutable set search_path = '' as $$
  select p_value not in ('holiday','ton-darkness','fantastic-four','thor','iron-man') and (coalesce(neon_private.suit_price(p_slot,p_value) = 0, false)
    or (p_slot || ':' || p_value) = any(pilot.suit_parts)
    or case when p_slot = 'pattern' then
      coalesce((case p_value when 'stripe' then 'ember' when 'circuit' then 'ion'
        when 'stars' then 'void' end) = any(pilot.skins), false)
      else p_slot in ('helmet','body','boots','visor') and p_value = any(pilot.skins)
    end);
$$;

create or replace function neon_private.suit_equip(p_slot text, p_value text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := neon_private.ensure_pilot();
declare pilot neon_private.pilots;
begin
  if p_slot is null or p_value is null or not (
    neon_private.suit_price(p_slot,p_value) is not null or
    (p_slot in ('helmet','body','boots','visor') and p_value in ('void'))
  ) then raise exception using errcode = '22023', message = 'Pieza no válida.'; end if;
  select p.* into strict pilot from neon_private.pilots p where p.user_id = uid for update;
  if not neon_private.suit_owns(pilot,p_slot,p_value) then
    raise exception using errcode = '22023', message = 'Primero desbloquea esta pieza.'; end if;
  update neon_private.pilots p set suit = jsonb_set(p.suit,array[p_slot],to_jsonb(p_value),true)
  where p.user_id = uid returning p.* into pilot;
  return neon_private.profile_json(pilot);
end;
$$;

notify pgrst,'reload schema';
commit;
