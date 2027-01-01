"""The ship in space (OV-W5): capsules, what a capsule design changes, the living section, the transfer stage and docking gear.
blender -b --factory-startup -P ship_kit.py -- <out folder>, then pack_kit.py <out folder> ship. Needs lander.py and lander_kit.py beside it.
Real metres, z along the ship towards its nose. A capsule stands on z = 0, where its shield begins. Names ending in _1 are ONE metre in radius (and one tall
if they are a barrel); the game scales them. 'paint' and 'trim' take the colours of the company."""
import os, sys, math
KIT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lander_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
for n, c, r, m in (('paint', (.80, .80, .77), .5, .1), ('trim', (.10, .11, .12), .5, .2), ('ablator', (.20, .11, .06), .9, 0), ('foam', (.62, .30, .10), .85, 0), ('hot', (.20, .155, .17), .34, .9)):
    a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c+(1,); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; M[n] = a; MATS.append((n, c, r, m))
R_ = math.radians; Z = (0, 0, 1); O0 = (0, 0, 0)
def at(r, a, z): return (r*math.cos(R_(a)), r*math.sin(R_(a)), z)
def ring(r, z, w=.02, m='silver', n=48): lathe([(r-.004, -w/2), (r+w*.5, -w*.2), (r+w*.5, w*.2), (r-.004, w/2)], (0, 0, z), Z, m, n)
def slab(r, a, z, s, m, lean=0, bev=.008): # a plate on the side at angle a: s = out, along, up; lean: degrees the wall leans in
    box(at(r, a, z), s, m, (0, -R_(lean), R_(a)), bev)
def on(r, a, z, lean, out): # a point `out` from a leaning wall, and the wall's own directions
    n = V((math.cos(R_(lean))*math.cos(R_(a)), math.cos(R_(lean))*math.sin(R_(a)), math.sin(R_(lean)))); return V(at(r, a, z))+n*out, n
def pane(r, a, z, lean, w, h, sill='grey'): # a window: frame, glass
    slab(r+.004, a, z, (.05, w+.09, h+.09), sill, lean, .02); slab(r+.024, a, z, (.024, w, h), 'glass', lean, .012)
def quad(r, a, z, k=1, m='white'): # four small jets on a block
    p = V(at(r+.05*k, a, z)); u = V((math.cos(R_(a)), math.sin(R_(a)), 0)); s = V((-u.y, u.x, 0)); box(tuple(p), (.10*k, .24*k, .24*k), m, (0, 0, R_(a)), .012*k)
    for d in (s, -s, V(Z), -V(Z)): lathe([(.012*k, 0), (.02*k, .03*k), (.045*k, .13*k), (.04*k, .13*k), (.012*k, .03*k)], p+u*.03*k+d*.12*k, d+u*.18, 'nozzle', 14)
def bell(r, h, z, m='nozzle', n=40, throat=.26, c=(0, 0)): # hangs down from z
    pr = [(r*throat*1.15, 0), (r*throat, -.09*h)]+[(r*(throat+(1-throat)*math.sin(t*math.pi/2)**.85), -h*(.09+.91*t)) for t in [i/9 for i in range(1, 10)]]; lathe(pr+[(q[0]-.02*r, q[1]) for q in reversed(pr)], (c[0], c[1], z), Z, m, n)
    for t in (.45, .72, 1): i = min(range(len(pr)), key=lambda j: abs(pr[j][1]+h*t)); lathe([(pr[i][0], -.012*h), (pr[i][0]+.02*r, 0), (pr[i][0], .012*h)], (c[0], c[1], z+pr[i][1]), Z, 'silver', n)
def pipe(pts, r, m, n=10):
    for p, q in zip(pts, pts[1:]): rod(p, q, r, m, n); ball(tuple(q), r*1.02, m, n=10)

# --- capsules: foot radius, top radius, height: .95 .40 2.05 | 1.15 .52 2.45 | 1.95 .62 2.65 | 2.45 .80 3.05 ---
part('cap_1')                                                            # one seat: corrugated shingles, a neck and a small window
lathe([(0, 0), (.93, 0), (.95, .04), (.95, .10), (.46, 1.42), (.46, 1.45), (.44, 1.47), (.44, 2.0), (.40, 2.05), (0, 2.05)], O0, Z, 'black', 48); L = math.degrees(math.atan2(.49, 1.32))
for i in range(40):
    a = 9*i; p, q = V(at(.945-.0, a, .16)), V(at(.482, a, 1.36)); rod(p, q, .011, 'grey', 6)
