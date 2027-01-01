"""Launch complex: raised pad and flame trench, launch mount, service tower, early gantry, fuel and water, lights."""
import math, random
from kit import M, model
DECK = 12.0; RED, STEEL, CONC, DARK, WHITE, YEL = 0xb4452f, 0x8d989d, 0xc9c3b4, 0x34383a, 0xe9ecec, 0xe0b437

@model
def pad_base():
    """132 x 116 m deck, 12 m up. Rocket stands at x=-28, z=0 over a trench that vents south."""
    m = M(8); X0, X1, Z0, Z1, T0, T1, TN = -66, 66, -58, 58, -40, -16, -34; S = 28; y = DECK; brick = 0x5d5148; slope = 0xaba896; grass = 0x7d8a58
    top = lambda a, b, c, d, col=CONC: m.quad((a, y, d), (b, y, d), (b, y, c), (a, y, c), 'matte', col, 7)
    top(X0, T0, Z0, Z1); top(T1, X1, Z0, Z1); top(T0, T1, Z0, TN)
    # trench: firebrick walls blackened by the fire, a curved flame bucket, water pipes along both edges
    mix = lambda a, b, k: sum(int(round((a >> q & 255)*(1-k)+(b >> q & 255)*k)) << q for q in (16, 8, 0)); rnd = random.Random(4)
    def soot(z, h): return max(0, min(1, (1.05-abs(z-10)/62)*(1-.32*h/y)+rnd.uniform(-.10, .10)))     # blackest where the jet lands
    for k in range(20):                                                     # 6 m panels, each burnt as much as it deserves
        a, b = TN+k*6, min(TN+(k+1)*6, Z1+S); lid = lambda z: y if z <= Z1 else y*(Z1+S-z)/S
        if a >= Z1+S: break
        for j in range(4):
            f, g = j/4, (j+1)/4; c = mix(brick, 0x1b1816, soot((a+b)/2, y*f)*.9)
            m.quad((T0, lid(b)*f, b), (T0, lid(a)*f, a), (T0, lid(a)*g, a), (T0, lid(b)*g, b), 'matte', c, 7); m.quad((T1, lid(a)*f, a), (T1, lid(b)*f, b), (T1, lid(b)*g, b), (T1, lid(a)*g, a), 'matte', c, 7)
        for x, q in ((T0, .12), (T1, -.12)): m.beam((x+q*.3, .3, a), (x+q*.3, lid(a)-.1, a), .22, 'matte', 0x2a2522)
    m.quad((T0, 0, TN), (T1, 0, TN), (T1, y, TN), (T0, y, TN), 'matte', mix(brick, 0x1b1816, .5), 6)
    for k in range(25): a, b = TN+k*6, TN+(k+1)*6; [m.quad((T0+6*q, .35, min(b, Z1+S+26)), (T0+6*q+6, .35, min(b, Z1+S+26)), (T0+6*q+6, .35, a), (T0+6*q, .35, a), 'matte', mix(0x6a625a, 0x1d1a18, max(0, min(1, (.95-abs(a-22)/95)+rnd.uniform(-.12, .08)))), 7) for q in range(4)] if a < Z1+S+26 else None
    for k in range(7):                                                      # the spillway beyond, stained and spreading
        a, b = Z1+S+26+k*5, Z1+S+31+k*5; [m.quad((T0-k*.9+(24+k*1.8)*q/4, .3-.035*k, b), (T0-k*.9+(24+k*1.8)*(q+1)/4, .3-.035*k, b), (T0-k*.9+(24+k*1.8)*(q+1)/4, .3-.035*k, a), (T0-k*.9+(24+k*1.8)*q/4, .3-.035*k, a), 'matte', mix(0x8f8878, 0x3a3530, max(0, .7-k*.1+rnd.uniform(-.1, .1))), 9) for q in range(4)]
    B = [(-9+29*t, .4+9.2*(1-t)**2.1) for t in [i/12 for i in range(13)]]   # flame bucket: steep under the engines, level where it lets the fire go
    for i in range(12):
        (z0, h0), (z1, h1) = B[i], B[i+1]
        for q in range(4): x0, x1 = T0+.25+q*5.875, T0+.25+(q+1)*5.875; m.quad((x0, h1, z1), (x1, h1, z1), (x1, h0, z0), (x0, h0, z0), 'matte' if (i+q) % 5 else 'steel', mix(0x5a4f47, 0x191614, max(0, min(1, .55+.4*math.exp(-((i-5)/3.2)**2)+rnd.uniform(-.14, .08)))), 9)
        if i % 3 == 0: m.beam((T0+.25, h0+.06, z0), (T1-.25, h0+.06, z0), .28, 'steel', 0x3a322d, .16)
    m.quad((T1-.25, .4, -26), (T0+.25, .4, -26), (T0+.25, 9.6, -9), (T1-.25, 9.6, -9), 'matte', 0x4d443d, 5); m.tube([(T0+.2, 9.8, -9), (T1-.2, 9.8, -9)], .42, 'steel', 0x8b8f90, 8)
    for q in range(8): m.cyl(T0+2+q*2.9, 9.7, -8.7, .16, .5, 'steel', 0x8b8f90, 6, cap=False)                              # water for the crest of the bucket
    for x, q in ((T0, 1), (T1, -1)):                                        # a water main along each edge, with a nozzle every 5 m pointing in
        m.tube([(x-q*3.1, y+.75, TN-3), (x-q*3.1, y+.75, Z1-5)], .42, 'paint', 0x3f77ad, 8)
        for k in range(12):
            z = TN+4+k*6.6
            if z < Z1-6: m.tube([(x-q*3.1, y+.9, z), (x-q*2.2, y+1.5, z), (x-q*.5, y+1.2, z)], .17, 'steel', 0x9aa3a8, 6); m.box(x-q*3.1, y, z+2, .5, .5, 1.1, 'matte', DARK, res=99)
    # earth and concrete skirts
    m.quad((X0-S, 0, Z0-S), (X0-S, 0, Z1+S), (X0, y, Z1), (X0, y, Z0), 'matte', grass, 8); m.quad((X1+S, 0, Z1+S), (X1+S, 0, Z0-S), (X1, y, Z0), (X1, y, Z1), 'matte', grass, 8)
    m.quad((X0-S, 0, Z1+S), (T0, 0, Z1+S), (T0, y, Z1), (X0, y, Z1), 'matte', slope, 8); m.quad((T1, 0, Z1+S), (X1+S, 0, Z1+S), (X1, y, Z1), (T1, y, Z1), 'matte', slope, 8); m.quad((X1+S, 0, Z0-S), (X0-S, 0, Z0-S), (X0, y, Z0), (X1, y, Z0), 'matte', slope, 8)
    # crawler ramp from the north
    rx, rw, zr = 48, 15, -122; m.quad((rx-rw, y+.02, Z0), (rx+rw, y+.02, Z0), (rx+rw, .1, zr), (rx-rw, .1, zr), 'matte', 0xb7ab91, 7)
    m.quad((rx-rw, 0, zr), (rx-rw, 0, Z0), (rx-rw, y, Z0), (rx-rw, y, Z0), 'matte', CONC, 99); m.quad((rx+rw, 0, Z0), (rx+rw, 0, zr), (rx+rw, y, Z0), (rx+rw, y, Z0), 'matte', CONC, 99)
    for q in (-1, 1): m.beam((rx+q*rw, y+.4, Z0), (rx+q*rw, .5, zr), .9, 'matte', CONC, .9)
    # deck joints, crawler lanes, hazard lines
    for i in range(1, 11): x = X0+i*12; (m.beam((x, y+.03, Z0), (x, y+.03, TN if T0 < x < T1 else Z1), .22, 'matte', 0x8b8678, .05))
    for j in range(1, 10): z = Z0+j*11.6; [m.beam((a, y+.03, z), (b, y+.03, z), .22, 'matte', 0x8b8678, .05) for a, b in (((X0, X1),) if z < TN else ((X0, T0), (T1, X1)))]
    for q in (-7, 7): m.quad((rx+q-3.5, y+.05, -8), (rx+q+3.5, y+.05, -8), (rx+q+3.5, y+.05, Z0), (rx+q-3.5, y+.05, Z0), 'matte', 0xa99d84, 12)
    for x in (T0-1.2, T1+1.2):
        for k in range(23): z = TN+k*4; m.quad((x-.6, y+.06, z+2.4), (x+.6, y+.06, z+2.4), (x+.6, y+.06, z), (x-.6, y+.06, z), 'matte', YEL if k % 2 else 0x26292a, 99)
    m.rail([(T0-2.4, y, Z1), (X0, y, Z1), (X0, y, Z0), (rx-rw, y, Z0)], step=4); m.rail([(rx+rw, y, Z0), (X1, y, Z0), (X1, y, Z1), (T1+2.4, y, Z1)], step=4)
    m.text('OV', (20, y+.05, 36), (1, 0, 0), 20, 'matte', 0xe4e1d6, .06, (0, 0, -1))
    # equipment on the deck
    for x, z in ((-56, -46), (-56, 46), (58, 12)): m.box(x, y, z, 9, 4, 7, 'paint', WHITE, res=4); m.box(x, y+4, z, 9.6, .4, 7.6, 'matte', 0x6d7476, res=99); m.box(x+2, y, z+3.55, 2, 2.6, .1, 'matte', DARK, res=99); m.plant(x-1, y+4.4, z, 4, 3, 1.4)
    for a in (45, 135, 225, 315):                                           # rainbirds: four great nozzles that drown the deck at ignition
        c, n = math.cos(math.radians(a)), math.sin(math.radians(a)); px, pz = -28+c*21, n*21; m.cyl(px, y, pz, 1.0, .5, 'matte', CONC, 10); m.cyl(px, y+.5, pz, .5, 3.1, 'paint', 0x3f77ad, 10); m.tube([(px, y+3.5, pz), (px-c*.7, y+4.3, pz-n*.7), (px-c*2.3, y+4.5, pz-n*2.3)], .5, 'paint', 0x3f77ad, 8); m.cyl(px-c*2.3, y+4.05, pz-n*2.3, .8, .25, 'steel', 0x9aa3a8, 10)
    for z in (-20, 20, 34): m.cyl(-46, y, z, .5, 1.6, 'paint', 0xc23a2b, 8); m.sphere(-46, y+1.7, z, .55, 'paint', 0xc23a2b, 8, 5)
    for k in range(4): z = -30+k*4.4; m.cyl(56, y+.2, z, 1.5, 7, 'paint', WHITE, 12, cap=False); m.sphere(56, y+7.2, z, 1.5, 'paint', WHITE, 12, 4, .6, 0, 90)
    m.tube([(56, y+1, -34), (56, y+1, -12)], .3, 'steel', STEEL); [m.tube([(-116, 7.9, q), (-82, 7.9, q), (-67, y+.8, q), (-44, y+.8, q)], .35, 'paint', c, 8) for q, c in ((-1.8, 0x3f77ad), (-.6, WHITE), (.6, WHITE), (1.8, WHITE))]; [m.beam((x, 0, q*2.5), (x, 7.6, q*2.5), .5, 'steel', STEEL) for x in (-106, -95, -84) for q in (-1, 1)]; [m.beam((x, 7.3, -3), (x, 7.3, 3), .5, 'steel', STEEL) for x in (-106, -95, -84)]
    for x in range(-64, -44, 5): m.box(x, y, 0, .5, .5, 5, 'steel', DARK, res=99)
    m.stair((X0-S+1, .4, 24), (X0, y, 24), 2.4)
    return m

