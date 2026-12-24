/* ---------- OV-C3.4: the race page and the doctrine page ----------
   Our earliest credible launch beside each rival's forecast. "Credible" means every step has a date and today's cash pays for it;
   otherwise the page says what is missing and gives only a date it cannot beat. Reading any of this changes nothing. */

/* Read the campaign as if `change` were already true, then put everything back. Pass new containers, never edited ones. */
function whatIf(change,read){
  const keep=Object.assign({},state);
  try{ Object.assign(state,change); return read(); }
  finally{ for(const k in state) if(!(k in keep)) delete state[k]; Object.assign(state,keep); }
}
const withResearch=ids=>({research:Object.assign({},state.research,Object.fromEntries(ids.map(id=>[id,true])))});

/* Unfinished research on the way to `id`, in the order it must run. */
function researchChain(id,out=[]){
  const r=RESEARCH.find(x=>x.id===id); if(!r||state.research[id]||out.includes(r)) return out;
  (r.req||[]).forEach(q=>researchChain(q,out)); if(!out.includes(r)) out.push(r); return out;
}
/* Days until a list of projects is done. One runs at a time, and a project already running finishes first. */
function researchDays(chain){
  const a=state.activeResearch, busy=a&&!chain.some(r=>r.id===a.id)?a:null, run=(r,mo)=>mo/researchRate(r)*DAYS_PER_MONTH;
  return Math.ceil((busy&&chain.length?run(RESEARCH.find(r=>r.id===busy.id),busy.monthsLeft):0)+chain.reduce((d,r)=>d+run(r,a&&a.id===r.id?a.monthsLeft:r.months),0));
}
function missionChain(m){
  if(m.id==='luna_landing'&&!anyLunarArchUnlocked()) return (missionArchList(m.id)||[]).map(a=>researchChain(a.reqResearch)).sort((a,b)=>researchDays(a)-researchDays(b))[0]||[];
  return m.reqResearch?researchChain(m.reqResearch):[];
}

