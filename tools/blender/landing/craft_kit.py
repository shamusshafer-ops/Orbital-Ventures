"""The parts for satellites and probes (OV-B3), meant for stations too. blender -b --factory-startup -P craft_kit.py -- <out folder>
Needs lander.py and lander_kit.py beside it. Real metres. A body stands on z = 0 round the z axis; its top takes parts too.
A side part has x pointing out of the body and z up, from the point where it is fixed. `_up` is the same part fixed on top, z up from the deck. `_fold` is how it rides."""
import os, sys, math
KIT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lander_kit.py')).read()
exec(KIT[:KIT.index('# --- bases, cabins and the bell')])
R_ = math.radians
def ring(r, z, w=.02, m='silver', n=36, c=(0, 0)): lathe([(r-.004, -w/2), (r+w*.55, 0), (r-.004, w/2)], (c[0], c[1], z), (0, 0, 1), m, n)
def panel(c, w, h, m='cell', back='silver', nx=3, nz=4, axis='x'): # a sheet of cells, facing x
    box(c, (.014, w, h), back, bev=.003)
    for i in range(nx):
        for j in range(nz): [box((c[0]+s*.0085, c[1]-w/2+w*(i+.5)/nx, c[2]-h/2+h*(j+.5)/nz), (.003, w/nx*.92, h/nz*.92), m, bev=0) for s in (-1, 1)]
# --- bodies ---
part('body_ball'); ball((0, 0, .29), .29, 'silver', n=40); ring(.291, .29, .02, 'grey', 40); lathe([(0, 0), (.13, 0), (.12, .04), (0, .05)], (0, 0, -.01), (0, 0, 1), 'black', 28)
for i in range(4): a = R_(45+90*i); lathe([(0, 0), (.022, 0), (.018, .03), (0, .034)], (.285*math.cos(a), .285*math.sin(a), .33), (math.cos(a), math.sin(a), .1), 'black', 14)
part('body_drum'); lathe([(0, 0), (.50, 0), (.55, .03), (.55, .77), (.50, .80), (0, .80)], (0, 0, 0), (0, 0, 1), 'silver', 40)
for z in (.05, .40, .75): ring(.55, z, .025, 'grey', 40)
lathe([(0, -.03), (.34, -.03), (.38, 0)], (0, 0, 0), (0, 0, 1), 'black', 32); lathe([(0, 0), (.44, 0), (.44, .008), (0, .008)], (0, 0, .80), (0, 0, 1), 'foil', 32)
for i in range(16): a = R_(22.5*i+11.25); [box((.552*math.cos(a), .552*math.sin(a), z), (.008, .17, .28), 'black' if (i+int(z*3)) % 4 == 0 else 'white', (0, 0, a), .002) for z in (.225, .575)]
part('body_box'); box((0, 0, .6), (1.0, 1.0, 1.2), 'foil', bev=.02)
for s in (-1, 1):
    for t in (-1, 1): rod((s*.492, t*.492, .02), (s*.492, t*.492, 1.18), .022, 'silver', 8)
    for z in (.01, 1.19): rod((s*.492, -.49, z), (s*.492, .49, z), .02, 'silver', 8); rod((-.49, s*.492, z), (.49, s*.492, z), .02, 'silver', 8)
    box((s*.503, 0, .6), (.008, .9, .02), 'amber', bev=0); box((0, s*.503, .6), (.9, .008, .02), 'amber', bev=0)
box((0, 0, 1.203), (.86, .86, .012), 'white', bev=.003); lathe([(0, -.05), (.36, -.05), (.42, 0)], (0, 0, 0), (0, 0, 1), 'black', 32)
part('body_frame'); P8 = [V((.8*math.cos(R_(45*i)), .8*math.sin(R_(45*i)), 0)) for i in range(8)]
for i in range(8):
    p, q_ = P8[i], P8[(i+1) % 8]
    for z in (.04, .75, 1.46): rod(p+V((0, 0, z)), q_+V((0, 0, z)), .02, 'silver', 8)
    rod(p+V((0, 0, .04)), p+V((0, 0, 1.46)), .022, 'silver', 8); rod(p+V((0, 0, .04)), q_+V((0, 0, .75)), .011, 'white', 6); rod(q_+V((0, 0, .75)), p+V((0, 0, 1.46)), .011, 'white', 6); rod(p*.55+V((0, 0, .75)), p+V((0, 0, .75)), .012, 'grey', 6)
