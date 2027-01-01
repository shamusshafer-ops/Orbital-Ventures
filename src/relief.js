/* ---------- OV-X7e: real ground ----------
   How high the ground is, for every place on a world with an entry in RELIEF: hills, craters, ridges, dunes, cliffs and stones, from kilometres down to a stride across. The same sum is written twice, once here for the flight and once in RELIEF_GLSL for the picture, so what is seen is what is hit. Change both or neither (test-relief.js compares them).
   Places are kilometres in the world's own frame, as the picture has them: x to its first meridian, y to its north, z to its west. Heights are metres over the smooth ball. No random numbers: everything follows from where it is.
   A world is sixteen levels: [size of a cell in km, how much, kind, x, way, w, stain].
   Kinds: 0 hills (how much: metres up and down). 1 craters (how steep; x: only the strongest share above this). 2 long lines, ridges and dunes (metres; the whole part of x is the shape: 0 one crest, 1 two crests with a trough, 2 dunes, which lie near the equator; the rest of x: 0 everywhere, more is in patches; way: across the lines; w: half their width as a share of the cell). 3 plateaus with a cliff round them (metres, less than 0 for pits; x: how high the hidden hills must be there, w: how wide the cliff). 4 hills like upturned bowls (stones too, once: now boulders.js) (how high for their size; x as for craters). 5 one ridge round the equator (metres; w: half its width in km).
   stain: how much of the second colour it carries, or of the third when it is less than 0. */
