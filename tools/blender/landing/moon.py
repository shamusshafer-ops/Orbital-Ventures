"""The ground under a lunar landing. blender -b --factory-startup -P moon.py -- <out folder> [near|mid|far|bits]
Three squares of the same land, each wider and coarser than the last. Cycles lights them from straight above with one low sun, and
that picture is the ground's colour in the game. Heights and boulders go out as plain numbers. x is the way the lander flies, z is to its right."""
import bpy, sys, os, math, json
import numpy as np
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; WHAT = A[1:] or ['near', 'mid', 'far', 'bits']
SUN_EL, SUN_AZ = 27, 48                                                    # degrees up; degrees left of straight behind
RIM = (450, 110, 30); PLAIN = 150; CX, CZ = -200, 0                        # the two landing sites, and the middle of the map
SPAN = {'near': 4096, 'mid': 16384, 'far': 98304}; PXS = {'near': 4096, 'mid': 2048, 'far': 1024}; GRID = {'near': 2048, 'mid': 1536, 'far': 1024}; SAVE = {'near': 257, 'mid': 129, 'far': 129}
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def noise(x, z, cell, seed):
    r = np.random.RandomState(seed).rand(256, 256); u, v = x/cell, z/cell; i, j = np.floor(u).astype(int), np.floor(v).astype(int); f, g = u-i, v-j; f = f*f*f*(f*(f*6-15)+10); g = g*g*g*(g*(g*6-15)+10)
    q = lambda a, b: r[(i+a) & 255, (j+b) & 255]; return (q(0, 0)*(1-f)+q(1, 0)*f)*(1-g)+(q(0, 1)*(1-f)+q(1, 1)*f)*g-.5
def craters(seed, n, lo, hi, half, cx=CX, cz=CZ, power=2.0):
    r = np.random.RandomState(seed); u = r.rand(n); R = (lo**-power+(hi**-power-lo**-power)*u)**(-1/power); return np.stack([cx+(r.rand(n)*2-1)*half, cz+(r.rand(n)*2-1)*half, R, .35+.65*r.rand(n)], 1)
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
SMALL = np.concatenate([craters(21, 170, 45, 170, 2050), craters(22, 2600, 12, 60, 2050), craters(23, 21000, 3, 14, 2050, power=2.4)])
SMALL = SMALL[(np.maximum(abs(SMALL[:, 0]), abs(SMALL[:, 1])) > PLAIN+SMALL[:, 2]*1.25) | (SMALL[:, 2] < 6)]
SMALL = SMALL[np.hypot(SMALL[:, 0]-RIM[0], SMALL[:, 1]-RIM[1]) > RIM[2]+8+SMALL[:, 2]*1.3]
HERO = np.array([[RIM[0]+178, RIM[1]+120, 215., 1.05]])                    # the crater whose rim is worth more
SMALL = SMALL[(np.hypot(SMALL[:, 0]-HERO[0, 0], SMALL[:, 1]-HERO[0, 1]) > 250) | (SMALL[:, 2] < 16)]
MIDS = craters(24, 3800, 26, 170, 8300); MIDS = MIDS[np.maximum(abs(MIDS[:, 0]-CX), abs(MIDS[:, 1]-CZ)) > 2050]   # the same peppering, farther out
def land(kind):
    n = GRID[kind]+1; half = SPAN[kind]/2; step = SPAN[kind]/GRID[kind]; x0, z0 = CX-half, CZ-half; x = x0+np.arange(n)*step; X, Zz = np.meshgrid(x, z0+np.arange(n)*step); r = np.hypot(X-CX, Zz-CZ); H = np.zeros((n, n))
    out = smooth(2500, 14000, r); H += out*(noise(X, Zz, 14000, 1)*1500+noise(X, Zz, 5200, 2)*620+noise(X, Zz, 2100, 3)*190); H += smooth(1500, 4500, r)*noise(X, Zz, 900, 4)*60
    stamp(H, x0, z0, step, BIG)
    if kind == 'mid': stamp(H, x0, z0, step, MIDS)
    if kind != 'far': H += noise(X, Zz, 260, 5)*9*smooth(150, 500, r)+noise(X, Zz, 95, 6)*2.6
    if kind == 'near':
        for c, a, sd in ((31, .9, 7), (11, .34, 8), (4.2, .13, 9)): H += noise(X, Zz, c, sd)*a
    if kind != 'far':
        L = SMALL if kind == 'near' else SMALL[SMALL[:, 2] > 14]; stamp(H, x0, z0, step, L); stamp(H, x0, z0, step, HERO)
        calm = 1-smooth(PLAIN, PLAIN+110, np.maximum(abs(X), abs(Zz))); H = H*(1-calm*.82); d = np.hypot(X-RIM[0], Zz-RIM[1]); H = H+(9.5-H)*(1-smooth(RIM[2]+3, RIM[2]+30, d))*.96
    return H, x0, z0, step
