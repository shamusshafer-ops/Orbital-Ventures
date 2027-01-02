/* ---------- OV-E6b: slowing down in the air to stay ----------
   Aerocapture, flown. A ship of your own that carries a brake shield dips once into the air of a planet and comes out again slow enough to stay. skimRun() is the only physics: pull, drag, a little lift, and the turning air.
   The ship cannot choose how hard the air brakes, only which way its lift points: `u` is 1 straight up (out of the air again sooner), -1 straight down (deeper), 0 to the side. The autopilot looks for the one `u` that brings it out on the orbit that was planned (skimFind); by hand it is yours.
   What was flown is kept on the leg that begins where the ship comes out: leg.skim {b, B: the ship as the air meets it, t0, s: where it went in, far: the highest point it aims at, hand: [[second, u]], u}. moonLegAt() asks skimAt() while the pass lasts. Everything else there is to know is worked out from that, never stored.
   RULE: no chance. skimRun() judges the plan, the warning and the flight alike, so a pass that would burn is never offered. Missions slow down as they always did: their ships were made for it.
   The air up there is that of each world's upper layers, estimated from probes and occultations. That of Mars is the one the landers meet (ground.js); that of Venus is thinner, because the single layer the landers fall through is far too thick so high. */
const SKIM_AIR={ // rho: kg/m³ where h is h0; H: m in which it falls by e; top: m up where it begins; heat: of a round nose (Sutton and Graves); glow: m/s above which hot gas itself shines on the shield and adds to that; spin: rad/s
  venus:{rho:7.9e-5,h0:1e5,H:4000,top:138e3,heat:1.896e-4,glow:13000,spin:-2.99e-7},mars:{rho:.0158,h0:0,H:11100,top:135e3,heat:1.9027e-4,glow:9000,spin:7.088e-5},
  jupiter:{rho:.16,h0:0,H:27000,top:4e5,heat:6.6e-5,glow:42000,spin:1.7585e-4},saturn:{rho:.19,h0:0,H:59500,top:9e5,heat:6.6e-5,glow:42000,spin:1.6378e-4},
  uranus:{rho:.42,h0:0,H:27700,top:4.5e5,heat:6.6e-5,glow:42000,spin:0},neptune:{rho:.45,h0:0,H:20000,top:3.3e5,heat:6.6e-5,glow:42000,spin:1.083e-4}};
