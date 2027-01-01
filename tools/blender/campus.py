"""Campus buildings. Each stands on its site-plan footprint with its front toward +z; the game turns it to face the avenue."""
import math
from kit import M, model
WHITE, WARM, CONC, GREY, DARK, STEEL, BLUE, ROOF, RED, YEL = 0xe6e8e5, 0xd8d0bf, 0xbdb7a8, 0x9da6a8, 0x34383a, 0x8d989d, 0x2a5f97, 0x767c7b, 0xb4452f, 0xe0b437
X, NX, Z, NZ = (0, 0, -1), (0, 0, 1), (1, 0, 0), (-1, 0, 0)   # face directions: seen from +x, -x, +z, -z

def parapet(m, x, y, z, w, d, col=WHITE, h=1.3, t=.7):
    for q in (-1, 1): m.box(x, y, z+q*(d/2-t/2), w, h, t, 'matte', col); m.box(x+q*(w/2-t/2), y, z, t, h, d-2*t, 'matte', col)
def block(m, x, z, w, h, d, col=WHITE, y=0, roof=ROOF): m.box(x, y, z, w, h, d, 'matte', col, top=roof); parapet(m, x, y+h, z, w, d, col)
def door(m, x, z, w=5, h=5, col=GREY, face=1): m.box(x, 0, z, w, h, .3, 'steel', col, res=99); [m.beam((x-w/2, h*k/5, z+face*.2), (x+w/2, h*k/5, z+face*.2), .12, 'steel', DARK) for k in range(1, 5)]
def entrance(m, x, z, w=26):
    m.ribbon((x-w/2, 0, z+6), Z, w, 6.5, 8, .8); m.box(x, 0, z+3, w, 6.5, 6, 'matte', WHITE, top=ROOF); m.box(x, 6.9, z+7, w+8, .9, 15, 'paint', WHITE, bottom=True)
    for q in (-1, 1): m.cyl(x+q*(w/2+2), 0, z+13, .4, 6.9, 'paint', WHITE, 10, cap=False)
    for k in range(4): m.box(x, 0, z+15+k*.7, w+10, .8-.2*k, .7, 'matte', CONC, res=99)
def stack(m, x, y, z, h, r=1): m.cyl(x, y, z, r, h, 'steel', STEEL, 12, cap=False); m.cyl(x, y+h-.6, z, r*1.12, .6, 'steel', DARK, 12)
def roofkit(m, x, y, z, w, d, n):
    for i in range(n): m.plant(x+(m.rnd.random()-.5)*w*.75, y, z+(m.rnd.random()-.5)*d*.7, 7+m.rnd.random()*4, 5, 2.8, 0 if m.rnd.random() < .6 else math.pi/2)
    for i in range(3): a = (m.rnd.random()-.5)*d*.6; m.tube([(x-w*.38, y+.8, z+a), (x+w*.3, y+.8, z+a)], .35, 'steel', STEEL, 6)

