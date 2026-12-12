'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const here = path.join(__dirname, '..', 'public', 'game');
const art = fs.readFileSync(path.join(here, 'pixel-art.js'), 'utf8');
const libs = ['world.js', 'enemies.js', 'ship-encounters.js', 'skills.js', 'suits.js'].map(file => fs.readFileSync(path.join(here, file), 'utf8'));
const game = fs.readFileSync(path.join(here, 'game.js'), 'utf8').replace(/\}\)\(\);\s*$/, `
window.__test={start,update,onPacket,updateLobby,actor,openLvl,attackPlayer,grantXp,choicesAfter,enterShip,killB,shipHit,primary,shipPlan:(...args)=>Ships.plan(...args),sendSnapshot,connect:connection=>{net=connection;},finalAI,hurt,finish,orbits,pickLv,lvUp,openPortal,enterRift,returnFromRift,movePlayer,syncPortalHint,activate,dmg,paintPortalMarker,
 get:()=>({upgradeFor,shipCleared,RG,P,players,portal,arena,riftMode,finalStarted,riftWins,mainTime,T,wave,score,boss,E,G,B,EB,st,rewarding,pickSerial,opts,seed,riftPhase,world,cam,marker}),
 set:o=>{if('mainTime' in o)mainTime=o.mainTime;if('t' in o)T=o.t;if('portal' in o)portal=o.portal;if('waveT' in o)waveT=o.waveT;if('spawnT' in o)spawnT=o.spawnT;}
};})();`);
function setup(finalStart) {
    const draws = new Proxy({}, { get: (target, k) => target[k] || (() => { }), set: (t, k, v) => (t[k] = v, true) });
    const map = new Map(), reports = [], listeners = {}; let starts = 0;
    function el(id) {
        if (map.has(id)) return map.get(id); const flags = new Set(), styles = {};
        const v = { dataset: {}, children: [], getContext: () => draws, getBoundingClientRect: () => ({ width: 1000, height: 620 }), style: styles, textContent: '', firstChild: { textContent: '' }, classList: { add: k => flags.add(k), remove: k => flags.delete(k), contains: k => flags.has(k), toggle: (k, on) => { if (on ?? !flags.has(k)) flags.add(k); else flags.delete(k) } }, setAttribute() { }, addEventListener() { }, close() { } };
        v.appendChild = () => {}; v.append = () => {}; if (id === 'gameCanvas') v.parentElement = el('game-surface'); map.set(id, v); return v;
    }
    const sandbox = {
        window: { NeonCloud: { beginRun() { starts++ } }, NeonHangar: { settings: () => ({ sound: false, graphics: 'high', shake: false, controls: 'both' }), loadout: () => ({ skin: 'ion', hp: 2, dmg: 2, speed: 2, regen: 2, armor: 2, ability: 2 }), recordRun: r => reports.push(r) }, addEventListener: (k, fn) => listeners[k] = fn },
        document: { body: { dataset: { eternityStartSeconds: finalStart } }, getElementById: el, createElement: () => el(Symbol()), addEventListener: () => { } },
        requestAnimationFrame() { }, ResizeObserver: class { observe() { } }, performance: { now: () => 2000 }, setTimeout() { }, clearTimeout() { }, setInterval() { return 1 }, clearInterval() { },
        localStorage: { getItem() { return '0' }, setItem() { } }, location: { protocol: 'http:', origin: 'http://localhost:3000' }, console
    };
    vm.createContext(sandbox); vm.runInContext(art, sandbox); libs.forEach(code => vm.runInContext(code, sandbox)); vm.runInContext(game, sandbox);
    return { g: sandbox.window.__test, skills: sandbox.window.NeonSkills, art: sandbox.window.NeonArt, world: sandbox.window.NeonWorld, el, reports, starts: () => starts };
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
    assert.match(g.get().opts[0].n, /FUSIÓN/); g.pickLv(0);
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
    assert.equal(g.get().opts.length, 3); assert.ok(g.get().opts.every(o => o.d.startsWith('Nueva habilidad')));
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
test('at minute 20 La Eternidad takes over a larger confined sky arena and can be defeated immediately', () => {
    const { g, world, el, reports } = setup(); g.start('local', 56);
    g.set({ mainTime: 1199, spawnT: Infinity }); g.update(1 / 60); assert.equal(g.get().boss, null);
    const savedHP = g.get().P.hp = 75;
    g.get().E.push({ x: -700, y: -700 }); g.get().EB.push({ x: 300, y: 300 });
    g.set({ mainTime: 1200 }); g.update(1 / 60);
    const first = g.get(), b = first.boss, [p, ally] = first.players;
    assert.equal(b.nm, 'LA ETERNIDAD'); assert.ok(b.max > 10000, 'the co-op boss has substantially more HP');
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
    g.dmg(b,b.max * .77); b.summon = 0; g.update(1/60); assert.equal(b.ph,3);
    assert.ok(g.get().E.some(e => ['reaver','herald','oracle'].includes(e.t)));
    g.dmg(b, b.max); g.update(1 / 60);
    assert.equal(g.get().st, 'ended'); assert.equal(reports[0].time, 1200);
    assert.equal(el('endEyebrow').textContent, 'SEÑAL RESTABLECIDA');
    g.start('solo',56); assert.equal(g.get().finalStarted,false); assert.ok(!el('game').classList.contains('celestial-arena'));
});
test('four ranks alter the power and cooldown; fused ranks survive, max locks slots and fallback rewards work', () => {
    const {g, skills: sk} = setup(); g.start('solo', 10);
    const slots = g.get().P.slots, casts = [];
    assert.equal(Object.keys(sk.catalog).length, 12);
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
    assert.ok(sk.fuse(slots,0,1)); assert.ok(sk.fuse(slots,0,2)); assert.equal(sk.fuse(slots,0,3), false);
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
test('higher ranks and a full deck make rank offers less frequent', () => {
    const {skills:sk} = setup();
    const s = sk.create(); sk.acquire(s,'nova');
    const roll = () => .35;
    assert.ok(sk.offer(s, roll).some(o=>o.type==='rank'));
    for (const id of ['rail','mend','dash']) sk.acquire(s,id);
    assert.equal(sk.offer(s,roll).length,0);
    assert.equal(sk.offer(s,()=>.22)[0].type,'rank');
    for (const id of sk.idsOf(s)) sk.upgrade(s,id);
    assert.equal(sk.offer(s,()=>.22).length,0);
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
    assert.equal(first.hp,hp-34); assert.equal(second.hp,other); assert.equal(boss.leap,null);
    assert.equal(boss.x,mark.x); assert.equal(boss.y,mark.y); assert.equal(world.skySolid(boss.x,boss.y,boss.r),false);
    first.inv=0; g.finalAI(boss,.15); assert.equal(first.hp,hp-34);
    g.dmg(boss,100); assert.equal(boss.hp,bossHP-100);
});

test('a late-phase leap keeps its landing point clear of the celestial pillars', () => {
    const {g,world}=setup(); g.start('solo',17); g.set({mainTime:1200}); g.update(.01);
    const {P,boss}=g.get(), pillar=world.skyPillars[0];
    P.x=pillar.x+pillar.r+P.r+2; P.y=pillar.y;
    boss.hp=boss.max*.2; boss.leapIn=0; g.finalAI(boss,.01);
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
test('same keyboard lets both pilots choose and cast a different skill', () => {
    const {g} = setup(); g.start('local',17);
    g.grantXp(10);
    g.choicesAfter();
    assert.equal(g.get().upgradeFor,0);
    const one = g.get().opts[0].skill;
    g.pickLv(0,0);
    assert.equal(g.get().upgradeFor,1);
    const second = g.get().opts.findIndex(o=>o.skill && o.skill!==one);
    assert.notEqual(second,-1);
    const two = g.get().opts[second].skill;
    g.pickLv(second,1);
    const [a,b]=g.get().players;
    assert.deepEqual(Array.from(a.slots[0].ids),[one]);
    assert.deepEqual(Array.from(b.slots[0].ids),[two]);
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
