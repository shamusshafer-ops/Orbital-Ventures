/* ---------- OV-C3.2: customers who remember ----------
   A contract def with `client` has a lasting record in state.clients[contractId]: every term signed, every delivery
   promised, each attempt, what was paid and when. The contract rules (fees, cadence, misses, cooldown) stay in sim.js;
   this file records what they did. One consequence is read back from it: a term with its promises kept renews at the
   same fee instead of a lower one. A late or missed delivery puts that at risk, and CLIENT_WIN_BACK deliveries on time
   in a row win it back. Client trust is separate from public support and reputation. */
const CLIENT_WIN_BACK=2;
function clientName(id){ const d=passiveDef(id); return d&&d.client||''; }
function clientRecord(id){ return (state.clients||{})[id]||null; }
function clientTerm(id){ const c=clientRecord(id); return c&&c.terms.length?c.terms[c.terms.length-1]:null; }
function clientPromise(offerId){ for(const id in (state.clients||{})) for(const t of state.clients[id].terms) for(const p of t.promises) if(p.id===offerId) return {client:id,term:t,p}; return null; }
/* An offer lapses once its month is over, so the promise runs to that month's last day. */
function promiseDueDay(o){ const a=o.expiresAbs+1; return absDayOf(1942+Math.floor(a/12),a%12,0)-1; }
function clientSigned(rec,d,setup){
  if(!d.client) return; const kept=clientRenewal(d.id).kept;
  state.clients=state.clients||{}; const c=state.clients[d.id]=state.clients[d.id]||{since:absDay(),waived:0,terms:[]};
  if(kept) c.waived++; /* one signing that does not lower the fee */
  c.terms.push({n:c.terms.length+1,signed:absDay(),months:d.term,every:d.service.every,setup:round2(setup),fee:serviceFee(rec,d),kept,promises:[],outcome:null,ended:null});
}
function clientPromised(o){
  const t=clientTerm(o.service.contractId); if(!t||t.outcome) return;
  t.promises.push({id:o.id,seq:o.service.seq,made:absDay(),due:promiseDueDay(o),fee:o.payout,payload:o.payload||0,reqDv:o.reqDv||0,status:'open',settled:null,hull:'',paid:0,tries:[]});
}
function clientRiskText(t){ return t.outcome?'It was the last delivery, so the next contract starts from a lower fee.':`The renewal fee is at risk. ${CLIENT_WIN_BACK} deliveries on time in a row win it back.`; }
/* Called once per flight, when launch settlement posts the ledger. `day` is when the flight ended, before any stand-down. */
function clientFlightSettled(m,kind,day,hull,paid){
  if(m&&m.customer) return siteClientSettled(m,kind,day,hull,paid);
  if(!m||!m.service) return; const f=clientPromise(m.id); if(!f||f.p.status!=='open') return; const p=f.p, name=clientName(f.client), before=clientStanding(f.term);
  p.paid=round2(p.paid+(paid||0)); p.tries.push({d:day,kind,hull:hull||'',paid:round2(paid||0)});
  if(kind!=='success'){ log('note',`${name}: delivery ${p.seq} is still owed. ${day<=p.due?`Another rocket can deliver it until ${dayToDate(p.due)}.`:'It is already late.'}`); return; }
  p.status=day<=p.due?'on-time':'late'; p.settled=day; p.hull=hull||''; const after=clientStanding(f.term);
  if(p.status==='late') log('bad',`${name}: delivery ${p.seq} arrived ${day-p.due} days late. It was paid. ${clientRiskText(f.term)}`);
  else log('ok',`${name}: delivery ${p.seq} arrived on time.${before.risk&&!after.risk?' The renewal fee is safe again.':''}`);
}
/* `walks`: this miss ends the contract, and the log already says so. */
function clientMissed(o,walks){ const f=clientPromise(o.id); if(!f||f.p.status!=='open') return; f.p.status='missed'; f.p.settled=absDay(); if(!walks) log('bad',`${clientName(f.client)}: ${clientRiskText(f.term)}`); }
function clientTermEnded(id,outcome){ const t=clientTerm(id); if(!t||t.outcome) return; t.outcome=outcome; t.ended=absDay(); }
/* A client who has cancelled no longer expects the delivery already posted, unless a rocket for it exists. */
function clientReleased(o){ const f=o.service&&clientPromise(o.id); if(!f||f.p.status!=='open'||f.term.outcome!=='cancelled'||contractOfferReferenced(o.id)) return false; f.p.status='released'; f.p.settled=absDay(); return true; }
function clientStanding(term){
  let risk=false, streak=0; const n={'on-time':0,late:0,missed:0,open:0,released:0,lost:0}, overdue=[];
  for(const p of term.promises){ n[p.status]++; n.lost+=p.tries.filter(x=>x.kind!=='success').length; if(p.status==='open'&&absDay()>p.due) overdue.push(p); }
  for(const p of term.promises.filter(p=>p.settled!==null&&p.status!=='released').sort((a,b)=>a.settled-b.settled||a.seq-b.seq)){ if(p.status==='on-time'){ streak++; if(streak>=CLIENT_WIN_BACK) risk=false; } else { risk=true; streak=0; } }
  if(overdue.length){ risk=true; streak=0; }
  return {risk,streak,n,overdue};
}
/* kept: signing now would not lower the fee. */
function clientRenewal(id){
  const t=clientTerm(id); if(!t) return {kept:false,waiting:false}; const s=clientStanding(t), waiting=!!t.outcome&&t.outcome!=='cancelled'&&s.n.open>0;
  return {kept:t.outcome==='completed'&&!s.n.open&&!s.risk&&s.n['on-time']>0,waiting};
}
/* OV-C5.3 C: a customer offers a network agreement after NETWORK_ON_TIME deliveries on time, if the last contract with them, of
   either kind, ran its term with its promises kept. */
