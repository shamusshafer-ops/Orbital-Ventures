// OV-C6.7: The Knock, first version. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), body=()=>strip($('modalBody').innerHTML);
let rq=0; animEnabled=false;
const ENG=ENGINEERS.find(e=>e.specialty==='propulsion');
function start(){ newGame('engineer'); RESEARCH.forEach(r=>{ if((r.era||0)<=1) state.research[r.id]=true; }); state.year=1957; state.money=900; state.rep=200; state.activeMission='first_sat'; state.stages=[{eng:'methalox',count:3,prop:160},{eng:'methalox_vac',count:1,prop:28}]; state.staff.push(newHireRecord(ENG.id)); }
function build(){ queueBuild(true,'q'+(++rq)); let g=0; while(!hangarList().length&&g++<900) advanceDays(1); return hangarList()[0]; }
/* a past failure whose risk was accepted; `flaw` and `sense` set what is really wrong and how it will be sensed */
function accepted(flaw,sense,sub='propulsion'){ const inv=openInvestigation({m:missionById('first_sat'),flightExpense:4},{kind:'loss',subsystem:sub}); delete state.flaws[sub]; if(flaw) state.flaws[sub]=true; acceptInvestigationRisk(inv.id); if(sense!=null) inv.sense=sense; return inv; }
const go=h=>launchFromHangar(h.id,h.hullId,'f'+(++rq)), asked=()=>/asks you not to fly/.test(body());
function set(flaw,sense){ start(); const h=build(), inv=accepted(flaw,sense); hideModal(); $('modalBody').innerHTML=''; return {h,inv}; }

// ---------- who speaks up, and how often ----------
check('better engineers are right more often',knockChance(.9,true)>knockChance(.4,true)&&knockChance(.9,false)<knockChance(.4,false)); check('nobody always is',knockChance(1,true)<1&&knockChance(1,false)>0&&knockChance(0,true)<1);
check('a warning always means something',[0,.2,.5,.8,1].every(s=>knockChance(s,true)>=knockChance(s,false)));

// ---------- the question ----------
{ const {h,inv}=set(true,.01), money=state.money, day=absDay(), rnd=state.randomState, odds=readyHullActionView(h).quote.successProbability;
  check('the launch waits, and nothing is spent',go(h)===false&&asked()&&state.money===money&&absDay()===day&&!state.launchTxn&&hangarList().includes(h)); check('nothing is drawn at random',state.randomState===rnd);
  check('the odds are shown, unchanged, and said to leave it out',readyHullActionView(h).quote.successProbability===odds&&body().includes(`${Math.round(odds*100)}%`)&&/leave this warning out/.test(body())&&/Nobody always is/.test(body())&&!/undefined|NaN|null/.test(body()));
  check('it gives the normal price of an inspection',body().includes(fM(invProgramQuote(inv,'inspect').cost))); check('it does not say whether there is a flaw',!/there is a flaw|no flaw/i.test(body()));
  hideModal(); check('closing it answers nothing',state.knocks[0].answer===null); $('modalBody').innerHTML=''; go(h); check('and it is asked again, not decided again',asked()&&state.knocks.length===1);
  state=JSON.parse(JSON.stringify(state)); state.flaws={}; $('modalBody').innerHTML=''; go(hangarList()[0]); check('a reload keeps the same warning',asked()&&state.knocks.length===1);
  const n=state.flights||0; _devForceOutcome='success'; knockAnswer('fly',hangarList()[0].id,'fly'+(++rq)); let g=0; while((state.flights||0)===n&&state.launchTxn&&g++<20){ const d=state.launchTxn.decision; if(d&&d.kind==='weather') launchAnyway(state.launchTxn.id,d.revision); else break; }
  check('flying anyway flies',(state.flights||0)===n+1&&state.knocks[0].answer==='fly'&&state.money!==money); check('the record says what happened, without judging',state.annals.some(e=>/asked that .* not fly.*It flew\./.test(e.msg))); }
{ const {h,inv}=set(true,.01); go(h); const q=invProgramQuote(inv,'inspect'), m=state.money; check('standing down starts the inspection at its price',knockAnswer('down',h.id)&&inv.status==='open'&&inv.program.kind==='inspect'&&Math.abs(m-q.cost-state.money)<.011&&hangarList().includes(h)&&!state.launchTxn);
  advanceDays(40); check('the inspection finds the flaw, and the engineer was right',inv.finding==='flaw'&&state.knocks[0].found===true&&state.log.some(l=>/was right about the propulsion/.test(l.msg||''))); acceptInvestigationRisk(inv.id); check('a flaw everyone knows about brings no second warning',inv.sense===null&&(go(h),state.knocks.length===1)); }
{ const {h,inv}=set(false,.01); go(h); check('a false alarm looks the same',asked()); knockAnswer('down',h.id); advanceDays(40); check('and can be shown wrong',inv.closedWhy==='oneoff'&&state.knocks[0].found===false&&/0 right, 1 wrong/.test(knockPast(ENG.id))); }
{ const {h}=set(true,.01); go(h); state.money=.01; check('no money, no inspection',knockAnswer('down',h.id)===false&&state.knocks[0].answer===null&&hangarList().includes(h)); }

// ---------- when nobody knocks ----------
{ const {h,inv}=set(true,.999); go(h); check('silence is settled once too',!asked()&&inv.knock==='none'&&state.knocks.length===0); }
{ start(); const h=build(), inv=openInvestigation({m:missionById('first_sat'),flightExpense:4},{kind:'loss',subsystem:'propulsion'}); go(h); check('never about a risk not yet accepted',!inv.knock&&state.knocks.length===0); }
{ const {h,inv}=set(true,.01); state.staff=[]; go(h); check('an empty console says nothing, and stays undecided',!inv.knock&&state.knocks.length===0); }
{ start(); const h=build(), inv=accepted(true,.01,'docking'); go(h); check('never about a part this rocket does not carry',!inv.knock&&state.knocks.length===0); }
{ const {h}=set(true,.01); state.knocks=Array.from({length:KNOCK_MAX},()=>({who:ENG.id,answer:'fly',hull:'x',inv:'x',found:null})); go(h); check('only a handful in a campaign',state.knocks.length===KNOCK_MAX); }
{ const {h,inv}=set(true,.01); _delegBusy=true; try{ go(h); } finally{ _delegBusy=false; } check('a standing order is not stopped',!inv.knock&&state.knocks.length===0); }
{ start(); const seen=[]; for(let i=0;i<400;i++){ campaignRandom(); const r=state.randomState, inv={finding:null}; knockAccepted(inv); if(state.randomState!==r) seen.push(NaN); seen.push(inv.sense); } const mean=seen.reduce((a,b)=>a+b,0)/seen.length; check('the hidden number is spread evenly and draws nothing',Math.abs(mean-.5)<.06&&seen.every(x=>x>=0&&x<1)); }
{ start(); const m=curMission(), v=computeVehicle(), truth=f=>{ state.flaws=f?{propulsion:true}:{}; _hazardTruth=true; try{ return effectiveReliability(m,v,null,false); } finally{ _hazardTruth=false; } }, gap=truth(0)-truth(1); check('a real flaw is worth worrying about, and not a sentence',gap>.04&&gap<.12); }
console.log(`${pass}/${pass+fail} checks passed`); process.exit(fail?1:0);
