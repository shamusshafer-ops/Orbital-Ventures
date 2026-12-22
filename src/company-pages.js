/* ---------- OV-C2.6: Finance, Personnel, Infrastructure and Company History pages ----------
   These replace dialogs of the same content, and add the one thing each department has to decide first. Research and
   Solar System keep their screens and gain a lead tied to the job in hand. Everything here is read from the campaign;
   buttons call the functions the dialogs already used. */
function pageButton(label,act,main){ return `<button class="btn ${main?'launch':''}" type="button" onclick="${act}">${esc(label)}</button>`; }
function pageLeadHTML(title,text,buttons,color){ return `<div class="card page-lead"${color?` style="border-left:3px solid var(${color})"`:''}><b>${title}</b><p class="muted">${text}</p>${buttons?`<div class="page-actions">${buttons}</div>`:''}</div>`; }

const signedM=n=>`${n<0?'−':'+'}${fM(Math.abs(n))}`;

/* --- Finance: can we keep our promises, and where does each amount come from? --- */
const FINANCE_SOURCES=[[/^Facility income/,'sites'],[/^Passive contracts/,'commercial'],[/^Government funding/,'support'],[/^Production upkeep/,'production'],[/^Expanded research|^Research partnerships/,'rnd'],[/^Tracking stations/,'map'],[/^Payroll/,'personnel']];
function financeSource(label){ const f=FINANCE_SOURCES.find(([re])=>re.test(label)); return f?f[1]:''; }
function financeRowHTML(x,sign){
  const to=financeSource(x.label), amount=`<b style="color:var(${sign>0?'--ok':'--bad'})">${sign>0?'+':'−'}${fM(x.amount)}</b>`;
  if(!to) return `<div class="fin-row"><span>${esc(x.label)}</span>${amount}</div>`;
  return `<button type="button" class="fin-row" onclick="${to==='support'?'openPublicSupport()':to==='commercial'?"setContractsSubTab('passive');setTab('commercial')":`setTab('${to}')`}" title="Open where this comes from"><span>${esc(x.label)} →</span>${amount}</button>`;
}
function openPublicSupport(){ setTab('finance'); coachPulse('#supportCard'); }
function supportBreakdownHTML(){
  const rows=supportLedgerBreakdown(), log=supportLedgerList(), net=round2(rows.reduce((s,r)=>s+r.total,0)), col=n=>n>0?'--ok':n<0?'--bad':'--muted';
  return `<h3>Public support: ${Math.round(publicSupport())}% · ${esc(publicMood().label)}</h3>
    <p class="muted">${log.length?`The last ${log.length} recorded change${log.length===1?'':'s'}, since ${dayToDate(log[0].abs)}, grouped by cause. Only the latest ${SUPPORT_LEDGER_CAP} are kept.`:'Nothing has moved support yet.'} Above neutral it pays a monthly grant.</p>
    ${rows.map(r=>`<div class="fin-row"><span>${esc(r.label)}${r.count>1?` ×${r.count}`:''}</span><b style="color:var(${col(r.total)})">${r.total>0?'+':''}${r.total.toFixed(1)}</b></div>`).join('')}
    ${rows.length?`<div class="fin-row fin-total"><span>Net</span><b style="color:var(${col(net)})">${net>0?'+':''}${net.toFixed(1)}</b></div>`:''}`;
}
function financeLeadHTML(p,f){
  const short=f.low.cash<0, when=shortDate(f.broke===null?f.low.day:f.broke);
  if(state.money<0) return pageLeadHTML('Capital is below zero','Bring income in, or cut what you pay for each month.',pageButton('See open jobs',"setTab('commercial')",true),'--bad');
  if(short) return pageLeadHTML(`Cash runs out about ${when}`,`That counts running costs and flying every rocket already ordered. It leaves out flight payments, because they depend on success.`,pageButton('See open jobs',"setTab('commercial')",true)+(p.bills.length?pageButton('Review ordered rockets',"setTab('production')"):''),'--bad');
  return pageLeadHTML(`You can keep every promise for the next year`,f.low.day||f.low.label?`Lowest point: ${fM(f.low.cash)}, ${f.low.day?shortDate(f.low.day):'now'}${f.low.label?`, after ${esc(f.low.label)}`:''}. Flight payments are not counted.`:`Cash stays above ${fM(f.low.cash)}. Flight payments are not counted.`,'','--ok');
}
function financePageHTML(){
  const b=financesBreakdown(), p=cashPosition(), f=cashForecast(), proj=financeProjections(), events=recentCashEvents(12), hist=state.metricHist||defaultMetricHist();
  const metric=(k,v,c)=>`<div class="metric"><div class="k">${esc(k)}</div><div class="v"${c?` style="color:var(${c})"`:''}>${v}</div></div>`;
  const bill=x=>{ const hull=hangarList().find(h=>h.id===x.id); return `<button type="button" class="fin-row" onclick="${hull&&hull.hullId?`goToHull('${hull.hullId}')`:"setTab('production')"}" title="Open this rocket"><span>Flying ${esc(x.name)} →</span><b>${fM(x.bill)}</b></button>`; };
  return `${pageHeadHTML('Finance',`${state.company}: what you have, what is promised, and where it goes.`,'--dom-economy')}
    ${financeLeadHTML(p,f)}
    <div class="card"><div class="metrics">${metric('Cash',fM(p.cash))}${metric('Promised to flights',fM(p.committed))}${metric('Available',fM(p.available),p.available<0?'--bad':'')}${metric('Net each month',signedM(b.net),b.net>=0?'--ok':'--bad')}</div></div>
    ${operatingSupportPanelHTML()}
    <div class="fin-grid">
      <div class="card"><h3>Each month</h3>${b.revenueItems.map(x=>financeRowHTML(x,1)).join('')||'<p class="muted">No standing income yet.</p>'}${b.expenseItems.map(x=>financeRowHTML(x,-1)).join('')}
        <div class="fin-row fin-total"><span>Net</span><b style="color:var(${b.net>=0?'--ok':'--bad'})">${signedM(b.net)}</b></div></div>
      <div class="card"><h3>Promised to flights</h3>${p.bills.length?p.bills.map(bill).join(''):'<p class="muted">No ordered rocket is waiting on a flight bill.</p>'}
        <h3 style="margin-top:14px">Next year</h3>${timelineHTML(f,datedItems())}
        ${proj.horizon.map(h=>`<div class="fin-row"><span>${esc(h.label)}</span><b>${h.amount!=null?fM(h.amount):esc(h.text)}</b></div>`).join('')}
        ${proj.upcoming.map(u=>`<p class="muted" style="margin:4px 0">${u}</p>`).join('')}</div>
    </div>
    <div class="card"><h3>Recent transactions</h3>${events.map(e=>`<div class="fin-row fin-event"><span class="dim">${esc(e.when)}</span><span title="${esc(e.msg)}">${esc(e.msg)}</span><b style="color:var(${e.amount>=0?'--ok':'--bad'})">${e.amount>=0?'+':'−'}${fM(Math.abs(e.amount))}</b></div>`).join('')||'<p class="muted">None yet.</p>'}</div>
    <div class="card"><h3>Monthly net, last ${METRIC_HISTORY_LEN} months</h3>${netFlowBarsSVG(hist.net||[],{label:'monthly net, last '+METRIC_HISTORY_LEN+' months'})}</div>
    <div class="card" id="supportCard">${supportBreakdownHTML()}</div>`;
}

