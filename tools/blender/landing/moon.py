"""The ground under a lunar landing. blender -b --factory-startup -P moon.py -- <out folder> <place> [close|near|mid|far|bits]
Four squares of the same land, each wider and coarser than the last. Cycles lights them from straight above with one low sun, and
that picture is the ground's colour in the game. Heights and boulders go out as plain numbers. x is the way the lander flies, z is to its right."""
import bpy, sys, os, math, json
import numpy as np
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; PLACE = A[1]; WHAT = A[2:] or ['close', 'near', 'mid', 'far', 'bits']
# The two spots of each place must match LAND_PLACES in src/landing.js; a test compares them. sun: degrees up, degrees left of straight behind.
PLACES = {
  'tranquility': dict(seed=0, sun=(27, 48), plain=(0, 0, 150), rim=(450, 110, 30), top=9.5, many=1, rough=1, tone=(.17, .30), hero='crater'),
  'descartes': dict(seed=100, sun=(38, 62), plain=(40, -90, 105), rim=(400, -250, 30), top=24, many=1.7, rough=2.4, tone=(.24, .40), hero='ridge'),
  'hadley': dict(seed=200, sun=(22, 35), plain=(-20, -60, 130), rim=(400, 90, 30), top=2.5, many=.8, rough=1.1, tone=(.16, .29), hero='rille'),
  'pole': dict(seed=300, sun=(11, 58), plain=(20, 80, 120), rim=(440, -120, 30), top=14, many=1.2, rough=1.6, tone=(.20, .34), hero='crest')}
K = PLACES[PLACE]; SEED = K['seed']; SUN_EL, SUN_AZ = K['sun']; PL, RIM, PLAIN = K['plain'], K['rim'], K['plain'][2]
CX, CZ = -200, 0; MID = {k: (CX, CZ) for k in ('near', 'mid', 'far')}; MID['close'] = (round((PL[0]+RIM[0])/2), round((PL[1]+RIM[1])/2))
SPAN = {'close': 1024, 'near': 4096, 'mid': 16384, 'far': 98304}; PXS = {'close': 4096, 'near': 4096, 'mid': 2048, 'far': 1024}; GRID = {'close': 2560, 'near': 2048, 'mid': 1536, 'far': 1024}; SAVE = {'close': 257, 'near': 257, 'mid': 129, 'far': 129}
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def noise(x, z, cell, seed):
    r = np.random.RandomState(seed+SEED).rand(256, 256); u, v = x/cell, z/cell; i, j = np.floor(u).astype(int), np.floor(v).astype(int); f, g = u-i, v-j; f = f*f*f*(f*(f*6-15)+10); g = g*g*g*(g*(g*6-15)+10)
    q = lambda a, b: r[(i+a) & 255, (j+b) & 255]; return (q(0, 0)*(1-f)+q(1, 0)*f)*(1-g)+(q(0, 1)*(1-f)+q(1, 1)*f)*g-.5
def craters(seed, n, lo, hi, half, cx=CX, cz=CZ, power=2.0):
    r = np.random.RandomState(seed+SEED); u = r.rand(n); R = (lo**-power+(hi**-power-lo**-power)*u)**(-1/power); return np.stack([cx+(r.rand(n)*2-1)*half, cz+(r.rand(n)*2-1)*half, R, .35+.65*r.rand(n)], 1)
def bowl(d, R, fresh):                                                     # one crater, d in radii
    depth = .19*R*fresh; h = np.where(d < 1, -depth+(depth+.045*R*fresh)*d**2.4, .045*R*fresh*np.exp(-(d-1)*3.4)); return h
