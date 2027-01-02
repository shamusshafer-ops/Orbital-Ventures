"""The bench parts themselves. Shapes follow the real hardware each part is named after; none is copied from a third party."""
from parts import *


# ---------- engines ----------
@part(80, 56)
def engine_a4(w, h):
    # A-4: eighteen injector cups on a round head, squat double-walled nozzle, turbopump and peroxide bottle above
    r = w/2; mount(w, h, .30, OLIVE()); lathe([(r*.97, 0), (r*.80, .10), (r*.60, .19), (r*.50, .235), (r*.52, .27), (r*.62, .31), (r*.66, .345), (r*.6, .385), (r*.4, .41), (0, .415)], mat('a4skin', 0x7b8078, .85, .42, .5, .18, 1))
    for z, q in ((.03, .925), (.085, .83), (.15, .69), (.21, .55)): torus(z, r*q+.006, .008, STEEL())
    torus(.012, r*.965, .014, DARK()); torus(.30, r*.63, .016, COPPER())
    for ring, n, zz in ((.235, 12, .375), (.13, 6, .405)):
        for i in range(n): a = (i+.5)/n*tau; cyl(math.cos(a)*ring, math.sin(a)*ring, zz-.02, zz+.035, .030, BRASS(), .022, n=24); 
    for s in (-1, 1): pipe([(s*.21, -.10, .52), (s*.315, -.14, .44), (s*.335, -.12, .33), (s*.30, -.12, .20), (s*.345, -.09, .075)], .015, ALU())
    ball((-.13, -.2, .475), .05, GREY()); pump(.12, -.2, .475, .05, .07); pipe([(-.1, -.24, .47), (0, -.27, .45), (.09, -.25, .47)], .008, COPPER())

@part(108, 70)
def engine_methalox(w, h):
    # full-flow staged combustion: two preburners, tight copper-steel bell, dense plumbing
    r = w/2; mount(w, h, .36); bell(.105, r*.86, .33, mat('rsteel', 0x8d8f92, 1, .3, .5, .16, 1, tint=[(0, 0x9d9184), (.12, 0x8a7f86), (.22, 0x77839a), (.33, 0xa3a5a8)]), .15, .52, hoops=(.05, .105, .16, .215, .265))
    torus(.02, r*.85, .024, STEEL()); torus(.345, .15, .026, STEEL()); pump(-.21, -.14, .46, .085, .22, ALU()); pump(.2, -.16, .47, .075, .2); cyl(0, 0, .5, .63, .13, DARK(), .10)
    pipe([(-.21, -.2, .60), (-.12, -.25, .63), (0, -.22, .6), (.05, -.12, .57)], .030, STEEL()); pipe([(.2, -.2, .37), (.16, -.26, .30), (.06, -.22, .33)], .026, COPPER()); pipe([(-.25, -.2, .36), (-.31, -.2, .24), (-.36, -.17, .1), (-.38, -.16, .035)], .020, ALU())
    pipe([(.28, -.14, .42), (.33, -.16, .27), (.385, -.12, .12), (.41, -.08, .035)], .017, STEEL()); [pipe([(x, -.24, .56), (x*1.25, -.27, .47), (x*.8, -.25, .39)], .008, RUBBER()) for x in (-.07, -.03, .04, .09)]
    onwall(.15, 28, .47, (.09, .05, .07), BLACK()); onwall(.15, -14, .46, (.07, .04, .06), GOLD())

@part(150, 100)
def engine_f1(w, h):
    # F-1: tube-wall nozzle to the exhaust manifold, then the smooth extension; big single turbopump beside the chamber
    r = w/2; mount(w, h, .46); T = mat('f1tube', 0x9b9c9c, 1, .33, .55, .16, 1, tint=[(.24, 0x7f7a74), (.4, 0x9a958d), (.6, 0xaeb0b1)]); X = mat('f1ext', 0x57544f, .9, .45, .5, .22, 1, tint=[(0, 0x3a3734), (.12, 0x55504a), (.25, 0x716a61)])
    rad = bell(.165, r*.93, .60, T, .235, .84, ribs=150, amp=.007, hoops=(.30, .36, .42, .48, .535), hoopm=STEEL(), inner=False)
    f = lambda z: rad(z)+.012; lathe([(f(z), z) for z in (0, .03, .06, .09, .12, .15, .18, .21, .235)], X); [torus(z, f(z)+.004, .009, X) for z in (.06, .12, .18)]; torus(.012, f(.01), .016, DARK())
    torus(.255, rad(.255)+.022, .040, mat('manifold', 0x8a7f73, 1, .36, .5, .2)); torus(.80, .245, .034, STEEL()); torus(.655, .215, .024, STEEL())
    pump(.36, -.18, .74, .125, .30, ALU()); pipe([(.36, -.26, .57), (.42, -.27, .44), (.47, -.22, .33), (.44, -.24, .265)], .055, mat('duct', 0x8a7f73, 1, .36, .5, .2)); pipe([(.34, -.24, .9), (.20, -.30, .93), (.08, -.24, .88), (.05, -.16, .82)], .045, ALU())
    cyl(-.33, -.16, .60, .80, .065, STEEL()); torus(.7, .068, .012, IRON(), (-.33, -.16)); pipe([(-.33, -.2, .82), (-.25, -.27, .9), (-.12, -.26, .87), (-.06, -.2, .81)], .034, COPPER()); pipe([(-.33, -.2, .59), (-.37, -.2, .48), (-.42, -.18, .36), (-.47, -.2, .27)], .026, STEEL())
    for a in (-34, -12, 14): rod((math.sin(math.radians(a))*.24, -.24, .66), (math.sin(math.radians(a))*.40, -.36, .96), .013, STEEL())
    box((0, -.27, .73), (.15, .06, .10), BLACK()); [pipe([(x, -.31, .77), (x*1.6, -.33, .86), (x*1.1, -.25, .95)], .009, RUBBER()) for x in (-.05, -.015, .02, .05)]; text('F-1', .27, 0, .735, .055, WHITE())

@part(82, 58)
def engine_s3d(w, h):
    # S-3D: first tube-wall nozzle, turbopump and gas generator hung beside the chamber, exhaust duct down the side
    r = w/2; mount(w, h, .30, OLIVE()); bell(.085, r*.90, .33, mat('s3tube', 0xa7a49b, 1, .33, .55, .16, 1, tint=[(0, 0x8d8375), (.15, 0xa09a8e), (.33, 0xb4b5b3)]), .125, .47, ribs=96, amp=.006, hoops=(.05, .11, .17, .23, .285), hoopm=STEEL())
    torus(.455, .13, .022, STEEL()); pump(.21, -.14, .41, .065, .17, ALU()); pipe([(.21, -.19, .32), (.27, -.2, .23), (.34, -.16, .12), (.385, -.12, .02)], .030, mat('duct', 0x8a7f73, 1, .36, .5, .2)); pipe([(.2, -.2, .5), (.1, -.24, .525), (0, -.2, .50), (0, -.13, .47)], .024, COPPER())
    ball((-.21, -.14, .43), .055, GREY()); pipe([(-.21, -.19, .4), (-.15, -.22, .34), (-.1, -.17, .36)], .013, STEEL()); [rod((s*.09, -.13, .36), (s*.2, -.16, .54), .010, STEEL()) for s in (-1, 1)]