@model
def mount():
    """Launch table for a 12 m opening; the game scales it across to suit the vehicle. Origin at deck level."""
    m = M(3); g = 0x747d80
    for a in range(16):
        t0, t1 = a/16*6.28319, (a+1)/16*6.28319; c0, s0, c1, s1 = math.cos(t0), math.sin(t0), math.cos(t1), math.sin(t1); r, R = 6, 9.6
        P = lambda c, s, q, y: (c*q, y, s*q)
        m.quad(P(c1, s1, r, 3.2), P(c0, s0, r, 3.2), P(c0, s0, R, 3.2), P(c1, s1, R, 3.2), 'steel', g); m.quad(P(c0, s0, R, 3.2), P(c0, s0, R, 1.8), P(c1, s1, R, 1.8), P(c1, s1, R, 3.2), 'steel', g)
        m.quad(P(c0, s0, r, 1.8), P(c0, s0, r, 3.2), P(c1, s1, r, 3.2), P(c1, s1, r, 1.8), 'steel', 0x5a5048)
        if a % 2 == 0: m.beam(P(c0, s0, 9.7, 2.5), P(c0, s0, 9.7, 3.4), .5, 'paint', YEL)
    for k in range(4):
        a = k*math.pi/2+math.pi/4; c, s = math.cos(a), math.sin(a); m.box(c*11.5, 0, s*11.5, 3, 2.6, 3, 'matte', CONC, -a); m.beam((c*11.5, 2.2, s*11.5), (c*8.5, 2.4, s*8.5), 1.5, 'steel', g); m.beam((c*7.6, 3.2, s*7.6), (c*6.3, 5.2, s*6.3), .9, 'paint', RED); m.box(c*7.8, 3.2, s*7.8, 1.6, 1.4, 1.6, 'paint', YEL, -a)
    for q in (-1, 1): m.beam((q*13, .9, -9), (q*13, .9, 9), .9, 'steel', g); m.tube([(q*13, 1.4, 8), (q*10, 1.6, 6), (q*8.6, 2.2, 3)], .28, 'paint', WHITE)
    m.tube([(math.cos(t/20*6.28319)*10.4, 1.1, math.sin(t/20*6.28319)*10.4) for t in range(21)], .32, 'paint', 0x3f77ad)
    return m