/* --- Personnel: who is missing, and which job is waiting for them --- */
function crewedJobInHand(){ const m=curMission(); if(m&&m.crew>0) return m; const next=nextObjective(); return next&&next.mission.crew>0&&missionFlyable(next.mission)?next.mission:null; }
function personnelLeadHTML(){
  const m=crewedJobInHand(), ready=m?crewReadiness(m):null, empty=understaffedForAlerts(), tired=(state.staff||[]).filter(s=>staffFatigue(s.id)>=60);
  const job=m?(m.id===state.activeMission?pageButton(`Open ${m.name}`,"setTab('bench')"):pageButton(`Open ${m.name}`,`selectMission('${m.id}')`)):'';
  if(m&&!ready.ok) return pageLeadHTML(`${esc(m.name)} is waiting for crew`,`${esc(ready.why||'It needs an astronaut who is ready to fly.')}`,job,'--warn');
  if(empty.length&&!staffingWarningQuiet()) return pageLeadHTML(`${empty.length===1?'A core department has':`${empty.length} core departments have`} no one in ${empty.length===1?'it':'them'}`,`${empty.map(g=>esc((departmentDef(g.id)||{}).name||g.id)).join(', ')}. Flights are capped at ${Math.round(teamRelCeiling()*100)}% reliability until ${empty.length===1?'it is':'they are'} staffed.`,'','--bad');
  if(tired.length) return pageLeadHTML(`${tired.length===1?`${esc((personById(tired[0].id)||{}).name||'One person')} is`:`${tired.length} people are`} worn out`,'Tired people do worse on a flight team. Rest them, or choose others for the next flight.',m||isMajorFlight(curMission())?pageButton('Review the flight team',`showTeamPicker('${(m||curMission()).id}')`):'','--warn');
  if(m) return pageLeadHTML(`Crew is ready for ${esc(m.name)}`,'Check who sits at each console before you fly.',pageButton('Review the flight team',`showTeamPicker('${m.id}')`)+job,'--ok');
  if(!(state.staff||[]).length) return pageLeadHTML('You can fly without specialists for now','The first missions need no one on staff. Each hire adds a salary every month.','');
  return pageLeadHTML('No job is waiting on people',`Payroll is ${fM(monthlyPayroll())} a month.`,'','--ok');
}

