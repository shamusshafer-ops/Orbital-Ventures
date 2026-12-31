/* ---------- OV-W4b: a Moon flight by hand ----------
   Its burns can be flown from the world map: point the craft, start the engine, stop it, and set right on the way what was not exact.
   There is always a plan for the rest of the trip. With the player at the controls its burns do not happen by themselves, that is all; after every burn by hand the rest is worked out again from where the craft really is.
   So the autopilot can have it back at any moment, and closing the map gives it back. What limits everybody is `P.fuel`, the m/s left in the tanks.
   P.live: a burn by hand is under way, and only the path from here is known. P.given: the result settled at launch; P.bad: the burns a fault of that launch waits for. `did` is read from P.ev. */
const MOON_JETS=120, MOON_JET_PUSH=.3, MOON_LATE=4, MOON_NEAR=[60000,400000], MOON_ROUND=[100000,3e6], MOON_CORRIDOR=[FM_RE+34000,FM_RE+50000]; // m/s the small jets have of their own; m/s² of them; days of air and food past the job's own; heights that are good enough to stop from and to go round at; how low a way home may aim
const moonDid=(P,k)=>P.ev.some(e=>e.k===k&&e.done&&!e.old), moonNeed=ev=>ev.reduce((n,e)=>n+(e.done?0:e.dv||0),0);