const NETWORK_ON_TIME=6;
function networkDef(base){ return PASSIVE_CONTRACT_DEFS.find(d=>d.frameOf===base)||null; }
function networkRunning(base){ const d=networkDef(base); return !!d&&!!passiveActive(d.id); }
function networkOnTime(base){ const d=networkDef(base); return [base,d&&d.id].reduce((a,id)=>{ const c=clientRecord(id); return a+(c?c.terms.reduce((n,t)=>n+t.promises.filter(p=>p.status==='on-time').length,0):0); },0); }
function networkEarned(base){
  const d=networkDef(base), a=clientTerm(base), b=d&&clientTerm(d.id), last=!b||(a&&a.signed>=b.signed)?base:d.id;
  return !!d&&networkOnTime(base)>=NETWORK_ON_TIME&&clientRenewal(last).kept;
}
function carrierNeeds(){ return PASSIVE_CONTRACT_DEFS.filter(d=>d.frameOf); }
function carrierKept(){ return carrierNeeds().filter(d=>{ const c=clientRecord(d.id); return !!c&&c.terms.some(t=>{ if(t.outcome!=='completed') return false; const s=clientStanding(t); return !s.n.open&&!s.risk&&s.n['on-time']>0; }); }); }
function clientWaived(id){ const c=clientRecord(id); return c?c.waived+(clientRenewal(id).kept?1:0):0; }
/* OV-C3.3: station and base customers buy one flight at a time. They sign nothing, so nothing is promised, missed or
   renewed: the record only says what you flew for them. Their offers keep their own rules in sim.js. */
