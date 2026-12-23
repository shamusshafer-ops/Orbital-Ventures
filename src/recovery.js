/* ---------- OV-C3.5: what recovery keeps, pauses and costs ----------
   Administration suspends the company, so nothing the company owes may fall due while it runs. The rules that miss a promise only run
   in ordinary months; without the shift below they would all fire together in the first month back, charging a second time for a
   closure already paid for. Flights under way, rivals and transfer windows do not wait, so nothing here moves them. */
const RESTART_LOAN_DAYS=REORGANIZATION_RULES.exitSupportDays;

/* --- Dates that wait for the company --- */
function monthOfDay(abs){ const p=absDayToParts(abs); return (p.y-1942)*12+p.m; }
function heldOffers(){ return (state.contractOffers||[]).filter(o=>Number.isFinite(o.expiresAbs)); }
/* Every ordinary month tick that administration skipped moves these dates by one month. Runs once, as the cycle closes. */
function resumeObligations(r){
  if(r.receipts.resumed) return r.receipts.resumed.months; const months=Math.max(0,absMonth()-monthOfDay(r.acceptedAbs)), move=(o,k)=>{ if(o&&Number.isFinite(o[k])) o[k]+=months; };
  for(const o of heldOffers()){ move(o,'expiresAbs'); move(o.rivalBid,'snatchAbs'); const f=o.service&&clientPromise(o.id); if(f&&f.p.status==='open') f.p.due=promiseDueDay(o); }
  move(state.mandate,'deadlineAbs'); move(state.mandate,'offeredAbs'); move(state.specialContract,'deadlineAbs'); move(state.crisis,'startAbs'); move(state.crisis,'fundedUntilAbs');
  for(const id in (state.facilities||{})){ const fs=state.facilities[id]; move(fs,'rotationDueAbs'); move(fs&&fs.resupplyContract,'untilAbs'); }
  r.receipts.resumed={atAbs:absDay(),months}; return months;
}
/* A year partly spent in administration is not held against its objectives. */
function administrationDuring(year){ const r=state.lastReorganization; return !!(r&&r.closedAbs!=null&&r.closedAbs>=absDayOf(year,0,0)&&r.acceptedAbs<absDay()); }

/* --- What is owed, in words. `extra`: months added to each date --- */
function owedList(extra){
  extra=extra||0; const out=[], by=a=>dayToDate(lastDayOfMonthAbs(a+extra));
  for(const o of heldOffers().filter(o=>o.service)){ const d=passiveDef(o.service.contractId); out.push([`${esc(d&&d.client||o.name)}: delivery ${o.service.seq}`,`due ${by(o.expiresAbs)}`]); }
  const md=state.mandate, sc=state.specialContract, open=heldOffers().filter(o=>!o.service).length;
  if(md&&md.accepted) out.push([`Government mandate: ${esc(md.name)}`,`by ${by(md.deadlineAbs)}`]);
  if(sc) out.push([esc(sc.title),`by ${by(sc.deadlineAbs)}`]);
  if(open) out.push([`${open} open job offer${open===1?'':'s'}`,extra?'stay open as much longer':'stay open']);
  return out;
}
function recoveryRows(list){ return list.map(([k,v])=>`<div class="fin-row"><span>${k}</span><b>${v}</b></div>`).join(''); }
function pausedText(){
  const out=[], n=(c,one,many)=>{ if(c) out.push(`${c} ${c===1?one:many}`); }, res=state.activeResearch&&RESEARCH.find(x=>x.id===state.activeResearch.id), own=state.reorganization&&state.reorganization.mission.orderId;
  n(buildQueueList().filter(o=>o.id!==own).length,'rocket on order','rockets on order'); n(hangarList().filter(o=>o.id!==own).length,'finished rocket','finished rockets'); n((state.passiveContracts||[]).length,'signed contract','signed contracts'); n((state.staff||[]).length,'employee','employees');
  if(res) out.push(`research on ${res.name}`);
  return out.join(', ');
}
function administrationTermsHTML(){
  const owed=owedList(), paused=pausedText(), flying=(state.activeFlights||[]).length, debt=debtView(), win=state.committedWindow;
  return `<div class="recovery-list"><h3>What survives</h3>
    <p>${paused?`You keep ${paused}. They wait, unpaid and unchanged.`:'Everything you own and have learned.'}</p>
    ${owed.length?`${recoveryRows(owed)}<p class="muted">These dates move by every month you are away, so nothing falls due while you cannot fly.</p>`:'<p class="muted">You owe no deliveries.</p>'}
    <h3>What does not wait</h3>
    <p>Rivals keep working.${flying?` ${flying} flight${flying===1?'':'s'} under way still arrive${flying===1?'s':''} on time, but the money goes to your creditors.`:''}${win?' Your transfer window booking is cancelled.':''}${debt?` You still owe the bank${debt.balance?` ${fM(debt.balance)}`:''}. ${state.debtRenegotiated?'':'Smaller payments mean it takes about twice as long to clear.'}`:''}</p>
    <h3>When work resumes</h3><p>The day the sponsored First Flight succeeds, about 13 months from now. If it fails, you choose again from here. You restart with ${fM(0)} and may take a restart loan.</p></div>`;
}
function resumedHTML(r){
  const m=r&&r.receipts.resumed&&r.receipts.resumed.months||0, owed=owedList();
  return `<div class="recovery-list"><h3>What you owe now</h3>${owed.length?`${recoveryRows(owed)}<p class="muted">Every date moved ${m} months, the time you were away. The closure counts against none of them.</p>`:'<p class="muted">No deliveries are owed.</p>'}</div>`;
}

