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
            return { angle: q, vx: Math.cos(q) * a.speed, vy: Math.sin(q) * a.speed, r: a.radius, life: a.life, damage: a.damage, color: a.color, ...(a.status ? { status: a.status } : {}) };
        });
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

    const api = Object.freeze({ CELL, byCell, nearby, variants: catalog, plan, pattern, statusForHit, tickStatus, weapons, normalizeWeapon, firePlan });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else window.NeonShipEncounters = api;
})();
