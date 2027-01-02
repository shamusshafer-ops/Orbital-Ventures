/* ---------- OV-E1: one air, and a real fall ----------
   A craft in orbit whose low point is in the air is flown down for real: how the air slows it, how hot and how hard, and what is left of it at the end.
   The forces are those of a mission's capsule (enFly in entry.js). This file says what falls (airBody), what becomes of it (airFate), where it is at any second (airAt),
   and writes the end of it into the company (airSettle). air-view.js draws it.
   RULE: airFate() is the only judge: the warning on the orbit screen, the fall on the screen and a fall nobody watches all read it, so they can never disagree. No chance in it.
   Only a capsule comes through: it throws off its service section, turns its shield forward and has parachutes. Anything else comes apart, piece by piece (heat.js). */
const AIR_DIP=100; // km: a low point below this brings it down
/* The air of a world at a height in metres: {rho: kg/m³, p: Pa, T: K, a: m/s, the speed of sound}. Null where there is none. The Earth's is the standard one (flight-model.js); of the others the
   density is the one the landers fly in (GROUND), the warmth a plain fall with height to a cold, even layer. heat: how hard this gas heats a round nose (Sutton and Graves). */
const AIR_GAS={earth:{top:120,heat:1.7415e-4},venus:{top:254,heat:1.896e-4,T:735,drop:7.8,cold:230,R:191,k:1.28},mars:{top:178,heat:1.9027e-4,T:215,drop:1.4,cold:140,R:192,k:1.3},titan:{top:336,heat:1.7407e-4,T:94,drop:.5,cold:71,R:290,k:1.4}};
function airOf(b,h){
  const G=AIR_GAS[b]; if(!G) return null; if(b==='earth'){ const x=fmAir(h); return {rho:x.rho,p:x.p,a:x.a,T:x.a*x.a/(FM_GAMMA*FM_R)}; }
  const A=groundAir(b), z=Math.max(0,h), T=Math.max(G.cold,G.T-G.drop*z/1000), rho=A[0]*Math.exp(-z/A[1]); return {rho,p:rho*G.R*T,T,a:Math.sqrt(G.k*G.R*T)};
}

/* --- what falls --- */
const airSeats=a=>a.resources&&a.resources.seats||(shipOf(a)||{}).crew||1;
/* The body the air meets, as enFly() wants it, and what it is: {cap, home: it is a capsule, design: its shield and parachutes, seats, kg}. */
function airBody(a){
  const S=a.vehicleSnapshot&&a.vehicleSnapshot.launchSpec, hull=hullById(a.hullId);
  if(a.resources.back) return backBody(a); if(a.kind==='capsule'||hull&&hull.recoveryFitted){
    const seats=clampA(airSeats(a),1,4), m={id:'air_'+a.id,crew:seats,days:(a.resources.spent||0)+3}, d=S&&S.capsule||capsuleStock(m), own=!!(S&&S.capsule), kg=capStockKg(seats)+(own?capsuleExtra(m,d)*1000:0), cap=enCapsule(kg,seats,false);
    capShape(cap,rcsStale(d,a.resources.spent||0),capStockKg(seats),capBears(a.resources.spent||0)); cap.rest=homeRest(a,seats); return {cap,home:true,design:d,seats,kg};
  }
  return airBare(a);
}
/* A craft with no shield before it, or the part of one behind the shield (rest): it tumbles and comes apart (heat.js). */
function airBare(a,rest){
  const S=shipOf(a), p=/capsule|pod|tug/.test(a.kind)?shipPlan(S,a.kind):{wide:1.1,len:a.kind==='satellite'?2.4:4.4}, whole=(ocDry(a)+Math.max(0,a.resources.fuel||0))*1000, kg=rest?Math.max(.9*capStockKg(clampA(airSeats(a),1,4)),whole-capStockKg(clampA(airSeats(a),1,4))):whole, pieces=heatPieces(a,kg,rest), area=pieces.reduce((s,b)=>s+b.area,0);
  const B={home:false,rest:!!rest,design:null,seats:0,kg,pieces,off:[],heat:[]}; B.cap={kg,area,width:p.wide*2,nose:p.wide,lift:0,feel:0,free:true,each:(L,H,t)=>heatRun(B,L,H,t)}; return B;
}

