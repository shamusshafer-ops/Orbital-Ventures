/* ---------- OV-C3.1: the company ledger ----------
   Every change to state.money is booked where it happens. One-off payments become dated entries; daily and monthly
   running flows are totalled per month. Each month keeps the forecast made on its first day, so the difference can be
   explained line by line, and opening cash plus everything booked must equal closing cash. A change nobody booked shows
   up as "Not itemized" instead of vanishing. Booking reads the campaign and never changes cash, dates or random numbers. */
const LEDGER_MONTHS=24, LEDGER_ENTRIES=600;
/* kind: [group, label, page it comes from] */
const CASH_KINDS=Object.freeze({
  sites:['running','Facility income','sites'], contract:['running','Signed contracts','commercial'], lease:['running','Outpost tenants','sites'], grant:['running','Government funding','support'], royalty:['running','Belt royalty',''],
  overhead:['running','Base overhead',''], payroll:['running','Payroll','personnel'], lines:['running','Production upkeep','production'], siteops:['running','Sites, depot and stored rockets','sites'],
  debt:['running','Loan repayments',''], partner:['running','Research partnerships','rnd'], tracking:['running','Tracking stations','map'], rescue:['running','Rescue Service','sites'], relief:['running','Operating support',''], listening:['running','Listening',''],
  payout:['receipts','Flight payments','operations'], bonus:['receipts','Bonuses',''], sale:['receipts','Sales','sites'],
  build:['flights','Rocket builds','production'], flight:['flights','Flying','operations'], tests:['flights','Tests and investigations','bench'],
  research:['growth','Research','rnd'], sitebuild:['growth','Building sites','sites'], factory:['growth','Factory expansion','production'], stock:['growth','Stock and materials','production'],
  people:['growth','Training and raises','personnel'], deal:['growth','Contract setup','commercial'], plan:['growth','Changes of direction',''], program:['growth','Rescue Service work','sites'],
  supply:['upkeep','Supply and repairs','sites'], rival:['upkeep','Rivals','commercial'], broken:['upkeep','Missed deliveries','commercial'], event:['events','Events',''], finance:['finance','Loans and restructuring',''], round:['other','Rounding',''], other:['other','Not itemized',''],
});
const CASH_GROUPS=Object.freeze({running:'Running income and costs',receipts:'Received for work done',flights:'Building and flying',growth:'Investment',upkeep:'Supply and other spending',events:'Events',finance:'Loans and restructuring',other:'Not itemized'});
const cash4=n=>Math.round(n*1e4)/1e4;

function fixedMonthlyCosts(){
  const lines=productionUpkeep(), siteops=empireOpex(), debt=loanInterest(), partner=partnershipUpkeep(), tracking=trackingUpkeep(), rescue=rescueUpkeepNow(), program=rescueWorkNow(), listening=quietCost();
  const total=Math.max(0,diff().overhead*eraCostMult()+econOverheadAdd()+lines+siteops+debt+partner+tracking+rescue+program+listening);
  return {total,parts:{lines,siteops,debt,partner,tracking,rescue,program,listening,overhead:total-lines-siteops-debt-partner-tracking-rescue-program-listening}};
}
/* What a month brings if nothing changes. The clock charges by the day, so a 31-day month costs more than February. */
function recurringForecast(days){
  const out={}, part=days/DAYS_PER_MONTH, add=(k,n)=>{ if(Math.abs(n)>1e-9) out[k]=cash4((out[k]||0)+n); }, fixed=fixedMonthlyCosts().parts;
  for(const k in fixed) add(k,-fixed[k]*part);
  add('payroll',-(state.staff||[]).reduce((a,s)=>{ const p=personById(s.id); return a+(p?p.salary:0); },0)*part);
  add('sites',totalFacilityIncome()*part); add('grant',govMonthlyFunding()*part); if(state.pgmRoyalty>0) add('royalty',state.pgmRoyalty*part);
  add('contract',(state.passiveContracts||[]).filter(c=>!c.service).reduce((a,c)=>a+(c.income||0),0)); /* paid whole, at month end */
  add('lease',leaseEarned()+leaseIncome()*part);
  return out;
}
function ledgerSnapshot(){ return {stored:hangarList().length, divisions:capitalizedDivisionCount(), staff:(state.staff||[]).length, support:Math.round(publicSupport()), sites:FACILITY_DEFS.filter(d=>facilityBuilt(d.id)&&!facilityMothballed(d.id)).length, contracts:(state.passiveContracts||[]).filter(c=>!c.service).length}; }
function newLedgerMonth(open){
  const days=Math.max(0,monthLength(state.year,state.month)-(state.day||0)), orders=buildQueueList(), line=bayTimeline(); let flows={}, bills=[], was={};
  try{ flows=recurringForecast(days); was=ledgerSnapshot();
    if(!ordinaryActionsSuspended()) bills=flightBillsDue().filter(b=>{ const o=orders.find(x=>x.id===b.id); return !o||line.ready[o.id]-absDay()<=days; }).map(b=>({id:b.id,name:b.name,bill:b.bill})); }catch(e){}
  return {m:absMonth(), open, flows:{}, fc:{flows,bills}, was};
}
function startLedger(){ state.ledger={entries:[],months:[],years:[],cur:null}; state.ledger.cur=newLedgerMonth(state.money); }
/* `booked` is what has already been added to state.money but not yet to the ledger. */
function ledgerNow(booked){ if(!state.ledger) state.ledger={entries:[],months:[],years:[],cur:null}; const L=state.ledger; if(!L.cur) L.cur=newLedgerMonth(state.money-(booked||0)); return L.cur; }
function bookFlow(amount,kind){ if(!amount) return; const c=ledgerNow(amount); c.flows[kind]=(c.flows[kind]||0)+amount; }
/* Month-end bills land as the calendar turns, so they are dated to the last day of the month they belong to.
   Call straight after changing state.money. `ref` names the thing it was for, so Finance can open it. */
