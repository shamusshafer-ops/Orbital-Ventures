/* ---------- OV-C5.3 A: the Rescue Service, the first Grand Program ----------
   Years of steady spending for something no flight pays for: the company can put right what used to be lost. Three stages,
   bought in order. A stage is paid by the day while the work runs, can be put on hold (the team still costs money) and is
   dropped by cancelling (what was spent is gone). Finished stages cost money every month for as long as they stand ready.
   state.rescue = {done, work:{stage,price,months,days,held}|null, ready:absDay or null when stood down, tugAt, saves, spent}. */
const RESCUE_HOLD=0.2, RESCUE_REP=5, RESCUE_TUG_DAYS=60, RESCUE_RECALL_DAYS=90, RESCUE_RECALL_MONTHS=6, RESCUE_CREW_CHANCE=0.95, RESCUE_SUPPLY=6, RESCUE_SITE_DAYS=365, RESCUE_KEEP=8;
const RESCUE_STAGES=Object.freeze([
  {name:'Orbital tugs', price:40, months:30, upkeep:0.2, gives:`A payload left in the wrong Earth orbit is moved to the right one, and the flight counts as a success. Ready again after ${RESCUE_TUG_DAYS} days.`},
  {name:'Standby rescue ships', price:100, months:48, upkeep:0.35, gives:`A crew stranded in space, yours or a rival’s, has a ${Math.round(RESCUE_CREW_CHANCE*100)}% chance of coming home, and the rescue costs nothing extra.`},
  {name:'Outpost relief', price:220, months:72, upkeep:0.55, gives:`A station or base that runs out of provisions gets ${RESCUE_SUPPLY} months of them at once. Each site can be helped once a year.`},
].map(Object.freeze));
function rescueService(){ return state.rescue||null; }
function rescueStagePrice(i){ return round2(RESCUE_STAGES[i].price*eraCostMult()); }
function rescueUpkeep(done){ let s=0; for(let i=0;i<done;i++) s+=RESCUE_STAGES[i].upkeep; return round2(s*eraCostMult()); }
function rescueStanding(){ const r=rescueService(); return !!r&&r.done>0&&r.ready!==null; }
/* what the finished stages cost a month now, and what the running stage costs a month now */
function rescueUpkeepNow(){ return rescueStanding()?rescueUpkeep(rescueService().done):0; }
function rescueWorkRate(w){ return w.price/w.months; }
function rescueWorkNow(){ const r=rescueService(), w=r&&r.work; return w?round2(rescueWorkRate(w)*(w.held?RESCUE_HOLD:1)):0; }
/* stage 1 tugs, 2 crews, 3 outposts */
function rescueCan(stage){ return rescueStanding()&&rescueService().done>=stage&&absDay()>=rescueService().ready; }

/* --- Decisions --- */
function canStartRescueStage(){
  const r=rescueService(), i=r?r.done:0;
  if(!state.completed.first_sat) return {ok:false,why:'It opens after First Satellite.'};
  if(r&&r.work) return {ok:false,why:'One stage at a time.'};
  if(i>=RESCUE_STAGES.length) return {ok:false,why:'Every stage is finished.'};
  if(r&&r.done&&r.ready===null) return {ok:false,why:'Bring the service back first.'};
  const month=rescueStagePrice(i)/RESCUE_STAGES[i].months; if(state.money<month) return {ok:false,why:`You need at least one month’s payment, ${fM(month)}.`};
  return {ok:true};
}
function startRescueStage(){
  if(!guardOrdinaryAction('Starting a program')||!canStartRescueStage().ok) return false;
  const r=state.rescue=state.rescue||{done:0,work:null,ready:null,tugAt:0,saves:[],spent:0}, s=RESCUE_STAGES[r.done];
  r.work={stage:r.done,price:rescueStagePrice(r.done),months:s.months,days:0,held:false};
  log('ok',`Rescue Service: work on ${s.name.toLowerCase()} has started. ${fM(rescueWorkRate(r.work))} a month for ${s.months} months.`); render(); return true;
}
function holdRescueStage(held){
  const r=rescueService(); if(!guardOrdinaryAction('Changing a program')||!r||!r.work||r.work.held===held) return false;
  if(!held&&state.money<rescueWorkRate(r.work)) return false;
  r.work.held=held; log('note',`Rescue Service: work ${held?`is on hold. The team still costs ${fM(rescueWorkNow())} a month`:'has resumed'}.`); render(); return true;
}
function cancelRescueStage(){
  const r=rescueService(); if(!guardOrdinaryAction('Changing a program')||!r||!r.work) return false;
  const s=RESCUE_STAGES[r.work.stage]; r.work=null; log('bad',`Rescue Service: ${s.name.toLowerCase()} cancelled. What was spent on it is gone.`); hideModal(); render(); return true;
}
function askCancelRescueStage(){
  const r=rescueService(); if(!r||!r.work) return;
  showModal(`<h2>Cancel ${RESCUE_STAGES[r.work.stage].name.toLowerCase()}?</h2><p>The work so far is lost, and starting again means paying the whole price. Putting it on hold keeps the work.</p>
    <button class="btn" onclick="cancelRescueStage()">Cancel the work</button> <button class="btn ghost" onclick="hideModal()">Keep it</button>`);
}
function rescueRecallCost(){ return round2(rescueUpkeep(rescueService().done)*RESCUE_RECALL_MONTHS); }
function standDownRescue(){
  const r=rescueService(); if(!guardOrdinaryAction('Changing a program')||!rescueStanding()||r.work) return false;
  r.ready=null; log('note','Rescue Service: stood down. It costs nothing now, and nobody is on call.'); render(); return true;
}
function recallRescue(){
  const r=rescueService(); if(!guardOrdinaryAction('Changing a program')||!r||!r.done||r.ready!==null) return false;
  const cost=rescueRecallCost(); if(state.money<cost) return false;
  state.money=round2(state.money-cost); bookCash(-cost,'program','Rescue Service, back on call');
  r.ready=absDay()+RESCUE_RECALL_DAYS; log('ok',`Rescue Service: crews are training again. On call from ${dayToDate(r.ready)}.`); render(); return true;
}

