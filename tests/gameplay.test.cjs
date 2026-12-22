'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const here = path.join(__dirname, '..', 'public', 'game');
const art = fs.readFileSync(path.join(here, 'pixel-art.js'), 'utf8');
const libs = ['world.js', 'enemies.js', 'ship-encounters.js', 'skills.js', 'suits.js', 'darkness.js', 'pilots.js'].map(file => fs.readFileSync(path.join(here, file), 'utf8'));
const game = fs.readFileSync(path.join(here, 'game.js'), 'utf8').replace(/\}\)\(\);\s*$/, `
window.__test={enterEndless,nextWave,start,update,setPause,onPacket,updateLobby,actor,openLvl,attackPlayer,grantXp,choicesAfter,enterShip,killB,shipHit,primary,shipPlan:(...args)=>Ships.plan(...args),sendSnapshot,connect:connection=>{net=connection;},finalAI,makeEternityEcho,tickEchoBrood,tickEchoSummons,beginFinalAttack,tickFinalAttack,inWaveCover,finalDamage,paintBossHud,drawEnemyHealth,paintContext:()=>cx,hurt,finish,orbits,pickLv,pickRemote,lvUp,openPortal,enterRift,returnFromRift,movePlayer,syncPortalHint,activate,dmg,paintPortalMarker,
 get:()=>({eternityDefeatedAt,endless,endlessWave,upgradeFor,shipCleared,RG,P,players,portal,arena,riftMode,finalStarted,riftWins,mainTime,T,wave,score,boss,E,G,B,EB,st,rewarding,pickSerial,opts,seed,riftPhase,world,cam,marker}),
 set:o=>{if('mainTime' in o)mainTime=o.mainTime;if('t' in o)T=o.t;if('portal' in o)portal=o.portal;if('waveT' in o)waveT=o.waveT;if('spawnT' in o)spawnT=o.spawnT;}
};})();`);
function setup(finalStart, weapon, autoSkill, pilotConfig = {}) {
    const draws = new Proxy({}, { get: (target, k) => target[k] || (() => { }), set: (t, k, v) => (t[k] = v, true) });
    const map = new Map(), reports = [], listeners = {}; let starts = 0;
    function el(id) {
        if (map.has(id)) return map.get(id); const flags = new Set(), styles = {};
        const v = { dataset: {}, children: [], getContext: () => draws, getBoundingClientRect: () => ({ width: 1000, height: 620 }), style: styles, textContent: '', firstChild: { textContent: '' }, classList: { add: k => flags.add(k), remove: k => flags.delete(k), contains: k => flags.has(k), toggle: (k, on) => { if (on ?? !flags.has(k)) flags.add(k); else flags.delete(k) } }, setAttribute() { }, addEventListener() { }, close() { } };
        v.appendChild = () => {}; v.append = () => {}; if (id === 'gameCanvas') v.parentElement = el('game-surface'); map.set(id, v); return v;
    }
    const sandbox = {
        window: { NeonCloud: { beginRun() { starts++ } }, NeonHangar: { settings: () => ({ sound: false, graphics: 'high', shake: false, controls: 'both' }), loadout: () => ({ skin: 'ion', weapon, autoSkill, hp: 2, dmg: 2, speed: 2, regen: 2, armor: 2, ability: 2, ...pilotConfig }), recordRun: r => reports.push(r) }, addEventListener: (k, fn) => listeners[k] = fn },
        document: { body: { dataset: { eternityStartSeconds: finalStart } }, getElementById: el, createElement: () => el(Symbol()), addEventListener: () => { } },
        requestAnimationFrame() { }, ResizeObserver: class { observe() { } }, performance: { now: () => 2000 }, setTimeout() { }, clearTimeout() { }, setInterval() { return 1 }, clearInterval() { },
        localStorage: { getItem() { return '0' }, setItem() { } }, location: { protocol: 'http:', origin: 'http://localhost:3000' }, console
    };
    vm.createContext(sandbox); vm.runInContext(art, sandbox); libs.forEach(code => vm.runInContext(code, sandbox)); vm.runInContext(game, sandbox);
    return { g: sandbox.window.__test, listeners, skills: sandbox.window.NeonSkills, foes: sandbox.window.NeonEnemies, art: sandbox.window.NeonArt, world: sandbox.window.NeonWorld, el, reports, starts: () => starts };
}
function launchRift(g) {
    g.set({ mainTime: 186, spawnT: Infinity }); g.update(1 / 60);
    const { portal, P } = g.get(); assert.ok(portal); assert.ok(Math.hypot(portal.x - P.x, portal.y - P.y) > 320);
    P.x = portal.x; P.y = portal.y; g.update(1 / 60); assert.ok(g.get().riftMode); assert.equal(g.get().E.length, 0); assert.ok(g.get().boss);
}
test('deterministic solid meteors/planets and protected starting area', () => {
    const { world, art, g } = setup(); g.start('solo', 17); const { P } = g.get();
    assert.equal(world.solid(P.x, P.y, P.r, 17), false);
    let rock; for (let x = -6; x < 5 && !rock; x++) for (let y = -5; y < 5 && !rock; y++) {
        const o = world.objectAt(x, y, 17); if (o?.type === 'rock') rock = o;
    }
    assert.ok(rock);
    assert.equal(JSON.stringify(rock), JSON.stringify(world.objectAt(Math.floor(rock.x / world.CELL), Math.floor(rock.y / world.CELL), 17)));
    P.x = rock.x; P.y = rock.y;
    g.movePlayer(1 / 60, P, {}, [null, null, null, null, null, null, null, null]);
    assert.ok(Math.hypot(P.x - rock.x, P.y - rock.y) + 1e-6 >= P.r + rock.r);
});
test('real local co-op movement drifts both pilots toward a well and allows them to escape by thrust', () => {
    const {g, world} = setup(); g.start('local', 41); g.set({spawnT: Infinity});
    const well = world.objectAt(2, 1, 41), [a, b] = g.get().players;
    const gap = p => Math.hypot(p.x - well.x, p.y - well.y);
    a.x = well.x + well.reach + 15; a.y = well.y;
    b.x = well.x - well.reach - 15; b.y = well.y;
    const first = gap(a), second = gap(b); g.update(1 / 60);
    assert.ok(gap(a) < first && gap(b) < second);
    const after = gap(a), moveRight = ['d',null,null,null,null,null,null,null];
    g.movePlayer(1/60, a, {d:true}, moveRight); assert.ok(gap(a) > after);
});
test('co-op wave one emits exactly one enemy per connected pilot on the same host tick', () => {
    for(const n of [1,2,3,4]) {
        const { g }=setup();
        g.start(n===1?'solo':n===2?'local':'host',41,Array.from({length:n-1},(_,i)=>({slot:i+1})));
        g.set({spawnT:0});g.update(1/60);
        assert.equal(g.get().E.length,n);
    }
    const {g}=setup();g.start('host',41,[{slot:1},{slot:2},{slot:3}]);
    g.get().players[1].offline=true;g.set({spawnT:0});g.update(1/60);
    assert.equal(g.get().E.length,3);
});
test('co-op kills and crystals only advance the pilot who earned them', () => {
    const { g }=setup();g.start('local',41);g.set({spawnT:Infinity});
    const {players:[a,b],E,G}=g.get();
    const enemy={x:240,y:160,xp:2,hp:2,r:8,pt:10,c:'#aaf',cd:2,atk:10,hit:0,ph:0};
    E.push(enemy);g.dmg(enemy,2,b);g.update(1/60);
    assert.equal(a.xp,0);assert.equal(b.xp,1);assert.equal(G.length,1);
    Object.assign(G[0],{x:a.x,y:a.y});g.update(1/60);
    assert.equal(a.xp,2);assert.equal(b.xp,1);
    a.xpGain=2;assert.equal(g.grantXp(a,2),4);assert.equal(b.xp,1);
});
test('co-op rescue satellite heals and grants XP to its claimant only', () => {
    const {g,world}=setup();g.start('local',41);g.set({spawnT:Infinity});
    const [a,b]=g.get().players, sat=world.objectAt(1,0,41);
    assert.equal(sat.type,'satellite');
    Object.assign(b,{x:sat.x,y:sat.y,hp:50});b.next=999;
    for(let i=0;i<120;i++)g.update(1/60);
    assert.equal(a.xp,0);assert.equal(b.xp,sat.xp);assert.ok(b.hp>=78);
});
test('online snapshots retain each crew member’s own XP and follow the guest seat', () => {
    const host=setup(),guest=setup(),frames=[];
    host.g.connect({isHost:true,transport:'cloud',send:f=>frames.push(structuredClone(f))});
    host.g.start('host',42,[{slot:1},{slot:2},{slot:3}]);
    host.g.grantXp(host.g.get().players[0],1);host.g.grantXp(host.g.get().players[2],4);
    guest.g.connect({isHost:false,slot:2,transport:'cloud',send(){}});
    host.g.sendSnapshot();guest.g.onPacket(frames.at(-1));
    assert.deepEqual(Array.from(guest.g.get().players,p=>p.xp),[1,0,4,0]);
    assert.equal(guest.g.actor().xp,4);
});
test('a rift core uses the collecting pilot’s level threshold without sharing XP', () => {
    const {g}=setup();g.start('local',41);launchRift(g);
    const {players:[a,b],boss}=g.get();a.next=900;b.next=18;
    boss.hp=0;g.update(1/60);
    const core=g.get().G.find(x=>x.core);
    Object.assign(core,{x:b.x,y:b.y});g.update(1/60);
    assert.equal(a.xp,0);assert.equal(a.lvl,1);assert.equal(b.lvl,2);
});
test('black hole direction then defeat restores run coordinates, HP, rewards and score', () => {
    const { g, el, reports } = setup(); g.start('solo', 1);
    const p = g.get().P; p.hp = 51;
    g.set({ mainTime: 186, spawnT: Infinity }); g.update(1 / 60); let portal = g.get().portal;
    g.syncPortalHint(); assert.match(el('portalHint').textContent, /AGUJERO NEGRO/);
    p.x = portal.x; p.y = portal.y; g.update(1 / 60);
    let state = g.get(); assert.ok(state.arena); assert.equal(state.E.length, 0); assert.equal(state.P.x, -42); assert.equal(state.P.y, 140);
    state.P.inv = 0; g.hurt(state.P, 9999); g.update(1 / 60);
    state = g.get(); assert.equal(state.st, 'playing'); assert.equal(state.riftMode, false); assert.equal(state.riftWins, 0); assert.equal(state.P.x, portal.x); assert.ok(Math.abs(state.P.hp - 51) < .05); assert.equal(state.score, 0); assert.equal(reports.length, 0);
});
test('rift completion waits for manual loot, XP upgrades, and irreversible skill fusion', () => {
    const { g, starts, reports, skills } = setup(); g.start('solo', 70);
    for (const id of ['dash','nova','cryo','aegis']) skills.acquire(g.get().P.slots, id);
    launchRift(g);
    assert.equal(starts(), 1);
    // Keep loot outside the short pickup radius.
    g.get().boss.x = 0; g.get().boss.y = -220; g.get().boss.hp = 0; g.update(1 / 60);
    assert.equal(g.get().riftWins, 0); assert.equal(g.get().riftPhase, 'loot'); assert.equal(g.get().st, 'playing');
    g.set({ t: 2000 }); g.update(1 / 60);
    assert.equal(g.get().riftMode, true, 'victorious rift no longer times out');
    const core = g.get().G.find(x => x.core), p = g.get().P;
    p.x = core.x; p.y = core.y; g.update(1 / 60);
    assert.equal(g.get().st, 'levelup'); assert.equal(g.get().rewarding, false);
    while (g.get().st === 'levelup' && !g.get().rewarding) g.pickLv(0);
    assert.equal(g.get().riftMode, true); assert.equal(g.get().rewarding, true);
    assert.match(g.get().opts[0].n, /FUSIONAR/); g.pickLv(0);
    assert.ok(g.get().opts.some(o => o.fusion === 'first'));
    g.pickLv(g.get().opts.findIndex(o => o.fusion === 'back'));
    assert.equal(g.get().opts[0].fusion, 'menu'); g.pickLv(0);
    g.pickLv(g.get().opts.findIndex(o => o.fusion === 'first'));
    g.pickLv(g.get().opts.findIndex(o => o.fusion === 'second'));
    const out = g.get(); assert.equal(out.riftWins, 1); assert.equal(out.riftMode, false); assert.ok(out.P.slots.some(s => s?.ids.length === 2));
    out.P.orbs = 3;
    for (let i = 0; i < 5; i++) { out.P.x += 38; out.P.y -= 17; g.orbits(out.P, (x, y) => assert.ok(Math.abs(Math.hypot(x - out.P.x, y - out.P.y) - 62) < 1e-6)) }
    g.finish(false); g.finish(false); assert.equal(reports.length, 1); assert.equal(reports[0].mode, 'solo'); assert.equal(reports[0].rifts, 1);
});