def rocks():
    r = np.random.RandomState(5); L = []
    while len(L) < 6500:
        x, z = (r.rand()*1500-700, r.rand()*820-360) if r.rand() < .72 else (r.rand()*2700-1500, r.rand()*1500-750); s = .55*(1-r.rand()*.995)**(-1/2.1); s = min(s, 7)
        near = abs(x) < 900 and abs(z) < 420
        if s < (.62 if near else 1.6): continue
        if max(abs(x), abs(z)) < PLAIN+6 or max(abs(x-RIM[0]), abs(z-RIM[1])) < RIM[2]+5: continue
        if r.rand() > (1 if math.hypot(x-HERO[0, 0], z-HERO[0, 1]) < 420 else .55): continue
        L.append((x, z, s, r.rand()*6.283, r.randint(4)))
    return L
S = bpy.context.scene
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
def soil():
    m = bpy.data.materials.new('soil'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    g = n.new('ShaderNodeNewGeometry'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = .0021; t.inputs['Detail'].default_value = 12; t.inputs['Roughness'].default_value = .62; l.new(g.outputs['Position'], t.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .32; e[1].position = .70; e[0].color = (.17, .166, .160, 1); e[1].color = (.30, .295, .285, 1); l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color']); return m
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
for kind in ('near', 'mid', 'far'):
    if kind not in WHAT: continue
    clear(); H, x0, z0, step = land(kind); n = H.shape[0]; X, Zz = np.meshgrid(x0+np.arange(n)*step, z0+np.arange(n)*step); me = bpy.data.meshes.new('land'); co = np.stack([X, -Zz, H], -1).reshape(-1, 3).astype(np.float32)
    i = np.arange(n*n, dtype=np.int32).reshape(n, n); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1); f = (n-1)**2; me.vertices.add(n*n); me.vertices.foreach_set('co', co.ravel()); me.loops.add(f*4); me.loops.foreach_set('vertex_index', q); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(0, f*4, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(f, bool)); me.update(); me.validate()
    ob = bpy.data.objects.new('land', me); S.collection.objects.link(ob); me.materials.append(soil())
    if kind == 'near':
        kinds = [rock_mesh(k) for k in range(4)]; [o.data.materials.append(me.materials[0]) for o in kinds]
        for x, z, s, a, k in rocks():
            o = bpy.data.objects.new('r', kinds[k].data); h = H[int(round((z-z0)/step)), int(round((x-x0)/step))]; o.location = (x, -z, h+s*.12); o.scale = (s, s, s); o.rotation_euler = (0, 0, a); S.collection.objects.link(o)
        for o in kinds: o.location = (0, 0, -9000)
    light(6.2); engine(PXS[kind], PXS[kind], 48); ortho(SPAN[kind], CX, -CZ, 30000); S.render.filepath = os.path.join(OUT, 'moon-'+kind+'.png'); bpy.ops.render.render(write_still=True)
    k = SAVE[kind]; g = H[::GRID[kind]//(k-1), ::GRID[kind]//(k-1)]; g = g[:k, :k]; np.round(g*(20 if kind == 'near' else 4)).clip(-32000, 32000).astype('<i2').tofile(os.path.join(OUT, 'moon-'+kind+'.i16')); print('LAND', kind, g.min(), g.max(), flush=True)
if 'bits' in WHAT:
    clear(); data = {'rocks': [[round(x, 1), round(z, 1), round(s, 2), round(a, 2), k] for x, z, s, a, k in rocks()], 'shapes': []}
    for k in range(4): o = rock_mesh(k); o.data.calc_loop_triangles(); data['shapes'].append({'v': [round(c*1000) for v in o.data.vertices for c in (v.co[0], v.co[2], -v.co[1])], 'f': [i for t in o.data.loop_triangles for i in t.vertices]})
    data['sun'] = [SUN_EL, SUN_AZ]; data['map'] = {'cx': CX, 'cz': CZ, 'span': SPAN, 'grid': SAVE}; json.dump(data, open(os.path.join(OUT, 'moon.json'), 'w'), separators=(',', ':'))
    # the soil close up: a tile that repeats, for the last hundred metres
    clear(); n = 513; r = np.random.RandomState(3); H = np.zeros((n-1, n-1)); u = np.arange(n-1)/(n-1); U, V = np.meshgrid(u, u)
    for c, a in ((8, .020), (16, .014), (32, .008), (64, .005), (128, .003)):
        g = r.rand(c, c); fx, fy = U*c, V*c; i, j = fx.astype(int), fy.astype(int); f, h = fx-i, fy-j; f = f*f*(3-2*f); h = h*h*(3-2*h); q = lambda a_, b_: g[(j+b_) % c, (i+a_) % c]; H += a*((q(0, 0)*(1-f)+q(1, 0)*f)*(1-h)+(q(0, 1)*(1-f)+q(1, 1)*f)*h-.5)
    for _ in range(210):
        cx, cy, R = r.rand(), r.rand(), .006*(1-r.rand()*.97)**(-1/1.7); R = min(R, .06); d = np.hypot((U-cx+.5) % 1-.5, (V-cy+.5) % 1-.5)/R; H += np.where(d < 2.6, bowl(d, R, .5+.5*r.rand()), 0)
    for _ in range(420): cx, cy, R = r.rand(), r.rand(), .0022*(1-r.rand()*.96)**(-1/2.2); d = np.hypot((U-cx+.5) % 1-.5, (V-cy+.5) % 1-.5)/min(R, .012); H += np.where(d < 1, np.sqrt(np.maximum(0, 1-d*d))*min(R, .012)*.9, 0)
    T = np.tile(H, (3, 3)); m = T.shape[0]; ys, xs = np.meshgrid(np.arange(m)/(n-1)-1, np.arange(m)/(n-1)-1, indexing='ij'); me = bpy.data.meshes.new('t'); co = np.stack([xs, -ys, T], -1).reshape(-1, 3).astype(np.float32); i = np.arange(m*m, dtype=np.int32).reshape(m, m); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1); f = (m-1)**2
    me.vertices.add(m*m); me.vertices.foreach_set('co', co.ravel()); me.loops.add(f*4); me.loops.foreach_set('vertex_index', q); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(0, f*4, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(f, bool)); me.update(); ob = bpy.data.objects.new('t', me); S.collection.objects.link(ob); me.materials.append(soil())
    light(6.2); engine(1024, 1024, 64); ortho(1, .5, -.5, 5); S.render.filepath = os.path.join(OUT, 'moon-soil.png'); bpy.ops.render.render(write_still=True)
    # the lander's own shadow, looked at along the sunlight
    clear(); m = bpy.data.materials.new('k')
    def add(o): o.data.materials.append(m)
    P = bpy.ops.mesh; P.primitive_cylinder_add(vertices=8, radius=2.1, depth=1.6, location=(0, 0, 2.6)); add(bpy.context.object); P.primitive_cylinder_add(vertices=10, radius=1.45, depth=2.3, location=(0, 0, 4.6)); add(bpy.context.object); P.primitive_cone_add(radius1=.8, radius2=.35, depth=1, location=(0, 0, 1.4)); add(bpy.context.object); P.primitive_uv_sphere_add(radius=.5, location=(1.1, .7, 6.1)); add(bpy.context.object)
    def rod(a, b, r=.09):
        import mathutils; a, b = mathutils.Vector(a), mathutils.Vector(b); P.primitive_cylinder_add(radius=r, depth=(b-a).length, location=(a+b)/2, rotation=(b-a).to_track_quat('Z', 'Y').to_euler()); add(bpy.context.object)
    for k in range(4): c, s = math.cos(k*math.pi/2), math.sin(k*math.pi/2); rod((2*c, 2*s, 3.2), (4.1*c, 4.1*s, .1), .11); rod((1.7*c-.9*s, 1.7*s+.9*c, 2), (3.6*c, 3.6*s, .8)); rod((1.7*c+.9*s, 1.7*s-.9*c, 2), (3.6*c, 3.6*s, .8)); P.primitive_cylinder_add(radius=.46, depth=.12, location=(4.1*c, 4.1*s, .06)); add(bpy.context.object)
    P.primitive_plane_add(size=11, location=(0, 0, 0)); bpy.ops.object.delete()
    to = light(1); engine(256, 256, 16); S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; ortho(11, 0, 0, 0); c = S.camera; c.location = to*60+__import__('mathutils').Vector((0, 0, 3)); c.rotation_euler = to.to_track_quat('Z', 'Y').to_euler(); S.render.filepath = os.path.join(OUT, 'lander-shadow.png'); bpy.ops.render.render(write_still=True)
print('DONE')