lathe([(0, .06), (.40, .06), (.46, .12), (.46, 1.38), (.40, 1.44), (0, 1.44)], (0, 0, 0), (0, 0, 1), 'foil', 24); lathe([(0, 0), (.77, 0), (.77, .02), (0, .02)], (0, 0, 1.48), (0, 0, 1), 'grey', 8); lathe([(0, -.04), (.36, -.04), (.42, .05), (0, .05)], (0, 0, 0), (0, 0, 1), 'black', 32)
part('body_big'); box((0, 0, 1.2), (1.9, 1.9, 2.4), 'white', bev=.03)
for s in (-1, 1):
    for z in (.62, 1.78): box((s*.955, 0, z), (.012, 1.72, 1.08), 'foil', bev=.004); box((0, s*.955, z), (1.72, .012, 1.08), 'foil', bev=.004)
    for t in (-1, 1): rod((s*.94, t*.94, .03), (s*.94, t*.94, 2.37), .03, 'silver', 8)
box((0, 0, 2.405), (1.7, 1.7, .012), 'grey', bev=.003); lathe([(0, -.08), (.6, -.08), (.7, 0)], (0, 0, 0), (0, 0, 1), 'black', 40)
# --- power ---
part('cells'); box((.008, 0, 0), (.016, .33, .33), 'silver', bev=.002); [box((.018, -.11+.11*i, -.11+.11*j), (.004, .1, .1), 'cell', bev=0) for i in range(3) for j in range(3)]
part('wing_small'); rod((0, 0, 0), (.14, 0, 0), .02, 'silver'); rod((.14, -.02, 0), (.14, .02, 0), .03, 'black', 12)
def flat(x0, L, w, nx, ny): # a wing that lies flat: along x, faces up
    box((x0+L/2, 0, 0), (L, w, .016), 'silver', bev=.003); [box((x0+L*(i+.5)/nx, -w/2+w*(j+.5)/ny, s*.0095), (L/nx*.93, w/ny*.93, .003), 'cell', bev=0) for i in range(nx) for j in range(ny) for s in (-1, 1)]
