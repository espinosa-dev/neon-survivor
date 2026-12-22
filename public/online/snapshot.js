/* Render snapshots are not simulation checkpoints. Only guests consume this view. */
(() => {
    'use strict';
    const VERSION = 2;
    const ENTITY_BUDGET = 206 * 1024;
    const columns = {
        E: ['x','y','t','r','hp','max','c','ph','flightX','flightY','hit','burst','wind','guideAngle','targetMark','leap','brood','broodWind','fireFx','supportMark','enemyShield','shieldLeft','deckGuard','deckWarning','deckBeam','deck','echo','echoAttack'],
        B: ['x','y','vx','vy','c','hm','r','splash'],
        EB: ['x','y','vx','vy','r','art','color','plan','area','arm','detonate','flashArea'],
        G: ['x','y','core'], PK: ['x','y'],
        FX: ['x','y','s','l','m','c'], FT: ['x','y','t','l','c'], RG: ['x','y','r','l','c']
    };
    const limits = { E: 2656, B: 640, EB: 700, G: 820, PK: 128, FX: 70, FT: 44, RG: 36 };
    const enemyTypes = ['drone','runner','tank','shooter','splitter','charger','pincher','sniper','leech','warden','bomber','venom','seeker','miner','arc','harrier','pulse','medic','projector','sweeper','twister','herald','reaver','oracle'];
    const typeCodes = new Map(enemyTypes.map((key,i)=>[key,i]));
    const hitBits = new Set(['hit','wind','enemyShield','shieldLeft','broodWind','fireFx']);
    const encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;
    const bytes = frame => {
        const data = JSON.stringify(frame);
        return encoder ? encoder.encode(data).length : data.length * 2;
    };
    const movement = new Set(['E','B','EB','G','PK']);
    const integer = new Set(['x','y','vx','vy','flightX','flightY']);
    const number = (v, f) => Number.isFinite(v) ? Math.round(v * f) / f : null;
    const keep = (k, v) => typeof v === 'number' ? number(v, integer.has(k) ? 2 : 100) : v ?? null;
    const selected = (list, cap, newest) => list.length <= cap ? list : newest ? list.slice(-cap) : list.slice(0,cap);
    function makePacker() {
        let serial = 0, ids = new WeakMap();
        function id(o) {
            let key = ids.get(o);
            if (!key) { ids.set(o, ++serial); key = serial; }
            return key;
        }
        function pack(frame, crew) {
            const spots = crew.filter(p => p && !p.offline && (p.hp > 0 || p.id === 0));
            const near = (x,y) => spots.some(p => Math.abs(x - p.x) <= 2350 && Math.abs(y - p.y) <= 1800);
            const view = { wire: VERSION };
            for (const [k,keys] of Object.entries(columns)) {
                let list = frame[k].filter(o => o.core || near(o.x,o.y) || (k === 'E' && [o.targetMark,o.supportMark].some(mark=>mark && near(mark.x,mark.y))));
                if (k === 'G' && list.length > limits[k]) list = [...list.filter(o=>o.core),...list.filter(o=>!o.core).slice(-(limits[k]-1))];
                list = selected(list,limits[k],['FX','FT','RG'].includes(k));
                view[k] = list.map(o => {
                    const row = movement.has(k) ? [id(o)] : [];
                    for (const key of keys) {
                        const value = o[key];
                        row.push(k === 'E' && key === 't' ? typeCodes.get(value) ?? keep(key,value)
                            : k === 'E' && hitBits.has(key) && value === 0 ? null : keep(key,value));
                    }
                    while (row.at(-1) === null) row.pop();
                    return row;
                });
            }
            if (view.E.length > 900 && bytes(view) > ENTITY_BUDGET) {
                // In massive crowds shed decorations before geometry. Preserve hostile shots
                // and all occupied positions so other pilots don't get hit by invisible mobs.
                const coreIndex=columns.G.indexOf('core')+1;
                view.FX=[]; view.FT=[]; view.RG=[];
                view.G=view.G.filter(row=>row[coreIndex]).concat(view.G.filter(row=>!row[coreIndex]).slice(-240));
                view.B=view.B.slice(-240);
                if (bytes(view) > ENTITY_BUDGET) {
                    const priority = row=>spots.some(p=>Math.abs(p.x-row[1])<920 && Math.abs(p.y-row[2])<620);
                    for (const row of view.E) if (!priority(row)) row.splice(9);
                    if (bytes(view) > ENTITY_BUDGET) {
                        // Only the fullest synthetic cases need reduced warnings. Rank nearby
                        // threats first; basic enemy appearance and hit positions stay intact.
                        let detailed=0;
                        for (const row of view.E) if (row.length>9 && (!priority(row) || ++detailed>180)) row.splice(9);
                    }
                }
            }
            return view;
        }
        return { pack, reset(){ serial = 0; ids = new WeakMap(); } };
    }
    function unpack(frame) {
        if (frame.wire !== VERSION && frame.wire !== 1) return frame.wire == null ? frame : null;
        const view = { ...frame };
        for (const [k,keys] of Object.entries(columns)) {
            const source = frame[k];
            if (!Array.isArray(source) || source.length > limits[k]) return null;
            const offset = movement.has(k) ? 1 : 0;
            view[k] = [];
            for (const row of source) {
                if (!Array.isArray(row) || row.length > offset + keys.length || !Number.isFinite(row[offset]) ||
                    !Number.isFinite(row[offset+1]) || (offset && !Number.isSafeInteger(row[0]))) continue;
                const o = offset ? { wireId:row[0] } : {};
                for(let i=0;i<keys.length;i++) if (row[i+offset] != null) o[keys[i]] = row[i+offset];
                if (k==='E' && typeof o.t==='number') o.t=enemyTypes[o.t] || 'drone';
                view[k].push(o);
            }
        }
        return view;
    }
    function makeMotion() {
        let previous = new Map(), entities = [], last = null;
        function take(frame, now, snap = false) {
            const easeMs = Math.max(34,Math.min(112,last == null ? 65 : now - last));
            const upcoming = new Map(), tracks = [];
            for (const [group, objects] of [['players',frame.players],['E',frame.E],['B',frame.B],['EB',frame.EB],['G',frame.G],['PK',frame.PK],['boss',frame.boss ? [frame.boss] : []]]) {
                for (const o of objects || []) {
                    const id = group === 'players' ? o.id : group === 'boss' ? 0 : o.wireId;
                    if (id == null || !Number.isFinite(o.x) || !Number.isFinite(o.y)) continue;
                    const key = group + ':' + id, old = previous.get(key);
                    if (!snap && old && Math.abs(o.x-old.x)+Math.abs(o.y-old.y) < (group === 'players' ? 145 : 190)) {
                        tracks.push({ o, fromX:old.x, fromY:old.y, toX:o.x, toY:o.y, now, easeMs });
                        o.x=old.x; o.y=old.y;
                    }
                    upcoming.set(key,o);
                }
            }
            last=now; previous=upcoming; entities=tracks;
        }
        function advance(now) {
            for(const a of entities) {
                const f=Math.max(0,Math.min(1,(now-a.now)/a.easeMs));
                a.o.x=a.fromX+(a.toX-a.fromX)*f; a.o.y=a.fromY+(a.toY-a.fromY)*f;
            }
        }
        return { take,advance,reset(){previous=new Map();entities=[];last=null;} };
    }
    const api={ VERSION, makePacker, unpack, makeMotion };
    if(typeof module==='object'&&module.exports)module.exports=api; else window.NeonWire=api;
})();
