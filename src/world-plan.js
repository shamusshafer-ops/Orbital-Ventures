/* ---------- OV-W11: the company's side of the world map ----------
   What the old Solar System page told, on the real map: who has been to a world, what it takes to get there, its jobs, and the trip planner with its path drawn where it will really be.
   The figures are those of sim.js and trips.js; this file only shows them. While a trip is planned the picture is that of its launch day (planTime); the company's own clock is not touched. */
const PLAN_OUT='#f5a623', PLAN_BACK='#5fd0dc';
const planOn=()=>!!(worldView&&worldView.side==='plan');
const planDrawn=()=>planOn()&&!!worldView.gl&&!worldView.flat; /* the real map shows the path, so the small one is not needed */
const planTrip=()=>planDrawn()&&plnWho()==='job'&&_tripShown?_tripShown.t:null;

/* Open the map at the planner, or at one world. */
function openPlan(){ if(!worldView&&!openWorld('earth')) return false; worldSide('plan'); return true; }
function worldSide(k){
  const V=worldView; if(!V) return; V.side=k==='plan'?'plan':'here'; V.sideKey=null; _trip.play=null; _tripRun++;
  if(k==='plan'){ const m=plnWho()==='job'&&tripMissionBase(); if(!m&&V.gl&&!V.flat){ worldShow(true); plnLook(_pln.look); } if(m&&V.gl&&!V.flat){ worldPick('sun'); V.want=ORBITAL_ELEMENTS[tripTerms(m).to].a*WORLD_AU/1000*4.1; V.pitch=1.05; } }
  worldShow(true);
}
/* Take up a job without leaving the map. */
function worldJob(id){
  if(!worldView) return flyTo(id); /* from the live globe */
  if(!guardOrdinaryAction('Mission selection')) return false; const m=missionById(id); if(!m||state.rep<m.minRep||!missionTechMet(m)) return false; state.activeMission=id; _pln.who='job'; render(); if(worldView) worldSide('plan'); return true;
}
function worldWhoShow(on){ const V=worldView; if(!V) return; V.who=!!on; const b=$('wvWho'); if(b){ b.classList.toggle('on',V.who); b.setAttribute('aria-pressed',String(V.who)); } }

/* The time the picture shows, in the clock of ocNow(). */
function planTime(V){
  const t=ocNow(), q=V&&V===worldView&&V.at&&V.at.group==='sky'?plnShown():null, p=q?null:V&&V===worldView&&V.at&&V.at.group==='sky'?planTrip():null; if(q) return plnTime(q); return p?(p.abs+(_trip.play===null?0:_trip.play*p.days))*OC_DAY:t;
}
/* The path, for worldPaths(): [name, colour, points from the Sun]. */
function planLines(){ const P=plnShown(); if(P) return plnLines(P); const t=planTrip(); if(!t) return []; const T=tripTracks(t), key=[tripTo(t),t.abs,t.out,t.wait,t.back].join(), out=(L,c,n)=>({n,c,key,pts:()=>L.map(r=>worldEq(ocTimes(r,WORLD_AU)))}); return [out(T.out,PLAN_OUT,'plan#out')].concat(T.back?[out(T.back,PLAN_BACK,'plan#back')]:[]); }
/* Where it leaves, arrives and comes home, and the ship while the trip is played. */
function planMarks(t){
  const P=plnShown(); if(P) return plnMarks(P,t);
  const p=planTrip(); if(!p) return []; const to=tripTo(p), name=TRIP_TO[to].name, d=t/OC_DAY-p.abs, at=r=>q=>ocMix(worldBody('sun',q),worldEq(ocTimes(r,WORLD_AU)),1), mark=(id,say,r,color)=>({id:'plan:'+id,name:say,group:'plan',kind:'plan',color,at:at(r)}), out=[];
  if(d<p.out) out.push(mark('there',`${p.back&&!p.wait?'Pass':'Reach'} ${name}, ${dayToDate(p.abs+p.out)}`,tripBodyAt(to,p.abs+p.out),PLAN_OUT));
  if(p.wait&&d<p.out+p.wait) out.push(mark('leave',`Leave ${name}, ${dayToDate(p.abs+p.out+p.wait)}`,tripBodyAt(to,p.abs+p.out+p.wait),PLAN_BACK));
  if(p.back&&d<p.days) out.push(mark('home',`Home, ${dayToDate(p.abs+p.days)}`,tripBodyAt('earth',p.abs+p.days),PLAN_BACK));
  if(d>0&&d<p.days){ const s=tripShip(p,d); if(s.phase!=='wait') out.push(mark('ship','The ship',s.r,'#ffffff')); } return out;
}
function planWhen(V,t){
  const P=V.at&&V.at.group==='sky'?plnShown():null; if(P) return plnWhen(P,t);
  const p=V.at&&V.at.group==='sky'?planTrip():null; if(!p) return ''; const d=t/OC_DAY-p.abs, day=dayToDate(Math.floor(t/OC_DAY)), name=TRIP_TO[tripTo(p)].name; if(d<=0) return `The planets on ${day}, the day you leave`;
  const s=tripShip(p,d), n=fI(Math.floor(s.day)); return `${day}: ${s.phase==='wait'?`at ${name}, day ${n} of ${p.wait}`:s.phase==='back'?`flying home, day ${n} of ${p.back}`:`flying out, day ${n} of ${p.out}`}`;
}

