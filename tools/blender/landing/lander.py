"""The lander seen from outside, and its shadow at each place. blender -b --factory-startup -P lander.py -- <out folder> [preview]
Blender's x is ahead, y is to the left, z is up; the game's is (x, z, -y). Feet stand 4.1 m out, at height 0."""
import bpy, bmesh, math, random, sys, os, json, base64, struct
from mathutils import Vector as V
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; random.seed(11)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S = bpy.context.scene; C = S.collection
MATS = [('foil', (.83, .52, .15), .34, 1), ('black', (.035, .036, .04), .62, .2), ('silver', (.62, .63, .65), .42, .85), ('grey', (.20, .205, .215), .6, .4), ('glass', (.02, .025, .03), .06, .3), ('white', (.74, .74, .71), .75, 0), ('amber', (.50, .20, .06), .36, .9), ('nozzle', (.15, .13, .125), .45, .7)]
M = {}
for n, c, r, m in MATS:
    a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c+(1,); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; M[n] = a
PART = 'descent'; PARTS = {}; PIECE = 0; JOINTS = {}                       # PIECE: which moving piece of a part the next shapes belong to (0 stands still); JOINTS: what they turn on
def keep(o, m, bev=0, smooth=False):
    o['pc'] = PIECE; o.data.materials.clear(); o.data.materials.append(M[m]); PARTS.setdefault(PART, []).append(o)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2; b.limit_method = 'ANGLE'
    if smooth: [setattr(p, 'use_smooth', len(p.vertices) < 5) for p in o.data.polygons]
    return o
