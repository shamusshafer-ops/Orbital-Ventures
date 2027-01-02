/* ---------- OV-X7b: up again ----------
   The upper half of a lander lifts off, climbs into a low orbit in the plane of its ship, goes over to it and joins it. The lower half stays.
   groundMove() (ground.js) is still the only physics. risePilot() gives it the same two orders as the autopilot that lands: a way to point and a throttle. What a lift-off costs is what flying the whole of it took.
   Under way it is a record in state.landers with `rise`: {t0: the second it lifts off, rec: the flight it goes back to, low: the lander it left standing}. `ship` below is a function: where the ship is at second t, {p, v}. Metres, seconds, kilograms. No random numbers. */
const RISE_NEAR=12, RISE_LAPS=8, RISE_SPARE=10, RISE_TOP=[6000,.0095]; // m between the two when they have met; laps it may wait in its low orbit; m/s to keep; how high the climb goes: m, and as a share of the radius
const riseHigh=b=>{ const A=groundAir(b); return A?A[1]*10.5:Math.max(RISE_TOP[0],groundR(b)*RISE_TOP[1]); };
/* The plane through u that lies nearest to the ship's, the same way round. */
const risePlane=(u,s)=>{ const n=ocUnit(ocCross(s.p,s.v)); return ocUnit(ocMix(n,u,-ocDot(n,u))); };

/* --- over to the ship --- */
/* From an orbit: when to burn and when to arrive, for the least fuel: {tb, ta, cost} or null. */
function riseMeet(b,S,ship){
  const s={t:S.t,b,p:S.p,v:S.v}, mu=moonMu(b), o=moonShape(s), q=moonShape(Object.assign({b,t:S.t},ship(S.t))), n=ocUnit(ocCross(S.p,S.v)), floor=groundR(b)+(groundAir(b)?groundAir(b)[1]*9:4000); if(!Number.isFinite(o.lap)||!Number.isFinite(q.lap)) return null; const span=Math.max(RISE_LAPS*o.lap,q.lap*1.05), half=Math.PI*Math.sqrt(Math.pow((o.a+q.a)/2,3)/mu), seen=[];
  const look=(tb,dt)=>{ if(tb<S.t+60||dt<300) return null; const a=moonOn(s,tb), g=ship(tb+dt), L=moonletLambert(a.p,g.p,dt,n,mu); if(!L) return null; const c1=ocLen(ocLess(L.v1,a.v)), c2=ocLen(ocLess(g.v,L.v2)), x=moonShape({t:tb,b,p:a.p,v:L.v1}); if(x.near<floor&&(x.now<0||x.now+dt>x.lap)) return null; return {tb,dt,cost:c1+c2,w:c1+c2+(tb+dt-S.t)/OC_DAY*20}; };
  const N=Math.min(260,Math.ceil(span/o.lap*22)); for(let i=0;i<N;i++) for(const f of [.35,.5,.65,.8,.9,1,1.1,1.25,1.5]){ const x=look(S.t+90+i*span/N,half*f); if(x) seen.push(x); } seen.sort((x,y)=>x.w-y.w); let best=null; for(let c of seen.filter((x,i)=>i<60&&i%12===0)){ for(let k=0,h=span/N,d=half/8;k<16;k++,h/=1.5,d/=1.5) for(const [x,y] of [[h,0],[-h,0],[0,d],[0,-d],[h,-d],[-h,d]]){ const z=look(c.tb+x,c.dt+y); if(z&&z.w<c.w) c=z; } if(!best||c.w<best.w) best=c; }
  return best&&{tb:best.tb,ta:best.tb+best.dt,cost:best.cost};
}

