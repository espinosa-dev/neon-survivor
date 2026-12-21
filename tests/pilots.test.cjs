'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Pilots=require('../public/game/pilots.js');
const Suits=require('../public/game/suits.js');
test('the original pilot keeps the exact existing stats and opening slots',()=>{
    const baseline=Suits.startingStats({hp:3, dmg:5, speed:2});
    assert.equal(Pilots.stats(baseline,undefined),baseline);
    assert.deepEqual(Pilots.initialSkills(['dash','rail'],'explorer'),['dash','rail']);
    assert.equal(Pilots.normalize('__proto__'),'explorer');
    assert.equal(Object.keys(Pilots.catalog).length,6);
});
test('four roles grant distinct mechanics, kits and tradeoffs',()=>{
    const base=Suits.startingStats({});
    for(const id of ['aurora','bastion','vector','harpoon']) {
        assert.notDeepEqual(Pilots.stats(base,id),base);
        const {skill}=Pilots.get(id);
        const [,a,b]=Pilots.pool(id);
        assert.equal(Pilots.initialSkills([],id)[0],skill);
        assert.deepEqual(Pilots.initialSkills(['dash','nova'],id),[skill,null]);
        assert.deepEqual(Pilots.initialSkills([a,b],id),[a,b,skill]);
        assert.deepEqual(Pilots.initialSkills([a,skill],id),[a,skill]);
        assert.deepEqual(Pilots.initialSkills([a,b],id,[skill,a]),[null,b]);
    }
    const custom={...Suits.fullSet(),visor:'ember'};
    assert.equal(Pilots.appearance(custom,'aurora'),custom);
    assert.equal(Pilots.appearance(Suits.fullSet(),'aurora').visor,'aurora');
});
test('Aurora may heal a living nearby ally only; normal Nanocura is self-only',()=>{
    const p={x:0,y:0,hp:50,max:100,pilotClass:'aurora'};
    const injured={x:200,y:0,hp:95,max:100};
    const down={x:10,y:15,hp:0,max:100};
    const far={x:220,y:0,hp:20,max:100};
    const offline={x:15,y:0,hp:25,max:100,offline:true};
    assert.equal(Pilots.heal(p,[p,injured,down,far,offline],1).length,1);
    assert.deepEqual([p,injured,down,far,offline].map(x=>x.hp),[72,100,0,20,25]);
    p.pilotClass='explorer';
    injured.hp=45;
    assert.deepEqual(Pilots.heal(p,[injured],1),[]);
    assert.equal(injured.hp,45);
});

test('each specialist has its own default firearm, field supply, and perk scaling',()=>{
    const weapons=Object.values(Pilots.kits);
    assert.equal(new Set(weapons.map(w=>w.pickupType)).size,5);
    assert.equal(new Set(weapons.map(w=>w.interval)).size,5);
    const base=Suits.startingStats({hp:5,dmg:5,mag:5,regen:5});
    assert.equal(Pilots.stats(base,'bastion',{hp:5}).max,185);
    assert.equal(Pilots.stats(base,'aurora',{mag:5}).mag,185);
    const pilot={pilotClass:'bastion',hp:30,max:100,shield:0,shieldTime:0};
    Pilots.fieldSupply(pilot,[]);
    assert.deepEqual([pilot.hp,pilot.shield,pilot.shieldTime],[46,20,5]);
    const vector={pilotClass:'vector',hp:40,max:85};
    Pilots.fieldSupply(vector,[]);
    assert.equal(vector.supplyUntil,5);
    const friend={x:20,y:20,hp:30,max:85};
    const medic={pilotClass:'aurora',x:10,y:10,hp:50,max:100};
    Pilots.fieldSupply(medic,[friend]);
    assert.deepEqual([medic.hp,friend.hp],[78,44]);
});

test('recruitment uses an 8 percent new pool and 450 neon duplicate refunds',()=>{
    const script=[.07999,0,.080,0,.1,.9,.20,0,.9,.5];
    const purchase=Pilots.recruitBatch(['explorer'],7500,5,()=>script.shift());
    assert.deepEqual(purchase.draws.map(x=>[x.pilot,x.duplicate,x.refund]),
        [['aurora',false,0],['explorer',true,450],['aurora',true,450],['explorer',true,450],['aurora',true,450]]);
    assert.equal(purchase.neons,1800);
    assert.deepEqual(purchase.pilotsUnlocked,['explorer','aurora']);
    assert.throws(()=>Pilots.recruitBatch(['explorer'],7499,5,()=>0),/saldo/);
    assert.throws(()=>Pilots.recruitBatch(['explorer'],15000,3,()=>0),/1, 5 o 10/);
    const complete=Pilots.recruitBatch(Object.keys(Pilots.catalog),15000,10,()=>0);
    assert.equal(complete.refunded,4500);
    assert.ok(complete.draws.every(x=>x.duplicate));
});
