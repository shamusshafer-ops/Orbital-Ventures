"""The parts of the lander workshop (OV-B1). blender -b --factory-startup -P lander_kit.py -- <out folder>
Writes lander-kit.json (meshes) and thumb-<part>.png. The stock base, cabin and bell are cut from lander.py, so both landers match.
A part for the hull is modelled with x pointing out of the hull and z up, from the point where it is fixed. A deck part stands on z = 0."""
import os, sys, math
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lander.py')).read()
def cut(a, b): i = SRC.index(a); return SRC[i:SRC.index(b, i)]
exec(SRC[:SRC.index('# --- the descent stage')])
a = bpy.data.materials.new('cell'); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.03, .06, .20, 1); b.inputs['Roughness'].default_value = .25; b.inputs['Metallic'].default_value = .4; M['cell'] = a; MATS.append(('cell', (.03, .06, .20), .25, .4))
def part(name): global PART, PIECE; PART = name; PIECE = 0
def piece(i): global PIECE; PIECE = i
# --- things that move. A piece keeps its number in the fourth byte of each normal; src/joints.js turns the pieces about the points noted in JOINTS ---
def gpt(v): v = V(v); return [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]                  # Blender's way round to the game's
def gimbal(c, d, r, bowl='white', az=180, el=(-10, 90), arm=.40):
    """A dish of radius r that turns: a motor and a fork that swing round z at c (piece 1), and a bowl that nods between its arms (piece 2). d is how it is drawn, in the plane of x and z."""
    c = V(c); D = V(d).normalized(); w = arm*r; back = D*r*.30
    piece(1); lathe([(0, -.62*r), (.20*r, -.62*r), (.23*r, -.58*r), (.23*r, -.44*r), (.20*r, -.40*r), (0, -.40*r)], c, (0, 0, 1), 'grey', 24); box(c+V((0, 0, -.38*r)), (.26*r, 2*w+.10*r, .09*r), 'silver', bev=.012*r)
    for s in (-1, 1): box(c+V((0, s*w, -.17*r)), (.17*r, .07*r, .50*r), 'silver', bev=.012*r); lathe([(0, -.06*r), (.11*r, -.06*r), (.11*r, .06*r), (0, .06*r)], c+V((0, s*w, 0)), (0, 1, 0), 'grey', 18)
    piece(2); rod(c+V((0, -w, 0)), c+V((0, w, 0)), .045*r, 'silver', 12); rod(c, c+back, .10*r, 'grey', 14); lathe([(0, -.05*r), (.17*r, -.05*r), (.20*r, .0), (0, .01*r)], c+back, D, 'grey', 20)
    lathe([(0, 0), (.30*r, .028*r), (.65*r, .125*r), (.98*r, .30*r), (r, .325*r), (.97*r, .325*r), (.64*r, .155*r), (.30*r, .055*r), (0, .022*r)], c+back, D, bowl, 40); lathe([(.985*r, .30*r), (1.015*r, .315*r), (.985*r, .335*r)], c+back, D, 'silver', 40)
    u = V((0, 1, 0)); t = D.cross(u).normalized(); tip = c+back+D*r*.70; at = lambda a, k, h: c+back+D*h*r+(u*math.cos(a)+t*math.sin(a))*k*r
    for i in range(8): a = math.radians(45*i+22.5); rod(at(a, .16, -.03), at(a, .62, .085), .020*r, 'silver', 6)        # ribs on its back
    for i in range(3): a = math.radians(120*i+90); rod(at(a, .74, .19), tip, .016*r, 'silver', 6)
    lathe([(0, .05*r), (.07*r, .05*r), (.11*r, -.05*r), (0, -.07*r)], tip, D, 'black', 16); rod(c+back, tip-D*.05*r, .012*r, 'grey', 6)
    piece(0); JOINTS[PART] = {'k': 'dish', 'at': gpt(c), 'd': gpt(D), 'az': az, 'el': list(el)}
# --- bases, cabins and the bell: these keep the lander's own coordinates ---
part('base_oct'); exec(cut('oct8 = ', 'box((2.42, 0, 3.08)'))
part('base_drum')
lathe([(0, 1.40), (1.90, 1.40), (2.0, 1.48), (2.0, 3.0), (1.92, 3.08), (0, 3.08)], (0, 0, 0), (0, 0, 1), 'foil', 48)
for z in (1.62, 2.24, 2.86): lathe([(2.0, -.05), (2.035, -.04), (2.035, .04), (2.0, .05)], (0, 0, z), (0, 0, 1), 'silver', 48)
for i in range(16):
    a = math.radians(22.5*i+11.25); box((2.01*math.cos(a), 2.01*math.sin(a), 2.24), (.04, .10, 1.4), 'amber' if i % 4 else 'black', (0, 0, a), .008)
lathe([(0, .0), (1.6, .0), (1.6, .05), (0, .05)], (0, 0, 3.08), (0, 0, 1), 'black', 40)
part('base_truss')
for i in range(4):
    a = math.radians(45+90*i); ball((1.12*math.cos(a), 1.12*math.sin(a), 2.2), .74, 'foil' if i % 2 else 'silver', n=28); lathe([(.755, -.04), (.775, 0), (.755, .04)], (1.12*math.cos(a), 1.12*math.sin(a), 2.2), (0, 0, 1), 'black', 28)
rim = [V((2.0*math.cos(math.radians(22.5+45*i)), 2.0*math.sin(math.radians(22.5+45*i)), 0)) for i in range(8)]
for i in range(8):
    p, q_ = rim[i], rim[(i+1) % 8]
    for z in (1.45, 3.0): rod(p+V((0, 0, z)), q_+V((0, 0, z)), .045, 'silver', 8)
    rod(p+V((0, 0, 1.45)), p+V((0, 0, 3.0)), .045, 'silver', 8); rod(p+V((0, 0, 1.45)), q_+V((0, 0, 3.0)), .026, 'white', 6); rod(p*.18+V((0, 0, 3.0)), p+V((0, 0, 3.0)), .035, 'silver', 6); rod(p*.18+V((0, 0, 1.5)), p+V((0, 0, 1.45)), .035, 'silver', 6)
