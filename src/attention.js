/* ---------- OV-C2.4: time and attention ----------
   One recommended action, one inbox, one dated timeline and a reason whenever the clock stops. Everything here is
   derived on each draw from the campaign; nothing is stored except which recommendation the player dismissed. */

/* --- One recommended action. The checklist, Mission section and recap all show this. --- */
function goToHull(hullId){ setTab('operations'); coachPulse(`[data-hull="${hullId}"] .btn.launch`); }
function nextAction(){
  if(state.launchTxn) return null; /* the launch owns the screen until it settles */
  const rec=coachNextAction();
  if(rec.kind!=='launch'||!rec.missionId) return rec;
  const m=missionById(rec.missionId), hull=hangarFor(m)[0], order=ordersInLine().find(o=>o.missionId===rec.missionId);
  if(hull) return {kind:'fly', title:`Decide whether to fly ${m.name}`, detail:`${esc(rocketName(hull.hullId))} is finished. Operations shows the odds, the bill and what you keep.`, action:`goToHull('${hull.hullId}')`, missionId:m.id};
  if(order) return {kind:'rollout', title:'Advance to rollout', detail:orderPaused(order)?`${esc(m.name)} is paused. Resume it in Production.`:orderWaiting(order)?`${esc(m.name)} is waiting for a bay.`:`${esc(m.name)} should be ready about ${rolloutDate(order)}. Running costs continue while you wait.`, action:`advanceToRollout('${m.id}')`, missionId:m.id};
  return Object.assign({},rec,{title:`Prepare ${m.name}`, detail:`${rec.detail} Check the rocket, the cost and the odds in Engineering.`});
}
/* Dismissing hides this advice only. Different advice, or the same advice about another job, comes back. */
function nextActionKey(a){ return a?`${a.kind}|${a.show||''}|${a.missionId||a.researchId||(a.kind==='recovery'?state.activeMission:a.title)}`:''; }

/* --- Inbox: things waiting on the player. Dated items belong to the timeline instead. --- */
function attentionKey(it){ return it.key||it.icon+String(it.label).replace(/\d+(\.\d+)?%|\(\d+\/\d+\)/g,''); }
function isRoutineItem(it){ return it.kind==='orbit-asset'||it.routine||it.etaDays===Infinity; }
function inboxItems(){
  const seen=new Set(), rank=it=>/--bad/.test(it.color||'')?0:/--warn|--ignite/.test(it.color||'')?1:2;
  return [...needsYouItems(), ...outlinerItems().filter(it=>!(it.etaDays>0)&&!isRoutineItem(it))]
    .filter(it=>{ const k=attentionKey(it); if(seen.has(k)) return false; seen.add(k); return true; })
    .map((it,i)=>({it,i})).sort((a,b)=>rank(a.it)-rank(b.it)||a.i-b.i).map(x=>x.it);
}
/* The treasury runway is a forecast, not an event: the cash line shows it, and "next event" must never run to insolvency. */
function datedItems(){ return outlinerItems().filter(it=>!it.forecast&&it.etaDays>0&&Number.isFinite(it.etaDays)); }
/* OV-C5.5: where "next event" stops. A deadline is no use as a stop on its last day: by then nothing can be built. A job with a deadline
   stops the clock a week before the last day it can still be ordered, or flown if its rocket is ready, and not at all while a rocket for it is being built. */
const LAST_CALL_DAYS=7;
let _called=new Set(), _calledFor=null; /* each job calls once to be ordered and once to be flown, even if its date moves later. Not saved. */
function calledJobs(){ if(_calledFor!==state){ _calledFor=state; _called=new Set(); } return _called; }
function lastCall(it){
  const m=missionById(it.job), p=m&&comparePlan(m); if(!p||p.order) return null; const due=absDay()+it.etaDays;
  const ready=p.hull?0:Math.max(0,bayTimeline().take(absDay(),p.buildDays)-absDay()), left=Math.floor(due-absDay()-ready-p.prep-LAST_CALL_DAYS);
  const key=`last-call|${it.job}|${p.hull?1:0}`;
  return left>0&&!calledJobs().has(key)?Object.assign({},it,{etaDays:left,label:`${p.hull?'Time to fly':'Time to order a rocket for'} ${m.name}`,key}):null;
}
function stopItems(){ return datedItems().map(it=>it.job?lastCall(it):it).filter(Boolean).sort((x,y)=>x.etaDays-y.etaDays); }
function routineItems(){ return outlinerItems().filter(isRoutineItem); }
/* A link is resolved against the campaign as it is now, so a settled item never opens the wrong record. */
function followAttention(token){
  const key=orbitUiValue(token), it=[...inboxItems(),...outlinerItems()].find(x=>attentionKey(x)===key);
  if(!it){ setTimeNote('That item has already been settled.'); renderOutliner(); return false; }
  it.go(); return true;
}

