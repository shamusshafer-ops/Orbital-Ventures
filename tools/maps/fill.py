"""OV-X7e, step 4: maps of worlds that were only measured in part, and their photographs.
Usage: python3 fill.py <folder with the USGS files> <folder to write to> [world,...], then node pack.js <that folder> venus,pluto,charon.
Sources (USGS Astrogeology, public domain), from https://planetarymaps.usgs.gov/mosaic/ :
  Venus_Magellan_Topography_Global_4641m_v02.tif, Pluto_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif, Charon_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif,
  Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif, Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif
Writes the same files as shrink.py, and <world>.w8: how much of each dot is to be invented, 0 to 255. pack.js adds the invented hills there. A hole first gets the smooth
average of what lies round it. The photographs have no colour of their own: they are tinted here by how light they are, after the published colour pictures."""
import sys, os, json, numpy as np, rasterio
from rasterio.enums import Resampling
from scipy.spatial import cKDTree
from scipy.ndimage import zoom, gaussian_filter
from PIL import Image
SRC, OUT = sys.argv[1:3]; HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets'); os.makedirs(OUT, exist_ok=True)
# file, metres to add, dots round, how many times as fine the tiles, half the world to roll, radius km, km over which the invented hills come up, places as in shrink.py
WORLDS = {
 'venus': ('Venus_Magellan_Topography_Global_4641m_v02.tif', -1000, 4096, 2, False, 6052, 80, [('maxwell',65.2,3.3,420),('beta',25.3,-77.2,420),('aphrodite',-5.8,104.8,420),('lakshmi',68.6,-20.7,380),('phoebe',-6,-77.2,380)]),
 'pluto': ('Pluto_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif', 300, 3072, 8, True, 1188, 60, [('sputnik',25,175,90),('cthulhu',-7,110,90),('hayabusa',40,-130,90),('tenzing',-18.4,175.3,190)]),
 'charon': ('Charon_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif', 0, 3072, 4, False, 606, 40, [('vulcan',-13,-10,60),('mordor',75,0,60),('serenity',20.7,11.7,70),('caleuche',72.5,-118.2,60)])}
