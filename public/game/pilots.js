/* Game roles are separate from cosmetic inventory. */
(() => {
    'use strict';
    const catalog=Object.freeze({
        explorer:Object.freeze({name:'Explorador',role:'Equilibrado',tone:'#a9c5d9',info:'El piloto original. Sin ventajas ni penalizaciones de clase; conserva tus mejoras.'}),
        aurora:Object.freeze({name:'Aurora',role:'Curación',tone:'#70efbd',palette:'aurora',shape:'standard',skill:'mend',skillName:'Nanocura',info:'Nanocura también cura a aliados en pie dentro de 210 u. +0,45 PV/s de regeneración; −10 % de daño.'}),
        bastion:Object.freeze({name:'Bastión',role:'Defensa',tone:'#ffbb83',palette:'ember',shape:'bulwark',skill:'aegis',skillName:'Égida',info:'+25 PV, +8 puntos de blindaje y escudo un 30 % más potente. −12 % de velocidad.'}),
        vector:Object.freeze({name:'Vector',role:'Movilidad',tone:'#a7c7ff',palette:'ion',shape:'scout',skill:'blink',skillName:'Salto iónico',info:'+18 % de velocidad y salto iónico más largo. −15 PV máximos.'}),
        harpoon:Object.freeze({name:'Arpón',role:'Ataque',tone:'#d6afff',palette:'eclipse',shape:'spectre',skill:'rail',skillName:'Rayo orbital',info:'+14 % de daño y rayo orbital un 25 % más potente. −12 PV máximos.'})
    });
    const normalize=id=>typeof id==='string' && Object.hasOwn(catalog,id)?id:'explorer';
    const get=id=>catalog[normalize(id)];
    function stats(base,id) {
        switch(normalize(id)) {
            case 'aurora': return {...base,regen:base.regen+.45,dmg:base.dmg*.90};
            case 'bastion': return {...base,max:base.max+25,armor:base.armor+.08,speed:base.speed*.88};
            case 'vector': return {...base,max:base.max-15,speed:base.speed*1.18};
            case 'harpoon': return {...base,max:base.max-12,dmg:base.dmg*1.14};
            default: return base;
        }
    }
    function initialSkills(starter,id,exclusions=[]) {
        const chosen=[starter?.[0]||null,starter?.[1]||null];
        const skill=get(id).skill;
        if(!skill||chosen.includes(skill)||exclusions.includes(skill)) return chosen;
        const free=chosen.indexOf(null);
        if(free<0) chosen.push(skill); else chosen[free]=skill;
        return chosen;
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
    const api={catalog,normalize,get,stats,initialSkills,appearance,heal};
    if(typeof module==='object'&&module.exports)module.exports=api;
    else window.NeonPilots=api;
})();