for z, r in ((.55, .783), (.98, .623)): ring(r, z, .022, 'grey')
for i in range(24): rod(at(.445, 15*i, 1.50), at(.445, 15*i, 1.98), .010, 'grey', 6)
pane(.70, 0, .78, L, .26, .30); slab(.735, 90, .68, (.03, .46, .52), 'grey', L, .03); [ball(tuple(on(.735+(-.18 if s > 0 else .18)*.37, 90+t, .68+s*.2, L, .03)[0]), .014, 'silver', n=8) for s in (-1, 1) for t in (-14, 0, 14)]
for a in (45, 225): lathe([(0, 0), (.05, 0), (.045, .04), (.03, .04), (.03, .01), (0, .01)], *on(.66, a, .9, L, .0), 'nozzle', 14)
part('cap_2')                                                            # two seats: twin hatches and a nose section
lathe([(0, 0), (1.12, 0), (1.15, .05), (1.15, .12), (.62, 1.55), (.62, 1.60), (.54, 1.72), (.54, 2.36), (.52, 2.45), (0, 2.45)], O0, Z, 'black', 56); L = math.degrees(math.atan2(.53, 1.43))
for i in range(28): rod(at(1.142, 360/28*i, .2), at(.64, 360/28*i, 1.5), .010, 'grey', 6)
for y in (-24, 24):
    slab(.87, y, .90, (.05, .50, .86), 'paint', L, .05); pane(.80, y, 1.10, L, .22, .24, 'black'); rod(on(.93, y+11, .62, L, .05)[0], on(.88, y+11, .82, L, .05)[0], .014, 'silver', 8)
for z in (1.80, 2.05, 2.28): ring(.54, z, .024, 'silver')
for i in range(8): a = 45*i+22; q, n = on(.54, a, 1.95, 0, .0); lathe([(0, 0), (.04, 0), (.036, .03), (.022, .03), (.022, .01), (0, .01)], q, n, 'nozzle', 12)
slab(.90, 180, .86, (.05, .6, .6), 'grey', L, .03); ring(1.15, .09, .03, 'silver', 56)
part('cap_3')                                                            # three seats: a wide smooth cone in strips of foil
lathe([(0, 0), (1.90, 0), (1.95, .06), (1.95, .14), (.80, 2.18), (.74, 2.28), (.66, 2.34), (.64, 2.60), (.62, 2.65), (0, 2.65)], O0, Z, 'silver', 64); L = math.degrees(math.atan2(1.15, 2.04))
for i in range(24):
    for z0, z1 in ((.20, .95), (1.0, 1.62), (1.67, 2.12)): r = lambda z: 1.95-(z-.14)*1.15/2.04; zm = (z0+z1)/2; slab(r(zm)+.003, 15*i+7.5, zm, (.012, 2*math.pi*r(z1)/24*.93, (z1-z0)/math.cos(R_(L))*.985), 'silver' if (i*5+int(z0*7)) % 7 else 'white', L, .004)
slab(1.50, 0, .92, (.06, .82, .98), 'white', L, .05); pane(1.42, 0, 1.08, L, .26, .26, 'grey'); rod(on(1.60, 13, .70, L, .06)[0], on(1.45, 13, .98, L, .06)[0], .018, 'grey', 8)
for a in (-52, 52): pane(1.40, a, 1.12, L, .34, .34, 'grey')
for a in (-28, 28): pane(1.13, a, 1.60, L, .20, .34, 'black')
for a in (90, 180, 270):
    for d in (-5, 5): q, n = on(1.83, a+d, .36, L, .0); lathe([(0, 0), (.075, 0), (.07, .03), (.045, .03), (.04, .01), (0, .01)], q, n, 'nozzle', 14)
for i in range(4): rod(at(.80, 45+90*i, 2.20), at(.64, 45+90*i, 2.60), .03, 'grey', 8)
part('cap_4')                                                            # four and more: a big tiled cone
lathe([(0, 0), (2.38, 0), (2.45, .08), (2.45, .18), (1.02, 2.46), (.96, 2.60), (.84, 2.68), (.82, 3.0), (.80, 3.05), (0, 3.05)], O0, Z, 'black', 72); L = math.degrees(math.atan2(1.43, 2.28))
for k in range(9):
    z0 = .24+k*.244; zm = z0+.117; r = 2.45-(zm-.18)*1.43/2.28; n = 36 if k < 5 else 24
    for i in range(n):
        a = 360/n*(i+(k % 2)*.5)
        if k > 1 and any(abs((a-c+180) % 360-180) < w for c, w in ((0, 16), (-50, 10), (50, 10))): continue
        slab(r+.004, a, zm, (.018, 2*math.pi*r/n*.95, .275), 'trim' if (i*7+k*3) % 11 else 'grey', L, .006)
