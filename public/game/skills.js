(() => {
    'use strict';
    const catalog = Object.freeze({
        dash: { name: 'Impulso', icon: '»', color: '#67f5ff', time: 2.8, desc: 'Atraviesa el peligro con un impulso invulnerable.' },
        nova: { name: 'Nova', icon: '✦', color: '#ffd36e', time: 8, desc: 'Explosión amplia que también borra proyectiles enemigos.' },
        missiles: { name: 'Enjambre', icon: '⋰', color: '#ff91a9', time: 7, desc: 'Lanza misiles que rastrean objetivos.' },
        mend: { name: 'Nanocura', icon: '✚', color: '#83ffc9', time: 24, desc: 'Recupera parte de la vida máxima.' },
        blink: { name: 'Salto iónico', icon: '↯', color: '#a0aaff', time: 7, desc: 'Adelanta la posición y daña a los enemigos en la trayectoria.' },
        cryo: { name: 'Criopulso', icon: '❄', color: '#98defd', time: 11, desc: 'Frena a los enemigos cercanos durante unos segundos.' },
        rail: { name: 'Rayo orbital', icon: '━', color: '#fcb4ff', time: 9, desc: 'Perfora a todos los enemigos alineados con el objetivo.' },
        aegis: { name: 'Égida', icon: '▣', color: '#a6f1ad', time: 21, desc: 'Genera un escudo temporal que absorbe daño.' },
        surge: { name: 'Descarga', icon: '⚡', color: '#fcab5a', time: 10, desc: 'Golpea a varios objetivos cercanos con rayos encadenados.' },
        vortex: { name: 'Vórtice', icon: '◎', color: '#ca9cff', time: 13, desc: 'Atrae enemigos próximos y los debilita.' },
        barrage: { name: 'Abanico', icon: '⋈', color: '#ffac77', time: 6, desc: 'Dispara un abanico de proyectiles perforantes.' },
        warp: { name: 'Fase espectral', icon: '◇', color: '#8bb7ff', time: 18, desc: 'Te protege brevemente y golpea al reaparecer.' },
        solar: { name: 'Corte solar', icon: '◔', color: '#ffca76', time: 8.5, desc: 'Barre un cono frontal de plasma. Haz frente a grupos y jefes.' },
        starfall: { name: 'Impacto astral', icon: '✸', color: '#ffa17f', time: 13, desc: 'Descarga un impacto en el objetivo, más fuerte en el centro.' },
        mirror: { name: 'Espejo fotónico', icon: '◈', color: '#99f7ff', time: 14, desc: 'Proyecta un escudo breve y devuelve proyectiles contra el enemigo.' },
        rescue: { name: 'Baliza vital', icon: '✙', color: '#fd98c6', time: 26, desc: 'Cura al piloto y a sus aliados vivos cercanos. No reanima caídos.' },
        jammer: { name: 'Pulso inhibidor', icon: '⌁', color: '#a8ff84', time: 16, desc: 'Interfiere con la preparación de ataques y frena a enemigos comunes.' },
        compass: { name: 'Cruz sideral', icon: '✛', color: '#c4afff', time: 11, desc: 'Dispara en cuatro direcciones a la vez. Ideal cuando te rodean.' },
        overclock: { name: 'Relé de recarga', icon: '⟳', color: '#ffe9a7', time: 21, desc: 'Reduce la recarga restante de otras ranuras y prepara el próximo disparo.' },
        harpoon: { name: 'Arpón de plasma', icon: '➶', color: '#ff8391', time: 9.5, desc: 'Clava una lanza de plasma. Atrae y daña a un objetivo; no arrastra a jefes.' }
    });
    const MAX = 4;
    const pairs = [
        ['dash','nova','warp'], ['vortex','nova','cryo','surge'],
        ['rail','cryo','barrage'], ['mend','aegis','warp'], ['blink','nova','aegis'],
        ['barrage','missiles','vortex','starfall'], ['solar','harpoon','rail'], ['mirror','aegis','compass'],
        ['rescue','mend','overclock'], ['jammer','vortex','cryo','starfall'], ['overclock','solar','compass']
    ];
    const related = (a,b) => a !== b && pairs.some(group => group.includes(a) && group.includes(b));
    function create() { return Array(4).fill(null) }
    function clone(slots) { return slots.map(s => s && { ...s, ids: [...s.ids], ranks: { ...s.ranks } }) }
    function tick(slots, dt) { for (const s of slots) if (s) s.left = Math.max(0, s.left - dt) }
    const idsOf = slots => slots.flatMap(s => s?.ids || []);
    const rank = (slot, id) => slot?.ranks?.[id] || 1;
    const maxed = slot => !!slot && slot.ids.every(id => rank(slot,id) === MAX);
    function acquire(slots, id, index = slots.indexOf(null)) {
        const i = index;
        if (!Number.isInteger(i) || i < 0 || i >= slots.length || slots[i] || !Object.hasOwn(catalog, id) || idsOf(slots).includes(id)) return false;
        slots[i] = { ids: [id], ranks: { [id]: 1 }, left: 0, total: 0 };
        return true;
    }
    // Preserve loadout positions so a pilot can configure only the second unlock.
    function normalizeExclusions(ids) {
        if (!Array.isArray(ids)) return [null, null];
        const safe = id => typeof id === 'string' && Object.hasOwn(catalog, id) ? id : null;
        const first = safe(ids[0]), second = safe(ids[1]);
        return [first, second !== first ? second : null];
    }
    function upgrade(slots, id) {
        const slot = slots.find(s => s?.ids.includes(id));
        if (!slot || rank(slot,id) >= MAX) return false;
        slot.ranks[id]++;
        return true;
    }
    const power = lvl => 1 + .26 * (lvl - 1);
    function cooldown(ids, ranks, modifier = 1) {
        return Math.max(2, Math.max(...ids.map(id => catalog[id].time * (1 - .16 * ((ranks[id] || 1) - 1)))) * (1 + (ids.length - 1) * .15) * modifier);
    }
    function canFuse(slots, a, b) {
        return a !== b && !!slots[a] && !!slots[b] && slots[a].ids.length + slots[b].ids.length <= MAX;
    }
    function fuse(slots, a, b) {
        if (!canFuse(slots, a, b)) return false;
        const x = slots[a], y = slots[b], slow = x.left >= y.left ? x : y;
        slots[a] = { ids: [...x.ids, ...y.ids], ranks: { ...x.ranks, ...y.ranks }, left: slow.left, total: slow.total };
        slots[b] = null; return true;
    }
    function use(slots, index, modifier, effect) {
        const s = slots[index];
        if (!s || s.left > 0) return false;
        s.left = s.total = cooldown(s.ids, s.ranks, modifier);
        for (const id of s.ids) effect(id, rank(s,id));
        return true;
    }
    function castExtra(p, id, rank, c) {
        const color = catalog[id]?.color, boost = power(rank), TAU = Math.PI * 2;
        const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const ring = (o, r) => c.rings.push({ x: o.x, y: o.y, r: 0, max: r, l: .45, c: color });
        const enemies = () => [...c.foes, c.boss].filter(c.targetable);
        const visualLine = (a, b, dots, size = 2) => {
            for (let i = 1; i <= dots; i++) c.fx(a.x + (b.x - a.x) * i / dots, a.y + (b.y - a.y) * i / dots, color, size, 22);
        };
        switch (id) {
            case 'solar': {
                const range = 340 + 18 * (rank - 1), half = .60 + .06 * (rank - 1);
                const within = e => {
                    const d = Math.atan2(e.y - p.y, e.x - p.x) - c.aim;
                    return dist(p, e) <= range + e.r && Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= half;
                };
                for (const e of enemies().filter(within)) c.damage(e, 27 * boost * p.dmg, p);
                for (let i = -7; i <= 7; i++) {
                    const t = c.aim + i * half / 7;
                    c.fx(p.x + Math.cos(t) * range, p.y + Math.sin(t) * range, color, 3, 62);
                    if (Math.abs(i) === 7) visualLine(p, { x: p.x + Math.cos(t) * range, y: p.y + Math.sin(t) * range }, 9);
                }
                return true;
            }
            case 'starfall': {
                const direction = { x: Math.cos(c.aim), y: Math.sin(c.aim) };
                const distance = c.target ? Math.min(590, dist(p, c.target)) : 230;
                const point = { x: p.x + direction.x * distance, y: p.y + direction.y * distance };
                const radius = 130 + 10 * (rank - 1);
                ring(point, radius); ring(point, radius * .46); c.fx(point.x, point.y, color, 34, 225);
                visualLine({ x: point.x - 117, y: point.y - 180 }, point, 10, 3);
                for (const e of enemies()) if (dist(e, point) <= radius + e.r)
                    c.damage(e, (dist(e, point) <= radius * .47 + e.r ? 43 : 20) * boost * p.dmg, p);
                return true;
            }
            case 'mirror': {
                const radius = 175 + 12 * (rank - 1), speed = 470;
                let reflections = 3 + rank;
                p.shield = Math.max(p.shield || 0, (10 + p.max * .07) * boost);
                p.shieldTime = Math.max(p.shieldTime || 0, 1.8 + .35 * (rank - 1));
                for (let i = c.bullets.length - 1; i >= 0 && reflections && c.projectiles.length < 380; i--) {
                    const b = c.bullets[i]; if (dist(b, p) > radius) continue;
                    const a = c.target ? Math.atan2(c.target.y - b.y, c.target.x - b.x) : Math.atan2(-b.vy, -b.vx);
                    c.bullets.splice(i, 1); reflections--;
                    c.projectiles.push({ owner: p.id, x: b.x, y: b.y, vx: speed * Math.cos(a), vy: speed * Math.sin(a),
                        r: 5, life: 1.3, d: (Math.min(18, Math.max(6, b.damage || 10)) + 6) * boost * p.dmg, pi: 1, hm: 0, c: color });
                    c.fx(b.x, b.y, color, 9, 75);
                }
                ring(p, radius);
                return true;
            }
            case 'rescue': {
                const radius = 260 + 27 * (rank - 1);
                ring(p, radius);
                for (const a of c.allies) if (!a.offline && a.hp > 0 && dist(a, p) <= radius) {
                    const healed = Math.max(9, a.max * (a === p ? .15 : .22)) * boost;
                    a.hp = Math.min(a.max, a.hp + healed);
                    visualLine(p, a, 8); c.fx(a.x, a.y, color, 14, 105);
                }
                return true;
            }
            case 'jammer': {
                const radius = 230 + 25 * (rank - 1), length = 2.4 + (rank - 1) * .55;
                ring(p, radius); ring(p, radius * .78);
                for (const e of c.foes) if (!e.echo && c.targetable(e) && dist(e, p) < radius + e.r) {
                    e.slow = Math.max(e.slow || 0, length);
                    e.atk = Math.max(e.atk || 0, length);
                    e.wind = 0;
                    c.damage(e, 4 * boost * p.dmg, p);
                    c.fx(e.x, e.y, color, 7, 45);
                }
                return true;
            }
            case 'compass': {
                for (let i = 0; i < 4; i++) {
                    const a = c.aim + i * TAU / 4;
                    c.shot(a, 730, 13, 4);
                    if (rank >= 3) c.shot(a + .055, 670, 7, 2);
                    c.fx(p.x + Math.cos(a) * 55, p.y + Math.sin(a) * 55, color, 10, 63);
                }
                return true;
            }
            case 'overclock': {
                const remaining = .22 + .06 * (rank - 1);
                for (const slot of p.slots)
                    if (slot && !slot.ids.includes(id)) slot.left = Math.max(0, slot.left * (1 - remaining));
                p.shoot = Math.min(0, p.shoot);
                ring(p, 103); c.fx(p.x, p.y, color, 20, 135);
                return true;
            }
            case 'harpoon': {
                const e = c.target;
                if (!e || !c.targetable(e) || dist(e, p) > 605 + e.r) { c.shot(c.aim, 790, 26, 0); return true; }
                visualLine(p, e, 18, 3);
                if (e !== c.boss && !e.echo) {
                    const d = dist(p, e), travel = Math.min(d * (.26 + .05 * (rank - 1)), Math.max(0, d - p.r - e.r - 88));
                    if (travel > 0) for (let moved = 0; moved < travel;) {
                        const step = Math.min(12, travel - moved);
                        const x = e.x + Math.cos(c.aim) * -step, y = e.y + Math.sin(c.aim) * -step;
                        if (c.solid(x, y, e.r)) break;
                        e.x = x; e.y = y; moved += step;
                    }
                    e.slow = Math.max(e.slow || 0, 1.05);
                }
                c.damage(e, 46 * boost * p.dmg, p); c.fx(e.x, e.y, color, 18, 120);
                return true;
            }
            default: return false;
        }
    }
    // Front-load the four slots, then reserve at least every other level for passive-only cards.
    function battleOffer(slots, level, random = Math.random, exclusions = null) {
        if (level < 2 || (level > 5 && level % 2 !== 0)) return null;
        const blocked = normalizeExclusions(exclusions), owned = idsOf(slots).filter(id => !blocked.includes(id));
        const fresh = slots.includes(null) ? Object.keys(catalog).filter(id => !blocked.includes(id) && !owned.includes(id)) : [];
        const upgrades = owned.map(id => ({ id, rank: rank(slots.find(s => s?.ids.includes(id)), id) }))
            .filter(x => x.rank < MAX);
        if (fresh.length) return { id: fresh[Math.floor(random() * fresh.length)], type: 'new' };
        if (!upgrades.length) return null;
        const minRank = Math.min(...upgrades.map(x => x.rank));
        const pool = upgrades.filter(x => x.rank === minRank);
        return { id: pool[Math.floor(random() * pool.length)].id, type: 'rank' };
    }
    function xpForLevel(level) {
        const n = Math.max(0, Math.floor(level) - 1);
        return 4 + Math.floor(n * 1.65) + Math.max(0, n - 29) * 2;
    }
    const rankName = n => n >= MAX ? 'MÁX.' : 'NV. ' + n;
    const label = slot => slot?.ids.map(id => catalog[id].name + ' · ' + rankName(rank(slot,id))).join(' + ') || 'Hueco vacío';
    const api = Object.freeze({ catalog, MAX, create, clone, tick, acquire, normalizeExclusions, upgrade, castExtra, canFuse, fuse, use, label, rank, maxed, power, cooldown, idsOf, related, battleOffer, xpForLevel, rankName });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else window.NeonSkills = api;
})();
