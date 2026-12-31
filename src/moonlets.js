/* ---------- OV-X4b: the larger moons ----------
   A pull inside a pull: a moon goes round a planet that goes round the Sun. A trip there is a trip to the planet (planet-trip.js, deep-hand.js) with more between its arrival and its way home:
   `cross` leaves the orbit round the planet for the moon, `moor` is the burn into a round orbit there, `away` goes back to the planet. P.what.moon is the moon, or nothing. A leg may have a moon as its `b`, like any world.
   Moons go round as WORLD_MOONS says, all in the plane of the planets: that is where the map draws them. Only the moon it is going to, or is at, pulls at the craft. No random numbers. */
const MOONLETS={io:5.9599e12,europa:3.2027e12,ganymede:9.8878e12,callisto:7.1793e12,titan:8.9781e12,rhea:1.5394e11,iapetus:1.205e11,titania:2.269e11,oberon:2.053e11,triton:1.4276e12,charon:1.0588e11}; // the pull of each: G times its mass
const MOONLET_UP={titan:1.3e6,io:2e5,europa:2e5,ganymede:2e5,callisto:2e5,triton:2e5}, MOONLET_DAY=4, MOONLET_REST=2*OC_DAY; // m: how high it goes round (Titan has deep air); m/s that a day sooner is worth; the least time there
const moonletHome=id=>MOONLETS[id]?WORLD_MOONS[id][0]:null, moonletsOf=b=>Object.keys(MOONLETS).filter(k=>WORLD_MOONS[k][0]===b), moonletName=id=>(BODIES.find(b=>b.id===id)||{name:id}).name, moonletLow=id=>WORLD_SIZE[id]*1000+(MOONLET_UP[id]||1e5);
for(const id in MOONLETS){ FAR_MU[id]=MOONLETS[id]; FAR_PULL[id]=WORLD_MOONS[id][1]*1000*Math.pow(MOONLETS[id]/TRIP_TO[moonletHome(id)].gm,.4); STATE_OF[id]=moonletName(id); STATE_BALL[id]={io:{sky:'#33301a',ground:'#c2ad4a'},titan:{sky:'#3a2812',ground:'#b87a35'},europa:{sky:'#2b2d30',ground:'#b7a78f'},triton:{sky:'#26302f',ground:'#a9b9bd'}}[id]||{sky:'#26282c',ground:'#827b72'}; RD_GLOW[id]=[{jupiter:9,saturn:3,uranus:.6,neptune:.3,pluto:.06}[moonletHome(id)],.35]; }
/* Where a moon is and how it moves, seen from its planet. As worldBody() has it, but without the rounding of a far away place. */
function moonletAt(id,t){ const m=WORLD_MOONS[id], w=2*Math.PI/(m[2]*OC_DAY), a=ocHash(id)*2*Math.PI+2*Math.PI*t/OC_DAY/m[2], r=m[1]*1000; return {p:worldEq([r*Math.cos(a),r*Math.sin(a),0]),v:worldEq([-r*w*Math.sin(a),r*w*Math.cos(a),0])}; }
function moonletSwap(s,b){ const out=moonletHome(s.b)===b, m=moonletAt(out?s.b:b,s.t), k=out?1:-1; return {t:s.t,b,p:ocMix(s.p,m.p,k),v:ocMix(s.v,m.v,k)}; }
/* Along a free path round the planet: where the moon takes hold of it, before second `till`. As farComes. */
function moonletMeets(s,id,till){
  const pull=FAR_PULL[id], gap=t=>ocLen(ocLess(moonOn(s,t).p,moonletAt(id,t).p))-pull, top=moonShape(s), floor=wayFloor(s.b), hit=top.near<floor?s.t+(x=>x<0?x+(top.lap||Infinity):x)(top.since(floor,-1)-top.now):Infinity; till=Math.min(till,hit); let t=s.t, was=t, g=gap(t); if(g<pull*.02){ t+=Math.max(60,pull/5e4); g=gap(t); if(g<0) return null; }
  for(let i=0;i<6000&&g>0&&t<till;i++){ was=t; t+=Math.max(20,g/6e4); g=gap(t); } if(g>0||t>till) return null; let lo=was, hi=t; for(let i=0;i<44;i++){ const m=(lo+hi)/2; if(gap(m)>0) lo=m; else hi=m; }
  const in_=moonletSwap(moonOn(s,hi),id), o=moonShape(in_); if(!(o.fast>0)) return null; return {legs:[in_],ev:[],in:in_,near:in_.t-o.now,low:o.near,S:ocMix(ocTimes(o.E,1/o.e),ocCross(o.n,o.E),Math.sqrt(1-1/(o.e*o.e))),fast:o.fast,n:o.n,cost:0};
}
/* ocLambert() round another world. */
function moonletLambert(p1,p2,dt,n,mu){ const k=Math.sqrt(mu/FM_MU), L=ocLambert(p1,p2,dt*k,n); return L&&{v1:ocTimes(L.v1,k),v2:ocTimes(L.v2,k)}; }
/* The burn at `a` that passes the moon at R about second ta. */
function moonletHit(a,id,ta,R,n){
  const mu=moonMu(a.b), mm=MOONLETS[id]; let off=[0,0,0], out=null; for(let i=0;i<16;i++){
    const L=moonletLambert(a.p,ocMix(moonletAt(id,ta).p,off,1),ta-a.t,n,mu); if(!L) return out; const go={t:a.t,b:a.b,p:a.p,v:L.v1}, M=moonletMeets(go,id,ta+OC_DAY); if(!M) return out&&Math.abs(out.low-R)<R*.02?out:null;
    const side=ocUnit(farEast(DEEP_POLE)(M.S)), o=moonShape(M.in), B=ocTimes(ocCross(M.S,o.n),o.H/o.fast), want=ocTimes(ocCross(M.S,side),R*Math.sqrt(1+2*mm/(R*o.fast*o.fast))), miss=ocLess(want,B); out=Object.assign(M,{go,cost:ocLen(ocLess(go.v,a.v))}); if(ocLen(miss)<R*2e-4) break; off=ocMix(off,miss,.85); }
  return out&&Math.abs(out.low-R)<R*.02?out:null;
}
/* Into a round orbit at the lowest place of the way in. */
function moonletMoor(x,id){ const a=moonOn(x.in,x.near), orb={t:a.t,b:id,p:a.p,v:ocTimes(ocUnit(a.v),Math.sqrt(MOONLETS[id]/ocLen(a.p)))}; return {legs:x.legs.concat(orb),ev:x.ev.concat({k:'moor',t:a.t,dv:ocLen(ocLess(a.v,orb.v))}),orb,t:a.t}; }
/* Straight into it. */
function moonletCrash(x,id){ const o=moonShape(x.in), t=x.in.t+o.since(farBall(id),-1)-o.now; return {legs:x.legs,ev:x.ev.concat({k:'hit',t,dv:null}),orb:x.in,t}; }
/* From an orbit round the planet to a moon, after second `from`: the cheapest way in the laps ahead. {legs: from the burn on, ev, orb, t} */
function moonletGo(s,id,from,R,hit){
  const o=moonShape(s), mu=moonMu(s.b), mm=MOONLETS[id], T=Math.abs(WORLD_MOONS[id][2])*OC_DAY, rm=WORLD_MOONS[id][1]*1000; R=R||moonletLow(id); if(!Number.isFinite(o.lap)) return null; const laps=o.lap<T/4?2:Math.ceil(Math.max(2.2*o.lap,1.1*T)/o.lap), low=s.t-(o.now%o.lap+o.lap)%o.lap, circ=Math.sqrt(mm/R), all=[];
  const try_=(tb,dt)=>{ if(tb<from||dt<900) return null; const a=moonOn(s,tb), m=moonletAt(id,tb+dt), L=moonletLambert(a.p,m.p,dt,o.n,mu); if(!L) return null; const f=ocLen(ocLess(L.v2,m.v)), go=ocLen(ocLess(L.v1,a.v)), q=moonShape({t:tb,b:s.b,p:a.p,v:L.v1}); if(q.near<wayFloor(s.b)*1.01&&(q.now<0||dt>q.lap/2)) return null; if(f*f<2.6*mm/FAR_PULL[id]) return null; /* too slow to come in on an open path */ const c=go+Math.sqrt(f*f+2*mm/R)-circ; return {tb,dt,c,w:c+(tb+dt-from)/OC_DAY*MOONLET_DAY}; };
  for(let k=0;k<=laps;k++) for(let i=0;i<30;i++){ const E=2*Math.PI*i/30, tb=low+(k+(E-o.e*Math.sin(E))/(2*Math.PI))*o.lap; if(tb<from) continue; const r=ocLen(moonOn(s,tb).p), H=Math.PI*Math.sqrt(Math.pow((r+rm)/2,3)/mu); for(const f of [.3,.45,.6,.75,.9,1.05,1.3,1.7]){ const x=try_(tb,H*f); if(x) all.push(x); } }
  all.sort((a,b)=>a.w-b.w); const picks=[]; for(const x of all) if(picks.length<12&&!picks.some(p=>Math.abs(p.tb-x.tb)<o.lap/20&&Math.abs(p.dt-x.dt)<x.dt/8)) picks.push(x);
  for(let b of picks){ for(let k=0,h=Math.min(o.lap,T)/60,d=b.dt/8;k<14;k++,h/=1.6,d/=1.6) for(const [x,y] of [[h,0],[-h,0],[0,d],[0,-d],[h,-d],[-h,d]]){ const q=try_(b.tb+x,b.dt+y); if(q&&q.w<b.w) b=q; } const a=moonOn(s,b.tb), H=moonletHit(a,id,b.tb+b.dt,R,o.n); if(H){ const M=hit?moonletCrash(H,id):moonletMoor(H,id); return {legs:[H.go].concat(M.legs),ev:[{k:'cross',t:a.t,dv:H.cost}].concat(M.ev),orb:M.orb,t:M.t}; } }
  return null;
}
/* Back from a round orbit of a moon to its planet, after second `from`, coming down to `low`: {legs, ev, orb, t}. */
function moonletBack(orb,from,low){
  const id=orb.b, b=moonletHome(id), mu=moonMu(b), way=p=>{ const u=ocUnit(p), r=ocLen(p); return Math.sqrt(mu*(2/r-2/(r+low))); }; let W=(m=>ocTimes(ocUnit(m.v),way(m.p)-ocLen(m.v)))(moonletAt(id,from)), best=null; const at=farWhen(orb,Math.max(from,orb.t+60),W);
  for(let i=0;i<12;i++){ const t=i?best.t:at, a=moonOn(orb,t), v=farAway(a.p,W,MOONLETS[id]), go={t,b:id,p:a.p,v}, o=moonShape(go); if(!(o.far>FAR_PULL[id])) return null; const x=moonletSwap(moonOn(go,t+o.since(FAR_PULL[id],1)-o.now),b), u=ocUnit(x.p), side=ocUnit(ocMix(x.v,u,-ocDot(x.v,u))), want=ocTimes(side,way(x.p)), miss=ocLess(want,x.v); best={t,legs:[go,x],ev:[{k:'away',t,dv:ocLen(ocLess(v,a.v))}],orb:x}; if(ocLen(miss)<1) break; W=ocMix(W,miss,.9); }
  return best&&moonShape(best.orb).near>wayFloor(b)*1.005?{legs:best.legs,ev:best.ev,orb:best.orb,t:best.orb.t}:null;
}
const moonletJoin=(A,B)=>B&&{legs:A.legs.concat(B.legs),ev:A.ev.concat(B.ev),orb:B.orb,t:B.t};
/* From the orbit round the planet in A on to the moon of the trip, and, for a trip that comes home, back again so that it can leave about second `leave`. */
function moonletVia(w,A,leave){
  const G=moonletJoin(A,moonletGo(A.orb,w.moon,A.t+1800,w.hit?farBall(w.moon)*WAY_DEEP:w.moonLow,w.hit)); if(!G||leave==null) return G; return moonletHomeward(w,G,leave);
}
function moonletHomeward(w,G,leave){ const low=TRIP_TO[w.to].r, id=G.orb.b, rm=WORLD_MOONS[id][1]*1000, lead=1.4*2*Math.PI*Math.sqrt(Math.pow((rm+low)/2,3)/TRIP_TO[w.to].gm)+OC_DAY, B=moonletJoin(G,moonletBack(G.orb,Math.max(G.t+MOONLET_REST,leave-lead),low)); return B&&deepRound(w,B); }
/* Round a small world the way home starts from a round orbit. */
function deepRound(w,A){ const W=TRIP_TO[w.to], o=moonShape(A.orb); if(W.a>W.r||o.far<o.near*1.3) return A; const a=moonOn(A.orb,A.orb.t+(-o.now%o.lap+o.lap)%o.lap), orb={t:a.t,b:a.b,p:a.p,v:ocTimes(ocUnit(a.v),Math.sqrt(W.gm/ocLen(a.p)))}; return {legs:A.legs.concat(orb),ev:A.ev.concat({k:'lift',t:a.t,dv:ocLen(ocLess(orb.v,a.v))}),orb,t:a.t}; }
/* Close to a moon: the orbit round it that can be had from here. */
function moonletHere(w,s){
  const id=s.b, o=moonShape(s), mm=MOONLETS[id], R=w.moon===id&&w.moonLow||moonletLow(id), floor=wayFloor(id)+2e4, held=o.far<FAR_PULL[id], none={legs:[],ev:[],orb:s,t:s.t}, ring=(a,k)=>{ const u=ocUnit(a.p), T=ocUnit(ocMix(a.v,u,-ocDot(a.v,u))), orb={t:a.t,b:id,p:a.p,v:ocTimes(T,Math.sqrt(mm/ocLen(a.p)))}; return {legs:[orb],ev:[{k,t:a.t,dv:ocLen(ocLess(orb.v,a.v))}],orb,t:a.t}; };
  if(held){ if(o.near>floor&&o.far<o.near*1.6) return none; return ring(moonOn(s,s.t+((o.near>floor?0:o.lap/2)-o.now+2*o.lap)%o.lap),'lift'); }
  if(o.now>=0) return ring(moonOn(s,s.t+240),'moor'); if(o.near>floor&&o.near<Math.max(R*1.6,R+4e5)) return moonletMoor({in:s,near:s.t-o.now,legs:[],ev:[]},id); const x=farNudge(s,R); return x&&moonletMoor(x,id);
}
/* Already on its way out of a moon's pull: where it comes out, in an orbit round the planet that can be used. */
function moonletOut(w,s){ const id=s.b, b=moonletHome(id), o=moonShape(s); if(o.far<FAR_PULL[id]||o.now<0&&o.near<wayFloor(id)) return null; const x=moonletSwap(moonOn(s,s.t+o.since(FAR_PULL[id],1)-o.now),b), q=moonShape(x); if(!(q.far<FAR_PULL[b])) return null; const A={legs:[x],ev:[],orb:x,t:x.t}; if(q.near>wayFloor(b)*1.005) return A; const y=moonTo(moonOn(x,x.t+600),TRIP_TO[b].r); return y&&{legs:[x,y.s],ev:[{k:'fix',t:y.s.t,dv:y.cost}],orb:y.s,t:y.s.t}; }
/* What is still to come, for a craft at the planet or one of its moons. As deepRest; undefined when that is a matter for deepRest itself. */
function moonletRest(w,did,s,P,job,by){
  const at=MOONLETS[s.b]?s.b:null, o=moonShape(s), planet=s.b===w.to&&o.far<FAR_PULL[w.to]; if(!at&&!(planet&&w.moon&&job&&did.stop&&!did.moor)) return undefined;
  if(w.hit&&job&&(at===w.moon||planet)){ const id=w.moon, R=farBall(id)*WAY_DEEP, end=A=>A&&{legs:A.legs,ev:A.ev,home:A.t,cost:moonNeed(A.ev)}, M=at?{in:s,near:s.t-o.now,legs:[],ev:[]}:moonletMeets(s,id,s.t+Math.min(o.lap*1.05,60*OC_DAY)); if(M&&(at?o.near:M.low)<farBall(id)*.9&&(!at||o.now<0)) return end(moonletCrash(M,id)); if(at&&o.now<0){ const x=farNudge(s,R); return end(x&&moonletCrash(x,id)); } if(!at) return end(moonletGo(s,id,s.t+1800,R,true)); }
  const pack=(A,open)=>({legs:A.legs,ev:A.ev.concat(open?{k:'give',t:A.t+7200,dv:null}:[]),home:A.t+7200,cost:moonNeed(A.ev)}), low=TRIP_TO[w.to].r, tb=(P.day+w.trip.days)*OC_DAY-3600, leave=w.home?tb-w.trip.back*OC_DAY:null; let A;
  if(at){ const X=did.away||w.moon!==at?moonletOut(w,s):null; if(X){ if(!w.home&&!w.moon) return pack(X,true); A=w.moon&&!did.away&&job?moonletVia(w,X,leave):deepRound(w,X); return A&&(w.home?deepOut(w,A,tb,s.t,by,P.fuel):pack(A,true)); } A=moonletHere(w,s); if(!A) return null; if(job&&w.moon===at&&!w.home) return pack(A,true); if(w.moon!==at||!job){ A=moonletJoin(A,moonletBack(A.orb,A.t+1800,low)); if(!A) return null; if(job&&w.moon) A=moonletVia(w,A,leave); else A=deepRound(w,A); } else A=moonletHomeward(w,A,leave); }
  else { const M=moonletMeets(s,w.moon,s.t+Math.min(o.lap*1.05,60*OC_DAY)), R=w.moonLow||moonletLow(w.moon); if(M&&M.low>wayFloor(w.moon)+2e4&&M.low<Math.max(R*1.6,R+4e5)) A=moonletMoor(M,w.moon);
    else{ if(M){ /* nearly there: set it right */ const n=o.n, H=moonletHit(moonOn(s,s.t+Math.min(3600,(M.near-s.t)/4)),w.moon,M.near,R,n); if(H){ A=moonletMoor({legs:[H.go,H.in],ev:[{k:'fix',t:H.go.t,dv:H.cost}],in:H.in,near:H.near},w.moon); } } const G=moonletGo(s,w.moon,s.t+1800,R); if(G&&(!A||moonNeed(G.ev)<moonNeed(A.ev)-20)) A=G; } if(!A) return null; if(w.home) A=moonletHomeward(w,A,leave); }
  if(!A) return null; if(!w.home) return pack(A,true); return deepOut(w,A,tb,s.t,by,P.fuel);
}
