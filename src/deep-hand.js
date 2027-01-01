/* ---------- OV-X3, OV-X4a: by hand to every world but Mars ----------
   The others can be flown as Mars can (planet-hand.js, with the controls of moon-hand.js). Here is the rest of such a trip worked out from wherever the craft is: deepRest() is to these worlds what marsRest() is to Mars.
   What is different so far out: a giant hurries a ship for weeks before it arrives, so the aim is moved until the day is right (deepFix); its moons turn the orbit there for the way home (deepLeave in planet-trip.js); and Ceres hardly pulls at all. No random numbers. */
const DEEP_SKIM=4e5, DEEP_ROOM=[.8,1.3], DEEP_FIX_DAYS=[0,-15,15,40,80], DEEP_FIX_LAST=5*OC_DAY; // m that a dive into the air may be off; how much lower or higher than planned is good enough to stop from; days sooner or later it may get there; how long before the pull takes hold a small error is set right
const deepGood=(w,low,in_)=>{ const X=DEEP_AT[w.to], r=w.low||TRIP_TO[w.to].r; if(w.air&&w.skim) return skimOk(w,in_); return w.air&&X.skim?Math.abs(low-X.skim)<(X.slack||DEEP_SKIM):low>r*(w.low?.95:DEEP_ROOM[0])&&low<r*(w.low?1.05:DEEP_ROOM[1]); };
/* Round the Sun: the push that passes the world of the trip at R, nearest at second `at`. As farFix. */
function deepFix(s,to,tf,at,R,side){
  const Q=farSun(s,to); if(!Q) return null; const t=Math.max(tf,Q.s.t+(Q.s===s?0:OC_DAY)); if(at-t<2*OC_DAY) return null; const a=moonOn(Q.s,t); let ta=at, H=null, v=null;
  for(let i=0;i<8;i++){ const miss=ocLen(ocLess(moonOn(Q.s,ta).p,worldHelio(to,ta))), all=v?[v]:miss<3e10?[a.v,sunGuess(a,to,ta)]:[sunGuess(a,to,ta),a.v]; let x=null; for(const g of all) if(!x&&g) x=farHit(a,to,ta,R,side,g); if(!x) return null; H=x; v=x.go.v; const late=H.near-at; if(Math.abs(late)<600) break; ta-=late; }
  if(Math.abs(H.low-R)>Math.max(4000,R*.003)) return null; return {legs:Q.legs.concat(H.go,H.in),ev:[{k:'fix',t,dv:H.cost}],in:H.in,near:H.near,low:H.low,S:H.S,fast:H.fast,n:moonShape(H.in).n,cost:H.cost};
}
/* The cheapest of the days it may be done; and when little is wrong, shortly before the pull takes hold. */
function deepFixes(s,to,days,R,side){
  let best=null; for(const at of days){ const x=deepFix(s,to,s.t+1800,at,R,side); if(x&&(!best||x.cost<best.x.cost)) best={x,at}; if(best&&best.x.cost<3) break; } if(!best) return null; const last=best.x.in.t-DEEP_FIX_LAST; if(best.x.cost<2&&last>s.t+10*OC_DAY){ const y=deepFix(s,to,last,best.at,R,side); if(y&&y.cost<8) return y; } return best.x;
}
/* Into orbit from place `a`, the lowest of the way in: braking with the engine, or in the air and up out of it again. `leave`: the second it should be low again to go home, or null. {legs, ev, orb, t} */
function deepIn(w,a,leave){
  const W=TRIP_TO[w.to], X=DEEP_AT[w.to], mu=W.gm, air=w.air&&X.skim, r=ocLen(a.p), low=air?w.low||X.up:r, flat=W.a<=W.r, put=(s,far)=>({t:s.t,b:w.to,p:s.p,v:ocTimes(ocUnit(s.v),Math.sqrt(mu*(2/ocLen(s.p)-2/(ocLen(s.p)+far))))}); let far=!w.home&&w.far||(flat?(air?w.low||W.r:r):2*W.a-W.r); if(leave&&!flat) far=deepHigh(w.to,a.t,r,low,air,leave);
  let orb=air&&w.skim?skimStop(w,a,far):put(a,far); if(!orb) return null; const legs=[orb], ev=orb.skim?skimEv(orb):[{k:'stop',t:a.t,dv:air?null:ocLen(ocLess(orb.v,a.v))}]; if(air){ const q=moonShape(orb), top=moonOn(orb,orb.skim?orb.t+q.lap/2-q.now:a.t+q.lap/2); orb=put(top,low); ev.push({k:'lift',t:top.t,dv:ocLen(ocLess(orb.v,top.v))}); legs.push(orb); } return {legs,ev,orb,t:orb.t};
}
/* It went past its lowest place without slowing down, and is still near: into an orbit from here. */
function deepLate(w,s){
  const W=TRIP_TO[w.to], mu=W.gm, a=moonOn(s,s.t+240), r=ocLen(a.p), u=ocUnit(a.p), vr=ocDot(a.v,u), low=Math.min(r,Math.max(moonShape(s).near,W.r)), far=Math.max(r*1.05,W.a<=W.r?low:2*W.a-W.r), A=(low+far)/2, e=1-low/A, vt=Math.sqrt(mu*A*(1-e*e))/r, up=Math.sqrt(Math.max(0,mu*(2/r-1/A)-vt*vt))*(vr<0?-1:1), v=ocMix(ocTimes(ocUnit(ocMix(a.v,u,-vr)),vt),u,up), orb={t:a.t,b:w.to,p:a.p,v}; return {legs:[orb],ev:[{k:'stop',t:a.t,dv:ocLen(ocLess(v,a.v))}],orb,t:a.t};
}
/* In orbit already. One that dips into the air is lifted at its next highest place. */
function deepHeld(w,s){
  const o=moonShape(s), W=TRIP_TO[w.to], none={legs:[],ev:[],orb:Object.assign({},s,{turn:null}),t:s.t}; if(o.near>wayFloor(w.to)+farBall(w.to)*.012) return none;
  const a=moonOn(s,s.t+(o.lap/2-o.now+o.lap)%o.lap), r=ocLen(a.p), low=Math.min(r,DEEP_AT[w.to].up||W.r), orb={t:a.t,b:w.to,p:a.p,v:ocTimes(ocUnit(a.v),Math.sqrt(W.gm*(2/r-2/(r+low))))}; return {legs:[orb],ev:[{k:'lift',t:a.t,dv:ocLen(ocLess(orb.v,a.v))}],orb,t:a.t};
}
/* Home from the orbit in A (deepIn, deepLate or deepHeld), about second tb: the lap to leave on and the day to be home that ask least. As marsLeave. */
function deepOut(w,A,tb,s0,by,fuel){
  const W=TRIP_TO[w.to], mu=W.gm, plan=tb-w.trip.back*OC_DAY, o=moonShape(A.orb), flat=W.a<=W.r, spent=moonNeed(A.ev), first=Math.max(plan,A.t+(flat?2*OC_DAY:.3*o.lap)), laps=flat||o.lap<4*OC_DAY||o.lap>250*OC_DAY?[0,20*OC_DAY,40*OC_DAY]:[-o.lap,0,o.lap], all=[];
  for(const d of laps) for(const h of [0,15,30]){ let t=first+d; if(!flat){ t=A.orb.t-o.now+Math.max(1,Math.round((t-A.orb.t+o.now)/o.lap))*o.lap; } const end=tb+h*OC_DAY; if(t<Math.max(s0,A.t)+3600||end>=by||end-t<50*OC_DAY) continue; const b=farLambert(w.to,t,'earth',end); if(!b) continue; const c=ocLen(b.out), r=o.near, dv=Math.sqrt(c*c+2*mu/r)-Math.sqrt(mu*(2/r-1/o.a)), over=spent+dv-(fuel-MARS_KEEP); all.push({t,end,w:over<=0?dv+h*MARS_DAY_WORTH[0]:dv+over*20+h*MARS_DAY_WORTH[1]+1e3}); }
  all.sort((x,y)=>x.w-y.w); let n=0; for(const q of all){ if(n++>8) break; const X=deepLeave(Object.assign({},A.orb,{turn:null}),w.to,q.t,q.end); if(!X||!(X.t>s0+30)||Math.abs(X.B.low-MOON_DIVE)>7000) continue; const ev=A.ev.concat({k:'leave',t:X.t,dv:X.B.cost}), legs=A.legs.slice(); if(legs.length) legs.pop(); return {legs:legs.concat(X.legs),ev,home:X.end,cost:moonNeed(ev),t:A.t,end:X.t}; } return null;
}
/* The burn at `s` that goes home for second tb. As marsGoHome. */
function deepGoHome(s,tb){ const B=farHit(s,'earth',tb,MOON_DIVE,farEast([0,0,1]),deepGuess(s,'earth',tb)); if(!B||Math.abs(B.low-MOON_DIVE)>4000) return null; const o=moonShape(B.in); return {legs:[B.go,B.mid,B.in],go:B.go,home:B.in.t+o.since(MOON_AIR,-1)-o.now,cost:B.cost}; }
/* What is still to come: as marsRest. */
function deepRest(w,did,s,P,job,by){
  const T=w.trip, to=w.to, W=TRIP_TO[to], day=P.day, tb=(day+T.days)*OC_DAY-3600, o=moonShape(s), here=s.b===to, bound=here&&o.far<FAR_PULL[to], done=w.stay?(w.moon?did.moor:did.stop)&&(!w.land||did.down):did.pass, pack=(legs,ev,home)=>({legs,ev,home,cost:moonNeed(ev)}), join=(A,B)=>B&&pack(A.legs.concat(B.legs),A.ev.concat(B.ev),B.home);
  const lander=R=>{ if(!R||!w.land||did.climb||!did.down&&!job) return R; const ev=[], span=R.end-R.t; if(span<2*OC_DAY) return did.down?R:null; if(!did.down) ev.push({k:'down',t:R.t+span*.2,dv:null}); ev.push({k:'climb',t:Math.max(R.t+span*.8,s.t+3600),dv:null}); R.ev=R.ev.concat(ev).sort((a,b)=>a.t-b.t); return R; };
  { const M=moonletRest(w,did,s,P,job,by); if(M!==undefined) return M; }
  if(done&&!w.home) return pack([],[{k:'give',t:s.t+7200,dv:null}],s.t+7200);
  if(bound&&(did.stop||!job)) return w.home?lander(deepOut(w,deepRound(w,deepHeld(w,s)),tb,s.t,by,P.fuel)):null;
  if(done||!job||did.leave) return !w.home||job&&!done?null:marsBack(s,tb,by,0,to); if(did.pass) return null;
  /* still round the Earth: the whole trip again, from this orbit */
  if(s.b==='earth'&&o.far<FAR_PULL.earth&&!did.go){ if(o.near<MOON_AIR) return null; const G=deepPlan(w,s,day,900); return G&&pack(G.legs.slice(1),G.ev,G.home); }
  /* on the way there, or going past */
  const past=here&&o.now>=0, at=P.at||(day+T.out)*OC_DAY, N=past?null:farComes(s,to,to,at+200*OC_DAY), days=(N?[N.near]:[]).concat(DEEP_FIX_DAYS.map(d=>at+d*OC_DAY).filter(t=>t>s.t+3*OC_DAY));
  if(!w.stay){ if(past) return null;
    if(!w.home){ const good=x=>x.low>W.near*.8&&x.low<FAR_PULL[to]*.6, R=W.near||W.r, x=N&&good(N)?N:here?farNudge(s,R):deepFixes(s,to,days,R,deepSide(w)); return x&&pack(x.legs,x.ev.concat({k:'give',t:x.near,dv:null}),x.near); }
    const swing=x=>{ if(!x||x.low<wayFloor(to)+farBall(to)*.02) return null; const H=deepGoHome(moonOn(x.in,x.near),tb); return H&&Object.assign(pack(x.legs.concat(H.legs),x.ev.concat({k:'pass',t:x.near,dv:H.cost}),H.home),{H,x}); }; let best=swing(N); if(best&&best.cost<=25) return best;
    for(const ta of N?[N.near]:days.slice(0,3)){ const back=farLambert(to,ta,'earth',tb), I=N?ocTimes(N.S,N.fast):(farLambert('earth',day*OC_DAY,to,ta)||{}).in; if(!back||!I) continue; let A=I, C=back.out, was=Infinity; for(let i=0;i<6;i++){ const R=farSwing(A,C,W.gm,W.near,FAR_PULL[to]*.6), n=ocCross(A,C), y=swing(here?farNudge(s,R):deepFixes(s,to,[ta],R,()=>n)); if(!y) break; if(!best||y.cost<best.cost) best=y; if(y.H.cost<25||y.cost>was-1) break; was=y.cost; A=ocTimes(y.x.S,y.x.fast); C=farGone(moonShape(y.H.go)); } if(best) break; } return best;
  }
  const leave=w.home?tb-T.back*OC_DAY:null; let x=null, A=null; if(past) A=deepLate(w,s);
  else{ const R=w.air&&w.skim?N?skimR(w,to,N.fast):w.skim.R:w.air&&DEEP_AT[to].skim||w.low||W.r; if(N&&deepGood(w,N.low,N.in)) x=N; else if(here) x=farNudge(s,R); else{ let side=deepSide(w); if(leave&&W.a<=W.r){ /* round Ceres it stays as it came: one plane for both ways */ const b=farLambert(to,leave,'earth',tb), I=N?N.S:(farLambert('earth',day*OC_DAY,to,at)||{}).in, c=b&&I&&ocCross(ocUnit(I),ocUnit(b.out)); if(c&&ocLen(c)>.02){ const n=ocUnit(ocDot(c,DEEP_POLE)<0?ocTimes(c,-1):c); side=S=>ocMix(n,S,-ocDot(S,n)); } } x=deepFixes(s,to,days,R,side); }
    if(!x) return null; const y=deepIn(w,moonOn(x.in,x.near),w.moon?null:leave); if(!y) return null; A={legs:x.legs.concat(y.legs),ev:x.ev.concat(y.ev),orb:y.orb,t:y.t}; }
  if(w.moon){ A=moonletVia(w,A,leave); if(!A) return null; if(w.hit) return pack(A.legs,A.ev,A.t); }
  if(!w.home) return pack(A.legs,A.ev.concat({k:'give',t:A.t+7200,dv:null}),A.t+7200); return lander(deepOut(w,A,tb,s.t,by,P.fuel));
}
/* The one for the world of this trip. */
const farRest=(w,did,s,P,job,by)=>(w.to&&w.to!=='mars'?deepRest:marsRest)(w,did,s,P,job,by);
