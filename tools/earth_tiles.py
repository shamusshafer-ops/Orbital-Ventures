"""OV-W7b: cut NASA's Blue Marble (July 2004, 86400 x 43200) into the close-up ground of the game.

  python3 tools/earth_tiles.py FOLDER        FOLDER holds topo.A1.jpg ... topo.D2.jpg and bathy.A1.jpg ... bathy.D2.jpg
  python3 tools/earth_tiles.py FOLDER C1     cuts only that piece (or those pieces) again, and stops there
  (world.topo.200407.3x21600x21600.*.jpg and world.topo.bathy.200407.3x21600x21600.*.jpg, see assets/CREDITS.md)

Makes assets/earth-ground-0.js ... -9.js: 40 x 20 tiles of 1080 px (43200 x 21600, 0.93 km a pixel at the equator), each a colour and a
water picture; and the whole globe at 8192 x 4096: texture-earth-day-8k.jpg and texture-earth-water-8k.png.
One piece at a time, each in its own process, so its memory is given back. Finished pieces are kept in FOLDER/cut and not cut again: delete that
folder after changing how a piece is made.
"""
import sys, os, io, base64, json
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
SRC, OUT, TMP = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'), os.path.join(sys.argv[1], 'cut')
N = 1080

def water(topo, bathy, lakes):
    """0 to 255. Sea: the two pictures differ (one has a painted sea floor), or the near-black of open sea, or shallow turquoise. Lakes: from the older mask, where the ground is dark."""
    m = np.concatenate([mask(topo[y:y+N], bathy[y:y+N], lakes[y:y+N]) for y in range(0, len(topo), N)])
    return Image.fromarray(m).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.6))

def mask(topo, bathy, lakes):
    t, b = topo.astype(np.int16), bathy.astype(np.int16)
    differ = np.abs(t - b).sum(2)
    deep = (t[..., 0] < 8) & (t[..., 1] < 12) & (t[..., 2] >= t[..., 0] + 5)
    shallow = (t[..., 2] > t[..., 0] + 14) & (t[..., 1] > t[..., 0] + 4) & (t[..., 0] < 150)
    lake = (lakes > 150) & (t.sum(2) < 130)
    return np.where((differ > 40) | deep | shallow | lake, 255, 0).astype(np.uint8)

def pack(im, **k):
    f = io.BytesIO(); im.save(f, 'WEBP', method=4, **k); return base64.b64encode(f.getvalue()).decode()

def piece(name):
    col, row = 'ABCD'.index(name[0]), int(name[1]) - 1
    def half(k):  # read at half size straight from the file: whole, one piece takes gigabytes and three at once brought the computer down
        im = Image.open(os.path.join(SRC, '%s.%s.jpg' % (k, name))); w = im.size[0]; im.draft('RGB', (w//2, w//2)); im = im.convert('RGB')
        return im if im.size[0] == w//2 else im.reduce(im.size[0] // (w//2))
    topo, bathy = half('topo'), half('bathy'); S = topo.size[0]
    old = Image.open(os.path.join(OUT, 'texture-earth-ocean-2k.png')).convert('L'); w, h = old.size
    lakes = np.asarray(old.resize((S, S), Image.BICUBIC, box=(col*w/4, row*h/2, (col+1)*w/4, (row+1)*h/2)))
    wet = water(np.asarray(topo), np.asarray(bathy), lakes); del bathy, lakes
    out = []
    for j in range(S // N):
        for i in range(S // N):
            c = (i*N, j*N, i*N+N, j*N+N)
            out.append((col*(S//N)+i, row*(S//N)+j, pack(topo.crop(c), quality=84), pack(wet.crop(c), quality=60)))
    topo.resize((2048, 2048), Image.LANCZOS).save(os.path.join(TMP, name+'.c.png')); wet.resize((2048, 2048), Image.LANCZOS).save(os.path.join(TMP, name+'.w.png'))
    with open(done(name) + '.part', 'w') as f: json.dump(out, f)
    os.replace(done(name) + '.part', done(name))  # last of all: the file is there only when the piece is whole

def done(name): return os.path.join(TMP, name + '.json')

if __name__ == '__main__':
    os.makedirs(TMP, exist_ok=True); names = [a+b for a in 'ABCD' for b in '12']; tiles = {}
    only = sys.argv[2:]
    if set(only) - set(names): sys.exit('no such piece: ' + ' '.join(sorted(set(only) - set(names))))
    for n in only or [n for n in names if not os.path.exists(done(n))]:
        with ProcessPoolExecutor(1) as p: p.submit(piece, n).result()  # not Pool: that waits for ever if the system kills the worker
        print('cut', n, flush=True)
    if only: sys.exit()
    for n in names:
        with open(done(n)) as f:
            for i, j, c, w in json.load(f): tiles[i, j] = (c, w)
    for k in range(10):
        with open(os.path.join(OUT, 'earth-ground-%d.js' % k), 'w') as f:
            f.write('/* made by tools/earth_tiles.py */ (function(G){\n')
            for j in (2*k, 2*k+1):
                for i in range(40): f.write('G["%d,%d"]=["%s","%s"];\n' % ((i, j) + tiles[i, j]))
            f.write('})(window.OV_GROUND=window.OV_GROUND||{});\n')
    for kind, mode, file, opt in (('c', 'RGB', 'texture-earth-day-8k.jpg', dict(quality=90)), ('w', 'L', 'texture-earth-water-8k.png', dict(optimize=True))):
        o = Image.new(mode, (8192, 4096))
        for n in names: o.paste(Image.open(os.path.join(TMP, '%s.%s.png' % (n, kind))), ('ABCD'.index(n[0])*2048, (int(n[1])-1)*2048))
        o.save(os.path.join(OUT, file), **opt)
    print('tiles', len(tiles), 'MB', sum(len(a)+len(b) for a, b in tiles.values())/1e6)