/* --- Infrastructure: what needs supply, and what could be built next --- */
function sitesLeadHTML(){
  const low=needsYouItems().filter(it=>String(it.key||'').startsWith('supply|')), next=FACILITY_DEFS.find(d=>!facilityBuilt(d.id)&&canFound(d.id).ok);
  if(low.length) return pageLeadHTML(low.map(it=>esc(it.label)).join('<br>'),'A site without provisions stops producing and its crew lives on reserves.',low.map(it=>{ const id=it.key.slice(7); return pageButton(`Supply ${facilityById(id).name}`,`goOutpost('${id}')`,true); }).join(''),'--bad');
  if(next){ const cost=facilityFoundCost(next.id); return pageLeadHTML(`You can found ${esc(next.name)}`,`It costs ${fM(cost)}, takes ${next.foundMonths} months and leaves ${fM(round2(state.money-cost))}. A site also needs supply for as long as you run it.`,pageButton('Plan it on the board',next.body==='earth'?"setTab('station')":"setTab('base')")); }
  const any=FACILITY_DEFS.some(d=>facilityBuilt(d.id));
  return pageLeadHTML(any?'Every site is supplied':'Nothing is built yet',any?'Expand a site below, or open it to manage modules and crew.':'Crewed Orbit unlocks the first station. Planning one costs nothing.',pageButton('Open the last board','openOutposts()'),any?'--ok':'');
}

/* --- Company History: the record, and what it is all for --- */
let historyTab='record';
function setHistoryTab(t){ historyTab=t; render(); }
function openHistoryRecord(){ historyTab='record'; return setTab('history'); }
function openPrograms(){ historyTab='programs'; return setTab('history'); }
function memorialHTML(){
  const fallen=memorialRoll(); if(!fallen.length) return '';
  return `<div class="card" style="background:var(--panel2);border-color:var(--bad)"><h3>🕊 Memorial Wall</h3><p class="muted">Every astronaut lost flying for this company.</p>
    ${fallen.map(f=>`<div style="padding:6px 0;border-top:1px solid var(--line)"><b>${esc(f.name)}</b> <span class="dim">${esc(f.when)}</span><div class="dim">${esc(f.mission)}${f.story?`: ${esc(f.story)}`:''}</div></div>`).join('')}</div>`;
}
function historyPageHTML(){
  const tab=(k,label)=>`<button class="bench-tab${historyTab===k?' active':''}" type="button" aria-pressed="${historyTab===k}" onclick="setHistoryTab('${k}')">${label}</button>`;
  return `${pageHeadHTML('Company History',`${state.company}: what happened, who did it, and what comes next.`,'--dom-exploration')}
    <div class="bench-tabs">${tab('record','The record')}${tab('programs','Programs and ambition')}</div>
    ${historyTab==='record'?`<div class="card history-record">${chronicleRecordHTML()}</div>${memorialHTML()}
      <div class="card"><h3>📰 The Orbital Wire</h3>${frontPagesHTML()}</div>
      <div class="card"><h3>Step down</h3><p class="muted">See your final record and end the campaign. You are asked again before anything closes.</p>${pageButton('Retire…',"showChronicle('retire')")}</div>`:''}`;
}

