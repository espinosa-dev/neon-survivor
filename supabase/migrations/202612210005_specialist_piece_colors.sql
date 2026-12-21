-- Specialists use the existing class palette for each piece. Saved legacy
-- colors remain in place and the client falls back to them for unset pieces.
begin;
create or replace function neon_private.valid_pilot_look(pilot text,slot text,value text)
returns boolean language sql immutable strict set search_path = '' as $$
 select coalesce(value=any(case pilot||':'||(case when slot in ('helmet','body','boots','visor') then 'color' else slot end)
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
notify pgrst,'reload schema';
commit;