test('survival continues above wave five and cooperative portal restores both players', () => {
    const { g } = setup(); g.start('local', 1); g.set({ spawnT: Infinity });
    for (let i = 0; i < 8; i++) { g.set({ waveT: 33 }); g.update(1 / 60) }
    assert.equal(g.get().wave, 9); assert.equal(g.get().st, 'playing');
    launchRift(g);
    assert.equal(g.get().players.length, 2);
    for (const p of g.get().players) { p.inv = 0; g.hurt(p, 99999) }
    g.update(1 / 60); assert.equal(g.get().riftMode, false); assert.ok(g.get().players.every(p => p.hp > 0));
});

test('numbered skill slots apply effects with cooldown and permanent improvements', () => {
    const { g, skills } = setup(); g.start('solo', 42);
    assert.ok(g.get().P.slots.every(s => s === null));
    g.get().P.xp = g.get().P.next; g.lvUp();
    assert.equal(g.get().opts.length, 3); assert.equal(g.get().opts.filter(o => o.skill).length, 1);
    g.pickLv(0); assert.equal(skills.idsOf(g.get().P.slots).length, 1);
    g.get().P.slots = skills.create();
    for (const id of ['dash','nova','missiles','mend']) skills.acquire(g.get().P.slots, id);
    const p = g.get().P; assert.equal(p.max, 116); assert.equal(p.regen, .6); assert.equal(p.armor, .08); assert.equal(p.cooldownMod, .9);
    assert.equal(g.activate(p, 0), true); assert.ok(p.dash > 0);
    assert.equal(g.activate(p, 0), false); assert.equal(g.activate(p, 2), true); assert.equal(g.get().B.length, 5);
    p.hp = 50; assert.equal(g.activate(p, 3), true); assert.ok(p.hp > 50);
    const cd = p.slots[3].left;
    g.update(1 / 60); assert.ok(p.slots[3].left < cd);
});
test('at minute 20 La Eternidad takes over a larger confined sky arena, cannot die, and records each pilot’s damage', () => {
    const { g, world, el, reports } = setup(); g.start('local', 56);
    g.set({ mainTime: 1199, spawnT: Infinity }); g.update(1 / 60); assert.equal(g.get().boss, null);
    const savedHP = g.get().P.hp = 75;
    g.get().E.push({ x: -700, y: -700 }); g.get().EB.push({ x: 300, y: 300 });
    g.set({ mainTime: 1200 }); g.update(1 / 60);
    const first = g.get(), b = first.boss, [p, ally] = first.players;
    assert.equal(b.nm, 'LA ETERNIDAD'); assert.ok(b.final);
    assert.equal(first.finalStarted, true); assert.equal(first.riftMode, false); assert.equal(first.portal, null);
    assert.equal(first.E.length, 0); assert.equal(first.EB.length, 0);
    assert.ok(el('game').classList.contains('celestial-arena')); assert.equal(el('district').textContent, 'ESPEJO CELESTE');
    assert.ok(p.x < 0 && ally.x > 0 && Math.hypot(p.x, p.y) < 200);
    assert.ok(Math.abs(savedHP - p.hp) < .02, 'the transition keeps the current run HP');
    const keys = [null,null,null,null,null,null,null,null];
    p.x = world.SKY_RADIUS + 80; p.y = 0; g.movePlayer(1/60,p,{},keys);
    assert.ok(Math.hypot(p.x,p.y) <= world.SKY_RADIUS - p.r + 1e-8);
    const obs = world.skyPillars[0]; p.x = obs.x; p.y = obs.y; g.movePlayer(1/60,p,{},keys);
    assert.ok(Math.hypot(p.x - obs.x,p.y - obs.y) >= p.r + obs.r);
    assert.ok(world.SKY_RADIUS > 620); assert.equal(world.skyPillars.length, 2);
    b.t = 156; b.summon = 0; g.update(1/60); assert.equal(b.ph,3);
    const echo = g.get().E.find(e => e.echo); assert.ok(echo && echo.max > 6000);
    g.dmg(echo, 12000, ally); assert.equal(g.finalDamage(), 0, 'Echo damage does not count');
    g.dmg(b, 85000, p); g.dmg(b, 9500, ally); g.update(1 / 60);
    assert.equal(g.get().st, 'playing'); assert.ok(b.hp > 0);
    assert.equal(g.finalDamage(), 94500);
    g.paintBossHud(p); assert.match(el('eternityStatus').textContent,/P1.*P2.*EQUIPO/);
    for (const pilot of [p, ally]) { pilot.inv = 0; g.hurt(pilot, 1e6); }
    assert.equal(g.get().st, 'ended'); assert.equal(reports[0].time, 1200);
    assert.equal(reports[0].eternityDamage, 85000, 'the local signed-in seat records its own damage');
    assert.match(el('finalEternity').textContent,/P2/);
    g.start('solo',56); assert.equal(g.get().finalStarted,false); assert.ok(!el('game').classList.contains('celestial-arena'));
});
test('four ranks alter the power and cooldown; fused ranks survive, max locks slots and fallback rewards work', () => {
    const {g, skills: sk} = setup(); g.start('solo', 10);
    const slots = g.get().P.slots, casts = [];
    assert.equal(sk.poolFor("explorer").length, 20);
    for (const id of ['dash','nova','missiles','mend']) assert.ok(sk.acquire(slots, id));
    assert.equal(sk.acquire(slots, 'blink'), false);
    assert.ok(sk.use(slots, 0, .75, (id,r) => casts.push([id,r])));
    const baseTime = slots[0].total;
    sk.tick(slots, 50);
    for (let i=0;i<3;i++) assert.ok(sk.upgrade(slots,'dash'));
    assert.equal(sk.upgrade(slots,'dash'), false);
    assert.ok(sk.maxed(slots[0])); assert.ok(sk.power(4) > sk.power(1));
    assert.ok(sk.use(slots, 0, .75, (id,r) => casts.push([id,r])));
    assert.equal(slots[0].total, 2); assert.ok(baseTime > 2);
    assert.ok(sk.fuse(slots,0,1)); assert.ok(sk.fuse(slots,0,2)); assert.ok(sk.fuse(slots,0,3));
    assert.equal(slots[0].ids.length,4); assert.ok(sk.acquire(slots,'cryo')); assert.equal(sk.fuse(slots,0,1), false);
    assert.ok(sk.acquire(slots,'blink')); assert.equal(sk.acquire(slots,'nova'), false);
    assert.equal(sk.rank(slots[0], 'dash'), 4);
    assert.ok(sk.acquire(slots,'aegis')); assert.equal(sk.acquire(slots,'warp'), false);
    for (const id of sk.idsOf(slots)) while (sk.upgrade(slots,id)) {}
    assert.ok(slots.every(sk.maxed));
    g.get().P.xp = g.get().P.next;
    g.lvUp();
    assert.equal(g.get().opts.length,3); assert.ok(g.get().opts.every(o => !o.skill));
    assert.deepEqual(casts, [['dash',1],['dash',4]]);
});
test('skill cards never crowd out passives; four slots can reach max rank by level 28', () => {
    const {g, skills} = setup(); g.start('solo',17); const p=g.get().P;
    for (let level=2; level<=30; level++) {
        p.xp=p.next; g.lvUp(p);
        const cards=g.get().opts, pick=cards.findIndex(o=>o.skill);
        assert.equal(cards.length,3);
        assert.ok(cards.filter(o=>!o.skill).length>=2);
        if (level>5 && level%2!==0) assert.equal(pick,-1);
        if (level===3) assert.ok(cards.some(o=>o.iconId==='multishot'));
        g.pickLv(pick<0 ? 0 : pick);
        if (level>=28) assert.ok(p.slots.every(slot=>slot && (skills.maxed(slot) || slot.ids.every(id=>['mend','rescue'].includes(id)))));
    }
});
test('a modeled minute-20 route with partial pickup reaches level 7 on the steeper opener', () => {
    const {g, skills, foes} = setup(); g.start('solo',17);
    g.set({spawnT:Infinity});
    const p=g.get().P;
    // 12 defeats/minute, one crystal out of two recovered, no satellite or rift loot.
    const encounters=['drone','drone','runner','shooter','tank','splitter','charger','sniper','leech','warden'];
    const finishChoices=()=>{
        g.choicesAfter();
        while(g.get().st==='levelup') {
            const i=g.get().opts.findIndex(o=>o.skill);
            const weapon=g.get().opts.findIndex(o=>o.iconId==='multishot');
            const stat=g.get().opts.findIndex(o=>!o.skill && o.iconId!=='xp' && o.iconId!=='multishot');
            g.pickLv(p.lvl===3 && weapon>=0 ? weapon : i>=0 ? i : stat);
        }
    };
    for(let i=0;i<240;i++) {
        const second=i*5, available=encounters.filter(id=>foes.catalog[id].unlock<=second);
        const stats=foes.stats(available[(i*7+Math.floor(i/2))%available.length],1+Math.floor(second/33),second);
        g.grantXp(p,1);
        if (i%2===0) g.grantXp(p,stats.xp);
        finishChoices();
    }
    const buildRanks=p.slots.map(slot=>slot?skills.rank(slot,slot.ids[0]):0);
    assert.equal(p.lvl,7);
    assert.deepEqual(Array.from(buildRanks).sort((a,b)=>a-b),[1,1,1,1]);
    assert.ok(p.multi>=2);
    g.set({mainTime:1200}); g.update(1/60);
    assert.equal(g.get().finalStarted,true);
    assert.deepEqual(p.slots.map(slot=>skills.rank(slot,slot.ids[0])),buildRanks);
});
test('disparo múltiple adds real projectiles and is not offered again above its cap', () => {
    const {g} = setup(); g.start('solo',41);const p=g.get().P;
    p.lvl=3;g.openLvl(false,p);
    g.pickLv(g.get().opts.findIndex(o=>o.iconId==='multishot'));
    assert.equal(p.multi,2);g.primary(p,0);
    assert.equal(g.get().B.length,2);
    assert.ok(g.get().B[0].vy<0 && g.get().B[1].vy>0);
    p.lvl=3;g.openLvl(false,p);g.pickLv(g.get().opts.findIndex(o=>o.iconId==='multishot'));
    assert.equal(p.multi,3);
    for(let i=0;i<12;i++) {p.lvl=3;g.openLvl(false,p);assert.ok(g.get().opts.every(o=>o.iconId!=='multishot'));}
    g.start('solo',41);assert.equal(g.get().P.multi,1);
});
test('portal labels are crisp DOM text and the direction marker stays on the viewport edge', () => {
    const { g } = setup(); g.start('solo', 56);
    const { cam, marker } = g.get();
    g.set({ portal: { x: cam.x + 1800, y: cam.y + 250, at: 240 } }); g.paintPortalMarker();
    assert.equal(marker.hidden, false); assert.ok(marker.classList.contains('is-direction'));
    assert.equal(parseFloat(marker.style.left), 921);
    assert.match(marker.textContent, /^Agujero Negro [→↘] - \d+ m$/);
    g.set({ portal: { x: cam.x + 400, y: cam.y + 220, at: 240 } }); g.paintPortalMarker();
    assert.equal(marker.classList.contains('is-direction'), false); assert.equal(marker.textContent, 'AGUJERO NEGRO');
});