def half(a, w):  # one step smaller, without the holes
    A = (a*w).reshape(a.shape[0]//2, 2, a.shape[1]//2, 2).sum((1, 3)); W = w.reshape(a.shape[0]//2, 2, a.shape[1]//2, 2).sum((1, 3)); return np.where(W > 0, A/np.maximum(W, 1e-9), 0), np.minimum(W, 1)
def fill(a, good):  # a hole takes the smooth average of its surroundings, from ever smaller copies
    if a.shape[0] < 4 or a.shape[0] % 2 or a.shape[1] % 2: return np.where(good > 0, a, (a*good).sum()/max(good.sum(), 1e-9))
    s = fill(*half(a, good)); s = np.pad(s, 1, mode='edge'); s[:, 0] = s[:, -2]; s[:, -1] = s[:, 1]; n, m = a.shape; y = (np.arange(n)+.5)/2+.5; x = (np.arange(m)+.5)/2+.5; i = y.astype(int); j = x.astype(int); f = (y-i)[:, None]; g = (x-j)[None]
    up = (s[i][:, j]*(1-f)+s[i+1][:, j]*f)*(1-g)+(s[i][:, j+1]*(1-f)+s[i+1][:, j+1]*f)*g; return a*good+up*(1-good)
def far(bad, R, km):  # 0 where it was measured, 1 so far from there
    n, m = bad.shape; la = (.5-(np.arange(n)+.5)/n)*np.pi; lo = ((np.arange(m)+.5)/m-.5)*2*np.pi; P = np.stack([np.outer(np.cos(la), np.cos(lo)), np.outer(np.cos(la), np.sin(lo)), np.repeat(np.sin(la)[:, None], m, 1)], -1)
    if not bad.any(): return np.zeros(bad.shape)
    d = np.zeros(bad.shape); d[bad] = cKDTree(P[~bad]).query(P[bad])[0]*R; d = np.clip(d/km, 0, 1); return d*d*(3-2*d)
def smooth(row, w): n = len(row); f = np.fft.rfft(row); return np.fft.irfft(f*np.sinc(np.arange(len(f))*w/n), n)
def ramp(v, C): v = np.clip(v, 0, 1); K = [c[0] for c in C]; return np.stack([np.interp(v, K, [c[1][i] for c in C]) for i in range(3)], -1)
def photo(name, file, roll, W, tint):
    d = rasterio.open(os.path.join(SRC, file)); a = d.read(1, out_shape=(W//2, W), resampling=Resampling.average).astype(np.float32); good = d.read(1, out_shape=(W//2, W), resampling=Resampling.nearest) > 0
    if roll: a = np.roll(a, W//2, 1); good = np.roll(good, W//2, 1)
    deep = np.cumsum(good[::-1], 0)[::-1] > 0; good |= deep & (np.arange(W//2)[:, None] < W//2*.62) & (np.cumprod(~good[::-1], 0)[::-1] == 0)  # black shadows inside the picture are no holes
    w = far(~good[::4, ::4], 1, .12); w = np.clip(zoom(w, 4, order=1), 0, 1); rng = np.random.default_rng(7); b = fill(a, good.astype(np.float32)); n = sum(zoom(rng.normal(size=(k, 2*k)), W//2//k, order=1, mode='grid-wrap', grid_mode=True)*g for k, g in ((8, 10), (32, 9), (128, 6))); b = b+w*n
    lat = np.abs(90-180*(np.arange(W//2)+.5)/(W//2)); y = 90-180*(np.arange(W//2)+.5)/(W//2); c = tint(b/255, y[:, None]); Image.fromarray((np.clip(c, 0, 1)*255).round().astype('u1')).save(os.path.join(HERE, f'texture-{name}.jpg'), quality=86, optimize=True); print(' picture', name, os.path.getsize(os.path.join(HERE, f'texture-{name}.jpg')))
def pluto(v, lat): return ramp(v, [(0, (.13, .07, .05)), (.12, (.27, .15, .10)), (.30, (.50, .36, .26)), (.50, (.76, .63, .50)), (.66, (.93, .87, .78)), (1, (1, .98, .95))])
def charon(v, lat): c = ramp(v, [(0, (.10, .09, .09)), (.5, (.55, .53, .51)), (1, (.95, .94, .93))]); k = np.clip((lat-62)/16, 0, 1)*.8; return c*(1-k[..., None]*np.array([.0, .28, .42]))
for name in (sys.argv[3].split(',') if len(sys.argv) > 3 else WORLDS):
    file, add, W, k, roll, R, km, places = WORLDS[name]; soft = 0 if name == 'venus' else 1.6; H = W//2; d = rasterio.open(os.path.join(SRC, file)); full = np.empty((H*k, W*k), np.float32)
    a = d.read(1, out_shape=(H*k, W*k), resampling=Resampling.bilinear if d.width != W*k else Resampling.nearest); bad = d.read(1, out_shape=(H*k, W*k), resampling=Resampling.nearest) == d.nodata; bad |= a < -20000; full[:] = a; full += add; full[bad] = 0; del a
    if roll: full = np.roll(full, W*k//2, 1); bad = np.roll(bad, W*k//2, 1)
    g = (~bad).reshape(H, k, W, k).mean((1, 3), dtype=np.float32); low = full.reshape(H, k, W, k).sum((1, 3), dtype=np.float64)/k/k/np.maximum(g, 1e-6); good = (g >= .5).astype(np.float64); low = fill(low*good, good); w = zoom(far(good[::2, ::2] < 1, R, km), 2, order=1) if good.min() < 1 else np.zeros_like(low)
    for j in range(H):
        s = 1/np.sin((j+.5)*np.pi/H); low[j] = low[j].mean() if j in (0, H-1) else smooth(low[j], min(s, W/2)) if s > 1.02 else low[j]
    np.rint(low).astype('<i2').tofile(os.path.join(OUT, name+'.i2')); np.rint(np.clip(w, 0, 1)*255).astype('u1').tofile(os.path.join(OUT, name+'.w8')); T = []
    for pn, lat, lon, h in places:
        y = (.5-lat/180)*H*k; x = (lon/360+.5)*W*k; hy = h/(np.pi*R/(H*k)); hx = hy/np.cos(np.radians(lat)); x0, y0, n, m = int(x-hx), int(y-hy), int(2*hx)//2*2, int(2*hy)//2*2; assert y0 > 4, pn; cols = np.arange(x0, x0+n) % (W*k); t = full[y0:y0+m][:, cols].astype(np.float64); b = bad[y0:y0+m][:, cols]
        if b.any():  # a gap in a tile: what the wide map has there
            yy = (np.arange(y0, y0+m)+.5)/k-.5; xx = (np.arange(x0, x0+n)+.5)/k-.5; i = np.clip(yy.astype(int), 0, H-2); j = np.floor(xx).astype(int); f = (yy-i)[:, None]; q = (xx-j)[None]; J = j % W; L = (j+1) % W; u = (low[i][:, J]*(1-f)+low[i+1][:, J]*f)*(1-q)+(low[i][:, L]*(1-f)+low[i+1][:, L]*f)*q; t = np.where(b, u, t)
        if soft: t = gaussian_filter(t, soft)  # stereo pictures: what is smaller than three dots is noise
        np.rint(t).astype('<i2').tofile(os.path.join(OUT, f'{name}-{pn}.i2')); T.append({'id': pn, 'x': x0, 'y': y0, 'w': n, 'h': m}); print(' ', pn, n, m, 'missing %.1f%%' % (100*b.mean()), t.min(), t.max(), 'middle', t[m//2, n//2])
    json.dump({'k': k, 'w': W, 'h': H, 'tiles': T}, open(os.path.join(OUT, name+'.json'), 'w')); i = np.argmax(low); print(name, 'measured %.1f%%' % (100*(good*np.sin((np.arange(H)+.5)*np.pi/H)[:, None]).sum()/(np.sin((np.arange(H)+.5)*np.pi/H).sum()*W)), 'from', low.min(), 'to', low.max(), 'highest at', 90-180*(i//W+.5)/H, 360*(i % W+.5)/W-180); del full, bad
    if name == 'pluto': photo(name, 'Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif', True, 4096, pluto)
    if name == 'charon': photo(name, 'Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif', False, 2048, charon)