lathe([(0, 0), (1.95, 0), (1.95, .05), (0, .05)], (0, 0, 3.02), (0, 0, 1), 'grey', 8); lathe([(0, 0), (.36, 0), (.36, 1.55), (0, 1.55)], (0, 0, 1.45), (0, 0, 1), 'grey', 24)
part('bell'); exec(cut("lathe([(.30, 0), (.34, -.12)", '\n# --- four legs'))
part('cabin_std'); exec(cut('half = [', 'for sx in (-1, 1):\n    for sy')); exec(cut('for p, q_ in (((-1.1', '# --- export'))
part('cabin_open')                                                       # nothing round the crew but a rail and their suits
lathe([(0, 3.14), (1.55, 3.14), (1.62, 3.2), (1.62, 3.9), (1.55, 3.96), (0, 3.96)], (0, 0, 0), (0, 0, 1), 'silver', 8)
for s in (-1, 1): ball((-.75, s*.62, 4.42), .5, 'grey', n=24); lathe([(.51, -.03), (.53, 0), (.51, .03)], (-.75, s*.62, 4.42), (0, 0, 1), 'black', 24)
box((.35, 0, 3.99), (1.9, 2.2, .05), 'grey', bev=.01)
for s in (-1, 1):
    for x in (1.25, .25, -.2): rod((x, s*1.1, 3.98), (x, s*1.1, 5.0), .022, 'silver', 8)
    rod((-.2, s*1.1, 5.0), (1.25, s*1.1, 5.0), .022, 'silver', 8); rod((-.2, s*1.1, 4.5), (1.25, s*1.1, 4.5), .016, 'silver', 8)
    box((-.18, s*.5, 4.75), (.16, .46, 1.3), 'white', bev=.03); box((-.08, s*.5, 4.3), (.3, .46, .10), 'black', bev=.02)
rod((1.25, -1.1, 5.0), (1.25, 1.1, 5.0), .022, 'silver', 8); box((1.12, 0, 4.72), (.16, .9, .42), 'black', (0, math.radians(-22), 0), .02); rod((1.18, 0, 3.98), (1.16, 0, 4.55), .06, 'silver')
for y in (-.25, .0, .25): box((1.03, y, 4.76), (.02, .17, .22), 'glass', (0, math.radians(-22), 0), .004)
# --- legs. Fixed 2.3 m up; the foot is `reach` out. They ride folded against the hull: the strut hangs from its hinge with its lower half pushed in,
# and a hook holds it. Out: the hook drops, the strut swings, the braces draw out with it, and the lower half slides down and locks. ---
HINGE = (.13, 0, 2.95)
def leg(name, reach, r, metal, pad, twin=False, wide=.85, can=0):
    part(name); q = lambda v: V(v)-V((0, 0, 2.3)); P = V(HINGE); F = V((reach-.04, 0, .15)); L = (F-P).length; D = (F-P)/L; sl = L*.55; slide = min(sl-.32, L-2.12); on = lambda t, y=0: P+D*t+V((0, y, 0)); ys = (-.17, .17) if twin else (0,); w = .17 if twin else 0
    rib = lambda t, y, a, h, m: lathe([(a*.94, -h), (a, -h*.8), (a, h*.8), (a*.94, h)], q(on(t, y)), D, m, 20)
    for y in (-(w+.15*r), w+.15*r): box(q((.05, y, 2.95)), (.26, .045, .26*max(1, r)), 'grey', bev=.012)              # the hinge
    rod(q((HINGE[0], -(w+.21*r), 2.95)), q((HINGE[0], w+.21*r, 2.95)), .042*r, 'silver', 12); box(q((-.03, 0, 2.95)), (.10, 2*w+.44*r, .36), 'silver', bev=.012)
    box(q((-.01, 0, 1.66)), (.07, 2*w+.36*r, .13), 'grey', bev=.01)
    B = [((0, s*wide, 1.64), on(sl*.93, s*(w+.10*r))) for s in (-1, 1)]+[((0, s*wide*1.01, 2.90), on(sl*.50, s*(w+.10*r))) for s in (-1, 1)]
    for R, _ in B: rod(q((-.22, R[1], R[2])), q(R), .040*r, 'silver', 8); box(q((-.01, R[1], R[2])), (.07, .15, .15), 'grey', bev=.012)
    piece(4); hx = .30+.03*r                                                                                        # the hook round the folded strut
    for s in (-1, 1): box(q((hx/2, s*(w+.145*r), 1.66)), (hx, .028, .055), 'amber', bev=.006)
    box(q((hx, 0, 1.66)), (.032, 2*w+.31*r, .055), 'amber', bev=.006); rod(q((.02, -(w+.17*r), 1.66)), q((.02, w+.17*r, 1.66)), .022, 'silver', 8)
    piece(1)
    for y in ys:
        ball(q(on(0, y)), .125*r, 'grey', n=16); rod(q(on(.04, y)), q(on(sl, y)), .105*r, metal, 20); rib(.16, y, .125*r, .05, 'silver'); rib(sl*.50, y, .122*r, .045, 'black'); rib(sl*.93, y, .128*r, .055, 'black'); rib(sl-.02, y, .135*r, .055, 'silver')
        if can: rib(sl*.74, y, .165*r, .26, 'black'); rib(sl*.74, y, .172*r, .02, 'amber')
        else: rib(sl*.30, y, .109*r, .035, 'amber'); rib(sl*.72, y, .109*r, .035, 'amber')
        n = V((-D.z, 0, D.x)); rod(q(on(.2, y+.05*r))+n*.115*r, q(on(sl*.96, y+.05*r))+n*.115*r, .011, 'silver', 6)    # the line that works the lock
    for _, T in B: box(q(T), (.09*r, .05*r, .09*r), 'grey', bev=.008)
    piece(2)
    for y in ys: rod(q(on(sl-.27, y)), q(on(L-.05, y)), .070*r, 'silver', 20); rib(L-.20, y, .088*r, .06, 'black'); ball(q(on(L, y)), .088*r, 'grey', n=16)
    if twin: rod(q(on(L-.02, -w)), q(on(L-.02, w)), .05*r, 'silver', 12)
    piece(3); C_ = q((F.x, 0, 0)); lathe([(0, .19), (.10*r, .19), (.15*r, .11), (pad-.05, .10), (pad, .135), (pad+.012, .11), (pad-.09, .012), (0, 0)], C_, (0, 0, 1), metal, 36); lathe([(pad*.45, .112), (pad*.47, .125), (pad*.49, .112)], C_, (0, 0, 1), 'silver', 30)
    for i in range(6): a = math.radians(60*i+30); u = V((math.cos(a), math.sin(a), 0)); hull([C_+u*x+V((-u.y, u.x, 0))*s*.011+V((0, 0, z)) for x, z in ((.11*r, .10), (.11*r, .175), (pad-.07, .10)) for s in (-1, 1)], 'silver', 0)
    if twin: box(C_+V((0, 0, .165)), (.13, 2*w+.18*r, .08), 'grey', bev=.012)
    for i, (R, T) in enumerate(B):                                                                                  # braces: a tube on the hull and a rod on the strut, one inside the other
        R, T = q(R), q(T); u = T-R; a = (.050 if i < 2 else .038)*r; m = metal if i < 2 else 'black'; piece(5+2*i); ball(R, a*1.25, 'silver', n=12); rod(R, R+u*.56, a, m, 14); lathe([(a, -.03), (a*1.25, -.02), (a*1.25, .02), (a, .03)], R+u*.55, u, 'silver', 14); piece(6+2*i); rod(T-u*.52, T, a*.70, 'silver', 12); ball(T, a*1.1, 'silver', n=12)
    piece(0); JOINTS[name] = {'k': 'leg', 'P': gpt(q(P)), 'F': gpt(q(F)), 'slide': round(slide, 4), 'lean': .05, 'hook': gpt(q((.02, 0, 1.66))), 'B': [[gpt(q(R)), gpt(q(T))] for R, T in B]}