slab(1.86, 0, 1.06, (.08, .95, 1.10), 'paint', L, .06); pane(1.78, 0, 1.28, L, .30, .30, 'grey'); rod(on(2.0, 12, .82, L, .07)[0], on(1.82, 12, 1.1, L, .07)[0], .02, 'silver', 8)
for a in (-50, 50): pane(1.76, a, 1.24, L, .52, .34, 'white')
for a in (120, 180, 240):
    for d in (-4, 0, 4): q, n = on(2.29, a+d, .42, L, .0); lathe([(0, 0), (.085, 0), (.08, .03), (.05, .03), (.045, .01), (0, .01)], q, n, 'nozzle', 14)

# --- what a capsule design changes ---
part('shield_1'); lathe([(0, -.20), (.30, -.187), (.60, -.135), (.85, -.055), (.97, 0), (1.0, .03), (.99, .05), (0, .05)], O0, Z, 'ablator', 64)
for r, z in ((.33, -.183), (.63, -.128), (.88, -.043)): lathe([(r-.008, 0), (r, -.007), (r+.008, 0)], (0, 0, z), Z, 'black', 56)
part('chute_1')                                                          # a round pack: the parachutes under their cover
lathe([(.0, 0), (.92, 0), (1.0, .10), (1.0, .72), (.90, .92), (.60, 1.0), (0, 1.0)], O0, Z, 'paint', 40)
for i in range(3): a = 120*i; slab(1.0, a, .45, (.05, .10, .78), 'trim', 0, .01); ball(at(.52, a+60, .92), .30, 'foam', (1, 1, .55), 20)
ring(1.0, .12, .05, 'silver', 40)
part('retro_1')                                                          # three solid motors on straps, under the shield
lathe([(0, 0), (.62, 0), (.70, -.10), (.70, -.34), (.60, -.42), (0, -.42)], O0, Z, 'white', 36)
for i in range(3):
    a = 120*i+30; c = at(.36, a, 0)
    lathe([(0, -.30), (.22, -.30), (.24, -.36), (.24, -.62), (.18, -.70), (.08, -.72)], (c[0], c[1], 0), Z, 'grey', 24); bell(.17, .24, -.70, 'nozzle', 24, .4, c)
for i in range(3): a = 120*i+90; pipe([V(at(.68, a, -.2)), V(at(.98, a, -.02)), V(at(1.03, a, .16))], .022, 'silver', 8)
part('flap'); hull([(0, s*.30, z) for s in (-1, 1) for z in (0, .06)]+[(.34, s*.24, -.10) for s in (-1, 1)]+[(.33, s*.24, -.05) for s in (-1, 1)], 'grey', .01); [rod((.02, s*.18, .10), (.26, s*.18, -.02), .016, 'silver', 8) for s in (-1, 1)]   # steers with lift

# --- the working section behind the capsule, one metre round and one tall ---
part('work_1'); lathe([(0, 0), (.985, 0), (1.0, .02), (1.0, .98), (.985, 1.0), (0, 1.0)], O0, Z, 'paint', 56)
for z in (.05, .95): ring(1.0, z, .03, 'silver', 56)
for i in range(4):
    a = 90*i; slab(1.004, a, .5, (.012, .74, .62), 'white', 0, .004); [slab(1.012, a+d*4.6, .5, (.012, .012, .58), 'silver', 0, 0) for d in range(-4, 5)]   # the radiators
    slab(1.004, a+45, .30, (.012, .34, .36), 'grey', 0, .004); slab(1.004, a+45, .74, (.012, .34, .30), 'foil', 0, .004)
