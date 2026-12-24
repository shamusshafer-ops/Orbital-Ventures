// OV-C2.3: the opening path Headquarters → Commercial → Engineering → Production → Operations → result →
// Headquarters, walked once with a loss and once with a success, using only the buttons each page renders.
let pass=0, fail=0;
function check(name, cond){ if(cond){ pass++; } else { fail++; console.log('FAIL:', name); } }
const _els={}, _get=document.getElementById.bind(document);
document.getElementById=id=>_els[id]||(_els[id]=_get(id));
_gameStarted=true;
{ const q=document.querySelector.bind(document); document.querySelector=s=>s==='.viewport'?null:q(s); } /* no fade: setTab switches at once */
const html=id=>String(document.getElementById(id).innerHTML||'');
const page=()=>html({commercial:'commercialJobs',production:'productionPage',operations:'operationsPage',bench:'benchLaunch',command:'ccStrip'}[state.tab]);
/* press a button the page really offers: its handler must be in the rendered HTML and not disabled */
function press(re,what){
  const b=(page().match(/<button[^>]*>/g)||[]).find(x=>re.test(x));
  check(`${what}: the button is on the ${state.tab} page`, !!b); if(!b) return false;
  check(`${what}: it is enabled`, !/\sdisabled/.test(b));
  const code=b.match(/onclick="([^"]*)"/)[1].replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&');
  eval(code); return true;
}
const campaign=()=>{ const s=JSON.parse(JSON.stringify(state)); delete s.tab; delete s.onboarding; delete s.crisisArchive; delete s.career; delete s.build; /* the career record counts pages opened; the bench draws its part graph on first view */ return JSON.stringify(s); };
function settle(){
  for(let i=0;i<12&&state.launchTxn;i++){ const tx=state.launchTxn, d=tx.decision;
    if(d&&d.selected==null&&d.kind==='weather') launchAnyway(tx.id,d.revision);
    else if(d&&d.selected==null&&d.kind==='live') resolveLiveCall(true,tx.id,d.revision);
    else if(tx.phase==='presentation') dismissAnim(); else break; }
}
function walk(outcome){
  newGame('engineer'); state.money=60; setTab('command'); render();
  const L=`[${outcome}] `;
  const before=campaign();
  for(const t of ['commercial','production','operations','bench','command']){ setTab(t); check(L+`looking at ${t} changes nothing in the campaign`, campaign()===before); }
  setTab('commercial');
  check(L+'Commercial shows the first job', page().includes('data-job="first_flight"'));
  check(L+'…with what it pays, what it costs and what a loss leaves', /Pays on success/.test(page())&&/Costs to fly/.test(page())&&/If it is lost/.test(page()));
  const j=jobView(missionById('first_flight')), g=(state.activeMission='first_flight', launchGoNoGo());
  check(L+'the job card and the go/no-go block agree', j.odds===g.odds.success&&j.ifLost===g.money.after&&j.net===g.economics.net);
  press(/selectMission\('first_flight'\)/,L+'take the job');
  check(L+'the job opens Engineering with its payload selected', state.tab==='bench'&&state.activeMission==='first_flight');
  render(); const cash=state.money;
  press(/class="launch"[^>]*onclick="launch\(/,L+'order the rocket');
  check(L+'the order is paid and on the line', buildQueueList().length===1&&state.money<cash);
  render(); press(/setTab\('production'\)/,L+'follow the order');
  check(L+'Production leads with the order', state.tab==='production'&&/is being built/.test(page())&&/Already paid/.test(page()));
  press(/advanceToRollout/,L+'advance to rollout');
  for(let i=0;i<400&&!hangarList().length;i++) advanceDays(1);
  check(L+'the hull is finished', hangarList().length===1&&state.flights===0);
  setTab('production'); press(/setTab\('operations'\)/,L+'go to Operations');
  const hull=hangarList()[0];
  check(L+'Operations names the hull and its go/no-go', page().includes(hull.hullId)&&page().includes(`id="goNoGo-${hull.hullId}"`)&&/if successful/.test(page()));
  _devForceOutcome=outcome;
  press(/launchFromHangar/,L+'fly it'); settle();
  check(L+'the flight settled', state.flights===1&&!state.launchTxn&&!!state.lastDebrief);
  check(L+'the result returns to Headquarters', state.tab==='command');
  render();
  check(L+'Headquarters leads with the result', page().startsWith('<div class="cc-result">')&&page().includes('id="lastFlightCard"'));
  check(L+'the hull is gone from Operations', !hangarList().length);
  return state.lastDebrief;
}
{ const d=walk('success');
  check('[success] is recorded as a success', d.success);
  check('[success] the result shows the new balance', page().includes(fM(state.money)));
  check('[success] Sounding Rocket is open in Commercial', (setTab('commercial'), page().includes('data-job="sounding"')));
  setTab('command'); dismissDebrief();
  check('[success] dismissing the result brings back the summaries', /Venture overview/.test(page())&&!/lastFlightCard/.test(page()));
}
{ const d=walk('loss');
  check('[loss] is recorded as a loss', !d.success&&!!d.subsystem);
  check('[loss] the result names the failed part and the balance', page().includes((SUBSYS_LABEL[d.subsystem]||d.subsystem).toLowerCase())&&page().includes(fM(state.money)));
  check('[loss] one next action is offered, by the checklist beside the result', /coach-go/.test(coachHTML())&&!/coach-go|NEXT MOVE/.test(page()));
  dismissCoach(); render(); check('[loss] with the checklist hidden the result card offers it', /coach-go/.test(page())); restartCoach();
  check('[loss] the job is still open in Commercial', (setTab('commercial'), page().includes('data-job="first_flight"')));
}
/* several finished hulls: ids stay unique, a stale contract is explained, and pricing never leaks into the campaign */
{ newGame('engineer'); state.money=200; state.activeMission='first_flight'; queueBuild(true,'p1'); queueBuild(true,'p2');
  for(let i=0;i<900&&hangarList().length<2;i++) advanceDays(1);
  setTab('operations');
  const ids=(page().match(/id="goNoGo-[^"]*"/g)||[]);
  check('two finished hulls each get their own go/no-go', hangarList().length===2&&ids.length===2&&new Set(ids).size===2);
  newGame('engineer'); state.money=60; state.activeMission='first_flight'; queueBuild(true,'d1');
  const said=rolloutDate(buildQueueList()[0]); check('Up Next lists a fresh order', outlinerItems().some(x=>x.icon==='🏭'));
  for(let i=0;i<400&&!hangarList().length;i++) advanceDays(1);
  check(`the promised rollout date holds (said ${said}, was ${dayToDate(absDay())})`, said===dayToDate(absDay()));
  state.rep=4; const no=(state.stages[0].prop=0.5, jobCardHTML(missionById('sounding')));
  check('a job the rocket cannot fly shows the reason, not a forecast', /can’t do it/.test(no)&&!/Chance of success|If it works/.test(no)&&/Pays on success/.test(no));
  const active=state.activeMission; commercialJobsHTML(); check('pricing jobs restores the selected mission', state.activeMission===active);
}
console.log(`\nOpening path: ${pass} passed, ${fail} failed`);
if(fail) process.exitCode=1;
