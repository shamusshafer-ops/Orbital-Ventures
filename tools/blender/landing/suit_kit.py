"""The astronaut outside (OV-P4d-3): a suit in ten pieces that src/walk.js moves at the joints, what is worn on the back, the gas gun, the open hatch and a bent docking port.
blender -b --factory-startup -P suit_kit.py -- <out folder> none [preview], then pack_kit.py <out folder> suit. Needs lander.py and lander_kit.py beside it.
In metres. Facing x, y to the left, z up (in the game: facing x, y up, z to the right). Each piece has its joint at the origin: limbs hang down from it, the helmet and torso stand on it.
Joints from the hips: neck z .56, shoulders y .225 z .47, hips y .115 z -.06, elbow .29 down, knee .42 down. Keep WALK_JOINTS in src/walk.js equal to these."""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = open(os.path.join(HERE, 'lander_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
for n, c, r, m in (('suit', (.80, .80, .77), .85, 0), ('shade', (.52, .53, .54), .85, 0), ('visor', (.95, .60, .14), .10, 1), ('accent', (.62, .13, .05), .8, 0), ('glove', (.33, .35, .38), .8, 0), ('sole', (.12, .16, .22), .8, 0), ('lamp', (.95, .95, .85), .3, 0)):
    a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c+(1,); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; M[n] = a; MATS.append((n, c, r, m))
Z = (0, 0, 1)
def soft(prof, m, s=(1, 1, 1), at=(0, 0, 0), n=32, axis=Z):               # a round body of cloth, squeezed to an oval
    o = lathe(prof, (0, 0, 0), axis, m, n); o.scale = s; o.location = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=False, scale=True); return o
def folds(z0, z1, r0, r1, n, deep=.006):                                    # cloth that bunches up: rings between two heights
    out = []
    for i in range(n*4+1):
        k = i/(n*4); out.append((r0+(r1-r0)*k+deep*math.cos(2*math.pi*k*n), z0+(z1-z0)*k))
    return out
def ring(r, z, m, w=.012, h=.028, s=(1, 1, 1), at=(0, 0, 0)): return soft([(r-.004, z-h/2), (r+w, z-h/2+.004), (r+w, z+h/2-.004), (r-.004, z+h/2)], m, s, at)

part('torso'); OV = (.80, 1.05, 1)
soft([(.0, -.13), (.09, -.125), (.155, -.09), (.178, -.03)]+folds(-.01, .10, .180, .172, 3)+[(.170, .13), (.180, .20), (.196, .30), (.205, .39), (.196, .46), (.165, .515), (.125, .545), (.105, .56), (.0, .56)], 'suit', OV)
ring(.176, .115, 'shade', .010, .035, OV); ring(.118, .555, 'silver', .016, .030)                                                                      # belt, and the ring the helmet locks in
for s in (-1, 1):
    ball((0, s*.205, .465), .098, 'suit', (.95, .95, 1.0), 24); ball((0, s*.115, -.065), .112, 'suit', (.95, .95, 1.0), 24)
    rod((.10, s*.12, .50), (.158, s*.095, .15), .013, 'shade', 8); rod((-.10, s*.12, .50), (-.13, s*.095, .15), .013, 'shade', 8)                       # harness
box((.178, 0, .30), (.085, .235, .165), 'shade', bev=.012); box((.224, 0, .325), (.012, .20, .07), 'black', bev=.004)                                  # the box on the chest with its switches
for i in range(4): box((.229, -.07+.045*i, .268), (.014, .018, .022), 'silver' if i % 2 else 'accent', bev=.003)
for y, z in ((.075, .20), (-.075, .20)):
    lathe([(0, .025), (.020, .025), (.022, .02), (.022, 0), (.028, 0), (.028, -.012)], (.150, y, z), (1, 0, 0), 'silver', 16)
    pts = [V((.170, y, z)), V((.215, y*1.7, z-.03)), V((.13, y*2.55, z-.02)), V((-.02, y*2.75, z+.05)), V((-.14, y*1.9, z+.12))]                       # hoses round to the back
    for a, b in zip(pts, pts[1:]): rod(a, b, .014, 'grey', 8); ball(b, .014, 'grey', n=8)
box((.0, .152, .50), (.09, .02, .06), 'accent', (math.radians(38), 0, 0), .004)

part('helmet')
ring(.120, .012, 'silver', .014, .034); soft([(.118, .02), (.140, .05), (.158, .10), (.163, .155), (.150, .215), (.115, .265), (.060, .293), (.0, .300)], 'suit', (1.04, .98, 1))
VC, VR = V((.014, 0, .155)), .172                                           # the gold visor: a cap of a ball in front of the face
soft([(VR*math.sin(math.radians(k*6.2)), VR*math.cos(math.radians(k*6.2))) for k in range(11)], 'visor', (1, .95, .84), VC, 44, (1, 0, 0))
for i in range(32): a, b = (2*math.pi*k/32 for k in (i, i+1)); q = lambda t: VC+V((VR*.47, VR*.89*.95*math.cos(t), VR*.89*.84*math.sin(t))); rod(q(a), q(b), .012, 'shade', 6)     # and its rim
for s in (-1, 1): box((.02, s*.166, .165), (.10, .030, .075), 'shade', bev=.010); lathe([(0, .012), (.017, .012), (.019, .006), (.019, -.02)], (.076, s*.168, .175), (1, 0, 0), 'lamp', 14)   # lamps
box((-.01, 0, .292), (.16, .05, .03), 'accent', bev=.010)

for side, s in (('l', 1), ('r', -1)):                                       # l is the left
    part('arm_'+side); soft([(.0, .055), (.050, .045), (.078, .01), (.082, -.03)]+folds(-.05, -.12, .080, .074, 3)+[(.071, -.15), (.069, -.20)]+folds(-.215, -.275, .070, .066, 3)+[(.060, -.295), (.0, -.300)], 'suit'); ring(.071, -.165, 'accent' if s == 1 else 'shade', .004, .030)
    part('fore_'+side); ball((0, 0, 0), .064, 'suit', n=20); soft([(.0, .04), (.050, .03), (.064, .0)]+folds(-.015, -.06, .064, .064, 2, .004)+[(.062, -.10), (.056, -.17), (.052, -.195), (.0, -.20)], 'suit'); ring(.052, -.200, 'silver', .012, .024)
    soft([(.046, -.210), (.048, -.235), (.043, -.26), (.0, -.265)], 'glove'); hull([(x, y, z) for x in (-.040, .040) for y in (-.022, .022) for z in (-.245, -.315)], 'glove', .012)
    for i in range(4):
        x = -.031+.0207*i; a, b, c = V((x, 0, -.310)), V((x, -s*.012, -.350)), V((x*.95, -s*.036, -.376)); rod(a, b, .0115, 'glove', 8, .0105); ball(b, .0108, 'glove', n=8); rod(b, c, .0105, 'glove', 8, .009); ball(c, .009, 'shade', n=8)
    a, b, c = V((.036, 0, -.255)), V((.064, -s*.012, -.290)), V((.062, -s*.028, -.322)); rod(a, b, .013, 'glove', 8, .012); ball(b, .012, 'glove', n=8); rod(b, c, .012, 'glove', 8, .010); ball(c, .010, 'shade', n=8)
    part('thigh_'+side); soft([(.0, .07), (.060, .06), (.098, .02), (.104, -.03)]+folds(-.05, -.11, .103, .099, 2)+[(.096, -.17), (.090, -.27)]+folds(-.31, -.40, .088, .080, 3)+[(.070, -.425), (.0, -.430)], 'suit'); box((.075, s*.035, -.22), (.045, .10, .13), 'shade', bev=.010)
    part('shin_'+side); ball((0, 0, 0), .079, 'suit', n=20); soft([(.0, .05), (.060, .04), (.079, .0)]+folds(-.02, -.07, .079, .080, 2, .005)+[(.082, -.12), (.076, -.22)]+folds(-.27, -.33, .070, .066, 2)+[(.064, -.36), (.0, -.365)], 'suit'); ring(.067, -.325, 'silver', .010, .024)
    hull([(x, y*w, z) for x, w, z in ((-.080, .8, -.355), (-.085, .9, -.425), (.055, 1, -.345), (.150, .95, -.390), (.170, .85, -.425)) for y in (-.056, .056)], 'suit', .018); hull([(x, y*w, z) for x, w in ((-.090, .85), (.06, 1.05), (.175, .85)) for y in (-.058, .058) for z in (-.425, -.452)], 'sole', .006); box((.03, 0, -.352), (.12, .125, .020), 'shade', bev=.006)

part('pack')                                                                # what keeps you alive; worn on every walk
box((-.255, 0, .300), (.185, .42, .52), 'suit', bev=.030); box((-.255, 0, .585), (.165, .36, .075), 'suit', bev=.022); box((-.350, 0, .33), (.012, .30, .32), 'shade', bev=.006); box((-.352, 0, .555), (.014, .12, .035), 'accent', bev=.004)
for s in (-1, 1): box((-.255, s*.214, .22), (.12, .012, .20), 'shade', bev=.005)
rod((-.27, .13, .61), (-.27, .13, .76), .005, 'silver', 6)
part('eye')                                                                 # where the line is hooked on
lathe([(.018, -.006), (.026, -.006), (.026, .006), (.018, .006), (.018, -.006)], (.190, -.12, .10), (0, 1, 0), 'silver', 18); rod((.150, -.12, .10), (.172, -.12, .10), .009, 'silver', 8)
part('gun')                                                                 # the gas gun: two jets on arms that pull, one that pushes. Held at the origin
rod((0, 0, -.05), (0, 0, .05), .017, 'black', 10); box((.02, 0, .062), (.13, .035, .035), 'silver', bev=.006); rod((.07, -.19, .075), (.07, .19, .075), .009, 'silver', 8); lathe([(0, 0), (.012, 0), (.022, .05), (.019, .05), (.010, .004)], (.085, 0, .062), (1, 0, 0), 'nozzle', 14)
for s in (-1, 1): lathe([(0, 0), (.009, 0), (.018, .045), (.015, .045), (.008, .004)], (.07, s*.19, .075), (-1, 0, 0), 'nozzle', 14)
for x in (-.05, .0): ball((x, 0, .115), .042, 'shade', (1.3, 1, 1), 16)

def nozzle(p, d, r=.016): lathe([(0, -.01), (r*.6, -.01), (r*.6, .0), (r*1.15, .035), (r*.95, .035), (r*.4, .004)], p, d, 'nozzle', 12)
def arms(z, x1, m):                                                         # arm rests with a handle at the end of each
    for s in (-1, 1):
        box((-.10, s*.345, z), (.34, .055, .055), m, bev=.012); box((.09+(x1-.09)/2, s*.345, z+.01), (x1-.09, .075, .030), 'shade', bev=.010); rod((x1-.03, s*.345, z+.02), (x1-.02, s*.345, z+.10), .015, 'black', 10); ball((x1-.02, s*.345, z+.105), .019, 'accent', n=12)
part('jet_1')                                                               # the first one: a frame, bottles and few jets
for s in (-1, 1):
    rod((-.40, s*.24, -.10), (-.40, s*.24, .74), .020, 'silver', 10); rod((-.40, s*.24, .02), (-.27, s*.345, .02), .016, 'silver', 8)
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
box((-.285, 0, -.045), (.215, .47, .15), 'suit', bev=.028); box((-.396, 0, -.045), (.012, .30, .08), 'black', bev=.004); box((-.398, .10, -.045), (.014, .06, .03), 'accent', bev=.003)
for s in (-1, 1):
    box((-.285, s*.250, .28), (.16, .055, .56), 'suit', bev=.018); box((-.285, s*.262, .30), (.10, .045, .40), 'shade', bev=.010)
    for z in (-.09, .56):
        for d in ((-1, 0, 0), (1, 0, 0), (0, s, 0), (0, 0, 1 if z > 0 else -1)): nozzle((-.285+d[0]*.09, s*.258+d[1]*.035, z+d[2]*(.03 if z > 0 else .03)), d, .012)
box((.262, .0, .300), (.030, .13, .10), 'black', bev=.008); box((.279, .0, .315), (.004, .10, .05), 'glass', bev=.001); rod((.262, .05, .245), (.285, .05, .215), .012, 'accent', 8)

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
part('tool'); rod((0, 0, -.07), (0, 0, .07), .016, 'accent', 10); box((.035, 0, .095), (.13, .05, .055), 'silver', bev=.008); lathe([(0, 0), (.018, 0), (.018, .05), (.010, .06), (.010, .10), (0, .10)], (.10, 0, .095), (1, 0, 0), 'grey', 12)

if 'preview' in A:                                                          # the pieces put together, to look at
    J = {'torso': (0, 0, 0), 'pack': (0, 0, 0), 'eye': (0, 0, 0), 'helmet': (0, 0, .56)}
    for sd, s in (('l', 1), ('r', -1)): J.update({'arm_'+sd: (0, s*.225, .47), 'fore_'+sd: (0, s*.225, .18), 'thigh_'+sd: (0, s*.115, -.06), 'shin_'+sd: (0, s*.115, -.48)})
    R = S.render; R.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.use_denoising = True; R.resolution_x = 760; R.resolution_y = 900; R.film_transparent = False
    try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .13, .18, 1); l = bpy.data.lights.new('s', 'SUN'); l.energy = 4; lo = bpy.data.objects.new('s', l); lo.rotation_euler = V((.7, -.6, .7)).to_track_quat('Z', 'Y').to_euler(); C.objects.link(lo)
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); C.objects.link(cam); S.camera = cam; cd.lens = 60
    for i, (jet, p) in enumerate(((None, (3.6, -2.4, .9)), ('jet_1', (-3.6, -2.6, 1.2)), ('jet_2', (-3.6, -2.6, 1.2)), ('jet_3', (-3.6, 2.6, .6)), ('jet_2', (3.4, 2.6, .9)))):
        for name, obs in PARTS.items():
            for o in obs: o.hide_render = not (name in J or name == jet)
            if name in J:
                for o in obs: o.delta_location = J[name]
        cam.location = V(p); cam.rotation_euler = (V(p)-V((-.05, 0, .02))).to_track_quat('Z', 'Y').to_euler(); R.filepath = os.path.join(OUT, 'suit%d.png' % i); bpy.ops.render.render(write_still=True)
    for obs in PARTS.values():
        for o in obs: o.hide_render = False; o.delta_location = (0, 0, 0)
exec(KIT[KIT.index('# --- export with'):].replace('lander-kit.json', 'suit-kit.json'))
