/* OV-P4a: the way home. A capsule flown from the top of the air to the water by forces alone: gravity, drag, a little lift, then parachutes.
   It starts from the orbit the rocket really reached, or at the speed the trip home really gives, so two flights do not come home alike.
   The first half reads nothing from the game and draws no random numbers. Kilograms, metres, seconds. The air and the Earth are flight-model.js.
   Heating is the usual formula for a blunt nose (Sutton and Graves). Not modelled: the glow of the gas in front, which adds to it above about 10 km/s, wind, and turning out of the plane. */
const EN_TOP=120000, EN_LOAD=450, EN_CD=1.5, EN_CD_SLOW=1.05, EN_NOSE=1.2, EN_SUTTON=1.7415e-4, EN_DROGUE=7000, EN_MAINS=3000, EN_RETRO=120, EN_SETTLE=20; // m, kg on each m² of shield, drag fast and slow, nose radius over width, SI, m, m, m/s, s on the water
const EN_LIFT=[0,0,.2,.3], EN_FEEL=[0,0,3,3]; // lift over drag, and the g the computer steers for, by seats. One seat falls without lift
/* The capsule: as wide as its weight needs. From farther than orbit every capsule flies with lift, or it would be crushed or skip off. */
function enCapsule(kg,seats,deep){ const n=deep?3:Math.max(1,Math.min(3,seats||1)), area=kg/EN_LOAD, width=Math.sqrt(area*4/Math.PI); return {kg,area,width,nose:width*EN_NOSE,lift:EN_LIFT[n],feel:deep?4:EN_FEEL[n]}; }
const enWide=kg=>{ const area=kg/EN_LOAD, width=Math.sqrt(area*4/Math.PI); return {area,width,nose:width*EN_NOSE}; }; // the shape does not change when a part is made heavier
/* By hand (OV-E4, home-hand.js): cap.hand is a list of orders [second, what, more]. ['own', step] means the pilot does that step, ['auto', step] gives it back ('all' for every one), ['roll', -1 to 1]
   turns the lift down or up, and the name of a step does it. Until it is thrown off, the service section (cap.rest, kg) hangs on and the heat shield does not face the wind.
   What comes in the wrong way round is heated where it has no shield: it bears EN_BARE. The straps of a service section that was forgotten burn through at EN_STRAPS, and then the capsule, heavy at the bottom,
   turns by itself as the air gets hold of it. So it went with Vostok 1 and Soyuz 5. */