/* When this rocket flies if work on it can start on day `start` and its crew is ready on day `crew`. `after` is a second try. */
function raceDates(p,start,crew){
  const line=bayTimeline(), go=from=>{ const built=p.hull?from:p.order?Math.max(from,line.ready[p.order.id]):p.m.window?from+p.buildDays:line.take(from,p.buildDays);
      const up=p.m.window?compareWindow(p.m,Math.max(built,crew)+p.prep):Math.max(built,crew)+p.prep; return up===null?null:up+p.away; };
  const at=go(start); if(at===null) return {at:null,again:null};
  const q=Object.assign({},p,{hull:null,order:null}), again=p.m.window?compareWindow(p.m,at+p.buildDays+p.prep):line.take(at,p.buildDays)+p.prep;
  return {at,again:again===null?null:again+q.away};
}
/* What stands between the company and this flight. `at` is a date we can defend; `soonest` is only a date we cannot beat. */
function raceEntry(m){
  const now=absDay(), chain=missionChain(m), needs=[], done=()=>comparePlan(m), p=chain.length?whatIf(withResearch(chain.map(r=>r.id)),done):done();
  const era=chain.find(r=>!researchEraMet(r)), flown=chain.find(r=>r.reqMissionDone&&!state.completed[r.reqMissionDone]), cost=round2(chain.reduce((s,r)=>s+(state.activeResearch&&state.activeResearch.id===r.id?0:rdCostOf(r)),0));
  const sci=chain.reduce((s,r)=>s+(state.activeResearch&&state.activeResearch.id===r.id?0:sciGateCost(r)),0), wait=researchDays(chain);
  if(chain.length) needs.push(`${chain.length===1?chain[0].name:`${chain.length} research projects, ending with ${chain[chain.length-1].name}`}: ${fM(cost)} and about ${gapText(wait)}`);
  let undated=false; const undatedNeed=t=>{ needs.push(t); undated=true; };
  if(era) undatedNeed(`the ${eraName(era.eraMin)} era, ${ERAS[era.eraMin].from} or when a Program opens it`);
  if(flown) undatedNeed(`${esc(missionById(flown.reqMissionDone).name)} flown first`);
  if(sci>(state.science||0)) undatedNeed(`${Math.ceil(sci-(state.science||0))} more science`);
  if(m.reqSynergy&&!synergyUnlocked(m.reqSynergy)) undatedNeed('a research combination you do not have');
  if(state.rep<m.minRep) undatedNeed(`${Math.ceil(m.minRep-state.rep)} more reputation`);
  let site=0, station=null; if(needsTrackingNetwork(m)&&trackingStationCount()<1){ const s=TRACKING_STATIONS.filter(x=>!x.reqResearch||state.research[x.reqResearch]||chain.some(r=>r.id===x.reqResearch)).sort((a,b)=>a.setup-b.setup)[0];
    if(s){ site=s.setup; station=s.id; needs.push(`a tracking station: ${fM(site)}, ready at once`); } else undatedNeed('a tracking station'); }
  let crew=now;
  if(m.crew>0&&!readyAstronauts().length){ const t=(state.staff||[]).filter(s=>roleOf(s.id)==='astro'&&astroInTraining(s)).map(astroTrainedAbs).sort((a,b)=>a-b)[0]; crew=t||now+daysFor(ASTRO_TRAIN_MONTHS); needs.push(t?`an astronaut, trained by ${dayToDate(t)}`:`an astronaut: hire one, then ${ASTRO_TRAIN_MONTHS} months of training`); }
  const fits=!!(p&&p.fits), bill=p?round2(p.buy+p.bill):0, short=fits?round2(cost+site+bill-state.money):0;
  if(!fits) needs.push('a rocket that can do it. The one on your bench can’t'); else if(short>0) needs.push(`${fM(short)} more cash`);
  const d=fits?raceDates(p,now+wait,crew):{at:null,again:null}, firm=fits&&!undated&&short<=0;
  /* nothing can beat its research, its crew, the shortest build and the usual launch preparation. The simplest rocket is one stage and what the job itself needs; engines and parts in stock can shorten it. */
  const stocked=Object.values(state.engineStock||{}).some(n=>n>0)||Object.values(state.partStock||{}).some(n=>n>0), least=stocked?ENGINE_BUILD_FLOOR_DAYS:Math.max(ENGINE_BUILD_FLOOR_DAYS,whatIf(Object.assign(withResearch(chain.map(r=>r.id)),{stages:state.stages.slice(0,1),boosters:Object.assign({},state.boosters,{count:0})}),()=>daysFor(buildMonths(m))));
  const floor=era||!p?null:fits?d.at:Math.max(now+wait+least,crew)+p.prep+Math.round(p.away||m.days||0);
  return {m,p,chain,needs,cost,fits,short,at:firm?d.at:null,again:firm?d.again:null,soonest:floor,undated,station};
}
/* First flights a rival is also after. A date beyond a rival's next goal is only known with its dossier. */
function racesFor(lead){
  const out=[];
  for(const r of RIVALS){ const plan=rivalFullProjection(r,lead); r.firsts.forEach(f=>{ const m=f.missionId&&MISSIONS.find(x=>x.id===f.missionId); if(!m||featDone(m.id)) return;
      const i=plan.findIndex(x=>x.goal===f), lost=!!state.rivalFired[r.id+'|'+f.name], known=i===0||(i>0&&rivalIntelOwned(r.id));
      out.push({r,m,lost,known,day:i<0?null:monthDay(plan[i].abs)}); }); }
  return out.sort((a,b)=>a.lost-b.lost||(a.day||0)-(b.day||0));
}
function monthDay(abs){ return absDayOf(1942+Math.floor(abs/12),abs%12,0); }
function monthText(day){ const p=dayToDate(day).split(' '); return `${p[1]} ${p[2]}`; }
function gapText(days){ const mo=Math.max(1,Math.round(Math.abs(days)/DAYS_PER_MONTH)), y=Math.round(mo/12); return mo<24?`${mo} month${mo===1?'':'s'}`:`${y} years`; }
/* What the flight pays when nobody has done it, and what it pays second. Reputation, science and Program credit do not change. */
function racePay(e){ const as=scooped=>whatIf({scooped:Object.assign({},state.scooped,{[e.m.id]:scooped})},()=>estMissionPayout(e.m,!!(e.p&&e.p.j.maiden))); return {first:as(false),second:as(true)}; }