@model
def tower_section():
    """One 12 m level of the fixed service structure, 14 m square. West (-x) faces the rocket."""
    m = M(6); a, H = 7, 12
    for x in (-a, a):
        for z in (-a, a): m.beam((x, 0, z), (x, H, z), 1.0, 'paint', RED)
    for y in (0, 6):
        for q in (-a, a): m.beam((-a, y, q), (a, y, q), .7, 'paint', RED, .8); m.beam((q, y, -a), (q, y, a), .7, 'paint', RED, .8)
        m.box(0, y+.3, 0, 13.4, .22, 13.4, 'steel', 0x767f82, bottom=True, res=4.6); m.rail([(-a, y+.5, -a), (-a, y+.5, a), (a, y+.5, a), (a, y+.5, -a), (-a, y+.5, -a)], 1.15, step=3.5)
        m.box(-5.6, y+3.6, 4.5, 1.0, .25, .5, 'lamp', 0xfff1d0, res=99); m.box(5.2, y+3.6, -5.4, .5, .25, 1.0, 'lamp', 0xfff1d0, res=99)
    for z in (-a, a): m.beam((-a, .4, z), (a, 6, z), .5, 'paint', RED); m.beam((a, 6, z), (-a, H, z), .5, 'paint', RED)
    m.beam((a, .4, -a), (a, 6, a), .5, 'paint', RED); m.beam((a, 6, a), (a, H, -a), .5, 'paint', RED)
    m.box(2.6, 0, -2.4, 4.4, H, 5.2, 'paint', 0xb9bfbf, res=4); m.box(.36, .5, -2.4, .1, 2.6, 2.2, 'matte', DARK, res=99); m.box(.36, 6.5, -2.4, .1, 2.6, 2.2, 'matte', DARK, res=99)
    m.stair((-3.5, .5, 4.6), (4.5, 6.4, 4.6), 1.6); m.stair((4.5, 6.5, 6.0), (-3.5, 12.3, 6.0), 1.6)
    for k, (r, c) in enumerate(((.42, WHITE), (.3, 0x3f77ad), (.42, WHITE), (.24, STEEL), (.24, STEEL))): m.tube([(-7.8, 0, -5.4+k*1.1), (-7.8, H, -5.4+k*1.1)], r, 'paint', c, 8)
    for y in (3, 9): m.beam((-7.5, y, -6), (-7.5, y, -.4), .3, 'steel', STEEL)
    return m