def stamp(H, x0, z0, step, L):
    n = H.shape[0]
    for cx, cz, R, fr in L:
        w = R*2.6; i0, i1 = int((cx-w-x0)/step), int((cx+w-x0)/step)+2; j0, j1 = int((cz-w-z0)/step), int((cz+w-z0)/step)+2; i0, j0, i1, j1 = max(i0, 0), max(j0, 0), min(i1, n), min(j1, n)
        if i0 >= i1 or j0 >= j1: continue
        X = x0+np.arange(i0, i1)*step-cx; Zz = z0+np.arange(j0, j1)*step-cz; H[j0:j1, i0:i1] += bowl(np.hypot(X[None, :], Zz[:, None])/R, R, fr)
BIG = np.concatenate([craters(11, 260, 700, 9000, 49000), craters(12, 330, 160, 900, 8200)])
BIG = BIG[(np.hypot(BIG[:, 0]-CX, BIG[:, 1]-CZ) > 2100+BIG[:, 2]*2.2)]     # none of the giants on the approach itself
from_plain = lambda x, z: np.maximum(abs(x-PL[0]), abs(z-PL[1])); from_rim = lambda x, z: np.hypot(x-RIM[0], z-RIM[1])
q = K['many']; SMALL = np.concatenate([craters(21, int(170*q), 45, 170, 2050), craters(22, int(2600*q), 12, 60, 2050), craters(23, int(21000*q), 3, 14, 2050, power=2.4)])
SMALL = SMALL[(from_plain(SMALL[:, 0], SMALL[:, 1]) > PLAIN+SMALL[:, 2]*1.25) | (SMALL[:, 2] < 6)]; SMALL = SMALL[from_rim(SMALL[:, 0], SMALL[:, 1]) > RIM[2]+8+SMALL[:, 2]*1.3]
HERO = np.zeros((0, 4))                                                    # the thing that makes the second spot worth more
if K['hero'] == 'crater': HERO = np.array([[RIM[0]+178, RIM[1]+120, 215., 1.05]])
if K['hero'] == 'crest': HERO = np.array([[RIM[0]+470, RIM[1]-380, 610., 1.0]])
for h in HERO: SMALL = SMALL[(np.hypot(SMALL[:, 0]-h[0], SMALL[:, 1]-h[1]) > h[2]*1.16) | (SMALL[:, 2] < 16)]
if K['hero'] == 'rille': SMALL = SMALL[(SMALL[:, 2] < 14) | (SMALL[:, 1] < RIM[1]-40) | (SMALL[:, 1] > RIM[1]+460)]
TINY = craters(25, int(7000*q), .7, 3.2, 512, *MID['close'], power=2.3)
def rille(X, Z):                                                           # a winding valley, to the right of the second spot
    c = RIM[1]+212+np.sin((X-RIM[0])/310)*46+np.sin((X-RIM[0])/900)*120*(1-np.exp(-((X-RIM[0])/700)**2)); d = (abs(Z-c)+noise(X, Z, 46, 17)*30+noise(X, Z, 17, 18)*9)/165; return -112*(1-smooth(.22, 1, d))
