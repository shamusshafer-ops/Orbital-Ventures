/* ---------- OV-X5: one way to set out ----------
   A mission and a ship of your own fly by the same rules. tripFly() is the only door to the path planners, tripPark() the only place that picks the orbit a launch leaves from, and tripSetOut() the only place that turns a job into a flight. jobPath() asks the same three for the planner, so what a job shows before launch is what it flies.
   What a job costs, how long it takes and what it pays is not decided here and is as it always was: the days and burns are those of the job (moonTrip, marsTrip), the odds and the pay are settled in sim.js.
   A mission ship under way can also be called back: P.quit. It then comes home without doing its job, and nothing is paid. No random numbers. */
const tripFly=(w,park,day,soon)=>(!farOf(w)?moonPlan:w.way==='sling'?slingPlan:w.to==='mars'?marsPlan:deepPlan)(w,park,day,soon);
/* The launch of that day, and the orbit it ends in: {U, park}. ctx: a real launch, whose own climb counts. */
function tripPark(w,day,notBefore,m,ctx){
  const U=farOf(w)?moonLaunch(day,notBefore,t=>ocUnit(marsWay(w.trip,t))):moonLaunch(day,notBefore), low=FM_RE+185000; return {U,park:Object.assign({},ctx&&ocFromLaunch(m,ctx,U)||Object.assign({t:U.t+600},ocPlaced(low,0,Math.sqrt(FM_MU/low),U.tilt,U.node,U.past+20)),{b:'earth'})};
}
/* The whole trip of job `w` from a launch on that day: {P, U, park, B: the lander's figures}, or null. */
function tripFor(w,day,notBefore,m,ctx,spec){
  if(farOf(w)) w=Object.assign({},w,{trip:Object.assign(plainRecord(w.trip),{abs:day})}); const {U,park}=tripPark(w,day,notBefore,m,ctx), noon=U.t+4.5*OC_DAY, where=!farOf(w)&&w.land?moonPlaceFor(noon):null, B=where&&ctx?(landingEnvFrom(ctx,spec||{})||{}).build:null; if(where) w=Object.assign({},w,{ground:moonGround(B),place:where.place,spot:moonSpotFor(where.place,noon)});
  const P=tripFly(w,park,day); if(!P) return null; P.day=day; P.legs=P.legs.map(l=>Object.assign({},l)); if(farOf(w)) P.days=w.days; else if(where) Object.assign(P,{ground:w.ground,days:Math.max(w.days,Math.ceil(P.home/OC_DAY)-day),place:w.place,spot:w.spot,notPlace:where.dark});
  P.what=plainRecord(w); P.at=tripAt(P,'stop','pass','give'); return {P,U,park,B};
}
/* When the first of these moments is; its end when it has none of them. */
const tripAt=(P,...k)=>{ for(const q of k){ const e=P.ev.find(x=>x.k===q); if(e) return e.t; } return P.home; };
/* The trip as it will be flown, from today's launch. Null when no way is found. */
function tripSetOut(ctx,w,tx){
  const m=ctx.m, day=absDay(), spec=tx&&tx.spec||{}, X=tripFor(w,day,state.orbitSec||0,m,ctx,spec); if(!X) return null; const {P,U,park,B}=X, o=ctx.outcome, tr=spec.transfer||state.transfer;
  if(P.place){ P.spec={lander:spec.lander||null,robot:spec.robot||null,descent:spec.descent||null,transfer:spec.transfer||null}; P.design=B?landerCopy(B.design):null; releaseSets(P,ctx,spec,park); if(P.release) P.spec.release=P.release; }
  if(o.kind==='strand'||o.kind==='loss') P.stop=o.subsystem==='life_support'?(tripAt(P,'leave','trim','pass','stop')+P.home)/2:o.kind==='loss'?tripAt(P,'stop','pass'):tripAt(P,'leave','trim','pass'); /* a stage that fails does it when it is needed */
  moonBurns(P,ctx,tr); moonFill(P,ctx,tr,day); if(P.site) log('note',`${m.name}: it is to land at ${marsPlace(P.site).name}.`); P.dark=U.dark; P.call=!ctx.routine&&!(delegation()&&delegation().flying===ctx.hullId); clockToLaunch(park); return P;
}

