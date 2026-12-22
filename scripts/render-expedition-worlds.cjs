'use strict';
// Render actual world and hazard drawing calls using a tiny SVG-backed Canvas adapter.
// This produces native engine atlas previews, not live browser gameplay screenshots.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),X=require('../public/game/expeditions.js');
const ids=X.order;const esc=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[v]));
for(const id of ids){const f=path.join(root,'data','expeditions',id+'.json');if(fs.existsSync(f))X.register(JSON.parse(fs.readFileSync(f,'utf8')));}
function canvas(){
 const out=[],stack=[];let tr=[0,0],angle=0,commands=[];
 const c={fillStyle:'#000000',strokeStyle:'#000000',globalAlpha:1,lineWidth:1,font:'12px monospace',textAlign:'left',save(){stack.push({tr:tr.slice(),angle,fillStyle:c.fillStyle,strokeStyle:c.strokeStyle,globalAlpha:c.globalAlpha,lineWidth:c.lineWidth,font:c.font,textAlign:c.textAlign})},restore(){const v=stack.pop();if(!v)return;tr=v.tr;angle=v.angle;for(const k of ['fillStyle','strokeStyle','globalAlpha','lineWidth','font','textAlign'])c[k]=v[k];},translate(x,y){tr[0]+=x;tr[1]+=y},rotate(a){angle+=a},setLineDash(){},beginPath(){commands=[]},moveTo(x,y){commands.push('M '+x+' '+y)},lineTo(x,y){commands.push('L '+x+' '+y)},arc(x,y,r,a,b){const x1=x+Math.cos(a)*r,y1=y+Math.sin(a)*r,x2=x+Math.cos(b)*r,y2=y+Math.sin(b)*r;if(Math.abs(b-a)>6.27)commands.push('M '+(x+r)+' '+y+' A '+r+' '+r+' 0 1 1 '+(x-r)+' '+y+' A '+r+' '+r+' 0 1 1 '+(x+r)+' '+y);else commands.push('M '+x1+' '+y1+' A '+r+' '+r+' 0 '+(Math.abs(b-a)>Math.PI?1:0)+' 1 '+x2+' '+y2)},ellipse(x,y,rx,ry){commands.push('M '+(x+rx)+' '+y+' A '+rx+' '+ry+' 0 1 1 '+(x-rx)+' '+y+' A '+rx+' '+ry+' 0 1 1 '+(x+rx)+' '+y)},
 fillRect(x,y,w,h){out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" '+paint(c.fillStyle,'fill')+' '+transform()+'/>')},fill(){out.push('<path d="'+commands.join(' ')+'" '+paint(c.fillStyle,'fill')+' '+transform()+'/>')},stroke(){out.push('<path d="'+commands.join(' ')+'" fill="none" '+paint(c.strokeStyle,'stroke')+' stroke-width="'+c.lineWidth+'" '+transform()+'/>')},fillText(s,x,y){out.push('<text x="'+x+'" y="'+y+'" font-size="'+(parseInt(c.font.match(/\d+/)?.[0])||12)+'" font-family="monospace" text-anchor="'+(c.textAlign==='center'?'middle':'start')+'" '+paint(c.fillStyle,'fill')+' '+transform()+'>'+esc(s)+'</text>')},get output(){return out.join('')}};
 function paint(v,prop){const m=String(v).match(/^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/);return m?prop+'="rgb('+m.slice(1,4).join(',')+')" '+prop+'-opacity="'+Number(m[4])*c.globalAlpha+'"':prop+'="'+esc(v)+'" '+prop+'-opacity="'+c.globalAlpha+'"';}
 function transform(){return 'transform="translate('+tr.join(' ')+') rotate('+angle*180/Math.PI+')"'}
 return c;
}
const dest=process.env.NEON_MAP_TMP||path.join(root,'docs/media/expediciones');fs.mkdirSync(dest,{recursive:true});
for(const id of ids){const g=X.catalog[id];if(!g)continue;const W=X.world(id),seed=12345,run=W.createRun();let panels=[];
 for(let i=0;i<4;i++){const b=g.biomes[i],spots=[];for(let gy=-9;gy<10;gy++)for(let gx=-9;gx<10;gx++){const o=W.objectAt(gx,gy,seed);if(o&&W.biome(o.x,o.y).id===b.id&&Math.abs(o.x)>600&&Math.abs(o.y)>600)spots.push(o)}
  let best=spots[0]||{x:i%2?-1500:1500,y:i>1?-1500:1500},score=-1;
  for(const s of spots){const count=spots.filter(o=>Math.abs(o.x-s.x)<290&&Math.abs(o.y-s.y)<145).length,points=count+(s.kind==='hazard'?1.5:0);if(points>score){best=s;score=points}}
  const w=630,h=300,cam={x:best.x-w/2,y:best.y-h/2},c=canvas();W.drawWorld(c,cam,w,h,seed,4);c.save();c.translate(-cam.x,-cam.y);run.draw(c,cam,w,h,seed,4);c.restore();
  const x=40+(i%2)*650,y=145+Math.floor(i/2)*350;
  fs.writeFileSync(path.join(dest,id+'-'+i+'.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="630" height="300" viewBox="0 0 630 300">'+c.output+'</svg>');
  panels.push('<defs><clipPath id="p'+i+'"><rect width="'+w+'" height="'+h+'"/></clipPath></defs><g transform="translate('+x+' '+y+')"><g clip-path="url(#p'+i+')">'+c.output+'</g><rect width="'+w+'" height="'+h+'" stroke="'+esc(b.color)+'" stroke-width="2" fill="none"/><rect y="300" width="'+w+'" height="42" fill="#162435"/><text x="14" y="327" font-size="21" font-family="DejaVu Sans" font-weight="bold" fill="#f3f7ff">'+esc(b.name)+'</text><text x="615" y="326" text-anchor="end" font-family="monospace" font-size="14" fill="'+esc(b.color)+'">BIOMA 0'+(i+1)+'</text></g>');
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1360" height="875" viewBox="0 0 1360 875"><rect width="1360" height="875" fill="#0b1321"/><text x="40" y="43" font-family="monospace" font-size="17" font-weight="bold" fill="#8df3dd">NEON SURVIVOR / CARTA ESTELAR</text><text x="40" y="96" font-size="43" font-weight="bold" font-family="DejaVu Sans" fill="#f4f8ff">'+esc(g.name)+'</text><text x="40" y="124" font-family="DejaVu Sans" font-size="17" fill="#9db1c7">Cuatro biomas de un único mapa continuo · render nativo del motor</text>'+panels.join('')+'</svg>';
 fs.writeFileSync(path.join(dest,id+'-04-mapas.svg'),svg);
}
