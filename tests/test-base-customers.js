// Eval follow-up #2 (2026-11-26) — base customers beyond the Moon: Mars cargo + crew exchange on the shared transfer
// window, Callisto / Titan cargo. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const near=(a,b,e)=>Math.abs(a-b)<(e||1e-9);
const arch=k=>CONTRACT_ARCHETYPES.find(a=>a.kind===k);
const _r0=campaignRandom; let _a=777; const seeded=()=>{ _a=(_a+0x6D2B79F5)|0; let t=Math.imul(_a^_a>>>15,1|_a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
campaignRandom=seeded;
const restorePlayerChoices=installHeadlessAnswers();
function setupBases(mods){
  newGame('engineer'); animEnabled=false; state.money=5000; RESEARCH.forEach(r=>state.research[r.id]=true);
  FACILITY_DEFS.forEach(f=>state.completed[f.reqMission]=true);
  const FS=['mars_base','callisto_base','titan_base']; FS.forEach(F=>foundFacility(F));
  state.year=1985; state.month=0;
  FS.forEach(F=>{ state.facilities[F]=Object.assign(state.facilities[F]||{},{built:true,supply:999,starvedMonths:0,crewManaged:false,mothballed:false,moduleList:['can_std'].concat(mods||[]),modules:1+(mods||[]).length}); });
}

// ---------- gating: a Research Base (tier 2) draws customers ----------
setupBases([]);
check('an Outpost (tier 1) draws none', baseTier('mars_base')===1 && !arch('mars_cargo').req(state) && !arch('mars_crew').req(state) && !arch('callisto_cargo').req(state) && !arch('titan_cargo').req(state));
check('…and its odds are zero', baseCustomerChance('mars_base')===0);
setupBases(['hab_dome','lab_mod']);
check('a Research Base on Mars opens Mars cargo and crew exchange', baseTier('mars_base')===2 && arch('mars_cargo').req(state) && arch('mars_crew').req(state));
check('Callisto and Titan open cargo', arch('callisto_cargo').req(state) && arch('titan_cargo').req(state));
check('the outer worlds have no crew exchange (owner: cargo only)', !CONTRACT_ARCHETYPES.some(a=>a.lane==='base'&&/callisto|titan/.test(a.facility)&&a.kind.includes('crew')));
check('the Moon keeps its board contracts (not on the lane)', !arch('base_crew').lane && !arch('base_cargo').lane);
check('tier-2 odds 15%/month', near(baseCustomerChance('mars_base'),0.15));
state.facilities.mars_base.mothballed=true; check('a mothballed base has no customers', baseCustomerChance('mars_base')===0); state.facilities.mars_base.mothballed=false;
state.facilities.mars_base.supply=0; check('a starved base has no customers', baseCustomerChance('mars_base')===0); state.facilities.mars_base.supply=999;
setupBases(['hab_dome','lab_mod','isru_plant','reactor_pad','greenhouse','hab_dome','rover_garage']);
check('odds rise 5% per tier ('+baseTier('mars_base')+')', baseTier('mars_base')>=3 && near(baseCustomerChance('mars_base'),0.05+0.05*baseTier('mars_base')));
check('pay grows 10% per tier above Research Base', near(baseCustomerTierMult('mars_base'),1+0.1*(baseTier('mars_base')-2)));

// ---------- the offers ----------
setupBases(['hab_dome','lab_mod']);
const e=eraIndex(currentEra()), mc=arch('mars_cargo').build(e), mx=arch('mars_crew').build(e), cc=arch('callisto_cargo').build(e), tc=arch('titan_cargo').build(e);
check('Mars offers ride the transfer window; the outer ones do not', mc.window && mx.window && !cc.window && !tc.window);
check('Mars cargo: uncrewed, one way to Mars orbit, 3–6 t, cruise = the logistics transit', mc.crew===0 && mc.payload>=3 && mc.payload<=6 && mc.days===LOGI_TRANSIT_DAYS.mars && mc.profile.length===3 && mc.body==='mars');
check('Mars crew exchange: two crew, round trip', mx.crew===2 && mx.profile.some(l=>/Trans-Earth/.test(l.name)) && mx.days===950);
check('the crew exchange out-pays re-flying Mars Orbit (40%)', mx.payout > 0.4*missionById('mars_orbit').payout);
check('…but stays below its first flight', mx.payout < missionById('mars_orbit').payout);
check('outer cargo cruises as long as resupply does, to the right world', cc.days===LOGI_TRANSIT_DAYS.callisto && tc.days===LOGI_TRANSIT_DAYS.titan && cc.body==='callisto' && tc.body==='titan');
check('every flight is deferred (a live cruise)', [mc,mx,cc,tc].every(o=>o.days>=DEFER_CRUISE_DAYS));

// ---------- the lane: dealt beside the board ----------
{ setupBases(['hab_dome','lab_mod']); const seen={}; let board=0, maxOpen=0;
  for(let i=0;i<300;i++){ state.contractOffers=state.contractOffers.filter(o=>o.customer); tickContractOffers();
    (state.contractOffers||[]).forEach(o=>{ if(o.customer) seen[o.customer]=1; else if(/Mars Base|Callisto Outpost|Titan Station/.test(o.name)) board++; });
    maxOpen=Math.max(maxOpen, state.contractOffers.filter(o=>o.customer==='mars_cargo').length);
    if(i%7===0) state.contractOffers=state.contractOffers.filter(o=>!o.customer); }
  check('the lane deals all four kinds', seen.mars_cargo && seen.mars_crew && seen.callisto_cargo && seen.titan_cargo);
  check('the shared board never deals them', board===0);
  check('at most one open offer per kind', maxOpen===1); }

// ---------- Mars offers and the single committed window ----------
{ setupBases(['hab_dome','lab_mod']); state.contractOffers=[];
  let o=null; for(let i=0;i<200&&!o;i++){ tickOutpostCustomers(); o=state.contractOffers.find(x=>x.customer==='mars_cargo'); }
  const ws=windowsFor(o.id), first=ws.find(w=>w.abs>absDay()+180);
  check('a Mars offer stays open through the first window at least 6 months out', o.expiresAbs>=absMonth()+Math.ceil((first.abs-absDay())/DAYS_PER_MONTH));
  { const orbit=windowsFor('mars_orbit'); check('its windows fall in the same openings as Mars Orbit', ws.length===4&&ws.every(w=>orbit.some(o=>Math.abs(o.abs-w.abs)<150)||w.abs<orbit[0].abs)&&ws.every(w=>!w.trip.back)); }
  commitWindow(o.id, ws.indexOf(first)+1<ws.length?ws.indexOf(first)+1:ws.indexOf(first));
  check('you can commit the one window to it', state.committedWindow && state.committedWindow.missionId===o.id);
  check('the commitment log names the offer', (state.log||[]).some(x=>(x.msg||'').includes('Mars Base Science Cargo: leaving')));
  check('a committed offer is referenced', contractOfferReferenced(o.id));
  const exp=o.expiresAbs; state.month+=1; while(absMonth()<=exp+1){ state.month++; if(state.month>11){ state.month=0; state.year++; } }
  tickContractOffers();
  check('a committed offer outlives its expiry', state.contractOffers.some(x=>x.id===o.id));
  state.committedWindow=null; tickContractOffers();
  check('once uncommitted, a lapsed offer closes', !state.contractOffers.some(x=>x.id===o.id));
  tickContractOffers();
  check('…and its window cache is dropped', !state.windows[o.id]); }

// ---------- end to end: a Mars cargo pays on arrival ----------
{ setupBases(['hab_dome','lab_mod']); state.money=1000;
  const o=Object.assign({id:'pc_e2e_mars', proc:true, customer:'mars_cargo', expiresAbs:absMonth()+30}, arch('mars_cargo').build(eraIndex(currentEra())));
  state.contractOffers=[o];
  const launchAbs=absDay();
  const rec={ id:'flt_e2e_mc', mission:o.id, name:o.name, launchAbs, arriveAbs:launchAbs+o.days, phase:'cruise', crew:0,
    deferred:true, ctx:{m:o, v:computeVehicle(), sim:null, windowQuality:1, flightExpense:1, routine:false, crewed:false,
      outcome:{kind:'success', rel:0.9, story:'', failPhase:null}, rehearsed:false, famId:null, crewId:null, ab:{rel:0,payoutMult:1}} };
  (state.activeFlights=state.activeFlights||[]).push(rec);
  const m0=state.money; let got=null; const _f=finalizeLaunch; finalizeLaunch=function(ctx){ const a=state.money; const r=_f.apply(this,arguments); if(ctx&&ctx.m&&ctx.m.id===o.id) got=state.money-a; return r; };
  for(let i=0;i<9;i++){ _pendingLive=_pendingReserve=_pendingOps=_pendingRescue=_pendingSetback=_pendingLogiMishap=_pendingLaunch=_pendingRivalDisaster=null; advance(1); hideModal(); }
  _pendingLive=_pendingReserve=_pendingOps=_pendingRescue=_pendingSetback=_pendingLogiMishap=_pendingLaunch=_pendingRivalDisaster=null; pumpFlightArrivals();
  finalizeLaunch=_f; restorePlayerChoices();
  check('the cargo flight resolves on arrival', !(state.activeFlights||[]).some(f=>f&&f.id==='flt_e2e_mc'));
  check('…and pays the contract', got!=null && got>=o.payout*0.8); }

campaignRandom=_r0;
console.log(`base-customers: ${pass}/${pass+fail}`);
if(fail) process.exitCode=1;