@model
def tower_top():
    """Machinery room, hammerhead crane reaching over the rocket, lightning mast."""
    m = M(6); a = 7; m.box(0, .3, 0, 15, .3, 15, 'steel', 0x767f82, bottom=True, res=5); m.rail([(-7.3, .6, -7.3), (-7.3, .6, 7.3), (7.3, .6, 7.3), (7.3, .6, -7.3), (-7.3, .6, -7.3)], 1.2)
    m.box(2.5, .6, -2.5, 7, 5, 7, 'paint', 0xb9bfbf, res=3); m.box(2.5, 5.6, -2.5, 7.6, .4, 7.6, 'matte', 0x596063, res=99); m.plant(2.5, 6, -4, 4, 3, 1.6)
    m.lattice(0, 3.4, .6, 9, 2.2, 1.8, 3, .35, 'paint', RED); y = 9.4; m.cyl(0, 9, 3.4, 2.4, 1, 'steel', STEEL, 12)
    for q in (-1.2, 1.2): m.beam((-25, y+1, 3.4+q), (12, y+1, 3.4+q), .4, 'paint', YEL)
    m.beam((-24, y+3.4, 3.4), (10, y+3.4, 3.4), .4, 'paint', YEL)
    for k in range(9):
        x = -25+k*4.1
        for q in (-1.2, 1.2): m.beam((x, y+1, 3.4+q), (x+2, y+3.4, 3.4), .2, 'paint', YEL); m.beam((x+2, y+3.4, 3.4), (x+4.1, y+1, 3.4+q), .2, 'paint', YEL)
    m.box(10, y+.4, 3.4, 4, 2.6, 3.4, 'matte', 0x596063); m.beam((-20, y+1, 3.4), (-20, y-5, 3.4), .1, 'steel', DARK); m.box(-20, y-6.2, 3.4, 1, 1.2, 1, 'paint', YEL)
    m.cyl(4.5, 6, -4.5, .55, 20, 'paint', WHITE, 10, .3); m.cyl(4.5, 26, -4.5, .12, 6, 'steel', STEEL, 6)
    for x, z in ((-7, -7), (7, 7)): m.sphere(x, 2.4, z, .5, 'beacon', 0xff3b28, 8, 6)
    m.sphere(4.5, 26.4, -4.5, .55, 'beacon', 0xff3b28, 8, 6); return m

