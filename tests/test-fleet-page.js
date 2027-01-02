// OV-C4.1: the fleet registry. Drawing, product, revision, order, rocket and flight are separate, linked and add up.
let pass=0, fail=0;
function check(name,ok,why){ if(ok) pass++; else { fail++; console.log('FAIL:',name,why===undefined?'':JSON.stringify(why)); } }
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); liveCallFlag=()=>null; maybeRivalDisaster=()=>{}; checkPoaching=()=>{}; checkEvents=()=>{};
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; hideModal(); }, day=()=>{ advanceDays(1); clear(); }, near=(a,b,t)=>Math.abs(a-b)<=(t||0.011), text=h=>String(h).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
const reload=()=>applyLoadedSave(JSON.parse(JSON.stringify({v:SAVE_VERSION,state}))), leak=h=>(h.match(/.{40}(undefined|NaN|\[object|\$-|Infinity|null).{20}/)||[])[0];
function fresh(){ newGame('engineer'); seedRNG(7); animEnabled=false; _gameStarted=true; hideModal(); state.money=400; state.rep=300; state.flights=20; state.successes=18; state.specialCooldown=999; state.uiLayer='advanced';
  state.stages=[{eng:'kerolox_mk3',count:2,prop:110},{eng:'hydrolox_up',count:1,prop:14.8}]; for(const m of ['first_flight','sounding']) state.completed[m]=true;
  for(const r of RESEARCH) if((r.eraMin||0)<=1&&r.id!=='modular_design'){ state.research[r.id]=true; for(const e of [].concat(r.effect.engine||[],r.effect.engines||[])) state.unlocked[e]=true; } state.activeMission='first_sat'; }
const order=()=>{ state.money=Math.max(state.money,200); const o=queueBuild(true,'q'+(state.orderSeq||0)+absDay()); if(!o) throw new Error('no order: '+JSON.stringify(canQueue(curMission(),computeVehicle(),null))); return o; };
const build=()=>{ const o=order(); let g=0; while(!hangarList().some(h=>h.id===o.id)&&g++<900) day(); return hangarList().find(h=>h.id===o.id); };
const fly=(h,kind)=>{ _devForceOutcome=kind||'success'; const l=(state.log||[]).length; launchFromHangar(h.id,h.hullId,'f'+h.id+absDay()); clear(); return flightLog()[flightLog().length-1]; }, again=()=>{ state.activeMission='first_sat'; };

// empty, then looking
fresh(); check('an empty registry says so', /Nothing has been built yet/.test(text(fleetPageHTML())));

// a product, its revisions and the drawing
fresh(); saveBlueprint(); const bp=blueprints()[0], fam=saveAsFamily(), inRange=()=>{ state.stages[1].prop=15.4; };
check('registering makes revision 1 and builds nothing', fam.revisions.length===1&&!hullList().length&&/Never flown/.test(text(fleetPageHTML())));
const h1=build(), H1=hullById(h1.hullId); check('a rocket knows its order, price and revision', H1.builds.length===1&&H1.builds[0].order===h1.id&&near(H1.builds[0].cost,h1.cost)&&H1.builds[0].rev===1,H1.builds);
{ const s=JSON.stringify([H1,h1]); state.stages[0].prop=99; bp.spec.stages[0].prop=5; check('editing the bench or a drawing never touches a built rocket', JSON.stringify([H1,h1])===s&&fam.revisions[0].config.stages[0].prop===110); loadFamily(fam.id); again(); }
{ inRange(); const o=order(); check('an order does not make a revision, but says one is coming', fam.revisions.length===1&&/new revision/.test(text(fleetProductHTML(fam)))); check('the order is shown apart from the rockets', /On order/.test(fleetProductHTML(fam))&&hullList().length===1); let g=0; while(hangarList().length<2&&g++<900) day(); }
const h2=hangarList().find(h=>h.id!==h1.id), H2=hullById(h2.hullId); check('building changed hardware makes revision 2', fam.revisions.length===2&&H2.builds[0].rev===2&&fam.revisions[1].config.stages[1].prop===15.4&&fam.revisions[0].config.stages[1].prop===14.8);
state.livery=Object.assign(curLivery(),{name:'Bluebird'}); const h3=build(); check('paint alone is not a revision', fam.revisions.length===2&&hullById(h3.hullId).builds[0].rev===2);

// flights
const f1=fly(h1); check('one flight, one finished record, linked to its rocket', flightLog().length===1&&f1.kind==='success'&&f1.hull===H1.id&&f1.fam===fam.id&&f1.rev===1&&H1.builds[0].flight===f1.id&&f1.down>f1.up-1,f1);
check('it keeps the pay and the bill the books have', (()=>{ const e=state.ledger.entries.filter(x=>x.ref===H1.id), p=e.find(x=>x.k==='payout'), b=e.find(x=>x.k==='flight'); return near(p.a,f1.paid)&&near(-b.a,f1.bill); })(),[f1,state.ledger.entries.slice(-4)]);
state.testLevel=1; h2.spec.testLevel=1; const f2=fly(h2,'loss'); check('a loss records what failed and what testing cost', f2.kind==='loss'&&!!f2.sub&&f2.tests>0&&f2.test===1&&f2.paid===0,f2);
{ const inv=state.investigations.find(i=>i.flight===f2.id), q=investigationActions(inv)[0], c=state.money; check('the investigation points at the flight', !!inv); startInvestigationProgram(inv.id,q.kind); check('…and its cost lands on it once', near(f2.inquiry,q.cost)&&near(c-state.money,q.cost)&&!startInvestigationProgram(inv.id,q.kind)&&near(f2.inquiry,q.cost)); check('the product shows it as open', fleetStatus(fleetView(fam))[0]==='Investigation open'); }
hideModal();
const v=fleetView(fam); check('the record is the family’s own', v.flights===2&&v.wins===1&&v.losses===1&&v.early===0,v.flights);
check('earnings add up from the books', (()=>{ const ids=new Set([H1.id,H2.id]), ord=new Set([h1.id,h2.id]), L=state.ledger.entries, s=(k,f)=>L.filter(e=>e.k===k&&f(e)).reduce((a,e)=>a+e.a,0); return near(s('payout',e=>ids.has(e.ref))+s('flight',e=>ids.has(e.ref))+s('build',e=>ord.has(e.ref))-s('tests',()=>true)*-1,v.net,0.03); })(),[v.net,v.work]);
check('a rocket not flown yet is stock, not a loss', near(v.stock,h3.cost)&&v.hulls.length===3);
{ const c=fam.cancelled, a=order(); day(); check('a build under way that is cancelled counts against the product', (cancelOrder(a.id),near(fam.cancelled-c,a.cost))); }
{ const w=fleetView(fam); scrapHangar(h3.id); const x=fleetView(fam); check('a scrapped rocket moves from stock to spent', near(x.scrapped-w.scrapped,h3.cost)&&near(x.stock,0)); }

// links in both directions, and nothing leaks
for(const [n,sel,re] of [['index',null,/Drawings.*Design/],['product',{kind:'product',id:fam.id},/Revisions.*OVH-0001/],['lost rocket',{kind:'rocket',id:H2.id},/Destroyed.*What failed/],['one-offs',{kind:'product',id:null},/never registered/]]){ _fleetSel=sel; const b=JSON.stringify(state), h=fleetPageHTML(); check(`${n}: shows what it should`, re.test(text(h)),text(h).slice(0,300)); check(`${n}: nothing leaks and looking changes nothing`, !leak(h)&&JSON.stringify(state)===b,leak(h)); }
{ const p=fleetProductHTML(fam), r=fleetRocketHTML(H1); check('product → rocket → product', p.includes(`openFleet('rocket','${H1.id}')`)&&r.includes(`openFleet('product','${fam.id}')`)); }
{ const real=setTab, went=[]; setTab=t=>{ went.push(t); }; _fleetSel=null; state.tab='finance'; openLedgerRef('build',h1.id); setTab=real; check('a payment opens the rocket it bought', went[0]==='fleet'&&_fleetSel.id===H1.id); state.tab='fleet'; render(); check('the page belongs to Engineering', currentDepartment()==='engineering'&&/OVH-0001/.test($('fleetPage').innerHTML)); }

// retirement keeps everything
{ const s=JSON.stringify([fam,flightLog(),hullList()]), n=fam.flights; retireFamily(fam.id); check('retiring keeps record, serials, revisions and flights', JSON.stringify([fam,flightLog(),hullList()])===s&&/Retired/.test(text(fleetIndexHTML()))&&/OVH-0001/.test(fleetProductHTML(fam))); reload(); const g=familyById(fam.id); check('…through a reload', JSON.stringify([g,flightLog(),hullList()])===s); reopenFamily(g.id); check('it can come back with its record', vehicleFamilies().includes(g)&&!retiredFamilies().length&&g.flights===n); loadFamily(g.id); again(); check('registering the same hardware again finds it, not a new product', saveAsFamily()===g&&vehicleFamilies().length===1); }

fresh(); { const h=build(), S=hullById(h.hullId).serial; const seen=needsYouItems().map(i=>i.label).join()+text(operationsPageHTML())+text(productionPageHTML()); check('a rocket has one name everywhere', seen.includes(S)&&!/hull_\d/.test(seen),seen.match(/.{30}hull_\d.{10}/)); }

// one-off rockets, and refitting
fresh(); state.research.propulsive_landing=true; state.recovery=true; { const a=build(), A=hullById(a.hullId); check('a one-off keeps its own hardware', !A.familyId&&A.config&&A.config.recovery===true&&A.builds[0].rev===null); fly(a); check('it comes back', A.status==='recovered',A.status);
  state.stages=[{eng:'kerolox_mk1',count:9,prop:130},{eng:'hydrolox_up',count:1,prop:20}]; again(); const b=build(); check('a recovered rocket is not reused as a different one', b.hullId!==A.id&&A.status==='recovered',[b.hullId,A.id]); scrapHangar(b.id);
  state.stages=[{eng:'kerolox_mk3',count:2,prop:110},{eng:'hydrolox_up',count:1,prop:14.8}]; again(); const c=build(); check('it is refitted as itself, with both costs', c.hullId===A.id&&A.builds.length===2&&/Refitted/.test(text(fleetRocketHTML(A)))); fly(c); check('each flight belongs to its own build', A.builds[0].flight!==A.builds[1].flight&&flightLog().filter(f=>f.hull===A.id).length===2); }

// a long flight, reloaded on the way
fresh(); { state.activeMission='first_sat'; const h=build(), H=hullById(h.hullId), cut=DEFER_CRUISE_DAYS+30, m=missionById('first_sat'), d0=m.days; m.days=cut; _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'fx'); clear(); const f=flightLog()[0]; check('a flight under way has a record with no result', f&&f.kind===null&&/under way/.test(text(fleetRocketHTML(H)))&&/Flying First Satellite, arrives/.test(hullPlace(H)),[f,hullPlace(H)]);
  check('the page gives nothing away', !/worked|lost/.test(text(fleetRocketHTML(H)).replace(/it flies once/,''))); reload(); let g=0; while(!flightLog()[0].kind&&g++<cut+60) day(); const e=flightLog()[0]; check('it is closed once, on arrival', flightLog().length===1&&e.kind==='success'&&e.paid>0&&near(e.down-e.up,cut,3),e); const s=JSON.stringify(e); reload(); recordLanding({transactionId:e.id,hullId:e.hull,m},m,{kind:'loss'},null,absDay(),0,{}); check('…and never rewritten', JSON.stringify(flightLog()[0])===s); m.days=d0; }

