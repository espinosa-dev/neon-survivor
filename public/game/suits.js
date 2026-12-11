/* Cosmetics shared by the locker, attract scene and gameplay. */
(() => {
    'use strict';
    const slots = Object.freeze({ helmet: 'Casco', body: 'Peto', boots: 'Botas', visor: 'Visor', pattern: 'Patrón' });
    const colours = Object.freeze({
        default: { name: 'Explorador', hex: '#a9c5d9' },
        ember: { name: 'Brasa', hex: '#dc927b' },
        ion: { name: 'Ion', hex: '#aaa9e8' },
        void: { name: 'Vacío', hex: '#c98fc2' }
    });
    const patterns = Object.freeze({
        none: { name: 'Liso', price: 0 },
        stripe: { name: 'Franja solar', price: 30, set: 'ember' },
        circuit: { name: 'Circuito', price: 55, set: 'ion' },
        stars: { name: 'Constelación', price: 70, set: 'void' },
        flare: { name: 'Doble destello', price: 85 }
    });
    const setPattern = { default: 'none', ember: 'stripe', ion: 'circuit', void: 'stars' };
    const clampColour = key => Object.hasOwn(colours, key) ? key : 'default';
    function fullSet(key = 'default') {
        key = clampColour(key);
        return { helmet: key, body: key, boots: key, visor: key, pattern: setPattern[key] };
    }
    function normalize(value, fallback = 'default') {
        const base = fullSet(fallback);
        if (!value || typeof value !== 'object') return base;
        for (const slot of Object.keys(slots)) {
            const catalog = slot === 'pattern' ? patterns : colours;
            if (typeof value[slot] === 'string' && Object.hasOwn(catalog, value[slot])) base[slot] = value[slot];
        }
        return base;
    }
    function price(slot, id) {
        if (!Object.hasOwn(slots, slot)) return null;
        if (slot === 'pattern') return Object.hasOwn(patterns, id) ? patterns[id].price : null;
        return id === 'default' ? 0 : id === 'ember' ? 35 : id === 'ion' ? 60 : null;
    }
    const token = (slot, id) => slot + ':' + id;
    function owns(profile, slot, id) {
        if (!Object.hasOwn(slots, slot)) return false;
        const catalog = slot === 'pattern' ? patterns : colours;
        if (!Object.hasOwn(catalog, id)) return false;
        const set = slot === 'pattern' ? patterns[id].set : id;
        return price(slot, id) === 0 || !!(set && profile.skins.includes(set)) || profile.suitParts.includes(token(slot, id));
    }
    function cleanParts(items) {
        return Array.isArray(items) ? [...new Set(items.filter(id => typeof id === 'string' && /^(?:(?:helmet|body|boots|visor):(?:ember|ion)|pattern:(?:stripe|circuit|stars|flare))$/.test(id)))] : [];
    }
    const shotBase = 2.2;
    function startingStats(loadout = {}) {
        const lv = key => Math.min(5, Math.max(0, Math.floor(Number(loadout[key]) || 0)));
        return { max: 100 + 8 * lv('hp'), dmg: 1 + .07 * lv('dmg'), speed: 215 * (1 + .035 * lv('speed')),
            regen: .3 * lv('regen'), armor: .04 * lv('armor'), cooldownMod: 1 - .05 * lv('ability') };
    }
    window.NeonSuits = Object.freeze({ slots, colours, patterns, fullSet, normalize, price, owns, cleanParts, token, shotBase, startingStats });
})();