/* --- the fall --- */
const airFall=(B,s)=>{ const r=ocLen(s.p), n=ocUnit(ocCross(s.p,s.v)); return {body:B,s:{p:s.p.slice(),v:s.v.slice()},E:enFly(B.cap,{r,vr:ocDot(s.v,s.p)/r,vh:ocLen(ocCross(s.p,s.v))/r,w:FM_SPIN*n[2]})}; };
/* What was behind the shield of a capsule, falling by itself. Only to be looked at. */
const airRest=(a,F)=>F.rest||(F.rest=F.body.whole||heatLost(a).includes('rest')?null:airFall(airBare(a,true),F.s));
/* From s = {p, v} at the top of the air. {E: as enFly(), kind, ok, story, s, body}. kind: 'down' (safe), 'through' (out the other side, slower), 'burnt', 'crushed', 'hard', 'smashed'. */
const _airSeen=new Map();
function airFate(a,s,hand){ /* hand: the pilot's orders, home-hand.js */
  const key=[a.id,a.kind,a.crewId||'',a.resources.fuel,a.resources.spent,heatLost(a).join('+'),JSON.stringify((a.home||a.vehicleSnapshot&&a.vehicleSnapshot.launchSpec||{}).design||(a.vehicleSnapshot&&a.vehicleSnapshot.launchSpec||{}).capsule||0),...s.p.map(Math.round),...s.v.map(x=>x.toFixed(2)),hand?JSON.stringify(hand):''].join(), had=_airSeen.get(key); if(had) return had;
  const B=a.fell?fellBody(a):a.home?homeBody(a):airBody(a); if(hand&&B.home) B.cap.hand=hand; const E=airFall(B,s).E, last=E.points[E.points.length-1]||{alt:0}, km=x=>`${fI(Math.round(x/1000))} km`, g=x=>x.toFixed(1)+' g';
  let kind='down', story=''; if(E.end==='skip'||E.end==='miss') kind='through'; else if(E.end==='burnt'){ kind='burnt'; story=B.home?E.bare>EN_BARE?homeBare(E,km(last.alt)):E.hot?`its heat shield got hotter than it can bear ${km(last.alt)} up.`:`its heat shield burned through ${km(last.alt)} up.`:`${B.burstAt!=null?'its tank burst and it broke up':'it broke up and burned'} ${km(last.alt)} over the ground.`; }
  else if(E.crushedAt>=0){ kind='crushed'; story=`it came down too steeply and pulled ${g(E.maxG)}. The most a crew can bear is ${B.cap.bears} g.`; } else if(!B.home){ kind='smashed'; story=`it hit the ground at ${fI(Math.round(E.touch))} m/s.`; } else if(E.touch>CAP_HARD){ kind='hard'; story=hand&&E.mainsAt<0?`its main parachutes were never opened, and it came down at ${fI(Math.round(E.touch))} m/s.`:E.tornAt>=0?`its parachutes tore, and it came down at ${fI(Math.round(E.touch))} m/s.`:`its parachutes were too small, and it came down at ${E.touch.toFixed(1)} m/s.`; }
  if(a.fell){ const F={E,kind:E.end==='burnt'?'burnt':'smashed',ok:false,s:{p:s.p.slice(),v:s.v.slice()},body:B,t0:s.t}; F.story=fellStory(F,a.fell.list[a.n]); return F; } /* OV-E7a */
  const ok=kind==='down'||kind==='through'||kind==='crushed'&&!a.crewId&&E.touch<=CAP_HARD, F={E,kind:ok&&kind==='crushed'?'down':kind,ok,story,s:{p:s.p.slice(),v:s.v.slice()},body:B}; if(kind==='through'&&B.home&&!B.whole&&!heatLost(a).includes('rest')){ /* only a graze: it keeps its service section, when that loses nothing by it */ const G=airFall(airBare(a),s); if(/skip|miss/.test(G.E.end)&&!G.body.off.length) Object.assign(F,G); } _airSeen.set(key,F); if(_airSeen.size>24) _airSeen.delete(_airSeen.keys().next().value); return F;
}
/* How long until a craft going this way is at the top of the air, if it comes down at all. */
function airIn(s){
  const k=ocWay(s), R=FM_RE+EN_TOP; if(!k||k.c.peri>=FM_RE+AIR_DIP*1000) return null; if(k.r<=R&&k.vr<=0) return 0; if(k.c.apo<=R) return 0; return k.c.time(k.c.reach(R));
}
/* What lies ahead of it: {in, F}, or null. */
function airAhead(a,s){ const t=airIn(s); return t==null?null:{in:t,F:airFate(a,ocAt(s,t),s.hand)}; }
/* Where it is, second by second. Fast, it keeps to the plane of its orbit; the slower it gets, the more the air carries it along with the turning ground. */
const airSpun=(p,t)=>{ const c=Math.cos(FM_SPIN*t), s=Math.sin(FM_SPIN*t); return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]; };
function airPath(F){
  if(F.path) return F.path; const s=F.s, n=ocUnit(ocCross(s.p,s.v)), P=F.E.points, v0=Math.max(1,P.length?P[0].air:1); let d=ocUnit(s.p), was=null;
  return F.path=P.map(q=>{ if(was){ const dt=q.t-was.t, k=Math.min(1,(q.air+was.air)/2/v0), side=ocDot(ocCross([0,0,FM_SPIN],d),n), x=(q.range-was.range)/FM_RE, h=ocUnit(ocCross(n,d)); d=ocUnit(ocMix(airSpun(ocMix(ocTimes(d,Math.cos(x)),h,Math.sin(x)),dt),n,-k*side*dt)); } was=q; return {t:q.t,d,r:FM_RE+q.alt}; });
}
/* The fall at second t: {p, v: in space, w: past the air, alt, air, g, heat, q, climb, over: it has ended, drogue and mains: how far open, lit: how much it glows}. */
function airAt(F,t){
  const E=F.E, P=E.points, L=airPath(F), at=x=>{ x=clampA(x,0,P[P.length-1].t); let lo=0, hi=P.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(P[m].t<=x) lo=m; else hi=m; } const f=P[hi].t>P[lo].t?(x-P[lo].t)/(P[hi].t-P[lo].t):0, A=L[lo], B=L[hi]; return {lo,hi,f,p:ocTimes(ocUnit(ocMix(ocTimes(A.d,1-f),B.d,f)),A.r+(B.r-A.r)*f)}; };
  const end=P[P.length-1].t, over=t>=end-.002, q=at(t), mix=k=>P[q.lo][k]+(P[q.hi][k]-P[q.lo][k])*q.f, h=.5, a=at(t-h), b=at(t+h), span=Math.min(end,t+h)-Math.max(0,t-h), p=over?airSpun(q.p,t-end):q.p, down=over&&E.end==='water', air_=ocCross([0,0,FM_SPIN],p), W=down||!(span>0)?[0,0,0]:ocLess(ocTimes(ocLess(b.p,a.p),1/span),air_), open=(x,s)=>x<0||t<x?0:Math.min(1,(t-x)/s);
  const heat=down?0:mix('heat'); return {p,w:W,v:ocMix(W,air_,1),alt:down?0:mix('alt'),air:down?0:mix('air'),g:down?1:mix('g'),q:down?0:mix('q'),climb:down?0:mix('climb'),range:mix('range'),heat,hot:shieldHeat(heat),over,drogue:open(E.drogueAt,4),mains:open(E.mainsAt,13),lit:clampA((shieldHeat(heat)-550)/1150,0,1)};
}
/* The orbit it is in after it came out of the air again: {t: seconds after it went in, p, v}. */
function airOut(F){ const t=F.E.t, q=airAt(F,t), x=F.E.leave, u=ocUnit(q.p), n=ocUnit(ocCross(F.s.p,F.s.v)), f=ocUnit(ocCross(n,u)); return {t,p:ocTimes(u,x.r),v:ocMix(ocTimes(u,x.vr),f,x.vh)}; }