@model
def arm():
    """Service arm: tower at x=0, vehicle at x=-14. The game stretches and swings it."""
    m = M(4); L, w = 14, 1.6
    for y in (0, 3):
        for z in (-w, w): m.beam((0, y, z), (-L, y, z), .3, 'paint', RED)
    for k in range(5):
        x = -k*2.8
        for z in (-w, w): m.beam((x, 0, z), (x-2.8, 3, z), .18, 'paint', RED); m.beam((x, 0, z), (x, 3, z), .2, 'paint', RED)
        m.beam((x, 3, -w), (x-2.8, 3, w), .15, 'paint', RED)
    m.box(-L/2, .1, 0, L, .15, 2.8, 'steel', 0x767f82, bottom=True, res=4); m.box(-L+.6, -.4, 0, 1.8, 3.8, 4, 'paint', WHITE, bottom=True, res=2)
    for q in (-.9, 0, .9): m.tube([(0, -.4, q), (-L*.55, -1, q), (-L+1.4, -.3, q)], .22, 'paint', WHITE if q else 0x3f77ad, 6)
    m.box(-L-.4, .6, 0, .5, 1.8, 2, 'steel', DARK, bottom=True); return m

@model
def gantry():
    """Early rocket gantry on rails, 44 m. Derrick east of the rocket, folding work decks reaching west."""
    m = M(6); H = 44
    m.lattice(0, 0, 3, H, 9.2, 5.0, 8, .62, 'paint', RED, brace=.3)
    for x in (-6.5, 6.5):
        for z in (-6.5, 6.5): m.box(x, 1.2, z, 3, 2, 2, 'matte', DARK, bottom=True); m.box(x, .3, z, 3.4, 1, .7, 'steel', STEEL, res=99)
        m.beam((x, 2.8, -7), (x, 2.8, 7), .9, 'paint', RED)
    for z in (-6.5, 6.5): m.beam((-6.5, 2.8, z), (6.5, 2.8, z), .9, 'paint', RED); m.beam((-20, .12, z), (34, .12, z), .35, 'steel', 0x6b5f55, .3); [m.box(-19+k*2.2, 0, z, .5, .1, 2.4, 'matte', 0x5b4d3e, res=99) for k in range(25)]
    for i, y in enumerate((9, 18, 27, 36)):
        f = (y-3)/(H-3); a = (9.2+(5-9.2)*f)/math.sqrt(2); m.box(0, y, 0, a*2, .2, a*2, 'steel', 0x767f82, bottom=True, res=5); m.rail([(-a, y+.2, a), (a, y+.2, a), (a, y+.2, -a), (-a, y+.2, -a)], 1.1)
        if i < 3:
            for q in (-1, 1): m.box(-a-4.2, y, q*3.6, 8.4, .2, 3.4, 'steel', 0x767f82, bottom=True, res=4); m.beam((-a, y-3.4, q*4), (-a-7.6, y, q*4), .22, 'paint', RED); m.rail([(-a, y+.2, q*5.3), (-a-8.4, y+.2, q*5.3), (-a-8.4, y+.2, q*2.2)], 1.1)
        m.box(-a+.5, y-1, a-.5, .9, .3, .5, 'lamp', 0xfff1d0, res=99); m.box(a-.5, y-1, -a+.5, .9, .3, .5, 'lamp', 0xfff1d0, res=99)
        if i < 3: m.stair((-a*.6, y+.2, a*.55), (a*.45, y+9, a*.4), 1.2)
    m.stair((-4, .2, 4.4), (4, 9, 4), 1.2)
    m.box(0, H, 0, 8, .4, 8, 'steel', 0x767f82, bottom=True); m.box(1.5, H+.4, 0, 4.5, 3.4, 4.5, 'paint', 0xb9bfbf); m.box(1.5, H+3.8, 0, 5, .3, 5, 'matte', 0x596063)
    for z in (-1, 1): m.beam((5, H+4.6, z), (-14, H+4.6, z), .5, 'paint', YEL)
    for x in (5, -4): m.beam((x, H+.4, -1), (x, H+4.6, -1), .4, 'paint', RED); m.beam((x, H+.4, 1), (x, H+4.6, 1), .4, 'paint', RED)
    m.box(-12, H+3.4, 0, 1.6, 1, 2.4, 'matte', DARK, bottom=True); m.beam((-12, H+3.4, 0), (-12, H-1, 0), .1, 'steel', DARK); m.sphere(1.5, H+4.8, 0, .5, 'beacon', 0xff3b28, 8, 6)
    m.cyl(3, H+4, 1.4, .12, 7, 'steel', STEEL, 6); return m

