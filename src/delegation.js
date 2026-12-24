/* ---------- OV-C4.5: a standing order for a proven service ----------
   One customer, one revision, one set of limits the player has agreed to. It orders and flies the owed deliveries with the same
   functions the buttons call (queueBuild, assignRocket, launchFromHangar), so a delegated flight is a manual one without the
   clicks. delegationNext() only reads; the clock carries out what it says, and the page previews the same answer. Anything outside
   the limits stops the order and the clock before money is spent or a rocket leaves. */
const DELEG_LOOK=7; /* days between full checks while nothing has changed */
let _delegBusy=false, _delegDraft=null;
function resetDelegation(){ _delegBusy=false; _delegDraft=null; }
function delegation(){ return state.delegation||null; }
function delegationLive(){ const o=delegation(); return !!o&&o.status!=='ended'; }
function delegationRenderHeld(){ return _delegBusy; }

/* --- what may be delegated --- */
function delegContracts(){ return (state.passiveContracts||[]).filter(c=>{ const d=passiveDef(c.id); return c.service&&d&&d.client&&!(d.service.crew>0)&&clientTerm(c.id); }); }
/* Revisions in service that have delivered for this customer, latest first. `flight` is the last delivery that worked. */
function delegProven(contractId){
  const out=[], seen=new Set(), mine=new Set((clientRecord(contractId)||{terms:[]}).terms.flatMap(t=>t.promises.map(p=>p.id)));
  for(const f of flightLog().slice().reverse()){
    if(f.kind!=='success'||f.crew||!f.fam||f.rev==null||!mine.has(f.missionId)) continue; const key=`${f.fam}:${f.rev}`, fam=familyById(f.fam);
    if(seen.has(key)||!fam||retiredFamilies().includes(fam)) continue; const rev=familyRevisions(fam).find(r=>r.n===f.rev); if(!rev) continue;
    seen.add(key); out.push({key,fam,rev,flight:f});
  }
  return out;
}
/* The frozen rocket, prepared the way the last good delivery was. */
function delegSpec(p){ return whatIf(Object.assign({},specFromConfig(p.rev.config),{activeVehicle:p.fam.id,testLevel:p.flight.test||0,rehearsal:!!p.flight.rehearsed}),()=>queueSpecSnapshot()); }
function withDelegDesign(spec,missionId,work){
  const mission=state.activeMission, bench=queueSpecSnapshot(), was=_delegBusy; _delegBusy=true;
  try{ state.activeMission=missionId; loadOrderSpec(spec); return work(); } finally{ state.activeMission=mission; loadOrderSpec(bench); _delegBusy=was; }
}
/* The day each delivery left in this contract falls due, following tickPassiveContracts(). */
function delegDueDays(contractId){
  const rec=passiveActive(contractId), d=passiveDef(contractId), out=(state.contractOffers||[]).filter(o=>o.service&&o.service.contractId===contractId).map(promiseDueDay); if(!rec||!d) return out;
  for(let k=1,due=rec.dueIn||0,left=rec.monthsLeft;left>0;k++,left--){ due--; if(due<=0&&left>1){ out.push(promiseDueDay({expiresAbs:absMonth()+k+d.service.every})); due=d.service.every; } }
  return out;
}
/* What one delivery would take if it were ordered today. */
function delegQuote(contractId,spec){
  const d=passiveDef(contractId), open=(state.contractOffers||[]).find(o=>o.service&&o.service.contractId===contractId), id='pc_delegate';
  const job=Object.assign({},open||Object.assign({name:d.name,payout:serviceFee(passiveActive(contractId),d),rep:2,proc:true,minRep:0,service:{contractId,seq:0}},serviceMission({},d)),{id,expiresAbs:absMonth()+d.service.every});
  return whatIf({contractOffers:[...(state.contractOffers||[]),job],money:Math.max(state.money,1e6),buildQueue:buildQueueList().slice(0,QUEUE_MAX-1)},()=>withDelegDesign(spec,id,()=>{ const p=runPlan(curMission(),1,null), x=p.orders[0]; return x?{total:round2(x.o.cost+x.quote.flightBurn),odds:x.quote.successProbability,why:''}:{total:0,odds:0,why:p.why}; }));
}

