/* ---------- OV-C4.4: production runs ----------
   One order is one rocket with a reserved serial. A run is several placed at once, each priced in turn, so the preview is the
   real thing carried out and then put back. A recovered rocket is refitted only if it exists, and serves one order. Yard parts
   are used by the next order that needs them and help only that rocket. A finished rocket, or one on the line, can be given any
   job its exact hardware can fly. */

/* --- what goes into the next rocket --- */
const BUILD_FLOOR_COST=0.1; /* a rocket always costs something to put together, whatever is already in the yard */
const NO_FIT=Object.freeze({refit:null,reflown:false,wear:0,tested:0});
const noYard=()=>({draw:{},total:0,credit:0,saveDays:0,tested:0});
const NO_YARD_FIT=Object.freeze({engines:noYard(),parts:noYard()});
let _orderFit, _buildSource=null; /* while a particular order is being read; and 'new' or 'refit' while a way of building is */
function withOrderFit(fit,work){ const was=_orderFit; _orderFit=fit; try{ return work(); } finally{ _orderFit=was; } }
function withBuildSource(source,work){ const was=_buildSource; _buildSource=source||null; try{ return work(); } finally{ _buildSource=was; } }
/* The order being read, or the rocket being launched. Null on the bench, where nothing has been ordered yet. */
function orderFit(){ if(_orderFit!==undefined) return _orderFit; return activeLaunchTransaction()?(state.launchTxn.spec||{}).fitted||NO_FIT:null; }
function refitClaimed(id){ return buildQueueList().some(o=>o.refit===id); }
/* The least worn recovered rocket that already is this vehicle and is not promised to another order. */
function refitCandidate(m){
  if(!m||_buildSource==='new'||!recoveryActive(m)) return null; const free=hullList().filter(h=>h.status==='recovered'&&!refitClaimed(h.id)); if(!free.length) return null;
  const fam=activeFamily(m), config=hardwareConfig(state,m); return free.filter(h=>hullTakes(h,fam,config)).sort((a,b)=>hullWear(a)-hullWear(b))[0]||null;
}
/* Yard parts the next order would take, tested ones first. Never worth more than the rocket. A refit keeps its own parts. */
function yardFit(m,listed){
  const out={engines:noYard(),parts:noYard()}; if(!m||orderFit()||recoveryRefly(m)) return out;
  const units=[], list=(to,need,have,proven,cost,days)=>{ for(const key in need) for(let i=0,n=Math.min(need[key],have(key));i<n;i++) units.push({to,key,cost:cost(key),days,proven:i<proven(key)}); };
  list(out.engines,vehicleEngineNeeds(m),engineStockCount,engineStockTestedCount,engineUnitCost,ENGINE_ASSEMBLY_SAVE_DAYS); list(out.parts,vehiclePartNeeds(m),partStockCount,partStockTestedCount,partCompCost,PART_ASSEMBLY_SAVE_DAYS);
  let room=listed-BUILD_FLOOR_COST;
  for(const u of units.sort((a,b)=>b.proven-a.proven)){ if(u.cost>room+1e-9) continue; room-=u.cost; const t=u.to; t.draw[u.key]=(t.draw[u.key]||0)+1; t.total++; t.credit=round2(t.credit+u.cost); t.saveDays+=u.days; if(u.proven) t.tested++; }
  return out;
}
function fitFor(m,quote){ const h=refitCandidate(m), s=quote.stock||NO_YARD_FIT; return {refit:h?h.id:null,reflown:!!h,wear:hullWear(h),tested:s.engines.tested+s.parts.tested}; }
function orderMonths(m,quote){ const mo=buildMonths(m); return quote.buildSaveDays?Math.max(ENGINE_BUILD_FLOOR_DAYS/DAYS_PER_MONTH,mo-quote.buildSaveDays/DAYS_PER_MONTH):mo; }
function orderWorth(o){ return round2((o.cost||0)+(o.stock?o.stock.credit:0)); } /* cash paid, plus parts paid for earlier */
function orderSerial(o){ return o.hullId?rocketName(o.hullId):o.refit?rocketName(o.refit):o.serial?hullSerial(o.serial):''; }
function serialRange(list){ const n=list.map(orderSerial); return n.length<3?n.join(' and '):`${n.slice(0,-1).join(', ')} and ${n[n.length-1]}`; }
function siteFactor(m){ return m?(1-facilityBonus(m.body||missionBody(m.id)).buildDiscount)*(1-shipyardDiscount(m)):1; } /* the part of the price that belongs to the job, not the rocket */

