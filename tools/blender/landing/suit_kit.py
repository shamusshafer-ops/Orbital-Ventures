"""The astronaut outside (OV-P4d-3), second suit: made after the owner's reference (Astronaut_EVA_Suit_Reference-1.pptx, 2026-12-30).
blender -b --factory-startup -P suit_kit.py -- <out folder> [preview] [draft]
Writes assets/suit-kit.js itself (no pack_kit.py). Needs lander.py and lander_kit.py beside it. `preview` also draws pictures, `draft` bakes small and writes the kit to the out folder only.
In metres. Facing x, y to the left, z up (in the game: facing x, y up, z to the right). Each piece has its joint at the origin: limbs hang down from it, the helmet and torso stand on it.
Every piece is made twice: `lo` is what the game draws, `hi` has the quilting, seams and screws, and is baked onto one sheet (colour with shade, and a normal map).
The right arm and leg are the left ones mirrored. `elbow` and `knee` are the ribbed joints, which src/walk.js bends. `cap` closes the port on the chest, `coupling` is what the hose hangs on.
Joints from the hips are in J below. Keep WALK_JOINTS and WALK_PORT in src/walk.js equal to these."""
import os, sys, math, base64, struct, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = open(os.path.join(HERE, 'lander_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
NECK, SHO, HIP, ELB, KNE = .49, (.185, .40), (.098, -.06), .267, .425      # neck height; shoulder and hip (to the side, up); upper arm and thigh length
def mat(n, c, r, m):
    a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c+(1,); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; M[n] = a; MATS.append((n, c, r, m))
for q in (('suit', (.72, .69, .64), .7, 0), ('shade', (.30, .31, .33), .7, 0), ('visor', (1., .62, .16), .06, 1), ('accent', (.022, .08, .28), .7, 0), ('lamp', (.95, .95, .85), .3, 0),
          ('cloth', (.74, .71, .66), .92, 0), ('leather', (.74, .71, .66), .72, 0), ('shell', (.72, .69, .63), .55, 0), ('plate', (.30, .31, .335), .62, 0), ('rubber', (.075, .078, .084), .72, 0), ('strap', (.17, .175, .19), .85, 0), ('metal', (.60, .60, .61), .34, .9), ('blue', (.022, .085, .30), .8, 0), ('orange', (.70, .17, .008), .8, 0), ('tread', (.065, .068, .073), .85, 0), ('screen', (.012, .013, .016), .2, 0)): mat(*q)
SHEET = ['cloth', 'leather', 'shell', 'plate', 'rubber', 'strap', 'metal', 'blue', 'orange', 'tread', 'screen']   # these take their colour from the sheet
Z = (0, 0, 1); PI = math.pi; COARSE = .45 if 'draft' in A else 1; import time; T0 = time.time(); clock = lambda t: print('%5.0f s  %s' % (time.time()-T0, t), flush=True)

# ---------- tools ----------
ITEMS = {}                                                                  # piece: [(lo, hi, how its uv is made)]
def put(lo, hi, uv='smart'): ITEMS.setdefault(PART, []).append((lo, hi, uv))
def mesh(P, F, m, smooth=True, uv=None, seam=None):
    P = np.asarray(P, np.float32); F = np.asarray(F, np.int32); k = F.shape[1]; me = bpy.data.meshes.new('s'); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.full(len(F), smooth)); me.materials.append(M[m])
    if uv is not None: me.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    if seam is not None: me.attributes.new('seam', 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(seam, np.float32).ravel())
    me.validate(); o = bpy.data.objects.new('s', me); C.objects.link(o); return o
def noise(P, f, seed=0):                                                    # smooth noise, -1 to 1
    q = np.asarray(P)*np.asarray(f)+seed*17.31+100; i = np.floor(q).astype(np.int64); t = q-i; t = t*t*t*(t*(t*6-15)+10); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = ((i[..., 0]+dx)*73856093 ^ (i[..., 1]+dy)*19349663 ^ (i[..., 2]+dz)*83492791 ^ seed*2654435) & 0x7fffffff; h = (h*1103515245+12345) & 0x7fffffff; h = ((h >> 7)*48271) & 0xffff
                out = out+(h/32767.5-1)*(t[..., 0] if dx else 1-t[..., 0])*(t[..., 1] if dy else 1-t[..., 1])*(t[..., 2] if dz else 1-t[..., 2])
    return out
def curve(R, v):                                                            # rows of figures, smooth in between
    R = np.asarray(R, float); d = np.linalg.norm(np.diff(R[:, :3], axis=0), axis=1)+.35*np.linalg.norm(np.diff(R[:, 3:], axis=0), axis=1)+1e-9; s = np.concatenate([[0], np.cumsum(d)]); L = s[-1]; x = np.asarray(v)*L; k = np.clip(np.searchsorted(s, x, 'right')-1, 0, len(d)-1); h = d[k][:, None]; t = ((x-s[k])/d[k])[:, None]; g = np.diff(R, axis=0)/d[:, None]; T = np.zeros_like(R); T[0], T[-1] = g[0], g[-1]
    for i in range(1, len(R)-1): a, b = g[i-1], g[i]; T[i] = np.where(a*b > 0, 2*a*b/np.where(a+b == 0, 1, a+b), 0) if len(R) > 2 else 0; T[i, :3] = (a[:3]*d[i]+b[:3]*d[i-1])/(d[i]+d[i-1])
    return (2*t**3-3*t**2+1)*R[k]+(t**3-2*t**2+t)*h*T[k]+(-2*t**3+3*t**2)*R[k+1]+(t**3-t**2)*h*T[k+1], L
def grid(P, closed, m, U=None, W=None, seam=None, out=None):                # rows of points to a mesh; `out`: which way is outside
    nv, nu = P.shape[:2]; j, i = np.meshgrid(np.arange(nv-1), np.arange(nu if closed else nu-1), indexing='ij'); i2 = (i+1) % nu; F = np.stack([j*nu+i, j*nu+i2, (j+1)*nu+i2, (j+1)*nu+i], -1).reshape(-1, 4)
    a, b, c, d = (P.reshape(-1, 3)[F[:, q]] for q in range(4)); n = np.cross(c-a, d-b); flip = (n*((a+c)/2-(out.reshape(-1, 3)[F[:, 0]] if out is not None else P.reshape(-1, 3).mean(0)))).sum() < 0; uv = None
    if U is not None: iu = (i+1).reshape(-1); i0 = i.reshape(-1); j0 = j.reshape(-1); uv = np.stack([np.stack([U[q], W[r]], -1) for q, r in ((i0, j0), (iu, j0), (iu, j0+1), (i0, j0+1))], 1)
    if flip: F = F[:, ::-1]; uv = uv[:, ::-1] if uv is not None else None
    return mesh(P.reshape(-1, 3), F, m, True, uv, seam)
def sweep(R, m, lo=(32, 16), hi=(200, 120), wear=None, sup=2., ref=(1, 0, 0), only=None, flat=None):
    """A body along a line: rows of (x, y, z, r along ref, r across). `wear(P, u, v, L, r)` gives (big folds, fine relief, seams)."""
    def make(n, k, fine):
        v = np.linspace(0, 1, k); X, L = curve(R, v); T = np.gradient(X[:, :3], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]+1e-12; e1 = np.asarray(ref, float)-T*(T@np.asarray(ref, float))[:, None]; e1 /= np.linalg.norm(e1, axis=1)[:, None]; e2 = np.cross(T, e1); u = np.arange(n)/n; c, s = np.cos(2*PI*u), np.sin(2*PI*u); cc, ss = np.sign(c)*abs(c)**(2/sup), np.sign(s)*abs(s)**(2/sup)
        O = np.repeat(X[:, None, :3], n, 1); D = (X[:, 3, None]*cc)[..., None]*e1[:, None]+(X[:, 4, None]*ss)[..., None]*e2[:, None]; P = O+D; seam = None
        if flat: P = flat(P)
        if wear:
            du = np.roll(P, -1, 1)-np.roll(P, 1, 1); dv = np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=-1)[..., None]+1e-12; N *= np.where((N*D).sum(-1).sum() < 0, -1, 1); r = (X[:, 3]+X[:, 4])/2; UU, VV = np.meshgrid(u, v); big, small, seam = wear(P, UU, VV, L, r[:, None]); P = P+N*(big+(small if fine else 0))[..., None]
        rr = float((X[:, 3]+X[:, 4]).mean()/2); return grid(P, True, m, np.arange(n+1)/n*2*PI*rr, v*L, seam, O)
    a = make(*lo, False) if only != 'hi' else None; b = make(max(24, int(hi[0]*COARSE)), max(12, int(hi[1]*COARSE)), True) if only != 'lo' else None; put(a, b, 'grid'); return a, b
