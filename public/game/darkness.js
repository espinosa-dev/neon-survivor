(() => {
    'use strict';
    const TAU = Math.PI * 2, RADIUS = 620, hyp = Math.hypot;
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const bodies = {
        ton618: { title: 'TON 618', boss: 'LA OSCURIDAD', color: '#ae7cff', edge: '#9062dd', shades: ['#1d1036','#100921','#04030b'],
            attacks: ['bind','lance','tide','lance'], phase: 'ECLOSIÓN DEL VACÍO', arms: 6, hp: 1 },
        betelgeuse: { title: 'BETELGEUSE', boss: 'CORAZÓN DE LA SUPERNOVA', color: '#ff7950', edge: '#ff9e56', shades: ['#43231d','#241015','#10090b'],
            attacks: ['flare','eruption','flare','tide'], phase: 'COLAPSO DE LA CORONA', arms: 8, hp: 1.18 },
        sagittarius: { title: 'SAGITARIO A*', boss: 'SERPIENTE DEL CENTRO GALÁCTICO', color: '#5be3fb', edge: '#58c0f1', shades: ['#0f2945','#0b152d','#050914'],
            attacks: ['venom','singularity','venom','lance'], phase: 'VENENO DEL VACÍO', arms: 4, hp: 1.28 }
    };
    const stellar = type => bodies[type] || bodies.ton618;
    const label = { bind: 'GRILLETES DE SOMBRA · SAL DE LA MARCA', lance: 'FILO ABISAL · ESQUIVA LAS RAYAS',
        tide: 'ONDA ESTELAR · BUSCA LA ABERTURA', eruption: 'ERUPCIONES · SAL DE LAS MARCAS',
        flare: 'LLAMARADA · BUSCA HUECO ENTRE LAS RÁFAGAS', venom: 'VENENO DEL VACÍO · APÁRTATE DEL ABANICO',
        singularity: 'NÚCLEOS GRAVITATORIOS · HUYE DE LOS VÓRTICES' };
    const number = (v, fallback) => Number.isFinite(v) ? v : fallback;
    function create({ level = 1, crew = 1, type = 'ton618' } = {}) {
        const spec = stellar(type);
        const hp = Math.round((850 + 155 * clamp(number(level, 1), 1, 50)) * (1 + .48 * (clamp(number(crew, 1), 1, 4) - 1)) * spec.hp);
        return { x: 0, y: -135, r: type === 'betelgeuse' ? 54 : 45, hp, max: hp, darkness: true,
            body: type, bodyTitle: spec.title, nm: spec.boss, k: 3, c: spec.color, ph: 0,
            t: 0, vx: 0, vy: 0, oh: 0, flash: 0, serial: 0, cooldown: 1.35, hazard: null };
    }
    const living = ps => ps.filter(p => p.hp > 0 && !p.offline);
    function lanceOverlaps(h, ray, p) {
        const dx = p.x - h.x, dy = p.y - h.y;
        const along = dx * Math.cos(ray.a) + dy * Math.sin(ray.a);
        const across = -dx * Math.sin(ray.a) + dy * Math.cos(ray.a);
        const r = p.r ?? 13;
        return along >= -r && along <= ray.length + r && Math.abs(across) <= ray.width / 2 + r;
    }
    function aim(b, kind, ps, pilot) {
        const a = Math.atan2(pilot.y - b.y, pilot.x - b.x), high = b.ph > 0;
        const common = { kind, x: b.x, y: b.y, elapsed: 0, hit: [] };
        if (kind === 'bind') {
            const r = high ? 83 : 68;
            return { ...common, duration: high ? .70 : .90, strikes: ps.map(p => ({x: p.x, y: p.y, r})),
                damage: high ? 29 : 21, paralysis: high ? 1.15 : .85 };
        }
        if (kind === 'lance') {
            return { ...common, duration: high ? .69 : .86, rays: (high ? [-.41, -.16, .16, .41] : [-.27, 0, .27]).map(offset => ({ a: a + offset, length: 1360, width: high ? 46 : 36 })),
                damage: high ? 43 : 32 };
        }
        if (kind === 'flare' || kind === 'venom') {
            const hot = kind === 'flare', count = hot ? (high ? 12 : 9) : (high ? 7 : 5);
            return { ...common, duration: high ? .64 : .82, angle:a, shots: Array.from({length:count},(_,i) =>
                hot ? a + .20 + i * (TAU - .40)/count : a + (i-(count-1)/2) * (high ? .20 : .23)),
                waves: hot ? (high ? 3 : 2) : 1, damage:hot ? 19 : 9, speed: hot ? 229 : 253 };
        }
        if (kind === 'eruption' || kind === 'singularity') {
            const eruption = kind === 'eruption', r = eruption ? (high ? 67 : 57) : (high ? 94 : 82);
            const strikes = ps.flatMap(p => {
                const q = Math.atan2(p.y-b.y,p.x-b.x);
                const center={x:p.x,y:p.y,r};
                if (!eruption && !high) return [center];
                return [center,{ x:p.x-Math.sin(q)*105, y:p.y+Math.cos(q)*105, r:r*.85 }];
            });
            return { ...common, duration: high ? .70 : .89, strikes, damage: eruption ? 31 : 22 };
        }
        return { ...common, duration: high ? .80 : 1.00, r: b.r, opening: a + (b.serial % 2 ? .54 : -.54),
            halfGap: high ? .59 : .75, pressure: high ? 370 : 308, damage: high ? 39 : 28 };
    }
    function hits(h,p) { return h.hit.includes(p.id); }
    function hit(h, p, hooks) {
        if (hits(h,p)) return;
        h.hit.push(p.id);
        const hp = p.hp, invulnerable = p.inv > 0 || p.dash > 0;
        const result = hooks.damage?.(p,h.damage);
        // Existing armor/shield and dash rules stay authoritative. A full shield prevents the bind.
        if (h.paralysis && !invulnerable && p.hp > 0 && (result === true || p.hp < hp)) hooks.paralyze?.(p,h.paralysis);
    }
    function advanceHazard(b, dt, ps, hooks) {
        const h = b.hazard; h.elapsed += dt;
        if (h.elapsed < h.duration) return;
        const age = h.elapsed - h.duration;
        if (h.kind === 'tide') {
            const prev = h.r;
            h.r = b.r + age * h.pressure;
            for (const p of ps) {
                const dx = p.x - h.x, dy = p.y - h.y, d = hyp(dx, dy), r = p.r ?? 13;
                if (d + r >= prev && d - r <= h.r && gap(Math.atan2(dy,dx),h.opening) > h.halfGap) hit(h,p,hooks);
            }
            if (h.r > RADIUS + hyp(h.x,h.y) + 32) b.hazard = null;
            return;
        }
        if (h.kind === 'flare' || h.kind === 'venom') {
            const volley = Math.min(h.waves, 1 + Math.floor(age / .27));
            h.sent ||= 0;
            while (h.sent < volley) {
                for (const q of h.shots) {
                    const a = q + h.sent * .19, speed = h.speed + h.sent * 26, hot = h.kind === 'flare';
                    hooks.projectile?.({ x:h.x+Math.cos(a)*b.r, y:h.y+Math.sin(a)*b.r, vx:Math.cos(a)*speed, vy:Math.sin(a)*speed,
                        r:hot ? 8 : 7, life:4.2, damage:h.damage, c:hot ? '#ffa357' : '#89ff76',
                        art:hot ? 'rift-core' : 'stellar-venom', status:hot ? null : {seconds:3, damagePerSecond:4, color:'#72ff73', label:'CORROSIÓN'} });
                }
                h.sent++;
            }
            if (age >= .31 + .27*(h.waves-1)) b.hazard = null;
            return;
        }
        if (h.kind === 'singularity') {
            for (const p of ps) {
                for (const m of h.strikes) {
                    const dx=m.x-p.x, dy=m.y-p.y, d=hyp(dx,dy);
                    if (d>=m.r+32) continue;
                    if (d > 1) { const force=Math.min(d,dt*(1-d/(m.r+32))*220); p.x += force*dx/d; p.y += force*dy/d; }
                    if (d<=m.r*.32+(p.r ?? 13)) hit(h,p,hooks);
                }
                hooks.resolve?.(p);
            }
            if (age>=1.15) b.hazard=null;
            return;
        }
        // The visual discharge stays briefly, but a mark only damages on its initial trigger.
        if (!h.fired) {
            h.fired = true;
            for (const p of ps) {
                const contact = h.kind === 'bind' || h.kind === 'eruption' ? h.strikes.some(m => hyp(p.x-m.x,p.y-m.y) <= m.r + (p.r ?? 13))
                    : h.rays.some(ray => lanceOverlaps(h,ray,p));
                if (contact) hit(h,p,hooks);
            }
        }
        if (age >= .32) b.hazard = null;
    }
    function tick(b, dt, players, hooks = {}) {
        if (!b || b.hp <= 0 || !Number.isFinite(dt) || dt <= 0) return;
        const ps = living(players);
        if (!ps.length) return;
        b.t += dt; b.oh = (b.oh || 0) - dt; b.flash = Math.max(0, b.flash - dt);
        if (b.ph === 0 && b.hp / b.max <= .44) {
            b.ph = 1;
            hooks.banner?.(b.nm+' · '+stellar(b.body).phase);
        }
        if (b.hazard) { advanceHazard(b,dt,ps,hooks); return; }
        b.cooldown -= dt;
        const pilot = ps.reduce((a,p) => hyp(p.x-b.x,p.y-b.y) < hyp(a.x-b.x,a.y-b.y) ? p : a);
        if (b.cooldown <= 0) {
            const kinds=stellar(b.body).attacks, k = kinds[b.serial++ % kinds.length];
            b.hazard = aim(b,k,ps,pilot);
            b.cooldown = b.ph ? .67 : 1.02;
            hooks.banner?.(label[k]);
            return;
        }
        const dx = pilot.x - b.x, dy = pilot.y - b.y, d = Math.max(1,hyp(dx,dy));
        const forward = d > 177 ? (b.ph ? 117 : 94) : d < 113 ? -42 : 0;
        const orbit = Math.sin(b.t * .88) * (b.ph ? 57 : 42), blend = 1 - Math.exp(-7 * dt);
        b.vx += ((dx*forward-dy*orbit)/d - b.vx)*blend;
        b.vy += ((dy*forward+dx*orbit)/d - b.vy)*blend;
        b.x += b.vx * dt; b.y += b.vy * dt;
        hooks.resolve?.(b);
        for (const p of ps) if (hyp(p.x-b.x,p.y-b.y) <= b.r+(p.r ?? 13)) hooks.damage?.(p,b.ph ? 29 : 21);
    }
    function ring(c,x,y,r) { c.beginPath(); c.arc(x,y,r,0,TAU); }
    function poly(c,points) {
        c.beginPath(); c.moveTo(points[0][0],points[0][1]);
        for (let i=1;i<points.length;i++) c.lineTo(points[i][0],points[i][1]);
        c.closePath();
    }
    function drawArena(c,cam,w,h,time,low = false,type = 'ton618') {
        const spec=stellar(type);
        c.save(); c.fillStyle='#070513'; c.fillRect(0,0,w,h);
        const x=-cam.x,y=-cam.y;
        const nebula=c.createRadialGradient(x,y,18,x,y,RADIUS*1.25);
        nebula.addColorStop(0,spec.shades[0]); nebula.addColorStop(.72,spec.shades[1]); nebula.addColorStop(1,spec.shades[2]);
        c.fillStyle=nebula; c.fillRect(0,0,w,h);
        // Stars drift in two parallax layers, wrapping without allocating new particles.
        for (let i=0,n=low?42:112;i<n;i++) {
            const step=i%3, k=.03+step*.055;
            const px=((i*397.67-cam.x*k+time*(1+step)*.76)%w+w)%w, py=((i*751.49-cam.y*k+Math.sin(time*.17+i)*5)%h+h)%h;
            c.fillStyle=[spec.edge,spec.color,spec.shades[0]][step];
            c.globalAlpha=.35+Math.sin(i+time*.95)*.18;
            c.fillRect(Math.floor(px),Math.floor(py),step===1?2:1,step===1?2:1);
        }
        c.globalAlpha=1;
        ring(c,x,y,RADIUS); c.strokeStyle=spec.edge; c.lineWidth=3; c.stroke();
        ring(c,x,y,RADIUS+10); c.strokeStyle=spec.shades[0]; c.lineWidth=8; c.stroke();
        for (let i=0,n=low?20:52;i<n;i++) {
            const a=i*TAU/n+time*.018, length=.032+(i%3)*.008;
            c.beginPath(); c.arc(x,y,RADIUS-13-3*Math.sin(time*.8+i),a,a+length); c.strokeStyle=i%4?spec.edge:spec.color; c.lineWidth=i%4?2:3; c.stroke();
        }
        c.restore();
    }
    function drawHazard(c,b,time) {
        const h=b?.hazard; if (!h) return;
        const warning=h.elapsed<h.duration, progress=Math.min(1,h.elapsed/h.duration), pulse=.55+.23*Math.sin(time*16);
        c.save();
        if (h.kind==='bind') for (const m of h.strikes) {
            ring(c,m.x,m.y,m.r); c.fillStyle=warning?'#4c1b7375':'#b73beaa0';c.fill();
            c.strokeStyle=warning?'#f0a2ff':'#fff0ff';c.lineWidth=warning?2:5;c.stroke();
            ring(c,m.x,m.y,m.r*Math.max(.12,1-progress));c.strokeStyle='#c954fa';c.lineWidth=3;c.stroke();
            for(let i=0;i<4;i++){const a=i*TAU/4+time*(warning?.5:1.9);c.save();c.translate(m.x+Math.cos(a)*m.r*.83,m.y+Math.sin(a)*m.r*.83);c.rotate(a);c.fillStyle='#efb1ff';c.fillRect(-6,-3,12,6);c.restore()}
        }
        if (h.kind==='eruption' || h.kind==='singularity') for (const m of h.strikes) {
            const hot=h.kind==='eruption', col=hot?'#ff9b69':'#8de7ff';
            ring(c,m.x,m.y,m.r); c.fillStyle=hot?'#ce47274f':'#156b9889'; c.fill();
            c.strokeStyle=col; c.lineWidth=warning?3:6; c.stroke();
            ring(c,m.x,m.y,m.r*(warning?Math.max(.15,1-progress):.33));
            c.strokeStyle=col; c.lineWidth=warning?2:4; c.stroke();
            for(let i=0;i<8;i++){
                const a=i*TAU/8+time*(hot?2.4:-3.2), d=m.r*(warning?.86:.72+.18*Math.sin(i+time*8));
                c.fillStyle=col; c.fillRect(m.x+Math.cos(a)*d-3,m.y+Math.sin(a)*d-3,6,6);
            }
        }
        if ((h.kind==='flare' || h.kind==='venom') && warning) {
            const hot=h.kind==='flare', len=hot?154:190;
            for(const a of h.shots){
                c.save(); c.translate(h.x,h.y); c.rotate(a);
                c.setLineDash([6,7]); c.lineWidth=2; c.strokeStyle=hot?'#ffc478':'#b8ff91';
                c.globalAlpha=pulse; c.beginPath(); c.moveTo(b.r,0); c.lineTo(b.r+len,0); c.stroke();
                c.setLineDash([]); c.fillStyle=hot?'#ffc478':'#b8ff91'; c.fillRect(b.r+progress*len,-3,6,6);
                c.restore();
            }
        }
        if (h.kind==='lance') for(const ray of h.rays){
            c.save();c.translate(h.x,h.y);c.rotate(ray.a);
            c.fillStyle=warning?'#a253d538':'#c051fa90';c.fillRect(0,-ray.width/2,ray.length,ray.width);
            c.strokeStyle=warning?'#eda7ff':'#ffe6ff';c.globalAlpha=warning?pulse:1;
            if(warning){c.lineWidth=2;c.setLineDash([12,9]);c.strokeRect(0,-ray.width/2,ray.length,ray.width);c.setLineDash([])}
            c.fillStyle=warning?'#ce7df2':'#fff1ff';c.fillRect(0,-(warning?1:4),ray.length*(warning?progress:1),warning?2:8);c.restore();
        }
        if (h.kind==='tide') {
            const r=warning?b.r+30+progress*26:h.r;
            c.strokeStyle=warning?'#d488ff':'#ecb3ff';c.lineWidth=warning?3:12;
            c.globalAlpha=warning?pulse:.9;c.beginPath();c.arc(h.x,h.y,r,h.opening+h.halfGap,h.opening+TAU-h.halfGap);c.stroke();
            c.strokeStyle='#b8ffdb';c.globalAlpha=warning?.8:.45;c.lineWidth=2;
            for (const a of [h.opening-h.halfGap,h.opening+h.halfGap]) {
                c.setLineDash([8,10]);c.beginPath();c.moveTo(h.x+Math.cos(a)*r,h.y+Math.sin(a)*r);c.lineTo(h.x+Math.cos(a)*(r+150),h.y+Math.sin(a)*(r+150));c.stroke();
            }
        }
        c.restore();
    }
    function drawBoss(c,b,time) {
        const charged = b.hazard?.elapsed < b.hazard?.duration, hot = b.ph > 0, lit = b.flash > 0;
        const spec=stellar(b.body), fire=b.body==='betelgeuse', coil=b.body==='sagittarius';
        const ink=spec.shades[1], edge=hot?spec.color:spec.edge, glint=lit?'#fff5ff':spec.color;
        c.save(); c.translate(Math.round(b.x),Math.round(b.y+Math.sin(time*4)*4));c.rotate(Math.sin(time*1.4)*.075);
        // Only the painted body grows; the positions and dimensions of hazards stay in world units.
        const visualScale=fire?1.31:1.15;c.scale(visualScale,visualScale);
        if(coil) {
            // Moving crystalline segments make the silhouette unmistakable.
            for(let i=7;i>=0;i--){
                const direction=1.5+Math.sin(time*2.7-i*.49)*.6, length=13+i*11;
                const x=Math.cos(direction)*length, y=Math.sin(direction)*length, r=13-i*.9;
                poly(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]]); c.fillStyle=ink;c.fill();c.strokeStyle=edge;c.lineWidth=2;c.stroke();
                c.fillStyle=i%2?spec.shades[0]:glint;c.fillRect(Math.round(x)-2,Math.round(y)-2,4,4);
                c.fillStyle=spec.edge;c.fillRect(Math.round(x)-3,Math.round(y+r*.38),6,1);
            }
        }
        const root=charged?38+Math.sin(time*18)*2:35;
        for(let i=0;i<spec.arms;i++) {
            const alpha=i*TAU/spec.arms + time*(hot?.53:.29);c.save();c.rotate(alpha);
            const offset=root+Math.sin(i*2+time*3)*6;
            poly(c,[[offset,-8],[offset+22,-13],[offset+34,-5],[offset+22,6],[offset+4,11]]);
            c.fillStyle=ink;c.fill();c.strokeStyle=edge;c.lineWidth=2;c.stroke();
            poly(c,[[offset+5,-6],[offset+20,-10],[offset+32,-5],[offset+21,-2],[offset+8,4]]);c.fillStyle=spec.shades[0];c.fill();
            poly(c,[[offset+13,-5],[offset+23,-8],[offset+29,-5],[offset+20,0]]);c.fillStyle=glint;c.fill();
            c.fillStyle='#ffefd7';c.fillRect(Math.round(offset+23),-6,3,2);
            c.restore();
        }
        poly(c,[[0,-42],[11,-34],[11,-27],[23,-21],[29,-10],[34,0],[22,20],[13,26],[8,37],[0,42],[-8,37],[-13,26],[-22,20],[-34,0],[-29,-10],[-23,-21],[-11,-27],[-11,-34]]);
        c.fillStyle=lit?spec.edge:ink;c.fill();c.strokeStyle=edge;c.lineWidth=3;c.stroke();
        // Faceted shoulders, then a different mask for each stellar body.
        for(const s of [-1,1]){
            poly(c,[[s*12,-28],[s*24,-17],[s*30,-4],[s*23,6],[s*17,-6],[s*9,-15]]);
            c.fillStyle=spec.shades[0];c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
            c.fillStyle=glint;c.fillRect(s===1?20:-23,-13,4,2);c.fillRect(s===1?21:-24,8,4,2);
        }
        const mask=fire?[[0,-28],[15,-21],[24,-6],[22,12],[0,27],[-22,12],[-24,-6],[-15,-21]]
            :coil?[[0,-30],[12,-21],[8,-13],[17,0],[10,17],[0,29],[-10,17],[-17,0],[-8,-13],[-12,-21]]
            :[[0,-25],[9,-14],[17,0],[9,14],[0,25],[-9,14],[-17,0],[-9,-14]];
        poly(c,mask);
        c.fillStyle=hot?spec.color:spec.shades[0];c.fill();c.strokeStyle=edge;c.lineWidth=1.5;c.stroke();
        poly(c,[[-14,0],[0,-6],[14,0],[0,7]]);c.fillStyle=glint;c.fill();
        c.fillStyle=spec.shades[2];c.fillRect(-2,-5,4,10);
        c.fillStyle='#fff5dc';c.fillRect(-1,-3,2,4);
        c.fillStyle=edge;c.fillRect(-4,fire?15:19,8,2);
        if(fire){c.fillRect(-5,-17,10,2);c.fillRect(-12,10,4,2);c.fillRect(8,10,4,2);}
        else if(coil){c.fillRect(-12,-7,4,3);c.fillRect(8,-7,4,3);c.fillRect(-2,11,4,5);}
        else {c.fillRect(-3,-16,6,3);c.fillRect(-3,13,6,3);}
        c.restore();
    }
    const api=Object.freeze({ RADIUS, create, tick, drawArena, drawHazard, drawBoss });
    if (typeof module !== 'undefined' && module.exports) module.exports=api;
    else window.NeonDarkness=api;
})();