def ridge(X, Z): u = (X-RIM[0])*.83+(Z-RIM[1])*.56; v = -(X-RIM[0])*.56+(Z-RIM[1])*.83; return 27*np.exp(-(u/74)**2)*np.exp(-(v/520)**2)
MIDS = craters(24, int(3800*q), 26, 170, 8300); MIDS = MIDS[np.maximum(abs(MIDS[:, 0]-CX), abs(MIDS[:, 1]-CZ)) > 2050]   # the same peppering, farther out
def land(kind):
    mx, mz = MID[kind]; n = GRID[kind]+1; half = SPAN[kind]/2; step = SPAN[kind]/GRID[kind]; x0, z0 = mx-half, mz-half; X, Zz = np.meshgrid(x0+np.arange(n)*step, z0+np.arange(n)*step); r = np.hypot(X-CX, Zz-CZ); H = np.zeros((n, n)); fine = kind in ('close', 'near'); R_ = K['rough']
    out = smooth(2500, 14000, r); H += out*R_*(noise(X, Zz, 14000, 1)*1500+noise(X, Zz, 5200, 2)*620+noise(X, Zz, 2100, 3)*190); H += R_*smooth(1500, 4500, r)*noise(X, Zz, 900, 4)*60
    if K['hero'] == 'rille' and not fine: H += smooth(3200, 9500, X*.86+Zz*.5)*(900+1500*(noise(X, Zz, 3900, 14)+.5))*np.exp(-((r-11500)/6500)**2)   # mountains beyond the valley
    stamp(H, x0, z0, step, BIG)
    if kind == 'mid': stamp(H, x0, z0, step, MIDS)
    if kind != 'far':
        away = smooth(150, 500, r); H += R_*(noise(X, Zz, 260, 5)*9*away+noise(X, Zz, 95, 6)*2.6)
        if K['hero'] == 'ridge': H += ridge(X, Zz)
        if K['hero'] == 'rille': H += rille(X, Zz)*(1-smooth(5200, 7600, r))
    if fine:
        for c, a, sd in ((31, .9, 7), (11, .34, 8), (4.2, .13, 9)): H += noise(X, Zz, c, sd)*a
    if kind != 'far':
        stamp(H, x0, z0, step, SMALL if fine else SMALL[SMALL[:, 2] > 14]); stamp(H, x0, z0, step, HERO)
        calm = 1-smooth(PLAIN, PLAIN+110, from_plain(X, Zz)); H = H*(1-calm*(.82 if R_ < 2 else .93)); H = H+(K['top']-H)*(1-smooth(RIM[2]+3, RIM[2]+34, from_rim(X, Zz)))*.96
    if kind == 'close': stamp(H, x0, z0, step, TINY); H += noise(X, Zz, 1.7, 15)*.045+noise(X, Zz, .8, 16)*.018
    return H, x0, z0, step
def rocks():
    r = np.random.RandomState(5+SEED); L = []; ax, bx = MID['close'][0]-690, MID['close'][0]+690; az, bz = MID['close'][1]-430, MID['close'][1]+430
    while len(L) < 6500:
        x, z = (ax+r.rand()*(bx-ax), az+r.rand()*(bz-az)) if r.rand() < .72 else (r.rand()*2700-1500, r.rand()*1500-750); s = .55*(1-r.rand()*.995)**(-1/2.1); s = min(s, 7)
        if s < (.62 if ax < x < bx and az < z < bz else 1.6): continue
        if from_plain(x, z) < PLAIN+6 or max(abs(x-RIM[0]), abs(z-RIM[1])) < RIM[2]+5: continue
        if r.rand() > (1 if from_rim(x, z) < 330 else .55): continue
        L.append((x, z, s, r.rand()*6.283, r.randint(4)))
    return L
def stones():                                                              # too small to matter, too many to draw: only in the picture
    r = np.random.RandomState(6+SEED); n = 26000; x, z = MID['close'][0]+(r.rand(n)-.5)*1024, MID['close'][1]+(r.rand(n)-.5)*1024; s = np.minimum(.6, .14*(1-r.rand(n)*.99)**(-1/2.2)); site = (from_plain(x, z) < PLAIN) | (from_rim(x, z) < RIM[2]+8); s = np.where(site, np.minimum(s, .26), s); return list(zip(x, z, s, r.rand(n)*6.283, r.randint(4, size=n)))
