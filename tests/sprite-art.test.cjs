'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const dir = path.join(__dirname, '..', 'public', 'game');
const species = Object.keys(require('../public/game/enemies.js').catalog);
function setup() {
    let bakes = 0;
    const window = {}, document = { createElement: () => {
        bakes++;
        const colors = new Map(), canvas = { width: 0, height: 0, colors };
        const ctx = { fillStyle: '', fillRect(x,y,w,h) {
            assert.ok([x,y,w,h].every(Number.isInteger));
            for (let dy = Math.max(0,y); dy < Math.min(y+h,canvas.height); dy++)
                for (let dx = Math.max(0,x); dx < Math.min(x+w,canvas.width); dx++) colors.set(dx + dy * canvas.width, this.fillStyle);
        }, drawImage() {} };
        canvas.getContext = () => ctx; return canvas;
    }};
    const c = vm.createContext({window,document});
    for (const file of ['mob-art.js','boss-art.js','suits.js','sprite-art.js']) vm.runInContext(fs.readFileSync(path.join(dir,file),'utf8'),c);
    const draws = [];
    const ctx = { globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {}, drawImage: (...args) => draws.push(args) };
    return { art: window.NeonSpriteArt, draws, ctx, baked: () => bakes };
}
test('every pilot, enemy and boss has a detailed multicolor transparent sprite', () => {
    const { art, draws, ctx } = setup();
    for (const skin of ['default','ally','ember','ion','void']) assert.equal(art.drawPilot(ctx,50,50,skin,0),true);
    for (const key of species) assert.equal(art.drawMob(ctx,key,50,50,40),true,key);
    for (const key of ['guardian','core','eternity']) assert.equal(art.drawBoss(ctx,key,50,50,110),true,key);
    assert.equal(draws.length,8 + species.length);
    const surfaces = draws.map(([source]) => source), palette = source => new Set(source.colors.values()).size;
    for (const [i, source] of surfaces.entries()) {
        assert.ok(source.colors.size > source.width * source.height * .11);
        assert.ok(source.colors.size < source.width * source.height * .87);
        assert.ok(palette(source) >= (i < 5 || i >= 5 + species.length ? 8 : 5));
    }
    const silhouettes = surfaces.slice(5).map(s => Array.from(s.colors.keys()).sort((a,b)=>a-b).join(','));
    assert.equal(new Set(silhouettes).size,species.length + 3);
});
test('sprites reuse baked surfaces and the pilot stride changes frame', () =>{
    const { art, draws, ctx, baked } = setup();
    art.drawPilot(ctx,20,20,'ion',0,{moving:true});
    art.drawPilot(ctx,300,200,'ion',0,{moving:true,flip:true});
    art.drawPilot(ctx,20,20,'ion',.09,{moving:true});
    assert.equal(baked(),2); assert.equal(draws[0][0],draws[1][0]);
    assert.notEqual(draws[0][0],draws[2][0]);
    art.drawBoss(ctx,'guardian',50,50,110,{flash:true});
    art.drawBoss(ctx,'guardian',50,50,110,{flash:true});
    assert.equal(baked(),4); assert.equal(draws[4][0],draws[6][0]);
    assert.equal(art.drawMob(ctx,'unknown',0,0,10),false);
});

test('cosmetic parts and pattern independently alter final pilot pixels', () => {
    const { art, draws, ctx } = setup();
    const base={helmet:'default',body:'default',boots:'default',visor:'default',pattern:'none'};
    art.drawPilot(ctx,20,20,base);
    for(const slot of ['helmet','body','boots','visor','pattern']) art.drawPilot(ctx,20,20,{...base,[slot]:slot==='pattern'?'flare':'ember'});
    art.drawPilot(ctx,20,20,{...base,helmet:'ember'},0);
    const signature=source=>JSON.stringify([...source.colors.entries()].sort((a,b)=>a[0]-b[0]));
    assert.equal(new Set(draws.slice(0,6).map(([s])=>signature(s))).size,6);
    assert.equal(draws[1][0],draws[6][0]);
});

test('premium shapes change the outline and each new pattern changes the painted suit', () => {
    const { art, draws, ctx } = setup();
    for(const shape of ['standard','bulwark','spectre','scout']) art.drawPilot(ctx,20,20,{shape});
    const mask = s => [...s.colors.keys()].sort((a,b)=>a-b).join(',');
    assert.equal(new Set(draws.map(([s])=>mask(s))).size,4);
    for (const pattern of ['chevron','nebula','hazard']) art.drawPilot(ctx,20,20,{pattern});
    const pixels = s => JSON.stringify([...s.colors.entries()].sort((a,b)=>a[0]-b[0]));
    assert.equal(new Set([draws[0],...draws.slice(4)].map(([s])=>pixels(s))).size,4);
});

