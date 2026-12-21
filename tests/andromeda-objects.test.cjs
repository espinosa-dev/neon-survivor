'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../public/game/andromeda-objects.js');
const launch=(run,type)=>run.nearby(140,140,1050).find(o=>o.type===type && o.id.startsWith('0:0:'));
const frame=(run,p,hooks,count=1)=>{for(let i=0;i<count;i++)run.tick(.20,[p],hooks);};
test('nearby has reproducible launch landmarks, visual palettes and bounded work',()=>{
    for(const seed of [-817,0,6,1049]){
        const a=A.createRun(seed),b=A.createRun(seed);
        const first=a.nearby(140,140,900);
        assert.deepEqual(first,b.nearby(140,140,900));
        for(const t of ['asteroid','wormhole','star','relic','poison-gas'])assert.ok(first.some(o=>o.type===t),t);
        assert.equal(first.filter(o=>o.type==='wormhole'&&o.pairId==='0:0:pair').length,2);
        assert.deepEqual(a.nearby(NaN,100),[]);assert.ok(a.nearby(0,0,1e8).length<250);
        assert.notDeepEqual(first,A.createRun(seed+1).nearby(140,140,900));
    }
});
test('asteroid blocks bodies when present and never occupies forbidden terrain',()=>{
    const world={solid:(x,y,r)=>Math.hypot(x-365,y-262)<r+35,district:()=>({id:'magnetic'})};
    const run=A.createRun(67,world), o=launch(run,'asteroid');
    assert.ok(o);assert.ok(!world.solid(o.x,o.y,o.r));
    assert.equal(o.palette[2],'#ff9860');assert.ok(run.solid(o.x,o.y,4));
    const body={x:o.x,y:o.y,r:13};assert.equal(run.resolve(body),true);
    assert.ok(!run.solid(body.x+1,body.y,body.r));
});
test('wormhole folds near the matching exit, no ping-pong and never exits into a blocked position',()=>{
    const run=A.createRun(4),g=launch(run,'wormhole');
    const p={id:0,x:g.x,y:g.y,r:13,hp:100,flightX:100,flightY:120};
    let jumps=0;
    frame(run,p,{canLand:()=>false,onJump:()=>jumps++},3);
    assert.equal(jumps,0);assert.deepEqual([p.x,p.y],[g.x,g.y]);
    frame(run,p,{onJump:(q,entry,exit)=>{jumps++;assert.equal(entry.id,g.id);assert.equal(exit.id,g.partner.id);}},3);
    assert.equal(jumps,1);assert.ok(Math.hypot(p.x-g.partner.x,p.y-g.partner.y)<110);
    assert.ok(Math.hypot(p.x-g.partner.x,p.y-g.partner.y)>g.r);assert.ok(p.flightX<50);
    p.x=g.partner.x;p.y=g.partner.y;
    frame(run,p,{onJump:()=>jumps++},4);assert.equal(jumps,1);
});
test('relic requires continuous scan, grants only once and stays claimed after restore',()=>{
    const run=A.createRun(0),o=launch(run,'relic'),p={id:0,x:o.x,y:o.y,r:13,hp:100};
    let rewards=0;
    const hooks={onRelic:()=>rewards++};
    frame(run,p,hooks,4);assert.equal(rewards,0);
    frame(run,{...p,x:p.x+200},hooks,1);frame(run,p,hooks,5);assert.equal(rewards,0);
    frame(run,p,hooks,1);assert.equal(rewards,1);
    frame(run,p,hooks,8);assert.equal(rewards,1);
    assert.equal(launch(A.createRun(0,null,run.snapshot()),'relic').claimed,true);
});
test('pulse star telegraphs first, damages once per pulse and distinguishes outside',()=>{
    const run=A.createRun(3),o=launch(run,'star'),p={id:0,x:o.x+52,y:o.y,r:13,hp:100};
    let hurts=0;
    const hooks={hurt:()=>hurts++};
    frame(run,p,hooks,10);
    assert.equal(A.starStage(o,run.snapshot().elapsed).warning,true);
    assert.equal(hurts,0);
    frame(run,p,hooks,6);assert.equal(hurts,1);
    frame(run,p,hooks,28);assert.equal(hurts,2);
    assert.equal(run.isHazard(o.x+800,o.y+800),false);
});
test('moving toxic cloud slows inside, hurts periodically and resets after leaving',()=>{
    const run=A.createRun(16),o=launch(run,'poison-gas'),p={id:0,x:o.x,y:o.y,r:13,hp:100};
    let hurts=0;
    const hooks={hurt:(_,d)=>{assert.equal(d,6);hurts++;}};
    assert.equal(run.speedFactor(o.x,o.y,13),.63);assert.equal(run.isHazard(o.x,o.y),true);
    assert.equal(run.speedFactor(o.x-170,o.y+170),1);
    frame(run,p,hooks,2);assert.equal(hurts,0);
    frame(run,p,hooks,1);assert.equal(hurts,1);
    frame(run,p,hooks,4);assert.equal(hurts,1);
    frame(run,p,hooks,1);assert.equal(hurts,2);
    frame(run,{...p,x:p.x+196},hooks,1);
    frame(run,p,hooks,2);assert.equal(hurts,2);
});