/* --- faults --- */
function delegFaultKey(x){ return `${x.id}|${x.finding||''}`; }
function delegOpenFaults(o){ return (state.investigations||[]).filter(x=>x.status==='open'&&o.subs.includes(x.sub)); }
function delegFlight(j){ return flightLog().find(f=>f.missionId===j.offer&&j.hull&&f.hull===j.hull)||null; }

/* --- the next step. Reads the campaign and changes nothing. --- */
function delegSame(o,rec){ const fam=familyById(o.fam), rev=fam&&familyRevisions(fam).find(r=>r.n===o.rev), c=rocketConfig(rec); return !!(rev&&c&&rec.familyId===o.fam&&compareHardware(rev.config,c).relation==='same'); }
/* Another dated commitment that this flight, holding the calendar from `from` to `to`, would break. */
function delegClash(offer,from,to){
  const now=absDay(), cw=state.committedWindow, plan=m=>{ try{ return m?comparePlan(m):null; }catch(e){ return null; } };
  if(cw&&cw.missionId!==offer.id&&cw.abs>=from){ const m=missionById(cw.missionId), p=plan(m), lead=p&&p.fits?p.buildDays+p.prep:0; if(to>cw.abs-lead) return `${m?m.name:'Another flight'} has the pad for its launch window on ${dayToDate(cw.abs)}${lead?`, and must start by ${dayToDate(cw.abs-lead)}`:''}.`; }
  const sc=state.specialContract, others=(state.contractOffers||[]).filter(x=>x.service&&x.service.contractId!==offer.service.contractId).map(m=>({m,due:promiseDueDay(m)}));
  if(sc&&missionById(sc.missionId)) others.push({m:missionById(sc.missionId),due:lastDayOfMonthAbs(sc.deadlineAbs)});
  for(const {m,due} of others){
    const p=plan(m); if(!p||!p.fits) continue; const span=p.prep+p.away;
    if(p.held){ if(p.order&&orderPaused(p.order)) continue; const ready=p.hull?now:orderReadyDay(p.order); if(ready+span<=from&&from>now||ready+span>due) continue; if(Math.max(ready,to)+span>due) return `${compareName(m)} has a rocket too, and would then miss ${dayToDate(due)}.`; }
    else if(from===now&&m.service){ const by=due-span-p.buildDays; if(by>=now&&by<to) return `${compareName(m)} has no rocket yet, and one must be ordered by ${dayToDate(by)}.`; }
  }
  return '';
}
function delegationNext(o){
  const now=absDay(), L=o.limits, stop=(code,why)=>({act:'stop',code,why}), end=why=>({act:'end',why}), wait=why=>({act:'wait',why}), term=clientTerm(o.contract), who=clientName(o.contract), fam=familyById(o.fam);
  if(o.flying&&activeLaunchTransaction()) return wait(`${rocketName(o.flying)} is on its delivery flight, and the flight is waiting for your call.`);
  if(!term||term.n!==o.term) return end('That contract is over.');
  if(term.outcome==='cancelled') return stop('terms',`${who} ended the contract.`);
  { const r=state.lastReorganization; if(r&&r.closedAbs!=null&&r.closedAbs>=o.agreed) return stop('recovery','The company has been through recovery since you agreed this.'); }
  if(!fam||retiredFamilies().includes(fam)) return stop('design',`${fam?fam.name:'The rocket'} is retired.`);
  { const bad=o.jobs.find(j=>{ const f=!j.closed&&delegFlight(j); return f&&f.kind&&f.kind!=='success'; }); if(bad) return stop('failed',`${rocketName(bad.hull)} did not make its delivery.`); }
  { const x=delegOpenFaults(o).find(x=>!o.known.includes(delegFaultKey(x))); if(x){ const s=(SUBSYS_LABEL[x.sub]||x.sub).toLowerCase(); return stop('fault',x.finding==='flaw'?`Inspection confirmed a design flaw in the ${s}, which this rocket has.`:`A failure on ${x.mName} points to the ${s}, which this rocket has too.`); } }
  const offer=(state.contractOffers||[]).filter(x=>x.service&&x.service.contractId===o.contract&&!flightUnderWay(x.id)).sort((a,b)=>a.service.seq-b.service.seq)[0];
  if(!offer){ if(term.outcome) return end('The contract has run its term.'); if(now>L.until) return end(`Your last date, ${dayToDate(L.until)}, has passed.`); const rec=passiveActive(o.contract); return wait(`Nothing is owed. The next delivery is posted in ${plural(Math.max(1,rec&&rec.dueIn||1),'month')}.`); }
  if(offer.crew>0) return stop('crew','This delivery needs a crew.');
  const due=promiseDueDay(offer), label=`delivery ${offer.service.seq}`, bills=id=>round2(flightBillsDue().filter(b=>b.id!==id).reduce((t,b)=>t+b.bill,0));
  /* x: {from, total, runway, quote, id}. `cash` is left out while a rocket is still being built. */
  const limits=(x,cash)=>{ const q=x.quote, pct=Math.round((q.successProbability||0)*100), arrive=Math.ceil(x.from+q.preparationDays+q.launchDays+(offer.days||0)), clash=delegClash(offer,x.from,arrive);
    if(pct<L.odds) return stop('odds',`The chance of success is ${pct}%. Your limit is ${L.odds}%.`);
    if(x.total>L.spend+1e-6) return stop('spend',`This delivery costs ${fM(x.total)}. Your limit is ${fM(L.spend)}.`);
    if(cash){ const other=bills(x.id), left=round2(state.money-x.runway-other); if(left<L.reserve-1e-6) return stop('reserve',`It would leave ${fM(left)}${other?` after ${fM(other)} promised to other flights`:''}. You keep ${fM(L.reserve)} in reserve.`); }
    if(arrive>L.until) return cash&&!x.id?end(`${label[0].toUpperCase()+label.slice(1)} would arrive after your last date, ${dayToDate(L.until)}.`):stop('date',`It would arrive ${dayToDate(arrive)}, after your last date.`);
    if(arrive>due) return stop('late',`It would arrive ${dayToDate(arrive)}. It is due ${dayToDate(due)}.`);
    if(clash) return stop('pad',clash); return Object.assign(x,{arrive,odds:pct}); };
  const hull=hangarFor(offer)[0]||null, order=hull?null:buildQueueList().find(x=>x.missionId===offer.id)||null, rec=hull||order;
  if(rec){
    if(!delegSame(o,rec)) return stop('design',`${orderSerial(rec)}, the rocket for ${label}, is not ${fam.name}, revision ${o.rev}.`);
    if(order&&orderPaused(order)) return stop('paused',`${orderSerial(order)} is paused on the line.`);
    const view=readyHullActionView(hull||Object.assign({},order,{hullId:order.id})); if(!view) return stop('design','Its rocket has no job.');
    const q=view.quote, x=limits({from:hull?now:orderReadyDay(order),total:round2(orderWorth(rec)+q.flightBurn),runway:q.endToEndRunway,quote:q,id:rec.id},!!hull); if(x.act) return x;
    if(order) return Object.assign(wait(`${orderSerial(order)} is ${orderWaiting(order)?'waiting for a bay':'being built'}. It flies about ${dayToDate(orderReadyDay(order))}.`),{offer,rec:order});
    if(!view.check.ok) return stop('blocked',view.check.why);
    return Object.assign(x,{act:'launch',offer,rec:hull,request:view.action.id,why:`Fly ${rocketName(hull.hullId)} for ${label}: ${fM(q.flightBurn)}, ${x.odds}% odds, arriving about ${dayToDate(x.arrive)}.`});
  }
  { const j=o.jobs.find(j=>j.offer===offer.id&&!j.closed); if(j) return stop('gone',`The rocket for ${label} is gone.`); }
  if(now>L.until) return end(`Your last date, ${dayToDate(L.until)}, has passed.`);
  for(const r of rocketsWithoutJob()){ if(!delegSame(o,r)||r.id&&orderPaused(r)) continue; const chk=canAssign(r,offer); if(!chk.ok) continue;
    const view=readyHullActionView(Object.assign({},r,{missionId:offer.id,hullId:r.hullId||r.id})); if(!view) continue; const q=view.quote, x=limits({from:r.hullId?now:orderReadyDay(r),total:round2(orderWorth(r)+chk.extra+q.flightBurn),runway:round2(chk.extra+q.endToEndRunway),quote:q,id:r.id},true); if(x.act) return x;
    return Object.assign(x,{act:'assign',offer,rec:r,why:`Give ${orderSerial(r)}, a spare, ${label}. It arrives about ${dayToDate(x.arrive)}.`}); }
  const plan=withDelegDesign(o.spec,offer.id,()=>runPlan(curMission(),1,null)), p=plan.orders[0]; if(!p) return stop('blocked',`A rocket can’t be ordered: ${plan.why}`);
  const x=limits({from:p.ready,total:round2(p.o.cost+p.quote.flightBurn),runway:p.quote.endToEndRunway,quote:p.quote,id:null},true); if(x.act) return x;
  return Object.assign(x,{act:'order',offer,why:`Order a rocket for ${label}: ${fM(p.o.cost)} now and ${fM(p.quote.flightBurn)} to fly, ${x.odds}% odds, arriving about ${dayToDate(x.arrive)}.`});
}