@part(86, 64)
def engine_ma3(w, h):
    # sustainer: slim chamber, long narrow bell, pair of tiny verniers on outriggers
    r = w/2; mount(w, h, .32, ALU()); bell(.075, r*.74, .38, mat('ma3', 0x9fa3a5, 1, .3, .5, .15, 1, tint=[(0, 0x86796d), (.18, 0xa39f98), (.38, 0xb7babb)]), .12, .53, ribs=84, amp=.005, hoops=(.05, .11, .17, .23, .29, .34), hoopm=DARK())
    torus(.51, .125, .02, STEEL()); pump(-.2, -.13, .48, .06, .16); pipe([(-.2, -.18, .56), (-.1, -.22, .585), (0, -.17, .55)], .022, COPPER()); cyl(.2, -.13, .42, .55, .055, GREY()); pipe([(.2, -.18, .43), (.15, -.21, .37), (.08, -.15, .40)], .013, STEEL())
    for s in (-1, 1): rod((s*.2, -.02, .54), (s*.36, -.05, .42), .016, STEEL()); cyl(s*.37, -.06, .34, .43, .026, DARK(), .02); cyl(s*.375, -.06, .24, .34, .045, IRON(), .018)

@part(84, 60)
def engine_lr79(w, h):
    # LR79: burlier than the S-3D, wrapped bell, twin bottles
    r = w/2; mount(w, h, .34, DARK()); bell(.095, r*.93, .34, mat('lr79', 0x8f8b82, 1, .38, .55, .2, 1, tint=[(0, 0x5e554b), (.14, 0x857d72), (.34, 0xa8a7a2)]), .145, .48, ribs=70, amp=.008, hoops=(.04, .09, .14, .19, .24, .295), hoopm=IRON())
    torus(.465, .15, .026, OLIVE()); pump(.24, -.14, .42, .075, .18, OLIVE()); pipe([(.24, -.2, .33), (.31, -.2, .22), (.375, -.15, .10), (.40, -.1, .02)], .034, mat('duct', 0x6f665c, 1, .4, .5, .2)); [ball((x, -.17, z), .05, YELLOW()) for x, z in ((-.2, .45), (-.27, .37))]
    pipe([(.23, -.22, .51), (.1, -.26, .53), (-.04, -.2, .49)], .026, ALU()); pipe([(-.2, -.22, .45), (-.12, -.24, .42), (-.05, -.18, .44)], .010, COPPER())

@part(112, 74)
def engine_h1(w, h):
    # H-1: tubular bell, turbopump on the chamber, exhaust collar round the lip
    r = w/2; mount(w, h, .40); bell(.115, r*.86, .43, mat('h1', 0xa9aaa9, 1, .3, .55, .14, 1, tint=[(0, 0x8f8272), (.18, 0xa7a197), (.43, 0xc0c2c2)]), .17, .60, ribs=120, amp=.006, hoops=(.10, .17, .24, .31, .37), hoopm=STEEL())
    torus(.035, r*.85+.016, .034, mat('collar', 0x857a6f, 1, .36, .5, .2)); torus(.58, .175, .028, STEEL()); pump(.28, -.16, .53, .09, .22, ALU()); pipe([(.28, -.23, .42), (.36, -.24, .32), (.43, -.2, .2), (.47, -.16, .06)], .038, mat('collar', 0x857a6f, 1, .36, .5, .2))
    pipe([(.27, -.24, .64), (.14, -.29, .665), (.02, -.24, .62), (0, -.17, .59)], .034, ALU()); cyl(-.27, -.15, .44, .59, .055, STEEL()); torus(.52, .057, .010, IRON(), (-.27, -.15)); pipe([(-.27, -.2, .60), (-.18, -.25, .64), (-.07, -.2, .61)], .022, COPPER())
    pipe([(-.27, -.19, .43), (-.33, -.19, .33), (-.4, -.17, .2), (-.45, -.14, .08)], .015, STEEL()); box((-.02, -.22, .52), (.10, .05, .08), BLACK()); [rod((s*.13, -.18, .47), (s*.26, -.24, .7), .012, STEEL()) for s in (-1, 1)]

@part(110, 76)
def engine_j2(w, h):
    # J-2: wide hydrogen bell, two separate pumps, frosted hydrogen lines
    r = w/2; mount(w, h, .38); bell(.10, r*.92, .46, mat('j2', 0xb4b7b9, 1, .27, .55, .12, 1, tint=[(0, 0x9b8b76), (.15, 0xb0aaa0), (.46, 0xc6cacc)]), .155, .62, ribs=130, amp=.005, hoops=(.06, .13, .20, .27, .34, .40), hoopm=STEEL(), curve=.56)
    FOAM = mat('foam', 0xd9c59a, 0, .75, .4, .2, bump=.8); torus(.16, r*.92-.115, .030, mat('jman', 0x8d8274, 1, .36, .5, .2)); torus(.60, .16, .026, STEEL())
    pump(-.27, -.16, .53, .08, .22, ALU()); pump(.27, -.16, .52, .07, .18); pipe([(-.27, -.23, .65), (-.15, -.28, .69), (-.02, -.23, .65), (0, -.16, .61)], .034, FOAM); pipe([(.27, -.22, .62), (.17, -.27, .65), (.06, -.2, .62)], .026, STEEL())
    pipe([(-.27, -.22, .41), (-.32, -.24, .33), (-.37, -.22, .24), (-.40, -.2, .18)], .030, FOAM); pipe([(.27, -.22, .42), (.31, -.23, .33), (.37, -.21, .24), (.40, -.2, .18)], .026, mat('jman', 0x8d8274, 1, .36, .5, .2)); ball((.02, -.26, .53), .075, mat('jball', 0xb8bcbf, 1, .28, .5, .1)); text('J-2', .2, -26, .555, .042, BLACK())

