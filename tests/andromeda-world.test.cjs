const test = require('node:test');
const assert = require('node:assert/strict');
const base = require('../public/game/world.js');
const world = base.forGalaxy('andromeda');
const find = (type, x1, y1, x2, y2, seed=254) => {
  for (let y=y1;y<=y2;y++) for(let x=x1;x<=x2;x++){ const o=world.objectAt(x,y,seed); if(o?.type===type)return o }
  throw Error('Missing fixture '+type)
};
test('Andromeda selects four distinctive quadrants without changing Milky Way defaults',()=>{
  assert.equal(base.forGalaxy('milky-way'),base);
  assert.notEqual(world,base);
  const corners=[[600,600],[-600,600],[600,-600],[-600,-600]];
  assert.deepEqual(corners.map(([x,y])=>world.biome(x,y).id),['crystal','magnetic','ionized','prismatic']);
  assert.equal(new Set(corners.map(([x,y])=>String(world.backgroundColor(x,y)))).size,4);
  assert.equal(world.celestialSites(254).length,0);
  assert.equal(base.celestialSites(254).length,3);
  assert.notEqual(world.objectAt(1,0,254)?.type,base.objectAt(1,0,254)?.type);
});
test('Mar de Cristal has solid shards, while magnetic pulls and prismatic speeds change motion',()=>{
  const shard=world.objectAt(1,0,254);
  assert.equal(shard.type,'crystal');
  assert.equal(world.solid(shard.x,shard.y,12,254),true);
  const pilot={x:shard.x,y:shard.y,r:12};
  world.resolve(pilot,254);
  assert.ok(Math.hypot(pilot.x-shard.x,pilot.y-shard.y)>=shard.r+12);
  const magnet=find('magnet',-8,1,-1,8);
  const a={x:magnet.x+30,y:magnet.y,r:12};
  world.applyGravity(a,.1,254);
  assert.ok(a.x<magnet.x+30);
  assert.ok(world.speedFactor(magnet.x,magnet.y,254)<1);
  const prism=find('prism',-8,-8,-1,-1);
  assert.ok(world.speedFactor(prism.x,prism.y,254)>1);
});
test('Ion vents telegraph before damage and crystal caches are claimed once across restore',()=>{
  const vent=find('ionVent',1,-8,8,-1);
  const cache=world.objectAt(0,1,254);
  const r=base.createRun({galaxy:'andromeda'});
  const pilot={x:vent.x,y:vent.y,r:12,id:1,hp:100};
  let damage=0, claims=0;
  for(let i=0;i<15;i++)r.tick(.1,254,[pilot],{hurt:(_,amount)=>damage+=amount});
  assert.equal(damage,0);
  for(let i=0;i<5;i++)r.tick(.1,254,[pilot],{hurt:(_,amount)=>damage+=amount});
  assert.equal(damage,9);
  pilot.x=cache.x; pilot.y=cache.y;
  for(let i=0;i<18;i++)r.tick(.1,254,[pilot],{claim:()=>claims++});
  assert.equal(claims,1);
  const resumed=world.createRun();
  resumed.restore(r.snapshot());
  for(let i=0;i<18;i++)resumed.tick(.1,254,[pilot],{claim:()=>claims++});
  assert.equal(claims,1);
});

test('The launch is safe across seeds and transitions are smooth on both axes',()=>{
  for(let seed=0;seed<64;seed++){
    for(let x=90;x<=190;x+=20) for(let y=90;y<=190;y+=20) {
      assert.equal(world.solid(x,y,13,seed),false);
      assert.equal(world.isHazard(x,y,13,seed),false);
      assert.equal(world.speedFactor(x,y,seed),1);
    }
    for(const [a,b] of [[[-1,95],[1,95]],[[95,-1],[95,1]]]){
      const [x,y]=a, [u,v]=b;
      assert.ok(Math.abs(world.speedFactor(x,y,seed)-world.speedFactor(u,v,seed))<.035);
      assert.ok(world.backgroundColor(x,y).every((c,i)=>Math.abs(c-world.backgroundColor(u,v)[i])<.3));
    }
  }
});
test('Every quadrant paints representative terrain and bounds draw work',()=>{
  const canvas=()=>({
    fillStyle:'',globalAlpha:1,depth:0,count:0,colors:new Map(),
    save(){this.depth++},restore(){this.depth--},translate(){},
    fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isFinite));assert.ok(w>0&&h>0);this.count++; this.colors.set(this.fillStyle,(this.colors.get(this.fillStyle)??0)+1)}
  });
  const bases=[[0,0],[-840,0],[0,-840],[-840,-840]].map(([x,y])=>{
    const c=canvas(), cam={x,y};
    base.drawWorld(c,cam,840,840,254,1.9,{galaxy:'andromeda'});
    world.createRun().draw(c,cam,840,840,254,1.9);
    assert.equal(c.depth,0);
    assert.ok(c.colors.size>=8);
    assert.ok(c.count<5000);
    return [...c.colors.keys()].slice(0,6).join(';');
  });
  assert.equal(new Set(bases).size,4);
});

