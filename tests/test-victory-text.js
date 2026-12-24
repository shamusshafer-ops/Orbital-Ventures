// OV-C1.5. Victory screens state the achieved event and a next step the player can really take.
let pass=0,fail=0;
function check(label,ok){ if(ok) pass++; else {fail++;console.log('FAIL:',label);} }
const DEV=/\bM\d[a-z]*(-[ivx]+)?\b|\bCE\d|\bOV-C|\bslice\b|roadmap|core loop|next milestone|coming next|this build/i;
const realShow=showModal; let html='';
showModal=(h,v)=>{ html=h; return realShow(h,v); };
const all={first_sat:()=>victory(),endurance:()=>victoryM2(),luna_orbit:()=>victoryM3a(),luna_landing:()=>victoryM3aii(),
  mars_orbit:()=>victoryM3b(),depot:()=>victoryM3bii('depot'),isru:()=>victoryM3bii('isru')};

// Young, stalled and complete campaigns: no development wording, and the next step is the advisor's current one.
for(const [stage,setup] of Object.entries({
  young:()=>{ state.rep=60; state.completed={first_flight:true,first_sat:true}; },
  broke:()=>{ state.money=0; state.rep=60; state.completed={first_flight:true,first_sat:true}; },
  finished:()=>{ MISSIONS.forEach(m=>{state.completed[m.id]=true;}); RESEARCH.forEach(r=>{state.research[r.id]=true;}); }})){
  for(const [id,show] of Object.entries(all)){
    newGame('engineer'); setup(); show();
    const rec=recommendedAction();
    check(`${stage}/${id}: no development text`,!DEV.test(html)&&!DEV.test(frontPages()[0].headline+frontPages()[0].dek));
    check(`${stage}/${id}: next step is current`,rec.kind==='advance'?!/Next step/.test(html):html.includes(`Next step · <b>${rec.title}</b>`));
    check(`${stage}/${id}: never offers a completed mission`,!MISSIONS.some(m=>state.completed[m.id]&&html.includes(`<b>Launch: ${m.name}</b>`)));
    check(`${stage}/${id}: files one front page`,(()=>{const n=frontPages().length; show(); return frontPages().length===n;})());
  }
}

// Copy follows the route flown, even if the player picks another route afterwards.
newGame('engineer');
const arch=(id,a)=>Object.assign({},missionById(id),MISSION_ARCH[id].find(x=>x.id===a),{id});
victoryM3aii(arch('luna_landing','direct')); check('direct ascent claims no lander',/no separate lander/.test(html)&&!/descent stage/.test(html));
victoryM3aii(arch('luna_landing','lor')); check('lunar rendezvous describes the lander',/descent stage/.test(html));
{ const m=missionById('mars_orbit'), t=tripChoices(windowsFor(m.id)[0].abs,tripTerms(m)).slice(-1)[0]; victoryM3b(tripMission(m,t)); check('the Mars trip reports its own duration',t.days!==m.days&&html.includes(t.days+' days')&&!/950|520/.test(html)); }

// The shipped settlement reaches the screen.
newGame('engineer'); _gameStarted=true; animEnabled=false; state.launchPolicy='nominal'; state.randomState=42;
state.company='<b>Acme</b>'; state.money=500; state.rep=60; state.activeMission='first_sat';
Object.assign(state.unlocked,{kerolox_mk1:true}); state.sigma=0.04;
state.stages=[{eng:'kerolox_mk1',count:3,prop:60},{eng:'kerolox_mk1',count:1,prop:12},{eng:'kerolox_mk1',count:1,prop:3}];
const order=queueBuild(true,'vic'); for(let i=0;order&&i<600&&!hangarList().length;i++) advanceDays(1);
const h=hangarList()[0]; check('a satellite rocket can be built',!!h);
if(h){ _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'vic-fly');
  check('First Satellite shows the orbit screen once',state.won&&state.completed.first_sat&&/Orbit achieved/.test(html));
  check('the company name is escaped',html.includes('&lt;b&gt;Acme')&&!html.includes('<b>Acme'));
  check('it looks past the mission just flown',/Next step · <b>/.test(html)&&!/<b>Launch: First Satellite/.test(html)); }
showModal=realShow;
console.log(`${pass}/${pass+fail} checks passed`);
process.exitCode=fail?1:0;