leg('leg_std', 1.98, 1, 'foil', .47); leg('leg_light', 1.1, .62, 'silver', .34); leg('leg_wide', 3.0, 1.05, 'white', .52); leg('leg_heavy', 1.9, 1.25, 'grey', .66, True)
# --- thrusters ---
part('rcs_quad'); c = V((.72, 0, 0)); rod((0, 0, .27), c, .04, 'silver', 8); rod((0, 0, -.3), c, .04, 'silver', 8); box(c, (.24, .24, .26), 'grey', (0, 0, math.radians(45)), .03)
JET = [(.035, .08), (.045, .14), (.085, .29), (.08, .29), (.03, .13)]
for d in ((0, 0, 1), (0, 0, -1), (0, 1, 0), (0, -1, 0)): lathe(JET, c, d, 'nozzle', 14)
part('rcs_pod'); hull([(0, s*.2, z) for s in (-1, 1) for z in (-.24, .24)]+[(.24, s*.13, z) for s in (-1, 1) for z in (-.17, .17)], 'white', .03)
for z in (-1, 1): lathe(JET, (.13, 0, z*.1), (.25, 0, z), 'nozzle', 14)
# --- fuel, power ---
part('tank_side'); ball((.52, 0, 0), .5, 'foil', n=28); lathe([(.505, -.035), (.525, 0), (.505, .035)], (.52, 0, 0), (0, 0, 1), 'black', 28)
for s in (-1, 1): rod((0, s*.3, .28), (.4, s*.2, .4), .03, 'silver'); rod((0, s*.3, -.28), (.4, s*.2, -.4), .03, 'silver')
part('tank_long'); lathe([(0, -.72), (.16, -.69), (.28, -.6), (.33, -.45), (.33, .45), (.28, .6), (.16, .69), (0, .72)], (.38, 0, 0), (0, 0, 1), 'silver', 28)
for z in (-.35, .35): lathe([(.335, -.04), (.35, 0), (.335, .04)], (.38, 0, z), (0, 0, 1), 'black', 28); box((.08, 0, z), (.2, .3, .08), 'grey')
part('battery'); box((.16, 0, 0), (.32, .62, .46), 'white', bev=.03); [box((.325, y, .0), (.02, .1, .34), 'grey', bev=.005) for y in (-.2, 0, .2)]; rod((.2, .25, .23), (.05, .25, .42), .02, 'black'); rod((.2, -.25, .23), (.05, -.25, .42), .02, 'black')
part('fuel_cell'); box((.2, 0, -.18), (.4, .8, .1), 'grey')
for y in (-.24, .24): lathe([(0, -.14), (.17, -.11), (.2, 0), (.2, .42), (.15, .52), (0, .55)], (.22, y, 0), (0, 0, 1), 'silver', 22)
box((.2, 0, .62), (.3, .7, .1), 'black', bev=.02)
part('solar'); rod((0, 0, 0), (.45, 0, .25), .035, 'silver')
for i in range(3):
    c = (.62+i*.62*math.cos(math.radians(-24)), 0, .34+i*.62*math.sin(math.radians(-24))); box(c, (.60, 1.5, .025), 'silver', (0, math.radians(24), 0), .004)
    for y in (-.56, -.19, .19, .56):
        for sx in (-.145, .145): box((c[0]+sx*math.cos(math.radians(-24))-.012, y, c[2]+sx*math.sin(math.radians(-24))+.022), (.27, .34, .012), 'cell', (0, math.radians(24), 0), 0)
