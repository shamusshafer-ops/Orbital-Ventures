/* ---------- OV-C3.3: compare two jobs ----------
   Two jobs, one rocket line. Each job is priced with the rocket already built for it, or with the one on the bench,
   resized if that is all it needs. The dates come from the real bay queue and launch time. Nothing here changes the
   campaign: opening or changing a comparison costs nothing and commits nothing. */
let _cmpPick=[null,null];
function resetCompare(){ _cmpPick=[null,null]; }
function setJobCompare(i,id){ if(_cmpPick[1-i]===id) _cmpPick[1-i]=_cmpPick[i]; _cmpPick[i]=id; render(); }
function lastDayOfMonthAbs(a){ return promiseDueDay({expiresAbs:a}); }
function compareName(m){ const d=m.service&&passiveDef(m.service.contractId); return d?`${passiveContractDisplay(d).name}, delivery ${m.service.seq}`:m.name; }

/* Everything that could use the next rocket. Jobs already flying, and flights tied to one exact docking target, are left out. */
function compareCandidates(){
  const out=[], seen=new Set(), offers=state.contractOffers||[], due=(a,b)=>a.expiresAbs-b.expiresAbs;
  const add=(m,group)=>{ if(!m||seen.has(m.id)||m.tanker||m.deliverModule||m.stationVisit||m.orbitDeployment||m.vehicleDocking||m.probe||flightUnderWay(m.id)||!missionFlyable(m)) return; seen.add(m.id); out.push({id:m.id,group,name:compareName(m)}); };
  offers.filter(o=>o.service).sort(due).forEach(o=>add(o,'Owed to customers'));
  if(state.specialContract) add(MISSIONS.find(m=>m.id===state.specialContract.missionId),'Special contract');
  offers.filter(o=>o.customer).sort(due).forEach(o=>add(o,'Stations and bases'));
  offers.filter(o=>!o.service&&!o.customer).sort(due).forEach(o=>add(o,'Contract offers'));
  availableJobs().forEach(m=>add(m,'First flights'));
  add(missionById(state.activeMission),'On your bench');
  return out;
}
function comparePair(list){
  /* unless the player chose, the two most pressing: the list starts with what is owed, soonest first */
  const ids=list.map(c=>c.id), pick=_cmpPick.map(id=>ids.includes(id)?id:null);
  for(const i of [0,1]) if(!pick[i]) pick[i]=ids.find(id=>id!==pick[1-i])||null;
  return pick;
}

/* One job: its rocket, price, odds and build time. `resize` names the change a bench rocket needs first. */
function comparePlan(m){
  const hull=hangarFor(m)[0]||null, order=hull?null:buildQueueList().find(o=>o.missionId===m.id)||null, prior=state.activeMission;
  const read=()=>{ const j=jobView(m); return {j,buildDays:Math.ceil(buildMonths(m)*DAYS_PER_MONTH-1e-6)}; };
  let got, resize='';
  if(order) got=withOrderSpec(order,read);
  else { got=read();
    if(!hull&&got.j&&!got.j.fits){
      try{ state.activeMission=m.id; const p=autoSizePlan(m);
        if(p.ok){ const slots=autoSizeSlots(m), was=slots.map(s=>s.get());
          try{ for(const c of p.changes) slots.find(s=>s.id===c.slot).set(c.to); const r=read(); if(r.j&&r.j.fits){ got=r; resize=autoSizeChangeText(p); } }
          finally{ slots.forEach((s,i)=>s.set(was[i])); } } }
      catch(e){} finally{ state.activeMission=prior; } } }
  const j=got.j; if(!j) return null;
  const buy=hull||order?0:j.buildCost, toFly=j.toFly, sc=state.specialContract, bonus=sc&&sc.missionId===m.id?sc:null;
  return {m,j,hull,order,resize,fits:j.fits||!!order,buildDays:got.buildDays,buy,toFly,bill:j.flightBurn,spend:order?round2(j.spend-j.buildCost):j.spend,bonus,
    prep:Math.ceil(j.flyDays), away:Math.round(j.missionDays||0), cruises:(j.missionDays||0)>=DEFER_CRUISE_DAYS, lapse:compareLapse(m), held:!!(hull||order)};
}
/* The last day an offer can still be ordered. Ordering holds it, whoever else is bidding. */
function compareLapse(m){ if(!m.proc) return null; const own=lastDayOfMonthAbs(m.expiresAbs), bid=m.rivalBid?lastDayOfMonthAbs(m.rivalBid.snatchAbs-1):Infinity; return Math.max(absDay(),Math.min(own,bid)); }

