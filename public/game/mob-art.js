(() => {
    'use strict';
    // Original NEON silhouettes. Coordinates are centered on a 48x48 pixel canvas.
    const OUT = '#0a0c1a', STEEL = '#323b54', STEEL_LIT = '#6f83a0', WHITE = '#f2fbff';
    const make = (dark, metal, light, lamp) => ({ dark, metal, light, lamp });
    const hues = {
        rose: make('#502346', '#ae4270', '#ed7c9e', '#ffecf4'),
        violet: make('#393070', '#6359aa', '#aa91f3', '#efdfff'),
        amber: make('#623a2a', '#b17240', '#efbe75', '#fff2b0'),
        green: make('#234c42', '#41876d', '#88d595', '#e3ffc7'),
        ember: make('#562a35', '#b74943', '#ff8966', '#fff0bd'),
        mint: make('#16494f', '#378b86', '#79dbc2', '#cefff0'),
        blue: make('#234369', '#457fb5', '#88c4e7', '#ddfbff'),
        mauve: make('#3f294e', '#785481', '#cd83c5', '#ffe1fd'),
        dusk: make('#38243d', '#68506a', '#be795a', '#ffdf9a'),
        ice: make('#2c405b', '#4c799a', '#a8d7e2', '#f0faff')
    };
    const mirror = (points, side) => points.map(([x, y]) => [x * side, y]);
    function plate(p, points, c) {
        p.poly(points, c);
        for (let i = 0; i < points.length; i++) {
            const a = points[i], b = points[(i + 1) % points.length];
            p.line(a[0], a[1], b[0], b[1], OUT, 2);
        }
    }
    function seam(p, c, x1, y1, x2, y2) { p.line(x1, y1, x2, y2, c, 1) }
    function bolts(p, c, points) { for (const [x, y] of points) p.dot(x, y, c) }
    function vents(p, x, y, count, c, span = 4) {
        for (let i = 0; i < count; i++) {
            p.rect(x, y + i * 2, span, 1, OUT);
            p.dot(x + span - 1, y + i * 2, c);
        }
    }
    function eye(p, x, y, w, c) {
        p.rect(x - w - 2, y - 3, 2 * w + 5, 7, OUT);
        p.rect(x - w - 1, y - 1, 2 * w + 3, 4, c.dark);
        p.rect(x - w, y, 2 * w + 1, 2, c.light);
        p.rect(x - 1, y, 3, 2, c.lamp);
        p.dot(x, y, WHITE);
    }
    function node(p, x, y, r, c) {
        p.ellipse(x, y, r + 2, r + 2, OUT);
        p.ellipse(x, y, r, r, c.dark);
        p.ellipse(x - 1, y - 1, r - 1, r - 1, c.metal);
        p.rect(x - 1, y - 2, 3, 3, c.light);
        p.dot(x - 1, y - 2, c.lamp);
    }

    // Compact survey spheroid with nacelles and segmented imaging shutter.
    function drone(p) {
        const c = hues.rose;
        for (const s of [-1, 1]) {
            plate(p, mirror([[6,-6],[13,-11],[21,-7],[22,3],[16,8],[9,4]],s), STEEL);
            p.poly(mirror([[10,-5],[14,-9],[20,-6],[18,-3],[13,-2]],s), STEEL_LIT);
            p.poly(mirror([[11,4],[17,7],[20,3],[19,0],[16,1]],s), c.dark);
            p.rect(s === 1 ? 17 : -19, 1, 3, 2, c.light);
        }
        plate(p,[[-8,-13],[8,-13],[14,-6],[14,6],[9,13],[4,14],[1,20],[-3,20],[-5,14],[-11,11],[-15,5],[-14,-6]],c.dark);
        p.poly([[-7,-11],[7,-11],[12,-5],[10,3],[6,0],[-8,2],[-12,-3]],c.metal);
        seam(p,c.light,-9,-8,-4,-11); seam(p,c.light,-4,-11,6,-11);
        p.rect(-3,12,3,7,STEEL); bolts(p,c.light,[[-12,0],[10,-5],[-7,10],[4,10],[6,-8],[-1,-5]]);
        eye(p,0,1,7,c);
        p.rect(-4,7,8,2,OUT); bolts(p,c.metal,[[-3,8],[-1,8],[1,8],[3,8]]);
    }

    // Lean, fast knife-skater with no round chassis.
    function runner(p) {
        const c = hues.rose;
        for (const s of [-1,1]) {
            plate(p,mirror([[6,-4],[15,-2],[21,11],[21,19],[15,11],[8,9],[5,4]],s),c.dark);
            p.poly(mirror([[9,-1],[14,0],[19,11],[15,7],[10,6]],s),c.light);
            seam(p,c.metal,s*14,6,s*20,13);
            bolts(p,c.lamp,mirror([[13,3],[16,7]],s));
        }
        plate(p,[[-4,-20],[4,-20],[9,-12],[10,0],[6,11],[4,18],[-3,18],[-7,10],[-10,1],[-9,-12]],'#4d244c');
        p.poly([[-4,-18],[4,-18],[7,-10],[2,-7],[-5,-8],[-7,-11]],'#ee5fa7');
        p.poly([[-5,4],[3,4],[7,2],[5,11],[1,16],[-2,15]],'#973769');
        eye(p,0,-4,4,c); seam(p,c.light,-2,7,-1,13); seam(p,c.dark,6,6,3,13);
        p.rect(-1,15,3,3,c.lamp);
    }

    // A broad, tracked siege block with staggered violet reactive tiles.
    function tank(p) {
        const c = hues.violet;
        for (const s of [-1,1]) {
            plate(p,mirror([[10,-14],[17,-16],[22,-10],[22,11],[18,18],[10,16]],s),STEEL);
            for (let y=-10; y<=12; y+=4) {
                p.rect(s > 0 ? 16 : -21,y,6,3,'#151c31');
                p.dot(s*19,y,STEEL_LIT); p.dot(s*18,y,c.metal);
            }
        }
        plate(p,[[-11,-16],[-7,-21],[7,-21],[12,-16],[15,1],[12,17],[8,20],[-8,20],[-14,15],[-15,-3]],c.dark);
        p.poly([[-10,-15],[-7,-19],[6,-19],[10,-16],[12,-7],[8,-3],[-9,-4],[-12,-7]],c.metal);
        seam(p,c.light,-7,-19,6,-19);
        for (const s of [-1,1]) {
            p.poly(mirror([[6,1],[12,-1],[11,12],[8,17],[5,13]],s),c.metal);
            seam(p,c.light,s*10,3,s*10,9);
            vents(p,s > 0 ? 7 : -11,9,3,c.light,4);
        }
        p.poly([[-6,1],[6,1],[6,13],[0,16],[-6,13]],STEEL);
        eye(p,0,-7,7,c); node(p,0,8,3,c);
        bolts(p,c.lamp,[[-8,-14],[7,-14],[-10,15],[9,15]]);
    }

    // Floating twin-gun platform with replaceable brass jackets.
    function shooter(p) {
        const c=hues.amber;
        for (const s of [-1,1]) {
            plate(p,mirror([[6,-7],[11,-13],[19,-13],[22,-7],[20,0],[18,14],[14,20],[9,16],[10,3]],s),c.dark);
            p.poly(mirror([[13,-11],[18,-11],[20,-7],[17,-4],[12,-5]],s),c.light);
            p.poly(mirror([[12,-1],[18,-1],[18,10],[15,17],[12,14]],s),c.metal);
            seam(p,c.light,s*16,2,s*16,13);
            p.rect(s===1 ? 13 : -16,15,4,3,c.lamp);
            bolts(p,c.dark,mirror([[14,-9],[17,-8],[16,5],[16,9]],s));
        }
        plate(p,[[-8,-12],[-5,-17],[5,-17],[9,-12],[10,7],[4,13],[-5,13],[-10,6]],STEEL);
        p.poly([[-7,-11],[-5,-15],[4,-15],[7,-12],[7,-5],[-7,-4]],STEEL_LIT);
        node(p,0,1,5,c); p.rect(-2,9,4,2,c.light);
        bolts(p,c.lamp,[[-5,-12],[5,-10],[-6,5],[6,5]]);
    }

    // Organic glass pods with asymmetric fracture cuts and shared bio-lumen.
    function splitter(p) {
        const c=hues.green;
        for (const s of [-1,1]) {
            plate(p,mirror([[3,-11],[12,-18],[19,-13],[22,-4],[19,6],[22,12],[13,21],[4,17],[2,5]],s),c.dark);
            p.poly(mirror([[7,-11],[12,-15],[16,-12],[19,-4],[14,1],[8,-1]],s),c.metal);
            p.poly(mirror([[9,7],[15,6],[19,12],[12,18],[7,14]],s),c.metal);
            seam(p,c.light,s*12,-15,s*16,-11); seam(p,c.light,s*11,16,s*17,12);
            p.line(s*8,6,s*14,9,OUT,1); p.line(s*14,9,s*16,5,OUT,1);
            bolts(p,c.lamp,mirror([[13,-9],[15,-6],[13,11],[12,13],[17,12],[19,-2]],s));
        }
        plate(p,[[-5,-15],[4,-15],[8,-7],[5,-1],[8,8],[3,16],[-3,16],[-8,9],[-6,-1],[-8,-9]],STEEL);
        p.line(-1,-13,1,12,c.metal,3); node(p,0,-3,4,c); node(p,0,9,2,c);
        bolts(p,c.light,[[-3,1],[4,2],[-3,13]]);
    }

    // Armored ram: pointed prow and open thrust exhaust with thermal flecks.
    function charger(p) {
        const c=hues.ember;
        plate(p,[[0,-23],[5,-18],[11,-10],[20,-3],[21,12],[15,18],[9,14],[5,20],[-5,20],[-9,14],[-15,18],[-21,12],[-20,-3],[-11,-10],[-5,-18]],c.dark);
        for (const s of [-1,1]) {
            p.poly(mirror([[7,-11],[18,-3],[19,10],[15,15],[12,12],[10,2]],s),c.metal);
            seam(p,c.light,s*9,-9,s*17,-3);
            p.poly(mirror([[9,2],[15,5],[15,13],[12,11]],s),STEEL);
            vents(p,s>0?12:-16,6,3,c.light,4);
            bolts(p,c.lamp,mirror([[17,0],[16,2],[10,-5]],s));
        }
        plate(p,[[-3,-18],[0,-21],[4,-17],[6,-10],[4,-4],[7,10],[4,14],[-4,14],[-7,10],[-4,-3],[-6,-10]],c.metal);
        p.poly([[-3,-16],[0,-19],[3,-16],[0,-4],[-3,-8]],c.light);
        p.rect(-3,14,7,4,OUT); p.rect(-2,16,5,3,c.light); p.rect(-1,18,3,3,c.lamp);
        eye(p,0,-1,4,c);
    }

    // Long single-lens needle with lateral heat sinks.
    function sniper(p) {
        const c=hues.amber;
        for (const s of [-1,1]) {
            plate(p,mirror([[4,4],[12,-3],[19,-1],[20,10],[16,16],[9,13],[6,18]],s),STEEL);
            p.poly(mirror([[8,6],[12,-1],[18,0],[17,4],[12,7]],s),c.dark);
            vents(p,s>0?12:-17,5,4,c.metal,5);
            seam(p,STEEL_LIT,s*10,15,s*16,14);
        }
        plate(p,[[-4,-8],[-3,-21],[3,-21],[4,-8],[8,-4],[8,7],[5,17],[2,22],[-2,22],[-5,17],[-8,7],[-8,-4]],c.dark);
        p.rect(-2,-20,5,10,c.metal); p.rect(-1,-20,2,10,c.light);
        p.rect(-2,-19,4,2,OUT); p.dot(0,-18,c.lamp);
        p.poly([[-6,-4],[-2,-8],[2,-8],[6,-4],[4,4],[-4,4]],c.light);
        node(p,0,-1,4,c);
        p.poly([[-5,8],[5,8],[3,17],[0,20],[-3,17]],c.metal);
        seam(p,c.light,-2,10,-1,16); bolts(p,c.lamp,[[-5,-4],[5,-4],[-3,8],[3,8]]);
    }

    // Eel-like leech with off-axis tail and filament paddles.
    function leech(p) {
        const c=hues.mint;
        const spine=[[-1,-14],[7,-12],[12,-7],[10,1],[5,6],[-4,7],[-7,12],[-3,15],[4,15],[11,11],[15,13],[10,18],[4,21],[-6,20],[-13,14],[-13,9],[-8,4],[-10,-3],[-8,-10]];
        plate(p,spine,c.dark);
        p.poly([[-2,-12],[5,-10],[10,-7],[7,-1],[2,3],[-7,4],[-8,-3],[-6,-9]],c.metal);
        seam(p,c.light,-6,-9,-2,-12); seam(p,c.light,-2,-12,4,-10);
        p.line(-10,7,-7,5,c.light,2); p.line(-10,8,-9,14,c.metal,2); p.line(-9,14,-4,18,c.light,2);
        p.line(-4,18,5,18,c.metal,2); seam(p,c.light,5,18,11,14);
        p.poly([[-8,-5],[-16,-3],[-20,1],[-11,1]],c.metal);
        p.poly([[7,-6],[14,-9],[19,-8],[13,-3],[8,-2]],c.metal);
        eye(p,0,-5,4,c); bolts(p,c.lamp,[[-6,-8],[5,-2],[0,1],[-8,10],[-6,14],[-2,17],[4,17],[9,14],[-14,-1],[14,-6]]);
    }

    // Blue vault with offset fins framing a locked, readable segmented core.
    function warden(p) {
        const c=hues.blue;
        for (const s of [-1,1]) {
            plate(p,mirror([[9,-14],[15,-20],[20,-16],[22,-9],[20,0],[22,12],[18,18],[12,19],[10,11]],s),STEEL);
            p.poly(mirror([[13,-15],[15,-18],[19,-15],[20,-8],[16,-6]],s),c.metal);
            p.poly(mirror([[12,3],[18,1],[20,11],[17,16],[14,15]],s),c.metal);
            seam(p,c.light,s*17,-13,s*19,-9);
            vents(p,s>0?14:-18,8,3,c.light,4);
            bolts(p,c.lamp,mirror([[16,-14],[17,-11],[18,13]],s));
        }
        plate(p,[[-9,-18],[9,-18],[14,-11],[13,11],[7,20],[-7,20],[-13,11],[-14,-11]],c.dark);
        p.poly([[-8,-16],[8,-16],[12,-11],[10,-3],[-10,-3],[-12,-11]],c.metal);
        p.poly([[-9,7],[9,7],[10,11],[6,18],[-6,18],[-10,11]],c.metal);
        seam(p,c.light,-8,-16,8,-16);
        node(p,0,1,7,c); p.rect(-4,12,9,2,OUT); p.rect(-3,12,7,1,c.light);
        bolts(p,c.lamp,[[-9,-10],[9,-10],[-10,9],[10,9],[0,-12],[0,16]]);
    }

    // Herald / burst: split lunar turrets suspended around a jewel.
    function herald(p) {
        const c=hues.mauve;
        for (const s of [-1,1]) {
            plate(p,mirror([[8,-18],[15,-23],[21,-18],[23,-11],[19,-4],[19,6],[22,13],[18,20],[12,19],[8,13],[13,5],[13,-5]],s),c.dark);
            p.poly(mirror([[12,-17],[16,-20],[20,-16],[21,-11],[17,-6],[15,-11]],s),c.metal);
            p.poly(mirror([[16,7],[19,10],[19,15],[17,17],[13,16]],s),c.metal);
            seam(p,c.light,s*15,-20,s*20,-15); seam(p,c.light,s*18,10,s*19,14);
            node(p,s*17,-8,3,c); node(p,s*16,14,2,c);
            bolts(p,c.light,mirror([[20,-12],[17,2],[16,4]],s));
        }
        plate(p,[[0,-19],[6,-16],[10,-8],[9,3],[7,13],[3,20],[0,23],[-4,19],[-8,13],[-10,4],[-10,-7],[-6,-15]],c.dark);
        p.poly([[0,-16],[5,-13],[8,-7],[6,0],[-6,0],[-8,-6],[-6,-12]],c.metal);
        p.poly([[-7,5],[7,5],[5,13],[1,20],[-2,18],[-5,13]],c.metal);
        node(p,0,0,5,c); seam(p,c.light,0,-15,4,-11); bolts(p,c.lamp,[[-6,-8],[5,-7],[-3,8],[3,8],[0,15]]);
    }

    // Reaver / ram: space salvage harvester with two low-angled chopping claws.
    function reaver(p) {
        const c=hues.dusk;
        for (const s of [-1,1]) {
            plate(p,mirror([[9,-10],[16,-13],[20,-9],[23,0],[22,10],[17,20],[12,20],[15,12],[14,5],[10,7]],s),c.dark);
            p.poly(mirror([[13,-10],[16,-11],[19,-8],[21,-1],[19,7],[16,5]],s),c.metal);
            p.poly(mirror([[20,6],[20,10],[17,18],[15,18],[17,11]],s),c.light);
            seam(p,c.light,s*17,-9,s*20,-4); vents(p,s>0?15:-18,-2,3,c.light,3);
            bolts(p,c.lamp,mirror([[19,8],[17,14],[15,-9]],s));
        }
        plate(p,[[0,-23],[7,-21],[11,-13],[12,-2],[9,11],[6,17],[2,21],[-3,21],[-8,16],[-10,8],[-12,-4],[-10,-13],[-6,-21]],c.dark);
        p.poly([[-5,-19],[1,-21],[6,-19],[9,-13],[9,-6],[6,-2],[-9,-6],[-8,-13]],c.metal);
        p.poly([[-9,3],[-4,6],[-1,17],[-5,16],[-8,11]],c.light);
        p.poly([[8,4],[4,8],[2,17],[7,13]],c.metal);
        seam(p,c.light,-5,-19,2,-20); seam(p,c.light,5,-18,8,-14);
        eye(p,0,-5,6,c); node(p,0,10,3,c);
        bolts(p,c.lamp,[[-7,-12],[7,-11],[-6,10],[6,10]]);
    }

    // Oracle / ranged: asymmetrical antenna surrounded by a faceted lens.
    function oracle(p) {
        const c=hues.ice;
        p.line(-16,-11,-20,-20,OUT,5); p.line(-16,-11,-20,-20,c.metal,2); p.dot(-20,-20,c.lamp);
        p.line(11,-12,14,-20,OUT,5); p.line(11,-12,14,-20,c.metal,2); p.dot(14,-20,c.lamp);
        plate(p,[[-6,-17],[6,-17],[22,-7],[21,4],[13,13],[9,22],[2,19],[-4,21],[-9,14],[-20,7],[-23,-4],[-16,-12]],c.dark);
        p.poly([[-6,-15],[6,-15],[19,-7],[16,-3],[9,-5],[0,-9],[-7,-7],[-18,-6],[-15,-10]],c.metal);
        p.poly([[-21,-3],[-15,-5],[-9,-1],[-12,6],[-16,7],[-19,3]],c.light);
        p.poly([[14,-3],[20,-5],[19,4],[13,10],[8,7]],c.metal);
        p.poly([[-8,9],[-2,11],[8,9],[10,16],[7,20],[2,17],[-3,19],[-6,15]],c.metal);
        seam(p,c.light,-14,-10,-6,-15); seam(p,c.light,9,-12,16,-7);
        p.ellipse(0,0,11,9,OUT); p.ellipse(0,0,9,7,c.metal);
        seam(p,c.light,-5,-5,4,-5); node(p,0,0,5,c);
        p.rect(-3,12,7,2,OUT); p.rect(-2,12,5,1,c.light);
        bolts(p,c.lamp,[[-18,1],[-15,4],[-8,-2],[7,-2],[13,-2],[17,1],[-11,7],[8,13],[2,16]]);
    }

    // Reinforcement silhouettes remain identifiable without relying on color.
    function pincher(p) {
        const c = hues.mauve;
        for (const s of [-1, 1]) {
            plate(p, mirror([[5,-2],[12,-18],[21,-16],[19,-10],[13,-11],[13,1],[9,9]],s),c.dark);
            seam(p,c.light,s*12,-15,s*17,-14); bolts(p,c.lamp,[[s*18,-14],[s*9,4]]);
        }
        plate(p,[[0,-11],[7,-5],[8,8],[4,17],[-4,17],[-8,8],[-7,-5]],c.metal);
        eye(p,0,-1,4,c); vents(p,-2,7,3,c.light,5);
    }
    function bomber(p) {
        const c = hues.amber;
        plate(p,[[-9,-19],[9,-19],[17,-12],[21,-2],[16,12],[9,19],[-9,19],[-16,12],[-21,-2],[-17,-12]],c.dark);
        for (const s of [-1,1]) {
            plate(p,mirror([[8,-11],[16,-10],[19,0],[13,13],[8,9]],s),c.metal);
            vents(p,s>0?13:-16,-4,5,c.light,3);
        }
        node(p,0,-1,9,c); bolts(p,c.lamp,[[-5,-15],[5,-15],[-5,14],[5,14]]);
        seam(p,'#ff553d',-6,13,6,13);
    }
    function venom(p) {
        const c = make('#26382c','#5e8848','#b8f957','#f1ffb1');
        plate(p,[[-7,-15],[7,-15],[11,-6],[8,11],[4,20],[-4,20],[-8,11],[-11,-6]],c.dark);
        for(const s of [-1,1]) {
            p.line(s*8,6,s*17,-1,OUT,5); seam(p,c.metal,s*8,6,s*17,-1);
            node(p,s*15,-4,5,c); seam(p,c.light,s*13,1,s*10,8);
        }
        node(p,0,1,7,c); vents(p,-3,10,3,c.light,7);
    }
    function seeker(p) {
        const c = hues.mint;
        plate(p,[[0,-23],[5,-15],[7,-5],[17,7],[20,15],[11,12],[5,6],[3,17],[-3,17],[-5,6],[-11,12],[-20,15],[-17,7],[-7,-5],[-5,-15]],c.dark);
        p.poly([[0,-21],[4,-12],[4,7],[0,13],[-4,7],[-4,-12]],c.metal);
        for(const s of [-1,1]) { seam(p,c.light,s*5,1,s*15,11); bolts(p,c.lamp,[[s*16,11],[s*5,7]]); }
        node(p,0,-3,4,c);
    }
    function miner(p) {
        const c = hues.amber;
        plate(p,[[-12,-14],[12,-14],[16,-4],[15,11],[8,17],[-8,17],[-15,11],[-16,-4]],STEEL);
        for(const s of [-1,1]) {
            plate(p,mirror([[10,-12],[17,-16],[22,-12],[22,9],[17,17],[12,14],[16,8],[16,-8]],s),c.dark);
            for (const y of [-7,1,9]) bolts(p,c.light,[[s*19,y]]);
        }
        p.rect(-7,-8,15,19,OUT); node(p,0,0,6,c); seam(p,c.lamp,-5,-11,5,-11);
    }
    function arc(p) {
        const c = hues.violet;
        plate(p,[[-18,-20],[-6,-19],[4,-13],[9,-5],[4,4],[12,12],[21,12],[21,18],[12,21],[4,17],[-4,8],[-6,-2],[-1,-10],[-8,-15],[-19,-16]],c.dark);
        p.poly([[-16,-18],[-7,-17],[3,-12],[6,-6],[2,1],[-1,-3],[0,-9],[-8,-14]],c.metal);
        p.poly([[2,5],[9,14],[17,15],[18,18],[11,19],[5,15]],c.metal);
        node(p,-1,-1,5,c); bolts(p,c.lamp,[[-14,-17],[-10,-16],[13,16],[16,16]]);
    }
    function harrier(p) {
        const c = hues.rose;
        for(const s of [-1,1]) {
            plate(p,mirror([[3,-8],[13,-14],[21,-14],[19,-7],[12,0],[10,10],[4,9]],s),c.dark);
            p.poly(mirror([[6,-6],[14,-12],[18,-12],[16,-6],[10,1],[7,4]],s),c.metal);
            seam(p,c.light,s*8,11,s*8,19); seam(p,c.light,s*5,11,s*5,16);
        }
        plate(p,[[0,-19],[6,-9],[6,9],[3,15],[-3,15],[-6,9],[-6,-9]],c.metal);
        eye(p,0,-5,2,c);
    }
    function pulse(p) {
        const c = hues.ember;
        plate(p,[[-9,-18],[9,-18],[15,-14],[19,-8],[19,8],[14,15],[8,19],[-8,19],[-15,14],[-19,8],[-19,-8],[-14,-15]],c.dark);
        for(const [x,y] of [[0,-15],[-15,0],[15,0],[0,15]]) node(p,x,y,3,c);
        p.ellipse(0,0,11,11,OUT); p.ellipse(0,0,9,9,c.metal); p.ellipse(0,0,7,7,c.dark); node(p,0,0,4,c);
        bolts(p,c.light,[[-12,-12],[12,-12],[-12,12],[12,12]]);
    }

    function medic(p) {
        const c=hues.green;
        for(const s of [-1,1]){
            plate(p,mirror([[7,-4],[14,-14],[20,-10],[17,0],[20,12],[12,17],[8,11]],s),c.dark);
            node(p,s*15,-4,4,c); seam(p,c.light,s*13,1,s*16,9);
        }
        plate(p,[[0,-20],[10,-15],[13,-7],[12,9],[6,16],[0,20],[-6,16],[-12,9],[-13,-7],[-10,-15]],c.metal);
        p.ellipse(0,-1,8,7,OUT);p.rect(-2,-7,4,13,c.lamp);p.rect(-6,-3,13,4,c.lamp);p.dot(0,-1,WHITE);
        bolts(p,c.light,[[-7,-9],[7,-9],[-5,10],[5,10]]);
    }
    function projector(p) {
        const c=hues.blue;
        for(const s of [-1,1]){
            plate(p,mirror([[6,-13],[17,-20],[22,-15],[22,-1],[11,8],[6,4]],s),c.dark);
            p.poly(mirror([[10,-12],[17,-17],[19,-13],[18,-3],[10,4]],s),c.metal);
            seam(p,c.light,s*18,-13,s*17,-3);node(p,s*16,-9,3,c);
        }
        plate(p,[[0,-16],[11,-9],[12,3],[8,12],[0,21],[-8,12],[-12,3],[-11,-9]],c.metal);
        p.poly([[0,-9],[7,-6],[6,6],[0,13],[-6,6],[-7,-6]],OUT);
        seam(p,c.lamp,-5,-5,0,-8); seam(p,c.light,0,-8,5,-5); seam(p,c.lamp,-5,3,0,9); seam(p,c.light,0,9,5,3);
        p.dot(0,0,WHITE);
    }
    function sweeper(p) {
        const c=hues.ember;
        plate(p,[[-20,-13],[-7,-20],[8,-20],[20,-11],[13,-3],[16,8],[9,16],[-5,19],[-20,11],[-16,4],[-20,-2]],c.dark);
        p.poly([[-16,-12],[-5,-17],[6,-17],[15,-11],[10,-5],[2,-9],[-6,-7],[-14,-3]],c.metal);
        p.poly([[-16,9],[-11,3],[-2,7],[9,5],[11,9],[5,14],[-5,16]],c.metal);
        seam(p,c.light,-15,-12,-6,-16); seam(p,c.light,-11,11,-4,15); node(p,1,0,6,c);
        bolts(p,c.lamp,[[-13,-7],[9,-11],[-10,7],[4,13]]);
    }
    function twister(p) {
        const c=hues.violet;
        plate(p,[[-18,-20],[-5,-14],[4,-16],[13,-22],[18,-15],[14,-5],[21,3],[19,12],[11,15],[3,12],[-3,20],[-12,22],[-13,14],[-7,6],[-17,2],[-21,-8]],c.dark);
        p.poly([[-15,-16],[-5,-11],[4,-12],[13,-18],[15,-14],[11,-6],[1,-3],[-8,-5],[-16,-10]],c.metal);
        p.poly([[0,3],[11,0],[17,3],[16,9],[9,11],[2,9],[-7,18],[-10,18],[-8,11]],c.metal);
        seam(p,c.light,12,-16,11,-10); seam(p,c.light,8,6,14,7); node(p,0,-2,5,c);
        bolts(p,c.lamp,[[-13,-8],[13,4],[-7,14],[11,-13]]);
    }

function extraEcho(p,c,points){plate(p,points,c.dark);p.poly(points.map(([a,b])=>[Math.round(a*.76),Math.round(b*.76)]),c.metal);node(p,0,0,6,c);bolts(p,c.lamp,[[-9,-5],[9,-5],[0,10]]);}function sentinel_echo(p){extraEcho(p,hues.amber,[[-22,-16],[-8,-19],[0,-12],[8,-19],[22,-16],[22,14],[12,20],[0,16],[-12,20],[-22,14]]);}
function venom_echo(p){extraEcho(p,hues.green,[[0,-10],[14,-22],[21,-14],[15,1],[22,14],[14,19],[0,15],[-14,19],[-22,14],[-15,1],[-21,-14],[-14,-22]]);}
function rift_echo(p){extraEcho(p,hues.violet,[[0,-11],[16,-22],[22,-15],[13,-3],[20,12],[15,21],[0,12],[-15,21],[-20,12],[-13,-3],[-22,-15],[-16,-22]]);}
function scythe_echo(p){extraEcho(p,hues.rose,[[-22,-17],[-12,-20],[0,-14],[10,-10],[21,4],[20,16],[12,21],[7,12],[-4,6],[-15,9],[-21,2],[-13,-5]]);}
function gravity_echo(p){extraEcho(p,hues.blue,[[0,-22],[15,-18],[23,0],[17,14],[0,22],[-17,14],[-23,0],[-15,-18]]);}
    window.NeonMobArt = Object.freeze({ drone, runner, tank, shooter, splitter, charger, sniper, leech, warden, pincher, bomber, venom, seeker, miner, arc, harrier, pulse, medic, projector, sweeper, twister, herald, reaver, oracle, sentinel_echo, venom_echo, rift_echo, scythe_echo, gravity_echo });
})();
