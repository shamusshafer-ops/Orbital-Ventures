// OV-C1.3. Exercise the shipped resolvers, both presenters and real save rehydration.
let pass=0,fail=0;
function check(label,ok){ if(ok) pass++; else {fail++;console.log('FAIL:',label);} }
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const realMotion=reducedMotion;
function setup(mode,policy='manual'){
  newGame('engineer');
  animEnabled=mode!=='instant';
  reducedMotion=()=>mode==='reduced';
  state.launchPolicy=policy; state.money=100; state.randomState=42;
  _gameStarted=true;
}
function finishPlayback(){
  if(animState&&!animState.pendingDecision) skipAnim();
}
function snapshot(){
  finishPlayback();
  return {day:absDay(),money:state.money,rep:state.rep,flights:state.flights,
    result:state.lastDebrief?.kind,crew:state.staff.map(s=>s.id),lost:state.crewLost,
    statuses:state.hulls.map(h=>[h.id,h.status]),receipts:state.requestReceipts,
    cursor:state.randomState,next:campaignRandom(),released:!_flightResolving&&!state.launchTxn};
}
function answer(kind,index=0){
  const tx=state.launchTxn, d=tx?.decision;
  check(kind+' is a pending command',d?.kind===kind&&d.selected==null&&_flightResolving);
  if(!d||d.kind!==kind) return;
  if(animEnabled){
    skipAnim();
    const a=animState;
    check(kind+' still needs an answer after Skip',a?.held&&a.pendingDecision&&d.selected==null);
    const panel=a.pendingDecision.buildPanel();
    panel.buttons[index].action();
  }else{
    const token=_instantCall?.token;
    check(kind+' has real buttons without playback',!animState&&modalOpen()&&
      $('modalBody').innerHTML.includes('answerInstantCall('+token+','+index+')'));
    check('Escape cannot discard '+kind,hideModal()===false&&modalOpen());
    check('answer '+kind+' once',answerInstantCall(token,index)&&!answerInstantCall(token,index));
  }
}
function launchFirst(mode,policy,seed=42){
  setup(mode,policy); state.randomState=seed;
  queueBuild(true,'build');
  while(!hangarList().length&&absDay()<200) advanceDays(1);
  const h=hangarList()[0];
  _devForceWeather=true; _devForceLiveCall=true;
  launchFromHangar(h.id,h.hullId,'fly');
  const tx=state.launchTxn;
  if(policy==='manual'){
    answer('weather'); answer('live');
    check('one weather recycle with the original hull',tx.hullId===h.hullId&&tx.receipts.weatherRecycle.applied);
  }
  const result=snapshot();
  check(policy+' settles once',result.released&&result.flights===1&&requestReceipt('fly').status==='resolved');
  return result;
}
for(const policy of ['manual','nominal','bold','cautious']){
  const reference=launchFirst('animated',policy);
  for(const mode of ['instant','reduced']) check(policy+' matches in '+mode,same(reference,launchFirst(mode,policy)));
}
// Construct the locked, in-flight side of a deferred arrival with a real
// transaction, hull and receipt, independent of the size of the first rocket.
function arrival(mode,id,kind,crewed=false,policy='manual'){
  setup(mode,policy);
  const m=missionById(id);
  if(crewed){ state.rep=100; hirePersonnel('a01'); }
  state.activeMission=id;
  const spec=queueSpecSnapshot(), hull=makeHull(spec,'rollout');
  hull.status='in-flight';
  const ctx={moonless:true/* OV-W4: no real path, it settles at once */,m,v:{...computeVehicle(),totalDv:11000},sim:null,windowQuality:1,flightExpense:1,
    routine:false,crewed,outcome:{kind,rel:.85,story:'',phases:[],subsystem:crewed?'life_support':null,failPhase:crewed?'deep':null},
    rehearsed:false,transactionId:'flight',famId:null,hullId:hull.id,crewId:crewed?'a01':null,ab:{rel:0,payoutMult:1}};
  const tx=makeLaunchTransactionRecord({id:'flight',requestId:'arrival',intentFingerprint:'fixture',source:'arrival',
    phase:'settling',missionId:id,mission:m,hullId:hull.id,spec,context:launchTransactionContextSnapshot(ctx),
    outcome:ctx.outcome,applied:{ownership:true,cash:true,stock:true,time:true,pad:true,liftoff:true,cruise:true}});
  state.requestReceipts.arrival={requestId:'arrival',kind:'launch',fingerprint:'fixture',resultId:tx.id};
  (state.activeFlights=[]).push({id:'f1',mission:id,name:m.name,launchAbs:0,arriveAbs:0,phase:'cruise',crew:crewed?1:0,
    deferred:true,ctx,txn:tx,crewId:ctx.crewId});
  state.flights=1;
  if(id==='luna_flyby') _devForceReserve=true;
  pumpFlightArrivals();
}
function reloadPending(){
  const d=state.launchTxn.decision, cursor=state.randomState, token=_instantCall?.token;
  const payload=JSON.parse(JSON.stringify({v:SAVE_VERSION,state}));
  applyLoadedSave(payload);
  check('resume '+d.kind+' without a reroll',resumeLaunchTransactionUI()&&same(d,state.launchTxn?.decision)&&state.randomState===cursor);
  if(token) check('stale command rejected after reload',!answerInstantCall(token,0));
}
function operations(mode,reload){
  // A real roll with this cursor draws an anomaly after orbital insertion.
  arrival(mode,'first_sat','success');
  if(reload) reloadPending();
  state.randomState=1;
  while(mulberry(state.randomState)()>=.25) state.randomState++;
  answer('orbit',1);
  if(reload) reloadPending();
  answer('anomaly');
  return snapshot();
}
function rescue(mode,reload){
  arrival(mode,'luna_orbit','strand',true);
  if(reload) reloadPending();
  answer('rescue');
  return snapshot();
}
function reserve(mode){
  arrival(mode,'luna_flyby','loss');
  answer('reserve');
  return snapshot();
}
for(const scenario of [operations,rescue,reserve]){
  const reference=scenario('animated',false);
  check(scenario.name+' resolves',reference.released&&reference.receipts.arrival.status==='resolved');
  for(const mode of ['instant','reduced']){
    const result=scenario(mode,mode==='instant');
    check(scenario.name+' matches in '+mode,same(result,reference));
  }
}
for(const mode of ['animated','instant','reduced']){
  setup(mode); state.year=1943;
  annualReviewTick();
  check(mode+' leaves objectives to the player',state.review.pending&&!state.review.chosen&&$('modalBody').innerHTML.includes('Annual Review'));
  chooseReviewObjectives(state.review.offered.slice(-2).map(o=>o.id));
  offerMandate();
  check(mode+' offers a mandate',modalOpen()&&$('modalBody').innerHTML.includes('acceptMandate()'));
  declineMandate();
  state.year=ERAS[7].from;
  const draw=campaignRandom;
  try{ campaignRandom=()=>0; tickCrisisTrigger(); }finally{ campaignRandom=draw; }
  check(mode+' offers crisis action',modalOpen()&&$('modalBody').innerHTML.includes('fundCrisisRemediation'));
}
// Cross New Year during a launch. An annual review must wait for the call
// and survive a change of playback mode on reload.
setup('animated');
state.month=11; state.day=28; _devForceWeather=true;
launch(true,null,'new-year');
check('January review deferred behind the weather hold',state.review?.pending&&_pendingLaunch&&!modalOpen());
animEnabled=false;
reloadPending();
_devForceLiveCall=true; _devForceOutcome='loss';
answer('weather'); answer('live');
check('January review is still actionable after settlement',state.review?.pending&&modalOpen()&&$('modalBody').innerHTML.includes('Annual Review'));
chooseReviewObjectives(state.review.offered.slice(0,2).map(o=>o.id));
check('one settled launch after the cross-mode reload',state.flights===1&&requestReceipt('new-year').status==='resolved'&&!state.review.pending);

// Seed zero is valid. Loading a v77 campaign starts a stream once.
setup('instant');
state.randomState=0;
const expected=mulberry32(0);
for(let i=0;i<12;i++) Math.random();
check('visual draws cannot shift the campaign sequence',campaignRandom()===expected()&&campaignRandom()===expected());
const legacy=JSON.parse(JSON.stringify({v:77,state}));
delete legacy.state.randomState;
applyLoadedSave(legacy);
check('v77 campaigns acquire a cursor',Number.isInteger(state.randomState));
const saved=JSON.parse(JSON.stringify({v:SAVE_VERSION,state})), next=campaignRandom();
applyLoadedSave(saved);
check('the next draw survives reload',campaignRandom()===next);
setup('instant');
const restoreChoices=installHeadlessAnswers();
try{
  _devForceWeather=true; _devForceLiveCall=true;
  launch(true,null,'robot');
  check('opted-in harness can answer manual calls',!_instantCall&&!state.launchTxn&&requestReceipt('robot')?.status==='resolved');
}finally{restoreChoices();}
reducedMotion=realMotion;
console.log(pass+'/'+(pass+fail)+' checks passed');
process.exitCode=fail?1:0;
