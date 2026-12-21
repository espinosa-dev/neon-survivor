/* Original sprite renderer: integer geometry is rasterized once, then blitted without smoothing. */
(() => {
    'use strict';
    const cache = new Map(), flashCache = new WeakMap();
    const snapped = Math.round;
    function artPainter(ctx, size, trackArmor = false) {
        const half = size / 2, paint = trackArmor ? new Array(size * size) : null;
        const rect = (x, y, w, h, color) => {
            if (!(w > 0 && h > 0)) return;
            const px=snapped(x+half), py=snapped(y+half), ww=Math.max(1,snapped(w)), hh=Math.max(1,snapped(h));
            ctx.fillStyle=color; ctx.fillRect(px,py,ww,hh);
            if(paint) for(let j=Math.max(0,py);j<Math.min(size,py+hh);j++)
                for(let i=Math.max(0,px);i<Math.min(size,px+ww);i++) paint[j*size+i]=color;
        };
        // Work from the already-rasterized armor, so transparent cutouts and
        // lighting never get painted over and every silhouette is unchanged.
        const neighboring=(x,y)=>x>=0&&y>=0&&x<size&&y<size?paint?.[y*size+x]:undefined;
        const armor=(stroke)=>{
            if(!paint)return;
            for(let y=0;y<size;y++) {
                let x=0;
                while(x<size) {
                    const get=i=>paint[y*size+i]&&stroke(i-half,y-half,paint[y*size+i],i,y);
                    const shade=get(x);
                    if(!shade){x++;continue;}
                    let end=x+1;while(end<size&&get(end)===shade)end++;
                    ctx.fillStyle=shade;ctx.fillRect(x,y,end-x,1);x=end;
                }
            }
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
        const stencil = draw => {
            if(!paint)return;
            const marks=new Array(size*size), brush={fillStyle:'',
                fillRect(x,y,w,h){
                    for(let j=Math.max(0,y);j<Math.min(size,y+h);j++)
                        for(let i=Math.max(0,x);i<Math.min(size,x+w);i++) marks[j*size+i]=this.fillStyle;
                }
            };
            draw(artPainter(brush,size));
            armor((x,y)=>marks[(y+half)*size+x+half]);
        };
        return {rect,dot,poly,line,ellipse,armor,stencil,neighboring};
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
    // New silhouettes are structural silhouettes, not recolors. Shoulder and
    // boot sets are mirrored unless the piece is equipment on one side.
    const extraForms=Object.freeze({
        pathfinder:{helmet:[[[6,-24],[13,-25],[17,-20],[14,-12],[10,-15]]],body:[[[9,-8],[20,-13],[24,-7],[22,4],[12,10]]],boots:[[[3,12],[9,12],[14,20],[13,24],[4,24]]]},
        sentinel:{helmet:[[[7,-22],[14,-27],[19,-22],[16,-6],[10,-7]]],body:[[[10,-9],[21,-8],[25,-3],[25,10],[14,13],[10,7]]],boots:[[[2,15],[11,14],[16,18],[15,24],[3,24]]]},
        diver:{helmet:[[[5,-24],[13,-24],[18,-18],[18,-9],[13,-4],[8,-9]]],body:[[[12,-9],[19,-13],[23,-10],[24,3],[21,12],[15,9]]],boots:[[[2,15],[9,14],[18,23],[16,26],[4,23]]]},
        nomad:{helmet:[[[3,-22],[5,-28],[10,-28],[15,-24],[11,-17]]],body:[[[10,-8],[20,-5],[22,3],[25,14],[13,19],[8,11]]],boots:[[[4,14],[10,15],[13,19],[14,26],[8,23],[4,24]]]},
        comet:{helmet:[[[8,-20],[19,-27],[22,-26],[17,-15],[12,-9]]],body:[[[8,-7],[18,-13],[26,-20],[24,-7],[18,8],[12,9]]],boots:[[[3,14],[9,13],[13,18],[11,26],[7,22]]]},
        triage:{helmet:[[[9,-21],[16,-21],[19,-17],[19,-9],[15,-6],[10,-8]]],body:[[[11,-7],[19,-10],[25,-4],[25,5],[19,12],[11,9]]],boots:[[[4,15],[9,15],[15,20],[14,23],[5,24]]]},
        seraph:{helmet:[[[8,-20],[14,-27],[18,-25],[16,-19],[12,-16]]],body:[[[9,1],[21,-12],[27,-19],[26,-8],[22,1],[15,9],[10,11]]],boots:[[[4,15],[10,15],[15,21],[14,23],[8,25]]]},
        sanctuary:{helmet:[[[8,-23],[15,-24],[21,-17],[23,-8],[20,-5],[16,-13],[13,-16],[9,-19]]],body:[[[14,-4],[25,-5],[27,2],[24,14],[18,19],[12,11]]],boots:[[[4,17],[12,16],[15,21],[13,25],[4,24]]]},
        dronebay:{helmet:[[[7,-19],[11,-26],[14,-27],[17,-25],[12,-17]]],body:[[[13,-4],[20,-10],[24,-11],[27,-6],[27,9],[23,13],[19,9],[19,3],[12,10]]],boots:[[[4,14],[9,15],[12,21],[10,27],[7,24]]]},
        lighthouse:{helmet:[[[3,-19],[3,-26],[7,-28],[11,-26],[10,-21],[13,-17]]],body:[[[11,-4],[18,-13],[24,-13],[26,-11],[24,-7],[20,-7],[17,0],[21,3],[20,12],[14,10]]],boots:[[[5,15],[12,18],[13,23],[8,27],[5,24]]]},
        citadel:{helmet:[[[8,-20],[11,-26],[17,-26],[17,-20],[13,-16]]],body:[[[13,-11],[23,-15],[26,-10],[26,7],[20,14],[14,10]]],boots:[[[3,16],[13,15],[19,18],[19,24],[5,25]]]},
        rampart:{helmet:[[[7,-19],[10,-23],[17,-23],[20,-17],[17,-9],[11,-9]]],body:[[[15,-6],[22,-9],[27,-4],[26,12],[20,21],[13,15]]],boots:[[[4,17],[14,17],[18,23],[14,26],[5,24]]]},
        siege:{helmet:[[[11,-20],[15,-26],[18,-24],[16,-18],[13,-14]]],body:[[[13,-8],[15,-17],[22,-21],[27,-18],[27,-14],[24,-10],[23,5],[16,13]]],boots:[[[4,16],[15,15],[19,20],[19,26],[6,26]]]},
        colossus:{helmet:[[[5,-20],[12,-27],[16,-27],[18,-22],[15,-18]]],body:[[[10,-7],[18,-15],[24,-13],[28,-7],[27,3],[21,10],[17,14],[11,8]]],boots:[[[3,13],[14,13],[19,17],[22,22],[22,27],[5,27]]]},
        fortress:{helmet:[[[7,-20],[9,-28],[14,-28],[17,-21],[14,-16]]],body:[[[13,-8],[17,-19],[25,-18],[27,-12],[26,13],[20,18],[16,14]]],boots:[[[4,14],[15,16],[22,22],[22,26],[13,26],[8,24],[3,25]]]},
        dart:{helmet:[[[4,-19],[7,-24],[12,-26],[13,-22],[9,-16]]],body:[[[13,-6],[22,-8],[27,-5],[27,-2],[25,5],[17,9],[13,3]]],boots:[[[5,13],[9,13],[12,17],[13,25],[8,23]]]},
        swept:{helmet:[[[5,-19],[11,-26],[14,-26],[15,-21],[11,-16]]],body:[[[11,-4],[19,-8],[27,-17],[27,-5],[24,2],[26,9],[17,12],[10,7]]],boots:[[[4,14],[11,14],[13,18],[12,22],[8,25]]]},
        stinger:{helmet:[[[4,-21],[3,-27],[6,-28],[9,-23],[10,-17]]],body:[[[9,-2],[16,-3],[22,0],[26,7],[23,10],[15,8]]],boots:[[[2,14],[7,13],[13,18],[11,26],[8,28],[7,22]]]},
        razor:{helmet:[[[7,-18],[14,-25],[17,-24],[16,-20],[10,-13]]],body:[[[12,-6],[21,-11],[28,-12],[27,-3],[20,3],[26,8],[21,13],[13,6]]],boots:[[[4,14],[10,14],[16,21],[13,24],[8,21]]]},
        afterburner:{helmet:[[[5,-19],[11,-23],[15,-23],[18,-19],[11,-16]]],body:[[[12,-8],[17,-13],[24,-12],[27,-6],[25,5],[25,11],[21,15],[16,10],[14,6]]],boots:[[[4,12],[10,12],[14,15],[13,24],[10,27],[6,23]]]},
        marksman:{single:true,helmet:[[[7,-21],[12,-27],[16,-27],[19,-24],[11,-18]]],body:[[[13,-11],[23,-11],[24,-6],[24,14],[17,17],[11,10]],[[-13,-11],[-22,-12],[-24,-8],[-23,3],[-17,8],[-12,6]]],boots:[[[5,13],[12,15],[14,22],[11,24],[6,22]]]},
        lancer:{single:true,helmet:[[[4,-21],[12,-27],[17,-27],[14,-22],[10,-18]]],body:[[[15,-9],[22,-24],[25,-28],[26,-24],[26,-10],[24,11],[17,14],[13,8]],[[-10,-6],[-22,-6],[-25,3],[-22,10],[-14,13]]],boots:[[[4,15],[12,17],[15,24],[10,24],[5,21]]]},
        warden:{single:true,helmet:[[[7,-20],[13,-25],[20,-25],[20,-19],[15,-16],[9,-17]]],body:[[[-10,-7],[-15,-16],[-24,-17],[-27,-10],[-26,13],[-20,18],[-13,12]],[[15,-10],[24,-15],[26,-7],[24,11],[18,17],[14,11]]],boots:[[[3,15],[11,14],[15,20],[13,25],[4,24]],[[-4,15],[-12,13],[-17,20],[-14,25],[-5,24]]]},
        crossrail:{single:true,helmet:[[[5,-20],[9,-26],[15,-27],[19,-24],[15,-20],[11,-16]]],body:[[[12,-12],[24,-14],[26,-9],[24,-4],[18,2],[22,12],[16,17],[13,12]],[[ -11,-11],[-21,-16],[-24,-12],[-19,-6],[-24,0],[-23,8],[-16,11],[-9,7]]],boots:[[[4,16],[11,14],[17,21],[15,25],[6,24]]]},
        longscope:{single:true,helmet:[[[5,-21],[8,-25],[17,-25],[22,-21],[22,-16],[16,-14],[8,-16]]],body:[[[13,-14],[19,-21],[25,-20],[27,-16],[27,13],[24,20],[17,20],[15,9]],[[ -11,-7],[-21,-7],[-23,-3],[-19,7],[-12,8]]],boots:[[[4,16],[13,16],[16,21],[14,26],[5,25]]]}
    });
    function drawExtraForm(p,parts,shape) {
        const frame=extraForms[shape];
        if(!frame)return;
        for(const piece of ['body','boots','helmet']) {
            const c=parts[piece], dark=c.ink || '#080e1d', main=c.shell||c.metal, light=c.light||c.bright;
            const panels=frame[piece]||[];
            for(const outline of panels) for(const side of (frame.single?[1]:[-1,1])) {
                const coords=outline.map(([x,y])=>[x*side,y]);
                const cx=coords.reduce((n,[x])=>n+x,0)/coords.length,cy=coords.reduce((n,[,y])=>n+y,0)/coords.length;
                classPlate(p,coords,c.shadow||c.deep,dark);
                const inset=coords.map(([x,y])=>[Math.round(cx+(x-cx)*.72),Math.round(cy+(y-cy)*.73)]);
                p.poly(inset,c.shade);
                const ridge=inset.map(([x,y])=>[Math.round(cx+(x-cx)*.69),Math.round(cy+(y-cy)*.58)]);
                p.poly(ridge,blend(c.shade,main,.46));
                for(let i=0;i<inset.length-1;i++){
                    const [x,y]=inset[i],[toX,toY]=inset[i+1];
                    if(i===0||i===1) {
                        p.line(x,y,toX,toY,main,2);
                        p.dot(Math.round((x*2+toX)/3),Math.round((y*2+toY)/3),light);
                    }
                    if(i===2)p.line(x,y,toX,toY,dark);
                    if(i===3&&piece!=='helmet')p.line(x,y,toX,toY,c.glow);
                }
                const x=Math.round(cx),y=Math.round(cy);
                if(piece==='body'){
                    p.rect(x-2,y-3,5,7,dark);
                    for(let i=-2;i<=2;i+=2)p.rect(x-1,y+i,3,1,i===-2?light:main);
                } else {
                    p.rect(x-1,y-2,3,4,dark);p.rect(x,y-1,2,2,c.glow);p.dot(x,y-1,light);
                }
            }
        }
    }
    const midPattern = (x,m) => (x%m+m)%m;
    // 0 keeps the material, 1 deposits pigment, 2 adds an engraved/light edge.
    const armorStrokes=Object.freeze({
        bloom:(x,y)=>{const a=midPattern(x+Math.floor(y/5)*3,8)-4,b=midPattern(y,8)-4;return Math.abs(a)+Math.abs(b)<=2?2:Math.abs(a-b)<=1?1:0;},
        pulsewave:(x,y)=>{const q=midPattern(x,14),height=[0,0,0,-1,-3,-5,2,4,0,-2,-1,0,0,0][q];const d=midPattern(y+height,10);return d===3?2:d===2||d===4?1:0;},
        droplets:(x,y)=>{const a=midPattern(x+Math.floor(y/6)*3,7),b=midPattern(y,7);return b===5&&a===3?2:b>=2&&b<=5&&Math.abs(a-3)<=Math.floor((b-1)/2)?1:0;},
        checker:(x,y)=>{const a=midPattern(Math.floor(x/4)+Math.floor(y/4),2);return a?(midPattern(x,4)===0&&midPattern(y,4)<2?2:1):0;},
        stripes:(x,y)=>{const a=midPattern(x+2*y,9);return a===1?2:a<=3?1:0;},
        plate:(x,y)=>{const a=midPattern(x+(Math.floor(y/6)%2)*4,8),b=midPattern(y,6);return a===1&&b===1?2:a===0||b===0?1:0;},
        racer:(x,y)=>{const a=midPattern(Math.abs(x)+Math.floor(y/2),8);return a===1?2:a<=2||a===5?1:0;},
        arrow:(x,y)=>{const a=midPattern(y-Math.abs(x-2),9);return a===1?2:a===2||a===3?1:0;},
        signal:(x,y)=>{const a=midPattern(x,7),b=midPattern(y,8);return a===2&&b===2?2:a===1||b===2&&a<5?1:0;},
        reticle:(x,y)=>{const a=midPattern(x+Math.floor(y/9)*3,10)-5,b=midPattern(y,9)-4;return a===0&&b===0?2:Math.abs(a)+Math.abs(b)===4||a===0&&Math.abs(b)>2||b===0&&Math.abs(a)>2?1:0;},
        runes:(x,y)=>{const a=midPattern(x,8),b=midPattern(y,7);return b===1&&a===2?2:(a===1||a===5)&&b<5||b===midPattern(a-1,6)&&a<6?1:0;},
        bandolier:(x,y)=>{const a=midPattern(y+Math.floor(x/2),9),b=midPattern(x,5);return a===2&&b<=1?2:a>=1&&a<=4?1:0;},
        stripe:(x,y)=>{const a=midPattern(y*2+x,13);return a===2?2:a<4?1:0;},
        circuit:(x,y)=>{const a=midPattern(x,8),b=midPattern(y,7);return a===1&&b===2?2:a===1&&b<5||b===3&&a<5?1:0;},
        stars:(x,y)=>{const a=midPattern(x+Math.floor(y/9)*4,10)-4,b=midPattern(y,9)-3;return a===0&&b===0?2:Math.abs(a)+Math.abs(b)===2?1:0;},
        flare:(x,y)=>{const a=midPattern(y+Math.abs(x),10);return a===2?2:a===1||a===3||a===7?1:0;},
        chevron:(x,y)=>{const a=midPattern(y-Math.floor(Math.abs(x)/2),7);return a===2?2:a===3||a===4?1:0;},
        nebula:(x,y)=>{const a=midPattern(x*x+Math.floor(y/2)*3+x*y,11);return a===1?2:a===0||a===2||a===3||a===7?1:0;},
        hazard:(x,y)=>{const a=midPattern(x+Math.floor(y/2)*2,7);return a===1?2:a===2||a===3?1:0;}
    });
    // Engraved seams, rivets and scuffs follow each model's hardware rather
    // than being stamped as another badge. Their positions stay fixed in flight.
    const factoryFinishes=Object.freeze({
        explorer:{head:[[-7,-18],[-4,-20],[5,-19],[8,-17]], bays:[[-9,-2],[9,-4],[-7,5],[6,5]], tilt:1},
        aurora:{head:[[-8,-18],[-4,-21],[4,-21],[8,-18]], bays:[[-15,0],[-13,4],[12,3],[15,-4]], tilt:-1},
        bastion:{head:[[-9,-18],[-7,-19],[7,-19],[9,-18]], bays:[[-15,-4],[-11,1],[11,1],[15,-4]], tilt:0},
        vector:{head:[[-4,-17],[-2,-20],[2,-20],[4,-17]], bays:[[-15,-3],[-19,3],[15,-3],[19,3]], tilt:2},
        harpoon:{head:[[-7,-21],[-2,-21],[4,-20],[8,-18]], bays:[[-17,-4],[-15,3],[14,-7],[16,8]], tilt:-2}
    });
    // Each chassis has its own recognizable hardware. These marks share the plate
    // pigments rather than forcing a second palette onto customized or themed suits.
    const flightHardware=Object.freeze({
        explorer:{gauge:[-6,5], unit:'diamond', keel:[6,14], inset:8},
        aurora:{gauge:[-6,3], unit:'medical', keel:[7,15], inset:9},
        bastion:{gauge:[-8,3], unit:'grille', keel:[8,14], inset:10},
        vector:{gauge:[-7,1], unit:'blade', keel:[6,13], inset:10},
        harpoon:{gauge:[-8,2], unit:'coil', keel:[7,14], inset:10}
    });
    function pilotHardware(id,phase){
        const {gauge:[gx,gy],unit,keel:[kx,ky],inset}=flightHardware[id]||flightHardware.explorer;
        const roles=new Map(), at=(x,y,role)=>roles.set((x+40)*100+y+40,role);
        const point=(x,y)=>roles.get((x+40)*100+y+40);
        // Two rails on each shoulder catch frontal light; the differing angles
        // distinguish rigid, medical, aerodynamic and reinforced armour.
        for(const side of [-1,1]) for(let i=0;i<7;i++){
            const y=unit==='blade'?-5-i:unit==='grille'?-4+Math.floor(i/3):unit==='coil'?-5+Math.floor(i/2):unit==='medical'?-7+i:-5+Math.floor(i/2);
            const x=side*(inset+i+(unit==='medical'?2:0));
            at(x,y,'polish');at(x,y+1,'groove');
            if(i%3===0)at(x,y+3,'rim');
        }
        for(let i=0;i<5;i++){
            // Segmented boot treads travel with the sprite's physical stride.
            const drift=[0,1,0,-1][phase];
            for(const side of [-1,1]){
                const x=side*(kx-2+i), y=ky+side*drift+(i>2?1:0);
                at(x,y,'sole'); if(i%2===0)at(x,y+1,'rim');
            }
            const x=gx+i,y=gy+(unit==='blade'?Math.floor((4-i)/2):unit==='diamond'?Math.abs(i-2):0);
            at(x,y,'rim');
            at(x,y+1,unit==='medical'&&i===2||unit==='coil'&&i%2===0?'diode':'groove');
            if(unit==='grille'&&i%2===0||unit==='medical'&&i===2)at(x,y+2,'rim');
            at(-inset+i,-18-Math.floor(i/2),i===1?'diode':'rim');
        }
        return point;
    }
    function finishArmor(p, id, parts, shape, phase) {
        const profile=factoryFinishes[id]||factoryFinishes.explorer, hue=new Set();
        for(const c of [parts.helmet,parts.body,parts.boots])
            for(const color of [c.shade,c.inset,c.mid,c.shell||c.metal,c.shell?c.light:c.bright])
                if(color)hue.add(color);
        const serial=shape.split('').reduce((n,c)=>n+c.charCodeAt(0),0), scratch=new Map();
        const exact=(pts,x,y)=>pts.some(([a,b])=>x===a&&y===b), hardware=pilotHardware(id,phase);
        p.armor((x,y,base,px,py)=>{
            if (!hue.has(base) || y>=-16 && y<=-8 && Math.abs(x)<=11) return null;
            const seams=midPattern(x+Math.floor(y/2)*profile.tilt+serial,13);
            let mode=null;
            if(y<-11) {
                if(exact(profile.head,x,y))mode='rivet';
                else if(y>=-24 && y<=-18 && seams===5 || y<=-20&&seams===1)mode='bevel';
            } else if(y>12) {
                if((y===15||y===19)&&seams<6)mode='seam';
                else if((y===16||y===20)&&seams<5)mode='bevel';
            } else {
                if(exact(profile.bays,x,y))mode='rivet';
                else if(profile.bays.some(([a,b])=>x===a+1&&y===b))mode='vent';
                else if(y>=-6 && (seams===0||seams===1) && (Math.abs(x)>5 || y===5 || y===8))mode=seams===0?'seam':'bevel';
                else if(y<3 && Math.abs(x)>9 && midPattern(Math.abs(x)+y+serial,7)===0)mode='wear';
            }
            const north=p.neighboring(px,py-1), west=p.neighboring(px-1,py);
            const east=p.neighboring(px+1,py), south=p.neighboring(px,py+1);
            mode=hardware(x,y)||mode;
            if(!mode&&y>-25&&y<20) {
                if(!north&&!west&&east&&south)mode='rim';
                else if(!south&&!east&&west&&north)mode='groove';
            }
            if(!mode)return null;
            const key=base+':'+mode;
            let col=scratch.get(key);
            if(!col) {
                const [target,weight]=mode==='rivet'?['#fff4d8',.52]:mode==='bevel'?['#d5e8ff',.32]:mode==='wear'?['#dcc5a7',.23]:mode==='vent'?['#050914',.63]:mode==='rim'?['#dfedff',.56]:mode==='polish'?['#c4daef',.39]:mode==='diode'?['#b8f5ff',.70]:mode==='sole'?['#1b2438',.62]:mode==='groove'?['#0b1325',.41]:['#141a2d',.54];
                col=blend(base,target,weight);scratch.set(key,col);
            }
            return col;
        });
    }
    const specialistOutfits=Object.freeze({
        holiday:{helmet:['#ca3b42','#ffe9ca'],body:['#ad3149','#ffd882'],boots:['#1b6453','#91f3c6'],visor:['#20534e','#9cffc9']},
        'ton-darkness':{helmet:['#38234e','#bb83f4'],body:['#392b50','#c587f3'],boots:['#2c2140','#ab6fe4'],visor:['#351e55','#efabff']},
        'fantastic-four':{helmet:['#498ed5','#c6f4ff'],body:['#2266ab','#e7f7ff'],boots:['#24548b','#d9f6ff'],visor:['#184875','#baf7ff']}
    });
    const heroFrames = new Set(['thor','iron-man']);
    const divisionTrim=Object.freeze({
        explorer:{belt:8,chest:0,y:2,accent:'#a6e8ff'},aurora:{belt:9,chest:0,y:5,accent:'#a4f5ea'},
        bastion:{belt:10,chest:0,y:4,accent:'#d7ecff'},vector:{belt:6,chest:0,y:4,accent:'#b3f6ff'},
        harpoon:{belt:8,chest:-1,y:5,accent:'#c9d8ff'}
    });
    function drawQuartetDetails(p,id) {
        const trim=divisionTrim[id]||divisionTrim.explorer, {belt,chest:x,y,accent}=trim, ink='#102845';
        for(const side of [-1,1]) {
            p.line(side*(belt+2),-4,side*(belt+1),1,ink,2);
            p.line(side*(belt+1),-4,side*belt,0,'#e3f6ff',1);
            p.line(side*(belt-4),15,side*(belt-2),17,accent);
            p.dot(side*(belt+1),-4,'#ffffff');
        }
        p.line(-belt,10,belt,10,ink,2);p.line(-belt+2,10,belt-2,10,'#b2d8ec');
        p.ellipse(x,y,6,6,ink);p.ellipse(x,y,5,5,'#c6e7fb');p.ellipse(x,y,4,4,'#2464a7');
        p.line(x-2,y+1,x,y-3,'#eaffff');p.line(x-2,y+1,x+2,y+1,'#eaffff');p.line(x+1,y-2,x+1,y+3,'#ffffff');
        p.dot(x-3,y-3,accent);
    }
    const heroFit=Object.freeze({
        explorer:{size:0,wing:0,engine:0,signal:'#9afff5'},aurora:{size:-1,wing:1,engine:-1,signal:'#afffd9'},
        bastion:{size:3,wing:1,engine:2,signal:'#ffe0a2'},vector:{size:-2,wing:3,engine:3,signal:'#b5edff'},
        harpoon:{size:1,wing:-1,engine:1,signal:'#e7d5ff'}
    });
    function drawThunderSuit(p,id,phase) {
        const spec=heroFit[id]||heroFit.explorer, drift=[0,1,0,-1][phase], sway=[0,1,0,-1][phase];
        const ink='#0b1021', steel='#526f94', silver='#b8d5ea', bright='#edfaff', slate='#20334c';
        const mirror=(points,side)=>points.map(([x,y])=>[x*side,y]);
        classPlate(p,[[-10,-9],[-17,-9],[-19,7],[-24-sway,26],[-15,28],[-8,25],[-3,28],[7,25],[14,27],[21+sway,23],[16,5],[15,-8],[9,-10]],'#842b51',ink);
        p.poly([[-16,-5],[-11,-3],[-13,11],[-20-sway,23],[-15,26],[-9,23],[-8,7]],'#d24760');
        p.poly([[11,-4],[14,1],[17+sway,23],[13,25],[7,21],[8,7]],'#b53155');
        p.line(-17,11,-22-sway,24,'#fc7b77',2); p.line(14,8,19+sway,21,'#53223d',2);
        p.line(-18,24,-10,25,'#ea6069');p.line(9,24,17,25,'#cc435d');
        for(const side of [-1,1]){
            const j=spec.size, q=drift*side;
            classPlate(p,mirror([[6,-8],[13+j,-13],[18+j,-10],[20+j,0],[16+j,6],[12+j,3],[8,-1]],side),steel,ink);
            p.poly(mirror([[10,-7],[13+j,-11],[17+j,-9],[17+j,-5],[13+j,-2]],side),silver);
            p.line(side*(13+j),-10,side*(17+j),-9,bright,2);
            classPlate(p,mirror([[2,8],[9+j,7],[11+j,14+q],[12+j,21+q],[9+j,24+q],[3,23+q]],side),slate,ink);
            p.line(side*4,11+q,side*(7+j),18+q,steel,2);p.line(side*5,20+q,side*(10+j),21+q,silver,2);
            const w=spec.wing;
            classPlate(p,mirror([[8,-18],[15,-22],[20+w,-28],[22+w,-27],[19+w,-18],[15,-12],[10,-12]],side),silver,ink);
            p.line(side*12,-18,side*(19+w),-24,bright,2);
            p.line(side*(15+w),-15,side*(19+w),-21,steel,2);
            p.dot(side*(20+w),-26,'#ffffff');
        }
        classPlate(p,[[-10,-10],[10,-10],[12,0],[8,9],[2,14],[-4,13],[-9,7],[-13,-1]],'#2c4161',ink);
        p.poly([[-8,-7],[6,-8],[9,-2],[6,5],[1,8],[-5,6],[-8,2]],steel);p.line(-7,-3,-5,4,silver);
        p.rect(-7,9,15,3,ink);p.rect(-2,9,5,3,'#ba9e72');p.rect(-1,9,3,1,'#f9dfa5');
        for(const side of [-1,1]){p.ellipse(side*6,-3,3,3,ink);p.ellipse(side*6,-3,2,2,silver);p.dot(side*6,-4,bright);}
        p.line(-1,0,2,2,bright);p.line(2,2,0,5,'#7ddff5');p.dot(0,6,spec.signal);
        classPlate(p,[[-8,-23],[-4,-26],[4,-26],[9,-22],[12,-16],[11,-9],[7,-6],[-7,-6],[-11,-9],[-12,-16]],steel,ink);
        p.poly([[-6,-22],[-3,-24],[3,-24],[8,-20],[10,-16],[7,-14],[-7,-14],[-10,-16]],silver);
        p.line(-5,-22,2,-23,bright,2);p.line(0,-24,0,-15,steel,2);
        p.poly([[-8,-14],[-3,-15],[0,-13],[3,-15],[8,-14],[8,-10],[6,-8],[-6,-8],[-8,-11]],'#222c43');
        p.line(-6,-13,-2,-12,'#8ee8fa',2);p.line(2,-12,6,-13,'#8ee8fa',2);p.dot(-4,-13,bright);p.dot(4,-13,bright);
        p.line(-9,-12,-6,-8,steel);p.line(6,-8,9,-12,silver);
        // Rolled silver plating, layered wings and stitched cape catches.
        p.line(-5,-21,-2,-18,slate);p.line(-4,-21,-1,-18,bright);
        p.dot(-6,-19,silver);p.dot(5,-19,bright);
        for(const side of [-1,1]){
            const w=spec.wing,j=spec.size,q=drift*side;
            p.line(side*(14+w),-19,side*(16+w),-22,slate);
            p.line(side*(16+w),-19,side*(18+w),-22,bright);
            p.dot(side*(14+j),-7,ink);p.dot(side*(16+j),-7,'#e1f3ff');
            p.line(side*(5+j),15+q,side*(8+j),15+q,ink);
            p.dot(side*(7+j),16+q,spec.signal);
        }
    }
    function drawReactorSuit(p,id,phase) {
        const j=(heroFit[id]||heroFit.explorer).size, e=(heroFit[id]||heroFit.explorer).engine, drift=[0,1,0,-1][phase];
        const ink='#210e20', dark='#631c33', red='#ad3050', gloss='#ed5260', gold='#d89d4e', bright='#ffe5a0', cyan='#7defff', white='#f6ffff';
        for(const side of [-1,1]) {
            const mx=points=>points.map(([x,y])=>[x*side,y]), q=drift*side;
            classPlate(p,mx([[9,-8],[14+j,-13],[21+j,-9],[22+j,-2],[18+j,7],[13,6],[9,0]]),'#74273e',ink);
            p.poly(mx([[12,-8],[15+j,-11],[19+j,-8],[20+j,-4],[15+j,-4]]),gloss);
            p.line(side*(14+j),-7,side*(20+j),-6,gold,2);p.dot(side*(18+j),-6,bright);
            classPlate(p,mx([[13+j,1],[18+j,2],[20+j,8],[17+j,13],[12+j,12],[11+j,6]]),red,ink);
            p.line(side*(14+j),7,side*(17+j),7,gold,2);p.dot(side*(17+j),8,cyan);
            classPlate(p,mx([[2,8],[9+j,7],[12+j,12+q],[12+j,19+q],[14+j,23+q],[11+j,25+q],[4,24+q],[2,21+q]]),dark,ink);
            p.poly(mx([[5,12+q],[9+j,11+q],[11+j,16+q],[10+j,19+q],[5,18+q]]),red);
            p.line(side*5,17+q,side*(9+j),18+q,gloss);
            p.line(side*(5+e),22+q,side*(10+j),22+q,gold,2);p.dot(side*(8+e),23+q,bright);
        }
        classPlate(p,[[-10,-10],[-5,-12],[5,-12],[11,-9],[14,-3],[10,7],[6,13],[-6,13],[-10,7],[-14,-3]],red,ink);
        p.poly([[-10,-7],[-5,-9],[-6,3],[-8,7],[-10,4]],dark);p.poly([[5,-9],[10,-7],[11,-4],[8,5],[5,5]],gloss);
        p.line(-9,-6,-5,-6,gold,2);p.line(5,-6,9,-6,gold,2);
        p.line(-7,7,-4,10,gloss);p.line(4,10,7,7,bright);p.rect(-4,10,8,2,dark);
        classPlate(p,[[-6,-2],[0,-6],[6,-2],[6,3],[0,7],[-6,3]],'#292241',ink);
        p.poly([[-4,-1],[0,-4],[4,-1],[3,3],[0,5],[-3,3]],cyan);p.poly([[-2,-1],[2,-1],[1,2],[0,3],[-1,2]],white);
        p.dot(-3,4,'#3a92d3');p.dot(4,1,'#b2ffff');
        classPlate(p,[[-8,-24],[-3,-27],[5,-27],[11,-23],[13,-16],[12,-10],[9,-6],[4,-3],[-4,-3],[-9,-6],[-12,-10],[-13,-16]],red,ink);
        p.poly([[-7,-23],[-3,-25],[4,-25],[9,-22],[8,-18],[11,-14],[9,-9],[6,-6],[-6,-6],[-9,-9],[-11,-14],[-8,-18]],gold);
        p.poly([[-6,-22],[-3,-24],[3,-24],[8,-21],[6,-19],[-5,-19]],bright);
        p.line(-10,-14,-8,-10,'#9b5b39',2);p.line(8,-10,10,-14,'#9b5b39',2);p.line(-6,-7,7,-7,'#ad693e');
        p.poly([[-9,-15],[-3,-16],[0,-14],[4,-16],[9,-15],[8,-12],[3,-12],[0,-13],[-3,-12],[-8,-12]],'#4e2c34');
        p.line(-7,-14,-2,-13,cyan,2);p.line(2,-13,7,-14,cyan,2);
        p.dot(-5,-14,white);p.dot(5,-14,white);p.dot(-8,-20,gloss);p.dot(8,-20,gloss);
        // Split cheek plating and tiny heat-sink banks around the existing reactor.
        for(const side of [-1,1]){
            const q=drift*side;
            p.line(side*6,-11,side*4,-8,'#9b5b39');p.dot(side*7,-10,bright);
            p.line(side*(15+j),-3,side*(18+j),-2,dark);
            p.dot(side*(17+j),-2,gloss);p.dot(side*(18+j),-1,bright);
            p.line(side*6,7,side*8,6,ink);p.dot(side*6,8,gold);
            p.line(side*(6+j),14+q,side*(8+j),14+q,ink);
            p.dot(side*(7+j),15+q,cyan);
        }
    }
    function drawHeroFrame(ctx,x,y,id,theme,phase,opts) {
        const w=64, model=theme==='thor'?drawThunderSuit:drawReactorSuit;
        const texture=bake(['heroFrame',id,theme,phase].join(':'),w,p=>model(p,id,phase));
        return blit(ctx,texture,x,y,(opts.size||45)*w/48,opts);
    }
    const tailored=Object.freeze({
        aurora:{hat:[-11,10,3,-2],cape:[[-12,-11],[-20,0],[-22,16],[-16,22],[-13,15],[-9,23],[6,18],[13,24],[18,17],[20,5],[11,-8]]},
        bastion:{hat:[-14,13,-1,0],cape:[[-18,-9],[-23,-6],[-24,18],[-16,25],[-7,21],[4,24],[16,25],[24,18],[24,-3],[18,-9]]},
        vector:{hat:[-9,8,7,-4],cape:[[-11,-8],[-18,4],[-25,12],[-20,16],[-13,15],[-17,24],[-6,21],[-1,27],[8,20],[19,24],[15,15],[24,16],[22,9],[13,0],[11,-8]]},
        harpoon:{hat:[-12,9,-3,-1],cape:[[-9,-12],[-20,-1],[-25,11],[-21,23],[-15,21],[-12,26],[-4,19],[3,23],[16,22],[21,11],[17,-3],[9,-11]]}
    });
    function drawCostumeLining(p,id,outfit) {
        const spec=tailored[id];
        if(!spec)return;
        if(outfit==='ton-darkness') {
            classPlate(p,spec.cape,'#1b1529','#090813');
            for(let i=1;i<spec.cape.length;i++) if(i%2!==0){
                const [x,y]=spec.cape[i-1],[xx,yy]=spec.cape[i];
                p.line(x,y,xx,yy,'#573477');
            }
            p.line(-21,13,-11,19,'#9b69c9');p.line(14,17,19,14,'#775398');
        } else if(outfit==='holiday') {
            for(const side of [-1,1]) {
                classPlate(p,[[side*9,-3],[side*17,-7],[side*19,1],[side*15,11],[side*10,8]],'#5e263d','#211728');
                p.line(side*14,-3,side*16,3,'#eb7d68',2);
            }
        }
    }
    function drawCostumeTrim(p,id,outfit) {
        if(outfit==='fantastic-four') { p.stencil(q=>drawQuartetDetails(q,id)); return; }
        if(!tailored[id])return;
        if(outfit==='holiday') {
            const [l,r,lean,lift]=tailored[id].hat, base=-21+Math.round(lift/2), highest=-29+Math.round(lift/2), pin=11+lean;
            classPlate(p,[[l,base],[l+4,base-6],[lean-4,highest],[lean+3,highest-1],[r+4,base-5],[pin+5,base-4],[r+4,base-1],[r,base+2]],'#b43143','#2a1025');
            p.poly([[l+2,base-2],[l+5,base-6],[lean-2,highest+1],[lean+3,highest+1],[r+1,base-5],[r+2,base-3]],'#ee6261');
            p.line(lean+2,highest+2,r+2,base-4,'#841a46',2); p.line(l+4,base-5,lean,highest+1,'#ffb186',2);
            classPlate(p,[[l-1,base-1],[r-2,base-3],[r+2,base-2],[r+2,base+1],[r,base+3],[l,base+3]],'#fff0d6','#5b3b48');
            p.line(l+2,base+1,r-2,base-1,'#ffffff',2);p.line(l+3,base+2,r-2,base+1,'#e7c7ad');
            p.ellipse(pin+5,base-5,3,3,'#6a4650');p.ellipse(pin+5,base-5,2,2,'#fff0d6');p.dot(pin+4,base-6,'#ffffff');
            p.poly([[0,1],[-4,5],[-2,5],[-5,9],[5,9],[2,5],[4,5]],'#7cd5a5');
            p.rect(-1,9,3,2,'#5f293d');p.dot(0,0,'#ffe182');p.dot(-2,6,'#fff5b4');p.dot(2,7,'#ff9b82');
            for(const side of [-1,1]){p.dot(side*8,5,'#fff0d6');p.dot(side*7,6,'#ffd882');}
        } else if(outfit==='ton-darkness') {
            p.line(-8,8,9,0,'#9e62bf',2);
            p.ellipse(0,4,7,3,'#e4a0f4'); p.ellipse(0,4,5,3,'#251533'); p.ellipse(0,4,3,2,'#090813');
            p.line(-8,7,-4,6,'#e4ab82');p.line(3,3,10,0,'#e8aff3');p.dot(6,1,'#fff0fe');
            for(const side of [-1,1]){p.line(side*8,-23,side*11,-20,'#a16fd2');p.dot(side*10,-22,'#dc9de9');}
        }
    }
    function explorerPalette(id,catalog) {
        if(Object.hasOwn(suits,id))return suits[id];
        const shade=catalog?.colours?.[id];
        if(!/^#[a-f\d]{6}$/i.test(shade?.hex||''))return suits.default;
        const hex=shade.hex, accent=/^#[a-f\d]{6}$/i.test(shade.accent||'')?shade.accent:blend(hex,'#f3faff',.63);
        return {shade:blend(hex,'#162238',.7), deep:blend(hex,'#0c1425',.82), inset:blend(hex,'#202d4b',.5),
            mid:blend(hex,'#3b466a',.28),metal:hex,bright:blend(hex,'#f7f5ff',.56),glow:accent,
            light:blend(accent,'#fff7ef',.53),edge:blend(accent,'#28334f',.32),warm:blend(hex,'#f7b172',.56)};
    }
    function coatPattern(p, name, parts) {
        const mark=armorStrokes[name];
        if(!mark)return;
        const pieces=['helmet','body','boots'];
        const pigments=Object.fromEntries(pieces.map(key=>{
            const c=parts[key];
            return [key,{usable:new Set([c.shade,c.inset,c.mid,c.shell||c.metal,c.shell?c.light:c.bright,...(key==='boots'?[c.shadow,c.glow]:[])].filter(Boolean)),
                dark:c.shadow||c.deep, tint:c.glow}];
        }));
        const thread=threads[name], mixed=new Map();
        p.armor((x,y,base)=>{
            // Visor aperture is not armor; avoid marking it even when its
            // palette happens to be the same as the surrounding helmet.
            if (y>=-16 && y<=-8 && Math.abs(x)<=10) return null;
            const part=y<-10?'helmet':y>12?'boots':'body', {usable,dark,tint}=pigments[part];
            if(!usable.has(base))return null;
            const n=mark(x,y) || (part==='boots' ? mark(x*2,y+2) || (y===16 || y===17 || y===19 || y===21 ? 1 : 0) : part==='helmet' && (y===-20 || y===-18) ? mark(x,y+3)||1 : 0);
            if(!n)return null;
            const hue=n===1?(thread?.[0]||dark):(thread?.[1]||tint);
            const k=base+':'+hue+':'+n;
            let col=mixed.get(k);
            if(!col){col=blend(base,hue,n===1?.63:.79);mixed.set(k,col);}
            return col;
        });
    }
    function auroraModel(p,parts,phase,shape) {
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
    function bastionModel(p,parts,phase,shape) {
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
    function vectorModel(p,parts,phase,shape) {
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
    function harpoonModel(p,parts,phase,shape) {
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
    function refractorModel(p,parts,phase,shape,pattern) {
        const {poly,line,rect,dot}=p, c=parts.body, step=[0,1,0,-1][phase];
        const facet=(pts,fill=c.shell)=>classPlate(p,pts,fill,c.ink);
        const notch=(dir,dy,extent)=>{
            facet([[9*dir,5+dy],[15*dir,-9+dy],[extent*dir,-14+dy],[(extent-2)*dir,5+dy],[14*dir,12+dy]],c.shade);
            poly([[15*dir,-8+dy],[(extent-2)*dir,-12+dy],[(extent-4)*dir,-1+dy],[13*dir,4+dy]],c.light);
            line(14*dir,4+dy,(extent-4)*dir,-3+dy,c.glow);
        };
        notch(-1,shape==='crescent'?-6:0,shape==='kite'?25:21);
        notch(1,shape==='crescent'?6:0,shape==='kite'?25:21);
        if(shape==='halo-prism') {
            line(-20,-14,-13,-23,c.ink,3);line(-13,-23,13,-23,c.ink,3);line(13,-23,20,-14,c.ink,3);
            line(-20,-14,-13,-23,c.glow);line(-13,-23,13,-23,c.glow);line(13,-23,20,-14,c.glow);
        }
        if(shape==='crown'||shape==='trident') for(const i of [-1,0,1]) {
            if(shape==='crown'&&i===0) continue;
            const x=i*7, y=i===0?-25:-23;
            facet([[x-3,-13],[x,y],[x+3,-13],[x,-10]],c.light); dot(x,y,c.white);
        }
        for(const [x,dy] of [[-6,step],[6,-step]]) {
            const b=parts.boots;
            classPlate(p,[[x-3,7],[x+3,7],[x+4,16+dy],[x+2,22+dy],[x-3,21+dy],[x-5,16+dy]],b.shade,b.ink);
            line(x,9,x-1,18+dy,b.light,2);rect(x-2,20+dy,4,2,b.glow);
            if(pattern==='prism-veins') {line(x-2,12,x+1,15,b.white,2);line(x+1,15,x-1,18+dy,b.glow,2);dot(x+1,17,b.white);}
            if(pattern==='diffraction') {line(x-1,12,x+2,12,b.white,2);line(x-1,15,x+2,15,b.glow,2);line(x-1,17,x+2,17,b.light);}
        }
        facet([[-9,-7],[9,-7],[12,0],[6,10],[0,15],[-7,10],[-12,0]]);
        poly([[-10,-1],[0,4],[-5,11],[-8,7]],c.shade);
        poly([[10,-1],[0,4],[5,11],[8,7]],c.light);
        facet([[0,-5],[6,1],[0,8],[-6,1]],c.shadow);
        poly([[0,-4],[4,1],[0,6],[-4,1]],c.glow);line(0,-3,0,4,c.white);
        if(pattern==='prism-veins') for (const dir of [-1,1]) {
            line(6*dir,-3,10*dir,0,c.glow);line(10*dir,0,7*dir,5,c.glow);line(7*dir,5,4*dir,7,c.glow);
            line(16*dir,-5,18*dir,-8,c.white);
        }
        if(pattern==='diffraction') for (const dir of [-1,1]) {
            line(5*dir,4,8*dir,0,c.white);line(6*dir,6,9*dir,2,c.glow);line(12*dir,2,17*dir,-5,c.white);
        }
        const h=parts.helmet,v=parts.visor;
        classPlate(p,[[0,-23],[10,-17],[13,-11],[8,-4],[0,-2],[-8,-4],[-13,-11],[-10,-17]],h.shell,h.ink);
        poly([[0,-21],[10,-15],[0,-14],[-10,-15]],h.light);
        poly([[0,-13],[11,-11],[7,-5],[0,-3],[-7,-5],[-11,-11]],v.shadow);
        line(-10,-11,0,-7,v.glow,2);line(0,-7,10,-11,v.glow,2);
        line(-7,-10,-3,-9,v.white);line(3,-9,7,-10,v.white);
        dot(0,-16,h.white);
        if(pattern==='prism-veins') {line(-6,-17,0,-20,h.glow,2);line(0,-20,6,-17,h.white,2);line(-5,-18,5,-18,h.glow);}
        if(pattern==='diffraction') {line(-5,-17,5,-17,h.glow,2);line(-3,-19,3,-19,h.white,2);line(-4,-18,4,-18,h.glow);}
    }
    const modelByClass = Object.freeze({ aurora: auroraModel, bastion: bastionModel, vector: vectorModel, harpoon: harpoonModel, refractor: refractorModel });

    function makeCanvas(size) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        return canvas;
    }
    function bake(key, size, layout, trackArmor=false) {
        if(cache.has(key)) return cache.get(key);
        const canvas=makeCanvas(size), ctx=canvas.getContext('2d');
        if(!ctx) return null;
        layout(artPainter(ctx,size,trackArmor));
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
            if(heroFrames.has(fit.outfit)) return drawHeroFrame(ctx,x,y,id,fit.outfit,phase,opts);
            const colors=catalog.pilotLooks[id].colors, model=modelByClass[id];
            const parts=['helmet','body','boots','visor'];
            const theme=Object.hasOwn(specialistOutfits,fit.outfit)?fit.outfit:'none';
            const key=['class',id,...parts.map(piece=>theme==='none'?fit[piece]:theme),fit.pattern,fit.shape,phase].join(':');
            const size=theme==='holiday'?76:Object.hasOwn(extraForms,fit.shape)?60:54;
            const portrait=bake(key,size,p=>{
                const palettes=Object.fromEntries(parts.map(piece=>{
                    const locked=specialistOutfits[theme]?.[piece], hue=colors[fit[piece]];
                    return [piece,classPalette(...(locked||[hue.hex,hue.accent]))];
                }));
                drawCostumeLining(p,id,theme);
                drawExtraForm(p,palettes,fit.shape);
                model(p,palettes,phase,fit.shape,fit.pattern);
                finishArmor(p,id,palettes,fit.shape,phase);
                coatPattern(p,fit.pattern,palettes);
                drawCostumeTrim(p,id,theme);
            },true);
            return blit(ctx,portrait,x,y,(opts.size||45)*size/48,opts);
        }
        const mix=look==='ally'?{helmet:'ally',body:'ally',boots:'ally',visor:'ally',pattern:'none',shape:'standard'}
            :catalog?.normalize(look,typeof look==='string'?look:'default')
                ||{helmet:'default',body:'default',boots:'default',visor:'default',pattern:'none',shape:'standard'};
        const {helmet,body,boots,visor,pattern,shape}=mix;
        if(heroFrames.has(helmet)) return drawHeroFrame(ctx,x,y,'explorer',helmet,phase,opts);
        const key=[helmet,body,boots,visor,pattern,shape,phase].join(':');
        const parts={helmet:explorerPalette(helmet,catalog),body:explorerPalette(body,catalog),boots:explorerPalette(boots,catalog),visor:explorerPalette(visor,catalog),pattern,shape};
        if(helmet==='fantastic-four') for(const piece of ['helmet','body','boots','visor']) {
            const [metal,glow]=specialistOutfits['fantastic-four'][piece];
            const base=explorerPalette('fantastic-four',catalog);
            parts[piece]={...base,metal,glow,deep:blend(metal,'#0b1325',.82),shade:blend(metal,'#0d213b',.59),
                inset:blend(metal,'#234062',.41),mid:blend(metal,'#1b4573',.28),edge:blend(glow,'#1d4a7a',.54),
                bright:blend(metal,'#d7f0ff',.58),light:'#e6fbff',warm:'#abd2f0'};
        }
        const size=Object.hasOwn(extraForms,shape)?60:helmet==='holiday'?56:48;
        return blit(ctx,bake('pilot:'+key,size,p=>{
            drawExtraForm(p,parts,shape);
            pilot(p,parts,phase);
            finishArmor(p,'explorer',parts,shape,phase);
            coatPattern(p,pattern,parts);
            if(helmet==='fantastic-four') p.stencil(q=>drawQuartetDetails(q,'explorer'));
        },true),x,y,(opts.size||45)*size/48,opts);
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
