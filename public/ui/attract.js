/* Hangar attract scene: cached pixel background beneath independent ambient motion. */
(() => {
  'use strict';
  const art = window.NeonArt, canvas = document.getElementById('coverCanvas');
  const menu = document.getElementById('menu'), ctx = canvas?.getContext('2d');
  if (!art || !menu || !ctx) return;
  const layer = document.createElement('canvas'), bg = layer.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), seed = 527244;
  let w = 450, h = 300, raf = 0, last = 0, time = 0, sc;
  const visible = () => !document.hidden && !menu.classList.contains('hidden');
  const hash = (a,b) => art.hash(a,b,seed) >>> 0;
  const px = (c,color,x,y,ww=1,hh=1) => {
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),ww,hh);
  };
  function eclipse(x,y,r) {
    // The light source is behind the upper-left limb; the rest of the disk stays in silhouette.
    const length = Math.hypot(w*.105,h*.11), tiltX=w*.105/length, tiltY=h*.11/length;
    const glow = bg.createRadialGradient(x-r*.36,y-r*.31,r*.50,x-r*.36,y-r*.31,r*1.80);
    glow.addColorStop(0,'#e9844a38');glow.addColorStop(.52,'#a04b3538');
    glow.addColorStop(.77,'#78452a14');glow.addColorStop(1,'#29143300');
    bg.fillStyle=glow; bg.fillRect(Math.max(0,x-r*3), Math.max(0,y-r*3),r*6,r*6);
    const step = w > 580 ? 2 : 1;
    const tones = ['#251826','#38202a','#58312e','#955336','#d67d46','#ffc177','#ffe1a0'];
    for(let j=-Math.ceil(r+12);j<=r+12;j+=step){
      for(let i=-Math.ceil(r+12);i<=r+12;i+=step){
        const d=Math.hypot(i,j), face=-(i*tiltX+j*tiltY)/Math.max(d,1);
        if(d>r+9 || d<r&&face<-.24){if(d<=r)px(bg,'#0b1120',x+i,y+j,step,step);continue;}
        const depth=d-r, band=Math.sin((j*.44+i*.21)*.20)+Math.sin(i*.107);
        if(depth<=0){
          if(face>.35&&depth>-(3+face*face*7)){
            const a=Math.max(0,Math.min(6,(2+face*3+depth*.46+band*.33)|0));
            px(bg,tones[a],x+i,y+j,step,step);
          } else {
            const texture=face>.18 && depth>-r*.40 && (band>.42 || !(hash(i,j)%29));
            px(bg,texture?'#191523':face>.27?'#121423':'#0b1120',x+i,y+j,step,step);
          }
        }else if(face>.53&&depth<face*8&&hash(i,j)%11<(face*8-depth)){
          px(bg,tones[depth<2?5:depth<5?2:1],x+i,y+j,step,step);
        }
      }
    }
  }
  function cacheSky(){
    layer.width=w;layer.height=h;bg.imageSmoothingEnabled=false;
    const portrait=w/h<1.18, open=portrait ? .62 : .53;
    const sky=bg.createLinearGradient(0,0,w,h);
    sky.addColorStop(0,'#071522');sky.addColorStop(.45,'#0c1123');
    sky.addColorStop(1,'#1b1426');bg.fillStyle=sky;bg.fillRect(0,0,w,h);
    // Mottled gas ribbon is built from correlated bands, not randomly dotted rectangles.
    const n0=portrait ? .12 : .24, n1=portrait ? .70 : .57;
    const teal=['#143243','#154250','#195764','#1f6270','#246f78'];
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=3){
      const u=x/w,v=y/h;
      const edgeU=(u-n0)/(portrait?.32:.44);
      const braid=n1 + u*.23 + .064*Math.sin(u*19+.7) + .022*Math.cos(u*47);
      const edgeV=(v-braid)/(.09+.048*Math.cos(u*7));
      const cloud=Math.exp(-edgeU*edgeU*.75-edgeV*edgeV*.62);
      const hatch=.56+.24*Math.sin(x*.078+y*.13)+.20*Math.cos(x*.093-y*.15);
      const dust=(hash(x,y)%1000)/1000;
      if(dust<cloud*(.38+hatch*.35)){
        const color=teal[Math.min(teal.length-1,Math.floor(cloud*(hatch+.29)*4))];
        if(Math.abs(u-open)>.16||Math.abs(v-.48)>.18)px(bg,color,x,y,dust<cloud*.26?6:3,2);
      }
    }
    const stars=Math.round(w*h/1020)+48;
    for(let i=0;i<stars;i++){
      const n=hash(i,170),x=n%w,y=(n>>>12)%h;
      const clear=(x/w>.27&&x/w<.73&&y/h>.27&&y/h<.69);
      if(clear&&i%3)continue;
      px(bg,i%17===0?'#b3d4d7':i%4?'#425d78':'#6289a0',x,y,i%17===0?2:1,1);
      if(i%71===0){px(bg,'#7ba5af',x-2,y,5,1);px(bg,'#7ba5af',x,y-2,1,5);px(bg,'#d7f0e2',x,y);}
    }
    const r=Math.round(Math.min(w*(portrait?.35:.24),h*(portrait?.20:.37)));
    eclipse(Math.round(w*(portrait?.86:.865)),Math.round(h*(portrait?.29:.30)),r);
    const shade=bg.createRadialGradient(w*.49,h*.46,0,w*.49,h*.46,Math.max(w,h)*.43);
    shade.addColorStop(0,'#060d1b53');shade.addColorStop(.68,'#07102116');shade.addColorStop(1,'#07102100');
    bg.fillStyle=shade;bg.fillRect(0,0,w,h);
    sc={portrait, stars:Array.from({length:13},(_,i)=>{const a=hash(i,650);return {x:a%w,y:(a>>>15)%h,phase:(a%107)/17};}).filter(o=>Math.abs(o.x/w-.5)>.22||Math.abs(o.y/h-.5)>.23)};
  }
  function glow(x,y,r,color) {
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color+'59');light.addColorStop(1,color+'00');
    ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function ray(ax,ay,bx,by,v,color,thickness) {
    const x=ax+(bx-ax)*v,y=ay+(by-ay)*v;
    const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(Math.atan2(dy,dx));
    const trail=Math.min(17,d*.19);
    px(ctx,color,-trail,-thickness/2,trail+3,thickness);
    px(ctx,'#eafffe',-2,-.5,4,1);
    ctx.restore();
  }
  function sparks(x,y,v,color) {
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4+.37, r=(4+i%3*3)*v;
      px(ctx,color,x+Math.cos(angle)*r,y+Math.sin(angle)*r,i%4===0?2:1,1);
    }
  }
  function battle(t,portrait) {
    const sprites=window.NeonSpriteArt;
    if(!sprites)return;
    const size=Math.max(31,Math.min(portrait?47:72,w*(portrait?.21:.109),h*.20));
    const fly=(u,v,i)=>({x:w*u+Math.sin(t*.92+i)*size*.19,y:h*v+Math.cos(t*1.14+i*1.9)*size*.20});
    const crew=[
      {...fly(portrait?.19:.16,portrait?.32:.58,0),id:'explorer',art:'ion',color:'#67bafa',flip:false},
      {...fly(portrait?.77:.81,portrait?.91:.66,1),id:'bastion',art:'default',color:'#fabb79',flip:true}
    ];
    const foes=[
      {...fly(portrait?.39:.30,portrait?.23:.42,2),id:'warden',scale:.70},
      {...fly(portrait?.48:.70,portrait?.96:.84,3),id:'shooter',scale:.61},
      {...fly(portrait?.84:.83,portrait?.40:.33,4),id:'twister',scale:.76},
      {...fly(portrait?.17:.11,portrait?.69:.79,5),id:'runner',scale:.51},
      {...fly(portrait?.64:.92,portrait?.28:.49,6),id:'drone',scale:.50}
    ];
    crew.forEach((p,i)=>{
      const target=foes[i], s=(t*.86+.28+i*.38)%1;
      glow(p.x,p.y,size*.7,p.color);
      for(let j=0;j<2;j++){
        const v=(s+j*.41)%1;
        if(v<.93) ray(p.x+(p.flip?-1:1)*size*.20,p.y+size*.12,target.x,target.y,v,p.color,3);
        else sparks(target.x,target.y,(v-.92)*11,p.color);
      }
    });
    foes.forEach((e,i)=>{
      const pilot=crew[i%2],s=(t*.51+.1+i*.188)%1;
      if(s<.9)ray(e.x,e.y,pilot.x,pilot.y,s,i%2?'#ed6591':'#f28880',2);
      if(i<2)glow(e.x,e.y,size*.45,'#e55990');
      sprites.drawMob(ctx,e.id,e.x,e.y,size*e.scale,{flash:i<2&&(t*.86+.28+i*.38)%1>.94});
    });
    crew.forEach(p=>{
      const exhaust=p.flip?1:-1, boost=Math.round(4+Math.sin(t*7+p.x)*2);
      for(let j=0;j<4;j++)px(ctx,j<2?p.color:'#505e87',p.x+exhaust*(size*.20+j*3+boost),p.y+size*.23+j*1.5,2,2);
      sprites.drawPilot(ctx,p.x,p.y,p.art,t,{pilotClass:p.id,flip:p.flip,moving:false,size});
    });
  }
  function paint(t) {
    if(!sc)return;
    const {portrait,stars}=sc;
    ctx.drawImage(layer,0,0);
    for(const star of stars){
      const phase=t*.53+star.phase;
      if(Math.sin(phase)>.76)px(ctx,'#89b7b9',star.x,star.y,2);
    }
    battle(t,portrait);
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const scale=Math.min(.57,840/rect.width,540/rect.height);
    const width=Math.max(176,Math.round(rect.width*scale)),height=Math.max(105,Math.round(rect.height*scale));
    if(sc&&width===w&&height===h)return;
    canvas.width=w=width;canvas.height=h=height;ctx.imageSmoothingEnabled=false;
    cacheSky();paint(reduced.matches?0:time);
  }
  function tick(now){
    raf=0;if(!visible()||reduced.matches){last=0;return;}
    if(!last||now-last>=46){
      if(last)time+=Math.min(82,now-last)/1000;
      last=now;paint(time);
    }
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    if(!visible()||reduced.matches){
      if(raf)cancelAnimationFrame(raf);raf=0;last=0;
      if(visible())paint(0);
    }else if(!raf)raf=requestAnimationFrame(tick);
  }
  // The game still calls the shared cover hook on boot.
  art.cover=target=>{if(target===canvas){resize();sync();}};
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  resize();sync();
})();
