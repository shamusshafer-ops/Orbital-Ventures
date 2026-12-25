"""Turn the renders into the one file the game loads. python3 pack.py <folder with the renders>"""
import sys, os, io, json, base64
from PIL import Image, ImageEnhance
D = sys.argv[1]; f = lambda n: os.path.join(D, n); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'landing-art.js')
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=4); print(im.size, round(b.tell()/1024), 'KB'); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def ground(n, q): return webp(ImageEnhance.Contrast(Image.open(f(n)).convert('L')).enhance(1.25), q)
raw = lambda n: base64.b64encode(open(f(n), 'rb').read()).decode()
art = {'cockpit': webp(Image.open(f('cockpit.png')).convert('RGBA'), 88), 'near': ground('moon-near.png', 86), 'mid': ground('moon-mid.png', 86), 'far': ground('moon-far.png', 78), 'soil': webp(Image.open(f('moon-soil.png')).convert('L').resize((768, 768), Image.LANCZOS), 72), 'shadow': webp(Image.open(f('lander-shadow.png')).getchannel('A').convert('L'), 80),
       'heights': {k: raw('moon-%s.i16' % k) for k in ('near', 'mid', 'far')}, 'land': json.load(open(f('moon.json'))), 'panel': json.load(open(f('cockpit.json')))}
open(out, 'w', newline='\n').write('window.__OV_LANDING_ART__='+json.dumps(art, separators=(',', ':'))+';\n'); print('WROTE', round(os.path.getsize(out)/1024), 'KB')