@model
def vab():
    """Vehicle assembly building, 228 x 180 m, 143 m tall; crawler doors face east."""
    m = M(14); W, D, H = 206, 160, 136; hx, hz = W/2, D/2
    m.box(0, 0, 0, W, H, D, 'matte', WHITE, top=ROOF); m.box(0, H, 0, W*.5, 7, D*.86, 'matte', 0xd2d5d3, top=ROOF); parapet(m, 0, H, 0, W, D, WHITE, 2.2, 1)
    # vertical cladding ribs and darker bay panels
    for q in (-1, 1):
        for i in range(27):
            x = -hx+i*W/26
            m.beam((x, 0, q*(hz+.4)), (x, H, q*(hz+.4)), 1.0, 'paint', 0xf0f1ee)
        for i in range(21): z = -hz+i*D/20; m.beam((q*(hx+.4), 0, z), (q*(hx+.4), H, z), 1.0, 'paint', 0xf0f1ee)
    for y in (34, 68, 102): [m.box(0, y, q*(hz+.5), W+1, 1.2, .8, 'matte', GREY) for q in (-1, 1)]; [m.box(q*(hx+.5), y, 0, .8, 1.2, D+1, 'matte', GREY) for q in (-1, 1)]
    # east high-bay doors: stacked leaves in a deep frame, one open
    for k, z in enumerate((-42, 42)):
        m.box(hx+1.2, 0, z, 3.2, 118, 42, 'matte', 0x8c979c); leaves = 11
        for j in range(leaves):
            y = j*10.6; c = 0x5d6a72 if j % 2 else 0x66747c
            if k == 0 and j < 6: continue
            m.quad((hx+3, y, z+18), (hx+3, y, z-18), (hx+3, y+10.3, z-18), (hx+3, y+10.3, z+18), 'steel', c, 12)
        if k == 0: m.quad((hx+2.95, 0, z+18), (hx+2.95, 0, z-18), (hx+2.95, 63, z-18), (hx+2.95, 63, z+18), 'matte', 0x15191c, 99); [m.quad((hx+3, 8+j*14, z-14+i*9), (hx+3, 8+j*14, z-16+i*9), (hx+3, 8.8+j*14, z-16+i*9), (hx+3, 8.8+j*14, z-14+i*9), 'lamp', 0xfff1d0, 99) for j in range(4) for i in range(4)]
        for q in (-19.6, 19.6): m.box(hx+3, 0, z+q, 3, 119, 2.4, 'paint', YEL if q > 0 else 0xf0f1ee)
    # front: tall glazed slots, mural and lettering
    for x in (-34, -11, 12):
        m.box(x, 0, hz+.8, 15, 112, 2, 'matte', 0x7d898f); [m.quad((x-6, 3+j*9, hz+1.9), (x+6, 3+j*9, hz+1.9), (x+6, 10.6+j*9, hz+1.9), (x-6, 10.6+j*9, hz+1.9), 'lit' if m.rnd.random() < .35 else 'glass', 0x5f7f95, 99) for j in range(12)]
    m.quad((38, 62, hz+1.3), (90, 62, hz+1.3), (90, 114, hz+1.3), (38, 114, hz+1.3), 'paint', BLUE, 13)
    for r0, r1, c in ((17, 19, 0xffffff),):
        for k in range(48): a, b = k/48*6.28319, (k+1)/48*6.28319; P = lambda t, r: (64+math.cos(t)*r, 88+math.sin(t)*r, hz+1.5); m.quad(P(a, r0), P(a, r1), P(b, r1), P(b, r0), 'paint', c, 99)
    m.text('OV', (64, 88, hz+1.7), Z, 21, 'paint', 0xffffff, .5)
    P = [(47+t*36, 78+22*t*t, hz+1.6) for t in [i/12 for i in range(13)]]; [m.beam(a, b, 1.1, 'paint', RED, .3) for a, b in zip(P, P[1:])]
    m.text('ORBITAL VENTURES', (-28, 124, hz+1.2), Z, 13, 'paint', BLUE, .8); m.text('ORBITAL VENTURES', (-hx-1.2, 118, 0), NX, 13, 'paint', BLUE, .8)
    # low bay wrapping the west and north, with docks
    block(m, -hx-9, -10, 20, 34, 120, WHITE); m.ribbon((-hx-19, 20, -68), NX, 116, 6, 26, .3)
    block(m, 0, -hz-8, 150, 30, 18, WHITE); m.windows((72, 14, -hz-17), NZ, 144, 12, 24, 2, .3)
    for k in range(6): x = -60+k*24; m.box(x, 0, -hz-17.2, 8, 7, .5, 'steel', GREY, res=99); m.box(x, 7.4, -hz-18.4, 9.6, .4, 3, 'paint', BLUE, bottom=True, res=99)
    entrance(m, -72, hz, 30)
    for q in (-1, 1): m.box(q*(hx-3.5), 0, hz+2.2, 7, H*.98, 3, 'paint', 0xf0f1ee)
    roofkit(m, 0, H+7, 0, W*.42, D*.7, 9); roofkit(m, -hx*.72, H, 0, 40, D*.8, 4); roofkit(m, hx*.74, H, 0, 36, D*.8, 4)
    for x in (-30, 30): m.lattice(x, 0, H+7, H+33, 2, .8, 6, .3, 'paint', RED if x < 0 else WHITE); m.sphere(x, H+33.6, 0, .9, 'beacon', 0xff3b28, 8, 6)
    for x in (-hx+2, hx-2):
        for z in (-hz+2, hz-2): m.sphere(x, H+3.4, z, .9, 'beacon', 0xff3b28, 8, 6)
    return m

