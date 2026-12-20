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
        warp: { name: 'Fase espectral', icon: '◇', color: '#8bb7ff', time: 18, desc: 'Te protege brevemente y golpea al reaparecer.' }
    });
    const MAX = 4;
    const pairs = [
        ['dash','nova','warp'], ['vortex','nova','cryo','surge'],
        ['rail','cryo','barrage'], ['mend','aegis','warp'], ['blink','nova','aegis'],
        ['barrage','missiles','vortex']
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
    // Front-load the four slots, then reserve at least every other level for passive-only cards.
    function battleOffer(slots, level, random = Math.random) {
        if (level < 2 || (level > 5 && level % 2 !== 0)) return null;
        const owned = idsOf(slots);
        const fresh = slots.includes(null) ? Object.keys(catalog).filter(id => !owned.includes(id)) : [];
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
    window.NeonSkills = { catalog, MAX, create, clone, tick, acquire, upgrade, canFuse, fuse, use, label, rank, maxed, power, cooldown, idsOf, related, battleOffer, xpForLevel, rankName };
})();
