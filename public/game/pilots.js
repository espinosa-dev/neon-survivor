/* Game roles are separate from cosmetic inventory. */
(() => {
    'use strict';
    const catalog=Object.freeze({
        explorer:Object.freeze({name:'Explorador',role:'Equilibrado',tone:'#a9c5d9',info:'El piloto original. Sin ventajas ni penalizaciones de clase; conserva tus mejoras.'}),
        aurora:Object.freeze({name:'Aurora',role:'Sanidad de campo',tone:'#70efbd',palette:'aurora',shape:'standard',skill:'aurora_lattice',skillName:'Red vital',info:'Ingeniería médica. Regeneración superior y apoyo en equipo; su arma prioriza la cadencia sobre el daño bruto.'}),
        bastion:Object.freeze({name:'Bastión',role:'Vanguardia pesada',tone:'#ffbb83',palette:'ember',shape:'bulwark',skill:'bastion_bulwark',skillName:'Baluarte',info:'Armadura pesada, escudos, impactos de área y control de espacio. Más vida y menos movilidad.'}),
        vector:Object.freeze({name:'Vector',role:'Interceptor',tone:'#a7c7ff',palette:'ion',shape:'scout',skill:'vector_afterburn',skillName:'Postcombustión',info:'Alta movilidad, proyectiles precisos y maniobras de evasión. Menos vida: no se queda quieto.'}),
        harpoon:Object.freeze({name:'Arpón',role:'Cazador de élite',tone:'#d6afff',palette:'eclipse',shape:'spectre',skill:'harpoon_tether',skillName:'Ancla de caza',info:'Perfora y aísla blancos prioritarios. Golpes potentes y de menor cadencia; su defensa es mantener las distancias.'})
    });
    const normalize=id=>typeof id==='string' && Object.hasOwn(catalog,id)?id:'explorer';
    const get=id=>catalog[normalize(id)];
    const level=(levels,key)=>Math.max(0,Math.min(5,Math.floor(Number(levels?.[key])||0)));
    const PERKS=Object.freeze({
        aurora:Object.freeze({regen:'+0,45 PV/s por nivel',mag:'+18 m de alcance por nivel'}),
        bastion:Object.freeze({hp:'+12 PV máximos por nivel',armor:'−5 % de daño recibido por nivel'}),
        vector:Object.freeze({speed:'+5 % de velocidad base por nivel',ability:'−6 % de recarga por nivel'}),
        harpoon:Object.freeze({dmg:'+9 % de daño base por nivel',xp:'+10 % de EXP por nivel'})
    });
    function stats(base,id,levels) {
        switch(normalize(id)) {
            case 'aurora': return {...base,regen:base.regen+.45+.15*level(levels,'regen'),dmg:base.dmg*.90,mag:base.mag+4*level(levels,'mag')};
            case 'bastion': return {...base,max:base.max+25+4*level(levels,'hp'),armor:base.armor+.08+.01*level(levels,'armor'),speed:base.speed*.88};
            case 'vector': return {...base,max:base.max-15,speed:(base.speed+215*.015*level(levels,'speed'))*1.18,cooldownMod:base.cooldownMod-.01*level(levels,'ability')};
            case 'harpoon': return {...base,max:base.max-12,dmg:(base.dmg+.02*level(levels,'dmg'))*1.14,xpGain:base.xpGain+.02*level(levels,'xp')};
            default: return base;
        }
    }
    const skillApi=()=>typeof module==='object'&&module.exports?require('./skills.js'):window.NeonSkills;
    function pool(id) { return skillApi()?.poolFor?.(normalize(id)) || (get(id).skill ? [get(id).skill] : null); }
    function initialSkills(starter,id,exclusions=[]) {
        const chosen=[starter?.[0]||null,starter?.[1]||null];
        const available=pool(id), skill=get(id).skill;
        if(!skill) return chosen;
        for(let i=0;i<chosen.length;i++) if(!available.includes(chosen[i]) || chosen.indexOf(chosen[i])!==i || exclusions.includes(chosen[i])) chosen[i]=null;
        if(chosen.includes(skill)||exclusions.includes(skill)) return chosen;
        const free=chosen.indexOf(null);
        if(free<0) chosen.push(skill); else chosen[free]=skill;
        return chosen;
    }
    const kit = (name,damage,speed,interval,radius,life,pierce,color,offsets,burst,burstGap,pickup,pickupType) =>
        Object.freeze({name,damage,speed,interval,radius,life,pierce,color,offsets:Object.freeze(offsets),burst,burstGap,pickup,pickupType});
    const kits=Object.freeze({
        aurora:kit('Emisor de fotones',7,590,.28,4,1.05,0,'#70efbd',[0],1,0,'Célula vital','aid'),
        bastion:kit('Cañón de brecha',10,485,.49,6,1.05,0,'#ffb273',[-.125,.125],1,0,'Placa reactiva','shield'),
        vector:kit('Agujas de plasma',5.5,855,.35,3,.8,0,'#a7c7ff',[0],2,.062,'Impulsor de reserva','boost'),
        harpoon:kit('Lanza violeta',15,700,.59,4,1.15,2,'#d6afff',[0],1,0,'Núcleo perforante','pierce')
    });
    function fieldSupply(p,allies) {
        const type=kits[normalize(p.pilotClass)]?.pickupType;
        const refill = (target,amount) => {const old=target.hp; target.hp=Math.min(target.max,target.hp+amount); return Math.round(target.hp-old);};
        const restored=refill(p,type==='aid'?28:type?16:25);
        if(type==='aid') {
            for(const ally of allies) if(p!==ally && ally.hp>0 && !ally.offline && Math.hypot(p.x-ally.x,p.y-ally.y)<=180) refill(ally,14);
            return 'CÉLULA VITAL · +'+restored+' PV';
        }
        if(type==='shield') { p.shield=Math.max(p.shield,20); p.shieldTime=Math.max(p.shieldTime,5); return 'PLACA REACTIVA · ESCUDO'; }
        if(type==='boost') { p.supplyUntil=Math.max(p.supplyUntil||0,5); return 'IMPULSOR · +25 % CADENCIA'; }
        if(type==='pierce') { p.supplyUntil=Math.max(p.supplyUntil||0,5); return 'NÚCLEO · PERFORACIÓN +2'; }
        return '+25 HP';
    }
    function appearance(suit,id) {
        const p=get(id);
        if(!suit||!p.palette||['helmet','body','boots','visor'].some(k=>suit[k]!=='default')||suit.pattern!=='none'||suit.shape!=='standard') return suit;
        return {...suit,helmet:p.palette,body:p.palette,boots:p.palette,visor:p.palette,shape:p.shape};
    }
    function heal(p,allies,power) {
        const amount=Math.max(12,p.max*.22)*power;
        p.hp=Math.min(p.max,p.hp+amount);
        const recipients=[];
        if(p.pilotClass==='aurora') for(const ally of allies) {
            if(ally===p||ally.offline||ally.hp<=0||ally.hp>=ally.max||Math.hypot(p.x-ally.x,p.y-ally.y)>210) continue;
            const recovery=Math.min(ally.max-ally.hp,amount*.65);
            ally.hp+=recovery;
            recipients.push({ally,recovery});
        }
        return recipients;
    }
    const api={catalog,normalize,get,stats,initialSkills,appearance,heal,pool,kits,fieldSupply,PERKS};
    if(typeof module==='object'&&module.exports)module.exports=api;
    else window.NeonPilots=api;
})();