@part(48, 34)
def engine_vernier(w, h):
    # Agena engine: small restartable, aluminium chamber with a titanium skirt
    r = w/2; mount(w, h, .17, ALU()); bell(.04, r*.86, .19, mat('agena', 0x9b9ea0, 1, .3, .5, .12, 1, tint=[(0, 0x5d5a5c), (.06, 0x6f7480), (.12, 0xb3b1aa), (.19, 0xc4c6c6)]), .066, .27, hoops=(.075, .115, .15), hoopm=ALU())
    torus(.255, .068, .012, STEEL()); pump(.12, -.07, .235, .034, .09); ball((-.12, -.07, .245), .036, YELLOW()); pipe([(.12, -.1, .285), (.06, -.12, .30), (0, -.09, .275)], .011, COPPER()); pipe([(.12, -.1, .19), (.16, -.1, .13), (.19, -.07, .05)], .013, STEEL()); pipe([(-.12, -.1, .24), (-.08, -.11, .22), (-.05, -.08, .24)], .006, STEEL())

@part(50, 38)
def engine_aj10(w, h):
    # AJ10: pressure-fed, ablative chamber in white wrap, big dark niobium extension
    r = w/2; mount(w, h, .18, ALU()); bell(.042, r*.93, .22, mat('aj', 0x3d3a3b, .9, .42, .4, .16, 1, tint=[(0, 0x2f2d2f), (.1, 0x47434a), (.15, 0x6a6258), (.155, 0xcfcabd), (.22, 0xd9d5ca)]), .075, .31, hoops=(.05, .10, .152), hoopm=DARK(), curve=.55)
    torus(.30, .076, .014, STEEL()); torus(.152, .125, .010, STEEL()); [pipe([(s*.07, -.06, .30), (s*.13, -.09, .315), (s*.15, -.08, .355)], .014, STEEL()) for s in (-1, 1)]; box((0, -.095, .28), (.07, .03, .05), GOLD()); [rod((s*.09, -.05, .22), (s*.14, -.08, .35), .007, STEEL()) for s in (-1, 1)]

@part(46, 36)
def engine_rl10(w, h):
    # RL10: polished tube nozzle, geared pump pack, no exhaust duct
    r = w/2; mount(w, h, .16); bell(.034, r*.93, .21, mat('rl', 0xc4c9cc, 1, .2, .55, .08, 1, tint=[(0, 0xb29b78), (.08, 0xc6beb0), (.21, 0xd5dadd)]), .058, .28, ribs=90, amp=.0035, hoops=(.05, .10, .145, .18), hoopm=ALU(), curve=.52)
    torus(.27, .06, .011, STEEL()); cyl(.10, -.06, .20, .29, .034, ALU()); cyl(.10, -.095, .215, .275, .024, STEEL()); cyl(-.095, -.06, .22, .285, .03, GOLD()); pipe([(.1, -.09, .295), (.05, -.11, .315), (0, -.07, .285)], .012, mat('foam', 0xd9c59a, 0, .75, .4, .2, bump=.8)); pipe([(-.1, -.09, .22), (-.12, -.08, .17), (-.1, -.09, .12)], .008, STEEL())

@part(88, 62)
def engine_methalox_vac(w, h):
    # vacuum methalox: small power pack over a very large radiating skirt with stiffening ribs
    r = w/2; mount(w, h, .28); bell(.055, r*.96, .40, mat('mv', 0x6f7076, 1, .3, .45, .14, 1, tint=[(0, 0x4a464a), (.12, 0x5d6070), (.22, 0x857b72), (.30, 0xa8a7a5), (.40, 0xb9bbbc)]), .095, .52, hoops=(.05, .10, .15, .20, .25, .30), hoopm=DARK(), curve=.5)
    torus(.30, .235, .015, STEEL()); torus(.505, .10, .018, STEEL()); pump(-.15, -.1, .47, .055, .14, ALU()); pump(.15, -.11, .475, .05, .13); pipe([(-.15, -.15, .55), (-.07, -.18, .575), (0, -.13, .535)], .020, STEEL()); pipe([(.15, -.15, .41), (.12, -.19, .37), (.05, -.13, .41)], .016, COPPER())
    [pipe([(x, -.17, .54), (x*1.3, -.2, .48), (x*.8, -.16, .43)], .006, RUBBER()) for x in (-.05, .02, .06)]

# ---------- OV-F2: engines added 2027-01-02 ----------
def steel(name, top=0xb9bcbd, low=0x8a7f72, rough=.32): return mat(name, top, 1, rough, .5, .15, 1, tint=[(0, low), (.15, low+0x0f0f10), (.4, top)])
def shifted(fn, x, y=0., s=1.):
    # one chamber drawn by fn about the axis, moved aside (and scaled) to stand in a cluster
    n = len(OBJ); fn()
    for ob in OBJ[n:]: ob.location.x = ob.location.x*s+x; ob.location.y = ob.location.y*s+y; ob.scale = [q*s for q in ob.scale]; ob.location.z *= s
def chambers(n, R, one):
    # n chambers on a ring of radius R, the back ones first
    at = sorted(((math.sin((i+.5)/n*tau)*R, math.cos((i+.5)/n*tau)*R) for i in range(n)), key=lambda q: -q[1])
    for x, y in at: shifted(one, x, y)
def plumbing(z, x, m=None):
    # one central turbopump with its lines to both sides
    pump(0, -x*.55, z, .07, .2, ALU()); [pipe([(0, -x*.6, z+.06), (s*x*.5, -x*.75, z+.07), (s*x, -x*.45, z-.04)], .024, m or STEEL()) for s in (-1, 1)]

@part(48, 34)
def engine_corporal(w, h):
    # Corporal E: a plain helical-tube steel chamber, pressure-fed, nothing but valves above it
    r = w/2; mount(w, h, .15, OLIVE()); bell(.055, r*.78, .15, mat('corp', 0x8a8d86, .9, .42, .5, .2, 1, tint=[(0, 0x5e5a52), (.15, 0x8f928b)]), .085, .25, hoops=(.02, .045, .07, .095, .12), hoopm=STEEL())
    cyl(0, 0, .25, .28, .088, OLIVE(), n=32); [pipe([(s*.05, -.06, .28), (s*.12, -.09, .30), (s*.15, -.08, .33)], .012, ALU()) for s in (-1, 1)]; ball((.1, -.08, .22), .03, YELLOW()); box((-.09, -.09, .24), (.05, .03, .05), BLACK())

@part(82, 58)
def engine_redstone(w, h):
    # Redstone: V-2 lines grown smoother, flat injector, turbopump and peroxide tank on a ring above
    r = w/2; mount(w, h, .28, WHITE()); bell(.13, r*.90, .27, mat('red', 0x9a9c98, .95, .36, .5, .16, 1, tint=[(0, 0x6f675c), (.12, 0x8f8c84), (.27, 0xabaeac)]), .20, .42, hoops=(.05, .11, .17, .23), hoopm=STEEL())
    cyl(0, 0, .42, .455, .205, STEEL(), n=64); torus(.30, .155, .018, COPPER()); pump(.17, -.15, .47, .06, .13, ALU()); ball((-.18, -.15, .47), .06, GREY()); pipe([(.17, -.2, .42), (.27, -.2, .34), (.33, -.15, .22), (.36, -.12, .06)], .024, mat('duct', 0x8a7f73, 1, .36, .5, .2)); pipe([(-.16, -.2, .5), (0, -.24, .51), (.12, -.2, .5)], .010, COPPER())
    for a in (-60, -20, 20, 60): onwall(.20, a, .40, (.03, .04, .05), IRON())