def line(d, w): return np.exp(-(d/w)**2)
def quilt(cell=.050, amp=.0036, fold=.0045, seams=(), hems=(), seed=0, zf=30, twist=0):
    """Cloth sewn in diamonds. seams: angles 0-1 round the body with a seam along it; hems: 0-1 along it."""
    def wear(P, u, v, L, r):
        R0 = float(np.mean(r)); k = max(4, round(2*PI*R0/(cell*1.25))); w1 = noise(P, 14, seed+1)*.30; w2 = noise(P, 14, seed+2)*.30; a = k*u+v*L/cell+w1; b = k*u-v*L/cell+w2; da, db = (np.abs(q-np.round(q)) for q in (a, b)); puff = (1-np.exp(-da/.13))*(1-np.exp(-db/.13)); st = np.maximum(line(da, .035), line(db, .035))
        cr = noise(P, (16, 16, zf), seed+3); cr2 = 1-np.abs(noise(P, (22, 22, zf*1.7), seed+4))*2; big = fold*cr; small = amp*(puff-.55)+.0016*cr2+.0007*noise(P, 130, seed+5)+.0003*noise(P, 420, seed+6); seam = .45*st
        for s in seams: d = np.abs((u-s+.5) % 1-.5)*2*PI*r; d = np.abs(d-.0045); small = small*np.clip(d/.010, .35, 1)-.0018*line(d, .0014); seam = np.maximum(seam, line(d, .0014))
        for h in hems: d = np.abs(np.abs(v-h)*L-.004); small = small*np.clip(d/.010, .35, 1)-.0018*line(d, .0014); seam = np.maximum(seam, line(d, .0014))
        e = np.clip(np.minimum(v, 1-v)*L/.02, 0, 1); return big*e, small*e, seam
    return wear
def plain(amp=.0006, seed=0, f=60): return lambda P, u, v, L, r: (0*u, amp*noise(P, f, seed)+amp*.5*noise(P, f*4, seed+1), 0*u)
def tidy(o, w=0, seg=1):                                                    # bevel, smooth, and the normals of the large faces
    for p in o.data.polygons: p.use_smooth = True
    if w: b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(25)
    n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = False; n.weight = 100; return bake(o)
def bake(o):                                                                # modifiers and place into the mesh
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); q = bpy.data.objects.new('s', me); C.objects.link(q); bpy.data.objects.remove(o); return q
def loose(o):                                                               # the old helpers file things under PARTS; take it back
    PARTS[PART].remove(o); return o
def both(make, bev=.004, only=None, uv='smart'):                            # a hard piece, made twice
    lo = tidy(loose(make()), bev, 1) if only != 'hi' else None; hi = tidy(loose(make()), bev, 3) if only != 'lo' else None; put(lo, hi, uv)
def turn(o, q, at): o.matrix_world = __import__('mathutils').Matrix.LocRotScale(V(at), q, None) @ o.matrix_world; return o
def look(d, up=Z):                                                          # x of a thing towards d, z as near up as it goes
    x = V(d).normalized(); y = V(up).cross(x).normalized(); z = x.cross(y); return __import__('mathutils').Matrix((x, y, z)).transposed().to_quaternion()
def hbox(at, s, m, d=(1, 0, 0), bev=.004, only=None): both(lambda: turn(box((0, 0, 0), s, m, bev=0), look(d), at), bev, only)
def disc(at, d, prof, m, n=28, only=None): lo = tidy(loose(lathe(prof, at, d, m, n))) if only != 'hi' else None; hi = tidy(loose(lathe(prof, at, d, m, n*2))) if only != 'lo' else None; put(lo, hi)
def screw(at, d, r=.0042):                                                  # only in the relief
    d = V(d).normalized(); at = V(at); disc(at, d, [(r*1.35, -.002), (r*1.35, .0004), (r, .0007), (r, .0022), (r*.8, .0028), (r*.42, .0028), (r*.40, .0008), (0, .0008)], 'metal', 14, 'hi')
def tube(pts, r, m, n=8, k=None, ref=(1, 0, 0), wear=None, hi=None, only=None): sweep([(*p, r, r) for p in pts], m, (n, k or len(pts)*3), hi or (n*3, (k or len(pts)*3)*3), wear, ref=ref, only=only)
def hoop(z, rx, ry, w, h, m, at=(0, 0), n=40, q=None):                      # a rolled band round a limb, standing out by w
    def make(n, k):
        t = np.linspace(-1, 1, k)*PI/2; a = np.arange(n)/n*2*PI; o = w*np.cos(t)**.6*1.0; o[0] = o[-1] = -.004; zz = z+np.sin(t)*h/2; P = np.stack([np.stack([at[0]+(rx+oo)*np.cos(a), at[1]+(ry+oo)*np.sin(a), np.full(n, hh)], -1) for oo, hh in zip(o, zz)]); O = np.stack([np.stack([np.full(n, at[0]), np.full(n, at[1]), np.full(n, hh)], -1) for hh in zz]); return grid(P, True, m, np.arange(n+1)/n*2*PI*(rx+ry)/2, np.linspace(0, h+w, k), None, O)
    put(make(n, 7), make(n*3, 21), 'grid')
def weld(m, build, voxel, tris, relax=4, colour=None):                      # several bodies grown into one; the old `ITEMS` of build() are used up
    keep_ = ITEMS.get(PART, []); ITEMS[PART] = []; build(); got = [h for l, h, _ in ITEMS[PART]]; [bpy.data.objects.remove(l) for l, h, _ in ITEMS[PART] if l]; ITEMS[PART] = keep_
    for o in got: b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.holes_fill(b, edges=b.edges, sides=0); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free()          # it only works on closed bodies
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in got]; o = got[0]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = relax; hi = bake(o); hi.data.materials.clear(); hi.data.materials.append(M[m]); lo = hi.copy(); lo.data = hi.data.copy(); C.objects.link(lo); lo.data.calc_loop_triangles(); d = lo.modifiers.new('d', 'DECIMATE'); d.ratio = tris/len(lo.data.loop_triangles); put(bake(lo), hi); return hi

# ---------- the torso ----------
TOR = [(-.02, 0, -.185, .012, .020), (-.02, 0, -.170, .070, .075), (-.018, 0, -.135, .104, .135), (-.015, 0, -.08, .116, .166), (-.010, 0, -.02, .117, .170), (-.004, 0, .048, .112, .157), (0, 0, .11, .114, .154), (0, 0, .19, .121, .158), (0, 0, .28, .127, .163), (0, 0, .345, .124, .168), (-.004, 0, .395, .114, .182), (-.007, 0, .428, .103, .180), (-.010, 0, .452, .091, .150), (-.012, 0, .470, .083, .108), (-.012, 0, .488, .080, .084)]
def skin(a, z, off=0):                                                      # the point of the torso at an angle (0 ahead, 90 left) and a height, and the way out there
    zs = [t[2] for t in TOR]; f = lambda z: [np.interp(z, zs, [t[i] for t in TOR]) for i in (0, 3, 4)]; cx, rx, ry = f(z); e = 2/2.25; t = math.radians(a); c, s = math.cos(t), math.sin(t); q = lambda r1, r2, x: V((x+r1*math.copysign(abs(c)**e, c), r2*math.copysign(abs(s)**e, s), z)); p = q(rx, ry, cx); n = V((c/max(rx, .01), s/max(ry, .01), 0)).normalized(); return p+n*off, n
def patch(a0, a1, z0, z1, off, thick, m, lo=(28, 10), hi=(180, 90)):        # a plate lying on the torso between two edges, z0(a) and z1(a)
    def make(na, nz, sm):
        A_ = np.linspace(a0, a1, na); t = np.linspace(0, 1, nz); P = np.array([[tuple(skin(a, z0(a)+(z1(a)-z0(a))*k, off)[0]) for a in A_] for k in t]); return P, grid(P, False, m, np.arange(na)/na*.4, t*.25, None, np.repeat(np.array([[[0, 0, z0(0)+(z1(0)-z0(0))*k]] for k in t]), na, 1))
    for (na, nz), w in ((lo, 'lo'), (hi, 'hi')):
        P, o = make(na, nz, w); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick; s.offset = -1; b = o.modifiers.new('b', 'BEVEL'); b.width = .0025; b.segments = 1 if w == 'lo' else 3; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); o = bake(o); put(*((o, None) if w == 'lo' else (None, o)))
def onto(a, z, off): p, n = skin(a, z, off); return p, n