test('Nochebuena draws an original red hat above the standard helmet and a green uniform detail', () => {
    const { art, draws, ctx } = setup();
    art.drawPilot(ctx,40,40,'default'); art.drawPilot(ctx,40,40,'holiday');
    const [regular,festive]=draws.map(([s])=>s);
    const minY=s=>Math.min(...Array.from(s.colors.keys(),k=>Math.floor(k/s.width) - s.height/2));
    assert.ok(minY(festive) < minY(regular)-3);
    const palette=new Set(festive.colors.values());
    assert.ok(palette.has('#cf3e4c') && palette.has('#4aa575') && palette.has('#fff6da'));
});

test('all seven embroidered patterns are recognizable on light and dark suits', () => {
    const { art, draws, ctx } = setup();
    const highlights = { stripe:'#ffc989', circuit:'#9effe8', stars:'#f3d9ff',
        flare:'#fff5a8', chevron:'#ffe2ad', nebula:'#e78bd1', hazard:'#ffe06d' };
    for (const skin of ['default','ton-darkness','eclipse','ember']) {
        const base = { helmet: skin, body: skin, visor: skin, boots: skin, pattern:'none' };
        art.drawPilot(ctx,20,20,base);
        const plain = draws.at(-1)[0].colors;
        const footprints = [];
        for (const [pattern, accent] of Object.entries(highlights)) {
            art.drawPilot(ctx,20,20,{...base,pattern});
            const decorated = draws.at(-1)[0], changed = [...decorated.colors].filter(([i,c])=>plain.get(i)!==c);
            const head = changed.filter(([i])=>Math.floor(i / decorated.width)-24 < -14);
            const jacket = changed.filter(([i])=>Math.floor(i / decorated.width)-24 > -6 && Math.floor(i / decorated.width)-24 < 8);
            assert.ok(head.length >= 5, skin + '/' + pattern + ' has a helmet stitch');
            assert.ok(jacket.length >= 9, skin + '/' + pattern + ' has a visible chest patch');
            assert.ok(changed.some(([,c])=>c===accent), skin + '/' + pattern + ' keeps the thread accent');
            assert.equal(plain.size,decorated.colors.size,skin + '/' + pattern + ' keeps the pilot silhouette');
            footprints.push(changed.map(([i])=>i).sort((a,b)=>a-b).join(','));
        }
        assert.equal(new Set(footprints).size,7,skin + ' has distinct spatial geometry, not only different colours');
    }
});

test('the five class wardrobes own distinct silhouettes, colors, shapes and patches', () => {
    const { art, draws, ctx } = setup();
    const S = require('../public/game/suits.js');
    const classes = ['aurora','bastion','vector','refractor','harpoon'];
    assert.deepEqual(Object.keys(S.pilotLooks), classes);
    const mask = s => [...s.colors.keys()].sort((a,b)=>a-b).join(',');
    const pixels = s => JSON.stringify([...s.colors.entries()].sort((a,b)=>a[0]-b[0]));
    const portrait = (pilotClass, pilotLook, extra={}) => {
        assert.equal(art.drawPilot(ctx,30,30,'default',extra.t||0,{pilotClass,pilotLook,...extra}),true);
        return draws.at(-1)[0];
    };
    const bases = new Set([mask(portrait('explorer'))]);
    for (const id of classes) {
        const {colors,patterns,shapes} = S.pilotLooks[id], base = portrait(id);
        const first = portrait(id,{color:'__proto__',pattern:'not-real',shape:'toString'});
        assert.equal(base,first,'invalid look restores cached default ' + id);
        assert.equal(bases.has(mask(base)),false,id+' must have a unique baseline');
        bases.add(mask(base));
        const dims = [Object.keys(colors).length,Object.keys(patterns).length,Object.keys(shapes).length];
        assert.deepEqual(dims,id==='refractor'?[6,3,6]:[12,4,8]);
        for(const [group, entries, signature] of [['color',colors,pixels],['pattern',patterns,pixels],['shape',shapes,mask]]) {
            const results=[];
            for(const val of Object.keys(entries)) {
                const s=portrait(id,{[group]:val});
                assert.ok(s.colors.size>450 && s.colors.size<s.width*s.height*.8,id+'/'+val+': '+s.colors.size);
                if(group==='color') assert.equal(mask(s),mask(base),id+'/'+val+' only affects paint');
                results.push(signature(s));
            }
            assert.equal(new Set(results).size,results.length,id+'/'+group+' variants change actual rendered pixels');
        }
        assert.notEqual(portrait(id,{}, {moving:true,t:.17}), base);
    }
    const aurora=S.normalizePilotLook('aurora',{color:'sakura',pattern:'bloom',shape:'halo'});
    assert.deepEqual(aurora,{color:'sakura',helmet:'sakura',body:'sakura',boots:'sakura',visor:'sakura',pattern:'bloom',shape:'halo',outfit:'none'});
    const empty={color:'base',helmet:'base',body:'base',boots:'base',visor:'base',pattern:'base',shape:'base',outfit:'none'};
    for(const id of ['explorer','vector',undefined]) assert.deepEqual(S.normalizePilotLook(id,aurora),empty);
    assert.deepEqual(S.normalizePilotLook('aurora',{color:'sakura',helmet:'base',body:'tidal',boots:'void',visor:'__proto__'}),
        {...aurora,helmet:'base',body:'tidal',pattern:'base',shape:'base'});
    art.drawPilot(ctx,30,30,'holiday',0,{pilotClass:'explorer',pilotLook:{color:'sakura'}});
    const old = draws.at(-1)[0];
    art.drawPilot(ctx,30,30,'holiday',0);
    assert.equal(draws.at(-1)[0],old,'the same Explorer cosmetic cache is used');
});

