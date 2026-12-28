/* ---------- OV-C2.3: Commercial, Production and Operations pages ----------
   The opening path is Headquarters → Commercial → Engineering → Production → Operations → result → Headquarters.
   These pages only read the campaign. Every button calls the function the older screens already used, so there is
   one way to order, build and fly. Prices and odds come from the launch quote; nothing is estimated here. */
function pageHeadHTML(title,sub,color){ return `<header class="page-head"><h2 class="scene-title"><span class="dom-dot" style="background:var(${color})"></span>${esc(title)}</h2><p class="muted">${esc(sub)}</p></header>`; }

/* --- Commercial: what each open job pays, and what it costs if it fails --- */
const JOB_CARDS_MAX=4;
function availableJobs(){
  const list=MISSIONS.filter(m=>!state.completed[m.id]&&state.rep>=m.minRep&&missionTechMet(m)&&missionFlyable(m));
  return list.sort((a,b)=>(b.id===state.activeMission)-(a.id===state.activeMission)||a.minRep-b.minRep).slice(0,JOB_CARDS_MAX);
}
/* Price a job with the rocket on the bench, or with the finished rocket already waiting for it. */
function jobView(m){
  const prior=state.activeMission;
  try{
    state.activeMission=m.id;
    const view=primaryLaunchActionView(); if(!view) return null;
    const q=view.quote, e=view.economics||missionNetEconomics(view.mission,view.vehicle,view.simulation,q);
    return {ready:view.kind==='ready', ok:view.check.ok, fits:view.check.ok||!/shortfall|falls? short|TWR|thrust/i.test(view.check.why||''), why:view.check.why||'', odds:q.successProbability||0, spend:q.endToEndRunway,
      payout:e.payout, net:e.net, contribution:e.contribution, buildCost:q.buildCost, toFly:q.requiredAtFlight, direct:e.directCost, maiden:e.maiden, flightBurn:q.flightBurn, missionDays:q.missionDays, flyDays:q.preparationDays+q.launchDays, buildDays:q.buildDays, ifLost:round2(state.money-q.endToEndRunway)};
  }catch(err){ return null; }
  finally{ state.activeMission=prior; }
}
function jobCardHTML(m){
  const j=jobView(m), on=m.id===state.activeMission, ordered=buildQueueList().some(o=>o.missionId===m.id);
  const text=String(m.blurb||'').split('<span class="hist">')[0];
  const needs=m.crew?`${m.crew} crew`:`${Math.round((m.payload||0)*1000).toLocaleString()} kg payload`;
  const dv=m.profile?'several flight legs':`${fI(effectiveReqDv(m))} m/s`;
  const row=(k,v,c)=>`<div><dt>${k}</dt><dd${c?` style="color:var(${c})"`:''}>${v}</dd></div>`;
  const fit=!j?'':ordered?`<p class="job-fit">Rocket on order.</p>`:j.ready?`<p class="job-fit" style="color:var(--ok)">✓ A finished rocket is waiting for this job.</p>`
    :j.ok?`<p class="job-fit" style="color:var(--ok)">✓ The rocket on your bench can fly it.</p>`:`<p class="job-fit" style="color:var(--warn)">△ ${j.fits?'Not yet':'The rocket on your bench can’t do it'}: ${esc(j.why)}${j.fits?'':' The cost and odds appear here once it can.'}</p>`;
  return `<article class="card job-card${on?' selected':''}" data-job="${m.id}">
    <h3>${esc(m.name)}${on?' <span class="pill active">selected</span>':''}</h3>
    <p class="muted">${text}</p>
    <dl class="job-facts">${row('Needs',`${needs} · ${dv}`)}${row('Pays on success',`${fM(j?j.payout:m.payout)} · +${m.rep} reputation`)}
      ${j&&j.fits?row('Costs to fly',`${fM(j.spend)} with running costs`)+row('Chance of success',`${Math.round(j.odds*100)}%`)
        +row('If it works',`${j.net>=0?'+':'−'}${fM(Math.abs(j.net))} overall`,j.net>=0?'--ok':'--warn')
        +row('If it is lost',j.ifLost>=0?`${fM(j.ifLost)} left`:`${fM(-j.ifLost)} short`,j.ifLost>=0?'--ink':'--bad'):''}</dl>
    ${fit}
    <button class="btn ${on?'launch':''}" type="button" onclick="selectMission('${m.id}')">${on?'Continue in Engineering':'Take this job to Engineering'}</button>
  </article>`;
}
function commercialJobsHTML(){
  const jobs=availableJobs();
  const compare=compareHTML(), owed=(state.contractOffers||[]).length>0; /* with nothing owed or offered, the open jobs lead */
  return clientsHTML()+(owed?compare:'')+pageHeadHTML('Open jobs','What each job pays, and what you keep if it fails. Choosing one costs nothing.','--dom-economy')
    +(jobs.length?`<div class="job-grid">${jobs.map(jobCardHTML).join('')}</div>`:`<div class="card">No new job is open to you yet. The full list below shows what each one needs.</div>`)+`<div class="card"><b>No mission</b><p class="muted">Launch a ship of your own to low orbit and keep it there. You pay for the rocket, and nobody pays you.</p><button class="btn" type="button" onclick="freeStart()">No mission: just to orbit</button></div>`+probesHTML()+(owed?'':compare);
}