part('torso')
sweep(TOR, 'cloth', (56, 44), (900, 620), quilt(.052, seams=(0.0, .078, .922, .25, .75), seed=3), 2.25)
hoop(.048, .1175, .163, .007, .013, 'orange', (-.004, 0), 56)
B0 = lambda a: float(np.interp(abs(a), (0, 26, 36, 46, 58, 72, 84, 100, 125), (.205, .205, .185, .130, .118, .130, .150, .150, .150)))
B1 = lambda a: float(np.interp(abs(a), (0, 28, 42, 52, 64, 80, 100, 125), (.452, .448, .425, .385, .325, .285, .270, .270)))
patch(-125, 125, B0, B1, .0125, .012, 'plate', (64, 10), (420, 160))
G0 = [(a, float(np.interp(a, (24, 34, 50, 66, 84, 110), (.345, .325, .275, .225, .190, .185)))) for a in range(24, 112, 4)]
for s in (-1, 1):
    tube([tuple(onto(s*a, z, .0135)[0]) for a, z in G0], .0034, 'rubber', 6, 22, ref=(0, 0, 1))                                                          # the edge of the vest
    for a, z in ((31, .218), (74, .145), (74, .20), (40, .37), (56, .31)): p, n = onto(s*a, z, .013); screw(p, n)
# the plate over the breastbone
both(lambda: hull([tuple(onto(a, z, o)[0]) for a, z, o in [(q*w, z, .010) for q in (-1, 1) for w, z in ((19, .345), (17, .395), (13, .432))]+[(q*w, z, .024) for q in (-1, 1) for w, z in ((16, .350), (14, .392), (10, .425))]+[(0, .35, .024), (0, .425, .024)]], 'plate', 0), .002)
# straps over the shoulders, with a buckle each
for s in (-1, 1):
    way = [tuple(onto(s*a, z, .017)[0]) for a, z in ((26.5, .366), (25.5, .392), (28, .420), (36, .444))]+[(.036, s*.108, .476), (-.015, s*.112, .482), (-.070, s*.108, .466), (-.125, s*.098, .40)]
    sweep([(*p, .0075, .0235) for p in way], 'plate', (14, 22), (80, 130), plain(.0004), 4., ref=(.35, 0, 1)); sweep([(p[0]+.0035*(p[0] > .05), p[1], p[2]+.0045, .0062, .0165) for p in way[:6]], 'strap', (10, 16), (60, 110), plain(.0005), 4., ref=(.35, 0, 1))
    for p, d in ((tuple(onto(s*25.5, .388, .021)[0]), (.90, s*.16, .36)), ((.052, s*.1055, .474), (.42, 0, .9))):
        q = look(d, (0, 0, 1) if d[0] > .6 else (-1, 0, .3)); up = q @ V((0, 0, 1)); sd = q @ V((0, 1, 0)); f = V(p)+q @ V((.007, 0, 0))
        for e in (-1, 1): hbox(tuple(f+up*e*.013), (.007, .058, .006), 'plate', d, .0015); both(lambda: turn(box((0, 0, 0), (.007, .006, .032), 'plate', bev=0), q, tuple(f+sd*e*.026)), .0015)
        both(lambda: rod(tuple(f-sd*.026), tuple(f+sd*.026), .0032, 'metal', 8), 0)
# the ring of the neck
disc((-.012, 0, .468), Z, [(.080, -.012), (.099, -.010), (.101, -.004), (.101, .014), (.098, .018), (.090, .020), (.088, .026), (.074, .026)], 'plate', 44)
for i in range(12): a = 2*PI*(i+.5)/12; screw((-.012+.101*math.cos(a), .101*math.sin(a), .473), (math.cos(a), math.sin(a), 0), .0045)
# the box with the controls
BX, BZ = .150, .288; f = BX+.022
hbox((.132, 0, BZ), (.030, .150, .132), 'plate', bev=.004); hbox((BX, 0, BZ), (.044, .162, .143), 'shell', bev=.007); hbox((f+.001, 0, BZ), (.006, .142, .123), 'shell', bev=.003)
for s in (-1, 1):
    hbox((BX-.002, s*.086, BZ+.004), (.026, .014, .060), 'shell', bev=.003)
    for z in (-.055, .055): both(lambda: rod((BX-.004, s*.083, BZ+z-.006), (BX-.004, s*.083, BZ+z+.006), .005, 'metal', 10), 0); screw((f+.004, s*.064, BZ+z), (1, 0, 0), .0042)
for z in (-.018, .026): screw((BX+.012, .086, BZ+z), (1, 0, 0), .0028); screw((BX+.012, -.086, BZ+z), (1, 0, 0), .0028)
hbox((f+.004, .036, BZ+.028), (.006, .044, .044), 'shell', bev=.002); hbox((f+.0065, .036, BZ+.028), (.004, .034, .034), 'screen', bev=.0015)
for y in (.026, .046): hbox((f+.006, y, BZ-.007), (.008, .015, .014), 'plate', bev=.002)
for y, r in ((-.044, .0125), (.004, .0115), (.046, .0125)): disc((f+.003, y, BZ-.038), (1, 0, 0), [(r*1.35, 0), (r*1.35, .003), (r*1.05, .004), (r, .012), (r*.9, .0145), (0, .0145)], 'metal', 20)
tube([(f+.0050, -.062, BZ+.040), (f+.0050, -.004, BZ+.040), (f+.0050, .003, BZ+.030), (f+.0050, .003, BZ-.018), (f+.0050, -.062, BZ-.020)], .0011, 'strap', 6, 40, ref=(0, .3, 1), only='hi')
for y in (-.05, .05): hbox((BX, y, BZ+.074), (.018, .012, .010), 'shell', bev=.002)
# the port
PP, PN = onto(52, .172, .012); PN = (PN+V((.55, 0, -.10))).normalized(); PP = PP+PN*.001
disc(PP, PN, [(.036, -.016), (.041, -.010), (.041, .004), (.039, .0065), (.031, .0065), (.031, .002), (0, .002)], 'blue', 36)
PQ = look(PN)
for i in range(8): a = 2*PI*i/8; screw(PP+PQ @ V((.0066, .0355*math.cos(a), .0355*math.sin(a))), PN, .0026)

def knurl(at, d, r, h, m='metal', n=36, deep=.0011, teeth=46):              # a ring with teeth to grip
    disc(at, d, [(r-.004, 0), (r, .002), (r, h-.002), (r-.004, h)], m, n, 'lo'); q = look(d); a = np.arange(teeth*8)/(teeth*8)*2*PI; hs = np.linspace(0, h, 40); O = np.array([[tuple(V(at)+q @ V((x, 0, 0)))]*len(a) for x in hs]); rr = lambda x: r-.004*max(0, 1-min(x, h-x)/.002)
    P = np.array([[tuple(V(at)+q @ V((x, (rr(x)+(deep*math.sin(t*teeth+x*900)*math.sin(t*teeth-x*900) if .003 < x < h-.003 else 0))*math.cos(t), (rr(x)+(deep*math.sin(t*teeth+x*900)*math.sin(t*teeth-x*900) if .003 < x < h-.003 else 0))*math.sin(t)))) for t in a] for x in hs]); put(None, grid(P, True, m, None, None, None, O))
part('cap'); knurl(PP+PN*.003, PN, .030, .016); disc(PP+PN*.014, PN, [(.0285, 0), (.0285, .004), (.0265, .0055), (.0258, .0045), (0, .0045)], 'metal', 32); disc(PP+PN*.018, PN, [(.0255, -.002), (.0250, .0018), (.023, .0026), (0, .0026)], 'rubber', 32)
part('coupling'); knurl(PP+PN*.003, PN, .0305, .020); disc(PP+PN*.022, PN, [(.029, -.002), (.029, .002), (.027, .003), (0, .003)], 'metal', 32); disc(PP+PN*.024, PN, [(.0245, 0), (.0245, .005), (.022, .006), (0, .006)], 'blue', 28); disc(PP+PN*.029, PN, [(.0225, 0), (.0225, .009), (.020, .010), (0, .010)], 'metal', 28)
DN = V((.10, .16, -1)).normalized(); e0 = PP+PN*.036; e2 = PP+PN*.070+DN*.042; mid = PP+PN*.070; bend = [e0]+[e0*(1-t)**2+mid*2*t*(1-t)+e2*t*t for t in (.2, .4, .6, .8)]+[e2]
tube([tuple(p) for p in bend], .0185, 'metal', 18, 14, ref=(0, 1, 0)); disc(e2, DN, [(.018, -.004), (.0215, -.003), (.0215, .008), (.018, .010)], 'metal', 26)
rib = lambda n, d: (lambda P, u, v, L, r: (d*(np.abs(np.sin(PI*v*n))**.7-.5), 0*u, .5*line(np.sin(PI*v*n), .15)))
e3 = e2+DN*.075+V((.004, .006, 0)); sweep([(*(e2+DN*.006), .0225, .0225), (*(e2+DN*.04), .0235, .0235), (*e3, .0235, .0235)], 'rubber', (20, 43), (90, 260), rib(7, .005), ref=(0, 1, 0)); disc(e3, DN, [(.0225, -.004), (.0245, -.003), (.0245, .009), (.021, .011), (.012, .011)], 'metal', 26)
PORT = [round(c, 3) for c in e3+DN*.008]; PORTD = [round(c, 3) for c in DN]

