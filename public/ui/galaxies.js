/* Hangar atlas. Map cards use the game's own canvas renderer, never generated images. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const el = (kind,cls,text) => {const node=document.createElement(kind);node.className=cls||'';if(text)node.textContent=text;return node;};
  const maps = [
    {name:'Órbita Cero',note:'Sector de despegue. Hay un satélite de asistencia cerca del inicio.',x:393,y:116,ink:'#70efe0',code:'01'},
    {name:'Nebulosa Violeta',note:'Al oeste. La niebla violeta contrasta con la luz de los pozos gravitatorios.',x:-600,y:987,ink:'#d9a1ff',code:'02'},
    {name:'Anillos de Ío',note:'Rocas y planetas entre las corrientes de color ámbar.',x:440,y:-6010,ink:'#ffbf7b',code:'03'},
    {name:'Cinturón Esmeralda',note:'Las nubes verdes y las paredes de asteroides condicionan tu ruta.',x:-1490,y:-1540,ink:'#8ff3b0',code:'04'}
  ];
  const andromedaMaps = [
    {name:'Mar de Cristal',note:'Punto de salto entre depósitos de cuarzo.',x:390,y:220,ink:'#8deafa',code:'01'},
    {name:'Cinturón Magnético',note:'Un cinturón azotado por campos magnéticos.',x:-1050,y:890,ink:'#e9a1ff',code:'02'},
    {name:'Falla Ionizada',note:'La luz de la falla delata corrientes ionizadas.',x:850,y:-990,ink:'#faa478',code:'03'},
    {name:'Corona Prismática',note:'La luz se rompe en el borde de la corona.',x:-1400,y:-1540,ink:'#c8b3ff',code:'04'}
  ];
  const entries = [
    {id:'milky-way',name:'Vía Láctea',color:'#77f4de',maps,launch:'Órbita Cero'},
    {id:'andromeda',name:'Andrómeda',color:'#c7a8ff',maps:andromedaMaps,launch:'Mar de Cristal'}
  ];
  const slide=by('galaxySelector'), sky=by('galaxyGlyph'), canvasCache=new Map();
  const loopback = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const isAndromedaPreview=()=>loopback && new URLSearchParams(location.search).get('andromeda-test')==='1';
  const worldReady=()=>!!window.NeonAndromedaWorld && typeof window.NeonWorld?.forGalaxy==='function';
  const runtimeReady=()=>worldReady() && !!window.NeonAndromedaCombat;
  const unlocked=()=>window.NeonCampaign?.isUnlocked?.('andromeda')===true;
  const selectedGalaxy=()=>entries[selected].id;
  let selected=0,xTouch=null,campaignReady=true,activePanel=null;
  const canLaunchSolo=()=>selected===0 || (runtimeReady() && (isAndromedaPreview() || (campaignReady && unlocked())));
  function status(index) {
    if(index===0)return {badge:'SECTOR ACTIVO',choice:'DISPONIBLE',detail:'4 regiones · Jefe final: La Eternidad'};
    if(isAndromedaPreview() && runtimeReady())return {badge:'PRUEBA LOCAL',choice:'MODO PRUEBA',detail:'En solitario · Sin recompensas ni ranking'};
    if(campaignReady && runtimeReady() && unlocked())return {badge:'SECTOR ACTIVO',choice:'DISPONIBLE',detail:'En solitario · Jefe final: El Prisma Viviente'};
    return {badge:'NO DISPONIBLE',choice:'BLOQUEADA',detail:'Requisito de campaña: derrotar a La Eternidad'};
  }
  function glyph(canvas,index) {
    if(!canvas)return;
    const c=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
    c.clearRect(0,0,w,h); const palette=index?['#6f429e','#986fe8','#d8baff','#faeaff']:['#23497d','#346db2','#79d9ff','#ebffff'];
    const ox=w/2,oy=h/2;
    for(let arm=0;arm<3;arm++)for(let i=0;i<48;i++){
      const d=(i/48)*w*.36, a=i*.102+arm*Math.PI*2/3, u=Math.cos(a)*d,v=Math.sin(a)*d*.42;
      c.fillStyle=palette[i%7===0?2:i%3===0?1:0];
      c.fillRect(Math.round(ox+u*.88-v*.48),Math.round(oy+u*.48+v*.88),i%4?2:3,i%5?2:3);
    }
    c.fillStyle=palette[2]; c.fillRect(ox-6,oy-3,12,6); c.fillStyle=palette[3];c.fillRect(ox-3,oy-2,6,4);
  }
  function update() {
    const current=entries[selected];
    slide.style.setProperty('--galaxy-ink',current.color);
    by('galaxyName').textContent=current.name;
    by('galaxyCount').textContent='0'+(selected+1)+' / 02';
    const state=status(selected);
    by('galaxyStatus').textContent=state.badge;
    by('galaxyDetail').textContent=state.detail;
    by('galaxyPrevious').disabled=selected===0; by('galaxyNext').disabled=selected===entries.length-1;
    by('startBtn').disabled=!canLaunchSolo();
    for(const id of ['localBtn','networkBtn'])by(id).disabled=selected!==0;
    by('galaxyMapsBtn').setAttribute('aria-label','Abrir Mapas de '+current.name);
    glyph(sky,selected);
    if(activePanel?.root.isConnected)activePanel.sync();
  }
  function shift(delta){const next=Math.max(0,Math.min(entries.length-1,selected+delta));if(next!==selected){selected=next;update();if(document.activeElement?.disabled)slide.focus({preventScroll:true});}}
  by('galaxyPrevious').addEventListener('click',()=>shift(-1));by('galaxyNext').addEventListener('click',()=>shift(1));
  slide.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1);}});
  slide.addEventListener('touchstart',e=>{xTouch=e.touches[0]?.clientX??null;},{passive:true});
  slide.addEventListener('touchend',e=>{const x=e.changedTouches[0]?.clientX;if(xTouch!==null&&Number.isFinite(x)&&Math.abs(x-xTouch)>45)shift(x<xTouch?1:-1);xTouch=null;},{passive:true});
  function thumbnail(m,galaxy) {
    const c=el('canvas','sector-thumb');c.width=320;c.height=144;c.setAttribute('aria-hidden','true');
    const key=galaxy+':'+m.code, old=canvasCache.get(key);
    if(old){c.getContext('2d').drawImage(old,0,0);return c;}
    const Base=window.NeonWorld, World=galaxy==='andromeda'?Base.forGalaxy(galaxy):Base;
    const seed=123, cam={x:m.x-160,y:m.y-72}, g=c.getContext('2d');
    g.fillStyle=m.ink;g.fillRect(0,0,320,144);g.imageSmoothingEnabled=false;
    World.drawWorld(g,cam,320,144,seed,8.5);
    g.save();g.translate(-cam.x,-cam.y);World.createRun().draw(g,cam,320,144,seed,8.5,false);g.restore();
    canvasCache.set(key,c);return c;
  }
  function panel() {
    const root=el('section','galaxy-atlas');
    const top=el('header','galaxy-atlas-top'), label=el('div','galaxy-atlas-title');
    label.append(el('small','','ARCHIVO DE VUELO'),el('h2','','Mapas'),el('p','','ELIGE UNA GALAXIA'));
    const orbit=el('canvas','galaxy-atlas-glyph');orbit.width=160;orbit.height=90;orbit.setAttribute('aria-hidden','true');
    top.append(label,orbit);root.append(top);
    const picker=el('div','galaxy-picker');
    picker.setAttribute('role','group');picker.setAttribute('aria-label','Galaxias');
    const content=el('section','galaxy-map-content');
    const buttons=entries.map((item,index)=>{
      const b=el('button','galaxy-map-choice');b.type='button';b.style.setProperty('--choice-ink',item.color);
      b.append(el('small','','0'+(index+1)+' / GALAXIA'),el('strong','',item.name),el('span','',status(index).choice));
      b.addEventListener('click',()=>{selected=index;update();});return b;
    });
    function sync(){
      const item=entries[selected];
      root.style.setProperty('--galaxy-ink',item.color);glyph(orbit,selected);
      buttons.forEach((b,index)=>{
        b.setAttribute('aria-pressed',String(index===selected));
        b.lastElementChild.textContent=status(index).choice;
      });
      const mapped=selected===0 || worldReady();
      const header=el('div','galaxy-biomes-heading');
      header.append(el('h3','',item.name+' · 4 biomas'),el('small','',mapped?'UN SOLO MAPA':'EN DESARROLLO'));
      const grid=el('div','galaxy-region-grid');
      for(const m of item.maps){
        const card=el('article','galaxy-region');card.style.setProperty('--biome-ink',m.ink);
        const caption=el('div','galaxy-region-copy');
        caption.append(el('small','',m.code+(mapped?' / BIOMA':' / EN DESARROLLO')),el('b','',m.name),el('p','',m.note));
        if(mapped)card.append(thumbnail(m,item.id));
        else card.classList.add('is-unmapped');
        card.append(caption);grid.append(card);
      }
      const blocks=[header];
      if(selected && (!canLaunchSolo() || isAndromedaPreview())){
        const preview=canLaunchSolo() && isAndromedaPreview(), lock=el('div',preview?'galaxy-lock is-preview':'galaxy-lock');
        lock.append(el('span','galaxy-lock-badge',preview?'PRUEBA LOCAL':'BLOQUEADA'));
        lock.append(el('p','',preview?'Vuelo de prueba en solitario: no concede recompensas ni puntuaciones.':'Derrota a La Eternidad en la Vía Láctea para abrir la ruta de campaña.'));
        if(!campaignReady && !preview)lock.append(el('small','','Galaxia todavía no disponible en la campaña.'));
        blocks.push(lock);
      }
      blocks.push(grid,el('p','galaxy-atlas-note','Los biomas son regiones de la galaxia, no destinos seleccionables. La partida despega desde '+item.launch+'.'));
      content.replaceChildren(...blocks);
    }
    picker.append(...buttons);root.append(picker,content);activePanel={root,sync};sync();return root;
  }
  window.NeonGalaxyAtlas={panel,selectedGalaxy,canLaunchSolo,isAndromedaPreview,setAndromedaReady(ready){campaignReady=ready===true;update();}};
  window.NeonCampaign?.subscribe?.(update);
  document.addEventListener('DOMContentLoaded',update,{once:true});
  update();
})();
