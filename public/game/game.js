(() => {
    'use strict';
    const $ = i => document.getElementById(i), cv = $('gameCanvas'), cx = cv.getContext('2d'), mc = $('mini').getContext('2d'), SC = { menu: $('menu'), game: $('game'), end: $('endScreen') }, BK = 'neonSurvivorBest', Art = window.NeonArt, TAU = Math.PI * 2, R = Math.random, hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const RIFT_TIME = 90, RIFT_RADIUS = 620, RIFT_EVERY = 48;
    const prefs = () => window.NeonHangar?.settings?.() || {};
    const upgrades = () => window.NeonHangar?.loadout?.() || {};
    const personalMode = () => mode === 'host' || mode === 'guest' ? (net?.transport === 'cloud' ? 'cloud' : 'lan') : mode;
    let portal = null, arena = null, riftMode = false, riftWins = 0, mainTime = 0, nextPortalAt = RIFT_EVERY, nextPortalLevel = 4, rewarding = false, pickSerial = 0, arenaLeft = 0;
    let best = 0; try { best = +localStorage.getItem(BK) || 0 } catch (_) { }
    let st = 'menu', paused = false, P, players = [], mode = 'solo', seed = 0, run = 0, remoteBrief = null, replicateAt = 0, remoteKeys = {}, netWasActive = false, sector = '', hostTimer = 0, E, B, EB, G, PK, FX, FT, RG, keys = {}, T = 0, last = 0, wave, waveT, kills, score, boss, spawnT, shake, cam = { x: 0, y: 0 }, vw = 900, vh = 500, fr = 0, au = null, muted = false, opts = [], hurtF = 0;
    const show = w => { Object.values(SC).forEach(s => s.classList.add('hidden')); SC[w].classList.remove('hidden') };
    function resize() { const r = cv.getBoundingClientRect(); vw = r.width || 900; vh = r.height || 500; const scale = prefs().graphics === 'low' ? .4 : .64; cv.width = Math.max(1, Math.round(vw * scale)); cv.height = Math.max(1, Math.round(vh * scale)); cx.setTransform(cv.width / vw, 0, 0, cv.height / vh, 0, 0); cx.imageSmoothingEnabled = false }
    new ResizeObserver(resize).observe(cv); $('menuBest').textContent = String(best).padStart(6, '0');
    Art.cover($('coverCanvas'));
    const connected = () => location.protocol === 'http:' || location.protocol === 'https:';
    const guests = () => mode === 'guest'; const hosting = () => mode === 'host';
    const actor = () => players[guests() ? 1 : 0];
    const active = () => players.filter(p => p.hp > 0);
    function closestPlayer(x, y) { let chosen = null, d = Infinity; for (const p of players) if (p.hp > 0) { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; chosen = p } } return chosen }
    function makePlayer(id, provided = {}) { const lvl = k => cl(Math.floor(Number(provided[k]) || 0), 0, 5), hp = 100 + lvl('hp') * 8; return { id, skin: ['default', 'ember', 'ion', 'void'].includes(provided.skin) ? provided.skin : 'default', x: 96 + id * 44, y: 96, r: 13, hp, max: hp, speed: 215 * (1 + .035 * lvl('speed')), lvl: 1, xp: 0, next: 6, inv: 0, dash: 0, dashCd: 0, xCd: 0, aim: 0, shoot: 0, dmg: 1 + .07 * lvl('dmg'), rate: 1, multi: 1, pierce: 0, mag: 95, regen: 0, orbs: 0, orbA: 0, fusion: false, pulse: 0, pulseT: 2, miss: 0, missT: 1, revive: 0, moving: false, dirX: 1, dirY: 0 } }
    const moves = {
        solo: ['KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft', 'KeyS', 'ArrowDown', 'KeyW', 'ArrowUp'],
        p1: ['KeyD', null, 'KeyA', null, 'KeyS', null, 'KeyW', null],
        p2: ['ArrowRight', null, 'ArrowLeft', null, 'ArrowDown', null, 'ArrowUp', null]
    };
    function centerCam(immediate = false, dt = .016) {
        const a = actor(); if (!a) return;
        const b = mode === 'local' && players[1];
        const pair = b && players[0].hp > 0 && b.hp > 0;
        const target = pair ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a.hp > 0 ? a : active()[0] || a;
        const smooth = immediate ? 1 : 1 - Math.exp(-13 * dt);
        cam.x += (target.x - vw / 2 - cam.x) * smooth; cam.y += (target.y - vh / 2 - cam.y) * smooth;
        const d = riftMode ? { name: 'DIMENSIÓN VACÍA', light: '#f6b2ff' } : Art.district(target.x, target.y, seed);
        if (d.name !== sector) { sector = d.name; $('district').textContent = sector; $('district').style.color = d.light }
    }
    function setModeUI() {
        const labels = { solo: 'EN SOLITARIO', local: 'COOPERATIVO LOCAL', host: 'COOPERATIVO EN RED', guest: 'COOPERATIVO EN RED' };
        $('runMode').textContent = labels[mode];
        $('controlsRun').textContent = mode === 'local' ? 'P1: WASD / SPACE / X · P2: FLECHAS / SHIFT DER. / ENTER' : 'WASD / FLECHAS · SPACE / X';
        $('coopHud').classList.toggle('hidden', mode === 'solo'); $('leaveNet').classList.toggle('hidden', !guests());
    }
    function tone(f, d = .08, ty = 'sine', v = .03) { if (!au || muted || prefs().sound === false) return; const o = au.createOscillator(), g = au.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, au.currentTime); g.gain.exponentialRampToValueAtTime(.0001, au.currentTime + d); o.connect(g); g.connect(au.destination); o.start(); o.stop(au.currentTime + d) }
    const sfx = k => ({ shot: () => tone(520, .05, 'sawtooth', .01), hit: () => tone(170, .05, 'square', .015), boom: () => { tone(100, .2, 'sawtooth', .04); tone(48, .25, 'triangle', .04) }, hurt: () => tone(90, .25, 'sawtooth', .05), lvl: () => { tone(523, .15); tone(784, .25, 'sine', .03) } })[k]?.();
    function syncSound() { const sound = !(prefs().sound === false || muted), button = $('soundToggle'); button.innerHTML = sound ? '◖)) <span>SONIDO</span>' : '◖)) <span>MUDO</span>'; button.setAttribute('aria-pressed', String(!sound)) }
    $('soundToggle').onclick = () => { if (window.NeonHangar?.setSetting) window.NeonHangar.setSetting('sound', prefs().sound === false); else muted = !muted; syncSound() };
    window.addEventListener('neon:settings', () => { syncSound(); resize() }); syncSound();
    const bn = t => { const e = $('levelBanner'); e.textContent = t; e.classList.add('show'); clearTimeout(bn.t); bn.t = setTimeout(() => e.classList.remove('show'), 2000) };
    const ED = { drone: { r: 12, hp: 3, sp: 72, c: '#ff667d', xp: 1, d: 8, pt: 100 }, runner: { r: 9, hp: 2, sp: 130, c: '#ff4d9d', xp: 1, d: 7, pt: 140 }, tank: { r: 19, hp: 16, sp: 44, c: '#9d6aff', xp: 4, d: 16, pt: 300 }, shooter: { r: 13, hp: 6, sp: 58, c: '#ffb84d', xp: 2, d: 6, pt: 220 }, splitter: { r: 15, hp: 8, sp: 64, c: '#7dff6a', xp: 3, d: 9, pt: 240 } };
    function spawn(t) { if (riftMode) return; const list = active(), p = list.length ? list[(R() * list.length) | 0] : P, a = R() * TAU, d = cl(Math.max(vw, vh) * .59 + 55, 570, 900), s = ED[t], m = (1 + Math.min(wave - 1, 70) * .24) * (players.length > 1 ? 1.12 : 1); const u = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: s.r }; Art.resolve(u, seed); E.push({ x: u.x, y: u.y, t, r: s.r, hp: s.hp * m, max: s.hp * m, sp: s.sp * (1 + Math.min(wave, 24) * .04), c: s.c, xp: s.xp, d: s.d * (1 + Math.min(wave, 40) * .08), pt: s.pt, hit: 0, cd: 0, atk: 1 + R() * 1.5, ph: R() * 6 }) }
    const UPS = [{ n: 'CAÑÓN PESADO', d: '+30% daño', f: () => P.dmg *= 1.3 }, { n: 'GATILLO NEURAL', d: '+20% cadencia', f: () => P.rate *= .82 }, { n: 'DISPARO MÚLTIPLE', d: '+1 proyectil', f: () => P.multi++ }, { n: 'BALAS PERFORANTES', d: '+1 perforación', f: () => P.pierce++ }, { n: 'PROPULSORES', d: '+12% velocidad', f: () => P.speed *= 1.12 }, { n: 'CASCO REFORZADO', d: '+25 vida máx. y cura', f: () => { P.max += 25; P.hp = Math.min(P.max, P.hp + 40) } }, { n: 'IMÁN DE DATOS', d: '+60% alcance de imán', f: () => P.mag *= 1.6 }, { n: 'NANO-REGEN', d: '+1 HP/s', f: () => P.regen++ }, { n: 'ORBES CUCHILLA', d: '+1 orbe orbitando', f: () => P.orbs++ }, { n: 'PULSO ELÉCTRICO', d: 'onda de choque periódica', f: () => P.pulse++ }, { n: 'MISILES BUSCADORES', d: '+1 misil teledirigido', f: () => P.miss++ }];
    const RIFT_UPS = [
        { n: 'COLMILLO ORBITAL', d: '+2 orbes anclados al traje', f: () => P.orbs = Math.min(12, P.orbs + 2) },
        { n: 'FUSIÓN: ORBE NOVA', d: 'Fusiona órbita y pulso: los orbes lanzan ondas al golpear', f: () => { P.orbs = Math.max(1, P.orbs); P.fusion = true } },
        { n: 'NÚCLEO DEL VACÍO', d: '+35% daño, +20 vida máxima y regeneración', f: () => { P.dmg *= 1.35; P.max += 20; P.hp = Math.min(P.max, P.hp + 20); P.regen += .75 } }
    ];
    const rewards = [...UPS, ...RIFT_UPS];
    function refreshLayers() { ['lvlMenu', 'pauseMenu', 'bossBar'].forEach(i => $(i).classList.add('hidden')); $('levelBanner').classList.remove('show') }
    function start(next = 'solo', worldSeed = (R() * 0x7fffffff) | 0, coopLoadout = {}) {
        run++; mode = next; seed = worldSeed; sector = ''; remoteBrief = null; remoteKeys = {}; replicateAt = 0; netWasActive = false;
        au = au || (window.AudioContext ? new AudioContext() : null); au?.resume().catch(() => { });
        show('game'); resize(); st = 'playing'; paused = false; E = []; B = []; EB = []; G = []; PK = []; FX = []; FT = []; RG = []; keys = {}; T = 0; wave = 1; waveT = 0; kills = 0; score = 0; boss = null; spawnT = .65; shake = 0; hurtF = 0; opts = []; portal = null; arena = null; riftMode = false; riftWins = 0; mainTime = 0; nextPortalAt = RIFT_EVERY; nextPortalLevel = 4; rewarding = false; pickSerial = 0; arenaLeft = 0; syncPortalHint();
        try { void Promise.resolve(window.NeonCloud?.beginRun?.()).catch(console.error) } catch (e) { console.error(e) }
        players = Array.from({ length: mode === 'solo' ? 1 : 2 }, (_, i) => makePlayer(i, i ? (mode === 'host' ? coopLoadout : {}) : upgrades())); P = players[0];
        setModeUI(); refreshLayers(); centerCam(true); bn(mode === 'solo' ? 'OLEADA 1' : 'OPERACIÓN COOPERATIVA'); last = performance.now();
        const id = run; if (hosting()) startHostClock(id); requestAnimationFrame(now => loop(now, id));
    }
    function backToMenu() { stopHostClock(); if (net) net.close(); net = null; run++; st = 'menu'; paused = false; keys = {}; $('menuBest').textContent = String(best).padStart(6, '0'); show('menu') }
    $('startBtn').onclick = () => start(); $('localBtn').onclick = () => start('local');
    $('retryBtn').onclick = () => mode === 'host' || mode === 'guest' ? openLobby() : start(mode);
    $('menuBtn').onclick = backToMenu; $('leaveNet').onclick = backToMenu;
    $('resumeBtn').onclick = () => setPause(false); $('quitBtn').onclick = backToMenu;
    function setPause(v) { if (st !== 'playing' || guests()) return; paused = v; $('pauseMenu').classList.toggle('hidden', !v); last = performance.now() }
    function nearest(x, y, max) { let b = null, bd = max; for (const e of E) { const d = hyp(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; b = e } } if (boss && hyp(boss.x - x, boss.y - y) - boss.r < bd) b = boss; return b }
    function fx(x, y, c, n, p) { for (let i = 0; i < n && FX.length < 450; i++) { const a = R() * TAU, v = R() * p, l = .25 + R() * .5; FX.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l, m: l, s: 1 + R() * 2.5, c }) } }
    function dmg(t, d) { t.hp -= d; if (t === boss) t.flash = .08; else t.hit = .1 }
    function hurt(p, d) { if (p.inv > 0 || p.hp <= 0) return; p.hp = Math.max(0, p.hp - d); p.inv = .6; shake = 9; hurtF = p === actor() ? 1 : hurtF; fx(p.x, p.y, '#ff4d9d', 20, 170); sfx('hurt'); if (!p.hp) { p.revive = 0; if (!active().length) { if (arena) arena.failed = true; else finish(false) } else bn('P' + (p.id + 1) + ' CAÍDO · ACÉRCATE PARA REANIMAR') } }
    function segHit(x1, y1, x2, y2, cx_, cy, r) { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? cl(((cx_ - x1) * dx + (cy - y1) * dy) / l, 0, 1) : 0; return (cx_ - x1 - t * dx) ** 2 + (cy - y1 - t * dy) ** 2 <= r * r }
    function killE(i) { const e = E.splice(i, 1)[0]; kills++; score += e.pt; G.push({ x: e.x, y: e.y, v: e.xp }); if (R() < .025) PK.push({ x: e.x, y: e.y }); FT.push({ x: e.x, y: e.y - 8, t: '+' + e.pt, l: .8, c: e.c }); fx(e.x, e.y, e.c, 12, 150); sfx('hit'); if (e.t === 'splitter') for (let k = 0; k < 2; k++)E.push({ x: e.x + (k ? 12 : -12), y: e.y, t: 'runner', r: 8, hp: 2, max: 2, sp: 135, c: '#7dff6a', xp: 1, d: 6, pt: 50, hit: 0, cd: 0, atk: 9, ph: 0 }) }
    function killB() {
        const b = boss; boss = null; $('bossBar').classList.add('hidden');
        if (arena) { returnFromRift(true); return }
        score += b.k ? 10000 : 5000; shake = 28; sfx('boom'); fx(b.x, b.y, '#ffcf6a', 90, 260); fx(b.x, b.y, '#ff4d9d', 50, 200);
    }
    function spawnBoss(k) {
        const hp = Math.min(720, 145 + wave * 26 + (P.lvl - 1) * 12) * (players.length > 1 ? 1.55 : 1);
        boss = { x: 0, y: -186, r: k ? 43 : 32, hp, max: hp, k, nm: k ? 'NÚCLEO DEL VACÍO' : 'GUARDIÁN DEL HORIZONTE', ph: 0, shot: 1.55, tel: 0, t: 0, flash: 0, oh: 0, n: 0, la: null, dash: null };
        $('bossName').textContent = boss.nm; $('bossBar').classList.remove('hidden'); bn('AGUJERO NEGRO · ' + boss.nm)
    }
    function openPortal() {
        const a = active()[0]; if (!a) return;
        const from = R() * TAU;
        for (let i = 0; i < 24; i++) {
            const angle = from + i * TAU / 24, d = 365 + i % 4 * 32, x = a.x + Math.cos(angle) * d, y = a.y + Math.sin(angle) * d;
            if (Art.solid(x, y, 48, seed)) continue;
            portal = { x, y, at: mainTime + 42 }; nextPortalAt = mainTime + RIFT_EVERY; nextPortalLevel = P.lvl + 3;
            bn('AGUJERO NEGRO DETECTADO · SIGUE LA FLECHA'); sfx('lvl'); return;
        }
        nextPortalAt = mainTime + 5; nextPortalLevel = P.lvl + 1;
    }
    function enterRift() {
        arena = { players: players.map(p => ({ ...p })), E, B, EB, G, PK, FX, FT, RG, boss, at: T, failed: false };
        riftMode = true; portal = null; E = []; B = []; EB = []; G = []; PK = []; FX = []; FT = []; RG = [];
        players = players.map((p, i) => ({ ...p, x: i ? 42 : -42, y: 140, hp: p.hp > 0 ? Math.max(p.hp, p.max * .65) : p.max * .3, inv: 1.25, revive: 0, dash: 0, dashCd: 0, xCd: 0, shoot: 0 }));
        P = players[0]; spawnBoss(riftWins % 2); centerCam(true); syncPortalHint();
    }
    function returnFromRift(won) {
        if (!arena) return;
        const saved = arena; arena = null; riftMode = false; portal = null; players = saved.players; P = players[0];
        ({ E, B, EB, G, PK, FX, FT, RG, boss } = saved); $('bossBar').classList.add('hidden');
        for (const p of active()) { p.inv = Math.max(p.inv, 1.35); p.dash = 0 }
        centerCam(true); syncPortalHint();
        if (won) { riftWins++; score += 1500 + 500 * wave; shake = 18; sfx('boom'); openLvl(true) }
        else bn('VUELTA A LA RUN · SIN RECOMPENSA');
    }
    function boundArena(p) { const d = hyp(p.x, p.y), r = RIFT_RADIUS - p.r; if (d > r) { p.x *= r / d; p.y *= r / d } }
    function orbits(p, visitor) { const n = Math.min(12, p.orbs); for (let i = 0; i < n; i++) { const a = p.orbA + i * TAU / n; visitor(p.x + Math.cos(a) * 62, p.y + Math.sin(a) * 62) } }
    function syncPortalHint() {
        const label = $('portalHint'); if (!label) return; const p = actor() || P;
        if (riftMode) {
            const y = arena ? Math.max(0, Math.ceil(RIFT_TIME - (T - arena.at))) : arenaLeft, t = y === null ? 'RUPTURA · DERROTA AL JEFE' : 'RUPTURA · ' + y + ' s · DERROTA AL JEFE';
            label.textContent = t; label.classList.remove('hidden'); return
        }
        if (!portal || !p) { label.textContent = ''; label.classList.add('hidden'); return }
        const a = Math.atan2(portal.y - p.y, portal.x - p.x), arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'], dir = arrows[(Math.round(a / (TAU / 8)) + 8) % 8];
        label.textContent = dir + ' AGUJERO NEGRO · ' + Math.round(hyp(portal.x - p.x, portal.y - p.y)) + ' u · ' + Math.max(0, Math.ceil(portal.at - mainTime)) + ' s'; label.classList.remove('hidden');
    }
    function bossAI(dt) {
        const b = boss; b.t += dt; b.shot -= dt; b.tel = Math.max(0, b.tel - dt); b.flash = Math.max(0, b.flash - dt); b.oh -= dt; const ph = b.hp < b.max * .3 ? 2 : b.hp < b.max * .65 ? 1 : 0; if (ph !== b.lp) { if (b.lp !== undefined) { bn('FASE ' + (ph + 1) + ' · SOBRECARGA'); shake = 14; sfx('boom'); if (!riftMode) for (let i = 0; i < 4; i++)spawn('drone') } b.lp = ph } b.ph = ph;
        const p = closestPlayer(b.x, b.y) || P, a = Math.atan2(p.y - b.y, p.x - b.x), sh = (q, v, r = 5) => EB.push({ x: b.x, y: b.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r, life: 4 });
        if (b.shot <= 0) {
            b.tel = .35; b.n++; if (!b.k) { b.shot = [1.2, .9, .65][ph]; if (ph === 0) for (let i = -1; i <= 1; i++)sh(a + i * .22, 210); else if (ph === 1) for (let i = 0; i < 12; i++)sh(b.t + i * TAU / 12, 170); else for (let i = -2; i <= 2; i++)sh(a + i * .16, 270, 6); if (ph && b.n % 4 === 0 && !b.dash) b.dash = { a, w: .65, g: 0 } }
            else { b.shot = [.95, .8, .5][ph]; if (ph === 1) { for (let i = 0; i < 14; i++)sh(a + .45 + i * (TAU - .9) / 13, 170) } else { const n = ph ? 4 : 3; for (let i = 0; i < n; i++)sh(b.n * .33 + i * TAU / n, 185 + ph * 30) } if (ph && b.n % 5 === 0 && !b.la) b.la = { a, w: 1.1, t: .8, s: ph > 1 ? .9 : 0 } }
        }
        if (b.la) { const L = b.la; if (L.w > 0) { L.w -= dt; L.a += Math.atan2(Math.sin(a - L.a), Math.cos(a - L.a)) * Math.min(1, dt * 2.2) } else { L.t -= dt; L.a += L.s * dt * (Math.sin(b.t) > 0 ? 1 : -1); for (const t of active()) if (segHit(b.x, b.y, b.x + Math.cos(L.a) * 1800, b.y + Math.sin(L.a) * 1800, t.x, t.y, t.r + 5)) hurt(t, 20); if (L.t <= 0) b.la = null } }
        if (b.dash) { const D = b.dash; if ((D.w -= dt) <= 0) { D.g += dt; b.x += Math.cos(D.a) * 600 * dt; b.y += Math.sin(D.a) * 600 * dt; if (D.g > .4) b.dash = null } }
        else if (b.k) { b.x += (p.x + Math.cos(b.t * .5) * 300 - b.x) * dt * 1.2; b.y += (p.y + Math.sin(b.t * .5) * 220 - b.y) * dt * 1.2 } else { b.x += Math.cos(a) * 65 * dt; b.y += Math.sin(a) * 65 * dt }
        if (riftMode) boundArena(b);
        for (const t of active()) if (hyp(t.x - b.x, t.y - b.y) < b.r + t.r) hurt(t, b.dash && b.dash.w <= 0 ? 22 : 12)
    }
    function nextWave() { wave++; waveT = 0; bn('OLEADA ' + wave) }
    function openLvl(fromRift = false) {
        st = 'levelup'; rewarding = fromRift; pickSerial++; sfx('lvl');
        if (fromRift) opts = RIFT_UPS.map((o, i) => ({ ...o, i: UPS.length + i }));
        else { opts = UPS.map((o, i) => ({ ...o, i })); for (let i = opts.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0;[opts[i], opts[j]] = [opts[j], opts[i]] } opts = opts.slice(0, 3) }
        const m = $('lvlMenu'); m.innerHTML = '<h3>' + (fromRift ? 'BOTÍN DEL VACÍO' : '¡NIVEL ' + P.lvl + '!') + '</h3><div>' + opts.map((o, i) => '<button data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><b>' + o.n + '</b><small>' + o.d + '</small></button>').join('') + '</div>';
        m.classList.remove('hidden'); m.onclick = e => { const b = e.target.closest('button'); if (b) pickLv(+b.dataset.i) };
    }
    function pickLv(i) {
        if (st !== 'levelup' || !Number.isInteger(i) || i < 0 || i > 2 || !opts[i]) return;
        const primary = P; for (const p of players) { P = p; const down = P.hp <= 0; opts[i].f(); if (down) P.hp = 0; else if (!rewarding) P.hp = Math.min(P.max, P.hp + 10) }
        P = primary; $('lvlMenu').classList.add('hidden'); st = 'playing'; rewarding = false; last = performance.now(); if (P.xp >= P.next) lvUp()
    }
    function lvUp() { P.xp -= P.next; P.lvl++; P.next = Math.round(P.next * 1.21 + 3); openLvl() }
    function movePlayer(dt, p, k, list) {
        P = p; P.inv -= dt; P.dash -= dt; P.dashCd -= dt; P.xCd -= dt; P.shoot -= dt; P.orbA += dt * 2.6; P.hp = Math.min(P.max, P.hp + P.regen * dt);
        const ax = (k[list[0]] || k[list[1]] ? 1 : 0) - (k[list[2]] || k[list[3]] ? 1 : 0), ay = (k[list[4]] || k[list[5]] ? 1 : 0) - (k[list[6]] || k[list[7]] ? 1 : 0), m = hyp(ax, ay) || 1, sp = P.speed * (P.dash > 0 ? 3 : 1);
        P.moving = !!(ax || ay); if (ax || ay) { P.dirX = ax / m; P.dirY = ay / m }
        P.x += (P.dash > 0 ? P.dirX : ax / m) * sp * dt; P.y += (P.dash > 0 ? P.dirY : ay / m) * sp * dt; if (riftMode) boundArena(P); else Art.resolve(P, seed);
        if ((P.moving || P.dash > 0) && R() < .58) fx(P.x - P.dirX * 10, P.y - P.dirY * 10, P.id ? '#ff8ab7' : '#5af4f5', 1, P.dash > 0 ? 70 : 25);
    }
    function attackPlayer(dt, p) {
        P = p;
        const tg = nearest(P.x, P.y, 620); if (tg) { P.aim = Math.atan2(tg.y - P.y, tg.x - P.x); if (P.shoot <= 0) { P.shoot = Math.max(.09, .32 * P.rate); for (let i = 0; i < Math.min(P.multi, 10); i++) { const q = P.aim + (i - (P.multi - 1) / 2) * .16; B.push({ x: P.x, y: P.y, vx: Math.cos(q) * 640, vy: Math.sin(q) * 640, r: 4, life: .9, d: 2.2 * P.dmg, pi: P.pierce, c: P.id ? '#ff8ab7' : '#5af4f5' }) } if (P === actor()) sfx('shot') } } else if (P.moving) P.aim = Math.atan2(P.dirY, P.dirX);
        if (P.miss) { P.missT -= dt; if (P.missT <= 0) { P.missT = 2; for (let i = 0; i < Math.min(P.miss, 8); i++) { const q = P.aim + (R() - .5) * 2; B.push({ x: P.x, y: P.y, vx: Math.cos(q) * 300, vy: Math.sin(q) * 300, r: 5, life: 2.5, d: 5 * P.dmg, pi: 0, hm: 1, c: '#ffcf6a' }) } } }
        if (P.pulse) { P.pulseT -= dt; if (P.pulseT <= 0) { P.pulseT = Math.max(.85, 3.4 - .2 * P.pulse); const r = 130 + 25 * P.pulse; RG.push({ x: P.x, y: P.y, r: 0, max: r, l: .5, c: '#9d6aff' }); for (const e of E) if (hyp(e.x - P.x, e.y - P.y) < r) dmg(e, 3 * P.pulse * P.dmg); if (boss && hyp(boss.x - P.x, boss.y - P.y) < r + boss.r) dmg(boss, 6 * P.pulse * P.dmg) } }
        orbits(P, (ox, oy) => {
            for (const e of [...E, boss]) if (e && (e.oh || 0) <= 0 && hyp(e.x - ox, e.y - oy) < e.r + 9) {
                dmg(e, (P.fusion ? 4 : 2.5) * P.dmg); e.oh = .4;
                if (P.fusion) {
                    RG.push({ x: ox, y: oy, r: 0, max: 92, l: .5, c: '#e293ff' });
                    for (const to of [...E, boss]) if (to && to !== e && hyp(to.x - ox, to.y - oy) < 92 + to.r) dmg(to, 2.4 * P.dmg)
                }
            }
        });
    }
    function mapControls(remote = false) { const set = remote ? null : prefs().controls; return set === 'wasd' ? moves.p1 : set === 'arrows' ? moves.p2 : moves.solo }
    function update(dt) {
        T += dt; if (!riftMode) { waveT += dt; mainTime += dt } hurtF = Math.max(0, hurtF - dt * 2); shake = Math.max(0, shake - dt * 30);
        const primary = players[0], lim = mode === 'local' && players[1] && primary.hp > 0 && players[1].hp > 0;
        for (const p of players) if (p.hp > 0) movePlayer(dt, p, p.id ? (mode === 'local' ? keys : remoteKeys) : keys, mode === 'local' ? (p.id ? moves.p2 : moves.p1) : mapControls(!!p.id));
        P = primary;
        if (lim) { const p = players[1]; const mx = (p.x + P.x) / 2, my = (p.y + P.y) / 2; const ox = cl((p.x - P.x) / 2, -vw * .39, vw * .39), oy = cl((p.y - P.y) / 2, -vh * .36, vh * .36); p.x = mx + ox; P.x = mx - ox; p.y = my + oy; P.y = my - oy; if (riftMode) { boundArena(p); boundArena(P) } else { Art.resolve(p, seed); Art.resolve(P, seed) } }
        for (const p of active()) attackPlayer(dt, p); P = primary;
        if (!arena) {
            if (portal && mainTime > portal.at) portal = null;
            if (!portal && (mainTime >= nextPortalAt || P.lvl >= nextPortalLevel)) openPortal();
            if (portal && active().some(p => hyp(p.x - portal.x, p.y - portal.y) < 34)) { enterRift(); return }
        }
        if (!arena) for (const dead of players) if (dead.hp <= 0) {
            const ally = closestPlayer(dead.x, dead.y);
            dead.revive = ally && hyp(ally.x - dead.x, ally.y - dead.y) < 66 ? dead.revive + dt : Math.max(0, dead.revive - dt * 1.2);
            if (dead.revive >= 2) { dead.hp = Math.ceil(dead.max * .3); dead.inv = 2; dead.revive = 0; fx(dead.x, dead.y, '#94ffc2', 24, 120); sfx('lvl'); bn('P' + (dead.id + 1) + ' REANIMADO') }
        }
        if (!arena) {
            spawnT -= dt;
            if (spawnT <= 0 && E.length < Math.min(115, 43 + wave * 7 + (players.length - 1) * 12)) {
                spawnT = Math.max(.16, .88 - wave * .075 - waveT * .003);
                for (let n = wave > 2 && R() < .35 ? 2 : 1; n--;) { const r = R(); spawn(wave > 1 && r > .86 ? 'tank' : wave > 1 && r > .72 ? 'runner' : wave > 2 && r > .6 ? 'shooter' : wave > 3 && r > .5 ? 'splitter' : 'drone') }
            }
            if (waveT >= 33) nextWave();
        }
        if (boss) bossAI(dt);
        if (arena?.failed || arena && T - arena.at >= RIFT_TIME) { returnFromRift(false); return }
        if (st === 'ended') return;
        for (let i = 0; i < E.length; i++) {
            const e = E[i]; e.hit = Math.max(0, e.hit - dt); e.cd -= dt; e.oh = (e.oh || 0) - dt; e.ph += dt; const p = closestPlayer(e.x, e.y); if (!p) break; const dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy) || 1; if (d > Math.max(1600, Math.max(vw, vh) * 1.6)) { E.splice(i--, 1); continue } let ux = dx / d, uy = dy / d; if (e.t === 'shooter') { const k = d < 230 ? -1 : d > 320 ? 1 : 0, s = Math.sin(e.ph * .5) > 0 ? 1 : -1, nx = ux * k - uy * .45 * s; uy = uy * k + ux * .45 * s; ux = nx; e.atk -= dt; if (e.atk <= 0 && d < 540) { const a = Math.atan2(dy, dx); EB.push({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 4, life: 3 }); e.atk = 1.8 } }
            const step = e.sp * dt; if (Art.solid(e.x + ux * (e.r + 7), e.y + uy * (e.r + 7), e.r, seed)) { const side = e.way || (e.way = Math.sin(e.ph) > 0 ? 1 : -1); e.x += (ux * .28 - uy * side) * step; e.y += (uy * .28 + ux * side) * step } else { e.way = 0; e.x += ux * step; e.y += uy * step } Art.resolve(e, seed); for (let j = i + 1; j < E.length; j++) { const f = E[j], q = e.r + f.r - hyp(e.x - f.x, e.y - f.y); if (q > 0) { const a = Math.atan2(e.y - f.y, e.x - f.x); e.x += Math.cos(a) * q * .5; e.y += Math.sin(a) * q * .5; f.x -= Math.cos(a) * q * .5; f.y -= Math.sin(a) * q * .5 } }
            if (d < e.r + p.r && e.cd <= 0 && e.t !== 'shooter') { hurt(p, e.d); e.cd = .8 }
        }
        for (let i = B.length - 1; i >= 0; i--) {
            const b = B[i]; if (b.hm) { const t = nearest(b.x, b.y, 500); if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x), c = Math.atan2(b.vy, b.vx), n = c + Math.atan2(Math.sin(a - c), Math.cos(a - c)) * Math.min(1, dt * 6); b.vx = Math.cos(n) * 340; b.vy = Math.sin(n) * 340 } }
            b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; let gone = b.life <= 0 || !riftMode && Art.solid(b.x, b.y, b.r, seed); if (!gone) { for (const e of E) if (e !== b.ig && e.hp > 0 && hyp(e.x - b.x, e.y - b.y) < b.r + e.r) { dmg(e, b.d); fx(b.x, b.y, b.c, 3, 70); if (b.pi > 0) { b.pi--; b.ig = e } else { gone = true; break } } }
            if (!gone && boss && hyp(boss.x - b.x, boss.y - b.y) < b.r + boss.r) { dmg(boss, b.d); fx(b.x, b.y, '#ff4d9d', 4, 80); gone = true } if (gone) B.splice(i, 1)
        }
        for (let i = EB.length - 1; i >= 0; i--) { const b = EB[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.life <= 0 || !riftMode && Art.solid(b.x, b.y, b.r, seed)) { EB.splice(i, 1); continue } const p = closestPlayer(b.x, b.y); if (p && hyp(b.x - p.x, b.y - p.y) < b.r + p.r) { EB.splice(i, 1); hurt(p, 10) } }
        if (arena?.failed) { returnFromRift(false); return }
        if (st === 'ended') return;
        for (let i = G.length - 1; i >= 0; i--) {
            const g = G[i], p = closestPlayer(g.x, g.y); if (!p) break; const d = hyp(p.x - g.x, p.y - g.y);
            if (d < p.r + 6) { G.splice(i, 1); P.xp += g.v; score += 5; if (P.xp >= P.next && st === 'playing') lvUp(); continue }
            if (d < p.mag || g.m) { g.m = 1; const a = Math.min(d, 420 * dt) / d; g.x += (p.x - g.x) * a; g.y += (p.y - g.y) * a }
            if (d > Math.max(1800, Math.max(vw, vh) * 1.8)) G.splice(i, 1);
        }
        for (let i = PK.length - 1; i >= 0; i--) {
            const k = PK[i], p = closestPlayer(k.x, k.y); if (!p) break; const d = hyp(k.x - p.x, k.y - p.y);
            if (d < p.r + 12) { PK.splice(i, 1); p.hp = Math.min(p.max, p.hp + 25); FT.push({ x: p.x, y: p.y - 20, t: '+25 HP', l: .9, c: '#8bffbd' }) }
            else if (d > 1800) PK.splice(i, 1)
        }
        for (let i = E.length - 1; i >= 0; i--)if (E[i].hp <= 0) killE(i); if (boss && boss.hp <= 0) { killB(); if (st === 'levelup') return }
        for (let i = FX.length - 1; i >= 0; i--) { const p = FX[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy *= .93; if (p.l <= 0) FX.splice(i, 1) }
        for (let i = FT.length - 1; i >= 0; i--) { const f = FT[i]; f.l -= dt; f.y -= 28 * dt; if (f.l <= 0) FT.splice(i, 1) }
        for (let i = RG.length - 1; i >= 0; i--) { const g = RG[i]; g.l -= dt; g.r = g.max * (1 - g.l / .5); if (g.l <= 0) RG.splice(i, 1) }
    }
    const outfits = { ember: ['#ffd4c3', '#a15a4f', '#fff085', '#c2544f'], ion: ['#dfecfd', '#5057a6', '#a4ffef', '#645bc5'], void: ['#ead7ff', '#62448c', '#fc95e9', '#78449b'] };
    const COLOR = [['#d9e7f2', '#638aab', '#6affed', '#2a657d'], ['#ffcadc', '#976b99', '#fff1a7', '#915279']];
    const RIM = ['#5af4f5', '#ff8ab7'];
    const vis = (x, y, pad = 110) => x >= cam.x - pad && x <= cam.x + vw + pad && y >= cam.y - pad && y <= cam.y + vh + pad;
    function block(x, y, w, h, c) { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), w, h) }
    function groundShadow(x, y, r) { block(x - r, y, r * 2, 4, '#080c18aa'); block(x - r + 4, y - 2, r * 2 - 8, 8, '#080c18aa') }
    function drawE(e) {
        if (!vis(e.x, e.y)) return;
        const r = e.r, bob = (Math.sin(e.ph * 10) * 1.5) | 0, near = closestPlayer(e.x, e.y), scheme = ['#4a263d', e.c, '#ffe5ee'];
        groundShadow(e.x, e.y + 8, r); Art.sprite(cx, e.t, e.x, e.y, e.t === 'tank' ? 3 : 2, scheme, { bob, flip: near && near.x < e.x, flash: e.hit > 0 });
        if (e.max > 4 && e.hp < e.max) { block(e.x - r, e.y - r - 9, r * 2, 4, '#090d19'); block(e.x - r, e.y - r - 9, r * 2 * Math.max(0, e.hp / e.max), 2, e.c) }
    }
    function drawP(p) {
        if (!vis(p.x, p.y)) return; const x = p.x, y = p.y, dead = p.hp <= 0, mine = p === actor(), c = RIM[p.id];
        groundShadow(x, y + 12, 14);
        if (dead) { block(x - 15, y - 4, 30, 8, '#110e23'); block(x - 9, y - 2, 18, 4, c); block(x - 14, y + 11, 28, 3, '#211934'); block(x - 14, y + 11, 14 * p.revive, 3, '#94ffc2') }
        else {
            orbits(p, (ox, oy) => { block(ox - 6, oy - 6, 12, 12, p.fusion ? '#7835a1' : '#402429'); block(ox - 4, oy - 4, 8, 8, p.fusion ? '#e293ff' : '#ffb25e'); block(ox - 2, oy - 2, 4, 4, '#fff5b4') });
            const moving = p.moving || p.dash > 0, bob = moving ? -Math.round(Math.abs(Math.sin(T * 21 + p.id)) * 3) : 0;
            if (p.inv > 0 && (T * 20 | 0) % 2) cx.globalAlpha = .55;
            Art.sprite(cx, 'player', x, y, 2, outfits[p.skin] || COLOR[p.id], { flip: Math.cos(p.aim) < 0, bob });
            const dx = Math.cos(p.aim), dy = Math.sin(p.aim);
            for (let a = 10; a <= 17; a += 2) { block(x + dx * a - 2, y + dy * a + bob + 2, 4, 4, '#141727'); if (a > 12) block(x + dx * a - 1, y + dy * a + bob + 2, 3, 2, c) }
            cx.globalAlpha = 1;
            block(x - 18, y - 27, 36, 6, '#090c18'); block(x - 17, y - 26, 34 * p.hp / p.max, 3, p.hp / p.max > .35 ? c : '#ff4d65');
            if (mine) { block(x - 5, y - 36, 10, 2, c); block(x - 3, y - 34, 6, 2, c); block(x - 1, y - 32, 2, 2, c) }
        }
        if (players.length > 1) { cx.font = 'bold 11px monospace'; cx.textAlign = 'center'; cx.fillStyle = c; cx.fillText(dead ? 'P' + (p.id + 1) + ' · CAÍDO' : 'P' + (p.id + 1), Math.round(x), Math.round(y + 27)) }
    }
    function drawB() {
        const b = boss, c = b.k ? ['#5af4f5', '#fff', '#ff2e75'][b.ph] : ['#ff4d9d', '#bf62ff', '#ff853d'][b.ph]; cx.save(); if (b.dash && b.dash.w > 0) { cx.strokeStyle = '#ffb84d99'; cx.setLineDash([6, 6]); cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x + Math.cos(b.dash.a) * 320, b.y + Math.sin(b.dash.a) * 320); cx.stroke(); cx.setLineDash([]) }
        if (b.la) { const L = b.la; cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x + Math.cos(L.a) * 1800, b.y + Math.sin(L.a) * 1800); if (L.w > 0) { cx.strokeStyle = '#ff4d9d88'; cx.setLineDash([8, 8]); cx.stroke() } else { cx.strokeStyle = '#fff'; cx.lineWidth = 10; cx.shadowBlur = 30; cx.shadowColor = '#ff4d9d'; cx.stroke(); cx.strokeStyle = '#ff4d9d'; cx.lineWidth = 4; cx.stroke() } } cx.restore();
        groundShadow(b.x, b.y + b.r * .55, b.r * .8);
        Art.sprite(cx, 'boss', b.x, b.y, b.k ? 5 : 4, [b.k ? '#294b63' : '#603653', c, b.k ? '#fff0c4' : '#ffc4e5'], { bob: Math.round(Math.sin(b.t * 4) * 4), flash: b.flash > 0 || b.tel > 0 && (b.t * 22 | 0) % 2 === 0 });
    }
    function drawPortal() {
        if (!portal || !vis(portal.x, portal.y, 60)) return;
        const { x, y } = portal;
        for (let a = 0; a < 90; a++) {
            const q = a * .31 + T * 1.6, r = 11 + a * .43, dx = Math.cos(q) * r, dy = Math.sin(q) * r * .77;
            block(x + dx, y + dy, 4 + (a % 3) * 2, 3, a % 3 === 0 ? '#e6a3ff' : a % 3 === 1 ? '#8a5dff' : '#5035a4');
        }
        cx.fillStyle = '#080916'; cx.beginPath(); cx.ellipse(x, y, 20, 15, 0, 0, TAU); cx.fill();
        cx.fillStyle = '#e7b1ff'; cx.font = 'bold 11px monospace'; cx.textAlign = 'center'; cx.fillText('AGUJERO NEGRO', x, y - 45);
    }
    function drawRiftField() {
        cx.fillStyle = '#100b21'; cx.fillRect(0, 0, vw, vh);
        const x = -Math.round(cam.x), y = -Math.round(cam.y);
        cx.fillStyle = '#1b1031'; cx.beginPath(); cx.arc(x, y, RIFT_RADIUS, 0, TAU); cx.fill(); cx.strokeStyle = '#b564e4'; cx.lineWidth = 5; cx.stroke();
        for (let i = 0; i < 135; i++) {
            const k = Art.hash(i, 584, 37), a = (k % 6283) / 1000, r = 50 + ((k >>> 12) % 560);
            block(x + Math.cos(a) * r, y + Math.sin(a) * r, 2 + (i % 7 === 0 ? 2 : 0), 2, i % 8 ? '#532e68' : '#c381d4');
        }
    }
    function draw() {
        cx.save(); if (riftMode) drawRiftField(); else Art.drawWorld(cx, cam, vw, vh, seed);
        if (shake && prefs().shake !== false) cx.translate((R() - .5) * shake, (R() - .5) * shake);
        cx.translate(-Math.round(cam.x), -Math.round(cam.y)); drawPortal();
        for (const g of G) if (vis(g.x, g.y)) { block(g.x - 4, g.y - 2, 8, 4, '#29a5b0'); block(g.x - 2, g.y - 4, 4, 8, '#5af4f5'); block(g.x - 1, g.y - 1, 2, 2, '#d7ffff') }
        for (const p of PK) if (vis(p.x, p.y)) { block(p.x - 8, p.y - 7, 16, 14, '#142d35'); block(p.x - 5, p.y - 2, 10, 4, '#8bffbd'); block(p.x - 2, p.y - 5, 4, 10, '#8bffbd') }
        for (const b of B) if (vis(b.x, b.y)) { const d = b.hm ? 8 : 4; block(b.x - b.vx * .012 - d / 2, b.y - b.vy * .012 - d / 2, d, d, b.c); block(b.x - d / 2, b.y - d / 2, d, d, '#e6ffff') }
        for (const b of EB) if (vis(b.x, b.y)) { block(b.x - b.r, b.y - b.r, 2 * b.r, 2 * b.r, '#ff4d9d'); block(b.x - 2, b.y - 2, 4, 4, '#ffdae9') }
        for (const e of E) drawE(e); if (boss) drawB(); for (const p of players) drawP(p);
        for (const g of RG) { cx.globalAlpha = g.l * 2; cx.strokeStyle = g.c; cx.lineWidth = 5; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, TAU); cx.stroke() }
        for (const p of (prefs().graphics === 'low' ? FX.slice(-110) : FX)) if (vis(p.x, p.y)) { cx.globalAlpha = Math.max(0, p.l / p.m); block(p.x, p.y, Math.ceil(p.s / 2) * 2, Math.ceil(p.s / 2) * 2, p.c) }
        cx.font = 'bold 13px monospace'; cx.textAlign = 'center'; for (const f of FT) if (vis(f.x, f.y)) { cx.globalAlpha = Math.min(1, f.l * 2); cx.fillStyle = f.c; cx.fillText(f.t, Math.round(f.x), Math.round(f.y)) }
        cx.globalAlpha = 1; cx.restore();
        if (hurtF > 0) { cx.fillStyle = 'rgba(255,46,117,' + (hurtF * .22) + ')'; cx.fillRect(0, 0, vw, vh) }
    }
    function minimap() {
        const size = 200, s = size / 1800, ox = cam.x + vw / 2, oy = cam.y + vh / 2, tx = x => 100 + (x - ox) * s, ty = y => 100 + (y - oy) * s;
        mc.fillStyle = '#0a111e'; mc.fillRect(0, 0, size, size);
        for (let y = -4; y <= 4; y++)for (let x = -4; x <= 4; x++) {
            const px = (Math.floor(ox / 240) + x) * 240, py = (Math.floor(oy / 240) + y) * 240;
            mc.fillStyle = riftMode ? '#392448' : Art.district(px, py, seed).edge; mc.fillRect(tx(px) + 2, ty(py) + 2, 240 * s - 4, 240 * s - 4)
        }
        mc.fillStyle = '#ff667d'; for (const e of E) mc.fillRect(tx(e.x) - 1, ty(e.y) - 1, 2, 2);
        if (portal) { mc.fillStyle = '#db9dff'; mc.fillRect(cl(tx(portal.x), 3, 194) - 3, cl(ty(portal.y), 3, 194) - 3, 6, 6) }
        if (boss) { mc.fillStyle = '#ffb85b'; mc.fillRect(tx(boss.x) - 3, ty(boss.y) - 3, 6, 6) }
        for (const p of players) { mc.fillStyle = p.hp > 0 ? RIM[p.id] : '#78728d'; mc.fillRect(tx(p.x) - 2, ty(p.y) - 2, 5, 5) }
        mc.strokeStyle = '#d3faff88'; mc.strokeRect(tx(cam.x), ty(cam.y), vw * s, vh * s);
        mc.strokeStyle = '#64728a55'; mc.beginPath(); mc.moveTo(100, 0); mc.lineTo(100, 200); mc.moveTo(0, 100); mc.lineTo(200, 100); mc.stroke();
    }
    function hud() {
        if (fr++ % 5) return;
        const p = actor() || P, ally = players.find(a => a !== p);
        $('hpFill').style.width = p.hp / p.max * 100 + '%'; $('xpFill').style.width = cl(P.xp / P.next, 0, 1) * 100 + '%';
        const secs = T | 0; const time = (secs / 60 | 0) + ':' + String(secs % 60).padStart(2, '0'); $('tTime').textContent = time; if ($('runClock')) $('runClock').textContent = time; syncPortalHint();
        $('tWave').textContent = riftMode ? 'AGUJERO NEGRO · JEFE' : 'OLEADA ' + wave; $('tEn').textContent = 'Enemigos: ' + E.length;
        $('sHp').textContent = Math.ceil(p.hp) + '/' + p.max; $('sLvl').textContent = P.lvl; $('sScore').textContent = score;
        $('aDash').textContent = p.dashCd > 0 ? p.dashCd.toFixed(1) + 's' : 'LISTO'; $('aX').textContent = p.xCd > 0 ? p.xCd.toFixed(1) + 's' : 'LISTO';
        if (ally) { $('allyState').textContent = ally.hp > 0 ? 'P' + (ally.id + 1) + ' · ' + Math.ceil(ally.hp) + '/' + ally.max + ' HP' : 'P' + (ally.id + 1) + ' CAÍDO · ACÉRCATE'; $('allyFill').style.width = (ally.hp > 0 ? 100 * ally.hp / ally.max : 50 * ally.revive) + '%'; $('allyAbilities').textContent = ally.hp > 0 ? 'DASH ' + (ally.dashCd > 0 ? ally.dashCd.toFixed(1) + 's' : 'LISTO') + ' · NOVA ' + (ally.xCd > 0 ? ally.xCd.toFixed(1) + 's' : 'LISTA') : 'REANIMACIÓN · ' + Math.round(ally.revive * 50) + '%' }
        if (boss) $('bossFill').style.width = Math.max(0, boss.hp / boss.max * 100) + '%';
        $('sectorXY').textContent = Math.floor(p.x / Art.CELL) + ' : ' + Math.floor(p.y / Art.CELL); minimap()
    }
    // Keep network simulation running if the host browser is in a background tab.
    function stopHostClock() { if (hostTimer) { clearInterval(hostTimer); hostTimer = 0 } }
    function startHostClock(id) {
        stopHostClock(); let previous = performance.now(), carry = 0;
        hostTimer = setInterval(() => {
            if (id !== run || !hosting() || st === 'ended') { stopHostClock(); return }
            const now = performance.now(), elapsed = cl((now - previous) / 1000, 0, .25); previous = now;
            if (st === 'playing' && !paused) { carry += elapsed; while (carry >= 1 / 60 && st === 'playing' && !paused) { update(1 / 60); carry -= 1 / 60 } }
            else carry = 0;
            if (st !== 'ended' && now >= replicateAt) { replicateAt = now + 45; sendSnapshot() }
        }, 1000 / 30);
    }
    function loop(now, id) {
        if (id !== run || st === 'menu' || st === 'ended') return;
        const dt = cl((now - last) / 1000, 0, .033); last = now;
        if (!guests() && !hosting() && st === 'playing' && !paused) update(dt);

        if (guests() && now >= replicateAt) { replicateAt = now + 50; sendInput() }
        if (st === 'menu' || st === 'ended') return;
        centerCam(false, dt); draw(); hud(); requestAnimationFrame(n => loop(n, id));
    }
    function finish(w) { if (st === 'ended') return; stopHostClock(); st = 'ended'; $('retryBtn').firstChild.textContent = hosting() || guests() ? 'VOLVER A LA SALA ' : 'VOLVER A DESPLEGAR '; best = Math.max(best, score); try { localStorage.setItem(BK, best) } catch (_) { } $('endEyebrow').textContent = w ? 'SEÑAL RESTABLECIDA' : 'SEÑAL PERDIDA'; $('endTitle').innerHTML = w ? 'SEÑAL<br><em>RECUPERADA</em>' : 'MISIÓN<br><em>FALLIDA</em>'; $('endText').textContent = w ? 'La nave vuelve con el botín del vacío.' : `Caíste en la oleada ${wave}. Rupturas superadas: ${riftWins}.`; $('finalScore').textContent = String(score).padStart(6, '0'); $('finalBest').textContent = String(best).padStart(6, '0'); $('finalKills').textContent = String(kills).padStart(2, '0'); show('end'); try { Promise.resolve(window.NeonHangar?.recordRun?.({ time: Math.floor(T), score, kills, rifts: riftWins, mode: personalMode() })).catch(console.error) } catch (e) { console.error(e) } if (hosting()) sendSnapshot(w) }
    function activate(p, skill) {
        if (!p || p.hp <= 0 || st !== 'playing' || paused) return;
        if (skill === 'dash' && p.dashCd <= 0) { p.dash = .18; p.dashCd = 2.4; p.inv = Math.max(p.inv, .3); fx(p.x, p.y, RIM[p.id], 16, 130); tone(240, .12, 'sawtooth') }
        if (skill === 'nova' && p.xCd <= 0) { p.xCd = 8; RG.push({ x: p.x, y: p.y, r: 0, max: 340, l: .5, c: '#ffcf6a' }); for (const t of E) if (hyp(t.x - p.x, t.y - p.y) < 340) dmg(t, 14 * p.dmg); if (boss && hyp(boss.x - p.x, boss.y - p.y) < 340 + boss.r) dmg(boss, 40 * p.dmg); for (let i = EB.length - 1; i >= 0; i--)if (hyp(EB[i].x - p.x, EB[i].y - p.y) < 350) EB.splice(i, 1); shake = 16; sfx('boom') }
    }
    let net = null, netGuestLoadout = {}, guestActions = { dash: 0, nova: 0, pick: 0 }, hostActions = { dash: 0, nova: 0, pick: 0 };
    const actionCodes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const netChoice = () => $('networkTransport')?.value === 'cloud' ? 'cloud' : 'lan';
    const netClient = () => netChoice() === 'cloud' ? window.NeonCloud : window.NeonNet;
    function lobbyText(t) { $('netStatus').textContent = t }
    function updateLobby(info) {
        if (!net || !info) return;
        $('roomToken').textContent = net.code;
        $('netLaunch').disabled = !net.isHost || !info.host || !info.guest;
        if (!net.isHost && info.host && info.guest) net.send({ type: 'input', keys: [], loadout: upgrades() });
        if (mode === 'host' || mode === 'guest') {
            const ready = !!(info.host && info.guest);
            if (st === 'playing' || st === 'levelup') {
                if (ready) netWasActive = true;
                else if (netWasActive) { remoteKeys = {}; hostActions = { dash: 0, nova: 0, pick: 0 }; if (hosting()) setPause(true); bn(hosting() ? 'COMPAÑERO DESCONECTADO · ESC PARA SEGUIR' : 'ANFITRIÓN DESCONECTADO'); netWasActive = false }
            }
        }
        if (!$('netLobby').open) return;
        lobbyText(net.isHost ? (info.guest ? 'Compañero conectado. Todo listo.' : 'Comparte el código y la dirección del servidor.') : (info.host ? 'Esperando a que el anfitrión inicie la partida.' : 'Esperando conexión con el anfitrión.'));
    }
    function showCode() {
        $('roomCard').classList.remove('hidden'); $('roomToken').textContent = net.code;
        $('roomURL').textContent = location.origin; $('roomURL').href = location.origin;
        const hint = $('roomShareHint'); if (hint) hint.firstChild.textContent = net.transport === 'cloud' ? 'Comparte el código y esta dirección: ' : 'En otro PC usa la dirección «En la red local» de la terminal. Este PC: ';
        $('netLaunch').classList.toggle('hidden', !net.isHost);
    }
    function openLobby() {
        if (net) net.close(); net = null; netGuestLoadout = {}; mode = 'solo'; hostActions = { dash: 0, nova: 0, pick: 0 }; guestActions = { dash: 0, nova: 0, pick: 0 };
        if (st === 'ended') backToMenu();
        $('roomCard').classList.add('hidden'); $('netLaunch').disabled = true;
        const chooser = $('networkTransport'), cloud = window.NeonCloud?.status?.();
        if (chooser && !chooser.dataset.chosen && connected() && !cloud?.lan && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) chooser.value = 'cloud';
        syncNetChooser(); if (!$('netLobby').open) $('netLobby').showModal();
    }
    function syncNetChooser() {
        const online = netChoice() === 'cloud', cloud = window.NeonCloud?.status?.();
        const size = online ? 6 : 5, input = $('roomCode'); input.maxLength = size; input.placeholder = 'ABCDEF'.slice(0, size);
        const ready = connected() && !!netClient()?.open && (online ? cloud?.configured && cloud?.signedIn : true);
        $('netCreate').disabled = $('netJoin').disabled = !ready;
        if (!connected()) { lobbyText('Para jugar en red, ejecuta «npm start» y abre http://localhost:3000.'); return }
        if (online && !cloud?.configured) { lobbyText('El cooperativo por Internet necesita que se configure Supabase.'); return }
        if (online && !cloud?.signedIn) { lobbyText('Inicia sesión como piloto desde el hangar para jugar por Internet.'); return }
        if (!online && !cloud?.lan && /\.vercel\.app$/i.test(location.hostname)) { lobbyText('Para jugar en LAN, abre el juego desde el servidor local con «npm start».'); $('netCreate').disabled = $('netJoin').disabled = true; return }
        if (!ready) { lobbyText('La conexión elegida no está configurada.'); return }
        lobbyText(online ? 'Crea una sala por Internet o únete con el código.' : 'Crea una sala en la misma red o únete con el código.');
    }
    window.addEventListener('neon:account', () => { if ($('netLobby').open && !net && !$('networkTransport').disabled) syncNetChooser() });
    $('networkTransport')?.addEventListener('change', () => { $('networkTransport').dataset.chosen = '1'; if (net) net.close(); net = null; netGuestLoadout = {}; $('roomCard').classList.add('hidden'); $('netLaunch').disabled = true; syncNetChooser() });
    async function requestRoom(code) {
        if (!netClient()?.open) return;
        if (net) net.close(); net = null; netGuestLoadout = {};
        const transport = netChoice(), selector = $('networkTransport'); selector.disabled = true;
        $('netCreate').disabled = $('netJoin').disabled = true; lobbyText('Conectando…');
        try {
            const conn = await netClient().open(code, { lobby: updateLobby, packet: onPacket, error: () => lobbyText('Intentando recuperar la conexión…') });
            if (!$('netLobby').open) { conn.close(); return } net = Object.assign({}, conn, { transport }); showCode(); lobbyText(conn.isHost ? 'Sala lista. Comparte el código.' : 'Conectado. Esperando al anfitrión.');
        } catch (e) { lobbyText(e.message || 'No se pudo conectar al servidor.') }
        finally { selector.disabled = false; $('netCreate').disabled = $('netJoin').disabled = false }
    }
    $('networkBtn').onclick = openLobby;
    $('netCreate').onclick = () => requestRoom();
    $('joinForm').onsubmit = e => { e.preventDefault(); const code = $('roomCode').value.trim().toUpperCase(); const size = netChoice() === 'cloud' ? 6 : 5; if (new RegExp('^[A-Z0-9]{' + size + '}$').test(code)) requestRoom(code); else lobbyText('Introduce un código válido de ' + size + ' caracteres.') };
    $('netClose').onclick = () => $('netLobby').close();
    $('netLobby').addEventListener('close', () => { if (net && st === 'menu') { net.close(); net = null } });
    $('netLaunch').onclick = () => {
        if (!net?.isHost || $('netLaunch').disabled) return;
        start('host', undefined, netGuestLoadout); netWasActive = true; $('netLobby').close(); sendSnapshot()
    };
    function sendInput() {
        if (!net || !guests()) return;
        net.send({ type: 'input', keys: mapControls().filter(k => k && keys[k]), ...guestActions, ...(T < 1.6 ? { loadout: upgrades() } : {}) });
    }
    function sendSnapshot(w) {
        if (!net?.isHost) return;
        net.send({ type: 'state', seed, st, w: typeof w === 'boolean' ? w : st === 'ended' ? $('endEyebrow').textContent === 'SEÑAL RESTABLECIDA' : null, paused, T, wave, kills, score, riftMode, portal, mainTime, riftWins, rewarding, pickSerial, arenaLeft: arena ? Math.max(0, Math.ceil(RIFT_TIME - (T - arena.at))) : 0, players, E, B: B.map(({ x, y, vx, vy, c, hm }) => ({ x, y, vx, vy, c, hm })), EB, G, PK, FX, FT, RG, boss, opts: opts.map(o => o.i) }, st === 'ended');
    }
    function guestUpgrade(ids) {
        const m = $('lvlMenu'), available = Array.isArray(ids) ? ids.map(i => rewards[i]).filter(Boolean) : [];
        m.innerHTML = '<h3>' + (rewarding ? 'BOTÍN DEL VACÍO' : '¡NIVEL ' + P.lvl + '!') + '</h3><div>' + available.map((o, i) => '<button data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><b>' + o.n + '</b><small>' + o.d + '</small></button>').join('') + '</div>';
        m.classList.remove('hidden'); m.onclick = e => { const b = e.target.closest('button'); if (b) pickRemote(+b.dataset.i) };
    }
    function pickRemote(i) { if (!guests() || st !== 'levelup' || !Number.isInteger(i) || i < 0 || i > 2) return; guestActions.pick++; guestActions.choice = i; guestActions.level = pickSerial; sendInput() }
    function onPacket(s) {
        if (!net || !s) return;
        if (s.type === 'input' && net.isHost) {
            if (s.loadout && typeof s.loadout === 'object') {
                netGuestLoadout = s.loadout;
                if (hosting() && T < 2 && players[1]) { const p = players[1], set = makePlayer(1, s.loadout); const ratio = p.hp / p.max; Object.assign(p, { skin: set.skin, hp: set.max * ratio, max: set.max, dmg: set.dmg, speed: set.speed }) }
            }
            if (!hosting()) return;
            remoteKeys = {}; for (const k of Array.isArray(s.keys) ? s.keys : []) if (actionCodes.includes(k)) remoteKeys[k] = true;
            for (const a of ['dash', 'nova', 'pick']) if (Number.isSafeInteger(s[a]) && s[a] > hostActions[a]) {
                hostActions[a] = s[a]; if (a === 'pick') { if (s.level === pickSerial) pickLv(s.choice) } else activate(players[1], a)
            }
            return;
        }
        if (s.type !== 'state' || net.isHost || !Array.isArray(s.players) || s.players.length !== 2) return;
        const initial = !guests() || st === 'menu';
        if (initial) { start('guest', s.seed); netWasActive = true; $('netLobby').close() }
        const old = remoteBrief;
        seed = s.seed; T = s.T; wave = s.wave; kills = s.kills; score = s.score; riftMode = !!s.riftMode; portal = s.portal; mainTime = s.mainTime; riftWins = s.riftWins || 0; rewarding = !!s.rewarding; pickSerial = s.pickSerial || 0; arenaLeft = s.arenaLeft || 0;
        players = s.players; P = players[0]; E = s.E; B = s.B; EB = s.EB; G = s.G; PK = s.PK; FX = s.FX; FT = s.FT; RG = s.RG; boss = s.boss;
        if (initial || old?.rift !== riftMode) centerCam(true);
        if (old?.rift !== riftMode && riftMode) bn('ENTRANDO EN LA RUPTURA'); else if (old?.rift && !riftMode && s.st !== 'levelup') bn('VUELTA A LA RUN · SIN RECOMPENSA');
        if (boss) { $('bossBar').classList.remove('hidden'); $('bossName').textContent = boss.nm } else $('bossBar').classList.add('hidden');
        if (!old || old.wave !== wave) bn('OLEADA ' + wave);
        if (!old?.portal && portal) bn('AGUJERO NEGRO DETECTADO · SIGUE LA FLECHA');
        if (old && old.hp > actor().hp) { hurtF = .8; shake = 7; sfx('hurt') }
        if (!old || old.paused !== s.paused) { if (s.paused) bn('EL ANFITRIÓN HA PAUSADO LA PARTIDA'); else if (old?.paused) bn('PARTIDA REANUDADA') }
        if (s.st === 'ended') { finish(!!s.w); return }
        st = s.st; paused = s.paused;
        if (st === 'levelup') {
            if (!old || old.st !== 'levelup' || old.pickSerial !== pickSerial) guestUpgrade(s.opts)
        } else $('lvlMenu').classList.add('hidden');
        remoteBrief = { wave, paused: s.paused, hp: actor().hp, pickSerial, rift: riftMode, portal: !!portal, st };
        hurtF = Math.max(0, hurtF - .11); shake = Math.max(0, shake - 1.6);
    }
    window.addEventListener('keydown', e => {
        if (st === 'menu' || st === 'ended' || e.target?.matches?.('input,textarea')) return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) || (e.code === 'Enter' && mode === 'local' && st === 'playing')) e.preventDefault();
        keys[e.code] = true;
        if (e.code === 'Escape' && st === 'playing' && !e.repeat) { if (guests()) { bn('SOLO EL ANFITRIÓN PUEDE PAUSAR'); return } setPause(!paused); return }
        if (st === 'levelup' && /^Digit[1-3]$/.test(e.code)) { const i = +e.code[5] - 1; if (guests()) pickRemote(i); else pickLv(i); return }
        if (st !== 'playing' || paused || e.repeat) return;
        const a = e.code === 'Space' ? 'dash' : e.code === 'KeyX' ? 'nova' : null;
        if (guests()) { const allowed = mapControls().filter(Boolean); if (a) { guestActions[a]++; sendInput() } else if (allowed.includes(e.code)) sendInput(); return }
        if (a) activate(players[0], a);
        if (mode === 'local' && players[1]) {
            if (e.code === 'ShiftRight') activate(players[1], 'dash');
            if (e.code === 'Enter') activate(players[1], 'nova');
        }
    });
    window.addEventListener('keyup', e => { delete keys[e.code]; if (guests() && actionCodes.includes(e.code)) sendInput() });
    const resetInput = () => { keys = {}; if (guests()) sendInput(); else if (mode !== 'host' && st === 'playing') setPause(true) };
    window.addEventListener('blur', resetInput);
    document.addEventListener('visibilitychange', () => { if (document.hidden) resetInput() });
})();