const RELIEF_CRATERS=(few,many,cut,n,from)=>Array.from({length:n||13},(_,i)=>[(from||24)*Math.pow(.47,i),.42*(i<2?few:many),1,cut||0]), reliefWay=(a,b)=>{ a*=Math.PI/180; b*=Math.PI/180; return [Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)]; };
const RELIEF={
  moon:[[9,110,0],[3.1,38,0],[1.05,11,0],...RELIEF_CRATERS(.5,.8)],
  /* worn craters, mesas, dark dunes in patches, ripples, stones */
  mars:[[31,190,0,0,0,0,.35],[8.3,55,0,0,0,0,-.25],[2.1,12,0,0,0,0,.2],[19,260,3,.66,0,.10,-.25],[24,.20,1,.2],[11.3,.20,1,.2],[5.3,.2,1,.35],[2.5,.22,1,.45],[1.17,.24,1,.5],[.41,.24,1,.6],[.047,.22,0,0,0,0,.25],[.24,5.5,2,.48,reliefWay(20,35),.5,.55],[.011,.22,2,.40,reliefWay(28,50),.5,.12],[.0137,.42,4,.88,0,0,.3],[.0062,.5,4,.74,0,0,.35],[.0028,.55,4,.62,0,0,.3]],
  /* double ridges that cross one another, broken ice, hardly a crater */
  europa:[[23,45,0,0,0,0,-.15],[6.3,14,0,0,0,0,.15],[15,150,2,1.02,reliefWay(35,20),.13,.85],[9.4,105,2,1.12,reliefWay(-48,75),.13,.8],[5.2,60,2,1.10,reliefWay(12,140),.14,.65],[2.6,30,2,1.05,reliefWay(70,-30),.15,.45],[1.2,13,2,.05,reliefWay(-20,-65),.17,.3],[.52,5.5,2,.10,reliefWay(-60,110),.2,.15],[.21,2,2,.1,reliefWay(30,-110),.24,.1],[7.7,55,3,.67,0,.05,.35],[1.4,16,3,.70,0,.06,-.2],[24,.35,1,.9],[.061,.3,0,0,0,0,-.35],[.036,.55,4,.90,0,0,-.5],[.0125,.6,4,.82,0,0,-.4],[.0045,.6,4,.7,0,0,-.3]],
  /* rows of dark dunes along the equator, worn hills, old river beds, pebbles of ice */
  titan:[[37,120,0,0,0,0,.3],[9.1,45,0,0,0,0,-.3],[2.2,11,0,0,0,0,.2],[.5,2.2,0,0,0,0,0],[15,170,3,.64,0,.16,-.5],[4.1,60,3,.68,0,.14,-.3],[2.7,95,2,2.30,[0,1,0],.42,1],[.9,16,2,2.38,[0,1,0],.42,.4],[.085,.9,2,2.30,reliefWay(65,20),.45,.12],[11,-55,2,.35,reliefWay(-25,60),.10,.45],[4.7,-22,2,.35,reliefWay(40,-35),.10,.35],[24,.28,1,.9],[.03,.10,0,0,0,0,.3],[.013,.28,4,.88],[.0057,.36,4,.74],[.0026,.42,4,.55]],
  /* plains of frost and lava with cliffs round them, pits, steep mountains, no craters */
  io:[[41,190,0,0,0,0,.15],[11,38,0,0,0,0,-.4],[2.7,8,0,0,0,0,.2],[47,1100,3,.74,0,.11,-.5],[13.3,120,3,.55,0,.035,-.5],[6.1,55,3,.58,0,.04,.4],[17,-420,3,.76,0,.05,.75],[5.7,-130,3,.80,0,.05,.6],[.7,2.4,0,0,0,0,.15],[.19,.75,0,0,0,0,-.2],[.052,.25,0,0,0,0,.2],[.014,.08,0,0,0,0,-.15],[3.3,7,2,.30,reliefWay(30,70),.3,.25],[.9,2.5,2,.35,reliefWay(-35,10),.3,.15],[.021,.4,4,.93,0,0,.4],[.0061,.5,4,.86,0,0,.3]],
  /* as the Moon, with long cliffs from when it shrank */
  mercury:[[27,170,0,0,0,0,.15],[7,42,0],[1.9,9,0],[61,650,3,.55,0,.035],...RELIEF_CRATERS(.5,.8,0,12)],
  /* lava plains in sheets, wrinkles, broken highlands, low round volcanoes, slabs of rock underfoot */
  venus:[[33,260,0,0,0,0,.3],[8.1,60,0,0,0,0,-.3],[2,9,0,0,0,0,.2],[12,45,3,.5,0,.05,.35],[4.3,17,3,.55,0,.06,-.3],[11,65,2,.10,reliefWay(35,50),.12,-.2],[3.1,48,2,.52,reliefWay(-20,20),.4,-.25],[2.4,40,2,.52,reliefWay(50,110),.4,-.2],[8.7,.16,4,.72,0,0,.2],[24,.5,1,.94],[.41,1.4,0,0,0,0,.2],[.058,.22,0,0,0,0,-.2],[.021,.24,3,.48,0,.07,.25],[.0067,.09,3,.46,0,.09,.25],[.012,.25,4,.9],[.0045,.35,4,.75]],
  /* craters, and here and there a crust of white salt */
  belt:[[19,130,0,0,0,0,.2],[5.2,34,0],[1.6,8,0],[9.7,35,3,.80,0,.05,-.95],...RELIEF_CRATERS(.45,.7,0,12)],
  /* nitrogen ice in smooth fields, mountains of water ice, pits, blades, a dark red crust */
  pluto:[[37,150,0,0,0,0,.75],[9.4,36,0,0,0,0,-.5],[2.3,7,0,0,0,0,.2],[14,950,3,.74,0,.10,-.4],[5.3,300,3,.76,0,.12,-.3],[21,-70,3,.55,0,.05,-.6],[.43,-10,3,.66,0,.12,.1],[.16,-3.5,3,.66,0,.12,.1],[2.9,110,2,.58,reliefWay(30,20),.42,.3],[.37,2.6,2,.45,reliefWay(-25,60),.45,.3],[24,.4,1,.5],[11.3,.4,1,.6],[5.3,.4,1,.7],[.061,.25,0,0,0,0,-.25],[.013,.4,4,.9,0,0,-.4],[.0047,.5,4,.8,0,0,-.3]],
  /* old dark ground cut by bands of pale grooves */
  ganymede:[[31,130,0,0,0,0,.5],[8.7,34,0,0,0,0,.2],[.061,.3,0,0,0,0,.25],[1.9,85,2,.50,reliefWay(20,40),.42,-.45],[.83,34,2,.50,reliefWay(24,46),.42,-.3],[2.3,80,2,.55,reliefWay(-48,100),.42,-.45],[.95,30,2,.55,reliefWay(-44,108),.42,-.3],...RELIEF_CRATERS(.4,.6,.1,9,8.6)],
  /* craters upon craters, worn down to pale knobs in dark dust */
  callisto:[[29,120,0,0,0,0,.2],[7.7,32,0],[2,7,0],...RELIEF_CRATERS(.4,.55,.1,10),[1.1,.16,4,.82,0,0,-.8],[.21,.24,4,.82,0,0,-.8],[.043,.3,4,.84,0,0,-.7]],
  rhea:[[23,140,0,0,0,0,-.2],[6.1,38,0],[1.7,8,0],...RELIEF_CRATERS(.5,.75)],
  /* half coal, half snow, and a ridge along its equator (lower here than the real one) */
  iapetus:[[43,150,0,0,0,0,.25],[8.3,40,0,0,0,0,.4],[2.1,9,0,0,0,0,.3],[1,1150,5,0,0,9],...RELIEF_CRATERS(.5,.7,0,12)],
  /* craters, and canyons that go on for hundreds of km */
  titania:[[25,130,0,0,0,0,.2],[6.7,34,0],[1.8,7,0],[31,-850,2,.50,reliefWay(35,-20),.11,-.3],[9.1,-230,2,.52,reliefWay(-30,55),.12,-.25],...RELIEF_CRATERS(.45,.6,.1,11)],
  oberon:[[25,150,0,0,0,0,.2],[6.7,38,0],[1.8,8,0],[13,-35,3,.72,0,.07,.8],[37,-600,2,.60,reliefWay(20,70),.10,-.2],...RELIEF_CRATERS(.45,.65,0,11)],
  /* skin like a melon, double ridges, dark streaks of soot, frost */
  triton:[[33,110,0,0,0,0,.3],[13,190,3,.42,0,.35,-.35],[5.9,95,3,.42,0,.35,-.25],[17,150,2,1.10,reliefWay(40,10),.13,.2],[10.7,95,2,1.20,reliefWay(-35,95),.14,.15],[1.7,6,0,0,0,0,.2],[7.9,2,2,.55,reliefWay(15,-60),.42,.8],[.31,1.3,0,0,0,0,-.2],[.071,.3,0,0,0,0,-.2],[.019,.09,0,0,0,0,.15],[24,.3,1,.85],[5.3,.35,1,.9],[2.7,12,2,.3,reliefWay(60,40),.3,.1],[.9,4,2,.3,reliefWay(-10,-20),.3,.1],[.013,.35,4,.93],[.0049,.45,4,.86]],
  /* a chasm round its middle, cracked plains, single mountains */
  charon:[[27,140,0,0,0,0,.3],[7.3,36,0],[.061,.3,0,0,0,0,.25],[41,-950,2,.45,reliefWay(65,25),.09,-.2],[7.7,-110,2,.35,reliefWay(-25,80),.09,-.15],[3.4,-40,2,.40,reliefWay(20,-50),.10,-.1],[29,.10,4,.88],...RELIEF_CRATERS(.4,.5,.2,9,8.6)]};
