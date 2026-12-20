'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../public/game/skills.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(src, sandbox);
const skills = sandbox.window.NeonSkills;
const extra = ['solar', 'starfall', 'mirror', 'rescue', 'jammer', 'compass', 'overclock', 'harpoon'];
const foe = (x, y, extra = {}) => ({ x, y, r: 12, hp: 100, ...extra });
function fixture() {
    const p = { x: 0, y: 0, r: 13, id: 1, dmg: 2, hp: 40, max: 100, shield: 0, shieldTime: 0, shoot: .8, slots: skills.create() };
    const seen = { hits: [], shots: [] };
    const c = { aim: 0, target: null, foes: [], boss: null, bullets: [], projectiles: [], allies: [p], rings: [],
        targetable: e => !!e && e.hp > 0 && !e.leap, solid: () => false, fx() {},
        shot: (...values) => seen.shots.push(values),
        damage: (entity, value, owner) => { if (!c.targetable(entity)) throw Error('invalid target'); seen.hits.push({ entity, value, owner }); } };
    return { p, c, seen, run: (id, rank = 1) => skills.castExtra(p, id, rank, c) };
}

test('new skills enter the battle offer pool and have four distinct recharge/power ranks', () => {
    for (const id of extra) {
        const slots = skills.create();
        const ids = Object.keys(skills.catalog), i = ids.indexOf(id);
        assert.equal(skills.battleOffer(slots, 2, () => (i + .5) / ids.length).id, id);
        assert.equal(skills.acquire(slots, id), true);
        let last = Infinity, power = 0;
        for (let rank = 1; rank <= 4; rank++) {
            assert.equal(skills.rank(slots[0], id), rank);
            assert.ok(skills.power(rank) > power); power = skills.power(rank);
            assert.ok(skills.use(slots, 0, 1, (key, actual) => { assert.equal(key, id); assert.equal(actual, rank); }));
            assert.ok(slots[0].total >= 2 && slots[0].total < last); last = slots[0].total;
            skills.tick(slots, last);
            assert.equal(skills.upgrade(slots, id), rank !== 4);
        }
    }
});
test('normalizes at most two saved exclusions without filling skipped or invalid positions', () => {
    const nodeSkills = require('../public/game/skills.js');
    assert.deepEqual(nodeSkills.normalizeExclusions(['nova','nova','cryo']), ['nova',null]);
    assert.deepEqual(nodeSkills.normalizeExclusions([null,'solar']), [null,'solar']);
    assert.deepEqual(nodeSkills.normalizeExclusions(['__proto__','harpoon']), [null,'harpoon']);
    assert.deepEqual(nodeSkills.normalizeExclusions([{toString(){throw Error('not a string')}},'rail']), [null,'rail']);
    assert.deepEqual(nodeSkills.normalizeExclusions({0:'dash',1:'nova'}), [null,null]);
});
test('filters exclusions before choosing new offers and ignores rank-ups of blocked IDs', () => {
    const slots = skills.create();
    const ids = Object.keys(skills.catalog), allowed = ids.slice(2);
    for (const [i,id] of allowed.entries())
        assert.equal(skills.battleOffer(slots, 2, () => (i + .5) / allowed.length, ids.slice(0,2)).id, id);
    for (const id of ['dash','nova','cryo','aegis']) assert.ok(skills.acquire(slots, id));
    assert.equal(skills.battleOffer(slots, 4, () => 0, ['dash','nova']).id, 'cryo');
    assert.equal(skills.battleOffer(slots, 4, () => .999, ['dash','nova']).id, 'aegis');
});
test('Solar is directional and Impacto Astral rewards center hits without crossing target range', () => {
    const f = fixture();
    const [center, edge, behind, far, leaping] = [foe(280, 0), foe(255, 140), foe(-40, 0), foe(600, 0), foe(170, 0, { leap: true })];
    f.c.foes.push(center, edge, behind, far, leaping);
    assert.ok(f.run('solar'));
    assert.deepEqual(f.seen.hits.map(h => h.entity), [center, edge]);
    assert.ok(f.seen.hits.every(h => h.owner === f.p));
    f.c.target = center; f.seen.hits.length = 0;
    f.c.foes.push(foe(385, 0));
    assert.ok(f.run('starfall'));
    assert.equal(f.seen.hits.length, 2);
    assert.ok(f.seen.hits[0].value > f.seen.hits[1].value);
    assert.ok(f.c.rings.every(r => r.x === 280 && r.y === 0));
});
test('mirror reflects only a bounded set as owned pilot projectiles and grants a short shield', () => {
    const f = fixture(); f.c.target = foe(500, 0);
    const distant = { x: 900, y: 0, vx: -1, vy: 0 };
    f.c.bullets.push(distant, ...Array.from({ length: 10 }, (_, i) => ({ x: i + 25, y: 0, vx: -2, vy: 0, damage: 300 })));
    assert.ok(f.run('mirror', 1));
    assert.equal(f.c.projectiles.length, 4);
    assert.equal(f.c.bullets.length, 7);
    assert.ok(f.c.bullets.includes(distant));
    assert.ok(f.c.projectiles.every(b => b.owner === f.p.id && b.vx === 470 && b.d === 48));
    assert.ok(f.p.shield > 0 && f.p.shieldTime < 3);
});
test('rescue heals living allies only; jammer does not interfere with named bosses or leap telegraphs', () => {
    const f = fixture();
    const near = { x: 40, y: 0, hp: 90, max: 100 }, fallen = { ...near, hp: 0 }, long = { ...near, x: 400 };
    const offline = { ...near, hp: 10, offline: true };
    f.c.allies.push(near, fallen, long, offline);
    assert.ok(f.run('rescue', 1));
    assert.equal(f.p.hp, 55); assert.equal(near.hp, 100); assert.equal(fallen.hp, 0); assert.equal(long.hp, 90); assert.equal(offline.hp, 10);
    const ordinary = foe(90, 0, { wind: .4, atk: .7 }), echo = foe(80, 0, { echo: true, wind: .4 }), midleap = foe(80, 0, { leap: true, wind: .4 });
    f.c.boss = foe(300, 0, { atk: 0 }); f.c.foes.push(ordinary, echo, midleap);
    assert.ok(f.run('jammer', 4));
    assert.ok(ordinary.atk > 4); assert.equal(ordinary.wind, 0);
    assert.equal(midleap.wind, .4); assert.equal(echo.wind, .4); assert.equal(f.c.boss.atk, 0);
});
test('Cruz sideral fires all directions, Relé leaves own fused slot alone, Arpón respects walls', () => {
    const f = fixture();
    assert.ok(f.run('compass', 1)); assert.equal(f.seen.shots.length, 4);
    assert.equal(f.seen.shots[1][0], Math.PI / 2);
    f.seen.shots.length = 0;
    assert.ok(f.run('compass', 4)); assert.equal(f.seen.shots.length, 8);
    skills.acquire(f.p.slots, 'overclock');
    skills.acquire(f.p.slots, 'solar');
    skills.acquire(f.p.slots, 'mend');
    assert.ok(skills.fuse(f.p.slots, 0, 2));
    f.p.slots[0].left = 10; f.p.slots[1].left = 10;
    assert.ok(f.run('overclock', 4));
    assert.equal(f.p.slots[0].left, 10); assert.equal(f.p.slots[1].left, 6);
    assert.equal(f.p.shoot, 0);
    const target = foe(400, 0);
    f.c.target = target; f.c.foes.push(target); f.c.solid = x => x < 355;
    assert.ok(f.run('harpoon', 4));
    assert.ok(target.x < 400 && target.x >= 355);
    assert.equal(f.seen.hits[0].entity, target);
    f.c.boss = target; const x = target.x;
    assert.ok(f.run('harpoon', 4)); assert.equal(target.x, x);
    assert.equal(f.run('nova'), false, 'existing casts remain dispatched by game.js');
});
