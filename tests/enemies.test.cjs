'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const E = require('../public/game/enemies.js');

test('el catálogo se monta como módulo de navegador', () => {
    const sandbox = { window: {} };
    vm.runInNewContext(fs.readFileSync(require.resolve('../public/game/enemies.js'), 'utf8'), sandbox);
    assert.ok(sandbox.window.NeonEnemies.catalog.warden);
});

test('la oleada desbloquea enemigos variados sin introducir minijefes prematuramente', () => {
    assert.equal(E.choose(0, 1, () => .999), 'drone');
    assert.equal(E.choose(245, 8, () => .999), 'sniper');
    const late = new Set(Array.from({ length: 300 }, (_, i) => E.choose(1600, 50, () => i / 300)));
    for (const kind of ['drone', 'charger', 'sniper', 'leech', 'warden']) assert.ok(late.has(kind));
    for (const kind of ['herald', 'reaver', 'oracle']) assert.ok(!late.has(kind));
    const early = E.stats('warden', 1, 0), end = E.stats('warden', 60, 2000, 2);
    assert.ok(end.hp > early.hp && end.d > early.d && end.sp > early.sp);
    assert.equal(end.max, end.hp);
});

test('carga y francotirador telegrafían el vector original antes de atacar', () => {
    const charger = { t: 'charger', x: 0, y: 0 };
    const f = (e, dx, dy, dt, emit) => E.steer(e, { dx, dy, d: Math.hypot(dx, dy), dt }, emit);
    assert.equal(f(charger, 200, 0, .1).pace, 0);
    assert.ok(charger.wind > 0);
    f(charger, 0, 200, .55);
    const rush = f(charger, 0, 200, .1);
    assert.deepEqual([rush.ux, rush.uy, rush.pace], [1, 0, 3.1]);
    const shots = [], sniper = { ...E.stats('sniper', 1, 0), t: 'sniper', x: 5, y: 5 };
    assert.equal(f(sniper, 260, 0, .1, b => shots.push(b)).contact, false);
    assert.deepEqual(shots, []);
    f(sniper, 0, 260, .8, b => shots.push(b));
    assert.equal(shots.length, 1);
    assert.deepEqual([shots[0].vx, shots[0].vy], [470, 0]);
    assert.ok(shots[0].damage > 0);
});

test('La Eternidad escala entre los minutos 20 y 45; alterna minijefes', () => {
    assert.equal(E.finalStart, 1200);
    assert.equal(E.finalUnlock, 2700);
    assert.equal(E.finalPhase(1679.9).index, 0);
    assert.equal(E.finalPhase(1680).index, 1);
    assert.equal(E.finalPhase(2160).index, 2);
    assert.equal(E.finalPhase(2699.99).index, 2);
    assert.equal(E.finalPhase(2700).index, 3);
    const phases = [1200, 1680, 2160, 2700].map(E.finalPhase);
    for (let i = 1; i < phases.length; i++) {
        assert.ok(phases[i].summonInterval < phases[i-1].summonInterval);
        assert.ok(phases[i].projectileSpeed > phases[i-1].projectileSpeed);
    }
    assert.equal(new Set([0, 1, 2].flatMap(n => E.summonTypes(0, n))).size, 3);
    assert.deepEqual(E.summonTypes(3, 2), ['oracle', 'herald']);
});

test('todos los enemigos y el jefe tienen siluetas de píxeles diferenciadas', () => {
    const traces = new Set();
    for (const kind of [...Object.keys(E.catalog), 'eternity']) {
        const points = [];
        const ctx = { fillRect(x, y, w, h) { points.push([x, y, w, h]); } };
        E.draw(ctx, { ...E.stats(kind, 1, 0), t: kind, x: 100, y: 80 }, .6, { bob: 0 });
        assert.ok(points.length > 10, kind);
        assert.ok(points.flat().every(Number.isFinite), kind);
        traces.add(JSON.stringify(points));
    }
    assert.equal(traces.size, Object.keys(E.catalog).length + 1);
});