/* --- Research: today's constraint beside new business --- */
/* What this project would do for the rocket on the bench. The campaign is put back exactly as it was. */
function researchPreview(r){
  const m=curMission(); if(!m||m.profile||!r||state.research[r.id]) return null;
  const had=Object.prototype.hasOwnProperty.call(state.research,r.id), was=state.research[r.id];
  try{ const a=computeVehicle(); state.research[r.id]=true; const b=computeVehicle(); return {rel:b.reliability-a.reliability, from:a.reliability, to:b.reliability, dv:Math.round(b.totalDv-a.totalDv)}; }
  catch(e){ return null; }
  finally{ if(had) state.research[r.id]=was; else delete state.research[r.id]; }
}
function researchChoices(){
  const next=nextObjective(), m=next&&next.mission, open=RESEARCH.filter(r=>researchNodeState(r)==='available'), byCost=(a,b)=>rdCostOf(a)-rdCostOf(b);
  const path=m&&m.reqResearch&&!state.research[m.reqResearch]?firstResearchableToward(m.reqResearch):null;
  let now=path&&researchEraMet(path)&&!(state.activeResearch&&state.activeResearch.id===path.id)?{r:path,why:`On the way to ${m.name}.`}:null;
  if(!now){ const best=open.filter(r=>{ const e=r.effect||{}; return e.reliability||e.isp||e.thrust; }).map(r=>({r,p:researchPreview(r)})).filter(x=>x.p&&(x.p.rel>0.001||x.p.dv>0)).sort((a,b)=>b.p.rel-a.p.rel||b.p.dv-a.p.dv)[0];
    if(best) now={r:best.r,why:'The biggest gain for the rocket on your bench.'}; }
  const rest=open.filter(r=>!now||r.id!==now.r.id), grow=rest.filter(r=>researchKind(r)==='option').sort(byCost)[0]||rest.slice().sort(byCost)[0];
  return {now, grow:grow?{r:grow,why:grow.option||grow.gate||grow.desc||''}:null};
}
function researchCardHTML(title,c){
  if(!c) return `<div class="card page-lead"><b>${title}</b><p class="muted">Nothing here can start today.</p></div>`;
  const r=c.r, p=researchPreview(r), left=round2(state.money-rdCostOf(r)), sci=sciGateCost(r);
  const effect=!p?'':p.rel>0.001||p.dv>0?`Your bench rocket: ${[p.rel>0.001?`${Math.round(p.from*100)}% → ${Math.round(p.to*100)}% reliable`:'',p.dv>0?`+${fI(p.dv)} m/s`:''].filter(Boolean).join(', ')}.`:'No change to the rocket on your bench.';
  return `<div class="card page-lead"><div class="muted">${title}</div><b>${r.name}</b><p class="muted">${c.why}</p>
    <dl class="job-facts"><div><dt>Cost</dt><dd>${fM(rdCostOf(r))}${sci?` · ${sci} ⚛`:''} · ${r.months} mo</dd></div><div><dt>Left afterwards</dt><dd style="color:var(${left<0?'--bad':'--ink'})">${left<0?`${fM(-left)} short`:fM(left)}</dd></div></dl>
    ${effect?`<p>${effect}</p>`:''}${pageButton('Inspect',`selectResearch('${r.id}')`)}</div>`;
}
function researchLeadHTML(){
  const c=researchChoices();
  return `<div class="job-grid research-lead">${researchCardHTML('Solve today’s constraint',c.now)}${researchCardHTML('Open new business',c.grow)}</div>`;
}

