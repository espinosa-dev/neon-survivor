(() => {
    'use strict';
    const explorerSkills = Object.freeze({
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
    const classSkills = Object.freeze({
        refractor_pulse: {"name":"Pulso Espejo","icon":"◇","color":"#81ffee","time":12,"desc":"Convierte las balas frontales cercanas en pares de fragmentos refractados."},
        refractor_vortex: {"name":"Vórtice Iónico","icon":"◇","color":"#77b9ff","time":15,"desc":"Agrupa y ralentiza enemigos comunes alrededor de un campo adelantado."},
        refractor_shear: {"name":"Cizalla cromática","icon":"◇","color":"#ffc8f4","time":10,"desc":"Abre dos cortes cruzados que golpean una vez por enemigo."},
        refractor_facet: {"name":"Bóveda de facetas","icon":"◇","color":"#bdfff0","time":19,"desc":"Refuerza al piloto y absorbe balas próximas para enviar fragmentos radiales."},
        refractor_diffraction: {"name":"Difracción","icon":"◇","color":"#eaabff","time":13,"desc":"Concentra fragmentos desde ambos flancos sobre el objetivo."},
        refractor_spectrum: {"name":"Espectro residual","icon":"◇","color":"#ddf697","time":16,"desc":"Rompe la formación: más daño contra enemigos ralentizados."},
        aurora_lattice: { name: "Red vital", icon: "✚", color: "#70efbd", time: 24, desc: "Cura al equipo, con más efecto para quien tenga menos vida." },
        aurora_tonic: { name: "Suero centella", icon: "✙", color: "#98ffd8", time: 18, desc: "Cura y elimina la corrosión del aliado más herido." },
        aurora_prism: { name: "Prisma de amparo", icon: "◇", color: "#9cf7e6", time: 19, desc: "Protege con un escudo a aliados cercanos." },
        aurora_sanctum: { name: "Santuario polar", icon: "⌂", color: "#97edff", time: 21, desc: "Crea un anillo de auxilio que frena a los enemigos cercanos sin moverlos." },
        aurora_pulse: { name: "Triaje celeste", icon: "✶", color: "#ddfff0", time: 17, desc: "Dispara una descarga desde cada aliado vivo cercano." },
        aurora_suture: { name: "Sutura de emergencia", icon: "♥", color: "#89ffc2", time: 23, desc: "Devuelve más vida cuanto más herida esté Aurora; limpia su corrosión." },
        bastion_bulwark: { name: "Baluarte", icon: "▣", color: "#ffbb83", time: 18, desc: "Despliega un escudo pesado y lanza a los enemigos comunes hacia atrás." },
        bastion_aegis: { name: "Testudo", icon: "⬡", color: "#ffd894", time: 23, desc: "Intercepta proyectiles hostiles dentro de la formación." },
        bastion_ram: { name: "Ariete de acero", icon: "▸", color: "#ff9d67", time: 12, desc: "Carga de frente y desplaza a enemigos comunes sin atravesar obstáculos." },
        bastion_quake: { name: "Fractura", icon: "⌁", color: "#ffc87c", time: 14, desc: "Rompe el terreno en tres pulsos de impacto frente al piloto." },
        bastion_ricochet: { name: "Rebote de placa", icon: "↶", color: "#ffe1b3", time: 14, desc: "Recicla proyectiles cercanos en una salva de fragmentos propia." },
        bastion_contract: { name: "Juramento orbital", icon: "☷", color: "#ffdd8f", time: 21, desc: "Refuerza al aliado cercano más herido y se protege si va solo." },
        vector_afterburn: { name: "Postcombustión", icon: "»", color: "#a7c7ff", time: 7, desc: "Impulso largo en la dirección del movimiento, con estela dañina." },
        vector_reversal: { name: "Contravector", icon: "↜", color: "#b1e6ff", time: 10, desc: "Retrocede con una corta ventana de protección y dispara por delante." },
        vector_lens: { name: "Esquiva cinética", icon: "◉", color: "#9dafff", time: 13, desc: "Esquiva brevemente y desvía los proyectiles cercanos." },
        vector_slingshot: { name: "Honda inercial", icon: "⌁", color: "#84dcff", time: 10, desc: "Salta de lado alrededor del objetivo sin atravesar obstáculos." },
        vector_split: { name: "Doble trayectoria", icon: "⋈", color: "#c4b8ff", time: 9, desc: "Dispara dos abanicos opuestos desde posiciones laterales." },
        vector_overdrive: { name: "Motor de fase", icon: "ϟ", color: "#c4f1ff", time: 15, desc: "Elimina la parálisis y recorta la recarga de las otras ranuras." },
        harpoon_tether: { name: "Ancla de caza", icon: "↯", color: "#d6afff", time: 10, desc: "Engancha al objetivo y arrastra enemigos comunes hacia el piloto." },
        harpoon_needle: { name: "Aguja de vacío", icon: "━", color: "#ee98ff", time: 11, desc: "Perfora a los enemigos que estén alineados con el objetivo." },
        harpoon_salvo: { name: "Caza de enjambre", icon: "⋰", color: "#c5a6ff", time: 12, desc: "Rodea al objetivo con misiles rastreadores." },
        harpoon_lance: { name: "Lanza de juicio", icon: "◈", color: "#ffafd6", time: 15, desc: "Castiga a un solo objetivo, con potencia extra desde lejos." },
        harpoon_mine: { name: "Mina de pulso", icon: "✦", color: "#d8b5ff", time: 12, desc: "Detona una carga a media distancia con dos zonas de impacto." },
        harpoon_scatter: { name: "Flor de fragmentos", icon: "✷", color: "#f4bdff", time: 9, desc: "Rocía metralla alrededor del objetivo en todas direcciones." }
    });
    const campaignSkills=Object.freeze({andromeda_chain:{name:'Tormenta de iones',icon:'✦',color:'#bce9ff',time:12,desc:'Encadena relámpagos sobre hasta cinco enemigos cercanos.'},andromeda_singularity:{name:'Colapso prismático',icon:'◆',color:'#f9aaff',time:15,desc:'Ralentiza a los enemigos cercanos y desata una onda de daño.'},andromeda_comet:{name:'Cometa azul',icon:'◇',color:'#8affdf',time:9,desc:'Lanza una salva que atraviesa objetivos.'}}); const campaignWeapons=Object.freeze({andromeda_nebula:{name:'Ráfaga Nebular',color:'#a7efff',damage:15,speed:790,interval:.47,radius:4,life:.95,burst:3,burstGap:.055,offsets:[0],pierce:1,splash:0,splashFactor:0,bounces:0},andromeda_graviton:{name:'Mortero gravitónico',color:'#ff9ee8',damage:28,speed:440,interval:.82,radius:7,life:1.55,burst:1,burstGap:.08,offsets:[0],pierce:0,splash:103,splashFactor:.62,bounces:0},andromeda_pulsar:{name:'Pulso del vacío',color:'#8affdf',damage:12,speed:900,interval:.39,radius:4,life:1.15,burst:1,burstGap:.08,offsets:[-.12,0,.12],pierce:2,splash:0,splashFactor:0,bounces:1}}); const campaignGun=id=>Object.hasOwn(campaignWeapons,id)?campaignWeapons[id]:null; const catalog=Object.freeze({...explorerSkills,...classSkills,...campaignSkills});
    const pools = Object.freeze(Object.fromEntries(
        ["explorer", "aurora", "bastion", "vector", "harpoon", "refractor"].map(pilot => [pilot, Object.freeze(pilot === "explorer" ? Object.keys(explorerSkills) : Object.keys(classSkills).filter(id => id.startsWith(pilot + "_")))])
    ));
    const poolFor = pilot => Object.hasOwn(pools, pilot) ? pools[pilot] : pools.explorer;
    const owns = (pilot, id) => poolFor(pilot).includes(id);
    const innate = pilot => pilot !== "explorer" && Object.hasOwn(pools,pilot) ? pools[pilot][0] : null;
    const MAX = 4;
    const pairs = [
        ['dash','nova','warp'], ['vortex','nova','cryo','surge'],
        ['rail','cryo','barrage'], ['mend','aegis','warp'], ['blink','nova','aegis'],
        ['barrage','missiles','vortex','starfall'], ['solar','harpoon','rail'], ['mirror','aegis','compass'],
        ['rescue','mend','overclock'], ['jammer','vortex','cryo','starfall'], ['overclock','solar','compass']
    ];
    const related = (a,b) => a !== b && (pairs.some(group => group.includes(a) && group.includes(b)) || Object.keys(pools).slice(1).some(classId => owns(classId,a) && owns(classId,b)));
    function create() { return Array(4).fill(null) }
    function clone(slots) {
        return slots.map(s => s && {
            ...s, ids: [...s.ids], ranks: { ...s.ranks },
            ...(s.timers ? { timers: Object.fromEntries(s.ids.map(id => [id, { ...timer(s, id) }])) } : {})
        });
    }
    function timer(slot, id) {
        const value = slot.timers?.[id];
        return value && Number.isFinite(value.left) && Number.isFinite(value.total) ? value : slot;
    }
    function syncTimers(slot) {
        const next = slot.ids.map(id => timer(slot, id)).reduce((a, b) => a.left <= b.left ? a : b);
        slot.left = next.left; slot.total = next.total;
    }
    function transformCooldown(slot, fn) {
        if (slot.ids.length === 1) { slot.left = Math.max(0, fn(slot.left)); return; }
        // Older checkpoints have only the former shared timer. Start each from that remaining time.
        slot.timers = Object.fromEntries(slot.ids.map(id => {
            const old = timer(slot, id);
            return [id, { left: Math.max(0, fn(old.left)), total: old.total }];
        }));
        syncTimers(slot);
    }
    function tick(slots, dt) {
        for (const s of slots) if (s) {
            if (!s.timers && s.ids.length === 1) s.left = Math.max(0, s.left - dt);
            else if (s.timers) {
                for (const id of s.ids) {
                    const value = timer(s, id);
                    if (value !== s && value.left > 0) value.left = Math.max(0, value.left - dt);
                }
                syncTimers(s);
            } else transformCooldown(s, left => left - dt);
        }
    }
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
    function normalizeExclusions(ids, pilotClass) {
        if (!Array.isArray(ids)) return [null, null];
        const safe = id => typeof id === 'string' && (pilotClass === undefined ? Object.hasOwn(catalog,id) : owns(pilotClass,id) && id!==innate(pilotClass)) ? id : null;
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
        return Math.max(2, Math.max(...ids.map(id => catalog[id].time * (1 - .16 * ((ranks[id] || 1) - 1)))) * modifier);
    }
    function canFuse(slots, a, b) {
        return a !== b && !!slots[a] && !!slots[b] && slots[a].ids.length + slots[b].ids.length <= MAX;
    }
    function fuse(slots, a, b) {
        if (!canFuse(slots, a, b)) return false;
        const x = slots[a], y = slots[b];
        const ids = [...x.ids, ...y.ids], timers = Object.fromEntries([x, y].flatMap(slot => slot.ids.map(id => {
            const prior = timer(slot, id);
            return [id, { left: prior.left, total: prior.total }];
        })));
        slots[a] = { ids, ranks: { ...x.ranks, ...y.ranks }, timers, left: 0, total: 0 };
        syncTimers(slots[a]);
        slots[b] = null; return true;
    }
    const isFused = slot => (slot?.ids.length || 0) > 1;
    function autoFusionSlot(pilot) {
        const slots = pilot.slots;
        return isFused(slots[pilot.autoFusion]) ? pilot.autoFusion : slots.findIndex(isFused);
    }
    function fusePilot(pilot, a, b) {
        const slots = pilot.slots, selected = slots[autoFusionSlot(pilot)], left = slots[a], right = slots[b];
        if (!fuse(slots, a, b)) return false;
        const fused = slots[a];
        if (!isFused(left) && !isFused(right)) {
            const first = slots.findIndex((slot, index) => index === a || !isFused(slot));
            [slots[first], slots[a]] = [fused, slots[first]];
        }
        pilot.autoFusion = slots.indexOf(selected === left || selected === right || !selected ? fused : selected);
        return true;
    }
    function use(slots, index, modifier, effect) {
        const s = slots[index];
        if (!s || s.left > 0) return false;
        if (!isFused(s)) {
            s.left = s.total = cooldown(s.ids, s.ranks, modifier);
            effect(s.ids[0], rank(s, s.ids[0]));
            return true;
        }
        if (!s.timers) transformCooldown(s, left => left);
        const ready = s.ids.filter(id => timer(s, id).left === 0);
        for (const id of ready) {
            const value = timer(s, id);
            value.left = value.total = cooldown([id], s.ranks, modifier);
        }
        syncTimers(s);
        for (const id of ready) effect(id, rank(s, id));
        return ready.length > 0;
    }
    function castExtra(p, id, rank, c) {
        const color = catalog[id]?.color, boost = power(rank), TAU = Math.PI * 2;
        const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const ring = (o, r) => c.rings.push({ x: o.x, y: o.y, r: 0, max: r, l: .45, c: color });
        const enemies = () => [...c.foes, c.boss].filter(c.targetable);
        const visualLine = (a, b, dots, size = 2) => {
            for (let i = 1; i <= dots; i++) c.fx(a.x + (b.x - a.x) * i / dots, a.y + (b.y - a.y) * i / dots, color, size, 22);
        };
        if (Object.hasOwn(classSkills, id)) {
            const f = classEffects[id];
            if (f) f(p, rank, c, { color, boost, dist, ring, enemies, visualLine });
            return !!f;
        }
        switch (id) {
            case 'andromeda_chain':{let from=p; for(const e of enemies().filter(e=>dist(p,e)<460).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,5)){visualLine(from,e,10,3);c.damage(e,22*boost*p.dmg,p);from=e;}ring(p,95);return true;} case 'andromeda_singularity':{const radius=155+rank*12;ring(p,radius);for(const e of enemies().filter(e=>dist(p,e)<radius+e.r)){if(e!==c.boss&&!e.echo)e.slow=Math.max(e.slow||0,1.8);c.damage(e,28*boost*p.dmg,p);}return true;} case 'andromeda_comet':{for(const a of [-.12,0,.12])c.shot(c.aim+a,880,20*boost,3);ring(p,70);return true;}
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
                    if (slot && !slot.ids.includes(id)) transformCooldown(slot, left => left * (1 - remaining));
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
    // Class abilities run in the authoritative combat loop. They use the existing
    // cooldown/rank, projectile, damage-credit and replicated FX channels.
    const living = (p,c,r) => c.allies.filter(a => a && !a.offline && a.hp > 0 && Math.hypot(a.x-p.x,a.y-p.y)<=r);
    const missing = a => Math.max(0, 1-a.hp/a.max);
    const heal = (a,v) => { a.hp=Math.min(a.max,a.hp+v); };
    const shield = (a,v,t) => { a.shield=Math.max(a.shield||0,v); a.shieldTime=Math.max(a.shieldTime||0,t); };
    const nearPoint = (a,q,d) => ({x:a.x+Math.cos(q)*d,y:a.y+Math.sin(q)*d});
    function slide(a,q,d,c) {
        const start={x:a.x,y:a.y};
        for(let i=0;i<d;) {
            const step=Math.min(d-i,10), end=nearPoint(a,q,step);
            if(c.solid(end.x,end.y,a.r)) break;
            Object.assign(a,end); i+=step;
        }
        return start;
    }
    function along(a,b,e,r) {
        const x=b.x-a.x,y=b.y-a.y,d=x*x+y*y;
        const t=d?Math.max(0,Math.min(1,((e.x-a.x)*x+(e.y-a.y)*y)/d)):0;
        return Math.hypot(e.x-a.x-x*t,e.y-a.y-y*t)<=r+(e.r||0);
    }
    const canMove = (e,c) => e!==c.boss && !e.echo;
    function bolt(c,p,o,q,vel,damage,color,{pierce=0,hunt=0,life=1.2}={}) {
        if(c.projectiles.length>=380) return;
        c.projectiles.push({owner:p.id,x:o.x,y:o.y,vx:Math.cos(q)*vel,vy:Math.sin(q)*vel,r:hunt?6:4,life,d:damage,pi:pierce,hm:hunt,c:color});
    }
    const classEffects = Object.freeze({
        refractor_pulse(p,n,c,h) {
            const radius=175+18*n, limit=2+n, angle=(o)=>Math.atan2(o.y-p.y,o.x-p.x);
            let reflected=0;
            for(let i=c.bullets.length-1;i>=0&&reflected<limit;i--) {
                const b=c.bullets[i], turn=angle(b)-c.aim;
                if(h.dist(b,p)>radius||Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))>1.10||c.projectiles.length>378) continue;
                c.bullets.splice(i,1); reflected++;
                for(const split of [-.21,.21]) bolt(c,p,b,c.aim+split,650,(8+Math.min(14,b.damage||0)*.24)*p.dmg*h.boost,h.color,{pierce:1});
                c.fx(b.x,b.y,h.color,8,105);
            }
            if(!reflected) for(const q of [-.14,.14]) bolt(c,p,p,c.aim+q,690,11*p.dmg*h.boost,h.color,{pierce:1});
            h.ring(p,radius);
        },
        refractor_vortex(p,n,c,h) {
            const o=nearPoint(p,c.aim,155), radius=115+17*n;
            h.ring(o,radius);h.ring(o,radius*.61);
            for(const e of h.enemies()) if(h.dist(e,o)<=radius+e.r) {
                if(canMove(e,c)) {
                    const d=h.dist(e,o), q=Math.atan2(o.y-e.y,o.x-e.x);
                    slide(e,q,Math.min(39+n*10,d),c);e.slow=Math.max(e.slow||0,1.4+.42*n);
                }
                c.damage(e,10*p.dmg*h.boost,p);
            }
        },
        refractor_shear(p,n,c,h) {
            const from=nearPoint(p,c.aim,55), pair=[-.38,.38].map(q=>[
                nearPoint(from,c.aim-Math.sign(q)*Math.PI/2,47),nearPoint(from,c.aim+q,300+20*n)
            ]);
            for(const [a,b] of pair) h.visualLine(a,b,13,3);
            for(const e of h.enemies()) if(pair.some(([a,b])=>along(a,b,e,18+n*2)))
                c.damage(e,27*p.dmg*h.boost,p);
        },
        refractor_facet(p,n,c,h) {
            const radius=85+9*n; let absorbed=0;
            shield(p,(14+p.max*.09)*h.boost,3+n*.35);h.ring(p,radius);
            for(let i=c.bullets.length-1;i>=0&&absorbed<3+n;i--) if(h.dist(c.bullets[i],p)<=radius) {
                const [b]=c.bullets.splice(i,1); absorbed++;c.fx(b.x,b.y,h.color,5,64);
            }
            const count=4+absorbed;
            for(let i=0;i<count;i++) bolt(c,p,p,c.aim+Math.PI*2*i/count,465,9*h.boost*p.dmg,h.color,{life:.7});
        },
        refractor_diffraction(p,n,c,h) {
            const to=c.target||nearPoint(p,c.aim,260);
            for(const side of [-1,1]) {
                let from=nearPoint(p,c.aim+side*Math.PI/2,58+7*n);
                if(c.solid(from.x,from.y,4)) from=p;
                const q=Math.atan2(to.y-from.y,to.x-from.x);
                h.visualLine(p,from,6);
                for(const cut of [-.12,0,.12]) bolt(c,p,from,q+cut,690,10*h.boost*p.dmg,h.color,{pierce:1});
            }
        },
        refractor_spectrum(p,n,c,h) {
            const radius=180+18*n;
            h.ring(p,radius);h.ring(p,radius*.74);
            for(const e of h.enemies()) if(h.dist(e,p)<=radius+e.r) {
                c.damage(e,(e.slow>0?32:17)*h.boost*p.dmg,p);
                if(canMove(e,c)) e.slow=Math.max(e.slow||0,1.1+n*.18);
            }
        },
        aurora_lattice(p,n,c,h) {
            const r=220+n*18;
            h.ring(p,r);
            for(const a of living(p,c,r)) {
                heal(a,a.max*(.1+.2*missing(a))*h.boost);
                h.visualLine(p,a,8); c.fx(a.x,a.y,h.color,12,95);
            }
        },
        aurora_tonic(p,n,c,h) {
            const r=270+n*25, a=living(p,c,r).sort((a,b)=>missing(b)-missing(a)||Number(!!b.corrosion)-Number(!!a.corrosion))[0]||p;
            a.corrosion=null; heal(a,a.max*.28*h.boost);
            h.visualLine(p,a,13); h.ring(a,67); c.fx(a.x,a.y,h.color,16,115);
        },
        aurora_prism(p,n,c,h) {
            const r=205+n*22;
            h.ring(p,r);
            for(const a of living(p,c,r)) {shield(a,(10+a.max*.11)*h.boost,3.8+n*.45);h.ring(a,32); c.fx(a.x,a.y,h.color,9,65);}
        },
        aurora_sanctum(p,n,c,h) {
            const r=170+n*23;
            h.ring(p,r);h.ring(p,r*.62);
            for(const a of living(p,c,r)) heal(a,a.max*.09*h.boost);
            for(const e of h.enemies()) if(canMove(e,c)&&h.dist(e,p)<=r+(e.r||0)) {e.slow=Math.max(e.slow||0,2.4+n*.4); c.fx(e.x,e.y,h.color,5,55);}
        },
        aurora_pulse(p,n,c,h) {
            const r=220+n*26;
            for(const a of living(p,c,r)) {
                h.ring(a,83+n*9);c.fx(a.x,a.y,h.color,11,100);
                for(const e of h.enemies()) if(h.dist(a,e)<86+n*9+(e.r||0)) c.damage(e,12*h.boost*p.dmg,p);
            }
        },
        aurora_suture(p,n,c,h) {
            const prior=missing(p);p.corrosion=null;
            heal(p,p.max*(.12+.40*prior)*h.boost);
            p.inv=Math.max(p.inv||0,.25+.14*n);h.ring(p,60+n*12);c.fx(p.x,p.y,h.color,22,145);
        },
        bastion_bulwark(p,n,c,h) {
            const r=120+n*19; shield(p,(21+p.max*.28)*h.boost,5+n*.45);h.ring(p,r);
            for(const e of h.enemies()) if(h.dist(p,e)<r+(e.r||0)) {
                if(canMove(e,c)) slide(e,Math.atan2(e.y-p.y,e.x-p.x),27+n*12,c);
                c.fx(e.x,e.y,h.color,7,90);
            }
        },
        bastion_aegis(p,n,c,h) {
            const r=180+n*23; let budget=9+n*5;
            for(let i=c.bullets.length-1;i>=0&&budget;i--) {
                const b=c.bullets[i];if(h.dist(p,b)>r)continue;
                c.bullets.splice(i,1);budget--;c.fx(b.x,b.y,h.color,5,60);
            }
            for(const a of living(p,c,r)) shield(a,(7+a.max*.08)*h.boost,3.2+n*.3);
            h.ring(p,r);h.ring(p,r*.71);
        },
        bastion_ram(p,n,c,h) {
            const q=c.aim, start=slide(p,q,85+n*15,c);p.inv=Math.max(p.inv||0,.36+.06*n);
            h.visualLine(start,p,14,3);c.fx(p.x,p.y,h.color,18,120);
            for(const e of h.enemies()) if(along(start,p,e,40)) {
                c.damage(e,24*h.boost*p.dmg,p);
                if(canMove(e,c)) slide(e,q,35+n*8,c);
            }
        },
        bastion_quake(p,n,c,h) {
            const spots=[52,112,175].map(d=>nearPoint(p,c.aim,d+n*5));
            for(const o of spots) {h.ring(o,57+n*4);c.fx(o.x,o.y,h.color,18,105);}
            for(const e of h.enemies()) {
                const hits=spots.filter(o=>h.dist(o,e)<58+n*4+(e.r||0)).length;
                if(hits)c.damage(e,(12+hits*7)*h.boost*p.dmg,p);
            }
        },
        bastion_ricochet(p,n,c,h) {
            const r=139+n*13;let remaining=2+n*2;
            for(let i=c.bullets.length-1;i>=0&&remaining&&c.projectiles.length<380;i--) {
                const b=c.bullets[i];if(h.dist(p,b)>r)continue;
                c.bullets.splice(i,1);remaining--;
                bolt(c,p,b,c.aim,560,12*h.boost*p.dmg,h.color,{pierce:1});
                c.fx(b.x,b.y,h.color,8,105);
            }
            if(remaining===2+n*2) c.shot(c.aim,520,11,1);
            h.ring(p,r);
        },
        bastion_contract(p,n,c,h) {
            const a=living(p,c,285+n*28).filter(a=>a!==p).sort((a,b)=>missing(b)-missing(a))[0]||p;
            shield(a,(18+a.max*.21)*h.boost,4+n*.55);
            if(a!==p)shield(p,(5+p.max*.07)*h.boost,3.5);
            h.ring(a,50+n*7);h.visualLine(p,a,14);c.fx(a.x,a.y,h.color,17,85);
        },
        vector_afterburn(p,n,c,h) {
            const q=Math.hypot(p.dirX||0,p.dirY||0)>.01?Math.atan2(p.dirY||0,p.dirX||0):c.aim;
            const start=slide(p,q,155+n*36,c);p.inv=Math.max(p.inv||0,.27+n*.035);
            h.visualLine(start,p,17,3);c.fx(p.x,p.y,h.color,18,135);
            for(const e of h.enemies())if(along(start,p,e,28))c.damage(e,14*h.boost*p.dmg,p);
        },
        vector_reversal(p,n,c,h) {
            const initial=slide(p,c.aim+Math.PI,95+n*26,c);p.inv=Math.max(p.inv||0,.24+n*.045);
            h.visualLine(initial,p,12);h.ring(initial,48+n*6);
            for(let i=-1;i<=1;i++)bolt(c,p,initial,c.aim+i*.16,700,(9+n)*h.boost*p.dmg,h.color,{pierce:1});
        },
        vector_lens(p,n,c,h) {
            const r=102+n*15;p.inv=Math.max(p.inv||0,.54+n*.17);h.ring(p,r);
            for(const b of c.bullets) if(h.dist(p,b)<r) {
                const q=Math.atan2(b.y-p.y,b.x-p.x), v=Math.hypot(b.vx,b.vy);
                b.vx=Math.cos(q)*v;b.vy=Math.sin(q)*v;c.fx(b.x,b.y,h.color,5,68);
            }
        },
        vector_slingshot(p,n,c,h) {
            const heading=Math.atan2(p.dirY||0,p.dirX||1);
            const cross=Math.sin(heading-c.aim)>=0?1:-1,q=c.aim+cross*Math.PI*.53;
            const start=slide(p,q,143+n*29,c);p.inv=Math.max(p.inv||0,.27+n*.035);
            h.visualLine(start,p,15);h.ring(p,56+n*8);
            for(const e of h.enemies())if(h.dist(p,e)<66+n*8+(e.r||0))c.damage(e,17*h.boost*p.dmg,p);
        },
        vector_split(p,n,c,h) {
            for(const side of [-1,1]) {
                const o=nearPoint(p,c.aim+side*Math.PI/2,36+n*7);
                if(c.solid(o.x,o.y,4))Object.assign(o,{x:p.x,y:p.y});
                const a=c.aim+(side>0?Math.PI:0);
                for(let i=-1;i<=1;i++)bolt(c,p,o,a+i*.21,620,12*h.boost*p.dmg,h.color,{pierce:2});
                h.visualLine(p,o,6);c.fx(o.x,o.y,h.color,10,75);
            }
        },
        vector_overdrive(p,n,c,h) {
            p.paralyzed=0;p.corrosion=null;p.shoot=Math.min(p.shoot||0,0);
            for(const slot of p.slots)if(slot&&!slot.ids.includes('vector_overdrive'))transformCooldown(slot, left => left - (1.4+n*.67));
            h.ring(p,82+n*10);c.fx(p.x,p.y,h.color,25,130);
        },
        harpoon_tether(p,n,c,h) {
            const e=c.target;
            if(!e||!c.targetable(e)){c.shot(c.aim,840,24,1);return;}
            h.visualLine(p,e,18,3);
            if(canMove(e,c)) {const d=h.dist(p,e);slide(e,c.aim+Math.PI,Math.min(d*.34+n*10,Math.max(0,d-p.r-e.r-80)),c);e.slow=Math.max(e.slow||0,.8+n*.23);}
            c.damage(e,37*h.boost*p.dmg,p);c.fx(e.x,e.y,h.color,18,119);
        },
        harpoon_needle(p,n,c,h) {
            const o=nearPoint(p,c.aim,665+n*32);
            h.visualLine(p,o,29,3);
            for(const e of h.enemies())if(along(p,o,e,11+n*2))c.damage(e,26*h.boost*p.dmg,p);
        },
        harpoon_salvo(p,n,c,h) {
            const o=c.target||nearPoint(p,c.aim,260);
            for(let i=0;i<4+n;i++){
                const q=c.aim+Math.PI*2*i/(4+n), launch=nearPoint(o,q,105+n*8);
                const from=c.solid(launch.x,launch.y,5)?p:launch;
                const aim=Math.atan2(o.y-from.y,o.x-from.x);
                bolt(c,p,from,aim,375,7*h.boost*p.dmg,h.color,{hunt:1,life:1.75});
                c.fx(from.x,from.y,h.color,7,75);
            }
        },
        harpoon_lance(p,n,c,h) {
            const e=c.target;
            if(!e||!c.targetable(e)){c.shot(c.aim,770,30,0);return;}
            const range=h.dist(p,e), mult=1+Math.min(1,range/650)*.7;
            c.damage(e,38*h.boost*mult*p.dmg,p);h.visualLine(p,e,19,3);h.ring(e,48+n*7);c.fx(e.x,e.y,h.color,26,135);
        },
        harpoon_mine(p,n,c,h) {
            const o=nearPoint(p,c.aim,c.target?Math.min(465,h.dist(p,c.target)*.66):240);
            const r=111+n*17;h.ring(o,r);h.ring(o,r*.41);c.fx(o.x,o.y,h.color,24,139);
            for(const e of h.enemies()) {
                const d=h.dist(o,e); if(d<r+(e.r||0))c.damage(e,(d<r*.41+(e.r||0)?43:19)*h.boost*p.dmg,p);
            }
        },
        harpoon_scatter(p,n,c,h) {
            let o=c.target||nearPoint(p,c.aim,230);
            if(c.solid(o.x,o.y,5))o=p;
            const count=7+n*2;
            for(let i=0;i<count;i++)bolt(c,p,o,c.aim+Math.PI*2*i/count,480,9*h.boost*p.dmg,h.color,{pierce:1,life:.63});
            h.ring(o,79+n*8);c.fx(o.x,o.y,h.color,21,128);
        }
    });
    const healingSkills = new Set(['mend', 'rescue', 'aurora_lattice', 'aurora_tonic', 'aurora_sanctum', 'aurora_suture']);
    function pickCombatSkill(ids, pilotClass, random) {
        const first = ids[Math.floor(random() * ids.length)];
        if (!healingSkills.has(first) || random() < (pilotClass === 'aurora' ? .55 : .35)) return first;
        const alternatives = ids.filter(id => !healingSkills.has(id));
        return alternatives.length ? alternatives[Math.floor(random() * alternatives.length)] : null;
    }
    // Front-load the four slots, then reserve at least every other level for passive-only cards.
    function battleOffer(slots, level, random = Math.random, exclusions = null, pilotClass = 'explorer', campaignUnlocked=false) {
        if (level < 2 || (level > 5 && level % 2 !== 0)) return null;
        const blocked = normalizeExclusions(exclusions,pilotClass), pool=campaignUnlocked?[...poolFor(pilotClass),...Object.keys(campaignSkills)]:poolFor(pilotClass);
        const owned = idsOf(slots).filter(id => pool.includes(id) && !blocked.includes(id));
        const fresh = slots.includes(null) ? pool.filter(id => !blocked.includes(id) && !owned.includes(id)) : [];
        const upgrades = owned.map(id => ({ id, rank: rank(slots.find(s => s?.ids.includes(id)), id) }))
            .filter(x => x.rank < MAX);
        if (fresh.length) {
            const id = pickCombatSkill(fresh, pilotClass, random);
            return id ? { id, type: 'new' } : null;
        }
        if (!upgrades.length) return null;
        const minRank = Math.min(...upgrades.map(x => x.rank));
        const rankPool = upgrades.filter(x => x.rank === minRank).map(x => x.id);
        const id = pickCombatSkill(rankPool, pilotClass, random);
        if (id) return { id, type: 'rank' };
        // A rare heal cannot block later ranks of a pilot's non-healing skills.
        const alternative = upgrades.filter(x => !healingSkills.has(x.id));
        if (!alternative.length) return null;
        const nextRank = Math.min(...alternative.map(x => x.rank));
        const poolAtRank = alternative.filter(x => x.rank === nextRank);
        return { id: poolAtRank[Math.floor(random() * poolAtRank.length)].id, type: 'rank' };
    }
    const xpCosts = [25];
    const xpDivisors = Object.freeze([2, 4, 10, 20, 40, 60, 120, 240, 420, 640, 1280]);
    function xpForLevel(level) {
        const n = Number.isFinite(level) ? Math.max(0, Math.floor(level) - 1) : 0;
        // Each entry is XP from that level to the next; the outgoing multiplier changes each decade until level 100.
        while (xpCosts.length <= n && xpCosts.at(-1) < Number.MAX_SAFE_INTEGER) {
            const previous = xpCosts.at(-1);
            const level = xpCosts.length + 1;
            const divisor = xpDivisors[Math.min(xpDivisors.length - 1, Math.floor(level / 10))];
            xpCosts.push(Math.min(Number.MAX_SAFE_INTEGER, previous + Math.ceil(previous / divisor)));
        }
        return xpCosts[Math.min(n, xpCosts.length - 1)];
    }
    const rankName = n => n >= MAX ? 'MÁX.' : 'NV. ' + n;
    const label = slot => slot?.ids.map(id => catalog[id].name + ' · ' + rankName(rank(slot,id))).join(' + ') || 'Hueco vacío';
    const api = Object.freeze({ campaignSkills,campaignWeapons,campaignGun,catalog, poolFor, owns, innate, MAX, create, clone, tick, acquire, normalizeExclusions, upgrade, castExtra, canFuse, fuse, isFused, autoFusionSlot, fusePilot, timer, use, label, rank, maxed, power, cooldown, idsOf, related, battleOffer, xpForLevel, rankName });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else window.NeonSkills = api;
})();
