'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const here = path.join(__dirname, '..', 'public', 'game');
const art = fs.readFileSync(path.join(here, 'pixel-art.js'), 'utf8');
const game = fs.readFileSync(path.join(here, 'game.js'), 'utf8').replace(/\}\)\(\);\s*$/, `
window.__test={start,update,hurt,finish,orbits,pickLv,openPortal,enterRift,returnFromRift,movePlayer,syncPortalHint,
 get:()=>({P,players,portal,arena,riftMode,riftWins,mainTime,T,wave,score,boss,E,st,rewarding,pickSerial,opts,seed}),
 set:o=>{if('mainTime' in o)mainTime=o.mainTime;if('waveT' in o)waveT=o.waveT;if('spawnT' in o)spawnT=o.spawnT;}
};})();`);
function setup() {
    const draws = new Proxy({}, { get: (target, k) => target[k] || (() => { }), set: (t, k, v) => (t[k] = v, true) });
    const map = new Map(), reports = [], listeners = {}; let starts = 0;
    function el(id) {
        if (map.has(id)) return map.get(id); const flags = new Set(), styles = {};
        const v = { getContext: () => draws, getBoundingClientRect: () => ({ width: 1000, height: 620 }), style: styles, textContent: '', firstChild: { textContent: '' }, classList: { add: k => flags.add(k), remove: k => flags.delete(k), contains: k => flags.has(k), toggle: (k, on) => { if (on ?? !flags.has(k)) flags.add(k); else flags.delete(k) } }, setAttribute() { }, addEventListener() { } };
        map.set(id, v); return v;
    }
    const sandbox = {
        window: { NeonCloud: { beginRun() { starts++ } }, NeonHangar: { settings: () => ({ sound: false, graphics: 'high', shake: false, controls: 'both' }), loadout: () => ({ skin: 'ion', hp: 2, dmg: 2, speed: 2 }), recordRun: r => reports.push(r) }, addEventListener: (k, fn) => listeners[k] = fn },
        document: { getElementById: el, createElement: () => el(Symbol()), addEventListener: () => { } },
        requestAnimationFrame() { }, ResizeObserver: class { observe() { } }, performance: { now: () => 2000 }, setTimeout() { }, clearTimeout() { }, setInterval() { return 1 }, clearInterval() { },
        localStorage: { getItem() { return '0' }, setItem() { } }, location: { protocol: 'http:', origin: 'http://localhost:3000' }, console
    };
    vm.createContext(sandbox); vm.runInContext(art, sandbox); vm.runInContext(game, sandbox);
    return { g: sandbox.window.__test, art: sandbox.window.NeonArt, el, reports, starts: () => starts };
}
function launchRift(g) {
    g.set({ mainTime: 49, spawnT: Infinity }); g.update(1 / 60);
    const { portal, P } = g.get(); assert.ok(portal); assert.ok(Math.hypot(portal.x - P.x, portal.y - P.y) > 320);
    P.x = portal.x; P.y = portal.y; g.update(1 / 60); assert.ok(g.get().riftMode); assert.equal(g.get().E.length, 0); assert.ok(g.get().boss);
}
test('deterministic solid meteors/planets and protected starting area', () => {
    const { art, g } = setup(); g.start('solo', 17); const { P } = g.get();
    assert.equal(art.solid(P.x, P.y, P.r, 17), false);
    let rock; for (let i = -5; i < -1 && !rock; i++)rock = art.obstacle(i, -2, 17);
    assert.ok(rock);
    assert.equal(JSON.stringify(rock), JSON.stringify(art.obstacle(Math.floor(rock.x / art.CELL), Math.floor(rock.y / art.CELL), 17)));
    P.x = rock.x; P.y = rock.y;
    g.movePlayer(1 / 60, P, {}, [null, null, null, null, null, null, null, null]);
    assert.ok(Math.hypot(P.x - rock.x, P.y - rock.y) + 1e-6 >= P.r + rock.r);
});
test('black hole direction then defeat restores run coordinates, HP, rewards and score', () => {
    const { g, el, reports } = setup(); g.start('solo', 1);
    const p = g.get().P; p.hp = 51;
    g.set({ mainTime: 49, spawnT: Infinity }); g.update(1 / 60); let portal = g.get().portal;
    g.syncPortalHint(); assert.match(el('portalHint').textContent, /AGUJERO NEGRO/);
    p.x = portal.x; p.y = portal.y; g.update(1 / 60);
    let state = g.get(); assert.ok(state.arena); assert.equal(state.E.length, 0); assert.equal(state.P.x, -42); assert.equal(state.P.y, 140);
    state.P.inv = 0; g.hurt(state.P, 9999); g.update(1 / 60);
    state = g.get(); assert.equal(state.st, 'playing'); assert.equal(state.riftMode, false); assert.equal(state.riftWins, 0); assert.equal(state.P.x, portal.x); assert.equal(state.P.hp, 51); assert.equal(state.score, 0); assert.equal(reports.length, 0);
});
test('a victorious rift gives its own choice and fused orbs remain anchored after movement', () => {
    const { g, starts, reports } = setup(); g.start('solo', 70); launchRift(g);
    assert.equal(starts(), 1);
    g.get().boss.hp = 0; g.update(1 / 60);
    const s = g.get(); assert.equal(s.riftWins, 1); assert.equal(s.riftMode, false); assert.equal(s.rewarding, true); assert.ok(s.score > 0); assert.equal(s.opts.length, 3);
    g.pickLv(1);
    const { P } = g.get(); assert.equal(P.fusion, true); assert.equal(P.orbs, 1);
    for (let i = 0; i < 5; i++) { P.x += 38; P.y -= 17; g.orbits(P, (x, y) => assert.ok(Math.abs(Math.hypot(x - P.x, y - P.y) - 62) < 1e-6)) }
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
