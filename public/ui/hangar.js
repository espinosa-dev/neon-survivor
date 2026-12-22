/* Hangar: catálogo, progreso local y puente optativo a cuenta en nube. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const FORMAT = new Intl.NumberFormat('es-ES',{ useGrouping:'always' });
  const Missions = window.NeonMissions;
  const DEADLINE_FORMAT = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
  const num = n => FORMAT.format(n);
  const timer = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const cap = (n, limit = 1e9) => Math.min(limit, Math.max(0, Math.floor(Number(n) || 0)));
  const RUN_FIELDS = { damageDealt: 1e9, damageTaken: 1e9, level: 10000, shotsFired: 1e7, skillsUsed: 1e7, echoKills: 350000 };
  const MODE_LABEL = { solo: 'Individual', local: 'Teclado compartido', host: 'Cooperativo', guest: 'Cooperativo', lan: 'Red local', cloud: 'Por Internet', online: 'Por Internet' };
  const MODES = new Set(['solo', 'local', 'host', 'guest', 'lan', 'cloud', 'online']);
  const SKINS = {
    default: { name: 'Explorador', text: 'Fuselaje original del escuadrón.', price: 0 },
    ember: { name: 'Brasa', text: 'Cobre y rojo de una estrella moribunda.', price: 120 },
    ion: { name: 'Ion', text: 'Azul eléctrico para destacar entre las estrellas.', price: 220 },
    void: { name: 'Vacío', text: 'Aleación violeta y mapa de estrellas.', price: 340 },
    holiday: { name: 'Nochebuena', text: 'Gorro de piloto, peto con abeto y visor verde menta.', price: 2000, festive: true },
    'ton-darkness': { name: 'Horizonte Oscuro', text: 'Armadura de obsidiana y visor violeta. Vence a La Oscuridad dentro de TON 618 para desbloquearlo.', price: null, trophy: true },
    ...window.NeonSuits.heroOutfits
  };
  const STATS = {
    xp: { name: 'Aprendizaje', text: '+8 % de EXP.' },
    mag: { name: 'Imán', text: '+14 u de imán.' },
    hp: { name: 'Casco', text: '+8 HP máximos' },
    dmg: { name: 'Bláster', text: '+7 % de daño' },
    speed: { name: 'Propulsores', text: '+3,5 % vel.' },
    regen: { name: 'Reparación', text: '+0,3 HP/s' },
    armor: { name: 'Blindaje', text: '−4 % de daño recibido' },
    ability: { name: 'Circuitos', text: '−5 % de recarga' }
  };
  const STAT_TITLES = {
    aurora:{xp:'Protocolo clínico',mag:'Baliza de triaje',hp:'Cámara de soporte',dmg:'Emisor fotónico',speed:'Impulso de rescate',regen:'Biorreparación',armor:'Membrana flexible',ability:'Ciclo de pulsos'},
    bastion:{xp:'Doctrina de asedio',mag:'Garra de recuperación',hp:'Fuselaje reforzado',dmg:'Cañón de brecha',speed:'Motores de masa',regen:'Soldadura autónoma',armor:'Placas ablativas',ability:'Acumulador de barrera'},
    vector:{xp:'Telemetría de vuelo',mag:'Recolector de paso',hp:'Chasis ligero',dmg:'Agujas de plasma',speed:'Toberas vectoriales',regen:'Reparación nanofibra',armor:'Malla aerodinámica',ability:'Reinicio inercial'},
    harpoon:{xp:'Análisis de blancos',mag:'Campo de captura',hp:'Coraza espectral',dmg:'Lanza violeta',speed:'Propulsión sigilosa',regen:'Biogel umbral',armor:'Escamas de eclipse',ability:'Condensador de caza'}
  };
  function statName(id) { return STAT_TITLES[pilotClass()]?.[id] || STATS[id].name; }
  const EXTENDED_STATS = ['regen', 'armor', 'ability'];
  const TRAINING_STATS = ['xp','mag'];
  const WEAPON_PRICE = 10000, AUTO_SKILL_PRICE = 3000, EXCLUSION_PRICES = [3000, 6000], Ships = window.NeonShipEncounters;
  const DEFAULT_SETTINGS = { sound: true, graphics: 'high', shake: true, controls: 'both' };
  const LOCAL_KEY = 'neon-survivor.hangar.local.v1', SETTINGS_KEY = 'neon-survivor.settings.v1';
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false } }
  const Pilots = window.NeonPilots;
  const campaign = () => window.NeonCampaign;
  const trainingGalaxy=()=>campaign()?.highestUnlocked?.()||'andromeda';
  const trainingName=()=>campaign()?.nameFor?.(trainingGalaxy())||'Andrómeda';
  function cleanOwned(raw) {
    return ['explorer', ...Object.keys(Pilots?.catalog || {}).filter(id=>id!=='explorer' && !Pilots.catalog[id]?.campaignOnly && Array.isArray(raw) && raw.includes(id))];
  }
  function cleanSeats(raw,owned) {
    const ids=cleanOwned(owned); return Array.from({length:4},(_,i)=>ids.includes(raw?.[i])?raw[i]:'explorer');
  }
  function customSkillIds(id) { return (Pilots?.pool(id) || []).filter(skill=>skill!==Pilots?.get(id).skill); }
  function cleanPilotConfigs(raw,owned,skins) {
    const out = {};
    for(const id of cleanOwned(owned).slice(1)) {
      const cfg=raw?.[id] || {}, allowed=customSkillIds(id);
      const starterSlots=cap(cfg.starterSlots,2), skillExclusionUnlocked=cap(cfg.skillExclusionUnlocked,2);
      const slots=(value,count,precluded=[])=>{
        const used=new Set(precluded);
        return [0,1].map(i=>{
          const v=value?.[i];
          if(i>=count || !allowed.includes(v) || used.has(v)) return null;
          used.add(v); return v;
        });
      };
      const starter=slots(cfg.starter,starterSlots);
      const look=window.NeonSuits.normalizePilotLook?.(id,cfg.pilotLook) || {color:'base',pattern:'base',shape:'base',outfit:'none'};
      if(look.outfit && look.outfit!=='none' && !skins.includes(look.outfit)) look.outfit='none';
      out[id]={ ...Object.fromEntries(Object.keys(STATS).map(k=>[k,cap(cfg[k],5)])),
        starterSlots, starter, skillExclusionUnlocked, skillExclusions:slots(cfg.skillExclusions,skillExclusionUnlocked,starter),
        primaryUnlocked:cfg.primaryUnlocked===true, primaryWeapon:cfg.primaryUnlocked===true ? Ships.normalizeWeapon(cfg.primaryWeapon) : 'standard',
        autoSkillUnlocked:cfg.autoSkillUnlocked===true, autoSkill:cfg.autoSkillUnlocked===true && cfg.autoSkill===true,
        pilotLook:look
      };
    }
    return out;
  }
  function cleanProfile(o = {}) {
    const x = o && typeof o === 'object' ? o : {}, skins = Array.isArray(x.skins) ? [...new Set(['default', ...x.skins.filter(s => Object.hasOwn(SKINS, s))])] : ['default'];
    const starter = window.NeonSuits.normalizeStarter(x.starter, cap(x.starterSlots, 2));
    const skillExclusionUnlocked = cap(x.skillExclusionUnlocked, 2);
    const skillExclusions = (window.NeonSkills?.normalizeExclusions?.(x.skillExclusions) || [null,null])
      .map((id, i) => i < skillExclusionUnlocked && !starter.includes(id) ? id : null);
    return { neons: cap(x.neons), skins, skin: skins.includes(x.skin) ? x.skin : 'default', ...Object.fromEntries(Object.keys(STATS).map(id => [id, cap(x[id], 5)])), starterSlots: cap(x.starterSlots, 2), starter,
      skillExclusionUnlocked, skillExclusions, hasSkillExclusions: Number.isInteger(x.skillExclusionUnlocked),
      primaryUnlocked: x.primaryUnlocked === true, primaryWeapon: x.primaryUnlocked === true ? Ships.normalizeWeapon(x.primaryWeapon) : 'standard',
      autoSkillUnlocked: x.autoSkillUnlocked === true, autoSkill: x.autoSkillUnlocked === true && x.autoSkill === true,
      hasAutoSkill: typeof x.autoSkillUnlocked === 'boolean', hasPrimaryWeapon: typeof x.primaryUnlocked === 'boolean', hasTraining: typeof x.starterSlots === 'number', hasExtendedStats: EXTENDED_STATS.every(id => typeof x[id] === 'number'), runs: cap(x.runs), kills: cap(x.kills), rifts: cap(x.rifts), time: cap(x.time), suitParts: window.NeonSuits.cleanParts(x.suitParts), suit: window.NeonSuits.normalize(x.suit, skins.includes(x.skin) ? x.skin : 'default'), hasSuit: Array.isArray(x.suitParts), suitVersion: cap(x.suitVersion, 6), claimed: Array.isArray(x.claimed) ? x.claimed : [], missionLedger: Missions.cleanLedger(x.missionLedger), recurring: Array.isArray(x.recurring) ? x.recurring.slice(0, 8) : null, hasPilotRoster:typeof x.hasPilotRoster === 'boolean' ? x.hasPilotRoster : Array.isArray(x.pilotsUnlocked),
      pilotsUnlocked: cleanOwned(x.pilotsUnlocked), pilotSeats: Array.isArray(x.pilotSeats) ? cleanSeats(x.pilotSeats,x.pilotsUnlocked) : null,
      pilotConfigs: cleanPilotConfigs(x.pilotConfigs,x.pilotsUnlocked,skins) }
  }
  function cleanResult(x = {}) {
    const time = cap(x.time, 86400), eternityDamage = time >= 1200 && Number.isFinite(x.eternityDamage) ? cap(x.eternityDamage, 1e8) : 0;
    const abandoned = x.abandoned === true, won = !abandoned && x.won === true;
    const eternityDefeatedAt = won && Number.isFinite(x.eternityDefeatedAt) && x.eternityDefeatedAt >= 2400 && x.eternityDefeatedAt <= time ? Math.floor(x.eternityDefeatedAt) : null;
    const details = Object.fromEntries(Object.entries(RUN_FIELDS).map(([key, limit]) => [key, Number.isFinite(x[key]) ? cap(x[key], limit) : null]));
    return { time, score: cap(x.score, 288500000), kills: cap(x.kills, 350000), rifts: cap(x.rifts, 3000), mode: MODES.has(x.mode) ? x.mode : 'solo', eternityDamage,
      ...details, abandoned, won, eternityDefeatedAt };
  }
  function cleanRow(o) { return { ...cleanResult(o), name: (typeof o.name === 'string' ? o.name : 'Piloto').slice(0, 24) } }
  function list(o) { return (Array.isArray(o) ? o : []).filter(x => x && typeof x === 'object').slice(0, 10).map(cleanRow) }
  function historyList(value) {
    return (Array.isArray(value) ? value : []).filter(x => x && typeof x === 'object').slice(0, 10).map(x => ({
      ...cleanResult(x), endedAt: typeof x.endedAt === 'string' && Number.isFinite(Date.parse(x.endedAt)) ? x.endedAt : null,
      runReward: Number.isFinite(x.runReward) ? cap(x.runReward, 3000) : null,
      localId: typeof x.localId === 'string' ? x.localId.slice(0, 80) : null, resumed: x.resumed === true
    }));
  }
  const stored = read(LOCAL_KEY);
  let local = cleanProfile(stored?.profile), localRows = (Array.isArray(stored?.rows) ? stored.rows : []).filter(x => x && typeof x === 'object').slice(0, 30).map(cleanRow), account = null, cloudRows = null, panel = '', revision = 0, busy = false;
  let localHistory = historyList(stored?.history), cloudHistory = null, historyOwner = '', historyFailed = false;
  const existing = read(SETTINGS_KEY);
  let options = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map(k => [k, (['sound', 'shake'].includes(k) ? typeof existing?.[k] === 'boolean' : k === 'graphics' ? ['low', 'high'].includes(existing?.[k]) : ['wasd', 'arrows', 'both'].includes(existing?.[k])) ? existing[k] : DEFAULT_SETTINGS[k]]));
  let saveOK = true;
  const cloud = () => window.NeonCloud;
  function cloudStatus() { return cloud()?.status?.() || { configured: false, signedIn: false, name: '' } }
  function localSave() { saveOK = save(LOCAL_KEY, { profile: local, rows: localRows, history: localHistory }) }
  const isCloud = () => cloudStatus().signedIn;
  const flightOwner = () => cloud()?.flightOwner?.() ?? cloudStatus().name;
  const profile = () => isCloud() ? account || cleanProfile() : local;
  let recruitReceipt = null;
  function ownedPilots() { return profile().pilotsUnlocked; }
  function pilotClass(seat=0) { return profile().pilotSeats?.[seat] || 'explorer'; }
  function pilotLook(id=pilotClass()) { return profile().pilotConfigs[id]?.pilotLook || Cosmetics.normalizePilotLook?.(id); }
  function pilotProfile(base=profile(),id=pilotClass()) {
    if(id==='explorer') return base;
    const cfg=base.pilotConfigs[id];
    return { ...base, ...cfg, skin:'default', suit:Cosmetics.fullSet('default'),
      hasPrimaryWeapon:!!cfg, hasAutoSkill:!!cfg, hasTraining:!!cfg, hasSkillExclusions:!!cfg, hasExtendedStats:!!cfg };
  }
  function equippedPilotSuit(p,seat=0) { return pilotClass(seat)==='explorer' ? p.suit : Cosmetics.fullSet('default'); }
  function canRecruit() { return !isCloud() || (!!account?.hasPilotRoster && typeof cloud()?.drawPilots==='function'); }
  function commitPilotGuest(next) {
    const current=read(LOCAL_KEY);
    if(!save(LOCAL_KEY,{ profile:next, rows:current?.rows??localRows, history:current?.history??localHistory })) {
      saveOK=false; throw Error('No se pudo guardar el cambio. No se cobraron neones.');
    }
    local=next; saveOK=true;
  }
  function guestPilotAction(fn) {
    const apply=()=>fn(cleanProfile(read(LOCAL_KEY)?.profile??local));
    return typeof navigator!=='undefined' && navigator.locks?.request
      ? navigator.locks.request(LOCAL_KEY+':pilot-transactions',apply) : Promise.resolve().then(apply);
  }
  async function applyReceipt(fn) {
    const owner=resumeOwner(); ++revision;
    const receipt=await fn();
    if(resumeOwner()!==owner) throw Error('La cuenta cambió durante la operación.');
    if(!receipt || !Number.isFinite(receipt.neons)) throw Error('El servidor no pudo confirmar el cambio.');
    account=cleanProfile(receipt); ++revision; return receipt;
  }
  function pilotRoll(count) {
    return doAction(async()=>{
      if(!canRecruit()) throw Error('El reclutamiento no está disponible.');
      const owner=resumeOwner(), {price,refund,batches}=Pilots.recruitment;
      if(!batches.includes(count)) throw Error('Elige una cantidad válida de tiradas.');
      if(profile().neons<count*price) throw Error('No tienes saldo para todas las tiradas.');
      let received;
      if(isCloud()) received=await applyReceipt(()=>cloud().drawPilots(count));
      else received=await guestPilotAction(base=>{
        const result=Pilots.recruitBatch(base.pilotsUnlocked,base.neons,count);
        commitPilotGuest(cleanProfile({...base,neons:result.neons,pilotsUnlocked:result.pilotsUnlocked}));
        return result;
      });
      const draws=received?.draws;
      if(!Array.isArray(draws)||draws.length!==count||received.spent!==count*price||
        !draws.every(row=>row && typeof row.duplicate==='boolean' && row.refund===(row.duplicate?refund:0) && ownedPilots().includes(row.pilot))||
        received.refunded!==draws.reduce((sum,row)=>sum+row.refund,0)) throw Error('No se pudo confirmar el resultado de las tiradas.');
      recruitReceipt={ owner, winner:draws.at(-1).pilot,draws,spent:received.spent,refunded:received.refunded };
      if(count===1) return draws[0].duplicate
        ? Pilots.get(draws[0].pilot).name+' repetido: recuperas '+num(received.refunded)+' neones.'
        : Pilots.get(draws[0].pilot).name+' se incorpora a tu Hangar.';
      return count+' tiradas registradas. Consulta los resultados en orden.';
    })();
  }
  function choosePilot(seat,id) {
    return doAction(async()=>{
      if(!ownedPilots().includes(id) || !Number.isInteger(seat) || seat<0 || seat>3) throw Error('Piloto no disponible.');
      if(isCloud()) await applyReceipt(()=>cloud().selectPilot(seat,id));
      else await guestPilotAction(base=>{
        if(!base.pilotsUnlocked.includes(id)) throw Error('Piloto no disponible.');
        const seats=cleanSeats(base.pilotSeats,base.pilotsUnlocked); seats[seat]=id;
        commitPilotGuest({...base,pilotSeats:seats});
      });
      suitPreview=null; return Pilots.get(id).name+' equipado.';
    })();
  }
  function setPilotLook(id,field,value) {
    return doAction(async()=>{
      if(id==='explorer'||!ownedPilots().includes(id)||!['color','helmet','body','boots','visor','pattern','shape','outfit'].includes(field)) throw Error('Aspecto no disponible.');
      if(Cosmetics.normalizePilotLook?.(id, { [field]:value })?.[field]!==value) throw Error('Aspecto no disponible.');
      const requireUnlock=field==='outfit' && value!=='none';
      if(requireUnlock && !profile().skins.includes(value)) throw Error('Desbloquea primero este conjunto.');
      if(isCloud()) await applyReceipt(()=>cloud().configurePilot(id,'look',field,value));
      else await guestPilotAction(base=>{
        if(!base.pilotConfigs[id]) throw Error('Piloto no disponible.');
        if(requireUnlock && !base.skins.includes(value)) throw Error('Desbloquea primero este conjunto.');
        const cfg=base.pilotConfigs[id]; cfg.pilotLook={...cfg.pilotLook,[field]:value};
        commitPilotGuest(base);
      });
      if(lockerEditing===id && specialistPreview?.[field]===value) {
        const remaining={...specialistPreview}; delete remaining[field];
        specialistPreview=Object.keys(remaining).length ? remaining : null;
      }
      return '';
    })().then(()=>{
      if(lockerEditing===id&&(panel==='locker'||panel==='pilots')) $('hangarBody').querySelector?.('[data-try-look="'+value+'"]')?.focus?.({preventScroll:true});
    });
  }
  function specialtyConfig(action,slot,value) {
    const id=pilotClass();
    return doAction(async()=>{
      if(id!==pilotClass()||id==='explorer') throw Error('Vuelve a abrir las mejoras del piloto activo.');
      if(isCloud()) { await applyReceipt(()=>cloud().configurePilot(id,action,slot,value)); return 'Mejora guardada para '+Pilots.get(id).name+'.'; }
      await guestPilotAction(base=>{
        const cfg=base.pilotConfigs[id], pool=customSkillIds(id);
        if(!cfg) throw Error('Piloto no disponible.');
        const pay=price=>{if(base.neons<price) throw Error('No tienes suficientes neones.');base.neons-=price;};
        if(action==='buyTraining') {
          const index=Number(slot.at(-1))-1, price=Cosmetics.starterPrices[index];
          if(!price||index!==cfg.starterSlots) throw Error('Ranura no disponible.');
          pay(price);cfg.starterSlots++;
        } else if(action==='starter' || action==='exclusion') {
          const starter=action==='starter', index=starter?slot-1:slot, key=starter?'starter':'skillExclusions';
          if(!Number.isInteger(index)||index<0||index>1||index>=(starter?cfg.starterSlots:cfg.skillExclusionUnlocked)) throw Error('Ranura no disponible.');
          if(value!==null && (!pool.includes(value)||cfg[key][1-index]===value||cfg[starter?'skillExclusions':'starter'].includes(value))) throw Error('Esa habilidad no está disponible para esta ranura.');
          cfg[key][index]=value;
        } else if(action==='buyExclusion') {
          if(slot!==cfg.skillExclusionUnlocked||!EXCLUSION_PRICES[slot]) throw Error('Ranura no disponible.');
          pay(EXCLUSION_PRICES[slot]);cfg.skillExclusionUnlocked++;
        } else if(action==='weapon') {
          if(value===null) { if(!cfg.primaryUnlocked){pay(WEAPON_PRICE);cfg.primaryUnlocked=true;} }
          else { if(!cfg.primaryUnlocked||!Object.hasOwn(Ships.weapons,value)) throw Error('Arma no disponible.'); cfg.primaryWeapon=value; }
        } else if(action==='autoSkill') {
          if(value===null) { if(!cfg.autoSkillUnlocked){pay(AUTO_SKILL_PRICE);cfg.autoSkillUnlocked=true;cfg.autoSkill=true;} }
          else { if(!cfg.autoSkillUnlocked||typeof value!=='boolean') throw Error('Autohabilidad no disponible.'); cfg.autoSkill=value; }
        } else throw Error('Mejora desconocida.');
        commitPilotGuest(base);
      });
      return 'Mejora guardada para '+Pilots.get(id).name+'.';
    });
  }

  // A checkpoint never crosses accounts or this browser. Use server-ended time plus canonical telemetry
  // to tie an account checkpoint to the exact latest withdrawal, without reopening its settled ticket.
  const resumeOwner = () => isCloud() ? 'account:' + String(flightOwner() || '') : 'guest';
  const resumeStorage = owner => 'neon-survivor.resume.v1:' + owner;
  const readResume = owner => read(resumeStorage(owner)) || {};
  const writeResume = (owner, state) => save(resumeStorage(owner), state);
  const rowKey = (row, owner) => !row ? null : owner === 'guest' ? row.localId :
    row.endedAt ? JSON.stringify([row.endedAt, cleanResult(row)]) : null;
  const resumer = () => window.NeonRunResume;
  const validCheckpoint = checkpoint => resumer()?.valid(checkpoint) === true;
  const localRunId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  function newerResume(state, key, checkpoint, result = null) {
    const past = [...(state.result && state.key !== key ? [{ key: state.key, result: state.result }] : []),
      ...(Array.isArray(state.past) ? state.past : [])].filter(v => v?.key && v.key !== key && v.result).slice(0, 9);
    return { key, checkpoint: validCheckpoint(checkpoint) ? checkpoint : null, result, past };
  }
  async function resumeLatest(row) {
    const owner = resumeOwner(), key = rowKey(row, owner), api = resumer();
    if (!key || !api?.canStart() || !row.abandoned || row.resumed || busy) return;
    busy = true;
    const start = () => {
      const current = readResume(owner);
      if (resumeOwner() !== owner || current.key !== key || current.result?.resumed || !validCheckpoint(current.checkpoint) || !api.canStart())
        return message('La partida ya no está disponible para reanudar.');
      if (!writeResume(owner, { ...current, checkpoint: null }))
        return message('No se pudo acceder al guardado de este navegador.');
      if (!api.restore(current.checkpoint, { owner, key })) {
        writeResume(owner,current); return message('No se pudo reanudar esta partida.');
      }
      closeModule();
      $('resumeBtn')?.focus?.();
    };
    try {
      if (owner !== 'guest') {
        const rows = historyList(await cloud().history());
        if (rowKey(rows[0], owner) !== key || !rows[0]?.abandoned || rows[0]?.resumed) {
          if (resumeOwner() === owner) { cloudHistory = rows; historyFailed = false; if (panel === 'partidas') render(); }
          return message('Solo puedes reanudar la última retirada.');
        }
      } else {
        const recent = historyList(read(LOCAL_KEY)?.history);
        if (rowKey(recent[0],owner) !== key || !recent[0]?.abandoned || recent[0]?.resumed) {
          localHistory = recent; if (panel === 'partidas') render(); return message('Solo puedes reanudar la última retirada.');
        }
      }
      if (typeof navigator !== 'undefined' && navigator.locks?.request) await navigator.locks.request(resumeStorage(owner), start);
      else start();
    } catch { if (panel === 'partidas') message('No se pudo comprobar el guardado. Vuelve a intentarlo.'); }
    finally { busy = false; if (panel === 'partidas') render(); }
  }
  const recurring = p => isCloud() ? Missions.remote(p.recurring) : Missions.view(p.missionLedger);
  function rankRows(rows) {
    rows = rows.filter(row => !row.abandoned);
    const time = [...rows].sort((a, b) => b.time - a.time || b.score - a.score).slice(0, 10);
    const score = [...rows].sort((a, b) => b.score - a.score || b.time - a.time).slice(0, 10);
    const eternity = rows.filter(row => row.eternityDamage > 0).sort((a, b) => b.eternityDamage - a.eternityDamage || a.time - b.time).slice(0, 10);
    return { time, score, eternity };
  }
  const localRank = () => rankRows(localRows);
  const currentRank = () => cloudRows || localRank();
  function elem(tag, cls, content) { const e = document.createElement(tag); if (cls) e.className = cls; if (content !== undefined) e.textContent = content; return e }
  function put(box, ...nodes) { box.append(...nodes); return box }
  function button(label, fn, cls = 'tile-btn', disabled = false) {
    const b = elem('button', cls, label); b.type = 'button'; b.disabled = disabled; b.addEventListener('click', fn); return b
  }
  function currencyIcon() {
    const ns = 'http://www.w3.org/2000/svg', icon = document.createElementNS(ns, 'svg'), mark = document.createElementNS(ns,'use');
    icon.setAttribute('class','neon-currency'); icon.setAttribute('viewBox','0 0 24 16');
    icon.setAttribute('aria-hidden','true'); icon.setAttribute('focusable','false');
    mark.setAttribute('href','#neonCurrency'); icon.append(mark);
    return icon;
  }
  function pricedButton(cost, fallback, act, disabled) {
    if (cost === null) return button(fallback, act, 'tile-btn', disabled);
    const b = button(num(cost), act, 'tile-btn neon-price', disabled);
    return put(b, currencyIcon(), elem('span','menu-sr',' neones'));
  }
  function message(txt = '') {
    const e = $('hangarMessage'); e.textContent = txt; e.hidden = !txt
  }
  let displayedSkin = '';
  function drawHeader() {
    const me = cloudStatus(), p = profile();
    const credit = num(p.neons); if ($('wallet').textContent !== credit) $('wallet').textContent = credit;
    const complete = recurring(p).filter(m => !m.claimed && m.progress >= m.goal).length;
    $('missionBadge').textContent = complete ? '! ' + complete : '';
    const name = me.signedIn ? (me.name || 'CUENTA') : 'PILOTO INVITADO';
    const label = $('pilotName');
    if (label.textContent !== name) { label.textContent = name; $('pilotBtn').title = name; }
    const currentClass = pilotClass(), outfit = equippedPilotSuit(p), custom=pilotLook(currentClass), look = JSON.stringify([outfit,currentClass,custom]);
    if (displayedSkin !== look) {
      displayedSkin = look;
      paintAvatar($('pilotPortrait'), outfit, 42, currentClass, custom);
      window.dispatchEvent(new CustomEvent('neon:loadout', { detail: { skin: p.skin, suit: outfit, pilotClass: currentClass, pilotLook: custom } }));
    }
  }
  async function refresh(redraw = true) {
    const token = ++revision, api = cloud(), me = cloudStatus();
    if (!me.signedIn) account = null;
    const owner = me.signedIn ? flightOwner() : '';
    if (!me.signedIn || historyOwner !== owner) {
      cloudHistory = null; historyFailed = false; historyOwner = owner;
      if (panel === 'partidas') render();
    }
    if (!me.configured) cloudRows = null;
    drawHeader();
    if (!api || !me.configured) return;
    const loadHistory = me.signedIn && panel === 'partidas';
    const [p, r, h] = await Promise.allSettled([me.signedIn ? api.profile() : null, api.ranking(), loadHistory ? Promise.resolve().then(() => api.history()) : null]);
    if (token !== revision) return;
    if (loadHistory && isCloud() && owner === flightOwner()) {
      historyFailed = h.status !== 'fulfilled'; cloudHistory = historyFailed ? null : historyList(h.value);
    }
    if (p.status === 'fulfilled' && p.value && (!statRunning || statQueue[0]?.owner !== resumeOwner())) account = cleanProfile(p.value); else if (!me.signedIn) account = null;
    if (r.status === 'fulfilled' && r.value) cloudRows = { time: list(r.value.time), score: list(r.value.score), eternity: Array.isArray(r.value.eternity) ? list(r.value.eternity).filter(row => row.eternityDamage > 0) : null }; else cloudRows = null;
    drawHeader();
    if (redraw && panel && panel !== 'account') render()
  }
  // Keep the eight tier buttons mounted while a burst is being processed.
  // Guest upgrades persist instantly. Signed-in clicks reserve only affordable tiers
  // locally and buy them one at a time using the server receipt as source of truth.
  let statViews = new Map(), statDisplay = null, statPending = null, statRenderTimer = 0;
  let statRunning = false, statQueue = [];
  const statCost = level => (level + 1) * 60;
  const statAvailable = (id, p) => !isCloud() || (!!account &&
    (!EXTENDED_STATS.includes(id) || p.hasExtendedStats) &&
    (!TRAINING_STATS.includes(id) || p.hasTraining));
  function projectStats(base = pilotProfile(), owner = resumeOwner(), pilot = pilotClass()) {
    const next = { ...base };
    for (const q of statQueue) {
      if (q.owner !== owner) continue;
      if(q.pilot!==pilot) continue;
      if(next[q.id]>=5||next.neons<statCost(next[q.id])) continue;
      next.neons -= statCost(next[q.id]); next[q.id]++;
    }
    return next;
  }
  function paintStatViews() {
    if (panel !== 'upgrades') return;
    const base = pilotProfile(), owner = resumeOwner(), plan = projectStats(base, owner);
    for (const [id, v] of statViews) {
      const confirmed = base[id], next = plan[id], cost = statCost(next);
      const ext=campaign()?.isUnlocked('andromeda')?campaign().training(trainingGalaxy(),pilotClass(),id,confirmed):null; v.label.textContent=statName(id)+' · '+(ext?.rank??confirmed)+'/'+(ext?.cap??5);
      v.price.textContent = next === 5 ? (confirmed === 5 ? 'Máximo' : 'Pendiente') : num(cost);
      if (next === 5) v.icon.setAttribute('hidden',''); else v.icon.removeAttribute('hidden');
      v.currencyText.hidden = next === 5;
      v.buy.disabled = !statAvailable(id,base) || next >= 5 || plan.neons < cost;
      v.buy.setAttribute('aria-label', next === 5 ? statName(id) + (confirmed === 5 ? ' al nivel máximo' : ', nivel máximo pendiente') : 'Mejorar ' + statName(id) + ' por ' + num(cost) + ' neones');
      v.steps.forEach((step,i) => { step.className=i<(ext?.rank??confirmed)?'filled':i<next?'pending':''; });
    }
    const count = statQueue.filter(q => q.owner === owner).length;
    if (statPending) statPending.textContent = count ? 'Guardando ' + count + (count === 1 ? ' mejora…' : ' mejoras…') : '';
    statDisplay?.replaceChildren(...pilotTelemetry(base).children);
  }
  function finishStatUI() {
    statRenderTimer = 0;
    if (panel !== 'upgrades' || statRunning || busy) return;
    const focused = [...statViews].find(([,v])=>v.buy === document.activeElement)?.[0];
    render();
    if (focused && !statViews.get(focused)?.buy.disabled) statViews.get(focused)?.buy.focus();
  }
  function scheduleStatUI() {
    if (typeof setTimeout !== 'function') { finishStatUI(); return; }
    if (statRenderTimer) clearTimeout(statRenderTimer);
    statRenderTimer = setTimeout(finishStatUI, 155);
  }
  async function flushStats() {
    if (statRunning || !statQueue.length) return;
    statRunning = true; busy = true; ++revision;
    const owner = statQueue[0].owner;
    try {
      while (statQueue.length && resumeOwner() === owner) {
        const q = statQueue[0], stat = q.id, pilot=q.pilot, current = account && pilotProfile(account,pilot);
        if (q.owner !== owner || !current || !statAvailable(stat,current) || current[stat] >= 5 || current.neons < statCost(current[stat])) {
          statQueue.shift().settle(false); paintStatViews(); continue;
        }
        const api = cloud();
        if(pilot!=='explorer') {
          await applyReceipt(()=>api.configurePilot(pilot,TRAINING_STATS.includes(stat)?'buyTraining':'buy',stat,null));
        } else {
          let receipt = await (TRAINING_STATS.includes(stat) ? api.buyTraining(stat) : api.buy(stat));
          if (resumeOwner() !== owner) break;
          // An older client shim may not return a receipt. Do not retry the purchase.
          if (!receipt || !Number.isInteger(receipt[stat]) || !Number.isFinite(receipt.neons)) receipt = await api.profile();
          if (resumeOwner() !== owner) break;
          if (!receipt || !Number.isInteger(receipt[stat]) || !Number.isFinite(receipt.neons)) throw Error('No se pudo confirmar la mejora.');
          const prior = account;
          account = cleanProfile({ ...prior, ...receipt });
          account.hasExtendedStats = prior.hasExtendedStats || EXTENDED_STATS.every(id=>typeof receipt[id] === 'number');
          account.hasTraining = prior.hasTraining || typeof receipt.starterSlots === 'number';
        }
        statQueue.shift().settle(true); ++revision; drawHeader(); paintStatViews();
      }
    } catch (e) {
      // The server may have applied the last write before disconnect. Never replay it.
      if (resumeOwner() === owner) {
        const api = cloud();
        try { const latest = await api.profile(); if (latest && resumeOwner() === owner) account = cleanProfile(latest); } catch { }
        if (resumeOwner() === owner) { drawHeader(); if (panel === 'upgrades') message(e?.message || 'No se pudo confirmar la mejora.'); }
      }
    } finally {
      statQueue.splice(0).forEach(q => q.settle(false)); statRunning = false; busy = false; paintStatViews(); scheduleStatUI();
    }
  }
  function queueStat(id) {
    return () => {
      if (!Object.hasOwn(STATS,id) || (busy && !statRunning)) return;
      const owner = resumeOwner(), pilot=pilotClass();
      if (statRunning && statQueue[0]?.owner !== owner) return;
      if (!isCloud()) {
        const before = cleanProfile(read(LOCAL_KEY)?.profile ?? local);
        const scope = pilot==='explorer' ? before : before.pilotConfigs[pilot];
        if(!scope) return;
        const price = statCost(scope[id]);
        if (scope[id] >= 5 || before.neons < price) return;
        scope[id]++;before.neons-=price;
        try { commitPilotGuest(before); }
        catch(e) { message(e.message); return; }
        message(''); drawHeader(); paintStatViews(); scheduleStatUI();
        return;
      }
      const base = pilotProfile(profile(),pilot), next = projectStats(base,owner,pilot);
      if (!statAvailable(id,base) || next[id] >= 5 || next.neons < statCost(next[id])) return;
      message('');
      const settled = new Promise(settle => statQueue.push({id,owner,pilot,settle}));
      paintStatViews(); void flushStats();
      return settled;
    };
  }
  function doAction(fn) {
    return async () => {
      if (busy) return; busy = true; message('');
      try { const msg = await fn(); drawHeader(); if (panel) render(); message(msg || '') }
      catch (e) { if (panel) { render(); message(e?.message || 'No se pudo completar la operación.') } }
      finally { busy = false }
    }
  }
  function mutate(type, item) {
    return doAction(async () => {
      if (isCloud()) {
        if (type === 'buy' && EXTENDED_STATS.includes(item) && !account?.hasExtendedStats) throw Error('La mejora todavía no está disponible en este servidor.');
        const api = cloud();
        if (type === 'buy' && TRAINING_STATS.includes(item)) {
          if (!account?.hasTraining) throw Error('Esta mejora todavía no está disponible en este servidor.');
          await api.buyTraining(item);
        } else await api[type](item);
        account = cleanProfile(await api.profile());
      } else {
        if (type === 'buy') {
          if (Object.hasOwn(SKINS, item)) {
            const skin = SKINS[item]; if (skin.price === null || local.skins.includes(item)) throw Error('Aspecto no disponible para comprar.');
            if (local.neons < skin.price) throw Error('No tienes suficientes neones.');
            local.neons -= skin.price; local.skins.push(item);
          } else if (Object.hasOwn(STATS, item)) {
            const price = (local[item] + 1) * 60; if (local[item] >= 5) throw Error('Mejora al máximo.');
            if (local.neons < price) throw Error('No tienes suficientes neones.');
            local.neons -= price; local[item]++;
          } else throw Error('Artículo desconocido.');
        } else if (type === 'equip') {
          if (!local.skins.includes(item)) throw Error('Primero desbloquea este aspecto.');
          local.skin = item; local.suit = window.NeonSuits.fullSet(item);
        } else if (type === 'claim') {
          const latest = read(LOCAL_KEY)?.profile;
          if (latest) local = cleanProfile(latest);
          const gained = Missions.claim(local.missionLedger, item);
          if (!gained) throw Error('Este contrato ya se cobró, caducó o no se ha completado.');
          local.neons += gained; localSave();
          return 'Recompensa recibida: +' + num(gained) + ' neones.';
        }
        localSave()
      }
      if (type === 'equip') suitPreview = null;
      return { buy: 'Compra completada. Puedes equipar el conjunto desde la Taquilla.', equip: 'Aspecto equipado.', claim: 'Recompensa recibida.' }[type]
    })
  }
  function skinItem(id, skin, action) {
    const chip = elem('i', 'actor-chip');
    chip.dataset.skin = id; chip.setAttribute('aria-hidden', 'true');
    const copy = put(elem('div'), put(elem('b'), chip, document.createTextNode(skin.name)), elem('p', '', skin.text));
    if (skin.festive) copy.append(elem('span','seasonal-tag','ESPECIAL DE NAVIDAD'));
    if (skin.trophy) copy.append(elem('span','seasonal-tag','TROFEO · TON 618'));
    return put(elem('article', skin.festive ? 'shop-item seasonal-suit' : 'shop-item'), copy, action);
  }
  let shopPage = 'suits', shopSlot = 'helmet', lastPlayedReceipt = null;
  function recruitWheel(pool, { winner, spin, index, sharedPortraits } = {}) {
    if(!pool.length) return null;
    const compact=Number.isInteger(index), stop=5, start=compact?17+(index%4):22;
    const winnerIndex=Math.max(0,pool.indexOf(winner));
    const wheel=elem('div','recruit-reel'+(spin?' is-spinning':''));
    const track=elem('div','recruit-track'), label=compact?'Tirada '+(index+1)+'. ':'';
    wheel.setAttribute('role','img');
    wheel.setAttribute('aria-label',label+(winner?'Ruleta detenida en '+Pilots.get(winner).name:
      'Cinta de reclutamiento con '+pool.length+' pilotos: '+pool.map(id=>Pilots.get(id).name).join(', ')+'. Marca de selección en el centro.'));
    if(compact) {
      wheel.dataset.draw=String(index+1);
      wheel.style?.setProperty('--reel-delay',Math.min(index*26,180)+'ms');
    }
    track.setAttribute('aria-hidden','true');
    track.style?.setProperty('--reel-from',String(start));
    track.style?.setProperty('--reel-stop',String(stop));
    for(let i=0;i<start+6;i++) {
      const id=pool[(winnerIndex + i - stop + pool.length*6)%pool.length], pilot=Pilots.get(id);
      // The repeated portraits animate the arrival; they never change the purchased result.
      const selected=i===stop && id===winner, portrait=recruitPortrait(id,sharedPortraits);
      const tile=put(elem('div','recruit-reel-tile'+(selected?' is-selected':'')),portrait,elem('b','',pilot.name));
      tile.dataset.pilot=id; tile.style?.setProperty('--class-tone',pilot.tone);
      track.append(tile);
    }
    const marker=elem('i','recruit-reel-marker'); marker.setAttribute('aria-hidden','true');
    return put(wheel,track,marker);
  }
  function recruitPortrait(id, shared) {
    // Reuse five rendered portraits across every conveyor in a batch rather than rasterizing 250 canvases.
    if(!shared || !shared.has(id)) {
      const c=elem('canvas','recruit-reel-pilot');
      c.width=c.height=68;
      paintAvatar(c,Cosmetics.fullSet('default'),id==='explorer'?57:63,id,pilotLook(id));
      if(!shared || typeof c.toDataURL!=='function') return c;
      shared.set(id,c.toDataURL());
    }
    const img=elem('img','recruit-reel-pilot'); img.src=shared.get(id); img.alt=''; img.width=img.height=68;
    img.setAttribute('draggable','false'); return img;
  }
  function recruitResult(row,index,sharedPortraits) {
    const pilot=Pilots.get(row.pilot), title=elem('b','',pilot.name);
    const status=elem('small','',row.duplicate?'Repetido · +'+num(row.refund)+' neones':'Nuevo');
    const card=put(elem('li',row.duplicate?'is-duplicate':'is-new'),elem('span','recruit-result-index',String(index+1).padStart(2,'0')),
      recruitPortrait(row.pilot,sharedPortraits),put(elem('div','recruit-result-copy'),title,status));
    card.dataset.pilot=row.pilot;
    card.style?.setProperty('--class-tone',pilot.tone);
    return card;
  }
  function renderShop() {
    const p = profile();
    const shopNav = put(elem('div','pilot-tabs shop-tabs'), ...[
      ['suits','Conjuntos'],['colours','Colores'],['shape','Formas'],['pattern','Estampados'],['recruit','Reclutamiento']
    ].map(([page,label])=>pilotTab(label,shopPage===page,()=>{shopPage=page;render(true)})));
    if(shopPage==='recruit'&&Pilots) {
      const ids=Pilots.recruitableIds || Object.keys(Pilots.catalog).filter(id=>!Pilots.catalog[id]?.campaignOnly);
      const owned=ownedPilots().filter(id=>ids.includes(id)), available=ids.filter(id=>!owned.includes(id));
      const {price,refund,chance,batches}=Pilots.recruitment;
      const card=put(elem('section','recruit-card'),elem('p','pilot-overline','NUEVOS TRIPULANTES'),elem('h3','','RECLUTAMIENTO'));
      const receipt=recruitReceipt?.owner===resumeOwner() && owned.includes(recruitReceipt.winner)?recruitReceipt:null;
      const spin=!!receipt && receipt!==lastPlayedReceipt, batch=!!receipt && receipt.draws.length>1;
      const sharedPortraits=batch?new Map():undefined;
      const actions=elem('div','recruit-actions'); actions.setAttribute('role','group'); actions.setAttribute('aria-label','Cantidad de tiradas');
      for(const count of batches) {
        const cost=price*count, label='×'+count+' · '+num(cost);
        const roll=button(label,()=>pilotRoll(count),'tile-btn recruit-pay',p.neons<cost||!canRecruit());
        roll.append(currencyIcon());
        roll.setAttribute('aria-label','Tirar '+count+(count===1?' vez':' veces')+' por '+num(cost)+' neones');
        if(p.neons<cost) roll.title='Te faltan '+num(cost-p.neons)+' neones';
        actions.append(roll);
      }
      if(batch) {
        card.append(actions);
        const lanes=elem('ol','recruit-lanes');lanes.setAttribute('aria-label',receipt.draws.length+' ruletas del lote');
        receipt.draws.forEach((row,index)=>{
          const lane=put(elem('li','recruit-lane'),elem('span','recruit-lane-title','TIRADA '+String(index+1).padStart(2,'0')),
            recruitWheel(ids,{winner:row.pilot,spin,index,sharedPortraits}));
          lanes.append(lane);
        });
        card.append(lanes);
      } else {
        card.append(recruitWheel(ids,{winner:receipt?.winner,spin}),actions);
      }
      if(receipt) {
        const last=receipt.draws.at(-1), results=elem('ol','recruit-results'+(batch?' is-cards':''));results.setAttribute('aria-label','Resultado de cada tirada');
        receipt.draws.forEach((row,index)=>results.append(recruitResult(row,index,sharedPortraits)));
        const summary=elem('p','recruit-summary','Pagado: '+num(receipt.spent)+' · Devuelto: '+num(receipt.refunded)+' · Coste final: '+num(receipt.spent-receipt.refunded)+' neones.');
        if(batch) {
          const report=put(elem('section','recruit-report'+(spin?' is-reel-result':'')),elem('h4','','RESULTADOS DEL LOTE'),results,summary);
          report.setAttribute('role','status'); card.append(report);
        } else {
          const revealed=pilotFigure(receipt.winner,'recruit-reveal'+(spin?' is-reel-result':''),last.duplicate?'RESULTADO · REPETIDO':'RESULTADO · NUEVO');
          revealed.setAttribute('role','status');card.append(revealed,results,summary);
        }
        card.append(button('Ver piloto',()=>{rosterFocus=receipt.winner;open('pilots')}));
      }
      if(spin) lastPlayedReceipt=receipt;
      const percent=v=>new Intl.NumberFormat('es-ES',{style:'percent',maximumFractionDigits:2}).format(v);
      const newChance=available.length?chance:0;
      const message=available.length ? percent(newChance)+' nuevo · '+percent(1-newChance)+' repetido por tirada. Los repetidos devuelven '+num(refund)+' neones.'
        : 'Colección completa: todas las tiradas dan un piloto repetido y devuelven '+num(refund)+' neones.';
      card.append(elem('p','recruit-probabilities',message));
      const odds=elem('ul','recruit-odds');odds.setAttribute('aria-label','Probabilidades de la próxima tirada');
      for(const id of ids) {
        const isOwned=owned.includes(id);
        const probability=isOwned?(1-newChance)/owned.length:newChance/available.length;
        odds.append(put(elem('li'),elem('span','',Pilots.get(id).name+(isOwned?' · En colección':' · Sin reclutar')),elem('b','',percent(probability))));
      }
      card.append(odds,elem('small','recruit-note','Solo neones ganados jugando; no hay compras con dinero real. En un lote, las probabilidades se recalculan si consigues un piloto. Cada cinta muestra una tirada.'));
      if(!canRecruit())card.append(elem('small','recruit-note','El reclutamiento no está listo en esta cuenta o servidor.'));
      else if(p.neons<price)card.append(elem('small','recruit-note','Te faltan '+num(price-p.neons)+' neones para la primera tirada.'));
      return [shopNav,card];
    }
    return [shopNav, ...renderCosmeticShop(p)];
  }
  function visitCosmeticShop(slot) {
    shopPage=slot==='set'?'suits':paletteSlots.has(slot)?'colours':slot;
    if(paletteSlots.has(slot)) shopSlot=slot;
    open('shop');
  }
  function visitCosmeticPreview(slot,id) {
    const pilot=slot==='set'&&Cosmetics.isFullOutfit(id)?pilotClass():'explorer';
    open('locker');
    rosterFocus=pilot; showLockerEditor(pilot);
    if(pilot!=='explorer') { specialistPreview={outfit:id}; render(true); $('hangarBody').querySelector?.('.locker-back')?.focus?.({preventScroll:true}); return; }
    suitSlot=slot;
    const p=profile(), base=Cosmetics.isFullOutfit(p.suit.helmet)?Cosmetics.fullSet('default'):p.suit;
    const next=slot==='set'?Cosmetics.fullSet(id):{...base,[slot]:id};
    suitPreview=sameSuit(p.suit,next)?null:next;
    render(true);
    $('hangarBody').querySelector?.('.locker-back')?.focus?.({preventScroll:true});
  }
  function storeProduct(slot,id,item,{owned,cost,disabled,trophy=false}) {
    const set=slot==='set', isColour=paletteSlots.has(slot), isHero=Object.hasOwn(Cosmetics.heroOutfits,id);
    const art=elem('div','cosmetic-product-visual'+(isColour?' is-colour':''));
    if(isColour) art.append(wardrobeSwatch(item,id,slot));
    else {
      const canvas=elem('canvas','cosmetic-product-preview'); canvas.width=canvas.height=144;
      canvas.setAttribute('aria-hidden','true');
      paintAvatar(canvas,set?Cosmetics.fullSet(id):{...Cosmetics.fullSet('default'),[slot]:id},122);
      art.append(canvas);
    }
    const label=isHero ? (item.form?'CONJUNTO + FORMA':'CONJUNTO') :
      trophy?'TROFEO · TON 618':item.festive?'ESPECIAL DE NAVIDAD':set?'CONJUNTO':Cosmetics.slots[slot].toLocaleUpperCase('es-ES');
    art.append(elem('span','cosmetic-product-tag',label));
    const copy=put(elem('div','cosmetic-product-copy'),elem('h3','',item.name));
    if(item.text) copy.append(elem('p','',item.text));
    const action=owned?elem('span','cosmetic-owned','En tu taquilla'):trophy?elem('span','cosmetic-owned','Solo por desafío'):
      pricedButton(cost,'No disponible',set?mutate('buy',id):suitMutation('buy',slot,id),disabled);
    if(!owned&&!trophy) {
      action.setAttribute('aria-label','Comprar '+item.name+' por '+num(cost)+' neones');
      if(disabled) action.title=profile().neons<cost?'Te faltan '+num(cost-profile().neons)+' neones.':'Requiere actualizar el servidor.';
    }
    const preview=button('Ver y probar',()=>visitCosmeticPreview(slot,id),'tile-btn');
    preview.setAttribute('aria-label','Ver y probar '+item.name);
    const row=put(elem('article','cosmetic-product'),art,copy,put(elem('div','cosmetic-product-actions'),action,preview));
    row.dataset.shopCategory=slot;row.dataset.shopItem=id;
    return row;
  }
  function renderCosmeticShop(p) {
    const sets=shopPage==='suits', colours=shopPage==='colours';
    const slot=sets?'set':colours?shopSlot:shopPage;
    const choices=sets?['fantastic-four','thor','iron-man','holiday','ton-darkness','ember','ion','void']:Object.keys(Cosmetics.catalogFor(slot));
    const tabs=colours?put(elem('div','suit-tabs shop-piece-tabs'),...Array.from(paletteSlots,key=>
      pilotTab(Cosmetics.slots[key],shopSlot===key,()=>{shopSlot=key;render(true)}))):null;
    const heading=sets?'Conjuntos de piloto':colours?'Colores del Explorador':Cosmetics.slots[slot]+' del Explorador';
    const description=sets?'Compra con neones ganados jugando y equipa tus conjuntos en la Taquilla. Los conjuntos especiales se desbloquean una vez para toda la flota.':
      'Compra las piezas del Explorador aquí. Los especialistas incluyen sus propios diseños al reclutarlos.';
    const box=put(elem('section','cosmetic-shop'),put(elem('header','cosmetic-shop-heading'),elem('h3','',heading),elem('p','',description)));
    if(tabs) box.append(tabs);
    const cards=elem('div','cosmetic-shop-grid'+(colours?' is-palettes':''));
    for(const id of choices) {
      const item=sets?SKINS[id]:Cosmetics.catalogFor(slot)[id], cost=sets?item.price:Cosmetics.price(slot,id);
      const owned=sets?p.skins.includes(id):Cosmetics.owns(p,slot,id);
      const minVersion=sets?(id==='void'?2:id==='holiday'?3:0):(slot==='shape'||['aurora','eclipse','chevron','nebula','hazard','void'].includes(id)?2:0);
      const disabled=needsNewSuitServer(item)||isCloud()&&(!sets&&!p.hasSuit||p.suitVersion<minVersion)||p.neons<cost;
      cards.append(storeProduct(slot,id,item,{owned,cost,disabled,trophy:!!item.trophy}));
    }
    box.append(cards);return [box];
  }
  let suitSlot = 'set', suitPreview = null, specialistPreview = null;
  const Cosmetics = window.NeonSuits;
  function paintAvatar(c, suit, size, pilotClass='explorer',pilotLook) {
    const ctx = c?.getContext?.('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const portraitSize = suit.helmet === 'holiday' || pilotLook?.outfit === 'holiday' ? Math.min(size, Math.floor(c.height * .84)) : size;
    window.NeonSpriteArt?.drawPilot(ctx, c.width / 2, c.height / 2, suit, 0, { size: portraitSize, pilotClass, pilotLook });
  }
  function sameSuit(a, b) { return Object.keys(Cosmetics.slots).every(k => a[k] === b[k]); }
  function previewSuit(p, next) {
    suitPreview = sameSuit(p.suit, next) ? null : next;
    render();
  }
  function suitMutation(action, slot, id) {
    return doAction(async () => {
      const current = profile(), price = Cosmetics.price(slot, id), owns = Cosmetics.owns(current, slot, id);
      if (action === 'equip' ? !owns : owns || price === null || price <= 0) throw Error('Esta pieza no está disponible.');
      if (action === 'buy' && current.neons < price) throw Error('No tienes suficientes neones.');
      if (isCloud()) {
        if (!account?.hasSuit) throw Error('La personalización requiere la nueva versión del servidor.');
        const api = cloud();
        await api[action === 'buy' ? 'buySuit' : 'equipSuit'](slot, id);
        account = cleanProfile(await api.profile());
      } else {
        if (action === 'buy') { local.neons -= price; local.suitParts.push(Cosmetics.token(slot, id)); }
        else local.suit = { ...local.suit, [slot]: id };
        localSave();
      }
      if (action === 'equip') {
        if (suitPreview) { suitPreview = { ...suitPreview, [slot]: id }; if (sameSuit(suitPreview, profile().suit)) suitPreview = null; }
        return 'Pieza equipada.';
      }
      return 'Pieza comprada. Puedes equiparla desde la Taquilla.';
    });
  }
  function suitLegend(p) {
    if (Cosmetics.isFullOutfit(p.suit.helmet) && sameSuit(p.suit,Cosmetics.fullSet(p.suit.helmet))) return SKINS[p.suit.helmet].name;
    const title = (slot,id) => (Cosmetics.catalogFor(slot)[id] || Cosmetics.colours[id])?.name || 'Original';
    const names = ['helmet','body','boots','visor'].map(slot => title(slot,p.suit[slot]));
    const palette = new Set(names).size === 1 ? names[0] : 'Colores combinados';
    return palette + ' · ' + title('shape',p.suit.shape) + ' · ' + title('pattern',p.suit.pattern);
  }
  function lockerPreview(p) {
    const suit = suitPreview || p.suit, c = elem('canvas','suit-canvas');
    c.width = c.height = 256;
    c.setAttribute('role','img'); c.setAttribute('aria-label',suitPreview ? 'Piloto con el traje de prueba' : 'Piloto con el traje equipado');
    const caption = put(elem('figcaption'),
      elem('b', suitPreview ? 'suit-try' : '', suitPreview ? 'VISTA PREVIA · SIN EQUIPAR' : 'TRAJE EQUIPADO'),
      elem('small','',suitLegend({ suit })));
    caption.setAttribute('aria-live', 'polite');
    if (suitPreview) caption.append(button('Volver al equipado', () => { suitPreview = null; render(); }));
    paintAvatar(c, suit, 226, 'explorer');
    return put(elem('figure','locker-preview'),c,caption);
  }
  function pilotTelemetry(p) {
    const id=pilotClass(), base = Cosmetics.startingStats(p), spec = Pilots?.stats(base,id,p) || base;
    const metric = (label,value) => put(elem('div'),elem('dt','',label),elem('dd','',value));
    const decimal = value => new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(value);
    return put(elem('dl','pilot-stats'),
      metric('Daño',decimal((p.primaryWeapon === 'standard' ? (Pilots?.kits[id]?.damage ?? Cosmetics.shotBase) : Ships.firePlan(p.primaryWeapon).damage) * spec.dmg) + ' HP/proyectil'),
      metric('Vida máxima',num(spec.max) + ' HP'),
      metric('Velocidad',decimal(spec.speed) + ' u/s'),
      metric('Regeneración',decimal(spec.regen) + ' HP/s'),
      metric('Armadura',decimal(spec.armor * 100) + ' %'),
      metric('Recarga',decimal(spec.cooldownMod * 100) + ' % del tiempo base'),
      metric('Aprendizaje',decimal(spec.xpGain * 100) + ' % de EXP base'),
      metric('Imán',num(spec.mag) + ' u de alcance'));
  }
  function pilotSummary(p) {
    const c = elem('canvas', 'suit-canvas'); c.width = c.height = 96;
    c.setAttribute('role','img'); c.setAttribute('aria-label','Piloto con el traje equipado');
    const list = statDisplay = pilotTelemetry(p);
    paintAvatar(c, equippedPilotSuit(p), 90, pilotClass(), pilotLook());
    return put(elem('section','pilot-summary'),elem('h3','','PILOTO EQUIPADO'),c,elem('h4','','ESTADÍSTICAS DE INICIO'),list)
  }
  const SPECIALIST_SLOTS = [['helmet','Casco'],['body','Peto'],['boots','Botas'],['visor','Visor'],['pattern','Estampado'],['shape','Forma']];
  function suitWorkbench(categories) {
    const card=put(elem('section','suit-editor'),elem('h3','','PERSONALIZAR TRAJE'));
    const tabs=elem('div','suit-tabs');
    tabs.setAttribute('role','group'); tabs.setAttribute('aria-label','Categorías del traje');
    for(const [id,label] of categories) {
      const tab=button(label,()=>{
        suitSlot=id;render(true);
        $('hangarBody').querySelector?.('[data-suit-tab="'+id+'"]')?.focus?.({preventScroll:true});
      });
      tab.dataset.suitTab=id;tab.setAttribute('aria-pressed',String(suitSlot===id));tabs.append(tab);
    }
    const items=elem('div','suit-options');
    items.tabIndex=0;items.setAttribute('role','region');items.setAttribute('aria-label','Opciones de traje');
    return [put(card,tabs,items),items];
  }
  const portraitSlots = new Set(['shape','pattern']);
  const paletteSlots = new Set(['helmet','body','boots','visor']);
  function wardrobeSwatch(item,id,slot) {
    const swatch=elem('span','suit-chip');swatch.dataset.colour=id;swatch.setAttribute('aria-hidden','true');
    const color=item.hex || item[slot] || item.color;
    if(typeof color==='string' && /^#[0-9a-f]{3,8}$/i.test(color)) swatch.style?.setProperty('--wardrobe-swatch',color);
    return swatch;
  }
  function suitOptionThumbnail(suit,pilot='explorer',look) {
    const thumb=elem('canvas','suit-option-thumb'); thumb.width=thumb.height=72;
    thumb.setAttribute('aria-hidden','true');
    paintAvatar(thumb,suit,62,pilot,look);
    return thumb;
  }
  function suitOptionRow(slot,key,label,actions,thumbnail) {
    const row=put(elem('article','shop-item'+(thumbnail?' suit-option-art':'')),label,actions);
    row.dataset.cosmeticSlot=slot;row.dataset.cosmeticId=key;
    if(thumbnail) row.dataset.cosmeticArt='true';
    return row;
  }
  function needsNewSuitServer(option) {
    return isCloud() && (option.suitVersion || 0) > profile().suitVersion;
  }
  function portraitChoicesCaption(items,slot,options) {
    const count=Object.keys(options).length;
    items.append(elem('p','module-caption',count+' '+(slot==='shape'?'formas':'estampados')+' · Desplázate para verlos todos.'));
    if(Object.values(options).some(needsNewSuitServer)) items.append(elem('p','module-caption','Puedes probar los diseños nuevos. Para guardarlos o comprarlos hace falta actualizar el servidor.'));
  }
  function lockerEditor(p) {
    const [card,items]=suitWorkbench([['set','Conjuntos'],...Object.entries(Cosmetics.slots)]);
    if (suitSlot === 'set') {
      items.append(elem('p','module-caption','Combina colores, estampados y formas en la vista previa sin gastar neones.'));
      for (const [id, skin] of Object.entries(SKINS)) {
        const own = p.skins.includes(id), next = Cosmetics.fullSet(id), equipped = sameSuit(p.suit,next);
        const equip = own ? button(equipped ? 'Equipado' : 'Equipar', mutate('equip',id),'tile-btn',equipped || needsNewSuitServer(skin))
          : skin.trophy ? button('Sin desbloquear',()=>{},'tile-btn',true) : button('Ir a la Tienda',()=>visitCosmeticShop('set'),'tile-btn');
        items.append(skinItem(id,skin,put(elem('div','suit-actions'),button('Probar', () => previewSuit(p,next),'tile-btn',equipped),equip)));
      }
    } else {
      const slot = suitSlot, catalog = Cosmetics.catalogFor(slot), hasPortrait=portraitSlots.has(slot);
      if(hasPortrait) portraitChoicesCaption(items,slot,catalog);
      if(paletteSlots.has(slot))items.dataset.suitCategory='palette';
      if (isCloud() && p.suitVersion < 2) items.append(elem('p','module-caption',p.hasSuit ? 'Puedes probar las novedades. Sus compras aún no están disponibles en este servidor.' : 'Puedes probar los diseños. Este servidor aún no permite guardar piezas sueltas.'));
      const fullOutfit=Cosmetics.isFullOutfit(p.suit.helmet);
      if(fullOutfit) items.append(elem('p','module-caption','Para equipar piezas sueltas, primero cambia a otro traje en Conjuntos. Puedes probarlas aquí.'));
      for (const [id, item] of Object.entries(catalog)) {
        const own = Cosmetics.owns(p,slot,id), equipped = p.suit[slot] === id;
        const base=suitPreview||p.suit;
        const next = { ...(Cosmetics.isFullOutfit(base.helmet)?Cosmetics.fullSet('default'):base), [slot]: id };
        const chip = wardrobeSwatch(item,id,slot);
        const title = put(elem('b'),chip,document.createTextNode(item.name));
        const description=item.text ? put(elem('div'),title,elem('p','',item.text)) : title;
        const thumbnail=hasPortrait?suitOptionThumbnail(next):null;
        const finishedTitle=thumbnail?put(elem('div','suit-art-caption'),thumbnail,description):description;
        const needsNewCatalog = slot === 'shape' || ['aurora','eclipse','chevron','nebula','hazard'].includes(id) || (!own && id === 'void');
        const disabled = needsNewSuitServer(item) || isCloud() && (!p.hasSuit || (needsNewCatalog && p.suitVersion < 2) || (id === 'holiday' && p.suitVersion < 3));
        const action = own ? button(equipped ? 'Equipado' : 'Equipar', suitMutation('equip',slot,id),'tile-btn',equipped || disabled || fullOutfit)
          : button('Ir a la Tienda',()=>visitCosmeticShop(slot),'tile-btn');
        const selected=sameSuit(next,suitPreview || p.suit);
        const tryOn=button('Probar',()=>{
          if(selected)return;
          previewSuit(p,next);
          $('hangarBody').querySelector?.('[data-try-suit="'+id+'"]')?.focus?.({preventScroll:true});
        },'tile-btn',selected&&!hasPortrait);
        if(hasPortrait) {
          tryOn.dataset.trySuit=id;
          tryOn.setAttribute('aria-label','Probar '+Cosmetics.slots[slot]+': '+item.name);
          tryOn.setAttribute('aria-pressed',String(selected));
        }
        items.append(suitOptionRow(slot,id,finishedTitle,put(elem('div','suit-actions'),tryOn,action),thumbnail));
      }
    }
    return card
  }
  function pilotTab(label,selected,action) {
    const tab=button(label,action,'tile-btn pilot-tab');
    tab.setAttribute('aria-pressed',String(selected)); return tab;
  }
  function pilotFigure(id,cls,kicker,expanded=false) {
    const p=Pilots.get(id), look=pilotLook(id), c=elem('canvas','pilot-class-avatar');
    c.width=c.height=expanded?256:76;c.setAttribute('aria-hidden','true');
    paintAvatar(c,id==='explorer'?profile().suit:Pilots.appearance(Cosmetics.fullSet('default'),id),expanded?230:65,id,look);
    const copy=put(elem('div','pilot-class-copy'),elem('p','pilot-overline',kicker),elem('b','',p.name),
      elem('span','pilot-class-role',p.role),elem('p','',p.info));
    const kit=Pilots.kits?.[id], config=profile().pilotConfigs?.[id];
    if(kit) {
      const weapon=config?.primaryWeapon && config.primaryWeapon!=='standard' ? Ships.firePlan(config.primaryWeapon).name : kit.name;
      copy.append(elem('small','pilot-kit','Arma: '+weapon+' · Técnica: '+p.skillName),elem('small','','Suministro: '+kit.pickup));
    }
    const card=put(elem('article',cls),c,copy);card.style?.setProperty('--class-tone',p.tone);return card;
  }
  let rosterSeat = 0, rosterFocus = null, lockerEditing = null;
  function showLockerEditor(id) {
    if (!ownedPilots().includes(id)) return;
    lockerEditing = id;
    suitSlot='set';
    suitPreview = specialistPreview = null;
    render(true);
    $('hangarBody').querySelector?.('.locker-back')?.focus?.({preventScroll:true});
  }
  function closeLockerEditor() {
    lockerEditing=null; suitPreview=specialistPreview=null; render(true); focusRosterCard(rosterFocus);
  }
  function focusRosterCard(id) {
    if(id) $('hangarBody').querySelector?.('[data-roster-pilot="'+id+'"]')?.focus?.({preventScroll:true});
  }
  function renderLocker() {
    const id=lockerEditing;
    if (!id || !ownedPilots().includes(id)) { lockerEditing=null; return renderPilots(); }
    const back=button('← Volver a la colección',closeLockerEditor,'tile-btn locker-back');
    const header=put(elem('div','pilot-roster-link locker-editor-header'),back,elem('span','','PERSONALIZAR · '+Pilots.get(id).name));
    const p=profile();
    if(id!=='explorer' && suitSlot!=='set' && !SPECIALIST_SLOTS.some(([key])=>key===suitSlot)) suitSlot='set';
    return [header,put(elem('div','locker-layout'),id==='explorer'?lockerPreview(p):specialistPortrait(id),id==='explorer'?lockerEditor(p):renderSpecialistEditor(id))];
  }
  function specialistPortrait(id) {
    const look={...pilotLook(id),...specialistPreview};
    const c=elem('canvas','suit-canvas'); c.width=c.height=256;
    c.setAttribute('role','img');c.setAttribute('aria-label',specialistPreview?'Piloto con el traje de prueba':'Piloto con el traje equipado');
    const variant=Cosmetics.pilotLooks[id], colors=new Set(['helmet','body','boots','visor'].map(field=>variant.colors[look[field]]?.name));
    const label=look.outfit && look.outfit!=='none' ? (Cosmetics.specialistOutfits?.[look.outfit]?.name || SKINS[look.outfit]?.name) :
      [colors.size===1?[...colors][0]:'Colores combinados',variant.shapes[look.shape]?.name,variant.patterns[look.pattern]?.name].filter(Boolean).join(' · ');
    const caption=put(elem('figcaption'),elem('b',specialistPreview?'suit-try':'',specialistPreview?'VISTA PREVIA · SIN EQUIPAR':'TRAJE EQUIPADO'),elem('small','',label));
    caption.setAttribute('aria-live','polite');
    if(specialistPreview)caption.append(button('Volver al equipado',()=>{specialistPreview=null;render()}));
    paintAvatar(c,Pilots.appearance(Cosmetics.fullSet('default'),id),226,id,look);
    return put(elem('figure','locker-preview'),c,caption);
  }
  function renderSpecialistOutfits(items,id,look) {
    const p=profile(), catalog=Cosmetics.specialistOutfits || {none:{name:'Diseño propio'}};
    items.append(elem('p','module-caption','Los conjuntos desbloqueados sirven para todos los pilotos. Equiparlos no borra tus colores, forma ni estampado.'));
    if(Object.values(catalog).some(needsNewSuitServer)) items.append(elem('p','module-caption','Puedes probar los conjuntos. Para guardarlos en este piloto hace falta actualizar el servidor.'));
    for(const [key,item] of Object.entries(catalog)){
      const name=item.name || SKINS[key]?.name || 'Diseño propio', owned=key==='none' || p.skins.includes(key);
      const equipped=(look.outfit || 'none')===key, shown=(specialistPreview?.outfit || look.outfit || 'none')===key;
      const outdated=needsNewSuitServer(item);
      const description=key==='none' ? 'Recupera tu personalización por piezas.' : owned ? 'Desbloqueado para todos tus pilotos.' :
        key==='ton-darkness' ? 'Vence a La Oscuridad en TON 618 para desbloquearlo.' : 'Disponible en la Tienda para toda la flota.';
      const nextLook={...look,...specialistPreview,outfit:key};
      const thumbnail=suitOptionThumbnail(Pilots.appearance(Cosmetics.fullSet('default'),id),id,nextLook);
      const label=put(elem('div','suit-art-caption'),thumbnail,put(elem('div'),elem('b','',name),elem('p','',description)));
      const tryOn=button('Probar',()=>{
        const next={...specialistPreview};
        if(equipped) delete next.outfit; else next.outfit=key;
        specialistPreview=Object.keys(next).length ? next : null;
        render(); $('hangarBody').querySelector?.('[data-try-look="'+key+'"]')?.focus?.({preventScroll:true});
      },'tile-btn');
      tryOn.dataset.tryLook=key;tryOn.setAttribute('aria-label','Probar Conjunto: '+name);
      tryOn.setAttribute('aria-pressed',String(shown));
      let action;
      if(owned) {
        action=button(equipped?'Equipado':'Equipar',()=>setPilotLook(id,'outfit',key),'tile-btn',equipped || outdated);
        action.setAttribute('aria-label',(equipped?'Equipado':'Equipar')+' Conjunto: '+name);
      } else if(key==='ton-darkness') action=button('Sin desbloquear',()=>{},'tile-btn',true);
      else action=button('Ir a la Tienda',()=>visitCosmeticShop('set'),'tile-btn');
      if(outdated) action.title='Actualiza el servidor para guardar este conjunto.';
      items.append(suitOptionRow('outfit',key,label,put(elem('div','suit-actions'),tryOn,action),thumbnail));
    }
  }
  function renderSpecialistEditor(id) {
    const [editor,items]=suitWorkbench([['set','Conjuntos'],...SPECIALIST_SLOTS]), look=pilotLook(id);
    if(suitSlot==='set') { renderSpecialistOutfits(items,id,look); return editor; }
    if(paletteSlots.has(suitSlot))items.dataset.suitCategory='palette';
    const variant=Cosmetics.pilotLooks[id], field=suitSlot, options=variant[field==='pattern'?'patterns':field==='shape'?'shapes':'colors'];
    const label=SPECIALIST_SLOTS.find(([key])=>key===field)[1], hasPortrait=portraitSlots.has(field);
    if(hasPortrait)portraitChoicesCaption(items,field,options);
    items.append(elem('p','module-caption',look.outfit && look.outfit!=='none' ? 'Probar muestra tus piezas debajo del conjunto equipado, sin retirarlo.' : 'Prueba el aspecto en el retrato antes de equiparlo. Los diseños de este piloto no cuestan neones.'));
    for(const [value,item] of Object.entries(options)) {
      const name=item?.name || value, equipped=look[field]===value, previewing=(specialistPreview?.[field] || look[field])===value;
      const title=elem('b','specialist-option-title',name);
      if(paletteSlots.has(field)) title.append(wardrobeSwatch(item,value,field));
      const tryOn=button('Probar',()=>{
        const next={...specialistPreview};
        if(equipped) delete next[field]; else next[field]=value;
        if(look.outfit && look.outfit!=='none')next.outfit='none';
        specialistPreview=Object.keys(next).length ? next : null;
        render(); $('hangarBody').querySelector?.('[data-try-look="'+value+'"]')?.focus?.({preventScroll:true});
      },'tile-btn');
      tryOn.setAttribute('aria-label','Probar '+label+': '+name);
      tryOn.setAttribute('aria-pressed',String(previewing));
      tryOn.dataset.tryLook=value;
      const equip=button(equipped?'Equipado':'Equipar',()=>setPilotLook(id,field,value),'tile-btn',equipped || needsNewSuitServer(item));
      equip.dataset.lookSlot=field;equip.dataset.lookValue=value;
      equip.setAttribute('aria-label',(equipped?'Equipado ':'Equipar ')+label+': '+name);
      equip.setAttribute('aria-pressed',String(equipped));
      const thumbnail=hasPortrait?suitOptionThumbnail(Pilots.appearance(Cosmetics.fullSet('default'),id),id,{...look,...specialistPreview,outfit:'none',[field]:value}):null;
      const labelWithArt=thumbnail?put(elem('div','suit-art-caption'),thumbnail,title):title;
      items.append(suitOptionRow(field,value,labelWithArt,put(elem('div','suit-actions'),tryOn,equip),thumbnail));
    }
    return editor;
  }
  function renderPilots() {
    if (lockerEditing) return renderLocker();
    const selected=pilotClass(rosterSeat), focus=rosterFocus || selected;
    const earned=Object.keys(Pilots.catalog).filter(id=>Pilots.catalog[id]?.campaignOnly && campaign()?.ownsPilot(id));
    const owned=[...ownedPilots(), ...earned], unlocked=owned.includes(focus);
    const pool=Object.entries(Pilots.catalog).filter(([id,p])=>!p.campaignOnly || campaign()?.isUnlocked('andromeda'));
    const isCampaignPilot=id=>Pilots.catalog[id]?.campaignOnly === true;
    const list=elem('div','pilot-roster-list');
    list.setAttribute('role','group');list.setAttribute('aria-label','Colección de pilotos');
    for(const [id,p] of pool) {
      const ownedHere=owned.includes(id), active=isCampaignPilot(id) ? rosterSeat===0 && campaign()?.equippedPilot()===id : id===selected;
      const c=elem('canvas','pilot-class-avatar');c.width=c.height=72;c.setAttribute('aria-hidden','true');
      paintAvatar(c,id==='explorer'?profile().suit:Pilots.appearance(Cosmetics.fullSet('default'),id),60,id,pilotLook(id));
      const state=active?(isCampaignPilot(id)?'EQUIPADO · CAMPAÑA':'EQUIPADO'):ownedHere?'DISPONIBLE':'BLOQUEADO';
      const card=button('',()=>{rosterFocus=id;message('');render();focusRosterCard(id)},
        'tile-btn pilot-collection-card'+(ownedHere?'':' is-locked')+(active?' is-equipped':''));
      card.setAttribute('aria-label','Ver ficha de '+p.name);
      card.setAttribute('aria-pressed',String(rosterFocus===id));
      card.dataset.rosterPilot=id;
      card.style?.setProperty('--class-tone',p.tone);
      card.append(c,elem('b','',p.name),elem('small','',state));list.append(card);
    }
    const details=put(elem('section','pilot-roster-detail'),pilotFigure(focus,'class-appearance-preview',
      !rosterFocus?'PILOTO EQUIPADO':unlocked?'VISTA PREVIA':'VISTA PREVIA · BLOQUEADO'));
    const action=elem('div','pilot-roster-actions');action.setAttribute('role','group');action.setAttribute('aria-label','Acciones de piloto');
    if(!rosterFocus) action.append(elem('span','roster-action-copy','Selecciona un piloto para ver sus opciones.'));
    else {
      if (isCampaignPilot(focus)) {
        const active=campaign()?.equippedPilot()===focus;
        action.append(elem('span','roster-action-copy', unlocked ? 'Solo en la campaña local de Andrómeda.' : 'Derrota a El Prisma Viviente en Andrómeda para desbloquearlo.'));
        if (unlocked && rosterSeat===0) {
          const label=active?'Desequipar de campaña':'Equipar en campaña';
          action.append(button(label,doAction(()=>{
            if(!campaign()?.equipPilot(active ? null : focus)) throw Error('No se pudo guardar la selección de campaña.');
            return active ? 'Volverás a usar tu piloto habitual en Andrómeda.' : 'Refractor equipado para Andrómeda.';
          }),'tile-btn roster-equip'));
        }
      } else {
      action.append(elem('span','roster-action-copy',Pilots.get(focus).name+(unlocked?'':' · Disponible en Reclutamiento')));
      if(unlocked) {
        const equip=button(focus===selected?'Equipado':'Equipar',()=>choosePilot(rosterSeat,focus),'tile-btn roster-equip',focus===selected);
        equip.setAttribute('aria-label',(focus===selected?'Equipado: ':'Equipar ')+Pilots.get(focus).name);
        const edit=button('Personalizar',()=>showLockerEditor(focus),'tile-btn roster-customize');
        action.append(equip,edit);
      } else action.append(button('Ir a reclutamiento',()=>{shopPage='recruit';open('shop')}));
      }
    }
    function seat(id) {
      rosterSeat=id;rosterFocus=null;message('');render(true);
      $('hangarBody').querySelector?.('[data-roster-seat="'+id+'"]')?.focus?.({preventScroll:true});
    }
    const first=pilotTab('Tu piloto',rosterSeat===0,()=>seat(0)), second=pilotTab('Segundo jugador local',rosterSeat===1,()=>seat(1));
    first.dataset.rosterSeat=0;second.dataset.rosterSeat=1;
    const seats=put(elem('div','pilot-roster-seats'),first,second);
    const header=put(elem('div','roster-heading'),put(elem('div'),elem('h3','','COLECCIÓN DE PILOTOS'),
      elem('p','module-caption',owned.length+' de '+pool.length+' pilotos desbloqueados')),seats);
    const content=put(elem('div','pilot-roster-grid'),list,details);
    return [put(elem('div','roster-collection'),header,content,action)];
  }
  function buyStarter(index) {
    if(pilotClass()!=='explorer') return specialtyConfig('buyTraining','starter'+(index+1),null);
    return doAction(async () => {
      const current = profile(), price = Cosmetics.starterPrices[index];
      if (current.starterSlots !== index || current.neons < price) throw Error('No puedes desbloquear esta ranura.');
      if (isCloud()) {
        if (!account?.hasTraining) throw Error('Las habilidades iniciales requieren actualizar el servidor.');
        await cloud().buyTraining('starter'+(index+1));
        account = cleanProfile(await cloud().profile());
      } else {
        local.neons -= price; local.starterSlots++; localSave();
      }
      return 'Ranura inicial desbloqueada. Ya puedes elegir una habilidad.'
    });
  }
  function selectStarter(index, id) {
    if(pilotClass()!=='explorer') return specialtyConfig('starter',index+1,id||null);
    return doAction(async () => {
      const current = profile(), next = id || null;
      if (next && current.skillExclusions.includes(next)) throw Error('Quita primero la exclusión de esa habilidad.');
      if (current.starterSlots <= index ||
        next && (!Cosmetics.starterIds.includes(next) || current.starter[1-index] === next)) {
        throw Error('Elige una habilidad distinta para cada ranura desbloqueada.');
      }
      if (isCloud()) {
        if (!account?.hasTraining) throw Error('Las habilidades iniciales requieren actualizar el servidor.');
        await cloud().selectStarter(index+1,next);
        account = cleanProfile(await cloud().profile());
      } else {
        local.starter = current.starter.map((previous,i) => i===index ? next : previous);
        localSave();
      }
      return next ? 'Habilidad inicial seleccionada.' : 'Ranura inicial vacía.'
    });
  }
  const expandedSkillChoices = new Set();
  function loadoutSkillIcon(id) {
    const art = id && window.NeonAbilityArt?.uri(id);
    const icon = art ? elem('img','skill-loadout-icon') :
      elem('span','skill-loadout-icon skill-loadout-glyph', id ? (window.NeonSkills?.catalog[id]?.icon || '◇') : '∅');
    icon.setAttribute('aria-hidden','true');
    if (art) { icon.src=art; icon.alt=''; icon.width=icon.height=32; icon.decoding='async'; }
    return icon;
  }
  function loadoutChoicePicker(name,key,value,ids,unavailable,blocked,apply,{catalog=window.NeonSkills?.catalog || {},iconFor=loadoutSkillIcon,clear=true,exclusive=null}={}) {
    const selected=value || '';
    const details=elem('details','skill-loadout-picker');
    details.dataset.skillPicker=key;
    details.open=expandedSkillChoices.has(key);
    const summary=put(elem('summary','skill-loadout-summary'),iconFor(selected),
      elem('b','',catalog[selected]?.name || 'Ninguna habilidad'),
      elem('span','skill-loadout-command','Elegir'));
    summary.setAttribute('aria-label',name+': '+(catalog[selected]?.name || 'ninguna habilidad')+'. Elegir por icono');
    summary.tabIndex=0;
    function togglePicker() {
      details.open=!details.open;
      if(details.open) expandedSkillChoices.add(key); else expandedSkillChoices.delete(key);
    }
    summary.addEventListener('click',event=>{event.preventDefault();togglePicker();});
    summary.addEventListener('keydown',event=>{
      if(event.key!=='Enter' && event.code!=='Space')return;
      event.preventDefault();
      if(!event.repeat)togglePicker();
    });
    const grid=elem('div','skill-loadout-grid'); grid.setAttribute('role','group'); grid.setAttribute('aria-label',name);
    for(const id of clear ? ['',...ids] : ids) {
      const item=catalog[id], label=item?.name || (id || 'Ninguna'), reason=blocked(id);
      const option=button('',async () => {
        if(id===selected)return;
        expandedSkillChoices.add(key);
        await apply(id);
        const root=$('hangarBody').querySelector?.('[data-skill-picker="'+key+'"]');
        if(root) root.querySelector?.('[data-skill-id="'+id+'"]')?.focus?.({preventScroll:true});
      },'skill-loadout-option',unavailable || !!reason);
      option.dataset.skillId=id;
      option.setAttribute('aria-pressed',String(id===selected));
      option.setAttribute('aria-label',(id ? label : 'Ninguna habilidad: vaciar ranura')+(reason ? ' · '+reason : '')+(id && exclusive?.(id)?' · Exclusiva del Explorador':''));
      option.title=[label,reason || item?.desc].filter(Boolean).join(' · ');
      option.append(iconFor(id),elem('span','skill-loadout-name',label));
      if(id && exclusive?.(id)) option.append(elem('span','skill-loadout-exclusive','Explorador'));
      if(reason) option.append(elem('span','skill-loadout-protected','No disponible'));
      grid.append(option);
    }
    details.append(summary,grid);
    return details;
  }
  function renderStarterTraining(p) {
    const group = put(elem('section','starter-training'),elem('h3','','HABILIDADES INICIALES'),
      elem('p','module-caption','Desbloquea hasta dos ranuras. Las habilidades elegidas empiezan al nivel 1 y deben ser distintas.'));
    const unavailable = isCloud() && !p.hasTraining;
    if (unavailable) group.append(elem('p','module-caption','Las nuevas mejoras y ranuras requieren la última versión del servidor.'));
    for (const [index,price] of Cosmetics.starterPrices.entries()) {
      const name = index===0 ? 'Primera habilidad' : 'Segunda habilidad';
      const card = put(elem('article','shop-item'),elem('b','',name));
      if (p.starterSlots <= index) {
        const buy = pricedButton(price, 'Desbloquear', buyStarter(index),
          unavailable || p.starterSlots !== index || p.neons < price);
        buy.setAttribute('aria-label','Desbloquear '+name.toLowerCase()+' por '+num(price)+' neones');
        if (p.starterSlots < index) card.append(elem('p','','Primero desbloquea la primera habilidad.'));
        card.append(buy);
      } else {
        const id=pilotClass();
        const ids=id==='explorer' ? Cosmetics.starterIds : customSkillIds(id);
        card.className += ' has-skill-picker';
        card.append(loadoutChoicePicker(name,id+'-starter-'+index,p.starter[index],ids,unavailable,
          skill=>!skill ? '' : p.starter[1-index]===skill ? 'Elegida en la otra ranura' :
            p.skillExclusions.includes(skill) ? 'Excluida para la próxima partida' : '',
          skill=>selectStarter(index,skill)(),{exclusive:id==='explorer'?()=>true:null}));
      }
      group.append(card);
    }
    return group
  }
  function setPrimaryWeapon(id = null) {
    if(pilotClass()!=='explorer') return specialtyConfig('weapon',null,id);
    return doAction(async () => {
      const remote = isCloud(), current = remote ? account : cleanProfile(read(LOCAL_KEY)?.profile ?? local);
      if (remote && !current?.hasPrimaryWeapon) throw Error('Esta mejora necesita una actualización del servidor.');
      if (id !== null && (!current.primaryUnlocked || !Object.hasOwn(Ships.weapons, id))) throw Error('Desbloquea primero el selector de armas.');
      if (id === null && current.primaryUnlocked) return 'El selector ya está desbloqueado.';
      if (id === null && current.neons < WEAPON_PRICE) throw Error('No tienes suficientes neones.');
      if (remote) {
        const receipt = await cloud().setPrimaryWeapon(id);
        account = cleanProfile({ ...account, ...receipt });
      } else {
        const next = { ...current };
        if (id === null) { next.neons -= WEAPON_PRICE; next.primaryUnlocked = true; }
        else next.primaryWeapon = id;
        if (!save(LOCAL_KEY, { profile: next, rows: localRows, history: localHistory })) throw Error('No se pudo guardar el equipamiento.');
        local = next; saveOK = true;
      }
      return id === null ? 'Selector desbloqueado. Ya puedes elegir tu arma principal.' : Ships.firePlan(id).name + ' equipada para la próxima partida.';
    });
  }
  function primaryWeaponIcon(id) {
    const gun=Ships.firePlan(id), svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const paths={
      standard:'M3 9h10V7h5v2h9v3h-9v3h-5v-2H8v5H4v-5H3z M23 7h6v2h-6z',
      rockets:'M3 9h4V6h13l6 5-6 5H7v-3H3z M1 5h4v2H1z M1 15h4v2H1z',
      burst:'M2 5h13v3H2z M7 10h13v3H7z M12 15h13v3H12z M23 5h5v3h-5z M27 10h3v3h-3z',
      lance:'M2 10h20V7h3V5h2v4h3v4h-3v4h-2v-2h-3v-3H2z M6 6h13v2H6z M6 14h13v2H6z',
      scatter:'M3 9h9v6H8v3H4v-5H3z M14 10h6v3h-6z M18 6h5v2h-5z M18 14h5v2h-5z M25 3h4v2h-4z M25 17h4v2h-4z'
    };
    svg.setAttribute('viewBox','0 0 32 22'); svg.setAttribute('class','skill-loadout-icon weapon-choice-icon');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('shape-rendering','crispEdges');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',paths[id] || paths.standard);path.setAttribute('fill',gun.color || '#82f6e8');svg.append(path);
    return svg;
  }
  function renderWeaponTraining(p) {
    const group = put(elem('section','starter-training loadout-training'), elem('h3','','ARMA PRINCIPAL'),
      elem('p','module-caption','Elige con qué arma empezar. Las armas de los jefes aún se pueden equipar durante la partida.'));
    const unavailable = isCloud() && !p.hasPrimaryWeapon;
    const card = put(elem('article','shop-item'), elem('b','','Elegir arma principal'));
    if (!p.primaryUnlocked) {
      const buy = pricedButton(WEAPON_PRICE, 'Desbloquear', setPrimaryWeapon(), unavailable || p.neons < WEAPON_PRICE);
      buy.setAttribute('aria-label','Desbloquear elegir arma principal por ' + num(WEAPON_PRICE) + ' neones');
      card.append(buy);
    } else {
      card.className += ' has-skill-picker';
      const id=pilotClass();
      const catalog=Object.fromEntries(Object.entries(Ships.weapons).map(([key,gun])=>[key,{ name:key==='standard'?(Pilots.kits[id]?.name || gun.name):gun.name,desc:gun.description }]));
      card.append(loadoutChoicePicker('Elegir arma principal',id+'-weapon',p.primaryWeapon,Object.keys(catalog),unavailable,
        ()=>'',key=>setPrimaryWeapon(key)(),{catalog,iconFor:primaryWeaponIcon,clear:false}));
    }
    group.append(card);
    group.append(elem('p','module-caption',unavailable ? 'Disponible cuando se actualice el servidor.' : p.primaryUnlocked ? (p.primaryWeapon==='standard' && Pilots.kits[pilotClass()] ? 'Armamento propio del piloto equipado.' : Ships.firePlan(p.primaryWeapon).description) : 'Desbloqueo permanente. Cambiar de arma no cuesta neones.'));
    return group;
  }
  function setAutoSkill(enabled = null) {
    if(pilotClass()!=='explorer') return specialtyConfig('autoSkill',null,enabled);
    return doAction(async () => {
      const remote = isCloud(), current = remote ? account : cleanProfile(read(LOCAL_KEY)?.profile ?? local);
      if (remote && !current?.hasAutoSkill) throw Error('Esta mejora necesita una actualización del servidor.');
      if (enabled === null && current.autoSkillUnlocked) return 'Autohabilidad ya está desbloqueada.';
      if (enabled === null && current.neons < AUTO_SKILL_PRICE) throw Error('No tienes suficientes neones.');
      if (enabled !== null && !current.autoSkillUnlocked) throw Error('Desbloquea primero Autohabilidad.');
      if (remote) {
        const receipt = await cloud().setAutoSkill(enabled);
        account = cleanProfile({ ...account, ...receipt });
      } else {
        const next = { ...current, autoSkill: enabled ?? true };
        if (enabled === null) { next.neons -= AUTO_SKILL_PRICE; next.autoSkillUnlocked = true; }
        if (!save(LOCAL_KEY, { profile: next, rows: localRows, history: localHistory })) throw Error('No se pudo guardar la preferencia.');
        local = next; saveOK = true;
      }
      return enabled === false ? 'Autohabilidad desactivada para la próxima partida.' : 'Autohabilidad activada para la próxima partida.';
    });
  }
  function renderAutoSkillTraining(p) {
    const group = put(elem('section','starter-training loadout-training'), elem('h3','','AUTOHABILIDAD'),
      elem('p','module-caption','Sin fusiones, lanza todas las habilidades al recargar. Con fusiones, solo lanza el grupo que marques como AUTO.'));
    const unavailable = isCloud() && !p.hasAutoSkill;
    const card = put(elem('article','shop-item'), elem('b','','Autohabilidad'));
    if (!p.autoSkillUnlocked) {
      const buy = pricedButton(AUTO_SKILL_PRICE, 'Desbloquear', setAutoSkill(), unavailable || p.neons < AUTO_SKILL_PRICE);
      buy.setAttribute('aria-label','Desbloquear Autohabilidad por ' + num(AUTO_SKILL_PRICE) + ' neones');
      card.append(buy);
    } else {
      const toggle = button(p.autoSkill ? 'Desactivar' : 'Activar',setAutoSkill(!p.autoSkill));
      toggle.setAttribute('aria-label',p.autoSkill ? 'Desactivar Autohabilidad' : 'Activar Autohabilidad');
      card.append(elem('p','',p.autoSkill ? 'Activada' : 'Desactivada'), toggle);
    }
    group.append(card);
    group.append(elem('p','module-caption',unavailable ? 'Disponible cuando se actualice el servidor.' : 'Se aplica al inicio de la siguiente partida.'));
    return group;
  }
  function changeSkillExclusion(index, skill, buying = false) {
    if(pilotClass()!=='explorer') return specialtyConfig(buying?'buyExclusion':'exclusion',index,skill);
    return doAction(async () => {
      const remote = isCloud(), current = remote ? account : cleanProfile(read(LOCAL_KEY)?.profile ?? local);
      if (remote && !current?.hasSkillExclusions) throw Error('Las exclusiones aún no están disponibles en esta versión del servidor.');
      if (index !== 0 && index !== 1) throw Error('Ranura desconocida.');
      const price = EXCLUSION_PRICES[index];
      const next = { ...current, skillExclusions: [...current.skillExclusions] };
      if (buying) {
        if (current.skillExclusionUnlocked !== index || current.neons < price) throw Error('No puedes desbloquear esta ranura.');
        next.skillExclusionUnlocked++; next.neons -= price;
      } else {
        if (index >= current.skillExclusionUnlocked) throw Error('Desbloquea primero esta ranura.');
        if (skill && (!Object.hasOwn(window.NeonSkills.catalog, skill) || current.skillExclusions[1-index] === skill || current.starter.includes(skill))) {
          throw Error('Elige una habilidad distinta que no esté equipada como inicial.');
        }
        next.skillExclusions[index] = skill;
      }
      if (remote) {
        const receipt = buying ? await cloud().buySkillExclusion(index) : await cloud().setSkillExclusion(index, skill);
        account = cleanProfile({ ...account, ...receipt });
      } else {
        if (!save(LOCAL_KEY, { profile: next, rows: localRows, history: localHistory })) throw Error('No se pudo guardar la exclusión.');
        local = next; saveOK = true;
      }
      return buying ? 'Ranura desbloqueada. Ya puedes elegir una habilidad.' : skill ? 'No aparecerá en tu próxima partida.' : 'Exclusión vacía.';
    });
  }
  function renderSkillExclusions(p) {
    const group = put(elem('section','starter-training loadout-training skill-exclusions'), elem('h3','','EXCLUIR HABILIDADES'),
      elem('p','module-caption','Elige hasta dos habilidades que no quieres que salgan al subir de nivel. Cambia o vacía la selección gratis antes de jugar.'));
    const unavailable = isCloud() && !p.hasSkillExclusions;
    if (unavailable) group.append(elem('p','module-caption','Disponible cuando se actualice el servidor.'));
    const catalog = window.NeonSkills?.catalog || {};
    const names = [...(pilotClass()==='explorer' ? (Pilots.pool('explorer') || Object.keys(catalog)) : customSkillIds(pilotClass()))].sort((a,b) => catalog[a].name.localeCompare(catalog[b].name, 'es'));
    for (const [index, price] of EXCLUSION_PRICES.entries()) {
      const name = 'Exclusión ' + (index + 1);
      const card = put(elem('article','shop-item'), elem('b','',name));
      if (p.skillExclusionUnlocked <= index) {
        const buy = pricedButton(price, 'Desbloquear', changeSkillExclusion(index, null, true),
          unavailable || p.skillExclusionUnlocked !== index || p.neons < price);
        buy.setAttribute('aria-label','Desbloquear ' + name.toLowerCase() + ' por ' + num(price) + ' neones');
        if (index > p.skillExclusionUnlocked) card.append(elem('p','','Desbloquea primero la Exclusión 1.'));
        card.append(buy);
      } else {
        card.className += ' has-skill-picker';
        card.append(loadoutChoicePicker(name,pilotClass()+'-exclude-'+index,p.skillExclusions[index],names,unavailable,
          skill=>!skill ? '' : p.starter.includes(skill) ? 'Equipada como habilidad inicial' :
            p.skillExclusions[1-index]===skill ? 'Excluida en la otra ranura' : '',
          skill=>changeSkillExclusion(index,skill || null)()));
      }
      group.append(card);
    }
    return group;
  }
  let academyPilot = null;
  function renderCampaignTraining(normalPilot) {
    const api=campaign(), galaxy=trainingGalaxy(), galaxyName=trainingName();
    if (!api) return elem('div');
    const card=put(elem('section','training-card campaign-training'),elem('h4','','ENTRENAMIENTO · '+galaxyName.toUpperCase()));
    card.setAttribute('aria-label','Entrenamiento de '+galaxyName);
    if (!api.isUnlocked('andromeda')) {
      card.append(elem('p','module-caption','Derrota a La Eternidad en una partida local para abrir el entrenamiento adicional.'));
      return card;
    }
    const refractor=api.ownsPilot('refractor'), id=academyPilot==='refractor' && refractor ? 'refractor' : normalPilot;
    const cfg=id==='refractor' ? {} : pilotProfile(profile(),id);
    card.append(elem('p','module-caption','Rangos extra comprados con créditos locales. Cada galaxia anterior conserva su límite; no gastan neones ni cambian tu cuenta online.'));
    card.append(elem('b','campaign-credits',num(api.getState().credits)+' créditos de campaña'));
    if (refractor) {
      card.append(put(elem('div','pilot-tabs'),
        pilotTab(Pilots.get(normalPilot).name,id===normalPilot,()=>{academyPilot=normalPilot;render();}),
        pilotTab('Refractor',id==='refractor',()=>{academyPilot='refractor';render();})));
    }
    card.append(elem('h4','','ARSENAL DESBLOQUEADO')); card.append(elem('p','module-caption','Tres habilidades nuevas pueden salir al subir de nivel dentro de Andrómeda. Elige un arma exclusiva o conserva el arma de tu bioma.')); for(const weapon of [null,...api.weapons]){const gun=window.NeonSkills?.campaignGun(weapon),active=api.equippedWeapon(id)===weapon; card.append(put(elem('article','shop-item'),put(elem('div'),elem('b','',gun?.name||'Arma habitual'),elem('p','',gun?(weapon==='andromeda_nebula'?'Tres proyectiles seguidos y perforación':weapon==='andromeda_graviton'?'Explosión amplia de gravedad':'Abanico veloz con rebote'):'Arma de la región o propia del piloto')),button(active?'Equipada':'Equipar',doAction(async()=>{if(!api.equipWeapon(id,weapon))throw Error('Arma bloqueada');return 'Arma de campaña equipada.';}),'tile-btn',active)));} const outfits=api.outfitCatalog?.().filter(o=>api.ownsOutfit(o.id))||[];
    if(outfits.length){
      card.append(elem('h4','','ATUENDOS DE EXPEDICIÓN'),elem('p','module-caption','Cosméticos obtenidos de jefes opcionales. Se aplican solo en campaña local y no alteran estadísticas.'));
      for(const outfit of [{id:null,name:'Aspecto habitual'},...outfits]){
        const active=api.equippedOutfit(id)===outfit.id;
        card.append(put(elem('article','shop-item'),put(elem('div'),elem('b','',outfit.name),elem('p','',outfit.id?(api.nameFor(outfit.galaxyId)||'Recompensa de expedición'):'Conservar el aspecto de tu piloto')),button(active?'Equipado':'Equipar',doAction(async()=>{if(!api.equipOutfit(id,outfit.id))throw Error('Atuendo bloqueado');return 'Atuendo de campaña equipado.';}),'tile-btn',active)));
      }
    }
    if(id!=='refractor') return card;
    for (const [stat, row] of Object.entries(STATS)) {
      const level=api.training(galaxy,id,stat,cfg[stat]), name=STAT_TITLES[id]?.[stat] || row.name;
      const title=elem('b','',name+' · '+level.rank+'/'+level.cap);
      const note=level.cap===level.rank?'Rango máximo':level.cost===null?'Completa el rango base 5 primero':'Rango exclusivo de campaña';
      const buy=button(level.cost===null?(level.cap===level.rank?'Máximo':'Requiere rango 5'):num(level.cost)+' créditos',
        doAction(async()=>{
          if(!await api.buyTraining(galaxy,id,stat,cfg[stat])) throw Error('No se pudo comprar ese rango de campaña.');
          return 'Rango de campaña mejorado.';
        }),'tile-btn',!level.canBuy);
      buy.setAttribute('aria-label','Mejorar '+name+' en '+galaxyName+(level.cost===null?'':' por '+level.cost+' créditos'));
      card.append(put(elem('article','shop-item'),put(elem('div'),title,elem('p','',note)),buy));
    }
    return card;
  }
  function renderUpgrades() {
    const id=pilotClass(), p = pilotProfile();
    const stats = put(elem('section'), elem('h3', '', 'MEJORAS PERMANENTES · '+Pilots.get(id).name.toUpperCase()),
      elem('p', 'module-caption', 'El saldo es común. Las mejoras, las ranuras y el equipo se guardan por piloto.'));
    if (isCloud() && !account?.hasExtendedStats) {
      stats.append(elem('p', 'module-caption', account
        ? 'Reparación, blindaje y circuitos requieren la nueva versión del servidor.'
        : 'Cargando las mejoras de tu cuenta.'));
    }
    statViews = new Map();
    const planned = projectStats(p);
    const perks=Pilots.PERKS?.[id] || {};
    for (const [id, stat] of Object.entries(STATS)) {
      const lvl = p[id], next = planned[id], price = statCost(next);
      const title=statName(id), meter = elem('span', 'pilot-meter'), label = elem('b', '', title + ' · ' + lvl + '/5');
      meter.setAttribute('aria-hidden', 'true');
      const academy=campaign(),pilot=pilotClass(),extension=academy?.isUnlocked('andromeda')?academy.training(trainingGalaxy(),pilot,id,lvl):null; const steps=Array.from({length:extension?.cap||5},(_,i)=>elem('i',i<(extension?.rank||lvl)?'filled':i<next?'pending':'')); if(extension)label.textContent=title+' · '+extension.rank+'/'+extension.cap; const advancedBuy=extension&&button(extension.cost===null?(extension.rank===extension.cap?'Máximo campaña':'Requiere rango 5'):extension.cost+' créditos',doAction(async()=>{if(!await academy.buyTraining(trainingGalaxy(),pilot,id,pilotProfile()[id]))throw Error('No se pudo comprar ese rango.');return 'Rango de campaña comprado.';}),'tile-btn',!extension.canBuy);
      meter.append(...steps);
      const buy = button('', queueStat(id), 'tile-btn neon-price', !statAvailable(id,p) || next === 5 || planned.neons < price);
      const amount = elem('span','neon-tier-price',next === 5 ? (lvl === 5 ? 'Máximo' : 'Pendiente') : num(price)), icon = currencyIcon();
      const currencyText=elem('span','menu-sr',' neones');
      if (next === 5) icon.setAttribute('hidden','');
      currencyText.hidden = next === 5;
      put(buy,amount,icon,currencyText);
      buy.setAttribute('aria-label', next === 5 ? title + (lvl === 5 ? ' al nivel máximo' : ', nivel máximo pendiente') : 'Mejorar ' + title + ' por ' + num(price) + ' neones');
      statViews.set(id,{ label, price:amount, icon,currencyText,buy,steps });
      put(stats, put(elem('article', 'shop-item'),
        put(elem('div'), label, elem('p', '', perks[id] || stat.text)),
        put(elem('div', 'upgrade-card-meta'), meter, buy, ...(advancedBuy ? [advancedBuy] : []))));
    }
    statPending=elem('p','upgrade-flight-status'); statPending.setAttribute('role','status');
    const pending=statQueue.filter(q=>q.owner===resumeOwner()).length;
    if(pending) statPending.textContent='Guardando '+pending+(pending===1?' mejora…':' mejoras…');
    stats.append(statPending);
    const notices = [];
    if (!isCloud() && !saveOK) notices.push(elem('p', 'module-caption', 'El navegador no permite guardar las mejoras al cerrar.'));
    stats.append(renderCampaignTraining(id), renderStarterTraining(p), renderWeaponTraining(p), renderAutoSkillTraining(p), renderSkillExclusions(p));
    stats.className = 'upgrade-purchases';
    stats.tabIndex = 0;
    stats.setAttribute('aria-label', 'Mejoras permanentes');
    return [...notices, put(elem('div','upgrades-layout'), pilotSummary(p), stats)];
  }
  const MISSION_CARDS = {
    kills: ['Limpieza orbital', n=>'Elimina '+num(n)+' enemigos'],
    rifts: ['Salto a la singularidad', n=>n===1?'Vence a un jefe en un agujero negro':'Vence a '+num(n)+' jefes en agujeros negros'],
    time: ['Resistencia estelar', n=>'Sobrevive '+timer(n)+' en total'],
    runs: ['Patrulla del vacío', n=>'Termina '+num(n)+' partidas'],
    damage: ['Potencia de fuego', n=>'Inflige '+num(n)+' puntos de daño'],
    skills: ['Baterías al rojo', n=>'Activa '+num(n)+' habilidades'],
    echoKills: ['Silencia el eco', n=>'Abate '+num(n)+' Ecos de La Eternidad'],
    shots: ['Cañón de pulso', n=>'Dispara '+num(n)+' proyectiles'],
    score: ['Deriva de puntuación', n=>'Suma '+num(n)+' puntos de partida'],
    level: ['Salto de rango', n=>'Alcanza el nivel '+num(n)+' en una partida']
  };
  function renderMissions() {
    const p = profile();
    function missionCard(m) {
      const [name,describe]=MISSION_CARDS[m.metric] || ['Contrato de vuelo',n=>'Acumula '+num(n)+' puntos de progreso'];
      const amount=m.metric==='time'?timer:num, shown=amount(m.progress)+' / '+amount(m.goal);
      const meter=elem('progress');meter.max=m.goal;meter.value=Math.min(m.goal,m.progress);meter.setAttribute('aria-label',name);
      const ready=m.progress>=m.goal;
      const take=button(m.claimed?'Reclamada':ready?'Reclamar':shown,mutate('claim',m.id),'tile-btn',m.claimed||!ready);
      take.setAttribute('aria-label',m.claimed?'Reclamada: '+name:ready?'Reclamar '+name:'Progreso de '+name+': '+shown);
      const card=put(elem('article','mission'),put(elem('div'),elem('b','',name),elem('p','',describe(m.goal)+' · '+shown),
        elem('em','',num(m.reward)+' neones')),take,meter);
      card.dataset.missionState=m.claimed?'claimed':ready?'ready':'active';
      return card;
    }
    const cards=recurring(p);
    const periods=[['daily','DIARIAS'],['weekly','SEMANALES']].map(([key,title])=>{
      const group=put(elem('section','rank-pane'),elem('h3','',title));
      const rows=cards.filter(m=>m.period===key);
      if(!rows.length) return put(group,elem('p','','Sin contratos sincronizados para este período.'));
      const done=rows.filter(m=>m.progress>=m.goal).length;
      return put(group,elem('p','module-caption',done+'/'+rows.length+' completos · Se renuevan: '+DEADLINE_FORMAT.format(new Date(rows[0].ends))),
        ...rows.map(missionCard));
    });
    return [elem('p','module-caption','Los contratos cuentan las partidas terminadas, no las retiradas. Reclámalos antes de que se renueven.'),
      put(elem('div','pane-columns'),...periods)];
  }
  function renderHistory() {
    const signedIn = isCloud(), rows = signedIn && historyOwner !== flightOwner() ? null : signedIn ? cloudHistory : localHistory;
    const intro = elem('p', 'module-caption', signedIn ? 'Bitácora privada de tu piloto · últimas 10 partidas.' : 'Últimas 10 partidas de invitado · guardadas solo en este navegador.');
    const owner = resumeOwner(), saved = readResume(owner);
    if (!rows) return [intro, elem('p', 'module-caption', historyFailed ? 'No se pudo cargar el historial de la cuenta.' : 'Cargando bitácora…')];
    if (!rows.length) return [intro, elem('p', 'module-caption', 'Aún no hay partidas en la bitácora. Las marcas anteriores a esta función no contienen telemetría.')];
    const nodes = rows.map((base, i) => {
      const key = rowKey(base,owner);
      const overlay = signedIn && key && (saved.key === key ? saved.result : saved.past?.find?.(v => v.key === key)?.result);
      const row = overlay || base;
      const tag = row.abandoned ? 'RETIRADA' : row.won ? 'VICTORIA' : 'DERROTA';
      const cls = row.abandoned ? ' is-abandoned' : row.won ? ' is-victory' : '';
      const card = elem('details', 'flight-card' + cls);
      card.open = i === 0;
      const title = put(elem('summary', 'flight-head'),
        elem('span', 'flight-kind', tag), elem('strong', 'flight-time', timer(row.time)),
        elem('span', 'flight-mode', MODE_LABEL[row.mode]), elem('span', 'flight-date', row.endedAt ? DEADLINE_FORMAT.format(new Date(row.endedAt)) : ''));
      const cells = [
        ['Daño realizado', row.damageDealt], ['Daño recibido', row.damageTaken], ['Daño a La Eternidad', row.eternityDamage],
        ['Derrota de La Eternidad', row.eternityDefeatedAt === null ? null : timer(row.eternityDefeatedAt)],
        ['Neones', row.runReward], ['Puntuación', row.score], ['Nivel', row.level], ['Bajas', row.kills],
        ['Rupturas', row.rifts], ['Disparos', row.shotsFired], ['Habilidades usadas', row.skillsUsed], ['Ecos abatidos', row.echoKills]
      ];
      put(card, title, put(elem('dl', 'flight-stat-grid'), ...cells.map(([label, value]) => put(elem('div', 'flight-stat'),
        elem('dt', '', label), elem('dd', '', value == null ? '—' : typeof value === 'number' ? num(value) : value)))));
      if (i === 0 && row.abandoned && !row.resumed && key && saved.key === key && validCheckpoint(saved.checkpoint)) {
        const controls = put(elem('div', 'flight-resume'),
          button('Reanudar partida', () => void resumeLatest(base)),
          elem('span', '', signedIn ? 'Una sola vez en este navegador. Sin ranking ni más neones de cuenta.' :
            'Una sola vez. Sin ranking; solo recibes la diferencia de neones.'));
        put(card, controls);
      } else if (row.resumed) put(card, elem('p', 'flight-resumed-note', 'Partida reanudada · sin clasificación'));
      return card;
    });
    return [intro, put(elem('section', 'flight-list'), ...nodes)];
  }
  function renderRanking() {
    const r = currentRank();
    function board(title, key, rows) {
      const e = put(elem('section', 'rank-pane'), elem('h3', '', title));
      if (key === 'eternity') put(e, elem('p', '', 'Daño acumulado contra el jefe final a partir del minuto 20.'));
      if (!rows) return put(e, elem('p', '', 'La clasificación de daño todavía no está activada en el servidor.'));
      if (!rows.length) return put(e, elem('p', '', 'Todavía no hay resultados.'));
      return put(e, put(elem('ol', 'rank-list'), ...rows.map((row, i) => put(elem('li'), elem('span', '', String(i + 1).padStart(2, '0')), elem('span', '', row.name), elem('b', '',
        key === 'time' ? timer(row.time) : key === 'eternity' ? num(row.eternityDamage) + ' daño' : num(row.score) + ' pts')))));
    }
    const menu = [elem('p', 'module-caption', cloudRows ? 'Clasificación online · 10 mejores partidas por categoría. Un piloto puede repetir.' : 'Clasificación de invitado · marcas de este navegador.'),
      put(elem('div', 'pane-columns'), board('MAYOR TIEMPO', 'time', r.time), board('MAYOR PUNTUACIÓN', 'score', r.score)),
      board('DAÑO A LA ETERNIDAD', 'eternity', r.eternity)];
    if (cloudRows && !isCloud()) {
      const guest = localRank();
      if (guest.time.length) menu.push(put(elem('div', 'pane-columns'), board('MAYOR TIEMPO · INVITADO', 'time', guest.time),
        board('MAYOR PUNTUACIÓN · INVITADO', 'score', guest.score)));
      if (guest.eternity.length) menu.push(board('DAÑO A LA ETERNIDAD · INVITADO', 'eternity', guest.eternity));
    }
    return menu;
  }
  function setSetting(key, value) {
    let valid = false;
    if (key === 'sound' || key === 'shake') valid = typeof value === 'boolean';
    if (key === 'graphics') valid = ['low', 'high'].includes(value);
    if (key === 'controls') valid = ['wasd', 'arrows', 'both'].includes(value);
    if (!valid) return;
    options = { ...options, [key]: value }; const saved = save(SETTINGS_KEY, options);
    window.dispatchEvent(new CustomEvent('neon:settings', { detail: { ...options } }));
    if (!saved && panel === 'settings') message('Los ajustes no se guardarán al cerrar el navegador.');
  }
  function setting(key, title, choices) {
    const id = 'adjust-' + key, input = elem(choices ? 'select' : 'input'); input.id = id;
    if (choices) { for (const [v, t] of choices) { const o = elem('option', '', t); o.value = v; input.add(o) } input.value = options[key] } else { input.type = 'checkbox'; input.checked = options[key] }
    const label = elem('label', '', title); label.htmlFor = id;
    input.onchange = () => setSetting(key, choices ? input.value : input.checked);
    return put(elem('div', 'settings-line'), label, input)
  }
  function renderSettings() {
    const controls = put(elem('section', 'settings-group'), elem('h3', '', 'CONTROLES'), setting('controls', 'Movimiento en solitario / red', [['both', 'WASD y flechas'], ['wasd', 'Solo WASD'], ['arrows', 'Solo flechas']]), elem('p', '', 'P1 y online: habilidades 1–4 (Espacio y X también activan 1 y 2). En el mismo teclado: P1 WASD; P2 flechas y habilidades 7/8/9/0 o 1–4 del teclado numérico (Mayús derecha e Intro también activan 1 y 2). Esc: pausa.'));
    const av = put(elem('section', 'settings-group'), elem('h3', '', 'AUDIO Y VÍDEO'), setting('sound', 'Sonido'), setting('graphics', 'Gráficos', [['high', 'Alto'], ['low', 'Bajo']]), setting('shake', 'Vibración de cámara'), put(elem('div', 'settings-line'), elem('span', '', 'Modo pantalla completa'), button('Alternar', toggleFullscreen)));
    return [controls, av]
  }
  function field(name, type, label, min = 0) {
    const el = elem('input'); el.name = name; el.type = type; el.id = 'pilot-' + name; el.required = true; if (min) el.minLength = min;
    el.autocomplete = type === 'password' ? 'current-password' : type === 'email' ? 'email' : 'nickname';
    if (name === 'name') el.maxLength = 24;
    const l = elem('label', '', label); l.htmlFor = el.id; return [l, el]
  }
  function renderAccount() {
    const me = cloudStatus();
    if (me.signedIn) return [put(elem('div', 'account-card'), elem('b', '', 'Conectado como ' + (me.name || 'piloto')), elem('p', '', 'Tu equipo y tus neones se guardan en la cuenta. Las partidas de invitado siguen separadas.'), button('CERRAR SESIÓN', doAction(async () => { await cloud().signOut(); await refresh(false); return 'Sesión cerrada.' })))];
    if (!me.configured) return [put(elem('div', 'account-card'), elem('p', '', 'Las cuentas online no están configuradas en este servidor. Puedes jugar en solitario o en red local sin cuenta.'))];
    const [lu, username] = field('username', 'text', 'NOMBRE DE USUARIO', 3), [lp, pass] = field('password', 'password', 'CONTRASEÑA', 8);
    username.autocomplete = 'username'; username.maxLength = 24; username.pattern = '[A-Za-z0-9][A-Za-z0-9_]{2,23}'; username.spellcheck = false; username.autocapitalize = 'none';
    const f = put(elem('form'), lu, username, lp, pass);
    const sign = elem('button', 'primary-btn', 'INICIAR SESIÓN'); sign.type = 'submit'; f.append(sign);
    const auth = (create) => doAction(async () => {
      if (!f.reportValidity()) return '';
      if (create) await cloud().signUp(username.value, pass.value);
      else await cloud().signIn(username.value, pass.value);
      await refresh(false); return create ? 'Cuenta creada.' : 'Sesión iniciada.';
    });
    f.onsubmit = e => { e.preventDefault(); void auth(false)() };
    f.append(button('CREAR CUENTA', () => void auth(true)()));
    const recovery = elem('details');
    const [lr, recoveryName] = field('recovery-user', 'text', 'NOMBRE DE USUARIO', 3), [lm, reply] = field('recovery-reply', 'email', 'CORREO PARA RECIBIR RESPUESTA');
    recoveryName.autocomplete = 'username'; recoveryName.maxLength = 24; recoveryName.pattern = username.pattern; reply.maxLength = 254;
    const recoveryBody = elem('form');
    put(recovery, elem('summary', '', 'Olvidé mi contraseña'));
    if (me.supportFormId) {
      const submit = elem('button', 'tile-btn', 'ENVIAR SOLICITUD'); submit.type = 'submit';
      put(recoveryBody, lr, recoveryName, lm, reply, submit);
      recoveryBody.onsubmit = event => {
        event.preventDefault(); void doAction(async () => {
          await cloud().requestSupport(recoveryName.value, reply.value); return 'Solicitud enviada. Soporte revisará tu caso.';
        })()
      };
      put(recovery, elem('p', '', 'No envíes contraseñas. Formspree entrega tu usuario y correo al equipo de soporte para poder responderte.'), recoveryBody);
    } else put(recovery, elem('p', '', 'El formulario de soporte todavía no está disponible.'));
    return [put(elem('div', 'account-card'), f, elem('p', '', 'Tu usuario es el nombre que se muestra en el ranking.'), recovery)]

  }
  const PANELS = { maps: ['MAPAS', () => [window.NeonGalaxyAtlas.panel()]], locker: ['TAQUILLA', renderLocker], pilots: ['ELEGIR PILOTO', renderPilots], upgrades: ['MEJORAS', renderUpgrades], shop: ['TIENDA DE NEONES', renderShop], missions: ['MISIONES', renderMissions], ranking: ['RANKINGS', renderRanking], partidas: ['PARTIDAS', renderHistory], settings: ['AJUSTES', renderSettings], account: ['CUENTA DE PILOTO', renderAccount] };
  function render(resetScroll = false) {
    const p = PANELS[panel]; if (!p) return;
    const body = $('hangarBody');
    const scrollRegion = panel === 'locker' || panel === 'pilots' ? '.suit-options' : panel === 'upgrades' ? '.upgrade-purchases' : null;
    const top = !resetScroll && scrollRegion ? body.querySelector(scrollRegion)?.scrollTop : 0;
    $('hangarPanel').setAttribute('data-module',panel);
    $('hangarPanel').setAttribute('aria-label', p[0]); body.replaceChildren(...p[1]());
    if (top) { const region = body.querySelector(scrollRegion); if (region) region.scrollTop = top; }
  }
  const moduleTriggers = [...document.querySelectorAll('#menu [data-panel]')];
  const homeTab = $('playHomeBtn'), home = $('playHome'), consolePane = $('stationConsole');
  let invokedBy = null;
  function showDestination(which = '') {
    home.hidden = !!which;
    consolePane.hidden = !which;
    $('hangarPanel').hidden = !which;
    if (which) homeTab.removeAttribute('aria-current');
    else homeTab.setAttribute('aria-current', 'page');
    for (const b of moduleTriggers) {
      const current = b.dataset.panel === which || (which === 'pilots' && b.dataset.panel === 'locker');
      b.setAttribute('aria-expanded', String(current));
      if (current) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
  }
  function open(which, trigger) {
    if (!Object.hasOwn(PANELS, which)) return;
    if (panel === which && trigger) { closeModule(); return; }
    if (panel !== which) { suitPreview = specialistPreview = null; lockerEditing = null; }
    if (which === 'locker' && trigger) rosterFocus = null;
    invokedBy = trigger || moduleTriggers.find(b => b.dataset.panel === which) || invokedBy;
    panel = which;
    message('');
    const pane = $('hangarPanel');
    showDestination(which);
    render(true);
    $('hangarBody').scrollTop = 0;
    pane.focus({ preventScroll: true });
    if (which === 'ranking' || ((which === 'missions' || which === 'partidas') && isCloud())) void refresh();
  }
  function closeModule(restoreFocus = true) {
    if (!panel) return;
    panel = ''; suitPreview = specialistPreview = null; lockerEditing = null; message('');
    const pane = $('hangarPanel');
    showDestination();
    pane.removeAttribute('data-module');
    if (restoreFocus) invokedBy?.focus({ preventScroll: true });
    invokedBy = null;
  }
  async function unlockTonSkin() {
    const id = 'ton-darkness';
    if (profile().skins.includes(id)) return false;
    if (isCloud()) {
      const owner = flightOwner();
      try {
        const updated = await cloud().unlockTon();
        if (!isCloud() || flightOwner() !== owner) return false;
        account = cleanProfile(updated);
        if (!account.skins.includes(id)) return false;
      } catch { return false; }
    } else {
      const latest = read(LOCAL_KEY)?.profile;
      if (latest) local = cleanProfile(latest);
      if (local.skins.includes(id)) return false;
      local.skins.push(id);
      localSave();
      if (!saveOK) { local.skins = local.skins.filter(s => s !== id); return false; }
    }
    drawHeader();
    if (panel === 'locker') render();
    return true;
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else throw Error('Pantalla completa no disponible aquí.');
    } catch { if (panel) message('Pantalla completa no disponible aquí. El área de juego se adapta igualmente a la ventana.') }
  }
  function updateFullButton() {
    const label = document.fullscreenElement ? 'Salir de pantalla completa' : 'Activar pantalla completa';
    for (const id of ['gameFullscreenBtn']) $(id).setAttribute('aria-label', label);
  }
  function connectStatus() {
    drawHeader();
    const sel = $('networkTransport'), cloudOpt = sel.querySelector('[value="cloud"]');
    cloudOpt.disabled = !cloudStatus().configured;
    if (cloudOpt.disabled && sel.value === 'cloud') sel.value = 'lan';
  }
  homeTab.onclick = () => closeModule(false);
  for (const b of moduleTriggers) b.onclick = () => open(b.dataset.panel, b);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !panel || $('menu').classList.contains('hidden') || $('netLobby').open) return;
    event.preventDefault();
    if (lockerEditing) closeLockerEditor(); else closeModule();
  });
  for (const k of ['gameFullscreenBtn']) $(k).onclick = toggleFullscreen;
  document.addEventListener('fullscreenchange', updateFullButton);
  window.addEventListener('focus', () => { if (!busy) { drawHeader(); if (panel === 'missions') { render(); if (isCloud()) void refresh(); } } });
  window.addEventListener('neon:account', () => { suitPreview = specialistPreview = null; connectStatus(); if (panel === 'account' && !busy) render(); void refresh() });
  async function recordRun(result, { checkpoint = null, continuation = null } = {}) {
    const x = cleanResult(result), fullReward = Missions.runReward(x), reward = x.abandoned ? Math.floor(fullReward / 2) : fullReward;
    const output = $('rewardSummary'), owner = resumeOwner(), state = readResume(owner), localMode = ['solo','local'].includes(x.mode);
    const canSave = !continuation && localMode && x.abandoned && validCheckpoint(checkpoint);
    if (!continuation && !x.abandoned && !x.time && !x.score && !x.kills && !x.rifts) { output.textContent = 'RUN SIN RECOMPENSA'; return }
    if (continuation && (continuation.owner !== owner || !continuation.key || continuation.key !== state.key)) {
      output.textContent = 'NO SE PUDO VINCULAR EL RESULTADO CON LA RETIRADA ORIGINAL'; return;
    }
    if (isCloud()) {
      if (continuation) {
        if (state.result?.resumed) return;
        const original = state.result || cloudHistory?.find?.(row => rowKey(row,owner) === continuation.key);
        const row = { ...x, endedAt: new Date().toISOString(), runReward: original?.runReward ?? null, resumed: true };
        const written = writeResume(owner, newerResume(state, continuation.key, null, row));
        $('endText').textContent = written
          ? (x.abandoned ? 'Esta partida ya se reanudó una vez y no se puede recuperar de nuevo.' :
            'Continuación local guardada en este navegador. No se sube al ranking ni otorga más neones de cuenta.')
          : 'No se pudo guardar la continuación en este navegador.';
        output.textContent = written ? 'PARTIDA REANUDADA · SIN CLASIFICACIÓN' : 'ERROR AL GUARDAR LA CONTINUACIÓN';
        if (panel === 'partidas') render();
        return;
      }
      output.textContent = 'GUARDANDO RESULTADO ONLINE…';
      try {
        const api = cloud(), submit = api.captureRun?.() || api.run;
        const before = canSave ? await api.history().then(historyList, () => null) : null;
        if (resumeOwner() !== owner) throw Error('La cuenta cambió durante el guardado.');
        const saved = await submit(x);
        const credited = Number.isSafeInteger(saved?.runReward) && saved.runReward >= 0 ? saved.runReward : null;
        output.textContent = 'RESULTADO ONLINE GUARDADO' + (credited === null ? '' : ' · +' + num(credited) + ' NEONES') + (saved?.historyUnpublished ? ' · HISTORIAL NO DISPONIBLE' : '') + (saved?.eternityUnpublished ? ' · RANKING DE DAÑO NO DISPONIBLE' : '');
        if (before && credited !== null && !saved?.historyUnpublished && resumeOwner() === owner) {
          const after = await api.history().then(historyList, () => null);
          if (after && resumeOwner() === owner) {
            cloudHistory = after; historyFailed = false; historyOwner = flightOwner();
            const top = after[0], key = rowKey(top,owner), oldKeys = new Set(before.map(row => rowKey(row,owner)));
            const candidates = after.filter(row => !oldKeys.has(rowKey(row,owner)) && row.runReward === credited &&
              JSON.stringify(cleanResult(row)) === JSON.stringify(x));
            if (key && candidates.length === 1 && candidates[0] === top && writeResume(owner,newerResume(state,key,checkpoint,top)))
              $('endText').textContent = 'Has cobrado la mitad de los neones. Puedes reanudar una sola vez desde Partidas en este navegador, sin clasificación.';
          }
        }
        await refresh();
      }
      catch { output.textContent = 'NO SE PUDO GUARDAR EL RESULTADO ONLINE' }
      return
    }
    const original = continuation ? historyList(read(LOCAL_KEY)?.history)[0] : null;
    if (continuation && (!original?.abandoned || original.resumed || rowKey(original,owner) !== continuation.key)) {
      output.textContent = 'LA RETIRADA ORIGINAL YA NO ES LA ÚLTIMA PARTIDA'; return;
    }
    const oldReward = original?.runReward || 0, delta = Math.max(0, reward - oldReward), localId = original?.localId || localRunId();
    local.neons += delta;
    localHistory = historyList([{ ...x, localId, endedAt: new Date().toISOString(), runReward: oldReward + delta, resumed: !!continuation },
      ...localHistory.filter(row => row.localId !== localId)]);
    if (!x.abandoned) {
      local.runs++; local.kills += x.kills; local.rifts += x.rifts; local.time += x.time;
      if (!continuation) {
        local.missionLedger = Missions.addRun(local.missionLedger, x);
        const { time, score, eternity } = rankRows([...localRows, { ...x, name: 'Invitado' }]);
        localRows = [...new Set([...time, ...score, ...eternity])];
      }
    }
    localSave();
    const checkpointSaved = saveOK && canSave && writeResume(owner,newerResume({},localId,checkpoint));
    if (checkpointSaved) $('endText').textContent = 'Puedes reanudar una sola vez desde Partidas. Al terminar solo cobrarás los neones que falten.';
    else if (continuation) {
      writeResume(owner,{});
      if (x.abandoned) $('endText').textContent = 'Esta partida ya se reanudó una vez y no se puede recuperar de nuevo.';
    }
    drawHeader();
    if (panel === 'partidas' || panel === 'ranking') render();
    output.textContent = '+' + num(delta) + ' NEONES' + (x.abandoned ? ' · RETIRADA (50 %)' : '') + (continuation ? ' · PARTIDA REANUDADA' : '');
  }
  window.NeonHangar = { unlockTonSkin, campaignLoadout: (seat=0) => {
    if (seat!==0 || campaign()?.equippedPilot()!=='refractor' || !campaign().ownsPilot('refractor') || !Pilots.catalog.refractor) {const normal=window.NeonHangar.loadout(seat);return {...normal,campaignWeapon:campaign()?.equippedWeapon(normal.pilotClass)||null,campaignOutfit:campaign()?.equippedOutfit?.(normal.pilotClass)||null};}
    return {pilotClass:'refractor',campaignWeapon:campaign().equippedWeapon('refractor'),campaignOutfit:campaign().equippedOutfit?.('refractor')||null, pilotLook:pilotLook('refractor'), skin:'default', suit:Cosmetics.fullSet('default'),
      starter:[], skillExclusions:[], weapon:'standard', autoSkill:false, ...Object.fromEntries(Object.keys(STATS).map(id=>[id,0]))};
  }, loadout: (seat = 0) => { const id=pilotClass(seat), p = pilotProfile(profile(),id); return { pilotClass: id, pilotLook: pilotLook(id), skin: p.skin, suit: { ...p.suit }, starter: [...p.starter], skillExclusions: [...p.skillExclusions], weapon: p.primaryWeapon, autoSkill: p.autoSkill, ...Object.fromEntries(Object.keys(STATS).map(id => [id, p[id]])) } }, recordRun, settings: () => ({ ...options }), setSetting };
  campaign()?.subscribe(() => { if (!busy && ['upgrades','locker','pilots'].includes(panel)) render(); });
  connectStatus();
  if (cloud()?.ready) Promise.resolve(cloud().ready()).then(() => { connectStatus(); if (panel === 'account' && !busy) render(); return refresh() }).catch(() => { });
})();