/* --- The calendar. The day's money has already been charged by fixedMonthlyCosts(). --- */
function rescueDay(){
  const r=rescueService(), w=r&&r.work; if(!w) return;
  r.spent=cash4(r.spent+perDay(rescueWorkNow())); if(w.held) return;
  w.days++;
  if(w.days>=Math.round(w.months*DAYS_PER_MONTH)){
    const s=RESCUE_STAGES[w.stage]; r.done=w.stage+1; r.work=null; if(r.ready===null) r.ready=absDay();
    log('ok',`Rescue Service: ${s.name.toLowerCase()} ready. ${s.gives} It costs ${fM(rescueUpkeepNow())} a month to keep on call.`);
    appendAnnal('ok',`Rescue Service: ${s.name.toLowerCase()} ready.`); pushFrontPage('program','🛟',`${state.company} rescue service: ${s.name.toLowerCase()} ready`,s.gives);
  } else if(state.money<rescueWorkRate(w)){ w.held=true; log('bad',`Rescue Service: work is on hold, because less than one month’s payment is left. The team still costs ${fM(rescueWorkNow())} a month.`); }
}

/* --- What it saves --- */
function rescueSaved(text){ const r=rescueService(); r.saves.unshift({d:absDay(),t:text}); r.count=(r.count||0)+1; r.saves.length=Math.min(r.saves.length,RESCUE_KEEP); state.rep+=RESCUE_REP; log('ok',`Rescue Service: ${text} +${RESCUE_REP} rep.`); appendAnnal('ok',`Rescue Service: ${text}`); }
function rescueTugReady(){ return rescueCan(1)&&absDay()>=(rescueService().tugAt||0); }
/* Only a payload that reached Earth orbit and is intact. Dockings and site deliveries have their own rules. */
function rescueTugFits(m,outcome,ops){
  return outcome.kind==='partial'&&!(ops&&ops.outcomeOverride)&&(outcome.subsystem==='avionics'||outcome.abortToOrbit)&&missionReachesOrbit(m)
    &&!m.profile&&!m.tanker&&!m.stationVisit&&!m.orbitDeployment&&!m.vehicleDocking&&!m.deliverModule;
}
/* Called once, as a flight settles. Returns the outcome to settle. */
function rescueWrongOrbit(m,outcome,ops){
  if(!rescueTugFits(m,outcome,ops)||!rescueTugReady()) return outcome;
  rescueService().tugAt=absDay()+RESCUE_TUG_DAYS; rescueSaved(`a tug moved ${m.name} to its planned orbit.`);
  return Object.assign({},outcome,{kind:'success',subsystem:null,failPhase:null,tugged:true,story:'The rocket left it in the wrong orbit, and a company tug moved it to the right one.'});
}
/* Called when a site has no provisions left. True if it was helped. */
function rescueSite(id){
  const fs=facilityState(id); if(!rescueCan(3)||absDay()<(fs.reliefAt||0)) return false;
  fs.reliefAt=absDay()+RESCUE_SITE_DAYS; fs.supply=RESCUE_SUPPLY; rescueSaved(`relief reached ${facilityById(id).name} as its provisions ran out.`); return true;
}

