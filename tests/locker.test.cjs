'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const source = name => readFileSync(join(__dirname, '../public', name), 'utf8');

class Element {
    constructor(tag = '') { this.tag = tag; this.children = []; this.dataset = {}; this.listeners = {}; this.textContent = ''; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    querySelector() { return this.option ||= new Element('option'); }
    setAttribute() {}
    addEventListener(name, fn) { this.listeners[name] = fn; }
    showModal() { this.open = true; }
    get text() { return this.textContent + this.children.map(child => child.text).join(' '); }
    find(fn) { return fn(this) ? this : this.children.map(child => child.find(fn)).find(Boolean); }
    click() { if (!this.disabled) return (this.onclick || this.listeners.click)?.(); }
}
const key = 'neon-survivor.hangar.local.v1';
function hangar(profile, cloud, values = new Map([[key, JSON.stringify({ profile })]])) {
    const ids = new Map(), id = s => ids.get(s) || ids.set(s, new Element()).get(s);
    const triggers = Object.fromEntries(['locker', 'shop', 'ranking', 'settings'].map(name => {
        const b = new Element('button'); b.dataset.panel = name; return [name, b];
    }));
    const doc = { createElement: k => new Element(k), createTextNode: t => Object.assign(new Element(), { textContent: t }),
        getElementById: id, querySelectorAll: () => Object.values(triggers), addEventListener() {},
        createElementNS: (namespaceURI, tag) => Object.assign(new Element(tag), { namespaceURI }) };
    const window = { NeonCloud: cloud, dispatchEvent() {}, addEventListener() {} };
    runInNewContext(source('ui/hangar.js'), { window, document: doc, CustomEvent: class {},
        localStorage: { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) } });
    return { api: window.NeonHangar, body: id('hangarBody'), wallet: id('wallet'), triggers, values };
}
const itemStarts = (view, name) => view.body.find(e => e.tag === 'article' && e.text.trimStart().startsWith(name)).find(e => e.tag === 'button');

test('hangar modules overlay the pixel canvas, without preview scores or a separate header', () => {
    const html = source('index.html');
    assert.doesNotMatch(html, /<header\b|id="preview(Time|Score)"|id="stationStatus"/);
    assert.match(html, /id="settingsBtn"[^>]+data-panel="settings"/);
    assert.match(html, /id="coverCanvas"[\s\S]*class="station-nav"[\s\S]*data-panel="shop"[\s\S]*data-panel="locker"/);
    assert.match(html, /Hecho por <a href="https:\/\/github\.com\/espinosa-dev">espinosadev <svg/);
});

test('Taquilla equips owned colors and persists tiered permanent upgrade purchases', async () => {
    const view = hangar({ neons: 360, hp: 2, skins: ['default', 'ion'] });
    view.triggers.shop.click();
    assert.doesNotMatch(view.body.text, /MEJORAS PERMANENTES/);
    view.triggers.locker.click();
    assert.doesNotMatch(view.body.text, /Brasa|Vacío/);
    assert.match(view.body.text, /MEJORAS PERMANENTES/);
    await itemStarts(view, 'Ion').click();
    assert.equal(view.api.loadout().skin, 'ion');
    await itemStarts(view, 'Reparación').click();
    assert.equal(view.api.loadout().regen, 1);
    assert.equal(view.wallet.textContent, '300');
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
    saved.triggers.locker.click();
    assert.equal(itemStarts(saved, 'Reparación').disabled, true, 'cost exceeds balance');
});

test('online purchases use the server receipt and preserve compatibility with an old schema', async () => {
    let calls = [], pilot = { neons: 100, hp: 1 };
    const cloud = { status: () => ({ configured: true, signedIn: true }), ready: async () => {},
        profile: async () => pilot, ranking: async () => ({ time: [], score: [] }),
        buy: async id => { calls.push(id); return pilot = { ...pilot, neons: pilot.neons - 60, [id]: 1 }; } };
    const old = hangar({}, cloud);
    await new Promise(resolve => setImmediate(resolve));
    old.triggers.locker.click();
    assert.equal(itemStarts(old, 'Reparación').disabled, true);
    assert.match(old.body.text, /nueva versión del servidor/);
    pilot = { ...pilot, regen: 0, armor: 0, ability: 0 };
    const upgraded = hangar({}, cloud);
    await new Promise(resolve => setImmediate(resolve));
    upgraded.triggers.locker.click();
    await itemStarts(upgraded, 'Blindaje').click();
    assert.deepEqual(calls, ['armor']);
    assert.equal(upgraded.api.loadout().armor, 1);
    assert.equal(upgraded.wallet.textContent, '40');
});
