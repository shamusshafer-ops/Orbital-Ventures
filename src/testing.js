/* ---------- OV-C4.3: one view of testing and evidence ----------
   Every way to raise the odds, for one rocket and its job, side by side: what it applies to, what it costs, how long it takes and
   what it does to this flight after every limit. Two questions are kept apart: will the rocket work, and will something on the
   way need a decision. Figures come from the same calculation as the go/no-go, with one thing changed and then put back.
   Nothing here is a second way to test: each button calls the function the bench already uses. */
let _testSubject='bench';
function resetTestingPage(){ _testSubject='bench'; }
function setTestSubject(id){ _testSubject=id; render(); }
function testSubjects(){ return [{id:'bench',name:'Your bench'},...hangarList().filter(h=>missionById(h.missionId)).map(h=>({id:h.id,rec:h,name:`${rocketName(h.hullId)}, finished`})),...buildQueueList().filter(o=>o.kind!=='station-module'&&missionById(o.missionId)).map(o=>({id:o.id,rec:o,name:`${o.name}, being built`}))]; }
function testSubject(){ const l=testSubjects(); return l.find(s=>s.id===_testSubject)||l[0]; }
function withSubject(s,read){ return s.rec?withOrderSpec(s.rec,read):read(); }

/* --- odds, and what holds them down --- */
function oddsNow(){ const m=curMission(), v=computeVehicle(); return shownOdds(m,v,m.profile?simulateMission(m):null); }
function oddsIf(change){ return whatIf(change,oddsNow); }
/* The limits that make some tests worthless: how reliable the company can be at all, and what the engineering teams allow. */
function oddsLimits(){
  const m=curMission(), v=computeVehicle(), sim=m.profile?simulateMission(m):null, ceil=teamRelCeiling(), free=effectiveReliability(m,v,sim,!!(m.crew>0),undefined,true), odds=shownOdds(m,v,sim);
  return {odds,free,team:ceil<1&&free>odds+1e-9?odds:null,process:v.processRel>=diff().relCap-1e-9?diff().relCap:null,maturity:v.hardware.factor};
}

