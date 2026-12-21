/* Cosmetics shared by the locker, attract scene and gameplay. */
(() => {
    'use strict';
    const slots = Object.freeze({ helmet: 'Casco', body: 'Peto', boots: 'Botas', visor: 'Visor', pattern: 'Estampado', shape: 'Forma' });
    const colours = Object.freeze({
        default: { name: 'Explorador', hex: '#a9c5d9' },
        ember: { name: 'Brasa', hex: '#dc927b' },
        ion: { name: 'Ion', hex: '#aaa9e8' },
        void: { name: 'Vacío', hex: '#c98fc2' },
        aurora: { name: 'Aurora', hex: '#6ed8b2' },
        eclipse: { name: 'Eclipse', hex: '#7988b7' },
        holiday: { name: 'Nochebuena', hex: '#df524f' },
        'ton-darkness': { name: 'Horizonte Oscuro', hex: '#7d57a4' }
    });
    const patterns = Object.freeze({
        none: { name: 'Liso', price: 0 },
        stripe: { name: 'Franja solar', price: 30, set: 'ember' },
        circuit: { name: 'Circuito', price: 55, set: 'ion' },
        stars: { name: 'Constelación', price: 70, set: 'void' },
        flare: { name: 'Doble destello', price: 85, hex: '#fff5a8' },
        chevron: { name: 'Galones', text: 'Dos galones militares en el peto.', price: 95, hex: '#fed9a9' },
        nebula: { name: 'Nebulosa', text: 'Moteado cósmico en casco y peto.', price: 110, hex: '#c6a9ff' },
        hazard: { name: 'Zona de riesgo', text: 'Bandas de advertencia en peto y botas.', price: 125, hex: '#ffcb65' }
    });
    const shapes = Object.freeze({
        standard: { name: 'Original', text: 'El perfil del traje de serie.', price: 0 },
        scout: { name: 'Aerofilo', text: 'Casco con aletas y propulsores ligeros.', price: 120 },
        bulwark: { name: 'Bastión', text: 'Hombreras macizas y botas reforzadas.', price: 160 },
        spectre: { name: 'Espectro', text: 'Capucha angular y manto rasgado.', price: 190 }
    });
    const catalogFor = slot => slot === 'shape' ? shapes : slot === 'pattern' ? patterns : colours;
    const colourPrices = { default: 0, ember: 35, ion: 60, void: 80, aurora: 90, eclipse: 100 };
    const setPattern = { default: 'none', ember: 'stripe', ion: 'circuit', void: 'stars' };
    const clampColour = key => Object.hasOwn(colours, key) ? key : 'default';
    function fullSet(key = 'default') {
        key = clampColour(key);
        return { helmet: key, body: key, boots: key, visor: key, pattern: setPattern[key] || 'none', shape: 'standard' };
    }
    function normalize(value, fallback = 'default') {
        const base = fullSet(fallback);
        if (!value || typeof value !== 'object') return base;
        for (const slot of Object.keys(slots)) {
            const catalog = catalogFor(slot);
            if (typeof value[slot] === 'string' && Object.hasOwn(catalog, value[slot])) base[slot] = value[slot];
        }
        return base;
    }
    function price(slot, id) {
        if (!Object.hasOwn(slots, slot)) return null;
        const catalog = catalogFor(slot);
        if (!Object.hasOwn(catalog, id)) return null;
        return slot === 'pattern' || slot === 'shape' ? catalog[id].price : colourPrices[id] ?? null;
    }
    const token = (slot, id) => slot + ':' + id;
    function owns(profile, slot, id) {
        if (!Object.hasOwn(slots, slot)) return false;
        const catalog = catalogFor(slot);
        if (!Object.hasOwn(catalog, id)) return false;
        const set = slot === 'shape' ? null : slot === 'pattern' ? patterns[id].set : id;
        return price(slot, id) === 0 || !!(set && profile.skins.includes(set)) || profile.suitParts.includes(token(slot, id));
    }
    function cleanParts(items) {
        return Array.isArray(items) ? [...new Set(items.filter(entry => {
            if (typeof entry !== 'string') return false;
            const [slot, id, extra] = entry.split(':');
            return extra === undefined && price(slot, id) > 0;
        }))] : [];
    }
    const shotBase = 2.2;
    const starterIds = Object.freeze(['dash','nova','missiles','mend','blink','cryo','rail','aegis','surge','vortex','barrage','warp']);
    const starterPrices = Object.freeze([3000,6000]);
    function normalizeStarter(value, slots = 2) {
        const first = slots >= 1 && starterIds.includes(value?.[0]) ? value[0] : null;
        const second = slots >= 2 && starterIds.includes(value?.[1]) && value[1] !== first ? value[1] : null;
        return [first,second];
    }
    function startingStats(loadout = {}) {
        const lv = key => Math.min(5, Math.max(0, Math.floor(Number(loadout[key]) || 0)));
        return { max: 100 + 8 * lv('hp'), dmg: 1 + .07 * lv('dmg'), speed: 215 * (1 + .035 * lv('speed')),
            regen: .3 * lv('regen'), armor: .04 * lv('armor'), cooldownMod: 1 - .05 * lv('ability'),
            xpGain: 1 + .08 * lv('xp'), mag: 95 + 14 * lv('mag') };
    }
    const api = Object.freeze({ slots, colours, patterns, shapes, catalogFor, fullSet, normalize, price, owns, cleanParts, token, shotBase, startingStats, starterIds, starterPrices, normalizeStarter });
    if (typeof module === 'object' && module.exports) module.exports = api;
    else window.NeonSuits = api;
})();