@model
def lab():
    """Research: two laboratory wings, a vacuum-chamber hall with a sphere, exhaust stacks."""
    m = M(8); block(m, -28, 12, 76, 38, 62, WHITE); block(m, 34, -16, 52, 30, 58, 0xc9cfcd); block(m, -34, -36, 60, 18, 26, WARM)
    for j in range(4): m.ribbon((-66, 5+j*8.6, 43), Z, 76, 4.6, 19, .45); m.ribbon((-66, 5+j*8.6, -19), NX, 62, 4.6, 15, .35)
    for j in range(3): m.windows((60, 5+j*8, 13), X, 58, 7, 12, 1, .4)
    m.windows((8, 4, 13), Z, 52, 24, 9, 3, .4); m.windows((60, 4, -45), NZ, 50, 24, 9, 3, .3)
    m.box(-28, 38, 12, 40, 8, 30, 'matte', GREY, top=ROOF); [stack(m, -44+k*6.4, 46, 12, 12, 1.1) for k in range(6)]; m.box(-28, 47.5, 12, 38, .4, 2.6, 'steel', STEEL)
    # vacuum sphere
    m.sphere(38, 17, 34, 13, 'paint', 0xeef0ee, 32, 16); [m.cyl(38+math.cos(k*.785)*11, 0, 34+math.sin(k*.785)*11, .7, 15, 'paint', 0xdfe3e3, 8, cap=False) for k in range(8)]; m.lathe(38, 34, [(13.1, 16.4), (13.1, 17.6)], 32, 'paint', BLUE); m.tube([(38, 17, 21), (38, 17, 12)], 2.6, 'steel', STEEL, 14); m.rail([(38+math.cos(t/12*6.283)*6, 28.7, 34+math.sin(t/12*6.283)*6) for t in range(13)], 1.1)
    for k in range(3): m.cyl(66, 0, -36+k*9, 2.8, 15, 'paint', WHITE, 14, cap=False); m.sphere(66, 15, -36+k*9, 2.8, 'paint', WHITE, 14, 4, .6, 0, 90)
    m.tube([(66, 2, -40), (66, 2, -14)], .5, 'steel', STEEL); entrance(m, -28, 43, 24); m.text('RESEARCH', (-28, 42.4, 27.2), Z, 5.6, 'paint', BLUE, .5)
    roofkit(m, 34, 30, -16, 46, 50, 5); roofkit(m, -34, 18, -36, 50, 18, 3); m.cyl(20, 30, -36, .2, 16, 'steel', STEEL, 6); return m

@model
def admin():
    """Headquarters: slab tower on a podium, plaza with flags."""
    m = M(9); block(m, 0, -6, 104, 12, 118, WARM); block(m, 0, -22, 84, 40, 38, WHITE, 12)
    for j in range(8):
        if j < 7: m.ribbon((-42, 14.4+j*4.7, -3), Z, 84, 2.9, 28, .45, find=.9)
        m.ribbon((42, 14.4+j*4.7, -41), NZ, 84, 2.9, 28, .4, find=.9)
    for q in (-1, 1): m.box(q*43.6, 0, -22, 4, 56, 40, 'matte', 0xcfc6b2, top=ROOF)
    m.ribbon((-52, 2.5, 53), Z, 104, 6.5, 26, .5); m.ribbon((52, 2.5, 53), X, 118, 6.5, 30, .4); m.ribbon((-52, 2.5, -65), NX, 118, 6.5, 30, .4)
    entrance(m, 0, 53, 28); m.text('ORBITAL VENTURES', (0, 48.8, -2.7), Z, 5.6, 'paint', BLUE, .7); m.box(0, 52, -22, 40, 5, 20, 'matte', GREY, top=ROOF)
    for k in range(5): x = -16+k*8; m.cyl(x, 0, 77, .2, 17, 'paint', WHITE, 6); m.quad((x+.2, 13.4, 77), (x+5.4, 13.0, 77.4), (x+5.4, 16.2, 77.4), (x+.2, 16.6, 77), 'paint', (0x2a5f97, 0xf2f2ee, 0xb4352b, 0xf2f2ee, 0x2a5f97)[k], 99); m.quad((x+5.4, 13.0, 77.4), (x+.2, 13.4, 77), (x+.2, 16.6, 77), (x+5.4, 16.2, 77.4), 'paint', (0x2a5f97, 0xf2f2ee, 0xb4352b, 0xf2f2ee, 0x2a5f97)[k], 99)
    for q in (-1, 1):
        for i in range(3): m.box(q*(24+i*9), 0, 60, 6, .9, 5, 'matte', CONC, top=0x5d7a3d); m.sphere(q*(24+i*9), 1.4, 60, 1.7, 'matte', 0x4f7236, 8, 5, .7)
    roofkit(m, 0, 57, -22, 32, 14, 2); roofkit(m, 0, 12, 30, 90, 30, 5); roofkit(m, 0, 12, -54, 90, 14, 3); m.cyl(14, 57, -22, .25, 15, 'steel', STEEL, 6); return m

