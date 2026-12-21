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
        solar:['#6d403c','#c77536','#ffc166','#fff5b0'], starfall:['#59466e','#ad586a','#ff9e7a','#fff2c4'],
        mirror:['#215578','#48a9c2','#a2f6ff','#f4ffff'], rescue:['#654153','#d0658e','#ff9ac6','#fff0f8'],
        jammer:['#334e44','#65a057','#a7ff80','#f0ffda'], compass:['#40386b','#856fc6','#c6a9ff','#f9efff'],
        overclock:['#554b41','#ba9351','#ffe58c','#fff9d6'], harpoon:['#6a324c','#bd4e67','#ff8b99','#fff0ee'],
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
    function advanced(p,[s,m,l,w],id) {
        const {dot,rect,poly,line,circle,ring}=p;
        if(id==='solar') {
            poly([[4,26],[4,23],[16,8],[28,4],[25,15],[20,24],[11,29]],ink);
            poly([[5,25],[14,11],[26,5],[22,16],[17,22],[10,27]],m);
            poly([[8,25],[16,13],[25,6],[20,16],[16,21]],l);
            line(11,24,24,8,w,2);line(10,9,16,5,m,2);line(5,16,9,10,s,2);
            sparkle(p,25,19,l);dot(21,3,w);dot(15,26,s);
        } else if(id==='starfall') {
            ring(19,22,10,ink,3);ring(19,22,8,s,2);ring(19,22,7,m,1);
            poly([[5,4],[12,7],[20,14],[25,21],[20,28],[13,26],[11,20],[9,17]],ink);
            poly([[6,5],[20,17],[23,21],[19,26],[14,24],[13,18]],m);
            line(8,7,19,21,l,3);line(13,13,19,21,w,2);
            dot(25,11,l);dot(16,6,m);dot(6,16,w);sparkle(p,27,22,w);
        } else if(id==='mirror') {
            poly([[15,3],[25,7],[28,16],[24,26],[15,29],[6,24],[3,15],[8,7]],ink);
            poly([[15,5],[23,8],[26,16],[22,24],[15,27],[8,22],[6,15],[10,9]],s);
            poly([[15,5],[23,8],[25,15],[15,23],[9,18]],m);
            line(10,22,22,9,l,3);line(14,18,22,9,w);
            line(4,8,7,11,l,2);line(25,22,29,25,m,2);sparkle(p,6,25,w);dot(21,23,l);
        } else if(id==='rescue') {
            poly([[12,3],[20,3],[22,8],[26,8],[29,13],[29,22],[24,27],[8,27],[3,22],[3,13],[6,8],[10,8]],ink);
            rect(6,11,20,13,s);rect(10,13,12,10,m);rect(14,14,4,8,l);rect(12,16,8,4,l);
            rect(15,17,2,2,w);line(8,11,23,11,l);
            ring(16,7,4,m,2);rect(14,4,4,2,w);dot(8,22,w);dot(23,22,w);sparkle(p,26,6,l);
        } else if(id==='jammer') {
            ring(16,16,13,ink,3);ring(16,16,11,s,2);
            poly([[12,24],[15,10],[18,10],[22,24]],ink);line(16,11,14,24,m,2);line(17,11,20,24,l,2);
            line(13,24,21,24,w,2);gem(p,16,10,5,m,l,w);
            line(4,16,9,16,m,2);line(23,16,28,16,l,2);line(6,8,10,12,l,2);
            line(26,8,22,12,m,2);dot(6,20,w);dot(25,21,w);
        } else if(id==='compass') {
            ring(16,16,13,ink,4);ring(16,16,11,s,2);
            for(const [x,y,ex,ey] of [[16,13,16,3],[19,16,29,16],[16,19,16,29],[13,16,3,16]]) {
                line(x,y,ex,ey,m,4);line(x,y,ex,ey,l,2);dot(ex,ey,w);
            }
            gem(p,16,16,9,m,l,w);line(12,16,16,20,s);dot(17,15,w);dot(8,8,l);dot(24,24,l);
        } else if(id==='overclock') {
            ring(16,16,13,ink,5);ring(16,16,12,m,2);ring(16,16,9,s,2);
            poly([[16,4],[27,10],[25,14],[24,11],[18,8]],l);
            poly([[16,28],[5,22],[7,18],[8,21],[14,24]],l);
            poly([[18,8],[13,15],[16,15],[13,23],[22,14],[18,14]],w);
            dot(20,11,l);dot(6,13,w);dot(26,19,w);dot(23,23,m);
        } else {
            line(5,26,24,7,ink,6);line(6,25,24,7,m,4);line(7,24,24,7,l,2);
            poly([[18,8],[29,3],[27,14],[23,18],[23,13],[18,13]],ink);
            poly([[21,8],[27,5],[25,13],[23,14],[23,11],[20,11]],l);
            line(23,8,27,5,w);line(4,24,8,28,s,2);line(4,20,8,23,m,2);dot(5,27,w);dot(15,7,s);
        }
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

    const upgradePalettes = Object.freeze({
        cannon:['#52446f','#d37b43','#ffc568','#fff4ba'], trigger:['#563b69','#b761ab','#ff9bd0','#ffe9f8'],
        engine:['#333f75','#3d9ce0','#79e5fc','#f1ffff'], suit:['#233d60','#598cd2','#ade3ff','#edfaff'],
        magnet:['#832b49','#e2575e','#ff8d8a','#ffe0c3'], regen:['#244e4b','#40b184','#82f3ab','#e9ffd6'],
        helmet:['#324467','#6d92b6','#a8f3fa','#ecfeff'], recharge:['#363d7d','#6b7fec','#b8b8ff','#edf1ff'],
        xp:['#414179','#8e6eed','#ca9bff','#ffefff'], medkit:['#762f50','#d35974','#ff97a8','#fff3e6'],
        fang:['#332f5d','#8559c7','#bb91ff','#fff3ff'], orbNova:['#492f77','#af57ef','#f3a5ff','#fff0ff'],
        core:['#322858','#7e53cb','#c694fa','#fff1ff'], combine:['#244f69','#49a9c5','#a0f4e3','#eafff5'],
        multishot:['#24375a','#3e98eb','#84dffa','#f2ffff'], piercing:['#57315f','#bd56b2','#ff96de','#fff0ff'],
        accelerator:['#274e59','#4497bf','#87f7cd','#edffff'], removeSkill:['#582e43','#d16172','#ffa4a6','#fff0ee'], back:['#324466','#668dbb','#a6dcff','#edffff']
    });
    function upgradeArt(p,[s,m,l,w],id) {
        const {dot,rect,poly,line,circle,ring}=p;
        if(id==='cannon'){
            poly([[2,12],[5,7],[20,7],[23,9],[29,9],[30,22],[22,22],[19,24],[13,24],[12,28],[6,28],[7,23],[2,21]],ink);
            poly([[4,13],[7,9],[19,9],[22,12],[27,12],[27,19],[22,19],[19,22],[5,22]],s);
            rect(6,10,14,3,metal);rect(6,14,14,6,m);rect(8,15,12,2,l);rect(10,15,6,1,w);
            rect(21,11,3,10,dark);rect(24,12,4,8,metal);rect(27,13,2,6,l);
            rect(8,22,4,4,metal);rect(3,14,2,5,m);dot(23,13,w);dot(18,19,w);
        } else if(id==='trigger'){
            poly([[7,6],[24,6],[27,9],[27,16],[22,19],[21,26],[15,29],[9,27],[9,21],[14,20],[15,18],[6,17],[4,13],[4,9]],ink);
            rect(6,9,18,6,s);rect(8,8,15,3,m);rect(10,9,11,2,l);rect(23,10,3,6,metal);
            line(21,17,19,23,m,4);line(18,24,15,25,l,3);line(16,26,12,25,m,2);
            rect(9,12,5,3,w);rect(15,13,4,1,m);sparkle(p,26,22,l);dot(5,22,l);dot(26,5,w);
        } else if(id==='multishot'){
            for(const [x,y,bend] of [[12,8,-4],[15,16,0],[12,24,4]]){
                line(4,16,x,y,m,2);line(x,y,25,y+bend,s,5);line(x,y,26,y+bend,l,3);
                dot(26,y+bend,w);dot(27,y+bend,w);
            }
            rect(3,14,4,5,metal);
        } else if(id==='piercing'){
            for(const x of [11,21]){rect(x,5,4,22,ink);rect(x+1,7,2,18,s);rect(x,13,4,6,m);}
            line(3,16,28,16,l,3);line(9,16,28,16,w);dot(29,15,w);dot(29,16,w);dot(29,17,w);
            sparkle(p,13,12,l);sparkle(p,23,20,l);
        } else if(id==='accelerator'){
            for(const [y,x] of [[9,11],[16,5],[23,11]]){line(x,y,20,y,m,2);line(x+5,y,17,y,l);}
            poly([[15,12],[23,12],[29,16],[23,20],[15,20]],ink);
            poly([[17,14],[23,14],[27,16],[23,18],[17,18]],l);line(20,15,24,16,w,2);dot(6,10,s);dot(6,22,s);dot(29,15,w);
        } else if(id==='engine'){
            poly([[7,3],[14,3],[16,8],[18,3],[25,3],[27,7],[26,18],[23,22],[20,22],[16,18],[12,22],[8,22],[5,18],[5,7]],ink);
            for(const x of [6,18]){
                poly([[x+2,5],[x+7,5],[x+9,8],[x+8,17],[x+6,21],[x+2,20],[x,17],[x,8]],s);
                rect(x+1,8,7,5,metal);rect(x+3,6,4,2,l);rect(x+2,13,5,4,m);rect(x+3,15,3,3,w);
                poly([[x+1,20],[x+7,20],[x+6,26],[x+4,30],[x+3,26]],m);
                line(x+4,21,x+4,27,l,2);dot(x+4,23,w);
            }
            rect(14,11,4,5,metal);rect(15,12,2,2,l);
        } else if(id==='suit'){
            poly([[9,4],[12,4],[16,7],[20,4],[23,4],[27,8],[30,18],[26,23],[25,19],[24,28],[8,28],[7,19],[5,23],[2,18],[5,8]],ink);
            poly([[9,6],[12,6],[16,9],[20,6],[23,6],[26,9],[27,16],[24,19],[22,15],[22,26],[10,26],[10,15],[7,19],[5,16],[6,9]],s);
            poly([[8,9],[12,8],[16,11],[21,8],[24,9],[23,13],[19,16],[13,16],[9,13]],m);
            line(8,9,12,8,l,2);line(19,9,23,9,w);rect(13,17,6,7,metal);rect(14,19,4,3,l);rect(10,25,11,1,m);
            line(6,12,7,16,l);line(25,11,25,15,l);dot(16,21,w);
        } else if(id==='magnet'){
            poly([[4,6],[13,6],[13,18],[15,21],[18,21],[20,18],[20,6],[29,6],[29,19],[26,25],[21,28],[12,28],[7,25],[4,20]],ink);
            poly([[6,8],[11,8],[11,19],[14,23],[19,23],[22,19],[22,8],[27,8],[27,19],[24,24],[20,26],[13,26],[9,23],[6,19]],m);
            rect(6,8,5,6,metal);rect(22,8,5,6,metal);rect(6,8,5,2,w);rect(22,8,5,2,w);
            line(6,15,7,20,l,2);line(9,22,13,24,l,2);line(25,16,24,21,s,2);rect(14,24,5,1,l);
            gem(p,16,10,3,s,l,w);dot(15,5,l);dot(17,16,w);dot(3,13,l);dot(29,13,w);
        } else if(id==='regen'){
            poly([[11,4],[21,4],[25,8],[25,12],[28,15],[28,24],[24,28],[8,28],[4,24],[4,15],[8,12],[8,8]],ink);
            rect(12,6,8,3,metal);rect(10,8,12,4,s);rect(7,15,18,9,s);rect(10,12,12,13,m);
            poly([[10,19],[13,16],[15,19],[17,16],[18,21],[21,17],[23,18],[23,23],[9,23]],l);
            line(9,20,12,20,w);line(12,20,14,17,w);line(14,17,17,22,w);line(17,22,19,18,w);line(19,18,23,18,w);
            line(8,13,8,22,metal,2);line(24,15,24,22,l,2);rect(11,25,10,1,l);dot(12,9,w);
        } else if(id==='helmet'){
            poly([[9,4],[23,4],[28,9],[30,16],[28,23],[23,23],[21,28],[12,28],[9,23],[4,23],[2,16],[4,9]],ink);
            poly([[10,6],[22,6],[26,10],[28,16],[25,21],[22,21],[20,26],[13,26],[10,21],[6,21],[4,16],[6,10]],m);
            poly([[8,13],[15,12],[24,13],[24,20],[20,22],[12,22],[8,19]],s);
            line(6,10,10,7,l,2);line(10,7,17,6,w,2);line(18,7,23,8,metal,2);
            line(9,15,16,15,l,2);line(16,15,23,14,l,2);dot(23,14,w);
            rect(13,24,7,1,l);rect(5,15,2,4,metal);rect(26,15,2,4,metal);
        } else if(id==='recharge'){
            ring(16,16,14,ink,4);ring(16,16,12,m,2);ring(16,16,9,s,2);
            for(const [x,y] of [[16,3],[29,16],[16,29],[3,16]])rect(x-1,y-1,3,3,l);
            poly([[17,6],[10,17],[15,17],[13,26],[23,13],[18,13],[21,6]],ink);
            poly([[17,8],[13,15],[17,15],[16,21],[21,14],[17,14],[19,8]],l);
            line(17,9,14,14,w);dot(19,15,w);dot(7,7,l);dot(25,25,l);
        } else if(id==='xp'){
            poly([[6,6],[13,6],[13,4],[19,4],[19,6],[26,6],[26,12],[28,12],[28,19],[26,19],[26,25],[20,25],[20,28],[12,28],[12,25],[6,25],[6,19],[4,19],[4,12],[6,12]],ink);
            rect(8,8,16,16,s);rect(10,10,12,12,m);rect(11,11,10,10,s);rect(12,17,2,3,l);
            rect(15,14,2,6,m);rect(18,12,2,8,l);line(12,16,19,11,w);dot(19,12,w);
            for(const x of [11,16,21]){rect(x,6,1,2,l);rect(x,24,1,2,m);}
            for(const y of [11,16,21]){rect(6,y,2,1,l);rect(24,y,2,1,m);}
        } else if(id==='medkit'){
            poly([[5,9],[11,9],[11,5],[21,5],[21,9],[27,9],[30,12],[30,25],[27,28],[5,28],[2,25],[2,12]],ink);
            rect(13,7,6,3,metal);rect(5,11,22,14,s);rect(6,13,20,11,m);rect(6,11,20,2,l);
            rect(13,14,6,10,s);rect(11,16,10,6,s);rect(15,14,3,9,w);rect(12,17,9,3,w);
            rect(5,13,2,10,metal);rect(25,13,2,10,metal);dot(8,24,l);dot(23,24,l);dot(6,12,w);
        } else if(id==='fang'){
            ring(16,16,12,m,2);ring(16,16,9,s,2);gem(p,16,16,6,m,l,w);
            for(const [x,y] of [[6,8],[24,22]]){poly([[x-4,y],[x,y-4],[x+5,y],[x-1,y+5]],ink);line(x-2,y+2,x+3,y-1,l,2);dot(x+1,y-1,w);}
        } else if(id==='orbNova'){
            ring(16,16,13,s,2);ring(16,16,12,m,2);ring(16,16,8,m,1);
            gem(p,16,16,7,m,l,w);gem(p,6,8,4,s,l,w);gem(p,26,23,4,s,l,w);sparkle(p,23,6,w);dot(7,25,l);
        } else if(id==='core'){
            gem(p,16,16,14,s,m,w);gem(p,16,16,10,m,l,w);
            poly([[16,7],[22,14],[18,22],[14,24],[11,15]],s);line(16,9,13,15,l,2);line(13,15,15,21,m);line(16,12,18,15,w,2);
            sparkle(p,5,10,l);sparkle(p,26,22,l);
        } else if(id==='removeSkill'){
            poly([[9,7],[23,7],[25,10],[25,24],[21,28],[11,28],[7,24],[7,10]],ink);
            rect(9,11,14,13,s);rect(10,11,12,2,m);rect(11,24,10,2,m);
            line(12,14,20,22,l,3);line(20,14,12,22,l,3);dot(16,18,w);dot(22,5,l);
            line(6,9,26,9,m,3);line(9,8,24,8,l);rect(13,4,6,2,s);dot(15,5,w);sparkle(p,28,19,w);
        } else if(id==='combine'){
            gem(p,9,12,8,s,l,w);gem(p,23,12,8,s,l,w);gem(p,16,22,8,m,l,w);line(14,11,18,11,l,2);
            dot(16,12,w);sparkle(p,16,6,m);dot(4,23,l);dot(28,23,l);
        } else {
            poly([[13,5],[3,14],[13,23],[13,18],[22,18],[25,20],[25,24],[29,24],[29,19],[25,13],[13,13]],ink);
            poly([[12,8],[6,14],[12,20],[12,17],[23,17],[27,21],[27,19],[24,15],[12,15]],m);
            line(7,14,11,11,l);line(11,15,22,15,l);dot(10,13,w);dot(26,21,w);dot(24,9,l);dot(20,23,s);
        }
    }
    // Pixel glyphs are authored individually; shared colour families tell roles apart.
    const classPalettes=Object.freeze({
        aurora:['#235852','#4cb69a','#94ffe1','#edfff6'],
        bastion:['#61383d','#ca7654','#ffcb88','#fff1c8'],
        vector:['#323a78','#687be0','#a4d6ff','#f0f9ff'],
        harpoon:['#583471','#a968ca','#edb7ff','#fff3ff']
    });
    const classGlyphs=Object.freeze({
        aurora_lattice:[[[16,7],[16,23]],[[8,15],[24,15]],[[10,7],[5,11],[5,19],[10,23]],[[22,7],[27,11],[27,19],[22,23]]],
        aurora_tonic:[[[13,5],[21,5],[21,10],[25,15],[25,25],[8,25],[8,15],[13,10],[13,5]],[[11,20],[22,20]],[[16,14],[16,23]]],
        aurora_prism:[[[16,4],[28,14],[24,24],[16,28],[8,24],[4,14],[16,4]],[[10,13],[22,13]],[[12,17],[20,17]],[[16,10],[16,22]]],
        aurora_sanctum:[[[5,25],[5,12],[16,5],[27,12],[27,25]],[[8,24],[24,24]],[[11,19],[16,12],[21,19]],[[16,13],[16,23]]],
        aurora_pulse:[[[4,17],[10,17],[13,10],[17,24],[20,13],[23,17],[28,17]],[[13,5],[19,5]],[[13,28],[19,28]]],
        aurora_suture:[[[16,25],[5,14],[5,10],[9,6],[14,6],[16,9],[18,6],[23,6],[27,10],[27,14],[16,25]],[[11,16],[21,16]],[[16,12],[16,20]]],
        bastion_bulwark:[[[5,11],[5,20],[10,24],[16,28],[22,24],[27,20],[27,11],[16,5],[5,11]],[[9,14],[16,10],[23,14]],[[16,11],[16,23]]],
        bastion_aegis:[[[5,21],[5,12],[11,7],[16,11],[21,7],[27,12],[27,21],[16,26],[5,21]],[[10,16],[16,13],[22,16]],[[10,19],[16,22],[22,19]]],
        bastion_ram:[[[4,10],[14,10],[19,6],[28,16],[19,26],[14,22],[4,22]],[[7,16],[23,16]],[[18,12],[23,16],[18,20]]],
        bastion_quake:[[[4,24],[10,16],[14,25],[20,13],[21,23],[27,8]],[[5,8],[9,12]],[[15,6],[17,9]],[[23,23],[28,24]]],
        bastion_ricochet:[[[5,21],[10,11],[20,11],[25,6]],[[10,11],[17,22],[26,22]],[[20,5],[26,5],[26,12]],[[23,18],[27,22],[23,26]]],
        bastion_contract:[[[16,26],[6,21],[6,11],[16,5],[26,11],[26,21],[16,26]],[[11,10],[11,19],[16,22],[21,19],[21,10]],[[10,15],[22,15]]],
        vector_afterburn:[[[3,11],[10,11]],[[5,21],[11,21]],[[9,7],[18,16],[9,25]],[[17,7],[27,16],[17,25]]],
        vector_reversal:[[[8,8],[6,16],[11,23],[22,23],[26,19]],[[7,8],[15,8]],[[8,8],[7,15]],[[26,12],[20,12],[20,17]]],
        vector_lens:[[[5,16],[10,9],[16,6],[22,9],[27,16],[22,23],[16,26],[10,23],[5,16]],[[11,16],[16,11],[21,16],[16,21],[11,16]],[[5,7],[9,5]]],
        vector_slingshot:[[[6,24],[11,19],[18,21],[25,17],[26,12],[22,7],[17,6],[12,8]],[[15,10],[11,8],[12,4]],[[21,14],[26,12],[28,16]]],
        vector_split:[[[15,16],[7,9],[2,9]],[[15,16],[23,23],[29,23]],[[15,16],[7,23],[2,23]],[[15,16],[23,9],[29,9]],[[15,9],[15,23]]],
        vector_overdrive:[[[17,5],[10,16],[16,16],[13,27],[24,13],[18,13],[21,5]],[[5,11],[9,9]],[[23,23],[27,21]]],
        harpoon_tether:[[[8,24],[24,8]],[[18,8],[25,7],[24,14]],[[6,18],[7,25],[14,26]],[[5,28],[11,27]]],
        harpoon_needle:[[[4,16],[27,16]],[[23,12],[28,16],[23,20]],[[8,11],[8,21]],[[16,10],[16,22]]],
        harpoon_salvo:[[[5,24],[12,16],[12,8]],[[13,24],[19,15],[19,6]],[[21,24],[26,16],[26,10]],[[11,9],[12,5],[15,10]],[[17,8],[20,4],[22,7]]],
        harpoon_lance:[[[5,25],[17,13],[23,6],[27,5],[26,9],[19,15],[5,25]],[[12,13],[19,20]],[[7,18],[13,24]],[[22,7],[24,10]]],
        harpoon_mine:[[[11,8],[21,8],[25,13],[25,22],[20,26],[12,26],[7,22],[7,13],[11,8]],[[16,5],[16,12]],[[11,18],[21,18]],[[16,13],[16,23]]],
        harpoon_scatter:[[[6,6],[13,12]],[[16,4],[16,12]],[[26,6],[20,12]],[[28,16],[21,16]],[[26,26],[20,20]],[[16,28],[16,21]],[[6,26],[12,20]],[[4,16],[11,16]]]
    });
    function classIcon(p,[s,m,l,w],id){
        const {line,dot,ring,poly}=p;
        poly([[9,3],[23,3],[29,9],[29,23],[23,29],[9,29],[3,23],[3,9]],ink);
        poly([[10,5],[22,5],[27,10],[27,22],[22,27],[10,27],[5,22],[5,10]],s);
        ring(16,16,12,m,1);
        for(const points of classGlyphs[id]) {
            for(let i=1;i<points.length;i++){
                const [x,y]=points[i-1],[u,v]=points[i];
                line(x,y,u,v,ink,4);line(x,y,u,v,l,2);
            }
            const [x,y]=points[0];dot(x,y,w);
        }
        dot(4,5,w);dot(27,26,m);dot(29,25,m);
    }
    const icons=Object.freeze({dash,nova,missiles,mend,blink,cryo,rail,aegis,surge,vortex,barrage,warp,solar:advanced,starfall:advanced,mirror:advanced,rescue:advanced,jammer:advanced,compass:advanced,overclock:advanced,harpoon:advanced,standard:weapon,rockets:weapon,burst:weapon,lance:weapon,scatter:weapon,...Object.fromEntries(Object.keys(upgradePalettes).map(id=>[id,upgradeArt])),...Object.fromEntries(Object.keys(classGlyphs).map(id=>[id,classIcon]))});
    const svgCache=new Map(), uriCache=new Map();
    function svg(id) {
        if(!Object.hasOwn(icons,id))return '';
        if(!svgCache.has(id)){
            const p=chip();icons[id](p,palettes[id] || upgradePalettes[id] || classPalettes[id.split("_")[0]],id);svgCache.set(id,p.markup());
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
