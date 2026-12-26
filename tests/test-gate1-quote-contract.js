// Gate 1C — one pure quote/timing authority and the locked First Flight baseline.
let g1QuotePass=0, g1QuoteFail=0;
function g1QuoteCheck(name,cond){ if(cond) g1QuotePass++; else { g1QuoteFail++; console.log('FAIL:',name); } }
function g1QuoteNear(a,b){ return Math.abs(a-b)<0.0001; }

const g1QuoteInput={prebuilt:false,trackedBuild:true,window:false,buildCost:.44,launchCost:.14,
  buildMonths:2,launchMonths:1,monthlyBurn:.12,money:3.5,nowAbsDay:0,reliability:.65};
const g1QuoteInputBefore=JSON.stringify(g1QuoteInput);
const g1QuoteA=calculateLaunchQuote(g1QuoteInput), g1QuoteB=calculateLaunchQuote(g1QuoteInput);
g1QuoteCheck('pure quote is deterministic', JSON.stringify(g1QuoteA)===JSON.stringify(g1QuoteB));
g1QuoteCheck('pure quote does not mutate its input', JSON.stringify(g1QuoteInput)===g1QuoteInputBefore);
g1QuoteCheck('quote separates build, carry, flight, reserve, and mission carry',
  ['buildCost','buildCarry','flightBurn','launchCarry','missionCarry'].every(k=>typeof g1QuoteA[k]==='number'));
g1QuoteCheck('quote separates cash due now from end-to-end runway',
  g1QuoteA.requiredAtCommit===.44&&g1QuoteA.endToEndRunway===.94);
// Re-pinned 2026-08-18: these asserted literal 30-day months (60/30/90). The Gregorian calendar
// rework made DAYS_PER_MONTH a real nominal average (~30.4368), so daysFor(2) is 61, not 60 --
// these were left failing by that epic and only surfaced now. Derived from daysFor() so they
// track the constant instead of a hardcoded month length. The DURATIONS are unchanged.
g1QuoteCheck('quote timing is whole-day deterministic',
  g1QuoteA.buildDays===daysFor(2)&&g1QuoteA.launchDays===daysFor(1)&&g1QuoteA.nominalFlightAbs===daysFor(3));
g1QuoteCheck('quote exposes modeled outcome probability without certifying it', g1QuoteA.successProbability===.65);
const g1QuoteShort=calculateLaunchQuote(Object.assign({},g1QuoteInput,{money:.40}));
g1QuoteCheck('rejection has a stable reason code and exact shortfall',
  !g1QuoteShort.canCommit&&g1QuoteShort.rejection.code==='BUILD_CASH'&&g1QuoteShort.rejection.shortfall===.04);

newGame('engineer'); state.stages[0].prop=2.4;
const g1QuoteMission=curMission(), g1QuoteVehicle=computeVehicle();
const g1QuoteOpening=launchCommitmentQuote(g1QuoteMission,g1QuoteVehicle,null,false);
g1QuoteCheck('Engineer opens with $3.50M', g1QuoteNear(state.money,3.50));
g1QuoteCheck('First Flight build commitment remains $0.45M', g1QuoteNear(g1QuoteOpening.buildCost,.45));
g1QuoteCheck('First Flight build duration remains two months', g1QuoteOpening.buildDays===daysFor(2));
g1QuoteCheck('First Flight build carry is explicitly $0.24M', g1QuoteNear(g1QuoteOpening.buildCarry,.24));
g1QuoteCheck('First Flight later flight burn remains $0.14M', g1QuoteNear(g1QuoteOpening.flightBurn,.14));
g1QuoteCheck('First Flight ready reserve remains $0.12M', g1QuoteNear(g1QuoteOpening.launchCarry,.12));
g1QuoteCheck('First Flight nominal build-through-launch duration remains three months',
  g1QuoteOpening.nominalFlightAbs-g1QuoteOpening.nominalReadyAbs===daysFor(1)&&g1QuoteOpening.nominalFlightAbs-absDay()===daysFor(3));