/* --- who has been where --- */
function worldWho(id){ const seen={}, L=[]; if(bodyFirsts(id).length) L.push(['You','#ffcb45']); for(const h of rivalsAtBody(id)) if(!seen[h.rival.id]){ seen[h.rival.id]=1; L.push([h.rival.name.split(' ')[0],h.rival.color]); } return L; }

/* --- the panel for one world --- */
function planJobHTML(p){
  const m=missionById(p.id), open=p.available&&!p.done, why=[]; if(!p.available){ if(p.minRep>state.rep) why.push(`reputation ${p.minRep}, you have ${Math.round(state.rep)}`); const r=p.reqResearch&&!state.research[p.reqResearch]&&RESEARCH.find(x=>x.id===p.reqResearch); if(r) why.push(`research: ${r.name}`); if(needsTrackingNetwork(m)&&!trackingStationCount()) why.push('a tracking station'); if(!why.length) why.push('earlier work first'); }
  return `<div class="wv-job"><b>${esc(p.name)}</b><span>${p.done?'done':p.available?fM(p.adjPayout||p.payout):'not yet'}</span><small>${p.crew?`${p.crew} crew, ${fI(p.days)} days`:'no crew'}${p.window&&!p.done?`. Next good day: ${p.window.date}`:''}${why.length?`. Needs ${esc(why.join(' and '))}`:''}</small>${open?`<button class="btn" type="button" onclick="worldJob('${m.id}')">${state.activeMission===m.id?'Your job now':'Take this job'}</button>`:''}${GOALS[m.id]&&!p.done?`<small>Goal: ${goalSays(m.id)}</small>`:''}</div>`;
}
/* missionPlan() and mapPlanHTML() note the launch windows they work out in the company; looking must leave no trace. */
function planRead(read){ const was=state.windows; state.windows=Object.assign({},was); try{ return read(); } finally{ state.windows=was; } }
/* The First Signal: the radio of the company's first satellite is still on its way out, at the speed of light. Real stars, light years.
   It only looks at the date of that flight. It pays nothing and nothing depends on it. */
