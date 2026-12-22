/* Campaign runtime for the five native pixel-art expeditions. Content is registered separately. */
((root)=>{
'use strict';
const catalog=Object.create(null), worlds=new Map(), TAU=Math.PI*2;
const order=['kairon','asterion','thalass','velar','nox'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const color=(a)=>Object.values(a?.palette||{}).filter(x=>/^#[0-9a-f]{6}$/i.test(x)).at(-2)||'#b4faff';
const idColor=(e)=>color(e.art);
const hash=(x,y,s=0)=>{let v=(Math.imul(x,0x45d9f3b)^Math.imul(y,0x119de1f3)^s)|0;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return (v^(v>>>16))>>>0};
const rgb=h=>[1,3,5].map(i=>parseInt(String(h).slice(i,i+2),16)||0);
const mix=(colors,w)=>[0,1,2].map(k=>colors.reduce((v,c,i)=>v+c[k]*w[i],0));
const rgba=(v,a)=>'rgba('+v.map(Math.round).join(',')+','+a+')';
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const imageCache=new WeakMap();
function sprite(c,art,x,y,size,angle=0,flash=false){
 if(!art?.rows?.length)return;
 const w=Math.max(...art.rows.map(r=>r.length)),h=art.rows.length;
 let image=imageCache.get(art);
 if(!image&&typeof document!=='undefined'){
  image=document.createElement('canvas');image.width=w;image.height=h;
  const px=image.getContext('2d');for(let j=0;j<h;j++)for(let i=0;i<art.rows[j].length;i++){const col=art.palette[art.rows[j][i]];if(col){px.fillStyle=col;px.fillRect(i,j,1,1)}}
  imageCache.set(art,image);
 }
 const scale=size/Math.max(w,h);
 c.save();c.translate(Math.round(x),Math.round(y));if(angle)c.rotate(angle);
 c.imageSmoothingEnabled=false;if(flash)c.globalAlpha=.72;
 if(image)c.drawImage(image,-w*scale/2,-h*scale/2,w*scale,h*scale);
 else for(let j=0;j<h;j++)for(let i=0;i<art.rows[j].length;i++){const col=art.palette[art.rows[j][i]];if(col){c.fillStyle=col;c.fillRect(Math.floor((i-w/2)*scale),Math.floor((j-h/2)*scale),Math.ceil(scale),Math.ceil(scale))}}
 c.restore();
}
function register(def){if(!order.includes(def.id)||def.biomes.length!==4||def.enemies.length!==20||def.minibosses.length!==5||def.destinations.length!==4||def.ships.length!==4)throw Error('Expedición incompleta: '+def.id);catalog[def.id]=def}
function world(id){
 if(worlds.has(id))return worlds.get(id);const g=catalog[id];if(!g)return null;
 const colors=g.biomes.map(b=>rgb(b.color));const biomes=g.biomes.map(b=>({...b,light:b.color}));
 const salt=(order.indexOf(id)+1)*971123,CELL=360;
 const border=(x,y)=>[x+Math.sin(y*.0034)*140+Math.sin(y*.008)*50,y-Math.sin(x*.0031)*122+Math.sin(x*.009)*44];
 function weights(x,y){const [u,v]=border(x,y),a=smooth(.5+u/1060),b=smooth(.5+v/1060);return[a*b,(1-a)*b,a*(1-b),(1-a)*(1-b)]}
 function biome(x,y){const [u,v]=border(x,y);return biomes[(u<0?1:0)+(v<0?2:0)]}
 function noise(x,y,scale,seed){const a=Math.floor(x/scale),b=Math.floor(y/scale),u=smooth(x/scale-a),v=smooth(y/scale-b);const q=(i,j)=>hash(i,j,seed)/4294967296;return(q(a,b)*(1-u)+q(a+1,b)*u)*(1-v)+(q(a,b+1)*(1-u)+q(a+1,b+1)*u)*v}
 function backgroundColor(x,y){const m=mix(colors,weights(x,y)),flow=(noise(x,y,1300,salt+23)-.5)*270,u=x+flow*.7,v=y+flow;const d=noise(u,v,720,salt)*.58+noise(u*1.3,v*.8,245,salt+8)*.32+noise(u,v,100,salt+31)*.1,ridge=smooth((d-.30)/.54),wisps=smooth((noise(u*.6,v*2,200,salt+99)-.44)/.5);return m.map((c,i)=>Math.round([5,9,18][i]+c*(.065+.22*ridge+.095*wisps)+[3,5,12][i]*ridge))}
 const cache=new Map();
 function objectAt(gx,gy,seed=0){const key=seed+':'+gx+':'+gy;if(cache.has(key))return cache.get(key);let h=hash(gx,gy,seed^salt),x=gx*CELL+100+(h%160),y=gy*CELL+100+((h>>>16)%160),b=biome(x,y),o=null;
 if(gx||gy){if(h%100<49){let a=b.hazards[(h>>>8)%b.hazards.length];o={id:key,kind:'hazard',spec:a,b,x,y,r:clamp(a.radius||66,24,150)}}else if(h%100<58){o={id:key,kind:'chest',spec:b.chest,b,x,y,r:22,xp:h%3===0?0:45+order.indexOf(id)*22,heal:h%3===1?0:16+order.indexOf(id)*3}}}
 if(cache.size>2400)cache.clear();cache.set(key,o);return o}
 function near(x,y,r,seed,fn){for(let j=Math.floor((y-r)/CELL);j<=Math.floor((y+r)/CELL);j++)for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++){const o=objectAt(i,j,seed);if(o&&Math.hypot(x-o.x,y-o.y)<r+o.r)fn(o)}}
 const permanent=o=>o.kind==='hazard'&&o.spec.mechanic==='block';
 function solid(x,y,r,seed){let hit=false;near(x,y,r+170,seed,o=>{if(permanent(o)&&Math.hypot(x-o.x,y-o.y)<r+o.r*.65)hit=true});return hit}
 function resolve(p,seed){near(p.x,p.y,p.r+170,seed,o=>{if(!permanent(o))return;const d=dist(p,o),r=p.r+o.r*.65;if(d<r){p.x=o.x+(d?(p.x-o.x)*r/d:r);p.y=o.y+(d?(p.y-o.y)*r/d:0)}})}
 function speedFactor(x,y,seed){let f=1;near(x,y,160,seed,o=>{if(o.kind==='hazard'&&['slow','gas','freeze'].includes(o.spec.mechanic)&&Math.hypot(x-o.x,y-o.y)<o.r)f=Math.min(f,clamp(o.spec.slow||.68,.35,.95))});return f}
 function visibilityFactor(x,y,seed){let f=1;near(x,y,160,seed,o=>{if(o.kind==='hazard'&&o.spec.mechanic==='visibility'&&Math.hypot(x-o.x,y-o.y)<o.r)f=Math.min(f,.62)});return f}
 function shotFactor(b,seed){let f=1;near(b.x,b.y,160,seed,o=>{if(o.kind==='hazard'&&['freeze','slow'].includes(o.spec.mechanic)&&Math.hypot(b.x-o.x,b.y-o.y)<o.r)f=Math.min(f,clamp(o.spec.projectileFactor||.6,.25,1));});return f}
 function reflectShot(b,seed){near(b.x,b.y,150,seed,o=>{if(o.kind!=='hazard'||o.spec.mechanic!=='reflect'||b.expReflected===o.id)return;const d=dist(b,o);if(d>1&&d<o.r){const x=(b.x-o.x)/d,y=(b.y-o.y)/d,dot=b.vx*x+b.vy*y;if(dot<0){b.vx-=2*dot*x;b.vy-=2*dot*y;b.expReflected=o.id;}}});}
 function isHazard(x,y,r,seed){let h=false;near(x,y,r+155,seed,o=>{if(o.kind==='hazard'&&Math.hypot(x-o.x,y-o.y)<r+o.r)h=true});return h}
 function applyGravity(p,dt,seed){near(p.x,p.y,160,seed,o=>{const type=o.spec?.mechanic;if(o.kind!=='hazard'||!['pull','push'].includes(type))return;const d=dist(p,o);if(d>1&&d<o.r){const a=(type==='pull'?1:-1)*120*dt*(1-d/o.r)/d;p.x+=(o.x-p.x)*a;p.y+=(o.y-p.y)*a}})}
 function sites(seed){return [...g.destinations.map(a=>({type:'destination',spec:a})),...g.ships.map(a=>({type:'ship',spec:a}))].map((s,i)=>{const a=i*TAU/8+(hash(0,0,seed^salt)%628)/100,d=1750+((hash(i,2,seed^salt)%1000));return {...s,id:s.spec.id,x:Math.round(Math.cos(a)*d),y:Math.round(Math.sin(a)*d),r:s.type==='ship'?70:95}})}
 const tiles=new Map(), TILE=256,SAMPLE=16;
 function drawWorld(c,cam,w,h,seed,t=0){c.save();
 if(typeof document!=='undefined'){
  c.imageSmoothingEnabled=true;
  for(let ty=Math.floor(cam.y/TILE);ty<=Math.floor((cam.y+h)/TILE);ty++)for(let tx=Math.floor(cam.x/TILE);tx<=Math.floor((cam.x+w)/TILE);tx++){
   const key=tx+':'+ty;let im=tiles.get(key);
   if(!im){im=document.createElement('canvas');im.width=im.height=SAMPLE+2;const q=im.getContext('2d');for(let y=0;y<SAMPLE+2;y++)for(let x=0;x<SAMPLE+2;x++){q.fillStyle=rgba(backgroundColor(tx*TILE+(x-.5)*TILE/SAMPLE,ty*TILE+(y-.5)*TILE/SAMPLE),1);q.fillRect(x,y,1,1)}if(tiles.size>400)tiles.clear();tiles.set(key,im);}
   c.drawImage(im,1,1,SAMPLE,SAMPLE,tx*TILE-cam.x,ty*TILE-cam.y,TILE+1,TILE+1);
  }
 }else{const step=20;for(let yy=Math.floor(cam.y/step)*step;yy<cam.y+h+step;yy+=step)for(let xx=Math.floor(cam.x/step)*step;xx<cam.x+w+step;xx+=step){c.fillStyle=rgba(backgroundColor(xx,yy),1);c.fillRect(xx-cam.x,yy-cam.y,step+1,step+1)}}
 c.imageSmoothingEnabled=false;
 const gr=63;for(let j=Math.floor(cam.y/gr)-1;j<=Math.floor((cam.y+h)/gr)+1;j++)for(let i=Math.floor(cam.x/gr)-1;i<=Math.floor((cam.x+w)/gr)+1;i++){const q=hash(i,j,seed^salt),x=i*gr+q%gr-cam.x,y=j*gr+(q>>>16)%gr-cam.y,m=mix(colors,weights(x+cam.x,y+cam.y));c.fillStyle=rgba(m,.25+.35*(.5+.5*Math.sin(t*.6+q%19)));c.fillRect(Math.round(x),Math.round(y),q%8===0?3:1,q%8===0?3:1);if(q%21===0){c.fillStyle=rgba(m,.21);c.fillRect(x-4,y+1,11,1);c.fillRect(x+1,y-4,1,11)}for(let k=0;k<4;k++){const a=hash(i*7+k,j*5,seed^salt);c.fillStyle=rgba(m,.08+(a%8)/80);c.fillRect(x+(a%49)-24,y+((a>>>12)%51)-25,1,1)}}
 // Distinct atmospheric details follow the same continuous mixed palette.
 const detail=195;for(let gy=Math.floor(cam.y/detail)-1;gy<=Math.floor((cam.y+h)/detail)+1;gy++)for(let gx=Math.floor(cam.x/detail)-1;gx<=Math.floor((cam.x+w)/detail)+1;gx++){
  const q=hash(gx,gy,salt^seed),x=gx*detail+(q%detail)-cam.x,y=gy*detail+((q>>>16)%detail)-cam.y,m=mix(colors,weights(x+cam.x,y+cam.y));c.strokeStyle=rgba(m,.15);c.fillStyle=rgba(m,.20);c.lineWidth=1;
  if(id==='asterion'){for(let i=0;i<5;i++){const xx=x+i*9,yy=y+i*5+Math.sin(q+i)*5;c.fillRect(Math.round(xx),Math.round(yy),4+(i%3),2)}}
  else if(id==='thalass'){for(let k=0;k<2;k++){c.beginPath();for(let i=0;i<8;i++){const xx=x+i*8,yy=y+Math.sin(i*.65+k)*8+k*11;if(i===0)c.moveTo(xx,yy);else c.lineTo(xx,yy)}c.stroke()}}
  else if(id==='velar'){for(let i=0;i<5;i++){const a=i*.34+q%11,cx=x+Math.cos(a)*35,cy=y+Math.sin(a)*35;c.fillRect(Math.round(cx),Math.round(cy),2,3)}}
  else if(id==='nox'){c.beginPath();c.arc(x,y,12+q%24,q%7,q%7+1.4);c.stroke();}
  else{for(let i=0;i<7;i++){const a=i*.43,cx=x+i*7,cy=y+Math.sin(a+q)*14;c.fillRect(Math.round(cx),Math.round(cy),3,2)}}
  const b=biome(x+cam.x,y+cam.y),part=b.hazards[(q>>>12)%b.hazards.length];
  if(q%4!==0){c.save();c.globalAlpha=.14+.08*(q%5)/4;sprite(c,part.art,x-18+(q%31),y+13,20+q%19,(q%5-2)*.25);c.restore()}
  if(q%7===0){c.save();c.globalAlpha=.10;sprite(c,b.chest.art,x+35,y-30,18+q%9,.5);c.restore()}
 }
 c.restore()}
 function createRun(){let time=0;const claimed=new Set(),dwell=new Map(),nextPulse=new Map(),used=new Set();
 function tick(dt,seed,players,{claim=()=>{},hurt=()=>{}}={}){time+=dt;const busy=new Set();for(const p of players){if(p.hp<=0)continue;near(p.x,p.y,165,seed,o=>{const d=dist(p,o),key=o.id+'/'+p.id;if(o.kind==='chest'&&d<o.r+33&&!claimed.has(o.id)){busy.add(key);const n=(dwell.get(key)||0)+dt;dwell.set(key,n);if(n>=1.8){claimed.add(o.id);claim(p,o);dwell.delete(key)}return}
 if(o.kind!=='hazard'||d>=o.r||['block','push','pull','slow','visibility','reflect'].includes(o.spec.mechanic))return;
 const interval=Math.max(.6,o.spec.interval||2.4),phase=(time+(hash(Math.floor(o.x),Math.floor(o.y),salt)%100)/100)%interval;
 if(phase<dt&&time>(nextPulse.get(key)||0)){nextPulse.set(key,time+.5);hurt(p,Math.max(1,o.spec.damage||8),o.spec.mechanic==='gas')}
 if(o.spec.mechanic==='timedWall'&&phase>interval*.48){resolve(p,seed);const r=o.r*.58+(p.r||12);if(d<r&&d>0){p.x=o.x+(p.x-o.x)*r/d;p.y=o.y+(p.y-o.y)*r/d}}
 });}for(const k of dwell.keys())if(!busy.has(k))dwell.delete(k);if(nextPulse.size>500)nextPulse.clear()}
 function draw(c,cam,w,h,seed,t){const center={x:cam.x+w/2,y:cam.y+h/2};near(center.x,center.y,Math.hypot(w,h)/2+120,seed,o=>{if(claimed.has(o.id))return;const spec=o.spec,phase=(time+(hash(Math.floor(o.x),Math.floor(o.y),salt)%100)/100)%Math.max(.6,spec.interval||2.4);c.save();if(o.kind==='hazard'&&!permanent(o)){if(['gas','slow','visibility','freeze'].includes(spec.mechanic)){for(let i=0;i<7;i++){const a=i*2.39+time*.06,r=o.r*(.1+.08*i),x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;c.fillStyle=rgba(rgb(o.b.color),.055+.017*(i%3));c.beginPath();c.ellipse(x,y,o.r*(.32+.045*i),o.r*.22,0,0,TAU);c.fill();}}if(phase<.6&&['burn','pulse','electric','timedWall'].includes(spec.mechanic)){c.strokeStyle=o.b.color;c.fillStyle=rgba(rgb(o.b.color),.12);c.globalAlpha=.65;c.setLineDash([6,7]);c.beginPath();c.arc(o.x,o.y,o.r,0,TAU);c.fill();c.stroke();c.setLineDash([]);c.globalAlpha=1;}}sprite(c,spec.art,o.x,o.y+Math.sin(time*1.2+o.x)*3,Math.max(42,o.kind==='chest'?46:Math.min(146,o.r*1.35)));c.restore();
 if(o.kind==='chest'){let value=0;for(const [k,v] of dwell)if(k.startsWith(o.id+'/'))value=Math.max(value,v);if(value){c.fillStyle='#182a40';c.fillRect(o.x-24,o.y+28,48,4);c.fillStyle=o.b.color;c.fillRect(o.x-24,o.y+28,48*value/1.8,4)}}});
 for(const s of sites(seed)){if(used.has(s.id)||dist(s,center)>Math.hypot(w,h)/2+150)continue;sprite(c,s.spec.art,s.x,s.y+Math.sin(time)*4,s.r*2.35);c.save();c.strokeStyle='#c2fbf6';c.globalAlpha=.7;c.lineWidth=2;c.beginPath();c.ellipse(s.x,s.y,s.r*.55,s.r*.25,0,0,TAU);c.stroke();c.fillStyle='#dafffc';c.textAlign='center';c.font='bold 12px monospace';c.fillText(s.spec.name,s.x,s.y-s.r-15);c.restore()}
 }
 return {tick,draw,applyGravity,applyCelestialGravity:()=>{},celestialAt:()=>null,celestialSignal:(x,y,seed)=>{const a=sites(seed).filter(s=>!used.has(s.id)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(!a||Math.hypot(a.x-x,a.y-y)>1000)return null;return {name:a.spec.name,kind:a.type,arrow:['→','↘','↓','↙','←','↖','↑','↗'][((Math.round(Math.atan2(a.y-y,a.x-x)/(Math.PI/4))+8)%8)]}},navigationTarget:()=>null,siteAt:(x,y,seed)=>sites(seed).find(s=>!used.has(s.id)&&Math.hypot(x-s.x,y-s.y)<Math.max(32,s.r*.44)),consume:s=>used.add(s.id),sites:seed=>sites(seed).filter(s=>!used.has(s.id)),snapshot:()=>({claimed:[...claimed],used:[...used]}),restore:s=>{for(const k of s?.claimed||[])claimed.add(k);for(const k of s?.used||[])used.add(k)}}
 }
 const api={CELL,biomes,biome,district:biome,blendWeights:weights,backgroundColor,objectAt,solid,resolve,speedFactor,visibilityFactor,shotFactor,reflectShot,isHazard,applyGravity,drawWorld,createRun,celestialAt:()=>null,celestialSignal:()=>null};worlds.set(id,api);return api
}
function combat(id){
 const g=catalog[id];if(!g)return null;const rank=order.indexOf(id)+1,scale=1+rank*.5,byID=Object.fromEntries(g.enemies.map(e=>[e.id,e])),minis=Object.fromEntries(g.minibosses.map(e=>[e.id,e])),big=[...g.destinations.map(x=>x.boss),...g.ships.map(x=>x.captain),g.final],all=Object.fromEntries([...g.enemies,...g.minibosses,...big].map(e=>[e.id,e])),fields=[];
 const spec=e=>all[e.t], shot=(e,a,p,emit,patch={})=>emit({x:e.x,y:e.y,vx:Math.cos(a)*(p.speed||225),vy:Math.sin(a)*(p.speed||225),r:clamp(p.radius||5,3,14),life:clamp(p.duration||2.2,.35,5),damage:Math.max(0,(p.damage??e.d)*.9),color:e.c,...patch});
 const mark=(kind,e,x,y,p,a)=>{if(fields.length>=180)return;fields.push({kind,x,y,angle:a,r:clamp(p.radius||54,15,235),length:clamp(p.length||540,80,900),left:Math.max(.24,p.warning||.6),life:clamp(p.duration||.3,.16,4),d:Math.max(0,p.damage??e.d),c:e.c,done:false})};
 const branch=(e,p,a,target,emit,control,once=false)=>{const kind=p.kind,n=clamp(Math.round(p.count||3),1,18),spread=p.spread||.6,t=target||{x:e.x+90,y:e.y};
 if(kind==='dash'){e.expeditionDash={a,left:clamp(p.duration||.45,.18,.9)};if(p.trail)e.expeditionTrail={left:1.1,tick:0,pattern:p};return}
 if(kind==='shield'){e.enemyShield=Math.max(e.enemyShield||0,Math.max(2,e.max*.18));e.shieldLeft=3;return}
 if(kind==='split'){return}if(kind==='summon'){control?.summon?.(e,Math.min(n,4));return}
 if(kind==='mine'||kind==='delayed'){for(let i=0;i<n;i++){const b=a+i*TAU/n,r=n>1?75:0;mark('circle',e,t.x+Math.cos(b)*r,t.y+Math.sin(b)*r,p,a)}return}
 if(kind==='beam'||kind==='sweep'||kind==='cross'){mark('beam',e,e.x,e.y,p,a);if(kind==='cross')mark('beam',e,e.x,e.y,p,a+Math.PI/2);if(kind==='sweep')mark('beam',e,e.x,e.y,{...p,warning:(p.warning||.6)+.28},a+.52);return}
 if(kind==='trail'){e.expeditionTrail={left:Math.min(3,p.duration||1.2),tick:0,pattern:p};return}if(kind==='poison'||kind==='slow'){mark(kind,e,t.x,t.y,p,a);return}
 if(kind==='pull'){mark('pull',e,e.x,e.y,p,a);return}
 if(kind==='ringGap'||kind==='radial'||kind==='orbit'){for(let i=0;i<n;i++){const q=a+i*TAU/n;if(kind==='ringGap'&&(i===0||i===1))continue;shot(e,q,p,emit,kind==='orbit'?{curve:.8}:{});}return}
 if(kind==='reverse'||kind==='boomerang'){for(let i=0;i<n;i++)shot(e,a+(i-(n-1)/2)*spread,p,emit,{curve:kind==='boomerang'?1.45:-1.35});return}
 if(kind==='bounce'){for(let i=0;i<n;i++)shot(e,a+(i-(n-1)/2)*spread,p,emit,{turn:.8});return}
 if(kind==='zigzag'){e.expeditionZig=1.1;shot(e,a,p,emit,{curve:1.6});return}
 if(kind==='burst'){e.expeditionBurst={left:n,interval:Math.max(.07,p.interval||.12),wait:0,angle:a,pattern:p,spread};return}if(kind==='fan'||kind==='aim'){for(let i=0;i<n;i++)shot(e,a+(i-(n-1)/2)*(kind==='aim'?.08:spread/Math.max(1,n-1)),p,emit);return}
 shot(e,a,p,emit);
 };
 function patternFor(e){const s=spec(e),ratio=e.hp/e.max,phases=s?.phases;const phase=phases?.filter(q=>ratio<=(q.threshold>1?q.threshold/100:q.threshold)).at(-1);const pp=phase?.patterns||s?.patterns||[];return pp.length?pp[(e.expeditionSerial||0)%pp.length]:{kind:'aim',count:1}}
 function tickPattern(e,target,dt,emit,control){
 if(e.expeditionBurst){const b=e.expeditionBurst;b.wait-=dt;if(b.wait<=0){shot(e,b.angle+(Math.random()-.5)*b.spread,b.pattern,emit);b.left--;b.wait=b.interval;if(!b.left)e.expeditionBurst=null;}}
 if(e.expeditionTrail){const q=e.expeditionTrail;q.left-=dt;q.tick-=dt;if(q.tick<=0){mark('circle',e,e.x,e.y,{...q.pattern,warning:Math.max(.45,q.pattern.warning||.4),duration:.2,radius:Math.min(70,q.pattern.radius||38)},0);q.tick=.38;}if(q.left<=0)e.expeditionTrail=null;}
 e.expeditionCooldown=(e.expeditionCooldown??(spec(e)?.cooldown||2.5)) - dt;
 if(e.expeditionTele){const q=e.expeditionTele;q.left-=dt;if(q.left<=0){e.expeditionTele=null;branch(e,q.pattern,q.angle,q.target,emit,control);e.expeditionCooldown=Math.max(.65,spec(e)?.cooldown||2.4);e.expeditionSerial=(e.expeditionSerial||0)+1}return}
 if(e.expeditionCooldown>0||dist(e,target)>740)return;
 const p=patternFor(e);e.expeditionTele={pattern:p,left:Math.max(.18,p.warning||.35),angle:Math.atan2(target.y-e.y,target.x-e.x),target:{x:target.x,y:target.y}};
 }
 function stats(key,wave=1,time=0){const s=byID[key];if(!s)return null;const depth=Math.max(0,wave-1),hp=Math.max(1,Math.round((s.hp||12)*scale*(1+depth*.14)+Math.max(0,time-400)*.025));return{hp,max:hp,r:s.r||17,sp:Math.min(190,(s.speed||85)*(1+Math.min(.4,depth*.013))),c:idColor(s),xp:Math.round((s.xp||6)*(1+rank*.4)),d:(s.damage||10)*scale+depth*.35,pt:Math.round(330*scale),pattern:'expedition',unlock:0,weight:1}}
 function choose(biome,time,wave,rng=Math.random){const idx=Math.max(0,g.biomes.findIndex(b=>b.id===biome)),common=g.enemies.slice(idx*5,idx*5+5),pool=(wave>=5&&rng()<.28)?g.enemies:common;return pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))].id}
 function steer(e,{dx,dy,d,dt},emit,control){if(!byID[e.t])return null;const target={x:e.x+dx,y:e.y+dy};if(!e.noSplit&&e.hp<e.max*.5&&byID[e.t].patterns.some(p=>p.kind==='split')){const children=split(e);e.noSplit=true;control?.split?.(children);}tickPattern(e,target,dt,emit,control);let a=Math.atan2(dy,dx),pace=e.expeditionTele?.left>0?.48:1;
 if(e.expeditionDash?.left>0){e.expeditionDash.left-=dt;a=e.expeditionDash.a;pace=2.8}
 if(e.expeditionZig>0){e.expeditionZig-=dt;a+=Math.sin(e.ph*7)*.7}
 return{ux:Math.cos(a),uy:Math.sin(a),pace,contact:true}}
 function body(s,x,y,crew=1,kind='mini'){return {t:s.id,nm:s.name,x,y,r:s.r||45,hp:Math.round((s.hp||900)*scale*crew),max:Math.round((s.hp||900)*scale*crew),sp:s.speed||60,d:(s.damage||20)*scale,pt:2000,xp:55,c:idColor(s),hit:0,cd:0,ph:0,expeditionKind:kind,...(kind==='mini'?{andromedaMini:true}:{expeditionBoss:true})}}
 function tickBoss(e,players,dt,{move,shot:emit,hurt,summon}){if(!e||e.hp<=0)return;const p=players.reduce((a,b)=>!a||dist(e,b)<dist(e,a)?b:a,null);if(!p)return;e.ph=(e.ph||0)+dt;e.shieldLeft=Math.max(0,(e.shieldLeft||0)-dt);if(!e.shieldLeft)e.enemyShield=0;e.flash=Math.max(0,(e.flash||0)-dt);e.hit=Math.max(0,(e.hit||0)-dt);e.oh=Math.max(0,(e.oh||0)-dt);tickPattern(e,p,dt,emit,{summon});const a=Math.atan2(p.y-e.y,p.x-e.x);let course=a,pace=dist(e,p)>150?e.sp:e.sp*.45;if(e.expeditionDash?.left>0){e.expeditionDash.left-=dt;course=e.expeditionDash.a;pace=e.sp*4}move(e,Math.cos(course)*pace,Math.sin(course)*pace,dt);e.cd=Math.max(0,(e.cd||0)-dt);if(dist(e,p)<e.r+p.r&&e.cd<=0){hurt(p,e.d);e.cd=.75}}
 function tickFields(dt,players,hurt){for(let i=fields.length-1;i>=0;i--){const f=fields[i];if(f.left>0){f.left-=dt;continue}f.life-=dt;if(!f.done){f.done=true;for(const p of players){const dx=p.x-f.x,dy=p.y-f.y,along=dx*Math.cos(f.angle)+dy*Math.sin(f.angle),across=Math.abs(-dx*Math.sin(f.angle)+dy*Math.cos(f.angle));if(f.kind==='beam'?along>=0&&along<=f.length&&across<f.r*.28+p.r:Math.hypot(dx,dy)<f.r+p.r){if(f.kind==='slow')p.expSlow=Math.max(p.expSlow||0,1.8);if(f.kind==='poison')p.expPoison=Math.max(p.expPoison||0,2.4);if(f.d>0)hurt(p,f.d,f.kind==='poison')}}}if(f.kind==='pull')for(const p of players){const d=dist(p,f);if(d>1&&d<f.r){const ratio=dt*80/d;p.x+=(f.x-p.x)*ratio;p.y+=(f.y-p.y)*ratio}}if(f.life<=0)fields.splice(i,1)}}
 function drawFields(c){for(const f of fields){c.save();c.strokeStyle=f.c;c.fillStyle=f.c;c.globalAlpha=f.left>0?.32:.65;c.lineWidth=f.left>0?2:Math.max(4,f.r*.24);if(f.left>0)c.setLineDash([5,5]);c.beginPath();if(f.kind==='beam'){c.moveTo(f.x,f.y);c.lineTo(f.x+Math.cos(f.angle)*f.length,f.y+Math.sin(f.angle)*f.length);c.stroke()}else{c.arc(f.x,f.y,f.r,0,TAU);c.stroke();c.globalAlpha=.12;c.fill()}c.restore()}}
 function draw(c,e,t){const s=spec(e);if(!s)return false;const q=e.expeditionTele;if(q){c.save();c.strokeStyle=e.c;c.globalAlpha=.65;c.setLineDash([5,5]);c.beginPath();c.moveTo(e.x,e.y);c.lineTo(e.x+Math.cos(q.angle)*92,e.y+Math.sin(q.angle)*92);c.stroke();c.restore()}sprite(c,s.art,e.x,e.y+Math.sin(t*2+(e.ph||0))*2,e.r*(e.expeditionKind?2.45:2.55),0,e.hit>0||e.flash>0);return true}
 const weapons=Object.fromEntries([...g.ships.map(s=>s.weapon),...g.destinations.filter(s=>s.reward.kind==='weapon').map(s=>s.reward.weapon||{id:s.reward.value,name:s.reward.name,plan:s.reward.plan,art:s.reward.art})].filter(Boolean).map(w=>[w.id,w]));
 function weaponPlan(id){const w=weapons[id];if(!w)return null;const p=w.plan||{},k=p.kind||'aim',n=clamp(p.count||1,1,k==='ringGap'||k==='radial'?18:5),a=p.spread||.2,offsets=k==='ringGap'?Array.from({length:Math.max(1,n-2)},(_,i)=>.65+(i+.5)*(TAU-1.3)/Math.max(1,n-2)):k==='radial'?Array.from({length:n},(_,i)=>i*TAU/n):Array.from({length:n},(_,i)=>(i-(n-1)/2)*(n>2?a/Math.max(1,n-1):a));return{name:w.name,kind:k,color:idColor(w),damage:p.damage>0&&p.damage<=4?p.damage*12:(p.damage||18),speed:p.speed||680,interval:p.interval||.35,radius:clamp(p.radius||5,3,11),life:p.life||p.duration||1.3,burst:p.burst||(['delayed','burst'].includes(k)?3:1),burstGap:p.burstGap||.09,offsets,pierce:p.pierce||(['beam','pierce','wave'].includes(k)?2:0),splash:p.splash||p.areaRadius||(['area','mine','pull','mortar','node','press','pulse'].includes(k)?Math.max(52,p.radius||68):0),splashFactor:p.splashFactor||.6,bounces:p.bounces||(['chain','bounce','ricochet'].includes(k)?2:0)}}
 function split(e){if(e.noSplit||!byID[e.t]?.patterns?.some(p=>p.kind==='split'))return [];return [-1,1].map((d,i)=>({...stats(e.t,1,0),hp:Math.max(1,Math.round(e.max*.18)),max:Math.max(1,Math.round(e.max*.18)),r:e.r*.60,t:e.t,x:e.x+d*e.r,y:e.y+i*e.r,ph:i,cd:0,hit:0,noSplit:true}))}
 return {catalog:byID,minis,choose,stats,steer,draw,drawMini:draw,drawBoss:draw,createMini:(key,x,y,crew)=>minis[key]?body(minis[key],x,y,crew):null,createBoss:(s,x,y,crew,kind)=>body(s,x,y,crew,kind),tickMini:tickBoss,tickBoss,tickFields,drawFields,clearFields:()=>fields.splice(0),weaponPlan,weapons,gun:()=>null,ricochet:(...args)=>root.NeonAndromedaCombat?.ricochet(...args)||false,splinters:split}
}
const api={catalog,order,register,world,combat,sprite};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NeonExpeditions=api;
})(typeof window!=='undefined'?window:globalThis);