/* --- the rest of the trip, from anywhere --- */
/* The push across the line to the body it goes round that makes its nearest point R; `keep`: how much of its speed up or down it keeps. */
function moonTo(s,R,vrTo){
  const mu=moonMu(s.b), r=ocLen(s.p), u=ocTimes(s.p,1/r), vr0=ocDot(s.v,u), vr=vrTo==null?vr0:vrTo; if(r<=R) return null; let T=ocMix(s.v,u,-vr0), w=ocLen(T); if(w<1e-3){ T=ocCross(u,[0,0,1]); w=ocLen(T)||1; }
  const vt=R*Math.sqrt((vr*vr+2*mu*(1/R-1/r))/(r*r-R*R)), v=ocMix(ocTimes(u,vr),T,vt/w); return {s:{t:s.t,b:s.b,p:s.p,v},cost:ocLen(ocLess(v,s.v))};
}
/* Seconds from now to the air of the Earth, on the way in; Infinity when it never comes. */
function moonAirIn(s){ const o=moonShape(s); if(!(o.near<MOON_AIR)) return Infinity; let t=o.since(MOON_AIR,-1)-o.now; if(t<0) t=Number.isFinite(o.lap)?t+o.lap:Infinity; return t; }
/* Home from a place near the Earth or far from it. {legs, ev, home, cost} */
function moonBack(s,wait,by){
  const n=moonShape(s).near, now=s.t+moonAirIn(s), fast=ocLen(s.p)>3e7||moonShape(s).far>1e8; if((fast?n>=MOON_CORRIDOR[0]&&n<=MOON_CORRIDOR[1]:n<MOON_AIR-40000)&&now<by) return {legs:[],ev:[],home:now,cost:0};
  const a=moonOn(s,s.t+Math.min(wait,moonAirIn(s)/2)), vr=ocDot(a.v,ocUnit(a.p)); let best=null;
  for(const to of [vr].concat(vr>0?[vr*.6,vr*.3,0,-200,-600,-1200]:[vr-200,vr-600,vr-1200])){ const x=moonTo(a,MOON_DIVE,to); if(!x) continue; const o=moonShape(x.s); if(!(o.far<1.2e9)&&to>=0) continue; const home=a.t+moonAirIn(x.s); if(!Number.isFinite(home)) continue; const F=moonFly(x.s,home+60); if(F.why!=='air'||F.legs.length>1) continue; const w=x.cost+Math.max(0,home-by)/OC_DAY*2000; if(!best||w<best.w) best={w,x,home}; }
  return best&&{legs:[best.x.s],ev:[{k:'trim',t:a.t,dv:best.x.cost}],home:best.home,cost:best.x.cost};
}
/* On its way out: the push that brings it past the Moon at one of these heights. {legs, ev, in, near, low, cost}, cheapest first. */
function moonFixes(s,lows,wait,over){
  const F=moonFly(s,s.t+6*OC_DAY), in_=F.legs.find(l=>l.b==='moon'); let ta=0; if(in_) ta=in_.t-moonShape(in_).now; else { let d=Infinity; for(let t=s.t+7200;t<s.t+6*OC_DAY;t+=7200){ const g=ocLen(ocLess(moonOn(s,t).p,worldMoon(t))); if(g<d){ d=g; ta=t; } } }
  const out=[], tb=s.t+wait; for(const k of [0,.15,-.15,.4,-.4,.9]) for(const low of lows){ const t=ta+k*OC_DAY; if(t<tb+.3*OC_DAY) continue; const L=moonHit(s,tb,t,low,over); if(L&&Math.abs(L.low-low)<5000) out.push({legs:[L.go,L.in],ev:[{k:'fix',t:tb,dv:L.cost}],in:L.in,near:L.near,low:L.low,cost:L.cost}); } return out.sort((a,b)=>a.cost-b.cost);
}
/* Within the Moon's pull: the burns that leave it in a low round orbit. {legs, ev, orb, cost} or null. */
function moonRing(s){
  const o=moonShape(s), ok=x=>x>=MOON_R+MOON_NEAR[0]&&x<=MOON_R+MOON_NEAR[1], ring=a=>({t:a.t,b:'moon',p:a.p,v:ocTimes(ocUnit(ocMix(a.v,ocUnit(a.p),-ocDot(a.v,ocUnit(a.p)))),Math.sqrt(MOON_MU/ocLen(a.p)))}), held=o.far<MOON_PULL, main=held?'round':'stop'; if(held&&ok(o.near)&&ok(o.far)) return {legs:[],ev:[],orb:s,cost:0};
  const end=(x,legs,ev,cost)=>{ const q=moonShape(x), a=moonOn(x,x.t+(q.now<=0?-q.now:q.lap-q.now)), c=ring(a), dv=ocLen(ocLess(c.v,a.v)); return Number.isFinite(a.t)?{legs:legs.concat(c),ev:ev.concat({k:main,t:a.t,dv}),orb:c,cost:cost+dv}:null; };
  if(ok(o.near)&&(o.now<-60||held)) return end(s,[],[],0); const back=o.now>=0, all=[]; for(const wait of [120,1800]){ const lead=back?wait:Math.min(wait,-o.now/3), a=moonOn(s,s.t+lead), r=ocLen(a.p); if(r<MOON_R+20000||r>MOON_PULL*.7&&back&&!held) continue; if(ok(r)){ const c=ring(a), dv=ocLen(ocLess(c.v,a.v)); all.push({legs:[c],ev:[{k:main,t:a.t,dv}],orb:c,cost:dv}); } const x=r>MOON_R+MOON_LOW+60000?moonTo(a,MOON_R+MOON_LOW,back&&!held?0:null):null; if(x&&(moonShape(x.s).far<MOON_PULL||!back)) all.push(end(x.s,[x.s],[{k:held||!back?'fix':'stop',t:a.t,dv:x.cost}],x.cost)); }
  if(held&&o.far>MOON_R+MOON_LOW+1000){ const t=s.t+(Math.PI*Math.sqrt(o.a*o.a*o.a/MOON_MU)-o.now+o.lap)%o.lap; if(o.near>MOON_R+8000||o.now>0){ const a=moonOn(s,t), x=moonTo(a,MOON_R+MOON_LOW,0); if(x) all.push(end(x.s,[x.s],[{k:'fix',t,dv:x.cost}],x.cost)); } } return all.filter(Boolean).sort((a,b)=>a.cost-b.cost)[0]||null;
}
/* What is still to come. `w`: the job (moonTrip); `did`: what is behind it; `job`: false to give the job up and only come home. Null when there is no way. {legs, ev, home, cost} */
function moonRest(w,did,s,day,job,was){
  const by=(day+w.days)*OC_DAY-3600, late=by+MOON_LATE*OC_DAY-7200, out=!did.go&&s.b==='earth', done=w.stay?did.stop&&(!w.land||did.land):did.pass, sum=ev=>moonNeed(ev), pack=(legs,ev,home)=>({legs,ev,home,cost:sum(ev)}), join=(A,B)=>B&&pack(A.legs.concat(B.legs),A.ev.concat(B.ev),B.home);
  const past=(L,x)=>{ const F=moonFly(x,x.t+7*OC_DAY), i=F.legs.findIndex((l,j)=>j&&l.b==='earth'), o=moonShape(x), ev=x.b==='moon'&&o.now<0&&!w.stay?[{k:'pass',t:x.t-o.now,dv:null}]:[]; if(i<0) return null; const B=moonBack(F.legs[i],0,late); return B&&join({legs:L.legs.concat(F.legs.slice(1,i+1)),ev:L.ev.concat(ev)},B); }, none={legs:[],ev:[]};
  const swing=x=>{ const o=moonShape(x), all=[past(none,x)]; if(o.now<-60){ const a=moonOn(x,x.t+Math.min(600,-o.now/3)); for(const up of [3e5,9e5,2.3e6]){ const y=moonTo(a,MOON_R+up); if(y) all.push(past({legs:[y.s],ev:[{k:'fix',t:a.t,dv:y.cost}]},y.s)); } } return all.filter(Boolean).sort((a,b)=>a.cost-b.cost)[0]||null; }; // round the far side and home
  const leave=(A,orb,from)=>{ const lap=moonShape(orb).lap; const H=moonHomeBy(orb,from,by); if(!H) return null; if(H.t<s.t+30) return null; return {H,lap,rest:pack(A.legs.concat(H.go,H.e),A.ev.concat({k:'leave',t:H.t,dv:H.cost}),H.home)}; };
  /* only the way home is left, or wanted */
  if(done&&w.home||!job){
    if(!w.home) return null; if(s.b==='earth'){ const B=moonBack(s,1800,late), all=B?[join(none,B)]:[]; if(did.go&&!did.pass&&!did.stop&&!did.leave){ const x=past(none,s); if(x) all.push(x); for(const f of moonFixes(s,[250000,900000,2300000],1800).slice(0,4)){ const y=past(f,f.in); if(y) all.push(y); } } return all.sort((a,b)=>a.cost-b.cost)[0]||null; }
    const o=moonShape(s); if(o.far>MOON_PULL) return swing(s);
    const R=moonRing(s), L=R&&leave(R,R.orb,Math.max(R.orb.t,s.t)+1800); return L&&(L.rest.ev=(did.land&&!did.up?[{k:'up',t:Math.max(s.t+600,w.place?moonLiftWhen(R.orb,w.place,w.spot,Math.max(s.t+600,Math.min(L.H.t-2.6*L.lap,(was||s.t)+(w.ground||2)*OC_DAY-L.lap))):L.H.t-2.5*L.lap),dv:null}]:[]).concat(L.rest.ev).sort((a,b)=>a.t-b.t),L.rest);
  }
  if(done&&!w.home) return pack([],[{k:'give',t:Math.max(s.t+7200,by-7200),dv:null}],Math.max(s.t+7200,by-7200));
  if(did.leave||did.pass||did.over&&s.b==='earth') return null; if(out){ const P=moonPlan(w,s,day,900); return P&&pack(P.legs.slice(1),P.ev,P.home); }
  if(!w.stay){ if(s.b==='moon') return swing(s); const F=moonFly(s,s.t+6*OC_DAY), i=F.legs.findIndex(l=>l.b==='moon'), all=[]; if(i>0){ const h=moonShape(F.legs[i]).near-MOON_R; if(h>=MOON_ROUND[0]&&h<=MOON_ROUND[1]) all.push(past({legs:F.legs.slice(1,i+1),ev:[]},F.legs[i])); } for(const f of moonFixes(s,[250000,900000,2300000],1800).slice(0,6)) all.push(past(f,f.in)); return all.filter(Boolean).sort((a,b)=>a.cost-b.cost)[0]||null; }
  let A=none, x=s; if(s.b==='earth'){ const F=moonFly(s,s.t+6*OC_DAY), i=F.legs.findIndex(l=>l.b==='moon'), h=i>0?moonShape(F.legs[i]).near-MOON_R:-1; if(h>=MOON_NEAR[0]&&h<=MOON_NEAR[1]){ A={legs:F.legs.slice(1,i+1),ev:[]}; x=F.legs[i]; } else { const f=moonFixes(s,[MOON_LOW],1800,w.land&&w.place)[0]||moonFixes(s,[MOON_LOW],300,w.land&&w.place)[0]; if(!f) return null; A=f; x=f.in; } }
  const R=moonRing(x); if(!R) return null; if(w.land&&w.place){ const at=Math.max(R.orb.t,s.t)+.5*OC_DAY, T=moonTurnTo(Object.assign({},R.orb,moonOn(R.orb,Math.max(R.orb.t,s.t))),w.place,w.spot,at); if(T){ R.legs=R.legs.concat(T.s); R.ev=R.ev.concat({k:'turn',t:T.s.t,dv:T.dv}); R.orb=T.s; } } A={legs:A.legs.concat(R.legs),ev:A.ev.concat(R.ev)}; const at=Math.max(R.orb.t,s.t); if(!w.home){ const t=Math.max(at+7200,by-7200); return pack(A.legs,A.ev.concat({k:'give',t,dv:null}),t); }
  const land=w.land?Math.max(at+.15*OC_DAY,was&&was>at+3600?was:at+.9*OC_DAY):0, L=leave(A,R.orb,w.land?land+.7*OC_DAY:at+(did.stop?1800:4*moonShape(R.orb).lap)); if(!L) return null; if(w.land){ L.rest.ev.push(...moonLandEv(R.orb,w,land,L.H.t,L.lap)); L.rest.ev.sort((a,b)=>a.t-b.t); } return L.rest;
}

