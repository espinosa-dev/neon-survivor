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
        spectre: { name: 'Espectro', text: 'Capucha angular y manto rasgado.', price: 190 },
        pathfinder: { name: 'Cartógrafo', text: 'Casco de exploración con una cresta de sensores.', price: 210, suitVersion: 4 },
        sentinel: { name: 'Centinela', text: 'Blindaje ancho con hombreras de patrulla.', price: 240, suitVersion: 4 },
        diver: { name: 'Abisal', text: 'Escafandra de perfil redondeado.', price: 270, suitVersion: 4 },
        nomad: { name: 'Nómada', text: 'Capucha y placas asimétricas de viaje.', price: 300, suitVersion: 4 },
        comet: { name: 'Cometa', text: 'Silueta afilada con aletas de impulsión.', price: 330, suitVersion: 4 }
    });
    // Class wardrobes are intentionally isolated from Explorer's purchased parts.
    // Once a gameplay pilot is unlocked, every entry in its wardrobe is available.
    const options = items => Object.freeze(Object.fromEntries(items.map(([id, name, hex, accent, suitVersion]) =>
        [id, Object.freeze({ name, ...(hex ? { hex, accent } : {}), ...(suitVersion ? { suitVersion } : {}) })])));
    function wardrobe(colors, stamps, frames) {
        return Object.freeze({ colors: options(colors), patterns: options(stamps), shapes: options(frames) });
    }
    const pilotLooks = Object.freeze({
        aurora: wardrobe(
            [['base','Menta clínica','#80ead1','#b6fff1'],['sakura','Sakura','#e58cb1','#ffd7ea'],['sunlit','Polen solar','#e6bb65','#fff2ab'],['tidal','Turquesa lunar','#53bde0','#b6efff']],
            [['base','Sin estampado'],['bloom','Flor médica'],['pulsewave','Electrocardiograma'],['droplets','Gotas de suero']],
            [['base','Cúpula médica'],['halo','Aro de rescate'],['wings','Alas de evacuación'],['triage','Unidad de triaje',null,null,4],['seraph','Serafín',null,null,4],['sanctuary','Santuario',null,null,4],['dronebay','Módulo de drones',null,null,4],['lighthouse','Faro clínico',null,null,4]]),
        bastion: wardrobe(
            [['base','Cobre de asedio','#d88d66','#ffcd91'],['granite','Granito blindado','#889cae','#d1e4ff'],['acid','Lima industrial','#a3ac52','#e8f58f'],['emergency','Alerta roja','#c45b64','#ffb18e']],
            [['base','Sin estampado'],['checker','Damero de blindaje'],['stripes','Bandas de asedio'],['plate','Escudo remachado']],
            [['base','Armadura de choque'],['tower','Escudos torre'],['crawler','Botas de anclaje'],['citadel','Ciudadela',null,null,4],['rampart','Baluarte',null,null,4],['siege','Máquina de asedio',null,null,4],['colossus','Coloso',null,null,4],['fortress','Fortaleza',null,null,4]]),
        vector: wardrobe(
            [['base','Azul iónico','#7ba8ef','#ceedff'],['thermal','Calor de escape','#f08953','#fff1a7'],['neon','Rosa fotónico','#d77bd6','#ffc6ed'],['jade','Jade orbital','#55c4a4','#b9fff0']],
            [['base','Sin estampado'],['racer','Líneas de carrera'],['arrow','Flecha cinética'],['signal','Señal de ión']],
            [['base','Ala delta'],['fin','Timón de carrera'],['needles','Puntas de salto'],['dart','Dardo',null,null,4],['swept','Flecha',null,null,4],['stinger','Aguijón',null,null,4],['razor','Navaja',null,null,4],['afterburner','Poscombustión',null,null,4]]),
        harpoon: wardrobe(
            [['base','Lila de francotirador','#ab83e7','#f2d5ff'],['dusk','Bronce del ocaso','#c59473','#fed4ab'],['polar','Polar profundo','#69b7d6','#ccf8ff'],['phantom','Granate fantasma','#b66a8a','#ffbfd6']],
            [['base','Sin estampado'],['reticle','Retícula de mira'],['runes','Runas de alcance'],['bandolier','Banda de cartuchos']],
            [['base','Cañón de riel'],['antenna','Mástil de precisión'],['bayonet','Bayoneta orbital'],['marksman','Tirador de élite',null,null,4],['lancer','Lancero',null,null,4],['warden','Guardián de riel',null,null,4],['crossrail','Riel cruzado',null,null,4],['longscope','Larga mira',null,null,4]])
    });
    function normalizePilotLook(id, value) {
        const look = Object.hasOwn(pilotLooks, id) ? pilotLooks[id] : null;
        const choose = (group, item, fallback = 'base') => typeof item === 'string' && group && Object.hasOwn(group, item) ? item : fallback;
        // Older profiles only have one overall color. It remains the fallback for
        // every piece, including partially specified or unrecognized definitions.
        const color = choose(look?.colors, value?.color);
        return { color,
            helmet: choose(look?.colors, value?.helmet, color), body: choose(look?.colors, value?.body, color),
            boots: choose(look?.colors, value?.boots, color), visor: choose(look?.colors, value?.visor, color),
            pattern: choose(look?.patterns, value?.pattern), shape: choose(look?.shapes, value?.shape) };
    }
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
    const starterIds = Object.freeze(['dash','nova','missiles','mend','blink','cryo','rail','aegis','surge','vortex','barrage','warp','solar','starfall','mirror','rescue','jammer','compass','overclock','harpoon']);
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
    const api = Object.freeze({ slots, colours, patterns, shapes, catalogFor, fullSet, normalize, price, owns, cleanParts, token, shotBase, startingStats, starterIds, starterPrices, normalizeStarter, pilotLooks, normalizePilotLook });
    if (typeof module === 'object' && module.exports) module.exports = api;
    else window.NeonSuits = api;
})();