def gammabell(): bell(.032, .095, .15, mat('gam', 0xb7bbbd, 1, .26, .5, .1, 1, tint=[(0, 0x9a948a), (.15, 0xc8cbcc)]), .05, .22, hoops=(.05, .1), hoopm=STEEL()); cyl(0, 0, .22, .25, .05, BRASS(), n=32)
@part(52, 34)
def engine_gamma2(w, h):
    mount(w, h, .2, ALU()); [shifted(gammabell, s*.125, 0, 1.05) for s in (-1, 1)]; pump(0, -.06, .26, .035, .09, ALU()); [pipe([(0, -.09, .29), (s*.07, -.1, .30), (s*.12, -.05, .27)], .011, STEEL()) for s in (-1, 1)]; cyl(0, -.07, .15, .215, .03, GOLD())
@part(90, 46)
def engine_gamma8(w, h):
    mount(w, h, .36, WHITE()); chambers(8, .31, lambda: shifted(gammabell, 0, 0, 1.25)); plumbing(.36, .22); torus(.325, .30, .016, STEEL()); [pipe([(x, -.3, .33), (x*.7, -.33, .38), (x*.3, -.26, .40)], .010, COPPER()) for x in (-.2, .2)]

@part(112, 66)
def engine_rd107(w, h):
    # four copper-lined chambers on one turbopump, two small steering engines outboard
    def one(): bell(.065, .205, .29, steel('rd107'), .10, .44, ribs=60, amp=.004, hoops=(.03, .10, .17, .23), hoopm=STEEL()); cyl(0, 0, .44, .47, .10, mat('rdh', 0x5c6a58, .4, .5), n=40)
    mount(w, h, .42, mat('rdg', 0x66745f, .2, .6, .5, .2)); chambers(4, .27, one); plumbing(.52, .26, COPPER()); cyl(-.12, -.22, .44, .56, .05, GREY())
    for s in (-1, 1): shifted(lambda: (bell(.02, .06, .11, DARK(), .032, .17), cyl(0, 0, .17, .24, .03, STEEL())), s*.49, -.1); rod((s*.49, -.1, .23), (s*.30, -.05, .46), .016, STEEL()); rod((s*.49, -.1, .2), (s*.33, -.02, .36), .010, STEEL())
@part(92, 54)
def engine_rd0110(w, h):
    def one(): bell(.035, .175, .27, steel('rd0110', 0xa9a7a2, 0x6b5f52), .06, .38, hoops=(.05, .11, .17, .22), hoopm=IRON(), curve=.52); cyl(0, 0, .38, .405, .06, GREY(), n=32)
    mount(w, h, .34, mat('rdg', 0x66745f, .2, .6, .5, .2)); chambers(4, .235, one); plumbing(.44, .2)
    for s in (-1, 1): shifted(lambda: (bell(.014, .04, .09, IRON(), .022, .13),), s*.41, -.08); rod((s*.41, -.08, .13), (s*.25, -.05, .37), .012, STEEL())
@part(48, 48)
def engine_rd119(w, h):
    # very long nozzle for its size
    r = w/2; mount(w, h, .15, ALU()); bell(.03, r*.92, .33, mat('rd119', 0xb6b2aa, 1, .28, .5, .12, 1, tint=[(0, 0x6e6a78), (.1, 0x8e8790), (.2, 0xb0a590), (.33, 0xc9c8c4)]), .055, .41, hoops=(.06, .12, .18, .24, .29), hoopm=ALU(), curve=.5)
    torus(.40, .058, .010, STEEL()); pump(.10, -.06, .36, .032, .09, ALU()); pipe([(.1, -.09, .41), (.05, -.1, .43), (0, -.06, .415)], .010, COPPER()); [pipe([(s*.06, -.06, .34), (s*.17, -.08, .30), (s*.2, -.07, .22)], .008, STEEL()) for s in (-1, 1)]
@part(116, 76)
def engine_lr87(w, h):
    # Titan: two chambers side by side on one frame, each with its own turbopump
    def one(): bell(.085, .262, .36, mat('lr87', 0xa3a19a, 1, .33, .55, .17, 1, tint=[(0, 0x7e7263), (.18, 0x9c968b), (.36, 0xb6b5b0)]), .13, .54, ribs=80, amp=.005, hoops=(.05, .12, .19, .26, .31), hoopm=STEEL()); torus(.53, .13, .02, STEEL()); pump(.02, -.17, .47, .055, .16, ALU()); pipe([(.02, -.2, .55), (-.05, -.21, .58), (-.03, -.12, .56)], .02, COPPER()); pipe([(.03, -.22, .39), (.09, -.25, .28), (.15, -.22, .12)], .024, mat('duct', 0x8a7f73, 1, .36, .5, .2))
    mount(w, h, .46, ALU()); [shifted(one, s*.285) for s in (-1, 1)]; rod((-.28, -.12, .60), (.28, -.12, .60), .018, STEEL()); [rod((s*.1, -.1, .58), (s*.3, -.16, .72), .014, STEEL()) for s in (-1, 1)]
@part(78, 68)
def engine_lr91(w, h):
    r = w/2; mount(w, h, .28, ALU()); bell(.06, r*.95, .46, mat('lr91', 0x8a8479, .7, .5, .5, .2, 1, tint=[(0, 0x3f3b37), (.17, 0x4b4640), (.175, 0xa39e93), (.46, 0xb8b6b0)]), .095, .57, hoops=(.175, .25, .32, .39), hoopm=STEEL(), curve=.54)
    torus(.56, .10, .018, STEEL()); pump(.18, -.12, .50, .05, .15, ALU()); pipe([(.18, -.17, .57), (.09, -.2, .60), (0, -.14, .58)], .020, COPPER()); pipe([(.18, -.17, .43), (.24, -.19, .33), (.3, -.17, .22)], .022, mat('duct', 0x8a7f73, 1, .36, .5, .2)); ball((-.17, -.13, .50), .045, YELLOW())
@part(100, 78)
def engine_rd253(w, h):
    r = w/2; mount(w, h, .36, mat('rdg', 0x66745f, .2, .6, .5, .2)); bell(.085, r*.86, .42, steel('rd253', 0xa7a9a8, 0x7a6b5b), .125, .60, ribs=100, amp=.005, hoops=(.04, .10, .16, .22, .28, .35), hoopm=STEEL())
    torus(.42, .12, .026, STEEL()); cyl(0, 0, .60, .67, .12, GREY(), .09); pump(.24, -.14, .52, .08, .26, GREY()); pipe([(.24, -.2, .66), (.14, -.24, .71), (.03, -.16, .68)], .045, STEEL()); pipe([(-.1, -.14, .58), (-.22, -.2, .5), (-.3, -.19, .34)], .022, COPPER()); ball((-.22, -.15, .57), .05, ALU())
