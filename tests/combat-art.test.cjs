'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const Art = require('../public/game/combat-art.js');
const Enemies = require('../public/game/enemies.js');

function canvas() {
    const ops = [], c = {};
    for (const prop of ['fillStyle','strokeStyle','lineWidth','globalAlpha'])
        Object.defineProperty(c,prop,{set(v){ops.push([prop,v])}});
    for (const method of ['beginPath','closePath','setLineDash','moveTo','lineTo','fill','fillRect','arc','stroke','save','restore'])
        c[method]=(...args)=>ops.push([method,...args]);
    return {c,ops};
}
const b={x:514,y:378,r:5,vx:230,vy:0,life:2};
const pixelInk=ops=>ops.filter(([k])=>k==='fillRect').map(op=>op.slice(1));
test('ordinary, mini-echo, rift and ship attack groups choose distinct pixel silhouettes',()=>{
    const families=[
        [{art:'shooter'},'bolt'],[{art:'sniper'},'needle'],[{art:'minibossBurst'},'elite'],
        [{art:'rift-guardian'},'guardian'],[{art:'rift-core'},'core'],
        [{art:'eternity'},'eternity'],[{art:'eternity-echo'},'afterimage'],
        [{plan:'spores'},'spores'],[{plan:'echo'},'echo'],[{plan:'shard'},'shard']
    ];
    const signatures=new Set();
    for(const [meta,style] of families) {
        const shot={...b,...meta};
        const before={...shot};
        const {c,ops}=canvas();
        assert.equal(Art.projectileStyle(shot),style);
        Art.drawProjectile(c,shot,1.3);
        assert.deepEqual(shot,before);
        const dots=pixelInk(ops);
        assert.ok(dots.length>8);
        assert.ok(dots.every(args=>args.every(Number.isInteger)));
        assert.ok(dots.every(([x,y])=>Math.abs(x-b.x)<12&&Math.abs(y-b.y)<12));
        signatures.add(JSON.stringify(dots));
    }
    assert.equal(signatures.size,families.length);
    assert.equal(Art.projectileStyle({plan:'constructor',art:'__proto__'}),'pellet');
});
test('directional sprites rotate their integer mask when a bullet reverses',()=>{
    const left=canvas(),right=canvas();
    Art.drawProjectile(left.c,{...b,art:'sniper',vx:-230});
    Art.drawProjectile(right.c,{...b,art:'sniper',vx:230});
    assert.notDeepEqual(pixelInk(left.ops),pixelInk(right.ops));
});
test('enemy patterns still emit with equal physics, plus a render-only stamp',()=>{
    const e={pattern:'shooter',x:10,y:15,c:'#ff8080',d:10,atk:0};
    const shots=[];
    Enemies.steer(e,{dx:20,dy:0,d:20,dt:.1},b=>shots.push(b));
    assert.deepEqual(shots,[{x:10,y:15,vx:230,vy:0,r:4,damage:8,color:'#ff8080',life:3,art:'shooter'}]);
});
test('warning artwork keeps the attack footprint and balances canvas state',()=>{
    const plans = [
        [Art.drawLeap,[{x:19,y:27,r:140,duration:1.2,left:.5},{echo:true}],["arc",19,27,140]],
        [Art.drawShipWarning,[{x:0,y:0,tx:32,ty:44,angle:0,plan:{id:'bloom',shape:'circle',radius:105,color:'#78f89e'}}],["arc",32,44,105]],
        [Art.drawShipWarning,[{x:0,y:0,angle:0,plan:{id:'acid',shape:'beam',width:23,color:'#72ff73'}},true],["lineTo",1450,0]],
        [Art.drawFinal,[{kind:'wave',x:0,y:0,r:205,left:0}],["arc",0,0,205]],
        [Art.drawFinal,[{kind:'ray',x:1,y:2,a:0,length:507,left:0}],["lineTo",508,2]],
        [Art.drawFinal,[{kind:'meteor',marks:[{x:20,y:10,r:60}]}],["arc",20,10,60]]
    ];
    for(const [draw,args,op] of plans){
        const {c,ops}=canvas();
        draw(c,...args);
        assert.ok(ops.some(x=>x.slice(0,op.length).join(',')===op.join(',')));
        assert.deepEqual(ops[0],['save']);
        assert.deepEqual(ops.at(-1),['restore']);
    }
});