@model
def lox_sphere():
    """9 m radius cryogenic sphere with legs, spiral stair, relief stack and a valve skid."""
    m = M(4); R, C = 9, 15; m.lathe(0, 0, [(13, 0), (13, .5), (0, .5)], 28, 'matte', CONC, smooth=False); m.sphere(0, C, 0, R, 'paint', 0xf0f2f1, 36, 18)
    for k in range(10): a = k/10*6.28319; c, s = math.cos(a), math.sin(a); m.cyl(c*R*.86, .5, s*R*.86, .5, C-1.5, 'paint', 0xdfe3e3, 8, cap=False); b = (k+1)/10*6.28319; m.beam((c*R*.86, 2, s*R*.86), (math.cos(b)*R*.86, 9, math.sin(b)*R*.86), .18, 'steel', STEEL); m.beam((c*R*.86, 9, s*R*.86), (math.cos(b)*R*.86, 2, math.sin(b)*R*.86), .18, 'steel', STEEL)
    P = []
    for i in range(25): f = i/24; a = 1+f*4.6; y = 1+f*(C+R-1); q = max(-1, min(1, (y-C)/R)); r = max(1.6, (R if y < C else R*math.sqrt(1-q*q))+.9); P.append((math.cos(a)*r, y, math.sin(a)*r))
    for a, b in zip(P, P[1:]): m.beam(a, b, 1.0, 'steel', STEEL, .12); m.beam((a[0]*1.05, a[1]+1.1, a[2]*1.05), (b[0]*1.05, b[1]+1.1, b[2]*1.05), .1, 'paint', YEL); m.beam((a[0]*1.05, a[1], a[2]*1.05), (a[0]*1.05, a[1]+1.1, a[2]*1.05), .08, 'paint', YEL)
    m.cyl(0, C+R-.1, 0, 1.8, .4, 'steel', STEEL, 14); m.cyl(.6, C+R, 0, .25, 3.4, 'steel', STEEL, 8); m.tube([(0, C-R, 0), (0, 2, 0), (11, 2, 0), (15, 1.2, 0)], .5, 'paint', WHITE, 8); m.box(12, .5, 3, 4, 2.2, 3, 'paint', 0xb9bfbf); m.box(12, .5, -3.4, 3, 1.4, 2, 'paint', 0x3f77ad)
    m.lathe(0, 0, [(R+.05, C-.35), (R+.05, C+.35)], 36, 'paint', 0x2f69a3); return m

