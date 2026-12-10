/* Deterministic pixel space tiles and solid obstacle geometry. */
(() => {
  'use strict';
  const CELL = 280, CACHE_MAX = 120, cache = new Map();
  const sectors = [
    { name: 'ÓRBITA CERO', light: '#7cf7e4', deep: '#080e20', edge: '#263e61', mark: '#47769b', rock: '#607393' },
    { name: 'NEBULOSA VIOLETA', light: '#d7a4ff', deep: '#140c25', edge: '#392b5f', mark: '#755697', rock: '#776aa1' },
    { name: 'ANILLOS DE ÍO', light: '#ffd481', deep: '#1b101e', edge: '#483245', mark: '#98635e', rock: '#9e665c' },
    { name: 'CINTURÓN ESMERALDA', light: '#a1f4ad', deep: '#081921', edge: '#214745', mark: '#4e8470', rock: '#508b85' }
  ];
  function hash(x, y, s = 0) { let a = (Math.imul(x, 0x45d9f3b) ^ Math.imul(y, 0x119de1f3) ^ s) | 0; a = Math.imul(a ^ (a >>> 16), 0x7feb352d); a = Math.imul(a ^ (a >>> 15), 0x846ca68b); return (a ^ (a >>> 16)) >>> 0 }
  function zone(gx, gy, seed) { const a = Math.floor((gx + 2) / 5), b = Math.floor((gy + 2) / 5); return sectors[(a === 0 && b === 0 ? 0 : hash(a, b, seed)) % sectors.length] }
  function district(x, y, seed) { return zone(Math.floor(x / CELL), Math.floor(y / CELL), seed) }
  function obstacle(gx, gy, seed) {
    if ((gy === 0 && Math.abs(gx) <= 1) || (gx === 0 && Math.abs(gy) <= 1)) return null;
    const h = hash(gx, gy, seed ^ 0x9de8d1); if (h % 10 > 7) return null;
    const planet = h % 8 === 0, r = planet ? 48 + ((h >>> 8) % 21) : 18 + ((h >>> 9) % 20), margin = 83;
    return { x: gx * CELL + margin + ((h >>> 11) % (CELL - margin * 2)), y: gy * CELL + margin + ((h >>> 20) % (CELL - margin * 2)), r, planet, h };
  }
  function nearby(x, y, r, seed, fn) {
    const span = r + 70;
    for (let gy = Math.floor((y - span) / CELL); gy <= Math.floor((y + span) / CELL); gy++)for (let gx = Math.floor((x - span) / CELL); gx <= Math.floor((x + span) / CELL); gx++) { const o = obstacle(gx, gy, seed); if (o) fn(o) }
  }
  function solid(x, y, r, seed) { let blocked = false; nearby(x, y, r, seed, o => { if ((x - o.x) ** 2 + (y - o.y) ** 2 < (o.r + r) ** 2) blocked = true }); return blocked }
  function resolve(body, seed) {
    nearby(body.x, body.y, body.r, seed, o => {
      const dx = body.x - o.x, dy = body.y - o.y, limit = body.r + o.r, d = Math.hypot(dx, dy);
      if (d < limit) { if (d > .01) { body.x = o.x + dx / d * limit; body.y = o.y + dy / d * limit } else body.x = o.x + limit }
    });
  }
  function rect(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h) }
  function disc(c, x, y, r, col, px = 3) {
    for (let dy = -r; dy < r; dy += px) {
      const q = Math.floor(Math.sqrt(Math.max(0, r * r - (dy + px / 2) ** 2)) / px) * px;
      if (q) rect(c, col, x - q, y + dy, q * 2, px)
    }
  }
  function drawRock(c, o, x, y, p) {
    const { r, h, planet } = o;
    disc(c, x + 3, y + 4, r + 3, '#050813'); disc(c, x, y, r + 2, '#192638');
    if (planet) {
      c.save();
      c.beginPath(); for (let dy = -r; dy < r; dy += 3) { const q = Math.floor(Math.sqrt(Math.max(0, r * r - (dy + 1.5) ** 2)) / 3) * 3; if (q) c.rect(x - q, y + dy, q * 2, 3) } c.clip();
      rect(c, p.rock, x - r, y - r, r * 2, r * 2); for (let i = 0; i < 8; i++) { const j = hash(h, i, 53), dy = -r + i * Math.floor(r / 4); rect(c, i % 2 ? p.mark : p.edge, x - r, y + dy, r * 2, 3 + j % 7) }
      for (let i = 0; i < 10; i++) { const j = hash(h, i, 78); rect(c, i % 3 ? p.mark : p.light, x - r + (j % r), y - r + ((j >>> 11) % (2 * r)), 6 + j % 19, 2) }
      disc(c, x + r * .85, y + r * .48, r * .8, '#12162c85', 3); c.restore();
    } else {
      disc(c, x, y, r, p.rock); disc(c, x + r * .26, y + r * .22, r * .76, p.edge); disc(c, x + r * .16, y + r * .09, r * .66, p.mark);
      for (let i = 0; i < 11; i++) { const j = hash(h, i, 2), dx = (j % r) - r / 2, dy = ((j >>> 10) % r) - r / 2; rect(c, i % 4 ? p.edge : p.rock, x + dx, y + dy, 3 + (j % 3) * 3, 3) }
      rect(c, p.light, x - r * .45, y - r * .55, 6, 2); rect(c, p.light, x - r * .52, y - r * .47, 3, 2);
    }
  }
  function tile(c, gx, gy, seed) {
    const p = zone(gx, gy, seed), h = hash(gx, gy, seed ^ 82);
    rect(c, p.deep, 0, 0, CELL, CELL);
    for (let i = 0; i < 36; i++) { const a = hash(gx * 41 + i, gy, seed ^ 231), x = a % CELL, y = (a >>> 13) % CELL; rect(c, i % 7 ? p.edge : p.mark, x, y, 1 + (i % 9 === 0), 1 + (i % 11 === 0)); if (i % 17 === 0) { rect(c, p.mark, x - 3, y, 7, 1); rect(c, p.mark, x, y - 3, 1, 7); rect(c, p.light, x, y, 2, 2) } }
    if (h % 3 === 0) for (let j = 0; j < 20; j++) { const v = hash(h, j, 224), x = v % CELL, y = (v >>> 12) % CELL; rect(c, p.edge + '55', x, y, 6 + v % 18, 2) }
    const o = obstacle(gx, gy, seed); if (o) drawRock(c, o, o.x - gx * CELL, o.y - gy * CELL, p);
  }
  function drawWorld(c, cam, w, h, seed) {
    const x0 = Math.floor(cam.x / CELL), y0 = Math.floor(cam.y / CELL);
    c.fillStyle = '#080d1a'; c.fillRect(0, 0, w, h);
    for (let y = y0; y <= Math.floor((cam.y + h) / CELL); y++)for (let x = x0; x <= Math.floor((cam.x + w) / CELL); x++) {
      const k = seed + ':' + x + ':' + y; let t = cache.get(k);
      if (t) { cache.delete(k); cache.set(k, t) } else {
        t = document.createElement('canvas'); t.width = t.height = CELL;
        tile(t.getContext('2d'), x, y, seed); cache.set(k, t);
        if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
      }
      c.drawImage(t, x * CELL - Math.round(cam.x), y * CELL - Math.round(cam.y));
    }
  }
  const art = {
    player: ['.....XXXX.....', '....X1111X....', '...X112211X...', '...X13.331X...', '....X1111X....', '..XXXX11XXXX..', '.X1114444111X.', '.X11X4444X11X.', '..XX144441XX..', '...X144441X...', '...X111111X...', '...X11XX11X...', '...X2X..X2X...', '..XXX....XXX..'],
    drone: ['....XXXX....', '...X1111X...', '.XX122221XX.', 'X1113333111X', 'X1123333211X', '.XX111111XX.', '..XX1XX1XX..', '...X....X...'],
    runner: ['......XX....', '....XX12X...', '...X12221XX.', '..X11133331X', '.X11111111X.', 'X11XX11XXX..', '.XX..XX.....'],
    shooter: ['.....XX.....', '....X22X....', '..XXX11XXX..', '.X11222211X.', 'X1123333211X', 'X1113333111X', '.X11222211X.', '..XXX11XXX..', '....X11X....', '.....XX.....'],
    tank: ['..XXXX..XXXX..', '.X1111XX1111X.', 'X112222222211X', 'X122111111221X', 'X121133331121X', 'X121133331121X', 'X122111111221X', 'X112222222211X', '.X1111XX1111X.', '..XXXX..XXXX..'],
    splitter: ['...XX....XX...', '..X22XXXX22X..', '.X1221111221X.', 'X111233321111X', 'X111233321111X', '.X1221111221X.', '..X22XXXX22X..', '...XX....XX...'],
    boss: ['XXX....XXXX....XXX', 'X11X..X1111X..X11X', 'X122XX122221XX221X', '.X22122111122122X.', '..X211223322112X..', 'XXX112233332211XXX', 'X1122223333222211X', 'X1221123333211221X', 'X1122211111122211X', 'XXX112222222211XXX', '..X211111111112X..', '.X22122XXXX22122X.', 'X122XX1X..X1XX221X', 'X11X..XX..XX..X11X', 'XXX............XXX'],
  };
  function sprite(c, type, x, y, s, colors, { flip = false, bob = 0, flash = false } = {}) {
    const rows = art[type] || art.drone, w = Math.max(...rows.map(r => r.length)) * s;
    c.save(); c.translate(Math.round(x), Math.round(y + bob)); if (flip) c.scale(-1, 1);
    const left = -Math.floor(w / 2), top = -Math.floor(rows.length * s / 2);
    for (let j = 0; j < rows.length; j++)for (let i = 0; i < rows[j].length; i++) {
      const k = rows[j][i]; if (k == '.') continue;
      c.fillStyle = k === 'X' ? '#080b17' : flash ? '#fff' : colors[+k - 1] || colors[0]; c.fillRect(left + i * s, top + j * s, s, s);
    }
    c.restore();
  }

  function cover(canvas) {
    const c = canvas.getContext('2d'), w = 250, h = 180;
    canvas.width = w; canvas.height = h;
    for (let y = 0; y < h; y++)rect(c, 'rgb(' + Math.round(11 + y * .09) + ',' + Math.round(13 + y * .03) + ',' + Math.round(36 + y * .11) + ')', 0, y, w, 1);
    for (let i = 0; i < 175; i++) { const hsh = hash(i, 8, 90); rect(c, i % 7 ? '#4b5584' : '#93e7f5', hsh % w, (hsh >>> 9) % h, 1 + (i % 13 === 0), 1) }
    for (let i = 0; i < 2; i++) { const p = sectors[1 + i]; drawRock(c, { r: i ? 23 : 47, h: 432 * i + 3, planet: true }, i ? 210 : 141, i ? 122 : 67, p) }
    for (let i = 0; i < 13; i++) { const d = hash(i, 40, 44); drawRock(c, { r: 4 + d % 8, h: d }, d % w, (d >>> 13) % h, sectors[i % 4]); }
    sprite(c, 'player', 66, 131, 3, ['#d7e9fd', '#577f9c', '#92fffa', '#3f72a1']);
    rect(c, '#7ffbfe', 82, 131, 22, 2); rect(c, '#f5fff0', 102, 131, 6, 2);
  }
  window.NeonArt = { drawWorld, district, sprite, cover, hash, resolve, solid, obstacle, CELL };
})();
