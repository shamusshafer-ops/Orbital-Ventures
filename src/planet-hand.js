/* ---------- OV-W4c-3: a Mars flight by hand ----------
   The controls are those of a Moon flight (moon-hand.js). Here is what they need to know about Mars: where the craft goes if nothing more is done, and the rest of the trip worked out from wherever it is: round the Earth, round the Sun, at Mars or on the way back.
   `w` is the job as it set out (P.what, from marsTrip). Paths come from farHit and marsSettle in planet-trip.js, so a trip flown by hand and one by the autopilot obey the same sums. No random numbers. */
const MARS_LATE=40, MARS_FLOOR=MARS_R+30000, MARS_OK=[150000,1500000], MARS_AIR_OK=[36000,60000], MARS_IN_OK=[FM_RE+27000,FM_RE+57000], MARS_FIX_LAST=12*OC_DAY, MARS_IN_MOST=11500, MARS_DAY_WORTH=[25,4], MARS_KEEP=150, MARS_FUSS=25; // days of air and food past the plan's own; where it is lost; heights over Mars good enough to stop from, or to brake in the air; how low a way home may come in; when a small error is set right; m/s far out that a capsule can still come home with; m/s that being home a day sooner is worth, when the tanks can pay and when they cannot; m/s it likes to keep; what a change of the orbit round Mars must save to be asked for
const wayFly=(P,s,end)=>farOf(P)?farFly(s,end,P.to,farMoon(P)):moonFly(s,end);
const waySwap=(s,b)=>s.b===b?s:(s.b==='earth'||s.b==='moon')&&(b==='earth'||b==='moon')?moonSwap(s,b):farSwap(s,b);
const wayFloor=b=>b==='sun'?0:b==='moon'?MOON_R:b==='earth'?MOON_AIR:farBall(b)+30000;
/* The pull of one world or another. */
function waySide(P,s){
  if(!farOf(P)) return moonSide(s); { const m=farMoon(P); if(MOONLETS[s.b]) return ocLen(s.p)>FAR_PULL[s.b]*1.0005?moonletSwap(s,moonletHome(s.b)):s; if(m&&s.b===P.to&&ocLen(ocLess(s.p,moonletAt(m,s.t).p))<FAR_PULL[m]*.9995) return moonletSwap(s,m); } if(s.b!=='sun') return ocLen(s.p)>FAR_PULL[s.b]+2000?farSwap(s,'sun'):s; for(const b of [P.to,'earth']) if(ocLen(ocLess(s.p,worldHelio(b,s.t)))<FAR_PULL[b]-2000) return farSwap(s,b); return s;
}
/* The moon that pulls at it: the one it goes to. */
const farMoon=P=>P&&P.what&&P.what.moon||null;
/* Fly on until second `end`, from world to world, or until it meets the ground or the air. As moonFly. */
function farFly(s,end,to,moon){
  const legs=[s]; for(let guard=0;guard<8;guard++){
    if(moon&&s.b===to){ const q=moonShape(s), M=moonletMeets(s,moon,Math.min(end,s.t+(q.far>FAR_PULL[to]?q.since(FAR_PULL[to],1)-q.now:Math.min(end-s.t,Math.max(q.lap*2,40*OC_DAY))))); if(M){ s=M.in; legs.push(s); continue; } }
    if(s.b==='sun'){ const all=[to,'earth'].map(b=>{ let x=s; if(ocLen(ocLess(s.p,worldHelio(b,s.t)))<FAR_PULL[b]+2e6){ x=moonOn(s,s.t+OC_DAY); if(ocLen(ocLess(x.p,worldHelio(b,x.t)))<FAR_PULL[b]) return null; } return farIn(x,b,end); }).filter(x=>x&&x.t<end).sort((a,b)=>a.t-b.t); if(!all.length) return {legs,why:'time'}; s=all[0]; legs.push(s); continue; }
    const o=moonShape(s), floor=wayFloor(s.b); let hit=o.near<floor?o.since(floor,-1)-o.now:Infinity; if(hit<=0) hit=Number.isFinite(o.lap)?hit+o.lap:Infinity; const out=o.far>FAR_PULL[s.b]?o.since(FAR_PULL[s.b],1)-o.now:Infinity, dt=Math.min(hit,out); if(!(s.t+dt<end)) return {legs,why:'time'};
    s=moonOn(s,s.t+dt); if(dt===hit) return {legs,why:s.b==='earth'?'air':'ground',at:s}; s=farSwap(s,MOONLETS[s.b]?moonletHome(s.b):'sun'); legs.push(s);
  } return {legs,why:'time'};
}
/* What its path does at world b if nothing is done: {legs, in, near, low, S, fast, n, cost: 0}, or null when it never gets there. */
function farComes(s,b,to,end){
  const F=farFly(s,end,to), i=F.legs.findIndex((l,j)=>l.b===b&&(j||moonShape(l).now<0&&!Number.isFinite(moonShape(l).lap))); if(i<0) return null; const l=F.legs[i], o=moonShape(l); if(!(o.fast>0)) return null;
  return {legs:F.legs.slice(1,i+1),ev:[],in:l,near:l.t-o.now,low:o.near,S:ocMix(ocTimes(o.E,1/o.e),ocCross(o.n,o.E),Math.sqrt(1-1/(o.e*o.e))),fast:o.fast,n:o.n,cost:0};
}
/* Its leg round the Sun, now or as soon as it is away from the world it is at: {s, legs}. */
function farSun(s,to){ if(s.b==='sun') return {s,legs:[]}; const F=farFly(s,s.t+(s.b==='earth'?60:900)*OC_DAY,to), i=F.legs.findIndex(l=>l.b==='sun'); return i<0?null:{s:F.legs[i],legs:F.legs.slice(1,i+1)}; }
/* From a place round the Sun to world b by second ta, as a speed. */
function sunGuess(a,b,ta){ const K=tripPath(ocTimes(deepFlat(a.p),1/WORLD_AU),tripBodyAt(b,ta/OC_DAY),(ta-a.t)/OC_DAY); return K&&worldEq(ocTimes(K.v1,WORLD_AU/OC_DAY)); }
/* Round the Sun: the push that passes world b at R, about second ta. The same shape as farComes, or null. */
function farFix(s,b,to,tf,ta,R,side){
  const Q=farSun(s,to); if(!Q) return null; const t=Math.max(tf,Q.s.t+(Q.s===s?0:OC_DAY)); if(ta-t<2*OC_DAY) return null; const a=moonOn(Q.s,t), miss=ocLen(ocLess(moonOn(Q.s,ta).p,worldHelio(b,ta)));
  const H=farHit(a,b,ta,R,side,miss<2e10?a.v:sunGuess(a,b,ta)||a.v); if(!H||Math.abs(H.low-R)>4000) return null; return {legs:Q.legs.concat(H.go,H.in),ev:[{k:'fix',t,dv:H.cost}],in:H.in,near:H.near,low:H.low,S:H.S,fast:H.fast,n:moonShape(H.in).n,cost:H.cost};
}
/* The cheapest of the days it may be done: at once, or, when little is wrong, shortly before it gets there. */
function farFixes(s,b,to,days,R,side){
  let best=null; for(const ta of days){ const x=farFix(s,b,to,s.t+1800,ta,R,side); if(x&&(!best||x.cost<best.x.cost)) best={x,ta}; } if(!best) return null; const last=best.ta-MARS_FIX_LAST; if(best.x.cost<2&&last>s.t+10*OC_DAY){ const y=farFix(s,b,to,last,best.ta,R,side); if(y&&y.cost<8) return y; } return best.x;
}
/* Already within its pull: a push across the line. */
function farNudge(s,R){ const o=moonShape(s), a=moonOn(s,s.t+Math.min(1800,-o.now/3)), x=moonTo(a,R); if(!x) return null; const q=moonShape(x.s); if(!(q.fast>0)) return null; return {legs:[x.s],ev:[{k:'fix',t:a.t,dv:x.cost}],in:x.s,near:x.s.t-q.now,low:q.near,S:ocMix(ocTimes(q.E,1/q.e),ocCross(q.n,q.E),Math.sqrt(1-1/(q.e*q.e))),fast:q.fast,n:q.n,cost:x.cost}; }

