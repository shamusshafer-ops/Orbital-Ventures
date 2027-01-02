/* ---------- OV-C4.1: the fleet registry ----------
   One place for drawing, product, revision, order, rocket and flight, linked to each other. A drawing (blueprint) is free
   and can change. A product (family) keeps its name and record. A revision is one frozen hardware configuration of a
   product. An order is paid work. A rocket (hull) has a serial and keeps what was paid for it in `builds`. A flight is
   written to state.flightLog at liftoff and completed once, at settlement. Recording never changes cash, dates or odds. */

/* --- recording --- */
function flightLog(){ return Array.isArray(state.flightLog)?state.flightLog:(state.flightLog=[]); }
function flightRecord(id){ return id?flightLog().find(f=>f.id===id)||null:null; }
/* Revision 1 is the design as registered. It never moves, because every later fit is judged against it. */
function familyRevisions(fam){ return fam.revisions&&fam.revisions.length?fam.revisions:[{n:1,born:null,config:familyConfig(fam)}]; }
function findRevision(fam,config){ return familyRevisions(fam).find(r=>compareHardware(r.config,config).relation==='same')||null; }
/* Hardware becomes a revision when it is built, not when it is drawn or ordered. */
function takeRevision(fam,config){
  const known=findRevision(fam,config); fam.revisions=familyRevisions(fam); if(known) return known.n;
  const n=fam.revisions[fam.revisions.length-1].n+1; fam.revisions.push({n,born:absDay(),config:plainRecord(config)}); return n;
}
/* A recovered rocket can be refitted only as the vehicle it already is. */
function hullTakes(h,fam,config){ return fam?h.familyId===fam.id:!h.familyId&&!!h.config&&familyFitOk(compareHardware(h.config,config)); }
function recordBuild(h,spec,m,order,cost,built){
  if(!h) return; const config=built||hardwareConfig(spec,m), fam=h.familyId?familyById(h.familyId):null, known=!fam||!!findRevision(fam,config), rev=fam?takeRevision(fam,config):null; if(!known) recordEvent('rocket','note',`${fam.name} revision ${rev} first built.`,[aboutProduct(fam.id),aboutRocket(h.id)]); if(!fam) h.config=plainRecord(config);
  (h.builds=h.builds||[]).push({day:absDay(),order:order||null,cost:round2(cost||0),rev,mission:m?m.name:'',flight:null});
}
function hullBuild(h){ return h&&h.builds&&h.builds.length?h.builds[h.builds.length-1]:null; }
function recordLiftoff(m,tx,hullId,ctx){
  const h=hullById(hullId), id=tx?tx.id:`flight_${state.flights}`; if(flightRecord(id)) return; const b=hullBuild(h), q=tx&&tx.quote||{}, spec=tx&&tx.spec||{};
  const sponsored=!!(tx&&typeof sponsoredLaunchTransaction==='function'&&sponsoredLaunchTransaction(tx)), money=n=>sponsored?0:round2(n||0);
  flightLog().push({id,hull:hullId||null,fam:h&&h.familyId||null,rev:b?b.rev:null,missionId:m.id,name:m.name,up:absDay(),down:null,kind:null,sub:null,event:null,
    odds:q.successProbability==null?null:Math.round(q.successProbability*1000)/1000,crew:m.crew||0,lead:ctx.crewId||null,policy:launchPolicy(),test:spec.testLevel||0,rehearsed:!!spec.rehearsal,
    bill:money(q.flightBurn),tests:money((q.testCost||0)+(q.rehearsalCost||0)),inquiry:0,paid:0,sponsored});
  if(b) b.flight=id; comebackLiftoff(flightRecord(id),spec,m);
}
/* A flight already under way when the registry was added has no record, so its result starts one. */
function recordLanding(ctx,m,outcome,tx,day,paid,ops,note){
  let f=flightRecord(ctx.transactionId)||flightLog().find(x=>!x.kind&&x.hull&&x.hull===ctx.hullId); if(!f){ recordLiftoff(m,tx,ctx.hullId,ctx); f=flightLog()[flightLog().length-1]; } if(f.kind) return;
  f.kind=outcome.kind; f.down=day; f.sub=outcome.kind==='success'?null:outcome.subsystem||null; if(f.sub&&outcome.failPhase) f.phase=outcome.failPhase; f.event=ops&&ctx.ev?String(ctx.ev.title||''):null; f.paid=f.sponsored?0:round2(paid||0); comebackLanding(f); recordFlightStory(f,{...ctx,team:ctx.team||(tx&&tx.team)},m,outcome,note);
}
function recordInquiry(inv,cost){ const f=inv&&flightRecord(inv.flight); if(f) f.inquiry=round2(f.inquiry+cost); }
function recordCancelled(o){ const f=o.started&&o.familyId?familyById(o.familyId):null; if(f) f.cancelled=round2((f.cancelled||0)+orderWorth(o)); }

