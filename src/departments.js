/* ---------- OV-C2.2: departments, Back and the top bar's cash line ----------
   Navigation only. A department is a name for an existing screen or dialog: opening one never buys, commits,
   launches or advances time, and nothing here is saved. docs/company-redesign/ROUTES.md maps every older route. */
const NAV_DEPTS=Object.freeze([
  {id:'hq',         label:'Headquarters',    icon:'⌂', key:'1', scene:'command', open:()=>setTab('command'), blurb:'The Cape, what needs you, and what happens next.',
    also:[['World map: everything you have, live','openWorld()'],['Doctrine',"setTab('doctrine')"]]},
  {id:'commercial', label:'Commercial',      icon:'✍', key:'2', scene:'commercial', open:()=>setTab('commercial'), blurb:'Flight contracts, standing services and the competition.',
    also:[['Contracts, large view','openContractsPopout()'],['Rivals',"setTab('rivals')"]]},
  {id:'engineering',label:'Engineering',     icon:'✎', key:'3', scene:'bench', open:()=>setTab('bench'), blurb:'The Design Bench: rockets, tests, families and failure investigations.',
    also:[['Satellites and probes',"setTab('craft')"],['Stations and bases',"setTab('modules')"],['Testing: what each test would do',"setTab('testing')"],['Fleet: products, rockets and flights',"openFleet()"],['Hangar, full screen','openVehPopout()']]},
  {id:'production', label:'Production',      icon:'⚙', key:'4', scene:'production', open:()=>setTab('production'), blurb:'Build orders, assembly bays, engines, parts and materials.',
    pinned:()=>productionStarted(), none:()=>productionStarted()?'':'Nothing ordered yet. Commit a build in Engineering first.'},
  {id:'operations', label:'Operations',      icon:'🚀', key:'5', scene:'operations', open:()=>setTab('operations'), blurb:'Finished rockets, flights under way and craft in orbit.',
    pinned:()=>productionStarted(), none:()=>productionStarted()?'':'No rockets yet. The first one appears here when it is built.',
    also:[['Missions in flight','showFlightsModal()']]},
  {id:'finance',    label:'Finance',         icon:'$', key:'6', scene:'finance', open:()=>setTab('finance'), blurb:'Cash, promises, running costs and public support.',
    also:[['Public support','openPublicSupport()']]},
  {id:'research',   label:'Research',        icon:'⚛', key:'7', scene:'rnd', open:()=>setTab('rnd'), blurb:'The technology tree, research divisions and partners.'},
  {id:'personnel',  label:'Personnel',       icon:'👥', key:'8', scene:'personnel', open:()=>setTab('personnel'), blurb:'Hire, train, assign and rest your people.',
    pinned:()=>personnelRelevant(), none:()=>(state.staff||[]).length?'':'No one hired yet. You can fly the first missions without specialists.'},
  {id:'infrastructure',label:'Infrastructure',icon:'⬡', key:'9', scene:'station', open:()=>setTab('sites'), blurb:'Stations, surface bases and the propellant market. Plan them here before you can afford them.',
    pinned:()=>basicTabVisible('station')||basicTabVisible('base'), none:()=>Object.keys(state.facilities||{}).some(facilityBuilt)?'':'Nothing built yet. Crewed Orbit unlocks the first station. You can plan one now.',
    also:[['Orbital station',"setTab('station')"],['Surface base',"setTab('base')"]]},
  {id:'solar',      label:'Map',             icon:'☉', key:'m', scene:'map', open:()=>openWorld('earth'), blurb:'Everything you have, from the Cape to the planets, and the trip planner.',
    pinned:()=>basicTabVisible('map'), also:[['Plan a trip','openPlan()'],['The old Solar System page',"setTab('map')"],['Earth and launch sites','openEarthPopout()']]},
  {id:'history',    label:'Company History', icon:'▤', key:'', scene:'history', open:()=>openHistoryRecord(), blurb:'Firsts, losses, newspapers and the long record.',
    pinned:()=>historyStarted(), none:()=>historyStarted()?'':'No history yet. Your first flight starts it.',
    also:[['Programs and ambition','openPrograms()']]},
]);
function departmentById(id){ return NAV_DEPTS.find(d=>d.id===id)||null; }
function productionStarted(){ return state.flights>0||buildQueueList().length>0||hangarList().length>0; }
function historyStarted(){ return state.flights>0||Object.keys(state.history||{}).length>0; }
function personnelRelevant(){
  if((state.staff||[]).length||understaffedForAlerts().length) return true;
  const next=nextObjective(), m=next&&next.mission, bench=curMission();
  return !!((m&&m.crew>0)||(bench&&bench.crew>0));
}
/* Basic pins what is useful now; Advanced and Expert pin everything. The department on screen is always listed. */
function departmentPinned(d){ return uiLayer()!=='basic'||d.id===currentDepartment()||!d.pinned||!!d.pinned(); }
function currentDepartment(){
  const owner=sceneNavOwner(state.tab), d=NAV_DEPTS.find(x=>x.scene===owner);
  return d?d.id:'hq';
}
function openDepartment(id){
  const d=departmentById(id); if(!d) return false;
  if(typeof ordinaryActionsSuspended==='function'&&ordinaryActionsSuspended()){ guardOrdinaryAction('Navigation'); resumeReorganizationUI(); return false; }
  if(modalOpen()&&hideModal()===false) return false;
  return d.open();
}
function departmentNavHTML(){
  const here=currentDepartment(), back=navBackTarget();
  const rows=NAV_DEPTS.filter(departmentPinned).map(d=>{
    const def=d.scene?sceneDef(d.scene):null, on=d.id===here;
    return `<button id="${def?def.navId:'dept_'+d.id}" class="scene dept${on?' active':''}" type="button" data-dept="${d.id}" onclick="openDepartment('${d.id}')"${on?' aria-current="page"':''} title="${esc(d.blurb)}${d.key?` [${d.key}]`:''}"><span class="cc-icon" aria-hidden="true">${d.icon}</span><span class="cc-nav-label">${esc(d.label)}</span>${def?`<span class="tabbadge hidden" id="${def.badgeId}"></span>`:''}</button>`;
  }).join('');
  return `<button id="navBackBtn" class="dept nav-back" type="button" onclick="goBack()"${back?'':' disabled'} title="${back?`Back to ${esc(back)} [b]`:'Nothing to go back to yet'}"><span class="cc-icon" aria-hidden="true">←</span><span class="cc-nav-label">Back</span></button>${rows}<button id="navAllBtn" class="dept nav-all" type="button" onclick="showAllDepartments()" title="Every department and what is in it"><span class="cc-icon" aria-hidden="true">☰</span><span class="cc-nav-label">All departments</span></button>`;
}
/* The complete list. It is also the text alternative to clicking buildings on the Cape. */
function showAllDepartments(){
  const rows=NAV_DEPTS.map(d=>{
    const none=d.none?d.none():'', also=(d.also||[]).map(([label,fn])=>`<button class="btn ghost" type="button" onclick="if(hideModal()!==false){${fn}}">${esc(label)}</button>`).join('');
    return `<li class="dept-row"><button class="btn dept-open" type="button" onclick="openDepartment('${d.id}')"><span aria-hidden="true">${d.icon}</span> ${esc(d.label)}${d.key?` <kbd>${d.key}</kbd>`:''}</button>
      <div><div>${esc(d.blurb)}</div>${none?`<div class="muted">${esc(none)}</div>`:''}${also?`<div class="dept-also">${also}</div>`:''}</div></li>`;
  }).join('');
  showModal(`<h2>All departments</h2><p class="muted">Opening a department never spends money or moves time.</p><ul class="dept-list">${rows}</ul>${modalClose()}`,true);
}