/* --- the plan and the company --- */
/* Called once as it sets out: what the tanks have, and which burn a fault waits for. */
function moonFill(P,ctx,tr,day){
  const legs=(ctx.sim&&ctx.sim.legs||[]).filter(l=>l.by==='transfer'), last=legs[legs.length-1], o=ctx.outcome; P.day=day; P.spare=Math.round(last&&last.cap!=null?clampA(last.cap-last.dv,0,3000):0); if(farOf(P)) P.spare+=marsLong(P); P.fuel=moonNeed(P.ev)+P.spare+MOON_JETS; P.over=0; P.live=false; P.tr=tr?{eng:tr.eng,count:tr.count||1}:null; P.given=plainRecord(o); P.bad=o.kind==='strand'||o.kind==='loss'?o.subsystem==='life_support'?'time':o.kind==='loss'?'stop':'leave':null; P.stopAt=P.bad==='time'?P.stop:null;
}
function moonFaultAt(P){ if(!P.bad) return null; if(P.bad==='time') return P.stop; const L=P.ev.filter(e=>!e.done), of=P.bad==='stop'?['stop','pass','leave']:farOf(P)?['leave','pass','trim']:['leave','trim']; for(const k of of){ const e=L.find(x=>x.k===k); if(e) return e.t; } const e=L.find(x=>x.sec); return e?e.t:P.home-3600; }
/* What it is now, as things that happened: noted once each. */
function moonSee(rec,s,spent,had){ if(farOf(moonOf(rec))) return marsSee(rec,s,spent,had);
  const P=moonOf(rec), w=moonTrip(rec.ctx.m), o=moonShape(s), t=s.t; let left=spent||0; const add=k=>{ if(moonDid(P,k)) return; P.ev=P.ev.filter(e=>e.k!==k); P.ev.push({k,t,dv:left>=1?Math.round(left):null,done:true}); left=0; const L=moonSay(P,k).log; if(L) log('note',L(rec.name)); };
  if(!moonDid(P,'go')&&(s.b==='moon'||o.far>2.5e8)) add('go'); if(w.stay&&!moonDid(P,'stop')&&s.b==='moon'&&o.far<MOON_PULL&&o.near>MOON_R+8000) add('stop'); if(moonDid(P,'stop')&&!moonDid(P,'leave')&&(s.b==='earth'||o.far>MOON_PULL)) add('leave');
  if(s.b==='moon'&&o.now>0&&o.far>MOON_PULL) P.over_=true; if(!w.stay&&!moonDid(P,'pass')&&P.over_) add('pass'); if(left>=1){ const e=P.ev[P.ev.length-1]; if(e&&e.k==='hand') { e.dv+=Math.round(left); e.t=t; } else P.ev.push({k:'hand',t,dv:Math.round(left),done:true}); } P.ev.sort((a,b)=>a.t-b.t);
}
const moonState=P=>Object.assign({go:false,stop:false,pass:false,land:false,up:false,leave:false,over:!!P.over_},...P.ev.filter(e=>e.done&&!e.old).map(e=>({[e.k]:true})));
/* Work out the rest from `s`, and what that means for the flight. */
function moonAgain(rec,s){
  const P=moonOf(rec), ctx=rec.ctx, far=farOf(P), w=far||P.own?P.what:Object.assign(moonTrip(ctx.m),{place:P.place,spot:P.spot,ground:P.ground},P.days?{days:P.days}:{}), did=moonState(P), was=(P.ev.find(e=>e.k==='land'&&!e.done)||P.landAt&&{t:P.landAt}||{}).t, air=P.own?P.own.airEnd||Infinity:ctx.crewed||rec.crew?(P.day+w.days+(far?MARS_LATE:MOON_LATE))*OC_DAY:Infinity, rest=job=>P.own?ownRest(w,did,s,P,job):far?farRest(w,did,s,P,job,air):moonRest(w,did,s,P.day,job,was), given=P.given||ctx.outcome, sound=R=>R&&moonNeed(R.ev)<=P.fuel+.5&&(R.open||R.home<=air); let full=null, home=null; if(far&&s.b==='mars'&&Number.isFinite(moonShape(s).lap)) s=Object.assign({},s,{turn:farDrift(s.p,s.v)});
  try{ full=rest(true); }catch(e){ console.warn('Moon plan',e); } if(w.land&&w.place&&!did.land&&!sound(full)){ /* another place may lie nearer to its path */ let near=null; for(const p of Object.keys(LAND_PLACES)){ if(p===P.place||p!=='pole'&&moonSunUp(p,s.t+OC_DAY)<2) continue; try{ const q=Object.assign({},w,{place:p,spot:moonSpotFor(p,s.t+OC_DAY)}), R=moonRest(q,did,s,P.day,true,was); if(sound(R)&&(!near||R.cost<near.R.cost)) near={R,q}; }catch(e){} } if(near){ full=near.R; P.place=near.q.place; P.spot=near.q.spot; log('note',`${rec.name}: it will land at another place, ${landPlace(P.place).name}.`); } } const done=w.stay?(w.moon?did.moor:did.stop)&&(!w.land||(far?did.down:did.land)):did.pass; if(!sound(full)) try{ home=rest(false); }catch(e){ console.warn('Moon plan',e); }
  const R=sound(full)?full:sound(home)?home:null, past=P.legs.filter(l=>l.t<s.t-1e-6), behind=P.ev.filter(e=>e.done); P.live=false; delete P.short; delete P.stop; ctx.outcome=Object.assign({},given); if(P.bad==='time'&&P.stopAt) P.stop=P.stopAt;
  if(R){ P.legs=past.concat(s,R.legs); P.ev=behind.concat(R.ev.filter(e=>e.k!=='home').map(e=>({k:e.k,t:e.t,dv:e.dv==null?null:Math.round(e.dv)})),w.home||P.own&&!R.open?[{k:'home',t:R.home,dv:null}]:[]); P.home=R.home; if(R.open) P.open=true; else delete P.open; if(far&&!did.down){ if(R.site) P.site=R.site; else delete P.site; } P.lost=!(sound(full)||done); moonBurns(P,ctx,P.tr); const f=moonFaultAt(P); if(f) P.stop=f; if(P.lost&&!P.bad) Object.assign(ctx.outcome,{kind:'partial',subsystem:given.subsystem||'avionics',failPhase:null,certain:'flown',story:w.stay&&!did.stop?'it did not stop there, and came home without doing its job.':'it came home before the job was done.'}); }
  else{ /* no way that its tanks, or its air, will reach */
    const best=[full,home].filter(Boolean).sort((a,b)=>moonNeed(a.ev)-moonNeed(b.ev))[0], need=best?moonNeed(best.ev):null, span=P.own?Math.max(60,Math.min(OWN_DRIFT,air-s.t)):OC_DAY, F=wayFly(P,s,s.t+span), end=F.at?F.at.t:s.t+span, crew=!!(ctx.crewed||rec.crew), thin=need!=null&&need>P.fuel; P.legs=past.concat(F.legs); P.ev=behind; P.home=end+OC_DAY; P.stop=Math.max(s.t+1,end); P.lost=true; P.short=thin?Math.ceil(need-P.fuel):-1;
    const why=F.why==='ground'?`it was flown into ${MOONLETS[F.at.b]?moonletName(F.at.b):farName(P)}.`:F.why==='air'?'it came into the air of the Earth the wrong way.':thin?`the way back needed ${fI(Math.round(need))} m/s, and the tanks had ${fI(Math.round(P.fuel))}.`:need!=null?'the only way back took longer than its air would last.':'there was no way back from where it was.'; Object.assign(ctx.outcome,{kind:crew&&F.why==='time'?'strand':'loss',subsystem:'deep_propulsion',failPhase:'deep',certain:'flown',nearMiss:null,story:why}); }
  P.landAt=(P.ev.find(e=>e.k==='land'&&!e.done)||{}).t||null; P.over=Math.max(0,Math.round((P.spare||0)+MOON_JETS-(P.fuel-moonNeed(P.ev)))); _moonGap=null; delete P.told; if(P.own){ if(!R){ delete P.open; P.home=P.stop+OC_DAY; } ownStop(rec); } if(far){ _marsLines.delete(P); rec.arriveAbs=Math.ceil(P.home/OC_DAY); if(P.rec) P.rec.arriveAbs=rec.arriveAbs; } return R;
}
/* Somebody left it in the middle of a burn: closing the map, or a game saved then. */
function moonTidy(rec){ const P=moonOf(rec); if(!P.live||moonHolds(rec)) return; const s=wayFly(P,P.legs[P.legs.length-1],ocNow()).legs.pop(), x=moonOn(s,Math.max(s.t,ocNow())); moonSee(rec,x,P.used||0); P.used=0; moonAgain(rec,x); }

