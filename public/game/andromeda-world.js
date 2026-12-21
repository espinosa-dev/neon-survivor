/* Procedural Andromeda: each quadrant has its own landscape and terrain rules. */
(() => {
  'use strict';
  const CELL = 280, STEP = 3, TAU = Math.PI * 2, TRANSITION = CELL * 1.8;
  const biomes = Object.freeze([
    Object.freeze({id:'crystal',name:'MAR DE CRISTAL',deep:[6,19,30],edge:'#306b92',light:'#7ef4ff',stone:'#2585ab',accent:'#cafaff'}),
    Object.freeze({id:'magnetic',name:'CINTURÓN MAGNÉTICO',deep:[28,13,22],edge:'#79405f',light:'#ffa467',stone:'#b14e68',accent:'#ffe0aa'}),
    Object.freeze({id:'ionized',name:'FALLA IONIZADA',deep:[15,21,24],edge:'#416d53',light:'#baf681',stone:'#4f9d79',accent:'#e5ffd5'}),
    Object.freeze({id:'prismatic',name:'CORONA PRISMÁTICA',deep:[28,13,39],edge:'#663d8d',light:'#ed9aff',stone:'#ad63ca',accent:'#fff2a1'})
  ]);
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const shapeId=(gx,gy)=>gx+':'+gy;
  function hash(x,y,seed) {
    let v=(Math.imul(x,0x45d9f3b)^Math.imul(y,0x119de1f3)^seed)|0;
    v=Math.imul(v^(v>>>16),0x7feb352d); v=Math.imul(v^(v>>>15),0x846ca68b);
    return (v^(v>>>16))>>>0;
  }
  const feather=n=>{const t=clamp(.5+n/(2*TRANSITION),0,1);return t*t*t*(t*(t*6-15)+10)};
  const border=(x,y)=>[
    x+Math.sin(y*.0034)*107+Math.sin(y*.0091)*38,
    y-Math.sin(x*.0031)*92+Math.sin(x*.0082)*39
  ];
  function blendWeights(x,y){
    const [u,v]=border(x,y), a=feather(u), b=feather(v);
    return [a*b,(1-a)*b,a*(1-b),(1-a)*(1-b)];
  }
  const biome=(x,y)=>{
    const [u,v]=border(x,y);
    return biomes[(u<0?1:0)+(v<0?2:0)];
  };
  function sampleBiome(weights,roll){
    let step=roll;
    for(let i=0;i<weights.length;i++){step-=weights[i];if(step<0)return biomes[i]}
    return biomes[biomes.length-1];
  }
  const CLOUD_TINTS=[[26,77,115],[103,39,62],[31,92,68],[88,44,114]];
  const STAR_TINTS=[[145,211,235],[246,189,159],[184,234,157],[229,181,241]];
  const sharedDark=[8,13,25];
  const rgbCss=rgb=>'rgb('+rgb.map(Math.round).join(',')+')';
  const unit=(gx,gy,salt)=>hash(gx,gy,salt)/4294967296;
  const smooth=t=>t*t*(3-2*t);
  function cloudNoise(x,y,size,salt){
    const u=x/size,v=y/size,i=Math.floor(u),j=Math.floor(v), fx=smooth(u-i),fy=smooth(v-j);
    const a=unit(i,j,salt)+(unit(i+1,j,salt)-unit(i,j,salt))*fx;
    const b=unit(i,j+1,salt)+(unit(i+1,j+1,salt)-unit(i,j+1,salt))*fx;
    return a+(b-a)*fy;
  }
  function atmosphere(x,y){
    const flowX=(cloudNoise(x,y,1030,97)-.5)*240;
    const flowY=(cloudNoise(x,y,1120,271)-.5)*280;
    const bx=x+flowX*.44, by=y+flowY;
    const wide=cloudNoise(bx,by*1.35,740,177);
    const folds=cloudNoise(bx*.76,by*2.15,336,389);
    const wisps=cloudNoise(bx*.62,by*2.55,139,661);
    const density=clamp(wide*.64+folds*.28+wisps*.08,0,1);
    // Shared wind shapes one field throughout all four regions; only its tint changes.
    const diffuse=smooth(clamp((density-.19)/.70,0,1));
    const bright=smooth(clamp((density+.17*folds-.47)/.51,0,1));
    return {density,diffuse,bright};
  }
  function mixColor(colors,weights){
    return weights.reduce((rgb,w,i)=>rgb.map((v,k)=>v+colors[i][k]*w),[0,0,0]);
  }
  function backgroundColor(x,y) {
    const weight=blendWeights(x,y), shade=mixColor(biomes.map(b=>b.deep),weight), light=mixColor(CLOUD_TINTS,weight);
    const {diffuse,bright}=atmosphere(x,y), join=1-Math.max(...weight);
    return sharedDark.map((dark,k)=>dark*.40+shade[k]*.62+(light[k]*.24+join*[8,17,34][k])*diffuse+(light[k]*.14)*bright);
  }
  function decorations(x0,y0,x1,y1,seed){
    const placed=[], stream=275;
    for(let gy=Math.floor(y0/stream);gy<=Math.floor(y1/stream);gy++)for(let gx=Math.floor(x0/stream);gx<=Math.floor(x1/stream);gx++){
      const q=hash(gx,gy,seed^0x54fbc52);
      const x=gx*stream+(q&0xffff)*stream/65536, y=gy*stream+(q>>>16)*stream/65536;
      if(x<x0||x>x1||y<y0||y>y1)continue;
      const {density,diffuse}=atmosphere(x,y), chance=.39+.34*diffuse;
      if(unit(gx,gy,seed^0x6a2f1184)>chance)continue;
      const weight=blendWeights(x,y), b=sampleBiome(weight,unit(gx,gy,seed^0xf3da0ce));
      const influence=weight[biomes.indexOf(b)], opacity=(.40+.60*influence)*(.39+.61*density);
      placed.push({x,y,q,b,opacity,weight});
    }
    return placed;
  }
  const cache=new Map();
  function objectAt(gx,gy,seed=0) {
    const id=shapeId(gx,gy), key=seed+':'+id;
    if(cache.has(key)) return cache.get(key);
    const h=hash(gx,gy,seed^0x21a74dc), p=h%100;
    const x=gx*CELL+102+(h>>>8)%76, y=gy*CELL+101+(h>>>18)%80;
    let b=sampleBiome(blendWeights(x,y),hash(gx,gy,seed^0x43f17a)/4294967296);
    let type=null;
    if(gx===1&&gy===0){type='crystal';b=biomes[0]}
    else if(gx===0&&gy===1){type='crystalCache';b=biomes[0]}
    else if(gx===-2&&gy===1){type='magnet';b=biomes[1]}
    else if(gx===1&&gy===-2){type='ionVent';b=biomes[2]}
    else if(gx===-2&&gy===-2){type='prism';b=biomes[3]}
    else if(gx!==0||gy!==0) {
      if(p<29) type=b.id==='crystal'?'crystal':b.id==='magnetic'?'magnet':b.id==='ionized'?'ionVent':'prism';
      else if(p<36) type='crystalCache';
    }
    const r=type==='crystal'?44+(h>>>25)%15:type==='prism'?61:type==='crystalCache'?14:type==='magnet'?126:89;
    const o=type?Object.freeze({id,h,biome:b,type,x,y,r,reach:r,solid:type==='crystal',xp:26,heal:15}):null;
    cache.set(key,o);
    if(cache.size>1200)cache.delete(cache.keys().next().value);
    return o;
  }
  function visit(x1,y1,x2,y2,seed,f){
    for(let gy=Math.floor(y1/CELL);gy<=Math.floor(y2/CELL);gy++)for(let gx=Math.floor(x1/CELL);gx<=Math.floor(x2/CELL);gx++){
      const o=objectAt(gx,gy,seed); if(o)f(o);
    }
  }
  const near=(x,y,pad,seed,f)=>visit(x-pad,y-pad,x+pad,y+pad,seed,f);
  const distance=(x,y,o)=>Math.hypot(x-o.x,y-o.y);
  function solid(x,y,r,seed){let blocked=false; near(x,y,r+60,seed,o=>{if(o.solid&&distance(x,y,o)<r+o.r)blocked=true});return blocked}
  function resolve(p,seed){near(p.x,p.y,p.r+60,seed,o=>{if(!o.solid)return;const d=distance(p.x,p.y,o),r=p.r+o.r;if(d>=r)return;p.x=o.x+(d?(p.x-o.x)*r/d:r);p.y=o.y+(d?(p.y-o.y)*r/d:0)})}
  function isHazard(x,y,r,seed){let result=false;near(x,y,r+130,seed,o=>{if((o.type==='ionVent'||o.type==='magnet')&&distance(x,y,o)<r+o.r)result=true});return result}
  function speedFactor(x,y,seed){let factor=1;near(x,y,126,seed,o=>{if(o.type!=='magnet'&&o.type!=='prism')return;const d=distance(x,y,o);if(d>=o.r)return;const q=1-d/o.r;if(o.type==='magnet')factor=Math.min(factor,1-.42*q);else if(o.type==='prism')factor=Math.max(factor,1+.32*q)});return factor}
  function applyGravity(p,dt,seed){
    near(p.x,p.y,130,seed,o=>{
      if(o.type!=='magnet')return;
      const d=distance(p.x,p.y,o);
      if(d<1||d>=o.r)return;
      const f=dt*145*(1-d/o.r)/d;
      p.x+=(o.x-p.x)*f;p.y+=(o.y-p.y)*f;
    });
  }
  const rect=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
  const px=(c,col,x,y,n=STEP)=>rect(c,col,Math.floor(x/n)*n,Math.floor(y/n)*n,n,n);
  const visible=(o,cam,w,h,r)=>o.x+r>=cam.x&&o.x-r<=cam.x+w&&o.y+r>=cam.y&&o.y-r<=cam.y+h;
  // Hazards have game-readable silhouettes; dithered faces are baked once per art seed.
  const FORM_COLORS={
    crystal:['#08141f','#102235','#19344d','#24506d','#3a7095','#65a5b8','#a6d9db','#e4fbf1'],
    quartz:['#102839','#163653','#25516c','#307e9a','#4fa9b2','#75cfcf','#adf1e4','#effff2'],
    magnet:['#1b1420','#30212e','#52313c','#78404a','#a35e59','#cb825b','#ffc48b','#ffe6bc'],
    coil:['#170e22','#342242','#5b304d','#804155','#bd6354','#e78855','#ffd07f','#fff0ad'],
    ionVent:['#101a23','#182b32','#293f40','#3e5650','#5b7666','#8c9d77','#bfcf9b','#e0e7bb'],
    ionCore:['#142725','#284331','#48663e','#719447','#9db657','#cee17c','#edf0a1','#ffffd7'],
    prism:['#17132a','#2e2345','#50366a','#714c92','#9560af','#b786cc','#e2a8eb','#f6ddfa'],
    opal:['#17334b','#29536b','#3e7d8f','#5aacad','#7acfc4','#9ce9d5','#d0f8e4','#fdfff0'],
    crystalCache:['#10172a','#233146','#465a70','#6a8498','#8aaabd','#b2cfd5','#e1efda','#fff8d5']
  };
  const GLINT=['#a2fbfd','#ffd28b','#eafa99','#f7a5ed'];
  const spriteArt=new Map(), ART_HALF=86, ART_GRID=2;
  const shadeIndex=(v)=>clamp(Math.round(v),0,7);
  function tex(x,y,seed){
    const d=hash(x,y,seed)&255, f=hash(x>>2,y>>2,seed^0x2d04)&255;
    return (d/255-.5)*.81+(f/255-.5)*.99+(((x^y)&1)-.5)*.22;
  }
  function shadePlot(c,palette,x0,y0,left,top,right,bottom,paint){
    for(let py=top;py<bottom;py+=ART_GRID)for(let px=left;px<right;px+=ART_GRID){
      const swatch=paint(px+.7,py+.7,px>>1,py>>1);
      if(swatch===null)continue;
      rect(c,typeof swatch==='number'?palette[shadeIndex(swatch)]:swatch,x0+px,y0+py,ART_GRID,ART_GRID);
    }
  }
  function boulder(c,o,x,y,rx,ry,palette,seed,bias=0){
    const angle=(seed%70-35)*.012;
    shadePlot(c,palette,x,y,-rx-4,-ry-4,rx+4,ry+4,(px,py,u,v)=>{
      const sx=(px+py*angle)/rx, sy=py/ry, a=Math.atan2(sy,sx);
      const n=Math.hypot(sx,sy), rim=1+.088*Math.sin(a*5+(seed%13))+.048*Math.cos(a*11);
      if(n>rim)return null;
      const lit=.69-.34*sx-.42*sy;
      let lum=1.6+lit*2.15+tex(u,v,seed)+bias;
      if(rim-n<.14)lum-=1.4;
      if(rim-n<.075&&sy<-.29)lum+=2.05;
      if(Math.abs(Math.sin(px*.14+py*.20+seed*.004+Math.sin(py*.15)))<.073&&n<.93)lum+=1.02;
      return lum;
    });
  }
  function crystalSpire(c,x,y,width,height,lean,seed,accent=false){
    const pal=FORM_COLORS.quartz;
    shadePlot(c,pal,x,y,-width-18,-height-4,width+18,5,(px,py,u,v)=>{
      const f=clamp(-py/height,0,1), axis=lean*f+(1-f)*-3;
      const profile=f>.80?Math.max(.06,(1-f)*4.5):1-.29*f;
      const dx=(px-axis)/(width*profile);
      if(f>=1||Math.abs(dx)>1||py>2+Math.sin(dx*3)*2)return null;
      const face=dx<-.18?4.8:dx>.30?2.45:3.85;
      let lum=face+f*.79+(accent?.55:0)+tex(u,v,seed);
      if((hash(u,v,seed^511)&31)===0)lum+=1.10;
      if(Math.abs(dx+.20)<.13||Math.abs(dx+.83)<.115&&f>.43)lum+=1.55;
      if(Math.abs(Math.sin(py*.105+dx*4+seed*.001))<.09)lum+=.68;
      if(dx>.87||f<.11||Math.abs(dx)>.95)lum-=1.47;
      return lum;
    });
  }
  function drawCrystalArt(c,o,x,y){
    const r=o.r,s=o.h, z=r/51;
    boulder(c,o,x+4,y+12,Math.round(r*.96),Math.round(r*.62),FORM_COLORS.crystal,s,-.18);
    boulder(c,o,x-22*z,y-2,Math.round(r*.43),Math.round(r*.35),FORM_COLORS.crystal,s^253,.13);
    boulder(c,o,x+29*z,y+10,Math.round(r*.40),Math.round(r*.28),FORM_COLORS.crystal,s^163,-.28);
    const spikes=[[-28,8,7,30,-12],[24,4,10,42,11],[-12,16,13,57,-13],[9,9,15,66,8],[30,22,9,29,10],[-33,23,9,24,-14],[-4,29,11,39,-6],[13,28,8,31,9]];
    for(let i=0;i<spikes.length;i++){
      const [a,b,w,h,l]=spikes[i], d=hash(i,s,941);
      crystalSpire(c,x+a*z,y+b*z,Math.round(w*z),Math.round(h*z)+(d%12-5),l+(d>>>13)%9-4,d,i===3);
    }
    for(let i=0;i<13;i++){
      const d=hash(i,s,149), px=x+(d%83-41)*z, py=y+10+((d>>>15)%29);
      if(d%3===0)pxLine(c,px,py,px+4,py-6,'#68bbc1',2);
      else rect(c,d%2?'#31566c':'#3e7490',px,py,2+(d&1),2);
    }
  }
  function pxLine(c,x1,y1,x2,y2,col,step=2){
    const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/step));
    for(let i=0;i<=n;i++)rect(c,col,x1+(x2-x1)*(i/n),y1+(y2-y1)*(i/n),step,step);
  }
  function drawMagnetArt(c,o,x,y){
    const s=o.h, slant=.13+(s%9)*.01;
    const frame=FORM_COLORS.magnet, lit=FORM_COLORS.coil;
    shadePlot(c,frame,x,y,-68,-46,68,46,(px,py,u,v)=>{
      const dx=px+py*.20,dy=py-px*slant;
      const ellipse=Math.hypot(dx/56,dy/27);
      const ring=ellipse>.75&&ellipse<1.10;
      const jaw=Math.abs(dx)<43&&Math.abs(dy)<27&&Math.abs(dx)*.43+Math.abs(dy)<39;
      const truss=Math.abs(dx)>42&&Math.abs(dx)<66&&Math.abs(dy)<7;
      if(!ring&&!jaw&&!truss)return null;
      let v0=2.2+tex(u,v,s)+(dy<0?1.06:0);
      if((Math.floor((dx+58)/7)&1)===0&&ring)v0+=1.05;
      if(ellipse>=1.04||Math.abs(dx)>60)v0-=.94;
      if(ring&&Math.sin(dx*.16+dy*.32)> .36)v0+=.91;
      if(jaw&&Math.abs(dy)<7&&Math.abs(dx)>20)v0=dx<0?4.8:3.6;
      if(jaw&&Math.abs(dy)<.7&&Math.abs(dx)>20)v0=6.9;
      return v0;
    });
    shadePlot(c,lit,x,y,-24,-36,24,36,(px,py,u,v)=>{
      const off=px+.12*py, d=Math.hypot(off/23,py/33);
      if(d>1.0)return null;
      const spine=Math.abs(off)<4.0, housing=d>.71, segment=(py+35)%10;
      let p=housing?2.7:Math.max(segment>6?1.55:4.7, spine?6.7:0);
      if(d<.90&&Math.abs(off)<2.4)p=7;
      return p+tex(u,v,s^142)*.68+(off<0?.29:-.25);
    });
    for(const dir of [-1,1]){
      const px=x+dir*56,py=y+dir*10;
      pxLine(c,px,py,px+dir*8,py-dir*13,'#8e5c54',3);
      rect(c,'#e1a97b',px+dir*9,py-dir*14,3,3);
      rect(c,'#6b4b55',px-dir*6,py+5,9,2);
    }
  }
  const VENT_FORMS=[
    [-1.28,55,31,-13,15,1.8],[-.72,68,31,9,12,2.4],[-.18,61,28,-7,11,1.6],
    [.42,54,30,6,16,2.1],[.96,64,28,12,11,1.4],[1.38,57,37,-9,16,2.9]
  ];
  function drawVentArt(c,o,x,y){
    const s=o.h, gx=Math.floor(o.x/CELL), gy=Math.floor(o.y/CELL);
    const v=((gx+2*gy+(s>>>28)%2)%VENT_FORMS.length+VENT_FORMS.length)%VENT_FORMS.length;
    const [angle,length,width,sweep,wave,frequency]=VENT_FORMS[v];
    const ux=Math.cos(angle),uy=Math.sin(angle), mirror=(s>>>5)&1?1:-1;
    const bend=(py)=>{
      const t=py/length;
      return mirror*(sweep*t+Math.sin(t*frequency*Math.PI+(s%17)*.13)*wave*(.80+.20*Math.cos(t*2.9)));
    };
    const halfWidth=width+Math.abs(sweep)+wave+6, halfHeight=length+2;
    const ex=Math.min(80,Math.ceil(Math.abs(ux)*halfWidth+Math.abs(uy)*halfHeight)), ey=Math.min(80,Math.ceil(Math.abs(uy)*halfWidth+Math.abs(ux)*halfHeight));
    shadePlot(c,FORM_COLORS.ionVent,x,y,-ex,-ey,ex,ey,(xx,yy,u,w)=>{
      const px=xx*ux+yy*uy, py=-xx*uy+yy*ux, t=py/length, f=1-Math.abs(t);
      if(f<0)return null;
      const dx=px-bend(py), ridge=3.0*Math.sin(py*.22+s%12), taper=3.6+width*Math.max(0,f)**(.54+(v%3)*.10);
      const side=dx<0?-1:1, spread=Math.max(2,taper*(1+side*.17*Math.sin(py*.084+s%9))+ridge);
      if(Math.abs(dx)>spread)return null;
      const n=Math.abs(dx)/spread, grain=tex(u,w,s^345), fault=Math.abs(dx)*.24;
      let p=1.6+(dx<0?1.29:.5)+(1-n)*.66+grain;
      if(n>.85)p-=.8;
      if(Math.sin(Math.abs(dx)*.27+py*.17+grain*.67)>.79)p+=1.4;
      const fork=.10+(.24*(v%3)), split=v%2===0?1:-1;
      const forkPos=mirror*(t-fork)*61;
      if(fault<1.15||(split*t>fork&&split*t<.87&&Math.abs(dx-forkPos)<1.9)){
        return FORM_COLORS.ionCore[shadeIndex((fault<.54?6.55:4.85)+grain)];
      }
      return p+(Math.abs(dx)<9?.90:0);
    });
    const trace=(px,py)=>[x+px*ux-py*uy,y+px*uy+py*ux];
    for(let i=0;i<8+(v%4);i++){
      const d=hash(i,s,225), py=(d%101-50)*length/66, px=bend(py)+(d&1?1:-1)*8;
      const a=trace(px,py), b=trace(px+(d&1?1:-1)*(6+(d>>>11)%13),py+(d>>>17)%12-6);
      pxLine(c,a[0],a[1],b[0],b[1],FORM_COLORS.ionVent[3+(d%2)],1);
    }
  }
  function drawPrismArt(c,o,x,y){
    const s=o.h, pal=FORM_COLORS.prism;
    boulder(c,o,x+8,y+12,48,30,pal,s^423,-.38);
    shadePlot(c,pal,x,y,-53,-55,53,55,(px,py,u,v)=>{
      const tilt=px+py*.22, dy=py-px*.08, a=Math.atan2(dy,tilt), rad=Math.hypot(tilt/47,dy/45);
      const shape=1+.09*Math.sin(a*5+s%3)-.045*Math.cos(a*9);
      if(rad>shape||Math.abs(tilt)+Math.abs(dy)*.8>58)return null;
      const shard=Math.floor((a+Math.PI)*6/TAU), stripe=Math.sin(px*.125+py*.16+.67*shard);
      let color=shard%3===0?4.7:shard%2===0?3.5:2.6;
      color+=tex(u,v,s)+.55*stripe;
      if(rad>.80)color-=.88;
      if(rad>.92&&py<-7)color+=1.30;
      if(Math.abs(Math.sin(a*5))<.14)color+=.89;
      if((Math.abs(tilt)<13&&Math.abs(dy)<23)|| (stripe>.92&&rad<.75&&shard%3===0)){
        const sparkle=(hash(u,v,s^751)%14===0?.75:0);
        return FORM_COLORS.opal[shadeIndex(3.2+(1-rad)*1.25+stripe+tex(u,v,s)+sparkle)];
      }
      return color;
    });
    for(let i=0;i<6;i++){
      const a=i*2.395+s%10,d=39+i*5,dot=hash(i,s,418);
      boulder(c,o,x+Math.cos(a)*d,y+Math.sin(a)*d*.64,5+dot%6,4+(dot>>>5)%4,i%2?pal:FORM_COLORS.opal,d,-.1);
    }
  }
  function drawCacheArt(c,o,x,y){
    const pal=FORM_COLORS.crystalCache,s=o.h;
    shadePlot(c,pal,x,y,-25,-19,25,19,(px,py,u,v)=>{
      const ax=Math.abs(px),ay=Math.abs(py);
      if(ay>13||ax>21||ax+ay*.72>26)return null;
      const n=tex(u,v,s); let v0=(py<-3?4.18:2.9)+n;
      if(ax>17)v0-=1.44;
      if(ay>10)v0-=.98;
      if(ay>7&&ax>7&&ax<16)v0+=.69;
      if(py>1&&py<5)v0-=1.95;
      if(px>-4&&px<4&&py<4&&py>-7)return px<0?o.biome.light:o.biome.accent;
      return v0;
    });
    for(const dx of [-16,14]){
      rect(c,'#101426',x+dx,y-9,3,3);
      rect(c,'#d8dcbb',x+dx,y-7,1,1);
      rect(c,'#233047',x+dx+2,y+7,2,2);
    }
  }
  function stampedTerrain(o){
    const key=o.type+':'+o.h+':'+o.biome.id, existing=spriteArt.get(key);
    if(existing){spriteArt.delete(key);spriteArt.set(key,existing);return existing}
    const im=tileCanvas(ART_HALF*2,ART_HALF*2),c=im?.getContext?.('2d');
    if(!c||!c.fillRect)return null;
    const painters={crystal:drawCrystalArt,magnet:drawMagnetArt,ionVent:drawVentArt,prism:drawPrismArt,crystalCache:drawCacheArt};
    painters[o.type](c,o,ART_HALF,ART_HALF);
    spriteArt.set(key,im);
    if(spriteArt.size>88)spriteArt.delete(spriteArt.keys().next().value);
    return im;
  }
  const ART_TYPES=new Set(['crystal','magnet','ionVent','prism','crystalCache']);
  function renderTerrain(c,o,t){
    if(!ART_TYPES.has(o.type)||!c.drawImage)return renderTerrainFallback(c,o,t);
    const art=stampedTerrain(o);
    if(!art)return renderTerrainFallback(c,o,t);
    const {x,y,h,r,biome:b}=o, shift=o.type==='crystal'?0:Math.round(Math.sin(t*1.65+h%7)*3);
    if(o.type==='magnet'){
      for(let j=0;j<7;j++)for(let k=0;k<11;k++){
        const d=29+k*8.6, a=j*TAU/7+d*.018+Math.sin(t*1.1+j)*.11;
        c.globalAlpha=.13+.33*(1-k/11);px(c,(k+Math.floor(t*5)+j)%6===0?b.accent:b.stone,x+Math.cos(a)*d,y+Math.sin(a)*d,2+(k%2));
      }
    }else if(o.type==='ionVent'){
      const phase=t%3, flash=phase>=1.8&&phase<2.28, warning=phase>=1.22&&phase<1.8;
      c.globalAlpha=flash?.72:warning?.47:.19;
      for(let i=0;i<(flash?44:27);i++){
        const k=hash(i,h,813),a=i*2.39+t*.32,d=(k%r)*(.82+(flash?.18:0)),col=flash?(i%5===0?b.accent:b.light):(warning?'#e7d86d':b.stone);
        const dx=d*Math.cos(a),dy=d*Math.sin(a);
        px(c,col,x+dx,y+dy,flash?3:2);
        if(flash&&i%7===0)pxLine(c,x+dx,y+dy,x+dx*1.06,y+dy*1.06,col,2);
      }
    }else if(o.type==='prism'){
      for(let j=0;j<6;j++){
        const a=t*.3+j*TAU/6, d=38+(Math.sin(t*2.6+j+h%3)*16)+j*2;
        c.globalAlpha=.15+j*.042;px(c,j%2?b.light:'#b3f6df',x+Math.cos(a)*d,y+Math.sin(a)*d,2+j%2);
      }
    }
    c.globalAlpha=1;
    c.drawImage(art,Math.round(x)-ART_HALF,Math.round(y+shift)-ART_HALF);
    if(o.type!=='crystalCache'){
      for(let j=0;j<4;j++){
        const k=hash(j,h,841),xx=x+(k%59)-29,yy=y+((k>>>8)%50)-25+shift, pulse=Math.sin(t*2.3+j*1.75+(h%13));
        if(pulse<.68)continue;
        c.globalAlpha=(pulse-.60)*1.5;
        rect(c,b.accent,xx-2,yy,5,1);rect(c,b.accent,xx,yy-2,1,5);
      }
      c.globalAlpha=1;
    }
  }

  function renderTerrainFallback(c,o,t){
    const {x,y,r,h,biome:b}=o;
    if(o.type==='crystal') {
      for(let j=-9;j<=9;j++){
        const v=1-(j/10)**2, half=Math.floor(r*.94*Math.sqrt(v));
        rect(c,j%3===0?'#102f47':'#0a273e',x-half,y+j*4,2*half,3);
      }
      for(let j=0;j<7;j++){
        const s=hash(j,h,391), wide=5+s%9, tall=21+(s>>>10)%42, ox=x+((s>>>17)%61)-30, oy=y+((s>>>23)%45)-15;
        const slant=(s>>>25)%11-5;
        for(let i=0;i<tall;i+=3){
          const q=i/tall, half=Math.max(2,Math.round(wide*Math.min(1,q*4+.08)));
          const xx=ox+slant*(1-q), yy=oy-tall+i;
          rect(c,'#08263d',xx-half-2,yy-1,half*2+4,4);
          rect(c,b.stone,xx-half,yy,half*2,3);
          rect(c,'#17486f',xx+1,yy,half-1,3);
          if(q<.72)rect(c,b.light,xx-half,yy,3,3);
        }
        px(c,b.accent,ox+slant,oy-tall,4);
      }
      for(let k=0;k<8;k++){const a=k*2.39+h*.001; const d=23+(h>>>k)%28; px(c,k%3?b.edge:b.light,x+Math.cos(a)*d,y+Math.sin(a)*d,3)}
    } else if(o.type==='magnet'){
      for(let j=0;j<7;j++)for(let k=0;k<11;k++){
        const rr=26+k*9, a=j*TAU/7+rr*.017+Math.sin(t*1.1+j)*.10;
        c.globalAlpha=.12+.21*(1-k/11); px(c,(k+Math.floor(t*5)+j)%6===0?b.accent:b.stone,x+Math.cos(a)*rr,y+Math.sin(a)*rr,3+(k%2));
      }
      c.globalAlpha=1;
      rect(c,'#230f28',x-24,y-14,48,28);
      rect(c,b.edge,x-20,y-12,40,25);
      rect(c,'#87364d',x-15,y-13,30,26);
      rect(c,'#ea625d',x-12,y-11,6,22);
      rect(c,'#d49156',x+6,y-11,6,22);
      rect(c,b.accent,x-2,y-6,4,12);
    } else if(o.type==='ionVent'){
      const phase=t%3, flash=phase>=1.8&&phase<2.25, warning=phase>=1.22&&phase<1.8;
      c.globalAlpha=flash?.67:warning?.47:.21;
      for(let i=0;i<38;i++){
        const a=i*2.39+t*.3, d=5+hash(i,h,813)%83, xx=x+d*Math.cos(a), yy=y+d*Math.sin(a), col=i%5?b.stone:b.accent;
        px(c,col,xx,yy,4); if((flash||warning)&&i%4===0)px(c,col,xx+4,yy-3,3);
      }
      c.globalAlpha=1;
      for(let k=-15;k<=15;k++){
        const yy=y+k*3, xx=x+Math.sin(k*1.1+h)*8+k*2;
        rect(c,'#152c2c',xx-9,yy,19,3);
        rect(c,flash?b.light:warning?'#e7d86d':b.edge,xx-2,yy,6,3);
        if(k%2===0&&flash)px(c,b.accent,xx,yy,3);
      }
    } else if(o.type==='prism'){
      for(let i=-12;i<=12;i++){
        const half=36-Math.abs(i)*2.65;
        rect(c,b.edge,x-half-3,y+i*3,half*2+6,3);
        rect(c,b.stone,x-half,y+i*3,half*2,3);
        rect(c,i<0?b.light:'#6c397e',x-half,y+i*3,half,3);
      }
      for(let i=0;i<5;i++){
        const a=i*1.26+t*.38;
        for(let k=13;k<58;k+=5)px(c,[b.accent,b.light,'#71d9f4','#ff9fb9',b.stone][i],x+Math.cos(a)*k,y+Math.sin(a)*k,3);
      }
      rect(c,b.accent,x-5,y-5,10,10);
    } else {
      const by=y+Math.round(Math.sin(t*2+h%7)*3);
      rect(c,'#111a2e',x-16,by-9,32,18);
      rect(c,b.edge,x-12,by-11,24,22);
      rect(c,b.light,x-9,by-5,18,3);
      rect(c,b.accent,x-3,by-3,6,6);
      px(c,b.stone,x-14,by+10,4);px(c,b.stone,x+11,by+10,4);
    }
  }
  // All art is painted in world coordinates. Neighbor descriptors are sampled when
  // baking a tile, so a ridge or nebula does not get cut off where tiles meet.
  const sceneTiles=new Map(), SAMPLE=8, MAX_SCENE_TILES=76;
  const tileCanvas=(width,height)=>{
    const canvas=typeof document!=='undefined'&&document.createElement?.('canvas');
    if(!canvas)return null;
    canvas.width=width; canvas.height=height;
    return canvas;
  };
  function landscape(c,{x,y,q,b,opacity,weight}){
    const lean=((q>>>16)%21-10)*.055;
    const g=mixColor(CLOUD_TINTS,weight), light=rgbCss(g.map((v,k)=>v*.70+STAR_TINTS[biomes.indexOf(b)][k]*.30));
    const shadow=rgbCss(g.map(n=>n*.77+6)), medium=rgbCss(g.map(n=>n*.91+8));
    const spread=41+(q>>>8)%63;
    if(b.id==='crystal'){
      for(let j=0;j<7;j++){
        const d=hash(j,q,201), lx=x+((d>>>8)%spread-spread*.5), ly=y+((d>>>19)%35-17);
        const size=5+(d>>>13)%20, left=2+d%6, side=d&1?1:-1;
        c.globalAlpha=opacity*(.19+(d%10)*.034);
        for(let k=0;k<size;k+=3){
          const half=Math.max(2,Math.min(left,k*.58+1)), ox=lx+side*Math.floor(k*.28);
          rect(c,k%9===0?shadow:medium,ox-half,ly-size+k,half*2,3);
          if(k<size*.58)rect(c,light,ox-half,ly-size+k,1,2);
        }
      }
    }else if(b.id==='magnetic'){
      for(let row=0;row<3;row++){
        const arc=(row+2)*7+q%16,len=14+(q+row*7)%14;
        for(let i=0;i<len;i++){
          const u=i/(len-1), a=u*2.2+(q%31)*.4, xx=Math.cos(a)*arc, yy=Math.sin(a)*arc*.59+lean*xx;
          c.globalAlpha=opacity*(.12+.40*Math.sin(Math.PI*u));
          px(c,i%5===0?light:medium,x+xx,y+yy,i%3===0?2:1);
        }
      }
    }else if(b.id==='ionized'){
      let xx=0,yy=0;
      for(let j=0;j<20;j++){
        const d=hash(j,q,812), u=j/19;
        xx+=d&1?5:-3; yy+=(j<10?1:-1)*(2+d%4);
        c.globalAlpha=opacity*(.25+.32*Math.sin(Math.PI*u));
        rect(c,j%4?medium:light,x+xx,y+yy,3,2);
        px(c,shadow,x+xx-11,y+yy+3,2);
      }
    }else{
      for(let j=0;j<6;j++){
        const d=hash(j,q,831), lx=x+d%spread-spread*.5,ly=y+(d>>>10)%47-23,size=3+(d>>>17)%13;
        c.globalAlpha=opacity*(.24+(d%10)*.036);
        for(let i=-size;i<=size;i+=3){
          const width=Math.max(1,Math.floor((size-Math.abs(i))*1.16));
          rect(c,shadow,lx-width,ly+i,2*width,2);
          rect(c,j%2?medium:light,lx-width,ly+i,width,1);
        }
      }
    }
    c.globalAlpha=1;
  }
  function bakeTile(tx,ty,seed){
    const im=tileCanvas(CELL,CELL), steps=CELL/SAMPLE, image=tileCanvas(steps+3,steps+3);
    const c=im?.getContext?.('2d'), sc=image?.getContext?.('2d');
    if(!c||!sc||!sc.createImageData||!sc.putImageData||!c.drawImage)return null;
    const x0=tx*CELL,y0=ty*CELL, n=steps+3, pxs=sc.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const rgb=backgroundColor(x0+(x-1)*SAMPLE,y0+(y-1)*SAMPLE), i=(y*n+x)*4;
      for(let k=0;k<3;k++)pxs.data[i+k]=rgb[k];
      pxs.data[i+3]=255;
    }
    sc.putImageData(pxs,0,0);
    c.imageSmoothingEnabled=true;
    c.drawImage(image,-SAMPLE*1.5,-SAMPLE*1.5,n*SAMPLE,n*SAMPLE);
    c.save();c.translate(-x0,-y0);
    const pad=126;
    for(const landmark of decorations(x0-pad,y0-pad,x0+CELL+pad,y0+CELL+pad,seed))landscape(c,landmark);
    c.restore();
    return im;
  }
  function sceneTile(tx,ty,seed){
    const key=seed+':'+tx+':'+ty;
    if(sceneTiles.has(key)){
      const tile=sceneTiles.get(key);
      sceneTiles.delete(key);sceneTiles.set(key,tile); return tile;
    }
    const tile=bakeTile(tx,ty,seed);
    if(tile){sceneTiles.set(key,tile); if(sceneTiles.size>MAX_SCENE_TILES)sceneTiles.delete(sceneTiles.keys().next().value)}
    return tile;
  }
  function drawWorld(c,cam,w,h,seed,t=0){
    c.save();
    const cx=Math.round(cam.x),cy=Math.round(cam.y);
    for(let y=Math.floor(cy/CELL);y<=Math.floor((cy+h)/CELL);y++)for(let x=Math.floor(cx/CELL);x<=Math.floor((cx+w)/CELL);x++){
      const t=sceneTile(x,y,seed);
      if(t&&c.drawImage)c.drawImage(t,x*CELL-cx,y*CELL-cy);
      else {
        const sample=28;
        for(let j=0;j<CELL;j+=sample)for(let i=0;i<CELL;i+=sample){
          const rgb=backgroundColor(x*CELL+i+sample/2,y*CELL+j+sample/2).map(Math.round);
          rect(c,'rgb('+rgb.join(',')+')',x*CELL-cx+i,y*CELL-cy+j,sample,sample);
        }
      }
    }
    const g=69;
    for(let gy=Math.floor(cy/g)-1;gy<=Math.floor((cy+h)/g)+1;gy++)for(let gx=Math.floor(cx/g)-1;gx<=Math.floor((cx+w)/g)+1;gx++){
      const q=hash(gx,gy,seed^0x15b22d), wx=gx*g+q%g,wy=gy*g+(q>>>16)%g;
      const tint=rgbCss(mixColor(STAR_TINTS,blendWeights(wx,wy)));
      const fx=wx-cx, fy=wy-cy, twinkle=.5+.5*Math.sin(t*.8+q%17);
      c.globalAlpha=.16+.18*twinkle;
      for(let j=0;j<4;j++){
        const a=hash(j,q,0x2618), xx=fx+(a%47)-23, yy=fy+((a>>>12)%51)-25;
        rect(c,tint,xx,yy,1,1);
      }
      if(q%8===0){
        c.globalAlpha=.44+.28*twinkle; rect(c,tint,fx,fy,2,2);
        if(q%23===0){c.globalAlpha=.30;rect(c,tint,fx-3,fy+.5,8,1);rect(c,tint,fx+.5,fy-3,1,8)}
      }
    }
    c.globalAlpha=1;
    c.translate(-cx,-cy);
    visit(cam.x-85,cam.y-85,cam.x+w+85,cam.y+h+85,seed,o=>{if(o.solid&&visible(o,cam,w,h,85))renderTerrain(c,o,t)});
    c.restore();
  }
  const noop=()=>{}, none=()=>null;
  function createRun(){
    const claimed=new Set(), charges=new Map();
    let time=0;
    function tick(dt,seed,players,{claim=noop,hurt=noop}={}){
      const step=clamp(dt,0,.1);
      const old=time; time+=step;
      const ionPulse=Math.floor((old+1.2)/3)!==Math.floor((time+1.2)/3);
      const next=new Set();
      for(const p of players){
        if(p.hp<=0)continue;
        near(p.x,p.y,99,seed,o=>{
          const d=distance(p.x,p.y,o);
          if(o.type==='ionVent'&&ionPulse&&d<o.r)hurt(p,9);
          if(o.type!=='crystalCache'||claimed.has(o.id)||d>55)return;
          const k=o.id+'/'+p.id;
          const after=(charges.get(k)||0)+step;
          if(after+1e-8>=1.2){claimed.add(o.id);charges.delete(k);claim(p,o)}
          else {next.add(k);charges.set(k,after)}
        });
      }
      for(const key of charges.keys())if(!next.has(key))charges.delete(key);
    }
    function points(cam,w,h,seed){
      const result=[];
      visit(cam.x-130,cam.y-130,cam.x+w+130,cam.y+h+130,seed,o=>{if(!o.solid&&!claimed.has(o.id)&&visible(o,cam,w,h,Math.max(28,o.r)))result.push(o)});
      return result;
    }
    function draw(c,cam,w,h,seed,t=0){
      c.save();
      for(const o of points(cam,w,h,seed)){
        renderTerrain(c,o,o.type==='ionVent'&&time>0?time:t);
        if(o.type==='crystalCache'){
          let progress=0;
          for(const [key,value] of charges)if(key.startsWith(o.id+'/'))progress=Math.max(progress,value/1.2);
          if(progress){rect(c,'#122c47',o.x-16,o.y+20,32,4);rect(c,o.biome.light,o.x-16,o.y+20,Math.round(progress*32),4)}
        }
      }
      c.restore();
    }
    return {tick,draw,points,snapshot:()=>({claimed:[...claimed],cleared:[],charges:[],andromedaTime:time}),
      restore(s){claimed.clear();charges.clear(); time=Number.isFinite(s?.andromedaTime)?Math.max(0,s.andromedaTime):0;for(const id of Array.isArray(s?.claimed)?s.claimed:[])if(typeof id==='string'&&/^-?\d+:-?\d+$/.test(id))claimed.add(id)},
      navigationTarget:none,clearCelestial:noop,celestialAt:none,celestialSignal:none,applyGravity,applyCelestialGravity:noop};
  }
  const api=Object.freeze({biomes,biome,district:biome,blendWeights,backgroundColor,decorations,objectAt,solid,resolve,speedFactor,isHazard,applyGravity,applyTONGravity:noop,applyCelestialGravity:noop,celestialAt:none,celestialSignal:none,celestialSites:()=>[],satelliteCell:none,cartographerSite:none,tonAt:none,drawWorld,createRun});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(typeof window!=='undefined')window.NeonAndromedaWorld=api;
})();