/* The brake shield. load: kg of ship on each m² times its drag, for which it is made; each: kg/m² that it weighs; lift: as a share of the drag; flux: W/m² at most. It glows away all the heat it takes in, so it does not wear. */
const BRAKE={name:'Deployable carbon-fabric aeroshell',load:70,each:9,lift:.2,flux:2.5e6,cd:1.5,price:.006};
/* For its card (part-info.js). */
const BRAKE_PART={name:BRAKE.name,about:'An umbrella of woven carbon that opens in front of a ship. In the thin upper atmosphere it takes enough speed off for the ship to stay.'};
const skimRho=(A,h)=>A.rho*Math.exp(-(h-A.h0)/A.H), skimPole=b=>b==='mars'?MARS_POLE:DEEP_POLE;
/* W/m² on the nose of the shield. */
const skimHot=(A,B,rho,v)=>A.heat*Math.sqrt(rho/B.nose)*v*v*v*(1+Math.pow(v/A.glow,8)*.5);
/* Through the air from s {t, p, v}. uAt(t): which way its lift points.  {out: 'orbit'|'away'|'down'|'burnt'|'crushed', t, s, far, pts, flux, g, low}. `free`: look only where it comes out, not whether it lives. */
function skimRun(b,B,s,uAt,free,keep){
  const A=SKIM_AIR[b], R=farBall(b), mu=moonMu(b), pole=skimPole(b), top=R+A.top; let p=s.p.slice(), v=s.v.slice(), t=s.t, n=0, flux=0, g=0, low=1e12; const pts=keep?[]:null, X={};
  const pull=(p,v,u)=>{ const r=ocLen(p), w=ocLess(v,ocTimes(ocCross(pole,p),A.spin)), W=ocLen(w), rho=skimRho(A,Math.max(0,r-R)), d=rho*W*B.A*B.cd/2/B.kg, up=ocTimes(p,1/r), f=ocTimes(w,1/W), l=ocUnit(ocMix(up,f,-ocDot(up,f))); X.r=r; X.w=W; X.rho=rho; X.g=d*W*Math.sqrt(1+B.lift*B.lift)/G0; return ocMix(ocMix(ocTimes(p,-mu/(r*r*r)),w,-d),l,d*W*B.lift*u); };
  const done=out=>{ const o=moonShape({t,b,p,v}); return {out:out||(o.far<FAR_PULL[b]&&Number.isFinite(o.lap)?'orbit':'away'),t,s:{t,b,p,v},far:Number.isFinite(o.lap)?o.far:Infinity,near:o.near,pts,flux,g,low:low-R}; };
  while(n++<9000){
    const u=clampA(uAt(t),-1,1), a=pull(p,v,u), q=skimHot(A,B,X.rho,X.w), h=X.rho<1e-9?4:clampA(A.H/Math.max(1,Math.abs(ocDot(v,p))/X.r)/14,.25,b==='mars'||b==='venus'?1.5:1.2); low=Math.min(low,X.r); flux=Math.max(flux,q); g=Math.max(g,X.g); if(pts) pts.push({t,p,v,u,g:X.g,hot:q,rho:X.rho,w:X.w});
    if(!free){ if(q>B.flux) return done('burnt'); if(B.bears&&X.g>B.bears) return done('crushed'); }
    const pm=ocMix(p,v,h/2), vm=ocMix(v,a,h/2), am=pull(pm,vm,u); p=ocMix(p,vm,h); v=ocMix(v,am,h); t+=h; const r=ocLen(p); if(r>top&&ocDot(p,v)>0) return done(); if(r<R+A.H*.5||X.w<900||ocDot(v,v)<mu/r*.45) return done('down');
  } return done('down');
}
/* The one way to hold it that brings it out with its highest point at `far`: {u, X: how it goes}, or null when neither way will do. */
function skimFind(b,B,s,far,from){
  const at=u=>skimRun(b,B,s,from?t=>{ const h=from(t); return h==null?u:h; }:()=>u,true), high=x=>x.out==='down'?0:x.far; let lo=-1, hi=1, a=at(lo), c=at(hi); if(high(a)>far||high(c)<far) return null; let X=c; for(let i=0;i<22;i++){ const m=(lo+hi)/2; X=at(m); if(Math.abs(high(X)-far)<Math.max(2000,far*1e-4)) return {u:m,X}; if(high(X)>far) hi=m; else lo=m; } return {u:(lo+hi)/2,X};
}
/* Where a path that comes in with `fast` m/s far out is at the top of the air, when it aims R from the middle: in the plane of the planet's turn. */
function skimIn(b,fast,R,t){
  const mu=moonMu(b), A=SKIM_AIR[b], top=farBall(b)+A.top, v=Math.sqrt(fast*fast+2*mu/top), side=R*Math.sqrt(fast*fast+2*mu/R)/top, n=skimPole(b), x=ocUnit(ocCross(n,Math.abs(n[0])<.9?[1,0,0]:[0,1,0])), y=ocCross(n,x); return R>=top?null:{t:t||0,b,p:ocTimes(x,top),v:ocMix(ocTimes(y,side*(A.spin<0?-1:1)),x,-Math.sqrt(Math.max(0,v*v-side*side)))};
}
/* How near to the middle it must aim so that the air alone, its lift held to the side, does what is wanted. Kept. */
const _skimAims=new Map();
function skimAim(b,B,fast,far){
  const key=[b,B.kg,B.A,B.lift,Math.round(fast/20),Math.round(Math.log(far)*40)].join(), had=_skimAims.get(key); if(had!=null) return had; const A=SKIM_AIR[b], R=farBall(b); let lo=R+A.H*.6, hi=R+A.top-100; for(let i=0;i<24;i++){ const m=(lo+hi)/2, x=skimRun(b,B,skimIn(b,fast,m),()=>0,true); if(x.out==='down'||x.far<far) lo=m; else hi=m; } if(_skimAims.size>300) _skimAims.clear(); _skimAims.set(key,(lo+hi)/2); return (lo+hi)/2;
}

/* --- the ship --- */
/* The brake for a ship of so many tonnes: {wide: m, kg}. */
const brakeFor=t=>{ const A=t*1000/(BRAKE.cd*BRAKE.load), wide=Math.ceil(Math.sqrt(A*4/Math.PI)*10)/10; return {wide,kg:Math.round(Math.PI/4*wide*wide*BRAKE.each+12)}; }, brakeOpen=()=>!!state.research.aerocapture;
/* That of a ship being planned, made for it with its tanks half full, or null. */
const freeBrake=m=>isFree(m)&&m.free.brake?brakeFor((m.free.seats?capStockKg(m.free.seats)/1000+1:FREE_POD)+(m.free.go?inSpaceDry(m.free.go)+m.free.go.prop*.5:0)+groundFreight(m.free.land)):null;
/* The ship as the air there meets it, when it burned so many m/s to leave the Earth. */
function skimBody(a,leave){
  const R=a.resources, crew=a.crewId, k=a.plan?{wide:brakeFor(20).wide}:R.brake, kg=a.plan?2e4:Math.max(ocDry(a),(ocDry(a)+Math.max(0,R.fuel||0))*Math.exp(-(leave||3800)/ocVe(a)))*1000, A=Math.PI/4*k.wide*k.wide; return {kg:Math.round(kg),A:Math.round(A*10)/10,wide:k.wide,cd:BRAKE.cd,lift:BRAKE.lift,nose:Math.round(k.wide*25)/100,flux:BRAKE.flux,...(crew?{bears:capBears(200)}:null)};
}
/* Can it slow down in the air there at all? Tried once with the speed that ships usually come in with. */
const SKIM_FAST={venus:3600,mars:3200,jupiter:6500,saturn:6500,uranus:9000,neptune:11000};
const skimFits=(a,to)=>{ if(!SKIM_AIR[to]) return false; const B=skimBody(a), x=skimRun(to,B,skimIn(to,SKIM_FAST[to],skimAim(to,B,SKIM_FAST[to],skimFar(to))),()=>0,false); return x.out==='orbit'; }, skimFar=to=>2*TRIP_TO[to].a-TRIP_TO[to].r;