@model
def control():
    """Mission control: a firing-room gallery with tilted sunshades, looking east to the pads."""
    m = M(9); block(m, -10, 0, 98, 22, 100, WHITE); block(m, -4, 0, 84, 26, 84, 0xd6dad7, 22); block(m, -20, 0, 46, 14, 56, WHITE, 48)
    for j in range(2): m.ribbon((-59, 4+j*9, 50), Z, 98, 5, 24, .55); m.ribbon((39, 4+j*9, -50), NZ, 98, 5, 24, .5); m.ribbon((-59, 4+j*9, -50), NX, 100, 5, 24, .5)
    # the great east window wall and its louvres
    m.box(42, 26, 0, 10, 20, 80, 'matte', WHITE, bottom=True, top=ROOF); [m.quad((47.1, 29, 38-i*7.6), (47.1, 29, 38-(i+1)*7.6), (47.1, 43, 38-(i+1)*7.6), (47.1, 43, 38-i*7.6), 'lit', 0x5f7f95, 99) for i in range(10)]
    for i in range(11): z = 38-i*7.6; m.beam((47.2, 27.6, z), (52.5, 45.5, z), .5, 'paint', WHITE, 1.6)
    for k in range(4): m.beam((48.2+k*1.3, 31+k*4.2, -38), (48.2+k*1.3, 31+k*4.2, 38), 1.5, 'paint', WHITE, .2)
    m.box(49.6, 45.4, 0, 8, .9, 82, 'paint', WHITE, bottom=True)
    for z in (-34, -12, 12, 34): m.box(43, 0, z, 3, 26, 3, 'matte', CONC)
    m.windows((-46, 27, 42), Z, 84, 16, 14, 3, .5); m.windows((38, 27, -42), NZ, 84, 16, 14, 3, .5); m.windows((-46, 27, -42), NX, 84, 16, 14, 3, .5)
    entrance(m, -14, 50, 30); m.text('MISSION CONTROL', (-4, 45, 42.5), Z, 4.6, 'paint', BLUE, .5)
    for x, z, r in ((-32, 14, 7), (-12, -14, 5.5)): m.cyl(x, 62, z, 1.4, 6, 'paint', WHITE, 10); n = 20; tl = .7; B = lambda t, q, r=r, x=x, z=z: (x+r*q*math.sin(t)*1.0*math.cos(tl)+(q*q*2.2)*math.sin(tl)*0+q*q*r*.35*math.cos(.9), 69+r*q*math.cos(t)*math.sin(1.0)+q*q*r*.3, z+r*q*math.sin(t)); [(m.quad(B(a, q0), B(b, q0), B(b, q1), B(a, q1), 'paint', WHITE, 99), m.quad(B(b, q0), B(a, q0), B(a, q1), B(b, q1), 'paint', 0xd5dad9, 99)) for q0, q1 in ((.02, .5), (.5, 1)) for a, b in [(k/n*6.2832, (k+1)/n*6.2832) for k in range(n)]]
    m.lattice(4, 14, 48, 78, 2, .7, 6, .3, 'paint', RED); m.sphere(4, 78.6, 14, .8, 'beacon', 0xff3b28, 8, 6); [m.cyl(12+k*4, 48, -20, .15, 9+k*2, 'steel', STEEL, 5) for k in range(5)]
    roofkit(m, 20, 48, -6, 26, 60, 4); roofkit(m, -20, 62, 6, 34, 30, 2); return m

