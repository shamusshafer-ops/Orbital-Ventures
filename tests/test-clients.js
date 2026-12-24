// OV-C3.2: the first persistent customer, from offer to renewal: one delivery, a late one, a miss, a loss, a recovery, a cancellation.
let pass=0, fail=0;
function check(name,ok){ if(ok) pass++; else { fail++; console.log('FAIL:',name); } }
const ID='sat_weather', D=passiveDef(ID), near=(a,b)=>Math.abs(a-b)<0.011;
const offers=()=>(state.contractOffers||[]).filter(o=>o.service&&o.service.contractId===ID), term=()=>clientTerm(ID), page=()=>clientsHTML(), log1=()=>state.log.slice(0,12).map(l=>l.msg).join('|');
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); /* these launches test the customer, not the launch calls */
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; hideModal(); };
const days=n=>{ for(let i=0;i<n&&!state.over;i++){ advanceDays(1); clear(); state.money=Math.max(state.money,2000); } };
const dayAfter=d=>{ while(absDay()<=d) days(1); };
function fresh(){ newGame('engineer'); animEnabled=false; hideModal(); state.uiLayer='advanced'; state.money=5000; state.rep=500; state.flights=20; state.successes=18; state.launchPolicy='nominal';
  state.stages=[{eng:'kerolox_mk3',count:2,prop:60},{eng:'hydrolox_up',count:1,prop:12}];
  for(const m of ['first_flight','sounding','first_sat']) state.completed[m]=true; for(const r of RESEARCH) if((r.eraMin||0)<=2){ state.research[r.id]=true; for(const e of [].concat(r.effect.engine||[],r.effect.engines||[])) state.unlocked[e]=true; } state.randomState=20261221; startLedger(); }
/* a real order, build and launch for one delivery */
function rocket(o){ state.activeMission=o.id; applyAutoSize(); const r=queueBuild(true,'r'+o.id+'_'+absDay()); if(!r) throw new Error('no order for '+o.name); for(let i=0;i<700&&!hangarList().some(h=>h.missionId===o.id);i++) days(1); state.activeMission='first_flight'; return hangarList().find(h=>h.missionId===o.id); }
function fly(h,kind){ _devForceOutcome=kind; const ok=launchFromHangar(h.id,h.hullId,'f'+h.id); clear(); return ok; }

// the offer
fresh();
{ const before=JSON.stringify([state.contractOffers,state.passiveContracts,state.clients,state.activeMission,state.money,state.windows]), rng=state.randomState, p=page();
  check('the offer names the customer, need, deadline, fee, setup and terms', [/National Weather Service/,/300 kg to orbit every 6 months, 6 times/,/First one due/,/Each delivery pays/,/You pay to sign/,/If one is missed/,/Same fee if every promise is kept/].every(r=>r.test(p)));
  check('reading an offer changes nothing', JSON.stringify([state.contractOffers,state.passiveContracts,state.clients,state.activeMission,state.money,state.windows])===before&&state.randomState===rng); }
check('weather, communications and imaging are customers', PASSIVE_CONTRACT_DEFS.filter(d=>d.client&&!d.frameOf).map(d=>d.id).join()==='sat_weather,sat_comms,sat_imaging');

