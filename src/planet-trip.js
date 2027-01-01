/* ---------- OV-W4c: a real trip to Mars ----------
   The same kind of trip as moon-trip.js, a list of `legs`, with two more worlds to go round: `sun` and `mars`. Near the Earth only the Earth pulls, near Mars only Mars, and the Sun in between.
   The days are the ones the trip was planned for (trips.js); the path between them is worked out here from where the craft really is. No random numbers. planet-flight.js says what the company sees of it. */
const MARS_MU=4.2828e13, MARS_R=WORLD_SIZE.mars*1000, MARS_LOW=TRIP_R_MARS, MARS_AIR=MARS_R+48000, FAR_PULL={earth:9.24e8,mercury:1.12e8,venus:6.16e8,mars:5.77e8,belt:7.7e7,jupiter:4.82e10,saturn:5.46e10,uranus:5.18e10,neptune:8.67e10,pluto:3.1e9}; // where it slows down; how deep it goes to brake in the air; how far each world's pull is reckoned
const FAR_MU={sun:WORLD_SUN_MU,earth:FM_MU}; for(const to in TRIP_TO) FAR_MU[to]=TRIP_TO[to].gm;
/* The bulge of Mars slowly turns an orbit round it: the whole plane about the poles, and the long axis within the plane. Trips are planned so that months of it end up pointing home. */
const MARS_J2=1.9605e-3, MARS_POLE=(d=>[Math.cos(52.887*d)*Math.cos(317.681*d),Math.cos(52.887*d)*Math.sin(317.681*d),Math.sin(52.887*d)])(Math.PI/180);
const farRoll=(v,k,a)=>{ const c=Math.cos(a), s=Math.sin(a); return ocMix(ocMix(ocTimes(v,c),ocCross(k,v),s),k,ocDot(k,v)*(1-c)); };
function farDrift(p,v){ const h=ocCross(p,v), H=ocLen(h), n=ocTimes(h,1/H), al=2/ocLen(p)-ocDot(v,v)/MARS_MU, w=Math.sqrt(MARS_MU*al*al*al), q=H*H/MARS_MU, k=1.5*w*MARS_J2*(MARS_R/q)*(MARS_R/q), c=ocDot(n,MARS_POLE); return {n,node:-k*c,axis:k*(2-2.5*(1-c*c))}; }
const farTurned=(d,x,dt)=>farRoll(farRoll(x,d.n,d.axis*dt),MARS_POLE,d.node*dt);
const farSpeed=(b,t)=>b==='earth'?[0,0,0]:MOONLETS[b]?ocMix(farSpeed(moonletHome(b),t),moonletAt(b,t).v,1):worldSpeed(q=>worldBody(b,q),t,900);
const farSwap=(s,b)=>s.b===b?s:MOONLETS[s.b]&&moonletHome(s.b)===b||MOONLETS[b]&&moonletHome(b)===s.b?moonletSwap(s,b):MOONLETS[s.b]?farSwap(moonletSwap(s,moonletHome(s.b)),b):MOONLETS[b]?moonletSwap(farSwap(s,moonletHome(b)),b):{t:s.t,b,p:ocMix(ocMix(s.p,worldBody(s.b,s.t),1),worldBody(b,s.t),-1),v:ocMix(ocMix(s.v,farSpeed(s.b,s.t),1),farSpeed(b,s.t),-1)};
/* The speed at place p that ends up, far from world b, as the speed W. */
function farAway(p,W,mu){ const r=ocLen(p), w=ocLen(W), s=ocTimes(W,1/w), u=ocTimes(p,1/r), D=Math.sqrt(mu/(r*(1+ocDot(u,s)))+w*w/4); return ocMix(ocTimes(s,D+w/2),u,D-w/2); }
/* From one world to another in the time given, as speeds far from each: {out, in}. */
function farLambert(a,ta,b,tb){ const L=tripPath(tripBodyAt(a,ta/OC_DAY),tripBodyAt(b,tb/OC_DAY),(tb-ta)/OC_DAY), k=WORLD_AU/OC_DAY; if(!L) return null; const E=(id,t)=>worldSpeed(q=>worldHelio(id,q),t,900); return {out:ocLess(worldEq(ocTimes(L.v1,k)),E(a,ta)),in:ocLess(worldEq(ocTimes(L.v2,k)),E(b,tb))}; }
/* Away from its world and out into the Sun's: the leg round the Sun, or null when it never gets away. */
function farOut(go){ const o=moonShape(go); if(o.far<FAR_PULL[go.b]) return null; return farSwap(moonOn(go,go.t+o.since(FAR_PULL[go.b],1)-o.now),'sun'); }
/* Where world b takes hold of a leg round the Sun, or null by second `till`. */
function farIn(s,b,till){ const pace=/^(mercury|venus)$/.test(b)||ocLen(s.p)<1.3e11?9e4:3e4 /* m/s: faster than the two ever close in, or it steps over a small world; near the Sun all is quicker */, gap=t=>ocLen(ocLess(moonOn(s,t).p,worldHelio(b,t)))-FAR_PULL[b]; let t=s.t, was=t, g=gap(t); for(let i=0;i<900&&g>0&&t<till;i++){ was=t; t+=Math.max(300,g/pace); g=gap(t); } if(g>0) return null; let lo=was, hi=t; for(let i=0;i<44;i++){ const m=(lo+hi)/2; if(gap(m)>0) lo=m; else hi=m; } return farSwap(moonOn(s,hi),b); }
/* The burn at `a` that reaches world b about second ta, passing `R` metres from its middle on the side that `side(S)` says (the way it goes round, for the way it comes in). */
function farHit(a,b,ta,R,side,guess){
  const free=a.b==='sun', L=free?null:farLambert(a.b,a.t,b,ta), mu=moonMu(b), mid=worldHelio(b,ta); if(free?!guess:!L) return null; const out_=v=>free?{t:a.t,b:'sun',p:a.p,v}:farOut({t:a.t,b:a.b,p:a.p,v}); let v=guess||farAway(a.p,L.out,moonMu(a.b)), off=[0,0,0], out=null;
  const end=v=>{ const s=out_(v); return s&&{s,p:ocLess(moonOn(s,ta).p,mid)}; };
  for(let i=0;i<14;i++){
    for(let k=0;k<9;k++){ const x=end(v); if(!x) return null; const m=ocLess(off,x.p); if(ocLen(m)<100) break; const J=[0,1,2].map(j=>{ const w=v.slice(); w[j]+=.02; const y=end(w); return y?ocTimes(ocLess(y.p,x.p),50):null; }); if(J.some(q=>!q)) return null; const det=ocDot(J[0],ocCross(J[1],J[2])), d=[ocDot(m,ocCross(J[1],J[2]))/det,ocDot(J[0],ocCross(m,J[2]))/det,ocDot(J[0],ocCross(J[1],m))/det], n=ocLen(d); v=ocMix(v,d,n>400?400/n:1); }
    const s=out_(v), in_=s&&farIn(s,b,ta+20*OC_DAY); if(!in_) return null; const o=moonShape(in_); if(!(o.fast>0)) return null; const S=ocMix(ocTimes(o.E,1/o.e),ocCross(o.n,o.E),Math.sqrt(1-1/(o.e*o.e))), B=ocTimes(ocCross(S,o.n),o.H/o.fast), n=ocUnit(side(S)), want=ocTimes(ocCross(S,n),R*Math.sqrt(1+2*mu/(R*o.fast*o.fast))), miss=ocLess(want,B);
    out={go:{t:a.t,b:a.b,p:a.p,v},mid:s,in:in_,S,fast:o.fast,near:in_.t-o.now,low:o.near,cost:ocLen(ocLess(v,a.v)),miss:ocLen(miss)}; if(out.miss<400) break; off=ocMix(off,miss,.9); }
  return out;
}
/* The side that goes round eastward over the equator, as near as the way in allows. */
const farEast=pole=>S=>ocMix(pole,S,-ocDot(pole,S));
/* When a craft in a round orbit should burn to leave along W: the next pass, after second `from`, of the place the long way out starts at. */
function farWhen(park,from,W){
  const o=moonShape(park), r=ocLen(moonOn(park,from).p), w=ocLen(W), e=1+r*w*w/moonMu(park.b), s=ocUnit(ocMix(W,o.n,-ocDot(W,o.n))), P=ocMix(ocTimes(s,-1/e),ocCross(o.n,s),-Math.sqrt(1-1/(e*e))); let t=from; for(let i=0;i<4;i++){ const u=moonOn(park,t).p; let a=Math.atan2(ocDot(ocCross(u,P),o.n),ocDot(u,P)); if(!i&&a<0) a+=2*Math.PI; t+=a/(2*Math.PI)*o.lap; } return t;
}
/* The orbit to stop in, turned `th` about the way in, with laps of `lap` seconds; and the cheapest burn out of it along W about second `leave`. */
function farStay(S,fast,near,W,leave,th,lap,R){
  const a=ocUnit(ocCross(S,MARS_POLE)), n=ocMix(ocTimes(a,Math.cos(th)),ocCross(S,a),Math.sin(th)), e=1+R*fast*fast/MARS_MU, P=ocMix(ocTimes(S,1/e),ocCross(n,S),-Math.sqrt(1-1/(e*e))), A=Math.cbrt(MARS_MU*lap*lap/(4*Math.PI*Math.PI)), orb={t:near,b:'mars',p:ocTimes(P,MARS_LOW),v:ocTimes(ocCross(n,P),Math.sqrt(MARS_MU*(2/MARS_LOW-1/A)))}; orb.turn=farDrift(orb.p,orb.v);
  const flat={orb,n,out:farBest(orb,W,leave)}, T=farTilt(orb,W,leave), x=T&&farBest(T.s,W,leave); if(x) x.cost+=T.cost; return x&&(!flat.out||x.cost<flat.out.cost)?{orb,n,out:x,tilt:T}:flat;
}
/* The last high point before it leaves is the cheap place to tilt the orbit, so that the way home lies in it: {t, s: the orbit after, cost}. */
function farTilt(orb,W,leave){
  const o=moonShape(orb), lap=o.lap, top=orb.t+lap/2-o.now, k=Math.floor((leave-top)/lap-1.1); if(k<0) return null; const a=moonOn(orb,top+k*lap), u=ocUnit(a.p), n=ocUnit(ocCross(a.p,a.v)); let m=ocCross(u,W); if(ocLen(m)<1) return null; m=ocUnit(m); if(ocDot(m,n)<0) m=ocTimes(m,-1); const v=ocTimes(ocCross(m,u),ocLen(a.v)), s={t:a.t,b:'mars',p:a.p,v}; s.turn=farDrift(s.p,s.v); return {t:a.t,s,cost:ocLen(ocLess(v,a.v))};
}
function farBest(orb,W,leave){ const lap=moonShape(orb).lap; let best=null; const look=t=>{ const s=moonOn(orb,t), v=farAway(s.p,W,MARS_MU), c=ocLen(ocLess(v,s.v)); if(best&&c>=best.cost) return; if(ocDot(s.p,v)<0&&moonShape({t,b:'mars',p:s.p,v}).near<MARS_R+120000) return; best={cost:c,t,s}; }; const t0=leave-lap/2+(((orb.t-leave+lap/2)%lap)+lap)%lap; for(let i=-20;i<=20;i++) look(t0+lap*(i/20)*Math.abs(i/20)*.5); for(let k=0,st=lap/40;k<9;k++){ const c=best&&best.t; if(c==null) break; look(c-st); look(c+st); st/=1.7; } return best; }