for (const [mode, transport] of [['solo', null], ['local', null], ['host', 'lan'], ['host', 'cloud']]) {
    test('La Eternidad respects 20:00 even with stale exhibition HTML: ' + (transport || mode), () => {
        const { g, el } = setup('30');
        const frames = [];
        if (transport) g.connect({ isHost: true, transport, send: frame => frames.push(frame) });
        g.start(mode, 17);
        g.set({ mainTime: 29.995, spawnT: Infinity }); g.update(.01);
        assert.equal(g.get().finalStarted, false, 'no final boss at 00:30');
        g.set({ mainTime: 1199.97 }); g.update(.01);
        assert.equal(g.get().finalStarted, false, 'no final boss at 19:59');
        g.set({ mainTime: 1199.995 }); g.update(.01);
        assert.equal(g.get().boss.nm, 'LA ETERNIDAD');
        assert.equal(g.get().finalStarted, true);
        if (!transport) return;

        g.sendSnapshot();
        const finalFrame = structuredClone(frames.at(-1));
        const guest = setup('30');
        guest.g.connect({ isHost: false, transport, send() {} });
        const before = { ...finalFrame, finalStarted: false, boss: null, mainTime: 30, T: 30 };
        guest.g.onPacket(before);
        assert.equal(guest.g.get().finalStarted, false);
        guest.g.onPacket({ ...finalFrame, mainTime: 30, T: 30 });
        assert.equal(guest.g.get().finalStarted, false, 'reject a stale host final at 00:30');
        assert.match(guest.el('netStatus').textContent, /recargar/i);
        guest.g.onPacket(finalFrame);
        assert.equal(guest.g.get().boss.nm, 'LA ETERNIDAD');
        assert.equal(guest.el('district').textContent, 'ESPEJO CELESTE');
        assert.equal(el('district').textContent, 'ESPEJO CELESTE');
    });
}