part('work_jets'); quad(0, 0, 0, 1.25)
part('mast'); rod(O0, (.50, 0, -.02), .024, 'silver', 14); rod((0, 0, -.22), (.42, 0, -.03), .014, 'silver', 8); lathe([(0, 0), (.07, 0), (.07, .02), (0, .02)], O0, (1, 0, 0), 'grey', 18)   # four small dishes on an arm, that turn to the Earth
piece(1); lathe([(0, -.07), (.05, -.07), (.056, -.05), (.056, .05), (.05, .07), (0, .07)], (.52, 0, 0), Z, 'grey', 22); [box((.60, s*.055, 0), (.15, .014, .05), 'silver', bev=.004) for s in (-1, 1)]
piece(2); Dm = V((.6, 0, -.8)); um = V((0, 1, 0)); tm = Dm.cross(um); cm = V((.66, 0, 0)); rod((.66, -.075, 0), (.66, .075, 0), .02, 'grey', 12); rod(cm, cm+Dm*.10, .02, 'silver', 10); box(tuple(cm+Dm*.10), (.09, .09, .03), 'grey', (0, math.atan2(.6, -.8), 0), .006)
for su in (-1, 1):
    for st in (-1, 1): p = cm+Dm*.12+(um*su+tm*st)*.17; rod(cm+Dm*.10, p, .012, 'grey', 8); lathe([(0, 0), (.08, .01), (.155, .05), (.16, .056), (.15, .062), (.07, .024), (0, .014)], p, Dm, 'white', 26); rod(p, p+Dm*.085, .007, 'silver', 6); ball(p+Dm*.085, .012, 'black', n=8)
piece(0); JOINTS['mast'] = {'k': 'dish', 'at': gpt((.66, 0, 0)), 'd': gpt(Dm), 'az': 115, 'el': [-90, 55], 'turn': gpt((.52, 0, 0))}

# --- the living section for long trips ---
part('home_1'); lathe([(0, -.10), (.45, -.10), (.80, -.05), (.98, .03), (1.0, .08), (1.0, .92), (.98, .97), (.80, 1.05), (.45, 1.10), (0, 1.10)], O0, Z, 'white', 56)
for z in (.08, .36, .64, .92): ring(1.0, z, .028, 'silver', 56)
for i in range(12): slab(1.006, 30*i+15, .22 if i % 2 else .50, (.014, .40, .22), 'foil' if i % 3 else 'grey', 0, .004); slab(1.006, 30*i+15, .78, (.014, .40, .20), 'white', 0, .004)
for a in (0, 120, 240): lathe([(0, 0), (.11, 0), (.11, .03), (.085, .03), (.085, .012), (0, .012)], at(1.0, a, .50), at(1, a, 0), 'grey', 24); lathe([(0, .014), (.084, .014)], at(1.0, a, .50), at(1, a, 0), 'glass', 24)

# --- tanks: a dome and a barrel, for each way a propellant is kept ---
def dome(m, seam): lathe([(1.0*math.cos(R_(t)), .62*math.sin(R_(t))) for t in range(0, 91, 9)][:-1]+[(0, .62)], O0, Z, m, 56); ring(1.0, 0, .035, seam, 56); lathe([(0, 0), (.14, 0), (.14, .03), (0, .03)], (0, 0, .612), Z, seam, 24)
part('dome_foil_1'); dome('foil', 'silver')
part('dome_foam_1'); dome('foam', 'white')
part('dome_steel_1'); dome('silver', 'grey')
part('side_foil_1'); lathe([(1, 0), (1, 1)], O0, Z, 'foil', 56); [ring(1, z, .022, 'silver', 56) for z in (.0, .333, .667, 1)]; [slab(1.0, 30*i, .5, (.012, .03, .98), 'amber', 0, 0) for i in range(12)]
part('side_foam_1'); lathe([(1, 0), (1, 1)], O0, Z, 'foam', 56); ring(1, .03, .04, 'white', 56); ring(1, .97, .04, 'white', 56); slab(1.03, 70, .5, (.07, .13, .98), 'white', 0, .012)
part('side_steel_1'); lathe([(1, 0), (1, 1)], O0, Z, 'silver', 56); [ring(1, z, .02, 'grey', 56) for z in (.02, .25, .5, .75, .98)]; slab(1.02, 70, .5, (.05, .10, .98), 'white', 0, .01)
part('gas'); ball((0, 0, 0), .5, 'silver', n=32); lathe([(.50, -.02), (.515, 0), (.50, .02)], O0, Z, 'grey', 32)   # one xenon bottle
part('truss_1')                                                          # keeps the crew away from a reactor
P4 = [V(at(.55, 45+90*i, 0)) for i in range(4)]
for i in range(4):
    p, q = P4[i], P4[(i+1) % 4]; u = V((0, 0, 1)); rod(p, p+u, .035, 'silver', 10); rod(p, q, .022, 'silver', 8); rod(p+u*.5, q+u*.5, .022, 'silver', 8); rod(p, q+u*.5, .015, 'white', 6); rod(q+u*.5, p+u, .015, 'white', 6)

