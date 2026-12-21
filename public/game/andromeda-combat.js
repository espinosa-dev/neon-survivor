(() => {
    'use strict';
    const TAU = Math.PI * 2;
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
    const polar = (a, s) => [Math.cos(a) * s, Math.sin(a) * s];
    const biomeIndex = biome => {
        if (typeof biome === 'number') return clamp(biome | 0, 0, 3);
        const key = String(biome || '').toLowerCase();
        if (/magnet|magné|cintur/.test(key)) return 1;
        if (/ioniz|falla/.test(key)) return 2;
        if (/prisma|corona/.test(key)) return 3;
        return 0;
    };
    const enemy = (name, r, hp, sp, c, xp, d, pt, pattern, shades) =>
        Object.freeze({ name, r, hp, sp, c, xp, d, pt, pattern, shades: Object.freeze(shades), unlock: 0, weight: 1 });
    const catalog = Object.freeze({
        quartz: enemy('Depredador de cuarzo', 17, 16, 92, '#86f7ff', 5, 16, 350, 'pursuit', ['#103553', '#2f9fb9', '#b6ffff']),
        shardling: enemy('Esquirla viva', 8, 3, 140, '#b8fbff', 1, 9, 110, 'pursuit', ['#214568', '#6ceafa', '#f3ffff']),
        lodestone: enemy('Médula magnética', 20, 26, 68, '#ffb86b', 6, 18, 470, 'pursuit', ['#4c1d47', '#d86455', '#ffe299']),
        ionwasp: enemy('Avispa de la falla', 13, 12, 118, '#b6a1ff', 5, 14, 440, 'pursuit', ['#292051', '#7756d8', '#edf0ff']),
        mirrorkite: enemy('Cometa de espejo', 20, 22, 86, '#ff8ae1', 7, 17, 550, 'pursuit', ['#481c62', '#c14fbc', '#fff1aa'])
    });
    const biomeEnemies = ['quartz','lodestone','ionwasp','mirrorkite'];
    function choose(biome, _time, _wave, rng = Math.random) {
        const main = biomeEnemies[biomeIndex(biome)];
        return rng() < .18 ? 'shardling' : main;
    }
    function stats(id, wave, time) {
        const spec = catalog[id];
        if (!spec) return null;
        const { name, shades, ...base } = spec;
        const depth = Math.max(0, (Number(wave) || 1) - 1);
        const hp = Math.round(base.hp * (1 + depth * .13) + Math.max(0, (Number(time) || 0) - 420) * .022);
        return { ...base, hp, max: hp, sp: base.sp * (1 + Math.min(.38, depth * .015)), d: base.d + depth * .3 };
    }
    function splinters(e) {
        if (!e || e.t !== 'quartz' || e.noSplit) return [];
        const phase = Number.isFinite(e.ph) ? e.ph : 0;
        return [-1, 1].map(side => {
            const a = phase + side * Math.PI / 2, [dx,dy] = polar(a, 17), [vx,vy] = polar(a, 160);
            const hp = Math.max(3, Math.round(e.max * .2));
            return { ...stats('shardling',1,0), hp, max:hp, t:'shardling', x:e.x+dx, y:e.y+dy, flightX:vx,
                flightY:vy, ph:phase + side, hit:0, cd:.3, noSplit:true, reinforcement:e.reinforcement };
        });
    }
    function enemyShot(e, angle, speed, patch = {}) {
        const [vx, vy] = polar(angle, speed);
        return { x:e.x, y:e.y, vx, vy, r:5, life:2, damage:e.d * .72, color:e.c, ...patch };
    }
    function steer(e, {dx,dy,d,dt}, emit) {
        if (!catalog[e.t]) return null;
        let ux=dx/d, uy=dy/d, pace=1;
        const a=Math.atan2(dy,dx);
        e.andromedaDelay = (e.andromedaDelay ?? 1.15) - dt;
        e.andromedaBurst = Math.max(0, (e.andromedaBurst || 0) - dt);
        if (e.t === 'quartz') {
            pace = e.hp > e.max * .48 ? .84 : 1.35;
        } else if (e.t === 'shardling') {
            const [mx,my] = polar(a + Math.sin(e.ph * 6) * .37, 1);
            ux=mx; uy=my;
        } else if (e.t === 'lodestone') {
            if (e.andromedaDelay < .55 && e.andromedaDelay > 0) pace=.28;
            if (e.andromedaDelay <= 0 && d < 380) {
                for (const turn of [-.24,0,.24]) emit(enemyShot(e,a+turn,145,{r:8,turn:1.55,life:2.5}));
                e.andromedaDelay=3.0;
            }
        } else if (e.t === 'ionwasp') {
            if (e.andromedaDelay <= 0 && d < 310) {
                e.andromedaBurst=.38; e.andromedaAngle=a; e.andromedaDelay=2.2;
                emit(enemyShot(e,a + Math.PI,220,{r:4,life:.85}));
            }
            if (e.andromedaBurst > 0) {
                [ux,uy]=polar(e.andromedaAngle,1); pace=2.1;
            } else {
                [ux,uy]=polar(a+Math.sin(e.ph * 4.5) * .63,1);
            }
        } else if (e.t === 'mirrorkite') {
            if (d < 175) pace=-.43;
            if (e.andromedaDelay <= 0 && d < 410) {
                for (const turn of [-.43,.43]) emit(enemyShot(e,a+turn,270,{r:5,turn:1.1,life:1.65}));
                e.andromedaDelay=2.5;
            }
        }
        return {ux,uy,pace,contact:true};
    }
    const fire = (name, color, damage, speed, interval, extras = {}) =>
        Object.freeze({name, color, damage, speed, interval, radius:4, life:1.0, burst:1, burstGap:.08, offsets:Object.freeze([0]),
            pierce:0, splash:0, splashFactor:0, bounces:0, ...extras});
    const guns = Object.freeze([
        fire('Aguja de Cuarzo','#9efbff',15,720,.32,{life:1.25,bounces:2}),
        fire('Acople de Polaridad','#ffb76a',23,480,.46,{radius:6,splash:62,splashFactor:.52}),
        fire('Lanza de Iones','#bca4ff',14,960,.37,{pierce:2,life:.8,burst:2,burstGap:.07}),
        fire('Abanico Especular','#ff93e3',9,690,.34,{offsets:Object.freeze([-.17,0,.17]),bounces:1})
    ]);
    const gun = biome => guns[biomeIndex(biome)];
    function ricochet(b, hit, enemies, boss) {
        if (!(b.bounces > 0)) return false;
        let best=null, min=310;
        const tried=b.ricochetHits ||= [];
        tried.push(hit);
        function consider(e) {
            if (!e || !(e.hp > 0) || e.leap || tried.includes(e)) return;
            const d=Math.hypot(e.x-b.x,e.y-b.y);
            if (d < min && d > 1) { best=e; min=d; }
        }
        for (const e of enemies) consider(e);
        consider(boss);
        if (!best) return false;
        const speed=Math.hypot(b.vx,b.vy);
        b.vx=(best.x-b.x)/min*speed;
        b.vy=(best.y-b.y)/min*speed;
        b.ig=hit; b.bounces--; b.d*=.76; b.life=Math.max(b.life,.61);
        return true;
    }

    // Sprites are painted onto a 1px raster and cached per pose, not enlarged from
    // a low-resolution mask. Every facet and bevel is built from integer runs.
    const prismPalettes=Object.freeze({
        quartz:['#071125','#122849','#1a4765','#216d88','#3495aa','#6ad9dd','#b2f3e7','#f2ffe9','#f3bf83'],
        shardling:['#08152d','#1b3355','#266689','#3198b2','#57c7c9','#8ae7dd','#c1fff1','#fff9d6','#f3c27b'],
        lodestone:['#1b1124','#362034','#632b44','#913c46','#b76050','#ec9860','#ffd28b','#fff5cb','#b4eff2'],
        ionwasp:['#0e122c','#23234c','#3d377a','#67539a','#8376c5','#a999e4','#ddd3fe','#f7efff','#7fe3ec'],
        mirrorkite:['#1a102a','#332044','#572b64','#864679','#b66799','#de8eb9','#fac7d8','#fff5ce','#83e8dc'],
        prism:['#120d26','#251939','#4c2861','#783776','#ac588c','#e48ab1','#fbc8d4','#fff6cb','#a1fff1'],
        'magnetic-warden':['#1b1022','#372136','#603045','#8d473f','#bd6247','#e9945d','#ffd18a','#fff3c6','#a4eff1'],
        'ion-nest':['#0d122c','#212348','#3e3a72','#5c5193','#8379bb','#b0a5ed','#dbd1ff','#f7f5ff','#74eeeb'],
        pillar:['#1c102a','#352049','#543064','#884683','#b9619e','#ee88c1','#ffd0df','#fff4d8','#9affea']
    });
    function raster(ctx,w,h,colors) {
        const ox=w>>1,oy=h>>1;
        function rect(x,y,a,b,c) {
            ctx.fillStyle=colors[c];ctx.fillRect(x+ox,y+oy,a,b);
        }
        const dot=(x,y,c)=>rect(x,y,1,1,c);
        function line(x,y,ex,ey,c,width=1) {
            const dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=Math.sign(ex-x),sy=Math.sign(ey-y),r=width>>1;
            let e=dx+dy;
            for(;;) {
                rect(x-r,y-r,width,width,c);
                if(x===ex&&y===ey)break;
                const z=e*2;
                if(z>=dy){x+=sx;e+=dy;}
                if(z<=dx){y+=sy;e+=dx;}
            }
        }
        function face(pts,c) {
            const ys=pts.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
            for(let y=lo;y<hi;y++){
                const cuts=[],row=y+.5;
                for(let i=0,j=pts.length-1;i<pts.length;j=i++){
                    const [x0,y0]=pts[j],[x1,y1]=pts[i];
                    if((y0>row)!==(y1>row))cuts.push(x0+(row-y0)*(x1-x0)/(y1-y0));
                }
                cuts.sort((a,b)=>a-b);
                for(let i=0;i<cuts.length;i+=2){
                    const x=Math.ceil(cuts[i]-.5),end=Math.ceil(cuts[i+1]-.5);
                    if(end>x)rect(x,y,end-x,1,c);
                }
            }
        }
        const path=(pts,c,width=1)=>pts.slice(1).forEach(([x,y],i)=>line(...pts[i],x,y,c,width));
        const silhouette=(pts,c=0)=>{face(pts,c);path(pts.concat([pts[0]]),c,2);};
        const grain=(pts,c)=>pts.forEach(([x,y])=>dot(x,y,c));
        return {rect,dot,line,face,path,silhouette,grain};
    }
    const mirror=(points,side)=>points.map(([x,y])=>[x*side,y]);
    function quartzArt(p,frame,state) {
        const {rect,dot,line,face,path,silhouette,grain}=p;
        for(const s of [-1,1]){
            const o=frame&1;
            const form=(points)=>mirror(points.map(([x,y])=>[x,y+(x>19?o:0)]),s);
            silhouette(form([[9,-8],[13,-16],[21,-21],[29,-18],[31,-11],[25,-9],[28,-3],[26,5],[19,12],[13,10],[11,4]]));
            face(form([[11,-7],[15,-14],[22,-19],[28,-17],[29,-12],[24,-9],[26,-4],[23,4],[19,8],[14,7]]),2);
            face(form([[15,-14],[22,-19],[28,-17],[23,-12],[20,-8],[15,-7]]),5);
            face(form([[23,-12],[28,-17],[29,-12],[24,-9],[22,-7]]),3);
            face(form([[16,-6],[24,-9],[26,-4],[22,-2],[19,5],[14,7]]),4);
            face(form([[22,-2],[26,-4],[23,4],[19,8],[17,6]]),1);
            path(form([[19,-16],[22,-18],[26,-17]]),7);
            path(form([[16,-4],[18,-6],[22,-7]]),6);
            path(form([[23,2],[21,5],[18,7]]),3);
            grain(form([[21,-14],[25,-16],[25,-13],[19,-11],[20,-5],[18,0],[20,3]]),6);
            rect(23*s-(s<0?2:0),-14+o,2,1,8);
        }
        silhouette([[-17,-10],[-10,-19],[-5,-21],[1,-19],[7,-23],[13,-18],[18,-13],[19,1],[15,11],[9,17],[3,20],[-4,19],[-10,16],[-16,11],[-19,3]]);
        face([[-16,-9],[-8,-18],[-3,-19],[1,-17],[7,-21],[12,-17],[16,-12],[17,0],[14,10],[8,16],[2,18],[-5,17],[-12,13],[-17,7]],2);
        face([[-15,-8],[-8,-18],[-2,-18],[1,-14],[-4,-9],[-10,-5],[-13,2],[-16,3]],5);
        face([[1,-14],[7,-21],[12,-17],[16,-12],[7,-10],[2,-9],[-4,-9]],4);
        face([[-16,4],[-11,1],[-8,8],[-3,12],[-5,17],[-12,13],[-17,6]],3);
        face([[7,-10],[16,-12],[17,1],[13,7],[9,6],[12,-2],[5,-5]],3);
        face([[-5,9],[8,7],[13,8],[8,15],[2,18],[-5,17]],4);
        face([[-11,-2],[-7,-6],[1,-9],[7,-7],[12,-3],[11,4],[7,10],[-3,12],[-8,8]],0);
        face([[-9,-1],[-6,-4],[1,-7],[6,-5],[9,-1],[9,4],[4,8],[-3,9],[-7,6]],1);
        face([[-2,-4],[3,-5],[7,-1],[5,4],[0,6],[-4,2]],3);
        face([[-2,-3],[2,-4],[5,-1],[4,2],[0,4],[-3,1]],state==='cracked'?8:6);
        rect(-1,-2,3,2,state==='flash'?7:6);dot(1,-2,7);
        path([[-14,-9],[-8,-16],[-4,-17]],6);
        path([[3,-16],[7,-20],[10,-18]],7);
        path([[-10,11],[-6,14],[-2,15]],5);
        path([[14,1],[12,7],[10,10]],5);
        grain([[-12,-9],[-11,-12],[-6,-15],[-9,-12],[-14,-6],[8,-18],[12,-13],[10,-12],[13,-11],[-13,6],[-12,9],[-7,14],[7,13],[10,11]],6);
        for(const [x,y] of [[-11,4],[-8,10],[4,12],[8,10],[12,3]]){rect(x,y,2,1,8);dot(x,y,7);}
        if(state==='cracked') {
            path([[2,-17],[0,-13],[3,-10],[2,-6]],0,2);
            path([[3,-17],[1,-13],[4,-10],[3,-7]],8);
            path([[-6,8],[-8,11],[-7,14],[-10,16]],0,2);
            grain([[-8,12],[-7,14],[-9,15]],8);
        }
    }
    function shardlingArt(p,frame) {
        const {rect,dot,face,path,silhouette,grain}=p, a=frame&1;
        silhouette([[-14,-2],[-11,-8],[-5,-9],[-2,-14],[4,-12],[7,-7],[12,-5],[15,1],[9,7],[3,11],[-4,9],[-8,5]]);
        face([[-13,-2],[-10,-7],[-5,-8],[-2,-13],[4,-11],[7,-6],[11,-4],[13,1],[8,6],[3,10],[-4,8],[-8,4]],2);
        face([[-11,-2],[-10,-6],[-4,-7],[-2,-12],[3,-11],[3,-7],[-2,-4],[-4,1],[-8,2]],5);
        face([[3,-7],[6,-6],[10,-4],[13,1],[7,5],[3,3],[2,-1]],4);
        face([[-5,1],[-4,-3],[0,-5],[4,-3],[6,0],[4,4],[-1,6],[-4,4]],0);
        face([[-2,-2],[1,-3],[3,0],[2,2],[-1,3]],6);
        path([[-8,-5],[-4,-6],[-2,-11]],7);
        path([[7,4],[9,3],[11,1]],6);rect(-9,2,3,1,8);
        grain([[-9,-4],[-7,-5],[4,-8],[10,-2],[7,0],[-4,5],[1,8]],7);
        dot(-13,6+a,5);dot(-11,7+a,7);dot(9,8-a,6);
    }

    function fieldMagnet(p,side,o,length) {
        const {rect,face,path,silhouette,grain}=p;
        const f=pts=>mirror(pts.map(([x,y])=>[x+o,y]),side);
        silhouette(f([[6,13],[10,5],[12,-7],[12,-16],[19,-length],[27,-length],[30,-length+4],[28,-11],[25,-7],[25,4],[22,14],[16,18]]));
        face(f([[8,12],[12,4],[14,-7],[14,-15],[20,-length+2],[26,-length+2],[28,-length+5],[26,-12],[23,-7],[23,4],[20,12],[15,16]]),2);
        face(f([[15,-8],[15,-14],[20,-length+2],[26,-length+2],[28,-length+5],[26,-14],[21,-8]]),4);
        face(f([[18,-15],[20,-length+2],[26,-length+2],[26,-length+5],[22,-15]]),5);
        face(f([[14,-6],[20,-8],[23,-7],[22,3],[19,12],[15,15],[11,12],[14,2]]),4);
        face(f([[20,-6],[23,-7],[22,3],[19,11],[17,11],[18,4]]),3);
        path(f([[20,-length+3],[23,-length+3],[26,-length+4]]),7);
        path(f([[15,-6],[17,-3],[17,2],[15,6]]),6);
        for(let y=-4;y<8;y+=4) {
            path(f([[18,y],[21,y-2]]),1,2);
            grain(f([[18,y],[21,y-2]]),6);
        }
        grain(f([[19,-16],[21,-18],[24,-17],[25,-15],[17,7],[15,11],[22,-9]]),6);
        path(f([[10,12],[14,15],[18,13]]),5);
        for(const y of [-length+4,-length+7,-length+10]) rect(side*(24+o)-(side<0?2:0),y,2,1,8);
    }
    function lodestoneArt(p,frame,state) {
        const {rect,dot,face,path,silhouette,grain}=p;
        for(const s of [-1,1])fieldMagnet(p,s,frame,state==='charge'?25:23);
        silhouette([[-13,-11],[-8,-17],[6,-17],[12,-12],[14,-4],[12,8],[8,15],[3,18],[-7,16],[-13,11],[-16,1]]);
        face([[-13,-9],[-7,-15],[6,-15],[11,-11],[12,-4],[10,8],[7,13],[3,16],[-6,14],[-12,9],[-14,1]],2);
        face([[-13,-8],[-7,-15],[3,-15],[7,-12],[4,-9],[-4,-6],[-8,-1],[-13,0]],5);
        face([[9,-12],[11,-10],[12,-4],[8,4],[8,9],[4,14],[1,15],[4,6],[4,-5]],3);
        face([[-9,-5],[-5,-9],[3,-9],[8,-6],[9,1],[6,7],[0,9],[-7,6],[-10,1]],0);
        face([[-7,-5],[-4,-7],[3,-7],[6,-5],[7,1],[4,5],[0,7],[-5,4],[-8,1]],1);
        for(const y of [-3,0,3]){rect(-5,y,9,1,y===0?8:6);dot(-4,y,7);dot(4,y,5);}
        path([[-7,-13],[-4,-14],[3,-14]],7);
        path([[-11,7],[-7,11],[-3,12]],5);
        grain([[-8,-11],[-6,-12],[-4,-12],[5,-12],[9,-9],[-11,1],[-9,9],[-6,12],[0,13],[6,10],[9,7]],6);
        for(const [x,y] of [[-13,-3],[11,-4],[-8,13],[8,12]])rect(x,y,2,2,8);
        if(state==='charge'){
            path([[-28,-24],[-20,-26],[-16,-24],[-11,-26],[-5,-21],[1,-24],[7,-21],[12,-25],[17,-23],[21,-26],[28,-24]],8);
            grain([[-26,-29],[-20,-27],[-14,-28],[0,-26],[11,-28],[24,-29]],7);
        }
    }
    function ionwaspArt(p,frame,state) {
        const {rect,dot,face,path,silhouette,grain}=p;
        for(const s of [-1,1]){
            const f=pts=>mirror(pts.map(([x,y])=>[x,y+(x>10?frame*2:0)]),s);
            silhouette(f([[6,-6],[12,-12],[20,-16],[25,-16],[27,-13],[23,-6],[16,2],[10,7],[6,5]]));
            face(f([[7,-5],[13,-11],[21,-14],[25,-14],[25,-13],[22,-7],[15,1],[10,5],[7,4]]),2);
            face(f([[12,-9],[21,-14],[25,-14],[22,-10],[17,-7],[10,-5]]),5);
            face(f([[11,-4],[17,-6],[22,-9],[22,-7],[16,-1],[12,3],[9,4]]),4);
            path(f([[9,-3],[16,-7],[24,-13]]),6);
            path(f([[13,2],[16,-1],[19,-4]]),6);
            grain(f([[20,-12],[22,-12],[17,-9],[15,-8],[19,-5],[15,-4],[12,-2],[18,-3],[13,1]]),7);
            silhouette(f([[6,3],[12,4],[15,7],[16,12],[19,16],[15,15],[10,12],[8,7]]));
            path(f([[8,5],[12,6],[14,12],[17,15]]),3,2);
            path(f([[9,6],[12,8],[14,12]]),6);
        }
        silhouette([[-9,-11],[-4,-16],[4,-16],[9,-12],[10,-6],[7,1],[7,9],[4,14],[1,18],[0,22],[-2,17],[-6,12],[-8,7],[-7,0],[-10,-6]]);
        face([[-8,-10],[-4,-14],[4,-14],[8,-11],[9,-6],[6,1],[6,8],[3,13],[0,20],[-4,13],[-7,7],[-6,0],[-9,-5]],2);
        face([[-7,-10],[-4,-14],[4,-14],[7,-11],[5,-8],[-2,-7],[-7,-6]],5);
        face([[-6,1],[5,1],[6,5],[3,8],[-4,8],[-6,6]],4);
        face([[-5,9],[4,9],[2,14],[0,18],[-3,13]],5);
        path([[-7,-7],[-3,-4],[0,-3],[4,-5],[7,-7]],0,3);
        path([[-7,-7],[-3,-4],[0,-3],[4,-5],[7,-7]],8);
        path([[-3,-13],[2,-13],[5,-12]],7);
        path([[-4,3],[3,3],[5,4]],7);path([[-3,10],[2,10],[3,11]],6);
        grain([[-6,-5],[6,-6],[-2,-12],[0,-12],[-5,4],[4,5],[-3,11],[1,14],[0,16]],7);
        if(state==='dash') {
            for(let i=0;i<5;i++){const y=22+i*3;rect(-2+i%2,y,4-(i>>1),2,i<2?8:i===4?3:6);}
            rect(-7,19,2,3,5);rect(6,21,2,2,5);
        }
    }
    function mirrorKiteArt(p,frame,state) {
        const {rect,dot,face,path,silhouette,grain}=p;
        for(const s of [-1,1]){
            const f=pts=>mirror(pts.map(([x,y])=>[x,y+(x>24?(s===1?frame:-frame):0)]),s);
            silhouette(f([[6,-15],[13,-14],[21,-11],[28,-12],[35,-8],[30,-3],[34,2],[27,5],[23,11],[16,14],[9,12],[6,6]]));
            face(f([[8,-13],[13,-12],[21,-9],[28,-10],[33,-8],[28,-4],[31,2],[25,4],[22,9],[16,12],[10,10],[8,5]]),2);
            face(f([[10,-12],[13,-11],[21,-8],[28,-9],[31,-8],[24,-4],[15,-3],[10,-5]]),5);
            face(f([[10,-5],[15,-3],[24,-4],[28,-3],[30,1],[23,1],[19,4],[13,2]]),4);
            face(f([[13,3],[19,5],[24,2],[27,3],[22,8],[16,11],[11,9]]),3);
            face(f([[17,-7],[21,-7],[26,-8],[29,-8],[25,-6],[19,-5],[15,-5]]),6);
            path(f([[11,-10],[16,-10],[20,-8],[27,-9],[30,-8]]),7);
            path(f([[13,6],[16,8],[21,6],[24,3]]),6);
            path(f([[15,-2],[21,-3],[24,-2],[27,0]]),7);
            grain(f([[10,-8],[12,-9],[17,-7],[19,-7],[21,-6],[15,0],[17,1],[20,0],[19,5],[16,8],[23,4],[27,2]]),6);
            rect(29*s-(s<0?1:0),-7,1,1,8);
        }
        silhouette([[-12,-11],[-9,-19],[-4,-22],[0,-25],[5,-21],[10,-17],[13,-9],[12,2],[8,9],[5,16],[1,25],[-3,20],[-7,15],[-10,9],[-13,3]]);
        face([[-11,-10],[-7,-18],[-3,-20],[0,-23],[4,-20],[9,-16],[11,-9],[11,1],[7,8],[4,15],[1,23],[-3,19],[-6,14],[-9,8],[-12,2]],2);
        face([[-10,-9],[-6,-17],[0,-22],[3,-18],[0,-13],[-5,-9],[-7,-3],[-11,-4]],5);
        face([[0,-13],[3,-18],[8,-15],[11,-9],[8,-5],[3,-7],[-1,-5]],4);
        face([[-9,4],[-5,4],[0,8],[4,8],[7,5],[9,6],[5,12],[1,21],[-2,16],[-7,11]],4);
        face([[-8,-3],[-3,-8],[2,-8],[8,-4],[8,3],[3,7],[-3,6],[-8,2]],0);
        face([[-6,-3],[-2,-6],[2,-6],[6,-3],[6,3],[2,5],[-3,4],[-6,1]],3);
        path([[-4,1],[-1,-3],[1,-3],[4,1]],8,2);
        path([[-7,-12],[-4,-16],[0,-20]],7);
        path([[-5,9],[-2,12],[-1,15]],6);
        grain([[-7,-11],[-6,-14],[-3,-15],[1,-19],[4,-16],[7,-12],[8,-10],[9,-9],[5,10],[4,12],[1,17],[1,20]],7);
        if(state==='charge')for(const s of [-1,1]){
            rect(s*28-1,-3,3,2,8);rect(s*31-1,-8,3,1,7);dot(s*34,-4,8);
        }
    }

    function cutCrystal(p,x,y,w,h,side=1) {
        const {rect,face,path,silhouette,grain}=p;
        const f=pts=>pts.map(([a,b])=>[x+Math.round(a*w/12)*side,y+Math.round(b*h/16)]);
        silhouette(f([[-9,-7],[-2,-16],[7,-13],[12,-5],[10,5],[2,15],[-7,12],[-11,2]]),0);
        face(f([[-8,-7],[-2,-15],[6,-12],[10,-5],[9,4],[2,13],[-6,11],[-10,2]]),2);
        face(f([[-8,-7],[-2,-15],[6,-12],[4,-6],[0,-3],[-7,-1]]),5);
        face(f([[4,-6],[6,-12],[10,-5],[9,4],[4,7],[0,6],[1,-1]]),3);
        face(f([[-7,-1],[0,-3],[1,-1],[0,6],[-6,10],[-9,2]]),4);
        face(f([[0,6],[4,7],[9,4],[3,12],[2,13],[-6,11]]),3);
        face(f([[-3,-11],[2,-10],[3,-7],[-1,-5],[-5,-5]]),6);
        path(f([[-7,-8],[-2,-14],[4,-12]]),7);
        path(f([[-9,1],[-6,7],[-4,8]]),6);
        path(f([[1,-3],[1,1],[0,5]]),6);
        path(f([[8,3],[6,7],[2,11]]),5);
        grain(f([[-6,-8],[-4,-10],[-2,-12],[0,-10],[-2,-9],[2,-9],[4,-10],[6,-7],[7,-6],[-4,0],[2,5],[5,4],[-6,5],[-5,7],[1,10]]),7);
    }
    function prismArt(p,frame,state) {
        const {rect,dot,line,face,path,silhouette,grain}=p, a=frame*2;
        for(const s of [-1,1]){
            // Outer fragments float clear of the damage hull.
            cutCrystal(p,(54+a)*s,-16,11,22,s);
            cutCrystal(p,(46-a)*s,21,8,13,-s);
            cutCrystal(p,(33+a)*s,39,5,8,s);
            const rays=pts=>mirror(pts,s);
            path(rays([[28,-23],[35,-26],[41,-25],[43,-24]]),2,2);
            path(rays([[29,-18],[37,-22],[42,-23]]),8);
            grain(rays([[39,-25],[42,-28],[43,-22],[41,19],[38,23],[41,23],[45,13],[37,34],[35,43]]),6);
        }
        // Split geode shell: three stacked hand-shaded plates and a dark cavity.
        silhouette([[-34,-20],[-23,-33],[-10,-38],[-4,-34],[2,-43],[12,-42],[23,-34],[33,-27],[40,-16],[43,-5],[40,11],[35,22],[27,28],[22,36],[13,40],[5,43],[-4,39],[-13,39],[-22,36],[-28,28],[-37,20],[-42,7],[-43,-8]]);
        face([[-32,-20],[-22,-31],[-10,-36],[-4,-31],[2,-41],[12,-40],[22,-32],[31,-26],[38,-15],[41,-5],[38,10],[34,21],[25,27],[21,34],[13,38],[5,41],[-4,37],[-13,37],[-21,34],[-27,26],[-35,18],[-40,7],[-41,-8]],2);
        face([[-39,-8],[-31,-20],[-22,-30],[-12,-35],[-9,-27],[-14,-19],[-20,-13],[-23,-2],[-29,3],[-35,0]],5);
        face([[-33,-18],[-22,-30],[-13,-34],[-14,-28],[-22,-24],[-27,-17],[-31,-13]],6);
        face([[-12,-27],[-9,-35],[-4,-31],[2,-41],[12,-39],[22,-32],[17,-27],[7,-24],[1,-20],[-7,-20]],4);
        face([[0,-32],[3,-39],[11,-38],[16,-33],[11,-29],[3,-27]],5);
        face([[24,-30],[31,-25],[37,-15],[41,-6],[37,1],[29,2],[24,-1],[24,-12],[19,-19]],3);
        face([[22,-30],[31,-25],[35,-18],[31,-15],[25,-18],[20,-23]],5);
        face([[-39,1],[-32,2],[-27,6],[-25,12],[-20,18],[-21,25],[-25,27],[-34,19],[-39,8]],3);
        face([[-37,5],[-34,8],[-31,14],[-27,19],[-26,24],[-33,18],[-36,12]],5);
        face([[32,3],[39,-1],[37,10],[34,20],[25,25],[20,23],[22,17],[24,9]],4);
        face([[31,9],[36,4],[35,13],[31,19],[25,23],[24,21],[28,16]],5);
        face([[-24,26],[-20,21],[-12,23],[-5,27],[-3,35],[-7,37],[-12,37],[-21,33]],4);
        face([[-11,28],[-5,31],[-2,37],[5,41],[12,38],[15,32],[10,28],[2,26]],5);
        face([[12,29],[17,25],[22,23],[24,26],[19,34],[13,38],[10,36]],3);
        face([[-25,-5],[-20,-13],[-17,-18],[-8,-23],[-2,-22],[5,-24],[14,-22],[21,-16],[25,-9],[27,0],[23,10],[20,17],[12,24],[4,26],[-5,25],[-12,22],[-20,16],[-24,9],[-27,0]],0);
        face([[-23,-4],[-19,-11],[-14,-16],[-7,-19],[-2,-18],[5,-21],[12,-19],[19,-14],[23,-6],[24,1],[20,8],[18,15],[11,22],[4,24],[-4,23],[-12,20],[-18,14],[-22,8],[-24,0]],1);
        // Fractured octahedron suspended above the cavern walls.
        cutCrystal(p,0,1,16,24,1);
        face([[-10,-5],[-4,-10],[1,-14],[7,-10],[11,-5],[8,0],[2,3],[-3,1]],2);
        face([[-7,-4],[-2,-9],[3,-11],[6,-8],[8,-4],[4,-1],[0,0],[-4,-1]],state==='charge'?8:6);
        path([[-3,-5],[-1,-7],[2,-8],[5,-5]],7,2);
        path([[-3,8],[-2,12],[1,17],[4,13],[6,8]],8);
        for(const s of [-1,1]){
            const f=pts=>mirror(pts,s);
            path(f([[2,-26],[7,-29],[12,-28],[17,-25]]),6);
            path(f([[15,-18],[20,-14],[23,-8],[24,-5]]),5);
            path(f([[24,6],[21,12],[18,16],[15,19]]),8);
            path(f([[18,24],[16,28],[13,32]]),6);
            path(f([[19,29],[17,33],[14,36]]),7);
            path(f([[26,4],[30,3],[34,-1]]),6);
            path(f([[31,-13],[32,-9],[34,-5]]),6);
            grain(f([[23,-25],[24,-23],[28,-20],[28,-19],[29,-18],[34,-12],[36,-9],[35,-8],[28,6],[30,10],[31,11],[24,12],[25,13],[27,14],[25,21],[20,29],[18,33],[16,34]]),6);
            for(const [x,y] of [[30,-7],[31,13],[20,23],[9,30],[7,-30],[13,-34]])dot(x*s,y,7);
            line(s*28,0,s*35,-4,2);
        }
        path([[-35,-11],[-30,-17],[-25,-21],[-21,-27]],7);
        path([[1,-36],[4,-39],[10,-38],[14,-35]],7);
        path([[-33,13],[-28,19],[-25,22]],6);
        path([[-24,29],[-20,33],[-14,35]],6);
        grain([[-28,-19],[-24,-22],[-21,-25],[-16,-26],[-34,-7],[-37,-7],[-30,-4],[-35,12],[-33,15],[-29,16],[-15,33],[-18,29],[2,33],[4,34],[7,32],[4,37],[8,36],[-7,-30],[-8,-28],[-4,-26]],7);
        if(state==='charge'){
            for(const s of [-1,1]){
                path(mirror([[10,-5],[18,-9],[27,-10],[32,-12],[47,-14]],s),8);
                grain(mirror([[32,-16],[35,-14],[38,-12],[42,-13],[48,-14],[45,-16],[53,-15],[55,-19]],s),7);
            }
            rect(-4,-6,9,3,7);
        }
    }
    function magneticWardenArt(p,frame,state) {
        const {rect,dot,line,face,path,silhouette,grain}=p;
        for(const s of [-1,1]){
            fieldMagnet(p,s,frame,state==='charge'?35:32);
            const f=pts=>mirror(pts,s);
            silhouette(f([[13,1],[23,-2],[30,-7],[35,-10],[43,-9],[44,-3],[39,1],[37,11],[31,19],[24,19],[18,13]]));
            face(f([[15,1],[24,-1],[31,-6],[35,-8],[42,-8],[42,-4],[38,0],[36,10],[30,17],[24,17],[19,12]]),2);
            face(f([[26,0],[32,-6],[36,-8],[41,-8],[41,-6],[36,-3],[33,2],[29,6],[24,8]]),5);
            face(f([[33,2],[37,1],[35,10],[29,16],[25,16],[27,11]]),3);
            path(f([[31,-4],[36,-7],[40,-7]]),7);
            path(f([[22,4],[25,7],[24,11],[27,14]]),6);
            path(f([[34,3],[34,8],[31,11]]),6);
            grain(f([[24,6],[26,1],[28,-1],[31,-2],[35,-4],[36,1],[33,5],[33,8],[30,14],[28,15],[23,11]]),6);
            for(let y=1;y<11;y+=3)path(f([[28,y],[30,y-2]]),1,2);
        }
        silhouette([[-22,-17],[-12,-28],[-4,-31],[9,-31],[18,-24],[24,-16],[25,-5],[24,4],[20,12],[15,19],[9,25],[5,31],[-4,33],[-10,27],[-17,20],[-24,14],[-26,6],[-26,-6]]);
        face([[-21,-15],[-11,-26],[-3,-29],[8,-29],[17,-22],[22,-15],[23,-6],[22,4],[18,12],[14,18],[7,24],[4,29],[-3,31],[-8,26],[-16,19],[-22,13],[-24,5],[-24,-6]],2);
        face([[-23,-6],[-20,-16],[-11,-26],[-4,-28],[4,-28],[3,-22],[-4,-16],[-13,-12],[-16,-5],[-21,-1]],5);
        face([[4,-27],[9,-28],[16,-22],[21,-16],[22,-11],[16,-8],[9,-12],[3,-17]],4);
        face([[-24,5],[-19,3],[-16,8],[-12,13],[-7,20],[-10,25],[-16,19],[-22,13]],3);
        face([[19,3],[22,3],[18,12],[14,18],[7,24],[3,30],[-1,29],[4,18],[10,13],[12,8]],4);
        silhouette([[-15,-8],[-10,-13],[0,-17],[11,-13],[16,-8],[16,1],[11,6],[4,12],[-4,12],[-11,8],[-16,2]]);
        face([[-14,-7],[-9,-11],[0,-15],[10,-11],[14,-7],[14,0],[10,4],[3,10],[-3,10],[-10,6],[-14,1]],1);
        face([[-10,-4],[-6,-9],[1,-11],[7,-8],[10,-4],[8,0],[3,4],[-1,5],[-7,1]],3);
        path([[-12,-4],[-8,-1],[-4,-3],[0,-1],[4,-3],[8,-1],[12,-4]],8,2);
        path([[-8,3],[-4,5],[-1,5],[2,3],[5,4],[9,1]],6);
        path([[-17,-17],[-11,-23],[-4,-26],[2,-26]],7);
        path([[7,-26],[13,-23],[16,-19]],6);
        path([[-19,9],[-16,13],[-11,17]],6);
        path([[13,11],[9,15],[7,18],[3,23]],6);
        grain([[-17,-16],[-16,-18],[-14,-18],[-11,-21],[-10,-21],[-7,-23],[-6,-24],[-1,-24],[5,-25],[10,-23],[12,-22],[15,-21],[16,-18],[19,-13],[-20,6],[-19,7],[-15,14],[-12,17],[-7,21],[5,21],[6,19],[8,15],[12,13],[15,10]],6);
        if(state==='charge')for(const s of [-1,1]){
            path(mirror([[18,-30],[23,-34],[28,-34],[33,-31],[36,-25],[43,-24],[45,-21]],s),8);
            grain(mirror([[19,-32],[21,-31],[23,-38],[28,-37],[37,-29],[45,-26],[46,-19]],s),7);
        }
        for(const [x,y] of [[-12,-15],[-18,0],[17,0],[14,-14],[-6,20],[3,22]]){rect(x,y,2,2,4);dot(x,y,7);}
    }
    function ionNestArt(p,frame,state) {
        const {rect,dot,line,face,path,silhouette,grain}=p;
        for(const s of [-1,1]){
            const f=pts=>mirror(pts.map(([x,y])=>[x,y+(x>20?frame:0)]),s);
            silhouette(f([[12,-23],[19,-29],[29,-28],[35,-21],[34,-13],[42,-9],[44,-1],[40,8],[34,13],[31,21],[23,27],[15,24],[11,16]]));
            face(f([[14,-22],[19,-27],[28,-26],[33,-21],[32,-13],[40,-8],[42,-1],[38,7],[32,12],[29,19],[22,25],[15,22],[13,16]]),2);
            face(f([[15,-22],[20,-26],[27,-25],[31,-21],[26,-20],[20,-15],[15,-16]]),5);
            face(f([[16,-14],[21,-17],[29,-17],[32,-13],[31,-8],[25,-6],[19,-9]]),4);
            face(f([[25,-6],[33,-11],[39,-7],[41,-1],[37,5],[29,7],[25,4]]),4);
            face(f([[26,9],[33,6],[37,7],[31,12],[28,19],[23,22],[17,21],[18,17]]),3);
            path(f([[19,-23],[22,-25],[27,-24]]),7);
            path(f([[26,-18],[28,-16],[28,-12],[25,-9]]),6);
            path(f([[34,-7],[37,-5],[39,-1],[37,2],[33,3]]),6);
            path(f([[26,9],[27,12],[24,16],[21,17]]),6);
            grain(f([[19,-21],[22,-23],[24,-23],[26,-22],[29,-21],[22,-18],[25,-15],[29,-13],[28,-9],[32,-6],[34,-3],[38,0],[33,0],[35,2],[30,4],[25,11],[23,14],[22,16],[19,19],[20,21]]),6);
            for(const [x,y] of f([[23,-20],[33,-3],[22,13]])){rect(x-3,y-2,7,5,1);rect(x-2,y-1,5,3,4);rect(x-1,y,3,1,8);dot(x,y,7);}
        }
        silhouette([[-24,-16],[-15,-25],[-8,-29],[3,-30],[13,-28],[20,-22],[25,-12],[24,4],[20,12],[17,18],[16,25],[9,33],[2,35],[-4,31],[-10,33],[-17,26],[-20,18],[-23,9],[-26,-2]]);
        face([[-23,-15],[-14,-23],[-7,-27],[3,-28],[12,-26],[19,-21],[23,-12],[22,4],[18,12],[15,18],[14,24],[8,31],[2,33],[-4,29],[-10,31],[-15,25],[-18,17],[-21,9],[-24,-2]],2);
        face([[-22,-15],[-14,-23],[-7,-27],[3,-28],[12,-26],[15,-21],[10,-17],[3,-19],[-5,-17],[-11,-14],[-16,-7],[-22,-8]],5);
        face([[15,-21],[19,-19],[23,-12],[22,-5],[17,-1],[14,-4],[13,-11],[10,-15]],4);
        face([[-23,1],[-18,-2],[-15,3],[-13,13],[-9,20],[-10,29],[-15,25],[-18,17],[-21,9]],3);
        face([[14,8],[20,5],[20,8],[16,14],[14,23],[9,30],[2,33],[1,27],[5,21],[6,14]],4);
        silhouette([[-18,-5],[-13,-12],[-7,-16],[2,-17],[11,-14],[16,-8],[19,0],[16,7],[12,16],[6,20],[-3,20],[-11,16],[-15,10],[-19,2]]);
        face([[-17,-4],[-12,-11],[-7,-14],[2,-15],[10,-12],[15,-7],[17,0],[14,7],[10,14],[5,18],[-3,18],[-10,14],[-14,9],[-17,2]],1);
        for(const [x,y,r] of [[-8,-4,5],[4,-7,4],[9,5,5],[-2,9,6]]){
            cutCrystal(p,x,y,r,Math.round(r*1.25),x<0?-1:1);
            dot(x,y,8);dot(x-1,y-1,7);
        }
        path([[-14,-19],[-8,-24],[-4,-25],[3,-26],[10,-24]],7);
        path([[12,-22],[16,-19],[19,-14]],6);
        path([[-17,6],[-15,13],[-12,17]],6);
        path([[14,15],[12,21],[7,25],[4,28]],7);
        grain([[-18,-14],[-16,-18],[-11,-21],[-9,-22],[-13,-18],[-10,-19],[-6,-22],[-4,-23],[-1,-25],[2,-24],[6,-23],[9,-23],[12,-22],[15,-19],[18,-16],[-17,9],[-16,11],[-12,18],[-11,22],[-10,25],[-9,26],[12,21],[10,24],[8,25],[4,29]],6);
        if(state==='charge'){
            path([[-22,-9],[-17,-12],[-11,-9],[-8,-13],[-2,-10],[4,-13],[8,-9],[11,-11],[18,-6],[23,-7]],8);
            grain([[-25,-8],[-24,-11],[-15,-14],[-8,-14],[1,-17],[5,-15],[12,-12],[14,-11],[21,-10]],7);
        }
    }
    function pillarArt(p) {
        const {rect,face,path,silhouette,grain}=p;
        silhouette([[-13,8],[-11,2],[-9,-22],[-6,-35],[2,-43],[10,-31],[12,-15],[12,4],[16,10],[14,17],[10,23],[3,27],[-6,26],[-13,22],[-16,16]]);
        face([[-12,9],[-10,3],[-8,-21],[-5,-34],[2,-41],[9,-30],[11,-15],[11,4],[14,10],[12,17],[9,22],[2,25],[-6,24],[-12,21],[-14,16]],2);
        face([[-8,-21],[-5,-34],[2,-41],[5,-34],[3,-22],[1,-6],[-2,10],[-8,12]],5);
        face([[5,-34],[9,-30],[11,-15],[11,5],[9,11],[4,12],[1,7],[3,-14]],3);
        face([[-12,9],[-8,12],[-2,10],[0,14],[5,13],[9,11],[13,10],[12,17],[9,21],[2,24],[-5,23],[-11,20],[-13,16]],4);
        path([[-6,-25],[-5,-32],[1,-39],[4,-36]],7);
        path([[2,-28],[1,-19],[0,-13],[0,-4],[-2,5]],6);
        path([[-10,15],[-7,19],[-3,21],[2,21],[7,18]],6);
        path([[6,-28],[7,-25],[7,-21]],6);
        grain([[-5,-26],[-4,-28],[-3,-31],[0,-35],[-5,-16],[-4,-17],[-4,-14],[-4,-13],[1,-22],[-3,-7],[-4,-3],[-3,0],[-5,6],[5,-18],[6,-16],[4,-5],[5,-6],[6,3],[5,7],[-7,17],[-6,18],[-4,19],[2,17],[6,17],[8,16]],7);
        rect(0,-12,2,3,8);
    }
    const pixelCache=new Map();
    const pixelModels=Object.freeze({
        quartz:[66,52,quartzArt],shardling:[32,30,shardlingArt],lodestone:[68,62,lodestoneArt],
        ionwasp:[60,74,ionwaspArt],mirrorkite:[76,58,mirrorKiteArt],prism:[140,100,prismArt],
        'magnetic-warden':[98,84,magneticWardenArt],'ion-nest':[96,80,ionNestArt],pillar:[36,90,pillarArt]
    });
    function pixelSprite(ctx,type,x,y,time,flip,state='normal'){
        const [w,h,paint]=pixelModels[type], frame=Math.floor(Math.max(0,time)*7)%2,key=type+':'+frame+':'+state;
        let image=pixelCache.get(key);
        if(!image){
            image=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
            image.width=w;image.height=h;
            const base=prismPalettes[type];
            const colors=state==='flash'?[...base.slice(0,3),'#886d8a','#b79ca5','#dcc8bd','#fff0e4','#fffafa',base[8]]:
                state==='enraged'?['#171028','#311d4a','#5b304d','#91475b','#bb686c','#ed9b82','#ffd1ae','#fff6cb','#a1fff1']:base;
            paint(raster(image.getContext('2d'),w,h,colors),frame,state);pixelCache.set(key,image);
        }
        const left=Math.round(x-w/2),top=Math.round(y-h/2);
        if(!flip){ctx.drawImage(image,left,top);return;}
        ctx.save();ctx.translate(left+w,top);ctx.scale(-1,1);ctx.drawImage(image,0,0);ctx.restore();
    }
    function draw(ctx,e,time=0,{bob=0,flip=false,flash=false}={}) {
        if (!Object.hasOwn(catalog,e.t)) return false;
        const charging=e.andromedaDelay>0&&e.andromedaDelay<.55;
        const state=flash?'flash':e.t==='quartz'&&e.hp<e.max*.48?'cracked':
            e.t==='ionwasp'&&e.andromedaBurst>0?'dash':charging?'charge':'normal';
        pixelSprite(ctx,e.t,e.x,e.y+bob,time,flip,state);
        return true;
    }
    const PRISM_NAME='EL PRISMA VIVIENTE';
    function createPrism(x,y,crew=1) {
        const max=16000*(1+(clamp(crew,1,4)-1)*.64);
        return {prism:true,k:0,x,y,r:42,hp:max,max,t:0,flash:0,tel:0,c:'#f9a4f5',atk:1.2,phase:1,warning:null,beam:null,pillars:[],sequence:0};
    }
    function prismPath(x,y,pillar,tx,ty) {
        const a=Math.atan2(ty-pillar.y,tx-pillar.x), [dx,dy]=polar(a,650);
        return [{x,y},pillar,{x:pillar.x+dx,y:pillar.y+dy}];
    }
    function segmentDistance(x,y,a,b) {
        const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
        const t=len?clamp(((x-a.x)*dx+(y-a.y)*dy)/len,0,1):0;
        return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
    }
    function tickPrism(b,players,dt,{move,shot,hurt}) {
        if (b.hp <= 0 || !players.length) return;
        const p=players.reduce((nearest,q)=>!nearest || Math.hypot(b.x-q.x,b.y-q.y)<Math.hypot(b.x-nearest.x,b.y-nearest.y)?q:nearest,null);
        b.t+=dt; b.flash=Math.max(0,b.flash-dt); b.atk-=dt;
        b.phase=b.hp/b.max<=.34?3:b.hp/b.max<=.67?2:1;
        if (b.beam && (b.beam.life-=dt)<=0) b.beam=null;
        if (b.warning) {
            const w=b.warning; w.life-=dt; b.tel=Math.max(0,w.life);
            if (w.life <= 0) {
                if (w.beam) {
                    b.beam={...w,life:.26};
                    for (const pilot of players) if (w.paths.some(path => path.slice(1).some((end,i) =>
                        segmentDistance(pilot.x,pilot.y,path[i],end)<18+pilot.r))) hurt(pilot,24+b.phase*8);
                } else for (let i=0;i<w.count;i++) {
                    const a=w.angle+i*TAU/w.count;
                    shot(enemyShot({x:w.x,y:w.y,d:36,c:b.c},a,260+b.phase*35,{r:7,life:2.75,damage:18+b.phase*4}));
                }
                b.warning=null; b.atk=1.42-b.phase*.22;
            }
            return;
        }
        const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy)||1, a=Math.atan2(dy,dx);
        if (b.atk <= 0) {
            b.sequence++;
            if (b.sequence % 3 !== 2) {
                const count=b.phase===1?1:2;
                b.pillars=Array.from({length:count}, (_,i)=>{
                    const [ox,oy]=polar(a+(i%2===0?1:-1)*.96,155+35*i);
                    return {x:b.x+ox,y:b.y+oy};
                });
                b.warning={beam:true,life:1.05-b.phase*.10,paths:b.pillars.map(o=>prismPath(b.x,b.y,o,p.x,p.y))};
            } else {
                b.pillars=[];
                b.warning={beam:false,life:.65,angle:a,x:b.x,y:b.y,count:6+b.phase*3};
            }
            b.tel=b.warning.life;
            return;
        }
        const pace=d>220?56+b.phase*12:d<138?-70:0;
        move(b, dx/d*pace,dy/d*pace,dt);
    }
    function drawPrism(ctx,b,time=0) {
        ctx.save(); ctx.lineCap='square'; ctx.lineJoin='bevel';
        for (const pillar of b.pillars) {
            pixelSprite(ctx,'pillar',pillar.x,pillar.y-9,0,false);
        }
        const beam=b.beam || b.warning;
        if (beam?.beam) for (const [a,p,o] of beam.paths) {
            ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(p.x,p.y);ctx.lineTo(o.x,o.y);
            ctx.setLineDash(b.beam?[]:[9,10]);ctx.lineWidth=b.beam?21:3;
            ctx.strokeStyle=b.beam?'#ef79d6':'#f9b9f4';ctx.stroke();
            if (b.beam) {ctx.lineWidth=7;ctx.strokeStyle='#fff9ce';ctx.stroke();}
        } else if (beam) {
            for(let i=0;i<beam.count;i++){
                const [x,y]=polar(beam.angle+TAU*i/beam.count,85);
                ctx.fillStyle='#ffc879';ctx.fillRect(Math.round(b.x+x)-3,Math.round(b.y+y)-3,6,6);
            }
        }
        ctx.restore();
        pixelSprite(ctx,'prism',b.x,b.y+Math.round(Math.sin(time*3)*3),time,false,
            b.flash>0?'flash':b.beam?'charge':b.phase===3?'enraged':'normal');
    }
    const minis=Object.freeze({
        'magnetic-warden':Object.freeze({name:'CELADOR DE POLARIDAD',biome:'magnetic',color:'#ffae68',r:31,hp:470,score:3800}),
        'ion-nest':Object.freeze({name:'NIDO IÓNICO',biome:'ionized',color:'#b8a4ff',r:29,hp:400,score:3400})
    });
    function createMini(id,x,y,crew=1) {
        const m=minis[id]; if(!m || !Number.isFinite(x) || !Number.isFinite(y)) return null;
        const max=Math.round(m.hp*(1+(clamp(crew,1,4)-1)*.52));
        return {t:id,andromedaMini:true,x,y,r:m.r,hp:max,max,c:m.color,pt:m.score,xp:18,d:21,
            ph:0,hit:0,cd:0,atk:1.55,warning:null,flare:null,phase:1,sequence:0};
    }
    function miniPlan(e,p) {
        const a=Math.atan2(p.y-e.y,p.x-e.x);
        if(e.t==='magnetic-warden') {
            const [dx,dy]=polar(a,295), [nx,ny]=polar(a+Math.PI/2,58);
            const cx=p.x,cy=p.y;
            return {kind:'rails',life:.86,rails:[-1,1].map(side=>({
                a:{x:cx-dx+side*nx,y:cy-dy+side*ny},
                b:{x:cx+dx+side*nx,y:cy+dy+side*ny},
                sign:side,x:nx,y:ny
            }))};
        }
        const spread=e.phase===2?76:86;
        const petals=Array.from({length:3},(_,i)=>{
            const [dx,dy]=polar(a+Math.PI*2*i/3+e.sequence*.44,spread);
            return {x:p.x+dx,y:p.y+dy,r:45+i*4};
        });
        petals.push({x:p.x,y:p.y,r:e.phase===2?58:45});
        return {kind:'mines',life:1.02,petals};
    }
    function miniRails(plan,closing) {
        return plan.rails.map(o=>{
            const dx=-o.sign*o.x*closing,dy=-o.sign*o.y*closing;
            return [{x:o.a.x+dx,y:o.a.y+dy},{x:o.b.x+dx,y:o.b.y+dy}];
        });
    }
    function tickMini(e,players,dt,{move,shot,hurt}) {
        if(!(e?.hp>0) || !players.length) return;
        const p=players.reduce((nearest,q)=>!nearest || Math.hypot(e.x-q.x,e.y-q.y)<Math.hypot(e.x-nearest.x,e.y-nearest.y)?q:nearest,null);
        e.ph+=dt;e.hit=Math.max(0,e.hit-dt);e.atk-=dt;e.cd=Math.max(0,e.cd-dt);e.phase=e.hp/e.max<.4?2:1;
        if(e.flare) {
            const f=e.flare; f.life-=dt;
            if(f.kind==='rails') {
                const advance=clamp(1-f.life/.44,0,1);
                const rails=miniRails(f,advance*.98);
                for(const pilot of players) if(!f.harmed.includes(pilot) && rails.some(([a,b])=>
                    segmentDistance(pilot.x,pilot.y,a,b)<13+(pilot.r||0))) {
                    f.harmed.push(pilot);hurt(pilot,24+e.phase*4);
                }
            } else {
                const age=.48-f.life;
                for(let i=0;i<f.petals.length;i++) if(age>=i*.10 && !f.fired.includes(i)) {
                    const o=f.petals[i]; f.fired.push(i);
                    for(const pilot of players) if(Math.hypot(pilot.x-o.x,pilot.y-o.y)<o.r+(pilot.r||0)) hurt(pilot,18+e.phase*3);
                    const heading=Math.atan2(p.y-o.y,p.x-o.x);
                    for(const shift of [-.4,.4]) shot?.(enemyShot({x:o.x,y:o.y,c:e.c,d:16},heading+shift,145,{r:4,life:1.14,damage:12}));
                }
            }
            if(f.life<=0)e.flare=null;
        }
        if(e.warning) {
            e.warning.life-=dt;
            if(e.warning.life<=0) {
                const w=e.warning;e.warning=null;
                e.flare={...w,life:w.kind==='rails'?.44:.48,harmed:[],fired:[]};
                e.atk=2.2-e.phase*.32;
            }
            return;
        }
        const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
        if(e.atk<=0 && d<=540) {e.sequence++;e.warning=miniPlan(e,p);return;}
        const pace=d>225?85:d<105?-50:0;
        move(e,dx/d*pace,dy/d*pace,dt);
        if(d<e.r+(p.r||0) && e.cd<=0) {e.cd=.75;hurt(p,e.d);}
    }
    function drawMini(ctx,e,time=0) {
        if(!e?.andromedaMini || !minis[e.t])return false;
        const plan=e.flare||e.warning, active=!!e.flare;
        if(plan) {
            ctx.save();ctx.lineCap='square';ctx.setLineDash(active?[]:[9,10]);
            ctx.lineWidth=active?20:3;
            ctx.strokeStyle=e.c;
            if(plan.kind==='rails') {
                for(const [a,b] of miniRails(plan,active?clamp(1-plan.life/.44,0,1)*.98:0)) {
                    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
                    if(active){ctx.save();ctx.strokeStyle='#ffedaa';ctx.lineWidth=5;ctx.stroke();ctx.restore();}
                }
                if(!active) {
                    const [a,b]=plan.rails;
                    ctx.strokeStyle='#ffe2a9';ctx.lineWidth=2;ctx.setLineDash([4,12]);
                    ctx.beginPath(); ctx.moveTo((a.a.x+b.a.x)/2,(a.a.y+b.a.y)/2);
                    ctx.lineTo((a.b.x+b.b.x)/2,(a.b.y+b.b.y)/2);ctx.stroke();
                }
            } else {
                for(let i=0;i<plan.petals.length;i++) {
                    const o=plan.petals[i],fired=active&&plan.fired.includes(i);
                    ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,TAU);ctx.lineWidth=fired?9:3;ctx.stroke();
                    ctx.fillStyle=e.c;ctx.globalAlpha=fired?.30:.12;ctx.fill();ctx.globalAlpha=1;
                    ctx.fillRect(Math.round(o.x)-2,Math.round(o.y)-2,4,4);
                }
            }
            ctx.restore();
        }
        const y=e.y+Math.round(Math.sin(time*3+e.ph)*3);
        pixelSprite(ctx,e.t,e.x,y,time,false,e.hit>0?'flash':e.warning||e.flare?'charge':'normal');
        return true;
    }
    const api=Object.freeze({catalog,biomeIndex,choose,stats,splinters,steer,draw,gun,ricochet,PRISM_NAME,createPrism,tickPrism,drawPrism,minis,createMini,tickMini,drawMini});
    if (typeof module !== 'undefined' && module.exports) module.exports=api;
    if (typeof window !== 'undefined') window.NeonAndromedaCombat=api;
})();