// window launches, the sponsor's flight, and a save from before
fresh(); { const m=missionById('first_sat'), was=m.window; m.window=true; state.committedWindow={missionId:m.id,abs:absDay()+75,quality:1}; const cost=round2(computeVehicle().buildCost); _devForceOutcome='success'; launch(false,null,'w1'); clear(); m.window=was; const h=hullList()[0], f=flightLog()[0]; check('a rocket built for its window also has a price and a flight', h&&f&&h.builds.length===1&&near(h.builds[0].cost,cost,0.02)&&h.builds[0].flight===f.id&&f.hull===h.id&&f.kind==='success',[h&&h.builds,f,cost]); }
newGame('engineer'); seedRNG(7); animEnabled=false; _gameStarted=true; hideModal(); { state.money=-0.3; evaluateTerminalAfterTransaction(); if(acceptReorganization(state.insolvency.id,'a')){ advanceReorganization('s'); let r=state.reorganization; commitSponsoredBuild(r.id,'b'); r=state.reorganization; _devForceOutcome='success'; launchSponsoredHull(r.id,r.mission.orderId,r.mission.hullId,'l'); clear(); const f=flightLog()[0], h=f&&hullById(f.hull); check('the sponsor’s flight costs and earns us nothing', f&&f.sponsored&&f.paid===0&&f.bill===0&&h.builds[0].cost===0&&f.kind==='success',[f,h&&h.builds]); } else check('reorganization accepted',false); }
fresh(); { const f=saveAsFamily(); const h=build(); fly(h); delete state.flightLog; delete f.revisions; delete f.cancelled; hullList().forEach(x=>{ delete x.builds; delete x.config; }); reload(); const g=familyById(f.id); for(const s of [null,{kind:'product',id:g.id},{kind:'rocket',id:hullList()[0].id}]){ _fleetSel=s; check('an older save opens', !leak(fleetPageHTML()),leak(fleetPageHTML())); } check('…and says what it lacks', /1 earlier flight from before/.test(text(fleetProductHTML(g)))); again(); fly(build()); check('…and records from then on', flightLog().length===1&&fleetView(g).early===1&&g.revisions.length===1,[flightLog().length,fleetView(g).early,g.revisions]); }
check('a new campaign starts empty', (newGame('engineer'),!flightLog().length&&_fleetSel===null));
console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
