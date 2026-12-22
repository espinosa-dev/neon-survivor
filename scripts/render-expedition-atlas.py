#!/usr/bin/env python3
"""Lossless atlas of the original NeoN Survivor expedition sprite matrices.

No generated illustration or simulated screenshot: each displayed sprite comes
from the same palette and bitmap rows that the game renderer consumes. Captions
and catalogue are derived from definitions, not independently maintained.
"""
from pathlib import Path
import argparse, json, math, re, sys, os
from collections import Counter
from PIL import Image, ImageDraw, ImageFont, ImageColor, ImageChops

ROOT=Path(__file__).resolve().parents[1]
IDS=['kairon','asterion','thalass','velar','nox']
ACCENT='#80f4df'
FG='#edf5ff'
MUTED='#a6b6cc'
BG='#0b1321'
PANEL='#142039'
MONO='/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONT_CACHE={}
PAT={'aim':'Disparo dirigido','fan':'Abanico','radial':'Salva radial','ringGap':'Anillo con hueco','dash':'Embestida',
'mine':'Minas señaladas','beam':'Rayo','sweep':'Barrido','trail':'Estela','split':'División','pull':'Atracción',
'orbit':'Órbita','summon':'Invocación','delayed':'Salva retardada','burst':'Ráfaga','zigzag':'Zigzag','slow':'Ralentización',
'poison':'Veneno','shield':'Escudo','reverse':'Reversa','boomerang':'Retorno','cross':'Cruce','bounce':'Rebote',
'aimed':'Disparo dirigido','chain':'Cadena','pierce':'Perforación','area':'Impacto en área','curve':'Disparo curvo',
'wave':'Onda','arc':'Arco','splash':'Impacto en área','line':'Línea','impulse':'Impulso','scatter':'Dispersión','pulse':'Pulso','multi':'Disparo múltiple','spiral':'Espiral','return':'Retorno','pendulum':'Péndulo','ricochet':'Rebote','homing':'Seguimiento',
'push':'Empuje','freeze':'Hielo','reflect':'Reflejo','electric':'Descarga','gas':'Gas','pulse':'Pulso','block':'Obstáculo',
'burn':'Quemadura','visibility':'Visión reducida','timedWall':'Muro cíclico'}
HAZ={'burn':'Quemadura por pulsos','slow':'Ralentización','push':'Empuje','pull':'Atracción','block':'Obstáculo sólido',
'pulse':'Pulso de área','gas':'Gas dañino','visibility':'Visibilidad reducida','reflect':'Reflectante','freeze':'Congelación',
'timedWall':'Muro cíclico','electric':'Descarga eléctrica'}

def fnt(size,face=BOLD):
    key=(size,face)
    if key not in FONT_CACHE:
        try:FONT_CACHE[key]=ImageFont.truetype(face,size)
        except OSError:
            alternatives = {
                MONO:['consolab.ttf','DejaVuSansMono-Bold.ttf','LiberationMono-Bold.ttf'],
                BOLD:['segoeuib.ttf','DejaVuSans-Bold.ttf','LiberationSans-Bold.ttf'],
                REG:['segoeui.ttf','DejaVuSans.ttf','LiberationSans-Regular.ttf']
            }[face]
            fonts=Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'
            for filename in alternatives:
                for option in (str(fonts/filename),filename):
                    try:FONT_CACHE[key]=ImageFont.truetype(option,size);break
                    except OSError:pass
                if key in FONT_CACHE:break
            if key not in FONT_CACHE:raise OSError('Install DejaVu Sans or a compatible system font')
    return FONT_CACHE[key]
def rgb(value,fallback='#80f4df'):
    try:return ImageColor.getrgb(value)
    except Exception:return ImageColor.getrgb(fallback)
def color(art,fallback=ACCENT):
    vals=[rgb(value) for value in (art.get('palette') or {}).values() if isinstance(value,str)]
    if not vals:return rgb(fallback)
    # Choose a readable middle-bright saturated swatch, not outline nor pure white.
    def key(c):
        return (max(c)-min(c))*1.6 + max(c)*.16 - abs(sum(c)/3-155)*.35
    return max(vals,key=key)
def blend(a,b,t):return tuple(round(x*(1-t)+y*t) for x,y in zip(rgb(a) if isinstance(a,str) else a,rgb(b) if isinstance(b,str) else b))
def accent(c):
    c=rgb(c) if isinstance(c,str) else c
    return blend(c,'#edf5ff',.38) if max(c)<130 else c
