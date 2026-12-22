// OV-C3.3: two jobs, one rocket line. The dates and money are checked by playing the plan out, not by re-deriving them.
let pass=0, fail=0;
function check(name,ok,why){ if(ok) pass++; else { fail++; console.log('FAIL:',name,why===undefined?'':JSON.stringify(why)); } }
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); liveCallFlag=()=>null;
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; hideModal(); };
const day=()=>{ advanceDays(1); clear(); }, days=n=>{ for(let i=0;i<n;i++) day(); };
const text=h=>String(h).replace(/<\/t[hd]>|<\/tr>|<br>/g,' | ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ');
const svc=id=>(state.contractOffers||[]).find(o=>o.service&&o.service.contractId===id), plan=o=>comparePlan(missionById(o.id));
function fresh(){ newGame('engineer'); seedRNG(7); animEnabled=false; hideModal(); state.uiLayer='advanced'; state.money=600; state.rep=500; state.flights=20; state.successes=18;
  state.stages=[{eng:'kerolox_mk3',count:2,prop:60},{eng:'hydrolox_up',count:1,prop:12}]; state.activeMission='first_flight';
  for(const m of ['first_flight','sounding','first_sat']) state.completed[m]=true; for(const r of RESEARCH) if((r.eraMin||0)<=2){ state.research[r.id]=true; for(const e of [].concat(r.effect.engine||[],r.effect.engines||[])) state.unlocked[e]=true; } }
const order=o=>{ state.activeMission=o.id; const p=autoSizePlan(missionById(o.id)); if(p.ok) applyAutoSize(); const r=queueBuild(true,'q'+o.id+absDay()); if(!r) throw new Error('no order for '+o.name); state.activeMission='first_flight'; return r; };
const hullOf=o=>hangarList().find(h=>h.missionId===o.id);
/* wait for the rocket, fly it, and return the day the flight ended */
const deliver=(o,kind)=>{ let g=0; while(!hullOf(o)&&g++<900) day(); const h=hullOf(o); _devForceOutcome=kind||'success'; let at=null; const real=clientFlightSettled; clientFlightSettled=(m,k,d,...r)=>{ at=d; return real(m,k,d,...r); }; try{ launchFromHangar(h.id,h.hullId,'f'+h.id); }finally{ clientFlightSettled=real; } clear(); return at; };

