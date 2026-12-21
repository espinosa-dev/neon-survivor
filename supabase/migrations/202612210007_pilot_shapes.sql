-- Add paid Explorer silhouettes and free specialist variants for recruited pilots.
-- Reuse existing purchase, ownership, and profile authorization; no row backfill.
begin;
create or replace function neon_private.suit_price(p_slot text, p_value text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_slot in ('helmet','body','boots','visor') then
    case p_value when 'default' then 0 when 'ember' then 35 when 'ion' then 60
      when 'void' then 80 when 'aurora' then 90 when 'eclipse' then 100 end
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
  when 'aurora:color' then array['base','sakura','sunlit','tidal']
  when 'aurora:pattern' then array['base','bloom','pulsewave','droplets']
  when 'aurora:shape' then array['base','halo','wings','triage','seraph','sanctuary','dronebay','lighthouse']
  when 'bastion:color' then array['base','granite','acid','emergency']
  when 'bastion:pattern' then array['base','checker','stripes','plate']
  when 'bastion:shape' then array['base','tower','crawler','citadel','rampart','siege','colossus','fortress']
  when 'vector:color' then array['base','thermal','neon','jade']
  when 'vector:pattern' then array['base','racer','arrow','signal']
  when 'vector:shape' then array['base','fin','needles','dart','swept','stinger','razor','afterburner']
  when 'harpoon:color' then array['base','dusk','polar','phantom']
  when 'harpoon:pattern' then array['base','reticle','runes','bandolier']
  when 'harpoon:shape' then array['base','antenna','bayonet','marksman','lancer','warden','crossrail','longscope'] end),false);
$$;

create or replace function neon_private.profile_json(p neon_private.pilots)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'neons', p.neons, 'skins', p.skins, 'skin', p.skin, 'hp', p.hp,
    'dmg', p.dmg, 'speed', p.speed, 'regen', p.regen, 'armor', p.armor, 'ability', p.ability, 'runs', p.runs, 'kills', p.kills,
    'rifts', p.rifts, 'time', p.total_time, 'claimed', p.claimed, 'suitParts', p.suit_parts, 'suit', p.suit, 'suitVersion', 4,
    'xp', p.xp, 'mag', p.mag, 'starterSlots', p.starter_slots,
    'starter', jsonb_build_array(p.starter_one, p.starter_two),
    'primaryUnlocked', p.primary_unlocked, 'primaryWeapon', p.primary_weapon,
    'autoSkillUnlocked', p.auto_skill_unlocked, 'autoSkill', p.auto_skill_enabled,
    'skillExclusionUnlocked', p.skill_exclusion_unlocked,
    'skillExclusions', jsonb_build_array(p.skill_exclusion_one, p.skill_exclusion_two)
  ) || neon_private.pilot_roster(p);
$$;

notify pgrst,'reload schema';
commit;
