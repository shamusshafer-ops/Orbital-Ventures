// OV-C5.5 — the clock stops while something can still be done, says why, and opens what is waiting. Appended after harness.js + build/game.js.
let pass=0, fail=0; const check=(n,c,x)=>{ if(c) pass++; else { fail++; console.log('FAIL:',n,x===undefined?'':JSON.stringify(x)); } };
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); liveCallFlag=()=>null; const vp=document.querySelector.bind(document); document.querySelector=s=>s==='.viewport'?null:vp(s);
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; _pendingLogiMishap=null; hideModal(); }, day=()=>{ advanceDays(1); clear(); };
const svc=id=>(state.contractOffers||[]).find(o=>o.service&&o.service.contractId===id);
function fresh(){ newGame('engineer'); seedRNG(7); animEnabled=false; hideModal(); state.uiLayer='advanced'; state.money=600; state.rep=500; state.flights=20; state.successes=18; state.eraSeen=9; state.specialCooldown=99; _gameStarted=true;
  state.stages=[{eng:'kerolox_mk3',count:2,prop:60},{eng:'hydrolox_up',count:1,prop:12}]; state.activeMission='first_flight'; for(const m of ['first_flight','sounding','first_sat']) state.completed[m]=true;
  for(const r of RESEARCH) if((r.eraMin||0)<=2) state.research[r.id]=true; }
/* only this job is dated, so the next stop is about it */
const alone=(job,work)=>{ const real=outlinerItems; outlinerItems=()=>real().filter(x=>x.job===job); try{ return work(); }finally{ outlinerItems=real; } };

/* --- waiting decisions --- */
for(const [name,set,word] of [['setback',()=>{ const r=RESEARCH.find(x=>x.id===state.activeResearch.id); _pendingSetback={rId:r.id,rName:r.name,divId:null,phrase:'hit a snag',delay:1,fundCost:1}; },/setback/i],['rival accident',()=>{ _pendingRivalDisaster={rivalId:RIVALS[0].id}; },/rival/i]]){
  fresh(); state.research={}; state.activeResearch={id:'kerosene',monthsLeft:6}; const real=advanceDays; let n=0; advanceDays=d=>{ const o=real(d); if(++n===5) set(); return o; }; runToNextEvent(); advanceDays=real;
  check(`${name}: the dialog opens after "next event"`, modalOpen()); check(`${name}: and the stop says why`, word.test(_timeNote), _timeNote); clear(); }
{ fresh(); state.eraSeen=0; state.year=1965; const d=absDay(); runToNextEvent(); check('a new era is shown after "next event" too', modalOpen()&&absDay()>d); hideModal(); }

