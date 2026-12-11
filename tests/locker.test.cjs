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
function hangar(profile, cloud, values = new Map([[key, JSON.stringify({ profile })]])) {
    const ids = new Map(), id = s => ids.get(s) || ids.set(s, new Element()).get(s);
    const triggers = Object.fromEntries(['locker', 'upgrades', 'shop', 'ranking', 'settings'].map(name => {
        const b = new Element('button'); b.dataset.panel = name; return [name, b];
    }));
    const doc = { createElement: k => new Element(k), createTextNode: t => Object.assign(new Element(), { textContent: t }),
        getElementById: id, querySelectorAll: () => Object.values(triggers), addEventListener() {},
        createElementNS: (namespaceURI, tag) => Object.assign(new Element(tag), { namespaceURI }) };
    const window = { NeonCloud: cloud, dispatchEvent() {}, addEventListener() {} };
    const context = createContext({ window, document: doc, CustomEvent: class {},
        localStorage: { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) } });
    for(const f of ['game/suits.js','ui/missions.js','ui/hangar.js']) runInContext(source(f), context);
    return { api: window.NeonHangar, body: id('hangarBody'), pane: id('hangarPanel'), wallet: id('wallet'), status: id('hangarMessage'), triggers, values };
}
const itemStarts = (view, name) => view.body.find(e => e.tag === 'article' && e.text.trimStart().startsWith(name)).find(e => e.tag === 'button');

test('hangar modules overlay the pixel canvas, without preview scores or a separate header', () => {
    const html = source('index.html');
    assert.doesNotMatch(html, /<header\b|id="preview(Time|Score)"|id="stationStatus"/);
    assert.doesNotMatch(html, /<dialog[^>]+hangar/);
    assert.match(html, /class="station-console"[\s\S]*id="hangarPanel"/);
    assert.match(html, /id="settingsBtn"[^>]+data-panel="settings"/);
    assert.match(html, /id="coverCanvas"[\s\S]*class="station-nav"[\s\S]*data-panel="shop"[\s\S]*data-panel="locker"/);
    assert.match(html, /Hecho por <a href="https:\/\/github\.com\/espinosa-dev">espinosadev <svg/);
});

test('Taquilla equips owned colors; Mejoras shows the same pilot and persists tiered upgrades', async () => {
    const view = hangar({ neons: 360, hp: 2, skins: ['default', 'ion'] });
    view.triggers.shop.click();
    assert.doesNotMatch(view.body.text, /MEJORAS PERMANENTES/);
    view.triggers.locker.click();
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

test('Taquilla previews, buys and equips slots separately, then resets by equipping a set', async () => {
    const view = hangar({ neons: 360, skins: ['default','void'] });
    const buttonNamed = (name, root = view.body) => root.find(e => e.tag === 'button' && e.textContent === name);
    const rowNamed = name => view.body.find(e => e.tag === 'article' && e.text.trimStart().startsWith(name));
    view.triggers.locker.click();
    buttonNamed('Casco').click();
    buttonNamed('Probar', rowNamed('Brasa')).click();
    assert.match(view.body.text,/VISTA PREVIA · SIN EQUIPAR/);
    assert.ok(view.body.find(e => e.tag === 'canvas'));
    assert.equal(view.api.loadout().suit.helmet,'default');
    const buyHelmet = buttonNamed('35',rowNamed('Brasa'));
    assert.ok(buyHelmet.find(e => e.tag === 'use' && e.href === '#neonCurrency'));
    await buyHelmet.click();
    assert.equal(view.wallet.textContent,'325');
    await buttonNamed('Equipar',rowNamed('Brasa')).click();
    buttonNamed('Patrón').click();
    await buttonNamed('85',rowNamed('Doble destello')).click();
    await buttonNamed('Equipar',rowNamed('Doble destello')).click();
    const saved=hangar({},null,view.values);assert.equal(saved.wallet.textContent,'240');
    assert.deepEqual(JSON.parse(JSON.stringify(saved.api.loadout().suit)),{helmet:'ember',body:'default',boots:'default',visor:'default',pattern:'flare'});
    buttonNamed('Conjuntos').click();
    await buttonNamed('Equipar',rowNamed('Vacío')).click();
    assert.deepEqual(JSON.parse(JSON.stringify(view.api.loadout().suit)),{helmet:'void',body:'void',boots:'void',visor:'void',pattern:'stars'});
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
