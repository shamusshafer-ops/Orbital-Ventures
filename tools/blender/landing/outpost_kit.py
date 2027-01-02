"""The ready-made modules of stations and bases (OV-G8), their docking port and their solar wing. python3 outpost_kit.py -- <out folder>   (pip install bpy) or blender -b --factory-startup -P outpost_kit.py -- <out folder>
Needs lander.py, lander_kit.py and craft_kit.py beside it; then python3 pack_kit.py <out folder> outpost.
Real metres; in the station and base views half a unit is a metre. A module lies along x with its middle at 0; a module for the ground stands on z = 0. The ports stay free: where they are is said by assembly3dPortPose() in render.js, and PORTS below repeats it.
What it is made after, from pictures the owner sent: the core of Mir and its docking ball, its side modules with their gas bottles and its folded and split wings; Kibo with its platform outside; the debris shields, handrails, berthing ports, truss and solar wings of the International Space Station; NASA's surface habitat and its Kilopower reactor."""
import os, sys, math, random
CRAFT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'craft_kit.py')).read()
exec(CRAFT[:CRAFT.index('# --- bodies ---')])
def paint(n, c, r, m): a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c+(1,); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; M[n] = a; MATS.append((n, c, r, m))
for q in (('cloth', (.80, .79, .75), .88, 0), ('alu', (.68, .70, .72), .38, .8), ('steel', (.34, .36, .38), .45, .7), ('dark', (.055, .06, .068), .7, .15), ('blue', (.07, .20, .46), .5, .05), ('red', (.55, .07, .04), .5, .1), ('green', (.07, .30, .05), .85, 0), ('leaf', (.16, .46, .09), .8, 0), ('soil', (.33, .27, .22), .95, 0), ('clear', (.62, .80, .82), .08, .1), ('glow', (.95, .55, .92), .5, 0), ('lamp', (1.0, .95, .82), .4, 0), ('copper', (.62, .30, .14), .35, .9), ('yellow', (.78, .55, .08), .6, 0), ('mli', (.74, .725, .69), .50, .35), ('cellb', (.155, .140, .135), .32, .35), ('grid', (.60, .58, .54), .6, .1)): paint(*q)
# --- shapes, gathered so that a module is one object for each material ---
HEAP = {}
def add(vs, fs, m, smooth=False): h = HEAP.setdefault((PART, m, smooth), ([], [])); k = len(h[0]); h[0].extend(tuple(v) for v in vs); h[1].extend(tuple(i+k for i in f) for f in fs)
def done():
    for (p, m, s), (vs, fs) in HEAP.items():
        global PART; PART = p; me = bpy.data.meshes.new('m'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('m', me); C.objects.link(o); keep(o, m); [setattr(f, 'use_smooth', s) for f in o.data.polygons]
def way(d): return V(d).normalized().to_track_quat('Z', 'Y')
def lathe(prof, at, axis, m, n=32, a0=0, a1=360): # a sharp corner of the outline stays sharp
    q = way(axis); at = V(at); full = a1-a0 >= 360; cs = [(math.cos(R_(a0+(a1-a0)*i/n)), math.sin(R_(a0+(a1-a0)*i/n))) for i in range(n if full else n+1)]; runs, cur = [], [prof[0]]
    for i in range(1, len(prof)):
        cur.append(prof[i])
        if i < len(prof)-1:
            u, w = V((prof[i][0]-prof[i-1][0], prof[i][1]-prof[i-1][1])), V((prof[i+1][0]-prof[i][0], prof[i+1][1]-prof[i][1]))
            if u.length > 1e-9 and w.length > 1e-9 and u.angle(w) > .5: runs.append(cur); cur = [prof[i]]
    runs.append(cur); k = len(cs)
    for run in runs:
        vs = [at+q @ V((r*c, r*s, h)) for r, h in run for c, s in cs]; fs = []
        for j in range(len(run)-1):
            for i in range(k if full else k-1):
                i2 = (i+1) % k; f = [j*k+i, j*k+i2, (j+1)*k+i2, (j+1)*k+i]
                if run[j][0] < 1e-9: f = [j*k, (j+1)*k+i2, (j+1)*k+i]
                elif run[j+1][0] < 1e-9: f = [j*k+i, j*k+i2, (j+1)*k]
                fs.append(f)
        add(vs, fs, m, True)
def rod(a, b, r, m, n=8, r2=None):
    a, b = V(a), V(b); q = way(b-a); r2 = r if r2 is None else r2; cs = [(math.cos(2*math.pi*i/n), math.sin(2*math.pi*i/n)) for i in range(n)]; vs = [a+q @ V((r*c, r*s, 0)) for c, s in cs]+[b+q @ V((r2*c, r2*s, 0)) for c, s in cs]; add(vs, [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], m, True); add(vs, [tuple(range(n))[::-1], tuple(range(n, 2*n))], m)
def pipe(pts, r, m, n=8):
    for a, b in zip(pts, pts[1:]): rod(a, b, r, m, n)
    for p in pts[1:-1]: ball(p, r*1.02, m, n=8)
def ball(c, r, m, s=(1, 1, 1), n=16):
    k = max(4, n//2); vs, fs = [V(c)+V((0, 0, -r*s[2]))], []; vs += [V(c)+V((r*s[0]*math.sin(math.pi*j/k)*math.cos(2*math.pi*i/n), r*s[1]*math.sin(math.pi*j/k)*math.sin(2*math.pi*i/n), -r*s[2]*math.cos(math.pi*j/k))) for j in range(1, k) for i in range(n)]+[V(c)+V((0, 0, r*s[2]))]; at = lambda j, i: 1+(j-1)*n+i % n; top = len(vs)-1
    fs = [(0, at(1, i+1), at(1, i)) for i in range(n)]+[(at(j, i), at(j, i+1), at(j+1, i+1), at(j+1, i)) for j in range(1, k-1) for i in range(n)]+[(top, at(k-1, i), at(k-1, i+1)) for i in range(n)]; add(vs, fs, m, True)
def box(c, s, m, u=(1, 0, 0), w=(0, 0, 1), b=.02): # u: the way its x points, w: about the way its z points. b: a cut along every edge
    X = V(u).normalized(); Z_ = V(w); Y = Z_.cross(X).normalized(); Z_ = X.cross(Y); h = [q/2 for q in s]; b = min(b, *[q*.45 for q in h]); vs, ix = [], {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for k in range(3): p = [sx*(h[0]-(b if k != 0 else 0)), sy*(h[1]-(b if k != 1 else 0)), sz*(h[2]-(b if k != 2 else 0))]; ix[sx, sy, sz, k] = len(vs); vs.append(V(c)+X*p[0]+Y*p[1]+Z_*p[2])
    f, S2 = [], (-1, 1)
    for k in range(3):
        for s_ in S2:
            o = [q for q in range(3) if q != k]; ring_ = []
            for a, d in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = [0, 0, 0]; q[k] = s_; q[o[0]] = a; q[o[1]] = d; ring_.append(ix[q[0], q[1], q[2], k])
            f.append(ring_ if (s_ > 0) == (k != 1) else ring_[::-1])
    if b > 1e-6:
        for k in range(3): # the twelve edges
            o = [q for q in range(3) if q != k]
            for a in S2:
                for d in S2:
                    q = lambda t: tuple(t if i == k else a if i == o[0] else d for i in range(3)); e = [ix[q(-1)+(o[0],)], ix[q(1)+(o[0],)], ix[q(1)+(o[1],)], ix[q(-1)+(o[1],)]]; f.append(e if (a*d > 0) == (k == 1) else e[::-1])
        for sx in S2:
            for sy in S2:
                for sz in S2: e = [ix[sx, sy, sz, 0], ix[sx, sy, sz, 1], ix[sx, sy, sz, 2]]; f.append(e if sx*sy*sz > 0 else e[::-1])
    add(vs, f, m)
def ring(r, at, axis, w=.03, m='alu', n=48): lathe([(r-w*.5, -w*.5), (r+w*.25, -w*.5), (r+w*.5, -w*.25), (r+w*.5, w*.25), (r+w*.25, w*.5), (r-w*.5, w*.5)], at, axis, m, n)
def bolt(p, d, r=.012, m='steel'): # a low six-sided head
    q = way(d); p = V(p); vs = [p+q @ V((r*math.cos(R_(60*i)), r*math.sin(R_(60*i)), 0)) for i in range(6)]+[p+q @ V((r*.85*math.cos(R_(60*i)), r*.85*math.sin(R_(60*i)), r*.8)) for i in range(6)]; add(vs, [(i, (i+1) % 6, 6+(i+1) % 6, 6+i) for i in range(6)]+[tuple(range(6, 12))], m)
X_ = (1, 0, 0)
def pt(x, a, r): return V((x, r*math.cos(R_(a)), r*math.sin(R_(a)))) # on a hull along x; a: 0 is y, 90 is up
def out(a): return V((0, math.cos(R_(a)), math.sin(R_(a))))
def plate(x0, x1, a0, a1, r, m, t=.03, bolts=True, seg=None): # one bowed shield panel, its edges folded down to the hull
    seg = seg or max(2, int((a1-a0)/6)); g = .012; ga = math.degrees(g/r); x0 += g; x1 -= g; a0 += ga; a1 -= ga; ks = [a0+(a1-a0)*k/seg for k in range(seg+1)]; e, ea = .02, math.degrees(.02/r); n = seg+1
    top = [[a0+ea+(a1-a0-2*ea)*k/seg for k in range(n)], ks]; vs = [pt(x, a, r) for x in (x0+e, x1-e) for a in top[0]]+[pt(x, a, r-e*.6) for x in (x0, x1) for a in ks]+[pt(x, a, r-t-.03) for x in (x0, x1) for a in ks]
    add(vs[:2*n], [(k, k+1, n+k+1, n+k) for k in range(seg)], m, True); q = lambda l, s, k: l*2*n+s*n+k; fs = []
    for l in (0, 1):
        fs += [(q(l, 0, k), q(l+1, 0, k), q(l+1, 0, k+1), q(l, 0, k+1)) for k in range(seg)]+[(q(l, 1, k), q(l, 1, k+1), q(l+1, 1, k+1), q(l+1, 1, k)) for k in range(seg)]+[(q(l, 0, 0), q(l, 1, 0), q(l+1, 1, 0), q(l+1, 0, 0)), (q(l, 0, seg), q(l+1, 0, seg), q(l+1, 1, seg), q(l, 1, seg))]
    add(vs, fs, m)
    if bolts:
        for x in (x0+.06, (x0+x1)/2, x1-.06):
            for a in (a0+math.degrees(.06/r), a1-math.degrees(.06/r)): bolt(pt(x, a, r), out(a), .013)
def rail(x0, x1, a, r, m='yellow', h=.085): # a handrail along the hull
    n = max(2, int((x1-x0)/1.1)+1); rod(pt(x0, a, r+h), pt(x1, a, r+h), .016, m, 8)
    for i in range(n): x = x0+.05+(x1-x0-.1)*i/(n-1); rod(pt(x, a, r), pt(x, a, r+h), .012, 'alu', 6); box(pt(x, a, r+.006), (.09, .07, .012), 'alu', X_, out(a), .003)
def hoop(x, r, a0, a1, m='yellow', h=.085): # a handrail round the hull
    n = max(3, int((a1-a0)/8)); ps = [pt(x, a0+(a1-a0)*i/n, r+h) for i in range(n+1)]; pipe(ps, .016, m)
    for i in range(0, n+1, max(1, n//3)): a = a0+(a1-a0)*i/n; rod(pt(x, a, r), pt(x, a, r+h), .012, 'alu', 6)
def cable(x0, x1, a, r, n=3, m='cloth'):
    for i in range(n): da = math.degrees(.034/r)*(i-(n-1)/2); rod(pt(x0, a+da, r+.018), pt(x1, a+da, r+.018), .013, m if i % 2 == 0 else 'dark', 6)
    k = max(2, int((x1-x0)/.55))
    for j in range(k+1): box(pt(x0+(x1-x0)*j/k, a, r+.02), (.035, .05+.034*n, .045), 'alu', X_, out(a), .006)
def window(p, d, r, shut=True): # a round pane in a bolted frame, its cover swung aside
    d = V(d).normalized(); lathe([(0, .012), (r, .012)], p, d, 'glass', 36); lathe([(r, -.05), (r*1.34, -.05), (r*1.34, .045), (r*1.24, .065), (r*1.06, .065), (r, .03)], p, d, 'alu', 36); q = way(d)
    for i in range(12): bolt(V(p)+q @ V((r*1.18*math.cos(R_(30*i)), r*1.18*math.sin(R_(30*i)), .065)), d, .014)
    if shut: s = q @ V((1, 0, 0)); c = V(p)+s*r*2.35+d*.10; lathe([(0, 0), (r*1.1, 0), (r*1.2, .02), (r*1.2, .05), (r*1.05, .065), (0, .07)], c, d, 'cloth', 32); rod(V(p)+s*r*1.3+d*.05, c+d*.02-s*r, .02, 'steel', 8)
def grapple(p, d, k=1): # where a robot arm takes hold: a pin on a round plate, three cams and a target
    d = V(d).normalized(); q = way(d); lathe([(0, .0), (.28*k, 0), (.28*k, .025), (.26*k, .04), (0, .04)], p, d, 'cloth', 32); rod(V(p)+d*.04, V(p)+d*.27*k, .012*k, 'alu', 8); ball(V(p)+d*.28*k, .022*k, 'alu', n=10)
    for i in range(3): u = q @ V((math.cos(R_(120*i)), math.sin(R_(120*i)), 0)); box(V(p)+u*.16*k+d*.065, (.13*k, .025, .06), 'steel', u, d, .006)
    u = q @ V((.20*k, .12*k, .05)); box(V(p)+u, (.10*k, .10*k, .01), 'dark', q @ V((1, 0, 0)), d, .002); box(V(p)+u+d*.008, (.07*k, .012, .004), 'cloth', q @ V((1, 0, 0)), d, 0); box(V(p)+u+d*.008, (.012, .07*k, .004), 'cloth', q @ V((1, 0, 0)), d, 0)
def pin(p, d): d = V(d).normalized(); lathe([(0, 0), (.15, 0), (.15, .05), (.085, .09), (.085, .30), (.06, .33), (0, .33)], p, d, 'alu', 24) # it held the module in the ship that brought it
def unit(c, s, m='cloth', a=90, strips=True): # a box outside under its blanket, with a cold plate
    box(c, s, m, X_, out(a), .025); u = out(a); n = V(c)+u*(s[2]/2+.006)
    if strips: [box(n+V((s[0]*(i/4-.5+.125), 0, 0))*1, (s[0]*.03, s[1]*.86, .010), 'alu', X_, u, .002) for i in range(4)]
    for sx in (-1, 1):
        for sy in (-1, 1): bolt(n+V((sx*s[0]*.43, 0, 0))+V(X_).cross(u)*sy*s[1]*.43, u, .014)
def radiator(x0, x1, a0, a1, r, n=8): # white tubes' plate on the hull
    plate(x0, x1, a0, a1, r, 'cloth', .03, True); [rod(pt(x0+.05, a0+(a1-a0)*(i+.5)/n, r+.004), pt(x1-.05, a0+(a1-a0)*(i+.5)/n, r+.004), .011, 'alu', 6) for i in range(n)]; [rod(pt(x, a0+(a1-a0)*.5/n, r+.02), pt(x, a1-(a1-a0)*.5/n, r+.02), .018, 'alu', 8) for x in (x0+.05, x1-.05)] if a1-a0 < 24 else None
PORT_A = (0, 90, 180, 270)
def nearport(x0, x1, a0, a1, r, hole): # would this panel lie under a port in the middle?
    return any(x0 < hole and x1 > -hole and abs(((a0+a1)/2-p+180) % 360-180) < (a1-a0)/2+math.degrees(hole/r) for p in PORT_A)
def quilt(x0, x1, a0, a1, r, m='mli', amp=.022): # a blanket of many thin layers: lumpy, tied down at its edges, a button here and there
    nx, na = max(3, int((x1-x0)/.17)), max(3, int(math.radians(a1-a0)*r/.17)); g = lambda i, j: 0 if i in (0, nx) or j in (0, na) else 1; h = [[(.010+random.uniform(-.3, 1)*amp*(.6 if min(i, nx-i, j, na-j) == 1 else 1)) if g(i, j) else -.012 for j in range(na+1)] for i in range(nx+1)]
    vs = [pt(x0+(x1-x0)*(i+(random.uniform(-.25, .25) if g(i, j) else 0))/nx, a0+(a1-a0)*(j+(random.uniform(-.25, .25) if g(i, j) else 0))/na, r+h[i][j]) for i in range(nx+1) for j in range(na+1)]; add(vs, [(i*(na+1)+j, i*(na+1)+j+1, (i+1)*(na+1)+j+1, (i+1)*(na+1)+j) for i in range(nx) for j in range(na)], m, True)
    for x in (x0+.05, x1-.05):
        for a in (a0+math.degrees(.05/r), a1-math.degrees(.05/r)): lathe([(0, .012), (.018, .010), (.020, 0)], pt(x, a, r-.006), out(a), 'steel', 8)
def cover(x0, x1, R, bays, n, look, hole=.96, a_off=0, depth=0): # shields or blankets over a stretch of hull; beside a port they are cut smaller, so that none is left out that fits
    for j in range(bays):
        b0, b1 = x0+(x1-x0)*j/bays, x0+(x1-x0)*(j+1)/bays
        for i in range(n):
            a0, a1 = a_off+360*i/n, a_off+360*(i+1)/n; m = look(i, j)
            def lay(u0, u1, t0, t1, d):
                if nearport(u0, u1, t0, t1, R, hole):
                    if d < 2: um, tm = (u0+u1)/2, (t0+t1)/2; [lay(*q, d+1) for q in ((u0, um, t0, tm), (um, u1, t0, tm), (u0, um, tm, t1), (um, u1, tm, t1))]
                elif m in ('mli', 'foil'): quilt(u0+.01, u1-.01, t0+.25, t1-.25, R, m)
                elif m: plate(u0, u1, t0, t1, R, m, bolts=d < 2)
            lay(b0, b1, a0, a1, 0)
def gores(x0, r0, x1, r1, n, look): # a cone in strips
    for i in range(n): a0, a1 = 360*i/n+.5, 360*(i+1)/n-.5; ks = [a0+(a1-a0)*k/4 for k in range(5)]; vs = [pt(x0, a, r0) for a in ks]+[pt(x1, a, r1) for a in ks]; fl = 1 if x1 > x0 else -1; add(vs, [(k, k+1, 6+k, 5+k)[::fl] for k in range(4)], look(i), True); rod(pt(x0, a0-.5, r0), pt(x1, a0-.5, r1), .013, 'steel', 6)
def bulkhead(x, r, s): # the flat end round a port: ribs, bolts, a few lines
    lathe([(.64, .0), (r, 0), (r, -.10)], (x, 0, 0), (s, 0, 0), 'alu', 64); [box(pt(x+s*.018, 30*i+15, (r+.84)/2), (.03, .035, r-.86), 'steel', X_, out(30*i+15), .006) for i in range(12)]; [bolt(pt(x, 15*i, r-.06), (s, 0, 0), .018) for i in range(24)]; [pipe([pt(x+s*.05, a+q*3, r-.05) for q in range(9)], .016, 'cloth' if a else 'foil') for a in (20, 200)]
def shell(L, R, bays, n, look, hole=.96, a_off=0, cone=.62, deep=.42): # a round hull with its shields; look(i, j): what panel i of bay j is made of
    h = L/2; rr = R*cone; lathe([(rr, -h+.02), (R-.16, -h+deep), (R-.11, -h+deep+.05), (R-.11, h-deep-.05), (R-.16, h-deep), (rr, h-.02)], (0, 0, 0), X_, 'steel', 72); x0, x1 = -h+deep, h-deep; cover(x0, x1, R, bays, n, look, hole, a_off)
    for j in range(bays+1): ring(R-.05, (x0+(x1-x0)*j/bays, 0, 0), X_, .06, 'alu', 72) if not j % bays else None
    for s in (-1, 1): gores(s*(h-deep+.04), R-.01, s*(h+.01), rr+.03, n, lambda i: 'cloth' if i % 3 else 'alu'); bulkhead(s*(h+.02), rr+.03, s)
    doublers(R)
def doublers(R, hole=.96, xs=0):
    for p in PORT_A: # the plates round it, cut to fit, a little under the others
        rs = (.90, 1.10, 1.30, 1.50); sk = lambda q, t: pt(xs+q*math.cos(R_(t)), p+math.degrees(q*math.sin(R_(t))/R), R-.022)
        for k in range(16): ks = [22.5*k+.8+20.9*j/3 for j in range(4)]; add([sk(q, t) for q in rs for t in ks], [(i*4+j, i*4+j+1, (i+1)*4+j+1, (i+1)*4+j) for i in range(3) for j in range(3)], 'alu' if k % 4 == 1 else 'cloth', True); [bolt(sk(1.06, 22.5*k+t), out(p), .013) for t in (5, 17)]
        lathe([(.80, -.30), (hole-.05, -.26), (hole-.05, .0), (.90, .03), (.80, .03)], pt(xs, p, R-.01), out(p), 'alu', 36); q = way(out(p)); [bolt(pt(xs, p, R+.02)+q @ V((.86*math.cos(R_(20*i)), .86*math.sin(R_(20*i)), 0)), out(p), .015) for i in range(18)]
def jets(p, d, along=X_, k=1, n=5): # a block of thrusters on the hull
    d = V(d).normalized(); u = V(along); w = d.cross(u); box(V(p)+d*.07*k, (.34*k, .30*k, .14*k), 'mli', u, d, .03)
    for i, (a, b, e) in enumerate(((.09, .07, (.5, .3)), (-.09, .07, (-.5, .3)), (.09, -.08, (.5, -.4)), (-.09, -.08, (-.5, -.4)), (0, 0, (0, 0)))[:n]): c = V(p)+d*.13*k+u*a*k+w*b*k; lathe([(.016*k, 0), (.022*k, .03*k), (.055*k, .15*k), (.062*k, .19*k), (.052*k, .18*k), (.018*k, .04*k)], c, d+u*e[0]+w*e[1], 'dark' if i % 2 else 'alu', 16)
def ladder(x0, x1, a, r, m='alu'): # two rails and rungs, off the hull
    w = math.degrees(.17/r); [rod(pt(x0, a+t*w, r+.11), pt(x1, a+t*w, r+.11), .015, m, 6) for t in (-1, 1)]; n = int((x1-x0)/.30); [rod(pt(x0+(i+.5)*(x1-x0)/n, a-w, r+.11), pt(x0+(i+.5)*(x1-x0)/n, a+w, r+.11), .012, m, 6) for i in range(n)]; [rod(pt(x, a+t*w, r), pt(x, a+t*w, r+.11), .012, m, 6) for x in (x0+.05, x1-.05) for t in (-1, 1)]
def bottle(p, r, m='mli', d=(0, 0, 1)): ball(p, r, m, n=20); ring(r+.004, p, d, .028, 'steel', 24); lathe([(0, 0), (.035, 0), (.035, .05), (0, .05)], V(p)+V(d).normalized()*r, d, 'alu', 10) # gas under pressure
def whip(p, d, l=1.1): d = V(d).normalized(); rod(p, V(p)+d*l, .011, 'alu', 6); ball(V(p)+d*l, .03, 'cloth', n=8); rod(V(p), V(p)+d*.14, .03, 'steel', 8)
def dish(p, d, r): d = V(d).normalized(); lathe([(0, 0), (r*.35, .05*r), (r*.72, .2*r), (r, .42*r), (r*.97, .43*r), (r*.68, .24*r), (r*.3, .08*r), (0, .03*r)], p, d, 'cloth', 32); rod(p, V(p)+d*r*.55, .010, 'alu', 6); ball(V(p)+d*r*.57, .035, 'dark', n=8)
# ---------- the port: x points out of the hull, its face at x = 0. Radius .76, as the game's collars ----------
part('port'); lathe([(.70, -1.12), (.66, -1.12), (.66, -.20), (.70, -.16), (.70, -.04), (.60, -.04), (.60, -.30)], (0, 0, 0), X_, 'alu', 40); lathe([(.665, -.95), (.685, -.93), (.685, -.27), (.665, -.25)], (0, 0, 0), X_, 'cloth', 36)
lathe([(.60, -.04), (.60, 0), (.64, .012), (.74, .012), (.76, 0), (.76, -.10), (.70, -.16)], (0, 0, 0), X_, 'alu', 40); [lathe([(r-.011, .008), (r-.007, .020), (r+.007, .020), (r+.011, .008)], (0, 0, 0), X_, 'dark', 40) for r in (.655, .690)] # the two seals
lathe([(0, -.24), (.20, -.24), (.20, -.255), (.24, -.255), (.24, -.235), (.56, -.235), (.60, -.26)], (0, 0, 0), X_, 'cloth', 36); lathe([(0, -.225), (.15, -.225)], (0, 0, 0), X_, 'glass', 28); lathe([(.15, -.24), (.20, -.24), (.20, -.20), (.18, -.19), (.15, -.20)], (0, 0, 0), X_, 'alu', 28); rod((-.19, -.36, -.16), (-.19, -.36, .16), .018, 'yellow', 8); [rod((-.19, -.36, z), (-.235, -.36, z), .014, 'yellow', 6) for z in (-.15, .15)]
for i in range(6): a = 60*i+30; box(pt(-.222, a, .38), (.02, .05, .26), 'steel', X_, out(a), .006)
for i in range(16): a = 22.5*i+11.25; bolt(pt(.012, a, .723), X_, .020, 'dark' if i % 4 else 'steel'); box(pt(-.13, a, .775), (.13, .055, .05), 'steel', X_, out(a), .008)
for i in range(4): a = 90*i+45; n = out(a); box(pt(.035, a, .66), (.15, .17, .018), 'alu', (1, -.28*n.y, -.28*n.z), n, .004); box(pt(-.10, a, .815), (.30, .10, .07), 'yellow', X_, n, .012)
# ---------- the solar wing: it hangs on a hinge at x = 0 and reaches out to x = 7, its cells up. y is its width, 2.1 ----------
part('leaf'); rod((0, 0, 0), (7.0, 0, 0), .035, 'alu', 10); [rod((0, 0, 0), (.30, s*.55, 0), .018, 'alu', 6) for s in (-1, 1)]
for x in (.16, 6.94): box((x, 0, 0), (.14, 2.1, .09), 'alu', b=.015); [box((x, s*.55, .052), (.10, .78, .012), 'cloth', b=.003) for s in (-1, 1)]
for s in (-1, 1):
    add([(.24, s*.10, -.004), (6.86, s*.10, -.004), (6.86, s*1.02, -.004), (.24, s*1.02, -.004)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'copper'); add([(.24, s*.10, .004), (6.86, s*.10, .004), (6.86, s*1.02, .004), (.24, s*1.02, .004)], [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], 'copper')
    for i in range(30):
        x0 = .27+i*.2195
        for j in range(4): y0 = .115+j*.2265; q = [(x0, s*y0), (x0+.208, s*y0), (x0+.208, s*(y0+.215)), (x0, s*(y0+.215))]; q = q if s > 0 else q[::-1]; c = .018; add([(x, y, .007) for x, y in q], [(0, 1, 2, 3)], 'cell')
        if i % 3 == 0: rod((x0-.006, s*.10, .005), (x0-.006, s*1.02, .005), .008, 'alu', 6)
    for y in (.09, 1.035): rod((.24, s*y, 0), (6.86, s*y, 0), .007, 'steel', 6)
part('leaf_mir'); rod((0, 0, 0), (7.0, 0, 0), .055, 'cloth', 14); lathe([(0, 0), (.09, 0), (.09, .10), (0, .12)], (6.96, 0, 0), X_, 'alu', 16); [ring(.06, (.9+1.5*k, 0, 0), X_, .05, 'steel', 16) for k in range(5)]
for s in (-1, 1):
    for k in range(4): # four leaves a side, each in its own frame
        x0, x1 = .34+1.66*k, 1.93+1.66*k; y0, y1 = s*.10, s*1.04; lo, hi = min(y0, y1), max(y0, y1); add([(x0, lo, -.006), (x1, lo, -.006), (x1, hi, -.006), (x0, hi, -.006)], [(3, 2, 1, 0)], 'copper'); add([(x0, lo, .0), (x1, lo, .0), (x1, hi, .0), (x0, hi, .0)], [(0, 1, 2, 3)], 'grid'); [rod((x0, y, 0), (x1, y, 0), .014, 'alu', 6) for y in (lo, hi)]; [rod((x, lo, 0), (x, hi, 0), .014, 'alu', 6) for x in (x0, x1)]; rod((x0, (lo+hi)/2, -.02), (x1, (lo+hi)/2, -.02), .010, 'steel', 6)
        for i in range(8):
            for j in range(5): cx, cy, w, h = x0+.03+i*(x1-x0-.06)/8, lo+.025+j*(hi-lo-.05)/5, (x1-x0-.06)/8-.014, (hi-lo-.05)/5-.014; add([(cx, cy, .005), (cx+w, cy, .005), (cx+w, cy+h, .005), (cx, cy+h, .005)], [(0, 1, 2, 3)], 'cellb')
        if k: [rod((x0-.07, y, 0), (x0, y, 0), .018, 'alu', 6) for y in (lo+.15, hi-.15)]
# ---------- habitat: 8.33 long, 2.26 round ----------
part('mod_can_std'); random.seed(3); RW, RN = 2.26, 1.56 # the core of Mir: a wide work room behind, a cone, a narrower one in front
lathe([(.66, -4.10), (1.35, -4.06), (RW-.14, -3.55), (RW-.10, -3.45), (RW-.10, 1.18), (RW-.16, 1.26), (RN-.06, 1.98), (RN-.06, 3.58), (1.02, 4.06), (.66, 4.12)], (0, 0, 0), X_, 'steel', 72)
cover(-3.45, 1.20, RW, 4, 12, lambda i, j: 'cloth' if i in (1, 4, 7, 10) else 'mli', .96, 15); [ring(RW-.03, (x, 0, 0), X_, .07, 'alu', 72) for x in (-3.45, 1.20)]; doublers(RW)
gores(1.24, RW-.03, 1.96, RN+.03, 12, lambda i: 'mli' if i % 4 else 'alu'); cover(2.0, 3.55, RN, 2, 8, lambda i, j: 'foil' if (i, j) == (6, 1) else 'mli', 0); [ring(RN-.01, (x, 0, 0), X_, .06, 'alu', 64) for x in (2.0, 3.56)]
gores(3.60, RN-.02, 4.06, 1.05, 8, lambda i: 'cloth' if i % 2 else 'mli'); gores(-3.50, RW-.03, -4.08, 1.38, 12, lambda i: 'mli' if i % 3 else 'alu'); bulkhead(-4.09, 1.38, -1); bulkhead(4.09, 1.05, 1)
for a in (0, 180): # white coolers in ribs on both sides, in their frames
    for x0, x1 in ((-3.30, -1.10),): plate(x0, x1, a-21, a+21, RW+.11, 'cloth', .05); [rod(pt(x0+.06+.0*k, a-19+38*k/10, RW+.118), pt(x1-.06, a-19+38*k/10, RW+.118), .012, 'alu', 6) for k in range(11)]; [hoop(x, RW+.02, a-22, a+22, 'alu', .12) for x in (x0, x1)]
for x, a, rr_ in ((-2.5, 62, .17), (-1.6, 236, .20), (-2.9, 300, .15)): window(pt(x, a, RW+.02), out(a), rr_)
for x, a, rr_ in ((2.55, 20, .26), (3.0, 62, .15), (2.5, 160, .17)): window(pt(x, a, RN+.02), out(a), rr_)
for a in (40, 140, 205, 335): rail(-3.3, -1.3, a, RW+.02, 'alu'); rail(2.1, 3.4, a, RN+.02, 'alu')
for a0 in (52, 232): hoop(-3.3, RW, a0, a0+30); hoop(.95, RW, a0+6, a0+24)
ladder(2.05, 3.5, 100, RN); ladder(-3.35, -1.2, 118, RW)
for a in (30, 150, 210, 330): jets(pt(-3.72, a, 2.02), V((-.5, 0, 0))+out(a), (.9, 0, 0)) ; jets(pt(3.75, a, 1.42), V((.6, 0, 0))+out(a), (.8, 0, 0), .8)
for a in (72, 252, 312): cable(-3.4, 1.1, a, RW+.02, 3, 'dark'); cable(2.05, 3.5, a, RN+.02, 2, 'dark')
unit(pt(2.75, 300, RN+.22), (.9, .55, .36), 'mli', 300); unit(pt(-2.3, 98, RW+.20), (.8, .5, .30), 'foil', 98, False); unit(pt(3.0, 222, RN+.16), (.5, .5, .28), 'dark', 222, False)
whip(pt(1.6, 48, 1.9), V((.5, 0, 0))+out(48), 1.3); whip(pt(-3.3, 285, RW), V((-.3, 0, 0))+out(285), .9); whip(pt(3.4, 128, RN), V((.4, 0, 0))+out(128), 1.0); rod(pt(1.5, 128, 1.95), pt(1.5, 128, 2.65), .03, 'alu', 8); dish(pt(1.5, 128, 2.68), V((.4, 0, 0))+out(118), .34)
rod(pt(-.95, 52, RW), pt(-1.05, 52, RW+.25), .05, 'steel', 10); pipe([pt(-1.05, 52, RW+.25), pt(-3.2, 50, RW+.30)], .035, 'alu', 8); [ring(.037, pt(-1.05-.5*k, 52-.45*k, RW+.25+.012*k), X_, .03, 'yellow', 12) for k in range(1, 5)] # the crane, laid along the hull
# ---------- laboratory: 7.50 long, 2.15 round, a blue band, a shelf of experiments outside and a large window ----------
part('mod_lab_mod'); random.seed(6); RL = 2.15; shell(7.50, RL, 4, 16, lambda i, j: 'cloth' if (i*7+j*5) % 11 == 0 else 'alu', a_off=11.25)
for j in range(4): # a small plate in the middle of each shield, as on Kibo
    for i in range(16):
        x, a = -3.33+1.665*(j+.5), 22.5*i+22.5
        if not nearport(x-.3, x+.3, a-5, a+5, RL, 1.0): box(pt(x, a, RL+.006), (.42, .10, .012), 'cloth', X_, out(a), .003); [bolt(pt(x+t*.17, a, RL+.012), out(a), .012) for t in (-1, 1)]
lathe([(RL+.004, -.07), (RL+.024, -.06), (RL+.024, .06), (RL+.004, .07)], (3.22, 0, 0), X_, 'blue', 72)
for a in (34, 146, 214, 326): rail(-3.2, -1.1, a, RL); rail(1.1, 3.2, a, RL)
for x in (-3.2, 3.1): hoop(x, RL, 52, 76); hoop(x, RL, 232, 256); hoop(x, RL, 284, 308)
for a in (57, 237, 303): cable(-3.3, 3.3, a, RL, 4)
window(pt(2.35, 0, RL+.02), out(0), .34); window(pt(-2.4, 180, RL+.02), out(180), .22); window(pt(-2.45, 0, RL+.02), out(0), .22)
u, w = out(128), V(X_).cross(out(128)); c = pt(0, 128, 3.02) # the platform outside, with experiments hung on its edges and standing on it
c = pt(-2.15, 128, 2.86); box(c, (2.9, 2.0, .16), 'mli', X_, u, .03); [rod(pt(-2.15+s_*1.1, 128+t*13, RL), c+V((s_*1.1, 0, 0))+w*-t*.6, .04, 'alu', 8) for s_ in (-1, 1) for t in (-1, 1)]; [box(c+V((-1.2+.48*k, 0, 0))+u*.085, (.03, 1.9, .012), 'alu', X_, u, .002) for k in range(6)]
fan = lambda p, d, k: (lathe([(0, .004), (k, .004), (k*1.16, .012), (k*1.16, 0)], p, d, 'dark', 24), [box(V(p)+V(d)*.010, (k*1.9, .018, .006), 'steel', way(d) @ V((math.cos(R_(45*q)), math.sin(R_(45*q)), 0)), d, 0) for q in range(4)], lathe([(0, .01), (k*.28, .01), (k*.28, .03), (0, .03)], p, d, 'steel', 14))
for i, (x, y, sx, sy, h_, m) in enumerate(((-1.0, .35, .62, .55, .50, 'cloth'), (-.25, .55, .50, .55, .85, 'mli'), (.45, .30, .55, .60, .38, 'foil'), (1.05, .5, .45, .5, .55, 'cloth'), (-.9, -.5, .55, .55, .35, 'mli'), (.0, -.45, .70, .5, .26, 'alu'), (.9, -.5, .6, .6, .46, 'cloth'))): e = c+V((x, 0, 0))+w*y+u*(h_/2+.08); box(e, (sx, sy, h_), m, X_, u, .025); t = e+u*h_/2; fan(t, u, .15) if i % 3 == 0 else box(t+u*.006, (sx*.8, sy*.8, .010), 'cell', X_, u, .002) if i % 3 == 1 else (rod(t, t+u*.35, .02, 'alu', 8), dish(t+u*.35, u+V((.3, 0, 0))+w*.4, .20))
for i in range(3): e = c+V((-.95+.95*i, 0, 0))+w*1.38-u*.12; box(e, (.62, .75, .62), 'cloth' if i != 1 else 'foil', X_, u, .03); fan(e+u*.31, u, .20); fan(e+w*.376, w, .16)
e = c+V((-1.72, 0, 0))-u*.05; box(e, (.55, .8, .62), 'cloth', X_, u, .03); fan(e-V((.276, 0, 0)), (-1, 0, 0), .2)
P = [pt(1.7, 112, RL), pt(1.7, 112, RL+.35), pt(.9, 116, RL+1.75), pt(-.9, 122, RL+2.35), pt(-1.3, 124, RL+1.75)]; lathe([(0, 0), (.24, 0), (.24, .10), (.15, .18), (0, .18)], P[0], out(112), 'alu', 24); [rod(a, b, r_, 'cloth', 14) for a, b, r_ in zip(P, P[1:], (.11, .10, .085, .07))]; [(ball(q, .15, 'alu', n=16), ring(.15, q, X_, .05, 'yellow', 20)) for q in P[1:4]]; [box(P[4]+V((t*.07, 0, 0))-u*.12, (.035, .05, .22), 'dark', X_, u, .006) for t in (-1, 1)] # the arm that tends them
grapple(pt(2.4, 232, RL+.02), out(232)); [pin(pt(x, a, RL-.02), out(a)) for x in (-1.75, 1.75) for a in (0, 180)]; radiator(1.2, 3.1, 316, 338, RL+.07); unit(pt(-2.5, 290, RL+.2), (1.0, .7, .34), 'mli', 290)
# ---------- truss: 6.25 long; its line of ports runs .20 above the middle ----------
part('mod_power_truss'); Z0 = .20; Q = [(.62, -.52+Z0), (.62, .52+Z0), (-.62, .52+Z0), (-.62, -.52+Z0)]
for k in range(4):
    (y0, z0), (y1, z1) = Q[k], Q[(k+1) % 4]; box((0, y0, z0), (6.1, .09, .09), 'alu', b=.015)
    for i in range(9):
        x = -3.04+i*.76; rod((x, y0, z0), (x, y1, z1), .032, 'alu', 8)
        if i < 8 and not (k in (0, 2) and i in (3, 4)) and not (k in (1, 3) and i in (3, 4)): a, b = ((x, y0, z0), (x+.76, y1, z1)) if (i+k) % 2 else ((x, y1, z1), (x+.76, y0, z0)); rod(a, b, .022, 'alu', 8)
        for m in (0,): box((x, y0, z0), (.16, .13, .13), 'steel', b=.02)
for s in (-1, 1): # the end frames, a tunnel for the port, batteries in two rows and a pump
    lathe([(.52, -.03), (.64, -.03), (.64, .03), (.52, .03), (.52, -.03)], (s*3.05, 0, Z0), X_, 'steel', 40); box((s*3.05, 0, Z0), (.06, 1.36, .10), 'alu', b=.01); box((s*3.05, 0, Z0), (.06, .10, 1.16), 'alu', b=.01)
    for i in range(3):
        for j in (-1, 1): c = (s*(1.18+.56*i), j*.25, Z0); box(c, (.48, .44, .72), 'cloth' if i != 1 else 'foil', b=.03); box((c[0], c[1], c[2]+.365), (.34, .30, .012), 'alu', b=.003); rod((c[0]-.12, c[1], c[2]+.42), (c[0]+.12, c[1], c[2]+.42), .012, 'yellow', 6); [rod((c[0]+q*.12, c[1], c[2]+.42), (c[0]+q*.12, c[1], c[2]+.36), .010, 'yellow', 6) for q in (-1, 1)]
    [pipe([(s*.55, y, Z0-.46), (s*2.9, y, Z0-.46)], .025, 'cloth' if y > 0 else 'foil') for y in (-.42, -.34, .42)]
box((0, 0, Z0), (1.1, .98, .88), 'foil', b=.05); [lathe([(.42, -.10), (.60, -.10), (.60, .02), (.42, .02)], (0, s*.60, Z0), (0, s, 0), 'alu', 36) for s in (-1, 1)]; [lathe([(.42, -.10), (.60, -.10), (.60, .02), (.42, .02)], (0, 0, Z0+s*.56), (0, 0, s), 'alu', 36) for s in (-1, 1)]
for s in (-1, 1): # the turning joints under the wings
    for t in (-1, 1): box((s*1.78, t*.40, Z0+.60), (.34, .30, .12), 'steel', b=.02); lathe([(0, 0), (.14, 0), (.14, .10), (.10, .14), (0, .14)], (s*1.78, t*.46, Z0+.66), (0, t*.5, 1), 'alu', 24)
    rod((s*2.2, .64, Z0+.58), (s*3.0, .64, Z0+.58), .016, 'yellow', 6); rod((s*2.2, -.64, Z0+.58), (s*3.0, -.64, Z0+.58), .016, 'yellow', 6)
# ---------- junction: a short hull with six tunnels; its ports are 3.59 from the middle ----------
part('mod_node_hub'); random.seed(9); R = 1.95 # the docking ball of Mir: a sphere in blankets, a cone in strips round every tunnel
ball((0, 0, 0), R-.05, 'steel', n=56); DS = ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))
for l in range(10):
    for i in range(20):
        e0, e1, a0, a1 = -75+15*l+.5, -60+15*l-.5, 18*i+.5, 18*i+17.5; sp = lambda e, a, r: V((r*math.sin(R_(e)), r*math.cos(R_(e))*math.cos(R_(a)), r*math.cos(R_(e))*math.sin(R_(a)))); mid = sp((e0+e1)/2, (a0+a1)/2, 1)
        if max(mid.dot(V(d)) for d in DS) > .80: continue
        q = 4; h = [[(.0 if k in (0, q) or j in (0, q) else random.uniform(.0, .035)) for j in range(q+1)] for k in range(q+1)]; add([sp(e0+(e1-e0)*k/q, a0+(a1-a0)*j/q, R-.02+h[k][j]) for k in range(q+1) for j in range(q+1)], [(k*(q+1)+j, k*(q+1)+j+1, (k+1)*(q+1)+j+1, (k+1)*(q+1)+j) for k in range(q) for j in range(q)], 'foil' if (i*3+l*7) % 31 == 0 else 'mli', True)
for d in DS:
    q = way(d); D = V(d); f = lambda r, a, z: D*z+q @ V((r*math.cos(R_(a)), r*math.sin(R_(a)), 0)); lathe([(1.20, 1.50), (1.27, 1.54), (1.27, 1.66), (1.20, 1.70)], (0, 0, 0), d, 'alu', 56); [bolt(f(1.235, 20*i, 1.67), d, .020) for i in range(18)]
    for i in range(12): a0, a1 = 30*i+.8, 30*i+29.2; ks = [a0+(a1-a0)*k/4 for k in range(5)]; add([f(1.19, a, 1.70) for a in ks]+[f(.87, a, 2.42) for a in ks], [(k, k+1, 6+k, 5+k) for k in range(4)], 'cloth' if i % 3 else 'alu', True); rod(f(1.20, 30*i, 1.69), f(.88, 30*i, 2.43), .014, 'steel', 6)
    lathe([(.80, 2.38), (.90, 2.42), (.90, 2.52), (.80, 2.56), (.80, 3.26), (.86, 3.30), (.86, 3.40), (.78, 3.44), (.66, 3.44)], (0, 0, 0), d, 'alu', 48); lathe([(.825, 2.62), (.845, 2.66), (.845, 2.86), (.825, 2.90)], (0, 0, 0), d, 'mli', 48); lathe([(.825, 2.94), (.845, 2.98), (.845, 3.18), (.825, 3.22)], (0, 0, 0), d, 'cloth', 48)
    for i in range(4): p, e = f(1.0, 90*i+45, 2.5), f(1.0, 90*i+45, 3.25); rod(p, e, .015, 'yellow', 6); [rod(w_, f(.85, 90*i+45, z), .012, 'alu', 6) for w_, z in ((p, 2.5), (e, 3.25))]; rod(f(.90, 90*i+20, 2.46), f(.90, 90*i+20, 3.34), .018, 'dark', 6)
for i, d in enumerate([V((x, y, z)).normalized() for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]): # the eight corners between the ports
    p = d*(R+.01)
    if i % 2 == 0: window(p, d, .16, i % 4 == 0)
    else: jets(p, d, d.orthogonal().normalized(), .9) if i % 4 == 1 else (rod(p, p+d*.35, .025, 'alu', 8), dish(p+d*.36, d+V((0, 0, .5)), .28))
    o_ = d.orthogonal().normalized(); k = d.cross(o_); pipe([d*(R+.10)+o_*.42*math.cos(R_(t))+k*.42*math.sin(R_(t)) for t in range(20, 161, 20)], .015, 'yellow', 6); [rod(d*(R+.10)+o_*.42*math.cos(R_(t))+k*.42*math.sin(R_(t)), (d*(R+.10)+o_*.42*math.cos(R_(t))+k*.42*math.sin(R_(t)))*.93, .012, 'alu', 6) for t in (20, 90, 160)]
# ---------- depot: two great tanks in blankets, a tunnel between them, a frame round both. 7.08 long, 2.46 round ----------
part('mod_depot_mod'); lathe([(.66, -3.54), (.74, -3.50), (.74, 3.50), (.66, 3.54)], (0, 0, 0), X_, 'alu', 48); [plate(-3.2+.915*j, -3.2+.915*(j+1), 45*i, 45*(i+1), .79, 'cloth', bolts=False) for j in range(7) for i in range(8) if not (j == 3 and i % 2 == 0)]
for s in (-1, 1):
    c = (0, s*1.50, 0); r = .88; lathe([(0, -2.55), (.30, -2.52), (.58, -2.40), (.77, -2.20), (.86, -1.98), (r, -1.80), (r, 1.80), (.86, 1.98), (.77, 2.20), (.58, 2.40), (.30, 2.52), (0, 2.55)], c, X_, 'mli', 56)
    for x in (-1.75, -.875, .0, .875, 1.75): ring(r+.005, (x, c[1], 0), X_, .055, 'cloth' if x else 'steel', 56)
    for i in range(12): a = 30*i; pipe([(-2.42, c[1]+.55*math.cos(R_(a)), .55*math.sin(R_(a))), (-1.95, c[1]+.895*math.cos(R_(a)), .895*math.sin(R_(a))), (1.95, c[1]+.895*math.cos(R_(a)), .895*math.sin(R_(a))), (2.42, c[1]+.55*math.cos(R_(a)), .55*math.sin(R_(a)))], .010, 'copper', 5)
    for x in (-2.62, 2.62): lathe([(0, -.08), (.20, -.08), (.20, .08), (0, .08)], (x, c[1], 0), X_, 'steel', 24); pipe([(x, c[1], 0), (x+.22*(1 if x > 0 else -1), c[1], 0), (x+.22*(1 if x > 0 else -1), c[1]*.5, .62), (x*.94, .0, .84)], .045, 'cloth', 10)
    for x in (-2.0, 2.0): # the cradle that carries a tank
        lathe([(r+.04, -.05), (r+.13, -.05), (r+.13, .05), (r+.04, .05), (r+.04, -.05)], (x, c[1], 0), X_, 'alu', 56); [rod((x, c[1]-s*.55, z*.80), (x, s*.25, z*.74), .045, 'alu', 8) for z in (-1, 1)]
    for z in (-1, 1): jets((2.35, s*2.08, z*.72), V((.5, s*.6, z*.6)), (.7, 0, 0), .9); jets((-2.35, s*2.08, z*.72), V((-.5, s*.6, z*.6)), (.7, 0, 0), .9)
    for z in (-1.02, 1.02): box((0, s*1.50, z), (4.3, .11, .11), 'alu', b=.015); rod((-2.9, s*1.5, z), (-3.2, s*.55, z*.5), .035, 'alu', 8); rod((2.9, s*1.5, z), (3.2, s*.55, z*.5), .035, 'alu', 8); rod((-2.15, s*1.5, z), (-2.9, s*1.5, z), .045, 'alu', 8); rod((2.15, s*1.5, z), (2.9, s*1.5, z), .045, 'alu', 8)
    [(rod((x0, s*2.40, .35), (x1, s*2.40, .35), .016, 'yellow', 6), [rod((x, s*2.40, .35), (x, s*2.30, .33), .012, 'alu', 6) for x in (x0+.03, x1-.03)]) for x0, x1 in ((-1.72, -.95), (.95, 1.72))]
    lathe([(.68, -.55), (.80, -.5), (.80, .0), (.68, .05)], (0, s*2.40, 0), (0, s, 0), 'alu', 40); lathe([(.60, -1.7), (.66, -1.7), (.66, .0), (.60, .0)], (0, s*2.40, 0), (0, s, 0), 'steel', 40)
    for z in (-1, 1): # the tunnels to the ports above and below, in blankets and straps
        if s > 0:
            for i in range(8):
                for z0, z1 in ((.82, 1.55), (1.60, 2.36)): ks = [45*i+1.5+42*k/4 for k in range(5)]; h_ = [[random.uniform(0, .028) if 0 < k < 4 and 0 < j < 4 else 0 for k in range(5)] for j in range(5)]; add([V(((.765+h_[j][k])*math.cos(R_(ks[k])), (.765+h_[j][k])*math.sin(R_(ks[k])), z*(z0+(z1-z0)*j/4))) for j in range(5) for k in range(5)], [(j*5+k, j*5+k+1, (j+1)*5+k+1, (j+1)*5+k) for j in range(4) for k in range(4)], 'mli' if (i+int(z0)) % 4 else 'cloth', True)
            [ring(.79, (0, 0, z*q), (0, 0, 1), .035, 'steel', 40) for q in (1.575, 2.38)]; [rod((.88*math.cos(R_(a)), .88*math.sin(R_(a)), z*1.0), (.88*math.cos(R_(a)), .88*math.sin(R_(a)), z*2.3), .015, 'yellow', 6) for a in (0, 180)]
    for z in (-1, 1): lathe([(.66, -1.95), (.74, -1.95), (.74, .0), (.66, .05)], (0, 0, 0), (0, 0, z), 'alu', 40) if s > 0 else None; lathe([(.66, .74), (.74, .74), (.74, 2.45), (.66, 2.48)], (0, 0, 0), (0, 0, z), 'alu', 40) if s > 0 else None
for x in (-1.45, 1.45): # gas that pushes the propellant out, and the coolers that keep it cold
    [bottle((x+t*.36, y, 1.10+.28*(t == 0)), .27, 'cloth' if t else 'mli') for t in (-1, 0, 1) for y in (-.33, .33)]; [bottle((x+t*.5, .62*t, -1.28), .22, 'mli') for t in (-1, 1)]; pipe([(x-.4, 0, 1.0), (x+.4, 0, 1.0)], .025, 'copper')
    unit(V((x, 0, -1.10)), (1.0, .8, .40), a=-90); pipe([(x, .3, -.92), (x, .9, -.6)], .03, 'foil')
    box((x*1.9, 0, 1.16), (.8, .55, .45), 'cloth', b=.03); [lathe([(0, 0), (.13, 0), (.13, .05), (0, .05)], (x*1.9+t*.19, 0, 1.385), (0, 0, 1), 'dark', 20) for t in (-1, 1)]
# ---------- greenhouse: 7.92 long, 2.31 round; panes between ribs, beds of plants, lamps along the roof ----------
part('mod_greenhouse'); random.seed(8); R = 2.31; h = 3.96
for s in (-1, 1): lathe([(1.25, s*(h+.02)), (1.33, s*h), (R-.05, s*(h-.42)), (R, s*(h-.55)), (R, s*(h-.95)), (R-.10, s*(h-.97))][::s], (0, 0, 0), X_, 'cloth', 72); lathe([(0, 0), (R-.12, 0)], (s*(h-.9), 0, 0), (-s, 0, 0), 'alu', 72); lathe([(.70, 0), (1.27, 0)], (s*(h+.02), 0, 0), (s, 0, 0), 'alu', 48); ring(R+.01, (s*(h-.75), 0, 0), X_, .07, 'alu', 72); [bolt(pt(s*(h-.55), 15*i, R), out(15*i), .016) for i in range(24)]
X0, X1 = -h+.95, h-.95; nb = 6
for j in range(nb+1): x = X0+(X1-X0)*j/nb; lathe([(R-.13, -.045), (R-.01, -.045), (R+.02, -.02), (R+.02, .02), (R-.01, .045), (R-.13, .045), (R-.13, -.045)], (x, 0, 0), X_, 'alu', 72)
for i in range(16): a = 22.5*i+11.25; box(pt(0, a, R-.05), (X1-X0, .05, .10), 'alu', X_, out(a), .01)
for i in range(16): # the panes: clear above, white shields below
    a0, a1 = 22.5*i-11.25, 22.5*i+11.25; mid = 22.5*i % 360
    for j in range(nb):
        x0, x1 = X0+(X1-X0)*j/nb+.05, X0+(X1-X0)*(j+1)/nb-.05
        if nearport(x0, x1, a0, a1, R, .80): continue
        if 190 < mid < 350: plate(x0-.03, x1+.03, a0+.6, a1-.6, R-.01, 'cloth', bolts=False)
        else: ks = [a0+.7+(a1-a0-1.4)*k/4 for k in range(5)]; add([pt(x, a, R-.045) for x in (x0, x1) for a in ks], [(k, k+1, 6+k, 5+k) for k in range(4)], 'clear', True)
for a in PORT_A: lathe([(.66, -.75), (.80, -.75), (.80, .06), (.66, .06)], pt(0, a, R), out(a), 'alu', 40)
box((0, 0, -1.02), (X1-X0, 2.9, .08), 'alu', b=.01); box((0, 0, -.96), (X1-X0, .62, .03), 'dark', b=.005)
for y in (-1.05, 1.05): # the beds
    box((0, y, -.72), (X1-X0-.1, .98, .34), 'cloth', b=.03); box((0, y, -.545), (X1-X0-.2, .86, .03), 'soil', b=.005); [rod((X0+.1, y+t*.5, -.52), (X1-.1, y+t*.5, -.52), .015, 'blue', 6) for t in (-1, 1)]
    for i in range(22):
        for k in range(3):
            if abs(X0+.3+i*(X1-X0-.6)/21) < .62 and abs(y) > 1.3: continue
            c = V((X0+.3+i*(X1-X0-.6)/21+random.uniform(-.05, .05), y+(k-1)*.28+random.uniform(-.04, .04), -.53)); t = (i//5+(1 if y > 0 else 0)) % 4; H = (.16, .30, .46, .22)[t]*random.uniform(.8, 1.2); m = 'leaf' if (i+k) % 3 else 'green'; nl = 7; rod(c, c+V((0, 0, H*.7)), .007, 'green', 4) if t else None
            for q in range(nl): # leaves: each a bent blade
                a = 2*math.pi*q/nl+i; l = (.15, .13, .12, .17)[t]*random.uniform(.8, 1.2); z = H*(.25+.7*q/nl) if t else .02; u = V((math.cos(a), math.sin(a), 0)); w = V((-u.y, u.x, 0))*l*.30; b = c+V((0, 0, z)); add([b, b+u*l*.5+w+V((0, 0, l*.45)), b+u*l*.5-w+V((0, 0, l*.45)), b+u*l+V((0, 0, l*.40))], [(0, 2, 1), (1, 2, 3)], m)
            if t == 2 and k == 1: ball(c+V((.05, .03, H*.6)), .035, 'red', n=8)
for y in (-.62, .62): box((-1.85, y, 1.62), (2.1, .24, .07), 'alu', b=.01); box((-1.85, y, 1.578), (2.0, .18, .012), 'glow', b=0); box((1.85, y, 1.62), (2.1, .24, .07), 'alu', b=.01); box((1.85, y, 1.578), (2.0, .18, .012), 'glow', b=0); [rod((x, y, 1.65), (x, y*1.15, 2.1), .012, 'steel', 6) for x in (-2.7, -1.0, 1.0, 2.7)]
for a in (-35, 215): rail(-2.8, -1.0, a, R); rail(1.0, 2.8, a, R); cable(-3.3, 3.3, a+(12 if a > 0 else -12), R, 3)
unit(pt(-2.3, 292, R+.20), (1.1, .7, .36), a=292); unit(pt(2.3, 248, R+.20), (1.1, .7, .36), a=248)
# ---------- dome: stands on z = 0. Ports .80 up, 3.44 from the middle ----------
part('mod_hab_dome'); random.seed(5); R = 3.06; prof = lambda e: (R*math.cos(R_(e)), .42+2.12*math.sin(R_(e))); lathe([(R+.06, 0), (R+.06, .36), (R, .42)]+[prof(e) for e in range(5, 88, 6)]+[(.12, 2.54), (0, 2.54)], (0, 0, 0), (0, 0, 1), 'steel', 72)
pol = lambda r, a, z: V((r*math.cos(R_(a)), r*math.sin(R_(a)), z))
for l, (e0, e1, n) in enumerate(((2, 24, 24), (25, 45, 24), (46, 64, 12), (65, 80, 12))): # rows of bowed plates
    for i in range(n):
        a0, a1 = 360*i/n+.7, 360*(i+1)/n-.7; mid = (a0+a1)/2
        if l == 0 and abs(((mid+45) % 90)-45) < 17: continue
        k = 5; es = [e0+(e1-e0)*q/3 for q in range(4)]; vs = [pol(prof(e)[0]+.055*math.cos(R_(e)), a0+(a1-a0)*q/(k-1), prof(e)[1]+.055*math.sin(R_(e))) for e in es for q in range(k)]; m = 'alu' if (i*5+l*3) % 13 == 0 else 'cloth'; add(vs, [(j*k+q, j*k+q+1, (j+1)*k+q+1, (j+1)*k+q) for j in range(3) for q in range(k-1)], m, True)
        edge = [vs[q] for q in range(k)]+[vs[j*k+k-1] for j in range(1, 4)]+[vs[3*k+q] for q in range(k-2, -1, -1)]+[vs[j*k] for j in range(2, 0, -1)]; c0 = V((0, 0, .6)); low = [p-(p-c0).normalized()*.05 for p in edge]; ne = len(edge); add(edge+low, [(q, ne+q, ne+(q+1) % ne, (q+1) % ne) for q in range(ne)], m)
        for q in (0, k-1):
            for j in (0, 3): p = vs[j*k+q]; n_ = (p-c0).normalized(); bolt(p+(sum((vs[j_*k+q_] for j_ in (1, 2) for q_ in (1, 3)), V((0, 0, 0)))/4-p).normalized()*.05+n_*.002, n_, .013)
for i in range(30): # sacks of ground round its foot
    a = 12*i+random.uniform(-2, 2)
    if abs(((a+45) % 90)-45) < 15: continue
    for l in range(2): p = pol(R+.28-.10*l, a+(6 if l else 0), .13+.20*l); u = V((-math.sin(R_(a)), math.cos(R_(a)), 0)); ball(p, .33, 'soil', (1, 1, .42), 12) if 0 else None; q = 10; vs = []; [vs.append(p+u*.34*math.copysign(abs(math.cos(t))**.6, math.cos(t))*c_+V((u.y, -u.x, 0))*.19*math.copysign(abs(math.sin(t))**.6, math.sin(t))*c_+V((0, 0, z_))) for c_, z_ in ((.70, -.12), (1, -.05), (1, .05), (.70, .115)) for t in [2*math.pi*w/q for w in range(q)]]; add(vs, [(j*q+w, j*q+(w+1) % q, (j+1)*q+(w+1) % q, (j+1)*q+w) for j in range(3) for w in range(q)]+[tuple(range(3*q, 4*q))], 'soil', True)
for a in PORT_A: d = pol(1, a, 0); lathe([(.66, 2.55), (.84, 2.55), (.84, 3.10), (.76, 3.16), (.66, 3.16)], (0, 0, .80), d, 'alu', 40); [bolt(V((0, 0, .8))+d*3.16+way(d) @ V((.71*math.cos(R_(30*i)), .71*math.sin(R_(30*i)), 0)), d, .016) for i in range(12)]; box(d*2.9+V((0, 0, .06)), (1.0, 1.5, .12), 'steel', d, (0, 0, 1), .02)
for a in (45, 135, 225, 315): # windows under a hood, between the ports
    e = 33; r, z = prof(e); n_ = V((math.cos(R_(a))*math.cos(R_(40)), math.sin(R_(a))*math.cos(R_(40)), math.sin(R_(40)))); window(pol(r+.07, a, z+.05), n_, .25, False); lathe([(.345, .03), (.40, .03), (.40, .26), (.345, .26)], pol(r+.07, a, z+.05), n_, 'cloth', 24, 30, 150) if 0 else None
lathe([(0, 0), (.62, 0), (.66, .05), (.66, .22), (.58, .30), (0, .34)], (0, 0, 2.52), (0, 0, 1), 'alu', 40); [box(pol(.64, 45*i, 2.66), (.05, .18, .12), 'dark', pol(1, 45*i, 0), (0, 0, 1), .008) for i in range(8)]; rod((.25, .1, 2.8), (.25, .1, 4.1), .022, 'alu', 8); ball((.25, .1, 4.13), .05, 'red', n=10); rod((-.25, -.1, 2.8), (-.25, -.1, 3.5), .018, 'alu', 8); lathe([(0, 0), (.20, .03), (.34, .11), (.33, .12), (.19, .045), (0, .018)], (-.25, -.1, 3.5), (-.6, -.5, .7), 'cloth', 28)
for a in (22, 112): p = [pol(prof(e)[0]+.16, a, prof(e)[1]+.13) for e in range(0, 78, 9)]; [pipe([q+V((-math.sin(R_(a)), math.cos(R_(a)), 0))*s*.2 for q in p], .016, 'yellow') for s in (-1, 1)]; [rod(q-V((-math.sin(R_(a)), math.cos(R_(a)), 0))*.2, q+V((-math.sin(R_(a)), math.cos(R_(a)), 0))*.2, .014, 'yellow', 6) for q in p]
for a in (67, 157, 247, 337): r, z = prof(12); box(pol(r+.22, a, z+.02), (.30, .9, .55), 'cloth' if a != 157 else 'foil', pol(1, a, 0), (0, 0, 1), .03); lathe([(0, 0), (.07, 0), (.09, .05), (0, .05)], pol(r+.25, a, z+.42), pol(1, a, -.35), 'lamp', 16)
# ---------- fuel plant: stands on z = 0, 6.8 long and 4.2 deep. Ports 1.30 up, at x 3.78 and y 2.50 ----------
part('mod_isru_plant'); [box((0, y, .16), (6.9, .22, .30), 'steel', b=.03) for y in (-1.8, 0, 1.8)]; [box((x, 0, .16), (.2, 3.8, .26), 'steel', b=.03) for x in (-3.2, -1.1, 1.1, 3.2)]; [lathe([(0, 0), (.24, 0), (.20, .06), (0, .07)], (x, y, 0), (0, 0, 1), 'alu', 24) for x in (-3.2, 3.2) for y in (-1.8, 1.8)]
box((0, 0, .36), (6.8, 4.0, .06), 'alu', b=.008); [box((-3.2+.4*i, 0, .395), (.03, 3.9, .012), 'steel', b=0) for i in range(17)]
for s in (-1, 1): box((s*2.95, 0, 1.30), (1.3, 1.9, 1.75), 'cloth', b=.06); lathe([(.66, -.5), (.84, -.5), (.84, .05), (.66, .05)], (s*3.55, 0, 1.30), (s, 0, 0), 'alu', 40); lathe([(.66, -1.5), (.84, -1.5), (.84, .05), (.66, .05)], (0, s*2.25, 1.30), (0, s, 0), 'alu', 40); [box((s*2.95, t*.955, 1.3), (1.0, .02, 1.3), 'alu', b=.005) for t in (-1, 1)]; [[bolt((s*2.95+u*.46, t*.966, 1.3+w*.6), (0, t, 0), .016) for u in (-1, 1) for w in (-1, 1)] for t in (-1, 1)]; box((s*2.95, 0, 2.24), (1.0, 1.5, .12), 'alu', b=.02); [lathe([(0, .0), (.27, 0), (.27, .09), (.23, .10), (.23, .03), (0, .03)], (s*2.95, t*.38, 2.30), (0, 0, 1), 'steel', 28) for t in (-1, 1)]; [[box((s*2.95, t*.38, 2.35), (.44, .05, .02), 'dark', (math.cos(R_(k*45)), math.sin(R_(k*45)), 0), (0, 0, 1), .002) for k in range(4)] for t in (-1, 1)]
box((0, 0, 1.30), (1.9, 1.7, 1.75), 'foil', b=.06)
for x, y, r, h_, m in ((-1.55, 1.25, .48, 2.9, 'cloth'), (1.55, 1.25, .48, 2.9, 'cloth'), (-1.55, -1.25, .36, 3.6, 'alu'), (1.55, -1.25, .30, 3.9, 'alu')): # tanks and columns
    z = .62; lathe([(0, 0), (r*.55, .04), (r*.88, .16), (r, .34), (r, h_-.34), (r*.88, h_-.16), (r*.55, h_-.04), (0, h_)], (x, y, z), (0, 0, 1), m, 40); [ring(r+.006, (x, y, z+h_*t), (0, 0, 1), .045, 'steel' if m == 'alu' else 'blue', 40) for t in (.16, .5, .84)]; [rod((x+r*.8*math.cos(R_(90*i+45)), y+r*.8*math.sin(R_(90*i+45)), .38), (x+r*.8*math.cos(R_(90*i+45)), y+r*.8*math.sin(R_(90*i+45)), z+.25), .035, 'steel', 8) for i in range(4)]
    if m == 'alu': [lathe([(r+.01, 0), (r+.07, .0), (r+.07, .05), (r+.01, .05)], (x, y, z+.9+.42*i), (0, 0, 1), 'copper', 36) for i in range(5)]; rod((x, y, z+h_), (x, y, z+h_+.35), .05, 'steel', 12); lathe([(0, 0), (.10, 0), (.10, .07), (0, .10)], (x, y, z+h_+.35), (0, 0, 1), 'red', 20)
for pts, r, m in (([(-1.55, 1.25, 3.5), (-1.55, 1.25, 3.72), (1.55, 1.25, 3.72), (1.55, 1.25, 3.5)], .05, 'cloth'), ([(-1.55, -.88, 2.9), (-1.55, .2, 2.9), (-1.55, .2, 2.0)], .05, 'foil'), ([(1.55, -.9, 3.2), (1.55, .1, 3.2), (.6, .1, 3.2), (.6, .1, 2.1)], .05, 'foil'), ([(-1.55, -1.25, 3.9), (.0, -1.25, 3.9), (.0, -1.25, 2.6), (1.25, -1.25, 2.6)], .04, 'blue'), ([(-.6, .5, 2.1), (-.6, .5, 2.55), (-1.1, 1.1, 2.55)], .035, 'red'), ([(-2.3, -1.55, .5), (2.3, -1.55, .5)], .045, 'cloth'), ([(-2.3, -1.70, .5), (2.3, -1.70, .5)], .045, 'blue'), ([(.55, -.84, 1.9), (.55, -1.4, 1.9), (.55, -1.4, .5)], .035, 'copper')): pipe(pts, r, m, 12); [lathe([(r, -.03), (r*1.9, -.03), (r*1.9, .03), (r, .03)], (V(pts[0])+V(pts[1]))/2, V(pts[1])-V(pts[0]), 'steel', 16)]
for p in ((-.4, -1.25, 3.9), (1.0, 1.25, 3.72), (-1.55, -.3, 2.9)): rod(p, V(p)+V((0, 0, .18)), .016, 'steel', 6); lathe([(.07, -.012), (.10, -.012), (.10, .012), (.07, .012), (.07, -.012)], V(p)+V((0, 0, .18)), (0, 0, 1), 'red', 20)
[rod((x, y, .4), (x, y, 1.35), .020, 'yellow', 6) for x in (-2.15, -1.1, 1.1, 2.15) for y in (-1.95, 1.95)]; [rod((s*2.15, y, z), (s*1.1, y, z), .018, 'yellow', 6) for s in (-1, 1) for y in (-1.95, 1.95) for z in (.9, 1.35)]
vs = [(-.75, .55, 3.0), (.35, .55, 3.0), (.35, -.55, 3.0), (-.75, -.55, 3.0), (-.45, .25, 2.2), (.05, .25, 2.2), (.05, -.25, 2.2), (-.45, -.25, 2.2)]; add(vs, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)], 'yellow'); box((-.2, 0, 2.93), (1.0, 1.0, .06), 'soil', b=.02); [box((-.2+s*.55, 0, 3.0), (.04, 1.14, .06), 'steel', b=.005) for s in (-1, 1)]; [box((-.2, s*.55, 3.0), (1.14, .04, .06), 'steel', b=.005) for s in (-1, 1)] # ground goes in here
for x in (-3.2, 3.2): rod((x, 1.7, 2.15), (x, 1.7, 3.1), .025, 'alu', 8); box((x, 1.7, 3.15), (.30, .12, .18), 'steel', b=.02); box((x, 1.765, 3.15), (.24, .012, .13), 'lamp', b=0)
# ---------- reactor: stands on z = 0. Ports 1.30 up, 3.44 from the middle. Coolers open like a flower above it ----------
part('mod_reactor_pad'); lathe([(0, .22), (2.55, .22), (2.75, .16), (2.95, .0)], (0, 0, 0), (0, 0, 1), 'steel', 72); ring(2.55, (0, 0, .22), (0, 0, 1), .07, 'alu', 72); [box(pol(2.05, 30*i+15, .235), (.55, .09, .03), 'yellow' if i % 2 else 'dark', pol(1, 30*i+15, 0), (0, 0, 1), .004) for i in range(12)]
lathe([(0, .22), (.98, .22), (.98, .80), (.90, .88), (0, .88)], (0, 0, 0), (0, 0, 1), 'alu', 56); [bolt(pol(.90, 20*i, .88), (0, 0, 1), .022) for i in range(18)]; lathe([(.62, .88), (.66, .92), (.66, 1.72), (.60, 1.80), (.30, 1.84)], (0, 0, 0), (0, 0, 1), 'copper', 48); [ring(.67, (0, 0, z), (0, 0, 1), .05, 'steel', 48) for z in (1.02, 1.32, 1.62)]; lathe([(.30, 1.80), (.52, 1.90), (.74, 2.32), (.74, 2.40), (0, 2.40)], (0, 0, 0), (0, 0, 1), 'red', 48) # core, and the shield over it
for i in range(8): # engines that make the power, and the heat pipes up into the coolers
    a = 45*i; p = pol(.44, a, 2.42); rod(p, p+V((0, 0, .62)), .085, 'alu', 16); ring(.088, p+V((0, 0, .30)), (0, 0, 1), .03, 'copper', 20); pipe([p+V((0, 0, .62)), pol(.50, a, 3.25), pol(.95, a, 3.62)], .030, 'copper', 8)
rod((0, 0, 2.4), (0, 0, 3.7), .12, 'steel', 20); lathe([(0, 0), (.30, 0), (.34, .05), (.26, .16), (0, .2)], (0, 0, 3.62), (0, 0, 1), 'alu', 32)
for i in range(12): # the coolers
    a0, a1 = 30*i+1.6, 30*i+28.4; f = lambda r, a: pol(r, a, 3.50+.16*(r-.6)+.05*(r-.6)**2); rs = (.60, 1.3, 2.0, 2.75); ks = [a0+(a1-a0)*q/3 for q in range(4)]; up = [f(r, a) for r in rs for a in ks]; fs = [(j*4+q, j*4+q+1, (j+1)*4+q+1, (j+1)*4+q) for j in range(3) for q in range(3)]; add([p+V((0, 0, .018)) for p in up], [g_ for g_ in fs], 'cloth', True); add([p-V((0, 0, .018)) for p in up], [g_[::-1] for g_ in fs], 'cloth', True); [pipe([f(r, a0+(a1-a0)*q)+V((0, 0, .024)) for r in rs], .014, 'alu', 6) for q in (.02, .26, .5, .74, .98)]; rod(f(2.75, a0), f(2.75, a1), .024, 'alu', 6); rod(pol(.16, a0+13, 2.95), f(1.9, a0+13.4)-V((0, 0, .03)), .018, 'steel', 6)
for a in PORT_A: # the way in, past a wall of ground
    d = pol(1, a, 0); lathe([(.66, 2.30), (.82, 2.30), (.82, 3.38), (.66, 3.40)], (0, 0, 1.30), d, 'alu', 40); lathe([(.60, 1.1), (.66, 1.1), (.66, 2.4), (.60, 2.4)], (0, 0, 1.30), d, 'steel', 40); [rod(d*r+V((-d.y, d.x, 0))*s*.5+V((0, 0, .2)), d*r+V((-d.y, d.x, 0))*s*.45+V((0, 0, .8)), .05, 'steel', 8) for r in (2.45,) for s in (-1, 1)]
for a in (45, 135, 225, 315): c = pol(1.95, a, .62); box(c, (.62, .95, .78), 'cloth' if a != 135 else 'foil', pol(1, a, 0), (0, 0, 1), .04); box(c+pol(.32, a, 0), (.02, .6, .5), 'dark', pol(1, a, 0), (0, 0, 1), .005); [box(c+pol(.335, a, 0)+V((0, 0, -.16+.08*k)), (.02, .52, .02), 'alu', pol(1, a, 0), (0, 0, 1), .002) for k in range(5)]; pipe([pol(1.6, a, .5), pol(1.05, a, .5)], .05, 'dark', 10)
# ---------- garage: stands on z = 0, 7.6 by 5.2, 3.1 high. Ports 1.56 up, at x 4.18 and y 3.10. Its doors are beside the ports ----------
part('mod_rover_garage'); W, D_, H = 3.80, 2.60, 3.0; box((0, 0, .10), (7.9, 5.5, .20), 'steel', b=.03)
for s in (-1, 1): # the long walls in ribs, the end walls in panels
    for i in range(9):
        x = -W+.42+i*.845
        if s < 0 and i < 3: continue # the doorway
        if 3 <= i <= 5: [box((x, s*(D_-.05), z), (.80, .10, h_), 'cloth', b=.02) for z, h_ in ((.38, .32), (2.72, .42))]; continue
        for k in range(3): box((x, s*(D_-.05), .62+.90*k), (.81, .10, .86), 'alu' if (i*3+k*2) % 7 == 0 else 'cloth', b=.02); [bolt((x+u*.34, s*D_, .62+.90*k+w*.36), (0, s, 0), .016) for u in (-1, 1) for w in (-1, 1)]
    for i in range(5):
        y = -D_+.56+i*1.01
        if i == 2: [box((s*(W-.05), y, z), (.10, .96, h_), 'cloth', b=.02) for z, h_ in ((.38, .32), (2.72, .42))]; continue
        for k in range(3): box((s*(W-.05), y, .62+.90*k), (.10, .97, .86), 'cloth' if (i+k*2) % 5 else 'alu', b=.02); [bolt((s*W, y+u*.42, .62+.90*k+w*.36), (s, 0, 0), .016) for u in (-1, 1) for w in (-1, 1)]
    for y in (-D_+.02, D_-.02): box((s*(W-.02), y, 1.6), (.16, .16, 2.9), 'steel', b=.02)
    lathe([(.66, -.5), (.84, -.5), (.84, .04), (.66, .04)], (s*(W+.10), 0, 1.56), (s, 0, 0), 'alu', 40); box((s*(W-.10), 0, 1.56), (.06, 1.9, 1.9), 'steel', b=.02); lathe([(.66, -.5), (.84, -.5), (.84, .04), (.66, .04)], (0, s*(D_+.18), 1.56), (0, s, 0), 'alu', 40); box((0, s*(D_-.10), 1.56), (2.0, .06, 1.9), 'steel', b=.02)
# roof: bowed, ribbed, with lamps and a cooler
for i in range(9): x0 = -W-.05+i*.855; ks = [-1+2*q/10 for q in range(11)]; f = lambda x, t: V((x, t*(D_+.12), 3.02+.34*(1-t*t))); vs = [f(x, t) for x in (x0+.02, x0+.835) for t in ks]; add(vs, [(q, 11+q, 12+q, q+1) for q in range(10)], 'cloth' if i % 4 else 'alu', True); pipe([f(x0, t)+V((0, 0, .02)) for t in ks], .030, 'alu', 6)
pipe([V((W+.02, t*(D_+.12), 3.04+.34*(1-t*t))) for t in [-1+2*q/10 for q in range(11)]], .035, 'alu', 6); [box((0, s*(D_+.10), 3.0), (7.8, .12, .14), 'steel', b=.02) for s in (-1, 1)]
for s in (-1, 1): vs = [V((s*(W-.02), -D_, 2.95)), V((s*(W-.02), D_, 2.95))]+[V((s*(W-.02), t*D_, 3.02+.34*(1-t*t))) for t in [1-2*q/10 for q in range(11)]]; add(vs, [tuple(range(len(vs)))[::s]], 'alu')
# the open doorway on the near side, a rover inside, a ramp
DX0, DX1 = -W+.05, -1.30; cx = (DX0+DX1)/2; [box((x, -D_+.02, 1.55), (.14, .22, 2.8), 'yellow', b=.02) for x in (DX0+.05, DX1)]; box((cx, -D_+.02, 2.92), (DX1-DX0+.14, .26, .20), 'yellow', b=.02)
[box((cx, -D_-.02+.035*(k % 2), 2.72-.11*k), (DX1-DX0-.16, .05, .10), 'alu', b=.012) for k in range(5)]; box((cx, -D_+2.2, 1.5), (DX1-DX0+.4, .05, 2.8), 'dark', b=0); [box((x, -D_+1.1, 1.5), (.05, 2.2, 2.8), 'dark', b=0) for x in (DX0-.02, DX1+.10)]; box((cx, -D_+1.1, .22), (DX1-DX0+.2, 2.3, .04), 'steel', b=0); box((cx, -D_+1.2, 2.80), (.5, 1.2, .05), 'lamp', b=.01)
add([(DX0+.1, -D_-.1, .20), (DX1-.05, -D_-.1, .20), (DX1-.05, -D_-1.15, .02), (DX0+.1, -D_-1.15, .02), (DX0+.1, -D_-.1, .0), (DX1-.05, -D_-.1, .0)], [(3, 2, 1, 0), (0, 4, 3), (1, 2, 5)], 'steel'); [box((cx, -D_-.25-.17*k, .185-.029*k), (DX1-DX0-.3, .03, .02), 'alu', (1, 0, 0), (0, -.17, 1), 0) for k in range(6)]
rx, ry = cx, -D_+1.05; box((rx, ry, .72), (1.15, 1.9, .14), 'alu', b=.03); box((rx, ry+.25, .88), (1.0, .9, .2), 'cloth', b=.03); [lathe([(.18, -.13), (.33, -.13), (.37, -.07), (.37, .07), (.33, .13), (.18, .13), (.18, -.13)], (rx+s*.66, ry+t*.62, .60), (1, 0, 0), 'dark', 28) for s in (-1, 1) for t in (-1, 0, 1)]; [lathe([(0, -.05), (.19, -.05), (.19, .05), (0, .05)], (rx+s*.66, ry+t*.62, .60), (1, 0, 0), 'alu', 20) for s in (-1, 1) for t in (-1, 0, 1)]; [box((rx+s*.27, ry-.25, 1.0), (.42, .42, .10), 'red', b=.03) for s in (-1, 1)]; [box((rx+s*.27, ry-.02, 1.28), (.42, .08, .55), 'red', b=.03) for s in (-1, 1)]; rod((rx, ry-.85, .78), (rx, ry-.85, 1.5), .022, 'alu', 8); box((rx, ry-.85, 1.5), (.3, .05, .2), 'dark', b=.01)
for x in (-1.9, 1.2): box((x, .55, 3.52), (1.3, 1.0, .34), 'cloth', b=.03); [box((x-.5+.125*k, .55, 3.70), (.03, .86, .05), 'alu', b=.004) for k in range(9)]
rod((3.3, 2.1, 3.1), (3.3, 2.1, 4.6), .025, 'alu', 8); ball((3.3, 2.1, 4.64), .06, 'red', n=12); rod((2.9, -2.2, 3.1), (2.9, -2.2, 3.7), .02, 'alu', 8); lathe([(0, 0), (.24, .035), (.42, .13), (.41, .145), (.23, .055), (0, .02)], (2.9, -2.2, 3.7), (.7, -.4, .6), 'cloth', 32)
for x in (-3.6, 1.6, 3.5): box((x, -D_-.14, 2.62), (.34, .14, .18), 'steel', b=.02); box((x, -D_-.215, 2.61), (.27, .012, .12), 'lamp', b=0)
box((2.55, -D_-.22, .75), (1.5, .44, 1.0), 'foil', b=.04); pipe([(2.0, -D_-.2, 1.25), (2.0, -D_-.2, 1.7), (2.0, -D_, 1.7)], .05, 'cloth', 10); [rod((2.9+.2*k, -D_-.3, 1.25), (2.9+.2*k, -D_-.3, 1.5), .04, 'copper', 12) for k in range(2)]
# ---------- the same for modules of the player's own design: they take the place of those in station_kit.py. Built along x, then stood up ----------
def own(name, h, fn): # a module along x from 0 to h
    global PART; part(name); fn(); [[vs.__setitem__(i, (-v[2], v[1], v[0])) for i, v in enumerate(vs)] for (p, _, _), (vs, _) in HEAP.items() if p == name]
def ownshell(R, x0, x1, ends, bays, n, look, doors=(), dr=.55, mid=None):
    mid = (x0+x1)/2 if mid is None else mid; lathe([(.50, x0-ends+.02), (R*.52, x0-ends+.02), (R-.14, x0-.06), (R-.10, x0), (R-.10, x1), (R-.14, x1+.06), (R*.52, x1+ends-.02), (.50, x1+ends-.02)], (0, 0, 0), X_, 'steel', 64)
    global PORT_A; keep_, PORT_A = PORT_A, doors
    shift = lambda b: b-mid
    for j in range(bays):
        b0, b1 = x0+(x1-x0)*j/bays, x0+(x1-x0)*(j+1)/bays
        for i in range(n):
            a0, a1 = 360*(i+.5)/n, 360*(i+1.5)/n; m = look(i, j)
            def lay(u0, u1, t0, t1, d):
                if doors and nearport(shift(u0), shift(u1), t0, t1, R, dr*1.32):
                    if d < 2: um, tm = (u0+u1)/2, (t0+t1)/2; [lay(*q, d+1) for q in ((u0, um, t0, tm), (um, u1, t0, tm), (u0, um, tm, t1), (um, u1, tm, t1))]
                elif m in ('mli', 'foil'): quilt(u0+.01, u1-.01, t0+.3, t1-.3, R-.02, m, .020)
                elif m: plate(u0, u1, t0, t1, R, m, bolts=d < 2)
            lay(b0, b1, a0, a1, 0)
    [ring(R-.03, (x, 0, 0), X_, .06, 'alu', 64) for x in (x0, x1)]
    for p in doors: # a round hatch in its frame
        d = out(p); lathe([(0, -.02), (dr*.9, -.02), (dr*.92, .03), (dr, .03), (dr, -.05)], pt(mid, p, R-.01), d, 'cloth', 32); lathe([(dr, -.20), (dr*1.3, -.18), (dr*1.3, .0), (dr*1.18, .06), (dr, .06)], pt(mid, p, R-.03), d, 'alu', 36); [bolt(pt(mid, p, R+.03)+way(d) @ V((dr*1.1*math.cos(R_(30*i)), dr*1.1*math.sin(R_(30*i)), 0)), d, .015) for i in range(12)]; lathe([(0, .0), (dr*.26, .0)], pt(mid, p, R+.025), d, 'glass', 20); ring(dr*.28, pt(mid, p, R+.025), d, .03, 'alu', 20); pipe([pt(mid-.16, p, R+.02), pt(mid-.16, p, R+.07), pt(mid+.16, p, R+.07), pt(mid+.16, p, R+.02)], .014, 'yellow', 6) if dr > .6 else None
        sk = lambda q, t: pt(mid+q*math.cos(R_(t)), p+math.degrees(q*math.sin(R_(t))/R), R-.045)
        for k in range(16): ks = [22.5*k+.8+20.9*j/3 for j in range(4)]; add([sk(q, t) for q in (dr*1.28, dr*1.6, dr*2.0) for t in ks], [(i*4+j, i*4+j+1, (i+1)*4+j+1, (i+1)*4+j) for i in range(2) for j in range(3)], 'alu' if k % 4 == 1 else 'cloth', True)
    PORT_A = keep_
    for s_, x in ((-1, x0), (1, x1)): gores(x+s_*.03, R-.03, x+s_*(ends-.02), R*.52+.03, n, lambda i: 'cloth' if i % 3 else 'mli')
def endport(x, s_, k): lathe([(0, .02), (.44*k, .02), (.50*k, .05), (.60*k, .05)], (x, 0, 0), (s_, 0, 0), 'cloth', 32); lathe([(.60*k, -.04), (.60*k, .16), (.68*k, .20), (.76*k, .16), (.76*k, -.02), (.90*k, -.04)], (x, 0, 0), (s_, 0, 0), 'alu', 40); [bolt(pt(x+s_*.18, 30*i, .68*k), (s_, 0, 0), .016) for i in range(12)]; [box(pt(x+s_*.10, 90*i+45, .80*k), (.16, .10, .07), 'yellow', X_, out(90*i+45), .01) for i in range(4)]
def h_short(): random.seed(21); ownshell(1.09, .46, 3.04, .30, 2, 8, lambda i, j: 'mli' if i % 2 else 'cloth'); [endport(x, s_, .74) for x, s_ in ((.17, -1), (3.33, 1))]; [rail(.8, 2.7, a, 1.09, 'yellow', .07) for a in (22, 202)]; cable(.55, 2.95, 110, 1.09, 3, 'dark')
def h_long(): random.seed(22); ownshell(2.08, .86, 6.14, .58, 4, 12, lambda i, j: 'mli' if (i//3+j) % 2 else 'cloth' if (i+j) % 7 else 'alu', (0, 90, 180, 270), .55); [endport(x, s_, 1.05) for x, s_ in ((.30, -1), (6.70, 1))]; [rail(x0, x1, a, 2.08) for a in (45, 135, 225, 315) for x0, x1 in ((1.1, 2.7), (4.3, 5.9))]; [cable(.95, 6.05, a, 2.08, 3, 'dark') for a in (66, 246)]; [hoop(x, 2.08, a, a+22) for x in (1.0, 6.0) for a in (24, 204)]; [window(pt(x, a, 2.08), out(a), .17) for x, a in ((1.75, 22), (5.3, 200))]; grapple(pt(5.2, 112, 2.09), out(112), .8)
def h_node(): random.seed(23); ownshell(2.07, .86, 3.74, .58, 2, 12, lambda i, j: 'mli' if (i+j) % 3 else 'alu', (0, 90, 180, 270), .70, 2.3); [endport(x, s_, 1.05) for x, s_ in ((.30, -1), (4.30, 1))]; [rail(1.1, 3.5, a, 2.07) for a in (45, 135, 225, 315)]; [hoop(x, 2.07, a, a+20) for x in (.98, 3.62) for a in (50, 140, 230, 320)]
def h_wide(): random.seed(24); ownshell(3.17, 1.05, 6.95, .78, 5, 18, lambda i, j: 'foil' if (i//3) % 2 and j in (1, 3) and i % 3 == 1 else 'cloth' if j in (0, 2, 4) else 'mli', (0, 90, 180, 270), .60, 4.0); [endport(x, s_, 1.25) for x, s_ in ((.28, -1), (7.72, 1))]; [rail(x0, x1, a, 3.17) for a in (35, 125, 215, 305) for x0, x1 in ((1.3, 3.1), (4.9, 6.7))]; [cable(1.15, 6.85, a, 3.17, 4, 'dark') for a in (60, 150, 240, 330)]; [window(pt(5.9, a, 3.17), out(a), .24) for a in (18, 198)]; [ladder(1.3, 6.7, a, 3.17, 'yellow') for a in (75, 255)]
def h_truss(): # a square girder with its plumbing
    for k in range(4):
        (y0, z0), (y1, z1) = [(.66*a, .66*b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))][k], [(.66*a, .66*b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))][(k+1) % 4]; box((4.5, y0, z0), (8.9, .09, .09), 'alu', b=.015)
        for j in range(9):
            x = .07+j*1.1075; rod((x, y0, z0), (x, y1, z1), .032, 'alu', 8); box((x, y0, z0), (.15, .13, .13), 'steel', b=.02)
            if j < 8: rod((x, y0, z0) if (j+k) % 2 else (x, y1, z1), (x+1.1075, y1, z1) if (j+k) % 2 else (x+1.1075, y0, z0), .022, 'alu', 8)
    for i in range(6): box((1.25+1.3*i, 0, 0), (.95, .80, .80), ('mli', 'cloth', 'mli', 'foil', 'cloth', 'mli')[i], b=.05); [box((1.25+1.3*i, s_*.41, 0), (.6, .02, .5), 'alu', b=.004) for s_ in (-1, 1)]
    [pipe([(.2, y, z), (8.8, y, z)], .028, m, 8) for y, z, m in ((.52, .52, 'cloth'), (.52, .44, 'foil'), (-.52, -.52, 'cloth'), (-.44, -.52, 'copper'))]; [(box((x, 0, 0), (.08, 1.36, 1.36), 'steel', b=.01), lathe([(0, .05), (.40, .05), (.46, .0)], (x, 0, 0), (s_, 0, 0), 'alu', 28)) for x, s_ in ((.04, -1), (8.96, 1))]
for n_, h_, f_ in (('hull_short', 3.5, h_short), ('hull_long', 7, h_long), ('hull_node', 4.6, h_node), ('hull_wide', 8, h_wide), ('hull_truss', 9, h_truss)): own(n_, h_, f_)
done()
exec(KIT[KIT.index('# --- export with'):KIT.index("R = S.render; R.engine")].replace('lander-kit.json', 'outpost-kit.json'))