/* --- Cash low point: what is already promised, at today's running costs. Payments that depend on success are left out. --- */
const CASH_HORIZON_DAYS=365;
function cashForecast(extra){ /* `extra`: what-if steps {day, amount, rate, label} on top of what is already promised */
  const steps=[], perDay=liveRecurringEconomy().net/DAYS_PER_MONTH, orders=buildQueueList(), line=bayTimeline(), at=(day,amount,rate,label)=>{ if(day<=CASH_HORIZON_DAYS) steps.push({day:Math.max(0,Math.ceil(day)),amount,rate,label}); };
  for(const b of flightBillsDue()){ const o=orders.find(x=>x.id===b.id); at(o?line.ready[o.id]-absDay():0,-b.bill,0,`flying ${b.name}`); }
  for(const c of (state.passiveContracts||[])) if(!c.service&&c.income>0&&Number.isFinite(c.monthsLeft)) at(c.monthsLeft*DAYS_PER_MONTH,0,-c.income/DAYS_PER_MONTH,'contract income ending');
  { const debt=debtView(); if(debt&&debt.months) at(debt.balance/debt.service*DAYS_PER_MONTH,0,debt.service/DAYS_PER_MONTH,'the last loan repayment'); }
  { const help=operatingSupportView(); if(help&&perDay<0){ const rate=Math.min(help.monthlyCap/DAYS_PER_MONTH,-perDay); at(0,0,rate,''); at(Math.min(help.daysLeft,help.remaining/rate),0,-rate,'operating support ending'); } }
  for(const s of extra||[]) at(s.day,s.amount,s.rate,s.label);
  steps.sort((a,b)=>a.day-b.day);
  let cash=state.money, rate=perDay, day=0, low={cash,day:0,label:''}, broke=null; const points=[{day:0,cash}];
  const to=d=>{ const next=cash+rate*(d-day); if(broke===null&&next<-1e-6) broke=cash<0?day:Math.ceil(day+cash/-rate); cash=next; day=d; };
  const mark=label=>{ points.push({day,cash}); if(cash<low.cash-0.005) low={cash,day,label}; };
  for(const s of steps){ to(s.day); mark(''); cash+=s.amount; rate+=s.rate; if(broke===null&&cash<-1e-6) broke=day; mark(s.label); }
  to(CASH_HORIZON_DAYS); mark('');
  return {points, low:{cash:round2(low.cash),day:low.day,label:low.label}, broke, net:round2(perDay*DAYS_PER_MONTH)};
}
function shortDate(days){ const p=dayToDate(absDay()+Math.ceil(days)).split(' '); return +p[2]===state.year?`${p[0]} ${p[1]}`:`${p[1]} ${p[2]}`; }
function cashLowHTML(f){
  const bad=f.low.cash<0, flat=f.low.day===0&&!f.low.label;
  const text=bad?`Cash runs out about ${shortDate(f.broke===null?f.low.day:f.broke)}`:flat?`Cash stays above ${fM(f.low.cash)} for a year`:`Lowest cash in the next year: ${fM(f.low.cash)}, ${f.low.day?shortDate(f.low.day):'now'}${f.low.label?`, after ${f.low.label}`:''}`;
  return `<button type="button" class="cash-low${bad?' bad':''}" onclick="setTab('finance')" title="At today's running costs, flying every rocket already ordered. No flight payment is counted, because it depends on success.">${esc(text)}</button>`;
}
/* One year: the cash line with a tick for each dated item. The list below it says the same in words. */
function timelineHTML(f,dated){
  const W=240,H=44,x=d=>Math.round(d/CASH_HORIZON_DAYS*W*10)/10, hi=Math.max(0.01,...f.points.map(p=>p.cash)), lo=Math.min(0,...f.points.map(p=>p.cash)), y=c=>Math.round((4+(hi-c)/(hi-lo)*(H-10))*10)/10;
  const line=f.points.map((p,i)=>`${i?'L':'M'}${x(p.day)} ${y(p.cash)}`).join(' ');
  const ticks=dated.filter(it=>it.etaDays<=CASH_HORIZON_DAYS).slice(0,24).map(it=>`<path d="M${x(it.etaDays)} ${H-5}V${H}" style="stroke:${it.color||'var(--muted)'};stroke-width:2"><title>${esc(it.label)}, ${shortDate(it.etaDays)}</title></path>`).join('');
  return `<svg class="year-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="Expected cash over the next year, from ${fM(f.points[0].cash)} to ${fM(f.points[f.points.length-1].cash)}, with ${dated.length} dated item${dated.length===1?'':'s'}">
    ${lo<0?`<path d="M0 ${y(0)}H${W}" style="stroke:var(--bad);stroke-dasharray:3 3"/>`:''}<path d="${line}" style="fill:none;stroke:${f.low.cash<0?'var(--bad)':'var(--readout)'};stroke-width:1.5"/><circle cx="${x(f.low.day)}" cy="${y(f.low.cash)}" r="2.5" style="fill:${f.low.cash<0?'var(--bad)':'var(--readout)'}"/>${ticks}</svg>
    <div class="year-ends"><span>now</span><span>${shortDate(CASH_HORIZON_DAYS)}</span></div>`;
}