@model
def prod():
    """Production: sawtooth-roofed factory, big bay doors, silos and a pipe gallery."""
    m = M(9); W, D, H = 176, 92, 26; hx, hz = W/2, D/2; m.box(0, 0, 0, W, H, D, 'matte', 0xd3d7d5, top=ROOF); n = 8; bw = W/n
    for i in range(n):
        x0 = -hx+i*bw; x1 = x0+bw; y0, y1 = H, H+9
        m.quad((x0, y0, hz), (x1, y1, hz), (x1, y1, -hz), (x0, y0, -hz), 'paint', 0xb7bfc0, 12)
        m.quad((x1, y0, hz), (x1, y0, -hz), (x1, y1, -hz), (x1, y1, hz), 'lit' if i % 3 == 0 else 'glass', 0x86a6b8, 15)
        m.quad((x0, y0, hz), (x1, y0, hz), (x1, y1, hz), (x1, y1, hz), 'matte', 0xd3d7d5, 99); m.quad((x1, y0, -hz), (x0, y0, -hz), (x1, y1, -hz), (x1, y1, -hz), 'matte', 0xd3d7d5, 99)
        for k in range(5): m.beam((x1+.1, y0, -hz+(k+.5)*D/5), (x1+.1, y1, -hz+(k+.5)*D/5), .35, 'paint', WHITE)
        m.beam((x0, 0, hz+.4), (x0, H, hz+.4), 1, 'paint', WHITE); m.beam((x0, 0, -hz-.4), (x0, H, -hz-.4), 1, 'paint', WHITE)
    for i in range(1, 7):
        if i == 3: continue
        x = -hx+(i+.5)*bw; m.box(x, 0, hz+.3, 16, 17, .6, 'steel', 0x6e7b82, res=9); [m.beam((x-8, 17*k/6, hz+.7), (x+8, 17*k/6, hz+.7), .2, 'steel', DARK) for k in range(1, 6)]; m.box(x, 17.4, hz+1.4, 18, .7, 3, 'paint', YEL, bottom=True, res=99); m.quad((x-6, 19.5, hz+.2), (x+6, 19.5, hz+.2), (x+6, 23.5, hz+.2), (x-6, 23.5, hz+.2), 'glass', 0x5f7f95, 99)
    m.quad((hx+.2, 5, 40), (hx+.2, 5, -40), (hx+.2, 12, -40), (hx+.2, 12, 40), 'glass', 0x5f7f95, 99); m.windows((hx, 15, 42), X, 84, 7, 14, 1, .3); m.windows((-hx, 5, -42), NX, 84, 16, 14, 2, .3)
    entrance(m, -hx+3.5*bw, hz, 18); m.text('PRODUCTION', (-hx+3.5*bw, 21.4, hz+.5), Z, 3.2, 'paint', BLUE, .4)
    for k in range(4): m.cyl(hx+9, 0, -30+k*13, 5, 22, 'paint', WHITE, 20, cap=False); m.lathe(hx+9, -30+k*13, [(5, 22), (3, 24.6), (0, 25.4)], 20, 'paint', WHITE); m.lathe(hx+9, -30+k*13, [(5.05, 15), (5.05, 16)], 20, 'paint', BLUE)
    m.box(hx+9, 26, -10.5, 1.8, .2, 44, 'steel', STEEL, bottom=True); m.rail([(hx+10, 26.2, -32), (hx+10, 26.2, 11)], 1.1); [stack(m, -hx+12+k*8, H, -hz+8, 26, 1.5) for k in range(3)]
    block(m, -30, -hz-9, 90, 14, 18, WARM); [m.box(-66+k*18, 0, -hz-18.2, 7, 6, .4, 'steel', GREY, res=99) for k in range(5)]; roofkit(m, -30, 14, -hz-9, 80, 10, 4); return m

