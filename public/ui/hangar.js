/* Hangar: catálogo, progreso local y puente optativo a cuenta en nube. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const FORMAT = new Intl.NumberFormat('es-ES');
  const Missions = window.NeonMissions;
  const DEADLINE_FORMAT = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
  const num = n => FORMAT.format(n);
  const timer = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const cap = (n, limit = 1e9) => Math.min(limit, Math.max(0, Math.floor(Number(n) || 0)));
  const MODES = new Set(['solo', 'local', 'host', 'guest', 'lan', 'cloud', 'online']);
  const SKINS = {
    default: { name: 'Explorador', text: 'Fuselaje original del escuadrón.', price: 0 },
    ember: { name: 'Brasa', text: 'Cobre y rojo de una estrella moribunda.', price: 120 },
    ion: { name: 'Ion', text: 'Azul eléctrico para destacar entre las estrellas.', price: 220 },
    void: { name: 'Vacío', text: 'Entrega del contrato Singularidad.', price: null }
  };
  const STATS = {
    hp: { name: 'Casco', text: '+8 de vida máxima por nivel.' },
    dmg: { name: 'Bláster', text: '+7 % de daño inicial de proyectil por nivel.' },
    speed: { name: 'Propulsores', text: '+3,5 % de velocidad de movimiento por nivel.' },
    regen: { name: 'Reparación', text: '+0,3 de vida por segundo por nivel.' },
    armor: { name: 'Blindaje', text: 'Reduce un 4 % del daño recibido por nivel.' },
    ability: { name: 'Circuitos de habilidad', text: 'Reduce un 5 % del tiempo de recarga por nivel.' }
  };
  const EXTENDED_STATS = ['regen', 'armor', 'ability'];
  const MISSIONS = {
    first_run: { name: 'PRIMER CONTACTO', text: 'Termina tu primera run.', metric: 'runs', goal: 1, neons: 45 },
    hunter: { name: 'CAZARRECOMPENSAS', text: 'Elimina 100 enemigos entre todas tus runs.', metric: 'kills', goal: 100, neons: 100 },
    singularity: { name: 'SINGULARIDAD', text: 'Derrota a un jefe en un agujero negro.', metric: 'rifts', goal: 1, neons: 130, skin: 'void' },
    veteran: { name: 'VETERANO DEL VACÍO', text: 'Acumula 5 minutos de supervivencia.', metric: 'time', goal: 300, neons: 150 }
  };
  const DEFAULT_SETTINGS = { sound: true, graphics: 'high', shake: true, controls: 'both' };
  const LOCAL_KEY = 'neon-survivor.hangar.local.v1', SETTINGS_KEY = 'neon-survivor.settings.v1';
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false } }
  function cleanProfile(o = {}) {
    const x = o && typeof o === 'object' ? o : {}, skins = Array.isArray(x.skins) ? [...new Set(['default', ...x.skins.filter(s => Object.hasOwn(SKINS, s))])] : ['default'];
    return { neons: cap(x.neons), skins, skin: skins.includes(x.skin) ? x.skin : 'default', ...Object.fromEntries(Object.keys(STATS).map(id => [id, cap(x[id], 5)])), hasExtendedStats: EXTENDED_STATS.every(id => typeof x[id] === 'number'), runs: cap(x.runs), kills: cap(x.kills), rifts: cap(x.rifts), time: cap(x.time), suitParts: window.NeonSuits.cleanParts(x.suitParts), suit: window.NeonSuits.normalize(x.suit, skins.includes(x.skin) ? x.skin : 'default'), hasSuit: Array.isArray(x.suitParts), claimed: Array.isArray(x.claimed) ? [...new Set(x.claimed.filter(m => Object.hasOwn(MISSIONS, m)))] : [], missionLedger: Missions.cleanLedger(x.missionLedger), recurring: Array.isArray(x.recurring) ? x.recurring.slice(0, 4) : null }
  }
  function cleanResult(x = {}) { return { time: cap(x.time, 86400), score: cap(x.score, 1e8), kills: cap(x.kills, 100000), rifts: cap(x.rifts, 100), mode: MODES.has(x.mode) ? x.mode : 'solo' } }
  function cleanRow(o) { return { ...cleanResult(o), name: (typeof o.name === 'string' ? o.name : 'Piloto').slice(0, 24) } }
  function list(o) { return (Array.isArray(o) ? o : []).filter(x => x && typeof x === 'object').slice(0, 10).map(cleanRow) }
  const stored = read(LOCAL_KEY);
  let local = cleanProfile(stored?.profile), localRows = (Array.isArray(stored?.rows) ? stored.rows : []).filter(x => x && typeof x === 'object').slice(0, 20).map(cleanRow), account = null, cloudRows = null, panel = '', revision = 0, busy = false;
  const existing = read(SETTINGS_KEY);
  let options = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map(k => [k, (['sound', 'shake'].includes(k) ? typeof existing?.[k] === 'boolean' : k === 'graphics' ? ['low', 'high'].includes(existing?.[k]) : ['wasd', 'arrows', 'both'].includes(existing?.[k])) ? existing[k] : DEFAULT_SETTINGS[k]]));
  let saveOK = true;
  const cloud = () => window.NeonCloud;
  function cloudStatus() { return cloud()?.status?.() || { configured: false, signedIn: false, name: '' } }
  function localSave() { saveOK = save(LOCAL_KEY, { profile: local, rows: localRows }) }
  const isCloud = () => cloudStatus().signedIn;
  const profile = () => isCloud() ? account || cleanProfile() : local;
  const recurring = p => isCloud() ? Missions.remote(p.recurring) : Missions.view(p.missionLedger);
  function localRank() {
    const time = [...localRows].sort((a, b) => b.time - a.time || b.score - a.score).slice(0, 10), score = [...localRows].sort((a, b) => b.score - a.score || b.time - a.time).slice(0, 10);
    return { time, score }
  }
  const currentRank = () => cloudRows || localRank();
  function elem(tag, cls, content) { const e = document.createElement(tag); if (cls) e.className = cls; if (content !== undefined) e.textContent = content; return e }
  function put(box, ...nodes) { box.append(...nodes); return box }
  function button(label, fn, cls = 'tile-btn', disabled = false) {
    const b = elem('button', cls, label); b.type = 'button'; b.disabled = disabled; b.addEventListener('click', fn); return b
  }
  function currencyIcon() {
    const ns = 'http://www.w3.org/2000/svg', icon = document.createElementNS(ns, 'svg'), mark = document.createElementNS(ns,'use');
    icon.setAttribute('class','neon-currency'); icon.setAttribute('viewBox','0 0 24 16');
    icon.setAttribute('aria-hidden','true'); icon.setAttribute('focusable','false');
    mark.setAttribute('href','#neonCurrency'); icon.append(mark);
    return icon;
  }
  function pricedButton(cost, fallback, act, disabled) {
    if (cost === null) return button(fallback, act, 'tile-btn', disabled);
    const b = button(num(cost), act, 'tile-btn neon-price', disabled);
    return put(b, currencyIcon(), elem('span','menu-sr',' neones'));
  }
  function message(txt = '') {
    const e = $('hangarMessage'); e.textContent = txt; e.hidden = !txt
  }
  let displayedSkin = '';
  function drawHeader() {
    const me = cloudStatus(), p = profile();
    const credit = num(p.neons); if ($('wallet').textContent !== credit) $('wallet').textContent = credit;
    const complete = Object.entries(MISSIONS).filter(([id, m]) => p[m.metric] >= m.goal && !p.claimed.includes(id)).length + recurring(p).filter(m => !m.claimed && m.progress >= m.goal).length;
    $('missionBadge').textContent = complete ? '! ' + complete : '';
    $('pilotBtn').textContent = me.signedIn ? (me.name || 'CUENTA') : 'PILOTO INVITADO';
    const look = JSON.stringify(p.suit);
    if (displayedSkin !== look) {
      displayedSkin = look;
      window.dispatchEvent(new CustomEvent('neon:loadout', { detail: { skin: p.skin, suit: p.suit } }));
    }
  }
  async function refresh(redraw = true) {
    const token = ++revision, api = cloud(), me = cloudStatus();
    if (!me.signedIn) account = null;
    if (!me.configured) cloudRows = null;
    drawHeader();
    if (!api || !me.configured) return;
    const [p, r] = await Promise.allSettled([me.signedIn ? api.profile() : null, api.ranking()]);
    if (token !== revision) return;
    if (p.status === 'fulfilled' && p.value) account = cleanProfile(p.value); else if (!me.signedIn) account = null;
    if (r.status === 'fulfilled' && r.value) cloudRows = { time: list(r.value.time), score: list(r.value.score) }; else cloudRows = null;
    drawHeader();
    if (redraw && panel && panel !== 'account') render()
  }
  function doAction(fn) {
    return async () => {
      if (busy) return; busy = true; message('');
      try { const msg = await fn(); drawHeader(); if (panel) render(); message(msg || '') }
      catch (e) { if (panel) { render(); message(e?.message || 'No se pudo completar la operación.') } }
      finally { busy = false }
    }
  }
  function mutate(type, item) {
    return doAction(async () => {
      if (isCloud()) {
        if (type === 'buy' && EXTENDED_STATS.includes(item) && !account?.hasExtendedStats) throw Error('La mejora todavía no está disponible en este servidor.');
        const api = cloud(); await api[type](item);
        account = cleanProfile(await api.profile());
      } else {
        if (type === 'buy') {
          if (Object.hasOwn(SKINS, item)) {
            const skin = SKINS[item]; if (skin.price === null || local.skins.includes(item)) throw Error('Aspecto no disponible para comprar.');
            if (local.neons < skin.price) throw Error('No tienes suficientes neones.');
            local.neons -= skin.price; local.skins.push(item);
          } else if (Object.hasOwn(STATS, item)) {
            const price = (local[item] + 1) * 60; if (local[item] >= 5) throw Error('Mejora al máximo.');
            if (local.neons < price) throw Error('No tienes suficientes neones.');
            local.neons -= price; local[item]++;
          } else throw Error('Artículo desconocido.');
        } else if (type === 'equip') {
          if (!local.skins.includes(item)) throw Error('Primero desbloquea este aspecto.');
          local.skin = item; local.suit = window.NeonSuits.fullSet(item);
        } else if (type === 'claim') {
          if (item.startsWith('daily:') || item.startsWith('weekly:')) {
            const latest = read(LOCAL_KEY)?.profile;
            if (latest) local = cleanProfile(latest);
            const gained = Missions.claim(local.missionLedger, item);
            if (!gained) throw Error('Este contrato ya se cobró, caducó o no se ha completado.');
            local.neons += gained; localSave();
            return 'Recompensa recibida: +' + num(gained) + ' neones.';
          }
          const m = MISSIONS[item]; if (!m || local.claimed.includes(item) || local[m.metric] < m.goal) throw Error('Recompensa no disponible.');
          local.neons += m.neons; local.claimed.push(item); if (m.skin && !local.skins.includes(m.skin)) local.skins.push(m.skin);
        }
        localSave()
      }
      if (type === 'buy' || type === 'equip') suitPreview = null;
      return { buy: 'Compra completada.', equip: 'Aspecto equipado.', claim: 'Recompensa recibida.' }[type]
    })
  }
  function skinItem(id, skin, action) {
    const chip = elem('i', 'actor-chip');
    chip.dataset.skin = id; chip.setAttribute('aria-hidden', 'true');
    return put(elem('article', 'shop-item'),
      put(elem('div'), put(elem('b'), chip, document.createTextNode(skin.name)), elem('p', '', skin.text)), action);
  }
  function balance(p) { return put(elem('p', 'module-caption', 'Saldo disponible: ' + num(p.neons) + ' neones '), currencyIcon()) }
  function renderShop() {
    const p = profile();
    const skins = Object.entries(SKINS).map(([id, skin]) => {
      const owned = p.skins.includes(id);
      const action = owned ? button('Taquilla', () => open('locker'))
        : pricedButton(skin.price, 'Misión', mutate('buy', id), skin.price === null || p.neons < skin.price);
      return skinItem(id, skin, action);
    });
    return [balance(p), ...skins];
  }
  let suitSlot = 'set', suitPreview = null;
  const Cosmetics = window.NeonSuits;
  function paintAvatar(c, suit, size) {
    const ctx = c?.getContext?.('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    window.NeonSpriteArt?.drawPilot(ctx, c.width / 2, c.height / 2, suit, 0, { size });
  }
  function sameSuit(a, b) { return Object.keys(Cosmetics.slots).every(k => a[k] === b[k]); }
  function previewSuit(p, next) {
    suitPreview = sameSuit(p.suit, next) ? null : next;
    render();
  }
  function suitMutation(action, slot, id) {
    return doAction(async () => {
      const current = profile(), price = Cosmetics.price(slot, id), owns = Cosmetics.owns(current, slot, id);
      if (action === 'equip' ? !owns : owns || price === null || price <= 0) throw Error('Esta pieza no está disponible.');
      if (action === 'buy' && current.neons < price) throw Error('No tienes suficientes neones.');
      if (isCloud()) {
        if (!account?.hasSuit) throw Error('La personalización requiere la nueva versión del servidor.');
        const api = cloud();
        await api[action === 'buy' ? 'buySuit' : 'equipSuit'](slot, id);
        account = cleanProfile(await api.profile());
      } else {
        if (action === 'buy') { local.neons -= price; local.suitParts.push(Cosmetics.token(slot, id)); }
        else local.suit = { ...local.suit, [slot]: id };
        localSave();
      }
      suitPreview = null;
      return action === 'buy' ? 'Pieza desbloqueada.' : 'Pieza equipada.'
    });
  }
  function suitLegend(p) {
    return Object.entries(Cosmetics.slots).map(([slot, label]) => {
      const catalog = slot === 'pattern' ? Cosmetics.patterns : Cosmetics.colours;
      return label + ': ' + catalog[p.suit[slot]].name;
    }).join(' · ');
  }
  function lockerPreview(p) {
    const suit = suitPreview || p.suit, c = elem('canvas','suit-canvas');
    c.width = c.height = 96;
    c.setAttribute('role','img'); c.setAttribute('aria-label',suitPreview ? 'Piloto con el traje de prueba' : 'Piloto con el traje equipado');
    const caption = put(elem('figcaption'),
      elem('b', suitPreview ? 'suit-try' : '', suitPreview ? 'VISTA PREVIA · SIN EQUIPAR' : 'TRAJE EQUIPADO'),
      elem('small','',suitLegend({ suit })));
    if (suitPreview) caption.append(button('Volver al equipado', () => { suitPreview = null; render(); }));
    paintAvatar(c, suit, 90);
    return put(elem('figure','locker-preview'),c,caption);
  }
  function pilotSummary(p) {
    const c = elem('canvas', 'suit-canvas'); c.width = c.height = 96;
    c.setAttribute('role','img'); c.setAttribute('aria-label','Piloto con el traje equipado');
    const spec = Cosmetics.startingStats(p);
    const metric = (label,value) => put(elem('div'),elem('dt','',label),elem('dd','',value));
    const decimal = value => new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(value);
    const list = put(elem('dl','pilot-stats'),
      metric('Daño',decimal(Cosmetics.shotBase * spec.dmg) + ' HP/proyectil'),
      metric('Vida máxima',num(spec.max) + ' HP'),
      metric('Velocidad',decimal(spec.speed) + ' u/s'),
      metric('Regeneración',decimal(spec.regen) + ' HP/s'),
      metric('Armadura',decimal(spec.armor * 100) + ' %'),
      metric('Recarga',decimal(spec.cooldownMod * 100) + ' % del tiempo base'));
    paintAvatar(c, p.suit, 90);
    return put(elem('section','pilot-summary'),elem('h3','','PILOTO EQUIPADO'),c,elem('h4','','ESTADÍSTICAS DE INICIO'),list)
  }
  function lockerEditor(p) {
    const card = put(elem('section','suit-editor'), elem('h3','','PERSONALIZAR TRAJE'));
    const tabs = elem('div', 'suit-tabs');
    for (const [id,label] of [['set','Conjuntos'],...Object.entries(Cosmetics.slots)]) {
      const tab = button(label, () => { suitSlot = id; suitPreview = null; render(true); });
      tab.setAttribute('aria-pressed', String(suitSlot === id));tabs.append(tab)
    }
    const items = elem('div','suit-options');
    items.tabIndex = 0; items.setAttribute('role','region'); items.setAttribute('aria-label','Opciones de traje');
    card.append(tabs,items);
    if (suitSlot === 'set') {
      items.append(elem('p','module-caption','Los conjuntos incluyen todos sus colores y el patrón asociado. También puedes combinar piezas.'));
      for (const [id, skin] of Object.entries(SKINS)) {
        const own = p.skins.includes(id), next = Cosmetics.fullSet(id), equipped = sameSuit(p.suit,next);
        const equip = own ? button(equipped ? 'Equipado' : 'Equipar', mutate('equip',id),'tile-btn',equipped)
          : pricedButton(skin.price, 'Misión', mutate('buy',id),skin.price === null || p.neons < skin.price);
        items.append(skinItem(id,skin,put(elem('div','suit-actions'),button('Probar', () => previewSuit(p,next),'tile-btn',equipped),equip)));
      }
    } else {
      const slot = suitSlot, catalog = slot === 'pattern' ? Cosmetics.patterns : Cosmetics.colours;
      if (isCloud() && !account?.hasSuit) items.append(elem('p','module-caption','El servidor todavía no admite guardar piezas por separado.'));
      for (const [id, item] of Object.entries(catalog)) {
        const own = Cosmetics.owns(p,slot,id), cost = Cosmetics.price(slot,id), equipped = p.suit[slot] === id;
        const next = { ...p.suit, [slot]: id };
        const chip = elem('span','suit-chip');chip.dataset.colour=id;chip.setAttribute('aria-hidden','true');
        const title = put(elem('b'),chip,document.createTextNode(item.name));
        const disabled = isCloud() && !account?.hasSuit;
        const action = own ? button(equipped ? 'Equipado' : 'Equipar', suitMutation('equip',slot,id),'tile-btn',equipped || disabled)
          : pricedButton(cost, 'Misión', suitMutation('buy',slot,id), cost === null || p.neons < cost || disabled);
        items.append(put(elem('article','shop-item'),title,put(elem('div','suit-actions'),button('Probar', () => previewSuit(p,next),'tile-btn',equipped),action)));
      }
    }
    return card
  }
  function renderLocker() {
    const p = profile();
    return [balance(p), put(elem('div','locker-layout'), lockerPreview(p), lockerEditor(p))];
  }
  function renderUpgrades() {
    const p = profile();
    const stats = put(elem('section'), elem('h3', '', 'MEJORAS PERMANENTES'),
      elem('p', 'module-caption', 'Se aplican desde el inicio de cada partida.'));
    if (isCloud() && !account?.hasExtendedStats) {
      stats.append(elem('p', 'module-caption', account
        ? 'Reparación, blindaje y circuitos requieren la nueva versión del servidor.'
        : 'Cargando las mejoras de tu cuenta.'));
    }
    for (const [id, stat] of Object.entries(STATS)) {
      const lvl = p[id], price = (lvl + 1) * 60, meter = elem('span', 'pilot-meter');
      meter.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 5; i++) meter.append(elem('i', i < lvl ? 'filled' : ''));
      const unavailable = isCloud() && (!account || EXTENDED_STATS.includes(id) && !account.hasExtendedStats);
      put(stats, put(elem('article', 'shop-item'),
        put(elem('div'), elem('b', '', stat.name + ' · ' + lvl + '/5'), elem('p', '', stat.text), meter),
        pricedButton(lvl === 5 ? null : price, 'Máximo', mutate('buy', id), unavailable || lvl === 5 || p.neons < price)));
    }
    const notices = [balance(p)];
    if (!isCloud() && !saveOK) notices.push(elem('p', 'module-caption', 'El navegador no permite guardar las mejoras al cerrar.'));
    stats.className = 'upgrade-purchases';
    stats.tabIndex = 0;
    stats.setAttribute('aria-label', 'Mejoras permanentes');
    return [...notices, put(elem('div','upgrades-layout'), pilotSummary(p), stats)];
  }
  const MISSION_TITLES = { kills: 'LIMPIEZA ORBITAL', rifts: 'SALTO A LA SINGULARIDAD', time: 'RESISTENCIA ESTELAR', runs: 'PATRULLA DEL VACÍO' };
  function renderMissions() {
    const p = profile();
    function missionCard(id, name, details, goal, earned, reward, taken) {
      const meter = elem('progress'); meter.max = goal; meter.value = Math.min(goal, earned); meter.setAttribute('aria-label', name);
      return put(elem('article', 'mission'), put(elem('div'), elem('b', '', name), elem('p', '', details),
        elem('em', '', reward)), button(taken ? 'Reclamada' : earned >= goal ? 'Reclamar' : earned + '/' + goal,
        mutate('claim', id), 'tile-btn', taken || earned < goal), meter);
    }
    const cards = recurring(p);
    const periods = [['daily', 'DIARIAS'], ['weekly', 'SEMANALES']].map(([key, title]) => {
      const group = put(elem('section', 'rank-pane'), elem('h3', '', title));
      const rows = cards.filter(m => m.period === key);
      if (!rows.length) return put(group, elem('p', '', 'Sin contratos sincronizados para este período.'));
      put(group, elem('p', 'module-caption', 'Se renuevan: ' + DEADLINE_FORMAT.format(new Date(rows[0].ends))));
      for (const m of rows) {
        const description = { kills: 'Elimina ' + m.goal + ' enemigos', rifts: m.goal === 1 ? 'Vence a un jefe en un agujero negro' : 'Vence a ' + m.goal + ' jefes en agujeros negros',
          time: 'Sobrevive ' + timer(m.goal) + ' en total', runs: 'Termina ' + m.goal + ' runs' }[m.metric];
        const shown = m.metric === 'time' ? timer(m.progress) + ' / ' + timer(m.goal) : m.progress + ' / ' + m.goal;
        put(group, missionCard(m.id, MISSION_TITLES[m.metric], description + ' · ' + shown,
          m.goal, m.progress, num(m.reward) + ' neones', m.claimed));
      }
      return group;
    });
    const lasting = put(elem('section', 'rank-pane'), elem('h3', '', 'PERMANENTES'));
    for (const [id, m] of Object.entries(MISSIONS)) {
      put(lasting, missionCard(id, m.name, m.text, m.goal, p[m.metric], num(m.neons) + ' neones' + (m.skin ? ' + aspecto Vacío' : ''), p.claimed.includes(id)));
    }
    return [elem('p', 'module-caption', 'El progreso se suma al terminar cada run. Reclama los contratos antes de que se renueven.'),
      put(elem('div', 'pane-columns'), ...periods), lasting];
  }
  function renderRanking() {
    const r = currentRank();
    const blocks = [['MAYOR TIEMPO', 'time'], ['MAYOR PUNTUACIÓN', 'score']].map(([title, k]) => {
      const e = put(elem('section', 'rank-pane'), elem('h3', '', title));
      if (!r[k].length) return put(e, elem('p', '', 'Todavía no hay resultados.'));
      return put(e, put(elem('ol', 'rank-list'), ...r[k].map((row, i) => put(elem('li'), elem('span', '', String(i + 1).padStart(2, '0')), elem('span', '', row.name), elem('b', '', k === 'time' ? timer(row.time) : num(row.score) + ' pts')))));
    });
    return [elem('p', 'module-caption', cloudRows ? 'Clasificación online · 10 mejores marcas por categoría.' : 'Clasificación de invitado · marcas de este navegador.'), put(elem('div', 'pane-columns'), ...blocks)]
  }
  function setSetting(key, value) {
    let valid = false;
    if (key === 'sound' || key === 'shake') valid = typeof value === 'boolean';
    if (key === 'graphics') valid = ['low', 'high'].includes(value);
    if (key === 'controls') valid = ['wasd', 'arrows', 'both'].includes(value);
    if (!valid) return;
    options = { ...options, [key]: value }; const saved = save(SETTINGS_KEY, options);
    window.dispatchEvent(new CustomEvent('neon:settings', { detail: { ...options } }));
    if (!saved && panel === 'settings') message('Los ajustes no se guardarán al cerrar el navegador.');
  }
  function setting(key, title, choices) {
    const id = 'adjust-' + key, input = elem(choices ? 'select' : 'input'); input.id = id;
    if (choices) { for (const [v, t] of choices) { const o = elem('option', '', t); o.value = v; input.add(o) } input.value = options[key] } else { input.type = 'checkbox'; input.checked = options[key] }
    const label = elem('label', '', title); label.htmlFor = id;
    input.onchange = () => setSetting(key, choices ? input.value : input.checked);
    return put(elem('div', 'settings-line'), label, input)
  }
  function renderSettings() {
    const controls = put(elem('section', 'settings-group'), elem('h3', '', 'CONTROLES'), setting('controls', 'Movimiento en solitario / red', [['both', 'WASD y flechas'], ['wasd', 'Solo WASD'], ['arrows', 'Solo flechas']]), elem('p', '', 'P1 y online: habilidades 1–4 (Espacio y X también activan 1 y 2). En el mismo teclado: P1 WASD; P2 flechas y habilidades 7/8/9/0 o 1–4 del teclado numérico (Mayús derecha e Intro también activan 1 y 2). Esc: pausa.'));
    const av = put(elem('section', 'settings-group'), elem('h3', '', 'AUDIO Y VÍDEO'), setting('sound', 'Sonido'), setting('graphics', 'Gráficos', [['high', 'Alto'], ['low', 'Bajo']]), setting('shake', 'Vibración de cámara'), put(elem('div', 'settings-line'), elem('span', '', 'Modo pantalla completa'), button('Alternar', toggleFullscreen)));
    return [controls, av]
  }
  function field(name, type, label, min = 0) {
    const el = elem('input'); el.name = name; el.type = type; el.id = 'pilot-' + name; el.required = true; if (min) el.minLength = min;
    el.autocomplete = type === 'password' ? 'current-password' : type === 'email' ? 'email' : 'nickname';
    if (name === 'name') el.maxLength = 24;
    const l = elem('label', '', label); l.htmlFor = el.id; return [l, el]
  }
  function renderAccount() {
    const me = cloudStatus();
    if (me.signedIn) return [put(elem('div', 'account-card'), elem('b', '', 'Conectado como ' + (me.name || 'piloto')), elem('p', '', 'Tu equipo y tus neones se guardan en la cuenta. Las partidas de invitado siguen separadas.'), button('CERRAR SESIÓN', doAction(async () => { await cloud().signOut(); await refresh(false); return 'Sesión cerrada.' })))];
    if (!me.configured) return [put(elem('div', 'account-card'), elem('p', '', 'Las cuentas online no están configuradas en este servidor. Puedes jugar en solitario o en red local sin cuenta.'))];
    const [lu, username] = field('username', 'text', 'NOMBRE DE USUARIO', 3), [lp, pass] = field('password', 'password', 'CONTRASEÑA', 8);
    username.autocomplete = 'username'; username.maxLength = 24; username.pattern = '[A-Za-z0-9][A-Za-z0-9_]{2,23}'; username.spellcheck = false; username.autocapitalize = 'none';
    const f = put(elem('form'), lu, username, lp, pass);
    const sign = elem('button', 'primary-btn', 'INICIAR SESIÓN'); sign.type = 'submit'; f.append(sign);
    const auth = (create) => doAction(async () => {
      if (!f.reportValidity()) return '';
      if (create) await cloud().signUp(username.value, pass.value);
      else await cloud().signIn(username.value, pass.value);
      await refresh(false); return create ? 'Cuenta creada.' : 'Sesión iniciada.';
    });
    f.onsubmit = e => { e.preventDefault(); void auth(false)() };
    f.append(button('CREAR CUENTA', () => void auth(true)()));
    const recovery = elem('details');
    const [lr, recoveryName] = field('recovery-user', 'text', 'NOMBRE DE USUARIO', 3), [lm, reply] = field('recovery-reply', 'email', 'CORREO PARA RECIBIR RESPUESTA');
    recoveryName.autocomplete = 'username'; recoveryName.maxLength = 24; recoveryName.pattern = username.pattern; reply.maxLength = 254;
    const recoveryBody = elem('form');
    put(recovery, elem('summary', '', 'Olvidé mi contraseña'));
    if (me.supportFormId) {
      const submit = elem('button', 'tile-btn', 'ENVIAR SOLICITUD'); submit.type = 'submit';
      put(recoveryBody, lr, recoveryName, lm, reply, submit);
      recoveryBody.onsubmit = event => {
        event.preventDefault(); void doAction(async () => {
          await cloud().requestSupport(recoveryName.value, reply.value); return 'Solicitud enviada. Soporte revisará tu caso.';
        })()
      };
      put(recovery, elem('p', '', 'No envíes contraseñas. Formspree entrega tu usuario y correo al equipo de soporte para poder responderte.'), recoveryBody);
    } else put(recovery, elem('p', '', 'El formulario de soporte todavía no está disponible.'));
    return [put(elem('div', 'account-card'), f, elem('p', '', 'Tu usuario es el nombre que se muestra en el ranking.'), recovery)]

  }
  const PANELS = { locker: ['TAQUILLA', renderLocker], upgrades: ['MEJORAS', renderUpgrades], shop: ['TIENDA DE NEONES', renderShop], missions: ['MISIONES', renderMissions], ranking: ['RANKINGS', renderRanking], settings: ['AJUSTES', renderSettings], account: ['CUENTA DE PILOTO', renderAccount] };
  function render(resetScroll = false) {
    const p = PANELS[panel]; if (!p) return;
    const body = $('hangarBody');
    const scrollRegion = panel === 'locker' ? '.suit-options' : panel === 'upgrades' ? '.upgrade-purchases' : null;
    const top = !resetScroll && scrollRegion ? body.querySelector(scrollRegion)?.scrollTop : 0;
    $('hangarPanel').setAttribute('data-module',panel);
    $('hangarPanel').setAttribute('aria-label', p[0]); body.replaceChildren(...p[1]());
    if (top) { const region = body.querySelector(scrollRegion); if (region) region.scrollTop = top; }
  }
  const moduleTriggers = [...document.querySelectorAll('#menu [data-panel]')];
  let invokedBy = null;
  function open(which, trigger) {
    if (!Object.hasOwn(PANELS, which)) return;
    if (panel === which && trigger) { closeModule(); return; }
    if (panel !== which) suitPreview = null;
    invokedBy = trigger || moduleTriggers.find(b => b.dataset.panel === which) || invokedBy;
    panel = which;
    message('');
    const pane = $('hangarPanel');
    pane.hidden = false;
    for (const b of moduleTriggers) b.setAttribute('aria-expanded', String(b.dataset.panel === which));
    render(true);
    $('hangarBody').scrollTop = 0;
    pane.focus();
    if (which === 'ranking' || (which === 'missions' && isCloud())) void refresh();
  }
  function closeModule() {
    if (!panel) return;
    panel = ''; suitPreview = null; message('');
    const pane = $('hangarPanel');
    pane.hidden = true;
    pane.removeAttribute('data-module');
    for (const b of moduleTriggers) b.setAttribute('aria-expanded', 'false');
    invokedBy?.focus(); invokedBy = null;
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else throw Error('Pantalla completa no disponible aquí.');
    } catch { if (panel) message('Pantalla completa no disponible aquí. El área de juego se adapta igualmente a la ventana.') }
  }
  function updateFullButton() {
    const label = document.fullscreenElement ? 'Salir de pantalla completa' : 'Activar pantalla completa';
    for (const id of ['gameFullscreenBtn']) $(id).setAttribute('aria-label', label);
  }
  function connectStatus() {
    drawHeader();
    const sel = $('networkTransport'), cloudOpt = sel.querySelector('[value="cloud"]');
    cloudOpt.disabled = !cloudStatus().configured;
    if (cloudOpt.disabled && sel.value === 'cloud') sel.value = 'lan';
  }
  for (const b of moduleTriggers) b.onclick = () => open(b.dataset.panel, b);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !panel || $('menu').classList.contains('hidden') || $('netLobby').open) return;
    event.preventDefault(); closeModule();
  });
  for (const k of ['gameFullscreenBtn']) $(k).onclick = toggleFullscreen;
  document.addEventListener('fullscreenchange', updateFullButton);
  window.addEventListener('focus', () => { if (!busy) { drawHeader(); if (panel === 'missions') { render(); if (isCloud()) void refresh(); } } });
  window.addEventListener('neon:account', () => { connectStatus(); if (panel === 'account' && !busy) render(); void refresh() });
  async function recordRun(result) {
    const x = cleanResult(result), reward = Math.min(250, Math.floor(x.time / 8) + Math.floor(x.kills / 4) + x.rifts * 30);
    const output = $('rewardSummary');
    if (!x.time && !x.score && !x.kills && !x.rifts) { output.textContent = 'RUN SIN RECOMPENSA'; return }
    if (isCloud()) {
      output.textContent = 'GUARDANDO RESULTADO ONLINE…';
      try { await cloud().run(x); output.textContent = 'RESULTADO ONLINE GUARDADO · +' + num(reward) + ' NEONES'; await refresh() }
      catch { output.textContent = 'NO SE PUDO GUARDAR EL RESULTADO ONLINE' }
      return
    }
    local.neons += reward; local.runs++; local.kills += x.kills; local.rifts += x.rifts; local.time += x.time;
    local.missionLedger = Missions.addRun(local.missionLedger, x);
    const candidates = [...localRows, { ...x, name: 'Invitado' }];
    const byTime = [...candidates].sort((a, b) => b.time - a.time || b.score - a.score).slice(0, 10);
    const byScore = [...candidates].sort((a, b) => b.score - a.score || b.time - a.time).slice(0, 10);
    localRows = [...new Set([...byTime, ...byScore])]; localSave(); drawHeader();
    output.textContent = '+' + num(reward) + ' NEONES'
  }
  window.NeonHangar = { loadout: () => { const p = profile(); return { skin: p.skin, suit: { ...p.suit }, ...Object.fromEntries(Object.keys(STATS).map(id => [id, p[id]])) } }, recordRun, settings: () => ({ ...options }), setSetting };
  const glyph = {
    N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    O: ['01110', '11011', '10001', '10001', '10001', '11011', '01110'],
    S: ['01111', '11000', '10000', '01110', '00001', '00011', '11110'],
    U: ['10001', '10001', '10001', '10001', '10001', '11011', '01110'],
    R: ['11110', '10011', '10001', '11110', '10100', '10010', '10001'],
    V: ['10001', '10001', '10001', '10001', '11011', '01010', '00100'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111']
  };
  function wordPath(word, x0, y0, scale) {
    let d = '';[...word].forEach((letter, j) => glyph[letter].forEach((row, y) => [...row].forEach((v, x) => { if (v === '1') d += 'M' + (x0 + (j * 6 + x) * scale) + ' ' + (y0 + y * scale) + 'h' + scale + 'v' + scale + 'h-' + scale + 'Z' }))); return d
  }
  function makeLogo() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 58 29'); svg.setAttribute('aria-hidden', 'true');
    for (const [word, x, y, s, c] of [['NEON', .9, .9, 2.4, '#405478'], ['SURVIVOR', .8, 19.5, 1.2, '#275e68'], ['NEON', 0, 0, 2.4, '#f1f8ff'], ['SURVIVOR', 0, 18.7, 1.2, '#76f7dc']]) {
      const p = document.createElementNS(svg.namespaceURI, 'path'); p.setAttribute('d', wordPath(word, x, y, s)); p.setAttribute('fill', c); svg.append(p)
    }
    $('gameLogo').replaceChildren(svg)
  }
  makeLogo(); connectStatus();
  if (cloud()?.ready) Promise.resolve(cloud().ready()).then(() => { connectStatus(); if (panel === 'account' && !busy) render(); return refresh() }).catch(() => { });
})();
