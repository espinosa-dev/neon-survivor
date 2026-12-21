/* Original boss sprite painters. Coordinate origin at the sprite center.
 * Large shapes read at actual gameplay scale; +1 px bevels are intentional.
 */
(() => {
    'use strict';

    function guardian(p) {
        const ink = '#060b19', deep = '#0c2036', blue = '#1b4264', metal = '#367b9b',
            pale = '#79b5ca', frost = '#c9eef1', cyan = '#5cfbef', core = '#d9ffdb';
        // Orbital sentry, built around an open segmented magnetic track.
        p.ellipse(0, 0, 43, 35, ink);
        p.ellipse(0, -1, 40, 32, blue);
        p.ellipse(0, -4, 37, 28, metal);
        // These recesses are painted midnight to suggest the space inside the track.
        p.ellipse(0, 0, 32, 24, ink);
        p.ellipse(0, 0, 29, 21, '#111827');
        p.line(-38, 7, -27, 21, deep, 3);
        p.line(38, 7, 27, 21, deep, 3);
        p.line(-20, 27, 20, 27, deep, 2);
        for (const sign of [-1, 1]) {
            const x = n => sign * n;
            const face = (a, c) => p.poly(a.map(([u, v]) => [x(u), v]), c);
            // Faceted shield plates sit over the track, not wings.
            face([[25,-31],[41,-24],[47,-13],[45,3],[35,12],[24,4],[22,-11]], ink);
            face([[27,-28],[39,-21],[44,-12],[42,-1],[35,8],[28,4],[25,-11]], blue);
            face([[27,-28],[39,-21],[44,-12],[34,-13],[25,-19]], pale);
            face([[26,-18],[34,-12],[42,-11],[40,-2],[34,5],[29,2]], metal);
            p.line(x(29), -22, x(37), -18, frost);
            p.line(x(31), -9, x(36), -6, deep, 2);
            p.line(x(33), -2, x(39), -6, cyan, 2);
            p.dot(x(29), 1, pale); p.dot(x(40), -10, frost);
            face([[39,11],[43,19],[35,33],[18,39],[14,34],[26,22]], ink);
            face([[38,14],[39,20],[33,29],[20,35],[17,34],[28,23]], blue);
            p.line(x(20), 32, x(31), 27, metal, 2);
            p.line(x(33), 25, x(37), 19, pale);
            p.rect(Math.min(x(25), x(22)), 26, 4, 2, cyan);
            for (let i=0;i<3;i++) p.dot(x(28+i*3), 30-i*2, metal);
            // Underside cylinders framing the central probe.
            p.rect(Math.min(x(22), x(17)), -9, 6, 16, deep);
            p.rect(Math.min(x(21), x(18)), -7, 4, 12, pale);
            p.rect(Math.min(x(21), x(18)), -5, 4, 2, cyan);
            p.line(x(10), 13, x(21), 19, blue, 3);
        }
        p.poly([[-10,-34],[10,-34],[19,-22],[17,-4],[14,10],[9,27],[0,40],[-9,27],[-14,10],[-17,-4],[-19,-22]],ink);
        p.poly([[-9,-31],[8,-31],[16,-21],[12,-7],[10,14],[0,34],[-9,14],[-13,-7],[-16,-21]],blue);
        p.poly([[-9,-30],[8,-30],[14,-22],[9,-14],[-9,-14],[-15,-22]],pale);
        p.poly([[-11,-14],[12,-15],[13,-6],[8,3],[-8,3],[-13,-6]],deep);
        p.poly([[-8,-10],[8,-10],[10,-7],[5,-2],[-5,-2],[-10,-7]],cyan);
        p.line(-5,-8,4,-8,core,2); p.rect(-1,4,3,14,metal);
        p.line(0,11,0,20,cyan,2); p.dot(0,29,frost);
        p.rect(-5,-27,10,3,metal);
        for (const x of [-11, -7, 7, 11]) p.dot(x, -19, frost);
        p.rect(-5, -41, 10, 4, blue); p.rect(-3, -43, 6, 3, cyan);
        p.dot(-1, -44, frost);
    }

    function core(p) {
        const ink = '#130a1a', deep = '#271228', shadow = '#3b1c42', violet = '#603271',
            orchid = '#9855ae', silk = '#d392cf', white = '#fff3d4', green = '#8aff8f';
        // A suspension cage with three asymmetric magnet heads and a volatile green fissure.
        const arms = [
            [[-14,-12],[-29,-22],[-37,-13],[-34,10],[-26,19],[-21,12]],
            [[ 13,-16],[ 28,-31],[ 36,-26],[ 40,-9],[ 34,8],[ 25,13]],
            [[ 14,17],[ 33,17],[ 42,31],[ 34,43],[ 18,42],[ 8,29]]
        ];
        for (let i = 0; i < arms.length; i++) {
            const arm = arms[i];
            p.poly(arm, ink);
            p.poly([arm[0], arm[1], arm[2], arm[3], arm[5]], violet);
            p.line(...arm[1], ...arm[2], silk);
            p.line(...arm[2], ...arm[3], shadow, 2);
            p.line(...arm[3], ...arm[4], deep, 2);
            p.dot(arm[4][0]-1, arm[4][1]-2, orchid);
        }
        const heads = [[-36,4,10,16],[34,-21,10,17],[34,32,12,10]];
        for (const [x,y,rx,ry] of heads) {
            p.ellipse(x,y,rx,ry,ink); p.ellipse(x,y,rx-2,ry-2,shadow);
            p.ellipse(x-1,y-2,rx-4,ry-4,orchid); p.ellipse(x,y,rx-5,ry-5,deep);
            p.line(x,y-ry+5,x,y+ry-5,green,2);
            p.dot(x-3,y-ry+4,silk); p.dot(x+3,y+ry-5,silk);
            p.rect(x-rx+2,y,2,4,orchid);
        }
        // Central split mineral casing: rough outer faces, blinding fracture edge.
        p.poly([[2,-46],[13,-37],[23,-21],[26,7],[20,25],[8,39],[-5,46],[-19,31],[-24,9],[-21,-15],[-11,-31]],ink);
        p.poly([[2,-43],[12,-35],[20,-20],[23,7],[17,24],[7,36],[-6,42],[-16,29],[-21,9],[-18,-14],[-8,-30]],violet);
        p.poly([[1,-41],[-4,-26],[-16,-11],[-20,8],[-14,28],[-7,37],[-5,16],[-13,2],[-9,-10],[0,-24]],orchid);
        p.poly([[2,-38],[13,-29],[17,-16],[22,5],[14,24],[6,33],[8,14],[16,5],[10,-12],[11,-23]],shadow);
        p.poly([[1,-31],[9,-22],[4,-9],[13,3],[7,11],[5,26],[-6,37],[-3,18],[-10,1],[-3,-11],[-3,-21]],deep);
        p.poly([[1,-24],[5,-20],[1,-10],[11,4],[3,12],[2,24],[-3,30],[0,16],[-6,0],[-1,-10]],'#34bb78');
        p.line(0,-17,-1,-10,white,2); p.line(-2,-6,6,3,green,2);
        p.line(6,3,2,9,white,2); p.line(0,17,0,23,green,2);
        p.line(-18,10,-13,28,silk,2); p.line(9,-31,17,-16,orchid);
        p.line(-13,-3,-9,-8,silk); p.line(10,24,16,15,orchid);
        p.line(-11,9,-7,15,violet); p.line(14,-6,19,2,orchid);
        for (const [x,y] of [[-13,-15],[-14,-12],[-12,-11],[-15,22],[-11,25],[15,-13],[16,-9],[16,9],[15,11],[11,16],[-6,-27],[-8,-23],[-1,27],[4,21]]) p.dot(x,y,silk);
        for (const [x,y] of [[-9,38],[10,-26],[-29,19],[20,-33],[-27,-27],[45,18],[19,41],[-15,-36]]) p.dot(x,y,green);
        p.rect(-30,-4,4,2,deep); p.rect(26,-15,4,2,deep);
        p.line(22,28,29,25,silk);
    }

    function eternity(p) {
        const ink = '#0c0a18', deep = '#201824', iron = '#514058', ash = '#978099',
            ivory = '#e6caaa', white = '#fff7df', scar = '#b32550', red = '#ff5b67';
        const brass='#ed9b69', socket='#2c1f3a';
        // A broken hour dial and a long ceremonial mask: no insect anatomy.
        // Outer hour-dial bezel: charcoal frame, alternating brass and scarred wedges.
        p.poly([[-33,-39],[33,-39],[43,-28],[47,-14],[47,14],[38,31],[22,42],[-22,42],[-38,31],[-47,14],[-47,-14],[-43,-28]],ink);
        p.ellipse(0,-4,43,38,ink);
        p.ellipse(0,-5,40,35,iron);
        p.ellipse(0,-4,35,31,deep);
        p.ellipse(0,-5,30,26,'#211019');
        // Stepped architecture on the hour ring, cut into isolated wedges.
        for (let i=0; i<12; i++) {
            const theta = (i / 12) * Math.PI * 2;
            const x = Math.round(Math.cos(theta)*39), y = -5 + Math.round(Math.sin(theta)*35);
            const x2 = Math.round(Math.cos(theta)*31), y2 = -5 + Math.round(Math.sin(theta)*27);
            p.line(x, y, x2, y2, i%3 === 0 ? scar : ash, i%3 === 0 ? 3 : 1);
            if (i%2 === 0) p.dot(x, y, i%3 === 0 ? red : ivory);
            if(i%3===0){const u=Math.round(Math.cos(theta)*41),v=-5+Math.round(Math.sin(theta)*36);p.rect(u-1,v-1,3,3,brass);p.dot(u,v,white);}
        }
        for(const s of [-1,1]) {
            const x = n => s*n;
            const face = (a,c) => p.poly(a.map(([u,v])=>[x(u),v]), c);
            // Open stepped hooks, split at leg-like elbows without limbs.
            face([[12,-27],[21,-43],[35,-43],[45,-33],[38,-31],[31,-36],[25,-34],[20,-19]],ink);
            face([[14,-26],[22,-41],[34,-41],[41,-35],[36,-34],[31,-38],[24,-36],[19,-23]],ivory);
            p.line(x(23),-40,x(34),-40,white);
            p.line(x(25),-33,x(20),-25,ash,2);
            face([[28,-18],[43,-17],[47,-8],[43,1],[29,5],[24,1],[38,-5],[38,-10],[25,-12]],ink);
            face([[28,-16],[42,-15],[45,-8],[41,0],[32,2],[29,0],[40,-5],[40,-10],[29,-13]],iron);
            p.line(x(34),-14,x(42),-12,ivory);
            p.dot(x(42),-8,white); p.dot(x(40),-2,red);
            face([[24,11],[41,14],[45,26],[34,39],[18,43],[16,39],[26,30],[29,19]],ink);
            face([[26,14],[39,16],[42,26],[32,37],[20,40],[19,38],[28,30],[31,19]],ash);
            face([[31,17],[39,18],[42,26],[36,25],[33,21],[29,23]],ivory);
            p.line(x(29),34,x(35),30,red,2);
            p.dot(x(37),27,white); p.dot(x(23),38,scar);
            p.line(x(25),40,x(22),45,deep,2); p.dot(x(22),46,red);
        }
        for(const s of [-1,1]){p.line(s*24,-12,s*34,-4,socket,4);p.line(s*24,9,s*32,15,brass,2);p.rect(s===1?29:-33,0,4,3,red);}
        // Heavy stepped carapace, inset fractures and a horizontal time-slit.
        p.poly([[0,-45],[11,-38],[17,-25],[17,-14],[26,-4],[19,9],[13,21],[9,34],[0,46],[-9,34],[-13,21],[-19,9],[-26,-4],[-17,-14],[-17,-25],[-11,-38]],ink);
        p.poly([[0,-42],[9,-36],[15,-24],[12,-14],[22,-4],[16,6],[9,19],[7,31],[0,42],[-7,31],[-10,18],[-16,6],[-22,-4],[-13,-14],[-15,-24],[-9,-36]],iron);
        p.poly([[0,-41],[8,-36],[12,-27],[8,-17],[-1,-22],[-11,-17],[-13,-25],[-7,-35]],ivory);
        p.poly([[0,-39],[5,-35],[-1,-33],[-3,-27],[-8,-24],[-10,-26],[-5,-34]],white);
        p.poly([[-19,-5],[-10,-13],[-5,-11],[0,-6],[5,-11],[10,-13],[19,-5],[16,1],[8,3],[3,10],[-3,10],[-8,3],[-16,1]],deep);
        p.poly([[-17,-5],[-9,-7],[-4,-3],[4,-3],[9,-7],[17,-5],[10,-1],[6,0],[0,4],[-6,0],[-10,-1]],scar);
        p.line(-13,-5,-5,-2,red,2); p.line(5,-2,13,-5,red,2);
        p.rect(-3,-2,7,3,red); p.rect(-1,-1,3,2,white);
        p.line(-6,13,-4,22,ivory,2); p.line(6,13,4,22,ash,2);
        p.poly([[-6,14],[0,9],[6,14],[5,26],[0,32],[-5,26]],socket);
        p.line(0,13,0,26,scar,3); p.line(0,22,0,29,red,2);
        p.dot(0,27,white);p.rect(-2,33,5,2,brass);p.dot(0,37,white);
        for(const s of [-1,1]){p.line(s*11,-17,s*15,-11,brass,2);p.line(s*13,12,s*9,19,white);p.rect(s===1?10:-12,3,3,3,red);}
        for (const [x,y] of [[-13,-20],[-11,-17],[11,-20],[13,-17],[-17,4],[-15,7],[17,4],[15,7],[-7,29],[7,29],[-2,40],[2,40]]) p.dot(x,y,ivory);
        for (const [x,y] of [[-39,-28],[-32,-32],[41,-24],[-42,30],[43,32],[-16,42],[16,42]]) p.dot(x,y,red);
    }

    window.NeonBossArt = Object.freeze({ guardian, core, eternity });
})();