// looking changes nothing
fresh(); signPassiveContract('sat_weather'); signPassiveContract('sat_comms');
{ const before=JSON.stringify(state); const h=compareHTML(); setJobCompare(1,svc('sat_comms').id); compareHTML(); const after=JSON.stringify(state);
  check('comparing changes nothing in the campaign', before===after&&/Compare two jobs/.test(h));
  check('nothing leaks into the panel', !/undefined|NaN|\[object|\$-|Infinity/.test(compareHTML()));
  setJobCompare(0,_cmpPick[1]); check('choosing the same job twice swaps them', _cmpPick[0]!==_cmpPick[1]); resetCompare(); }
check('a loaded or new campaign starts without old picks', (()=>{ _cmpPick=['x','y']; newGame('engineer'); return _cmpPick[0]===null; })());
check('no comparison before the first flight', compareHTML()==='');

// the forecast, played out: both orders, with one bay and with two
const quickBuilds=buildTimeCut;
for(const slow of [0,1]) for(const bays of [1,2]) for(const swap of [0,1]){
  buildTimeCut=slow?()=>0:quickBuilds; fresh(); state.research.modular_design=false; state.production.bays=bays; const label=`${slow?'slow':'quick'} builds, ${bays} bay, swap ${swap}`; signPassiveContract('sat_weather'); signPassiveContract('sat_comms');
  const pair=[svc('sat_weather'),svc('sat_comms')]; if(swap) pair.reverse(); const [a,b]=pair, A=plan(a), B=plan(b), r=compareRun(A,B), money=state.money;
  check(`${label}: both can be ordered now`, r.together&&buildSlots()===bays);
  order(a); order(b); const at=deliver(a), bt=deliver(b);
  check(`${label}: the first arrives on the day forecast`, Math.abs(at-r.first.at)<=1,[at,r.first.at]);
  check(`${label}: so does the second`, Math.abs(bt-r.second.at)<=1,[bt,r.second.at]);
  check('…and both are recorded the way it said', clientPromise(a.id).p.status===r.first.status&&clientPromise(b.id).p.status===r.second.status); }

/* a third rocket already on the line: one part-built, one still waiting for the bay */
{ buildTimeCut=()=>0; fresh(); state.research.modular_design=false; state.production.bays=1; signPassiveContract('sat_weather'); signPassiveContract('sat_comms'); signPassiveContract('sat_imaging');
  const [w,c,i]=['sat_weather','sat_comms','sat_imaging'].map(svc); order(i); days(20); order(c); const r=compareRun(plan(c),plan(w)); check('a job behind another order waits its turn', r.first.at>absDay()+90,r.first.at-absDay()); order(w); const ct=deliver(c), wt=deliver(w);
  check('…and arrives when forecast', Math.abs(ct-r.first.at)<=1&&Math.abs(wt-r.second.at)<=1,[ct,r.first.at,wt,r.second.at]); }
buildTimeCut=quickBuilds;

// the price is the price charged
fresh(); signPassiveContract('sat_weather');
{ const o=svc('sat_weather'), p=plan(o), start=state.money; order(o); const build=round2(start-state.money); check('the rocket costs what was quoted', Math.abs(build-p.buy)<0.011,[build,p.buy]);
  const q=plan(o); check('once ordered, the rocket is not charged twice', q.buy===0&&q.spend<p.spend&&Math.abs(q.j.contribution-p.j.contribution)<0.6,[q.j.contribution,p.j.contribution]);
  const n=state.ledger.entries.length; deliver(o); const e=state.ledger.entries.slice(n).filter(x=>x.k==='flight'||x.k==='payout'), got=round2(e.reduce((s,x)=>s+x.a,0)-build);
  check('the margin matches the books', Math.abs(got-p.j.contribution)<0.75,[got,p.j.contribution]); }

// a scarce bay: one order works and the other breaks a promise
const tight=()=>{ fresh(); state.research.modular_design=false; state.production.bays=1; signPassiveContract('sat_weather'); signPassiveContract('sat_comms'); const w=svc('sat_weather'), c=svc('sat_comms'); let g=0;
  while(g++<400){ const W=plan(w), C=plan(c), wc=compareRun(W,C), cw=compareRun(C,W); if(compareHurt(wc.second)||compareHurt(cw.second)) break; day(); } return [w,c]; };
{ const [w,c]=tight(), W=plan(w), C=plan(c), r=compareRun(W,C); check('waiting long enough makes the two compete', r.second.status==='late',r.second); resetCompare(); setJobCompare(0,w.id); setJobCompare(1,c.id);
  const h=text(compareHTML()); check('the panel says which promise is broken', new RegExp(`${r.second.late} days? late`).test(h),h.slice(0,500));
  order(w); order(c); deliver(w); const at=deliver(c), p=clientPromise(c.id).p; check('…and that is what happens', p.status==='late'&&Math.abs((at-p.due)-r.second.late)<=1,[at-p.due,r.second.late]); }
{ const [w,c]=tight(); signPassiveContract('sat_imaging'); const W=plan(w), C=plan(c), I=plan(svc('sat_imaging')); check('a third promise that is pushed back is named', comparePushedBack(W,[C]).length===1&&comparePushedBack(W,[I]).length===0); }

// scarce cash: the second order waits for the first to pay
fresh(); signPassiveContract('sat_weather'); signPassiveContract('sat_comms');
{ const w=svc('sat_weather'), c=svc('sat_comms'), W=plan(w), C=plan(c); state.money=round2(W.buy+W.toFly+1); const r=compareRun(plan(w),plan(c)); check('cash for one: the second is ordered after the first pays', !r.together&&r.second.ordered===r.first.at);
  resetCompare(); setJobCompare(0,w.id); setJobCompare(1,c.id); check('…and the panel says so', /ordered after the first has paid/.test(text(compareHTML())));
  order(w); check('…because the game refuses it', (state.activeMission=c.id, !queueBuild(true,'no'))); state.activeMission='first_flight'; }

// an offer that will not wait
fresh(); signPassiveContract('sat_weather');
{ state.contractOffers.push({id:'pc_900',proc:true,name:'Comsat Block Buy',reqDv:9400,payload:0.3,crew:0,days:0,minRep:0,payout:20,rep:6,expiresAbs:absMonth(),blurb:''}); const w=svc('sat_weather'), o=missionById('pc_900');
  let W=plan(w), O=plan(o); check('ordering both now keeps the offer', compareRun(W,O).second.status==='done'); state.money=round2(W.buy+W.toFly+1); W=plan(w); O=plan(o);
  check('short of cash, it is gone before it can be ordered', compareRun(W,O).second.status==='gone'); resetCompare(); setJobCompare(0,w.id); setJobCompare(1,'pc_900'); const h=text(compareHTML());
  check('…said plainly, with no penalty for skipping', /is gone before you can order it/.test(h)&&/Skipping it costs nothing/.test(h));
  o.rivalBid={rivalId:RIVALS[0].id,snatchAbs:absMonth()+1}; o.expiresAbs=absMonth()+5; check('a rival bid shortens the wait', plan(o).lapse===lastDayOfMonthAbs(absMonth())&&/A rival is bidding/.test(text(compareHTML())));
  const deadline=plan(o).lapse; while(absDay()<=deadline) day(); check('…and the offer does go then', !missionById('pc_900')); }

// the special contract keeps its own rules
fresh(); signPassiveContract('sat_weather'); state.specialContract={missionId:'first_sat',modId:'rush',bonus:7,deadlineAbs:absMonth()+4,title:'Rush order: First Satellite',flavor:''};
{ const S=comparePlan(missionById('first_sat')), W=plan(svc('sat_weather')); check('its bonus counts when the flight is in time', compareRun(S,W).first.bonus===true); resetCompare(); setJobCompare(0,'first_sat'); setJobCompare(1,W.m.id); check('…and is shown as a bonus', /\$7\.00M is the bonus/.test(text(compareHTML())));
  const up=[].concat(outlinerItems()).find(e=>e&&e.icon==='★'); check('Up Next gives the same last day', up&&absDay()+up.etaDays===compareRun(S,W).first.bonusBy,up);
  const m0=state.ledger.entries.length; order(S.m); const at=deliver(S.m); check('…and it is paid', state.ledger.entries.slice(m0).some(e=>e.k==='bonus'&&Math.abs(e.a-7)<0.01)); state.specialContract={missionId:'first_sat',bonus:7,deadlineAbs:absMonth()-1,title:'x',flavor:''}; const L=comparePlan(missionById('first_sat')); check('too late, the bonus is not counted', compareRun(L).first.bonus===false); }

// a rocket that cannot do it is not priced
fresh(); signPassiveContract('sat_weather'); signPassiveContract('sat_imaging'); state.stages=[{eng:'a4',count:1,prop:5}];
{ const p=plan(svc('sat_imaging')); check('no price for a rocket that cannot fly it', !p.fits); resetCompare(); const h=text(compareHTML()); check('…and the panel says why', /different rocket/.test(h)&&!/NaN|undefined/.test(h)); }
fresh(); signPassiveContract('sat_weather'); state.stages[0].prop=40; state.stages[1].prop=6;
{ const o=svc('sat_weather'), before=JSON.stringify(state.stages), p=plan(o); check('a resize is offered and priced, and the bench is untouched', JSON.stringify(state.stages)===before&&(p.resize?p.fits&&/propellant/.test(p.resize):p.fits)); }

// communications and imaging keep the same promises weather does
for(const id of ['sat_comms','sat_imaging']){ fresh(); state.money=5000; signPassiveContract(id); const o=svc(id), n=state.ledger.entries.length; order(o); deliver(o); const p=clientTerm(id).promises[0], paid=state.ledger.entries.slice(n).filter(e=>e.k==='payout');
  check(`${id}: one delivery, one payment, on record`, p.status==='on-time'&&paid.length===1&&Math.abs(paid[0].a-p.paid)<0.011); const fee=clientTerm(id).fee;
  const t=clientTerm(id); t.promises=[p]; t.outcome='completed'; t.ended=absDay(); state.passiveContracts=[]; state.contractCooldown={}; check(`${id}: a kept term renews at the same fee`, Math.abs(serviceFee({income:passiveIncomeNow(id)},passiveDef(id))-fee)<0.011); t.outcome='cancelled'; check(`${id}: a broken one does not`, passiveIncomeNow(id)<passiveDef(id).income); }

// a long cruise frees the calendar once it leaves
fresh(); signPassiveContract('sat_weather'); { const W=plan(svc('sat_weather')), far=Object.assign({},W,{m:{id:'far'},away:500,cruises:true}), near=Object.assign({},far,{away:10,cruises:false});
  check('a cruise does not hold the next launch', compareRun(far,W).second.at<compareRun(far,W).first.at&&compareRun(near,W).second.at>compareRun(near,W).first.at); }

// a job that needs a transfer window
fresh(); signPassiveContract('sat_weather'); { const M=MISSIONS.find(m=>m.window&&missionTargetBody(m.id)==='mars'), W=plan(svc('sat_weather')), now=absDay(); state.windows={}; state.committedWindow=null;
  const mars={m:M,fits:true,hull:null,order:null,buildDays:200,prep:20,away:300,cruises:true,buy:1,toFly:1,bonus:null,lapse:null,held:false}, before=JSON.stringify(state), r=compareRun(mars,W), up=compareWindow(M,now+220);
  check('looking up a window does not fill the campaign list', JSON.stringify(state)===before);
  const ws=windowsFor(M.id); check('it leaves on the first window it can be ready for', up===ws.find(w=>w.abs>=now+220).abs&&r.first.at===up+300,[up,ws.map(w=>w.abs)]);
  check('the wait for the window holds everything behind it', r.second.at>up&&compareRun(W,mars).second.at>=up+300);
  commitWindow(M.id,1); check('a window already held is the one used', compareWindow(M,now+220)===state.committedWindow.abs&&state.committedWindow.abs===ws[1].abs);
  check('a window that is held but too soon is passed over', compareWindow(M,ws[1].abs+1)>ws[1].abs); }

// station and base customers: a record, no contract
fresh(); { const o=Object.assign({id:'pc_901',proc:true,customer:'station_cargo',expiresAbs:absMonth()+5},{name:'Microgravity Lab Cargo',reqDv:9400,payload:1,crew:0,days:1,minRep:0,body:'earth',payout:14,rep:4,blurb:''}); state.contractOffers=[o];
  check('a station customer is listed with what they ask for', /Station lab tenants/.test(clientsHTML())&&/Declining costs nothing/.test(clientsHTML())); order(o); deliver(o); const c=state.siteClients.station_cargo;
  check('the flight is on their record once, with what they paid', c.done===1&&c.last.length===1&&Math.abs(c.paid-state.ledger.entries.filter(e=>e.k==='payout').pop().a)<0.011); clientFlightSettled(o,'success',absDay(),'',99); check('settling it again adds nothing', c.done===1&&c.paid<99);
  const s=JSON.stringify(state.siteClients); applyLoadedSave(JSON.parse(JSON.stringify({v:SAVE_VERSION,state}))); check('the record survives a reload', JSON.stringify(state.siteClients)===s&&/1 flown for them/.test(clientsHTML()));
  const rep=state.rep; state.contractOffers.push(Object.assign({},o,{id:'pc_902',expiresAbs:absMonth()-1})); tickContractOffers(); check('letting an offer lapse costs nothing and records nothing', state.rep===rep&&state.siteClients.station_cargo.failed===0&&!missionById('pc_902'));
  check('every station and base offer has a named customer', CONTRACT_ARCHETYPES.filter(a=>a.lane).every(a=>a.client)); }

console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