@model
def water_tower():
    """Deluge water tower, 62 m."""
    m = M(6); H = 50
    for k in range(6): a = k/6*6.28319; b = (k+1)/6*6.28319; [m.beam((math.cos(a)*r0, y0, math.sin(a)*r0), (math.cos(a)*r1, y1, math.sin(a)*r1), .8, 'paint', WHITE) for r0, y0, r1, y1 in ((11, 0, 7.5, H),)]; [(m.beam((math.cos(a)*(11-3.5*f/H), f, math.sin(a)*(11-3.5*f/H)), (math.cos(b)*(11-3.5*f/H), f, math.sin(b)*(11-3.5*f/H)), .3, 'paint', WHITE), m.beam((math.cos(a)*(11-3.5*(f-12)/H), f-12, math.sin(a)*(11-3.5*(f-12)/H)), (math.cos(b)*(11-3.5*f/H), f, math.sin(b)*(11-3.5*f/H)), .16, 'steel', STEEL)) for f in (12, 24, 36, 48)]
    m.cyl(0, 0, 0, 1.6, H, 'paint', WHITE, 14); m.lathe(0, 0, [(1.6, H-3), (7, H), (9.5, H+3), (9.8, H+6), (9.5, H+9), (6, H+12), (0, H+13)], 30, 'paint', WHITE); m.lathe(0, 0, [(9.85, H+5), (9.85, H+7)], 30, 'paint', 0x2f69a3)
    m.lathe(0, 0, [(9.4, H+2.7), (11.2, H+2.7)], 24, 'steel', STEEL); m.rail([(math.cos(t/14*6.28319)*11, H+2.8, math.sin(t/14*6.28319)*11) for t in range(15)], 1.1, step=5); m.tube([(0, 1.5, 0), (-13, 1.5, 0), (-19, 2, 0), (-44, 13.2, 0), (-60, 13.2, 0)], .9, 'paint', WHITE, 10)
    m.sphere(0, H+13.6, 0, .5, 'beacon', 0xff3b28, 8, 6); return m

@model
def lightning_mast():
    """100 m lattice mast with an insulated rod; the game scales the height."""
    m = M(9); m.box(0, 0, 0, 7, 1, 7, 'matte', CONC); m.lattice(0, 0, 1, 82, 3.4, 1.0, 14, .42, 'paint', STEEL, 3, .2); m.cyl(0, 82, 0, .8, 12, 'paint', WHITE, 10, .5); m.cyl(0, 94, 0, .14, 6, 'steel', STEEL, 6); m.sphere(1.2, 82, 0, .6, 'beacon', 0xff3b28, 8, 6); m.sphere(1.9, 42, 0, .5, 'beacon', 0xff3b28, 8, 6); return m