/* --- Solar System: the route for the job in hand --- */
function routeBody(m){ return m?BODIES.find(b=>(b.missions||[]).includes(m.id))||BODIES.find(b=>b.id===m.body)||null:null; }
function windowRowsHTML(m){ return windowRows(m).join(''); }
function windowRows(m){
  const wins=windowsFor(m.id), now=absDay(), cw=state.committedWindow&&state.committedWindow.missionId===m.id?state.committedWindow:null;
  return wins.map((w,i)=>{
    const away=w.abs-now, passed=away<0, mine=cw&&cw.abs===w.abs, label=w.quality>1.08?'Favorable':(w.quality<0.95?'Marginal':'Average'), color=w.quality>1.08?'var(--ok)':(w.quality<0.95?'var(--warn)':'var(--muted)');
    const btn=passed?'<button class="btn" disabled>Closed</button>':mine?'<button class="btn" style="border-color:var(--ignite);color:var(--ignite)" onclick="cancelWindow()">Committed — cancel</button>':cw?'<button class="btn" disabled>—</button>':`<button class="btn" onclick="commitWindow('${m.id}',${i})">Commit</button>`;
    return `<div class="item" style="${passed?'opacity:.45':''}"><div class="body"><div class="title">${dayToDate(w.abs)} <span class="pill" style="color:${color};border-color:#3a3a3a">${label} geometry</span></div>
      <div class="sub">${passed?'window has closed':fmtTimeLeft(away/DAYS_PER_MONTH)+' away'} · payout ×${w.quality.toFixed(2)}</div></div>${btn}</div>`;
  });
}
function openRoutePlan(){ benchTab='mission'; return setTab('bench'); }
function mapPlanHTML(){
  const m=curMission(), body=routeBody(m), far=!!(m&&(m.profile||m.window||needsTrackingNetwork(m)));
  if(!m) return '<h3>Your route</h3><p class="muted">Choose a job in Commercial first.</p>';
  if(!far) return `<h3>Your route</h3><p class="muted">${esc(m.name)} stays near Earth, so there is no route to plan.</p>`;
  const row=(k,v,c)=>`<div><dt>${k}</dt><dd${c?` style="color:var(${c})"`:''}>${v}</dd></div>`, routes=marsRoutes(m).filter(r=>r.active).map(r=>r.name), hull=hangarFor(m)[0];
  const cw=m.window&&state.committedWindow&&state.committedWindow.missionId===m.id?state.committedWindow:null, tracked=!needsTrackingNetwork(m)||trackingStationCount()>0, windows=m.window?windowRows(m):[];
  return `<h3>Your route: ${esc(m.name)}</h3>
    <dl class="job-facts">${row('Going to',esc(body?body.name:'Deep space'))}${routes.length?row('Route',esc(routes.join(' + '))):''}${m.days?row('Flight time',`${fI(m.days)} days`):''}
      ${m.window?row('Departure',cw?dayToDate(cw.abs):'Not chosen',cw?'--ok':'--warn'):row('Departure','Any day')}${needsTrackingNetwork(m)?row('Ground tracking',tracked?'Ready':'Needs one station',tracked?'--ok':'--warn'):''}</dl>
    ${m.window?windows.slice(0,2).join('')+(windows.length>2?`<details class="att-more" data-fold="later-windows"><summary>${windows.length-2} later window${windows.length===3?'':'s'}</summary>${windows.slice(2).join('')}</details>`:''):''}
    <div class="page-actions">${hull?pageButton('Go to Operations',`goToHull('${hull.hullId}')`,true):''}${m.profile?pageButton('Change the route','openRoutePlan()'):''}${!tracked?pageButton('Build tracking',"selectBody('earth')"):body&&state.selectedBody!==body.id?pageButton(`Show ${body.name}`,`selectBody('${body.id}')`):''}</div>`;
}

function renderCompanyPages(){
  const t=state.tab;
  if(t==='finance') setHTML($('financePage'),financePageHTML());
  else if(t==='personnel'){ setHTML($('personnelPage'),pageHeadHTML('Personnel','Who works here, what they are ready for, and who you could hire.','--dom-crew')+personnelLeadHTML()); renderPersonnel(); }
  else if(t==='sites'){ setHTML($('sitesPage'),pageHeadHTML('Infrastructure','Stations, bases and fuel depots. What you build keeps working, and keeps costing.','--dom-exploration')+sitesLeadHTML()+outpostSwitcherHTML(null)); renderInfrastructure(); }
  else if(t==='history'){ setHTML($('historyPage'),historyPageHTML()); const on=historyTab==='programs', el=$('historyPrograms'); if(el) el.classList.toggle('hidden',!on); if(on) renderPrograms(); }
}