for(const L of Object.values(RELIEF)) for(const l of L) if(l[2]===4&&l[0]<.05) l[1]=l[6]=0; /* loose stones are those of boulders.js, which took the place of these */
/* What a world is painted with: the ground (and how much of it lies over the photograph, where there is one), the second colour and the third. */
const RELIEF_PAINT={moon:null,mars:[[.72,.49,.33],.55,[.36,.27,.22],[.86,.67,.49]],europa:[[.84,.81,.75],1,[.52,.34,.23],[.95,.96,.97]],titan:[[.60,.41,.20],1,[.27,.17,.09],[.77,.57,.32]],io:[[.94,.88,.56],1,[.60,.33,.13],[.95,.94,.86]],
  mercury:[[.47,.44,.41],.45,[.34,.31,.29],[.68,.65,.60]],venus:[[.66,.48,.28],1,[.38,.26,.15],[.78,.60,.37]],belt:[[.44,.44,.45],1,[.32,.32,.33],[.93,.94,.95]],pluto:[[.78,.66,.52],.22,[.38,.20,.13],[.94,.91,.85]],ganymede:[[.56,.52,.47],1,[.34,.30,.27],[.76,.74,.71]],callisto:[[.36,.32,.28],1,[.25,.22,.19],[.72,.70,.67]],rhea:[[.72,.71,.69],1,[.55,.53,.51],[.90,.90,.89]],iapetus:[[.50,.45,.40],1,[.16,.12,.09],[.90,.88,.84]],titania:[[.60,.57,.55],1,[.45,.42,.40],[.80,.78,.77]],oberon:[[.53,.48,.46],1,[.25,.19,.17],[.72,.69,.67]],triton:[[.80,.76,.74],1,[.42,.37,.35],[.93,.90,.90]],charon:[[.56,.54,.52],.22,[.42,.36,.32],[.72,.71,.70]]};