/* When each bay is next free, following tickBuildQueue(): started orders finish, then waiting ones start in turn. */
function bayTimeline(){
  const now=absDay(), q=buildQueueList(), days=o=>Math.ceil(o.monthsLeft*DAYS_PER_MONTH-1e-6), ready={}, start={}, n=buildSlots();
  let free=q.filter(orderWorking).map(o=>ready[o.id]=now+days(o)).sort((a,b)=>a-b); free=free.slice(Math.max(0,free.length-n)); while(free.length<n) free.push(now);
  const take=(from,len)=>{ free.sort((a,b)=>a-b); return free[0]=Math.max(free[0],from)+len; };
  q.filter(orderWorking).forEach(o=>start[o.id]=now);
  for(const o of [...ordersWaiting(),...q.filter(orderPaused)]){ ready[o.id]=take(now,days(o)); start[o.id]=ready[o.id]-days(o); } /* a paused order is dated as if it resumed after the rest */
  return {ready,start,take};
}
/* The first transfer window that leaves time to build and prepare. Reading it must not fill the campaign's window list. */
function compareWindow(m,from){
  const cw=state.committedWindow; if(cw&&cw.missionId===m.id&&cw.abs>=from) return cw.abs;
  const kept=((state.windows||{})[m.id]||[]).find(w=>w.abs>=from); if(kept) return kept.abs;
  const w=(tripKind(m)?tripWindows(m,from,1):computeWindows(missionTargetBody(m.id),from,1))[0]; return w?w.abs:null;
}
/* `a` flies first. `b` is ordered the same day if cash covers it and still flies `a`; otherwise once `a` has paid. */
function compareRun(a,b){
  const now=absDay(), line=bayTimeline();
  const build=(p,from)=>p.hull?from:p.order?line.ready[p.order.id]:p.m.window?from+p.buildDays:line.take(from,p.buildDays);
  /* A launch holds the calendar until the flight ends, unless it leaves on a long cruise. */
  const fly=(p,from,clock)=>{ const start=Math.max(from,clock), up=p.m.window?compareWindow(p.m,start+p.buildDays+p.prep):Math.max(build(p,from),clock)+p.prep; return up===null?{ordered:from,at:null,clear:start}:{ordered:from,at:up+p.away,clear:p.cruises?up:up+p.away}; };
  const first=fly(a,now,now); if(!b) return {first:compareState(a,first)};
  const together=b.held||(!b.m.window&&buildQueueList().length+(a.held||a.m.window?0:1)<QUEUE_MAX&&state.money+1e-4>=a.buy+a.toFly+b.buy);
  const from=together?now:first.at===null?first.clear:first.at, second=fly(b,from,first.clear);
  return {first:compareState(a,first),second:compareState(b,second),together};
}
/* on time, late, gone (no longer on offer when it could be ordered), or simply done */
function compareState(p,when){
  const o=p.m, r=Object.assign({late:0,status:'done'},when); if(r.at===null) return Object.assign(r,{status:'gone'});
  if(o.proc&&!p.held&&r.ordered>p.lapse) return Object.assign(r,{status:'gone'});
  if(o.service){ const due=promiseDueDay(o); r.due=due; r.late=Math.max(0,r.at-due); r.status=r.late?'late':'on-time'; }
  if(p.bonus){ r.bonusBy=lastDayOfMonthAbs(p.bonus.deadlineAbs); r.bonus=r.at<=r.bonusBy; if(!r.bonus) r.status='late'; r.late=Math.max(r.late,r.at-r.bonusBy); }
  return r;
}
/* Finishing a Program can open an era, and with it dearer hardware. What `o` then costs, if it is ordered after `m` has flown. */
function dearerAfter(m,o){
  if(m.proc||state.completed[m.id]||o.held||!o.fits) return null; const done={completed:Object.assign({},state.completed,{[m.id]:true})}, era=whatIf(done,eraCostMult); if(era<=eraCostMult()+1e-9) return null;
  const then=whatIf(done,()=>comparePlan(o.m)); return then&&then.fits?{was:round2(o.buy+o.bill),cost:round2(then.buy+then.bill),program:whatIf(done,frontierProgram),era:whatIf(done,currentEra)}:null;
}
function dearerText(d,name){ return `Finishing the ${esc(d.program.name)} opens the ${esc(d.era.name)} era: ${name} then costs ${fM(d.cost)} to build and fly, not ${fM(d.was)}.`; }
const compareHurt=s=>s.status==='late'||s.status==='gone';
/* What flying `a` first does to every other promise you could otherwise have kept. */
function comparePushedBack(a,others){ return others.filter(p=>p.fits&&!compareHurt(compareRun(p).first)).map(p=>({p,s:compareRun(a,p).second})).filter(x=>compareHurt(x.s)); }