/* --- the choices --- */
const TEST_USEFUL=0.005; /* less than half a point does not show in any figure */
/* Each choice: scope, what it applies to, cost, days, odds after (or a range), and whether it can be chosen for this rocket. */
function testChoices(s){
  return withSubject(s,()=>{
    const m=curMission(), now=oddsNow(), out=[], fixed=!!s.rec, spec=s.rec&&s.rec.spec||{}, level=state.testLevel||0, add=o=>out.push(Object.assign({can:true,why:'',note:'',act:'',label:'',after:now,kind:'odds'},o,{gain:(o.gain!==undefined?o.gain:(o.after===undefined?now:o.after)-now)}));
    const mix=(p,a,b)=>p*a+(1-p)*b, busy=whatIf({},()=>ordinaryActionsSuspended()), afford=c=>state.money+1e-6>=c;

    /* engine stand */
    const stand=canStaticFire(), eng=state.stages[0]&&state.stages[0].eng;
    if(eng){ const p=staticFireCleanChance(eng), room=staticFireRoom(eng), clean=room?oddsIf({engineHeritage:Object.assign({},state.engineHeritage,{[eng]:engineHeritageFlights(eng)+1})}):now, fault=oddsIf({staticFixBonus:STATIC_FIX_BONUS,staticFixEng:eng}), armed=staticFixFor(m)>0;
      add({id:'stand',scope:'Engine',name:'Fire an engine on the stand',applies:`${ENGINES[eng].name}, on any rocket that uses it`,cost:STATIC_FIRE_COST,days:0,after:mix(p,clean,fault),range:[clean,fault],can:stand.ok&&!busy,why:stand.why||'',act:'staticFire()',label:'Fire it',
        note:`${Math.round(p*100)}% chance of a clean burn, which ${room?`counts as one flight for the engine (${STATIC_HERITAGE_CAP-room} of ${STATIC_HERITAGE_CAP} used)`:`teaches nothing more: this engine has had all ${STATIC_HERITAGE_CAP}`}. Otherwise it finds a fault, and the fix helps the next launch that uses the engine.${armed?' A fix is already waiting for its next launch.':''}`}); }

    /* this order */
    const tests=goTestOptions(m), base=launchCarryFor(m,0);
    for(const t of tests.slice(1)) add({id:'test'+t.level,scope:'This rocket',name:t.level===1?'Static fire before launch':'Uncrewed test flight first',applies:s.rec?`${s.name.split(',')[0]} only`:'the rocket you order next, one launch',cost:t.cost,carry:round2(launchCarryFor(m,t.level)-base),days:daysFor(t.months),after:t.odds,gain:t.odds-tests[0].odds,from:tests[0].odds,on:level===t.level,can:!fixed&&!t.locked,why:fixed?'Set when it was ordered':t.locked?'Needs Flight Qualification research':'',act:`setTestLevel(${level===t.level?0:t.level})`,label:level===t.level?'Remove':'Add to the order',
      note:`Also counts as ${TEST_QUAL_CREDIT[t.level]} flights for new engines and ${plural(PART_TEST_CREDIT[t.level],'flight')} for advanced parts, on that launch only.`});

    /* investigations */
    const carried=new Set(subsystemFragilities(m,computeVehicle(),m.profile?simulateMission(m):null,!!(m.crew>0)).map(f=>f.key));
    for(const inv of (state.investigations||[]).filter(i=>i.status==='open')){ const sub=(SUBSYS_LABEL[inv.sub]||inv.sub).toLowerCase(), has=carried.has(inv.sub), running=inv.program&&!inv.program.done, belief=Object.assign({},state.flawBelief), clear=Object.assign({},belief); delete clear[inv.sub]; const applies=`${sub}, on every rocket that has it${has?'':'. This one does not'}`;
      if(running){ add({id:inv.id,scope:'Investigation',name:`${INV_PROGRAMS[inv.program.kind].label} (${sub})`,applies,cost:null,days:Math.max(0,inv.program.doneAbs-absDay()),can:false,why:`Results ${dayToDate(inv.program.doneAbs)}`,kind:'waiting'}); continue; }
      for(const q of investigationActions(inv)){ const good=oddsIf({flawBelief:clear}), bad=oddsIf({flawBelief:Object.assign({},belief,{[inv.sub]:1})}), n=invTestFlights();
        const o=q.kind==='inspect'?{after:now,range:[good,bad],kind:'learn',note:`${Math.round((1-inv.est)*100)}% chance it clears the ${sub}. It finds out; it fixes nothing.`}
          :q.kind==='test'?{after:oddsIf({subsysTest:Object.assign({},state.subsysTest,{[inv.sub]:{mult:INV_TEST_MULT,flights:n}})}),note:`Halves ${sub} failures for the next ${n} flights that carry it. A flaw stays.`}
          :{after:oddsIf({flawBelief:clear,subsysTrim:Object.assign({},state.subsysTrim,{[inv.sub]:Math.max(INV_TRIM_FLOOR,round2(((state.subsysTrim||{})[inv.sub]||1)*INV_TRIM))})}),note:`Removes a flaw if there is one, and makes ${sub} failures ${Math.round((1-INV_TRIM)*100)}% rarer for good.`};
        add(Object.assign({id:inv.id+q.kind,scope:'Investigation',name:`${q.label} (${sub})`,applies,cost:q.cost,days:Math.round(q.months*DAYS_PER_MONTH),can:afford(q.cost)&&!busy,why:afford(q.cost)?'':'Not enough cash',act:`startInvestigationProgram('${inv.id}','${q.kind}')`,label:'Start'},o)); } }

    /* company research that is meant to raise the odds */
    for(const r of RESEARCH.filter(r=>researchNodeState(r)==='available'&&r.effect&&(r.effect.reliability||r.effect.hazard||RESEARCH_QUAL_CREDIT[r.id]))){ const sci=Math.max(0,Math.ceil(sciGateCost(r)-(state.science||0)));
      add({id:r.id,scope:'Company',name:r.name,html:true,applies:'every rocket, for good',cost:rdCostOf(r),days:researchDays([r]),after:oddsIf(withResearch([r.id])),can:!busy,why:'',act:`setTab('rnd');selectResearch('${r.id}')`,label:'Open Research',note:sci?`It needs ${sci} more science.`:state.activeResearch?'It starts after the project now running.':''}); }
    return {m,now,rows:out};
  });
}
/* Running costs while a launch is prepared, for one test level. */
function launchCarryFor(m,level){ return whatIf({testLevel:level},()=>{ const v=computeVehicle(), sim=m.profile?simulateMission(m):null; return launchCommitmentQuote(m,v,sim,false).launchCarry; }); }

