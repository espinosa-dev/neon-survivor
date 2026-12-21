(() => {
    'use strict';
    const CELL = 960, TAU = Math.PI * 2;
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const hash = (x, y, seed, salt = 0) => {
        let v = Math.imul(x ^ salt, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ Math.imul(seed | 0, 0xc2b2ae3d);
        v = Math.imul(v ^ v >>> 16, 0x7feb352d);
        v = Math.imul(v ^ v >>> 15, 0x846ca68b);
        return (v ^ v >>> 16) >>> 0;
    };
    const catalog = Object.freeze({
        crucible: Object.freeze({ name: 'FORJA NÓMADA', boss: 'VIGÍA DE ESCORIA', weapon: 'rockets', color: '#ffac62', hp: 380 }),
        verdigris: Object.freeze({ name: 'ARCA VERDÍN', boss: 'CORAZÓN DE COBRE', weapon: 'burst', color: '#83ffc0', hp: 325 }),
        abyss: Object.freeze({ name: 'ECO ABISAL', boss: 'CUSTODIO DEL ECO', weapon: 'lance', color: '#acacff', hp: 410 }),
        // Art shares the abysmal deck, but the variant has a distinct boss and loot pool.
        prism: Object.freeze({ name: 'PRISMA FUGITIVO', boss: 'MÁSCARA DEL PRISMA', weapon: 'scatter', color: '#ffb2fd', hp: 355, art: 'abyss' })
    });
    const shipIds = Object.keys(catalog);

    function byCell(ix, iy, seed, cell = CELL) {
        if (!Number.isInteger(ix) || !Number.isInteger(iy) || !Number.isFinite(cell) || cell < 280) return null;
        if (hash(ix, iy, seed, 0x142) % 31 !== 0) return null;
        const margin = cell * .2, span = cell - margin * 2;
        const x = ix * cell + Math.round(margin + (hash(ix, iy, seed, 0x346) / 0x100000000) * span);
        const y = iy * cell + Math.round(margin + (hash(ix, iy, seed, 0x872) / 0x100000000) * span);
        if (Math.hypot(x - 100, y - 100) < 1500) return null;
        const variant = shipIds[hash(ix, iy, seed, 0x92) % shipIds.length];
        return { id: 'ship:' + ix + ':' + iy, x, y, r: 54, variant };
    }

    function nearby(x, y, seed, range = 1150, cell = CELL) {
        if (![x, y, range, cell].every(Number.isFinite) || range < 0 || cell < 280) return [];
        const limit = Math.min(range, cell * 8), out = [];
        for (let iy = Math.floor((y - limit - 54) / cell); iy <= Math.floor((y + limit + 54) / cell); iy++) {
            for (let ix = Math.floor((x - limit - 54) / cell); ix <= Math.floor((x + limit + 54) / cell); ix++) {
                const s = byCell(ix, iy, seed, cell);
                if (s && Math.hypot(s.x - x, s.y - y) <= limit + s.r) out.push(s);
            }
        }
        return out;
    }

    // Reinforcements live only inside this boarding fight. A deck may field one
    // lieutenant at a time; successive waves rotate its available silhouettes.
    const crewGuards = Object.freeze({
        slag: Object.freeze({ name:'Mariscal de Escoria', mesh:'bulk', color:'#ffb164', hp:46, motion:'advance', speed:104, ideal:100, moves:['mortar','boiler'] }),
        cinder: Object.freeze({ name:'Sabueso de Brasas', mesh:'claws', color:'#ff8669', hp:35, motion:'chase', speed:146, ideal:125, moves:['afterburn','furnace'] }),
        mycelium: Object.freeze({ name:'Micelio Cobre', mesh:'spores', color:'#99f88c', hp:43, motion:'orbit', speed:86, ideal:240, moves:['poisonTide','germinate'] }),
        bark: Object.freeze({ name:'Corteza Centinela', mesh:'shell', color:'#5bdbad', hp:61, motion:'guard', speed:64, ideal:170, moves:['spine','mantle'] }),
        stitch: Object.freeze({ name:'Sastre Abisal', mesh:'needle', color:'#c3aeff', hp:35, motion:'orbit', speed:118, ideal:315, moves:['suture','thread'] }),
        abyssal: Object.freeze({ name:'Espectro de Fosa', mesh:'veil', color:'#8e98ff', hp:43, motion:'feint', speed:94, ideal:190, moves:['fissure','specter'] }),
        chroma: Object.freeze({ name:'Arlequín de Cristal', mesh:'diamond', color:'#ff9bdc', hp:48, motion:'feint', speed:115, ideal:270, moves:['glass','kaleidoscope','splinter'] })
    });
    const deckCrews = Object.freeze({
        crucible: Object.freeze({ leaders:['slag','cinder'], escort:['charger','bomber','runner'], color:'#ffb164', cap:4, gap:10.4 }),
        verdigris: Object.freeze({ leaders:['mycelium','bark'], escort:['venom','medic','leech'], color:'#7fffaa', cap:4, gap:11.2 }),
        abyss: Object.freeze({ leaders:['stitch','abyssal'], escort:['sniper','pincher','seeker'], color:'#a69cff', cap:4, gap:10.7 }),
        prism: Object.freeze({ leaders:['chroma'], escort:['twister','runner','sweeper'], color:'#ff9bdc', cap:5, gap:11.6 })
    });
    function deckPlan(variant, stage=0, crew=1, serial=0, offset=0) {
        const card=deckCrews[variant]; if(!card)return null;
        const pilots=clamp(Math.trunc(crew)||1,1,4), phase=clamp(Math.trunc(stage)||0,0,2);
        const turn=Math.max(0,Math.trunc(serial)||0);
        const roster=card.leaders, leader=roster[((turn+(Math.trunc(offset)||0))%roster.length+roster.length)%roster.length];
        return { leader, escort:card.escort, color:card.color, cap:card.cap+pilots-1,
            batch:2+Math.floor((pilots-1)/2)+Number(phase>0), gap:card.gap-phase*.95, maxWaves:5 };
    }

    const CORROSION = Object.freeze({ seconds: 3, damagePerSecond: 4, color: '#72ff73', label: 'CORROSIÓN' });
    const SPORE_POISON = Object.freeze({ seconds: 2, damagePerSecond: 3, color: '#b8f957', label: 'VENENO' });
    const attack = (id, name, shape, color, windup, recovery, damage, props) => Object.freeze({
        id, name, shape, color, windup, recovery, damage, ...props
    });
    const attacks = Object.freeze({
        hammer: attack('hammer', 'MARTILLO DE ESCORIA', 'circle', '#ffab66', 1.15, 1.48, 21, { radius: 116 }),
        sparks: attack('sparks', 'CORONA DE CHISPAS', 'ring', '#ffc87b', .83, 1.66, 10, { radius: 5, count: 12, speed: 184, life: 3.2 }),
        vent: attack('vent', 'FRENTE TÉRMICO', 'fan', '#ff856e', .92, 1.5, 13, { radius: 6, count: 7, spread: 1.55, speed: 218, life: 3.2 }),
        acid: attack('acid', 'RAYO CORROSIVO', 'beam', '#72ff73', 1.18, 1.8, 8, { width: 23, radius: 0, status: CORROSION }),
        spores: attack('spores', 'ESPORAS VENENOSAS', 'fan', '#b8f957', .84, 1.64, 8, { radius: 6, count: 6, spread: 1.05, speed: 205, life: 3.3, status: SPORE_POISON }),
        bloom: attack('bloom', 'FLORACIÓN', 'circle', '#78f89e', 1.15, 1.46, 19, { radius: 105 }),
        echo: attack('echo', 'ECO DE FASE', 'ring', '#b5c3ff', .82, 1.52, 11, { radius: 5, count: 15, speed: 176, life: 3.5 }),
        seam: attack('seam', 'COSTURA DEL VACÍO', 'beam', '#a8a0ff', 1.2, 1.5, 19, { width: 26, radius: 0 }),
        null: attack('null', 'CAMPO NULO', 'circle', '#c19cff', 1.03, 1.36, 20, { radius: 124 }),
        mirror: attack('mirror', 'ABANICO ESPECTRAL', 'fan', '#ffadf4', .87, 1.54, 11, { radius: 6, count: 9, spread: 1.85, speed: 207, life: 3.6 }),
        shard: attack('shard', 'REFRACCIÓN', 'ring', '#ffa3dd', .92, 1.5, 12, { radius: 5, count: 14, speed: 195, life: 3.4 })
    });
    const rotations = Object.freeze({
        crucible: ['hammer', 'sparks', 'vent'],
        verdigris: ['acid', 'spores', 'bloom'],
        abyss: ['echo', 'seam', 'null'],
        prism: ['mirror', 'shard', 'null']
    });
    function plan(variant, phase = 0, serial = 0) {
        const ids = Object.hasOwn(rotations, variant) ? rotations[variant] : rotations.crucible;
        const index = Math.max(0, Math.trunc(serial) || 0) % ids.length;
        const a = attacks[ids[index]], stage = clamp(Math.trunc(phase) || 0, 0, 2);
        return { ...a, windup: Math.max(.56, a.windup * .84 - .052 * stage), recovery: a.recovery - .17 * stage,
            damage: a.damage + 2 * stage, count: a.count ? a.count + stage : 0 };
    }

    function pattern(a, angle = 0) {
        if (!a || (a.shape !== 'ring' && a.shape !== 'fan') || !(a.count > 0)) return [];
        const ring = a.shape === 'ring';
        return Array.from({ length: a.count }, (_, i) => {
            const q = angle + (ring ? TAU * i / a.count : a.count === 1 ? 0 : a.spread * (i / (a.count - 1) - .5));
            return { angle: q, vx: Math.cos(q) * a.speed, vy: Math.sin(q) * a.speed, r: a.radius, life: a.life, damage: a.damage, color: a.color, ...(a.status ? { status: a.status } : {}), ...(a.curve ? {curve:a.curve} : {}), ...(a.turn ? {turn:a.turn} : {}) };
        });
    }

    const deckMoves=Object.freeze({
        mortar:attack('deck-mortar','MORTERO DE ESCORIA','circle','#ffb164',.85,3.8,12,{radius:69}),
        boiler:attack('deck-boiler','VÁLVULAS EN CRUZ','ring','#ffd079',.7,3.75,9,{radius:5,count:4,speed:210,life:2.6}),
        afterburn:attack('deck-afterburn','COLETA DE FUEGO','fan','#ff8669',.64,3.2,9,{radius:5,count:5,spread:.82,speed:247,life:2.1,curve:.58}),
        furnace:attack('deck-furnace','MORDIDA DE HORNO','circle','#ff7a56',.69,3.5,12,{radius:82,self:true}),
        poisonTide:attack('deck-pollen','OLEADA DE POLEN','ring','#a3fc82',.81,4.2,7,{radius:5,count:7,speed:161,life:3.05,status:SPORE_POISON}),
        germinate:attack('deck-germinate','ESPORAS LATENTES','circle','#83ff83',.88,4.25,8,{radius:59,status:SPORE_POISON}),
        spine:attack('deck-spine','ESPINAS DE CORTEZA','fan','#72f2ad',.77,3.5,9,{radius:6,count:3,spread:.68,speed:269,life:2.3}),
        mantle:attack('deck-mantle','MANTO ESPINADO','ring','#adffb5',.84,4.1,9,{radius:6,count:6,speed:200,life:2.7}),
        suture:attack('deck-suture','AGUJA DE VACÍO','beam','#c9a7ff',.81,4.45,12,{width:15,radius:420}),
        thread:attack('deck-thread','TRENZA INVERSA','fan','#cebcff',.64,3.7,8,{radius:5,count:3,spread:.75,speed:198,life:2.45,curve:-.7}),
        fissure:attack('deck-fissure','FISURA EN CONTRAFASE','circle','#9a9cff',.76,3.9,13,{radius:74}),
        specter:attack('deck-specter','PULSOS FANTASMA','fan','#a5b1ff',.76,4.1,8,{radius:6,count:2,spread:1.04,speed:205,life:2.55,turn:.64}),
        glass:attack('deck-glass','VIDRIERA CORTANTE','fan','#ff9bdc',.79,4.2,9,{radius:5,count:6,spread:1.64,speed:226,life:2.75,curve:.48}),
        kaleidoscope:attack('deck-kaleidoscope','CALEIDOSCOPIO PARTIDO','ring','#ffd0f1',.84,4.4,8,{radius:4,count:10,speed:175,life:3.18,curve:-.62}),
        splinter:attack('deck-splinter','ASTILLA REFRACTADA','beam','#f68fde',.72,4.4,11,{width:17,radius:385})
    });
    function deckGuardPlan(id,serial=0,level=0) {
        const guard=crewGuards[id]; if(!guard)return null;
        const n=Math.max(0,Math.trunc(serial)||0), stage=clamp(Math.trunc(level)||0,0,2);
        const move=deckMoves[guard.moves[n%guard.moves.length]];
        return {...move,windup:move.windup-stage*.045,damage:move.damage+stage,
            turn:move.turn||0,curve:move.curve?move.curve*(n%2===0?1:-1):0};
    }
    function deckGuardStep(e,dx,dy,dt) {
        const def=crewGuards[e.deckGuard]; if(!def)return {x:0,y:0};
        const d=Math.hypot(dx,dy)||1, side=e.deckSide===-1?-1:1, offset=d-def.ideal;
        const push=offset>32?1:offset<-35?-1:0;
        const lateral={advance:.18,chase:.4,orbit:.92,guard:.38,feint:.77}[def.motion];
        const strafe=def.motion==='feint'?lateral*Math.cos(e.ph*1.35):lateral;
        const pace=def.speed*(e.slow>0?.48:1);
        return {x:(dx*push-dy*side*strafe)/d*pace,y:(dy*push+dx*side*strafe)/d*pace};
    }

    function statusForHit(a) { return a?.status ? { ...a.status } : null }
    function tickStatus(status, dt) {
        if (!status || !Number.isFinite(dt) || dt < 0) return { status: status || null, damage: 0 };
        const left = status.remaining ?? status.seconds;
        const used = Math.min(Math.max(0, left), dt);
        const remaining = Math.max(0, left - used);
        return { status: remaining > 1e-8 ? { ...status, remaining } : null, damage: used * status.damagePerSecond };
    }

    const gun = (name, description, interval, damage, speed, radius, life, color, extras = {}) => Object.freeze({
        name, description, interval, damage, speed, radius, life, color, splash: 0, splashFactor: .6,
        pierce: 0, offsets: Object.freeze([0]), burst: 1, burstGap: 0, ...extras
    });
    const weapons = Object.freeze({
        standard: gun('PULSADOR', 'Descarga estable de energía.', .32, 2.2, 640, 4, .9, '#77fff0'),
        rockets: gun('COMETA', 'Cohete lento que explota y daña a los enemigos cercanos.', .86, 5.2, 470, 7, 1.35, '#ffc167', { splash: 105, splashFactor: .66 }),
        burst: gun('TRÍADA', 'Tres pulsos rápidos en secuencia.', .45, 1.22, 740, 3, .92, '#8affae', { burst: 3, burstGap: .063 }),
        lance: gun('HILO ESTELAR', 'Pulso largo y estrecho que perfora dos objetivos adicionales.', .6, 4.1, 885, 4, 1, '#b9afff', { pierce: 2 }),
        scatter: gun('REFRACTOR', 'Cinco pulsos cortos en abanico.', .66, 1.5, 585, 4, .54, '#ffb3f0', { offsets: Object.freeze([-.31, -.155, 0, .155, .31]) })
    });
    const normalizeWeapon = id => typeof id === 'string' && Object.hasOwn(weapons, id) ? id : 'standard';
    function firePlan(id) { return weapons[normalizeWeapon(id)] }

    const api = Object.freeze({ CELL, byCell, nearby, variants: catalog, crewGuards, deckPlan, deckGuardPlan, deckGuardStep, plan, pattern, statusForHit, tickStatus, weapons, normalizeWeapon, firePlan });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else window.NeonShipEncounters = api;
})();
