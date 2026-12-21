/* The attract scene uses the actual pixel-world and pilot sprites, with no simulation or audio. */
(() => {
  'use strict';
  const art = window.NeonArt;
  const palettes = {
    default: ['#d7e9fd', '#577f9c', '#92fffa', '#3f72a1'],
    ember: ['#ffe3bd', '#a24842', '#ffba6b', '#a9564f'],
    ion: ['#e1eaff', '#394fa4', '#98e4ff', '#555eb6'],
    void: ['#efd8ff', '#725190', '#e9b5ff', '#684384']
  };
  if (!art) return;
  let current;
  art.cover = canvas => {
    const menu = document.getElementById('menu'), ctx = canvas?.getContext('2d');
    if (!menu || !ctx || current === canvas) return;
    current = canvas;
    const world = window.NeonWorld, scenery = world?.createRun?.();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)'), seed = 750898;
    let frame = 0, last = 0, elapsed = 0, w = 450, h = 300;
    const visible = () => !document.hidden && !menu.classList.contains('hidden');
    const fill = (color, x, y, sw, sh) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), sw, sh) };
    function paint(t) {
      const portrait = w / h < 1.18;
      const px = w * (portrait ? .76 : .72) + Math.min(w * .12, 35) * Math.sin(t * .81);
      const py = h * (portrait ? .125 : .37) + Math.min(h * .055, 25) * Math.sin(t * 1.23);
      // Frame the ringed planet near the hero at the start; drift across its quadrant.
      const cam = { x: 452 - w * .87 + Math.min(w * .24, 126) * Math.sin(t * .36), y: -425 - h * (portrait ? .26 : .21) + Math.min(h * .18, 83) * Math.sin(t * .33) };
      (world || art).drawWorld(ctx, cam, w, h, seed);
      ctx.save(); ctx.translate(-Math.round(cam.x), -Math.round(cam.y)); scenery?.draw(ctx, cam, w, h, seed, t); ctx.restore();
      for (let i = 0; i < 85; i++) {
        const s = art.hash(i, 141, seed);
        const x = ((s % 1400 - cam.x * .58) % w + w) % w;
        const y = (((s >>> 11) % 970 - cam.y * .45) % h + h) % h;
        const bright = !(i % 7);
        fill(bright ? '#91bed2' : '#425b79', x, y, bright ? 2 : 1, 1);
      }
      const face = Math.cos(t * .81) < 0 ? -1 : 1;
      for (let i = 0; i < 3; i++) {
        const a = i * 2.09 - t * .9, r = 30 + i * 12;
        if (!window.NeonSpriteArt?.drawMob(ctx, ['drone', 'shooter', 'runner'][i], px + r * Math.cos(a), py + r * Math.sin(a), i === 1 ? 28 : 23, { flip: face > 0 })) art.sprite(ctx, ['drone', 'shooter', 'runner'][i], px + r * Math.cos(a), py + r * Math.sin(a), i === 1 ? 2 : 1, ['#ef8fae', '#914572', '#ffdf9a', '#542951']);
      }
      for (let i = 0; i < 4; i++) {
        const d = 13 + ((t * 74 + i * 24) % 95);
        fill(i % 2 ? '#6cb4df' : '#a9ffe5', px + face * d, py - 1 + i * 2, i % 2 ? 3 : 5, 1);
      }
      const loadout = window.NeonHangar?.loadout?.(); const skin = loadout?.skin || 'default'; if (!window.NeonSpriteArt?.drawPilot(ctx, px, py, loadout?.suit || skin, t, { size: 40, pilotClass:loadout?.pilotClass, pilotLook:loadout?.pilotLook, flip: face < 0, bob: Math.sin(t * 11) * 1.8, moving: true })) art.sprite(ctx, 'player', px, py, 2, palettes[window.NeonHangar?.loadout?.().skin] || palettes.default, { flip: face < 0, bob: Math.sin(t * 11) * 1.8 });
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const scale = Math.min(.74, 1060 / rect.width, 700 / rect.height);
      canvas.width = w = Math.max(210, Math.round(rect.width * scale));
      canvas.height = h = Math.round(rect.height * scale);
      ctx.imageSmoothingEnabled = false;
      paint(elapsed);
    }
    function tick(now) {
      frame = 0;
      if (!visible() || reduce.matches) { last = 0; return; }
      if (!last || now - last >= 29) {
        if (last) elapsed += Math.min(80, now - last) / 1000;
        last = now;
        paint(elapsed);
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      if (!visible() || reduce.matches) {
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        last = 0;
        if (visible()) paint(0);
        return;
      }
      if (!frame) frame = requestAnimationFrame(tick);
    }
    new ResizeObserver(resize).observe(canvas);
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
    reduce.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('neon:loadout', () => { if (visible() && reduce.matches) paint(0); });
    resize(); sync();
  };
  art.cover(document.getElementById('coverCanvas'));
})();