/* --- a job in the planner --- */
/* The job in hand when it goes to the Moon or a planet, with the route chosen for it. */
function jobInHand(){ const m=missionById(state.activeMission); if(!m||!m.profile) return null; if(tripKind(m)) return m; const q=missionWithArch(m.id); return moonTrip(q)?q:null; }
const jobIsMoon=m=>!!m&&!tripKind(m), jobGoes=m=>!!m.profile&&(!!tripKind(m)||!!moonTrip(missionWithArch(m.id)));
const JOB_WAYS=w=>w.land?w.home?'Land, and come home':'Land, and stay':w.stay?w.home?'Into orbit, and home':'Into orbit, to stay':w.home?'Fly past, and come home':'One way';
/* The real path of the job in hand, for the launch day it is planned for. A planet's takes a moment to work out, so while a slider moves the plain curves stand in for it. now: do not wait. */
const _jobPaths=new Map(); let _jobWait=null, _jobWant='';
function jobPath(now){
  const m=jobInHand(); if(!m) return null; const moon=jobIsMoon(m), t=moon?null:_tripShown&&_tripShown.t; if(!moon&&!t) return null; const day=moon?Math.max(absDay(),tripRocket(m).ready):t.abs, key=[m.id,day,t?[t.to,t.out,t.wait,t.back].join():JSON.stringify(m.profile.map(l=>l.name)),!!state.research.aerocapture,(state.moonSites||[]).length,state.landing&&state.landing.flown].join('|'); if(!moon&&!now&&!_jobPaths.has(key)){ if(_jobWant!==key){ _jobWant=key; clearTimeout(_jobWait); _jobWait=setTimeout(()=>{ if(_jobWant!==key||!worldView||plnWho()!=='job') return; if(jobPath(true)){ worldView.sideKey=null; plnLook(_pln.look); worldShow(true); } },250); } return null; }
  return tripKeep(_jobPaths,key,()=>{ try{ const q=moon?m:tripMission(m,t), X=tripFor(farTrip(q),day,0,q); if(X) X.P.m=q.id; return X&&X.P; }catch(e){ console.warn('Job path',e); return null; } },30);
}
/* Can the rocket for it do it? {rk, ok, bad: the first burn it cannot make, food} */
function jobFit(m){ const rk=tripRocket(m), read=f=>rk.rec&&rk.rec.spec?withOrderSpec(rk.rec,f):whatIf({activeMission:m.id},f), S=read(()=>{ const s=simulateMission(m); return {ok:!!s.ok,legs:s.legs.map(l=>({name:l.name,dv:l.dv,cap:l.cap,pass:l.pass,by:l.by})),food:m.crew?lifeSupport(m,state.eclss).consumables:0}; }), bad=S.legs.find(l=>!l.pass)||null; return Object.assign(S,{rk,bad,ok:S.ok&&!bad}); }
/* What a job shows under its drop-downs: for the Moon all of it, for a planet the real path under its own card. */
function jobHTML(m){
  const moon=jobIsMoon(m), P=jobPath(), row=plnRow, D=t=>dayToDate(Math.floor(t/OC_DAY)), at=k=>P&&P.ev.find(e=>e.k===k); let h=''; if(moon){
    const F=jobFit(m), bench=F.rk.kind==='bench', name=bench?'This rocket':esc(F.rk.name), say=!P?'No way there was found.':F.ok?`${name} can do it.`:F.bad?`${name} is not strong enough: “${esc(F.bad.name)}” needs ${fI(F.bad.dv)} m/s and it has ${fI(Math.max(0,F.bad.cap||0))}.`:`${name} is not ready for this trip.`, pay=planRead(()=>missionPlan(m));
    h+=`<p class="cmp-verdict" role="status" style="border-color:var(${P&&F.ok?'--ok':'--bad'})">${say}</p><div class="page-actions">${P&&planDrawn()?`<button class="btn" type="button" onclick="plnPlay()">${_pln.play!=null?'Stop':'Watch it'}</button>`:''}<button class="btn" type="button" onclick="setTab('bench')">Open Engineering</button></div>`; if(P) h+=`<h4>Time</h4><dl class="job-facts">${row(F.rk.kind==='hull'?'Launch, when it is ready':'Launch, if ordered today',dayToDate(P.day))+row('Leaves the Earth',D(at('go').t))+row(P.what.stay?'In orbit round the Moon':'Passes the Moon',D(P.at))+(at('land')?row('Lands',D(at('land').t)):'')+(at('leave')?row('Leaves for home',D(at('leave').t)):'')+(P.what.home?row('Home',D(P.home)):'')+row('The job takes',`${Math.max(m.days||0,P.days||0)} days`)}${P.place?row('Lands at',landPlace(P.place).name):''}${m.crew?row(`Food, water and air for ${m.crew}`,`${F.food.toFixed(1)} t`):''}${pay?row('Pays',fM(pay.adjPayout||pay.payout||m.payout)):''}</dl><p class="dim">The Moon can be reached on any day.</p>`;
  }
  h+=goalNote(m.id); if(!P) return h+(moon?'':'<p class="dim">Working out the path&hellip;</p>'); const burns=P.ev.filter(e=>e.dv), made=!moon&&tripTerms(m).home===0, there=e=>made&&e.k==='leave'; /* fuel made there does not come from the Earth */ return h+`<h4>${moon?'Burns':'As it will be flown'}</h4><dl class="job-facts">${burns.map(e=>row(moonSay(P,e.k).name+(there(e)?', with propellant made there':''),fI(e.dv)+' m/s')).join('')}${row(`<b>Together${made?', with propellant from the Earth':''}</b>`,`<b>${fI(moonNeed(P.ev.filter(e=>!there(e))))} m/s</b>`)}</dl><h4>There</h4><dl class="job-facts">${plnThere(P,{}).join('')}</dl>`;
}

