'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const world = require('../public/game/world.js');
const seed = 41;
const getSatellite = (api, s) => {
  for (let q = 0; q < 4; q++) {
    const slot = api.satelliteCell(q, s);
    if (slot) return api.objectAt(slot.gx, slot.gy, s);
  }
  throw Error('Expected at least one satellite for this test seed');
};
const makePlayer = (x, y, id = 0, hp = 40) => ({ id, x, y, hp, max: 100, r: 13 });
const steps = (state, n, players, effects) => {
  for (let i = 0; i < n; i++) state.tick(1 / 60, seed, players, effects);
};
const channels = (a, b) => a.map((n, i) => Math.abs(n - b[i]));

test('four fixed quadrants blend on both axes with full colors away from boundary', () => {
  const corner = world.CELL * 4;
  const centers = [[corner, corner], [-corner, corner], [-corner, -corner], [corner, -corner]];
  assert.equal(new Set(centers.map(([x, y]) => world.district(x, y).name)).size, 4);
  for (const [x, y] of centers) assert.deepEqual(world.backgroundColor(x, y), world.district(x, y).deep);
  for (const n of [-corner, -280, -1, 0, 1, 280, corner]) {
    assert.ok(channels(world.backgroundColor(-1, n), world.backgroundColor(1, n)).every(d => d < .15));
    assert.ok(channels(world.backgroundColor(n, -1), world.backgroundColor(n, 1)).every(d => d < .15));
  }
  for (const c of [[-1, 0], [1, 0], [0, -1], [0, 1]]) assert.notDeepEqual(world.backgroundColor(...c), world.district(...c).deep);
});
test('rock density is reduced, deterministic, and the pilots have a safe launch', () => {
  let total = 0, rock;
  for (let y = -25; y < 25; y++) for (let x = -25; x < 25; x++) {
    const o = world.objectAt(x, y, seed);
    assert.deepEqual(o, world.objectAt(x, y, seed));
    if (o?.type === 'rock') { total++; rock = o }
  }
  assert.ok(total > 500 && total < 850, 'solid geometry should occupy roughly a quarter of tiles');
  for (const x of [96, 140]) {
    assert.equal(world.solid(x, 96, 13, seed), false);
    assert.equal(world.isHazard(x, 96, 13, seed), false);
  }
  assert.equal(world.solid(rock.x, rock.y, 13, seed), true);
  const p = makePlayer(rock.x, rock.y); world.resolve(p, seed);
  assert.ok(Math.hypot(p.x - rock.x, p.y - rock.y) + 1e-8 >= p.r + rock.r);
});
test('satellites are near launch, seeded in each biome, and available farther out', () => {
  const count = [0,0,0,0], n = 512;
  for (let s=0;s<n;s++) for (let q=0;q<4;q++) {
    const slot = world.satelliteCell(q,s);
    assert.deepEqual(slot,world.satelliteCell(q,s));
    if (!slot) continue;
    count[q]++; const o=world.objectAt(slot.gx,slot.gy,s);
    assert.equal(o.type,'satellite');
    assert.equal(world.isHazard(o.x,o.y,world.REACH,s),false);
    if (q===0) { assert.ok(Math.hypot(o.x-96,o.y-96)<290); assert.equal(world.solid(o.x,o.y,13,s),false); }
  }
  assert.equal(count[0],n);
  for(const k of count.slice(1)) assert.ok(k > n*.70 && k < n*.86);
  const outer=[];
  for(let y=-20;y<20;y++)for(let x=-20;x<20;x++){
    const o=world.objectAt(x,y,seed);
    if(o?.type==='satellite'&&Math.hypot(o.x,o.y)>1400)outer.push(o);
  }
  assert.ok(outer.length>10);
  for(const o of outer){assert.equal(world.isHazard(o.x,o.y,world.REACH,seed),false);assert.equal(world.speedFactor(o.x,o.y,seed),1);}
});
test('gas slows in the interior, eases at the boundary, and is passable', () => {
  let gas;
  for(let y=-12;y<=12&&!gas;y++)for(let x=-12;x<=12;x++){const o=world.objectAt(x,y,seed);if(o?.type==='gas'){gas=o;break;}}
  assert.ok(gas);
  assert.equal(world.speedFactor(gas.x,gas.y,seed),.55);
  const edge=world.speedFactor(gas.x+gas.r*.82,gas.y,seed);
  assert.ok(edge>.55&&edge<1);
  assert.equal(world.speedFactor(gas.x+gas.r+1,gas.y,seed),1);
  assert.equal(world.solid(gas.x,gas.y,13,seed),false);
  assert.equal(world.isHazard(gas.x,gas.y,gas.r,seed),false);
  assert.equal(world.speedFactor(96,96,seed),1);
});
test('asteroid walls are continuous but finite, and resolve against the capsule sides', () => {
  let wall;
  for(let y=-12;y<=12&&!wall;y++)for(let x=-12;x<=12;x++){const o=world.objectAt(x,y,seed);if(o?.type==='wall'){wall=o;break;}}
  assert.ok(wall);
  const {x,y,dx,dy,r}=wall, length=Math.hypot(dx,dy), pilotR=13;
  for(const t of [-1,-.77,0,.4,1]) assert.equal(world.solid(x+dx*t,y+dy*t,pilotR,seed),true);
  const q=(length+r+pilotR+2)/length;
  assert.equal(world.solid(x+dx*q,y+dy*q,pilotR,seed),false,'there is room around the end of the wall');
  const pilot=makePlayer(x,y); world.resolve(pilot,seed);
  assert.ok(Math.hypot(x-pilot.x,y-pilot.y)+1e-8 >= r+pilotR);
  assert.ok(Math.abs((pilot.x-x)*dx+(pilot.y-y)*dy)<1e-7,'resolve pushes across the wall, not along it');
});
test('satellite dwell is uninterrupted, rewarded once, removed, and replicated', () => {
  const satellite = getSatellite(world, seed), state = world.createRun(), guest = world.createRun();
  assert.equal(satellite.type, 'satellite');
  const p = makePlayer(satellite.x, satellite.y), rewards = [];
  const cb = { claim: (player, item) => {
    player.hp = Math.min(player.max, player.hp + item.heal);
    rewards.push({ id: player.id, xp: item.xp });
  } };
  assert.ok(state.points({ x: satellite.x - 100, y: satellite.y - 100 }, 200, 200, seed).some(o => o.id === satellite.id));
  const clearSteps = Math.round(world.HOLD * 60);
  steps(state, clearSteps - 1, [p], cb); assert.equal(rewards.length, 0);
  guest.restore(JSON.parse(JSON.stringify(state.snapshot())));
  assert.deepEqual(guest.snapshot(), state.snapshot());
  p.x += world.REACH + 1; steps(state, 1, [p], cb); assert.deepEqual(state.snapshot().charges, []);
  p.x = satellite.x; steps(state, clearSteps - 1, [p], cb); assert.equal(rewards.length, 0);
  steps(state, 1, [p], cb); assert.deepEqual(rewards, [{ id: 0, xp: satellite.xp }]); assert.equal(p.hp, 68);
  guest.restore(JSON.parse(JSON.stringify(state.snapshot())));
  assert.ok(!guest.points({ x: satellite.x - 100, y: satellite.y - 100 }, 200, 200, seed).some(o => o.id === satellite.id));
  steps(state, clearSteps * 2, [p], cb); assert.equal(rewards.length, 1);
});
test('co-op players cannot pass progress to each other or double-claim a satellite', () => {
  const o = getSatellite(world, seed), s = world.createRun(), a = makePlayer(o.x, o.y, 0), b = makePlayer(o.x + 200, o.y, 1), paid = [];
  const cb = { claim: p => paid.push(p.id) };
  const threshold=Math.round(world.HOLD*60);
  steps(s, threshold-1, [a, b], cb); a.x += 200; b.x -= 200;
  steps(s, threshold-1, [a, b], cb); assert.deepEqual(paid, []);
  steps(s, 1, [a, b], cb); assert.deepEqual(paid, [1]);
  a.x = o.x; steps(s, 180, [a, b], cb); assert.deepEqual(paid, [1]);
});
test('sun damage is proximity-only and rises toward the core', () => {
  const o = world.objectAt(-3, -2, seed), state = world.createRun(), h = [];
  assert.equal(o.type, 'sun');
  assert.equal(world.solid(o.x, o.y, 13, seed), false);
  const p = makePlayer(o.x + o.reach + 1, o.y), cb = { hurt: (_, damage) => h.push(damage) };
  state.tick(1 / 60, seed, [p], cb); assert.deepEqual(h, []);
  p.x -= 2; state.tick(1 / 60, seed, [p], cb);
  p.x = o.x; state.tick(1 / 60, seed, [p], cb);
  assert.deepEqual(h, [3, 14]); assert.equal(world.isHazard(o.x, o.y, 10, seed), true);
});
test('wormhole has a distinct warning field and proximity damage without a collision', () => {
  const o = world.objectAt(2, 1, seed), state = world.createRun(), h = [];
  assert.equal(o.type, 'wormhole');
  assert.equal(world.solid(o.x, o.y, 13, seed), false);
  assert.equal(world.isHazard(o.x, o.y, 0, seed), true);
  assert.equal(world.isHazard(o.x + o.reach + 1, o.y, 0, seed), true, 'gravity starts outside the damage ring');
  assert.equal(world.isHazard(o.x + o.gravity + 1, o.y, 0, seed), false);
  const p = makePlayer(o.x + o.reach + 1, o.y), cb = { hurt: (_, damage) => h.push(damage) };
  steps(state, 1, [p], cb); assert.deepEqual(h, []);
  p.x -= 2; steps(state, 1, [p], cb);
  p.x = o.x; steps(state, 1, [p], cb); assert.deepEqual(h, [3, 17]);
  assert.ok(state.points({ x: o.x - 100, y: o.y - 100 }, 200, 200, seed).some(p => p.type === 'wormhole'));
});
test('suns and wormholes stay rare and never cluster', () => {
  for (const s of [0, seed, 762, 1575]) {
    const wells = [];
    for (let gy = -25; gy < 25; gy++) for (let gx = -25; gx < 25; gx++) {
      const o = world.objectAt(gx, gy, s);
      if (o?.gravity) wells.push(o);
    }
    assert.ok(wells.length >= 20 && wells.length <= 56, 'below 2.25%, down from 5%');
    assert.ok(wells.some(o => o.type === 'sun') && wells.some(o => o.type === 'wormhole'));
    for (const a of wells) for (const b of wells) if (a !== b) {
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.gravity + b.gravity, 'warning fields never overlap');
    }
  }
});
test('both fields have zero outside drift and a smooth capped pull toward their centre', () => {
  for (const o of [world.objectAt(-3, -2, seed), world.objectAt(2, 1, seed)]) {
    const outside = makePlayer(o.x + o.gravity + 1, o.y), edge = makePlayer(o.x + o.reach + 4, o.y);
    const near = makePlayer(o.x, o.y + o.r), centre = makePlayer(o.x, o.y);
    const initialEdge = edge.x, initialNear = near.y;
    for (const p of [outside, edge, near, centre]) world.applyGravity(p, 1 / 60, seed);
    assert.equal(outside.x, o.x + o.gravity + 1);
    assert.equal(centre.x, o.x); assert.equal(centre.y, o.y);
    assert.equal(edge.y, o.y); assert.equal(near.x, o.x);
    assert.ok(edge.x < initialEdge && initialNear - near.y > initialEdge - edge.x);
    assert.ok(initialNear - near.y < 215 / 60, 'walking against gravity always wins');
    const next = makePlayer(o.x + o.r, o.y); world.applyGravity(next, 0, seed);
    assert.equal(next.x, o.x + o.r);
    world.applyGravity(next, 1, seed); assert.ok(next.x >= o.x, 'cannot cross the centre');
  }
});
test('browser global renders transition tile buffers and satellite progress into the viewport', () => {
  let created = 0, images = 0, stops = 0; const labels=[], draws=[];
  const fake = () => ({
    createLinearGradient: () => ({ addColorStop: () => stops++ }), createRadialGradient: () => ({ addColorStop() {} }),
    drawImage(...args) { images++; draws.push(args) }, fillRect() {}, beginPath() {}, arc() {}, stroke() {},
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, ellipse() {}, strokeText() {}, fillText(t) { labels.push(t) }
  });
  const sandbox = { window: {}, document: { createElement: () => { created++; return { getContext: fake } } } };
  const src = fs.readFileSync(path.join(__dirname, '../public/game/world.js'), 'utf8');
  vm.runInNewContext(src, sandbox);
  const browser = sandbox.window.NeonWorld, c = fake(), cam = { x: -650, y: -430 };
  browser.drawWorld(c, cam, 1300, 900, seed);
  assert.ok(created > 0 && images === created && stops > 0);
  const before = draws.splice(0), cacheCount = created;
  browser.drawWorld(c, cam, 1300, 900, seed, 7);
  assert.equal(created, cacheCount, 'animation reuses cached obstacle sprites');
  assert.equal(draws.length, before.length);
  assert.ok(draws.some(([canvas,x,y],i) => canvas === before[i][0] && (x !== before[i][1] || y !== before[i][2])));
  assert.ok(draws.some(([canvas,x,y],i) => canvas === before[i][0] && x === before[i][1] && y === before[i][2]));
  const o = getSatellite(browser, seed), live = browser.createRun();
  live.tick(1 / 60, seed, [makePlayer(o.x, o.y)]);
  live.draw(c, { x: o.x - 80, y: o.y - 80 }, 160, 160, seed, 4); assert.ok(labels.some(label=>label.startsWith('RECLAMANDO ')));
});