/* --- home --- */
/* From anywhere on the way home, or with nothing else left to do. {legs, ev, home, cost}; `tb`: when it should be there; `by`: the last second its air lasts. */
function marsBack(s,tb,by,wait,to){ to=to||'mars';
  const pack=x=>{ const o=moonShape(x.in); return {legs:x.legs,ev:x.ev.map(e=>Object.assign({},e,{k:'trim'})),home:x.in.t+o.since(MOON_AIR,-1)-o.now,cost:x.cost}; }, ok=x=>x.low>=MARS_IN_OK[0]&&x.low<=MARS_IN_OK[1], W=TRIP_TO[to], till=Math.min(by,s.t+(to==='mars'?1500:Math.max(4500,W.home*1.3))*OC_DAY), most=to==='mars'?900:Math.max(900,W.home), fast=Math.max(MARS_IN_MOST,Math.sqrt(W.entry*W.entry-2*FM_MU/6.5e6));
  if(s.b==='earth'&&Number.isFinite(moonShape(s).lap)&&moonShape(s).far<FAR_PULL.earth) return moonBack(s,1800,by);
  const N=farComes(s,'earth',to,till); if(N&&ok(N)) return pack(N); if(s.b==='earth'&&moonShape(s).now<0) return (x=>x&&pack(x))(farNudge(s,MOON_DIVE));
  const east=farEast([0,0,1]), days=[]; if(N) days.push(N.near); if(tb>s.t+4*OC_DAY) days.push(tb); let best=farFixes(s,'earth',to,days,MOON_DIVE,east); if(best&&best.cost<250) return pack(best);
  /* far off its way: any day that its tanks and its air allow */
  const Q=farSun(s,to); if(!Q) return null; const a=moonOn(Q.s,Q.s.t+(wait||1800)), all=[]; for(let d=50;d<=most&&a.t+d*OC_DAY<till;d+=10){ const ta=a.t+d*OC_DAY, v=sunGuess(a,'earth',ta); if(!v) continue; const e=ocLen(ocLess(moonOn({t:a.t,b:'sun',p:a.p,v},ta).v,worldSpeed(q=>worldHelio('earth',q),ta,900))); if(e<fast) all.push({ta,c:ocLen(ocLess(v,a.v))}); }
  all.sort((x,y)=>x.c-y.c); for(const g of all.slice(0,3)){ if(best&&g.c>best.cost) break; const x=farFix(s,'earth',to,a.t,g.ta,MOON_DIVE,east); if(x&&(!best||x.cost<best.cost)) best=x; } return best&&pack(best);
}
/* The burn at `s` that goes home for second tb. */
function marsGoHome(s,tb){ const B=farHit(s,'earth',tb,MOON_DIVE,farEast([0,0,1])); if(!B||Math.abs(B.low-MOON_DIVE)>4000) return null; const o=moonShape(B.in); return {legs:[B.go,B.mid,B.in],home:B.in.t+o.since(MOON_AIR,-1)-o.now,cost:B.cost}; }