/* --- carrying it out --- */
/* Everything that can change the answer from one day to the next. Kept in the save, so a reload checks on the same days. */
function delegSeen(){
  const cw=state.committedWindow, sc=state.specialContract; return JSON.stringify([(state.contractOffers||[]).filter(x=>x.service).map(x=>x.id),buildQueueList().map(x=>[x.id,x.status,x.missionId]),hangarList().map(x=>[x.id,x.missionId]),(state.investigations||[]).filter(x=>x.status==='open').map(delegFaultKey),cw?[cw.missionId,cw.abs]:0,sc?sc.missionId:0,vehicleFamilies().map(f=>f.id),(state.passiveContracts||[]).map(c=>c.id),Math.floor(absDay()/DELEG_LOOK)]);
}
function delegHalt(o,n){
  o.status=n.act==='end'?'ended':'stopped'; o.stop={day:absDay(),code:n.code||'end',why:n.why}; const text=`Standing order for ${clientName(o.contract)} ${o.status}. ${n.why}`;
  log(o.status==='ended'?'note':'bad',text); timeInterrupt(text); return {days:0,stop:true};
}
function delegBlocked(){ return state.over||state.money<0||_delegBusy||_launchMutationDepth>0||_flightResolving||activeLaunchTransaction()||ordinaryActionsSuspended()||_pendingLaunch||_pendingLive||_pendingReserve||_pendingOrbitOps||_pendingOps||_pendingRescue||_pendingSetback||_pendingLogiMishap||_pendingRivalDisaster; }
/* Called by advanceDays() after each day. Returns the days a launch used, and whether the clock must stop. */
function delegationDay(){
  const o=delegation(); if(!o||o.status!=='on'||delegBlocked()) return null; const seen=delegSeen(); if(o.seen===seen) return null;
  const n=delegationNext(o); if(n.act==='wait'){ o.seen=seen; return null; } if(n.act==='stop'||n.act==='end') return delegHalt(o,n);
  if(n.act==='launch'&&modalOpen()) return {days:0,stop:true}; /* a notice is on screen: end the step, and fly once it has been read. Orders do not wait. */
  return delegCarryOut(o,n);
}
function delegCarryOut(o,n){
  const day=absDay(), id=n.offer.id, job=()=>{ let j=o.jobs.find(j=>j.offer===id&&!j.closed); if(!j) o.jobs.push(j={offer:id,seq:n.offer.service.seq,order:null,hull:null,closed:false}); return j; };
  const failed=()=>delegHalt(o,{act:'stop',code:'blocked',why:'The next step was refused. Check it by hand.'});
  if(n.act==='order'){ const r=withDelegDesign(o.spec,id,()=>queueBuild(false,`standing:${id}:${(state.orderSeq||0)+1}`)); if(!r) return failed(); job().order=r.id; return {days:0,stop:false}; }
  if(n.act==='assign'){ _delegBusy=true; let ok; try{ ok=assignRocket(n.rec.id,id); } finally{ _delegBusy=false; } if(!ok) return failed(); const j=job(); j.order=n.rec.id; j.hull=n.rec.hullId||null; return {days:0,stop:false}; }
  /* The launch loads the rocket onto the bench, as it does by hand; the player's own bench comes back when it settles. */
  const j=job(), tab=state.tab, anim=animEnabled; j.order=n.rec.id; j.hull=n.rec.hullId; o.bench={mission:state.activeMission,spec:queueSpecSnapshot()}; o.flying=n.rec.hullId;
  _delegBusy=true; animEnabled=false; let ok; try{ ok=launchFromHangar(n.rec.id,n.rec.hullId,n.request); } finally{ animEnabled=anim; _delegBusy=false; }
  const asking=activeLaunchTransaction(); if(!asking){ delegationSettled(); state.tab=tab; } if(!ok) return failed();
  return {days:absDay()-day,stop:asking||modalOpen()||state.over};
}
/* Called when a launch transaction closes. */
function delegationSettled(){ const o=delegation(); if(!o||!o.bench) return; state.activeMission=o.bench.mission; loadOrderSpec(o.bench.spec); o.bench=null; o.flying=null; }
/* A delegated flight answers its calls with the policy agreed for it, not today's company policy. */
function delegationPolicy(){ const o=delegation(), tx=state&&state.launchTxn; return o&&o.flying&&tx&&tx.hullId===o.flying&&activeLaunchTransaction()?o.limits.policy:null; }
/* The policy's answer to the weather, unless it would break a limit. Then the call is the player's. */
function delegationWeather(m,wx,auto){
  if(!auto||!delegationPolicy()) return auto; const o=delegation(), L=o.limits, wait=daysFor(wx.clear), arrive=absDay()+wait+Math.ceil(m.days||0), net=liveRecurringEconomy().net; let why='';
  if(auto==='launch'){ const pct=Math.round(((state.launchTxn.quote||{}).successProbability-wx.penalty)*100); if(pct<L.odds) why=`flying through it leaves ${pct}% odds, below your ${L.odds}%`; }
  else if(auto==='scrub'){ const due=promiseDueDay(m); if(arrive>Math.min(due,L.until)) why=`waiting would make it late: ${dayToDate(arrive)}`; else if(state.money+Math.min(0,net)*wx.clear<L.reserve) why='waiting would use your reserve'; else if(delegClash(m,absDay(),arrive)) why=`waiting would get in the way. ${delegClash(m,absDay(),arrive)}`; }
  if(!why) return auto; log('bad',`Standing order: the weather call is yours, because ${why}.`); return null;
}