/* --- the autopilot --- */
/* A: its memory {stage, n: the plane, tb, ta}. Stages: climb, wait, go, cross, meet, met. */
function risePilot(b,K,S,A,ship){
  const R=groundR(b), mu=moonMu(b), r=ocLen(S.p), up=ocTimes(S.p,1/r), high=r-R, a=K.thrust/groundMass(K,S), air=groundAir(b), g=mu/(r*r), full=A.stage==='climb'&&air?Math.min(a,2.6*groundG(b)):a; /* through thick air it does not hurry */
  if(A.stage==='climb'){
    if(!A.n) A.n=risePlane(up,ship(S.t)); const top=R+riseHigh(b), along=ocUnit(ocCross(A.n,up)), vt=ocDot(S.v,along), vr=ocDot(S.v,up), vn=ocDot(S.v,A.n), dn=ocDot(S.p,A.n), want=Math.sqrt(mu/top), w=ocLess(S.v,groundWind(b,S.p));
    const start=air?air[1]*(air[0]>1?3:.35):Math.max(60,R*4e-5); if(high-(S.ground0||0)<start+(S.clear||0)&&!A.over){ const most=air?Math.sqrt(2*(K.beta||160)*g/(air[0]*Math.exp(-high/air[1])))*1.15:1e9, v=ocLen(w); return {nose:up,thr:clampA((g+(most-v)*.5)/a,GROUND_FLOOR,1),say:'climb'}; } A.over=true;
    const dv=want-vt, low=vt>want-4?moonShape({t:S.t,b,p:S.p,v:S.v}).near-R:0; if(low>(air?air[1]*9.3:Math.max(2000,high*.55))){ A.stage='plan'; return {nose:S.nose,thr:0,say:'park'}; } if(dv<=.3){ /* fast enough, but still rising or sinking: level it off */ const x=ocMix(ocTimes(along,Math.sqrt(mu/r)-vt+.2),up,-vr), n=ocUnit(x); return {nose:n,thr:ocDot(S.nose,n)>.95?clampA(ocLen(x)/a,GROUND_FLOOR,1):0,say:'climb'}; } /* what is missing upward and to the side is made good over the time that is left */ const T=Math.max(2,K.ve/full*(1-Math.exp(-Math.hypot(dv,vr*.5,vn)/K.ve))), hold=T<8; if(hold&&A.dir) return {nose:A.dir,thr:clampA(dv/a,GROUND_FLOOR,1),say:'climb'};
    const pull=g-vt*vt/r, ar=clampA(6*(top-r)/(T*T)-4*vr/T+pull,-full*.7,full*.94), an=clampA(-6*dn/(T*T)-4*vn/T,-full*.3,full*.3), at=Math.sqrt(Math.max(full*full*.04,full*full-ar*ar-an*an)); let dir=ocUnit(ocMix(ocMix(ocTimes(along,at),up,ar),A.n,an)); const bend=air?air[1]*(air[0]>1?3:3):0; if(air&&high<bend+start){ const k=marsSoft((high-start)/bend); dir=ocUnit(ocMix(ocTimes(up,1-k+.02),dir,k)); } A.dir=dir; return {nose:dir,thr:full/a,say:'climb'}; }
  if(A.stage==='plan'){ const M=riseMeet(b,S,ship); if(!M) { A.stage='lost'; return {nose:S.nose,thr:0,say:'park'}; } Object.assign(A,M,{stage:'wait'}); }
  if(A.stage==='lost') return {nose:S.nose,thr:0,say:'park'};
  const G=ship(S.t), aim=()=>{ const L=moonletLambert(S.p,ship(A.ta).p,A.ta-S.t,ocUnit(ocCross(S.p,S.v)),mu); return L&&ocLess(L.v1,S.v); };
  if(A.stage==='wait'){ const n=A.lead||(A.lead=(d=>d?ocLen(d):50)((q=>{ const x=moonOn({t:S.t,b,p:S.p,v:S.v},A.tb), L=moonletLambert(x.p,ship(A.ta).p,A.ta-A.tb,ocUnit(ocCross(x.p,x.v)),mu); return q=L&&ocLess(L.v1,x.v); })())); if(S.t<A.tb-n/a/2-1) { const dir=S.t>A.tb-n/a/2-60&&aim(); return {nose:dir&&ocLen(dir)>.5?ocUnit(dir):ocUnit(S.v),thr:0,say:'park'}; } A.stage='go'; }
  if(A.stage==='go'||A.stage==='mend'){ const d=aim(), n=d&&ocLen(d); if(!d||n<.15||A.ta-S.t<60){ A.stage=A.stage==='go'?'cross':'late'; return {nose:S.nose,thr:0,say:'meet'}; } const dir=ocUnit(d); return ocDot(S.nose,dir)>.999?{nose:dir,thr:n/a>.6?clampA(n/a/1.2,GROUND_FLOOR,1):n<a*GROUND_FLOOR*.05?0:GROUND_FLOOR,say:'meet',lit:true}:{nose:dir,thr:0,say:'meet',lit:true}; }
  if(A.stage==='cross'&&S.t>(A.tb+A.ta)/2){ A.stage='mend'; return {nose:S.nose,thr:0,say:'meet'}; }
  const d=ocLess(G.p,S.p), far=ocLen(d), v=ocLess(S.v,G.v), fast=ocLen(v); if(A.stage==='cross'||A.stage==='late'){ if(S.t<A.ta-fast/a/1.6-40&&far>400) return {nose:fast>1?ocTimes(ocUnit(v),-1):S.nose,thr:0,say:'meet'}; A.stage='meet'; }
  if(far<RISE_NEAR+3&&fast<.35){ A.stage='met'; S.over={grade:'met'}; return {nose:S.nose,thr:0,say:'meet'}; } /* the last stretch: toward it, slower the nearer */ const room=Math.max(0,far-RISE_NEAR), want=ocTimes(ocUnit(d),Math.min(Math.sqrt(.3*a*room),room/60+.12,12)), x=ocLess(ocMix(G.v,want,1),S.v), n=ocLen(x);
  if(n<Math.max(.1,ocLen(want)*.06)) return {nose:n>.02?ocUnit(x):S.nose,thr:0,say:'meet',lit:true,close:true}; const dir=ocUnit(x); return {nose:dir,thr:ocDot(S.nose,dir)>.98?clampA(n/a/.8,.004,1):0,say:'meet',lit:true,close:true};
}
/* Hills in the way: it goes straight up for longer before it leans over. */
function riseFly(b,K,from,t0,ship,quick){ if(!groundRough(b)) return riseFly_(b,K,from,t0,ship,quick); let W=null; for(const clear of [0,300,900,2000]){ W=riseFly_(b,K,Object.assign({},from,{clear}),t0,ship,quick); if(!W.out||W.out.grade==='met'||W.dry) break; } return W; }
/* The whole of it. from: a place and speed, on the ground or anywhere above it; t0: lift-off, when it stands. {pts, end, out, S, orbit: when it was in orbit} */
function riseFly_(b,K,from,t0,ship,quick){
  const S=groundCopy(from), R=groundR(b), pts=[], put=(say,free)=>pts.push({t:S.t,p:S.p.slice(),v:S.v.slice(),nose:S.nose.slice(),thr:S.thr||0,fuel:S.fuel,gear:false,chute:0,heat:0,say,free,...(say==='ground'&&S.rest?{rest:S.rest}:null)}), A={stage:'climb'}; S.top=true; let n=0, last=-1, orbit=null; const o=moonShape({t:S.t,b,p:S.p,v:S.v}); if(t0==null&&Number.isFinite(o.lap)&&o.near>R+(groundAir(b)?groundAir(b)[1]*9:3000)) A.stage='plan'; if(t0!=null){ const at=groundUnder(b,S.p,S.t), high=lakeDeep(b,at)>LAKE_TELL?Math.min(groundHigh(b,at),ocLen(S.p)-R):groundHigh(b,at); /* afloat it lies lower than the liquid */ S.ground0=high; S.p=ocTimes(ocUnit(S.p),R+high); put('ground'); const u=groundDir(b,at,t0); S.t=t0; S.p=ocTimes(u,R+high+.01); S.v=groundWind(b,S.p); S.nose=groundRest(b,at,S.rest,t0).nose; }
  const till=S.t+60*OC_DAY, small=Object.assign({},K,{turn:Math.max(K.turn,6)}); while(!S.over&&n++<60000&&S.t<till){
    if(orbit==null&&A.stage!=='climb') orbit=S.t; const u=risePilot(b,small,S,A,ship); if(S.over) break; if(A.stage==='lost') return {pts,end:S.t,out:null,why:'orbit',S,orbit};
    if(!u.thr&&!u.lit&&A.stage!=='climb'){ const next=A.stage==='wait'?A.tb-(A.lead||0)*groundMass(K,S)/K.thrust/2-62:A.stage==='cross'&&S.t<(A.tb+A.ta)/2?(A.tb+A.ta)/2+.5:A.ta-ocLen(ocLess(S.v,ship(S.t).v))*groundMass(K,S)/K.thrust/1.6-42, jump=next-S.t; if(jump>2){ S.thr=0; put(u.say,true); const q=moonOn({t:S.t,b,p:S.p,v:S.v},S.t+jump); S.t+=jump; S.p=q.p; S.v=q.v; S.nose=u.nose; last=-1; continue; } }
    const h=A.stage==='climb'?ocLen(S.p)-R<2000?.1:.25:u.close?ocLen(ocLess(S.p,ship(S.t).p))<300?.1:.25:.2; if(!quick&&(last<0||S.t-last>=.5)){ put(u.say); last=S.t; } riseMove(b,small,S,u,h); if(S.fuel<=0&&A.stage!=='met'){ A.dry=true; if(A.stage!=='climb') return {pts,end:S.t,out:null,why:'dry',S,orbit}; } if(A.dry&&A.stage==='climb'&&S.over) break; }
  if(S.over&&S.over.grade!=='met') Object.assign(S.over,{grade:'crash',why:A.dry||!groundRough(b)?'it ran out of propellant and fell back':'it flew into a hill'}); put('meet'); return {pts,end:S.t,out:S.over||null,S,orbit,why:S.over?'':'orbit',dry:!!A.dry};
}
/* Near the ship it uses small jets, which can push less than the engine's lowest. */
function riseMove(b,K,S,u,h){ if(!(u.close&&u.thr>0&&u.thr<GROUND_FLOOR)) return groundMove(b,K,S,u,h); const a=u.thr*K.thrust/groundMass(K,S), dv=a*h; groundMove(b,K,S,{nose:u.nose,thr:0},h); S.v=ocMix(S.v,u.nose,dv); S.p=ocMix(S.p,u.nose,dv*h/2); S.fuel=Math.max(0,S.fuel-groundMass(K,S)*dv/K.ve); S.thr=0; return S; }

