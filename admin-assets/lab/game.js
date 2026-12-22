(() => {
    'use strict';
    const $ = i => document.getElementById(i), cv = $('gameCanvas'), cx = cv.getContext('2d'), SC = { menu: $('menu'), game: $('game'), end: $('endScreen') }, BK = 'neonSurvivorBest', Art = window.NeonArt, Skills = window.NeonSkills, Foes = window.NeonEnemies, TAU = Math.PI * 2, R = Math.random, hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const privateAdminBuild = true;
    const adminLocal = privateAdminBuild && window.NeonAdminLocal === true && window.NeonAdminHosted === true && location.pathname === '/admin/lab';
    let adminGalaxy = null;
    const finalStart = Foes.finalStart;
    const BaseWorld = window.NeonWorld || Art;
    let World = BaseWorld;
    let galaxy = 'milky-way', practiceGalaxy = false, campaignOwner = null, campaignRunId = null;
    const andromeda = () => galaxy === 'andromeda';
    const expedition = () => window.NeonExpeditions?.catalog?.[galaxy] || null;
    const campaignGalaxy = () => andromeda() || !!expedition();
    let expCombat=null, expEncounter=null, expDefeatedAt=null, expMinis=new Set(), expArenaTime=0;
    const expName=()=>expedition()?.name || 'Andrómeda';
    const andCombat = () => expCombat || window.NeonAndromedaCombat;
    const expeditionMinis = new Set();
    let andromedaObjects = null;
    const miniZones = {magnetic:'magnetic-warden',ionized:'ion-nest'};
    const sandboxRun = () => privateAdminBuild || campaignGalaxy() || stellarPractice();
    const WaveRift = window.NeonWaveRift;
    let waveRift = WaveRift?.empty(), waveRiftRemaining = 0;
    const RIFT_TIME = 90, RIFT_RADIUS = 620, RIFT_EVERY = 185, RIFT_MIN_GAP = 120;
    let drawPrefs = null;
    const prefs = () => drawPrefs || window.NeonHangar?.settings?.() || {};
    const Wire = window.NeonWire;
    const wirePacker = Wire?.makePacker(), wireMotion = Wire?.makeMotion();
    let netKeysSignature = '', lastInputSent = -Infinity, guestFrameAt = null, guestFrameTime = 0;
    let hostPrevious = null, hostCarry = 0;
    const upgrades = () => window.NeonHangar?.loadout?.() || {};
    const personalMode = () => mode === 'host' || mode === 'guest' ? (net?.transport === 'cloud' ? 'cloud' : 'lan') : mode;
    let portal = null, arena = null, riftMode = false, riftWins = 0, mainTime = 0, nextPortalAt = RIFT_EVERY, nextPortalLevel = 7, portalGateAt = RIFT_MIN_GAP, rewarding = false, pickSerial = 0, arenaLeft = 0, riftPhase = '', world = null, finalStarted = false;
    let eternityDefeatedAt = null, finalReturn = [], endless = false, endlessWave = 0;
    let abandonedRun = false, guestInspect = false;
    let continuation = null;
    let best = 0; try { best = +localStorage.getItem(BK) || 0 } catch (_) { }
    let st = 'menu', paused = false, P, players = [], mode = 'solo', seed = 0, run = 0, remoteBrief = null, replicateAt = 0, remoteKeys = {}, netWasActive = false, sector = '', hostTimer = 0, E, B, EB, G, PK, FX, FT, RG, keys = {}, T = 0, last = 0, wave, waveT, kills, score, boss, spawnT, shake, cam = { x: 0, y: 0 }, vw = 900, vh = 500, fr = 0, au = null, opts = [], hurtF = 0;
    let waveSpawnPacks = 0;
    const show = w => { Object.values(SC).forEach(s => s.classList.add('hidden')); SC[w].classList.remove('hidden') };
    function resize() { const r = cv.getBoundingClientRect(); vw = r.width || 900; vh = r.height || 500; const scale = prefs().graphics === 'low' ? .52 : Math.min(Math.max(1, (window.devicePixelRatio || 1) * .85), 1.35, Math.sqrt(2500000 / (vw * vh))); cv.width = Math.max(1, Math.round(vw * scale)); cv.height = Math.max(1, Math.round(vh * scale)); cx.setTransform(cv.width / vw, 0, 0, cv.height / vh, 0, 0); cx.imageSmoothingEnabled = false }
    new ResizeObserver(resize).observe(cv);
    const connected = () => location.protocol === 'http:' || location.protocol === 'https:';
    const guests = () => mode === 'guest'; const hosting = () => mode === 'host';
    const actor = () => guests() ? players.find(p => p.id === (net?.slot ?? 1)) : players[0];
    const active = () => players.filter(p => p.hp > 0 && !p.offline);
    const crewCount = () => Foes.crewSize(players.filter(p => !p.offline).length);
    const crewLevel = () => Math.max(1, ...players.filter(p => !p.offline).map(p => p.lvl));
    function closestPlayer(x, y) { let chosen = null, d = Infinity; for (const p of players) { if (p.hp <= 0 || p.offline) continue; const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; chosen = p } } return chosen }
    const Pilots = window.NeonPilots;
    function makePlayer(id, provided = {}) { const pilotClass = Pilots?.normalize(provided.pilotClass) || 'explorer', base = window.NeonSuits.startingStats(provided, campaignGalaxy() && !practiceGalaxy ? (window.NeonCampaign?.rankCap?.(galaxy)||10) : 5), spec = Pilots?.stats(base,pilotClass,provided) || base, slots = Skills.create(), skillExclusions = Skills.normalizeExclusions?.(provided.skillExclusions,pilotClass) || [null, null]; const opening = Pilots?.initialSkills(provided.starter,pilotClass,skillExclusions) || (Array.isArray(provided.starter) ? provided.starter.slice(0,2) : []); opening.forEach((skill,index) => { if (skill && !skillExclusions.includes(skill)) Skills.acquire(slots,skill,index); }); return { id, pilotClass, pilotLook:window.NeonSuits?.normalizePilotLook?.(pilotClass,provided.pilotLook), ...spec, skillExclusions, suit: window.NeonSuits?.normalize(provided.suit, provided.skin), skin: Object.hasOwn(window.NeonSuits.colours, provided.skin) ? provided.skin : 'default', x: 96 + id * 44, y: 96, r: 13, hp: spec.max, lvl: 1, xp: 0, next: Skills.xpForLevel(1), runUpgrades: {}, eternityDamage: 0, combat: { damageDealt: 0, damageTaken: 0, shotsFired: 0, skillsUsed: 0, echoKills: 0 }, baseStats: { ...spec }, inv: 0, dash: 0, slots, shield: 0, shieldTime: 0, phaseTime: 0, phaseBurst: false, aim: 0, shoot: 0, rate: 1, multi: 1, pierce: 0, mag: spec.mag || 95, weapon: Ships.normalizeWeapon(provided.weapon), campaignWeapon: campaignGalaxy() && !practiceGalaxy ? (provided.campaignWeapon || null) : null, expeditionWeapon:null, expeditionOutfit:provided.campaignOutfit || provided.expeditionOutfit || null, autoSkill: provided.autoSkill === true, burstLeft: 0, corrosion: null, orbs: 0, orbA: 0, fusion: false, pulse: 0, pulseT: 2, miss: 0, missT: 1, revive: 0, moving: false, dirX: 1, dirY: 0 } }
    const moves = {
        solo: ['KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft', 'KeyS', 'ArrowDown', 'KeyW', 'ArrowUp'],
        p1: ['KeyD', null, 'KeyA', null, 'KeyS', null, 'KeyW', null],
        p2: ['ArrowRight', null, 'ArrowLeft', null, 'ArrowDown', null, 'ArrowUp', null]
    };
    const battleSolid = (x, y, r) => expEncounter ? expArenaSolid(x,y,r) : finalStarted ? World.skySolid(x, y, r) : riftMode ? hyp(x, y) + r > RIFT_RADIUS : World.solid(x, y, r, seed) || !!andromedaObjects?.solid(x,y,r);
    // Velocities are authoritative host state, also used to draw the thrusters on guests.
    // Exponential steering keeps the amount of drift stable across frame rates.
    function glide(body, tx, ty, dt, response) {
        const blend = -Math.expm1(-dt * response);
        const vx = body.flightX || 0, vy = body.flightY || 0;
        body.flightX = vx + (tx - vx) * blend;
        body.flightY = vy + (ty - vy) * blend;
        if (!tx && Math.abs(body.flightX) < 1) body.flightX = 0;
        if (!ty && Math.abs(body.flightY) < 1) body.flightY = 0;
        body.x += body.flightX * dt;
        body.y += body.flightY * dt;
    }
    function clearFlight(body) { body.flightX = 0; body.flightY = 0; body.moving = false; }
    function resolveBattle(p) { if(expEncounter){expArenaResolve(p);return;} if (finalStarted) World.resolveSky(p); else if (riftMode) boundArena(p); else { World.resolve(p, seed); if(andromedaObjects){andromedaObjects.resolve(p);World.resolve(p,seed);} } }
    function centerCam(immediate = false, dt = .016) {
        const a = actor(); if (!a) return;
        const b = mode === 'local' && players[1];
        const pair = b && players[0].hp > 0 && b.hp > 0;
        const target = pair ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a.hp > 0 ? a : active()[0] || a;
        const smooth = immediate ? 1 : 1 - Math.exp(-13 * dt);
        // Frame the boss and the crew on arrival, then drift back to the usual follow camera.
        const reveal = finalStarted && boss?.final ? .52 * cl((3.1 - boss.t) / 1.6, 0, 1) : 0;
        const focusX = target.x + (boss?.x - target.x || 0) * reveal;
        const focusY = target.y + (boss?.y - target.y || 0) * reveal;
        cam.x += (focusX - vw / 2 - cam.x) * smooth; cam.y += (focusY - vh / 2 - cam.y) * smooth;
        const d = expEncounter ? {name:expEncounter.label,light:'#b3f8f2'} : finalStarted ? { name: 'ESPEJO CELESTE', light: '#dff7ff' } : riftMode ? { name: 'DIMENSIÓN VACÍA', light: '#f6b2ff' } : World.district(target.x, target.y, seed);
        if (d.name !== sector) { sector = d.name; SC.game.classList.toggle('celestial-arena', finalStarted); $('district').textContent = sector; $('district').style.color = d.light }
    }
    function setModeUI() {
        const labels = { solo: campaignGalaxy() ? (practiceGalaxy ? 'PRUEBA DE VUELO' : 'CAMPAÑA · '+expName().toUpperCase()) : 'EN SOLITARIO', local: 'COOPERATIVO LOCAL', host: 'COOPERATIVO EN RED', guest: 'COOPERATIVO EN RED' };
        $('runMode').textContent = labels[mode];
        $('controlsRun').textContent = mode === 'local' ? 'P1: WASD · 1–4 / P2: FLECHAS · 7–0 O NUMPAD 1–4' : 'WASD / FLECHAS · HABILIDADES 1–4';
        $('coopHud').classList.toggle('hidden', mode === 'solo'); $('leaveNet').classList.toggle('hidden', !guests());
    }
    function tone(f, d = .08, ty = 'sine', v = .03) { if (!au || prefs().sound === false) return; const o = au.createOscillator(), g = au.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, au.currentTime); g.gain.exponentialRampToValueAtTime(.0001, au.currentTime + d); o.connect(g); g.connect(au.destination); o.start(); o.stop(au.currentTime + d) }
    const sfx = k => ({ shot: () => tone(520, .05, 'sawtooth', .01), hit: () => tone(170, .05, 'square', .015), boom: () => { tone(100, .2, 'sawtooth', .04); tone(48, .25, 'triangle', .04) }, hurt: () => tone(90, .25, 'sawtooth', .05), lvl: () => { tone(523, .15); tone(784, .25, 'sine', .03) } })[k]?.();
    window.addEventListener('neon:settings', resize);
    const bn = t => { const e = $('levelBanner'); e.textContent = t; e.classList.add('show'); clearTimeout(bn.t); bn.t = setTimeout(() => e.classList.remove('show'), e.dataset.kind === 'portal' ? 3500 : 2400) };
    function spawn(t, around, anchor, reinforcement = false) {
        const combat = campaignGalaxy() ? andCombat() : null;
        if (riftMode || !Foes.catalog[t] && !combat?.catalog?.[t]) return;
        const list = anchor ? null : active(), p = around || anchor || (list.length ? list[(R() * list.length) | 0] : P), angle = R() * TAU;
        const d = around ? 170 + R() * 110 : cl(Math.max(vw, vh) * .59 + 55, 570, 900);
        const { unlock, weight, ...s } = combat?.catalog?.[t] ? combat.stats(t,wave,mainTime) : Foes.stats(t,wave,mainTime);
        const u = { x: p.x + Math.cos(angle) * d, y: p.y + Math.sin(angle) * d, r: s.r }; resolveBattle(u);
        E.push({ ...s, x: u.x, y: u.y, t, hit: 0, cd: 0, atk: 1 + R() * 1.5, ph: R() * 6, ...(reinforcement ? { reinforcement: true } : {}) });
    }
    const UPS = [
        { n: 'CAÑÓN PESADO', iconId: 'cannon', d: '+18% del daño inicial.', f: () => P.dmg += .18 * P.baseStats.dmg },
        { n: 'GATILLO NEURAL', iconId: 'trigger', d: '+15% de cadencia base acumulable.', f: () => { const n = (P.runUpgrades.rate || 0) + 1; P.runUpgrades.rate = n; P.rate = 1 / (1 + n * .15) } },
        { n: 'PROPULSORES', iconId: 'engine', d: '+8% de la velocidad inicial.', f: () => P.speed += .08 * P.baseStats.speed },
        { n: 'TRAJE DE SUPERVIVENCIA', iconId: 'suit', d: '+15% de vida máxima inicial y cura esa cantidad.', f: () => { const bonus = Math.max(1, Math.round(P.baseStats.max * .15)); P.max += bonus; P.hp = Math.min(P.max, P.hp + bonus) } },
        { n: 'IMÁN DE DATOS', iconId: 'magnet', d: '+20% del alcance de imán inicial.', f: () => P.mag += .2 * (P.baseStats.mag || 95) },
        { n: 'NANO-REGEN', iconId: 'regen', d: '+0,6 HP/s de regeneración.', f: () => P.regen += .6 },
        { n: 'CASCO REFORZADO', iconId: 'helmet', describe: p => { const next = helmetArmor(p); return 'Protección ' + (p.armor * 100).toFixed(1) + '% → ' + (next * 100).toFixed(1) + '% · reduce un 8% del daño restante.' }, f: () => { P.armor = helmetArmor(P); P.runUpgrades.armor = (P.runUpgrades.armor || 0) + 1 } },
        { n: 'NÚCLEO DE RECARGA', iconId: 'recharge', d: '+8% de la tasa de recarga inicial · mínimo 2 s por habilidad.', f: () => { const n = (P.runUpgrades.cooldown || 0) + 1; P.runUpgrades.cooldown = n; P.cooldownMod = P.baseStats.cooldownMod / ((1 + n * .08) * (P.riftRecharge ? 1.25 : 1)) } },
        { n: 'APRENDIZAJE TÁCTICO', iconId: 'xp', d: '+10% de la experiencia inicial ganada.', f: () => P.xpGain += .1 * (P.baseStats.xpGain || 1) }
    ];
    const WEAPON_UPS = [
        { n: 'DISPARO MÚLTIPLE', iconId: 'multishot', d: '+1 línea de disparo del arma principal · hasta 3.', allowed: p => p.multi < 3, f: () => P.multi++ },
        { n: 'MUNICIÓN PERFORANTE', iconId: 'piercing', d: 'Los disparos principales atraviesan 1 enemigo más · hasta +3.', allowed: p => p.pierce < 3, f: () => P.pierce++ },
        { n: 'ACELERADOR DE PROYECTILES', iconId: 'accelerator', d: '+15% de velocidad de proyectil base y más alcance · hasta +45%.', allowed: p => (p.runUpgrades.velocity || 0) < 3, f: () => P.runUpgrades.velocity = (P.runUpgrades.velocity || 0) + 1 }
    ];
    const helmetArmor = p => Math.min(1 - Number.EPSILON, 1 - (1 - p.baseStats.armor) * .92 ** ((p.runUpgrades.armor || 0) + 1));
    const RIFT_UPS = [
        { n: 'COLMILLO ORBITAL', iconId: 'fang', d: '+2 orbes anclados al traje', f: () => P.orbs = Math.min(12, P.orbs + 2) },
        { n: 'FUSIÓN: ORBE NOVA', iconId: 'orbNova', d: 'Fusiona órbita y pulso: los orbes lanzan ondas al golpear', f: () => { P.orbs = Math.max(1, P.orbs); P.fusion = true } },
        { n: 'NÚCLEO DEL VACÍO', iconId: 'core', d: '+35% daño, +20 vida máxima y regeneración', f: () => { P.dmg *= 1.35; P.max += 20; P.hp = Math.min(P.max, P.hp + 20); P.regen += .75 } }
    ];
    const skillRewards = Object.fromEntries(Object.entries(Skills.catalog).map(([id, sk]) => [id, {
        new: { n: sk.name, icon: sk.icon, skill: id, d: 'Nueva habilidad · ' + sk.desc, f: () => Skills.acquire(P.slots, id) },
        rank: { n: sk.name, skill: id, nextRank: p => Skills.rank(p.slots.find(s => s?.ids.includes(id)), id) + 1, describe: p => {
            const slot = p.slots.find(s => s?.ids.includes(id)), next = Skills.rank(slot,id) + 1;
            const before = Skills.cooldown([id], slot.ranks, p.cooldownMod), after = Skills.cooldown([id], { ...slot.ranks, [id]: next }, p.cooldownMod);
            const power = 'Potencia +' + Math.round(100 * (Skills.power(next) / Skills.power(next - 1) - 1)) + '%';
            return power + (after < before ? ' · Recarga ' + before.toFixed(1) + ' → ' + after.toFixed(1) + ' s' : ' · Recarga ' + after.toFixed(1) + ' s');
        }, f: () => Skills.upgrade(P.slots, id) }
    }]));
    UPS.push({ n: 'BOTIQUÍN ESTELAR', iconId: 'medkit', d: 'Recupera 45 PV al instante.', f: () => P.hp = Math.min(P.max, P.hp + 45) });
    const iconUrl = id => window.NeonAbilityArt?.uri(id) || '';
    // Share the exact upgrade sprite and its cache with the live flight instruments.
    for (const img of document.querySelectorAll?.('[data-telemetry-icon]') || []) {
        const url = iconUrl(img.dataset.telemetryIcon);
        if (url) img.src = url;
    }
    function iconMarkup(ids) {
        return ids.map(id => { const url = iconUrl(id); return url ? '<span class="pixel-icon-cell"><img alt="" decoding="async" src="' + url + '"></span>' : '<span class="pixel-icon-cell" aria-hidden="true"></span>' }).join('');
    }
    const fuseMenu = { n: 'FUSIONAR HABILIDADES', d: 'Combina habilidades en una ranura. Conservas sus rangos y liberas espacio.', iconId: 'combine', fusion: 'menu' };
    const fuseBack = { n: 'VOLVER AL BOTÍN', d: 'Aún no has fusionado nada.', iconId: 'back', fusion: 'back' };
    const fuseRewards = [];
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) fuseRewards.push({
        n: 'RANURAS ' + (a + 1) + ' + ' + (b + 1), fusion: 'pair', a, b,
        art: p => [...p.slots[a].ids, ...p.slots[b].ids],
        describe: p => Skills.label(p.slots[a]) + ' + ' + Skills.label(p.slots[b]) + ' · conserva los rangos',
        allowed: p => Skills.canFuse(p.slots, a, b), f: () => Skills.fusePilot(P, a, b)
    });
    const firstFusionCards = Array.from({ length: 4 }, (_, a) => ({
        n: 'RANURA ' + (a + 1), fusion: 'first', next: a,
        art: p => p.slots[a]?.ids || [], describe: p => Skills.label(p.slots[a])
    }));
    const secondFusionCards = fuseRewards.flatMap(pair => [pair.a, pair.b].map(first => {
        const second = pair.a === first ? pair.b : pair.a;
        return { ...pair, n: 'RANURA ' + (second + 1), fusion: 'second', first, second,
            art: p => p.slots[second]?.ids || [], describe: p => Skills.label(p.slots[second]),
            f: () => Skills.fusePilot(P, first, second) };
    }));
    const addFusionCards = fuseRewards.flatMap(pair => [pair.a, pair.b].map(group => {
        const single = pair.a === group ? pair.b : pair.a;
        return { ...pair, n: 'AÑADIR RANURA ' + (single + 1), fusion: 'add', group, single,
            art: p => p.slots[single]?.ids || [], describe: p => Skills.label(p.slots[single]) + ' → ranura ' + (group + 1),
            f: () => Skills.fusePilot(P, group, single) };
    }));
    const fuseNew = { n: 'CREAR OTRA FUSIÓN', d: 'Elige dos habilidades sueltas y crea un grupo independiente.', iconId: 'combine', fusion: 'new', next: 'new' };
    const isFusionCard = o => ['pair', 'first', 'second', 'add', 'new'].includes(o.fusion);
    function fusionChoices(p, step) {
        const slots = p.slots, group = Skills.autoFusionSlot(p);
        const singles = slots.flatMap((slot, i) => slot && !Skills.isFused(slot) ? [i] : []);
        if (Number.isInteger(step)) return [...secondFusionCards.filter(o => o.first === step && singles.includes(o.second) && o.allowed(p)), fuseBack];
        const first = singles.length > 1 ? firstFusionCards.filter(o => singles.includes(o.next)) : [];
        if (step === 'new' || group < 0) return [...first, fuseBack];
        const available = addFusionCards.filter(o => Skills.isFused(slots[o.group]) && singles.includes(o.single) && o.allowed(p));
        const active = available.filter(o => o.group === group);
        const adds = active.length ? active : available.filter(o => o.group === available[0]?.group);
        return [...adds, ...(first.length ? [fuseNew] : []), fuseBack];
    }
    const baseSkillIds = Skills.poolFor?.("explorer") || Object.keys(skillRewards);
    const INCURSION_UPS = [
        { n:'ARSENAL PRISMÁTICO', d:'+45% del daño inicial y +1 perforación.', iconId:'cannon', incursion:true, f: () => { P.dmg += .45*P.baseStats.dmg; P.pierce++; } },
        { n:'BLINDAJE ABISAL', d:'+35% de vida máxima inicial, curación y 12% menos daño restante.', iconId:'suit', incursion:true, f: () => { const loss = Math.max(1,Math.round(P.baseStats.max*.35)); P.max+=loss;P.hp=Math.min(P.max,P.hp+loss);P.armor=1-(1-P.armor)*.88; } },
        { n:'RESONANCIA NULA', d:'+25% a la tasa de recarga y +15% de velocidad inicial.', iconId:'recharge', incursion:true, f: () => { P.cooldownMod /= 1.25;P.speed+=.15*P.baseStats.speed;P.riftRecharge=true; } }
    ];
    const rewards = [...UPS, ...RIFT_UPS, ...baseSkillIds.flatMap(id => Object.values(skillRewards[id])), ...fuseRewards, fuseMenu, fuseBack, ...WEAPON_UPS,
        ...Object.keys(skillRewards).filter(id => !baseSkillIds.includes(id)).flatMap(id => Object.values(skillRewards[id])), ...INCURSION_UPS, ...firstFusionCards, ...secondFusionCards, ...addFusionCards, fuseNew];
    const rewardOptions = list => list.map(o => ({ ...o, i: rewards.indexOf(o) }));
    function refreshLayers() { ['lvlMenu', 'pauseMenu', 'bossBar'].forEach(i => $(i).classList.add('hidden')); $('levelBanner').classList.remove('show') }
    function stellarPractice() { return mode === 'solo' && seed === World.STELLAR_TEST_SEED; }
    function wantsStellarPractice() {
        return typeof location !== 'undefined' && (location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname)) && new URLSearchParams(location.search).get('stellar-test') === '1';
    }
    function start(next = 'solo', worldSeed = (R() * 0x7fffffff) | 0, coopLoadout = {}) {
        if(next!=='solo')return;
        const atlas = window.NeonGalaxyAtlas, requested=(adminLocal&&adminGalaxy?adminGalaxy:atlas?.selectedGalaxy?.())||'milky-way', selected = next==='solo' && requested!=='milky-way' && (requested==='andromeda'||!!window.NeonExpeditions?.catalog?.[requested]);
        adminGalaxy=null; const trial = selected;
        if (selected && ((!adminLocal&&!atlas?.canLaunchSolo?.()) || !(requested==='andromeda'?BaseWorld.forGalaxy?.('andromeda'):window.NeonExpeditions?.world(requested)))) return;
        galaxy = selected ? requested : 'milky-way';
        expCombat=expedition()?window.NeonExpeditions.combat(galaxy):null;expEncounter=null;expDefeatedAt=null;expMinis.clear();expArenaTime=0;
        practiceGalaxy = !!trial; expeditionMinis.clear(); andromedaObjects = null;
        campaignOwner = null;
        campaignRunId = null;
        World = expedition()?window.NeonExpeditions.world(galaxy):andromeda() ? BaseWorld.forGalaxy(galaxy) : BaseWorld;
        run++; mode = next; seed = next === 'solo' && !campaignGalaxy() && wantsStellarPractice() ? World.STELLAR_TEST_SEED : worldSeed; sector = ''; remoteBrief = null; remoteKeys = {}; replicateAt = 0; netWasActive = false;
        if(andromeda()) andromedaObjects=window.NeonAndromedaObjects?.createRun(seed,World) || null;
        au = au || (window.AudioContext ? new AudioContext() : null); au?.resume().catch(() => { });
        abandonedRun = false; guestInspect = false; continuation = null; waveSpawnPacks = 0; waveRift = WaveRift?.empty(); waveRiftRemaining = 0;
        wirePacker?.reset(); wireMotion?.reset(); netKeysSignature = ''; lastInputSent = -Infinity; guestFrameAt = null;
        show('game'); resize(); st = 'playing'; paused = false; E = []; B = []; EB = []; G = []; PK = []; FX = []; FT = []; RG = []; keys = {}; T = 0; wave = 1; waveT = 0; kills = 0; score = 0; boss = null; spawnT = .65; shake = 0; hurtF = 0; opts = []; portal = null; arena = null; riftMode = false; riftWins = 0; mainTime = 0; nextPortalAt = RIFT_EVERY; nextPortalLevel = 7; portalGateAt = RIFT_MIN_GAP; riftPhase = ''; world = World.createRun?.(); finalStarted = false; eternityDefeatedAt=null; finalReturn=[]; endless=false; endlessWave=0; rewarding = false; pickSerial = 0; upgradeFor = 0; rewardSeats = []; splitView = false; shipInside = ''; shipCleared = new Set(); shipRetryAt = 0; openingShip = campaignGalaxy() || stellarPractice() ? null : pickOpeningShip(seed); arenaLeft = 0; syncPortalHint();
        if (!sandboxRun()) try { void Promise.resolve(window.NeonCloud?.beginRun?.()).catch(console.error) } catch (e) { console.error(e) }
        const seats = mode === 'host' && Array.isArray(coopLoadout) ? coopLoadout : mode === 'solo' ? [] : [{ slot: 1, name: netGuestName, loadout: mode === 'host' ? coopLoadout : mode === 'local' ? (window.NeonHangar?.loadout?.(1) || upgrades()) : {} }];
        const previewRefractor = practiceGalaxy && new URLSearchParams(location.search).get('pilot') === 'refractor' && Pilots?.catalog?.refractor;
        const campaignLoadout = previewRefractor ? { pilotClass:'refractor' }
            : campaignGalaxy() && !practiceGalaxy ? window.NeonHangar?.campaignLoadout?.(0,galaxy) || upgrades() : upgrades();
        const training = campaignGalaxy() && !practiceGalaxy ? window.NeonCampaign : null;
        const trainedLoadout = training ? {...campaignLoadout, ...Object.fromEntries(
            ['xp','mag','hp','dmg','speed','regen','armor','ability'].map(id =>
                [id,training.effectiveRank(galaxy,campaignLoadout.pilotClass||'explorer',id,campaignLoadout[id]||0)])
        )} : campaignLoadout;
        players = [makePlayer(0, trainedLoadout), ...seats.filter(s => s.slot > 0).map(s => makePlayer(s.slot, s.loadout))];
        if (mode === 'host' || mode === 'local') {
            players[0].name = cleanPilotName(crewSeats.find(p => p.slot === 0)?.name || signedPilotName());
            for (const seat of seats) if (seat.slot > 0) players.find(p => p.id === seat.slot).name = mode === 'local' ? '' : cleanPilotName(seat.name);
        }
        resetUpgradeChoices(); P = players[0]; if(campaignGalaxy()){ P.x=140; P.y=140; resolveBattle(P); }
        setModeUI(); refreshLayers(); ensureHud(); centerCam(true); bn(practiceGalaxy ? expName().toUpperCase()+' · PRUEBA DE VUELO' : stellarPractice() ? 'PRUEBA ESTELAR · TON 618 AL ESTE' : mode === 'solo' ? 'OLEADA 1' : 'OPERACIÓN COOPERATIVA'); last = performance.now();
        const id = run; if (hosting()) startHostClock(id); requestAnimationFrame(now => loop(now, id));
    }
    // A checkpoint is local practice state, not an online host packet or a trusted ranking receipt.
    const saveFields = ['T','mainTime','wave','waveT','kills','score','spawnT','riftWins','nextPortalAt','nextPortalLevel',
        'portalGateAt','arenaLeft','shipRetryAt','pickSerial'];
    const saveLists = ['E','B','EB','G','PK','FX','FT','RG'];
    function runCheckpoint() {
        if (campaignGalaxy() || !paused || st !== 'playing' || net || !['solo','local'].includes(mode) ||
            seed === World.STELLAR_TEST_SEED || !active().length) return null;
        return { version: 1, mode, seed, T, mainTime, wave, waveT, kills, score, spawnT, riftWins, nextPortalAt,
            nextPortalLevel, portalGateAt, arenaLeft, shipRetryAt, pickSerial, waveSpawnPacks, waveRift, players, E, B, EB, G, PK, FX, FT, RG, boss,
            portal, arena, riftMode, riftPhase, finalStarted, eternityDefeatedAt, finalReturn, endless, endlessWave, shipInside, shipCleared: [...shipCleared], openingShip,
            world: world?.snapshot() };
    }
    function validRunCheckpoint(s) {
        const entity = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);
        const pilot = (p, i) => entity(p) && p.id === i && Number.isFinite(p.hp) && Number.isFinite(p.max) && p.max > 0 &&
            Array.isArray(p.slots) && p.slots.length === Skills.create().length && p.slots.every(slot =>
                slot === null || (Array.isArray(slot?.ids) && slot.ids.every(id => Object.hasOwn(Skills.catalog,id)))) && !!p.combat && !!p.runUpgrades;
        const scene = a => a && saveLists.every(k => Array.isArray(a[k]) && a[k].length <= 12000 && a[k].every(entity)) &&
            (!a.boss || (entity(a.boss) && Number.isFinite(a.boss.hp) && Number.isFinite(a.boss.max)));
        return !!s && s.version === 1 && ['solo','local'].includes(s.mode) && Number.isInteger(s.seed) &&
            s.seed !== World.STELLAR_TEST_SEED && saveFields.every(k => Number.isFinite(s[k])) &&
            Array.isArray(s.players) && s.players.length === (s.mode === 'solo' ? 1 : 2) &&
            s.players.every(pilot) && s.players.some(p => p.hp > 0) && scene(s) &&
            typeof s.finalStarted === 'boolean' && typeof s.riftMode === 'boolean' && (!s.finalStarted || !!s.boss?.final || s.portal?.victory === true) &&
            (!s.riftMode || (scene(s.arena) && Number.isFinite(s.arena.at) && Array.isArray(s.arena.players) &&
                s.arena.players.length === s.players.length && s.arena.players.every(pilot))) &&
            typeof s.shipInside === 'string' && Array.isArray(s.shipCleared) && s.shipCleared.every(id => typeof id === 'string') &&
            Array.isArray(s.world?.claimed) && Array.isArray(s.world?.charges);
    }
    function restoreCheckpoint(s, receipt) {
        if(privateAdminBuild)return false;
        if (st !== 'menu' || net || !validRunCheckpoint(s)) return false;
        run++; continuation = receipt; mode = s.mode; seed = s.seed; sector = ''; remoteBrief = null; remoteKeys = {};
        replicateAt = 0; netWasActive = false; abandonedRun = false; guestInspect = false;
        ({ T, mainTime, wave, waveT, kills, score, spawnT, riftWins, nextPortalAt, nextPortalLevel, portalGateAt,
            arenaLeft, shipRetryAt, pickSerial, players, E, B, EB, G, PK, FX, FT, RG, boss, portal, arena, riftMode,
            riftPhase, finalStarted, shipInside, openingShip } = s);
        eternityDefeatedAt=Number.isFinite(s.eternityDefeatedAt)?s.eternityDefeatedAt:null; finalReturn=Array.isArray(s.finalReturn)?s.finalReturn:[]; endless=s.endless===true; endlessWave=Math.max(0,Number(s.endlessWave)||0);
        for (const pilot of [...players, ...(riftMode ? arena.players : [])]) pilot.next = Skills.xpForLevel(pilot.lvl);
        waveRift = WaveRift?.restore(s.waveRift);
        waveSpawnPacks = Number.isSafeInteger(s.waveSpawnPacks) && s.waveSpawnPacks >= 0 ? s.waveSpawnPacks : 0;
        galaxy = 'milky-way'; expCombat=null;expEncounter=null;expDefeatedAt=null; practiceGalaxy = false; World = BaseWorld; andromedaObjects=null;
        P = players[0]; shipCleared = new Set(s.shipCleared); world = World.createRun?.(); world?.restore(s.world);
        st = 'playing'; keys = {}; shake = 0; hurtF = 0; opts = []; rewarding = false; rewardSeats = []; upgradeFor = 0;
        splitView = false; resetUpgradeChoices();
        try { au = au || (window.AudioContext ? new AudioContext() : null); au?.resume().catch(() => { }); } catch { }
        show('game'); resize(); setModeUI(); refreshLayers(); ensureHud(); centerCam(true); syncPortalHint();
        if (boss) { $('bossBar').classList.remove('hidden'); $('bossName').textContent = boss.final ? finalName(boss) : boss.nm; }
        setPause(true);
        last = performance.now(); const id = run; requestAnimationFrame(now => loop(now, id));
        return true;
    }
    window.NeonRunResume = { valid: validRunCheckpoint, canStart: () => !privateAdminBuild && st === 'menu' && !net, restore: restoreCheckpoint };
    function backToMenu() { stopHostClock(); if (net) net.close(); net = null; run++; st = 'menu'; galaxy='milky-way'; expCombat=null;expEncounter=null;expDefeatedAt=null; practiceGalaxy=false; World=BaseWorld; andromedaObjects=null; paused = false; keys = {}; show('menu') }
    $('startBtn').onclick = () => start(); $('localBtn').onclick = () => start('local');
    $('retryBtn').onclick = () => mode === 'host' || mode === 'guest' ? openLobby() : start(mode);
    $('menuBtn').onclick = backToMenu; $('leaveNet').onclick = backToMenu;
    $('resumeBtn').onclick = () => setPause(false); $('quitBtn').onclick = () => {
        if (st !== 'playing' || !(paused || guestInspect)) return;
        finish(false, true);
        if (guests()) { net?.close(); net = null; }
    };
    function setPause(v) {
        if (st !== 'playing') return;
        if (guests()) guestInspect = v; else paused = v;
        $('pauseMenu').classList.toggle('hidden', !v);
        $('pauseHeading').textContent = guests() ? 'PARTIDA EN DIRECTO' : 'PAUSA';
        if (v) { keys = {}; paintPauseStats(); $('resumeBtn').focus?.(); }
        else cv.focus?.({ preventScroll: true });
        if (guests()) sendInput();
        last = performance.now();
    }
    const targetable = enemy => !!enemy && enemy.hp > 0 && !enemy.leap;
    function nearest(x, y, max) { let b = null, bd = max; for (const e of E) { if (!targetable(e)) continue; const d = hyp(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; b = e } } if (targetable(boss) && hyp(boss.x - x, boss.y - y) - boss.r < bd) b = boss; return b }
    function fx(x, y, c, n, p) { for (let i = 0; i < n && FX.length < 450; i++) { const a = R() * TAU, v = R() * p, l = .25 + R() * .5; FX.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l, m: l, s: 1 + R() * 2.5, c }) } }
    function dmg(t, d, p = P) {
        if (portal?.victory || st !== 'playing' || t.leap || !Number.isFinite(d) || d <= 0) return;
        if (t.final) {
            if (t.exposed && t.hp <= 0) return;
            // Keep the leaderboard on the same raw-damage scale, excluding overkill.
            const raw = t.exposed ? Math.min(d, t.hp / Foes.exposedDamageFactor) : d;
            if (p?.combat) p.combat.damageDealt += raw;
            if (p && !t.endlessReturn) p.eternityDamage = Math.min(Number.MAX_SAFE_INTEGER, (p.eternityDamage || 0) + raw);
            if (t.exposed) {
                t.hp = Math.max(0, t.hp - d * Foes.exposedDamageFactor);
                if (t.hp === 0) { if(t.endlessReturn){boss=null; $('bossBar').classList.add('hidden'); score+=12000; bn('LA ETERNIDAD · ECO DERROTADO'); fx(t.x,t.y,'#f5adff',65,200);} else openVictoryGate(t); return; }
            }
            t.flash = .08; return;
        }
        if ((t !== boss || t.expeditionBoss) && t.hp > 0 && t.enemyShield > 0) {
            const shield = Foes.absorbShield(t,d); d=shield.damage;
            if(shield.absorbed>0) fx(t.x,t.y,'#83cbff',3,55);
            if(d<=0) return;
        }
        if (t.hp > 0 && p?.combat) { p.combat.damageDealt += Math.min(t.hp, d); t.lastHitBy = p.id; }
        t.hp -= d; if (t === boss) t.flash = .08; else t.hit = .1;
    }
    function hurt(p, d, corrosion = false, coverOnly = false) { if (portal?.victory || st !== 'playing' || (!coverOnly && p.inv > 0) || p.hp <= 0) return; d *= 1 - p.armor; if (!coverOnly && p.shieldTime > 0) { const absorbed = Math.min(d, p.shield); p.shield -= absorbed; d -= absorbed } if (d <= 0) { p.inv = .23; return } if (p.combat) p.combat.damageTaken += Math.min(p.hp, d); p.hp = Math.max(0, p.hp - d); if (!corrosion) { p.inv = .6; shake = 9; } if (!corrosion) hurtF = p === actor() ? 1 : hurtF; if (!corrosion || p.hp <= 0) { fx(p.x, p.y, corrosion ? '#72ff73' : '#ff4d9d', 20, 170); sfx('hurt'); } if (!p.hp) { p.revive = 0; if (!active().length) { if (arena?.ton) finish(false); else if (arena) arena.failed = true; else finish(false) } else bn('P' + (p.id + 1) + ' CAÍDO · ACÉRCATE PARA REANIMAR') } }
    function segHit(x1, y1, x2, y2, cx_, cy, r) { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? cl(((cx_ - x1) * dx + (cy - y1) * dy) / l, 0, 1) : 0; return (cx_ - x1 - t * dx) ** 2 + (cy - y1 - t * dy) ** 2 <= r * r }
    function killE(i) {
        const e = E.splice(i, 1)[0], pilot = players.find(p => p.id === e.lastHitBy);
        // Boarding reinforcements are pressure, not repeatable combat loot.
        if (e.deck) { fx(e.x,e.y,e.c,12,120); sfx('hit'); return; }
        if (e.andromedaMini) {
            for(const q of active()) { q.hp = Math.min(q.max, q.hp+22); q.pierce = Math.min(5,q.pierce+1); }
            bn('NÚCLEO RECUPERADO · +22 PV Y +1 PERFORACIÓN'); fx(e.x,e.y,e.c,25,155); sfx('lvl');
        }
        if (e.echo && pilot?.combat) pilot.combat.echoKills++;
        kills++; score += e.pt;
        if (!riftMode && !finalStarted) grantXp(pilot || (players.length === 1 ? P : null), 1, e.reinforcement);
        G.push({ x: e.x, y: e.y, v: e.xp, ...(e.reinforcement ? { reinforcement: true } : {}) });
        if (R() < .025) PK.push({ x: e.x, y: e.y });
        FT.push({ x: e.x, y: e.y - 8, t: '+' + e.pt, l: .8, c: e.c });
        fx(e.x, e.y, e.c, 12, 150); sfx('hit');
        if (campaignGalaxy()) {
            const children = andCombat()?.splinters?.(e) || [];
            const free = Math.max(0, Foes.wavePlan(wave,crewCount()).cap - E.length);
            E.push(...children.slice(0,free));
        }
        if (e.t === 'splitter') {
            const limit = !riftMode && !finalStarted ? Math.min(2, Foes.wavePlan(wave, crewCount()).cap - E.length) : 2;
            for (let k=0; k<limit; k++) E.push({ x: e.x + (k ? 12 : -12), y: e.y, t: 'runner', r: 8, hp: 2, max: 2, sp: 135, c: '#7dff6a', xp: 1, d: 6, pt: 50, hit: 0, cd: 0, atk: 9, ph: 0, ...(e.reinforcement ? { reinforcement: true } : {}) });
        }
    }
    function killB() {
        const b = boss; if (!b || b.final) return; boss = null; $('bossBar').classList.add('hidden');
        if (arena?.ton) { returnFromRift(true); return; }
        if (arena?.ship) {
            const weapon = Ships.variants[b.ship].weapon;
            for (const p of players) { p.weapon = weapon; p.burstLeft = 0; p.shoot = 0; p.corrosion = null; }
            shipCleared.add(arena.ship.id); returnFromRift(true);
            bn('ARMA EQUIPADA · ' + Ships.firePlan(weapon).name.toUpperCase()); return;
        }
        if (arena) {
            riftPhase = 'loot'; EB.length = 0; B.length = 0; shake = 18; sfx('boom'); fx(b.x, b.y, '#e193ff', 90, 260);
            G.length = 0; G.push({ x: b.x, y: b.y, v: 6 + wave * 2, core: true });
            bn('JEFE DERROTADO · RECOGE EL NÚCLEO'); return;
        }
        score += b.k ? 10000 : 5000; shake = 28; sfx('boom'); fx(b.x, b.y, '#ffcf6a', 90, 260); fx(b.x, b.y, '#ff4d9d', 50, 200);
    }
    function spawnBoss(k) {
        const hp = Math.min(720, 145 + wave * 26 + (crewLevel() - 1) * 12) * crewCount();
        boss = { x: 0, y: -186, r: k ? 43 : 32, hp, max: hp, k, nm: k ? 'NÚCLEO DEL VACÍO' : 'GUARDIÁN DEL HORIZONTE', ph: 0, shot: 1.55, tel: 0, t: 0, flash: 0, oh: 0, n: 0, la: null, dash: null };
        $('bossName').textContent = boss.nm; $('bossBar').classList.remove('hidden'); bn('AGUJERO NEGRO · ' + boss.nm)
    }

    const Ships = window.NeonShipEncounters, ShipArt = window.NeonShipArt, CombatArt = window.NeonCombatArt, Dark = window.NeonDarkness;
    let openingShip = null;
    let shipInside = '', shipCleared = new Set(), shipRetryAt = 0;
    function pickOpeningShip(key) {
        if (!Ships) return null;
        const variants = Object.keys(Ships.variants), salt = Art.hash(2, 1, key) >>> 0;
        for (let i=0;i<24;i++) {
            const a = TAU * ((salt % 24 + i) % 24) / 24;
            const distance = 1720 + (i % 5) * 90, x = Math.round(100 + Math.cos(a) * distance), y = Math.round(100 + Math.sin(a) * distance);
            if (!World.solid(x,y,65,key) && !World.isHazard?.(x,y,65,key)) return {id:'ship:signal',x,y,r:54,variant:variants[salt % variants.length]};
        }
        return null;
    }
    function areaShips(x, y, range) {
        const natural = Ships?.nearby(x, y, seed, range) || [];
        const signaled = openingShip && hyp(openingShip.x-x,openingShip.y-y) < range + openingShip.r;
        return (signaled ? [openingShip, ...natural] : natural).filter(s =>
            !shipCleared.has(s.id) && !World.solid(s.x, s.y, 26, seed) && !World.isHazard?.(s.x, s.y, 35, seed));
    }
    function enterShip(site) {
        enterRift(site);
    }
    function shipHit(p, damage, plan) {
        const before = p.hp;
        hurt(p, damage);
        if (p.hp > 0 && p.hp < before) {
            const status = Ships.statusForHit(plan);
            // Refresh rather than stack. A weaker broadside must not erase a stronger running effect.
            if (status && !(p.corrosion?.damagePerSecond > status.damagePerSecond)) {
                const first = !p.corrosion;
                p.corrosion = { ...status, remaining: status.seconds };
                if (first) bn((status.label || 'CORROSIÓN') + ' · ' + status.seconds + ' s');
            }
        }
    }
    function fireDeckMove(q,w) {
        if (q.shape === 'beam') {
            const length=q.radius||1450, ex=w.x+Math.cos(w.angle)*length, ey=w.y+Math.sin(w.angle)*length;
            for (const p of active()) if (segHit(w.x,w.y,ex,ey,p.x,p.y,p.r+q.width/2)) shipHit(p,q.damage,q);
            return {...w,left:.24};
        }
        if (q.shape === 'circle') {
            for (const p of active()) if (hyp(p.x-w.tx,p.y-w.ty) <= q.radius+p.r) shipHit(p,q.damage,q);
            RG.push({x:w.tx,y:w.ty,r:q.radius*.7,max:q.radius,l:.45,c:q.color});
        } else for (const shot of Ships.pattern(q,w.angle)) if (EB.length<230) EB.push({...shot,x:w.x,y:w.y,plan:q.id});
        return null;
    }
    function deckCandidates(b,plan,serial) {
        const pilots=active(), marks=[];
        if (!pilots.length) return marks;
        const wantLeader=!E.some(e=>e.deckGuard&&e.hp>0);
        const room=Math.max(0,plan.cap-E.filter(e=>e.deck&&e.hp>0).length);
        const count=Math.min(room,plan.batch+Number(wantLeader));
        for(let i=0;i<24 && marks.length<count;i++) {
            const angle=serial*.89+i*TAU/24, radius=i%2?277:352;
            const x=Math.cos(angle)*radius, y=Math.sin(angle)*radius;
            if (pilots.some(p=>hyp(x-p.x,y-p.y)<148) || hyp(x-b.x,y-b.y)<117 ||
                E.some(e=>e.hp>0&&hyp(x-e.x,y-e.y)<e.r+45) || marks.some(m=>hyp(x-m.x,y-m.y)<84)) continue;
            const lead=wantLeader&&marks.length===0;
            marks.push({x,y,lead,key:lead?plan.leader:plan.escort[(serial+marks.length-Number(wantLeader))%plan.escort.length]});
        }
        return marks;
    }
    function tickDeckReinforcements(b,dt) {
        const deck=b.deck;
        if(!deck || b.hp<=0 || riftPhase!=='fight') return;
        const plan=Ships.deckPlan(b.ship,b.ph,crewCount(),deck.serial,deck.offset);
        if (!plan) return;
        if(deck.mark) {
            if((deck.mark.left-=dt)>0) return;
            let spare=Math.max(0,plan.cap-E.filter(e=>e.deck&&e.hp>0).length);
            for(const mark of deck.mark.points) {
                if(spare<=0 || active().some(p=>hyp(p.x-mark.x,p.y-mark.y)<48)) continue;
                if(mark.lead && E.some(e=>e.deckGuard&&e.hp>0)) continue;
                const leader=mark.lead?Ships.crewGuards[mark.key]:null;
                const type=leader?'oracle':mark.key, base=Foes.stats(type,1,0,1);
                const hp=leader ? (leader.hp+Math.min(32,crewLevel()*.9))*(1+.27*(crewCount()-1)) : Math.min(20,Math.max(5,base.hp)+b.ph*2);
                E.push({...base,x:mark.x,y:mark.y,hp,max:hp,t:type,r:leader?27:base.r,d:Math.min(11,base.d),
                    c:leader?.color||plan.color,ph:0,oh:0,cd:0,hit:0,atk:1.55,deck:true,deckGuard:leader?mark.key:null,
                    deckSide:deck.serial%2?-1:1,deckShots:0});
                fx(mark.x,mark.y,leader?.color||plan.color,10,110);
                spare--;
            }
            deck.mark=null; deck.wait=plan.gap; deck.serial++; return;
        }
        if(deck.serial>=plan.maxWaves || (deck.wait-=dt)>0) return;
        const points=deckCandidates(b,plan,deck.serial);
        if (!points.length) { deck.wait=1.6; return; }
        deck.mark={points,left:1.05,color:plan.color};
        tone(155,.13,'triangle',.022);
    }
    function tickDeckGuard(e,p,dt) {
        if(e.deckBeam && (e.deckBeam.left-=dt)<=0)e.deckBeam=null;
        if(e.deckWarning) {
            if((e.deckWarning.left-=dt)<=0) {
                const w=e.deckWarning;
                e.deckWarning=null; e.atk=w.plan.recovery;
                e.deckBeam=fireDeckMove(w.plan,w);
            }
            return;
        }
        const dx=p.x-e.x,dy=p.y-e.y,d=hyp(dx,dy),v=Ships.deckGuardStep(e,dx,dy);
        glide(e,v.x,v.y,dt,9); boundArena(e);
        if((e.atk-=dt)>0 || d>465 || boss?.warning?.left>.25) return;
        const q=Ships.deckGuardPlan(e.deckGuard,e.deckShots++,boss?.ph||0);
        if(!q) return;
        const angle=Math.atan2(dy,dx);
        clearFlight(e);
        e.deckWarning={plan:q,left:q.windup,angle,x:e.x,y:e.y,tx:q.self?e.x:p.x,ty:q.self?e.y:p.y};
    }
    function drawDeckReinforcements() {
        const mark=boss?.deck?.mark;
        if(!mark) return;
        cx.save(); cx.strokeStyle=mark.color; cx.fillStyle=mark.color;
        cx.globalAlpha=.54+.25*Math.sin(T*21); cx.lineWidth=2; cx.setLineDash([6,5]);
        for(const m of mark.points) {
            if(!vis(m.x,m.y,32)) continue;
            const r=m.lead?31:23;
            cx.beginPath();cx.arc(m.x,m.y,r,0,TAU);cx.stroke();
            cx.fillRect(Math.round(m.x-5),Math.round(m.y-1),10,2);
            cx.fillRect(Math.round(m.x-1),Math.round(m.y-5),2,10);
        }
        cx.restore();
    }
    function shipAI(b, dt) {
        b.t += dt;
        b.flash = Math.max(0, b.flash - dt);
        b.oh = Math.max(0, (b.oh || 0) - dt);
        b.ph = b.hp < b.max * .30 ? 2 : b.hp < b.max * .65 ? 1 : 0;
        tickDeckReinforcements(b,dt);
        const p = closestPlayer(b.x, b.y);
        if (!p) return;
        const a = Math.atan2(p.y - b.y, p.x - b.x);
        if (!b.warning) {
            glide(b, Math.cos(a) * 38, Math.sin(a) * 38, dt, 8);
            boundArena(b);
            if ((b.shot -= dt) <= 0) {
                const plan = Ships.plan(b.ship, b.ph, b.serial++);
                clearFlight(b); b.warning = { plan, left: plan.windup, angle: a, x: b.x, y: b.y, tx: p.x, ty: p.y };
                bn(plan.name); tone(160, .11, 'square', .026);
            }
        } else if ((b.warning.left -= dt) <= 0) {
            const w = b.warning, q = w.plan;
            b.warning = null; b.shot = q.recovery;
            if (q.shape === 'ring' || q.shape === 'fan') b.fireFx = { angle: w.angle, until: T + .22, color: q.color };
            const beam=fireDeckMove(q,w); if(beam)b.afterBeam=beam;
        }
        if (b.afterBeam && (b.afterBeam.left -= dt) <= 0) b.afterBeam = null;
        for (const t of active()) if (hyp(t.x - b.x, t.y - b.y) < b.r + t.r) hurt(t, 19);
    }
    function drawShipWarning(w, fired = false) {
        if (CombatArt) { CombatArt.drawShipWarning(cx, w, fired, T); return; }
        if (!w) return;
        const q = w.plan;
        cx.save(); cx.strokeStyle = q.color; cx.fillStyle = q.color; cx.globalAlpha = fired ? .85 : .58;
        cx.lineWidth = q.shape === 'beam' ? (fired ? q.width : Math.max(6,q.width / 2)) : 3;
        if (!fired) cx.setLineDash([12, 8]);
        cx.beginPath();
        if (q.shape === 'beam') {
            cx.moveTo(w.x,w.y); cx.lineTo(w.x + Math.cos(w.angle)*(q.radius || 1450),w.y + Math.sin(w.angle)*(q.radius || 1450));
        } else if (q.shape === 'circle') {
            cx.arc(w.tx,w.ty,q.radius,0,TAU);
            if (!fired) { cx.globalAlpha = .14; cx.fill(); cx.globalAlpha = .85; }
        } else {
            for (const shot of Ships.pattern(q,w.angle)) {
                cx.moveTo(w.x,w.y); cx.lineTo(w.x + Math.cos(shot.angle) * 160,w.y + Math.sin(shot.angle) * 160);
            }
        }
        cx.stroke(); cx.restore();
    }
    const pilotGun = p => (expedition() && p.expeditionWeapon && expCombat?.weaponPlan(p.expeditionWeapon)) || (campaignGalaxy() && !practiceGalaxy && Skills.campaignGun?.(p.campaignWeapon)) || (andromeda() && p.pilotClass !== 'refractor' && andCombat()?.gun?.((World.biome?.(p.x,p.y) || World.district(p.x,p.y,seed))?.id)) || ((p.weapon && p.weapon !== 'standard') ? Ships?.firePlan(p.weapon) : Pilots?.kits[p.pilotClass]);
    const pilotGunName = p => pilotGun(p)?.name || Ships?.firePlan(p.weapon)?.name || '';
    const pilotSupplyRate = p => p.pilotClass==='vector' && p.supplyUntil>0 ? .8 : 1;
    const pilotSupplyPierce = p => p.pilotClass==='harpoon' && p.supplyUntil>0 ? 2 : 0;
    function primary(p, angle) {
        const gun = pilotGun(p), boost = 1 + .15 * (p.runUpgrades.velocity || 0);
        const rate=p.rate*pilotSupplyRate(p), extraPierce=pilotSupplyPierce(p);
        if (!gun) {
            p.shoot = Math.max(.09,.32*rate);
            for (let i=0;i<Math.min(p.multi,10);i++) {
                const q = angle+(i-(p.multi-1)/2)*.16;
                if (B.length < 380) B.push({owner:p.id,x:p.x,y:p.y,vx:Math.cos(q)*640*boost,vy:Math.sin(q)*640*boost,r:4,life:.9,d:window.NeonSuits.shotBase*p.dmg,pi:p.pierce+extraPierce,c:RIM[p.id]});
            }
            return;
        }
        if (!p.burstLeft) p.burstLeft = gun.burst;
        for (let m=0;m<Math.min(p.multi,3);m++) for (const offset of gun.offsets) {
            if (B.length >= 380) break;
            const a = angle + offset +(m-(Math.min(p.multi,3)-1)/2)*.1;
            B.push({owner:p.id,x:p.x,y:p.y,vx:Math.cos(a)*gun.speed*boost,vy:Math.sin(a)*gun.speed*boost,r:gun.radius,life:gun.life,
                d:gun.damage*p.dmg,pi:gun.pierce+p.pierce+extraPierce,c:gun.color,splash:gun.splash,splashFactor:gun.splashFactor,...(gun.bounces ? {bounces:gun.bounces}: {}),...(gun.kind?{expKind:gun.kind,expAge:0,expLife:gun.life}: {})});
        }
        p.burstLeft--;
        p.shoot = Math.max(.035,(p.burstLeft ? gun.burstGap : gun.interval)*rate);
    }
    function explodePrimary(b, skip) {
        if (!b.splash) return;
        RG.push({x:b.x,y:b.y,r:0,max:b.splash,l:.4,c:b.c});
        fx(b.x,b.y,b.c,16,120);
        for (const t of [...E,boss]) if (t !== skip && targetable(t) && hyp(t.x-b.x,t.y-b.y) < b.splash+t.r) dmg(t,b.d*b.splashFactor,players.find(p => p.id === b.owner));
    }

    function openPortal() {
        const a = active()[0]; if (!a) return;
        const from = R() * TAU;
        for (let i = 0; i < 24; i++) {
            const angle = from + i * TAU / 24, d = 365 + i % 4 * 32, x = a.x + Math.cos(angle) * d, y = a.y + Math.sin(angle) * d;
            if (World.solid(x, y, 48, seed) || World.isHazard?.(x, y, 35, seed)) continue;
            portal = { x, y, at: mainTime + 62 }; nextPortalAt = mainTime + RIFT_EVERY; portalGateAt = mainTime + RIFT_MIN_GAP; nextPortalLevel = crewLevel() + 5;
            bn('HA APARECIDO UN AGUJERO NEGRO'); sfx('lvl'); return;
        }
        nextPortalAt = mainTime + 5; portalGateAt = nextPortalAt; nextPortalLevel = crewLevel() + 1;
    }
    function enterRift(site = null, ton = null) {
        shipInside = site?.variant || ''; rewardSeats = [];
        arena = { ship: site, ton, players: players.map(p => ({ ...p, slots: Skills.clone(p.slots) })), E, B, EB, G, PK, FX, FT, RG, boss, at: T, failed: false };
        riftMode = true; riftPhase = 'fight'; portal = null; E = []; B = []; EB = []; G = []; PK = []; FX = []; FT = []; RG = [];
        players = players.map((p, i) => ({ ...p, slots: Skills.clone(p.slots), x: players.length === 1 ? -42 : (i - (players.length - 1) / 2) * 84, y: 140, hp: ton ? p.hp : p.hp > 0 ? Math.max(p.hp, p.max * .65) : p.max * .3, inv: 1.25, revive: 0, dash: 0, shoot: 0, flightX: 0, flightY: 0, moving: false }));
        P = players[0];
        if (ton) {
            boss = Dark.create({ level: crewLevel(), crew: 1, type: ton.type });
            boss.hp = boss.max *= crewCount();
            $('bossName').textContent = boss.nm; $('bossBar').classList.remove('hidden');
            bn(boss.bodyTitle+' · ESCAPA CON VIDA'); sfx('boom');
        } else if (site) {
            const spec = Ships.variants[site.variant], hp = (spec.hp + 18 * crewLevel()) * crewCount();
            boss = { x: 0, y: -178, r: 43, hp, max: hp, ship: site.variant, nm: spec.boss, ph: 0, serial: 0, shot: 1.6, t: 0, oh: 0, flash: 0,
                deck: { wait: .72, serial: 0, offset: Art.hash(Math.floor(site.x),Math.floor(site.y),seed) >>> 0, mark:null } };
            $('bossName').textContent = boss.nm; $('bossBar').classList.remove('hidden'); bn('ABORDAJE · ' + spec.name.toUpperCase());
        } else spawnBoss(riftWins % 2);
        centerCam(true); syncPortalHint();
    }
    function returnFromRift(won) {
        if (!arena) return;
        const saved = arena, upgraded = players; arena = null; riftMode = false; riftPhase = ''; rewarding = false; portal = null; st = 'playing'; shipInside = ''; rewardSeats = []; if (saved.ship) shipRetryAt = mainTime + 22;
        players = won ? upgraded.map((p, i) => ({ ...p, x: saved.players[i].x, y: saved.players[i].y, dash: 0, inv: 1.35 })) : saved.players;
        P = players[0]; ({ E, B, EB, G, PK, FX, FT, RG, boss } = saved);
        if (boss) { $('bossName').textContent = boss.nm; $('bossBar').classList.remove('hidden') } else $('bossBar').classList.add('hidden');
        for (const p of active()) { p.inv = Math.max(p.inv, 1.35); p.dash = 0; clearFlight(p) }
        if (won && saved.ton) {
            const hole = saved.ton;
            world?.clearCelestial?.(hole);
            if (hole.type === 'ton618' && !sandboxRun()) {
                const awardRun = run;
                try { void Promise.resolve(window.NeonHangar?.unlockTonSkin?.()).then(unlocked => {
                    if (unlocked && run === awardRun && st === 'playing') bn('ASPECTO DESBLOQUEADO · HORIZONTE OSCURO');
                }).catch(console.error); }
                catch (e) { console.error(e); }
            }
            for (const p of players) {
                const ray = Math.atan2((saved.players.find(q => q.id === p.id)?.y ?? p.y) - hole.y, (saved.players.find(q => q.id === p.id)?.x ?? p.x) - hole.x) + p.id * .14;
                for (let i = 0; i < 16; i++) {
                    const angle = ray + (i % 8) * TAU / 8, range = hole.gravity + 115 + Math.floor(i / 8) * 195;
                    const x = hole.x + Math.cos(angle) * range, y = hole.y + Math.sin(angle) * range;
                    if (World.solid(x,y,p.r,seed) || World.isHazard?.(x,y,p.r,seed)) continue;
                    p.x = x; p.y = y; break;
                }
                if (hyp(p.x - hole.x,p.y - hole.y) <= hole.gravity) {
                    p.x = hole.x + (hole.gravity + 330) * Math.cos(ray);
                    p.y = hole.y + (hole.gravity + 330) * Math.sin(ray);
                    resolveBattle(p);
                }
                p.paralyzed = 0; clearFlight(p);
            }
            score += 6000 + 550 * wave;
            bn(hole.name.toUpperCase()+' · ENCUENTRO SUPERADO'); sfx('boom');
        }
        else if (won && saved.ship) score += 2500 + 500 * wave;
        else if (won) { riftWins++; score += 1500 + 500 * wave; bn('RUPTURA SUPERADA · VUELTA A LA RUN') }
        else bn('VUELTA A LA RUN · SIN RECOMPENSA');
        centerCam(true); syncPortalHint();
    }
    function boundArena(p) { const d = hyp(p.x, p.y), r = RIFT_RADIUS - p.r; if (d > r) { p.x *= r / d; p.y *= r / d } }
    function orbits(p, visitor) { const n = Math.min(12, p.orbs); for (let i = 0; i < n; i++) { const a = p.orbA + i * TAU / n; visitor(p.x + Math.cos(a) * 62, p.y + Math.sin(a) * 62) } }
    function paintChartRoute() {
        const tag=$('chartRoute');
        if(!tag) return;
        const p=actor()||P, route=!riftMode&&!finalStarted&&p&&world?.navigationTarget?.(seed);
        tag.hidden=!route;
        if(!route) return;
        const dx=route.x-p.x, dy=route.y-p.y;
        const hint='RUTA '+direction(Math.atan2(dy,dx))+' · '+route.name.toUpperCase()+' · '+Math.round(hyp(dx,dy))+' m';
        if(tag.textContent!==hint) tag.textContent=hint;
    }
    function syncPortalHint() {
        paintChartRoute();
        const label = $('portalHint'); if (!label) return; const p = actor() || P;
        if(portal?.victory){label.textContent=expEncounter?'ENCUENTRO SUPERADO · CRUZA EL PORTAL':'LA ETERNIDAD DERROTADA · CRUZA EL PORTAL';label.classList.remove('hidden');return;}
        if (riftMode) {
            if(expEncounter){label.textContent='ENCUENTRO · VENCE PARA REGRESAR';label.classList.remove('hidden');return;}
            if (boss?.darkness) { label.textContent = ''; label.classList.add('hidden'); return; }
            if (shipInside) { label.textContent = 'ABORDAJE · DERROTA AL JEFE'; label.classList.remove('hidden'); return; }
            if (riftPhase !== 'fight') { label.textContent = riftPhase === 'loot' ? 'RECOGE EL NÚCLEO DEL JEFE' : 'ELIGE LAS MEJORAS DEL BOTÍN'; label.classList.remove('hidden'); return }
            const y = arena ? Math.max(0, Math.ceil((arena.ship ? 140 : RIFT_TIME) - (T - arena.at))) : arenaLeft, t = y === null ? 'RUPTURA · DERROTA AL JEFE' : 'RUPTURA · ' + y + ' s · DERROTA AL JEFE';
            label.textContent = t; label.classList.remove('hidden'); return
        }
        if (!finalStarted && (waveRift?.phase === 'warning' || waveRift?.phase === 'active')) {
            label.textContent = waveRift.phase === 'warning' ? 'RUPTURA ESPACIAL · CONTACTO EN ' + Math.max(0,Math.ceil(waveRift.at-mainTime)) + ' s' : 'RUPTURA ESPACIAL · JEFES RESTANTES: ' + (guests() ? waveRiftRemaining : WaveRift.count(E));
            label.classList.remove('hidden'); return;
        }
        if (!portal || !p) {
            const signal = !finalStarted && p && world?.celestialSignal?.(p.x,p.y,seed);
            const hint = signal ? (signal.kind==='ship'?'RADAR DE NAVE ':'SEÑAL ESTELAR ')+signal.arrow+' · '+signal.name.toUpperCase()
                : stellarPractice() && !finalStarted && mainTime < 15 ? 'PRUEBA ESTELAR · TON 618 AL ESTE →' : '';
            label.textContent = hint; label.classList.toggle('hidden',!hint); return
        }
        const left = Math.max(0, Math.ceil(portal.at - mainTime));
        label.textContent = left >= 59 ? 'HA APARECIDO UN AGUJERO NEGRO' : 'AGUJERO NEGRO · ' + left + ' s';
        label.classList.remove('hidden');
    }
    function bossAI(dt) {
        const b = boss;
        if (b.darkness) {
            Dark.tick(b, dt, active(), { resolve: boundArena, damage: hurt, banner: bn, projectile: shot => { if (EB.length < 230) EB.push(shot); }, paralyze: (p, seconds) => {
                if (p.hp <= 0) return; p.paralyzed = Math.max(p.paralyzed || 0, seconds); p.dash = 0; clearFlight(p);
            } });
            return;
        }
        if (b.ship) { shipAI(b, dt); return } if (b.final) { finalAI(b, dt); return } b.t += dt; b.shot -= dt; b.tel = Math.max(0, b.tel - dt); b.flash = Math.max(0, b.flash - dt); b.oh -= dt; const ph = b.hp < b.max * .3 ? 2 : b.hp < b.max * .65 ? 1 : 0; if (ph !== b.lp) { if (b.lp !== undefined) { bn('FASE ' + (ph + 1) + ' · SOBRECARGA'); shake = 14; sfx('boom'); if (!riftMode) for (let i = 0; i < 4; i++)spawn('drone') } b.lp = ph } b.ph = ph;
        const p = closestPlayer(b.x, b.y) || P, a = Math.atan2(p.y - b.y, p.x - b.x), sh = (q, v, r = 5) => EB.push({ x: b.x, y: b.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r, life: 4, art: b.k ? 'rift-core' : 'rift-guardian' });
        if (b.shot <= 0) {
            b.fireFx = { angle: a, until: T + .22, color: b.k ? '#75f8ef' : '#ff79be' }; b.tel = .35; b.n++; if (!b.k) { b.shot = [1.2, .9, .65][ph]; if (ph === 0) for (let i = -1; i <= 1; i++)sh(a + i * .22, 210); else if (ph === 1) for (let i = 0; i < 12; i++)sh(b.t + i * TAU / 12, 170); else for (let i = -2; i <= 2; i++)sh(a + i * .16, 270, 6); if (ph && b.n % 4 === 0 && !b.dash) b.dash = { a, w: .49, g: 0 } }
            else { b.shot = [.95, .8, .5][ph]; if (ph === 1) { for (let i = 0; i < 14; i++)sh(a + .45 + i * (TAU - .9) / 13, 170) } else { const n = ph ? 4 : 3; for (let i = 0; i < n; i++)sh(b.n * .33 + i * TAU / n, 185 + ph * 30) } if (ph && b.n % 5 === 0 && !b.la) b.la = { a, w: .83, t: .8, s: ph > 1 ? .9 : 0 } }
        }
        if (b.la) { const L = b.la; if (L.w > 0) { L.w -= dt; L.a += Math.atan2(Math.sin(a - L.a), Math.cos(a - L.a)) * Math.min(1, dt * 2.2) } else { L.t -= dt; L.a += L.s * dt * (Math.sin(b.t) > 0 ? 1 : -1); for (const t of active()) if (segHit(b.x, b.y, b.x + Math.cos(L.a) * 1800, b.y + Math.sin(L.a) * 1800, t.x, t.y, t.r + 5)) hurt(t, 20); if (L.t <= 0) b.la = null } }
        if (b.dash) { const D = b.dash; if ((D.w -= dt) <= 0) { if (!D.g) tone(118, .14, 'triangle', .025); D.g += dt; b.x += Math.cos(D.a) * 600 * dt; b.y += Math.sin(D.a) * 600 * dt; if (D.g > .4) b.dash = null } }
        else if (b.k) { b.x += (p.x + Math.cos(b.t * .5) * 300 - b.x) * dt * 1.2; b.y += (p.y + Math.sin(b.t * .5) * 220 - b.y) * dt * 1.2 } else { b.x += Math.cos(a) * 65 * dt; b.y += Math.sin(a) * 65 * dt }
        if (riftMode) boundArena(b);
        for (const t of active()) if (hyp(t.x - b.x, t.y - b.y) < b.r + t.r) hurt(t, b.dash && b.dash.w <= 0 ? 22 : 12)
    }
    function startFinal() {
        if (!active().length) return;
        finalReturn=players.map(p=>({x:p.x,y:p.y})); finalStarted = true; portal = null; E = []; B = []; EB = []; G = []; PK = []; FX = []; FT = []; RG = [];
        for (const p of players) {
            p.x = (players.indexOf(p) - (players.length - 1) / 2) * 106; p.y = 147;
            clearFlight(p); p.dash = 0; p.inv = Math.max(p.inv, 1.5);
        }
        const hp = 1; // targetable for the ranking before its core opens
        boss = { x: 0, y: -132, r: 58, hp, max: hp, final: true, nm: 'LA ETERNIDAD', k: 2, ph: 0, t: 0, flash: 0, oh: 0, shot: 2.2, summon: 12, leapIn: 5.5, leap: null, special: null, cycle: 0, recovery: 0, serial: 0, tel: 0, n: 0 };
        $('bossName').textContent = finalName(boss); $('bossBar').classList.remove('hidden');
        centerCam(true); syncPortalHint(); bn('LA ETERNIDAD · ESPEJO CELESTE'); sfx('boom');
    }
    function openVictoryGate(t) {
        if(eternityDefeatedAt!==null) return;
        eternityDefeatedAt=Math.floor(mainTime);
        if (!privateAdminBuild && !practiceGalaxy && !stellarPractice() && !continuation) window.NeonCampaign?.completeRun?.({galaxyId:galaxy,outcome:'victory',bossId:'eternity',finalBossDefeated:true,elapsedSeconds:eternityDefeatedAt,mode,owner:campaignOwner,runId:campaignRunId,preview:false,resumed:false,assisted:false});
        const point={x:t.x,y:t.y,r:38}; World.resolveSky(point);
        portal={x:point.x,y:point.y,at:mainTime,victory:true,openedAt:T};
        boss=null; for(const p of active())p.inv=Math.max(p.inv,2);
        $('bossBar').classList.add('hidden');
        bn('LA ETERNIDAD DERROTADA · CRUZA EL PORTAL'); fx(point.x,point.y,'#fff0bd',120,350); shake=28;sfx('boom');
        syncPortalHint(); if(hosting())sendSnapshot();
    }
    function enterEndless() {
        if(!portal?.victory||endless)return;
        endless=true; endlessWave=0; finalStarted=false; portal=null;
        for(const [i,p] of players.entries()) {
            const saved=finalReturn[i]; p.x=Number.isFinite(saved?.x)?saved.x:96+i*44;p.y=Number.isFinite(saved?.y)?saved.y:96;
            clearFlight(p);p.dash=0;p.inv=Math.max(p.inv,2.2);resolveBattle(p);
            fx(p.x,p.y,'#9bfbff',25,135);
        }
        nextWave(); spawnT=.65; sector=''; centerCam(true);syncPortalHint();bn('SUPERVIVENCIA SIN FIN · OLEADA '+wave);sfx('boom');
        if(hosting())sendSnapshot();
    }
    function endlessBossPack() {
        if(!endless||riftMode)return;
        endlessWave++;
        const p=active()[0]; if(!p)return;
        const num=Math.min(3,1+Math.floor(endlessWave/3)), living=E.filter(e=>e.echo&&e.hp>0).length;
        for(let i=0;i<Math.min(num,Math.max(0,6+crewCount()*2-living));i++) {
            makeEternityEcho(Foes.echoType(360+endlessWave*52,endlessWave*3+i),p);
            const e=E.at(-1);e.hp=e.max=Math.round(e.max*(1+.10*endlessWave)); 
        }
        if(!boss&&endlessWave%3===0) {
            const hp=Math.round(Foes.exposedHealth*crewCount()*(1+.15*endlessWave));
            boss={x:p.x+300,y:p.y-220,r:58,hp,max:hp,final:true,exposed:true,endlessReturn:true,nm:'LA ETERNIDAD',k:2,ph:3,t:1200+endlessWave*35,flash:0,oh:0,shot:1.6,summon:8,leapIn:3,leap:null,special:null,cycle:0,recovery:0,serial:0,tel:0,n:0};
            resolveBattle(boss);$('bossName').textContent=finalName(boss);$('bossBar').classList.remove('hidden');bn('LA ETERNIDAD HA REGRESADO');
        }
    }
    const finalDamage = () => Math.floor(players.reduce((total, p) => Math.min(Number.MAX_SAFE_INTEGER, total + (p.eternityDamage || 0)), 0));
    const phaseAt = b => Foes.finalRage(b.t);
    const exposedBanner = 'NÚCLEO EXPUESTO · AHORA PUEDES DERROTARLA';
    function finalName(b) { return b.nm + (b.exposed ? ' · NÚCLEO EXPUESTO' : ' ∞ · ' + phaseAt(b).name); }
    function exposeEternity(b) {
        b.exposed = true; b.hp = b.max = Foes.exposedHealth * crewCount();
        $('bossName').textContent = finalName(b);
        paintBossHud(actor() || P);
        sfx('lvl');
    }
    function makeEternityEcho(type, origin) {
        const brood = Foes.echoBroods[type];
        spawn(brood?.body || type, origin);
        const e = E.at(-1), scaled = Foes.finalHealth(crewLevel());
        const hp = brood ? Math.round(scaled * .76) : scaled;
        Object.assign(e, { echo: true, hp, max: hp, r: 37, tEcho: 0, shot: 2.2, leapIn: 4.8, n: 0, xp: 65 });
        if (brood) Object.assign(e, { brood: type, broodIn: 3.5, broodWind: null, c: brood.color });
        resolveBattle(e);
        const label=brood?.name || Foes.echoNames?.[type]; if(label)FT.push({x:e.x,y:e.y-e.r-22,t:label,l:2.2,c:e.c});
        return e;
    }
    function tickEchoSummons(b, dt) {
        b.summon = Math.max(0, b.summon - dt);
        if (b.summon > 0) return;
        const { interval, cap } = Foes.echoPressure(b.t, crewCount());
        let living = 0;
        for (const e of E) if (e.echo && e.hp > 0) living++;
        if (living >= cap) { b.summon = Math.min(2, interval); return; }
        b.summon = interval;
        makeEternityEcho(Foes.echoType(b.t, b.serial++), b);
    }
    function broodSpace(mark, owner) {
        return !battleSolid(mark.x, mark.y, 13)
            && active().every(p => hyp(p.x - mark.x, p.y - mark.y) > 102)
            && E.every(e => e === owner || e.hp <= 0 || hyp(e.x - mark.x, e.y - mark.y) > e.r + 15);
    }
    function tickEchoBrood(e, dt) {
        const brood = Foes.echoBroods[e.brood]; if (!brood) return;
        const { minionCap } = Foes.echoPressure(boss?.t ?? Math.max(0,mainTime-(eternityDefeatedAt??mainTime))+1200, crewCount());
        const count = E.filter(other => other.broodMinion && other.hp > 0).length;
        if (e.broodWind) {
            const wind = e.broodWind;
            wind.left -= dt; if (wind.left > 0) return;
            e.broodWind = null; e.broodIn = brood.cadence;
            let spare = minionCap - count;
            for (const mark of wind.marks) {
                if (spare <= 0) break;
                if (!broodSpace(mark, e)) continue;
                const base = Foes.catalog[brood.minion], hp = brood.minion === 'runner' ? 8 : 13;
                E.push({ ...base, x: mark.x, y: mark.y, t: brood.minion, hp, max: hp, r: 9,
                    xp: 2, pt: 95, sp: base.sp, d: 10, c: brood.color, cd: .7, atk: 1, ph: 0, hit: 0, broodMinion: true });
                spare--;
                fx(mark.x, mark.y, brood.color, 7, 85);
            }
            return;
        }
        e.broodIn -= dt; if (e.broodIn > 0 || e.leap) return;
        if (count >= minionCap) { e.broodIn = 1.5; return; }
        const marks = [], offset = (e.tEcho * 1.83) % TAU;
        for (let i = 0; i < 16 && marks.length < Math.min(brood.count, minionCap - count); i++) {
            const angle = offset + i * TAU / 16, distance = i % 2 ? 110 : 78;
            const mark = { x: e.x + Math.cos(angle) * distance, y: e.y + Math.sin(angle) * distance };
            if (broodSpace(mark, e) && marks.every(m => hyp(mark.x - m.x, mark.y - m.y) > 28)) marks.push(mark);
        }
        if (!marks.length) { e.broodIn = 2; return; }
        e.broodWind = { marks, left: 1.1 };
    }
    function beginFinalAttack(b, p, phase, kind) {
        const { x, y } = b, a = Math.atan2(p.y - y, p.x - x);
        const power = phase.damageScale ?? 1, wind = phase.warningScale ?? 1, speed = phase.speedScale ?? 1;
        if (kind === 'ray') return { kind, x, y, a: a - .7, left: 1.07 * wind, duration: 1.07 * wind, sweep: 2.7 / speed, speed, length: 1800, damage: (29 + phase.index * 4) * power };
        if (kind === 'wave') return { kind, x, y, left: 2.3 * wind, duration: 2.3 * wind, speed, r: 0, hit: [], damage: (46 + phase.index * 5) * power };
        const marks = active().map(a => ({ x: a.x, y: a.y, r: 41 }));
        for (let i = 0; i < 9 + phase.index * 2; i++) {
            const pilot = active()[i % active().length], q = R() * TAU, dist = 88 + R() * 420;
            const mark = { x: pilot.x + Math.cos(q) * dist, y: pilot.y + Math.sin(q) * dist, r: 32 + R() * 15 };
            World.resolveSky(mark);
            if (!marks.some(m => hyp(mark.x - m.x, mark.y - m.y) < (m.r + mark.r) * .88)) marks.push(mark);
        }
        return { kind, x, y, marks, left: 1.15 * wind, duration: 1.15 * wind, damage: (33 + phase.index * 4) * power };
    }
    function inWaveCover(a, p) {
        return World.skyPillars.some(o => segHit(a.x, a.y, p.x, p.y, o.x, o.y, Math.max(1, o.r - p.r * .5)));
    }
    function tickFinalAttack(b, dt) {
        const a = b.special;
        if (a.left > 0) { a.left = Math.max(0, a.left - dt); if (a.left > 0) return; sfx('boom'); }
        if (a.kind === 'meteors') {
            for (const mark of a.marks) { RG.push({ ...mark, r: 0, max: mark.r, l: .5, c: '#b44116' }); fx(mark.x, mark.y, '#ffb755', 9, 140); }
            for (const p of active()) if (a.marks.some(m => hyp(p.x - m.x, p.y - m.y) <= m.r)) hurt(p, a.damage);
            b.special = null; return;
        }
        if (a.kind === 'ray') {
            a.sweep -= dt; a.a += 1.44 * (a.speed ?? 1) * dt;
            const x = a.x + Math.cos(a.a) * a.length, y = a.y + Math.sin(a.a) * a.length;
            for (const p of active()) if (segHit(a.x, a.y, x, y, p.x, p.y, p.r + 10)) hurt(p, a.damage);
            if (a.sweep <= 0) b.special = null;
            return;
        }
        const previous = a.r; a.r += 590 * (a.speed ?? 1) * dt;
        for (const p of active()) {
            const d = hyp(p.x - a.x, p.y - a.y);
            if (a.hit.includes(p.id) || d + p.r < previous || d - p.r > a.r) continue;
            a.hit.push(p.id);
            if (!inWaveCover(a, p)) hurt(p, a.damage, false, true);
        }
        if (a.r > World.SKY_RADIUS + hyp(a.x, a.y) + 30) b.special = null;
    }
    function aimFinalLeap(b, p, phase) {
        const dest = { x: p.x, y: p.y, r: b.r }; resolveBattle(dest);
        const warning = phase.leapWarn * (phase.warningScale ?? 1);
        b.leap = { x: dest.x, y: dest.y, fromX: b.x, fromY: b.y, r: phase.leapRadius, left: warning, duration: warning, damage: phase.leapDamage * (phase.damageScale ?? 1) };
        fx(b.x, b.y, '#93ecff', 16, 110); sfx('lvl');
    }
    function eternityVolley(b, a, phase) {
        b.shot = phase.shotInterval; b.n++;
        b.fireFx = { angle: a, until: T + .22, color: b.echo ? '#b967ff' : '#ff71d0' };
        const i = phase.index;
        const shot = (q, v) => { if (EB.length < 230) EB.push({ x: b.x, y: b.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r: 5 + (i > 1 ? 1 : 0), life: 4.5, damage: phase.projectileDamage, color: b.echo ? '#b967ff' : '#ff71d0', art: b.echo ? 'eternity-echo' : 'eternity' }) };
        if (b.n % 2 === 0) for (let k = -2 - i; k <= 2 + i; k++) shot(a + k * .16, phase.projectileSpeed + 30);
        else for (let k = 0, n = 12 + i * 4; k < n; k++) shot(a + .28 + k * (TAU - .56) / n, phase.projectileSpeed);
    }
    function advanceEternity(b, p, dt, phase) {
        const a = Math.atan2(p.y - b.y, p.x - b.x), d = hyp(p.x - b.x, p.y - b.y), speed = d > 180 ? (42 + phase.index * 12) * (phase.speedScale ?? 1) : 0;
        const side = Math.sin((b.tEcho || b.t) * .5) > 0 ? 1 : -1;
        const q = battleSolid(b.x + Math.cos(a) * (b.r + 4), b.y + Math.sin(a) * (b.r + 4), b.r) ? a + side * 1.1 : a;
        glide(b, Math.cos(q) * speed, Math.sin(q) * speed, dt, 10); resolveBattle(b);
        if (b.shot <= 0) eternityVolley(b, a, phase);
        for (const q of active()) if (hyp(q.x - b.x, q.y - b.y) < b.r + q.r) hurt(q, phase.contactDamage);
    }
    function echoAI(e, dt) {
        if (e.hp <= 0 || (!boss?.final && !endless)) return;
        e.tEcho += dt; e.hit = Math.max(0, e.hit - dt); e.oh -= dt; e.ph += dt;
        const base = Foes.finalPhase(e.hp / e.max), rage = phaseAt(boss || {t:1200+Math.max(0,mainTime-(eternityDefeatedAt??mainTime))}).rage, p = closestPlayer(e.x, e.y);
        const phase = { ...base, damageScale: 1 + .42 * rage, warningScale: 1 - .08 * rage,
            shotInterval: base.shotInterval * (1 - .16 * rage), speedScale: 1 + .16 * rage,
            projectileSpeed: base.projectileSpeed * (1 + .12 * rage), projectileDamage: base.projectileDamage * (1 + .42 * rage),
            contactDamage: base.contactDamage * (1 + .42 * rage), leapInterval: base.leapInterval * (1 - .13 * rage) };
        if (!p) return;
        tickEchoBrood(e, dt);
        if(e.echoAttack){Foes.tickEchoAttack(e,dt,{players:active(),hurt,shot:b=>{if(EB.length<230)EB.push(b)}});return;}
        if (e.leap) { resolveFinalLeap(e, dt); return; }
        if (e.recovery > 0) { e.recovery -= dt; return; }
        e.shot -= dt; e.leapIn -= dt;
        if (e.leapIn <= 0 && !boss?.special && !boss?.leap && !E.some(other => other !== e && other.leap)) {
            e.leapIn = phase.leapInterval*.7; if(Foes.echoAttackPlan)e.echoAttack=Foes.echoAttackPlan(e,p,phase,e.echoSequence=(e.echoSequence||0)+1); else aimFinalLeap(e,p,phase); return;
        }
        advanceEternity(e, p, dt, phase);
    }
    function resolveFinalLeap(b, dt) {
        const leap = b.leap;
        leap.left -= dt;
        if (leap.left > 0) return;
        b.x = leap.x; b.y = leap.y; resolveBattle(b); clearFlight(b); b.leap = null; b.recovery = .5;
        b.shot = Math.max(b.shot, .65);
        RG.push({ x: leap.x, y: leap.y, r: 0, max: leap.r, l: .5, c: '#580f5b' });
        RG.push({ x: leap.x, y: leap.y, r: 0, max: leap.r * 1.05, l: .5, c: '#fff2d6' });
        fx(leap.x, leap.y, '#feaadb', 24, 180); shake = Math.max(shake, 13); sfx('boom');
        // The visible warning is the damage boundary. Landing only hits once.
        for (const p of active()) if (hyp(p.x - leap.x, p.y - leap.y) <= leap.r) hurt(p, leap.damage);
    }
    function finalAI(b, dt) {
        b.t += dt; b.flash = Math.max(0, b.flash - dt); b.oh -= dt;
        if (active().length) tickEchoSummons(b, dt);
        if (b.leap) { resolveFinalLeap(b, dt); return; }
        if (b.special) { tickFinalAttack(b, dt); return; }
        if (b.recovery > 0) { b.recovery -= dt; return; }
        b.shot -= dt; b.leapIn -= dt;
        const phase = phaseAt(b), i = phase.index;
        if (b.ph !== i) { b.ph = i; $('bossName').textContent = finalName(b); if (!b.exposed) bn('LA ETERNIDAD · ' + phase.name); }
        const p = closestPlayer(b.x, b.y); if (!p) return;
        if (b.leapIn <= 0 && !E.some(e => e.leap)) {
            const shapes=b.endlessReturn?['leap','ray','meteors']:['leap','ray','wave','meteors']; const shape=shapes[b.cycle++%shapes.length];
            b.leapIn = phase.specialInterval;
            if (shape === 'leap') aimFinalLeap(b, p, phase);
            else {
                b.special = beginFinalAttack(b, p, phase, shape);
                bn({ ray: 'RAYO GIRATORIO', wave: 'ONDA EXPANSIVA · CÚBRETE TRAS UN PILAR', meteors: 'LLUVIA DE METEOROS' }[shape]); sfx('lvl');
            }
            return;
        }
        advanceEternity(b, p, dt, { ...phase, projectileSpeed: phase.projectileSpeed * phase.speedScale, projectileDamage: (phase.projectileDamage + 5) * phase.damageScale, contactDamage: (phase.contactDamage + 5) * phase.damageScale });
    }
    function nextWave() { wave++; waveT = 0; bn('OLEADA ' + wave); if(endless){if(expedition())expEndlessPack();else endlessBossPack();} }
    const cleanPilotName = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_]{2,23}$/i.test(value) ? value : '';
    const signedPilotName = () => window.NeonCloud?.status?.()?.name;
    function pilotName(id) {
        const name = cleanPilotName(players.find(p => p.id === id)?.name) || cleanPilotName(crewSeats.find(p => p.slot === id)?.name);
        return name || (mode === 'local' ? id === 1 ? 'Piloto de flechas' : 'Piloto de WASD' : id === 0 ? 'Anfitrión' : 'Invitado');
    }
    const waitingText = ids => ids.length
        ? 'Esperando a ' + new Intl.ListFormat('es', { style: 'long', type: 'conjunction' }).format(ids.map(pilotName))
        : 'Confirmando mejora…';
    function choiceMarkup(options, isRift, recipient, titleId = 'choiceTitle') {
        const incursion = options.some(o => o.incursion), combining = options.some(isFusionCard);
        const title = incursion ? 'BOTÍN DE LA INCURSIÓN' : combining ? (options.some(o => o.fusion === 'second') ? 'ELIGE LA SEGUNDA HABILIDAD' : options.some(o => o.fusion === 'first') ? 'ELIGE LA PRIMERA HABILIDAD' : options.some(o => o.fusion === 'add') ? 'AMPLÍA LA FUSIÓN DE LA RANURA ' + (options.find(o => o.fusion === 'add').group + 1) : 'GESTIONA TUS FUSIONES') : isRift ? 'BOTÍN DEL VACÍO' : '¡NIVEL ' + recipient.lvl + '!';
        return '<section class="choice-console' + (combining ? ' choice-combining' : '') + '" data-choice-seat="' + recipient.id + '"><header><span>◆ ' + (incursion ? 'ELIGE UNA MEJORA PARA ESTA RUN' : isRift ? 'RECOMPENSA DE RUPTURA' : 'MEJORA DE COMBATE') + (players.length > 1 ? ' · ' + pilotName(recipient.id) : '') + '</span><h3 id="' + titleId + '">' + title + '</h3></header><div class="choice-rows">' + options.map((o, i) => {
            const nextRank = o.nextRank?.(recipient), maxRank = nextRank === Skills.MAX;
            const id = o.skill || o.iconId, ids = o.art?.(recipient) || (id ? [id] : []);
            const key = o.fusion === 'back' ? 'ESC' : mode === 'local' && recipient.id === 1 ? ['7','8','9','0','N5','N6'][i] : i + 1;
            return '<button type="button" class="choice-row' + (isFusionCard(o) ? ' choice-fusion' : '') + (maxRank ? ' choice-max' : '') + '" data-i="' + i + '"><span class="choice-icon' + (ids.length ? ' pixel-icon-grid' : '') + (ids.length > 1 ? ' is-fused' : '') + '" aria-hidden="true">' + (ids.length ? iconMarkup(ids) : o.icon || (isRift ? '◈' : '◆')) + '</span><span class="choice-copy">' +
                (nextRank ? '<span class="choice-rank">' + (maxRank ? 'NIVEL MÁXIMO' : 'SUBE A NIVEL ' + nextRank) + '</span>' : '') +
                '<b>' + o.n + '</b><small>' + (o.describe ? o.describe(recipient) : o.d) + '</small></span><kbd>' + key + '</kbd></button>';
        }).join('') + '</div></section>';
    }
    function showUpgrade(options, isRift, pick, recipient = actor() || P) {
        const m = $('lvlMenu'), combining = options.some(isFusionCard);
        m.innerHTML = choiceMarkup(options, isRift, recipient);
        m.classList.remove('has-choice-crew');
        m.classList.toggle('is-fusion-picker', combining); m.classList.remove('hidden');
        m.querySelector?.('button')?.focus({ preventScroll: true });
        m.onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i) };
    }
    let upgradeFor = 0, rewardSeats = [];
    let pendingChoices = new Map(), submittedPick = null, choiceView = '';
    function resetUpgradeChoices() {
        pendingChoices.clear(); submittedPick = null; choiceView = '';
        $('lvlMenu').classList.remove('has-choice-crew');
    }
    const packChoices = () => st === 'levelup' ? [...pendingChoices].map(([seat, offer]) => [seat, offer.serial, offer.options.map(o => o.i)]) : [];
    function waitMarkup(ids, titleId = 'choiceTitle', label = 'MEJORA INDIVIDUAL') {
        return '<section class="choice-console choice-wait"><header><span>' + label + '</span><h3 id="' + titleId + '">' + waitingText(ids) + '</h3></header></section>';
    }
    function waitForPilot(ids) {
        const m = $('lvlMenu'), signature = 'waiting:' + waitingText(ids);
        if (choiceView === signature) return;
        choiceView = signature; m.classList.remove('has-choice-crew'); m.classList.remove('is-fusion-picker');
        m.innerHTML = waitMarkup(ids); m.onclick = null; m.classList.remove('hidden');
    }
    function renderParallelChoices() {
        const m = $('lvlMenu'), me = actor(), waiting = [...pendingChoices.keys()].filter(id => id !== me?.id);
        const own = pendingChoices.get(me?.id);
        if (!guests()) {
            const first = own ? me.id : pendingChoices.keys().next().value;
            upgradeFor = first ?? 0; opts = pendingChoices.get(first)?.options || [];
        } else {
            upgradeFor = me?.id ?? 0; opts = own?.options || [];
        }
        if (mode !== 'local') {
            if (!own || (guests() && submittedPick === own.serial)) { waitForPilot(waiting); return; }
            const signature = 'offer:' + own.serial;
            if (choiceView === signature) return;
            choiceView = signature;
            showUpgrade(own.options, rewarding, guests() ? pickRemote : i => pickLv(i, me.id), me);
            return;
        }
        const team = players.filter(p => !p.offline), ids = [...pendingChoices.keys()];
        const signature = 'local:' + team.map(p => pendingChoices.get(p.id)?.serial || 0).join('/');
        if (choiceView === signature) return;
        choiceView = signature; m.classList.toggle('has-choice-crew', team.length > 1); m.classList.remove('is-fusion-picker'); m.classList.remove('hidden');
        m.innerHTML = team.map((p, index) => {
            const offer = pendingChoices.get(p.id), titleId = index ? 'choiceTitle-' + p.id : 'choiceTitle';
            return offer ? choiceMarkup(offer.options, rewarding, p, titleId) : waitMarkup(ids, titleId, pilotName(p.id));
        }).join('');
        m.onclick = e => {
            const b = e.target.closest('button'), panel = b?.closest('[data-choice-seat]');
            if (panel) pickLv(+b.dataset.i, +panel.dataset.choiceSeat);
        };
        m.querySelector?.('button')?.focus({ preventScroll: true });
    }
    function choicesAfter() {
        const eligible = players.filter(p => !p.offline && p.xp >= p.next).sort((a, b) => a.lvl - b.lvl || a.id - b.id);
        if (eligible.length) {
            if (players.length > 1) {
                for (const p of eligible) { p.xp -= p.next; p.lvl++; p.next = Skills.xpForLevel(p.lvl); }
                beginParallelChoices(false, eligible);
            } else lvUp(eligible[0]);
            return;
        }
        if (riftPhase !== 'upgrades') return;
        if (rewardSeats.length) openLvl(true, players.find(p => p.id === rewardSeats[0]) || P);
        else openLvl(true);
    }
    function grantXp(pilot, value, reinforcement = false) {
        if (!pilot || pilot.offline || !Number.isFinite(value) || value <= 0) return 0;
        let earned = Math.max(1, Math.round(value * (pilot.xpGain || 1)));
        if (reinforcement && pilot.lvl >= 4) {
            // Fixed-point carry preserves fractional XP across kills/pickups and checkpoints.
            // Early pilots get full credit from any foe until their first three upgrades.
            const credit = (pilot.reinforcementXp || 0) + earned * 8;
            earned = Math.floor(credit / 100);
            pilot.reinforcementXp = credit % 100;
        }
        pilot.xp += earned;
        return earned;
    }
    const damageCards = new Set(['cannon', 'trigger', 'multishot', 'piercing', 'accelerator']);
    function pickPassiveCards(pool, count) {
        const picked = [];
        const weight = o => o.iconId === 'xp' || o.iconId === 'medkit' ? 3 : damageCards.has(o.iconId) ? .35 : 1;
        while (picked.length < count && pool.length) {
            let roll = R() * pool.reduce((sum, o) => sum + weight(o), 0);
            let index = 0;
            while (index < pool.length - 1 && (roll -= weight(pool[index])) >= 0) index++;
            picked.push(pool.splice(index, 1)[0]);
        }
        return picked;
    }
    function makeChoiceOptions(fromRift, recipient, combining = false) {
        if (fromRift) {
            const fusions = fusionChoices(recipient, true);
            // Stable per rift and seat so opening the fusion picker cannot reroll this reward.
            const rareCore = Art.hash(Math.floor((arena?.at ?? T) * 1000), recipient.id, seed) / 4294967296 < .35;
            const runRewards = [RIFT_UPS[1], RIFT_UPS[0], rareCore ? RIFT_UPS[2] : UPS.find(o => o.iconId === 'recharge')];
            return rewardOptions(combining !== false ? fusionChoices(recipient, combining) : [...(fusions.some(isFusionCard) ? [fuseMenu] : []), ...runRewards].slice(0, 3));
        } else {
            const rareRegen = R() < .35;
            const passives = UPS.filter(o => (o.iconId !== 'regen' || rareRegen) && (o.iconId !== 'medkit' || recipient.hp < recipient.max));
            const arsenal = WEAPON_UPS.filter(o => o.allowed(recipient));
            const extra = recipient.lvl === 3 ? (arsenal.find(o => o.iconId === 'multishot') || arsenal[0]) : null;
            const pool = [...passives, ...arsenal].filter(o => o !== extra);
            const skill = Skills.battleOffer(recipient.slots, recipient.lvl, R, recipient.skillExclusions, recipient.pilotClass, campaignGalaxy() && !practiceGalaxy);
            const fixed = [...(skill ? [skillRewards[skill.id][skill.type]] : []), ...(extra ? [extra] : [])];
            return rewardOptions([...fixed, ...pickPassiveCards(pool, 3 - fixed.length)]);
        }
    }
    function beginParallelChoices(fromRift, recipients) {
        if (!recipients.length) { if (fromRift) returnFromRift(true); return; }
        resetUpgradeChoices(); st = 'levelup'; rewarding = fromRift; sfx('lvl');
        for (const p of recipients) pendingChoices.set(p.id, { serial: ++pickSerial, options: makeChoiceOptions(fromRift, p) });
        renderParallelChoices();
    }
    function completeParallelChoices() {
        if (pendingChoices.size) { renderParallelChoices(); if (hosting()) sendSnapshot(); return; }
        const wasReward = rewarding;
        opts = []; resetUpgradeChoices(); $('lvlMenu').classList.add('hidden');
        cv.focus?.({ preventScroll: true }); st = 'playing'; rewarding = false; last = performance.now();
        if (wasReward) returnFromRift(true); else choicesAfter();
        if (hosting()) sendSnapshot();
    }
    function pruneOfflineChoices() {
        if (!pendingChoices.size || st !== 'levelup') return;
        let removed = false;
        for (const id of pendingChoices.keys()) {
            if (players.find(p => p.id === id)?.offline) { pendingChoices.delete(id); removed = true; }
        }
        if (removed) completeParallelChoices();
    }
    function openLvl(fromRift = false, recipient = P, combining = false) {
        if (players.length > 1) { beginParallelChoices(fromRift, fromRift ? players.filter(p => !p.offline) : [recipient]); return; }
        if (fromRift && !rewardSeats.length) rewardSeats = [recipient.id];
        st = 'levelup'; rewarding = fromRift; upgradeFor = recipient.id; pickSerial++; sfx('lvl');
        opts = makeChoiceOptions(fromRift, recipient, combining);
        showUpgrade(opts, fromRift, i => pickLv(i, recipient.id), recipient);
    }
    function pickLv(i, seat = upgradeFor) {
        if (pendingChoices.size) {
            const offer = pendingChoices.get(seat), recipient = players.find(p => p.id === seat);
            if (st !== 'levelup' || !Number.isInteger(i) || i < 0 || !offer?.options[i] || !recipient || recipient.offline) return;
            const item = offer.options[i];
            if (item.fusion === 'menu' || item.fusion === 'back' || item.next !== undefined) {
                pendingChoices.set(seat, { serial: ++pickSerial, options: makeChoiceOptions(true, recipient, item.next ?? (item.fusion === 'menu')) });
                renderParallelChoices(); if (hosting()) sendSnapshot(); return;
            }
            if (item.allowed && !item.allowed(recipient)) return;
            P = recipient; const down = P.hp <= 0; item.f(); if (down) P.hp = 0;
            P = players[0]; pendingChoices.delete(seat); completeParallelChoices(); return;
        }
        if (st !== 'levelup' || seat !== upgradeFor || !Number.isInteger(i) || i < 0 || !opts[i]) return;
        const wasReward = rewarding, recipient = players.find(p => p.id === seat);
        if (recipient && !recipient.offline) {
            if (opts[i].fusion === 'menu' || opts[i].fusion === 'back' || opts[i].next !== undefined) { openLvl(true, recipient, opts[i].next ?? (opts[i].fusion === 'menu')); return; }
            if (opts[i].allowed && !opts[i].allowed(recipient)) return;
            P = recipient; const down = P.hp <= 0; opts[i].f(); if (down) P.hp = 0;
        }
        P = players[0]; $('lvlMenu').classList.add('hidden'); cv.focus?.({ preventScroll: true }); st = 'playing'; rewarding = false; last = performance.now();
        if (wasReward) {
            rewardSeats = rewardSeats.filter(id => id !== seat && !players.find(p => p.id === id)?.offline);
            if (!rewardSeats.length) { returnFromRift(true); return; }
            openLvl(true, players.find(p => p.id === rewardSeats[0]) || P); return;
        }
        choicesAfter();
    }
    function lvUp(p = P) { p.xp -= p.next; p.lvl++; p.next = Skills.xpForLevel(p.lvl); openLvl(false, p) }

    function movePlayer(dt, p, k, list) {
        P = p;
        if (P.corrosion && Ships) {
            const tick = Ships.tickStatus(P.corrosion, dt); P.corrosion = tick.status;
            if (tick.damage > 0) { const inv = P.inv; P.inv = 0; hurt(P, tick.damage, true); P.inv = inv; if (P.hp <= 0) return; }
        }
        P.expSlow=Math.max(0,(P.expSlow||0)-dt); if(P.expPoison>0){P.expPoison=Math.max(0,P.expPoison-dt);if(expedition())hurt(P,dt*4,true);} P.inv -= dt; P.dash -= dt; Skills.tick(P.slots, dt); P.shieldTime = Math.max(0, P.shieldTime - dt); if(P.supplyUntil>0) P.supplyUntil=Math.max(0,P.supplyUntil-dt);
        if (P.phaseTime > 0) { P.phaseTime -= dt; if (P.phaseTime <= 0 && P.phaseBurst) { blast(P, 195, 13 * P.phaseBurst, '#8bb7ff'); P.phaseBurst = false; } } P.shoot -= dt; P.orbA += dt * 2.6; P.hp = Math.min(P.max, P.hp + P.regen * dt);
        if (p.paralyzed > 0) {
            p.paralyzed = Math.max(0, p.paralyzed - dt);
            clearFlight(p);
            p.lean = (p.lean || 0) * Math.exp(-dt * 10);
            if (p.paralyzed > 0) return;
        }
        const ax = (k[list[0]] || k[list[1]] ? 1 : 0) - (k[list[2]] || k[list[3]] ? 1 : 0), ay = (k[list[4]] || k[list[5]] ? 1 : 0) - (k[list[6]] || k[list[7]] ? 1 : 0), m = hyp(ax, ay) || 1, sp = P.speed * (P.expSlow>0?.68:1) * (P.dash > 0 ? 3 : 1) * (!riftMode && !finalStarted ? (World.speedFactor?.(P.x, P.y, seed) ?? 1) * (andromedaObjects?.speedFactor?.(P.x,P.y,P.r) ?? 1) : 1);
        P.lean = (P.lean || 0) + (ax / m * .24 - (P.lean || 0)) * -Math.expm1(-dt * 13);
        P.moving = !!(ax || ay); if (P.moving) { P.dirX = ax / m; P.dirY = ay / m }
        const dash = P.dash > 0;
        if (dash) { P.flightX = P.dirX * sp; P.flightY = P.dirY * sp; P.x += P.flightX * dt; P.y += P.flightY * dt; }
        else {
            // Do not carry dash speed into the following second; normal thrust still coasts.
            const carried = hyp(P.flightX || 0, P.flightY || 0);
            if (carried > P.speed) { P.flightX *= P.speed / carried; P.flightY *= P.speed / carried; }
            glide(P, ax / m * sp, ay / m * sp, dt, P.moving ? 24 : 9);
        }
        if (!riftMode && !finalStarted) (world?.applyGravity || World.applyGravity)(P, dt, seed);
        const freeX = P.x, freeY = P.y;
        resolveBattle(P);
        // Push out of walls but don't carry momentum back into the same obstruction.
        if (Math.abs(P.x - freeX) > .001 && P.flightX * (P.x - freeX) < 0) P.flightX = 0;
        if (Math.abs(P.y - freeY) > .001 && P.flightY * (P.y - freeY) < 0) P.flightY = 0;
    }
    function attackPlayer(dt, p) {
        P = p;
        const tg = nearest(P.x,P.y,620);
        if (tg) P.aim = Math.atan2(tg.y - P.y, tg.x - P.x);
        else if (P.moving) P.aim = Math.atan2(P.dirY, P.dirX);
        // Only the simulation owner casts: guests get the results with the normal snapshots.
        // Slots contain active skills (also when fused). Passive upgrades never enter this loop.
        if (p.autoSkill && !guests() && st === 'playing' && !paused && p.hp > 0 && !p.offline) {
            const selected = Skills.autoFusionSlot(p);
            if (selected >= 0) activate(p, selected);
            else for (let i = 0; i < p.slots.length; i++) if (p.slots[i]?.left === 0) activate(p, i);
        }
        if (tg && targetable(tg) && P.shoot <= 0) {
            P.aim = Math.atan2(tg.y - P.y, tg.x - P.x);
            const bulletsBefore = B.length;
            primary(P, P.aim); if (P.combat) P.combat.shotsFired += B.length - bulletsBefore; if (P === actor()) sfx('shot');
        }
        if (P.miss) { P.missT -= dt; if (P.missT <= 0) { P.missT = 2; for (let i = 0; i < Math.min(P.miss, 8); i++) { const q = P.aim + (R() - .5) * 2; B.push({ owner: P.id, x: P.x, y: P.y, vx: Math.cos(q) * 300, vy: Math.sin(q) * 300, r: 5, life: 2.5, d: 5 * P.dmg, pi: 0, hm: 1, c: '#ffcf6a' }) } } }
        if (P.fusion && !P.pulse) { P.novaBeat = (P.novaBeat ?? 1.65) - dt; if (P.novaBeat <= 0) { P.novaBeat = 2.8; orbits(P,(x,y) => { RG.push({x,y,r:0,max:104,l:.42,c:"#e293ff"}); for (const e of [...E,boss]) if (targetable(e) && hyp(e.x-x,e.y-y)<104+e.r) dmg(e,4.2*P.dmg); }); } }
        if (P.pulse) { P.pulseT -= dt; if (P.pulseT <= 0) { P.pulseT = Math.max(.85, 3.4 - .2 * P.pulse); const r = 130 + 25 * P.pulse; RG.push({ x: P.x, y: P.y, r: 0, max: r, l: .5, c: '#9d6aff' }); for (const e of E) if (hyp(e.x - P.x, e.y - P.y) < r) dmg(e, 3 * P.pulse * P.dmg); if (boss && hyp(boss.x - P.x, boss.y - P.y) < r + boss.r) dmg(boss, 6 * P.pulse * P.dmg) } }
        orbits(P, (ox, oy) => {
            for (const e of [...E, boss]) if (targetable(e) && (e.oh || 0) <= 0 && hyp(e.x - ox, e.y - oy) < e.r + 9) {
                dmg(e, (P.fusion ? 4 : 2.5) * P.dmg); e.oh = .4;
                if (P.fusion) {
                    dmg(e, 3.2 * P.dmg);
                    RG.push({ x: ox, y: oy, r: 0, max: 92, l: .5, c: '#e293ff' });
                    for (const to of [...E, boss]) if (to && to !== e && hyp(to.x - ox, to.y - oy) < 92 + to.r) dmg(to, 2.4 * P.dmg)
                }
            }
        });
    }
    function mapControls(remote = false) { const set = remote ? null : prefs().controls; return set === 'wasd' ? moves.p1 : set === 'arrows' ? moves.p2 : moves.solo }
    const incursionCues = {
        warning:'ALERTA · RUPTURA ESPACIAL INMINENTE',
        spawn:'RUPTURA ESPACIAL · TRES JEFES EN EL SECTOR',
        reward:'INCURSIÓN SUPERADA · MEJORA ESPECIAL'
    };
    function tickWaveRift() {
        if (!WaveRift || campaignGalaxy() || guests() || st !== 'playing') return;
        const result = WaveRift.step(waveRift,{
            time:mainTime, pilot:active()[0], blocked:!!arena || riftMode || stellarPractice(), ending:finalStarted,
            seed, crew:crewCount(), level:crewLevel(), enemies:E, resolve:resolveBattle
        });
        waveRift=result.state;
        if(!result.cue)return;
        bn(incursionCues[result.cue]);
        if(result.bosses){E.push(...result.bosses);sfx('boom');return;}
        sfx('lvl');
        if(result.cue==='reward'){
            const recipients = players.filter(p => !p.offline);
            if(!recipients.length)return;
            resetUpgradeChoices(); st='levelup'; rewarding=false;
            for(const p of recipients)pendingChoices.set(p.id,{serial:++pickSerial,options:rewardOptions(INCURSION_UPS)});
            renderParallelChoices();
            if(hosting())sendSnapshot();
        }
    }
    function expControl(){return {move:(body,x,y,step)=>{glide(body,x,y,step,10);resolveBattle(body);},shot:b=>{if(EB.length<230)EB.push(b);},hurt,split:children=>E.push(...children.slice(0,Math.max(0,Foes.wavePlan(wave,crewCount()).cap-E.length))),summon:(e,n)=>{const a=expedition();if(!a)return;for(let i=0;i<Math.min(n,Math.max(0,10-E.filter(v=>v.expMinion).length),Math.max(0,Foes.wavePlan(wave,crewCount()).cap-E.length));i++){const k=a.enemies[(Math.floor(e.ph||0)+i)%a.enemies.length].id,q=expCombat.stats(k,wave,mainTime),ang=i*TAU/n;const u={...q,t:k,x:e.x+Math.cos(ang)*90,y:e.y+Math.sin(ang)*90,ph:i,cd:0,hit:0,expMinion:true};resolveBattle(u);E.push(u);}}};}
    function expProps(enc){const a=expedition();if(!enc||!a)return [];if(enc.props)return enc.props;let coords;if(!enc.final)coords=[[-.28,-.20],[.28,.20]];else if(galaxy==='kairon')coords=[[-.22,-.21],[.22,-.21],[-.22,.21],[.22,.21]];else if(galaxy==='asterion')coords=[[-.38,-.3],[.38,-.3],[-.38,.3],[.38,.3]];else if(galaxy==='thalass')coords=Array.from({length:6},(_,i)=>[Math.cos(i*TAU/6+.3)*.33,Math.sin(i*TAU/6+.3)*.33]);else if(galaxy==='velar')coords=[[-.34,0],[.34,0],[0,-.34],[0,.34]];else coords=[[0,-.35],[-.33,.18],[.33,.18],[0,0]];
        return enc.props=coords.map(([x,y],i)=>({x:x*enc.width,y:y*enc.height,r:Math.min(56,enc.width*.036),spec:a.biomes[i%4].hazards[0],phase:i,hp:120+orderScale()*6,max:120+orderScale()*6,disabled:0}));}
    function expArenaSolid(x,y,r){const e=expEncounter;if(!e)return false;const rx=e.width/2-r,ry=e.height/2-r;if(e.shape==='circle'||e.shape==='oval'){if((x/rx)**2+(y/ry)**2>1)return true;}else if(Math.abs(x)>rx||Math.abs(y)>ry)return true;return expProps(e).some(o=>o.disabled<=0&&hyp(x-o.x,y-o.y)<r+o.r);}
    function expArenaResolve(p){const e=expEncounter;if(!e)return;const rx=e.width/2-p.r,ry=e.height/2-p.r;if(e.shape==='circle'||e.shape==='oval'){const d=Math.sqrt((p.x/rx)**2+(p.y/ry)**2);if(d>1){p.x/=d;p.y/=d;}}else{p.x=cl(p.x,-rx,rx);p.y=cl(p.y,-ry,ry);}for(const o of expProps(e)){if(o.disabled>0)continue;const d=hyp(p.x-o.x,p.y-o.y),r=o.r+p.r;if(d<r){p.x=o.x+(d?(p.x-o.x)*r/d:r);p.y=o.y+(d?(p.y-o.y)*r/d:0);}}}
    function drawExpArena(c){const e=expEncounter,a=expedition(),w=e.width,h=e.height;c.fillStyle='#080d17';c.fillRect(0,0,vw,vh);c.save();c.translate(-cam.x,-cam.y);c.fillStyle='#142332';c.strokeStyle=a.biomes[0].color;c.lineWidth=7;c.beginPath();if(e.shape==='circle'||e.shape==='oval')c.ellipse(0,0,w/2,h/2,0,0,TAU);else c.rect(-w/2,-h/2,w,h);c.fill();c.stroke();c.clip();c.globalAlpha=.22;for(let x=-w/2;x<w/2;x+=45){c.fillStyle=a.biomes[Math.floor((x+w/2)/(w/4))%4].color;c.fillRect(x,-h/2,1,h)}for(let y=-h/2;y<h/2;y+=45){c.fillStyle=a.biomes[Math.floor((y+h/2)/(h/4))%4].color;c.fillRect(-w/2,y,w,1)}c.globalAlpha=1;c.save();c.strokeStyle=a.biomes[1].color;c.globalAlpha=.23;c.lineWidth=5;if(galaxy==='asterion'){c.fillStyle=a.biomes[0].color;c.fillRect(-w/2,-38,w,76);for(const x of [-w*.23,w*.23]){c.fillStyle='#bad0d4';c.fillRect(x-48,-50,96,100);}}else if(galaxy==='thalass'){for(const k of [-1,1]){c.beginPath();c.arc(k*w*.17,0,110,0,TAU);c.stroke();}}else if(galaxy==='velar'){c.beginPath();c.arc(0,0,160,0,TAU);c.stroke();for(let i=0;i<12;i++){const a=i*TAU/12;c.beginPath();c.moveTo(Math.cos(a)*140,Math.sin(a)*140);c.lineTo(Math.cos(a)*160,Math.sin(a)*160);c.stroke();}}else if(galaxy==='nox'){c.fillStyle='#00040e';c.beginPath();c.arc(0,0,235,0,TAU);c.fill();c.strokeStyle=a.biomes[1].color;c.lineWidth=13;c.stroke();}else{c.beginPath();c.arc(0,0,175,0,TAU);c.stroke();}c.restore();for(const o of expProps(e)){const period=Math.max(2.5,6-2*(1-(boss?boss.hp/boss.max:0))),phase=(expArenaTime+o.phase*1.1)%period;c.globalAlpha=o.disabled>0?.25:1;window.NeonExpeditions.sprite(c,o.spec?.art,o.x,o.y,o.r*2.7);c.globalAlpha=1;if(phase>period-.8&&o.disabled<=0){c.strokeStyle=a.biomes[o.phase%4].color;c.globalAlpha=.46;c.beginPath();c.arc(o.x,o.y,o.r*2.15,0,TAU);c.stroke();c.globalAlpha=1;}}c.restore();}
    function expEnter(site,final=false){const a=expedition();if(!a||expEncounter||boss)return;const d=final?a.final:site.spec.boss||site.spec.captain,arenaSpec=final?d.arena:null;expEncounter={site,final,label:d.name.toUpperCase(),shape:/circle|circular/i.test(arenaSpec?.shape||'')?'circle':/rect|square|cuadr/i.test(arenaSpec?.shape||'')?'rect':'oval',width:Number(arenaSpec?.width)||1400,height:Number(arenaSpec?.height)||1100,saved:{players:players.map(p=>({x:p.x,y:p.y})),E,B,EB,G,PK}};expArenaTime=0;riftMode=true;E=[];B=[];EB=[];G=[];PK=[];expCombat.clearFields();if(site)world.consume(site);for(const [i,p]of players.entries()){p.x=(i-(players.length-1)/2)*54;p.y=120;clearFlight(p);p.inv=Math.max(p.inv,1.3);}boss=expCombat.createBoss(d,0,-185,crewCount(),final?'final':site.type);expArenaResolve(boss);if(site?.type==='ship'){const key=site.spec.minionId;for(let i=0;i<3;i++){const q=expCombat.stats(key,wave,mainTime);if(q)E.push({...q,t:key,x:(i-1)*100,y:-45,cd:0,ph:i,hit:0,deck:false,expMinion:true});}}$('bossName').textContent=boss.nm.toUpperCase();$('bossBar').classList.remove('hidden');$('eternityStatus').textContent=expName().toUpperCase();centerCam(true);bn(boss.nm.toUpperCase()+' · CONTACTO');sfx('boom');}
    function expVictory(b){if(!expEncounter){boss=null;bn(b.nm.toUpperCase()+' · ECO DERROTADO');$('bossBar').classList.add('hidden');score+=5000;return;}const e=expEncounter,site=e.site;let notice='ENCUENTRO SUPERADO';if(e.final){expDefeatedAt=Math.floor(mainTime);if(!privateAdminBuild&&!practiceGalaxy&&!continuation){const ids={kairon:'heart-kairon',asterion:'asterion',thalass:'thalass',velar:'velar',nox:'nox'};const result=window.NeonCampaign?.completeRun?.({galaxyId:galaxy,owner:campaignOwner,runId:campaignRunId,mode,outcome:'victory',finalBossDefeated:true,bossId:ids[galaxy],elapsedSeconds:expDefeatedAt,preview:false,resumed:false,assisted:false});notice=result?.unlockedGalaxy?'NUEVA GALAXIA DESBLOQUEADA':'JEFE FINAL DERROTADO';}}else if(site?.type==='ship'){for(const p of active()){p.expeditionWeapon=site.spec.weapon.id;p.burstLeft=0;p.shoot=0;}notice='ARMA EQUIPADA · '+site.spec.weapon.name.toUpperCase();}else if(site){const r=site.spec.reward;if(r.kind==='xp'){for(const p of active())grantXp(p,Number(r.value)||900);notice='+'+r.value+' XP';}else if(r.kind==='weapon'){for(const p of active()){p.expeditionWeapon=r.weapon?.id||r.value;p.burstLeft=0;p.shoot=0;}notice='ARMA EQUIPADA · '+r.name.toUpperCase();}else if(r.kind==='outfit'){if(!privateAdminBuild&&!practiceGalaxy)window.NeonCampaign?.claimOutfit?.({galaxyId:galaxy,owner:campaignOwner,mode,runId:campaignRunId,encounterId:site.spec.id,outfitId:r.value,defeated:true,preview:false,assisted:false,resumed:false});notice='ATUENDO · '+r.name.toUpperCase();}}
        const point={x:b.x,y:b.y,r:38};expArenaResolve(point);portal={x:point.x,y:point.y,at:mainTime,victory:true,openedAt:T};boss=null;expCombat.clearFields();for(const p of active())p.inv=Math.max(p.inv,2);$('bossBar').classList.add('hidden');bn(notice+' · CRUZA EL PORTAL');fx(point.x,point.y,'#fff0bd',120,350);sfx('boom');}
    function expReturn(){const e=expEncounter;if(!e)return;const wasFinal=e.final,prior=e.saved;portal=null;expEncounter=null;riftMode=false;expCombat.clearFields();E=prior.E;B=prior.B;EB=[];G=prior.G;PK=prior.PK;for(const [i,p]of players.entries()){const q=prior.players[i];p.x=q.x;p.y=q.y;clearFlight(p);p.inv=Math.max(p.inv,2);resolveBattle(p);}if(wasFinal){endless=true;endlessWave=0;nextWave();}spawnT=.7;sector='';centerCam(true);bn(wasFinal?'SUPERVIVENCIA SIN FIN':'TRÁNSITO COMPLETADO');sfx('boom');}
    function expEndlessPack(){endlessWave++;const a=expedition(),p=active()[0];if(!a||!p)return;const living=E.filter(e=>e.andromedaMini&&e.hp>0).length;for(let i=0;i<Math.min(1+Math.floor(endlessWave/4),3,Math.max(0,5-living));i++){const s=a.minibosses[(endlessWave+i)%a.minibosses.length],m=expCombat.createMini(s.id,p.x+210+i*72,p.y-170,crewCount());if(m){m.hp=m.max=Math.round(m.max*(1+endlessWave*.12));resolveBattle(m);E.push(m);}}if(!boss&&endlessWave%3===0){boss=expCombat.createBoss(a.final,p.x+320,p.y-240,crewCount(),'echo');boss.hp=boss.max=Math.round(boss.max*(1+endlessWave*.15));$('bossName').textContent=boss.nm.toUpperCase()+' · ECO';$('bossBar').classList.remove('hidden');}}
    function expTick(dt,p){if(!p||!expCombat)return;expCombat.tickFields(dt,active(),hurt);if(expEncounter){expArenaTime+=dt;for(const o of expProps(expEncounter)){if(o.disabled>0){o.disabled=Math.max(0,o.disabled-dt);if(!o.disabled)o.hp=o.max;}}if(expEncounter.final){const ratio=boss?boss.hp/boss.max:0;for(const [i,point]of expProps(expEncounter).entries()){const period=Math.max(2.5,6-2*(1-ratio)),phase=(expArenaTime+i*1.1)%period;if(phase<dt&&expArenaTime>1&&point.disabled<=0)for(const pilot of active())if(hyp(pilot.x-point.x,pilot.y-point.y)<point.r*2.15)hurt(pilot,12+orderScale());}if(boss&&ratio<.65&&!boss.expReinforce){boss.expReinforce=true;for(let i=0;i<2;i++){const s=expedition().minibosses[i],m=expCombat.createMini(s.id,i?210:-210,-50,crewCount());expArenaResolve(m);E.push(m);}}}return;}
        if(!endless&&!boss&&mainTime>=(practiceGalaxy?120:finalStart)){expEnter(null,true);return;}
        if(!boss){const site=active().map(p=>world.siteAt?.(p.x,p.y,seed)).find(Boolean);if(site){expEnter(site);return;}}
        if(!endless&&mainTime>=(practiceGalaxy?20:70)){const idx=Math.min(4,Math.floor(mainTime/(practiceGalaxy?20:115))),s=expedition().minibosses[idx];if(s&&!expMinis.has(s.id)){expMinis.add(s.id);const m=expCombat.createMini(s.id,p.x+220,p.y-130,crewCount());resolveBattle(m);E.push(m);bn(s.name.toUpperCase());}}}
    function orderScale(){return (window.NeonExpeditions.order.indexOf(galaxy)+1)*5;}
    function deployAndromedaMini(p, force = false) {
        if (!p || !andromeda() || !andCombat()?.createMini || (!force && mainTime < (practiceGalaxy ? 20 : 80))) return null;
        const id=miniZones[World.biome(p.x,p.y).id];
        if (!id || expeditionMinis.has(id)) return null;
        const offset=p.x>=0?200:-200;
        const mini=andCombat().createMini(id,p.x+offset,p.y-115,crewCount());
        if (!mini) return null;
        expeditionMinis.add(id); resolveBattle(mini); E.push(mini);
        bn((andCombat().minis?.[id]?.name || 'MINIJEFE').toUpperCase()); sfx('boom');
        return mini;
    }
    function update(dt) {
        T += dt; if(expEncounter && expEncounter.final && !portal?.victory)mainTime+=dt; if (!riftMode) { if (!finalStarted) waveT += dt; if(!portal?.victory)mainTime += dt } hurtF = Math.max(0, hurtF - dt * 2); shake = Math.max(0, shake - dt * 30);
        const exposing = boss?.final && !boss.exposed && mainTime >= Foes.vulnerableAt;
        if (exposing) exposeEternity(boss);
        const primary = players[0];
        for (const p of active()) movePlayer(dt, p, p.id ? (mode === 'local' ? keys : remoteKeys[p.id] || {}) : keys, mode === 'local' ? (p.id ? moves.p2 : moves.p1) : mapControls(!!p.id));
        P = primary;
        if (st === 'ended') return;
        if(portal?.victory){if(!portal.cleaned){portal.cleaned=true;E=[];B=[];EB=[];G=[];PK=[];}if(T-portal.openedAt>=1.15 && active().some(p=>hyp(p.x-portal.x,p.y-portal.y)<35)){if(expEncounter)expReturn();else enterEndless();}return;}
        if (!campaignGalaxy() && !riftMode && !finalStarted && !endless && mainTime >= finalStart) startFinal();
        if (andromeda() && !boss && mainTime >= (practiceGalaxy ? 120 : finalStart) && active().length) {
            boss = andCombat().createPrism(primary.x+180,primary.y-155,crewCount()); resolveBattle(boss);
            $('bossName').textContent='EL PRISMA VIVIENTE'; $('bossBar').classList.remove('hidden');
            bn('EL PRISMA VIVIENTE · CONTACTO'); sfx('boom');
        }
        if(andromeda()) deployAndromedaMini(primary);
        if(expedition() && st==='playing') { expTick(dt,active()[0]||primary); if(portal?.victory||st==='ended')return; }
        if (!riftMode && !finalStarted) world?.tick(dt, seed, active(), { claim: (p, o) => {
            const old = p.hp; p.hp = Math.min(p.max, p.hp + o.heal); const earned = grantXp(p, o.xp); score += 60;
            FT.push({ x: o.x, y: o.y - 22, t: '+' + earned + ' XP / +' + Math.round(p.hp - old) + ' HP', l: 1.3, c: '#a4ffcf' });
            fx(o.x, o.y, '#a4ffcf', 22, 120); sfx('lvl');
        }, chart: (p,o,target) => {
            bn(target ? 'CARTÓGRAFO · RUTA A '+target.name.toUpperCase() : 'CARTÓGRAFO · ASTROS YA ESTABILIZADOS');
            fx(o.x,o.y,'#ffd082',26,145); sfx('lvl');
        }, hurt });
        if (st === 'ended') return;
        if(!riftMode && !finalStarted && andromedaObjects) andromedaObjects.tick(dt,active(),{
            hurt, canLand:(x,y,r)=>!battleSolid(x,y,r)&&!World.isHazard?.(x,y,r,seed)&&!andromedaObjects.isHazard?.(x,y,r),
            onJump:(p,from,to)=>{clearFlight(p);p.inv=Math.max(p.inv,.65);fx(from.x,from.y,'#9b93ff',12,135);fx(to.x,to.y,'#a5eaff',18,155);centerCam(true);bn('TRÁNSITO · SALTO COMPLETADO');sfx('boom');},
            onRelic:(p,o)=>{const xp=grantXp(p,Math.max(1,o.xp||12)); if(o.heal)p.hp=Math.min(p.max,p.hp+o.heal);fx(o.x,o.y,'#ffd3a0',18,120);bn('RESTO ESTELAR · +'+xp+' XP');sfx('lvl');}
        });
        if (st === 'ended') return;
        choicesAfter(); if (st !== 'playing') return;
        for (const p of active()) { if (st === 'ended') break; attackPlayer(dt, p); }
        P = primary;
        if (st === 'ended') return;
        if (!campaignGalaxy() && !arena && !finalStarted && !endless) {
            const ton = Dark && world?.celestialAt && active().map(p => world.celestialAt(p.x, p.y, seed)).find(Boolean);
            if (ton) { enterRift(null, ton); return; }
            if (Ships && mainTime >= shipRetryAt) for (const p of active()) {
                const site = areaShips(p.x,p.y,110).find(s => hyp(s.x-p.x,s.y-p.y) < Math.max(26,s.r*.55));
                if (site) { enterShip(site); return; }
            }
            if (portal && mainTime > portal.at) portal = null;
            if (!portal && (mainTime >= nextPortalAt || mainTime >= portalGateAt && crewLevel() >= nextPortalLevel)) openPortal();
            if (portal && active().some(p => hyp(p.x - portal.x, p.y - portal.y) < 34)) { enterRift(); return }
        }
        if (!arena) for (const dead of players) if (dead.hp <= 0 && !dead.offline) {
            const ally = closestPlayer(dead.x, dead.y);
            dead.revive = ally && hyp(ally.x - dead.x, ally.y - dead.y) < 66 ? dead.revive + dt : Math.max(0, dead.revive - dt * 1.2);
            if (dead.revive >= 2) { dead.hp = Math.ceil(dead.max * .3); clearFlight(dead); dead.inv = 2; dead.revive = 0; fx(dead.x, dead.y, '#94ffc2', 24, 120); sfx('lvl'); bn('P' + (dead.id + 1) + ' REANIMADO') }
        }
        if (!arena && !finalStarted && !expEncounter) {
            spawnT -= dt;
            if (spawnT <= 0) {
                const { interval, unitPack, cap, crew } = Foes.wavePlan(wave, crewCount());
                const normalCount = E.length - (WaveRift?.count(E) || 0);
                if (normalCount < cap) {
                    // Preserve frame overshoot without spawning an unbounded catch-up burst.
                    spawnT = Math.max(0, spawnT + interval);
                    const whole = Math.floor(unitPack), burst = crew * (whole + (unitPack > whole && R() < unitPack - whole ? 1 : 0));
                    const pilots = crew > 1 ? active() : [], at = pilots.length > 1 ? (R() * pilots.length) | 0 : 0;
                    // Four ordinary batches plus three reinforcements replace four old batches.
                    const reinforcement = Foes.isReinforcementBatch(waveSpawnPacks++);
                    for (let n = 0, size = Math.min(burst, cap - normalCount); n < size; n++) spawn(campaignGalaxy() ? andCombat().choose((World.biome?.(P.x,P.y) || World.district(P.x,P.y,seed))?.id,mainTime,wave,R) : Foes.choose(mainTime, wave, R), null, pilots.length ? pilots[(at+n) % pilots.length] : undefined, reinforcement);
                } else spawnT = 0;
            }
            if (waveT >= 33) nextWave();
        }
        if(boss?.expeditionBoss&&boss.hp>0)expCombat.tickBoss(boss,active(),dt,expControl());
        else if (boss?.prism && boss.hp > 0) andCombat().tickPrism(boss,active(),dt,{ move:(body,x,y,step)=>{glide(body,x,y,step,10);resolveBattle(body);}, shot:b=>{if(EB.length<230) EB.push(b);},hurt });
        else if (boss?.final || boss?.hp > 0) bossAI(dt);
        if (exposing && st === 'playing') bn(exposedBanner);
        if (arena?.failed || riftPhase === 'fight' && arena && !arena.ton && T - arena.at >= (arena.ship ? 140 : RIFT_TIME)) { returnFromRift(false); return }
        if (st === 'ended') return;
        for (let i = 0; i < E.length; i++) {
            const e = E[i];
            if (e.andromedaMini) {
                if(expedition()){expCombat.tickMini(e,active(),dt,expControl());continue;}
                andCombat().tickMini(e,active(),dt,{ move:(body,x,y,step)=>{glide(body,x,y,step,10);resolveBattle(body);}, shot:b=>{if(EB.length<230) EB.push(b);},hurt });
                continue;
            }
            if (WaveRift?.spec(e.t)) {
                WaveRift.tickBoss(e,closestPlayer(e.x,e.y),dt,{ shot:b=>{if(EB.length<230)EB.push(b)},
                    move:(body,x,y,step)=>glide(body,x,y,step,body.burst>0?32:11),resolve:resolveBattle,hurt });
                continue;
            }
            if (e.echo) { echoAI(e, dt); continue; } e.hit = Math.max(0, e.hit - dt); e.cd -= dt; e.oh = (e.oh || 0) - dt; e.ph += dt; const p = closestPlayer(e.x, e.y); if (!p) break;
            if(e.deckGuard) { if(e.hp>0)tickDeckGuard(e,p,dt); continue; }
            const dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy) || 1; if (d > Math.max(1600, Math.max(vw, vh) * 1.6)) { E.splice(i--, 1); continue } const vector = { dx, dy, d, dt }, fire = b => { if (EB.length < 230) EB.push(b); }; const { ux, uy, pace, contact } = (campaignGalaxy() && andCombat().steer?.(e,vector,fire,expedition()?expControl():undefined)) || Foes.steer(e,vector,fire);
            Foes.tickSupport(e,E,dt,(target,kind,color,amount)=>{
                fx(target.x,target.y,color,8,95);
                if(FT.length<64) FT.push({x:target.x,y:target.y-target.r-14,
                    t:(kind==='heal'?'+':'ESCUDO +')+Math.ceil(amount),l:.68,c:color});
            });
            e.slow = Math.max(0, (e.slow || 0) - dt);
            const speed = e.sp * pace * (e.slow ? .48 : 1); let courseX = ux, courseY = uy;
            if (battleSolid(e.x + ux * (e.r + 7), e.y + uy * (e.r + 7), e.r)) {
                const side = e.way || (e.way = Math.sin(e.ph) > 0 ? 1 : -1);
                courseX = ux * .28 - uy * side; courseY = uy * .28 + ux * side;
            } else e.way = 0;
            glide(e, courseX * speed, courseY * speed, dt, e.burst > 0 ? 48 : (e.wind > 0 || e.slow ? 20 : 10));
            if (!riftMode && !finalStarted && world?.applyCelestialGravity) {
                world.applyCelestialGravity(e, dt, seed);
                if (world.celestialAt(e.x, e.y, seed)) { E.splice(i--, 1); continue; }
            }
            resolveBattle(e);
            if (hyp(p.x - e.x, p.y - e.y) < e.r + p.r && e.cd <= 0 && contact) { hurt(p, e.d); e.cd = .8 }
        }
        Foes.separateCrowd(E, finalStarted || expEncounter ? resolveBattle : null);
        for (let i = B.length - 1; i >= 0; i--) {
            if (st === 'ended') return;
            const b = B[i]; if (b.hm) { const t = nearest(b.x, b.y, 500); if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x), c = Math.atan2(b.vy, b.vx), n = c + Math.atan2(Math.sin(a - c), Math.cos(a - c)) * Math.min(1, dt * 6); b.vx = Math.cos(n) * 340; b.vy = Math.sin(n) * 340 } }
            if(expedition()&&b.expKind){b.expAge+=dt;const owner=players.find(p=>p.id===b.owner);if(['boomerang','reverse','return'].includes(b.expKind)&&owner&&b.expAge>b.expLife*.48){const a=Math.atan2(owner.y-b.y,owner.x-b.x),sp=hyp(b.vx,b.vy);b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;}else if(['curve','orbit','pendulum','spiral','zigzag'].includes(b.expKind)){const a=Math.sin(b.expAge*9)*dt*3,v=b.vx;b.vx=v*Math.cos(a)-b.vy*Math.sin(a);b.vy=v*Math.sin(a)+b.vy*Math.cos(a);}}b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; let impact = null, gone = b.life <= 0 || (!riftMode || !!expEncounter) && battleSolid(b.x, b.y, b.r); if (!gone) { for (const e of E) if (e !== b.ig && !b.ricochetHits?.includes?.(e) && targetable(e) && hyp(e.x - b.x, e.y - b.y) < b.r + e.r) { dmg(e, b.d, players.find(p => p.id === b.owner)); fx(b.x, b.y, b.c, 3, 70); if (b.pi > 0) { b.pi--; b.ig = e } else if (campaignGalaxy() && b.bounces > 0 && andCombat().ricochet(b,e,E,boss)) { b.ig = e; break } else { impact = e; gone = true; break } } }
            if(expEncounter&&gone){const q=expProps(expEncounter).find(o=>o.disabled<=0&&hyp(b.x-o.x,b.y-o.y)<o.r+b.r);if(q){q.hp-=b.d;if(q.hp<=0){q.disabled=4;fx(q.x,q.y,'#bdfaff',12,90);}}} if (!gone && targetable(boss) && hyp(boss.x - b.x, boss.y - b.y) < b.r + boss.r) { dmg(boss, b.d, players.find(p => p.id === b.owner)); fx(b.x, b.y, '#ff4d9d', 4, 80); impact = boss; gone = true } if (gone) { if(expedition()&&b.expKind==='split'&&impact&&B.length<375){const a=Math.atan2(b.vy,b.vx);for(const q of [-.6,0,.6])B.push({owner:b.owner,x:b.x,y:b.y,vx:Math.cos(a+q)*420,vy:Math.sin(a+q)*420,r:3,life:.45,d:b.d*.45,pi:0,c:b.c,ig:impact});}if(expedition()&&b.expKind==='pull'){for(const e of E)if(!e.andromedaMini){const d=hyp(e.x-b.x,e.y-b.y);if(d>2&&d<125){e.x+=(b.x-e.x)*.34;e.y+=(b.y-e.y)*.34;resolveBattle(e);}}}explodePrimary(b, impact); B.splice(i, 1) }
        }
        for (let i = EB.length - 1; i >= 0; i--) {
            const b = EB[i];
            if(expedition()&&!riftMode){World.reflectShot?.(b,seed);Foes.stepShot(b,b.turn?closestPlayer(b.x,b.y):null,dt*(World.shotFactor?.(b,seed)||1));}else Foes.stepShot(b, b.turn ? closestPlayer(b.x, b.y) : null, dt);
            if (b.life <= 0 || !b.area && (!riftMode || !!expEncounter) && battleSolid(b.x, b.y, b.r)) { EB.splice(i, 1); continue; }
            if (b.mine) {
                if (b.arm > 0) continue;
                if (!(b.detonate > 0)) {
                    const p = closestPlayer(b.x, b.y);
                    if (p && hyp(b.x - p.x, b.y - p.y) <= b.area * .51 + p.r) {
                        b.detonate = .45; b.life = Math.max(b.life, .52);
                    }
                    continue;
                }
                if ((b.detonate -= dt) > 0) continue;
                b.mine = false; b.flashArea = true; b.life = .24;
            }
            const radius = Foes.shotRadius(b);
            if (b.flashArea) {
                if (!b.impacted) {
                    b.impacted = true;
                    for (const p of active()) if (hyp(b.x - p.x, b.y - p.y) <= radius + p.r) hurt(p, b.damage ?? 10);
                    fx(b.x, b.y, b.color, 9, 130);
                }
                continue;
            }
            const p = closestPlayer(b.x, b.y);
            if (p && radius > 0 && hyp(b.x - p.x, b.y - p.y) < radius + p.r) {
                EB.splice(i, 1);
                if (b.status) shipHit(p, b.damage ?? 10, b); else hurt(p, b.damage ?? 10);
            }
        }
        if (arena?.failed) { returnFromRift(false); return }
        if (st === 'ended') return;
        for (let i = G.length - 1; i >= 0; i--) {
            const g = G[i], p = closestPlayer(g.x, g.y); if (!p) break; const d = hyp(p.x - g.x, p.y - g.y);
            if (d < p.r + 6) { G.splice(i, 1); grantXp(p, g.core ? Math.max(12, p.next - p.xp + g.v) : g.v, !g.core && g.reinforcement); score += 5; if (g.core) riftPhase = 'upgrades'; continue }
            if (d < (g.core ? 140 : p.mag) || g.m) { g.m = 1; const a = Math.min(d, (420 + Math.max(0, p.mag - 95) * .8) * dt) / d; g.x += (p.x - g.x) * a; g.y += (p.y - g.y) * a }
            if (!g.core && d > Math.max(1800, Math.max(vw, vh) * 1.8)) G.splice(i, 1);
        }
        for (let i = PK.length - 1; i >= 0; i--) {
            const k = PK[i], p = closestPlayer(k.x, k.y); if (!p) break; const d = hyp(k.x - p.x, k.y - p.y);
            if (d < p.r + 12) { PK.splice(i, 1); const t=Pilots?.fieldSupply(p,players) || '+25 HP'; FT.push({ x: p.x, y: p.y - 20, t, l: 1.15, c: Pilots?.kits[p.pilotClass]?.color || '#8bffbd' }) }
            else if (d > 1800) PK.splice(i, 1)
        }
        for (let i = E.length - 1; i >= 0; i--)if (E[i].hp <= 0) killE(i); if(boss?.expeditionBoss&&boss.hp<=0){expVictory(boss);return;} if (boss?.prism && boss.hp <= 0) { finish(true); return; } if (boss && !boss.final && boss.hp <= 0) { killB(); if (st === 'levelup') return }
        tickWaveRift();
        if (st === 'playing') choicesAfter();
        if (st === 'levelup') return;
        for (let i = FX.length - 1; i >= 0; i--) { const p = FX[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy *= .93; if (p.l <= 0) FX.splice(i, 1) }
        for (let i = FT.length - 1; i >= 0; i--) { const f = FT[i]; f.l -= dt; f.y -= 28 * dt; if (f.l <= 0) FT.splice(i, 1) }
        for (let i = RG.length - 1; i >= 0; i--) { const g = RG[i]; g.l -= dt; g.r = g.max * (1 - g.l / .5); if (g.l <= 0) RG.splice(i, 1) }
    }
    const outfits = { ember: ['#ffd4c3', '#a15a4f', '#fff085', '#c2544f'], ion: ['#dfecfd', '#5057a6', '#a4ffef', '#645bc5'], void: ['#ead7ff', '#62448c', '#fc95e9', '#78449b'] };
    const COLOR = [['#d9e7f2', '#638aab', '#6affed', '#2a657d'], ['#ffcadc', '#976b99', '#fff1a7', '#915279']];
    COLOR.push(['#c6f0bf','#518b70','#c7ff9a','#34583b'],['#e3ceff','#916caf','#efc2ff','#593d7d']);
    const RIM = ['#5af4f5', '#ff8ab7', '#b7ff99', '#d6afff'];
    const vis = (x, y, pad = 110) => x >= cam.x - pad && x <= cam.x + vw + pad && y >= cam.y - pad && y <= cam.y + vh + pad;
    function block(x, y, w, h, c) { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), w, h) }
    function drawJets(x, y, angle, radius, color, strength) {
        const dx = Math.cos(angle), dy = Math.sin(angle), low = prefs().graphics === 'low';
        const length = strength * (low ? 10 : 10 + Math.sin(T * 29) * 3);
        for (const side of [-1, 1]) {
            const px = x - dx * radius - dy * side * radius * .43;
            const py = y - dy * radius + dx * side * radius * .43;
            const dots = low ? 2 : 4;
            for (let i = dots; i >= 1; i--) {
                const d = i * length / dots, w = i === 1 ? 3 : 2;
                block(px - dx * d - 1, py - dy * d - 1, w, w, i === 1 ? '#edffff' : color);
            }
        }
    }
    function drawBossFlash(b) {
        if (!b.fireFx || b.fireFx.until <= T || !vis(b.x, b.y)) return;
        const { angle, color, until } = b.fireFx, f = 1 - (until - T) / .22;
        const px = b.x + Math.cos(angle) * b.r * .75, py = b.y + Math.sin(angle) * b.r * .75;
        cx.save(); cx.globalAlpha = 1 - f;
        const size = 5 + f * 13;
        block(px - size, py - 2, size * 2, 4, color);
        block(px - 2, py - size, 4, size * 2, color);
        block(px - 2, py - 2, 4, 4, '#fff3d4');
        cx.restore();
    }
    function drawLeapFlight(b) {
        const flight = CombatArt?.leapFlight({ fromX: b.x, fromY: b.y, ...b.leap });
        if (!flight || !vis(flight.x, flight.y)) return;
        const low = prefs().graphics === 'low', t = b.echo ? b.tEcho : b.t;
        const model = b.echo ? b : { ...b, t: 'eternity' };
        const hue = b.echo ? '#9eb6ff' : '#ff8fc9';
        if (flight.launched && !low) {
            cx.save(); cx.globalAlpha = .22;
            for (const gap of [12, 28]) {
                const trail = CombatArt.leapFlight({ ...b.leap, left: b.leap.left + gap / 230 });
                if (trail) Foes.draw(cx, { ...model, x: trail.x, y: trail.y, r: b.r * trail.scale }, t, { bob: 0 });
            }
            cx.restore();
        }
        if (flight.launched) drawJets(flight.x, flight.y, flight.angle, b.r * .72, hue, 2.2);
        Foes.draw(cx, { ...model, x: flight.x, y: flight.y, r: b.r * flight.scale }, t, { bob: low ? 0 : flight.bob });
        if (b.echo) drawEnemyHealth(b, flight.x, flight.y + (low ? 0 : flight.bob), b.r * flight.scale);
    }
    function drawEnemyHealth(e, x = e.x, y = e.y, r = e.r, always = false) {
        // The small drones start at 3 HP. A surviving hit must show even below 4 HP.
        if (!(e.hp > 0) || !Number.isFinite(e.max) || !(e.max > 0) || (!always && e.hp >= e.max)) return;
        const width = Math.max(14, Math.min(92, Math.round(r * 2)));
        const left = Math.round(x - width / 2);
        // Current mob art can extend beyond its collision radius.
        const top = Math.round(y - Math.max(15, r * 1.48) - (e.brood ? 11 : 8));
        const filled = Math.max(1, Math.min(width - (e.hp < e.max ? 1 : 0), Math.round(width * e.hp / e.max)));
        block(left, top, width, 4, '#090d19');
        block(left, top, filled, 2, e.c || '#ff668b');
    }
    function drawE(e) {
        if (e.deckGuard) {
            drawShipWarning(e.deckWarning); drawShipWarning(e.deckBeam,true);
            if (vis(e.x,e.y,62)) {
                if (!ShipArt?.drawDeckGuard?.(cx,e,T)) Foes.draw(cx,e,T,{ flash:e.hit>0 });
                const r=e.r;
                drawEnemyHealth(e, e.x, e.y, r, true);
                cx.font='bold 11px monospace';cx.fillStyle=e.c;cx.textAlign='center';
                cx.fillText(Ships.crewGuards[e.deckGuard]?.name||'',Math.round(e.x),Math.round(e.y-Math.max(15,r*1.48)-14));
            }
            return;
        }
        if (e.supportMark && (vis(e.x,e.y,270) || vis(e.supportMark.x,e.supportMark.y,30)) ||
            e.enemyShield > 0 && vis(e.x,e.y)) Foes.drawSupport(cx,e,T);
        if (!vis(e.x, e.y)) {
            if (e.wind > 0 && (e.targetMark ? vis(e.targetMark.x, e.targetMark.y, 90) : vis(e.x, e.y, 670)))
                Foes.drawWarning(cx, e, T);
            return;
        }
        const r = e.r, low = prefs().graphics === 'low', bob = low ? 0 : Math.round(Math.sin(T * 3.2 + e.ph * .17 + e.r) * 2), near = closestPlayer(e.x, e.y);
        const velocity = hyp(e.flightX || 0, e.flightY || 0);
        if ((e.burst > 0 || !low) && velocity > 18) drawJets(e.x, e.y, Math.atan2(e.flightY,e.flightX), r * .8, e.c, e.burst > 0 ? 1.8 : .45);
        const look = { bob, flip: !!near && near.x < e.x, flash: e.hit > 0 };
        cx.save();cx.translate(e.x,e.y);cx.scale(1.12,1.12);cx.translate(-e.x,-e.y);
        if (!campaignGalaxy() || !andCombat().draw(cx,e,T,look)) Foes.draw(cx,e,T,look);
        cx.restore();
        if (e.deck) {
            for(const side of [-1,1]) {
                block(e.x+side*(r+3)-1,e.y+r+4,3,2,e.c);
                block(e.x+side*(r+1)-1,e.y+r+6,3,2,e.c);
            }
        }
        drawBossFlash(e);
        drawEnemyHealth(e, e.x, e.y + bob, r*1.12);
    }
    const PILOT_DRAW_SIZE = 55; // Render only; makePlayer's collision radius is unchanged.
    function visiblePilotGear(p) {
        const outfit = p.pilotClass && p.pilotClass !== 'explorer' ? p.pilotLook?.outfit : p.suit?.helmet || p.skin;
        return null;
    }
    function drawPilotGear(p, x, y, bob) {
        const gear = visiblePilotGear(p);
        if (!gear) return;
        const aim = p.aim || 0, dx = Math.cos(aim), dy = Math.sin(aim), side = dx < 0 ? -1 : 1;
        // The socket follows the sprite's near shoulder and the same aim sent to co-op guests.
        cx.save();
        cx.translate(Math.round(x + dx * 10 - dy * side * 4), Math.round(y + bob + 3 + dy * 10 + dx * side * 4));
        cx.rotate(aim);
        if (gear === 'repulsor') {
            block(-3,-4,15,9,'#300f22'); block(-1,-3,11,7,'#ad3c49');
            block(1,-2,7,3,'#ec6a52'); block(7,-3,4,7,'#f8c56d');
            block(10,-2,3,5,'#347e9f'); block(11,-1,2,3,'#c7ffff');
            if (prefs().graphics !== 'low') {
                const pulse = .38 + .22 * Math.sin(T * 24);
                cx.globalAlpha *= pulse; block(12,-2,3,5,'#65eaff');
            }
        } else {
            block(-3,-4,12,9,'#141b2a'); block(-2,-3,8,7,'#506384');
            block(1,-3,4,2,'#acbdcf'); block(5,-2,11,4,'#602c46');
            block(6,-1,10,2,'#bea398'); block(13,-8,10,16,'#182432');
            block(14,-7,8,14,'#5d708c'); block(15,-7,5,12,'#8fa6c3');
            block(16,-6,5,3,'#e1f3ff'); block(16,3,5,2,'#405672');
        }
        cx.restore();
    }
    function drawP(p) {
        if (!vis(p.x, p.y, 52)) return; const x = p.x, y = p.y, dead = p.hp <= 0, mine = p === actor(), c = RIM[p.id];
        if (dead) { block(x - 15, y - 4, 30, 8, '#110e23'); block(x - 9, y - 2, 18, 4, c); block(x - 14, y + 11, 28, 3, '#211934'); block(x - 14, y + 11, 14 * p.revive, 3, '#94ffc2') }
        else {
            orbits(p, (ox, oy) => { block(ox - 6, oy - 6, 12, 12, p.fusion ? '#7835a1' : '#402429'); block(ox - 4, oy - 4, 8, 8, p.fusion ? '#e293ff' : '#ffb25e'); block(ox - 2, oy - 2, 4, 4, '#fff5b4') });
            const thrust = p.moving || p.dash > 0, bob = prefs().graphics === 'low' ? 0 : Math.round(Math.sin(T * 3.8 + p.id) * (thrust ? 1 : 2.5));
            if (p.inv > 0 && (T * 20 | 0) % 2) cx.globalAlpha = .55;
            if (thrust) drawJets(x, y + bob, Math.atan2(p.dirY, p.dirX), 14, c, p.dash > 0 ? 2 : 1);
            // Keep the floats/boots in one pose: the jet does the work, not a walk cycle.
            cx.save(); cx.translate(x,y); cx.rotate(p.lean || 0); cx.translate(-x,-y);
            if (!window.NeonSpriteArt?.drawPilot(cx, x, y, (Pilots?.appearance(p.suit,p.pilotClass) || p.suit || (p.skin === 'default' && p.id ? 'ally' : p.skin)), T, { size:PILOT_DRAW_SIZE, flip: Math.cos(p.aim) < 0, bob, pilotClass:p.pilotClass, pilotLook:p.pilotLook })) Art.sprite(cx, 'player', x, y, 2.45, outfits[p.skin] || COLOR[p.id], { flip: Math.cos(p.aim) < 0, bob });
            drawPilotGear(p, x, y, bob);
            if(p.expeditionOutfit){const all=Object.values(window.NeonExpeditions?.catalog||{}).flatMap(g=>g.destinations),out=all.find(d=>d.reward?.kind==='outfit'&&d.reward.value===p.expeditionOutfit);if(out){const tint=Object.values(out.boss.art.palette).filter(x=>/^#[0-9a-f]{6}$/i.test(x)).at(-2)||'#b6fffb';cx.save();cx.fillStyle=tint;for(const dx of [-10,8]){cx.fillRect(Math.round(x+dx),Math.round(y+bob+2),3,9);cx.fillRect(Math.round(x+dx),Math.round(y+bob-10),3,3);}cx.fillRect(Math.round(x-5),Math.round(y+bob+8),10,3);cx.restore();}}
            cx.restore(); cx.globalAlpha = 1;
            if (p.paralyzed > 0) {
                cx.save(); cx.strokeStyle = '#db91ff'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x,y,24,0,TAU); cx.stroke(); cx.restore();
            }
            block(x - 21, y - 38, 42, 6, '#090c18'); block(x - 20, y - 37, 40 * p.hp / p.max, 3, p.hp / p.max > .35 ? c : '#ff4d65');
            if (mine) { block(x - 5, y - 47, 10, 2, c); block(x - 3, y - 45, 6, 2, c); block(x - 1, y - 43, 2, 2, c) }
        }
        if (players.length > 1) { cx.font = 'bold 11px monospace'; cx.textAlign = 'center'; cx.fillStyle = c; cx.fillText(dead ? 'P' + (p.id + 1) + ' · CAÍDO' : 'P' + (p.id + 1), Math.round(x), Math.round(y + (dead ? 27 : 43))) }
    }
    function drawLeapWarning(leap, echo = false) {
        if (CombatArt) { CombatArt.drawLeap(cx, leap, { echo, time: T }); return; }
        if (!leap || !vis(leap.x, leap.y, leap.r + 10)) return;
        const {x,y,r} = leap, progress = cl(1 - leap.left / leap.duration, 0, 1);
        cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, TAU);
        cx.fillStyle = 'rgba(144,26,92,' + (.18 + .19 * progress) + ')'; cx.fill();
        cx.strokeStyle = '#341544'; cx.lineWidth = 7; cx.stroke();
        cx.strokeStyle = '#ffc8e5'; cx.lineWidth = 3; cx.stroke();
        cx.beginPath(); cx.arc(x, y, Math.max(1,r * progress), 0, TAU);
        cx.strokeStyle = '#852252'; cx.lineWidth = 2; cx.setLineDash([6,5]); cx.stroke();
        cx.restore();
        block(x - 9,y - 2,18,4,'#581838'); block(x - 2,y - 9,4,18,'#581838');
        block(x - 6,y - 1,12,2,'#fff0c8'); block(x - 1,y - 6,2,12,'#fff0c8');
    }
    function drawB() {
        const b = boss;
        if (b.leap) { drawLeapFlight(b); return; }
        if (b.ship && ShipArt) { ShipArt.drawBoss(cx,b.x,b.y,b.r,b.ship,T); drawBossFlash(b); return; }
        if (b.final) { Foes.draw(cx, { ...b, t: 'eternity' }, T, { flash: b.flash > 0, bob: Math.round(Math.sin(b.t * 4) * 4) }); drawBossFlash(b); return; } const c = b.k ? ['#5af4f5', '#fff', '#ff2e75'][b.ph] : ['#ff4d9d', '#bf62ff', '#ff853d'][b.ph]; cx.save(); if (b.dash && b.dash.w > 0) { cx.strokeStyle = '#ffb84d99'; cx.setLineDash([6, 6]); cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x + Math.cos(b.dash.a) * 320, b.y + Math.sin(b.dash.a) * 320); cx.stroke(); cx.setLineDash([]) }
        if (b.la) { const L = b.la; cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x + Math.cos(L.a) * 1800, b.y + Math.sin(L.a) * 1800); if (L.w > 0) { cx.strokeStyle = '#ff4d9d88'; cx.setLineDash([8, 8]); cx.stroke() } else { cx.strokeStyle = '#fff'; cx.lineWidth = 10; cx.shadowBlur = 30; cx.shadowColor = '#ff4d9d'; cx.stroke(); cx.strokeStyle = '#ff4d9d'; cx.lineWidth = 4; cx.stroke() } } cx.restore();
        if (b.dash && b.dash.w <= 0) drawJets(b.x, b.y, b.dash.a, b.r * .9, '#ffb84d', 2.5);
        if (!window.NeonSpriteArt?.drawBoss(cx, b.k ? 'core' : 'guardian', b.x, b.y, b.r * 3.52, { bob: Math.round(Math.sin(b.t * 4) * 4), flash: b.flash > 0 || b.tel > 0 && (b.t * 22 | 0) % 2 === 0 })) Art.sprite(cx, 'boss', b.x, b.y, b.k ? 5 : 4, [b.k ? '#294b63' : '#603653', c, b.k ? '#fff0c4' : '#ffc4e5'], { bob: Math.round(Math.sin(b.t * 4) * 4), flash: b.flash > 0 || b.tel > 0 && (b.t * 22 | 0) % 2 === 0 });
        drawBossFlash(b);
    }
    function drawPortal() {
        if (!portal || !vis(portal.x, portal.y, 60)) return;
        const { x, y } = portal;
        if(portal.victory) {
            const open=cl((T-portal.openedAt)/1.15,.06,1);
            cx.save();cx.translate(Math.round(x),Math.round(y));cx.scale(open,open);
            cx.fillStyle='#061522';cx.beginPath();cx.ellipse(0,0,45,33,0,0,TAU);cx.fill();
            for(let i=0;i<110;i++){
                const q=i*.43+T*2.7,r=22+i*.40;
                block(Math.cos(q)*r,Math.sin(q)*r*.77,3+(i%4),3,i%4===0?'#fff5b4':i%3===0?'#aafcff':'#3b83cd');
            }
            cx.strokeStyle='#c2ffdb';cx.lineWidth=3;cx.beginPath();cx.ellipse(0,0,56,40,0,0,TAU);cx.stroke();
            cx.restore();return;
        }
        for (let a = 0; a < 90; a++) {
            const q = a * .31 + T * 1.6, r = 12 + a * .49, dx = Math.cos(q) * r, dy = Math.sin(q) * r * .77;
            block(x + dx, y + dy, 4 + (a % 3) * 2, 3, a % 3 === 0 ? '#e6a3ff' : a % 3 === 1 ? '#8a5dff' : '#5035a4');
        }
        cx.fillStyle = '#080916'; cx.beginPath(); cx.ellipse(x, y, 20, 15, 0, 0, TAU); cx.fill();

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

    let splitView = false;
    function draw() {
        const [left, right] = players;
        if (mode === 'local' && left?.hp > 0 && right?.hp > 0) {
            const threshold = splitView ? .62 : .81;
            splitView = Math.abs(left.x - right.x) > vw * threshold || Math.abs(left.y - right.y) > vh * threshold;
        } else splitView = false;
        SC.game.classList.toggle('is-split-view', splitView);
        SC.game.classList.toggle('is-playing-pointerless', st === 'playing' && !paused);
        if (!splitView) { drawFrame(); return; }
        const original = { vw, vh, cam };
        const wide = original.vw >= 600;
        const w = wide ? Math.floor(original.vw / 2) : original.vw;
        const h = wide ? original.vh : Math.floor(original.vh / 2);
        for (let i = 0; i < 2; i++) {
            const p = players[i], x = wide ? i * w : 0, y = wide ? 0 : i * h;
            cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip(); cx.translate(x, y);
            vw = w; vh = h; cam = { x: p.x - w / 2, y: p.y - h / 2 };
            drawFrame();
            const t = portal || (riftPhase === 'loot' ? G.find(d => d.core) : null);
            if (t) {
                const relativeX = t.x - cam.x, relativeY = t.y - cam.y;
                const currentDeck = i ? p2Deck : deck;
                const bottom = currentDeck?.offsetTop > y ? currentDeck.offsetTop - y : h - 68;
                cx.font = 'bold 11px monospace'; cx.textAlign = 'center';
                const title = portal ? 'AGUJERO NEGRO' : 'NÚCLEO';
                const text = title + ' ' + direction(Math.atan2(relativeY - h / 2, relativeX - w / 2));
                const labelW = Math.min(w - 12, (cx.measureText?.(text)?.width || 114) + 12);
                const place = markerPlacement(relativeX, relativeY, w, h, labelW, 20, bottom, portal ? 51 : 28);
                if (place.directional) {
                    cx.fillStyle = '#140e29'; cx.fillRect(place.x - labelW / 2, place.y - 10, labelW, 20);
                    cx.fillStyle = '#f7d8ff'; cx.fillText(text, place.x, place.y + 4, labelW - 8);
                }
            }
            cx.font = 'bold 13px monospace'; cx.textAlign = 'left'; cx.fillStyle = i ? '#ff8ab7' : '#5af4f5';
            cx.fillText('P' + (i + 1) + ' · ' + Math.ceil(p.hp) + '/' + p.max + ' HP', 15, 88);
            cx.restore();
        }
        ({ vw, vh, cam } = original);
        cx.fillStyle = '#739bab';
        if (wide) cx.fillRect(w - 1, 0, 3, vh); else cx.fillRect(0, h - 1, vw, 3);
    }

    function drawFinalAttack(a) {
        if (!a) return;
        cx.save();
        cx.beginPath(); cx.arc(0, 0, World.SKY_RADIUS, 0, TAU); cx.clip();
        if (a.kind === 'wave') {
            for (const p of World.skyPillars) {
                const dx = p.x - a.x, dy = p.y - a.y, angle = Math.atan2(dy, dx), d = hyp(dx, dy), r = p.r - 6.5;
                if (d <= r) continue;
                const spread = Math.asin(r / d), start = Math.sqrt(d * d - r * r);
                cx.fillStyle = '#0c625b47'; cx.beginPath();
                for (const [radius, shift] of [[start, -spread], [1900, -spread], [1900, spread], [start, spread]]) cx.lineTo(a.x + Math.cos(angle + shift) * radius, a.y + Math.sin(angle + shift) * radius);
                cx.closePath(); cx.fill();
            }
        }
        CombatArt?.drawFinal(cx, a, T, { low: prefs().graphics === 'low' });
        cx.restore();
    }
    function drawLoot() {
        const low = prefs().graphics === 'low', corePulse = Math.round(Math.sin(T * 6) * 3);
        for (const item of G) if (vis(item.x, item.y)) {
            const x = item.x, y = item.y + (low ? 0 : Math.sin(T * 3 + x * .035) * 3);
            if (item.core) {
                const r = 13 + corePulse;
                block(x-r,y-4,2*r,8,'#5c327d'); block(x-4,y-r,8,2*r,'#5c327d');
                block(x-10,y-7,20,14,'#9b66d8'); block(x-7,y-10,14,20,'#b185ee');
                block(x-7,y-5,14,10,'#e1b4ff'); block(x-3,y-7,6,14,'#ffd9ff');
                block(x-2,y-3,4,6,'#fff');
                if (!low) { block(x-r,y-r,3,3,'#e6bfff'); block(x+r-3,y+r-3,3,3,'#e6bfff'); }
            } else {
                block(x-6,y-3,12,6,'#123b53'); block(x-3,y-6,6,12,'#253f58');
                block(x-5,y-2,10,5,'#29a5b0'); block(x-2,y-5,5,10,'#5af4f5');
                if(!low) { block(x+1,y+1,2,3,'#208294'); block(x-3,y-3,3,2,'#e1ffff'); }
            }
        }
        const kit = PK.length ? Pilots?.kits[actor()?.pilotClass] : null, c = kit?.color || '#8bffbd';
        for (const item of PK) if (vis(item.x, item.y)) {
            const x=item.x, y=item.y+(low ? 0 : Math.sin(T*2.8+x*.05)*4);
            block(x-11,y-7,22,14,'#091625'); block(x-8,y-10,16,20,'#091625');
            block(x-9,y-7,18,14,'#2a5666'); block(x-7,y-8,14,16,'#142d35');
            if (!low) {
                block(x-7,y-7,4,2,'#7699a4'); block(x+5,y+5,3,2,'#507a88');
                block(x-10,y-3,2,6,c); block(x+8,y-3,2,6,c);
            }
            switch(kit?.pickupType) {
                case 'shield': block(x-6,y-5,12,5,c); block(x-4,y,8,4,c); block(x-2,y+4,4,2,c); break;
                case 'boost': block(x-2,y-6,4,4,c); block(x-6,y-2,12,4,c); block(x-1,y+2,3,4,c); break;
                case 'pierce': block(x-2,y-6,4,12,c); block(x-6,y-2,12,4,c); block(x-1,y-1,2,2,'#142d35'); break;
                default: block(x-6,y-2,12,4,c); block(x-2,y-6,4,12,c); break;
            }
        }
    }
    function drawFrame() {
        cx.save(); if(expEncounter)drawExpArena(cx); else if (finalStarted) World.drawSky(cx, cam, vw, vh, T, prefs().graphics === 'low'); else if (boss?.darkness) Dark?.drawArena(cx, cam, vw, vh, T, prefs().graphics === 'low', boss.body); else if (shipInside && ShipArt) { cx.fillStyle = '#090d18'; cx.fillRect(0,0,vw,vh); ShipArt.drawInterior(cx, {x:-cam.x-RIFT_RADIUS,y:-cam.y-RIFT_RADIUS,w:RIFT_RADIUS*2,h:RIFT_RADIUS*2}, shipInside, T); } else if (riftMode) drawRiftField(); else World.drawWorld(cx, cam, vw, vh, seed, T);
        if (shake && prefs().shake !== false) cx.translate((R() - .5) * shake, (R() - .5) * shake);
        cx.translate(-Math.round(cam.x), -Math.round(cam.y)); if (!riftMode && !finalStarted) world?.draw(cx, cam, vw, vh, seed, T, prefs().graphics === 'low'); if(!riftMode&&!finalStarted) andromedaObjects?.draw(cx,cam.x+vw/2,cam.y+vh/2,Math.hypot(vw,vh)/2,T); drawPortal(); if(expCombat)expCombat.drawFields(cx); drawLeapWarning(boss?.leap); drawFinalAttack(boss?.special); for (const e of E) if (e.leap) drawLeapWarning(e.leap, true); drawShipWarning(boss?.warning); drawShipWarning(boss?.afterBeam, true); drawDeckReinforcements(); if (boss?.darkness) Dark?.drawHazard(cx, boss, T);
        if (!campaignGalaxy() && !riftMode && !finalStarted && ShipArt) for (const s of areaShips(cam.x + vw/2, cam.y + vh/2, Math.hypot(vw,vh)/2 + 120)) { if (!vis(s.x,s.y)) continue; ShipArt.drawShip(cx,s.x,s.y+Math.sin(T*1.6+s.x*.005)*4,s.r,s.variant,T); cx.fillStyle = '#e2fffd'; cx.font = 'bold 12px monospace'; cx.textAlign = 'center'; cx.fillText(Ships.variants[s.variant].name.toUpperCase(),s.x,s.y-s.r-8); }
        if (!riftMode && !finalStarted && WaveRift && (waveRift.phase === 'warning' || mainTime-waveRift.at < 14) && vis(waveRift.x,waveRift.y,140)) WaveRift.drawGate(cx,waveRift,T,prefs().graphics==='low');
        drawLoot();
        for (const b of B) if (vis(b.x, b.y)) { const d = b.splash ? 9 : b.hm ? 8 : Math.max(4,b.r || 4); block(b.x - b.vx * .012 - d / 2, b.y - b.vy * .012 - d / 2, d, d, b.c); block(b.x - d / 2, b.y - d / 2, d, d, '#e6ffff') }
        for (const b of EB) if (vis(b.x, b.y, b.area || 16)) {
            if (b.area) Foes.drawShotField(cx, b, T);
            if (b.flashArea) continue;
            if (CombatArt) { CombatArt.drawProjectile(cx, b, T); continue; }
            block(b.x - b.r, b.y - b.r, 2 * b.r, 2 * b.r, b.color || '#ff4d9d');
            block(b.x - 2, b.y - 2, 4, 4, '#ffdae9');
        }
        for (const e of E) {
            if (e.andromedaMini) { if(vis(e.x,e.y,500)) andCombat().drawMini(cx,e,T); if(vis(e.x,e.y,e.r)){ drawEnemyHealth(e,e.x,e.y,e.r,true); cx.font='bold 11px monospace'; cx.textAlign='center'; cx.fillStyle=e.c; cx.fillText((andCombat().minis?.[e.t]?.name||'').toUpperCase(),Math.round(e.x),Math.round(e.y-e.r*1.48-12)); } continue; }
            if (WaveRift?.spec(e.t)) { if (vis(e.x,e.y,275)) WaveRift.drawBoss(cx,e,T,Art,vis(e.x,e.y,52)); continue; }
            const brood = Foes.echoBroods[e.brood];
            if (brood && e.broodWind) for (const mark of e.broodWind.marks) {
                if (!vis(mark.x, mark.y, 18)) continue;
                const offset = Math.round(7 + Math.max(0,e.broodWind.left) * 7);
                for (const dx of [-offset,offset]) for (const dy of [-offset,offset]) block(mark.x + dx - 2, mark.y + dy - 2, 4, 4, brood.color);
            }
            if(e.echoAttack)Foes.drawEchoAttack?.(cx,e,T);
            if (e.leap) drawLeapFlight(e); else drawE(e);
            if (brood && !e.leap && vis(e.x,e.y,e.r)) {
                for (const dx of [-12,0,12]) block(e.x + dx - 2, e.y - e.r - 14, 4, 4, brood.color);
            }
        }
        if(boss?.expeditionBoss)expCombat.drawBoss(cx,boss,T);else if (boss?.prism) andCombat().drawPrism(cx,boss,T); else if (boss?.darkness) Dark?.drawBoss(cx, boss, T); else if (boss) drawB(); for (const p of players) drawP(p);
        for (const g of RG) { cx.globalAlpha = g.l * 2; cx.strokeStyle = g.c; cx.lineWidth = 5; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, TAU); cx.stroke() }
        for (const p of (prefs().graphics === 'low' ? FX.slice(-110) : FX)) if (vis(p.x, p.y)) { cx.globalAlpha = Math.max(0, p.l / p.m); block(p.x, p.y, Math.ceil(p.s / 2) * 2, Math.ceil(p.s / 2) * 2, p.c) }
        cx.font = 'bold 13px monospace'; cx.textAlign = 'center'; for (const f of FT) if (vis(f.x, f.y)) { cx.globalAlpha = Math.min(1, f.l * 2); cx.fillStyle = f.c; cx.fillText(f.t, Math.round(f.x), Math.round(f.y)) }
        cx.globalAlpha = 1; cx.restore();
        if(expedition()&&!riftMode){const p=actor()||P,f=p?World.visibilityFactor?.(p.x,p.y,seed):1;if(f<1){const radial=cx.createRadialGradient(vw/2,vh/2,80,vw/2,vh/2,Math.max(vw,vh)*.61);radial.addColorStop(0,'rgba(2,5,12,0)');radial.addColorStop(1,'rgba(2,5,12,'+(1-f)+')');cx.fillStyle=radial;cx.fillRect(0,0,vw,vh);}}
        if (hurtF > 0) { cx.fillStyle = 'rgba(255,46,117,' + (hurtF * .22) + ')'; cx.fillRect(0, 0, vw, vh) }
    }
    const clockNumbers = [
        [14,17,19,21,25,17,14], [4,12,4,4,4,4,14], [14,17,1,2,4,8,31], [30,1,1,14,1,1,30],
        [2,6,10,18,31,2,2], [31,16,16,30,1,1,30], [14,16,16,30,17,17,14], [31,1,2,4,8,8,8],
        [14,17,17,14,17,17,14], [14,17,17,15,1,1,14]
    ];
    function paintClock() {
        const secs = Math.floor(mainTime);
        const time = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
        const label = $('runClock'); if (label.textContent === time) return;
        label.textContent = time;
        let x = 0, path = '';
        for (const digit of time) {
            if (digit === ':') { path += 'M' + x + ' 2h1v1h-1zM' + x + ' 4h1v1h-1z'; x += 2; continue }
            clockNumbers[Number(digit)].forEach((row,y) => {
                for (let b = 0; b < 5; b++) if (row & (16 >> b)) path += 'M' + (x + b) + ' ' + y + 'h1v1h-1z';
            });
            x += 6;
        }
        $('clockPixels').setAttribute('viewBox', '0 0 ' + (x - 1) + ' 7');
        $('clockGlyphs').setAttribute('d', path);
    }
    function paintBossHud(p) {
        if (boss) {
            $('bossBar').classList.toggle('is-eternal', !!boss.final);
            $('bossBar').classList.toggle('is-exposed', !!boss.exposed);
            $('bossBar').classList.toggle('is-darkness', !!boss.darkness);
            if(boss.expeditionBoss)$('eternityStatus').textContent=expName().toUpperCase()+' · '+Math.ceil(boss.hp).toLocaleString('es-ES')+' PV';
            if (boss.prism) $('eternityStatus').textContent = 'ANDRÓMEDA · ' + Math.ceil(boss.hp).toLocaleString('es-ES') + ' PV';
            if (boss.darkness) $('eternityStatus').textContent = (boss.bodyTitle || 'TON 618') + ' · VENCE PARA ESCAPAR';
            $('bossFill').style.width = Math.max(0, boss.hp / boss.max * 100) + '%';
            if (boss.final) { const pDamage = Math.floor(p.eternityDamage || 0).toLocaleString('es-ES'); $('eternityStatus').textContent = (mode === 'local' ? 'P1 ' + pDamage + ' · P2 ' + Math.floor(players[1].eternityDamage || 0).toLocaleString('es-ES') : 'TU DAÑO ' + pDamage) + (players.length > 1 ? ' · EQUIPO ' + finalDamage().toLocaleString('es-ES') : '') + (boss.exposed ? ' · ' + Math.ceil(boss.hp).toLocaleString('es-ES') + ' PV · ×' + Foes.exposedDamageFactor : ' · NÚCLEO A LAS 40:00'); }
        }
    }
    const scoreFormat = new Intl.NumberFormat('es-ES', { useGrouping: 'always', maximumFractionDigits: 0 });
    const compactVitals = new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 });
    function paintVital(id, fillId, countId, value, max) {
        const meter = $(id), fill = $(fillId), count = $(countId);
        const ratio = cl(value / (max || 1), 0, 1);
        const width = (ratio * 100).toFixed(2) + '%', exact = value + '/' + max;
        const shown = exact.length <= 11 ? exact : compactVitals.format(value) + '/' + compactVitals.format(max);
        const pct = String(Math.round(ratio * 100));
        if (fill.style.width !== width) fill.style.width = width;
        if (count.textContent !== shown) count.textContent = shown;
        if (meter.getAttribute('aria-valuenow') !== pct) meter.setAttribute('aria-valuenow', pct);
        if (meter.getAttribute('aria-valuetext') !== exact) meter.setAttribute('aria-valuetext', exact);
        if (id === 'healthMeter') meter.classList.toggle('is-critical', ratio <= .25);
    }

    function hud() {
        if (fr++ % 5) return;
        const p = actor() || P, allies = players.filter(a => a !== p), ally = allies.find(a => !a.offline) || allies[0]; paintSkillDeck(p); if (p2Deck) { p2Deck.classList.toggle('hidden',mode !== 'local'); if (mode === 'local') paintSkillDeck(players[1],p2Deck); }
        paintVital('healthMeter', 'hpFill', 'sHp', Math.ceil(p.hp), p.max);
        paintVital('experienceMeter', 'xpFill', 'sXp', p.xp, p.next);
        paintClock(); syncPortalHint();
        $('sLvl').textContent = p.lvl; const w = $('weaponName'); if (w && w.textContent!==pilotGunName(p)) w.textContent=pilotGunName(p);
        const scoreLabel = scoreFormat.format(score), scoreNode = $('sScore');
        if (scoreNode.textContent !== scoreLabel) scoreNode.textContent = scoreLabel;
        if (ally) {
            $('allyState').textContent = ally.hp > 0 ? 'P' + (ally.id + 1) + ' · ' + Math.ceil(ally.hp) + '/' + ally.max + ' HP' : 'P' + (ally.id + 1) + ' CAÍDO · ACÉRCATE';
            $('allyFill').style.width = (ally.hp > 0 ? 100 * ally.hp / ally.max : 50 * ally.revive) + '%';
            $('allyAbilities').textContent = allies.length > 1 ? allies.map(a => 'P' + (a.id + 1) + ' ' + (a.offline ? '—' : Math.ceil(a.hp) + ' HP')).join(' · ') : ally.hp > 0 ? ally.slots.filter(s => s && !s.left).length + ' HABILIDADES LISTAS' : 'REANIMACIÓN · ' + Math.round(ally.revive * 50) + '%';
        }
        paintBossHud(p);
        paintPilotStats(p);
        if (guestInspect) paintPauseStats();
        $('sectorXY').textContent = Math.floor(p.x / World.CELL) + ' : ' + Math.floor(p.y / World.CELL)
    }
    // Tick on animation frames in a visible host; retain one timer fallback if the tab is hidden.
    function stopHostClock() {
        if (hostTimer) { clearInterval(hostTimer); hostTimer = 0; }
        hostPrevious = null; hostCarry = 0;
    }
    function advanceHost(now) {
        const elapsed = hostPrevious == null ? 0 : cl((now - hostPrevious) / 1000, 0, .1);
        hostPrevious = now;
        if (st === 'playing' && !paused) {
            hostCarry = Math.min(.1, hostCarry + elapsed);
            for (let steps = 0; hostCarry >= 1 / 60 && steps < 6 && st === 'playing' && !paused; steps++) {
                update(1 / 60); hostCarry -= 1 / 60;
            }
        } else hostCarry = 0;
        if (st !== 'ended' && now >= replicateAt) {
            replicateAt = now + (st === 'playing' && !paused ? (net?.transport === 'cloud' ? 102 : 60) : 220);
            sendSnapshot();
        }
    }
    function startHostClock(id) {
        stopHostClock();
        hostTimer = setInterval(() => {
            if (id !== run || !hosting() || st === 'ended') { stopHostClock(); return }
            if (document.hidden) advanceHost(performance.now());
        }, 1000 / 30);
    }
    function loop(now, id) {
        if (id !== run || st === 'menu' || st === 'ended') return;
        const dt = cl((now - last) / 1000, 0, .033); last = now;
        if (hosting()) { if (!document.hidden) advanceHost(now); }
        else if (!guests() && st === 'playing' && !paused) update(dt);
        if (guests()) {
            if (now >= replicateAt) { replicateAt = now + (net?.transport === 'cloud' ? 395 : 205); sendInput(); }
            wireMotion?.advance(now);
            if (guestFrameAt != null && st === 'playing' && !paused) T = guestFrameTime + cl((now - guestFrameAt) / 1000, 0, .09);
        }
        if (st === 'menu' || st === 'ended') return;
        drawPrefs = window.NeonHangar?.settings?.() || {};
        try { centerCam(false, dt); draw(); paintPortalMarker(); hud(); }
        finally { drawPrefs = null; }
        requestAnimationFrame(n => loop(n, id));
    }
    const telemetryFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
    const number = value => telemetryFormat.format(value || 0);
    const pct = value => number(value * 100) + '%';
    const elapsedLabel = time => String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(Math.floor(time % 60)).padStart(2, '0');
    function readRun(p) {
        return { time: Math.floor(mainTime), score, kills, rifts: riftWins, mode: personalMode(),
            damageDealt: Math.floor(p?.combat?.damageDealt || 0), damageTaken: Math.floor(p?.combat?.damageTaken || 0),
            eternityDamage: Math.floor(p?.eternityDamage || 0), level: p?.lvl || 1,
            shotsFired: p?.combat?.shotsFired || 0, skillsUsed: p?.combat?.skillsUsed || 0, echoKills: p?.combat?.echoKills || 0 };
    }
    function paintPilotStats(p) {
        const base = p.baseStats || {};
        const gun = pilotGun(p), standard = !gun, fireRate = (p.rate || 1) * pilotSupplyRate(p);
        const shot = (standard ? window.NeonSuits.shotBase : gun.damage) * p.dmg;
        const mult = Math.min(p.multi || 1, standard ? 10 : 3);
        const cycle = standard ? Math.max(.09,.32*fireRate)
            : Math.max(.035,gun.interval*fireRate) + (gun.burst - 1)*Math.max(.035,gun.burstGap*fireRate);
        const initialCadence = standard ? .32 : gun.interval + (gun.burst - 1)*gun.burstGap;
        const volley = mult * (standard ? 1 : gun.offsets.length);
        // Sustained primary DPS assumes every projectile hits one target. Skills and splash are not included.
        const projectileSpeed = 1 + .15 * (p.runUpgrades?.velocity || 0);
        const shotsPerSecond = (standard ? 1 : gun.burst) / cycle;
        const values = {
            statDamage: number(shot * volley * shotsPerSecond) + ' PV/s',
            statRegen: number(p.regen) + ' PV/s',
            statArmor: pct(p.armor || 0),
            statCadence: pct(initialCadence / cycle),
            statSpeed: pct(p.speed / (base.speed || p.speed || 1)),
            statCooldown: pct((base.cooldownMod || 1) / (p.cooldownMod || 1)),
            statXP: pct(p.xpGain || 1),
            statMagnet: pct(p.mag / (base.mag || 95)),
            statMulti: pct(mult),
            statPierce: pct(1 + (p.pierce || 0) + (standard ? 0 : gun.pierce || 0) + pilotSupplyPierce(p)),
            statProjectile: pct(projectileSpeed),
            statShield: pct((p.shield || 0) / (p.max || 1))
        };
        for (const [id, value] of Object.entries(values)) if ($(id)?.textContent !== value) $(id).textContent = value;
    }
    function paintPauseStats() {
        const run = readRun(actor());
        const values = { pauseTime: elapsedLabel(mainTime), pauseDealt: number(run.damageDealt), pauseTaken: number(run.damageTaken),
            pauseEternity: number(run.eternityDamage), pauseEternityTime: eternityDefeatedAt===null?'—':elapsedLabel(eternityDefeatedAt), pauseKills: number(run.kills), pauseRifts: number(run.rifts),
            pauseScore: number(run.score), pauseLevel: number(run.level), pauseShots: number(run.shotsFired),
            pauseSkills: number(run.skillsUsed), pauseEchoes: number(run.echoKills) };
        for (const [id, value] of Object.entries(values)) if ($(id)?.textContent !== value) $(id).textContent = value;
    }
    function finish(w, abandoned = false) { if (st === 'ended') return; if((eternityDefeatedAt!==null||expDefeatedAt!==null) && !abandoned)w=true; const checkpoint = abandoned && !continuation ? runCheckpoint() : null; stopHostClock(); st = 'ended'; abandonedRun = abandoned; let campaignResult; if(!privateAdminBuild && eternityDefeatedAt===null && w && !abandoned && !practiceGalaxy && !stellarPractice() && !continuation && (boss?.final || boss?.prism) && boss.hp<=0){campaignResult=window.NeonCampaign?.completeRun?.({galaxyId:galaxy, outcome:'victory', bossId:boss.prism?'living-prism':'eternity',finalBossDefeated:true,elapsedSeconds:Math.floor(mainTime),mode,owner:campaignOwner,runId:campaignRunId,preview:false,resumed:false,assisted:false});} $('retryBtn').firstChild.textContent = hosting() || guests() ? 'VOLVER A LA SALA ' : 'VOLVER A DESPLEGAR '; if (!abandoned && !continuation && !sandboxRun()) { best = Math.max(best, score); try { localStorage.setItem(BK, best) } catch (_) { } } $('endEyebrow').textContent = abandoned ? 'RETIRADA VOLUNTARIA' : w ? 'SEÑAL RESTABLECIDA' : 'SEÑAL PERDIDA'; $('endTitle').innerHTML = w && andromeda() ? 'EL PRISMA VIVIENTE<br><em>DERROTADO</em>' : abandoned ? 'PARTIDA<br><em>ABANDONADA</em>' : finalStarted ? (w ? 'LA ETERNIDAD<br><em>DERROTADA</em>' : 'FIN DE LA<br><em>RESISTENCIA</em>') : w ? 'SEÑAL<br><em>RECUPERADA</em>' : 'MISIÓN<br><em>FALLIDA</em>'; $('endText').textContent = practiceGalaxy ? 'Prueba de Andrómeda: no modifica el historial, el ranking ni los neones.' : andromeda() ? (w ? 'Has derrotado al Prisma Viviente.' : 'La expedición a Andrómeda ha terminado.') : stellarPractice() ? 'Prueba estelar: no modifica tu historial ni concede neones o aspectos.' : abandoned ? 'Has vuelto al hangar con la mitad de los neones de la partida.' : boss?.darkness ? boss.body === 'betelgeuse' || boss.body === 'sagittarius' ? 'Caíste en el encuentro de '+boss.bodyTitle+'.' : 'La Oscuridad te atrapó dentro de TON 618.' : finalStarted ? (w ? 'Has destruido el núcleo de La Eternidad en el Espejo Celeste.' : 'Resististe en el Espejo Celeste. La Eternidad sigue en pie.') : `Caíste en la oleada ${wave}. Rupturas superadas: ${riftWins}.`; if(campaignResult?.unlockedGalaxy) $('endText').textContent += ' Has desbloqueado la ruta de Andrómeda.'; if(campaignResult?.unlockedPilot) $('endText').textContent += ' Nuevo piloto desbloqueado: Refractor.'; if(expedition()&&!abandoned){$('endTitle').innerHTML=expDefeatedAt!==null?'FIN DE LA<br><em>SUPERVIVENCIA</em>':'MISIÓN<br><em>FALLIDA</em>';$('endText').textContent=expDefeatedAt===null?'La expedición a '+expName()+' ha terminado.':expedition().final.name+' derrotado. '+endlessWave+' oleadas adicionales.';}else if(endless&&!abandoned){$('endTitle').innerHTML='FIN DE LA<br><em>SUPERVIVENCIA</em>';$('endText').textContent='La Eternidad fue derrotada al minuto '+elapsedLabel(eternityDefeatedAt)+'. Has resistido '+endlessWave+' oleadas adicionales.';} $('finalScore').textContent = String(score).padStart(6, '0'); $('finalBest').textContent = String(best).padStart(6, '0'); $('finalKills').textContent = String(kills).padStart(2, '0'); const eternityDamage = Math.floor(actor()?.eternityDamage || 0); $('finalEternity').textContent = 'Daño a La Eternidad: ' + eternityDamage.toLocaleString('es-ES') + (mode === 'local' ? ' · P2: ' + Math.floor(players[1]?.eternityDamage || 0).toLocaleString('es-ES') : ''); $('finalEternity').classList.toggle('hidden', !finalStarted && eternityDefeatedAt===null); show('end'); if (!sandboxRun()) try { Promise.resolve(window.NeonHangar?.recordRun?.({ ...readRun(actor()), abandoned, won: w, eternityDefeatedAt: w ? eternityDefeatedAt ?? (finalStarted ? Math.floor(mainTime) : null) : null }, { checkpoint, continuation })).catch(console.error) } catch (e) { console.error(e) } if (hosting()) sendSnapshot(w) }
    function blast(p, radius, damage, color, slow = 0) {
        RG.push({ x: p.x, y: p.y, r: 0, max: radius, l: .5, c: color });
        for (const e of [...E, boss]) if (e && hyp(e.x - p.x, e.y - p.y) < radius + e.r) {
            dmg(e, damage * p.dmg * (e === boss ? 1.65 : 1), p); if (slow && e !== boss) e.slow = Math.max(slow, e.slow || 0);
        }
    }
    function skillEffect(p, id, rank) {
        const power = Skills.power(rank);
        const color = Skills.catalog[id].color, target = nearest(p.x, p.y, 750);
        const aim = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aim;
        const shot = (a, v, strength, pi = 0, hm = 0) => {
            if (B.length < 380) B.push({ owner: p.id, x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: hm ? 6 : 4, life: hm ? 2.7 : 1.2, d: strength * power * p.dmg, pi, hm, c: color });
        };
        if (Skills.castExtra?.(p, id, rank, { aim, target, shot, foes: E, boss, bullets: EB, projectiles: B, allies: players, targetable, solid: battleSolid, damage: dmg, fx, rings: RG })) return;
        switch (id) {
            case 'dash': p.dash = .19 + .025 * (rank - 1); p.inv = Math.max(p.inv, .38 + .08 * (rank - 1)); blast(p, 60, 4 * power, color); fx(p.x, p.y, color, 18, 140); break;
            case 'nova':
                blast(p, 315, 11 * power, color);
                for (let i = EB.length - 1; i >= 0; i--) if (hyp(EB[i].x - p.x, EB[i].y - p.y) < 330) EB.splice(i, 1);
                shake = 12; break;
            case 'missiles': for (let i = -2; i <= 2; i++) shot(aim + i * .42, 320, 6, 0, 1); break;
            case 'mend': {
                if (Pilots) {
                    const helped = Pilots.heal(p,players,power);
                    if (p.pilotClass === 'aurora') RG.push({x:p.x,y:p.y,r:0,max:210,l:.5,c:'#70efbd'});
                    for (const {ally,recovery} of helped) {
                        fx(ally.x,ally.y,'#87ffc5',12,80);
                        FT.push({x:ally.x,y:ally.y-18,t:'+'+Math.ceil(recovery)+' PV',l:.8,c:'#87ffc5'});
                    }
                } else p.hp = Math.min(p.max, p.hp + Math.max(12, p.max * .22) * power);
                fx(p.x, p.y, color, 24, 155);
                break;
            }
            case 'blink': {
                const x = p.x, y = p.y;
                for (let i = 0; i < (p.pilotClass === 'vector' ? 17 : 13); i++) {
                    const nx = p.x + p.dirX * 14, ny = p.y + p.dirY * 14;
                    if (battleSolid(nx, ny, p.r)) break;
                    p.x = nx; p.y = ny;
                }
                for (const e of [...E, boss]) if (e && segHit(x, y, p.x, p.y, e.x, e.y, e.r + 26)) dmg(e, 16 * p.dmg * power, p);
                p.inv = Math.max(p.inv, .45); fx(x, y, color, 18, 100); fx(p.x, p.y, color, 22, 130); break;
            }
            case 'cryo': blast(p, 232, 9 * power, color, 3.2 + .4 * (rank - 1)); break;
            case 'rail': {
                const dx = Math.cos(aim), dy = Math.sin(aim);
                for (const e of [...E, boss]) if (e && segHit(p.x, p.y, p.x + dx * 715, p.y + dy * 715, e.x, e.y, e.r + 12)) dmg(e, 22 * p.dmg * power * (p.pilotClass==='harpoon' ? 1.25 : 1), p);
                for (let i = 12; i < 715; i += 23) fx(p.x + dx * i, p.y + dy * i, color, 2, 18);
                break;
            }
            case 'aegis': p.shield = (18 + p.max * .22) * power * (p.pilotClass==='bastion' ? 1.3 : 1); p.shieldTime = 6; blast(p, 112, 6 * power, color); break;
            case 'surge': {
                const near = [...E, boss].filter(e => targetable(e) && hyp(e.x - p.x, e.y - p.y) < 460 + e.r).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y)).slice(0, 7);
                let x = p.x, y = p.y;
                for (const e of near) { dmg(e, 17 * p.dmg * power, p); for (let j = 0; j < 5; j++) fx(x + (e.x - x) * j / 5, y + (e.y - y) * j / 5, color, 2, 18); x = e.x; y = e.y }
                break;
            }
            case 'vortex':
                for (const e of E) { const d = hyp(e.x - p.x, e.y - p.y); if (d > 135 && d < 380) { e.x += (p.x - e.x) * .23; e.y += (p.y - e.y) * .23; resolveBattle(e) } }
                blast(p, 310, 10 * power, color, 1.7); break;
            case 'barrage': for (let i = -4; i <= 4; i++) shot(aim + i * .145, 700, 4.8, 3); break;
            case 'warp': p.phaseTime = 2.2; p.phaseBurst = power; p.inv = Math.max(p.inv, p.phaseTime); fx(p.x, p.y, color, 25, 115); break;
        }
    }
    function activate(p, index) {
        if (!p || p.hp <= 0 || p.offline || (p.paralyzed > 0 && !p.slots[index]?.ids.includes('vector_overdrive')) || st !== 'playing' || paused) return false;
        const ok = Skills.use(p.slots, index, p.cooldownMod, (id, rank) => skillEffect(p, id, rank));
        if (ok) { if (p.combat) p.combat.skillsUsed++; if (p === actor()) tone(280 + index * 90, .14, 'triangle', .05); return true }
        return false;
    }
    function pressSkill(p, index) {
        if (p?.autoSkill && p.hp > 0 && !p.offline && st === 'playing' && !paused && Skills.isFused(p.slots[index])) {
            p.autoFusion = index;
            if (p === actor()) paintSkillDeck(p);
            else if (mode === 'local' && p.id === 1) paintSkillDeck(p, p2Deck);
            return true;
        }
        return activate(p, index);
    }
    let deck, p2Deck, marker;
    function triggerSlot(index) {
        if (st !== 'playing' || paused) return;
        if (guests()) { guestActions['s' + index]++; sendInput() }
        else pressSkill(players[0], index);
    }
    function ensureHud() {
        if (deck) return;
        const surface = cv.parentElement; if (!surface) return;
        deck = document.createElement('div'); deck.className = 'neon-skill-deck'; deck.setAttribute('role', 'group'); deck.setAttribute('aria-label', 'Habilidades. Teclas 1 a 4');
        for (let i = 0; i < 4; i++) {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'neon-skill';
            b.innerHTML = '<i class="skill-charge"></i><kbd>' + (i + 1) + '</kbd><span class="skill-symbol" aria-hidden="true"></span><span class="skill-seconds" aria-hidden="true"></span>';
            b.onclick = () => triggerSlot(i); deck.appendChild(b);
        }
        marker = document.createElement('div'); marker.className = 'neon-portal-marker'; marker.hidden = true; marker.setAttribute('aria-hidden', 'true');
        p2Deck = document.createElement('div'); p2Deck.className = 'neon-skill-deck neon-skill-deck-p2 hidden'; p2Deck.setAttribute('role','group'); p2Deck.setAttribute('aria-label','Habilidades de P2. Teclas 7 a 0');
        for (let i=0;i<4;i++) { const b=document.createElement('button'); b.type='button'; b.className='neon-skill'; b.innerHTML='<i class="skill-charge"></i><kbd>' + ['7','8','9','0'][i] + '</kbd><span class="skill-symbol" aria-hidden="true"></span><span class="skill-seconds" aria-hidden="true"></span>'; b.onclick=()=>pressSkill(players[1],i); p2Deck.appendChild(b); }
        for (const target of [deck, p2Deck]) {
            const tile = document.createElement('span');
            tile.className = 'neon-weapon-tile hidden';
            tile.setAttribute('role','img'); target.appendChild(tile);
        }
        surface.append(marker, deck, p2Deck);
    }
    function paintSkillDeck(p, targetDeck = deck) {
        if (!targetDeck || !p?.slots) return;
        const auto = p.autoSkill ? Skills.autoFusionSlot(p) : -1;
        const tile = targetDeck.children[4];
        if (tile) {
            const weaponId = p.expeditionWeapon || campaignGalaxy() && p.campaignWeapon || p.weapon; const gun=expCombat?.weaponPlan(weaponId)||Skills.campaignGun?.(weaponId)||Ships?.firePlan(weaponId), equipped=!!gun&&weaponId!=='standard';
            tile.classList.toggle('hidden', !equipped);
            if (equipped && tile.dataset.weapon !== weaponId) {
                tile.dataset.weapon = weaponId; tile.title = gun.name + ' · disparo automático';
                tile.setAttribute('aria-label', tile.title); tile.innerHTML = iconMarkup([weaponId]);
            }
        }
        for (let i = 0; i < 4; i++) {
            const slot = p.slots[i], b = targetDeck.children[i], cooling = (slot?.left || 0) > 0;
            if (!b) continue;
            b.classList.toggle('is-cooling', cooling); b.classList.toggle('is-empty', !slot); b.classList.toggle('is-max', Skills.maxed(slot));
            const selectable = auto >= 0 && Skills.isFused(slot), selected = selectable && auto === i;
            b.classList.toggle('is-auto-fusion', selected);
            if (selectable) b.setAttribute('aria-pressed', String(selected)); else b.removeAttribute?.('aria-pressed');
            b.setAttribute('aria-disabled', String(!slot || (cooling && !selectable)));
            b.title = Skills.label(slot) + (selected ? ' · Fusión automática' : selectable ? ' · Seleccionar como fusión automática' : '');
            b.setAttribute('aria-label', (targetDeck === p2Deck ? ['7','8','9','0'][i] : i + 1) + '. ' + b.title + (cooling ? ', recargando' : ''));
            b.style.setProperty('--skill-tint', slot ? Skills.catalog[slot.ids[0]].color : '#8690a9');
            b.style.setProperty('--charge', (slot ? cooling ? cl(1 - slot.left / slot.total, 0, 1) * 100 : 100 : 0) + '%');
            const symbols = b.children[2], key = slot?.ids.join('/') || '';
            if (symbols.dataset.icons !== key) {
                symbols.dataset.icons = key; symbols.classList.toggle('pixel-icon-grid', !!slot);
                symbols.classList.toggle('is-fused', (slot?.ids.length || 0) > 1);
                symbols.innerHTML = slot ? iconMarkup(slot.ids) : '–';
            }
            if (Skills.isFused(slot)) {
                const remaining = slot.ids.map(id => Math.ceil(Skills.timer(slot, id).left));
                const caption = slot.ids.map((id, j) => Skills.catalog[id].name + ': ' + (remaining[j] ? remaining[j] + ' s' : 'lista')).join(' · ');
                for (let j = 0; j < slot.ids.length; j++) {
                    const cell = symbols.children[j];
                    if (cell && cell.dataset.wait !== (remaining[j] ? String(remaining[j]) : '')) cell.dataset.wait = remaining[j] ? String(remaining[j]) : '';
                }
                b.title += ' · ' + caption;
                b.setAttribute('aria-label', (targetDeck === p2Deck ? ['7','8','9','0'][i] : i + 1) + '. ' + b.title);
                b.children[3].textContent = '';
                continue;
            }
            b.children[3].textContent = cooling ? Math.ceil(slot.left) + 's' : slot ? (Skills.maxed(slot) ? 'MÁX.' : (slot.ids.length === 1 ? Skills.rank(slot,slot.ids[0]) : '')) : '';
        }
    }
    const direction = angle => ['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(angle / (TAU / 8)) + 8) % 8];
    // Project the bearing onto a safe HUD rectangle, respecting the actual top of both skill decks.
    function markerPlacement(x, y, w, h, labelW, labelH, bottom, lift) {
        const halfW = Math.min(w / 2, labelW / 2 + 9), halfH = labelH / 2;
        const top = Math.min(h * .24, 81) + halfH;
        const floor = Math.max(top, Math.min(h - halfH - 8, bottom - halfH - 9));
        const right = w - halfW, anchorX = w / 2, anchorY = cl(h / 2, top, floor);
        if (x >= halfW && x <= right && y - lift >= top && y <= floor) return { x, y: y - lift, directional: false };
        const dx = x - anchorX, dy = y - anchorY;
        const edgeX = dx > 0 ? right : halfW, edgeY = dy > 0 ? floor : top;
        const t = Math.min(1, dx ? (edgeX - anchorX) / dx : Infinity, dy ? (edgeY - anchorY) / dy : Infinity);
        return { x: cl(anchorX + dx * t, halfW, right), y: cl(anchorY + dy * t, top, floor), directional: true };
    }
    function paintPortalMarker() {
        if (!marker) return;
        if (splitView) { marker.hidden = true; return }
        const core = riftPhase === 'loot' ? G.find(g => g.core) : null, target = portal || core;
        marker.hidden = !target; if (!target) return;
        const x = target.x - cam.x, y = target.y - cam.y, p = actor() || P;
        const title = portal?.victory ? 'PORTAL DE REGRESO' : core ? 'NÚCLEO' : 'AGUJERO NEGRO';
        const text = (portal?.victory?'Portal de regreso':core ? 'Núcleo' : 'Agujero Negro') + ' ' + direction(Math.atan2(target.y - p.y, target.x - p.x)) + ' - ' + Math.round(hyp(target.x - p.x, target.y - p.y)) + ' m';
        const bottom = Math.min(...[deck, p2Deck].filter(d => d && !d.classList.contains('hidden') && d.offsetTop > 0).map(d => d.offsetTop), vh - 18);
        let place = markerPlacement(x, y, vw, vh, Math.min(vw - 18, 184), 30, bottom, core ? 28 : 51);
        marker.classList.toggle('is-direction', place.directional);
        const caption = place.directional ? text : core ? 'NÚCLEO · XP' : title;
        if (marker.textContent !== caption) marker.textContent = caption;
        if (place.directional) place = markerPlacement(x, y, vw, vh, marker.offsetWidth || 140, marker.offsetHeight || 30, bottom, core ? 28 : 51);
        marker.style.left = place.x + 'px'; marker.style.top = place.y + 'px';
    }
    const emptyActions = () => ({ s0: 0, s1: 0, s2: 0, s3: 0, pick: 0 });
    let net = null, netGuestLoadout = {}, netGuestName = '', crewSeats = [], launching = false, guestActions = emptyActions(), hostActions = {};
    const actionCodes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const netChoice = () => $('networkTransport')?.value === 'cloud' ? 'cloud' : 'lan';
    const netClient = () => privateAdminBuild ? null : netChoice() === 'cloud' ? window.NeonCloud : window.NeonNet;
    function lobbyText(t) { $('netStatus').textContent = t }

    function paintRoomSlots(seats = []) {
        const board = $('roomSlots');
        if (!board) return;
        board.classList.toggle('hidden', net?.transport !== 'cloud');
        const bySlot = new Map(seats.map(p => [p.slot, p]));
        for (const tile of board.children) {
            const slot = Number(tile.dataset.slot), pilot = bySlot.get(slot);
            const c = tile.querySelector('canvas'), name = tile.querySelector('.room-pilot-name');
            const loadout = pilot?.loadout || {};
            const role = Pilots?.get(loadout.pilotClass);
            const suit = window.NeonSuits.normalize(loadout.suit, loadout.skin);
            const signature = JSON.stringify([pilot?.name, suit,role?.name,loadout.pilotLook]);
            if (tile.dataset.painted === signature) continue;
            tile.dataset.painted = signature;
            tile.classList.toggle('is-waiting', !pilot);
            name.textContent = pilot?.name || 'Esperando piloto';
            if (role && pilot) name.title = role.name; else name.removeAttribute('title');
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);
            window.NeonSpriteArt?.drawPilot(ctx, c.width / 2, c.height / 2, Pilots?.appearance(suit,loadout.pilotClass) || suit, 0, { size: 37, pilotClass:loadout.pilotClass, pilotLook:loadout.pilotLook });
        }
    }
    function updateCrewLobby(info) {
        crewSeats = info.seats;
        paintRoomSlots(crewSeats);
        const liveSlots = new Set(crewSeats.map(p => p.slot));
        $('netLaunch').disabled = launching || !net.isHost || !liveSlots.has(0) || liveSlots.size < 2;
        if (hosting() && players.length && (st === 'playing' || st === 'levelup')) {
            for (const p of players.slice(1)) {
                const offline = !liveSlots.has(p.id);
                if (offline && !p.offline) { delete remoteKeys[p.id]; bn('P' + (p.id + 1) + ' DESCONECTADO') }
                p.offline = offline;
            }
        }
        if (hosting()) pruneOfflineChoices();
        if (guests() && !liveSlots.has(0) && netWasActive) {
            bn('ANFITRIÓN DESCONECTADO');
            netWasActive = false;
        }
        if (!$('netLobby').open) return;
        lobbyText(net.isHost ? liveSlots.size + '/4 PILOTOS CONECTADOS' :
            (liveSlots.has(0) ? 'Esperando a que el anfitrión inicie la partida.' : 'Esperando conexión con el anfitrión.'));
    }

    function updateLobby(info) {
        if (!net || !info) return;
        if (net.transport === 'cloud' && Array.isArray(info.seats)) { updateCrewLobby(info); return }
        $('roomToken').textContent = net.code;
        $('netLaunch').disabled = !net.isHost || !info.host || !info.guest;
        if (!net.isHost && info.host && info.guest) net.send({ type: 'input', keys: [], loadout: upgrades(), pilotName: cleanPilotName(signedPilotName()) });
        if (mode === 'host' || mode === 'guest') {
            const ready = !!(info.host && info.guest);
            if (st === 'playing' || st === 'levelup') {
                if (hosting() && players[1]) { players[1].offline = !ready; pruneOfflineChoices(); }
                if (ready) netWasActive = true;
                else if (netWasActive) { remoteKeys = {}; hostActions = {}; if (hosting()) setPause(true); bn(hosting() ? 'COMPAÑERO DESCONECTADO · ESC PARA SEGUIR' : 'ANFITRIÓN DESCONECTADO'); netWasActive = false }
            }
        }
        if (!$('netLobby').open) return;
        lobbyText(net.isHost ? (info.guest ? 'Compañero conectado. Todo listo.' : 'Comparte el código y la dirección del servidor.') : (info.host ? 'Esperando a que el anfitrión inicie la partida.' : 'Esperando conexión con el anfitrión.'));
    }
    function showCode() {
        $('roomCard').classList.remove('hidden'); $('roomToken').textContent = net.code;
        paintRoomSlots();
        $('roomURL').textContent = location.origin; $('roomURL').href = location.origin;
        const hint = $('roomShareHint'); if (hint) hint.firstChild.textContent = net.transport === 'cloud' ? 'Comparte el código y esta dirección: ' : 'En otro PC usa la dirección «En la red local» de la terminal. Este PC: ';
        $('netLaunch').classList.toggle('hidden', !net.isHost);
    }
    function openLobby() {
        if (net) net.close(); net = null; netGuestLoadout = {}; netGuestName = ''; crewSeats = []; mode = 'solo'; hostActions = {}; guestActions = emptyActions();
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
    $('networkTransport')?.addEventListener('change', () => { $('networkTransport').dataset.chosen = '1'; if (net) net.close(); net = null; netGuestLoadout = {}; netGuestName = ''; crewSeats = []; $('roomCard').classList.add('hidden'); $('netLaunch').disabled = true; syncNetChooser() });
    async function requestRoom(code) {
        if (!netClient()?.open) return;
        if (net) net.close(); net = null; netGuestLoadout = {}; netGuestName = ''; crewSeats = [];
        const transport = netChoice(), selector = $('networkTransport'); selector.disabled = true;
        $('netCreate').disabled = $('netJoin').disabled = true; lobbyText('Conectando…');
        try {
            const conn = await netClient().open(code, { lobby: updateLobby, packet: onPacket, error: () => lobbyText('Intentando recuperar la conexión…') });
            if (!$('netLobby').open) { conn.close(); return } net = Object.assign({}, conn, { transport }); showCode(); lobbyText(conn.isHost ? 'Sala lista. Comparte el código.' : 'Conectado. Esperando al anfitrión.'); conn.lobby?.();
        } catch (e) { lobbyText(e.message || 'No se pudo conectar al servidor.') }
        finally { selector.disabled = false; $('netCreate').disabled = $('netJoin').disabled = false }
    }
    $('networkBtn').onclick = openLobby;
    $('netCreate').onclick = () => requestRoom();
    $('joinForm').onsubmit = e => { e.preventDefault(); const code = $('roomCode').value.trim().toUpperCase(); const size = netChoice() === 'cloud' ? 6 : 5; if (new RegExp('^[A-Z0-9]{' + size + '}$').test(code)) requestRoom(code); else lobbyText('Introduce un código válido de ' + size + ' caracteres.') };
    $('netClose').onclick = () => $('netLobby').close();
    $('netLobby').addEventListener('close', () => { if (net && st === 'menu') { net.close(); net = null } });
    $('netLaunch').onclick = async () => {
        if (!net?.isHost || $('netLaunch').disabled || launching) return;
        const conn = net;
        let team = netGuestLoadout;
        if (conn.transport === 'cloud') {
            team = crewSeats.filter(s => s.slot > 0);
            if (!team.length) return;
            launching = true; $('netLaunch').disabled = true;
            try {
                if (!await conn.launch(team.map(s => s.slot))) throw Error('La sala cambió. Comprueba los pilotos conectados.');
            } catch (e) {
                if (net === conn) { $('netLaunch').disabled = false; lobbyText(e.message); }
                return;
            } finally { launching = false; }
            if (net !== conn) return;
        }
        start('host', undefined, team); netWasActive = true; $('netLobby').close(); sendSnapshot()
    };
    function sendInput() {
        if (!net || !guests()) return;
        const held = mapControls().filter(k => k && keys[k]);
        const now = performance.now(), signature = held.join(',') + '|' + Object.values(guestActions).join(',');
        if (signature === netKeysSignature && now - lastInputSent < (net.transport === 'cloud' ? 350 : 175)) return;
        netKeysSignature = signature; lastInputSent = now;
        net.send({ type: 'input', keys: held, ...guestActions, ...(T < 1.6 ? { loadout: upgrades(), ...(net.transport === 'lan' ? { pilotName: cleanPilotName(signedPilotName()) } : {}) } : {}) });
    }
    function sendSnapshot(w) {
        if (!net?.isHost) return;
        const entities = wirePacker ? wirePacker.pack({ E,B,EB,G,PK,FX,FT,RG },players) : { E,B,EB,G,PK,FX,FT,RG };
        net.send({ type: 'state', seed, st, w: typeof w === 'boolean' ? w : st === 'ended' ? $('endEyebrow').textContent === 'SEÑAL RESTABLECIDA' : null, abandoned: abandonedRun, paused, T, wave, kills, score, riftMode, finalStarted, eternityDefeatedAt, endless, endlessWave, portal, mainTime, riftWins, riftPhase, waveRift, waveRiftRemaining:WaveRift?.count(E), world: world?.snapshot(), rewarding, pickSerial, upgradeFor, choices: packChoices(), shipInside, shipCleared: [...shipCleared].slice(-256), arenaLeft: arena ? Math.max(0, Math.ceil((arena.ship ? 140 : RIFT_TIME) - (T - arena.at))) : 0, players, ...entities, boss, opts: opts.map(o => o.i) }, st === 'ended');
    }
    function guestUpgrade(ids, choices) {
        if (Array.isArray(choices)) {
            pendingChoices.clear();
            for (const seat of choices.slice(0, 4)) {
                if (!Array.isArray(seat) || !players.some(p => p.id === seat[0]) || !Number.isSafeInteger(seat[1]) || !Array.isArray(seat[2])) continue;
                const options = seat[2].slice(0, 7).map(i => Number.isInteger(i) ? rewards[i] : null).filter(Boolean);
                if (options.length) pendingChoices.set(seat[0], { serial: seat[1], options });
            }
            renderParallelChoices(); return;
        }
        // A legacy host still sends one seat at a time until its tab is reloaded.
        pendingChoices.clear();
        opts = Array.isArray(ids) ? ids.map(i => rewards[i]).filter(Boolean) : [];
        const me = actor();
        if (upgradeFor !== me?.id) { waitForPilot([upgradeFor]); return; }
        showUpgrade(opts, rewarding, pickRemote, me);
    }
    function pickRemote(i) {
        if (!guests() || st !== 'levelup' || !Number.isInteger(i) || i < 0 || i >= opts.length) return;
        const mine = pendingChoices.get(actor()?.id), serial = mine?.serial ?? pickSerial;
        if ((pendingChoices.size && !mine) || (!pendingChoices.size && actor()?.id !== upgradeFor) || submittedPick === serial) return;
        submittedPick = serial; guestActions.pick++; guestActions.choice = i; guestActions.level = serial;
        if (mine) renderParallelChoices();
        sendInput();
    }
    function onPacket(s) {
        if (!net || !s) return;
        if (s.type === 'input' && net.isHost) {
            const slot = net.transport === 'cloud' ? s.slot : 1;
            if (net.transport === 'cloud' && !crewSeats.some(p => p.slot === slot && slot > 0)) return;
            const player = players.find(p => p.id === slot);
            if (s.loadout && typeof s.loadout === 'object') {
                if (net.transport !== 'cloud') { netGuestLoadout = s.loadout; netGuestName = cleanPilotName(s.pilotName) || netGuestName; if (player && netGuestName) player.name = netGuestName; }
                if (hosting() && T < 2 && player && player.lvl === 1 && !player.remoteLoadoutSet && net.transport !== 'cloud') { const p = player, set = makePlayer(slot, s.loadout); const ratio = p.hp / p.max; Object.assign(p, { pilotClass: set.pilotClass, pilotLook: set.pilotLook, skin: set.skin, suit: set.suit, hp: set.max * ratio, max: set.max, dmg: set.dmg, speed: set.speed, armor: set.armor, regen: set.regen, cooldownMod: set.cooldownMod, baseStats: set.baseStats, xpGain: set.xpGain, mag: set.mag, slots: set.slots, skillExclusions: set.skillExclusions, weapon: set.weapon, autoSkill: set.autoSkill, burstLeft: 0, shoot: 0, remoteLoadoutSet: true }) }
            }
            if (!hosting() || !player || player.offline) return;
            const controls = remoteKeys[slot] = {}, actions = hostActions[slot] ||= emptyActions(); for (const k of Array.isArray(s.keys) ? s.keys : []) if (actionCodes.includes(k)) controls[k] = true;
            for (const a of ['s0', 's1', 's2', 's3', 'pick']) if (Number.isSafeInteger(s[a]) && s[a] > actions[a]) {
                actions[a] = s[a]; if (a === 'pick') { if (s.level === (pendingChoices.get(slot)?.serial ?? (pendingChoices.size ? null : pickSerial))) pickLv(s.choice, slot) } else pressSkill(player, Number(a[1]))
            }
            return;
        }
        if (s.type !== 'state' || net.isHost || !Array.isArray(s.players) || s.players.length < 2 || s.players.length > (net.transport === 'cloud' ? 4 : 2) || s.players[0]?.id !== 0 || !s.players.some(p => p?.id === (net.slot ?? 1)) || new Set(s.players.map(p => p?.id)).size !== s.players.length || s.players.some(p => !Number.isInteger(p?.id) || p.id < 0 || p.id > 3)) return;
        // LAN and Internet use the same host state. Do not enter the final arena
        // from a host that is still running the old 30-second test page.
        if ((s.finalStarted || s.boss?.final) && (!Number.isFinite(s.mainTime) || s.mainTime < finalStart)) {
            const message = 'El anfitrión debe recargar el juego y crear una sala nueva.';
            lobbyText(message);
            if (guests() && st === 'playing') bn(message);
            return;
        }

        const initial = !guests() || st === 'menu';
        if (initial) { start('guest', s.seed); netWasActive = true; $('netLobby').close() } else netWasActive = true;
        const old = remoteBrief;
        s = Wire?.unpack(s) ?? (s.wire == null ? s : null);
        if (!s) return;
        const arrived = performance.now(), jumped = initial || old?.rift !== !!s.riftMode || old?.final !== !!s.finalStarted;
        wireMotion?.take(s, arrived, jumped);
        guestFrameAt = arrived; guestFrameTime = s.T;
        seed = s.seed; T = s.T; wave = s.wave; kills = s.kills; score = s.score; riftMode = !!s.riftMode; endless=s.endless===true; endlessWave=s.endlessWave||0; eternityDefeatedAt=Number.isFinite(s.eternityDefeatedAt)?s.eternityDefeatedAt:null; finalStarted=!!(s.finalStarted || s.boss?.final&&!endless); portal = s.portal; mainTime = s.mainTime; riftWins = s.riftWins || 0; riftPhase = s.riftPhase || ''; world?.restore(s.world); rewarding = !!s.rewarding; pickSerial = s.pickSerial || 0; upgradeFor = s.upgradeFor || 0; shipInside = s.shipInside || ''; shipCleared = new Set(s.shipCleared || []); arenaLeft = s.arenaLeft || 0;
        waveRift = WaveRift?.restore(s.waveRift);
        waveRiftRemaining = Number.isInteger(s.waveRiftRemaining) ? cl(s.waveRiftRemaining,0,3) : (WaveRift?.count(s.E)||0);
        players = s.players; P = players[0]; E = s.E; B = s.B; EB = s.EB; G = s.G; PK = s.PK; FX = s.FX; FT = s.FT; RG = s.RG; boss = s.boss;
        if (initial || old?.rift !== riftMode || old?.final !== finalStarted) centerCam(true);
        if (old?.rift !== riftMode && riftMode) bn('ENTRANDO EN LA RUPTURA'); else if (old?.rift && !riftMode && s.st !== 'levelup') bn(riftWins > old.wins ? 'RUPTURA SUPERADA · VUELTA A LA RUN' : 'VUELTA A LA RUN · SIN RECOMPENSA');
        if (boss) { $('bossBar').classList.remove('hidden'); $('bossName').textContent = boss.final ? finalName(boss) : boss.nm } else $('bossBar').classList.add('hidden');
        if (finalStarted && !old?.final) bn('LA ETERNIDAD · ESPEJO CELESTE');
        else if (!old || old.wave !== wave) bn('OLEADA ' + wave);
        if (boss?.final && boss.special && old?.special !== boss.special.kind) bn({ ray: 'RAYO GIRATORIO', wave: 'ONDA EXPANSIVA · CÚBRETE TRAS UN PILAR', meteors: 'LLUVIA DE METEOROS' }[boss.special.kind]);
        if (boss?.exposed && !old?.exposed) bn(exposedBanner);
        if (!old?.portal && portal) bn(portal.victory?'LA ETERNIDAD DERROTADA · CRUZA EL PORTAL':'AGUJERO NEGRO DETECTADO · SIGUE LA FLECHA');
        if (!riftMode && !finalStarted && waveRift?.phase !== old?.waveRift) {
            const cue = {warning:'warning',active:'spawn',cleared:'reward'}[waveRift?.phase];
            if(cue)bn(incursionCues[cue]);
        }
        if (old && old.hp > actor().hp) { hurtF = .8; shake = 7; sfx('hurt') }
        if (!old || old.paused !== s.paused) { if (s.paused) bn('EL ANFITRIÓN HA PAUSADO LA PARTIDA'); else if (old?.paused) bn('PARTIDA REANUDADA') }
        if (s.st === 'ended') { finish(!!s.w, s.abandoned === true); return }
        st = s.st; paused = s.paused;
        if (st === 'levelup') {
            if (Array.isArray(s.choices) || !old || old.st !== 'levelup' || old.pickSerial !== pickSerial) guestUpgrade(s.opts, s.choices);
        } else {
            if (old?.st === 'levelup') { resetUpgradeChoices(); cv.focus?.({ preventScroll: true }); }
            $('lvlMenu').classList.add('hidden');
        }
        remoteBrief = { wave, paused: s.paused, hp: actor().hp, pickSerial, rift: riftMode, final: finalStarted, exposed: !!boss?.exposed, special: boss?.special?.kind, portal: !!portal, wins: riftWins, waveRift:waveRift?.phase, st };
        hurtF = Math.max(0, hurtF - .11); shake = Math.max(0, shake - 1.6);
    }
    window.addEventListener('keydown', e => {
        if (st === 'menu' || st === 'ended' || e.target?.matches?.('input,textarea')) return;
        if (st === 'playing' && (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) || (e.code === 'Enter' && mode === 'local'))) e.preventDefault();
        keys[e.code] = true;
        if (e.code === 'Escape' && st === 'playing' && !e.repeat) { setPause(guests() ? !guestInspect : !paused); return }
        if (st === 'levelup' && !e.repeat) {
            let seat = guests() ? actor()?.id : 0, pick = -1;
            const second = mode === 'local' && (/^Numpad[1-6]$/.test(e.code) || /^Digit[7890]$/.test(e.code));
            if (mode === 'local' && second) seat = 1;
            if (e.code === 'Escape' && mode === 'local' && pendingChoices.size) {
                const focused = Number(e.target?.closest?.('[data-choice-seat]')?.dataset.choiceSeat);
                const backSeats = [...pendingChoices].filter(([, offer]) => offer.options.some(o => o.fusion === 'back')).map(([id]) => id);
                if (backSeats.includes(focused)) seat = focused;
                else if (backSeats.length === 1) seat = backSeats[0];
            }
            const available = pendingChoices.size ? pendingChoices.get(seat)?.options || [] : opts;
            if (e.code === 'Escape') pick = available.findIndex(o => o.fusion === 'back');
            else if (second) pick = ({ Digit7: 0, Digit8: 1, Digit9: 2, Digit0: 3 })[e.code] ?? +e.code.at(-1) - 1;
            else if (/^Digit[1-6]$/.test(e.code)) pick = +e.code.at(-1) - 1;
            if (pick >= 0 && pick < available.length && (e.code === 'Escape' || available[pick].fusion !== 'back')) {
                e.preventDefault();
                if (guests()) pickRemote(pick); else pickLv(pick, seat);
            }
            return;
        }
        if (st !== 'playing' || paused || guestInspect || e.repeat) return;
        const p1 = e.code === 'Space' ? 0 : e.code === 'KeyX' ? 1 : /^Digit[1-4]$/.test(e.code) ? Number(e.code[5]) - 1 : -1;
        if (guests()) { const allowed = mapControls().filter(Boolean); if (p1 >= 0) triggerSlot(p1); else if (allowed.includes(e.code)) sendInput(); return }
        if (p1 >= 0) triggerSlot(p1);
        if (mode === 'local' && players[1]) {
            const p2 = ({ ShiftRight: 0, Enter: 1, Digit7: 0, Digit8: 1, Digit9: 2, Digit0: 3 })[e.code] ?? (/^Numpad[1-4]$/.test(e.code) ? Number(e.code[6]) - 1 : -1);
            if (p2 >= 0) pressSkill(players[1], p2);
        }
    });
    window.addEventListener('keyup', e => { delete keys[e.code]; if (guests() && actionCodes.includes(e.code)) sendInput() });
    const resetInput = () => { keys = {}; if (guests()) sendInput(); else if (mode !== 'host' && st === 'playing') setPause(true) };
    window.addEventListener('blur', resetInput);
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { if (document.hidden) resetInput() });
    if (adminLocal) {
        const maxAdminTime=12*60*60, maxAdminCoord=100000;
        const cleanAdmin=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[-_]+/g,' ').replace(/\s+/g,' ');
        const parseNum=text=>/^[+-]?\d+(?:[.,]\d+)?$/.test(String(text))?Number(String(text).replace(',','.')):NaN;
        function parseTime(text) {
            if(/^\d{1,4}:[0-5]\d$/.test(text)){const [m,s]=text.split(':').map(Number);return m*60+s;}
            const n=parseNum(text);return Number.isFinite(n)&&n>=0?Math.floor(n):NaN;
        }
        const ok=(message,data)=>({ok:true,message,...(data===undefined?{}:{data})});
        const error=message=>({ok:false,message});
        const bName=()=>boss?.nm||boss?.bodyTitle||(boss?.prism?'El Prisma Viviente':null);
        const ready=()=>st==='playing'&&mode==='solo'&&!!players?.[0]&&players?.[0].hp>0;
        const getPower=p=>Math.max(1,Number(p?.adminPower)||1);
        function setPower(p,n) {
            const previous=getPower(p),next=cl(n,1,10000);
            p.dmg=p.dmg/previous*next;p.adminPower=next;
            return next;
        }
        function refreshAdmin() {
            centerCam(true); refreshLayers();fr=0;hud();
            if(paused)draw();
        }
        function adminFresh(target = adminGalaxy || galaxy || 'milky-way', worldSeed) {
            adminGalaxy=(target==='andromeda'||window.NeonExpeditions?.catalog?.[target])?target:'milky-way';
            const old=getPower(players?.[0]), s=Number.isInteger(worldSeed)?worldSeed:adminGalaxy==='andromeda'?46049:12345;
            start('solo',s);if(ready()&&old!==1)setPower(players?.[0],old);
        }
        const expCatalog=Object.values(window.NeonExpeditions?.catalog||{});
        const zones=Object.freeze({
            ...Object.fromEntries(expCatalog.flatMap(g=>g.biomes.map(b=>[cleanAdmin(b.name),{galaxy:g.id,name:b.name,id:cleanAdmin(b.id),aliases:[cleanAdmin(b.id)]}]))),
            'zero orbit':{galaxy:'milky-way',name:'Órbita Cero',id:'orbita cero',aliases:['orbit zero','orbita cero']},
            'violet nebula':{galaxy:'milky-way',name:'Nebulosa Violeta',id:'nebulosa violeta',aliases:['nebulosa violeta']},
            'io rings':{galaxy:'milky-way',name:'Anillos de Ío',id:'anillos de io',aliases:['rings of io','anillos de io']},
            'emerald belt':{galaxy:'milky-way',name:'Cinturón Esmeralda',id:'cinturon esmeralda',aliases:['cinturon esmeralda']},
            'crystal sea':{galaxy:'andromeda',name:'Mar de Cristal',id:'crystal',aliases:['sea of crystal','mar de cristal','cristal','crystal']},
            'magnetic belt':{galaxy:'andromeda',name:'Cinturón Magnético',id:'magnetic',aliases:['cinturon magnetico','magnetico','magnetic']},
            'ionized fault':{galaxy:'andromeda',name:'Falla Ionizada',id:'ionized',aliases:['ionised fault','falla ionizada','ionizada','ionized']},
            'prismatic corona':{galaxy:'andromeda',name:'Corona Prismática',id:'prismatic',aliases:['prismatic crown','corona prismatica','prisma','prismatic']}
        });
        const bossTargets=Object.freeze({
            ...Object.fromEntries(expCatalog.flatMap(g=>[{type:'expedition-final',name:g.final.name,id:g.final.id,galaxy:g.id,aliases:[cleanAdmin(g.final.id)]},...g.minibosses.map(b=>({type:'expedition-mini',name:b.name,id:b.id,galaxy:g.id,aliases:[cleanAdmin(b.id)]})),...g.destinations.map(d=>({type:'expedition-destination',name:d.boss.name,id:d.id,galaxy:g.id,aliases:[cleanAdmin(d.id),cleanAdmin(d.name)]})),...g.ships.map(d=>({type:'expedition-ship',name:d.captain.name,id:d.id,galaxy:g.id,aliases:[cleanAdmin(d.id),cleanAdmin(d.name)]}))].map(b=>[cleanAdmin(b.name),b]))),
            eternity:{type:'eternity',name:'La Eternidad',aliases:['the eternity','eternidad','la eternidad']},
            'living prism':{type:'prism',name:'El Prisma Viviente',aliases:['the living prism','prism','prisma','el prisma viviente','prisma viviente']},
            'ton 618':{type:'ton618',name:'La Oscuridad',aliases:['ton','ton618','darkness','the darkness','oscuridad','la oscuridad']},
            'sagittarius a*':{type:'sagittarius',name:'Sagittarius A*',aliases:['sagittarius','sagittarius a','sagitario','sagitario a','sagitario a*']},
            betelgeuse:{type:'betelgeuse',name:'Betelgeuse',aliases:[]}
        });
        const objectTargets=Object.freeze({
            ...Object.fromEntries(expCatalog.flatMap(g=>g.biomes.flatMap(b=>b.hazards.map(h=>[cleanAdmin(h.name),{type:'expedition-object',galaxy:g.id,id:h.id,aliases:[cleanAdmin(h.id)]}])))),
            asteroid:{type:'asteroid',aliases:['rock','roca','asteroide','asteroide facetado']},
            wormhole:{type:'wormhole',aliases:['gusano','agujero de gusano','pliegue','pliegue bitonal']},
            'pulse star':{type:'star',aliases:['star','estrella','estrella de pulso']},
            'resonant probe':{type:'relic',aliases:['probe','relic','sonda','sonda resonante','reliquia']},
            'toxic cloud':{type:'poison-gas',aliases:['poison gas','gas','nube toxica','nube de oxido vivo']},
            'ton 618':{type:'ton618',aliases:['ton','ton618']},
            'sagittarius a*':{type:'sagittarius',aliases:['sagittarius','sagittarius a','sagitario','sagitario a','sagitario a*']},
            betelgeuse:{type:'betelgeuse',aliases:[]}
        });
        const findTarget=(catalog,input)=>Object.hasOwn(catalog,input)?catalog[input]:
            Object.values(catalog).find(spec=>spec.aliases.includes(input));
        const getGalaxy=input=>window.NeonExpeditions?.catalog?.[input]?input:input==='andromeda'?'andromeda':
            ['milky way','milkyway','via lactea','lactea'].includes(input)?'milky-way':null;
        const galaxyName=id=>window.NeonExpeditions?.catalog?.[id]?.name||(id==='andromeda'?'Andromeda':'Milky Way');
        const fieldStat=(field,title,unit,min,max,aliases=[],flags={})=>({
            title,unit,min,max,aliases,...flags,get:p=>p[field],set:(p,n)=>{p[field]=n;}
        });
        const pilotStats=Object.freeze({
            health:{...fieldStat('hp','Health','HP',1,10000,['hp','vida']),max:p=>p?.max||10000},
            'max-health':{...fieldStat('max','Maximum health','HP',1,10000,['max hp','maximum health','vida maxima','max vida'],{integer:true}),
                set:(p,n)=>{p.max=n;p.hp=Math.min(p.hp,n);}},
            damage:{title:'Damage before admin power',unit:'multiplier',min:.05,max:1000,ratio:true,multiply:true,
                aliases:['base damage','dmg','dano'],get:p=>p.dmg/getPower(p),set:(p,n)=>{p.dmg=n*getPower(p);}},
            'effective-damage':fieldStat('dmg','Effective damage','multiplier',.05,10000000,['damage effective','total damage','dano efectivo'],{ratio:true,multiply:true}),
            speed:fieldStat('speed','Movement speed','units/s',5,2000,['move speed','movement speed','velocidad']),
            regeneration:fieldStat('regen','Regeneration','HP/s',0,1000,['regen','regeneracion']),
            armor:fieldStat('armor','Armor','ratio',0,.95,['armour','armadura','proteccion'],{ratio:true}),
            cadence:{title:'Fire cadence setting',unit:'ratio',min:.1,max:10,ratio:true,aliases:['fire rate','firing rate','cadencia'],
                get:p=>1/(p.rate||1),set:(p,n)=>{p.rate=1/n;}},
            cooldown:{title:'Skill recharge rate for the next activation',unit:'ratio',min:.1,max:10,ratio:true,
                aliases:['recharge','cooldown rate','recarga'],get:p=>(p.baseStats?.cooldownMod||1)/(p.cooldownMod||1),
                set:(p,n)=>{p.cooldownMod=(p.baseStats?.cooldownMod||1)/n;}},
            magnet:fieldStat('mag','Pickup magnet radius','units',0,2500,['magnet radius','mag','iman']),
            'xp-gain':fieldStat('xpGain','XP gain','ratio',.05,100,['experience gain','xp multiplier','experiencia'],{ratio:true}),
            multishot:fieldStat('multi','Projectiles per volley line','count',1,3,['multi shot','disparo multiple'],{integer:true}),
            pierce:fieldStat('pierce','Extra enemies pierced','count',0,24,['piercing','penetracion','perforacion'],{integer:true}),
            'projectile-speed':{title:'Projectile speed',unit:'ratio',min:.1,max:6,ratio:true,
                aliases:['bullet speed','velocity','velocidad proyectil'],get:p=>1+.15*(p.runUpgrades?.velocity||0),
                set:(p,n)=>{(p.runUpgrades||={}).velocity=(n-1)/.15;}},
            shield:{...fieldStat('shield','Shield strength','HP',0,10000,['escudo']),
                set:(p,n)=>{p.shield=n;if(n>0&&!(p.shieldTime>0))p.shieldTime=8;}},
            'shield-duration':fieldStat('shieldTime','Shield duration','s',0,120,['shield time','duracion escudo']),
            invulnerability:fieldStat('inv','Invulnerability remaining','s',0,120,['invulnerability time','invincible','invulnerabilidad']),
            orbs:fieldStat('orbs','Orbiting orbs','count',0,12,['orb count','orbes'],{integer:true})
        });
        const lookupStat=name=>Object.keys(pilotStats).find(id=>cleanAdmin(id)===name||pilotStats[id].aliases.includes(name));
        const shortNumber=n=>String(Math.round(n*10000)/10000);
        const statFormat=(spec,n)=>spec.multiply?'×'+shortNumber(n):spec.ratio?shortNumber(n*100)+'%':shortNumber(n)+(spec.unit==='count'?'':' '+spec.unit);
        const maxStat=(spec,p)=>typeof spec.max==='function'?spec.max(p):spec.max;
        function statValue(id,spec,p) {
            const value=Number(spec.get(p));
            return {name:id,title:spec.title,unit:spec.unit,value:Number.isFinite(value)?value:null,min:spec.min,max:maxStat(spec,p)};
        }
        function listStats() {
            const p=ready()?players?.[0]:null;
            const stats=Object.entries(pilotStats).map(([id,spec])=>p?statValue(id,spec,p):{name:id,title:spec.title,unit:spec.unit});
            const lines=stats.map(v=>'• '+v.name+(v.value!=null?': '+statFormat(pilotStats[v.name],v.value):' ('+v.title+')'));
            return ok('Editable flight stats:\n'+lines.join('\n')+
                '\nUsage: stat speed 240 · stat health +20 · stat armor 35% · stat cadence 125%. Changes are flight-only. Proportions accept decimals or %; signed % values are percentage-point adjustments.',
                {stats,active:!!p});
        }
        function editStat(tail) {
            if(!tail)return listStats();
            const p=ready()?players?.[0]:null, all=cleanAdmin(tail);
            let id=lookupStat(all), valueText='';
            if(!id){
                const parts=tail.match(/^(.+?)\s+(\S+)$/);
                if(parts){id=lookupStat(cleanAdmin(parts[1]));valueText=parts[2];}
            }
            if(!id)return error('Unknown stat. Use stats or list stats to see editable names.');
            const spec=pilotStats[id];
            if(!valueText){
                const example=id==='speed'?'240':spec.ratio?(id==='armor'?'35%':'125%'):'10';
                return p?ok(spec.title+': '+statFormat(spec,spec.get(p))+'. Example: stat '+id+' '+example+'.',statValue(id,spec,p)):
                    ok(spec.title+' ('+spec.unit+'). Start a flight to view or change it. Example: stat '+id+' '+example+'.',{name:id,unit:spec.unit});
            }
            if(!p)return error('Start a flight and close pending choices before changing stats.');
            const match=valueText.match(/^([+-]?)(\d+(?:[.,]\d+)?|[.,]\d+)(%)?$/);
            if(!match||match[3]&&!spec.ratio)return error('Use a numeric value or signed delta'+(spec.ratio?'; decimal and % forms are accepted.':'. Percentages are not accepted here.'));
            let amount=Number(match[2].replace(',','.'));
            if(match[3])amount/=100;
            if(!Number.isFinite(amount)||spec.integer&&!Number.isInteger(amount))return error(spec.integer?'Use a whole number for this stat.':'The value is not a finite number.');
            const before=Number(spec.get(p))||0, requested=match[1]?before+(match[1]==='-'?-amount:amount):amount;
            const adjusted=cl(requested,spec.min,maxStat(spec,p));spec.set(p,adjusted);refreshAdmin();
            const data=statValue(id,spec,p);
            return ok(spec.title+': '+statFormat(spec,data.value)+'.'+(adjusted!==requested?' Limited to this stat’s allowed range.':''),data);
        }
        const descriptions=Object.freeze({
            commands:['help','list [commands|zones|bosses|objects|stats]','status','start [milky way|andromeda|kairon|asterion|thalass|velar|nox]','restart',
                'pause','resume','power [number|+number|-number]','time [mm:ss|seconds]','advance <seconds>',
                'rewind <seconds>','goto <x> <y>','zone [name]','boss [name]','object [name]','heal [amount]','xp <amount>','stats','stat [name] [value|+delta|-delta]'],
            zones:['zone milky way','zone andromeda',...expCatalog.map(g=>'zone '+g.id),...Object.keys(zones).map(name=>'zone '+name)],
            bosses:Object.keys(bossTargets).map(name=>'boss '+name),
            objects:Object.keys(objectTargets).map(name=>'object '+name)
        });
        const categoryAliases=Object.freeze({command:'commands',comandos:'commands',comando:'commands',
            zone:'zones',biome:'zones',biomes:'zones',zonas:'zones',zona:'zones',biomas:'zones',galaxies:'zones',
            boss:'bosses',jefes:'bosses',jefe:'bosses',object:'objects',items:'objects',objetos:'objects',objeto:'objects',stat:'stats',statistics:'stats',estadisticas:'stats'});
        function discover(input='commands') {
            const topic=Object.hasOwn(categoryAliases,input)?categoryAliases[input]:input;
            if(topic==='stats')return listStats();
            if(!Object.hasOwn(descriptions,topic))return error('Usage: list [commands|zones|bosses|objects|stats].');
            const choices=descriptions[topic];
            return ok(topic[0].toUpperCase()+topic.slice(1)+':\n'+choices.map(line=>'• '+line).join('\n')+
                (topic==='commands'?'\nTip: type zone, boss, or object on its own to see every target.':''),{topic,choices:[...choices]});
        }
        function adjustTime(value) {
            if(!Number.isFinite(value)||value<0||value>maxAdminTime)return error('Time must be between 00:00 and 720:00.');
            let reset=false;
            if(value<mainTime&&(finalStarted||arena||expEncounter||boss?.prism)){
                adminFresh(galaxy,seed);reset=true;
            }
            mainTime=value;wave=Math.floor(Math.min(value,finalStart-1)/33)+1;waveT=value%33;
            if(!arena && !riftMode) {
                update(0);
                if(boss?.final&&!boss.exposed&&mainTime>=Foes.vulnerableAt)exposeEternity(boss);
            }
            refreshAdmin();
            return ok('Time: '+elapsedLabel(mainTime)+'.'+(reset?' The arena was reset safely when rewinding.':''),{time:mainTime,wave});
        }
        function safeAdminMove(p,x,y) {
            if(![x,y].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(y))>maxAdminCoord)return null;
            const r=p.r, inArena=!!(finalStarted&&!andromeda()||arena||riftMode);
            const clear=(nx,ny)=>Math.max(Math.abs(nx),Math.abs(ny))<=maxAdminCoord&&!battleSolid(nx,ny,r)&&
                (inArena||!World.isHazard?.(nx,ny,r,seed)&&!andromedaObjects?.isHazard?.(nx,ny,r));
            for(let i=0;i<41;i++){
                const a=i*2.3999632297,d=i===0?0:18*Math.ceil(i/7),nx=Math.round(x+Math.cos(a)*d),ny=Math.round(y+Math.sin(a)*d);
                if(!clear(nx,ny))continue;
                const body={x:nx,y:ny,r};resolveBattle(body);
                if(!clear(body.x,body.y)||hyp(body.x-nx,body.y-ny)>28)continue;
                p.x=body.x;p.y=body.y;clearFlight(p);p.inv=Math.max(p.inv,.65);refreshAdmin();
                return {x:p.x,y:p.y};
            }
            return null;
        }
        function changeZone(input) {
            const target=getGalaxy(input);
            if(target){
                adminFresh(target);
                return ok('Sandbox flight started in '+galaxyName(target)+'.');
            }
            const spec=findTarget(zones,input);
            if(!spec)return error('Unknown zone. Use zone or list zones to find valid targets.');
            if(!ready()||galaxy!==spec.galaxy||arena||riftMode||finalStarted||boss?.prism)adminFresh(spec.galaxy);
            const p=players?.[0],coords=[-2400,-1600,-800,350,850,1600,2400];
            if(!p)return error('No active pilot.');
            const pairs=coords.flatMap(x=>coords.map(y=>[x,y])).sort((a,b)=>hyp(a[0],a[1])-hyp(b[0],b[1]));
            for(const [x,y] of pairs){
                const d=World.district?.(x,y);
                if(cleanAdmin(d?.id??d?.key??d?.name??d)!==spec.id)continue;
                const landed=safeAdminMove(p,x,y);
                if(landed)return ok('Zone: '+spec.name+'.',landed);
            }
            return error('No safe position found in '+spec.name+'.');
        }
        function adminBoss(input) {
            const spec=findTarget(bossTargets,input);
            if(!spec)return error('Unknown boss. Use boss or list bosses to find valid targets.');
            if(spec.type.startsWith('expedition-')){adminFresh(spec.galaxy);if(!ready()||!expCombat)return error('Could not start this expedition.');if(spec.type==='expedition-final'){mainTime=120;expEnter(null,true);}else if(spec.type==='expedition-mini'){const p=players[0],m=expCombat.createMini(spec.id,p.x+180,p.y-100,1);if(m){resolveBattle(m);E.push(m);}}else{const site=world.sites(seed).find(q=>q.id===spec.id);if(site)expEnter(site);}refreshAdmin();return ok('Sandbox: '+spec.name+'. No progress is saved.');}
            if(spec.type==='eternity'){
                adminFresh('milky-way');mainTime=finalStart;wave=Math.floor((finalStart-1)/33)+1;startFinal();refreshAdmin();
                return ok('La Eternidad is active in its arena. Use time 40:00 to expose it.',{time:mainTime,wave});
            }
            if(spec.type==='prism'){
                adminFresh('andromeda');mainTime=practiceGalaxy?120:finalStart;wave=Math.floor(mainTime/33)+1;update(0);refreshAdmin();
                return boss?.prism?ok('El Prisma Viviente is active.',{time:mainTime}):error('Could not start El Prisma Viviente.');
            }
            adminFresh('milky-way');
            const site=World.celestialSites?.(seed).find(o=>o.type===spec.type);
            const object=site&&World.objectAt?.(site.gx,site.gy,seed);
            if(!object)return error('This encounter was not found for the current seed.');
            const marker=world?.celestialAt?.(object.x,object.y,seed)??object;
            enterRift(null,marker);refreshAdmin();
            return boss?ok('Encounter: '+(bName()||object.name||spec.name)+'.'):error('Could not open the arena.');
        }
        function adminObject(input) {
            const spec=findTarget(objectTargets,input);
            if(!spec)return error('Unknown object. Use object or list objects to find valid targets.');
            if(spec.type==='expedition-object'){adminFresh(spec.galaxy);if(!ready())return error('No active pilot.');for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){const q=World.objectAt(x,y,seed);if(q?.spec?.id===spec.id){const p=players[0],landed=safeAdminMove(p,q.x+q.r+65,q.y);if(landed)return ok('Object: '+input+'.',landed);}}return error('Object not found for this seed.');}
            const type=spec.type,milky=['ton618','sagittarius','betelgeuse'].includes(type),target=milky?'milky-way':'andromeda';
            if(!ready()||galaxy!==target||arena||riftMode||finalStarted||boss?.prism)adminFresh(target);
            const p=players?.[0];if(!p)return error('No active pilot.');
            let site;
            if(milky){
                const coords=World.celestialSites?.(seed).find(o=>o.type===type);
                if(coords)site=World.objectAt?.(coords.gx,coords.gy,seed);
            } else {
                const entries=andromedaObjects?.nearby(p.x,p.y,1750)||[];
                site=entries.filter(o=>o.type===type).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0]
                    ?? andromedaObjects?.nearby(140,140,1300).find(o=>o.type===type);
            }
            if(!site)return error('This object was not found for the current seed.');
            const offset=Math.max(site.heatRadius||0,site.gravity||0,site.r||0)+p.r+58;
            for(let i=0;i<16;i++){
                const angle=i*2.39996323, range=offset+(i>=8?48:0);
                const landed=safeAdminMove(p,site.x+Math.cos(angle)*range,site.y+Math.sin(angle)*range);
                if(!landed || hyp(landed.x-site.x,landed.y-site.y)<offset-25)continue;
                return ok('Object: '+(site.name||input)+'. Inspection position: '+landed.x+', '+landed.y+'.',landed);
            }
            return error('No safe position found to inspect this object.');
        }
        const commandAliases=Object.freeze({ayuda:'help',lista:'list',listar:'list',estado:'status',iniciar:'start',
            reiniciar:'restart',pausa:'pause',reanudar:'resume',poder:'power',tiempo:'time',avanzar:'advance',
            retrasar:'rewind',ir:'goto',zona:'zone',jefe:'boss',objeto:'object',curar:'heal',estadisticas:'stats',estadistica:'stat',atributo:'stat'});
        function executeAdmin(line) {
            if(typeof line!=='string'||line.length>180)return error('Invalid command.');
            const trimmed=line.trim().replace(/^\//,''), pos=trimmed.search(/\s/);
            const raw=cleanAdmin(pos<0?trimmed:trimmed.slice(0,pos)),tail=pos<0?'':trimmed.slice(pos+1).trim();
            const keyword=cleanAdmin(tail), argv=tail?tail.split(/\s+/):[],cmd=Object.hasOwn(commandAliases,raw)?commandAliases[raw]:raw;
            if(!cmd||cmd==='help'||cmd==='list')return discover(keyword||'commands');
            if(['biomas','biomes'].includes(cmd))return discover('zones');
            if(cmd==='stats')return listStats();
            if(cmd==='stat')return editStat(tail);
            if(cmd==='status'){
                const p=players?.[0],data={pantalla:st,galaxia:galaxy,pausado:paused,tiempo:Math.floor(mainTime||0),oleada:wave||0,
                    lugar:p?[Math.round(p.x),Math.round(p.y)]:null,vida:p?Math.round(p.hp):null,poder:getPower(p),jefe:bName()};
                return ok('Status: '+st+' · '+galaxyName(galaxy)+' · '+elapsedLabel(data.tiempo)+' · wave '+data.oleada+
                    (p?' · '+data.lugar.join(', ')+' · '+data.vida+' HP · power ×'+data.poder:'')+
                    (data.jefe?' · '+data.jefe:'')+(paused?' · paused':''),data);
            }
            if(cmd==='start'||cmd==='restart'){
                const target=getGalaxy(keyword);
                if(tail&&!target)return error('Usage: '+cmd+' [milky way|andromeda|kairon|asterion|thalass|velar|nox].');
                adminFresh(target||adminGalaxy||galaxy);
                return ok('Sandbox flight '+(cmd==='start'?'started':'restarted')+' in '+galaxyName(galaxy)+'. No progress is saved.');
            }
            if(cmd==='boss')return tail?adminBoss(keyword):discover('bosses');
            if(cmd==='zone')return tail?changeZone(keyword):discover('zones');
            if(cmd==='object')return tail?adminObject(keyword):discover('objects');
            if(cmd==='power'&&!tail){
                const power=getPower(players?.[0]);
                return ok('Power: ×'+power+'. Examples: power 5, power +2, power -1.',{poder:power});
            }
            if(cmd==='time'&&!tail){
                const t=Math.floor(mainTime||0);
                return ok('Time: '+elapsedLabel(t)+'. Examples: time 40:00, time 2400.',{time:t});
            }
            if(['advance','rewind','goto','xp'].includes(cmd)&&!tail){
                const example={advance:'advance 60',rewind:'rewind 60',goto:'goto 120 -250',xp:'xp 500'};
                return ok('Example: '+example[cmd]+'.');
            }
            if(!['pause','resume','power','time','advance','rewind','goto','xp','heal'].includes(cmd))
                return error('Unknown command. Type list to see available commands.');
            if(!ready())return error('Start a flight and close any pending choices before using this command.');
            const p=players?.[0];
            if(cmd==='pause'||cmd==='resume'){
                paused=cmd==='pause';refreshAdmin();return ok(paused?'Simulation paused.':'Simulation resumed.');
            }
            if(cmd==='power'){
                const n=parseNum(tail),vol=tail[0]==='+'||tail[0]==='-'?getPower(p)+n:n;
                if(!Number.isFinite(vol)||vol<1||vol>10000)return error('Power multiplier must be between 1 and 10000.');
                return ok('Power: ×'+setPower(p,vol)+'.',{poder:vol});
            }
            if(['time','advance','rewind'].includes(cmd)){
                const n=parseTime(tail);
                if(!Number.isFinite(n))return error('Provide seconds or minutes:seconds. Example: time 20:00.');
                return adjustTime(cmd==='advance'?Math.floor(mainTime)+n:cmd==='rewind'?Math.floor(mainTime)-n:n);
            }
            if(cmd==='goto'){
                if(argv.length!==2)return error('Usage: goto x y. Coordinates range from -100000 to 100000.');
                const landed=safeAdminMove(p,parseNum(argv[0]),parseNum(argv[1]));
                return landed?ok('Position: '+landed.x+', '+landed.y+'.',landed):error('No safe destination at those coordinates.');
            }
            if(cmd==='xp'){
                const n=parseNum(tail);
                if(!Number.isInteger(n)||n<1||n>50000)return error('XP must be a whole number between 1 and 50000.');
                const amount=grantXp(p,n);choicesAfter();refreshAdmin();return ok('XP granted: '+amount+'.',{xp:amount});
            }
            const n=tail?parseNum(tail):p.max;
            if(!Number.isFinite(n)||n<0||n>50000)return error('Healing must be between 0 and 50000 HP.');
            const old=p.hp;p.hp=Math.min(p.max,p.hp+n);refreshAdmin();
            return ok('Health restored: '+Math.round(p.hp-old)+' HP.',{hp:p.hp,max:p.max});
        }
        Object.defineProperty(window,'NeonAdminRun',{value:Object.freeze({execute:line=>{
            try{return executeAdmin(line);}catch(e){console.error('[NeonAdmin local]',e);return error('The command could not be applied in the current state.');}
        }}),configurable:false,writable:false});
    }
})();