/* The best orbit to stop in for a trip that leaves again: how it lies, and how long a lap takes. `free`: slowing down costs nothing, the air does it. */
const MARS_SOL=88775, MARS_LAPS=[.5,.6,.7,.8,.9,1,1.1,1.25,1.4,1.6,1.8,2.1];
function farChoose(S,fast,near,W,leave,R,free){
  let best=null; const top=Math.sqrt(fast*fast+2*MARS_MU/MARS_LOW), look=(th,lap)=>{ const x=farStay(S,fast,near,W,leave,th,lap*MARS_SOL,R); if(!x.out) return; const c=x.out.cost+(free?0:top-ocLen(x.orb.v)); if(!best||c<best.c) best={c,th,lap,n:x.n}; };
  for(const lap of MARS_LAPS) for(let i=0;i<36;i++) look(i*Math.PI/18,lap); if(best) for(let k=0,a=Math.PI/36,b=.05;k<4;k++,a/=2,b/=2){ const {th,lap}=best; for(const x of [-a,0,a]) for(const y of [-b,0,b]) if(x||y) look(th+x,Math.max(.45,lap+y)); } return best;
}
/* How near to pass so that the pull of Mars alone turns the path from A to C. */
function farSwing(A,C,mu,near,most){ mu=mu||MARS_MU; const a=ocDot(A,A), c=ocDot(C,C), turn=Math.acos(clampA(ocDot(ocUnit(A),ocUnit(C)),-1,1)), f=r=>Math.asin(1/(1+r*a/mu))+Math.asin(1/(1+r*c/mu)); let lo=near||3.69e6, hi=most||3.5e8; if(f(lo)<turn) return lo; if(f(hi)>turn) return hi; for(let i=0;i<50;i++){ const m=(lo+hi)/2; if(f(m)>turn) lo=m; else hi=m; } return lo; }
/* Which way, far from the Earth, the ship has to go for the world of its trip. */
const marsWay=(trip,t)=>(farLambert('earth',t,tripTo(trip),t+trip.out*OC_DAY)||{}).out;

