"""Bench parts: model each part, light it like a studio photograph and render one transparent picture of it, side on.
Run: blender -b --factory-startup -P tools/blender/parts.py -- [part,part] [--samples N] [--png folder] [--blend file]
Writes assets/part-art.js. A picture covers the part's own px box (w x h, the same numbers as px in src/parts.js) plus
MARGIN on every side, so parts still stack exactly. Axes: x right, z up, camera looks along +y. 1 unit = 100 px."""
import bpy, sys, os, math, json, time, base64, random
from mathutils import Vector
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, '..', '..', 'assets', 'part-art.js')
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
opt = lambda k, d=None: args[args.index(k)+1] if k in args else d
only = args[0].split(',') if args and not args[0].startswith('--') else None
MARGIN, SAMPLES, MAXPX = 8, int(opt('--samples', 96)), 640
tau = 2*math.pi

# ---------- materials ----------
MATS = {}
def lin(h): return [((c/255)/12.92 if c/255 <= .04045 else ((c/255+.055)/1.055)**2.4) for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255)]+[1]
def mat(name, col, metal=0., rough=.5, dirt=.35, grain=.12, streak=0., bump=0., coat=0., tint=None):
    """Paint or metal with uneven roughness, streaks and darker corners. `tint`: [(z, colour)] heat colours up the part."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; b = N['Principled BSDF']
    b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    geo = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); L.new(geo.outputs['Position'], mp.inputs[0])
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 9; n1.inputs['Detail'].default_value = 6; L.new(mp.outputs[0], n1.inputs['Vector'])
    m2 = N.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (38, 38, 1.2) if streak else (60, 60, 60); L.new(geo.outputs['Position'], m2.inputs[0])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1; n2.inputs['Detail'].default_value = 4; L.new(m2.outputs[0], n2.inputs['Vector'])
    def mixc(a, bcol, f):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'
        if hasattr(f, 'links'): L.new(f, x.inputs[0])
        else: x.inputs[0].default_value = f
        if hasattr(a, 'links'): L.new(a, x.inputs[6])
        else: x.inputs[6].default_value = a
        if hasattr(bcol, 'links'): L.new(bcol, x.inputs[7])
        else: x.inputs[7].default_value = bcol
        return x.outputs[2]
    base = lin(col)
    if tint:
        sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0]); mr = N.new('ShaderNodeMapRange'); zs = [z for z, _ in tint]; mr.inputs[1].default_value = min(zs); mr.inputs[2].default_value = max(zs)
        L.new(sp.outputs[2], mr.inputs[0]); cr = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], cr.inputs[0]); el = cr.color_ramp.elements; span = max(zs)-min(zs) or 1
        while len(el) < len(tint): el.new(.5)
        for e, (z, c) in zip(el, sorted(tint)): e.position = (z-min(zs))/span; e.color = lin(c)
        base = cr.outputs[0]
    r1 = N.new('ShaderNodeMapRange'); r1.inputs[1].default_value = .35; r1.inputs[2].default_value = .75; r1.inputs[3].default_value = 0; r1.inputs[4].default_value = grain*2.2; L.new(n2.outputs[0], r1.inputs[0])
    c = mixc(base, (.55, .52, .48, 1), r1.outputs[0])
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .09; ao.samples = 8
    inv = N.new('ShaderNodeMapRange'); inv.inputs[1].default_value = .35; inv.inputs[2].default_value = 1; inv.inputs[3].default_value = min(1, dirt*2); inv.inputs[4].default_value = 0; L.new(ao.outputs['AO'], inv.inputs[0])
    c = mixc(c, (.16, .14, .12, 1), inv.outputs[0]); L.new(c, b.inputs['Base Color'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs[1].default_value = .3; rr.inputs[2].default_value = .7; rr.inputs[3].default_value = max(.05, rough-.1); rr.inputs[4].default_value = min(1, rough+.14); L.new(n1.outputs[0], rr.inputs[0]); L.new(rr.outputs[0], b.inputs['Roughness'])
    if bump:
        bn = N.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = .01; L.new(n1.outputs[0], bn.inputs['Height']); L.new(bn.outputs[0], b.inputs['Normal'])
    MATS[name] = m; return m
WHITE = lambda: mat('white', 0xe4e6e3, 0, .38, .4, .09, 1, coat=.25)
CREAM = lambda: mat('cream', 0xd9d5c4, 0, .45, .4, .12, 1)
BLACK = lambda: mat('black', 0x191b1e, 0, .42, .2, .1, 1, coat=.2)
GREY = lambda: mat('grey', 0x7d868c, 0, .5, .4, .12, 1)
OLIVE = lambda: mat('olive', 0x59604a, 0, .55, .45, .16, 1)
RED = lambda: mat('red', 0xa8321f, 0, .42, .35, .1, 1, coat=.2)
YELLOW = lambda: mat('yellow', 0xd1a02a, 0, .45, .35, .12)
ALU = lambda: mat('alu', 0xc9cdd0, 1, .34, .5, .12, 1)
STEEL = lambda: mat('steel', 0x9aa0a4, 1, .3, .55, .14)
DARK = lambda: mat('dark', 0x4a4e52, 1, .42, .5, .16)
IRON = lambda: mat('iron', 0x2b2e31, .8, .5, .4, .14)
COPPER = lambda: mat('copper', 0xb8714a, 1, .32, .6, .2)
BRASS = lambda: mat('brass', 0xb99a55, 1, .35, .55, .16)
GOLD = lambda: mat('gold', 0xd59a35, 1, .24, .3, .08, bump=1.)
RUBBER = lambda: mat('rubber', 0x1b1c1d, 0, .75, .2, .1)
GLASS = lambda: mat('glass', 0x0c1a26, .2, .06, 0, 0, coat=1)
CARBON = lambda: mat('carbon', 0x26282b, .3, .5, .3, .2, 1)

# ---------- shapes ----------
OBJ = []
def mesh(name, V, F, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(34))
    ob = bpy.data.objects.new(name, me); me.materials.append(m); bpy.context.scene.collection.objects.link(ob); OBJ.append(ob); return ob
def lathe(prof, m, n=160, at=(0, 0), ribs=0, amp=0., flute=None, close=True):
    """Revolve (radius, z). `ribs` ripples the wall; `flute` limits the ripple to a (z0, z1) band."""
    k = n if not ribs else ribs*6; V = []; F = []
    for r, z in prof:
        a = amp if ribs and (not flute or flute[0] <= z <= flute[1]) else 0
        for i in range(k): t = i/k*tau; q = r+a*(abs(math.cos(t*ribs/2))-.64) if a else r; V.append((at[0]+math.cos(t)*q, at[1]+math.sin(t)*q, z))
    for j in range(len(prof)-1):
        for i in range(k): i2 = (i+1) % k; F.append((j*k+i, j*k+i2, (j+1)*k+i2, (j+1)*k+i))
    return mesh('lathe', V, F, m)
def cyl(x, y, z0, z1, r, m, r2=None, n=48, bev=.006):
    r2 = r if r2 is None else r2; b = min(bev, abs(z1-z0)*.4, r*.4, r2*.4 if r2 else 1)
    return lathe([(0, z0), (r-b, z0), (r, z0+b), (r2, z1-b), (max(0, r2-b), z1), (0, z1)], m, n, (x, y))
def torus(z, R, r, m, at=(0, 0), n=120, k=14):
    V = [(at[0]+math.cos(i/n*tau)*(R+r*math.cos(j/k*tau)), at[1]+math.sin(i/n*tau)*(R+r*math.cos(j/k*tau)), z+r*math.sin(j/k*tau)) for i in range(n) for j in range(k)]
    return mesh('torus', V, [(i*k+j, ((i+1) % n)*k+j, ((i+1) % n)*k+(j+1) % k, i*k+(j+1) % k) for i in range(n) for j in range(k)], m)
def ball(c, r, m, sz=1.): 
    n, k = 40, 20; return lathe([(max(1e-5, r*math.cos(t)), c[2]+r*sz*math.sin(t)) for t in [(-.5+j/k)*math.pi for j in range(k+1)]], m, n, (c[0], c[1]))
def pipe(pts, r, m, res=10):
    """Smooth pipe through points."""
    cu = bpy.data.curves.new('pipe', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.resolution_u = res; cu.use_fill_caps = True
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new('pipe', cu); cu.materials.append(m); bpy.context.scene.collection.objects.link(ob); OBJ.append(ob); return ob
def rod(p, q, r, m, n=20):
    p, q = Vector(p), Vector(q); d = q-p; ob = cyl(0, 0, 0, d.length, r, m, n=n, bev=r*.2); ob.location = p; ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = d.to_track_quat('Z', 'Y'); return ob
def box(c, s, m, bev=.008, rz=0.):
    x, y, z = (q/2 for q in s); V = [(a*x, b*y, d*z) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
    ob = mesh('box', V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False); ob.location = c; ob.rotation_euler[2] = rz
    if bev: md = ob.modifiers.new('b', 'BEVEL'); md.width = min(bev, min(s)*.3); md.segments = 3
    return ob
def bolts(z, R, n, r, m, h=None, at=(0, 0), off=.5):
    """Bolt heads round a flange, front half only (the back is never seen)."""
    for i in range(n):
        a = (i+off)/n*tau
        if math.sin(a) < .15: cyl(at[0]+math.cos(a)*R, at[1]+math.sin(a)*R, z-(h or r)/2, z+(h or r)/2, r, m, n=6, bev=r*.15)
def rivets(z, R, n, r, m):
    for i in range(n):
        a = (i+.5)/n*tau
        if math.sin(a) < .1: ball((math.cos(a)*R, math.sin(a)*R, z), r, m)
def onwall(R, a, z, s, m, bev=.006, out=0.):
    """A box lying on a round wall. a = angle from the camera, to the right."""
    t = math.radians(a); return box(((R+s[1]/2+out)*math.sin(t), -(R+s[1]/2+out)*math.cos(t), z), s, m, bev, t)
def panel(R, a0, a1, z0, z1, m, t=.004, n=40):
    """Painted patch or plate that follows a round wall."""
    V = []; F = []
    for z in (z0, z1):
        for i in range(n+1): q = math.radians(a0+(a1-a0)*i/n); V.append(((R+t)*math.sin(q), -(R+t)*math.cos(q), z))
    for i in range(n): F.append((i, i+1, n+2+i, n+1+i))
    return mesh('panel', V, F, m)
def text(s, R, a, z, size, m, vertical=False):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = cu.align_y = 'CENTER'; ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob)
    for v in me.vertices:
        x, y = (v.co.y, -v.co.x) if vertical else (v.co.x, v.co.y); q = math.radians(a)+x/R; v.co = ((R+.006)*math.sin(q), -(R+.006)*math.cos(q), z+y)
    me.materials.append(m); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); OBJ.append(o)

PARTS = {}
def part(w, h, pid=None):
    def deco(fn): PARTS[pid or fn.__name__] = (w, h, fn); return fn
    return deco

# ---------- engine pieces ----------
def bell(rt, re, zt, m, rc=None, zc=None, ribs=0, amp=.004, hoops=(), hoopm=None, n=36, curve=.62, z0=0., inner=True):
    """Chamber, throat and nozzle. rt/re throat and exit radius, zt throat height, rc/zc chamber radius and top."""
    P = []
    for i in range(n+1): t = i/n; P.append((rt+(re-rt)*(t**curve), zt+(z0-zt)*t))
    P = P[::-1]; body = P[:]
    if rc: body += [(rt*1.02, zt+.01), (rt*1.15, zt+.035), (rc*.92, zt+.09), (rc, zt+.13), (rc, zc-.02), (rc*.96, zc)]
    ob = lathe(body, m, 200, ribs=ribs, amp=amp, flute=(z0, zt) if ribs else None)
    if inner: lathe([(r-.012, z) for r, z in P], IRON(), 120)
    rad = lambda z: rt+(re-rt)*(((zt-z)/(zt-z0))**curve)
    for z in hoops: torus(z, rad(z)+.004, .008, hoopm or m)
    torus(z0+.008, re-.004, .010, hoopm or m); return rad
def mount(w, h, rtop=None, m=None):
    """Gimbal block and thrust frame up to the top of the box, where the tank sits."""
    m = m or DARK(); r = rtop or w*.34; cyl(0, 0, h-.03, h, r, m, n=96); bolts(h-.036, r*.9, 26, .010, STEEL(), .012); cyl(0, 0, h-.075, h-.03, .05, STEEL(), .075)
def pump(x, y, z, r, L, m=None, tilt=0):
    """Turbopump: stacked housings with volutes."""
    m = m or STEEL(); cyl(x, y, z-L/2, z+L/2, r*.62, m); torus(z+L*.22, r*.72, r*.34, m, (x, y), 60); torus(z-L*.2, r*.78, r*.36, DARK(), (x, y), 60); cyl(x, y, z+L/2, z+L/2+.03, r*.36, BRASS()); bolts(z, r*.66, 14, .008, IRON(), .012, (x, y))

# ---------- render ----------
def studio():
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SAMPLES; cy.use_denoising = "--no-denoise" not in args; cy.max_bounces = 6; cy.use_adaptive_sampling = True
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
            try: pr.compute_device_type = kind
            except TypeError: continue
            pr.get_devices(); gpu = [d for d in pr.devices if d.type == kind]
            if gpu:
                for d in pr.devices: d.use = d.type == kind
                cy.device = 'GPU'; print('GPU', kind, gpu[0].name); break
    except Exception as e: print('CPU render:', e)
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .55
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; L = nt.links; bg = N['Background']
    tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sx.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1; L.new(sx.outputs[2], mr.inputs[0])
    cr = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], cr.inputs[0]); e = cr.color_ramp.elements; e[0].color = (.012, .02, .032, 1); e[1].color = (.36, .46, .6, 1); q = e.new(.5); q.color = (.075, .11, .16, 1); L.new(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .75
    def area(p, sx, sy, power, col):
        d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size = sx; d.size_y = sy; d.energy = power; d.color = col; o = bpy.data.objects.new('a', d); o.location = p; o.rotation_euler = (Vector((0, 0, .6))-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    area((-3.6, -4.2, 2.6), 1.5, 5, 330, (1, .96, .9)); area((4.4, -1.2, 1.4), .8, 5, 170, (.62, .8, 1)); area((-4.2, 1.6, 1.2), .6, 5, 120, (.75, .88, 1)); area((1.2, -5, -1.8), 4, 1.5, 38, (.8, .9, 1)); area((0, -2, 6), 4, 3, 120, (1, 1, 1))
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; o = bpy.data.objects.new('c', cam); o.rotation_euler = (math.pi/2, 0, 0); sc.collection.objects.link(o); sc.camera = o; return sc, o, cam
def main():
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)
    sc, co, cam = studio(); data = {}
    if os.path.exists(OUT): data = json.loads(open(OUT, encoding='utf8').read().split('=', 1)[1].rstrip(';\n'))
    folder = opt('--png') or os.path.join(bpy.app.tempdir, 'parts'); os.makedirs(folder, exist_ok=True); fx = 0
    for pid, (w, h, fn) in PARTS.items():
        if only and pid not in only: continue
        t = time.time(); OBJ.clear(); random.seed(7); fn(w/100, h/100); part_models.fittings(pid, w/100, h/100); W, H = w+2*MARGIN, h+2*MARGIN; k = min(4.5, MAXPX/max(W, H))
        sc.render.resolution_x = round(W*k); sc.render.resolution_y = round(H*k); cam.ortho_scale = max(W, H)/100; co.location = (0, -12, h/200)
        f = os.path.join(folder, pid+'.webp'); s = sc.render.image_settings; s.file_format = 'WEBP'; s.color_mode = 'RGBA'; s.quality = 88; sc.render.filepath = f; bpy.ops.render.render(write_still=True)
        b = open(f, 'rb').read(); data[pid] = {'w': w, 'h': h, 'src': base64.b64encode(b).decode()}
        print('PART', pid, '%dx%d' % (sc.render.resolution_x, sc.render.resolution_y), len(b)//1024, 'KB %.1fs' % (time.time()-t), flush=True)
        if '--blend' in args:  # keep everything, in a row, for editing
            for ob in OBJ: ob.location.x += fx+w/200
            fx += w/100+.4; sc.render.resolution_x = 1920
        else:
            for ob in list(OBJ): bpy.data.objects.remove(ob)
            for me in [x for x in bpy.data.meshes if not x.users]: bpy.data.meshes.remove(me)
            MATS.clear()
    data = {k: data[k] for k in PARTS if k in data}
    with open(OUT, 'w', encoding='utf8', newline='\n') as f: f.write('window.__OV_PART_ART__='+json.dumps(data, separators=(',', ':'))+';\n')
    print('WROTE', os.path.getsize(OUT)//1024, 'KB', len(data), 'parts')
    if '--blend' in args: bpy.ops.wm.save_as_mainfile(filepath=opt('--blend'), compress=True)
sys.path.insert(0, here); sys.dont_write_bytecode = True; sys.modules['parts'] = sys.modules[__name__]
import part_models
main()