const EN_STEPS=['off','turn','roll','drogue','mains','drop','retro'], EN_BARE=2e7, EN_STRAPS=1.1e7, EN_FACE=12, EN_RIGHT=250, EN_DROGUE_HOLDS=2.6, EN_MELT=6e4, EN_KICK=.4; // J/m², J/m², s to turn, Pa, times what the large ones hold, W/m² that melts cloth, s the landing motors burn
function enOrders(cap){ const own={}, did={}, L=cap.hand.slice().sort((a,b)=>a[0]-b[0]), P={own,did,i:0,roll:0}; P.at=t=>{ while(P.i<L.length&&L[P.i][0]<=t+1e-9){ const [,k,v]=L[P.i++]; if(k==='own'||k==='auto') for(const x of v==='all'?EN_STEPS:[v]) own[x]=k==='own'; else if(k==='roll'){ own.roll=true; P.roll=Math.max(-1,Math.min(1,v)); } else did[k]=true; } }; P.now=(k,ready)=>own[k]?!!did[k]:ready; return P; }
/* One entry. cap.free: it has no parachutes; cap.each(L, H, t): called at every step, may make it lighter and narrower; true when nothing is left of it (heat.js). `leave` is how it goes on when it comes out again. from: {r, vr, vh, w}: place and speed, not turning with the Earth, and how fast the ground turns under the path. */
function enFly(cap,from,opts){
  const o=opts||{}; let H=o.dt||.25; const w=from.w||0, m0=cap.kg, g0=FM_G0, drogueA=2*m0*g0/(.819*75*75), mainA=cap.mains||2*m0*g0/(1.225*8.5*8.5), circ=Math.sqrt(FM_MU/from.r);
  let S=[0,from.r,from.vh,from.vr], t=0, drogueAt=-1, mainsAt=-1, end='', maxG=0, maxGAlt=0, maxHeat=0, maxHeatAlt=0, load=0, crush=0, crushedAt=-1, tornAt=-1, low=from.r-FM_RE, turn=1, L={}; const pts=[], P=cap.hand?enOrders(cap):null; let offAt=P?-1:0, faceAt=P?-1:0, dropAt=-1, retroAt=-1, clothAt=-1, bare=0, ripped=false, righted=false; const hung=()=>drogueAt>=0&&clothAt<0||P&&mainsAt>=0&&tornAt<0;
  const rates=(s,time)=>{
    const [x,y,vx,vy]=s, r=Math.hypot(x,y), ux=x/r, uy=y/r, alt=r-FM_RE, ax=vx-w*y, ay=vy+w*x, V=Math.max(1e-6,Math.hypot(ax,ay)), air=fmAir(alt), M=V/air.a, q=.5*air.rho*V*V, climb=(ax*ux+ay*uy)/V;
    let cda=cap.area*(M>=2?EN_CD:M<=.8?EN_CD_SLOW:EN_CD_SLOW+(EN_CD-EN_CD_SLOW)*(M-.8)/1.2);
    if(drogueAt>=0&&!cap.bold&&clothAt<0){ const k=Math.min(1,(time-drogueAt)/4); if(mainsAt<0||time-mainsAt<2||tornAt>=0) cda+=drogueA*k; } if(mainsAt>=0&&tornAt<0){ const a=time-mainsAt; cda+=mainA*(a<8?.12*Math.min(1,a/2):Math.min(1,.12+.88*(a-8)/5)); } // the big ones open part way first
    const D=q*cda/(offAt<0?cap.kg+(cap.rest||0):cap.kg), lift=!hung()?D*cap.lift*turn:0, kick=retroAt>=0&&time>=retroAt&&time-retroAt<EN_KICK?1.25*cap.soft/EN_KICK:0, g=FM_MU/(r*r);
    let nx=-ay/V, ny=ax/V; if(nx*ux+ny*uy<0){ nx=-nx; ny=-ny; } // lift pulls away from the Earth
    L={r,alt,V,q,climb,mach:M,D,felt:Math.hypot(D,lift)/g0,heat:EN_SUTTON*Math.sqrt(air.rho/cap.nose)*V*V*V,speed:Math.hypot(vx,vy)};
    return [vx,vy,-g*ux-D*ax/V+lift*nx+kick*ux,-g*uy-D*ay/V+lift*ny+kick*uy];
  };
  const add=(s,k,h)=>s.map((v,i)=>v+k[i]*h);
  for(let n=0;n<40000&&!end;n++){
    let K=rates(S,t), faced=true;
    if(P){ if(L.alt<80&&mainsAt>=0) H=.05; /* the landing motors are a matter of tenths */ P.at(t); if(offAt<0&&(P.now('off',true)||bare>EN_STRAPS)){ offAt=t; ripped=!P.now('off',true); } if(offAt>=0&&faceAt<0&&(P.now('turn',true)||L.q>EN_RIGHT)){ faceAt=t; righted=!P.now('turn',true); }
      if(dropAt<0&&P.now('drop',cap.soft>0&&mainsAt>=0&&t-mainsAt>20)) dropAt=t; faced=faceAt>=0&&t-faceAt>=EN_FACE&&dropAt<0; if(retroAt<0&&P.own.retro&&P.did.retro&&cap.soft>0) retroAt=dropAt>=0?t:1e9; if(!faced) bare+=L.heat*H; }
    if(P&&P.own.roll&&cap.lift&&!hung()){ if(turn!==P.roll){ turn=P.roll; } if(offAt<0||!faced) turn=0; K=rates(S,t); }
    else if(cap.lift&&!hung()){ const rise=L.V*L.climb; /* rolls the lift up or down: hold the push it steers for, and do not climb back out while still too fast to stay */
      turn=L.felt<.05&&L.speed<=circ*1.02?1:Math.max(-1,Math.min(1,(L.felt-cap.feel)*.8-rise/(L.speed>circ?60:90)-(L.speed>circ?.4:0))); if(L.speed>circ*1.02&&L.felt<.5) turn=rise<-150?1:-1; K=rates(S,t); }
    if(L.alt<low) low=L.alt; if(L.felt>maxG&&!hung()){ maxG=L.felt; maxGAlt=L.alt; } if(L.heat>maxHeat){ maxHeat=L.heat; maxHeatAlt=L.alt; } if(faced) load+=L.heat*H; if(bare>EN_BARE) end='burnt'; else if(cap.shield&&faced&&(load/(cap.eats||CAP_EATS)+(cap.soak==null?CAP_SOAK:cap.soak)>cap.shield||cap.flux&&L.heat>cap.flux)||cap.each&&cap.each(L,H,t)) end='burnt'; crush=cap.bears&&L.felt>cap.bears&&!hung()?crush+H:0; if(crush>1.5&&crushedAt<0) crushedAt=t; /* the capsule still comes down */
    if(!o.quick&&(n%2===0||P&&L.alt<300)) pts.push({t,alt:Math.max(0,L.alt),range:(Math.atan2(S[0],S[1])-w*t)*FM_RE,air:L.V,speed:L.speed,climb:L.climb,q:L.q,mach:L.mach,g:L.felt,heat:L.heat,turn}); if(end) break;
    if(cap.climbs){ if(L.alt>4e6) { end='miss'; break; } } /* a dropped stage: it goes up first, and comes down later */ else if(L.alt>EN_TOP+2000&&L.climb>0&&low<EN_TOP-5000){ end='skip'; break; } else if(L.alt>EN_TOP+30000){ end='miss'; break; }
    if(drogueAt<0&&!cap.free&&offAt>=0&&(P&&!cap.bold?P.now('drogue',L.alt<=EN_DROGUE):L.alt<=(cap.bold?EN_MAINS:EN_DROGUE))){ drogueAt=t; if(o.quick){ end='down'; break; } } if(mainsAt<0&&!cap.free&&offAt>=0&&(P?P.now('mains',L.alt<=EN_MAINS):L.alt<=EN_MAINS)) mainsAt=t; if(mainsAt>=0&&tornAt<0&&cap.holds&&(t-mainsAt<6||P)&&(L.q>cap.holds||P&&L.heat>EN_MELT)) tornAt=t;
    if(P&&clothAt<0&&drogueAt>=0&&!cap.bold&&mainsAt<0&&(L.q>(cap.holds||3800)*EN_DROGUE_HOLDS||L.heat>EN_MELT)) clothAt=t;
    const k2=rates(add(S,K,H/2),t+H/2), k3=rates(add(S,k2,H/2),t+H/2), k4=rates(add(S,k3,H),t+H), was=S, up=Math.hypot(S[0],S[1])-FM_RE; S=S.map((v,i)=>v+H/6*(K[i]+2*k2[i]+2*k3[i]+k4[i])); const now=Math.hypot(S[0],S[1])-FM_RE;
    if(now<=0){ const f=up/(up-now); S=was.map((v,i)=>v+(S[i]-v)*f); t+=H*f; end='water'; rates(S,t); pts.push({t,alt:0,range:(Math.atan2(S[0],S[1])-w*t)*FM_RE,air:L.V,speed:L.speed,climb:L.climb,q:L.q,mach:L.mach,g:1,heat:0,turn:0}); break; }
    t+=H; if(t>6000) end='time';
  }
  return {end,t,leave:{r:Math.hypot(S[0],S[1]),vr:(S[0]*S[2]+S[1]*S[3])/Math.hypot(S[0],S[1]),vh:(S[1]*S[2]-S[0]*S[3])/Math.hypot(S[0],S[1])},drogueAt,mainsAt,crushedAt,tornAt,maxG,maxGAlt,maxHeat,maxHeatAlt,load,low,touch:end==='water'&&(!P||!P.own.retro&&dropAt>=0)?Math.max(Math.min(1,L.V),L.V-(cap.soft||0)):L.V,offAt,faceAt,dropAt,retroAt,clothAt,bare,ripped,righted,turn,fell:L.V,hot:!!(cap.flux&&maxHeat>cap.flux),range:(Math.atan2(S[0],S[1])-w*t)*FM_RE,points:pts};
}
/* Out of orbit: slow down by `burn` at the high point and fall to the top of the air. Null if the path never comes down that far. */
function enFromOrbit(orbit,burn){
  const c=fmConic(orbit.r,orbit.vr,orbit.vh); if(!c||c.apo<FM_RE+EN_TOP) return null; const h=orbit.r*orbit.vh, vh=h/c.apo-burn, d=fmConic(c.apo,0,vh), R=FM_RE+EN_TOP; if(!d||d.peri>=R) return null;
  const nu=d.reach(R), v=Math.sqrt(2*(FM_MU/R-FM_MU/c.apo)+vh*vh), across=c.apo*vh/R; return {r:R,vr:-Math.sqrt(Math.max(0,v*v-across*across)),vh:across,w:orbit.w||0,falls:d.time(nu)};
}
/* From the top of a flight that only goes up and comes down: height, and speed over the ground there. */
function enFromTop(high,over,w){ const r=FM_RE+high, R=FM_RE+EN_TOP, vh=over+w*r; if(high<=EN_TOP) return {r,vr:0,vh,w}; const v=Math.sqrt(vh*vh+2*(FM_MU/R-FM_MU/r)), across=r*vh/R; return {r:R,vr:-Math.sqrt(Math.max(0,v*v-across*across)),vh:across,w}; }
/* A capsule that cannot steer cannot correct its aim, so it never tries for the very edge. */
/* From far away: `far` is the speed left at a great distance, in m/s, or below zero for the Moon's distance. Come in too flat and it skips back out, too steep and it is crushed.
   It aims EN_INSIDE degrees below the flattest slope that stays in, for a little error either way. Above 13 km/s that would crush the crew, so it takes the gentlest slope there is. */
