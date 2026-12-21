// OV-C2.4: one recommended action, one inbox, a dated timeline with a cash low point, and a reason for every stop.
let pass=0, fail=0;
function check(name, cond){ if(cond){ pass++; } else { fail++; console.log('FAIL:', name); } }
{ const q=document.querySelector.bind(document); document.querySelector=s=>s==='.viewport'?null:q(s); }
_gameStarted=true;
const near=(a,b,t=0.02)=>Math.abs(a-b)<=t;
const start=()=>{ newGame('engineer'); hideModal(); state.money=60; state.activeMission='first_flight'; };
const roll=()=>{ for(let i=0;i<400&&!hangarList().length;i++) advanceDays(1); };

// one recommended action
start(); state.flights=1; state.onboarding={seen:{debrief:true}}; /* past the checklist */
check('the same card serves every view density', ['basic','advanced','expert'].every(l=>{ state.uiLayer=l; return coachMode()==='next'; }));
check('a job with no rocket: prepare it', nextAction().kind==='launch' && /^Prepare /.test(nextAction().title));
queueBuild(true,'a1'); check('ordered: advance to rollout, with a date', nextAction().kind==='rollout' && nextAction().detail.includes(rolloutDate(buildQueueList()[0])));
roll(); { const h=hangarList()[0], a=nextAction(); check('finished: decide whether to fly that exact hull', a.kind==='fly' && a.action===`goToHull('${h.hullId}')`);
  const before=JSON.stringify([state.money,state.flights,hangarList().length]); eval(a.action);
  check('following it opens Operations and flies nothing', state.tab==='operations' && JSON.stringify([state.money,state.flights,hangarList().length])===before); }
check('the Mission section repeats it and adds no other', railMissionHTML().includes(esc(nextAction().title)) && (railMissionHTML().match(/<button/g)||[]).length===1);
render(); check('the left rail no longer carries a second recommendation', !/What to do next/.test(document.getElementById('ccLeft').innerHTML||''));
dismissCoach(); check('dismissed advice stays away', coachMode()===null); render(); check('…across redraws', coachMode()===null);
{ const s=JSON.stringify({v:SAVE_VERSION,state}); applyLoadedSave(JSON.parse(s)); _gameStarted=true; check('…and a reload', coachMode()===null); }
state.hangar=[]; check('different advice comes back', coachMode()==='next');

// inbox
start(); queueBuild(true,'b1'); queueBuild(true,'b2'); for(let i=0;i<900&&hangarList().length<2;i++) advanceDays(1);
{ const hulls=hangarList().map(h=>h.hullId), list=inboxItems();
  check('every finished rocket is listed once', hulls.length===2 && hulls.every(id=>list.filter(x=>x.key==='hull|'+id).length===1));
  check('keys are unique', new Set(list.map(attentionKey)).size===list.length);
  const token=orbitUiToken('hull|'+hulls[1]); state.tab='command'; followAttention(token); check('a rocket item opens Operations', state.tab==='operations');
  state.hangar=state.hangar.filter(h=>h.hullId!==hulls[1]); state.tab='command';
  check('a stale item opens nothing and says so', followAttention(token)===false && state.tab==='command' && /already been settled/.test(_timeNote)); }
{ const real=outlinerItems; let went='';
  outlinerItems=()=>[{icon:'!',label:'Later',etaDays:40,go:()=>went='later'},{icon:'!',label:'Crisis 40% severity',etaDays:0,color:'var(--bad)',go:()=>went='crisis'},{icon:'!',label:'Crisis 40% severity',etaDays:0,color:'var(--bad)',go:()=>{}},{icon:'📦',label:'Steel on sale',etaDays:0,routine:true,go:()=>{}},{icon:'◇',label:'Pod',etaDays:Infinity,etaText:'in orbit',kind:'orbit-asset',go:()=>{}}];
  check('duplicates collapse and danger comes first', inboxItems().filter(x=>/Crisis/.test(x.label)).length===1 && /Crisis/.test(inboxItems()[0].label));
  check('routine notices are grouped, not in the inbox', routineItems().length===2 && !inboxItems().some(x=>/sale|Pod/.test(x.label)));
  const html=attentionHTML(); check('they sit in a closed group', /<details class="att-more" data-fold="routine"><summary>2 routine/.test(html));
  const token=orbitUiToken(attentionKey(outlinerItems()[1])); outlinerItems=()=>[{icon:'!',label:'Crisis 55% severity',etaDays:0,color:'var(--bad)',go:()=>went='moved'}];
  followAttention(token); check('a changing percentage does not break the link', went==='moved'); outlinerItems=real; }

