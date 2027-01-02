// OV-C3.4: work or growth, and the race. Every forecast here is carried out for real and compared with what happened.
let pass=0, fail=0;
function check(name,ok,why){ if(ok) pass++; else { fail++; console.log('FAIL:',name,why===undefined?'':JSON.stringify(why)); } }
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); liveCallFlag=()=>null; maybeRivalDisaster=()=>{}; checkPoaching=()=>{};
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; hideModal(); }, day=()=>{ advanceDays(1); clear(); }, days=n=>{ for(let i=0;i<n;i++) day(); };
const text=h=>String(h).replace(/<\/t[hd]>|<\/tr>|<\/d[dt]>|<br>/g,' | ').replace(/<[^>]+>/g,'').replace(/\s+/g,' '), near=(a,b,t)=>Math.abs(a-b)<=t;
const svc=id=>(state.contractOffers||[]).find(o=>o.service&&o.service.contractId===id), rowOf=(c,id)=>c.rows.find(o=>o.id===id);
function fresh(money){ newGame('engineer'); seedRNG(7); animEnabled=false; hideModal(); state.uiLayer='advanced'; state.money=money||600; state.rep=500; state.flights=20; state.successes=18; state.specialCooldown=999;
  state.stages=[{eng:'kerolox_mk3',count:3,prop:110},{eng:'hydrolox_up',count:1,prop:16}]; state.activeMission='sounding';
  for(const m of ['first_flight','sounding']) state.completed[m]=true; for(const r of RESEARCH) if((r.eraMin||0)<=1&&r.id!=='crew_capsule'&&r.id!=='modular_design'){ state.research[r.id]=true; for(const e of [].concat(r.effect.engine||[],r.effect.engines||[])) state.unlocked[e]=true; } state.completed.first_sat=true; signPassiveContract('sat_weather'); delete state.completed.first_sat; }
const early=()=>PROGRAMS.find(p=>p.id==='pioneer').missions.forEach(m=>{ state.completed[m]=true; }); /* opens the Early Orbital era */
const order=id=>{ const bench=JSON.stringify(state.stages); state.activeMission=id; if(!comparePlan(missionById(id)).resize||!applyAutoSize()) 0; const r=queueBuild(true,'q'+id+absDay()); if(!r) throw new Error('no order for '+id+': '+JSON.stringify(jobView(missionById(id)))); state.stages=JSON.parse(bench); state.activeMission='sounding'; };
const deliver=(id,kind)=>{ let g=0, h; while(!(h=hangarList().find(x=>x.missionId===id))&&g++<900) day(); _devForceOutcome=kind||'success'; const before=absDay(); launchFromHangar(h.id,h.hullId,'f'+h.id+absDay()); clear(); return absDay(); };
const job=()=>capitalOptions({id:svc('sat_weather').id});