/* --- the player's side --- */
function delegDraft(contractId){
  const list=delegProven(contractId); if(!list.length) return null; let s=_delegDraft&&_delegDraft.contract===contractId?_delegDraft:null; const o=delegation(), mine=o&&o.contract===contractId&&o.status!=='ended';
  if(!s||!mine&&!list.some(p=>p.key===s.key)){
    const p=list[0]; s=_delegDraft={contract:contractId,key:p.key}; const dues=delegDueDays(contractId);
    if(mine) Object.assign(s,{key:`${o.fam}:${o.rev}`},o.limits);
    else { const q=delegQuote(contractId,delegSpec(p)); Object.assign(s,{spend:Math.ceil(q.total*11)/10,reserve:Math.ceil(q.total*10)/10,odds:Math.max(1,Math.round(q.odds*100)-5),policy:launchPolicy(),until:dues[dues.length-1]||absDay()}); } }
  return s;
}
function setDelegLimit(contractId,key,value){
  const s=delegDraft(contractId); if(!s) return; if(key==='key'){ _delegDraft={contract:contractId,key:value}; const p=delegProven(contractId).find(x=>x.key===value), q=p&&delegQuote(contractId,delegSpec(p)); if(q) Object.assign(_delegDraft,{spend:Math.ceil(q.total*11)/10,reserve:s.reserve,odds:Math.max(1,Math.round(q.odds*100)-5),policy:s.policy,until:s.until}); render(); return; }
  if(key==='policy'){ if(LAUNCH_POLICIES[value]) s.policy=value; } else { const n=Number(value); if(value!==''&&Number.isFinite(n)) s[key]=key==='odds'?Math.min(99,Math.max(1,Math.round(n))):key==='until'?Math.round(n):Math.max(0,round2(n)); }
  render();
}
function delegLimitsOf(s){ return {spend:s.spend,reserve:s.reserve,odds:s.odds,policy:s.policy,until:s.until}; }
function delegationRecord(s){
  const p=delegProven(s.contract).find(x=>x.key===s.key), t=clientTerm(s.contract); if(!p||!t||t.outcome) return null; const spec=delegSpec(p), d=passiveDef(s.contract);
  const probe=Object.assign({id:'pc_delegate',proc:true,name:d.name,payout:0,rep:0,expiresAbs:absMonth()},serviceMission({},d)), subs=whatIf({contractOffers:[probe]},()=>withDelegDesign(spec,probe.id,()=>{ const m=curMission(), v=computeVehicle(); return subsystemFragilities(m,v,null,false).map(f=>f.key); }));
  const o={contract:s.contract,term:t.n,fam:p.fam.id,rev:p.rev.n,spec,subs,limits:delegLimitsOf(s),status:'on',agreed:absDay(),known:[],jobs:[],stop:null,seen:'',flying:null,bench:null}; o.known=delegOpenFaults(o).map(delegFaultKey); return o;
}
function startDelegation(contractId){
  if(!guardOrdinaryAction('Standing orders')) return false; const s=delegDraft(contractId); if(!s||delegationLive()) return false; const o=delegationRecord(s); if(!o) return false;
  const n=delegationNext(o); if(n.act==='stop'||n.act==='end'){ announceAction(n.why); return false; }
  state.delegation=o; _delegDraft=null; log('ok',`Standing order agreed: ${familyById(o.fam).name}, revision ${o.rev}, flies for ${clientName(contractId)}.`); render(); return true;
}
function pauseDelegation(){ const o=delegation(); if(!guardOrdinaryAction('Standing orders')||!o||o.status!=='on') return false; o.status='paused'; log('note',`Standing order for ${clientName(o.contract)} paused. Its deliveries are yours to fly.`); render(); return true; }
/* The order as it would be if the player accepted what stopped it. Limits still apply. */
function delegAccepted(o){ return Object.assign({},o,{status:'on',stop:null,seen:'',agreed:absDay()+1,known:delegOpenFaults(o).map(delegFaultKey),jobs:o.jobs.map(j=>{ const f=delegFlight(j), has=[...hangarList(),...buildQueueList()].some(r=>r.id===j.order&&r.missionId===j.offer); return Object.assign({},j,{closed:j.closed||!has&&!(f&&!f.kind)}); })}); }
function resumeDelegation(){
  const o=delegation(); if(!guardOrdinaryAction('Standing orders')||!o||o.status!=='paused'&&o.status!=='stopped') return false; const next=delegAccepted(o), n=delegationNext(next); if(n.act==='stop'||n.act==='end'){ announceAction(n.why); return false; }
  state.delegation=next; log('note',`Standing order for ${clientName(o.contract)} goes on.`); render(); return true;
}
function saveDelegationLimits(){ const o=delegation(); if(!guardOrdinaryAction('Standing orders')||!o||o.status==='ended') return false; const s=delegDraft(o.contract); if(!s) return false; o.limits=delegLimitsOf(s); o.seen=''; _delegDraft=null; log('note',`Standing order for ${clientName(o.contract)}: limits changed.`); render(); return true; }
function endDelegation(){ const o=delegation(); if(!guardOrdinaryAction('Standing orders')||!o||o.flying) return false; if(o.status!=='ended') log('note',`Standing order for ${clientName(o.contract)} ended. Rockets already ordered are kept.`); state.delegation=null; _delegDraft=null; render(); return true; }
/* A rollout the order will fly itself is not a reason to stop the clock. */
function delegationOwns(rec){ const o=delegation(); return !!o&&o.status==='on'&&o.jobs.some(j=>j.order===rec.id&&!j.closed); }
function delegationNeedsYou(){ const o=delegation(); return !!o&&(o.status==='stopped'||o.status==='ended'&&!!passiveActive(o.contract)); }

