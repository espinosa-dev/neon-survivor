/* Original sprite renderer: integer geometry is rasterized once, then blitted without smoothing. */
(() => {
    'use strict';
    const cache = new Map(), flashCache = new WeakMap();
    const snapped = Math.round;
    function artPainter(ctx, size) {
        const half = size / 2;
        const rect = (x, y, w, h, color) => {
            if (!(w > 0 && h > 0)) return;
            ctx.fillStyle = color; ctx.fillRect(snapped(x + half), snapped(y + half), Math.max(1, snapped(w)), Math.max(1, snapped(h)));
        };
        const dot = (x,y,color) => rect(x,y,1,1,color);
        const poly = (pts,color) => {
            if (pts.length < 3) return;
            const top = Math.floor(Math.min(...pts.map(p=>p[1]))), bottom = Math.ceil(Math.max(...pts.map(p=>p[1])));
            for (let y = top; y < bottom; y++) {
                const cuts = [], scan = y + .5;
                for (let i=0, j=pts.length-1; i<pts.length; j=i++) {
                    const [x0,y0]=pts[j], [x1,y1]=pts[i];
                    if ((y0>scan)===(y1>scan)) continue;
                    cuts.push(x0+(scan-y0)*(x1-x0)/(y1-y0));
                }
                cuts.sort((a,b)=>a-b);
                for (let i=0;i+1<cuts.length;i+=2) {
                    const a=Math.ceil(cuts[i]-.5), b=Math.ceil(cuts[i+1]-.5);
                    rect(a,y,b-a,1,color);
                }
            }
        };
        const line = (x0,y0,x1,y1,color,width=1) => {
            x0=snapped(x0); y0=snapped(y0); x1=snapped(x1); y1=snapped(y1);
            const dx=Math.abs(x1-x0), dy=-Math.abs(y1-y0), sx=x0<x1?1:-1, sy=y0<y1?1:-1, offset=Math.floor(width/2);
            let e=dx+dy;
            for (;;) {
                rect(x0-offset,y0-offset,width,width,color);
                if (x0===x1&&y0===y1) break;
                const d=2*e; if(d>=dy){e+=dy;x0+=sx} if(d<=dx){e+=dx;y0+=sy}
            }
        };
        const ellipse = (x,y,rx,ry,color) => {
            if (!(rx>0&&ry>0)) return;
            for(let off=-Math.floor(ry);off<=ry;off++){
                const v=Math.floor(rx*Math.sqrt(Math.max(0,1-(off/ry)**2)));
                rect(x-v,y+off,v*2+1,1,color);
            }
        };
        return {rect,dot,poly,line,ellipse};
    }
    const suits = Object.freeze({
        default: { shade:'#22344b', deep:'#101a31', inset:'#375570', mid:'#6e91ad', metal:'#a9c5d9', bright:'#e9f4f9', glow:'#65f6ee', light:'#e6fff8', edge:'#298ba0', warm:'#f2b485' },
        ember: { shade:'#4a2336', deep:'#241629', inset:'#723349', mid:'#af5960', metal:'#dc927b', bright:'#ffddbb', glow:'#ffc56c', light:'#fff3cb', edge:'#b65a3c', warm:'#ffc871' },
        ion: { shade:'#303462', deep:'#151a3e', inset:'#414985', mid:'#6969a7', metal:'#aaa9e8', bright:'#e8e4ff', glow:'#9cddff', light:'#eaffff', edge:'#4d75bd', warm:'#ffb9cf' },
        void: { shade:'#503354', deep:'#261830', inset:'#653f70', mid:'#94679f', metal:'#c98fc2', bright:'#f4d1f4', glow:'#e6a1ff', light:'#fff1fa', edge:'#a759be', warm:'#ff99bb' },
        aurora: { shade:'#163f45', deep:'#10232d', inset:'#22615f', mid:'#338d79', metal:'#6ed8b2', bright:'#c5ffe1', glow:'#57ffd3', light:'#effff0', edge:'#218879', warm:'#e2cc81' },
        eclipse: { shade:'#242e4d', deep:'#121628', inset:'#344061', mid:'#50608c', metal:'#7988b7', bright:'#d9e3ff', glow:'#ff709b', light:'#fff1f4', edge:'#b64571', warm:'#f7a576' },
        'ton-darkness': { horizon:true, shade:'#21162f', deep:'#08070d', inset:'#341f4a', mid:'#492c67', metal:'#49345e', bright:'#9d7abd', glow:'#ef91ff', light:'#ffdcfb', edge:'#a248a2', warm:'#ffad72' },
        holiday: { festive:true, shade:'#462237', deep:'#1e1f31', inset:'#296246', mid:'#963244', metal:'#cf3e4c', bright:'#ff7a69', glow:'#7bffb0', light:'#fff6da', edge:'#257654', warm:'#ffd36d' },
        ally: { shade:'#4a354e', deep:'#271b37', inset:'#72506e', mid:'#a47492', metal:'#e0a7c7', bright:'#ffe1e7', glow:'#ff8db8', light:'#fff3f5', edge:'#b1588b', warm:'#ffd291' }
    });
    // Embroidered patches have a fixed accent palette and dark underlay so they stay
    // readable on white, black and mixed suit pieces at the in-game sprite scale.
    const threads = Object.freeze({
        stripe:['#542637','#d75e3d','#ffc989'],
        circuit:['#122f45','#338ca5','#9effe8'],
        stars:['#312250','#ae75df','#f3d9ff'],
        flare:['#462934','#f3973b','#fff5a8'],
        chevron:['#352e36','#bc855a','#ffe2ad'],
        nebula:['#292149','#7259be','#e78bd1'],
        hazard:['#241d26','#cd7c2d','#ffe06d']
    });
    function stitch(p,pattern,part,shift=0,boot=0) {
        const color=threads[pattern]; if(!color) return;
        const [shadow,mid,light]=color, {line,rect,poly,dot}=p;
        if(part==='boot') {
            if(pattern==='hazard') {
                rect(boot-2,16+shift,6,3,shadow);
                for(const k of [-2,1]) line(boot+k,18+shift,boot+k+1,16+shift,light);
            } else if(pattern==='stripe' || pattern==='circuit') {
                line(boot-1,17+shift,boot+2,17+shift,shadow,2);
                line(boot-1,17+shift,boot+2,17+shift,mid); dot(boot+1,17+shift,light);
            }
            return;
        }
        if(part==='helmet') {
            if(pattern==='stripe') {
                line(-3,-19,1,-16,shadow,3); line(-3,-19,1,-16,mid,2); line(-3,-19,0,-17,light);
            } else if(pattern==='circuit') {
                line(-4,-18,0,-18,shadow,2); line(0,-18,2,-16,shadow,2);
                line(-3,-18,0,-18,mid); line(0,-18,2,-16,light); dot(-4,-18,light);
            } else if(pattern==='stars') {
                rect(-2,-19,3,3,shadow); dot(-1,-18,light); dot(-4,-17,light); dot(3,-17,mid);
            } else if(pattern==='flare') {
                rect(-1,-20,2,4,shadow); line(-1,-19,1,-17,mid); dot(0,-18,light); dot(2,-17,light);
            } else if(pattern==='chevron') {
                poly([[-4,-19],[0,-17],[4,-19],[4,-17],[0,-15],[-4,-17]],shadow);
                line(-3,-18,0,-16,mid); line(0,-16,3,-18,light);
            } else if(pattern==='nebula') {
                poly([[-5,-18],[-3,-20],[-1,-20],[4,-17],[3,-16],[0,-17],[-2,-16]],shadow);
                line(-4,-18,0,-18,mid); line(0,-18,3,-17,light); dot(-3,-19,light);
            } else if(pattern==='hazard') {
                rect(-4,-19,9,3,shadow);
                for(const k of [-4,-1,2]) line(k,-17,k+1,-19,light);
            }
            return;
        }
        switch(pattern) {
        case 'stripe':
            poly([[-8,1],[5,-5],[8,-4],[7,-2],[-7,5],[-9,4]],shadow);
            line(-7,3,6,-3,mid,3); line(-7,2,6,-4,light); dot(6,-2,light);
            break;
        case 'circuit':
            for (const sign of [-1,1]) {
                const x=n=>n*sign;
                line(x(8),-4,x(6),-4,shadow,2);
                line(x(6),-4,x(6),3,shadow,2); line(x(6),3,x(3),5,shadow,2);
                line(x(8),-4,x(6),-4,light); line(x(6),-3,x(6),2,mid);
                line(x(6),2,x(3),5,light); rect(x(4)-1,4,2,2,mid); dot(x(3),5,light);
            }
            break;
        case 'stars':
            poly([[-1,-4],[2,-1],[5,1],[1,2],[-1,6],[-3,2],[-6,0],[-3,-1]],shadow);
            line(-1,-3,-1,5,mid,2); line(-5,0,4,0,mid,2);
            line(-1,-2,-1,3,light); line(-3,0,2,0,light);
            dot(-7,-3,light); dot(-6,4,mid); dot(6,-2,light); dot(6,4,light);
            break;
        case 'flare':
            for (const sign of [-1,1]) {
                poly([[9,-5],[6,-4],[3,0],[5,4],[8,5],[6,2],[5,0],[7,-2]].map(([x,y])=>[x*sign,y]),shadow);
                line(8*sign,-4,5*sign,-1,mid,2); line(5*sign,-1,6*sign,3,mid,2);
                line(7*sign,-3,5*sign,0,light); dot(7*sign,3,light);
            }
            break;
        case 'chevron':
            for(const y of [-3,1]) {
                poly([[-8,y-1],[0,y+2],[8,y-1],[8,y+1],[0,y+5],[-8,y+1]],shadow);
                line(-7,y,0,y+3,mid,2); line(0,y+3,7,y,mid,2);
                line(-7,y,0,y+3,light); line(0,y+3,7,y,light);
            }
            break;
        case 'nebula':
            poly([[-11,1],[-8,-2],[-5,0],[-3,-2],[1,-1],[4,2],[8,0],[10,3],[7,6],[4,5],[1,6],[-3,4],[-7,5],[-10,3]],shadow);
            poly([[-9,1],[-6,0],[-4,2],[-1,0],[2,2],[5,3],[8,1],[9,3],[6,5],[2,4],[-1,5],[-4,3],[-7,4]],mid);
            for(const [x,y] of [[-8,1],[-5,2],[-1,1],[0,2],[3,3],[7,3],[8,2]]) dot(x,y,light);
            break;
        case 'hazard':
            for(const [x,y] of [[-12,-1],[5,-1]]) {
                rect(x,y,7,5,shadow); rect(x,y+4,7,1,mid);
                for(const k of [0,3]) line(x+k,y+3,x+k+2,y,light);
            }
            break;
        }
    }
    function pilot(p,parts,phase) {
        let c=parts.body;
        const {poly,line,rect,ellipse,dot}=p, a=[0,2,0,-2][phase], ink='#080e1d';
        const shape=parts.shape, pattern=parts.pattern;
        if(shape==='spectre') {
            poly([[-5,-14],[5,-14],[11,-6],[13,3],[15,11],[17,20],[9,17],[7,22],[2,18],[-3,21],[-8,17],[-16,21],[-14,10],[-12,0]],ink);
            poly([[-9,-5],[-5,-9],[-6,9],[-8,16],[-14,19],[-11,7]],c.inset);
            poly([[5,-10],[10,-5],[12,7],[15,17],[10,15],[7,18],[7,9]],c.mid);
            line(-11,5,-14,18,c.edge); line(11,3,14,15,c.bright);
        }
        if(shape==='scout') for(const x of [-1,1]) {
            const fin=[ [11,-7],[19,-13],[18,-4],[15,3],[11,7] ].map(([a,b])=>[a*x,b]);
            poly(fin,ink); line(12*x,-5,18*x,-11,c.metal,2); line(13*x,3,16*x,-4,c.glow);
        }
        // Jet pack, twin valves and the deep contrast at the shoulder joints.
        poly([[-15,-4],[-14,-9],[-8,-13],[8,-13],[14,-8],[15,5],[12,11],[-12,11],[-15,7]],ink);
        for(const x of [-14,10]){
            rect(x,-6,4,13,c.deep); rect(x+1,-7,3,12,c.inset); rect(x+1,-6,1,8,c.metal);
            rect(x,4,4,2,c.edge); rect(x+1,6,2,3,c.glow); dot(x+1,5,c.light);
        }
        // Separate articulated calves, layered boots, and toes.
        c=parts.boots;
        for(const [x,shift] of [[-8,a],[3,-a]]){
            poly([[x-1,4],[x+5,4],[x+6,10+shift],[x+4,15+shift],[x+6,18+shift],[x+6,20+shift],[x-3,20+shift],[x-4,17+shift],[x-1,13+shift]],ink);
            poly([[x,7],[x+4,7],[x+4,12+shift],[x+2,15+shift],[x-1,15+shift],[x-2,12+shift]],c.shade);
            rect(x-1,11+shift,5,4,c.mid); rect(x,11+shift,3,1,c.metal);
            if(shape==='bulwark') {
                poly([[x-4,14+shift],[x+5,14+shift],[x+8,18+shift],[x+7,22+shift],[x-5,22+shift],[x-6,19+shift]],ink);
                rect(x-4,17+shift,10,4,c.mid); rect(x-4,20+shift,10,1,c.edge);
            }
            rect(x-2,16+shift,6,3,c.inset); rect(x-2,16+shift,4,1,c.metal); rect(x-2,19+shift,7,1,c.edge); dot(x+3,17+shift,c.glow);
            stitch(p,pattern,'boot',shift,x);
        }
        c=parts.body;
        poly([[-9,-9],[-13,-5],[-14,2],[-12,8],[-8,10],[-5,5],[4,5],[8,9],[13,7],[14,2],[13,-6],[8,-10]],ink);
        poly([[-9,-7],[-12,-5],[-12,2],[-10,7],[-7,6],[-5,1],[-5,-6]],c.shade);
        poly([[9,-8],[12,-5],[12,2],[11,7],[8,7],[6,2],[6,-6]],c.mid);
        line(-11,-5,-9,-7,c.metal); line(-12,-2,-10,-2,c.metal); line(8,-6,11,-4,c.bright);
        rect(-12,3,4,2,c.inset); rect(-11,5,2,2,c.metal); rect(9,3,3,2,c.shade);
        poly([[-8,-9],[8,-9],[9,-4],[7,4],[4,9],[-5,9],[-8,5],[-10,-4]],ink);
        poly([[-7,-8],[7,-8],[8,-4],[6,4],[3,7],[-4,7],[-7,3],[-8,-3]],c.shade);
        poly([[-6,-7],[6,-7],[7,-4],[5,1],[2,4],[-4,3],[-7,-1]],c.metal);
        poly([[-6,-7],[6,-7],[7,-4],[5,-2],[0,0],[-5,-2]],c.bright);
        line(-5,1,-1,4,c.inset); line(5,0,2,4,c.mid); rect(-5,6,10,2,c.mid); rect(-3,6,6,1,c.bright);
        rect(-3,-1,6,4,c.deep); rect(-2,-1,4,2,c.edge); rect(-1,0,2,1,c.glow); dot(1,-1,c.light);
        dot(-6,1,c.warm); dot(5,1,c.warm); dot(-2,7,c.deep); dot(2,7,c.deep);
        if(shape==='bulwark') for(const x of [-1,1]) {
            poly([[8,-8],[13,-10],[18,-6],[18,1],[15,5],[11,4],[8,0]].map(([a,b])=>[a*x,b]),ink);
            poly([[10,-7],[13,-8],[16,-6],[16,0],[14,2],[11,1]].map(([a,b])=>[a*x,b]),c.mid);
            line(11*x,-6,14*x,-7,c.bright,2); dot(15*x,-1,c.glow);
        }
        stitch(p,pattern,'body');
        if(c.festive){
            rect(-7,4,14,2,'#28334a'); rect(-2,4,4,3,c.warm); rect(-1,5,2,1,'#543b3d');
            poly([[0,-5],[-4,1],[-2,1],[-5,4],[5,4],[2,1],[4,1]],'#4aa575');
            dot(0,-5,c.warm); dot(-2,2,c.light); dot(2,1,c.warm); dot(1,3,c.light);
        }
        if (c.horizon) {
            ellipse(0,0,6,3,c.edge); ellipse(0,0,4,3,c.deep);
            line(-7,1,-3,0,c.warm); line(3,0,7,-1,c.glow); dot(4,-2,c.light);
        }
        c=parts.helmet;
        if(shape==='scout') {
            poly([[-10,-14],[-16,-19],[-18,-23],[-12,-22],[-7,-18],[7,-18],[12,-22],[18,-23],[16,-19],[10,-14]],ink);
            for(const x of [-1,1]) {line(16*x,-22,9*x,-17,c.metal,2);dot(15*x,-21,c.glow);}
        }
        if(shape==='spectre') {
            poly([[-15,-8],[-15,-15],[-9,-21],[-3,-24],[3,-24],[9,-21],[15,-15],[15,-8],[10,-4],[-10,-4]],ink);
            poly([[-14,-9],[-14,-15],[-9,-20],[-2,-23],[4,-23],[11,-18],[13,-12],[10,-5],[9,-12],[4,-19],[-4,-20],[-10,-14],[-10,-6]],c.inset);
            line(-13,-15,-6,-21,c.bright);line(8,-20,13,-15,c.mid);
        }
        // Faceted helmet: largest highlights are turned toward the upper left.
        poly([[-12,-14],[-9,-19],[-6,-22],[5,-22],[10,-19],[12,-15],[12,-9],[9,-5],[4,-3],[-5,-3],[-10,-6],[-12,-9]],ink);
        poly([[-10,-14],[-7,-19],[-4,-21],[4,-21],[9,-18],[11,-14],[10,-9],[7,-6],[4,-5],[-4,-5],[-9,-7],[-11,-11]],c.shade);
        poly([[-10,-14],[-7,-19],[-4,-21],[4,-21],[9,-18],[10,-14],[6,-11],[-8,-11]],c.metal);
        poly([[-8,-17],[-4,-20],[4,-20],[7,-18],[5,-17],[-3,-17],[-6,-14],[-9,-14]],c.bright);
        poly([[6,-18],[9,-16],[11,-14],[10,-11],[8,-10],[5,-12]],c.mid);
        if(c.festive){
            poly([[-12,-17],[-9,-22],[-4,-27],[1,-28],[7,-26],[12,-22],[15,-21],[16,-17],[11,-16],[7,-18],[-11,-14]],ink);
            poly([[-10,-18],[-7,-23],[-3,-26],[1,-27],[6,-25],[9,-22],[12,-21],[11,-18],[6,-20],[-1,-17]],c.metal);
            line(-7,-22,0,-26,c.bright,2); line(3,-26,8,-23,c.mid);
            poly([[-11,-17],[-7,-19],[1,-20],[7,-20],[9,-17],[7,-15],[-1,-16],[-10,-14],[-12,-15]],'#e3d8c6');
            line(-10,-16,-2,-18,c.light,2); line(-1,-18,6,-19,c.light,2);
            ellipse(14,-19,3,3,ink); ellipse(14,-19,2,2,'#e3d8c6'); dot(13,-20,c.light);
        }
        if (!c.festive) stitch(p,pattern,'helmet');
        if (c.horizon) {
            line(-9,-17,-5,-22,c.edge,2); line(5,-22,10,-16,c.mid,2);
            dot(-10,-16,c.warm); dot(10,-16,c.glow);
        }
        c=parts.visor;
        poly([[-10,-13],[-7,-15],[5,-15],[10,-13],[10,-10],[8,-8],[-6,-8],[-10,-10]],c.deep);
        poly([[-9,-12],[-7,-14],[6,-14],[9,-12],[8,-10],[-6,-10],[-9,-11]],c.edge);
        line(-7,-12,6,-12,c.glow); line(-6,-13,1,-13,c.light); rect(4,-11,3,1,c.mid);
        rect(-10,-9,2,2,c.inset); rect(8,-10,2,2,c.metal); dot(8,-9,c.glow);
        c=parts.helmet;
        line(-6,-7,-3,-5,c.mid); line(5,-6,8,-8,c.metal);
        dot(-7,-18,c.light); dot(5,-20,c.edge); dot(-8,-5,c.warm); dot(-6,-4,c.shade); dot(5,-6,c.warm);
    }
    // Flight models have unique machinery, helmet silhouettes and proportions.
    // 54px painter leaves room for antennas, wings and the powered boot cycle.
    const blend = (hex, target, amount) => {
        const a = parseInt(hex.slice(1),16), b = parseInt(target.slice(1),16);
        const channels = [16,8,0].map(shift => Math.round(((a>>>shift)&255)*(1-amount)+((b>>>shift)&255)*amount));
        return '#' + channels.map(n=>n.toString(16).padStart(2,'0')).join('');
    };
    function classPalette(hex, glow) {
        return { ink:'#0a1020', shadow:blend(hex,'#12182c',.76), shade:blend(hex,'#202947',.48), shell:hex,
            light:blend(hex,'#f3f8ff',.53), glow, white:'#f6ffff' };
    }
    function classPlate(p, points, fill, ink) {
        p.poly(points, fill);
        for(let i=0;i<points.length;i++){
            const [x,y]=points[i], [xx,yy]=points[(i+1)%points.length];
            p.line(x,y,xx,yy,ink);
        }
    }
    function paintBadge(p, pattern, c, x=0, y=4) {
        if(pattern==='base') return;
        const {rect,poly,line,dot}=p, a=c.glow, l=c.white, d=c.ink;
        const trace = (points,color=a,width=1) => {
            for(let i=1;i<points.length;i++) line(x+points[i-1][0],y+points[i-1][1],x+points[i][0],y+points[i][1],color,width);
        };
        rect(x-6,y-4,13,9,d); rect(x-5,y-3,11,7,c.shadow);
        if(pattern==='bloom') {
            p.ellipse(x,y,2,3,a); p.ellipse(x,y,4,1,a); dot(x,y,l);
            for(const q of [-1,1]) dot(x+q*3,y+1,c.light);
        } else if(pattern==='pulsewave') trace([[-5,0],[-2,0],[-1,-3],[0,2],[2,-1],[5,-1]],l);
        else if(pattern==='droplets') {
            for(const q of [-3,0,3]) poly([[x+q,y-3],[x+q+1,y],[x+q+1,y+2],[x+q-1,y+2],[x+q-1,y]],q? a:l);
        } else if(pattern==='checker') {
            for(let row=0;row<2;row++) for(let col=0;col<4;col++) rect(x-4+col*2,y-2+2*row,2,2,(row+col)%2 ? d:l);
        } else if(pattern==='stripes') {
            for(const q of [-4,0,4]) trace([[q-1,2],[q+1,-2]],a,2);
        } else if(pattern==='plate') {
            poly([[x-4,y-2],[x+4,y-2],[x+3,y+1],[x,y+3],[x-3,y+1]],a);
            rect(x-1,y-1,3,2,l); dot(x-3,y-1,d); dot(x+3,y-1,d);
        } else if(pattern==='racer') {
            for(const q of [-1,1]) trace([[-4,q-1],[0,q-2],[4,q+1]],q>0 ? l:a);
        } else if(pattern==='arrow') {
            trace([[-4,2],[0,-3],[4,2]],a,2); dot(x,y-2,l);
        } else if(pattern==='signal') {
            for (const [q,h] of [[-4,1],[-1,3],[2,5],[4,6]]) rect(x+q,y+2-h,1,h,q===4 ? l:a);
        } else if(pattern==='reticle') {
            p.ellipse(x,y,3,2,a); rect(x-1,y-1,3,3,d); dot(x,y,l);
            trace([[-5,0],[-2,0]]); trace([[2,0],[5,0]]); dot(x,y-3,l); dot(x,y+3,l);
        } else if(pattern==='runes') {
            trace([[-4,2],[-4,-2],[-2,0],[-1,-2],[-1,2]],l);
            trace([[1,2],[2,-2],[4,2]],a);
        } else if(pattern==='bandolier') {
            trace([[-5,2],[5,-2]],c.shell,2);
            for(const q of [-3,0,3]) rect(x+q,y-Math.sign(q)-2,2,3,l);
        }
    }
    function auroraModel(p,parts,phase,shape,pattern) {
        const c=parts.body;
        const {ellipse,poly,line,rect,dot}=p, {ink,shadow,shade,shell,light,glow,white}=c;
        const drift=[0,1,0,-1][phase], arm=(s,points,fill)=>classPlate(p,points.map(([x,y])=>[x*s,y]),fill,ink);
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            if(shape==='halo') {
                const segments=[[-21,-9],[-21,-15],[-16,-21],[-8,-24],[8,-24],[16,-21],[21,-15],[21,-9]];
                for(let i=1;i<segments.length;i++){
                    const [x,y]=segments[i-1],[xx,yy]=segments[i];
                    line(x,y,xx,yy,ink,4); line(x,y,xx,yy,i<4?shade:shell,2);
                }
                line(-16,-21,-8,-24,light,2); line(8,-24,16,-21,glow,2);
                for(const s of [-1,1]){ rect(s*21-1,-11,3,4,ink); dot(s*21,-10,white); }
            }
        }
        if(shape==='wings') for(const s of [-1,1]){
            arm(s,[[8,-1],[22,-11],[23,-7],[20,4],[12,12],[8,9]],shade);
            line(s*12,4,s*21,-7,shell,2); dot(s*21,-6,white);
        }
        // External translucent medical cylinders and a short exosuit frame.
        for(const s of [-1,1]) {
            arm(s,[[10,-8],[16,-6],[19,-2],[18,10],[14,14],[10,10]],shadow);
            ellipse(s*15,2,4,9,ink); ellipse(s*15,0,3,7,shade);
            line(s*15,-4,s*15,5,glow,3); line(s*14,-3,s*14,2,light);
            rect(s*15-2,7,4,2,shell); dot(s*15,10,white);
            {
                const {ink,shadow,shade,shell,light,glow,white}=parts.boots;
                const py=drift*s;
                arm(s,[[2,6],[9,9],[9,14+py],[12,18+py],[10,21+py],[4,21+py],[3,15+py]],shadow);
                line(s*6,12+py,s*9,19+py,shell,2); line(s*4,20+py,s*10,20+py,glow);
            }
        }
        classPlate(p,[[-9,-7],[10,-7],[12,0],[8,11],[0,14],[-8,10],[-12,0]],shade,ink);
        poly([[-8,-5],[8,-5],[9,0],[7,5],[-5,8],[-9,2]],shell); line(-8,0,-4,4,light);
        rect(-3,4,7,3,shadow); rect(0,2,1,6,white); rect(-2,4,5,1,white);
        paintBadge(p,pattern,c,0,6);
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            ellipse(0,-13,13,12,ink); ellipse(0,-13,11,10,shell); ellipse(1,-12,9,8,shade);
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.visor;
            ellipse(0,-12,10,6,shadow); ellipse(0,-12,8,4,glow);
            line(-6,-14,2,-14,white,2); line(3,-11,7,-11,shade,2); dot(-7,-15,white);
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            line(-9,-17,-5,-20,light,2); line(5,-20,9,-18,shell);
            rect(-12,-9,3,4,ink); rect(9,-9,3,4,ink); dot(-11,-9,glow); dot(10,-9,glow);
        }
    }
    function bastionModel(p,parts,phase,shape,pattern) {
        const c=parts.body;
        const {poly,line,rect,dot}=p, {ink,shadow,shade,shell,light,glow,white}=c, shift=[0,1,0,-1][phase];
        for(const s of [-1,1]){
            const py=shift*s, side=points=>points.map(([x,y])=>[s*x,y]);
            if(shape==='tower') {
                classPlate(p,side([[15,-18],[22,-19],[24,-12],[24,12],[19,19],[15,11]]),shade,ink);
                line(s*22,-14,s*22,10,shell,2); line(s*20,-13,s*20,11,shadow,2);
                for(const y of [-12,0,12]) dot(s*22,y,glow);
            }
            {
                const {ink,shadow,shade,shell,light,glow,white}=parts.boots;
                if(shape==='crawler') {
                    classPlate(p,side([[3,11],[16,10],[20,14],[20,22],[16,24],[4,24],[2,18]]),shadow,ink);
                    line(s*6,22,s*17,22,shell,2); for(const x of [6,10,14,18])dot(s*x,22,light);
                }
            }
            classPlate(p,side([[9,-8],[16,-12],[21,-7],[20,3],[15,9],[11,8],[9,2]]),shade,ink);
            poly(side([[11,-6],[16,-10],[19,-7],[18,-2],[11,0]]),shell);
            line(s*12,-6,s*17,-8,light,2); rect(s*16-1,2,3,4,shadow); dot(s*16,3,glow);
            {
                const {ink,shadow,shade,shell,light,glow,white}=parts.boots;
                classPlate(p,side([[2,7],[10,7],[12,14+py],[15,17+py],[15,23+py],[4,23+py],[3,18+py]]),shade,ink);
                line(s*5,14+py,s*10,14+py,shell,2); line(s*5,20+py,s*12,20+py,light,2);
                dot(s*12,18+py,glow);
            }
        }
        classPlate(p,[[-10,-10],[10,-10],[13,-4],[11,6],[7,13],[-7,13],[-11,7],[-13,-5]],shell,ink);
        poly([[-9,-4],[9,-4],[9,4],[5,10],[-5,10],[-9,4]],shade);
        rect(-7,1,14,2,shadow); rect(-4,1,8,1,glow); line(-9,6,-6,8,light);
        paintBadge(p,pattern,c,0,5);
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            classPlate(p,[[-10,-23],[10,-23],[14,-19],[14,-8],[9,-3],[-9,-3],[-14,-8],[-14,-19]],shadow,ink);
            classPlate(p,[[-9,-22],[9,-22],[12,-18],[12,-8],[8,-5],[-8,-5],[-12,-8],[-12,-18]],shell,ink);
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.visor;
            rect(-9,-19,18,3,light); rect(-11,-15,22,7,shadow); rect(-8,-14,16,3,glow);
            rect(-7,-13,14,1,white); rect(-2,-15,4,5,shade);
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            dot(-10,-17,white); dot(10,-17,white);
        }
    }
    function vectorModel(p,parts,phase,shape,pattern) {
        const c=parts.body;
        const {poly,line,rect,dot}=p, {ink,shadow,shade,shell,light,glow,white}=c, shift=[0,2,0,-2][phase];
        for(const s of [-1,1]){
            const py=shift*s, side=points=>points.map(([x,y])=>[x*s,y]);
            if(shape==='needles') {
                classPlate(p,side([[11,-8],[24,-22],[22,-5],[19,2],[14,3]]),shell,ink);
                line(s*15,-5,s*23,-19,light,2); dot(s*22,-20,white);
            }
            classPlate(p,side([[4,-8],[17,-12],[23,-2],[25,7],[16,8],[7,3]]),shade,ink);
            poly(side([[7,-6],[16,-10],[20,-3],[23,5],[16,6],[9,0]]),shell);
            line(s*10,-6,s*18,-6,light,2); line(s*17,4,s*23,6,glow,2);
            {
                const {ink,shadow,shade,shell,light,glow,white}=parts.boots;
                classPlate(p,side([[2,5],[7,6],[8,12+py],[10,18+py],[7,22+py],[4,20+py],[2,12+py]]),shadow,ink);
                line(s*5,9+py,s*7,16+py,shell,2);
                line(s*6,17+py,s*7,20+py,glow,2); dot(s*7,20+py,white);
            }
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            if(shape==='fin'){
                classPlate(p,[[-3,-18],[3,-25],[7,-24],[7,-12],[3,-6],[-2,-7]],shade,ink);
                line(3,-23,4,-18,light,2); dot(4,-22,white);
            }
        }
        classPlate(p,[[-8,-7],[8,-7],[10,-1],[6,9],[0,14],[-6,9],[-10,-1]],shadow,ink);
        poly([[-7,-6],[7,-6],[8,-1],[3,9],[-3,9],[-8,-1]],shell);
        line(-6,-3,-1,6,light,2); line(6,-2,2,6,shade,2);
        rect(-2,2,4,3,ink); rect(-1,2,2,2,glow);
        paintBadge(p,pattern,c,0,4);
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            classPlate(p,[[0,-23],[6,-19],[10,-12],[9,-7],[4,-3],[-4,-3],[-9,-7],[-10,-12],[-6,-19]],shell,ink);
            poly([[0,-21],[5,-17],[7,-11],[3,-6],[-3,-6],[-7,-11],[-5,-17]],shade);
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.visor;
            poly([[-7,-12],[0,-10],[7,-12],[6,-8],[0,-5],[-6,-8]],shadow);
            line(-6,-10,0,-8,glow,2); line(0,-8,6,-10,glow,2);
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            line(0,-20,-4,-16,light,2); dot(-3,-9,white);
        }
    }
    function harpoonModel(p,parts,phase,shape,pattern) {
        const c=parts.body;
        const {poly,line,rect,dot}=p, {ink,shadow,shade,shell,light,glow,white}=c, shift=[0,1,0,-1][phase];
        // Bare left shoulder and exposed asymmetric right rail pack.
        classPlate(p,[[-9,-7],[-17,-9],[-21,-4],[-20,7],[-15,11],[-9,6]],shadow,ink);
        line(-18,-5,-15,-7,light,2); line(-18,1,-17,6,shell,2); rect(-17,5,3,2,glow);
        classPlate(p,[[9,-18],[16,-21],[21,-19],[22,-12],[20,10],[16,14],[11,13],[10,5]],shade,ink);
        if(shape==='antenna') {
            line(16,-17,19,-26,ink,3); line(16,-17,19,-26,glow);
            line(11,-12,10,-22,ink,2); dot(19,-26,white); dot(10,-22,glow);
        }
        if(shape==='bayonet') {
            classPlate(p,[[17,-18],[24,-19],[25,-13],[22,-3],[20,6],[16,11],[17,0]],light,ink);
            line(23,-17,21,-9,glow,2); line(20,-4,18,6,shade,2);
        }
        line(13,-16,12,11,shadow,3); line(18,-16,17,7,light,2);
        for(const y of [-11,-4,3]) rect(14,y,4,2,y===-4 ? white:glow);
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.boots;
            for(const [x,py] of [[-7,shift],[4,-shift]]) {
                classPlate(p,[[x-2,6],[x+4,6],[x+4,14],[x+6,21+py],[x-1,23+py],[x-4,18+py]],shade,ink);
                line(x,13,x-1,19+py,shell,2); dot(x+3,19+py,glow);
            }
        }
        classPlate(p,[[-8,-7],[8,-8],[11,-4],[8,7],[3,14],[-6,11],[-10,1]],shade,ink);
        poly([[-7,-5],[7,-7],[8,-3],[5,6],[-5,7],[-8,0]],shell);
        line(-6,-3,4,-5,light,2); line(7,0,5,6,shadow,2);
        paintBadge(p,pattern,c,-1,5);
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.helmet;
            classPlate(p,[[-7,-23],[6,-22],[10,-18],[10,-7],[6,-4],[-6,-4],[-12,-9],[-11,-18]],shell,ink);
            poly([[-8,-21],[5,-20],[7,-18],[2,-15],[-10,-14],[-9,-18]],light); rect(6,-17,4,9,shade);
        }
        {
            const {ink,shadow,shade,shell,light,glow,white}=parts.visor;
            poly([[-11,-12],[-7,-16],[7,-15],[8,-10],[4,-7],[-7,-7],[-11,-9]],shadow);
            line(-8,-12,5,-12,glow,2); rect(-5,-13,4,3,white); dot(6,-13,shell);
        }
    }
    const modelByClass = Object.freeze({ aurora: auroraModel, bastion: bastionModel, vector: vectorModel, harpoon: harpoonModel });

    function makeCanvas(size) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        return canvas;
    }
    function bake(key, size, layout) {
        if(cache.has(key)) return cache.get(key);
        const canvas=makeCanvas(size), ctx=canvas.getContext('2d');
        if(!ctx) return null;
        layout(artPainter(ctx,size));
        cache.set(key,canvas);
        if(cache.size>480)cache.delete(cache.keys().next().value);
        return canvas;
    }
    function flashMask(source) {
        if(flashCache.has(source)) return flashCache.get(source);
        const mask=makeCanvas(source.width), ctx=mask.getContext('2d');
        if (!ctx) return source;
        ctx.drawImage(source,0,0); ctx.globalCompositeOperation='source-in'; ctx.fillStyle='#fff3f0'; ctx.fillRect(0,0,source.width,source.height);
        flashCache.set(source,mask); return mask;
    }
    function blit(ctx, sprite, x, y, size, {flip=false,flash=false,bob=0}={}) {
        if(!sprite || typeof ctx.drawImage!=='function') return false;
        ctx.save(); ctx.translate(Math.round(x),Math.round(y+bob)); if(flip)ctx.scale(-1,1);
        ctx.imageSmoothingEnabled=false;
        const side=Math.round(size), pos=-Math.floor(side/2);
        ctx.drawImage(sprite,pos,pos,side,side);
        if(flash){ctx.globalAlpha*=.48; ctx.drawImage(flashMask(sprite),pos,pos,side,side);}
        ctx.restore(); return true;
    }
    function drawPilot(ctx, x, y, look='default', time=0, opts={}) {
        const catalog=window.NeonSuits;
        const phase=opts.moving?Math.floor(Math.max(0,time)*13)%4:0;
        const id=typeof opts.pilotClass==='string'?opts.pilotClass:'explorer';
        if (Object.hasOwn(modelByClass,id) && catalog?.pilotLooks?.[id]) {
            const fit=catalog.normalizePilotLook(id,opts.pilotLook);
            const colors=catalog.pilotLooks[id].colors, model=modelByClass[id];
            const parts=['helmet','body','boots','visor'];
            const key=['class',id,...parts.map(piece=>fit[piece]),fit.pattern,fit.shape,phase].join(':');
            const portrait=bake(key,54,p=>{
                const palettes=Object.fromEntries(parts.map(piece=>{
                    const hue=colors[fit[piece]];
                    return [piece,classPalette(hue.hex,hue.accent)];
                }));
                model(p,palettes,phase,fit.shape,fit.pattern);
            });
            return blit(ctx,portrait,x,y,(opts.size||45)*54/48,opts);
        }
        const mix=look==='ally'?{helmet:'ally',body:'ally',boots:'ally',visor:'ally',pattern:'none',shape:'standard'}
            :catalog?.normalize(look,typeof look==='string'?look:'default')
                ||{helmet:'default',body:'default',boots:'default',visor:'default',pattern:'none',shape:'standard'};
        const {helmet,body,boots,visor,pattern,shape}=mix;
        const key=[helmet,body,boots,visor,pattern,shape,phase].join(':');
        const parts={helmet:suits[helmet],body:suits[body],boots:suits[boots],visor:suits[visor],pattern,shape};
        return blit(ctx,bake('pilot:'+key,helmet==='holiday'?56:48,p=>pilot(p,parts,phase)),x,y,(opts.size||45)*(helmet==='holiday'?56/48:1),opts);
    }
    function drawMob(ctx,key,x,y,size,opts={}) {
        const fn=window.NeonMobArt?.[key]; if(typeof fn!=='function')return false;
        return blit(ctx,bake('mob:'+key,48,fn),x,y,size,opts);
    }
    function drawBoss(ctx,key,x,y,size,opts={}) {
        const fn=window.NeonBossArt?.[key]; if(typeof fn!=='function')return false;
        return blit(ctx,bake('boss:'+key,96,fn),x,y,size,opts);
    }
    window.NeonSpriteArt=Object.freeze({drawPilot,drawMob,drawBoss,artPainter});
})();
