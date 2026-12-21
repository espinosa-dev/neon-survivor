/* Render snapshots are not simulation checkpoints. Only guests consume this view. */
(() => {
    'use strict';
    const VERSION = 1;
    const columns = {
        E: ['x','y','t','r','hp','max','c','ph','flightX','flightY','hit','burst','wind','guideAngle','targetMark','leap','brood','broodWind','fireFx'],
        B: ['x','y','vx','vy','c','hm','r','splash'],
        EB: ['x','y','vx','vy','r','art','color','plan','area','arm','detonate','flashArea'],
        G: ['x','y','core'], PK: ['x','y'],
        FX: ['x','y','s','l','m','c'], FT: ['x','y','t','l','c'], RG: ['x','y','r','l','c']
    };
    const limits = { E: 900, B: 640, EB: 700, G: 820, PK: 128, FX: 70, FT: 44, RG: 36 };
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
                let list = frame[k].filter(o => o.core || near(o.x,o.y) || (k === 'E' && o.targetMark && near(o.targetMark.x,o.targetMark.y)));
                if (k === 'G' && list.length > limits[k]) list = [...list.filter(o=>o.core),...list.filter(o=>!o.core).slice(-(limits[k]-1))];
                list = selected(list,limits[k],['FX','FT','RG'].includes(k));
                view[k] = list.map(o => {
                    const row = movement.has(k) ? [id(o)] : [];
                    for (const key of keys) row.push(keep(key,o[key]));
                    while (row.at(-1) === null) row.pop();
                    return row;
                });
            }
            return view;
        }
        return { pack, reset(){ serial = 0; ids = new WeakMap(); } };
    }
    function unpack(frame) {
        if (frame.wire !== VERSION) return frame.wire == null ? frame : null;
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