/* --- reading --- */
const FLIGHT_WORDS={success:['worked','--ok'],partial:['partly worked','--warn'],scrub:['called off in flight','--warn'],abort:['failed, crew safe','--bad'],rescued:['failed, crew rescued','--bad'],strand:['lost with its crew','--bad'],loss:['lost','--bad']};
const flightWord=f=>f.kind?FLIGHT_WORDS[f.kind]||[f.kind,'']:['under way','--readout'];
function hullUsable(h){ return ['hangar','preparing','in-flight','in-orbit','docked','recovered'].includes(h.status); }
function hullPlace(h){
  const last=(h.history||[])[(h.history||[]).length-1], when=last?dayToDate(last.abs):'', open=flightLog().find(f=>f.hull===h.id&&!f.kind), way=(state.activeFlights||[]).find(f=>f&&f.ctx&&f.ctx.hullId===h.id);
  if(h.status==='hangar'){ const o=hangarList().find(x=>x.hullId===h.id); return `Hangar${o?missionById(o.missionId)?`, for ${o.missionName||o.name}`:', with no job':''}`; }
  if(h.status==='preparing') return 'On the pad';
  if(h.status==='in-flight') return `Flying${open?` ${open.name}`:''}${way&&way.arriveAbs?`, arrives ${dayToDate(way.arriveAbs)}`:''}`;
  if(h.status==='in-orbit'){ const a=orbitAssetList().find(x=>x&&x.hullId===h.id); return `In orbit${a?` as ${a.name}`:''}`; }
  if(h.status==='docked') return 'Docked at a station';
  if(h.status==='recovered'){ const o=buildQueueList().find(x=>x.refit===h.id); return o?`Being refitted${missionById(o.missionId)?` for ${o.missionName}`:''}`:'Recovered, can be refitted'; }
  return `${{expended:'Used up',lost:'Lost',scrapped:'Scrapped'}[h.status]||h.status} ${when}`;
}
function hullConditionText(h){ return h.status==='lost'?'Destroyed':h.status==='expended'||h.status==='scrapped'?'Gone':h.flights?`Flown ${h.flights} time${h.flights===1?'':'s'}`:'New'; }
/* A product, or every rocket that never belonged to one when `fam` is null. */
function fleetView(fam){
  const id=fam?fam.id:null, hulls=hullList().filter(h=>(h.familyId||null)===id), log=flightLog().filter(f=>f.fam===id), done=log.filter(f=>f.kind), orders=buildQueueList().filter(o=>o.kind!=='station-module'&&(o.familyId||null)===id), builds=hulls.flatMap(h=>(h.builds||[]).map(b=>({b,h})));
  const sum=(a,f)=>round2(a.reduce((t,x)=>t+f(x),0)), flights=fam?fam.flights||0:hulls.reduce((n,h)=>n+(h.flights||0),0), wins=fam?fam.successes||0:done.filter(f=>f.kind==='success').length, losses=fam?fam.losses||0:done.filter(f=>/^(abort|strand|loss|rescued)$/.test(f.kind)).length;
  const paid=sum(done,f=>f.paid), flown=sum(builds.filter(x=>x.b.flight),x=>x.b.cost), bills=sum(log,f=>f.bill-f.tests), tests=sum(log,f=>f.tests), inquiry=sum(log,f=>f.inquiry), scrapped=round2(sum(builds.filter(x=>!x.b.flight&&x.h.status==='scrapped'),x=>x.b.cost)+(fam&&fam.cancelled||0)), stock=round2(sum(builds.filter(x=>!x.b.flight&&x.h.status!=='scrapped'),x=>x.b.cost)+sum(orders,orderWorth));
  const work=round2(paid-flown-bills), names={}; log.forEach(f=>names[f.name]=(names[f.name]||0)+1); if(!log.length) [...orders,...hangarList().filter(o=>hulls.some(h=>h.id===o.hullId))].forEach(o=>names[o.missionName||o.name]=1);
  const latest=builds.map(x=>x.b).sort((a,b)=>b.day-a.day)[0]||null, inquiries=(state.investigations||[]).filter(v=>v.status==='open'&&log.some(f=>f.id===v.flight));
  return {fam,hulls,log,done,orders,latest,flights,wins,losses,early:Math.max(0,flights-log.length),usable:hulls.filter(hullUsable),paid,flown,bills,work,tests,inquiry,scrapped,develop:round2(tests+inquiry+scrapped),stock,net:round2(work-tests-inquiry-scrapped),
    role:Object.keys(names).sort((a,b)=>names[b]-names[a])[0]||'', retired:!!fam&&retiredFamilies().includes(fam), inquiries};
}
function fleetStatus(v){
  if(v.retired) return ['Retired','--muted']; if(v.inquiries.length) return ['Investigation open','--warn']; if(v.log.some(f=>!f.kind)) return ['Flying now','--readout'];
  if(v.hulls.some(h=>h.status==='hangar')) return ['Ready to fly','--ok']; if(v.orders.length) return ['Being built','--readout']; return v.flights?['Idle','--muted']:['Never flown','--muted'];
}
function fleetExperience(fam){ if(!fam) return 'None. One-off rockets do not build experience'; const n=familyExperience(fam), from=(fam.inherited||0); return `${n} of ${FAM_EXP_CAP}${from?`, ${from} inherited`:''}`; }

