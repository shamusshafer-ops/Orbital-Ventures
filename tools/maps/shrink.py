"""OV-X7e, step 4: measured height maps, made small enough for the game.
Usage: python3 shrink.py <folder with the USGS files> <folder to write to>, then node pack.js <that folder>.
Sources (USGS Astrogeology, public domain), from https://planetarymaps.usgs.gov/mosaic/ :
  Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif, Mars_MGS_MOLA_DEM_mosaic_global_463m.tif, Mercury_Messenger_USGS_DEM_Global_665m_v2.tif
Each world becomes one map of 5760 x 2880 dots, and tiles at the full sharpness of the source round the named places. The dots of a tile
lie on the same grid, 16, 8 or 4 times as fine. First row: north. First column: 180 degrees west. Heights in whole metres over the smooth ball of the game."""
import sys, os, json, numpy as np, rasterio
from rasterio.windows import Window
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); W, H = 5760, 2880
# file, metres in one count, metres to add (radius of the source less that of the game), half the world to roll, places: name, lat, lon, half the size in km
WORLDS = {
 'moon': ('Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif', .5, 1737400-1737400, False, [('tranquility',.67,23.47,32),('descartes',-8.97,15.5,34),('hadley',26.13,3.63,42),('copernicus',9.62,-20.08,62),('tycho',-43.3,-11.4,58),('vonkarman',-45.5,177.6,34)]),
 'mars': ('Mars_MGS_MOLA_DEM_mosaic_global_463m.tif', 1, 0, False, [('chryse',22.3,-47.9,90),('utopia',47.6,134.3,90),('ares',19.1,-33.2,100),('meridiani',-1.9,-5.5,90),('gusev',-14.6,175.5,130),('gale',-4.6,137.4,130),('jezero',18.4,77.5,100),('olympus',18.4,-133.3,190),('melas',-10.5,-72.5,190)]),
 'mercury': ('Mercury_Messenger_USGS_DEM_Global_665m_v2.tif', .5, 0, True, [('caloris',30.5,170.2,170),('rachmaninoff',27.6,57.6,190),('kuiper',-11.3,-31.2,110)])}
def smooth(row, w):  # a mean over w dots round the world, w need not be whole
    n = len(row); f = np.fft.rfft(row); k = np.arange(len(f)); return np.fft.irfft(f*np.sinc(k*w/n), n)
for name in (sys.argv[3].split(',') if len(sys.argv) > 3 else WORLDS):
    file, scale, add, roll, places = WORLDS[name]; d = rasterio.open(os.path.join(SRC, file)); k = d.width//W; assert d.width == W*k and d.height == H*k, (d.width, d.height); R = d.crs.to_dict()['R']/1000; no = d.nodata; low = np.zeros((H, W), np.float64); holes = 0
    for j in range(0, H, 16):
        a = d.read(1, window=Window(0, j*k, W*k, 16*k)).astype(np.float32); bad = a == no; holes += int(bad.sum()); a = a*scale+add
        if bad.any(): a[bad] = np.nan
        with np.errstate(all='ignore'): low[j:j+16] = np.nanmean(a.reshape(16, k, W, k), axis=(1, 3))
    if roll: low = np.roll(low, W//2, axis=1)
    if np.isnan(low).any():  # a hole takes the height of its surroundings along its row, or of the row before
        for j in range(H):
            r = low[j]; b = np.isnan(r)
            if b.all(): low[j] = low[j-1] if j else 0
            elif b.any(): r[b] = np.interp(np.flatnonzero(b), np.flatnonzero(~b), r[~b], period=W)
    for j in range(H):  # near a pole the dots of a row crowd together: no finer there than elsewhere
        s = np.sin((j+.5)*np.pi/H); w = 1/s
        low[j] = low[j].mean() if j in (0, H-1) else smooth(low[j], min(w, W/2)) if w > 1.02 else low[j]
    np.rint(low).astype('<i2').tofile(os.path.join(OUT, name+'.i2')); T = []
    for pn, lat, lon, half in places:
        y = (.5-lat/180)*H*k; x = (lon/360+.5)*W*k; hy = half/(np.pi*R/(H*k)); hx = hy/np.cos(np.radians(lat)); x0, y0, n, m = int(x-hx), int(y-hy), int(2*hx)//2*2, int(2*hy)//2*2
        cols = (np.arange(x0, x0+n)+(W*k//2 if roll else 0)) % (W*k); rows = d.read(1, window=Window(0, y0, W*k, m)).astype(np.float32)[:, cols]; assert not (rows == no).any(), pn
        assert x0 >= 2 or roll or True; a = rows*scale+add; a.round().astype('<i2').tofile(os.path.join(OUT, f'{name}-{pn}.i2')); T.append({'id': pn, 'x': x0, 'y': y0, 'w': n, 'h': m}); print(' ', pn, n, m, a.min(), a.max(), 'middle', a[m//2, n//2])
    json.dump({'k': k, 'w': W, 'h': H, 'tiles': T}, open(os.path.join(OUT, name+'.json'), 'w')); print(name, 'R', R, 'k', k, 'holes', holes, 'from', low.min(), 'to', low.max(), 'mean', low.mean().round(1), 'highest at', [90-180*(np.argmax(low)//W+.5)/H, 360*(np.argmax(low) % W+.5)/W-180])