def raw(vs, fs, m, bev=0):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in vs], [], fs); me.update(); o = bpy.data.objects.new('m', me); C.objects.link(o); return keep(o, m, bev)
def hull(pts, m, bev=.02):
    bm = bmesh.new(); [bm.verts.new(p) for p in pts]; r = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=list({g for g in r['geom_interior']+r['geom_unused'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=.03, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('h', me); C.objects.link(o); return keep(o, m, bev)
def box(c, s, m, rot=(0, 0, 0), bev=.02): bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return keep(o, m, bev)
def rod(a, b, r, m, n=10, r2=None):
    a, b = V(a), V(b); bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=(b-a).length, location=(a+b)/2, rotation=(b-a).to_track_quat('Z', 'Y').to_euler()); return keep(bpy.context.object, m, 0, True)
def ball(c, r, m, s=(1, 1, 1), n=20): bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=n//2, radius=r, location=c); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return keep(o, m, 0, True)
def lathe(prof, at, axis, m, n=28):
    q = V(axis).normalized().to_track_quat('Z', 'Y'); vs = [V(at)+q @ V((r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), h)) for r, h in prof for i in range(n)]; fs = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(len(prof)-1) for i in range(n)]; o = raw(vs, fs, m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
# --- the descent stage: an eight-sided box in foil ---
oct8 = [(2.12*math.cos(math.radians(22.5+45*i))/math.cos(math.radians(22.5)), 2.12*math.sin(math.radians(22.5+45*i))/math.cos(math.radians(22.5))) for i in range(8)]
hull([(x*k, y*k, z) for x, y in oct8 for k, z in ((.985, 1.42), (1, 1.5), (1, 3.0), (.985, 3.06))], 'amber', .015)
for i in range(8):                                                       # each side is its own quilt of panels
    a, b = V(oct8[i]+(0,)), V(oct8[(i+1) % 8]+(0,)); n = ((a+b)/2).normalized(); u = (b-a); quad = i % 2 == 0; rows = [(1.53, 2.25), (2.28, 2.98)] if quad else [(1.53, 2.0), (2.03, 2.98)]
    for r, (z0, z1) in enumerate(rows):
        k = 2 if (i+r) % 3 else 1
        for c in range(k):
            p = a+u*((c+.5)/k); m = 'foil' if (i*3+r*2+c) % 5 else 'amber'
            if i in (0, 7) and r == 1: m = 'foil'
            if (i, r) in ((2, 0), (5, 1)): m = 'black'
            box(tuple(p+n*.012+V((0, 0, (z0+z1)/2))), (.06, u.length/k-.03, z1-z0-.02), m, (0, 0, math.atan2(n.y, n.x)), .012)
for i in range(8): a = V(oct8[i]+(0,)); rod(a*1.012+V((0, 0, 1.45)), a*1.012+V((0, 0, 3.05)), .028, 'silver', 6)
box((-1.2, 1.75, 2.45), (.7, .5, .8), 'white', (0, 0, math.radians(35)), .03); box((0, 0, 3.10), (3.3, 3.3, .05), 'black', (0, 0, math.radians(45)), .01)
box((2.42, 0, 3.08), (.85, .85, .05), 'silver', bev=.01)                  # the porch
for y in (-.42, .42): rod((2.1, y, 3.1), (2.1, y, 3.55), .02, 'silver', 6); rod((2.82, y, 3.1), (2.82, y, 3.45), .02, 'silver', 6); rod((2.1, y, 3.55), (2.82, y, 3.45), .02, 'silver', 6)
PART = 'bell'; lathe([(.30, 0), (.34, -.12), (.50, -.38), (.64, -.65), (.74, -.95), (.755, -.97), (.72, -.95), (.62, -.65), (.47, -.38), (.28, -.10), (.0, -.06)], (0, 0, 1.45), (0, 0, 1), 'nozzle', 36)
# --- four legs, the front one with the ladder ---
for k in range(4):
    PART = 'leg%d' % k; q = lambda x, y, z, c=round(math.cos(k*math.pi/2)), s=round(math.sin(k*math.pi/2)): (x*c-y*s, x*s+y*c, z)
    rod(q(2.18, 0, 2.95), q(3.25, 0, 1.45), .105, 'foil', 14); rod(q(3.2, 0, 1.52), q(4.06, 0, .16), .075, 'silver', 14); rod(q(3.17, 0, 1.56), q(3.29, 0, 1.39), .125, 'black', 14)
    for s in (-1, 1):
        rod(q(2.1, s*.85, 1.62), q(3.42, 0, 1.18), .05, 'foil'); rod(q(2.12, s*.86, 2.92), q(2.95, s*.12, 1.9), .038, 'black'); rod(q(2.1, s*.85, 1.62), q(2.15, s*.86, 2.9), .03, 'silver', 6)
    lathe([(.0, .17), (.10, .17), (.14, .10), (.43, .10), (.47, .13), (.48, .10), (.38, .01), (.0, .0)], q(4.1, 0, 0), (0, 0, 1), 'foil', 30)
    if k == 0:
        for s in (-1, 1): rod(q(2.46, s*.2, 2.9), q(3.86, s*.2, .72), .018, 'silver', 6)
        for i in range(9): t = i/8.5; rod(q(2.46+1.4*t, -.2, 2.9-2.18*t), q(2.46+1.4*t, .2, 2.9-2.18*t), .014, 'silver', 6)
# --- the ascent stage ---
PART = 'ascent'
half = [(1.62, .46, 3.30), (1.78, .46, 3.42), (1.78, .46, 4.42), (1.42, .46, 5.42), (.95, 1.16, 5.18), (1.18, 1.22, 4.42), (1.05, 1.18, 3.55), (.95, .9, 3.22), (.95, .55, 5.58), (.1, 1.16, 5.18), (.1, 1.28, 4.42), (.1, 1.18, 3.55), (.1, .9, 3.22), (.1, .55, 5.58)]
cab = hull([(x, s*y, z) for x, y, z in half for s in (-1, 1)], 'grey', .02)
mid = hull([(x, s*y, z) for x in (-1.25, .12) for s in (-1, 1) for y, z in ((1.3, 3.2), (1.42, 3.5), (1.42, 4.9), (1.05, 5.55), (.4, 5.75))], 'silver', .025)
hull([(x, s*y, z) for s in (-1, 1) for x, y, z in ((-1.28, 1.15, 3.35), (-1.28, 1.15, 5.2), (-1.98, 1.05, 3.5), (-1.98, 1.05, 5.05), (-1.98, .9, 5.15))], 'black', .025)      # the box at the back
ball((-.45, 1.5, 3.95), .72, 'grey', (1, .82, 1), 28); ball((-.45, -1.5, 3.95), .62, 'black', (1, .8, 1.1), 28); box((-.45, -1.52, 4.65), (1.0, .7, .5), 'silver', bev=.06); box((-.45, 1.55, 4.75), (.95, .6, .42), 'grey', bev=.06)
for x, y, z, sx, sy, sz, m in ((-.55, 0, 5.78, 1.0, .9, .08, 'black'), (-.6, .85, 5.36, 1.1, .5, .05, 'grey'), (-.6, -.85, 5.36, 1.1, .5, .05, 'black'), (.55, .85, 5.40, .7, .45, .04, 'silver')): box((x, y, z), (sx, sy, sz), m, (0 if abs(y) < .1 else math.radians(-38 if y > 0 else 38), 0, 0), .01)
lathe([(.0, .22), (.38, .22), (.40, .18), (.40, 0), (.52, -.02)], (-.5, 0, 5.78), (0, 0, 1), 'silver', 32)                                                  # the docking hatch
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); ev = cab.evaluated_get(dg)
def on(y, z, d=.012): ok, p, n, i = ev.ray_cast(V((9, y, z)), V((-1, 0, 0))); return p+n*d, n
def patch(P, m, d=.012, rim=None, r=.02):
    pts = [on(y, z, d)[0] for y, z in P]; o = raw(pts, [tuple(range(len(pts)))], m); n = o.data.polygons[0].normal
    if n.x < 0: o.data.flip_normals()
    if rim: [rod(pts[i], pts[(i+1) % len(pts)], r, rim, 8) for i in range(len(pts))]