/* The orbit, by the length of its lap, from which it is cheapest to leave along W about second `leave`. `make(k)`: {legs, ev, orb, t} for laps of k Martian days. {c, b: the burn, T: the tilt before it, x: what was made, k} */
function marsSettle(make,W,leave,first){
  let best=null; const look=k=>{ const x=make(k); if(!x) return; const all=[[farBest(x.orb,W,leave),null]], T=farTilt(x.orb,W,leave); if(T&&T.cost>=1) all.push([farBest(T.s,W,leave),T]); for(const [b,T] of all) if(b){ const c=b.cost+(T?T.cost:0)+x.ev.reduce((n,e)=>n+(e[2]||0),0); if(!best||c<best.c) best={c,b,T,x,k}; } };
  for(const k of first) look(k); for(let k=0,w=.04;best&&k<7;k++,w/=1.8){ const c=best.k; look(Math.max(.4,c-w)); look(c+w); } return best;
}

/* --- the whole trip ---
   `what`: {kind: 'round', 'oneway' or 'flyby' (tripKind), trip, stay: goes into orbit, land, air: brakes in the air}; `park`: the orbit the climb ended in. Null when it cannot be flown that way. */
function marsPlan(what,park,day,soon){
  const T=what.trip, start={t:park.t,b:'earth',p:park.p,v:park.v}, from=park.t+(soon||5400), ta=what.kind==='oneway'?(day+T.out)*OC_DAY-(what.stay?64:2)*3600:from+T.out*OC_DAY, /* one way: settled in by the day it was to be there, with time to climb out of the air first */ legs=[start], ev=[], add=(k,t,dv)=>ev.push({k,t,dv:dv==null?null:Math.round(dv)}), W=farLambert('earth',from,'mars',ta); if(!W) return null;
  const tb=(day+T.days)*OC_DAY-3600; let leave=tb-T.back*OC_DAY, back=T.back?farLambert('mars',what.kind==='flyby'?ta:leave,'earth',tb):null; if(T.back&&!back) return null;
  let R=MARS_LOW, side=farEast(MARS_POLE), C=null; if(what.kind==='flyby'){ R=what.pass||farSwing(W.in,back.out); side=()=>ocCross(W.in,back.out); } else { if(what.air&&what.stay) R=what.skim?skimR(what,'mars',ocLen(W.in)):MARS_AIR; else if(!back) R=what.stay?what.low||R:what.way?wayAim(what,'mars'):R; if(back){ const aim=what.air?T.home:T.stop+T.home, first=leave; for(const d of [0,-15,15]){ /* leaving a little sooner or later can be much cheaper; the day home stays */ const t=first+d*OC_DAY, b=d?farLambert('mars',t,'earth',tb):back, x=b&&t-ta>25*OC_DAY?farChoose(ocUnit(W.in),ocLen(W.in),ta,b.out,t,R,what.air):null; if(x&&(!C||x.c<C.c-40)){ C=x; leave=t; back=b; } if(C&&C.c<=aim+90) break; } if(!C) return null; side=S=>ocMix(C.n,S,-ocDot(S,C.n)); } }
  const go=what.goAt||farWhen(start,from,W.out), H=farHit(moonOn(start,go),'mars',ta,R,side); if(!H) return null; legs.push(H.go,H.mid,H.in); add('go',go,H.cost); const a=moonOn(H.in,H.near), done=home=>({legs,ev,home,low:H.low-MARS_R,to:'mars'});
  const back_=(s,k)=>{ const B=farHit(s,'earth',tb,MOON_DIVE,farEast([0,0,1])); if(!B) return null; const o=moonShape(B.in), home=B.in.t+o.since(MOON_AIR,-1)-o.now; legs.push(B.go,B.mid,B.in); add(k,s.t,B.cost); add('home',home); return done(home); };
  if(what.kind==='flyby') return back_(a,'pass'); if(what.way&&!what.stay) return wayPack(what,{legs,ev},H,done); if(!what.stay){ add('give',H.near); return done(H.near); }
  const slow=(s,far)=>{ const r=ocLen(s.p); return {t:s.t,b:'mars',p:s.p,v:ocTimes(ocUnit(s.v),Math.sqrt(MARS_MU*(2/r-2/(r+far))))}; }, stop=k=>{ const lap=k*MARS_SOL, low=!back&&what.low||MARS_LOW, far=2*Math.cbrt(MARS_MU*lap*lap/(4*Math.PI*Math.PI))-low; let orb=what.air&&what.skim?skimStop(what,a,far):slow(a,far), t=H.near, X={legs:[],ev:[]}; if(!orb) return null; if(what.air){ X.legs.push(orb); if(orb.skim){ for(const e of skimEv(orb)) X.ev.push([e.k,e.t,null]); const q=moonShape(orb); t=orb.t+q.lap/2-q.now; } else { X.ev.push(['stop',t,null]); t+=moonShape(orb).lap/2; } const top=moonOn(orb,t); orb=slow(top,low); X.ev.push(['lift',t,ocLen(ocLess(orb.v,top.v))]); } else X.ev.push(['stop',t,ocLen(ocLess(orb.v,a.v))]); orb.turn=farDrift(orb.p,orb.v); X.legs.push(orb); return Object.assign(X,{orb,t}); };
  /* the lap time is settled last, from where it really came in */
  let X=null, best=null; if(back){ best=marsSettle(stop,back.out,leave,[0,-.12,-.06,.06,.12].map(d=>Math.max(.4,C.lap+d))); if(!best) return null; X=best.x; } else X=stop(what.far?marsLap(what.low||MARS_LOW,what.far):1); if(!X) return null;
  const {orb,t}=X; legs.push(...X.legs); for(const e of X.ev) add(...e); if(!back){ add('give',t+7200); return done(t+7200); }
  const T_=best.T, end=T_?T_.t:best.b.t; if(T_){ legs.push(T_.s); add('turn',T_.t,T_.cost); }
  let L=null; if(what.land){ /* the landing itself: mars-land.js */ L=marsLandPlan(legs,t,end); if(L) for(const e of marsLandEv(L)) add(e.k,e.t,null); else { add('down',t+3*OC_DAY,null); add('climb',end-2*OC_DAY,null); } } const P=back_(best.b.s,'leave'); if(P&&L) P.site=L.site; if(P) P.ev.sort((x,y)=>x.t-y.t); return P;
}