/* --- the hands --- */
const MOON_POINTS=[['plan','The next burn','1'],['forward','Forward','2'],['back','Back','3'],['out','Up','4'],['in','Down','5'],['north','North','6'],['south','South','7']];
const moonHand=()=>worldView&&worldView.hand||null, moonHolds=rec=>{ const H=moonHand(); return !!H&&H.rec.id===rec.id; };
/* Why it cannot be flown now, or ''. */
function moonWhyNot(rec,t){ const P=moonOf(rec); if(P.fuel==null) return 'This flight left before it could be flown by hand.'; if(pullWaits(P)) return 'The lander has to come out of the rocket first.'; if(moonDid(P,'land')&&P.ev.some(e=>e.k==='up'&&!e.done)) return 'It waits in orbit for the lander.'; if(moonDid(P,'part')&&P.ev.some(e=>e.k==='land'&&!e.done)) return 'The lander is on its way down.'; if(moonDid(P,'down')&&!moonDid(P,'climb')) return 'It waits in orbit for the lander.'; if(farOf(P)&&moonDid(P,'part')&&!moonDid(P,'climb')) return 'The lander is on its way down.'; if(P.home-t<3600) return 'It is almost in the air of the Earth.'; if(moonBurning(P,t)) return 'The autopilot is in the middle of a burn.'; return ''; }
function moonTake(id){
  const V=worldView, rec=moonFlights().find(x=>x.id===id); if(!V||!rec||V.id!=='flight:'+id||moonWhyNot(rec,ocNow())) return false; const s=moonLegAt(moonOf(rec),ocNow()); V.skip=0; V.rate=Math.min(V.rate,1);
  V.hand={rec,s,nose:moonNose(moonOf(rec),s.t),point:'plan',on:false,jets:false,cut:true,used:0,idle:0,goal:null,say:'You have the controls. The next burn waits for you.'}; moonHandBuild(V); worldShow(true); return true;
}
function moonGive(quiet){ const V=worldView, H=V&&V.hand; if(!H) return false; H.on=false; V.hand=null; orbSound(V,false); moonTidy(H.rec); const e=$('wvHand'); if(e) e.hidden=true; if(!quiet) worldShow(true); return true; }
const moonGoal=P=>P.live?null:P.ev.find(e=>!e.done&&e.sec)||null;
const moonGoalLeg=(P,e)=>P.legs.filter((l,i)=>i&&Math.abs(l.t-e.t)<.5).pop(); // the last one: passing from the Moon's pull to the Earth's makes a leg of its own at that second
/* The change of speed the next burn still wants: before it, all of it; in it, what is missing now. */
function moonWant(H,t){ const G=H.goal; if(G) return ocLess(moonGoalV(G.leg,t,H.s.b),H.s.v); const P=moonOf(H.rec), e=moonGoal(P), l=e&&moonGoalLeg(P,e); if(!l) return null; const b=moonBefore(P,l); return ocLess(l.v,b.v); }
const moonGoalV=(leg,t,b)=>waySwap(moonOn(leg,t),b).v;
function moonBefore(P,l){ const i=P.legs.indexOf(l), a=P.legs[Math.max(0,i-1)]; return waySwap(moonOn(a,l.t),l.b); }
function moonAimAt(H){ if(H.point==='plan'){ const d=moonWant(H,H.s.t); return d&&ocLen(d)>.01?ocUnit(d):H.nose; } return ocFrame(H.s)[H.point]||H.nose; }
function moonPoint(k){ const H=moonHand(); if(!H||!MOON_POINTS.some(p=>p[0]===k)) return false; H.point=k; worldShow(); return true; }
/* Early or late: what the burn for the Moon takes from where the craft is now. */
function moonReaim(H){
  const G=H.goal, s=H.s; if(G&&farOf(moonOf(H.rec))) return H.used?0:marsAim(H,true); if(!G||H.used||s.b!=='earth'||!G.pass||Math.abs(s.t-(G.e.t-G.e.sec/2))<4) return; const L=moonHit(s,s.t+G.e.sec/2,G.pass.t,G.pass.low); if(!L||Math.abs(L.low-G.pass.low)>5000||L.cost>G.e.dv*1.6+60) return; const more=Math.round(L.cost-G.e.dv); G.leg=L.go; G.dv=L.cost; if(more>=10) H.say=`From here it takes ${fI(more)} m/s more.`;
}
/* From here on it is flown, and the old plan is only something to steer by. */
function moonLoose(H,s){
  const P=moonOf(H.rec); if(P.live) return; const e=moonGoal(P), l=e&&moonGoalLeg(P,e); H.goal=l&&Math.abs(s.t-e.t)<Math.max(300,e.sec*1.5)?{leg:l,e,dv:e.dv}:null; if(H.goal&&(e.k==='go'||e.k==='fix')){ const m=P.legs.find(x=>x.b===(P.to||'moon')&&x.t>e.t), o=m&&moonShape(m); H.goal.pass=o?{t:m.t-o.now,low:o.near-MOON_R,near:o.near,n:o.n}:null; } H.push=clampA(e&&e.push||3,.5,25); H.s=s; H.used=0; H.aimed=0; H.idle=0; P.used=0; P.landAt=(P.ev.find(x=>x.k==='land'&&!x.done)||{}).t||null;
  P.live=true; P.ev=P.ev.filter(x=>x.done); P.legs=P.legs.filter(x=>x.t<s.t-1e-6).concat(s); P.home=s.t+(s.b==='sun'?400:30)*OC_DAY; if(P.stop&&P.bad!=='time'&&P.stop<s.t) P.stop=s.t;
}
function moonEngine(on){
  const V=worldView, H=moonHand(); if(!H||modalOpen()) return false; const P=moonOf(H.rec); on=on==null?!H.on:!!on; if(on===H.on) return false; if(on&&!(P.fuel>.01)){ H.say='The tanks are empty.'; worldShow(); return false; }
  if(on){
    const e=P.live?null:moonGoal(P); if(H.point==='plan'&&!P.live&&(!e||e.t-H.s.t>Math.max(300,e.sec*1.5))){ H.say=e?`${moonSay(moonOf(H.rec),e.k).name} is not due for ${orbTime(e.t-H.s.t)}. Choose a direction to burn now.`:'No burn is left. Choose a direction to burn anyway.'; worldShow(); return false; }
    if(!P.live) moonLoose(H,H.s); V.skip=0; if(V.rate===0) V.rate=1; H.say=''; H.goal0=H.used; moonReaim(H); } H.on=on; H.idle=0; worldShow(true); return true;
}
/* The pull of one body or the other. */
const moonSide=s=>{ if(s.b==='earth') return ocLen(ocLess(s.p,worldMoon(s.t)))<MOON_PULL-2000?moonSwap(s,'moon'):s; return ocLen(s.p)>MOON_PULL+2000?moonSwap(s,'earth'):s; };
/* How much time may pass in this frame. */
function moonHandStep(V,wall,sec){
  const H=V.hand, P=moonOf(H.rec); if(H.on) return Math.min(sec,wall*(V.rate>1&&!H.jets?10:1)); if(P.live) return Math.min(sec,wall*60); const e=moonGoal(P), now=ocNow(); if(!e) return sec; const lead=e.t-e.sec/2-30-now; if(lead>0){ if(sec<lead) return sec; V.rate=1; V.skip=0; H.say=`${moonSay(moonOf(H.rec),e.k).name}: turn to it and be ready.`; return lead+.01; } return Math.min(sec,wall);
}
/* The clock has moved: bring the craft to it. */
function moonHandFly(V,wall){
  const H=V.hand, P=moonOf(H.rec), now=ocNow(); if(!P.live&&moonDid(P,'down')&&!moonDid(P,'climb')){ moonGive(); return; } /* the lander is on the ground: the ship waits */ if(!P.live){ const e=moonGoal(P); if(e&&e.t<=now){ const l=moonGoalLeg(P,e), i=P.legs.indexOf(l), from=P.legs[Math.max(0,i-1)]; moonLoose(H,moonOn(from,now)); H.idle=-6; H.say='The burn is late. Start the engine, or it goes past.'; } else { H.s=moonLegAt(P,now); if(P.live===false) orbTurnNose(H,moonAimAt(H),wall*Math.max(1,Math.min(10,WORLD_RATES[V.rate][0]))); return; } }
  let left=now-H.s.t, n=0; while(left>1e-6&&n++<4000){
    if(!H.on){ orbTurnNose(H,moonAimAt(H),left); const F=wayFly(P,H.s,now); H.s=F.at||moonOn(F.legs[F.legs.length-1],now); if(F.at) return moonHit_(H); break; }
    if(H.goal&&H.point==='plan'&&farOf(P)) marsAim(H); const h=Math.min(left,.25), there=orbTurnNose(H,moonAimAt(H),h), a=H.jets?MOON_JET_PUSH:H.push; let dv=Math.min(a*h,P.fuel);
    if(H.goal&&H.cut&&H.point==='plan'){ /* it lights once it points there, and stops when nothing is missing along its nose */
      const w=moonWant(H,H.s.t), c=ocDot(w,H.nose), true_=c>(H.used===H.goal0?.9995:.94)*ocLen(w); if(ocLen(w)<.02){ dv=0; H.on=false; H.say='There is nothing to add.'; } else if(!true_&&H.used===H.goal0) dv=0; else if(c<=a*h||!true_&&!there){ dv=clampA(c,0,dv); H.on=false; H.say='Engine off.'; } }
    const x=moonOn(H.s,H.s.t+h/2); x.v=ocMix(x.v,H.nose,dv); H.s=waySide(P,moonOn(x,x.t+h/2)); P.fuel=Math.max(0,P.fuel-dv); H.used+=dv; P.used=H.used; left-=h; if(!(P.fuel>.01)){ H.on=false; H.say='The tanks are empty.'; }
    if(P.bad&&P.bad!=='time'&&(H.goal?(H.goal.e.k===(P.bad==='stop'?'stop':'leave')||!!farOf(P)&&H.goal.e.k==='pass')&&H.used>H.goal.dv*.3:H.used>100&&moonFaulty(P,H))) P.stop=Math.min(P.stop||Infinity,H.s.t); if(ocLen(H.s.p)<wayFloor(H.s.b)) return moonHit_(H);
  }
  if(P.live){ P.legs[P.legs.length-1]=H.s; if(!H.on){ H.idle+=wall; if(H.idle>1.5) moonSettle(H); } }
}
/* A fault of the launch shows at the burn it was settled for, early or late. */
const moonFaulty=(P,H)=>P.bad==='stop'?moonDid(P,'go')&&!moonDid(P,'stop'):moonDid(P,'stop')||!P.given||H.s.b===(P.to||'moon');
function moonHit_(H){ const P=moonOf(H.rec); if(P.what&&P.what.hit&&H.s.b===(P.what.moon||P.to||'moon')){ H.on=false; P.legs[P.legs.length-1]=H.s; P.live=false; delete P.stop; P.home=H.s.t; H.used=P.used=0; return; } H.on=false; P.legs[P.legs.length-1]=H.s; const o=moonShape(H.s), ok=H.s.b==='earth'&&(o.far<1e8?o.near<MOON_AIR-40000:o.near>=FM_RE+20000&&o.near<=FM_RE+62000); moonSee(H.rec,H.s,H.used); H.used=P.used=0; const s=H.s; if(ok){ P.live=false; P.home=s.t; const w=farOf(P)?P.what:moonTrip(H.rec.ctx.m), d=moonState(P), done=w.stay?d.stop&&(!w.land||d.land||d.down):d.pass; if(!done) Object.assign(H.rec.ctx.outcome,{kind:'partial',subsystem:'avionics',certain:'flown',story:'it came home before the job was done.'}); } else { P.live=false; P.home=s.t+OC_DAY; P.stop=s.t; Object.assign(H.rec.ctx.outcome,{kind:'loss',subsystem:'deep_propulsion',failPhase:'deep',certain:'flown',nearMiss:null,story:s.b!=='earth'?`it was flown into ${farName(P)}.`:'it came into the air of the Earth the wrong way.'}); } }
/* The burn is over: what has it done, and what now? */
function moonSettle(H){
  const P=moonOf(H.rec), had=H.goal&&H.goal.e.k, s=H.s; moonSee(H.rec,s,H.used,had); const spent=H.used; H.used=P.used=0; H.goal=null; H.idle=0; const R=moonAgain(H.rec,s), e=moonNext(H.rec); H.say=!R?moonAlarm(P):P.lost?'The job cannot be done from here any more. The plan is now to come home.':spent<.02&&had?'It went past without a burn. There is a new plan.':e&&(e.k==='fix'||e.k==='trim')&&e.dv>=1?`The path is a little off. Set it right with ${fI(Math.max(1,e.dv))} m/s, in ${orbTime(e.t-s.t)}.`:'The path is good.'; H.point='plan'; if(worldView) worldShow(true);
}
const moonAlarm=P=>P.own&&!P.own.airEnd?'No plan fits what is left in the tanks. It drifts.':P.short>0?`It is ${fI(P.short)} m/s short of a way home.`:'There is no way home from here.';
function orbTurnNose(H,to,sec){ return orbTurn(H,to,Math.max(0,sec)); }