/* --- at Mars --- */
/* The same place, but on an orbit with its lowest point at R and laps of k Martian days. */
function marsRound(a,k,R){
  const r=ocLen(a.p), u=ocUnit(a.p), vr=ocDot(a.v,u), lap=k*MARS_SOL, A=Math.cbrt(MARS_MU*lap*lap/(4*Math.PI*Math.PI)); R=Math.min(R,r); const e=1-R/A; if(e<0||r>A*(1+e)) return null; const vt=Math.sqrt(MARS_MU*A*(1-e*e))/r, up=Math.sqrt(Math.max(0,MARS_MU*(2/r-1/A)-vt*vt))*(vr<0?-1:1), v=ocMix(ocTimes(ocUnit(ocMix(a.v,u,-vr)),vt),u,Math.abs(r-R)<1?0:up), orb={t:a.t,b:'mars',p:a.p,v}; orb.turn=farDrift(orb.p,orb.v); return {orb,cost:ocLen(ocLess(v,a.v))};
}
/* From an orbit round Mars, or a way into one (`make(k)`: {legs, ev, orb, t} for laps of k days), to home. {legs, ev, home, cost, t: when it is in orbit, end: when it starts to leave} */
function marsLeave(make,laps,T,tb,s0,by,fuel){
  const plan=tb-T.back*OC_DAY, base=make(1)||make(laps[0]), lap=base?moonShape(base.orb).lap:MARS_SOL, first=Math.max(plan,(base?base.t:s0)+.6*lap), late=first>plan+OC_DAY;
  const all=[]; for(const d of late?[0,lap/OC_DAY,8,16,30]:[-30,-20,-10,0,10,20,30]) for(const h of [0,10,20,30]){ const t=first+d*OC_DAY, end=tb+h*OC_DAY, back=t>s0+60&&end<by?farLambert('mars',t,'earth',end):null; if(!back||ocLen(back.out)>T.home+6000) continue; const X=marsSettle(make,back.out,t,laps); if(X&&X.b.t>X.x.t+30&&!(X.T&&X.T.t<X.x.t+30)) { const over=X.c-(fuel-MARS_KEEP); all.push({X,end,w:over<=0?X.c+h*MARS_DAY_WORTH[0]:X.c+over*20+h*MARS_DAY_WORTH[1]+1e3}); } }
  all.sort((x,y)=>x.w-y.w); for(const {X,end} of all.slice(0,3)){ const H=marsGoHome(X.b.s,end); if(!H) continue;
    const ev=X.x.ev.map(e=>({k:e[0],t:e[1],dv:e[2]})), legs=X.x.legs.slice(); if(X.T){ legs.push(X.T.s); ev.push({k:'turn',t:X.T.t,dv:X.T.cost}); } ev.push({k:'leave',t:X.b.s.t,dv:H.cost}); return {legs:legs.concat(H.legs),ev,home:H.home,cost:moonNeed(ev),t:X.x.t,end:X.T?X.T.t:X.b.t};
  } return null;
}
/* In orbit already: leave it as it is, or change how long a lap takes at the next lowest point, so that it points home on the day. */
function marsHeld(s){
  const o=moonShape(s), here=Object.assign({},s,{turn:farDrift(s.p,s.v)}), none={legs:[],ev:[],orb:here,t:s.t}; if(o.near<MARS_R+100000){ /* too low to stay */ const a=moonOn(here,s.t+(o.lap/2-o.now+o.lap)%o.lap), v=ocTimes(ocUnit(a.v),Math.sqrt(MARS_MU*(2/ocLen(a.p)-2/(ocLen(a.p)+MARS_LOW)))), orb={t:a.t,b:'mars',p:a.p,v}; orb.turn=farDrift(orb.p,orb.v); return k=>({legs:[orb],ev:[['lift',a.t,ocLen(ocLess(v,a.v))]],orb,t:a.t}); }
  let w=-o.now; while(w<900) w+=o.lap; const a=moonOn(here,s.t+w), now=o.lap/MARS_SOL; return k=>{ if(Math.abs(k-now)<.004) return none; const x=marsRound(a,k,o.near); return x?{legs:[x.orb],ev:[['fix',a.t,x.cost]],orb:x.orb,t:a.t}:none; };
}