/* --- placing orders --- */
function jobHasRocket(m){ return !!m.proc&&[...buildQueueList(),...hangarList()].some(r=>r&&r.missionId===m.id); }
/* Jobs whose rocket is made for one exact target or cargo. */
function jobIsSpecial(m){ return !!(m.tanker||m.deliverModule||m.stationVisit||m.orbitDeployment||m.vehicleDocking||m.probe); }
function runMax(m){ return !m||m.window||jobIsSpecial(m)?1:Math.max(1,QUEUE_MAX-buildQueueList().length); }
/* Places orders until `count` or until one is refused. Replaces containers instead of editing them, so runPlan() can undo it. */
function placeRun(m,count,meta,paid){
  const out=[]; out.quotes=[]; out.why=''; const run=count>1?`run${(state.orderSeq||0)+1}`:null, fam=activeFamily();
  for(let i=0;i<count;i++){
    const v=computeVehicle(), sim=m.profile?simulateMission(m):null, spare=jobHasRocket(m), chk=canQueue(m,v,sim,spare); if(!chk.ok){ out.why=chk.why; break; }
    if(_buildSource==='refit'&&!refitCandidate(m)){ out.why='No other recovered rocket fits.'; break; }
    const quote=launchCommitmentQuote(m,v,sim,false), fitted=fitFor(m,quote), s=quote.stock, used=s.engines.total+s.parts.total, mo=orderMonths(m,quote), units=vehicleUnits(m), cost=used?quote.buildCost:v.buildCost, load={at:absMonth(),units};
    const pick=(d,tested)=>Object.fromEntries(Object.keys(d).map(k=>[k,Math.min(d[k],tested(k))])), stock=used?{engines:s.engines.draw,parts:s.parts.draw,enginesTested:pick(s.engines.draw,engineStockTestedCount),partsTested:pick(s.parts.draw,partStockTestedCount),total:used,credit:round2(quote.listedBuildCost-quote.buildCost),saveDays:quote.buildSaveDays}:null;
    const id='ord'+(state.orderSeq=(state.orderSeq||0)+1), cutoff=absMonth()-CADENCE_WINDOW;
    state.money-=cost; if(used){ consumeEngineStock(s.engines.draw); consumePartStock(s.parts.draw); }
    state.recentBuilds=(state.recentBuilds||[]).filter(r=>r&&r.at>cutoff).concat([Object.assign({},load)]); // #7 s5: cadence load is incurred when the order is placed
    const order=makeOrderRecord(Object.assign({id,familyId:fam?fam.id:null,name:`${fam?fam.name:'Vehicle'} — ${spare?'spare':m.name}`,missionId:spare?'':m.id,missionName:spare?'':m.name,
      spec:Object.assign(queueSpecSnapshot(m),{fitted,cutoff:null,rider:0}),units,monthsTotal:mo,monthsLeft:mo,cost,status:'queued',started:false,
      serial:fitted.refit?null:(state.hullSeq=(state.hullSeq||0)+1),config:hardwareConfig(state,m),refit:fitted.refit,stock,run:run?{id:run,n:i+1,of:count}:null,load,siteFactor:siteFactor(m)},meta));
    if(i) order.requestId=null;
    state.buildQueue=buildQueueList().concat([order]); out.push(order); out.quotes.push(quote); if(paid) paid(order);
  }
  return out;
}
/* What a run would be: the same orders, placed and then undone. */
function runPlan(m,count,source){
  if(!m) return {orders:[],why:'Choose a job first.',total:0,left:round2(state.money),toFly:0};
  return withBuildSource(source,()=>whatIf({},()=>{ const placed=placeRun(m,count,{}), line=bayTimeline();
    return {why:placed.why,total:round2(placed.reduce((t,o)=>t+o.cost,0)),left:round2(state.money),toFly:round2(placed.quotes.reduce((t,q)=>t+q.flightBurn,0)),orders:placed.map((o,i)=>({o,quote:placed.quotes[i],start:line.start[o.id],ready:line.ready[o.id]}))}; }));
}
function orderRun(count,source,requestId){ return !!queueBuild(false,requestId,{count:Math.max(1,Math.floor(count)),source:source||null}); }

