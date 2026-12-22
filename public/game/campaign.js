/* Local campaign progress. Never used to authorize an online reward, rank, or account change. */
((root, factory) => {
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NeonCampaign = api.createCampaign({
    storage: () => root.localStorage,
    cloud: () => root.NeonCloud,
    catalog: () => root.NeonExpeditions?.catalog,
    lock: (name, task) => root.navigator?.locks?.request ? root.navigator.locks.request(name, task) : Promise.resolve().then(task),
    onStorage: handler => root.addEventListener('storage', handler)
  });
})(typeof window !== 'undefined' ? window : globalThis, () => {
  'use strict';
  const MILKY = 'milky-way', ANDROMEDA = 'andromeda', PILOT = 'refractor';
  const STORAGE_PREFIX = 'neon-survivor.campaign.local.v1:';
  const ROUTE = Object.freeze([MILKY,ANDROMEDA,'kairon','asterion','thalass','velar','nox']);
  const NAMES = Object.freeze(['Vía Láctea','Andrómeda','Nébula de Kairon','Forja de Asterion','Abismo de Thalass','Cronos de Velar','Eclipse de Nox']);
  const BOSS = Object.freeze({ [MILKY]: 'eternity', [ANDROMEDA]: 'living-prism',kairon:'heart-kairon',asterion:'asterion',thalass:'thalass',velar:'velar',nox:'nox' });
  const rankCap=id=>BASE_CAP*(Math.max(0,ROUTE.indexOf(id))+1);
  const isUnlockedIn=(state,id)=>ROUTE.includes(id)&&ROUTE.indexOf(id)<=state.victories.length;
  const highest=state=>ROUTE[Math.min(ROUTE.length-1,state.victories.length)];
  const safe=id=>typeof id==='string'&&/^[a-zA-Z0-9._:-]{1,100}$/.test(id);
  const STATS = Object.freeze(['xp', 'mag', 'hp', 'dmg', 'speed', 'regen', 'armor', 'ability']);
  const PILOTS = Object.freeze(['explorer', 'aurora', 'bastion', 'vector', 'harpoon', PILOT]);
  const WEAPONS = Object.freeze(["andromeda_nebula","andromeda_graviton","andromeda_pulsar"]);
  const BASE_CAP = 5, GALAXY_CAP = 10, MAX_CREDITS = 100000;
  const COSTS = Object.freeze([1, 2, 3, 4, 5]);
  const REFRACTOR_COSTS = Object.freeze([1, 1, 1, 2, 2, 2, 3, 4, 5, 6]);
  const bounded = (x, max) => Number.isSafeInteger(x) && x >= 0 ? Math.min(x, max) : 0;
  const cleanTraining = (value,cap) => Object.fromEntries(PILOTS.flatMap(id => {
    const ranks = Object.fromEntries(STATS.map(stat => [stat, bounded(value?.[id]?.[stat], id === PILOT ? cap : cap - BASE_CAP)]).filter(row => row[1]));
    return Object.keys(ranks).length ? [[id, ranks]] : [];
  }));
  function cleanState(raw) {
    const cleared=new Set(Array.isArray(raw?.victories)?raw.victories:[]);
    if(raw?.milkyWon===true)cleared.add(MILKY);
    if(raw?.andromedaWon===true&&cleared.has(MILKY))cleared.add(ANDROMEDA);
    const victories=[];for(const id of ROUTE){if(!cleared.has(id))break;victories.push(id);}
    const milkyWon=victories.includes(MILKY),andromedaWon=victories.includes(ANDROMEDA);
    const cap=rankCap(highest({victories}));
    const outfits=milkyWon&&Array.isArray(raw?.outfits)?[...new Set(raw.outfits.filter(safe))].slice(0,40):[];
    return {
      milkyWon, andromedaWon, victories, outfits,
      outfitEquipment:Object.fromEntries(PILOTS.filter(id=>id!==PILOT||andromedaWon).filter(id=>outfits.includes(raw?.outfitEquipment?.[id])).map(id=>[id,raw.outfitEquipment[id]])),
      credits: milkyWon ? bounded(raw?.credits, MAX_CREDITS) : 0,
      training: milkyWon ? cleanTraining(raw?.training,cap) : {},
      arsenal: milkyWon ? Object.fromEntries(PILOTS.filter(id=>id!==PILOT||andromedaWon).filter(id=>WEAPONS.includes(raw?.arsenal?.[id])).map(id=>[id,raw.arsenal[id]])) : {},
      selection: andromedaWon && raw?.selection === PILOT ? PILOT : null,
      receipts: milkyWon && Array.isArray(raw?.receipts)
        ? [...new Set(raw.receipts.filter(id => typeof id === 'string' && /^[a-zA-Z0-9._:-]{1,100}$/.test(id)))].slice(0, 40) : []
    };
  }
  function createCampaign({ storage, cloud = () => null, catalog=()=>null, lock, onStorage } = {}) {
    const listeners = new Set();
    function owner() {
      const current = cloud();
      if (!current?.status?.().signedIn) return 'guest';
      const identity = current.flightOwner?.();
      return typeof identity === 'string' && identity && identity !== 'guest' ? 'account:' + identity : null;
    }
    const key = account => STORAGE_PREFIX + encodeURIComponent(account);
    function getState(account = owner()) {
      if (!account) return cleanState(null);
      try { return cleanState(JSON.parse(storage().getItem(key(account)))); }
      catch { return cleanState(null); }
    }
    function emit(state) {
      for (const listener of listeners) {
        try { listener(state); } catch { /* a render callback must not affect saved progress */ }
      }
    }
    function write(account, state) {
      if (!account || account !== owner()) return false;
      try { storage().setItem(key(account), JSON.stringify(cleanState(state))); }
      catch { return false; }
      emit(getState(account));
      return true;
    }
    function isUnlocked(galaxyId) {
      return isUnlockedIn(getState(),galaxyId);
    }
    function ownsPilot(id) { return id === PILOT && getState().andromedaWon; }
    function completeRun(run) {
      const done = { saved: false, unlockedGalaxy: null, unlockedPilot: null, creditsEarned: 0 };
      const galaxy = run?.galaxyId, account = owner();
      if (!account || run?.owner !== account || !Object.hasOwn(BOSS, galaxy) ||
          run.outcome !== 'victory' || run.finalBossDefeated !== true || run.bossId !== BOSS[galaxy] ||
          !(run.mode==='solo'||(galaxy!==ANDROMEDA&&run.mode==='local')) || run.assisted || run.resumed || run.preview ||
          !Number.isFinite(run.elapsedSeconds) || run.elapsedSeconds < (galaxy === MILKY ? 2400 : galaxy===ANDROMEDA?1:1200)) return done;
      const before=getState(account), index=ROUTE.indexOf(galaxy), first=!before.victories.includes(galaxy);
      if(!isUnlockedIn(before,galaxy))return done;
      const id = typeof run.runId === 'string' && /^[a-zA-Z0-9._:-]{1,100}$/.test(run.runId) ? run.runId : null;
      if ((index>=2&&!id)||(!first && !id) || (id && before.receipts.includes(id))) return done;
      const reward=first?[12,20,35,55,80,110,150][index]:[0,6,10,16,24,32,45][index];
      if (!first && !reward) return done;
      const next = {
        ...before, milkyWon:before.milkyWon||galaxy===MILKY,andromedaWon:before.andromedaWon||galaxy===ANDROMEDA,victories:first?[...before.victories,galaxy]:before.victories,
        credits: Math.min(MAX_CREDITS, before.credits + reward), receipts: id ? [id, ...before.receipts] : before.receipts
      };
      if (!write(account, next)) return done;
      return {
        saved: true,
        unlockedGalaxy:first?ROUTE[index+1]||null:null,
        unlockedPilot: first && galaxy === ANDROMEDA ? PILOT : null,
        creditsEarned: next.credits - before.credits
      };
    }
    function trainingFor(state, galaxyId, pilotId, statId, baseRank) {
      const base = pilotId === PILOT ? 0 : bounded(baseRank, BASE_CAP);
      const eligible = galaxyId!==MILKY && isUnlockedIn(state,galaxyId) && PILOTS.includes(pilotId) &&
        STATS.includes(statId) && (pilotId !== PILOT || state.andromedaWon);
      const cap=eligible?rankCap(galaxyId):BASE_CAP;
      const bonus=eligible?Math.min(state.training[pilotId]?.[statId]??0,cap-(pilotId===PILOT?0:BASE_CAP)):0;
      const cost=eligible&&base+bonus<cap&&(pilotId===PILOT||base===BASE_CAP)
        ? pilotId===PILOT ? REFRACTOR_COSTS[bonus]??(bonus-3) : COSTS[bonus]??(bonus+1) : null;
      return { rank: base + bonus, cap, bonus, cost, credits: state.credits, canBuy: cost !== null && state.credits >= cost };
    }
    function training(galaxyId, pilotId, statId, baseRank) {
      return trainingFor(getState(), galaxyId, pilotId, statId, baseRank);
    }
    function buyTraining(galaxyId, pilotId, statId, baseRank) {
      const account = owner();
      if (!account) return Promise.resolve(null);
      const apply = () => {
        if (owner() !== account) return null;
        const state = getState(account), row = trainingFor(state, galaxyId, pilotId, statId, baseRank);
        if (!row.canBuy) return null;
        state.training[pilotId] ||= {};
        state.training[pilotId][statId] = row.bonus + 1;
        state.credits -= row.cost;
        return write(account, state) ? trainingFor(state, galaxyId, pilotId, statId, baseRank) : null;
      };
      return lock ? lock(key(account), apply) : Promise.resolve().then(apply);
    }
    function equipPilot(id) {
      const account = owner(), state = getState(account);
      if (id !== null && (id !== PILOT || !state.andromedaWon)) return false;
      return write(account, { ...state, selection: id });
    }
    function equipWeapon(pilotId,id){const account=owner(),state=getState(account);if(!state.milkyWon||!PILOTS.includes(pilotId)||(pilotId===PILOT&&!state.andromedaWon)||(id!==null&&!WEAPONS.includes(id)))return false; const arsenal={...state.arsenal}; if(id===null) delete arsenal[pilotId]; else arsenal[pilotId]=id; return write(account,{...state,arsenal});}
    function outfitCatalog(){
      const data=catalog()||{};
      return ROUTE.slice(2).flatMap(galaxyId=>(data[galaxyId]?.destinations||[]).flatMap(destination=>{
        const reward=destination.reward,id=typeof reward?.value==='string'?reward.value:reward?.value?.id||reward?.id;
        return reward?.kind==='outfit'&&safe(id)?[{id,name:reward.name||id,galaxyId,encounterId:destination.id,bossId:destination.boss?.id}]:[];
      }));
    }
    function claimOutfit(run){
      const account=owner();if(!account||run?.owner!==account||!['solo','local'].includes(run.mode)||run.preview||run.assisted||run.resumed||run.defeated!==true||!safe(run.runId)||!isUnlocked(run.galaxyId))return false;
      const e=outfitCatalog().find(o=>o.id===run.outfitId&&o.galaxyId===run.galaxyId&&(o.encounterId===run.encounterId||o.bossId===run.encounterId));
      if(!e)return false;const state=getState(account);if(state.outfits.includes(e.id))return false;
      return write(account,{...state,outfits:[...state.outfits,e.id]});
    }
    const ownsOutfit=id=>getState().outfits.includes(id)&&outfitCatalog().some(o=>o.id===id);
    function equipOutfit(pilotId,id){
      const account=owner(),state=getState(account);if(!PILOTS.includes(pilotId)||(pilotId===PILOT&&!state.andromedaWon)||(id!==null&&!ownsOutfit(id)))return false;
      const outfitEquipment={...state.outfitEquipment};if(id===null)delete outfitEquipment[pilotId];else outfitEquipment[pilotId]=id;
      return write(account,{...state,outfitEquipment});
    }
    function subscribe(listener) {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
    onStorage?.(event => { const account = owner(); if (account && (event.key === key(account) || event.key === null)) emit(getState()); });
    return Object.freeze({
      owner, getState, isUnlocked, completeRun, ownsPilot, route:ROUTE, rankCap, highestUnlocked:()=>highest(getState()), nameFor:id=>NAMES[ROUTE.indexOf(id)]||id,
      equippedPilot: () => getState().selection, equipPilot, subscribe,
      training,buyTraining,claimOutfit,ownsOutfit,equipOutfit,outfitCatalog,equippedOutfit:id=>{const x=getState().outfitEquipment[id];return ownsOutfit(x)?x:null;}, equippedWeapon:id=>getState().arsenal[id]??null,equipWeapon,weapons:WEAPONS, effectiveRank: (...args) => training(...args).rank
    });
  }
  return Object.freeze({ createCampaign, MILKY, ANDROMEDA, PILOT, BOSS, STATS, PILOTS, BASE_CAP, GALAXY_CAP, STORAGE_PREFIX, ROUTE, rankCap });
});