/* What shows from far off, in colour alone: [blots as large as countries, long lines, one dark half and the way it faces]. No photograph: made to resemble what the probes saw. */
const RELIEF_FACE={io:[1.1,0],europa:[.4,.95],titan:[.6,0],venus:[.4,0],ganymede:[1.2,.25],callisto:[.4,0],triton:[.6,.15],titania:[.3,.15],oberon:[.4,0],rhea:[.35,.2],iapetus:[.5,0,1.5,[0,0,1]],belt:[.25,0]};
const RELIEF_TOP=1900, RELIEF_OFF=i=>i<3?1.7+3.17*i:(i-3)*7.31; // m: nothing stands higher; km by which each level is shifted
const groundRough=b=>!!RELIEF[b];
/* With a measured map (maps.js) the invented hills and craters that the map would show give way to it; their colours stay, but on Pluto and Charon. Round a named place the map is sharper, and more of them go. Without one, everything is invented. */
const _reliefKept={}; function reliefLevels(b){ const M=mapOf(b); if(!M) return RELIEF[b]; return _reliefKept[b]||(_reliefKept[b]=RELIEF[b].map(l=>l[0]>M.km*2?Object.assign(l.slice(),{1:0},l[6]&&RELIEF_PAINT[b]&&RELIEF_PAINT[b][1]<.3?{6:l[6]*.15}:null):l)) /* and where there is a good photograph, their colours as well */; }
const reliefCut=b=>{ const M=mapOf(b); return M?M.km/M.k*2.5:1e9; }, reliefTop=b=>{ const M=mapOf(b); return M?M.high+500:RELIEF_TOP; }; // km; m: no ground of this world is higher
/* Three numbers from 0 to 1 for a cell, in whole numbers only: a graphics card and a processor round fractions differently, and that moved hills by metres. */
const _h3=[0,0,0]; function reliefHash(x,y,z){ x=Math.imul(x,1664525)+1013904223|0; y=Math.imul(y,1664525)+1013904223|0; z=Math.imul(z,1664525)+1013904223|0; x=x+Math.imul(y,z)|0; y=y+Math.imul(z,x)|0; z=z+Math.imul(x,y)|0; x^=x>>>16; y^=y>>>16; z^=z>>>16; x=x+Math.imul(y,z)|0; y=y+Math.imul(z,x)|0; z=z+Math.imul(x,y)|0; _h3[0]=(x>>>8)/16777216; _h3[1]=(y>>>8)/16777216; _h3[2]=(z>>>8)/16777216; return _h3; }
/* A crater across its radius: a bowl, a rim at 1, level ground from 1.5 on. */
function reliefBowl(d){ if(d<.85) return -.3197+.625*d*d; if(d<1.03){ const u=d-.85; return .1319+1.0625*u-4.8958*u*u; } const u=1.5-d; return u>0?.74468*u*u:0; }
/* A line across its width, from -1 to 1. */
const reliefCrest=(t,two)=>{ const q=1-t*t; return q*q*(two?.35+4.2*t*t:1); }, reliefSoft=x=>x<=0?0:x>=1?1:x*x*(3-2*x), RELIEF_WARP=6, RELIEF_BEND=1.3; // how far apart the bends of a line are, in cells, and how far it strays
/* The hidden hills at a place counted in cells: two of them at once, 0 to 1. */
const _n2=[0,0]; function reliefHills(qx,qy,qz){ const ix=Math.floor(qx), iy=Math.floor(qy), iz=Math.floor(qz), fx=qx-ix, fy=qy-iy, fz=qz-iz, u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy), w=fz*fz*(3-2*fz); let n=0, m=0; for(let k=0;k<8;k++){ const a=k&1, c=k>>1&1, e=k>>2&1, W=(a?u:1-u)*(c?v:1-v)*(e?w:1-w), h=reliefHash(ix+a&1023,iy+c&1023,iz+e&1023); n+=W*h[0]; m+=W*h[1]; } _n2[0]=n; _n2[1]=m; return _n2; }
let _lakeF=-1e9; /* how far inside a lake the last place was: lakes.js */
function reliefAt(b,x,y,z){
  _lakeF=-1e9; if(!RELIEF[b]) return 0; const L=reliefLevels(b), map=mapOf(b); let H=0, on_=0, cut=1e9, calm=0; if(LAKES[b]){ const f=lakeIn(b,x,y,z); if(f>-LAKE_EDGE){ const [s,c]=lakeShare(f); _lakeF=f; calm=c; H=s*lakeBed(LAKES[b],f); } } if(map){ H=mapAt(b,x,y,z); on_=_tileOn; cut=reliefCut(b); } for(let i=0;i<L.length;i++){ const [s,amp_,kind,X=0,way,w]=L[i], o=RELIEF_OFF(i), amp=(s>cut?amp_*(1-on_):amp_)*(calm?lakeKeep(L[i],calm):1); if(!amp) continue;
    if(kind===0){ H+=(reliefHills((x+o)/s,(y+o)/s,(z+o)/s)[0]*2-1)*amp; continue; } if(kind===3){ H+=amp*reliefSoft((reliefHills((x+o)/s,(y+o)/s,(z+o)/s)[0]-X)/w); continue; }
    if(kind===5){ const t=y/w; if(t>-1&&t<1) H+=amp*reliefCrest(t,false); continue; }
    if(kind===2){ const S=s*RELIEF_WARP, n=reliefHills((x+o)/S,(y+o)/S,(z+o)/S), shape=Math.floor(X+1e-6), thr=X-shape; let on=thr<.01?1:reliefSoft((n[1]-thr)/.25); if(shape===2) on*=1-reliefSoft((Math.abs(y)/Math.hypot(x,y,z)-.42)/.2); if(on<=0) continue; const U=((x+o)*way[0]+(y+o)*way[1]+(z+o)*way[2])/s+RELIEF_BEND*n[0], c0=Math.floor(U); let P=0; for(let c=c0-1;c<=c0+1;c++){ const h=reliefHash(c&1023,i,77), t=(U-c-.3-.4*h[0])/(w*(.6+.8*h[1])); if(t>-1&&t<1) P+=(.4+.6*h[2])*reliefCrest(t,shape===1); } H+=amp*P*on; continue; }
    const qx=(x+o)/s, qy=(y+o)/s, qz=(z+o)/s, bx=Math.floor(qx-.5), by=Math.floor(qy-.5), bz=Math.floor(qz-.5); for(let k=0;k<8;k++){ const cx=bx+(k&1), cy=by+(k>>1&1), cz=bz+(k>>2&1), h=reliefHash(cx&1023,cy&1023,cz&1023); if(h[2]<X) continue; const r=.13+.32*h[0]*h[1], dx=qx-cx-.3-.4*h[0], dy=qy-cy-.3-.4*h[1], dz=qz-cz-.3-.4*h[2], d2=dx*dx+dy*dy+dz*dz; if(kind===4){ const e2=dx*dx*(.7+.9*h[1])+dy*dy*(.7+.9*h[0])+dz*dz*(1.6-.9*h[1]); /* longer one way than the other; a stone is blunt, a hill runs out gently */ if(e2<r*r) H+=amp*s*1000*r*(s>.1?reliefCrest(Math.sqrt(e2)/r,false):1-e2*e2/(r*r*r*r)); } else if(d2<2.25*r*r) H+=amp*s*1000*r*(.35+.65*h[2])*reliefBowl(Math.sqrt(d2)/r); } } return H;
}
/* Metres over the smooth ball: at a place {lat, lon}, or below a point p at second t. groundBed is the solid ground, the others the top of a lake where there is one. */
const groundHigh=(b,s)=>{ const h=groundBed(b,s); return LAKES[b]?lakeTop(b,h,_lakeF):h; };
function groundBed(b,s){ if(!RELIEF[b]) return 0; const k=Math.PI/180, R=groundR(b)/1000, c=Math.cos(s.lat*k)*R; return reliefAt(b,c*Math.cos(s.lon*k),Math.sin(s.lat*k)*R,-c*Math.sin(s.lon*k)); }
function groundHighAt(b,p,t){ if(!RELIEF[b]) return 0; const [X,Y,Z]=groundAxes(b,t), k=groundR(b)/1000/ocLen(p); const h=reliefAt(b,ocDot(p,X)*k,ocDot(p,Z)*k,-ocDot(p,Y)*k); return LAKES[b]?lakeTop(b,h,_lakeF):h; }
/* How high p is over the ground right below it. */
const groundOver=(b,p,t)=>{ const h=ocLen(p)-groundR(b); return h>(mapOf(b)?3e5:4e4)?h:h-groundHighAt(b,p,t); };
/* The place e metres east and n metres north of s. */
function groundPast(b,s,e,n){ const k=Math.PI/180, R=groundR(b), a=s.lat*k, o=s.lon*k, E=[-Math.sin(o),Math.cos(o),0], N=[-Math.sin(a)*Math.cos(o),-Math.sin(a)*Math.sin(o),Math.cos(a)], U=[Math.cos(a)*Math.cos(o),Math.cos(a)*Math.sin(o),Math.sin(a)], u=ocUnit(ocMix(ocMix(U,E,e/R),N,n/R)); return {lat:Math.asin(clampA(u[2],-1,1))/k,lon:Math.atan2(u[1],u[0])/k}; }
/* The lie of the land over `w` metres: {slope: degrees, up: its normal as east, north, up, rough: metres it strays from flat}. */
function groundLie(b,s,w){
  if(!RELIEF[b]) return {slope:0,up:[0,0,1],rough:0}; const r=w/2, d=r*.7071, P=[[r,0],[d,d],[0,r],[-d,d],[-r,0],[-d,-d],[0,-r],[d,-d]].map(([e,n])=>[e,n,groundHigh(b,groundPast(b,s,e,n))]), m=groundHigh(b,s), mean=P.reduce((q,p)=>q+p[2],0)/8, e=P.reduce((q,p)=>q+p[0]*p[2],0)/(4*r*r), n=P.reduce((q,p)=>q+p[1]*p[2],0)/(4*r*r); return {slope:Math.atan(Math.hypot(e,n))*180/Math.PI,up:ocUnit([-e,-n,1]),rough:P.reduce((q,p)=>Math.max(q,Math.abs(p[2]-mean-e*p[0]-n*p[1])),Math.abs(m-mean))};
}
/* East, north and up of a place, at second t, among the stars. */
function groundEast(b,s,t){ const Z=groundPole(b), u=groundDir(b,s,t); let e=ocCross(Z,u); if(ocLen(e)<1e-6) e=[1,0,0]; e=ocUnit(e); return [e,ocCross(u,e),u]; }
/* The most level spot within `far` metres: {lat, lon, slope}. A lander's feet are about `w` apart. */
function groundLevel(b,s,far,w){
  if(!RELIEF[b]) return Object.assign({slope:0},s); let best=null; const reach=w/2+.6, rocks=boulderList(b,s,far*1.2+reach+2); const look=(e,n)=>{ const q=groundPast(b,s,e,n), L=groundLie(b,q,w), c=L.slope+L.rough*30+Math.hypot(e,n)/far*1.5+boulderCost(b,q,reach,rocks)+iceCost(b,q,L.slope)+lakeCost(b,q); if(!best||c<best.c) best={c,e,n,q,slope:L.slope}; }; look(0,0); if(best.c<2) return Object.assign(best.q,{slope:best.slope}); for(let i=1;i<=5;i++) for(let j=0;j<4+3*i;j++){ const a=(j+i*.37)/(4+3*i)*2*Math.PI, r=far*i/5; look(r*Math.cos(a),r*Math.sin(a)); } for(const h of [far/10,far/25]){ const {e,n}=best; for(const [x,y] of [[h,0],[-h,0],[0,h],[0,-h]]) look(e+x,n+y); } return Object.assign(best.q,{slope:best.slope});
}

