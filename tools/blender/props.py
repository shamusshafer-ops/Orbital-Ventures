"""Vehicles and near-field planting. Drawn as instances, so each is one paint surface with baked colour. Vehicles face -z."""
import math
from kit import M, model
def shell(m, prof, w, col, z0=0, surf='paint', taper=0):
    """Extrude a side profile [(z, y)...] (counter-clockwise seen from +x looking west) across the width."""
    n = len(prof); V = [(-w/2+(taper if y > 1.05 else 0), y, z+z0) for z, y in prof]+[(w/2-(taper if y > 1.05 else 0), y, z+z0) for z, y in prof]
    m.add(V, [tuple(range(n)), tuple(range(n, 2*n))[::-1]]+[(i, n+i, n+(i+1) % n, (i+1) % n) for i in range(n)], surf, col)
def wheels(m, xs, zs, r=.34, w=.24):
    for z in zs:
        for x in xs: m.tube([(x-w/2, r, z), (x+w/2, r, z)], r, 'paint', 0x1b1d1e, 10); [m.add([(x+q*w/2*1.02, r+math.sin(k/10*6.283)*r*(.98 if q else 1), z+math.cos(k/10*6.283)*r*.98) for k in range(10)], [tuple(range(10))[::-q]], 'paint', 0x73797b) for q in (-1, 1)]
@model
def car():
    m = M(9); m.rays = 24; body = [(2.2, .35), (-2.2, .35), (-2.25, .75), (-.95, .92), (1.75, .95), (2.25, .85)]; shell(m, body[::-1], 1.8, 0xffffff); shell(m, [(-1.0, .9), (-.35, 1.42), (1.0, 1.42), (1.7, .93)], 1.62, 0x26323b, taper=.14); m.box(0, 1.41, .33, 1.32, .06, 1.3, 'paint', 0xffffff, res=99)
    m.box(0, .5, -2.24, 1.5, .16, .06, 'paint', 0xd9dcda, res=99); m.box(0, .58, 2.24, 1.5, .14, .06, 'paint', 0x8a1f18, res=99); wheels(m, (-.82, .82), (-1.4, 1.4)); return m
@model
def van():
    m = M(9); m.rays = 24; shell(m, [(-2.6, .4), (-2.6, 1.0), (-1.7, 1.15), (-1.15, 2.05), (2.6, 2.1), (2.6, .4)], 1.95, 0xffffff); m.quad((-.8, 1.2, -1.72), (-.72, 1.95, -1.27), (.72, 1.95, -1.27), (.8, 1.2, -1.72), 'paint', 0x26323b, 99); [m.box(q*.985, 1.25, -.4, .02, .62, 1.3, 'paint', 0x26323b, res=99) for q in (-1, 1)]; wheels(m, (-.88, .88), (-1.6, 1.6), .38); return m
@model
def pickup():
    m = M(9); m.rays = 24; shell(m, [(-2.6, .5), (-2.6, .98), (-1.2, 1.08), (2.6, 1.08), (2.6, .5)], 1.9, 0xffffff); shell(m, [(-1.25, 1.06), (-.7, 1.72), (.5, 1.72), (.62, 1.06)], 1.7, 0x26323b, taper=.12); m.box(0, 1.71, -.1, 1.45, .05, 1.15, 'paint', 0xffffff, res=99); m.quad((-.8, 1.1, 2.45), (.8, 1.1, 2.45), (.8, 1.1, .8), (-.8, 1.1, .8), 'paint', 0x33383a, 99); wheels(m, (-.86, .86), (-1.7, 1.6), .4); return m
def tractor(m, z, col):
    shell(m, [(-2.2, .7), (-2.2, 1.9), (-1.9, 3.1), (.6, 3.1), (.6, .7)], 2.45, col, z); m.quad((-1.05, 1.95, z-2.22), (-.98, 2.95, z-1.96), (.98, 2.95, z-1.96), (1.05, 1.95, z-2.22), 'paint', 0x26323b, 99); [m.box(q*1.235, 1.95, z-1, .03, .8, 1.2, 'paint', 0x26323b, res=99) for q in (-1, 1)]; m.box(0, .8, z+1.8, 1.4, .35, 3.4, 'paint', 0x2c3032, bottom=True); wheels(m, (-1.05, 1.05), (z-1.3, z+1.8, z+3), .5, .34); m.cyl(1.05, 1, z+.85, .1, 2.8, 'paint', 0xb9bfbf, 6)
@model
def truck():
    m = M(9); m.rays = 24; tractor(m, -9, 0x2a5f97); m.box(0, 1.15, 0, 2.55, 2.85, 14, 'paint', 0xf0f1ee, bottom=True, res=4); [m.box(q*1.29, 2.2, 0, .02, .7, 9, 'paint', 0x2a5f97, res=99) for q in (-1, 1)]; wheels(m, (-1.05, 1.05), (4.6, 5.8), .5, .34); m.box(0, .5, -3, .6, .7, .2, 'paint', 0x2c3032, res=99); return m