// looking changes nothing, and nothing leaks
fresh(); { const b=JSON.stringify(state), h=capitalHTML()+rivalsPageHTML()+doctrinePageHTML(); check('looking changes nothing', JSON.stringify(state)===b); check('nothing leaks onto the pages', !/undefined|NaN|\[object|\$-|Infinity/.test(h),h.match(/.{40}(undefined|NaN|\[object|\$-|Infinity).{20}/)); }

// the rival forecast is the rival rule
fresh(); { const said=RIVALS.map(r=>rivalFullProjection(r)[0]), seen={}, f0=fireRivalFirst; fireRivalFirst=(r,f)=>{ seen[f.name]=seen[f.name]||absMonth(); return f0(r,f); }; const lead=state.rivalLead||0; let g=0;
  while(g++<360&&(state.rivalLead||0)===lead&&!said.slice(0,2).every(p=>seen[p.goal.name])){ state.month++; if(state.month>11){ state.month=0; state.year++; } tickRivals(); } fireRivalFirst=f0;
  const done=said.filter(p=>seen[p.goal.name]); check('a rival arrives in the month forecast', done.length>=1&&done.every(p=>seen[p.goal.name]===p.abs),done.map(p=>[p.goal.name,p.abs,seen[p.goal.name]])); }
fresh(); { const c=rivalCatchUp(), r=RIVALS.find(x=>x.id==='meridian'), said=rivalFullProjection(r,c.lead)[0], was=rivalFullProjection(r)[0]; c.program.missions.forEach(m=>{ state.completed[m]=true; }); syncRivalLead(); const now=rivalFullProjection(r)[0];
  check('finishing a Program pulls rivals in', now.abs<was.abs-12); check('…to about the month the page warned of', near(now.abs,said.abs,6),[now.abs,said.abs]); }
{ fresh(); const h=text(rivalsPageHTML()); check('the page warns about it first', /Finishing the \w+ Program speeds up every rival/.test(h)); }

// our own earliest date
fresh(); { const m=missionById('first_sat'), e=raceEntry(m); check('a rocket that fits gets a date and no missing steps', e.at!==null&&e.needs.length===0,e.needs); order('first_sat'); const at=deliver('first_sat'); check('…and arrives on it', near(at,e.at,1),[at,e.at]); }
fresh(); { const m=missionById('first_sat'), e=raceEntry(m); order('first_sat'); deliver('first_sat','failure'); state.activeMission='first_sat'; check('after a loss the job is still open', !state.completed.first_sat); order('first_sat'); const at=deliver('first_sat'); check('a second try arrives about when it said', near(at,e.again,35),[at,e.again]); }
fresh(); { early(); state.science=500; state.money=2000; const e=raceEntry(missionById('crew_orbit')), id='crew_capsule'; check('missing research and crew are listed', e.chain.some(r=>r.id===id)&&e.needs.some(t=>/astronaut/.test(t)),e.needs); const wait=researchDays(e.chain), start=absDay(), cost=e.cost, m0=state.money; let g=0;
  if(e.chain.every(researchEraMet)){ for(const r of e.chain){ buyResearch(r.id); while(state.activeResearch&&g++<2000) day(); clear(); } check('research takes as long as it said', near(absDay()-start,wait,2+e.chain.length),[absDay()-start,wait]); } else check('a later era leaves it undated', e.undated&&e.at===null); }
fresh(); { state.rep=10; const e=raceEntry(missionById('first_sat')); check('missing reputation means no date', e.at===null&&e.undated&&/reputation/.test(e.needs.join())); }
fresh(3); { const e=raceEntry(missionById('first_sat')); check('missing cash means no date', e.at===null&&/more cash/.test(e.needs.join())); }

fresh(); { early(); state.completed.first_sat=true; state.research.crew_capsule=true; state.money=2000; state.stages=[{eng:'kerolox_mk3',count:5,prop:170},{eng:'hydrolox_up',count:1,prop:40},{eng:'vernier_v',count:1,prop:6}]; const e=raceEntry(missionById('crew_orbit')); check('a crewed first waits for its astronaut', e.at!==null&&e.at>=absDay()+daysFor(ASTRO_TRAIN_MONTHS),[e.at&&e.at-absDay(),e.needs]);
  hirePersonnel(availablePool().find(p=>roleOf(p.id)==='astro').id); order('crew_orbit'); while(!readyAstronauts().length) day(); const at=deliver('crew_orbit'); check('…and arrives when it said', near(at,e.at,2),[at,e.at]); }
fresh(); { early(); state.science=500; RESEARCH.filter(r=>state.research[r.id]&&(r.months||0)>2&&!RESEARCH.some(x=>state.research[x.id]&&(x.req||[]).includes(r.id))).slice(0,2).forEach(r=>{ delete state.research[r.id]; }); const open=RESEARCH.filter(r=>researchNodeState(r)==='available'), [a,b]=open; check('two projects to line up', !!b); buyResearch(a.id); const wait=researchDays([b]), start=absDay(); let g=0; while(state.activeResearch&&g++<2000) day(); buyResearch(b.id); while(state.activeResearch&&g++<4000) day(); check('a project waits for the one already running', near(absDay()-start,wait,3)&&wait>b.months*20,[absDay()-start,wait]); }

// first and second pay
fresh(); { const e=raceEntry(missionById('first_sat')), pay=racePay(e); state.scooped.first_sat=true; order('first_sat'); const n=state.ledger.entries.length; deliver('first_sat'); const got=state.ledger.entries.slice(n).find(x=>x.k==='payout').a; check('second place pays what it said', (near(got/pay.second,1.05,0.002)||near(got/pay.second,1,0.002))&&pay.second<pay.first /* a flight with margin to spare may earn 5% on top, first or second */,[got,pay]); }
fresh(); { const v=RIVALS.find(r=>r.id==='vostochny'); fireRivalFirst(v,v.firsts[0]); const x=racesFor().find(y=>y.m.id==='first_sat'), h=text(raceCardHTML(x)); check('a lost race says what is left to earn', x.lost&&/did this first/.test(h)&&/reputation/.test(h)&&/Pays now/.test(h)); }
fresh(); { const x=racesFor().find(y=>y.m.id==='crew_orbit'); check('a later goal needs the dossier', !x.known&&/dossier/.test(text(raceCardHTML(x)))); state.rivalIntel={vostochny:true}; check('…and shows with it', racesFor().find(y=>y.m.id==='crew_orbit').known); }
fresh(); { const h=text(rivalsPageHTML()); check('the price of testing is shown', /What testing first costs you/.test(h)&&/Static fire/.test(h)); }

// each use of the cash, carried out
const low=f=>f.low.cash, tol=0.35;
fresh(); { const c=job(), o=rowOf(c,'keep'); order(c.m.id); check('keep: the lowest cash is right', near(low(cashForecast()),low(o.f),tol),[low(cashForecast()),low(o.f)]); check('keep: the job arrives on the day', near(deliver(c.m.id),o.at,1)); }
fresh(); { const c=job(), o=rowOf(c,'hire'), n0=liveRecurringEconomy().net, id=capitalHires(c.m)[0].p.id; order(c.m.id); hirePersonnel(id); check('hire: the monthly cost is right', near(n0-liveRecurringEconomy().net,o.monthly,0.011),[n0-liveRecurringEconomy().net,o.monthly]); check('hire: so is the lowest cash', near(low(cashForecast()),low(o.f),tol),[low(cashForecast()),low(o.f)]); }
for(const key of ['bays','foundry','pads','qa']){ fresh(); resetCapital(); _capPick.line=key; const c=job(), o=rowOf(c,'line'), now=absDay(), slots=buildSlots(); order(c.m.id); const m0=state.money; upgradeProduction(key); clear(); check(`${key}: it costs what it said`, state.ledger.entries.some(e=>e.k==='factory'&&near(-e.a,o.now,0.01))); check(`${key}: the clock runs while it is built`, absDay()-now===daysFor(PRODUCTION_DEFS.find(d=>d.key===key).months));
  const at=deliver(c.m.id); check(`${key}: the job arrives when it said`, near(at,o.at,1),[at,o.at]); if(key==='bays') check('bays: one more rocket at once', buildSlots()===slots+1&&/one more rocket/.test(o.gets)); }
fresh(); { early(); resetCapital(); state.science=500; delete state.research[RESEARCH.find(r=>state.research[r.id]&&(r.months||0)>2&&!RESEARCH.some(x=>state.research[x.id]&&(x.req||[]).includes(r.id))).id]; const c=job(), o=rowOf(c,'research'); check('research: offered', !!o); const id=(o.go.match(/selectResearch\('(\w+)'/)||[])[1], r=RESEARCH.find(x=>x.id===id), now=absDay(), wait=researchDays([r]); order(c.m.id); buyResearch(id); check('research: it costs what it said', state.ledger.entries.some(e=>e.k==='research'&&near(-e.a,o.now,0.01)));
  check('research: the lowest cash is right', near(low(cashForecast()),low(o.f),tol),[low(cashForecast()),low(o.f)]); let g=0; while(state.activeResearch&&g++<2000) day(); check('research: done on the day', near(absDay()-now,wait,2),[absDay()-now,wait]); }
fresh(); { resetCapital(); const c=job(), o=rowOf(c,'race'); check('race: the first contested flight is offered', /First Satellite/.test(o.pick)); order('first_sat'); order(c.m.id); deliver('first_sat'); const at=deliver(c.m.id); check('race: the job arrives when it said', near(at,o.at,1),[at,o.at]); }

// scarce cash and a tight date
fresh(); { const p=comparePlan(svc('sat_weather')); state.money=round2(p.buy+p.bill+4); const c=job(), v=text(capitalVerdict(c)[0]); check('growth that costs the job is named', /fits with these|doesn’t fit/.test(v)&&/expand the factory \(no cash left for the job\)/.test(v),v); check('…and has no date for the job', rowOf(c,'line').at===null); state.money=1; check('no cash for the job is said first', /can’t pay for/.test(text(capitalVerdict(job())[0]))); }
fresh(); { const o=svc('sat_weather'); let g=0; while(g++<300){ const c=job(), line=rowOf(c,'line'); if(line.late&&line.late.status==='late'&&rowOf(c,'keep').late.status!=='late') break; day(); } const c=job(), line=rowOf(c,'line'); check('a factory shutdown that breaks a promise is flagged', line.late.status==='late'&&/days? late/.test(text(capitalVerdict(c)[0])),line.late); order(c.m.id); upgradeProduction('bays'); clear(); deliver(c.m.id); const pr=clientPromise(o.id).p; check('…and it does break it', pr.status==='late'&&near(absDay()-pr.due,line.late.late,1),[pr.status,line.late.late]); }

fresh(); { early(); resetCapital(); state.science=0; const r=RESEARCH.find(x=>researchNodeState(x)==='available'&&sciGateCost(x)>0); if(r) _capPick.research=r.id; const c=job(); check('research that lacks science is said to be blocked', !!r&&/research \(it can’t start yet\)/.test(text(capitalVerdict(c)[0]))); check('names are not escaped twice', !/&amp;amp;/.test(capitalHTML()+rivalsPageHTML())); }

// doctrine
fresh(); { days(40); const m=missionById(state.activeMission), said=whatIf({doctrine:'heavy'},()=>comparePlan(m)); setDoctrine('heavy'); check('a doctrine changes the margin as shown', !DOCTRINES.heavy||near(comparePlan(m).j.contribution,said.j.contribution,0.011)); const h=text(doctrinePageHTML()); check('switching later shows its price', new RegExp(`${DOCTRINE_SWITCH_MONTHS} months in which nothing launches`).test(h)); check('…and the deliveries due meanwhile', /promised deliver/.test(h)); }

// two pages where there were two dialogs
for(const [t,view,owner] of [['rivals','Rivals','commercial'],['doctrine','Doctrine','hq']]){ state.tab=t; render(); check(`${t} is a page under its department`, state.tab===t&&currentDepartment()===owner&&!modalOpen()); check(`${t} is listed there`, NAV_DEPTS.find(d=>d.id===owner).also.some(([l,a])=>l===view&&a===`setTab('${t}')`)); }
check('older links to Rivals open the page', tabIntent('rivals')==="setTab('rivals')");
newGame('engineer'); check('no comparison before the first flight', capitalHTML()===''); check('a new campaign forgets old picks', (()=>{ _capPick={job:'x'}; newGame('engineer'); return !_capPick.job; })());
console.log(`${pass}/${pass+fail} checks passed`); process.exitCode=fail?1:0;
