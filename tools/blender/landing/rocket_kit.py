"""The parts for the outside of a rocket (OV-B2). blender -b --factory-startup -P rocket_kit.py -- <out folder>
Needs lander.py and lander_kit.py beside it: the materials, the modelling helpers, the packer and the pictures are theirs.
Every part is modelled for a stage ONE unit across (hull radius .5), from the point where it is fixed: x out of the hull, y along it, z up. The game scales it."""
import os, sys, math
KIT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lander_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
# Keep the broad silhouette, spend small bevels on mount and service details.
def fin(root, tip, span, drop, thick, mat, z0=0, edge='black', bev=.004):
    """root and tip chords; the tip's lower corner is `drop` below the root's; the root's middle is at z0"""
    lo, hi = z0-root/2, z0+root/2; t = thick/2
    for z in (lo+.10*root,hi-.13*root):
        rod((.018,-1.6*t,z),(.018,1.6*t,z),.014,edge,8)
    for sign in (-1,1):
        rod((.026,sign*t,hi-.055),(span*.96,sign*t*.55,lo-drop+tip-.04),.006,edge,5)
    hull([(-.03, s*t, z) for s in (-1, 1) for z in (lo, hi)]+[(span, s*t*.55, z) for s in (-1, 1) for z in (lo-drop, lo-drop+tip)], mat, bev)
    hull([(-.02, s*t*2.6, z) for s in (-1, 1) for z in (lo+.02, hi-.02)]+[(.035, s*t*1.1, z) for s in (-1, 1) for z in (lo+.03, hi-.05)], edge, bev)
def bottle(c, r, h, mat, n=28, nose=.6): # an upright tank, round at both ends
    k = r*nose; lathe([(0, -h/2)]+[(r*math.sin(a), -h/2+k*(1-math.cos(a))) for a in [math.pi/2*i/6 for i in range(1, 7)]]+[(r*math.sin(a), h/2-k*(1-math.cos(a))) for a in [math.pi/2*i/6 for i in range(6, 0, -1)]]+[(0, h/2)], c, (0, 0, 1), mat, n)
def motor(c, d, r, h, mat): # a small solid motor firing along d
    d = V(d).normalized(); lathe([(0, -h/2), (r*.6, -h/2), (r, -h/2+r*.6), (r, h/2-r*.5), (r*.5, h/2), (0, h/2)], c, d, mat, 18); lathe([(r*.4, h/2-.004), (r*.9, h/2+r*1.5), (r*.8, h/2+r*1.5), (r*.3, h/2)], c, d, 'nozzle', 18)
