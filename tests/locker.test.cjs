'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { createContext, runInContext } = require('node:vm');
const { test } = require('node:test');
const source = name => readFileSync(join(__dirname, '../public', name), 'utf8');

class Element {
    constructor(tag = '') { this.tag = tag; this.children = []; this.dataset = {}; this.listeners = {}; this.textContent = ''; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    querySelector() { return this.option ||= new Element('option'); }
    setAttribute(key, value) { this[key] = value; }
    removeAttribute(key) { delete this[key]; }
    focus() { this.focused = true; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    showModal() { this.open = true; }
    get text() { return this.textContent + this.children.map(child => child.text).join(' '); }
    find(fn) { return fn(this) ? this : this.children.map(child => child.find(fn)).find(Boolean); }
    click() { if (!this.disabled) return (this.onclick || this.listeners.click)?.(); }
}
const key = 'neon-survivor.hangar.local.v1';
function hangar(profile, cloud, values = new Map([[key, JSON.stringify({ profile })]]), timers = {}) {
    const ids = new Map(), id = s => ids.get(s) || ids.set(s, new Element()).get(s);
    const triggers = Object.fromEntries(['locker', 'upgrades', 'shop', 'missions', 'ranking', 'settings'].map(name => {
        const b = new Element('button'); b.dataset.panel = name; return [name, b];
    }));
    const doc = { createElement: k => new Element(k), createTextNode: t => Object.assign(new Element(), { textContent: t }),
        getElementById: id, querySelectorAll: () => Object.values(triggers), addEventListener() {},
        createElementNS: (namespaceURI, tag) => Object.assign(new Element(tag), { namespaceURI }) };
    const portraits=[], portraitLooks=[]; id('pilotPortrait').getContext=()=>({clearRect(){}});
    const window = { NeonSpriteArt: {drawPilot: (_ctx,_x,_y,suit,_t,options)=>{portraits.push(suit);portraitLooks.push(options?.pilotLook)}}, NeonCloud: cloud, dispatchEvent() {}, addEventListener() {} };
    const context = createContext({ window, document: doc, CustomEvent: class {}, ...timers,
        localStorage: { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) } });
    for(const f of ['game/suits.js','game/pilots.js','game/ship-encounters.js','game/skills.js','game/ability-art.js','ui/missions.js','ui/hangar.js']) runInContext(source(f), context);
    return { api: window.NeonHangar, body: id('hangarBody'), pane: id('hangarPanel'), wallet: id('wallet'), status: id('hangarMessage'), name:id('pilotName'), portraits, portraitLooks, triggers, values };
}
const enterExplorerEditor = view => {
    const find = name => view.body.find(e=>e.tag==='button' && (e.textContent===name || e['aria-label']===name));
    find('Ver ficha de Explorador').click(); find('Personalizar').click();
};
const skillGroup = (view, name) => view.body.find(e => e['aria-label']===name && e.className?.includes('skill-loadout-grid'));
const skillButton = (group,id) => group.find(e=>e.tag==='button' && e.dataset.skillId===id);
const itemStarts = (view, name) => view.body.find(e => e.tag === 'article' && e.text.trimStart().startsWith(name)).find(e => e.tag === 'button');

test('hangar modules overlay the pixel canvas, with a persistent navigation header and no preview scores', () => {
    const html = source('index.html');
    assert.doesNotMatch(html.split('id="game"')[0], /id="preview(Time|Score)"|id="stationStatus"/);
    assert.doesNotMatch(html, /<dialog[^>]+hangar/);
    assert.match(html, /<header class="station-header">[\s\S]*id="playHomeBtn"[^>]+aria-current="page"[\s\S]*class="top-actions"[\s\S]*<\/header>/);
    assert.match(html, /class="station-console"[\s\S]*id="hangarPanel"/);
    assert.match(html, /id="settingsBtn"[^>]+data-panel="settings"/);
    assert.match(html, /id="coverCanvas"[\s\S]*class="station-nav[^"]*"[\s\S]*data-panel="shop"[\s\S]*data-panel="locker"/);
    assert.match(html, /Hecho por <a href="https:\/\/github\.com\/espinosa-dev">espinosadev <svg/);
});

test('Taquilla equips owned colors; Mejoras shows the same pilot and persists tiered upgrades', async () => {
    const view = hangar({ neons: 360, hp: 2, skins: ['default', 'ion'] });
    view.triggers.shop.click();
    assert.doesNotMatch(view.body.text, /MEJORAS PERMANENTES/);
    view.triggers.locker.click(); enterExplorerEditor(view);
    assert.match(view.body.text, /TRAJE EQUIPADO|PERSONALIZAR TRAJE/);
    assert.doesNotMatch(view.body.text, /MEJORAS PERMANENTES/);
    assert.ok(view.body.find(e => e.tag === 'canvas'));
    await view.body.find(e => e.tag==='article' && e.text.trimStart().startsWith('Ion')).find(e => e.tag==='button' && e.textContent==='Equipar').click();
    assert.equal(view.api.loadout().skin, 'ion');
    view.triggers.upgrades.click();
    assert.match(view.body.text, /MEJORAS PERMANENTES|ESTADÍSTICAS DE INICIO/);
    assert.match(view.body.text, /116 HP/);
    assert.match(view.body.text, /2,2 HP\/proyectil/);
    assert.ok(view.body.find(e => e.tag === 'canvas'));
    await itemStarts(view, 'Reparación').click();
    assert.equal(view.api.loadout().regen, 1);
    assert.equal(view.wallet.textContent, '300');
    assert.equal(view.status.hidden, true, 'una compra correcta no abre aviso');
    assert.doesNotMatch(view.body.text, /Saldo disponible/i);
    await itemStarts(view, 'Reparación').click();
    assert.equal(view.wallet.textContent, '180');
    await itemStarts(view, 'Blindaje').click();
    await itemStarts(view, 'Circuitos').click();
    const saved = hangar({}, null, view.values);
    assert.equal(saved.api.loadout().hp, 2);
    assert.equal(saved.api.loadout().regen, 2);
    assert.equal(saved.api.loadout().armor, 1);
    assert.equal(saved.api.loadout().ability, 1);
    assert.equal(saved.api.loadout().skin, 'ion');
    assert.equal(saved.wallet.textContent, '60');
    saved.triggers.upgrades.click();
    assert.equal(itemStarts(saved, 'Reparación').disabled, true, 'cost exceeds balance');
});

test('online purchases use the server receipt and preserve compatibility with an old schema', async () => {
    let calls = [], pilot = { neons: 100, hp: 1 };
    const cloud = { status: () => ({ configured: true, signedIn: true }), ready: async () => {},
        profile: async () => pilot, ranking: async () => ({ time: [], score: [] }),
        buy: async id => { calls.push(id); if (id === 'hp') throw Error('Compra rechazada'); return pilot = { ...pilot, neons: pilot.neons - 60, [id]: 1 }; } };
    const old = hangar({}, cloud);
    await new Promise(resolve => setImmediate(resolve));
    old.triggers.upgrades.click();
    assert.equal(itemStarts(old, 'Reparación').disabled, true);
    assert.match(old.body.text, /nueva versión del servidor/);
    pilot = { ...pilot, regen: 0, armor: 0, ability: 0 };
    const upgraded = hangar({}, cloud);
    await new Promise(resolve => setImmediate(resolve));
    upgraded.triggers.upgrades.click();
    await itemStarts(upgraded, 'Blindaje').click();
    assert.deepEqual(calls, ['armor']);
    assert.equal(upgraded.api.loadout().armor, 1);
    assert.equal(upgraded.wallet.textContent, '40');
    pilot.neons = 200;
    const retry = hangar({}, cloud); await new Promise(resolve => setImmediate(resolve));
    retry.triggers.upgrades.click(); await itemStarts(retry, 'Casco').click();
    assert.equal(retry.status.hidden, false);
    assert.equal(retry.status.textContent, 'Compra rechazada');
    assert.equal(retry.wallet.textContent, '200');
});

test('Explorer previews and equips in Taquilla, buys by slot in Tienda and resets by equipping a set', async () => {
    const view = hangar({ neons: 360, skins: ['default','void'] });
    const buttonNamed = (name, root = view.body) => root.find(e => e.tag === 'button' && e.textContent === name);
    const rowNamed = name => view.body.find(e => e.tag === 'article' && e.text.trimStart().startsWith(name));
    view.triggers.locker.click(); enterExplorerEditor(view);
    buttonNamed('Casco').click();
    buttonNamed('Probar', rowNamed('Brasa')).click();
    assert.match(view.body.text,/VISTA PREVIA · SIN EQUIPAR/);
    assert.ok(view.body.find(e => e.tag === 'canvas'));
    assert.equal(view.api.loadout().suit.helmet,'default');
    buttonNamed('Ir a la Tienda',rowNamed('Brasa')).click();
    const buyHelmet = buttonNamed('35',view.body.find(e=>e.dataset?.shopItem==='ember'));
    assert.ok(buyHelmet.find(e => e.tag === 'use' && e.href === '#neonCurrency'));
    await buyHelmet.click();
    assert.equal(view.wallet.textContent,'325');
    view.triggers.locker.click(); enterExplorerEditor(view); buttonNamed('Casco').click();
    await buttonNamed('Equipar',rowNamed('Brasa')).click();
    buttonNamed('Estampado').click();
    buttonNamed('Ir a la Tienda',rowNamed('Doble destello')).click();
    await buttonNamed('85',view.body.find(e=>e.dataset?.shopItem==='flare')).click();
    view.triggers.locker.click(); enterExplorerEditor(view); buttonNamed('Estampado').click();
    await buttonNamed('Equipar',rowNamed('Doble destello')).click();
    const saved=hangar({},null,view.values);assert.equal(saved.wallet.textContent,'240');
    assert.deepEqual(JSON.parse(JSON.stringify(saved.api.loadout().suit)),{helmet:'ember',body:'default',boots:'default',visor:'default',pattern:'flare',shape:'standard'});
    buttonNamed('Conjuntos').click();
    await buttonNamed('Equipar',rowNamed('Vacío')).click();
    assert.deepEqual(JSON.parse(JSON.stringify(view.api.loadout().suit)),{helmet:'void',body:'void',boots:'void',visor:'void',pattern:'stars',shape:'standard'});
    assert.equal(view.wallet.textContent,'240');
});

test('switching and closing modules keeps the console inline, updates aria-expanded and restores focus', () => {
    const view = hangar({});
    view.triggers.shop.click();
    assert.equal(view.pane.hidden, false);
    assert.equal(view.triggers.shop['aria-expanded'], 'true');
    view.triggers.locker.click();
    assert.equal(view.triggers.shop['aria-expanded'], 'false');
    assert.equal(view.triggers.locker['aria-expanded'], 'true');
    assert.equal(view.pane['aria-label'], 'TAQUILLA');
    view.triggers.locker.click();
    assert.equal(view.pane.hidden, true);
    assert.equal(view.triggers.locker['aria-expanded'], 'false');
    assert.equal(view.triggers.locker.focused, true);
});

test('Misiones solo muestra contratos diarios y semanales; no borra recompensas anteriores', () => {
    const view = hangar({ neons: 130, runs: 40, kills: 600, time: 6000, rifts: 5, skins: ['default','void'], claimed:['singularity'] });
    view.triggers.missions.click();
    assert.match(view.body.text, /DIARIAS/);
    assert.match(view.body.text, /SEMANALES/);
    assert.doesNotMatch(view.body.text, /PERMANENTES|PRIMER CONTACTO|CAZARRECOMPENSAS/);
    assert.equal(view.wallet.textContent,'130');
});

test('Estampado y forma se prueban juntos gratis; comprar no equipa, y recargar conserva el traje', async () => {
    const view = hangar({ neons: 325 });
    const b = (s, root=view.body) => root.find(e=>e.tag==='button' && e.textContent===s);
    const row = s => view.body.find(e=>e.tag==='article' && e.text.trimStart().startsWith(s));
    view.triggers.locker.click(); enterExplorerEditor(view);
    b('Forma').click(); b('Probar',row('Bastión')).click();
    b('Estampado').click(); b('Probar',row('Zona de riesgo')).click();
    assert.match(view.body.text,/Explorador · Bastión · Zona de riesgo/);
    assert.equal(view.wallet.textContent,'325');
    assert.equal(view.api.loadout().suit.shape,'standard');
    assert.equal(view.api.loadout().suit.pattern,'none');
    assert.equal(b('125',row('Zona de riesgo')),undefined);
    b('Ir a la Tienda',row('Zona de riesgo')).click();
    const product=id=>view.body.find(e=>e.dataset?.shopItem===id);
    await b('125',product('hazard')).click();
    assert.equal(view.wallet.textContent,'200');
    assert.equal(view.api.loadout().suit.pattern,'none');
    b('Formas').click(); await b('160',product('bulwark')).click();
    assert.equal(view.wallet.textContent,'40');
    assert.equal(b('190',product('spectre')).disabled,true);
    view.triggers.locker.click(); enterExplorerEditor(view);
    b('Estampado').click(); await b('Equipar',row('Zona de riesgo')).click();
    b('Forma').click(); await b('Equipar',row('Bastión')).click();
    assert.equal(b('Probar',row('Espectro')).disabled,false);
    const saved=hangar({},null,view.values);
    assert.equal(saved.api.loadout().suit.shape,'bulwark');
    assert.equal(saved.api.loadout().suit.pattern,'hazard');
});

test('Nochebuena appears in Tienda for 2.000 neons, previews for free and persists after separate equip', async () => {
    const view = hangar({ neons: 2101 });
    const find = (label,root=view.body) => root.find(e=>e.tag==='button' && e.textContent===label);
    const row = () => view.body.find(e=>e.tag==='article' && e.text.trimStart().startsWith('Nochebuena'));
    const offer=()=>view.body.find(e=>e.dataset?.shopItem==='holiday');
    view.triggers.shop.click();
    assert.match(offer().text,/ESPECIAL DE NAVIDAD/);
    assert.match(offer().text,/2\.000\s+neones/);
    find('Ver y probar',offer()).click();
    assert.equal(view.pane['aria-label'],'TAQUILLA');
    assert.match(view.body.text,/VISTA PREVIA · SIN EQUIPAR/);
    assert.equal(view.api.loadout().suit.helmet,'default');
    assert.equal(view.wallet.textContent,'2.101');
    assert.equal(view.name.textContent,'PILOTO INVITADO');
    assert.equal(view.portraits.at(-1).helmet,'default', 'la prueba no altera el retrato');
    assert.equal(find('2.000',row()),undefined);
    find('Ir a la Tienda',row()).click(); await find('2.000',offer()).click();
    find('Ver y probar',offer()).click();
    assert.equal(view.wallet.textContent,'101');
    assert.equal(view.api.loadout().suit.helmet,'default');
    await find('Equipar',row()).click();
    assert.equal(view.portraits.at(-1).helmet,'holiday', 'el retrato cambia al equipar');
    assert.equal(hangar({},null,view.values).portraits.at(-1).helmet,'holiday');
    const empty=hangar({neons:1999}); empty.triggers.shop.click();
    const locked=empty.body.find(e=>e.dataset?.shopItem==='holiday');
    assert.equal(find('2.000',locked).disabled,true);
    find('Ver y probar',locked).click(); assert.match(empty.body.text,/VISTA PREVIA/);
});

test('Aprendizaje, Imán and two optional distinct starter skills persist in the local pilot', async () => {
    const view = hangar({ neons: 9700 });
    const named = text => view.body.find(e => e.tag==='button' && e['aria-label']?.startsWith(text));
    const pick = (label,id) => skillButton(skillGroup(view,label),id);
    view.triggers.upgrades.click();
    assert.equal(named('Desbloquear segunda').disabled, true);
    await itemStarts(view,'Aprendizaje').click(); await itemStarts(view,'Imán').click();
    assert.equal(view.api.loadout().xp,1); assert.equal(view.api.loadout().mag,1);
    assert.match(view.body.text,/108 % de EXP base/); assert.match(view.body.text,/109 u de alcance/);
    await named('Desbloquear primera').click();
    assert.equal(view.wallet.textContent,'6.580');
    assert.equal(skillGroup(view,'Primera habilidad').children.length,21);
    assert.match(pick('Primera habilidad','solar')['aria-label'],/Exclusiva del Explorador/);
    await pick('Primera habilidad','solar').click();
    assert.equal(hangar({},null,view.values).api.loadout().starter[0],'solar');
    assert.match(pick('Primera habilidad','nova').find(e=>e.tag==='img').src,/^data:image\/svg/);
    await pick('Primera habilidad','nova').click();
    assert.equal(pick('Primera habilidad','nova')['aria-pressed'],'true');
    await named('Desbloquear segunda').click();
    assert.equal(view.wallet.textContent,'580');
    assert.equal(pick('Segunda habilidad','nova').disabled,true);
    assert.match(pick('Segunda habilidad','nova')['aria-label'],/otra ranura/);
    await pick('Segunda habilidad','dash').click();
    const saved=hangar({},null,view.values);
    assert.deepEqual(Array.from(saved.api.loadout().starter),['nova','dash']);
    assert.equal(saved.api.loadout().xp,1); assert.equal(saved.api.loadout().mag,1);
    await pick('Primera habilidad','').click();
    assert.equal(pick('Primera habilidad','')['aria-pressed'],'true');
    assert.deepEqual(Array.from(view.api.loadout().starter),[null,'dash']);
});
test('online training uses RPC receipts without changing guest wallet', async () => {
    const calls=[];
    let pilot = {neons:4300, xp:0, mag:0, starterSlots:0, starter:[null,null], regen:0, armor:0, ability:0};
    const cloud = {status:()=>({configured:true,signedIn:true}),ready:async()=>{},ranking:async()=>null,profile:async()=>pilot,
      buyTraining:async id=>{calls.push(id); if(id==='starter1')pilot={...pilot,neons:pilot.neons-3000,starterSlots:1};
        if(id==='xp')pilot={...pilot,neons:pilot.neons-60,xp:1};},
      selectStarter:async (slot,id)=>{calls.push([slot,id]);pilot={...pilot,starter:[id,null]};}};
    const view=hangar({neons:17},cloud);
    await new Promise(resolve=>setImmediate(resolve));
    view.triggers.upgrades.click();
    await itemStarts(view,'Aprendizaje').click();
    await view.body.find(e=>e.tag==='button'&&e['aria-label']?.startsWith('Desbloquear primera')).click();
    await skillButton(skillGroup(view,'Primera habilidad'),'cryo').click();
    assert.deepEqual(calls,['xp','starter1',[1,'cryo']]);
    assert.deepEqual(Array.from(view.api.loadout().starter),['cryo',null]);
    assert.equal(view.wallet.textContent,'1.240');
    assert.equal(hangar({},null,view.values).wallet.textContent,'17');
});

test('primary weapon unlock costs exactly 10,000, is permanent, and cannot be bypassed by a saved locked weapon', async () => {
    const empty=hangar({neons:9999, primaryUnlocked:false, primaryWeapon:'rockets'});
    empty.triggers.upgrades.click();
    assert.equal(itemStarts(empty,'Elegir arma principal').disabled,true);
    assert.equal(empty.api.loadout().weapon,'standard');
    const view=hangar({neons:10007}); view.triggers.upgrades.click();
    const buy=itemStarts(view,'Elegir arma principal');
    assert.equal(buy.textContent,'10.000'); assert.equal(buy.disabled,false);
    await buy.click(); await buy.click();
    assert.equal(view.wallet.textContent,'7');
    const pick=()=>skillGroup(view,'Elegir arma principal');
    assert.equal(pick().children.length,5);
    const icons=pick().children.map(option=>option.find(e=>e.tag==='path').d);
    assert.equal(new Set(icons).size,5);
    await skillButton(pick(),'scatter').click();
    assert.equal(skillButton(pick(),'scatter')['aria-pressed'],'true');
    assert.equal(hangar({},null,view.values).api.loadout().weapon,'scatter');
    await skillButton(pick(),'standard').click();
    assert.equal(hangar({},null,view.values).api.loadout().weapon,'standard');
    assert.equal(view.wallet.textContent,'7');
});
test('online primary purchase and selection update account only; older schema disables the option',async()=>{
    let pilot={neons:10007,primaryUnlocked:false,primaryWeapon:'standard',starterSlots:1,starter:['nova',null]},calls=[];
    const cloud={status:()=>({configured:true,signedIn:true}),ready:async()=>{},ranking:async()=>null,profile:async()=>pilot,
      setPrimaryWeapon:async id=>{calls.push(id);return pilot=id===null?{...pilot,neons:7,primaryUnlocked:true}:{...pilot,primaryWeapon:id}}};
    const view=hangar({neons:90},cloud);
    await new Promise(resolve=>setImmediate(resolve)); view.triggers.upgrades.click();
    await itemStarts(view,'Elegir arma principal').click();
    await skillButton(skillGroup(view,'Elegir arma principal'),'lance').click();
    assert.deepEqual(calls,[null,'lance']);
    assert.equal(view.api.loadout().weapon,'lance');assert.equal(view.wallet.textContent,'7');
    assert.equal(view.api.loadout().starter[0],'nova');
    assert.equal(hangar({},null,view.values).wallet.textContent,'90');
    pilot={neons:25000};const old=hangar({},cloud);await new Promise(resolve=>setImmediate(resolve));old.triggers.upgrades.click();
    assert.equal(itemStarts(old,'Elegir arma principal').disabled,true);
});

test('Autohabilidad costs 3,000 once and persists free manual/automatic switching',async()=>{
    const locked=hangar({neons:2999,autoSkill:true});locked.triggers.upgrades.click();
    assert.equal(itemStarts(locked,'Autohabilidad').disabled,true);
    assert.equal(locked.api.loadout().autoSkill,false);
    const view=hangar({neons:3006});view.triggers.upgrades.click();
    const buy=itemStarts(view,'Autohabilidad');
    assert.equal(buy.textContent,'3.000');await buy.click();await buy.click();
    assert.equal(view.wallet.textContent,'6');assert.equal(view.api.loadout().autoSkill,true);
    await view.body.find(e=>e['aria-label']==='Desactivar Autohabilidad').click();
    assert.equal(hangar({},null,view.values).api.loadout().autoSkill,false);
    await view.body.find(e=>e['aria-label']==='Activar Autohabilidad').click();
    assert.equal(hangar({},null,view.values).api.loadout().autoSkill,true);
    assert.equal(view.wallet.textContent,'6');
});
test('online Autohabilidad persists its server receipt without spending guest neons',async()=>{
    let pilot={neons:3001,autoSkillUnlocked:false,autoSkill:false}, calls=[];
    const cloud={status:()=>({configured:true,signedIn:true}),ready:async()=>{},ranking:async()=>null,profile:async()=>pilot,
      setAutoSkill:async enabled=>{calls.push(enabled);return pilot=enabled===null?{neons:1,autoSkillUnlocked:true,autoSkill:true}:{...pilot,autoSkill:enabled}}};
    const view=hangar({neons:42},cloud);await new Promise(r=>setImmediate(r));view.triggers.upgrades.click();
    await itemStarts(view,'Autohabilidad').click();
    assert.equal(view.api.loadout().autoSkill,true);
    await view.body.find(e=>e['aria-label']==='Desactivar Autohabilidad').click();
    assert.deepEqual(calls,[null,false]);assert.equal(view.api.loadout().autoSkill,false);
    assert.equal(view.wallet.textContent,'1');assert.equal(hangar({},null,view.values).wallet.textContent,'42');
});

test('hangar skill exclusions unlock once in order, ignore locked or conflicting loadouts, and persist', async () => {
    const seed = { neons: 9000, starterSlots: 1, starter: ['dash', null], skillExclusions: ['nova', 'solar'] };
    const view = hangar(seed);
    assert.deepEqual(Array.from(view.api.loadout().skillExclusions), [null,null]);
    await view.triggers.upgrades.click();
    const group = () => view.body.find(e => e.className?.includes('skill-exclusions'));
    const card = i => group().children.filter(e => e.tag==='article')[i];
    const buy = i => card(i).find(e => e.tag==='button');
    const pick = (i,id) => skillButton(skillGroup(view,'Exclusión '+(i+1)),id);
    assert.equal(buy(1).disabled,true);
    await buy(0).click();
    assert.equal(view.wallet.textContent,'6.000');
    assert.equal(pick(0,'dash').disabled,true);
    assert.match(pick(0,'dash')['aria-label'],/habilidad inicial/);
    const change = (i,id) => pick(i,id).click();
    await change(0,'nova');await buy(1).click();await change(1,'starfall');
    assert.equal(view.wallet.textContent,'0');
    assert.equal(pick(1,'nova').disabled,true);
    assert.equal(pick(1,'starfall')['aria-pressed'],'true');
    assert.deepEqual(Array.from(view.api.loadout().skillExclusions),['nova','starfall']);
    const reloaded = hangar(undefined,undefined,view.values);
    assert.deepEqual(Array.from(reloaded.api.loadout().skillExclusions),['nova','starfall']);
    await change(0,'');
    assert.deepEqual(Array.from(view.api.loadout().skillExclusions),[null,'starfall']);
    assert.equal(view.wallet.textContent,'0');
});

test('Horizonte Oscuro is victory-only, free, equippable and survives a reload', async () => {
    const view = hangar({neons:9999});
    const label = (root, name) => root.find(e=>e.tag==='button' && e.textContent===name);
    const trophy = v => v.body.find(e=>e.tag==='article' && e.text.trimStart().startsWith('Horizonte Oscuro'));
    view.triggers.shop.click();
    assert.match(view.body.find(e=>e.dataset?.shopItem==='ton-darkness').text,/Solo por desafío/);
    view.triggers.locker.click(); enterExplorerEditor(view);
    assert.equal(label(trophy(view),'Sin desbloquear').disabled,true);
    assert.equal(await view.api.unlockTonSkin(),true);
    assert.equal(await view.api.unlockTonSkin(),false);
    assert.equal(view.wallet.textContent,'9.999');
    await label(trophy(view),'Equipar').click();
    assert.equal(view.api.loadout().suit.helmet,'ton-darkness');
    const saved=hangar({},null,view.values);
    assert.equal(saved.api.loadout().skin,'ton-darkness');
    assert.equal(saved.portraits.at(-1).visor,'ton-darkness');
});

test('server TON receipt adds the trophy to the signed-in pilot without changing guest storage', async () => {
    let calls=0, pilot={neons: 17, skins:['default']};
    const cloud={status:()=>({configured:true,signedIn:true}),flightOwner:()=> 'account-a',
        ready:async()=>{},ranking:async()=>null,profile:async()=>pilot,
        unlockTon:async()=>{calls++;return pilot={...pilot,skins:['default','ton-darkness']}}};
    const view=hangar({neons:42},cloud);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(await view.api.unlockTonSkin(),true);
    assert.equal(await view.api.unlockTonSkin(),false);
    assert.equal(calls,1);
    assert.equal(view.wallet.textContent,'17');
    assert.equal(JSON.parse(view.values.get(key)).profile.neons,42);
    assert.equal(JSON.parse(view.values.get(key)).profile.skins,undefined);
});

test('rapid guest presses keep one upgrade control mounted and stop exactly at the affordable tier', async () => {
    const view=hangar({neons:370},null,undefined,{setTimeout,clearTimeout});
    view.triggers.upgrades.click();
    const upgrade=itemStarts(view,'Casco');
    for(let i=0;i<10;i++) upgrade.click();
    assert.equal(itemStarts(view,'Casco'),upgrade,'do not replace the target between rapid clicks');
    assert.equal(view.api.loadout().hp,3);
    assert.equal(view.wallet.textContent,'10');
    assert.equal(upgrade.disabled,true);
    assert.equal(hangar({},null,view.values).api.loadout().hp,3);
});

test('rapid account clicks use server receipts, reserve cost and serialize mixed tiers', async () => {
    let calls=[], inFlight=0, peak=0, reads=0;
    let pilot={neons:370,hp:0,dmg:0};
    const pause=ms=>new Promise(r=>setTimeout(r,ms));
    const cloud={status:()=>({configured:true,signedIn:true}),ready:async()=>{},ranking:async()=>null,profile:async()=>{reads++;return pilot;},
        buy:async id=>{
            calls.push(id); inFlight++; peak=Math.max(peak,inFlight);
            await pause(12);
            const cost=(pilot[id]+1)*60;
            assert.ok(pilot.neons>=cost);
            pilot={...pilot,neons:pilot.neons-cost,[id]:pilot[id]+1}; inFlight--;return pilot;
        }};
    const view=hangar({},cloud,undefined,{setTimeout,clearTimeout});
    await pause(5); view.triggers.upgrades.click();
    const hp=itemStarts(view,'Casco'), dmg=itemStarts(view,'Bláster');
    const requests=[hp.click(),dmg.click(),hp.click(),dmg.click(),hp.click(),dmg.click()];
    assert.equal(view.wallet.textContent,'370','do not show an unconfirmed debit');
    assert.equal(hp.disabled,true); assert.equal(dmg.disabled,true);
    assert.match(view.body.text,/Guardando 4 mejoras/);
    await Promise.all(requests);
    assert.deepEqual(calls,['hp','dmg','hp','dmg']); assert.equal(peak,1); assert.equal(reads,1);
    assert.equal(view.wallet.textContent,'10'); assert.equal(view.api.loadout().hp,2); assert.equal(view.api.loadout().dmg,2);
});

test('a lost purchase response refreshes account state without replaying the charge', async () => {
    let calls=0, pilot={neons:600,hp:0};
    const pause=ms=>new Promise(r=>setTimeout(r,ms));
    const cloud={status:()=>({configured:true,signedIn:true}),ready:async()=>{},ranking:async()=>null,profile:async()=>pilot,
        buy:async()=>{calls++;pilot={...pilot,neons:540,hp:1};await pause(10);throw Error('Conexión interrumpida');}};
    const view=hangar({},cloud); await pause(5); view.triggers.upgrades.click();
    const hp=itemStarts(view,'Casco');
    await Promise.all([hp.click(),hp.click(),hp.click()]);
    assert.equal(calls,1); assert.equal(view.wallet.textContent,'540'); assert.equal(view.api.loadout().hp,1);
    assert.equal(view.status.textContent,'Conexión interrumpida');
});

test('Tienda shows weighted neon-only recruitment, permits duplicates and validates batch cost', async () => {
    const randoms=[0,0,.5,0];
    const math=Object.create(Math); math.random=()=>randoms.shift()??.5;
    const view=hangar({neons:9000},null,undefined,{Math:math});
    const draw=count=>view.body.find(e=>e.tag==='button' && e['aria-label']?.startsWith('Tirar '+count+' '));
    view.triggers.shop.click(); view.body.find(e=>e.tag==='button' && e.textContent==='Reclutamiento').click();
    assert.match(view.body.text,/8\s% nuevo.*92\s% repetido/);
    assert.match(view.body.text,/Solo neones ganados jugando/);
    assert.equal(draw(10).disabled,true);
    await draw(1).click();
    assert.equal(view.wallet.textContent,'7.500');
    assert.match(view.body.text,/Aurora.*Nuevo/);
    await draw(5).click();
    assert.equal(view.wallet.textContent,'2.250');
    const lanes=view.body.find(e=>e.className==='recruit-lanes');
    const cards=view.body.find(e=>e.className==='recruit-results is-cards');
    assert.equal(lanes.children.length,5); assert.equal(cards.children.length,5);
    for(const [index,lane] of lanes.children.entries()) {
        const wheel=lane.find(e=>e.className?.split(' ').includes('recruit-reel'));
        assert.equal(wheel.dataset.draw,String(index+1));
        assert.equal(wheel.find(e=>e.className?.includes('is-selected')).dataset.pilot,cards.children[index].dataset.pilot);
    }
    assert.match(view.body.text,/Devuelto: 2.250.*Coste final: 5.250/);
    assert.equal(draw(5).disabled,true);
});

test('pilot detail previews locks, selects independent seats and applies class looks', async () => {
    const view=hangar({neons:50,pilotsUnlocked:['explorer','aurora','bastion']});
    const b=name=>view.body.find(e=>e.tag==='button' && (e.textContent===name || e['aria-label']===name));
    view.triggers.locker.click();
    assert.match(view.body.text,/COLECCIÓN DE PILOTOS/);
    assert.equal(b('Personalizar'),undefined);
    b('Ver ficha de Vector').click();
    assert.match(view.body.text,/VISTA PREVIA · BLOQUEADO/);
    assert.equal(b('Equipar Vector'),undefined);
    assert.equal(b('Personalizar'),undefined);
    assert.ok(b('Ir a reclutamiento'));
    b('Ver ficha de Aurora').click();
    await b('Equipar Aurora').click();
    assert.equal(view.api.loadout().pilotClass,'aurora');
    assert.equal(b('Sakura'),undefined);
    b('Personalizar').click();
    b('Casco').click();
    b('Probar Casco: Sakura').click();
    assert.match(view.body.text,/VISTA PREVIA · SIN EQUIPAR/);
    assert.equal(view.api.loadout().pilotLook.helmet,'base');
    assert.ok(view.body.find(el=>el.className==='locker-layout'));
    assert.ok(view.body.find(el=>el.className==='suit-canvas').width===256);
    await b('Equipar Casco: Sakura').click();
    b('Peto').click();await b('Equipar Peto: Polen solar').click();
    b('Botas').click();await b('Equipar Botas: Turquesa lunar').click();
    b('Visor').click();await b('Equipar Visor: Sakura').click();
    b('Estampado').click();await b('Equipar Estampado: Flor médica').click();
    assert.deepEqual(['helmet','body','boots','visor'].map(key=>view.api.loadout().pilotLook[key]),['sakura','sunlit','tidal','sakura']);
    assert.equal(view.api.loadout().pilotLook.pattern,'bloom');
    b('← Volver a la colección').click();
    b('Segundo jugador local').click();
    b('Ver ficha de Bastión').click();
    await b('Equipar Bastión').click();
    const saved=hangar({},null,view.values);
    assert.equal(saved.api.loadout().pilotClass,'aurora');
    assert.equal(saved.api.loadout(1).pilotClass,'bastion');
    assert.deepEqual(['helmet','body','boots','visor'].map(key=>saved.api.loadout().pilotLook[key]),['sakura','sunlit','tidal','sakura']);
    assert.equal(saved.wallet.textContent,'50');
});

test('guest stats, starter, weapon choice and exclusions are specific to the equipped pilot', async () => {
    const view=hangar({neons:22000,hp:3,pilotsUnlocked:['explorer','aurora','vector'],
        pilotSeats:['aurora','vector'],pilotConfigs:{aurora:{starterSlots:1,starter:['aurora_tonic']},vector:{hp:1,primaryUnlocked:true,primaryWeapon:'lance'}}});
    const b=name=>view.body.find(e=>e.tag==='button' && (e.textContent===name || e['aria-label']===name));
    await view.triggers.upgrades.click();
    assert.match(view.body.text,/Biorreparación.*0,45/s);
    const rehab=itemStarts(view,'Biorreparación');
    await rehab.click(); await rehab.click();
    await b('Desbloquear exclusión 1 por 3.000 neones').click();
    const select=skillGroup(view,'Exclusión 1');
    assert.equal(!!skillButton(select,'aegis') || !!skillButton(select,'aurora_lattice'),false);
    assert.equal(skillButton(select,'aurora_tonic').disabled,true);
    await skillButton(select,'aurora_prism').click();
    assert.deepEqual(Array.from(view.api.loadout().skillExclusions),['aurora_prism',null]);
    assert.equal(view.api.loadout().regen,2);
    assert.equal(view.api.loadout(1).regen,0);
    assert.equal(view.api.loadout(1).weapon,'lance');
    assert.equal(view.api.loadout().weapon,'standard');
    assert.deepEqual(Array.from(view.api.loadout().starter),['aurora_tonic',null]);
    view.triggers.locker.click();
    b('Ver ficha de Explorador').click(); await b('Equipar Explorador').click();
    assert.equal(view.api.loadout().hp,3);
    assert.equal(view.api.loadout().regen,0);
    b('Ver ficha de Aurora').click(); await b('Equipar Aurora').click();
    assert.equal(view.api.loadout().hp,0);
    assert.equal(view.api.loadout().regen,2);
    assert.equal(view.wallet.textContent,'18.820');
});

test('specialist rapid purchases update only that pilot and preserve stored account roster', async () => {
    let source={neons:370,hp:4,pilotsUnlocked:['explorer','bastion','aurora'],pilotSeats:['bastion','aurora'],
        pilotConfigs:{bastion:{hp:0},aurora:{hp:2}}};
    const args=[];
    const cloud={status:()=>({configured:true,signedIn:true}),ready:async()=>{},ranking:async()=>null,profile:async()=>source,
        configurePilot:async(pilot,act,slot,value)=>{
            args.push([pilot,act,slot,value]);
            const level=source.pilotConfigs[pilot][slot], cost=60*(level+1);
            await new Promise(r=>setTimeout(r,10));
            source={...source,neons:source.neons-cost,pilotConfigs:{...source.pilotConfigs,[pilot]:{...source.pilotConfigs[pilot],[slot]:level+1}}};
            return source;
        }};
    const view=hangar({},cloud,undefined,{setTimeout,clearTimeout});
    await new Promise(r=>setTimeout(r,5)); view.triggers.upgrades.click();
    const upgrade=itemStarts(view,'Fuselaje reforzado');
    await Promise.all(Array.from({length:7},()=>upgrade.click()));
    assert.deepEqual(args,Array.from({length:3},()=>['bastion','buy','hp',null]));
    assert.equal(view.api.loadout().hp,3); assert.equal(view.api.loadout(1).hp,2);
    assert.equal(view.wallet.textContent,'10');
});

test('Taquilla lists the new wardrobe shapes with real sprite canvases and unchanged ownership', async () => {
    const ids={
        explorer:['pathfinder','sentinel','diver','nomad','comet'],
        aurora:['triage','seraph','sanctuary','dronebay','lighthouse'],
        bastion:['citadel','rampart','siege','colossus','fortress'],
        vector:['dart','swept','stinger','razor','afterburner'],
        harpoon:['marksman','lancer','warden','crossrail','longscope']
    };
    const view=hangar({neons:500,pilotsUnlocked:Object.keys(ids)});
    const named=name=>view.body.find(e=>e.tag==='button' && (e.textContent===name || e['aria-label']===name));
    const row=(slot,id)=>view.body.find(e=>e.dataset?.cosmeticSlot===slot && e.dataset?.cosmeticId===id);
    const isThumbnail=e=>e.tag==='canvas' && e.className==='suit-option-thumb' && e['aria-hidden']==='true';
    view.triggers.locker.click();
    for(const [pilot,label] of [['explorer','Explorador'],['aurora','Aurora'],['bastion','Bastión'],['vector','Vector'],['harpoon','Arpón']]) {
        named('Ver ficha de '+label).click();
        if(pilot!=='explorer') await named('Equipar '+label).click();
        named('Personalizar').click();
        named('Forma').click();
        for(const id of ids[pilot]) assert.ok(row('shape',id)?.find(isThumbnail),pilot+' '+id);
        const first=row('shape',ids[pilot][0]), tryOn=first.find(e=>e.tag==='button'&&e.textContent==='Probar');
        tryOn.click();
        if(pilot==='explorer') {
            assert.equal(view.api.loadout().suit.shape,'standard');
            assert.equal(view.wallet.textContent,'500');
            first.find(e=>e.tag==='button'&&e.textContent==='Ir a la Tienda').click();
            await view.body.find(e=>e.dataset?.shopItem==='pathfinder').find(e=>e.tag==='button'&&e.textContent==='210').click();
            view.triggers.locker.click(); enterExplorerEditor(view); named('Forma').click();
            assert.equal(view.wallet.textContent,'290');
            await row('shape','pathfinder').find(e=>e.tag==='button'&&e.textContent==='Equipar').click();
            assert.equal(view.api.loadout().suit.shape,'pathfinder');
        } else {
            assert.equal(view.api.loadout().pilotLook.shape,'base');
            await first.find(e=>e.tag==='button'&&e.textContent==='Equipar').click();
            assert.equal(view.api.loadout().pilotLook.shape,ids[pilot][0]);
            assert.equal(view.wallet.textContent,'290');
        }
        named('Estampado').click();
        assert.ok(view.body.find(e=>e.dataset?.cosmeticSlot==='pattern')?.find(isThumbnail));
        named('← Volver a la colección').click();
    }
});

test('shared Conjuntos unlock once, keep distinct per-pilot designs, and never equip a locked outfit', async () => {
    const view=hangar({neons:2050,pilotsUnlocked:['explorer','aurora','vector'],
        pilotSeats:['aurora','vector'],pilotConfigs:{aurora:{pilotLook:{helmet:'sakura',shape:'seraph',pattern:'bloom',outfit:'ton-darkness'}}}});
    const b=name=>view.body.find(e=>e.tag==='button' && (e.textContent===name || e['aria-label']===name));
    const row=id=>view.body.find(e=>e.dataset?.cosmeticSlot==='outfit' && e.dataset?.cosmeticId===id);
    assert.equal(view.api.loadout().pilotLook.outfit,'none','stored but unearned trophy is discarded');
    view.triggers.locker.click();
    b('Ver ficha de Aurora').click(); b('Personalizar').click();
    assert.match(row('ton-darkness').text,/Vence a La Oscuridad/);
    assert.equal(row('ton-darkness').find(e=>e.textContent==='Sin desbloquear').disabled,true);
    b('Probar Conjunto: Horizonte Oscuro').click();
    assert.match(view.body.text,/VISTA PREVIA · SIN EQUIPAR.*Horizonte Oscuro/);
    assert.equal(view.api.loadout().pilotLook.outfit,'none');
    assert.equal(b('Comprar Nochebuena por 2.000 neones'),undefined);
    view.triggers.shop.click(); await b('Comprar Nochebuena por 2.000 neones').click();
    view.triggers.locker.click(); b('Ver ficha de Aurora').click(); b('Personalizar').click();
    assert.equal(view.wallet.textContent,'50');
    assert.equal(view.api.loadout().pilotLook.outfit,'none');
    await b('Equipar Conjunto: Nochebuena').click();
    assert.equal(view.api.loadout().pilotLook.outfit,'holiday');
    assert.equal(view.portraitLooks.at(-1).outfit,'holiday');
    assert.equal(view.wallet.textContent,'50');
    b('Casco').click();
    const helmets=view.body.find(e=>e.dataset?.suitCategory==='palette');
    assert.equal(helmets.children.filter(e=>e.dataset?.cosmeticSlot==='helmet').length,12);
    b('Probar Casco: Lavanda clínica').click();
    assert.equal(view.api.loadout().pilotLook.helmet,'sakura');
    assert.equal(view.api.loadout().pilotLook.outfit,'holiday');
    await b('Equipar Casco: Lavanda clínica').click();
    assert.equal(view.api.loadout().pilotLook.helmet,'lavender');
    assert.equal(view.api.loadout().pilotLook.outfit,'holiday');
    b('Conjuntos').click(); await b('Equipar Conjunto: Traje personalizado').click();
    assert.deepEqual(['outfit','helmet','shape','pattern'].map(k=>view.api.loadout().pilotLook[k]),['none','lavender','seraph','bloom']);
    assert.equal(await view.api.unlockTonSkin(),true);
    b('← Volver a la colección').click(); b('Segundo jugador local').click(); b('Ver ficha de Vector').click(); b('Personalizar').click();
    await b('Equipar Conjunto: Horizonte Oscuro').click();
    assert.equal(view.api.loadout(1).pilotLook.outfit,'ton-darkness');
    assert.equal(view.api.loadout().pilotLook.outfit,'none');
    assert.ok(b('Equipar Conjunto: Nochebuena'),'previous global purchase is also unlocked for Vector');
    const saved=hangar({},null,view.values);
    assert.equal(saved.api.loadout(1).pilotLook.outfit,'ton-darkness');
    assert.equal(saved.api.loadout().pilotLook.helmet,'lavender');
    assert.equal(saved.wallet.textContent,'50');
});