test('sky leap marks a fixed zone, ignores hits while airborne, then damages only pilots inside once', () => {
    const {g,world} = setup(); g.start('local',31); g.set({mainTime:1200}); g.update(.01);
    const {boss,players}=g.get(); const [first,second]=players;
    for(const p of players){ p.inv=0; p.armor=0; p.shieldTime=0; }
    first.x=0; first.y=94; second.x=9; second.y=94;
    const hp=first.hp, other=second.hp, bossHP=boss.hp;
    boss.leapIn=0; g.finalAI(boss,.01);
    const mark=boss.leap; assert.ok(mark && mark.duration>=1); assert.equal(mark.y,94);
    assert.equal(first.hp,hp); g.dmg(boss,100); assert.equal(boss.hp,bossHP);
    second.x=mark.x+mark.r+.1; second.y=mark.y;
    g.finalAI(boss,mark.duration-.01);
    assert.equal(first.hp,hp); assert.equal(mark.x,0); assert.equal(boss.leap,mark);
    g.finalAI(boss,.02);
    assert.equal(first.hp,hp-mark.damage); assert.equal(second.hp,other); assert.equal(boss.leap,null);
    assert.equal(boss.x,mark.x); assert.equal(boss.y,mark.y); assert.equal(world.skySolid(boss.x,boss.y,boss.r),false);
    first.inv=0; g.finalAI(boss,.15); assert.equal(first.hp,hp-mark.damage);
    g.dmg(boss,100); assert.equal(boss.hp,bossHP); assert.equal(first.eternityDamage,100);
});

test('a late-phase leap keeps its landing point clear of the celestial pillars', () => {
    const {g,world}=setup(); g.start('solo',17); g.set({mainTime:1200}); g.update(.01);
    const {P,boss}=g.get(), pillar=world.skyPillars[0];
    P.x=pillar.x+pillar.r+P.r+2; P.y=pillar.y;
    boss.t=156; boss.leapIn=0; g.finalAI(boss,.01);
    const landing=boss.leap; assert.ok(landing && landing.r===162);
    assert.ok(landing.damage>34 && landing.duration>=1);
    assert.equal(world.skySolid(landing.x,landing.y,boss.r),false);
});


test('online host drives four distinct pilots, and a guest follows its own seat', () => {
    const {g} = setup();
    const outbound = [], roster = [0, 1, 2, 3].map(slot => ({ slot, name: 'pilot_' + slot, loadout: slot === 3 ? { hp: 2 } : {} }));
    g.connect({isHost: true, transport: 'cloud', slot: 0, send: s => outbound.push(s)});
    g.updateLobby({seats: roster});
    g.start('host', 72, roster);
    assert.deepEqual(Array.from(g.get().players, p => p.id), [0, 1, 2, 3]);
    assert.ok(g.get().players[3].max > g.get().players[2].max);
    const pos = g.get().players.map(p => [p.x,p.y]);
    g.onPacket({type:'input',slot:1,keys:['KeyW']});
    g.onPacket({type:'input',slot:2,keys:['KeyS']});
    g.onPacket({type:'input',slot:3,keys:['KeyD']});
    g.set({spawnT:Infinity}); g.update(.01);
    const player = g.get().players;
    assert.ok(player[1].y < pos[1][1] && player[2].y > pos[2][1] && player[3].x > pos[3][0]);
    g.sendSnapshot();
    for (const slot of [1, 2, 3]) {
        const other = setup().g;
        other.connect({isHost:false, transport:'cloud', slot, send(){}});
        other.onPacket(structuredClone(outbound.at(-1)));
        assert.equal(other.actor().id, slot);
        assert.equal(other.get().players.length, 4);
    }
    g.updateLobby({seats: roster.filter(s => s.slot !== 2)});
    assert.equal(player[2].offline, true);
    assert.equal(player[1].offline, false);
    g.updateLobby({seats: roster});
    assert.equal(player[2].offline, false);
    g.set({ mainTime:1199.999 }); g.update(.01);
    assert.equal(g.get().boss.nm,'LA ETERNIDAD');
    assert.equal(new Set(g.get().players.map(p => p.x)).size,4);
});
test('Orbe Nova creates a visible periodic pulse centered on the moving orbs', () => {
    const {g} = setup(); g.start('solo',17);
    g.openLvl(true);
    const option = g.get().opts.findIndex(o => o.n.includes('ORBE NOVA'));
    assert.notEqual(option,-1);
    g.pickLv(option);
    const p = g.get().P;
    p.x = 280; p.y = 70; p.novaBeat = 0;
    g.attackPlayer(.1,p);
    const ripple = g.get().RG.find(r=>r.max===104);
    assert.ok(ripple);
    assert.ok(Math.abs(Math.hypot(ripple.x-p.x,ripple.y-p.y)-62)<.00001);
});
test('same keyboard opens both offers together and either pilot can finish first', () => {
    const {g,el} = setup(); g.start('local',17);
    const [a,b]=g.get().players;
    a.xp=a.next; b.xp=b.next;
    g.choicesAfter();
    assert.match(el('lvlMenu').innerHTML,/data-choice-seat="0"/);
    assert.match(el('lvlMenu').innerHTML,/data-choice-seat="1"/);
    assert.equal(a.lvl,2); assert.equal(b.lvl,2);
    g.pickLv(0,1);
    assert.equal(g.get().st,'levelup');
    assert.match(el('lvlMenu').innerHTML,/Esperando a Piloto de WASD/);
    assert.ok(b.slots[0], 'P2 did not wait for the other choice');
    assert.equal(a.slots[0], null);
    g.pickLv(0,0);
    assert.equal(g.get().st,'playing');
    assert.ok(a.slots[0]); assert.ok(b.slots[0]);
    g.activate(b,0);
    assert.equal(a.slots[0].left,0);
    assert.ok(b.slots[0].left>0);
});
test('a ship fight preserves the run, green damage ends after three seconds, weapon drops replace the default', () => {
    const {g} = setup(); g.start('solo',17);
    g.enterShip({id:'s42',x:2000,y:20,r:54,variant:'verdigris'});
    let state=g.get();
    const p=state.P, b=state.boss;
    const before=p.hp; p.inv=0; p.regen=0; p.armor=0;
    g.shipHit(p, 8, g.shipPlan('verdigris',0,0));
    assert.equal(p.hp,before-8);
    assert.equal(p.corrosion.remaining,3);
    for(let i=0;i<32;i++) g.movePlayer(.1,p,{},[]);
    assert.equal(p.corrosion,null);
    assert.ok(Math.abs(p.hp-(before-20))<.00001);
    b.hp=0; g.killB();
    state=g.get();
    assert.equal(state.riftMode,false);
    assert.equal(state.riftWins,0);
    assert.equal(state.P.weapon,'burst');
    assert.ok(state.shipCleared.has('s42'));
    g.primary(state.P,0);
    assert.equal(state.P.burstLeft,2);
    assert.equal(g.get().B[0].r,3);
});

test('expansion wave hits exposed pilots through dash and shield, but a pillar blocks it', () => {
    const {g,world}=setup(); g.start('local',17); g.set({mainTime:1200}); g.update(.01);
    const {boss,players}=g.get(), [sheltered,open]=players, pillar=world.skyPillars[0];
    boss.x=0; boss.y=0;
    Object.assign(sheltered,{ x:pillar.x*1.35, y:pillar.y*1.35, armor:0 });
    Object.assign(open,{ x:-sheltered.x, y:-sheltered.y, inv:20, shield:10000, shieldTime:20, armor:0 });
    const h1=sheltered.hp, h2=open.hp;
    boss.special=g.beginFinalAttack(boss,open,{index:0},'wave');
    assert.equal(g.inWaveCover(boss.special,sheltered),true); assert.equal(g.inWaveCover(boss.special,open),false);
    g.tickFinalAttack(boss,1); assert.equal(open.hp,h2);
    g.tickFinalAttack(boss,2); assert.equal(sheltered.hp,h1); assert.equal(open.hp,h2-46);
    if (boss.special) g.tickFinalAttack(boss,.05); assert.equal(open.hp,h2-46);
});

