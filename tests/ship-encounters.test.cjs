'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const S = require('../public/game/ship-encounters.js');

test('exports ship rules to the browser and CommonJS', () => {
    const sandbox = { window: {} };
    vm.runInNewContext(fs.readFileSync(require.resolve('../public/game/ship-encounters.js'), 'utf8'), sandbox);
    assert.ok(sandbox.window.NeonShipEncounters.variants.verdigris);
});

test('rare ships are deterministic, sparse, and never close to the starting position', () => {
    const ships = [], ids = new Set(), kinds = new Set();
    for (let y = -25; y <= 25; y++) for (let x = -25; x <= 25; x++) {
        const a = S.byCell(x, y, 72341), b = S.byCell(x, y, 72341);
        assert.deepEqual(a, b);
        if (!a) continue;
        ships.push(a); ids.add(a.id); kinds.add(a.variant);
        assert.equal(Math.floor(a.x / S.CELL), x);
        assert.equal(Math.floor(a.y / S.CELL), y);
        assert.ok(Math.hypot(a.x - 100, a.y - 100) >= 1500);
        assert.ok(S.nearby(a.x, a.y, 72341, 5).some(s => s.id === a.id));
    }
    assert.ok(ships.length > 30 && ships.length < 190);
    assert.equal(ids.size, ships.length);
    assert.equal(kinds.size, Object.keys(S.variants).length);
    assert.deepEqual(S.nearby(100, 100, 72341, 1300), []);
});

test('ship attacks are telegraphed and phase progression leaves dodge time', () => {
    for (const id of Object.keys(S.variants)) {
        const moves = new Set();
        for (let k = 0; k < 3; k++) {
            const a = S.plan(id, 0, k), b = S.plan(id, 2, k);
            moves.add(a.id);
            assert.ok(b.windup >= .56 && b.windup < a.windup && a.windup <= 1.01);
            assert.ok(b.recovery > 1);
            if (['ring', 'fan'].includes(a.shape)) {
                const b = S.pattern(a, .6);
                assert.equal(b.length, a.count);
                assert.ok(b.every(o => Math.abs(Math.hypot(o.vx, o.vy) - a.speed) < .001));
            } else assert.deepEqual(S.pattern(a), []);
        }
        assert.equal(moves.size, 3);
    }
});

test('the green beam keeps three seconds of corrosion; poison spores carry their own weaker effect', () => {
    const a = S.plan('verdigris', 2, 0);
    assert.equal(a.shape, 'beam');
    const start = S.statusForHit(a);
    assert.equal(start.seconds, 3);
    assert.equal(start.color, '#72ff73');
    assert.equal(S.statusForHit(S.plan('abyss', 2, 1)), null);
    const spores = S.plan('verdigris', 2, 1);
    assert.ok(S.pattern(spores, 0).every(b => b.status?.label === 'VENENO' && b.status.seconds === 2));
    assert.equal(S.tickStatus(S.statusForHit(spores), 5).damage, 6);
    const partial = S.tickStatus(start, 2.5);
    assert.equal(partial.status.remaining, .5);
    assert.equal(partial.damage, 10);
    const end = S.tickStatus(partial.status, 1.2);
    assert.equal(end.status, null);
    assert.equal(end.damage, 2);
    assert.equal(S.tickStatus(end.status, .25).damage, 0);
});

test('alternate primaries have genuinely different shooting profiles', () => {
    const { standard, rockets, burst, lance, scatter } = S.weapons;
    assert.equal(S.firePlan('unknown'), standard);
    assert.ok(rockets.splash > 0 && rockets.interval > standard.interval && rockets.speed < standard.speed);
    assert.equal(burst.burst, 3);
    assert.ok(burst.burstGap > 0 && burst.burstGap * (burst.burst - 1) < burst.interval);
    assert.equal(lance.pierce, 2);
    assert.equal(scatter.offsets.length, 5);
    assert.equal(new Set(Object.values(S.variants).map(v => v.weapon)).size, 4);
    assert.ok(Object.values(S.variants).every(v => S.firePlan(v.weapon) !== standard));
});

test('seven named deck lieutenants rotate across the original four weapons with finite escorts',()=>{
    assert.equal(Object.keys(S.crewGuards).length,7);
    const groups=['crucible','verdigris','abyss','prism'], roster=new Set(), shapes=new Set();
    assert.deepEqual(groups.map(id=>S.variants[id].weapon),['rockets','burst','lance','scatter']);
    for(const id of groups) {
        const cards=Array.from({length:5},(_,serial)=>S.deckPlan(id,0,1,serial));
        assert.equal(new Set(cards.map(c=>c.leader)).size,id==='prism'?1:2);
        assert.ok(cards.every(c=>c.maxWaves===5&&c.batch===2&&c.cap>=4&&c.cap<=5&&c.escort.length===3));
        const team=S.deckPlan(id,2,4,0);
        assert.ok(team.cap<=8&&team.batch<=4&&team.gap>8);
        for(const c of cards)roster.add(c.leader);
    }
    assert.equal(roster.size,7);
    for(const id of roster) {
        const def=S.crewGuards[id];shapes.add(def.mesh);
        const attacks=Array.from({length:def.moves.length},(_,serial)=>S.deckGuardPlan(id,serial,2));
        assert.equal(new Set(attacks.map(a=>a.id)).size,def.moves.length);
        for(const a of attacks) {
            assert.ok(a.windup>=.54 && a.recovery>=3 && a.damage<=15);
            if(a.shape==='fan'||a.shape==='ring') {
                const shots=S.pattern(a,.45); assert.equal(shots.length,a.count);
                if(a.curve)assert.ok(shots.every(s=>s.curve===a.curve));
                if(a.turn)assert.ok(shots.every(s=>s.turn===a.turn));
            }
        }
        const steer=S.deckGuardStep({deckGuard:id,ph:1,deckSide:1},240,20,.02);
        assert.ok(Number.isFinite(steer.x)&&Number.isFinite(steer.y) && Math.hypot(steer.x,steer.y)>0);
    }
    assert.equal(shapes.size,7);
});