# --- instruments ---
part('radar'); box((.12, 0, 0), (.24, .3, .2), 'grey', bev=.02); box((.26, 0, -.14), (.36, .5, .05), 'white', (0, math.radians(34), 0), .01); [box((.27+.004, y, -.172), (.3, .012, .012), 'black', (0, math.radians(34), 0), 0) for y in (-.16, 0, .16)]
part('camera'); rod((0, 0, 0), (.2, 0, -.04), .05, 'silver'); ball((.28, 0, -.08), .15, 'white'); 
for y in (-.06, .06): lathe([(0, .10), (.045, .10), (.055, .2), (.045, .2), (.04, .13), (0, .13)], (.28, y, -.08), (.7, 0, -.7), 'black', 16); ball((.28+.105, y, -.185), .034, 'glass', n=12)
part('dish'); lathe([(0, 0), (.13, 0), (.13, .03), (.05, .05), (.05, .47), (0, .47)], (0, 0, 0), (0, 0, 1), 'silver', 20); [rod((.12*math.cos(a), .12*math.sin(a), .02), (.04*math.cos(a), .04*math.sin(a), .30), .012, 'grey', 6) for a in (.5, 2.6, 4.7)]; gimbal((0, 0, .72), (.55, 0, .7), .385)
part('ladder')                                                           # a porch that stands still, and a ladder on the front of a leg: it goes in and out with it
Pl = V((HINGE[0], 0, .05)); Dl = V((1.94-HINGE[0], 0, .15-2.95)).normalized(); Nl = V((-Dl.z, 0, Dl.x)); al = lambda t, y: Pl+Nl*.185+Dl*t+V((0, y, 0)); piece(1)
for s in (-1, 1): rod(al(.22, s*.2), al(2.35, s*.2), .021, 'silver', 8); [rod(al(t, s*.2), al(t, s*.09)-Nl*.09, .014, 'grey', 6) for t in (.55, 1.65)]
for i in range(9): rod(al(.34+.235*i, -.2), al(.34+.235*i, .2), .016, 'silver', 8)
piece(0); JOINTS['ladder'] = {'k': 'ladder', 'P': gpt(Pl), 'D': gpt(Dl), 'lean': .05}
box((.36, 0, .02), (.72, .85, .05), 'silver', bev=.01); [rod((x, s*.42, .02), (x, s*.42, .5), .02, 'silver', 6) for s in (-1, 1) for x in (.06, .68)]; [rod((.06, s*.42, .5), (.68, s*.42, .5), .02, 'silver', 6) for s in (-1, 1)]
part('lamp'); rod((0, 0, 0), (.18, 0, 0), .03, 'silver'); lathe([(0, 0), (.06, 0), (.13, .14), (.12, .14), (.05, .02)], (.2, 0, 0), (.6, 0, -.8), 'black', 18); ball((.25, 0, -.07), .075, 'white', n=12)
part('science'); box((.24, 0, 0), (.48, .7, .56), 'white', bev=.03); box((.49, -.16, .06), (.02, .26, .3), 'foil', bev=.004); box((.49, .17, .06), (.02, .22, .3), 'grey', bev=.004); rod((.1, .3, .28), (.42, .3, .28), .02, 'black', 6); rod((.3, -.24, .28), (.3, -.24, .75), .012, 'silver', 6); ball((.3, -.24, .77), .035, 'white', n=10)
part('drill'); box((.14, 0, .0), (.28, .34, .5), 'grey', bev=.03); rod((.32, 0, .85), (.32, 0, -.75), .055, 'silver'); rod((.32, 0, -.75), (.32, 0, -1.25), .035, 'nozzle', 10, .008)
for i in range(7): lathe([(.036, -.02), (.075, 0), (.036, .02)], (.32, 0, -.78-.055*i), (0, .25, 1), 'nozzle', 12)
part('rover'); box((.10, 0, 0), (.2, 1.5, .9), 'silver', bev=.02); box((.24, 0, .06), (.08, 1.25, .62), 'grey', bev=.01)
for y in (-.52, .52):
    for z in (-.3, .3): lathe([(.10, -.09), (.22, -.10), (.25, -.05), (.25, .05), (.22, .10), (.10, .09)], (.34, y, z), (1, 0, 0), 'black', 22); lathe([(0, -.05), (.10, -.05), (.10, .05), (0, .05)], (.34, y, z), (1, 0, 0), 'silver', 14)
for y in (-.2, .2): box((.33, y, .08), (.1, .3, .4), 'white', bev=.02)
# --- OV-B1b: more hulls ---
part('base_wide')                                                        # a broad box with room for more
lathe([(0, 1.40), (2.62, 1.40), (2.72, 1.48), (2.72, 3.0), (2.64, 3.08), (0, 3.08)], (0, 0, 0), (0, 0, 1), 'silver', 12)
for i in range(12):
    a = math.radians(15+30*i); box((2.635*math.cos(a), 2.635*math.sin(a), 2.24), (.05, 1.18, 1.36), ('foil', 'amber', 'white')[i % 3], (0, 0, a), .02)
lathe([(0, 0), (2.3, 0), (2.3, .05), (0, .05)], (0, 0, 3.08), (0, 0, 1), 'black', 12)
part('base_ring')                                                        # four tanks in a ring, for a robot
for i in range(4):
    a = math.radians(45+90*i); ball((.70*math.cos(a), .70*math.sin(a), 2.15), .52, 'foil' if i % 2 else 'silver', n=26); lathe([(.53, -.03), (.55, 0), (.53, .03)], (.70*math.cos(a), .70*math.sin(a), 2.15), (0, 0, 1), 'black', 26)
for z in (1.5, 2.95): lathe([(1.22, -.05), (1.30, -.05), (1.30, .05), (1.22, .05), (1.22, -.05)], (0, 0, z), (0, 0, 1), 'silver', 32)
for i in range(8):
    a, b_ = math.radians(45*i), math.radians(45*i+45); p, q_ = V((1.26*math.cos(a), 1.26*math.sin(a), 0)), V((1.26*math.cos(b_), 1.26*math.sin(b_), 0)); rod(p+V((0, 0, 1.5)), p+V((0, 0, 2.95)), .035, 'silver', 8); rod(p+V((0, 0, 1.5)), q_+V((0, 0, 2.95)), .02, 'white', 6)
