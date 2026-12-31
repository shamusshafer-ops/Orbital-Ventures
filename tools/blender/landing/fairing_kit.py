"""The cover over the cargo (OV-W5b): half shells, seen from inside too, and what the cargo stands on.
blender -b --factory-startup -P fairing_kit.py -- <out folder>, then pack_kit.py <out folder> fairing. Needs lander.py and lander_kit.py beside it.
Every part is ONE metre in radius and one tall; the game scales it to the size that was chosen. A half shell is the side where x > 0; the other is the same, turned round.
The three noses follow coverNoseAt() in src/fairing.js, so what fits in the sums fits in the picture."""
import os, sys, math
KIT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lander_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
for n, c, r, m in (('paint', (.80, .80, .77), .5, .1), ('trim', (.10, .11, .12), .5, .2), ('inside', (.50, .47, .36), .8, .1)):
    a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c+(1,); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; M[n] = a; MATS.append((n, c, r, m))
R_ = math.radians; Z = (0, 0, 1); T = .97                                 # T: how far in the inner skin lies
def at(r, a, z): return (r*math.cos(R_(a)), r*math.sin(R_(a)), z)
def half(prof, m, n=30, a0=-90, a1=90, flip=False): # turned about z, but only from a0 to a1
    vs = [at(r, a0+(a1-a0)*i/n, h) for r, h in prof for i in range(n+1)]; w = n+1; fs = [(j*w+i, j*w+i+1, (j+1)*w+i+1, (j+1)*w+i) for j in range(len(prof)-1) for i in range(n)]
    if flip: fs = [f[::-1] for f in fs]
    o = raw(vs, fs, m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def edge(prof): # the rail down each side where the halves meet
    for s in (-90, 90):
        vs = []
        for r, h in prof: vs += [at(r*1.004, s, h), at(max(r-.045, 0), s, h)]
        d = .012 if s < 0 else -.012; k = len(vs); vs += [(x+.02, y, z) for x, y, z in vs]; fs = []
        for j in range(len(prof)-1): a, b, c, e = 2*j, 2*j+1, 2*j+3, 2*j+2; fs += [(a, b, c, e), (a+k, e+k, c+k, b+k), (a, e, e+k, a+k), (b, b+k, c+k, c)]
        raw(vs, fs, 'silver')
def hoop(r, z, h=.012, d=.03): half([(r, z-h), (r-d, z-h), (r-d, z+h), (r, z+h)], 'silver', flip=True)

part('wall_1')                                                             # the straight part
half([(1, 0), (1, 1)], 'paint'); half([(T, 0), (T, 1)], 'inside', flip=True); half([(1, 0), (T, 0)], 'silver', flip=True); half([(1, 1), (T, 1)], 'silver'); edge([(1, 0), (1, 1)])
half([(1.001, .0), (1.012, .004), (1.012, .035), (1.001, .04)], 'silver'); half([(1.0005, .90), (1.004, .902), (1.004, .955), (1.0005, .957)], 'trim')
for z in (.17, .34, .5, .66, .83): hoop(T, z)
for i in range(11): a = -75+15*i; box(at(T-.010, a, .5), (.020, .016, .98), 'inside', (0, 0, R_(a)), 0)
for a in (-62, -22, 22, 62): half([(1.001, .055), (1.006, .057), (1.006, .078), (1.001, .08)], 'trim', 4, a-3, a+3)   # the vents
for a in (-84, 84):
    for z in (.1, .3, .5, .7, .9): box(at(1.006, a, z), (.02, .05, .02), 'silver', (0, 0, R_(a)), .003)                 # the latches

# Curved payload access doors, hinges and lower vent slots
for a in (-44,44):
    for r,w,h,m in [(1.004,10,.108,'trim'),(1.009,9,.10,'paint')]:
        half([(r,.48-h),(r,.48+h)],m,8,a-w,a+w)
    for z in (.41,.55): box(at(1.016,a-9,z),(.016,.055,.026),'silver',(0,0,R_(a-9)),0)
    for z in (.218,.235,.252): half([(1.005,z),(1.005,z+.009)],'trim',5,a-6,a+6)
def nose(name, f, tip):
    part(name); q = [i/15 for i in range(15)]+[.975, 1]; P = [(max(f(t), .0), t) for t in q]; I = [(max(f(t)-.03, 0), t*.985) for t in q]
    half(P, 'paint'); half(I, 'inside', flip=True); edge([p for p in P if p[0] > .05]); half([(f(tip)*1.004, tip), (f(tip)*1.006, tip+.004)]+[(f(t)*1.006+.001, t) for t in [tip+(1-tip)*k/6 for k in range(1, 7)]], 'trim')
    half([(f(z)+.004,z) for z in (.035,.046)],'silver')
    for z in (.02, .2, .4, .6): hoop(f(z)-.03, z)
nose('nose_ogive_1', lambda t: math.cos(t*math.pi/2)**.72 if t < 1 else 0, .88)
nose('nose_cone_1', lambda t: (1-t)*.97+.03*math.sqrt(max(0, 1-t)), .90)
nose('nose_blunt_1', lambda t: math.cos(t*math.pi/2)**.5 if t < 1 else 0, .93)

part('tail_1')                                                             # a wide cover over a narrow rocket: the ring they meet on
lathe([(.90, 0), (1.004, 0), (1.012, .2), (1.012, .8), (1.004, 1), (.90, 1), (.90, 0)], (0, 0, 0), Z, 'silver', 72)
for i in range(36): box(at(1.014, 10*i, .5), (.01, .012, .5), 'grey', (0, 0, R_(10*i)), 0)
for a in range(0,360,60): box(at(1.015,a,.5),(.022,.08,.65),'grey',(0,0,R_(a)),0)
part('seat_1')                                                             # what the cargo stands on: a cone, its ribs and the clamp round the top
lathe([(1, 0), (1, .06), (.60, .86), (.60, 1), (.55, 1), (.55, .86), (.94, .04), (.94, 0), (1, 0)], (0, 0, 0), Z, 'grey', 56); lathe([(.60, .90), (.635, .905), (.635, .985), (.60, .99)], (0, 0, 0), Z, 'silver', 56)
for i in range(16): rod(at(.985, 22.5*i, .08), at(.612, 22.5*i, .85), .012, 'silver', 6)
for a in (0, 120, 240): box(at(.655, a, .945), (.05, .12, .10), 'black', (0, 0, R_(a)), .008)
for a in (60,180,300): box(at(.632,a,.94),(.045,.16,.08),'silver',(0,0,R_(a)),0)
for os_ in PARTS.values():                                              # all in one collection, so that each can be drawn alone
    for o in os_: [c.objects.unlink(o) for c in list(o.users_collection)]; C.objects.link(o)
exec(KIT[KIT.index('# --- export with'):].replace('lander-kit.json', 'fairing-kit.json'))
