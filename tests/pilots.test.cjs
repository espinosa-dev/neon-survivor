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
    assert.equal(Object.keys(Pilots.catalog).length,5);
});
test('four roles grant distinct mechanics, kits and tradeoffs',()=>{
    const base=Suits.startingStats({});
    for(const id of ['aurora','bastion','vector','harpoon']) {
        assert.notDeepEqual(Pilots.stats(base,id),base);
        const {skill}=Pilots.get(id);
        assert.equal(Pilots.initialSkills([],id)[0],skill);
        assert.deepEqual(Pilots.initialSkills(['dash','nova'],id),['dash','nova',skill]);
        assert.deepEqual(Pilots.initialSkills(['dash',skill],id),['dash',skill]);
        assert.deepEqual(Pilots.initialSkills(['dash','nova'],id,[skill]),['dash','nova']);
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