const EN_INSIDE=.8, EN_CRUSH=9;
function enFromFar(cap,far,w){
  const R=FM_RE+EN_TOP, v=Math.sqrt(2*FM_MU/R+(far>=0?far*far:-2*FM_MU/(R+384400000))), at=deg=>({r:R,vr:-v*Math.sin(deg*Math.PI/180),vh:v*Math.cos(deg*Math.PI/180),w}), bare=Object.assign({},cap,{shield:0,bears:0}), see=deg=>{ const f=enFly(bare,at(deg),{quick:true,dt:.5}); return f.end==='down'?f.maxG:null; };
  let edge=4.5; while(edge<10&&see(edge)==null) edge+=.25; for(let i=0;i<3&&see(edge-.08)!=null;i++) edge-=.08;
  let slope=edge+EN_INSIDE, g=see(slope); if(g==null||g>EN_CRUSH&&cap.lift) for(let d=edge;d<edge+EN_INSIDE;d+=.1){ const x=see(d); if(x!=null&&(g==null||x<g)){ g=x; slope=d; } }
  return Object.assign(at(slope),{slope,edge});
}

/* --- in the game --- */
/* How a crew comes home from this job, kept on the flight's own record: seats, capsule weight, and the speed it comes back with (null from an orbit of the Earth). */
function homeOf(m,design){ if(!m||!(m.crew>0)) return null; const h=homeWay(m), d=design===undefined?capsuleOf(m):design; return d?Object.assign(h,{kg:h.kg+capsuleExtra(m,d)*1000,design:rcsStale(d,m.days||0),bears:capBears(m.days||0)}):h; }
/* The same for the stock capsule. `hop`: it only goes up and comes down. */
function homeWay(m){
  const kg=capStockKg(m.crew); if(!m.profile) return Object.assign({seats:m.crew,kg,far:null},missionReachesOrbit(m)?null:{hop:true});
  const to=m.body&&ORBITAL_ELEMENTS[m.body]?m.body:missionTargetBody(m.id); if(to==='moon'||!ORBITAL_ELEMENTS[to]||to==='earth') return {seats:m.crew,kg,far:-1};
  const T=m.trip; if(T&&T.back){ const d=T.abs+T.out+T.wait, a=tripBody(tripTo(T),d), b=tripBody('earth',d+T.back), p=tripPath(a.r,b.r,T.back); if(p) return {seats:m.crew,kg,far:Math.round(tripGap(p.v2,b.v))}; }
  const a=ORBITAL_ELEMENTS[to].a; return {seats:m.crew,kg,far:Math.round(29785*Math.abs(Math.sqrt(2*a/(1+a))-1))}; // the slow way round the Sun
}
/* The entry of one flight: {points, marks, cap, from, maxG, end, ...}. The same flight always gets the same one. `judge`: the plain truth, also when it never comes down (end 'stuck'). */
const entrySeen=new Map();
function entryFly(spec,judge){
  const seats=spec&&spec.crew||1, home=spec&&spec.home||{seats,kg:capStockKg(seats),far:null}, d=home.design||null, physics=spec&&spec.physics, w=flightSpinRate(physics), R=FM_RE+185000, round={r:R,vr:0,vh:Math.sqrt(FM_MU/R),w}; let orbit=null, top=null;
  if(home.far==null&&physics&&spec.isOrbital){ const P=cape3dTrajectoryPlan(physics,{isOrbital:true,reqDv:spec.reqDv||0}); orbit=P&&P.orbit||null; }
  if(home.hop&&physics){ const P=cape3dTrajectoryPlan(physics,{isOrbital:false,reqDv:spec.reqDv||0}); if(P) top=P.points.reduce((a,b)=>b.altitudeKm>a.altitudeKm?b:a); }
  const key=JSON.stringify([home,w,!!judge,orbit&&[orbit.r,orbit.vr,orbit.vh],top&&[top.altitudeKm,top.vx]]); if(entrySeen.has(key)) return entrySeen.get(key);
  const cap=enCapsule(home.kg,home.seats,home.far!=null); if(d) capShape(cap,d,capStockKg(home.seats),home.bears);
  orbit=Object.assign({},orbit||round,{w}); let from=home.far!=null?enFromFar(cap,home.far,w):home.hop?enFromTop(top?top.altitudeKm*1000:190000,top?top.vx:1000,w):enFromOrbit(orbit,d?d.brake:EN_RETRO), f=from?enFly(cap,from):{end:'stuck',points:[],t:0};
  if(!judge&&!['water','burnt'].includes(f.end)) f=enFly(Object.assign({},cap,{shield:0,bears:0}),from=enFromOrbit(round,EN_RETRO)); // the picture always has a way down
  if(f.end==='burnt'){ f.whole=enFly(Object.assign({},cap,{shield:0}),from); f.range=f.whole.range; } // had the shield held: the distance left is to where it was going, and the bench can judge the other parts
  if(from){ const long=f.t+EN_SETTLE, mark=t=>t<0?2:t/long; Object.assign(f,{total:long,entrySpeed:Math.hypot(from.vr,from.vh),marks:{drogue:mark(f.drogueAt),mains:mark(f.mainsAt),splash:f.end==='water'?f.t/long:2}}); }
  const E=Object.assign(f,{cap,from,orbit,far:home.far}); entrySeen.set(key,E); if(entrySeen.size>40) entrySeen.delete(entrySeen.keys().next().value); return E;
}
const entryFor=spec=>entryFly(spec,false);
/* What it is like at `p` of the way through, for the picture, the sound and the readings. */
const shieldHeat=q=>Math.max(20,Math.pow(Math.max(0,q)/(.85*5.67e-8),.25)-273); // °C, for a shield that glows away all it takes in
function cape3dReentryProfile(snapshot){
  const E=snapshot&&snapshot.entry||entryFor(null), p=Math.max(0,Math.min(1,(snapshot&&snapshot.phaseProgress)||0)), t=p*E.total, L=E.points; let lo=0, hi=L.length-1; while(lo<hi){ const mid=(lo+hi)>>1; if(L[mid].t<t) lo=mid+1; else hi=mid; }
  const b=L[lo], a=L[Math.max(0,lo-1)], f=b.t===a.t?0:Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))), mix=k=>a[k]+(b[k]-a[k])*f, over=t>=E.t, lost=over&&E.end!=='water', splash=over&&!lost, alt=splash?0:mix('alt')/1000, air=splash?0:mix('air'), heat=splash?0:mix('heat'), g=splash?1:mix('g'), before=x=>x<0||t<x, up=(at,s)=>at<0?0:Math.max(0,Math.min(1,(t-at)/s));
  return {progress:p,t,altitudeKm:alt,speedMps:air,sinking:splash?0:-air*mix('climb'),g,gLoad:before(E.drogueAt)?Math.min(1,g/8):0,heat,shieldC:shieldHeat(heat),plasma:before(E.drogueAt)?Math.max(0,Math.min(1,(shieldHeat(heat)-500)/1100))*(lost?Math.max(0,1-(t-E.t)/14):1):0, /* it glows when it is hot enough to glow */ blackout:air>3800&&alt<95&&before(E.drogueAt), // when the gas round it is thick and hot enough to stop the radio: an estimate
    drogue:up(E.drogueAt,4),mains:up(E.mainsAt,13),lost,silent:E.crushedAt>=0&&t>=E.crushedAt,wreck:splash&&E.touch>CAP_HARD,splash,splashProgress:splash?Math.min(1,(t-E.t)/EN_SETTLE):0,flightPath:splash?Math.PI/2:Math.asin(Math.max(-1,Math.min(1,-mix('climb')))),toGoKm:Math.max(0,E.range-(splash?E.range:mix('range')))/1000,marks:E.marks,entry:E};
}
/* The way home plays on the flight's own clock, like the climb. It starts at ten times real speed, because it takes a quarter of an hour; the arrow keys change that. */
const HOME_SPEED_IDX=ANIM_SPEEDS.findIndex(s=>s.mult===10);
function flightGoingHome(A){
  if(!A||!(A.reentryDur>0)||A.spec.dock||A.spec.mode==='depart'||!flightCameDown(A.spec)) return null; const at=A.virtT-(A.padDur||0)-A.ascentDur-A.cruiseDur; return at>=-1e-6&&at<A.reentryDur-1e-6?{at:Math.max(0,at),E:entryFor(A.spec)}:null;
}
/* One step of it. False when the flight is somewhere else. */
function homeClockStep(A,wallMs,speed){
  const h=flightGoingHome(A); if(!h) return false; const start=A.virtT-h.at; if(!A.homeStarted){ A.homeStarted=true; launchSpeedStart(true); animSpeedIdx=HOME_SPEED_IDX; syncAnimSpeedBtn(); return true; }
  const at=Math.min(A.reentryDur,h.at+Math.min(REAL_MAX_WALL_DT,wallMs)*speed/1000/h.E.total*A.reentryDur); A.virtT=start+at; if(at>=A.reentryDur-1e-6){ launchSpeedStart(false); syncAnimSpeedBtn(); } return true;
}
/* For the debrief: how hard it was on the crew. */
function homeRows(spec){ if(!flightHasReentry(spec)||spec.dock) return []; const E=entryFor(spec); return [['WAY HOME',`${E.maxG.toFixed(1)} g at most · ${Math.round(E.t/60)} min`],['CAME IN AT',speedText(E.entrySpeed)],['HEAT SHIELD',`about ${fI(Math.round(shieldHeat(E.maxHeat)/10)*10)} °C`]]; }
