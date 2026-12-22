'use strict';
// npm run test:browser -- [--preview]  (Node 22+ and Chrome or Edge)
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const { spawn } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const delay = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, label, ms = 8500) { const end = Date.now() + ms; let err; while (Date.now() < end) { try { const v = await fn(); if (v) return v } catch (e) { err = e } await delay(60) } throw Error('Timeout: ' + label + (err ? ' (' + err.message + ')' : '')) }
const apps = [process.env.CHROME_PATH, path.join(process.env.ProgramFiles || '', 'Google/Chrome/Application/chrome.exe'), path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application/msedge.exe'), '/usr/bin/google-chrome', '/usr/bin/chromium'];
const errors = [];
async function tab(port) {
    const target = await (await fetch('http://127.0.0.1:' + port + '/json/new?about:blank', { method: 'PUT' })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.addEventListener('open', ok, { once: true }); ws.addEventListener('error', no, { once: true }) });
    const calls = new Map(); let seq = 0;
    ws.addEventListener('message', ev => {
        const msg = JSON.parse(ev.data);
        if (msg.method === 'Runtime.exceptionThrown') { const d = msg.params.exceptionDetails; errors.push(d.exception?.description || d.text) }
        if (!msg.id) return;
        const got = calls.get(msg.id); if (!got) return; calls.delete(msg.id);
        if (msg.error) got.reject(Error(msg.error.message)); else got.resolve(msg.result)
    });
    function call(method, params = {}) {
        return new Promise((resolve, reject) => {
            const id = ++seq; calls.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
            const timer = setTimeout(() => { if (calls.delete(id)) reject(Error('CDP timeout: ' + method)) }, 6000); timer.unref()
        })
    }
    async function js(expression) { const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value }
    await call('Page.enable'); await call('Runtime.enable');
    return {
        close: () => ws.close(),
        async visit(url, ready="document.readyState==='complete' && !!window.NeonArt && !!document.querySelector('#localBtn')") { await call('Page.navigate', { url }); await until(() => js(ready), 'cargar vista') },
        async click(id) { await js("document.getElementById(" + JSON.stringify(id) + ").click()") },
        js,
        async motion(value) { await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]}) },
        async viewport(width, height) { await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }) },
        async key(code, down) { await call('Input.dispatchKeyEvent', { type: down ? 'rawKeyDown' : 'keyUp', code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code, windowsVirtualKeyCode: code === 'ArrowDown' ? 40 : code === 'ArrowUp' ? 38 : code === 'Space' ? 32 : code === 'Enter' ? 13 : code === 'Tab' ? 9 : code === 'ShiftRight' ? 16 : code.startsWith('Key') ? code.charCodeAt(3) : 0 }) },
        async shot(name) { const { data } = await call('Page.captureScreenshot', { format: 'png' }); await fs.writeFile(name, Buffer.from(data, 'base64')) }
    }
}
const cooling = (tab, slot) => tab.js('document.querySelectorAll(".neon-skill")[' + slot + '].classList.contains("is-cooling")');
const text = (tab, id) => tab.js("document.getElementById(" + JSON.stringify(id) + ").textContent");
const checkFavicon = tab => tab.js(`(() => {
    const link=document.querySelector('link[rel="icon"]');
    if (!link || link.type!=='image/svg+xml' || !link.href.endsWith('/favicon.svg')) return false;
    return new Promise(resolve => {
        const icon=new Image();
        icon.onload=()=>resolve(icon.naturalWidth>0 && icon.naturalWidth===icon.naturalHeight);
        icon.onerror=()=>resolve(false);
        icon.src=link.href;
    });
})()`);
const checkWordmark = tab => tab.js(`(() => {
    const title=document.querySelector('#gameLogo img');
    if (!title || title.alt!=='NEON SURVIVOR') return false;
    return title.decode().then(() => {
        if (title.naturalWidth/title.naturalHeight<2.65) return false;
        if (location.protocol==='file:') return true;
        const c=document.createElement('canvas'); c.width=328; c.height=118;
        const r=c.getContext('2d',{willReadFrequently:true});r.drawImage(title,0,0,c.width,c.height);
        const pixels=r.getImageData(0,0,c.width,c.height).data;
        let pale=0,aqua=0,clear=0;
        for(let i=0;i<pixels.length;i+=4){
            const [red,green,blue,a]=pixels.subarray(i,i+4);
            if(a<10)clear++;
            if(a>200&&red>175&&green>195&&blue>195)pale++;
            if(a>200&&red<100&&green>205&&blue>140)aqua++;
        }
        return title.naturalWidth/title.naturalHeight>2.65 && pale>1200 && aqua>2300 && clear>6500;
    }).catch(()=>false);
})()`);
async function acquireFirst(tab, pick = tab, inspect) {

    await tab.js("window.__smokeLevel()");
    await until(() => tab.js("!document.querySelector('#lvlMenu').classList.contains('hidden')"), 'primera mejora por XP', 40000);
    const local = (await text(tab,'runMode')) === 'COOPERATIVO LOCAL';
    assert.equal(await tab.js("document.querySelectorAll('#lvlMenu .choice-row').length"), local ? 6 : 3);
    if (pick !== tab) await until(() => pick.js("document.querySelectorAll('#lvlMenu .choice-row').length===3 && !document.querySelector('#lvlMenu').classList.contains('hidden')"), 'cartas del invitado sin esperar al anfitrión');
    if (inspect) await inspect(tab);
    assert.ok(await tab.js("!!document.querySelector('#lvlMenu .choice-row:first-child [aria-hidden=true] img')"), 'primera elección con icono local');
    await tab.key('Digit1', true); await tab.key('Digit1', false);
    if (pick !== tab || local) {
        await until(() => pick.js("document.querySelectorAll('#lvlMenu .choice-row').length===3 && !document.querySelector('#lvlMenu').classList.contains('hidden')"), 'mejora individual del segundo piloto');
        await pick.key(local ? 'Digit7' : 'Digit1', true); await pick.key(local ? 'Digit7' : 'Digit1', false);
    }
    for (const client of new Set([tab,pick])) await until(() => client.js("document.querySelector('#lvlMenu').classList.contains('hidden') && !document.querySelector('.neon-skill').classList.contains('is-empty')"), 'habilidad adjudicada');
}
async function main() {
    const exe = apps.find(p => p && existsSync(p)); if (!exe) throw Error('Chrome/Edge no encontrado. Define CHROME_PATH.');
    const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'neon-smoke-')); let browser, server; const tabs = [];
    try {
        const original = path.join(__dirname, '..'), fixture = path.join(profile, 'game-fixture');
        await fs.cp(path.join(original, 'public'), path.join(fixture, 'public'), { recursive: true });
        await fs.cp(path.join(original, 'server'), path.join(fixture, 'server'), { recursive: true });
        const artBefore=process.env.NEON_ANDROMEDA_ART_BEFORE;
        if(artBefore) for(const asset of ['andromeda-world.js','andromeda-objects.js','andromeda-combat.js'])
            await fs.copyFile(path.join(artBefore,asset),path.join(fixture,'public','game',asset));
        const gameFile = path.join(fixture, 'public', 'game', 'game.js');
        const game = (await fs.readFile(gameFile,'utf8')).replace(/\}\)\(\);\s*$/, "window.__smokeWaveRift = action => {\n    const p=players[0], drawNow=()=>{paused=true;centerCam(true);draw();fr=0;hud()};\n    if(action==='warning'){ mainTime=600;tickWaveRift();drawNow(); }\n    if(action==='active'){ mainTime=605;tickWaveRift();drawNow(); }\n    if(action==='clear'){ for(let i=E.length-1;i>=0;i--)if(WaveRift.spec(E[i].t)){dmg(E[i],1e6,p);killE(i);} tickWaveRift(); }\n    return {phase:waveRift.phase, remaining:WaveRift.count(E), ordinary:E.filter(e=>!WaveRift.spec(e.t)&&e.hp>0).length,\n        choices:[...pendingChoices.values()].map(q=>q.options.length), crewLooks:players.map(a=>[a.pilotClass,a.pilotLook?.outfit]), damage:p.dmg, baseDamage:p.baseStats.dmg, pierce:p.pierce };\n};" + '})();');
        const visualGame=game.replace(/\}\)\(\);\s*$/, "window.__smokeCartographer = op => { const paint=()=>{paused=true;refreshLayers();centerCam(true);draw();fr=0;hud();}; if(op==='start'){start('solo',17);const site=World.cartographerSite(seed), o=World.objectAt(site.gx,site.gy,seed);P.x=o.x-50;P.y=o.y+22;spawnT=Infinity; mainTime=240; for(let i=0;i<7;i++)update(.1); } else {for(let i=0;i<13;i++)update(.1);} paint(); return {chart:world.navigationTarget(seed)?.name||null, xp:P.xp, hp:P.hp, score, hint:document.getElementById('chartRoute').textContent};};" + '})();').replace(/\}\)\(\);\s*$/, "window.__smokeCelestialArt = (type, taking=false) => { start('solo',123); const o=type==='wormhole'?World.objectAt(2,1,seed):type==='sun'?World.objectAt(-3,-2,seed):world.points({x:-500,y:-500},1000,1000,seed).find(q=>q.type==='satellite'); if(o?.type!==type)return null; P.x=o.x-(taking?47:108);P.y=o.y+(taking?23:36);spawnT=Infinity;paused=true; T=8.42;mainTime=125; if(taking){for(let i=0;i<11;i++)world.tick(.1,seed,players);world.tick(.016,seed,players);} refreshLayers();centerCam(true);draw();fr=0;hud();return {type:o.type,reach:o.reach};};" + '})();').replace(/\}\)\(\);\s*$/, "window.__smokeEnemyHealth = () => { start('solo',23); const p=actor(); p.xp=6;p.hp=p.max-20; score=1123456; E=[];G=[]; B=[]; EB=[]; spawnT=Infinity; const drone={...Foes.stats('drone',1,0),x:p.x+86,y:p.y-45,t:'drone',ph:0}; E.push(drone); const original=cx.fillRect, seen=[]; let draws=0;cx.fillRect=function(...args){if(this.fillStyle===drone.c.toLowerCase() && args[3]===2 && args[0]===Math.round(drone.x-Math.max(14,Math.min(92,Math.round(drone.r*2)))/2) && Math.abs(args[1]-Math.round(drone.y-Math.max(15,drone.r*1.48)-8))<=2)draws++;return original.apply(this,args);}; try{paused=true;centerCam(true);draw(); seen.push(draws); dmg(drone,2.2,p);draw(); seen.push(draws); } finally{cx.fillRect=original;} refreshLayers();fr=0;hud();return {seen,hp:drone.hp,max:drone.max,xp:p.xp};};" + '})();').replace(/\}\)\(\);\s*$/, "\nwindow.__smokeVisual = (scene, outfit='default', direction=0) => {\n    start(scene==='crew'?'local':'solo', 23);\n    const p=players[0]; p.suit=window.NeonSuits.fullSet(outfit); p.skin=outfit; p.aim=direction;\n    T=2.1; E=[]; G=[]; PK=[]; B=[]; EB=[];\n    if (scene==='crew') {\n        players[1].suit=window.NeonSuits.fullSet('thor');\n        players[1].skin='thor'; players[1].x=p.x+100; players[1].aim=Math.PI;\n        G.push({x:p.x-30,y:p.y+64,v:2},{x:p.x+24,y:p.y+76,v:2});\n        PK.push({x:p.x+172,y:p.y+44});\n    } else if (['ton618','betelgeuse','sagittarius'].includes(scene)) {\n        const site = World.celestialSites(seed).find(site=>site.type===scene);\n        const object = World.objectAt(site.gx,site.gy,seed);\n        p.x=object.x-230; p.y=object.y+64;\n        G.push({x:p.x+34,y:p.y+46,v:2},{x:p.x-42,y:p.y-47,v:1});\n        PK.push({x:p.x-80,y:p.y+60});\n        if(vw<600) p.x=object.x-Math.max(150,Math.floor(vw*.42));\n        $('levelBanner').classList.remove('show');\n    } else if (scene==='darkness') {\n        const site = World.celestialSites(seed).find(site=>site.type==='ton618');\n        const object = World.objectAt(site.gx,site.gy,seed);\n        p.x=object.x; p.y=object.y; update(1/60);\n        if(boss) { boss.x=p.x+145;boss.y=p.y-95; }\n    } else if (scene==='eternity') {\n        mainTime=Foes.vulnerableAt; startFinal(); p.x=80;p.y=120;\n        boss.x=-125; boss.y=-44; boss.t=5; update(0); boss.special=null;\n    }\n    paused=true;centerCam(true);draw();fr=0;hud();\n    return {size:PILOT_DRAW_SIZE,radius:p.r,gear:players.map(visiblePilotGear),boss:boss?.nm||''};\n};" + '})();');
        assert.match(game, /\}\)\(\);\s*$/);
        const andromedaControl = `window.__smokeAndromeda = (op,x,y) => {
            if(op==='focus-enemy'){
                const [id,wx,wy]=x;
                const captureTime=2.4;
                P.x=wx;P.y=wy;P.inv=4;P.shoot=3;clearFlight(P);centerCam(true);
                E=[];B=[];EB=[];G=[];PK=[];spawnT=999;boss=null;
                for(let i=0;i<2;i++){
                    spawn(id,P);const foe=E.at(-1);
                    foe.x=P.x-125+i*250;foe.y=P.y-58-i*15;foe.andromedaDelay=-1;resolveBattle(foe);
                }
                if(id==='quartz'){spawn(id,P);const foe=E.at(-1);foe.x=P.x+52;foe.y=P.y+77;foe.ph=1.6;dmg(foe,foe.hp,P);killE(E.length-1);}
                for(let n=0;n<16;n++)update(1/60);
                bn(andCombat().catalog[id].name.toUpperCase()); T=captureTime; paused=true;centerCam(true);draw();fr=0;hud();
                return {enemy:id,enemies:E.length,shots:EB.length};
            }
            if(op==='focus-mini'){
                const [id,wx,wy]=x;
                P.x=wx;P.y=wy;P.inv=8;clearFlight(P);centerCam(true);
                E=[];B=[];EB=[];G=[];PK=[];boss=null;spawnT=999;expeditionMinis.clear();
                const mini=deployAndromedaMini(P,true);
                if(!mini || mini.t!==id) return {wrong:mini?.t,expected:id};
                mini.x=P.x-100;mini.y=P.y-96;mini.atk=0;
                for(let n=0;n<36;n++)update(1/60);
                paused=true;$('levelBanner').classList.remove('show');centerCam(true);draw();fr=0;hud();
                return {enemy:mini.t,hp:mini.hp,warning:!!mini.warning,shots:EB.length};
            }
            if(op==='focus-prism'){
                const phase=x; P.x=205;P.y=205;P.inv=10;clearFlight(P);
                E=[];B=[];EB=[];G=[];PK=[];boss=null;spawnT=999;
                mainTime=120;update(0);boss.x=P.x-70;boss.y=P.y-140;
                boss.hp=boss.max*[1,1,.6,.28][phase];boss.atk=0;if(phase===3)boss.sequence=1;
                update(1/60);if(phase!==1){update(phase===3?.67:.88);update(.11);}
                paused=true;$('levelBanner').classList.remove('show');centerCam(true);draw();fr=0;hud();
                return {phase:boss.phase,signal:!!(boss.beam||boss.warning),shots:EB.length};
            }
            if(op==='art-start'){
                start('solo',46049); paused=true; return {seed,galaxy};
            }
            if(op==='focus-terrain'){
                const [gx,gy]=x, site=World.objectAt(gx,gy,seed);
                if(!site)return null;
                P.x=site.x-120;P.y=site.y+58;clearFlight(P);resolveBattle(P);
                P.hp=P.max;P.inv=8;E=[];B=[];EB=[];G=[];PK=[];spawnT=999;boss=null;
                paused=true;T=2.4;$('levelBanner').classList.remove('show');centerCam(true);draw();fr=0;hud();
                return {type:site.type,sector};
            }
            if(op==='focus-object'){
                const sites=andromedaObjects?.nearby(140,140,6000)||[];
                const site=sites.find(p=>p.type===x && p.id.startsWith('0:0:')) || sites.find(p=>p.type===x);
                if(!site)return {known:sites.slice(0,20).map(p=>p.type)};
                P.x=site.x-145;P.y=site.y+68;clearFlight(P);resolveBattle(P);
                P.hp=100;P.inv=8;E=[];B=[];EB=[];G=[];PK=[];spawnT=999;boss=null;
                paused=true;$('levelBanner').classList.remove('show');centerCam(true);draw();fr=0;hud();
                return {name:site.name,x:site.x,y:site.y,r:site.r,slow:andromedaObjects.speedFactor?.(site.x,site.y,P.r)};
            }
            if(op==='object-effect'){
                const sites=andromedaObjects.nearby(140,140,6000);
                const site=sites.find(p=>p.type===x && p.id.startsWith('0:0:')) || sites.find(p=>p.type===x);
                P.x=site.x;P.y=site.y;P.inv=0;P.armor=0;P.hp=P.max;clearFlight(P);
                const before={hp:P.hp,x:P.x,y:P.y,xp:P.xp};
                for(let n=0;n<150 && st==='playing';n++)update(1/60);
                centerCam(true);draw();fr=0;hud();
                return {before,after:{hp:P.hp,x:P.x,y:P.y,xp:P.xp,level:P.lvl},stage:st};
            }
            if (op==='sector') { P.x=x; P.y=y; clearFlight(P); centerCam(true); }
            if(op==='cross-border'){
                P.x=-470;P.y=1180;clearFlight(P); E=[];B=[];EB=[];spawnT=999; P.inv=10; P.dash=0;paused=false;
                centerCam(true);return {x:P.x,sector};
            }
            if (op==='boss') { mainTime=practiceGalaxy?120:finalStart; update(0); }
            if (op==='milky-victory') { mainTime=Foes.vulnerableAt; startFinal(); exposeEternity(boss); dmg(boss,boss.hp,actor()); }
            if (op==='win') { boss.hp=0; update(0); }
            return {galaxy,practiceGalaxy,sector,foes:E.map(e=>e.t),shots:P.combat.shotsFired,x:P.x,y:P.y,pilot:P.pilotClass,maxHp:P.max,slots:P.slots.map(s=>s?.ids),weapon:pilotGunName(P),boss:!!boss?.prism,st,time:mainTime};
        };`;
        await fs.writeFile(gameFile, visualGame.replace(/\}\)\(\);\s*$/, andromedaControl + '})();').replace(/\}\)\(\);\s*$/, "window.__smokePilots = () => { players.forEach(p => {p.hp=35;}); const medic=players[0]; const pick=medic.slots.findIndex(q=>q?.ids.includes('mend')); const used=activate(medic,pick); return {used,values:players.map(p=>({id:p.pilotClass,hp:p.hp,max:p.max,slots:p.slots.map(q=>q?.ids||[])}))}; }; window.__smokeCrew = count => { if (!net || net.transport !== 'cloud') { net = { code:'ABCDEF', isHost:true, transport:'cloud', slot:0, send(){} }; $('netLobby').showModal(); showCode(); } const seats = Array.from({ length: count }, (_,slot) => ({ slot, name:'tripulante_' + slot, loadout:{ skin:['default','ion','void','solar'][slot] } })); updateLobby({seats}); }; window.__smokeFlight = op => { const p=actor()||P; if(op==='filter'){ return p.skillExclusions; } if(op==='injure'){mainTime=300;dmg({hp:80},100,p);p.inv=0;p.armor=0;hurt(p,14);return;} if(op==='ton'){const hole=Array.from({length:19*19},(_,i)=>World.objectAt(i%19-9,Math.floor(i/19)-9,seed)).find(o=>o?.type==='ton618');p.x=hole.x;p.y=hole.y;update(1/60);return { st, paused, dark: !!Dark, boss: boss?.nm, area: riftMode, coords:[p.x,p.y,hole.x,hole.y], hp:p.hp, pick:opts.map(o=>o.n) };} if(op==='win'){dmg(boss,boss.hp,p);update(1/60);return;} }; window.__smokeLevel = () => { if (st !== 'playing' || guests()) return; for (const p of players) p.xp = p.next; choicesAfter(); }; window.__smokeSplit = far => { if(mode!=='local')return; players[1].x=players[0].x+(far?1400:35); players[1].y=players[0].y; }; window.__smokeLeap = () => { if (st !== 'playing' || guests()) return; mainTime = finalStart; startFinal(); for (const p of players) { p.inv = p.armor = p.regen = 0; p.hp = p.max; } boss.leapIn = 0; boss.shot = boss.summon = 90; }; window.__smokeKit = op => { const p = actor() || P; if(op==='balance'){p.hp=p.max-45; p.xp=19; p.lvl=1; spawnT=Infinity; fr=0;hud(); p.lvl=2; for(let n=0;n<100;n++){ openLvl(false,p); if(opts.some(o=>o.iconId==='xp')&&opts.some(o=>o.iconId==='medkit'))break; } return opts.map(o=>o.iconId); } if (op === 'auto') { p.autoSkill=true; spawnT=Infinity; for(const slot of p.slots) if(slot) { slot.left=slot.total=99; if(slot.timers) for(const [i,timer] of Object.values(slot.timers).entries()) timer.left=timer.total=99-i*12; } paused=false; fr=0; hud(); return; } if (op === 'setup') { Skills.acquire(p.slots,'dash',0); Skills.acquire(p.slots,'nova',1); Skills.acquire(p.slots,'aegis',2); Skills.acquire(p.slots,'rail',3); openLvl(true,p); return; } if (op === 'second') { openLvl(true,p); return; } if (op === 'score') { mainTime = finalStart + 13; startFinal(); boss.x = -122; boss.y = -62; boss.t = 4; p.x = 75; p.y = 95; p.weapon = Object.values(Ships.variants)[0].weapon; dmg(boss,1842,p); boss.flash=0; bn('ONDA EXPANSIVA · CÚBRETE TRAS UN PILAR'); makeEternityEcho('herald',boss); const wave = boss.special = beginFinalAttack(boss,p,{index:0},'wave'); wave.left=0; wave.r=235; paused=true; centerCam(true); draw(); fr=0; hud(); return; } if (op === 'expose') { mainTime = Foes.vulnerableAt; boss.recovery = 90; boss.summon = 90; boss.special = null; update(0); dmg(boss,22500,p); fr=0; hud(); return; } if (op === 'win') { dmg(boss,30000,p); if(portal?.victory){enterEndless();finish(false);} return; } if (op === 'finish') { finish(false); return; } return p.slots.map(x => x?.ids ?? []); }; window.__smokeUpgradeArt = goingMax => { const p = actor() || P; Skills.acquire(p.slots,'vortex',0); const slot = p.slots.find(s => s?.ids.includes('vortex')); slot.ranks.vortex = goingMax ? 3 : 1; p.lvl = goingMax ? 12 : 4; mainTime = goingMax ? 142 : 49; paintClock(); st = 'levelup'; showUpgrade([skillRewards.vortex.rank, UPS[4], UPS[0]],false,() => {},p); }; window.__smokeHostPaint = () => { if (!hosting()) return; centerCam(false); draw(); hud(); };})();"));
        // Fixture-only entry points for genuine flight captures of all new galaxies.
        if(process.env.NEON_EXPEDITION_TEST){
            const source=await fs.readFile(gameFile,'utf8');
            const fixtureCode=`
window.__smokeExpedition=(scene)=>{
    start('solo',123);
    const p=players[0],a=expedition();if(!a)return null;spawnT=Infinity;mainTime=80;T=4;
    if(scene==='flight'){p.x=420;p.y=380;E=[];for(let i=0;i<8;i++){const id=a.enemies[i].id,stats=expCombat.stats(id,3,200),q=i*TAU/8;E.push({...stats,x:p.x+Math.cos(q)*145,y:p.y+Math.sin(q)*125,t:id,ph:i,cd:0,hit:0});}const m=expCombat.createMini(a.minibosses[0].id,p.x+215,p.y-150,1);E.push(m);G.push({x:p.x-30,y:p.y+60,v:8});}
    if(scene==='final'||scene==='portal'){mainTime=120;expEnter(null,true);p.x=75;p.y=115;expCombat.tickBoss(boss,active(),3,expControl());if(scene==='portal'){boss.hp=0;update(.016);T=portal.openedAt+1.5;}}
    if(scene==='ship'){const site=world.sites(seed).find(s=>s.type==='ship');expEnter(site);p.x=75;p.y=115;}
    if(scene!=='portal')$('levelBanner').classList.remove('show');
    paused=true;centerCam(true);draw();fr=0;hud();
    return {galaxy,preview:practiceGalaxy,foes:E.length,boss:boss?.nm||null,portal:!!portal?.victory,kind:expEncounter?.site?.type||null};
};`;
            await fs.writeFile(gameFile,source.replace(/\}\)\(\);\s*$/,fixtureCode+'})();'));
        }
        server = spawn(process.execPath, ['server/lan.cjs'], { cwd: fixture, env: { ...process.env, PORT: '0', HOST: '127.0.0.1' }, windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] });
        let captured = ''; server.stdout.on('data', d => captured += d.toString());
        const serverPort = await until(() => captured.match(/localhost:(\d+)/)?.[1], 'arranque del servidor');
        browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--disable-background-networking', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--window-size=1240,805', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
        const port = await until(async () => (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0], 'arranque de Chrome');
        const h = await tab(port); tabs.push(h);

        if (process.env.NEON_CREW_PREVIEW) {
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            for (const width of [1240, 360]) {
                await h.viewport(width, 800);
                for (const count of [1, 2, 4, 3]) {
                    await h.js('window.__smokeCrew(' + count + ')');
                    const info = await h.js(`(() => {
                        const board = document.querySelector('#roomSlots');
                        const tl = [...board.children];
                        return { names: tl.map(t=>t.querySelector('.room-pilot-name').textContent),
                          waiting: tl.filter(t=>t.classList.contains('is-waiting')).length,
                          faded: tl.length===4 && tl.filter(t=>t.classList.contains('is-waiting')).every(t=>getComputedStyle(t.querySelector('canvas')).filter.includes('grayscale')),
                          pixels: tl.every(t=>{const c=t.querySelector('canvas');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3 && v>0)}),
                          over: board.scrollWidth-board.clientWidth,
                          canLaunch: !document.querySelector('#netLaunch').disabled };
                    })()`);
                    assert.deepEqual(info.names, Array.from({length:4},(_,i)=>i<count?'tripulante_'+i:'Esperando piloto'));
                    assert.equal(info.waiting, 4-count);
                    assert.ok(info.faded && info.pixels && info.over <= 1);
                    assert.equal(info.canLaunch, count>=2);
                }
            }
            console.log('OK: cuatro plazas online, espera gris, retratos, entrada/salida y 360/1240 px.');
            return;
        }



        if (process.env.NEON_UPGRADE_ART_TEST) {
            await h.viewport(780,620);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.click('startBtn');
            await h.js('window.__smokeUpgradeArt(false)');
            await h.key('Tab', true); await h.key('Tab', false);
            const values = () => h.js(`(() => {
                const rows = [...document.querySelectorAll('#lvlMenu .choice-row')];
                return {ready:rows.every(r => r.querySelector('img')?.naturalWidth===32), distinct:new Set(rows.map(r=>r.querySelector('img')?.src)).size,
                    tags:rows.map(r=>r.querySelector('.choice-rank')?.textContent ?? ''),
                    edge:rows.map(r=>getComputedStyle(r).borderTopColor),
                    highlight:getComputedStyle(rows.find(r=>r.matches(':focus-visible')) || rows[0]).outlineColor,
                    recommendation:document.querySelector('#lvlMenu').textContent.includes('Favorable con'),
                    inside:rows.every(r=>{const box=r.getBoundingClientRect();return box.left >= 0 && box.right <= innerWidth;})};
            })()`);
            await until(async()=> (await values()).ready,'carga de sprites de mejoras');
            let view=await values();
            assert.equal(view.distinct,3); assert.equal(view.recommendation,false);
            assert.deepEqual(view.tags,['SUBE A NIVEL 2','','']);
            assert.equal(view.highlight,'rgb(139, 255, 246)'); assert.ok(!view.edge.includes('rgb(255, 210, 107)'));
            await h.viewport(380,640);
            await h.js('window.__smokeUpgradeArt(true)');
            await until(async()=> (await values()).ready,'carga de sprites de nivel máximo');
            view=await values();
            assert.deepEqual(view.tags,['NIVEL MÁXIMO','','']);
            assert.equal(view.edge[0],'rgb(255, 210, 107)'); assert.ok(!view.edge.slice(1).includes(view.edge[0]));
            assert.ok(view.inside);
            if (process.env.NEON_UPGRADE_ART_SHOT) {
                await h.viewport(780,620);
                await h.shot(process.env.NEON_UPGRADE_ART_SHOT);
            }
            assert.deepEqual(errors,[]);
            console.log('OK: sprites distintos, rango visible, borde dorado solo en máximo, sin sugerencias.');
            return;
        }


        // Shop: previews never mutate balance, purchases are centralized, and hero sets persist.


        if (process.env.NEON_ANDROMEDA_ART_SHOT) {
            const prefix=process.env.NEON_ANDROMEDA_ART_SHOT;
            await h.viewport(1200,820);
            await h.visit('http://127.0.0.1:' + serverPort + '/?andromeda-test=1');
            await h.click('galaxyNext');
            const started=await h.js('window.__smokeAndromeda("art-start")');
            assert.deepEqual(started,{seed:46049,galaxy:'andromeda'});
            for(const type of ['asteroid','wormhole','star','relic','poison-gas']){
                const result=await h.js('window.__smokeAndromeda("focus-object",'+JSON.stringify(type)+')');
                assert.ok(result.name, JSON.stringify(result)); await h.shot(prefix+'-'+type+'.png');
            }
            for(const scene of [[1,0,'cuarzo'],[-2,1,'magnetico'],[1,-2,'ionizado'],[-2,-2,'prismatico']]){
                const result=await h.js('window.__smokeAndromeda("focus-terrain",'+ JSON.stringify(scene)+')');
                assert.ok(result?.type);await h.shot(prefix+'-terreno-'+scene[2]+'.png');
            }
            await h.viewport(880,700);
            for(const scene of [['quartz',150,150],['lodestone',-1100,1100],['ionwasp',1100,-1100],['mirrorkite',-1100,-1100]]){
                const result=await h.js('window.__smokeAndromeda("focus-enemy",'+ JSON.stringify(scene)+')');
                assert.ok(result.enemies>=2);await h.shot(prefix+'-'+scene[0]+'.png');
            }
            for(const scene of [['magnetic-warden',-1100,1100],['ion-nest',1100,-1100]]){
                const result=await h.js('window.__smokeAndromeda("focus-mini",'+JSON.stringify(scene)+')');
                assert.equal(result.enemy,scene[0]);await h.shot(prefix+'-'+scene[0]+'.png');
            }
            await h.js('window.__smokeAndromeda("focus-prism",1)');
            await h.shot(prefix+'-prisma.png');
            assert.deepEqual(errors,[]);
            console.log('OK: fixed-seed Andrómeda sprite comparison from the game renderer.');
            return;
        }

        if (process.env.NEON_ANDROMEDA_OBJECT_TEST) {
            const prefix=process.env.NEON_ANDROMEDA_OBJECT_SHOT;
            await h.viewport(1200,820);
            await h.visit('http://127.0.0.1:' + serverPort + '/?andromeda-test=1');
            await h.click('galaxyNext');await h.click('startBtn');
            for(const type of ['asteroid','wormhole','star','relic','poison-gas']){
                const result=await h.js('window.__smokeAndromeda("focus-object",'+JSON.stringify(type)+')');
                assert.ok(result.name, JSON.stringify(result));
                if(type==='poison-gas')assert.ok(result.slow<1,'se reduce la velocidad');
                if(prefix)await h.shot(prefix+'-'+type+'.png');
            }
            const gas=await h.js('window.__smokeAndromeda("object-effect","poison-gas")');
            assert.ok(gas.after.hp<gas.before.hp,'el gas quita vida en el vuelo real');
            if(prefix)await h.shot(prefix+'-veneno-activo.png');
            const trip=await h.js('window.__smokeAndromeda("object-effect","wormhole")');
            assert.ok(Math.hypot(trip.after.x-trip.before.x,trip.after.y-trip.before.y)>160,'el agujero enlaza otra región del mapa');
            assert.deepEqual(errors,[]);
            console.log('OK: cinco objetos de Andrómeda, frenado y daño del gas y tránsito enlazado.');
            return;
        }

        if (process.env.NEON_ANDROMEDA_COMBAT_SHOT) {
            const base=process.env.NEON_ANDROMEDA_COMBAT_SHOT;
            await h.viewport(880,700);
            await h.visit('http://127.0.0.1:' + serverPort + '/?andromeda-test=1');
            await h.click('galaxyNext');await h.click('startBtn');
            for(const scene of [['quartz',150,150],['lodestone',-1100,1100],['ionwasp',1100,-1100],['mirrorkite',-1100,-1100]]){
                const result=await h.js('window.__smokeAndromeda("focus-enemy",'+ JSON.stringify(scene)+')');
                assert.ok(result.enemies>=2);
                if(scene[0]!=='quartz')assert.ok(result.shots>0);
                await h.shot(base+'-'+scene[0]+'.png');
            }
            for(const scene of [['magnetic-warden',-1100,1100],['ion-nest',1100,-1100]]){
                const result=await h.js('window.__smokeAndromeda("focus-mini",'+JSON.stringify(scene)+')');
                assert.equal(result.enemy,scene[0]);assert.ok(result.hp>0);
                await h.shot(base+'-'+scene[0]+'.png');
            }
            for(const phase of [1,2,3]){
                const result=await h.js('window.__smokeAndromeda("focus-prism",'+phase+')');
                assert.equal(result.phase,phase);
                assert.ok(result.signal || result.shots>0);
                await h.shot(base+'-prisma-'+phase+'.png');
            }
            assert.deepEqual(errors,[]);
            console.log('OK: close-ups of four enemies plus shards, both minibosses and the three Prism phases, drawn by the game.');
            return;
        }

        if (process.env.NEON_ANDROMEDA_TEST) {
            const url='http://127.0.0.1:' + serverPort + '/', shot=process.env.NEON_ANDROMEDA_SHOT;
            await h.viewport(1360,890);
            await h.visit(url);
            await h.click('galaxyNext');
            assert.equal(await h.js("document.getElementById('startBtn').disabled"),true,'enlace normal sin acceso anticipado');
            await h.visit(url+'?andromeda-test=1');
            await h.click('galaxyNext');
            assert.equal(await h.js("document.getElementById('startBtn').disabled"),false,'solo desde previa local');
            for(const id of ['localBtn','networkBtn']) assert.equal(await h.js(`document.getElementById('${id}').disabled`),true);
            await h.click('startBtn');
            const inspect=op=>h.js('window.__smokeAndromeda('+JSON.stringify(op)+')');
            await until(async()=>{const q=await inspect();return q.galaxy==='andromeda' && q.practiceGalaxy && q.foes.includes('quartz') && q.shots>0;},'vuelo real, depredadores de cuarzo y disparos');
            assert.match((await inspect()).weapon,/Cuarzo/i);
            assert.match(await text(h,'district'),/Mar de Cristal/i);
            if(shot) await h.shot(shot+'-cristal.png');
            if (process.env.NEON_ANDROMEDA_CROSS_SHOT) {
                const border=await inspect('cross-border');
                await h.key('KeyD',true);
                try {
                    await until(async()=> (await inspect()).x>=-65, 'vuelo real hasta la frontera',12000);
                    await h.shot(process.env.NEON_ANDROMEDA_CROSS_SHOT+'-mezcla.png');
                    await until(async()=> (await inspect()).x>=420,'cruce completo a Mar de Cristal',12000);
                    await h.shot(process.env.NEON_ANDROMEDA_CROSS_SHOT+'-salida.png');
                } finally {await h.key('KeyD',false);}
                console.log('OK: frontera recorrida con controles de vuelo.');
            }
            const sectors=[[-1000,1000,'Magnético','magnetico'],[1000,-1000,'Ionizada','ionizada'],[-1000,-1000,'Prismática','prismatica']];
            for(const [x,y,label,slug] of sectors){
                await h.js(`window.__smokeAndromeda('sector',${x},${y})`);
                assert.match(await text(h,'district'),new RegExp(label,'i'));
                if(shot)await h.shot(shot+'-'+slug+'.png');
            }
            assert.equal((await inspect('boss')).boss,true);
            assert.match(await text(h,'bossName'),/Prisma Viviente/i);
            if(shot)await h.shot(shot+'-prisma.png');
            assert.equal((await inspect('win')).st,'ended');
            assert.match(await text(h,'endText'),/no modifica el historial/);
            assert.equal(await h.js("window.NeonCampaign.ownsPilot('refractor')"),false,'la previa no concede pilotos');
            assert.equal(await h.js("window.NeonCampaign.isUnlocked('andromeda')"),false,'la previa no abre campaña');
            await h.visit(url);
            await h.click('startBtn');
            assert.equal((await inspect('milky-victory')).st,'ended');
            assert.equal(await h.js("window.NeonCampaign.isUnlocked('andromeda')"),true,'victoria contra La Eternidad');
            await h.click('menuBtn');
            await h.click('galaxyNext');
            assert.equal(await h.js('window.NeonGalaxyAtlas.canLaunchSolo()'),true,'la victoria desbloquea la campaña en el flujo normal');
            await h.click('startBtn');
            assert.equal((await inspect()).practiceGalaxy,false);
            assert.equal((await inspect('boss')).boss,true);
            assert.equal((await inspect('win')).st,'ended');
            assert.equal(await h.js("window.NeonCampaign.ownsPilot('refractor')"),true,'victoria en campaña desbloquea el piloto');
            await h.click('menuBtn');
            assert.equal(await h.js("window.NeonCampaign.equipPilot('refractor')"),true);
            const fit=await h.js("window.NeonCampaign.buyTraining('andromeda','refractor','hp',0)");
            assert.equal(fit.rank,1);
            await h.click('startBtn');
            const upgraded=await inspect();
            assert.equal(upgraded.pilot,'refractor');
            assert.ok(upgraded.maxHp>0);
            await h.visit(url+'?andromeda-test=1&pilot=refractor');
            await h.click('galaxyNext'); await h.click('startBtn');
            await until(async()=>{const q=await inspect();return q.pilot==='refractor' && q.shots>0;},'vuelo del piloto Refractor');
            assert.ok((await inspect()).slots.flat().includes('refractor_pulse'));
            if(shot) await h.shot(shot+'-refractor.png');
            assert.deepEqual(errors,[]);
            console.log('OK: Andrómeda abre solo en previa, combate jugable, cuatro biomas, jefe e aislamiento de recompensas.');
            return;
        }

        if(process.env.NEON_EXPEDITION_TEST){
            await h.viewport(1360,890);const dir=process.env.NEON_EXPEDITION_SHOT_DIR;
            if(dir)await fs.mkdir(dir,{recursive:true});
            const ids=['kairon','asterion','thalass','velar','nox'];
            for(const id of ids){
                await h.visit('http://127.0.0.1:'+serverPort+'/?expedition-test='+id);
                assert.equal(await h.js("window.NeonGalaxyAtlas.selectedGalaxy()"),id);
                assert.equal(await h.js("window.NeonGalaxyAtlas.canLaunchSolo()"),true);
                await h.click('galaxyMapsBtn');
                assert.equal(await h.js("document.querySelectorAll('.galaxy-map-choice').length"),7);
                assert.equal(await h.js("document.querySelectorAll('.galaxy-region canvas').length"),4);
                if(dir)await h.shot(path.join(dir,id+'-atlas.png'));
                await h.click('playHomeBtn');
                for(const scene of ['flight','final','ship','portal']){
                    const state=await h.js("window.__smokeExpedition("+JSON.stringify(scene)+")");
                    assert.equal(state.galaxy,id);assert.equal(state.preview,true);
                    assert.ok(/^[-]?\d+ : [-]?\d+$/.test(await text(h,'sectorXY')),'coordenadas de cuadrante válidas');
                    if(scene==='flight')assert.equal(state.foes,9);
                    if(scene==='final'||scene==='ship')assert.ok(state.boss);
                    if(scene==='portal')assert.equal(state.portal,true);
                    if(dir)await h.shot(path.join(dir,id+'-'+scene+'.png'));
                }
            }
            assert.deepEqual(errors,[]);
            console.log('OK: 5 expediciones en Chrome, atlas, sprites, jefes, abordaje y portal.');
            return;
        }

        if (process.env.NEON_GALAXY_ATLAS_TEST) {
            await h.viewport(1360,890);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            const base=process.env.NEON_GALAXY_ATLAS_SHOT;
            assert.equal(await text(h,'galaxyName'),'Vía Láctea');
            assert.equal(await h.js("document.getElementById('startBtn').disabled"),false);
            if(base) await h.shot(base+'-jugar.png');
            await h.click('galaxyMapsBtn');
            try { await until(()=>h.js("document.querySelectorAll('.galaxy-region canvas').length===4"),'cuatro sectores en el atlas'); } catch (e) { throw Error(e.message+' '+JSON.stringify(errors)+' '+await h.js("document.getElementById('hangarPanel').dataset.module+'|'+document.getElementById('hangarBody').textContent.slice(0,200)")); }
            assert.ok(await h.js("Array.from(document.querySelectorAll('.sector-thumb')).every(c=>c.getContext('2d').getImageData(25,25,1,1).data[3]===255)"));
            assert.equal(await h.js("document.querySelectorAll('.galaxy-region button, button.galaxy-region').length"),0);
            assert.equal(await h.js("document.querySelectorAll('.galaxy-map-choice').length"),7);
            if(base) await h.shot(base+'-mapas.png');
            await h.js("document.querySelectorAll('.galaxy-map-choice')[1].click()");
            assert.equal(await text(h,'galaxyName'),'Andrómeda');
            assert.ok(await h.js("['startBtn','localBtn','networkBtn'].every(id=>document.getElementById(id).disabled)"));
            assert.match(await h.js("document.querySelector('.galaxy-lock').textContent"),/Derrota a La Eternidad/);
            assert.equal(await h.js("document.querySelectorAll('.galaxy-region canvas, .galaxy-region.is-unmapped').length"),4);
            if(base) await h.shot(base+'-andromeda.png');
            await h.click('playHomeBtn');
            await h.click('galaxyPrevious');
            await h.viewport(390,844);
            await h.click('galaxyMapsBtn');
            assert.ok(await h.js("[...document.querySelectorAll('.galaxy-region')].every(e=>e.getBoundingClientRect().right<=innerWidth)"));
            if(base) await h.shot(base+'-movil.png');
            await h.click('playHomeBtn');
            await h.click('startBtn');
            assert.ok(await h.js("!document.getElementById('game').classList.contains('hidden')"));
            assert.deepEqual(errors,[]);
            console.log('OK: selector, atlas, bloqueo de Andrómeda, móvil y despegue real en la Vía Láctea.');
            return;
        }

        if (process.env.NEON_CARTOGRAPHER_TEST) {
            await h.viewport(1260,790);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            const pre=await h.js("window.__smokeCartographer('start')");
            assert.equal(pre.chart,null);
            const base=process.env.NEON_CARTOGRAPHER_SHOT;
            if(base) await h.shot(base+'-scan.png');
            const post=await h.js("window.__smokeCartographer('complete')");
            assert.match(post.chart,/TON 618|Sagitario A\*/);
            assert.match(post.hint,/RUTA .+ · (TON 618|SAGITARIO A\*) · \d+ m/);
            assert.deepEqual([post.xp,post.hp,post.score],[pre.xp,pre.hp,pre.score]);
            if(base) await h.shot(base+'-route.png');
            await h.viewport(390,720);
            if(base) await h.shot(base+'-mobile.png');
            assert.deepEqual(errors,[]);
            console.log('OK: el cartógrafo revela un destino con rumbo y distancia sin entregar botín.');
            return;
        }

        if (process.env.NEON_CELESTIAL_ART_TEST) {
            await h.viewport(1260,790);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            const base=process.env.NEON_CELESTIAL_ART_SHOT;
            for(const type of ['wormhole','satellite','sun']){
                assert.equal((await h.js(`window.__smokeCelestialArt('${type}',${type==='satellite'})`))?.type,type);
                if(base) await h.shot(base+'-'+type+'.png');
            }
            assert.deepEqual(errors,[]);
            await h.viewport(390,720);
            assert.equal((await h.js("window.__smokeCelestialArt('satellite',true)"))?.type,'satellite');
            if(base) await h.shot(base+'-mobile.png');
            console.log('OK: agujero de gusano, satélite en recogida y sol renderizados en el juego.');
            return;
        }

        if (process.env.NEON_BALANCE_SHOT) {
            await h.viewport(1360,800);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.click('startBtn');
            await until(async () => await text(h,'sXp') === '0/25', '25 XP iniciales');
            const offers=await h.js('window.__smokeKit("balance")');
            assert.ok(offers.includes('xp') && offers.includes('medkit'));
            assert.match(await h.js("document.querySelector('#lvlMenu').textContent"),/45 PV/);
            await h.shot(process.env.NEON_BALANCE_SHOT);
            assert.deepEqual(errors,[]);
            console.log('OK: 25 XP iniciales y cartas de Botiquín de 45 PV y Aprendizaje táctico.');
            return;
        }
        if (process.env.NEON_AUTO_FUSION_TEST) {
            await h.viewport(390,720);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.click('startBtn');
            await h.js('window.__smokeKit("setup")');
            const select = i => h.js('document.querySelector("#lvlMenu [data-i=\\"' + i + '\\"]").click()');
            await select(0);
            assert.match(await h.js("document.querySelector('#choiceTitle').textContent"),/PRIMERA/);
            await select(2);
            assert.match(await h.js("document.querySelector('#choiceTitle').textContent"),/SEGUNDA/);
            await select(2);
            assert.deepEqual((await h.js('window.__smokeKit()'))[0],['aegis','rail']);
            await h.js('window.__smokeKit("second")');
            await select(0); await select(2); // two adds, then create another group
            await select(0); await select(0);
            await h.js('window.__smokeKit("auto")');
            const auto = () => h.js("(() => {const e=document.querySelector('.neon-skill.is-auto-fusion');return [e.querySelector('kbd').textContent,getComputedStyle(e).outlineStyle,getComputedStyle(e,'::after').content,e.getAttribute('aria-pressed')];})()");
            assert.deepEqual(await auto(),['1','solid','"AUTO"','true']);
            assert.equal((await h.js("Array.from(document.querySelectorAll('.is-auto-fusion [data-wait]'), e => e.dataset.wait)")).join('/'),'99/87');
            await h.js("document.querySelector('.neon-skill-deck button:nth-child(2)').click()");
            await delay(180);
            assert.deepEqual(await auto(),['2','solid','"AUTO"','true']);
            await h.js("window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}))");
            await delay(180);
            assert.deepEqual(await auto(),['1','solid','"AUTO"','true']);
            assert.deepEqual(errors,[]);
            if (process.env.NEON_AUTO_FUSION_SHOT) {
                await h.viewport(1360,800);
                await h.js('window.__smokeKit("auto")');
                await h.shot(process.env.NEON_AUTO_FUSION_SHOT);
            }
            console.log('OK: selección por pasos, segunda fusión, borde AUTO y cambio por clic y teclado en Chrome.');
            return;
        }

        if (process.env.NEON_ENEMY_HEALTH_TEST) {
            await h.viewport(1360,800);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            const scenario=await h.js('window.__smokeEnemyHealth()');
            assert.deepEqual(scenario.seen,[0,1]);
            assert.ok(scenario.hp>0 && scenario.hp<scenario.max && scenario.max===3);
            assert.equal(await text(h,'sXp'),'6/25');
            assert.equal(await text(h,'sScore'),'1.123.456');
            assert.ok(await h.js("document.querySelector('.clock-meta').textContent.endsWith('1.123.456 PTS')"));
            assert.equal(await h.js("getComputedStyle(document.getElementById('xpFill')).backgroundImage.includes('90, 183, 255')"),true);
            const base=process.env.NEON_ENEMY_HEALTH_SHOT;
            if(base) await h.shot(base+'-desktop.png');
            await h.viewport(390,720);
            await h.js('window.__smokeEnemyHealth()');
            assert.ok(await h.js("document.querySelector('.bars').getBoundingClientRect().right < document.querySelector('#clockPixels').getBoundingClientRect().left"));
            if(base) await h.shot(base+'-mobile.png');
            await h.viewport(1240,805);
            assert.deepEqual(errors,[]);
            console.log('OK: un golpe a un dron de 3 PV dibuja su barra, con XP azul y HUD responsive.');
            return;
        }

        if (process.env.NEON_VISUAL_SCALE_TEST) {
            const url='http://127.0.0.1:'+serverPort+'/';
            const draw=(name,outfit='default',aim=0)=>h.js('window.__smokeVisual('+JSON.stringify(name)+','+JSON.stringify(outfit)+','+aim+')');
            const photo=async name=>{if(process.env.NEON_VISUAL_SCALE_SHOT) {await delay(220);await h.shot(process.env.NEON_VISUAL_SCALE_SHOT+'-'+name+'.png');}};
            const read=()=>h.js("document.querySelector('#gameCanvas').toDataURL()");
            await h.viewport(1440,900); await h.visit(url);
            for(const outfit of ['default','fantastic-four','holiday','ton-darkness']){
                const result=await draw('flight',outfit);
                assert.deepEqual([result.size,result.radius,result.gear[0]],[55,13,null]);
            }
            const group=await draw('crew','iron-man');
            assert.deepEqual(group.gear,[null,null]);
            await photo('pilotos');
            for(const [scene,outfit] of [['ton618','iron-man'],['betelgeuse','thor'],['sagittarius','default'],['darkness','iron-man'],['eternity','thor']]){
                const result=await draw(scene,outfit,.12);
                assert.equal(result.radius,13);
                if(scene==='darkness') assert.equal(result.boss,'LA OSCURIDAD');
                await photo(scene);
            }
            await draw('flight','thor',0); const right=await read();
            await draw('flight','thor',Math.PI); assert.notEqual(await read(),right,'the Thor sprite follows orientation');
            await h.viewport(390,844); await draw('ton618','iron-man',.12);
            assert.ok(await h.js("document.querySelector('#gameCanvas').getBoundingClientRect().right<=innerWidth"));
            await photo('movil');
            await h.js("NeonHangar.setSetting('graphics','low')");
            const low=await draw('flight','thor',0); assert.deepEqual(low.gear,[null]);
            assert.deepEqual(errors,[]);
            console.log('OK: escala visual sin cambiar hitbox, atuendos con herramienta solo si procede, objetos, tres astros, jefes y móvil.');
            return;
        }
        if (process.env.NEON_COSMETIC_SHOP_TEST) {
            const base='http://127.0.0.1:'+serverPort+'/';
            const select=sel=>h.js('document.querySelector('+JSON.stringify(sel)+').click()');
            const press=label=>h.js("[...document.querySelectorAll('#hangarBody button')].find(x=>x.textContent==="+JSON.stringify(label)+").click()");
            const card=id=>'[data-shop-item='+id+']';
            const wardrobe=(pilot='explorer')=>select('[data-panel=locker]').then(()=>select('[data-roster-pilot='+pilot+']')).then(()=>select('.roster-customize'));
            const shop=()=>select('[data-panel=shop]');
            const shot=async label=>{if(process.env.NEON_COSMETIC_SHOP_SHOT) {await delay(200);await h.shot(process.env.NEON_COSMETIC_SHOP_SHOT+'-'+label+'.png');}};
            const mock={neons:12500,pilotsUnlocked:['explorer','aurora','bastion','vector','harpoon'],pilotConfigs:{aurora:{pilotLook:{helmet:'sakura',shape:'seraph',pattern:'bloom'}}}};
            await h.viewport(1440,940); await h.visit(base);
            await h.js("localStorage.setItem('neon-survivor.hangar.local.v1',"+JSON.stringify(JSON.stringify({profile:mock}))+")");
            await h.visit(base); await shop();
            assert.ok(await h.js(`(() => {
                const selectors=['fantastic-four','thor','iron-man','holiday','ton-darkness'];
                const images=selectors.map(id=>document.querySelector('[data-shop-item='+id+'] canvas'));
                const colors=images.map(c=>c.toDataURL());
                return images.every(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)) && new Set(colors).size===5;
            })()`));
            await shot('conjuntos');
            await h.viewport(390,900);
            assert.ok(await h.js("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.cosmetic-product')].every(e=>e.getBoundingClientRect().right<=innerWidth)"));
            await shot('movil'); await h.viewport(1440,940);
            assert.equal(await h.js("!!document.querySelector('[data-shop-item=ton-darkness] .neon-price')"),false);
            await select(card('iron-man')+' button[aria-label^="Ver y probar"]');
            assert.ok(await h.js("document.querySelector('.locker-preview').textContent.includes('IronMan') && !document.querySelector('#hangarBody .neon-price')"));
            assert.equal(await text(h,'wallet'),'12.500');
            assert.equal(await h.js("NeonHangar.loadout().suit.helmet"),'default');
            await shop();
            for(const [id,balance] of [['fantastic-four','10.000'],['thor','6.500'],['iron-man','2.500']]){
                await select(card(id)+' .neon-price'); await until(async()=>await text(h,'wallet')===balance,'cargo de '+id);
                assert.equal(await h.js('!!document.querySelector('+JSON.stringify(card(id)+' .neon-price')+')'),false);
            }
            await press('Colores');
            assert.equal(await h.js("document.querySelectorAll('.cosmetic-product-visual .suit-chip').length"),14);
            assert.equal(await h.js("!!document.querySelector('[data-shop-item=holiday],[data-shop-item=ton-darkness],[data-shop-item=thor]')"),false);
            assert.equal(await h.js("getComputedStyle(document.querySelector('[data-shop-item=cobalt] .suit-chip')).backgroundColor"),'rgb(63, 112, 206)');
            await shot('colores');
            await press('Visor'); await select(card('cobalt')+' .neon-price');
            await until(async()=>await text(h,'wallet')==='2.395','cobro único de la pintura');
            assert.equal(await h.js("NeonHangar.loadout().suit.visor"),'default');
            await press('Formas'); assert.equal(await h.js("document.querySelectorAll('.cosmetic-product canvas').length"),9);
            await shot('formas'); await press('Estampados'); assert.equal(await h.js("document.querySelectorAll('.cosmetic-product canvas').length"),8);
            await wardrobe(); await select('[data-suit-tab=visor]');
            assert.ok(await h.js("!document.querySelector('#hangarBody .neon-price') && !document.querySelector('[data-cosmetic-id=holiday],[data-cosmetic-id=ton-darkness]')"));
            await select('[data-cosmetic-id=cobalt] button:nth-child(2)');
            await until(()=>h.js("NeonHangar.loadout().suit.visor==='cobalt'"),'equipado desde la Taquilla');
            await select('.locker-back'); await select('[data-roster-pilot=aurora]'); await select('.roster-equip'); await until(()=>h.js("NeonHangar.loadout().pilotClass==='aurora'"),'Aurora equipada'); await select('.roster-customize');
            const equip=id=>select('[data-cosmetic-slot=outfit][data-cosmetic-id='+id+'] button[aria-label^="Equipar"]');
            for(const id of ['fantastic-four','thor','iron-man']){
                await equip(id); await until(()=>h.js("NeonHangar.loadout().pilotLook.outfit==="+JSON.stringify(id)),'atuendo global '+id);
            }
            await shot('taquilla');
            await h.visit(base);
            assert.deepEqual(await h.js("((p)=>[p.outfit,p.helmet,p.shape,p.pattern])(NeonHangar.loadout().pilotLook)"),['iron-man','sakura','seraph','bloom']);
            assert.equal(await text(h,'wallet'),'2.395');
            assert.deepEqual(errors,[]);
            console.log('OK: Tienda y Taquilla separadas, cinco conjuntos con sprite, muestras de color, escritorio/móvil y compra única persistente.');
            return;
        }
        if (process.env.NEON_UNIVERSAL_OUTFIT_TEST) {
            const base='http://127.0.0.1:'+serverPort+'/';
            const select=sel=>h.js('document.querySelector('+JSON.stringify(sel)+').click()');
            const wallet=()=>text(h,'wallet');
            const portrait=()=>h.js("document.querySelector('.locker-preview canvas').toDataURL()");
            const kit=()=>h.js("NeonHangar.loadout().pilotLook");
            const rosterIds=['explorer','aurora','bastion','vector','harpoon'];
            const opts={neons:5200,pilotsUnlocked:rosterIds,pilotConfigs:{aurora:{pilotLook:{helmet:'sakura',shape:'seraph',pattern:'bloom'}}}};
            const slot='[data-suit-tab=set]';
            const row=id=>'[data-cosmetic-slot=outfit][data-cosmetic-id='+id+']';
            const act=(id,what)=>h.js("Array.from(document.querySelectorAll("+JSON.stringify(row(id)+' button')+")).find(b=>!b.disabled&&(b.getAttribute('aria-label')||b.textContent).startsWith("+JSON.stringify(what)+")).click()");
            const open=id=>select('[data-roster-pilot='+id+']').then(()=>select('.roster-customize'));
            const exit=()=>select('.locker-back');
            const shot=async label=>{if(process.env.NEON_UNIVERSAL_OUTFIT_SHOT)await h.shot(process.env.NEON_UNIVERSAL_OUTFIT_SHOT+'-'+label+'.png')};
            await h.viewport(1360,900);
            await h.visit(base);
            await h.js("localStorage.setItem('neon-survivor.hangar.local.v1',"+JSON.stringify(JSON.stringify({profile:opts}))+")");
            await h.visit(base);await select('[data-panel=locker]');
            await select('[data-roster-pilot=aurora]');await select('.roster-equip');await select('.roster-customize');await select(slot);
            const before=await portrait();
            await act('holiday','Probar');
            assert.notEqual(await portrait(),before);
            assert.equal((await kit()).outfit,'none');
            assert.equal(await wallet(),'5.200');
            assert.ok(await h.js("document.querySelector("+JSON.stringify(row('ton-darkness'))+").textContent.includes('La Oscuridad')"));
            assert.equal(await h.js("Array.from(document.querySelectorAll("+JSON.stringify(row('ton-darkness')+' button')+")).some(x=>(x.getAttribute('aria-label')||x.textContent).startsWith('Equipar')&&!x.disabled)"),false);
            await select('[data-panel=shop]'); await select('[data-shop-item=holiday] .neon-price');
            await until(async()=>await wallet()==='3.200','un único cargo de Nochebuena');
            await select('[data-panel=locker]'); await open('aurora');
            await act('holiday','Equipar');
            assert.deepEqual(await kit(),{...await kit(),outfit:'holiday',shape:'seraph',helmet:'sakura',pattern:'bloom'});
            await shot('navidad');
            await h.js('NeonHangar.unlockTonSkin()');
            await exit();await open('aurora');await select(slot);
            await act('ton-darkness','Equipar');
            assert.equal((await kit()).outfit,'ton-darkness');
            await shot('oscuridad');
            await act('none','Equipar');
            assert.equal((await kit()).outfit,'none');
            assert.equal(await portrait(),before,'vuelve a la combinación original por piezas');
            await act('holiday','Equipar');
            for(const id of ['bastion','vector','harpoon']){
                await exit();await open(id);await select(slot);
                assert.equal(await h.js("!!document.querySelector("+JSON.stringify(row('holiday')+' .neon-price')+")"),false);
                const standard=await portrait();
                await act('holiday','Equipar');const festive=await portrait();assert.notEqual(standard,festive);
                await act('ton-darkness','Equipar');
                await until(()=>h.js("JSON.parse(localStorage.getItem('neon-survivor.hangar.local.v1')).profile.pilotConfigs["+JSON.stringify(id)+"].pilotLook.outfit==='ton-darkness'"),'trofeo de '+id);
                assert.notEqual(await portrait(),festive);
            }
            assert.equal(await wallet(),'3.200');
            await exit();await open('harpoon');await select('[data-suit-tab=helmet]');
            assert.equal(await h.js("document.querySelectorAll('[data-cosmetic-slot=helmet]').length"),12);
            await shot('colores');
            await h.viewport(390,844);await select(slot);
            assert.ok(await h.js("document.querySelector('.suit-options').getBoundingClientRect().right<=innerWidth"));
            await shot('movil');await h.viewport(1360,900);
            await h.visit(base);
            await select('[data-panel=locker]');
            await h.js("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Segundo jugador local').click()");
            await select('[data-roster-pilot=bastion]');await select('.roster-equip');
            await until(()=>h.js("NeonHangar.loadout(1).pilotClass==='bastion'"),'Bastión equipado en segundo jugador');
            assert.deepEqual(await h.js("[NeonHangar.loadout().pilotLook.outfit,NeonHangar.loadout(1).pilotLook.outfit]"),['holiday','ton-darkness']);
            await h.click('playHomeBtn');await h.click('localBtn');
            await until(()=>h.js("window.__smokeWaveRift('status')?.crewLooks?.length===2"),'looks incorporados al vuelo');
            assert.deepEqual(await h.js("window.__smokeWaveRift('status').crewLooks"),[['aurora','holiday'],['bastion','ton-darkness']]);
            assert.deepEqual(errors,[]);
            console.log('OK: atuendos por piloto, desbloqueo único, 12 colores, edición móvil, guardado y cooperativo.');
            return;
        }

        if (process.env.NEON_PILOT_ATLAS_DIR) {
            const out=path.resolve(process.env.NEON_PILOT_ATLAS_DIR);await fs.mkdir(out,{recursive:true});
            await h.visit(pathToFileURL(path.join(original,'docs','media','render-atlas.html')).href,
                "document.readyState==='complete' && document.querySelector('#pilot-palettes-download')?.href.startsWith('data:image/webp')");
            assert.deepEqual(await h.js("[Object.keys(NeonSuits.shapes).length,...Object.values(NeonSuits.pilotLooks).map(v=>Object.keys(v.shapes).length)]"),[9,8,8,8,8]);
            assert.deepEqual(await h.js("[Object.keys(NeonSuits.pieceColours).length,...Object.values(NeonSuits.pilotLooks).map(v=>Object.keys(v.colors).length)]"),[14,12,12,12,12]);
            for(const [id,file] of [['suits','taquilla.webp'],['pilot-styles','formas-y-estampados.webp'],['pilot-palettes','paletas-y-atuendos.webp']]){
                const result=await h.js("document.querySelector('#"+id+"-download').href");
                assert.ok(result.startsWith('data:image/webp;base64,'));
                await fs.writeFile(path.join(out,file),Buffer.from(result.split(',')[1],'base64'));
            }
            assert.deepEqual(errors,[]);
            console.log('OK: catálogos de los cinco pilotos y tres láminas exportadas desde el juego.');
            return;
        }

        if (process.env.NEON_WAVE_RIFT_TEST) {
            await h.viewport(1440,900);
            await h.visit('http://127.0.0.1:'+serverPort+'/');
            await h.click('startBtn');
            await delay(1450);
            const stage=action=>h.js('window.__smokeWaveRift('+JSON.stringify(action)+')');
            const warning=await stage('warning');
            assert.equal(warning.phase,'warning');
            assert.ok(warning.ordinary>0);
            assert.match(await text(h,'levelBanner'),/RUPTURA ESPACIAL INMINENTE/);
            const shot=async label=>{if(process.env.NEON_WAVE_RIFT_SHOT)await h.shot(process.env.NEON_WAVE_RIFT_SHOT+'-'+label+'.png')};
            await shot('aviso');
            const active=await stage('active');
            assert.equal(active.phase,'active');
            assert.equal(active.remaining,3);
            assert.equal(active.ordinary,warning.ordinary);
            assert.match(await text(h,'portalHint'),/JEFES RESTANTES: 3/);
            await shot('combate');
            const clear=await stage('clear');
            assert.equal(clear.phase,'cleared');
            assert.deepEqual(clear.choices,[3]);
            assert.equal(clear.ordinary,active.ordinary);
            assert.match(await text(h,'choiceTitle'),/BOTÍN DE LA INCURSIÓN/);
            await shot('botin');
            await h.js("document.querySelector('#lvlMenu .choice-row').click()");
            const applied=await stage('status');
            assert.equal(applied.pierce,clear.pierce+1);
            assert.ok(Math.abs(applied.damage-clear.damage-.45*clear.baseDamage)<.00001);
            assert.deepEqual(applied.choices,[]);
            assert.deepEqual((await stage('active')).choices,[]);
            assert.deepEqual(errors,[]);
            console.log('OK: aviso, tres jefes con oleada viva, botín aplicado una vez.');
            return;
        }

        if (process.env.NEON_BATTLE_COVER_TEST) {
            const base='http://127.0.0.1:'+serverPort+'/';
            const image=()=>h.js("document.querySelector('#coverCanvas').toDataURL()");
            for(const [w,h0] of [[1440,900],[390,844]]){
                await h.viewport(w,h0); await h.visit(base);
                const painted=await image(); await until(async()=>await image()!==painted,'combate animado');
                assert.ok(await h.js("document.documentElement.scrollWidth <= innerWidth"));
                await h.motion('reduce');
                await until(()=>h.js("matchMedia('(prefers-reduced-motion: reduce)').matches"),'movimiento reducido');
                await delay(120);
                const still=await image(); await delay(180); assert.equal(await image(),still);
                if(process.env.NEON_BATTLE_COVER_SHOT){
                    const f=process.env.NEON_BATTLE_COVER_SHOT+(w<500?'-mobile.png':'.png');
                    await h.shot(f);
                }
                await h.motion('no-preference');
            }
            for(const [width,height] of [[1440,900],[390,844]]){
                await h.viewport(width,height);
                for(const panel of ['shop','locker','upgrades','missions','ranking','partidas','account','settings']){
                    await h.js("document.querySelector('[data-panel="+panel+"]').click()");
                    assert.equal(await h.js("document.querySelector('#playHome').hidden"),true);
                    await delay(80);
                    const still=await image();
                    await until(async()=>await image()!==still,'el combate sigue de fondo en '+panel);
                    if (process.env.NEON_BATTLE_COVER_SHOT && panel==='locker' && width>500) {
                        await h.shot(process.env.NEON_BATTLE_COVER_SHOT+'-taquilla.png');
                    }
                }
                await h.click('playHomeBtn');
                assert.equal(await h.js("document.querySelector('#playHome').hidden"),false);
            }
            await h.click('startBtn');
            const started=await image();await delay(200);assert.equal(await image(),started,'la partida no ejecuta la escena del menú');
            assert.deepEqual(errors,[]);
            console.log('OK: fondo en todos los módulos, pausa en partida y movimiento reducido, a 390 y 1440 px.');
            return;
        }

        if (process.env.NEON_SKILL_LOADOUT_TEST) {
            await h.viewport(1180,800);
            const base='http://127.0.0.1:'+serverPort+'/';
            await h.visit(base);
            await h.js("localStorage.setItem('neon-survivor.hangar.local.v1', JSON.stringify({profile:{primaryUnlocked:true,starterSlots:2,starter:['dash',null],skillExclusionUnlocked:2,skillExclusions:[null,null]}}))");
            await h.visit(base);
            await h.js("document.querySelector('[data-panel=upgrades]').click()");
            const pick=(slot,id,suffix='')=>'[data-skill-picker="explorer-'+slot+'"] [data-skill-id="'+id+'"]'+suffix;
            const click=selector=>h.js('document.querySelector('+JSON.stringify(selector)+').click()');
            const state=(selector,expr)=>h.js('document.querySelector('+JSON.stringify(selector)+')'+expr);
            const summary='[data-skill-picker="explorer-starter-1"] summary';
            await h.js('document.querySelector('+JSON.stringify(summary)+').focus()');
            await h.key('Space',true); await h.key('Space',false);
            await until(()=>state('[data-skill-picker="explorer-starter-1"]','.open'),'apertura con teclado');
            await until(()=>state(pick('starter-1','overclock',' img'),'?.naturalWidth > 0'),'icono de Sobrecarga decodifica');
            assert.equal(await state(pick('starter-1','dash'),'.disabled'),true);
            await click(pick('starter-1','overclock',' img'));
            assert.deepEqual(await h.js('NeonHangar.loadout().starter'),['dash','overclock']);
            assert.equal(await state(pick('starter-1','overclock'),".getAttribute('aria-pressed')"),'true');
            assert.equal(await state(pick('starter-1','overclock'),' === document.activeElement'),true);
            if(process.env.NEON_SKILL_LOADOUT_SHOT) {
                await h.js("document.querySelector('[data-skill-picker=explorer-starter-1]').scrollIntoView({block:'nearest'})");
                await h.shot(process.env.NEON_SKILL_LOADOUT_SHOT);
            }
            await click(summary);
            await h.viewport(320,740);
            const exclusion='[data-skill-picker="explorer-exclude-0"]';
            await click(exclusion+' summary');
            assert.equal(await state(pick('exclude-0','overclock'),'.disabled'),true);
            assert.equal(await state(pick('exclude-0','starfall'),'.disabled'),false);
            await click(pick('exclude-0','starfall',' img'));
            assert.deepEqual(await h.js('NeonHangar.loadout().skillExclusions'),['starfall',null]);
            assert.ok(await h.js("Array.from(document.querySelectorAll('[data-skill-picker=explorer-exclude-0] .skill-loadout-option')).every(e=>e.getBoundingClientRect().right<=innerWidth)"));
            if(process.env.NEON_SKILL_MOBILE_SHOT) {
                await h.js("document.querySelector('[data-skill-picker=explorer-exclude-0]').scrollIntoView({block:'start'})");
                await h.shot(process.env.NEON_SKILL_MOBILE_SHOT);
            }
            await click(pick('exclude-0',''));
            assert.deepEqual(await h.js('NeonHangar.loadout().skillExclusions'),[null,null]);
            await h.js("document.querySelector('[data-skill-picker=explorer-weapon] summary').focus()");
            await h.key('Enter',true); await h.key('Enter',false);
            await until(()=>state('[data-skill-picker="explorer-weapon"]','.open'),'selector de armas con teclado');
            await until(()=>state(pick('weapon','scatter',' svg'), '?.getBoundingClientRect().width > 0'),'icono de Refractor decodifica');
            assert.equal(await h.js("new Set([...document.querySelectorAll('[data-skill-picker=explorer-weapon] button svg path')].map(p=>p.getAttribute('d'))).size"),5);
            await click(pick('weapon','scatter'));
            assert.equal(await h.js('NeonHangar.loadout().weapon'),'scatter');
            assert.equal(await state(pick('weapon','scatter'),".getAttribute('aria-pressed')"),'true');
            assert.ok(await h.js("Array.from(document.querySelectorAll('[data-skill-picker=explorer-weapon] button')).every(e=>e.getBoundingClientRect().right<=innerWidth)"))
            if(process.env.NEON_WEAPON_SHOT) {
                await h.viewport(1180,920);
                await h.js("document.querySelector('[data-skill-picker=explorer-weapon]').scrollIntoView({block:'start'})");
                await h.shot(process.env.NEON_WEAPON_SHOT);
            }
            await h.visit(base);
            assert.deepEqual(await h.js('[NeonHangar.loadout().starter,NeonHangar.loadout().weapon]'),[['dash','overclock'],'scatter']);
            assert.deepEqual(errors,[]);
            console.log('OK: habilidades iniciales y excluidas mediante SVG, teclado, protección, selección y vaciado.');
            return;
        }

        if (process.env.NEON_FLIGHT_TEST) {
            await h.viewport(380,700);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.js("localStorage.setItem('neon-survivor.hangar.local.v1', JSON.stringify({profile:{neons:9000}}))");
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.js("document.querySelector('[data-panel=upgrades]').click()");
            const filters = '.skill-exclusions';
            const button = i => h.js("document.querySelectorAll('" + filters + " article')[" + i + "].querySelector('button').click()");
            const choose = (index,id) => h.js("document.querySelector('[data-skill-picker=explorer-exclude-" + index + "] summary').click(); document.querySelector('[data-skill-picker=explorer-exclude-" + index + "] [data-skill-id=" + id + "]').click()");
            assert.equal(await h.js("document.querySelectorAll('" + filters + " button')[1].disabled"),true);
            await button(0); await choose(0,'nova'); await button(1); await choose(1,'starfall');
            assert.equal(await h.js("document.querySelector('#wallet').textContent"),'0');
            assert.equal(await h.js("document.querySelector('[data-skill-picker=explorer-exclude-1] [data-skill-id=nova]').disabled"),true);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.click('startBtn');
            await until(() => h.js("document.getElementById('statDamage').textContent.endsWith(' PV/s')"), 'telemetría del piloto');
            assert.deepEqual(await h.js('window.__smokeFlight("filter")'),['nova','starfall']);
            const encounter = await h.js('window.__smokeFlight("ton")'); assert.equal(encounter?.boss, 'LA OSCURIDAD', JSON.stringify({ encounter, errors }));
            assert.match(await h.js("document.getElementById('bossName').textContent"),/LA OSCURIDAD/);
            await h.js('window.__smokeFlight("win")');
            assert.ok(await h.js("document.getElementById('bossBar').classList.contains('hidden')"));
            await h.js('window.__smokeFlight("injure")');
            await h.key('Escape',true); await h.key('Escape',false);
            assert.ok(await h.js("!document.getElementById('pauseMenu').classList.contains('hidden') && Number(document.getElementById('pauseTaken').textContent) >= 14"));
            await h.click('quitBtn');
            assert.match(await h.js("document.getElementById('endTitle').textContent"),/ABANDONADA/);
            await h.click('menuBtn');
            await h.js("document.querySelector('[data-panel=partidas]').click()");
            const history = await h.js("document.getElementById('hangarBody').textContent");
            assert.match(history,/RETIRADA/);
            assert.match(history,/Neones125/);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.js("document.querySelector('[data-panel=partidas]').click()");
            assert.match(await h.js("document.getElementById('hangarBody').textContent"),/RETIRADA/);
            assert.deepEqual(errors,[]);
            console.log('OK: mobile-width telemetry, two persistent skill exclusions, TON victory, pause, withdrawal and flight history.');
            return;
        }
        if (process.env.NEON_RESUME_TEST) {
            await h.viewport(380,700);
            const url='http://127.0.0.1:' + serverPort + '/';
            const findResume=()=>h.js("!!document.querySelector('.flight-resume button')");
            const history=()=>h.js("document.querySelector('[data-panel=partidas]').click()");
            const pause=async()=>{ await h.key('Escape',true); await h.key('Escape',false); };
            await h.visit(url);
            await h.click('startBtn');
            await h.js('window.__smokeFlight("injure")');
            await pause();
            const saved=await h.js("['pauseTime','pauseTaken','pauseDealt','pauseLevel'].map(id=>document.getElementById(id).textContent)");
            await h.click('quitBtn');
            assert.match(await h.js("document.querySelector('#rewardSummary').textContent"),/125/);
            await h.visit(url); await history();
            assert.ok(await findResume());
            assert.match(await h.js("document.querySelector('.flight-resume').textContent"),/Una sola vez/);
            if (process.env.NEON_RESUME_SHOT) {
                await h.viewport(1440,900); await delay(350); await h.shot(process.env.NEON_RESUME_SHOT); await h.viewport(380,700);
            }
            await h.js("document.querySelector('.flight-resume button').click()");
            await until(()=>h.js("!document.querySelector('#game').classList.contains('hidden')"),'reanudar desde el historial');
            assert.ok(await h.js("!document.querySelector('#pauseMenu').classList.contains('hidden')"));
            assert.deepEqual(await h.js("['pauseTime','pauseTaken','pauseDealt','pauseLevel'].map(id=>document.getElementById(id).textContent)"),saved);
            await h.click('quitBtn');
            assert.match(await h.js("document.querySelector('#rewardSummary').textContent"),/\+0 NEONES/);
            await h.click('menuBtn'); await history();
            assert.equal(await findResume(),false);
            await h.visit(url); await history();
            assert.equal(await h.js("document.querySelectorAll('.flight-card').length"),1);
            assert.equal(await findResume(),false);
            assert.equal(await h.js("document.querySelector('#wallet').textContent"),'125');
            await h.click('localBtn');
            const ton=await h.js('window.__smokeFlight("ton")');
            assert.equal(ton?.boss,'LA OSCURIDAD');
            await pause(); await h.click('quitBtn');
            await h.visit(url); await history(); assert.ok(await findResume());
            await h.js("document.querySelector('.flight-resume button').click()");
            await until(()=>h.js("!document.querySelector('#game').classList.contains('hidden')"),'reanudar teclado compartido dentro de TON');
            assert.match(await h.js("document.querySelector('#runMode').textContent"),/COOPERATIVO LOCAL/);
            assert.match(await h.js("document.querySelector('#bossName').textContent"),/LA OSCURIDAD/);
            assert.ok(await h.js("!document.querySelector('#pauseMenu').classList.contains('hidden')"));
            assert.deepEqual(errors,[]);
            console.log('OK: reload, solo/coop arena restored, identical telemetry, a single resume per flight and no duplicate rewards or history.');
            return;
        }
        if (process.env.NEON_STELLAR_TEST) {
            const url = pathToFileURL(path.join(fixture,'public','index.html'));
            url.searchParams.set('stellar-test','1');
            await h.visit(url.href);
            await h.viewport(1180,800);
            await h.click('startBtn');
            await until(async () => /TON 618 AL ESTE/.test(await text(h,'levelBanner')) ||
                /TON 618/.test(await text(h,'portalHint')), 'pista de TON 618');
            await h.key('KeyD',true);
            await until(async () => /LA OSCURIDAD/.test(await text(h,'bossName')), 'llegada al TON de prueba conduciendo', 14000);
            await h.key('KeyD',false);
            await until(async () => /TON 618/.test(await text(h,'eternityStatus')), 'HUD de La Oscuridad');
            if (process.env.NEON_STELLAR_SHOT) await h.shot(process.env.NEON_STELLAR_SHOT);
            await h.key('Escape',true); await h.key('Escape',false);
            await h.click('quitBtn');
            await until(async () => /no modifica tu historial/.test(await text(h,'endText')), 'retirada de práctica no competitiva');
            assert.deepEqual(errors,[]);
            console.log('Práctica estelar file://: entrada real en TON 618 a dos cuadrantes y retirada sin recompensa.');
            return;
        }

        if (process.env.NEON_RAPID_TEST) {
            const base = 'http://127.0.0.1:' + serverPort + '/';
            await h.viewport(1180,800); await h.visit(base);
            await h.js("localStorage.setItem('neon-survivor.hangar.local.v1',JSON.stringify({profile:{neons:905}}))");
            await h.visit(base);
            await h.js("document.querySelector('[data-panel=upgrades]').click()");
            const result=await h.js(`(() => {
                const b=document.querySelector('[aria-label^="Mejorar Casco"]');
                for(let i=0;i<14;i++) b.click();
                return { attached:b.isConnected, disabled:b.disabled, level:window.NeonHangar.loadout().hp, wallet:document.querySelector('#wallet').textContent };
            })()`);
            assert.deepEqual(result,{attached:true,disabled:true,level:5,wallet:'5'});
            await h.visit(base); assert.equal(await h.js("window.NeonHangar.loadout().hp"),5);
            assert.deepEqual(errors,[]);
            console.log('OK: 14 pulsaciones, 5 niveles y saldo correcto sin reemplazar el botón.');
            return;
        }
        // Recreate representative README screenshots in a throwaway guest profile.
        if (process.env.NEON_DOCS_DIR) {
            const out=path.resolve(process.env.NEON_DOCS_DIR); await fs.mkdir(out,{recursive:true});
            const base='http://127.0.0.1:'+serverPort+'/';
            const shot=id=>h.shot(path.join(out,id+'.png'));
            const select=id=>h.js("document.querySelector('[data-panel="+id+"]').click()");
            await h.viewport(1360,820); await h.visit(base);
            const fixture={neons:14300,skins:['default','ton-darkness'],skin:'ton-darkness',starterSlots:2,starter:['dash','nova'],
                skillExclusionUnlocked:2,skillExclusions:['mend','starfall'],hp:3,dmg:2,xp:2,mag:3,regen:2,primaryUnlocked:true,autoSkillUnlocked:true,
                pilotsUnlocked:['explorer','aurora','bastion']};
            await h.js("localStorage.setItem('neon-survivor.hangar.local.v1',"+JSON.stringify(JSON.stringify({profile:fixture}))+")");
            await h.visit(base); await delay(120); await shot('hangar');
            await h.viewport(390,844); await delay(120); await shot('hangar-movil'); await h.viewport(1360,820);
            await h.js("NeonHangar.recordRun({time:1330,kills:600,score:400000,rifts:10,damageDealt:100000,skillsUsed:220,shotsFired:2000,echoKills:200,level:45,eternityDamage:18000})");
            await h.js("NeonHangar.recordRun({time:635,kills:320,score:126500,rifts:2,damageDealt:28000,skillsUsed:57,shotsFired:1300,level:18})");
            await select('missions'); await shot('misiones-contratos');
            await select('ranking'); await shot('ranking');
            await select('upgrades'); await shot('mejoras');
            await h.js("document.querySelector('.skill-exclusions').scrollIntoView({block:'end'})");
            await shot('mejoras-exclusiones');
            await select('settings'); await shot('ajustes');
            await select('account'); await shot('cuenta');
            await select('locker');
            await h.js("document.querySelector('[data-roster-pilot=explorer]').click(); document.querySelector('.roster-customize').click();");
            await until(()=>h.js("document.querySelector('#hangarBody').textContent.includes('Horizonte Oscuro')"),'traje equipado visible en el editor');
            await shot('horizonte-oscuro');
            assert.deepEqual(errors,[]);
            console.log('OK: nueve capturas actuales del hangar en el perfil temporal.');
            return;
        }
        if (process.env.NEON_MISSIONS_TEST) {
            const base='http://127.0.0.1:'+serverPort+'/';
            const open=()=>h.js("document.querySelector('[data-panel=missions]').click()");
            const cards=()=>h.js("[...document.querySelectorAll('#hangarBody .rank-pane')].map(e=>e.querySelectorAll('.mission').length)");
            await h.viewport(1200,810); await h.visit(base);
            assert.ok(await h.js("typeof NeonHangar.recordRun==='function'"));
            await h.js("NeonHangar.recordRun({time:1330,kills:600,score:400000,rifts:10,damageDealt:100000,skillsUsed:220,shotsFired:2000,echoKills:200,level:45})");
            await open();
            assert.deepEqual(await cards(),[4,4]);
            const before=await h.js("Number(document.querySelector('#wallet').textContent.replaceAll('.',''))");
            const claimed=await h.js(`(() => {
                const b=[...document.querySelectorAll('#hangarBody .mission button')].find(x=>x.textContent==='Reclamar');
                const prize=Number(b.parentElement.querySelector('em').textContent.replace(/\\D/g,''));
                const name=b.parentElement.querySelector('b').textContent;
                b.click();return {prize,name};
            })()`);
            assert.ok(claimed.prize>=80&&claimed.prize<=320);
            await until(()=>h.js("Number(document.querySelector('#wallet').textContent.replaceAll('.',''))==="+(before+claimed.prize)),'premio acreditado exactamente una vez');
            if(process.env.NEON_MISSIONS_PREVIEW) await h.shot(process.env.NEON_MISSIONS_PREVIEW);
            await h.viewport(380,700); await h.visit(base); await open();
            assert.deepEqual(await cards(),[4,4]);
            assert.ok(await h.js("document.querySelector('[aria-label='+JSON.stringify('Reclamada: "+claimed.name+"')+']').disabled"));
            assert.ok(await h.js("[...document.querySelectorAll('#hangarBody .mission')].every(e=>e.getBoundingClientRect().right<=innerWidth)"));
            assert.deepEqual(errors,[]);
            console.log('OK: 4 diarias y 4 semanales, premio único, persistencia y ajuste en móvil.');
            return;
        }
        if (process.env.NEON_PILOTS_TEST) {
            const base = 'http://127.0.0.1:' + serverPort + '/';
            const click = label => h.js("[...document.querySelectorAll('#hangarBody button')].find(x=>x.textContent===" + JSON.stringify(label) + " || x.getAttribute('aria-label')===" + JSON.stringify(label) + ").click()");
            await h.viewport(1200,810); await h.visit(base);
            assert.equal(await h.js("NeonHangar.loadout().pilotClass"),'explorer');
            await h.js("localStorage.setItem('neon-survivor.hangar.local.v1', JSON.stringify({profile:{neons:24000}}))");
            await h.visit(base);
            await h.js("document.querySelector('[data-panel=shop]').click()");
            await click('Reclutamiento');
            assert.equal(await h.js("document.querySelectorAll('.recruit-odds li').length"),5);
            assert.deepEqual(await h.js("[...new Set([...document.querySelectorAll('.recruit-reel-tile canvas')].map(c=>c.parentElement.dataset.pilot))].sort()"),['aurora','bastion','explorer','harpoon','vector']);
            assert.equal(await h.js("document.querySelectorAll('.recruit-reel-marker').length"),1);
            assert.ok(await h.js("document.querySelector('.recruit-probabilities').textContent.replaceAll(String.fromCharCode(160),' ').includes('8 % nuevo · 92 % repetido')"));
            if(process.env.NEON_PILOTS_PREVIEW) await h.shot(process.env.NEON_PILOTS_PREVIEW+'-tienda.png');
            await h.js("Math.random=()=>0");
            await click('Tirar 1 vez por 1.500 neones');
            await until(()=>h.js("document.querySelector('.recruit-reveal b')?.textContent==='Aurora'"),'primera revelación de reclutamiento');
            assert.equal(await text(h,'wallet'),'22.500');
            assert.ok(await h.js("document.querySelector('.recruit-reel').getAttribute('aria-label').includes('Aurora')"));
            assert.ok(await h.js(`(() => {
                const reel=document.querySelector('.recruit-reel'), track=reel.querySelector('.recruit-track'), a=track.getAnimations()[0];
                if(!a) return false;
                const end=a.effect.getTiming().duration;
                a.pause(); a.currentTime=20;
                const before=track.getBoundingClientRect().left;
                const marker=reel.querySelector('.recruit-reel-marker').getBoundingClientRect();
                a.currentTime=end;
                const after=track.getBoundingClientRect().left, tile=reel.querySelector('.is-selected').getBoundingClientRect();
                a.finish();
                return after>before && reel.querySelector('.is-selected').dataset.pilot==='aurora'
                  && Math.abs(tile.x+tile.width/2-(marker.x+marker.width/2))<1;
            })()`),'la cinta viaja a la derecha y el piloto premiado queda bajo el marcador');
            if(process.env.NEON_PILOTS_PREVIEW) await h.shot(process.env.NEON_PILOTS_PREVIEW+'-cinta.png');
            await click('Tirar 1 vez por 1.500 neones');
            await until(()=>h.js("document.querySelector('.recruit-reveal b')?.textContent==='Bastión'"),'segundo piloto sin duplicado');
            assert.equal(await h.js("document.querySelectorAll('.recruit-odds li').length"),5);
            assert.equal(await text(h,'wallet'),'21.000');
            await h.viewport(380,700);
            await until(()=>h.js(`(() => {
                const marker=document.querySelector('.recruit-reel-marker').getBoundingClientRect();
                const tile=document.querySelector('.recruit-reel .is-selected').getBoundingClientRect();
                return Math.abs(tile.x+tile.width/2-(marker.x+marker.width/2))<1
                    && document.querySelector('.recruit-reel').getBoundingClientRect().right<=innerWidth;
            })()`),'la marca queda centrada tambien en movil');
            await h.viewport(1200,810);
            if(process.env.NEON_PILOTS_PREVIEW) { await delay(550); await h.shot(process.env.NEON_PILOTS_PREVIEW+'-revelado.png'); }
            const chooseMixed=()=>h.js("Math.random=(()=>{let n=0;return ()=>n++%2===0?.5:[.01,.5,.95][Math.floor((n-1)/2)%3]})()");
            const validateBatch=async count=>{
                const got=await h.js(`(() => {
                    const lanes=[...document.querySelectorAll('.recruit-lanes .recruit-reel')], cards=[...document.querySelectorAll('.recruit-results.is-cards li')];
                    return {lanes:lanes.map((reel,i)=>{
                        const track=reel.querySelector('.recruit-track'), a=track.getAnimations()[0], marker=reel.querySelector('.recruit-reel-marker');
                        if(!a) return null;
                        a.pause(); a.currentTime=12;
                        const before=track.getBoundingClientRect().left;
                        a.finish();
                        const after=track.getBoundingClientRect().left, tile=reel.querySelector('.is-selected');
                        const t=tile.getBoundingClientRect(), m=marker.getBoundingClientRect();
                        return { draw:Number(reel.dataset.draw), pilot:tile.dataset.pilot, moves:after>before, centering:Math.abs(t.x+t.width/2-(m.x+m.width/2)), inView:reel.getBoundingClientRect().right<=innerWidth };
                    }), cards:cards.map(c=>[c.dataset.pilot,!!c.querySelector('.recruit-reel-pilot')])};
                })()`);
                const ordered=Array.from({length:count},(_,i)=>['explorer','aurora','bastion'][i%3]);
                assert.deepEqual(got.cards,ordered.map(id=>[id,true]));
                assert.equal(got.lanes.length,count);
                for(const [i,lane] of got.lanes.entries()) {
                    assert.ok(lane?.moves && lane.centering<1 && lane.inView,JSON.stringify(lane));
                    assert.deepEqual([lane.draw,lane.pilot],[i+1,ordered[i]]);
                }
            };
            await chooseMixed();
            await click('Tirar 5 veces por 7.500 neones');
            await until(()=>h.js("document.querySelectorAll('.recruit-results .is-duplicate').length===5"),'cinco duplicados en el mismo lote');
            await validateBatch(5);
            assert.equal(await text(h,'wallet'),'15.750');
            if(process.env.NEON_PILOTS_PREVIEW) { await delay(1550); await h.shot(process.env.NEON_PILOTS_PREVIEW+'-lote5.png'); }
            await chooseMixed();
            await h.viewport(380,700);
            await click('Tirar 10 veces por 15.000 neones');
            await until(()=>h.js("document.querySelectorAll('.recruit-results .is-duplicate').length===10"),'diez duplicados en el mismo lote');
            await validateBatch(10);
            assert.equal(await text(h,'wallet'),'5.250');
            assert.ok(await h.js("document.querySelector('.recruit-summary').textContent.includes('Devuelto: 4.500')"));
            if(process.env.NEON_PILOTS_PREVIEW) {
                await delay(1550); await h.shot(process.env.NEON_PILOTS_PREVIEW+'-lote10-movil.png');
                await h.viewport(1360,1000); await h.shot(process.env.NEON_PILOTS_PREVIEW+'-lote.png');
            }
            await h.viewport(1200,810);
            await click('Ver piloto');
            assert.equal(await h.js("document.querySelectorAll('.pilot-collection-card').length"),5);
            await h.viewport(380,700);
            assert.ok(await h.js("[...document.querySelectorAll('.pilot-collection-card')].every(e=>e.getBoundingClientRect().right<=innerWidth)"));
            if(process.env.NEON_PILOTS_PREVIEW) await h.shot(process.env.NEON_PILOTS_PREVIEW+'-roster-mobile.png');
            await h.viewport(1200,810);
            await click('Ver ficha de Vector');
            assert.ok(await h.js("document.querySelector('.class-appearance-preview').textContent.includes('BLOQUEADO') && !document.querySelector('.roster-customize,.roster-equip') && document.querySelector('.pilot-roster-actions').textContent.includes('Ir a reclutamiento')"));
            await click('Ver ficha de Aurora');
            await click('Equipar Aurora');
            await until(()=>h.js("NeonHangar.loadout().pilotClass==='aurora'"),'Aurora equipada');
            assert.ok(await h.js("document.querySelector('.class-appearance-preview .pilot-kit').textContent.includes('Emisor de fotones · Técnica: Red vital')"));
            assert.ok(await h.js("!document.querySelector('.class-appearance-controls') && document.querySelector('[data-roster-pilot=aurora]').getAttribute('aria-pressed')==='true'"));
            await click('Personalizar');
            assert.ok(await h.js(`(() => {
                const c=document.querySelector('.locker-preview canvas').getBoundingClientRect();
                const o=document.querySelector('.suit-editor').getBoundingClientRect();
                return c.width>170&&c.right<o.left;
            })()`),'piloto grande a la izquierda y controles a la derecha');
            const portrait=await h.js("document.querySelector('.locker-preview canvas').toDataURL()");
            await click('Casco'); await click('Probar Casco: Sakura');
            assert.equal(await h.js('NeonHangar.loadout().pilotLook.helmet'),'base');
            await click('Equipar Casco: Sakura');
            await until(()=>h.js("NeonHangar.loadout().pilotLook.helmet==='sakura'"),'color de casco guardado');
            assert.notEqual(await h.js("document.querySelector('.locker-preview canvas').toDataURL()"),portrait);
            await click('Peto'); await click('Equipar Peto: Polen solar'); await until(()=>h.js("NeonHangar.loadout().pilotLook.body==='sunlit'"),'color del peto guardado');
            await click('Botas'); await click('Equipar Botas: Turquesa lunar'); await until(()=>h.js("NeonHangar.loadout().pilotLook.boots==='tidal'"),'color de botas guardado');
            await click('Visor'); await click('Equipar Visor: Sakura'); await until(()=>h.js("NeonHangar.loadout().pilotLook.visor==='sakura'"),'color del visor guardado');
            await click('Estampado'); await click('Equipar Estampado: Flor médica');
            await until(()=>h.js("NeonHangar.loadout().pilotLook.pattern==='bloom'"),'estampado equipado');
            if(process.env.NEON_PILOTS_PREVIEW) await h.shot(process.env.NEON_PILOTS_PREVIEW+'-estampados.png');
            await click('Forma');
            assert.equal(await h.js("document.querySelectorAll('.suit-options .suit-option-thumb').length"),8);
            await click('Probar Forma: Serafín');
            assert.equal(await h.js('NeonHangar.loadout().pilotLook.shape'),'base');
            await click('Equipar Forma: Serafín');
            await until(()=>h.js("NeonHangar.loadout().pilotLook.shape==='seraph'"),'forma equipada');
            await h.js("document.querySelector('.suit-options [data-look-value=seraph]').scrollIntoView({block:'nearest'})");
            if(process.env.NEON_PILOTS_PREVIEW) await h.shot(process.env.NEON_PILOTS_PREVIEW+'-editor.png');
            await h.viewport(380,700); await delay(120);
            if(process.env.NEON_PILOTS_PREVIEW) await h.shot(process.env.NEON_PILOTS_PREVIEW+'-editor-mobile.png');
            const mobileWorkbench=await h.js(`(() => {
                const c=document.querySelector('.locker-preview canvas').getBoundingClientRect();
                const o=document.querySelector('.suit-editor').getBoundingClientRect();
                return { pilotBottom:c.bottom,optionsTop:o.top,edge:o.right,width:innerWidth,height:o.height };
            })()`);
            assert.ok(mobileWorkbench.pilotBottom<=mobileWorkbench.optionsTop && mobileWorkbench.edge<=mobileWorkbench.width && mobileWorkbench.height>100,JSON.stringify(mobileWorkbench));
            await h.viewport(1200,810);
            await click('← Volver a la colección');
            assert.equal(await h.js("document.activeElement.dataset.rosterPilot"),'aurora');
            await click('Segundo jugador local');await click('Ver ficha de Bastión');await click('Equipar Bastión');
            await until(()=>h.js("NeonHangar.loadout(1).pilotClass==='bastion'"),'segundo piloto seleccionado');
            await click('Tu piloto'); await click('Ver ficha de Aurora');
            if(process.env.NEON_PILOTS_PREVIEW) await h.shot(process.env.NEON_PILOTS_PREVIEW+'-roster.png');
            await h.visit(base);
            assert.deepEqual(await h.js("[NeonHangar.loadout().pilotClass,...['helmet','body','boots','visor','shape','pattern'].map(key=>NeonHangar.loadout().pilotLook[key]),NeonHangar.loadout(1).pilotClass]"),['aurora','sakura','sunlit','tidal','sakura','seraph','bloom','bastion']);
            assert.deepEqual(errors,[]);
            console.log('OK: reclutamiento con probabilidades, precio y revelación; pilotos bloqueados no equipables y apariencias que persisten.');
            return;
        }
        if (process.env.NEON_CHOICES_TEST) {
            const base = 'http://127.0.0.1:' + serverPort + '/';
            const g = await tab(port); tabs.push(g);
            await Promise.all([h.visit(base),g.visit(base)]);
            await h.js("window.NeonCloud.status=()=>({configured:false,signedIn:true,name:'ana',lan:true})");
            await g.js("window.NeonCloud.status=()=>({configured:false,signedIn:true,name:'bruno',lan:true})");
            await h.click('networkBtn'); await h.click('netCreate');
            const code = await until(async () => { const v = await text(h,'roomToken'); return /^[A-Z0-9]{5}$/.test(v) && v; }, 'sala LAN de prueba');
            await g.click('networkBtn');
            await g.js("document.querySelector('#roomCode').value=" + JSON.stringify(code) + ";document.querySelector('#joinForm').requestSubmit()");
            await until(() => h.js("!document.querySelector('#netLaunch').disabled"), 'invitado LAN listo');
            await h.click('netLaunch');
            await until(async () => (await text(g,'runMode')) === 'COOPERATIVO EN RED' && await g.js("!document.querySelector('#game').classList.contains('hidden')"), 'partida LAN');
            await h.js("window.__smokeLevel()");
            const hasCards = tab => tab.js("document.querySelectorAll('#lvlMenu .choice-row').length===3 && !document.querySelector('#lvlMenu').classList.contains('hidden')");
            await Promise.all([h,g].map(tab=>until(()=>hasCards(tab),'cada piloto ve sus cartas al mismo tiempo')));
            await g.key('Digit1',true); await g.key('Digit1',false);
            await until(async ()=>(await text(g,'choiceTitle'))==='Esperando a ana','invitado espera usando el nombre real');
            assert.ok(await hasCards(h));
            await h.key('Digit1',true); await h.key('Digit1',false);
            await Promise.all([h,g].map(tab=>until(()=>tab.js("document.querySelector('#lvlMenu').classList.contains('hidden') && !document.querySelector('.neon-skill').classList.contains('is-empty')"),'ambos pilotos reciben su mejora')));
            assert.deepEqual(errors,[]);
            console.log('OK: dos clientes Chromium sobre LAN eligen en cualquier orden y esperan por nombre.');
            return;
        }
        if (process.env.NEON_ETERNITY_TEST) {
            await h.viewport(1240,805);
            await h.visit('http://127.0.0.1:' + serverPort + '/');
            await h.click('startBtn');
            assert.ok(await h.js("document.querySelector('.neon-weapon-tile').classList.contains('hidden')"));
            await h.js('window.__smokeKit("setup")');
            const select = i => h.js('document.querySelector("#lvlMenu [data-i=\\"' + i + '\\"]").click()');
            await select(0);
            assert.equal(await h.js("document.querySelectorAll('#lvlMenu .choice-fusion').length"),4);
            await h.viewport(380,700);
            assert.ok(await h.js("document.querySelector('.choice-console').getBoundingClientRect().right <= innerWidth"));
            await h.js("document.querySelector('#lvlMenu .choice-row:last-child').click()");
            assert.equal(await h.js("document.querySelectorAll('#lvlMenu .choice-fusion').length"),0);
            await select(0);
            await select(0); await select(2);
            assert.deepEqual((await h.js('window.__smokeKit()'))[0],['dash','rail']);
            await h.js('window.__smokeKit("second")'); await select(0); await select(1);
            await h.js('window.__smokeKit("second")'); await select(0); await select(0);
            await h.viewport(1240,805);
            await h.js('window.__smokeKit("score")');
            const state = await h.js("(() => {const e=document.querySelector('.neon-skill .is-fused');const w=document.querySelector('.neon-weapon-tile');return {s:e.querySelectorAll('img').length, cols:getComputedStyle(e).gridTemplateColumns.split(' ').length, one:e.getBoundingClientRect().left>w.getBoundingClientRect().right, art:w.querySelector('img')?.src.startsWith('data:image/svg+xml'), show:!!w.offsetWidth, score:document.querySelector('#eternityStatus').textContent, immortal:document.querySelector('#bossName').textContent.includes('∞')};})()");
            assert.deepEqual(state,{s:4,cols:2,one:true,art:true,show:true,score:'TU DAÑO 1842 · NÚCLEO A LAS 40:00',immortal:true});
            if (process.env.NEON_ETERNITY_SHOT) await h.shot(process.env.NEON_ETERNITY_SHOT);
            await h.js('window.__smokeKit("expose")');
            assert.ok(await h.js("document.querySelector('#bossName').textContent.includes('NÚCLEO EXPUESTO') && document.querySelector('#bossFill').style.width==='50%' && !!document.querySelector('#bossFill').offsetWidth"));
            await h.js('window.__smokeKit("win")');
            assert.match(await h.js("document.querySelector('#endTitle').textContent"),/SUPERVIVENCIA/);
            await h.click('menuBtn');
            await h.js("document.querySelector('[data-panel=ranking]').click()");
            const rankings = await h.js("document.querySelector('#hangarBody').textContent"); assert.match(rankings,/DAÑO A LA ETERNIDAD/); assert.match(rankings,/46[.\s]?842/);
            assert.deepEqual(errors,[]);
            console.log('OK: sequential fusion choices, undo-before-confirmation, four-icon fusion, weapon slot, 40:00 core, half-health bar, victory and raw guest ranking.');
            return;
        }

        if (process.env.NEON_TEST_URL) {
            const url = new URL(process.env.NEON_TEST_URL);
            if (url.protocol !== 'https:') throw Error('NEON_TEST_URL debe usar HTTPS.');
            const cfg = await fetch(new URL('/api/config', url));
            assert.equal(cfg.status, 200); assert.equal((await cfg.json()).lan, false);
            await h.visit(url.href); await h.click('startBtn');
            await until(async () => Number((await text(h, 'runClock')).split(':')[1]) >= 2, 'la run desplegada avanza');
            await h.key('KeyD', true);
            const p = await text(h, 'sectorXY');
            await until(async () => (await text(h, 'sectorXY')) !== p, 'movimiento en el despliegue'); await h.key('KeyD', false);
            console.log('OK: Vercel sirve el menú, el reloj y el movimiento del juego.');
            return;
        }
        await h.visit(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
        assert.ok(await checkFavicon(h), 'favicon decodificable al abrir el juego sin conexión');
        assert.ok(await checkWordmark(h),'las dos líneas del banner conservan colores y fondo transparente en local');
        assert.ok(await h.js("document.querySelector('#coverCanvas').width>=200"));

        if (process.env.NEON_ART_PREVIEW) {
            await h.viewport(1240, 770);
            const preview = await h.js(`(() => {
                const art = window.NeonSpriteArt;
                if (!art) throw Error('Missing sprite renderer');
                document.body.replaceChildren();
                const st = document.createElement('style');
                st.textContent = 'body{margin:0;background:#0a101d;color:#edf6ff;font:600 14px ui-monospace,monospace}main{padding:21px 28px}h1{font-size:29px;letter-spacing:.08em;margin:0 0 6px}p{margin:0 0 12px;color:#8ab9d4;font-size:12px}section{display:grid;gap:7px;margin-bottom:10px}article{text-align:center;background:radial-gradient(ellipse at 50% 40%,#202e43,#101a2c 80%);border:1px solid #344962;padding:4px}canvas{image-rendering:pixelated;display:block;margin:auto}span{font-size:11px;color:#b8d7e8;text-transform:uppercase;display:block;padding-bottom:3px}';
                document.head.append(st);
                const main=document.createElement('main'); document.body.append(main);
                main.innerHTML='<h1>NEON SURVIVOR / BESTIARIO</h1><p>SPRITES DEL JUEGO · AMPLIADOS SIN SUAVIZADO PARA VER EL DETALLE</p>';
                const groups = [
                    ['boss', [ ['guardian','Guardián del Horizonte'],['core','Núcleo del Vacío'],['eternity','La Eternidad'] ],216,189,193],
                    ['pilot', [ ['default','Piloto base'],['ally','Copiloto'],['ember','Ascua'],['ion','Ion'],['void','Vacío'] ],140,106,108],
                    ['mob', [['drone','Dron'],['runner','Corredor'],['tank','Tanque'],['shooter','Tirador'],['splitter','Divisor'],['charger','Cargador'],['sniper','Francotirador'],['leech','Sanguijuela'],['warden','Custodio'],['herald','Heraldo'],['reaver','Segador'],['oracle','Oráculo']],108,104,101]
                ];
                let count=0;
                for (const [type,list,w,h,size] of groups) {
                    const section=document.createElement('section'); section.style.gridTemplateColumns='repeat('+Math.min(type === 'mob'?6:list.length,list.length)+', minmax(0,1fr))'; main.append(section);
                    for (const [key,label] of list) {
                        const card=document.createElement('article'), c=document.createElement('canvas'), name=document.createElement('span');
                        c.width=w;c.height=h;name.textContent=label;card.append(c,name);section.append(card);const ctx=c.getContext('2d');
                        const draw= type==='boss' ? art.drawBoss(ctx,key,w/2,h/2,size) : type==='pilot' ? art.drawPilot(ctx,w/2,h/2,key,0,{size}) : art.drawMob(ctx,key,w/2,h/2,size);
                        if (!draw) throw Error('Missing art for '+key);
                        if (!ctx.getImageData(0,0,w,h).data.some((v,i)=>i%4===3 && v>0)) throw Error('Blank '+key);
                        count++;
                    }
                }
                return count;
            })()`);
            assert.equal(preview, 20);
            await h.shot(process.env.NEON_ART_PREVIEW);
            assert.deepEqual(errors, [], 'No hay excepciones JavaScript al dibujar el bestiario');
            console.log('OK: vista previa de los 20 sprites.');
            return;
        }
        // A persistent header, with exactly one central destination at a time.
        const consoleLayout = `(() => {
            const header=document.querySelector('.station-header').getBoundingClientRect();
            const nav=document.querySelector('.station-nav').getBoundingClientRect();
            const actions=document.querySelector('.top-actions').getBoundingClientRect();
            const tabs=[...document.querySelectorAll('.station-nav .module')].map(e=>e.getBoundingClientRect());
            const hero=document.querySelector('#playHome'), pane=document.querySelector('.station-console');
            return { fits: tabs.length===7 && new Set(tabs.map(t=>t.top)).size === (innerWidth<=420 ? 2 : 1)
                && tabs.every((t,i) => t.left>=nav.left && t.right<=nav.right+1 && (!i || tabs[i-1].top!==t.top || tabs[i-1].right<t.left))
                && actions.right<=header.right && (actions.bottom<=nav.top || nav.right<actions.left),
                visible: !hero.hidden && hero.offsetWidth>0,
                exclusive: hero.hidden===!pane.hidden,
                home: document.querySelector('#playHomeBtn').getAttribute('aria-current')==='page',
                navPosition: [nav.left,nav.top], actionsPosition: [actions.right,actions.top],
                center: Math.abs((hero.hidden ? pane : hero).getBoundingClientRect().left+(hero.hidden ? pane : hero).offsetWidth/2-innerWidth/2)<10 };
        })()`;
        const walletPosition = `(() => {
            const amount = document.querySelector('#wallet'), badge = amount.closest('.neon-balance');
            const r = badge.getBoundingClientRect(), p = document.querySelector('#pilotBtn').getBoundingClientRect();
            const icon = badge.querySelector('svg');
            return { left: r.left>=0 && r.right<p.left && r.top===p.top, amount: amount.textContent,
                glow: getComputedStyle(icon).filter.includes('drop-shadow'), mark: icon.querySelector('use').getAttribute('href') };
        })()`;
        assert.deepEqual(await h.js(walletPosition), { left:true, amount:'0', glow:true, mark:'#neonCurrency' });
        await h.js("window.NeonHangar.recordRun({time:80, score:200, kills:8, rifts:0, mode:'solo'})");
        assert.deepEqual(await h.js(walletPosition), { left:true, amount:'44', glow:true, mark:'#neonCurrency' });
        const portraitOkay = `(() => {
            const c=document.querySelector('#pilotPortrait'), b=document.querySelector('#pilotBtn'), r=c.getBoundingClientRect();
            return c && b.textContent.includes('PILOTO INVITADO') && r.width>=24 && r.height>=24 &&
                r.left>=b.getBoundingClientRect().left && r.right<=b.getBoundingClientRect().right &&
                c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0);
        })()`;
        assert.ok(await h.js(portraitOkay),'retrato pixel art dibujado junto a la cuenta');
        const closedDesktop = await h.js(consoleLayout);
        assert.ok(closedDesktop.visible && closedDesktop.exclusive && closedDesktop.home && closedDesktop.fits && closedDesktop.center);
        if (process.env.NEON_HANGAR_PREVIEW) await h.shot(process.env.NEON_HANGAR_PREVIEW);
        assert.ok(await h.js(`!document.querySelector('.station-kicker,#hangarClose,#hangarTitle,#hangarKicker')
            && document.querySelector('.station-nav .module').getBoundingClientRect().height <= 44
            && document.querySelector('#pilotBtn').getBoundingClientRect().height <= 38`));
        const upgradesScroll = `(() => {
            const b=document.querySelector('#hangarBody'), list=b.querySelector('.upgrade-purchases'), pilot=b.querySelector('.pilot-summary');
            const before=pilot.getBoundingClientRect().y;
            const cards=[...list.querySelectorAll(':scope > .shop-item')].map(e=>e.getBoundingClientRect());
            const paired=cards.length===8 && cards.every((r,i) => i%2 ? r.top===cards[i-1].top && r.left>cards[i-1].right : !i || r.top>cards[i-2].bottom);
            const compact=cards.every(r=>r.height<=86) && [...list.querySelectorAll('.upgrade-card-meta')].every(e=>e.scrollWidth<=e.clientWidth+1);
            const candidate=list.lastElementChild;
            const extra=list.scrollHeight<=list.clientHeight?document.createElement('span'):null;
            if(extra){extra.style.cssText='grid-column:1/-1;height:180px';list.append(extra);}
            const rowBefore=candidate.getBoundingClientRect().y;
            list.scrollTop=70;
            const moved=list.scrollTop>0 && candidate.getBoundingClientRect().y<rowBefore;
            const pinned=pilot.getBoundingClientRect().y===before && b.scrollTop===0 && getComputedStyle(b).overflowY==='hidden';
            list.scrollTop=0;
            extra?.remove();
            if (!compact || !moved || !pinned || !paired) throw Error(JSON.stringify({paired,compact,moved,pinned, heights:cards.map(r=>r.height), widths:[...list.querySelectorAll('.upgrade-card-meta')].map(e=>[e.scrollWidth,e.clientWidth])}));
            const init=list.querySelector('.starter-training'), starters=init.querySelectorAll('article');
            return getComputedStyle(list).overflowY==='auto' && list.tabIndex===0 && starters.length===2 &&
                init.querySelector('[aria-label*="3.000 neones"]')?.disabled && init.querySelector('[aria-label*="6.000 neones"]')?.disabled;
        })()`;
        const panelState = `(() => {
            const panel=document.querySelector('#hangarPanel');
            return { open:!panel.hidden, inline:!panel.closest('.station-console')?.contains(document.querySelector('.station-nav')),
                modal:!!document.querySelector('dialog[open]'), title:panel.getAttribute('aria-label') };
        })()`;
        for (const [module, title] of [['shop','TIENDA DE NEONES'],['locker','TAQUILLA'],['upgrades','MEJORAS'],['missions','MISIONES'],['ranking','RANKINGS'],['partidas','PARTIDAS'],['account','CUENTA DE PILOTO'],['settings','AJUSTES']]) {
            await h.js(`document.querySelector('[data-panel="${module}"]').click()`);
            assert.deepEqual(await h.js(panelState), { open:true, inline:true, modal:false, title });
            assert.ok(await h.js("!/Saldo disponible/i.test(document.querySelector('#hangarBody').textContent)"));
            if (module === 'missions') assert.ok(await h.js("/DIARIAS.*SEMANALES/s.test(document.querySelector('#hangarBody').textContent) && !document.querySelector('#hangarBody').textContent.includes('PERMANENTES')"));
            if (module === 'upgrades') assert.ok(await h.js(upgradesScroll), 'mejoras en dos columnas y con scroll propio en escritorio');
            assert.deepEqual(await h.js(consoleLayout), {...closedDesktop, visible:false, home:false});
            assert.equal(await h.js(`document.querySelector('[data-panel="${module}"]').getAttribute('aria-expanded')`), 'true');
        }
        assert.ok(await h.js("document.querySelector('#adjust-sound') && document.activeElement.id === 'hangarPanel'"));
        if (process.env.NEON_MODULE_PREVIEW) {
            await h.js("document.querySelector('[data-panel=shop]').click()");
            await h.shot(process.env.NEON_MODULE_PREVIEW);
            await h.js("document.querySelector('[data-panel=settings]').click()");
        }
        await h.js("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))");
        assert.ok(!(await h.js(panelState)).open);
        assert.equal(await h.js('document.activeElement.id'), 'settingsBtn');
        await h.js("document.querySelector('[data-panel=shop]').click()");
        await h.js("document.querySelector('#playHomeBtn').focus(); document.querySelector('#playHomeBtn').click()");
        assert.equal(await h.js("document.activeElement.id"), "playHomeBtn");
        assert.deepEqual(await h.js(consoleLayout), closedDesktop);
        assert.ok(await h.js("!document.getElementById('netLobby').open && document.getElementById('game').classList.contains('hidden')"));
        await h.js("document.querySelector('[data-panel=shop]').click()");
        await h.js("[...document.querySelectorAll('#hangarBody button')].find(x=>x.textContent==='Conjuntos').click()");
        assert.ok(await h.js(`(() => {
            const card=document.querySelector('[data-shop-item=holiday]'), c=card?.querySelector('canvas');
            if (!c || card.querySelector('.neon-price')?.getAttribute('aria-label')!=='Comprar Nochebuena por 2.000 neones' || !c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)) return false;
            if(!card.querySelector('.neon-price').disabled) return false;
            card.querySelector('[aria-label="Ver y probar Nochebuena"]').click();
            const b=document.querySelector('#hangarBody'), preview=b.querySelector('.locker-preview');
            return preview?.textContent.includes('Nochebuena') && preview.textContent.includes('SIN EQUIPAR') &&
                !b.querySelector('.neon-price') && NeonHangar.loadout().suit.helmet==='default';
        })()`), 'Nochebuena se dibuja y deja probar el conjunto sin saldo');
        await h.js("document.querySelector('[data-panel=locker]').click()");
        if (process.env.NEON_LOCKER_DESKTOP || process.env.NEON_UPGRADES_DESKTOP) {
            await h.js("document.querySelector('[data-panel=locker]').click()");
            if (process.env.NEON_LOCKER_DESKTOP) await h.shot(process.env.NEON_LOCKER_DESKTOP);
            await h.js("document.querySelector('[data-panel=upgrades]').click()");
            if (process.env.NEON_UPGRADES_DESKTOP) await h.shot(process.env.NEON_UPGRADES_DESKTOP);
            await h.js("document.querySelector('[data-panel=upgrades]').click()");
        }
        await h.viewport(320,740);
        try {
            await h.js("document.querySelector('#playHomeBtn').focus()");
            const closedMobile = await h.js(consoleLayout);
            assert.ok(await h.js(portraitOkay),'el retrato y el nombre siguen visibles a 320 px');
            assert.ok(closedMobile.visible && closedMobile.exclusive && closedMobile.home && closedMobile.fits && closedMobile.center);
            if (process.env.NEON_HANGAR_MOBILE) await h.shot(process.env.NEON_HANGAR_MOBILE);
            assert.deepEqual(await h.js(walletPosition), { left:true, amount:'44', glow:true, mark:'#neonCurrency' });
            await h.js("document.querySelector('[data-panel=locker]').click()");
            assert.deepEqual(await h.js(consoleLayout), {...closedMobile, visible:false, home:false});
            if (process.env.NEON_MODULE_MOBILE) await h.shot(process.env.NEON_MODULE_MOBILE);
            assert.ok(await h.js("document.querySelectorAll('.pilot-collection-card').length===5 && !document.querySelector('.roster-customize,.suit-options')"));
            await h.js("document.querySelector('[data-roster-pilot=explorer]').click(); document.querySelector('.roster-customize').click()");
            assert.ok(await h.js("document.documentElement.scrollWidth <= innerWidth && document.querySelector('#hangarPanel').getBoundingClientRect().right <= innerWidth"));
            assert.ok(await h.js(`(() => {
                const b=document.querySelector('#hangarBody'), options=b.querySelector('.suit-options'), tabs=b.querySelector('.suit-tabs');
                const clone=options.lastElementChild.cloneNode(true), before=tabs.getBoundingClientRect().y;
                clone.style.height='520px'; options.append(clone); options.scrollTop=70;
                const independent=options.scrollTop>0 && tabs.getBoundingClientRect().y===before;
                clone.remove(); options.scrollTop=0;
                return independent && b.textContent.includes('PERSONALIZAR TRAJE') && !b.textContent.includes('MEJORAS PERMANENTES') &&
                    !!b.querySelector('.locker-preview canvas') && !document.querySelector('.station-nav canvas') &&
                    getComputedStyle(b).overflowY==='hidden' && getComputedStyle(options).overflowY==='auto' &&
                    getComputedStyle(document.documentElement).scrollbarWidth==='thin' && getComputedStyle(options).scrollbarWidth==='thin';
            })()`));
            if (process.env.NEON_LOCKER_PREVIEW) await h.shot(process.env.NEON_LOCKER_PREVIEW);
            assert.ok(await h.js(`(() => {
                const read=()=>document.querySelector('.locker-preview canvas').toDataURL();
                const before=read(), portrait=document.querySelector('#pilotPortrait'), face=portrait.toDataURL(), beforeState=JSON.stringify(NeonHangar.loadout().suit);
                [...document.querySelectorAll('.suit-options button')].find(x=>x.textContent==='Probar'&&!x.disabled).click();
                return read()!==before && portrait.toDataURL()===face && JSON.stringify(NeonHangar.loadout().suit)===beforeState &&
                    document.querySelector('.locker-preview').textContent.includes('SIN EQUIPAR');
            })()`));
            assert.ok(await h.js(`(() => {
                const b=document.querySelector('#hangarBody'), wallet=document.querySelector('#wallet');
                const tab=label=>[...b.querySelectorAll('.suit-tabs button')].find(x=>x.textContent===label).click();
                const testItem=label=>[...b.querySelectorAll('.suit-options article')].find(x=>x.textContent.startsWith(label));
                const proof=()=>b.querySelector('.locker-preview canvas').toDataURL();
                tab('Forma'); const first=proof(), bastion=testItem('Bastión');
                if(bastion.querySelector('.neon-price') || !bastion.textContent.includes('Ir a la Tienda')) return false;
                bastion.querySelector('button').click(); const second=proof();
                tab('Estampado'); if(proof()!==second) return false;
                testItem('Zona de riesgo').querySelector('button').click();
                return first!==second && second!==proof() && wallet.textContent==='44' &&
                    NeonHangar.loadout().suit.shape==='standard' && NeonHangar.loadout().suit.pattern==='none' &&
                    b.querySelector('figcaption').textContent.includes('Bastión · Zona de riesgo');
            })()`), 'forma y estampado combinables, incluso sin saldo para comprarlos');
            await h.js("document.querySelector('[data-panel=upgrades]').click()");
            assert.deepEqual(await h.js(consoleLayout), {...closedMobile, visible:false, home:false});
            assert.ok(await h.js(`(() => {
                const b=document.querySelector('#hangarBody'), c=b.querySelector('.pilot-summary canvas'), stats=b.querySelector('.pilot-stats');
                return c && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0) &&
                    stats.querySelectorAll('dd').length===8 && c.getBoundingClientRect().bottom<=stats.getBoundingClientRect().top &&
                    b.textContent.includes('MEJORAS PERMANENTES') && !b.querySelector('.suit-options');
            })()`));
            assert.ok(await h.js(upgradesScroll), 'mejoras en dos columnas y con scroll propio en móvil');
            if (process.env.NEON_UPGRADES_PREVIEW) await h.shot(process.env.NEON_UPGRADES_PREVIEW);
            await h.js("document.querySelector('[data-panel=upgrades]').click()");
            assert.ok(!(await h.js(panelState)).open);
        } finally { await h.viewport(1240,805) }
        if (process.env.NEON_MENU_TEST) {
            assert.deepEqual(errors, [], 'Sin errores JavaScript en las transiciones del hangar');
            console.log('OK: navegación, foco, Jugar y módulos en escritorio y móvil.');
            return;
        }
        // Test the permanent unlock against the real game in an isolated browser profile.
        const shopUrl = await h.js('location.href'), shopKey = 'neon-survivor.hangar.local.v1';
        const shopSave = await h.js('localStorage.getItem(' + JSON.stringify(shopKey) + ')');
        await h.js('localStorage.setItem(' + JSON.stringify(shopKey) + ',JSON.stringify({profile:{neons:13100}}))');
        await h.visit(shopUrl);
        await h.js("document.querySelector('[data-panel=upgrades]').click()");
        assert.ok(await h.js('(' + (() => {
            const b = [...document.querySelectorAll('.upgrade-purchases button')].find(x => x.getAttribute('aria-label')?.includes('arma principal'));
            if (!b || b.disabled || !b.textContent.includes('10.000')) return false;
            b.scrollIntoView({block:'nearest'}); b.click(); return true;
        }).toString() + ')()'), 'selector comprable por 10.000 neones');
        await until(() => h.js('(' + (() => {
            const pick = document.querySelector('[data-skill-picker="explorer-weapon"]');
            return pick?.querySelectorAll('[data-skill-id] svg').length === 5 && document.getElementById('wallet').textContent === '3.100';
        }).toString() + ')()'), 'selector y cobro único en navegador');
        await h.js('(' + (() => {
            const pick = document.querySelector('[data-skill-picker="explorer-weapon"]');
            pick.querySelector('summary').click(); pick.querySelector('[data-skill-id=scatter]').click();
        }).toString() + ')()');
        assert.ok(await h.js('(' + (() => {
            const b = document.querySelector('[aria-label^="Desbloquear Autohabilidad"]');
            if (!b || b.disabled || !b.textContent.includes('3.000')) return false;
            b.scrollIntoView({block:'nearest'}); b.click(); return true;
        }).toString() + ')()'), 'Autohabilidad comprable por 3.000 neones');
        await until(() => h.js("NeonHangar.loadout().autoSkill && document.getElementById('wallet').textContent==='100'"), 'Autohabilidad activa y saldo exacto');
        await h.visit(shopUrl);
        assert.equal(await h.js('NeonHangar.loadout().weapon'),'scatter');
        assert.equal(await h.js('NeonHangar.loadout().autoSkill'),true);
        await h.click('startBtn');
        await until(() => text(h,'weaponName').then(name=>name==='REFRACTOR'), 'arma inicial real en el HUD');
        await h.js(shopSave === null ? 'localStorage.removeItem('+JSON.stringify(shopKey)+')' :
            'localStorage.setItem('+JSON.stringify(shopKey)+','+JSON.stringify(shopSave)+')');
        await h.visit(shopUrl);
        // Exercise the real entry point before using the disposable fixture for controlled late-game state.
        await h.click('startBtn'); await until(() => h.js("document.querySelectorAll('.neon-skill.is-empty').length===4"), 'run real sin habilidades');
        await h.visit(pathToFileURL(path.join(fixture,'public','index.html')).href);
        if (process.argv.includes('--preview')) await h.shot('preview-menu.png');
        await h.click('startBtn'); await until(() => text(h, 'district'), 'distrito inicial');
        assert.equal(await text(h, 'runMode'), 'EN SOLITARIO');
        await until(() => h.js('document.querySelectorAll(".neon-skill.is-empty").length===4'), 'cuatro habilidades');
        assert.equal(await h.js("document.querySelectorAll('.neon-skill.is-empty').length"), 4);
        assert.equal(await h.js("document.querySelectorAll('#mini,#tTime,.game-screen>.side').length"), 0);
        await until(() => h.js("!!document.querySelector('#clockGlyphs').getAttribute('d')"), 'reloj de píxeles');
        assert.equal(await text(h, 'sHp'), '100/100');
        assert.equal(await text(h, 'sXp'), '0/25');
        assert.ok(await h.js(`(() => {
            const bar=document.querySelector('.bars .bar'), b=bar.getBoundingClientRect();
            const face=getComputedStyle(document.querySelector('#hpFill')).backgroundImage;
            return b.width>innerWidth*.27 && b.height>=23 && face.includes('repeating-linear-gradient');
        })()`), 'barras más anchas y con segmentos de píxeles');
        assert.match(await text(h, 'statDamage'), /^\d+(,\d+)? PV\/s$/);
        assert.match(await text(h, 'statRegen'), /^\d+(,\d+)? PV\/s$/);
        assert.equal(await h.js(`[...document.querySelectorAll('.pilot-metrics dd')].slice(2).every(e=>e.textContent.endsWith('%'))`), true);
        const telemetryArt = await h.js(`[...document.querySelectorAll('.pilot-metrics dt img')].map(img=>[img.dataset.telemetryIcon,img.src===window.NeonAbilityArt.uri(img.dataset.telemetryIcon)])`);
        assert.deepEqual(telemetryArt.map(([key])=>key),['cannon','regen','helmet','trigger','engine','recharge','xp','magnet','multishot','piercing','accelerator','aegis']);
        assert.ok(telemetryArt.every(([,shared])=>shared));
        assert.equal(await h.js(`document.querySelector('#healthMeter').getAttribute('aria-valuetext')`), '100/100');
        if (process.env.NEON_VITALS_PREVIEW) {
            await until(() => h.js("!document.querySelector('#levelBanner').classList.contains('show')"), 'captura de HUD sin aviso de oleada');
            await h.shot(process.env.NEON_VITALS_PREVIEW+'-desktop.png');
            await h.viewport(390,720);
            try {
                assert.equal(await h.js(`document.querySelector('.pilot-metrics').getBoundingClientRect().right < document.querySelector('#clockPixels').getBoundingClientRect().left`), true);
                await h.shot(process.env.NEON_VITALS_PREVIEW+'-mobile.png');
            } finally { await h.viewport(1360,1000); }
        }
        await h.key('Digit1', true); await h.key('Digit1', false);
        assert.equal(await cooling(h, 0), false);
        await acquireFirst(h, h, async t => {
            if (process.env.NEON_HUD_PREVIEW) await t.shot(process.env.NEON_HUD_PREVIEW);
            await t.viewport(390, 720);
            try {
                assert.ok(await t.js(`(() => {
                    const choices=[...document.querySelectorAll('.choice-row')].map(e=>e.getBoundingClientRect());
                    return choices.every((r,i) => r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && (!i || choices[i-1].bottom < r.top));
                })()`), 'las tres cartas forman filas completas en móvil');
                assert.equal(await t.js("getComputedStyle(document.querySelector('.clock-tower')).backgroundColor"), 'rgba(0, 0, 0, 0)');
                assert.ok(await t.js(`(() => {
                    const bar=document.querySelector('.bars').getBoundingClientRect();
                    const clock=document.querySelector('#clockPixels').getBoundingClientRect();
                    return bar.width>=innerWidth*.31 && bar.right+4<clock.left;
                })()`), 'barras y reloj separados en 390 px');
            } finally { await t.viewport(1240,805) }
        });
        await h.key('Digit1', true); await h.key('Digit1', false);
        await until(() => cooling(h, 0), 'recarga de la primera habilidad');
        assert.ok(await h.js("(()=>{const r=document.querySelector('#gameCanvas').getBoundingClientRect();return Math.abs(r.width-innerWidth)<=1&&Math.abs(r.height-innerHeight)<=1})()"), 'Canvas ocupa todo el viewport');
        await until(async () => (await h.js("(()=>{const c=document.querySelector('#gameCanvas');const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return new Set(Array.from({length:500},(_,i)=>a[(i*251*4)%a.length])).size})()")) > 8, 'primer fotograma con el mapa dibujado');
        await h.key('KeyA', true); await until(async () => Number((await text(h, 'sectorXY')).split(':')[0]) < 0, 'cruzar origen hacia coordenadas negativas', 6500); await h.key('KeyA', false);
        if (process.argv.includes('--preview')) await h.shot('preview-game.png');
        await h.visit(pathToFileURL(path.join(fixture,'public','index.html')).href);
        await h.click('localBtn'); assert.equal(await text(h, 'runMode'), 'COOPERATIVO LOCAL');
        await until(async () => /P2.*100\/100/.test(await text(h, 'allyState')), 'HUD local');
        await until(async () => (await text(h,'allyAbilities')) === '0 HABILIDADES LISTAS', 'P2 arranca sin habilidades');
        await acquireFirst(h);
        await until(async () => /1 HABILIDADES LISTAS/.test(await text(h, 'allyAbilities')), 'habilidad disponible para ambos pilotos');
        await h.key('Digit7', true); await h.key('Digit7', false);
        await until(async () => /0 HABILIDADES LISTAS/.test(await text(h, 'allyAbilities')), 'habilidad de P2 en el mismo teclado');
        assert.equal(await cooling(h, 0), false, 'La habilidad de P2 no consume la de P1');

        await h.js('window.__smokeSplit(true)');
        await until(() => h.js("document.querySelector('#game').classList.contains('is-split-view')"), 'pantalla dividida al alejarse');
        await h.js('window.__smokeSplit(false)');
        await until(() => h.js("!document.querySelector('#game').classList.contains('is-split-view')"), 'cámara compartida al acercarse');
        assert.equal(await h.js("getComputedStyle(document.querySelector('#gameCanvas')).cursor"),'none');
        assert.equal(await h.js("document.querySelector('#gameCanvas').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))"),false);
        console.log('OK: modo individual sin servidor, mapa con coordenadas negativas y cooperativo local.');

        const base = 'http://127.0.0.1:' + serverPort + '/';
        await h.visit(base);
        const icon = await fetch(base + 'favicon.svg');
        const guide = await fetch(base + 'como-jugar.html'); assert.equal(guide.status,200); assert.ok((await guide.text()).includes('Teclado'));
        assert.equal(icon.status, 200);
        assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
        assert.ok(await checkFavicon(h), 'favicon decodificable por LAN');
        assert.ok(await checkWordmark(h),'el título del banner también se sirve por LAN');
        await h.click('networkBtn'); await h.click('netCreate');
        const code = await until(async () => { const v = await text(h, 'roomToken'); return /^[A-Z0-9]{5}$/.test(v) && v }, 'creación de sala');
        const g = await tab(port); tabs.push(g); await g.visit(base); await g.click('networkBtn');
        await g.js("document.querySelector('#roomCode').value=" + JSON.stringify(code) + ";document.querySelector('#joinForm').requestSubmit()");
        await until(() => h.js("!document.querySelector('#netLaunch').disabled"), 'segundo jugador conectado');
        const full = await fetch(base + 'api/rooms/' + code + '/join', { method: 'POST' }); assert.equal(full.status, 409);
        await h.click('netLaunch'); await until(async () => (await text(g, 'runMode')) === 'COOPERATIVO EN RED' && await g.js("!document.querySelector('#game').classList.contains('hidden')"), 'replicación de partida');
        await until(async () => /P1.+HP/.test(await text(g, 'allyState')), 'HUD de invitado');
        const initial = await text(g, 'sectorXY'); await g.key('KeyD', true);
        await until(async () => (await text(g, 'sectorXY')) !== initial, 'movimiento del invitado transmitido', 6000); await g.key('KeyD', false);
        await acquireFirst(h, g);
        await g.key('Digit1', true); await g.key('Digit1', false);
        await until(async () => await cooling(g, 0), 'habilidad del invitado transmitida');
        assert.equal(await cooling(h, 0), false, 'Las recargas son independientes en red');
        const started = await text(g, 'runClock'); await until(async () => (await text(g, 'runClock')) !== started, 'reloj sincronizado');
        await Promise.all([h,g].map(t=>t.js(`(() => {
            const ctx=document.querySelector('#gameCanvas').getContext('2d'), stroke=ctx.stroke;
            ctx.stroke=function(...args){ if(this.strokeStyle==='#ffc7e7') window.__landingRingSeen=true; return stroke.apply(this,args); };
        })()`)));
        await h.js('window.__smokeLeap()');
        try {
            await Promise.all([h,g].map(t=>until(()=>t.js(t===h?'window.__smokeHostPaint(); window.__landingRingSeen':'window.__landingRingSeen'), 'círculo rosa de aterrizaje en LAN')));
            await Promise.all([h,g].map(t=>until(async()=>{ if(t===h) await h.js('window.__smokeHostPaint()'); return /^66\/100$/.test(await text(t,'sHp')); },'daño replicado al aterrizar')));
        } catch(e) {
            const evidence=await Promise.all([h,g].map(async t=>[await text(t,'bossName'),await text(t,'district'),await text(t,'sHp')]));
            throw Error(e.message+' '+JSON.stringify({evidence,errors}));
        }
        await g.click('leaveNet');
        await until(() => h.js("!document.querySelector('#pauseMenu').classList.contains('hidden')"), 'pausa al salir el compañero');
        await g.click('networkBtn');
        await g.js("document.querySelector('#roomCode').value=" + JSON.stringify(code) + ";document.querySelector('#joinForm').requestSubmit()");
        await until(() => g.js("!document.querySelector('#game').classList.contains('hidden')"), 'el invitado vuelve a la sala');
        await h.click('quitBtn');
        await until(async () => /ABANDONADA/.test(await text(g, 'endTitle')), 'retirada del anfitrión reflejada en el invitado');
        await h.click('menuBtn');
        assert.deepEqual(errors, [], 'No hay excepciones JavaScript');
        console.log('OK: sala de dos plazas, sincronización entre pestañas, movimiento, habilidad, reconexión y cierre de sala.');
    } finally {
        for (const t of tabs) t.close(); browser?.kill(); server?.kill(); await delay(450); await fs.rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 120 }).catch(() => { })
    }
}
main().catch(e => { console.error(e); process.exitCode = 1 });