test('The habitat blend has a broad overlap, curves across the chart and normalizes its weights',()=>{
  const material=(x,y)=>world.blendWeights(x,y);
  const a=material(-225,1180), mid=material(0,1180), b=material(225,1180);
  assert.ok(a[0]>0 && a[1]>0 && b[0]>0 && b[1]>0);
  assert.ok(a[0]<mid[0]&&mid[0]<b[0]);
  assert.ok(Math.abs(mid[0]-material(0,2180)[0])>.13);
  for(const [x,y] of [[0,0],[400,-400],[-740,202],[-1050,-1050],[1100,1100]]){
    const weights=material(x,y);
    assert.ok(weights.every(w=>w>=0&&w<=1));
    assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-10);
  }
  assert.deepEqual(material(-1100,-1100),[0,0,0,1]);
  assert.deepEqual(material(1100,1100),[1,0,0,0]);
});
test('Adjacent raster tiles share the same world seam samples; camera travel reuses baked scenery',()=>{
  const old=global.document, rasters=[];
  const creates=[];
  global.document={createElement(type){
    assert.equal(type,'canvas');
    const fake={fillRect(){},drawImage(){},save(){},restore(){},translate(){},
      createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},
      putImageData(img){rasters.push(img)}
    };
    creates.push(fake);
    return {getContext:()=>fake};
  }};
  try {
    const c=global.document.createElement('canvas').getContext('2d'),seed=8137;
    world.drawWorld(c,{x:245,y:556},210,43,seed,0);
    assert.equal(rasters.length,4);
    const [west,east]=rasters;
    const column=(tile,x)=>Array.from({length:tile.height},(_,y)=>Array.from(tile.data.slice((y*tile.width+x)*4,(y*tile.width+x)*4+4)));
    for(let i=0;i<3;i++)assert.deepEqual(column(west,35+i),column(east,i));
    const total=creates.length;
    world.drawWorld(c,{x:250,y:555},210,43,seed,1);
    assert.equal(creates.length,total);
  } finally { if(old===undefined)delete global.document;else global.document=old }
});

test('Detailed native terrain uses multitone pixel sprites and reuses their rendered canvas',()=>{
  const old=global.document;
  const made=[], overlays=[];
  const surface=()=>({fillStyle:'',globalAlpha:1,colors:new Set(),pixels:0,
    save(){},restore(){},translate(){},
    drawImage(im){if(im.width===172)overlays.push(im)},
    fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isFinite));this.colors.add(this.fillStyle);this.pixels++},
    createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},putImageData(){}
  });
  global.document={createElement(type){
    assert.equal(type,'canvas');
    const ctx=surface(), shape={width:0,height:0,ctx,getContext:()=>ctx};
    made.push(shape);
    return shape;
  }};
  try {
    const seed=78419, c=surface(), run=world.createRun();
    const anchors=[[1,0],[0,1],[-2,1],[1,-2],[-2,-2]].map(([x,y])=>world.objectAt(x,y,seed));
    for(const o of anchors){
      const cam={x:o.x-60,y:o.y-60};
      if(o.type==='crystal')world.drawWorld(c,cam,120,120,seed,0);
      else run.draw(c,cam,120,120,seed,0);
    }
    const sprites=made.filter(x=>x.width===172);
    assert.ok(sprites.length>=anchors.length);
    assert.ok(sprites.every(x=>x.ctx.colors.size>=5&&x.ctx.pixels>=50));
    const previous=sprites.length;
    for(const o of anchors){
      const cam={x:o.x-60,y:o.y-60};
      if(o.type==='crystal')world.drawWorld(c,cam,120,120,seed,2);
      else run.draw(c,cam,120,120,seed,2);
    }
    assert.equal(made.filter(x=>x.width===172).length,previous);
    assert.ok(overlays.length>=anchors.length*2);
  } finally { if(old===undefined)delete global.document;else global.document=old }
});