/* --- Infrastructure: the program card --- */
function rescueWaitText(){ const r=rescueService(); return r.ready===null?['Stood down','--warn']:absDay()<r.ready?[`On call from ${dayToDate(r.ready)}`,'--warn']:absDay()<(r.tugAt||0)?[`On call. The tugs are ready again ${dayToDate(r.tugAt)}`,'']:['On call','--ok']; }
function rescueWorkEnd(w){ return absDay()+Math.max(1,Math.round(w.months*DAYS_PER_MONTH)-w.days); }
function rescueCardHTML(){
  if(!state.completed.first_sat) return '';
  const r=rescueService(), done=r?r.done:0, w=r&&r.work, chk=canStartRescueStage(), next=RESCUE_STAGES[done];
  const rows=RESCUE_STAGES.map((s,i)=>{ const own=i<done, run=w&&w.stage===i, price=run?w.price:rescueStagePrice(i);
    const right=own?'<span class="pill ok">ready</span>':run?`<span class="pill ${w.held?'lock':'active'}">${w.held?'on hold':`${Math.floor(w.days/Math.round(w.months*DAYS_PER_MONTH)*100)}%`}</span>`:`<span class="dim">${fM(price)} over ${s.months} months</span>`;
    return `<div class="fin-row"><span><b>${i+1}. ${s.name}</b><br><span class="dim">${s.gives}</span></span><span style="flex:0 0 auto;text-align:right">${right}</span></div>`; }).join('');
  const facts=[]; if(done) facts.push(['The service',...rescueWaitText()],['Cost to keep on call',rescueStanding()?`${fM(rescueUpkeepNow())} a month`:'Nothing while stood down']);
  if(w) facts.push([w.held?'On hold costs':'Work costs',`${fM(rescueWorkNow())} a month`],w.held?['Work left',`${Math.ceil((Math.round(w.months*DAYS_PER_MONTH)-w.days)/DAYS_PER_MONTH)} months`]:['Finished about',dayToDate(rescueWorkEnd(w))]);
  else if(next&&!(r&&done&&r.ready===null)){ const rate=rescueStagePrice(done)/next.months, net=liveRecurringEconomy().net; facts.push(['Next stage',`${fM(rate)} a month for ${next.months} months`],['Then to keep on call',`${fM(rescueUpkeep(done+1))} a month${done?' in all':''}`],['Your running total then',`${net-rate<0?'−':'+'}${fM(Math.abs(net-rate))} a month before flights`,net-rate<0?'--warn':'']); if(net-rate<0){ const mo=Math.floor(state.money/(rate-net)); facts.push(['Without flights, cash lasts',mo>=120?'over 10 years':`${mo} month${mo===1?'':'s'}`,mo<24?'--bad':'']); } }
  if(r&&r.count) facts.push(['Saved so far',`${r.count}. Last: ${esc(r.saves[0].t)}`,'--ok']);
  const b=[]; if(w){ b.push(w.held?`<button class="btn" type="button" onclick="holdRescueStage(false)" ${state.money<rescueWorkRate(w)?'disabled':''}>Resume work</button>`:pageButton('Put on hold','holdRescueStage(true)'),pageButton('Cancel…','askCancelRescueStage()')); }
  else if(done&&r.ready===null) b.push(`<button class="btn" type="button" onclick="recallRescue()" ${state.money<rescueRecallCost()?'disabled':''}>Bring it back for ${fM(rescueRecallCost())}</button><span class="muted">On call again after ${RESCUE_RECALL_DAYS} days.</span>`);
  else { if(next) b.push(`<button class="btn" type="button" onclick="startRescueStage()" ${chk.ok?'':'disabled'}>Start ${next.name.toLowerCase()}</button>${chk.ok?'':`<span class="muted">${chk.why}</span>`}`); if(done) b.push(pageButton('Stand down','standDownRescue()')); }
  return `<article class="card client-card" id="rescueCard"><h3>Rescue Service <span class="pill">program</span></h3><p class="muted">A program of many years. It earns no money. It saves what would otherwise be lost, and each save adds ${RESCUE_REP} reputation.</p>${rows}${clientFacts(facts)}<div class="page-actions">${b.join('')}</div></article>`;
}
