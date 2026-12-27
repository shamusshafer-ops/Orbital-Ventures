/* ---------- OV-W1: the three tabs of Engineering ----------
   Rockets (the bench and its hangar), satellites and probes, stations and bases. Every tab is there from the first day: what cannot be built yet
   is listed with the research that opens it. These pages only read. The rules stay in craft.js and module.js, the building in their workshops. */
const ENG_TABS=[['bench','Rockets'],['craft','Satellites and probes'],['modules','Stations and bases']];
function engTabsHTML(){ return `<nav class="shop-tabs eng-tabs" aria-label="What to build">${ENG_TABS.map(([id,t])=>`<button type="button" class="${state.tab===id?'on':''}" ${state.tab===id?'aria-current="page"':''} onclick="setTab('${id}')">${t}</button>`).join('')}</nav>`; }
const engThumb=id=>{ const K=craftKitArt(), src=K&&K.thumbs[id]; return src?`<img class="eng-pic" alt="" src="${src}">`:''; };
const engResearch=(id,text)=>pageLink(text||((RESEARCH.find(r=>r.id===id)||{}).name||id).replace(/&amp;/g,'&'),`setTab('rnd');selectResearch('${id}')`);

/* A job to draw for, whether or not it has been offered yet: the real one when there is one. */
function craftStand(key){
  const now=curMission(); if(!key||craftKey(now)===key) return now;
  if(/^probe_/.test(key)){ const g=key.slice(6), P=SUN_PROBES[g]; return P?(state.contractOffers||[]).find(o=>o.probe===g)||{id:key,stand:true,probe:g,name:P.name,days:P.days,crew:0,profile:[]}:null; }
  const d=passiveDef(key); if(d&&d.service) return {id:key,stand:true,name:passiveContractDisplay(d).name||d.name,crew:0,payload:d.service.payload,service:{contractId:key}};
  const m=missionById(key); return m?Object.assign({stand:true},m):null;
}
/* Where this job stands today: [words, colour, is it open]. */
function craftJobState(key){
  if(craftKey(curMission())===key) return ['On your bench now','--ok',true];
  if(/^probe_/.test(key)){ const g=key.slice(6), n=probePast(g), r=['deep_space',SUN_PROBES[g].research].find(id=>!partKnown(id)); if(r) return [`Needs ${engResearch(r)}`,'--warn',false]; return probeOpen(g)?[n?`Flown ${n===1?'once':n+' times'}`:'You can send it','--ok',true]:[esc(probeNeeds(g)),'--warn',false]; }
  const d=passiveDef(key), m=d?null:missionById(key), q=d||m, prior=d&&d.reqMission&&!state.completed[d.reqMission]?missionById(d.reqMission):null, s=d?passiveStatus(key):'';
  if(s==='active') return ['You have this contract','--ok',true]; if(m&&state.completed[key]) return ['Flown','--ok',true];
  if(prior) return [`Comes after ${esc(prior.name)}`,'--warn',false]; if(q.reqResearch&&!partKnown(q.reqResearch)) return [`Needs ${engResearch(q.reqResearch)}`,'--warn',false]; if(q.minRep&&state.rep<q.minRep) return [`Needs ${q.minRep} reputation. You have ${Math.floor(state.rep)}`,'--warn',false];
  if(d&&d.frameOf&&!networkEarned(d.frameOf)) return ['Offered to a company this customer already trusts','--warn',false]; if(m&&!missionTechMet(m)) return [needsTrackingNetwork(m)&&trackingStationCount()<1?'Needs a tracking station':'Needs more research','--warn',false];
  return s==='cooldown'?['The customer is taking a break','--warn',false]:s==='locked'?['Not offered now','--warn',false]:['Open in Commercial','--ok',true];
}
function engCraftCard(key){
  const m=craftStand(key), job=craftJob(m); if(!job) return ''; const probe=!!m.probe, [text,col,open]=craftJobState(key), d=(state.crafts||{})[key]||null, f=d&&craftFacts(d,job), bad=d?craftWarnings(d,job,craftCover(m)).filter(w=>w.bad).length:0, up=(state.craftUp||[]).filter(c=>c.key===key&&!c.over).length;
  return {open,html:`<article class="card job-card eng-card${open?'':' eng-shut'}"><div class="eng-top">${engThumb(d?d.body:probe?'body_frame':'body_drum')}<div><h3>${esc(m.name)}</h3><p style="color:var(${col})">${text}</p></div></div>
    <dl class="job-facts"><div><dt>Must give</dt><dd>${esc(CRAFT_GIVES[job.gives])}</dd></div><div><dt>Must last</dt><dd>${craftMonths(job.months)}</dd></div><div><dt>Your design</dt><dd>${d?`${(f.mass*1000).toFixed(0)} kg, ${fM(f.cost*eraCostMult())}${bad?', <span style="color:var(--bad)">has problems</span>':''}`:'none yet'}</dd></div>${up?`<div><dt>Working now</dt><dd>${up}</dd></div>`:''}</dl>
    <button class="btn" type="button" onclick="showCraftShop('${key}')">${d?'Change it':open?'Build your own':'Draw one ahead of time'}</button></article>`};
}
const engSplit=(keys,make)=>{ const L=keys.map(make).filter(Boolean); return L.filter(x=>x.open).concat(L.filter(x=>!x.open)).map(x=>x.html).join(''); };
/* What is still to come, by the project that brings it. */
function engWaitingHTML(title,...tables){
  const all=tables.flatMap(t=>Object.values(t)), shut=all.filter(p=>!craftOpen(p)), by={}; for(const p of shut) (by[p.research]=by[p.research]||[]).push(p.name);
  return `<div class="card"><h3>${title}</h3><p class="muted">${all.length-shut.length} of ${all.length} are ready to use.${shut.length?' The rest wait for research:':''}</p>${shut.length?fleetTable(['Research','Brings'],Object.entries(by).map(([r,L])=>[engResearch(r),esc(L.join(', '))])):''}</div>`;
}
function craftPageHTML(){
  const keys=Object.keys(CRAFT_JOBS), up=craftRegistry(), sats=keys.filter(k=>!/^probe_/.test(k));
  return `${engTabsHTML()}${pageHeadHTML('Satellites and probes','Draw one for any job. A design costs nothing until a rocket carries it.','--dom-research')}
    ${up?`<div class="card"><h3>Working up there</h3>${fleetTable(['Craft','State'],up.items.map(i=>[esc(i.name),esc(i.status)]))}</div>`:''}
    <h3 class="eng-h">Satellites</h3><div class="job-grid">${engSplit(sats,engCraftCard)}</div><h3 class="eng-h">Your own probes</h3><div class="job-grid">${engSplit(keys.filter(k=>/^probe_/.test(k)),engCraftCard)}</div>
    ${engWaitingHTML('Bodies and parts',CRAFT_BODIES,CRAFT_PARTS)}`;
}