@model
def dome():
    """Planetary science centre: slotted white dome on a colonnaded drum."""
    m = M(6); R = 38; m.lathe(0, 0, [(52, 0), (52, 1.2), (0, 1.2)], 48, 'matte', CONC, smooth=False); m.lathe(0, 0, [(44, 1.2), (44, 12)], 48, 'matte', WHITE)
    for k in range(48):
        a, b = k/48*6.28319, (k+.8)/48*6.28319; c, s = math.cos(a), math.sin(a)
        m.quad((math.cos(b)*44.1, 3, math.sin(b)*44.1), (c*44.1, 3, s*44.1), (c*44.1, 10, s*44.1), (math.cos(b)*44.1, 10, math.sin(b)*44.1), 'lit' if m.rnd.random() < .5 else 'glass', 0x5f7f95, 99)
    for k in range(24): a = k/24*6.28319; m.beam((math.cos(a)*49, 1.2, math.sin(a)*49), (math.cos(a)*49, 12, math.sin(a)*49), 1.2, 'paint', WHITE)
    m.lathe(0, 0, [(43, 12), (50.5, 12), (50.5, 13.6), (39, 13.6)], 48, 'paint', WHITE, smooth=False); m.rail([(math.cos(t/24*6.28319)*48.5, 13.6, math.sin(t/24*6.28319)*48.5) for t in range(25)], 1.2, WHITE, 6)
    m.lathe(0, 0, [(R*math.cos(math.radians(t)), 13.6+R*.98*math.sin(math.radians(t))) for t in (0, 12, 24, 36, 48, 60, 72, 82)]+[(0, 13.6+R*.98)], 48, 'paint', 0xf1f3f1)
    for k in range(16): a = k/16*6.28319; P = [(math.cos(a)*(R+.12)*math.cos(math.radians(t)), 13.6+(R*.98+.12)*math.sin(math.radians(t)), math.sin(a)*(R+.12)*math.cos(math.radians(t))) for t in range(0, 91, 10)]; m.tube(P, .16, 'steel', 0xb5bdbf, 4)
    # observing slit with the telescope showing
    for t in range(18, 88, 7):
        p = lambda t, u: (u, 13.6+(R+.35)*math.sin(math.radians(t)), (R+.35)*math.cos(math.radians(t))); m.quad(p(t, -4), p(t, 4), p(t+7, 4), p(t+7, -4), 'matte', 0x15191c, 99)
        for q in (-1, 1): m.beam((q*4.6, p(t, 0)[1], p(t, 0)[2]), (q*4.6, p(t+7, 0)[1], p(t+7, 0)[2]), 1.1, 'paint', WHITE, 1.6)
    m.tube([(0, 34, 22), (0, 44, 30)], 2.6, 'paint', WHITE, 14); entrance(m, 0, 45, 18); return m

@model
def tracking():
    """Tracking station compound without the dishes: operations block, generator shed, cable trays."""
    m = M(9); m.box(0, 0, 0, 132, .5, 132, 'matte', 0xb3ab99); block(m, 6, 44, 46, 9, 20, WHITE); m.ribbon((-17, 2.5, 54), Z, 46, 4, 14, .6); m.windows((29, 2.5, 54), X, 20, 5, 6, 1, .5); m.windows((29, 2.5, 34), NZ, 46, 5, 12, 1, .4)
    m.text('TRACKING', (6, 8.3, 54.4), Z, 2.6, 'paint', BLUE, .3); block(m, -42, 46, 20, 6, 14, WARM); [stack(m, -48+k*5, 6, 46, 5, .5) for k in range(3)]; roofkit(m, 6, 9, 44, 36, 12, 3)
    for x in (-42, 0, 42): m.box(x, .5, 14, 2.2, .5, 40, 'steel', STEEL, res=99); m.lathe(x, -12, [(12, .5), (12, 1.6), (0, 1.6)], 28, 'matte', CONC, smooth=False)
    m.box(0, .5, 33, 88, .5, 2.2, 'steel', STEEL, res=99); m.lattice(56, 50, .5, 32, 1.6, .7, 8, .25, 'paint', RED); m.sphere(56, 32.6, 50, .6, 'beacon', 0xff3b28, 8, 6)
    for a, b in (((-65, -65), (65, -65)), ((65, -65), (65, 65)), ((-65, 65), (-65, -65)), ((-65, 65), (-30, 65)), ((30, 65), (65, 65))): m.rail([(a[0], .5, a[1]), (b[0], .5, b[1])], 2.4, 0x8a9396, 6, 'steel')
    return m

