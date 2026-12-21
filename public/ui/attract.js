/* A self-contained, silent attract loop using the actual world and combat renderers. */
(() => {
  'use strict';
  const world = window.NeonWorld, foes = window.NeonEnemies, combat = window.NeonCombatArt;
  const sprites = window.NeonSpriteArt, art = window.NeonArt;
  const canvas = document.getElementById('coverCanvas'), ctx = canvas?.getContext('2d');
  const menu = document.getElementById('menu'), home = document.getElementById('playHome');
  if (!ctx || !menu || !world || !foes || !combat || !sprites || !art) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), seed = 527244, tau = Math.PI * 2;
  const playfield = world.createRun(), cycle = ['drone','runner','shooter','tank','splitter','drone','charger','twister','runner','bomber'];
  let w, h, vw, vh, portrait, time, actors, enemies, bolts, gems, sparks, wave, raf = 0, last = 0;
  let rng = seed;
  const random = () => ((rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296);
  const visible = () => !document.hidden && !menu.classList.contains('hidden') && !home?.hidden;
  const round = Math.round;
  function rect(color,x,y,ww,hh) {
    ctx.fillStyle = color; ctx.fillRect(round(x), round(y),Math.max(1,round(ww)),Math.max(1,round(hh)));
  }
  function position(p) {
    // Stay in the visible margins of the menu, using the same game-unit scale in each lane.
    const amp = Math.min(vw * (portrait ? .09 : .067), 90), vertical = Math.min(vh * .075, 65);
    const a = time * (p.i ? 1.05 : 1.36) + p.i * 2;
    const mx = p.cx + Math.cos(a) * amp, my = p.cy + Math.sin(a * .82) * vertical;
    return { x:mx, y:my };
  }
  function enemy(preload) {
    const i = wave++, t = cycle[i % cycle.length], data = foes.catalog[t];
    const p = actors[i % 2], d = preload ? 57 + random()*170 : 190 + random()*135;
    const towardsEdge = p.i ? (portrait ? 2.8 : 1.0) : (portrait ? -.90 : -2.65);
    const a = towardsEdge + (random() - .5) * 2.65;
    return { t, i, x:p.x + Math.cos(a)*d, y:p.y + Math.sin(a)*d, vx:0,vy:0, ph:random()*tau,
      r:data.r, c:data.c, hp:Math.max(2,data.hp*.58), max:Math.max(2,data.hp*.58),
      speed:data.sp, shoot:.35+random()*1.8, wind:0 };
  }
  function emit(x,y,a,speed,color,extra={}) {
    if (bolts.length >= 110) return;
    bolts.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color,life:1.55,...extra});
  }
  function step(dt) {
    time += dt;
    for (const p of actors) {
      const n = position(p); p.vx = (n.x-p.x)/dt; p.vy = (n.y-p.y)/dt; p.x=n.x; p.y=n.y; p.shot-=dt;
      let target, best=800;
      for (const e of enemies) {
        const d=Math.hypot(e.x-p.x,e.y-p.y);
        if(d<best){best=d;target=e;}
      }
      if (!target) continue;
      p.aim=Math.atan2(target.y-p.y,target.x-p.x);
      if (p.shot<=0) {
        p.shot=p.i ? .48 : .22;
        for(const offset of p.i ? [-.125,.125] : [0]) {
          const a=p.aim+offset;
          emit(p.x+Math.cos(a)*20,p.y+Math.sin(a)*20,a,p.i?485:640,p.i?'#ffb273':'#5af4f5',
            { friendly:true,r:p.i?6:5,damage:p.i?5:3 });
        }
      }
    }
    for (const e of enemies) {
      const p=actors[e.i%2], dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
      const a=Math.atan2(dy,dx), ranged=['shooter','twister','bomber'].includes(e.t);
      let v=e.speed*(ranged && d<115?-.4:d<36?-.72:.88), orbit=d<73?44:0;
      e.vx=Math.cos(a)*v-Math.sin(a)*orbit; e.vy=Math.sin(a)*v+Math.cos(a)*orbit;
      e.x+=e.vx*dt; e.y+=e.vy*dt;
      world.resolve(e,seed);
      e.ph+=dt; e.hit=Math.max(0,(e.hit||0)-dt);
      if(ranged || e.t==='charger') {
        e.shoot-=dt; e.wind=e.shoot>0&&e.shoot<.45 ? e.shoot : 0; e.guideAngle=a;
        if(e.shoot<=0) {
          e.shoot=1.3+random()*1.7;
          for(const off of e.t==='twister'?[-.28,0,.28]:[0]) emit(e.x,e.y,a+off,215,e.c,{r:4,art:e.t});
        }
      }
    }
    foes.separateCrowd(enemies,e=>world.resolve(e,seed));
    for (const b of bolts) {
      b.x+=b.vx*dt; b.y+=b.vy*dt; b.life-=dt;
      if(b.life>0 && world.solid(b.x,b.y,b.r,seed)) b.life=0;
      if(b.life<=0 || !b.friendly) continue;
      for (const e of enemies) {
        if(e.hp<=0 || (b.x-e.x)**2+(b.y-e.y)**2 > (e.r+b.r)**2)continue;
        b.life=0; e.hp-=b.damage; e.hit=.11;
        for(let i=0;i<5;i++){
          const a=random()*tau;
          sparks.push({x:b.x,y:b.y,vx:Math.cos(a)*70,vy:Math.sin(a)*70,life:.17+random()*.2,c:e.c});
        }
        if(e.hp<=0)gems.push({x:e.x,y:e.y,life:3.8});
        break;
      }
    }
    bolts=bolts.filter(b=>b.life>0); enemies=enemies.filter(e=>e.hp>0);
    gems=gems.filter(g=>(g.life-=dt)>0).slice(-27);
    sparks=sparks.filter(p=>(p.life-=dt)>0).slice(-75);
    for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;}
    while(enemies.length<(portrait?15:24))enemies.push(enemy(false));
  }
  function drawPilot(p) {
    const angle=Math.atan2(p.vy,p.vx), lean=Math.max(-.25,Math.min(.25,p.vx/270));
    const bob=Math.round(Math.sin(time*3.8+p.i)*1.5);
    for(let i=0;i<4;i++){
      const d=15+i*4+(round(time*28)%3);
      rect(i<2?p.color:'#244c65',p.x-Math.cos(angle)*d-1,p.y+bob-Math.sin(angle)*d+6,3,2);
    }
    const dx=Math.cos(p.aim),dy=Math.sin(p.aim);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(lean);
    sprites.drawPilot(ctx,0,0,'default',time,{pilotClass:p.id,flip:dx<0,bob});
    for(let n=10;n<=17;n+=2){
      rect('#141727',dx*n-2,dy*n+bob+2,4,4);
      if(n>12)rect(p.color,dx*n-1,dy*n+bob+2,3,2);
    }
    ctx.restore();
    rect('#090c18',p.x-18,p.y-27,36,6);rect(p.color,p.x-17,p.y-26,p.i?21:30,3);
  }
  function paint() {
    const pan = {x:round(Math.sin(time*.49)*18-vw*.40),y:round(Math.cos(time*.44)*13-vh*.40)};
    ctx.setTransform(w/vw,0,0,h/vh,0,0);ctx.imageSmoothingEnabled=false;
    world.drawWorld(ctx,pan,vw,vh,seed,time);
    ctx.save();ctx.translate(-pan.x,-pan.y);
    playfield.draw(ctx,pan,vw,vh,seed,time);
    for(const g of gems) {
      const y=g.y+Math.sin(time*5+g.x)*2;
      rect('#356f6e',g.x-3,y-3,6,6);rect('#78ffca',g.x-2,y-2,3,3);
    }
    for(const b of bolts){
      if(b.friendly){
        const d=b.r;rect(b.color,b.x-b.vx*.012-d/2,b.y-b.vy*.012-d/2,d,d);
        rect('#e6ffff',b.x-d/2,b.y-d/2,d,d);
      }else combat.drawProjectile(ctx,b,time);
    }
    for(const e of enemies){
      const p=actors[e.i%2];
      foes.draw(ctx,e,time,{flip:p.x<e.x,flash:e.hit>0,bob:round(Math.sin(time*3.2+e.ph*.17+e.r)*2)});
      if(e.hp<e.max){
        rect('#090d19',e.x-e.r,e.y-e.r-9,e.r*2,4);
        rect(e.c,e.x-e.r,e.y-e.r-9,e.r*2*e.hp/e.max,2);
      }
    }
    for(const particle of sparks)rect(particle.c,particle.x,particle.y,2,2);
    actors.forEach(drawPilot);
    ctx.restore();
  }
  function reset() {
    rng=seed; time=0; wave=0; enemies=[]; bolts=[]; gems=[]; sparks=[];
    actors=[
      {i:0,id:'explorer', color:'#5af4f5',cx:vw*(portrait?-.20:-.21),cy:vh*(portrait?-.135:.16),aim:0,shot:0},
      {i:1,id:'bastion',color:'#ff8ab7',cx:vw*(portrait?.32:.38),cy:vh*(portrait?.43:.23),aim:0,shot:.15}
    ];
    for(const p of actors)Object.assign(p,position(p));
    while(enemies.length<(portrait?15:24))enemies.push(enemy(true));
    for(let i=0;i<30;i++)step(1/35);
    paint();
  }
  function resize() {
    const bounds=canvas.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    vw=round(bounds.width);vh=round(bounds.height);portrait=vw/vh<1.12;
    const fit=Math.min(1,1440/vw,900/vh);
    canvas.width=w=round(vw*fit);canvas.height=h=round(vh*fit);
    reset();
  }
  function tick(now) {
    raf=0;if(!visible()||reduced.matches){last=0;return;}
    if(w && (!last || now-last>=29)){
      step(last?Math.min(.055,(now-last)/1000):1/35);last=now;paint();
    }
    raf=requestAnimationFrame(tick);
  }
  function sync() {
    if(!visible()||reduced.matches){
      if(raf)cancelAnimationFrame(raf);raf=0;last=0;
      if(visible()&&w)reset();
    }else if(!raf)raf=requestAnimationFrame(tick);
  }
  art.cover=target=>{if(target===canvas){resize();sync();}};
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['class']});
  if(home)new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['hidden']});
  reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  resize();sync();
})();