@part(104, 80)
def engine_nk33(w, h):
    r = w/2; mount(w, h, .36, ALU()); bell(.09, r*.88, .42, mat('nk', 0xb2aca0, 1, .27, .55, .12, 1, tint=[(0, 0xa08a66), (.16, 0xb3a68f), (.42, 0xc8c5bd)]), .135, .60, ribs=90, amp=.007, hoops=(.035, .36), hoopm=STEEL())
    torus(.41, .125, .024, STEEL()); cyl(0, 0, .60, .66, .13, STEEL(), .10); cyl(.23, -.13, .40, .70, .075, ALU(), n=48); torus(.48, .078, .014, STEEL(), (.23, -.13)); torus(.60, .078, .014, STEEL(), (.23, -.13)); pipe([(.23, -.17, .71), (.13, -.21, .75), (.02, -.12, .68)], .05, mat('hot', 0x8b6f4e, 1, .34, .5, .15)); pipe([(-.1, -.14, .56), (-.2, -.2, .46), (-.27, -.2, .3)], .020, COPPER()); box((-.2, -.16, .55), (.10, .05, .09), BLACK())
@part(146, 92)
def engine_rd180(w, h):
    # two chambers, one vertical turbopump between them
    def one(): bell(.10, .335, .45, mat('rd180', 0xa9a49b, 1, .3, .55, .14, 1, tint=[(0, 0x8f7a5e), (.2, 0xa4998a), (.45, 0xbdbab3)]), .15, .66, ribs=100, amp=.006, hoops=(.05, .12, .2, .28, .36), hoopm=STEEL()); torus(.65, .15, .028, STEEL()); cyl(0, 0, .66, .73, .15, GREY(), .11)
    mount(w, h, .58, ALU()); [shifted(one, s*.36) for s in (-1, 1)]; cyl(0, -.1, .30, .82, .105, ALU(), n=56); [torus(z, .108, .016, STEEL(), (0, -.1)) for z in (.38, .52, .66, .78)]; [pipe([(s*.06, -.16, .80), (s*.18, -.22, .84), (s*.33, -.12, .74)], .05, mat('hot', 0x8b6f4e, 1, .34, .5, .15)) for s in (-1, 1)]; [pipe([(s*.08, -.2, .36), (s*.17, -.24, .30), (s*.26, -.24, .34)], .022, COPPER()) for s in (-1, 1)]
@part(74, 62)
def engine_merlin1d(w, h):
    r = w/2; mount(w, h, .28, WHITE()); bell(.085, r*.88, .33, mat('mer', 0x8f8f90, 1, .32, .5, .15, 1, tint=[(0, 0x4c4642), (.13, 0x746c66), (.33, 0xa9aaab)]), .13, .47, hoops=(.05, .12, .19, .26), hoopm=STEEL())
    torus(.46, .13, .02, STEEL()); cyl(0, 0, .47, .52, .05, STEEL()); pump(.19, -.13, .42, .06, .18, ALU()); pipe([(.19, -.18, .51), (.1, -.21, .54), (.02, -.1, .51)], .022, STEEL()); pipe([(.2, -.18, .33), (.25, -.19, .22), (.27, -.16, .08)], .034, mat('mexh', 0x3f3a38, .8, .45)); box((-.15, -.13, .43), (.09, .05, .10), BLACK()); pipe([(-.1, -.14, .48), (-.05, -.17, .5), (0, -.12, .48)], .009, COPPER())
@part(112, 88)
def engine_rs25(w, h):
    r = w/2; mount(w, h, .40, ALU()); bell(.085, r*.90, .50, mat('rs25', 0xb0b2b3, 1, .28, .55, .13, 1, tint=[(0, 0x9c8d7a), (.2, 0xaaa69f), (.5, 0xc3c6c8)]), .13, .68, ribs=140, amp=.005, hoops=(.04, .10, .16, .22, .28, .34, .40), hoopm=STEEL(), curve=.56)
    torus(.50, .115, .028, STEEL()); cyl(0, 0, .68, .76, .16, ALU(), .13); [cyl(s*.2, -.08, .62, .80, .075, ALU(), n=40) for s in (-1, 1)]; pump(-.33, -.12, .62, .06, .2, STEEL()); pump(.33, -.12, .62, .06, .2, STEEL()); FOAM = mat('foam', 0xd9c59a, 0, .75, .4, .2, bump=.8); pipe([(-.33, -.18, .74), (-.24, -.24, .80), (-.1, -.2, .77)], .034, FOAM); pipe([(.33, -.18, .74), (.24, -.24, .80), (.1, -.2, .77)], .030, STEEL()); pipe([(-.33, -.18, .52), (-.36, -.2, .38), (-.42, -.2, .22)], .026, FOAM); box((.1, -.24, .68), (.14, .06, .09), BLACK())
@part(140, 96)
def engine_rs68(w, h):
    r = w/2; mount(w, h, .52, WHITE()); bell(.15, r*.90, .50, mat('rs68', 0x6c5a49, .05, .8, .5, .25, .5, tint=[(0, 0x3c332b), (.25, 0x705d4b), (.48, 0x7d6a57), (.5, 0xa7a9aa)]), .21, .74, hoops=(.03, .5), hoopm=STEEL())
    torus(.72, .21, .034, STEEL()); cyl(0, 0, .74, .80, .2, ALU(), .15); pump(-.38, -.16, .64, .10, .26, ALU()); pump(.38, -.16, .64, .085, .24, ALU()); [pipe([(s*.38, -.24, .50), (s*.46, -.26, .36), (s*.52, -.22, .12)], .055, mat('mexh', 0x3f3a38, .8, .45)) for s in (-1, 1)]; FOAM = mat('foam', 0xd9c59a, 0, .75, .4, .2, bump=.8); pipe([(-.38, -.24, .78), (-.24, -.3, .84), (-.06, -.24, .80)], .05, FOAM); pipe([(.38, -.24, .77), (.24, -.3, .83), (.06, -.24, .80)], .04, STEEL())