# ---------- the helmet ----------
part('helmet'); HC, HR = np.array((-.012, 0, .143)), np.array((.150, .1275, .145)); AX = np.array((math.cos(-.07), 0, math.sin(-.07))); SD = np.array((0, 1., 0)); UP = np.cross(AX, SD)
def gap(t): c, s = np.cos(t), np.sin(t); w = np.where(s > 0, 56., 57.); q = (np.abs(c/66)**2.3+np.abs(s/w)**2.3)**(-1/2.3); return np.radians(q)
def egg(t, f, off=0): d = np.cos(f)[..., None]*AX+np.sin(f)[..., None]*(np.cos(t)[..., None]*SD+np.sin(t)[..., None]*UP); n = d/HR; n /= np.linalg.norm(n, axis=-1)[..., None]; return HC+HR*d+n*np.asarray(off)[..., None]
def bowl(n, k, fine):
    t, w = np.meshgrid(np.arange(n)/n*2*PI, np.linspace(0, 1, k)); f = gap(t)+(PI-gap(t)-.001)*w; deg = np.degrees(f-gap(t)); st = lambda a, b=1.2: 1/(1+np.exp(np.clip((deg-a)/b*4, -50, 50))); off = .0035*st(20)+.0025*st(5, .8); seam = 0*t; P = egg(t, f)
    if fine:
        for a in (52, 78): g = line(deg-a, .9); off = off-.0011*g; seam = np.maximum(seam, .6*g)
        for q in (PI*.5,): g = line(np.abs((t-q+PI) % (2*PI)-PI)*np.sin(f)*.14, .0014)*(1-st(21)); off = off-.0011*g; seam = np.maximum(seam, .6*g)
        off = off+.0005*noise(P, 45, 9)+.00025*noise(P, 200, 8); seam = np.maximum(seam, .7*line(deg-20.6, .7))
    return grid(egg(t, f, off), True, 'shell', None, None, seam, np.broadcast_to(HC, P.shape))