/* --- the page --- */
const pct1=x=>`${Math.round(x*100)}%`;
function gainText(o){
  if(o.kind==='waiting') return ['—','']; if(o.kind==='learn') return Math.abs(o.range[0]-o.range[1])<TEST_USEFUL?['No change to this flight','--muted']:[`${pct1(o.range[0])} if cleared, ${pct1(o.range[1])} if not`,'--readout'];
  if(o.range){ const [a,b]=o.range, now=o.after-o.gain; if(Math.max(a,b)-now<TEST_USEFUL) return ['No change to this flight','--muted']; return [`${pct1(a)} if clean, ${pct1(b)} if it finds a fault`,'--ok']; }
  if(o.gain<TEST_USEFUL) return [o.gain<=-TEST_USEFUL?`${pct1(o.after-o.gain)} → ${pct1(o.after)}`:'No change to this flight',o.gain<=-TEST_USEFUL?'--bad':'--muted'];
  return [`${pct1(o.from===undefined?o.after-o.gain:o.from)} → ${pct1(o.after)}`,'--ok'];
}
function testHelps(o){ return o.kind==='odds'&&(o.range?Math.max(...o.range)-(o.after-o.gain):o.gain)>=TEST_USEFUL; }
function testingVerdict(c,lim){
  const m=c.m, ready=c.rows.filter(o=>o.kind==='odds'&&!o.on&&o.can&&o.cost>0&&o.gain>=TEST_USEFUL&&o.scope!=='Company'&&state.money+1e-6>=o.cost), best=ready.sort((a,b)=>b.gain/b.cost-a.gain/a.cost)[0], left=`${pct1(1-c.now)} of flights like this would still fail.`;
  if(lim.team!==null) return [`Your engineering teams hold every flight to ${pct1(lim.team)}. Without that limit this one would be at ${pct1(lim.free)}, so most tests add nothing until you hire.`,'--warn'];
  if(best) return [`Best value now: ${best.html?best.name:esc(best.name.toLowerCase())}, about ${Math.max(1,Math.round(best.gain*100))} point${Math.round(best.gain*100)>1?'s':''} for ${fM(best.cost)}.`,'--ok'];
  return [`No test you can start now would change this flight. ${left}`,'--muted'];
}
function testTableHTML(rows){
  const td=(v,c,l)=>`<td data-l="${l}"${c?` style="color:var(${c})"`:''}>${v}</td>`;
  return `<table class="cmp-table test-table"><thead><tr>${['Test','Applies to','Cost','Time','Chance of success',''].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(o=>{ const [g,c]=gainText(o);
    return `<tr class="cap-row"><th scope="row"><b>${o.html?o.name:esc(o.name)}</b>${o.on?' <span class="pill active">added</span>':''}</th>${td(esc(o.applies),'','For')}${td(o.cost===null?'paid':`${fM(o.cost)}${o.carry>=0.005?`<br><span class="dim">+${fM(o.carry)} running costs</span>`:''}`,'','Cost')}${td(o.days?plural(o.days,'day'):'none','','Time')}${td(g,c,'Chance')}<td>${o.can&&o.act?`<button class="btn${o.on?' ghost':''}" type="button" onclick="${o.act}">${o.label}</button>`:`<span class="dim">${esc(o.why)}</span>`}</td></tr>${o.note?`<tr class="cap-note"><td colspan="6">${o.note}</td></tr>`:''}`; }).join('')}</tbody></table>`;
}
function testScopesHTML(c){
  const groups=[['Engine','Engine stand','One engine type. What it learns stays with the engine.'],['This rocket','Before this launch','One order, one launch. Paid with the flight.'],['Investigation','After a failure','One part of the rocket, wherever you fly it.'],['Company','Company research','Permanent, for every rocket.']];
  return groups.map(([k,h,sub])=>{ const rows=c.rows.filter(o=>o.scope===k); if(!rows.length) return k==='Investigation'?`<h3>${h}</h3><p class="muted">Nothing is open. A failed flight opens one.</p>`:'';
    const main=k==='Company'?rows.filter(testHelps):rows, rest=k==='Company'?rows.filter(o=>!testHelps(o)):[]; main.sort((a,b)=>k==='Company'?b.gain-a.gain:0);
    return `<h3>${h}</h3><p class="muted">${sub}</p>${main.length?testTableHTML(main):''}${rest.length?`<details class="att-more" data-fold="no-gain"><summary>${rest.length} that would not change this flight</summary>${testTableHTML(rest)}</details>`:''}`; }).join('');
}
/* Interruptions: decided by crew, mission and controllers, never by the hardware. */
function interruptionHTML(s){
  return withSubject(s,()=>{ const m=curMission(), rd=flightReadiness(m), on=!!state.rehearsal, cost=rehearsalCost(m), same=Math.abs(oddsIf({rehearsal:true})-oddsIf({rehearsal:false}))<1e-9, cut=ctrlAnomScore()*CTRL_ANOMALY_CUT_MAX;
    const body=!(rd.anomaly>0)?'<p class="muted">Nothing on this job can interrupt the flight, so there is nothing to rehearse.</p>'
      :`${fleetFactsHTML([['Chance of an interruption',on?`${pct1(rd.anomaly)} → ${pct1(rd.anomalyRehearsed)}, rehearsed`:pct1(rd.anomaly)],cut>=0.005?['Your flight controllers already cut it by',pct1(cut)]:null,['Rehearse this flight',`${fM(cost)}, ${plural(daysFor(REHEARSAL_MONTHS),'day')}, ${pct1(rd.anomaly)} → ${pct1(rd.anomalyRehearsed)}`]])}
      <div class="page-actions">${s.rec?`<span class="muted">${on?'Rehearsed. ':''}Set when it was ordered.</span>`:pageButton(on?'Remove the rehearsal':'Add a rehearsal','toggleRehearsal()')}</div>`;
    return `<div class="card"><h3>Will something interrupt the flight?</h3><p class="muted">Something unplanned on the way that you have to decide about. It can happen to a perfect rocket${same?', and rehearsing does not change the rocket’s own chance':''}.</p>${body}</div>`; });
}

