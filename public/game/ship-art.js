/* Original silhouettes and interiors. Assets are baked on a pixel grid, then scaled with nearest-neighbor. */
(() => {
    'use strict';
    const THEMES = Object.freeze({
        crucible: { name: 'CRISOL', letter: '01', black: '#11131f', hull: '#29222b', deck: '#211c28', tile: '#2d242b', seam: '#151621', armor: '#61454a', steel: '#ac7752', shadow: '#382331', light: '#ffb858', white: '#ffe9a7', glow: '#e26738' },
        verdigris: { name: 'VERDIGRIS', letter: '02', black: '#081a1d', hull: '#123135', deck: '#112628', tile: '#173337', seam: '#0a2021', armor: '#285951', steel: '#519374', shadow: '#1b3d3d', light: '#7dffc7', white: '#dbffb5', glow: '#22ba94' },
        abyss: { name: 'ABISMO', letter: '03', black: '#0c1022', hull: '#222446', deck: '#191b34', tile: '#242948', seam: '#11162c', armor: '#4c4a78', steel: '#8681b7', shadow: '#2e2b55', light: '#ac98ff', white: '#e9e9ff', glow: '#6964e7' },
        prism: { name: 'PRISMA', letter: '04', black: '#180b20', hull: '#38243f', deck: '#291c31', tile: '#352441', seam: '#211429', armor: '#60466f', steel: '#ac779d', shadow: '#442847', light: '#ffacff', white: '#ffe9f3', glow: '#c95fbb' }
    });
    const theme = key => THEMES[key] || THEMES.crucible;
    const cache = new Map(), round = Math.round;
    const A = () => window.NeonSpriteArt;
    const make = (w, h) => {
        if (typeof document === 'undefined') return null;
        const c = document.createElement('canvas');
        c.width = w; c.height = h; return c;
    };
    function baked(key, w, h, draw) {
        if (cache.has(key)) return cache.get(key);
        const c = make(w, h), g = c?.getContext('2d');
        if (!g) return null;
        draw(g); cache.set(key, c); return c;
    }
    const block = (g, x, y, w, h, c) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(round(x), round(y), round(w), round(h)); } };
    function bevel(p, shape, inside, c) {
        p.poly(shape, c.black); p.poly(inside, c.armor);
        for (let i=0; i<inside.length-1; i++) {
            const [x,y]=inside[i], [nx,ny]=inside[i+1];
            if (i<2) p.line(x,y,nx,ny,c.steel);
            if (i===2 || i===3) p.line(x,y,nx,ny,c.shadow,2);
        }
    }
    function controls(p, x, y, c) {
        p.rect(x,y,12,8,c.black); p.rect(x+1,y+1,10,5,c.shadow);
        p.rect(x+2,y+2,5,2,c.glow); p.dot(x+8,y+2,c.white); p.dot(x+9,y+4,c.light);
        p.rect(x+1,y+7,9,1,c.steel);
    }
    function vent(p, x, y, c) {
        p.rect(x,y,9,7,c.black);
        for(let i=0;i<3;i++) p.line(x+2,y+1+2*i,x+6,y+1+2*i,i===0?c.steel:c.armor);
    }
    function lamp(p, x, y, c) {
        p.rect(x-2,y-2,5,5,c.shadow); p.rect(x-1,y-1,3,3,c.glow); p.dot(x,y,c.white);
    }
    function hull(p, id) {
        const c = theme(id);
        if(id==='crucible') {
            bevel(p,[[-15,-44],[15,-44],[32,-23],[32,18],[22,36],[-22,36],[-32,18],[-32,-23]],
                [[-13,-40],[13,-40],[28,-22],[28,17],[19,32],[-19,32],[-28,17],[-28,-22]],c);
            for(const s of [-1,1]) {
                p.poly([[s*13,-24],[s*36,-29],[s*43,-15],[s*43,22],[s*31,40],[s*20,22]],c.black);
                p.poly([[s*16,-21],[s*35,-25],[s*40,-14],[s*40,21],[s*31,36],[s*23,22]],c.shadow);
                p.line(s*35,-24,s*39,-14,c.steel,2);
                for(let i=0;i<5;i++) p.line(s*29,-13+i*5,s*39,-13+i*5,i%2?c.armor:c.glow,2);
                p.line(s*36,25,s*31,33,c.light,3);
            }
            p.poly([[-10,-33],[10,-33],[15,-13],[0,-3],[-15,-13]],c.black);
            p.poly([[-8,-30],[8,-30],[12,-14],[0,-7],[-12,-14]],c.glow);
            p.line(-7,-27,7,-27,c.white,2);
            p.rect(-10,1,20,19,c.shadow); p.rect(-8,4,16,13,c.black);
            for(let i=0;i<5;i++)p.line(-6+3*i,6,-6+3*i,14,c.armor);
        } else if(id==='verdigris') {
            p.poly([[0,-47],[14,-30],[39,-17],[45,-4],[29,7],[37,27],[24,38],[10,32],[0,43],[-10,32],[-24,38],[-37,27],[-29,7],[-45,-4],[-39,-17],[-14,-30]],c.black);
            p.poly([[0,-43],[12,-28],[36,-14],[41,-5],[25,7],[33,26],[23,34],[9,27],[0,38],[-9,27],[-23,34],[-33,26],[-25,7],[-41,-5],[-36,-14],[-12,-28]],c.shadow);
            p.poly([[0,-42],[15,-25],[23,-2],[15,23],[0,37],[-15,23],[-23,-2],[-15,-25]],c.armor);
            for(const s of [-1,1]) {
                p.poly([[s*14,-27],[s*35,-13],[s*39,-5],[s*24,3],[s*21,-7]],c.steel);
                p.line(s*20,-19,s*35,-8,c.light,2);
                p.line(s*17,8,s*27,22,c.glow,2);
                p.line(s*24,27,s*29,25,c.steel,3);
                p.line(s*20,32,s*31,24,c.armor,2);
            }
            p.ellipse(0,-5,13,22,c.black); p.ellipse(0,-8,9,18,c.glow);
            p.ellipse(-1,-10,5,14,c.light); p.line(0,-20,0,-6,c.white,2);
        } else if(id==='prism') {
            p.poly([[-44,11],[-33,-7],[-13,-11],[-5,-38],[6,-43],[19,-27],[19,-17],[38,-14],[46,2],[36,17],[16,21],[4,43],[-13,39],[-17,18],[-35,22]],c.black);
            p.poly([[-40,10],[-30,-4],[-11,-8],[-1,-35],[6,-38],[15,-25],[15,-14],[35,-11],[42,2],[33,13],[13,17],[3,39],[-10,35],[-13,14],[-33,18]],c.armor);
            p.poly([[-29,-3],[-13,-6],[-15,7],[-31,13],[-36,9]],c.steel);
            p.poly([[18,-12],[34,-10],[40,2],[34,8],[21,8],[14,2]],c.steel);
            p.poly([[3,-32],[13,-20],[5,-7],[13,6],[3,32],[-7,31],[-12,14],[-5,1],[-9,-9]],c.shadow);
            p.line(5,-30,10,-20,c.white,2); p.line(8,-18,0,-1,c.light,3);
            p.line(1,1,7,7,c.glow,2); p.line(6,9,0,25,c.light,2);
            p.line(-27,4,-18,1,c.glow,2); p.line(26,3,36,1,c.light,2);
        } else {
            for(let s of [-1,1]) {
                p.poly([[s*9,-24],[s*33,-32],[s*43,-18],[s*35,-3],[s*35,16],[s*43,26],[s*31,36],[s*20,31],[s*13,12]],c.black);
                p.poly([[s*11,-22],[s*33,-28],[s*39,-18],[s*32,-3],[s*32,17],[s*39,25],[s*30,32],[s*21,28],[s*16,12]],c.armor);
                p.line(s*17,-21,s*32,-27,c.steel,2);
                p.line(s*30,-18,s*24,-5,c.light,2);
                p.line(s*24,9,s*31,22,c.glow,2);
                p.line(s*29,29,s*35,26,c.steel,2);
            }
            bevel(p,[[0,-46],[19,-27],[24,0],[12,24],[0,45],[-12,24],[-24,0],[-19,-27]],
                [[0,-40],[15,-25],[20,0],[9,22],[0,40],[-9,22],[-20,0],[-15,-25]],c);
            p.poly([[0,-31],[11,-17],[12,-4],[0,15],[-12,-4],[-11,-17]],c.black);
            p.poly([[0,-27],[8,-15],[8,-4],[0,9],[-8,-4],[-8,-15]],c.glow);
            p.poly([[0,-23],[3,-14],[3,-4],[0,4],[-3,-4],[-3,-14]],c.white);
        }
        controls(p,-6,20,c);
        for(const [x,y] of [[-25,24],[25,24],[-22,-13],[22,-13],[0,31]]) lamp(p,x,y,c);
    }
    function boss(p, id) {
        const c = theme(id);
        if(id==='crucible') {
            // Foundry sentinel: heavy front plates and two independently armoured furnaces.
            bevel(p,[[-18,-38],[18,-38],[29,-24],[28,14],[16,38],[-16,38],[-28,14],[-29,-24]],
                [[-16,-35],[16,-35],[25,-22],[25,12],[13,33],[-13,33],[-25,12],[-25,-22]],c);
            for(const s of [-1,1]){
                const x = n => s*n;
                p.poly([[x(20),-28],[x(38),-33],[x(47),-17],[x(43),11],[x(29),21],[x(20),4]],c.black);
                p.poly([[x(23),-25],[x(37),-30],[x(43),-16],[x(40),9],[x(29),17],[x(24),5]],c.steel);
                p.poly([[x(26),-20],[x(37),-23],[x(39),-15],[x(36),4],[x(29),7],[x(26),0]],c.shadow);
                for(let y=-15;y<4;y+=5)p.line(x(29),y,x(36),y-2,c.glow,2);
                p.line(x(30),12,x(38),6,c.white,2);
                lamp(p,x(17),12,c); vent(p,Math.min(x(8),x(16)),-27,c);
            }
            p.poly([[-16,-12],[-10,-21],[9,-21],[16,-12],[14,11],[0,25],[-14,11]],c.black);
            p.ellipse(0,-1,12,17,c.glow); p.ellipse(0,-4,8,12,c.light);
            p.line(0,-10,0,1,c.white,3); p.dot(0,7,c.white);
        } else if(id==='verdigris') {
            // Living xenotech: diagonal glass capsules and spring-biased armour.
            for(let i=0;i<4;i++){
                const s=i%2?-1:1, u=i<2?-1:1, x=k=>s*k,y=k=>u*k;
                p.poly([[x(7),y(1)],[x(23),y(9)],[x(41),y(13)],[x(45),y(25)],[x(34),y(38)],[x(22),y(30)],[x(18),y(18)]],c.black);
                p.poly([[x(10),y(4)],[x(24),y(12)],[x(39),y(16)],[x(42),y(25)],[x(33),y(34)],[x(25),y(28)],[x(20),y(16)]],c.armor);
                p.line(x(24),y(13),x(37),y(21),c.steel,3);
                p.line(x(29),y(25),x(37),y(28),c.glow,3);
                lamp(p,x(34),y(22),c);
            }
            p.poly([[0,-44],[15,-31],[24,-10],[24,15],[11,35],[0,43],[-11,35],[-24,15],[-24,-10],[-15,-31]],c.black);
            p.poly([[0,-40],[12,-29],[21,-8],[20,14],[9,33],[0,39],[-9,33],[-20,14],[-21,-8],[-12,-29]],c.steel);
            p.poly([[0,-35],[8,-24],[13,-5],[8,22],[0,29],[-8,22],[-13,-5],[-8,-24]],c.shadow);
            for(let i=0;i<5;i++){
                p.ellipse(i%2?-2:2,-18+8*i,5,6,c.glow);
                p.dot(i%2?-3:1,-20+8*i,c.white);
            }
            p.line(-9,-25,-17,0,c.light,2); p.line(9,28,16,12,c.armor,2);
        } else if(id==='prism') {
            // Mirror-shard pursuit frame; asymmetric facets orbit a split mask.
            for(const [x,y,a] of [[-32,-24,0],[34,-8,2],[-25,27,1],[29,27,3]]){
                const Q=([u,v])=>[x+(a%2?v:u)*(a>1?-1:1),y+(a%2?u:v)];
                p.poly([[-14,-3],[-6,-15],[8,-13],[14,-3],[7,10],[-5,13]].map(Q),c.black);
                p.poly([[-10,-3],[-5,-11],[6,-9],[10,-3],[5,7],[-4,9]].map(Q),c.armor);
                p.line(...Q([-3,-10]),...Q([7,-6]),c.white,2);
                p.line(...Q([-7,-1]),...Q([5,4]),c.glow,2);
                p.dot(...Q([2,4]),c.light);
            }
            p.poly([[-17,-36],[1,-44],[15,-31],[25,-12],[21,14],[12,35],[-1,44],[-14,34],[-26,13],[-21,-9]],c.black);
            p.poly([[-14,-33],[0,-39],[13,-28],[21,-10],[17,13],[9,32],[-1,39],[-11,31],[-22,13],[-17,-7]],c.armor);
            p.poly([[-12,-30],[-5,-35],[-8,-15],[-14,2],[-17,10],[-19,7],[-16,-12]],c.steel);
            p.poly([[2,-35],[11,-25],[16,-12],[9,-1],[17,11],[8,29],[0,34],[-2,27],[4,14],[1,8],[-4,11],[-9,23],[-14,17],[-14,10],[-4,-3],[0,-10]],c.glow);
            p.line(0,-29,-3,-9,c.light,2); p.line(-5,-1,-10,8,c.white,3); p.line(4,-2,10,5,c.white,3);
            p.line(7,12,3,23,c.light,2); p.line(-1,34,4,27,c.steel);
        } else {
            // Parallax sentinel: three floating facets around a blue-violet fracture.
            const blade = [[-11,-9],[-16,-29],[-10,-44],[0,-47],[10,-44],[16,-29],[11,-9],[0,-16]];
            for(let k=0;k<3;k++){
                const a=k*Math.PI*2/3, rotate=([x,y])=>[round(x*Math.cos(a)-y*Math.sin(a)),round(x*Math.sin(a)+y*Math.cos(a))];
                p.poly(blade.map(rotate),c.black);
                p.poly([[-8,-13],[-12,-28],[-7,-41],[0,-44],[7,-41],[12,-28],[8,-13],[0,-19]].map(rotate),c.armor);
                p.line(...rotate([-7,-40]),...rotate([-10,-27]),c.white,2);
                p.line(...rotate([0,-38]),...rotate([0,-22]),c.glow,3);
                p.dot(...rotate([2,-33]),c.light); p.dot(...rotate([3,-31]),c.light);
            }
            p.poly([[0,-21],[17,-12],[22,3],[10,21],[-10,21],[-22,3],[-17,-12]],c.black);
            p.poly([[0,-18],[14,-10],[17,3],[8,17],[-8,17],[-17,3],[-14,-10]],c.glow);
            p.poly([[0,-15],[6,-4],[5,7],[0,14],[-6,6],[-6,-4]],c.white);
            for(const [x,y] of [[-12,5],[12,5],[-6,-8],[6,-8],[0,1]]) p.dot(x,y,c.light);
        }
        // Bridge and propulsion lettering rendered at 1 px before the cached sprite is scaled.
        for (const s of [-1,1]) {
            const x=n=>s*n;
            p.line(x(12),-21,x(17),-16,c.white,2);
            p.line(x(17),-15,x(20),-11,c.light);
            p.line(x(16),14,x(12),19,c.steel,3);
            p.rect(Math.min(x(9),x(13)),22,5,2,c.shadow);
            p.rect(Math.min(x(10),x(13)),22,4,1,c.light);
        }
        p.poly([[-8,-8],[-4,-13],[4,-13],[8,-8],[6,-2],[0,3],[-6,-2]],c.black);
        p.poly([[-6,-8],[-3,-11],[3,-11],[6,-8],[3,-3],[0,-1],[-3,-3]],c.light);
        if(id==='crucible'){p.rect(-2,-10,5,6,c.glow);p.rect(-1,-10,3,3,c.white);}
        else if(id==='verdigris'){p.line(-4,-7,4,-7,c.white,2);p.dot(0,-4,c.glow);}
        else if(id==='prism'){p.line(-3,-9,3,-4,c.white,2);p.dot(2,-9,c.glow);}
        else {p.rect(-1,-10,3,7,c.white);p.dot(-4,-7,c.glow);p.dot(4,-7,c.glow);}
        for (const [x,y] of [[-16,-12],[16,-12],[-15,12],[15,12],[-5,29],[5,29]]) lamp(p,x,y,c);
    }
    function stamp(ctx, id, type, x, y, r, time) {
        const c = theme(id), n = Number(r) || 28;
        const sprite = baked(type+':'+c.name,96,96,g => (type==='boss'?boss:hull)(A().artPainter(g,96),id));
        if(!sprite || typeof ctx.drawImage !== 'function') return false;
        const s = round(n * (type==='boss'?2.55:2.1));
        ctx.save(); ctx.imageSmoothingEnabled=false;
        ctx.drawImage(sprite,round(x-s/2),round(y-s/2 + Math.sin((Number(time)||0)*2.1) * (type==='boss'?2:1.5)),s,s);
        ctx.restore(); return true;
    }
    function moduleBay(g, x,y,w,h,c,style) {
        block(g,x,y,w,h,c.black); block(g,x+2,y+2,w-4,h-4,c.armor); block(g,x+3,y+3,w-7,1,c.steel);
        block(g,x+4,y+5,w-8,h-9,c.shadow);
        for(let i=0;i<4;i++)block(g,x+6+i*3,y+h-5,1,2,i===0?c.white:c.glow);
        if(style==='furnace') {
            for(let i=0;i<3;i++){
                block(g,x+7+5*i,y+7,3,h-14,c.glow);
                block(g,x+8+5*i,y+10,1,h-20,c.light);
            }
        } else if(style==='alien') {
            block(g,x+7,y+6,w-14,h-14,c.deck);
            for(let j=7;j<h-9;j+=4){
                block(g,x+8+j%8,y+j,w-23,2,c.glow);
                block(g,x+10+j%8,y+j+1,2,1,c.white);
            }
        } else {
            for(let j=7;j<h-9;j+=5){
                block(g,x+6,y+j,w-12,2,c.deck);
                block(g,x+9,y+j,2,1,c.light);block(g,x+w-11,y+j,2,1,c.white);
            }
        }
        block(g,x+3,y+h-3,w-6,1,c.steel);
    }
    function floor(g,id) {
        const c = theme(id), W=480, H=320;
        block(g,0,0,W,H,c.black); block(g,4,4,W-8,H-8,c.hull); block(g,9,9,W-18,H-18,c.armor);
        block(g,13,13,W-26,H-26,c.shadow); block(g,19,19,W-38,H-38,c.deck);
        for(let y=21;y<H-21;y+=16) for(let x=21;x<W-21;x+=22) {
            const w=Math.min(W-21-x,21), h=Math.min(H-21-y,15);
            block(g,x,y,w,h,c.tile); block(g,x+1,y+h-2,w-2,1,c.seam);
            if((x*7+y*13)%5===0)block(g,x+3,y+3,1,1,c.armor);
        }
        // Open central deck; all large motifs here are painted markings, not obstacles.
        if(id==='crucible') {
            block(g,101,20,4,280,c.shadow); block(g,375,20,4,280,c.shadow);
            for(let i=22;i<300;i+=16){
                block(g,101,i,2,6,c.steel); block(g,377,i+5,2,6,c.steel);
            }
            for(let y=36;y<290;y+=55) {
                moduleBay(g,25,y,44,28,c,'furnace');moduleBay(g,411,y,44,28,c,'furnace');
                block(g,75,y+5,14,2,c.armor); block(g,391,y+5,14,2,c.armor);
            }
        } else if(id==='verdigris') {
            for(let j=0;j<7;j++){
                const x=28+j*63, off=(j%3)*6;
                moduleBay(g,x,25+off,30,27,c,'alien');moduleBay(g,x,268-off,30,27,c,'alien');
                block(g,x+8,59+off,15,2,c.armor); block(g,x+8,259-off,15,2,c.armor);
            }
            for(let y=75;y<255;y+=34)
                for(let s of [0,1]){
                    const x=s?360:50;block(g,x,y,70,2,c.shadow);block(g,x+8,y+3,54,1,c.armor);
                }
        } else if(id==='prism') {
            for(let k=0;k<8;k++){
                const x=34+k*56, y=29+(k%2)*18;
                moduleBay(g,x,y,32,23,c,'archive');
                moduleBay(g,414-k*54,266-(k%2)*18,32,23,c,'alien');
                block(g,x+34,y+8,15,2,c.shadow);
            }
            for(let i=0;i<32;i++){
                const y=76+i*5, x=133+(i%6)*4;
                block(g,x,y,6,2,i%5===0?c.steel:c.armor);
                block(g,480-x-6,y+5,6,2,i%5===0?c.steel:c.armor);
            }
        } else {
            for(const [x,y] of [[26,29],[408,29],[26,251],[408,251]]){
                moduleBay(g,x,y,45,38,c,'archive');
                block(g,x+49,y+7,10,2,c.glow);block(g,x+48,y+21,13,2,c.armor);
            }
            for(let z=0;z<26;z++){
                const x=round(240+153*Math.cos(z*Math.PI/13)), y=round(160+96*Math.sin(z*Math.PI/13));
                block(g,x,y,z%3===0?5:3,2,z%3===0?c.steel:c.armor);
            }
        }
        // Containment markings and dock threshold preserve center clearance.
        const cx=240,cy=160,d=id==='abyss'?40:33;
        for(const s of [-1,1])for(const u of [-1,1]){
            block(g,cx+s*d-(s<0?0:12),cy+u*d,13,2,c.armor);
            block(g,cx+s*d,cy+u*d-(u<0?0:11),2,12,c.armor);
        }
        block(g,186,306,108,14,c.black);block(g,195,308,90,12,c.armor);block(g,200,309,80,2,c.steel);
        for(let i=0;i<10;i++)block(g,204+i*8,310,3,3,i%2?c.armor:c.glow);
        for(let i=0;i<40;i++){const x=21+i*11;if(i%2===0)block(g,x,15,5,1,c.steel);}
    }
    function drawInterior(ctx, bounds, id, time=0) {
        const c=theme(id), x=Number(bounds?.x??bounds?.left??0), y=Number(bounds?.y??bounds?.top??0),
            w=Number(bounds?.w??bounds?.width??800), h=Number(bounds?.h??bounds?.height??600);
        if(!(w>0 && h>0)) return false;
        const img=baked('interior:'+c.name,480,320,g=>floor(g,id));
        if(!img || typeof ctx.drawImage!=='function')return false;
        ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,round(x),round(y),round(w),round(h));
        const M=(u,v,a,b,col)=>block(ctx,x+w*u/480,y+h*v/320,w*a/480,h*b/320,col);
        const frame=Math.floor(Math.max(time,0)*5);
        for(let i=0;i<11;i++) M(191+i*9,8,3,2,i===frame%11?c.white:c.glow);
        for(let i=0;i<10;i++)M(204+i*8,312,3,2,(i+frame)%10<2?c.white:c.light);
        ctx.restore();return true;
    }
    function drawShip(ctx,x,y,r,id,time=0) {return stamp(ctx,id,'hull',x,y,r,time);}
    function drawBoss(ctx,x,y,r,id,time=0) {return stamp(ctx,id,'boss',x,y,r,time);}
    const guardOutlines=Object.freeze({
        bulk:[[-22,-15],[-13,-22],[13,-22],[22,-15],[20,12],[12,21],[-12,21],[-20,12]],
        claws:[[-23,-18],[-13,-17],[-6,-7],[6,-7],[13,-17],[23,-18],[20,5],[12,14],[6,22],[-6,22],[-12,14],[-20,5]],
        spores:[[-20,-9],[-13,-17],[-5,-14],[0,-23],[5,-14],[13,-17],[20,-9],[20,9],[10,14],[4,21],[-4,21],[-10,14],[-20,9]],
        shell:[[-19,-19],[19,-19],[23,-10],[17,9],[0,23],[-17,9],[-23,-10]],
        needle:[[-17,-10],[-5,-15],[0,-26],[5,-15],[17,-10],[20,1],[9,9],[4,13],[0,23],[-4,13],[-9,9],[-20,1]],
        veil:[[-15,-19],[-6,-23],[8,-21],[16,-14],[21,8],[21,20],[12,15],[7,23],[0,15],[-6,21],[-12,14],[-22,19],[-19,0]],
        diamond:[[0,-24],[9,-14],[11,-7],[23,-5],[22,4],[12,7],[9,14],[0,23],[-9,14],[-11,7],[-23,4],[-22,-5],[-11,-7],[-9,-14]]
    });
    function drawDeckGuard(ctx,e,time=0) {
        const card=window.NeonShipEncounters?.crewGuards[e.deckGuard], painter=A()?.artPainter;
        if(!card||!painter||typeof ctx.drawImage!=='function')return false;
        const {color,mesh}=card, outline=guardOutlines[mesh], flash=e.hit>0;
        const stamp=baked('deck-guard:'+e.deckGuard+':'+Number(flash),56,56,g=>{
            const p=painter(g,56), ink='#0b1021', chassis='#27263d', recess='#171b2c', hot=flash?'#ffffff':color;
            p.poly(outline,ink);
            p.poly(outline.map(([x,y])=>[x*.86,y*.86]),chassis);
            for(let i=0;i<outline.length;i++){
                const [x,y]=outline[i], [xx,yy]=outline[(i+1)%outline.length];
                p.line(x*.83,y*.83,xx*.83,yy*.83,i%2?hot:recess,i%2?1:2);
            }
            if(mesh==='bulk') {
                for(const x of [-16,11]){p.rect(x,-12,6,24,recess);p.rect(x+1,-9,4,12,hot);}
                p.rect(-7,5,14,9,ink);for(let i=-5;i<6;i+=3)p.line(i,7,i,11,hot);
            } else if(mesh==='claws'){
                for(const x of [-1,1]){p.line(x*17,-12,x*12,6,hot,3);p.line(x*17,4,x*7,16,hot,2);}
            } else if(mesh==='spores'){
                for(const [x,y] of [[-13,-3],[13,-3],[0,-11],[0,11]]){p.ellipse(x,y,4,5,ink);p.ellipse(x,y,2,3,hot);p.dot(x,y-2,'#fffedb');}
            } else if(mesh==='shell'){
                p.poly([[-13,-9],[13,-9],[10,6],[0,15],[-10,6]],ink);
                p.line(-10,-8,-7,4,hot,3);p.line(10,-8,7,4,hot,3);p.line(0,6,0,12,hot);
            } else if(mesh==='needle'){
                p.line(0,-21,0,15,hot,3);p.line(-13,-3,-5,2,hot,2);p.line(13,-3,5,2,hot,2);
            } else if(mesh==='veil'){
                for(const x of [-11,-5,5,11])p.line(x,3,x*1.35,13,hot,2);
            } else {
                for(const [x,y] of [[-14,0],[14,0],[0,-13],[0,12]]) p.poly([[x-4,y],[x,y-4],[x+4,y],[x,y+4]],hot);
            }
            p.ellipse(0,-2,7,5,ink);p.rect(-4,-3,9,3,hot);p.rect(-2,-3,5,1,'#faf6ff');
        });
        if(!stamp)return false;
        const size=Math.round(e.r*3.08), bob=Math.round(Math.sin(time*5+e.ph*.2)*2);
        ctx.save();ctx.imageSmoothingEnabled=false;
        ctx.drawImage(stamp,round(e.x-size/2),round(e.y-size/2+bob),size,size);ctx.restore();return true;
    }
    window.NeonShipArt=Object.freeze({THEMES,drawInterior,drawShip,drawBoss,drawDeckGuard});
})();