test('class colors are independent and older one-color loadouts render identically',()=>{
    const {art,draws,ctx}=setup();
    const S=require('../public/game/suits.js');
    const slots=['helmet','body','boots','visor'];
    const portrait=(pilotClass,pilotLook,time=0,opts={})=>{
        assert.equal(art.drawPilot(ctx,30,30,'default',time,{pilotClass,pilotLook,...opts}),true);
        return draws.at(-1)[0];
    };
    for(const [id,look] of Object.entries(S.pilotLooks)) {
        const color=Object.keys(look.colors)[1];
        const plain=portrait(id,{color});
        const full=Object.fromEntries(slots.map(k=>[k,color]));
        assert.equal(portrait(id,full),plain,id+' uses the same legacy cache');
        assert.equal(portrait(id,{color,visor:'not-available'}),plain,id+' invalid color inherits legacy');
        const base=portrait(id,{});
        const changes=slots.map(piece=>{
            const painted=portrait(id,{[piece]:color});
            assert.notEqual(painted,base,id+'/'+piece+' gets its own cache entry');
            assert.equal(painted.colors.size,base.colors.size);
            assert.equal(portrait(id,{[piece]:color}),painted);
            const indexes=[...painted.colors].filter(([i,value])=>base.colors.get(i)!==value).map(([i])=>i);
            assert.ok(indexes.length>=12,id+'/'+piece+' visibly changes actual Canvas pixels');
            return new Set(indexes);
        });
        for(let i=0;i<changes.length;i++)for(let j=i+1;j<changes.length;j++){
            assert.ok([...changes[i]].every(k=>!changes[j].has(k)),id+' colors must paint separate pieces');
        }
        const all=portrait(id,{helmet:color,body:color,boots:color,visor:color});
        assert.equal(all,plain,id+' all pieces match the original full outfit');
    }
});