/* --- the page --- */
let _fleetSel=null; /* {kind:'product'|'rocket', id}; one-off rockets are the product with no id */
function resetFleetPage(){ _fleetSel=null; }
function openFleet(kind,id){ _fleetSel=kind?{kind,id:id||null}:null; if(modalOpen()&&hideModal()===false) return; if(state.tab==='fleet') render(); else setTab('fleet'); }
const fleetLink=(kind,id,text)=>`<button class="link-btn" type="button" onclick="openFleet('${kind}','${id||''}')">${esc(text)}</button>`;
function fleetProductName(id){ const f=id&&familyById(id); return f?f.name:'One-off rockets'; }
function fleetTable(heads,rows){ return `<table class="cmp-table fleet-table"><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>{ const [v,col]=[].concat(c); return i?`<td${col?` style="color:var(${col})"`:''}>${v}</td>`:`<th scope="row">${v}</th>`; }).join('')}</tr>`).join('')}</tbody></table>`; }
const plural=(n,one)=>`${n} ${one}${n===1?'':'s'}`;
function fleetRecordText(v){ return v.flights?`${v.wins} of ${v.flights} worked${v.losses?`, ${v.losses} lost`:''}`:'No flights'; }
function fleetProductRow(v){
  const [s,c]=fleetStatus(v);
  return [`${fleetLink('product',v.fam&&v.fam.id,fleetProductName(v.fam&&v.fam.id))}${v.role?`<br><span class="dim">${esc(v.role)}</span>`:''}`,[s,c],String(v.usable.length),fleetRecordText(v),fleetExperience(v.fam).split('.')[0],v.latest?fM(v.latest.cost):'—',v.done.length?[signedM(v.work),v.work>=0?'--ok':'--warn']:'—'];
}
const FLEET_HEADS=['Rocket','Now','In service','Record','Experience','Latest cost','Earned by flying'];
function fleetDrawingsHTML(){
  const list=blueprints(); return `<div class="card"><h3>Drawings</h3><p class="muted">Saved designs. Nothing here has been built, and changing one never changes a rocket.</p>${list.length?list.map(b=>`<div class="fin-row"><span>${esc(b.name)} <span class="dim">${esc(b.summary||'')}, saved ${esc(b.born)}</span></span><button class="btn" type="button" onclick="openDrawing('${b.id}')">Open on the bench</button></div>`).join(''):'<p class="muted">None saved. Save one from the Design Bench.</p>'}</div>`;
}
function openDrawing(id){ if(loadBlueprint(id)===false) return; setTab('bench'); }
function fleetIndexHTML(){
  const live=vehicleFamilies().map(fleetView), one=fleetView(null), old=retiredFamilies().map(fleetView), rows=live.concat(one.hulls.length||one.orders.length?[one]:[]);
  return `${pageHeadHTML('Fleet','Every rocket you have drawn, built and flown.','--dom-engineering')}
    <div class="card"><h3>In service</h3>${rows.length?fleetTable(FLEET_HEADS,rows.map(fleetProductRow))+'<p class="muted cmp-note">Earned by flying is pay from flights, less the rockets and launches. Tests and investigations are shown inside each one. Bonuses, grants and running costs are not included.</p>':'<p class="muted">Nothing has been built yet. Your first rocket appears here when it is ordered.</p>'}${live.length?'':'<p class="muted cmp-note">Register a design as a family on the Design Bench and its flights build experience.</p>'}</div>
    ${fleetDrawingsHTML()}${old.length?`<div class="card"><h3>Retired</h3>${fleetTable(FLEET_HEADS,old.map(fleetProductRow))}</div>`:''}`;
}
function fleetBack(id,label){ return `<div class="page-actions fleet-back">${id===undefined?`<button class="btn ghost" type="button" onclick="openFleet()">‹ All rockets</button>`:`<button class="btn ghost" type="button" onclick="openFleet('product','${id||''}')">‹ ${esc(label)}</button>`}</div>`; }
function configText(c){
  const u=t=>`${esc((ENGINES[t.eng]||{}).name||t.eng)} ×${t.count}, ${t.prop.toFixed(1)} t${Math.abs(t.dia-1)>1e-6?`, ×${t.dia.toFixed(2)} wide`:''}`, out=c.stages.map((t,i)=>[`Stage ${i+1}`,u(t)]);
  if(c.boosters) out.push(['Strap-ons',u(c.boosters)]); for(const [k,l] of [['transfer','Transfer stage'],['descent','Descent stage'],['ascent','Ascent stage']]) if(c[k]) out.push([l,u(c[k])]);
  const part=(k,id)=>esc((PART_TABLES[k][id]||{}).name||id||''); out.push(['Fitted with',[part('tank',c.tank),c.wall?part('wall',c.wall):'',c.dome?part('dome',c.dome):'',part('avionics',c.avionics),c.fairing?part('fairing',c.fairing):'',c.recovery?c.landBy&&c.landBy.by==='chute'?'parachutes on the first stage':'legs on the first stage':'',c.engineOut?'engine-out control':'',c.crewed?'crew systems':''].filter(Boolean).join(', ')]); return out;
}
function fleetFactsHTML(rows){ return `<dl class="job-facts">${rows.filter(Boolean).map(([k,v,c])=>`<div><dt>${k}</dt><dd${c?` style="color:var(${c})"`:''}>${v}</dd></div>`).join('')}</dl>`; }
function flightRowHTML(f,shown){
  const [w,c]=flightWord(f), h=hullById(f.hull), who=f.lead&&personById(f.lead), money=round2(f.paid-f.bill);
  return `<details class="fleet-flight" data-fold="flight-${esc(f.id)}"><summary><span>${dayToDate(f.up)}</span><b>${esc(f.name)}</b><span style="color:var(${c||'--ink'})">${w}</span></summary>
    ${fleetFactsHTML([h&&shown!=='rocket'?['Rocket',fleetLink('rocket',h.id,h.serial)]:null,f.fam&&shown!=='product'?['Type',`${fleetLink('product',f.fam,fleetProductName(f.fam))}${f.rev?`, revision ${f.rev}`:''}`]:f.rev?['Revision',String(f.rev)]:null,f.odds===null?null:['Chance given at launch',`${Math.round(f.odds*100)}%`],['Before launch',`${f.test?esc(TEST_LEVELS[f.test].name):'No test'}${f.rehearsed?', rehearsed':''}`],['Launch calls',esc((LAUNCH_POLICIES[f.policy]||{}).label||f.policy)],
      f.crew?['Crew',`${f.crew}${who?`, led by ${esc(who.name)}`:''}`]:null,f.kind?['Ended',dayToDate(f.down)]:null,f.sub?['What failed',esc((SUBSYS_LABEL[f.sub]||f.sub).toLowerCase())]:null,f.event?['On the way',esc(f.event)]:null,f.sponsored?['Money','Paid for by the sponsor']:['Launch bill',`${fM(f.bill)}${f.tests?`, ${fM(f.tests)} of it testing`:''}`],f.inquiry?['Investigation',fM(f.inquiry)]:null,f.kind&&!f.sponsored?['Paid',`${fM(f.paid)}, ${signedM(money)} after the launch bill`]:null])}</details>`;
}
function fleetFlightsHTML(log,early,shown){
  const list=log.slice().reverse(), row=f=>flightRowHTML(f,shown); if(!list.length&&!early) return '<p class="muted">No flights yet.</p>';
  return `${list.slice(0,12).map(row).join('')}${list.length>12?`<details class="att-more" data-fold="older-flights"><summary>${list.length-12} older</summary>${list.slice(12).map(row).join('')}</details>`:''}${early?`<p class="muted cmp-note">${plural(early,'earlier flight')} from before these records began ${early===1?'is':'are'} counted in the record but not listed.</p>`:''}`;
}
function fleetRevisionsHTML(v){
  const revs=familyRevisions(v.fam), first=revs[0].config, bench=familyFit(v.fam,state,curMission()), now=familyFitOk(bench)?findRevision(v.fam,hardwareConfig(state,curMission())):null;
  return `<div class="card"><h3>Revisions</h3><p class="muted">Each is one exact set of hardware, recorded when it is first built. Small changes keep the experience. Larger ones need a new family.</p>${fleetTable(['Revision','Changed from the first','Built','Record',''],revs.slice().reverse().map(r=>{ const f=v.log.filter(x=>x.rev===r.n&&x.kind), made=v.hulls.reduce((n,h)=>n+(h.builds||[]).filter(b=>b.rev===r.n).length,0), fit=compareHardware(first,r.config);
    return [`${r.n}${now&&now.n===r.n?' <span class="pill active">on your bench</span>':''}`,r.n===1?'<span class="dim">As registered</span>':fit.minor.concat(fit.major).map(esc).join('<br>'),String(made),f.length?`${f.filter(x=>x.kind==='success').length} of ${f.length} worked`:'No flights',now&&now.n===r.n?'':pageLink('Put on the bench',`benchDesign('${revKey(v.fam,r.n)}')`)]; }))}
    <details class="att-more" data-fold="hardware"><summary>Hardware as registered</summary>${fleetFactsHTML(configText(first))}</details></div>`;
}
function fleetHullsHTML(v){
  const list=v.hulls.slice().sort((a,b)=>hullUsable(b)-hullUsable(a)||b.builtAbs-a.builtAbs||parseInt(b.id.slice(5),10)-parseInt(a.id.slice(5),10)), row=h=>{ const b=hullBuild(h); return [fleetLink('rocket',h.id,h.serial),b&&b.rev?String(b.rev):'—',esc(hullPlace(h)),hullConditionText(h),dayToDate(h.builtAbs),b?fM(h.builds.reduce((t,x)=>t+x.cost,0)):'—']; }, heads=['Serial','Revision','Where','Condition','Built','Cost'];
  return `<div class="card"><h3>Rockets</h3>${list.length?fleetTable(heads,list.slice(0,12).map(row)):'<p class="muted">None built yet.</p>'}${list.length>12?`<details class="att-more" data-fold="older-rockets"><summary>${list.length-12} more</summary>${fleetTable(heads,list.slice(12).map(row))}</details>`:''}
    ${v.orders.length?`<h3 style="margin-top:14px">On order</h3>${v.orders.map(o=>`<button type="button" class="fin-row" onclick="setTab('production')"><span>${esc(o.missionName||o.name)} <span class="dim">${orderRevisionText(v.fam,o)}${o.serial?`${o.refit?rocketName(o.refit):hullSerial(o.serial)}, `:''}${orderPaused(o)?'paused':orderWaiting(o)?'waiting for a bay':`ready about ${rolloutDate(o)}`}</span> →</span><b>${fM(orderWorth(o))}</b></button>`).join('')}`:''}</div>`;
}
function orderRevisionText(fam,o){ if(!fam) return ''; const r=findRevision(fam,o.config||hardwareConfig(o.spec,missionById(o.missionId))); return r?`revision ${r.n}, `:'new revision, '; }
function fleetMoneyHTML(v){
  const row=(k,n,cls)=>`<div class="fin-row${cls||''}"><span>${k}</span><b style="color:var(${cashColor(n)})">${signedM(n)}</b></div>`, some=v.log.length||v.hulls.some(h=>hullBuild(h));
  const text=!v.done.length?'No flight has finished yet.':!v.develop?'Nothing was spent on tests, investigations or scrapped rockets.':v.net>=0?`It has earned back the ${fM(v.develop)} spent on proving it.`:v.work>0?`It still has ${fM(-v.net)} to earn back.`:'Flying it has cost more than it was paid.';
  return `<div class="card"><h3>What it has earned</h3>${some?`${row('Paid for its flights',v.paid)}${row('Rockets it flew',-v.flown)}${row('Launches',-v.bills)}${row('Earned by flying',v.work,' fin-total')}
    ${v.tests?row('Tests and rehearsals',-v.tests):''}${v.inquiry?row('Investigations',-v.inquiry):''}${v.scrapped?row('Cancelled or scrapped',-v.scrapped):''}${v.develop?row('After proving it',v.net,' fin-total'):''}<p class="muted cmp-note">${text}${v.stock?` ${fM(v.stock)} more is in rockets not flown yet.`:''}</p>`:'<p class="muted">Nothing spent or earned yet.</p>'}</div>`;
}
function fleetProductHTML(fam){
  const v=fleetView(fam), [s,c]=fleetStatus(v), parent=fam&&fam.parentId&&familyById(fam.parentId), kids=fam?[...vehicleFamilies(),...retiredFamilies()].filter(f=>f.parentId===fam.id):[], waiting=v.usable.length+v.orders.length;
  const act=!fam?'':v.retired?pageButton('Bring back into service',`reopenFamily('${fam.id}')`):pageButton('Put it on the bench',`flyFamily('${fam.id}')`)+pageButton('Retire',`retireFamily('${fam.id}')`);
  return `${fleetBack()}${pageHeadHTML(fleetProductName(fam&&fam.id),fam?`${v.role?`Mostly ${v.role}. `:''}Registered ${fam.born}.`:'Rockets that were never registered as a family.','--dom-engineering')}
    <div class="card page-lead">${fleetFactsHTML([['Now',s,c],['In service',plural(v.usable.length,'rocket')+(v.orders.length?`, ${v.orders.length} on order`:'')],['Record',fleetRecordText(v)],['Experience',fleetExperience(fam)],fam?['Which gives',`+${(familyRelBonus(fam)*100).toFixed(0)} points of reliability, ${Math.round((1-familyBuildMult(fam))*100)}% off each rocket`]:null,parent?['Developed from',fleetLink('product',parent.id,parent.name)]:null,kids.length?['Led to',kids.map(k=>fleetLink('product',k.id,k.name)).join(', ')]:null])}
      ${v.inquiries.length?`<p class="muted">An investigation is open: ${v.inquiries.map(i=>esc((SUBSYS_LABEL[i.sub]||i.sub).toLowerCase())).join(', ')}. ${pageLink('See it in Engineering',"setTab('bench')")}</p>`:''}
      ${act?`<div class="page-actions">${act}</div>`:''}${fam?`<p>${recordLinkHTML('product',fam.id)}</p>`:''}${fam&&!v.retired?`<p class="muted cmp-note">Retiring keeps every record.${waiting?` The ${plural(waiting,'rocket')} built or on order can still fly.`:''}</p>`:''}</div>
    <div class="fin-grid">${fleetMoneyHTML(v)}<div class="card"><h3>Flights</h3>${fleetFlightsHTML(v.log,v.early,'product')}</div></div>${fam?fleetRevisionsHTML(v)+revisionCompareHTML(fam):''}${fleetHullsHTML(v)}`;
}
const pageLink=(label,act)=>`<button class="link-btn" type="button" onclick="${act}">${esc(label)}</button>`;
function fleetRocketHTML(h){
  const fam=h.familyId&&familyById(h.familyId), b=hullBuild(h), rev=fam&&b?familyRevisions(fam).find(r=>r.n===b.rev):null, config=rev?rev.config:h.config, log=flightLog().filter(f=>f.hull===h.id), early=Math.max(0,(h.flights||0)-log.length);
  const words={rollout:'Built',refurbished:'Refitted',launched:'Launched',recovered:'Recovered',expended:'Used up',lost:'Lost',scrapped:'Scrapped',docked:'Docked','in-orbit':'Left in orbit','legacy rollout':'Built',assigned:'Given a job'}, name=id=>(id&&(log.find(f=>f.missionId===id)||missionById(id))||{}).name||'';
  return `${fleetBack(fam?fam.id:null,fleetProductName(fam&&fam.id))}${pageHeadHTML(h.serial,`${fam?`${fam.name}${b&&b.rev?`, revision ${b.rev}`:''}`:'A one-off rocket'}.`,'--dom-engineering')}
    <div class="fin-grid"><div class="card">${fleetFactsHTML([['Where',esc(hullPlace(h))],['Condition',hullConditionText(h)],['Recovery system',h.recoveryFitted?h.cameBack===false?'Fitted, and lost on the way down':'Fitted':'None, it flies once'],...(h.builds||[]).map((x,i)=>[i?`Refitted ${dayToDate(x.day)}`:`Built ${dayToDate(x.day)}`,`${fM(x.cost)}${x.mission?`, for ${esc(x.mission)}`:''}`])])}
      ${h.status==='hangar'?`<div class="page-actions">${pageButton('Decide whether to fly',`goToHull('${h.id}')`,true)}</div>`:''}<p>${recordLinkHTML('rocket',h.id)}</p></div>
      <div class="card"><h3>As built</h3>${config?fleetFactsHTML(configText(config)):'<p class="muted">Built before these records began.</p>'}</div>
      <div class="card"><h3>Flights</h3>${fleetFlightsHTML(log,early,'rocket')}</div>
      <div class="card"><h3>Its life</h3>${(h.history||[]).slice().reverse().map(e=>`<div class="fin-row"><span>${esc(words[e.outcome]||e.outcome)}${name(e.missionId)?` <span class="dim">${esc(name(e.missionId))}</span>`:''}</span><b>${dayToDate(e.abs)}</b></div>`).join('')}</div></div>`;
}
function fleetPageHTML(){
  const s=_fleetSel; if(s&&s.kind==='rocket'){ const h=hullById(s.id); if(h) return fleetRocketHTML(h); } if(s&&s.kind==='product'){ const f=s.id?familyById(s.id):null; if(f||!s.id) return fleetProductHTML(f); }
  return fleetIndexHTML();
}
function flyFamily(id){ if(loadFamily(id)===false) return; setTab('bench'); }
/* The bench checks parts, people and cash again before anything can be ordered. */
function reopenFamily(id){
  if(!guardOrdinaryAction('Vehicle-family registry')) return false; const fam=retiredFamilies().find(f=>f.id===id); if(!fam) return false;
  state.retiredVehicles=retiredFamilies().filter(f=>f!==fam); vehicleFamilies().push(fam); recordEvent('rocket','note',`${fam.name} back in service.`,[aboutProduct(fam.id)]); log('info',`${fam.name} is back in service. Its record of ${plural(fam.flights||0,'flight')} stands.`); render(); return true;
}