/* --- words --- */
function compareHurtText(p,s){ return s.status==='gone'?(p.m.window&&s.at===null?'finds no window':p.m.service?'is missed before you can order it':'is gone before you can order it'):p.m.service?`arrives ${s.late} day${s.late===1?'':'s'} late`:`misses its bonus by ${s.late} day${s.late===1?'':'s'}`; }
function compareRocketText(p){
  if(p.hull) return [`${esc(rocketName(p.hull.hullId))} is finished and waiting`,'--ok'];
  if(p.order) return [orderPaused(p.order)?'On order, paused':orderWaiting(p.order)?'On order, waiting for a bay':`Being built, ready about ${dayToDate(bayTimeline().ready[p.order.id])}`,'--ok'];
  if(!p.fits) return ['Your bench rocket can’t do it, and a bigger tank alone won’t fix it','--warn'];
  const no=p.j.ok?'':` Not yet: ${esc(p.j.why)}`;
  return p.resize?[`Your bench rocket, once resized: ${esc(p.resize)}.${no}`,'--warn']:[`Your bench rocket can fly it.${no}`,p.j.ok?'--ok':'--warn'];
}
function compareCustomerText(p,s){
  const m=p.m; if(!m.proc) return p.bonus?`The special contract ends ${dayToDate(s.bonusBy)}. The job itself stays open.`:'No customer is waiting. It stays open.';
  if(!m.service) return `${m.customer?`${esc(archetypeClient(m.customer))} has no contract with you. `:''}Skipping it costs nothing. ${p.held?'Your order holds it.':`${m.rivalBid?'A rival is bidding: order':'Order'} by ${dayToDate(p.lapse)}.`}`;
  const d=passiveDef(m.service.contractId), t=d&&d.client?clientTerm(d.id):null, c=passiveActive(m.service.contractId), last=c&&(c.missed||0)+1>=SERVICE_MISS_LIMIT;
  const st=t&&clientStanding(t), back=st&&st.risk&&!st.overdue.length?CLIENT_WIN_BACK-st.streak:0;
  const done=s.status==='late'?(t?'Paid, but late puts their renewal fee at risk.':'Late, but still paid in full.'):back===1?'On time wins their renewal fee back.':back>1?`On time, with ${back-1} more to win their renewal fee back.`:'Keeps your promise.';
  return `${s.status==='gone'?'':done+' '}Skipping it costs ${fM(serviceMissCharge(m.payout))} and ${SERVICE_MISS_REP} reputation${last?' and they end the contract':''}.`;
}
function compareVerdict(a,b,ab,ba){
  const A=`<b>${esc(compareName(a.m))}</b>`, B=`<b>${esc(compareName(b.m))}</b>`, unfit=[[a,A],[b,B]].filter(([p])=>!p.fits).map(([,n])=>n);
  if(unfit.length) return [`${unfit.join(' and ')} need${unfit.length===1?'s':''} a different rocket, so ${unfit.length===1?'its':'their'} dates and money are unknown.`,'--warn'];
  const cash=ab.together&&ba.together?'Your cash covers ordering both now.':'Your cash or your factory can’t take both orders now, so the second is ordered after the first has paid.';
  const okAB=!compareHurt(ab.first)&&!compareHurt(ab.second), okBA=!compareHurt(ba.first)&&!compareHurt(ba.second);
  if(okAB&&okBA) return [`You can do both, in either order. ${cash}`,'--ok'];
  if(okAB||okBA){ const [F,run,p,n]=okAB?[A,ba,a,A]:[B,ab,b,B]; return [`Fly ${F} first and both work. The other way round, ${n} ${compareHurtText(p,run.second)}. ${cash}`,'--warn']; }
  if(compareHurt(ab.first)&&compareHurt(ba.first)) return ['Neither can be done in time, whichever goes first.','--bad'];
  if(compareHurt(ab.first)||compareHurt(ba.first)){ const [p,s,n]=compareHurt(ab.first)?[a,ab.first,A]:[b,ba.first,B]; return [`${n} ${compareHurtText(p,s)} even if it goes first.`,'--warn']; }
  return [`You can’t keep both. Fly ${A} first and ${B} ${compareHurtText(b,ab.second)}. Fly ${B} first and ${A} ${compareHurtText(a,ba.second)}.`,'--bad'];
}

