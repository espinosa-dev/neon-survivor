'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');
const raw=fs.readFileSync(path.join(__dirname,'../public/game/ability-art.js'),'utf8');
const sandbox={window:{}};
vm.runInNewContext(raw,sandbox);
const art=sandbox.window.NeonAbilityArt;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/game/skills.js'),'utf8'),sandbox);
const weaponIds=Object.keys(require('../public/game/ship-encounters.js').weapons);
test('each live skill and weapon has its own local-file-safe icon',()=>{
    assert.deepEqual([...art.ids].sort(),[...Object.keys(sandbox.window.NeonSkills.catalog),...weaponIds,...Object.keys(sandbox.window.NeonSkills.campaignWeapons),'cannon','trigger','engine','suit','magnet','regen','helmet','recharge','xp','medkit','fang','orbNova','core','combine','back','multishot','piercing','accelerator','removeSkill'].sort());
    assert.equal(new Set([...art.ids].map(id=>art.svg(id))).size,art.ids.length);
    assert.equal(art.uri(art.ids[0]),art.uri(art.ids[0]));
    for(const id of art.ids) {
        const uri=art.uri(id), svg=art.svg(id), paths=svg.match(/<path /g);
        assert.match(uri,/^data:image\/svg\+xml;charset=utf-8,/);
        assert.equal(decodeURIComponent(uri.split(',').slice(1).join(',')),svg);
        assert.match(svg,/shape-rendering="crispEdges"/);
        assert.ok(paths.length>=5,id);
        assert.doesNotMatch(svg,/<script|href=|url\(/);
        for(const m of svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)){
            const [,x,y,w]=m.map(Number);assert.ok(x+w<=32&&y<32);
        }
    }
    for(const bogus of ['constructor','__proto__','unknown',''])assert.equal(art.uri(bogus),'');
});