g1QuoteCheck('First Flight modeled reliability remains 65%', g1QuoteNear(g1QuoteOpening.successProbability,.65));
g1QuoteCheck('opening quote is additive disclosure, not a balance change',
  g1QuoteNear(g1QuoteOpening.endToEndRunway,.95)&&g1QuoteOpening.requiredAtCommit===g1QuoteOpening.buildCost);
const g1OpeningNet=missionNetEconomics(g1QuoteMission,g1QuoteVehicle);
g1QuoteCheck('stock flight separates job contribution from company cash change',
  g1OpeningNet.directCost===.59 && g1OpeningNet.contribution===1.01 && g1OpeningNet.net===.65);
state.testLevel=1;
const g1TestNet=missionNetEconomics(curMission());
g1QuoteCheck('static fire changes the standalone result to a loss',
  g1TestNet.directCost===1.19 && g1TestNet.net===-.07 && launchGoNoGo().money.runway===1.67);
state.testLevel=0;

// Same eligible satellite design with and without a rehearsal.
{
  newGame('napkin'); state.money=100; state.year=1968; state.rep=2000;
  RESEARCH.forEach(r=>state.research[r.id]=true);
  Object.keys(ENGINES).forEach(k=>state.unlocked[k]=true);
  state.activeMission='first_sat';
  state.stages=[{eng:'kerolox_le',count:4,prop:45},{eng:'kerolox_le',count:1,prop:30},{eng:'solid_scout',count:1,prop:5}];
  state.passiveContracts=[{id:'test-income',income:3,monthsLeft:12}];
  const m=curMission(), before=missionNetEconomics(m);
  state.rehearsal=true;
  const g=launchGoNoGo(), after=missionNetEconomics(m);
  g1QuoteCheck('satellite fixture is eligible and earning monthly income', g.check.ok && g.rehearsal.useful && before.monthlyNet>0);
  g1QuoteCheck('rehearsal adds the quoted expense and preparation days',
    g1QuoteNear(after.directCost-before.directCost,rehearsalCost(missionById('first_sat'))) && after.directCost===round2(g.quote.buildCost+g.quote.flightBurn) &&
    after.campaignDays-before.campaignDays===daysFor(REHEARSAL_MONTHS));
  g1QuoteCheck('positive recurring cashflow is visible and accrues over the changed duration',
    after.carryCost<before.carryCost && after.net===round2(after.contribution-after.carryCost) &&
    missionNetHTML(m).includes('Rehearsal') && missionNetHTML(m).includes(fM(-after.carryCost)));
  const order=queueBuild(true,'g1-satellite');
  while(buildQueueList().length) advanceDays(1);
  state.rehearsal=false; // a different draft must not change the committed hull
  const ready=readyHullActionView(hangarList()[0]);
  g1QuoteCheck('the ordered rehearsal follows the hull while the draft stays untouched',
    !state.rehearsal && ready.quote.rehearsalCost===rehearsalCost(missionById('first_sat')) && ready.economics.paidBuild===round2(order.cost));
  const savedWeather=rollWeather, savedResolve=resolveFlight, savedAnim=animEnabled, savedLedger=recordFlightLedger;
  // Compare the planned orbit. A discretionary raise pays an extra 5%.
  const savedEvents=rollMissionEvents;
  state.launchPolicy='cautious';
  let posted=null;
  try{
    animEnabled=false;
    rollWeather=()=>({adverse:false}); rollMissionEvents=()=>null;
    resolveFlight=()=>({kind:'success',rel:1});
    recordFlightLedger=(revenue,expense)=>{ posted={revenue,expense}; savedLedger(revenue,expense); };
    launchFromHangar(order.id,ready.record.hullId,ready.action.id);
    g1QuoteCheck('successful rehearsal settlement posts the quoted remaining flight expense and payout',
      posted && posted.expense===ready.economics.remainingCost && round2(posted.revenue)===ready.economics.payout &&
      round2(order.cost+posted.expense)===ready.economics.directCost);
  }finally{
    rollMissionEvents=savedEvents; rollWeather=savedWeather; resolveFlight=savedResolve; animEnabled=savedAnim; recordFlightLedger=savedLedger;
  }
  newGame('engineer'); state.stages[0].prop=2.4;
}
{
  const m=curMission(), arrival=absDayToParts(launchGoNoGo().quote.nominalFlightAbs);
  const due=(arrival.y-1942)*12+arrival.m;
  state.mandate={accepted:true,missionId:m.id,offeredAbs:absMonth(),deadlineAbs:due,bonus:2};
  g1QuoteCheck('mandate premium uses projected completion month', missionNetEconomics(m).mandateBonus===round2(2*(1+SCHEDULE_PRESSURE_MAX)));
  state.testLevel=1;
  g1QuoteCheck('later completion loses expired bonus', missionNetEconomics(m).mandateBonus===0);
  state.testLevel=0;
  state.completed[m.id]=true;
  g1QuoteCheck('reflight cannot earn a second first-time mandate', missionNetEconomics(m).mandateBonus===0);
  newGame('engineer'); state.stages[0].prop=2.4;
}
const g1QuoteLabel=launchButtonLabel(g1QuoteMission,g1QuoteVehicle,null);
g1QuoteCheck('primary label discloses build-now, later burn, and reserve stages',
  g1QuoteLabel.includes('$0.45M')&&g1QuoteLabel.includes('$0.14M')&&g1QuoteLabel.includes('$0.12M'));