/* --- the panel --- */
function compareHTML(){
  const list=compareCandidates(); if(!state.flights||list.length<2) return '';
  const ids=comparePair(list), [a,b]=ids.map(id=>comparePlan(missionById(id))); if(!a||!b) return '';
  const both=a.fits&&b.fits, ab=compareRun(a,b), ba=compareRun(b,a), alone=[compareRun(a).first,compareRun(b).first];
  const others=list.filter(c=>c.group==='Owed to customers'&&!ids.includes(c.id)).map(c=>comparePlan(missionById(c.id))).filter(Boolean), unknown=others.filter(p=>!p.fits).length;
  const [verdict,col]=compareVerdict(a,b,ab,ba), P=[a,b], cell=(v,c)=>`<td${c?` style="color:var(${c})"`:''}>${v}</td>`, row=(k,f)=>`<tr><th scope="row">${k}</th>${P.map((p,i)=>cell(...[].concat(f(p,i)))).join('')}</tr>`, sure=f=>(p,i)=>p.fits?f(p,i):['—','--muted'];
  const groups=[...new Set(list.map(c=>c.group))], pick=i=>`<label class="cmp-pick"><span class="dim">${i?'Job B':'Job A'}</span><select id="cmpPick${i}" onchange="setJobCompare(${i},this.value)">${groups.map(g=>`<optgroup label="${g}">${list.filter(c=>c.group===g).map(c=>`<option value="${esc(c.id)}"${c.id===ids[i]?' selected':''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  const bonusMet=p=>!!(p.bonus&&alone[P.indexOf(p)].bonus), pay=p=>round2(p.j.payout+(bonusMet(p)?p.bonus.bonus:0)), margin=p=>round2(p.j.contribution+pay(p)-p.j.payout);
  const effect=(p,i)=>{ const s=i?ba.second:ab.second, o=P[1-i], lines=[];
    if(both) lines.push(compareHurt(s)&&!compareHurt(alone[1-i])?`<span style="color:var(--bad)">${esc(compareName(o.m))} ${compareHurtText(o,s)}</span>`:`${esc(compareName(o.m))} arrives about ${s.at===null||s.status==='gone'?'—':dayToDate(s.at)}`);
    const dear=both&&!(i?ba:ab).together&&s.status!=='gone'?dearerAfter(p.m,o):null; if(dear) lines.push(`<span style="color:var(--warn)">${dearerText(dear,esc(compareName(o.m)))}</span>`);
    if(p.fits) comparePushedBack(p,others).forEach(x=>lines.push(`<span style="color:var(--bad)">${esc(compareName(x.p.m))} ${compareHurtText(x.p,x.s)}</span>`));
    return lines.length?lines.join('<br>'):['—','--muted']; };
  return `${pageHeadHTML('Compare two jobs','Same bays, same cash. Each uses the rocket already built for it, or the one on your bench. Looking costs nothing.','--dom-economy')}
  <div class="card cmp-card"><p class="cmp-verdict" style="border-color:var(${col})" role="status">${verdict}</p>
    <table class="cmp-table"><thead><tr><th scope="col"><span class="dim">If ordered today and flown first</span></th><th scope="col">${pick(0)}</th><th scope="col">${pick(1)}</th></tr></thead><tbody>
    ${row('Rocket',p=>compareRocketText(p))}
    ${row('Arrives about',sure((p,i)=>alone[i].at===null?['No window found','--warn']:[dayToDate(alone[i].at),compareHurt(alone[i])?'--bad':'']))}
    ${row('Due',(p,i)=>alone[i].due?dayToDate(alone[i].due):p.bonus?`${dayToDate(alone[i].bonusBy)} for the bonus`:['No delivery date','--muted'])}
    ${row('Chance of success',sure(p=>`${Math.round(p.j.odds*100)}%`))}
    ${row('Pays on success',p=>`${fM(pay(p))} · +${p.m.rep+(bonusMet(p)?SPECIAL_BONUS_REP:0)} reputation${bonusMet(p)?` <span class="dim">(${fM(p.bonus.bonus)} is the bonus)</span>`:''}`)}
    ${row('Margin after rocket and flight',sure(p=>[signedM(margin(p)),margin(p)>=0?'--ok':'--warn']))}
    ${row('Still to pay, with running costs',sure(p=>fM(p.spend)))}
    ${row('If it is lost',sure(p=>{ const left=round2(state.money-p.spend); return left>=0?`${fM(left)} left`:[`${fM(-left)} short`,'--bad']; }))}
    ${row('For the customer',(p,i)=>compareCustomerText(p,alone[i]))}
    ${row('If this one goes first',effect)}
    </tbody><tfoot><tr><td></td>${P.map(p=>`<td>${p.hull?pageButton('Decide whether to fly',`goToHull('${p.hull.hullId}')`,true):p.order?pageButton('Open Production',"setTab('production')"):pageButton(p.m.id===state.activeMission?'Continue in Engineering':'Take it to Engineering',`selectMission('${p.m.id}')`)}</td>`).join('')}</tr></tfoot></table>
    <p class="muted cmp-note">Dates assume you order today, launch as soon as you can and lose nothing. Prices are today’s.${unknown?` ${unknown} other promise${unknown===1?' needs':'s need'} a different rocket and ${unknown===1?'is':'are'} not counted.`:''}</p><div class="page-actions">${pageButton('Compare with growing the company',"setTab('finance')")}</div></div>`;
}
