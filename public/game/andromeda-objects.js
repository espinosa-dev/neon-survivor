(() => {
    'use strict';
    const CELL=1024, MAX_CELLS=128, TAU=Math.PI*2, SCAN_TIME=1.15, JUMP_COOLDOWN=1.7, STAR_PERIOD=5.8;
    const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
    const hash=(x,y,seed,salt)=>{
        let n=Math.imul(x^salt,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(seed|0,0xc2b2ae3d);
        n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
        return (n^(n>>>16))>>>0;
    };
    const types=Object.freeze({
        asteroid:Object.freeze({name:'Asteroide facetado',r:37}),
        wormhole:Object.freeze({name:'Pliegue bitonal',r:29}),
        star:Object.freeze({name:'Estrella de pulso',r:29,heatRadius:112}),
        relic:Object.freeze({name:'Sonda resonante',r:21}),
        'poison-gas':Object.freeze({name:'Nube de óxido vivo',r:78})
    });
    const palettes=Object.freeze([
        ['#1e2d55','#3a709a','#86e2ec','#ffdfa0'],
        ['#412644','#9e5e55','#ff9860','#85e1f3'],
        ['#2d2857','#6952ac','#bd99fa','#93ffdf'],
        ['#432750','#9d5194','#ffa6e4','#fff4ba']
    ]);
    const polar=(a,s)=>[Math.cos(a)*s,Math.sin(a)*s];
    function districtPalette(world,x,y){
        const d=world?.district?.(x,y), key=String(d?.id??d?.key??d??'').toLowerCase();
        if (/magnet|magné|cintur/.test(key))return palettes[1];
        if (/ioniz|falla/.test(key))return palettes[2];
        if (/prisma|corona/.test(key))return palettes[3];
        return palettes[0];
    }
    function starStage(site,time) {
        const phase=((time+site.phaseOffset)%STAR_PERIOD+STAR_PERIOD)%STAR_PERIOD;
        return {cycle:Math.floor((time+site.phaseOffset)/STAR_PERIOD),phase,
            warning:phase>=2.95&&phase<4.05,hot:phase>=4.05&&phase<4.71};
    }
    function createRun(seed,world,saved={}) {
        seed=Number(seed)|0;
        const cells=new Map(), cooldown=new Map(), lastPulse=new Map(), scan=new Map(), gasExposure=new Map();
        const claimed=new Set(Array.isArray(saved?.claimed)?saved.claimed.slice(0,512).filter(v=>typeof v==='string'):[]);
        let elapsed=Math.max(0,Math.min(86400,Number(saved?.elapsed)||0));
        function collidesWorld(x,y,r){return !!world?.solid?.(x,y,r,seed);}
        function createCell(ix,iy) {
            const id=ix+':'+iy, list=[], start=ix===0&&iy===0;
            const ox=ix*CELL,oy=iy*CELL;
            const rand=salt=>hash(ix,iy,seed,salt)/0x100000000;
            function construct(type,salt,ax,ay,selected=list) {
                const f=types[type], radius=type==='asteroid'?30+Math.round(rand(salt+4)*13):f.r;
                const cellFloor=radius+33, cellCeil=CELL-radius-33;
                for(let attempt=0;attempt<27;attempt++) {
                    const a=attempt*2.399963229728653+rand(salt+9)*TAU, reach=attempt===0?0:28+Math.floor((attempt-1)/5)*53;
                    const x=Math.round(ox+clamp(ax+Math.cos(a)*reach,cellFloor,cellCeil));
                    const y=Math.round(oy+clamp(ay+Math.sin(a)*reach,cellFloor,cellCeil));
                    if(Math.hypot(x-140,y-140)<radius+104 || collidesWorld(x,y,radius+16))continue;
                    if(selected.some(o=>Math.hypot(x-o.x,y-o.y)<radius+o.r+(type==='star'||o.type==='star'?75:49)))continue;
                    return {type,id:id+':'+type+':'+salt,name:f.name,x,y,r:radius,
                        arc:rand(salt+11)*TAU,phaseOffset:start&&type==='star'?1.2:rand(salt+14)*STAR_PERIOD,
                        palette:districtPalette(world,x,y),...(f.heatRadius?{heatRadius:f.heatRadius}:{})};
                }
                return null;
            }
            function add(type,salt,x,y){const o=construct(type,salt,x,y);if(o)list.push(Object.freeze(o));}
            add('asteroid',13,start?365:180+rand(14)*448,start?262:155+rand(15)*598);
            if(!start&&rand(30)>.55)add('asteroid',29,103+rand(31)*765,127+rand(32)*680);
            if(start||rand(73)<.63)add('star',74,start?660:215+rand(75)*618,start?474:180+rand(76)*655);
            if(start||rand(61)<.48) {
                const a=construct('wormhole',63,start?554:180+rand(64)*270,start?145:150+rand(65)*417);
                if(a) {
                    const b=construct('wormhole',66,start?857:655+rand(67)*215,start?670:555+rand(68)*285,[...list,a]);
                    if(b&&Math.hypot(a.x-b.x,a.y-b.y)>245) {
                        a.pairId=b.pairId=id+':pair';
                        a.partner=Object.freeze({x:b.x,y:b.y,r:b.r,id:b.id});
                        b.partner=Object.freeze({x:a.x,y:a.y,r:a.r,id:a.id});
                        a.side=0;b.side=1;list.push(Object.freeze(a),Object.freeze(b));
                    }
                }
            }
            if(start||rand(91)<.42)add('relic',92,start?172:135+rand(93)*700,start?428:150+rand(94)*700);
            if(start||rand(98)<.44)add('poison-gas',99,start?333:150+rand(100)*680,start?670:180+rand(101)*663);
            return list;
        }
        function cell(ix,iy) {
            const k=ix+':'+iy;
            if(!cells.has(k)){
                if(cells.size>=MAX_CELLS)cells.delete(cells.keys().next().value);
                cells.set(k,createCell(ix,iy));
            }
            return cells.get(k);
        }
        function nearby(x,y,range=700) {
            if(![x,y,range].every(Number.isFinite)||range<0)return [];
            const out=[],rr=Math.min(range,2400),p=rr+130;
            for(let iy=Math.floor((y-p)/CELL);iy<=Math.floor((y+p)/CELL);iy++)
                for(let ix=Math.floor((x-p)/CELL);ix<=Math.floor((x+p)/CELL);ix++)
                    for(const o of cell(ix,iy)) {
                        const distance=(x-o.x)**2+(y-o.y)**2;
                        if(distance>(rr+Math.max(o.r,o.heatRadius||0))**2)continue;
                        if(o.type==='relic')out.push({...o,claimed:claimed.has(o.id),progress:Math.min(1,(scan.get(o.id)?.time||0)/SCAN_TIME)});
                        else out.push(o);
                    }
            return out;
        }
        function solid(x,y,r=0) {
            if(![x,y,r].every(Number.isFinite)||r<0)return false;
            const reach=r+44;
            for(let iy=Math.floor((y-reach)/CELL);iy<=Math.floor((y+reach)/CELL);iy++)
                for(let ix=Math.floor((x-reach)/CELL);ix<=Math.floor((x+reach)/CELL);ix++)
                    for(const o of cell(ix,iy))
                        if(o.type==='asteroid'&&(x-o.x)**2+(y-o.y)**2<(r+o.r-3)**2)return true;
            return false;
        }
        function resolve(body) {
            if(!body||![body.x,body.y,body.r].every(Number.isFinite))return false;
            let resolved=false;
            for(const o of nearby(body.x,body.y,body.r)){
                if(o.type!=='asteroid')continue;
                const dx=body.x-o.x,dy=body.y-o.y,d=Math.hypot(dx,dy), limit=body.r+o.r-3;
                if(d>=limit)continue;
                if(d<.01){body.x=o.x+limit;body.y=o.y;}else{body.x=o.x+dx/d*limit;body.y=o.y+dy/d*limit;}
                resolved=true;
            }
            return resolved;
        }
        function gasAt(o,x,y,r) {
            if(o.type!=='poison-gas')return false;
            for(let i=0;i<5;i++){
                const puff=gasPuff(o,elapsed,i);
                if((x-puff.x)**2+(y-puff.y)**2<(puff.r+r*.42)**2)return true;
            }
            return false;
        }
        function speedFactor(x,y,r=0) {
            if(![x,y,r].every(Number.isFinite)||r<0)return 1;
            return nearby(x,y,Math.max(14,r)).some(o=>gasAt(o,x,y,r)) ? .63 : 1;
        }
        function isHazard(x,y,r=0) {
            if(![x,y,r].every(Number.isFinite)||r<0)return false;
            return nearby(x,y,Math.max(14,r)).some(o=>gasAt(o,x,y,r)||o.type==='star'&&starStage(o,elapsed).hot&&
                Math.hypot(x-o.x,y-o.y)<o.heatRadius+r);
        }
        const wire=(hook,alias)=>typeof hook==='function'?hook:typeof alias==='function'?alias:null;
        function safeExit(p,gate,canLand) {
            const other=gate.partner, base=Math.atan2(other.y-gate.y,other.x-gate.x), pr=Number(p.r)||12;
            for(let i=0;i<16;i++){
                const turn=i===0?0:Math.ceil(i/2)*(i%2===0?-1:1)*.52, range=other.r+pr+23+(i>=9?20:0);
                const [dx,dy]=polar(base+turn,range), x=other.x+dx,y=other.y+dy;
                if(collidesWorld(x,y,pr+5)||solid(x,y,pr+5)||canLand?.(x,y,pr)===false)continue;
                if(!isHazard(x,y,pr))return {x,y};
            }
            return null;
        }
        function tick(dt,players,hooks={}) {
            if(!Array.isArray(players)||!(dt>0)||!Number.isFinite(dt))return;
            elapsed+=Math.min(dt,.25);
            const jump=wire(hooks.onJump,hooks.teleport), claim=wire(hooks.onRelic,hooks.claim), passes=new Map(), exposed=new Set();
            for(let i=0;i<players.length;i++){
                const p=players[i];
                if(!p||![p.x,p.y].every(Number.isFinite)||p.hp<=0||p.offline)continue;
                const pilot=p.id??i;
                for(const o of nearby(p.x,p.y,95)) {
                    const radius=Math.max(0,Number(p.r)||0), d=Math.hypot(p.x-o.x,p.y-o.y);
                    if(o.type==='star') {
                        const phase=starStage(o,elapsed);
                        const key=pilot+':'+o.id;
                        if(phase.hot&&d<o.heatRadius+radius&&lastPulse.get(key)!==phase.cycle) {
                            if(lastPulse.size>=192)lastPulse.delete(lastPulse.keys().next().value);
                            lastPulse.set(key,phase.cycle);hooks.hurt?.(p,17);hooks.onPulse?.(p,o);
                            if(p.hp<=0)break;
                        }
                    } else if(gasAt(o,p.x,p.y,radius)) {
                        if(exposed.has(pilot))continue;
                        exposed.add(pilot);
                        const exposure=gasExposure.get(pilot)??(elapsed+.55-Math.min(dt,.25));
                        if(elapsed+1e-8>=exposure){hooks.hurt?.(p,6);gasExposure.set(pilot,elapsed+.94);if(p.hp<=0)break;}
                        else gasExposure.set(pilot,exposure);
                    } else if(o.type==='wormhole'&&d<o.r-4&&elapsed>=(cooldown.get(pilot)||0)) {
                        const exit=safeExit(p,o,hooks.canLand);
                        cooldown.set(pilot,elapsed+(exit?JUMP_COOLDOWN:.28));
                        if(!exit)continue;
                        p.x=exit.x;p.y=exit.y;
                        if(Number.isFinite(p.flightX))p.flightX*=.24;
                        if(Number.isFinite(p.flightY))p.flightY*=.24;
                        jump?.(p,o,o.partner,exit);break;
                    } else if(o.type==='relic'&&!o.claimed&&d<o.r+radius+26&&!passes.has(o.id)&&claimed.size<512)passes.set(o.id,{p,o});
                }
            }
            for(const key of gasExposure.keys())if(!exposed.has(key))gasExposure.delete(key);
            for(const key of scan.keys())if(!passes.has(key))scan.delete(key);
            for(const [id,{p,o}] of passes){
                const time=(scan.get(id)?.time||0)+Math.min(dt,.25);
                if(time<SCAN_TIME){scan.set(id,{time});continue;}
                claimed.add(id);scan.delete(id);claim?.(p,o);
            }
        }
        function draw(ctx,x,y,radius,time=elapsed) {
            if(!ctx)return;
            for(const o of nearby(x,y,radius)) {
                if(o.type==='asteroid')drawAsteroid(ctx,o,time);
                else if(o.type==='wormhole')drawGate(ctx,o,time);
                else if(o.type==='star')drawStar(ctx,o,time,starStage(o,elapsed));
                else if(o.type==='poison-gas')drawGas(ctx,o,time,elapsed);
                else drawRelic(ctx,o,time);
            }
        }
        return Object.freeze({nearby,solid,resolve,tick,draw,speedFactor,isHazard,snapshot:()=>({elapsed,claimed:[...claimed]})});
    }
    function tile(c,x,y,w,h,fill) {
        c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),w,h);
    }
    function facet(c,fill,points) {
        c.fillStyle=fill;c.beginPath();c.moveTo(points[0][0],points[0][1]);
        for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);
        c.closePath();c.fill();
    }
    function local(c,o){c.save();c.translate(Math.round(o.x),Math.round(o.y));}
    const artCache=new Map();
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t,0,1)));
    const tint=(a,k)=>a.map(v=>clamp(Math.round(v*k),0,255));
    const grain=(x,y,k=0)=>hash(x,y,k,61)/4294967296;
    const rgba=(c,a=255)=>[c[0],c[1],c[2],a];
    function raster(c,key,side,paint,dx=0,dy=0,scale=1){
        let s=artCache.get(key);
        if(!s){
            s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(side,side):document.createElement('canvas');
            s.width=side;s.height=side;
            const tx=s.getContext('2d'),bits=tx.createImageData(side,side),z=side>>1;
            for(let y=0;y<side;y++)for(let x=0;x<side;x++){
                const v=paint(x-z,y-z);if(!v)continue;
                const at=(x+y*side)*4;bits.data[at]=v[0];bits.data[at+1]=v[1];bits.data[at+2]=v[2];bits.data[at+3]=v[3]??255;
            }
            tx.putImageData(bits,0,0);
            if(artCache.size>=272)artCache.delete(artCache.keys().next().value);
            artCache.set(key,s);
        }
        const n=Math.round(side*scale);c.imageSmoothingEnabled=false;
        c.drawImage(s,Math.round(dx-n/2),Math.round(dy-n/2),n,n);
    }
    function drawAsteroid(c,o,t) {
        local(c,o);
        const turn=.095*Math.sin(t*.86+o.arc), [dark,base,light,gold]=o.palette.map(rgb);
        const sty=Math.floor(o.arc*1.9), alpha=sty*.43;
        const aspect=(x,y)=>Math.hypot(x*.97,y*1.07);
        const profile=(a)=>31+3*Math.sin(a*3+alpha)+3*Math.cos(a*5-alpha)+1.4*Math.cos(a*11);
        raster(c,'rock:'+o.palette.join('/')+':'+sty,82,(x,y)=>{
            const a=Math.atan2(y,x),d=aspect(x,y),rim=profile(a)-d,seed=grain(x,y,sty);
            if(rim<0)return null;
            if(rim<1.6)return rgba(tint(dark,.58));
            const face=Math.sin(x*.115+y*.16+alpha)+.72*Math.cos(y*.28-x*.087)+.4*Math.cos(x*.31+y*.211+alpha);
            const c1=Math.abs(y-(x*.36+4+5*Math.sin(x*.09+alpha))), c2=Math.abs(x-(-11-y*.51+4*Math.sin(y*.19)));
            const crack=(c1<1.02&&x>-23 || c2<1.08&&y<18);
            const mineral=Math.abs(y-(-7-.28*x+3.3*Math.sin(x*.088)))<2.1&&x<-1;
            const exposure=.5+(-x-y)*.0103, terraces=((face*3.2)|0)*.043;
            if(crack)return rgba(mix([10,14,30],dark,seed*.45));
            if(mineral)return rgba(mix(base,seed>.92?gold:light,.45+seed*.29));
            let out=mix(dark,base,.4+exposure*.69+terraces);
            if(rim<4&&x+y<-6)out=mix(out,light,.53+seed*.16);
            if(c1<2.35&&x>-23&&y<5)out=mix(out,light,.31);
            if(seed>.982&&rim>4)out=mix(out,light,.56);
            if(seed<.055)out=tint(out,.66);
            if(rim<3.8&&x+y>15)out=tint(out,.46);
            return rgba(out);
        },0,0,(o.r/34));
        for(let i=0;i<5;i++){
            const angle=alpha+i*2.39+turn, shell=o.r+4+i%3*3,[x,y]=polar(angle,shell);
            raster(c,'chip:'+o.palette.join('/')+':'+i,14,(px,py)=>{
                const d=Math.hypot(px*.9,py*1.24),a=Math.atan2(py,px), rim=4.4+1.15*Math.sin(a*4+i);
                if(d>rim)return null;
                if(d>rim-1.3)return rgba(dark);
                return rgba(mix(base,light,(3-px-py)*.076));
            },x,y,i%3===0?1.18:.82);
        }
        c.restore();
    }
    function drawGate(c,o,t) {
        local(c,o);const [dark,base,light,gold]=o.palette.map(rgb), moment=((t*10|0)%8+8)%8, spin=moment*TAU/8, side=o.side||0;
        raster(c,'fold:'+o.palette.join('/')+':'+moment+':'+side,90,(x,y)=>{
            const xx=x-.14*y, yy=y*1.15, d=Math.hypot(xx,yy), a=Math.atan2(yy,xx), s=grain(x,y,side);
            const warp=d+1.7*Math.sin(a*3+spin)+1.35*Math.cos(a*7-.5*spin), rim=30+1.7*Math.sin(a*4-spin);
            if(d>41)return null;
            const main=Math.sin(a*2.0+side*Math.PI+spin*.32)<.06?gold:light, other=main===gold?light:gold;
            if(warp>rim+5.4) {
                if(s>.98&&d<39)return rgba(mix(base,main,.58),128);
                return null;
            }
            if(warp>rim+1.0)return rgba(mix(dark,main,s*.77),(rim+5.4-warp)*41);
            const darkRim=d>22?.31:.05, well=mix([4,8,22],dark,darkRim+s*.13);
            const turn=(d*.63+a*5.0+spin)*.95, bands=Math.cos(turn), twin=Math.sin(a*9-d*.45+spin);
            if(warp>rim-2.0) {
                if(twin>.12)return rgba(mix(main,[255,249,218],.48+s*.20));
                return rgba(mix(base,main,.68));
            }
            if(warp>rim-6&&bands>.32)return rgba(mix(base,main,.62+s*.22));
            if(d>10&&d<34&&((bands>.77&&s>.20)||(twin>.92&&s>.41))) {
                const amount=(d/34)**1.4;
                return rgba(mix(well,bands>.88?other:main,amount*.82));
            }
            if(d>5&&s>.992)return rgba(mix(well,main,.46));
            if(d<5)return rgba([6,9,23]);
            return rgba(well);
        });
        for(let i=0;i<10;i++){
            const a=i/10*TAU+t*.95+o.arc, [x,y]=polar(a,32+4*Math.sin(i+t*2));
            tile(c,x,y*.89,i%2?2:3,i%3?2:3,o.palette[(i&1)+2]);
        }
        c.restore();
    }
    function drawStar(c,o,t,p) {
        local(c,o);
        const [shadow,metal,glow,warm]=o.palette.map(rgb), hot=p.hot?1:0, k=((t*9|0)%6+6)%6, spin=k*TAU/6;
        if(p.warning||p.hot) {
            const r=o.heatRadius, alpha=p.hot?.60:.38+.20*Math.sin(t*23);
            c.globalAlpha=alpha;
            for(let i=0;i<12;i++){
                const a=i/12*TAU, [xx,yy]=polar(a,r);
                c.save();c.translate(xx,yy);c.rotate(a);
                facet(c,p.hot?'#ffd796':o.palette[2],[[0,-7],[7,0],[0,7],[-8,2],[-8,-2]]);
                if(p.hot)tile(c,-22,-1,13,3,o.palette[3]);
                c.restore();
            }
            c.globalAlpha=1;
        }
        raster(c,'flare:'+o.palette.join('/')+':'+k+':'+hot,110,(x,y)=>{
            const d=Math.hypot(x,y*1.03),a=Math.atan2(y,x),s=grain(x,y,18);
            const roil=Math.sin(a*7+d*.31+spin)*.55+.45*Math.sin(a*11-d*.145-spin);
            const horizon=22+2.6*roil, ray=Math.sin(a*5+(d/14)+spin*.18)**12 *.7+Math.sin(a*9-d*.2+spin*.12)**18*.3;
            const reach=horizon+5+ray*(27+hot*4);
            if(d>reach || d>50)return null;
            if(d>horizon+2) {
                if(roil<-.43 && d>horizon+7)return null;
                const f=(reach-d)/(reach-horizon),knot=Math.sin(x*.48+y*.33)*Math.cos(y*.43-x*.15);
                const col=mix(mix(shadow,metal,f*.79),knot>.32?glow:warm,f**1.32);
                if(f<.20 && s<.76)return null;
                return rgba(col,Math.round(75+145*f));
            }
            if(d>horizon-.9)return rgba(mix(glow,warm,.59+s*.41));
            const field=.56*Math.sin(x*.21+y*.27+spin)+.29*Math.cos(y*.31-x*.34)+.15*Math.sin(x*.57+y*.52);
            const op=clamp(.24+(1-d/24)*.51+field*.18,0,1);
            let col=mix(mix(metal,glow,.45+field*.29),warm,op);
            if(d<9+field*3.5)col=mix(col,[255,249,217],.49+(1-d/13)*.38);
            if(d<4.2)col=mix(col,[255,255,248],.89);
            if(s>.98&&d>8)col=mix(col,[255,253,227],.53);
            return rgba(col);
        });
        c.restore();
    }
    function gasPuff(o,t,i){
        const a=i*TAU/5+o.arc, span=[12,28,30,31,32][i], r=[38,30,29,25,24][i];
        const d=Math.sin(t*.68+i*1.72+o.arc), bend=a+Math.sin(t*.72+i)*.39;
        return {x:o.x+Math.cos(bend)*(span+d*9),y:o.y+Math.sin(bend)*(span+d*9)*.81,r};
    }
    function drawGas(c,o,t,elapsed){
        c.save();const tintA=[115,146,69],tintB=[195,202,104],shade=[42,33,60];
        for(let i=0;i<5;i++){
            const {x,y,r}=gasPuff(o,elapsed,i), roll=((t*5+i*2|0)%5+5)%5;
            raster(c,'toxic-lime:'+roll+':'+i,90,(px,py)=>{
                const d=Math.hypot(px,py*1.23),a=Math.atan2(py,px), s=grain(px,py,i+48);
                const wisps=Math.sin(9*a+d*.31+roll*.67)+.53*Math.cos(14*a-d*.25-roll*.57);
                const limb=36+2.5*Math.sin(5*a+roll*.41)+2*Math.cos(9*a)+1.4*wisps;
                if(d>limb || d>27&&s<.19+Math.max(0,d-28)*.06)return null;
                const fold=Math.sin(px*.20+py*.35+roll*.37)*Math.cos(py*.28-px*.13)+wisps*.22;
                const depth=clamp((limb-d)/20,0,1), opacity=clamp(((limb-d)*5.5+17)*(1+depth*.45),10,153), mid=clamp(.20+(.8-d/52)*.56+fold*.23,0,1);
                const col=mix(mix(shade,tintA,mid),tintB,(fold>.18?fold*.37:.05)+s*.085+depth*.085);
                if(s>.979&&d<25)return rgba(mix(col,tintB,.66),opacity+31);
                return rgba(col,opacity);
            },x,y,r/35);
        }
        c.globalAlpha=.71;
        for(let i=0;i<15;i++){
            const a=o.arc+i*2.399963+t*.18, r=19+i*2.1,[x,y]=polar(a,r);
            tile(c,o.x+x,o.y+y*.79,i%3===0?3:2,2,i%3===0?'#b9ce7a':'#748d58');
        }
        for(let i=0;i<3;i++){
            const a=o.arc+i*2.18+t*.38,r=21+5*Math.sin(t*1.6+i*2),[x,y]=polar(a,r);
            tile(c,o.x+x,o.y+y*.68,7-i,2,'#b7c770');
            tile(c,o.x+x+2,o.y+y*.68-1,4,1,'#d7e590');
        }
        c.restore();
    }
    function drawRelic(c,o,t){
        local(c,o);const [ink,metal,edge,gold]=o.palette.map(rgb);
        const bob=Math.round(Math.sin(t*2.8+o.arc)*3), blink=(t*8|0)%3!==0;c.translate(0,bob);
        raster(c,'probe:'+o.palette.join('/')+':'+blink+':'+o.claimed,76,(x,y)=>{
            const s=grain(x,y,712), ax=Math.abs(x);
            const mast=y>=-32&&y<=-10&&(x===3||x===4 || y<=-31 && x>=-1&&x<=9);
            const rotor=ax<=Math.max(4,17-Math.abs(y+2)*.34)&&y>=-22&&y<=21;
            const dish=y>=-22&&y<=-11&&x>=-25&&x<=-12&&(x+y>-44);
            const panel=ax>=13&&ax<=29&&y>=-12+Math.max(0,ax-22)*.42&&y<=16-Math.max(0,ax-22)*.42;
            const skirt=y>=13&&y<24&&ax<=22-(y-13)*.58;
            if(!mast&&!rotor&&!dish&&!panel&&!skirt)return null;
            if(mast&&!rotor)return rgba(y<-28?gold:mix(metal,edge,.49));
            if(dish&&!rotor&&!panel)return rgba(mix(ink,edge,y+x<-34?.82:.25+s*.22));
            if(panel&&!rotor){
                if(ax===13||ax===29||y===-12||y===16)return rgba(ink);
                const lane=(ax-14)%5, rib=(y+12)%5;
                const pane=(lane===0||rib===0)?mix(ink,edge,.36):mix([18,30,55],metal,.34+s*.25);
                if(y<-8&&(ax>22||s>.90))return rgba(mix(edge,pane,.25));
                return rgba(pane);
            }
            const bezel=Math.abs(Math.hypot(x,y+3)-9)<2;
            if(bezel)return rgba(mix(ink,edge,.55+Math.sin(y*.6+x*.43)*.19));
            if(Math.hypot(x,y+3)<7){
                if(o.claimed)return rgba(mix(ink,metal,.27+s*.24));
                const lit=blink&&(x*x+(y+3)**2<21);
                return rgba(mix(ink,lit?[255,251,221]:gold,lit?.98:.31+s*.46));
            }
            const highlights=(-x-y)*.014;
            const strut=ax<11&&(y>13&&y<16||y<-13&&y>-18);
            const ridge=y===18||y===21||ax===14 || (y+22)%8===0&&s>.20;
            if(strut)return rgba(mix(ink,edge,.32+highlights));
            if(ridge)return rgba(mix(ink,metal,.30+s*.35));
            return rgba(mix(ink,metal,.62+highlights+(s-.46)*.30));
        });
        if(!o.claimed&&o.progress>0){tile(c,-19,30,38,5,o.palette[0]);tile(c,-18,31,Math.round(36*o.progress),3,o.palette[3]);}
        c.restore();
    }
    const api=Object.freeze({CELL,types,starStage,createRun});
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    if(typeof window!=='undefined')window.NeonAndromedaObjects=api;
})();
