/* Small original pixel icons, baked as transparent SVGs for file:// and web builds. */
(() => {
    'use strict';
    const GRID = 32, ink = '#0a1226', chalk = '#f6ffff', metal = '#517093', dark = '#263958';
    const palettes = Object.freeze({
        dash:['#164663','#20aaca','#56f2fc','#d7feff'], nova:['#6d354f','#f07747','#ffc559','#fff6a4'],
        missiles:['#562a58','#bb5694','#ff83b7','#ffe1ec'], mend:['#19584f','#3db897','#79ffd1','#ddffeb'],
        blink:['#313879','#6c66da','#a7a5ff','#e7e2ff'], cryo:['#202f66','#3e9ee4','#a3eaff','#f0ffff'],
        rail:['#5b3575','#a755cb','#f2a5ff','#ffecff'], aegis:['#24564d','#4dbb83','#a6ffbf','#f0ffda'],
        surge:['#783d42','#d77d38','#ffb54f','#fff2ab'], vortex:['#3d285d','#8456d2','#bc8bfa','#f6e5ff'],
        barrage:['#713847','#e0694f','#ffac75','#fff3bc'], warp:['#203962','#537dc2','#8bb7ff','#e6fbff'],
        standard:['#13515f','#3199b7','#76fce9','#e4ffff'], rockets:['#744059','#d77e52','#ffc167','#ffedb9'],
        burst:['#245e51','#45a881','#8affae','#efffba'], lance:['#383a78','#7a69d3','#b9afff','#eee9ff'],
        scatter:['#723c77','#af57b8','#ffb3f0','#ffeaff']
    });
    function chip() {
        const grid=Array(GRID*GRID).fill('');
        const dot=(x,y,c)=>{ x=Math.round(x);y=Math.round(y); if(x>=0&&y>=0&&x<GRID&&y<GRID)grid[y*GRID+x]=c; };
        const rect=(x,y,w,h,c)=>{ for(let i=0;i<w;i++)for(let j=0;j<h;j++)dot(x+i,y+j,c); };
        function poly(pts,c) {
            for(let y=0;y<GRID;y++) {
                const cuts=[], sy=y+.5;
                for(let i=0,j=pts.length-1;i<pts.length;j=i++){
                    const [a,b]=pts[j],[d,e]=pts[i];
                    if((b>sy)===(e>sy))continue;
                    cuts.push(a+(sy-b)*(d-a)/(e-b));
                }
                cuts.sort((a,b)=>a-b);
                for(let i=0;i<cuts.length;i+=2){
                    const a=Math.ceil(cuts[i]-.5), b=Math.ceil(cuts[i+1]-.5);
                    rect(a,y,b-a,1,c);
                }
            }
        }
        function line(x,y,ex,ey,c,w=1){
            const dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1,off=Math.floor(w/2);
            let e=dx+dy;
            for(;;){rect(x-off,y-off,w,w,c);if(x===ex&&y===ey)break;const z=e*2;if(z>=dy){x+=sx;e+=dy}if(z<=dx){y+=sy;e+=dx}}
        }
        function circle(x,y,r,c){for(let j=-r;j<=r;j++){const a=Math.floor(Math.sqrt(r*r-j*j));rect(x-a,y+j,2*a+1,1,c)}}
        function ring(x,y,r,c,w=1){
            for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
                const v=i*i+j*j;if(v<=r*r&&v>=(r-w)*(r-w))dot(x+i,y+j,c);
            }
        }
        function markup() {
            const paths=new Map();
            for(let y=0;y<GRID;y++){
                for(let x=0;x<GRID;){
                    const color=grid[y*GRID+x],start=x;
                    do {x++}while(x<GRID&&grid[y*GRID+x]===color);
                    if(color)paths.set(color,(paths.get(color)||'')+'M'+start+' '+y+'h'+(x-start)+'v1h-'+(x-start)+'z');
                }
            }
            return '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" shape-rendering="crispEdges">'+
                [...paths].map(([c,d])=>'<path fill="'+c+'" d="'+d+'"/>').join('')+'</svg>';
        }
        return {dot,rect,poly,line,circle,ring,markup};
    }
    function sparkle(p,x,y,c,t=1){p.dot(x,y,c);if(t){p.dot(x-1,y,c);p.dot(x+1,y,c);p.dot(x,y-1,c);p.dot(x,y+1,c)}}
    function gem(p,x,y,r,s,l,w) {
        p.poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],ink);
        p.poly([[x,y-r+2],[x+r-2,y],[x,y+r-2],[x-r+2,y]],s);
        p.line(x-r+2,y,x,y-r+2,l);p.dot(x,y,w);
    }
    function dash(p,[s,m,l,w]) {
        p.poly([[2,8],[15,8],[23,4],[30,14],[21,25],[8,27],[14,20],[3,20],[9,15],[2,15]],ink);
        p.poly([[6,10],[16,10],[22,6],[27,14],[20,23],[14,24],[19,19],[15,16],[20,13],[15,13]],m);
        p.poly([[20,9],[24,11],[27,14],[22,19],[20,17],[23,14],[20,12]],l);
        p.line(20,9,24,12,w); p.rect(5,14,9,2,s);p.rect(2,17,13,1,l);p.rect(7,21,6,2,m);
        p.rect(3,10,6,1,l);p.dot(13,25,w);p.dot(28,11,l);
    }
    function nova(p,[s,m,l,w]) {
        p.ring(16,16,13,ink,3);p.ring(16,16,12,m,1);p.ring(16,16,9,s,2);
        for(const [x,y] of [[5,13],[8,7],[20,5],[25,10],[27,19],[22,25],[10,25],[7,19]])p.dot(x,y,l);
        p.poly([[16,3],[19,12],[29,16],[19,20],[16,29],[12,20],[3,16],[12,12]],m);
        p.poly([[16,7],[18,13],[25,16],[18,18],[16,25],[13,18],[7,16],[13,13]],l);
        p.poly([[16,12],[19,16],[16,20],[12,16]],w);p.dot(16,15,chalk);
        p.dot(10,9,w);p.dot(23,23,w);
    }
    function missiles(p,[s,m,l,w]) {
        function missile(x,y) {
            p.poly([[x-7,y+6],[x-10,y+2],[x-5,y-3],[x+5,y-7],[x+8,y-7],[x+7,y-3],[x+2,y+2],[x-4,y+7]],ink);
            p.poly([[x-6,y+4],[x-7,y+1],[x-3,y-3],[x+5,y-6],[x+5,y-3],[x+1,y+1],[x-4,y+6]],m);
            p.line(x-2,y-2,x+4,y-5,l,2);p.dot(x+4,y-4,w);
            p.line(x-5,y+5,x-8,y+8,s,2);p.dot(x-7,y+7,l);
        }
        missile(14,11);missile(21,17);missile(13,21);
        p.dot(4,23,m);p.dot(7,28,w);p.dot(22,4,l);
    }
    function mend(p,[s,m,l,w]) {
        p.poly([[11,4],[21,4],[26,9],[26,23],[22,28],[10,28],[5,23],[5,9]],ink);
        p.poly([[12,6],[20,6],[24,10],[24,22],[21,26],[11,26],[7,22],[7,10]],m);
        p.rect(9,10,14,3,s);p.rect(10,12,12,9,'#103d48');p.rect(9,23,14,2,l);
        p.rect(13,7,7,1,w);p.rect(15,13,3,7,l);p.rect(13,15,7,3,l);p.dot(16,15,w);
        p.rect(6,14,2,6,s);p.rect(24,16,2,4,l);p.dot(20,9,l);sparkle(p,4,7,m);sparkle(p,27,24,l);
    }
    function blink(p,[s,m,l,w]) {
        p.poly([[2,18],[6,11],[12,9],[14,12],[10,14],[7,20],[10,24],[7,26],[3,23]],s);
        p.line(7,14,4,19,m,2);p.line(5,20,7,24,l,2);
        p.poly([[20,4],[25,5],[29,10],[29,16],[24,20],[19,19],[19,17],[23,17],[26,14],[26,11],[22,8]],ink);
        p.line(22,6,27,10,l,2);p.line(27,10,27,15,m,2);p.line(25,17,21,18,l,2);
        p.poly([[6,21],[14,15],[15,11],[22,8],[21,14],[17,17],[12,23],[7,25]],m);
        p.line(8,21,18,14,l,2);p.line(13,17,21,11,w);p.dot(11,20,w);p.dot(17,9,l);p.dot(25,6,w);
    }
    function cryo(p,[s,m,l,w]) {
        for(const [x,y,a,b] of [[16,4,13,8],[16,27,13,23],[5,9,6,14],[27,22,22,24],[5,22,10,24],[27,9,26,14]]){
            p.line(16,16,x,y,ink,4);p.line(16,16,x,y,m,2);p.line(x,y,a,b,l);p.dot(x,y,w);
        }
        p.line(16,9,20,6,l);p.line(16,22,20,25,l);p.line(8,20,7,16,l);p.line(24,20,24,14,l);
        p.ring(16,16,7,s,2);gem(p,16,16,6,m,l,w);
        for(const q of [[9,6],[23,6],[28,16],[4,16],[9,27],[23,27]])p.dot(...q,l);
    }
    function rail(p,[s,m,l,w]) {
        p.line(4,26,27,5,ink,5);p.line(4,26,27,5,s,4);p.line(4,26,27,5,m,3);p.line(5,25,26,6,l,2);p.line(7,23,26,6,w);
        p.poly([[6,5],[14,8],[17,12],[15,16],[12,16],[8,13]],ink);
        p.poly([[8,7],[13,9],[15,12],[13,14],[10,12]],metal);
        p.line(8,7,13,9,l);p.dot(13,12,w);p.rect(15,8,2,2,s);
        p.rect(24,17,3,2,s);p.line(22,19,23,21,m);p.line(21,23,25,23,l);
        sparkle(p,26,6,w);p.dot(6,27,w);
    }
    function aegis(p,[s,m,l,w]) {
        p.poly([[16,3],[26,7],[29,7],[28,17],[24,24],[16,29],[8,25],[4,17],[3,7],[7,7]],ink);
        p.poly([[16,5],[25,9],[27,9],[26,17],[22,23],[16,27],[10,23],[6,17],[5,9],[8,9]],m);
        p.poly([[16,8],[23,11],[23,17],[20,21],[16,24],[12,22],[9,17],[9,11]],s);
        p.line(5,10,15,6,l,2);p.line(16,6,26,10,w,2);p.line(25,15,23,20,l);p.line(8,18,12,24,l);
        gem(p,16,15,6,m,l,w);p.dot(16,24,l);p.dot(7,11,w);p.dot(24,10,w);
    }
    function surge(p,[s,m,l,w]) {
        p.line(5,23,12,14,s,4);p.line(23,16,28,21,m,3);p.line(19,10,24,5,m,3);
        p.poly([[17,2],[8,15],[14,15],[11,29],[25,13],[19,13],[24,3]],ink);
        p.poly([[18,4],[12,13],[16,13],[14,24],[22,15],[17,15],[21,5]],m);
        p.line(18,6,14,12,l,2);p.line(17,14,15,21,l,2);p.dot(18,8,w);p.dot(20,15,w);
        gem(p,5,23,3,s,l,w);gem(p,27,20,3,s,m,w);sparkle(p,26,6,l);p.dot(5,14,l);
    }
    function vortex(p,[s,m,l,w]) {
        p.ring(16,16,13,ink,4);p.ring(16,16,12,s,3);
        const arcs=[[[3,13],[6,7],[13,4],[21,5],[25,10],[25,15],[22,18]],[[28,18],[25,24],[18,28],[11,27],[6,22],[6,17],[10,13]],[[8,15],[11,11],[16,9],[21,12],[22,17],[18,21],[14,19],[13,15],[16,13]]];
        arcs.forEach((xs,i)=>{for(let j=1;j<xs.length;j++)p.line(...xs[j-1],...xs[j],i===2?l:m,i===2?2:3)});
        p.line(8,7,12,5,w);p.line(24,24,20,26,l);p.line(20,12,21,15,w);p.dot(15,16,w);p.dot(6,23,l);p.dot(25,11,l);
    }
    function barrage(p,[s,m,l,w]) {
        for(const [x,y] of [[10,3],[19,5],[26,11],[28,20],[22,26]]){
            p.line(6,24,x,y,s,3);p.line(7,23,x,y,m,2);p.line(x-4,y+4,x,y,l,2);
            p.poly([[x-2,y],[x+2,y-1],[x+1,y+3],[x-2,y+3]],w);
        }
        p.poly([[4,27],[4,22],[8,18],[12,22],[9,27]],ink);p.poly([[6,26],[6,22],[8,20],[10,22],[8,26]],m);
        p.dot(8,22,l);p.dot(26,3,m);p.dot(29,15,w);
    }
    function warp(p,[s,m,l,w]) {
        p.poly([[7,27],[7,11],[13,5],[21,5],[27,11],[27,27],[22,29],[11,29]],ink);
        p.line(9,26,9,12,m,3);p.line(9,12,14,7,m,3);p.line(14,7,21,7,l,3);p.line(21,7,25,12,l,3);
        p.line(25,12,25,25,m,3);p.line(25,25,21,27,l,2);p.line(10,26,14,27,l,2);
        p.poly([[15,11],[20,12],[21,16],[19,19],[21,24],[13,24],[14,19],[12,16]],s);
        p.line(14,12,17,11,l);p.line(14,16,19,16,w,2);p.line(15,21,18,22,m);p.line(5,15,8,15,w);
        p.dot(23,9,w);sparkle(p,5,8,m);sparkle(p,28,21,l);p.dot(15,29,w);
    }
    function weapon(p,[s,m,l,w],kind) {
        if(kind==='rockets') {
            p.poly([[3,11],[7,7],[21,7],[26,10],[29,10],[29,19],[24,19],[21,21],[15,21],[13,27],[7,27],[8,20],[3,17]],ink);
            p.poly([[5,12],[8,9],[20,9],[23,12],[26,12],[26,17],[22,17],[20,19],[6,19],[5,16]],s);
            p.rect(8,10,13,3,m);p.rect(9,13,11,3,l);p.rect(11,14,7,1,w);
            p.rect(22,12,2,5,metal);p.rect(25,12,3,5,s);p.dot(27,13,w);p.rect(9,21,4,4,m);
            p.rect(4,13,4,3,dark);p.dot(19,17,w);
        } else if(kind==='burst') {
            p.poly([[3,9],[11,9],[13,7],[21,7],[23,9],[29,9],[30,17],[23,20],[17,20],[14,26],[9,26],[11,19],[4,18]],ink);
            p.rect(6,11,14,6,s);p.rect(16,9,7,10,dark);p.rect(24,10,5,2,l);p.rect(22,13,7,2,m);p.rect(24,16,5,2,l);
            p.line(8,12,16,12,l,2);p.rect(9,14,7,2,m);p.rect(12,20,3,4,metal);
            p.rect(19,11,1,6,w);p.dot(14,16,w);p.dot(26,10,w);p.dot(29,15,w);
        } else if(kind==='lance') {
            p.poly([[2,16],[6,11],[15,8],[26,6],[30,6],[30,10],[23,13],[20,18],[15,20],[10,25],[6,25],[8,19],[3,20]],ink);
            p.poly([[4,16],[7,12],[15,10],[26,8],[28,8],[28,10],[21,13],[18,17],[13,19],[9,23],[8,23],[10,18],[5,18]],s);
            p.line(7,15,26,9,m,3);p.line(11,13,26,9,l);p.line(19,11,28,8,w);
            p.rect(13,13,5,3,dark);p.rect(14,14,3,1,w);p.dot(8,16,l);p.dot(23,12,l);
        } else if(kind==='scatter') {
            p.poly([[3,12],[11,8],[17,9],[24,5],[29,6],[30,11],[27,16],[24,17],[22,22],[18,24],[14,22],[11,27],[6,27],[8,21],[4,18]],ink);
            p.poly([[5,13],[11,10],[17,11],[24,7],[27,8],[27,11],[24,15],[22,16],[20,21],[17,22],[14,20],[10,25],[8,25],[10,20],[6,17]],s);
            p.poly([[11,11],[14,12],[15,15],[24,8],[26,10],[23,13],[20,15],[21,17],[18,19],[16,15],[11,18],[8,16]],m);
            p.poly([[23,9],[26,9],[25,12],[22,13],[21,12]],l);p.line(11,12,13,15,l);p.dot(23,10,w);p.dot(17,19,w);p.rect(7,15,3,2,metal);
        } else {
            p.poly([[3,12],[8,8],[20,8],[25,11],[29,11],[29,16],[24,20],[15,20],[13,25],[8,25],[9,19],[4,18]],ink);
            p.poly([[5,12],[9,10],[20,10],[23,12],[27,12],[27,16],[23,18],[13,18],[11,23],[10,23],[11,17],[6,17]],s);
            p.rect(10,11,10,2,metal);p.rect(9,14,13,3,m);p.rect(11,14,8,1,l);
            p.rect(23,13,4,3,l);p.dot(25,13,w);p.dot(15,14,w);
        }
        p.dot(3,10,m);p.dot(29,21,l);
    }
    const icons=Object.freeze({dash,nova,missiles,mend,blink,cryo,rail,aegis,surge,vortex,barrage,warp,standard:weapon,rockets:weapon,burst:weapon,lance:weapon,scatter:weapon});
    const svgCache=new Map(), uriCache=new Map();
    function svg(id) {
        if(!Object.hasOwn(icons,id))return '';
        if(!svgCache.has(id)){
            const p=chip();icons[id](p,palettes[id],id);svgCache.set(id,p.markup());
        }
        return svgCache.get(id);
    }
    function uri(id) {
        const markup=svg(id);if(!markup)return '';
        if(!uriCache.has(id))uriCache.set(id,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup));
        return uriCache.get(id);
    }
    const api=Object.freeze({uri,svg,ids:Object.freeze(Object.keys(icons))});
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    else window.NeonAbilityArt=api;
})();