@part(50, 48)
def engine_rl10b2(w, h):
    # RL10 with the carbon extension slid down
    r = w/2; mount(w, h, .15); bell(.028, r*.95, .33, mat('rlb', 0x26272a, .2, .62, .3, .14, .4, tint=[(0, 0x1b1c1e), (.19, 0x2b2c30), (.195, 0xc6beb0), (.33, 0xd5dadd)]), .05, .40, hoops=(.19, .24, .29), hoopm=ALU(), curve=.5)
    torus(.39, .052, .010, STEEL()); cyl(.09, -.055, .32, .41, .03, ALU()); cyl(-.085, -.055, .34, .405, .027, GOLD()); [rod((s*.13, -.08, .19), (s*.11, -.07, .37), .006, STEEL()) for s in (-1, 1)]; pipe([(.09, -.08, .415), (.045, -.1, .435), (0, -.06, .405)], .011, mat('foam', 0xd9c59a, 0, .75, .4, .2, bump=.8))

# ---------- tanks ----------
def rolls(R, z0, z1, m, spans):
    for a0, a1 in spans: panel(R, a0, a1, z0, z1, m)
def raceway(R, a, z0, z1, m, s=.05):
    onwall(R, a, (z0+z1)/2, (s, s*.8, z1-z0), m, .012); [onwall(R, a, z0+(z1-z0)*(i+.5)/7, (s*1.5, s*.9, .018), STEEL(), .004) for i in range(7)]
def flange(R, z, m, up=1):
    lathe([(R-.03, z), (R+.012, z), (R+.012, z+up*.03), (R, z+up*.036)][::up], m); bolts(z+up*.016, R+.012, 44, .009, STEEL(), .014)

@part(90, 140)
def tank_std(w, h):
    # Redstone-era stage: white skin, corrugated section between the two tanks, black roll quarters
    R = w/2-.012; lathe([(R, 0), (R, .58)], WHITE()); lathe([(R-.004, .58), (R-.004, .82)], GREY(), ribs=64, amp=.013); lathe([(R, .82), (R, h)], WHITE()); flange(R, 0, DARK()); flange(R, h, DARK(), -1)
    for z in (.20, .39, .58, .82, 1.0, 1.19): torus(z, R, .0055, ALU()); rivets(z+.018, R, 70, .0045, ALU())
    rolls(R, .045, .20, BLACK(), ((-90, -45), (0, 45))); rolls(R, 1.19, h-.045, BLACK(), ((-45, 0), (45, 90))); raceway(R, 52, .06, h-.06, WHITE())
    panel(R, -14, -2, .46, .54, ALU(), .005); rivets(.55, R, 4, .001, ALU()); onwall(R, -38, .30, (.07, .02, .09), GREY()); text('ORBITAL', R, -14, 1.10, .098, BLACK()); text('LOX', R, -30, .90, .05, RED()); text('FUEL', R, 14, .29, .05, RED()); panel(R, -90, 90, .985, .996, RED(), .003)

@part(48, 64)
def tank_tiny(w, h):
    # small upper-stage tank: bare polished shell, foil-wrapped waist, pressurant bottles showing
    R = w/2-.01; A = mat('polish', 0xd3d7da, 1, .2, .5, .08, 1); lathe([(R, 0), (R, .22)], A); lathe([(R-.03, .22), (R-.035, .40)], GOLD()); lathe([(R, .40), (R, h)], A); flange(R, 0, DARK()); flange(R, h, DARK(), -1)
    for a in (-52, -18, 18, 52): t = math.radians(a); ball(((R-.02)*math.sin(t), -(R-.02)*math.cos(t), .31), .042, WHITE()); [torus(.31, .043, .004, STEEL(), ((R-.02)*math.sin(t), -(R-.02)*math.cos(t)), 40, 8)]
    for z in (.22, .40, .11, .51): torus(z, R, .006, ALU())
    raceway(R, 40, .04, .2, BLACK(), .024); raceway(R, 40, .42, h-.04, BLACK(), .024); text('OV', R, -12, .165, .06, BLACK())

@part(144, 180)
def tank_large(w, h):
    # heavy stage: broad white barrel, black-and-white quarters, deep corrugated intertank with vents
    R = w/2-.014; lathe([(R, 0), (R, .66)], WHITE()); lathe([(R-.004, .66), (R-.004, 1.0)], WHITE(), ribs=92, amp=.018); lathe([(R, 1.0), (R, h)], WHITE()); flange(R, 0, DARK()); flange(R, h, DARK(), -1)
    for z in (.17, .34, .50, .66, 1.0, 1.18, 1.36, 1.54, 1.70): torus(z, R, .007, ALU())
    for z in (.66, 1.0): rivets(z+.02, R, 110, .0055, ALU())
    rolls(R, .05, .66, BLACK(), ((-90, -60), (0, 34))); rolls(R, 1.0, 1.36, BLACK(), ((-60, -26), (60, 90))); raceway(R, 46, .06, h-.06, GREY(), .06); raceway(R, -50, .06, h-.06, GREY(), .035)
    for a in (-30, 8, 24): onwall(R, a, .83, (.10, .03, .12), DARK()); [onwall(R, a, .79+i*.027, (.085, .036, .010), IRON(), .002) for i in range(4)]
    text('ORBITAL', R, -8, 1.56, .15, RED()); text('VENTURES', R, -8, 1.435, .09, BLACK()); panel(R, -90, 90, 1.675, 1.695, RED(), .003)

@part(216, 220)
def tank_huge(w, h):
    # super-heavy first stage: milled barrel rings, tall black fairings, fat feed-line tunnels
    R = w/2-.016; lathe([(R, 0), (R, .80)], WHITE()); lathe([(R-.004, .80), (R-.004, 1.22)], WHITE(), ribs=120, amp=.022); lathe([(R, 1.22), (R, h)], WHITE()); flange(R, 0, DARK()); flange(R, h, DARK(), -1)
    for z in (.16, .32, .48, .64, .80, 1.22, 1.40, 1.58, 1.76, 1.94, 2.08): torus(z, R, .008, ALU())
    for z in (.80, 1.22): rivets(z+.022, R, 150, .0065, ALU())
    rolls(R, .05, .80, BLACK(), ((-66, -34), (22, 54))); rolls(R, 1.22, 1.58, BLACK(), ((-34, -6), (54, 90), (-90, -66))); raceway(R, 60, .06, h-.06, WHITE(), .10); raceway(R, -62, .06, h-.06, WHITE(), .10); raceway(R, 8, .06, .78, GREY(), .045)
    for a in (-44, -16, 16, 40): onwall(R, a, 1.01, (.15, .035, .16), DARK()); [onwall(R, a, .955+i*.028, (.13, .042, .012), IRON(), .002) for i in range(5)]
    text('ORBITAL', R, -2, 1.86, .235, RED()); text('VENTURES', R, -2, 1.67, .13, BLACK()); panel(R, -90, 90, 2.035, 2.06, RED(), .003)