# --- engines: each hangs from z = 0 ---
part('eng_storable'); lathe([(0, 0), (.62, 0), (.70, -.08), (.45, -.22), (.0, -.22)], O0, Z, 'grey', 36); lathe([(0, -.1), (.20, -.1), (.22, -.3), (.16, -.42), (0, -.42)], O0, Z, 'silver', 28); bell(.78, 1.45, -.38, 'hot')
for i in range(4): pipe([V(at(.42, 90*i+20, -.15)), V(at(.36, 90*i+20, -.34)), V(at(.17, 90*i+20, -.42))], .035, 'silver')
part('eng_cold'); lathe([(0, 0), (.55, 0), (.60, -.08), (.40, -.18), (0, -.18)], O0, Z, 'white', 36); lathe([(0, -.1), (.17, -.1), (.20, -.34), (.13, -.5), (0, -.5)], O0, Z, 'silver', 28); bell(.92, 1.9, -.46, 'silver', 48, .16)
lathe([(0, -.14), (.12, -.14), (.13, 0), (.12, .14), (0, .14)], (.33, 0, -.40), Z, 'grey', 22); lathe([(0, -.1), (.10, -.1), (.10, .1), (0, .1)], (-.31, .05, -.42), Z, 'grey', 22)
pipe([V((.33, 0, -.52)), V((.30, .12, -.66)), V((.12, .14, -.62))], .045, 'silver'); pipe([V((-.31, .05, -.30)), V((-.28, .02, -.16))], .05, 'white'); pipe([V((-.31, .05, -.52)), V((-.24, -.10, -.64)), V((-.10, -.12, -.60))], .04, 'silver')
part('eng_warm'); lathe([(0, 0), (.62, 0), (.66, -.10), (.42, -.24), (0, -.24)], O0, Z, 'grey', 36); lathe([(0, -.1), (.22, -.1), (.25, -.36), (.17, -.5), (0, -.5)], O0, Z, 'silver', 28); bell(.74, 1.35, -.46, 'nozzle', 44)
lathe([(0, -.2), (.15, -.2), (.17, 0), (.15, .2), (0, .2)], (.40, 0, -.42), Z, 'silver', 24); pipe([V((.40, 0, -.62)), V((.40, .26, -.78)), V((.52, .30, -1.45))], .06, 'grey'); pipe([V((.40, 0, -.22)), V((.22, 0, -.14))], .06, 'white')
part('eng_reactor')                                                      # a nuclear engine: shadow shield, core, long bell
lathe([(0, 0), (.95, 0), (1.0, -.06), (1.0, -.20), (.95, -.26), (0, -.26)], O0, Z, 'black', 48); lathe([(0, -.45), (.40, -.45), (.52, -.55), (.52, -1.75), (.40, -1.88), (0, -1.88)], O0, Z, 'silver', 44)
for i in range(12): a = 30*i; lathe([(0, -.55), (.055, -.55), (.055, .55), (0, .55)], at(.56, a, -1.15), Z, 'grey', 14); rod(at(.56, a, -.6), at(.70, a, -.26), .018, 'white', 6)
for z in (-.62, -1.15, -1.68): ring(.62, z, .03, 'grey')
bell(.98, 2.1, -1.86, 'nozzle', 52, .2); [pipe([V(at(.50, 60+180*k, -.26)), V(at(.74, 60+180*k, -.8)), V(at(.74, 60+180*k, -1.9)), V(at(.45, 60+180*k, -2.3))], .05, 'silver') for k in range(2)]
part('eng_ion'); lathe([(0, 0), (.95, 0), (1.0, -.05), (1.0, -.20), (0, -.20)], O0, Z, 'grey', 44)      # seven thrusters on one plate
for c in [(0, 0)]+[(.62*math.cos(R_(60*i)), .62*math.sin(R_(60*i))) for i in range(6)]:
    lathe([(0, 0), (.26, 0), (.28, -.05), (.28, -.26), (.25, -.30), (.24, -.27), (0, -.27)], (c[0], c[1], -.18), Z, 'silver', 32); lathe([(0, -.275), (.238, -.275)], (c[0], c[1], -.18), Z, 'cell', 32); rod((c[0]+.27, c[1], -.40), (c[0]+.22, c[1], -.52), .02, 'foil', 8)