for s in (-1, 1):
    patch([(s*.52, 5.02), (s*1.05, 4.98), (s*.55, 4.50)], 'glass', .014, 'silver', .026)                                                                     # the two front windows
    patch([(s*.52, 4.36), (s*1.1, 4.36), (s*1.1, 3.62), (s*.52, 3.5)], 'black', .010)
patch([(-.40, 4.26), (.40, 4.26), (.40, 3.46), (-.40, 3.46)], 'silver', .02, 'grey', .018); patch([(-.43, 5.30), (.43, 5.30), (.43, 4.52), (-.43, 4.52)], 'silver', .010); ball((1.86, -.28, 3.86), .035, 'black')  # hatch
box((.55, .62, 5.52), (.32, .2, .03), 'glass', (math.radians(-22), 0, 0), .005)                                                                              # the window overhead, for docking
for sx in (-1, 1):
    for sy in (-1, 1):                                                                                                                                      # sixteen little thrusters, in fours
        c = V((-.35+sx*1.22, sy*1.98, 4.35)); rod((-.35+sx*.8, sy*1.25, 4.62), c, .04, 'silver', 8); rod((-.35+sx*.8, sy*1.25, 4.05), c, .04, 'silver', 8); box(c, (.22, .22, .26), 'grey', (0, 0, math.radians(45)), .03)
        for d in ((0, 0, 1), (0, 0, -1), (sx, 0, 0), (0, sy, 0)): lathe([(.035, .08), (.045, .14), (.085, .29), (.08, .29), (.03, .13)], c, d, 'nozzle', 14)
lathe([(.0, .02), (.12, .03), (.24, .09), (.32, .18), (.325, .18), (.24, .07), (.0, -.01)], (1.3, 0, 5.86), (.85, 0, .5), 'white', 28); rod((1.05, 0, 5.5), (1.27, 0, 5.84), .05, 'grey'); rod((1.3, 0, 5.86), (1.52, 0, 5.99), .012, 'silver', 6)   # rendezvous radar
lathe([(.0, .02), (.12, .03), (.25, .09), (.34, .18), (.345, .18), (.25, .07), (.0, -.01)], (.5, -1.62, 5.75), (.5, -.35, .8), 'white', 28); rod((.35, -1.0, 5.2), (.48, -1.6, 5.72), .035, 'silver')                                                        # the dish that talks to Earth
for p, q_ in (((-1.1, .7, 5.55), (-1.2, .8, 6.75)), ((-1.1, -.7, 5.55), (-1.25, -.85, 6.6)), ((1.2, 1.0, 5.2), (1.45, 1.25, 5.75))): rod(p, q_, .014, 'white', 6, .008)
for i in range(7): y = -1.02+i*.34; box((-2.0, y, 4.3), (.03, .30, 1.35), 'grey' if i % 2 else 'black', bev=.008)
for s in (-1, 1):
    for i in range(5): box((-1.1+i*.27, s*1.435, 4.25), (.02, .02, 1.2), 'black', bev=0)