test('rotating ray has a warning and hits only its line; meteors mark fixed positions', () => {
    const {g}=setup(); g.start('local',17); g.set({mainTime:1200}); g.update(.01);
    const {boss,players}=g.get(), [one,two]=players;
    boss.x=0; boss.y=0; Object.assign(one,{x:300,y:0,inv:0,armor:0}); Object.assign(two,{x:-300,y:0,inv:0,armor:0});
    const h1=one.hp,h2=two.hp; boss.special=g.beginFinalAttack(boss,one,{index:0},'ray');
    const ray=boss.special; g.tickFinalAttack(boss,.8); assert.equal(one.hp,h1);
    g.tickFinalAttack(boss,.61); assert.notEqual(ray.a, -.7);
    ray.a=-.0144; g.tickFinalAttack(boss,.01); assert.equal(one.hp,h1-29); assert.equal(two.hp,h2);
    boss.special=g.beginFinalAttack(boss,one,{index:0},'meteors');
    const storm=boss.special, mark=storm.marks[0]; assert.ok(storm.marks.length>2);
    Object.assign(one,{inv:0}); assert.deepEqual([mark.x,mark.y],[300,0]);
    const before=one.hp; g.tickFinalAttack(boss,1); assert.equal(one.hp,before);
    g.tickFinalAttack(boss,.56); assert.equal(one.hp,before-33); assert.equal(boss.special,null);
});

test('repeatable helmet pickups stack from starting armor without immunity and reset next run', () => {
    const {g}=setup(); g.start('solo',17); const p=g.get().P;
    for (let i=0;i<220;i++) {
        g.openLvl(false,p);
        const options=g.get().opts;
        assert.ok(options.filter(o=>!o.skill).length>=2);
        const helmet=options.findIndex(o=>o.n==='CASCO REFORZADO');
        if (helmet>=0) g.pickLv(helmet); else g.pickLv(options.findIndex(o=>o.n==='NANO-REGEN'||o.n==='APRENDIZAJE TÁCTICO'||!o.skill));
    }
    assert.ok(p.runUpgrades.armor>10);
    assert.ok(Math.abs(p.armor-(1-(1-.08)*.92**p.runUpgrades.armor))<1e-13); assert.ok(p.armor<1);
    const hp=p.hp; p.inv=0; g.hurt(p,100); assert.ok(p.hp<hp);
    g.start('solo',17); assert.equal(g.get().P.armor,.08); assert.equal(g.get().P.runUpgrades.armor,undefined);
});

test('on a network run the guest saves its damage, not the host or combined total', () => {
    const host=setup(), guest=setup(), frames=[];
    host.g.connect({isHost:true,transport:'cloud',send:f=>frames.push(structuredClone(f))});
    host.g.start('host',42,[{slot:1}]); host.g.set({mainTime:1200}); host.g.update(.01);
    const {boss,players}=host.g.get();
    host.g.dmg(boss,123.5,players[0]); host.g.dmg(boss,412.75,players[1]);
    guest.g.connect({isHost:false,slot:1,transport:'cloud',send() {}});
    host.g.sendSnapshot(); guest.g.onPacket(frames.at(-1));
    host.g.finish(false); guest.g.onPacket(frames.at(-1));
    assert.equal(host.reports[0].eternityDamage,123); assert.equal(guest.reports[0].eternityDamage,412);
});

test('four online pilots pick simultaneously, wait by name, and reject stale/extra picks', () => {
    const host=setup(), guests=[setup(),setup(),setup()], frames=[], inputs=[];
    const roster=['ana','bruno','carla','diego'].map((name,slot)=>({slot,name}));
    host.g.connect({isHost:true,transport:'cloud',send:f=>frames.push(structuredClone(f))});
    host.g.updateLobby({seats:roster}); host.g.start('host',42,roster);
    for(const pilot of host.g.get().players) pilot.xp=pilot.next;
    host.g.choicesAfter(); host.g.sendSnapshot();
    const first=frames.at(-1), serials=Object.fromEntries(first.choices.map(([id,serial])=>[id,serial]));
    assert.equal(new Set(Object.values(serials)).size,4);
    for(let i=0;i<guests.length;i++) {
        const seat=i+1, guest=guests[i];
        guest.g.connect({isHost:false,slot:seat,transport:'cloud',send:f=>inputs.push({...f,slot:seat})});
        guest.g.updateLobby({seats:roster});
        guest.g.onPacket(first);
        assert.equal(guest.g.get().opts.length,3,roster[seat].name+' sees cards before any selection');
        assert.match(guest.el('lvlMenu').innerHTML,new RegExp(roster[seat].name));
    }
    guests[2].g.pickRemote(0);
    assert.match(guests[2].el('lvlMenu').innerHTML,/Esperando a ana, bruno y carla/);
    guests[2].g.pickRemote(1);
    assert.equal(inputs.length,1,'no second pick while waiting');
    host.g.onPacket(inputs.at(-1));
    host.g.onPacket({...inputs.at(-1),slot:2,pick:1}); // right serial but wrong seat
    assert.deepEqual(frames.at(-1).choices.map(c=>c[0]),[0,1,2]);
    assert.ok(host.g.get().players[3].slots[0]);
    assert.equal(host.g.get().players[2].slots[0],null);
    host.g.pickLv(0,0);
    assert.match(host.el('lvlMenu').innerHTML,/Esperando a bruno y carla/);
    guests[0].g.onPacket(frames.at(-1)); guests[0].g.pickRemote(0); host.g.onPacket(inputs.at(-1));
    assert.match(host.el('lvlMenu').innerHTML,/Esperando a carla/);
    host.g.updateLobby({seats:roster.filter(p=>p.slot!==2)});
    assert.equal(host.g.get().st,'playing','offline pilot does not block the rest');
    const before=host.g.get().players[2].lvl;
    host.g.get().players[1].xp=host.g.get().players[1].next;
    host.g.choicesAfter(); host.g.sendSnapshot();
    assert.deepEqual(frames.at(-1).choices.map(c=>c[0]),[1],'no cards for a pilot who has not levelled up');
    assert.equal(host.g.get().players[2].lvl,before);
});
test('a guest chooses two abilities independently and their first fusion goes into slot one', () => {
    const host=setup(), guest=setup(), frames=[], inputs=[];
    const roster=[{slot:0,name:'Host'},{slot:1,name:'Guest'}];
    host.g.connect({isHost:true,transport:'cloud',send:f=>frames.push(structuredClone(f))});
    host.g.updateLobby({seats:roster}); host.g.start('host',42,roster);
    for(const pilot of host.g.get().players) ['dash','nova','aegis','rail'].forEach(id=>host.skills.acquire(pilot.slots,id));
    host.g.openLvl(true); host.g.pickLv(1,0); // P1 takes the legacy Orbe Nova drop.
    host.g.sendSnapshot();
    guest.g.connect({isHost:false,slot:1,transport:'cloud',send:f=>inputs.push({...f,slot:1})});
    guest.g.onPacket(frames.at(-1)); assert.equal(guest.g.get().opts[0].fusion,'menu');
    guest.g.pickRemote(0); host.g.onPacket(inputs.at(-1)); host.g.sendSnapshot();
    guest.g.onPacket(frames.at(-1));
    assert.equal(guest.g.get().opts.filter(o=>o.fusion==='first').length,4);
    guest.g.pickRemote(2); host.g.onPacket(inputs.at(-1)); host.g.sendSnapshot();
    guest.g.onPacket(frames.at(-1));
    assert.equal(guest.g.get().opts.filter(o=>o.fusion==='second').length,3);
    guest.g.pickRemote(2); host.g.onPacket(inputs.at(-1)); host.g.sendSnapshot();
    assert.deepEqual(Array.from(host.g.get().players[1].slots[0].ids),['aegis','rail']);
    assert.equal(host.g.get().players[1].slots[3],null);
    assert.deepEqual(Array.from(host.g.get().players[0].slots[2].ids),['aegis']);
});

test('the chosen primary really fires at the start of the next run; unknown IDs default safely', () => {
    const {g}=setup(undefined,'scatter');
    g.start('solo',17);
    const {P,B}=g.get();
    assert.equal(P.weapon,'scatter'); P.shoot=0; P.aim=0;
    g.primary(P, 1/60);
    assert.equal(B.length,5);
    g.start('local',17);
    assert.deepEqual(Array.from(g.get().players,p=>p.weapon),['scatter','scatter']);
    const invalid=setup(undefined,'constructor'); invalid.g.start('solo',17);
    assert.equal(invalid.g.get().P.weapon,'standard');
});

test('pilot thrust accelerates, then briefly coasts and settles without input', () => {
    const {g} = setup(); g.start('solo',17);
    const p = g.get().P, start = p.x, dt = 1/60;
    const controls = ['d',null,'a',null,'s',null,'w',null];
    g.movePlayer(dt,p,{d:true},controls);
    assert.ok(p.x > start && p.x - start < p.speed * dt, 'not a one-frame ground step');
    for (let i=0;i<10;i++) g.movePlayer(dt,p,{d:true},controls);
    const old = p.x, velocity = p.flightX;
    g.movePlayer(dt,p,{},controls);
    assert.ok(p.x > old && p.flightX > 0 && p.flightX < velocity);
    for (let i=0;i<52;i++) g.movePlayer(dt,p,{},controls);
    assert.equal(p.flightX,0);
    const rest = p.x; g.movePlayer(dt,p,{},controls);
    assert.ok(Math.abs(p.x-rest) < 1e-8);
});