// signing, and a delivery on time
signPassiveContract(ID);
{ const t=term(), o=offers()[0], p=t.promises[0]; check('signing records the terms', t.n===1&&t.setup===passiveSetupCost(D)&&t.fee===o.payout&&p.id===o.id&&p.status==='open');
  let last=absDay(); { const y=1942+Math.floor((o.expiresAbs+1)/12); last=absDayOf(y,(o.expiresAbs+1)%12,0)-1; } check('it is due on the last day the offer stands', p.due===last);
  check('the page says when to order by', /No rocket is ordered/.test(page())&&/Take it to Engineering/.test(page()));
  const h=rocket(o); check('a finished rocket is offered from the customer', page().includes(`goToHull('${h.hullId}')`));
  check('…with the last day to start its launch', /Start its launch by/.test(page())&&!/arrive late/.test(page()));
  const saved=JSON.stringify({v:SAVE_VERSION,state}); const n=state.ledger.entries.length; fly(h,'success');
  const paid=state.ledger.entries.slice(n).filter(e=>e.k==='payout'&&e.ref===h.hullId); check('one payment, and the record agrees with the ledger', paid.length===1&&near(paid[0].a,p.paid)&&p.status==='on-time'&&p.hull===h.hullId&&p.tries.length===1);
  const after=JSON.stringify(state.clients); applyLoadedSave(JSON.parse(JSON.stringify({v:SAVE_VERSION,state}))); clientFlightSettled({service:{},id:p.id},'success',absDay(),h.hullId,99); check('reloading after settlement does not pay or record again', JSON.stringify(state.clients)===after);
  applyLoadedSave(JSON.parse(saved)); check('reloading before it finds the promise still owed', term().promises[0].status==='open'); const h2=hangarList().find(x=>x.missionId===o.id); fly(h2,'success'); const p2=term().promises[0]; check('…and it settles once', p2.status==='on-time'&&p2.tries.length===1&&passiveActive(ID).flown===1); }

/* the advice must be right: starting on the last day named arrives on time, a day later does not */
for(const extra of [0,1]){ fresh(); signPassiveContract(ID); const o=offers()[0], p=()=>clientPromise(o.id).p, h=rocket(o), fly1=jobView(missionById(o.id)).flyDays; while(absDay()<p().due-Math.ceil(fly1)+extra) days(1); check(extra?'a day later is flagged as late':'the last day is not flagged', /arrive late/.test(page())===!!extra); fly(h,'success'); check(extra?'…and is late':'…and arrives on time', p().status===(extra?'late':'on-time')); }
check('Up Next counts to the same day', (()=>{ fresh(); signPassiveContract(ID); const it=outlinerItems().find(i=>/^Service flight:/.test(i.label)); return it.etaDays===term().promises[0].due-absDay(); })());

// a lost rocket leaves the promise open, a second one recovers it
fresh(); signPassiveContract(ID);
{ while(!offers().length) days(1); const o=offers()[0], p=()=>clientPromise(o.id).p; fly(rocket(o),'loss');
  check('a loss is recorded and the delivery is still owed', p().status==='open'&&p().tries.length===1&&p().paid===0&&/did not deliver it/.test(page())&&/still owed/.test(state.log.map(l=>l.msg).join()));
  const onTime=absDay()<=p().due; fly(rocket(o),'success'); check('a second rocket delivers it', p().tries.length===2&&p().status===(absDay()<=p().due?'on-time':'late')&&(onTime||p().status==='late')); }

// late is never on time
fresh(); signPassiveContract(ID);
{ const o=offers()[0], p=()=>clientPromise(o.id).p, h=rocket(o); dayAfter(p().due+5); check('overdue is said plainly', /days overdue/.test(page())&&clientStanding(term()).risk); const m=state.money; fly(h,'success');
  check('a late delivery is paid but recorded late', p().status==='late'&&p().paid>0&&/days late/.test(log1())&&clientStanding(term()).risk&&/At risk/.test(page())); }
// recovery: two on time in a row
{ let n=0; while(n<2){ while(!offers().length) days(1); const o=offers()[0]; fly(rocket(o),'success'); if(clientPromise(o.id).p.status!=='on-time') break; n++; if(n===1) check('one on time is not enough', clientStanding(term()).risk&&/1 more on time wins it back/.test(page())); } check('two on time win it back', n===2&&!clientStanding(term()).risk&&/safe again/.test(state.log.map(l=>l.msg).join())); }