part('fin_plate'); fin(.62, .46, .42, 0, .022, 'grey', edge='silver')
part('fin_swept'); fin(1.0, .5, .56, .1, .05, 'white'); box((.565, 0, -.36), (.03, .05, .46), 'black', bev=.006)
part('fin_delta'); fin(1.5, .16, .82, .06, .045, 'white'); hull([(.30, s*.024, z) for s in (-1, 1) for z in (-.79, -.70)]+[(.80, s*.014, z) for s in (-1, 1) for z in (-.81, -.74)], 'black', .003)
part('fin_wedge'); hull([(-.03, s*.055, -.4) for s in (-1, 1)]+[(-.03, 0, .42), (.46, 0, .16)]+[(.46, s*.05, -.42) for s in (-1, 1)], 'silver', .004); box((.0, 0, -.02), (.05, .15, .7), 'black', bev=.01)
part('fin_grid'); box((.05, 0, 0), (.12, .2, .16), 'grey', bev=.015); rod((.08, 0, 0), (.16, 0, 0), .035, 'silver')
for s in (-1, 1): box((.40, s*.24, 0), (.48, .018, .09), 'silver', bev=.003)
for x in (.16, .64): box((x, 0, 0), (.018, .5, .09), 'silver', bev=.003)
for i in range(1, 6): box((.16+.08*i, 0, 0), (.008, .48, .08), 'grey', bev=0); box((.40, -.24+.08*i, 0), (.48, .008, .08), 'grey', bev=0)
part('fin_move'); fin(.86, .52, .50, .04, .045, 'white', z0=.06); hull([(.03, s*.018, z) for s in (-1, 1) for z in (-.56, -.40)]+[(.49, s*.012, z) for s in (-1, 1) for z in (-.60, -.44)], 'amber', .004); rod((.02, 0, -.385), (.49, 0, -.425), .016, 'silver', 10); box((.02, .05, -.30), (.08, .06, .16), 'grey', bev=.01)
part('canard'); lathe([(0, 0), (.09, 0), (.08, .03), (0, .04)], (0, 0, 0), (1, 0, 0), 'black', 22); hull([(.03, s*.018, z) for s in (-1, 1) for z in (-.14, .14)]+[(.34, s*.010, z) for s in (-1, 1) for z in (-.18, -.02)], 'amber', .004)
# --- steering ---
part('vernier'); hull([(-.02, s*.12, z) for s in (-1, 1) for z in (-.20, .30)]+[(.15, s*.08, z) for s in (-1, 1) for z in (-.20, .08)], 'white', .02); ball((.10, 0, -.22), .055, 'silver', n=16); lathe([(.028, 0), (.04, .06), (.075, .19), (.068, .19), (.02, .05)], (.10, 0, -.24), (.12, 0, -1), 'nozzle', 22); rod((.05, .07, -.16), (.09, .03, -.30), .012, 'silver', 6)
part('gas_jets'); box((.05, 0, 0), (.11, .17, .2), 'white', bev=.018)
for d in ((.1, 0, 1), (.1, 0, -1), (.1, 1, 0), (.1, -1, 0)): v = V(d).normalized(); lathe([(.012, 0), (.018, .03), (.034, .085), (.03, .085), (.01, .03)], V((.075, 0, 0))+v*(.075 if d[1] else .09), d, 'nozzle', 14)
part('spin_motor'); motor((.08, 0, 0), (.22, 1, 0), .05, .3, 'amber'); box((.02, 0, 0), (.06, .16, .07), 'grey', bev=.008)
# --- tanks: the shell stands .22 out, .2 in radius. The brace is made for it ---
def mounts(zs, x=.22): [(rod((-.02, s*.12, z), (x*.7, s*.09, z), .018, 'silver', 8)) for z in zs for s in (-1, 1)]
part('tank_small'); bottle((.23, 0, 0), .20, .9, 'white', 30); [lathe([(.2, -.018), (.21, 0), (.2, .018)], (.23, 0, z), (0, 0, 1), 'black', 30) for z in (-.22, .22)]; mounts((-.22, .22)); rod((-.01, .07, -.34), (.17, .05, -.42), .02, 'silver', 8)
part('tank_long'); bottle((.23, 0, 0), .20, 2.0, 'white', 30, .9); [lathe([(.2, -.02), (.21, 0), (.2, .02)], (.23, 0, z), (0, 0, 1), 'black', 30) for z in (-.66, 0, .66)]; mounts((-.66, 0, .66)); rod((-.01, .07, -.82), (.17, .05, -.92), .022, 'silver', 8); lathe([(.2005, .50), (.2035, .50), (.2035, .58), (.2005, .58)], (.23, 0, 0), (0, 0, 1), 'amber', 30)
part('tank_ball'); ball((.25, 0, 0), .22, 'foil', n=30); lathe([(.222, -.02), (.232, 0), (.222, .02)], (.25, 0, 0), (0, 0, 1), 'silver', 30); mounts((-.1, .1), .16)
part('brace'); lathe([(.206, -.035), (.222, -.035), (.222, .035), (.206, .035)], (.23, 0, 0), (0, 0, 1), 'silver', 32)
for s in (-1, 1): rod((-.02, s*.30, 0), (.17, s*.215, 0), .02, 'silver', 8); rod((-.02, s*.26, -.24), (.18, s*.21, -.01), .015, 'silver', 8); ball((.0, s*.29, 0), .035, 'black', n=12)
part('rib'); hull([(-.01, s*.03, z) for s in (-1, 1) for z in (-.70, .70)]+[(.035, s*.014, z) for s in (-1, 1) for z in (-.66, .66)], 'silver', .004); [box((.005, 0, z), (.03, .10, .05), 'grey', bev=.005) for z in (-.6, -.3, 0, .3, .6)]
# --- coming apart ---
part('spring'); lathe([(0, -.13), (.05, -.13), (.05, .06), (.035, .08), (0, .08)], (.05, 0, 0), (0, 0, 1), 'grey', 20); rod((.05, 0, .07), (.05, 0, .19), .018, 'silver'); lathe([(0, 0), (.035, 0), (.035, .02), (0, .02)], (.05, 0, .19), (0, 0, 1), 'silver', 18); box((.01, 0, -.02), (.05, .13, .08), 'silver', bev=.008)
for i in range(5): lathe([(.024, -.008), (.032, 0), (.024, .008)], (.05, 0, .085+.02*i), (0, 0, 1), 'black', 16)
part('retro'); motor((.085, 0, 0), (.30, 0, 1), .055, .36, 'white'); hull([(-.02, s*.07, z) for s in (-1, 1) for z in (-.24, .14)]+[(.07, s*.045, z) for s in (-1, 1) for z in (-.15, .05)], 'grey', .012)
part('ullage'); motor((.085, 0, 0), (.16, 0, -1), .06, .40, 'white'); lathe([(.06, 0), (.045, .06), (.02, .11), (0, .12)], (.052, 0, .185), (-.16, 0, 1), 'amber', 18); box((.015, 0, 0), (.06, .13, .16), 'grey', bev=.01)
part('shroud'); hull([(-.03, .26*math.sin(a), .55) for a in (-.2, .2)]+[(max(-.03, .24*math.cos(a)-.02), .24*math.sin(a), -.45) for a in [math.radians(18*i) for i in range(-5, 6)]]+[(max(-.03, .24*math.cos(a)-.02), .24*math.sin(a), -.25) for a in [math.radians(18*i) for i in range(-5, 6)]], 'white', .01); lathe([(.225, -.02), (.236, -.02), (.236, .02), (.225, .02)], (-.02, 0, -.40), (0, 0, 1), 'black', 40)
# --- watching ---
part('recorder'); box((.05, 0, 0), (.12, .24, .30), 'grey', bev=.015); [box((.115, y, .02), (.012, .05, .2), 'silver', bev=.003) for y in (-.07, 0, .07)]; rod((.05, .08, .14), (-.01, .08, .27), .015, 'black', 8); rod((.05, -.08, .14), (-.01, -.08, .27), .015, 'black', 8); ball((.115, 0, -.11), .02, 'amber', n=10)
part('camera'); hull([(-.02, s*.06, z) for s in (-1, 1) for z in (-.12, .22)]+[(.11, s*.045, z) for s in (-1, 1) for z in (-.12, .06)], 'white', .015); lathe([(0, 0), (.04, 0), (.046, .05), (.038, .05), (.036, .01), (0, .01)], (.06, 0, -.12), (.12, 0, -1), 'black', 18); lathe([(0, 0), (.034, 0), (.034, .006), (0, .006)], (.066, 0, -.15), (.12, 0, -1), 'glass', 18)
part('aerial'); lathe([(0, 0), (.05, 0), (.04, .025), (0, .03)], (0, 0, 0), (1, 0, 0), 'grey', 18); rod((.02, 0, 0), (.30, 0, -.30), .010, 'silver', 8); ball((.30, 0, -.30), .016, 'amber', n=10); rod((.10, 0, -.085), (.13, .10, -.06), .006, 'silver', 6); rod((.10, 0, -.085), (.13, -.10, -.06), .006, 'silver', 6)
# --- later on (OV-B2b) ---
part('tank_drop'); bottle((.23, 0, 0), .20, 1.7, 'amber', 30, 1.3); [lathe([(.2, -.018), (.212, 0), (.2, .018)], (.23, 0, z), (0, 0, 1), 'black', 30) for z in (-.5, .5)]
for z in (-.5, .5): box((.02, 0, z), (.09, .16, .07), 'silver', bev=.012); lathe([(0, 0), (.022, 0), (.022, .1), (0, .1)], (.03, -.05, z), (0, 1, 0), 'black', 12)
part('fin_shape'); fin(1.0, .5, .56, .1, .035, 'grey', edge='grey', bev=.008); hull([(.02, s*.02, z) for s in (-1, 1) for z in (-.56, -.50)]+[(.555, s*.012, z) for s in (-1, 1) for z in (-.65, -.60)], 'amber', .003)
part('jets_smart'); hull([(-.02, s*.1, z) for s in (-1, 1) for z in (-.13, .13)]+[(.075, s*.07, z) for s in (-1, 1) for z in (-.09, .09)], 'white', .014); lathe([(0, 0), (.034, 0), (.03, .03), (.022, .03), (.02, .01), (0, .01)], (.07, 0, .035), (1, 0, .2), 'black', 20)
for d in ((0, 1, 0), (0, -1, 0), (.3, 0, -1)): lathe([(.01, 0), (.013, .02), (.026, .06), (.022, .06), (.008, .02)], (.04, d[1]*.09, -.12 if d[2] else -.05), d, 'nozzle', 16)
part('guide'); box((.045, 0, 0), (.11, .24, .28), 'silver', bev=.012); [box((.105, y, .03), (.012, .055, .17), 'black', bev=.003) for y in (-.075, 0, .075)]; [ball((.112, y, -.09), .012, 'amber', n=10) for y in (-.075, 0, .075)]; rod((.05, .13, -.08), (-.01, .13, -.16), .012, 'black', 8)
part('atom'); box((.04, 0, 0), (.1, .28, .34), 'white', bev=.02); ball((.12, 0, .02), .085, 'foil', n=24); [lathe([(0, 0), (.02, 0), (.02, .06), (0, .06)], V((.12, 0, .02))+V(d)*.075, d, 'black', 14) for d in ((0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (1, 0, 0))]
part('leg'); hull([(-.02, s*.14, z) for s in (-1, 1) for z in (-.52, -.30)]+[(-.02, s*.05, .50)]+[(.085, s*.09, -.50) for s in (-1, 1)]+[(.05, s*.04, .46) for s in (-1, 1)], 'white', .012); rod((.05, 0, -.42), (.075, 0, .30), .024, 'silver', 14); lathe([(0, 0), (.07, 0), (.06, .03), (0, .035)], (.085, 0, -.49), (1, 0, -.25), 'black', 22); [ball((.03, s*.11, -.44), .03, 'black', n=12) for s in (-1, 1)]
part('brake'); hull([(x, s*.17, z) for x in (.0, .03) for s in (-1, 1) for z in (-.20, .20)], 'white', .01); [box((.035, y, 0), (.012, .02, .36), 'black', bev=.003) for y in (-.1, 0, .1)]; [lathe([(0, 0), (.022, 0), (.022, .07), (0, .07)], (.025, y, .205), (0, 1, 0), 'silver', 12) for y in (-.16, .09)]
part('gauge'); [box((.004, 0, z), (.018, .12, .07), 'foil', bev=.003) for z in (-.18, 0, .18)]; rod((.012, .04, -.22), (.012, .04, .22), .007, 'black', 6); box((.02, -.02, .24), (.05, .1, .05), 'grey', bev=.008)
part('tile'); [hull([(x, y+dy, z+dz) for x, k in ((0, .057), (.032, .052)) for dy in (-k, k) for dz in (-k, k)], 'black', .004) for y in (-.18, -.06, .06, .18) for z in (-.24, -.12, 0, .12, .24)]
# Reuse materials already in each part so these details join existing mesh groups.
for name,z in [('tank_small',.22),('tank_long',.66),('tank_drop',.5)]:
    part(name)
    box((.427,0,0),(.021,.036,z*2.2),'black',bev=0)
    for h in (-z,z): box((.44,0,h),(.021,.076,.06),'black',bev=0)
part('tank_ball')
for i in range(8):
    a=math.pi*i/4
    box((.25+.232*math.cos(a),.232*math.sin(a),0),(.016,.043,.064),'silver',(0,0,a),0)
part('fin_grid')
for sign in (-1,1): rod((.08,sign*.056,0),(.16,sign*.22,0),.013,'silver',6)
part('fin_wedge')
for sign in (-1,1): rod((.015,sign*.055,-.36),(.43,sign*.05,-.38),.009,'black',6)
part('canard')
rod((.026,0,0),(.052,0,0),.047,'black',12)
part('brace')
for y in (-.11,.11): box((.419,y,0),(.034,.047,.092),'silver',(0,0,y*4),0)
part('rib')
for z in (-.45,0,.45): box((.035,0,z),(.012,.055,.044),'grey',bev=0)
for name,x,w,z,mat in [('recorder',.119,.18,-.11,'silver'),('guide',.11,.19,.128,'black'),('camera',.11,.07,.026,'white'),('atom',.09,.21,-.12,'black'),('gas_jets',.107,.12,0,'nozzle'),('jets_smart',.075,.108,.066,'nozzle'),('gauge',.046,.07,.24,'grey'),('brake',.036,.29,-.15,'black'),('leg',.078,.14,-.33,'white'),('vernier',.15,.11,-.12,'white')]:
    part(name)
    for i in (-1,0,1): box((x,0,z+i*.016),(.012,w,.008),mat,bev=0)
part('aerial')
rod((.035,0,-.015),(.09,0,-.075),.018,'grey',8)
part('spring')
rod((.05,0,-.087),(.05,0,-.058),.055,'black',12)
for name,x,axis,r,h,mat in [('spin_motor',.08,(.22,1,0),.05,.3,'grey'),('retro',.085,(.30,0,1),.055,.36,'grey'),('ullage',.085,(.16,0,-1),.06,.40,'grey')]:
    part(name)
    for sign in (-1,1):
        lathe([(r,-.013),(r+.005,-.009),(r+.005,.009),(r,.013)],V((x,0,0))+V(axis).normalized()*(sign*h*.29),axis,mat,12)
part('shroud')
for z in (-.43,-.39): box((.211,0,z),(.014,.12,.019),'white',bev=0)
# One chamfer suffices on fittings this small. Keep flat tile seams crisp.
for name,objects in PARTS.items():
    for obj in objects:
        for mod in obj.modifiers:
            if mod.type=='BEVEL': mod.segments=1
exec(KIT[KIT.index('# --- export with'):].replace('lander-kit.json', 'rocket-kit.json'))