/* --- every world but Mars (OV-W4c-2b, OV-X4a) ---
   A stay is too short for the bulge of a giant to turn the orbit, so its moons do it: passing close to them is how real craft there turn their orbits for almost no fuel. That is kept as one slow, even turn (`turn`), from the way it came in to the way home. For Uranus and Neptune that is generous: only one moon of Neptune is large. Ceres, Pluto, Mercury and Venus have no moon that could: the orbit there is round, and lies in both ways from the start.
   skim: how deep it goes to brake in the air. up: how low it stays after that. slack: how far off the dive may be, m. */
const DEEP_AT={mercury:{},venus:{skim:6.18e6,up:4e7,slack:12000},belt:{},pluto:{},uranus:{skim:2.58e7,up:3e7,slack:1.5e5},neptune:{skim:2.5e7,up:2.7e7,slack:1.5e5},jupiter:{skim:7.17e7,up:1.43e8},saturn:{skim:6.05e7,up:1.507e8}}, DEEP_POLE=worldEq([0,0,1]);
const deepSide=w=>farEast(ocTimes(DEEP_POLE,w&&w.moon&&WORLD_MOONS[w.moon][2]<0?-1:1)); // the way round it comes in: with its moons, and Triton goes the other way
const farAir=to=>to==='mars'||!!DEEP_AT[to].skim; /* for a ship of your own ask ownBrakes() */ // is there air to slow down in
/* The way it goes, far out, on an open path: from the shape of it. */
const farGone=o=>ocTimes(ocMix(ocTimes(o.E,-1/o.e),ocCross(o.n,o.E),Math.sqrt(1-1/(o.e*o.e))),o.fast);
/* The one turn that takes place P and pole n to place Q and pole m: {n: about what, angle}. */
function deepTurn(P,n,Q,m){
  const A=[P,ocCross(n,P),n], B=[Q,ocCross(m,Q),m], M=[0,1,2].map(i=>[0,1,2].map(j=>A.reduce((x,a,k)=>x+B[k][i]*a[j],0))), c=clampA((M[0][0]+M[1][1]+M[2][2]-1)/2,-1,1), w=[M[2][1]-M[1][2],M[0][2]-M[2][0],M[1][0]-M[0][1]]; if(ocLen(w)>1e-6) return {n:ocUnit(w),angle:Math.acos(c)};
  if(c>0) return {n,angle:0}; const i=[0,1,2].reduce((a,k)=>M[k][k]>M[a][a]?k:a,0); return {n:ocUnit([0,1,2].map(k=>M[k][i]+(k===i?1:0))),angle:Math.PI};
}
/* A first guess good enough for the long ways: months pass before a ship is out of a giant's pull, so the path is looked for from where and when it really comes out. */
const deepFlat=r=>{ const c=Math.cos(WORLD_TILT), s=Math.sin(WORLD_TILT); return [r[0],r[1]*c+r[2]*s,r[2]*c-r[1]*s]; };
function deepGuess(a,b,ta){
  const mu=moonMu(a.b), L=farLambert(a.b,a.t,b,ta); if(!L) return null; let C=L.out, v=farAway(a.p,C,mu); for(let i=0;i<8;i++){ const x=farOut({t:a.t,b:a.b,p:a.p,v}); if(!x) return null; const K=tripPath(ocTimes(deepFlat(x.p),1/WORLD_AU),tripBodyAt(b,ta/OC_DAY),(ta-x.t)/OC_DAY); if(!K) break; const d=ocLess(worldEq(ocTimes(K.v1,WORLD_AU/OC_DAY)),x.v); C=ocMix(C,d,1); v=farAway(a.p,C,mu); if(ocLen(d)<.05) break; } return v;
}
/* To world b, nearest at second `at`: its pull hurries the ship, so the aim is moved until the day is right. */
function deepHit(a,b,at,R,side){ let ta=at, H=null; for(let i=0;i<7;i++){ H=farHit(a,b,ta,R,side,deepGuess(a,b,ta)); if(!H) return null; const late=H.near-at; if(Math.abs(late)<1800) break; ta-=late; } return H; }
/* How far out the orbit goes, so that it is at its lowest, where a burn does most, on the day it leaves: `at` when and R how low it comes in, `low` how low it stays, `air` when it slows down in the air first. */
function deepHigh(to,at,R,low,air,leave){
  const mu=TRIP_TO[to].gm, lapOf=(r,f)=>2*Math.PI*Math.sqrt(Math.pow((r+f)/2,3)/mu), first=f=>air?lapOf(R,f)/2:0, half=air?.5:0, W=TRIP_TO[to], far=2*W.a-W.r, N=Math.max(air?0:1,Math.round((leave-at-first(far))/lapOf(low,far)-half)); let lo=low*1.2, hi=FAR_PULL[to]*.4; for(let i=0;i<60;i++){ const f=(lo+hi)/2; if(at+first(f)+(N+half)*lapOf(low,f)<leave) lo=f; else hi=f; } return lo;
}
/* A trip that ends past the world, or in it: ways.js. */
function wayPack(what,A,H,done){ const E=wayEnds(what,H,what.to||tripTo(what.trip)); if(!E) return null; A.ev.push(...E.ev); return Object.assign(done(E.home),{legs:A.legs.concat(E.legs),open:E.open}); }
/* The same as marsPlan, for a world beyond it. */
function deepPlan(what,park,day,soon){
  const T=what.trip, to=tripTo(T), W=TRIP_TO[to], X=DEEP_AT[to], mu=W.gm, start={t:park.t,b:'earth',p:park.p,v:park.v}, from=park.t+(soon||5400), one=what.kind==='oneway', ta=one?(day+T.out)*OC_DAY-(W.early||64)*3600:from+T.out*OC_DAY, tb=(day+T.days)*OC_DAY-3600, ev=[], add=(k,t,dv)=>ev.push({k,t,dv:dv==null?null:Math.round(dv)}), round=W.a<=W.r;
  const L=farLambert('earth',from,to,ta), leave=what.kind==='flyby'?ta:tb-T.back*OC_DAY, back=T.back?farLambert(to,leave,'earth',tb):null; if(!L||T.back&&!back) return null;
  const go=moonOn(start,what.goAt||farWhen(start,from,L.out)), east=deepSide(what), home=(s,k,legs,H)=>{ const B=farHit(s,'earth',tb,MOON_DIVE,farEast([0,0,1]),deepGuess(s,'earth',tb)); if(!B) return null; const o=moonShape(B.in), end=B.in.t+o.since(MOON_AIR,-1)-o.now; return {B,legs:[...legs,B.go,B.mid,B.in],end,low:H.low-WORLD_SIZE[to]*1000,k,t:s.t}; };
  const done=(P,H)=>{ add('go',H.go.t,H.cost); if(P.B){ add(P.k,P.t,P.B.cost); add('home',P.end); } ev.sort((x,y)=>x.t-y.t); return {legs:P.legs,ev,home:P.end,low:P.low,to}; };
  if(what.kind==='flyby'){ const all=b=>b.H.cost+b.P.B.cost; let best=null; for(const d of [0,-30,30,-60,60]){ /* passing sooner or later can be much cheaper; the day home stays */ const at=ta+d*OC_DAY, l=farLambert('earth',from,to,at), b=farLambert(to,at,'earth',tb); if(!l||!b) continue; const g=moonOn(start,what.goAt||farWhen(start,from,l.out)); let A=l.in, C=b.out, B=null; for(let i=0;i<8;i++){ const R=what.pass||farSwing(A,C,mu,W.near,FAR_PULL[to]*.6), n=ocCross(A,C), H=deepHit(g,to,at,R,()=>n); if(!H) break; const s=moonOn(H.in,H.near), P=home(s,'pass',[start,H.go,H.mid,H.in],H); if(!P) break; if(!B||P.B.cost<B.P.B.cost) B={P,H}; if(P.B.cost<25) break; A=ocTimes(H.S,H.fast); C=farGone(moonShape(P.B.go)); } if(B&&(!best||all(B)<all(best))) best=B; if(best&&all(best)<T.leave+T.home+250) break; } return best&&done(best.P,best.H); }
  const open=!!what.way&&!what.stay, air=!open&&what.air&&X.skim, low=what.low||(air?X.up:W.r), R=open?wayAim(what,to):air?what.skim?skimR(what,to,ocLen(L.in)):X.skim:low, n=round&&back&&ocLen(ocCross(ocUnit(L.in),ocUnit(back.out)))>.02?(c=>ocDot(c,DEEP_POLE)<0?ocTimes(c,-1):c)(ocUnit(ocCross(L.in,back.out))):null, H=deepHit(go,to,ta,R,n?S=>ocMix(n,S,-ocDot(S,n)):east); if(!H) return null; if(open) return wayPack(what,{legs:[start,H.go,H.mid,H.in],ev},H,home=>{ add('go',H.go.t,H.cost); ev.sort((x,y)=>x.t-y.t); return {legs:null,ev,home,low:H.low-WORLD_SIZE[to]*1000,to}; });
  const a=moonOn(H.in,H.near), legs=[start,H.go,H.mid,H.in], put=(s,far,b)=>({t:s.t,b:to,p:s.p,v:ocTimes(ocUnit(s.v),Math.sqrt(mu*(2/ocLen(s.p)-2/(ocLen(s.p)+far))))}), lapOf=(r,f)=>2*Math.PI*Math.sqrt(Math.pow((r+f)/2,3)/mu);
  let far=!back&&what.far||(round?low:2*W.a-W.r); const first=f=>air?lapOf(R,f)/2:0; if(back&&!round&&!what.moon) far=deepHigh(to,H.near,R,low,air,leave);
  let orb=air&&what.skim?skimStop(what,a,far):put(a,far), t=H.near; if(!orb) return null; if(orb.skim) for(const e of skimEv(orb)) add(e.k,e.t,null); else add('stop',t,air?null:ocLen(ocLess(orb.v,a.v))); legs.push(orb); if(air){ if(orb.skim){ const q=moonShape(orb); t=orb.t+q.lap/2-q.now; } else t+=first(far); const top=moonOn(orb,t); orb=put(top,low); add('lift',t,ocLen(ocLess(orb.v,top.v))); legs.push(orb); }
  if(what.moon){ /* on to one of its moons: moonlets.js */ const w=Object.assign({},what,{to}), A=moonletVia(w,{legs:[orb],ev:[],orb,t},back?leave:null), Y=A&&(back?deepOut(w,A,tb,t,Infinity,1e6):A); if(!Y) return null; for(const e of Y.ev) add(e.k,e.t,e.dv); if(!back&&!what.hit) add('give',Y.t+7200); const end=back?Y.home:what.hit?Y.t:Y.t+7200; if(back) add('home',end); return done({legs:legs.slice(0,-1).concat(Y.legs),end,low:H.low-WORLD_SIZE[to]*1000},H); }
  if(!back){ add('give',t+7200); return done({legs,end:t+7200,low:H.low-WORLD_SIZE[to]*1000},H); }
  if(what.land){ add('down',t+(leave-t)*.2,null); add('climb',t+(leave-t)*.8,null); }
  const Y=deepLeave(orb,to,leave,tb,back); return Y&&done({B:Y.B,legs:legs.slice(0,-1).concat(Y.legs),end:Y.end,low:H.low-WORLD_SIZE[to]*1000,k:'leave',t:Y.t},H);
}
/* Home from orbit `orb` round world `to`, leaving about second `leave` and there by tb: {legs: from that orbit on, B: the burn, t, end}, or null. In a long orbit it leaves when it is lowest, and the moons have turned the orbit by then. */
function deepLeave(orb,to,leave,tb,back){
  back=back||farLambert(to,leave,'earth',tb); if(!back) return null; const W=TRIP_TO[to], mu=W.gm, o=moonShape(orb), low=o.near, east=farEast(ocTimes(DEEP_POLE,ocDot(o.n,DEEP_POLE)<0?-1:1)), home=(s,first)=>{ const B=farHit(s,'earth',tb,MOON_DIVE,farEast([0,0,1]),deepGuess(s,'earth',tb)); if(!B) return null; const q=moonShape(B.in); return {B,legs:[first,B.go,B.mid,B.in],end:B.in.t+q.since(MOON_AIR,-1)-q.now,t:s.t}; };
  if(W.a<=W.r) return home(moonOn(orb,farWhen(orb,Math.max(orb.t+600,leave-o.lap/2),back.out)),orb);
  if(Math.abs(orb.t-o.now-leave)%o.lap>60){ const k=Math.max(1,Math.round((leave-orb.t+o.now)/o.lap)); leave=orb.t-o.now+k*o.lap; }
  let C=back.out, best=null; const free=moonOn(orb,leave); for(let i=0;i<6;i++){ const m=ocUnit(east(ocUnit(C))), s=ocUnit(C), w=ocLen(C), e=1+low*w*w/mu, Q=ocMix(ocTimes(s,-1/e),ocCross(m,s),-Math.sqrt(1-1/(e*e))), K=deepTurn(ocUnit(free.p),o.n,Q,m); orb.turn={n:K.n,node:0,axis:K.angle/(leave-orb.t)}; const P=home(moonOn(orb,leave),Object.assign({},orb,{turn:Object.assign({},orb.turn)})); if(!P) break; if(!best||P.B.cost<best.B.cost-1) best=P; else break; C=farGone(moonShape(P.B.go)); } return best;
}
