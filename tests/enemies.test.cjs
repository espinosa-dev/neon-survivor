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

test('La Eternidad starts at minute 20; Echo stats keep personal enemy HP and phase thresholds', () => {
    assert.equal(E.finalStart, 1200);
    assert.ok(E.finalHealth(1) > 6000 && E.finalHealth(15) > E.finalHealth(1));
    assert.equal(E.finalPhase(.75001).index, 0);
    assert.equal(E.finalPhase(.75).index, 1);
    assert.equal(E.finalPhase(.5).index, 2);
    assert.equal(E.finalPhase(.25001).index, 2);
    assert.equal(E.finalPhase(.25).index, 3);
    const phases = [1, .75, .5, .25].map(E.finalPhase);
    for (let i = 1; i < phases.length; i++) {
        assert.ok(phases[i].summonInterval < phases[i-1].summonInterval);
        assert.ok(phases[i].projectileSpeed > phases[i-1].projectileSpeed);
        assert.ok(phases[i].projectileDamage > phases[i-1].projectileDamage);
        assert.ok(phases[i].leapDamage > phases[i-1].leapDamage);
        assert.ok(phases[i].leapInterval < phases[i-1].leapInterval);
        assert.ok(phases[i].leapWarn * 215 > phases[i].leapRadius);
    }
    for(const id of ['herald','reaver','oracle']) assert.ok(E.catalog[id].d >= 22);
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

test('wave density climbs throughout normal survival without runaway live populations', () => {
    const waves=Array.from({length:37},(_,i)=>E.wavePlan(i+1));
    const rate=p=>p.pack/p.interval;
    assert.equal(waves[0].pack,1);
    assert.ok(rate(waves[4])>rate(waves[0])*3);
    assert.ok(rate(waves[9])>rate(waves[0])*8);
    assert.ok(rate(waves[19])>rate(waves[9])*1.5);
    for(let i=1;i<waves.length;i++) {
        assert.ok(rate(waves[i])>rate(waves[i-1]));
        assert.ok(waves[i].cap>=waves[i-1].cap);
    }
    for (const n of [2,3,4]) {
        for (const [i,solo] of waves.entries()) {
            const crew=E.wavePlan(i+1,n);
            assert.equal(crew.cap, solo.cap*n);
            assert.ok(Math.abs(rate(crew)-rate(solo)*n)<1e-8);
        }
        assert.deepEqual(E.stats('warden',19,600,n),E.stats('warden',19,600));
    }
    assert.ok(E.wavePlan(1000,4).cap<=552);
    assert.ok(rate(E.wavePlan(1000,4))<84);
});

test('Eternity speeds up beyond the last phase, with two distinct summoner archetypes',()=>{
    const times=[0,52,104,156,240,600], plans=times.map(t=>E.echoPressure(t,1));
    assert.ok(plans.every((p,i)=>!i||p.interval<plans[i-1].interval));
    assert.ok(plans.every((p,i)=>!i||p.cap>=plans[i-1].cap));
    assert.equal(plans[0].cap,1);assert.equal(plans.at(-1).cap,4);
    for (const n of [2,3,4]) for(const [i,t] of times.entries()) {
        const crew=E.echoPressure(t,n);
        assert.equal(crew.cap,plans[i].cap*n);assert.equal(crew.minionCap,plans[i].minionCap*n);
        assert.ok(crew.interval<plans[i].interval);
    }
    assert.ok(plans.at(-1).interval>5&&plans.at(-1).interval<6);
    assert.equal(E.echoType(20,1),'reaver');assert.equal(E.echoType(41,1),'matriarch');
    assert.equal(E.echoType(90,4),'forge');
    assert.notEqual(E.echoBroods.matriarch.minion,E.echoBroods.forge.minion);
});

test('fury and concurrent Echo capacity keep increasing past the vulnerable phase', () => {
    const times = [0, 52, 104, 180, 600, 720, 1200, 1260, 1560, 1920, 9000];
    const rage = times.map(t => E.finalRage(t)), echo = times.map(t => E.echoPressure(t, 4));
    for (let i = 1; i < times.length; i++) {
        assert.ok(rage[i].damageScale > rage[i-1].damageScale);
        assert.ok(rage[i].specialInterval < rage[i-1].specialInterval);
        assert.ok(rage[i].shotInterval < rage[i-1].shotInterval);
        assert.ok(echo[i].cap - echo[i-1].cap <= 4 && echo[i].cap >= echo[i-1].cap);
    }
    assert.ok(E.echoPressure(1560,1).cap > E.echoPressure(1200,1).cap);
    assert.ok(E.echoPressure(1560,1).interval < E.echoPressure(1200,1).interval);
    assert.ok(echo.at(-1).cap <= 32 && echo.at(-1).minionCap <= 52 && echo.at(-1).interval >= 1.05);
    assert.ok(rage.at(-1).warningScale >= .87);
});

test('eight reinforcement species enter gradually and carry eight distinct flight patterns', () => {
    const ids = ['pincher','bomber','venom','seeker','miner','arc','harrier','pulse'];
    const sample = t => new Set(Array.from({ length: 300 }, (_, i) => E.choose(t, 26, () => i / 300)));
    assert.equal(new Set(ids.map(id => E.catalog[id].pattern)).size, ids.length);
    for (const id of ids) {
        const { unlock } = E.catalog[id];
        assert.equal(sample(unlock - 1).has(id), false, id);
        assert.equal(sample(unlock).has(id), true, id);
    }
    const p = E.steer({ t: 'pincher', ph: .1 }, { dx: 270, dy: 0, d: 270, dt: 1/60 });
    assert.ok(p.uy !== 0 && p.contact);
});

test('reinforcement warning commits targets; each attack uses its own geometry', () => {
    const results = {};
    for (const id of ['bomber','venom','seeker','miner','arc','harrier','pulse']) {
        const e = { ...E.stats(id, 12, 900), t: id, x: 0, y: 0, ph: .5 };
        const shots = [], go = (x, y, dt) => E.steer(e, { dx: x, dy: y, d: Math.hypot(x,y), dt }, shot => shots.push(shot));
        go(240, 0, .016);
        assert.ok(e.wind > 0, id);
        assert.deepEqual(shots, [], id);
        go(0, 340, e.wind + .01);
        if (id === 'arc') for (let i=0; i<3; i++) go(0, 340, .135);
        if (id === 'harrier') go(0, 340, .56);
        results[id] = shots;
    }
    const { bomber, venom, seeker, miner, pulse, arc, harrier } = results;
    assert.deepEqual([bomber[0].x,bomber[0].y,bomber[0].flashArea], [240,0,true]);
    assert.ok(miner[0].mine && miner[0].arm > 0 && miner[0].x < 240);
    assert.ok(venom.length === 3 && venom.every(s => s.vx > 0 && s.status.label === 'VENENO'));
    assert.equal(seeker[0].vy, 0);
    E.stepShot(seeker[0], { x: 0, y: 500 }, .1);
    assert.ok(seeker[0].vy > 0 && Math.atan2(seeker[0].vy,seeker[0].vx) < .14);
    assert.equal(E.shotRadius(miner[0]), 0);
    E.stepShot(miner[0], null, .9);
    assert.equal(E.shotRadius(miner[0]), miner[0].area);
    assert.equal(pulse.length, 8);
    assert.ok(Math.abs(pulse.reduce((sum, s) => sum + s.vx, 0)) < 1e-8);
    assert.equal(arc.length, 4);
    assert.ok(new Set(arc.map(s => s.vy)).size === 4);
    assert.ok(harrier.length === 2 && harrier.every(s => s.vx < 0));
});

test('spatial separation resolves overlaps across negative cell borders without moving distant enemies', () => {
    const a={x:-3,y:-5,r:9,hp:3}, b={x:1,y:-5,r:9,hp:3}, c={x:232,y:90,r:9,hp:3};
    const far={...c};E.separateCrowd([a,b,c]);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=18-1e-9);
    assert.deepEqual(c,far);
    const d={x:-100,y:-100,r:15,hp:3}, e={...d};
    E.separateCrowd([d,e]);assert.equal(Math.hypot(d.x-e.x,d.y-e.y),30);
});
