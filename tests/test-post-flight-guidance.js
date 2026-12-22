// OV-C1.2 — use real commitments and settlement. Control weather and outcome only.
let pass=0,fail=0,seq=0;
function check(name,ok){ if(ok) pass++; else { fail++; console.log('FAIL:',name); } }
_gameStarted=true; animEnabled=false;
rollWeather=()=>({adverse:false});
const step=()=>onboardingSteps().find(x=>x.current);
function fly(kind,diff='engineer'){
  newGame(diff); setTab('bench');
  queueBuild(true,'build-'+(++seq));
  for(let i=0;!hangarList().length&&i<150;i++) advanceDays(1);
  const h=hangarList()[0];
  _devForceOutcome=kind;
  launchFromHangar(h.id,h.hullId,'fly-'+seq);
  return state.lastDebrief;
}
let d=fly('loss'), inv=investigationById(d.invId);
check('a loss leads to an actionable review instead of R&D',step()?.show==='inspect'&&!/Put the payout/.test(coachHTML()));
check('learning credit, final odds and uncertainty are distinct',/4 points/.test(coachHTML())&&/estimate/i.test(coachHTML())&&coachHTML().includes(Math.round(launchGoNoGo().odds.success*100)+'%'));
check('inspection leaves the quoted retry and its own overhead',coachHTML().includes(fM(invProgramQuote(inv,'inspect').cost))&&coachHTML().includes(fM(launchGoNoGo().money.runway)));
dismissCoach();
check('dismissing coach leaves a recovery action on the compact card',!coachHTML()&&/Review inspection/.test(lastFlightCardHTML()));
restartCoach();
state.money=1.20;
check('declines inspection if delay would consume the retry',step()?.show==='retry' && !/Review inspection/.test(lastFlightCardHTML()));
state.money=.30;
check('underfunded flight shows the shortfall rather than an unaffordable commitment',step()?.show==='funds' && coachHTML().includes(fM(launchGoNoGo().money.runway-.30)) && coachHTML().includes(esc("setTab('finance')")));
state.money=10;
state.flaws.propulsion=true;
startInvestigationProgram(inv.id,'inspect');
check('pending investigation gives a date and an advance action',step()?.show==='wait'&&coachHTML().includes(dayToDate(inv.program.doneAbs)));
advanceDays(inv.program.doneAbs-absDay());
check('confirmed flaw changes recommendation',step()?.show==='redesign'&&/confirmed/i.test(coachHTML()));
startInvestigationProgram(inv.id,'redesign'); advanceDays(inv.program.doneAbs-absDay());
check('completed work returns to a retry',step()?.show==='retry');
queueBuild(true,'replacement');
check('replacement in production takes priority over duplicate order',step()?.show==='wait');
for(let i=0;!hangarList().length&&i<150;i++) advanceDays(1);
check('ready replacement quotes only remaining expense',step()?.show==='fly'&&coachHTML().includes(fM(launchGoNoGo().money.runway)));
d=fly('partial','napkin');
check('partial states actual proceeds and outstanding objective even when research is affordable',
  /partial/i.test(coachHTML())&&coachHTML().includes(fM(d.revenue))&&lastFlightCardHTML().includes(fM(d.revenue))&&!/Put the payout/.test(coachHTML()));
check('partial earns no new early loss credit',!earlyLessonRel()&&!/4 points/.test(coachHTML()));
state.lastDebrief.revenue=0;
check('zero recovery never implies a payout',!/(Put the payout|received|earned)/i.test(coachHTML()));
d=fly('success');
check('success offers research with actual receipt',step()?.show==='research'&&coachHTML().includes(fM(d.revenue)));
dismissCoach();
check('the first success has a next action with the guide closed',/Review Sounding Rocket/.test(lastFlightCardHTML()));
state.money=.1;
check('an unfunded follow-up explains the gap on the card',/Review finances/.test(lastFlightCardHTML()));
restartCoach();
check('an unfunded follow-up keeps the finances action on the guide',step()?.show==='funds');
d=fly('loss');
state.money=-.25; state.bailouts=2; evaluateTerminalAfterTransaction();
const terms=reorganizationOfferHTML(state.insolvency);
check('insolvency belongs to recovery, not the ordinary coach or card',!coachHTML()&&!lastFlightCardHTML()&&/Review reorganization terms/.test(terms)&&!/chooseBridgeLoan/.test(terms));
check('insolvency explains the deficit',terms.includes('$0.25M'));
// An uncommitted test can make an otherwise affordable flight too expensive.
d=fly('loss'); state.money=1.60;
check('flight test recommendation reserves preparation overhead too',
  !debriefNextMoves(d).some(x=>x.action.startsWith('setTestLevel')));
state.testLevel=1;
check('underfunded test can be reconsidered without changing the design',
  step()?.show==='options'&&state.testLevel===1);
state.testLevel=0;
const before=state.money;
// Skip the 150 ms viewport fade in the synchronous harness.
const originalQuery=document.querySelector;
try{
  document.querySelector=sel=>sel==='.viewport'?null:originalQuery.call(document,sel);
  eval(step().plan.action);
}finally{ document.querySelector=originalQuery; }
check('reviewing an inspection never spends money or starts a program',
  state.tab==='bench'&&state.money===before&&!investigationById(d.invId).program);
const save=JSON.stringify({v:SAVE_VERSION,state});
newGame('engineer'); applyLoadedSave(JSON.parse(save)); _gameStarted=true;
check('reload reconstructs the same advice from the settled flight',step()?.show==='inspect');
state.research.test_program=true;
check('pre-existing research still gets the same recovery plan in Basic',
  coachMode()==='next'&&coachNextAction().show==='inspect');

// A smaller, paid hull provides an alternative to a retry that is out of reach.
newGame('engineer'); state.money=20; state.rep=30;
queueBuild(true,'earned-hull');
for(let i=0;!hangarList().length&&i<150;i++) advanceDays(1);
state.activeMission='high_alt'; state.money=.60;
state.lastDebrief={name:'High-Altitude Science',missionId:'high_alt',kind:'loss',success:false,revenue:0};
const earn=postFlightPlan(state.lastDebrief);
check('a smaller, affordable job is named without changing the selected mission',
  earn?.show==='earn' && /First Flight/.test(earn.title)&&state.activeMission==='high_alt');
if(earn?.show==='earn') eval(earn.action);
check('selecting a different job stops retry advice',state.activeMission==='first_flight'&&!postFlightPlan(state.lastDebrief));

// Exercise an actual hold, then recycle the exact vehicle without a second build.
newGame('engineer'); animEnabled=true; state.launchPolicy='manual'; setTab('bench');
rollWeather=()=>({adverse:true,label:'Wind',penalty:.08,clear:1});
queueBuild(true,'weather-build');
for(let i=0;!hangarList().length&&i<150;i++) advanceDays(1);
const h=hangarList()[0];
_devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'hold');
const tx=state.launchTxn;
check('weather hold keeps the assignment and points to the pending call',
  tx.hullId===h.hullId && !state.flights && /Weather hold/.test(coachHTML()) && !/Put the payout/.test(coachHTML()));
scrubLaunch(tx.id,tx.decision.revision);
check('weather recycle retains the original hull and produces just one flight',
  tx.hullId===h.hullId && tx.receipts.weatherRecycle?.applied && state.flights===1 && !buildQueueList().length);
console.log(pass+'/'+(pass+fail)+' checks passed');
process.exitCode=fail?1:0;
