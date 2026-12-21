/* Hangar attract scene: cached pixel background beneath independent ambient motion. */
(() => {
  'use strict';
  const art = window.NeonArt, canvas = document.getElementById('coverCanvas');
  const menu = document.getElementById('menu'), ctx = canvas?.getContext('2d');
  if (!art || !menu || !ctx) return;
  const layer = document.createElement('canvas'), bg = layer.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), seed = 527244;
  const rgb = (r,g,b) => 'rgb('+r+','+g+','+b+')';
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
  function scout(x,y,k,t,flip=false){
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(flip?-k:k,k);
    const details=[
      ['#040b19',-15,-2,31,6],['#071222',-10,-9,19,21],['#101d2e',-5,-8,11,18],
      ['#254158',-14,-1,28,5],['#455f70',-8,-4,19,8],['#719095',-10,-1,18,3],
      ['#112134',-5,-6,9,10],['#bde6d1',1,-2,8,2],['#61c4b8',-2,-3,6,3],
      ['#d09a68',-7,-7,4,1],['#d09a68',-7,7,4,1],['#7197aa',-12,-1,4,3],
      ['#4e9eaf',-17,1,7,2],['#8be2c8',-20,1,7,1]
    ];
    for(const [color,x0,y0,sw,sh] of details)px(ctx,color,x0,y0,sw,sh);
    const tail=Math.round(7+Math.sin(t*5)*3);px(ctx,'#36697a',-20-tail,1,tail,1);
    ctx.restore();
  }
  function paint(t) {
    if(!sc)return;
    const {portrait,stars}=sc;
    ctx.drawImage(layer,0,0);
    for(const star of stars){
      const phase=t*.53+star.phase;
      if(Math.sin(phase)>.76)px(ctx,'#89b7b9',star.x,star.y,2);
    }
    // A survey pair quietly drifts on the outer edges, kept outside the wordmark and controls.
    scout(w*(portrait?.12:.16)+Math.sin(t*.29)*w*.028,h*(portrait?.79:.69)+Math.sin(t*.61)*h*.014,1, t);
    scout(w*.89-Math.sin(t*.26+.6)*w*.018,h*(portrait?.75:.77)+Math.sin(t*.42+1)*h*.014,portrait?.68:.72,t+1,true);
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