/* --- on the screen --- */
/* Where it is going if nothing more is done, in words. {text, bad} */
function moonAhead(s){
  const km=m=>worldFar(Math.max(0,m)), o=moonShape(s), deep=l=>{ const n=moonShape(l).near; return n<FM_RE+20000?{text:'Comes home far too steep',bad:true}:n<=FM_RE+62000?{text:'Comes home at the right depth'}:n<MOON_AIR?{text:'Comes home too shallow',bad:true}:{text:`Misses the Earth by ${km(n-FM_RE)}`,bad:true}; };
  if(s.b==='moon'){ if(o.near<MOON_R&&(o.now<0||o.far<MOON_PULL)) return {text:'Hits the Moon',bad:true}; if(o.far<MOON_PULL) return {text:`Round the Moon: lowest ${km(o.near-MOON_R)}, highest ${km(o.far-MOON_R)}`}; if(o.now<0) return {text:`Passes the Moon ${km(o.near-MOON_R)} up`}; const F=moonFly(s,s.t+5*OC_DAY), e=F.legs.find(l=>l.b==='earth'); return e?deep(e):{text:'Leaves the Moon'}; }
  const F=moonFly(s,s.t+7*OC_DAY), i=F.legs.find(l=>l.b==='moon'); if(i){ const n=moonShape(i).near; return n<MOON_R?{text:'Hits the Moon',bad:true}:{text:`Passes the Moon ${km(n-MOON_R)} up`}; } if(F.why==='air'&&o.far>1e8) return deep(s); if(o.near<MOON_AIR&&o.far<1e8) return {text:'Falls back to the Earth',bad:true}; return {text:Number.isFinite(o.far)?`Highest point ${km(o.far-FM_RE)}${o.far>5e7?', and it misses the Moon':''}`:'Leaves the Earth for good',bad:!Number.isFinite(o.far)};
}
function moonHandBuild(V){
  let h=$('wvHand'); if(!h){ h=document.createElement('aside'); h.id='wvHand'; h.className='orb-panel wv-hand'; h.setAttribute('aria-label','Flying by hand'); ($('wvFoot')||V.host).prepend(h); }
  h.innerHTML=`<div class="wv-hand-top"><b id="wvhGoal"></b><span id="wvhWhen"></span></div><p id="wvhAhead"></p><div class="wv-points" role="group" aria-label="Where it points">${MOON_POINTS.map(([k,t,n])=>`<button type="button" class="btn ghost" data-mpoint="${k}" title="Key ${n}" onclick="moonPoint('${k}')">${t}</button>`).join('')}</div>
  <div class="orb-row"><button type="button" class="btn launch" id="wvhEngine" title="Space" onclick="moonEngine()">Start the engine</button><label><input type="checkbox" id="wvhCut" checked onchange="moonSet('cut',this.checked)"> Stop it when the burn is done</label><label><input type="checkbox" id="wvhJets" onchange="moonSet('jets',this.checked)"> Small jets</label>${orbBtn('Give it to the autopilot','moonGive()')}</div><p id="wvhSay" class="moon-now" role="status"></p><div class="dim wv-hand-keys">Space engine · 1–7 point · G small jets · → while the engine burns: ten times as fast</div>`; h.hidden=false; V.handText={};
}
function moonSet(k,on){ const H=moonHand(); if(!H||k!=='cut'&&k!=='jets') return; H[k]=!!on; const e=$(k==='cut'?'wvhCut':'wvhJets'); if(e) e.checked=!!on; worldShow(); }
function moonHandShow(V){
  const H=V.hand; if(!H) return; const P=moonOf(H.rec), t=H.s.t, put=(id,x,c)=>{ if(V.handText[id]===x+(c||'')) return; V.handText[id]=x+(c||''); const e=$(id); if(e){ e.textContent=x; if(c!=null) e.className=c; } }, e=H.goal?H.goal.e:moonGoal(P), off=Math.acos(clampA(ocDot(H.nose,moonAimAt(H)),-1,1))*180/Math.PI; let when='';
  if(H.goal) when=`${orbMs(ocLen(moonWant(H,t)))} still to add`; else if(P.live) when=`${orbMs(H.used)} added`; else if(e){ const a=e.t-e.sec/2-t; when=`${fI(e.dv)} m/s for ${orbTime(e.sec)}, ${a>0?'start in '+(a<600?`${Math.floor(a/60)}:${String(Math.floor(a%60)).padStart(2,'0')}`:orbTime(a)):'start now'}`; } put('wvhGoal',e?moonSay(moonOf(H.rec),e.k).name:P.live?'Burning by hand':'No burn is left'); put('wvhWhen',when);
  if(!V.handAt||V.n-V.handAt>14||!P.live){ V.handAt=V.n; const a=P.live||!e||!H.ahead||H.aheadOf!==P.legs.length+'|'+P.home?farOf(P)?marsAhead(P,H.s):moonAhead(H.s):H.ahead; H.ahead=a; H.aheadOf=P.legs.length+'|'+P.home; put('wvhAhead','If nothing more is done: '+a.text.charAt(0).toLowerCase()+a.text.slice(1)+'.',a.bad?'shop-warn bad':'dim'); }
  put('wvhEngine',H.on?'Stop the engine':'Start the engine'); put('wvhSay',H.say||''); const q=V.host.querySelectorAll?V.host.querySelectorAll('[data-mpoint]'):[]; for(const b of q){ const on=b.dataset.mpoint===H.point; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); } orbSound(V,H.on);
}
/* Keys while it is flown. True: it was one of these. */
function moonKey(e){ const H=moonHand(); if(!H) return false; const k=e.key; if(k===' '){ if(!e.repeat) moonEngine(); return true; } if(k==='g'||k==='G'){ moonSet('jets',!H.jets); return true; } const p=MOON_POINTS.find(x=>x[2]===k); if(p){ moonPoint(p[0]); return true; } return false; }