const RACE_TIGHT_DAYS=365; /* a rocket of a new kind rarely gets there on its first plan */
function raceVerdict(x,e){
  const them=esc(x.r.name);
  if(x.lost) return [`${them} did this first. It still pays ${fM(racePay(e).second)}.`,'--muted'];
  if(!x.known) return [`${them} wants this after other goals. Their date is not known.`,'--muted'];
  if(e.at!==null){ const gap=x.day-e.at; return Math.abs(gap)<=60?[`Too close to call: you and ${them} could arrive within two months of each other.`,'--warn']:gap>0?[`You could be about ${gapText(gap)} ahead of ${them}, if the first flight works.`,'--ok']:[`${them} should get there about ${gapText(gap)} before you.`,'--bad']; }
  if(e.soonest!==null&&e.soonest>x.day) return [`You can’t beat ${them} to this. Even your fastest route ends after they arrive.`,'--bad'];
  if(e.soonest!==null&&x.day-e.soonest<RACE_TIGHT_DAYS) return [`Only just possible: your fastest route ends about ${gapText(x.day-e.soonest)} before ${them} should arrive. Any delay loses it.`,'--warn'];
  return [e.undated?`You can’t put a date on this yet. ${them} should get there about ${monthText(x.day)}.`:`There is time to beat ${them}, but you can’t fly this yet.`,'--warn'];
}
/* Skipping a test buys days and costs odds. Only tests that change something are listed. */
function raceTestsHTML(e){
  if(e.at===null||e.p.hull||e.p.order) return ''; const wait=researchDays(e.chain), now=absDay(), extra=withResearch(e.chain.map(r=>r.id));
  const rows=TEST_LEVELS.map((t,i)=>{ const p=whatIf(Object.assign({testLevel:i},extra),()=>comparePlan(e.m)); return p&&p.fits?{t,i,p,at:raceDates(p,now+wait,now).at}:null; }).filter(Boolean);
  return rows.length<2?'':`<h4>What testing first costs you</h4><table class="cmp-table race-tests"><thead><tr><th scope="col">Before the flight</th><th scope="col">Arrives about</th><th scope="col">Chance</th><th scope="col">Cost to fly</th></tr></thead><tbody>${rows.map(x=>`<tr><th scope="row">${esc(x.t.name==='No campaign'?'No test':x.t.name)}${x.i===(state.testLevel||0)?' <span class="dim">(your bench)</span>':''}</th><td>${dayToDate(x.at)}</td><td>${Math.round(x.p.j.odds*100)}%</td><td>${fM(round2(x.p.buy+x.p.bill))}</td></tr>`).join('')}</tbody></table>`;
}
function raceCardHTML(x){
  const e=raceEntry(x.m), pay=racePay(e), [verdict,col]=raceVerdict(x,e), row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`, prog=PROGRAMS.find(p=>p.missions.includes(x.m.id));
  const act=!missionFlyable(x.m)?(e.chain.length?pageButton('See the research',`setTab('rnd');selectResearch('${(e.chain.find(r=>researchNodeState(r)==='available')||e.chain[0]).id}')`):e.station&&canBuildStation(e.station).ok?pageButton(`Build a tracking station, ${fM(stationDef(e.station).setup)}`,`buildTrackingStation('${e.station}')`):''):e.p&&e.p.hull?pageButton('Decide whether to fly',`goToHull('${e.p.hull.hullId}')`,true):pageButton(x.m.id===state.activeMission?'Continue in Engineering':'Take it to Engineering',`selectMission('${x.m.id}')`);
  return `<article class="card race-card"><h3>${esc(x.m.name)}</h3><p class="cmp-verdict" style="border-color:var(${col})">${verdict}</p>
    <dl class="job-facts">${row('You',e.at!==null?`about ${dayToDate(e.at)}, if you start today`:e.soonest!==null?`not before ${monthText(e.soonest)}${e.undated?', and later until the rest is settled':''}`:'no date yet')}
      ${row(esc(x.r.name),x.lost?'already there':x.known?`about ${monthText(x.day)}`:`unknown. A dossier (${fM(RIVAL_INTEL_COST)}) shows it`)}
      ${e.needs.length?row('Still needed',e.needs.join('<br>')):''}
      ${e.fits?row('Chance of success',`${Math.round(e.p.j.odds*100)}%`):''}${e.again!==null?row('If the first try fails',`the next could arrive about ${dayToDate(e.again)}`):''}
      ${x.lost?row('Pays now',fM(pay.second)):row('Pays',`${fM(pay.first)} first, ${fM(pay.second)} second`)}
      ${row(x.lost?'Still worth having':'Either way',`+${x.m.rep} reputation, its science${prog?`, and progress in the ${esc(prog.name)}`:''}`)}</dl>
    ${raceTestsHTML(e)}${act?`<div class="page-actions">${act}</div>`:''}</article>`;
}
function raceCatchUpHTML(now){
  const c=rivalCatchUp(); if(!c) return ''; const then=racesFor(c.lead), moved=now.filter(x=>!x.lost&&x.known).map(x=>({x,to:then.find(y=>y.m.id===x.m.id&&y.r===x.r)})).filter(o=>o.to&&o.x.day-o.to.day>90&&!c.program.missions.includes(o.x.m.id));
  return moved.length?pageLeadHTML(`Finishing the ${esc(c.program.name)} speeds up every rival`,`It opens the ${eraName(c.program.opensEra)} era for everyone, whoever finishes it. If that happened today: ${moved.map(o=>`${esc(o.x.r.name)} would reach ${esc(o.x.m.name)} about ${monthText(o.to.day)}, not ${monthText(o.x.day)}`).join('; ')}.`,'','--warn'):'';
}
function rivalsPageHTML(){
  const races=racesFor(), open=races.filter(x=>!x.lost), lost=races.filter(x=>x.lost), near=open.slice(0,2), later=open.slice(2);
  return `${pageHeadHTML('Rivals','Who is after the same firsts, when they should get there, and what second place still pays.','--dom-military')}${raceCatchUpHTML(races)}
    ${near.length||lost.length?`<div class="client-grid">${near.concat(lost).map(raceCardHTML).join('')}</div>`:'<p class="muted">No rival is after anything you have not already done.</p>'}
    ${later.length?`<details class="att-more" data-fold="later-races"><summary>${later.length} later race${later.length===1?'':'s'}</summary><div class="client-grid">${later.map(raceCardHTML).join('')}</div></details>`:''}
    <p class="muted cmp-note">Rival dates are forecasts at their present pace. An accident, a poached team or a finished Program moves them. Losing a race cuts the first payment to ${Math.round(SCOOP_PAYOUT_MULT*100)}% and costs a little public support. <button class="link-btn" type="button" onclick="setTab('commercial')">Work for customers</button> does not depend on it.</p>`;
}

/* --- Doctrine --- */
function doctrinePageHTML(){
  const cur=state.doctrine, m=missionById(state.activeMission), base=m&&state.flights?comparePlan(m):null, cost=doctrineSwitchCost(), until=absDay()+daysFor(DOCTRINE_SWITCH_MONTHS), due=(state.contractOffers||[]).filter(o=>o.service&&promiseDueDay(o)<=until);
  const cards=Object.keys(DOCTRINES).map(id=>{ const d=DOCTRINES[id], on=cur===id, chk=canSetDoctrine(id), p=base&&base.fits&&!on?whatIf({doctrine:id},()=>comparePlan(m)):null, diff=p?round2(p.j.contribution-base.j.contribution):0, odds=p?Math.round(p.j.odds*100)-Math.round(base.j.odds*100):0;
    const effect=p?[Math.abs(diff)>=0.01?`margin ${signedM(diff)}`:'',odds?`chance ${odds>0?'+':'−'}${Math.abs(odds)} points`:''].filter(Boolean).join(', ')||'no change':'';
    return `<article class="card job-card"><h3>${d.icon} ${esc(d.name)} ${on?'<span class="pill ok">active</span>':''}</h3><p class="muted">${d.blurb}</p>
      <ul class="doctrine-list">${d.pros.map(x=>`<li style="color:var(--ok)">▲ ${x}</li>`).join('')}${d.cons.map(x=>`<li style="color:var(--bad)">▼ ${x}</li>`).join('')}</ul>
      ${effect?`<dl class="job-facts"><div><dt>${esc(m.name)}</dt><dd>${effect}</dd></div></dl>`:''}
      ${on?'<button class="btn ghost" type="button" disabled>Your doctrine</button>':chk.ok?pageButton(chk.first?'Declare, free':`Switch for ${fM(cost)}`,`setDoctrine('${id}')`):`<button class="btn ghost" type="button" disabled>${esc(chk.why)}</button>`}</article>`; }).join('');
  const lead=!cur?pageLeadHTML('Your first doctrine is free','Each one is a standing strength bought with a standing weakness. Changing it later is expensive.','','--readout')
    :pageLeadHTML(`Your company flies as ${esc(DOCTRINES[cur].name)}`,`Switching costs ${fM(cost)}, ${DOCTRINE_SWITCH_REP} reputation and ${DOCTRINE_SWITCH_MONTHS} months in which nothing launches.${due.length?` ${due.length} promised deliver${due.length===1?'y is':'ies are'} due in that time.`:''}`,'',due.length?'--warn':'--readout');
  return `${pageHeadHTML('Doctrine','What kind of company this is. It applies to every flight.','--dom-military')}${lead}<div class="job-grid">${cards}</div>`;
}