state.money=100; queueBuild(true,'g1-ready'); while(buildQueueList().length) advanceDays(1);
const g1QuoteReady=launchCommitmentQuote(curMission(),computeVehicle(),null,true);
g1QuoteCheck('ready-hull projection removes the departing hull maintenance charge',
  g1QuoteNear(g1QuoteReady.launchCarry,.12)&&g1QuoteNear(g1QuoteReady.requiredAtFlight,.26));
g1QuoteCheck('quote calculation never writes a live launch transaction', state.launchTxn===null);

{
  const ready=readyHullActionView(hangarList()[0]);
  g1QuoteCheck('a ready hull retains paid cost in contribution but only projects remaining spend',
    ready.economics?.paidBuild===.45 && ready.economics?.directCost===.59 &&
    ready.economics?.net===1.34 && ready.economics?.campaignDays===daysFor(1));
  state.research.fleet_autonomy=true; recordPadLaunch();
  const parallel=readyHullActionView(hangarList()[0]);
  g1QuoteCheck('same-month parallel launch has no extra month of overhead',
    parallel.economics?.campaignDays===0 && parallel.economics?.carryCost===0);
}

newGame('engineer'); state.stages[0].prop=2.4; state.money=100;
const g1WindowMission=curMission(), g1WindowOriginal=g1WindowMission.window;
g1WindowMission.window=true;
state.engineStock={a4:1}; state.engineStockTested={a4:1};
state.partStock={'tank:standard':1}; state.partStockTested={'tank:standard':1};
const g1WindowVehicle=computeVehicle();
const g1WindowPreview=launchCommitmentQuote(g1WindowMission,g1WindowVehicle,null,false);
state.committedWindow={missionId:g1WindowMission.id,abs:g1WindowPreview.nominalFlightAbs,quality:1};
const g1WindowView=launchCommitmentActionView(g1WindowMission,g1WindowVehicle,null);
g1QuoteCheck('window quote snapshots prepaid stock credit and saved assembly days',
  g1WindowView.check.ok&&g1WindowView.quote.stockAdjustedBuild&&g1WindowView.quote.buildCredit>0&&
  g1WindowView.quote.buildSaveDays>0&&g1WindowView.quote.buildDays<g1WindowView.quote.listedBuildDays);
{
  const q=g1WindowView.quote, e=missionNetEconomics(g1WindowMission,g1WindowVehicle);
  g1QuoteCheck('prepaid stock lowers cash needed, not total job cost',
    e.paidBuild===round2(q.listedBuildCost-q.buildCost) && e.directCost===round2(q.listedBuildCost+q.flightBurn) &&
    e.campaignDays===q.buildDays+q.launchDays);
  state.committedWindow.abs+=15;
  const later=missionNetEconomics(g1WindowMission,g1WindowVehicle);
  g1QuoteCheck('waiting for the committed window extends the company forecast',
    later.campaignDays===e.campaignDays+15 && later.net<e.net);
  state.committedWindow.abs-=15;
}
const g1WindowAdvance=advanceDays, g1WindowWeather=rollWeather, g1WindowProceed=proceedLaunch;
let g1WindowAdvanced=-1;
advanceDays=d=>{ g1WindowAdvanced=d; }; rollWeather=()=>({adverse:false}); proceedLaunch=()=>{ _flightResolving=false; };
const g1WindowMoneyBefore=state.money, g1WindowEngineBefore=engineStockCount('a4'), g1WindowPartBefore=partStockCount('tank:standard');
const g1WindowLaunched=launch(false,null,g1WindowView.action.id);
g1QuoteCheck('window execution consumes the exact quoted cash and stock snapshot',
  g1WindowLaunched===true&&g1QuoteNear(g1WindowMoneyBefore-state.money,g1WindowView.quote.buildCost+g1WindowView.quote.flightBurn)&&
  g1WindowView.quote.stock.engines.total+g1WindowView.quote.stock.parts.total>0&&
  engineStockCount('a4')===g1WindowEngineBefore-(g1WindowView.quote.stock.engines.draw.a4||0)&&
  partStockCount('tank:standard')===g1WindowPartBefore-(g1WindowView.quote.stock.parts.draw['tank:standard']||0)); // OV-C4.4: a part worth more than the rocket's remaining price stays in the yard