test('TON 618 is one deterministic distant landmark per seed, without overlap or immediate contact damage', () => {
  for (const s of [0, seed, 762, 1575]) {
    const found = [];
    for (let gy = -25; gy <= 25; gy++) for (let gx = -25; gx <= 25; gx++) {
      const o = world.objectAt(gx, gy, s);
      if (o?.type === 'ton618') found.push(o);
    }
    assert.equal(found.length, 1);
    const [ton] = found;
    assert.ok(Math.hypot(ton.x - 96, ton.y - 96) > 1600);
    assert.ok(world.isHazard(ton.x, ton.y, 0, s));
    assert.equal(world.solid(ton.x, ton.y, 13, s), false);
    assert.equal(world.tonAt(ton.x + ton.r, ton.y, s)?.id, ton.id);
    assert.equal(world.tonAt(ton.x + ton.r + 1, ton.y, s), null);
    let hurts = 0;
    world.createRun().tick(1 / 60, s, [makePlayer(ton.x, ton.y)], { hurt: () => hurts++ });
    assert.equal(hurts, 0, 'capture has to trigger the encounter, not hidden contact damage');
  }
});
function findTON(api, s) {
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
    const o = api.objectAt(x, y, s);
    if (o?.type === 'ton618') return o;
  }
  throw new Error('Missing TON 618');
}
test('TON 618 catches pilots and enemies, smoothly fades outward, and beats ordinary wells', () => {
  const ton = findTON(world, seed), regular = world.objectAt(2, 1, seed), dt = 1 / 60;
  const embed = (o, d) => makePlayer(o.x + d, o.y);
  const far = embed(ton, ton.gravity + .001), edge = embed(ton, ton.gravity - 20);
  const pilot = embed(ton, ton.r + 5), enemy = embed(ton, ton.r + 5), normal = embed(regular, regular.r + 5);
  world.applyTONGravity(far, dt, seed);
  assert.equal(far.x, ton.x + ton.gravity + .001);
  world.applyTONGravity(edge, dt, seed);
  assert.ok(ton.x + ton.gravity - 20 - edge.x > 0 && ton.x + ton.gravity - 20 - edge.x < .1);
  world.applyGravity(pilot, dt, seed); world.applyTONGravity(enemy, dt, seed);
  assert.equal(world.tonAt(pilot.x, pilot.y, seed)?.id, ton.id);
  assert.equal(world.tonAt(enemy.x, enemy.y, seed)?.id, ton.id);
  assert.equal(enemy.x, pilot.x);
  world.applyGravity(normal, dt, seed);
  assert.ok(ton.x + ton.r + 5 - pilot.x > 5 * (regular.x + regular.r + 5 - normal.x));
  assert.ok(pilot.x >= ton.x, 'cannot be slingshot through the horizon in one tick');
});
test('gas draws moving cloud lobes instead of a ring or label, while TON has its own signature', () => {
  const ton = findTON(world, seed);
  let gas;
  for (let y = -12; y <= 12 && !gas; y++) for (let x = -12; x <= 12; x++) {
    const o = world.objectAt(x, y, seed);
    if (o?.type === 'gas') { gas = o; break; }
  }
  assert.ok(gas);
  const labels = [], fills = [], arcs = [];
  const c = { save(){}, restore(){}, fillRect(...p){fills.push(p)}, strokeText(){}, fillText(t){labels.push(t)},
    beginPath(){}, arc(...p){arcs.push(p)}, stroke(){}, createRadialGradient(){return {addColorStop(){}}} };
  const state = world.createRun();
  state.draw(c, {x:gas.x - 1,y:gas.y - 1},2,2,seed,0);
  assert.ok(fills.length >= 10);
  assert.equal(labels.some(t => /gas|ralentiz/i.test(t)), false);
  assert.equal(arcs.some(([x,y])=>x===gas.x&&y===gas.y),false);
  const first = fills.splice(0, 10);
  fills.length = 0;
  state.draw(c, {x:gas.x - 1,y:gas.y - 1},2,2,seed,8);
  assert.notDeepEqual(fills.slice(0,10),first);
  state.draw(c, {x:ton.x - 1,y:ton.y - 1},2,2,seed,0);
  assert.ok(labels.includes('TON 618'));
});

