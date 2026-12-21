'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Pilots=require('../public/game/pilots.js');
const Skills=require('../public/game/skills.js');
const Suits=require('../public/game/suits.js');
const Art=require('../public/game/ability-art.js');

test('Refractor is a campaign-only unlock even when already owned',()=>{
    assert.equal(Pilots.get('refractor').campaignOnly,true);
    assert.ok(!Pilots.recruitableIds.includes('refractor'));
    for (const roster of [['explorer'],['explorer','refractor'],Object.keys(Pilots.catalog)]) {
        for (const rng of [()=>0,()=>.075,()=>.9999]) {
            const result=Pilots.recruitBatch(roster,15000,10,rng);
            assert.ok(result.draws.every(x=>x.pilot!=='refractor'));
            assert.equal(result.pilotsUnlocked.includes('refractor'),roster.includes('refractor'));
        }
    }
});

test('Refractor has a new kit, palette, independent loadout and distinct icons',()=>{
    const pool=Skills.poolFor('refractor');
    assert.equal(pool.length,6);
    assert.ok(pool.every(x=>x.startsWith('refractor_')&&!Skills.owns('explorer',x)));
    assert.deepEqual(Pilots.initialSkills(['dash','refractor_vortex'],'refractor'),['refractor_pulse','refractor_vortex']);
    assert.equal(new Set(pool.map(Art.svg)).size,6);
    assert.ok(pool.every(x=>Art.svg(x).length>100));
    assert.deepEqual(Pilots.kits.refractor.offsets,[-.19,0,.19]);
    const sample={pilotClass:'refractor',hp:50,max:100};
    Pilots.fieldSupply(sample,[]);
    assert.deepEqual([sample.hp,sample.shield,sample.shieldTime],[66,14,3]);
    const look=Suits.normalizePilotLook('refractor',{body:'opal',pattern:'prism-veins',shape:'crown'});
    assert.deepEqual([look.body,look.pattern,look.shape],['opal','prism-veins','crown']);
    assert.equal(Suits.normalizePilotLook('aurora',look).body,'base');
});

test('Pulso Espejo splits frontal projectiles and keeps the projectile budget',()=>{
    const p={id:'pilot',x:0,y:0,dmg:1}, front={x:22,y:3,damage:12}, back={x:-22,y:3,damage:12};
    const c={aim:0,foes:[],projectiles:[],bullets:[front,back],rings:[],fx:()=>{}};
    assert.equal(Skills.castExtra(p,'refractor_pulse',1,c),true);
    assert.deepEqual(c.bullets,[back]);
    assert.equal(c.projectiles.length,2);
    assert.ok(c.projectiles[0].vy<0&&c.projectiles[1].vy>0);
    assert.ok(c.projectiles.every(s=>s.owner==='pilot'&&s.pi===1));
    c.projectiles=Array(379).fill(null);c.bullets=[front];
    Skills.castExtra(p,'refractor_pulse',4,c);
    assert.equal(c.projectiles.length,380);
    assert.deepEqual(c.bullets,[front]);
});

test('startingStats only allows rank ten with the explicit campaign cap',()=>{
    const full={hp:99,dmg:10,armor:10,ability:10,mag:10,xp:10,regen:10};
    const normal=Suits.startingStats(full), campaign=Suits.startingStats(full,10);
    for(const invalid of [7,11,100,'10',Infinity]) assert.deepEqual(Suits.startingStats(full,invalid),normal);
    assert.deepEqual([normal.max,campaign.max,normal.armor,campaign.armor,normal.cooldownMod,campaign.cooldownMod],[140,180,.2,.4,.75,.5]);
    assert.ok(campaign.dmg>normal.dmg&&campaign.mag>normal.mag&&campaign.regen>normal.regen);
});