g1QuoteCheck('window execution consumes the exact quoted lead-time snapshot',
  g1WindowAdvanced===g1WindowView.quote.buildDays+g1WindowView.quote.preparationDays+g1WindowView.quote.launchDays);
advanceDays=g1WindowAdvance; rollWeather=g1WindowWeather; proceedLaunch=g1WindowProceed; g1WindowMission.window=g1WindowOriginal;

// Finish the transaction from the stock-adjusted debit above. The ledger
// must not add the already purchased components back to the flight charge.
{
  const savedAnim=animEnabled, savedResolve=resolveFlight;
  try{
    animEnabled=false; resolveFlight=()=>({kind:'success',rel:1});
    const before=state.lastMonth.expenses;
    proceedLaunch(g1WindowMission,g1WindowVehicle,null,1,0,false,state.launchTxn.hullId);
    g1QuoteCheck('window settlement expenses equal the discounted cash debit',
      round2(state.lastMonth.expenses-before)===g1WindowView.quote.cashNow);
  }finally{ animEnabled=savedAnim; resolveFlight=savedResolve; }
}

// Finance projects company overhead once even when two orders share the calendar.
{
  newGame('engineer'); state.stages[0].prop=2.4; state.money=100;
  state.passiveContracts=[{id:'test-income',income:1,monthsLeft:12}];
  const start=state.money;
  const first=queueBuild(true,'g1-first'), second=queueBuild(true,'g1-second');
  const forecast=financeProjections(), recurring=liveRecurringEconomy();
  g1QuoteCheck('parallel commitments pay for both builds and apply the recurring rate once',
    buildQueueList().length===2 && forecast.horizon[0].amount===round2(start-first.cost-second.cost+6*recurring.net));
}
console.log(`${g1QuotePass}/${g1QuotePass+g1QuoteFail} checks passed`);
process.exitCode=g1QuoteFail?1:0;