# ---------- structure ----------
def adapter(w, h, top, m):
    R = w/2-.012; r = top/2-.012; lathe([(R, 0), (R, .035), (r, h-.03), (r, h)], m); n = int(w*60)
    for i in range(n):
        a = -90+180*(i+.5)/n; t = math.radians(a); rod(((R+.002)*math.sin(t), -(R+.002)*math.cos(t), .04), ((r+.002)*math.sin(t), -(r+.002)*math.cos(t), h-.035), .008, ALU(), 8)
    torus(.022, R+.002, .016, DARK()); torus(h-.018, r+.002, .014, DARK()); bolts(.022, R+.014, 50, .009, STEEL(), .014)
@part(68, 24)
def adapter_tiny_small(w, h): adapter(w, h, .48, GREY())
@part(116, 32)
def adapter_small_large(w, h): adapter(w, h, .90, WHITE())
@part(180, 36)
def adapter_large_huge(w, h): adapter(w, h, 1.44, BLACK())

@part(96, 18)
def decoupler(w, h):
    # separation ring: hazard paint, explosive bolts and spring housings
    R = w/2-.03; lathe([(R, 0), (R, h)], YELLOW())
    for i in range(17): panel(R, -90+i*11, -85+i*11, .045, h-.045, BLACK(), .003)
    for z in (.022, h-.022): lathe([(R, z-.02), (R+.022, z-.02), (R+.022, z+.02), (R, z+.02)], STEEL())
    torus(h/2, R+.002, .008, RUBBER())
    for a in (-66, -33, 0, 33, 66): onwall(R, a, h/2, (.05, .03, .11), DARK()); t = math.radians(a); cyl((R+.03)*math.sin(t), -(R+.03)*math.cos(t), h/2-.03, h/2+.03, .013, RED())

@part(90, 70)
def nosecone(w, h):
    # ogive with a probe tip, black roll quarter and a separation band
    R = w/2-.012; n = 40; prof = [(R*max(.02, (1-(i/n)**1.75)), .05+(h-.12)*i/n) for i in range(n+1)]; lathe([(R, 0)]+prof, WHITE()); flange(R, 0, DARK())
    V = []; F = []
    for r, z in prof[:-3]:
        for k in range(21): t = math.radians(k*2.6); V.append(((r+.003)*math.sin(t), -(r+.003)*math.cos(t), z))
    for j in range(len(prof)-4):
        for k in range(20): F.append((j*21+k, j*21+k+1, (j+1)*21+k+1, (j+1)*21+k))
    mesh('roll', V, F, BLACK()); cyl(0, 0, h-.10, h-.055, .034, STEEL(), .015); cyl(0, 0, h-.06, h, .008, STEEL(), .003); torus(.17, R*(1-((.12)/(h-.12))**1.75)+.002, .005, ALU()); panel(R, -90, 90, .055, .075, RED(), .004); text('OV', R*.93, -26, .22, .11, RED())

# ---------- payload ----------
@part(88, 90)
def capsule_mk1(w, h):
    # one-seat capsule: heat shield, shingled cone, window and hatch, parachute can on top
    R = w/2-.01; rt = .15; z0, z1 = .11, .60; SH = mat('shingle', 0x34383d, .7, .42, .35, .16, 1); lathe([(R*.80, 0), (R*.94, .02), (R, .06), (R, .085)], mat('shield', 0x5a4030, 0, .8, .4, .25)); lathe([(R, .085), (R, .11), (R-.012, .115)], STEEL())
    lathe([(R-.012, z0), (rt+.05, z1)], SH, ribs=56, amp=.008); rz = lambda z: R-.012+(rt+.05-R+.012)*(z-z0)/(z1-z0)
    for z in (.20, .30, .40, .50): torus(z, rz(z)+.003, .005, IRON())
    lathe([(rt+.05, z1), (rt+.02, z1+.025), (rt, z1+.03), (rt, .80), (rt-.03, .815)], SH, ribs=30, amp=.006, flute=(z1+.03, .80)); lathe([(rt-.03, .815), (.075, .83), (.07, h-.01), (0, h)], WHITE()); torus(.815, rt-.02, .010, STEEL()); torus(h-.03, .072, .007, RED())
    sl = math.atan2(R-rt-.06, z1-z0)
    def oncone(a, z, s, m, bev=.01, out=0.):
        t = math.radians(a); q = rz(z)+out; o = box((q*math.sin(t), -q*math.cos(t), z), s, m, bev, t); o.rotation_euler[0] = -sl; return o
    oncone(0, .40, (.17, .03, .15), STEEL(), .03); oncone(0, .40, (.13, .042, .11), GLASS(), .025); oncone(-42, .30, (.17, .02, .24), DARK(), .02); oncone(-42, .30, (.13, .03, .20), SH, .02); oncone(-42, .30, (.03, .05, .02), YELLOW(), .004)
    for a in (30, 40): oncone(a, .23, (.045, .03, .045), IRON(), .01)
    oncone(38, .42, (.09, .012, .07), WHITE(), .004); text('OV-1', rz(.19)+.02, 0, .19, .07, WHITE())
    for a in (-60, 0, 60): t = math.radians(a); onwall(R, a, .08, (.05, .02, .07), STEEL())

@part(70, 44)
def probe_core(w, h):
    # guidance section: gold-wrapped equipment ring between two plates, instrument boxes, antennas and a star tracker
    R = w/2-.03; cyl(0, 0, 0, .035, R+.018, ALU(), n=96); cyl(0, 0, h-.035, h, R+.018, ALU(), n=96); lathe([(R-.05, .035), (R-.05, h-.035)], GOLD(), ribs=20, amp=.012)
    for a, s, m in ((-62, (.11, .06, .22), WHITE()), (-34, (.13, .07, .26), BLACK()), (32, (.14, .06, .20), WHITE()), (60, (.10, .06, .26), DARK())): onwall(R-.05, a, h/2, s, m, .012)
    cyl(0, -R, .12, .30, .001, DARK()); ob = cyl(0, 0, 0, .09, .085, DARK(), .10); ob.rotation_euler = (math.pi/2, 0, 0); ob.location = (0, -R+.06, h/2); ob = cyl(0, 0, 0, .012, .072, GLASS()); ob.rotation_euler = (math.pi/2, 0, 0); ob.location = (0, -R-.022, h/2); t = torus(0, .085, .010, STEEL()); t.rotation_euler = (math.pi/2, 0, 0); t.location = (0, -R-.028, h/2)
    bolts(.018, R+.018, 30, .008, STEEL(), .012); bolts(h-.018, R+.018, 30, .008, STEEL(), .012)
    for s in (-1, 1): rod((s*(R-.02), -.05, .10), (s*(R+.035), -.06, .33), .006, STEEL()); [rod((s*R*.62, -R*.72, .035), (s*R*.62, -R*.72, h-.035), .010, ALU())]
    pipe([(-.12, -R+.0, .10), (-.05, -R-.02, .075), (.05, -R-.02, .075), (.13, -R, .11)], .007, RED()); pipe([(-.1, -R+.0, .34), (0, -R-.02, .37), (.12, -R, .33)], .007, RUBBER())