# --- export: every part as its own mesh, grouped by material ---
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); names = [m[0] for m in MATS]; out = {'mats': [[n, *c, r, m] for n, c, r, m in MATS], 'parts': {}}; total = 0
for part, obs in PARTS.items():
    groups = {}
    for o in obs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); W = o.matrix_world; N = W.to_3x3().inverted().transposed(); mi = names.index(o.data.materials[0].name); g = groups.setdefault(mi, ({}, [], [])); cn = me.corner_normals
        for t in me.loop_triangles:
            for l in t.loops:
                p = W @ me.vertices[me.loops[l].vertex_index].co; n = (N @ cn[l].vector).normalized(); key = (round(p.x*2000), round(p.z*2000), round(-p.y*2000), round(n.x*120), round(n.z*120), round(-n.y*120), o.get('pc', 0))
                if key not in g[0]: g[0][key] = len(g[0]); g[1].append(key)
                g[2].append(g[0][key])
    pos = bytearray(); nor = bytearray(); idx = bytearray(); spans = []; base = at = 0
    for mi, (_, keys, ix) in sorted(groups.items()):
        for k in keys: pos += struct.pack('<3h', *k[:3]); nor += struct.pack('<4b', *k[3:])
        for i in ix: idx += struct.pack('<I', base+i)
        spans.append([at, len(ix), mi]); at += len(ix); base += len(keys)
    assert base < 65536; b = lambda x: base64.b64encode(bytes(x)).decode(); idx = b''.join(struct.pack('<H', i) for (i,) in struct.iter_unpack('<I', idx)); out['parts'][part] = {'p': b(pos), 'n': b(nor), 'i': b(idx), 'g': spans}; total += at//3
    if part in JOINTS: out['parts'][part]['j'] = JOINTS[part]
json.dump(out, open(os.path.join(OUT, 'lander.json'), 'w'), separators=(',', ':')); print('TRIS', total, 'KB', os.path.getsize(os.path.join(OUT, 'lander.json'))//1024)
# --- pictures ---
R = S.render; R.engine = 'CYCLES'; S.cycles.use_denoising = True
try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
except Exception as e: print('CPU', e)
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); C.objects.link(cam); S.camera = cam; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; R.film_transparent = True
if 'preview' in A:
    bpy.ops.mesh.primitive_plane_add(size=200); g = bpy.context.object; g.data.materials.append(M['white']); l = bpy.data.lights.new('s', 'SUN'); l.energy = 4; l.angle = .009; lo = bpy.data.objects.new('s', l); lo.rotation_euler = V((.9, .9, .75)).to_track_quat('Z', 'Y').to_euler(); C.objects.link(lo)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1); S.cycles.samples = 48; R.resolution_x = 900; R.resolution_y = 800; cd.lens = 42
    for i, p in enumerate(((13, 6, 6), (-13, 7, 8))): cam.location = p; cam.rotation_euler = (V(p)-V((0, 0, 3.1))).to_track_quat('Z', 'Y').to_euler(); R.filepath = os.path.join(OUT, 'lander%d.png' % i); bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(g)
cd.type = 'ORTHO'; cd.ortho_scale = 11; R.resolution_x = R.resolution_y = 512; S.cycles.samples = 16; S.cycles.use_denoising = False
for place in ('tranquility', 'descartes', 'hadley', 'pole'):
    el, az = (math.radians(a) for a in json.load(open(os.path.join(OUT, place+'.json')))['sun']); to = V((-math.cos(el)*math.cos(az), math.cos(el)*math.sin(az), math.sin(el))); cam.location = to*60+V((0, 0, 3)); cam.rotation_euler = to.to_track_quat('Z', 'Y').to_euler(); R.filepath = os.path.join(OUT, place+'-shadow.png'); bpy.ops.render.render(write_still=True)
print('DONE')