part('eng_torch')                                                        # fusion: rings of magnets round an open throat
lathe([(0, 0), (.9, 0), (1.0, -.10), (1.0, -.35), (.7, -.5), (0, -.5)], O0, Z, 'white', 48)
for i, (z, r) in enumerate(((-.75, .62), (-1.15, .66), (-1.6, .80), (-2.1, 1.02), (-2.65, 1.30))): bpy.ops.mesh.primitive_torus_add(location=(0, 0, z), major_radius=r, minor_radius=.10, major_segments=48, minor_segments=12); keep(bpy.context.object, 'foil' if i % 2 else 'silver', 0, True)
for i in range(6): pipe([V(at(.78, 60*i, -.4)), V(at(.76, 60*i, -1.15)), V(at(.92, 60*i, -1.6)), V(at(1.14, 60*i, -2.1)), V(at(1.42, 60*i, -2.65))], .035, 'grey')
part('eng_solid'); lathe([(0, 0), (.55, 0), (.55, -.12), (.24, -.34), (0, -.34)], O0, Z, 'white', 36); bell(.62, 1.05, -.30, 'black', 40, .34)

# --- docking: the ring's face is at z = 0, the rest behind it ---
part('port'); lathe([(.36, 0), (.42, 0), (.42, -.10), (.50, -.14), (.50, -.30), (.34, -.30), (.34, -.03)], O0, Z, 'silver', 40); lathe([(0, -.10), (.345, -.10)], O0, Z, 'grey', 32); lathe([(0, -.095), (.13, -.095), (.12, -.07), (0, -.07)], O0, Z, 'black', 20)
for i in range(3): a = 120*i; hull([at(.33, a+d, -.05) for d in (-22, 22)]+[at(.40, a+d, -.05) for d in (-20, 20)]+[at(.29, a+d, .10) for d in (-11, 11)]+[at(.32, a+d, .11) for d in (-10, 10)], 'silver', .006)
for i in range(12): ball(at(.46, 30*i+15, -.13), .018, 'grey', n=8)
for i in (0, 1): box((0, 0, -.092), (.40, .035, .006) if i else (.035, .40, .006), 'white', bev=0)
part('tunnel_1'); lathe([(.50, 0), (.50, 1)], O0, Z, 'white', 40); [ring(.50, z, .03, 'grey', 40) for z in (.05, .5, .95)]

# --- cargo craft: nobody aboard ---
part('pod'); lathe([(0, 0), (1.0, 0), (1.05, .05), (1.05, 2.10), (.98, 2.25), (.62, 2.62), (.55, 2.66), (0, 2.66)], O0, Z, 'paint', 56)
for z in (.12, .74, 1.38, 2.04): ring(1.05, z, .03, 'silver', 56)
for i in range(6): slab(1.055, 60*i, 1.06, (.014, .62, .52), 'white' if i % 2 else 'foil', 0, .004); slab(1.055, 60*i+30, 1.72, (.014, .5, .46), 'grey' if i % 3 else 'white', 0, .004); slab(1.055, 60*i+30, .42, (.014, .5, .44), 'black', 0, .004)
part('tug'); lathe([(0, 0), (.88, 0), (.95, .06), (.95, .50), (.88, .56), (0, .56)], O0, Z, 'grey', 8)
for i in range(4): ball(at(.62, 45+90*i, 1.10), .52, 'foil' if i % 2 else 'silver', n=32)
for i in range(4): rod(at(.98, 90*i, .5), at(.98, 90*i, 1.75), .04, 'silver', 10); rod(at(.98, 90*i, .5), at(.98, 90*i+90, 1.75), .022, 'white', 8)
lathe([(0, 0), (.98, 0), (1.02, .05), (1.02, .22), (.62, .55), (0, .55)], (0, 0, 1.72), Z, 'paint', 8); rod((.4, 0, 2.2), (1.3, 0, 2.7), .05, 'white', 12); rod((1.3, 0, 2.7), (1.75, 0, 2.1), .04, 'white', 12); ball((1.3, 0, 2.7), .08, 'grey', n=14); lathe([(0, 0), (.09, 0), (.12, .12), (.10, .13), (0, .05)], (1.75, 0, 2.1), (.6, 0, -.8), 'silver', 16)
for os_ in PARTS.values():                                              # all in one collection, so that each can be drawn alone
    for o in os_: [c.objects.unlink(o) for c in list(o.users_collection)]; C.objects.link(o)
exec(KIT[KIT.index('# --- export with'):].replace('lander-kit.json', 'ship-kit.json'))