test('all iconic bodies are rare, visually large, seeded, exclusive, and practice places TON two cells east', () => {
    for (const seed of [0,1,71,4494,262415,-7,world.STELLAR_TEST_SEED]) {
        const sites=world.celestialSites(seed);
        assert.equal(sites.length,3);
        assert.deepEqual(sites.map(s=>s.type),['ton618','betelgeuse','sagittarius']);
        assert.deepEqual(sites,world.celestialSites(seed));
        const sites2=sites.map(({gx,gy})=>world.objectAt(gx,gy,seed));
        for(const [i,o] of sites2.entries()){
            assert.equal(o.type,sites[i].type); assert.ok(o.r>=110); assert.ok(o.celestial);
            assert.equal(world.celestialAt(o.x,o.y,seed),o);
            for(const other of sites2.slice(i+1)) assert.ok(Math.hypot(o.x-other.x,o.y-other.y)>=o.gravity+other.gravity);
        }
        const ton=sites2[0];
        const state=world.createRun();
        assert.equal(state.celestialSignal(ton.x,ton.y,seed)?.name,'TON 618');
        state.clearCelestial(ton);
        assert.equal(state.celestialAt(ton.x,ton.y,seed),null);
        const snapshot=JSON.parse(JSON.stringify(state.snapshot()));
        const updated=world.createRun(); updated.restore(snapshot);
        assert.equal(updated.celestialAt(ton.x,ton.y,seed),null);
        assert.equal(updated.celestialSignal(ton.x,ton.y,seed),null);
        const x=ton.x+ton.r+15, pilot={x,y:ton.y,hp:100};
        updated.applyCelestialGravity(pilot,.05,seed); assert.equal(pilot.x,x);
    }
    const s=world.STELLAR_TEST_SEED, ton=world.objectAt(2,0,s);
    assert.equal(ton.type,'ton618');
    const p={x:96,y:96,hp:100}; world.applyCelestialGravity(p,.1,s); assert.equal(p.x,96);
});

