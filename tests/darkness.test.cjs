'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Dark = require('../public/game/darkness.js');
const pilot = (id, x, y) => ({ id, x, y, r: 13, hp: 300, inv: 0 });
const damage = (p, hp) => { if (!p.inv) p.hp -= hp };
function cast(b, serial, players, hooks) {
    b.serial = serial; b.cooldown = 0;
    Dark.tick(b, .05, players, hooks);
    return b.hazard;
}
test('casts a readable fixed bind, damages once, paralyzes only unprotected pilots in the mark', () => {
    const b = Dark.create({ level: 18 });
    const caught = pilot(0, -180, 130), dodged = pilot(1, 180, 130), immune = pilot(2, 0, 130);
    immune.inv = 1;
    const statuses = [], banners = [];
    const ps = [caught, dodged, immune], hooks = { damage, paralyze: (p,t) => statuses.push([p.id,t]), banner: s => banners.push(s) };
    const h = cast(b, 0, ps, hooks);
    assert.equal(h.kind, 'bind'); assert.match(banners[0], /GRILLETES/);
    Dark.tick(b, h.duration - .01, ps, hooks);
    assert.deepEqual(ps.map(p=>p.hp), [300,300,300]);
    dodged.y += 150;
    Dark.tick(b, .02, ps, hooks);
    assert.deepEqual(ps.map(p=>p.hp), [279,300,300]);
    assert.deepEqual(statuses, [[0,.85]]);
    Dark.tick(b,.25,ps,hooks);
    assert.equal(caught.hp,279);
    Dark.tick(b,.2,ps,hooks); assert.equal(b.hazard,null);
});
test('lances lock their heading with a warning and permit dodging to the side', () => {
    const b = Dark.create(), p = pilot(0,0,180), side = pilot(1,180,180);
    const h = cast(b,1,[p,side],{damage});
    assert.equal(h.rays.length,3); assert.ok(h.duration >= .64 && h.duration < 1);
    const snapshot = JSON.parse(JSON.stringify(b));
    Dark.tick(snapshot,h.duration+.1,[p,side],{damage});
    assert.deepEqual([p.hp,side.hp],[268,300]);
    Dark.tick(snapshot,.08,[p,side],{damage});
    assert.equal(p.hp,268);
});
test('tide sweeps once and leaves the telegraphed gap safe',()=>{
    const b = Dark.create(), p = pilot(0,0,225);
    const h = cast(b,2,[p],{damage}); assert.equal(h.kind,'tide');
    const safe = pilot(1,h.x+Math.cos(h.opening)*220,h.y+Math.sin(h.opening)*220);
    const unsafe = pilot(2,h.x-Math.cos(h.opening)*220,h.y-Math.sin(h.opening)*220);
    for(let i=0;i<82;i++)Dark.tick(b,1/60,[safe,unsafe],{damage});
    assert.equal(safe.hp,300); assert.equal(unsafe.hp,300,'wave has not crossed them yet');
    for(let i=0;i<100;i++)Dark.tick(b,1/60,[safe,unsafe],{damage});
    assert.equal(safe.hp,300); assert.equal(unsafe.hp,272);
});
test('later phase gains harder attacks; dead boss and absent players never cast', () => {
    const normal=Dark.create({level:20,crew:1}), party=Dark.create({level:20,crew:4});
    assert.ok(party.max>2*normal.max);
    const p=pilot(0,0,210), base=cast(normal,0,[p],{});
    party.hp *= .4;
    const high=cast(party,0,[p],{});
    assert.equal(party.ph,1); assert.ok(high.damage > base.damage && high.duration < base.duration);
    const frozen=JSON.stringify(party); Dark.tick(party,1,[{...p,offline:true}],{damage});
    assert.equal(JSON.stringify(party),frozen);
    party.hp=0; Dark.tick(party,5,[p],{damage});
    assert.equal(p.hp,300);
});
test('all painted attacks and boss can draw with the browser Canvas API', () => {
    const calls = new Map(), c = new Proxy({}, { get: (_,prop) => (...args) => {
        calls.set(prop, (calls.get(prop) || 0)+1);
        for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n));
        if (prop === 'createRadialGradient') return {addColorStop(){}};
    } });
    Dark.drawArena(c,{x:10,y:15},720,480,3,false);
    const b=Dark.create(), p=pilot(0,0,160);
    for(const serial of [0,1,2]){
        const h=cast(b,serial,[p],{}); Dark.drawHazard(c,b,3); Dark.drawBoss(c,b,3);
        Dark.tick(b,h.duration+.02,[p],{}); Dark.drawHazard(c,b,3.4);
    }
    assert.ok(calls.get('arc') > 45 && calls.get('restore')===calls.get('save'));
});

test('Betelgeuse and Sagitario A* present distinct boss kits with shorter but real tells', () => {
    const p = pilot(0,0,180);
    const fire=Dark.create({type:'betelgeuse'}), voidSnake=Dark.create({type:'sagittarius'});
    const t = Dark.create(), shots=[];
    assert.match(fire.nm,/SUPERNOVA/); assert.match(voidSnake.nm,/SERPIENTE/);
    const h=cast(fire,0,[p],{});
    assert.equal(h.kind,'flare'); assert.ok(h.duration>=.64 && h.duration<1);
    Dark.tick(fire,h.duration-.01,[p],{projectile:s=>shots.push(s)});
    assert.equal(shots.length,0);
    Dark.tick(fire,.02,[p],{projectile:s=>shots.push(s)});
    assert.equal(shots.length,9); assert.ok(shots.every(s=>!s.status));
    Dark.tick(fire,.3,[p],{projectile:s=>shots.push(s)});
    assert.equal(shots.length,18);
    const poison = cast(voidSnake,0,[p],{});
    const out=[];
    Dark.tick(voidSnake,poison.duration+.02,[p],{projectile:s=>out.push(s)});
    assert.equal(out.length,5); assert.ok(out.every(s=>s.status.seconds===3 && s.status.damagePerSecond===4));
    Dark.tick(voidSnake,.34,[p],{});
    assert.equal(cast(voidSnake,1,[p],{}).kind,'singularity');
    assert.equal(cast(t,0,[p],{}).kind,'bind');
});
