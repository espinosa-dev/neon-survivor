'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const A=require('../public/game/andromeda-combat.js');

test('Andromeda enemies use detailed cached integer rasters and distinct silhouettes',t=>{
    const before=global.OffscreenCanvas, baked=[],blits=[];
    function Canvas(width,height){this.width=width;this.height=height;this.tex=new Map();baked.push(this);}
    Canvas.prototype.getContext=function(){
        const target=this;
        return {fillStyle:'',fillRect(x,y,w,h){
            for(const v of [x,y,w,h])assert.ok(Number.isInteger(v));
            for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++){
                assert.ok(u>=0&&u<target.width&&v>=0&&v<target.height,
                    [target.width,target.height,x,y,w,h].join(','));
                target.tex.set(v*target.width+u,this.fillStyle);
            }
        }};
    };
    global.OffscreenCanvas=Canvas;
    t.after(()=>{if(before===undefined)delete global.OffscreenCanvas;else global.OffscreenCanvas=before;});
    const ctx={save(){},restore(){},translate(){},scale(){},drawImage(img,x,y){blits.push({img,x,y});}};
    const fingerprints=new Set();
    function check(img, min=7){
        const {width,height,tex}=img;
        assert.ok(tex.size>width*height*.17);
        assert.ok(tex.size<width*height*.79);
        assert.ok(new Set(tex.values()).size>=min);
        const fp=width+','+height+':'+[...tex.keys()].sort((a,b)=>a-b).join(',');
        assert.ok(!fingerprints.has(fp));fingerprints.add(fp);
    }
    for(const id of Object.keys(A.catalog)){
        const e={...A.stats(id,1,0),x:31.5,y:49.2,t:id};
        assert.equal(A.draw(ctx,e,0),true);
        const first=blits.at(-1);
        assert.equal(A.draw(ctx,e,.07),true);
        assert.equal(first.img,blits.at(-1).img);
        assert.ok(Number.isInteger(first.x)&&Number.isInteger(first.y));
        check(first.img);
        if(id==='quartz'){
            e.hp=1;A.draw(ctx,e,0);
            assert.notEqual(blits.at(-1).img,first.img);
            assert.notDeepEqual(blits.at(-1).img.tex,first.img.tex);
        }
    }
    for(const id of Object.keys(A.minis)){
        assert.equal(A.drawMini(ctx,A.createMini(id,0,0),0),true);
        check(blits.at(-1).img);
    }
    const b=A.createPrism(0,0);
    A.drawPrism(ctx,b,0);
    check(blits.at(-1).img);
    b.pillars=[{x:82.5,y:-40.1}];
    A.drawPrism(ctx,b,.2);
    check(blits.at(-2).img);
    assert.ok(blits.at(-1).img.width>=130);
    assert.equal(baked.length,11);
});
