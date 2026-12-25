"""The lander's cockpit, seen by the pilot. blender -b --factory-startup -P cockpit.py -- <out folder> [scale] [samples]
Everything is laid out in the pixels of a 2400 x 1080 picture. The window and each gauge are real holes, so the game shows through them."""
import bpy, math, random, sys, os, json
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; SCALE = float(A[1]) if len(A) > 1 else 1; SPP = int(A[2]) if len(A) > 2 else 200
W, H, D = 2400, 1080, 1.3; random.seed(7)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S = bpy.context.scene; C = S.collection
def px(x, y, z=-D): k = -z/D; return ((x-W/2)/1000*k, (H/2-y)/1000*k, z)          # the picture's pixel, at any depth
def flat(x, y, z=-D): return ((x-W/2)/1000, (H/2-y)/1000, z)
# --- materials ---
def mat(name, col, rough=.6, metal=0, bump=0, bscale=900, emit=0, wear=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; c = tuple(v**2.2 for v in col)+(1,)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if bump or wear:
        tc = n.new('ShaderNodeTexCoord'); tc = tc.outputs['Object']
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; l.new(tc, t.inputs['Vector']); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .0006
        l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    if wear:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 9; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .72; l.new(tc, t.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[1].position = .68
        r.color_ramp.elements[0].color = tuple(v*(1-wear) for v in c[:3])+(1,); r.color_ramp.elements[1].color = tuple(min(1, v*(1+wear*.5)) for v in c[:3])+(1,); l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
    return m
PANEL = mat('panel', (.43, .46, .47), .62, .1, .35, 1400, wear=.3); HULL = mat('hull', (.50, .50, .47), .7, .05, .3, 500, wear=.35); DARK = mat('dark', (.22, .23, .245), .55, .2, .4, 1500); BLACK = mat('black', (.11, .115, .12), .40, .1)
STEEL = mat('steel', (.72, .72, .70), .32, 1, .15, 700); RUBBER = mat('rubber', (.07, .07, .07), .85, 0, .5, 400); LABEL = mat('label', (.88, .90, .86), .7, emit=.35); AMBER = mat('amber', (.95, .62, .18), .5, emit=1.6); GREEN = mat('green', (.35, .85, .5), .5, emit=1.2)
RED = mat('red', (.72, .10, .07), .4); YELLOW = mat('yellow', (.85, .66, .10), .5, wear=.2); CLOTH = mat('cloth', (.58, .52, .38), .9, 0, .9, 260, wear=.4); WIRE = [mat('w%d' % i, c, .5) for i, c in enumerate([(.75, .74, .70), (.16, .17, .19), (.55, .24, .13), (.24, .32, .40)])]
CLEAR = bpy.data.materials.new('clear'); CLEAR.use_nodes = True; CLEAR.node_tree.nodes.clear(); CLEAR.node_tree.links.new(CLEAR.node_tree.nodes.new('ShaderNodeHoldout').outputs[0], CLEAR.node_tree.nodes.new('ShaderNodeOutputMaterial').inputs[0])  # what the game draws through
# --- shapes ---
def rrect(x0, y0, x1, y1, r, n=7):
    P = []
    for cx, cy, a0 in ((x1-r, y0+r, -90), (x1-r, y1-r, 0), (x0+r, y1-r, 90), (x0+r, y0+r, 180)): P += [(cx+r*math.cos(math.radians(a0+90*i/n)), cy+r*math.sin(math.radians(a0+90*i/n))) for i in range(n+1)]
    return P
def circ(cx, cy, r, n=64): return [(cx+r*math.cos(2*math.pi*i/n), cy+r*math.sin(2*math.pi*i/n)) for i in range(n)]
def rounded(pts, r, n=8):
    out = []; N = len(pts)
    for i in range(N):
        a, b, c = pts[i-1], pts[i], pts[(i+1) % N]; u = [(a[k]-b[k]) for k in (0, 1)]; v = [(c[k]-b[k]) for k in (0, 1)]; lu, lv = math.hypot(*u), math.hypot(*v); q = min(r, lu*.45, lv*.45)
        p0 = [b[k]+u[k]/lu*q for k in (0, 1)]; p1 = [b[k]+v[k]/lv*q for k in (0, 1)]
        for j in range(n+1): t = j/n; out.append(tuple((1-t)**2*p0[k]+2*t*(1-t)*b[k]+t*t*p1[k] for k in (0, 1)))
    return out
def grow(P, d):
    cx = sum(p[0] for p in P)/len(P); cy = sum(p[1] for p in P)/len(P); w = max(p[0] for p in P)-min(p[0] for p in P); h = max(p[1] for p in P)-min(p[1] for p in P); return [(cx+(x-cx)*(1+2*d/w), cy+(y-cy)*(1+2*d/h)) for x, y in P]
def plate(outer, holes, z, thick, m, bevel=.002, persp=True):
    """A flat plate facing the pilot, with real holes. Holes and edges are in picture pixels at depth z."""
    cu = bpy.data.curves.new('plate', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = thick/2; cu.bevel_depth = bevel; cu.bevel_resolution = 3; k = -z/D if persp else 1
    for P in [outer]+holes:
        sp = cu.splines.new('POLY'); sp.points.add(len(P)-1); sp.use_cyclic_u = True
        for q, (x, y) in zip(sp.points, P): q.co = ((x-W/2)/1000*k, (H/2-y)/1000*k, 0, 1)
    ob = bpy.data.objects.new('plate', cu); ob.location.z = z-thick/2; C.objects.link(ob); cu.materials.append(m); return ob
def cyl(x, y, z, r, h, m, rot=(0, 0, 0), seg=28, bev=.0008):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=(x, y, z), rotation=rot); o = bpy.context.object; o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2; b.limit_method = 'ANGLE'; [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in o.data.polygons]; return o
def box(x, y, z, sx, sy, sz, m, rot=(0, 0, 0), bev=.003):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; return o
def text(s, x, y, z, size, m=LABEL, align='CENTER', rot=(0, 0, 0)):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = align; cu.align_y = 'CENTER'; cu.space_character = 1.12; cu.offset = .00025; ob = bpy.data.objects.new('t', cu); ob.location = (x, y, z); ob.rotation_euler = rot; C.objects.link(ob); cu.materials.append(m); return ob
def tube(P, r, m):
    cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; sp = cu.splines.new('NURBS'); sp.points.add(len(P)-1); sp.use_endpoint_u = True; sp.order_u = 3
    for q, p in zip(sp.points, P): q.co = tuple(p)+(1,)
    ob = bpy.data.objects.new('tube', cu); C.objects.link(ob); cu.materials.append(m); return ob
def screw(x, y, z, r=.0055):
    cyl(x, y, z, r, .003, STEEL, seg=20, bev=.0007); a = random.random()*3.14; box(x, y, z+.0016, r*1.5, .0011, .0008, BLACK, (0, 0, a), 0)
def toggle(x, y, z, up=True, m=STEEL):
    cyl(x, y, z+.002, .0082, .005, STEEL, seg=6); cyl(x, y+(.004 if up else -.004), z+.013, .0032, .024, m, (math.radians(-24 if up else 24), 0, 0), 16, .0012)
def guard(x, y, z):
    for s in (-1, 1): tube([(x+s*.015, y-.017, z), (x+s*.015, y-.014, z+.024), (x+s*.015, y+.014, z+.024), (x+s*.015, y+.017, z)], .0016, STEEL)
def knob(x, y, z, r=.016):
    cyl(x, y, z+.002, r*1.25, .004, STEEL, seg=40); o = cyl(x, y, z+.012, r, .02, BLACK, seg=22, bev=.002); a = random.uniform(-2, 2); box(x+math.sin(a)*r*.55, y+math.cos(a)*r*.55, z+.0225, .0018, r*.8, .001, LABEL, (0, 0, -a), 0)
def breaker(x, y, z, rot=(0, 0, 0)): cyl(x, y, z, .0058, .010, BLACK, rot, 18, .0012)
# --- the main panel ---
G = {'thrust': (300, 742, 500, 1034), 'ball': (546, 742, 838, 1034), 'tapes': (884, 742, 1124, 1034), 'down': (1170, 742, 1462, 1034), 'cross': (1508, 742, 1800, 1034), 'map': (1846, 742, 2100, 1034)}
LAMPS = [(620+i*196, 674, 620+i*196+180, 710) for i in range(6)]
ROUND = {'ball', 'cross'}; Z = -D
hole = {k: circ((r[0]+r[2])/2, (r[1]+r[3])/2, 146) if k in ROUND else rrect(*r, 16) for k, r in G.items()}
plate(rrect(150, 716, 2250, 1250, 20), [grow(h, 9) for h in hole.values()], Z, .02, PANEL, .003)
for k, r in G.items():
    x0, y0, x1, y1 = r; cx, cy = (x0+x1)/2, (y0+y1)/2
    plate(circ(cx, cy, 158) if k in ROUND else rrect(x0-13, y0-13, x1+13, y1+13, 22), [hole[k]], Z+.012, .016, BLACK, .004)
    X0, Y0, _ = flat(x0-2, y0-2); X1, Y1, _ = flat(x1+2, y1+2)
    for x, y in ((X0, Y0), (X1, Y0), (X0, Y1), (X1, Y1)): screw(x+(.004 if k in ROUND else -.004)*(1 if x < flat(cx, 0)[0] else -1)*(1 if k not in ROUND else -1), y, Z+(.0135 if k not in ROUND else .003))
for r_ in list(G.values())+LAMPS: x, y, _ = flat((r_[0]+r_[2])/2, (r_[1]+r_[3])/2); z = Z-.03 if r_ in G.values() else -1.268; box(x, y, z, (r_[2]-r_[0]+24)/1000, (r_[3]-r_[1]+(24 if z < Z else 8))/1000, .001, CLEAR, bev=0)
# between the gauges: switches, and a row along the bottom edge
for i, gx in enumerate((523, 861, 1147, 1485, 1823)):
    for j, gy in enumerate((800, 880, 960)): x, y, _ = flat(gx, gy); (toggle if (i+j) % 4 else knob)(x, y, Z, *([] if (i+j) % 4 == 0 else [(i*j) % 3 != 1])) if (i+j) % 4 else knob(x, y, Z, .010)
for i in range(44):
    x, y, _ = flat(300+i*42, 1066); toggle(x, y, Z, (i*7) % 5 != 0) if i % 9 != 4 else knob(x, y, Z, .011)
for sx, base in ((-1, 226), (1, 2174)):
    for j in range(4):
        x, y, _ = flat(base, 780+j*74); knob(x, y, Z, .017) if j % 2 else (toggle(x, y, Z, j == 0), guard(x, y, Z)); text(('ENG ARM', 'CABIN', 'ASCENT', 'LAMPS')[j] if sx < 0 else ('RADAR', 'DIM', 'PUMPS', 'AUDIO')[j], x, y-.030, Z+.0035, .009)
# --- the glare shield and its lamps ---
lamp_holes = [rrect(*l, 5) for l in LAMPS]
plate(rounded([(130, 664), (2270, 664), (2300, 722), (100, 722)], 14), lamp_holes, Z+.05, .012, DARK, .003)
for l in LAMPS: plate(rrect(l[0]-5, l[1]-5, l[2]+5, l[3]+5, 7), [rrect(*l, 5)], Z+.055, .006, STEEL, .0012)
tube([px(118, 662, -1.24), px(500, 658, -1.24), px(1200, 656, -1.24), px(1900, 658, -1.24), px(2282, 662, -1.24)], .010, RUBBER)
for x in (560, 1840): a, b, c = px(x, 692, -1.245); screw(a, b, c+.004, .007)
# --- the window: a wide middle pane and two side panes ---
mid = rounded([(560, 62), (1840, 62), (1930, 700), (470, 700)], 60); left = rounded([(110, 130), (500, 66), (410, 700), (60, 700)], 46); right = [(W-x, y) for x, y in reversed(left)]
ZW = -1.72; plate([(-900, -700), (3300, -700), (3300, 1500), (-900, 1500)], [mid, left, right], ZW, .05, HULL, .006)
for P in (mid, left, right):
    plate(grow(P, 24), [grow(P, 3)], ZW+.022, .018, DARK, .004); plate(grow(P, 7), [grow(P, -4)], ZW+.030, .012, RUBBER, .005)
    Q = grow(P, 15); L = [0]
    for i in range(len(Q)): L.append(L[-1]+math.dist(Q[i], Q[(i+1) % len(Q)]))
    n = max(10, int(L[-1]/92))
    for s in range(n):
        t = L[-1]*s/n; i = next(i for i in range(len(Q)) if L[i+1] >= t); u = (t-L[i])/max(1e-6, L[i+1]-L[i]); a, b = Q[i], Q[(i+1) % len(Q)]; x, y, z = px(a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u, ZW+.034); screw(x, y, z, .0062)
# frames that stand in from the hull
for x0, x1 in ((455, 533), (1867, 1945)):
    s = 1 if x0 < 1200 else -1; a = px((x0+x1)/2-s*0, 380, -1.66); box(a[0], a[1], a[2], .030, .98, .05, HULL, (0, 0, math.radians(s*-7.6)), .006)
box(*px(1200, 20, -1.60), 3.0, .055, .10, HULL, bev=.008)
# --- overhead, sides ---
a = px(1200, -38, -1.42); box(a[0], a[1], a[2], 3.2, .10, .20, DARK, (math.radians(24), 0, 0), .01)
for i in range(26):
    x, y, z = px(560+i*51, 14, -1.36)
    if i % 7 == 3: knob(x, y, z, .010)
    else: toggle(x, y, z, i % 4 != 0)
for s in (-1, 1):
    X = lambda v: W/2+s*v                                                   # mirrored
    for j in range(7):                                                       # breaker panels, turned to face the pilot
        for i in range(5):
            a = px(X(1108+i*24), 160+j*62, -1.18-(4-i)*.03); breaker(a[0], a[1], a[2]+.012, (0, math.radians(-s*36), 0))
    a = px(X(1158), 380, -1.27); box(a[0], a[1], a[2]-.012, .20, .58, .02, PANEL, (0, math.radians(-s*36), 0), .004)
    for j in range(3): a = px(X(1160), 128+j*186, -1.22); text(('BUS A', 'BUS B', 'HEATERS')[j], a[0], a[1], a[2]+.006, .012, rot=(0, math.radians(-s*36), 0))
    P = [px(X(1010+random.random()*14), y, -1.60+random.random()*.02) for y in range(-80, 760, 120)]
    for w in range(6): tube([(p[0]+s*w*.012, p[1], p[2]+random.uniform(-.004, .008)) for p in P], .0052, WIRE[w % 4])
    tube([px(X(1072), 760, -1.20), px(X(1050), 690, -1.10), px(X(1050), 560, -1.08), px(X(1072), 470, -1.18)], .011, YELLOW)   # hand hold
    a = px(X(1330), 300, -1.3); box(a[0], a[1], a[2], .25, 2.2, .7, CLOTH, (0, math.radians(-s*30), 0), .05)
# --- the hand controllers ---
for s, name in ((-1, 'THROTTLE'), (1, 'ATTITUDE')):
    a = px(1200+s*1010, 1075, -1.02); cyl(a[0], a[1]-.03, a[2], .030, .09, RUBBER, (math.radians(80), 0, 0), 32, .006); g = cyl(a[0], a[1]+.045, a[2]+.012, .021, .12, BLACK, (math.radians(72), 0, math.radians(s*-8)), 32, .010); cyl(a[0], a[1]+.108, a[2]+.034, .0085, .010, RED, (math.radians(72), 0, 0), 20, .002)
# --- light: a dim cabin, moonlight up through the window, lamps over the panel ---
def area(loc, rot, size, power, col): l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = rot; o.visible_camera = False; C.objects.link(o)
area((0, .15, -2.4), (math.radians(180), 0, 0), (3.4, 1.6), 60, (.86, .92, 1)); area((0, .62, -.72), (math.radians(28), 0, 0), (2.2, .16), 15, (1, .88, .70)); area((-1.5, .7, -.2), (math.radians(35), math.radians(-38), 0), (.5, .5), 14, (1, .82, .62)); area((1.4, .2, .3), (0, math.radians(35), 0), (.8, .8), 7, (.66, .78, 1))
for x, y in ((523, 724), (1147, 724), (1823, 724)): a = flat(x, y); l = bpy.data.lights.new('p', 'POINT'); l.energy = .12; l.color = (1, .72, .42); l.shadow_soft_size = .012; o = bpy.data.objects.new('p', l); o.location = (a[0], a[1], Z+.07); C.objects.link(o)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.03, .035, .045, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); C.objects.link(co); S.camera = co; cam.sensor_fit = 'HORIZONTAL'; cam.angle = 2*math.atan(1.2/D); cam.clip_start = .01
R = S.render; R.engine = 'CYCLES'; R.resolution_x = W; R.resolution_y = H; R.resolution_percentage = int(100*SCALE); R.film_transparent = True; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; R.image_settings.color_depth = '8'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .75
S.cycles.samples = SPP; S.cycles.use_denoising = True
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
except Exception as e: print('CPU', e)
R.filepath = os.path.join(OUT, 'cockpit.png'); bpy.ops.render.render(write_still=True)
json.dump({'w': W, 'h': H, 'gauges': G, 'lamps': LAMPS}, open(os.path.join(OUT, 'cockpit.json'), 'w'))
if '--blend' in A: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'cockpit.blend'), compress=True)
print('DONE')