/* --- Loans: what each one leaves you with --- */
function cashAfterLoan(t){
  const after=round2(state.money+t.amount), f=whatIf({money:after,loanInterest:round2(loanInterest()+t.interest),loanBalance:round2((state.loanBalance||0)+t.amount*LOAN_REPAY_MULT)},()=>cashForecast());
  return {after,days:after<0?0:f.broke};
}
function cashLastsText(c){ return c.days===null?'It lasts more than a year with nothing earned.':`With nothing earned, it runs out about ${dayToDate(absDay()+c.days)}.`; }
function bridgeLoanView(){
  const left=Math.max(0,2-(state.bailouts||0)), t=bailoutTerms(), need=Math.max(1,Math.ceil(Math.max(0,-state.money)/t.amount-1e-9));
  return {left,terms:t,need,enough:need<=left,cash:cashAfterLoan(t)};
}
function bridgeLoanHTML(ins){
  const v=bridgeLoanView(), t=v.terms, months=Math.round(LOAN_REPAY_MULT/BAILOUT_INTEREST); if(!v.left) return '<div class="dim" style="font-size:12px;margin-top:6px">No further bridge loans are available.</div>';
  const label=`Emergency bridge loan (+${fM(t.amount)}, −${t.repCost} rep, +${fM(t.interest)}/mo for ~${months} months)`, owed=heldOffers().filter(o=>o.service).length;
  if(!v.enough) return `<button class="btn" disabled>${label}</button><p class="muted recovery-note">Not enough. ${v.left===1?'The last loan':'Both loans together'} would still leave you ${fM(round2(-state.money-v.left*t.amount))} below zero.</p>`;
  return `<button class="btn" onclick="chooseBridgeLoan('${ins.id}','loan:${ins.id}:${state.bailouts||0}')">${label}</button>
    <p class="muted recovery-note">${v.need>1?`This one alone leaves you ${fM(-v.cash.after)} below zero, so you would need both.`:`Leaves you ${fM(v.cash.after)}. ${cashLastsText(v.cash)}`} You repay ${fM(round2(t.amount*LOAN_REPAY_MULT))} in all. Work carries on, and ${owed?`your ${owed===1?'delivery stays':`${owed} deliveries stay`} due as promised`:'no dates change'}.</p>`;
}

/* --- The restart loan: a recovered company reopens with nothing, so without credit it could never pay for its next rocket.
   Ordinary bridge terms, ordinary debt, no reputation cost (the reorganization already charged it). One per successful return to flight. --- */
function restartLoanView(){
  const r=state.lastReorganization; if(!r||r.phase!=='succeeded'||r.receipts.restartLoan||state.over||activeReorganization()) return null;
  const until=r.closedAbs+RESTART_LOAN_DAYS; if(absDay()>=until) return null;
  const t=bailoutTerms(); return {id:r.id,terms:t,until,cash:cashAfterLoan(t)};
}
function takeRestartLoan(id){
  const v=restartLoanView(); if(!v||v.id!==String(id||'')||activeLaunchTransaction()||!guardOrdinaryAction('Borrowing')) return false; const t=v.terms;
  state.money=round2(state.money+t.amount); bookCash(t.amount,'finance','Restart loan');
  state.loanInterest=round2(loanInterest()+t.interest); state.loanBalance=round2((state.loanBalance||0)+t.amount*LOAN_REPAY_MULT);
  state.lastReorganization.receipts.restartLoan={atAbs:absDay(),amount:t.amount,interest:t.interest};
  log('note',`Restart loan: +${fM(t.amount)}, repaid at ${fM(t.interest)} a month until ${fM(round2(t.amount*LOAN_REPAY_MULT))} is paid.`);
  checkpointReorganizationSave(); render(); return true;
}
function restartLoanHTML(after){
  const v=restartLoanView(); if(!v) return ''; const t=v.terms;
  return `<div class="card restart-loan"><b>Restart loan</b><p class="muted">${fM(t.amount)} now, repaid at ${fM(t.interest)} a month, ${fM(round2(t.amount*LOAN_REPAY_MULT))} in all. ${cashLastsText(v.cash)} Open until ${dayToDate(v.until)}. It costs no reputation.</p>
    <button class="btn launch" type="button" onclick="takeRestartLoan('${esc(v.id)}')${after?`&&${after}`:''}">Borrow ${fM(t.amount)}</button></div>`;
}