/* --- when --- */
/* Lift-offs from a place between two seconds: the soonest that works and the one that asks least, [{t0, meet, all, left, wait}], or {bad}. */
function riseOffers(b,K,site,ship,from,till){
  const R=groundR(b), g=groundG(b), a=K.thrust/(K.dry+K.fuel), have=K.ve*Math.log((K.dry+K.fuel)/K.dry); if(a<g*1.2) return {bad:'Its ascent engine is too weak to lift it there.'}; if(have<Math.sqrt(moonMu(b)/R)) return {bad:`The ascent stage has ${fI(Math.round(have))} m/s, and it takes over ${fI(Math.round(Math.sqrt(moonMu(b)/R)/10)*10)} just to stay up.`}; const N=90, L=[], v=Math.sqrt(moonMu(b)/(R+riseHigh(b)));
  for(let i=0;i<=N;i++){ const t=from+(till-from)*i/N, s=ship(t), c=Math.asin(clampA(ocDot(ocUnit(ocCross(s.p,s.v)),groundDir(b,site,t)),-1,1)); L.push({t,c,w:2*v*Math.abs(Math.sin(c/2))+(t-from)/OC_DAY*2}); }
  const out=[], fly=t=>{ const u=groundDir(b,site,t), S={t,p:ocTimes(u,R),v:groundWind(b,ocTimes(u,R)),nose:u,fuel:K.fuel,gear:false,chute:0,...(site.rest?{rest:site.rest}:null)}, W=riseFly(b,K,S,t,ship,true); if(!W.out||W.out.grade!=='met') return {short:W.why==='dry'||W.dry}; const left=K.ve*Math.log((K.dry+W.S.fuel)/K.dry); return {t0:t,meet:W.end,all:have-left,left,have}; }; let short=false;
  const pick=L.slice().sort((x,y)=>x.w-y.w), tried=[]; for(const x of [L[0]].concat(pick)){ if(tried.length>=5||out.length>=3) break; if(tried.some(t=>Math.abs(t-x.t)<(till-from)/N*2.5)) continue; tried.push(x.t); const O=fly(x.t); if(O.t0!=null&&O.left>=RISE_SPARE) out.push(O); else if(O.short||O.t0!=null) short=true; }
  if(!out.length) return {bad:short?'The ascent stage has too little propellant to reach the ship.':'No way back to the ship was found.',short}; out.sort((x,y)=>x.t0-y.t0); const least=out.reduce((x,y)=>y.all<x.all?y:x); return out.filter((x,i)=>!i||x===least);
}
/* Roughly what it takes, for the hangar. */
const riseAsks=b=>{ const A=groundAir(b), top=groundR(b)+riseHigh(b), r=b==='moon'?groundR(b)+MOON_LOW:MOONLETS[b]?moonletLow(b):TRIP_TO[b].r, far=TRIP_TO[b]?2*TRIP_TO[b].a-r:r, mu=moonMu(b), v=Math.sqrt(mu/top), go=Math.sqrt(mu*(2/top-2/(top+far))), end=Math.sqrt(mu*(2/far-2/(top+far))), ship=Math.sqrt(mu*(2/far-2/(r+far))); return Math.round(v*1.05+Math.min(400,groundG(b)*45)+go-v+Math.abs(ship-end)+30+(A?A[0]>1?1500:500:0)); };
