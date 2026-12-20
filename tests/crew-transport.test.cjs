
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../public/online/cloud.js'), 'utf8')
    .replace('    window.NeonCloud = {', "    window.__fixture = (db, id, name) => { client = db; session = {user:{id}}; state.name = name; init = Promise.resolve(status()); };\\n    window.NeonCloud = {".replace('\\n','\n'));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
test('private cloud transport tracks four portraits and keeps input at its chosen slot', async () => {
    const peers = new Map(), seatIds = new Map(), states = Object.create(null), log = [];
    function sync() { for (const p of peers.values()) p.callback('presence', 'sync', {}); }
    function makeUser(slot) {
        const uid = 'pilot-' + slot, name='pilot_' + slot, roster = [], packets = [];
        const ctx = vm.createContext({window:{NeonHangar:{loadout:()=>({skin:'ion',suit:{visor: 'ion'}})}},
            document:{currentScript:{src:'https://example.invalid/online/cloud.js'}},
            URL, location:{protocol:'https:'}, performance, setTimeout, clearTimeout, setInterval, clearInterval});
        vm.runInContext(source,ctx);
        const db = {
            async rpc(fun, args) {
                log.push([slot,fun,args]);
                if (fun === 'neon_crew_connect') {
                    seatIds.set(uid,slot);
                    return {data:{topic:'neon-room:test',code:'ABCDEF',role:slot?'guest':'host',slot}};
                }
                if (fun === 'neon_crew_leave') seatIds.delete(uid);
                return {data: true};
            },
            channel(topic, {config}) {
                assert.equal(topic,'neon-room:test'); assert.equal(config.private,true);
                const callbacks = {};
                const c = {
                    on(kind, {event}, fn){ callbacks[kind+':'+event]=fn; return c; },
                    callback(kind,event,p){ callbacks[kind+':'+event]?.(p); },
                    subscribe(fn) { peers.set(uid,c); queueMicrotask(()=>fn('SUBSCRIBED')); return c; },
                    async track(p) { states[uid]=[p]; sync(); return 'ok'; },
                    presenceState() {return states;},
                    async send(frame) {for(const [id,p] of peers) if(id!==uid) p.callback('broadcast',frame.event,{payload:frame.payload}); return 'ok';},
                };
                return c;
            },
            async removeChannel() { peers.delete(uid); delete states[uid]; sync(); }
        };
        ctx.window.__fixture(db,uid,name);
        return {roster,packets,open:()=>ctx.window.NeonCloud.open(slot?'ABCDEF':null,{
            lobby:i=>roster.push(i.seats),packet:p=>packets.push(p),error:()=>assert.fail('unexpected connection error'),
        })};
    }
    const users = [0,1,2,3].map(makeUser), conns=[];
    try {
        for(const user of users) conns.push(await user.open());
        const names = ['pilot_0','pilot_1','pilot_2','pilot_3'];
        for(const u of users) assert.deepEqual(Array.from(u.roster.at(-1),s=>s.name),names);
        await conns[0].launch([1,2,3]); assert.equal(log.at(-1)[1],'neon_crew_launch');
        for (const conn of conns.slice(1)) conn.send({type:'input',s0:1});
        for (let tries=0; tries<20 && users[0].packets.length<3; tries++) await pause(25);
        assert.deepEqual(Array.from(users[0].packets,p=>p.slot).sort((a,b)=>a-b),[1,2,3]);
        for(const u of users.slice(1)) assert.equal(u.packets.length,0);
        conns[0].send({type:'state',T:31});
        await pause(90);
        assert.ok(users.slice(1).every(u=>u.packets.at(-1)?.T===31));
        conns[2].close(); await pause(25);
        assert.deepEqual(Array.from(users[0].roster.at(-1),s=>s.slot),[0,1,3]);
    } finally {conns.forEach(c=>c.close()); await pause(25);}
});