test('25 armor forms have distinct silhouettes in each class at flight size',()=>{
    const {art,draws,ctx}=setup();
    const S=require('../public/game/suits.js');
    const fresh={
        explorer:['pathfinder','sentinel','diver','nomad','comet'],
        aurora:['triage','seraph','sanctuary','dronebay','lighthouse'],
        bastion:['citadel','rampart','siege','colossus','fortress'],
        vector:['dart','swept','stinger','razor','afterburner'],
        harpoon:['marksman','lancer','warden','crossrail','longscope']
    };
    const seen=new Set(), coordinates=s=>new Set([...s.colors.keys()].map(k=>[(k%s.width)-s.width/2,Math.floor(k/s.width)-s.height/2].join(',')));
    for(const [id,forms] of Object.entries(fresh)){
        const catalog=id==='explorer'?S.shapes:S.pilotLooks[id].shapes;
        assert.equal(Object.keys(catalog).length,id==='explorer'?9:8);
        const portrait=shape=>{
            assert.equal(art.drawPilot(ctx,30,30,id==='explorer'?{shape}:'default',0,{pilotClass:id,pilotLook:{shape},size:45}),true);
            return coordinates(draws.at(-1)[0]);
        };
        const before=portrait(id==='explorer'?'standard':'base');
        const masks=[];
        for(const shape of forms){
            assert.ok(catalog[shape],id+'/'+shape);
            const feature=portrait(shape);
            assert.ok([...feature].filter(key=>!before.has(key)).length>=58,id+'/'+shape+' visibly extends the original flight outline');
            for(const other of masks) assert.ok([...feature].filter(key=>!other.has(key)).length+[...other].filter(key=>!feature.has(key)).length>=48,id+'/'+shape+' distinct at flight size');
            const hash=[...feature].sort().join(';');
            assert.ok(!seen.has(hash),id+'/'+shape+' unique across all 25 forms');
            masks.push(feature);seen.add(hash);
        }
    }
    assert.equal(seen.size,25);
});
test('specialist pigment covers helmet, torso and boots without touching the visor or silhouette',()=>{
    const {art,draws,ctx}=setup();
    const S=require('../public/game/suits.js');
    for(const [pilotClass,sets] of Object.entries(S.pilotLooks)){
        const [c0,c1,c2,c3]=Object.keys(sets.colors);
        const fit={helmet:c1,body:c2,boots:c3,visor:c0};
        const portrait=pattern=>{
            assert.equal(art.drawPilot(ctx,20,20,'default',0,{pilotClass,pilotLook:{...fit,pattern}}),true);
            return draws.at(-1)[0];
        };
        const bare=portrait('base'), footprints=new Set();
        for(const pattern of Object.keys(sets.patterns).slice(1)){
            const painted=portrait(pattern);
            assert.deepEqual([...painted.colors.keys()].sort(),[...bare.colors.keys()].sort(),pilotClass+'/'+pattern+' keeps exact shape');
            const diff=[...painted.colors].filter(([i,value])=>bare.colors.get(i)!==value);
            const logical=([i])=>[i%painted.width-painted.width/2,Math.floor(i/painted.width)-painted.height/2];
            const head=diff.filter(row=>logical(row)[1]<-10);
            const chest=diff.filter(row=>{const [x,y]=logical(row);return y>=-10&&y<=12&&Math.abs(x)>=7});
            const greaves=diff.filter(row=>logical(row)[1]>12);
            assert.ok(head.length>=15&&chest.length>=25&&greaves.length>=18,pilotClass+'/'+pattern+' reaches whole armor: '+[head.length,chest.length,greaves.length]);
            assert.ok(diff.every(row=>{const [x,y]=logical(row);return y<-16||y>-8||Math.abs(x)>10}),pilotClass+'/'+pattern+' does not paint the visor');
            footprints.add(diff.map(([i])=>i).sort().join(','));
        }
        assert.equal(footprints.size,Object.keys(sets.patterns).length-1);
    }
});

test('both costumes preserve class frames and return to the saved custom finish',()=>{
    const {art,draws,ctx}=setup(), S=require('../public/game/suits.js');
    const chosen={aurora:'seraph',bastion:'colossus',vector:'razor',harpoon:'longscope'};
    const signature=new Set();
    function stamp(pilotClass,shape,outfit,pieces='base'){
        const keys=Object.keys(S.pilotLooks[pilotClass]?.patterns||{}), pattern=keys[1]||'stars';
        const raw=pilotClass==='explorer'?{...S.fullSet(outfit==='none'?'default':outfit),shape,pattern}:'default';
        assert.equal(art.drawPilot(ctx,30,30,raw,0,{pilotClass,pilotLook:{shape,outfit,pattern,color:pieces},size:45}),true);
        return draws.at(-1)[0];
    }
    const coords=s=>new Set([...s.colors.keys()].map(k=>[(k%s.width)-s.width/2,Math.floor(k/s.width)-s.height/2].join(',')));
    for(const id of ['explorer',...Object.keys(chosen)]){
        const shape=chosen[id]||'sentinel', bare=stamp(id,shape,'none'), festive=stamp(id,shape,'holiday'), dark=stamp(id,shape,'ton-darkness');
        const holiday=new Set(festive.colors.values()), horizon=new Set(dark.colors.values());
        assert.ok(holiday.has(id==='explorer'?'#cf3e4c':'#b43143'),id+' festive red');
        assert.ok(holiday.has(id==='explorer'?'#fff6da':'#fff0d6'),id+' festive lining');
        assert.ok(horizon.has(id==='explorer'?'#ef91ff':'#e4a0f4'),id+' violet accretion');
        const head = s=>Math.min(...[...s.colors.keys()].map(k=>Math.floor(k/s.width)-s.height/2));
        assert.ok(head(festive)<head(bare),id+' tailored Christmas headpiece');
        for(const [name,img] of [['holiday',festive],['ton-darkness',dark]]) {
            const normal=coords(bare), change=coords(img), alt=coords(stamp(id,id==='explorer'?'standard':'base',name));
            const identity=[...normal].filter(point=>change.has(point)).length/normal.size;
            assert.ok(identity>.90,id+'/'+name+' structural identity: '+identity);
            assert.ok([...change].filter(k=>!alt.has(k)).length>25,id+'/'+name+' keeps the selected new shape under the theme');
            signature.add([...change].sort().join(';'));
        }
        assert.equal(stamp(id,shape,'none'),bare,id+' original custom parts return from cache');
        if(id!=='explorer'){
            const other=Object.keys(S.pilotLooks[id].colors)[1];
            assert.notEqual(stamp(id,shape,'none',other),bare);
            assert.equal(stamp(id,shape,'holiday',other),festive);
            assert.equal(stamp(id,shape,'ton-darkness',other),dark);
        }
    }
    assert.equal(signature.size,10,'the applied outfits still form ten distinct silhouettes');
});