/* --- the line --- */
function orderWorking(o){ return !!o.started&&o.status!=='paused'&&o.status!=='queued'; }
function orderPaused(o){ return o.status==='paused'; }
function ordersWaiting(){ return buildQueueList().filter(o=>!orderWorking(o)&&!orderPaused(o)); }
function orderById(id){ return buildQueueList().find(o=>o.id===id)||null; }
/* Work and money stay in a paused rocket. It gives up its bay and needs a free one to go on. */
function pauseOrder(id){
  if(!guardOrdinaryAction('Pausing production')) return false; const o=orderById(id); if(!o||orderPaused(o)) return false;
  o.status='paused'; log('note',`Manufacturing: paused ${orderSerial(o)||o.name}. The ${fM(o.cost)} stays in it.`); render(); return true;
}
function resumeOrder(id){
  if(!guardOrdinaryAction('Resuming production')) return false; const o=orderById(id); if(!o||!orderPaused(o)) return false;
  o.status='queued'; log('note',`Manufacturing: ${orderSerial(o)||o.name} goes back in line for a bay.`); render(); return true;
}
/* Only rockets waiting for a bay have a place in line. To put one ahead of a rocket in a bay, pause that rocket. */
function moveOrder(id,dir){
  if(!guardOrdinaryAction('Changing the build order')) return false; const line=ordersWaiting(), i=line.findIndex(o=>o.id===id), other=line[i+(dir<0?-1:1)]; if(i<0||!other) return false;
  const q=buildQueueList().slice(), a=q.indexOf(line[i]), b=q.indexOf(other); [q[a],q[b]]=[q[b],q[a]]; state.buildQueue=q; render(); return true;
}
/* An order that never started gives back its yard parts and its share of the bay load. Returns the number of parts. */
function releaseOrder(o){
  if(o.load){ const l=state.recentBuilds||[], i=l.findIndex(r=>r&&r.at===o.load.at&&r.units===o.load.units); if(i>=0) state.recentBuilds=l.filter((r,j)=>j!==i); }
  const s=o.stock; if(!s) return 0; const put=(key,add)=>{ const to=Object.assign({},state[key]); for(const k in add) to[k]=Math.max(0,to[k]||0)+add[k]; state[key]=to; };
  put('engineStock',s.engines); put('engineStockTested',s.enginesTested); put('partStock',s.parts); put('partStockTested',s.partsTested); return s.total;
}
function runNotStarted(id){ return buildQueueList().filter(o=>o.run&&o.run.id===id&&!o.started); }
function cancelRun(id){ if(!guardOrdinaryAction('Cancelling production')) return false; const list=runNotStarted(id); list.forEach(o=>cancelOrder(o.id)); return list.length>0; }

