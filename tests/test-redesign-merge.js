// OV-R1 (2026-12-22): part trade-offs and station tiers, built on main, working with the redesign's ledger, families, quotes and
// saved random sequence. Each feature has its own suite; this one covers only where the two sides meet.
// Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,ok){ if(ok) pass++; else { fail++; console.log('FAIL:',name); } }
const near=(a,b,e)=>Math.abs(a-b)<(e||0.006), F='leo_station';
const toMonth=n=>{ for(let i=0;i<n;i++) advanceDays(monthLength(state.year,state.month)-(state.day||0)); };
const LAB=['can_std','power_truss','lab_mod'], DEPOT=[...LAB,'node_hub','depot_mod'], YARD=[...DEPOT,'can_std','power_truss','lab_mod'];
function station(mods){ newGame('engineer'); hideModal(); animEnabled=false; state.year=1985; state.money=5000; ['crew_orbit','luna_landing','mars_orbit'].forEach(k=>state.completed[k]=true);
  state.research.orbital_assembly=true; state.research.orbital_depot=true; foundFacility(F); const fs=facilityState(F); fs.built=true; fs.supply=8; fs.moduleList=mods.slice(); fs.modules=mods.length; return fs; }
const atTier=(t,f)=>{ const keep=stationTierFor; stationTierFor=()=>t; try{ return f(); } finally{ stationTierFor=keep; } };

// ---------- Orbital Depot and the books ----------
{ station(DEPOT); state.depot=50; const site=()=>fixedMonthlyCosts().parts.siteops, d2=atTier(2,site), d3=site();
  check('the Finance forecast drops the propellant holding cost at the Depot tier', near(d2-d3,EMPIRE_DEPOT_OPEX*50,0.011));
  check('…by the same amount as the monthly figure in the top bar', near(atTier(2,()=>liveRecurringEconomy().expenses)-liveRecurringEconomy().expenses,d2-d3,0.011));
  startLedger(); toMonth(1); const r=state.ledger.months[0];
  check('a month with a tiered station leaves no unexplained cash', near(r.flows.other||0,0,0.02)&&near(r.open+ledgerSum(r.flows)-r.close,0,0.02)); }

// ---------- Orbital Shipyard and an order ----------
{ station(YARD); state.activeMission='mars_orbit'; const m=curMission(), cost=t=>atTier(t,()=>launchCommitmentQuote(m,computeVehicle(),simulateMission(m)).buildCost);
  const a=cost(3), b=cost(4); check('the quote the player is shown carries the shipyard discount', a>0&&near(b,a*0.9,0.011)); }

// ---------- advanced parts, families and the odds shown ----------
newGame('engineer'); hideModal(); animEnabled=false; state.money=500; state.activeMission='first_flight'; state.stages=[{eng:'a4',count:1,prop:9}];
{ const fam=saveAsFamily(); check('the stock rocket is its own family', activeFamily()===fam);
  state.parts={tank:'alli',avionics:'basic',fairing:'standard'}; const fit=familyFit(fam,state,curMission());
  check('new tank material is a derivative, so the old record does not vouch for it', fit.relation==='derivative'&&!activeFamily()); }
{ const m=curMission(), odds=()=>effectiveReliability(m,computeVehicle(),null,false), alli=odds(), rng=state.randomState;
  state.parts=defaultParts(); const std=odds(); state.parts.tank='alli';
  check('an unproven tank lowers the odds', alli<std-1e-4);
  partOptions('tank',m); partOptions('avionics',m); launchGoNoGo(); unprovenParts();
  check('previewing parts never uses the campaign random sequence', state.randomState===rng);
  const pct=Math.round(alli*100)+'%', plain=h=>String(h).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  check('that differs from the company process figure, so a screen showing the wrong one is caught', pct!==Math.round(computeVehicle().reliability*100)+'%');
  check('the go/no-go block shows those odds', plain(goNoGoHTML(launchGoNoGo())).includes(pct));
  check('…and so does the job card', near(jobView(m).odds,alli,1e-9));
  renderReadout(); check('…and the bench readout', plain($('readoutCard').innerHTML).includes('Reliability '+pct));
  check('…and the flight plan', plannerSteps().find(s=>s.key==='reliability').detail.startsWith(pct));
  check('…and the design comparison', (()=>{ const m=curMission(), o=k=>{ const d=designByKey(k); return designFigures(d,m,designStanding(vehicleFamilies()[0],d,m)).odds; }; return near(o('bench'),alli,1e-9)&&vehicleFamilies().every(f=>near(o(f.id+':1'),std,1e-9)||f.flights>0); })()&&state.parts.tank==='alli');
  { state.stages[0].prop=0.6; const p=autoSizePlan(m); state.stages[0].prop=9; check('…and the resize preview', p.ok&&p.relBefore<computeVehicle().reliability-1e-4&&p.rel<computeVehicle().reliability-1e-4); } }

// ---------- a flight credits the part once, and a reload keeps it ----------
{ queueBuild(true,'merge'); for(let i=0;i<600&&!hangarList().length;i++) advanceDays(1); const h=hangarList()[0], n0=state.flights||0;
  for(let t=0;t<80&&(state.flights||0)===n0;t++){ _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'merge-'+t); if((state.flights||0)===n0) advanceDays(5); }
  check('the flight settled and qualified the tank once', (state.flights||0)===n0+1&&state.partHeritage['tank:alli']===1);
  const rng=state.randomState, saved=JSON.parse(JSON.stringify({v:SAVE_VERSION,state})); newGame('engineer'); applyLoadedSave(saved);
  check('a reload keeps the qualification and the random sequence', state.partHeritage['tank:alli']===1&&state.randomState===rng);
  check('…and does not credit it again', (advanceDays(1),state.partHeritage['tank:alli']===1));
  // main called this format v78 for one day; the redesign's v78 to v82 fields are absent from it
  const old=JSON.parse(JSON.stringify(saved)); old.v=78; ['ledger','clients','randomState'].forEach(k=>delete old.state[k]); newGame('engineer'); applyLoadedSave(old);
  check('a save from the last main build still opens with its qualification', state.partHeritage['tank:alli']===1&&!!state.ledger.cur&&Number.isInteger(state.randomState));
  check('the merged format has its own number', SAVE_VERSION>=83); }
console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