const SITE_CLIENT_KEEP=8;
function archetypeClient(kind){ const a=CONTRACT_ARCHETYPES.find(x=>x.kind===kind); return a&&a.client||''; }
function siteClientSettled(m,kind,day,hull,paid){
  if(!archetypeClient(m.customer)) return; const all=state.siteClients=state.siteClients||{}, c=all[m.customer]=all[m.customer]||{since:day,done:0,failed:0,paid:0,last:[]};
  if(c.last.some(x=>x.id===m.id&&x.kind==='success')) return; /* settled already */
  if(kind==='success') c.done++; else c.failed++;
  c.paid=round2(c.paid+(paid||0)); c.last.unshift({id:m.id,d:day,kind,hull:hull||'',paid:round2(paid||0)}); c.last.length=Math.min(c.last.length,SITE_CLIENT_KEEP);
}
/* A contract whose customer had no record when it was signed starts one on the day the save is loaded. */
function adoptClients(){
  state.clients=state.clients||{};
  for(const rec of (state.passiveContracts||[])){ const d=passiveDef(rec.id); if(!d||!d.client||!rec.service||clientRecord(rec.id)) continue;
    clientSigned(rec,d,0); for(const o of (state.contractOffers||[])) if(o.service&&o.service.contractId===rec.id) clientPromised(o); }
}