/* --- the end of it, in the company --- */
/* Where a place is, in words. */
const airPlace=(p,t)=>{ const u=worldUnder(p,t); return `${Math.abs(u.lat).toFixed(1)}° ${u.lat<0?'S':'N'}, ${Math.abs(u.lon).toFixed(1)}° ${u.lon<0?'W':'E'}`; };
/* A craft is lost, and whoever is aboard with it. What that costs is what it costs on a mission. Says how much reputation went. */
function craftLost(a,ctx,story,phase){
  const h=hullById(a.hullId), crew=a.crewId, seats=a.resources.seats||1, m=ctx.m, outcome={kind:'loss',subsystem:phase?'capsule':'deep_propulsion',failPhase:phase||'deep',story}; state.orbitAssets=orbitAssetList().filter(x=>x!==a); if(h){ h.status='lost'; addHullEvent(h,'lost',m.id); }
  const had=state.rep; state.rep-=Math.min(had,crew?40:8); personnelMissionEvent(false); addSupport(supportDelta(crew?'lossCrewed':'lossUncrewed'),crew?'lossCrewed':'lossUncrewed'); recordLoss(crew?INVESTOR_CONF_SEV_CREWED:INVESTOR_CONF_SEV_UNCREWED); recordEvent('flight','bad',`${a.name} was lost: ${story}`,[aboutPerson(crew)]);
  for(const g of a.guests||[]) loseAssignedCrew(g,a.name,story); if(crew){ loseAssignedCrew(crew,a.name,story); state.crewLost=(state.crewLost||0)+seats; crewLossPage(ctx,m,outcome); applyEraStakes('loss of the crew'); state.poachHeat=Math.max(state.poachHeat||0,POACH_HEAT_ON_FATAL); } return Math.round(had-state.rep);
}
/* It is down, or gone. {title, text, ok}. t: the second it ended. miss: how far from the ships, in km. */
function airLand(a,F,t,miss,aim){
  if(a.kind==='satellite'){ state.orbitAssets=orbitAssetList().filter(x=>x!==a); return {ok:false,title:'Burned up',text:`${a.name} is gone: ${F.story}`}; } /* OV-P4d-4: it has no rocket of yours */
  const name=a.name, crew=a.crewId, M=meetOf(a,F,t-F.E.t,miss), all=[crew,...(a.guests||[])].filter(Boolean), E=F.E, free=()=>{ const b=a.dockedTo; if(b) undockOrbitAssets(a.id); }, where=F.kind==='burnt'?'':airPlace(airAt(F,E.t).p,t), feel=F.body.home?` It pulled ${E.maxG.toFixed(1)} g at most`:'';
  if(F.ok&&(!M||M.ok)){ free(); const r=returnOrbitAsset(a.id); if(r.ok&&M){ meetBook(M,name,all); if(M.sinks&&r.hull){ r.hull.status='expended'; addHullEvent(r.hull,'expended','orbit-return','sank'); } } return {ok:r.ok,title:M&&M.hurt?'Back on the Earth, and hurt':'Back on the Earth',text:`${name} came down at ${where}, ${miss==null?'':homeMissText(miss,aim).replace(/^R/,'r')+', '}at ${E.touch.toFixed(1)} m/s under its parachutes.${feel}, and its shield was ${fI(Math.round(shieldHeat(E.maxHeat)/10)*10)} °C at its hottest.${M?' '+meetTold(M):''}${crew&&!(M&&M.hurt)?' The crew is well.':''}`}; }
  const low=F.kind==='burnt'&&!F.body.home?heatGround(F).map(x=>x.id):[], story=F.ok?M.story:F.story, say=`${name} is gone: ${story}${low.length?` Only ${heatList(low)} came down whole.`:''}`; if(!crew&&(!F.body.home||F.body.whole)){ free(); returnOrbitAsset(a.id); return {ok:false,title:F.kind==='burnt'?'Burned up':'It hit the ground',text:say}; }
  free(); const base=MISSIONS.find(m=>m.id==='crew_orbit')||MISSIONS[0], seats=a.resources.seats||1, m=Object.assign({},base,{name,crew:crew?seats:0}), ctx={m,crewId:crew,hullId:a.hullId,outcome:{kind:'loss'}}, rep=craftLost(a,ctx,story,'return'); if(crew) triggerHearing(ctx); return {ok:false,title:crew?'The ship and its crew are lost':'It is lost',text:`${say}${rep?` That costs ${fI(rep)} reputation.`:''}`};
}
/* A craft nobody watches, up to the present: through the air and out again as often as it takes, or down. */
function airSettle(a,now){
  for(let n=0;n<400;n++){ const s=a.path, x=airAhead(a,s); if(!x||s.t+x.in+x.F.E.t>now) return false; const t=s.t+x.in+x.F.E.t; if(x.F.kind==='through'){ const o=airOut(x.F); heatMarks(a,x.F); a.path={t,p:o.p,v:o.v}; const F=ocFigures(a.path); if(F) a.orbit={band:ocBand(F),inclination:Math.round(F.tilt*100)/100}; continue; }
    const b=a.dockedTo&&orbitAssetById(a.dockedTo); if(b){ undockOrbitAssets(a.id); const G=airFate(b,x.F.s); log('note',airLand(b,G,t).text); } const r=airLand(a,x.F,t,homeMiss({F:x.F,t0:t-x.F.E.t,aim:a.path&&a.path.aim}),a.path&&a.path.aim); log(r.ok?'ok':a.crewId?'bad':'note',r.text); return true; } return false;
}