/* ---------- Back ----------
   renderAll() calls navObserve() before it draws, while the old screen is still in the page, so every way of changing
   screens is covered, including links that set state.tab themselves. Back restores the view, never the campaign:
   the selected job and the draft design are campaign state and stay exactly as the player left them. */
const NAV_BACK_MAX=30;
let _navStack=[], _navHere=null, _navClosedDialog=null;
function navReset(){ _navStack=[]; _navHere=null; _navClosedDialog=null; }
function navScrolls(){
  const out=[]; try{ document.querySelectorAll('#appShell [id]').forEach(el=>{ if(el.scrollTop>0||el.scrollLeft>0) out.push([el.id,el.scrollTop,el.scrollLeft]); }); }catch(e){}
  return {page:(typeof window!=='undefined'&&window.scrollY)||0, panes:out};
}
function navObserve(){
  const key=state.tab;
  if(_navHere&&_navHere.key!==key){
    _navStack.push({..._navHere, benchTab, contractsSubTab, historyTab, record:{..._record}, dialog:_navClosedDialog, scroll:navScrolls()});
    if(_navStack.length>NAV_BACK_MAX) _navStack.shift();
  }
  if(!_navHere||_navHere.key!==key){ _navHere={key, tab:state.tab, dept:currentDepartment()}; _navClosedDialog=null; }
}
function navBackTarget(){ const s=_navStack[_navStack.length-1], d=s&&departmentById(s.dept); return d?d.label:''; }
function goBack(){
  if(typeof ordinaryActionsSuspended==='function'&&ordinaryActionsSuspended()){ guardOrdinaryAction('Navigation'); resumeReorganizationUI(); return false; }
  if(modalOpen()) return hideModal();
  const s=_navStack.pop(); if(!s) return false;
  if(_tabTransitionTimer){ clearTimeout(_tabTransitionTimer); _tabTransitionTimer=null; const vp=document.querySelector('.viewport'); if(vp) revealViewport(vp); }
  state.tab=s.tab; benchTab=s.benchTab; contractsSubTab=s.contractsSubTab; historyTab=s.historyTab; if(s.record) _record=s.record;
  if(isOutpostTab(s.tab)) state.outpostTab=s.tab;
  _navHere={key:s.key,tab:s.tab,dept:s.dept}; _navClosedDialog=null;
  render();
  s.scroll.panes.forEach(([id,top,left])=>{ const el=$(id); if(el){ el.scrollTop=top; el.scrollLeft=left; } });
  try{ window.scrollTo(0,s.scroll.page); }catch(e){}
  if(s.dialog){ activeModal=s.dialog.show; activeModal(); const mb=$('modalBody'); if(mb) mb.scrollTop=s.dialog.top; }
  return true;
}