/* --- giving a rocket a job --- */
function rocketConfig(rec){
  if(rec.config) return rec.config; const h=hullById(rec.hullId), b=hullBuild(h), fam=h&&h.familyId&&familyById(h.familyId), rev=fam&&b&&familyRevisions(fam).find(r=>r.n===b.rev);
  return h&&h.config||rev&&rev.config||(missionById(rec.missionId)?hardwareConfig(rec.spec,missionWithArch(rec.missionId)):null);
}
const hasDocking=c=>!!(c&&(c.actors||[]).length);
/* Can this exact rocket, as built, do this job? `extra` is what the new job costs over the old one, for a site with a smaller discount. */
function canAssign(rec,job){
  const no=why=>({ok:false,why}), m=job&&missionWithArch(job.id); if(!m||rec.kind==='station-module') return no('That job is closed.'); if(rec.missionId===m.id) return no('It already has this job.');
  if(jobIsSpecial(m)||hasDocking(rec.spec&&rec.spec.docking)||hasDocking(dockingBuildCapability(m))) return no('That job needs a rocket made for it.'); if(jobHasRocket(m)||flightUnderWay(m.id)&&m.proc) return no('That job already has a rocket.');
  if(state.rep<(m.minRep||0)||!missionTechMet(m)||!missionFlyable(m)) return no('That job is not open to you.');
  const config=rocketConfig(rec); if(!config||compareHardware(config,hardwareConfig(rec.spec,m)).relation!=='same') return no('Its hardware is different.');
  return withOrderSpec({missionId:m.id,spec:rec.spec},()=>{ const cur=curMission(), v=computeVehicle(), sim=cur.profile?simulateMission(cur):null;
    if(cur.profile?!(sim&&sim.ok)||!powerViable(cur).ok:v.totalDv<effectiveReqDv(cur)||v.twr<=1) return no('It can’t reach that job.'); if(rec.units&&vehicleUnits(cur)>rec.units) return no('That job needs more assembly than it has had.');
    const extra=round2(Math.max(0,orderWorth(rec)*(siteFactor(cur)/(rec.siteFactor||1)-1))); return state.money+1e-6<extra?no(`Fitting it out for that site costs ${fM(extra)}.`):{ok:true,why:'',extra,m:cur}; });
}
function jobsFor(rec){
  const seen=new Set(), list=compareCandidates().map(c=>missionById(c.id)).concat(MISSIONS.filter(m=>state.completed[m.id])); return list.filter(m=>m&&!seen.has(m.id)&&seen.add(m.id)).map(m=>({m,chk:canAssign(rec,m)})).filter(x=>x.chk.ok);
}
function rocketRecord(id){ return hangarList().find(h=>h.id===id)||orderById(id); }
function rocketsWithoutJob(){ return [...hangarList(),...buildQueueList()].filter(r=>r.kind!=='station-module'&&!missionById(r.missionId)); }
function spareFor(m){ return m?rocketsWithoutJob().find(r=>canAssign(r,m).ok)||null:null; }
function assignRocket(id,missionId){
  if(!guardOrdinaryAction('Giving a rocket a job')) return false; const rec=rocketRecord(id), job=missionById(missionId); if(!rec||!job) return false;
  const chk=canAssign(rec,job); if(!chk.ok){ announceAction(chk.why); return false; } const fam=rec.familyId&&familyById(rec.familyId), name=orderSerial(rec);
  if(chk.extra){ state.money-=chk.extra; bookCash(-chk.extra,'build',`${name} fitted out for ${chk.m.name}`,rec.id); rec.cost=round2(rec.cost+chk.extra); const b=rec.hullId&&hullBuild(hullById(rec.hullId)); if(b) b.cost=round2(b.cost+chk.extra); }
  Object.assign(rec,{missionId:chk.m.id,missionName:chk.m.name,name:`${fam?fam.name:'Vehicle'} — ${chk.m.name}`,siteFactor:siteFactor(chk.m)}); rec.spec=Object.assign({},rec.spec,{docking:dockingBuildCapability(chk.m)});
  if(rec.hullId) addHullEvent(hullById(rec.hullId),'assigned',chk.m.id); log('note',`${name} is now for ${chk.m.name}.${chk.extra?` Fitting it out cost ${fM(chk.extra)}.`:''}`); render(); return true;
}

