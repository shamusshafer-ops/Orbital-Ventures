// Station customers (2026-11-26) — the LEO station's cash side: contracts only a staffed laboratory station creates.
// Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const near=(a,b,e)=>Math.abs(a-b)<(e||1e-9);
const arch=k=>CONTRACT_ARCHETYPES.find(a=>a.kind===k);
function setupStation(mods){
  newGame('engineer'); state.year=1965; state.money=5000; RESEARCH.forEach(r=>state.research[r.id]=true);
  state.completed.crew_orbit=true; foundFacility('leo_station'); const fs=facilityState('leo_station'); fs.built=true; fs.supply=8;
  (mods||[]).forEach(id=>{ const list=facilityModuleList(fs); list.push(id); fs.modules=list.length; }); return fs;
}
const both=()=>arch('station_crew').req(state)&&arch('station_cargo').req(state), neither=()=>!arch('station_crew').req(state)&&!arch('station_cargo').req(state);

// ---------- gating ----------
newGame('engineer'); RESEARCH.forEach(r=>state.research[r.id]=true);
check('no station → no station customers', stationCustomerLabs()===0 && neither());
let fs=setupStation([]);
check('a bare habitat core has no customers', facilityModuleList(fs)[0]==='can_std' && stationCustomerLabs()===0 && neither());
fs=setupStation(['power_truss','lab_mod']);
check('habitat + lab opens crew-exchange and lab-cargo contracts', stationCustomerLabs()===1 && both());
delete state.research.crew_capsule;
check('the crew exchange needs Crew Capsule research; the cargo does not', !arch('station_crew').req(state) && arch('station_cargo').req(state));
state.research.crew_capsule=true;
fs.mothballed=true; check('a mothballed station has no customers', neither()); fs.mothballed=false;
fs.supply=0; check('a starved station has no customers', neither()); fs.supply=8;
check('both are Space Race era (2) or later', arch('station_crew').minEra===2 && arch('station_cargo').minEra===2);

// ---------- pay scales with labs, capped ----------
const c1=arch('station_crew').build(3).payout, g1=arch('station_cargo').build(3);
fs=setupStation(['power_truss','lab_mod','can_std','lab_mod','power_truss','lab_mod']);
check('three labs → ×1.30', stationCustomerLabs()===3 && near(stationCustomerMult(),1.3));
const c3=arch('station_crew').build(3).payout;
check('more labs pay more for the seat', near(c3, c1*1.3, 0.02));
fs=setupStation(['lab_mod','lab_mod','lab_mod','lab_mod','lab_mod','lab_mod']);
check('the lab multiplier caps at four labs', stationCustomerLabs()===STATION_CUSTOMER_LAB_CAP && near(stationCustomerMult(),1+STATION_CUSTOMER_PER_LAB*(STATION_CUSTOMER_LAB_CAP-1)));
check('weight grows with labs', arch('station_crew').weight(state)>arch('station_crew').weight({}) - 1e-9 && arch('station_crew').weight(state)===1+0.5*STATION_CUSTOMER_LAB_CAP);

// ---------- the offers ----------
fs=setupStation(['lab_mod']);
const c=arch('station_crew').build(4), g=arch('station_cargo').build(4);
check('the crew exchange is a two-seat LEO flight with a short capsule stay', c.crew===2 && c.reqDv===9400 && c.days>=2 && c.days<=4 && c.reqResearch==='crew_capsule');
check('the lab cargo is uncrewed, 1–3 t to LEO', g.crew===0 && g.reqDv===9400 && g.payload>=1 && g.payload<=3);
check('both fly to Earth orbit, so the station\'s home-field bonus applies', c.body==='earth' && g.body==='earth');
check('the crew exchange out-pays a station-less Crew Rotation of the same era', c.payout > arch('crew_rotation').build(4).payout*0.9);
state.contractOffers=[Object.assign({id:'pc_t1',proc:true,expiresAbs:absMonth()+6},g)];
check('the station build discount reaches the offer', facilityBonus(state.contractOffers[0].body).buildDiscount>0);

// ---------- their own lane: dealt beside the board, not from it ----------
{ const r0=Math.random; let a=12345; Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  fs=setupStation(['power_truss','lab_mod','lab_mod']); const seen={}; let boardStation=0, maxOpen=0;
  for(let i=0;i<200;i++){ state.contractOffers=[]; tickContractOffers();
    (state.contractOffers||[]).forEach(o=>{ if(o.stationCustomer) seen[o.stationCustomer]=1; else if(/Station Crew|Microgravity/.test(o.name)) boardStation++; }); }
  check('the station lane deals both kinds', seen.station_crew && seen.station_cargo);
  check('the shared board never deals them', boardStation===0);
  state.contractOffers=[]; for(let i=0;i<60;i++){ state.contractOffers=state.contractOffers.filter(o=>!o.stationCustomer||absMonth()<=o.expiresAbs); tickStationCustomers(); maxOpen=Math.max(maxOpen, state.contractOffers.filter(o=>o.stationCustomer==='station_crew').length); }
  check('at most one open offer per kind', maxOpen===1);
  check('arrival odds grow with labs and cap at 50%', near(stationCustomerChance(),0.35) && (setupStation(['lab_mod','lab_mod','lab_mod','lab_mod']), near(stationCustomerChance(),0.5)));
  const far=absMonth()+99; state.contractOffers=[{id:'x1',proc:true,name:'A',expiresAbs:far},{id:'x2',proc:true,name:'B',expiresAbs:far},{id:'x3',proc:true,name:'C',expiresAbs:far}];
  for(let i=0;i<40;i++) tickContractOffers();
  check('a full board still gets station customers, and they leave its slots alone', state.contractOffers.some(o=>o.stationCustomer) && state.contractOffers.filter(o=>!o.stationCustomer).length===3);
  state.contractOffers=state.contractOffers.filter(o=>o.stationCustomer).slice(0,1).map(o=>Object.assign(o,{id:'s1'}));
  state.year=1975; state.rivalStates=state.rivalStates||{}; const before=JSON.stringify(state.contractOffers.find(o=>o.id==='s1'));
  for(let i=0;i<50;i++) tickRivalSnatch();
  check('rivals never bid on your station\'s customers', !(state.contractOffers.find(o=>o.id==='s1')||{}).rivalBid);
  facilityState('leo_station').mothballed=true; state.contractOffers=[]; for(let i=0;i<30;i++) tickStationCustomers();
  check('a mothballed station draws no customers', !state.contractOffers.length);
  Math.random=r0; }

// ---------- the advisor hires when every astronaut is posted to a station ----------
{ setupStation(['lab_mod']); state.year=1962; state.rep=200; state.money=500;
  const m=MISSIONS.find(x=>x.id==='first_astro'); const realFly=missionFlyable, realNext=nextObjective;
  try{
    missionFlyable=x=>x&&x.id===m.id; nextObjective=()=>({mission:m, program:{name:'Mercury'}});
    const pick=availablePool().find(p=>roleOf(p.id)==='astro'); hirePersonnel(pick.id);
    const sr=(state.staff||[]).find(s=>s.id===pick.id); sr.trainedAbs=absDay()-1;
    check('a free astronaut: the advisor does not ask for another', recommendedAction().kind!=='crew');
    stationOps(facilityState('leo_station')).crewIds.push(pick.id);
    const a=recommendedAction();
    check('every astronaut posted to the station → the advisor asks for a hire', a.kind==='crew' && /hirePersonnel/.test(a.action||''));
  } finally { missionFlyable=realFly; nextObjective=realNext; } }

console.log(`station-customers: ${pass}/${pass+fail}`);
if(fail) process.exitCode=1;