# ---------- solids ----------
def nozzle(z0, z1, rt, re): lathe([(re, z0), (re*.92, z0+(z1-z0)*.3), (rt*1.2, z0+(z1-z0)*.8), (rt, z1)], CARBON()); torus(z0+.008, re-.003, .009, STEEL())
@part(80, 80)
def stage_solid_scout(w, h):
    # complete solid stage: wound motor case, igniter ring, short nozzle inside a flared skirt
    R = w/2-.012; lathe([(R, .14), (R, h-.10)], mat('wound', 0x8c6f3c, 0, .4, .4, .16, 1, coat=.4)); lathe([(R*.99, h-.11), (R*.99, h)], WHITE()); lathe([(R, 0), (R*.985, .15)], WHITE()); flange(R, h, DARK(), -1); flange(R, 0, DARK())
    for i in range(12): torus(.17+i*.044, R, .0035, mat('wind', 0x6d5429, 0, .5, .3, .1))
    torus(.145, R+.002, .009, STEEL()); torus(h-.105, R+.002, .009, STEEL()); raceway(R, 48, .05, h-.05, WHITE(), .035); panel(R, -90, 90, .055, .115, RED(), .004); text('SCOUT', R, -8, .425, .13, WHITE()); text('SOLID MOTOR', R, -8, .33, .045, WHITE()); [onwall(R, a, .085, (.05, .03, .05), DARK()) for a in (-50, -10, 26)]

@part(28, 100)
def booster_solid(w, h):
    # Castor strap-on: slim case, canted nozzle, small fins, pointed cap
    R = w/2-.026; lathe([(R, .13), (R, .80)], WHITE()); n = 20; lathe([(R*max(.03, 1-(i/n)**1.7), .80+.195*i/n) for i in range(n+1)], RED()); lathe([(R*1.12, .10), (R, .15)], DARK()); nozzle(0, .11, .04, R*.92)
    for z in (.15, .47, .80): torus(z, R, .006, STEEL())
    panel(R, -90, 90, .70, .73, RED(), .003); raceway(R, 40, .17, .78, GREY(), .018)
    for s in (-1, 1): mesh('fin', [(s*R*.9, y, z) for y in (-.006, .006) for z in (.33, .12)]+[(s*w*.52, y, z) for y in (-.006, .006) for z in (.14, .055)], [(0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5), (4, 5, 7, 6)], GREY(), False)
    for z in (.24, .68): onwall(R, 0, z, (.05, .02, .03), STEEL())
    text('CASTOR', R, -8, .50, .062, BLACK(), True)

@part(42, 140)
def booster_srb(w, h):
    # segmented booster: four field joints with pins, aft skirt, blunt nose with separation motors
    R = w/2-.016; lathe([(R, .20), (R, 1.17)], WHITE()); n = 22; lathe([(R*max(.10, math.cos(i/n*math.pi/2)**.75), 1.17+.225*i/n) for i in range(n+1)], WHITE()); lathe([(R*1.06, .055), (R*1.06, .08), (R, .22)], DARK()); nozzle(0, .09, .06, R*.86)
    for z in (.42, .62, .82, 1.02): lathe([(R, z-.018), (R+.008, z-.016), (R+.008, z+.016), (R, z+.018)], STEEL()); bolts(z, R+.008, 34, .006, IRON(), .010)
    torus(1.17, R, .008, STEEL()); raceway(R, 42, .24, 1.15, GREY(), .026); panel(R, -90, 90, 1.085, 1.12, BLACK(), .003); panel(R, -90, 90, .25, .27, RED(), .003)
    [ball((x, -R*.72, 1.235), .016, IRON()) for x in (-.05, 0, .05)]; [onwall(R, 0, z, (.07, .02, .035), STEEL()) for z in (.33, 1.055)]; text('ORBITAL', R, -8, .72, .135, RED(), True)

# Secondary hardware for the bench. Everything here bakes into the original RGBA rectangle.
PLATE = {'engine_'+k: v for k, v in dict(redstone='A-7', gamma2='GAMMA 2', gamma8='GAMMA 8', rd107='RD-107', rd0110='RD-0110', rd119='RD-119', rd253='RD-253', nk33='NK-33', rd180='RD-180', merlin1d='MERLIN', rs25='RS-25', rs68='RS-68', rl10b2='RL10B', ma3='LR105', lr79='LR89', methalox='RAPTOR').items()}
def fittings(pid, w, h):
    R = w/2
    if pid.startswith('engine_'):
        # Articulated gimbal actuators and flexible return lines, in front of the head.
        for s in (-1, 1):
            def point(x,z): return (s*x*R,-.53*R,z*h)
            rod(point(.73,.92),point(.46,.61),R*.026, STEEL())
            rod(point(.73,.92),point(.56,.73),R*.046, DARK())
            for x,z in ((.73,.92),(.46,.61)):
                ball(point(x,z),R*.054,ALU())
            pipe([point(.4,.94),point(.62,.89),point(.71,.74),point(.59,.60),point(.46,.61)],R*.014,COPPER())
        onwall(.53*R,0,.84*h,(.31*R,.04*R,.105*h),IRON())
        text(PLATE.get(pid, pid[7:].split('_')[0].upper()),.58*R,0,.84*h,min(.073*R,.38*R/len(pid[7:])),WHITE())
    elif pid.startswith('tank_') or pid.startswith('booster_') or pid=='stage_solid_scout':
        r=R-({'booster_solid':.026,'booster_srb':.016}.get(pid,.012))
        for z in (.31*h,.69*h):
            onwall(r,-42,z,(.22*r,.032*r,.17*r),DARK(),.003)
            onwall(r,-42,z,(.19*r,.042*r,.14*r),ALU(),.003)
            for i in range(3): onwall(r,-42,z+(i-1)*.032*r,(.135*r,.05*r,.014*r),BLACK(),.001)
        for a in (-22,-17):
            panel(r,a,a+3,.735*h,.768*h,BLACK(),.009)
    elif pid.startswith('adapter_') or pid=='decoupler':
        for a in (-50,0,50):
            onwall(R-.012,a,.105*h,(.14*R,.027,.2*h),STEEL(),.004)
            onwall(R-.012,a,.105*h,(.08*R,.031,.096*h),RED(),.002)
    elif pid=='probe_core':
        for i in range(6): onwall(R,-12+i*5,h*.52,(.012,.028,h*.43),ALU(),.002)
    elif pid=='capsule_mk1':
        for a in (-36,36): onwall(R,a,.075,(.06,.035,.028),BLACK(),.005)
    elif pid=='nosecone':
        for a in (-30,30): onwall(R-.01,a,.09,(.055,.016,.055),STEEL(),.003)
