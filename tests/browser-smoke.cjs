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
        async visit(url) { await call('Page.navigate', { url }); await until(() => js("document.readyState==='complete' && !!window.NeonArt && !!document.querySelector('#localBtn')"), 'cargar juego') },
        async click(id) { await js("document.getElementById(" + JSON.stringify(id) + ").click()") },
        js,
        async viewport(width, height) { await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }) },
        async key(code, down) { await call('Input.dispatchKeyEvent', { type: down ? 'rawKeyDown' : 'keyUp', code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code, windowsVirtualKeyCode: code === 'ArrowDown' ? 40 : code === 'ArrowUp' ? 38 : code === 'Space' ? 32 : code === 'Enter' ? 13 : code === 'ShiftRight' ? 16 : code.startsWith('Key') ? code.charCodeAt(3) : 0 }) },
        async shot(name) { const { data } = await call('Page.captureScreenshot', { format: 'png' }); await fs.writeFile(name, Buffer.from(data, 'base64')) }
    }
}
const cooling = (tab, slot) => tab.js('document.querySelectorAll(".neon-skill")[' + slot + '].classList.contains("is-cooling")');
const text = (tab, id) => tab.js("document.getElementById(" + JSON.stringify(id) + ").textContent");
async function main() {
    const exe = apps.find(p => p && existsSync(p)); if (!exe) throw Error('Chrome/Edge no encontrado. Define CHROME_PATH.');
    const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'neon-smoke-')); let browser, server; const tabs = [];
    try {
        server = spawn(process.execPath, ['server/lan.cjs'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: '0', HOST: '127.0.0.1' }, windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] });
        let captured = ''; server.stdout.on('data', d => captured += d.toString());
        const serverPort = await until(() => captured.match(/localhost:(\d+)/)?.[1], 'arranque del servidor');
        browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--disable-background-networking', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--window-size=1240,805', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
        const port = await until(async () => (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0], 'arranque de Chrome');
        const h = await tab(port); tabs.push(h);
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
        await h.visit(pathToFileURL(path.join(__dirname, '..', 'public', 'index.html')).href);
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
        if (process.argv.includes('--preview')) await h.shot('preview-menu.png');
        await h.click('startBtn'); await until(() => text(h, 'district'), 'distrito inicial');
        assert.equal(await text(h, 'runMode'), 'EN SOLITARIO');
        await until(() => h.js('document.querySelectorAll(".neon-skill").length===4'), 'cuatro habilidades');
        await h.key('Digit1', true); await h.key('Digit1', false);
        await until(() => cooling(h, 0), 'recarga de impulso');
        assert.ok(await h.js("(()=>{const r=document.querySelector('#gameCanvas').getBoundingClientRect();return Math.abs(r.width-innerWidth)<=1&&Math.abs(r.height-innerHeight)<=1})()"), 'Canvas ocupa todo el viewport');
        await until(async () => (await h.js("(()=>{const c=document.querySelector('#gameCanvas');const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return new Set(Array.from({length:500},(_,i)=>a[(i*251*4)%a.length])).size})()")) > 8, 'primer fotograma con el mapa dibujado');
        await h.key('KeyA', true); await until(async () => Number((await text(h, 'sectorXY')).split(':')[0]) < 0, 'cruzar origen hacia coordenadas negativas', 6500); await h.key('KeyA', false);
        if (process.argv.includes('--preview')) await h.shot('preview-game.png');
        await h.visit(pathToFileURL(path.join(__dirname, '..', 'public', 'index.html')).href);
        await h.click('localBtn'); assert.equal(await text(h, 'runMode'), 'COOPERATIVO LOCAL');
        await until(async () => /P2.*100\/100/.test(await text(h, 'allyState')), 'HUD local');
        await h.key('ArrowDown', true); await h.key('Enter', true); await h.key('Enter', false); await delay(230); await h.key('ArrowDown', false);
        await until(async () => /3 HABILIDADES LISTAS/.test(await text(h, 'allyAbilities')), 'Nova de P2 en el mismo teclado');
        assert.equal(await cooling(h, 1), false, 'La Nova de P2 no consume la de P1');
        console.log('OK: modo individual sin servidor, mapa con coordenadas negativas y cooperativo local.');

        const base = 'http://127.0.0.1:' + serverPort + '/';
        await h.visit(base); await h.click('networkBtn'); await h.click('netCreate');
        const code = await until(async () => { const v = await text(h, 'roomToken'); return /^[A-Z0-9]{5}$/.test(v) && v }, 'creación de sala');
        const g = await tab(port); tabs.push(g); await g.visit(base); await g.click('networkBtn');
        await g.js("document.querySelector('#roomCode').value=" + JSON.stringify(code) + ";document.querySelector('#joinForm').requestSubmit()");
        await until(() => h.js("!document.querySelector('#netLaunch').disabled"), 'segundo jugador conectado');
        const full = await fetch(base + 'api/rooms/' + code + '/join', { method: 'POST' }); assert.equal(full.status, 409);
        await h.click('netLaunch'); await until(async () => (await text(g, 'runMode')) === 'COOPERATIVO EN RED' && await g.js("!document.querySelector('#game').classList.contains('hidden')"), 'replicación de partida');
        await until(async () => /P1.+HP/.test(await text(g, 'allyState')), 'HUD de invitado');
        const initial = await text(g, 'sectorXY'); await g.key('KeyD', true);
        await until(async () => (await text(g, 'sectorXY')) !== initial, 'movimiento del invitado transmitido', 6000); await g.key('KeyD', false);
        await g.key('Digit2', true); await g.key('Digit2', false);
        await until(async () => await cooling(g, 1), 'Nova del invitado transmitida');
        assert.equal(await cooling(h, 1), false, 'Las recargas son independientes en red');
        const started = await text(g, 'tTime'); await until(async () => (await text(g, 'tTime')) !== started, 'reloj sincronizado');
        await g.click('leaveNet');
        await until(() => h.js("!document.querySelector('#pauseMenu').classList.contains('hidden')"), 'pausa al salir el compañero');
        await g.click('networkBtn');
        await g.js("document.querySelector('#roomCode').value=" + JSON.stringify(code) + ";document.querySelector('#joinForm').requestSubmit()");
        await until(() => g.js("!document.querySelector('#game').classList.contains('hidden')"), 'el invitado vuelve a la sala');
        await h.click('quitBtn');
        await until(async () => /ANFITRIÓN DESCONECTADO/.test(await text(g, 'levelBanner')), 'aviso cuando sale el anfitrión');
        assert.deepEqual(errors, [], 'No hay excepciones JavaScript');
        console.log('OK: sala de dos plazas, sincronización entre pestañas, movimiento, Nova, reconexión y cierre de sala.');
    } finally {
        for (const t of tabs) t.close(); browser?.kill(); server?.kill(); await delay(450); await fs.rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 120 }).catch(() => { })
    }
}
main().catch(e => { console.error(e); process.exitCode = 1 });
