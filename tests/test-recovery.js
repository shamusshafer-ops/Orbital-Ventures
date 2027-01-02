// OV-C3.5: late work, loss, debt, declining, insolvency and reorganization with live obligations.
let pass=0, fail=0;
function check(name,ok,why){ if(ok) pass++; else { fail++; console.log('FAIL:',name,why===undefined?'':JSON.stringify(why)); } }
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); liveCallFlag=()=>null; maybeRivalDisaster=()=>{}; checkPoaching=()=>{}; checkEvents=()=>{};
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; hideModal(); }, day=()=>{ advanceDays(1); clear(); }, days=n=>{ for(let i=0;i<n&&!state.over;i++) day(); }, near=(a,b,t)=>Math.abs(a-b)<=(t||0.011);
const svc=()=>state.contractOffers.find(o=>o.service), text=h=>String(h).replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), body=()=>text($('modalBody').innerHTML), logs=re=>(state.log||[]).filter(e=>re.test(e.msg||'')).length;
function bare(){ newGame('engineer'); seedRNG(7); animEnabled=false; _gameStarted=true; hideModal(); }
function rich(){ bare(); state.money=600; state.rep=300; state.flights=20; state.successes=18; state.specialCooldown=0; state.stages=[{eng:'kerolox_mk3',count:3,prop:110},{eng:'hydrolox_up',count:1,prop:16}];
  for(const m of ['first_flight','sounding','first_sat']) state.completed[m]=true; for(const r of RESEARCH) if((r.eraMin||0)<=1&&r.id!=='crew_capsule') state.research[r.id]=true; PROGRAMS.find(p=>p.id==='pioneer').missions.forEach(m=>{ state.completed[m]=true; });
  if(!signPassiveContract('sat_weather')) throw new Error('not signed'); days(20);
  state.specialContract={missionId:'first_sat',modId:'rush',bonus:5,deadlineAbs:absMonth()+8,title:'Rush: sat',flavor:''}; state.mandate={missionId:'crew_orbit',name:'Crew orbit',bonus:9,deadlineAbs:absMonth()+9,offeredAbs:absMonth(),accepted:true};
  state.contractOffers.push({id:'pc_900',proc:true,name:'Test job',payout:3,rep:1,minRep:0,reqDv:2000,payload:0,crew:0,days:0,expiresAbs:absMonth()+4,rivalBid:{rivalId:RIVALS[0].id,snatchAbs:absMonth()+2}}); }
function order(){ state.activeMission=svc().id; applyAutoSize(); const r=queueBuild(true,'q'+absDay()); if(!r) throw new Error('no order'); }
function broke(cash){ state.money=cash; evaluateTerminalAfterTransaction(); }
let n=0; const close=outcome=>{ const k=++n; if(!acceptReorganization(state.insolvency.id,'a'+k)) throw new Error('not accepted'); advanceReorganization('s'+k); let r=state.reorganization; commitSponsoredBuild(r.id,'b'+k); r=state.reorganization; _devForceOutcome=outcome; launchSponsoredHull(r.id,r.mission.orderId,r.mission.hullId,'l'+k); };
const left=()=>({svc:svc().expiresAbs-absMonth(),special:state.specialContract.deadlineAbs-absMonth(),mandate:state.mandate.deadlineAbs-absMonth(),job:state.contractOffers.find(o=>o.id==='pc_900').expiresAbs-absMonth(),bid:state.contractOffers.find(o=>o.id==='pc_900').rivalBid.snatchAbs-absMonth(),term:state.passiveContracts[0].monthsLeft,next:state.passiveContracts[0].dueIn}), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

const fly=h=>launchFromHangar(h.id,h.hullId,'f'+h.id+absDay());

// before choosing
rich(); check('Up Next dates the mandate as the rule does', outlinerItems().some(i=>/Mandate/.test(i.label)&&absDay()+i.etaDays===lastDayOfMonthAbs(state.mandate.deadlineAbs)));
rich(); order(); const L0=left(); broke(-4); check('out of cash stops the company', state.over&&!!state.insolvency);
check('the loan says what it leaves', /Leaves you \$/.test(body())===(bridgeLoanView().cash.after>=0)&&/You repay \$/.test(body())&&/1 delivery stays|your delivery stays/.test(body()),body().slice(0,500));
{ const s=JSON.stringify(state); confirmReorganization(state.insolvency.id); check('looking changes nothing', JSON.stringify(state)===s);
  const b=body(); check('the terms say what survives, what does not wait and when work resumes', /What survives/.test(b)&&/1 rocket on order/.test(b)&&/1 signed contract/.test(b)&&/National Weather Service: delivery 1/.test(b)&&/Crew orbit/.test(b)&&/Rush: sat/.test(b)&&/Rivals keep working/.test(b)&&/When work resumes/.test(b),b); }