const SIGNAL_STARS=[['Proxima Centauri',4.25],["Barnard's Star",5.96],['Sirius',8.6],['Epsilon Eridani',10.5],['Procyon',11.5],['Tau Ceti',11.9],['Altair',16.7],['Vega',25],['Pollux',33.8],['Arcturus',36.7],['Capella',42.9],['Castor',51],['Aldebaran',65],['Regulus',79],['Alkaid',104],['Achernar',139]];
function firstSignal(){
  const f=flightLog().find(x=>x.missionId==='first_sat'&&x.kind==='success'); if(!f) return null; const ly=Math.max(0,(absDay()-f.up)/365.25);
  return {from:f.up,ly,passed:SIGNAL_STARS.filter(s=>s[1]<=ly).pop()||null,next:SIGNAL_STARS.find(s=>s[1]>ly)||null,back:SIGNAL_STARS.filter(s=>s[1]*2<=ly).pop()||null};
}
function firstSignalHTML(){
  const s=firstSignal(); if(!s) return ''; const day=n=>absDayToParts(s.from+n*365.25).y;
  return `<h3>The first signal</h3><p>Your first satellite went up on ${dayToDate(s.from)}. Its radio is still travelling: ${s.ly<1?'less than a light year':s.ly.toFixed(1)+' light years'} out${s.passed?`, past ${s.passed[0]}`:''}.${s.next?` It reaches ${s.next[0]} in ${day(s.next[1])}.`:''}</p>${s.back?`<p class="dim">Anybody at ${s.back[0]} has had time to answer. Nothing so far.</p>`:''}`;
}
function worldBodyHTML(id){
  if(id==='sun'){ const far=missionById('oort_precursor'); return firstSignalHTML()+(far?`<h3>Beyond the planets</h3>${planJobHTML(missionPlan(far))}`:''); }
  const b=BODIES.find(x=>x.id===id); if(!b) return ''; const P=bodyPlan(id), row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, out=[conjunctionHTML(id)], mine=bodyFirsts(id), them=rivalsAtBody(id), stand=(state.landed||[]).filter(q=>q.body===id).length; if(stand&&!mine.length) mine.push(stand===1?'a lander of your own':`${stand} landers of your own`);
  if(id!=='earth'){
    out.push('<h3>Who has been here</h3>',mine.length||them.length?(mine.length?row('You',esc(mine.join(', '))):'')+them.map(h=>row(`<i class="wv-dot" style="background:${h.rival.color}"></i>${esc(h.rival.name)}`,`${esc(h.name)}, ${h.year}`)).join(''):'<p class="dim">Nobody yet.</p>');
    out.push(findWorldHTML(id)); if(b.legs.length) out.push(`<details data-fold="legs"><summary>Speed needed, step by step</summary>${b.legs.map(l=>row(esc(l.label),`${fI(l.dv)} m/s`)).join('')}<p class="dim">From the ground, there and back. Each step is a burn of its own.</p></details>`);
    const c=nextConjunction(id); if(c&&!c.inBlackout) out.push(row('Next behind the Sun',`in ${Math.max(1,Math.round(c.daysToNext/30))} months`)); /* no radio then */
    const r=P.routes.isru; if(r) out.push(row('Propellant made there',!r.known?'needs research':r.site?r.online?`${r.tons.toFixed(1)} t ready`:`needs a working ${esc(facilityById(r.site).name)}`:'yes'));
  } else {
    if((state.depot||0)>.05) out.push(row('Propellant in the depot',`${round2(state.depot)} t`)); const ev=state.econEvents||[]; if(ev.length) out.push('<h3>The market</h3>',ev.map(e=>row(esc(e.label),`${e.monthsLeft} months`)).join('')); out.push(trackingPanelHTML());
  }
  if(P.missions.length) out.push('<h3>Jobs</h3>',P.missions.map(planJobHTML).join('')); else if(id!=='earth') out.push('<p class="dim">There is no job here yet.</p>'); return out.join('');
}
/* The way for the job in hand. A trip has its figures in the planner, so only what else there is to do is said here. */
function planRouteHTML(){
  if(plnWho()!=='job') return ''; const m=jobInHand(); if(!m) return mapPlanHTML(); const hull=hangarFor(m)[0], dark=needsTrackingNetwork(m)&&!trackingStationCount();
  return `${dark?'<p>This flight needs a tracking station first.</p>':''}<div class="page-actions">${hull?pageButton('Go to Operations',`goToHull('${hull.hullId}')`,true):''}${dark?pageButton('Build tracking',"selectBody('earth')"):''}${m.profile?pageButton('Change the route','openRoutePlan()'):''}</div>`;
}
/* When there is no such job yet. */
const planOthersHTML=()=>plnJobs().length?'':'<p class="dim">Jobs that go to the Moon or a planet can be planned here too. None is open to you yet.</p>';
/* Called with the rest of the panel, several times a second: works only when something changed. */
function worldSideShow(V,all){
  const plan=V.side==='plan', box=$('wvSide'); if(!box) return; const cw=state.committedWindow, key=[V.side,V.id,V.flat,!!V.gl,absDay(),state.activeMission,cw&&cw.abs+'/'+(cw.trip?cw.trip.days:''),state.money,(state.activeFlights||[]).length,orbitAssetList().map(a=>a.id+a.status+Math.round(ocLeft(a))+(a.path?a.path.t:'')).join()].join('|'), when=$('wvWhen');
  if(when){ const s=planWhen(V,planTime(V)); if(V.text.when!==s){ V.text.when=s; when.textContent=s; when.hidden=!s; } } if(V.sideKey===key&&!all) return; V.sideKey=key;
  box.classList.toggle('planning',plan); $('wvInfo').hidden=$('wvMore').hidden=plan; $('wvPlan').hidden=!plan; for(const [e,on] of [[$('wvTabHere'),!plan],[$('wvTabPlan'),plan]]) if(e){ e.classList.toggle('on',on); e.setAttribute('aria-pressed',String(on)); }
  if(plan){ renderPlanner(V); setHTML($('wvRoute'),planRead(planRouteHTML)); renderTripCard(); setHTML($('wvJob'),plnWho()==='job'?jobHTML(jobInHand()):''); setHTML($('wvOthers'),planOthersHTML()); } else setHTML($('wvMore'),V.at&&V.at.group==='sky'?planRead(()=>worldBodyHTML(V.id)):'');
}
