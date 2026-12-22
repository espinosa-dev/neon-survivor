'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const here = path.join(__dirname, '..', 'public', 'game');
const art = fs.readFileSync(path.join(here, 'pixel-art.js'), 'utf8');
const libs = ['world.js', 'enemies.js', 'ship-encounters.js', 'skills.js', 'suits.js', 'darkness.js', 'pilots.js','expeditions.js','expeditions-data.js'].map(file => fs.readFileSync(path.join(here, file), 'utf8'));
const game = fs.readFileSync(path.join(here, 'game.js'), 'utf8').replace(/\}\)\(\);\s*$/, `
window.__test={expEnter,expTick,expReturn,expVictory,expControl,expProps,enterEndless,nextWave,start,update,setPause,onPacket,updateLobby,actor,openLvl,attackPlayer,grantXp,choicesAfter,enterShip,killB,shipHit,primary,shipPlan:(...args)=>Ships.plan(...args),sendSnapshot,connect:connection=>{net=connection;},finalAI,makeEternityEcho,tickEchoBrood,tickEchoSummons,beginFinalAttack,tickFinalAttack,inWaveCover,finalDamage,paintBossHud,drawEnemyHealth,paintContext:()=>cx,hurt,finish,orbits,pickLv,pickRemote,lvUp,openPortal,enterRift,returnFromRift,movePlayer,syncPortalHint,activate,dmg,paintPortalMarker,
 get:()=>({expEncounter,expDefeatedAt,eternityDefeatedAt,endless,endlessWave,upgradeFor,shipCleared,RG,P,players,portal,arena,riftMode,finalStarted,riftWins,mainTime,T,wave,score,boss,E,G,B,EB,st,rewarding,pickSerial,opts,seed,riftPhase,world,cam,marker}),
 set:o=>{if('mainTime' in o)mainTime=o.mainTime;if('t' in o)T=o.t;if('portal' in o)portal=o.portal;if('waveT' in o)waveT=o.waveT;if('spawnT' in o)spawnT=o.spawnT;}
};})();`);
function setup({preview=true,galaxyId='asterion'}={}) {
    const draws = new Proxy({}, { get: (target, k) => target[k] || (() => { }), set: (t, k, v) => (t[k] = v, true) });
    const map = new Map(), reports = [], progress = [], listeners = {}; let starts = 0;
    function el(id) {
        if (map.has(id)) return map.get(id); const flags = new Set(), styles = {};
        const v = { dataset: {}, children: [], getContext: () => draws, getBoundingClientRect: () => ({ width: 1000, height: 620 }), style: styles, textContent: '', firstChild: { textContent: '' }, classList: { add: k => flags.add(k), remove: k => flags.delete(k), contains: k => flags.has(k), toggle: (k, on) => { if (on ?? !flags.has(k)) flags.add(k); else flags.delete(k) } }, setAttribute() { }, addEventListener() { }, close() { } };
        v.appendChild = () => {}; v.append = () => {}; if (id === 'gameCanvas') v.parentElement = el('game-surface'); map.set(id, v); return v;
    }
    const sandbox = {
        window: { NeonGalaxyAtlas: { selectedGalaxy:()=> galaxyId,canLaunchSolo:()=>true,isPreview:()=>preview }, NeonCampaign: { owner:()=> 'fixture-owner', rankCap:()=>10, effectiveRank:(g,p,id,n)=>n, completeRun:payload=>{progress.push(payload);return {unlockedGalaxy:true}} }, NeonCloud: { beginRun() { starts++ } }, NeonHangar: { settings: () => ({ sound: false, graphics: 'high', shake: false, controls: 'both' }), loadout: () => ({ skin: 'ion', hp: 2, dmg: 2, speed: 2, regen: 2, armor: 2, ability: 2 }), recordRun: r => reports.push(r) }, addEventListener: (k, fn) => listeners[k] = fn },
        document: { body: { dataset: { eternityStartSeconds: 1200 } }, getElementById: el, createElement: () => el(Symbol()), addEventListener: () => { } },
        requestAnimationFrame() { }, ResizeObserver: class { observe() { } }, performance: { now: () => 2000 }, setTimeout() { }, clearTimeout() { }, setInterval() { return 1 }, clearInterval() { },
        localStorage: { getItem() { return '0' }, setItem() { } }, URLSearchParams, location: { protocol: 'http:', hostname:'localhost', search:'', origin: 'http://localhost:3000' }, console
    };
    vm.createContext(sandbox); vm.runInContext(art, sandbox); libs.forEach(code => vm.runInContext(code, sandbox)); vm.runInContext(game, sandbox);
    return { g: sandbox.window.__test, listeners, skills: sandbox.window.NeonSkills, foes: sandbox.window.NeonEnemies, art: sandbox.window.NeonArt, world: sandbox.window.NeonWorld, el, reports, progress, starts: () => starts };
}