// cash low point
start(); { const f=cashForecast(), net=liveRecurringEconomy().net; check('with nothing ordered the line is cash plus a year of today’s net', near(f.points[f.points.length-1].cash,60+net/DAYS_PER_MONTH*365)); }
queueBuild(true,'c1'); { const f=cashForecast(), o=buildQueueList()[0], bill=flightBillsDue()[0].bill, day=Math.ceil(o.monthsLeft*DAYS_PER_MONTH), i=f.points.findIndex((p,k)=>k&&p.day===day&&f.points[k-1].day===day);
  check('an ordered rocket’s flight bill lands on its rollout day', i>0 && near(f.points[i-1].cash-f.points[i].cash,bill)); 
  const said=f.points[i-1].cash; roll(); check('the forecast matches the cash that day', near(said,state.money,0.06)); }
start(); state.passiveContracts=[{id:PASSIVE_CONTRACT_DEFS[0].id,income:5,monthsLeft:4}]; { const f=cashForecast(), p=f.points.find(x=>x.day>0); check('income stops when its contract ends', p.day===Math.ceil(4*DAYS_PER_MONTH) && f.points[f.points.length-1].cash<p.cash+0.01); }
start(); state.money=0.5; { const f=cashForecast(), net=liveRecurringEconomy().net, d=0.5/(-net/DAYS_PER_MONTH);
  check('it names the day the money runs out', net<0 && Math.abs(f.broke-d)<=1 && cashLowHTML(f).includes('runs out about '+shortDate(f.broke))); }
{ const b=JSON.stringify([state.stages,state.activeMission,state.money,state.randomState]); attentionHTML(); check('drawing it changes nothing', JSON.stringify([state.stages,state.activeMission,state.money,state.randomState])===b); }

// stops
start(); state.activeResearch={id:'test_program',monthsLeft:0.2}; runToNextEvent();
check('a stop names what finished', /^Stopped .*Research finished: /.test(_timeNote)); check('…and is on screen', attentionHTML().includes(esc(_timeNote)));
hideModal(); start(); queueBuild(true,'d1'); const said=nextEventPreview(); check('the preview names the target, its date and the running cost', /^Runs to .*First Flight/.test(said.text) && /Running costs \$/.test(said.text));
runToNextEvent(); check('rollout stops with the rocket named', /Rolled out: .*First Flight/.test(_timeNote)); 
{ const n=_timeNote; showModal('<h2>Settings</h2>'); hideModal(); check('opening a dialog yourself is not a stop', _timeNote===n); }
stepTime(1); check('an ordinary day clears the old reason', !/Rolled out/.test(_timeNote));
{ start(); const real=outlinerItems; const day=absDay(); outlinerItems=()=>[{icon:'!',label:'Standing',etaDays:0,go:()=>{}},{icon:'!',label:'Dated',etaDays:12-(absDay()-day),go:()=>{}}];
  runToNextEvent(); check('a standing item does not redirect "next event", which lands on the day', absDay()-day===12 && /Reached: Dated/.test(_timeNote)); outlinerItems=real; }
{ start(); state.specialContract={missionId:'first_flight',bonus:1,title:'Test job',deadlineAbs:absMonth()+2}; const it=datedItems().find(x=>/Test job/.test(x.label)), day=absDay(), want=Math.ceil(it.etaDays); if(datedItems()[0]===it||datedItems()[0].label===it.label) runToNextEvent();
  check('a deadline is not run past', absDay()-day<=want+1); }
{ start(); queueBuild(true,'e1'); check('Up Next and Production promise the same day', shortDate(datedItems().find(x=>x.icon==='🏭').etaDays)===rolloutDate(buildQueueList()[0]).replace(' '+state.year,'')); }
{ start(); state.money=1; const day=absDay(); check('running low on cash is a forecast, not a destination', outlinerItems().some(x=>/runway/.test(x.label)) && !datedItems().some(x=>/runway/.test(x.label)));
  runToNextEvent(); check('with nothing scheduled, next event moves at most 30 days', absDay()-day<=30); advanceDays(2); check('a stop reason goes once the date moves', !/time-note/.test(attentionHTML())); }
newGame('engineer'); check('a new campaign starts with no old reason', _timeNote==='');
console.log(`\nAttention: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
