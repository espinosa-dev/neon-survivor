/* Incursion on the main map. Ordinary waves keep spawning while all three commanders hunt the crew. */
(() => {
    'use strict';
    const AT = 600, WARNING = 5, TAU = Math.PI * 2;
    const specs = Object.freeze({
        'rift-warden': Object.freeze({ name:'ARCONTE PRISMA', color:'#df8cff', shadow:'#482558', r:32, hp:325, speed:98, points:1750, shape:6 }),
        'rift-fang': Object.freeze({ name:'MANDÍBULA ABISAL', color:'#ffb36e', shadow:'#642d38', r:35, hp:365, speed:104, points:2050, shape:4 }),
        'rift-weaver': Object.freeze({ name:'TEJEDORA NULA', color:'#78f7c8', shadow:'#214c59', r:30, hp:280, speed:116, points:1700, shape:7 })
    });
    const types = Object.keys(specs);
    const empty = () => ({ phase:'idle' });
    function restore(s) {
        if (s?.phase === 'cleared' || s?.phase === 'closed') return { phase:s.phase };
        if ((s?.phase === 'warning' || s?.phase === 'active') &&
            [s.at,s.x,s.y].every(Number.isFinite)) return { phase:s.phase, at:s.at, x:s.x, y:s.y };
        return empty();
    }
    const spec = t => Object.hasOwn(specs,t) ? specs[t] : null;
    const count = enemies => enemies.reduce((n,e) => n + (e.hp > 0 && spec(e.t) ? 1 : 0),0);
    function waveBosses(state, seed, crew, level, resolve) {
        const heading = ((seed >>> 0) % 512) / 512 * TAU;
        const scale = 1 + Math.max(0, crew - 1) * .44 + Math.max(0, Math.min(42,level) - 8) * .028;
        return types.map((t,i) => {
            const s = specs[t], a = heading + i * TAU / 3, spread = 245 + 25 * i;
            const hp = Math.round(s.hp * scale);
            const e = { x:state.x + Math.cos(a) * spread, y:state.y + Math.sin(a) * spread,
                t, r:s.r, hp, max:hp, c:s.color, xp:24+i*4, pt:s.points, sp:s.speed, d:14+i*2,
                hit:0, oh:0, ph:0, cd:0, atk:1.9+i*.42, guideAngle:a, wind:0, burst:0, serial:0 };
            resolve(e);
            return e;
        });
    }
    function step(state, {time, pilot, blocked, ending, seed, crew, level, enemies, resolve = () => {}}) {
        if (ending) return { state: ['idle','warning','active'].includes(state.phase) ? {phase:'closed'} : state };
        if (blocked || !pilot) return { state };
        if (state.phase === 'idle' && time >= AT) {
            return { state:{phase:'warning',at:time + WARNING,x:pilot.x,y:pilot.y}, cue:'warning' };
        }
        if (state.phase === 'warning' && time >= state.at) {
            // Moving crew cannot run so far during the warning that the encounter is lost offscreen.
            const d = Math.hypot(pilot.x-state.x,pilot.y-state.y), a = Math.min(1,350/Math.max(1,d));
            const anchor = {phase:'active',at:time,x:pilot.x+(state.x-pilot.x)*a,y:pilot.y+(state.y-pilot.y)*a};
            return { state:anchor, cue:'spawn', bosses:waveBosses(anchor,seed,crew,level,resolve) };
        }
        if (state.phase === 'active' && count(enemies) === 0) {
            return { state:{phase:'cleared'}, cue:'reward' };
        }
        return {state};
    }
    function tickBoss(e, p, dt, hooks) {
        const s = spec(e.t); if (!s || !p || e.hp <= 0) return;
        const dx = p.x-e.x,dy = p.y-e.y,d = Math.hypot(dx,dy)||1,a = Math.atan2(dy,dx);
        e.hit = Math.max(0,e.hit-dt);e.oh=(e.oh||0)-dt;e.ph+=dt;e.atk-=dt;e.cd-=dt;
        e.slow = Math.max(0,(e.slow||0)-dt);
        const fire = (q,speed,r=5) => hooks.shot({
            x:e.x+Math.cos(q)*e.r,y:e.y+Math.sin(q)*e.r,vx:Math.cos(q)*speed,vy:Math.sin(q)*speed,
            r,life:4,damage:e.d,color:s.color
        });
        let heading=a,speed=s.speed;
        if(e.t==='rift-fang'){
            if(e.burst>0){e.burst=Math.max(0,e.burst-dt);heading=e.guideAngle;speed=398}
            else if(e.wind>0){
                e.wind=Math.max(0,e.wind-dt);speed=0;
                if(e.wind===0){e.burst=.49;e.atk=4.2;for(let i=-1;i<=1;i++)fire(e.guideAngle+i*.21,236,6)}
            }else if(e.atk<0&&d<545){e.wind=1.05;e.guideAngle=a;speed=0}
        }else{
            const pace = d>330 ? 1.2 : d<130 ? -.25 : .45;
            heading=a + Math.sign(Math.sin(e.ph*.53)) * (d>420 ? .16 : .64);
            speed*=pace;
            if(e.atk<=0 && d<620){
                e.serial=(e.serial||0)+1;
                if(e.t==='rift-warden'){
                    e.atk=3.1;
                    if(e.serial%2){for(let i=0;i<10;i++)fire(a+.22+i*TAU/10,157)}
                    else for(let i=-2;i<=2;i++)fire(a+i*.14,282,5);
                }else{
                    e.atk=3.8;
                    for(let i=-2;i<=2;i++)fire(a+i*.25,188,4);
                    const x=p.x+(p.flightX||0)*.20,y=p.y+(p.flightY||0)*.20;
                    hooks.shot({x,y,vx:0,vy:0,r:6,life:3.3,mine:true,area:72,arm:1.1,damage:16,color:s.color});
                }
            }
        }
        if(d>900&&e.burst<=0&&e.wind<=0){heading=a;speed=Math.min(270,150+(d-900)*.08);}
        if(e.slow && e.burst<=0)speed*=.55;
        hooks.move(e,Math.cos(heading)*speed,Math.sin(heading)*speed,dt);
        if(hooks.resolve)hooks.resolve(e);
        if(e.cd<=0&&Math.hypot(p.x-e.x,p.y-e.y)<p.r+e.r){hooks.hurt(p,e.d+(e.burst>0?7:0));e.cd=.85}
    }
    function drawGate(c,s,time,low=false){
        if(!s || !['warning','active'].includes(s.phase)) return;
        const pulse=1+.09*Math.sin(time*5);
        c.save();c.translate(Math.round(s.x),Math.round(s.y));
        c.strokeStyle=s.phase==='warning'?'#ffcd90':'#c481f9';c.globalAlpha=s.phase==='warning'?.69:.36;c.lineWidth=2;
        const span=s.phase==='warning'?75:54;
        for(let i=0;i<3;i++){
            const q=time*.38+i*TAU/3,r=(span+i*11)*pulse;
            c.beginPath();c.arc(0,0,r,q,q+1.6);c.stroke();
            c.fillStyle=i%2?'#e1a3ff':'#ffd89e';
            for(let j=0;j<(low?3:6);j++){
                const v=q+j*.23,x=Math.cos(v)*r,y=Math.sin(v)*r;
                c.fillRect(Math.round(x)-2,Math.round(y)-2,4,4);
            }
        }
        c.globalAlpha=1;c.font='bold 11px monospace';c.textAlign='center';c.fillStyle='#ffe2aa';c.fillText('RUPTURA ESPACIAL',0,-105);c.restore();
    }
    const stampCache=new Map();
    function stamp(t,flash){
        const key=t+':'+Number(flash),s=spec(t),painter=window.NeonSpriteArt?.artPainter;
        if(!painter||typeof document==='undefined')return null;
        if(stampCache.has(key))return stampCache.get(key);
        const sur=document.createElement('canvas');sur.width=sur.height=96;
        const g=sur.getContext('2d');if(!g)return null;
        const p=painter(g,96),ink='#090b1c',hot=flash?'#fff5ff':s.color,glint='#fff1d2';
        const panels={
            'rift-warden':[[0,-42],[19,-34],[22,-23],[37,-19],[44,-7],[39,13],[25,19],[15,33],[0,39],[-15,33],[-25,19],[-39,13],[-44,-7],[-37,-19],[-22,-23],[-19,-34]],
            'rift-fang':[[0,-35],[15,-24],[35,-38],[44,-26],[35,-2],[40,9],[26,21],[14,17],[10,34],[0,42],[-10,34],[-14,17],[-26,21],[-40,9],[-35,-2],[-44,-26],[-35,-38],[-15,-24]],
            'rift-weaver':[[0,-43],[12,-28],[16,-17],[29,-28],[41,-20],[43,-8],[27,1],[43,8],[41,20],[28,29],[17,17],[11,28],[0,44],[-11,28],[-17,17],[-28,29],[-41,20],[-43,8],[-27,1],[-43,-8],[-41,-20],[-29,-28],[-16,-17],[-12,-28]]
        };
        const frame=panels[t];
        p.poly(frame,ink); p.poly(frame.map(([x,y])=>[x*.88,y*.88]),s.shadow);
        for(let i=0;i<frame.length;i++){
            const [x,y]=frame[i],[xx,yy]=frame[(i+1)%frame.length];
            if(i%3!==2)p.line(x*.89,y*.89,xx*.89,yy*.89,i%3===0?hot:ink,i%3===0?2:1);
        }
        for(const q of [-1,1]){
            const m=x=>q*x;
            if(t==='rift-warden'){
                p.poly([[m(20),-11],[m(34),-13],[m(37),-3],[m(30),10],[m(20),5]],ink);
                p.line(m(23),-8,m(32),-9,hot,3);p.dot(m(33),-5,glint);
                p.line(m(24),8,m(16),21,hot,2);p.line(m(19),17,m(11),23,glint);
            }else if(t==='rift-fang'){
                p.poly([[m(21),-19],[m(34),-31],[m(37),-23],[m(29),-4],[m(16),8]],ink);
                p.line(m(23),-18,m(34),-29,hot,3);p.line(m(19),4,m(28),-7,glint,2);
                p.line(m(19),12,m(29),13,hot,2);p.dot(m(22),9,glint);
            }else{
                for(const y of [-12,13]){
                    p.poly([[m(16),y],[m(26),y-6],[m(36),y-5],[m(33),y+5],[m(23),y+6]],ink);
                    p.line(m(20),y,m(33),y,hot,4);p.dot(m(27),y-1,glint);
                }
                p.line(m(12),-15,m(17),3,hot,2);p.line(m(16),5,m(8),21,glint,2);
            }
        }
        p.poly([[0,-28],[13,-16],[14,5],[9,20],[0,32],[-9,20],[-14,5],[-13,-16]],ink);
        p.poly([[0,-24],[10,-12],[10,6],[5,18],[0,25],[-5,18],[-10,6],[-10,-12]],s.shadow);
        const lens=t==='rift-fang'?[[-9,-5],[0,-9],[9,-5],[4,2],[0,13],[-4,2]]
            :t==='rift-weaver'?[[0,-13],[9,-4],[7,10],[0,17],[-7,10],[-9,-4]]
            :[[-10,-5],[0,-11],[10,-5],[7,3],[0,8],[-7,3]];
        p.poly(lens,hot);p.rect(-2,-5,5,4,glint);p.rect(-1,15,3,6,hot);
        stampCache.set(key,sur);return sur;
    }
    function drawBoss(c,e,time,art,visibleBody){
        const s=spec(e.t);if(!s)return;
        c.save();
        if(e.wind>0){
            c.translate(e.x,e.y);c.rotate(e.guideAngle);c.strokeStyle=s.color;c.globalAlpha=.35+Math.sin(time*20)*.20;
            c.setLineDash([12,8]);c.strokeRect(0,-29,235,58);c.restore();c.save();
        }
        if(!visibleBody){c.restore();return;}
        c.translate(Math.round(e.x),Math.round(e.y));
        const bob=Math.round(Math.sin(time*4+e.r)*2),r=Math.round((s.r+8)*1.14);
        const hull=stamp(e.t,e.hit>0),size=Math.round(s.r*2.88);
        if(hull&&typeof c.drawImage==='function'){
            c.imageSmoothingEnabled=false;c.drawImage(hull,Math.round(-size/2),Math.round(-size/2+bob),size,size);
        }else{
            c.fillStyle=s.shadow;c.fillRect(-r,-5,r*2,12);c.fillRect(-r+8,-10,r*2-16,22);
            art.sprite(c,e.t==='rift-fang'?'runner':e.t==='rift-weaver'?'shooter':'boss',0,bob,e.t==='rift-warden'?3:4,
                [s.shadow,s.color,'#fbeddc'],{flash:e.hit>0});
        }
        for(let i=0;i<s.shape;i++){
            const a=(i+.5)*TAU/s.shape+time*.36,x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r*.74);
            c.fillStyle='#101422';c.fillRect(x-4,y+bob-3,8,7);
            c.fillStyle=s.color;c.fillRect(x-1,y+bob-1,3,3);
        }
        c.font='900 11px monospace';c.textAlign='center';c.fillStyle='#101422';c.fillRect(-77,-r-29,154,24);
        c.fillStyle=s.color;c.fillText(s.name,0,-r-17);
        c.fillStyle='#291a3b';c.fillRect(-56,-r-13,112,5);
        c.fillStyle=s.color;c.fillRect(-56,-r-13,Math.round(112*Math.max(0,Math.min(1,e.hp/e.max))),5);
        c.restore();
    }
    window.NeonWaveRift=Object.freeze({AT,WARNING,types:Object.freeze(types),empty,restore,spec,count,step,tickBoss,drawGate,drawBoss});
})();
