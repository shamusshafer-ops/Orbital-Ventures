// OV-C2.5: the bench brief (job, limiting requirement, previewed change, guide row), the Sounding Rocket lesson from
// the player's own rocket, Reach Space left to the player, usable parts first.
let pass=0, fail=0;
function check(name, cond){ if(cond){ pass++; } else { fail++; console.log('FAIL:', name); } }
{ const q=document.querySelector.bind(document); document.querySelector=s=>s==='.viewport'?null:q(s); }
_gameStarted=true;
const start=id=>{ newGame('engineer'); hideModal(); state.money=60; state.rep=60; state.completed={first_flight:true}; state.flights=1; state.activeMission=id; };
const bench=()=>{ renderBenchLaunch(); return document.getElementById('benchLaunch').innerHTML||''; };
const text=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
const design=()=>JSON.stringify([state.stages,state.boosters,state.activeMission,state.money]);

// order: job, limit, decision, quote, then history
start('sounding'); state.lastDebrief=null;
{ const h=bench(), at=x=>h.indexOf(x);
  check('job, limiting requirement, resize, commit and quote come in that order', at('bench-job')>=0 && at('bench-job')<at('bench-limit') && at('bench-limit')<at('benchResize') && at('benchResize')<at('class="launch"') && at('class="launch"')<at('id="goNoGo"')); }

// limits
{ const m=curMission(), v=computeVehicle(), l=benchLimit(m,v,null);
  check('the Sounding Rocket limit is Δv and it is short', l.title==='Δv' && !l.ok && Math.abs(l.have-v.totalDv)<1e-9 && l.need===effectiveReqDv(m));
  state.activeMission='first_flight'; const f=benchLimit(curMission(),computeVehicle(),null); check('a rocket that fits shows what is spare', f.ok && /to spare/.test(benchLimitHTML(f)));
  const heavy=Object.assign({},v,{liftoff:padMassCap()+50}); check('the pad limit is named', benchLimit(m,heavy,null).title==='Pad limit' && /too heavy/.test(benchLimitHTML(benchLimit(m,heavy,null))));
  const weak=Object.assign({},v,{totalDv:9000,twr:0.9}); check('too little thrust is named', benchLimit(m,weak,null).title==='Liftoff thrust' && !benchLimit(m,weak,null).ok);
  const p=MISSIONS.find(x=>x.profile&&!x.tanker); state.activeMission=p.id; const pm=curMission(), sim=simulateMission(pm), pl=benchLimit(pm,computeVehicle(),sim), bad=sim.legs.find(x=>!x.isru&&!x.pass);
  check('a multi-leg job names its first short leg', !bad || (pl.title===bad.name && !pl.ok)); }
{ let agree=true; for(const m of MISSIONS){ if(m.window||m.crew||m.stationVisit) continue; state.activeMission=m.id; const cm=curMission(), v=computeVehicle(), sim=cm.profile?simulateMission(cm):null, l=benchLimit(cm,v,sim), c=canLaunch(v,cm,sim);
    if(l&&!l.ok&&c.ok) agree=false; if(l&&l.ok&&/shortfall|falls short|Pad limit|≤ 1/.test(c.why||'')) agree=false; }
  check('the limit never disagrees with the launch check', agree); }

// Sounding Rocket lesson, computed from the actual design
start('sounding');
{ const before=design(), v=computeVehicle(), light=benchDvFor('first_flight').v, t=text(benchLessonHTML(curMission(),v));
  check('it compares this rocket with both payloads', t.includes(fI(light.totalDv)) && t.includes(fI(v.totalDv)) && t.includes('50 kg') && t.includes('100 kg') && light.totalDv>v.totalDv);
  const h=bench(), p=autoSizePlan(curMission());
  check('the preview shows tank, Δv, thrust, reliability and cost before applying', ['Tank, stage 1','Δv','Thrust to weight','reliability','build cost'].every(x=>h.toLowerCase().includes(x.toLowerCase())) && h.includes(`${p.from.toFixed(1)} t`) && h.includes(`${p.to.toFixed(1)} t`));
  check('drawing it changes nothing', design()===before);
  const cost=p.cost, twr=p.twr; applyAutoSize(); const a=computeVehicle(); check('the result is what the preview said', Math.abs(a.totalDv-p.dv)<1e-6 && Math.abs(a.twr-twr)<1e-6 && Math.abs(a.buildCost-cost)<1e-6);
  check('once applied the change is summed up', /Your changes so far: Δv \+/.test(text(bench())) && !/id="benchResize"/.test(bench())); }
