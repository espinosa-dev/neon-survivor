const test=require('node:test'),assert=require('node:assert/strict'),Foes=require('../public/game/enemies.js');
test('eight echo patterns are distinct and telegraphed with dangerous and safe zones',()=>{
 const ids=['herald','reaver','oracle','sentinel_echo','venom_echo','rift_echo','scythe_echo','gravity_echo'];
 const roster=new Set(Array.from({length:60},(_,i)=>Foes.echoType(180,i)));const signatures=new Set();
 for(const t of ids){
 assert.ok(roster.has(t)); const e={t,x:0,y:0,c:Foes.catalog[t].c},p={x:200,y:0,r:12,hp:100},side={x:200,y:62,r:12,hp:100},far={x:1200,y:1200,r:12,hp:100},hit=[],shots=[];
 e.echoAttack=Foes.echoAttackPlan(e,p,{index:2,damageScale:1.2,warningScale:.9});const a=e.echoAttack;
 signatures.add([a.lines.length,a.marks.length,a.angles.length,a.speed||0].join('/'));
 const hooks={players:[p,side,far],hurt:q=>hit.push(q),shot:q=>shots.push(q)};
 Foes.tickEchoAttack(e,.2,hooks);assert.equal(hit.length+shots.length,0);
 Foes.tickEchoAttack(e,2,hooks);assert.ok(hit.length+shots.length>0,t);assert.equal(e.echoAttack,null);assert.ok(!hit.includes(far));
 if(t==='sentinel_echo'){assert.ok(!hit.includes(p));assert.ok(hit.includes(side));}
 if(t==='venom_echo')assert.ok(shots.some(b=>b.status));
 }
 assert.equal(signatures.size,8);
});