// the renewal: records alone decide the one consequence
const play=(statuses,outcome)=>{ fresh(); signPassiveContract(ID); const t=term(), base=t.promises[0]; t.promises=statuses.map((s,i)=>Object.assign({},base,{id:'x'+i,seq:i+1,status:s,due:absDay()+(i+1)*180,settled:s==='open'?null:absDay()+(i+1)*180,tries:[]})); state.passiveContracts=[]; state.contractOffers=[]; clientTermEnded(ID,outcome||'completed'); return passiveDiminish(ID); };
check('every promise kept: same fee', play(['on-time','on-time'])===1);
{ const fee=term().fee; state.contractCooldown={}; check('the page promises it', /will not drop/.test(page())); signPassiveContract(ID); check('…and the new contract has it', near(term().fee,fee)&&term().n===2&&term().kept&&clientRecord(ID).waived===1&&near(passiveActive(ID).income,D.income));
  check('kept once, later drops still count from there', near(passiveDiminish(ID),PASSIVE_DIMINISH)); }
check('a miss not made good: the usual drop', near(play(['on-time','missed']),PASSIVE_DIMINISH)); { state.contractCooldown={}; const p=page(); check('…and the page says so', /fee drops 15%/.test(p)); }
check('a miss made good: same fee', play(['missed','on-time','on-time'])===1);
check('a late one counts against it', near(play(['on-time','on-time','late']),PASSIVE_DIMINISH));
check('a cancelled contract never keeps the fee', near(play(['on-time','on-time','missed','missed'],'cancelled'),PASSIVE_DIMINISH));
check('undecided while the last delivery is owed', near(play(['on-time','open']),PASSIVE_DIMINISH)&&clientRenewal(ID).waiting);
check('other contracts keep their usual drop', (()=>{ state.contractSignings.sat_comms=2; return near(passiveDiminish('sat_comms'),PASSIVE_DIMINISH**2); })());

// two misses: the contract ends once, and nothing more is charged for it
fresh(); signPassiveContract(ID); state.activeMission='first_flight';
{ while(passiveActive(ID)) days(1); const t=term(); check('two misses in a row end it', t.outcome==='cancelled'&&t.promises.filter(p=>p.status==='missed').length===2&&/ended the last contract/.test(page()));
  days(1); check('the delivery already posted is called off', !offers().length&&t.promises.every(p=>p.status!=='open')&&t.promises.some(p=>p.status==='released')); const n=state.log.filter(l=>/went unflown/.test(l.msg)).length; days(400); check('…with no further penalty', state.log.filter(l=>/went unflown/.test(l.msg)).length===n);
  check('the customer is still remembered', clientRecord(ID).terms.length===1&&/Contract 1/.test(page())); }
{ while(passiveCooldownLeft(ID)>0) days(1); state.rep=500; check('they come back, and the offer is a renewal', /renewal/.test(page())&&/ready to talk/.test(state.log.map(l=>l.msg).join())); }

// a whole term left to its end
fresh(); signPassiveContract(ID);
{ let g=0; while(!term().outcome&&g++<60){ for(const o of offers()) serviceFlightDelivered(o), clientFlightSettled(o,'success',absDay(),'',o.payout), state.contractOffers=state.contractOffers.filter(x=>x!==o); days(28); }
  check('six promises over the term, all kept', term().outcome==='completed'&&term().promises.length===6&&term().promises.every(p=>p.status==='on-time')&&clientRenewal(ID).kept); }

// older saves and other contracts
fresh(); signPassiveContract(ID); { const s=JSON.parse(JSON.stringify({v:81,state})); delete s.state.clients; applyLoadedSave(s); check('a running contract from an older save gets a record', term().promises.length===1&&term().promises[0].id===offers()[0].id); }
fresh(); signPassiveContract('mil_launch'); check('a contract without a customer keeps no record', !clientRecord('mil_launch')&&!/Defense/.test(clientsHTML()));
fresh(); state.passiveContracts=[{id:ID,income:1,monthsLeft:9}]; check('a bare contract does not break the page', typeof page()==='string');
fresh(); state.completed.first_sat=false; check('no customers before the first satellite', page()==='');
fresh(); signPassiveContract(ID); check('nothing leaks into the page', !/undefined|NaN|\[object|\$-/.test(page()));
console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