start('sounding'); state.stages[0].prop=4;
{ const m=curMission(), v=computeVehicle(), b=design(), h=text(benchLessonHTML(m,v)), t=benchTrim(m,v);
  check('a rocket that already fits is told so', /still clears/.test(h) && /do not have to change/.test(h) && !/id="benchResize"/.test(bench()));
  state.stages[0].prop=t.to; const s=computeVehicle(); check('the smaller tank it quotes really flies the job, at that saving', s.totalDv>=effectiveReqDv(m) && Math.abs(v.buildCost-s.buildCost-t.saves)<0.006); state.stages[0].prop=4; check('and nothing was changed', design()===b); }
state.stages[0].prop=6; { const a=text(bench()); check('the lesson follows the player\'s own tank', a.includes(fI(computeVehicle().totalDv))); }
state.completed.sounding=true; check('the lesson ends once it has flown', benchLessonHTML(curMission(),computeVehicle())==='');

// Reach Space
start('reach_space'); state.completed.sounding=true;
{ const h=bench(), help=h.indexOf('<details class="bench-help"'), i=h.indexOf('id="benchResize"');
  check('Reach Space is left to the player', /This one is yours to solve/.test(h) && help>0 && (i<0||i>help) && !/bench-help"[^>]* open/.test(h));
  check('the way out is still there', i>help || h.indexOf('id="benchResizeNo"')>help);
  check('the debrief does not hand over the answer', !/one click/.test(nextBenchLineHTML()));
  state.completed.reach_space=true; check('afterwards the resize is offered normally', !/bench-help/.test(bench())); }

// guide row
start('sounding'); state.onboarding={seen:{debrief:true}}; state.tab='bench';
check('a step done here has no button', nextAction().missionId==='sounding' && benchGuideHTML().includes(esc(nextAction().title)) && !/coach-go/.test(benchGuideHTML()));
queueBuild(true,'x1'); /* cannot fly it: no order */ applyAutoSize(); queueBuild(true,'x2');
check('a step done elsewhere has one', nextAction().kind==='rollout' && (benchGuideHTML().match(/coach-go/g)||[]).length===1);
dismissCoach(); check('dismissing it works from the bench', benchGuideHTML()==='');
newGame('engineer'); hideModal(); state.tab='bench'; state.activeMission='first_flight'; onboarding().seen.job=true;
check('the checklist step shows with its place', /First Flight 1\/6/.test(benchGuideHTML()) && /pay for the rocket now/.test(benchGuideHTML()));

// parts
{ const short=renderPartsPalette(), n=PARTS_LOCKED(); check('locked parts are out of the way at first', !/part-card locked/.test(short) && short.includes(`${n} locked`));
  toggleBenchCatalog(); const full=renderPartsPalette(); check('the full catalog is one click away', (full.match(/part-card locked/g)||[]).length===n && /Show only parts I can use/.test(full)); toggleBenchCatalog();
  check('parts can be used from the keyboard', /role="button" tabindex="0"[^>]*onkeydown/.test(short)); }
function PARTS_LOCKED(){ return Object.values(PART_CATEGORIES).flatMap(c=>partsInCategory(c.id)).filter(d=>!d.phys.isPayload&&!partAvailable(d)).length; }

// ready hull: its design is settled
start('first_flight'); queueBuild(true,'r1'); for(let i=0;i<400&&!hangarList().length;i++) advanceDays(1);
state.stages[0].prop=9; { const h=bench(); check('a finished rocket shows its own figures and no edits', !/benchEdits|benchResize"/.test(h) && !text(h).includes(fI(computeVehicle().totalDv)+' m/s of')); }

// readout
start('sounding'); renderReadout(); { const h=document.getElementById('readoutCard').innerHTML||''; check('the long analysis folds away with its warnings counted', /<details class="readout-more" data-fold="analysis"><summary>Full analysis · \d+ warning/.test(h)); state.uiLayer='expert'; renderReadout(); check('Expert starts with it open', /data-fold="analysis" open/.test(document.getElementById('readoutCard').innerHTML||'')); }
console.log(`Bench brief: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