/* --- Production: what is on the line and what happens to it next --- */
/* An order starts at the next clock tick, so a fresh one with a free bay counts as on the line. */
function ordersInLine(){ const rank=o=>orderWorking(o)?0:orderPaused(o)?2:1; return buildQueueList().slice().sort((a,b)=>rank(a)-rank(b)||(rank(a)?0:a.monthsLeft-b.monthsLeft)); }
function orderWaiting(o){ return orderPaused(o)||!orderWorking(o)&&ordersWaiting().indexOf(o)>=buildSlots()-buildQueueList().filter(orderWorking).length; }
/* A rocket in a bay counts its own days; one still waiting takes its date from the line. */
function orderDaysLeft(o){ const line=bayTimeline(), now=absDay(); return line.start[o.id]>now?line.ready[o.id]-now:o.monthsLeft*DAYS_PER_MONTH; }
function orderReadyDay(o){ return absDay()+Math.ceil(orderDaysLeft(o)); }
function rolloutDate(o){ return dayToDate(orderReadyDay(o)); }
function productionNowHTML(){
  const building=ordersInLine(), done=hangarList().filter(h=>missionById(h.missionId));
  const rows=[];
  if(done.length) rows.push(`<div class="card page-lead"><b>✓ ${done.length===1?`${esc(done[0].name)} is finished`:`${done.length} rockets are finished`}</b><p class="muted">Flying is a separate decision, with its own bill.</p><button class="btn launch" type="button" onclick="setTab('operations')">Go to Operations</button></div>`);
  if(building.length){ const o=building[0];
    rows.push(`<div class="card page-lead"><b>${esc(o.name)} is ${orderPaused(o)?'paused':orderWaiting(o)?'waiting for a bay':'being built'}</b><p class="muted">${orderPaused(o)?'Nothing is being built. ':orderWaiting(o)?'':`Ready about ${rolloutDate(o)}. `}Already paid: ${fM(o.cost)}. Running costs continue while you wait.</p>
      <button class="btn ${done.length?'':'launch'}" type="button" onclick="${orderPaused(o)?`resumeOrder('${o.id}')`:state.flights?'runToNextEvent()':`advanceToRollout('${o.missionId}')`}">${orderPaused(o)?'Resume it':state.flights?'Advance to next event':'Advance to rollout'}</button></div>`); }
  if(!rows.length) rows.push(`<div class="card page-lead"><b>Nothing is being built</b><p class="muted">Order below, or check the rocket in Engineering first.</p><button class="btn" type="button" onclick="setTab('bench')">Open Engineering</button></div>`);
  return pageHeadHTML('Production','Rockets on order, finished rockets and the factory that builds them.','--dom-engineering')+rows.join('');
}
function productionPageHTML(){ return `${productionNowHTML()}${buildQueuePanelHTML()}${productionPanelHTML()}`; }