/* --- stations and bases --- */
function engSiteCard(def){
  const built=facilityBuilt(def.id), fs=facilityState(def.id), why=built?'':canFound(def.id).why, req=!built&&def.reqMission&&!state.completed[def.reqMission], n=built?facilityModuleList(fs).length:0, F=built?stationFacts(fs,def.body):null, busy=!built&&fs;
  return {open:!req,html:`<article class="card job-card eng-card${req?' eng-shut':''}"><div class="eng-top">${engThumb(modGround(def.body)?'hull_dome':'hull_long')}<div><h3>${esc(def.name)}</h3><p style="color:var(${built?'--ok':req?'--warn':'--muted'})">${built?facilityMothballed(def.id)?'Closed for now':`${n} module${n===1?'':'s'}`:busy?'Being set up':req?`Comes after ${esc(missionById(def.reqMission).name)}`:why?esc(why):'You can start it now'}</p></div></div>
    ${F?`<dl class="job-facts"><div><dt>People</dt><dd>${F.people}</dd></div><div><dt>A crew can stay</dt><dd>${craftMonths(F.stay)}</dd></div></dl>`:`<p class="muted">${esc(def.blurb)}</p>`}
    <div class="page-actions">${pageButton(built?'Open it':'See the place',`goOutpost('${def.id}')`,built)}${pageButton(built?'Design a module for it':'Design its first module',`showModShop('${def.id}',null,null,${built?'null':"'core'"})`)}</div></article>`};
}
function engOwnCard(md){
  const T=MOD_BODIES[md.design.body], site=md.surface?'lunar_base':'leo_station', used=ownBuilt(md.id); return `<article class="card job-card eng-card"><div class="eng-top">${engThumb(md.design.body)}<div><h3>${esc(md.name)}</h3><p class="muted">${T.name}${used?'. Built or on order':''}</p></div></div>
    <dl class="job-facts"><div><dt>Weight</dt><dd>${md.stats.mass.toFixed(1)} t</dd></div><div><dt>Costs</dt><dd>${fM(md.cost*eraCostMult())}</dd></div>${md.stats.crew?`<div><dt>Beds</dt><dd>${md.stats.crew}</dd></div>`:''}</dl><div class="page-actions">${pageButton(used?'Draw a new one from it':'Change it',`showModShop('${site}','${md.id}')`)}${used?'':pageButton('Throw it away',`engForget('${md.id}')`)}</div></article>`;
}
function engForget(id){ if(!guardOrdinaryAction('Module design')) return false; const md=ownModuleDef(id); if(!md||!modForget(id)) return false; if(state.coreFor) for(const k of Object.keys(state.coreFor)) if(state.coreFor[k]===id){ state.coreFor=Object.assign({},state.coreFor); delete state.coreFor[k]; } log('note',`Module design thrown away: ${md.name}.`); render(); return true; }
function engReadyCard(md){
  const open=partKnown(md.reqResearch), plan=MOD_STOCK_PLAN[md.id]; return {open,html:`<article class="card job-card eng-card${open?'':' eng-shut'}"><div class="eng-top">${engThumb(plan&&plan[0])}<div><h3>${esc(md.name)}</h3><p style="color:var(${open?'--ok':'--warn'})">${open?`Ready to order${md.surface?', for bases only':''}`:`Needs ${engResearch(md.reqResearch)}`}</p></div></div><p class="muted">${esc(md.blurb)}</p>
    <dl class="job-facts"><div><dt>Weight</dt><dd>${md.stats.mass.toFixed(1)} t</dd></div><div><dt>Costs</dt><dd>${fM(md.cost*eraCostMult())}</dd></div></dl></article>`};
}
function modulesPageHTML(){
  const own=Object.values(ownModules()).filter(md=>!md.site&&md.design);
  return `${engTabsHTML()}${pageHeadHTML('Stations and bases','Design modules here. They are ordered from the outpost they are for.','--dom-exploration')}
    <h3 class="eng-h">Places to build</h3><div class="job-grid">${engSplit(FACILITY_DEFS,engSiteCard)}</div>
    <h3 class="eng-h">Your own modules</h3>${own.length?`<div class="job-grid">${own.map(engOwnCard).join('')}</div>`:''}<div class="card page-lead">${own.length?'':'<b>None yet</b><p class="muted">Draw one from the hull up: beds, air, power, laboratories. It costs nothing until you order it.</p>'}<div class="page-actions">${pageButton('New module for a station',"showModShop('leo_station')",!own.length)}${pageButton('New module for a base',"showModShop('lunar_base')")}</div></div>
    <h3 class="eng-h">Ready-made modules</h3><div class="job-grid">${engSplit(STATION_MODULES,engReadyCard)}</div>
    ${engWaitingHTML('Hulls and parts',MOD_BODIES,MOD_PARTS)}`;
}
