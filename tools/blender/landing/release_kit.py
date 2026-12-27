"""What lets a lander go (OV-W5c): the petals of the adapter round it, and the hardware under it.
blender -b --factory-startup -P release_kit.py -- <out folder>, then pack_kit.py <out folder> release. Needs lander.py, lander_kit.py and fairing_kit.py beside it.
petal_1, clamp_1, table_1 and turn_1 are ONE metre in radius and are scaled; spring and quad are in metres. A petal is the quarter round x > 0, one tall; src/release.js draws it in at the top."""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = open(os.path.join(HERE, 'lander_kit.py')).read(); FAIR = open(os.path.join(HERE, 'fairing_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
exec(FAIR[FAIR.index("for n, c, r, m in (('paint'"):FAIR.index("part('wall_1')")])
E = 44.4                                                                   # half a petal, a hair less than an eighth of a turn

part('petal_1')
K = .62; half([(1, 0), (1, K), (1, 1)], 'paint', 24, -E, E); half([(T, 0), (T, K), (T, 1)], 'inside', 24, -E, E, True);        # K: where it starts to draw in half([(1, 0), (T, 0)], 'silver', 24, -E, E, True); half([(1, 1), (T, 1)], 'silver', 24, -E, E)
for s in (-E, E): # the edges, closed
    for lo, hi in ((0, K), (K, 1)):
        vs = [at(1.002, s, lo), at(T-.012, s, lo), at(T-.012, s, hi), at(1.002, s, hi)]; d = .02 if s < 0 else -.02; vs += [(x-d*math.sin(R_(s)), y+d*math.cos(R_(s)), z) for x, y, z in vs]
        raw(vs, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)], 'silver')
for i in range(15): [box(at(1.004, -39.2+5.6*i, z), (.010, .014, h), 'paint', (0, 0, R_(-39.2+5.6*i)), 0) for z, h in ((.335, .57), (.785, .33))]     # stringers outside, as on the real one
for i in range(7): [box(at(T-.012, -36+12*i, z), (.024, .014, h), 'inside', (0, 0, R_(-36+12*i)), 0) for z, h in ((.315, .61), (.80, .36))]
for z in (.02, .22, .42, .62, .80, .98): half([(T, z-.010), (T-.035, z-.010), (T-.035, z+.010), (T, z+.010)], 'silver', 24, -E, E, True)
half([(1.001, .93), (1.008, .932), (1.008, .965), (1.001, .967)], 'trim', 24, -E, E)
for a in (-30, 0, 30): rod(at(1.012, a-4, .012), at(1.012, a+4, .012), .012, 'silver', 10); box(at(1.004, a, .03), (.02, .06, .05), 'grey', (0, 0, R_(a)), .003)   # the hinges

part('clamp_1')                                                            # the band that holds it down until it is time
lathe([(.90, 0), (1, 0), (1.02, .3), (1.02, .7), (1, 1), (.90, 1), (.90, 0)], (0, 0, 0), Z, 'silver', 64)
for i in range(24): box(at(1.022, 15*i, .5), (.018, .07, .62), 'grey', (0, 0, R_(15*i)), .002)
for a in (45, 225): rod(at(1.05, a-7, .5), at(1.05, a+7, .5), .02, 'black', 10); box(at(1.045, a, .5), (.05, .06, .5), 'black', (0, 0, R_(a)), .004)     # the bolts that are blown

part('spring')                                                             # a pusher: cup, coil, and the pin that pushes
lathe([(0, 0), (.085, 0), (.085, .02), (.052, .03), (.052, .13), (.044, .13), (.044, .03), (0, .03)], (0, 0, 0), Z, 'grey', 22); rod((0, 0, .02), (0, 0, .30), .016, 'silver', 12); lathe([(0, .30), (.05, .30), (.05, .318), (.03, .33), (0, .33)], (0, 0, 0), Z, 'silver', 20)
w = 7; pts = [V((.036*math.cos(2*math.pi*i/14), .036*math.sin(2*math.pi*i/14), .035+.26*i/(14*w))) for i in range(14*w+1)]
for p, q_ in zip(pts, pts[1:]): rod(p, q_, .0065, 'white', 5)
for a in (0, 120, 240): rod(at(.068, a, .015), at(.068, a, .034), .010, 'black', 6)

part('table_1')                                                            # the part that stays still, with its motor
lathe([(.62, 0), (1, 0), (1, .10), (.94, .14), (.94, .40), (.62, .40), (.62, 0)], (0, 0, 0), Z, 'grey', 56); lathe([(.95, .16), (.965, .18), (.965, .36), (.95, .38)], (0, 0, 0), Z, 'black', 56)
for i in range(12): rod(at(.97, 30*i, .10), at(.97, 30*i, .13), .018, 'silver', 6)
for a in (20, 200): lathe([(0, 0), (.09, 0), (.09, .34), (.05, .38), (0, .38)], at(1.02, a, .02), Z, 'foil', 18); rod(at(1.02, a, .06), at(.8, a, .06), .02, 'black', 8)
part('turn_1')                                                             # the part that turns, on its bearing
lathe([(.58, .44), (.97, .44), (.97, .56), (.90, .62), (.90, .86), (.86, .86), (.86, .62), (.58, .60), (.58, .44)], (0, 0, 0), Z, 'silver', 56)
for i in range(40): box(at(.978, 9*i, .50), (.03, .055, .09), 'white' if i % 10 else 'amber', (0, 0, R_(9*i)), 0)                                   # teeth; the four marks show that it turns
for i in range(8): rod(at(.60, 45*i, .60), at(.88, 45*i, .84), .016, 'grey', 6)
for a in (0, 120, 240): box(at(.92, a, .82), (.06, .13, .12), 'black', (0, 0, R_(a)), .006)

part('quad')                                                               # a block of small thrusters with its bottle; x points out
JET = [(.018, .04), (.024, .07), (.046, .15), (.042, .15), (.016, .06)]
box((.07, 0, 0), (.14, .16, .16), 'white', bev=.02); ball((-.02, 0, .17), .085, 'foil', n=18); rod((.03, 0, .06), (0, 0, .12), .012, 'silver', 6)
for d in ((0, 0, 1), (0, 0, -1), (0, 1, 0), (0, -1, 0)): lathe(JET, (.09, 0, 0) if d[2] else (.07, 0, 0), d, 'nozzle', 14)
for s in (-1, 1): rod((0, s*.07, -.07), (-.12, s*.10, -.14), .012, 'silver', 6)
for os_ in PARTS.values():
    for o in os_: [c.objects.unlink(o) for c in list(o.users_collection)]; C.objects.link(o)
exec(KIT[KIT.index('# --- export with'):].replace('lander-kit.json', 'release-kit.json'))