test('all eight new Explorer color entries use catalog paint and are selectable per piece',()=>{
    const {art,draws,ctx}=setup(), S=require('../public/game/suits.js');
    const additions=Object.entries(S.colours).filter(([,v])=>v.suitVersion===5);
    assert.equal(additions.length,8);
    for(const [key,palette] of additions) {
        art.drawPilot(ctx,30,30,'default');
        const before=draws.at(-1)[0];
        art.drawPilot(ctx,30,30,{body:key});
        const sprite=draws.at(-1)[0], colors=new Set(sprite.colors.values());
        assert.ok(colors.has(palette.hex),key+' includes catalog body paint');
        assert.ok(colors.has(palette.accent),key+' includes catalog accent');
        assert.notEqual(sprite,before);
        assert.equal(sprite.colors.size,before.colors.size);
    }
});

test('three new outfits render on five pilots, keep the Quartet forms and replace the two mythic silhouettes',()=>{
    const {art,draws,ctx}=setup(), S=require('../public/game/suits.js');
    const chosen={explorer:'sentinel',aurora:'seraph',bastion:'colossus',vector:'razor',harpoon:'longscope'};
    const coords=s=>new Set([...s.colors.keys()].map(k=>[(k%s.width)-s.width/2,Math.floor(k/s.width)-s.height/2].join(',')));
    const full=new Set();
    function stamp(pilotClass,shape,outfit,t=0,moving=false) {
        const raw=pilotClass==='explorer'?{...S.fullSet(outfit==='none'?'default':outfit),shape}:'default';
        assert.equal(art.drawPilot(ctx,30,30,raw,t,{pilotClass,pilotLook:{shape,outfit},size:45,moving}),true);
        return draws.at(-1)[0];
    }
    for(const [id,shape] of Object.entries(chosen)){
        const plain=stamp(id,shape,'none'), quartet=stamp(id,shape,'fantastic-four'), bare=coords(plain);
        assert.deepEqual(coords(quartet),bare,id+' retains every pixel of the chosen Quartet silhouette');
        const q=new Set(quartet.colors.values());
        assert.ok(q.has('#2464a7')&&q.has('#ffffff'),id+' blue-white uniform and insignia');
        const thor=stamp(id,shape,'thor'), iron=stamp(id,shape,'iron-man');
        assert.equal(thor,stamp(id,id==='explorer'?'standard':'base','thor'),id+' locked Thor frame');
        assert.equal(iron,stamp(id,id==='explorer'?'standard':'base','iron-man'),id+' locked Iron Man frame');
        for(const [key,img,expected] of [['thor',thor,['#842b51','#b8d5ea','#edfaff']],['iron-man',iron,['#ad3050','#ffe5a0','#7defff']]]){
            const outline=coords(img), tones=new Set(img.colors.values());
            assert.ok([...outline].filter(px=>!bare.has(px)).length>=55,id+'/'+key+' unique new silhouette');
            assert.ok(expected.every(c=>tones.has(c)),id+'/'+key+' has signature outfit details');
            assert.notEqual(stamp(id,shape,key,.11,true),img,id+'/'+key+' animates its own legs and cape');
        }
        for(const sprite of [quartet,thor,iron]) full.add([...sprite.colors.entries()].sort((a,b)=>a[0]-b[0]).join(';'));
    }
    assert.equal(full.size,15,'all class and costume combinations are individually rendered');
});