put(bowl(64, 34, False), bowl(int(900*COARSE), int(560*COARSE), True))
def rim(n, k, r, off, m, back=0):
    a = np.arange(n)/n*2*PI; c = egg(a, gap(a)+back, off); o = np.broadcast_to(c.mean(0), c.shape); T = np.roll(c, -1, 0)-np.roll(c, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; e = c-o; e -= T*(e*T).sum(1)[:, None]; e /= np.linalg.norm(e, axis=1)[:, None]; g = np.cross(T, e); h = np.arange(k)/k*2*PI; P = c[None]+r*(np.cos(h)[:, None, None]*e[None]+np.sin(h)[:, None, None]*g[None]); P = np.concatenate([P, P[:1]]); return grid(P, True, m, np.arange(n+1)/n*.7, np.linspace(0, 2*PI*r, k+1), None, np.repeat(c[None], k+1, 0))
put(rim(72, 8, .0062, .002, 'shell'), rim(300, 24, .0062, .002, 'shell'), 'grid'); put(rim(72, 6, .0035, .0035, 'rubber', -.055), rim(300, 18, .0035, .0035, 'rubber', -.055), 'grid')
def glass(n, k):
    a = np.arange(n)/n*2*PI; c = egg(a, gap(a)-.03, -.002); o = c.mean(0); w = np.linspace(.001, 1, k)*PI/2; P = np.array([o+(c-o)*math.sin(q)+AX*.088*math.cos(q) for q in w]); return grid(P, True, 'visor', None, None, None, np.broadcast_to(o-AX*.1, P.shape))
VIS = glass(72, 26)
for s in (-1, 1):                                                           # at the ears
    d = (0.10, s, .03); hbox((-.004, s*.1265, .150), (.020, .052, .088), 'shell', d, .005); hbox((-.004+.002, s*.1375, .158), (.004, .024, .042), 'plate', d, .002); disc((-.002, s*.137, .120), d, [(.007, 0), (.007, .002), (.0045, .003), (0, .003)], 'metal', 12)
    for z in (.148, .170): disc((-.0015, s*.1395, z), d, [(.004, 0), (.004, .0015), (0, .002)], 'metal', 10, 'hi')
    q = egg(np.array(0. if s > 0 else PI)-s*.62, gap(np.array(-.62 if s > 0 else PI+.62))+.30, .003); nn = (q-HC)/HR**2; disc(tuple(q), tuple(nn), [(.011, -.003), (.011, .002), (.009, .004), (.0065, .004), (.006, .003), (0, .003)], 'metal', 18)
    hbox((-.150, s*.055, .150), (.016, .020, .034), 'plate', (-1, s*.35, 0), .003)
disc((-.012, 0, 0), Z, [(.070, -.030), (.086, -.028), (.090, -.018), (.084, -.010), (.091, -.002), (.092, .006), (.086, .014), (.095, .022), (.097, .034), (.090, .050)], 'rubber', 44); disc((-.012, 0, .030), Z, [(.092, -.006), (.106, -.004), (.108, .004), (.108, .012), (.104, .020), (.09, .024)], 'shell', 44)
hbox((.095, 0, .043), (.012, .050, .012), 'shell', (1, 0, -.2), .003)

# ---------- arms and legs: the left ones ----------
part('arm_l')
sweep([(0, -.026, .054, .008, .008), (0, -.022, .049, .042, .034), (0, -.010, .031, .069, .058), (0, 0, 0, .079, .071), (0, 0, -.05, .078, .069), (0, 0, -.11, .073, .064), (0, 0, -.17, .069, .061), (0, 0, -.222, .068, .060), (0, 0, -.232, .058, .050)], 'cloth', (40, 30), (560, 460), quilt(.046, seams=(.25, .75), hems=(.50, .90), seed=21), 2.1)
sweep([(0, 0, -.090, .0660, .0570), (0, 0, -.096, .0790, .0702), (0, 0, -.112, .0782, .0693), (0, 0, -.128, .0768, .0678), (0, 0, -.134, .0640, .0550)], 'blue', (40, 9), (400, 70), lambda P, u, v, L, r: (.0045*noise(P, (16, 16, 30), 24)*.9, .0004*noise(P, 260, 5), .7*np.maximum(line((v-.22)*L, .0012), line((v-.78)*L, .0012))))
hoop(-.222, .066, .058, .005, .014, 'cloth')
part('fore_l')
sweep([(0, 0, -.034, .055, .048), (0, 0, -.044, .066, .058), (0, 0, -.075, .069, .061), (0, 0, -.12, .066, .058), (0, 0, -.165, .058, .051), (0, 0, -.196, .052, .046), (0, 0, -.203, .044, .038)], 'cloth', (40, 24), (520, 380), quilt(.044, seams=(.25, .75), hems=(.10, .86), seed=33), 2.1)
hoop(-.044, .063, .055, .005, .014, 'cloth'); hoop(-.200, .049, .043, .006, .010, 'orange')
sweep([(0, 0, -.198, .044, .036), (0, 0, -.222, .044, .034)], 'rubber', (32, 13), (160, 80), rib(3, .005))
def crease(places, deep=.0016): return lambda P, u, v, L, r: (0*u, sum(-deep*line((v-a)*L, .0016)+deep*.5*line((v-a)*L-.004, .003) for a in places)+.0004*noise(P, 180, 4), 0*u)
def hand():
    sweep([(0, 0, -.214, .040, .029), (0, 0, -.224, .046, .033), (0, 0, -.245, .046, .030), (.001, .001, -.275, .049, .0255), (.001, .001, -.305, .049, .0225), (0, 0, -.324, .043, .017), (0, 0, -.330, .020, .008)], 'leather', (24, 14), (260, 220), plain(.0005, 7, 90), 2.5)
    for x, L, w in ((-.0365, .068, .0118), (-.0125, .084, .0130), (.0125, .088, .0134), (.037, .079, .0130)):
        a = V((x, 0, -.312)); b = a+V((x*.05, -.003, -L*.42)); c = b+V((x*.03, -.013, -L*.34)); d = c+V((0, -.018, -L*.24)); sweep([(*a, w, w), (*b, w, w), (*c, w*.97, w*.97), (*d, w*.80, w*.80), (*(d+V((0, -.004, -.004))), .003, .003)], 'leather', (12, 14), (110, 200), crease((.40, .45, .70, .75)), 2.1)
    a = V((.034, -.004, -.246)); b = V((.064, -.010, -.272)); c = V((.078, -.019, -.302)); d = V((.078, -.029, -.328)); sweep([(*a, .017, .017), (*b, .0165, .0165), (*c, .0145, .0145), (*d, .0115, .0115), (*(d+V((0, -.003, -.004))), .003, .003)], 'leather', (12, 14), (110, 200), crease((.55, .60, .80)), 2.1, ref=(0, 1, 0))
    for i in range(4): z = -.240-.0175*i; sweep([(-.036, .0300-.0020*i, z, .004, .002), (-.033, .0300-.0020*i, z, .0066, .0048), (0, .0322-.0024*i, z-.002, .0072, .0052), (.033, .0300-.0020*i, z, .0066, .0048), (.036, .0300-.0020*i, z, .004, .002)], 'leather', (8, 8), (60, 90), None, 2.6, ref=(0, 0, 1))
weld('leather', hand, .0013, 3200, 2); hoop(-.224, .0455, .0325, .0035, .008, 'leather', (0, 0), 32)
part('elbow'); BEL = lambda k, n, h: sweep([(0, 0, h, *k[0]), (0, 0, 0, *k[1]), (0, 0, -h, *k[2])], 'rubber', (36, n*6+1), (200, n*40), rib(n, .0065)); BEL(((.061, .053), (.062, .054), (.061, .053)), 6, .052)
part('knee'); BEL(((.070, .063), (.072, .065), (.070, .063)), 7, .064)

part('thigh_l')
sweep([(-.006, -.010, .074, .010, .010), (-.006, -.010, .066, .050, .042), (-.006, -.006, .040, .084, .070), (-.004, 0, -.004, .099, .087), (0, 0, -.06, .102, .092), (0, 0, -.14, .097, .087), (0, 0, -.24, .089, .081), (0, 0, -.33, .081, .074), (0, 0, -.372, .078, .072), (0, 0, -.384, .066, .060)], 'cloth', (44, 36), (660, 640), quilt(.054, seams=(.25, .75, 0.), hems=(.88,), seed=41), 2.1)
hoop(-.372, .076, .070, .005, .015, 'cloth')
def pocket():
    d = (.16, 1, .035); q = look(d); at = V((.012, .083, -.175))
    both(lambda: turn(box((0, 0, 0), (.036, .108, .185), 'cloth', bev=0), q, tuple(at)), .010); both(lambda: turn(box((0, 0, 0), (.044, .118, .058), 'cloth', bev=0), q, tuple(at+q @ V((.001, 0, .072)))), .007)
pocket()
for y in (-.047, .047): d = look((.16, 1, .035)); p = V((.012, .083, -.175))+d @ V((.0232, y*.75, .053)); screw(p, (.16, 1, .035), .004)
def stitch(cx, w, h, x):                                                    # a line of stitches round a pocket face
    q = look((.16, 1, .035)); at = V((.012, .083, -.175)); P = [at+q @ V((x, a*w, cx+b*h)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        a, b = P[i], P[(i+1) % 4]; k = int((b-a).length/.0055)
        for j in range(k): rod_ = (a.lerp(b, (j+.15)/k), a.lerp(b, (j+.8)/k)); put(None, tidy(loose(rod(*map(tuple, rod_), .0009, 'cloth', 5))))
stitch(-.012, .043, .072, .0184); stitch(.072, .050, .022, .0234)

part('shin_l')
sweep([(0, 0, -.044, .062, .056), (0, 0, -.056, .076, .069), (-.006, 0, -.10, .082, .074), (-.012, 0, -.17, .085, .075), (-.018, 0, -.25, .078, .070), (-.021, 0, -.31, .070, .064), (-.021, 0, -.37, .067, .061), (-.018, 0, -.412, .063, .057), (-.018, 0, -.432, .054, .048), (-.018, 0, -.46, .046, .040), (-.018, 0, -.50, .040, .034)], 'cloth', (44, 38), (600, 640), quilt(.050, seams=(.25, .75), hems=(.07,), seed=57, zf=36), 2.1)
hoop(-.056, .073, .066, .005, .015, 'cloth')
sweep([(-.0215, 0, -.316, .066, .060), (-.0215, 0, -.320, .0765, .0705), (-.0218, 0, -.334, .0775, .0715), (-.0218, 0, -.348, .0765, .0705), (-.0218, 0, -.352, .066, .060)], 'cloth', (40, 9), (360, 80), lambda P, u, v, L, r: (.003*noise(P, 18, 61), .0004*noise(P, 240, 6), .8*np.maximum(line((v-.30)*L, .0012), line((v-.70)*L, .0012))))
def shoe(P): P = P.copy(); P[..., 2] = np.maximum(P[..., 2], -.548); return P
def boot():
    sweep([(-.018, 0, -.416, .060, .055), (-.018, 0, -.424, .0695, .0635), (-.018, 0, -.445, .0700, .0630), (-.020, 0, -.480, .0730, .0605), (-.023, 0, -.515, .0765, .0590), (-.024, 0, -.545, .0775, .0590)], 'leather', (24, 12), (300, 200), plain(.0005, 71, 80), 2.2)
    sweep([(-.098, 0, -.520, .010, .012), (-.092, 0, -.524, .024, .036), (-.070, 0, -.522, .034, .050), (-.02, 0, -.506, .058, .057), (.018, 0, -.500, .066, .058), (.05, 0, -.504, .060, .060), (.11, 0, -.522, .046, .066), (.17, 0, -.530, .038, .066), (.215, 0, -.535, .030, .052), (.236, 0, -.538, .018, .028), (.241, 0, -.540, .004, .006)], 'leather', (24, 24), (300, 420), plain(.0005, 72, 80), 2.4, ref=(0, 0, 1), flat=shoe)
    sweep([(.112, 0, -.520, .049, .0685), (.118, 0, -.521, .0495, .0695), (.17, 0, -.529, .0405, .0688), (.217, 0, -.534, .032, .054), (.239, 0, -.537, .019, .029), (.244, 0, -.539, .004, .006)], 'leather', (24, 14), (300, 260), plain(.0005, 73, 80), 2.4, ref=(0, 0, 1), flat=shoe)      # the cap over the toes
    sweep([(-.100, 0, -.530, .006, .014), (-.096, 0, -.527, .026, .040), (-.070, 0, -.524, .040, .0555), (-.034, 0, -.520, .046, .0605), (-.030, 0, -.520, .042, .0570)], 'leather', (24, 12), (300, 160), None, 2.4, ref=(0, 0, 1), flat=shoe)                     # and round the heel
    for s in (-1, 1): sweep([(.020, s*.040, -.440, .004, .004), (.036, s*.038, -.452, .007, .012), (.066, s*.033, -.472, .007, .012), (.105, s*.028, -.486, .006, .010), (.116, s*.024, -.490, .003, .004)], 'leather', (10, 12), (80, 140), None, 3., ref=(.4, 0, 1))
weld('leather', boot, .0017, 4200, 7)
for i in range(5):                                                          # laces, crossed
    k = i/4; a = V((.045+.062*k, 0, -.4415-.0375*k)); w = .031-.006*k
    for s in (-1, 1):
        disc(a+V((.002, s*w, .004)), (.5, s*.25, 1), [(.0055, -.004), (.0055, .0016), (.0035, .002), (.003, 0), (0, 0)], 'metal', 10)
        if i < 4: b = V((.045+.062*(k+.25), 0, -.4415-.0375*(k+.25))); tube([tuple(a+V((.002, s*w, .007))), tuple((a+b)/2+V((.004, s*.004, .0125+(s > 0)*.003))), tuple(b+V((.002, -s*w*.9, .007)))], .0028, 'leather', 6, 7)
for s in (-1, 1): tube([(.046, 0, -.427), (.040, s*.018, -.413), (.052, s*.036, -.418), (.058, s*.024, -.430), (.047, 0, -.427)], .0026, 'leather', 6, 14, ref=(0, 0, 1))
OUTL = [(-.106, 0), (-.100, .030), (-.080, .052), (-.045, .060), (.0, .060), (.05, .062), (.10, .069), (.155, .072), (.200, .063), (.232, .042), (.249, .016), (.251, 0)]; OUTL = OUTL+[(x, -y) for x, y in OUTL[-2:0:-1]]
def slab(z0, z1, g, m, bev): both(lambda: raw([(x*(1+g*.4), y*(1+g), z) for z in (z0, z1) for x, y in OUTL], [tuple(range(len(OUTL)))[::-1], tuple(range(len(OUTL), 2*len(OUTL)))]+[(i, (i+1) % len(OUTL), (i+1) % len(OUTL)+len(OUTL), i+len(OUTL)) for i in range(len(OUTL))], m), bev)
slab(-.553, -.544, .035, 'leather', .003); slab(-.578, -.551, .03, 'tread', .003)
c = [V((x, y, 0)) for x, y in OUTL]; per = [(c[(i+1) % len(c)]-c[i]).length for i in range(len(c))]; tot = sum(per)
for i in range(22):                                                         # the tread: blocks round the edge, two rows inside
    s = (i+.5)/22*tot; j = 0
    while s > per[j]: s -= per[j]; j += 1
    a, b = c[j], c[(j+1) % len(c)]; p = a.lerp(b, s/per[j]); t = (b-a).normalized(); n = V((-t.y, t.x, 0)); n = -n if n.dot(p-V((.07, 0, 0))) < 0 else n
    if -.0 < p.x < .035: continue
    hbox(tuple(p-n*.009+V((0, 0, -.574))), (.024, .0225, .032), 'tread', tuple(n), .002)
for x in (-.065, -.035, .06, .09, .12, .15, .18): hbox((x, 0, -.577), (.017, .062, .026), 'tread', bev=.002)

# ---------- the pack ----------
part('pack'); PX, PZ, PW, PH = -.212, .345, .176, .262                      # its middle, half width, half height
def octo(x, w, h, c): return [(x, a*(w-(c if q else 0)), PZ+b*(h-(0 if q else c))) for a in (-1, 1) for b in (-1, 1) for q in (0, 1)]
def cut_(o, boxes):
    for at, s in boxes:
        k = loose(box(at, s, 'shell', bev=0)); k.hide_render = True; b = o.modifiers.new('c', 'BOOLEAN'); b.object = k; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; k.name = 'cutter'
    return o
SL = [((-.306, s*.069, PZ-.022), (.030, .082, .335)) for s in (-1, 1)]+[((PX-.012, s*PW, PZ-.035), (.036, .020, .300)) for s in (-1, 1)]+[((-.268, 0, PZ+PH), (.034, .124, .040))]
both(lambda: cut_(hull(octo(-.122, PW-.012, PH-.012, .040)+octo(-.135, PW, PH, .044)+octo(-.272, PW, PH, .044)+octo(-.305, PW-.024, PH-.028, .038), 'shell', 0), SL), .003)
[bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('cutter')]
for s in (-1, 1):
    hbox((-.293, s*.069, PZ-.022), (.004, .084, .337), 'rubber', bev=0); hbox((PX-.012, s*(PW-.0095), PZ-.035), (.038, .004, .302), 'rubber', bev=0)
    for i in range(11): y = s*.069+(i-5)*.0074; both(lambda: rod((-.2965, y, PZ-.186), (-.2965, y, PZ+.142), .0028, 'strap', 8), 0, 'hi')
    for i in range(5): x = PX-.012+(i-2)*.0068; both(lambda: rod((x, s*(PW-.0065), PZ-.182), (x, s*(PW-.0065), PZ+.112), .0026, 'strap', 6), 0, 'hi')
    for w, h in ((.140, .205), (.140, -.225), (.018, .165), (.018, -.215), (.118, .165)): screw((-.3052, s*min(w, .137), PZ+min(h, .185)), (-1, 0, 0), .0045)
    for z in (-.16, .10): hbox((-.236, s*(PW+.002), PZ+z-.04), (.030, .010, .040), 'shell', bev=.003); screw((-.236, s*(PW+.007), PZ+z-.04), (0, s, 0), .004)
    hbox((-.122, s*.10, PZ+.03), (.030, .045, .30), 'plate', bev=.004); hbox((-.150, s*.09, PZ-PH-.008), (.10, .030, .022), 'plate', bev=.004)
    hbox((-.120, s*.150, .215), (.050, .018, .050), 'plate', bev=.004)
hbox((-.268, 0, PZ+PH-.018), (.036, .126, .004), 'rubber', bev=0); hbox((-.145, 0, PZ-PH-.004), (.09, .24, .012), 'plate', bev=.003)
for w in (-1, 1): put(None, tidy(loose(box((-.3052, w*.0, PZ+w*0), (.0006, .0016, .33), 'strap', bev=0))))

# ---------- what goes with it, as it was, set to the new body ----------
part('gun')                                                                 # the gas gun: two jets on arms that pull, one that pushes. Held at the origin
rod((0, 0, -.05), (0, 0, .05), .017, 'black', 10); box((.02, 0, .062), (.13, .035, .035), 'silver', bev=.006); rod((.07, -.19, .075), (.07, .19, .075), .009, 'silver', 8); lathe([(0, 0), (.012, 0), (.022, .05), (.019, .05), (.010, .004)], (.085, 0, .062), (1, 0, 0), 'nozzle', 14)
for s in (-1, 1): lathe([(0, 0), (.009, 0), (.018, .045), (.015, .045), (.008, .004)], (.07, s*.19, .075), (-1, 0, 0), 'nozzle', 14)
for x in (-.05, .0): ball((x, 0, .115), .042, 'shade', (1.3, 1, 1), 16)

def nozzle(p, d, r=.016): lathe([(0, -.01), (r*.6, -.01), (r*.6, .0), (r*1.15, .035), (r*.95, .035), (r*.4, .004)], p, d, 'nozzle', 12)
def arms(z, x1, m):                                                         # arm rests with a handle at the end of each
    for s in (-1, 1):
        box((-.10, s*.300, z), (.34, .055, .055), m, bev=.012); box((.09+(x1-.09)/2, s*.300, z+.01), (x1-.09, .075, .030), 'shade', bev=.010); rod((x1-.03, s*.300, z+.02), (x1-.02, s*.300, z+.10), .015, 'black', 10); ball((x1-.02, s*.300, z+.105), .019, 'accent', n=12)
part('jet_1')                                                               # the first one: a frame, bottles and few jets
for s in (-1, 1):
    rod((-.40, s*.24, -.10), (-.40, s*.24, .74), .020, 'silver', 10); rod((-.40, s*.24, .02), (-.27, s*.300, .02), .016, 'silver', 8)
    for z in (-.10, .74):
        for d in ((-1, 0, 0), (0, s, 0), (0, 0, 1 if z > 0 else -1)): nozzle((-.40+d[0]*.03, s*.24+d[1]*.03, z+d[2]*.03), d)
    lathe([(0, 0), (.055, .02), (.075, .06), (.075, .44), (.055, .48), (0, .50)], (-.445, s*.105, .06), Z, 'foil' if s > 0 else 'silver', 24)
for z in (.0, .32, .64): rod((-.40, -.24, z), (-.40, .24, z), .016, 'silver', 8)
box((-.43, 0, .64), (.09, .20, .10), 'grey', bev=.012); arms(.03, .30, 'shade')
part('jet_2')                                                               # the big one: a chair without a seat, with 24 jets
box((-.44, 0, .30), (.20, .66, .92), 'suit', bev=.035); box((-.548, 0, .34), (.014, .30, .62), 'shade', bev=.006); box((-.552, 0, .60), (.016, .22, .05), 'accent', bev=.004)
for s in (-1, 1):
    box((-.37, s*.36, .34), (.22, .10, .74), 'suit', bev=.025); lathe([(0, 0), (.06, .02), (.085, .07), (.085, .50), (.06, .55), (0, .57)], (-.545, s*.225, .02), Z, 'silver', 24)
    for z in (-.13, .73):
        box((-.40, s*.30, z), (.13, .13, .10), 'silver', bev=.012)
        for d in ((-1, 0, 0), (1, 0, 0), (0, s, 0), (0, 0, 1 if z > 0 else -1)):
            for o in (-.028, .028): p = V((-.40, s*.30, z))+V(d)*.066+(V((0, o, 0)) if d[1] == 0 else V((o, 0, 0))); nozzle(p, d, .013)
    lathe([(0, .012), (.022, .012), (.024, .006), (.024, -.02)], (-.325, s*.30, .775), (1, 0, 0), 'lamp', 14)
arms(.03, .34, 'suit')
part('jet_3')                                                               # the clever one: thin, under and beside the pack
box((-.262, 0, -.005), (.215, .40, .15), 'suit', bev=.028); box((-.373, 0, -.005), (.012, .30, .08), 'black', bev=.004); box((-.375, .10, -.005), (.014, .06, .03), 'accent', bev=.003)
for s in (-1, 1):
    box((-.225, s*.208, .32), (.16, .055, .56), 'suit', bev=.018); box((-.225, s*.220, .34), (.10, .045, .40), 'shade', bev=.010)
    for z in (-.05, .60):
        for d in ((-1, 0, 0), (1, 0, 0), (0, s, 0), (0, 0, 1 if z > 0 else -1)): nozzle((-.225+d[0]*.09, s*.216+d[1]*.035, z+d[2]*(.03 if z > 0 else .03)), d, .012)
box((.150, .0, .395), (.030, .13, .10), 'black', bev=.008); box((.167, .0, .405), (.004, .10, .05), 'glass', bev=.001); rod((.160, .05, .36), (.166, .05, .345), .012, 'accent', 8)

part('hatch')                                                               # on a hull, x out of it: a rim, the dark inside and the door swung open
lathe([(.38, -.06), (.44, -.06), (.44, .035), (.42, .05), (.385, .05), (.365, .03), (.365, -.06)], (0, 0, 0), (1, 0, 0), 'silver', 40); lathe([(0, .008), (.372, .008)], (0, 0, 0), (1, 0, 0), 'black', 40)
q = V((.10, .43, 0)); ax = V((math.cos(math.radians(80)), math.sin(math.radians(80)), 0)); lathe([(0, -.035), (.36, -.035), (.40, -.02), (.40, .02), (.37, .035), (0, .05)], tuple(q+V((.38, .05, 0))), tuple(ax), 'suit', 40); lathe([(.20, .055), (.23, .05), (.23, .035)], tuple(q+V((.38, .05, 0))), tuple(ax), 'shade', 32)
for z in (-.12, .12): rod((.02, .42, z), (.12, .47, z), .022, 'silver', 8)
rod((.03, -.50, -.22), (.03, -.50, .22), .014, 'accent', 8)
for z in (-.22, .22): rod((-.03, -.50, z), (.03, -.50, z), .014, 'accent', 8)
part('bent')                                                                # a port after a hard knock; x out of the hull, laid over the port
for i in range(9):
    a, b = (math.radians(200+i*17), math.radians(200+(i+1)*17)); k = lambda t, j: .40+.085*math.sin(j*1.9); r0, r1 = k(a, i), k(b, i+1); rod((.05+.05*math.sin(i*2.3), r0*math.cos(a), r0*math.sin(a)), (.05+.05*math.sin((i+1)*2.3), r1*math.cos(b), r1*math.sin(b)), .022, 'silver', 8)
for a, d, m in ((235, .20, 'silver'), (275, .13, 'amber'), (318, .24, 'silver')): t = math.radians(a); raw([(.02, .34*math.cos(t-.16), .34*math.sin(t-.16)), (.02, .34*math.cos(t+.16), .34*math.sin(t+.16)), (d*.8, .50*math.cos(t+.25), .50*math.sin(t+.25)), (d, .46*math.cos(t-.08), .46*math.sin(t-.08))], [(0, 1, 2, 3), (3, 2, 1, 0)], m)
part('rack')                                                                # on a hull, x out of it, z along it: where a jet pack waits outside, for it is too wide for the hatch
for s in (-1, 1):
    rod((.085, s*.17, -.46), (.085, s*.17, .46), .020, 'silver', 12); box((.115, s*.17, 0), (.020, .05, .50), 'shade', bev=.005)
    for z in (-.40, .40): rod((-.09, s*.20, z), (.085, s*.17, z), .017, 'silver', 10); lathe([(0, 0), (.045, 0), (.045, .012), (.020, .022), (0, .022)], (-.022, s*.19, z), (1, 0, 0), 'grey', 16)
    box((.125, s*.235, .0), (.05, .035, .12), 'silver', bev=.006); rod((.150, s*.235, -.05), (.150, s*.235, .05), .012, 'accent', 10)
for z in (-.40, 0, .40): rod((.085, -.17, z), (.085, .17, z), .015, 'silver', 10)
part('tool'); rod((0, 0, -.07), (0, 0, .07), .016, 'accent', 10); box((.035, 0, .095), (.13, .05, .055), 'silver', bev=.008); lathe([(0, 0), (.018, 0), (.018, .05), (.010, .06), (.010, .10), (0, .10)], (.10, 0, .095), (1, 0, 0), 'grey', 12)


for n in ('jet_1', 'jet_2'):                                                # the pack is thinner than it was
    for o in PARTS[n]: o.location.x += .045

# ---------- the sheet: every piece laid out flat and the fine one baked onto the light one ----------
NEW = list(ITEMS); los, his = [], []; DRAFT = 'draft' in A; SIZE = 1024 if DRAFT else 2048
def only(obs): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
PARTS = {k: v for k, v in PARTS.items() if v and k not in NEW}
away = lambda: [c.objects.unlink(o) for v in PARTS.values() for o in v for c in list(o.users_collection)]; away(); clock('modelled')
for k, name in enumerate(NEW):
    for lo, hi, uv in ITEMS[name]:
        for o in (lo, hi):
            if o: o.data.transform(__import__('mathutils').Matrix.Translation((k*4, 0, 0)))
        if hi: his.append(hi)
        if lo:
            me = lo.data
            if uv != 'grid':
                while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
                me.uv_layers.new(name='uv'); only([lo]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0); bpy.ops.object.mode_set(mode='OBJECT')
            me.attributes.new('piece', 'INT', 'FACE').data.foreach_set('value', np.full(len(me.polygons), k, np.int32)); los.append(lo)
only(los); bpy.ops.object.join(); LO = bpy.context.object; only(his); bpy.ops.object.join(); HI = bpy.context.object
t = LO.modifiers.new('t', 'TRIANGULATE'); t.keep_custom_normals = True; LO = bake(LO); only([LO]); clock('laid out'); print('LOW', len(LO.data.polygons), 'HIGH', len(HI.data.polygons), flush=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=.0022, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
for m in {s.material for s in HI.material_slots}:                           # the fine one glows in its own colour, darker in the corners and along the seams
    nt = m.node_tree; N_, L_ = nt.nodes, nt.links; c0 = N_['Principled BSDF'].inputs['Base Color'].default_value[:]; new = lambda t, **k: [n := N_.new(t), [setattr(n, a, b) for a, b in k.items()]][0]
    ao = new('ShaderNodeAmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = .035; ns = new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 24; ns.inputs['Detail'].default_value = 6; tc = new('ShaderNodeTexCoord'); L_.new(tc.outputs['Object'], ns.inputs['Vector']); at = new('ShaderNodeAttribute', attribute_name='seam')
    def mth(op, a, b, c=None):
        n = N_.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b, c)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L_.new(x, n.inputs[i])
        return n.outputs[0]
    k = mth('MULTIPLY', mth('MULTIPLY_ADD', ao.outputs['AO'], .78, .22), mth('MULTIPLY_ADD', ns.outputs[0], .22, .87)); k = mth('MULTIPLY', k, mth('MULTIPLY_ADD', at.outputs['Fac'], -.30, 1.)); em = new('ShaderNodeEmission'); em.inputs['Color'].default_value = c0; L_.new(k, em.inputs['Strength']); L_.new(em.outputs[0], N_['Material Output'].inputs['Surface'])
def gpu():
    S.render.engine = 'CYCLES'
    try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
gpu(); IM = {}; slots = [s.material for s in LO.material_slots]
for n in ('colour', 'normal'):
    im = IM[n] = bpy.data.images.new(n, SIZE, SIZE, alpha=False); im.colorspace_settings.name = 'sRGB' if n == 'colour' else 'Non-Color'
bm_ = bpy.data.materials.new('sheet'); bm_.use_nodes = True; tn = bm_.node_tree.nodes.new('ShaderNodeTexImage'); bm_.node_tree.nodes.active = tn
for s in LO.material_slots: s.material = bm_
bpy.ops.object.select_all(action='DESELECT'); HI.select_set(True); LO.select_set(True); bpy.context.view_layer.objects.active = LO
B = S.render.bake; B.use_selected_to_active = True; B.cage_extrusion = .007; B.max_ray_distance = .016; B.margin = 6; B.normal_space = 'TANGENT'; VIS.hide_render = True;                 # or it would shade the chest
LO.data.uv_layers.active = LO.data.uv_layers['uv']
for n, ty, sm in (('colour', 'EMIT', 8 if DRAFT else 24), ('normal', 'NORMAL', 4 if DRAFT else 8)):
    S.cycles.samples = sm; tn.image = IM[n]; bpy.ops.object.bake(type=ty); IM[n].filepath_raw = os.path.join(OUT, 'suit-%s.png' % n); IM[n].file_format = 'PNG'; IM[n].save(); clock('baked '+n)
for s, m in zip(LO.material_slots, slots): s.material = m

# ---------- write it down ----------
src = cut('bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); names', 'json.dump(out'); [C.objects.link(o) for v in PARTS.values() for o in v]; exec(src); away()
QP, b64 = 8000, lambda x: base64.b64encode(np.ascontiguousarray(x).tobytes()).decode()
def pack_(P, N, T, mi, flip=False):                                         # corners to a mesh: places in 1/8000 m, normals and uv in 16 bits
    if flip: P, N = P*(1, -1, 1), N*(1, -1, 1); P, N, T = (x.reshape(-1, 3, x.shape[1])[:, ::-1].reshape(-1, x.shape[1]) for x in (P, N, T))
    order = np.argsort(mi, kind='stable'); ix = (order[:, None]*3+np.arange(3)).ravel(); P, N, T = P[ix], N[ix], T[ix]; mi = mi[order]; K = np.concatenate([np.round(P[:, [0, 2, 1]]*(1, 1, -1)*QP), np.round(N[:, [0, 2, 1]]*(1, 1, -1)*32000), np.round(np.clip(T, 0, 1)*65535)], 1).astype(np.int32); q, inv = np.unique(K, axis=0, return_inverse=True); assert len(q) < 65536; inv = inv.ravel()
    g = [[int(np.argmax(mi == m)*3), int((mi == m).sum()*3), int(m)] for m in np.unique(mi)]; return {'p': b64(q[:, :3].astype('<i2')), 'n': b64(q[:, 3:6].astype('<i2')), 'u': b64(q[:, 6:].astype('<u2')), 'i': b64(inv.astype('<u2')), 'g': g}
def corners(o):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); lt = np.empty(n*3, np.int32); me.loop_triangles.foreach_get('loops', lt); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); cn = np.empty(len(me.loops)*3, np.float32); me.corner_normals.foreach_get('vector', cn); pi = np.empty(n, np.int32); me.loop_triangles.foreach_get('polygon_index', pi); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi)
    uv = np.zeros(len(me.loops)*2, np.float32)
    if 'uv' in me.uv_layers: me.uv_layers['uv'].data.foreach_get('uv', uv)
    sl = np.array([names.index(s.material.name) for s in o.material_slots]); return co.reshape(-1, 3)[vi[lt]].astype(float), cn.reshape(-1, 3)[lt].astype(float), uv.reshape(-1, 2)[lt].astype(float), sl[mi[pi]], pi
P, N, T, mi, pi = corners(LO); pc = np.empty(len(LO.data.polygons), np.int32); LO.data.attributes['piece'].data.foreach_get('value', pc); pc = pc[pi]; vp, vn, vt, vm, _ = corners(VIS)
for k, name in enumerate(NEW):
    w = np.repeat(pc == k, 3); q = [P[w]-(k*4, 0, 0), N[w], T[w], mi[pc == k]]
    if name == 'helmet': q = [np.concatenate(z) for z in zip(q, (vp, vn, vt, vm))]
    out['parts'][name] = pack_(*q)
    if name.endswith('_l'): out['parts'][name[:-2]+'_r'] = pack_(*q, flip=True)
def sheet(im, q):
    p = os.path.join(OUT, im.name+'.webp'); R = S.render; R.image_settings.file_format = 'WEBP'; R.image_settings.color_mode = 'RGB'; R.image_settings.quality = q; S.view_settings.view_transform = 'Raw' if im.name == 'normal' else 'Standard'; im.save_render(p, scene=S); return 'data:image/webp;base64,'+base64.b64encode(open(p, 'rb').read()).decode()
out['scale'] = QP; out['sheet'] = {'mats': SHEET, 'colour': sheet(IM['colour'], 90), 'normal': sheet(IM['normal'], 92)}; out['port'] = {'at': PORT, 'way': PORTD}
F = os.path.join(OUT, 'suit-kit.js') if DRAFT else os.path.join(HERE, '..', '..', '..', 'assets', 'suit-kit.js')
open(F, 'w', newline='\n').write('window.__OV_SUIT_KIT__='+json.dumps(out, separators=(',', ':'))+';\n'); print('WROTE', os.path.getsize(F)//1024, 'KB; triangles', {k: sum(g[1] for g in v['g'])//3 for k, v in out['parts'].items()}); print('PORT blender', PORT, PORTD)

clock('written')
if 'preview' in A:                                                          # the light pieces with the sheet on, put together as in the reference
    VIS.hide_render = False; bpy.data.objects.remove(HI); S.view_settings.view_transform = 'Standard'
    for s in LO.material_slots:
        m = s.material; nt = m.node_tree; b = nt.nodes['Principled BSDF']; nt.links.new(b.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
        if m.name in SHEET:
            a = nt.nodes.new('ShaderNodeTexImage'); a.image = IM['colour']; nt.links.new(a.outputs[0], b.inputs['Base Color']); a = nt.nodes.new('ShaderNodeTexImage'); a.image = IM['normal']; q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(a.outputs[0], q.inputs['Color']); nt.links.new(q.outputs[0], b.inputs['Normal'])
    Mx = __import__('mathutils').Matrix; sp = math.radians(15); PL = {'torso': [Mx()], 'pack': [Mx()], 'helmet': [Mx.Translation((0, 0, NECK))]}; mir = Mx.Diagonal((1, -1, 1, 1)); up = Mx.Translation((0, SHO[0], SHO[1])) @ Mx.Rotation(sp, 4, 'X'); el = up @ Mx.Translation((0, 0, -ELB)) @ Mx.Rotation(-.14, 4, 'Y'); eh = up @ Mx.Translation((0, 0, -ELB)) @ Mx.Rotation(-.07, 4, 'Y'); th = Mx.Translation((0, HIP[0], HIP[1])) @ Mx.Rotation(.04, 4, 'X'); kn = th @ Mx.Translation((0, 0, -KNE))
    for n, x in (('arm_l', up), ('fore_l', el), ('elbow', eh), ('thigh_l', th), ('shin_l', kn), ('knee', kn)): PL[n] = [x, mir @ x]
    PL['cap'] = [Mx()]; PL['coupling'] = [Mx()]; OBS = {}
    pol = np.repeat(0, 0); Pm = [p.material_index for p in LO.data.polygons]; pcs = [d.value for d in LO.data.attributes['piece'].data]
    for k, name in enumerate(NEW):
        o = LO.copy(); o.data = LO.data.copy(); C.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); y = bm.faces.layers.int['piece']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[y] != k], context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.transform(Mx.Translation((-k*4, 0, 0))); OBS[name] = []
        for i, x in enumerate(PL[name]): q = o.copy(); C.objects.link(q); q.matrix_world = x; OBS[name].append(q)
        bpy.data.objects.remove(o)
    VIS.matrix_world = PL['helmet'][0]; bpy.data.objects.remove(LO)
    gpu(); R = S.render; S.cycles.samples = 20 if DRAFT else 40; S.cycles.use_denoising = True; R.image_settings.file_format = 'PNG'; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.13, .14, .17, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.4
    for at, e, sz in (((3, 2, 3.2), 130, 1.6), ((3, -2.5, 2.2), 70, 1.6), ((-3.5, 1.5, 2.8), 120, 1.8)): l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = sz; lo = bpy.data.objects.new('a', l); lo.location = at; lo.rotation_euler = V(at).to_track_quat('Z', 'Y').to_euler(); C.objects.link(lo)
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); C.objects.link(cam); S.camera = cam; mid_ = V((-.02, 0, -.15))
    def shot(name, d, to, size, res, cap): cd.type = 'ORTHO'; cd.ortho_scale = size; d = V(d).normalized(); cam.location = V(to)+d*6; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); R.resolution_x, R.resolution_y = res; [setattr(o, 'hide_render', cap) for o in OBS['coupling']]; [setattr(o, 'hide_render', not cap) for o in OBS['cap']]; R.filepath = os.path.join(OUT, name+'.png'); bpy.ops.render.render(write_still=True)
    for n, d in (('front', (1, 0, 0)), ('side', (0, -1, 0)), ('rear', (-1, 0, 0)), ('three', (1, .62, 0))): shot('v-'+n, d, mid_, 2.0, (620, 1000), True)
    shot('d-head', (1, -.7, .15), (0, 0, .55), .62, (900, 700), True); shot('d-chest', (1, .45, .1), (.05, .07, .25), .46, (900, 700), False); shot('d-pack', (-1, .7, .1), (-.1, 0, .38), .75, (900, 700), True); shot('d-hand', (.35, 1, .2), (.05, .30, -.13), .42, (900, 700), True); shot('d-boot', (.8, 1, .35), (.03, .11, -.95), .48, (900, 700), True)
clock('done')