lathe([(0, 0), (1.24, 0), (1.24, .06), (0, .06)], (0, 0, 3.0), (0, 0, 1), 'grey', 32); lathe([(0, 0), (.3, 0), (.3, 1.5), (0, 1.5)], (0, 0, 1.48), (0, 0, 1), 'grey', 20)
part('cabin_long')                                                       # a drum on its side
lathe([(0, -1.9), (.9, -1.88), (1.3, -1.7), (1.42, -1.4), (1.42, 1.4), (1.3, 1.7), (.9, 1.88), (0, 1.9)], (0, 0, 4.55), (1, 0, 0), 'white', 40)
for x in (-1.25, -.42, .42, 1.25): lathe([(1.42, -.04), (1.455, -.03), (1.455, .03), (1.42, .04)], (x, 0, 4.55), (1, 0, 0), 'silver', 40)
box((0, 0, 3.24), (3.0, 1.9, .3), 'grey', bev=.03); box((1.84, 0, 4.0), (.12, .8, 1.0), 'grey', bev=.04); ball((1.93, .25, 4.0), .04, 'black', n=10)
for s in (-1, 1): lathe([(0, .02), (.24, .02), (.28, 0), (.28, -.05)], (1.80, s*.52, 4.95), (1, s*.28, .15), 'black', 20); lathe([(0, .03), (.21, .03)], (1.80, s*.52, 4.95), (1, s*.28, .15), 'glass', 20); [box((x, s*1.30, 5.1), (.62, .05, .5), 'foil', (s*math.radians(-22), 0, 0), .01) for x in (-.83, 0, .83)]
lathe([(0, 0), (.42, 0), (.45, .06), (.45, .16), (.36, .2), (0, .2)], (-.2, 0, 5.9), (0, 0, 1), 'silver', 26); rod((.9, .5, 5.8), (1.0, .7, 6.6), .012, 'silver', 6); rod((.9, -.5, 5.8), (1.0, -.7, 6.6), .012, 'silver', 6)
part('cabin_light')                                                      # a small domed shell
lathe([(0, 3.14), (1.38, 3.14), (1.46, 3.25), (1.46, 4.55), (1.30, 4.95), (.85, 5.2), (.5, 5.26), (0, 5.26)], (0, 0, 0), (0, 0, 1), 'grey', 10)
for z in (3.4, 4.5): lathe([(1.45, -.03), (1.49, 0), (1.45, .03)], (0, 0, z), (0, 0, 1), 'silver', 10)
box((1.42, 0, 3.75), (.08, .74, .82), 'silver', bev=.03); ball((1.47, .24, 3.75), .035, 'black', n=10); lathe([(0, 0), (.4, 0), (.42, .05), (.42, .12), (0, .14)], (0, 0, 5.26), (0, 0, 1), 'black', 24)
for s in (-1, 1): box((1.36, s*.42, 4.62), (.05, .5, .42), 'silver', (0, math.radians(-20), s*.3), .02); box((1.385, s*.42, 4.62), (.03, .4, .32), 'glass', (0, math.radians(-20), s*.3), .01); ball((-.6, s*1.35, 3.85), .42, 'foil', n=24)
def rocket(z):                                                           # what flies the sample home
    for i in range(3): a = math.radians(60+120*i); ball((.34*math.cos(a), .34*math.sin(a), z+.42), .30, 'silver', n=22)
    lathe([(0, 0), (.5, 0), (.5, .07), (0, .07)], (0, 0, z+.72), (0, 0, 1), 'grey', 24); lathe([(.36, 0), (.36, .34), (0, .34)], (0, 0, z+.78), (0, 0, 1), 'foil', 24); ball((0, 0, z+1.40), .32, 'amber', n=26); lathe([(.325, -.03), (.35, 0), (.325, .03)], (0, 0, z+1.40), (0, 0, 1), 'black', 26)
    lathe([(.07, .0), (.16, -.22), (.15, -.22), (.05, .0)], (0, 0, z+.2), (0, 0, 1), 'nozzle', 18); [rod((.4*math.cos(a), .4*math.sin(a), z+.75), (.75*math.cos(a), .75*math.sin(a), z+1.55), .01, 'silver', 6) for a in (.8, 2.4, 3.9, 5.5)]
part('body_return'); lathe([(0, 0), (.95, 0), (.95, .06), (.62, .10), (.62, .2), (0, .2)], (0, 0, 3.08), (0, 0, 1), 'grey', 24); lathe([(.90, .06), (.95, .06), (.95, .98), (.90, .98), (.90, .06)], (0, 0, 3.08), (0, 0, 1), 'white', 24); rocket(3.3)
part('body_deck'); lathe([(0, 3.10), (1.32, 3.10), (1.40, 3.16), (1.40, 3.90), (1.34, 3.96), (0, 3.96)], (0, 0, 0), (0, 0, 1), 'white', 8)
for i in range(8): a = math.radians(45*i); box((1.31*math.cos(a), 1.31*math.sin(a), 3.53), (.03, .72, .5), 'foil' if i % 2 else 'black', (0, 0, a), .01)
lathe([(.62, 0), (.62, .1), (0, .1)], (0, 0, 3.96), (0, 0, 1), 'grey', 24); rocket(4.02)
# --- more legs, thrusters, fuel and power ---
leg('leg_small', 1.25, .5, 'silver', .30, wide=.42); leg('leg_long', 2.05, 1.05, 'amber', .60, can=1)
part('rcs_hot'); c = V((.78, 0, 0)); rod((0, 0, .3), c, .05, 'silver', 8); rod((0, 0, -.32), c, .05, 'silver', 8); box(c, (.3, .3, .32), 'foil', (0, 0, math.radians(45)), .03); BIG = [(r*1.5, z*1.35) for r, z in JET]
for d in ((0, 0, 1), (0, 0, -1), (0, 1, 0), (0, -1, 0)): lathe(BIG, c, d, 'nozzle', 16)
part('tank_big'); lathe([(0, -.74), (.36, -.68), (.58, -.48), (.66, -.2), (.66, .2), (.58, .48), (.36, .68), (0, .74)], (.70, 0, 0), (0, 0, 1), 'foil', 32); [lathe([(.665, -.04), (.685, 0), (.665, .04)], (.70, 0, z), (0, 0, 1), 'black', 32) for z in (-.18, .18)]; [rod((0, s*.45, z), (.45, s*.4, z*.9), .035, 'silver') for s in (-1, 1) for z in (-.5, .5)]
part('battery_li'); box((.11, 0, 0), (.22, .46, .36), 'cell', bev=.03); box((.225, 0, 0), (.015, .34, .05), 'white', bev=0); rod((.1, .15, .18), (.03, .15, .30), .018, 'black', 8)
part('solar_big'); rod((0, 0, 0), (0, 0, 1.0), .035, 'silver'); box((0, 0, 1.75), (.03, 1.1, 1.5), 'silver', bev=.004)
for y in (-.36, 0, .36):
    for z in (1.2, 1.57, 1.94, 2.31): [box((s*.02, y, z), (.01, .32, .33), 'cell', bev=0) for s in (-1, 1)]