flat(.17, .95, .42, 6, 3)
part('wing_small_fold'); rod((0, 0, 0), (.05, 0, 0), .02, 'silver'); panel((.065, 0, 0), .42, .7, nx=3, nz=5)
part('wing_big'); rod((0, 0, 0), (.24, 0, 0), .025, 'silver'); lathe([(0, -.03), (.05, -.03), (.05, .03), (0, .03)], (.05, 0, 0), (1, 0, 0), 'grey', 18)
for k in range(3): flat(.26+k*.98, .94, .72, 6, 4); (rod((.24+k*.98, -.3, 0), (.24+k*.98, .3, 0), .014, 'black', 8))
part('wing_big_fold'); rod((0, 0, 0), (.06, 0, 0), .025, 'silver'); [panel((.06+.032*k, 0, 0), .5, 1.0, nx=4, nz=6) for k in range(3)]
part('wing_roll'); lathe([(0, -.25), (.05, -.25), (.05, .25), (0, .25)], (.10, 0, 0), (0, 1, 0), 'grey', 20); rod((0, 0, 0), (.10, 0, 0), .025, 'silver'); [rod((.1, s*.22, -.01), (3.7, s*.22, -.01), .012, 'silver', 8) for s in (-1, 1)]; rod((3.7, -.27, 0), (3.7, .27, 0), .02, 'silver', 10)
for i in range(18): box((.25+.19*i, 0, .006), (.175, .46, .004), 'cell' if i % 6 else 'amber', bev=0)
part('wing_roll_fold'); rod((0, 0, 0), (.09, 0, 0), .03, 'silver'); lathe([(0, -.48), (.085, -.48), (.085, .48), (0, .48)], (.10, 0, 0), (0, 0, 1), 'cell', 24); [lathe([(0, -.012), (.1, -.012), (.1, .012), (0, .012)], (.10, 0, z), (0, 0, 1), 'silver', 24) for z in (-.48, .48)]
part('rtg'); rod((0, 0, 0), (.12, 0, 0), .035, 'silver'); lathe([(0, -.29), (.09, -.27), (.09, .27), (0, .29)], (.24, 0, 0), (0, 0, 1), 'grey', 18)
for i in range(8): a = R_(45*i); box((.24+.125*math.cos(a), .125*math.sin(a), 0), (.08, .008, .48), 'black', (0, 0, a), 0)
part('battery'); box((.08, 0, 0), (.16, .29, .23), 'grey', bev=.012); [lathe([(0, 0), (.022, 0), (.022, .02), (0, .02)], (.16, y, z), (1, 0, 0), 'silver', 12) for y in (-.09, 0, .09) for z in (-.055, .055)]
part('battery_ni'); box((.02, 0, 0), (.04, .29, .23), 'silver', bev=.006); [lathe([(0, -.1), (.036, -.1), (.036, .1), (0, .1)], (.075+.055*(i % 2)*0, -.108+.072*i, 0), (0, 0, 1), 'cell', 16) for i in range(4)]; [lathe([(0, 0), (.014, 0), (.014, .015), (0, .015)], (.075, -.108+.072*i, .1), (0, 0, 1), 'silver', 10) for i in range(4)]
part('battery_li'); box((.06, 0, 0), (.12, .29, .22), 'white', bev=.018); box((.122, 0, 0), (.006, .2, .03), 'amber', bev=0); rod((.05, .1, .11), (.02, .1, .15), .012, 'black', 8)
# --- instruments. The lens looks out ---
def tube(c, d, r, L, m, glass=True): lathe([(0, 0), (r, 0), (r, L), (r*.86, L), (r*.84, L*.55), (0, L*.55)], c, d, m, 26); (glass and lathe([(0, L*.6), (r*.84, L*.6)], c, d, 'glass', 26))
part('beacon'); lathe([(0, 0), (.07, 0), (.07, .05), (.05, .08), (0, .085)], (0, 0, 0), (1, 0, 0), 'amber', 22); lathe([(0, .08), (.012, .08), (.008, .11), (0, .11)], (0, 0, 0), (1, 0, 0), 'black', 10)
part('cam_tv'); box((.05, 0, 0), (.10, .22, .22), 'grey', bev=.012); tube((.10, 0, 0), (1, 0, 0), .065, .10, 'black')
part('cam_scan'); box((.07, 0, 0), (.14, .32, .28), 'white', bev=.015); lathe([(0, -.13), (.075, -.13), (.075, .13), (0, .13)], (.15, 0, .02), (0, 1, 0), 'black', 24); box((.215, 0, .02), (.02, .16, .07), 'glass', bev=.004); [box((.145, y, -.105), (.012, .1, .03), 'foil', bev=0) for y in (-.08, .08)]
part('cam_map'); box((.08, 0, 0), (.16, .38, .42), 'grey', bev=.02); tube((.16, 0, .06), (1, 0, 0), .12, .14, 'black'); [tube((.16, y, -.13), (1, 0, 0), .045, .09, 'black') for y in (-.11, .11)]
part('cam_film'); lathe([(0, 0), (.24, 0), (.24, .26), (.17, .34), (.15, .42), (.13, .42), (.12, .3), (0, .3)], (0, 0, .03), (1, 0, 0), 'white', 30); lathe([(0, .31), (.12, .31)], (0, 0, .03), (1, 0, 0), 'glass', 26); [lathe([(0, -.05), (.10, -.05), (.10, .05), (0, .05)], (.13, y, -.2), (0, 1, 0), 'black', 22) for y in (-.12, .12)]; ball((.16, 0, .27), .1, 'foil', n=20)
part('scope_up'); lathe([(0, 0), (.36, 0), (.36, .12), (.34, .16), (.34, 1.3), (.31, 1.3), (.31, .4), (0, .4)], (0, 0, 0), (0, 0, 1), 'white', 40); lathe([(0, .5), (.31, .5)], (0, 0, 0), (0, 0, 1), 'glass', 40); [ring(.34, z, .03, 'black', 40) for z in (.45, .85, 1.28)]; lathe([(0, 0), (.33, 0), (.33, .012), (0, .012)], (-.42, 0, 1.36), (.75, 0, .65), 'silver', 32); rod((-.34, 0, 1.2), (-.42, 0, 1.36), .02, 'black', 8)
[box((.35*math.cos(R_(a)), .35*math.sin(R_(a)), .3), (.03, .16, .24), 'foil', (0, 0, R_(a)), .005) for a in (45, 135, 225, 315)]
part('radar'); rod((0, 0, 0), (.08, 0, 0), .04, 'silver'); box((.10, 0, 0), (.03, .68, .98), 'grey', bev=.006); [box((.119, -.255+.17*i, -.40+.2*j), (.008, .15, .18), 'white', bev=.002) for i in range(4) for j in range(5)]
part('heat_eye'); box((.07, 0, 0), (.14, .4, .4), 'white', bev=.018); tube((.14, 0, 0), (1, 0, 0), .15, .22, 'foil'); lathe([(0, -.13), (.03, -.13), (.03, .13), (0, .13)], (.18, .17, 0), (0, 0, 1), 'silver', 14)
part('heat_wide_up'); lathe([(0, 0), (.4, 0), (.4, .1), (.27, .16), (.27, .5), (.42, .86), (.40, .86), (.25, .5), (0, .5)], (0, 0, 0), (0, 0, 1), 'grey', 40); lathe([(0, .55), (.26, .55)], (0, 0, 0), (0, 0, 1), 'glass', 40); [box((.33*math.cos(R_(a)), .33*math.sin(R_(a)), .27), (.1, .2, .2), 'foil', (0, 0, R_(a)), .008) for a in (0, 90, 180, 270)]
part('relay'); box((.06, 0, 0), (.12, .28, .28), 'silver', bev=.012); lathe([(0, 0), (.03, 0), (.10, .10), (.092, .10), (.025, .01)], (.115, 0, .03), (1, 0, 0), 'white', 24); [box((.123, y, -.1), (.008, .05, .05), 'amber', bev=0) for y in (-.08, 0, .08)]
part('relay_big'); box((.05, 0, 0), (.10, .5, .6), 'grey', bev=.012); [lathe([(0, 0), (.022, 0), (.065, .13), (.058, .13), (.018, .01)], (.10, -.15+.15*i, -.2+.2*j), (1, 0, 0), 'white', 18) for i in range(3) for j in range(3)]
part('star_scope_up'); lathe([(0, 0), (.30, 0), (.32, .1), (.32, 1.45), (.29, 1.45), (.29, .4), (0, .4)], (0, 0, 0), (0, 0, 1), 'silver', 40); lathe([(0, .5), (.29, .5)], (0, 0, 0), (0, 0, 1), 'glass', 40); [ring(.32, z, .025, 'black', 40) for z in (.12, .7, 1.44)]; lathe([(0, 0), (.32, 0), (.32, .014), (0, .014)], (-.36, 0, 1.58), (.8, 0, .6), 'white', 32); box((.34, 0, .4), (.06, .2, .3), 'grey', bev=.008)
part('counter'); lathe([(0, -.07), (.045, -.07), (.045, .07), (0, .07)], (.06, 0, 0), (0, 0, 1), 'silver', 18); lathe([(0, 0), (.036, 0)], (.06, 0, .072), (0, 0, 1), 'black', 16); box((.02, 0, 0), (.04, .13, .1), 'grey', bev=.006)
part('magnet'); lathe([(0, 0), (.05, 0), (.05, .06), (0, .06)], (0, 0, 0), (1, 0, 0), 'grey', 16); rod((0, 0, 0), (1.9, 0, 0), .012, 'silver', 8); ball((1.93, 0, 0), .055, 'foil', n=18); [box((.3+.4*i, 0, 0), (.02, .05, .05), 'black', bev=.003) for i in range(4)]
part('magnet_fold'); lathe([(0, 0), (.05, 0), (.05, .05), (0, .05)], (0, 0, 0), (1, 0, 0), 'grey', 16); [rod((.04+.02*i, -.03+.02*i, -.14), (.04+.02*i, -.03+.02*i, .14), .009, 'silver', 6) for i in range(4)]; ball((.07, 0, .14), .045, 'foil', n=16)
part('spectro'); box((.06, 0, 0), (.12, .24, .28), 'foil', bev=.012); tube((.12, 0, .05), (1, 0, 0), .055, .13, 'white'); box((.125, 0, -.09), (.012, .14, .03), 'black', bev=0)
part('cam_probe'); rod((0, 0, 0), (.09, 0, 0), .03, 'silver'); box((.14, 0, 0), (.12, .24, .2), 'white', bev=.012); tube((.2, -.06, 0), (1, 0, 0), .05, .1, 'black'); tube((.2, .065, .01), (1, 0, 0), .032, .08, 'black')
# --- radio ---
part('whip'); lathe([(0, 0), (.04, 0), (.03, .03), (0, .03)], (0, 0, 0), (1, 0, 0), 'black', 16); rod((.02, 0, 0), (.55, 0, -.62), .007, 'silver', 6, .003); rod((.02, 0, 0), (.55, 0, .62), .007, 'silver', 6, .003)
def dish_(c, d, r, m='white'):
    lathe([(0, 0), (r*.35, r*.03), (r*.7, r*.14), (r, r*.32), (r*.985, r*.345), (r*.68, r*.17), (r*.33, r*.055), (0, r*.025)], c, d, m, 40); D = V(d).normalized(); u = D.orthogonal().normalized(); w = D.cross(u); tip = V(c)+D*r*.62
    for k in range(3): a = R_(120*k); rod(V(c)+D*r*.2+(u*math.cos(a)+w*math.sin(a))*r*.75, tip, r*.013, 'silver', 6)
    lathe([(0, 0), (r*.09, 0), (r*.06, r*.12), (0, r*.12)], tip-D*r*.03, d, 'black', 16)