/* --- in a plan --- */
/* Into orbit through the air, from any place `a` of the path that comes in. The leg from where it comes out, with its highest point at `far`, or null. */
function skimStop(w,a,far){
  const b=a.b, o=moonShape(a), top=farBall(b)+SKIM_AIR[b].top; if(!(o.near<top)||!Number.isFinite(far)) return null; const s=moonOn(a,a.t+o.since(top,-1)-o.now), f=skimFind(b,w.skim,s,far); if(!f||f.X.out!=='orbit') return null;
  const x=f.X.s; return {t:x.t,b,p:x.p,v:x.v,skim:{b,B:w.skim,t0:s.t,s:{t:s.t,p:s.p,v:s.v},far,hand:[[s.t,f.u]]}};
}
/* An orbit that still dips into the air: the burn at its next highest point that lifts it out. {orb, e} or null. */
function skimClimb(w,s){ const A=SKIM_AIR[s.b], o=moonShape(s); if(!A||!Number.isFinite(o.lap)||o.near>farBall(s.b)+A.top) return null; let wait=o.lap/2-o.now; while(wait<60) wait+=o.lap; const a=moonOn(s,s.t+wait), r=ocLen(a.p), low=Math.min(r,w.low||(s.b==='mars'?MARS_LOW:DEEP_AT[s.b].up||TRIP_TO[s.b].r)), orb={t:a.t,b:s.b,p:a.p,v:ocTimes(ocUnit(a.v),Math.sqrt(moonMu(s.b)*(2/r-2/(r+low))))}; if(s.b==='mars') orb.turn=farDrift(orb.p,orb.v); return {orb,e:{k:'lift',t:a.t,dv:ocLen(ocLess(orb.v,a.v))}}; }
/* How near to the middle it aims, and whether the way it comes in will do. */
const skimR=(w,b,fast)=>w.skim.R=skimAim(b,w.skim,fast,skimFar(b)), skimOk=(w,a)=>!!skimStop(w,a,skimFar(a.b));
const skimEv=orb=>[{k:'dip',t:orb.skim.t0,dv:null},{k:'stop',t:orb.t,dv:null}];