part('rtg'); rod((0, 0, 0), (.16, 0, 0), .06, 'silver'); lathe([(0, -.34), (.13, -.32), (.13, .32), (0, .34)], (.3, 0, 0), (0, 0, 1), 'grey', 18)
for i in range(8): a = math.radians(45*i); box((.3+.19*math.cos(a), .19*math.sin(a), 0), (.14, .012, .56), 'black', (0, 0, a), 0)
part('reactor'); lathe([(0, -.62), (.3, -.6), (.36, -.5), (.36, .1), (.24, .22), (.24, .4), (0, .42)], (.45, 0, 0), (0, 0, 1), 'grey', 26); lathe([(0, .42), (.62, .62), (.62, .65), (0, .47)], (.45, 0, 0), (0, 0, 1), 'white', 26); [rod((.45+.3*math.cos(a), .3*math.sin(a), .1), (.45+.5*math.cos(a), .5*math.sin(a), .6), .015, 'silver', 6) for a in [i*.785 for i in range(8)]]; [rod((0, s*.25, z), (.3, s*.25, z), .04, 'silver') for s in (-1, 1) for z in (-.4, 0)]
part('lidar'); box((.11, 0, 0), (.22, .24, .2), 'white', bev=.03); lathe([(0, .12), (.07, .12), (.09, .2), (.075, .2), (.065, .14), (0, .14)], (.12, 0, -.04), (.6, 0, -.8), 'black', 18); lathe([(0, .145), (.064, .145)], (.12, 0, -.04), (.6, 0, -.8), 'glass', 18)
# --- life support ---
part('o2_bottle'); [lathe([(0, -.40), (.10, -.37), (.14, -.28), (.14, .28), (.10, .37), (.04, .40), (.04, .46), (0, .46)], (.17, y, 0), (0, 0, 1), 'white', 20) for y in (-.16, .16)]; [box((.10, 0, z), (.2, .62, .05), 'grey', bev=.01) for z in (-.2, .2)]
part('o2_cryo'); ball((.36, 0, 0), .33, 'white', n=26); lathe([(.335, -.03), (.35, 0), (.335, .03)], (.36, 0, 0), (0, 0, 1), 'silver', 26); rod((.36, 0, .3), (.36, 0, .44), .04, 'silver'); [rod((0, s*.2, z), (.2, s*.14, z), .025, 'silver', 8) for s in (-1, 1) for z in (-.2, .2)]
part('water_tank'); hull([(x, s*.36, z) for x in (0, .3) for s in (-1, 1) for z in (-.28, .28)]+[(.38, s*.26, z) for s in (-1, 1) for z in (-.2, .2)], 'cell', .05); [box((.17, y, 0), (.38, .04, .62), 'silver', bev=.01) for y in (-.2, .2)]
part('co2_box'); box((.12, 0, 0), (.24, .5, .4), 'grey', bev=.02); [lathe([(0, 0), (.085, 0), (.085, .03), (0, .03)], (.235, y, z), (1, 0, 0), 'white', 18) for y in (-.12, .12) for z in (-.09, .1)]
part('scrubber'); box((.17, 0, 0), (.34, .7, .6), 'white', bev=.03); [box((.345, 0, z), (.02, .54, .035), 'black', bev=0) for z in (-.18, -.1, -.02, .06, .14)]; rod((.17, .26, .3), (.17, .26, .44), .05, 'silver'); rod((.17, -.26, .3), (.17, -.26, .44), .05, 'silver'); rod((.17, .26, .44), (.17, -.26, .44), .05, 'silver')
part('recycler'); box((.16, 0, 0), (.32, .8, .64), 'grey', bev=.03); [lathe([(0, -.22), (.10, -.2), (.10, .2), (0, .22)], (.36, y, .02), (0, 0, 1), m, 18) for y, m in ((-.24, 'cell'), (0, 'silver'), (.24, 'white'))]
part('o2_maker'); box((.18, 0, -.05), (.36, .72, .7), 'silver', bev=.03); lathe([(0, 0), (.16, 0), (.18, .03), (.18, .08), (0, .1)], (.36, 0, .02), (1, 0, 0), 'white', 24); ball((.2, 0, .42), .14, 'white', n=18); [rod((.36, s*.27, -.3), (.36, s*.27, .2), .025, 'foil', 8) for s in (-1, 1)]
part('garden'); lathe([(0, -.85), (.4, -.8), (.5, -.6), (.5, .6), (.4, .8), (0, .85)], (.48, 0, 0), (0, 1, 0), 'white', 26); [lathe([(.505, -.12), (.515, -.12), (.515, .12), (.505, .12)], (.48, y, 0), (0, 1, 0), 'glass', 26) for y in (-.38, 0, .38)]
part('airlock'); lathe([(0, -1.0), (.42, -.95), (.5, -.8), (.5, .7), (.42, .85), (0, .9)], (.52, 0, 0), (0, 0, 1), 'white', 28); box((1.01, 0, -.05), (.08, .56, 1.2), 'grey', bev=.05); lathe([(0, .02), (.1, .02), (.12, 0)], (1.05, 0, .28), (1, 0, 0), 'glass', 16); rod((1.07, -.14, -.05), (1.07, .14, -.05), .02, 'black', 8); box((.1, 0, 0), (.2, .8, 1.5), 'silver', bev=.02)
part('room')
for i in range(4): lathe([(.55, -.24), (.70, -.14), (.74, 0), (.70, .14), (.55, .24)], (.25+i*.40, 0, 0), (1, 0, 0), 'white', 26)
lathe([(0, -.05), (.56, -.05), (.56, 1.75), (.4, 1.82), (0, 1.82)], (0, 0, 0), (1, 0, 0), 'grey', 26); lathe([(0, 0), (.17, 0), (.2, -.03)], (1.85, 0, .05), (1, 0, 0), 'black', 18)
part('shelter'); hull([(x, s*(.75-x*.3), z) for x in (0, .42) for s in (-1, 1) for z in (-.55, .55)], 'foil', .05); [box((.43, y, 0), (.05, .3, .9), 'black', bev=.02) for y in (-.36, 0, .36)]
# --- work ---
part('seismo'); box((.14, 0, 0), (.28, .4, .3), 'silver', bev=.02); lathe([(0, 0), (.15, 0), (.13, .12), (0, .16)], (.16, 0, .15), (0, 0, 1), 'foil', 20); [box((.29, s*.2, .0), (.02, .34, .24), 'cell', (0, 0, s*.5), 0) for s in (-1, 1)]
part('reflector'); box((.08, 0, 0), (.08, .5, .5), 'grey', (0, math.radians(-15), 0), .01); [lathe([(0, 0), (.045, 0), (.05, .012)], (.125+z*.26, y, z), (1, 0, .27), 'glass', 10) for y in (-.17, -.057, .057, .17) for z in (-.17, -.057, .057, .17)]
part('flag'); rod((.0, 0, 0), (.14, 0, 0), .02, 'silver', 8); rod((.14, 0, -.3), (.14, 0, 1.0), .014, 'silver', 8); rod((.14, 0, .98), (.14, .62, .98), .01, 'silver', 6); box((.14, .31, .78), (.012, .6, .38), 'white', bev=0); box((.14, .31, .78), (.018, .6, .12), 'amber', bev=0)
part('telescope'); rod((0, 0, 0), (0, 0, .35), .05, 'silver'); lathe([(0, -.4), (.17, -.4), (.17, .45), (.14, .45), (.14, -.3), (0, -.3)], (0, 0, .62), (.5, 0, .85), 'white', 26); lathe([(.172, -.03), (.19, 0), (.172, .03)], (0, 0, .62), (.5, 0, .85), 'black', 26); box((0, .2, .5), (.16, .14, .26), 'grey', bev=.02)
part('buggy'); box((.12, 0, 0), (.12, 1.7, .8), 'silver', bev=.02); [box((.24, y, .05), (.14, .42, .46), 'white', bev=.03) for y in (-.28, .28)]; rod((.2, -.8, .42), (.2, .8, .42), .025, 'silver', 8); rod((.2, .72, -.2), (.6, .72, .35), .02, 'silver', 8); lathe([(.0, .0), (.2, .07), (.21, .07), (0, -.01)], (.62, .72, .38), (.8, 0, .5), 'white', 20)
for y in (-.66, .66):
    for z in (-.38, .38): lathe([(.20, -.10), (.31, -.10), (.34, -.05), (.34, .05), (.31, .10), (.20, .10)], (.32, y, z), (1, 0, 0), 'black', 24); lathe([(.0, -.03), (.21, -.03), (.21, .03), (0, .03)], (.32, y, z), (1, 0, 0), 'silver', 12)
