/* Local campaign progress. Never used to authorize an online reward, rank, or account change. */
((root, factory) => {
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NeonCampaign = api.createCampaign({
    storage: () => root.localStorage,
    cloud: () => root.NeonCloud,
    lock: (name, task) => root.navigator?.locks?.request ? root.navigator.locks.request(name, task) : Promise.resolve().then(task),
    onStorage: handler => root.addEventListener('storage', handler)
  });
})(typeof window !== 'undefined' ? window : globalThis, () => {
  'use strict';
  const MILKY = 'milky-way', ANDROMEDA = 'andromeda', PILOT = 'refractor';
  const STORAGE_PREFIX = 'neon-survivor.campaign.local.v1:';
  const BOSS = Object.freeze({ [MILKY]: 'eternity', [ANDROMEDA]: 'living-prism' });
  const STATS = Object.freeze(['xp', 'mag', 'hp', 'dmg', 'speed', 'regen', 'armor', 'ability']);
  const PILOTS = Object.freeze(['explorer', 'aurora', 'bastion', 'vector', 'harpoon', PILOT]);
  const WEAPONS = Object.freeze(["andromeda_nebula","andromeda_graviton","andromeda_pulsar"]);
  const BASE_CAP = 5, GALAXY_CAP = 10, MAX_CREDITS = 100000;
  const COSTS = Object.freeze([1, 2, 3, 4, 5]);
  const REFRACTOR_COSTS = Object.freeze([1, 1, 1, 2, 2, 2, 3, 4, 5, 6]);
  const bounded = (x, max) => Number.isSafeInteger(x) && x >= 0 ? Math.min(x, max) : 0;
  const cleanTraining = value => Object.fromEntries(PILOTS.flatMap(id => {
    const ranks = Object.fromEntries(STATS.map(stat => [stat, bounded(value?.[id]?.[stat], id === PILOT ? GALAXY_CAP : GALAXY_CAP - BASE_CAP)]).filter(row => row[1]));
    return Object.keys(ranks).length ? [[id, ranks]] : [];
  }));
  function cleanState(raw) {
    const milkyWon = raw?.milkyWon === true, andromedaWon = milkyWon && raw?.andromedaWon === true;
    return {
      milkyWon, andromedaWon,
      credits: milkyWon ? bounded(raw?.credits, MAX_CREDITS) : 0,
      training: milkyWon ? cleanTraining(raw?.training) : {},
      arsenal: milkyWon ? Object.fromEntries(PILOTS.filter(id=>id!==PILOT||andromedaWon).filter(id=>WEAPONS.includes(raw?.arsenal?.[id])).map(id=>[id,raw.arsenal[id]])) : {},
      selection: andromedaWon && raw?.selection === PILOT ? PILOT : null,
      receipts: milkyWon && Array.isArray(raw?.receipts)
        ? [...new Set(raw.receipts.filter(id => typeof id === 'string' && /^[a-zA-Z0-9._:-]{1,100}$/.test(id)))].slice(0, 40) : []
    };
  }
  function createCampaign({ storage, cloud = () => null, lock, onStorage } = {}) {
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
      return galaxyId === MILKY || galaxyId === ANDROMEDA && getState().milkyWon;
    }
    function ownsPilot(id) { return id === PILOT && getState().andromedaWon; }
    function completeRun(run) {
      const done = { saved: false, unlockedGalaxy: null, unlockedPilot: null, creditsEarned: 0 };
      const galaxy = run?.galaxyId, account = owner();
      if (!account || run?.owner !== account || !Object.hasOwn(BOSS, galaxy) ||
          run.outcome !== 'victory' || run.finalBossDefeated !== true || run.bossId !== BOSS[galaxy] ||
          !['solo', 'local'].includes(run.mode) || run.assisted || run.resumed || run.preview ||
          !Number.isFinite(run.elapsedSeconds) || run.elapsedSeconds < (galaxy === MILKY ? 2400 : 1)) return done;
      const before = getState(account), first = galaxy === MILKY ? !before.milkyWon : !before.andromedaWon;
      if (galaxy === ANDROMEDA && !before.milkyWon) return done;
      const id = typeof run.runId === 'string' && /^[a-zA-Z0-9._:-]{1,100}$/.test(run.runId) ? run.runId : null;
      if ((!first && !id) || (id && before.receipts.includes(id))) return done;
      const reward = galaxy === MILKY ? (first ? 12 : 0) : (first ? 20 : 6);
      if (!first && !reward) return done;
      const next = {
        ...before, milkyWon: before.milkyWon || galaxy === MILKY, andromedaWon: before.andromedaWon || galaxy === ANDROMEDA,
        credits: Math.min(MAX_CREDITS, before.credits + reward), receipts: id ? [id, ...before.receipts] : before.receipts
      };
      if (!write(account, next)) return done;
      return {
        saved: true,
        unlockedGalaxy: first && galaxy === MILKY ? ANDROMEDA : null,
        unlockedPilot: first && galaxy === ANDROMEDA ? PILOT : null,
        creditsEarned: next.credits - before.credits
      };
    }
    function trainingFor(state, galaxyId, pilotId, statId, baseRank) {
      const base = pilotId === PILOT ? 0 : bounded(baseRank, BASE_CAP);
      const eligible = galaxyId === ANDROMEDA && state.milkyWon && PILOTS.includes(pilotId) &&
        STATS.includes(statId) && (pilotId !== PILOT || state.andromedaWon);
      const cap = eligible ? GALAXY_CAP : BASE_CAP;
      const bonus = eligible ? state.training[pilotId]?.[statId] ?? 0 : 0;
      const cost = eligible && pilotId === PILOT ? REFRACTOR_COSTS[bonus] ?? null : eligible && base === BASE_CAP ? COSTS[bonus] ?? null : null;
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
    function subscribe(listener) {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
    onStorage?.(event => { const account = owner(); if (account && (event.key === key(account) || event.key === null)) emit(getState()); });
    return Object.freeze({
      owner, getState, isUnlocked, completeRun, ownsPilot,
      equippedPilot: () => getState().selection, equipPilot, subscribe,
      training, buyTraining, equippedWeapon:id=>getState().arsenal[id]??null,equipWeapon,weapons:WEAPONS, effectiveRank: (...args) => training(...args).rank
    });
  }
  return Object.freeze({ createCampaign, MILKY, ANDROMEDA, PILOT, BOSS, STATS, PILOTS, BASE_CAP, GALAXY_CAP, STORAGE_PREFIX });
});