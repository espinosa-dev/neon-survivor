'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const key = 'neon-survivor.hangar.local.v1';

class Node {
  constructor(tag = '') { this.tag = tag; this.children = []; this.textContent = ''; this.dataset = {}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(n,v) { this[n] = v; }
  removeAttribute(n) { delete this[n]; }
  focus() {}
  addEventListener() {}
  querySelector() { return this.option ||= new Node('option'); }
  get text() { return this.textContent + this.children.map(c => c.text).join(' '); }
  findAll(tag) { return [...(this.tag === tag ? [this] : []),...this.children.flatMap(n=>n.findAll(tag))]; }
}
function boot(values = new Map(), cloud) {
  const events = {};
  const elements = new Map(), get = id => elements.get(id) || elements.set(id,new Node()).get(id);
  get('pilotPortrait').getContext = () => ({clearRect(){}});
  const tabs = Object.fromEntries(['partidas','ranking'].map(panel => [panel, Object.assign(new Node('button'),{dataset:{panel}})]));
  const window = { NeonCloud: cloud, NeonSpriteArt: {drawPilot(){}}, dispatchEvent(){}, addEventListener(name,fn){events[name]=fn;} };
  const ctx = vm.createContext({window,CustomEvent:class {},localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},
    document:{getElementById:get,createElement:n=>new Node(n),querySelectorAll:()=>Object.values(tabs),addEventListener(){}}});
  for (const f of ['game/suits.js','game/ship-encounters.js','ui/missions.js','ui/hangar.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../public',f),'utf8'),ctx);
  return {api:window.NeonHangar, body:get('hangarBody'), values, events, tabs, reward:get('rewardSummary')};
}

test('guest flight history survives reload, shows metrics, and withdrawal pays half but never ranks',async()=>{
  const view=boot();
  await view.api.recordRun({time:500,score:400,kills:20,rifts:0,damageDealt:1431,damageTaken:230,mode:'solo',level:12});
  await view.api.recordRun({time:450,score:350,kills:18,rifts:0,mode:'solo'});
  const before=JSON.parse(view.values.get(key)).profile;
  await view.api.recordRun({time:601,score:99900,kills:13,rifts:3,mode:'solo',abandoned:true});
  assert.match(view.reward.textContent,/383 NEONES.*50 %/);
  const reloaded=boot(view.values);
  const saved=JSON.parse(view.values.get(key));
  assert.equal(saved.profile.neons-before.neons,383);
  assert.equal(saved.profile.runs,before.runs);
  assert.deepEqual(saved.profile.missionLedger,before.missionLedger);
  assert.ok(saved.rows.every(r=>!r.abandoned));
  reloaded.tabs.partidas.onclick();
  const cards=reloaded.body.findAll('details');
  assert.equal(cards.length,3); assert.ok(cards[0].open);
  assert.match(cards[0].text,/RETIRADA/);
  assert.match(cards[2].text,/Daño realizado 1[.\s]431.*Daño recibido 230/);
  reloaded.tabs.ranking.onclick();
  const entries=reloaded.body.findAll('li');
  assert.match(entries[0].text,/01 Invitado 8:20/); assert.match(entries[1].text,/02 Invitado 7:30/);
  assert.doesNotMatch(reloaded.body.text,/99[.\s]?900/);
});

test('account flight history renders privately and never reuses guest-browser or previous account history',async()=>{
  let me = {configured:true,signedIn:true,name:'uno'};
  let fail = false, calls=0;
  const values = new Map([[key, JSON.stringify({history:[{time:200,score:987654,mode:'solo'}]})]]);
  const cloud={status:()=>me,profile:async()=>({}),ranking:async()=>({time:[],score:[],eternity:[]}),
    history:async()=>{calls++;if(fail)throw Error('offline');return [{time:2490,mode:'cloud',won:true,eternityDefeatedAt:2490,runReward:2200}];}};
  const view=boot(values,cloud);
  view.tabs.partidas.onclick(); await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls,1);
  assert.match(view.body.text,/Bitácora privada.*VICTORIA.*41:30.*Derrota de La Eternidad 41:30/);
  assert.doesNotMatch(view.body.text,/987\.654/);
  me={configured:true,signedIn:true,name:'dos'}; fail=true;
  view.events['neon:account'](); await new Promise(resolve=>setImmediate(resolve));
  assert.match(view.body.text,/No se pudo cargar/);
  assert.doesNotMatch(view.body.text,/VICTORIA|987\.654/);
});
