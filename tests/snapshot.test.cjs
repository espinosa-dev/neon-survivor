'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Wire=require('../public/online/snapshot.js');
const blank=()=>Object.fromEntries(['E','B','EB','G','PK','FX','FT','RG'].map(k=>[k,[]]));
test('four-pilot overloaded visual snapshot has bounded size and preserves hazards',()=>{
    const crew=[0,1,2,3].map((id)=>({id,x:id*100,y:0,hp:100}));
    const frame=blank();
    frame.E=Array.from({length:540},(_,i)=>({x:i*3,y:i%50,t:'venom',r:15,hp:70,max:80,c:'#bbccdd',ph:1.1231143,flightX:76.530592,flightY:12.351253,hit:0,wind:.56,guideAngle:1.52125,atk:4.2,d:15,sp:90,xp:4,pt:25,cd:0,oh:0}));
    frame.E[0].targetMark={x:22,y:63};
    frame.E.push({x:123400,y:2345,r:9,t:'runner'});
    frame.EB=Array.from({length:230},(_,i)=>({x:2*i,y:100,vx:56.235,vy:-32.865,r:7,art:'stellar-venom',color:'#aff00d',status:{seconds:4,damagePerSecond:5},life:4.4,damage:14}));
    frame.G=Array.from({length:1500},(_,i)=>({x:i,y:80,v:4}));
    frame.G[0].core=true;
    frame.FX=Array.from({length:450},(_,i)=>({x:i,y:90,vx:45.432434,vy:34.235, s:3,l:.2,m:.6,c:'#aaffdf'}));
    const packer=Wire.makePacker(), packed=packer.pack(frame,crew);
    const original=Buffer.byteLength(JSON.stringify(frame));
    const compact=Buffer.byteLength(JSON.stringify(packed));
    assert.ok(compact<original*.40, 'under 40% of original: '+compact+' / '+original);
    assert.ok(compact<96*1024,'room to spare below LAN HTTP size limit');
    const decoded=Wire.unpack(JSON.parse(JSON.stringify(packed)));
    assert.equal(decoded.E.length,540);assert.deepEqual(decoded.E[0].targetMark,{x:22,y:63});
    assert.equal(decoded.EB[0].art,'stellar-venom');
    assert.equal(decoded.G[0].core,true);assert.equal(decoded.FX.length,70);
    assert.equal(packer.pack(frame,crew).E[0][0], packed.E[0][0], 'id stable');
});
test('motion interpolates between authoritative packets but immediately snaps a teleport',()=>{
    const motion=Wire.makeMotion();
    let f={...blank(),players:[{id:0,x:0,y:0}],E:[{wireId:1,x:0,y:100}]};
    motion.take(f,0);
    f={...blank(),players:[{id:0,x:40,y:20}],E:[{wireId:1,x:50,y:110}]};
    motion.take(f,60);
    assert.equal(f.players[0].x,0);
    motion.advance(90);
    assert.equal(f.players[0].x,20);
    assert.equal(f.E[0].x,25);
    motion.advance(120);
    assert.equal(f.players[0].x,40);
    f={...blank(),players:[{id:0,x:2500,y:-80}]};
    motion.take(f,120,true);
    assert.equal(f.players[0].x,2500);
    assert.equal(Wire.unpack({wire:99}),null);
});
test('support telegraph and temporary enemy shield are renderable by remote guests',()=>{
    const crew=[{id:0,x:0,y:0,hp:100}], frame=blank();
    frame.E=[
        {x:120,y:20,r:14,t:'medic',supportMark:{x:50,y:45,r:18,left:.54,total:.78,kind:'heal'}},
        {x:50,y:45,r:18,t:'tank',enemyShield:11.271,shieldLeft:3.88}
    ];
    const view=Wire.unpack(JSON.parse(JSON.stringify(Wire.makePacker().pack(frame,crew))));
    assert.deepEqual(view.E[0].supportMark,frame.E[0].supportMark);
    assert.deepEqual([view.E[1].enemyShield,view.E[1].shieldLeft],[11.27,3.88]);
});
test('a full four-pilot wave reaches remote guests without exceeding the LAN and online budgets',()=>{
    const crew=[0,1,2,3].map(id=>({id,x:(id%2)*1550,y:Math.floor(id/2)*1140,hp:100}));
    const frame=blank(), horde=2592;
    frame.E=Array.from({length:horde},(_,i)=>{
        const p=crew[i%4], x=p.x+(i%40)*31-650, y=p.y+(i%37)*24-450;
        return { x,y,t:i%23===0?'projector':'venom',r:15,hp:25,max:40,c:'#b8f957',ph:i/100,
            ...(i%23===0?{supportMark:{x:x+52,y:y-43,r:16,kind:'shield',left:.93,total:1}}:{}),
            ...(i%5===0?{wind:.31,guideAngle:2.81,targetMark:{x:x+4,y:y-3}}:{}),
            ...(i%9===0?{enemyShield:4.7,shieldLeft:3.26}:{}) };
    });
    frame.B=Array.from({length:640},(_,i)=>({x:i*3,y:i,vx:114,vy:96,c:'#ddffcc',r:6,splash:80}));
    frame.EB=Array.from({length:700},(_,i)=>({x:i*3,y:i,vx:66,vy:26,r:10,art:'stellar-venom',color:'#aff00d',plan:'spiral',area:150,arm:.4}));
    frame.G=Array.from({length:900},(_,i)=>({x:i,y:i,core:i===0}));
    frame.FX=Array.from({length:120},(_,i)=>({x:i,y:i,s:2,l:.5,m:1,c:'#aff00d'}));
    const packed=Wire.makePacker().pack(frame,crew), size=Buffer.byteLength(JSON.stringify({type:'state',players:crew,...packed}));
    assert.ok(size<218*1024,'combined payload is '+size+' bytes');
    const decoded=Wire.unpack(JSON.parse(JSON.stringify(packed)));
    assert.equal(decoded.E.length,horde);
    assert.deepEqual(decoded.E.map(e=>e.t),frame.E.map(e=>e.t));
    assert.deepEqual(decoded.E.map(e=>[e.x,e.y]),frame.E.map(e=>[e.x,e.y]));
    assert.equal(decoded.EB.length,700);
    assert.equal(decoded.G.filter(o=>o.core).length,1);
    assert.ok(decoded.E.some(e=>e.supportMark?.kind==='shield'));
    assert.equal(Wire.unpack({...blank(),wire:1,E:[[1,10,20,'tank',15,22,30,'#abcdef',0,0,9]]}).E[0].flightX,0);
});

test('weapon-zone lieutenants expose their cast marks and beam to coop guests',()=>{
    const crew=[{id:0,x:0,y:0,hp:100}], frame=blank();
    const deckWarning={left:.68,plan:{shape:'beam',radius:425},x:50,y:45};
    frame.E=[{x:50,y:45,r:18,t:'oracle',deckGuard:'stitch',deckWarning,deckBeam:{...deckWarning,left:.17}}];
    const view=Wire.unpack(JSON.parse(JSON.stringify(Wire.makePacker().pack(frame,crew))));
    assert.equal(view.E[0].deckGuard,'stitch');
    assert.deepEqual(view.E[0].deckWarning,deckWarning);
    assert.deepEqual(view.E[0].deckBeam,frame.E[0].deckBeam);
});
