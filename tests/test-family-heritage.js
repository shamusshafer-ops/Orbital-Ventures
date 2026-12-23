// OV-C1.4. Family benefits follow the hardware: comparison, registration, commitment freeze, settlement and reload.
let pass=0,fail=0;
function check(label,ok){ if(ok) pass++; else {fail++;console.log('FAIL:',label);} }
const clone=x=>JSON.parse(JSON.stringify(x));
const rel=()=>effectiveReliability(curMission(),computeVehicle(),null,false);
const card=()=>{ renderVehicleFamilies(); return $('vehicleFamilyCard').innerHTML; };
function setup(){
  newGame('engineer'); _gameStarted=true; animEnabled=false; state.money=500; state.randomState=42; state.launchPolicy='nominal';
  state.stages=[{eng:'a4',count:1,prop:4.0}];
}
// a proven family on a two-ton-class single stage rocket
function proven(successes=6){ setup(); const f=saveAsFamily(); f.flights=successes; f.successes=successes; return f; }
function rollOut(){ const m=curMission(); for(let i=0;i<400&&!hangarFor(m).length;i++) advanceDays(1); return hangarFor(m)[0]; }
function launchHull(rec,kind='success'){
  const before=state.flights; _devForceOutcome=kind;
  launchFromHangar(rec.id,rec.hullId,'fly-'+rec.id);
  return state.flights===before+1&&!state.launchTxn;
}
function fly(kind){ if(!queueBuild(true,'fam-'+kind)) return null; const rec=rollOut(); return {rec,flew:launchHull(rec,kind)}; }

// ---------- unchanged hardware, names and livery ----------
{
  const f=proven();
  check('unchanged design flies as its family',activeFamily()===f);
  const withFam=rel(), cost=computeVehicle().buildCost; state.activeVehicle=null;
  check('full heritage and build discount apply',withFam>rel()&&cost<computeVehicle().buildCost);
  state.activeVehicle=f.id;
  f.name='Kestrel'; state.livery={body:'#fff',accent:'#000',nose:'ogive',name:'Shiny'};
  check('a rename and new livery change nothing',familyFit(f,state,curMission()).relation==='same'&&rel()===withFam);
  check('a rename and new livery earn no maiden premium',!maidenEligible(curMission()));
  state.boosters={eng:'a4',count:0,prop:9}; state.transfer={eng:'a4',prop:99}; state.eclss='closed'; state.powerSource='rtg';
  check('hardware this mission does not carry is ignored',familyFit(f,state,curMission()).relation==='same');
}

// ---------- duplicate registration ----------
{
  const f=proven(3); f.losses=2; f.flights=5;
  check('registering the same hardware returns the same record',saveAsFamily()===f&&state.vehicles.length===1);
  state.activeVehicle=null;
  check('even with no family selected',saveAsFamily()===f&&state.activeVehicle===f.id&&state.vehicles.length===1);
  retireFamily(f.id);
  check('retirement keeps the record',state.vehicles.length===0&&familyById(f.id)===f&&!state.activeVehicle&&/Retired: OV-1/.test(card()));
  check('retired names are not reused',nextFamilyName()==='OV-2');
  check('retire and re-register cannot erase losses',saveAsFamily()===f&&f.losses===2&&state.vehicles.length===1&&state.retiredVehicles.length===0);
}

// ---------- tank adjustment ----------
{
  const f=proven(), full=rel();
  state.stages[0].prop=4.6;
  check('+15% tank is within the qualified range',familyFit(f,state,curMission()).relation==='minor'&&activeFamily()===f);
  check('the card says what changed',/Within OV-1/.test(card())&&/4\.0 → 4\.6 t/.test(card()));
  state.stages[0].prop=3.4;
  check('−15% too',activeFamily()===f);
  state.stages[0].prop=5.29;
  check('small steps cannot walk away from the registered tank',activeFamily()===null);
  check('an outsized stretch is a derivative',familyFit(f,state,curMission()).relation==='derivative');
  check('it gets no heritage',(()=>{const a=rel();state.activeVehicle=null;const b=rel();state.activeVehicle=f.id;return a===b;})());
  check('the card stops showing benefits that do not apply',/\+0\.0%/.test(card())&&!/\+12\.0%<\/div>/.test(card().split('Fleet lineages')[0]));
  check('the card offers named inherited evidence',/no longer OV-1/.test(card())&&/carry over 2 flights/.test(card())&&/core stage/.test(card()));
  const d=saveAsFamily();
  check('registering carries 40% of the experience',d.parentId===f.id&&d.inherited===2&&familyRelBonus(d)<familyRelBonus(f));
  state.flownArchs={[designArchKey(f.config)]:true};
  check('a stretch is not a new vehicle: no maiden premium',!maidenEligible(curMission()));
}