/* --- Commercial: what each customer expects, and how we have done --- */
const PROMISE_WORDS={open:'owed','on-time':'on time',late:'late',missed:'missed',released:'called off'};
function clientBenchView(d){
  const rec={id:d.id,income:passiveIncomeNow(d.id)}, list=state.contractOffers;
  const o=Object.assign({id:'pc_preview',proc:true,name:d.name,minRep:0,payout:serviceFee(rec,d),rep:d.service.rep||2,expiresAbs:absMonth()+d.service.every,blurb:''},serviceMission(rec,d));
  try{ state.contractOffers=[...(list||[]),o]; return jobView(o); }finally{ state.contractOffers=list; }
}
function clientFacts(rows){ return `<dl class="job-facts">${rows.filter(Boolean).map(([k,v,c])=>`<div><dt>${k}</dt><dd${c?` style="color:var(${c})"`:''}>${v}</dd></div>`).join('')}</dl>`; }
function flightUnderWay(id){ return !!(state.launchTxn&&state.launchTxn.missionId===id&&state.launchTxn.phase!=='resolved'&&state.launchTxn.phase!=='rolled-back')||(state.activeFlights||[]).some(f=>f&&(f.mission===id||f.missionId===id)); }
function promiseHTML(p){
  const m=missionById(p.id), late=absDay()>p.due, hull=hangarList().find(h=>h.missionId===p.id), order=buildQueueList().find(o=>o.missionId===p.id), last=p.tries[p.tries.length-1];
  const flying=flightUnderWay(p.id);
  const j=m&&!flying?jobView(m):null, fly=Math.ceil(j&&Number.isFinite(j.flyDays)?j.flyDays:DAYS_PER_MONTH); /* a finished rocket still needs tests, rehearsal and launch preparation */
  let text, act='', warn=late;
  if(flying) text='A rocket is on its way.';
  else if(hull){ { const by=p.due-fly; warn=late||by<absDay(); text=`${esc(rocketName(hull.hullId))} is finished and waiting. ${late?'':by<absDay()?`Flying takes about ${fly} days, so it will arrive late.`:`Start its launch by ${dayToDate(by)} to arrive on time.`}`; } act=pageButton('Decide whether to fly',`goToHull('${hull.hullId}')`,true); }
  else if(order){ const ready=orderReadyDay(order); warn=late||orderPaused(order)||ready+fly>p.due; text=orderPaused(order)?'Its rocket is paused on the line.':`A rocket is ${orderWaiting(order)?'waiting for a bay':'being built'}, ready about ${dayToDate(ready)}. Flying takes about ${fly} days more${ready+fly>p.due&&!late?', so it will arrive late':''}.`; act=pageButton('Open Production',"setTab('production')"); }
  else if(m&&spareFor(m)){ const r=spareFor(m), ready=(r.hullId?absDay():orderReadyDay(r)); warn=late||ready+fly>p.due; text=`No rocket is ordered, but ${esc(orderSerial(r))} has no job and can fly this.${r.hullId?'':` It is ready about ${dayToDate(ready)}.`}`; act=pageButton(`Give ${orderSerial(r)} this job`,`assignRocket('${r.id}','${m.id}')`,true); }
  else if(m){ const by=p.due-fly-Math.ceil(buildMonths(m)*DAYS_PER_MONTH); warn=late||by<absDay(); text=late?'No rocket is ordered.':by<absDay()?'No rocket is ordered, and the one on your bench could not be built and flown in time.':`No rocket is ordered. With the one on your bench, order by about ${dayToDate(by)}.`; act=pageButton(m.id===state.activeMission?'Continue in Engineering':'Take it to Engineering',`selectMission('${p.id}')`,true); }
  return `<div class="client-promise"${warn?' style="border-color:var(--warn)"':''}><b>Delivery ${p.seq}: ${Math.round(p.payload*1000).toLocaleString()} kg to orbit, ${late?`${absDay()-p.due} days overdue`:`due ${dayToDate(p.due)}`}</b>
    <p class="muted">${last?`The last try did not deliver it (${dayToDate(last.d)}). `:''}${text} It pays about ${fM(j&&j.payout||p.fee)}. ${late?'':`Missing it costs ${fM(serviceMissCharge(p.fee))}.`}</p>${act?`<div class="page-actions">${act}</div>`:''}</div>`;
}
function clientRenewalText(id){
  const t=clientTerm(id), s=clientStanding(t), r=clientRenewal(id), lower=Math.round((1-PASSIVE_DIMINISH)*100);
  if(t.outcome==='cancelled') return [`They ended the last contract. A new one starts from a fee ${lower}% lower.`,'--bad'];
  if(r.waiting) return ['Decided when the last delivery is settled.',''];
  if(t.outcome) return r.kept?['You kept your promises, so the fee will not drop.','--ok']:[`The fee drops ${lower}%, because the last term ended with a promise not made good.`,'--warn'];
  if(s.overdue.length) return [`At risk: a delivery is overdue. Unless ${CLIENT_WIN_BACK} on time in a row follow it, the fee drops ${lower}%.`,'--warn'];
  if(s.risk) return [`At risk. ${CLIENT_WIN_BACK-s.streak} more on time ${CLIENT_WIN_BACK-s.streak===1?'wins':'in a row win'} it back; otherwise the fee drops ${lower}%.`,'--warn'];
  return [`Same fee if every promise is kept. A late or missed one risks a ${lower}% drop.`,''];
}
function clientHistoryHTML(c,id){
  const rows=[]; for(const t of c.terms.slice().reverse()){
    rows.push(`<div class="fin-row fin-sub"><span>Contract ${t.n}, signed ${dayToDate(t.signed)}${t.outcome?`, ${t.outcome==='completed'?'completed':'ended by the customer'} ${dayToDate(t.ended)}`:''}</span><b>${t.setup?`−${fM(t.setup)} setup`:''}</b></div>`);
    for(const p of t.promises.slice().reverse()){ const col=p.status==='on-time'?'--ok':p.status==='open'||p.status==='released'?'--muted':'--bad';
      rows.push(`<div class="fin-row"><span>Delivery ${p.seq}, due ${dayToDate(p.due)}: <span style="color:var(${col})">${PROMISE_WORDS[p.status]}</span>${p.status==='on-time'||p.status==='late'?` ${dayToDate(p.settled)}${p.hull?` · ${esc(rocketName(p.hull))}`:''}`:''}${p.tries.filter(x=>x.kind!=='success').map(x=>`<br><span class="dim">${dayToDate(x.d)}${x.hull?` · ${esc(rocketName(x.hull))}`:''} ${x.kind==='partial'?'reached space but missed the orbit':'did not deliver'}</span>`).join('')}</span><b>${p.paid?`+${fM(p.paid)}`:p.billed?`−${fM(p.billed)}`:'—'}</b></div>`); } }
  return `<details class="client-history"><summary>Everything promised and delivered</summary>${rows.join('')}</details>${recordLinkHTML('customer',id)}`;
}
function networkHint(d){
  if(d.frameOf||!networkDef(d.id)) return null; const n=networkOnTime(d.id), risk=clientStanding(clientTerm(d.id)).risk;
  return ['Network agreement',n<NETWORK_ON_TIME?`${n} of ${NETWORK_ON_TIME} on time. After that, a contract finished with its promises kept earns a bigger one.`:risk?'At risk. Win back their trust before this contract ends.':'They will offer one if this contract ends with its promises kept.',n>=NETWORK_ON_TIME?risk?'--warn':'--ok':''];
}
function clientCardHTML(d){
  const c=clientRecord(d.id), t=clientTerm(d.id), running=passiveActive(d.id), status=passiveStatus(d.id), disp=passiveContractDisplay(d), setup=passiveSetupCost(d);
  const open=c?c.terms.flatMap(x=>x.promises).filter(p=>p.status==='open'):[], all=c?c.terms.map(clientStanding):[], sum=k=>all.reduce((a,s)=>a+s.n[k],0), paid=c?round2(c.terms.reduce((a,x)=>a+x.promises.reduce((b,p)=>b+p.paid,0),0)):0;
  const record=c?[['Record',`${sum('on-time')} on time${sum('late')?`, ${sum('late')} late`:''}${sum('missed')?`, ${sum('missed')} missed`:''}${sum('lost')?` · ${sum('lost')} failed ${sum('lost')===1?'try':'tries'}`:''}`,sum('missed')||sum('late')?'--warn':''],['Paid by them so far',fM(paid)]]:[];
  if(running&&t){ const [text,col]=clientRenewalText(d.id);
    return `<article class="card client-card"><h3>${esc(d.client)} <span class="pill ok">customer</span></h3><p class="muted">${esc(disp.name)}. One delivery every ${d.service.every} months until ${dateOfAbs(absMonth()+Math.max(0,Math.ceil(running.monthsLeft)))}.</p>
      ${open.map(promiseHTML).join('')||`<div class="client-promise"><b>Nothing is owed right now</b><p class="muted">The next delivery is posted in ${Math.max(0,running.dueIn||0)} month${running.dueIn===1?'':'s'}.</p></div>`}
      ${clientFacts([...record,['Renewal',text,col],networkHint(d),running.missed?['Misses in a row',`${running.missed}. At ${SERVICE_MISS_LIMIT} they end the contract and stay away for ${serviceAwayMonths(d.id,serviceCancels(d.id)+1)} months.`,'--bad']:null])}${clientHistoryHTML(c,d.frameOf||d.id)}</article>`; }
  if(running) return '';
  if(d.frameOf?!c&&status==='locked':networkRunning(d.id)) return ''; /* one card per customer while an agreement runs */
  const offer=status!=='cooldown'&&status!=='locked';
  if(!offer&&!c) return '';
  const past=c?`${open.map(promiseHTML).join('')}${clientFacts([...record,['Renewal',...clientRenewalText(d.id)]])}${clientHistoryHTML(c,d.frameOf||d.id)}`:'';
  if(!offer) return `<article class="card client-card"><h3>${esc(d.client)} <span class="pill lock">${status==='cooldown'?`back in ${passiveCooldownLeft(d.id)} mo`:'not open'}</span></h3><p class="muted">${esc(disp.name)}. ${status==='cooldown'?`They will talk about a new contract in ${passiveCooldownLeft(d.id)} months.`:d.frameOf?`They offer it again after ${NETWORK_ON_TIME} deliveries on time and an ordinary contract with its promises kept.`:'They will not talk about a new contract until you meet their requirements again.'}</p>${past}</article>`;
  const fee=serviceFee({income:passiveIncomeNow(d.id)},d), n=Math.floor(d.term/d.service.every), j=clientBenchView(d), busy=buildQueueList().length;
  return `<article class="card client-card"><h3>${esc(d.client)} <span class="pill active">${c?'renewal':'offer'}</span></h3><p class="muted">${esc(disp.name)}. ${esc(disp.blurb)}</p>
    ${clientFacts([['They need',`${Math.round((d.service.payload||0)*1000).toLocaleString()} kg to orbit every ${d.service.every} months, ${n} times`],['First one due',dayToDate(promiseDueDay({expiresAbs:absMonth()+d.service.every}))],['Each delivery pays',`about ${fM(j&&j.payout||fee)}`],d.service.rep?['Reputation',`${d.service.rep} for each delivery`]:null,['You pay to sign',fM(setup),state.money<setup?'--bad':''],
      j&&j.fits?['Your bench rocket',`${Math.round(j.odds*100)}% odds · ${fM(j.spend)} a flight with running costs`]:['Your bench rocket','Can’t carry it. Cost and odds are unknown until one can.','--warn'],
      ['It will take',`One rocket in every ${d.service.every} months. ${busy?`${busy} on order now, ${buildSlots()} bay${buildSlots()===1?'':'s'}`:`Your ${buildSlots()===1?'bay is':`${buildSlots()} bays are`} free now`}`],
      ['If one is missed',`You pay them its fee, ${fM(serviceMissCharge(fee))} today, and lose ${SERVICE_MISS_REP} reputation. ${SERVICE_MISS_LIMIT} in a row end the contract, and they stay away for ${serviceAwayMonths(d.id,serviceCancels(d.id)+1)} months.`],c?null:['Renewal',`Same fee if every promise is kept, otherwise ${Math.round((1-PASSIVE_DIMINISH)*100)}% lower`]])}
    <div class="page-actions"><button class="btn" type="button" onclick="signPassiveContract('${d.id}')" ${status==='available'?'':'disabled'}>${c?'Renew':'Sign'} for ${fM(setup)}</button>${status==='capped'?'<span class="muted">You already run as many contracts as you can.</span>':status==='unaffordable'?`<span class="muted">You are ${fM(setup-state.money)} short.</span>`:''}</div>${past}</article>`;
}
function siteClientsHTML(){
  const rows=CONTRACT_ARCHETYPES.filter(a=>a.client).map(a=>{ const c=(state.siteClients||{})[a.kind], o=(state.contractOffers||[]).find(x=>x.customer===a.kind); if(!c&&!o) return '';
    const past=c?`${c.done} flown for them${c.failed?`, ${c.failed} failed`:''} · ${fM(c.paid)} paid`:'Nothing flown for them yet', open=o?` Now asking for ${esc(o.name)}, ${fM(o.payout)}, until ${dayToDate(promiseDueDay(o))}.`:' Nothing open now.';
    return `<div class="fin-row"><span><b>${esc(a.client)}</b><br><span class="dim">${past}.${open}</span></span>${o&&missionFlyable(o)&&!flightUnderWay(o.id)?`<button class="btn" type="button" onclick="selectMission('${o.id}')">Take it to Engineering</button>`:''}</div>`; }).filter(Boolean);
  return rows.length?`<article class="card client-card"><h3>Stations and bases</h3><p class="muted">They buy one flight at a time, with no contract. Declining costs nothing.</p>${rows.join('')}</article>`:'';
}
function clientsHTML(){ const cards=[...PASSIVE_CONTRACT_DEFS.filter(d=>d.client&&!d.frameOf).flatMap(d=>[d,networkDef(d.id)]).filter(Boolean).map(d=>clientCardHTML(d)+delegationSlotHTML(d.id)),siteClientsHTML(),leaseClientsHTML()].filter(Boolean); return cards.length?`${pageHeadHTML('Customers','What you have promised, and how you have done.','--dom-economy')}<div class="client-grid">${cards.join('')}</div>`:''; }