/* --- the page: a card beside the customer's, on Commercial --- */
function delegFormHTML(contractId,s,fixed){
  const list=delegProven(contractId), dues=delegDueDays(contractId), last=dues.includes(s.until)?dues:[...dues,s.until].sort((a,b)=>a-b), id=k=>`deleg_${contractId}_${k}`, on=k=>`onchange="setDelegLimit('${contractId}','${k}',this.value)"`;
  const num=(k,label,unit,step)=>`<label class="cmp-pick"><span class="dim">${label}</span><input id="${id(k)}" type="number" min="0" step="${step}" value="${s[k]}" ${on(k)}><span class="dim">${unit}</span></label>`, pick=(k,label,opts)=>`<label class="cmp-pick"><span class="dim">${label}</span><select id="${id(k)}" ${on(k)}>${opts.map(([v,t])=>`<option value="${esc(String(v))}"${v===s[k]?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  return `<div class="deleg-form">${fixed||list.length<2?'':pick('key','Rocket',list.map(p=>[p.key,`${p.fam.name}, revision ${p.rev.n}`]))}${num('spend','Most to spend on one delivery','$M, to build and fly','0.1')}${num('reserve','Cash to keep','$M, after every flight bill','0.1')}${num('odds','Lowest chance of success','%','1')}
    ${pick('policy','Launch calls',Object.keys(LAUNCH_POLICIES).map(k=>[k,LAUNCH_POLICIES[k].label]))}${pick('until','Last arrival date',last.map(d=>[d,dayToDate(d)]))}</div><p class="muted cmp-note">${esc(LAUNCH_POLICIES[s.policy].tip)} In-flight anomalies always come to you.</p>`;
}
function delegStepHTML(n){ return `<p class="cmp-verdict" style="border-color:var(${n.act==='stop'||n.act==='end'?'--warn':'--readout'})">${n.act==='stop'||n.act==='end'?'It can’t go on yet: ':n.act==='wait'?'':'Next, when the clock moves: '}${esc(n.why)}</p>`; }
function delegJobsHTML(o){
  if(!o.jobs.length) return ''; return `<details class="client-history" data-fold="deleg-jobs"><summary>${plural(o.jobs.length,'delivery').replace('deliverys','deliveries')} handled</summary>${o.jobs.slice().reverse().map(j=>{ const f=delegFlight(j), w=f?flightWord(f):[j.closed?'called off':'in hand','--muted'], b=f&&hullById(j.hull)&&(hullById(j.hull).builds||[]).find(b=>b.flight===f.id);
    return `<div class="fin-row"><span>Delivery ${j.seq}${j.hull?` · ${fleetLink('rocket',j.hull,rocketName(j.hull))}`:''}<br><span class="dim">${f?`${dayToDate(f.down==null?f.up:f.down)}, `:''}<span style="color:var(${w[1]})">${esc(w[0])}</span></span></span><b>${f?`${b?`−${fM(round2(b.cost+f.bill))} `:''}${f.paid?`+${fM(f.paid)}`:''}`:'—'}</b></div>`; }).join('')}</details>`;
}
function delegationCardHTML(contractId){
  const o=delegation(), mine=o&&o.contract===contractId, who=esc(clientName(contractId)), head=(pill,col)=>`<h3>Standing order: ${who} <span class="pill ${col}">${pill}</span></h3>`;
  if(mine){
    const fam=familyById(o.fam), L=o.limits, done=o.status==='ended', s=done?null:delegDraft(contractId), next=done?null:delegationNext(o.status==='on'?o:delegAccepted(o)), ok=next&&next.act!=='stop'&&next.act!=='end', changed=s&&JSON.stringify(delegLimitsOf(s))!==JSON.stringify(L);
    return `<article class="card client-card" data-deleg="${contractId}">${head({on:'running',paused:'paused',stopped:'stopped',ended:'ended'}[o.status],o.status==='on'?'ok':o.status==='stopped'?'lock':'active')}<p class="muted">${esc(fam?fam.name:'A lost design')}, revision ${o.rev}, since ${dayToDate(o.agreed>absDay()?absDay():o.agreed)}.</p>
      ${o.stop?`<div class="client-promise" style="border-color:var(--warn)"><b>${done?'Ended':'Stopped'} ${dayToDate(o.stop.day)}</b><p class="muted">${esc(o.stop.why)}</p></div>`:''}${!next?'':o.stop&&next.why===o.stop.why?'<p class="muted">It can go on once that changes, or you change the limits.</p>':delegStepHTML(next)}
      ${clientFacts([['Each delivery',`at most ${fM(L.spend)}`],['Cash kept',fM(L.reserve)],['Chance of success',`at least ${L.odds}%`],['Launch calls',LAUNCH_POLICIES[L.policy].label],['Last arrival',dayToDate(L.until)]])}${delegJobsHTML(o)}
      ${s?`<details class="att-more" data-fold="deleg-limits"><summary>Change the limits</summary>${delegFormHTML(contractId,s,true)}<div class="page-actions"><button class="btn" type="button" onclick="saveDelegationLimits()"${changed?'':' disabled'}>Save these limits</button></div></details>`:''}
      <div class="page-actions">${o.status==='on'?'<button class="btn" type="button" onclick="pauseDelegation()">Pause it</button>':done?'':`<button class="btn" type="button" onclick="resumeDelegation()"${ok?'':' disabled'}>${o.stop&&/^(fault|failed|gone|recovery)$/.test(o.stop.code)?'Accept this and go on':'Go on'}</button>`}<button class="btn ghost" type="button" onclick="endDelegation()">${done?'Clear':'End it'}</button></div></article>`;
  }
  if(delegationLive()||!clientTerm(contractId)||clientTerm(contractId).outcome) return '';
  const s=delegDraft(contractId); if(!s) return `<article class="card client-card">${head('not yet','lock')}<p class="muted">Deliver once with a registered rocket. After that you can leave repeat deliveries to a standing order.</p></article>`;
  const p=delegProven(contractId).find(x=>x.key===s.key), rec=delegationRecord(s), n=rec?delegationNext(rec):{act:'stop',why:'That rocket is no longer in service.'}, bad=n.act==='stop'||n.act==='end', prep=[p.flight.test?TEST_LEVELS[p.flight.test].name:'',p.flight.rehearsed?'a rehearsal':''].filter(Boolean).join(' and ');
  return `<article class="card client-card" data-deleg="${contractId}">${head('offer','active')}<p class="muted">${esc(p.fam.name)}, revision ${p.rev.n}, has delivered for them. It can order and fly the rest within limits you set${prep?`, each prepared with ${esc(prep)} like the last one`:''}. It stops and asks when anything falls outside them.</p>
    ${delegFormHTML(contractId,s,false)}${delegStepHTML(n)}<div class="page-actions"><button class="btn" type="button" onclick="startDelegation('${contractId}')"${bad?' disabled':''}>Agree this standing order</button></div></article>`;
}
function delegationSlotHTML(id){ const o=delegation(); return o&&o.contract===id||delegContracts().some(c=>c.id===id)?delegationCardHTML(id):''; }