// ---------- added stage, unrelated design ----------
{
  const f=proven();
  state.flownArchs={[designArchKey(f.config)]:true};
  state.stages.push({eng:'a4',count:1,prop:1});
  const fit=familyFit(f,state,curMission());
  check('an added stage is a derivative',fit.relation==='derivative'&&fit.major.includes('Stage 2 added'));
  check('no maiden premium under the old name',!maidenEligible(curMission())&&!missionNetEconomics(curMission()).maiden);
  const d=saveAsFamily();
  check('registered, the new vehicle qualifies once',d.inherited===2&&maidenEligible(curMission())&&missionNetEconomics(curMission()).maiden);
  loadFamily(f.id);
  check('loading restores the registered hardware',state.stages.length===1&&activeFamily()===f);
  const other=Object.keys(ENGINES).find(e=>e!=='a4'&&!ENGINES[e].solid);
  state.stages=[{eng:other,count:3,prop:40}];
  check('a different core stage is unrelated',familyFit(f,state,curMission()).relation==='unrelated'&&!activeFamily()&&/nothing carries over/.test(card()));
  const u=saveAsFamily();
  check('it inherits nothing',!u.parentId&&u.inherited===0);
}

// ---------- structure, strap-ons, recovery and crew ----------
{
  const f=proven(), base=clone({parts:state.parts,boosters:state.boosters});
  const relation=()=>familyFit(f,state,curMission()).relation;
  state.parts.tank='steel'; check('tank material needs qualification',relation()==='derivative'); state.parts=clone(base.parts);
  state.parts.avionics='triple'; check('avionics need qualification',relation()==='derivative');
  state.flownArchs={[designArchKey(f.config)]:true};
  saveAsFamily(); check('a fit-out swap cannot earn a maiden premium',!maidenEligible(curMission()));
  loadFamily(f.id); check('loading restores structure',state.parts.avionics==='basic');
  state.parts.fairing='heavy'; check('fairing choice stays in range',relation()==='minor'); state.parts=clone(base.parts);
  state.boosters={eng:'a4',count:2,prop:2}; check('strap-ons need qualification',relation()==='derivative');
  const d=saveAsFamily(); loadFamily(f.id); loadFamily(d.id);
  check('a family remembers its strap-ons',state.boosters.count===2); loadFamily(f.id);
  check('and drops another family’s',state.boosters.count===0);
  state.recovery=true; check('recovery needs qualification',relation()==='derivative'); state.recovery=false;
  const crewed=Object.assign({},curMission(),{crew:1});
  check('crew systems need qualification',familyFit(f,state,crewed).relation==='derivative');
  const deep=MISSIONS.find(m=>m.profile&&!m.crew&&m.modules.includes('transfer'));
  check('an in-space stage needs qualification',familyFit(f,state,deep).major.includes('Transfer stage added'));
  state.stages[0].prop=8; const bench=JSON.stringify(queueSpecSnapshot());
  revisionCompareHTML(); revisionCompareHTML(f); check('comparing designs leaves the bench alone',JSON.stringify(queueSpecSnapshot())===bench);
}

// ---------- commitment freezes the hardware; the premium is paid once ----------
{
  setup(); check('a company’s very first rocket earns no new-design premium',(saveAsFamily(),!missionNetEconomics(curMission()).maiden));
  setup(); state.flownArchs={earlier:true}; const f=saveAsFamily(), m=curMission(), quoted=missionNetEconomics(m);
  check('first flight of a new design is quoted with the premium',quoted.maiden);
  const order=queueBuild(true,'freeze');
  check('the order is recorded as the family',order.familyId===f.id);
  state.stages.push({eng:'a4',count:2,prop:9}); // redesign the draft after paying
  const rec=rollOut(), hull=hullById(rec.hullId);
  check('the hull keeps the family it was ordered as',hull.familyId===f.id&&readyHullActionView(rec).economics.maiden);
  const payload=clone({v:SAVE_VERSION,ts:1,state}); applyLoadedSave(payload);
  check('reload keeps registration, configuration and hull',familyById(f.id).config.stages.length===1&&hullById(rec.hullId).familyId===f.id&&!activeFamily());
  const view=readyHullActionView(hangarList()[0]);
  check('the hull flies',launchHull(hangarList()[0]));
  check('settlement pays the quoted premium',Math.abs(state.lastDebrief.revenue-view.economics.payout)<0.02);
  const fam=familyById(f.id);
  check('the flight is credited to the family that flew',fam.flights===1&&fam.successes===1);
  check('the maiden flight is on record',(state.annals||[]).some(a=>/maiden flight/.test(a.msg)));
  check('the architecture is used up',state.flownArchs[designArchKey(f.config)]===true);
  loadFamily(f.id); state.activeVehicle=null; state.stages[0].prop=4.2; const again=saveAsFamily();
  check('a near copy under a new name earns nothing',again!==fam&&!maidenEligible(curMission())&&!missionNetEconomics(curMission()).maiden);
}

// ---------- flights outside the range are nobody's record ----------
for(const kind of ['success','loss']){
  const f=proven(4); state.stages.push({eng:'a4',count:1,prop:1});
  const r=fly(kind);
  check(kind+': an off-range design flies untracked',!!r&&r.flew&&hullById(r.rec.hullId).familyId===null&&f.flights===4&&f.losses===0);
  check(kind+': and still uses up its novelty',Object.keys(state.flownArchs).length===1);
  saveAsFamily(); check(kind+': registering it afterwards earns no premium',!maidenEligible(curMission()));
}
{
  setup(); const m=curMission(); // an untracked rocket flies while a family is selected on the bench
  const o=queueBuild(true,'oneoff'); const f=saveAsFamily();
  launchHull(rollOut());
  check('a one-off is never credited to the family on the bench',state.flights===1&&f.flights===0);
}
console.log(`${pass}/${pass+fail} checks passed`);
process.exitCode=fail?1:0;