/* --- what is still to come ---
   As moonRest: `did` is what is behind it, `job` false gives the job up and only comes home. Null when there is no way. {legs, ev, home, cost} */
function marsRest(w,did,s,P,job,by){
  const T=w.trip, day=P.day, tb=(day+T.days)*OC_DAY-3600, o=moonShape(s), pack=(legs,ev,home)=>({legs,ev,home,cost:moonNeed(ev)}), join=(A,B)=>B&&Object.assign(pack(A.legs.concat(B.legs),A.ev.concat(B.ev),B.home),{site:B.site}), bound=s.b==='mars'&&o.far<FAR_PULL.mars, laps=now=>now?[now].concat(MARS_LAPS):MARS_LAPS;
  const lander=(R,A)=>{ /* down and up again, as long as there is time for it */ if(!R||!w.land||did.climb) return R; if(!did.down&&!job) return R; { const old=k=>(P.ev.find(e=>e.k===k)||{}).t, L=marsLandPlan([s].concat(A?A.legs:[],R.legs),R.t,R.end,did.down?P.site&&{site:P.site,part:old('part'),down:old('down')}:null); if(L){ R.site=L.site; R.ev=R.ev.concat(marsLandEv(L).filter(e=>!did[e.k])).sort((a,b)=>a.t-b.t); return R; } } const from=R.t, end=R.end-2*OC_DAY, ev=[]; if(!did.down){ if(!job) return R; const t=Math.min(from+3*OC_DAY,from+(end-from)*.3); if(end-t<OC_DAY) return null; ev.push({k:'down',t,dv:null}); } ev.push({k:'climb',t:Math.max(end,s.t+3600),dv:null}); R.ev=R.ev.concat(ev).sort((a,b)=>a.t-b.t); return R; };
  const done=w.stay?did.stop&&(!w.land||did.down):did.pass;
  if(done&&!w.home) return pack([],[{k:'give',t:s.t+7200,dv:null}],s.t+7200);
  if(bound&&(did.stop||!job)) { if(!w.home) return null; const make=marsHeld(s), go=(m,l)=>marsLeave(m,l,T,tb,s.t,by,P.fuel), asIs=o.near<MARS_R+100000?null:go(()=>make(o.lap/MARS_SOL),[1]), R=go(make,laps(o.lap/MARS_SOL)); return lander(asIs&&asIs.cost<=P.fuel&&(!R||asIs.cost<=R.cost+MARS_FUSS)?asIs:R); }
  if(done||!job||did.leave) return !w.home||job&&!done?null:marsBack(s,tb,by);
  if(did.pass) return null;
  /* still round the Earth: the whole trip again, from this orbit */
  if(s.b==='earth'&&o.far<FAR_PULL.earth&&!did.go){ if(o.near<MOON_AIR) return null; const G=marsPlan(w,s,day,900); return G&&Object.assign(pack(G.legs.slice(1),G.ev,G.home),{site:G.site}); }
  /* on the way there, or going past */
  const past=s.b==='mars'&&o.now>=0, at=P.at||(day+T.out)*OC_DAY, N=past?null:farComes(s,'mars','mars',at+60*OC_DAY), days=N?[N.near]:[]; for(const d of [0,-8,8,20,40]) if(at+d*OC_DAY>s.t+3*OC_DAY) days.push(at+d*OC_DAY);
  if(!w.stay){ if(past) return null; /* the way past Mars, and what is burned there */
    if(!w.home){ const good=x=>x.low>MARS_R+100000&&x.low<MARS_R+2e7, x=N&&good(N)?N:s.b==='mars'?farNudge(s,MARS_LOW):farFixes(s,'mars','mars',days,MARS_LOW,farEast(MARS_POLE)); return x&&pack(x.legs,x.ev.concat({k:'give',t:x.near,dv:null}),x.near); }
    const swing=x=>{ if(!x||x.low<MARS_R+100000) return null; const H=marsGoHome(moonOn(x.in,x.near),tb); return H&&pack(x.legs.concat(H.legs),x.ev.concat({k:'pass',t:x.near,dv:H.cost}),H.home); }, all=[swing(N)]; const ta=N?N.near:at, back=farLambert('mars',ta,'earth',tb), I=N?ocTimes(N.S,N.fast):(farLambert('earth',day*OC_DAY,'mars',ta)||{}).in;
    if(back&&I&&(!all[0]||all[0].cost>25)){ const R=farSwing(I,back.out), n=ocCross(I,back.out); all.push(swing(s.b==='mars'?farNudge(s,R):farFixes(s,'mars','mars',days,R,()=>n))); } return all.filter(Boolean).sort((a,b)=>a.cost-b.cost)[0]||null; }
  const good=x=>{ if(w.air&&w.skim) return skimOk(w,x.in); const h=x.low-MARS_R, q=w.air?MARS_AIR_OK:mine?[mine-MARS_R-3e5,mine-MARS_R+3e5]:MARS_OK; return h>=q[0]&&h<=q[1]; }, mine=w.home?null:w.low, R=w.air?w.skim?N?skimR(w,'mars',N.fast):w.skim.R:MARS_AIR:mine||MARS_LOW; let x=null, make=null, seeds=MARS_LAPS;
  if(past){ const a=moonOn(s,s.t+240), low=clampA(o.near,MARS_LOW,ocLen(a.p)); make=k=>{ const y=marsRound(a,k,low); return y&&{legs:[y.orb],ev:[['stop',a.t,y.cost]],orb:y.orb,t:a.t}; }; }
  else{
    if(N&&good(N)) x=N; else if(s.b==='mars') x=farNudge(s,R);
    else { let n=farEast(MARS_POLE); if(w.home){ const ta=N?N.near:at, leave=tb-T.back*OC_DAY, back=farLambert('mars',leave,'earth',tb), I=N?ocTimes(N.S,N.fast):(farLambert('earth',day*OC_DAY,'mars',ta)||{}).in, C=back&&I&&farChoose(ocUnit(I),ocLen(I),ta,back.out,leave,R,w.air); if(C) n=S=>ocMix(C.n,S,-ocDot(S,C.n)); } x=farFixes(s,'mars','mars',days,R,n); }
    if(!x) return null; const a=moonOn(x.in,x.near);
    make=k=>{ const sk=w.air&&w.skim&&skimStop(w,a,2*Math.cbrt(MARS_MU*Math.pow(k*MARS_SOL/(2*Math.PI),2))-MARS_LOW), y=sk?{orb:sk}:w.air&&w.skim?null:marsRound(a,k,ocLen(a.p)); if(!y) return null; if(!w.air) return {legs:[y.orb],ev:[['stop',a.t,y.cost]],orb:y.orb,t:a.t}; const low=Object.assign({},y.orb,{turn:null}), q=moonShape(low), top=moonOn(low,sk?low.t+q.lap/2-q.now:a.t+q.lap/2), v=ocTimes(ocUnit(top.v),Math.sqrt(MARS_MU*(2/ocLen(top.p)-2/(ocLen(top.p)+(mine||MARS_LOW))))), orb={t:top.t,b:'mars',p:top.p,v}; orb.turn=farDrift(orb.p,orb.v); return {legs:[low,orb],ev:[...(sk?skimEv(sk).map(e=>[e.k,e.t,null]):[['stop',a.t,null]]),['lift',top.t,ocLen(ocLess(v,top.v))]],orb,t:top.t}; };
  }
  const A={legs:x?x.legs:[],ev:x?x.ev:[]}; if(!w.home){ const y=make(w.far?marsLap(mine||MARS_LOW,w.far):1); return y&&pack(A.legs.concat(y.legs),A.ev.concat(y.ev.map(e=>({k:e[0],t:e[1],dv:e[2]})),{k:'give',t:y.t+7200,dv:null}),y.t+7200); }
  return join(A,lander(marsLeave(make,seeds,T,tb,x?x.near:s.t,by,P.fuel-(x?x.cost:0)),A));
}
/* What it is now, as things that happened: as moonSee. `had`: the burn that was being flown. */
function marsSee(rec,s,spent,had){
  const P=moonOf(rec), w=P.what, o=moonShape(s), t=s.t, here=s.b===P.to, moon=!!MOONLETS[s.b], held=(here||moon)&&(moon||o.far<FAR_PULL[P.to]); let left=spent||0; const add=k=>{ if(moonDid(P,k)) return; P.ev=P.ev.filter(e=>e.k!==k); P.ev.push({k,t,dv:left>=1?Math.round(left):null,done:true}); left=0; const L=moonSay(P,k).log; if(L) log('note',L(rec.name)); };
  if(!moonDid(P,'go')&&(s.b!=='earth'||o.far>FAR_PULL.earth)) add('go'); if(w.stay&&!moonDid(P,'stop')&&held&&o.near>wayFloor(s.b)) add('stop'); if(w.moon&&s.b===w.moon&&!moonDid(P,'moor')&&o.far<FAR_PULL[s.b]&&o.near>wayFloor(s.b)) add('moor'); if(moonDid(P,'moor')&&!moonDid(P,'away')&&(!moon||o.far>=FAR_PULL[s.b])) add('away'); if(moonDid(P,'stop')&&!moonDid(P,'leave')&&!held) add('leave'); if(!w.stay&&!w.hit&&!moonDid(P,'pass')&&here&&o.now>-60){ add('pass'); wayOn(rec); }
  if(left>=1){ const k=/^(fix|trim|turn|lift|rise|tilt|cross)$/.test(had||'')?had:'hand', e=P.ev.filter(x=>x.done).pop(); if(k==='hand'&&e&&e.k==='hand'){ e.dv+=Math.round(left); e.t=t; } else P.ev.push({k,t,dv:Math.round(left),done:true}); } P.ev.sort((a,b)=>a.t-b.t);
}
/* Where it is going if nothing more is done, in words: as moonAhead. */
function marsAhead(P,s){
  const km=m=>worldFar(Math.max(0,m)), n=farName(P), o=moonShape(s), F=farFly(s,s.t+(P.to==='mars'?700:Math.max(4500,TRIP_TO[P.to].out[1]*1.3))*OC_DAY,P.to,farMoon(P)), i=F.legs.findIndex((l,j)=>j&&l.b!=='sun'), l=F.legs[i];
  { /* near a moon, or on the way to one */ const m=MOONLETS[s.b]?s:F.legs[1]&&MOONLETS[F.legs[1].b]&&s.b===P.to?F.legs[1]:null; if(m){ const q=moonShape(m), R=farBall(m.b), nm=STATE_OF[m.b]; if(q.near<wayFloor(m.b)&&(q.now<0||q.far<FAR_PULL[m.b])) return {text:'Hits '+nm,bad:true}; if(q.far<FAR_PULL[m.b]) return {text:`Round ${nm}: periapsis ${km(q.near-R)}, apoapsis ${km(q.far-R)}`}; if(q.now<0) return {text:`Passes ${nm} ${km(q.near-R)} up`}; return {text:`Leaves ${nm} for ${n}`}; } }
  const deep=l=>{ const h=moonShape(l).near; return h<FM_RE+20000?{text:'Comes home far too steep',bad:true}:h<=FM_RE+62000?{text:'Comes home at the right depth'}:h<MOON_AIR?{text:'Comes home too shallow',bad:true}:{text:`Misses the Earth by ${km(h-FM_RE)}`,bad:true}; }, there=l=>{ const h=moonShape(l).near-farBall(P.to); return h<30000?{text:'Hits '+n,bad:true}:{text:`Passes ${n} ${km(h)} up`}; };
  if(s.b===P.to){ if(o.far<FAR_PULL[P.to]) return o.near<wayFloor(P.to)?{text:'Hits '+n,bad:true}:{text:`Round ${n}: periapsis ${km(o.near-farBall(P.to))}, apoapsis ${km(o.far-farBall(P.to))}`}; if(o.now<0) return there(s); return l&&l.b==='earth'?deep(l):{text:`Leaves ${n} and goes round the Sun`}; }
  if(P.what.hit){ const x=there(l&&l.b===P.to?l:s.b===P.to?s:null||s); if(l&&l.b===P.to&&/^Hits/.test(x.text)) return {text:x.text+', as planned'}; }
  if(s.b==='earth'){ if(o.far<FAR_PULL.earth) return o.near<MOON_AIR?{text:'Falls back to the Earth',bad:true}:{text:`Apoapsis ${km(o.far-FM_RE)}, still held by the Earth`}; if(o.now<0) return deep(s); }
  return l?l.b==='earth'?deep(l):there(l):{text:moonDid(P,'leave')||moonDid(P,'pass')||P.lost?'Goes round the Sun and misses the Earth':`Goes round the Sun and misses ${n}`,bad:s.b==='sun'};
}
/* The burn for a planet takes many minutes, and the craft moves on meanwhile: what is still to add is worked out again on the way, from where it will be in the middle of the rest. `first`: it has not been lit yet, and may be early or late. */
function marsAim(H,first){
  const G=H.goal, s=H.s; if(!G||G.e.k!=='go'||s.b!=='earth'||!G.pass) return; const left=ocLen(moonWant(H,s.t)); if(!first&&(left<8||H.used-(H.aimed||0)<Math.min(G.e.dv*.08,left*.5))) return; H.aimed=H.used;
  const to=moonOf(H.rec).to, L=(to==='mars'?farHit:deepHit)(moonOn(s,s.t+left/H.push/2),to,G.pass.t,G.pass.near,S=>ocMix(G.pass.n,S,-ocDot(S,G.pass.n))); if(!L||L.cost>left*1.6+60) return; G.leg=L.go; if(!first) return; const more=Math.round(L.cost-G.e.dv); G.dv=L.cost; if(more>=10) H.say=`From here it takes ${fI(more)} m/s more.`;
}
/* What that burn costs more by hand because it is so long: part of it pushes the wrong way. It is in the tanks, so that a good pilot does not run short. */
const marsLong=P=>{ const e=P.ev.find(x=>x.k==='go'); return e&&e.sec?Math.round(e.dv*FM_MU/Math.pow(ocLen(P.legs[0].p),3)*e.sec*e.sec/20):0; };