/* --- the page --- */
let _runCount=2; const _jobPick={};
function resetProductionPage(){ _runCount=2; for(const k in _jobPick) delete _jobPick[k]; }
function setRunCount(n){ _runCount=Math.max(1,Math.floor(n)||1); render(); }
function pickJob(id,mission){ _jobPick[id]=mission; }
function jobPickerHTML(rec){
  const jobs=jobsFor(rec); if(!jobs.length) return '<p class="muted">No open job suits its exact hardware now. New offers may.</p>'; const cur=jobs.some(j=>j.m.id===_jobPick[rec.id])?_jobPick[rec.id]:_jobPick[rec.id]=jobs[0].m.id;
  return `<div class="page-actions"><label class="cmp-pick"><span class="dim">Job</span><select aria-label="Job for ${esc(orderSerial(rec))}" onchange="pickJob('${rec.id}',this.value)">${jobs.map(({m,chk})=>`<option value="${esc(m.id)}"${m.id===cur?' selected':''}>${esc(compareName(m))}${chk.extra?`, ${fM(chk.extra)} to fit out`:''}</option>`).join('')}</select></label><button class="btn" type="button" onclick="assignRocket('${rec.id}',_jobPick['${rec.id}'])">Give it this job</button></div>`;
}
function orderRowHTML(o,line,span,place){
  const now=absDay(), start=line.start[o.id], ready=line.ready[o.id], paused=orderPaused(o), on=orderWorking(o), job=missionById(o.missionId), pct=x=>Math.max(0,Math.min(100,100*(x-now)/span)), done=Math.round(100*(o.monthsTotal-o.monthsLeft)/Math.max(1e-9,o.monthsTotal)), module=o.kind==='station-module';
  const when=paused?`Paused${o.started?`, ${done}% built`:''}`:on?`In a bay, ready about ${dayToDate(ready)}`:start<=now?`Starts today, ready about ${dayToDate(ready)}`:`Waits for a bay until about ${dayToDate(start)}, ready about ${dayToDate(ready)}`;
  const facts=[module?'':o.refit?'a refit':'',o.stock?plural(o.stock.total,'part')+' from the yard':'',o.spec&&o.spec.fitted&&o.spec.fitted.tested?`${o.spec.fitted.tested} tested`:''].filter(Boolean).join(', '), btn=(label,act,title,off)=>`<button class="btn ghost" type="button" onclick="${act}"${title?` aria-label="${esc(title)}" title="${esc(title)}"`:''}${off?' disabled':''}>${label}</button>`, id=orderSerial(o)||o.name;
  return `<div class="line-row"><div class="line-head"><b>${esc(id)}</b><span>${module?'Station module':job?esc(compareName(job)):'<span style="color:var(--warn)">No job yet</span>'}${o.run?` <span class="dim">${o.run.n} of ${o.run.of}</span>`:''}</span><span class="num">${fM(o.cost)} paid</span></div>
    <div class="line-track" aria-hidden="true"><i class="${paused?'paused':on?'on':''}" style="left:${paused?0:pct(start)}%;width:${paused?Math.max(1,pct(now+ready-start)):Math.max(1,pct(ready)-pct(start))}%"></i></div>
    <div class="line-foot"><span class="muted">${when}.${facts?` ${facts[0].toUpperCase()+facts.slice(1)}.`:''}</span><span class="line-btns">${place?btn('↑',`moveOrder('${o.id}',-1)`,`Build ${id} earlier`,place.first)+btn('↓',`moveOrder('${o.id}',1)`,`Build ${id} later`,place.last):''}${paused?btn('Resume',`resumeOrder('${o.id}')`):btn('Pause',`pauseOrder('${o.id}')`,'Frees its bay. The money and the work stay in it.')}${btn(o.started?`Scrap, lose ${fM(o.cost)}`:`Cancel, ${fM(o.cost)} back`,`cancelOrder('${o.id}')`)}</span></div>
    ${!module&&!job?jobPickerHTML(o):''}</div>`;
}
function lineCardHTML(){
  const q=buildQueueList(); if(!q.length) return ''; const line=bayTimeline(), now=absDay(), span=Math.max(30,...q.map(o=>line.ready[o.id]-now)), wait=ordersWaiting(), n=buildSlots(), busy=q.filter(orderWorking).length, runs=[...new Set(q.filter(o=>o.run).map(o=>o.run.id))].filter(id=>runNotStarted(id).length>1);
  const rank=o=>orderWorking(o)?0:orderPaused(o)?2:1, stuck=wait.filter(o=>line.start[o.id]>now).length;
  return `<div class="card cmp-card"><h3>On the line</h3><p class="muted">${n===1?'One bay, so one rocket at a time.':`${n} bays, so ${n} at a time.`}${stuck?` ${stuck===1?'One order is':`${stuck} orders are`} waiting for ${busy>1?'one of them':'it'}. Another bay lets more start at once.`:''}</p>
    ${q.slice().sort((a,b)=>rank(a)-rank(b)).map(o=>orderRowHTML(o,line,span,wait.length>1&&wait.includes(o)?{first:wait[0]===o,last:wait[wait.length-1]===o}:null)).join('')}
    ${runs.map(id=>{ const l=runNotStarted(id); return `<div class="page-actions"><button class="btn" type="button" onclick="cancelRun('${id}')">Cancel the ${l.length} not started, ${fM(round2(l.reduce((t,o)=>t+o.cost,0)))} back</button></div>`; }).join('')}</div>`;
}
function hangarCardHTML(){
  const list=hangarList(), back=hullList().filter(h=>h.status==='recovered'&&!refitClaimed(h.id)); if(!list.length&&!back.length) return ''; const keep=EMPIRE_HANGAR_OPEX*(1-execOpexCut());
  return `<div class="card"><h3>Finished rockets</h3><p class="muted">${list.length?`Each one in the hangar costs ${fM(round2(keep))} a month to keep. ${launchPadCap()>1?`Up to ${launchPadCap()} can launch in one month.`:'One can launch each month.'}`:'None are ready to fly.'}</p>
    ${list.map(h=>{ const job=missionById(h.missionId), view=job?readyHullActionView(h):null, scrap=`<button class="btn ghost" type="button" onclick="scrapHangar('${h.id}')">Scrap, lose ${fM(orderWorth(h))}</button>`;
      return `<div class="line-row" data-spare="${job?'':'1'}"><div class="line-head"><b>${esc(rocketName(h.hullId))}</b><span>${job?esc(compareName(job)):'<span style="color:var(--warn)">No job</span>'}</span><span class="num">${view?`${fM(view.quote.flightBurn)} to fly`:''}</span></div>
      ${job?`<div class="line-foot"><span class="muted">${view.check.ok?'Ready to fly.':esc(view.check.why)}</span><span class="line-btns"><button class="btn launch" type="button" onclick="launchFromHangar('${h.id}','${h.hullId}','${view.action.id}')" ${actionButtonAttrs(view.action)}>Fly</button><button class="btn" type="button" onclick="goToHull('${h.hullId}')">See the odds</button><button class="btn ghost" type="button" onclick="hangarToBench('${h.id}')">Bench</button>${scrap}</span></div><details class="att-more" data-fold="job-${esc(h.id)}"><summary>Give it another job</summary>${jobPickerHTML(h)}</details>`
        :`<p class="muted">Its delivery was flown by another rocket, has lapsed, or it was ordered as a spare.</p>${jobPickerHTML(h)}<div class="page-actions">${scrap}</div>`}</div>`; }).join('')}
    ${back.length?`<p class="muted cmp-note">Recovered and free to refit: ${back.map(h=>fleetLink('rocket',h.id,h.serial)).join(', ')}.</p>`:''}</div>`;
}
/* The ways to get a rocket for the job on the bench, side by side. */
function sourceRows(m){
  const rows=[], add=o=>rows.push(o), odds=src=>withBuildSource(src,oddsNow), day=d=>dayToDate(d), rec=[...hangarFor(m),...rocketsWithoutJob().filter(r=>r.hullId&&canAssign(r,m).ok)].slice(0,2), line=bayTimeline(), order=buildQueueList().filter(o=>o.missionId===m.id).sort((a,b)=>orderPaused(a)-orderPaused(b)||line.ready[a.id]-line.ready[b.id])[0];
  for(const r of rec){ const mine=r.missionId===m.id, x=mine?null:canAssign(r,m), v=readyHullActionView(mine?r:Object.assign({},r,{missionId:m.id}));
    if(v) add({kind:'finished',name:`Use ${rocketName(r.hullId)}`,pay:x?x.extra:0,fly:v.quote.flightBurn,ready:'Finished',odds:v.quote.successProbability,note:mine?'Already paid for.':'It has no job.',act:mine?`goToHull('${r.hullId}')`:`assignRocket('${r.id}','${m.id}')`,label:mine?'Decide whether to fly':'Give it this job',can:true}); }
  if(order){ add({kind:'order',name:`Wait for ${orderSerial(order)||'the rocket on order'}`,pay:0,ready:orderPaused(order)?'Paused':day(line.ready[order.id]),odds:withOrderSpec(order,oddsNow),note:'Already paid for.',act:'',label:'',can:false,why:'On the line'}); }
  const make=(kind,name,note)=>{ const p=runPlan(m,1,kind), x=p.orders[0]; add({kind,name,pay:x?x.o.cost:null,fly:x?x.quote.flightBurn:null,ready:x?day(x.ready):'—',odds:x?odds(kind):null,plan:p,can:!!x,why:p.why,note:x?note(x):'',act:`orderRun(1,'${kind}','${kind}:${m.id}:${(state.orderSeq||0)+1}')`,label:x&&!x.o.missionId?'Order a spare':'Order it'}); };
  const old=recoveryActive(m)&&refitCandidate(m);
  if(old) make('refit',`Refit ${old.serial}`,()=>`It has flown ${plural(old.flights||0,'time')}.${hullWear(old)?` Wear takes ${(withBuildSource('refit',refurbRelPenalty)*100).toFixed(1)} points off its odds and adds to the price.`:''} ${plural(hullList().filter(h=>h.status==='recovered'&&!refitClaimed(h.id)&&hullTakes(h,activeFamily(m),hardwareConfig(state,m))).length,'recovered rocket')} could be used.`);
  make('new','Build a new one',x=>x.o.stock?`${plural(x.o.stock.total,'part')} from the yard, worth ${fM(x.o.stock.credit)}, saving ${plural(x.o.stock.saveDays,'day')}.${x.o.spec.fitted.tested?` ${x.o.spec.fitted.tested} tested.`:''}`:'All new. Engines and tanks built ahead would make it quicker.');
  return rows;
}
function sourceCardHTML(){
  const m=curMission(); if(!m||state.over) return ''; const rows=sourceRows(m), td=(l,v)=>`<td data-l="${l}">${v}</td>`, market=materialCostMult(), off=Math.round(Math.abs(1-market)*100);
  const table=`<table class="cmp-table test-table"><thead><tr>${['Way','Pay now','Pay to fly','Ready about','Chance',''].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="cap-row"><th scope="row"><b>${esc(r.name)}</b></th>${td('Pay now',r.pay===null?'—':r.pay?fM(r.pay):'Nothing')}${td('Pay to fly',r.fly==null?'—':fM(r.fly))}${td('Ready',r.ready)}${td('Chance',r.odds===null?'—':pct1(r.odds))}<td>${r.can?`<button class="btn" type="button" onclick="${r.act}">${r.label}</button>`:`<span class="dim">${esc(r.why)}</span>`}</td></tr>${r.note?`<tr class="cap-note"><td colspan="6">${esc(r.note)}</td></tr>`:''}`).join('')}</tbody></table>`;
  return `<div class="card cmp-card test-card"><h2 class="scene-title">A rocket for ${esc(compareName(m))}</h2><p class="muted">Built like the one on your bench. ${pageLink('Change it in Engineering',"setTab('bench')")}</p>${table}
    ${recoveryActive(m)&&!rows.some(r=>r.kind==='refit')?'<p class="muted cmp-note">No recovered rocket of this design is free, so there is nothing to refit. One is freed each time a rocket with recovery hardware comes back.</p>':''}
    ${off>=2?`<p class="cmp-verdict" style="border-color:var(${market<1?'--ok':'--warn'})">Metal and electronics make rockets ${off}% ${market<1?'cheaper':'dearer'} than usual today. An order keeps the price of the day it is placed.</p>`:''}</div>${runCardHTML(m)}`;
}
function runCardHTML(m){
  const max=runMax(m); if(max<2) return ''; const n=Math.min(Math.max(1,_runCount),max), p=runPlan(m,n,null), k=p.orders.length, ok=k===n, last=p.orders[k-1], spare=p.orders.filter(x=>!x.o.missionId).length, step=(label,to,title)=>`<button class="btn ghost" type="button" aria-label="${title}" onclick="setRunCount(${to})"${to<1||to>max?' disabled':''}>${label}</button>`;
  const dear=k>1&&last.o.cost>p.orders[0].o.cost*1.005&&!p.orders.some(x=>x.o.refit||x.o.stock), notes=[];
  if(spare) notes.push(`${esc(m.name)} ${spare===k?'already has its rocket':'takes one rocket'}. ${spare===k?(k===1?'This one has':`These ${k} have`):spare===1?'The other has':`The other ${spare} have`} no job yet: you can give ${spare===1?'it':'each'} one later, such as this customer’s next delivery.`);
  else if(k>1&&!m.proc&&!state.completed[m.id]) notes.push('Only the first success earns the first-flight pay. Repeats pay less.');
  if(k){ const n1=buildSlots(); notes.push(`${n1===1?'Your bay is':`Your ${n1} bays are`} busy until about ${dayToDate(last.ready)}. An order placed after this one waits.`); if(p.left<p.toFly) notes.push(`You would have ${fM(p.left)} left, and flying ${k===1?'it':`all ${k}`} takes ${fM(p.toFly)}.`); }
  if(dear) notes.push('Later ones cost more: so many orders at once overload the bays.');
  return `<div class="card cmp-card test-card"><h3>Order several</h3><p class="muted">Recovered rockets and yard parts are used first. You can pause, move or cancel each one.</p><div class="run-count">${step('−',n-1,'One fewer')}<b class="num" role="status">${plural(n,'rocket')}</b>${step('+',n+1,'One more')}<span class="dim">${max} at most now</span></div>
    ${k?`<table class="cmp-table test-table"><thead><tr>${['Serial','For','Built from','Price','Starts','Ready about'].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${p.orders.map(x=>`<tr><th scope="row"><b>${esc(orderSerial(x.o))}</b></th>${[['For',x.o.missionId?esc(compareName(m)):'No job yet'],['Built from',x.o.refit?'A recovered rocket':x.o.stock?plural(x.o.stock.total,'yard part'):'New'],['Price',fM(x.o.cost)],['Starts',x.start<=absDay()?'Today':dayToDate(x.start)],['Ready',dayToDate(x.ready)]].map(([l,v])=>`<td data-l="${l}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`:''}
    ${ok?'':`<p class="cmp-verdict" style="border-color:var(--warn)">${k?`Only ${k} of ${n} can be ordered: `:''}${esc(p.why)}</p>`}${notes.map(t=>`<p class="muted cmp-note">${t}</p>`).join('')}
    <div class="page-actions"><button class="btn launch" type="button" onclick="orderRun(${n},null,'run:${m.id}:${(state.orderSeq||0)+1}')"${ok?'':' disabled'}>Order ${plural(n,'rocket')}, ${fM(p.total)} now</button></div></div>`;
}
/* Everything under the lead card on Production, above the factory. */
function buildQueuePanelHTML(){ return `${lineCardHTML()}${hangarCardHTML()}${sourceCardHTML()}${isJuggernaut()?`<div class="card">${standingProductionHTML()}</div>`:''}`; }
