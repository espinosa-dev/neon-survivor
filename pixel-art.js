/* NEON SURVIVOR — renderer de pixel art y ciudad procedural. */
(()=>{'use strict';
const CELL=192,CACHE_MAX=120,cache=new Map();
const districts=[
 {name:'PASEO DE NEÓN',light:'#44e2e8',road:'#101923',edge:'#223746',ground:'#182a36',roof:'#25364b',deep:'#101a28',wall:'#132536',lit:'#66ebde',mark:'#305967'},
 {name:'BARRIO SATÉLITE',light:'#fd6da8',road:'#211729',edge:'#402544',ground:'#30243b',roof:'#48354d',deep:'#22172e',wall:'#33203b',lit:'#ff8cad',mark:'#764162'},
 {name:'FUNDICIÓN 09',light:'#ffd176',road:'#221c22',edge:'#402e34',ground:'#302728',roof:'#45353b',deep:'#251d25',wall:'#372927',lit:'#ffd27c',mark:'#6f4f40'},
 {name:'JARDÍN DE DATOS',light:'#89e582',road:'#122022',edge:'#29433b',ground:'#20352e',roof:'#32483e',deep:'#13251f',wall:'#26392d',lit:'#9ce494',mark:'#426452'},
];
function hash(x,y,s=0){let a=(Math.imul(x,0x45d9f3b)^Math.imul(y,0x119de1f3)^s)|0;a=Math.imul(a^(a>>>16),0x7feb352d);a=Math.imul(a^(a>>>15),0x846ca68b);return(a^(a>>>16))>>>0}
function zone(x,y,seed){const a=Math.floor((x+3)/6),b=Math.floor((y+3)/6);return districts[(a===0&&b===0?0:hash(a,b,seed))%districts.length]}
function district(x,y,seed){return zone(Math.floor(x/CELL),Math.floor(y/CELL),seed)}
function panel(c,x,y,w,h,body,shade,trim){c.fillStyle=shade;c.fillRect(x+4,y+4,w,h);c.fillStyle=body;c.fillRect(x,y,w,h);c.fillStyle=trim;c.fillRect(x,y,w,2);c.fillRect(x,y,2,h)}
function tile(c,gx,gy,seed){
 const p=zone(gx,gy,seed),h=hash(gx,gy,seed^0x73),rect=(color,x,y,w,l)=>{c.fillStyle=color;c.fillRect(x,y,w,l)};
 rect(p.road,0,0,CELL,CELL);
 rect(p.edge,0,9,CELL,2);rect(p.edge,9,0,2,CELL);rect(p.edge,18,18,162,162);rect(p.ground,22,22,154,154);
 for(let i=0;i<8;i++){const y=28+i*19;rect(p.edge,22,y,154,1);}
 for(let i=0;i<12;i++){const t=hash(gx*17+i,gy,seed),x=24+(t%36)*4,y=24+((t>>>7)%36)*4;rect(i%4?p.edge:p.mark,x,y,2+(t%3)*2,2)}
 for(let i=25;i<180;i+=29){rect(p.mark,i,4,11,1);rect(p.mark,4,i,1,11)}
 if((gx+gy)%3===0){for(let i=0;i<5;i++){rect(p.mark,15+i*3,181,1,9);rect(p.mark,181,15+i*3,9,1)}}
 const order=h%6;
 if(order<3){
  const x=38+(h%5)*4,y=40+(h%7)*4,w=80+(h%4)*8,l=68+(h%3)*9;
  rect(p.deep,x+7,y+9,w+8,l+14);
  panel(c,x,y,w,l,p.roof,p.deep,p.mark);
  rect(p.wall,x,y+l-14,w,14);rect(p.deep,x+4,y+5,w-8,5);
  for(let i=0;i<3;i++){rect(p.deep,x+10+i*20,y+18,14,9);rect(p.edge,x+12+i*20,y+19,10,5);rect(p.mark,x+13+i*20,y+20,7,1)}
  for(let i=8;i<w-9;i+=10){rect(p.deep,x+i,y+l-11,6,6);if(hash(gx+i,gy,seed)%4!==0){rect(p.lit,x+i+1,y+l-10,4,2);rect(p.mark,x+i+1,y+l-8,4,2)}}
  rect(p.deep,x+w-26,y+34,16,16);rect(p.edge,x+w-24,y+36,10,11);
  for(let i=0;i<3;i++)rect(p.mark,x+w-22,y+38+i*3,6,1);
  if(order===1){rect(p.deep,x-9,y+l+3,45,13);rect(p.light,x-7,y+l+5,41,2);for(let i=0;i<6;i++)rect(p.lit,x-3+i*6,y+l+9,3,3)}
 } else if(order===3){
  rect(p.deep,43,44,106,100);rect(p.mark,46,47,100,94);rect(p.deep,49,50,94,88);
  for(let y=53;y<137;y+=10)rect(p.ground,52,y,88,5);
  for(let y=60;y<130;y+=20)for(let x=58;x<139;x+=20){
   const f=hash(x+gx,y+gy,seed);if(f%4){rect(p.edge,x,y,13,12);rect(p.mark,x+1,y+1,9,5);rect(p.lit,x+4,y+2,2,2);}
  }
 } else if(order===4){
  rect(p.deep,34,36,123,116);rect(p.roof,38,40,115,108);
  rect(p.mark,40,42,110,2);rect(p.mark,40,144,110,2);
  rect(p.deep,60,66,73,53);rect(p.ground,63,69,67,46);
  for(let i=0;i<8;i++)rect(p.mark,66,71+i*5,59-(i%3)*8,1);
  rect(p.light,88,84,17,3);rect(p.light,95,77,3,18);
 } else {
  for(let i=0;i<4;i++){const x=43+i*29,y=50+(hash(gx+i,gy,seed)%5)*13;
   panel(c,x,y,20,20,p.wall,p.deep,p.mark);rect(p.roof,x+4,y+4,12,10);rect(p.lit,x+10,y+6,3,3);
  }
  for(let i=0;i<7;i++)rect(p.mark,54+i*12,134,6,2);
 }
 if(gx===0&&gy===0){rect(p.deep,75,73,42,39);rect(p.lit,75,73,42,2);rect(p.lit,75,110,42,2);rect(p.mark,93,82,6,21);rect(p.mark,86,89,20,6)}
 for(const [x,y] of [[15,15],[174,16],[16,174],[174,174]]){
  rect(p.deep,x-3,y-3,8,8);rect(p.mark,x-2,y-2,6,6);rect(p.lit,x-1,y-1,4,4);
 }
}
function drawWorld(c,cam,w,h,seed){
 const x0=Math.floor(cam.x/CELL),y0=Math.floor(cam.y/CELL);
 c.fillStyle='#0a101a';c.fillRect(0,0,w,h);
 for(let y=y0;y<=Math.floor((cam.y+h)/CELL);y++)for(let x=x0;x<=Math.floor((cam.x+w)/CELL);x++){
  const k=seed+':'+x+':'+y;let t=cache.get(k);
  if(t){cache.delete(k);cache.set(k,t)}else{
   t=document.createElement('canvas');t.width=t.height=CELL;
   tile(t.getContext('2d'),x,y,seed);cache.set(k,t);
   if(cache.size>CACHE_MAX)cache.delete(cache.keys().next().value);
  }
  c.drawImage(t,x*CELL-Math.round(cam.x),y*CELL-Math.round(cam.y));
 }
}
const art={
 player:['.....XXXX.....','....X1111X....','...X112211X...','...X13.331X...','....X1111X....','..XXXX11XXXX..','.X1114444111X.','.X11X4444X11X.','..XX144441XX..','...X144441X...','...X111111X...','...X11XX11X...','...X2X..X2X...','..XXX....XXX..'],
 drone:['....XXXX....','...X1111X...','.XX122221XX.','X1113333111X','X1123333211X','.XX111111XX.','..XX1XX1XX..','...X....X...'],
 runner:['......XX....','....XX12X...','...X12221XX.','..X11133331X','.X11111111X.','X11XX11XXX..','.XX..XX.....'],
 shooter:['.....XX.....','....X22X....','..XXX11XXX..','.X11222211X.','X1123333211X','X1113333111X','.X11222211X.','..XXX11XXX..','....X11X....','.....XX.....'],
 tank:['..XXXX..XXXX..','.X1111XX1111X.','X112222222211X','X122111111221X','X121133331121X','X121133331121X','X122111111221X','X112222222211X','.X1111XX1111X.','..XXXX..XXXX..'],
 splitter:['...XX....XX...','..X22XXXX22X..','.X1221111221X.','X111233321111X','X111233321111X','.X1221111221X.','..X22XXXX22X..','...XX....XX...'],
 boss:['XXX....XXXX....XXX','X11X..X1111X..X11X','X122XX122221XX221X','.X22122111122122X.','..X211223322112X..','XXX112233332211XXX','X1122223333222211X','X1221123333211221X','X1122211111122211X','XXX112222222211XXX','..X211111111112X..','.X22122XXXX22122X.','X122XX1X..X1XX221X','X11X..XX..XX..X11X','XXX............XXX'],
 };
function sprite(c,type,x,y,s,colors,{flip=false,bob=0,flash=false}={}){
 const rows=art[type]||art.drone,w=Math.max(...rows.map(r=>r.length))*s;
 c.save();c.translate(Math.round(x),Math.round(y+bob));if(flip)c.scale(-1,1);
 const left=-Math.floor(w/2),top=-Math.floor(rows.length*s/2);
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
  const k=rows[j][i];if(k=='.')continue;
  c.fillStyle=k==='X'?'#080b17':flash?'#fff':colors[+k-1]||colors[0];c.fillRect(left+i*s,top+j*s,s,s);
 }
 c.restore();
}
function cover(canvas){
 const c=canvas.getContext('2d'),w=250,h=180;
 canvas.width=w;canvas.height=h;
 const r=(v,x,y,a,b)=>{c.fillStyle=v;c.fillRect(x,y,a,b)};
 for(let y=0;y<h;y++){const t=y/h;r('rgb('+Math.round(11+t*36)+','+Math.round(16+t*9)+','+Math.round(36+t*38)+')',0,y,w,1)}
 for(let i=0;i<95;i++){const v=hash(i,22,90);r(i%7?'#5c5786':'#85d5d9',v%w,(v>>>11)%110,1+(i%11===0),1)}
 for(let y=-39;y<=39;y++){const x=Math.floor(Math.sqrt(1521-y*y));if(y<0||y%7<3)r(y<-15?'#ffbf90':y<10?'#f68d9c':'#eb5996',155-x,65+y,x*2,1)}
 for(let layer=0;layer<2;layer++){
  let x=-5;
  for(let i=0;x<w;i++){const rnd=hash(i,layer,55),bw=12+rnd%15,base=layer?157:137,top=base-(22+(rnd>>>6)%52);
   r(layer?'#10152a':'#262340',x,top,bw,base-top);r(layer?'#293050':'#494162',x,top,bw,2);
   if(i%3===0){r('#4d416c',x+3,top-5,1,5);r('#ffd09b',x+3,top-6,1,1)}
   for(let j=4;j<bw-2;j+=4)for(let k=top+6;k<base-4;k+=6)if(hash(j+x,k,77)%4===0)r(layer&&i%3===0?'#64bace':'#875683',x+j,k,2,2);
   if(layer&&i%4===0){r('#b94b84',x+bw-4,top+9,2,18);r('#ff96bc',x+bw-4,top+9,1,8)}
   x+=bw+3;
  }
 }
 r('#111b2d',0,153,w,27);r('#42506b',0,154,w,2);r('#bc4c8b',0,160,w,1);
 for(let y=164;y<h;y+=5){r('#233551',0,y,w,1);r('#3c446e',y%7*7,y,48,1);r('#366175',165,y+1,48,1)}
 r('#090f20',38,161,51,5);
 sprite(c,'player',66,144,3,['#c4daec','#526990','#8ffaff','#316882']);
 r('#75c8d3',72,140,14,2);r('#e3f6f9',84,140,5,1);
}
window.NeonArt={drawWorld,district,sprite,cover,hash};
})();