part('arm'); box((.08, 0, 0), (.16, .24, .24), 'grey', bev=.02); rod((.16, 0, .05), (.85, 0, .25), .035, 'silver'); ball((.85, 0, .25), .06, 'black', n=12); rod((.85, 0, .25), (1.25, 0, -.75), .03, 'silver'); lathe([(0, 0), (.09, -.03), (.10, -.2), (.08, -.2), (.07, -.05)], (1.25, 0, -.75), (-.35, 0, 1), 'nozzle', 14)
part('minirover'); box((.06, 0, 0), (.1, .7, .5), 'silver', bev=.01); box((.2, 0, .02), (.16, .46, .32), 'foil', bev=.02); box((.29, 0, .02), (.02, .5, .36), 'cell', bev=0)
for y in (-.29, .29):
    for z in (-.17, .02, .21): lathe([(0, -.045), (.075, -.045), (.075, .045), (0, .045)], (.22, y, z), (0, 1, 0), 'black', 14)
part('spectro'); box((.10, 0, 0), (.2, .3, .22), 'foil', bev=.02); rod((.2, 0, 0), (.36, 0, -.06), .05, 'white'); rod((.36, 0, -.06), (.40, 0, -.075), .06, 'black'); rod((.1, .1, .1), (.1, .1, .5), .012, 'silver', 6); ball((.1, .1, .52), .03, 'white', n=8)
# --- against heat, cold and pressure (OV-X7d) ---
part('foil_wrap'); random.seed(5)                                         # a quilt of crinkled foil, tied down at the seams
N_ = 9; gx = [[(.045+random.uniform(-.014, .014)*(0 < i < N_ and 0 < j < N_)+.022*math.sin(math.pi*((i*3/N_) % 1))*math.sin(math.pi*((j*2/N_) % 1)), -.33+.66*i/N_, -.28+.56*j/N_) for j in range(N_+1)] for i in range(N_+1)]
raw([q_ for r_ in gx for q_ in r_], [(i*(N_+1)+j, (i+1)*(N_+1)+j, (i+1)*(N_+1)+j+1, i*(N_+1)+j+1) for i in range(N_) for j in range(N_)], 'foil'); box((.02, 0, 0), (.04, .66, .56), 'foil', bev=.01)
for y in (-.33, -.11, .11, .33): rod((.05, y, -.28), (.05, y, .28), .008, 'silver', 6)
for y in (-.22, 0, .22):
    for z in (-.14, .14): lathe([(0, .012), (.018, .008), (.022, 0)], (.055, y, z), (1, 0, 0), 'silver', 10)
part('packing'); hull([(x, s*(.34-x*.3), z*(.29-x*.3)) for x in (0, .15) for s in (-1, 1) for z in (-1, 1)], 'white', .02); box((.155, 0, 0), (.012, .5, .4), 'grey', bev=.004)
for y in (-.2, 0, .2): box((.165, y, 0), (.012, .15, .34), 'silver', bev=.004)
for y in (-.24, .24):
    for z in (-.19, .19): rod((.15, y, z), (.175, y, z), .016, 'black', 8)
part('pellets'); box((.02, 0, 0), (.04, .26, .26), 'grey', bev=.01)
for y in (-.065, .065):
    for z in (-.065, .065): lathe([(0, .085), (.03, .08), (.042, .06), (.042, 0), (.05, 0)], (.04, y, z), (1, 0, 0), 'amber', 16); lathe([(.043, .02), (.047, .03), (.043, .04)], (.04, y, z), (1, 0, 0), 'silver', 16)