@model
def flood_mast():
    """26 m floodlight mast. Lamps face -x."""
    m = M(9); m.box(0, 0, 0, 3, .8, 3, 'matte', CONC); m.lattice(0, 0, .8, 24, 1.3, .8, 6, .22, 'paint', STEEL, 4, .12); m.box(0, 24, 0, 2.6, .2, 8, 'steel', STEEL, bottom=True); m.rail([(1.2, 24.2, -4), (1.2, 24.2, 4)], 1.0)
    for r in range(2):
        for k in range(5): z = -3.4+k*1.7; y = 25+r*1.8; m.box(-.6, y-.7, z, .9, 1.4, 1.4, 'matte', DARK, bottom=True, res=99); m.quad((-1.12, y-.6, z-.6), (-1.12, y-.6, z+.6), (-1.12, y+.6, z+.6), (-1.12, y+.6, z-.6), 'lamp', 0xfff6e0)
    return m

@model
def blockhouse():
    """Domed concrete blockhouse from the first years of the Cape."""
    m = M(5); m.lathe(0, 0, [(13, 0), (13, 2.2), (11.5, 4.6), (8, 7), (4, 8.3), (0, 8.8)], 28, 'matte', 0xb8b2a2); m.lathe(0, 0, [(13.4, 0), (13.4, 1)], 28, 'matte', 0x9b9585); m.box(13, 0, 0, 7, 3.6, 5, 'matte', 0xb8b2a2); m.box(16.55, 0, 0, .1, 2.6, 2.4, 'matte', DARK, res=99)
    for z in (-3, 0, 3): m.cyl(1, 7.6, z, .3, 2.6, 'steel', STEEL, 8); m.box(1.2, 10, z, .9, .7, .7, 'steel', DARK, bottom=True)
    m.plant(-4, 7.2, 0, 4, 3, 1.6); m.cyl(-6, 5, 5, .12, 12, 'steel', STEEL, 6); return m

@model
def crawler():
    """Crawler-transporter, 40 x 34 m, four double-tracked trucks."""
    m = M(5); g = 0xc9ccc6
    m.box(0, 5.2, 0, 34, 3.4, 27, 'paint', g, bottom=True, res=6); m.box(0, 8.6, 0, 37, .3, 30, 'paint', 0xb4b6ae, bottom=True, res=6); m.rail([(-18.4, 8.9, -15), (18.4, 8.9, -15), (18.4, 8.9, 15), (-18.4, 8.9, 15), (-18.4, 8.9, -15)], 1.2, step=4)
    for x in (-13.5, 13.5):
        for z in (-12, 12):
            m.cyl(x, 3.6, z, 1.9, 2.2, 'steel', STEEL, 14); m.cyl(x, 8.9, z, 1.6, 1.4, 'steel', DARK, 12); m.box(x, 1.4, z, 11, 2.4, 2.2, 'paint', g, bottom=True)
            for q in (-2.4, 2.4):
                V = []; prof = [(-5.6, .1), (5.6, .1), (6.8, 1.4), (6.2, 3), (4.6, 3.5), (-4.6, 3.5), (-6.2, 3), (-6.8, 1.4)]; n = len(prof); V = [(x+a, b, z+q-1.1) for a, b in prof]+[(x+a, b, z+q+1.1) for a, b in prof]
                m.add(V, [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], 'steel', 0x474b4b); [m.box(x-5.2+k*1.3, 3.5, z+q, .5, .18, 2.3, 'steel', 0x303434, res=99) for k in range(9)]
    for x in (-14.5, 14.5): m.box(x, 5.6, 14.8*(1 if x > 0 else -1), 4, 3, 2.6, 'paint', WHITE, bottom=True); m.box(x, 7.1, (14.8*(1 if x > 0 else -1))+(1.35 if x > 0 else -1.35), 3.4, 1, .1, 'glass', 0x5f7f95, res=99)
    for z in (-8, 8): m.box(0, 5.8, z*1.72, 12, 1.8, .4, 'steel', 0x50575a, res=99); m.cyl(-6, 8.9, z, .5, 2.4, 'steel', DARK, 8); m.cyl(6, 8.9, z, .5, 2.4, 'steel', DARK, 8)
    return m