test('auto skills cast when ready, use the normal cooldown and obey per-pilot controls', () => {
    const {g,skills}=setup(undefined, undefined, true);
    g.start('local',17); g.set({ spawnT: Infinity });
    const [a,b]=g.get().players;
    assert.equal(a.autoSkill,true); assert.equal(b.autoSkill,true);
    b.autoSkill=false;
    for (const p of [a,b]) { skills.acquire(p.slots,'mend'); p.hp-=32; }
    const before=a.hp, bBefore=b.hp;
    g.update(.01);
    const slot=a.slots[0], cd=skills.cooldown(slot.ids, slot.ranks, a.cooldownMod);
    assert.ok(a.hp>before && slot.left===cd);
    assert.ok(b.hp-bBefore<1 && b.slots[0].left===0);
    assert.ok(g.activate(b,0),'manual still works');
    assert.equal(g.activate(a,0),false,'shared normal cooldown');
    a.hp-=35; slot.left=.018;
    g.update(.01); assert.ok(slot.left>0 && slot.left<.018);
    g.update(.01); assert.equal(slot.left,cd,'fires on the same tick it becomes ready');
    slot.left=0; g.setPause(true); g.attackPlayer(.01,a); assert.equal(slot.left,0);
    g.setPause(false); a.offline=true; g.attackPlayer(.01,a); assert.equal(slot.left,0);
    a.offline=false; a.hp=0; g.attackPlayer(.01,a); assert.equal(slot.left,0);
});

test('host handles the WAN loadout and only boolean true enables the LAN late loadout', () => {
    for (const [transport, flag, expected] of [['cloud',true,true],['lan',true,true],['lan','true',false]]) {
        const {g}=setup(), frames=[];
        g.connect({isHost:true,transport,send:f=>frames.push(structuredClone(f))});
        g.start('host',17,transport==='cloud' ? [{slot:1,loadout:{starter:['aegis'],autoSkill:flag}}] : {});
        if(transport==='lan') g.onPacket({type:'input',loadout:{starter:['aegis'],autoSkill:flag}});
        const [host,guest]=g.get().players; assert.equal(host.autoSkill,false); assert.equal(guest.autoSkill,expected);
        g.attackPlayer(.01,guest);
        assert.equal(guest.slots[0].left>0,expected);
        g.sendSnapshot(); assert.equal(frames.at(-1).players[1].autoSkill,expected);
    }
});

test('Eternity Echoes appear sooner, cap the living roster, and continue during the main boss attacks', () => {
    const {g}=setup(); g.start('solo',17);g.set({mainTime:1200});g.update(1/60);
    const {boss:b,E}=g.get();
    b.summon=0;b.t=1;b.recovery=40;g.finalAI(b,.1);
    assert.equal(E.length,1);const first=b.summon;
    b.summon=0;g.finalAI(b,.1);
    assert.equal(E.length,1,'first cap still one');
    b.summon=0;b.t=60;g.finalAI(b,.1);
    assert.equal(E.length,2);assert.equal(E[1].brood,'matriarch');
    assert.ok(b.summon<first,'elapsed time shortens the timer');
    b.t=300;for(let i=0;i<12;i++){b.summon=0;g.finalAI(b,.05);}
    assert.equal(E.filter(e=>e.echo).length,4);
    assert.equal(b.hp,1);
});
test('new Echoes telegraph small pursuers or shooters, not immediate contact or unbounded waves',()=>{
    const {g,world}=setup();g.start('solo',17);g.set({mainTime:1200});g.update(1/60);
    const {boss,E,P}=g.get();
    P.x=0; P.y=400;
    const a=g.makeEternityEcho('matriarch',boss);a.x=-135;a.y=-220;a.broodIn=0;
    g.tickEchoBrood(a,.02);
    assert.ok(a.broodWind?.marks.length>=2);assert.equal(E.filter(e=>e.broodMinion).length,0);
    const mark=a.broodWind.marks[0]; P.x=mark.x; P.y=mark.y;
    g.tickEchoBrood(a,1.15);
    const runners=E.filter(e=>e.broodMinion);
    assert.ok(runners.length>=1&&runners.length<=4);
    assert.ok(runners.every(e=>e.t==='runner'&&e.r===9&&!world.skySolid(e.x,e.y,e.r)&&Math.hypot(e.x-P.x,e.y-P.y)>102));
    P.x=0; P.y=400;
    const b=g.makeEternityEcho('forge',boss);b.x=210;b.y=-210;
    for(let i=0;i<30;i++){b.broodIn=0;g.tickEchoBrood(b,.05);g.tickEchoBrood(b,1.2);}
    assert.ok(E.some(e=>e.broodMinion&&e.t==='shooter'));
    assert.ok(E.filter(e=>e.broodMinion).length<=9);
    const before=E.length;b.hp=0;g.update(.016);assert.ok(E.length<before);
});

test('Eternity exposes a finite core at exactly 40:00, preserves raw rankings and can be won',()=>{
    const {g,el,reports}=setup(); g.start('local',17);g.set({mainTime:1200});g.update(0);
    const {boss,players:[p1,p2]}=g.get();
    boss.recovery=90;boss.summon=90;
    g.set({mainTime:2399.75});g.update(.125);
    g.dmg(boss,123,p1);assert.equal(boss.hp,1);
    assert.match(el('bossName').textContent,/∞/);
    g.update(.125);assert.equal(g.get().mainTime,2400);
    assert.equal(boss.hp,9000000);assert.equal(boss.max,9000000);
    assert.equal(el('bossBar').classList.contains('is-exposed'),true);
    assert.match(el('bossName').textContent,/NÚCLEO EXPUESTO/);
    g.dmg(boss,5000,p1);assert.equal(boss.hp,8500000);
    g.set({mainTime:2700});g.update(0);assert.equal(boss.hp,8500000);
    g.dmg(boss,90000,p2);assert.equal(boss.hp,0);assert.equal(g.get().st,'playing');assert.ok(g.get().portal.victory);
    assert.equal(reports.length,0);assert.equal(g.get().eternityDefeatedAt,2700);
    g.finish(false);assert.equal(reports[0].eternityDamage,5123);assert.equal(reports[0].eternityDefeatedAt,2700);
    assert.equal(p2.eternityDamage,85000,'raw damage without overkill');
    g.dmg(boss,1,p2);assert.equal(reports.length,1);
});
test('pilots can still lose after the core is exposed',()=>{
    const {g,el,reports}=setup();g.start('solo',17);g.set({mainTime:1200});g.update(0);
    g.set({mainTime:2400});g.update(0);
    const {boss,P}=g.get();g.dmg(boss,100,P);P.inv=0;g.hurt(P,10000);
    assert.equal(g.get().st,'ended');assert.match(el('endTitle').innerHTML,/RESISTENCIA/);
    assert.ok(boss.hp>0);assert.equal(reports.length,1);
});

test('host replicates exposed core, damage and victory to a guest',()=>{
    const host=setup(),guest=setup(),frames=[];
    host.g.connect({isHost:true,transport:'cloud',send:f=>frames.push(structuredClone(f))});
    host.g.start('host',42,[{slot:1}]);host.g.set({mainTime:1200});host.g.update(0);
    guest.g.connect({isHost:false,slot:1,transport:'cloud',send(){}});
    host.g.sendSnapshot();guest.g.onPacket(frames.at(-1));assert.equal(guest.g.get().boss.hp,1);
    host.g.set({mainTime:2400});host.g.update(0);
    const {boss,players}=host.g.get();host.g.dmg(boss,5000,players[1]);
    host.g.sendSnapshot();guest.g.onPacket(frames.at(-1));
    assert.equal(guest.g.get().boss.exposed,true);assert.equal(guest.g.get().boss.hp,8500000);
    host.g.dmg(boss,90000,players[0]);guest.g.onPacket(frames.at(-1));
    assert.equal(guest.g.get().st,'playing');assert.ok(guest.g.get().portal.victory);
    host.g.finish(false);guest.g.onPacket(frames.at(-1));assert.equal(frames.at(-1).w,true);assert.equal(guest.g.get().st,'ended');
    assert.equal(guest.reports[0].eternityDamage,5000);
});