/* ---------- Top bar: what the cash is already promised to ----------
   A build is paid for when it is ordered; its launch, test and rehearsal bill is not. Those bills are the only
   commitments the game has a price for today. Running costs are shown beside it as Monthly net, not mixed in. */
function flightBillsDue(){
  const out=[];
  for(const rec of [...hangarList(),...buildQueueList()]){
    if(!rec||!rec.spec||!missionById(rec.missionId)) continue;
    try{ const bill=withOrderSpec(rec,()=>{ const m=curMission(), t=TEST_LEVELS[state.testLevel]||TEST_LEVELS[0];
        return round2(computeVehicle().launchCost+(t.cost||0)+(state.rehearsal?rehearsalCost(m):0)); });
      out.push({id:rec.id, name:rec.name||missionById(rec.missionId).name, bill}); }catch(e){}
  }
  return out;
}
function cashPosition(){
  const bills=flightBillsDue(), committed=round2(bills.reduce((a,b)=>a+b.bill,0));
  return {cash:round2(state.money), bills, committed, available:round2(state.money-committed), net:commandSummary().net};
}
/* The soonest dated item in Up Next. "Now" items already have their own list. */
function nextDatedEvent(){ return datedItems()[0]||null; }
function renderTopbarOutlook(){
  const p=cashPosition(), avail=$('stAvail'), net=$('stNet'), next=$('stNext');
  if(avail){
    avail.textContent=fM(p.available); avail.style.color=p.available<0?'var(--bad)':'var(--ink)';
    const tip=p.bills.length?`Cash less ${fM(p.committed)} to fly rockets already ordered: ${p.bills.map(b=>`${b.name} ${fM(b.bill)}`).join(', ')}. Running costs are not included.`:'No rockets are waiting on a flight bill, so all your cash is available. Running costs are not included.';
    avail.title=tip;
  }
  if(net){ net.textContent=(p.net>=0?'+':'−')+fM(Math.abs(p.net)); net.style.color=p.net<0?'var(--bad)':'var(--ok)'; }
  if(next){ const e=nextDatedEvent(); next.textContent=e?`${e.label} · ${outlinerEtaText(e.etaDays)}`:'Nothing scheduled'; next.disabled=!e; next.title=e?`${e.label}, in ${outlinerEtaText(e.etaDays)}. Click to open it.`:'Nothing has a date yet'; }
}
function openNextEvent(){ const e=nextDatedEvent(); if(e) followAttention(orbitUiToken(attentionKey(e))); }
