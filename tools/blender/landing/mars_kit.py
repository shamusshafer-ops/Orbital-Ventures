"""What brings a lander down through the air of Mars (OV-W4c-3b): a heat shield that is blown up in space, and the parachute.
blender -b --factory-startup -P mars_kit.py -- <out folder> none, then pack_kit.py <out folder> mars. Needs lander.py, lander_kit.py and fairing_kit.py beside it.
In metres, z up. The lander's feet stand at z = 0: the shield hangs below them, and the lines of the parachute meet at z = 7. The parachute is drawn at 0.4 of its size, because a packed part may not be higher than 16 m. src/mars-land.js unfolds both by scaling."""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = open(os.path.join(HERE, 'lander_kit.py')).read(); FAIR = open(os.path.join(HERE, 'fairing_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
exec(FAIR[FAIR.index("for n, c, r, m in (('paint'"):FAIR.index("part('wall_1')")])
for n, c, r, m in (('cloth', (.82, .80, .74), .9, 0), ('red', (.62, .13, .05), .9, 0), ('char', (.10, .075, .06), .95, 0)):
    a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c+(1,); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; M[n] = a; MATS.append((n, c, r, m))

part('shield')                                                             # rings of cloth blown up hard, laid in a wide cone, with a hard nose
R0, R1, Z0, Z1, N = 1.35, 6.1, -2.85, -.95, 7; tube = (R1-R0)/N/2*1.10
for i in range(N):
    k = (i+.5)/N; r, z = R0+(R1-R0)*k, Z0+(Z1-Z0)*k; t = tube*(1.25 if i == N-1 else 1); lathe([(r+t*math.cos(2*math.pi*j/14), z+t+t*math.sin(2*math.pi*j/14)) for j in range(15)], (0, 0, 0), Z, 'cloth' if i % 2 else 'white', 72)
lathe([(0, -3.46), (.55, -3.40), (1.05, -3.22), (1.5, -3.00), (3.8, -2.06), (6.15, -1.12), (6.46, -.80), (6.40, -.78), (3.8, -2.02), (1.5, -2.96), (0, -3.38)], (0, 0, 0), Z, 'char', 96)       # the skin that takes the heat
lathe([(0, -2.75), (1.35, -2.75), (1.35, -2.45), (1.2, -2.35), (0, -2.35)], (0, 0, 0), Z, 'grey', 48); lathe([(1.36, -2.70), (1.40, -2.68), (1.40, -2.52), (1.36, -2.50)], (0, 0, 0), Z, 'silver', 48)
for i in range(12):
    a = 30*i; rod(at(1.3, a, -2.4), at(6.0, a, -.42), .035, 'red', 6)      # straps that hold the rings together
    if i % 3 == 0: rod(at(1.0, a, -2.4), at(1.55, a+15, .1), .06, 'silver', 8)                                                                # and the struts up to the lander
for a in (45, 165, 285): ball(at(.75, a, -2.15), .24, 'foil', n=16)        # bottles of gas

part('chute')                                                              # canopy, open at the top, with a gap and a band as those that flew to Mars
G, H, RC, Q = 24, 13.6, 3.6, 2.8
def ring(a0, a1, m2):
    for g in range(G):
        vs, fs = [], []; A0, A1 = 360/G*g, 360/G*(g+1)
        for i in range(7):
            b = R_(a0+(a1-a0)*i/6)
            for j in range(5):
                f = j/4; puff = 1+.045*math.sin(math.pi*f); vs.append(at(RC*math.sin(b)*puff, A0+(A1-A0)*f, H+RC*.62*math.cos(b)*puff))
        fs = [(i*5+j, i*5+j+1, i*5+j+6, i*5+j+5) for i in range(6) for j in range(4)]; raw(vs, fs, 'cloth' if g % 2 else m2)
ring(9, 62, 'red'); ring(68, 92, 'red')
for g in range(G): a = 360/G*g; rod(at(RC*1.0, a, H-.08), (0, 0, Q+1.0), .009, 'white', 4); rod(at(RC*math.sin(R_(62)), a, H+RC*.62*math.cos(R_(62))), at(RC*math.sin(R_(68)), a, H+RC*.62*math.cos(R_(68))), .008, 'white', 4)
rod((0, 0, Q), (0, 0, Q+1.0), .020, 'grey', 8)
for a in (0, 120, 240): rod((0, 0, Q+.08), at(.52, a, Q-.48), .012, 'white', 5)
for os_ in PARTS.values():
    for o in os_: [c.objects.unlink(o) for c in list(o.users_collection)]; C.objects.link(o)
exec(KIT[KIT.index('# --- export with'):].replace('lander-kit.json', 'mars-kit.json'))