function fixedTON(world,seed) {
    for(let i=-9;i<10;i++) for(let j=-9;j<10;j++) {
        const o=world.objectAt(i,j,seed); if(o?.type==='ton618') return o;
    }
    throw Error('missing TON 618');
}
test('crossing TON opens a fight, not a shortcut, and either wins the exit or loses the whole run',()=>{
    for(const win of [true,false]){
        const {g,world,reports,el}=setup(); g.start('solo',17);g.set({mainTime:60});
        const hole=fixedTON(world,17); Object.assign(g.get().P,{x:hole.x,y:hole.y});
        g.update(1/60);
        const {boss,P}=g.get();assert.ok(boss.darkness&&g.get().riftMode);
        assert.equal(el('bossName').textContent,'LA OSCURIDAD');
        if(win){
            g.dmg(boss,boss.hp,P);g.update(1/60);
            assert.equal(g.get().riftMode,false);assert.equal(g.get().st,'playing');
            assert.ok(Math.hypot(g.get().P.x-hole.x,g.get().P.y-hole.y)>hole.gravity);
            assert.equal(reports.length,0);
        }else{
            P.inv=0;g.hurt(P,10000);
            assert.equal(g.get().st,'ended');assert.match(el('endText').textContent,/La Oscuridad/);
            assert.equal(reports.length,1);assert.equal(reports[0].abandoned,false);
        }
    }
});
test('pilot flight stats count effective damage, bank on thrust and retain stats on withdrawal',()=>{
    const {g,el,reports}=setup();g.start('solo',17);const {P}=g.get();
    const enemy={hp:40};g.dmg(enemy,52,P);P.inv=0;P.armor=0;g.hurt(P,21);
    g.movePlayer(.1,P,{KeyD:true},['KeyD',null,'KeyA',null,'KeyS',null,'KeyW',null]);assert.ok(P.lean>0);
    g.movePlayer(.1,P,{KeyA:true},['KeyD',null,'KeyA',null,'KeyS',null,'KeyW',null]);assert.ok(P.lean<0);
    g.setPause(true);assert.equal(el('pauseDealt').textContent,'40');assert.equal(el('pauseTaken').textContent,'21');
    el('quitBtn').onclick();
    assert.equal(reports[0].abandoned,true);assert.equal(reports[0].damageDealt,40);assert.equal(reports[0].damageTaken,21);
});
test('solo and shared-keyboard runs snapshot exclusions and do not acquire a conflicting starter',()=>{
    for (const mode of ['solo','local']) {
        const selected=['dash','nova'], loadout={starter:['dash','aegis'],skillExclusions:selected};
        const {g}=setup(undefined, undefined, undefined, loadout);g.start(mode,17);
        const snapshot=g.get().players;
        for (const p of snapshot) {
            assert.deepEqual(Array.from(p.skillExclusions), ['dash','nova']);
            assert.equal(p.slots[0],null);
            assert.equal(p.slots[1].ids[0],'aegis');
            p.lvl=3;
            for(let i=0;i<60;i++){
                g.openLvl(false,p);
                const opts=g.get().opts;
                assert.equal(opts.length,3);
                assert.ok(opts.some(o=>o.skill));
                assert.ok(opts.every(o=>!p.skillExclusions.includes(o.skill)));
                assert.ok(opts.every(o=>!o.removal));
            }
        }
        selected[0]='rail';
        assert.equal(snapshot[0].skillExclusions[0],'dash','changes cannot alter the active run');
        g.start(mode,17);
        assert.equal(g.get().P.skillExclusions[0],'rail','starts a fresh run with updated settings');
        assert.equal(g.get().P.slots[0].ids[0],'dash');
    }
});
test('LAN and Internet hosts preserve each remote pilot\'s exclusions independently in snapshots',()=>{
    for (const transport of ['lan','cloud']) {
        const {g}=setup(undefined,undefined,undefined,{skillExclusions:['dash',null]}), frames=[];
        g.connect({isHost:true,transport,send:f=>frames.push(structuredClone(f))});
        const other={starter:['cryo','aegis'],skillExclusions:[null,'cryo']};
        g.start('host',17,transport==='cloud' ? [{slot:1,loadout:other}] : {});
        if(transport==='lan') g.onPacket({type:'input',loadout:other});
        const [host,guest]=g.get().players;
        assert.deepEqual(Array.from(host.skillExclusions), ['dash',null]);
        assert.deepEqual(Array.from(guest.skillExclusions), [null,'cryo']);
        assert.equal(guest.slots[0],null);assert.equal(guest.slots[1].ids[0],'aegis');
        guest.lvl=3;
        for(let i=0;i<60;i++){
            g.openLvl(false,guest);
            assert.ok(g.get().opts.every(o=>o.skill!=='cryo'));
        }
        g.sendSnapshot();assert.deepEqual(frames.at(-1).players[1].skillExclusions,[null,'cryo']);
    }
});
test('host and guest use their own specialist skill, cooldown, and level-up pool',()=>{
    const host=setup(undefined,undefined,false,{pilotClass:'aurora'});
    const guest=setup(), frames=[];
    host.g.connect({isHost:true,transport:'cloud',send:f=>frames.push(structuredClone(f))});
    host.g.start('host',42,[{slot:1,name:'Crew',loadout:{pilotClass:'bastion'}}]);
    const [aurora,bastion]=host.g.get().players, frontier=host.g.get();
    assert.equal(aurora.slots[0].ids[0],'aurora_lattice');
    assert.equal(bastion.slots[0].ids[0],'bastion_bulwark');
    aurora.hp=30; bastion.hp=30;
    assert.ok(host.g.activate(aurora,0));
    assert.ok(aurora.hp>30&&bastion.hp>30);
    assert.ok(aurora.slots[0].left>0&&bastion.slots[0].left===0);
    assert.ok(host.g.activate(bastion,0));assert.ok(bastion.shield>0);
    assert.ok(frontier.RG.length>=2);
    bastion.xp=bastion.next;host.g.choicesAfter();host.g.sendSnapshot();
    guest.g.connect({isHost:false,slot:1,transport:'cloud',send(){}});
    guest.g.onPacket(frames.at(-1));
    const hostCard=host.g.get().opts.find(o=>o.skill),guestCard=guest.g.get().opts.find(o=>o.skill);
    assert.ok(host.skills.owns('bastion',hostCard?.skill));
    assert.equal(guestCard?.skill,hostCard?.skill);
});
test('seven batches include three low-XP reinforcements, preserve each seat, and do not slow the opener',()=>{
    const {g}=setup();g.start('local',41);
    const {players:[a,b],E}=g.get();
    const counts=[];
    for(let i=0;i<7;i++){
        E.length=0;g.set({spawnT:0});g.update(1/60);
        assert.equal(E.length,2);
        counts.push(E.filter(e=>e.reinforcement).length);
    }
    assert.deepEqual(counts,[0,2,0,2,0,2,0]);
    assert.equal(g.grantXp(a,2,true),2,'low-level pickup still gives full credit');
    a.lvl=b.lvl=4;
    for(let i=0;i<4;i++)g.grantXp(a,20);
    for(let i=0;i<3;i++)g.grantXp(a,20,true);
    assert.equal(a.xp,86,'80 normal + 4 whole reinforcement XP + 2 onboarding XP');
    assert.equal(a.reinforcementXp,80);
    assert.equal(b.xp,0);assert.equal(g.grantXp(b,1,true),0);assert.equal(b.reinforcementXp,8);
});

test('all weapon zones telegraph bounded boarding guards, rotate leaders and preserve original weapon rewards',()=>{
    for(const [variant,weapon,leaderCount] of [['crucible','rockets',2],['verdigris','burst',2],['abyss','lance',2],['prism','scatter',1]]) {
        const { g }=setup();g.start(variant==='prism'?'local':'solo',42);
        g.enterShip({id:'deck-test-'+variant,x:2000,y:20,r:54,variant});
        const start=g.get(), leaders=new Set();
        for(const p of start.players) {p.inv=1000;p.shoot=1000;}
        let max=0, warned=false, fought=false, age=0;
        for(let tick=0;tick<1500;tick++) {
            g.update(.055);age+=.055;
            const f=g.get();
            assert.ok(f.arena?.ship,variant+' still underway');
            warned ||= !!f.boss.deck.mark;
            max=Math.max(max,f.E.length);
            for(const e of f.E) if(e.deckGuard) {
                leaders.add(e.deckGuard);
                if(e.deckWarning||e.deckBeam)fought=true;
            }
            if(f.boss.deck.serial>=5 && f.E.length && age>13+f.boss.deck.serial*11)f.E.forEach(e=>e.hp=0);
            else if(f.E.length && Math.floor(age/13)>Math.floor((age-.055)/13))f.E.forEach(e=>e.hp=0);
        }
        assert.ok(warned&&fought,variant+' emits both deployment and attack marks');
        assert.equal(leaders.size,leaderCount,variant+' naturally rotates the full pool');
        assert.equal(g.get().boss.deck.serial,5);
        assert.ok(max>1&&max<=8);
        assert.equal(g.get().G.length,0,'escorts do not emit farmable XP');
        const f=g.get();g.dmg(f.boss,f.boss.hp+10,f.P);g.update(.055);
        assert.ok(!g.get().riftMode);
        assert.ok(g.get().players.every(p=>p.weapon===weapon),variant+' gives its original primary');
    }
});