function bookCash(amount,kind,label,ref){
  if(!amount) return; const c=ledgerNow(amount), L=state.ledger; c.flows[kind]=(c.flows[kind]||0)+amount;
  const e={m:c.m,d:absDay()-(absMonth()===c.m+1&&!state.day?1:0),a:cash4(amount),k:kind,t:String(label||CASH_KINDS[kind][1]),bal:round2(state.money)}; if(ref) e.ref=ref; L.entries.push(e);
  if(L.entries.length>LEDGER_ENTRIES) L.entries.splice(0,L.entries.length-LEDGER_ENTRIES);
}
function ledgerSum(flows){ let s=0; for(const k in flows) s+=flows[k]; return s; }
/* Runs last in the month-end tick. */
function closeLedgerMonth(){
  const c=ledgerNow(0), L=state.ledger, gap=state.money-c.open-ledgerSum(c.flows); if(Math.abs(gap)>=0.0001){ const k=Math.abs(gap)<0.05?'round':'other'; c.flows[k]=(c.flows[k]||0)+gap; } /* balances are rounded to the cent when a payment lands */
  const now=ledgerSnapshot(), flows={}; for(const k in c.flows) flows[k]=cash4(c.flows[k]);
  const waiting=new Set([...hangarList(),...buildQueueList()].map(o=>o.id)), next=absMonth(), rec={m:c.m,open:round2(c.open),close:round2(state.money),flows,fc:c.fc,was:c.was,now,unflown:(c.fc.bills||[]).filter(b=>waiting.has(b.id)).map(b=>b.name)};
  if(next-c.m>1) rec.to=next-1; /* administration stops the ordinary calendar */
  L.months.push(rec);
  while(L.months.length>LEDGER_MONTHS){ const old=L.months.shift(), y=1942+Math.floor(old.m/12); let yr=L.years[L.years.length-1];
    if(!yr||yr.y!==y){ yr={y,open:old.open,close:old.close,groups:{}}; L.years.push(yr); }
    yr.close=old.close; yr.grant=round2((yr.grant||0)+(old.flows.grant||0)); for(const k in old.flows){ const g=(CASH_KINDS[k]||CASH_KINDS.other)[0]; yr.groups[g]=round2((yr.groups[g]||0)+old.flows[k]); } }
  const first=L.months[0].m; while(L.entries.length&&L.entries[0].m<first) L.entries.shift();
  L.cur=newLedgerMonth(state.money);
}

