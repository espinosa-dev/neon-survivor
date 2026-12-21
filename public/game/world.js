/* Infinite pixel-art quadrants and host-authoritative space encounters. */
(() => {
  'use strict';
  const CELL = 280, FADE = 360, HOLD = 1.8, REACH = 82, HEAL = 28, TAU = Math.PI * 2;
  const sectors = [
    { name: 'ÓRBITA CERO', deep: [8, 14, 33], edge: '#263e61', light: '#7cf7e4' },
    { name: 'NEBULOSA VIOLETA', deep: [30, 11, 42], edge: '#644182', light: '#d7a4ff' },
    { name: 'ANILLOS DE ÍO', deep: [36, 16, 27], edge: '#784948', light: '#ffd481' },
    { name: 'CINTURÓN ESMERALDA', deep: [6, 32, 29], edge: '#356356', light: '#a1f4ad' }
  ];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  function hash(x, y, seed = 0) {
    let a = (Math.imul(x, 0x45d9f3b) ^ Math.imul(y, 0x119de1f3) ^ seed) | 0;
    a = Math.imul(a ^ (a >>> 16), 0x7feb352d); a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
    return (a ^ (a >>> 16)) >>> 0;
  }
  function district(x, y) { return sectors[(x < 0 ? 1 : 0) + (y < 0 ? 2 : 0)] }
  function blendWeight(n) { const t = clamp((n + FADE) / (FADE * 2), 0, 1); return t * t * (3 - 2 * t) }
  function backgroundColor(x, y) {
    const a = blendWeight(x), b = blendWeight(y);
    return sectors[0].deep.map((_, i) => {
      const bottom = sectors[1].deep[i] * (1 - a) + sectors[0].deep[i] * a;
      const top = sectors[3].deep[i] * (1 - a) + sectors[2].deep[i] * a;
      return top * (1 - b) + bottom * b;
    });
  }
  const tileCache = new Map(), rgb = c => 'rgb(' + c.map(Math.round).join(',') + ')';
  // A rescue satellite within sight of the launch, plus sparse recovery stations deeper in space.
  const AREA = 6, MAX_GAS_RANGE = 125, MAX_SOLID_RANGE = 116;
  const launch = (gx, gy) => gx === 0 && gy === 0 || gx === -1 && gy === 0 || gx === 0 && Math.abs(gy) === 1;
  const firstSat = (gx, gy) => gx === 1 && gy === 0;
  function areaCandidate(gx, gy, seed, salt, rate, size = AREA) {
    const bx = Math.floor(gx / size), by = Math.floor(gy / size), roll = hash(bx, by, seed ^ salt);
    return roll % 100 < rate && gx === bx * size + 1 + (roll >>> 9) % (size - 2) &&
      gy === by * size + 1 + (roll >>> 17) % (size - 2);
  }
  function satelliteCell(q, seed) {
    if (q === 0) return { gx: 1, gy: 0 };
    if (hash(q, 83, seed ^ 0x47c09f5b) % 100 >= 78) return null;
    const start = hash(q, 91, seed ^ 0x5d1f1082) % 6;
    for (let i=0;i<6;i++) {
      const n = (start + i) % 6, x = 1 + n % 2, y = 2 + Math.floor(n / 2);
      const gx = q & 1 ? -1 - x : x, gy = q & 2 ? -1 - y : y;
      if (!nextToWell(gx,gy,seed)) return { gx,gy };
    }
    return null;
  }
  const hazard = o => o.type === 'sun' || o.type === 'wormhole';
  const HAZARD_BLOCK = 7, MAX_GRAVITY_RANGE = 186;
  const landmarks = [{ gx: -3, gy: -2, type: 'sun' }, { gx: 2, gy: 1, type: 'wormhole' }];
  const STELLAR_TEST_SEED = 0x7fffffff; // Outside the random seed range.
  const TON_SITES = [[7,0], [5,5], [0,7], [-6,5], [-8,0], [-6,-6], [0,-8], [5,-6]];
  const stellar = Object.freeze({
    ton618: { name: 'TON 618', r: 114, gravity: 700, pull: 930, color: '#ffc278', salt: 618, sites: TON_SITES },
    betelgeuse: { name: 'Betelgeuse', r: 146, gravity: 660, pull: 625, color: '#ff7755', salt: 154, sites: [[13,1],[9,9],[-1,13],[-10,9],[-13,-1],[-9,-10],[1,-13],[9,-10]] },
    sagittarius: { name: 'Sagitario A*', r: 122, gravity: 735, pull: 785, color: '#64ecfc', salt: 271, sites: [[18,-2],[13,13],[2,18],[-13,14],[-18,2],[-14,-13],[-2,-18],[14,-13]] }
  });
  const stellarCache = new Map(), stellarTypes = Object.keys(stellar);
  function celestialSites(seed) {
    if (stellarCache.has(seed)) return stellarCache.get(seed);
    const sites = stellarTypes.map(type => {
      const spec = stellar[type], [gx, gy] = seed === STELLAR_TEST_SEED && type === 'ton618'
        ? [2,0] : spec.sites[hash(spec.salt, 40, seed) % spec.sites.length];
      return {type,gx,gy};
    });
    stellarCache.set(seed, sites);
    if (stellarCache.size > 40) stellarCache.delete(stellarCache.keys().next().value);
    return sites;
  }
  const celestialDistance = (gx, gy, sites) => {
    let best = Infinity;
    for (const site of sites) best = Math.min(best, Math.max(Math.abs(gx - site.gx), Math.abs(gy - site.gy)));
    return best;
  };
  const effectiveStellar = (seed, type) => seed === STELLAR_TEST_SEED && type === 'ton618'
    ? { ...stellar[type], gravity: 441 } : stellar[type];
  // One potential well per 7×7 block, away from the mapped landmarks.
  function hazardType(gx, gy, seed) {
    const sites = celestialSites(seed);
    for (const site of sites) if (gx === site.gx && gy === site.gy) return site.type;
    if (celestialDistance(gx, gy, sites) <= 3) return null;
    for (const site of landmarks) if (site.gx === gx && site.gy === gy) return site.type;
    const bx = Math.floor(gx / HAZARD_BLOCK), by = Math.floor(gy / HAZARD_BLOCK);
    const roll = hash(bx, by, seed ^ 0x316ca74f);
    if (roll % 10 >= 7 || gx !== bx * HAZARD_BLOCK + 1 + (roll >>> 8) % 5 ||
        gy !== by * HAZARD_BLOCK + 1 + (roll >>> 16) % 5) return null;
    if (landmarks.some(site => Math.abs(site.gx - gx) <= 2 && Math.abs(site.gy - gy) <= 2)) return null;
    return (roll >>> 29) % 2 ? 'sun' : 'wormhole';
  }
  const objectCache = new Map();
  function objectAt(gx, gy, seed) {
    const id = gx + ':' + gy, key = seed + ':' + id;
    if (objectCache.has(key)) return objectCache.get(key);
    const o = generateObject(gx, gy, seed, id);
    objectCache.set(key,o);
    if (objectCache.size > 768) objectCache.delete(objectCache.keys().next().value);
    return o;
  }
  function nextToWell(gx, gy, seed) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
      if (hazardType(gx + dx, gy + dy, seed)) return true;
    return false;
  }
  const chartCache = new Map(), routeTypes = ['ton618','sagittarius'];
  function cartographerSite(seed) {
    if (chartCache.has(seed)) return chartCache.get(seed);
    const picks = [];
    for (let gy=-6;gy<=6;gy++) for(let gx=-6;gx<=6;gx++) {
      const ring=Math.max(Math.abs(gx),Math.abs(gy));
      if(ring===5 || ring===6) picks.push({gx,gy});
    }
    const first=hash(135,612,seed)%picks.length;
    const site=Array.from({length:picks.length},(_,i)=>picks[(first+i)%picks.length]).find(({gx,gy})=>
      !nextToWell(gx,gy,seed) && celestialDistance(gx,gy,celestialSites(seed))>3 &&
      !areaCandidate(gx,gy,seed,0x71fd549a,82));
    const target=routeTypes[hash(73,413,seed)%2];
    const found=site ? {...site,target} : null;
    chartCache.set(seed,found);
    if(chartCache.size>40) chartCache.delete(chartCache.keys().next().value);
    return found;
  }
  function generateObject(gx, gy, seed, id) {
    if (launch(gx, gy)) return null;
    const nearStellar = celestialDistance(gx, gy, celestialSites(seed));
    const h = hash(gx, gy, seed ^ 0x9de8d1), pick = h % 100;
    const ax = gx < 0 ? -1 - gx : gx, ay = gy < 0 ? -1 - gy : gy;
    const slot = ay <= 4 && ax <= 2 ? satelliteCell((gx < 0 ? 1 : 0) + (gy < 0 ? 2 : 0), seed) : null;
    const isSatellite = firstSat(gx,gy) || (nearStellar > 0 && slot?.gx === gx && slot?.gy === gy) ||
      ((ax >= 5 || ay >= 5) && nearStellar > 3 && areaCandidate(gx,gy,seed,0x71fd549a,82) && !nextToWell(gx,gy,seed));
    const chart = Math.max(Math.abs(gx),Math.abs(gy)) >= 5 && Math.max(Math.abs(gx),Math.abs(gy)) <= 6 ? cartographerSite(seed) : null;
    const chartHere=!isSatellite && chart?.gx===gx && chart?.gy===gy;
    let type = isSatellite ? 'satellite' : chartHere ? 'cartographer' : hazardType(gx, gy, seed);
    if (!type && (ax > 1 || ay > 1)) {
      const wall = areaCandidate(gx,gy,seed,0x2def8f35,72,5), gas = areaCandidate(gx,gy,seed,0xb35c6a9c,88,4);
      if (nearStellar > 2 && (wall || gas) && !nextToWell(gx,gy,seed)) type = wall ? 'wall' : 'gas';
    }
    type ||= nearStellar > 2 && pick >= 5 && pick < 31 ? 'rock' : null;
    if (!type) return null;
    let x = gx * CELL + 104 + ((h >>> 9) % 72), y = gy * CELL + 104 + ((h >>> 19) % 72);
    if (type === 'satellite') {
      if (firstSat(gx,gy)) { x = CELL + 86; y = 110; }
      return { id, type, x, y, r: 18, h, xp: 7 + (h >>> 15) % 5, heal: HEAL };
    }
    if (type === 'cartographer') return {id,type,x,y,r:22,h,target:chart.target};
    if (Object.hasOwn(stellar, type)) {
      const { name, r, gravity, pull, color } = effectiveStellar(seed, type);
      return { id, type, x, y, r, gravity, pull, h, name, color, celestial: true };
    }
    if (type === 'sun') return { id, type, x, y, r: 32, reach: 116 + ((h >>> 17) % 10), gravity: 176 + (h >>> 17) % 10, pull: 108, h };
    if (type === 'wormhole') return { id, type, x, y, r: 33, reach: 98 + (h >>> 17) % 9, gravity: 160 + (h >>> 17) % 9, pull: 144, h };
    if (type === 'gas' || type === 'wall') {
      x = gx * CELL + CELL / 2; y = gy * CELL + CELL / 2;
      if (type === 'gas') return { id, type, x, y, r: 94 + (h >>> 13) % 32, h };
      const a = (h >>> 12) % 8 * Math.PI / 8, span = 75 + (h >>> 17) % 14, r = 21 + (h >>> 9) % 7;
      return { id, type, x, y, r, h, dx: Math.cos(a) * span, dy: Math.sin(a) * span };
    }
    const planet = (h >>> 8) % 8 === 0;
    return { id, type, x, y, r: planet ? 44 + (h >>> 14) % 15 : 17 + (h >>> 14) % 20, planet, h };
  }
  function visit(x1, y1, x2, y2, seed, fn) {
    for (let gy = Math.floor(y1 / CELL); gy <= Math.floor(y2 / CELL); gy++) {
      for (let gx = Math.floor(x1 / CELL); gx <= Math.floor(x2 / CELL); gx++) {
        const o = objectAt(gx, gy, seed); if (o) fn(o);
      }
    }
  }
  function near(x, y, pad, seed, fn) { visit(x - pad, y - pad, x + pad, y + pad, seed, fn) }
  const obstacle = o => o.type === 'rock' || o.type === 'wall';
  function obstaclePoint(o, x, y) {
    if (o.type === 'rock') return o;
    const t = clamp(((x - o.x) * o.dx + (y - o.y) * o.dy) / (o.dx * o.dx + o.dy * o.dy), -1, 1);
    return { x: o.x + o.dx * t, y: o.y + o.dy * t };
  }
  function solid(x, y, r, seed) {
    let blocked = false;
    near(x, y, r + MAX_SOLID_RANGE, seed, o => {
      if (blocked || !obstacle(o)) return;
      const point = obstaclePoint(o,x,y);
      blocked = (x - point.x) ** 2 + (y - point.y) ** 2 < (r + o.r) ** 2;
    });
    return blocked;
  }
  function resolve(p, seed) {
    near(p.x, p.y, p.r + MAX_SOLID_RANGE, seed, o => {
      if (!obstacle(o)) return;
      const point = obstaclePoint(o,p.x,p.y);
      let dx = p.x - point.x, dy = p.y - point.y; const r = p.r + o.r, d2 = dx * dx + dy * dy;
      if (d2 >= r * r) return;
      // A point exactly on a capsule spine must be expelled sideways, not along the wall.
      if (d2 < .0001) { dx = o.type === 'wall' ? -o.dy : 1; dy = o.type === 'wall' ? o.dx : 0; }
      const d = Math.hypot(dx,dy); p.x = point.x + dx / d * r; p.y = point.y + dy / d * r;
    });
  }
  function speedFactor(x,y,seed) {
    let speed = 1;
    near(x,y,MAX_GAS_RANGE,seed,o=>{
      if (o.type !== 'gas') return;
      const depth = 1 - Math.hypot(x - o.x, y - o.y) / o.r;
      if (depth > 0) { const t = Math.min(1, depth * 2); speed = Math.min(speed, 1 - .45 * t * t * (3 - 2 * t)); }
    });
    return speed;
  }
  const distFrom = (x, y, o) => (x - o.x) ** 2 + (y - o.y) ** 2;
  function celestialNear(x, y, seed, margin = 0, cleared, onlyType = null) {
    let best = null, bestD = Infinity;
    for (const { type, gx, gy } of celestialSites(seed)) {
      if (onlyType && type !== onlyType) continue;
      const o = objectAt(gx,gy,seed);
      if (!o?.celestial || cleared?.has(o.id)) continue;
      const d = distFrom(x, y, o);
      const reach = margin === 0 ? o.r : o.gravity + margin;
      if (d <= reach ** 2 && d < bestD) { best = o; bestD = d; }
    }
    return best;
  }
  function tonAt(x, y, seed) { return celestialNear(x, y, seed, 0, null, 'ton618') }
  function celestialAt(x, y, seed, cleared) { return celestialNear(x, y, seed, 0, cleared) }
  function celestialSignal(x, y, seed, cleared) {
    const o = celestialNear(x, y, seed, 215, cleared);
    if (!o) return null;
    const angle = Math.atan2(o.y - y,o.x - x);
    const arrow = ['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(angle / (TAU / 8)) + 8) % 8];
    return { name: o.name, arrow, color: o.color };
  }
  function applyCelestialGravity(p, dt, seed, cleared, maxVelocity = Infinity, onlyType = null) {
    if (!(dt > 0) || p.hp <= 0) return;
    const o = celestialNear(p.x, p.y, seed, Number.EPSILON, cleared, onlyType);
    if (!o) return;
    const dx = o.x - p.x, dy = o.y - p.y, d2 = dx * dx + dy * dy;
    if (d2 < 1e-8 || d2 >= o.gravity ** 2) return;
    const d = Math.sqrt(d2), depth = clamp((o.gravity - d) / (o.gravity - o.r), 0, 1);
    // Outer pull is escapable; at the horizon it wins against normal thrust.
    const step = Math.min(d, Math.max(0, Math.min(maxVelocity, o.pull * depth ** 2)) * Math.min(dt, .1)) / d;
    p.x += dx * step; p.y += dy * step;
  }
  function applyTONGravity(p, dt, seed, maxVelocity) { applyCelestialGravity(p, dt, seed, null, maxVelocity, 'ton618') }
  function isHazard(x, y, r, seed) {
    if (celestialNear(x, y, seed, r || Number.EPSILON)) return true;
    let inside = false;
    near(x, y, r + MAX_GRAVITY_RANGE, seed, o => { if (hazard(o) && (x - o.x) ** 2 + (y - o.y) ** 2 < (r + o.gravity) ** 2) inside = true });
    return inside;
  }
  function applyGravity(p, dt, seed, cleared) {
    if (!(dt > 0) || p.hp <= 0) return;
    near(p.x, p.y, MAX_GRAVITY_RANGE, seed, o => {
      if (!hazard(o)) return;
      const dx = o.x - p.x, dy = o.y - p.y, d2 = dx * dx + dy * dy;
      if (d2 < 1e-8 || d2 >= o.gravity * o.gravity) return;
      const d = Math.sqrt(d2), depth = clamp((o.gravity - d) / (o.gravity - o.r), 0, 1);
      // Radial drift grows smoothly toward the core, but never beats normal thrust.
      const step = Math.min(d, o.pull * depth * depth * Math.min(dt, .1)) / d;
      p.x += dx * step; p.y += dy * step;
    });
    applyCelestialGravity(p, dt, seed, cleared);
  }
  function rect(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h) }
  function pixelDisc(c, col, x, y, r, step = 3) {
    for (let dy = -r; dy < r; dy += step) {
      const q = Math.floor(Math.sqrt(Math.max(0, r * r - (dy + step / 2) ** 2)) / step) * step;
      if (q) rect(c, col, x - q, y + dy, q * 2, step)
    }
  }
  // Visual scale is intentionally independent of all world/entry radii.
  const TERRAIN_ART_SCALE = 1.16, ROCK_ART_MARGIN = 152;
  function rock(c, o, x, y) {
    const { h } = o, r = Math.round(o.r * TERRAIN_ART_SCALE), p = district(o.x, o.y), size = o.type === 'wall' ? 4 : 3;
    const dark = o.planet ? '#2e4562' : '#27304a';
    const face = o.planet ? '#8296b5' : '#788396';
    const shine = o.planet ? '#c1d9e3' : '#cdd5dc';
    pixelDisc(c, '#060a1488', x + 4, y + 5, r + size, size);
    for (let dy = -r; dy < r; dy += size) {
      const h1 = hash(h, dy, 71), limit = Math.floor(Math.sqrt(Math.max(0, r * r - (dy + size / 2) ** 2)) / size) * size;
      const q = o.planet ? limit : Math.max(0, limit - h1 % 3 * size);
      if (!q) continue;
      rect(c, dark, x - q, y + dy, q * 2, size);
      rect(c, p.edge, x - q, y + dy, Math.floor(q * 1.78), size);
      if (q > 5) rect(c, o.planet && (dy + r) % 17 < 6 ? '#a695a4' : face, x - q + 2, y + dy, Math.max(2, Math.floor(q * (1.35 - .28 * dy / r)) - h1 % 6), size);
      if (q > 11 && h1 % 3 === 0) rect(c, shine, x - q + 2, y + dy, 4 + h1 % 9, size);
    }
    // Sparse mineral seams and offset crater rims add texture to the baked sprite.
    for (let i=0,n=o.planet?12:o.type==='wall'?5:9;i<n;i++) {
      const k=hash(h,i,539), a=(k%6283)/1000, d=(.12+(k>>>13)%57/100)*r,
        px=x+Math.cos(a)*d, py=y+Math.sin(a)*d, cr=2+(k>>>19)%Math.max(3,Math.floor(r*.17));
      if (i%3===0) {
        pixelDisc(c,shine,px-1,py-1,cr+1,2); pixelDisc(c,dark,px+1,py+1,cr,2);
      } else {
        rect(c,i%2?shine:p.light,px,py,2+cr,2); rect(c,dark,px+2,py+2,cr+2,2);
      }
    }
    if (o.planet) {
      c.save(); c.translate(x, y); c.rotate(-.27); c.strokeStyle = p.edge; c.lineWidth = 6;
      c.beginPath(); c.ellipse(0, 0, r * 1.28, r * .38, 0, 0, Math.PI); c.stroke();
      c.strokeStyle = p.light; c.globalAlpha = .55; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, 0, r * 1.32, r * .39, 0, 0, Math.PI); c.stroke(); c.restore();
    }
  }
  function wall(c,o,x,y) {
    // Overlapping beveled rocks and continuous rubble behind, matching the collision capsule.
    for (let i=0;i<13;i++) {
      const t = i / 6 - 1;
      pixelDisc(c,'#222d43',x + o.dx * t,y + o.dy * t,o.r + 3,3);
    }
    for (let i=0;i<9;i++) {
      const k = hash(o.h,i,429), t = i / 4 - 1, r = o.r - k % 5 + (i % 3 === 0 ? 1 : 0);
      rock(c,{...o, h:k, r},x + o.dx * t,y + o.dy * t);
    }
  }
  function drawGas(c, o, t) {
    const {x, y, r} = o, flicker = t * .24 + o.h % 13;
    // Detached translucent lobes instead of a radar circle; curves are cropped by fade, not lines.
    const plumes = [[0,0,.68],[-.44,-.15,.42],[.48,.06,.36],[-.32,.43,.38],[.20,-.44,.37],
      [.32,.32,.38],[-.54,.20,.27],[.51,-.24,.31],[-.26,-.47,.37],[.02,.52,.33]];
    for (let i = 0; i < plumes.length; i++) {
      const [u,v,w] = plumes[i], theta = flicker + i * 2.4, n = i === 0 ? 2 : 7;
      const px = x + u * r + Math.cos(theta) * n, py = y + v * r + Math.sin(theta * 1.21) * n;
      const radius = r * w, puff = c.createRadialGradient(px, py, radius * .14, px, py, radius);
      puff.addColorStop(0, i % 3 === 0 ? '#4bf5b050' : '#52c69d63');
      puff.addColorStop(.52, i % 2 ? '#6be1b52e' : '#498caa39');
      puff.addColorStop(1, '#3ba99700');
      rect(c, puff, px - radius, py - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 36; i++) {
      const k = hash(o.h, i, 801), a = k % 6283 / 1000 + t * .018;
      const d = ((k >>> 13) % 70 + 12) * r / 100, wiggle = Math.sin(i * 2.399963 + flicker) * 7;
      const px = x + Math.cos(a) * d + wiggle, py = y + Math.sin(a) * d * .88 + Math.sin(flicker + i) * 6;
      rect(c, i % 5 ? '#a7eec047' : '#b4ffcc75', px, py, i % 5 === 0 ? 3 : 2, i % 4 === 0 ? 2 : 1);
    }
  }
  function drawBackground(c, x0, y0) {
    const plainX = x0 >= FADE || x0 + CELL <= -FADE;
    const plainY = y0 >= FADE || y0 + CELL <= -FADE;
    if (plainX && plainY) { rect(c, rgb(backgroundColor(x0, y0)), 0, 0, CELL, CELL); return }
    const step = plainY ? CELL : 7;
    const samples = plainX ? [0, CELL] : Array.from({ length: 11 }, (_, i) => i * CELL / 10);
    for (let y = 0; y < CELL; y += step) {
      if (plainX) rect(c, rgb(backgroundColor(x0, y0 + y + step / 2)), 0, y, CELL, Math.min(step, CELL - y));
      else {
        const g = c.createLinearGradient(0, y, CELL, y);
        for (const x of samples) g.addColorStop(x / CELL, rgb(backgroundColor(x0 + x, y0 + y + step / 2)));
        rect(c, g, 0, y, CELL, Math.min(step, CELL - y));
      }
    }
  }
  function tile(c, gx, gy, seed) {
    const x0 = gx * CELL, y0 = gy * CELL;
    drawBackground(c, x0, y0);
    for (let i = 0; i < 48; i++) {
      const h = hash(gx * 53 + i, gy, seed ^ 231), x = 4 + h % (CELL - 8), y = 4 + (h >>> 13) % (CELL - 8);
      const p = district(x0 + x, y0 + y);
      rect(c, i % 7 ? '#9bb3d44a' : p.edge, x, y, 1 + (i % 9 === 0), 1 + (i % 11 === 0));
      if (i % 17 === 0) {
        rect(c, p.edge, x - 3, y, 7, 1); rect(c, p.edge, x, y - 3, 1, 7);
        rect(c, i % 2 ? '#f5fbff' : p.light, x, y, 2, 2);
      }
    }
  }
  const rockSprites = new Map();
  function drawFloatingRocks(c, px, py, w, h, seed, t) {
    visit(px - ROCK_ART_MARGIN, py - ROCK_ART_MARGIN, px + w + ROCK_ART_MARGIN, py + h + ROCK_ART_MARGIN, seed, o => {
      if (!obstacle(o)) return;
      const artR = o.r * TERRAIN_ART_SCALE;
      const halfX = Math.ceil(o.type === 'wall' ? Math.abs(o.dx) + artR + 12 : artR * (o.planet ? 1.35 : 1) + 12);
      const halfY = Math.ceil(o.type === 'wall' ? Math.abs(o.dy) + artR + 12 : artR + 12);
      if (o.x + halfX + 2 < px || o.x - halfX - 2 > px + w || o.y + halfY + 2 < py || o.y - halfY - 2 > py + h) return;
      const key = seed + ':' + o.id, phase = o.h % 365 * Math.PI / 180;
      let sprite = rockSprites.get(key);
      if (sprite) rockSprites.delete(key);
      else {
        sprite = document.createElement('canvas');
        sprite.width = halfX * 2; sprite.height = halfY * 2;
        (o.type === 'wall' ? wall : rock)(sprite.getContext('2d'), o, halfX, halfY);
      }
      rockSprites.set(key, sprite);
      if (rockSprites.size > 96) rockSprites.delete(rockSprites.keys().next().value);
      // A tiny drift sets the silhouette in motion without altering its stable collision boundary.
      const rise = t ? Math.round((o.type === 'rock' ? 2 : 1) * Math.sin(t * .93 + phase)) : 0;
      const sway = t && o.type === 'rock' ? Math.round(Math.cos(t * .62 + phase)) : 0;
      c.drawImage(sprite, o.x - px - halfX + sway, o.y - py - halfY + rise);
    });
  }
  function drawWorld(c, cam, w, h, seed, t = 0, options = null) {
    if (options?.galaxy === 'andromeda') return forGalaxy('andromeda').drawWorld(c, cam, w, h, seed, t);
    const px = Math.round(cam.x), py = Math.round(cam.y);
    for (let y = Math.floor(py / CELL); y <= Math.floor((py + h) / CELL); y++) {
      for (let x = Math.floor(px / CELL); x <= Math.floor((px + w) / CELL); x++) {
        const key = seed + ':' + x + ':' + y;
        let t = tileCache.get(key);
        if (t) tileCache.delete(key);
        else { t = document.createElement('canvas'); t.width = t.height = CELL; tile(t.getContext('2d'), x, y, seed) }
        tileCache.set(key, t); if (tileCache.size > 96) tileCache.delete(tileCache.keys().next().value);
        c.drawImage(t, x * CELL - px, y * CELL - py);
      }
    }
    drawFloatingRocks(c, px, py, w, h, seed, t);
  }
  function drawStarSkin(c,x,y,r,h,hot,low){
    const colours=hot?['#aa2c34','#e14c39','#ff8a45','#ffd46d','#fff3b1']:['#7c293e','#cd464e','#ff8050','#ffb76a','#ffeaaa'];
    const step=r>75?5:3;
    pixelDisc(c,colours[0],x,y,r+3,step);
    for(let i=0;i<4;i++){
      const q=1-i*.17; pixelDisc(c,colours[i+1],x-r*i*.073,y-r*i*.074,r*q,step);
    }
    for(let i=0,n=low?13:r>75?37:22;i<n;i++){
      const k=hash(h,i,203), a=(k%6283)/1000,d=(.16+(k>>>15)%62/100)*r;
      const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,span=Math.max(2,Math.round(r*.05)+(k>>>19)%5);
      rect(c,i%3?colours[1]+'88':colours[4]+'c4',px,py,span*2,span);
      if(i%4===0) rect(c,colours[3]+'b0',px+span,py-span,span*2,span);
    }
  }
  function drawSun(c, o, t, low) {
    const { x, y, reach } = o, r = o.r * TERRAIN_ART_SCALE, wobble = Math.sin(t * 2 + o.h % 11);
    const aura = c.createRadialGradient(x, y, r * .42, x, y, reach);
    aura.addColorStop(0, '#ff751660'); aura.addColorStop(.7, '#ec4d2030'); aura.addColorStop(1, '#eb3b1a00');
    rect(c, aura, x - reach, y - reach, reach * 2, reach * 2);
    for(let i=0,n=low?11:21;i<n;i++){
      const a=i*TAU/n+t*.08,d=r+3+i%3*3+wobble*3, px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
      rect(c,i%2?'#e6534a':'#ffa844',px-2,py-2,5+i%3,4);
      if(!low&&i%3===0) rect(c,'#ffe19b',px,py,3,2);
    }
    drawStarSkin(c,x,y,r,o.h,true,low);
  }
function drawWormhole(c, o, t, low) {
    const {x,y,h}=o, r=o.r*TERRAIN_ART_SCALE, spin=t*.63+(h%37)*.17;
    const aura=c.createRadialGradient(x,y,3,x,y,r*2.7);
    aura.addColorStop(0,'#5063f470'); aura.addColorStop(.55,'#4823943b'); aura.addColorStop(1,'#48239400');
    rect(c,aura,x-r*3,y-r*3,r*6,r*6);
    // Cold focal well. The warped arms around it are material, not interaction markers.
    pixelDisc(c,'#22234d',x,y,r*.79,3); pixelDisc(c,'#11152f',x+2,y,r*.64,2);
    pixelDisc(c,'#090d21',x-1,y+1,r*.48,2);
    const colors=['#47337c','#684da3','#4c7ee9','#62caff','#b1eeff','#ffdbff'];
    for(let arm=0;arm<4;arm++){
      for(let i=0;i<48;i+=low?2:1){
        const q=i/47, a=spin+arm*TAU/4+q*4.05;
        const d=r*(1.71-1.42*q)*(.95+.09*Math.sin(a*2+arm));
        const u=Math.cos(a)*d,v=Math.sin(a)*d*.68;
        const px=x+u*.88-v*.48,py=y+u*.48+v*.88;
        const size=Math.round(3+6*Math.sin(q*Math.PI));
        const flash=(i+Math.floor(t*13)+arm*7)%21;
        if(!low && i%4===0) rect(c,'#7856d854',px-7,py+3,size+9,3);
        rect(c,colors[(arm+i+Math.floor(q*4))%3],px-size*.65,py-size*.53,size+3,size);
        rect(c,colors[flash<4?5:3+((arm+i)%2)],px-size*.48,py-2,size, i%3?2:3);
        if(!low && i%5===0) rect(c,colors[5],px+1,py-3,2,2);
      }
    }
    // Asymmetric in-falling streams and scattered debris, never a closed outline.
    for(let i=0;i<(low?12:30);i++){
      const q=(t*(.13+i%4*.015)+i*.618034)%1, a=i*2.399963+spin*.6+q*2.3;
      const d=(2.65-q*2.07)*r, px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.82;
      rect(c,i%5?'#5986d889':'#c6f4ff',px,py,i%6?2:3,i%7?2:3);
      if(!low && i%3===0) rect(c,'#8e6bf480',px-Math.sin(a)*8,py+Math.cos(a)*7,3,1);
    }
    pixelDisc(c,'#579cf1',x-1,y,r*.27,2);
    pixelDisc(c,'#101632',x+1,y+1,r*.24,2);
    pixelDisc(c,'#070a19',x+1,y+1,r*.16,2);
    rect(c,'#ccf9ff',x-8,y+1,2,3);
    rect(c,'#a5eaff',x+2,y+8,4,2);
    rect(c,'#e1afff',x+8,y-5,2,2);
  }
  function drawSatellite(c, o, t, charge) {
    const {x,y,h}=o, by=y+Math.round(Math.sin(t*2.55+h%7)*4);
    const part=(col,px,py,w,h)=>rect(c,col,x+px,by+py,w,h);
    // Staggered segmented wings, gold foil service bus, and a stepped relay dish.
    part('#070e21',-50,-12,100,24);
    part('#233756',-46,-9,92,18);
    part('#c8a378',-17,-2,34,4);
    for(const side of [-1,1]){
      const lead=side<0?-50:18, offset=side<0?-3:3;
      part('#111e39',lead-2,-12+offset,36,23);
      part('#678dc0',lead,-12+offset,32,20);
      part('#1c3677',lead+2,-10+offset,28,16);
      for(let col=0;col<5;col++)for(let row=0;row<3;row++){
        const px=lead+2+col*5, py=-10+offset+row*5, f=(row+col+Number(side>0))%4;
        part(f<2?'#407bd4':'#2862b2',px,py,4,4);
        part(f===0?'#abebff':'#6dafea',px,py,3,1);
      }
      part('#c1eeff',lead+2,-12+offset,side>0?24:16,1);
      part('#394a71',lead+1,7+offset,30,2);
      part('#f9c782',side<0?-19:16,-4,4,8);
      part('#7a8a9e',side<0?-52:49,-2+offset,3,5);
    }
    part('#080f1e',-13,-15,26,32);
    part('#304156',-12,-12,24,27);
    part('#dbe9ef',-9,-14,18,8);
    part('#7793aa',-10,-6,20,16);
    part('#be8051',-8,-4,16,13);
    part('#f2cb78',-8,-4,15,3); part('#d7a259',-7,1,6,6);
    part('#26374c',1,0,7,8); part('#ffe1a0',-8,5,7,2);
    part('#eafaff',-7,10,14,4); part('#5b6d84',-4,14,8,3);
    part('#9cbbd0',-1,-21,3,10);
    pixelDisc(c,'#132641',x+7,by-24,11,2);
    pixelDisc(c,'#779bb9',x+7,by-25,10,2);
    pixelDisc(c,'#d7effc',x+6,by-26,8,2);
    pixelDisc(c,'#537996',x+8,by-26,5,2);
    part('#effcff',7,-28,3,3); part('#8ee9ff',9,-29,3,2);
    part('#2b6080',-12,-20,3,9); part('#9cddf4',-13,-21,4,2);
    part(Math.sin(t*5+h)>.07?'#b8ffe1':'#397c78',4,2,3,3);
    part('#ffb271',-7,-11,2,2); part('#9bebfd',6,11,2,2);
    // Compact progress display on the object, independent of the invisible pickup radius.
    if(charge>0){
      const p=clamp(charge,0,1);
      part('#081323',-27,24,54,9);part('#345a65',-25,26,50,5);
      part('#94ffce',-25,26,Math.round(50*p),5);
    }
    const msg=charge>0?'RECLAMANDO '+Math.floor(clamp(charge,0,1)*100)+'%':'SATÉLITE · XP + VIDA';
    c.font='bold 13px monospace'; c.textAlign='center'; c.lineWidth=3; c.strokeStyle='#091927';
    c.strokeText(msg,Math.round(x),Math.round(by-45));
    c.fillStyle='#b8ffdf'; c.fillText(msg,Math.round(x),Math.round(by-45));
  }

  function drawCartographer(c,o,t,charge) {
    const {x,y,h}=o, by=y+Math.round(Math.sin(t*2.35+h%6)*3);
    const part=(col,px,py,w,h)=>rect(c,col,x+px,by+py,w,h);
    // Gold segmented reflector above a vertical, charcoal navigation chassis.
    part('#070e21',-13,-15,26,38); part('#070e21',-9,-22,18,53);
    part('#45345a',-12,-12,24,31); part('#7b4d65',-10,-9,20,25);
    part('#261c38',-8,-10,16,24); part('#2c2844',-6,-6,12,17);
    part('#f29a58',-10,-9,3,17); part('#b95754',7,-7,3,20);
    part('#f4ba75',-4,-20,8,7); part('#814660',-3,14,6,9);
    part('#ffe6a3',-3,-17,6,4); part('#d99b60',-5,21,10,3);part('#804764',-3,24,6,6);
    for(const side of [-1,1]){
      const lead=side<0?-28:12;
      part('#0a1125',lead-2,-10,18,23);
      part('#5f426e',lead,-9,14,20);part('#a66a69',lead,-8,14,5);
      part('#e7a869',lead+2,-7,10,3);part('#181c36',lead+2,-2,10,10);
      for(let i=0;i<3;i++)part(i===1?'#e79269':'#795385',lead+3,-1+i*3,8,2);
      part('#f6cb83',lead+2,8,10,2);
    }
    part('#0b1227',-19,-29,38,10);part('#a8685d',-17,-30,34,8);
    part('#ffd28f',-13,-32,26,5);part('#ffe6b4',-8,-34,16,3);
    part('#925567',-11,-23,22,4);part('#f8b86c',-2,-38,4,10);
    part('#d4fff7',-1,-40,2,4);part('#82f2d9',-3,-4,6,6);
    part('#d0ffee',-1,-3,2,2);
    for(let i=0;i<5;i++){
      const p=((t*.75+i*.21)%1), xx=Math.round(Math.sin(t*3)*p*21), yy=-43-Math.round(p*19);
      part(i%2?'#58b1aa8f':'#a0ffdfbd',xx,yy,2+(i%2),2);
    }
    const progress=clamp(charge,0,1);
    if(progress>0){
      part('#081323',-27,36,54,9);part('#553f58',-25,38,50,5);
      part('#ffd082',-25,38,Math.round(progress*50),5);
    }
    const label=progress>0?'TRIANGULANDO '+Math.floor(progress*100)+'%':'SATÉLITE CARTÓGRAFO';
    c.font='bold 13px monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#131325';
    c.strokeText(label,Math.round(x),Math.round(by-67));c.fillStyle='#ffdc9b';
    c.fillText(label,Math.round(x),Math.round(by-67));
  }
  function drawTON(c, o, t, low) {
    const { x, y, r: entry } = o, r = entry * TERRAIN_ART_SCALE, spin = t * .55 + o.h % 11;
    const glow = c.createRadialGradient(x, y, r, x, y, r * 2.85);
    glow.addColorStop(0, '#ffb05864'); glow.addColorStop(.36, '#ff562235');
    glow.addColorStop(.74, '#b6337c16'); glow.addColorStop(1, '#6131ba00');
    rect(c, glow, x - r * 3, y - r * 3, r * 6, r * 6);
    // High orbital streamlines mark the actual pull without another radar ring.
    const tilt = -.31, tx = Math.cos(tilt), ty = Math.sin(tilt);
    for (let i = 0; i < 36; i += low ? 2 : 1) {
      const phase = ((t * (.10 + i % 3 * .013) + i * .618034) % 1 + 1) % 1;
      const a = i * 2.399963 + spin * (1 + phase * .6), d = r + (o.gravity - r) * (1 - phase);
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, trail = 4 + phase * 10;
      rect(c, i % 4 ? '#ff8b614e' : '#ffd28388', px, py, i % 5 ? 2 : 3, 2);
      if (i % 3 === 0) rect(c, '#e7496940', px + Math.cos(a) * trail, py + Math.sin(a) * trail, 2, 1);
    }
    // Rear accretion arcs, opaque event horizon, then foreground arcs.
    const ellipseBand = (rx, ry, from, to, phase, colors) => {
      for (let i = 0; i < 52; i += low ? 2 : 1) {
        const a = from + (to - from) * i / 51, wobble = 1 + .035 * Math.sin(a * 5 + phase);
        const u = Math.cos(a) * rx * wobble, v = Math.sin(a) * ry;
        const k = ((Math.floor(a * 21 - phase * 7) % colors.length) + colors.length) % colors.length;
        rect(c, colors[k], x + u * tx - v * ty - 3, y + u * ty + v * tx - 2, i % 4 ? 7 : 9, 4);
      }
    };
    ellipseBand(r * 2.28, r * .60, Math.PI, TAU, spin, ['#ab315977','#c6454ba0','#f26d56a0','#ffc870cc']);
    ellipseBand(r * 1.72, r * .35, Math.PI, TAU, spin, ['#f87643','#ffb663','#ffedb9','#d44850']);
    pixelDisc(c, '#ff79468d', x, y, r + 5, 4);
    pixelDisc(c, '#ffc477', x, y, r + 2, 3);
    pixelDisc(c, '#1b1024', x, y, r - 1, 3);
    pixelDisc(c, '#0f0a19', x, y, entry + 5, 3);
    pixelDisc(c, '#030208', x, y, entry - 1, 3);
    ellipseBand(r * 2.25, r * .61, 0, Math.PI, spin + .4, ['#ac3565a0','#d9564cca','#fa933ee0','#fdbe74eb']);
    ellipseBand(r * 1.79, r * .39, 0, Math.PI, spin, ['#d65249','#ff894f','#ffc278','#ffe7ac']);
    drawCelestialLabel(c, o);
  }
  function drawCelestialLabel(c, o, cleared) {
    const {x,y,name,color}=o, r=o.r*TERRAIN_ART_SCALE;
    c.font='bold 17px monospace'; c.textAlign='center'; c.lineWidth=5; c.strokeStyle='#090512';
    const label=name.toUpperCase()+(cleared?' · ESTABLE':'');
    c.strokeText(label,Math.round(x),Math.round(y-r-23));
    c.fillStyle=color; c.fillText(label,Math.round(x),Math.round(y-r-23));
  }
  function drawStellar(c, o, t, low) {
    const { x, y, h, color }=o, r=o.r*TERRAIN_ART_SCALE, hot=o.type==='betelgeuse';
    const glow=c.createRadialGradient(x,y,r*.2,x,y,r*3.4);
    glow.addColorStop(0,hot?'#ff8b426b':'#50ddff67');
    glow.addColorStop(.4,hot?'#eb472f44':'#3e5be54d');
    glow.addColorStop(1,'#13091a00');
    rect(c,glow,x-r*3.4,y-r*3.4,r*6.8,r*6.8);
    if(hot) {
      // A giant red body, bright convection cells and a flame corona.
      for(let i=0;i<38;i+=low?2:1) {
        const a=i*TAU/38, swell=1+.28*Math.sin(i*1.59+t*1.6)+.09*Math.sin(t*5-i*2.7);
        c.strokeStyle=i%3?'#ff5e3d99':'#ffd072b8'; c.lineWidth=4+i%4;
        c.beginPath(); c.moveTo(x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.85);
        c.quadraticCurveTo(x+Math.cos(a+.13)*r*(.8+swell*.34),y+Math.sin(a+.13)*r*(.8+swell*.34),x+Math.cos(a+.28)*r,y+Math.sin(a+.28)*r); c.stroke();
      }
      drawStarSkin(c,x,y,r,h,false,low);
    } else {
      // A polar jet and blue lensing identify it before the tiny black core appears.
      for(let i=0;i<72;i+=low?2:1) {
        const k=(i*.1234+t*.53)%1, d=r*(.72+3.3*k), spread=r*(.04+k*.16);
        const j=(i%2?1:-1)*d;
        rect(c,i%4?'#6c9dff68':'#aaf4ff',x+j*.48+Math.sin(i*2.4)*spread,y+j*.87,3+i%3,6+i%4);
      }
      for(let n=0;n<4;n++) {
        c.beginPath(); c.ellipse(x,y,r*(1.13+n*.28),r*(.61+n*.22),.48,t*.56+n*.9,t*.56+n*.9+4.8);
        c.strokeStyle=n%2?'#61daf39c':'#8181fbcc'; c.lineWidth=4-n*.6; c.stroke();
      }
      pixelDisc(c,'#3f64a3',x,y,r+7,4); pixelDisc(c,color,x,y,r+2,4);
      pixelDisc(c,'#232b50',x,y,r-3,4); pixelDisc(c,'#120b32',x,y,o.r+4,4);
      pixelDisc(c,'#020611',x,y,o.r-2,4);
    }
    for(let i=0;i<22;i+=low?2:1) {
      const phase=(i*.618+t*.23)%1, d=r+(o.gravity-r)*(1-phase), a=i*2.4+t*.32+phase;
      rect(c,hot?'#ff83566a':'#83ebff77',x+Math.cos(a)*d,y+Math.sin(a)*d,2+i%2,2);
    }
    drawCelestialLabel(c,o);
  }
  function createRun(options = null) {
    if (options?.galaxy === 'andromeda') return forGalaxy('andromeda').createRun();
    // Depletions live for the whole run, even after their map tiles are evicted.
    const claimed = new Set(), cleared = new Set(); let charges = new Map(), chartRoute = null;
    function navigationTarget(seed, type = chartRoute) {
      if (!routeTypes.includes(type)) return null;
      const site=celestialSites(seed).find(s=>s.type===type);
      const obj=site && objectAt(site.gx,site.gy,seed);
      return obj?.celestial && !cleared.has(obj.id) ? obj : null;
    }
    function tick(dt, seed, players, { claim = () => {}, chart = () => {}, hurt = () => {} } = {}) {
      const next = new Map(), n = clamp(dt, 0, .1);
      const candidates = new Map();
      for (const p of players) {
        if (p.hp <= 0) continue;
        let damage = 0;
        near(p.x, p.y, 128, seed, o => {
          const d2 = dist2(p, o);
          if (hazard(o) && d2 < o.reach ** 2) {
            const ratio = clamp((o.reach - Math.sqrt(d2)) / (o.reach - o.r), 0, 1);
            damage = Math.max(damage, 3 + Math.round(ratio * (o.type === 'sun' ? 11 : 14)));
          } else if ((o.type === 'satellite' || o.type === 'cartographer') && !claimed.has(o.id) && d2 <= REACH ** 2) {
            if (!candidates.has(o.id)) candidates.set(o.id, { o, players: [] });
            candidates.get(o.id).players.push(p);
          }
        });
        if (damage) hurt(p, damage);
      }
      for (const [id, { o, players: nearby }] of candidates) {
        const entries = new Map();
        for (const p of nearby) {
          if (p.hp <= 0) continue;
          const time = (charges.get(id)?.get(p.id) || 0) + n;
          if (time + 1e-8 >= HOLD) {
            claimed.add(id);
            if(o.type==='cartographer'){
              const target=navigationTarget(seed,o.target)||navigationTarget(seed,routeTypes.find(type=>type!==o.target));
              chartRoute=target?.type||null;
              chart(p,o,target);
            } else claim(p, o);
            break;
          }
          entries.set(p.id, time);
        }
        if (!claimed.has(id) && entries.size) next.set(id, entries);
      }
      charges = next;
    }
    function points(cam, w, h, seed) {
      const items = [];
      visit(cam.x - MAX_GRAVITY_RANGE, cam.y - MAX_GRAVITY_RANGE, cam.x + w + MAX_GRAVITY_RANGE, cam.y + h + MAX_GRAVITY_RANGE, seed, o => {
        if (!obstacle(o) && !o.celestial && !claimed.has(o.id)) items.push(o)
      });
      for (const {gx,gy} of celestialSites(seed)) {
        const o=objectAt(gx,gy,seed);
        if (!o?.celestial) continue;
        const pad=o.gravity;
        if (o.x >= cam.x-pad && o.x <= cam.x+w+pad && o.y >= cam.y-pad && o.y <= cam.y+h+pad) items.push(o);
      }
      return items;
    }
    function draw(c, cam, w, h, seed, t, low = false) {
      c.save();
      for (const o of points(cam, w, h, seed)) {
        const reach = o.gravity || Math.max(REACH + 28, o.r);
        if (o.x + reach < cam.x || o.x - reach > cam.x + w || o.y + reach < cam.y || o.y - reach > cam.y + h) continue;
        if (o.type === 'sun') drawSun(c, o, t, low);
        else if (o.type === 'wormhole') drawWormhole(c, o, t, low);
        else if (o.celestial) {
          if (cleared.has(o.id)) {
            c.save(); c.globalAlpha=.42; pixelDisc(c, '#18142c', o.x, o.y, o.r, 6);
            drawCelestialLabel(c, o, true); c.restore();
          } else if (o.type === 'ton618') drawTON(c, o, t, low);
          else drawStellar(c, o, t, low);
        }
        else if (o.type === 'gas') drawGas(c,o,t);
        else {
          const progress=Math.max(0,...(charges.get(o.id)?.values()||[]))/HOLD;
          if(o.type==='cartographer') drawCartographer(c,o,t,progress);
          else drawSatellite(c,o,t,progress);
        }
      }
      c.restore();
    }
    function snapshot() {
      return { claimed: [...claimed], cleared: [...cleared], ...(chartRoute ? { chartRoute } : {}), charges: [...charges].map(([id, entries]) => [id, [...entries]]) };
    }
    function restore(serial) {
      const validId = id => typeof id === 'string' && /^-?\d+:-?\d+$/.test(id);
      claimed.clear(); charges.clear(); cleared.clear(); chartRoute=null;
      if (!serial || !Array.isArray(serial.claimed) || !Array.isArray(serial.charges)) return;
      if(routeTypes.includes(serial.chartRoute)) chartRoute=serial.chartRoute;
      for (const id of Array.isArray(serial.cleared) ? serial.cleared.slice(0,3) : []) if (validId(id)) cleared.add(id);
      for (const id of serial.claimed) if (validId(id)) claimed.add(id);
      for (const entry of serial.charges) {
        if (!Array.isArray(entry) || !validId(entry[0]) || !Array.isArray(entry[1]) || claimed.has(entry[0])) continue;
        const pairs = entry[1].filter(p => Array.isArray(p) && Number.isSafeInteger(p[0]) && Number.isFinite(p[1]) && p[1] > 0 && p[1] < HOLD);
        if (pairs.length) charges.set(entry[0], new Map(pairs));
      }
    }
    return { tick, draw, points, snapshot, restore, navigationTarget,
      clearCelestial(o) { if (o?.celestial && typeof o.id === 'string') cleared.add(o.id); },
      celestialAt(x,y,seed) { return celestialAt(x,y,seed,cleared); },
      celestialSignal(x,y,seed) { return celestialSignal(x,y,seed,cleared); },
      applyGravity(p,dt,seed) { applyGravity(p,dt,seed,cleared); },
      applyCelestialGravity(p,dt,seed) { applyCelestialGravity(p,dt,seed,cleared); }
    };
  }
  const SKY_RADIUS = 870;
  const skyPillars = Object.freeze([
    Object.freeze({ x: -253, y: -53, r: 54 }), Object.freeze({ x: 228, y: 121, r: 63 })
  ]);
  function skySolid(x, y, r = 0) {
    return Math.hypot(x, y) + r > SKY_RADIUS || skyPillars.some(p => (x - p.x) ** 2 + (y - p.y) ** 2 < (p.r + r) ** 2);
  }
  function resolveSky(p) {
    for (const o of skyPillars) {
      const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy), r = p.r + o.r;
      if (d >= r) continue;
      p.x = o.x + (d ? dx * r / d : r); p.y = o.y + (d ? dy * r / d : 0);
    }
    const d = Math.hypot(p.x, p.y), edge = SKY_RADIUS - p.r;
    if (d > edge) { p.x *= edge / d; p.y *= edge / d; }
  }
  function drawSky(c, cam, w, h, t, low) {
    const x = -Math.round(cam.x), y = -Math.round(cam.y);
    const beyond = c.createLinearGradient(0, 0, 0, h);
    beyond.addColorStop(0, '#274775'); beyond.addColorStop(1, '#5e8eb2');
    rect(c, beyond, 0, 0, w, h);
    c.save(); c.beginPath(); c.arc(x, y, SKY_RADIUS, 0, TAU); c.clip();
    const air = c.createLinearGradient(0, y - SKY_RADIUS, 0, y + SKY_RADIUS);
    air.addColorStop(0, '#477eb9'); air.addColorStop(.36, '#90c8ed'); air.addColorStop(.51, '#d7f0ff');
    air.addColorStop(.53, '#b8e4f9'); air.addColorStop(1, '#71aace');
    rect(c, air, 0, 0, w, h);
    // Stepped cloud banks above a reflective horizon; no outside-world scenery.
    for (let i = 0, n = low ? 36 : 74; i < n; i++) {
      const k = hash(i, 2303, 73), drift = Math.floor(t * (6 + i % 4) + (k >>> 2)) % 1880;
      const px = x + drift - 940, py = y - 45 - ((k >>> 12) % 720), span = 36 + k % 156;
      if (px + span < 0 || px - 30 > w || py + 22 < 0 || py - 22 > h) continue;
      rect(c, '#eaffff46', px - 18, py - 5, span, 10); rect(c, '#f4fcff6e', px, py - 10, span - 13, 14);
      rect(c, '#d9f5ff42', px + 13, py + 4, span - 22, 7);
    }
    rect(c, '#f1fcff9c', 0, y + 22, w, 2);
    for (let i = 0, n = low ? 68 : 146; i < n; i++) {
      const k = hash(i, 107, 40), px = x + k % 1750 - 875, py = y + 30 + ((k >>> 13) % 825);
      if (px < -110 || px > w || py < -6 || py > h) continue;
      const width = 8 + (k >>> 6) % 92;
      rect(c, i % 7 ? '#ebfaff43' : '#f5ffffb0', px + Math.round(4 * Math.sin(t * .7 + i)), py, width, i % 7 ? 1 : 2);
    }
    c.restore();
    c.strokeStyle = '#294f7d'; c.lineWidth = 9; c.beginPath(); c.arc(x, y, SKY_RADIUS - 1, 0, TAU); c.stroke();
    c.strokeStyle = '#dcf8ff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, SKY_RADIUS - 4, 0, TAU); c.stroke();
    for (const p of skyPillars) {
      const px = x + p.x, py = y + p.y, r = p.r;
      if (px + r < 0 || px - r > w || py + r < 0 || py - r - 28 > h) continue;
      pixelDisc(c, '#477da888', px + 3, py + 8, r + 1, 4);
      pixelDisc(c, '#294f7d', px, py, r, 4); pixelDisc(c, '#689fc8', px, py - 3, r - 6, 4);
      for (let step = 0; step < 5; step++) {
        const half = Math.floor(r * (.64 - .095 * step)), top = py - step * 9;
        rect(c, '#507eaa', px - half, top, half * 2, 14);
        rect(c, '#b4def4', px - half, top, half * 2, 6);
        rect(c, '#e8faff', px - half + 5, top - 2, half, 3);
        rect(c, '#79b5d8', px + half - 8, top + 5, 6, 5);
      }
      rect(c, '#eefbff', px - 3, py - 47, 6, 10);
    }
  }
  let andromedaFacade;
  function forGalaxy(id) {
    if (id !== 'andromeda') return api;
    if (andromedaFacade) return andromedaFacade;
    const expedition = typeof window !== 'undefined' ? window.NeonAndromedaWorld : require('./andromeda-world.js');
    if (!expedition) throw new Error('Andromeda world module has not loaded');
    return andromedaFacade = Object.freeze({ ...api, ...expedition });
  }
  const api = { forGalaxy, biome: district, CELL, HOLD, REACH, STELLAR_TEST_SEED, celestialSites, cartographerSite, celestialAt, celestialSignal, applyCelestialGravity, SKY_RADIUS, skyPillars, skySolid, resolveSky, drawSky, district, backgroundColor, satelliteCell, objectAt, solid, resolve, speedFactor, isHazard, applyGravity, applyTONGravity, tonAt, drawWorld, createRun };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.NeonWorld = api;
})();