test('enlarged asteroid/planet art survives edge culling without increasing collision', () => {
  let planet;
  for(let y=-15;y<=15&&!planet;y++)for(let x=-15;x<=15;x++){const o=world.objectAt(x,y,seed);if(o?.planet){planet=o;break;}}
  assert.ok(planet);
  const {x,y,r}=planet, edge=x+Math.ceil(r*1.4);
  assert.equal(world.solid(edge,y,0,seed),false);
  const draws=[];
  const fake=()=>({fillRect(){},createLinearGradient(){return {addColorStop(){}}},
    drawImage(...args){draws.push(args)},save(){},restore(){},translate(){},rotate(){},beginPath(){},ellipse(){},stroke(){}});
  const sandbox={window:{},document:{createElement:()=>({getContext:fake})}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/game/world.js'),'utf8'),sandbox);
  sandbox.window.NeonWorld.drawWorld(fake(),{x:edge,y:y-4},8,8,seed,0);
  assert.ok(draws.some(([canvas,atX,atY])=>canvas.width!==world.CELL&&atX+canvas.width/2===x-edge&&atY+canvas.height/2===4),
    'sprite is still rendered even though the entire camera is outside its physical radius');
});

test('TON retains its exact capture radius without drawing a marker, and low graphics reduces draw work', () => {
  const s=world.STELLAR_TEST_SEED, ton=world.objectAt(2,0,s), state=world.createRun();
  const render=low=>{
    let fills=0; const radii=[];
    const c={save(){},restore(){},fillRect(){fills++},strokeText(){},fillText(){},beginPath(){},arc(x,y,r){if(x===ton.x&&y===ton.y)radii.push(r)},stroke(){},createRadialGradient(){return {addColorStop(){}}}};
    state.draw(c,{x:ton.x-1,y:ton.y-1},2,2,s,5,low);
    return {fills,radii};
  };
  const full=render(false), low=render(true);
  assert.ok(full.fills>low.fills+40);
  assert.deepEqual(full.radii,[]); assert.deepEqual(full.radii,low.radii);
  assert.equal(state.celestialAt(ton.x+ton.r-1,ton.y,s)?.id,ton.id);
  assert.equal(state.celestialAt(ton.x+ton.r+1,ton.y,s),null);
});

test('wormhole, sun, stars and satellites render without range circles, with linear satellite progress', () => {
    const s=123, state=world.createRun();
    const bodies=[world.objectAt(2,1,s),world.objectAt(-3,-2,s),
        ...world.celestialSites(s).map(o=>world.objectAt(o.gx,o.gy,s))];
    for(let cy=-4;cy<=4;cy++) for(let cx=-3;cx<=3;cx++){
        const o=world.objectAt(cx,cy,s); if(o?.type==='satellite') bodies.push(o);
    }
    assert.ok(bodies.some(o=>o?.type==='wormhole') && bodies.some(o=>o?.type==='sun') && bodies.some(o=>o?.type==='satellite'));
    for (const o of bodies.filter(Boolean)) {
        const fills=[], labels=[], arcs=[];
        const c={save(){},restore(){},fillRect(...p){fills.push([this.fillStyle,...p])},strokeText(){},fillText(t){labels.push(t)},beginPath(){},arc(...p){arcs.push(p)},ellipse(){},moveTo(){},quadraticCurveTo(){},stroke(){},createRadialGradient(){return {addColorStop(){}}}};
        if(o.type==='satellite') state.tick(.1,s,[{id:0,x:o.x,y:o.y,hp:100}]);
        state.draw(c,{x:o.x-1,y:o.y-1},2,2,s,5);
        assert.ok(fills.length>10,o.type);
        assert.ok(!arcs.some(([x,y])=>x===o.x&&y===o.y),o.type);
        if(o.type==='satellite') {
            assert.ok(labels.some(label=>label.startsWith('RECLAMANDO ')));
            assert.ok(fills.some(([color])=>color==='#94ffce'));
        }
    }
});

test('one seeded cartographer reveals only TON or Sagittarius, and the route follows the crew checkpoint', () => {
    const targets=new Set();
    for(let seed=0;seed<32;seed++){
        const site=world.cartographerSite(seed); assert.ok(site);
        assert.equal(world.objectAt(1,0,seed).type,'satellite');
        const found=[];
        for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){const o=world.objectAt(x,y,seed);if(o?.type==='cartographer')found.push(o);}
        assert.equal(found.length,1);
        assert.equal(found[0],world.objectAt(site.gx,site.gy,seed));
        targets.add(found[0].target);
    }
    assert.deepEqual([...targets].sort(),['sagittarius','ton618']);
    const seed=17, site=world.cartographerSite(seed), o=world.objectAt(site.gx,site.gy,seed);
    const p={id:0,x:o.x,y:o.y,hp:100}, ally={...p,id:1};
    const run=world.createRun(), seen=[];
    const hooks={claim:()=>assert.fail('never gives satellite rewards'),chart:(pilot,sat,target)=>seen.push([pilot.id,sat.id,target.type])};
    assert.equal(run.navigationTarget(seed),null);
    for(let i=0;i<17;i++)run.tick(.1,seed,[p,ally],hooks);
    assert.deepEqual(seen,[]);run.tick(.1,seed,[p,ally],hooks);run.tick(.1,seed,[p,ally],hooks);
    assert.deepEqual(seen,[[0,o.id,o.target]]);
    const resumed=world.createRun();resumed.restore(JSON.parse(JSON.stringify(run.snapshot())));
    const route=resumed.navigationTarget(seed);assert.equal(route.type,o.target);
    resumed.clearCelestial(route);assert.equal(resumed.navigationTarget(seed),null);
    assert.equal(resumed.points({x:o.x-100,y:o.y-100},200,200,seed).some(q=>q.id===o.id),false);
    const fallback=world.createRun();fallback.clearCelestial(route);
    const alternative=[];
    for(let i=0;i<18;i++)fallback.tick(.1,seed,[p],{chart:(_,__,target)=>alternative.push(target.type)});
    assert.equal(alternative.length,1);assert.notEqual(alternative[0],o.target);
});
