'use strict';
// Run with Node.js. The server relays messages; the host browser runs the simulation.
const http = require('node:http');
const fs = require('node:fs/promises');
const os = require('node:os');
const { randomInt, randomBytes } = require('node:crypto');
const path = require('node:path');
const { existsSync } = require('node:fs');
const { config, supportFormId } = require('./config.cjs');
const cosmetics = require('../public/game/suits.js');
const pilots = require('../public/game/pilots.js');
const { normalizeExclusions, owns } = require('../public/game/skills.js');
const { normalizeWeapon } = require('../public/game/ship-encounters.js');
const root = path.resolve(__dirname, '..');
const envFile = path.join(root, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);
const pages = ['index.html', 'como-jugar.html', 'ui/guide.css', 'game/ship-art.js', 'game/ship-encounters.js', 'favicon.svg', 'wordmark.svg', 'ui/style.css', 'ui/missions.js', 'ui/hangar.js', 'game/game.js', 'game/pixel-art.js', 'game/mob-art.js', 'game/boss-art.js', 'game/sprite-art.js', 'game/world.js', 'game/andromeda-world.js', 'game/andromeda-objects.js', 'game/andromeda-combat.js', 'game/campaign.js', 'game/expeditions.js', 'game/expeditions-data.js', 'game/enemies.js', 'game/skills.js', 'game/ability-art.js', 'game/combat-art.js', 'game/hud.css', 'ui/menu.css', 'ui/galaxies.css', 'ui/galaxies.js', 'ui/locker.css', 'ui/flight-history.css', 'game/darkness.js', 'game/rift-event.js', 'game/suits.js', 'game/pilots.js', 'ui/pilots.css', 'ui/attract.js', 'online/snapshot.js', 'online/lan.js', 'online/cloud.js'];
const files = new Map(pages.map(f => ['/' + f, path.join(root, 'public', f)]));
files.set('/', files.get('/index.html'));
files.set('/online/sdk.js', path.join(root, 'dist', 'online', 'sdk.js'));
const mime = { '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', limit = 232 * 1024, rooms = new Map(), ttl = 90_000;
const member = () => ({ token: randomBytes(18).toString('hex'), stream: null, last: Date.now(), rateAt: 0, rate: 0 });
function json(res, status, body) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(body)) }
function noContent(res) { res.writeHead(204, { 'Cache-Control': 'no-store' }); res.end() }
function event(peer, name, data) {
    const stream = peer?.stream; if (!stream || stream.destroyed) return;
    if (stream.writableLength > 480 * 1024) { stream.destroy(); return }
    stream.write('event: ' + name + '\ndata: ' + JSON.stringify(data) + '\n\n');
}
function notify(room) { const data = { host: !!room.host.stream, guest: !!room.guest?.stream }; event(room.host, 'lobby', data); event(room.guest, 'lobby', data) }
function drop(room) { rooms.delete(room.code); event(room.guest, 'lobby', { host: false, guest: !!room.guest?.stream }); room.host.stream?.end(); room.guest?.stream?.end() }
function newCode() { let code; do { code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('') } while (rooms.has(code)); return code }
function sameOrigin(req) { const f = req.headers['sec-fetch-site'], origin = req.headers.origin; if (f === 'cross-site') return false; if (!origin) return true; try { return new URL(origin).host === req.headers.host } catch { return false } }
function readPacket(req, res, done) {
    let size = 0, large = false; const chunks = [];
    if (Number(req.headers['content-length']) > limit) { json(res, 413, { error: 'Mensaje demasiado grande.' }); req.resume(); return }
    req.on('data', chunk => {
        if (large) return;
        size += chunk.length; if (size > limit) { large = true; chunks.length = 0; json(res, 413, { error: 'Mensaje demasiado grande.' }); return }
        chunks.push(chunk)
    });
    req.on('end', () => { if (large) return; try { done(JSON.parse(Buffer.concat(chunks).toString('utf8'))) } catch { if (!res.headersSent) json(res, 400, { error: 'Mensaje inválido.' }) } })
}
const server = http.createServer(async (req, res) => {
    let pathname; try { pathname = new URL(req.url, 'http://local').pathname } catch { return json(res, 400, { error: 'Dirección inválida.' }) }
    const method = req.method;
    if (pathname === '/api/config' && method === 'GET') return json(res, 200, { supabase: config(), lan: true, supportFormId: supportFormId() });
    if ((method === 'GET' || method === 'HEAD') && files.has(pathname)) {
        const file = files.get(pathname);
        try {
            const data = await fs.readFile(file);
            res.writeHead(200, { 'Content-Type': mime[path.extname(file)], 'Content-Length': data.length, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
            res.end(method === 'HEAD' ? undefined : data)
        } catch { return json(res, 404, { error: 'Archivo no encontrado.' }) }
        return
    }
    if (!pathname.startsWith('/api/')) return json(res, 404, { error: 'Página no encontrada.' });
    if (!sameOrigin(req)) return json(res, 403, { error: 'El origen no está autorizado.' });
    if (pathname === '/api/rooms' && method === 'POST') {
        if (rooms.size >= 32) return json(res, 503, { error: 'Hay demasiadas salas abiertas.' });
        const code = newCode(), room = { code, host: member(), guest: null, snapshot: null };
        rooms.set(code, room); return json(res, 201, { code, token: room.host.token, role: 'host' })
    }
    const join = /^\/api\/rooms\/([A-Z0-9]{5})\/join$/.exec(pathname);
    if (join && method === 'POST') {
        const room = rooms.get(join[1]);
        if (!room) return json(res, 404, { error: 'No existe esa sala. Revisa el código.' });
        if (room.guest?.stream || room.guest && Date.now() - room.guest.last < 12_000) return json(res, 409, { error: 'La sala ya tiene dos jugadores.' });
        room.guest = member(); return json(res, 200, { code: room.code, token: room.guest.token, role: 'guest' })
    }
    const route = /^\/api\/rooms\/([A-Z0-9]{5})\/([a-f0-9]{36})(?:\/(events|packet))?$/.exec(pathname);
    if (!route) return json(res, 404, { error: 'Ruta no encontrada.' });
    const room = rooms.get(route[1]), isHost = room?.host.token === route[2];
    const peer = isHost ? room.host : room?.guest?.token === route[2] ? room.guest : null;
    if (!peer) return json(res, 404, { error: 'Esta sesión ya no existe.' });
    peer.last = Date.now();
    if (method === 'GET' && route[3] === 'events') {
        if (peer.stream) { const old = peer.stream; peer.stream = null; old.end() }
        res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no', 'Referrer-Policy': 'no-referrer' });
        res.write('retry: 1500\n\n'); peer.stream = res; notify(room);
        if (!isHost && room.snapshot) event(peer, 'packet', room.snapshot);
        res.on('close', () => { if (peer.stream === res) { peer.stream = null; peer.last = Date.now(); notify(room) } });
        return
    }
    if (method === 'DELETE' && !route[3]) {
        if (isHost) drop(room); else { const stream = peer.stream; room.guest = null; peer.stream = null; stream?.end(); notify(room); event(room.host, 'packet', { type: 'input', keys: [] }) }
        return noContent(res)
    }
    if (method === 'POST' && route[3] === 'packet') {
        if (Date.now() - peer.rateAt >= 1000) { peer.rateAt = Date.now(); peer.rate = 0 }
        if (++peer.rate > 70) { req.resume(); return json(res, 429, { error: 'Demasiados mensajes.' }) }
        return readPacket(req, res, data => {
            if (!data || data.type !== (isHost ? 'state' : 'input')) return json(res, 400, { error: 'Tipo de mensaje inválido.' });
            if (isHost) { room.snapshot = data; event(room.guest, 'packet', data) }
            else {
                const keys = Array.isArray(data.keys) ? data.keys.filter(k => typeof k === 'string' && /^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(k)).slice(0, 8) : [];
                const l = data.loadout;
                const validLevel = n => Number.isInteger(n) && n >= 0 && n <= 5 ? n : 0;
                const suit = l?.suit && typeof l.suit === 'object' ? cosmetics.normalize(l.suit, l.skin) : undefined;
                const pilotClass = pilots.normalize(l?.pilotClass);
                const starter = pilotClass==='explorer' ? cosmetics.normalizeStarter(l?.starter) : [0,1].map(i=>owns(pilotClass,l?.starter?.[i]) && l.starter[i]!==pilots.get(pilotClass).skill && (i===0||l.starter[0]!==l.starter[1]) ? l.starter[i] : null);
                const loadout = l && typeof l === 'object' ? { pilotClass, pilotLook:cosmetics.normalizePilotLook(pilotClass,l.pilotLook), skin: Object.hasOwn(cosmetics.colours, l.skin) ? l.skin : 'default', suit, hp: validLevel(l.hp), dmg: validLevel(l.dmg), speed: validLevel(l.speed), regen: validLevel(l.regen), armor: validLevel(l.armor), ability: validLevel(l.ability), xp: validLevel(l.xp), mag: validLevel(l.mag), starter, skillExclusions: normalizeExclusions(l.skillExclusions).map(id=>id && owns(pilotClass,id) && id!==pilots.get(pilotClass).skill && !starter.includes(id)?id:null), weapon: normalizeWeapon(l.weapon), autoSkill: l.autoSkill === true } : undefined;
                event(room.host, 'packet', { type: 'input', keys, s0: data.s0, s1: data.s1, s2: data.s2, s3: data.s3, pick: data.pick, choice: data.choice, level: data.level, pilotName: typeof data.pilotName === 'string' && /^[a-z0-9][a-z0-9_]{2,23}$/i.test(data.pilotName) ? data.pilotName : '', loadout })
            }
            noContent(res)
        })
    }
    json(res, 405, { error: 'Acción no permitida.' })
});
setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
        if (!room.host.stream && now - room.host.last > ttl) { drop(room); continue }
        for (const p of [room.host, room.guest]) if (p?.stream && !p.stream.destroyed) p.stream.write(': keepalive\n\n');
    }
}, 10_000).unref();
const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT), bind = process.env.HOST || '0.0.0.0';
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? 'Ese puerto ya está en uso. Cambia PORT o cierra el otro servidor.' : e.message); process.exitCode = 1 });
server.listen(port, bind, () => {
    const p = server.address().port; console.log('NEON SURVIVOR: http://localhost:' + p);
    if (bind === '0.0.0.0') for (const nic of Object.values(os.networkInterfaces())) for (const ip of nic || []) if (ip.family === 'IPv4' && !ip.internal) console.log('  En la red local: http://' + ip.address + ':' + p)
});