@model
def tanker():
    m = M(9); m.rays = 24; tractor(m, -8.6, 0xe6e8e5); m.tube([(0, 2.35, -6.3), (0, 2.35, -6.1), (0, 2.35, 6.3)], 1.25, 'paint', 0xe9ecec, 16)
    for z, q in ((-6.3, -1), (6.3, 1)): V = [(math.cos(k/16*6.283)*1.25, 2.35+math.sin(k/16*6.283)*1.25, z) for k in range(16)]+[(0, 2.35, z+q*.45)]; m.add(V, [((k+1) % 16, k, 16) if q < 0 else (k, (k+1) % 16, 16) for k in range(16)], 'paint', 0xe9ecec, True)
    m.box(0, 3.55, 0, .7, .1, 11, 'paint', 0x8d989d, res=99); m.box(0, .85, 1, 1.6, .5, 10, 'paint', 0x2c3032, res=99); wheels(m, (-1.05, 1.05), (4.2, 5.4), .5, .34); return m

# --- planting (matte only)
def blob(m, x, y, z, r, col, sy=.7, n=9, k=6):
    V, F = [], []; rnd = m.rnd
    for j in range(k+1):
        t = -math.pi/2+j/k*math.pi
        for i in range(n): a = i/n*6.2832+j*.35; q = r*(1+(rnd.random()-.5)*.42)*max(.03, math.cos(t)); V.append((x+math.cos(a)*q, y+math.sin(t)*r*sy*(1+(rnd.random()-.5)*.2), z+math.sin(a)*q))
    for j in range(k):
        for i in range(n): i2 = (i+1) % n; F.append((j*n+i, (j+1)*n+i, (j+1)*n+i2, j*n+i2))
    m.add(V, F, 'matte', col, True)
@model
def oak():
    m = M(9); m.rays = 24; m.tube([(0, 0, 0), (.2, 2, .1), (.1, 4.2, 0)], .5, 'matte', 0x5a4a3a, 7)
    for x, z, y in ((2.6, .6, 6), (-2.3, 1.4, 6.4), (.4, -2.6, 6.2)): m.tube([(.1, 3, 0), (x*.6, 4.8, z*.6), (x, y, z)], .22, 'matte', 0x5a4a3a, 5)
    for x, y, z, r, c in ((0, 8.6, 0, 3.4, 0x567a3a), (3, 7.1, .8, 2.7, 0x4c7034), (-2.8, 7.3, 1.6, 2.7, 0x5c8240), (.6, 7, -3, 2.7, 0x4a6b33), (-1.8, 6.7, -1.9, 2.3, 0x537638), (1.6, 6.5, 2.9, 2.3, 0x5f8642)): blob(m, x, y, z, r, c)
    return m
@model
def pine():
    m = M(9); m.rays = 24; m.tube([(0, 0, 0), (.15, 8, 0), (0, 18, .1)], .32, 'matte', 0x6b5340, 6)
    for x, y, z, r, c in ((0, 19.4, 0, 1.9, 0x47693a), (1.7, 17.2, .5, 2.0, 0x3d5d32), (-1.5, 16.2, 1, 2.1, 0x456739), (.2, 15.2, -1.9, 2.0, 0x3a5930), (1.2, 13.6, 1.5, 1.6, 0x41623a), (-1.6, 12.8, -.8, 1.5, 0x3d5d32)): blob(m, x, y, z, r, c, .55, 8, 4)
    return m
@model
def palm():
    m = M(9); m.rays = 24; m.tube([(0, 0, 0), (.25, 4, 0), (.15, 8, .1), (0, 11, 0)], .3, 'matte', 0x8a7a5e, 7); blob(m, 0, 11, 0, .8, 0x7a7444, 1, 6, 4)
    for i in range(16):
        a = i/16*6.2832+(i % 2)*.2; up = .9-(i % 4)*.42; L = 4.6-(i % 3)*.4; P = []
        for k in range(6): f = k/5; r = L*f; P.append((math.cos(a)*r, 11.3+up*r-.42*r*r*.42, math.sin(a)*r))
        s = (-math.sin(a), math.cos(a)); W = (.12, .75, .95, .85, .55, .04); V = [(p[0]+s[0]*w*q, p[1]-abs(q)*w*.45, p[2]+s[1]*w*q) for p, w in zip(P, W) for q in (-1, 0, 1)]; F = [(j*3+q, j*3+q+1, j*3+q+4, j*3+q+3) for j in range(5) for q in (0, 1)]; c = 0x6d9446 if i % 2 else 0x5c823b
        m.add(V, [f[::-1] for f in F], 'matte', c, True); m.add([(v[0], v[1]-.03, v[2]) for v in V], F, 'matte', 0x4a6b32, True)
    return m