test('XP carries over and the new curve applies independently to each pilot', () => {
    const {g} = setup(); g.start('local', 41); g.set({spawnT: Infinity});
    const [a,b] = g.get().players;
    assert.deepEqual([a.next,b.next],[25,25]);
    a.xp=26; b.xp=2; g.choicesAfter();
    assert.deepEqual([a.lvl,a.xp,a.next],[2,1,38]);
    assert.deepEqual([b.lvl,b.xp,b.next],[1,2,25]);
    g.pickLv(0,a.id);
    a.xp=42; b.xp=25; g.choicesAfter();
    assert.deepEqual([a.lvl,a.xp,a.next],[3,4,57]);
    assert.deepEqual([b.lvl,b.xp,b.next],[2,0,38]);
});

test('a first non-lethal hit displays a pixel health bar even on a 3 HP drone', () => {
    const {g} = setup(); g.start('solo',17);
    const e={x:100,y:100,r:12,hp:3,max:3,c:"#9ed1ff"};
    const rectangles=[], ctx=g.paintContext();
    ctx.fillRect=(...rect)=>rectangles.push([ctx.fillStyle,...rect]);
    g.drawEnemyHealth(e);
    assert.deepEqual(rectangles,[]);
    g.dmg(e,2.2);
    g.drawEnemyHealth(e);
    assert.equal(rectangles.length,2);
    assert.deepEqual(rectangles[0].slice(3),[24,4]);
    assert.deepEqual(rectangles[1].slice(3),[6,2]);
    assert.equal(rectangles[1][0],e.c);
    assert.ok(rectangles[0][2] < e.y-e.r);
    e.hp=0; rectangles.length=0; g.drawEnemyHealth(e);
    assert.deepEqual(rectangles,[]);
});

test('two fusion groups retain their slots, and keyboard switching auto-casts only the selected group', () => {
    const {g, skills, listeners} = setup(undefined, undefined, true);
    g.start('solo',17); g.set({spawnT:Infinity});
    const p = g.get().P;
    for (const id of ['dash','nova','cryo','aegis']) skills.acquire(p.slots,id);
    g.attackPlayer(.01,p);
    assert.ok(p.slots.every(s=>s.left>0),'all four auto-fire before a fusion');
    for (const slot of p.slots) slot.left=0;
    assert.ok(skills.fusePilot(p,2,3));
    assert.deepEqual(Array.from(p.slots[0].ids), ['cryo','aegis']);
    g.attackPlayer(.01,p);
    assert.ok(p.slots[0].left>0); assert.equal(p.slots[1].left,0); assert.equal(p.slots[2].left,0);
    listeners.keydown({code:'Digit2'});
    assert.ok(p.slots[1].left>0,'unfused abilities still cast manually');
    assert.ok(skills.fusePilot(p,1,2));
    assert.equal(skills.autoFusionSlot(p),0,'new group does not replace selected group');
    listeners.keydown({code:'Digit2'});
    assert.equal(skills.autoFusionSlot(p),1,'can switch even during cooldown');
    for (const slot of [p.slots[0],p.slots[1]]) { slot.left=0; for (const timer of Object.values(slot.timers)) timer.left=0; }
    g.attackPlayer(.01,p);
    assert.equal(p.slots[0].left,0); assert.ok(p.slots[1].left>0);
    listeners.keydown({code:'Digit1'});
    assert.equal(skills.autoFusionSlot(p),0);
    g.attackPlayer(.01,p); assert.ok(p.slots[0].left>0);
});

test('fusion menu extends the selected group in one pick, or offers a new independent group', () => {
    const {g,skills} = setup(undefined, undefined, true);
    g.start('solo',17);
    const p=g.get().P;
    for(const id of ['dash','nova','cryo','aegis']) skills.acquire(p.slots,id);
    assert.ok(skills.fusePilot(p,0,1));
    g.openLvl(true);
    g.pickLv(0);
    assert.equal(g.get().opts.filter(o=>o.fusion==='add').length,2);
    assert.ok(g.get().opts.some(o=>o.fusion==='new'));
    g.pickLv(g.get().opts.findIndex(o=>o.fusion==='add'));
    assert.equal(p.slots[0].ids.length,3);
});

test('a fusion preserves each active cooldown and recasts only members that are ready', () => {
    const {g,skills} = setup(undefined, undefined, true);
    g.start('solo',17); g.set({spawnT:Infinity});
    const p=g.get().P;
    for(const id of ['dash','nova','cryo','aegis']) skills.acquire(p.slots,id);
    p.slots[2].left=2; p.slots[2].total=4;
    assert.ok(skills.fusePilot(p,2,3));
    const fused=p.slots[0], shieldTime=skills.cooldown(['aegis'],fused.ranks,p.cooldownMod);
    assert.equal(skills.timer(fused,'cryo').left,2);
    assert.equal(skills.timer(fused,'aegis').left,0);
    g.attackPlayer(.01,p);
    assert.equal(skills.timer(fused,'cryo').left,2);
    assert.equal(skills.timer(fused,'aegis').left,shieldTime);
    skills.tick(p.slots,2);
    g.attackPlayer(.01,p);
    assert.equal(skills.timer(fused,'cryo').left,skills.cooldown(['cryo'],fused.ranks,p.cooldownMod));
    assert.equal(skills.timer(fused,'aegis').left,shieldTime-2);
    assert.equal(p.slots[1].left,0,'manual skill is not fired by group auto');
    const copy=skills.clone(p.slots);
    skills.tick(copy,.5);
    assert.notEqual(skills.timer(copy[0],'cryo').left,skills.timer(fused,'cryo').left);
    delete copy[0].timers; copy[0].left=3; copy[0].total=8;
    skills.tick(copy,1);
    assert.equal(skills.timer(copy[0],'cryo').left,2);
    assert.equal(skills.timer(copy[0],'aegis').left,2);
});

test('XP and the instant medkit are the most frequently offered passive cards', () => {
    const {g}=setup(); g.start('solo',17); const p=g.get().P;
    p.lvl=7;p.max=120;p.hp=55;
    const counts={};
    for(let i=0;i<1800;i++){
        g.openLvl(false,p);
        for(const {iconId:id} of g.get().opts) counts[id]=(counts[id]||0)+1;
    }
    for(const [id,count] of Object.entries(counts)) if(id!=='xp'&&id!=='medkit') {
        assert.ok(counts.xp>count && counts.medkit>count,id);
    }
    const seekMedkit=()=>{for(let i=0;i<80;i++){g.openLvl(false,p);const j=g.get().opts.findIndex(o=>o.iconId==='medkit');if(j>=0)return j;}assert.fail('medkit never offered');};
    g.pickLv(seekMedkit()); assert.equal(p.hp,100);
    g.pickLv(seekMedkit()); assert.equal(p.hp,120);
    for(let i=0;i<40;i++){g.openLvl(false,p);assert.ok(g.get().opts.every(o=>o.iconId!=='medkit'));}
});

test('victory gate resumes the same run with build and first victory timestamp, then bosses return',()=>{
    const {g,reports,skills}=setup(); g.start('solo',17);g.set({spawnT:Infinity});
    const p=g.get().P, before={x:p.x,y:p.y}; p.dmg=15; skills.acquire(p.slots,'nova');
    g.set({mainTime:1200});g.update(0);g.set({mainTime:2400});g.update(0);
    const b=g.get().boss; b.leap=null;g.dmg(b,1e8,p);
    assert.equal(g.get().eternityDefeatedAt,2400);assert.equal(reports.length,0);
    const gate=g.get().portal; p.x=gate.x;p.y=gate.y;g.set({t:gate.openedAt+2});g.update(0);
    assert.equal(g.get().endless,true);assert.equal(g.get().finalStarted,false);
    assert.equal(p.dmg,15);assert.ok(p.slots.some(s=>s?.ids.includes('nova')));
    assert.ok(Math.hypot(p.x-before.x,p.y-before.y)<60);
    assert.equal(g.get().endlessWave,1);g.nextWave();g.nextWave();
    assert.equal(g.get().boss.endlessReturn,true);
    const damage=p.eternityDamage;g.dmg(g.get().boss,1e8,p);
    assert.equal(p.eternityDamage,damage);assert.equal(g.get().eternityDefeatedAt,2400);
    p.hp=1;p.inv=0;p.armor=0;g.hurt(p,99999);
    assert.equal(g.get().st,'ended');assert.equal(reports.length,1);assert.equal(reports[0].won,true);assert.equal(reports[0].eternityDefeatedAt,2400);
});
