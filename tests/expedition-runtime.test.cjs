'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const base=path.join(__dirname,'../public/game');
const context={window:{},console};vm.createContext(context);
for(const file of ['expeditions.js','expeditions-data.js'])vm.runInContext(fs.readFileSync(path.join(base,file),'utf8'),context);
const X=context.window.NeonExpeditions;
test('all five galaxies and complete original sprite banks exist',()=>{
 assert.equal(Object.keys(X.catalog).length,5);
 for(const id of X.order){const g=X.catalog[id];assert.equal(g.biomes.length,4);assert.equal(g.enemies.length,20);assert.equal(g.destinations.length,4);assert.equal(g.ships.length,4);assert.equal(g.minibosses.length,5);assert.equal(g.final.phases.length,3);
  const things=[...g.enemies,...g.minibosses,g.final,...g.destinations.flatMap(d=>[d,d.boss]),...g.ships.flatMap(d=>[d,d.captain,d.weapon]),...g.biomes.flatMap(b=>[b.chest,...b.hazards])];
  for(const thing of things){assert.ok(thing.art?.rows?.length>=16,thing.name);for(const row of thing.art.rows)for(const c of row)assert.ok(c==='.'||c===' '||thing.art.palette[c],thing.name+' unknown color '+c);}
  assert.equal(new Set(g.enemies.map(e=>e.art.rows.join(''))).size,20,id);
 }
});
test('four continuous regions, distinct blended palettes, eight seeded sites, one-time consumption',()=>{
 for(const id of X.order){const W=X.world(id);assert.equal(W.CELL,360);assert.equal(new Set([[2000,2000],[-2000,2000],[2000,-2000],[-2000,-2000]].map(a=>W.biome(...a).id)).size,4);const b=W.backgroundColor(-1,500),c=W.backgroundColor(1,500);assert.ok(Math.max(...b.map((v,i)=>Math.abs(v-c[i])))<=3);assert.ok(W.blendWeights(10,20).reduce((a,b)=>a+b,0)>.99);
  const run=W.createRun(),sites=run.sites(55);assert.equal(sites.length,8);const s=sites[0];assert.equal(run.siteAt(s.x,s.y,55).id,s.id);run.consume(s);assert.equal(run.siteAt(s.x,s.y,55),undefined);assert.equal(run.sites(55).length,7);
 }
});
test('each galaxy samples all twenty enemies and scales without negative stats',()=>{
 for(const id of X.order){const g=X.catalog[id],C=X.combat(id);for(const b of g.biomes){const c=new Set(Array.from({length:5},(_,i)=>C.choose(b.id,0,1,()=>i/5+.01)));assert.equal(c.size,5);}
  for(const e of g.enemies){const a=C.stats(e.id,1,0),b=C.stats(e.id,15,700);assert.ok(a.hp>0&&a.sp>0&&a.d>0&&b.hp>a.hp);}
  for(const s of g.ships){const plan=C.weaponPlan(s.weapon.id);assert.ok(plan?.speed>0&&plan.damage>0&&plan.offsets.length);}
  const r=g.destinations.find(d=>d.reward.kind==='weapon').reward;assert.ok(C.weaponPlan(r.weapon?.id||r.value));
 }
});
test('bosses and minijefes execute warnings and attacks through runtime without exceptions',()=>{
 for(const id of X.order){const g=X.catalog[id],C=X.combat(id),target={x:120,y:100,r:13,hp:100},shots=[];let calls=0;
 const ctrl={move:(b,x,y,dt)=>{b.x+=x*dt;b.y+=y*dt},shot:b=>shots.push(b),hurt:()=>calls++,summon:()=>calls++};
  for(const enemy of [...g.minibosses,g.final,...g.destinations.map(x=>x.boss),...g.ships.map(x=>x.captain)]){
   const b=C.createBoss(enemy,0,0,1,'test');assert.ok(b.hp>0);for(const phase of [1,.62,.27]){b.hp=b.max*phase;for(let i=0;i<100;i++){C.tickBoss(b,[target],.1,ctrl);C.tickFields(.1,[target],()=>calls++);}}assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y));
  }
  assert.ok(shots.length+calls>30,id);assert.ok(shots.every(s=>Number.isFinite(s.damage)&&Number.isFinite(s.vx)),id);
 }
});
