'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../public/game/andromeda-combat.js');

test('each Andromeda biome opens with a distinct enemy and weapon plan',()=>{
    const biomes=['Mar de Cristal','Cinturón Magnético','Falla Ionizada','Corona Prismática'];
    assert.equal(new Set(biomes.map(b=>A.choose(b,0,1,()=>.75))).size,4);
    assert.equal(new Set(biomes.map(b=>A.gun(b).name)).size,4);
    assert.deepEqual(biomes.map(b=>A.gun(b).bounces),[2,0,0,1]);
    assert.ok(A.gun(biomes[1]).splash>A.gun(biomes[0]).splash);
    assert.ok(A.gun(biomes[2]).pierce>=2);
    assert.ok(A.gun(biomes[3]).offsets.length>1);
});
test('Quartz produces exactly two viable splinters and a splinter never splits again',()=>{
    const e={...A.stats('quartz',12,400),t:'quartz',x:10,y:-20,ph:1,reinforcement:true};
    const children=A.splinters(e);
    assert.equal(children.length,2);
    for(const c of children) {
        assert.equal(c.t,'shardling');assert.equal(c.hp,c.max);
        assert.equal(c.reinforcement,true);assert.ok(Math.hypot(c.x-e.x,c.y-e.y)>16);
        assert.deepEqual(A.splinters(c),[]);
    }
});
test('Quartz Needle ricochets to nearest fresh enemy; two times with attenuation',()=>{
    const first={x:7,y:0,hp:3},second={x:125,y:0,hp:3},third={x:260,y:0,hp:3},dead={x:25,y:0,hp:0};
    const e=[first,second,third,dead];
    const b={x:7,y:0,vx:0,vy:-600,bounces:2,d:25,life:.2};
    assert.equal(A.ricochet(b,first,e,null),true);assert.equal(b.vx,600);
    assert.equal(b.ig,first);assert.equal(b.d,19);assert.equal(b.bounces,1);
    b.x=125;
    assert.equal(A.ricochet(b,second,e,null),true);assert.ok(b.vx>0);
    assert.equal(b.bounces,0);assert.equal(A.ricochet(b,third,e,null),false);
});
test('Prism targets with a telegraphed raster; moving off it avoids damage',()=>{
    const boss=A.createPrism(0,0,2);
    assert.ok(boss.hp>A.createPrism(0,0,1).hp);
    const p={x:260,y:0,r:13};let hurt=0;
    const hooks={hurt:()=>hurt++,move:()=>{},shot:()=>{}};
    A.tickPrism(boss,[p],1.3,hooks);
    assert.equal(hurt,0);assert.equal(boss.warning.beam,true);assert.equal(boss.warning.paths.length,1);
    const [a,pillar,o]=boss.warning.paths[0];assert.notEqual(pillar.y,a.y);assert.notEqual(o.y,pillar.y);
    p.x=920;p.y=910;
    A.tickPrism(boss,[p],1.1,hooks);
    assert.equal(hurt,0);assert.ok(boss.beam.life>0);
    p.x=260;p.y=0;boss.atk=0;boss.sequence=0;boss.hp=boss.max*.27;
    A.tickPrism(boss,[p],.02,hooks);
    assert.equal(boss.phase,3);assert.equal(boss.warning.paths.length,2);
    A.tickPrism(boss,[p],1.1,hooks);
    assert.equal(hurt,1);
});


test('two biome-specific minibosses have unique bodies and reject unknown IDs',()=>{
    const w=A.createMini('magnetic-warden',0,0), n=A.createMini('ion-nest',0,0,2);
    assert.equal(A.minis[w.t].biome,'magnetic');
    assert.equal(A.minis[n.t].biome,'ionized');
    assert.equal(w.andromedaMini,true);assert.ok(n.hp>A.createMini(n.t,0,0,1).hp);
    assert.equal(A.createMini('unknown',0,0),null);
});
test('magnetic warden delays its two converging rails and rewards leaving the marked line',()=>{
    const p={x:250,y:0,r:13}, e=A.createMini('magnetic-warden',0,0);
    let hurt=0;
    const hooks={move:()=>{},hurt:()=>hurt++,shot:()=>{}};
    A.tickMini(e,[p],1.6,hooks);
    assert.equal(e.warning.kind,'rails');assert.equal(e.warning.rails.length,2);assert.equal(hurt,0);
    A.tickMini(e,[p],1,hooks);
    assert.equal(hurt,0);
    p.y=160;A.tickMini(e,[p],.32,hooks);
    assert.equal(hurt,0);
    p.y=0;A.tickMini(e,[p],.08,hooks);A.tickMini(e,[p],.03,hooks);
    assert.equal(hurt,1);
});
test('ion nest telegraphs mines before staggered local explosions and shrapnel',()=>{
    const p={x:250,y:0,r:13}, e=A.createMini('ion-nest',0,0);
    let hurt=0, shots=0;
    const hooks={move:()=>{},hurt:()=>hurt++,shot:()=>shots++};
    A.tickMini(e,[p],1.6,hooks);
    assert.equal(e.warning.kind,'mines');assert.equal(e.warning.petals.length,4);assert.equal(shots,0);
    A.tickMini(e,[p],1.1,hooks);
    assert.equal(hurt,0); assert.equal(shots,0);
    A.tickMini(e,[p],.11,hooks);assert.equal(shots,4);assert.equal(hurt,0);
    A.tickMini(e,[p],.20,hooks);assert.equal(shots,8);assert.equal(hurt,1);
});