// a closure moves every promise, and charges for none
close('success'); check('success reopens the company', !state.over&&!state.reorganization);
check('every promise has exactly the time it had left', same(L0,left()),[L0,left()]);
check('the customer record has the new date', clientPromise(svc().id).p.due===promiseDueDay(svc()));
check('the result lists what is owed now', /What you owe now/.test(body())&&/moved 13 months/.test(body())&&/delivery 1/.test(body()),body());
clear(); check('the record stays valid', auditReorganizationState(state).length===0,auditReorganizationState(state));
{ const rep=state.rep, sup=publicSupport(); days(40); state.money=300; check('the first month back charges nothing', logs(/FAILED|never flown|window closed|went elsewhere/)===0&&state.rep>=rep-0.5&&publicSupport()>=sup-0.1,[rep,state.rep,sup,publicSupport()]); }
{ let g=0; while(!hangarList().length&&g++<200){ state.money=300; day(); } const h=hangarList()[0], id=svc().id; _devForceOutcome='success'; fly(h); clear(); let k=0; while(clientPromise(id).p.status==='open'&&k++<200) day(); const p=clientPromise(id).p; check('the rocket ordered before the closure delivers on time', p.status==='on-time'&&p.paid>0,[p.status,p.paid]); }
rich(); broke(-4); close('success'); clear(); { let g=0; state.money=300; while(svc()&&svc().service.seq===1&&g++<400){ state.money=300; day(); } check('a delivery still not flown is missed once, on its new date', logs(/service flight 1 was never flown/)===1&&clientTerm('sat_weather').promises[0].status==='missed'); }

// save and reload around settlement
rich(); broke(-4); { const L=left(); acceptReorganization(state.insolvency.id,'ra'); advanceReorganization('rs'); const mid=JSON.stringify(state); let r=state.reorganization; commitSponsoredBuild(r.id,'rb'); r=state.reorganization; const ready=JSON.stringify(state);
  const load=s=>{ state=JSON.parse(s); hideModal(); resumeReorganizationUI(); }; load(ready); r=state.reorganization; _devForceOutcome='success'; launchSponsoredHull(r.id,r.mission.orderId,r.mission.hullId,'rl'); clear(); check('reloading before settlement moves the dates once', same(L,left()),[L,left()]);
  const cash=state.money; load(JSON.stringify(state)); check('reloading after it moves nothing more', same(L,left())&&state.money===cash); const a=left(); resumeObligations(state.lastReorganization); check('the move is applied once per closure', same(a,left())); }

// failure, then again
rich(); broke(-4); { const L=left(); close('loss'); check('a failed return keeps the promises waiting too', state.over&&same(L,left()),[L,left()]); close('success'); clear(); check('two closures move them twice, exactly', same(L,left()),[L,left()]); }
rich(); broke(-1); { const L=left(); close('loss'); chooseBridgeLoan(state.insolvency.id,'fl'); clear(); check('a loan after a failed return also finds them waiting', !state.over&&same(L,left())); }

// the sponsor's flight is not ours
bare(); state.specialContract={missionId:'first_flight',modId:'rush',bonus:5,deadlineAbs:absMonth()+8,title:'Rush: first',flavor:''}; state.mandate={missionId:'first_flight',name:'First Flight',bonus:9,deadlineAbs:absMonth()+9,offeredAbs:absMonth(),accepted:true}; broke(-0.3); close('success'); clear();
check('the sponsored flight does not use up a promise of the same kind', !!state.specialContract&&!!state.mandate&&state.money===0,[state.money]);

// annual objectives
for(const away of [true,false]){ rich(); state.year=1943; state.month=5; state.passiveContracts=[]; state.contractOffers=[]; state.mandate=state.specialContract=null; state.review={year:1943,snap:reviewSnapshot(),chosen:[{kind:'flights',target:99,reward:{money:1}}],pending:false}; if(away){ broke(-1); close('success'); clear(); } state.specialCooldown=99; const sup0=[]; const real=addSupport; addSupport=(d,k)=>{ if(k==='reviewObjectiveMissed') sup0.push(d); return real(d,k); }; let g=0; while(!(state.review.graded||[]).length&&g++<800){ state.money=300; day(); } addSupport=real; check(away?'a year partly closed is not held against its objectives':'an ordinary missed objective still costs support', sup0.length===(away?0:1),sup0); if(away){ showAnnualReview(); check('…and the review says so', /not counted: company was closed/.test(body())); clear(); } }

