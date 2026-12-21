'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const context = vm.createContext({window:{},TextEncoder});
for(const f of ['public/game/rift-event.js','public/online/snapshot.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),context,{filename:f});
const Rift = context.window.NeonWaveRift, Wire = context.window.NeonWire;
const make = overrides => ({time:600,pilot:{x:350,y:-180},blocked:false,ending:false,seed:1722,crew:1,level:13,enemies:[],...overrides});
function deploy(config={}) {
    const warning = Rift.step(Rift.empty(),make(config));
    return Rift.step(warning.state,make({...config,time:605}));
}
test('warns at exactly 10:00, waits 5 seconds and adds three distinct commanders without removing a wave',()=>{
    const common = { x:350,y:-60,t:'drone',hp:4 };
    const enemies=[common], state=Rift.empty();
    assert.equal(Rift.step(state,make({time:599.999,enemies})).state.phase,'idle');
    const alert=Rift.step(state,make({enemies}));
    assert.equal(alert.cue,'warning');
    assert.equal(alert.state.at,605);
    assert.equal(Rift.step(alert.state,make({time:604.999,enemies})).state.phase,'warning');
    const deployment=Rift.step(alert.state,make({time:605,enemies}));
    assert.equal(deployment.cue,'spawn');
    assert.equal(new Set(deployment.bosses.map(e=>e.t)).size,3);
    assert.equal(Rift.count([...enemies,...deployment.bosses]),3);
    assert.equal(enemies[0],common);
});
test('does not deploy or settle inside arenas, after final, or twice after checkpoint restoration',()=>{
    const start=Rift.step(Rift.empty(),make()).state;
    assert.equal(Rift.step(start,make({time:740,blocked:true})).state.phase,'warning');
    assert.equal(Rift.step(start,make({time:1200,ending:true})).state.phase,'closed');
    const live=deploy();const stored=JSON.parse(JSON.stringify(live.state));
    const resumed=Rift.restore(stored);
    assert.equal(Rift.step(resumed,make({time:610,enemies:live.bosses.slice(1)})).cue,undefined);
    assert.equal(Rift.step(resumed,make({time:612,blocked:true})).cue,undefined);
    const prize=Rift.step(resumed,make({time:630,enemies:[]}));
    assert.equal(prize.cue,'reward');
    assert.equal(Rift.step(Rift.restore(prize.state),make({time:690})).cue,undefined);
    assert.equal(Rift.restore({phase:'active',at:1}).phase,'idle');
});
test('uses distinct boss tactics: volley, telegraphed ram and mine; more crew scales health',()=>{
    const solo=deploy().bosses, team=deploy({crew:4}).bosses;
    assert.ok(team.every((e,i)=>e.max>solo[i].max));
    const pilot={x:100,y:100,r:12}, attacks=Object.create(null);
    const hooks={shot:q=>(attacks.current.push(q)),move(){},hurt(){}};
    for(const boss of solo){
        boss.x=0;boss.y=0;boss.atk=0;
        attacks.current=attacks[boss.t]=[];
        Rift.tickBoss(boss,pilot,.02,hooks);
        if(boss.t==='rift-fang'){
            assert.ok(boss.wind>1);
            assert.equal(attacks.current.length,0);
            Rift.tickBoss(boss,pilot,1.10,hooks);
            assert.ok(boss.burst>0);
        }
    }
    assert.equal(attacks['rift-warden'].length,10);
    assert.equal(attacks['rift-fang'].length,3);
    assert.equal(attacks['rift-weaver'].filter(b=>b.mine&&b.arm>0).length,1);
});
test('packed network snapshots carry commander identities and visible warnings',()=>{
    const E=deploy().bosses;
    E[1].wind=1.05;E[1].guideAngle=1.4;
    const frame=Wire.makePacker().pack({E,B:[],EB:[],G:[],PK:[],FX:[],FT:[],RG:[]},[{x:350,y:-180,hp:100}]);
    const next=Wire.unpack(frame);
    assert.equal(Rift.count(next.E),3);
    assert.equal(next.E[1].t,'rift-fang');
    assert.equal(next.E[1].wind,1.05);
    assert.equal(next.E[1].guideAngle,1.4);
});