part('radiator'); box((.17, 0, 0), (.02, .66, .54), 'white', bev=.006); [box((.186, -.27+.09*i, 0), (.016, .012, .52), 'silver', bev=0) for i in range(7)]
for z in (-.19, .19): rod((.15, -.31, z), (.15, .31, z), .014, 'silver', 8); [rod((0, y, z), (.16, y, z), .016, 'grey', 8) for y in (-.22, .22)]
rod((.15, .31, -.19), (.15, .31, .19), .014, 'silver', 8)
part('salt_block'); box((.12, 0, 0), (.24, .36, .34), 'silver', bev=.035); [box((.245, y, 0), (.018, .02, .26), 'grey', bev=0) for y in (-.12, -.06, 0, .06, .12)]; lathe([(0, .04), (.03, .04), (.03, 0), (.045, 0)], (.12, 0, .17), (0, 0, 1), 'black', 12)
for s in (-1, 1): box((.03, s*.19, 0), (.06, .04, .24), 'grey', bev=.008)
part('deep_shell'); ball((.48, 0, 0), .46, 'silver', n=32); lathe([(.462, -.04), (.50, -.035), (.50, .035), (.462, .04)], (.48, 0, 0), (0, 0, 1), 'silver', 36)
for i in range(16): a_ = math.radians(22.5*i); rod((.48+.482*math.cos(a_), .482*math.sin(a_), -.055), (.48+.482*math.cos(a_), .482*math.sin(a_), .055), .013, 'black', 6)
lathe([(.10, -.01), (.14, .0), (.14, .035), (.10, .045)], (.83, 0, .29), (.77, 0, .64), 'grey', 24); lathe([(0, .02), (.10, .02)], (.83, 0, .29), (.77, 0, .64), 'glass', 24)
for s in (-1, 1): rod((0, s*.34, -.3), (.36, s*.3, -.27), .035, 'grey'); rod((0, s*.34, .3), (.36, s*.3, .27), .035, 'grey')
part('cooler'); box((.06, 0, -.19), (.12, .44, .14), 'grey', bev=.015); lathe([(0, -.20), (.12, -.19), (.14, -.15), (.14, .05), (.12, .09), (.07, .10), (.07, .2), (0, .21)], (.2, -.06, .02), (0, 0, 1), 'silver', 26)
for i in range(6): lathe([(.14, -.006), (.185, -.006), (.185, .006), (.14, .006)], (.2, -.06, -.12+i*.032), (0, 0, 1), 'nozzle', 26)
rod((.2, .06, .1), (.2, .18, .1), .018, 'foil', 8); rod((.2, .18, .1), (.2, .18, -.14), .018, 'foil', 8); rod((.2, .18, -.14), (.05, .18, -.19), .018, 'foil', 8); lathe([(0, 0), (.04, 0), (.045, .02), (.045, .06), (0, .07)], (.2, -.06, .23), (0, 0, 1), 'black', 16)
part('float')                                                            # a bag round foam, strapped to a light frame (OV-X7g)
for s in (-1, 1): box((.035, s*.24, 0), (.07, .07, .80), 'silver', bev=.012); [rod((.05, s*.24, z), (.20, s*.17, z), .022, 'silver', 8) for z in (-.30, .30)]
R_, H_, C_ = .46, .53, (.56, 0, 0); pr = [(0, -H_)]+[(R_*math.sin(a_), -H_+.30-.30*math.cos(a_)) for a_ in [math.pi/2*i/8 for i in range(1, 9)]]
for i in range(1, 24): z = -H_+.30+(2*H_-.60)*i/24; pr.append((R_*(1+.018*abs(math.sin(math.pi*4*i/24))), z))  # it bulges a little between its straps
pr += [(R_*math.cos(a_), H_-.30+.30*math.sin(a_)) for a_ in [math.pi/2*i/8 for i in range(0, 8)]]+[(0, H_)]
lathe(pr, C_, (0, 0, 1), 'amber', 40)
for z in (-.20, 0, .20): lathe([(R_+.004, -.035), (R_+.020, -.030), (R_+.020, .030), (R_+.004, .035)], (.56, 0, z), (0, 0, 1), 'black', 40); box((.56+R_+.022, 0, z), (.03, .10, .085), 'silver', bev=.008)
for a_ in (0, 90, 180, 270):                                             # seams
    c_, s_ = math.cos(math.radians(a_+45)), math.sin(math.radians(a_+45)); rod((.56+(R_+.006)*c_, (R_+.006)*s_, -.23), (.56+(R_+.006)*c_, (R_+.006)*s_, .23), .008, 'white', 6)
lathe([(0, .05), (.035, .045), (.05, .02), (.05, 0), (.09, -.006)], (.56, 0, H_-.005), (0, 0, 1), 'grey', 20); lathe([(0, .02), (.018, .015), (.018, 0)], (.56, 0, H_+.045), (0, 0, 1), 'black', 12)
# --- export with lander.py's own packer, then a picture of each ---
exec(cut('bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); names', 'json.dump(out')); json.dump(out, open(os.path.join(OUT, 'lander-kit.json'), 'w'), separators=(',', ':')); print('TRIS', total, {k: sum(g[1] for g in v['g'])//3 for k, v in out['parts'].items()})
R = S.render; R.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = "--no-denoise" not in sys.argv
try: pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
except Exception as e: print('CPU', e)
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); C.objects.link(cam); S.camera = cam; cd.type = 'ORTHO'; R.film_transparent = True; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; R.resolution_x = 220; R.resolution_y = 170
for at, e in (((.6, -.8, 1.1), 4), ((-.4, -1, .2), 1.4)): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; lo = bpy.data.objects.new('s', l); lo.rotation_euler = V(at).to_track_quat('Z', 'Y').to_euler(); C.objects.link(lo)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
ONLY = A[1].split(',') if len(A) > 1 and not A[1].startswith('--') else None                             # names after the folder: draw only their pictures again
for name, obs in PARTS.items():
    if ONLY and name not in ONLY: continue
    # Operator-created objects can also belong to the active child collection.
    # Isolate by object identity across the whole scene, regardless of collection.
    selected = set(obs)
    for obj in S.objects:
        if obj.type == 'MESH':
            obj.hide_render = obj not in selected
    bpy.context.view_layer.update()
    visible = {obj for obj in S.objects if obj.type == 'MESH' and not obj.hide_render}
    if visible != selected or not visible:
        raise RuntimeError('Thumbnail isolation failed for '+name)
    P = [o.matrix_world @ V(c) for o in obs for c in o.bound_box]; lo_, hi = [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]; mid_ = V([(a+b)/2 for a, b in zip(lo_, hi)]); d = V((1.1, -1.5, .75)).normalized(); cam.location = mid_+d*30; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    rt, up_ = cam.rotation_euler.to_matrix() @ V((1, 0, 0)), cam.rotation_euler.to_matrix() @ V((0, 1, 0)); cd.ortho_scale = max(max(abs((p-mid_).dot(rt)) for p in P)*2.15, max(abs((p-mid_).dot(up_)) for p in P)*2.15*220/170); R.filepath = os.path.join(OUT, 'thumb-%s.png' % name); bpy.ops.render.render(write_still=True)
print('KIT DONE')