/* --- the same for the picture --- */
/* PATCH is the piece of ground under the eye. It works from its own middle, with the cell that lies there and how far into it (uB, uF; for lines also uU), because a graphics card counts too coarsely to tell a stride in 1,737 km. */
const RELIEF_GLSL=`uniform sampler2D uMap; uniform float uOn, uGain, uDot, uOver, uWarn; uniform vec3 uTint,uSun,uBase,uStain,uPale; uniform mat3 uRot; uniform vec4 uL[16], uD[16]; uniform float uS[16]; uniform float uCut; uniform vec3 uFace, uHalf; varying vec3 vP;
#ifdef PATCH
uniform vec3 uB[16], uF[16]; uniform vec2 uU[16]; varying vec3 vL;
#endif
vec3 h3(vec3 p){ uvec3 v=uvec3(ivec3(p)&1023)*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v>>8u)/16777216.; }
float bowl(float d){ if(d<.85) return -.3197+.625*d*d; if(d<1.03){ float u=d-.85; return .1319+1.0625*u-4.8958*u*u; } float u=max(1.5-d,0.); return .74468*u*u; }
float steep(float d){ return d<.85?1.25*d:d<1.03?1.0625-9.7917*(d-.85):-1.48936*max(1.5-d,0.); }
float crest(float t,bool two){ float q=1.-t*t; return q*q*(two?.35+4.2*t*t:1.); }
float crestBy(float t,bool two){ float q=1.-t*t; return two?-4.*t*q*(.35+4.2*t*t)+q*q*8.4*t:-4.*t*q; }
float soft(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float softBy(float x){ return x<=0.||x>=1.?0.:6.*x*(1.-x); }
`+MAP_GLSL+`/* Two hidden hills: the slope of each by cells in xyz and its height, 0 to 1, in w. */
void hills(vec3 q,vec3 at,out vec4 A,out vec4 B){ vec3 b=floor(q), f=q-b, u=f*f*(3.-2.*f), v=6.*f*(1.-f); A=vec4(0.); B=vec4(0.); for(int j=0;j<8;j++){ vec3 o=vec3(float(j&1),float((j>>1)&1),float((j>>2)&1)), m=mix(1.-u,u,o), d=(o*2.-1.)*v; vec4 W=vec4(d.x*m.y*m.z,m.x*d.y*m.z,m.x*m.y*d.z,m.x*m.y*m.z); vec3 h=h3(b+o+at); A+=W*h.x; B+=W*h.y; } }
`+lakeGLSL()+`/* The slope of the ground at p in xyz, or for the corners of the patch its height in km in w, without what is smaller than w can show. up: where that is. tone: how light it is. stain: which colour. */
vec4 relief(vec3 p,float w,vec3 up,inout float tone,inout float stain){ float share; vec4 g=mapped(p,w,up,share); lakeAt(vP,up); bool lk=lkIn>-${LAKE_EDGE}.; float calm=0., part=0., gone=0., was=g.w; if(lk) calm=soft((lkIn+${LAKE_EDGE}.)/${LAKE_CALM}.); for(int i=0;i<16;i++){ float s=uL[i].x, a=s>uCut?uL[i].y*(1.-share):uL[i].y; if(lk){ gone+=(g.w-was)*part; was=g.w; float c=(uL[i].z>1.5&&uL[i].z<2.5&&s>1.)||(s>1.&&s<3.)?.6:s>=3.?1.:0., k=1.-calm*c; part=c/max(k,1e-3); a*=k; } float x=uL[i].w, off=i<3?1.7+3.17*float(i):float(i-3)*7.31; int kind=int(uL[i].z+.5); vec3 at=vec3(0.), q;
 if(kind==5){ float hw=uD[i].w, t=up.y*length(vP)/hw; if(abs(t)<1.) g+=a*.001*vec4(0.,crestBy(t,false)/hw,0.,crest(t,false)); continue; }
 if(kind==4&&a==0.) continue; float k=kind==2?smoothstep(.5,.12,w/(s*uD[i].w)):kind==3?smoothstep(.3,.07,w/(s*.4)):smoothstep(.30,.07,w/s); if(k<=0.) continue; float S=kind==2?s*6.:s;
#ifdef PATCH
 q=uF[i]+p/S; at=uB[i];
#else
 q=(p+off)/S;
#endif
 if(kind==0||kind==3){ vec4 A,B; hills(q,at,A,B); if(kind==0){ g+=a*.002*k*vec4(A.xyz/s,A.w-.5); stain+=uS[i]*k*(A.w*2.-1.); } else { float e=uD[i].w, y=(A.w-x)/e; g+=a*.001*k*vec4(A.xyz*softBy(y)/(e*s),soft(y)); stain+=uS[i]*k*soft(y); } continue; }
 if(kind==2){ vec4 A,B; hills(q,at,A,B); float sh=floor(x+1e-4), thr=x-sh, on=1.; vec3 onBy=vec3(0.); if(thr>=.01){ float y=(B.w-thr)/.25; on=soft(y); onBy=B.xyz*softBy(y)/(.25*S); } if(sh>1.5){ float e=1.-soft((abs(up.y)-.42)/.2); on*=e; onBy*=e; } if(on<=0.) continue; float U, base=0.;
#ifdef PATCH
 base=uU[i].x; U=uU[i].y+dot(p,uD[i].xyz)/s+1.3*A.w;
#else
 U=dot(p+off,uD[i].xyz)/s+1.3*A.w;
#endif
 vec3 by=uD[i].xyz/s+1.3*A.xyz/S; float c0=floor(U), P=0., Q=0.; bool two=sh>.5&&sh<1.5; for(int j=-1;j<=1;j++){ float c=c0+float(j); vec3 h=h3(vec3(c+base,float(i),77.)); float hw=uD[i].w*(.6+.8*h.y), t=(U-c-.3-.4*h.x)/hw; if(abs(t)<1.){ float m=.4+.6*h.z; P+=m*crest(t,two); Q+=m*crestBy(t,two)/hw; } } g+=a*.001*k*vec4(by*Q*on+onBy*P,P*on); stain+=uS[i]*k*min(P,1.)*on; continue; }
 vec3 b=floor(q-.5); for(int j=0;j<8;j++){ vec3 c=b+vec3(float(j&1),float((j>>1)&1),float((j>>2)&1)), h=h3(c+at); if(h.z<x) continue; vec3 o=c+.3+.4*h, e=q-o; float r=.13+.32*h.x*h.y, d=dot(e,e)/(r*r); if(kind==4){ vec3 v=vec3(.7+.9*h.y,.7+.9*h.x,1.6-.9*h.y); d=dot(e*e,v)/(r*r); if(d<1.){ float y=1.-d; g+=a*k*(s>.1?vec4(-4.*y*e*v/r,s*r*y*y):vec4(-4.*d*e*v/r,s*r*(1.-d*d))); stain+=uS[i]*k*min(1.,3.*(1.-d)); } continue; } if(d<2.25){ d=sqrt(d); float m=.35+.65*h.z;
g.w+=a*k*m*s*r*bowl(d);
#ifndef VERTEX
 g.xyz+=e*(a*k*m*steep(d)/max(d*r,1e-4)); tone+=k*m*.05*smoothstep(1.5,1.,d)*smoothstep(.7,1.,d);
#endif
 } } } if(lk){ gone+=(g.w-was)*part; float y=(lkIn+${LAKE_EDGE}.)/${LAKE_EDGE}., s=soft(y), e=exp(-max(lkIn,0.)*${(LAKES.titan.rise/LAKES.titan.deep).toFixed(6)}), bed=(uLake.x+(lkIn<0.?-lkIn*${LAKES.titan.rise}.:-${LAKES.titan.deep}.*(1.-e)))*.001; g+=vec4(lkBy*(-gone*softBy((lkIn+${LAKE_EDGE}.)/${LAKE_CALM}.)/${LAKE_CALM}.+softBy(y)/${LAKE_EDGE}.*bed-s*${(LAKES.titan.rise/1000).toFixed(4)}*e),s*bed); } return g; }
#ifndef VERTEX
`+ICE_GLSL+LAKE_PAINT+`
float face(vec3 n){ if(uFace.x+uFace.y+uFace.z<=0.) return 0.; vec4 A,B,C,D; hills(n*2.3+7.,vec3(11.),A,B); hills(n*6.1+3.,vec3(23.),C,D); float s=(A.w*1.1+C.w*.75-.925)*1.9*uFace.x; if(uFace.y>0.) for(int i=0;i<4;i++){ vec3 w=normalize(h3(vec3(float(i),5.,9.))*2.-1.); float u=dot(n,w)*(4.+float(i)*2.3)+B.w*1.6+C.w*.35, t=(fract(u)-.5)/.085; if(abs(t)<1.) s+=uFace.y*(1.-float(i)*.17)*crest(t,false)*(.35+.65*smoothstep(.3,.6,D.w)); }
 if(uFace.z>0.){ float d=dot(n,uHalf)+(C.w-.5)*.35+(A.w-.5)*.3; s=mix(s,uFace.z,smoothstep(-.06,.12,d)); s-=.7*(1.-smoothstep(-.2,.05,d)); } return s; }
vec3 ground(vec2 uv){ float w=length(dFdx(vP))+length(dFdy(vP)), tone=0., stain=0.; vec3 n=normalize(vP);
#ifdef PATCH
 w=length(dFdx(vL))+length(dFdy(vL)); vec4 g4=relief(vL,w,n,tone,stain);
#else
 vec4 g4=relief(vP,w,n,tone,stain);
#endif
 vec3 g=g4.xyz; float lkDeep=lkIn>${LAKE_WET}.?uLake.x-g4.w*1000.:-1e6, lkE=w*9.+.004; stain+=face(n); float lean=length(g-n*dot(g,n)); n=normalize(n-(g-n*dot(g,n)));
 vec3 c=mix(mix(uTint,textureLod(uMap,uv,max(0.,log2(w/uDot+1e-6))).rgb,uOn),uBase,uOver); c=(stain>0.?mix(c,uStain,min(stain,.92)):mix(c,uPale,min(-stain,.92)))*(1.+tone); vec3 u=normalize(vP), sn=normalize(uRot*n); float shade=dark(u), icy=
#ifdef PATCH
 ice(vL,u,w,shade);
#else
 ice(vP,u,w,shade);
#endif
 c=mix(c,vec3(.80,.87,.93),icy*uIce.w);
#ifdef PATCH
 if(icy>.01) sn=normalize(sn-uRot*iceWave(w)*.055*icy);
#endif
 float d=dot(sn,uSun), flat_=dot(normalize(uRot*vP),uSun), lit=max(d,0.)*smoothstep(-.03,.03,flat_)*(1.-shade); c*=lit*1.25*uGain+.012+shade*.05*(.25+.75*max(0.,dot(n,u))); /* what the lit rim throws back into a dark crater */
#ifdef PATCH
 if(icy>0.&&lit>0.){ vec3 h=normalize(uSun+normalize(cameraPosition-vW)); c+=icy*pow(max(dot(h,sn),0.),55.)*.6*smoothstep(0.,.1,lit)*vec3(1.,.98,.94); } /* and it shines */
#endif
 if(lkDeep>-lkE){ float wet=smoothstep(-lkE,lkE,lkDeep); c=mix(c,lake(c,max(lkDeep,0.),u,w,max(flat_,0.)*1.1+.01),wet); lean*=1.-wet; } else if(lkDeep>-.35) c*=mix(.55,1.,clamp(-lkDeep/.35,0.,1.)); /* the strand is damp */
 if(uWarn>0.&&lkDeep<0.){ float hold=mix(uWarn,min(uWarn,uIceK.y),icy); vec3 k=lean<hold*.6?vec3(.10,.55,.26):lean<hold?vec3(.85,.62,.10):vec3(.80,.10,.07); c=mix(c,k*(.18+1.3*dot(c,vec3(.3,.5,.2))),.5); } return c; }
#endif`;
/* The whole world as a ball, in place of the plain picture of it, and the patch with it. */
function reliefBall(V,m,id){
  const u=Object.assign(m.material.uniforms,{uRot:{value:new THREE.Matrix3()},uGain:{value:1},uWarn:{value:0},uHole:{value:new THREE.Vector4(0,1,0,2)},...reliefPaints(id)}); m.material.dispose(); m.geometry=new THREE.SphereGeometry(1,384,240); m.material=new THREE.ShaderMaterial({uniforms:u,vertexShader:`varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position*${(groundR(id)/1000).toFixed(1)}; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:'varying vec2 vUv; uniform vec4 uHole;\n'+RELIEF_GLSL+'\nvoid main(){ if(dot(normalize(vP),uHole.xyz)>uHole.w) discard; /* the finer ground lies here */ gl_FragColor=vec4(ground(vUv),1.);\n#include <colorspace_fragment>\n}'}); const p=(V.floors=V.floors||{})[id]=reliefPatch(id,u); p.frustumCulled=false; p.visible=false; V.near.add(p);
}
/* Keeps the eye out of the hills: where it looks from, at least so far over the ground. */
function reliefEye(b,E,t){ if(!b||!RELIEF[b]) return E; const M=worldBody(b,t), p=ocLess(E.at,M), r=ocLen(p)-groundR(b); if(r>reliefTop(b)+500) return E; const low=Math.max(1.3,ocLen(ocLess(E.at,E.c))*.05)-groundOver(b,p,t); if(low<=0) return E; const at=ocMix(E.at,ocUnit(p),low); return Object.assign(E,{at,eye:ocUnit(ocLess(at,E.c))}); }
function reliefPaints(b){ const L=reliefLevels(b), P=RELIEF_PAINT[b], col=a=>({value:new THREE.Color().setRGB(...a,THREE.SRGBColorSpace)}), k=P||[[1,1,1],0,[1,1,1],[1,1,1]]; return {...mapPaints(b),...icePaints(b),...lakePaints(b),uCut:{value:reliefCut(b)},uL:{value:L.map(q=>new THREE.Vector4(q[0],q[1],q[2],q[3]||0))},uD:{value:L.map(q=>new THREE.Vector4(...(q[4]||[0,0,0]),q[5]||1))},uS:{value:L.map(q=>q[6]||0)},uDot:{value:b==='moon'?2.7:Math.PI*WORLD_SIZE[b]/2048},uBase:col(k[0]),uOver:{value:k[1]},uStain:col(k[2]),uPale:col(k[3]),uFace:{value:new THREE.Vector3(...(F=>[F[0],F[1],F[2]||0])(RELIEF_FACE[b]||[0,0]))},uHalf:{value:new THREE.Vector3(...((RELIEF_FACE[b]||[])[3]||[0,0,0]))}}; }
/* The ground under the eye as rings, close together near the middle: each ring as far from the last as its points are from each other. */
const RELIEF_RINGS=[170,128,.25,90000];
function reliefPatch(b,u){
  const [N,M,near,far_]=RELIEF_RINGS, far=mapOf(b)?MAP_FAR:far_, R=groundR(b), P=[], I=[]; for(let j=0;j<=N;j++){ const r=j?near*Math.pow(far/near,(j-1)/(N-1)):0; for(let i=0;i<=M;i++){ const a=i/M*2*Math.PI; P.push(r*Math.cos(a),-r*r/(R+Math.sqrt(R*R-r*r)),r*Math.sin(a)); if(j<N&&i<M){ const k=j*(M+1)+i; I.push(k,k+1,k+M+1,k+1,k+M+2,k+M+1); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); const none=()=>Array.from({length:16},()=>new THREE.Vector3());
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:Object.assign({},u,{uO:{value:new THREE.Vector3()},uM:{value:new THREE.Matrix3()},uB:{value:none()},uF:{value:none()},uU:{value:Array.from({length:16},()=>new THREE.Vector2())},uIB:{value:none().slice(0,3)},uIF:{value:none().slice(0,3)},uKB:{value:none().slice(0,2)},uKF:{value:none().slice(0,2)},uRip:{value:new THREE.Vector4(0,0,0,-1)},uUp:{value:1},uPad:{value:0},uHc:{value:0},uWarn:{value:0}}),
    vertexShader:'#define PATCH\n#define VERTEX\nvarying vec3 vW; uniform vec3 uO; uniform mat3 uM; uniform float uUp,uPad,uHc;\n'+RELIEF_GLSL+`\nvoid main(){ float r=length(position.xz), tone=0., stain=0.; vL=uM*position*.001; vP=uO+vL; float h=relief(vL,r*.0000${Math.round(2*Math.PI/M*1e5)}+1e-6,normalize(vP),tone,stain).w*1000.; if(lkIn>${LAKE_WET}.) h=max(h,uLake.x); if(uPad>0.) h=uHc+(h-uHc)*smoothstep(uPad,uPad*8.,r); h=(h-uDatum)*uUp*(1.-smoothstep(${(far*.62).toFixed(1)},${(far*.93).toFixed(1)},r)); vec4 q=modelMatrix*vec4(position.x,position.y+h,position.z,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader:'#define PATCH\n'+RELIEF_GLSL+'\nvoid main(){ vec3 n=normalize(vP); gl_FragColor=vec4(ground(vec2(.5+atan(-n.z,n.x)/6.2831853,.5+asin(n.y)/3.14159265)),1.);\n#include <colorspace_fragment>\n}'})); o.userData.relief=b; return o;
}
/* Where the patch lies now: o, its middle, in km of the world's own frame. */
function reliefSet(p,o,high,pad){ mapSet(p.material.uniforms,p.userData.relief,o); iceSet(p.material.uniforms,p.userData.relief,o,high); lakeSet(p.material.uniforms,p.userData.relief,o); const L=reliefLevels(p.userData.relief), q=p.material.uniforms, a=[o.x,o.y,o.z]; L.forEach(([s,,kind,,way],i)=>{ if(kind===2){ const U=a.reduce((n,x,k)=>n+(x+RELIEF_OFF(i))*way[k],0)/s, f=Math.floor(U); q.uU.value[i].set((f%1024+1024)%1024,U-f); s*=RELIEF_WARP; } const c=a.map(x=>(x+RELIEF_OFF(i))/s), b=c.map(Math.floor); q.uB.value[i].set(...b.map(x=>(x%1024+1024)%1024)); q.uF.value[i].set(...c.map((x,k)=>x-b[k])); }); q.uUp.value=1-marsSoft(mapOf(p.userData.relief)?clampA((high-3e4)/3e4,0,1):clampA((high-9000)/9000,0,1)); q.uPad.value=pad||0; }
