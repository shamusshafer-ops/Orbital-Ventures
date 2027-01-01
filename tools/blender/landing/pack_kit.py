"""Turn a kit script's output into the one file the game loads. python3 pack_kit.py <folder with <kit>-kit.json and thumb-*.png> [lander|rocket|...] [part,part: put only these into the file that is there]"""
import sys, os, io, json, base64, glob
D = sys.argv[1]; K = sys.argv[2] if len(sys.argv) > 2 else 'lander'; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', K+'-kit.js'); kit = json.load(open(os.path.join(D, K+'-kit.json'))); kit['thumbs'] = {}
for p in sorted(glob.glob(os.path.join(D, 'thumb-*.png'))):
    from PIL import Image; b = io.BytesIO(); Image.open(p).convert('RGBA').resize((132, 102), Image.LANCZOS).save(b, 'WEBP', quality=84, method=4); kit['thumbs'][os.path.basename(p)[6:-4]] = 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
if len(sys.argv) > 3:
    old = open(out).read(); old = json.loads(old[old.index('=')+1:].rstrip().rstrip(';')); assert old['mats'] == kit['mats'], 'the materials have changed: pack the whole kit'
    for k in sys.argv[3].split(','): old['parts'][k] = kit['parts'][k]; old['thumbs'].update({k: kit['thumbs'][k]} if k in kit['thumbs'] else {})
    kit = old
open(out, 'w', newline='\n').write('window.__OV_'+K.upper()+'_KIT__='+json.dumps(kit, separators=(',', ':'))+';\n'); print('WROTE', round(os.path.getsize(out)/1024), 'KB', len(kit['parts']), 'parts')