/* --- Reading it: forecast against actual --- */
function ledgerMonthRecord(m){ const L=state.ledger; if(!L||!L.cur) return null; return L.months.find(x=>x.m===m)||(L.cur.m===m?L.cur:null); }
function varianceReason(kind,rec){
  const a=rec.was||{}, b=rec.now||{}, moved=(x,one,many)=>b[x]!==a[x]?`${a[x]} → ${b[x]} ${b[x]===1?one:many}`:'';
  if(kind==='payroll') return moved('staff','person','people')||'Salaries changed.';
  if(kind==='sites') return moved('sites','active site','active sites')||'Supply, condition or modules changed.';
  if(kind==='siteops') return [moved('stored','stored rocket','stored rockets'),moved('sites','active site','active sites'),moved('divisions','division','divisions')].filter(Boolean).join(', ')||'Rockets were stored for part of the month, or modules or depot stock changed.';
  if(kind==='grant') return b.support!==a.support?`Public support ${a.support}% → ${b.support}%.`:'Public support moved.';
  if(kind==='lease') return 'A lease was signed, changed or ended, or a tenant got less than usual.';
  if(kind==='contract') return moved('contracts','contract','contracts')||'A contract was signed or ended.';
  return {overhead:'Market conditions or the era changed.',lines:'Factory capacity changed.',debt:'A loan was taken or paid down.',partner:'A partnership started.',tracking:'A station was added.',rescue:'A stage was finished, or the service was stood down or brought back.',program:'Work started, stopped, finished or was put on hold.',relief:'Support is paid by the day.'}[kind]||'';
}
/* What was paid or received that month, by date. */
function paymentReason(kind,rec){
  const list=(state.ledger.entries||[]).filter(e=>e.m===rec.m&&e.k===kind); if(!list.length) return '';
  const day=e=>dayToDate(e.d).split(' ').slice(0,2).join(' '), big=list.slice().sort((a,b)=>Math.abs(b.a)-Math.abs(a.a)).slice(0,2).sort((a,b)=>a.d-b.d), more=list.length-big.length;
  return `${big.map(e=>`${day(e)}: ${e.t}`).join('; ')}${more?`; ${more} more`:''}.`;
}
/* Every line of the difference. The lines add up to it exactly. */
function ledgerVariance(rec){
  const fc=Object.assign({},rec.fc.flows), bills=(rec.fc.bills||[]).reduce((a,b)=>a+b.bill,0); if(bills) fc.flight=-bills;
  const rows=[], kinds=[...new Set([...Object.keys(fc),...Object.keys(rec.flows)])]; let small=0;
  for(const k of kinds){ const expected=fc[k]||0, actual=rec.flows[k]||0, d=actual-expected; if(k==='round'||Math.abs(d)<0.005){ small+=d; continue; }
    const def=CASH_KINDS[k]||CASH_KINDS.other, planned=def[0]==='running';
    rows.push({k,label:def[1],expected,actual,diff:d,why:planned?varianceReason(k,rec):k==='flight'&&rec.unflown&&rec.unflown.length?`${rec.unflown.join(', ')} ${rec.unflown.length===1?'has':'have'} not flown yet.`:k==='payout'?`${paymentReason(k,rec)} Never forecast, because it depends on success.`:paymentReason(k,rec)}); }
  if(Math.abs(small)>=0.005) rows.push({k:'',label:'Small changes and rounding',expected:0,actual:small,diff:small,why:''});
  const expected=ledgerSum(fc), actual=ledgerSum(rec.flows); return {expected,actual,diff:actual-expected,rows:rows.sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff))};
}
/* Money that may come: never part of any forecast above. */
function contingentReceipts(){
  const out=[];
  for(const rec of [...hangarList(),...buildQueueList()]){ if(!rec||!rec.spec||!missionById(rec.missionId)) continue;
    const j=withOrderSpec(rec,()=>jobView(curMission())); if(j&&j.payout>0) out.push({label:`${missionById(rec.missionId).name} succeeds`,amount:j.payout,odds:j.odds,hullId:rec.hullId||''}); }
  const md=state.mandate, sc=state.specialContract;
  if(md&&md.accepted) out.push({label:`Mandate met by ${dateOfAbs(md.deadlineAbs)}`,amount:md.bonus});
  if(sc) out.push({label:`${sc.title} flown by ${dateOfAbs(sc.deadlineAbs)}`,amount:sc.bonus});
  for(const c of (state.passiveContracts||[]).filter(c=>c.service)){ const d=passiveDef(c.id); if(d) out.push({label:`${passiveContractDisplay(d).name}, each delivery`,amount:serviceFee(c,d)}); }
  return out;
}
function contractedIncome(){ return (state.passiveContracts||[]).filter(c=>!c.service&&c.income>0).map(c=>{ const d=passiveDef(c.id), left=Math.max(0,Math.ceil(c.monthsLeft)); return {name:d?passiveContractDisplay(d).name:c.id,income:c.income,ends:dateOfAbs(absMonth()+left),left:round2(c.income*left)}; }).concat(Object.keys(state.leases||{}).map(id=>{ const L=leaseOf(id), income=round2(leasePays(id)); return {name:`${leaseDef(id).tenant}, ${facilityById(L.site).name}`,income,ends:dateOfAbs(L.until),left:round2(income*Math.max(0,L.until-absMonth()))}; }).filter(c=>c.income>0)); }
function debtView(){ const service=loanInterest(), balance=Math.max(0,state.loanBalance||0); return service>0||balance>0?{balance,service,months:service>0&&balance>0?Math.ceil(balance/service):null}:null; }