function crossPortal(g, player = 0) {
    const { portal, players } = g.get(); assert.equal(portal?.victory,true);
    g.set({t:portal.openedAt+2});
    Object.assign(players[player],{x:portal.x,y:portal.y});
    g.update(.016);
}

test('local co-op second pilot enters expedition destination; props take damage and return preserves coordinates',()=>{
    const {g}=setup();
    g.start('local',55);
    const state=g.get(),site=state.world.sites(55)[0];
    const first={x:state.players[0].x,y:state.players[0].y};
    Object.assign(state.players[1],{x:site.x,y:site.y});
    g.update(.016);
    const entered=g.get(); assert.ok(entered.expEncounter); assert.ok(entered.boss); assert.equal(entered.world.sites(55).length,7);
    const prop=g.expProps(entered.expEncounter)[0],before=prop.hp;
    entered.B.push({owner:0,x:prop.x-10,y:prop.y,vx:100,vy:0,r:3,life:5,d:10,pi:0,c:'#fff'});
    g.update(.016); assert.ok(prop.hp<before,'arena obstacle sustains damage');
    entered.boss.hp=0;g.update(.016);
    crossPortal(g,1);
    const result=g.get(); assert.equal(result.expEncounter,null); assert.equal(result.world.sites(55).length,7);
    assert.deepEqual({x:result.players[0].x,y:result.players[0].y},first);
    assert.ok(Math.hypot(result.players[1].x-site.x,result.players[1].y-site.y)<100);
});

for (const preview of [true,false]) test((preview?'preview':'campaign')+' solo final victory opens a portal, preserves same run, returns to endless waves',()=>{
    const {g,progress,starts}=setup({preview});
    g.start('solo',55);g.set({mainTime:preview?122:1201,spawnT:Infinity});
    g.update(.016);
    let s=g.get();assert.equal(s.expEncounter?.final,true);assert.ok(s.boss);
    const player=s.players[0], saved={...s.expEncounter.saved.players[0]},time=s.mainTime;
    s.boss.hp=0;g.update(.016);
    s=g.get();assert.ok(s.portal?.victory);assert.equal(s.expDefeatedAt,Math.floor(time));
    assert.equal(progress.length,preview?0:1);assert.equal(starts(),0);
    if(!preview){assert.equal(progress[0].galaxyId,'asterion');assert.equal(progress[0].finalBossDefeated,true)}
    crossPortal(g);
    s=g.get();assert.equal(s.expEncounter,null);assert.equal(s.endless,true);assert.equal(s.endlessWave,1);assert.equal(s.players[0],player);assert.ok(Math.hypot(player.x-saved.x,player.y-saved.y)<100);
    g.nextWave();g.nextWave();s=g.get();assert.equal(s.endlessWave,3);assert.equal(s.boss?.expeditionKind,'echo');assert.equal(progress.length,preview?0:1);
});

for(const galaxyId of ['kairon','asterion','thalass','velar','nox'])test(galaxyId+' ship weapon, one-time return and final endless progression',()=>{
 const {g,progress}=setup({preview:false,galaxyId});g.start('solo',123);
 let s=g.get(),site=s.world.sites(123).find(x=>x.type==='ship');Object.assign(s.players[0],{x:site.x,y:site.y});g.update(.016);s=g.get();
 assert.ok(s.expEncounter);assert.equal(s.expEncounter.site.id,site.id);assert.ok(s.boss.hp>0);
 s.boss.hp=0;g.update(.016);s=g.get();assert.equal(s.players[0].expeditionWeapon,site.spec.weapon.id);
 crossPortal(g);assert.equal(g.get().expEncounter,null);assert.ok(!g.get().world.sites(123).some(x=>x.id===site.id));
 g.set({mainTime:1201,spawnT:Infinity});g.update(.016);s=g.get();assert.ok(s.expEncounter?.final);s.boss.hp=0;g.update(.016);assert.equal(progress.length,1);assert.equal(progress[0].galaxyId,galaxyId);
 crossPortal(g);assert.ok(g.get().endless);assert.equal(g.get().players[0].expeditionWeapon,site.spec.weapon.id);
});
