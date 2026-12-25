"""Turn the renders into the one file the game loads. python3 pack.py <folder with cockpit.png/json> <folder with lander.json and the places>"""
import sys, os, io, json, base64
from PIL import Image, ImageEnhance, ImageStat
C, D = sys.argv[1], sys.argv[2]; f = lambda n: os.path.join(D, n); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'landing-art.js')
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=4); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
grey = lambda n: ImageEnhance.Contrast(Image.open(f(n)).convert('L')).enhance(1.25)
soil = Image.open(f('moon-soil.png')).convert('L'); places = {}
for p in ('tranquility', 'descartes', 'hadley', 'pole'):
    a = {k: webp(grey('%s-%s.png' % (p, k)), q) for k, q in (('close', 80), ('near', 80), ('mid', 82), ('far', 80))}
    a['shadow'] = webp(Image.open(f(p+'-shadow.png')).getchannel('A').convert('L'), 80); a['heights'] = {k: base64.b64encode(open(f('%s-%s.i16' % (p, k)), 'rb').read()).decode() for k in ('close', 'near', 'mid', 'far')}
    a['land'] = json.load(open(f(p+'.json'))); a['lum'] = round(ImageStat.Stat(grey(p+'-close.png')).mean[0]/255, 3); places[p] = a; print(p, 'lum', a['lum'], round(len(json.dumps(a))/1024), 'KB')
art = {'cockpit': webp(Image.open(os.path.join(C, 'cockpit.png')).convert('RGBA'), 88), 'panel': json.load(open(os.path.join(C, 'cockpit.json'))), 'soil': webp(soil, 80), 'craft': json.load(open(f('lander.json'))), 'soilMean': round(ImageStat.Stat(soil).mean[0]/255, 3), 'places': places}
open(out, 'w', newline='\n').write('window.__OV_LANDING_ART__='+json.dumps(art, separators=(',', ':'))+';\n'); print('soil', art['soilMean'], 'WROTE', round(os.path.getsize(out)/1024), 'KB')
