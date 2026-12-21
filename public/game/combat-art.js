(() => {
    'use strict';
    const TAU = 2 * Math.PI, clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
    const ink = '#110e24', bright = '#fbf7ff';

    // 1 = silhouette, 2 = plasma shell, 3 = hot/cold core.
    // Shapes are rotated in their integer grid, preserving hard pixel edges.
    const motifs = Object.freeze({
        pellet: ['00100','01210','12321','01210','00100'],
        bolt: ['0010000','0121100','1233221','0121100','0010000'],
        lance: ['000111000','112222211','122333221','112222211','000111000'],
        needle: ['010000000','122111100','123333221','122111100','010000000'],
        elite: ['0010100','0121210','1230321','0121210','0010100'],
        guardian: ['0110000','1221100','0233211','1221100','0110000'],
        core: ['0011100','0120210','1203021','0120210','0011100'],
        ember: ['01100','12210','02321','01210','00100'],
        spores: ['010010','121121','012210','123321','012210','001100'],
        echo: ['011110','120021','120031','120021','011110'],
        prism: ['0010000','0121000','1232100','0123210','0012321','0001210','0000100'],
        shard: ['0001000','0012100','0123210','1232321','0123210','0012100','0001000'],
        eternity: ['0001000','0012100','0121210','1230321','0121210','0012100','0001000'],
        afterimage: ['001100','012210','123021','120321','012210','001100']
    });
    const details = Object.freeze({
        pellet: ['#ff829a','#ffe3e8'], bolt: ['#ffb762','#fff1c8'], lance: ['#7eccff','#d8f8ff'],
        needle: ['#ffd16a','#fff3bd'], elite: ['#ff78c7','#ffe8fa'], guardian: ['#ff637f','#ffe0c5'],
        core: ['#68f3ed','#e4ffff'], ember: ['#ffae66','#fff3bc'], spores: ['#72ffad','#e6ffd6'],
        echo: ['#a7acff','#f2f0ff'], prism: ['#ff9ef4','#ffe8ff'], shard: ['#f696df','#ffeaef'],
        eternity: ['#ff76bf','#fff0e8'], afterimage: ['#ae92ff','#f0f3ff']
    });
    const typeArt = Object.freeze({
        shooter: 'bolt', burst: 'lance', minibossBurst: 'elite', sniper: 'needle', minibossSnipe: 'prism',
        venom: 'spores', seeker: 'prism', miner: 'core', arc: 'shard', harrier: 'afterimage', pulse: 'echo', sweeper:'ember', twister:'prism',
        'rift-guardian': 'guardian', 'rift-core': 'core', eternity: 'eternity', 'eternity-echo': 'afterimage'
    });
    const shipArt = Object.freeze({ sparks: 'ember', vent: 'guardian', spores: 'spores', echo: 'echo', mirror: 'prism', shard: 'shard' });
    const rect = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h) };
    function projectileStyle(b) {
        return (Object.hasOwn(shipArt, b.plan) && shipArt[b.plan]) ||
            (Object.hasOwn(typeArt, b.art) && typeArt[b.art]) ||
            (Object.hasOwn(motifs, b.art) && b.art) || 'pellet';
    }
    const hitGrids = new Map(), radial = new Set(['pellet','core','spores','shard','eternity','afterimage']);
    function grid(name, unit, turn) {
        const key = name + ':' + unit + ':' + turn;
        if (hitGrids.has(key)) return hitGrids.get(key);
        const rows = motifs[name], w = rows[0].length, h = rows.length;
        const angle = turn * Math.PI / 4, cos = Math.cos(angle), sin = Math.sin(angle), half = Math.floor(unit / 2);
        const groups = [[],[],[],[]];
        for (let y=0;y<h;y++) for(let x=0;x<w;x++){
            const swatch=Number(rows[y][x]); if(!swatch) continue;
            const dx=(x-(w-1)/2)*unit,dy=(y-(h-1)/2)*unit;
            groups[swatch].push([Math.round(dx*cos-dy*sin)-half,Math.round(dx*sin+dy*cos)-half]);
        }
        hitGrids.set(key,groups);
        return groups;
    }
    function drawProjectile(c, b, time = 0) {
        const name = projectileStyle(b), rows = motifs[name], [shell, hot] = details[name];
        const radius = Math.max(2, Number(b.r) || 4), w = rows[0].length, h = rows.length;
        const unit = Math.max(1, Math.round((2 * radius + 2) / Math.max(w, h)));
        const oriented=!radial.has(name);
        const heading=Math.atan2(b.vy||0,b.vx||0);
        const turn=oriented ? (Math.round(heading*4/Math.PI)+8)%8 : 0;
        // Just one highlight color cycle; collision radius, headings and sprite center never change.
        const flash=!oriented&&(Math.floor(time*10)%4===0);
        const pal=[null,ink,b.color||shell,flash?bright:hot];
        const groups=grid(name,unit,turn), px=Math.round(b.x),py=Math.round(b.y);
        for(let sw=1;sw<=3;sw++){
            c.fillStyle=pal[sw];
            for(const [x,y] of groups[sw]) c.fillRect(px+x,py+y,unit,unit);
        }
    }
    function line(c,x,y,xx,yy,color,width,dash=[]) {
        c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash); c.beginPath(); c.moveTo(x,y); c.lineTo(xx,yy); c.stroke();
    }
    function circle(c,x,y,r,color,width=1,dash=[]) {
        c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash); c.beginPath(); c.arc(x,y,Math.max(1,r),0,TAU); c.stroke();
    }
    function fillCircle(c,x,y,r,color,alpha) {
        c.globalAlpha = alpha; c.fillStyle = color; c.beginPath(); c.arc(x,y,Math.max(1,r),0,TAU); c.fill(); c.globalAlpha = 1;
    }
    function cross(c,x,y,size,color) {
        rect(c,x-size,y-1,size*2+1,3,ink); rect(c,x-1,y-size,3,size*2+1,ink);
        rect(c,x-size+2,y,size*2-3,1,color); rect(c,x,y-size+2,1,size*2-3,color);
    }
    function bracket(c,x,y,r,color) {
        for (const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
            const px = x+a*r, py=y+b*r;
            rect(c,px+(a<0?0:-7),py,8,2,color); rect(c,px,py+(b<0?0:-7),2,8,color);
        }
    }
    function ringNodes(c,x,y,r,color,count,phase,shape='block') {
        for (let i=0;i<count;i++) {
            const a = i * TAU / count + phase;
            const xx=x+Math.cos(a)*r, yy=y+Math.sin(a)*r;
            rect(c,xx-3,yy-3,7,7,ink);
            if (shape === 'diamond') { rect(c,xx-1,yy-2,3,5,color); rect(c,xx-2,yy-1,5,3,color); }
            else if (shape === 'plus') { rect(c,xx-2,yy,5,1,color); rect(c,xx,yy-2,1,5,color); }
            else rect(c,xx-1,yy-1,4,4,color);
        }
    }

    function drawAim(c,e,length,time=0) {
        const a = e.guideAngle;
        if (!(e.wind > 0) || !Number.isFinite(a)) return;
        const ranged = ['sniper','oracle','minibossSnipe'].includes(e.pattern || e.t);
        const x=e.x, y=e.y, xx=x+Math.cos(a)*length, yy=y+Math.sin(a)*length;
        const hue=e.c || (ranged ? '#ffe095' : '#ffae81');
        c.save(); c.globalAlpha=.52+.23*Math.abs(Math.sin(time*16));
        line(c,x,y,xx,yy,ink,5,ranged?[14,9]:[7,7]);
        line(c,x,y,xx,yy,hue,ranged?2:3,ranged?[14,9]:[7,7]);
        if(ranged) cross(c,xx,yy,7,hue);
        else {
            const dx=Math.cos(a), dy=Math.sin(a);
            for (let step=38;step<length;step+=42) {
                const px=x+dx*step, py=y+dy*step;
                rect(c,px-dy*5-1,py+dx*5-1,3,3,hue); rect(c,px+dy*5-1,py-dx*5-1,3,3,hue);
            }
        }
        c.restore();
    }

    function drawLeap(c, leap, options={}) {
        if (!leap) return;
        const {x,y,r} = leap, progress = clamp(1 - leap.left / (leap.duration || 1),0,1);
        const echo = !!options.echo, hue = echo ? '#9eb6ff' : '#ffc7e7';
        c.save();
        fillCircle(c,x,y,r,echo?'#574dd1':'#d83381',.10 + progress*.16);
        circle(c,x,y,r,ink,7);
        circle(c,x,y,r,hue,3,echo?[8,6]:[]);
        circle(c,x,y,Math.max(4,r*progress),echo?'#6c63c1':'#ca3b92',2,[5,6]);
        ringNodes(c,x,y,r,hue,echo?8:12,-Math.PI/2,echo?'diamond':'plus');
        if (echo) bracket(c,x,y,10,hue); else cross(c,x,y,12,'#fff0c8');
        c.restore();
    }

    function drawShipWarning(c, w, fired = false, time = 0) {
        if (!w?.plan) return;
        const q=w.plan, a=w.angle || 0, cos=Math.cos(a), sin=Math.sin(a), x=w.x, y=w.y;
        const hue=q.color || '#ffab92';
        c.save();
        if (q.shape === 'beam') {
            const reach=q.radius || 1450, xx=x+cos*reach, yy=y+sin*reach, width=fired?q.width:Math.max(6,q.width/2);
            c.globalAlpha=fired?.86:.65;
            line(c,x,y,xx,yy,ink,width+4,fired?[]:[13,8]);
            line(c,x,y,xx,yy,hue,width,fired?[]:[13,8]);
            if (fired) line(c,x,y,xx,yy,q.id==='acid'?'#d8ffac':'#f3f0ff',Math.max(2,width*.24));
            if (q.id==='acid') for (let d=22 + ((Math.floor(time*15)%5)*4);d<reach;d+=38) {
                const off=fired ? width*.48 : 5, jx=x+cos*d, jy=y+sin*d;
                rect(c,jx-sin*off-1,jy+cos*off-1,3,3,'#c7ff88');
                rect(c,jx+sin*off-1,jy-cos*off-1,3,3,'#72ff73');
            }
        } else if (q.shape === 'circle') {
            const xx=w.tx, yy=w.ty, r=q.radius;
            fillCircle(c,xx,yy,r,hue,fired?.25:.14);
            circle(c,xx,yy,r,ink,6);
            circle(c,xx,yy,r,hue,3,q.id==='hammer'?[13,5]:[7,5]);
            ringNodes(c,xx,yy,r,hue,q.id==='bloom'?12:8,0,q.id==='null'?'diamond':'block');
            if (q.id==='null') bracket(c,xx,yy,13,hue); else cross(c,xx,yy,10,hue);
        } else if ((q.shape === 'ring' || q.shape === 'fan') && q.count > 0) {
            for(let i=0;i<q.count;i++) {
                const aa=a+(q.shape==='ring'?i*TAU/q.count:q.count===1?0:q.spread*(i/(q.count-1)-.5));
                const dx=Math.cos(aa), dy=Math.sin(aa);
                c.globalAlpha=.65;
                line(c,x,y,x+dx*160,y+dy*160,hue,2,q.shape==='ring'?[6,8]:[15,7]);
                rect(c,x+dx*130-2,y+dy*130-2,5,5,ink);
                rect(c,x+dx*130-1,y+dy*130-1,3,3,hue);
            }
            if (q.shape === 'ring') circle(c,x,y,112,hue,2,[7,7]);
        }
        c.restore();
    }

    // The warning/spatial position is server-owned; this arc is purely visual.
    function leapFlight(leap) {
        if (!leap || !Number.isFinite(leap.fromX) || !Number.isFinite(leap.fromY)) return null;
        const p = clamp(1 - leap.left / (leap.duration || 1), 0, 1);
        const t = clamp((p - .47) / .53, 0, 1), ease = t * t * (3 - 2 * t);
        const dx = leap.x - leap.fromX, dy = leap.y - leap.fromY;
        const loft = Math.sin(Math.PI * t);
        return {
            x: leap.fromX + dx * ease, y: leap.fromY + dy * ease - loft * 58,
            angle: Math.atan2(dy, dx), scale: 1 + loft * .18,
            bob: t ? 0 : Math.round(Math.sin(p / .47 * Math.PI) * 5), launched: t > 0
        };
    }

    // Different trajectories, one impact moment matching the original hit check.
    function meteorFlight(m, progress, index = 0) {
        const start = .25 + (index % 5) * .065;
        if (progress <= start) return null;
        const t = clamp((progress - start) / (1 - start), 0, 1);
        const remaining = 1 - t * t;
        const dx = (index % 2 ? 1 : -1) * (92 + index % 4 * 39), dy = -(235 + index % 4 * 31);
        return { x: m.x + dx * remaining, y: m.y + dy * remaining, tx: dx, ty: dy, size: 5 + t * 10, t };
    }
    const asteroidMask = [
        '000111000','001222100','012332210','123443221','123423221',
        '122332210','012222210','001221100','000110000'
    ];
    function drawMeteor(c, m, progress, index, low) {
        const f = meteorFlight(m, progress, index); if (!f) return;
        const distance = Math.hypot(f.tx,f.ty), dx = f.tx / distance, dy = f.ty / distance;
        const trail = 27 + f.t * 37, backX = f.x + dx * trail, backY = f.y + dy * trail;
        c.globalAlpha = .68;
        line(c, backX, backY, f.x, f.y, '#7f2438', Math.max(3, f.size * .9));
        c.globalAlpha = .9;
        line(c, f.x + dx * trail * .72, f.y + dy * trail * .72, f.x, f.y, '#ff762f', Math.max(2, f.size * .49));
        line(c, f.x + dx * trail * .4, f.y + dy * trail * .4, f.x, f.y, '#ffe2a1', Math.max(1, f.size * .22));
        c.globalAlpha = 1;
        if (low) {
            rect(c, f.x - f.size / 2, f.y - f.size / 2, Math.ceil(f.size), Math.ceil(f.size), '#4a2336');
            rect(c, f.x - 2, f.y - 2, 4, 4, '#ffd79c');
            return;
        }
        const unit = Math.max(1, Math.round(f.size / 7)), palette = [null,'#3d2133','#703649','#c96c4e','#ffbd6d'];
        for (let y = 0; y < asteroidMask.length; y++) for (let x = 0; x < asteroidMask[y].length; x++) {
            const color = palette[+asteroidMask[y][x]];
            if (color) rect(c, f.x + (x - 4.5) * unit, f.y + (y - 4.5) * unit, unit, unit, color);
        }
        for (let i = 1; i <= 4; i++) {
            const d = f.size + trail * (.23 + i * .12), w = (i % 2 ? 1 : -1) * (5 + i * 1.7);
            rect(c, f.x + dx * d + dy * w, f.y + dy * d - dx * w, 2, 2, i % 2 ? '#f5995d' : '#ffe9b8');
        }
    }

    // Parent retains the arena clip and pillar cover; this function only replaces the attack artwork.
    function drawFinal(c,a,time=0,options={}) {
        if (!a) return;
        c.save();
        if(a.kind==='ray') {
            const active=!a.left, dx=Math.cos(a.a), dy=Math.sin(a.a), xx=a.x+dx*a.length, yy=a.y+dy*a.length;
            line(c,a.x,a.y,xx,yy,'#3b0c41',active?30:11,active?[]:[16,9]);
            line(c,a.x,a.y,xx,yy,active?'#e82b89':'#e651a4',active?26:6,active?[]:[16,9]);
            if(active) line(c,a.x,a.y,xx,yy,'#fff2fc',7);
            for(let n=26+Math.floor(time*12)%8;n<a.length;n+=55) {
                const off=active?12:5, x=a.x+dx*n, y=a.y+dy*n;
                rect(c,x-dy*off-2,y+dx*off-2,5,5,'#ffaddc'); rect(c,x+dy*off-2,y-dx*off-2,5,5,'#f786db');
            }
        } else if(a.kind==='wave') {
            const wind=!!a.left, r=wind?22+52*clamp(1-a.left/(a.duration||1),0,1):a.r;
            circle(c,a.x,a.y,r,ink,wind?7:19);
            circle(c,a.x,a.y,r,wind?'#9944c7':'#a9178a',wind?4:15,wind?[9,5]:[]);
            if (!wind) circle(c,a.x,a.y,r,'#ffdbf5',3);
            ringNodes(c,a.x,a.y,r,wind?'#cf9aff':'#ffb1e2',clamp(Math.round(r/12),8,42),time*.16,'diamond');
        } else if (Array.isArray(a.marks)) {
            const progress = clamp(1 - (a.left ?? (a.duration || 1)) / (a.duration || 1),0,1);
            for (const m of a.marks) {
                fillCircle(c,m.x,m.y,m.r,'#eb703d',.18 + progress * .15);
                circle(c,m.x,m.y,m.r,'#4e2838',6);
                circle(c,m.x,m.y,m.r,'#ff9a65',3,[9,5]);
                cross(c,m.x,m.y,9,'#ffd9a8');
                if (!options.low) ringNodes(c,m.x,m.y,m.r,'#ffb477',8,Math.PI/4,'plus');
            }
            a.marks.forEach((m, i) => drawMeteor(c, m, progress, i, !!options.low));
        }
        c.restore();
    }

    const api=Object.freeze({projectileStyle,drawProjectile,drawAim,drawLeap,drawShipWarning,drawFinal,leapFlight,meteorFlight});
    if (typeof module !== 'undefined' && module.exports) module.exports=api;
    else window.NeonCombatArt=api;
})();