/* --- Why the clock stopped, and what the next step runs to --- */
let _timeNote='', _timeNoteDay=0, _timeRunning=false, _timeWhy='';
function setTimeNote(text){ _timeNote=String(text||''); _timeNoteDay=absDay(); if(_timeNote) announceAction(_timeNote); }
function beginTimeRun(){ noteTimePress(); _timeRunning=true; _timeWhy=''; _timeNote=''; }
function noteTimeStop(why){ if(_timeRunning&&why&&!_timeWhy) _timeWhy=String(why); }
function dialogTitle(){ if(!modalOpen()) return ''; const b=$('modalBody'), h=b&&b.querySelector&&b.querySelector('h2'); return (h&&h.textContent||'').trim()||'a decision needs you'; }
function endTimeRun(reached){
  _timeRunning=false; _pressSeen=campaignLook();
  const waiting=_pendingSetback?'Research has hit a setback':_pendingLogiMishap?'A supply flight has run into trouble':_pendingRivalDisaster?'A rival has had an accident':'';
  const why=_timeWhy||(state.over?'The company has closed':dialogTitle())||waiting||(reached?`Reached: ${reached}`:'');
  if(why) setTimeNote(`Stopped ${dayToDate(absDay())}. ${why}`);
}
function nextEventPreview(){
  const e=stopItems()[0], days=e?Math.max(1,Math.ceil(e.etaDays)):30, cost=round2(liveRecurringEconomy().net*days/DAYS_PER_MONTH);
  return {label:e?e.label:'', days, text:`${e?`Runs to ${e.label}, ${shortDate(days)}`:'Nothing has a date yet. Runs 30 days'}. ${cost<0?`Running costs ${fM(-cost)}`:`Income ${fM(cost)}`} on the way. Stops sooner if something needs you.`};
}

const INBOX_SHOWN=5, DATED_SHOWN=6;
function attentionRow(it,right){
  return `<button type="button" class="att-row" onclick="followAttention('${orbitUiToken(attentionKey(it))}')" title="${esc(it.label)}${it.etaDays>0&&Number.isFinite(it.etaDays)?`, ${dayToDate(absDay()+Math.ceil(it.etaDays))}`:''}"><span aria-hidden="true">${it.icon}</span><span class="att-label" style="color:${it.color||'var(--ink)'}">${esc(it.label)}</span>${right?`<b>${esc(right)}</b>`:''}</button>`;
}
function attentionFold(label,rows){ return rows.length?`<details class="att-more" data-fold="${esc(label)}"><summary>${rows.length} ${esc(label)}</summary>${rows.join('')}</details>`:''; }
function attentionHTML(){
  const inbox=inboxItems(), dated=datedItems(), routine=routineItems(), f=cashForecast(), next=nextEventPreview();
  const inboxRows=inbox.map(it=>attentionRow(it)), datedRows=dated.map(it=>attentionRow(it,shortDate(it.etaDays)));
  return `${_timeNote&&_timeNoteDay===absDay()?`<div class="time-note" role="note">${esc(_timeNote)}</div>`:''}
    <div class="att-head"><div class="cc-panel-h" title="Everything with a date, soonest first">◈ Up next</div><button class="btn ghost" type="button" onclick="runToNextEvent()" title="${esc(next.text)}">⏭ next event</button></div>
    ${inbox.length?`<div class="needs-you"><div class="needs-h">NEEDS YOU</div>${inboxRows.slice(0,INBOX_SHOWN).join('')}${attentionFold('more',inboxRows.slice(INBOX_SHOWN))}</div>`:''}
    ${timelineHTML(f,dated)}${cashLowHTML(f)}
    ${datedRows.length?datedRows.slice(0,DATED_SHOWN).join('')+attentionFold('later',datedRows.slice(DATED_SHOWN)):'<div class="dim att-none">Nothing has a date yet. Take a job, order a rocket or start research.</div>'}
    ${attentionFold('routine',routine.map(it=>attentionRow(it,it.etaText||'')))}`;
}
let _attOpen={};
function renderOutliner(){
  const el=$('outlinerCard'); if(!el) return;
  const folds=()=>el.querySelectorAll?[...el.querySelectorAll('details[data-fold]')]:[];
  folds().forEach(d=>{ _attOpen[d.getAttribute('data-fold')]=d.open; });
  setHTML(el,attentionHTML());
  folds().forEach(d=>{ if(_attOpen[d.getAttribute('data-fold')]) d.open=true; }); /* a redraw keeps an opened group open */
}