def wrap(draw,text,font,max_w):
    text=str(text or '').strip()
    if not text:return ['']
    lines=[]; cur=''
    for word in text.split():
        trial=cur+' '+word if cur else word
        if draw.textlength(trial,font=font)<=max_w:cur=trial;continue
        if cur:lines.append(cur);cur=''
        if draw.textlength(word,font=font)>max_w:
            for char in word:
                if cur and draw.textlength(cur+char,font=font)>max_w:lines.append(cur);cur=''
                cur+=char
        else:cur=word
    if cur:lines.append(cur)
    return lines
def text_box(draw,text,box,size=22,min_size=13,color=FG,face=BOLD,align='left',max_lines=None):
    """Fit complete captions; no ellipsis or silent truncation."""
    x,y,w,h=box
    for px in range(size,min_size-1,-1):
        font=fnt(px,face);lines=wrap(draw,text,font,w)
        gap=max(1,int(px*.16));line_h=px+gap
        if (max_lines is None or len(lines)<=max_lines) and len(lines)*line_h<=h:
            break
    else:raise ValueError(f'Text does not fit box {box}: {text}')
    top=y+max(0,(h-len(lines)*line_h)//2)
    for line in lines:
        if align=='center': xx=x+w/2; anchor='mt'
        elif align=='right': xx=x+w; anchor='rt'
        else: xx=x; anchor='lt'
        draw.text((xx,top),line,font=font,fill=color,anchor=anchor)
        top+=line_h
    return len(lines)
def sprite(art,dim):
    if not art or not art.get('rows') or not art.get('palette'):
        raise ValueError('Missing actual sprite matrix, refusing to draw a fake')
    rows=art['rows'];w=max(map(len,rows));h=len(rows)
    im=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(im)
    for y,row in enumerate(rows):
        for x,ch in enumerate(row):
            val=art['palette'].get(ch)
            if val and val not in ('transparent','none'):
                d.point((x,y),fill=rgb(val)+(255,))
    bbox=im.getbbox()
    if bbox is None:raise ValueError('Sprite matrix is empty')
    im=im.crop(bbox);w,h=im.size
    scale=max(1,min(dim[0]//w,dim[1]//h))
    if w*scale>dim[0] or h*scale>dim[1]:raise ValueError('Sprite too large for nearest-neighbour integer fit')
    return im.resize((w*scale,h*scale),Image.Resampling.NEAREST)
def paste_sprite(im,art,box):
    x,y,w,h=box
    sp=sprite(art,(w,h));im.paste(sp,(x+(w-sp.width)//2,y+(h-sp.height)//2),sp)
def name(obj,default=''):
    return str(obj.get('name') or obj.get('id') or default)
def patterns(obj):
    pts=obj.get('patterns') or []
    if not pts and obj.get('phases'):
        pts=[p for phase in obj['phases'] for p in (phase.get('patterns') or [])]
    return list(dict.fromkeys(PAT.get(p.get('kind'),p.get('kind','Ataque')) for p in pts if isinstance(p,dict)))
def psummary(obj):
    p=patterns(obj)
    return ' / '.join(p) if p else (obj.get('attackDescription') or obj.get('description') or '')
def reward_text(r):
    kind=r.get('kind')
    if kind=='xp':return str(r.get('name') or f"{int(r['value']):,} XP".replace(',','.'))
    if kind=='outfit':return r.get('name') or str(r.get('value'))
    if kind=='weapon':return 'Arma: '+str(r.get('name') or (r.get('weapon') or {}).get('name') or r.get('value'))
    return str(r.get('name') or r.get('value',''))
def paint_panel(im,box,ink,tag=''):
    x,y,w,h=box
    ink=accent(ink)
    # Preserve biome hue while lifting very dark swatches for small labels.
    # Rectangular grid and diffuse halo: visual framing only, no substitute art.
    mask=Image.new('RGB',(w,h),BG);d=ImageDraw.Draw(mask)
    base=blend(BG,PANEL,.72)
    halo=blend(base,ink,.31)
    # Small low resolution radial background, blown up smoothly behind pixel sprite.
    sw,sh=72,64
    light=Image.new('RGB',(sw,sh));pix=light.load()
    for j in range(sh):
        for i in range(sw):
            r=((i/(sw-1)-.50)**2*4+(j/(sh-1)-.37)**2*3.4)**.5
            v=math.exp(-3.3*r*r)
            pix[i,j]=tuple(round(a+(b-a)*v) for a,b in zip(base,halo))
    mask=light.resize((w,h),Image.Resampling.BILINEAR);d=ImageDraw.Draw(mask)
    grid=blend(base,ink,.08)
    for xx in range(0,w,32):d.line((xx,0,xx,h),fill=grid,width=1)
    for yy in range(0,h,32):d.line((0,yy,w,yy),fill=grid,width=1)
    im.paste(mask,(x,y))
    draw=ImageDraw.Draw(im)
    draw.rectangle((x,y,x+w-1,y+h-1),outline=blend(base,ink,.50),width=2)
    draw.rectangle((x,y,x+22,y+3),fill=ink)
    draw.rectangle((x+w-23,y+h-4,x+w-1,y+h-1),fill=ink)
    if tag:text_box(draw,tag,(x+13,y+11,w-26,21),14,11,ink,MONO)
def make_sheet(g,section,page,height,subtitle):
    W=1440;im=Image.new('RGB',(W,height),BG);d=ImageDraw.Draw(im)
    for x in range(0,W,36):d.line((x,0,x,height),fill='#142236',width=1)
    for y in range(0,height,36):d.line((0,y,W,y),fill='#142236',width=1)
    d.rectangle((19,19,W-20,height-20),outline='#314762',width=2)
    for x in (20,W-39):
        d.rectangle((x,19,x+18,22),fill=ACCENT);d.rectangle((x,height-23,x+18,height-20),fill=ACCENT)
    d.polygon([(47,54),(54,47),(61,54),(54,61)],fill=ACCENT)
    text_box(d,'NEON SURVIVOR  /  ARCHIVOS DE VUELO',(77,43,1050,22),17,14,ACCENT,MONO)
    text_box(d,f'{page:02} / 03',(1210,43,180,22),17,13,MUTED,MONO,'right')
    text_box(d,section,(47,78,W-94,57),47,34,FG,BOLD)
    text_box(d,name(g)+' / '+subtitle,(47,142,W-94,55),22,15,MUTED,REG)
    text_box(d,'ARTE ORIGINAL DEL JUEGO  /  MATRICES DE SPRITES · SIN SUAVIZADO',(47,height-72,W-94,34),15,12,MUTED,MONO)
    return im
def heading(im,title,y,detail=''):
    d=ImageDraw.Draw(im);w=im.width
    text_box(d,title,(47,y,690,35),19,15,ACCENT,MONO)
    d.line((47,y+35,w-47,y+35),fill='#30485b',width=1)
    if detail:text_box(d,detail,(740,y,w-787,35),15,12,MUTED,MONO,'right')
def card(im,b,obj,tag,kind=''):
    x,y,w,h=b;ink=accent(color(obj.get('art') or {}))
    paint_panel(im,b,ink,tag);d=ImageDraw.Draw(im)
    paste_sprite(im,obj.get('art'),(x+10,y+34,w-20,h-99))
    text_box(d,name(obj),(x+8,y+h-61,w-16,38),22,14,FG,BOLD,'center',2)
    text_box(d,kind or psummary(obj),(x+9,y+h-24,w-18,19),13,10,ink,MONO,'center',1)
def grid(im,items,top,cols,card_h,prefix,kind_fn):
    gap=13;x0=47;cw=(im.width-2*x0-(cols-1)*gap)//cols
    for i,obj in enumerate(items):
        col=i%cols;row=i//cols
        card(im,(x0+col*(cw+gap),top+row*(card_h+gap),cw,card_h),obj,f'{prefix}-{i+1:02}',kind_fn(obj))
def bestiary(g):
    im=make_sheet(g,'Bestiario de la expedición',1,1420,'20 enemigos de oleada y cinco minijefes')
    heading(im,'ENEMIGOS DE OLEADA',205,'E-01–20')
    grid(im,g['enemies'],248,5,199,'E',lambda e: (patterns(e) or ['Enemigo'])[0])
    heading(im,'MINIJEFES',1098,'M-01–05')
    grid(im,g['minibosses'],1140,5,205,'M',lambda e:(patterns(e) or ['Minijefe'])[0])
    return im
def paired_card(im,box,left,right,tag,sub):
    x,y,w,h=box;ink=accent(color(right.get('art') or {}))
    paint_panel(im,box,ink,tag);d=ImageDraw.Draw(im)
    paste_sprite(im,left.get('art'),(x+15,y+36,w//2-24,h-105))
    paste_sprite(im,right.get('art'),(x+w//2+6,y+36,w//2-22,h-105))
    d.line((x+w//2,y+50,x+w//2,y+h-73),fill=blend(PANEL,ink,.32),width=1)
    text_box(d,name(left),(x+11,y+h-66,w//2-19,43),21,13,FG,BOLD,'center',2)
    text_box(d,name(right),(x+w//2+9,y+h-66,w//2-18,43),21,13,FG,BOLD,'center',2)
    text_box(d,sub,(x+12,y+h-24,w-24,19),14,11,ink,MONO,'center',1)
def bosses(g):
    im=make_sheet(g,'Jefes y encuentros estelares',2,1700,'Jefe final, cuatro destinos y cuatro naves de armas')
    heading(im,'JEFE FINAL',205,'FINAL / TRES FASES')
    x,y,w,h=47,248,1346,278;final=g['final'];ink=accent(color(final.get('art') or {}))
    paint_panel(im,(x,y,w,h),ink,'B-01 / JEFE FINAL')
    paste_sprite(im,final['art'],(x+20,y+35,420,h-54));d=ImageDraw.Draw(im)
    text_box(d,name(final),(x+464,y+51,w-495,55),35,25,FG,BOLD)
    text_box(d,final.get('description',''),(x+464,y+109,w-495,69),19,14,MUTED,REG)
    text_box(d,'FASES', (x+464,y+180,w-495,21),14,11,ink,MONO)
    pp=final.get('phases',[])
    labels=['F'+str(i+1)+' · '+', '.join(patterns({'patterns':p.get('patterns',[])})[:3]) for i,p in enumerate(pp)]
    text_box(d,'  /  '.join(labels),(x+464,y+205,w-495,58),17,12,FG,MONO)
    heading(im,'PLANETAS Y ESTRELLAS',540,'DESTINO / JEFE OPCIONAL')
    cw=666;ch=230
    for i,site in enumerate(g['destinations']):
        paired_card(im,(47+(i%2)*(cw+14),583+(i//2)*(ch+12),cw,ch),site,site['boss'],f'D-{i+1:02} / '+('ESTRELLA' if site.get('kind')=='star' else 'PLANETA'),reward_text(site['reward']))
    heading(im,'NAVES DE ARMAS Y CAPITANES',1060,'NAVE / CAPITÁN')
    for i,site in enumerate(g['ships']):
        paired_card(im,(47+(i%2)*(cw+14),1103+(i//2)*(ch+12),cw,ch),site,site['captain'],f'N-{i+1:02}','Arma: '+name(site['weapon']))
    return im
def biome_card(im,box,b,index):
    x,y,w,h=box;ink=rgb(b.get('color',ACCENT));paint_panel(im,box,ink,f'BIOMA {index+1:02}');d=ImageDraw.Draw(im)
    text_box(d,name(b),(x+17,y+40,w-34,48),27,20,FG,BOLD,'left',2)
    hazards=b.get('hazards',[]);chest=b.get('chest')
    if not chest:raise ValueError(f'{name(b)} chest missing')
    things=[(o,'PELIGRO '+str(i+1),HAZ.get(o.get('mechanic'),o.get('mechanic',''))) for i,o in enumerate(hazards)]+[(chest,'COFRE','Reclama al acercarte')]
    gap=12;cw=(w-32-(len(things)-1)*gap)//len(things)
    for i,(obj,tag,desc) in enumerate(things):
        px=x+16+i*(cw+gap);py=y+102
        paint_panel(im,(px,py,cw,h-122),ink,tag)
        paste_sprite(im,obj.get('art'),(px+8,py+34,cw-16,105))
        text_box(d,name(obj),(px+7,py+143,cw-14,55),20,13,FG,BOLD,'center',3)
        text_box(d,desc,(px+7,py+199,cw-14,34),14,10,MUTED,MONO,'center',2)
def terrain(g):
    im=make_sheet(g,'Tecnología y biomas',3,1390,'Cuatro biomas, peligros, cofres y armas de botín')
    heading(im,'BIOMAS / OBJETOS Y COFRES',205,'04 REGIONES / 12 OBJETOS')
    cw=666;ch=371
    for i,b in enumerate(g['biomes']):biome_card(im,(47+(i%2)*(cw+14),248+(i//2)*(ch+13),cw,ch),b,i)
    heading(im,'ARMAS DE BOTÍN',1022,'05 DISEÑOS DE ARSENAL')
    guns=[s['weapon'] for s in g['ships']]
    for site in g['destinations']:
        reward=site.get('reward',{})
        if reward.get('kind')=='weapon':
            weapon=reward.get('weapon') or {'id':reward.get('value'),'name':reward.get('name'),'art':reward.get('art'),'plan':reward.get('plan')}
            guns.append(weapon)
    grid(im,guns,1063,5,246,'A',lambda g:PAT.get((g.get('plan') or {}).get('kind'),'Arma especial'))
    return im
def esc(s):return str(s or '—').replace('|','\\|').replace('\n',' ')
def tab(rows,headers):
    return '| '+' | '.join(headers)+' |\n| '+' | '.join('---' for _ in headers)+' |\n'+'\n'.join('| '+' | '.join(map(esc,r))+' |' for r in rows)+'\n'
def fmt_pattern(p):
    label=PAT.get(p.get('kind'),p.get('kind','Ataque'))
    attrs=[]
    # Only parameters explicitly present in the real pattern.
    fields=(('count','n'),('warning','aviso'),('duration','duración'),('radius','radio'),('speed','vel'),('damage','daño'),('spread','ángulo'))
    for k,title in fields:
        if k not in p or p[k] is None:continue
        unit=' s' if k in ('warning','duration') else ' u' if k=='radius' else ' u/s' if k=='speed' else ' rad' if k=='spread' else ''
        attrs.append(f'{title} {p[k]}{unit}')
    return label+(' ('+', '.join(attrs)+')' if attrs else '')
def describe_patterns(obj):
    pts=[fmt_pattern(p) for p in (obj.get('patterns') or []) if isinstance(p,dict)]
    human=obj.get('attackDescription')
    if human and pts:return human+' · '+ '; '.join(pts)
    return human or '; '.join(pts) or obj.get('description','—')
def desc(obj):return obj.get('description','—')
def hazard_text(o):
    details=HAZ.get(o.get('mechanic'),o.get('mechanic',''))
    values=[]
    if o.get('radius') is not None:values.append(f"radio {o['radius']} u")
    if o.get('damage'):values.append(f"daño {o['damage']}")
    if o.get('interval'):values.append(f"intervalo {o['interval']} s")
    if o.get('slow'):values.append(f"factor de velocidad {o['slow']}")
    return name(o)+': '+desc(o)+' — '+details+(' ('+', '.join(values)+')' if values else '')
def weapon_text(w):
    p=w.get('plan') or {}
    return name(w)+': '+desc(w)+' · '+fmt_pattern(p)+f" · Perforación: {p.get('pierce',0)}, rebotes: {p.get('bounces',0)}"
def markdown(galaxies):
    out=['# Expediciones galácticas','',
         'Catálogo de contenido extra. Las láminas rasterizan las mismas matrices y paletas que dibuja el motor del juego, con escala entera y sin suavizado. Son fichas de arte del juego, no capturas simuladas ni ilustraciones IA.','',
         'La campaña conserva Vía Láctea y Andrómeda. Los nombres, peligros, equipos y parámetros de patrones se leen de la definición ejecutada por el juego. Los valores listados son configuraciones base; el motor aplica el escalado de galaxia, fase y oleada.','']
    for g in galaxies:
        gid=g['id'];out.extend([f'## {name(g)}','',g.get('description',''),'',
          f'![Bestiario de {name(g)}](media/expediciones/{gid}-01-bestiario.webp)','',
          f'![Jefes y destinos de {name(g)}](media/expediciones/{gid}-02-jefes.webp)','',
          f'![Biomas y arsenal de {name(g)}](media/expediciones/{gid}-03-biomas.webp)','',
          '### Biomas, objetos y cofres',''])
        out.append(tab([(name(b),b.get('color'),'; '.join(hazard_text(o) for o in b.get('hazards',[])),name(b.get('chest',{}))+': '+desc(b.get('chest',{}))) for b in g['biomes']],['Bioma','Color','Peligros','Cofre']))
        out.extend(['### Enemigos de oleada','',tab([(name(o),desc(o),describe_patterns(o)) for o in g['enemies']],['Enemigo','Aspecto','Ataque']),'### Minijefes','',tab([(name(o),desc(o),describe_patterns(o)) for o in g['minibosses']],['Minijefe','Aspecto','Ataque']),'### Destinos opcionales',''])
        out.append(tab([(name(s),name(s['boss']),desc(s['boss']),describe_patterns(s['boss']),reward_text(s['reward'])) for s in g['destinations']],['Destino','Jefe','Aspecto del jefe','Ataques','Recompensa']))
        enemy_names={o['id']:name(o) for o in g['enemies']}
        out.extend(['### Naves, capitanes y armas','',tab([(name(s),name(s['captain']),desc(s['captain']),describe_patterns(s['captain']),enemy_names.get(s.get('minionId'),s.get('minionId','')),weapon_text(s['weapon'])) for s in g['ships']],['Nave','Capitán','Aspecto','Ataques','Secuaces','Arma'])])
        final=g['final'];arena=final.get('arena',{})
        out.extend([f'### Jefe final: {name(final)}','',desc(final),'',
        'Arena: '+str(arena.get('shape',''))+' · '+str(arena.get('width',''))+' × '+str(arena.get('height',''))+' unidades. '+str(arena.get('description','')),''])
        out.append(tab([(f'Fase {i+1}',f'{(p.get("threshold",0)*100 if p.get("threshold",0)<=1 else p.get("threshold",0)):.0f} %',describe_patterns({'patterns':p.get('patterns',[])})) for i,p in enumerate(final.get('phases',[]))],['Fase','Umbral de vida','Patrones']))
    return '\n'.join(out)+'\n'
def load_source(source,ids):
    output=[]
    if source.is_file():
        s=source.read_text(encoding='utf-8')
        decoder=json.JSONDecoder()
        # Support literal registrations in the game's synchronous JS module.
        for m in re.finditer(r'(?:NeonExpeditions|X)\.register\s*\(\s*',s):
            try:g,_=decoder.raw_decode(s[m.end():])
            except (ValueError,TypeError):continue
            if isinstance(g,dict) and g.get('id') in ids:output.append(g)
        # Also recognize a literal array of data used by the game.
        if not output:
            try:raw=json.loads(s)
            except ValueError:raw=None
            if isinstance(raw,dict):raw=list(raw.values())
            if isinstance(raw,list):output=[g for g in raw if isinstance(g,dict) and g.get('id') in ids]
    else:
        for i in ids:
            p=source/(i+'.json')
            if p.exists():output.append(json.loads(p.read_text(encoding='utf-8')))
    return sorted(output,key=lambda g:ids.index(g['id']))
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    default=ROOT/'public/game/expeditions-data.js'
    if not default.exists():default=ROOT.parent/'neon-expeditions-content'
    parser.add_argument('--source',type=Path,default=default,help='JSON directory or JS containing literal registrations')
    parser.add_argument('--out',type=Path,default=ROOT/'docs/media/expediciones')
    parser.add_argument('--markdown',type=Path,default=ROOT/'docs/EXPEDICIONES.md')
    parser.add_argument('--only',nargs='+',choices=IDS,default=IDS)
    parser.add_argument('--allow-partial',action='store_true',help='Render currently available sheets without marking absent galaxies complete')
    args=parser.parse_args()
    galaxies=load_source(args.source,args.only)
    if len(galaxies)!=len(args.only) and not args.allow_partial:
        raise SystemExit('Missing actual source data: '+str(set(args.only)-{g['id'] for g in galaxies}))
    if not galaxies:raise SystemExit('No real galaxy data available yet')
    args.out.mkdir(parents=True,exist_ok=True)
    for g in galaxies:
        if (len(g['biomes']),len(g['enemies']),len(g['destinations']),len(g['ships']),len(g['minibosses'])) != (4,20,4,4,5):raise ValueError(f'Incomplete galaxy {g["id"]}')
        for suffix,render in [('01-bestiario',bestiary),('02-jefes',bosses),('03-biomas',terrain)]:
            p=args.out/f'{g["id"]}-{suffix}.webp'
            im=render(g);im.save(p,format='WEBP',lossless=True,method=6)
            print(p.name,im.size,p.stat().st_size)
    # Partial preview must not overwrite full README reference.
    if len(galaxies)==len(IDS):
        args.markdown.parent.mkdir(parents=True,exist_ok=True);args.markdown.write_text(markdown(galaxies),encoding='utf-8')
        print(args.markdown)
if __name__=='__main__':main()
