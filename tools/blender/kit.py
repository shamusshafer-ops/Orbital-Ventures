"""Small modelling kit for the Cape launch site. Game axes throughout: x east, y up, z south. Metres.
Every primitive carries a surface class and an sRGB colour; contact shading (AO) is ray-cast per vertex on export."""
import math, random, base64
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SURF = ['matte', 'steel', 'paint', 'glass', 'lit', 'lamp', 'beacon']
MODELS = {}
def model(fn): MODELS[fn.__name__] = fn; return fn
def hexrgb(h): return ((h >> 16) & 255, (h >> 8) & 255, h & 255)

class M:
    def __init__(s, res=9.0): s.prims = []; s.res = res; s.rnd = random.Random(11)
    def add(s, V, F, surf, col, smooth=False): s.prims.append((V, F, surf, col, smooth))
    # --- primitives
    def quad(s, a, b, c, d, surf, col, res=None):
        """Grid-subdivided quad, counter-clockwise from outside."""
        a, b, c, d = map(np.array, (a, b, c, d)); r = res or s.res
        nu = max(1, math.ceil(max(np.linalg.norm(b-a), np.linalg.norm(c-d))/r)); nv = max(1, math.ceil(max(np.linalg.norm(d-a), np.linalg.norm(c-b))/r))
        nu = min(nu, 24); nv = min(nv, 24)
        V = [tuple((a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v) for v in np.linspace(0, 1, nv+1) for u in np.linspace(0, 1, nu+1)]
        F = [(j*(nu+1)+i, j*(nu+1)+i+1, (j+1)*(nu+1)+i+1, (j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
        s.add(V, F, surf, col)
    def box(s, x, y0, z, w, h, d, surf, col, ry=0, bottom=False, top=None, res=None):
        """Box standing on y0. `top` recolours the top face."""
        c, n = math.cos(ry), math.sin(ry); P = lambda u, y, v: (x+u*c+v*n, y, z-u*n+v*c); a, b, y1 = w/2, d/2, y0+h
        s.quad(P(-a, y0, b), P(a, y0, b), P(a, y1, b), P(-a, y1, b), surf, col, res); s.quad(P(a, y0, -b), P(-a, y0, -b), P(-a, y1, -b), P(a, y1, -b), surf, col, res)
        s.quad(P(a, y0, b), P(a, y0, -b), P(a, y1, -b), P(a, y1, b), surf, col, res); s.quad(P(-a, y0, -b), P(-a, y0, b), P(-a, y1, b), P(-a, y1, -b), surf, col, res)
        s.quad(P(-a, y1, b), P(a, y1, b), P(a, y1, -b), P(-a, y1, -b), surf, top if top is not None else col, res)
        if bottom: s.quad(P(-a, y0, -b), P(a, y0, -b), P(a, y0, b), P(-a, y0, b), surf, col, res)
    def beam(s, p, q, t, surf, col, t2=None):
        p, q = np.array(p, float), np.array(q, float); d = q-p; L = np.linalg.norm(d)
        if L < 1e-6: return
        d /= L; up = np.array((0, 1, 0.)) if abs(d[1]) < .95 else np.array((1., 0, 0)); u = np.cross(d, up); u /= np.linalg.norm(u); v = np.cross(u, d); t2 = t2 or t
        V = [tuple(o+u*a*t/2+v*b*t2/2) for o in (p, q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        s.add(V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], surf, col)
    def lathe(s, x, z, prof, n, surf, col, arc=1.0, start=0.0, smooth=True):
        """Revolve (radius, y) pairs, listed bottom to top, about a vertical axis."""
        full = arc > .999; k = n if full else n+1; V = []; F = []
        for r, y in prof:
            for i in range(k): a = start+i/n*2*math.pi*arc; V.append((x+math.cos(a)*r, y, z+math.sin(a)*r))
        for j in range(len(prof)-1):
            for i in range(n):
                i2 = (i+1) % k; A, B, C, D = j*k+i, j*k+i2, (j+1)*k+i2, (j+1)*k+i
                if prof[j][0] < 1e-6: F.append((A, D, C))
                elif prof[j+1][0] < 1e-6: F.append((A, D, B))
                else: F.append((A, D, C, B))
        s.add(V, F, surf, col, smooth)
    def cyl(s, x, y0, z, r, h, surf, col, n=16, r2=None, cap=True):
        r2 = r if r2 is None else r2; s.lathe(x, z, [(r, y0), (r2, y0+h)], n, surf, col)
        if cap: s.lathe(x, z, [(r2, y0+h), (0, y0+h)], n, surf, col, smooth=False)
    def sphere(s, x, y, z, r, surf, col, n=24, m=12, sy=1.0, a0=-90, a1=90):
        s.lathe(x, z, [(r*math.cos(math.radians(t)) if abs(t) < 89.9 else 0, y+r*sy*math.sin(math.radians(t))) for t in np.linspace(a0, a1, m+1)], n, surf, col)
    def tube(s, pts, r, surf, col, n=6):
        """Pipe through a list of points."""
        P = [np.array(p, float) for p in pts]; V = []; F = []; ref = None
        for i, p in enumerate(P):
            d = P[min(i+1, len(P)-1)]-P[max(i-1, 0)]; d /= np.linalg.norm(d)
            if ref is None or abs(ref@d) > .95: ref = np.array((0, 1, 0.)) if abs(d[1]) < .9 else np.array((1., 0, 0))
            u = np.cross(d, ref); u /= np.linalg.norm(u); v = np.cross(d, u)
            for k in range(n): a = k/n*2*math.pi; V.append(tuple(p+r*(u*math.cos(a)+v*math.sin(a))))
        for i in range(len(P)-1):
            for k in range(n): k2 = (k+1) % n; F.append((i*n+k, i*n+k2, (i+1)*n+k2, (i+1)*n+k))
        s.add(V, F, surf, col, True)
    # --- assemblies
    def rail(s, pts, h=1.1, col=0xd9b23a, step=3.0, surf='paint'):
        for a, b in zip(pts, pts[1:]):
            a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b-a); n = max(1, round(L/step)); up = np.array((0, h, 0))
            for i in range(n+1): p = a+(b-a)*i/n; s.beam(p, p+up, .09, surf, col)
            s.beam(a+up, b+up, .1, surf, col); s.beam(a+up*.5, b+up*.5, .07, surf, col)
    def stair(s, a, b, w, surf='steel', col=0x9aa3a8, axis='x'):
        """Straight flight as two stringers and treads; width runs along the horizontal normal."""
        a, b = np.array(a, float), np.array(b, float); d = b-a; hd = np.array((d[0], 0, d[2])); hd /= np.linalg.norm(hd); nrm = np.array((-hd[2], 0, hd[0]))*w/2
        for q in (-1, 1): s.beam(a+nrm*q, b+nrm*q, .12, surf, col, .35); s.beam(a+nrm*q+(0, 1.05, 0), b+nrm*q+(0, 1.05, 0), .08, 'paint', 0xd9b23a)
        n = max(2, int(abs(d[1])/.55))
        for i in range(n): p = a+d*(i+.5)/n; s.beam(p-nrm, p+nrm, .34, surf, col, .07)
    def windows(s, o, u, w, h, cols, rows, lit=.3, frame=0xd8dcdc, gap=.16, depth=.25, hgap=.34, normal=None):
        """Punched window grid on a vertical face. o = lower-left corner seen from outside, u = unit direction along the face."""
        o, u = np.array(o, float), np.array(u, float); n = np.cross(u, (0, 1, 0.)); cw, ch = w/cols, h/rows; up = np.array((0, 1, 0.))
        for j in range(rows):
            for i in range(cols):
                a = o+u*(i*cw+cw*gap)+up*(j*ch+ch*hgap*.6)+n*.06; ww, hh = cw*(1-2*gap), ch*(1-hgap)
                s.quad(a, a+u*ww, a+u*ww+up*hh, a+up*hh, 'lit' if s.rnd.random() < lit else 'glass', 0x5f7f95, 99)
                c = a+u*ww/2-up*.1+n*depth/2; s.beam(c-u*(ww/2+.2), c+u*(ww/2+.2), depth, 'matte', frame, .25)
    def ribbon(s, o, u, w, h, bays, lit=.4, fin=0xe6e8e6, find=.7, cell=None):
        """Continuous glazing with projecting fins."""
        o, u = np.array(o, float), np.array(u, float); n = np.cross(u, (0, 1, 0.)); up = np.array((0, 1, 0.)); bw = w/bays
        for i in range(bays):
            a = o+u*i*bw+n*.08; s.quad(a, a+u*bw, a+u*bw+up*h, a+up*h, 'lit' if s.rnd.random() < lit else 'glass', 0x5f7f95, 99)
        for i in range(bays+1): p = o+u*i*bw+n*find/2; s.beam(p, p+up*h, .28, 'paint', fin, find)
        for y in (0, h): s.beam(o+up*y+n*find/2, o+u*w+up*y+n*find/2, find, 'paint', fin, .35)
    def text(s, txt, c, u, size, surf, col, depth=.35, up=(0, 1, 0)):
        """Raised lettering centred on c, reading along u."""
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = size; cu.extrude = depth/2; cu.resolution_u = 5; cu.space_character = 1.12
        ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        c, u, up = np.array(c, float), np.array(u, float), np.array(up, float); n = np.cross(u, up)
        V = [tuple(c+u*v.co.x+up*v.co.y+n*v.co.z) for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]
        s.add(V, F, surf, col); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    def lattice(s, x, z, y0, y1, a0, a1, levels, t, surf, col, sides=4, brace=None, rings=True):
        """Tapering braced mast. a = distance from the axis to a corner column."""
        A = [math.pi/sides+k*2*math.pi/sides for k in range(sides)]; P = lambda k, f: np.array((x+math.cos(A[k % sides])*(a0+(a1-a0)*f), y0+(y1-y0)*f, z+math.sin(A[k % sides])*(a0+(a1-a0)*f)))
        for k in range(sides):
            s.beam(P(k, 0), P(k, 1), t, surf, col)
            for l in range(levels):
                f, g = l/levels, (l+1)/levels
                if rings: s.beam(P(k, g), P(k+1, g), t*.7, surf, col)
                (s.beam(P(k, f), P(k+1, g), brace or t*.55, surf, col) if (l+k) % 2 else s.beam(P(k+1, f), P(k, g), brace or t*.55, surf, col))
    def plant(s, x, y, z, w=10, d=6, h=3.4, ry=0):
        """Packaged rooftop unit with fans."""
        s.box(x, y+.5, z, w, h, d, 'paint', 0xb9c0c1, ry, res=99); s.box(x, y, z, w*.9, .5, d*.8, 'matte', 0x4d5355, ry, res=99); n = max(1, int(w/4)); c, q = math.cos(ry), math.sin(ry)
        for i in range(n): u = (i+.5)/n*w-w/2; s.cyl(x+u*c, y+h+.5, z-u*q, min(1.5, d*.3), .5, 'steel', 0x3d4447, 12)
    def merge(s, other, x=0, y=0, z=0, ry=0, sc=1.0):
        c, n = math.cos(ry), math.sin(ry)
        for V, F, sf, col, sm in other.prims: s.add([(x+(v[0]*c+v[2]*n)*sc, y+v[1]*sc, z+(-v[0]*n+v[2]*c)*sc) for v in V], F, sf, col, sm)

# --- export -------------------------------------------------------------------------------------------
def bake(m, ground=True, rays=40, reach=22.0, floor=.34):
    """Resolve normals, cast AO, weld vertices. Returns {surface: (pos, nrm, colour index, ao, index)} and the palette."""
    allV, allT, off = [], [], 0; corners = []
    for V, F, sf, col, sm in m.prims:
        P = np.array(V, float); fn = []
        for f in F:
            nn = np.zeros(3)
            for i in range(len(f)): a, b = P[f[i]], P[f[(i+1) % len(f)]]; nn += np.cross(a, b)
            L = np.linalg.norm(nn); fn.append(nn/L if L > 1e-12 else np.array((0, 1., 0)))
        share = {}
        if sm:
            for fi, f in enumerate(F):
                for v in f: share.setdefault(v, []).append(fi)
        for fi, f in enumerate(F):
            N = []
            for v in f:
                if sm:
                    q = sum((fn[o] for o in share[v] if fn[o]@fn[fi] > .6), np.zeros(3)); L = np.linalg.norm(q); N.append(q/L if L > 1e-9 else fn[fi])
                else: N.append(fn[fi])
            for k in range(1, len(f)-1): corners.append((sf, col, [(P[f[0]], N[0]), (P[f[k]], N[k]), (P[f[k+1]], N[k+1])])); allT.append((f[0]+off, f[k]+off, f[k+1]+off))
        allV += V; off += len(V)
    if ground:
        g = 4000; b = len(allV); allV += [(-g, -.02, -g), (-g, -.02, g), (g, -.02, g), (g, -.02, -g)]; allT += [(b, b+1, b+2), (b, b+2, b+3)]
    tree = BVHTree.FromPolygons([Vector(v) for v in allV], allT); rng = np.random.default_rng(5)
    r1, r2 = (np.arange(rays)+.5)/rays, (np.arange(rays)*.618034) % 1; phi = 2*math.pi*r2; rad = np.sqrt(r1); L = np.stack([rad*np.cos(phi), rad*np.sin(phi), np.sqrt(1-r1)], 1)
    pal, palix, out, cache = [], {}, {}, {}
    def ao(p, n):
        key = (tuple(np.round(p, 2)), tuple(np.round(n, 1)))
        if key in cache: return cache[key]
        t = np.array((0, 1, 0.)) if abs(n[1]) < .9 else np.array((1., 0, 0)); u = np.cross(n, t); u /= np.linalg.norm(u); v = np.cross(n, u); D = L[:, :1]*u+L[:, 1:2]*v+L[:, 2:]*n; o = Vector(p+n*.05); occ = 0.
        for d in D:
            h = tree.ray_cast(o, Vector(d), reach)
            if h[0] is not None: occ += (1-h[3]/reach)**.8
        cache[key] = r = max(floor, 1-occ/rays*.95); return r
    for sf, col, tri in corners:
        S = out.setdefault(sf, {'k': {}, 'p': [], 'n': [], 'c': [], 'a': [], 'i': []})
        if col not in palix: palix[col] = len(pal); pal.append(col)
        for p, n in tri:
            key = (tuple(np.round(p, 3)), tuple(np.round(n, 2)), col); j = S['k'].get(key)
            if j is None:
                j = S['k'][key] = len(S['p']); S['p'].append(p); S['n'].append(n); S['c'].append(palix[col]); S['a'].append(1. if sf in ('glass', 'lit', 'lamp', 'beacon') else ao(p, n))
            S['i'].append(j)
    return out, pal

def pack(out, pal):
    """Quantise to 16-bit positions, 8-bit normals/colour/AO; base64 for a file:// safe script."""
    P = np.concatenate([np.array(S['p']) for S in out.values()]); lo, hi = P.min(0), P.max(0); sp = np.maximum(hi-lo, 1e-6); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    parts = {}
    for sf, S in out.items():
        p = np.round((np.array(S['p'])-lo)/sp*65535).astype('<u2'); idx = np.array(S['i']); idx = idx.astype('<u2' if len(S['p']) < 65536 else '<u4')
        parts[sf] = {'n': len(S['p']), 't': len(S['i'])//3, 'p': b64(p), 'q': b64(np.round(np.array(S['n'])*127).astype('i1')), 'c': b64(np.array(S['c'], 'u1')), 'a': b64(np.round(np.array(S['a'])*255).astype('u1')), 'i': b64(idx)}
    return {'lo': [round(float(v), 4) for v in lo], 'sp': [round(float(v), 4) for v in sp], 'pal': pal, 'parts': parts}
