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
    const base = Object.freeze(['dash', 'nova', 'missiles', 'mend']);
    const alternatives = Object.freeze([['blink', 'surge'], ['cryo', 'vortex'], ['rail', 'barrage'], ['aegis', 'warp']]);
    function create() { return base.map(id => ({ ids: [id], left: 0, total: 0 })) }
    function clone(slots) { return slots.map(s => s && { ...s, ids: [...s.ids] }) }
    function tick(slots, dt) { for (const s of slots) if (s) s.left = Math.max(0, s.left - dt) }
    function equip(slots, index, id) {
        const s = slots[index];
        if (!s || s.ids.length !== 1 || s.ids[0] === id || ![base[index], ...alternatives[index]].includes(id)) return false;
        slots[index] = { ...s, ids: [id] }; return true;
    }
    function canFuse(slots, a, b) {
        return a !== b && !!slots[a] && !!slots[b] && slots[a].ids.length + slots[b].ids.length <= 3;
    }
    function fuse(slots, a, b) {
        if (!canFuse(slots, a, b)) return false;
        const x = slots[a], y = slots[b], slow = x.left >= y.left ? x : y;
        slots[a] = { ids: [...x.ids, ...y.ids], left: slow.left, total: slow.total };
        slots[b] = null; return true;
    }
    function use(slots, index, modifier, effect) {
        const s = slots[index];
        if (!s || s.left > 0) return false;
        // A fused slot uses its slowest cooldown, plus a small fusion surcharge.
        s.left = s.total = Math.max(...s.ids.map(id => catalog[id].time)) * (1 + (s.ids.length - 1) * .15) * modifier;
        for (const id of s.ids) effect(id);
        return true;
    }
    const label = slot => slot?.ids.map(id => catalog[id].name).join(' + ') || 'Hueco fusionado';
    window.NeonSkills = { catalog, base, alternatives, create, clone, tick, equip, canFuse, fuse, use, label };
})();
