"""Compose engine-rendered SVG viewport panels with headings. No AI or simulated gameplay."""
import os, json, subprocess, tempfile
from pathlib import Path
import fitz
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]
src=root/'data/expeditions'
out=root/'docs/media/expediciones'
def font(size,bold=False): return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf',size)
with tempfile.TemporaryDirectory(prefix='neon-engine-map-') as tmp:
    subprocess.run(['node',str(root/'scripts/render-expedition-worlds.cjs')],env={**os.environ,'NEON_MAP_TMP':tmp},check=True)
    for f in sorted(src.glob('*.json')):
        g=json.loads(f.read_text());id=g['id']
        im=Image.new('RGB',(1360,875),'#0b1321');d=ImageDraw.Draw(im)
        d.text((40,27),'NEON SURVIVOR / CARTA ESTELAR',font=font(17,True),fill='#8df3dd')
        d.text((40,48),g['name'],font=font(43,True),fill='#f4f8ff')
        d.text((40,103),'Cuatro biomas de un único mapa continuo · render nativo del motor',font=font(17),fill='#9db1c7')
        for i,b in enumerate(g['biomes']):
            doc=fitz.open(str(Path(tmp)/f'{id}-{i}.svg'));pix=doc[0].get_pixmap(alpha=False)
            panel=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
            x=40+(i%2)*650;y=145+(i//2)*350
            im.paste(panel,(x,y));d.rectangle((x,y,x+629,y+299),outline=b['color'],width=2)
            d.rectangle((x,y+300,x+629,y+341),fill='#162435')
            d.text((x+14,y+308),b['name'],font=font(21,True),fill='#f3f7ff')
            d.text((x+552,y+316),f'0{i+1} / 04',font=font(13),fill='#b5c5d5')
        im.save(out/f'{id}-04-mapas.webp',quality=92,method=4)