part('dish'); rod((0, 0, 0), (.10, 0, 0), .03, 'silver'); dish_((.10, 0, 0), (1, 0, 0), .3)
part('dish_up'); rod((0, 0, 0), (0, 0, .12), .03, 'silver'); dish_((0, 0, .12), (0, 0, 1), .3)
part('dish_big_up'); rod((0, 0, 0), (0, 0, .34), .045, 'silver'); lathe([(0, 0), (.12, 0), (.10, .08), (0, .08)], (0, 0, 0), (0, 0, 1), 'grey', 22); dish_((0, 0, .34), (0, 0, 1), 1.25, 'foil'); [rod((0, 0, .335), (1.2*math.cos(R_(20*i)), 1.2*math.sin(R_(20*i)), .34+.36), .008, 'silver', 6) for i in range(18)]
part('dish_big_up_fold'); lathe([(0, 0), (.12, 0), (.10, .08), (0, .08)], (0, 0, 0), (0, 0, 1), 'grey', 22); rod((0, 0, 0), (0, 0, .95), .045, 'silver'); [rod((.05*math.cos(R_(20*i)), .05*math.sin(R_(20*i)), .1), (.17*math.cos(R_(20*i)), .17*math.sin(R_(20*i)), .95), .018, 'foil' if i % 2 else 'silver', 6) for i in range(18)]
part('laser'); box((.05, 0, 0), (.10, .28, .28), 'white', bev=.014); ball((.17, 0, 0), .1, 'grey', n=24); tube((.17, 0, 0), (1, 0, 0), .06, .13, 'black')
# --- steering ---
part('bars'); [rod((.03, y, -.24), (.03, y, .24), .012, 'amber', 10) for y in (-.03, .03)]; [box((.018, 0, z), (.036, .11, .03), 'grey', bev=.004) for z in (-.16, .16)]
part('jets'); box((.03, 0, 0), (.06, .14, .14), 'silver', bev=.01); [lathe([(.007, 0), (.011, .02), (.022, .06), (.019, .06), (.006, .015)], V((.045, 0, 0))+V(d)*.06, d, 'nozzle', 14) for d in ((0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
part('wheels'); box((.02, 0, 0), (.04, .35, .35), 'grey', bev=.008); [lathe([(0, -.035), (.075, -.035), (.085, 0), (.075, .035), (0, .035)], (.10, y, z), d, 'silver', 26) for y, z, d in ((-.085, .08, (1, 0, 0)), (.085, .08, (1, .7, 0)), (0, -.08, (1, 0, .7)))]
part('star_eye'); box((.04, 0, 0), (.08, .16, .16), 'white', bev=.01); lathe([(.03, 0), (.045, .02), (.075, .14), (.07, .14), (.036, .02)], (.07, 0, .01), (1, 0, .45), 'black', 22); lathe([(0, .03), (.036, .03)], (.07, 0, .01), (1, 0, .45), 'glass', 18)
part('tank'); ball((.2, 0, 0), .185, 'silver', n=30); lathe([(.186, -.014), (.196, 0), (.186, .014)], (.2, 0, 0), (0, 0, 1), 'grey', 30); [rod((0, s*.13, z), (.14, s*.13, z*.8), .013, 'white', 8) for s in (-1, 1) for z in (-.12, .12)]
part('ion'); lathe([(0, 0), (.14, 0), (.15, .02), (.15, .15), (.13, .17), (.125, .15), (0, .15)], (0, 0, 0), (1, 0, 0), 'grey', 30); lathe([(0, .155), (.124, .155)], (0, 0, 0), (1, 0, 0), 'cell', 30); rod((.12, .15, .04), (.2, .13, .03), .014, 'foil', 8)
# --- care ---
part('radiator'); box((.025, 0, 0), (.018, .49, .59), 'white', bev=.004); [rod((.038, -.2+.1*i, -.27), (.038, -.2+.1*i, .27), .007, 'silver', 6) for i in range(5)]
part('heater'); box((.008, 0, 0), (.016, .23, .19), 'amber', bev=.003); [rod((.018, -.09, -.06+.04*i), (.018, .09, -.06+.04*i), .005, 'black', 6) for i in range(4)]
part('blanket'); hull([(0, s*.25, z) for s in (-1, 1) for z in (-.25, .25)]+[(.03, s*.22, z) for s in (-1, 1) for z in (-.22, .22)], 'foil', .012); [rod((.031, -.22+.11*i, -.22), (.031, .0+.055*i, .22), .003, 'amber', 5) for i in range(5)]
part('shield'); box((.025, 0, 0), (.05, .39, .39), 'grey', bev=.012); [ball((.05, s*.15, z), .012, 'silver', n=10) for s in (-1, 1) for z in (-.15, .15)]; box((.052, 0, 0), (.004, .2, .03), 'amber', bev=0)
part('spare'); box((.08, 0, 0), (.16, .29, .25), 'black', bev=.01); [box((.163, y, .0), (.008, .035, .2), 'silver', bev=0) for y in (-.09, -.03, .03, .09)]; rod((.08, .12, .125), (.02, .12, .17), .012, 'grey', 8)
exec(KIT[KIT.index('# --- export with'):].replace('lander-kit.json', 'craft-kit.json'))