/* --- Operations: the go/no-go for each finished rocket, then everything under way --- */
const OPS_HULLS_MAX=4;
function opsHullHTML(rec){
  const view=readyHullActionView(rec);
  if(!view) return `<div class="card page-lead"><b>${esc(rec.name)} · ${esc(rocketName(rec.hullId))}</b><p class="muted">It has no job. Give it one it can fly, or scrap it in Production.</p>${jobPickerHTML(rec)}</div>`;
  const body=withOrderSpec(rec,()=>{ const g=launchGoNoGo(view); return goNoGoHTML(g,missionNetHTML(view.mission,view.vehicle,view.simulation,g.economics),`goNoGo-${rec.hullId}`)+cutoffPanelHTML(rec); });
  return `<article class="card page-lead" data-hull="${esc(rec.hullId)}"><b>${esc(view.mission.name)} · ${esc(rocketName(rec.hullId))}</b>${beforeFlyingHTML(view.mission,rec)}
    ${body}
    <div class="page-actions"><button class="btn launch" type="button" onclick="launchFromHangar('${rec.id}','${rec.hullId}','${view.action.id}')" ${actionButtonAttrs(view.action)}>${view.check.ok?view.label:'Cannot fly yet'}</button>
    <button class="btn ghost" type="button" onclick="hangarToBench('${rec.id}')">Inspect in Engineering</button></div></article>`;
}
function operationsPageHTML(){
  const hulls=hangarList(), next=ordersInLine()[0], flights=ccMissionDeckItems();
  const ready=hulls.length?hulls.slice(0,OPS_HULLS_MAX).map(opsHullHTML).join('')+(hulls.length>OPS_HULLS_MAX?`<p class="muted">${hulls.length-OPS_HULLS_MAX} more in the list below.</p>`:'')
    :`<div class="card page-lead"><b>No rocket is ready</b><p class="muted">${next?orderPaused(next)?`${esc(next.name)} is paused.`:orderWaiting(next)?`${esc(next.name)} is waiting for a bay.`:`${esc(next.name)} should be ready about ${rolloutDate(next)}.`:'Order one in Engineering first.'}</p><button class="btn" type="button" onclick="setTab('${next?'production':'bench'}')">${next?'Open Production':'Open Engineering'}</button></div>`;
  const live=flights.length?`<div class="card"><h3>Under way</h3>${flights.map((it,i)=>`<button type="button" class="cc-deck-row" onclick="ccMissionDeckGo(${i})"><span aria-hidden="true">${it.icon}</span><span class="cc-deck-label">${esc(it.label)}</span><span class="num">${esc(outlinerEtaText(it.etaDays))}</span></button>`).join('')}</div>`:'';
  return `${pageHeadHTML('Operations','Decide whether to fly, and follow everything that already has.','--dom-exploration')}${ready}${live}
    <div class="card"><h3>Launch calls</h3><p class="muted">Who answers weather and in-flight calls. In-flight anomalies always come to you.</p>${launchPolicyChipsHTML()}${landingPolicyHTML()}</div>
    <div class="card"><h3>Fleet and assets</h3><p class="muted">What is active now. ${pageLink('Every rocket and flight so far','openFleet()')}</p>${fleetDeployButtonsHTML()}<div id="opsRegistryBody">${fleetRegistryBodyHTML()}</div></div>`;
}
function renderDepartmentPages(){
  if(state.tab==='commercial'){ setHTML($('commercialJobs'),commercialJobsHTML()); renderMissions(); renderContractsSubtabs(); }
  else if(state.tab==='production') setHTML($('productionPage'),productionPageHTML());
  else if(state.tab==='operations') setHTML($('operationsPage'),operationsPageHTML());
  else renderCompanyPages();
}
/* A flight that settles while Operations is open reports back to Headquarters, where the result card leads. */
function returnResultToHeadquarters(){ if(state.tab==='operations') state.tab='command'; }