/* --- another plan for a mission on its way --- */
/* All that moonAgain() needs to know of a flight before it looks for a way: w the job, did what is done, air until when the crew can breathe, was the landing as planned, and rest(true: the job, false: only home). */
function tripAsks(rec,s){
  const P=moonOf(rec), ctx=rec.ctx, far=farOf(P), w=far||P.own?P.what:Object.assign({},P.what||moonTrip(ctx.m),{place:P.place,spot:P.spot,ground:P.ground},P.days?{days:P.days}:{}), did=moonState(P), was=(P.ev.find(e=>e.k==='land'&&!e.done)||P.landAt&&{t:P.landAt}||{}).t, air=P.own?P.own.airEnd||Infinity:ctx.crewed||rec.crew?(P.day+w.days+(far?MARS_LATE:MOON_LATE))*OC_DAY:Infinity;
  return {w,did,was,air,far,rest:job=>P.own?ownRest(w,did,s,P,job):far?farRest(w,did,s,P,job,air):moonRest(w,did,s,P.day,job,was),done:w.stay?(w.moon?did.moor:did.stop)&&(!w.land||(far?did.down:did.land)):did.pass};
}
/* Still near the Earth on the way to a planet: it can simply turn round, which takes days in place of years. Null when that is too much for its tanks. */
function tripTurnBack(s,fuel,by){ if(s.b!=='earth') return null; const B=moonBack(s,1800,by); return B&&B.cost<=fuel+.5?B:null; }
const jobHome=(rec,s,A)=>A.far&&tripTurnBack(s,moonOf(rec).fuel,A.air)||A.rest(false);
/* Can it be called back? Only a mission that is to come home, before its job is done. */
function jobMayQuit(rec){ const P=moonOf(rec); if(!P||isOwn(rec)||P.live||P.quit||P.short||P.lost||pullWaits(P)&&pullHand()) return false; const A=tripAsks(rec,moonLegAt(P,ocNow())); return !!A.w.home&&!A.done&&!A.did.leave&&!A.did.pass&&!moonDid(P,'part')&&!moonDid(P,'trim'); }
/* The way home from where it is now: {R, need, home, bad}. It may not say more than the player knows: a fault stays hidden. */
function jobQuitPlan(rec){ const P=moonOf(rec); let s=moonLegAt(P,ocNow()); if(s.b==='mars'&&Number.isFinite(moonShape(s).lap)) s=Object.assign({},s,{turn:farDrift(s.p,s.v)}); const A=tripAsks(rec,s); let R=null; try{ R=jobHome(rec,s,A); }catch(e){ console.warn('Way home',e); } if(!R) return {bad:farOf(P)?`There is no way to turn back from here. It has to go on to ${farName(P)}.`:'There is no way to turn back from here.'}; const need=moonNeed(R.ev), X={R,need,home:R.home}; if(need>P.fuel+.5) X.bad=`${fI(Math.ceil(need-P.fuel))} m/s short.`; else if(R.home>A.air) X.bad='The crew’s air would not last that long.'; return X; }
function showJobPlan(id){
  const rec=moonFlights().find(f=>f.id===id); if(!rec||!jobMayQuit(rec)) return false; const P=moonOf(rec), X=jobQuitPlan(rec), tok=esc(id), when=t=>ownDate(t);
  showModal(`<h2>${esc(rec.name)}: another plan</h2><p>${fI(Math.floor(P.fuel))} m/s of Δv left.</p><div class="go-row"><div><b>${JOB_WAYS(P.what||tripAsks(rec,moonLegAt(P,ocNow())).w)}</b><span>${fI(moonNeed(P.ev))} m/s still to burn, home ${when(P.home)}</span></div><button class="btn ghost" type="button" disabled>The plan now</button></div><div class="go-row"><div><b>Call it back</b><span>${X.need!=null?`${fI(X.need)} m/s still to burn, home ${when(X.home)}. `:''}The job is not done and nothing is paid.</span>${X.bad?`<span class="shop-warn bad">${esc(X.bad)}</span>`:''}</div><button class="btn ${X.bad?'ghost':'launch'}" type="button" ${X.bad?'disabled':''} onclick="hideModal();jobQuit('${tok}')">Do this</button></div><div class="orb-row"><button class="btn ghost" type="button" data-first onclick="hideModal()">Close</button></div>`); return true;
}
function jobQuit(id){
  const rec=moonFlights().find(f=>f.id===id); if(!rec||!jobMayQuit(rec)||jobQuitPlan(rec).bad) return false; if(moonHolds(rec)) moonGive(true); const P=moonOf(rec); P.quit=true; moonAgain(rec,moonLegAt(P,ocNow())); log('note',`${rec.name} is called back. It should be home on ${ownDate(P.home)}.`); if(worldView) worldShow(true); return true;
}