/* --- the last call --- */
fresh(); signPassiveContract('sat_weather'); const o=svc('sat_weather'); check('a delivery is owed', !!o);
{ const it=alone(o.id,()=>stopItems()[0]), due=alone(o.id,()=>datedItems()[0]); check('the timeline still shows the due date', /Service flight/.test(due.label)&&due.etaDays>it.etaDays); check('the stop comes while a rocket can still be ordered', /^Time to order a rocket for/.test(it.label)&&it.etaDays>0, it);
  const b=JSON.stringify(state); stopItems(); attentionHTML(); check('looking changes nothing', JSON.stringify(state)===b); check('the button says the same', /Runs to Time to order/.test(alone(o.id,nextEventPreview).text));
  const start=absDay(), dueDay=promiseDueDay(o); alone(o.id,()=>{ runToNextEvent(); clear(); }); check('it stops on the day it said', absDay()-start===Math.ceil(it.etaDays), [absDay()-start,it.etaDays]); check('and says so', /Time to order/.test(_timeNote), _timeNote);
  { const at=o.expiresAbs; o.expiresAbs+=4; check('once for each job, even if its date moves later', alone(o.id,()=>stopItems().length===0)); o.expiresAbs=at; }
  state.activeMission=o.id; const p=autoSizePlan(missionById(o.id)); if(p.ok) applyAutoSize(); check('ordered that day', !!queueBuild(true,'q1')); check('no stop for it while it is being built', alone(o.id,()=>stopItems().length===0));
  let g=0; while(!hangarList().some(h=>h.missionId===o.id)&&g++<900) day(); const h=hangarList().find(x=>x.missionId===o.id); check('it is built in time', !!h&&absDay()<=dueDay, [absDay(),dueDay]); check('the clock can now call to fly it', alone(o.id,()=>stopItems().every(x=>/^Time to fly/.test(x.label))));
  _devForceOutcome='success'; const had=state.serviceDelivered||0; launchFromHangar(h.id,h.hullId,'r1'); for(let i=0;i<40&&(state.serviceDelivered||0)===had;i++) day(); check('and an order on the last call is delivered on time', (state.serviceDelivered||0)===had+1&&absDay()<=dueDay, [absDay(),dueDay]); }
{ fresh(); signPassiveContract('sat_weather'); const o=svc('sat_weather'); state.day=0; while(absDay()<promiseDueDay(o)-20) day(); check('too late to build: no stop on the way to the deadline', alone(o.id,()=>stopItems().length===0)&&alone(o.id,()=>datedItems().length===1)); }
{ fresh(); state.specialContract={missionId:'first_sat',bonus:5,title:'Rush order',deadlineAbs:absMonth()+14}; const it=alone('first_sat',()=>stopItems()[0]); check('a special contract calls in time as well', /^Time to order/.test(it.label)&&it.etaDays<alone('first_sat',()=>datedItems()[0]).etaDays); }
{ fresh(); signPassiveContract('sat_weather'); const o=svc('sat_weather'); state.activeMission=o.id; if(autoSizePlan(missionById(o.id)).ok) applyAutoSize(); queueBuild(true,'q2'); o.expiresAbs+=12; check('a rocket ordered early silences the call', alone(o.id,()=>datedItems().length===1&&stopItems().length===0)); }
{ fresh(); const k=calledJobs(); k.add('x'); newGame('engineer'); check('a new campaign has called for nothing', calledJobs().size===0); }
/* --- a customer walking out stops the clock; one missed delivery does not --- */
{ fresh(); signPassiveContract('sat_weather'); const o=svc('sat_weather'), c=state.passiveContracts.find(x=>x.id==='sat_weather'); beginTimeRun(); _timeInterrupted=false; serviceFlightMissed(o); check('one miss is in the log, not a stop', !_timeInterrupted&&/billed you/.test(JSON.stringify(state.log))); c.missed=SERVICE_MISS_LIMIT-1; serviceFlightMissed(o); check('losing the customer is a stop', _timeInterrupted); endTimeRun(''); check('with its reason', /cancelled/.test(_timeNote), _timeNote); }

/* --- counts from real play --- */
{ fresh(); state.career.use=undefined; stepTime(1); clear(); stepTime(1); clear(); const u=state.career.use; check('pressing on with nothing done is counted', u.runs===2&&u.straight===1, u); state.activeMission='sounding'; stepTime(1); clear(); check('doing something in between is not', u.runs===3&&u.straight===1, u);
  state.activeResearch={id:'kerosene',monthsLeft:9}; stepTime(1); clear(); check('starting research is doing something', u.straight===1, u); u.runs=3;
  state.tab='command'; setTab('finance'); setTab('rnd'); setTab('finance'); check('a page opened again unchanged is counted', u.pages===3&&u.same===1, u); setTab('rnd'); const n=u.same; advanceDays(1); setTab('finance'); check('a page is new after a day', u.same===n, u);
  timeAuto.unit='day'; stepTime(1); timeAuto.unit=null; check('the calendar running by itself is not a press', u.runs===3); check('shown with the career', /straight on/.test(careerPageHTML())&&/Pages opened/.test(careerText(state.career,'X'))); delete state.career.use; check('and a career without counts still shows', careerPageHTML().length>100&&careerText(state.career,'X').length>50); }
console.log(`interruptions: ${pass}/${pass+fail}`); if(fail) process.exitCode=1;
