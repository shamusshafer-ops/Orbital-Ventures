"""Turn lander_kit.py's output into the one file the game loads. python3 pack_kit.py <folder with lander-kit.json and thumb-*.png>"""
import sys, os, io, json, base64, glob
from PIL import Image
D = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'lander-kit.js'); kit = json.load(open(os.path.join(D, 'lander-kit.json'))); kit['thumbs'] = {}
for p in sorted(glob.glob(os.path.join(D, 'thumb-*.png'))):
    b = io.BytesIO(); Image.open(p).convert('RGBA').resize((132, 102), Image.LANCZOS).save(b, 'WEBP', quality=84, method=4); kit['thumbs'][os.path.basename(p)[6:-4]] = 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
open(out, 'w', newline='\n').write('window.__OV_LANDER_KIT__='+json.dumps(kit, separators=(',', ':'))+';\n'); print('WROTE', round(os.path.getsize(out)/1024), 'KB', len(kit['parts']), 'parts')