@model
def dish_base():
    """Antenna pedestal, 15 m; the head turns on top."""
    m = M(5); m.lathe(0, 0, [(6.2, 0), (4.6, 6), (4, 11), (4, 13)], 20, 'paint', WHITE); m.lathe(0, 0, [(4.8, 13), (4.8, 14.4), (0, 14.4)], 20, 'steel', STEEL, smooth=False); m.box(0, 0, 6, 2, 3, .6, 'matte', DARK, res=99); m.lathe(0, 0, [(6.6, 8.6), (6.6, 8.8), (4.2, 8.8)], 20, 'steel', STEEL, smooth=False); m.rail([(math.cos(t/12*6.28319)*6.4, 8.8, math.sin(t/12*6.28319)*6.4) for t in range(13)], 1.1); return m
@model
def dish_fork():
    """The yoke that swings round on the pedestal. Origin at the turntable; the reflector nods between its arms, 6.5 m up."""
    m = M(5); m.ground = False; m.lathe(0, 0, [(4.6, -.2), (4.6, .9), (0, .9)], 24, 'steel', STEEL, smooth=False)
    for q in (-1, 1):
        m.box(q*4.6, 0, 0, 1.5, 7.4, 3.4, 'paint', WHITE, bottom=True); m.beam((q*4.6, .6, 3.4), (q*4.6, 5.6, .9), .7, 'steel', STEEL); m.beam((q*4.6, .6, -3.4), (q*4.6, 5.6, -.9), .7, 'steel', STEEL)
        m.beam((q*3.6, 6.5, 0), (q*5.7, 6.5, 0), 2.1, 'steel', STEEL)
    m.box(0, .9, -2.6, 6, 1.7, 1.6, 'paint', 0xb9bfbf); m.rail([(-4, .9, -4.2), (4, .9, -4.2)], 1.1); return m
@model
def dish_head():
    """25 m reflector with backing truss, feed legs and counterweights. Origin at its elevation axle, facing straight along +z."""
    m = M(5); m.ground = False; R, F, n = 12.5, 9.5, 36; T = lambda x, y, z: (x, y, z)   # z = boresight
    m.beam((-4.6, 0, 0), (4.6, 0, 0), 1.4, 'steel', STEEL)
    for q in (-1, 1): m.beam((q*3.3, 0, 0), (q*3.3, -.2, -4.6), .7, 'steel', STEEL)
    B = lambda a, r, o=0: T(math.cos(a)*r, math.sin(a)*r, 2.4+r*r/(4*F)-o)
    for k in range(n):
        a, b = k/n*6.28319, (k+1)/n*6.28319
        for r0, r1 in ((.6, 4.5), (4.5, 8.5), (8.5, R)): m.quad(B(a, r0), B(a, r1), B(b, r1), B(b, r0), 'paint', 0xf3f4f2, 99); m.quad(B(a, r1, .25), B(a, r0, .25), B(b, r0, .25), B(b, r1, .25), 'paint', 0xcdd3d3, 99)
        m.beam(B(a, R), B(b, R), .3, 'paint', WHITE)
        if k % 3 == 0: m.beam(B(a, R, .4), T(math.cos(a)*3, math.sin(a)*3, .6), .22, 'steel', STEEL); m.beam(B(a, 8, .4), T(math.cos(a)*3, math.sin(a)*3, .2), .22, 'steel', STEEL); m.beam(B(a, 8, 2), B(b+.35, 8, 2), .2, 'steel', STEEL)
    m.beam(T(0, 0, -4), T(0, 0, 2.5), 5, 'paint', WHITE); m.beam(T(-3.4, -3, -4), T(3.4, -3, -4), 2.6, 'steel', 0x596063)
    for k in range(4): a = k*math.pi/2+.785; m.beam(B(a, 8.6), T(math.cos(a)*.8, math.sin(a)*.8, 11.6), .26, 'paint', WHITE)
    m.beam(T(0, 0, 11.2), T(0, 0, 12.6), 2, 'paint', WHITE); m.beam(T(0, 0, 2.6), T(0, 0, 5), 1.2, 'paint', 0xb9bfbf); m.beam(T(0, 0, 12.6), T(0, 0, 13), .5, 'beacon', 0xff3b28); return m
