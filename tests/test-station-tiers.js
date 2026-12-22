// Eval follow-up #6 (2026-12-22) — station tiers: Outpost → Orbital Laboratory → Orbital Depot → Orbital Shipyard, derived from
// the docked modules. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const near=(a,b,e)=>Math.abs(a-b)<(e||1e-9), F='leo_station';
function setup(mods){ newGame('engineer'); state.year=1985; state.money=5000; ['crew_orbit','luna_landing','mars_orbit'].forEach(k=>state.completed[k]=true); state.research.orbital_assembly=true; state.research.orbital_depot=true;
  foundFacility(F); const fs=facilityState(F); fs.built=true; fs.supply=8; set(mods); return fs; }
function set(mods){ const fs=facilityState(F); fs.moduleList=mods.slice(); fs.modules=mods.length; }
const LAB=['can_std','power_truss','lab_mod'], DEPOT=[...LAB,'node_hub','depot_mod'], YARD=[...DEPOT,'can_std','power_truss','lab_mod'];
const def=()=>facilityById(F), tier=()=>stationTierFor(def(),facilityState(F));

// ---------- the ladder ----------
setup(['can_std']); check('a fresh station is an Outpost', tier()===1);
set(['can_std','lab_mod']); check('a lab without the power to run it is not a Laboratory', tier()===1);
set(LAB); check('lab, power and berths → Orbital Laboratory', tier()===2);
set([...LAB,'power_truss','lab_mod']); check('labs beyond the crew berths lose it', tier()===1);
set(DEPOT); check('depot module and truss → Orbital Depot', tier()===3);
set(YARD.slice(0,7)); check('seven modules is not a Shipyard', tier()===3);
set(YARD); check('eight modules, a node and six berths → Orbital Shipyard', tier()===4);
delete state.research.orbital_assembly; check('a Shipyard needs Orbital Assembly research', tier()===3); state.research.orbital_assembly=true;
set(YARD.map(x=>x==='depot_mod'?'greenhouse':x)); check('rungs cannot be skipped', tier()===2);
check('a surface base keeps its own ladder', stationTierFor(facilityById('lunar_base'),{moduleList:LAB})===0);
{ const fs=setup(YARD); stationOps(fs).crewManaged=true; check('a crew-rotation gap does not cost the tier', facilityCrew(fs).cap===0 && tier()===4); }

// ---------- what each tier does ----------
{ setup(LAB); const with_=facilityProduction(def(),facilityState(F)).sci, keep=stationTierFor; stationTierFor=()=>1; const without=facilityProduction(def(),facilityState(F)).sci; stationTierFor=keep;
  check('Laboratory: science ×1.25', near(with_,without*1.25,0.02)); }
{ setup(DEPOT); state.depot=50; const keep=stationTierFor, o3=empireOpex(), r3=resupplyCostFull(F); stationTierFor=()=>2; const o2=empireOpex(), r2=resupplyCostFull(F); stationTierFor=keep;
  check('Depot: propellant holding is free', near(o2-o3,EMPIRE_DEPOT_OPEX*50,0.011)); check('Depot: resupply ×0.75', near(r3,r2*0.75,0.011)); }
{ setup(YARD); state.activeMission='mars_orbit'; const m=curMission(), keep=stationTierFor; const at=t=>{ stationTierFor=()=>t; const o={cost:computeVehicle().buildCost, mo:buildMonths(m), dock:assemblyDockPenalty(m)}; stationTierFor=keep; return o; };
  const a=at(3), b=at(4); check('Shipyard: deep-space vehicles build 10% cheaper', near(b.cost,a.cost*0.9,1e-6)); check('…with no change to a direct build\'s time', a.mo===b.mo);
  state.assembleOrbit=true; const n=assemblyFlights(m), c=at(3), d=at(4);
  check('…assembly adds no build months', n>0 && near(c.mo-d.mo,n)); check('…and half the docking risk', near(1-d.dock,(1-c.dock)/2,1e-3) && d.dock>c.dock);
  check('…shown in the cost breakdown', buildCostBreakdown(m).rows.some(r=>/Orbital Shipyard/.test(r.label))); state.assembleOrbit=false;
  state.activeMission='first_sat'; const e=at(3), f=at(4); check('a LEO launcher gets no shipyard discount', near(e.cost,f.cost)); }
{ const fs=setup(YARD); check('in service it offers its tier', stationServiceTier()===4); fs.supply=0; check('a starved station offers nothing', stationServiceTier()===0); fs.supply=8; fs.mothballed=true; check('nor a mothballed one', stationServiceTier()===0); }

// ---------- announcements ----------
{ const fs=setup(LAB); const r0=state.rep; checkBaseTiers(); check('a promotion is announced and pays rep', state.rep===r0+10 && (state.log||[]).some(e=>/LEO Station is now an Orbital Laboratory/.test(e.msg||'')));
  set(['can_std']); checkBaseTiers(); set(LAB); const r1=state.rep; checkBaseTiers(); check('regaining a lost tier pays no second rep', state.rep===r1 && fs.tierSeen===2); }

// ---------- the panel ----------
{ setup(LAB); const h=baseTierLadderHTML(def(),facilityState(F));
  check('the ladder names the tier and ticks what the next one still needs', /Station progression — Orbital Laboratory/.test(h) && /○ a Propellant Depot Module/.test(h) && /✓ a Solar Power Truss/.test(h)); }
console.log(`${pass}/${pass+fail} checks passed`); if(fail) process.exitCode=1;
