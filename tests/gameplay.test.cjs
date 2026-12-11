'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const here = path.join(__dirname, '..', 'public', 'game');
const art = fs.readFileSync(path.join(here, 'pixel-art.js'), 'utf8');
const libs = ['world.js', 'enemies.js', 'skills.js'].map(file => fs.readFileSync(path.join(here, file), 'utf8'));
const game = fs.readFileSync(path.join(here, 'game.js'), 'utf8').replace(/\}\)\(\);\s*$/, `
window.__test={start,update,hurt,finish,orbits,pickLv,openPortal,enterRift,returnFromRift,movePlayer,syncPortalHint,activate,dmg,paintPortalMarker,
 get:()=>({P,players,portal,arena,riftMode,riftWins,mainTime,T,wave,score,boss,E,G,B,st,rewarding,pickSerial,opts,seed,riftPhase,world,cam,marker}),
 set:o=>{if('mainTime' in o)mainTime=o.mainTime;if('t' in o)T=o.t;if('portal' in o)portal=o.portal;if('waveT' in o)waveT=o.waveT;if('spawnT' in o)spawnT=o.spawnT;}
};})();`);
function setup() {
    const draws = new Proxy({}, { get: (target, k) => target[k] || (() => { }), set: (t, k, v) => (t[k] = v, true) });
    const map = new Map(), reports = [], listeners = {}; let starts = 0;
    function el(id) {
        if (map.has(id)) return map.get(id); const flags = new Set(), styles = {};
        const v = { getContext: () => draws, getBoundingClientRect: () => ({ width: 1000, height: 620 }), style: styles, textContent: '', firstChild: { textContent: '' }, classList: { add: k => flags.add(k), remove: k => flags.delete(k), contains: k => flags.has(k), toggle: (k, on) => { if (on ?? !flags.has(k)) flags.add(k); else flags.delete(k) } }, setAttribute() { }, addEventListener() { } };
        v.appendChild = () => {}; v.append = () => {}; if (id === 'gameCanvas') v.parentElement = el('game-surface'); map.set(id, v); return v;
    }
    const sandbox = {
        window: { NeonCloud: { beginRun() { starts++ } }, NeonHangar: { settings: () => ({ sound: false, graphics: 'high', shake: false, controls: 'both' }), loadout: () => ({ skin: 'ion', hp: 2, dmg: 2, speed: 2, regen: 2, armor: 2, ability: 2 }), recordRun: r => reports.push(r) }, addEventListener: (k, fn) => listeners[k] = fn },
        document: { getElementById: el, createElement: () => el(Symbol()), addEventListener: () => { } },
        requestAnimationFrame() { }, ResizeObserver: class { observe() { } }, performance: { now: () => 2000 }, setTimeout() { }, clearTimeout() { }, setInterval() { return 1 }, clearInterval() { },
        localStorage: { getItem() { return '0' }, setItem() { } }, location: { protocol: 'http:', origin: 'http://localhost:3000' }, console
    };
    vm.createContext(sandbox); vm.runInContext(art, sandbox); libs.forEach(code => vm.runInContext(code, sandbox)); vm.runInContext(game, sandbox);
    return { g: sandbox.window.__test, art: sandbox.window.NeonArt, world: sandbox.window.NeonWorld, el, reports, starts: () => starts };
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
    const { g, starts, reports } = setup(); g.start('solo', 70); launchRift(g);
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
    const { g } = setup(); g.start('solo', 42);
    const p = g.get().P; assert.equal(p.max, 116); assert.equal(p.regen, .6); assert.equal(p.armor, .08); assert.equal(p.cooldownMod, .9);
    assert.equal(g.activate(p, 0), true); assert.ok(p.dash > 0);
    assert.equal(g.activate(p, 0), false); assert.equal(g.activate(p, 2), true); assert.equal(g.get().B.length, 5);
    p.hp = 50; assert.equal(g.activate(p, 3), true); assert.ok(p.hp > 50);
    const cd = p.slots[3].left;
    g.update(1 / 60); assert.ok(p.slots[3].left < cd);
});
test('final boss spawns at minute 20, calls minibosses, and cannot die until minute 45', () => {
    const { g, reports } = setup(); g.start('solo', 56);
    g.set({ mainTime: 1199, spawnT: Infinity }); g.update(1 / 60); assert.equal(g.get().boss, null);
    g.set({ mainTime: 1200 }); g.update(1 / 60);
    const b = g.get().boss; assert.equal(b.nm, 'LA ETERNIDAD'); g.dmg(b, 10000000); assert.ok(b.hp > 0);
    b.summon = 0; g.update(1 / 60); assert.ok(g.get().E.some(e => ['reaver','herald','oracle'].includes(e.t)));
    g.set({ mainTime: 2699 }); g.update(1 / 60); g.dmg(b, 1000000); assert.ok(b.hp > 0);
    g.set({ mainTime: 2700 }); g.dmg(b, 10000000); g.update(1 / 60);
    assert.equal(g.get().st, 'ended'); assert.equal(reports[0].time, 2700);
});
test('skill combinations enforce a maximum of three effects and never reopen absorbed slots', () => {
    const vmContext = { window: {} }; vm.runInNewContext(libs[2], vmContext);
    const sk = vmContext.window.NeonSkills, slots = sk.create(), casts = [];
    assert.equal(Object.keys(sk.catalog).length, 12);
    assert.equal(sk.fuse(slots, 0, 1), true); assert.equal(sk.fuse(slots, 0, 2), true);
    assert.equal(sk.fuse(slots, 0, 3), false);
    assert.equal(sk.equip(slots, 0, 'blink'), false);
    assert.equal(sk.equip(slots, 1, 'cryo'), false);
    assert.equal(sk.use(slots, 0, .9, id => casts.push(id)), true);
    assert.deepEqual(casts, ['dash','nova','missiles']);
    assert.ok(slots[0].left > 8); assert.equal(sk.use(slots, 0, .9, () => {}), false);
    sk.tick(slots, 20); assert.equal(slots[0].left, 0);
});
test('portal labels are crisp DOM text and the direction marker stays on the viewport edge', () => {
    const { g } = setup(); g.start('solo', 56);
    const { cam, marker } = g.get();
    g.set({ portal: { x: cam.x + 1800, y: cam.y + 250, at: 240 } }); g.paintPortalMarker();
    assert.equal(marker.hidden, false); assert.ok(marker.classList.contains('is-direction'));
    assert.equal(parseFloat(marker.style.left), 962);
    g.set({ portal: { x: cam.x + 400, y: cam.y + 220, at: 240 } }); g.paintPortalMarker();
    assert.equal(marker.classList.contains('is-direction'), false); assert.equal(marker.textContent, 'AGUJERO NEGRO');
});