/* --- while it is flown --- */
const skimLeg=(P,t)=>P.legs.find(l=>l.skim&&t>=l.skim.t0&&t<l.t)||null, skimHeld=K=>t=>{ let u=K.hand[0][1]; for(const h of K.hand) if(h[0]<=t) u=h[1]; return u; };
const _skimRuns=new WeakMap();
/* The pass as it will be if nobody changes his mind. `live`: with what would end it. */
function skimWay(l){ const K=l.skim, key=JSON.stringify(K.hand), had=_skimRuns.get(K); if(had&&had.key===key) return had.X; const X=skimRun(K.b,K.B,{t:K.t0,p:K.s.p,v:K.s.v},skimHeld(K),false,true); _skimRuns.set(K,{key,X}); return X; }
/* Where it is at second t of it: {t, b, p, v, u, g, hot, rho, w}. Smooth between two steps. */
function skimAt(l,t){
  const L=skimWay(l).pts; let lo=0, hi=L.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(L[m].t<=t) lo=m; else hi=m; } const A=L[lo], B=L[hi], E=skimWay(l).s, C=t>L[L.length-1].t?Object.assign({},L[L.length-1],{t:E.t,p:E.p,v:E.v}):B, D=C===B?A:L[L.length-1], h=Math.max(1e-6,C.t-D.t), f=clampA((t-D.t)/h,0,1), f2=f*f, f3=f2*f, mix=k=>D[k]+(C[k]-D[k])*f;
  return {t,b:l.b,p:[0,1,2].map(i=>D.p[i]*(2*f3-3*f2+1)+D.v[i]*h*(f3-2*f2+f)+C.p[i]*(3*f2-2*f3)+C.v[i]*h*(f3-f2)),v:ocMix(ocTimes(D.v,1-f),C.v,f),u:skimHeld(l.skim)(t),g:mix('g'),hot:mix('hot'),rho:mix('rho'),w:mix('w')};
}
/* What ends badly, in words. */
const SKIM_ENDS={burnt:b=>`its aeroshell got hotter than it can bear in the atmosphere of ${TRIP_TO[b].name}.`,crushed:b=>`the air of ${TRIP_TO[b].name} pressed harder than a crew can bear.`,down:b=>`it came too deep into the atmosphere of ${TRIP_TO[b].name} and never came out again.`};
/* After an order: what becomes of the trip. The rest of it is planned again when it is out of the air. */
function skimSettle(rec,l){
  const P=moonOf(rec), X=skimWay(l), i=P.legs.indexOf(l), ctx=rec.ctx; Object.assign(l,{t:X.t,p:X.s.p,v:X.s.v}); delete l.turn; P.legs=P.legs.slice(0,i+1); P.ev=P.ev.filter(e=>e.done||e.k==='dip'); P.redo=l.t; P.home=l.t+OWN_STAYS; delete P.short; delete P.stop; ctx.outcome=Object.assign({},P.given||{kind:'success'}); _marsLines.delete(P);
  if(X.out==='orbit') P.ev.push({k:'stop',t:l.t,dv:null}); else if(X.out!=='away'){ delete P.redo; P.stop=X.t; P.home=X.t+OC_DAY; Object.assign(ctx.outcome,{kind:'loss',subsystem:'deep_propulsion',failPhase:'deep',certain:'flown',nearMiss:null,story:SKIM_ENDS[X.out](l.b)}); } rec.arriveAbs=Math.ceil((P.stop||P.home)/OC_DAY); return X;
}
/* Hold it so from now on. */
function skimHold(rec,u){ const P=moonOf(rec), l=skimNear(P,ocNow()); if(!l) return null; const K=l.skim, t=Math.max(ocNow(),K.t0); u=Math.round(clampA(u,-1,1)*100)/100; K.hand=K.hand.filter(h=>h[0]<t).concat([[t,u]]); return skimSettle(rec,l); }
/* The autopilot has it: it looks for the one way to hold it from here. When none will do, it does what comes nearest. */
function skimAuto(rec){
  const P=moonOf(rec), l=skimNear(P,ocNow()); if(!l) return null; const K=l.skim, t=Math.max(ocNow(),K.t0), was=K.hand.filter(h=>h[0]<t), f=skimFind(K.b,K.B,{t:K.t0,p:K.s.p,v:K.s.v},K.far,x=>{ if(x>=t) return null; let u=K.hand[0][1]; for(const h of was) if(h[0]<=x) u=h[1]; return u; });
  let u=f&&f.u; if(u==null){ const up=skimRun(K.b,K.B,{t:K.t0,p:K.s.p,v:K.s.v},x=>x<t?skimHeld({hand:was.length?was:K.hand})(x):1,true); u=up.far<K.far||up.out==='down'?1:-1; } K.hand=was.concat([[t,u]]); return skimSettle(rec,l);
}
/* Called as time passes: out of the air, the rest of the trip is worked out again. */
function skimMarks(rec,now){
  const P=moonOf(rec); if(!P.redo) return; if(now<P.redo){ if(!(worldView&&worldView.skim===rec.id)&&!P.given_){ P.given_=true; skimAuto(rec); } return; } const l=P.legs[P.legs.length-1], e=P.ev.find(x=>x.k==='stop'&&!x.done); delete P.redo; delete P.given_; if(e){ e.done=true; log('note',moonSay(P,'stop').log(rec.name)); } else log('note',`${rec.name} came out of the atmosphere of ${farName(P)} too fast to stay.`); moonAgain(rec,moonOn(l,Math.max(now,l.t)));
}
/* What is said before it goes, when it would not live; or ''. */
function skimWhy(P){ const l=P.legs.find(x=>x.skim), X=l&&skimWay(l); return !X||X.out==='orbit'?'':`It would not get through the air: ${SKIM_ENDS[X.out](l.b)}`; }
const skimSay=(P,k)=>({dip:{name:`Into the atmosphere of ${farName(P)}`,ask:`It comes to ${farName(P)} today and brakes in its atmosphere. It is through in some minutes. You can fly it yourself.`,log:n=>`${n} has gone into the atmosphere of ${farName(P)}.`},stop:{name:'Out of the air, into orbit',log:n=>`${n} came out of the atmosphere of ${farName(P)}, slow enough to stay.`}})[k];