// recovered at $0
bare(); state.bailouts=2; state.loanInterest=.36; state.loanBalance=6; broke(-0.3); { const b=(confirmReorganization(state.insolvency.id),body()); check('the terms name the bank debt', /You still owe the bank \$6\.00M/.test(b)&&/twice as long/.test(b),b); }
close('success'); check('the restart loan is offered at once', /Restart loan/.test(body())&&!!restartLoanView()); clear(); check('it is never free cash', state.money===0);
{ const f=cashForecast(); check('the forecast counts operating support', near(f.broke,90,2)&&near(f.low.day,365,0),[f.broke,f.low]); check('support shows its real end date', financePageHTML().includes(dayToDate(state.operatingSupport.endAbs))); }
{ const keep=JSON.stringify(state); days(89); check('operating support really covers its 90 days at $0', !state.over&&near(state.money,0),[state.money,absDay()-state.lastReorganization.closedAbs]);
  state=JSON.parse(keep); state.activeMission='first_flight'; check('with nothing, no rocket can be ordered', !queueBuild(true,'z1')); clear(); check('Up Next and Finance show the loan', needsYouItems().some(i=>i.key==='restart-loan')&&/Restart loan/.test(financePageHTML()));
  const v=restartLoanView(), rep=state.rep, owed=state.loanBalance; check('it can be taken', takeRestartLoan(v.id)); check('…on ordinary terms, with no reputation cost', near(state.money,v.terms.amount)&&near(state.loanBalance,owed+v.terms.amount*LOAN_REPAY_MULT)&&state.rep===rep&&state.bailouts===2);
  check('…once', !takeRestartLoan(v.id)&&!restartLoanView()); check('the books record it', state.ledger.entries.some(e=>JSON.stringify(e).includes('Restart loan')));
  check('then a rocket can be ordered', !!queueBuild(true,'z2')); clear(); let g=0; while(!hangarList().length&&g++<200) day(); _devForceOutcome='success'; const f=state.flights; fly(hangarList()[0]); clear(); check('…and flown, so the way back is real', state.flights===f+1&&!state.over,[state.flights,f,state.over]);
  state=JSON.parse(keep); const w=restartLoanView(); let k=0; const c=cashAfterLoan(w.terms); takeRestartLoan(w.id); while(!state.over&&k++<400) day(); check('the forecast of when it runs out holds', near(k,c.days,8),[k,c.days]);
  state=JSON.parse(keep); days(90); check('the offer closes with the support', !restartLoanView()); }

// loans that cannot help
bare(); broke(-10); check('a loan that cannot clear the deficit is not sold', !chooseBridgeLoan(state.insolvency.id,'x1')&&!(state.bailouts)&&state.money===-10&&/Not enough\. Both loans together/.test(body()),body().slice(0,400));
bare(); broke(-4); check('needing both is said first', /you would need both/.test(body())); chooseBridgeLoan(state.insolvency.id,'x2'); check('the first alone returns to the choice at once', state.over&&!!state.insolvency&&state.bailouts===1&&near(state.money,-1)); chooseBridgeLoan(state.insolvency.id,'x3'); check('the second clears it', !state.over&&near(state.money,2)&&state.bailouts===2);
bare(); state.campaignRules.ironman=true; broke(-10); check('Ironman still ends there', !/Review reorganization/.test($('modalBody').innerHTML)&&!reorganizationEligible());

// ordinary trouble, no closure
rich(); order(); { const id=svc().id, rep0=state.rep; let g=0; while(!hangarList().length&&g++<200) day(); while(absDay()<=clientPromise(id).p.due+10) day(); const seen=logs(/never flown/); _devForceOutcome='success'; const c=state.money; fly(hangarList()[0]); clear(); let k=0; while(clientPromise(id).p.status==='open'&&k++<100) day();
  check('late work is paid, puts the renewal at risk and is not also missed', clientPromise(id).p.status==='late'&&clientPromise(id).p.paid>0&&clientStanding(clientTerm('sat_weather')).risk&&seen===0&&logs(/flight 1 was never flown/)===0); }
rich(); order(); { const id=svc().id; let g=0; while(!hangarList().length&&g++<200) day(); _devForceOutcome='loss'; fly(hangarList()[0]); clear(); const p=clientPromise(id).p; check('a lost rocket leaves the delivery owed, not missed', p.status==='open'&&p.tries.length===1&&!!missionById(id)); }
rich(); { state.contractOffers=state.contractOffers.filter(o=>o.id==='pc_900'); delete state.contractOffers[0].rivalBid; state.passiveContracts=[]; state.mandate.accepted=false; const real=addSupport, hits=[]; addSupport=(d,k)=>{ if(d<0) hits.push(k); return real(d,k); }; const rep=state.rep; declineMandate(); state.activeMission='sounding'; days(280); addSupport=real; check('declining costs nothing', !state.contractOffers.some(o=>o.id==='pc_900')&&!state.specialContract&&!hits.length&&state.rep>=rep,[hits,rep,state.rep]); }

console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