/* --- what is already proven --- */
function evidenceHTML(s){
  const here=withSubject(s,()=>new Set(vehicleEngineIds(curMission()))), ids=[...new Set([...here,...Object.keys(state.engineHeritage||{})])].filter(id=>ENGINES[id]).sort((a,b)=>here.has(b)-here.has(a)||engineHeritageFlights(b)-engineHeritageFlights(a));
  const engines=ids.map(id=>{ const [have,safe]=whatIf({testLevel:0},()=>[engineQualFlights(id),engineNewRisk(id)===0]), n=engineHeritageFlights(id), ground=(state._staticFires||{})[id]||0, credit=researchQualCredit(); return [`${esc(ENGINES[id].name)}${here.has(id)?'<br><span class="dim">on this rocket</span>':''}`,`${n-ground>0?plural(n-ground,'flight'):'never flown'}${ground?`, ${ground} on the stand`:''}`,safe||have>=QUAL_FLIGHTS?[safe&&have<QUAL_FLIGHTS?'Well known':'Proven','--ok']:[`${have} of ${QUAL_FLIGHTS}${credit?`, ${Math.min(credit,have)} from research`:''}`,'--warn']]; });
  const parts=['tank','wall','dome','avionics','fairing'].flatMap(slot=>Object.keys(PART_TABLES[slot]).filter(id=>PART_TABLES[slot][id].adv&&((state.partHeritage||{})[`${slot}:${id}`]||partUnlocked(slot,id))).map(id=>{ const have=whatIf({testLevel:0},()=>partQualFlights(slot,id)), n=(state.partHeritage||{})[`${slot}:${id}`]||0; return [esc(PART_TABLES[slot][id].name),n?plural(n,'flight'):'never flown',have>=PART_QUAL_FLIGHTS?['Proven','--ok']:[`${have} of ${PART_QUAL_FLIGHTS}`,'--warn']]; }));
  const name=k=>esc((SUBSYS_LABEL[k]||k)), row=(a,b)=>`<div class="fin-row"><span>${a}</span><b>${b}</b></div>`, out=[];
  if(state.staticFixBonus) out.push(row(`Fault fixed on the stand${state.staticFixEng&&ENGINES[state.staticFixEng]?`: ${esc(ENGINES[state.staticFixEng].name)}`:''}`,`+${Math.round(state.staticFixBonus*100)} points, next launch that uses it`));
  for(const k of Object.keys(state.subsysTest||{})) out.push(row(`${name(k)} tested after a failure`,`half the failures, ${plural(state.subsysTest[k].flights,'flight')} left`));
  for(const k of Object.keys(state.subsysTrim||{})) out.push(row(`${name(k)} redesigned`,`${Math.round((1-state.subsysTrim[k])*100)}% fewer failures, for good`));
  for(const k of Object.keys(state.flawBelief||{})) if(state.flawBelief[k]>0) out.push(row(`${name(k)} may be flawed`,`${pct1(state.flawBelief[k])} chance of a flaw`));
  const yard=Object.keys(state.engineStockTested||{}).reduce((n,k)=>n+engineStockTestedCount(k),0)+Object.keys(state.partStockTested||{}).reduce((n,k)=>n+partStockTestedCount(k),0); if(yard) out.push(row('Tested parts in the yard',`${yard}, for the next order that needs ${yard===1?'it':'them'}`));
  const words={oneoff:'a one-off, nothing to fix',redesigned:'redesigned',tested:'tested, for a few flights',accepted:'risk accepted',superseded:'folded into a later one'}, closed=(state.investigations||[]).filter(i=>i.status==='closed').slice(-6).reverse();
  return `<div class="fin-grid"><div class="card"><h3>What is proven</h3><p class="muted">It takes ${QUAL_FLIGHTS} flights to prove an engine and ${PART_QUAL_FLIGHTS} for an advanced part. Any rocket counts.</p>${engines.length||parts.length?fleetTable(['Hardware','Record','Standing'],engines.concat(parts)):'<p class="muted">Nothing has flown yet.</p>'}</div>
    <div class="card"><h3>In force now</h3>${out.join('')||'<p class="muted">No fixes, flaws or test results are in force.</p>'}${closed.length?`<h3 style="margin-top:14px">Past investigations</h3>${closed.map(i=>{ const f=flightRecord(i.flight); return row(`${dayToDate(i.abs)} ${name(i.sub)}, ${f&&f.hull?fleetLink('rocket',f.hull,rocketName(f.hull)):esc(i.mName)}`,words[i.closedWhy]||''); }).join('')}`:''}</div></div>`;
}
function testingPageHTML(){
  const head=pageHeadHTML('Testing','What each test would do for one flight, after every limit. Looking costs nothing.','--dom-engineering'), s=testSubject(), list=testSubjects(); if(!curMission()) return `${head}<div class="card">Choose a job first.</div>`;
  const c=testChoices(s), lim=withSubject(s,oddsLimits), [verdict,col]=testingVerdict(c,lim), pick=list.length>1?`<label class="cmp-pick"><span class="dim">For</span><select aria-label="Rocket to test" onchange="setTestSubject(this.value)">${list.map(x=>`<option value="${esc(x.id)}"${x.id===s.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`:'';
  return `${head}<div class="card cmp-card test-card">${pick}<div class="metrics fin-metrics"><div class="metric"><div class="k">${esc(c.m.name)} works</div><div class="v">${pct1(c.now)}</div></div>${lim.team!==null?`<div class="metric"><div class="k">Without the team limit</div><div class="v">${pct1(lim.free)}</div></div>`:''}${lim.maturity<0.995?`<div class="metric"><div class="k">Held back by unproven engines</div><div class="v">${Math.max(1,Math.round((1-lim.maturity)*100))}%</div></div>`:''}</div>
    <p class="cmp-verdict" style="border-color:var(${col})" role="status">${verdict}${lim.team!==null?` ${pageLink('Open Personnel',"setTab('personnel')")}`:''}</p>${lim.process!==null?`<p class="muted cmp-note">Your company’s own methods have reached their limit of ${pct1(lim.process)}. Only proving hardware, fixing faults and better parts still help.</p>`:''}</div>
    <div class="card cmp-card test-card"><h2 class="scene-title">Will the rocket work?</h2>${testScopesHTML(c)}<p class="muted cmp-note">Each figure is that test alone, added to what is already planned. Gains do not simply add up, and no test makes a flight certain.</p></div>
    ${interruptionHTML(s)}${evidenceHTML(s)}`;
}