S = bpy.context.scene
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
def soil():
    m = bpy.data.materials.new('soil'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    g = n.new('ShaderNodeNewGeometry'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = .0021; t.inputs['Detail'].default_value = 12; t.inputs['Roughness'].default_value = .62; l.new(g.outputs['Position'], t.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .32; e[1].position = .70; lo, hi = K['tone']; e[0].color = (lo, lo*.976, lo*.94, 1); e[1].color = (hi, hi*.983, hi*.95, 1); l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color']); return m
def rock_mesh(k, sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=.5); o = bpy.context.object; r = np.random.RandomState(40+k); V = np.array([v.co[:] for v in o.data.vertices]); cut = r.normal(size=(13, 3)); cut /= np.linalg.norm(cut, axis=1)[:, None]
    for c in cut: d = V@c; lim = .5*(.62+.26*r.rand()); V -= np.maximum(d-lim, 0)[:, None]*c
    V *= np.array([1, .72+.3*r.rand(), .62+.2*r.rand()]); V += r.normal(size=V.shape)*.012
    for v, c in zip(o.data.vertices, V): v.co = c
    return o
def light(strength):
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = strength; s.angle = math.radians(.6); o = bpy.data.objects.new('sun', s); S.collection.objects.link(o); el, az = math.radians(SUN_EL), math.radians(SUN_AZ)
    import mathutils; to = mathutils.Vector((-math.cos(el)*math.cos(az), math.cos(el)*math.sin(az), math.sin(el))); o.rotation_euler = to.to_track_quat('Z', 'Y').to_euler(); return to   # Blender y is the game's -z
def engine(w, h, spp):
    R = S.render; R.engine = 'CYCLES'; R.resolution_x, R.resolution_y, R.resolution_percentage = w, h, 100; S.cycles.samples = spp; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'; S.cycles.max_bounces = 3; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGB'
    wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.012, .013, .016, 1)
    try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
def ortho(span, x, y, z):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = span; c.clip_end = 1e6; o = bpy.data.objects.new('c', c); o.location = (x, y, z); S.collection.objects.link(o); S.camera = o
POWER = 6.2*(.24/((K['tone'][0]+K['tone'][1])/2))*min(2.4, math.sin(math.radians(27))/math.sin(math.radians(SUN_EL)))
DONE = {}
def lay(kind, hole=None):                                                   # one square of ground as a mesh; hole: leave out what a finer square covers
    if kind not in DONE: DONE[kind] = land(kind)
    H, x0, z0, step = DONE[kind]; n = H.shape[0]; X, Zz = np.meshgrid(x0+np.arange(n)*step, z0+np.arange(n)*step); me = bpy.data.meshes.new('land'); co = np.stack([X, -Zz, H], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange(n*n, dtype=np.int32).reshape(n, n); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    if hole: (hx, hz), hs = MID[hole], SPAN[hole]/2; cx, cz = X[:-1, :-1]+step/2, Zz[:-1, :-1]+step/2; q = q[((abs(cx-hx) > hs) | (abs(cz-hz) > hs)).ravel()]
    f = len(q); me.vertices.add(n*n); me.vertices.foreach_set('co', co.ravel()); me.loops.add(f*4); me.loops.foreach_set('vertex_index', q.ravel()); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(0, f*4, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(f, bool)); me.update()
    S.collection.objects.link(bpy.data.objects.new('land', me)); return me, H, x0, z0, step
for kind in ('close', 'near', 'mid', 'far'):
    if kind not in WHAT: continue
    clear(); me, H, x0, z0, step = lay(kind); me.materials.append(soil()); wider = {'close': 'near', 'near': 'mid', 'mid': 'far'}.get(kind)
    if wider: lay(wider, kind)[0].materials.append(me.materials[0])        # so that hills outside the picture still throw their shadows into it
    if kind in ('close', 'near'):
        kinds = [rock_mesh(k) for k in range(4)]; [o.data.materials.append(me.materials[0]) for o in kinds]
        L = np.array([q_ for q_ in rocks()+(stones() if kind == 'close' else []) if x0 < q_[0] < x0+SPAN[kind] and z0 < q_[1] < z0+SPAN[kind]])
        for k in range(4):                                                   # all the stones of one shape as a single mesh: thousands of objects are slow
            m = kinds[k].data; m.calc_loop_triangles(); v = np.array([t.co[:] for t in m.vertices]); t = np.array([t.vertices[:] for t in m.loop_triangles]); q_ = L[L[:, 4] == k]; c, s_ = np.cos(q_[:, 3])[:, None], np.sin(q_[:, 3])[:, None]; sz = q_[:, 2][:, None]
            h = H[np.round((q_[:, 1]-z0)/step).astype(int), np.round((q_[:, 0]-x0)/step).astype(int)][:, None]; co = np.stack([(v[:, 0]*c-v[:, 1]*s_)*sz+q_[:, 0][:, None], (v[:, 0]*s_+v[:, 1]*c)*sz-q_[:, 1][:, None], v[:, 2]*sz+h+sz*.12], -1).reshape(-1, 3).astype(np.float32); f = (t[None]+np.arange(len(q_))[:, None, None]*len(v)).reshape(-1).astype(np.int32)
            me2 = bpy.data.meshes.new('stones'); me2.vertices.add(len(co)); me2.vertices.foreach_set('co', co.ravel()); me2.loops.add(len(f)); me2.loops.foreach_set('vertex_index', f); me2.polygons.add(len(f)//3); me2.polygons.foreach_set('loop_start', np.arange(0, len(f), 3, dtype=np.int32)); me2.update(); me2.materials.append(me.materials[0]); S.collection.objects.link(bpy.data.objects.new('stones', me2))
        for o in kinds: o.location = (0, 0, -9000)
    light(POWER); engine(PXS[kind], PXS[kind], 40); ortho(SPAN[kind], MID[kind][0], -MID[kind][1], 30000); S.render.filepath = os.path.join(OUT, PLACE+'-'+kind+'.png'); bpy.ops.render.render(write_still=True)
    k = SAVE[kind]; g = H[::GRID[kind]//(k-1), ::GRID[kind]//(k-1)]; g = g[:k, :k]; np.round(g*(20 if kind in ('close', 'near') else 4)).clip(-32000, 32000).astype('<i2').tofile(os.path.join(OUT, PLACE+'-'+kind+'.i16')); print('LAND', kind, g.min(), g.max(), flush=True)
if 'bits' in WHAT:
    clear(); data = {'rocks': [[round(x, 1), round(z, 1), round(s, 2), round(a, 2), k] for x, z, s, a, k in rocks()], 'shapes': []}
    for k in range(4): o = rock_mesh(k); o.data.calc_loop_triangles(); data['shapes'].append({'v': [round(c*1000) for v in o.data.vertices for c in (v.co[0], v.co[2], -v.co[1])], 'f': [i for t in o.data.loop_triangles for i in t.vertices]})
    data['sun'] = [SUN_EL, SUN_AZ]; data['map'] = {'mid': MID, 'span': SPAN, 'grid': SAVE}; data['plain'] = PL; data['rim'] = RIM; json.dump(data, open(os.path.join(OUT, PLACE+'.json'), 'w'), separators=(',', ':'))
    if PLACE == 'tranquility':                                               # the soil close up: a 12 metre tile that repeats, 6 mm to the pixel
        clear(); n = 2049; r = np.random.RandomState(3); H = np.zeros((n-1, n-1)); u = np.arange(n-1)/(n-1); U, V = np.meshgrid(u, u)
        for c, a in ((6, .06), (14, .045), (34, .026), (90, .015), (230, .008), (600, .004)):
            g = r.rand(c, c); fx, fy = U*c, V*c; i, j = fx.astype(int), fy.astype(int); f, h = fx-i, fy-j; f = f*f*(3-2*f); h = h*h*(3-2*h); q = lambda a_, b_: g[(j+b_) % c, (i+a_) % c]; H += a*((q(0, 0)*(1-f)+q(1, 0)*f)*(1-h)+(q(0, 1)*(1-f)+q(1, 1)*f)*h-.5)
        def dab(cx, cy, R, fn):                                              # R in metres, wrapped round the tile's edges
            w = int(R*2.6/12*(n-1))+2; ci, cj = int(cx*(n-1)), int(cy*(n-1)); I = np.arange(ci-w, ci+w); J = np.arange(cj-w, cj+w); d = np.hypot((I[None, :]/(n-1)-cx)*12, (J[:, None]/(n-1)-cy)*12)/R; H[np.ix_(J % (n-1), I % (n-1))] += fn(d, R)
        for _ in range(260): dab(r.rand(), r.rand(), min(.55, .05*(1-r.rand()*.98)**(-1/1.9)), lambda d, R, k=.35+.5*r.rand(): np.where(d < 2.6, bowl(d, R, k), 0))
        for _ in range(2600): dab(r.rand(), r.rand(), min(.04, .009*(1-r.rand()*.95)**(-1/2.4)), lambda d, R, k=.35+.4*r.rand(): np.where(d < 1, np.minimum(np.sqrt(np.maximum(0, 1-d*d))*.8, k)*R, 0))
        T = np.tile(H, (3, 3))[n-1-160:2*(n-1)+161, n-1-160:2*(n-1)+161]; m = T.shape[0]; e = (np.arange(m)-160)/(n-1)*12; xs, ys = np.meshgrid(e, e); me = bpy.data.meshes.new('t'); co = np.stack([xs, -ys, T], -1).reshape(-1, 3).astype(np.float32); i = np.arange(m*m, dtype=np.int32).reshape(m, m); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1); f = (m-1)**2
        me.vertices.add(m*m); me.vertices.foreach_set('co', co.ravel()); me.loops.add(f*4); me.loops.foreach_set('vertex_index', q); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(0, f*4, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(f, bool)); me.update(); ob = bpy.data.objects.new('t', me); S.collection.objects.link(ob); me.materials.append(soil())
        light(6.2); engine(2048, 2048, 48); ortho(12, 6, -6, 50); S.render.filepath = os.path.join(OUT, 'moon-soil.png'); bpy.ops.render.render(write_still=True)
    # the lander's own shadow, looked at along the sunlight
    clear(); m = bpy.data.materials.new('k')
    def add(o): o.data.materials.append(m)
    P = bpy.ops.mesh; P.primitive_cylinder_add(vertices=8, radius=2.1, depth=1.6, location=(0, 0, 2.6)); add(bpy.context.object); P.primitive_cylinder_add(vertices=10, radius=1.45, depth=2.3, location=(0, 0, 4.6)); add(bpy.context.object); P.primitive_cone_add(radius1=.8, radius2=.35, depth=1, location=(0, 0, 1.4)); add(bpy.context.object); P.primitive_uv_sphere_add(radius=.5, location=(1.1, .7, 6.1)); add(bpy.context.object)
    def rod(a, b, r=.09):
        import mathutils; a, b = mathutils.Vector(a), mathutils.Vector(b); P.primitive_cylinder_add(radius=r, depth=(b-a).length, location=(a+b)/2, rotation=(b-a).to_track_quat('Z', 'Y').to_euler()); add(bpy.context.object)
    for k in range(4): c, s = math.cos(k*math.pi/2), math.sin(k*math.pi/2); rod((2*c, 2*s, 3.2), (4.1*c, 4.1*s, .1), .11); rod((1.7*c-.9*s, 1.7*s+.9*c, 2), (3.6*c, 3.6*s, .8)); rod((1.7*c+.9*s, 1.7*s-.9*c, 2), (3.6*c, 3.6*s, .8)); P.primitive_cylinder_add(radius=.46, depth=.12, location=(4.1*c, 4.1*s, .06)); add(bpy.context.object)
    P.primitive_plane_add(size=11, location=(0, 0, 0)); bpy.ops.object.delete()
    to = light(1); engine(256, 256, 16); S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; ortho(11, 0, 0, 0); c = S.camera; c.location = to*60+__import__('mathutils').Vector((0, 0, 3)); c.rotation_euler = to.to_track_quat('Z', 'Y').to_euler(); S.render.filepath = os.path.join(OUT, PLACE+'-shadow.png'); bpy.ops.render.render(write_still=True)
print('DONE')
