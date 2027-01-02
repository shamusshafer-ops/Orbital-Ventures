const TL_RENDER_PAGE=12;
let _tlVisible=TL_RENDER_PAGE;
function setTlFilter(id){ _tlFilter=id; _tlVisible=TL_RENDER_PAGE; try{ localStorage.setItem('ov_tlFilter', id); }catch(e){} renderLog(); }
function toggleTlCollapse(){ _tlCollapsed=!_tlCollapsed; try{ localStorage.setItem('ov_tlCollapsed', _tlCollapsed?'1':'0'); }catch(e){} renderLog(); }
function showOlderLog(){ _tlVisible+=TL_RENDER_PAGE; renderLog(); }
// Slice 3: objective sparkle tracking
const _prevObjDoneSet=new Set();
let _objSectionOpen=false;
function resetRenderTransients(){
  financeMonth=null; ledgerShown=12;
  if(railClickTimer){ try{ clearTimeout(railClickTimer); }catch(e){} railClickTimer=null; }
  try{ closeHangar(); closeVehPopout(); }catch(e){}
  try{ closeStationPopout(); closeBasePopout(); closeEarthPopout(); closeCCPopout(); closeContractsPopout(); }catch(e){}
  _tlVisible=TL_RENDER_PAGE; _prevObjDoneSet.clear(); _objSectionOpen=false;
  _frontPageVisible=FRONT_PAGE_RENDER_PAGE; _registryOpen={}; _lastEraVisual=null;
  try{ _htmlCache.clear(); }catch(e){} _htmlCacheStateRef=null;
  _lastTick=0; _benchRumble=null; _hiddenVisuals=null;
}

/* ---------- render ---------- */




/* ---------- P7: The Orbital Wire — front-page artifacts + Chronicle scrapbook ----------
   Firsts, disasters and scoops already fire their own modal/log at the moment they happen
   (showMilestoneModal, fireRivalFirst, maybeRivalDisaster, the crewed-catastrophe branch) —
   this doesn't touch any of that. It just also files a short "front page" record of the same
   moment, browsable later from the Chronicle. Same lazy-default pattern as blueprints() —
   no SAVE_VERSION bump; a legacy save simply starts with an empty wire. */
const FRONT_PAGE_CAP=100; // E0.5-A fold-in: raised 24→100 so the Chronicle retains a fuller history
const FRONT_PAGE_RENDER_PAGE=20;
let _frontPageVisible=FRONT_PAGE_RENDER_PAGE;
function frontPages(){ return state.frontPages=state.frontPages||[]; }
function pushFrontPage(kind, icon, headline, dek, more){ // `more`: {key: flight id, day, facts, about}; see wire.js
  frontPages().unshift({abs:absMonth(), kind, icon, headline, dek, ...more});
  if(frontPages().length>FRONT_PAGE_CAP) dropFrontPage(frontPages());
}
const FRONT_PAGE_KIND_LABEL={milestone:'MILESTONE', scoop:'SCOOPED', disaster:'DISASTER', rival:'RIVAL WIRE'};
// Slice C (2026-07-12): the shared newspaper renderer — now a class-driven .frontpage card so its
// size (.modal.newspaper) and era-evolving look (body.era-X .frontpage {...} in shell.html) live in
// CSS. Structure is intentionally era-agnostic: the fp-chrome bar is hidden except in the spacex era,
// where CSS reveals it as a browser-chrome flourish. All four callers (milestone/hearing/victory/
// Chronicle) render through this one function, so they inherit the treatment for free.
// `live` adds what else happened that year. A page opened later stands alone, because today's news is not its news.
function frontPageHTML(e, live){
  const kind=FRONT_PAGE_KIND_LABEL[e.kind]||'';
  return `<div class="frontpage">
    <div class="fp-chrome"><span class="fp-dot"></span><span class="fp-dot"></span><span class="fp-dot"></span><span class="fp-url">orbitalwire.news/${esc((kind||'wire').toLowerCase())}</span></div>
    <div class="fp-body">
      <div class="fp-masthead">The Orbital Wire</div>
      <div class="fp-dateline">${e.day!=null?dayToDate(e.day):dateOfAbs(e.abs)}</div>
      <div class="fp-kind">${kind}</div>
      <h2 class="fp-headline">${e.icon} ${esc(e.headline)}</h2>
      ${e.dek?`<p class="fp-dek">${esc(e.dek)}</p>`:''}
      ${pageFactsHTML(e)}${live?alsoInNewsHTML(e):''}
    </div>
  </div>`;
}
function showFrontPage(idx){
  const e=frontPages()[idx]; if(!e) return;
  showModal(`${frontPageHTML(e)}<div class="page-actions">${pageEvidenceHTML(e)}<button class="btn" type="button" data-first onclick="hideModal()">Close</button></div>`, 'newspaper');
}
function frontPagesHTML(){
  if(!frontPages().length) return '<div class="dim" style="font-size:12px">No wire copy yet — a first, a disaster or a scoop will file the opening edition.</div>';
  const pages=frontPages(), visible=pages.slice(0,_frontPageVisible);
  const rows=visible.map((e,i)=>`<div onclick="showFrontPage(${i})" style="display:flex;gap:8px;align-items:baseline;padding:3px 0;font-size:12px;cursor:pointer" onmouseover="this.style.background='var(--panel2)'" onmouseout="this.style.background=''">
    <span style="flex:0 0 16px">${e.icon}</span>
    <span style="color:var(--ink);flex:1">${esc(e.headline)}</span>
    <span class="dim" style="font-size:11px">${e.day!=null?dayToDate(e.day):dateOfAbs(e.abs)}</span>
  </div>`).join('');
  return rows+(visible.length<pages.length?`<button class="btn ghost" style="width:100%;margin-top:6px" onclick="showOlderFrontPages()">Show older editions · ${pages.length-visible.length} remaining</button>`:'');
}
function showOlderFrontPages(){ _frontPageVisible+=FRONT_PAGE_RENDER_PAGE; render(); }
function chronicleTrendsHTML(){
  const money=chronicleMetricSeries('money'), rep=chronicleMetricSeries('rep'), support=chronicleMetricSeries('support');
  if(!money.length&&!rep.length&&!support.length) return '';
  const cell=(label,series,opts)=>`<div style="flex:1;min-width:120px"><div class="dim" style="font-size:10px;text-transform:uppercase;letter-spacing:.08em">${label}</div>${sparklineSVG(series,Object.assign({height:42,label:label+' quarterly campaign trend'},opts||{}))}</div>`;
  return `<div class="cc-panel-h" style="margin:0 0 4px">Campaign trends · quarterly</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding:2px 0 8px;margin-bottom:10px">
      ${cell('Capital',money)}${cell('Reputation',rep)}${cell('Public support',support,{min:0,max:100})}
    </div>`;
}

/* ---------- The Venture Chronicle: your century, scored ----------
   A timeline of every first — yours against the rivals' — plus lifetime statistics and a
   legacy grade. Openable anytime from the Command Center; fires as "An Era Closes" at the
   soft scoring date (Jan 1990) with the option to keep playing; and is the retirement
   ceremony when the player chooses to step down. Open-ended play is never taken away. */
const SCORING_YEAR=1990;
const SCORING_YEAR_2=2100; // I2: second scoring bookend — the Speculative era opens; the post-2000 game gets its own arc instead of coasting on the first ceremony
// Tier 1.3 (2026-08-04): third bookend, placed at the Interplanetary era boundary (ERAS, from:2060)
// rather than splitting the 1990-2100 gap arbitrarily — it closes the 110-year stretch with no scored
// milestone that the second critical review flagged as the campaign's weakest pacing zone.
const SCORING_YEAR_3=2060;
function chronicleEntries(){
  const out=[];
  for(const [mid,abs] of Object.entries(state.firstDates||{})){
    const m=MISSIONS.find(x=>x.id===mid); if(!m||(m.rep||0)<15) continue; // milestones, not routine paperwork
    out.push({abs, who:'you', label:m.name});
  }
  for(const key of Object.keys(state.rivalFired||{})){
    const [rid,fname]=key.split('|'); const r=RIVALS.find(x=>x.id===rid); if(!r) continue;
    const f=(r.firsts||[]).find(x=>x.name===fname);
    if(f) out.push({abs:rivalClaimAbs(r,f), who:r.name, color:r.color, label:fname});
  }
  out.sort((a,b)=>a.abs-b.abs);
  return out;
}
function legacyScore(){
  const firsts=Object.keys(state.firstDates||{}).filter(mid=>{const m=MISSIONS.find(x=>x.id===mid); return m&&(m.rep||0)>=15;}).length;
  const scooped=Object.keys(state.scooped||{}).length;
  const worlds=BODIES.filter(b=>b.id!=='earth'&&(b.missions||[]).some(mid=>state.completed[mid])).length;
  const safety=state.flights?state.successes/state.flights:0;
  let facN=0; try{ FACILITY_DEFS.forEach(d=>{ if(facilityBuilt(d.id)) facN++; }); }catch(e){}
  const crewPenalty=(state.crewLost||0)*6;
  // I3: sum across every crisis this game has survived (P11's original one-time crisisDone still
  // reads correctly — crisisHistory() lazily seeds itself from it — but a longer game can now
  // survive more than one, and each one should count).
  const cHist=crisisHistory();
  const cArchive=crisisArchive();
  const crisisBonus=cArchive.bonus+cHist.reduce((a,c)=>a+(c.outcome==='mitigated'?18:8),0);
  const crisisCount=cArchive.resolved+cHist.length;
  const crisisMitigated=cArchive.mitigated+cHist.filter(c=>c.outcome==='mitigated').length;
  const fusionFlown=!!state.completed['oort_precursor']; // I1/I2: the interstellar-precursor capstone
  const fusionBonus=fusionFlown?20:0;
  const reorganizationPenalty=Math.max(0,state.legacyPenalty||0);
  const score=firsts*10 + worlds*12 + facN*8 + Math.round(safety*20) - scooped*5 - crewPenalty + crisisBonus + fusionBonus - reorganizationPenalty;
  const grade= score>=140?'S':score>=100?'A':score>=65?'B':score>=35?'C':'D';
  return {score,grade,firsts,scooped,worlds,facN,safety,crewLost:state.crewLost||0,crisesResolved:cHist,crisisCount,crisisMitigated,fusionFlown,reorganizationPenalty};
}
function chronicleRecordHTML(){
  const L=legacyScore(); const entries=chronicleEntries();
  const gradeCol={S:'#ffd98a',A:'#58c47a',B:'#4fd1d9',C:'#e8b64c',D:'#e0564f'}[L.grade];
  const rows=entries.map(e=>{ const y=1942+Math.floor(e.abs/12);
    return `<div style="display:flex;gap:10px;align-items:baseline;padding:2px 0;font-size:12px">
      <span style="font-family:var(--mono);color:var(--dim);flex:0 0 42px">${y}</span>
      <span style="flex:0 0 10px;color:${e.who==='you'?'var(--ignite)':(e.color||'var(--muted)')}">${e.who==='you'?'★':'●'}</span>
      <span style="color:${e.who==='you'?'var(--ink)':'var(--muted)'}">${e.label}</span>
      ${e.who!=='you'?`<span class="dim" style="font-size:11px">— ${e.who}</span>`:''}
    </div>`; }).join('') || '<div class="dim" style="font-size:12px">No milestones yet — the chronicle is unwritten.</div>';
  const stat=(k,v)=>`<div class="metric"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  return `<div style="display:flex;gap:16px;align-items:center;margin-bottom:12px">
      <div style="font-size:44px;font-family:var(--mono);font-weight:700;color:${gradeCol};line-height:1">${L.grade}</div>
      <div class="metrics" style="flex:1">
        ${stat('Firsts', L.firsts)}${stat('Worlds reached', L.worlds)}${stat('Scooped', L.scooped)}
        ${stat('Flights', state.flights+' ('+Math.round(L.safety*100)+'% success)')}
        ${stat('Crew flown', (state.crewFlown||0)+((state.crewLost||0)?' · '+state.crewLost+' lost':''))}
        ${stat('Facilities', L.facN)}
        ${L.crisisCount?stat('Crises survived', L.crisisCount+(L.crisisMitigated?' · '+L.crisisMitigated+' cleared':'')):''}
        ${L.fusionFlown?stat('Interstellar precursor','Flown ✓'):''}
        ${L.reorganizationPenalty?stat('Reorganization penalty','−'+L.reorganizationPenalty+' legacy'):''}
      </div>
    </div>
    <div style="max-height:240px;overflow:auto;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:6px 0;margin-bottom:10px">${rows}</div>
    ${chronicleTrendsHTML()}`;
}
/* The bookend ceremonies and stepping down. Each is the look back (OV-C7.4) with its own heading. */
function showChronicle(mode){ // mode: 'era' (1990) | 'era3' (2060) | 'era2' (2100) | 'retire'
  const end=mode==='retire', v=end?lookBack({k:'end'}):keepLook({k:'era',id:mode}); if(end) careerReviewed();
  const heading=end?'Step down?':mode==='era3'?'The interplanetary age: '+SCORING_YEAR_3:mode==='era2'?'A new age dawns: '+SCORING_YEAR_2:'An era closes: '+SCORING_YEAR;
  const sub=end?`This is what the history books will say. If you step down, ${esc(state.company)} is kept whole under Past companies, and you can take it up again.`:'History takes the measure of the company. Nothing ends here.';
  showModal(`<h2>${heading}</h2><p class="muted">${sub}</p>
    <div class="page-actions">${end?'<button class="btn ghost" type="button" data-first onclick="hideModal()">Not yet, back to work</button><button class="btn" type="button" onclick="stepDown()">Step down. Found a new venture ▸</button>':'<button class="btn launch" type="button" data-first onclick="hideModal()">The program continues ▸</button><button class="btn ghost" type="button" onclick="showChronicle(\'retire\')">Retire with this legacy…</button>'}</div>
    ${lookBackHTML(v,false)}`,true);
}
function checkScoringDate(){
  if(state.year>=SCORING_YEAR && !state.eraScored){ state.eraScored=true;
    timeInterrupt('History takes the measure of the company');
    showChronicle('era');
    log('note',`📖 ${SCORING_YEAR}: history takes its first measure of ${state.company}. Legacy grade so far: ${legacyScore().grade}.`);
  }
  // Tier 1.3: third bookend, between the first two. Independent flag, same shape as era2 below —
  // fires once state.year reaches SCORING_YEAR_3, regardless of whether era/era2 have fired (era2
  // won't have, since YEAR_3<YEAR_2, but the flag makes no assumption either way).
  if(state.year>=SCORING_YEAR_3 && !state.eraScored3){ state.eraScored3=true;
    timeInterrupt('History takes the measure of the company');
    showChronicle('era3');
    log('note',`📖 ${SCORING_YEAR_3}: history takes its third measure of ${state.company}. Legacy grade now: ${legacyScore().grade}.`);
  }
  // I2: second bookend — independent flag, fires once state.year reaches SCORING_YEAR_2 regardless
  // of whether the first one already fired (it always will have, by definition, since YEAR_2>YEAR).
  if(state.year>=SCORING_YEAR_2 && !state.eraScored2){ state.eraScored2=true;
    timeInterrupt('History takes the measure of the company');
    showChronicle('era2');
    log('note',`📖 ${SCORING_YEAR_2}: history takes its second measure of ${state.company}. Legacy grade now: ${legacyScore().grade}.`);
  }
}

/* ---------- THE OUTLINER: overlapping timers made visible ----------
   One compact ETA-sorted strip of everything in flight, on every scene. Research, builds,
   mandates, windows, expiring contracts, special contracts, the rivals' next predicted
   first, and the treasury runway when it's short. Each row jumps to its home. The player
   should never wonder "what's about to happen" — they should be racing it. */
function outlinerItems(){
  const items=[]; const nowD=absDay(), nowM=absMonth();
  const push=(icon,label,etaDays,go,color)=>items.push({icon,label,etaDays,go,color});
  const moTxt=(mo)=> mo<=0?'now' : mo<1?'<1 mo' : (Math.round(mo*10)/10)+' mo';
  // research
  const ar=state.activeResearch;
  if(ar){ const r=RESEARCH.find(x=>x.id===ar.id);
    push('⚗', (r?r.name:ar.id), ar.monthsLeft*DAYS_PER_MONTH, ()=>setTab('rnd'), 'var(--readout)'); }
  if(rescueService()&&rescueService().work&&!rescueService().work.held) push('🛟',`Rescue Service: ${RESCUE_STAGES[rescueService().work.stage].name.toLowerCase()} ready`,rescueWorkEnd(rescueService().work)-nowD,()=>setTab('sites'),'var(--readout)');
  // production queue
  buildQueueList().forEach(o=>{ if(!orderWaiting(o)) push('🏭', o.name||'Vehicle build', orderDaysLeft(o), ()=>setTab('production')); });
  /* spine step 8: an astronaut finishing training is a real "now you can fly" moment */
  (state.investigations||[]).forEach(x=>{ if(x.program&&!x.program.done){ const q=INV_PROGRAMS[x.program.kind]; push(q?q.icon:'🔍', `${q?q.label:'Investigation'} — ${(SUBSYS_LABEL[x.sub]||x.sub).toLowerCase()}`, x.program.doneAbs-absDay(), ()=>setTab('bench')); } }); /* Phase 2 */
  (state.staff||[]).forEach(s=>{ if(roleOf(s.id)==='astro' && astroInTraining(s)){ const p=personById(s.id); push('🎓', `${p?p.name:'Astronaut'} flight-ready`, astroTrainedAbs(s)-absDay(), ()=>setTab('personnel')); } });
  (state.staff||[]).forEach(s=>{ if(crewHurtUntil(s)){ const p=personById(s.id); push('🩹', `${p?p.name:'Astronaut'} back on duty`, s.hurtUntil-absDay(), ()=>setTab('personnel')); } }); // OV-E5
  orbitAssetList().forEach(a=>{ const d=airLeft(a); if(d==null) return; const it=d>3?d-3:0; push('🫁',it?`${a.name}: air for 3 more days`:`${a.name}: air for ${fI(d)} more days, then its crew comes home`,it,()=>showOrbitAssetOperations(a.id),it?'var(--readout)':'var(--warn)'); }); // OV-X1
  // cheap metal or electronics: an order placed now keeps the price (OV-C4.4)
  MATERIAL_DEFS.forEach(d=>{ if(isMaterialDip(d.key)) push('📦', d.name+' on sale', 0, ()=>setTab('production'), 'var(--ok)'); items[items.length-1]&&/ on sale$/.test(items[items.length-1].label)&&(items[items.length-1].routine=true); });
  // #19 slice C: an unstaffed critical department is a standing reliability risk — surface it in the flow
  // 2026-11-14: one row, not one per department — at game start all three critical depts are empty and
  // three identical "now" rows crowded out everything else in the strip.
  // #4: understaffedForAlerts() drops it in Basic while it costs nothing (Pioneer era); Advanced keeps it,
  // labelled and uncoloured, until deptStaffingRelPenalty() actually bites.
  { const under=understaffedForAlerts(), quiet=staffingWarningQuiet();
    if(under.length) push('👥', (under.length===1 ? (departmentDef(under[0].id)||{}).name+' dept unstaffed'
      : `${under.length} departments unstaffed (${under.map(g=>(departmentDef(g.id)||{}).name).join(', ')})`), quiet?Infinity:0, ()=>setTab('personnel'), quiet?'var(--dim)':'var(--bad)');
    if(under.length&&quiet) items[items.length-1].etaText='no effect yet'; } // Infinity: not a timed event, so "next event" no longer stops 1 day in
  // station... (module builds advance time inline; nothing queued) — skip
  // mandate deadline
  const md=state.mandate;
  if(md&&md.accepted) push('📜', 'Mandate: '+md.name, lastDayOfMonthAbs(md.deadlineAbs)-absDay(), ()=>setTab('commercial'), (md.deadlineAbs-nowM)<=6?'var(--warn)':null);
  else if(md&&!md.accepted) push('📜', 'Mandate offer: '+md.name, 0, ()=>{ showMandateModal(); }, 'var(--ignite)');
  // special contract (feature 4)
  const sc=state.specialContract;
  if(sc){ push('★', sc.title+' ('+fM(sc.bonus)+')', Math.max(0,promiseDueDay({expiresAbs:sc.deadlineAbs})-nowD), ()=>setTab('commercial'), (sc.deadlineAbs-nowM)<=4?'var(--warn)':'var(--ignite)'); items[items.length-1].job=sc.missionId; }
  // P11/I3: whichever crisis is active, always at the top (eta 0) — a standing decision, not a countdown
  if(state.crisis){ const cd=activeCrisisDef(); if(cd) push(cd.icon, `${cd.name} — ${Math.round(state.crisis.severity*100)}% severity`, 0, ()=>showCrisisModal(), 'var(--bad)'); }
  // step 7: this year's objectives — a goal within twelve turns, with progress
  if(state.review?.pending) push('📋','Choose annual objectives',0,showAnnualReview,'var(--ignite)');
  if(state.review&&state.review.chosen){ const daysLeft=Math.max(0,absDayOf(state.year+1,0,0)-nowD);
    state.review.chosen.forEach(o=>{ const p=objectiveProgress(o), met=p.have>=p.need;
      push(met?'✓':'🎯', `${objectiveLabel(o)} (${Math.min(p.have,p.need)}/${p.need})`, met?Infinity:daysLeft, ()=>{ if(o.missionId) selectMission(o.missionId); }, met?'var(--ok)':(daysLeft<=60?'var(--warn)':'var(--ignite)')); }); }
  // step 5a: open service flights — a deadline you can act on, and a stop point for "next event"
  (state.contractOffers||[]).forEach(o=>{ if(!o.service) return; const left=promiseDueDay(o)-nowD;
    push('🛰', `Service flight: ${o.name} (${fM(o.payout)})`, Math.max(0,left), ()=>{ selectMission(o.id); }, left<=60?'var(--warn)':'var(--readout)'); items[items.length-1].job=o.id; });
  // committed launch window
  if(state.committedWindow){ const m=missionById(state.committedWindow.missionId);
    push('☄', 'Window: '+(m?m.name:'mission'), state.committedWindow.abs-nowD, ()=>openPlan(), 'var(--readout)'); }
  // P1 1.2c: live in-flight missions — day-by-day cruise progress (% climbs, ETA counts down); the
  // outcome lands on arrival. Being outliner items, arrivals also become "next event" stop points.
  (state.activeFlights||[]).forEach(fl=>{ if(!fl||!fl.deferred||isOwn(fl)&&moonOf(fl).open) return; /* one that stays is in the list of craft */
    const eta=(fl.arriveAbs||0)-nowD;
    const total=(fl.arriveAbs||0)-(fl.launchAbs||0);
    const pct=total>0?Math.min(100,Math.max(0,Math.round((nowD-(fl.launchAbs||0))/total*100))):0;
    const crewTxt=fl.crew>0?` · crew ${fl.crew}`:'';
    push('🚀', `${fl.name||'Mission'} en route${crewTxt} · ${pct}%`, eta, ()=>{ try{ showFlightsModal(); }catch(e){ setTab('map'); } }, eta<=30?'var(--warn)':'var(--ignite)'); });
  // D3 persistent orbit assets have no completion ETA. Keep them after timed
  // work while still making each exact craft reachable from the global strip.
  orbitAssetList().forEach(asset=>items.push({icon:asset.kind==='capsule'?'◉':'◇',label:`${asset.name} · ${asset.status.replace('-', ' ')}`,
    etaDays:Infinity,etaText:'in orbit',go:()=>asset.kind==='satellite'?showFleetRegistry():showOrbitAssetOperations(asset.id),color:asset.status==='reserved'?'var(--warn)':'var(--readout)',kind:'orbit-asset',assetId:asset.id}));
  // expiring passive contracts (only when near)
  (state.passiveContracts||[]).forEach(cn=>{ const d=PASSIVE_CONTRACT_DEFS.find(x=>x.id===cn.id);
    if(cn.monthsLeft<=4) push('📄', (d?passiveContractDisplay(d).name:cn.id)+' expires', cn.monthsLeft*DAYS_PER_MONTH, ()=>setTab('commercial'), cn.monthsLeft<=2?'var(--warn)':null); });
  // E1.7: the space telescope program — surface when its term is running out or the instrument
  // is degraded enough to need a decision soon (mirrors the passive-contract "only when near" rule)
  { const sp=state.scienceProgram;
    if(sp && (sp.monthsLeft<=4 || sp.health<=40)){
      const label=sp.health<=40 ? 'Orbital Observatory degrading' : 'Orbital Observatory term ending';
      push('🔭', label, sp.monthsLeft*DAYS_PER_MONTH, ()=>setTab('commercial'), (sp.health<=25||sp.monthsLeft<=2)?'var(--warn)':null);
    }
  }
  // rivals' next scheduled first that hasn't fired and the player hasn't claimed
  { let best=null;
    for(const r of RIVALS){ for(const f of (r.firsts||[])){
      if(!f.missionId || state.rivalFired[r.id+'|'+f.name] || featDone(f.missionId)) continue; /* OV-C5.4: only a race you are still in, at the date the rival is really heading for */
      const at=rivalFullProjection(r)[0]; if(!at||at.goal!==f) break;
      const eta=at.abs-nowM; if(eta>0&&(!best||eta<best.eta)) best={eta, r, f}; break; } }
    if(best && best.eta<=48) push('🏁', best.r.name+': '+best.f.name, best.eta*DAYS_PER_MONTH, ()=>setTab('rivals'), best.eta<=12?'var(--warn)':'var(--dim)'); }
  // treasury runway when short
  const rw=runwayMonths();
  if(rw<24) push('⚠', 'Treasury runway', rw*DAYS_PER_MONTH, ()=>setTab('finance'), rw<=8?'var(--bad)':'var(--warn)'), items[items.length-1].forecast=true;
  items.sort((a,b)=>a.etaDays-b.etaDays);
  return items;
}
function outlinerEtaText(d){
  if(d<=0) return 'now';
  if(d<30) return Math.max(1,Math.round(d))+'d';
  const mo=d/DAYS_PER_MONTH; if(mo<12) return (Math.round(mo*10)/10)+'mo';
  return (Math.round(mo/12*10)/10)+'y';
}
/* UI cohesion pass: "Needs you" — the decisions the Phase 1–5 systems raise, gathered at the top of Up Next on
   every screen, each one click to where it is handled. Nothing here has a countdown of its own; Up Next does. */
function needsYouItems(){
  const out=[], add=(icon,label,go,color,key)=>out.push({icon,label,go,color,key});
  try{
    { const loan=restartLoanView(); if(loan) add('$',`Restart loan open until ${dayToDate(loan.until)}`,()=>setTab('finance'),state.money<1?'var(--bad)':'var(--readout)','restart-loan'); }
    for(const h of hangarList()){ const m=missionById(h.missionId); if(m&&!m.window) add('🚀',`${rocketName(h.hullId)} is ready to fly — ${m.name}`,()=>goToHull(h.hullId),'var(--ok)','hull|'+h.hullId); else if(!m) add('🚀',`${rocketName(h.hullId)} has no job`,()=>setTab('production'),'var(--warn)','spare|'+h.hullId); }
    { const q=quietAsk(); if(q) add('✎',`${q.who.name} has a question about ${rocketName(q.rec.hullId)}`,()=>showQuietAsk(),'var(--readout)','quiet'); }
    if(delegationNeedsYou()){ const o=delegation(); add('✍',`Standing order ${o.status}: ${o.stop?o.stop.why:clientName(o.contract)}`,()=>setTab('commercial'),'var(--warn)','standing-order'); }
    if(rescueService()&&rescueService().work&&rescueService().work.held) add('🛟','Rescue Service work is on hold',()=>setTab('sites'),'var(--warn)','rescue-held');
    for(const inv of (state.investigations||[]).filter(x=>x.status==='open'&&!x.program).slice(-2))
      add('🔍',`Investigation open — ${(SUBSYS_LABEL[inv.sub]||inv.sub).toLowerCase()} (${inv.mName})`,()=>{ setTab('bench'); coachPulse(`[data-inv="${inv.id}"]`); },'var(--warn)','inv|'+inv.id);
    for(const q of thinNeeds()) add('↓',`${q.name} falls in about ${thinSpan(q.days)}`,q.go,q.days<30?'var(--bad)':'var(--warn)',q.key); // OV-P4d-4
    for(const d of FACILITY_DEFS){ const why=facilityBuilt(d.id)&&lineTrouble(d.id); if(why) add('📦',`${d.name} ${why}`,()=>goOutpost(d.id),'var(--bad)','supply|'+d.id); } // OV-C7.3
    for(const id of Object.keys(state.leases||{})) if(leaseOf(id).short) add('🤝',`${leaseDef(id).tenant} are not getting what they rent at ${facilityById(leaseOf(id).site).name}`,()=>goOutpost(leaseOf(id).site),'var(--warn)');
    for(const id of Object.keys(state.facilities||{})){ if(!siteOpen(id)||out.some(i=>i.key==='supply|'+id)) continue; const mf=supplyManifest(id,12);
      if(mf&&mf.shortfall!=null&&mf.shortfall-absDay()<=90) add('📦',`${facilityById(id).name} runs out of provisions ${dayToDate(mf.shortfall)}`,()=>goOutpost(id),'var(--bad)','supply|'+id); }
    const m=curMission();
    if(m&&isMajorFlight(m)){ const tm=plannedTeam(m), tired=[tm.director,...CONSOLE_SEATS.map(x=>tm.console[x.key])].filter(id=>id&&staffFatigue(id)>=60);
      if(tired.length) add('👥',`${(personById(tired[0])||{}).name||tired[0]}${tired.length>1?` +${tired.length-1}`:''} worn out — review the ${m.name} team`,()=>{ setTab('bench'); showTeamPicker(m.id); },'var(--warn)'); }
    if(!state.activeResearch&&RESEARCH.some(r=>!state.research[r.id]&&reqsMet(r)&&researchEraMet(r)&&sciGateMet(r)&&state.money>=rdCostOf(r)*2))
      add('⚛','No research running',()=>setTab('rnd'),'var(--readout)');
    else if(!state.activeResearch){ const n=scienceShortNode(); if(n){ const src=scienceSourceAdvice(); add('⚛',`Research is waiting for science: ${n.name} needs ${sciGateCost(n)}, you have ${Math.floor(state.science||0)}. ${src.title}`,()=>setTab(src.tab),'var(--warn)','science-short'); } } /* OV-C5.4 */
  }catch(e){}
  return out;
}
// #115 Fleet Registry — the full expandable status board. Accordion: one section per asset class, each
// row expandable in-place (multiple can be open; it stays one scannable surface). Reads the normalized
// assetRegistryGroups() collector from sim.js; this function is layout only.
let _registryOpen={}; // id -> bool, which rows are expanded (persists across re-renders while modal is open)
function toggleRegistryRow(id){ _registryOpen[id]=!_registryOpen[id]; renderFleetRegistryBody(); }

function fleetRegistryBodyHTML(){
  const groups=assetRegistryGroups();
  const total=groups.reduce((a,g)=>a+g.items.length,0);
  if(!total) return `<p class="muted" style="font-size:13px">No active assets yet. Ships in flight, bases, your propellant depot, and standing programs will appear here as you build them.</p>`;
  return groups.map(g=>{
    const rows=g.items.map(it=>{
      const open=!!_registryOpen[it.id];
      const bar=(it.pct!=null)?`<div style="height:4px;background:var(--panel2);border-radius:2px;overflow:hidden;margin-top:5px"><div style="height:100%;width:${it.pct}%;background:var(--ignite)"></div></div>`:'';
      const detailRows=open?`<div style="margin-top:7px;display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:12px">${
        Object.entries(it.detail||{}).map(([k,v])=>`<span class="dim">${esc(k)}</span><span style="text-align:right;font-family:var(--mono)">${v}</span>`).join('')
      }</div>${it.action?`<button class="btn ghost" style="font-size:11px;margin-top:7px" onclick="${it.action.fn}">${it.action.label}</button>`:''}`:'';
      return `<div class="card" style="margin-bottom:6px;cursor:pointer" onclick="toggleRegistryRow('${it.id}')">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="flex:0 0 auto">${it.icon}</span>
          <b style="flex:1;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.name)}</b>
          <span class="dim" style="font-size:12px;flex:0 0 auto">${it.status}</span>
          <span class="dim" style="flex:0 0 auto;font-size:11px">${open?'▾':'▸'}</span>
        </div>${bar}${detailRows}
      </div>`;
    }).join('');
    return `<div style="margin-bottom:10px"><div class="mission-tag" style="margin-bottom:5px">${g.icon} ${g.label} <span class="pill">${g.items.length}</span></div>${rows}</div>`;
  }).join('');
}
function renderFleetRegistryBody(){ for(const id of ['fleetRegistryBody','opsRegistryBody']){ const el=$(id); if(el) el.innerHTML=fleetRegistryBodyHTML(); } }
function fleetDeployButtonsHTML(){ return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
      <button class="btn ghost" style="font-size:11px" onclick="hideModal();freeStart()">Launch a ship of your own</button>
      <button class="btn ghost" style="font-size:11px" onclick="hideModal();flyOrbitAssetDeployment('target')">Deploy docking target</button>
      <button class="btn ghost" style="font-size:11px" onclick="hideModal();flyOrbitAssetDeployment('pod')">Deploy cargo pod</button>
      <button class="btn ghost" style="font-size:11px" onclick="hideModal();flyOrbitAssetDeployment('capsule')" ${canFlyOrbitAssetDeployment('capsule').ok?'':`disabled title="${esc(canFlyOrbitAssetDeployment('capsule').why)}"`}>Deploy capsule</button>
    </div>`; }
function showFleetRegistry(){
  showModal(`<h2>▤ Fleet Registry</h2>
    <div class="dim" style="font-size:12px;margin-bottom:8px">Every active asset. Tap any row to expand its full status.</div>
    ${fleetDeployButtonsHTML()}
    <div id="fleetRegistryBody">${fleetRegistryBodyHTML()}</div>
    <div style="text-align:right;margin-top:10px"><button class="btn ghost" onclick="hideModal()">Close</button></div>`, true);
}

// Docking D4 operation console. Tokens are URI-encoded before they enter inline
// handlers so imported ids/cargo keys cannot break out of an attribute.
let _orbitUiNotice='';
function orbitUiToken(value){ return encodeURIComponent(String(value==null?'':value)).replace(/'/g,'%27'); }
function orbitUiValue(token){ try{ return decodeURIComponent(String(token||'')); }catch(e){ return ''; } }
function orbitUiRequest(action,subject){ return `ui:${action}:${subject}:${Math.max(0,finiteRecordNumber(state.orbitOpSeq))+1}`; }
function orbitUiButton(label,fn,disabled,why,kind){
  return `<button class="btn ${kind==='danger'?'danger':'ghost'}" style="font-size:11px" onclick="${fn}"${disabled?` disabled title="${esc(why||'Unavailable')}"`:''}>${esc(label)}</button>`;
}
function finishOrbitUi(result,assetId){
  _orbitUiNotice=result&&result.ok?'':String(result&&result.why||'The orbital operation could not be completed.');
  const asset=assetId&&orbitAssetById(assetId);
  if(asset) showOrbitAssetOperations(asset.id); else if(_goalPages.length){ hideModal(); render(); goalUp(); } /* OV-X6 */ else showFleetRegistry();
  return !!(result&&result.ok);
}
function runOrbitDockPlan(actorToken,targetToken,requestToken){
  const actorId=orbitUiValue(actorToken), result=planOrbitDockingOperation(actorId,orbitUiValue(targetToken),orbitUiValue(requestToken));
  return finishOrbitUi(result,actorId);
}
function runOrbitDockAction(action,operationToken,assetToken,requestToken){
  const operationId=orbitUiValue(operationToken), assetId=orbitUiValue(assetToken), requestId=orbitUiValue(requestToken);
  const actions={soft:softCaptureOrbitOperation,hard:hardDockOrbitOperation,wave:waveOffOrbitOperation,retry:retryOrbitOperation,cancel:cancelOrbitOperation};
  const fn=actions[action], result=fn?fn(operationId,requestId):{ok:false,why:'Unknown docking action.'};
  return finishOrbitUi(result,assetId);
}
function runOrbitUndock(assetToken,requestToken){ const id=orbitUiValue(assetToken); return finishOrbitUi(undockOrbitAssets(id,orbitUiValue(requestToken)),id); }
function runOrbitRelocation(assetToken,bandToken,requestToken){
  const id=orbitUiValue(assetToken), asset=orbitAssetById(id);
  return finishOrbitUi(relocateOrbitAsset(id,{band:orbitUiValue(bandToken),inclination:asset&&asset.orbit.inclination},orbitUiValue(requestToken)),id);
}
function confirmOrbitReturn(assetToken){
  const id=orbitUiValue(assetToken), asset=orbitAssetById(id); if(!asset) return showFleetRegistry();
  const request=orbitUiToken(orbitUiRequest('return',id)), token=orbitUiToken(id);
  showModal(`<h2>Return ${esc(asset.name)}?</h2><p class="muted" style="font-size:13px">This removes the craft from orbital control. Capsules and recovery-fitted hulls are recovered; other hardware is expended after controlled disposal.</p>${goalCraftHTML(asset)}
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn danger" style="flex:1" onclick="runOrbitReturn('${token}','${request}')">Commit return</button><button class="btn ghost" style="flex:1" onclick="showOrbitAssetOperations('${token}')">Keep in orbit</button></div>`);
}
function runOrbitReturn(assetToken,requestToken){ const id=orbitUiValue(assetToken); return finishOrbitUi(returnOrbitAsset(id,orbitUiValue(requestToken)),id); }
function runOrbitRefuel(assetToken,amount,requestToken){ const id=orbitUiValue(assetToken); return finishOrbitUi(refuelOrbitAssetFromDepot(id,amount,orbitUiValue(requestToken)),id); }
function runOrbitCargoTransfer(sourceToken,targetToken,keyToken,amount,requestToken){
  const source=orbitUiValue(sourceToken); return finishOrbitUi(transferOrbitCargo(source,orbitUiValue(targetToken),orbitUiValue(keyToken),amount,orbitUiValue(requestToken)),source);
}
function runOrbitFuelTransfer(sourceToken,targetToken,amount,requestToken){
  const source=orbitUiValue(sourceToken); return finishOrbitUi(transferOrbitPropellant(source,orbitUiValue(targetToken),amount,orbitUiValue(requestToken)),source);
}
function runOrbitCrewTransfer(sourceToken,targetToken,crewToken,requestToken){
  const source=orbitUiValue(sourceToken); return finishOrbitUi(transferOrbitCrew(source,orbitUiValue(targetToken),orbitUiValue(crewToken),orbitUiValue(requestToken)),source);
}
function runOrbitService(providerToken,targetToken,service,requestToken){
  const target=orbitUiValue(targetToken); return finishOrbitUi(recordOrbitAssetService(orbitUiValue(providerToken),target,service,orbitUiValue(requestToken)),target);
}
function showOrbitAssetOperations(assetToken){
  const id=orbitAssetById(assetToken)?assetToken:orbitUiValue(assetToken), asset=orbitAssetById(id); if(!asset) return showFleetRegistry();
  const token=orbitUiToken(id), operation=activeOrbitDockOperationForAsset(id), partner=asset.dockedTo&&orbitAssetById(asset.dockedTo);
  const pending=asset.reservation&&(state.contractOffers||[]).find(offer=>offer&&offer.id===asset.reservation.missionId&&offer.vehicleDocking);
  const notice=_orbitUiNotice?`<div class="flag warn" style="margin-bottom:8px">${esc(_orbitUiNotice)}</div>`:''; _orbitUiNotice='';
  let controls='';
  if(operation&&operation.phase!=='hard_dock'){
    const op=orbitUiToken(operation.id), attempt=Math.max(1,finiteRecordNumber(operation.payload.attempts)), peerId=operation.actor.id===id?operation.target.id:operation.actor.id, peer=orbitAssetById(peerId);
    const action=(name,label)=>orbitUiButton(label,`runOrbitDockAction('${name}','${op}','${token}','${orbitUiToken(`ui:${name}:${operation.id}:${attempt}`)}')`);
    let buttons=[];
    if(operation.phase==='stationkeeping') buttons=[action('soft','Confirm soft capture'),action('hard','Proceed to hard dock'),action('wave','Wave off'),action('cancel','Cancel rendezvous')];
    if(operation.phase==='soft_capture') buttons=[action('hard','Proceed to hard dock'),action('retry','Retreat and retry'),action('wave','Wave off')];
    if(operation.phase==='wave_off') buttons=[action('retry','Retry from stationkeeping'),action('cancel','Close operation')];
    controls+=`<div class="card" style="margin-bottom:8px"><b>Rendezvous · ${esc(operation.phase.replace('_',' '))}</b><div class="dim" style="font-size:12px;margin:4px 0 8px">Counterpart: ${esc(peer?peer.name:peerId)} · attempt ${attempt} · ${operation.payload.rendezvousDvSpent||0} m/s spent</div><div style="display:flex;gap:6px;flex-wrap:wrap">${buttons.join('')}</div></div>`;
  }else if(asset.status==='reserved'&&pending){
    controls+=`<div class="card" style="margin-bottom:8px"><b>Later-launch rendezvous reserved</b><div class="dim" style="font-size:12px;margin:4px 0 8px">${esc(pending.name)} owns this exact target port.</div>${orbitUiButton('Cancel planned launch',`hideModal();cancelOrbitMission('${orbitUiToken(pending.id)}')`)}</div>`;
  }else if(asset.status==='free'){
    const targets=orbitAssetList().filter(other=>other.id!==id&&canPlanOrbitDocking(id,other.id).ok);
    const rendezvous=targets.length?targets.map(other=>orbitUiButton(`Stationkeep with ${other.name}`,`runOrbitDockPlan('${token}','${orbitUiToken(other.id)}','${orbitUiToken(orbitUiRequest('dock',`${id}:${other.id}`))}')`)).join(''):'<span class="dim" style="font-size:12px">No compatible free craft share this orbit band.</span>';
    const bands=ORBIT_BAND_ORDER.filter(band=>band!==asset.orbit.band).map(band=>{
      const cost=orbitRelocationCost(asset,{band,inclination:asset.orbit.inclination});
      return orbitUiButton(`Move to ${band} orbit · ${fI(cost)} m/s`,`runOrbitRelocation('${token}','${orbitUiToken(band)}','${orbitUiToken(orbitUiRequest('move',`${id}:${band}`))}')`,ocLeft(asset)<cost,`Needs ${fI(cost)} m/s`);
    }).join('');
    controls+=`<div class="card" style="margin-bottom:8px"><b>Rendezvous</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px">${rendezvous}</div></div>
      <div class="card" style="margin-bottom:8px"><b>Orbit and return</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px">${bands}${orbitUiButton('Return / dispose',`confirmOrbitReturn('${token}')`,false,'','danger')}</div></div>`;
  }
  if(asset.status==='docked'&&partner){
    const partnerToken=orbitUiToken(partner.id), shared=asset.dockOperation&&asset.dockOperation.services||[], buttons=[];
    if(shared.includes('crew')&&asset.crewId&&!partner.crewId) buttons.push(orbitUiButton(`Move ${personById(asset.crewId)?.name||asset.crewId} to ${partner.name}`,`runOrbitCrewTransfer('${token}','${partnerToken}','${orbitUiToken(asset.crewId)}','${orbitUiToken(orbitUiRequest('crew',id))}')`));
    if(shared.includes('cargo')) for(const [key,value] of Object.entries(asset.cargo||{})) if(typeof value==='number'&&value>0){
      const amount=Math.min(1,value); buttons.push(orbitUiButton(`Transfer ${amount} ${key}`,`runOrbitCargoTransfer('${token}','${partnerToken}','${orbitUiToken(key)}',${amount},'${orbitUiToken(orbitUiRequest('cargo',`${id}:${key}`))}')`));
    }
    if(asset.resources.tank>0||partner.resources.tank>0){ for(const [f,t] of [[partner,asset],[asset,partner]]) if(!pumpWhy(f,t)) buttons.push(orbitUiButton(`Pump ${pumpRoom(f,t).toFixed(1)} t into ${t.name}`,`finishOrbitUi(pumpAll('${esc(f.id)}','${esc(t.id)}'),'${esc(id)}')`)); }
    else if(shared.includes('fuel')&&asset.resources.fuel>0){ const amount=Math.min(1,asset.resources.fuel); buttons.push(orbitUiButton(`Cross-feed ${amount.toFixed(1)} t`,`runOrbitFuelTransfer('${token}','${partnerToken}',${amount},'${orbitUiToken(orbitUiRequest('fuel',id))}')`)); }
    if(shared.includes('power')) buttons.push(orbitUiButton(`Power-service ${partner.name}`,`runOrbitService('${token}','${partnerToken}','power','${orbitUiToken(orbitUiRequest('power',id))}')`));
    if(shared.includes('data')) buttons.push(orbitUiButton(`Data-service ${partner.name}`,`runOrbitService('${token}','${partnerToken}','data','${orbitUiToken(orbitUiRequest('data',id))}')`));
    controls+=`<div class="card" style="margin-bottom:8px"><b>Hard dock · ${esc(partner.name)}</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px">${orbitUiButton('Undock exact ports',`runOrbitUndock('${token}','${orbitUiToken(`undock:${asset.dockOperation.id}`)}')`)}${buttons.join('')||'<span class="dim" style="font-size:12px">No transferable service is currently loaded on this side.</span>'}</div></div>`;
  }
  const away=ownTrip(asset); if(away) controls=`<p>${moonWhere(moonOf(away),ocNow())}.</p>`; /* OV-X2a */
  const fuelPort=!away&&(asset.resources.tank>0||(asset.interfaces||[]).some(port=>port.services&&port.services.fuel)), refuelAmount=asset.resources.tank!=null?Math.floor(Math.min(finiteRecordNumber(state.depot),Math.max(0,asset.resources.tank-asset.resources.fuel))*100)/100:Math.min(1,finiteRecordNumber(state.depot));
  if(fuelPort) controls+=`<div class="card" style="margin-bottom:8px"><b>LEO propellant depot</b><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:7px">${orbitUiButton(`Load ${refuelAmount.toFixed(1)} t`,`runOrbitRefuel('${token}',${refuelAmount},'${orbitUiToken(orbitUiRequest('refuel',id))}')`,asset.bodyId!=='earth'||asset.orbit.band!=='low'||refuelAmount<=0,'Requires depot stock and low Earth orbit')}<span class="dim" style="font-size:12px">${finiteRecordNumber(state.depot).toFixed(1)} t available</span></div></div>`;
  const fig=asset.bodyId==='earth'?ocFigures(ocPathOf(asset)):null, fly=fig?`<button class="btn launch" style="width:100%;margin-bottom:10px" onclick="openOrbit('${token}')">${orbCanFly(asset)?'Fly it':'Watch it'}</button>${ownWhy(asset)?'':`<button class="btn launch" style="width:100%;margin-bottom:10px" onclick="showGo('${asset.id}')">Go somewhere</button>`}`:away?`<button class="btn launch" style="width:100%;margin-bottom:10px" onclick="hideModal();moonGoTo('${away.id}')">Go to it</button>`:''; // OV-P4d
  showModal(`<h2>◈ ${esc(asset.name)}</h2>${notice}${away||asset.bodyId!=='earth'?'':pumpGoHTML(asset)}<div class="dim" style="font-size:12px;margin-bottom:10px">${esc(orbitAssetKindLabel(asset.kind))} · ${fig?`apoapsis ${orbKm(fig.apo)}, periapsis ${orbKm(fig.peri)} · inclination ${asset.orbit.inclination.toFixed(1)}°`:'away from the Earth'} · ${orbMs(ocLeft(asset))} left in the tanks${airLeft(asset)!=null?` · ${asset.resources.seats||1} aboard, air for ${fI(airLeft(asset))} days`:''}</div>${goalCraftHTML(asset)}${fig?thinHTML(asset):''}${fly}${controls}
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" onclick="showFleetRegistry()">Back to registry</button><button class="btn ghost" style="flex:1" onclick="hideModal()">Close</button></div>`,true);
}
function runStationCrewTransfer(facToken,visitorToken,direction,crewToken,requestToken){
  const facId=orbitUiValue(facToken), result=transferStationVisitorCrew(facId,orbitUiValue(visitorToken),direction,orbitUiValue(crewToken),orbitUiValue(requestToken));
  _orbitUiNotice=result&&result.ok?'':String(result&&result.why||'The crew transfer could not be completed.'); showStationVisitorOperations(facId); return !!(result&&result.ok);
}
function runStationVisitorRelease(facToken,visitorToken){
  const released=releaseStationVisitorToOrbit(orbitUiValue(facToken),orbitUiValue(visitorToken));
  if(released&&released.id) showOrbitAssetOperations(released.id); else showStationVisitorOperations(orbitUiValue(facToken));
}
function showStationVisitorOperations(facToken){
  const facId=facilityState(facToken)?facToken:orbitUiValue(facToken), fs=facilityState(facId), def=facilityById(facId); if(!fs||!def) return showFleetRegistry();
  const fac=orbitUiToken(facId), ops=stationOps(fs), crew=stationCrewIds(fs), notice=_orbitUiNotice?`<div class="flag warn" style="margin-bottom:8px">${esc(_orbitUiNotice)}</div>`:''; _orbitUiNotice='';
  const visitors=ops.dockedVisitors.map(visitor=>{
    const visitorToken=orbitUiToken(visitor.operationId), controls=[];
    if(visitor.services.includes('crew')){
      if(visitor.crewId) controls.push(orbitUiButton(`Transfer ${personById(visitor.crewId)?.name||visitor.crewId} to station`,`runStationCrewTransfer('${fac}','${visitorToken}','to-station','${orbitUiToken(visitor.crewId)}','${orbitUiToken(orbitUiRequest('station-in',visitor.operationId))}')`));
      else for(const crewId of crew) controls.push(orbitUiButton(`Board ${personById(crewId)?.name||crewId}`,`runStationCrewTransfer('${fac}','${visitorToken}','to-craft','${orbitUiToken(crewId)}','${orbitUiToken(orbitUiRequest('station-out',`${visitor.operationId}:${crewId}`))}')`));
    }
    controls.push(orbitUiButton('Release to free orbit',`runStationVisitorRelease('${fac}','${visitorToken}')`));
    return `<div class="card" style="margin-bottom:8px"><b>${esc(visitor.actor.label)}</b><div class="dim" style="font-size:12px;margin:4px 0 7px">${esc(visitor.berthId)} · crew ${esc(visitor.crewId?(personById(visitor.crewId)?.name||visitor.crewId):'seat open')}</div><div style="display:flex;gap:6px;flex-wrap:wrap">${controls.join('')}</div></div>`;
  }).join('')||'<p class="muted" style="font-size:13px">No visitors are currently docked.</p>';
  showModal(`<h2>${def.icon} ${esc(def.name)} · docked visitors</h2>${notice}<div class="dim" style="font-size:12px;margin-bottom:9px">Station crew: ${crew.map(id=>esc(personById(id)?.name||id)).join(', ')||'none assigned'}</div>${visitors}<div style="text-align:right;margin-top:10px"><button class="btn ghost" onclick="showFleetRegistry()">Back to registry</button></div>`,true);
}

/* ---------- attention badges: what needs the player, per scene ----------
   Cheap checks only — this runs every render. A badge shows a count; hover text names the items. */
function tabAlerts(){
  const a={command:[], bench:[], rnd:[], map:[], station:[]};
  // Command: financial danger, mandate deadline, morale crises, expiring passive contracts
  const rw=runwayMonths();
  if(rw<=12) a.command.push(rw<=6?'Treasury critical':'Treasury warning');
  const md=state.mandate;
  if(md && md.accepted && md.deadlineAbs-absMonth()<=6) a.command.push('Mandate deadline near');
  if(md && !md.accepted) a.command.push('Mandate offer pending');
  (state.staff||[]).forEach(s=>{ if(s.morale<30){ const p=personById(s.id); a.command.push((p?p.name:'Staff')+' morale critical'); } });
  if(!staffingWarningQuiet()) workforceGaps().filter(g=>g.kind==='understaffed').forEach(g=>a.command.push((departmentDef(g.id)||{}).name+' dept unstaffed')); // #4: badge only once it costs reliability
  (state.passiveContracts||[]).forEach(cn=>{ if(cn.monthsLeft<=3){ const d=passiveDef(cn.id); a.command.push((d?passiveContractDisplay(d).name:cn.id)+' expiring'); } });
  // P9: surface an unsigned doctrine-exclusive contract once it's actually signable
  if(state.doctrine){ const dd=PASSIVE_CONTRACT_DEFS.find(x=>x.cat==='doct'&&x.reqDoctrine===state.doctrine);
    if(dd && passiveStatus(dd.id)==='available') a.command.push(dd.name+' signable'); }
  // P11/I3: whichever crisis is active is always worth a Command-tab flag
  if(state.crisis){ const cd=activeCrisisDef(); if(cd) a.command.push(`${cd.name} — ${Math.round(state.crisis.severity*100)}% severity`); }
  // Bench: active mission blocked by the current design
  const m=missionById(state.activeMission);
  if(m){ try{ const v=computeVehicle(); const chk=canLaunch(v,m,m.profile?simulateMission(m):null);
    if(!chk.ok && /shortfall|TWR|thrust/i.test(chk.why||'')) a.bench.push('Design can\'t fly '+m.name); }catch(e){} }
  // R&D: idle lab with an affordable node
  if(!state.activeResearch){
    const afford=RESEARCH.some(r=>!state.research[r.id] && reqsMet(r) && state.money>=r.cost);
    if(afford) a.rnd.push('Lab idle — research available');
  }
  // Map: committed launch window approaching
  if(state.committedWindow && state.committedWindow.abs-absDay()<=45) a.map.push('Committed window imminent');
  // Station: standing resupply shortfall — any built facility starved or ≤2 months of provisions with
  // no shipment already en route. (Replaces a call to resupplyShortfall(), a function that never
  // existed — the typeof guard meant this badge silently never fired. Audit 2026-07-13, M1.)
  try{ if(FACILITY_DEFS.some(d=>facilityBuilt(d.id) && (lineTrouble(d.id) || !lineFar(d.id) && siteOpen(d.id) && !resupplyInTransit(d.id) && facilitySupply(d.id)<=2))) a.station.push('Resupply shortfall'); }catch(e){}
  return a;
}
function renderTabBadges(){
  const a=tabAlerts();
  for(const k of SCENE_TABS){
    const def=sceneDef(k), el=$(def.badgeId); if(!el) continue;
    const alerts=a[k]||[];
    const n=alerts.length;
    el.classList.toggle('hidden', n===0);
    if(n){ el.textContent=n; el.title=alerts.join(' · '); }
  }
}

// User-directed era-evolving visual identity — swaps a body.era-* class as the campaign advances,
// automatically (eraVisualKey() reads state.year, not a manual pick). Cheap no-op most renders
// (cached against the last-applied key); only touches the DOM on an actual era-visual change.
let _lastEraVisual=null;
function applyEraVisual(){
  const key=eraVisualKey(); if(key===_lastEraVisual) return;
  _lastEraVisual=key;
  const b=document.body; if(!b) return;
  b.classList.remove('era-apollo','era-80s','era-90s2000s','era-spacex');
  b.classList.add('era-'+key);
}
// ---------- E0.3 Slice 2: setHTML() — memoized writes + focus/scroll preservation ----------
// The actual fix for E0.3's two named bugs (focus/scroll loss in re-rendered panels, time-warp DOM
// churn): skip the .innerHTML write entirely when the string is byte-identical to what this exact
// element was last written with, and when a real write does happen, capture/restore whatever had
// focus (+ its text selection) and whatever scrolled inside the element, so a content refresh that
// happens to land on a focused/scrolled panel doesn't yank the user's place. Deliberately not
// applied to every innerHTML site yet — Slice 0's plan calls for an incremental sweep starting with
// always-on regions (log, rail, outliner, objective, modal) plus the bench readout; most of the
// ~97 other sites still write directly and are unaffected by this slice.
let _htmlCache=new Map();
let _htmlCacheStateRef=null; // newGame()/applyLoadedSave() both reassign the top-level `state` var
// to a fresh object; comparing identity here is a free, zero-touch signal that state was replaced
// wholesale (a new game or a load), so stale cached strings from the PREVIOUS game can't cause a
// render to wrongly skip a write just because the new state happens to produce the same string.
function _captureFocusState(el){
  if(!el) return null;
  const active=(typeof document!=='undefined')?document.activeElement:null;
  if(!active || !active.id) return null;
  if(!(typeof el.contains==='function' && el.contains(active))) return null;
  const info={id:active.id};
  if(typeof active.selectionStart==='number'){ info.selStart=active.selectionStart; info.selEnd=active.selectionEnd; }
  return info;
}
function _restoreFocusState(info){
  if(!info) return;
  const el=document.getElementById(info.id);
  if(!el || typeof el.focus!=='function') return;
  el.focus();
  if(info.selStart!=null && typeof el.setSelectionRange==='function'){
    try{ el.setSelectionRange(info.selStart, info.selEnd); }catch(e){}
  }
}
// Captures the container's own scrollTop plus any id-bearing descendant's scrollTop (an existing
// id is already a stable handle to "the same logical element" across a rebuild — no new markup
// convention needed). Restoration looks descendants up by that same id post-rewrite.
function _captureScrollState(el){
  if(!el) return null;
  const map={};
  if(el.scrollTop) map['']=el.scrollTop;
  (function walk(node){
    Array.from(node.children||[]).forEach(c=>{ if(c.id && c.scrollTop) map[c.id]=c.scrollTop; walk(c); });
  })(el);
  return map;
}
function _restoreScrollState(el, map){
  if(!el || !map) return;
  if(map['']!=null) el.scrollTop=map[''];
  for(const id in map){
    if(id==='') continue;
    const c=document.getElementById(id);
    if(c) c.scrollTop=map[id];
  }
}
function setHTML(el, html){
  if(!el) return;
  if(state!==_htmlCacheStateRef){ _htmlCache=new Map(); _htmlCacheStateRef=state; } // new game / load — don't trust any cached string from the previous game
  if(_htmlCache.get(el)===html) return; // unchanged since last write — no DOM touch, nothing to preserve
  _htmlCache.set(el, html);
  const focusInfo=_captureFocusState(el);
  const scrollInfo=_captureScrollState(el);
  const folds=()=>el.querySelectorAll?Array.from(el.querySelectorAll('details[data-fold]')||[]):[], open=new Set(folds().filter(d=>d.open).map(d=>d.getAttribute('data-fold'))), shut=new Set(folds().filter(d=>!d.open).map(d=>d.getAttribute('data-fold')));
  el.innerHTML=html;
  folds().forEach(d=>{ const k=d.getAttribute('data-fold'); if(open.has(k)) d.open=true; else if(shut.has(k)) d.open=false; }); /* OV-C2.5: a redraw keeps groups as the player left them */
  _restoreFocusState(focusInfo);
  _restoreScrollState(el, scrollInfo);
}
// ---------- E0.3 Slice 1: named render regions ----------
// Pure code motion — render()'s old body, split into these functions with zero statement
// reordering (RENDER_REGIONS below runs them in the exact original top-to-bottom sequence).
// A region name can tag more than one function (e.g. 'chrome', 'topbar', 'scene' each appear at
// two non-adjacent points in the original flow) — invalidate(name) runs every function tagged
// with that name, in original relative order, so a partial re-render can never observe a
// different execution order than renderAll() would have produced for those same functions.
// syncTopbarH()/updateTimeArrows() (renderTopbarLayout) must stay LAST — they read layout state
// that has to reflect every other region's writes first.
function renderChromeEra(){
  applyEraVisual();
}
function renderBadgesAndOutliner(){
  renderTabBadges(); // attention badges (UX pass)
  renderOutliner();  // the one-more-turn strip: every timer, one place, every scene
}
function renderTopbarStats(){
  $('coName').textContent=state.company;
  const era=currentEra();
  $('eraBadge').innerHTML=`Era ${eraIndex(era)+1}/${ERAS.length} · ${era.name}`;
  $('stDate').textContent=dateStr();
  $('stMoney').textContent=fM(state.money);
  const supportView=typeof operatingSupportView==='function'?operatingSupportView():null;
  $('stMoney').title=supportView
    ? `Spendable Capital. Restricted operating support is separate: ${fM(supportView.remaining)} of ${fM(supportView.authorized)} remains, capped at ${fM(supportView.monthlyCap)}/mo for ${supportView.daysLeft} more days.`
    : 'Spendable Capital.';
  $('stMoney').style.color = state.money<1.5?'var(--bad)':'var(--ink)';
  _statBump('stMoney', state.money, d=>(d>=0?'+':'−')+fM(Math.abs(d)));
  $('stRep').textContent=fI(state.rep);
  _statBump('stRep', state.rep, d=>(d>=0?'+':'−')+fI(Math.abs(d)));
  // #31 Slice 2: consume mission pulse (set by finalizeLaunch finish callback)
  if(_missionPulse){ const el=$('stRep'); if(el){ el.classList.remove('pulse-ok','pulse-bad'); void el.offsetWidth; el.classList.add(_missionPulse==='ok'?'pulse-ok':'pulse-bad'); el.addEventListener('animationend',()=>el.classList.remove('pulse-ok','pulse-bad'),{once:true}); } _missionPulse=null; }
  $('stFlights').textContent=state.flights;
  _statBump('stFlights', state.flights);
  const mood=publicMood();
  $('stSupport').textContent=`${Math.round(publicSupport())}% · ${mood.label}`;
  $('stSupport').style.color=mood.color;
  _statBump('stSupport', Math.round(publicSupport()));
  $('stDepotWrap').classList.toggle('hidden', !state.research.orbital_depot);
  if(state.research.orbital_depot) $('stDepot').textContent=state.depot.toFixed(1)+' t';
  $('stRoyaltyWrap').classList.toggle('hidden', !(state.pgmRoyalty>0));
  if(state.pgmRoyalty>0){ $('stRoyalty').textContent='+'+fM(state.pgmRoyalty)+'/mo'; $('stRoyalty').style.color='var(--ok)'; }
  const passInc=passiveMonthlyIncome();
  $('stPassiveWrap').classList.toggle('hidden', !(passInc>0));
  if(passInc>0){ $('stPassive').textContent='+'+fM(passInc)+'/mo'; $('stPassive').style.color='var(--ok)'; }
  const builtN=Object.keys(state.facilities||{}).filter(facilityBuilt).length;
  $('stInfraWrap').classList.toggle('hidden', builtN===0);
  if(builtN>0){ $('stInfra').textContent=`${builtN} · +${fM(totalFacilityIncome())}/mo`; $('stInfra').style.color='var(--ok)'; }
  const sci=state.science||0;
  $('stSciWrap').classList.toggle('hidden', sci<=0);
  if(sci>0){ $('stSci').textContent=Math.round(sci)+' ⚛'; $('stSci').style.color='var(--readout)'; }
  _statBump('stSci', sci);
  renderMarketStat();
  renderTopbarOutlook();
}
// Shared shell contextual-slot placement.
function placeSceneContextualSlots(){
  const scene=sceneDef(state.tab);
  const assemblySlot=$('assemblyPaletteSlot');
  const assemblyExpanded=scene && scene.id==='station' ? stationExpanded : scene && scene.id==='base' ? baseExpanded : false;
  const assemblyInSlot=!!(scene && scene.leftSlot==='assemblyPalette' && !assemblyExpanded);
  if(assemblySlot){ assemblySlot.classList.toggle('hidden',!assemblyInSlot); assemblySlot.setAttribute('aria-hidden',String(!assemblyInSlot)); }
  const workspaceSlot=$('workspaceContextSlot');
  const workspaceInSlot=!!(scene && scene.leftSlot==='workspaceContext' && scene.workspace);
  for(const id of ['bench','rnd']){
    const def=sceneDef(id), context=def&&def.workspace&&$(def.workspace.contextId), contextHome=def&&def.workspace&&$(def.workspace.contextHomeId);
    const contextTarget=workspaceInSlot && scene.id===id ? workspaceSlot : contextHome;
    if(context && contextTarget && context.parentNode!==contextTarget) contextTarget.appendChild(context);
  }
  if(workspaceSlot){ workspaceSlot.classList.toggle('hidden',!workspaceInSlot); workspaceSlot.setAttribute('aria-hidden',String(!workspaceInSlot)); }
}
function renderChromeShellRail(){
  // Tag the shell with the active scene contract so future layout variants can react
  // without re-deriving scene identity in every renderer.
  const shell=$('appShell');
  if(shell){
    const scene=sceneDef(state.tab);
    shell.classList.toggle('command-hero', state.tab==='command');
    for(const layout of ['immersive','assembly','workspace','page']) shell.classList.toggle('scene-'+layout, !!scene && scene.layout===layout);
    shell.classList.toggle('has-contextual-left', !!(scene && scene.leftSlot));
    // Show the active scene's contextual right-rail panel; the contract owns the mapping.
    let activePanel=scene&&scene.railId;
    for(const id of ['railCommand','railBench','railRnd','railStation','railBase']){ const p=$(id); if(p) p.classList.toggle('hidden', id!==activePanel); }
  }
  // The header is outside #appShell, so its Command Center grading needs the same
  // tab-derived class rather than inheriting the hero's scoped surface variables.
  if(typeof document!=='undefined' && document.body) document.body.classList.toggle('command-mode', state.tab==='command');
  placeSceneContextualSlots();
  placeTimelineChrome();
}
// The scene selector stays permanently mounted in the global header and all contextual slots keep
// their stable homes. Only the timeline projection changes host for the Command Center hero.
function placeTimelineChrome(){
  const command=state.tab==='command';
  const move=(id,targetId)=>{
    const node=$(id), target=$(targetId);
    if(node&&target&&node.parentNode!==target) target.appendChild(node);
  };
  move('tlControls', command?'ccTicker':'opsTickerHome');
  move('opsTimeline', command?'ccTicker':'opsTickerHome');
}
// Station and Base keep their own SVG renderers/state, but share this presentation shell. The
// configuration lives in SCENE_DEFS so toolbar actions, monitor host, and inspector ids cannot drift.
function assemblyShellHTML(sceneId){
  const scene=sceneDef(sceneId), a=scene&&scene.assembly;
  if(!a) return '';
  return `<div class="card assembly-shell" data-assembly-scene="${scene.id}">
    <div class="scene-toolbar assembly-toolbar">
      <h2 class="assembly-title scene-title"><span class="dom-dot" style="background:var(--dom-economy)"></span>${esc(a.title)}</h2>
      <div class="assembly-actions" aria-label="${esc(scene.label)} controls">
        <button class="btn ghost" type="button" id="${scene.id}ArrangeBtn" onclick="toggleAssembly3DArrange('${scene.id}')" title="Arrange modules — drag a module onto a cyan connection node to dock it">↔ Arrange</button>
        <button class="btn ghost" type="button" id="${scene.id}RotateLeftBtn" onclick="assembly3dRotateSelected('${scene.id}',-1)" title="Rotate the selected module 90° left ([ or Shift+R)" disabled>↺ Rotate 90°</button>
        <button class="btn ghost" type="button" id="${scene.id}RotateRightBtn" onclick="assembly3dRotateSelected('${scene.id}',1)" title="Rotate the selected module 90° right (] or R)" disabled>↻ Rotate 90°</button>
        <button class="btn ghost" type="button" id="${scene.id}ClearPlacementBtn" onclick="assembly3dClearPlacement('${scene.id}')" title="Clear the selected module's custom position" disabled>⌫ Clear position</button>
        <button class="btn ghost" type="button" id="${scene.id}ClearCanvasBtn" onclick="assembly3dClearCanvas('${scene.id}')" title="Move every module into the tray and start with an empty canvas">Move all to tray</button>
        <button class="btn ghost" type="button" id="${scene.id}ResetLayoutBtn" onclick="assembly3dResetLayout('${scene.id}')" title="Return all modules to the generated layout" disabled>↶ Reset layout</button>
        ${a.popout?`<button class="btn ghost" type="button" onclick="${a.popout}()" title="Pop out — large pan/zoom view and focused facility stats">⤢ Pop out</button>`:''}
        <button class="btn ghost" type="button" id="${a.expandId}" onclick="${a.expand}()">⛶ Expand</button>
        <button class="btn ghost" type="button" onclick="${a.zoom}(1/1.25)" title="Zoom out">−</button>
        <span id="${a.zoomLabelId}" class="dim assembly-zoom-readout">100%</span>
        <button class="btn ghost" type="button" onclick="${a.zoom}(1.25)" title="Zoom in">+</button>
        <button class="btn ghost" type="button" onclick="${a.reset}()" title="Reset pan and zoom">Reset view</button>
      </div>
    </div>
    <p class="muted assembly-summary">${esc(a.summary)}</p>
    <div class="assembly-module-tray hidden" id="${scene.id}ModuleTray" aria-live="polite"></div>
    <p class="assembly-selection-status muted" id="${scene.id}AssemblyStatus" role="status" aria-live="polite">Select a module to rotate it.</p>
    <div id="${scene.id}PlacementControls" class="assembly-placement hidden">
      <label>Module <select id="${scene.id}ModuleSelect" onchange="assembly3dSelectNode('${scene.id}',this.value===''?null:Number(this.value))"></select></label>
      <label>Connect to <select id="${scene.id}TargetSelect"></select></label>
      <button class="btn ghost" type="button" onclick="assembly3dConnectSelected('${scene.id}')">Connect</button>
    </div>
    <div class="assembly-monitor" id="${scene.id}Monitor">
      <div id="${a.hostId}" class="assembly-3d-host" aria-label="${esc(scene.label)} 3D viewport"></div>
      <div id="${a.canvasId}" class="assembly-svg-fallback"></div>
    </div>
    <div class="assembly-input-hint">click a module to select it · use ↺ / ↻ to rotate 90° ([ / ] or Shift+R / R) · drag a module onto a cyan docking collar while arranging · release when it turns green · ${sceneId==='station'?'Shift: top port · Alt/Option: bottom port · ':'or release on open ground · '} drag empty space or right-drag to orbit · scroll to zoom</div>
    <div class="assembly-palette-home hidden" id="${a.paletteHomeId}"></div>
  </div>`;
}
function renderAssemblyShells(){
  for(const id of ['station','base']){
    const scene=sceneDef(id), view=scene&&$(scene.viewId);
    if(view) setHTML(view,assemblyShellHTML(id));
  }
}
function renderChromeTabsViews(){
  renderAssemblyShells();
  setHTML($('sceneNav'), departmentNavHTML());
  for(const id of SCENE_TABS){
    const def=sceneDef(id), tab=$(def.navId), view=$(def.viewId);
    if(tab) tab.classList.toggle('active',(departmentById(currentDepartment())||{}).scene===id);
    if(view) view.classList.toggle('hidden',state.tab!==id);
  }
  renderTabBadges(); // the dock is rebuilt above, so apply current badge state to its fresh nodes
  syncBasicTabs(); // #4: Basic hides tabs that aren't useful yet
  placeOpsbar(); // on the Map view, the ops controls (row 2) ride across the top of the map card; elsewhere they stay pinned in the topbar
  applyDifficultyUI();
}
function renderTopbarStatus(){
  const ar=state.activeResearch;
  const rbar=$('rndStatusBar'); if(rbar) rbar.classList.toggle('hidden', state.tab!=='rnd');
  $('rndStatus').innerHTML = ar
    ? `<span style="color:var(--readout)">R&D in progress:</span> ${RESEARCH.find(r=>r.id===ar.id).name} — <span class="num">${fmtTimeLeft(ar.monthsLeft)}</span> left`
    : `<span style="color:var(--readout)">R&D program:</span> No active project`;
  $('skipBtn').disabled=!ar;
}
function renderSceneMain(){
  if(state.tab==='command')renderCommandCenter(); else { stopCCScene(); pauseCapeGame(); if(!flight3dOwnsFrame()) pauseCape3D(); /* a flight is being shown on it, whatever the page behind is */ }
  if(state.tab!=='bench'){ pauseVehGame(); hangarRest(); }
  if(state.tab!=='station'&&state.tab!=='base') pauseAssembly3D();
  if(state.tab==='bench'){
    freeSync(); // OV-X1
    const v2=$('benchV2'); if(v2) v2.classList.toggle('hidden', !BENCH_V2);
    if(BENCH_V2){ renderPartsBench(); }
    renderFree();renderVehicleFamilies();renderBlueprints();renderLivery();renderParts();renderArchitecture();renderStages();renderBoosters();renderTransfer();renderLander();renderCrew();renderPower();renderWindowPlanner();renderRoutes();renderReadout();renderVehiclePreview();renderBenchLaunch();renderBenchTabs();
  }
  renderDepartmentPages();
}
function renderSceneRndMapStation(){
  if(state.tab==='rnd')renderRnd();
  if(state.tab==='station')renderStation();
  if(state.tab==='base')renderBase(); // E1.8
}
function renderModalRegion(){
  if(activeModal) activeModal(); // slice 6: keep an open deep-view modal (Rivals/Doctrine) in sync with state
}
function renderTopbarLayout(){
  updateTimeArrows(); // keep the header time-arrow auto-run highlight in sync after a re-render
  syncTopbarH(); // keep sticky-panel offsets matched to the pinned topbar's actual height
}
const RENDER_REGIONS=[
  {name:'chrome', fn:renderChromeEra},
  {name:'badges', fn:renderBadgesAndOutliner},
  {name:'topbar', fn:renderTopbarStats},
  {name:'chrome', fn:renderChromeShellRail},
  {name:'chrome', fn:renderChromeTabsViews},
  {name:'topbar', fn:renderTopbarStatus},
  {name:'railLeft', fn:renderCCLeft}, // slice 4: the Basic-only focal guide lives in the left rail — rebuild on every scene
  {name:'railRight', fn:renderRailPersistent}, // persistent right-rail accordion (Mission Control / Flight Plan / Objectives)
  {name:'scene', fn:renderSceneMain},
  {name:'objective', fn:renderNextObjective},
  {name:'scene', fn:renderSceneRndMapStation},
  {name:'log', fn:renderLog},
  {name:'modal', fn:renderModalRegion},
  {name:'topbar', fn:renderTopbarLayout},
  {name:'coach', fn:renderCoach}, // #4: First Flight checklist / Basic "Next step" card — last, so its pulse re-applies to fresh DOM
];
// render() stays a permanent alias for renderAll() — every existing call site (158 across the
// codebase as of this slice) keeps working untouched, forever if need be. invalidate(...names) is
// a strict subset of what renderAll() does (same functions, filtered by region name and run in
// the same relative order), so the two mechanisms can't drift out of sync or conflict mid-
// migration. No call site outside this file uses invalidate() yet — that starts in a later slice.
function renderAll(){
  if(RETIRED_TABS[state.tab]) state.tab=RETIRED_TABS[state.tab]; // migrate retired tabs (slice 4: planner) on every render, incl. legacy saves
  navObserve(); // OV-C2.2: remember the outgoing screen while it is still in the page
  for(const r of RENDER_REGIONS) r.fn();
}
function invalidate(...names){
  for(const r of RENDER_REGIONS){ if(names.indexOf(r.name)!==-1) r.fn(); }
}
function render(){ if(delegationRenderHeld()) return; renderAll(); } /* a standing order borrows the bench for a moment; never draw it */
/* ---------- #18: Agency Command Center (home screen + ground site map) ----------
   The new default landing screen: an at-a-glance dashboard plus a drill-down "site
   map" of the ground facilities that routes into the existing tabs. The data layer
   (commandSummary / siteBuildings) is pure so it can be exercised headlessly.
   Manufacturing & Production tiles are present-but-passive hooks for the unbuilt
   manufacturing system (#7). */
function availableContracts(){
  return MISSIONS.filter(m=> state.rep>=m.minRep && missionTechMet(m) && !state.completed[m.id]).length;
}
// Pure summary for the persistent-rail Contracts section + header badge. Derived only — no new state.
function contractsRailSummary(){
  const openMissions=availableContracts();
  const signable=PASSIVE_CONTRACT_DEFS.filter(d=>passiveStatus(d.id)==='available');
  const signableMo=round2(signable.filter(d=>!isServiceContract(d)).reduce((a,d)=>a+passiveIncomeNow(d.id),0)); // service contracts pay per flight
  return {openMissions, signable, signableMo, activeMo:passiveMonthlyIncome(), count:openMissions+signable.length};
}
// Preview body for the persistent-rail Contracts accordion section: standing income, the top
// signable passive contracts (Sign in place, no scene change), a mission-contract count, and a
// footer into the full drill. Reuses signPassiveContract/openHubPanel — no #passiveCard/#missionList
// ids, so it never double-renders with the full drill.
function railContractsHTML(){
  const s=contractsRailSummary();
  let html=`<div class="muted" style="font-size:12px;margin:0 0 8px">Standing income: <b style="color:${s.activeMo>0?'var(--ok)':'var(--dim)'}">+${fM(s.activeMo)}/mo</b>${s.signableMo>0?` · <span style="color:var(--ignite)">+${fM(s.signableMo)}/mo signable now</span>`:''}</div>`;
  const top=s.signable.slice(0,3);
  if(top.length){
    html+=top.map(d=>{
      const inc=passiveIncomeNow(d.id);
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;font-size:12px">
        <div style="min-width:0"><div style="color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${passiveContractDisplay(d).name}</div><div class="dim">${isServiceContract(d)?`${fM(serviceFee({income:inc},d))}/flight every ${d.service.every} mo`:`+${fM(inc)}/mo`} · ${fM(passiveSetupCost(d))} setup</div></div>
        <button class="btn" style="font-size:11px;padding:3px 8px;flex-shrink:0" onclick="signPassiveContract('${d.id}')">Sign</button>
      </div>`;
    }).join('');
  } else {
    html+=`<div class="dim" style="font-size:12px;margin-bottom:6px">No passive contracts signable right now.</div>`;
  }
  if(s.openMissions>0) html+=`<div class="muted" style="font-size:12px;margin:6px 0 0">📄 <b style="color:var(--ink)">${s.openMissions}</b> mission contract${s.openMissions===1?'':'s'} available to fly.</div>`;
  html+=`<button class="btn ghost" style="width:100%;margin-top:8px;font-size:12px" onclick="openContractsPopout()">⤢ Open Contracts panel</button>`;
  return html;
}
// Contracts drill sub-tabs — Flight Contracts vs Passive Income, so passive income isn't buried below a
// long mission list. Transient UI state; both panes render, this toggles which is visible + tab counts.
let contractsSubTab='missions';
const contractAccordion={flight:true,sat:true,tour:true,lic:true,mil:true,doct:true};
function setContractsSubTab(t){ contractsSubTab=t; renderContractsSubtabs(); }
function toggleContractAccordion(cat){
  contractAccordion[cat]=contractAccordion[cat]===false;
  const f=$('contractsPopFlight'); if(f) f.innerHTML=renderFlightContractsPopout();
  renderPassiveContracts('contractsPopPassive'); renderPassiveContracts();
}
function renderContractsSubtabs(){
  const showP=contractsSubTab==='passive';
  const mp=$('missionsPane'), pc=$('passiveCard'), tm=$('ctTabMissions'), tp=$('ctTabPassive');
  if(mp) mp.style.display=showP?'none':'';
  if(pc) pc.style.display=showP?'':'none';
  if(tm) tm.classList.toggle('active', !showP);
  if(tp) tp.classList.toggle('active', showP);
  const cs=contractsRailSummary();
  if(tm) tm.innerHTML=`🚀 Flight Contracts${cs.openMissions>0?` <span class="pill">${cs.openMissions}</span>`:''}`;
  if(tp) tp.innerHTML=`📶 Passive Income${cs.activeMo>0?` <span class="pill ok">+${fM(cs.activeMo)}/mo</span>`:(cs.signable.length>0?` <span class="pill">${cs.signable.length}</span>`:'')}`;
}
function commandSummary(){
  const era=currentEra();
  const recurring=liveRecurringEconomy();
  const eOpex=empireOpex(); // CE4(a): empire carrying cost
  const overhead=Math.max(0, diff().overhead*eraCostMult()+econOverheadAdd()+productionUpkeep()+eOpex+loanInterest()+partnershipUpkeep()+trackingUpkeep()+rescueUpkeepNow()+rescueWorkNow()+quietCost()); // includes #7 production upkeep + CE4(a) empire opex + CE4(c) bridge-loan interest + #6 research-partnership upkeep + #89 tracking-station upkeep
  const govFunding=govMonthlyFunding(); // #8: political funding from public support
  const income=recurring.revenue;
  const payroll=monthlyPayroll();
  const mood=publicMood();
  const net=recurring.net;
  const m=curMission();
  const ar=state.activeResearch;
  const no=nextObjective();
  return {
    capital:state.money, rep:state.rep, flights:state.flights,
    era:era.name, eraIdx:eraIndex(era)+1, eraTotal:ERAS.length,
    successRate: state.flights>0?Math.round(100*state.successes/state.flights):null,
    income, overhead, empireOpex:eOpex, loanInterest:loanInterest(), payroll, net, science:Math.round(state.science||0),
    support:Math.round(publicSupport()), mood:mood.label, moodColor:mood.color, govFunding,
    research: ar?{name:(RESEARCH.find(r=>r.id===ar.id)||{}).name||ar.id, monthsLeft:ar.monthsLeft}:null,
    nextObjective: no?no.mission.name:null,
    activeMission: m?{name:m.name, buildMo:buildMonths(m)+1+TEST_LEVELS[state.testLevel].months}:null,
    scienceProgram: state.scienceProgram ? {monthsLeft:state.scienceProgram.monthsLeft, health:Math.round(state.scienceProgram.health), sciPerMonth:state.scienceProgram.sciPerMonth} : null, // E1.7
  };
}
/* ---------- #19 (backlog): time-to-affordability estimate ----------
   Pure calc + a shared HTML progress-bar widget, dropped in beside every purchase
   button that can be gated on capital (research, facility founding/expansion,
   division/department training, passive-contract setup fees, material dip buys).
   Two numbers, matching the current projection and historical ledger the game tracks:
     - months:        cost / commandSummary().net  — instantaneous recurring net
                       AT THIS MOMENT (current facilities/payroll/overhead, no
                       one-off mission income).
     - monthsTypical: cost / state.lastMonth.net    — the recurring snapshot that landed last
                       completed month. One-off flight transactions are reported
                       separately by the historical ledger. Falls back to the
                       instantaneous net before the first month ticks.
   Deliberately does NOT cover hiring (no upfront cost — salary is recurring, not
   a capital purchase) or small instant-decision buys (fuel lots, resupply, repair,
   rival intel/counterpoach) where a save-up estimate adds little. */
function affordEstimate(cost){
  const shortfall=round2(Math.max(0, cost-state.money));
  const simpleNet=commandSummary().net;
  const lm=state.lastMonth;
  const typicalNet=(lm&&lm.net!=null)?lm.net:simpleNet;
  return {
    shortfall,
    affordable: shortfall<=0,
    months: shortfall<=0 ? 0 : (simpleNet>0 ? shortfall/simpleNet : Infinity),
    monthsTypical: shortfall<=0 ? 0 : (typicalNet>0 ? shortfall/typicalNet : Infinity),
    simpleNet, typicalNet,
  };
}
function fmtAffordMonths(m){
  if(m===Infinity) return 'never at this rate';
  if(m<=0) return '0 mo';
  return `~${Math.ceil(m)} mo`;
}
// Always renders — even once affordable, per design: a full green bar + "0 mo"
// reads as a consistent element beside the button rather than popping in/out.
function affordWidgetHTML(cost){
  if(!(cost>0)) return '';
  const est=affordEstimate(cost);
  const pct=Math.max(0, Math.min(100, (state.money/cost)*100));
  const stuck=est.months===Infinity; // burning cash right now — won't close this gap unaided
  const color = est.affordable ? 'var(--ok)' : (stuck ? 'var(--bad)' : 'var(--warn,#d9a441)');
  const label = est.affordable
    ? '0 mo — affordable now'
    : (stuck
        ? `⚠ losing ${fM(-est.simpleNet)}/mo — won't close this gap at current burn`
        : `${fmtAffordMonths(est.months)} at current rate · ${fmtAffordMonths(est.monthsTypical)} typical`);
  return `<div class="afford-widget" style="margin-top:4px">
    <div style="height:4px;border-radius:2px;background:var(--panel2);overflow:hidden">
      <div style="height:100%;width:${pct.toFixed(0)}%;background:${color}"></div>
    </div>
    <div class="dim" style="font-size:11px;margin-top:2px;${stuck?'color:var(--bad)':''}">${label}</div>
  </div>`;
}
/* ---------- #18 (Home redesign): pure builders for the dashboard panels ----------
   These take no DOM and return plain data, so the Home logic is unit-testable just
   like commandSummary()/siteBuildings(). The render functions below consume them. */
// walk a research prereq chain to the first node the player can start *now* toward targetId
function firstResearchableToward(targetId){
  if(!targetId || state.research[targetId]) return null;
  const r=RESEARCH.find(x=>x.id===targetId); if(!r) return null;
  for(const q of (r.req||[])){ if(!state.research[q]){ const deeper=firstResearchableToward(q); if(deeper) return deeper; } }
  return reqsMet(r) ? r : null; // all research prereqs met (else gated by a mission we can't shortcut)
}
function missionFlyable(mm){ return !!(mm && state.rep>=mm.minRep && missionTechMet(mm)); }
// the single best next move — answers "what should I do next?"
/* Phase 8 (comprehensive evaluation 2026-11-19): measured — after a failed First Satellite ($5–6M, five times any Pioneer
   rocket) the advisor kept saying "Launch: First Satellite" to a company that could not afford it, and the bot (like a
   player who follows the advisor) sat idle for two years until overhead finished it. When the next objective's known
   attempt cost exceeds the cash on hand, recommend the best-paying job on a clearly smaller rocket instead. */
function missionAttemptEstimate(m){ const k=state.lastAttemptCost&&state.lastAttemptCost[m.id]; if(k) return k; return state.activeMission===m.id?flightAttemptCost(m):0; }
function earnFirstFor(mm){
  const need=missionAttemptEstimate(mm); if(!(need>0) || state.money>=need) return null;
  const dv=x=>x.reqDv||0, pay=x=>x.proc?x.payout:estMissionPayout(x), known=x=>state.lastAttemptCost&&state.lastAttemptCost[x.id];
  const smaller=x=>!x.profile && !x.window && !x.stationVisit && !x.tanker && !x.deliverModule && !x.orbitDeployment && !x.vehicleDocking && dv(x)>0 && dv(x)<=0.8*dv(mm) && (!x.crew||crewReadiness(x).ok);
  const pool=(state.contractOffers||[]).filter(o=>o.proc&&!o.service&&(o.minRep||0)<=state.rep&&(!o.reqResearch||state.research[o.reqResearch])&&smaller(o))
    .concat(MISSIONS.filter(x=>x.id!==mm.id&&state.completed[x.id]&&missionFlyable(x)&&smaller(x)))
    .filter(x=>!known(x)||known(x)<=state.money).sort((a,b)=>pay(b)-pay(a));
  const job=pool[0]; if(!job) return null;
  return {kind:'earn', title:`Earn first: ${job.name}`, detail:`${mm.name} costs about ${fM(need)} to build and fly — you have ${fM(state.money)}. ${job.name} pays ${fM(pay(job))} on a smaller rocket.`, tab:'bench', missionId:job.id, reward:{money:pay(job), rep:job.rep||0}};
}
function recommendedAction(){
  const no=nextObjective();
  if(no){
    const mm=no.mission;
    if(mm.reqResearch && !state.research[mm.reqResearch]){
      if(state.activeResearch) return {kind:'wait', title:'R&D in progress', detail:`${(RESEARCH.find(x=>x.id===state.activeResearch.id)||{}).name||''} — ${fmtTimeLeft(state.activeResearch.monthsLeft)} left, on the path to ${mm.name}.`, tab:'rnd'};
      const r=firstResearchableToward(mm.reqResearch);
      if(r && researchEraMet(r) && !sciGateMet(r)){ const src=scienceSourceAdvice(); return {kind:'science', title:src.title, detail:`${r.name} (on the path to ${mm.name}) needs ${sciGateCost(r)} ⚛ — you have ${Math.floor(state.science||0)}. ${src.detail}`, tab:src.tab, action:src.action||null, missionId:src.missionId}; } /* spine step 8 */
      if(r) return {kind:'research', title:`Research: ${r.name}`, detail:`Unlocks the path to ${mm.name}.`, tab:'rnd', researchId:r.id};
    }
    // Spine step 1: deep-space missions also need a tracking station (#89). Without this branch the advisor
    // fell through to the generic research pick and never named the real blocker.
    if(state.rep>=mm.minRep && (!mm.reqResearch||state.research[mm.reqResearch]) && needsTrackingNetwork(mm) && trackingStationCount()<1){
      const st=TRACKING_STATIONS.find(s=>canBuildStation(s.id).ok) || TRACKING_STATIONS.find(s=>!s.reqResearch||state.research[s.reqResearch]);
      if(st) return {kind:'tracking', title:`Build: ${st.name}`, detail:`${mm.name} flies beyond Earth orbit — it needs a tracking station first (${fM(st.setup)} setup, ${fM(st.upkeep)}/mo).`, tab:null, action:canBuildStation(st.id).ok?`buildTrackingStation('${st.id}')`:null};
    }
    if(missionFlyable(mm) && !crewReadiness(mm).ok){ /* spine step 8: crewed objective, no flight-ready astronaut */
      /* 2026-11-26: an astronaut posted to a station can't fly either — with everyone posted the advisor used to go quiet */
      const hasAstro=(state.staff||[]).some(s=>roleOf(s.id)==='astro' && !stationCrewAssigned(s.id) && !stationVisitorCrewAssigned(s.id));
      const pick=!hasAstro && availablePool().filter(p=>roleOf(p.id)==='astro').sort((a,b)=>b.skill-a.skill)[0];
      if(pick) return {kind:'crew', title:`Hire: ${pick.name}`, detail:`${mm.name} is crewed — astronauts train ${ASTRO_TRAIN_MONTHS} months before they fly. Build the vehicle while they train.`, tab:'personnel', action:`hirePersonnel('${pick.id}')`};
    }
    if(missionFlyable(mm)){ /* Phase 8 (comprehensive eval): a target you can't afford gets an earning step, not a dead end */
      const e=earnFirstFor(mm); if(e) return e; }
    if(missionFlyable(mm)) return {kind:'launch', title:`Launch: ${mm.name}`, detail:`Your next objective — ${no.program.name}.`, tab:'bench', missionId:mm.id, reward:{money:mm.payout, rep:mm.rep}};
    if(state.rep<mm.minRep){
      const avail=MISSIONS.find(x=>!state.completed[x.id] && missionFlyable(x) && x.id!==mm.id);
      if(avail) return {kind:'rep', title:`Fly: ${avail.name}`, detail:`Build reputation toward ${mm.name} (needs ${mm.minRep}, you have ${Math.round(state.rep)}).`, tab:'bench', missionId:avail.id, reward:{money:avail.payout, rep:avail.rep}};
      return {kind:'rep', title:'Build reputation', detail:`${mm.name} needs ${mm.minRep} rep — fly available contracts to earn it.`, tab:'missions'};
    }
  }
  if(!state.activeResearch){
    const next=RESEARCH.find(r=>!state.research[r.id] && reqsMet(r) && researchEraMet(r) && sciGateMet(r) && state.money>=rdCostOf(r)); // step 1: never recommend a node that can't be bought yet
    if(next) return {kind:'research', title:`Research: ${next.name}`, detail:'Expand your capabilities.', tab:'rnd', researchId:next.id};
    const sciShort=scienceShortNode(); /* spine step 8: research is waiting on science, not money — name a source */
    if(sciShort){ const src=scienceSourceAdvice(); return {kind:'science', title:src.title, detail:`${sciShort.name} needs ${sciGateCost(sciShort)} ⚛ (you have ${Math.floor(state.science||0)}). ${src.detail}`, tab:src.tab, action:src.action||null, missionId:src.missionId}; }
  }
  return {kind:'advance', title:'Advance the calendar', detail:'Let R&D and the program move forward a month.', tab:null};
}
// ---------- #4 (2026-11-14): First Flight checklist + Basic "Next step" card ----------
// A small non-blocking coach panel. Every step's `done` is derived from real campaign state (never from a
// click alone), so the checklist can't drift from what actually happened. state.onboarding only records
// what state can't express: bench visited, debrief read, collapsed/dismissed, tabs revealed in Basic.
const OB_MISSION='first_flight';
function onboarding(){
  const o=(state.onboarding&&typeof state.onboarding==='object')?state.onboarding:(state.onboarding={});
  if(!o.seen||typeof o.seen!=='object') o.seen={};
  if(!o.tabHidden||typeof o.tabHidden!=='object') o.tabHidden={};
  if(!o.newTabs||typeof o.newTabs!=='object') o.newTabs={};
  return o;
}
function onboardingMark(key){
  if(!state) return;
  const o=onboarding(); if(o.seen[key]) return;
  o.seen[key]=true;
  try{ renderCoach(); }catch(e){}
}
// The research the checklist suggests: the reliability fix the advisor already recommends for First
// Flight (Static Fire Test Program), else the first affordable project that can start now.
// Spine step 4 (2026-11-16): the checklist used to suggest a $1.5M project before the first launch. On Engineer
// ($3.5M start) that left about one retry, and 9 of 40 bot campaigns that followed it went insolvent in 1942
// (0 of 40 that flew first). The research step now comes after the first flight, and the pick must leave
// enough for OB_RESERVE_ATTEMPTS more attempts at the next flight (two, before and after First Flight succeeds).
const OB_RESERVE_ATTEMPTS_BEFORE=2, OB_RESERVE_ATTEMPTS_AFTER=2; /* comprehensive eval P1: one attempt in reserve after First Flight left a single retry for the dearer Sounding/contract flights — 2026-11-19 */
function onboardingAttemptCost(){ return round2(flightAttemptCost(missionById(OB_MISSION))); } /* Phase 1: one "keep this to fly" number */
function onboardingReserve(){ return round2(onboardingAttemptCost()*(state.completed&&state.completed[OB_MISSION]?OB_RESERVE_ATTEMPTS_AFTER:OB_RESERVE_ATTEMPTS_BEFORE)); }
// The research the checklist suggests: Static Fire Test Program if it is affordable with the reserve kept back,
// else the cheapest affordable project that can start now; null when nothing fits.
function onboardingResearchPick(){
  const reserve=onboardingReserve();
  const ok=r=>r&&!state.research[r.id]&&reqsMet(r)&&researchEraMet(r)&&sciGateMet(r)&&state.money-rdCostOf(r)>=reserve;
  const tp=RESEARCH.find(r=>r.id==='test_program');
  if(ok(tp)) return tp;
  return RESEARCH.filter(ok).sort((a,b)=>rdCostOf(a)-rdCostOf(b))[0]||null;
}
// OV-C1.2. Both the guide and the bench use the settled result. Only point
// at existing controls here. Never buy, launch, borrow or accept risk on render.
function settlementSummary(d){
  const amount=d.revenue>0?`Received ${fM(d.revenue)}.`:'No payment.';
  if(d.success) return amount;
  const result=d.kind==='partial'?'Partial delivery. Objective incomplete.':
    d.kind==='scrub'?'Flight aborted.':d.kind==='loss'?'Vehicle lost.':'Objective incomplete.';
  const points=Math.round(earlyLessonRel()*100);
  return `${result} ${amount} ${fM(state.money)} available.`+
    (points?` Learning credit +${points} points before risk adjustments.`:'');
}

// Test an earning alternative against an actual quote. A previous attempt
// price alone cannot establish that the current design can do the work.
function recoveryIncomeJob(m){
  const prior=state.activeMission;
  // Prefer a paid hull. Then try the advisor's smaller job on the current draft.
  const ids=new Set(hangarList().map(h=>h.missionId));
  const suggestion=earnFirstFor(m);
  if(suggestion) ids.add(suggestion.missionId);
  try{
    for(const id of ids){
      const job=missionById(id);
      if(!job||id===m.id||!missionFlyable(job)||job.crew||job.window||job.profile) continue;
      if(!hangarFor(job).length && (buildQueueList().length>=QUEUE_MAX||buildQueueList().some(o=>o.missionId===id))) continue;
      state.activeMission=id;
      const view=primaryLaunchActionView();
      if(!view?.check.ok || view.quote.endToEndRunway>state.money) continue;
      const e=view.economics||missionNetEconomics(job,view.vehicle,view.simulation,view.quote);
      if(e.net>0 && e.payout>e.remainingCost) return {id,name:job.name,net:e.net};
    }
    return null;
  }finally{ state.activeMission=prior; }
}
function postFlightPlan(d){
  if(!d||state.launchTxn||state.over||ordinaryActionsSuspended()) return null;
  const m=curMission();
  // First success moves the bench to the next payload automatically. Check
  // its funding before suggesting research. A new job supersedes a past loss.
  if(!m) return null;
  if(d.success){
    if(state.flights!==1||d.missionId!==OB_MISSION||hangarFor(m).length||buildQueueList().length) return null;
  }else if(m.id!==d.missionId) return null;
  const summary=settlementSummary(d);
  const plan=(show,title,detail,action)=>({kind:'recovery',show,title,detail:summary+' '+detail,action});
  const wait=detail=>plan('wait','Advance to next event',detail,'runToNextEvent()');
  const inv=d.invId&&investigationById(d.invId);
  if(inv?.status==='open'&&inv.program)
    return wait(`${INV_PROGRAMS[inv.program.kind].label} in progress. Results ${dayToDate(inv.program.doneAbs)}.`);
  const ready=hangarFor(m)[0];
  if(!ready&&buildQueueList().some(o=>o.missionId===m.id))
    return wait(`${m.name} is in production. Wait for rollout.`);
  if(!ready && !m.window && buildQueueList().length>=QUEUE_MAX) return wait('The production queue is full.');
  const view=primaryLaunchActionView(), q=view.quote;
  const need=q.endToEndRunway;
  if(need>state.money){
    const gap=`Short ${fM(need-state.money)} of ${fM(need)} to fly.`;
    if(!ready && (state.testLevel||state.rehearsal)){
      const basic=debriefFlightQuote(m,0,false);
      if(basic.endToEndRunway<=state.money)
        return plan('options','Compare flight options',`${gap} Without tests or rehearsal the estimate is ${fM(basic.endToEndRunway)}. Review the risk.`,"setTab('bench');coachPulse('#goNoGo')");
    }
    const job=recoveryIncomeJob(m);
    if(job) return plan('earn',`Review ${job.name}`,`${gap} A success could add ${fM(job.net)}.`,`selectMission(${JSON.stringify(job.id)})`);
    const net=liveRecurringEconomy().net;
    const path=net>0?`Current income adds ${fM(net)}/mo.`:
      state.campaignRules?.ironman?'Reduce costs before capital runs out.':
      'Review expenses. If capital goes negative, Standard reorganization can fund a recovery flight.';
    return plan('funds','Review finances',gap+' '+path,"setTab('finance')");
  }
  if(d.success) return null;
  const odds=`Current attempt ${fM(need)} · ${Math.round(q.successProbability*100)}% estimated success.`;
  if(!view.check.ok) return plan('blocked','Review flight requirements',view.check.why,"setTab('bench');coachPulse('#goNoGo')");
  if(ready) return plan('fly',`Review ${rocketName(ready.hullId)}`,odds,`goToHull('${ready.hullId}')`);
  let evidence='';
  if(inv?.status==='open'){
    const known=inv.finding==='flaw';
    evidence=known?'Design flaw confirmed.':`Flaw estimate ${Math.round(inv.est*100)}%. Cause unconfirmed.`;
    const remedy=investigationActions(inv).find(a=>a.kind===(known?'redesign':'inspect'));
    if(remedy && state.money>=need+remedy.cost+operatingMonthlyBurn()*remedy.months){
      return plan(remedy.kind,known?'Review redesign':'Review inspection',
        `${evidence} ${fM(remedy.cost)} · ${fmtTimeLeft(remedy.months)}. ${odds}`,
        "setTab('bench');coachPulse('.investigation')");
    }
    evidence+=' Protect the retry budget.';
  }
  return plan('retry','Review another attempt',`${evidence} ${odds}`,"setTab('bench');coachPulse('[data-action-id^=commit]')");
}
function recoveryButton(plan){
  return `<button type="button" class="btn coach-go" onclick="${esc(plan.action)}">${esc(plan.title)}</button>`;
}
function onboardingSteps(){
  const o=onboarding(), m=missionById(OB_MISSION);
  const flown=(state.flights||0)>0;
  const legacy=!o.tracked && flown; // a campaign that predates the checklist and has already flown
  const queued=buildQueueList().some(q=>q.missionId===OB_MISSION);
  const ready=hangarFor(m).length>0;
  const inFlight=!!state.launchTxn;
  const researched=!!state.activeResearch||Object.keys(state.research||{}).length>0;
  const rp=onboardingResearchPick();
  const steps=[
    {key:'job', title:'Read your first job',
      detail:`${esc(m.name)} pays ${fM(m.payout)}. Commercial shows what you keep if it works and if it fails.`,
      done:legacy||flown||!!o.seen.job||!!o.seen.bench||queued||ready||inFlight, show:'job', go:'Open Commercial'},
    {key:'commit', title:'Check the rocket and order it',
      detail:'Engineering compares your rocket with what the job needs. "Commit build" pays for the rocket now. The flight is paid for later.',
      done:legacy||flown||queued||ready||inFlight, show:'commit', go:'Open Engineering'},
    {key:'rollout', title:'Wait for rollout',
      detail:'Production builds it over a few months. Running costs continue while you wait.',
      done:legacy||flown||ready||inFlight, show:'rollout'},
    {key:'launch', title:'Decide whether to fly',
      detail:'Operations shows the odds, the bill and what you have left. You may get a weather or engine call to make.',
      done:legacy||flown, show:'launch', go:'Open Operations'},
    {key:'debrief', title:'Read the result',
      detail:'The debrief explains what worked and what failed. Close it and the result waits at Headquarters.',
      done:legacy||(flown&&!!o.seen.debrief&&!inFlight), show:null}, // !inFlight: never while a launch is still resolving
    // Step 4: research comes AFTER the first flight, paid for by the payout, never at the cost of the next attempt.
    {key:'research', title:'Plan the next flight',
      detail: rp
        ? (rp.id==='test_program'
          ? `Start Static Fire Test Program (${fM(rdCostOf(rp))}) — it lifts reliability for every flight (your rocket is ${Math.round((computeVehicleSafe()||{}).reliability*100||0)}% today). R&D runs in the background while you build the next one.`
          : `Start ${rp.name} (${fM(rdCostOf(rp))}). R&D runs in the background while you build the next rocket.`)
        : `Research when you can afford it: keep ${fM(onboardingReserve())} back for ${state.completed&&state.completed[OB_MISSION]?'two more flights':'two more tries at First Flight'}. A green company that can't fly again is finished.`,
      done:legacy||researched, show:rp?'research':null, go:'Open Research'},
  ];
  const d=state.lastDebrief, last=steps[steps.length-1];
  const weather=inFlight && state.launchTxn.decision?.kind==='weather' && state.launchTxn.decision.selected==null;
  if(weather){
    const hold=steps.find(s=>s.key==='launch');
    Object.assign(hold,{done:false,title:'Weather hold',show:null,
      detail:'Resolve the weather call on the pad. Standing down keeps the same vehicle and waits for clearance.'});
  }
  if(!last.done && flown && d && !inFlight){
    const plan=postFlightPlan(d);
    if(plan) Object.assign(last,plan,{key:'recovery',plan});
    else if(d.success && rp){
      last.title=d.revenue>0?'Put the payout to work':'Plan research';
      last.detail=settlementSummary(d)+' '+last.detail;
    }else{
      // No research fits, or the player has already chosen another job.
      // Hand off to the regular advisor instead of leaving a dead checklist.
      last.done=true;
    }
  }
  const cur=steps.findIndex(s=>!s.done);
  steps.forEach((s,i)=>{ s.current=i===cur; });
  return steps;
}
function computeVehicleSafe(){ try{ return computeVehicle(); }catch(e){ return null; } }
function onboardingComplete(){ return onboardingSteps().every(s=>s.done); }
// What the coach panel shows right now: 'checklist', 'next' (Basic only, after the checklist), or null.
function coachMode(){
  if(!state||state.over||(typeof _gameStarted!=='undefined'&&!_gameStarted)) return null;
  const o=onboarding();
  if(!onboardingComplete()) return o.dismissed?null:'checklist';
  if(state.launchTxn) return null;
  const a=nextAction(); return a&&o.nextDismissed!==nextActionKey(a)?'next':null; /* OV-C2.4: every view density */
}
let _coachTarget=null; // {sel, until} — re-applied after every render so a rebuilt control keeps its pulse
function coachPulse(sel){
  document.querySelectorAll('.coach-pulse').forEach(e=>e.classList.remove('coach-pulse'));
  _coachTarget=sel?{sel, until:Date.now()+6000}:null;
  let tries=0;
  const tick=()=>{ if(!_coachTarget) return; if(applyCoachPulse()) return; if(++tries<15) setTimeout(tick,120); };
  setTimeout(tick,0);
}
function applyCoachPulse(){
  if(!_coachTarget) return false;
  if(Date.now()>_coachTarget.until){ _coachTarget=null; document.querySelectorAll('.coach-pulse').forEach(e=>e.classList.remove('coach-pulse')); return false; }
  let el=null; try{ el=document.querySelector(_coachTarget.sel); }catch(e){}
  if(!el||!el.classList) return false;
  if(!el.classList.contains('coach-pulse')){
    el.classList.add('coach-pulse');
    try{ el.scrollIntoView({block:'nearest', behavior:reducedMotion()?'auto':'smooth'}); }catch(e){}
    try{ el.addEventListener('click',()=>{ _coachTarget=null; el.classList.remove('coach-pulse'); },{once:true}); }catch(e){}
  }
  return true;
}
function coachShow(key){
  if(key==='job'){ setTab('commercial'); coachPulse(`[data-job="${OB_MISSION}"] button`); }
  else if(key==='research'){ const r=onboardingResearchPick(); setTab('rnd'); if(r){ state.selectedResearch=r.id; techFocus=r.id; coachPulse(`button[onclick="buyResearch('${r.id}')"]`); } }
  else if(key==='commit'){ if(state.activeMission!==OB_MISSION&&missionById(OB_MISSION)) state.activeMission=OB_MISSION; setTab('bench'); coachPulse('[data-action-id^="commit:"]'); }
  else if(key==='launch'){ if(state.activeMission!==OB_MISSION&&missionById(OB_MISSION)) state.activeMission=OB_MISSION; setTab('operations'); coachPulse('#operationsPage button[onclick^="launchFromHangar"]'); }
  else if(key==='rollout'){ coachPulse('.timectl'); }
}
// "Advance to rollout": the existing run-to-next-event, repeated until the hull is in the hangar, a
// decision opens, or the game ends — never past a modal the player needs to see.
function onboardingAdvanceToRollout(){ advanceToRollout(OB_MISSION); }
function advanceToRollout(missionId){
  const m=missionById(missionId); if(!m) return;
  for(let i=0;i<12;i++){
    if(state.over||hangarFor(m).length||!buildQueueList().some(q=>q.missionId===missionId)) break;
    const md=$('modal'); if(md&&!md.classList.contains('hidden')) break;
    runToNextEvent();
  }
  render();
}
// The Next step card: recommendedAction(), except that "Launch: X" becomes "Fix the design" when the rocket
// on the bench can't fly X — the same canLaunch() shortfall/TWR test the Design Bench tab badge uses.
function coachNextAction(){
  const plan=postFlightPlan(state.lastDebrief);
  if(plan) return plan;
  const rec=recommendedAction();
  if(rec.kind==='launch'&&rec.missionId&&rec.missionId===state.activeMission){
    try{
      const m=missionById(rec.missionId), v=computeVehicle(), chk=canLaunch(v,m,m.profile?simulateMission(m):null);
      if(!chk.ok&&/shortfall|TWR|thrust/i.test(chk.why||''))
        return {kind:'design', title:`Fix the design: ${m.name}`, detail:`The rocket on the bench can't fly ${m.name} yet — ${chk.why}`, tab:'bench', missionId:m.id};
    }catch(e){}
  }
  return rec;
}
function toggleCoach(){ const o=onboarding(); o.collapsed=!o.collapsed; renderCoach(); }
function dismissCoach(){
  const o=onboarding();
  if(coachMode()==='next') o.nextDismissed=nextActionKey(nextAction()); else o.dismissed=true;
  _coachTarget=null; renderCoach();
}
function restartCoach(){ const o=onboarding(); o.dismissed=false; o.nextDismissed=null; o.collapsed=false; renderCoach(); }
function coachHTML(){
  const mode=coachMode(); if(!mode) return '';
  const o=onboarding();
  const head=(title,count)=>`<div class="coach-h"><span class="coach-title">▶ ${title}</span>${count?`<span class="coach-count">${count}</span>`:''}
      <button class="coach-x" type="button" onclick="toggleCoach()" title="${o.collapsed?'Expand':'Collapse'}" aria-label="${o.collapsed?'Expand':'Collapse'}">${o.collapsed?'▴':'▾'}</button>
      <button class="coach-x" type="button" onclick="dismissCoach()" title="Hide (Menu brings it back)" aria-label="Hide">×</button></div>`;
  if(mode==='next'){
    const rec=nextAction();
    if(o.collapsed) return `<button class="coach-pill" type="button" onclick="toggleCoach()">▶ Next step: ${esc(rec.title)}</button>`;
    if(rec.kind==='recovery') return `${head('Next step')}<div class="coach-body"><div class="coach-why">${esc(rec.detail)}</div>${recoveryButton(rec)}</div>`;
    return `${head('Next step')}<div class="coach-body"><div class="coach-why">${rec.detail}</div>
      <button class="btn launch coach-go" type="button" onclick="${advisorClick(rec)}">▸ ${esc(rec.title)}</button></div>`;
  }
  const steps=onboardingSteps(), n=steps.filter(s=>s.done).length;
  if(o.collapsed) return `<button class="coach-pill" type="button" onclick="toggleCoach()">▶ First Flight · ${n}/${steps.length}</button>`;
  const btns=s=>{
    if(s.plan) return recoveryButton(s.plan);
    if(s.key==='rollout') return `<button class="btn launch coach-go" type="button" onclick="onboardingAdvanceToRollout()">▸ Advance to rollout</button>`;
    return s.show?`<button class="btn coach-go" type="button" onclick="coachShow('${s.show}')">${s.go||'Show me'}</button>`:'';
  };
  // compact: progress bar, the current step in full, then the rest on one line — keeps the panel ~150px
  // tall so it doesn't bury the left rail at 1366×768.
  const cur=steps.find(s=>s.current), later=steps.filter(s=>!s.done&&!s.current);
  return `${head('First Flight',`${n}/${steps.length}`)}
    <div class="coach-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${n}"><span style="width:${Math.round(n/steps.length*100)}%"></span></div>
    ${cur?`<div class="coach-cur"><div class="coach-step-t"><span class="coach-tick" aria-hidden="true">●</span> ${n+1}. ${esc(cur.title)}</div><div class="coach-why">${cur.plan?esc(cur.detail):cur.detail}</div>${btns(cur)}</div>`:''}
    ${later.length?`<div class="coach-later">Then: ${later.map(s=>s.title).join(' → ')}</div>`:''}`;
}
function renderCoach(){
  const el=$('coachPanel'); if(!el) return;
  { /* UI cohesion pass: dock into the left rail; float only where there is no left rail (the Command Center hero) */
    const shell=$('appShell'), hero=!!(shell&&shell.classList&&shell.classList.contains('command-hero'))||state.tab==='command';
    const rail=typeof document.querySelector==='function'?document.querySelector('.rail-left'):null, target=hero||!rail?document.body:rail;
    const bench=state.tab==='bench'&&target===rail; /* OV-C2.5: on the bench the guide leads the rail as one row */
    if(bench&&target.insertBefore){ if(target.firstChild!==el) target.insertBefore(el,target.firstChild); }
    else if(target&&target.appendChild&&(el.parentNode!==target||target.firstChild===el)) target.appendChild(el);
    if(el.classList) el.classList.toggle('docked', !hero&&!!rail); }
  const html=state.tab==='bench'?benchGuideHTML():coachHTML(), mode=html?coachMode():null;
  el.classList.toggle('hidden', !html);
  el.classList.toggle('coach-collapsed', !!(html&&onboarding().collapsed&&state.tab!=='bench'));
  el.setAttribute('data-mode', mode||'');
  if(el.innerHTML!==html) el.innerHTML=html;
  { const sh=$('appShell'), d=sceneDef(state.tab); if(sh&&sh.classList) sh.classList.toggle('left-empty',!!(d&&d.layout==='page')&&!html); } /* a page with nothing in the left rail takes its width */
  applyCoachPulse();
}
// #4: Basic hides tabs the campaign can't use yet; each comes back (with a log line and a "new" dot) the
// first time it becomes useful. Advanced/Expert always show every tab. setTab() to a hidden tab still works.
function tabUsefulNow(id){
  if(id==='map'){
    const no=nextObjective(), mm=no&&no.mission;
    if(mm&&(mm.profile||needsTrackingNetwork(mm))) return true;
    if(trackingStationCount()>0) return true;
    return MISSIONS.some(x=>x.profile&&state.completed[x.id]);
  }
  const fac=Object.keys(state.facilities||{}).map(facilityById).filter(Boolean);
  if(id==='station') return !!state.completed.crew_orbit||fac.some(f=>f.body==='earth');
  if(id==='base') return !!(state.completed.luna_landing||state.completed.mars_orbit)||fac.some(f=>f.body!=='earth');
  return true;
}
function basicTabVisible(id){ return uiLayer()!=='basic'||tabUsefulNow(id); }
const TAB_UNLOCK_NOTE={
  map:'The map is now in the sidebar: everything you have, from the Cape to the planets, tracking stations and the trip planner.',
  station:'Infrastructure now available — design and grow your orbital station there.',
  base:'Surface bases can now be planned in Infrastructure.',
};
function syncBasicTabs(){
  const o=onboarding(), basic=uiLayer()==='basic';
  for(const id of SCENE_TABS){
    const def=sceneDef(id), tab=def&&$(def.navId);
    const vis=id==='station'?(basicTabVisible('station')||basicTabVisible('base')):basicTabVisible(id); /* Phase 4c: Outposts shows if either board is useful */
    if(basic&&!vis) o.tabHidden[id]=true;
    else if(basic&&vis&&o.tabHidden[id]){ delete o.tabHidden[id]; o.newTabs[id]=true; if(TAB_UNLOCK_NOTE[id]) log('info',TAB_UNLOCK_NOTE[id]); }
    if(sceneNavOwner(state.tab)===sceneNavOwner(id)&&o.newTabs[id]) delete o.newTabs[id];
    if(tab){ tab.classList.toggle('hidden', !vis&&sceneNavOwner(state.tab)!==id); tab.classList.toggle('tab-new', !!o.newTabs[id]); }
  }
}
// #4: "departments unstaffed" is a real warning only once it costs reliability (deptStaffingRelPenalty,
// 0 in the Pioneer era). Basic drops it until then; Advanced keeps it but without alarm colouring.
function staffingWarningQuiet(){ return deptStaffingRelPenalty()<=0; }
function understaffedForAlerts(){
  if(staffingWarningQuiet()&&uiLayer()==='basic') return [];
  return workforceGaps().filter(g=>g.kind==='understaffed');
}
// #18 slice 4: Mission Control Advisor — focus goal, requirement ✓/✗ analysis, and ranked actions.
// Pure: reuses nextObjective/missionFlyable/firstResearchableToward/computeVehicle/simulateMission.
function missionAdvisor(){
  const no=nextObjective();
  if(!no) return {goal:null, program:null, reqs:[], actions:[{label:'Set a new ambition',tab:'programs'}], ready:false, summary:'All program objectives achieved — push the frontier or set a new ambition.'};
  const mm=no.mission, reqs=[], actions=[];
  // research gate
  if(mm.reqResearch){ const done=!!state.research[mm.reqResearch], rn=(RESEARCH.find(r=>r.id===mm.reqResearch)||{}).name||mm.reqResearch;
    reqs.push({ok:done, label:'Research: '+rn});
    if(!done){ if(state.activeResearch) actions.push({label:`R&D in progress · ${fmtTimeLeft(state.activeResearch.monthsLeft)}`,tab:'rnd'}); else { const r=firstResearchableToward(mm.reqResearch); if(r) actions.push({label:'Research '+r.name,tab:'rnd',researchId:r.id}); } }
  }
  // CE3(c): lunar architecture fork gate — unlock + commit to a route (LOR/Direct/EOR)
  if(mm.archFork==='luna_landing'){ const any=anyLunarArchUnlocked(), committed=!!committedLunarArch();
    reqs.push({ok:any, label: any?(committed?`Lunar architecture: ${missionArchOf('luna_landing').name}`:'Commit a lunar architecture'):'Unlock a lunar architecture (LOR / Direct / EOR)'});
    if(!any){ const a=(missionArchList('luna_landing')||[]).find(x=>x.reqResearch); const r=a&&firstResearchableToward(a.reqResearch); if(r) actions.push({label:'Research '+r.name,tab:'rnd',researchId:r.id}); }
    else if(!committed) actions.push({label:'Choose a lunar architecture',tab:'bench'});
  }
  // reputation gate
  const repOk=state.rep>=mm.minRep;
  reqs.push({ok:repOk, label:`Reputation ≥ ${mm.minRep} (have ${Math.round(state.rep)})`});
  if(!repOk){ const avail=MISSIONS.find(x=>!state.completed[x.id]&&missionFlyable(x)&&x.id!==mm.id); if(avail) actions.push({label:`Fly ${avail.name} to build rep`,tab:'bench',missionId:avail.id}); }
  // #89: tracking-network requirement — mirrors missionTechMet's needsTrackingNetwork exactly (shared
  // helper, data.js) so this checklist can never claim something the real gate doesn't also enforce.
  if(needsTrackingNetwork(mm)){
    const stationsOk=trackingStationCount()>=1;
    reqs.push({ok:stationsOk, label: stationsOk?`Tracking coverage: ${trackingStationCount()}/${TRACKING_STATIONS.length} stations`:'Tracking network — build at least 1 ground station'});
    if(!stationsOk) actions.push({label:'Build a tracking station', tab:'map'});
  }
  // vehicle feasibility — only meaningful when this mission is the one on the bench
  if(state.activeMission===mm.id){
    const v=computeVehicle(), sim=mm.profile?simulateMission(mm):null;
    if(mm.profile){ const fails=sim.legs.filter(l=>!l.pass).length; reqs.push({ok:fails===0, label: fails?`${fails} mission leg${fails>1?'s':''} short on Δv`:'Δv — all legs pass'}); if(fails) actions.push({label:'Boost Δv — Vehicle Design',tab:'bench'}); }
    else { const need=effectiveReqDv(mm); const ok=v.totalDv>=need; reqs.push({ok, label:`Δv ${fI(v.totalDv)} / ${fI(need)} m/s`}); if(!ok) actions.push({label:'Add capability — Vehicle Design',tab:'bench'});
      if(v.twr<=1.0){ reqs.push({ok:false, label:`TWR ${v.twr.toFixed(2)} — won't lift off`}); actions.push({label:'Add engines — Vehicle Design',tab:'bench'}); } }
    const relTarget=goRelTarget(mm), relNow=shownOdds(mm,v,sim), relOk=relNow>=relTarget;
    reqs.push({ok:relOk, label:`Reliability ${Math.round(relNow*100)}% (target ${(relTarget*100)|0}%)`});
    if(!relOk){ if(!state.research.test_program) actions.push({label:'Research Static Fire Test Program (+8% permanent)',tab:'rnd'}); else actions.push({label:'Run a per-flight test campaign / upgrade QA',tab:'bench'}); }
  } else {
    reqs.push({ok:false, label:'Design a vehicle for this mission'});
    actions.push({label:`Select ${mm.name} on the bench`,tab:'bench',missionId:mm.id});
  }
  const ready=reqs.every(r=>r.ok);
  if(ready) actions.unshift({label:`Launch ${mm.name}`,tab:'bench',missionId:mm.id,primary:true});
  return {goal:mm.name, program:no.program.name, reward:{money:mm.payout||0, rep:mm.rep||0}, reqs, actions:actions.slice(0,4), ready};
}
// onclick string for an advisor/action object
function advisorClick(a){ if(a.action) return a.action; return a.missionId?`selectMission('${a.missionId}')`:(a.researchId?`setTab('rnd')`:(a.tab?tabIntent(a.tab):`advanceMonth()`)); } // slice 5/6: tab intents route to drills/modals via tabIntent
// #18 slice 5: grouped objectives checklist (main / recommended / long-term / completed)
function objectivesList(){
  const groups=[];
  const no=nextObjective();
  if(no){ const mm=no.mission; let sub;
    if(state.rep<mm.minRep) sub=`reputation ${Math.round(state.rep)}/${mm.minRep}`;
    else if(mm.reqResearch && !state.research[mm.reqResearch]) sub=`needs ${(RESEARCH.find(r=>r.id===mm.reqResearch)||{}).name||'research'}`;
    else if(needsTrackingNetwork(mm) && trackingStationCount()<1) sub='needs a tracking station';
    else sub='ready to fly';
    groups.push({title:'Main objective', items:[{label:mm.name, done:false, sub, tab:'bench', missionId:mm.id}]});
  } else groups.push({title:'Main objective', items:[{label:'All objectives complete', done:true}]});
  const rec=[];
  if(!(state.staff||[]).some(s=>roleOf(s.id)==='eng')) rec.push({label:'Hire an engineer', done:false, tab:'personnel'});
  // contextual nudges for the specialist hire categories — only when the role would help and one is hirable
  const _hasRole=r=>(state.staff||[]).some(s=>roleOf(s.id)===r), _canHire=r=>availablePool().some(p=>roleOf(p.id)===r);
  if(!_hasRole('sci') && _canHire('sci') && (state.activeResearch||RESEARCH.some(r=>!state.research[r.id]&&reqsMet(r)))) rec.push({label:'Hire a scientist', done:false, tab:'personnel'});
  if(!_hasRole('controller') && _canHire('controller') && no && no.mission && (no.mission.crew||0)>0) rec.push({label:'Hire a flight director', done:false, tab:'personnel'});
  if(!_hasRole('exec') && _canHire('exec') && typeof runwayMonths==='function' && runwayMonths()<18) rec.push({label:'Hire an executive', done:false, tab:'personnel'});
  if(!state.activeResearch && RESEARCH.some(r=>!state.research[r.id]&&reqsMet(r))) rec.push({label:'Start a research project', done:false, tab:'rnd'});
  for(const def of FACILITY_DEFS){ if(!facilityBuilt(def.id) && canFound(def.id).ok){ rec.push({label:`Found ${def.name}`, done:false, tab:'infra'}); break; } }
  if(rec.length) groups.push({title:'Recommended', items:rec.slice(0,3)});
  const HEAD=['first_sat','crew_orbit','luna_landing','mars_orbit','jupiter_orbit'];
  const lt=HEAD.map(id=>{ const m=MISSIONS.find(x=>x.id===id); return m?{label:m.name, done:!!state.completed[id]}:null; }).filter(Boolean);
  if(lt.length) groups.push({title:'Long-term', items:lt});
  const recent=Object.keys(state.history||{}).sort((a,b)=>state.history[b]-state.history[a]).slice(0,3)
    .map(id=>{ const m=MISSIONS.find(x=>x.id===id); return m?{label:`${m.name} (${state.history[id]})`, done:true}:null; }).filter(Boolean);
  if(recent.length) groups.push({title:'Completed', items:recent});
  return groups;
}
// red/amber/green operational alerts derived from state
function agencyAlerts(){
  const out=[]; const s=commandSummary();
  if(state.money<1.5) out.push({level:'bad', msg:`Capital low — ${fM(state.money)}`, tab:'missions'});
  if(!state.activeResearch && RESEARCH.some(r=>!state.research[r.id]&&reqsMet(r))) out.push({level:'warn', msg:'No active research', tab:'rnd'});
  if(publicSupport()<25) out.push({level:'warn', msg:`Public support low (${Math.round(publicSupport())}%)`, tab:'command'});
  const lowMorale=(state.staff||[]).filter(x=>(x.morale||50)<35).length;
  if(lowMorale) out.push({level:'warn', msg:`${lowMorale} staff with low morale`, tab:'personnel'});
  const m=curMission(); if(m && bayBuildDelta(m)>0) out.push({level:'warn', msg:`Build over bay capacity (+${bayBuildDelta(m)} mo)`, tab:'production'});
  for(const fid in (state.facilities||{})){ if(facilityBuilt(fid)){ const pr=facilityProduction(facilityById(fid), facilityState(fid)); if(pr.fuel>0){ out.push({level:'ok', msg:`${facilityById(fid).name} producing fuel`, tab:'infra'}); break; } } }
  if(s.net>0) out.push({level:'ok', msg:`Positive cashflow (+${fM(s.net)}/mo)`, tab:'command'});
  return out.slice(0,6);
}
// this-month operations summary from the ledger + lifetime stats
function ccOpsSummary(){
  const lm=state.lastMonth||{revenue:0,expenses:0,net:0,flights:0};
  const s=commandSummary();
  return {revenue:lm.revenue||0, expenses:lm.expenses||0, net:lm.net||0, flights:lm.flights||0,
          lifetimeFlights:state.flights, successRate:s.successRate, monthlyNet:s.net};
}

/* ---------- Finances: detailed current/past/future cash-flow pop-out ----------
   Reuses the exact same recurring-flow functions commandSummary()/state.lastMonth already call
   (totalFacilityIncome/govMonthlyFunding/passiveMonthlyIncome/diff().overhead/econOverheadAdd/
   productionUpkeep/empireOpex/loanInterest/partnershipUpkeep/monthlyPayroll) — just itemized
   instead of pre-summed, so nothing here can drift out of sync with the numbers shown elsewhere. */
function financesBreakdown(){
  const revenueItems=[
    {label:'Facility income', amount:totalFacilityIncome()},
    {label:'Belt royalty', amount:state.pgmRoyalty>0?state.pgmRoyalty:0},
    {label:'Government funding', amount:govMonthlyFunding()},
    {label:'Passive contracts', amount:passiveMonthlyIncome()},
    {label:'Outpost tenants', amount:round2(leaseIncome())},
  ].filter(x=>x.amount>0.001);
  const divisionCost=expandedDivisionOpex(), otherEmpireCost=round2(Math.max(0,empireOpex()-divisionCost));
  const expenseItems=[
    {label:'Base overhead', amount:round2(diff().overhead*eraCostMult())}, /* the same era cost growth liveRecurringEconomy() charges */
    {label:'Market/event surcharge', amount:Math.max(0,econOverheadAdd())},
    {label:'Production upkeep', amount:productionUpkeep()},
    {label:'Sites, depot and stored rockets', amount:otherEmpireCost},
    {label:`Expanded research divisions · ${capitalizedDivisionCount()} × ${fM(EMPIRE_DIV_OPEX)}`, amount:divisionCost},
    {label:'Loan repayments', amount:loanInterest()},
    {label:'Research partnerships', amount:partnershipUpkeep()},
    {label:'Rescue Service', amount:rescueUpkeepNow()},
    {label:'Rescue Service work', amount:rescueWorkNow()},
    {label:'Tracking stations', amount:trackingUpkeep()},
    {label:'Payroll', amount:monthlyPayroll()},
    {label:'Listening', amount:quietCost()},
  ].filter(x=>x.amount>0.001);
  const revenue=round2(revenueItems.reduce((a,x)=>a+x.amount,0));
  const expenses=round2(expenseItems.reduce((a,x)=>a+x.amount,0));
  return {revenueItems, expenseItems, revenue, expenses, net:round2(revenue-expenses)};
}
// Linear projection at the current recurring net rate, plus the known upcoming one-time deltas
// already sitting in state (a mandate bonus on the way, a passive contract about to lapse, a
// special contract still open) — not a full future simulator, just what's already knowable.
function financeProjections(){
  const net=commandSummary().net;
  const horizon = net>=0
    ? [6,12].map(mo=>({label:`In ${mo} months at this rate`, amount:round2(state.money+net*mo)}))
    : (()=>{ const rw=runwayMonths(); return [{label:'Runway at current burn', text: isFinite(rw)?`~${Math.max(1,Math.round(rw))} mo`:'—'}]; })();
  const upcoming=[];
  const md=state.mandate;
  if(md && md.accepted) upcoming.push(`+${fM(md.bonus)} mandate bonus due by ${dateOfAbs(md.deadlineAbs)}`);
  (state.passiveContracts||[]).forEach(cn=>{ if(cn.monthsLeft<=3){ const d=passiveDef(cn.id);
    upcoming.push(`−${fM(cn.income)}/mo lapses in ${fmtTimeLeft(cn.monthsLeft)} — ${d?passiveContractDisplay(d).name:cn.id} expires`); } });
  const sc=state.specialContract;
  if(sc) upcoming.push(`+${fM(sc.bonus)} special contract if flown within ${fmtTimeLeft(sc.deadlineAbs-absMonth())}`);
  return {net, horizon, upcoming};
}
// era band + claimed-first markers for the bottom timeline
function ccTimeline(){
  const minYear=ERAS[0].from;
  const maxYear=Math.max(2100, state.year);
  const span=Math.max(1, maxYear-minYear);
  const pos=y=>clampA(Math.round((y-minYear)/span*100),0,100);
  const eras=ERAS.map(e=>({name:e.name, from:e.from, to:Math.min(e.to, maxYear), pos:pos(e.from)}));
  const markers=[];
  // player firsts (recorded years)
  for(const id in (state.history||{})){ const mm=MISSIONS.find(x=>x.id===id); if(mm) markers.push({year:state.history[id], label:mm.name, who:'you', pos:pos(state.history[id])}); }
  // rival firsts that have fired
  for(const r of RIVALS){ for(const f of r.firsts){ if(state.rivalFired[r.id+'|'+f.name]) markers.push({year:rivalClaimYear(r,f), label:f.name, who:'rival', flag:r.flag, pos:pos(rivalClaimYear(r,f))}); } }
  // CE1(c): live projection — each rival's PENDING goal at its currently-projected year
  for(const r of RIVALS){ const pj=rivalProjectedYear(r); if(pj && pj.year>=state.year && pj.year<=maxYear) markers.push({year:pj.year, label:pj.goal.name+' (projected)', who:'rival', proj:true, flag:r.flag, pos:pos(pj.year)}); }
  markers.sort((a,b)=>a.year-b.year);
  return {minYear, maxYear, curYear:state.year, curPos:pos(state.year), eras, markers};
}
// recent newsworthy log lines for the right panel
function ccNews(n){ return (state.log||[]).filter(l=>['rival','ok','bad','note'].includes(l.kind)).slice(0, n||7); }

/* ---------- Cape building status glyphs ----------
   Each building on the Cape shows a small state dot so the home screen reads at a glance:
   red = needs you now · amber = working/in progress · green = healthy · grey = idle/nothing.
   Pure functions of live state — no side effects, safe to call every render. */
function buildingGlyph(key){
  // returns {state:'attention'|'active'|'ok'|'idle', label:'…'}
  const ar=state.activeResearch, m=curMission();
  switch(key){
    case 'pad': {
      if(!m) return {state:'idle', label:'No mission selected'};
      try{ const v=computeVehicle(); const chk=canLaunch(v,m,m.profile?simulateMission(m):null);
        if(!chk.ok) return {state:'attention', label:'Design can\'t fly the selected mission'}; }catch(e){}
      return {state:'active', label:'Mission ready to build & fly'};
    }
    case 'rnd':
      if(ar) return {state:'active', label:'Researching · '+fmtTimeLeft(ar.monthsLeft)};
      { const afford=RESEARCH.some(r=>!state.research[r.id] && reqsMet(r) && state.money>=r.cost);
        return afford?{state:'attention', label:'Lab idle — research available'}:{state:'idle', label:'Lab idle'}; }
    case 'mission': {
      const n=availableContracts();
      const md=state.mandate;
      if(md && !md.accepted) return {state:'attention', label:'Government mandate offered'};
      if(md && md.accepted && md.deadlineAbs-absMonth()<=6) return {state:'attention', label:'Mandate deadline near'};
      return n>0?{state:'active', label:n+' contract'+(n===1?'':'s')+' available'}:{state:'idle', label:'No contracts'};
    }
    case 'prod': {
      const load=cadenceLoad();
      if(padSlotsLeft()<=0 && curMonthPadUsed()>0) return {state:'attention', label:'All launch pads used this month'};
      if(load>0.85) return {state:'active', label:'Build cadence '+Math.round(load*100)+'% of sustainable'};
      return {state:'ok', label:'Pads & foundry nominal'};
    }
    case 'mfg': {
      try{
        const mb=materialCostMult(); if(mb>1.15) return {state:'attention', label:'Raw-material market hot (+'+Math.round((mb-1)*100)+'%)'};
        const dipped=MATERIAL_DEFS.find(d=>isMaterialDip(d.key));
        if(dipped) return {state:'attention', label:dipped.name+' on sale: orders placed now cost less'};
      }catch(e){}
      return {state:'ok', label:'Bays L'+prodLevel('bays')};
    }
    case 'personnel': {
      const crit=(state.staff||[]).filter(s=>s.morale<30).length;
      if(crit>0) return {state:'attention', label:crit+' staff at critical morale'};
      const quietBasic=staffingWarningQuiet()&&uiLayer()==='basic'; // #4: Basic keeps the Cape calm until staffing costs reliability
      const gaps=workforceGaps().filter(g=>!(quietBasic&&g.kind==='understaffed'));
      const under=gaps.filter(g=>g.kind==='understaffed');
      if(under.length) return {state:'attention', label:(departmentDef(under[0].id)||{}).name+' department unstaffed'};
      if(gaps.length) return {state:'attention', label:(departmentDef(gaps[0].id)||{}).name+' has no lead'};
      return (state.staff||[]).length?{state:'ok', label:state.staff.length+' hired'}:{state:'idle', label:'Unstaffed'};
    }
    case 'infra': {
      const exp=(state.passiveContracts||[]).filter(cn=>cn.monthsLeft<=3).length;
      if(exp>0) return {state:'attention', label:exp+' contract'+(exp===1?'':'s')+' expiring'};
      const built=Object.keys(state.facilities||{}).filter(facilityBuilt).length;
      return built?{state:'ok', label:built+' facilit'+(built===1?'y':'ies')+' online'}:{state:'idle', label:'No facilities'};
    }
    case 'track': { const n=worldThings().filter(x=>x.group==='orbit'||x.group==='way').length; return n?{state:'active',label:trackStatus()}:{state:'idle',label:'Nothing up there yet'}; }
    case 'map': {
      if(state.committedWindow && state.committedWindow.abs-absDay()<=45) return {state:'attention', label:'Committed launch window imminent'};
      const infl=(state.activeFlights||[]).length; // in-flight tracking, if present
      return infl>0?{state:'active', label:infl+' mission'+(infl===1?'':'s')+' in flight'}:{state:'idle', label:'Planning surface'};
    }
    case 'rivals': {
      let top=-1; for(const id in (state.rivalThreat||{})) if(state.rivalThreat[id]>top) top=state.rivalThreat[id];
      return top>=0.66?{state:'attention', label:'Rival threat high'}:top>=0.33?{state:'active', label:'Rivals active'}:{state:'ok', label:'Rivals quiet'};
    }
    case 'doctrine':
      return state.doctrine?{state:'ok', label:DOCTRINES[state.doctrine].name}:{state:'attention', label:'No doctrine declared'};
    default: return {state:'ok', label:''};
  }
}
const GLYPH_COLOR={attention:'#e8604c', active:'#e8b64c', ok:'#5fae62', idle:'#5a6672'};

function siteBuildings(){
  const builtFac=Object.keys(state.facilities||{}).filter(facilityBuilt).length;
  const ar=state.activeResearch;
  const m=curMission();
  let topThreat=null, topScore=-1;
  for(const id in (state.rivalThreat||{})){ if(state.rivalThreat[id]>topScore){ topScore=state.rivalThreat[id]; topThreat=id; } }
  const threatTxt=topThreat?rivalThreatLabel(topScore).txt.toLowerCase():'quiet';
  return [
    {key:'pad', icon:'🚀', name:'Launch Pad', tab:'operations', labelDx:-104, // shift label left so it clears the rocket on the pad
     status:capePadStatus(m), planned:false},
    {key:'mission', icon:'📡', name:'Mission Control', tab:'missions', act:"setTab('commercial')",
     status:`${availableContracts()} contract${availableContracts()===1?'':'s'} available`, planned:false},
    {key:'mfg', icon:'🏭', name:'Manufacturing', tab:'production', act:"setTab('production')",
     status:capeBaysStatus(), planned:false},
    {key:'prod', icon:'⚙', name:'Production', tab:'production', act:"setTab('production')",
     status:`Foundry L${prodLevel('foundry')} · Pads L${prodLevel('pads')} (${launchPadCap()}/mo${curMonthPadUsed()>0?`, ${padSlotsLeft()} free`:''}${damagedPadCount()>0?`, ⚠${damagedPadCount()} repairing`:''})`, planned:false},
    {key:'rnd', icon:'⚗', name:'R&D Lab', tab:'rnd',
     status: ar?`${(RESEARCH.find(r=>r.id===ar.id)||{}).name||ar.id} · ${fmtTimeLeft(ar.monthsLeft)}`:'idle', planned:false},
    {key:'personnel', icon:'👥', name:'Personnel', tab:'personnel', act:"setTab('personnel')",
     status: (state.staff||[]).length?`${state.staff.length} hired · ${fM(monthlyPayroll())}/mo`:'unstaffed', planned:false},
    {key:'infra', icon:'▣', name:'Orbital Ops', tab:'infra', act:"setTab('sites')",
     status: builtFac?`${builtFac} facilit${builtFac===1?'y':'ies'} · +${fM(totalFacilityIncome())}/mo`:'no facilities', planned:false},
    {key:'track', icon:'📡', name:'Tracking', tab:'map', act:'openWorld()', status:trackStatus(), planned:false},
    {key:'map', icon:'🪐', name:'Trip Planning', tab:'map', act:'openPlan()', status:'when to leave, and what it costs', planned:false},
    {key:'rivals', icon:'◆', name:'Rivals', tab:'rivals', act:"setTab('rivals')", status:`threat: ${threatTxt}`, planned:false},
    {key:'doctrine', icon: state.doctrine?DOCTRINES[state.doctrine].icon:'⚑', name:'Doctrine', act:"setTab('doctrine')",
     status: state.doctrine?DOCTRINES[state.doctrine].name:'undeclared — pick an identity', planned:false},
  ];
}
// #18 (scene): each building's footprint on the Cape panorama as percent coords (0–100).
// Shared by the canvas painter and the DOM hotspot overlay so they stay aligned.
function ccHotspots(){ const L=isoLayout(); return siteBuildings().map(b=>Object.assign({}, b, (L[b.key]&&L[b.key].rect)||null)).filter(b=>b&&b.w>0); }
function drawDish(ctx,cx,cy,rad,ang){ ctx.save(); ctx.translate(cx,cy); ctx.rotate(ang);
  ctx.fillStyle='#2b3942'; ctx.beginPath(); ctx.ellipse(0,0,rad,rad*0.66,0,Math.PI*0.1,Math.PI*1.9); ctx.fill();
  ctx.strokeStyle='#485a66'; ctx.lineWidth=1; ctx.stroke();
  ctx.strokeStyle='#6b7c88'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(rad*0.5,-rad*0.4); ctx.stroke(); ctx.restore(); }
// #18 slice 6: the Space Center grows with company scale (pure — headless-testable)
function siteScale(){
  const fb=id=>{ try{ return facilityBuilt(id); }catch(e){ return false; } };
  const era=eraIndex(currentEra());
  return { pads:prodLevel('pads'), vab:prodLevel('bays'), foundry:prodLevel('foundry'),
    era, dishes:2+Math.min(3,era), leoOps:fb('leo_station'), lunarOps:fb('lunar_base'), marsOps:fb('mars_base'),
    flights:state.flights||0 };
}
/* ===================== Isometric Cape scene (Part 2) ===================== */
const ISO_TW=120, ISO_TH=60; // tile screen size
// #18 slice A: grid coords laid out so all 9 buildings PLUS max-growth items (4 extra pads, 3 ops
// facilities) have non-overlapping footprints AND non-overlapping clickable hotspot rects. Grouped:
// assembly/industrial back row (rnd·mfg·prod), admin/command mid (personnel·mission·infra),
// dome + launch pad front, rivals isolated far-right. (fw/fd/h/type/tint unchanged — coords only.)
const ISO_BUILDINGS=[
  {key:'rivals',    gx:6.7, gy:0.4, fw:1.0, fd:1.0, h:52, type:'rivalpad'},
  {key:'mfg',       gx:3.2, gy:0.6, fw:1.9, fd:1.5, h:142, type:'vab',     tint:'#b9c0c6'},
  {key:'rnd',       gx:0.9, gy:0.2, fw:1.2, fd:0.9, h:54, type:'lab',      tint:'#3a4650'},
  {key:'prod',      gx:5.15, gy:0.55, fw:1.6, fd:1.0, h:36, type:'prod',     tint:'#5a626a'},
  {key:'personnel', gx:0.4, gy:1.9, fw:1.0, fd:1.3, h:46, type:'admin',    tint:'#aab2b8'},
  {key:'mission',   gx:2.4, gy:2.4, fw:1.1, fd:1.1, h:70, type:'control',  tint:'#2c3640'},
  {key:'track',     gx:4.1, gy:3.1, fw:1.2, fd:1.2, h:24, type:'dishes'}, /* OV-W2: the big dishes are the way to the world map */
  {key:'infra',     gx:2.85, gy:3.95, fw:1.1, fd:0.9, h:44, type:'lab',      tint:'#46525c'},
  {key:'map',       gx:1.6, gy:3.7, fw:1.0, fd:1.0, h:48, type:'dome'},
  {key:'pad',       gx:6.2, gy:3.4, fw:1.3, fd:1.3, h:155, type:'pad'},
];
// User-directed era-tied variety (2026-07-11): the Command Center space-center scene reused the
// same building colors/pad materials/gantry every game, every era. Reuses eraVisualKey() (the same
// grouping the DOM-chrome era pass uses) so the two visual identities age up together. 'spacex' has
// no entry here deliberately — the EXISTING colors already read as the modern default, so that era
// is zero-risk (falls through to the unchanged values via the || chains below).
const ERA_BUILDING_TINT={
  apollo:    {vab:'#c9c2b0', lab:'#4a4438', admin:'#d6cdb8', prod:'#8a8272', control:'#3a3428'},
  '80s':     {vab:'#a8b0b8', lab:'#2e3a44', admin:'#9aa4ac', prod:'#4a545c', control:'#22303a'},
  '90s2000s':{vab:'#c4d0dc', lab:'#3a4a5c', admin:'#b8c4d0', prod:'#5a6a7c', control:'#2a3a4c'},
};
function eraBuildingTint(type){
  // Command Center blue is the shared visual language across every campaign era.
  const blue={vab:'#315b7c',lab:'#183b59',admin:'#477898',prod:'#244a68',control:'#0f304d'};
  return blue[type];
}
// Pad concrete + gantry lattice: Apollo's white-steel umbilical tower, the Shuttle era's signature
// rust-orange Fixed Service Structure (todays's default gantry color, unchanged for 80s/spacex), a
// cleaner light-gray 90s/2000s tower.
const ERA_PAD_STYLE={
  apollo:    {concrete:'#3a3a38', gantry:'#c8c8c0', gantryBeam:'rgba(200,200,190,0.4)'},
  '90s2000s':{concrete:'#2e3238', gantry:'#a8b0b8', gantryBeam:'rgba(180,190,200,0.4)'},
};
function eraPadStyle(){ return {concrete:'#1b4668', gantry:'#79b8dc', gantryBeam:'rgba(121,184,220,0.42)'}; }
const ISO_SPREAD=1.7; // gap multiplier between cells (buildings keep their size, just spread apart)
function isoOrigin(){ return {ox:CAPE_W*0.36, oy:CAPE_H*0.13}; }
function isoX(gx,gy){ const o=isoOrigin(); return o.ox+(gx-gy)*ISO_TW/2*ISO_SPREAD; }
function isoY(gx,gy){ const o=isoOrigin(); return o.oy+(gx+gy)*ISO_TH/2*ISO_SPREAD; }
function isoVAB_h(){ return 130*(1+Math.min(0.6,(prodLevel('bays')-1)*0.15)); } // VAB grows with bays
function isoLayout(){
  const out={};
  for(const b of ISO_BUILDINGS){
    const sx=isoX(b.gx,b.gy), sy=isoY(b.gx,b.gy);
    const h=(b.key==='mfg')?isoVAB_h():b.h;
    const halfW=(b.fw+b.fd)*ISO_TW/4+8, topY=sy-h-(b.fw+b.fd)*ISO_TH/4, botY=sy+(b.fw+b.fd)*ISO_TH/4+4;
    out[b.key]={sx,sy,h,def:b, rect:{x:(sx-halfW)/CAPE_W*100, y:topY/CAPE_H*100, w:(2*halfW)/CAPE_W*100, h:(botY-topY)/CAPE_H*100}};
  }
  return out;
}
function isoQuad(ctx, pts, fill, stroke){ ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); if(fill){ctx.fillStyle=fill;ctx.fill();} if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=0.7;ctx.stroke();} }
const ISO_AV=2.85; // avenue grid-row (shared by the road painter and the vehicle router so traffic stays on the tarmac)
// position along a polyline of grid waypoints at param p∈[0,1]; returns grid pos + travel direction
function gridPath(wps,p){
  let total=0; const segs=[];
  for(let i=0;i<wps.length-1;i++){ const a=wps[i],b=wps[i+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1e-6; segs.push({a,dx,dy,len}); total+=len; }
  let d=p*total;
  for(let i=0;i<segs.length;i++){ const s=segs[i]; if(d<=s.len||i===segs.length-1){ const f=Math.max(0,Math.min(1,d/s.len)); return {gx:s.a[0]+s.dx*f, gy:s.a[1]+s.dy*f, dgx:s.dx, dgy:s.dy}; } d-=s.len; }
  const e=wps[wps.length-1]; return {gx:e[0],gy:e[1],dgx:0,dgy:0};
}
function pingpong(t,speed,phase){ const u=((t*speed+(phase||0))%2+2)%2; return u>1?2-u:u; } // 0→1→0 triangle, no teleport-jump
// Crawlerway waypoints (grid space) — detours east of Orbital Ops (infra) so the crawler never clips the building.
// Shared by the road painter and the crawler so the tarmac and the tracks always agree.
function crawlerRouteGrid(){
  const mfg=ISO_BUILDINGS.find(b=>b.key==='mfg'), pad=ISO_BUILDINGS.find(b=>b.key==='pad');
  const bx=pad.gx+0.35; // bypass lane to the east of Orbital Ops
  return [[mfg.gx,mfg.gy],[bx,mfg.gy+0.45],[bx,pad.gy-0.5],[pad.gx,pad.gy]];
}
// a small standing ground-crew figure with a soft shadow
function isoPerson(ctx,x,y,col){ ctx.fillStyle='rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x,y+1.5,2.6,1.1,0,0,7); ctx.fill(); ctx.strokeStyle=col; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-4); ctx.stroke(); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,y-5.4,1.5,0,7); ctx.fill(); }
// shaded iso box centred at ground (sx,sy), footprint fw×fd tiles, height h px
function isoBox(ctx,sx,sy,fw,fd,h,base){
  const ex=ISO_TW/2, ey=ISO_TH/2, a=fw/2, b=fd/2;
  const Cb=[sx -a*ex +b*ex, sy -a*ey -b*ey]; // back
  const Cr=[sx +a*ex +b*ex, sy +a*ey -b*ey]; // right
  const Cf=[sx +a*ex -b*ex, sy +a*ey +b*ey]; // front
  const Cl=[sx -a*ex -b*ex, sy -a*ey +b*ey]; // left
  const up=p=>[p[0],p[1]-h];
  isoQuad(ctx,[Cl,Cf,up(Cf),up(Cl)], shade(base,-0.35), 'rgba(0,0,0,0.3)'); // left face (dark)
  isoQuad(ctx,[Cf,Cr,up(Cr),up(Cf)], shade(base,-0.12), 'rgba(0,0,0,0.25)'); // right face
  isoQuad(ctx,[up(Cb),up(Cr),up(Cf),up(Cl)], shade(base,0.18), 'rgba(255,255,255,0.12)'); // top (light)
  return {Cb,Cr,Cf,Cl,up};
}
function isoWindows(ctx,p0,p1,h,rows,cols,col){ // grid of lit windows on a face (p0→p1 bottom edge)
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
    const fx=(c+0.5)/cols, fy=(r+0.6)/rows;
    const x=p0[0]+(p1[0]-p0[0])*fx, y=p0[1]+(p1[1]-p0[1])*fx - h*fy;
    const lit=0.3+0.5*Math.abs(Math.sin(r*3+c*7));
    ctx.fillStyle=`rgba(${col},${lit.toFixed(2)})`; ctx.fillRect(x-1.4,y-1.4,2.8,2.8);
  }
}
function drawIsoBuilding(ctx,L,t){
  if(!L) return; const b=L.def, sx=L.sx, sy=L.sy, h=L.h;
  if(b.type==='pad'){ drawIsoPad(ctx,sx,sy,b,t); return; }
  if(b.type==='dishes'){ drawIsoDishes(ctx,sx,sy,b,t); return; }
  if(b.type==='dome'){ drawIsoDome(ctx,sx,sy,b,t); return; }
  if(b.type==='rivalpad'){ ctx.globalAlpha=0.7; drawIsoPad(ctx,sx,sy,b,t,true); ctx.globalAlpha=1; return; }
  const palette=eraBuildingTint(b.type)||b.tint||{vab:'#2b3a44', lab:'#26323a', admin:'#2a3540', prod:'#222e36', control:'#243038'}[b.type]||'#283139';
  const box=isoBox(ctx,sx,sy,b.fw,b.fd,h,palette);
  // windows on the two visible faces
  isoWindows(ctx,box.Cl,box.Cf,h, Math.max(2,Math.round(h/22)), 3, b.type==='control'?'88,196,122':(b.type==='lab'?'79,209,217':'245,166,35'));
  isoWindows(ctx,box.Cf,box.Cr,h, Math.max(2,Math.round(h/22)), 3, '245,166,35');
  isoGreebles(ctx,box,h,b.key);
  const top=box.up([sx,sy]);
  if(b.type==='vab'){ // VAB: tall bay doors on the front-right face + roof ridge + beacon
    for(let d=-1;d<=1;d++){ const fx=0.5+d*0.27; const px=box.Cf[0]+(box.Cr[0]-box.Cf[0])*fx, py=box.Cf[1]+(box.Cr[1]-box.Cf[1])*fx, dh=h*0.55; ctx.fillStyle='#0e151b'; ctx.fillRect(px-4,py-dh,8,dh); ctx.strokeStyle=themeRgba('ignite',0.35); ctx.lineWidth=0.6; ctx.strokeRect(px-4,py-dh,8,dh); }
    isoQuad(ctx,[box.up(box.Cb),box.up(box.Cr),box.up(box.Cf),box.up(box.Cl)], shade('#2b3a44',0.30), 'rgba(255,255,255,0.1)'); // bright roof ridge
    ctx.fillStyle=`rgba(255,70,50,${0.4+0.6*(Math.sin(t*3)>0?1:0.3)})`; ctx.beginPath(); ctx.arc(top[0],top[1]-4,3,0,7); ctx.fill();
    // manufacturing exhaust stack + darker, sootier smoke (reads heavier than the light pad smoke)
    const bkT=box.up(box.Cb), stkX=bkT[0]+15, stkBot=bkT[1]+9, stkTop=stkBot-22;
    ctx.fillStyle='#363c42'; ctx.fillRect(stkX-2.4, stkTop, 4.8, stkBot-stkTop);
    ctx.fillStyle='#2a2f34'; ctx.fillRect(stkX-2.9, stkTop-2, 5.8, 2.4); // stack cap
    drawIsoSmoke(ctx, stkX, stkTop-2, t, 5, 1.05, '74,70,64', 0.34);
    // flag + agency wordmark band on the front-right face (à la the real VAB)
    const fA=box.Cf, fB=box.Cr, ufx=0.16, flx=fA[0]+(fB[0]-fA[0])*ufx, fly=fA[1]+(fB[1]-fA[1])*ufx, fyT=fly-h*0.78;
    ctx.fillStyle='#c43b32'; for(let s=0;s<7;s+=2) ctx.fillRect(flx-8, fyT+s*1.4, 16, 1.4);
    ctx.fillStyle='#e8edf1'; for(let s=1;s<7;s+=2) ctx.fillRect(flx-8, fyT+s*1.4, 16, 1.4);
    ctx.fillStyle='#28508c'; ctx.fillRect(flx-8, fyT, 7, 4.2);
    const bx=fA[0]+(fB[0]-fA[0])*0.55, by=fA[1]+(fB[1]-fA[1])*0.55; ctx.fillStyle='rgba(232,237,241,0.85)'; ctx.fillRect(bx-12, by-h*0.5, 24, 7); ctx.fillStyle='#3a5a9c'; ctx.fillRect(bx-10, by-h*0.5+1.5, 20, 4);
    isoScaffold(ctx, box.Cl[0]-10, box.Cl[1]+2, h*0.66); // scaffolding beside the VAB
  } else if(b.type==='control'){
    ctx.strokeStyle='#8794a0'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(top[0],top[1]); ctx.lineTo(top[0],top[1]-22); ctx.stroke();
    drawDish(ctx, top[0]+11, top[1]-1, 11, -0.7+0.15*Math.sin(t*0.5)); // rooftop radar
    const bl=(Math.sin(t*4)>0)?1:0.3; ctx.fillStyle=`rgba(255,70,50,${0.4+0.6*bl})`; ctx.beginPath(); ctx.arc(top[0],top[1]-22,2.6,0,7); ctx.fill();
  } else if(b.type==='prod'){ // sawtooth factory roof + a large roll-up bay door
    const lT=box.up(box.Cl), rT=box.up(box.Cr); for(let s=0;s<3;s++){ const fx=0.18+s*0.3; const ax=lT[0]+(rT[0]-lT[0])*fx, ay=lT[1]+(rT[1]-lT[1])*fx; ctx.fillStyle=shade(palette,0.14); ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(ax+11,ay-9); ctx.lineTo(ax+16,ay-3); ctx.closePath(); ctx.fill(); }
    const dfx=0.5, dx=box.Cf[0]+(box.Cr[0]-box.Cf[0])*dfx, dy=box.Cf[1]+(box.Cr[1]-box.Cf[1])*dfx, dh=h*0.7, dw=18; ctx.fillStyle='#10171c'; ctx.fillRect(dx-dw/2,dy-dh,dw,dh); ctx.strokeStyle='rgba(180,186,194,0.3)'; ctx.lineWidth=0.6; for(let s=1;s<5;s++){ ctx.beginPath(); ctx.moveTo(dx-dw/2,dy-dh*s/5); ctx.lineTo(dx+dw/2,dy-dh*s/5); ctx.stroke(); }
    isoScaffold(ctx, box.Cr[0]+8, box.Cr[1]+2, h*0.8);
  } else if(b.type==='lab'){ ctx.fillStyle='#3a464e'; ctx.fillRect(top[0]-8,top[1]-6,5,6); ctx.fillRect(top[0]+4,top[1]-5,5,5); // roof vents
  } else if(b.type==='admin'){ ctx.fillStyle='#3a464e'; isoQuad(ctx,[[box.Cf[0]-11,box.Cf[1]],[box.Cf[0]+11,box.Cf[1]],[box.Cf[0]+8,box.Cf[1]-7],[box.Cf[0]-8,box.Cf[1]-7]],'#3a464e'); } // entrance canopy
}
// A spherical cryogenic propellant tank on a support skirt (returns its geometry so pipes can attach).
function isoCryoTank(ctx,x,baseY,r,col,frost,t){
  ctx.fillStyle='rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(x,baseY+1.5,r*1.05,r*0.4,0,0,7); ctx.fill(); // ground shadow
  ctx.fillStyle='#3a4047'; ctx.beginPath(); ctx.moveTo(x-r*0.72,baseY); ctx.lineTo(x-r*0.52,baseY-r*0.62); ctx.lineTo(x+r*0.52,baseY-r*0.62); ctx.lineTo(x+r*0.72,baseY); ctx.closePath(); ctx.fill(); // skirt
  const cyc=baseY-r*0.62-r*0.92; // sphere centre
  const g=ctx.createRadialGradient(x-r*0.4,cyc-r*0.4,r*0.2, x,cyc,r*1.15);
  g.addColorStop(0,shade(col,0.42)); g.addColorStop(1,shade(col,-0.32));
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,cyc,r,0,7); ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.28)'; ctx.lineWidth=1; ctx.stroke();
  if(frost){ ctx.fillStyle=`rgba(190,222,245,${(0.22+0.06*Math.abs(Math.sin(t))).toFixed(3)})`; ctx.beginPath(); ctx.arc(x,cyc,r*0.95,0.25,Math.PI-0.25); ctx.fill(); } // cryo frost on the underside
  return {x, baseY, cyc, top:cyc-r};
}
function drawIsoPad(ctx,sx,sy,b,t,rival){
  const ex=ISO_TW/2, ey=ISO_TH/2, a=b.fw/2, bb=b.fd/2;
  const padStyle=rival?null:eraPadStyle();
  // concrete pad diamond
  isoQuad(ctx,[[sx-a*ex+bb*ex,sy-a*ey-bb*ey],[sx+a*ex+bb*ex,sy+a*ey-bb*ey],[sx+a*ex-bb*ex,sy+a*ey+bb*ey],[sx-a*ex-bb*ex,sy-a*ey+bb*ey]], rival?'#2a2622':(padStyle?padStyle.concrete:'#2a2e33'), 'rgba(0,0,0,0.4)');
  // lattice gantry (vertical) to one side
  const gx=sx+ex*0.5, gTop=sy-(rival?b.h:b.h), gBot=sy;
  ctx.strokeStyle=rival?'#5a4a44':(padStyle?padStyle.gantry:'#8a6038'); ctx.lineWidth=2; ctx.strokeRect(gx-6, gTop, 12, gBot-gTop);
  ctx.strokeStyle=padStyle&&!rival?padStyle.gantryBeam:'rgba(180,120,70,0.4)'; ctx.lineWidth=1; for(let yy=gTop;yy<gBot;yy+=12){ ctx.beginPath(); ctx.moveTo(gx-6,yy); ctx.lineTo(gx+6,yy+12); ctx.moveTo(gx+6,yy); ctx.lineTo(gx-6,yy+12); ctx.stroke(); }
  const bl=(Math.sin(t*4)>0)?1:0.2; ctx.fillStyle=`rgba(255,60,40,${0.4+0.6*bl})`; ctx.beginPath(); ctx.arc(gx+6,gTop,3,0,7); ctx.fill();
  if(rival){ ctx.fillStyle='#c2b8b2'; ctx.fillRect(sx-1.5,sy-b.h*0.7,3,b.h*0.7); return; }
  // Propellant farm: spherical LOX (oxygen) + RP-1 (fuel) tanks on the open grass to the screen-LEFT of
  // the pad (clear of the gantry on the right and the crawlerway to the east), with feed pipes to the
  // gantry base. Kept short and off to the side so they never occlude the rocket, gantry, or any road.
  const tA=isoCryoTank(ctx, sx-58, sy+10, 9,   '#e8eef4', true,  t);  // LOX / oxygen — white, frosted
  const tB=isoCryoTank(ctx, sx-78, sy+19, 7.5, '#d9cdb0', false, t);  // RP-1 / fuel — tan
  ctx.lineCap='round';
  ctx.strokeStyle='#5f666d'; ctx.lineWidth=2.6;
  [tA,tB].forEach(tk=>{ ctx.beginPath(); ctx.moveTo(tk.x, tk.baseY); ctx.lineTo((tk.x+gx)/2, tk.baseY+2); ctx.lineTo(gx, sy); ctx.stroke(); });
  ctx.strokeStyle='rgba(175,185,195,0.4)'; ctx.lineWidth=0.9;
  [tA,tB].forEach(tk=>{ ctx.beginPath(); ctx.moveTo(tk.x, tk.baseY-1); ctx.lineTo((tk.x+gx)/2, tk.baseY+1); ctx.lineTo(gx, sy-1); ctx.stroke(); });
  ctx.lineCap='butt';
  // liftoff lead-in: during the transient sequence the rocket rises off the pad with a bright
  // ground plume + exhaust column (reusing drawIsoSmoke). rise is driven by playLiftoff's clock.
  const rise=_liftoff?_liftoff.rise:0, loInt=_liftoff?_liftoff.intensity:0;
  if(_liftoff){
    const baseX=sx-ex*0.35, baseY=sy+2, rocketY=baseY-rise;
    ctx.save();
    // billowing ground cloud spreading from the pad base
    for(let i=0;i<5;i++){ drawIsoSmoke(ctx, baseX+(i-2)*11, baseY, t, i*1.7+0.3, 1.7+loInt*1.3, '244,238,228', 0.5*loInt); }
    // exhaust column trailing up from the pad to the rising rocket
    for(let i=0;i<4;i++){ const p=i/4; drawIsoSmoke(ctx, baseX+Math.sin(t*3+i)*3, baseY-rise*p, t, 4+i, 1.0+loInt*0.8, '228,222,212', 0.4*loInt*(1-p*0.6)); }
    // engine flame just below the rising rocket's tail
    if(rise>2){ const fy=rocketY+8, g=ctx.createRadialGradient(baseX,fy,1,baseX,fy,14);
      g.addColorStop(0,`rgba(255,242,205,${0.9*loInt})`); g.addColorStop(0.4,`rgba(255,150,60,${0.7*loInt})`); g.addColorStop(1,'rgba(255,90,30,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(baseX,fy+4,5,11,0,0,7); ctx.fill(); }
    ctx.restore();
  }
  // the finished rocket, if there is one, at one fixed scale: a first rocket is dwarfed by the gantry and later ones tower past it
  capePadRocket2D(ctx, sx-ex*0.35, sy+2-rise, b.h*1.18, ISO_TW*0.46);
}
function drawIsoDishes(ctx,sx,sy,b,t){
  isoBox(ctx,sx,sy,b.fw,b.fd,b.h,'#1f2933');
  const n=Math.max(2, 2+Math.min(3, (function(){try{return eraIndex(currentEra());}catch(e){return 0;}})()));
  for(let i=0;i<n;i++){ const cx=sx+ISO_TW*0.12+i*(ISO_TW*0.55/Math.max(1,n-1)), cy=sy-b.h-6; ctx.strokeStyle='#3a4a55'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx,sy-b.h+4); ctx.stroke(); drawDish(ctx,cx,cy,18,-0.9+0.18*Math.sin(t*0.6+i)); }
}
function drawIsoDome(ctx,sx,sy,b,t){
  isoBox(ctx,sx,sy,b.fw,b.fd,b.h*0.4,'#1c2730');
  const cy=sy-b.h*0.4, rw=ISO_TW*0.34;
  ctx.fillStyle='#243440'; ctx.beginPath(); ctx.ellipse(sx,cy,rw,rw*0.6,0,Math.PI,0); ctx.fill();
  ctx.strokeStyle='#3c4e5a'; ctx.lineWidth=1; ctx.beginPath(); ctx.ellipse(sx,cy,rw,rw*0.6,0,Math.PI,0); ctx.stroke();
  ctx.fillStyle=`rgba(245,197,66,${0.5+0.5*Math.abs(Math.sin(t*1.5))})`; ctx.beginPath(); ctx.arc(sx,cy-rw*0.5,2,0,7); ctx.fill();
}
function isoDiamond(ctx,g0x,g0y,g1x,g1y){ const p=[[g0x,g0y],[g1x,g0y],[g1x,g1y],[g0x,g1y]].map(c=>[isoX(c[0],c[1]),isoY(c[0],c[1])]); ctx.beginPath(); p.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); }
// ---- Phase B realism: shadows, roads, vehicles, boat, props ----
function isoShadow(ctx,sx,sy,fw,fd){ const ex=ISO_TW/2,ey=ISO_TH/2,a=fw*0.6,b=fd*0.6,ox=-7,oy=4;
  isoQuad(ctx,[[sx+ox-a*ex+b*ex,sy+oy-a*ey-b*ey],[sx+ox+a*ex+b*ex,sy+oy+a*ey-b*ey],[sx+ox+a*ex-b*ex,sy+oy+a*ey+b*ey],[sx+ox-a*ex-b*ex,sy+oy-a*ey+b*ey]],'rgba(0,0,0,0.22)'); }
function roadSeg(ctx,ax,ay,bx,by,w,col){ ctx.strokeStyle=col; ctx.lineWidth=w; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.stroke(); ctx.lineCap='butt'; }
// rooftop units, antenna, and facade ribs (deterministic per building)
function isoGreebles(ctx,box,h,key){
  const rnd=mulberry(hashStr(key||'x'));
  const A=box.up(box.Cb), B=box.up(box.Cr), Cc=box.up(box.Cf), D=box.up(box.Cl);
  const onTop=(u,v)=>{ const p1=[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u], p2=[D[0]+(Cc[0]-D[0])*u,D[1]+(Cc[1]-D[1])*u]; return [p1[0]+(p2[0]-p1[0])*v, p1[1]+(p2[1]-p1[1])*v]; };
  // rooftop AC/vent stacks drawn as tiny isometric diamonds so they sit on the surface
  const n=1+Math.floor(rnd()*3);
  for(let i=0;i<n;i++){
    const p=onTop(0.2+rnd()*0.6, 0.2+rnd()*0.6), s=2.5+rnd()*2.5;
    isoQuad(ctx,[[p[0]-s,p[1]],[p[0],p[1]+s*0.5],[p[0],p[1]+s*0.5-s],[p[0]-s,p[1]-s]],'#2e3a42',null);
    isoQuad(ctx,[[p[0],p[1]+s*0.5],[p[0]+s,p[1]],[p[0]+s,p[1]-s],[p[0],p[1]+s*0.5-s]],'#374650',null);
    isoQuad(ctx,[[p[0]-s,p[1]-s],[p[0],p[1]+s*0.5-s],[p[0]+s,p[1]-s],[p[0],p[1]-s*1.5]],'#4a5860',null);
  }
  // antenna array (1–3 masts)
  const masts=1+Math.floor(rnd()*3);
  for(let m=0;m<masts;m++){ const ap=onTop(0.35+rnd()*0.3, 0.35+rnd()*0.3), mh=10+rnd()*14; ctx.strokeStyle='#8794a0'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(ap[0],ap[1]); ctx.lineTo(ap[0],ap[1]-mh); ctx.stroke(); if(rnd()>0.5){ ctx.fillStyle='rgba(255,80,60,0.7)'; ctx.beginPath(); ctx.arc(ap[0],ap[1]-mh,1.6,0,7); ctx.fill(); } }
  ctx.strokeStyle='rgba(0,0,0,0.22)'; ctx.lineWidth=1; // facade ribs on the right face
  for(let r=1;r<6;r++){ const fx=r/6, bx=box.Cf[0]+(box.Cr[0]-box.Cf[0])*fx, by=box.Cf[1]+(box.Cr[1]-box.Cf[1])*fx; ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(bx,by-h); ctx.stroke(); }
}
// lattice scaffolding tower beside a building
function isoScaffold(ctx,x,y,h){ ctx.strokeStyle='rgba(150,158,166,0.8)'; ctx.lineWidth=1; const w=11; ctx.strokeRect(x-w/2,y-h,w,h); for(let yy=y-h;yy<y-2;yy+=9){ ctx.beginPath(); ctx.moveTo(x-w/2,yy); ctx.lineTo(x+w/2,yy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x-w/2,yy); ctx.lineTo(x+w/2,yy+9); ctx.stroke(); } }
// logical road network: a campus avenue along the front with a driveway to each building, plus the crawlerway
function drawIsoRoads(ctx,L){
  const AV=ISO_AV; // avenue grid-row (shared with the vehicle router)
  roadSeg(ctx, isoX(-1.2,AV),isoY(-1.2,AV), isoX(6.8,AV),isoY(6.8,AV), 9, '#33383d'); // main avenue
  ctx.strokeStyle='rgba(220,200,120,0.18)'; ctx.setLineDash([8,10]); ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(isoX(-1.2,AV),isoY(-1.2,AV)); ctx.lineTo(isoX(6.8,AV),isoY(6.8,AV)); ctx.stroke(); ctx.setLineDash([]);
  for(const b of ISO_BUILDINGS){ if(b.type==='pad'||b.type==='rivalpad'||b.type==='dishes') continue; // driveway from each building to the avenue
    roadSeg(ctx, isoX(b.gx,b.gy),isoY(b.gx,b.gy), isoX(b.gx,AV),isoY(b.gx,AV), 5, '#2c3137'); }
  if(L.mfg&&L.pad){ // crawlerway VAB→pad — multi-segment so it bends cleanly around Orbital Ops
    const wp=crawlerRouteGrid().map(g=>[isoX(g[0],g[1]),isoY(g[0],g[1])]);
    const poly=()=>{ ctx.beginPath(); wp.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); };
    ctx.strokeStyle='#3a3f44'; ctx.lineWidth=16; ctx.lineJoin='round'; ctx.lineCap='round'; poly(); ctx.stroke();
    ctx.strokeStyle='rgba(220,200,120,0.22)'; ctx.setLineDash([7,9]); ctx.lineWidth=1.4; poly(); ctx.stroke(); ctx.setLineDash([]); ctx.lineCap='butt'; ctx.lineJoin='miter'; }
}
// ---- Detailed space-center vehicles ----
// footprint helper: long axis runs along the travel direction so vehicles look like they're driving down the road
function vfoot(alongGx,len,wid){ return alongGx?{fw:len,fd:wid}:{fw:wid,fd:len}; }
// ---- Flat side-view cartoon vehicles (clean profile silhouettes — a real bus / truck / car shape) ----
// Each is a billboard drawn at the ground point (cx,cy); `face` (+1/−1) flips it to point along travel.
function rrPath(ctx,x,y,w,h,r){ r=Math.min(r,Math.abs(w)/2,Math.abs(h)/2); ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function vWheel(ctx,x,gy,r){ ctx.fillStyle='#1b1f24'; ctx.beginPath(); ctx.arc(x,gy-r,r,0,7); ctx.fill();   // tyre seats on ground line gy
  ctx.fillStyle='#c2cad2'; ctx.beginPath(); ctx.arc(x,gy-r,r*0.46,0,7); ctx.fill();                          // hub
  ctx.fillStyle='#5a636b'; ctx.beginPath(); ctx.arc(x,gy-r,r*0.18,0,7); ctx.fill(); }                        // axle cap
function vShadow(ctx,cx,gy,w){ ctx.fillStyle='rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(cx,gy+1.5,w*0.55,3,0,0,7); ctx.fill(); }
// rising smoke puffs in the iso scene; colour/alpha parameterised so manufacturing smoke can read darker than pad smoke
function drawIsoSmoke(ctx,x,y,t,seed,sc,col,baseA){ for(let i=0;i<6;i++){ const p=((t*0.28+i/6+seed*0.37)%1); const sy=y-p*40*sc; const sx=x+Math.sin(p*6+seed*3)*7*sc; const rr=(2.2+p*9)*sc; ctx.fillStyle=`rgba(${col},${(baseA*(1-p)).toFixed(3)})`; ctx.beginPath(); ctx.arc(sx,sy,rr,0,7); ctx.fill(); } }
function vehTanker(ctx,cx,cy,alongGx,face){
  // LOX/RP-1 cryogenic tanker: cab + horizontal cylinder tank, 3 wheels (1 front, 2 rear) — flat side view
  vShadow(ctx,cx,cy,36);
  ctx.save(); ctx.translate(cx,cy); ctx.scale(face||1,1);
  const W=36,wr=3.3, bb=-wr;
  vWheel(ctx,-W*0.30,0,wr); vWheel(ctx,W*0.16,0,wr); vWheel(ctx,W*0.31,0,wr);
  ctx.fillStyle='#8a939c'; ctx.fillRect(-W/2,bb-3,W,3); // chassis
  // cab (front = +x)
  ctx.fillStyle='#21466a'; rrPath(ctx,W*0.20,bb-12,W*0.29,12,3); ctx.fill(); ctx.strokeStyle='rgba(0,0,0,0.22)'; ctx.lineWidth=1; ctx.stroke();
  ctx.fillStyle='#bfe0f5'; ctx.fillRect(W*0.30,bb-11,W*0.14,4.6); // windscreen
  ctx.fillStyle='#ffe39a'; ctx.beginPath(); ctx.arc(W/2-1.6,bb-2.4,1.3,0,7); ctx.fill(); // headlight
  // cylindrical cryo tank behind the cab
  const tx0=-W/2+1, tw=W*0.60, th=11, ty=bb-3-th;
  ctx.fillStyle='#eef3f8'; rrPath(ctx,tx0,ty,tw,th,th/2); ctx.fill(); ctx.strokeStyle='rgba(0,0,0,0.18)'; ctx.lineWidth=1; ctx.stroke();
  ctx.strokeStyle='#1a4a8a'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(tx0+tw*0.5,ty+0.5); ctx.lineTo(tx0+tw*0.5,ty+th-0.5); ctx.stroke(); // blue band
  ctx.fillStyle='rgba(150,200,235,0.55)'; rrPath(ctx,tx0+2.5,ty+1.6,tw-6,2.6,1.3); ctx.fill(); // frost sheen
  ctx.restore();
}
function vehFireTruck(ctx,cx,cy,alongGx,t,face){
  // Fire truck: red body + taller cab, roof ladder, yellow stripe, beacon — flat side view
  vShadow(ctx,cx,cy,34);
  ctx.save(); ctx.translate(cx,cy); ctx.scale(face||1,1);
  const W=34,H=12,wr=3.3, bb=-wr;
  vWheel(ctx,-W*0.30,0,wr); vWheel(ctx,W*0.16,0,wr); vWheel(ctx,W*0.32,0,wr);
  ctx.fillStyle='#cf2330'; rrPath(ctx,-W/2,bb-H,W*0.74,H,3.2); ctx.fill(); ctx.strokeStyle='rgba(0,0,0,0.22)'; ctx.lineWidth=1; ctx.stroke(); // body
  ctx.fillStyle='#b81d28'; rrPath(ctx,W*0.18,bb-H-3,W*0.30,H+3,3); ctx.fill(); ctx.stroke(); // cab (front)
  ctx.fillStyle='#bfe0f5'; ctx.fillRect(W*0.235,bb-H-1.5,W*0.18,4.8); // cab window
  ctx.strokeStyle='#9aa3ab'; ctx.lineWidth=1.1; // roof ladder
  ctx.beginPath(); ctx.moveTo(-W*0.46,bb-H-1); ctx.lineTo(W*0.12,bb-H-2.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-W*0.46,bb-H-3); ctx.lineTo(W*0.12,bb-H-4.5); ctx.stroke();
  for(let i=0;i<6;i++){ const u=i/5, x=-W*0.46+u*(W*0.58), y=bb-H-1-u*1.5; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-2); ctx.stroke(); }
  ctx.fillStyle='#f5d23a'; ctx.fillRect(-W/2,bb-5,W*0.7,2.2); // yellow stripe
  const fl=Math.sin(t*7)>0?1:0.25; ctx.fillStyle=`rgba(255,90,50,${fl})`; ctx.beginPath(); ctx.arc(W*0.30,bb-H-4,1.6,0,7); ctx.fill(); // beacon
  ctx.fillStyle='#ffe39a'; ctx.beginPath(); ctx.arc(W/2-1.6,bb-2.2,1.3,0,7); ctx.fill(); // headlight
  ctx.restore();
}
function vehBus(ctx,cx,cy,alongGx,face){
  // Crew transport bus: long blue body, big window band, door + skirt stripe — flat side view
  vShadow(ctx,cx,cy,34);
  ctx.save(); ctx.translate(cx,cy); ctx.scale(face||1,1);
  const W=34,H=14,wr=3.4, bb=-wr;
  vWheel(ctx,-W*0.30,0,wr); vWheel(ctx,W*0.30,0,wr);
  ctx.fillStyle='#3f8fd0'; rrPath(ctx,-W/2,bb-H,W,H,5); ctx.fill(); ctx.strokeStyle='rgba(0,0,0,0.2)'; ctx.lineWidth=1; ctx.stroke(); // body
  ctx.fillStyle='#d2ecfb'; rrPath(ctx,-W/2+3.5,bb-H+3,W-7,H*0.42,2.2); ctx.fill(); // window band
  ctx.strokeStyle='#3f8fd0'; ctx.lineWidth=1.3; for(let i=1;i<5;i++){ const x=-W/2+3.5+(W-7)*i/5; ctx.beginPath(); ctx.moveTo(x,bb-H+3); ctx.lineTo(x,bb-H+3+H*0.42); ctx.stroke(); } // mullions
  ctx.fillStyle='#2b6fa8'; ctx.fillRect(W*0.16,bb-H*0.52,4.5,H*0.52); // door
  ctx.fillStyle='#c0353a'; ctx.fillRect(-W/2,bb-2,W,2); // skirt stripe
  ctx.fillStyle='#ffe39a'; ctx.beginPath(); ctx.arc(W/2-2,bb-2.4,1.4,0,7); ctx.fill(); // headlight (front)
  ctx.restore();
}
// Build depth-sortable vehicle render items that follow the actual road network in grid space.
function isoVehicleItems(ctx,t,L){
  const items=[], G=k=>L[k]&&L[k].def;
  // place a vehicle at path param pNow; `face` (+1/−1) is derived from screen-x travel vs a slightly
  // earlier sample (pPrev) so flat side-view vehicles point the way they're actually moving.
  const place=(wps,pNow,pPrev,fn)=>{ const s=gridPath(wps,pNow), a=gridPath(wps,pPrev);
    const cx=isoX(s.gx,s.gy), cy=isoY(s.gx,s.gy), alongGx=Math.abs(s.dgx)>=Math.abs(s.dgy);
    const sdx=(s.gx-s.gy)-(a.gx-a.gy), face=sdx>1e-4?1:(sdx<-1e-4?-1:1);
    items.push({d:s.gx+s.gy, draw:()=>fn(cx,cy,alongGx,face)}); };
  const mfg=G('mfg'), pad=G('pad'), prod=G('prod'), mission=G('mission'), personnel=G('personnel'), infra=G('infra');
  // 1. The crawler is parked outside the assembly building with the next rocket: capeLifeItems2D
  // 2. LOX tanker — prod shed → mission control, via its driveway, the avenue, and mission's driveway
  if(prod&&mission){ const w=[[prod.gx,prod.gy],[prod.gx,ISO_AV],[mission.gx,ISO_AV],[mission.gx,mission.gy]]; place(w, pingpong(t,0.05,0.4), pingpong(t-0.08,0.05,0.4), (cx,cy,a,fa)=>vehTanker(ctx,cx,cy,a,fa)); }
  // 3. Crew bus — personnel → VAB, same driveway/avenue routing
  if(personnel&&mfg){ const w=[[personnel.gx,personnel.gy],[personnel.gx,ISO_AV],[mfg.gx,ISO_AV],[mfg.gx,mfg.gy]]; place(w, pingpong(t,0.06,0.9), pingpong(t-0.08,0.06,0.9), (cx,cy,a,fa)=>vehBus(ctx,cx,cy,a,fa)); }
  // 4. Fire truck — fast patrol up and down the eastern avenue (standby near the pad)
  if(mission&&infra){ const w=[[mission.gx,ISO_AV],[infra.gx,ISO_AV]]; place(w, pingpong(t,0.12,0.2), pingpong(t-0.06,0.12,0.2), (cx,cy,a,fa)=>vehFireTruck(ctx,cx,cy,a,t,fa)); }
  // 5. Ground crew — small standing figures just in front of the busiest buildings
  ['pad','mfg','mission'].forEach(k=>{ const e=L[k]; if(!e) return; const b=e.def, wr=mulberry(hashStr('crew'+k)); const pts=[]; for(let i=0;i<4;i++) pts.push([(wr()-0.5)*34,(wr()*0.5)*16+4]);
    items.push({d:b.gx+b.gy+0.06, draw:()=>pts.forEach(o=>isoPerson(ctx,e.sx+o[0],e.sy+o[1],'rgba(208,218,225,0.85)'))}); });
  return items;
}
function drawCapeStars(ctx,W,H,t,atmo){
  if(atmo.starMul<=0.01) return;
  const rnd=mulberry(715221);
  ctx.save();
  for(let i=0;i<112;i++){
    const x=rnd()*W, y=(0.018+rnd()*0.43)*H, size=rnd()>0.91?1.8:0.72+rnd()*0.55;
    const twinkle=0.68+0.32*Math.sin(t*0.32+i*1.71);
    const alpha=(0.10+rnd()*0.30)*atmo.starMul*twinkle;
    ctx.fillStyle=`rgba(${rnd()>0.84?'180,222,255':'231,239,255'},${alpha.toFixed(3)})`;
    ctx.fillRect(x,y,size,size);
  }
  ctx.restore();
}
function drawCapeHorizon(ctx,W,H,atmo){
  // A broad atmospheric band separates the distant waterline from the sky without adding new scene state.
  const hY=H*0.43, glow=0.12+0.18*atmo.sunA+0.13*atmo.starMul;
  const haze=ctx.createLinearGradient(0,hY-H*0.12,0,hY+H*0.16);
  haze.addColorStop(0,'rgba(170,209,231,0)'); haze.addColorStop(0.52,`rgba(198,222,226,${glow.toFixed(3)})`); haze.addColorStop(1,'rgba(84,126,142,0)');
  ctx.fillStyle=haze; ctx.fillRect(0,hY-H*0.12,W,H*0.28);
  ctx.save(); ctx.globalCompositeOperation='screen';
  const rnd=mulberry(851602);
  for(let i=0;i<9;i++){
    const x=(rnd()*1.12-0.06)*W, y=hY+(rnd()-0.5)*H*0.055, r=W*(0.045+rnd()*0.065);
    ctx.fillStyle=`rgba(244,196,137,${(0.018+0.040*atmo.sunA).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(x,y,r,r*0.12,0,0,7); ctx.fill();
  }
  ctx.restore();
}
function drawIsoClouds(ctx,W,H,t,atmo){
  const decks=[{seed:334455,n:5,y:0.10,drift:2.4,alpha:0.035,colour:'170,207,228',flat:0.19},
    {seed:334456,n:6,y:0.23,drift:4.1,alpha:0.050,colour:'130,167,191',flat:0.27},
    {seed:334457,n:5,y:0.40,drift:1.7,alpha:0.030,colour:'246,187,132',flat:0.13}];
  ctx.save(); ctx.globalCompositeOperation='screen';
  decks.forEach(deck=>{ const rnd=mulberry(deck.seed);
    for(let i=0;i<deck.n;i++){
      const baseX=rnd()*W*1.16-W*0.08, cy=(deck.y+(rnd()-0.5)*0.11)*H;
      const x=((baseX+t*(deck.drift+rnd()*1.2))%(W*1.2))-W*0.10;
      const r=34+rnd()*58, alpha=deck.alpha*(0.48+0.52*atmo.sunA)+deck.alpha*0.30;
      ctx.fillStyle=`rgba(${deck.colour},${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(x,cy,r,r*deck.flat,0,0,7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x-r*0.34,cy-r*0.07,r*0.62,r*deck.flat*0.78,0,0,7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x+r*0.39,cy-r*0.05,r*0.54,r*deck.flat*0.68,0,0,7); ctx.fill();
    }
  });
  ctx.restore();
}
function drawIsoBoat(ctx,t){ const p=(t*0.025)%1, x=isoX(8.6+p*1.6,1+p*3), y=isoY(8.6+p*1.6,1+p*3);
  ctx.fillStyle='#cdd3d8'; isoQuad(ctx,[[x-9,y],[x+9,y],[x+4,y-5],[x-4,y-5]],'#cdd3d8','rgba(0,0,0,0.3)'); ctx.fillStyle='#8a949d'; ctx.fillRect(x-1,y-11,2,6); }
function drawIsoProps(ctx,t){ const rnd=mulberry(987654);
  for(let i=0;i<50;i++){ const gx=-1.8+rnd()*9, gy=-1.8+rnd()*8; if(gx>7.0) continue; const x=isoX(gx,gy), y=isoY(gx,gy), kind=rnd();
    ctx.fillStyle='rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(x,y,4,2,0,0,7); ctx.fill();
    if(kind<0.42){ // round broadleaf tree
      const s=0.7+rnd()*0.9, col=['#2e4a2e','#356039','#274428','#3a5a34'][Math.floor(rnd()*4)];
      ctx.strokeStyle='#3a2a18'; ctx.lineWidth=1.4*s; ctx.beginPath(); ctx.moveTo(x,y-1); ctx.lineTo(x,y-7*s); ctx.stroke();
      ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x-1,y-9*s,4*s,6*s,0,0,7); ctx.fill(); ctx.fillStyle=shade(col,0.14); ctx.beginPath(); ctx.ellipse(x-2,y-10*s,2.4*s,4*s,0,0,7); ctx.fill();
    } else if(kind<0.66){ // palm
      const s=0.8+rnd()*0.7; ctx.strokeStyle='#5a4a30'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+3,y-9*s,x+1,y-15*s); ctx.stroke();
      ctx.strokeStyle='#2f5a32'; ctx.lineWidth=1.3; for(let f=0;f<6;f++){ const a=-1.4+f*0.5; ctx.beginPath(); ctx.moveTo(x+1,y-15*s); ctx.quadraticCurveTo(x+1+Math.cos(a)*9, y-15*s+Math.sin(a)*5, x+1+Math.cos(a)*15, y-15*s+Math.sin(a)*10); ctx.stroke(); }
    } else if(kind<0.86){ // shrub clump
      const s=0.6+rnd()*0.6, col=rnd()>0.5?'#2a4326':'#324f2c'; ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x,y-3*s,5*s,3.4*s,0,0,7); ctx.fill(); ctx.fillStyle=shade(col,0.12); ctx.beginPath(); ctx.ellipse(x-2*s,y-4*s,2.4*s,2*s,0,0,7); ctx.fill();
    } else { ctx.fillStyle='#4a4a40'; ctx.beginPath(); ctx.ellipse(x,y-1,3,2,0,0,7); ctx.fill(); } // scrub/rock
  }
}
// purely decorative props — a couple of idle ground dishes (left) and a lightning rod
function drawIsoDecor(ctx,t){
  [[-1.3,3.0],[-1.5,4.3]].forEach((c,i)=>{ const x=isoX(c[0],c[1]), y=isoY(c[0],c[1]);
    ctx.fillStyle='rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x,y,9,4,0,0,7); ctx.fill();
    ctx.strokeStyle='#3a4a55'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-16); ctx.stroke();
    drawDish(ctx,x,y-16,16,-0.8+0.12*Math.sin(t*0.5+i)); });
  const lx=isoX(-0.4,1.0), ly=isoY(-0.4,1.0), top=ly-92;
  ctx.strokeStyle='rgba(120,130,140,0.30)'; ctx.lineWidth=0.8; // guy wires
  [[-15,7],[15,7],[0,-13]].forEach(g=>{ ctx.beginPath(); ctx.moveTo(lx,top+20); ctx.lineTo(lx+g[0],ly+g[1]); ctx.stroke(); });
  ctx.strokeStyle='#9aa3ab'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(lx,ly); ctx.lineTo(lx,top); ctx.stroke(); // mast
  ctx.strokeStyle='#cdd3d8'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(lx,top); ctx.lineTo(lx,top-9); ctx.stroke(); // pointed tip
  const bl=(Math.sin(t*5)>0.7)?1:0.3; ctx.fillStyle=`rgba(255,90,70,${0.4+0.6*bl})`; ctx.beginPath(); ctx.arc(lx,top-10,1.8,0,7); ctx.fill();
}
function drawIsoGround(ctx,W,H,t){
  // water on the far side of the coastline — shares the land's gy range so the shore matches
  const wg=ctx.createLinearGradient(isoX(7.5,-2),isoY(7.5,-2),isoX(11,6.5),isoY(11,6.5)); wg.addColorStop(0,'#16435a'); wg.addColorStop(0.48,'#0c3047'); wg.addColorStop(1,'#071a2d');
  ctx.fillStyle=wg; isoDiamond(ctx,7.5,-2,11,6.5); ctx.fill();
  for(let i=0;i<18;i++){ const f=i/18; const x=isoX(7.5+f*3.5,2.25), y=isoY(7.5+f*3.5,2.25)+Math.sin(t*1.2+i)*2; ctx.strokeStyle=`rgba(255,210,150,${0.12*(1-f)})`; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x-10,y); ctx.lineTo(x+10,y); ctx.stroke(); }
  // grass landmass — diagonal gradient + mottled terrain + sandy shore
  const gg=ctx.createLinearGradient(isoX(-2,6.5),isoY(-2,6.5),isoX(7.5,-2),isoY(7.5,-2));
  gg.addColorStop(0,'#101b18'); gg.addColorStop(0.42,'#203326'); gg.addColorStop(0.78,'#35462c'); gg.addColorStop(1,'#51603a');
  ctx.fillStyle=gg; isoDiamond(ctx,-2,-2,7.5,6.5); ctx.fill();
  ctx.save(); isoDiamond(ctx,-2,-2,7.5,6.5); ctx.clip();
  const rnd=mulberry(424242);
  for(let i=0;i<46;i++){ const gx=-2+rnd()*9.5, gy=-2+rnd()*8.5, x=isoX(gx,gy), y=isoY(gx,gy), r=22+rnd()*64; ctx.fillStyle=`rgba(${rnd()>0.5?'66,86,52':'26,38,26'},0.13)`; ctx.beginPath(); ctx.ellipse(x,y,r,r*0.5,0,0,7); ctx.fill(); }
  ctx.fillStyle='rgba(150,138,98,0.22)'; for(let gy=-2;gy<6.5;gy+=0.45){ const x=isoX(7.25,gy),y=isoY(7.25,gy); ctx.beginPath(); ctx.ellipse(x,y,20,10,0,0,7); ctx.fill(); } // sandy shore
  ctx.restore();
  ctx.strokeStyle='rgba(120,140,110,0.08)'; ctx.lineWidth=1;
  for(let gx=-1;gx<=8;gx++){ ctx.beginPath(); ctx.moveTo(isoX(gx,-2),isoY(gx,-2)); ctx.lineTo(isoX(gx,6.5),isoY(gx,6.5)); ctx.stroke(); }
  for(let gy=-1;gy<=6;gy++){ ctx.beginPath(); ctx.moveTo(isoX(-2,gy),isoY(-2,gy)); ctx.lineTo(isoX(7.5,gy),isoY(7.5,gy)); ctx.stroke(); }
}
function capeLighting(t){
  const atmo=skyAtmosphere(t);
  // Practicals stay subtle through the day, then become the scene's secondary read at dusk and night.
  return Math.max(0.18,Math.min(1,0.16+atmo.starMul*0.62+(1-atmo.sunA)*0.32));
}
function capeLightPalette(){
  const era=eraVisualKey();
  if(era==='apollo') return {cyan:'132,205,218', amber:'255,193,108'};
  if(era==='80s') return {cyan:'104,185,218', amber:'248,161,76'};
  if(era==='90s2000s') return {cyan:'119,216,238', amber:'255,190,104'};
  return {cyan:'92,221,244', amber:'255,178,78'};
}
function drawCapePracticalLights(ctx,L,t){
  const level=capeLighting(t), col=capeLightPalette(), flicker=0.90+0.10*Math.sin(t*0.7);
  const pool=(x,y,r,rgb,a)=>{ const g=ctx.createRadialGradient(x,y,1,x,y,r); g.addColorStop(0,`rgba(${rgb},${a.toFixed(3)})`); g.addColorStop(0.28,`rgba(${rgb},${(a*0.40).toFixed(3)})`); g.addColorStop(1,`rgba(${rgb},0)`); ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(x,y,r,r*0.42,0,0,7); ctx.fill(); };
  ctx.save(); ctx.globalCompositeOperation='screen';
  const pad=L.pad, vab=L.mfg, mission=L.mission, prod=L.prod;
  if(pad){ pool(pad.sx-26,pad.sy+8,82,col.amber,0.18*level*flicker); pool(pad.sx+25,pad.sy+3,60,col.cyan,0.12*level); for(let i=0;i<5;i++){ const x=pad.sx-48+i*21, y=pad.sy+13-i*3; ctx.fillStyle=`rgba(${i%2?col.cyan:col.amber},${(0.45*level).toFixed(3)})`; ctx.fillRect(x-1,y-1,2,2); } }
  if(vab) pool(vab.sx+6,vab.sy+5,68,col.amber,0.10*level);
  if(mission) pool(mission.sx-9,mission.sy+5,44,col.cyan,0.11*level);
  if(prod) pool(prod.sx+5,prod.sy+5,38,col.amber,0.08*level);
  ctx.restore();
}
function drawCapeVignette(ctx,W,H){
  const v=ctx.createRadialGradient(W*0.52,H*0.45,Math.min(W,H)*0.18,W*0.52,H*0.45,Math.max(W,H)*0.76);
  v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(0.66,'rgba(0,5,10,0.02)'); v.addColorStop(1,'rgba(0,4,10,0.38)');
  ctx.fillStyle=v; ctx.fillRect(0,0,W,H);
}
// Depth-sortable growth items (extra pads, ops buildings) so they occlude/are-occluded correctly with traffic.
function isoGrowthItems(ctx,t,L){
  const items=[]; let sc; try{ sc=siteScale(); }catch(e){ return items; }
  // extra launch pads: a coastal launch row alongside the main pad (same gx, spaced fore/aft in gy)
  const pad=ISO_BUILDINGS.find(x=>x.key==='pad');
  for(let i=1;i<sc.pads;i++){ const off=[-2,-1,1,2][i-1]; if(off===undefined) break; const gx=pad.gx, gy=pad.gy+off; const sx=isoX(gx,gy), sy=isoY(gx,gy);
    items.push({d:gx+gy, draw:()=>{ ctx.strokeStyle='#7a5532'; ctx.lineWidth=1.6; ctx.strokeRect(sx-5, sy-70, 10, 70);
      ctx.strokeStyle='rgba(170,115,65,0.4)'; ctx.lineWidth=0.8; for(let yy=sy-70;yy<sy;yy+=10){ ctx.beginPath(); ctx.moveTo(sx-5,yy); ctx.lineTo(sx+5,yy+10); ctx.stroke(); } }}); }
  // ops buildings: a neat front-centre diagonal row as facilities come online
  const ops=[]; if(sc.leoOps) ops.push(['LEO','#5aa9e0']); if(sc.lunarOps) ops.push(['LUNAR','#b9c0c7']); if(sc.marsOps) ops.push(['MARS','#c1532b']);
  ops.forEach((o,i)=>{ const gx=2.8+i*1.1, gy=4.5+i*0.5; const sx=isoX(gx,gy), sy=isoY(gx,gy);
    items.push({d:gx+gy, draw:()=>{ const box=isoBox(ctx,sx,sy,1,1,42,'#1a232a');
      ctx.fillStyle=o[1]; ctx.beginPath(); ctx.arc(box.up([sx,sy])[0],box.up([sx,sy])[1]-3,2.4,0,7); ctx.fill();
      ctx.fillStyle=o[1]; ctx.font='8px ui-monospace,monospace'; ctx.textAlign='center'; ctx.fillText(o[0], sx, sy+14); ctx.textAlign='left'; }}); });
  return items;
}
// Ambient day/night cycle for the Command Center scene (2026-07-11, "atmosphere/realism" follow-up to
// the era-tied variety pass). Purely a function of the scene's own elapsed-seconds clock `t`, same idiom
// as the existing blink-light/idle animations — no new game state. The p=0.50 (dusk) keyframe is an
// EXACT reproduction of the scene's original fixed sky/sun values, so a mid-cycle glance looks identical
// to before this pass; the cycle just breathes around that anchor.
const SKY_CYCLE_SEC=240; // one full day/night lap, real seconds
const SKY_KEYFRAMES=[
  {p:0.00, top:'10,20,40',  mid:'90,55,70',  bot:'201,122,74', sunX:0.15, sunY:0.55, sunA:0.5, sunC:'255,190,120', starMul:0.3}, // dawn
  {p:0.25, top:'58,106,154',mid:'106,160,192',bot:'168,207,224',sunX:0.55, sunY:0.07, sunA:1.0, sunC:'255,217,160', starMul:0},   // day
  {p:0.50, top:'10,20,40',  mid:'29,52,80',  bot:'58,85,112',  sunX:0.92, sunY:0.07, sunA:1.0, sunC:'255,217,160', starMul:1.0}, // dusk (== original)
  {p:0.75, top:'3,6,14',    mid:'6,10,22',   bot:'12,18,34',   sunX:0.50, sunY:0.90, sunA:0.0, sunC:'255,217,160', starMul:1.1}, // night
  {p:1.00, top:'10,20,40',  mid:'90,55,70',  bot:'201,122,74', sunX:0.15, sunY:0.55, sunA:0.5, sunC:'255,190,120', starMul:0.3}, // wrap to dawn
];
function lerpRGB(a,b,f){ const pa=a.split(',').map(Number), pb=b.split(',').map(Number); return pa.map((v,i)=>Math.round(v+(pb[i]-v)*f)).join(','); }
function skyAtmosphere(t){
  const cyc=((t%SKY_CYCLE_SEC)+SKY_CYCLE_SEC)%SKY_CYCLE_SEC/SKY_CYCLE_SEC; // 0..1, safe for negative t
  let a=SKY_KEYFRAMES[0], b=SKY_KEYFRAMES[1];
  for(let i=0;i<SKY_KEYFRAMES.length-1;i++){ if(cyc>=SKY_KEYFRAMES[i].p && cyc<=SKY_KEYFRAMES[i+1].p){ a=SKY_KEYFRAMES[i]; b=SKY_KEYFRAMES[i+1]; break; } }
  const span=b.p-a.p, f=span>0?(cyc-a.p)/span:0;
  return { top:lerpRGB(a.top,b.top,f), mid:lerpRGB(a.mid,b.mid,f), bot:lerpRGB(a.bot,b.bot,f),
    sunX:a.sunX+(b.sunX-a.sunX)*f, sunY:a.sunY+(b.sunY-a.sunY)*f, sunA:a.sunA+(b.sunA-a.sunA)*f,
    sunC:lerpRGB(a.sunC,b.sunC,f), starMul:a.starMul+(b.starMul-a.starMul)*f };
}
function drawCape(cv, t){
  const ctx=cv && cv.getContext && cv.getContext('2d'); if(!ctx) return;
  const W=cv.width, H=cv.height;
  const atmo=skyAtmosphere(t);
  const sky=ctx.createLinearGradient(0,0,0,H*0.7); sky.addColorStop(0,`rgb(${atmo.top})`); sky.addColorStop(0.5,`rgb(${atmo.mid})`); sky.addColorStop(1,`rgb(${atmo.bot})`);
  ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
  drawCapeStars(ctx,W,H,t,atmo);
  if(atmo.sunA>0.02){
    const sunX=W*atmo.sunX, sunY=H*atmo.sunY;
    const sg=ctx.createRadialGradient(sunX,sunY,2,sunX,sunY,70); sg.addColorStop(0,`rgba(${atmo.sunC},${0.7*atmo.sunA})`); sg.addColorStop(0.4,`rgba(${atmo.sunC},${0.32*atmo.sunA})`); sg.addColorStop(1,`rgba(${atmo.sunC},0)`); ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(sunX,sunY,70,0,7); ctx.fill();
    ctx.fillStyle=`rgba(${atmo.sunC},${atmo.sunA})`; ctx.beginPath(); ctx.arc(sunX,sunY,12,0,7); ctx.fill();
  }
  drawCapeHorizon(ctx,W,H,atmo);
  drawIsoClouds(ctx,W,H,t,atmo);
  drawIsoGround(ctx,W,H,t);
  const L=isoLayout();
  drawIsoBoat(ctx,t);
  drawIsoProps(ctx,t);
  drawIsoRoads(ctx,L);
  drawIsoDecor(ctx,t);
  drawCapePracticalLights(ctx,L,t);
  const list=ISO_BUILDINGS.slice().sort((a,b)=>(a.gx+a.gy)-(b.gx+b.gy));
  // shadows are flat on the ground — draw them all first, beneath every standing object
  for(const b of list){ const e=L[b.key]; if(e) isoShadow(ctx,e.sx,e.sy,b.fw,b.fd); }
  // unified painter's-algorithm pass: buildings, growth, and road traffic share one depth (gx+gy) sort,
  // so a vehicle is correctly occluded by anything in front of it and draws over anything behind it.
  const items=[];
  for(const b of list){ const e=L[b.key]; if(e) items.push({d:b.gx+b.gy, draw:()=>drawIsoBuilding(ctx,e,t)}); }
  isoGrowthItems(ctx,t,L).forEach(it=>items.push(it)); capeLifeItems2D(ctx,t).forEach(it=>items.push(it));
  isoVehicleItems(ctx,t,L).forEach(it=>items.push(it));
  items.sort((a,b)=>a.d-b.d);
  items.forEach(it=>it.draw());
  drawCapeVignette(ctx,W,H);
}
let ccAnim=null, ccT0=0, ccClock={}, ccPhaserSmoke=false, ccPhaserDetail=false;
function ccNow(){ return (typeof performance!=='undefined'&&performance.now)?performance.now():Date.now(); }
// Gate 6 F6: shared ambient clock for every drawCape(canvas,t) caller (ccLoop, ccPopLoop, the
// Phaser CapeScene). `t` there drives only sky/sun sweep, star twinkle and cloud drift -- pure
// decoration, nothing informational -- so freezing it under reduced motion is always safe.
// `store` is any small per-caller object; each caller keeps its own clock so freezing one
// popout doesn't desync another. No jump-cut on resume: _last keeps advancing even while frozen.
function ambientClockT(store){
  const now=ccNow();
  if(store._t==null){ store._t=0; store._last=now; return 0; }
  if(!reducedMotion()) store._t+=(now-store._last)/1000;
  store._last=now;
  return store._t;
}
function startCCScene(){ if(ccAnim!=null) return; ccT0=ccNow(); ccClock={}; ccAnim=requestAnimationFrame(ccLoop); }
function stopCCScene(){ if(ccAnim!=null){ cancelAnimationFrame(ccAnim); ccAnim=null; } }
function ccLoop(){
  if(!state || state.tab!=='command'){ ccAnim=null; return; }
  const cv=$('ccScene'); if(!cv){ ccAnim=null; return; }
  try{ drawCape(cv, ambientClockT(ccClock)); }catch(e){}
  ccAnim=requestAnimationFrame(ccLoop);
}

/* ---------- Hybrid Phaser layer (Slice 0): CapeScene ----------
   Phaser owns the scene/loop/scale/camera and adds particle smoke + a breathing
   camera, while the proven Cape art is reused verbatim by drawing it onto a Phaser
   CanvasTexture each frame. Everything here is lazily defined and feature-guarded so
   the headless vm harness (no Phaser global) loads the script and tests logic fine. */
function phaserOK(){ return typeof Phaser!=='undefined' && !!Phaser.Scene; }
// E4.2: Three.js availability guard, mirroring phaserOK(). THREE is stashed on window by the
// async ESM shim in shell.html, so it may be absent at boot (module scripts defer) or absent
// entirely (CDN/WebGL unavailable, or the headless harness which has no THREE). Callers must
// gate every Three.js use on this and fall back to the 2D Solar System view when it's false —
// "not loaded yet" is treated identically to "absent", and the 3D tab initializes on first open.
function threeOK(){ return typeof THREE!=='undefined' && !!THREE && !!THREE.Scene; }
const CAPE_W=1200, CAPE_H=860; // Cape scene render resolution (taller for the isometric view; CSS scales to the column)
/* ---------- Cape 3D, Slice A: dormant scene contract ----------
   The live Cape remains Phaser/Canvas until the later implementation slices have facility geometry,
   interactions, and browser sign-off. These pure descriptors make the existing ISO site plan the
   single authoritative source for a future Three.js scene without adding anything to saves. */
const CAPE3D = true;
const CAPE_WORLD_TILE_M = 120;
const CAPE_WORLD_HEIGHT_M_PER_PX = 1.1;
const CAPE3D_SITE_SPREAD = 1.5;
/* Site spacing pass (2026-11-19): the campus was crowded and the pad sat ~400-550 m from occupied buildings.
   The 3D site now spaces buildings wider (spread 1.15 -> 1.5) and pulls the whole campus inland by a blast-safety
   standoff, while the launch complex (grid x >= ~6, pad + rival pad + their roads) stays on the beach where it
   was. The ramp in between only stretches the avenue and crawlerway. 3D only: the 2D iso Cape keeps ISO_BUILDINGS as-is. */
const CAPE3D_PAD_STANDOFF_M = 700;
const CAPE3D_PAD_ZONE_GX = [5.75, 6.0];
const CAPE3D_PAD_ANCHOR = {gx:6.2, x:6.2*120*1.15};
// The pad deck is a raised mound topping out at this height (the flame trench vents beneath it). Keep the nozzle exit visibly above it so
// the parked vehicle reads as supported by the mount instead of clipping into concrete.
const CAPE3D_PAD_DECK_Y = 12;
const CAPE3D_NOZZLE_CLEARANCE = 4;
const CAPE3D_COAST_X = 1000;
const CAPE3D_EXTENDED_LAND_INLAND_M = 180000;
const CAPE3D_EXTENDED_LAND_DEPTH_M = 260000;
const CAPE3D_METERS_PER_KM = 1000;
const CAPE3D_OCEAN_WIDTH_M = 12000000;
const CAPE3D_OCEAN_DEPTH_M = 2000000;
const CAPE3D_TEXTURE_ASSET={ground:'assets/cape-ground-albedo.png',pavement:'assets/cape-pavement-albedo.png'};
const CAPE3D_TERRAIN_STYLE={ground:0xa3c890}; /* the site lawn tint in the terrain shader */
let cape3d = null;
function capeWorldPoint(gx, gy, elevation){
  const s=CAPE_WORLD_TILE_M*CAPE3D_SITE_SPREAD, k=cape3dSmooth(CAPE3D_PAD_ZONE_GX[0],CAPE3D_PAD_ZONE_GX[1],gx);
  const sx=s*(1-k)+CAPE_WORLD_TILE_M*1.15*k; /* the launch complex keeps its original east-west spacing so the pads stay clear of the beach */
  return {x:CAPE3D_PAD_ANCHOR.x+(gx-CAPE3D_PAD_ANCHOR.gx)*sx-CAPE3D_PAD_STANDOFF_M*(1-k), y:elevation||0, z:gy*s};
}
/* Centre of the authored 3D site (buildings + the avenue), used by the terrain grading core, the district-map mask
   and the default camera so they follow the layout instead of hard-coded coordinates. */
function cape3dSiteCenter(){
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; const add=(p,hx,hz)=>{ x0=Math.min(x0,p.x-hx); x1=Math.max(x1,p.x+hx); z0=Math.min(z0,p.z-hz); z1=Math.max(z1,p.z+hz); };
  ISO_BUILDINGS.forEach(b=>add(capeWorldPoint(b.gx,b.gy),b.fw*CAPE_WORLD_TILE_M*.5,b.fd*CAPE_WORLD_TILE_M*.5));
  add(capeWorldPoint(-1.2,ISO_AV),0,0); add(capeWorldPoint(6.8,ISO_AV),0,0);
  return {x:Math.round((x0+x1)*.5),z:Math.round((z0+z1)*.5),halfX:(x1-x0)*.5,halfZ:(z1-z0)*.5};
}
const CAPE3D_SITE_CENTER=cape3dSiteCenter();
function cape3dDefaultCam(){ return {az:2.25,el:.48,dist:2050,target:{x:CAPE3D_SITE_CENTER.x,y:0,z:CAPE3D_SITE_CENTER.z}}; }
function capeFacilityDescriptor(b){
  if(!b) return null;
  const heightPx=b.key==='mfg' ? isoVAB_h() : b.h;
  const height=heightPx*CAPE_WORLD_HEIGHT_M_PER_PX;
  return {
    key:b.key, type:b.type, tint:b.tint,
    position:capeWorldPoint(b.gx,b.gy),
    footprint:{x:b.fw*CAPE_WORLD_TILE_M,z:b.fd*CAPE_WORLD_TILE_M},
    height,
    anchor:capeWorldPoint(b.gx,b.gy,height),
  };
}
function capeFacilityDescriptors(){ return ISO_BUILDINGS.map(capeFacilityDescriptor); }
function cape3dAvailable(){
  return CAPE3D && threeOK() && typeof THREE.WebGLRenderer==='function' && typeof THREE.PerspectiveCamera==='function';
}
function cape3dCameraEye(target, azimuth, elevation, distance){
  const el=Math.max(.18,Math.min(1.25,elevation)), ce=Math.cos(el);
  return {x:target.x+distance*ce*Math.cos(azimuth),y:target.y+distance*Math.sin(el),z:target.z+distance*ce*Math.sin(azimuth)};
}
function cape3dApplyCamera(){
  if(!cape3d) return;
  const c=cape3d.cam, eye=cape3dCameraEye(c.target,c.az,c.el,c.dist);
  cape3d.camera.position.set(eye.x,eye.y,eye.z); cape3d.camera.lookAt(c.target.x,c.target.y,c.target.z);
}
function cape3dSetHotspotHost(id){ if(cape3d) cape3d.hotspotHostId=id||null; }
function cape3dProjectHotspots(){
  if(!cape3d||!cape3d.hotspotHostId) return;
  const host=$(cape3d.hotspotHostId); if(!host||!host.querySelector) return;
  const ds=cape3d.descriptors||[], cam=cape3d.camera, W=host.clientWidth||0, H=host.clientHeight||0, v=cape3d._projV||(cape3d._projV=new THREE.Vector3());
  /* Label flicker fix (2026-11-19): project with THIS frame's camera. Vector3.project reads camera.matrixWorldInverse,
     which three.js only refreshes inside renderer.render() -- after this runs -- so labels used to trail the scene by a
     frame and jitter while orbiting. Positions snap to whole pixels (no sub-pixel text shimmer) and nearer buildings'
     labels stack on top so crossing labels don't swap order. */
  cam.updateMatrixWorld();
  for(const d of ds){
    const el=host.querySelector(`[data-cape3d-key="${d.key}"]`); if(!el) continue;
    v.set(d.anchor.x,d.anchor.y,d.anchor.z).project(cam); const visible=v.z>=-1&&v.z<=1;
    const disp=visible?'flex':'none'; if(el.style.display!==disp) el.style.display=disp; if(!visible) continue;
    if(W&&H){ el.style.left=`${Math.round((v.x*.5+.5)*W)}px`; el.style.top=`${Math.round((-v.y*.5+.5)*H)}px`; }
    else { el.style.left=`${(v.x*.5+.5)*100}%`; el.style.top=`${(-v.y*.5+.5)*100}%`; }
    if(el.style.width!=='84px'){ el.style.width='84px'; el.style.height='48px'; el.style.transform='translate(-50%,-100%)'; }
    el.style.zIndex=String(1000-Math.round(v.z*500));
  }
}
function cape3dPick(event){
  if(!cape3d||!cape3d.raycaster) return;
  const r=cape3d.renderer.domElement.getBoundingClientRect(); if(!r.width||!r.height) return;
  cape3d.raycaster.setFromCamera({x:(event.clientX-r.left)/r.width*2-1,y:-((event.clientY-r.top)/r.height)*2+1},cape3d.camera);
  const hit=cape3d.raycaster.intersectObjects(cape3d.root.children,true)[0]; let o=hit&&hit.object;
  while(o&&!o.userData.facilityKey) o=o.parent;
  if(!o) return;
  const host=cape3d.hotspotHostId&&$(cape3d.hotspotHostId), spot=host&&host.querySelector&&host.querySelector(`[data-cape3d-key="${o.userData.facilityKey}"]`);
  if(spot&&spot.click) spot.click();
}
function cape3dDown(e){ if(!cape3d||flight3dSession&&!flight3dSession.handedOff) return; /* a flight has its own: flightViewTurn */ cape3d.drag={x:e.clientX,y:e.clientY,travel:0,pointerId:e.pointerId}; try{cape3d.renderer.domElement.setPointerCapture(e.pointerId);}catch(_){} }
function cape3dMove(e){
  if(!cape3d||!cape3d.drag) return; const d=cape3d.drag, dx=e.clientX-d.x, dy=e.clientY-d.y; d.x=e.clientX; d.y=e.clientY; d.travel+=Math.abs(dx)+Math.abs(dy);
  cape3d.cam.az-=dx*.008; cape3d.cam.el=Math.max(.18,Math.min(1.25,cape3d.cam.el-dy*.008)); cape3dApplyCamera();
}
function cape3dUp(e){ if(!cape3d) return; const d=cape3d.drag; try{cape3d.renderer.domElement.releasePointerCapture(d&&d.pointerId);}catch(_){} cape3d.drag=null; if(d&&d.travel<5) cape3dPick(e); }
function cape3dWheel(e){ if(!cape3d||flight3dSession&&!flight3dSession.handedOff) return; e.preventDefault();
  cape3d.cam.dist=Math.max(90,Math.min(3800,cape3d.cam.dist*(e.deltaY>0?1.12:.89))); cape3dApplyCamera(); }
function cape3dDefaultLaunchCam(){ return {azOff:0, elOff:0, distMul:1}; }
// Pure so the "doesn't run away with altitude" property is directly testable. FIXED 2026-07-20:
// previously (150+altitudeMetres*.05) — linear in raw metres, exploding to 5000+ units by 100 km
// and 15000+ by a realistic ~300 km insertion, far beyond the .35-3.2x zoom range's ability to
// compensate. Now sqrt(altitude in KM), capped, so the chase stays close through the low climb
// (where staging/pad-recession happen) and only grows gently at orbital altitudes.
function cape3dLaunchChaseDist(altitudeMeters){
  const altKm=Math.max(0,Number(altitudeMeters)||0)/1000;
  return Math.min(620, 150+38*Math.sqrt(altKm));
}
function cape3dLaunchCameraProfile(q){
  const phase=q&&q.phase||'pad', p=Math.max(0,Math.min(1,Number(q&&q.progress)||0));
  if(phase==='pad') return {shot:'PAD TRACKER',az:-.62,el:.24,distMul:1.42,targetLift:.40};
  if(phase==='suborbital') return {shot:'RANGE TRACK',az:-.34,el:.23,distMul:1.28,targetLift:.28};
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const tower=ease(p/.11), insertion=ease((p-.76)/.24);
  let shot=p<.11?'TOWER CLEAR':(p<.76?'ASCENT TRACK':'INSERTION TRACK');
  let az=-.62-.18*tower+.44*insertion, el=.24+.13*tower-.10*insertion, distMul=1.42-.34*tower+.22*insertion, targetLift=.40-.10*tower;
  const events=(q&&q.trajectory&&q.trajectory.stageEvents||[]).slice(); { const tf=q&&q.trajectory&&q.phase==='ascent'?cape3dFairingJettisonTime(q.trajectory):null; if(tf!=null) events.push({t:tf,kind:'fairing',index:-1}); }
  let nearest=null; for(const ev of events){ const dt=Math.abs((Number(q.t)||0)-ev.t); if(dt<=2.2&&(!nearest||dt<nearest.dt)) nearest={dt,ev}; }
  if(nearest){ const focus=1-nearest.dt/2.2; shot=nearest.ev.kind==='booster'?'BOOSTER SEPARATION':nearest.ev.kind==='tank'?'TANK SEPARATION':(nearest.ev.kind==='fairing'?(q.trajectory.lid==='tower'?'TOWER JETTISON':'FAIRING SEPARATION'):'STAGE SEPARATION'); az-=.22*focus; el+=.08*focus; distMul*=1-.27*focus; }
  return {shot,az,el,distMul:Math.max(.72,Math.min(1.55,distMul)),targetLift};
}
// FIXED 2026-07-20: the camera/flame target used to assume stage 0's original span (baseY 0 to
// totalHeight) for the WHOLE flight, including after stage 0 had separated and left. Once it's
// gone, the remaining stack's actual lowest point is wherever the next still-attached stage
// starts — not 0. Aiming at the old fixed span meant the camera kept looking at the empty space
// the dropped stage vacated, with only the flame (which DOES correctly reanchor) in frame: read as
// "no rocket, just a plume." This scans the CURRENTLY attached stage groups (a group's `.parent`
// changes to something else once cape3dUpdateLaunchPresentation detaches it) and returns the real
// span of whatever's left, defaulting to the full vehicle height if nothing has separated yet.
// Pure aside from reading `.group.parent` — a plain object property, not Three.js behavior — so
// it's fully testable with mock stage-group objects, no THREE dependency required.
function cape3dLiveStageSpan(stageGroups, rocket){
  const sgs=stageGroups||[]; let lo=Infinity, hi=0, any=false;
  for(const sg of sgs){ if(sg.group.parent===rocket){ any=true; lo=Math.min(lo,sg.baseY); hi=Math.max(hi,sg.topY!=null?sg.topY:sg.baseY); } }
  if(!any) return {baseY:0,topY:0,mid:0};
  return {baseY:lo, topY:hi, mid:(lo+hi)*.5};
}
function cape3dLiveEngine(stageGroups,rocket){
  const live=(stageGroups||[]).filter(sg=>sg&&sg.kind==='stage'&&sg.group&&sg.group.parent===rocket).sort((a,b)=>(a.baseY||0)-(b.baseY||0));
  return live.length?String(live[0].engine||''):'';
}
function cape3dLiveStageTargetY(live,targetLift){
  const s=live||{baseY:0,topY:0,mid:0}, h=Math.max(0,(Number(s.topY)||0)-(Number(s.baseY)||0));
  return (Number(s.mid)||0)+h*((Math.max(0,Math.min(1,Number(targetLift)||0)))-.30);
}
function attachCape3DInput(){
  if(!cape3d||cape3d.inputAttached) return; const d=cape3d.renderer.domElement;
  d.addEventListener('pointerdown',cape3dDown); d.addEventListener('pointermove',cape3dMove); d.addEventListener('pointerup',cape3dUp); d.addEventListener('wheel',cape3dWheel,{passive:false});
  d.addEventListener('dblclick',()=>{ if(cape3d){ cape3d.cam=cape3dDefaultCam(); cape3dApplyCamera(); } }); d.style.cursor='grab'; d.style.touchAction='none'; cape3d.inputAttached=true;
}
function detachCape3DInput(){
  if(!cape3d||!cape3d.inputAttached) return; const d=cape3d.renderer.domElement;
  d.removeEventListener('pointerdown',cape3dDown); d.removeEventListener('pointermove',cape3dMove); d.removeEventListener('pointerup',cape3dUp); d.removeEventListener('wheel',cape3dWheel); cape3d.inputAttached=false;
}
function cape3dMaterial(color, roughness, metalness){ return new THREE.MeshStandardMaterial({color,roughness:roughness==null?0.8:roughness,metalness:metalness||0}); }
function cape3dFlightQualityProfile(caps){
  const source=caps||((typeof navigator!=='undefined')?navigator:{}), memory=Number(source.deviceMemory)||8, cores=Number(source.hardwareConcurrency)||8;
  if(memory<=4||cores<=4) return {name:'efficient',pixelRatio:1,shadowMap:512};
  if(memory>=12&&cores>=8) return {name:'cinematic',pixelRatio:1.75,shadowMap:2048};
  return {name:'balanced',pixelRatio:1.25,shadowMap:1024};
}
function cape3dTexture(id,repeatX,repeatY){
  if(!threeOK()||!THREE.TextureLoader) return null;
  const data=window.__OV_TEXTURE_DATA__||{}, src=data['cape_'+id]||CAPE3D_TEXTURE_ASSET[id];
  try{
    const tx=new THREE.TextureLoader().load(src); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.repeat.set(repeatX||1,repeatY||repeatX||1);
    if('colorSpace' in tx) tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4; return tx;
  }catch(e){ return null; }
}
function cape3dCanvasTexture(draw,repeatX,repeatY){
  const cv=document.createElement('canvas'); cv.width=cv.height=256; const ctx=cv.getContext('2d'); draw(ctx,cv.width,cv.height);
  const tx=new THREE.CanvasTexture(cv); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.repeat.set(repeatX||1,repeatY||repeatX||1); return tx;
}
function cape3dWaterTexture(){ return cape3dCanvasTexture((ctx,w,h)=>{ ctx.fillStyle='#174d68'; ctx.fillRect(0,0,w,h); ctx.globalAlpha=.22; ctx.strokeStyle='#b3e5ed'; ctx.lineWidth=1; for(let y=8;y<h;y+=17){ ctx.beginPath(); for(let x=0;x<=w;x+=13) ctx.lineTo(x,y+Math.sin((x+y)*.12)*2); ctx.stroke(); } },18,16); }
function cape3dCloudTexture(){
  const cv=document.createElement('canvas'); cv.width=384; cv.height=192; const ctx=cv.getContext('2d');
  for(let i=0;i<15;i++){ const x=45+(i*61)%300,y=72+(i*37)%58,r=24+(i%4)*12,g=ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(255,255,255,.62)'); g.addColorStop(.55,'rgba(237,247,255,.30)'); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
  return new THREE.CanvasTexture(cv);
}
// Fair-weather cumulus over the whole district, not just the site: clusters of soft puffs spread ~22 km around
// the Cape at 450-1500 m, drifting together on one wind and wrapping round the field. Fixed seed (same sky
// layout every visit); fog fades the distant ones into the haze.
const CAPE3D_CLOUD_FIELD={x0:-21000,z0:-22000,w:44000,d:44000};
function cape3dClouds(root){
  const g=new THREE.Group(); g.name='cape3d_clouds'; const tx=cape3dCloudTexture(), clouds=[], F=CAPE3D_CLOUD_FIELD, rnd=mulberry(3307);
  for(let c=0;c<90;c++){
    const near=c<10, cx=near?-900+c*390:F.x0+rnd()*F.w, cz=near?-620+(c*179)%1350:F.z0+rnd()*F.d, alt=near?430+(c%3)*55:450+rnd()*1050, size=near?1:(1.1+rnd()*2.2), puffs=near?1:3+Math.floor(rnd()*4), speed=.32+(c%3)*.11;
    for(let k=0;k<puffs;k++){
      const m=new THREE.SpriteMaterial({map:tx,transparent:true,opacity:.25,depthWrite:false,color:(c+k)%2?0xddefff:0xfff3dd}), s=new THREE.Sprite(m);
      const ox=k?(rnd()-.5)*520*size:0, oz=k?(rnd()-.5)*360*size:0, oy=k?(rnd()-.3)*70*size:0;
      s.position.set(cx+ox,alt+oy,cz+oz); s.scale.set((380+(c%4)*110)*size*(k?.75+rnd()*.5:1),(150+(c%3)*40)*size*(k?.7+rnd()*.5:1),1);
      s.userData.baseX=s.position.x; s.userData.speed=speed; s.userData.baseOpacity=near?.14+((c+k)%3)*.06:.24+((c+k)%3)*.07; g.add(s); clouds.push(s);
    }
  }
  root.add(g); return clouds;
}
function cape3dPracticalLights(root,descriptors,kit){
  const g=new THREE.Group(); g.name='cape3d_practical_lights'; const lamps=[];
  descriptors.filter(d=>['pad','rivalpad','vab','control','prod'].includes(d.type)).forEach((d,i)=>{
    if(kit){ if(d.type==='pad'||d.type==='rivalpad'){ lamps.push(...capeKitPadLights(root,d,d.key==='pad')); return; } /* real fixtures: masts at the pads, a wash over each entrance */
      const l=new THREE.PointLight(0xffe2b4,.8,190,2), f=capeWorldPoint(0,ISO_AV).z>=d.position.z?1:-1; l.position.set(d.position.x,16,d.position.z+f*(d.footprint.z*.5+18)); g.add(l); lamps.push({light:l,fixture:{material:root.userData.kit.lamp},boost:1500,day:0}); return; }
    const color=i<2?0xffb15e:0xb8dcff, light=new THREE.PointLight(color,.8,230,2); light.position.set(d.position.x,d.height*.72+7,d.position.z); g.add(light);
    const fixture=new THREE.Mesh(new THREE.SphereGeometry(i<2?3.8:2.5,10,8),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.15,roughness:.35})); fixture.position.copy(light.position); g.add(fixture); lamps.push({light,fixture,boost:i<2?9000:2600});
  });
  root.add(g); return lamps;
}
function cape3dStreetLights(root,materials){
  const g=new THREE.Group(); g.name='cape3d_street_lights'; const lamps=[], roadZ=capeWorldPoint(0,ISO_AV).z;
  for(let i=0;i<15;i++){
    const x=capeWorldPoint(-1.1+i*.52,0).x, side=i%2?1:-1, z=roadZ+side*18, poleH=19;
    if(materials.kit){ const fixture=capeKitStreetLamp(g,materials.kit,x,roadZ+side*10,side), light=new THREE.PointLight(0xffd69a,.35,105,2); light.position.set(fixture.position.x,10,fixture.position.z); g.add(light); lamps.push({light,fixture,boost:300,day:0}); continue; }
    cape3dCylinder(g,.65,poleH,materials.dark,x,poleH*.5,z); cape3dBox(g,7,.55,.55,materials.dark,x+side*3.2,poleH,z,false);
    const color=0xffd69a, light=new THREE.PointLight(color,.35,105,2); light.position.set(x+side*6.2,poleH-.3,z); g.add(light);
    const fixture=new THREE.Mesh(new THREE.SphereGeometry(1.65,10,8),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.08,roughness:.3})); fixture.position.copy(light.position); g.add(fixture); lamps.push({light,fixture,boost:420});
  }
  root.add(g); return lamps;
}
function cape3dMesh(geometry, material, x, y, z, shadow){
  const mesh=new THREE.Mesh(geometry,material); mesh.position.set(x||0,y||0,z||0);
  mesh.castShadow=shadow!==false; mesh.receiveShadow=true; return mesh;
}
function cape3dBox(group, w, h, d, material, x, y, z, shadow){
  const mesh=cape3dMesh(new THREE.BoxGeometry(w,h,d),material,x,y,z,shadow); group.add(mesh); return mesh;
}
function cape3dCylinder(group, radius, h, material, x, y, z){
  const mesh=cape3dMesh(new THREE.CylinderGeometry(radius,radius,h,16),material,x,y,z); group.add(mesh); return mesh;
}
function cape3dTaperedFin(group, material, rootRadius, yBase, rootChord, span, angle, thickness){
  const t=(thickness||.55)*.5, tipLow=yBase+rootChord*.08, tipHigh=yBase+rootChord*.62, r=rootRadius, ro=rootRadius+span;
  const positions=[r,yBase,-t,r,yBase+rootChord,-t,ro,tipHigh,-t,ro,tipLow,-t,r,yBase,t,r,yBase+rootChord,t,ro,tipHigh,t,ro,tipLow,t];
  const indices=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
  const geometry=new THREE.BufferGeometry(); geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3)); geometry.setIndex(indices); geometry.computeVertexNormals();
  const fin=cape3dMesh(geometry,material,0,0,0,false); fin.rotation.y=-(angle||0); group.add(fin); return fin;
}
function cape3dRoadSegment(group, a, b, width, material){
  const dx=b.x-a.x, dz=b.z-a.z, len=Math.hypot(dx,dz); if(len<0.01) return;
  const road=cape3dBox(group,width,0.35,len,material,(a.x+b.x)/2,0.18,(a.z+b.z)/2,false);
  road.rotation.y=Math.atan2(dx,dz);
}
// A Flight 3D vehicle must come from the frozen launch spec/snapshot, not whichever bench design
// happened to exist when the Cape scene was first created. The Cape renderer is long-lived and is
// normally built on the starting one-stage A-4; launches can happen much later with a completely
// different stack. Keeping this normalizer pure gives the mesh lifecycle one explicit contract and
// lets the harness prove stale-vs-current decisions without a WebGL/THREE stub.
function cape3dFlightVehicleSpec(source){
  const outer=source||{}, raw=(outer.vehicle&&typeof outer.vehicle==='object')?outer.vehicle:outer;
  const stages=Array.isArray(raw.stages)?raw.stages.map(s=>({
    prop:Math.max(0,Number(s&&s.prop)||0), count:Math.max(1,Math.min(8,Number(s&&s.count)||1)),
    dia:Math.max(0,Number(s&&s.dia)||0), eng:String((s&&s.eng)||'')
  })):[];
  const b=raw.boosters, boosterCount=Math.max(0,Math.min(8,Number(b&&b.count)||0));
  const boosters=boosterCount?{count:boosterCount,prop:Math.max(0,Number(b.prop)||0),dia:Math.max(0,Number(b.dia)||0),solid:!!b.solid,eng:String(b.eng||'')}:null;
  const crewed=!!((outer.vehicle?outer.crewed:raw.crewed)), fRaw=raw.fairing!=null?raw.fairing:(raw.physics&&raw.physics.fairing);
  const fairing=crewed?null:(['standard','none','heavy'].includes(fRaw)?fRaw:'standard');
  const cv=crewed?null:raw.cover||raw.physics&&raw.physics.cover, cover=cv&&cv.r>0?{r:+cv.r,l:+cv.l,n:+cv.n,nose:String(cv.nose)}:null; // OV-W5b: metres; null is the one that follows the rocket
  const outside=raw.outside&&Array.isArray(raw.outside.parts)?Object.assign({parts:raw.outside.parts},raw.outside.mat?{mat:raw.outside.mat}:null):null; // OV-B2: null keeps the fins it always had
  const craft=raw.craft&&raw.craft.body?raw.craft:null; // OV-B3: your own satellite under the nose cover
  return {stages,outside,craft,robot:!crewed&&raw.robot||null,adapter:crewed&&raw.adapter||null,tower:crewed&&!!raw.tower,kit:raw.kit||null,build:raw.build&&raw.build.parts?raw.build:null,craftOpen:!!raw.craftOpen,boosters,transferProp:Math.max(0,Number(raw.transferProp)||0),transferEng:String(raw.transferEng||''),crewed,fairing,cover,livery:raw.livery||outer.livery?Object.assign(defaultLivery(),raw.livery||outer.livery):curLivery()};
}
// Orbit/transfer presentation starts after every disposable launch element has done its job.
// Keep the final core stage (the insertion stage), transfer segment and payload/capsule, but never
// rebuild lower stages or strap-ons in the post-ascent worlds. Without this boundary the correctly
// detached launch hardware reappeared as a pristine full stack at the ascent -> orbit handoff.
function cape3dPostAscentVehicleSpec(source){
  const v=cape3dFlightVehicleSpec(source), last=v.stages.length?v.stages[v.stages.length-1]:null;
  return {stages:last?[Object.assign({},last)]:[],outside:v.outside&&last?Object.assign({},v.outside,{parts:v.outside.parts.filter(p=>p.st===v.stages.length-1&&!(OUT_PARTS[p.def]||{}).drop).map(p=>Object.assign({},p,{st:0}))}):null,craft:v.craft,robot:v.robot,adapter:v.adapter,build:v.stages.length>1?buildTop(v.build):v.build&&!v.boosters?v.build:null,craftOpen:!!v.craft,boosters:null,transferProp:v.transferProp,transferEng:v.transferEng,crewed:v.crewed,fairing:v.fairing?'none':null,livery:v.livery}; // the shroud was jettisoned on the way up
}
function cape3dVehicleVisualKey(source){
  const v=cape3dFlightVehicleSpec(source);
  return JSON.stringify({stages:v.stages.map(s=>[s.prop,s.count,s.dia,s.eng]),boosters:v.boosters?[v.boosters.count,v.boosters.prop,v.boosters.dia,v.boosters.solid,v.boosters.eng]:null,transferProp:v.transferProp,transferEng:v.transferEng,crewed:v.crewed,fairing:v.fairing,cover:v.cover,outside:v.outside,craft:v.craft,robot:v.robot,adapter:v.adapter,tower:v.tower,kit:v.kit,build:v.build,craftOpen:v.craftOpen,paint:[v.livery.body,v.livery.accent,v.livery.nose,v.livery.tank,state&&state.company||'']});
}
function cape3dCurrentVehicleSpec(){
  try{
    const m=curMission(), ride=rideStage(m); return cape3dFlightVehicleSpec({stages:state.stages,outside:state.outside,craft:craftOf(m)||modCargo(m),...vehicleExtras(m),fairing:curParts().fairing,boosters:boosterSpec(),transferProp:ride?ride.prop:0,transferEng:ride?ride.eng:'',crewed:!!(m&&m.crew>0),cover:coverDrawn(m)});
  }catch(e){ return cape3dFlightVehicleSpec({stages:[{prop:2,count:1,dia:1}],boosters:null,transferProp:0,crewed:false}); }
}
function cape3dCurrentVehicleShape(){ return buildVehicleShape(cape3dCurrentVehicleSpec()); }
// Signature + topology guard. A key-only check would miss a malformed/reparented mesh; a count-only
// check would accept a same-count design with different tank proportions. Requiring both prevents
// the separation loop from ever detaching the sole stale A-4 group for a multi-stage flight.
function cape3dRocketMatchesVehicle(rocket, source){
  if(!rocket||!rocket.userData) return false;
  const v=cape3dFlightVehicleSpec(source), groups=rocket.userData.stageGroups;
  if(!v.stages.length||!Array.isArray(groups)) return false;
  const expectedKinds=v.stages.map(()=>'stage').concat(v.transferProp>0?['transfer']:[]);
  const actualKinds=groups.map(sg=>sg&&sg.kind||'stage');
  const boosterCount=v.boosters?v.boosters.count:0;
  return rocket.userData.vehicleVisualKey===cape3dVehicleVisualKey(v) &&
    actualKinds.length===expectedKinds.length && actualKinds.every((k,i)=>k===expectedKinds[i]) &&
    Number(rocket.userData.boosterCount||0)===boosterCount && (!!rocket.userData.boosterGroup)===(boosterCount>0);
}
// Reference-driven visual classes. NASA sounding vehicles use portable rail/tube/tower
// launchers, conventional orbital vehicles add a strongback and commodity connections,
// and heavy stacks need the full flame-trench / umbilical / suppression complex.
function cape3dVehicleDetailProfile(shape, options){
  const s=shape||{}, h=Number(s.totalH)||((s.segs||[]).reduce((n,v)=>n+(v.h||0),0)), w=Number(s.maxW)||Math.max(0,...(s.segs||[]).map(v=>v.w||0));
  const boosters=s.boosters&&s.boosters.count||0, methane=!!(options&&options.methane);
  const kind=(methane&&h>=150)||h>=220||w>=34?'superheavy':(h>=145||boosters>=4?'heavy':(h>=78?'orbital':'sounding'));
  return {kind,height:h,width:w,rail:kind==='sounding',tower:kind==='heavy'||kind==='superheavy',strongback:kind==='orbital',armCount:kind==='superheavy'?4:(kind==='heavy'?3:(kind==='orbital'?2:0)),tankCount:kind==='superheavy'?3:(kind==='heavy'?3:(kind==='orbital'?2:0)),lightningMasts:kind==='superheavy'||kind==='heavy'?3:(kind==='orbital'?2:1),deluge:kind==='heavy'||kind==='superheavy',flaps:kind==='superheavy',stringers:kind==='sounding'?0:(kind==='superheavy'?0:4),ringCount:kind==='sounding'?1:(kind==='orbital'?2:3)};
}
function cape3dCurrentVehicleDetailProfile(){
  let methane=false;
  try{ methane=!!(state&&state.stages&&state.stages.some(s=>String(s.eng||'').includes('methalox'))); }catch(e){}
  return cape3dVehicleDetailProfile(cape3dCurrentVehicleShape(),{methane});
}
// Graphics pass (2026-11-15) -- presentation only, no game state. Facade textures give every
// facility readable floors/bays by day and lit windows by night; the sky dome replaces the flat
// clear colour with a horizon-to-zenith gradient and a sun glow; the shoreline gets sand, shallows
// and a foam line so the coast stops reading as a ruled edge.
function cape3dFacadeTextures(){
  if(cape3dFacadeTextures._cache) return cape3dFacadeTextures._cache;
  const bays=4, cell=64, size=bays*cell, wall=document.createElement('canvas'), glow=document.createElement('canvas');
  wall.width=wall.height=glow.width=glow.height=size;
  const w=wall.getContext('2d'), g=glow.getContext('2d'); if(!w||!g) return null;
  w.fillStyle='#ffffff'; w.fillRect(0,0,size,size); g.fillStyle='#000000'; g.fillRect(0,0,size,size);
  const lit=[1,0,2,1, 0,1,1,0, 2,1,0,1, 1,0,1,2];
  for(let r=0;r<bays;r++) for(let c=0;c<bays;c++){
    const x=c*cell, y=r*cell, k=lit[r*bays+c];
    w.fillStyle='rgba(0,0,0,.18)'; w.fillRect(x,y,2,cell); w.fillRect(x,y+cell-3,cell,3);
    w.fillStyle='rgba(255,255,255,.12)'; w.fillRect(x+2,y,2,cell-3);
    w.fillStyle='#46627a'; w.fillRect(x+10,y+15,cell-18,28);
    w.fillStyle='rgba(190,228,246,.45)'; w.fillRect(x+10,y+15,cell-18,7);
    w.fillStyle='rgba(0,0,0,.22)'; w.fillRect(x+10+(cell-18)/2-1,y+15,2,28);
    if(k){ g.fillStyle=k===2?'#9ddcff':'#ffd9a0'; g.fillRect(x+10,y+15,cell-18,28); g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(x+10+(cell-18)/2-1,y+15,2,28); }
  }
  const mk=cv=>{ const tx=new THREE.CanvasTexture(cv); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; if('colorSpace' in tx) tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4; return tx; };
  return (cape3dFacadeTextures._cache={wall:mk(wall),glow:mk(glow),bays});
}
function cape3dFacadeMaterial(color, faceWidth, height, materials){
  const tx=cape3dFacadeTextures(); if(!tx) return cape3dMaterial(color,.74,.3);
  const rx=Math.max(1,Math.round(faceWidth/24))/tx.bays, ry=Math.max(1,Math.round(height/17))/tx.bays;
  const map=tx.wall.clone(), glow=tx.glow.clone(); map.repeat.set(rx,ry); glow.repeat.set(rx,ry); map.needsUpdate=true; glow.needsUpdate=true;
  const m=new THREE.MeshStandardMaterial({color,map,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:.04,roughness:.72,metalness:.18});
  if(materials){ (materials.facades=materials.facades||[]).push(m); }
  return m;
}
const CAPE3D_FACILITY_WALL={vab:0xc3ccd3,lab:0x7e9cb3,prod:0x8795a0,admin:0xa9b7c1,control:0x5c7f9b};
function cape3dConcreteTexture(repeatX,repeatY){ const tx=cape3dCanvasTexture((ctx,w,h)=>{
  // Even, lightly weathered slab concrete with expansion joints. The photographic pavement albedo
  // carries large asphalt blotches that tile into a visible polka-dot pattern on pads and aprons.
  ctx.fillStyle='#d9d6cf'; ctx.fillRect(0,0,w,h); let seed=7; const rnd=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
  for(let i=0;i<2600;i++){ const v=rnd(); ctx.fillStyle=v>.5?'rgba(255,255,255,.05)':'rgba(40,36,30,.06)'; ctx.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2); }
  for(let i=0;i<9;i++){ const x=rnd()*w,y=rnd()*h,r=20+rnd()*46,g=ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(70,64,54,.10)'); g.addColorStop(1,'rgba(70,64,54,0)'); ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2); }
  ctx.fillStyle='rgba(30,28,24,.30)'; for(const q of [0,w/2]){ ctx.fillRect(q,0,2,h); ctx.fillRect(0,q,w,2); }
  ctx.fillStyle='rgba(255,255,255,.14)'; for(const q of [0,w/2]){ ctx.fillRect(q+2,0,1,h); ctx.fillRect(0,q+2,w,1); }
},repeatX,repeatY); if('colorSpace' in tx) tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4; return tx; }
// Graphics pass 2 (2026-11-16): the country beyond the fence. A fixed, authored-by-seed map of the
// surrounding district -- pine flatwoods and scrub, a barrier-island lagoon with marsh, citrus/farm
// blocks, a small town, a highway and causeway, a skid-strip runway, and a "missile row" of older pads
// along the coast (the real Cape's layout). It is the SAME place every launch and every campaign: every
// feature is placed in world metres from one fixed seed, never from game state or the clock.
// The painter can render any rectangle of that one world, so the district is drawn twice: the whole
// 16 x 24 km at ~8-12 m per texel, and the 6 x 9 km around the site again at ~3-4 m per texel with
// extra close-range detail (tree canopies, crop rows, lane markings, roofs). The centre is masked out
// so the authored site is untouched, and each layer's outer edge fades into what lies beneath it.
// Ground haze (FogExp2 density). Was .00038, which hid everything past ~3 km; this keeps aerial
// perspective but lets the district read out to ~10 km.
const CAPE3D_HAZE=.00011;
const CAPE3D_REGION={width:16000,depth:24000,size:2048,siteX:CAPE3D_SITE_CENTER.x,siteZ:CAPE3D_SITE_CENTER.z,holeX:Math.max(1450,Math.round(CAPE3D_SITE_CENTER.halfX/.6)),holeZ:Math.max(1150,Math.round(CAPE3D_SITE_CENTER.halfZ/.6)),nearWidth:6000,nearDepth:9000,seed:5521};
function cape3dRegionTexture(coastX,roadZ,rect){
  const R=CAPE3D_REGION, S=R.size, cv=document.createElement('canvas'); cv.width=cv.height=S; const ctx=cv.getContext('2d'); if(!ctx) return null;
  const W=(rect&&rect.width)||R.width, D=(rect&&rect.depth)||R.depth, fine=!!(rect&&rect.fine);
  const x0=coastX-W, z0=R.siteZ-D*.5, mx=S/W, mz=S/D, mm=(mx+mz)*.5, X=x=>(x-x0)*mx, Z=z=>(z-z0)*mz, rnd=mulberry(R.seed);
  // World extent of the WHOLE district: features are always generated over this, whatever rect is drawn.
  const gx0=coastX-R.width, gz0=R.siteZ-R.depth*.5;
  const seen=(x,z,pad)=>x>x0-pad&&x<coastX+pad&&z>z0-pad&&z<z0+D+pad;
  const ell=(x,z,rx,rz,rot)=>{ ctx.beginPath(); ctx.ellipse(X(x),Z(z),rx*mx,rz*mz,rot||0,0,7); };
  const box=(x,z,w,d)=>ctx.fillRect(X(x),Z(z),w*mx,d*mz);
  const lagoonX=z=>cape3dLagoon(z,coastX).x, lagoonW=z=>cape3dLagoon(z,coastX).w;
  // 1. vegetation mosaic
  const veg=['38,74,44','54,92,52','104,112,62','136,160,84','88,118,60','176,164,112'], woods=[];
  for(let i=0;i<340;i++){ const x=gx0+rnd()*R.width, z=gz0+rnd()*R.depth, r=260+rnd()*1500, ci=Math.floor(rnd()*veg.length), c=veg[ci], a=(.3+rnd()*.32)*(ci>=3?.55:1); if(ci<2) woods.push([x,z,r]);
    if(!seen(x,z,r)) continue; const px=X(x), py=Z(z), pr=r*mm, g=ctx.createRadialGradient(px,py,0,px,py,pr); g.addColorStop(0,'rgba('+c+','+a+')'); g.addColorStop(.7,'rgba('+c+','+a*.6+')'); g.addColorStop(1,'rgba('+c+',0)'); ctx.fillStyle=g; ctx.fillRect(px-pr,py-pr,pr*2,pr*2); }
  // 2. farm and citrus blocks west of the lagoon
  const crops=['#7f9a4e','#93a95a','#6b8a46','#b3a56a','#a08d5a','#5f7f44','#8aa364','#c2b77e'];
  for(let fz=gz0+300;fz<gz0+R.depth-300;fz+=430){ for(let fx=gx0+500;fx<coastX-3000;fx+=560){
    const skip=rnd()<.3, crop=crops[Math.floor(rnd()*crops.length)], rows=rnd()>.5, orchard=rnd()>.6;
    if(skip||fx>lagoonX(fz)-1300||fx>cape3dCoastAt(fz,coastX)-7000||!seen(fx+260,fz+196,400)) continue; const w=520*mx, h=392*mz, px=X(fx), py=Z(fz);
    ctx.fillStyle=crop; ctx.globalAlpha=.78; ctx.fillRect(px,py,w,h); ctx.globalAlpha=1;
    if(fine&&orchard){ ctx.fillStyle='rgba(30,62,30,.6)'; for(let ox=14;ox<520;ox+=22) for(let oz=14;oz<392;oz+=22){ ctx.beginPath(); ctx.arc(px+ox*mx,py+oz*mz,7*mm,0,7); ctx.fill(); } }
    else { ctx.fillStyle='rgba(30,50,26,.22)'; const step=Math.max(4,(fine?13:0)*mm); for(let k=3;k<(rows?h:w);k+=step){ if(rows) ctx.fillRect(px,py+k,w,Math.max(1,step*.3)); else ctx.fillRect(px+k,py,Math.max(1,step*.3),h); } }
    ctx.strokeStyle='rgba(34,58,34,.7)'; ctx.lineWidth=Math.max(1.5,9*mm); ctx.strokeRect(px,py,w,h); } }
  // 3. lagoon with shallows and marsh
  const bank=side=>{ const pts=[]; for(let z=gz0-200;z<=gz0+R.depth+200;z+=120) pts.push([X(lagoonX(z)+side*lagoonW(z)*.5),Z(z)]); return pts; };
  ctx.beginPath(); bank(-1).concat(bank(1).reverse()).forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath();
  ctx.lineJoin='round'; ctx.strokeStyle='rgba(74,104,72,.75)'; ctx.lineWidth=230*mm; ctx.stroke(); ctx.strokeStyle='rgba(126,186,180,.75)'; ctx.lineWidth=85*mm; ctx.stroke(); ctx.fillStyle='#2f6c84'; ctx.fill();
  for(let i=0;i<520;i++){ const z=gz0+rnd()*R.depth, side=rnd()>.5?1:-1, x=lagoonX(z)+side*(lagoonW(z)*.5+60+rnd()*520), pond=rnd()>.8, rx=20+rnd()*70, rz=20+rnd()*90; if(!seen(x,z,120)) continue; ctx.fillStyle=pond?'rgba(52,112,128,.85)':'rgba(40,70,52,.55)'; ell(x,z,rx,rz); ctx.fill(); }
  for(let i=0;i<14;i++){ const x=gx0+800+rnd()*(R.width-7600), z=gz0+600+rnd()*(R.depth-1200), r=90+rnd()*230, rot=rnd()*3; if(!seen(x,z,400)) continue; ctx.fillStyle='#356f86'; ell(x,z,r,r*.7,rot); ctx.fill(); ctx.strokeStyle='rgba(120,180,170,.6)'; ctx.lineWidth=Math.max(2,14*mm); ctx.stroke(); }
  // 4. town on the far shore
  const tx0=coastX-9700, tz0=R.siteZ-2700, tw=2300, td=4300; ctx.fillStyle='rgba(150,150,138,.5)'; box(tx0,tz0,tw,td);
  for(let bx=tx0;bx<tx0+tw;bx+=115) for(let bz=tz0;bz<tz0+td;bz+=150){ const empty=rnd()<.16, q=rnd(); if(empty) continue; ctx.fillStyle=q>.7?'#c9c5b8':(q>.4?'#a9a59a':(q>.15?'#8f6f5c':'#5d7b4f')); box(bx+12,bz+12,91,126); }
  // Close-range canopy texture: individual crowns in the wooded patches, drawn only on the fine layer.
  if(fine){ const tr=mulberry(R.seed+77); for(let i=0;i<26000;i++){ const w=woods[Math.floor(tr()*woods.length)], a=tr()*6.283, d=Math.sqrt(tr())*w[2]*.8, x=w[0]+Math.cos(a)*d, z=w[1]+Math.sin(a)*d, r=5+tr()*8, shade=tr(); if(!seen(x,z,20)||Math.abs(x-lagoonX(z))<lagoonW(z)*.5+40) continue; ctx.fillStyle='rgba(12,30,16,.35)'; ell(x+5,z+5,r,r); ctx.fill(); ctx.fillStyle=shade>.6?'rgba(58,104,56,.9)':(shade>.25?'rgba(40,82,46,.9)':'rgba(74,112,58,.9)'); ell(x,z,r,r); ctx.fill(); } }
  // 5. roads: highway, causeway to the west gate, coastal service road
  const road=(pts,w,col)=>{ ctx.beginPath(); pts.forEach((q,i)=>i?ctx.lineTo(X(q[0]),Z(q[1])):ctx.moveTo(X(q[0]),Z(q[1]))); ctx.lineCap='round'; ctx.setLineDash([]); ctx.strokeStyle='rgba(206,198,170,.55)'; ctx.lineWidth=(w+10)*mm; ctx.stroke(); ctx.strokeStyle=col||'#4d5357'; ctx.lineWidth=Math.max(1.6,w*mm); ctx.stroke();
    if(fine&&w>=20){ ctx.strokeStyle='rgba(236,226,170,.45)'; ctx.lineWidth=Math.max(1,1.2*mm); ctx.setLineDash([9*mm,12*mm]); ctx.stroke(); ctx.setLineDash([]); } };
  const hw=[]; for(let z=gz0;z<=gz0+R.depth;z+=300) hw.push([cape3dCoastAt(z,coastX)-7050+260*Math.sin(z/4100),z]); road(hw,26);
  road([[capeWorldPoint(-1.2,ISO_AV).x,roadZ],[coastX-3600,roadZ],[coastX-4300,roadZ+120],[coastX-6100,roadZ+120],[coastX-7050,roadZ+60],[tx0+tw,roadZ+60]],22);
  const along=(dx,za,zb)=>{ const pts=[]; for(let z=za;(zb>za?z<=zb:z>=zb);z+=(zb>za?250:-250)) pts.push([cape3dCoastAt(z,coastX)-dx,z]); return pts; };
  road(along(430,gz0+400,R.siteZ-1250),16); road(along(430,R.siteZ+1250,gz0+R.depth-400),16);
  road(along(3600,roadZ,R.siteZ-5600),16);
  // 6. missile row: older pads strung along the coast north and south of the centre
  for(let k=0;k<13;k++){ const z=(k<7?R.siteZ-2300-k*1380:R.siteZ+2300+(k-7)*1500)+(rnd()-.5)*300, cz=cape3dCoastAt(z,coastX), px=cz-190-rnd()*60, r=95+rnd()*55;
    road([[cz-430,z],[px,z]],13); ctx.fillStyle='#bdb8a9'; ell(px,z,r,r); ctx.fill();
    ctx.fillStyle='rgba(50,46,42,.6)'; ell(px+r*.2,z,r*.35,r*.35); ctx.fill();
    if(fine){ ctx.strokeStyle='rgba(90,86,78,.7)'; ctx.lineWidth=Math.max(1,2*mm); ell(px,z,r*.72,r*.72); ctx.stroke(); ctx.fillStyle='#3d4347'; box(px+r*.1,z-9,r*.5,18); ctx.fillStyle='#8d9296'; box(px-r*.55,z-r*.5,26,26); ctx.fillStyle='#e4e7e9'; ell(px-r*.2,z+r*.55,13,13); ctx.fill(); ell(px+r*.1,z+r*.62,13,13); ctx.fill(); }
    ctx.fillStyle='#d8d4c8'; box(px-r*1.9,z-40,70,80); ctx.fillStyle='#8d9296'; box(cz-640,z-90,120,160); }
  // 7. skid strip
  ctx.save(); ctx.translate(X(cape3dCoastAt(R.siteZ-4300,coastX)-3300),Z(R.siteZ-4300)); ctx.rotate(-.5); const rl=3100*mz, rw=70*mx*1.6;
  ctx.fillStyle='rgba(186,180,150,.7)'; ctx.fillRect(-rw*2.2,-rl*.55,rw*4.4,rl*1.1); ctx.fillStyle='#43484c'; ctx.fillRect(-rw*.5,-rl*.5,rw,rl);
  ctx.fillStyle='#e9e9e2'; for(let q=-rl*.46;q<rl*.46;q+=110*mz) ctx.fillRect(-Math.max(.6,2.5*mx),q,Math.max(1.2,5*mx),55*mz); ctx.fillRect(-rw*.4,-rl*.49,rw*.8,Math.max(3,20*mz)); ctx.fillRect(-rw*.4,rl*.49-Math.max(3,20*mz),rw*.8,Math.max(3,20*mz));
  ctx.fillStyle='#55595c'; ctx.fillRect(rw*.5,-rl*.1,rw*2.4,rl*.16); ctx.fillStyle='#c9c5b8'; ctx.fillRect(rw*2.2,-rl*.07,rw*.9,rl*.1); ctx.restore();
  // 8. masks: keep the authored site clear, and fade the far edges into whatever lies beneath
  ctx.globalCompositeOperation='destination-out';
  ctx.save(); ctx.translate(X(R.siteX),Z(R.siteZ)); ctx.scale(R.holeX*mx,R.holeZ*mz); const hole=ctx.createRadialGradient(0,0,0,0,0,1); hole.addColorStop(0,'rgba(0,0,0,1)'); hole.addColorStop(.74,'rgba(0,0,0,1)'); hole.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=hole; ctx.beginPath(); ctx.arc(0,0,1,0,7); ctx.fill(); ctx.restore();
  const edge=S*.1; let eg=ctx.createLinearGradient(0,0,edge,0); eg.addColorStop(0,'rgba(0,0,0,1)'); eg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=eg; ctx.fillRect(0,0,edge,S);
  eg=ctx.createLinearGradient(0,0,0,edge); eg.addColorStop(0,'rgba(0,0,0,1)'); eg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=eg; ctx.fillRect(0,0,S,edge);
  eg=ctx.createLinearGradient(0,S,0,S-edge); eg.addColorStop(0,'rgba(0,0,0,1)'); eg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=eg; ctx.fillRect(0,S-edge,S,edge);
  /* the seaward edge too: where a headland reaches past the map, the paint fades instead of ending in a line */
  eg=ctx.createLinearGradient(S,0,S-edge*.6,0); eg.addColorStop(0,'rgba(0,0,0,1)'); eg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=eg; ctx.fillRect(S-edge*.6,0,edge*.6,S);
  ctx.globalCompositeOperation='source-over';
  const tx=new THREE.CanvasTexture(cv); if('colorSpace' in tx) tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8; return tx;
}
// Earth surface detail for a 2K photo map seen from 100 km (≈20 km per texel): km-scale albedo variation
// over land and a drifting procedural cloud deck, injected into the existing material (Basic or Standard)
// so every existing opacity/map/colour code path keeps working. kmPerUnit maps object space to kilometres
// (1/1000 for the metre-scale ascent globe, 6371/355 for the orbit diagram), so both globes share one cloud
// field. uDetail fades the fine variation with altitude; the clouds stay.
function cape3dEarthDetail(material,kmPerUnit){
  if(!material) return null; const u={uDetail:{value:1},uClouds:{value:1},uTime:{value:0},uKm:{value:kmPerUnit}};
  material.userData.earthDetail=u; material.customProgramCacheKey=()=>'ov-earth-detail';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vObjPos;').replace('#include <begin_vertex>','#include <begin_vertex>\nvObjPos=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vObjPos; uniform float uDetail,uClouds,uTime,uKm;'+CINE_NOISE_GLSL)
      .replace('#include <map_fragment>',`#include <map_fragment>
        { vec3 P=vObjPos*uKm;
          float land=smoothstep(.0,.12,(diffuseColor.r+diffuseColor.g)*.5-diffuseColor.b);
          float d=fbm(P/9.0)*.6+fbm(P/2.3)*.4; diffuseColor.rgb*=1.0+(d-.5)*.6*uDetail*(.3+.7*land);
          float c=fbm(P/170.0+vec3(uTime*.0006,0.0,0.0))*.6+fbm(P/42.0)*.4; float cov=smoothstep(.55,.72,c)*uClouds;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.98),cov*.85); }`);
  };
  material.needsUpdate=true; return u;
}
// Heat shimmer: real screen-space refraction. Just before the strip draws, onBeforeRender copies what has
// been rendered so far into a FramebufferTexture; the strip (a cylindrical billboard down the exhaust axis)
// re-samples it with a scrolling-noise offset, before the flame and the smoke are drawn. Only meaningful in air (dense, hot-gas index gradients),
// High/Ultra only, and it switches itself off for good if the copy is unsupported.
function cape3dShimmerStrength(altitudeM,plume,vacuum){ const a=Math.max(0,Number(altitudeM)||0); return Math.max(0,Math.min(1,Number(plume)||0))*Math.exp(-a/2500)*(1-Math.max(0,Math.min(1,Number(vacuum)||0))); }
function cape3dHeatShimmer(){
  if(typeof THREE.FramebufferTexture!=='function') return null;
  const tex=new THREE.FramebufferTexture(4,4), res=new THREE.Vector2(4,4);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,uniforms:{uScene:{value:tex},uRes:{value:res},uTime:{value:0},uStrength:{value:0}},
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:CINE_NOISE_GLSL+`uniform sampler2D uScene; uniform vec2 uRes; uniform float uTime,uStrength; varying vec2 vUv;
      void main(){ float edge=smoothstep(0.0,.3,vUv.x)*smoothstep(1.0,.7,vUv.x)*smoothstep(0.0,.12,vUv.y)*smoothstep(1.0,.55,vUv.y);
        vec2 n=vec2(fbm(vec3(vUv*vec2(5.0,9.0)+vec2(0.0,uTime*2.6),uTime*.7)),fbm(vec3(vUv*vec2(5.0,9.0)+vec2(3.1,uTime*2.6),uTime*.7+4.0)))-.5;
        vec2 uv=gl_FragCoord.xy/uRes+n*uStrength*edge*.008; gl_FragColor=vec4(texture2D(uScene,uv).rgb,edge*step(.001,uStrength)); }`});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat); mesh.geometry.translate(0,.5,0); mesh.name='cape3d_heat_shimmer'; mesh.renderOrder=CINE_AIR_ORDER-1; /* before the flame: over it, it bent the flame itself to and fro */ mesh.frustumCulled=false; mesh.visible=false;
  const state={mesh,tex,res,ok:true,size:new THREE.Vector2()};
  mesh.onBeforeRender=renderer=>{
    if(!state.ok) return;
    try{ renderer.getDrawingBufferSize(state.size); if(state.size.x!==res.x||state.size.y!==res.y){ state.tex.dispose(); state.tex=new THREE.FramebufferTexture(state.size.x,state.size.y); mat.uniforms.uScene.value=state.tex; res.copy(state.size); }
      if(Number(THREE.REVISION)>=165) renderer.copyFramebufferToTexture(state.tex); else renderer.copyFramebufferToTexture(new THREE.Vector2(0,0),state.tex); }
    catch(e){ state.ok=false; mesh.visible=false; }
  };
  return state;
}
// ---- Flight Earth (realism pass) ----
// One shader for both flight globes (metre-scale ascent Earth and the orbit diagram): sun-lit day map with a
// twilight terminator, city lights on the night side, the real cloud map (with fine noise breakup up close),
// ocean sun-glint/sheen from the water mask, fine land detail near the ground, and an atmospheric limb haze.
// kmPerUnit maps object space to km for the procedural detail. Maps load lazily on first use; Low uses the
// 2K day map, no night map and procedural clouds.
/* How far the world's towns have been lit, 0 to 1. */
const earthEra=()=>clampA(((state&&state.year||1970)-1920)/85,.12,1);
function cape3dEarthTex(id,linear,grey){ if(typeof map3dPhotoTexture!=='function') return null; const t=map3dPhotoTexture(id); if(t&&linear&&t.colorSpace!==THREE.NoColorSpace){ t.colorSpace=THREE.NoColorSpace; if(grey) t.format=THREE.RedFormat; /* one channel: a quarter of the memory */ t.needsUpdate=!!(t.image&&t.image.width); } if(t) t.anisotropy=8; return t; }
function cape3dTexReady(t){ return !!(t&&t.image&&(t.image.width||t.image.naturalWidth)); }
// Sun direction for the flight globe: the flight's own day/night flag decides which side of the terminator
// the launch site is on (a night launch climbs over a dark, city-lit Earth); azimuth follows the Cape key light.
function cape3dFlightSunDir(night,az){ const e=night?-.62:.72, a=Number(az)||-.9; return {x:Math.cos(e)*Math.cos(a),y:Math.sin(e),z:Math.cos(e)*Math.sin(a)}; }
// Weather seen from space: a randomised cloud shell a few kilometres above the flight globes (ascent and
// orbit), over the photographic map's own clouds (which are thinned while it is on). Domain-warped noise
// gives swirling frontal systems, latitude bands give the equatorial convergence belt, the clear
// subtropics and the stormy mid-latitudes, and the same coverage shades the ground beneath. A new seed and
// coverage are drawn for every launch, so no two flights see the same sky. Presentation only.
const CAPE3D_CLOUD_SHELL_GLSL=`
float ovCloudField(vec3 dir,float seed){
  vec3 P=dir*6.371, S=vec3(seed,seed*1.7,seed*.61);
  vec3 w=vec3(fbm(P*1.15+S),fbm(P*1.15+S+5.2),fbm(P*1.15+S+9.7))-.5;
  vec3 Q=P+w*1.25;
  float f=fbm(Q*.8+S)*.52+fbm(Q*2.6+S*1.3)*.28+fbm(Q*9.0+S*.7)*.14+fbm(Q*34.0)*.06;
  float lat=abs(dir.y);
  f+=.07*exp(-ovSq(lat/.12))-.09*exp(-ovSq((lat-.42)/.13))+.07*exp(-ovSq((lat-.8)/.14));
  return f;
}`;
const EARTH_NIGHT_GLSL=`
/* OV-W7: what lights the dark side. uMoon: where the Moon stands, uMoonK: how full it is, uEra: 0 to 1, how far towns have been lit. */
uniform sampler2D uNight; uniform vec3 uMoon; uniform float uMoonK,uEra,uNightOn;
float ovLit(float x){ float t=(1.0-uEra)*.34; return max(0.0,x-t)/(1.0-t)*(.45+.55*uEra); } /* small places had no lamps to be seen from above in the early years */
vec3 ovNight(vec3 N){ return vec3(.034,.045,.072)+vec3(.62,.74,1.0)*max(dot(N,normalize(uMoon))+.06,0.0)*uMoonK*.25; } /* the stars and the air itself, then the Moon */
vec3 ovDusk(float ndl){ return vec3(.10,.15,.30)*smoothstep(-.24,-.02,ndl)*smoothstep(.16,-.02,ndl); } /* the sky still glows where the Sun has just gone */
`;
const CAPE3D_CLOUD_SHELL_LIFT_KM=9;
function cape3dCloudShell(earth,radius,kmPerUnit,segW,segH){
  const em=earth&&earth.material, u=em&&em.userData&&em.userData.earthDetail; if(!u||!u.uShellSeed) return null;
  const su={uSun:u.uSun,uOpacity:u.uOpacity,uSeed:u.uShellSeed,uCover:u.uShellCover,uNight:u.uNight,uMoon:u.uMoon,uMoonK:u.uMoonK,uEra:u.uEra,uNightOn:u.uNightOn,uWeather:u.uWeather,uWeatherOn:u.uWeatherOn,uCloudShift:u.uCloudShift};
  const m=new THREE.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,fog:false,vertexShader:CLOUD_SHELL_VS,fragmentShader:CINE_NOISE_GLSL+EARTH_NIGHT_GLSL+WEATHER_GLSL+CLOUD_SHELL_FS});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(radius+CAPE3D_CLOUD_SHELL_LIFT_KM/kmPerUnit,segW||192,segH||112),m);
  shell.name='cape3d_cloud_shell'; shell.renderOrder=(earth.renderOrder||0)+1; shell.frustumCulled=false; earth.add(shell);
  weatherWatch(earth); return shell;
}
// A new sky for every launch.
function cape3dRandomiseCloudShells(root,rng){
  const r=rng||Math.random; (root&&root.userData.cloudShells||[]).forEach(sh=>{ const u=sh.material.uniforms; u.uSeed.value=r()*997; u.uCover.value=.46+r()*.1; });
}
function cape3dEarthMaterial(kmPerUnit,opaque){
  const u={uDay:{value:null},uNight:{value:null},uClouds:{value:null},uOcean:{value:null},uSun:{value:new THREE.Vector3(.4,.6,.5).normalize()},uMoon:{value:new THREE.Vector3(-.35,.8,.48).normalize()},uMoonK:{value:.55},uEra:{value:.6},uOpacity:{value:opaque?1:0},uReady:{value:0},uNightOn:{value:0},uCloudMapOn:{value:0},uOceanOn:{value:0},uDetail:{value:1},uClouds2:{value:1},uTime:{value:0},uKm:{value:kmPerUnit},uCloudShift:{value:0},uRim:{value:opaque?.42:.15},uFallback:{value:new THREE.Color(0x1d4f7a)},uWeather:{value:null},uWeatherOn:{value:0},uShellSeed:{value:17.3},uShellCover:{value:.52},uGround:{value:null},uWet:{value:null},uNear:{value:new THREE.Vector3()},uSlot:{value:new Float32Array(25)},uFine:{value:0},uPhoto:{value:0}};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:!opaque,depthWrite:!!opaque,fog:false,
    vertexShader:`varying vec2 vUv; varying vec3 vObjPos; varying vec3 vWN; varying vec3 vWP; varying vec3 vSunO; uniform vec3 uSun; void main(){ vUv=uv; vObjPos=position; vSunO=transpose(mat3(modelMatrix))*uSun; vWN=normalize(mat3(modelMatrix)*normal); vec4 wp=modelMatrix*vec4(position,1.0); vWP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader:CINE_NOISE_GLSL+EARTH_NIGHT_GLSL+WEATHER_GLSL+GROUND_GLSL+`uniform float uFine,uPhoto; uniform sampler2D uDay,uClouds,uOcean; uniform vec3 uSun,uFallback; uniform float uOpacity,uReady,uCloudMapOn,uOceanOn,uDetail,uClouds2,uTime,uKm,uRim;
      varying vec2 vUv; varying vec3 vObjPos; varying vec3 vWN; varying vec3 vWP; varying vec3 vSunO;
      void main(){
        vec3 N=normalize(vWN), V=normalize(cameraPosition-vWP), L=normalize(uSun); float ndl=dot(N,L); vec3 P=vObjPos*uKm;
        vec3 day=uReady>.5?texture2D(uDay,vUv).rgb:uFallback;
        float ocean=uOceanOn>.5?texture2D(uOcean,vUv).r:smoothstep(.0,.08,day.b-max(day.r,day.g)*.9);
        vec2 tile=vec2(vUv.x*40.0,(1.0-vUv.y)*20.0); float near=ovNear(tile); { vec3 g=texture2D(uGround,tile/5.0).rgb; float w=texture2D(uWet,tile/5.0).r; day=mix(day,g,near); ocean=mix(ocean,w,near); }
        if(uPhoto>.5) day=mix(day*1.55+vec3(.004,.005,.004),day*1.35+vec3(.004,.022,.062),ocean); /* the photograph is dark, and its open sea nearly black */
        float c;
        if(uWeatherOn>.5) c=0.0; /* they are all in the layer above */
        else if(uCloudMapOn>.5){ c=texture2D(uClouds,vUv+vec2(uCloudShift,0.0)).r; c=smoothstep(.10,.85,c); c*=mix(1.0,.72+.56*fbm(P/16.0),uDetail); }
        else { float f=fbm(P/170.0+vec3(uTime*.0006,0.0,0.0))*.6+fbm(P/42.0)*.4; c=smoothstep(.55,.72,f)*.85; }
        c=clamp(c*uClouds2,0.0,1.0);
        float d=fbm(P/9.0)*.6+fbm(P/2.3)*.4; day*=1.0+(d-.5)*.5*uDetail*(1.0-ocean)*(1.0-near*.8);
        if(uFine>.01) day*=1.0+(fbm(P/.9)*.6+fbm(P/.33)*.4-.5)*.5*uFine*near*(1.0-ocean); /* finer than a pixel of the picture */
        if(uPhoto<.5) day=mix(day,day*vec3(.72,.88,1.05),ocean*.55);
        float lit=smoothstep(-.06,.24,ndl), band=exp(-ovSq((ndl-.03)/.13));
        vec3 sunCol=mix(vec3(1.0),vec3(1.0,.52,.30),band*.85);
        vec3 dark=(ovNight(N)+ovDusk(ndl))*(1.0-lit); float grey=dot(day,vec3(.3,.55,.15)); float sunny=uWeatherOn>.5?ovCloudShade(vUv,normalize(vObjPos),normalize(vSunO)):1.0; vec3 ground=(day*mix(vec3(.80,.94,1.18),sunCol,sunny)*sunny*lit*1.08+mix(vec3(grey)*1.25,day,.30)*dark)*(1.0-c*.38); /* there is little colour to be seen in the dark */
        /* The Sun on the sea: thousands of small waves, each a mirror. How far they lean depends on the wind, which is not the same everywhere. */
        vec3 H=normalize(L+V); float nh=max(dot(N,H),.05), nv=max(dot(N,V),.06), tn=(1.0-nh*nh)/(nh*nh), wind=fbm(P/95.0+vec3(3.7))*.7+fbm(P/21.0)*.3;
        float s2=mix(.010,.046,smoothstep(.32,.68,wind)), fr=.02+.98*pow(1.0-max(dot(V,H),0.0),5.0), glint=fr*exp(-tn/s2)/(s2*nh*nh*nh*nh*nv*4.0);
        ground+=mix(vec3(1.0,.95,.86),vec3(1.0,.62,.34),band)*min(glint*2.4,1.9)*ocean*(1.0-c)*sunny*sunny*smoothstep(-.02,.10,ndl);
        ground+=vec3(.16,.27,.46)*pow(1.0-nv,4.0)*.55*ocean*lit; /* and the sky in it, at a low angle */
        ground=ground*(1.0-.07*lit)+vec3(.020,.042,.085)*lit*(.6+.4/max(nv,.25))*uPhoto; /* the air between */
        { float mh=max(dot(N,normalize(normalize(uMoon)+V)),0.0); ground+=vec3(.62,.74,1.0)*pow(mh,90.0)*.30*uMoonK*ocean*(1.0-c)*(1.0-lit); } /* the Moon on the sea */
        vec3 col=mix(ground,vec3(.97,.98,1.0)*(sunCol*lit*1.12+dark*1.2),c*.93);
        if(uNightOn>.5){ float x=ovLit(texture2D(uNight,vUv).r), halo=ovLit(texture2D(uNight,vUv,4.5).r), on=smoothstep(.02,-.14,ndl);
          float grain=mix(1.0,.22+2.3*pow(smoothstep(.34,.74,fbm(P/.38)*.6+fbm(P/1.7)*.4),1.6),uDetail*.85); /* streets and parks, finer than the picture */
          col+=(mix(vec3(1.0,.64,.32),vec3(1.0,.85,.62),smoothstep(.25,.95,x))*pow(x,1.7)*1.3*grain+vec3(1.0,.62,.30)*halo*.10)*on*(1.0-c*.80); }
        float f=pow(1.0-max(dot(N,V),0.0),3.0); vec3 atm=vec3(.24,.48,.95)*smoothstep(-.3,.35,ndl);
        col=mix(col,atm,f*uRim)+atm*f*uRim*.4;
        gl_FragColor=vec4(col,uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  m.userData.earthDetail=u; m.userData.isFlightEarth=true; return m;
}
// Bind the maps the current graphics tier wants (lazily) and report readiness.
function cape3dSyncEarthMaterial(mat,tier){
  const u=mat&&mat.userData&&mat.userData.earthDetail; if(!u||!mat.userData.isFlightEarth) return false;
  const low=!tier||!tier.shaderPlume, day=cape3dEarthTex(low?'earth':'earth_day8k',false); u.uPhoto.value=low?0:1; u.uEra.value=earthEra();
  u.uDay.value=day; u.uReady.value=cape3dTexReady(day)?1:0;
  if(!low){ const n=cape3dEarthTex('earth_night',true,true), cl=cape3dEarthTex('earth_clouds',true), oc=cape3dEarthTex('earth_water',true,true);
    u.uNight.value=n; u.uClouds.value=cl; u.uOcean.value=oc; u.uNightOn.value=cape3dTexReady(n)?1:0; u.uCloudMapOn.value=cape3dTexReady(cl)?1:0; u.uOceanOn.value=cape3dTexReady(oc)?1:0; }
  else { u.uNightOn.value=0; u.uCloudMapOn.value=0; u.uOceanOn.value=0; }
  return u.uReady.value>0;
}
// Orbit view: light the globe from ~75° off the camera so the visible disc shows day, a terminator and a
// city-lit night edge, and drift the clouds slowly through the orbit.
function cape3dOrbitEarthLight(orbit,q,camA){
  const m=orbit&&orbit.earth&&orbit.earth.material; if(!m||!m.userData||!m.userData.isFlightEarth) return;
  cape3dSyncEarthMaterial(m,cape3dGraphicsTier(gfxQualityPref())); const u=m.userData.earthDetail, a=(Number(camA)||0)+1.3;
  u.uSun.value.set(Math.cos(a),.28,Math.sin(a)).normalize(); u.uDetail.value=0; u.uCloudShift.value=(q&&q.progress||0)*.004; u.uOpacity.value=1;
}
function cape3dSkyDome(scene){
  const uniforms={top:{value:new THREE.Color(0x0a1428)},mid:{value:new THREE.Color(0x1d3450)},bot:{value:new THREE.Color(0x3a5570)},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color(0xffd9a0)},sunA:{value:1},fade:{value:1},space:{value:new THREE.Color(0x020914)}};
  const mat=new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
    vertexShader:'varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunA; uniform float fade; uniform vec3 space; varying vec3 vDir;\nvoid main(){ vec3 d=normalize(vDir); float h=d.y; vec3 c=mix(bot,mid,smoothstep(0.0,0.22,h)); c=mix(c,top,smoothstep(0.16,0.85,h)); float s=max(dot(d,normalize(sunDir)),0.0); c+=sunCol*(pow(s,420.0)*1.6+pow(s,28.0)*0.22+pow(s,5.0)*0.06)*sunA; gl_FragColor=vec4(mix(space,c,fade),1.0);\n#include <colorspace_fragment>\n}'});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),mat); dome.name='cape3d_sky'; dome.renderOrder=-10; dome.frustumCulled=false; scene.add(dome); return dome;
}
// Graphics pass 3 (2026-11-18): one continuous, heightmapped surface for the Cape and everything around it.
// It replaces the flat ground plane, the green variation overlay, the two district decals, the giant ocean
// quad and the stacked shore strips. Those were six transparent sheets a fraction of a metre apart, held
// in order with draw-order and depth-bias tricks, and the beach/grass/water edges flickered wherever two
// of them met. Now land, beach, surf, lagoon and sea are ONE opaque mesh: the heightmap decides where the
// waterline is (water is drawn wherever the height is below sea level, on a flat sea surface) and the
// shader blends grass -> dune -> dry sand -> wet sand -> surf -> shallows -> deep water from the height
// and the distance to the coast, so every boundary is a smooth gradient computed per pixel. Nothing to
// z-fight, nothing to sort.
// The heightmap is fixed-seed value noise (the same land every launch and every campaign, like the
// district map). Relief is gentle on the site, grows to rolling country a few kilometres out and to
// ranges far inland, and is flattened under every building, pad, lot and road so the authored site sits
// exactly on its datum. The grid is fine (12 m) over the site and its spacing grows geometrically to
// 1,600 km, and beyond 30 km the surface bends down with the Earth's curvature, so whatever the camera's
// altitude the land reaches its real horizon and meets the photographic globe there.
const CAPE3D_SEA_Y=-.4;
const CAPE3D_TERRAIN={seed:9137,step:12,core:1500,midStep:40,extent:1600000,curveFrom:30000,curveFull:150000,siteX:CAPE3D_SITE_CENTER.x,siteZ:CAPE3D_SITE_CENTER.z};
let cape3dTerrainCtx=null;
function cape3dSmooth(a,b,x){ const u=Math.max(0,Math.min(1,(x-a)/(b-a))); return u*u*(3-2*u); }
function cape3dHash2(ix,iz,seed){ let h=Math.imul(ix|0,0x27d4eb2d)^Math.imul(iz|0,0x165667b1)^Math.imul(seed|0,0x1b873593); h=Math.imul(h^(h>>>15),0x85ebca6b); h=Math.imul(h^(h>>>13),0xc2b2ae35); h^=h>>>16; return (h>>>0)/4294967296; }
function cape3dNoise2(x,z,seed){
  const ix=Math.floor(x), iz=Math.floor(z), fx=x-ix, fz=z-iz, ux=fx*fx*(3-2*fx), uz=fz*fz*(3-2*fz);
  const a=cape3dHash2(ix,iz,seed), b=cape3dHash2(ix+1,iz,seed), c=cape3dHash2(ix,iz+1,seed), d=cape3dHash2(ix+1,iz+1,seed);
  return a+(b-a)*ux+(c-a)*uz+(a-b-c+d)*ux*uz;
}
function cape3dFbm2(x,z,oct,seed){ let s=0,a=.5,f=1,n=0; for(let i=0;i<oct;i++){ s+=a*cape3dNoise2(x*f+i*17.3,z*f-i*9.1,seed+i); n+=a; a*=.5; f*=2.03; } return s/n; }
function cape3dRidge2(x,z,oct,seed){ let s=0,a=.5,f=1,n=0,w=1; for(let i=0;i<oct;i++){ let v=1-Math.abs(cape3dNoise2(x*f,z*f,seed+31+i)*2-1); v*=v; s+=v*a*w; w=Math.min(1,v*1.6); n+=a; a*=.5; f*=2.1; } return s/n; }
// The barrier-island lagoon: shared by the district painter (its banks and marsh) and the heightmap (its basin).
// The coastline: dead straight beside the site (the pads keep their beach), then bays and headlands that grow
// with distance along the shore, out to broad continental bends far away; and stretches of rocky cliff a
// long way up and down the coast. A function of the along-shore coordinate only, so the shore never folds.
function cape3dCoastOffset(z){
  if(cape3dCoastOffset._z===z) return cape3dCoastOffset._v;
  const T=CAPE3D_TERRAIN, S=T.seed, dz=Math.abs(z-T.siteZ), keep=cape3dSmooth(1800,6500,dz); let v=0;
  if(keep>0){ const bay=(cape3dFbm2(z/7000,3.1,3,S+71)-.5)*2, big=(cape3dFbm2(z/52000,7.3,3,S+73)-.5)*2, vast=(cape3dFbm2(z/300000,1.9,2,S+79)-.5)*2;
    v=keep*(bay*(1100+2600*cape3dSmooth(6000,40000,dz))+big*18000*cape3dSmooth(25000,150000,dz)+vast*90000*cape3dSmooth(150000,600000,dz)); }
  cape3dCoastOffset._z=z; cape3dCoastOffset._v=v; return v;
}
function cape3dCoastAt(z,coastX){ return (Number.isFinite(coastX)?coastX:CAPE3D_COAST_X)+cape3dCoastOffset(z); }
/* A headland of cliffs ~11 km up the coast and ~9.5 km down it (in view from the site, where the grid still
   resolves a rock face), and more stretches at random further out. */
/* one row of the terrain grid asks for the same z hundreds of times: the last answer is kept */
function cape3dCliff(z){ if(cape3dCliff._z!==z){ cape3dCliff._v=cape3dCliffAt(z); cape3dCliff._z=z; } return cape3dCliff._v; }
function cape3dCliffAt(z){
  const T=CAPE3D_TERRAIN, d=z-T.siteZ, dz=Math.abs(d); if(dz<7000) return 0;
  const band=d>0?Math.exp(-Math.pow((d-11000)/2200,2)):Math.exp(-Math.pow((d+9500)/1700,2)), far=cape3dSmooth(14000,20000,dz)*cape3dSmooth(.5,.62,cape3dFbm2(z/16000,5.5,3,T.seed+83));
  return Math.min(1,cape3dSmooth(7000,8500,dz)*Math.max(band*1.5,far));
}
/* the lagoon pinches out ~20 km up and down the coast instead of breaking into segments on the coarse far grid */
function cape3dLagoon(z,coastX){ const L=cape3dLagoon; if(L._z!==z||L._c!==coastX){ L._v=cape3dLagoonAt(z,coastX); L._z=z; L._c=coastX; } return L._v; }
function cape3dLagoonAt(z,coastX){ return {x:cape3dCoastAt(z,coastX)-5200+900*Math.sin(z/5200)+480*Math.sin(z/1700+1), w:(760+360*Math.sin(z/3100+.6))*(1-cape3dSmooth(13000,21000,Math.abs(z-CAPE3D_TERRAIN.siteZ)))}; }
// Earth curvature: zero near the site (splashdowns and the near range stay on the flat datum), the exact
// sphere drop from 150 km out.
function cape3dCurveDrop(d){ const R=6371000, r=Math.min(Math.abs(Number(d)||0),R*.999); return (R-Math.sqrt(R*R-r*r))*cape3dSmooth(CAPE3D_TERRAIN.curveFrom,CAPE3D_TERRAIN.curveFull,r); }
// Every road on the site, as [from, to, width, kind]. Shared by the road meshes, the terrain flattening and
// the placement checks that keep trees, lots and cars off the tarmac.
function cape3dRoadPlan(){
  const end=capeWorldPoint(6.8,ISO_AV); if(capeKitReady()) end.x=capeWorldPoint(6.2,ISO_AV).x+22; /* stop short of the crawler ramp */
  const out=[[capeWorldPoint(-1.2,ISO_AV),end,14,'road']];
  for(const b of ISO_BUILDINGS){ if(['pad','rivalpad','dishes'].includes(b.type)) continue; out.push([capeWorldPoint(b.gx,b.gy),capeWorldPoint(b.gx,ISO_AV),7,'road']); }
  let route=crawlerRouteGrid().map(p=>capeWorldPoint(p[0],p[1])); if(capeKitReady()) route=capeKitCrawlerRoute(route); for(let i=1;i<route.length;i++) out.push([route[i-1],route[i],25,'crawler']);
  return out;
}
function cape3dSegDist(x,z,a,b){ const dx=b.x-a.x, dz=b.z-a.z, l2=dx*dx+dz*dz||1, t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)); return Math.hypot(x-a.x-dx*t,z-a.z-dz*t); }
// The site's hard footprint: buildings, pads, lots and roads. `margin` widens every item.
function cape3dSiteBlocked(plan,x,z,margin){
  const m=margin||0;
  for(const r of plan.rects) if(Math.abs(x-r.x)<r.hx+m&&Math.abs(z-r.z)<r.hz+m) return true;
  for(const s of plan.roads) if(cape3dSegDist(x,z,s[0],s[1])<s[2]*.5+m) return true;
  return false;
}
/* Parking sized to the building (2026-11-19). Stalls scale with the building's footprint at a rate set by what
   it is for: offices and control rooms are dense, the VAB-class hall and the dish farm are sparse. Lots are real
   double-loaded bays (2 stall rows + a drive aisle), split either side of the entrance drive on the avenue side
   first, then overflowing to the sides and back. Industrial buildings also get a truck apron with dock trailers. */
const CAPE3D_PARKING_RATE={admin:95,control:85,lab:70,prod:45,vab:30,dome:40,dishes:6,ops:90}; /* stalls per hectare of footprint */
const CAPE3D_STALL={w:2.7,d:5.4,aisle:7.2,edge:3};
function cape3dParkingStalls(d){ const r=CAPE3D_PARKING_RATE[d&&d.type]; if(!r) return 0; return Math.max(8,Math.min(280,Math.round(r*d.footprint.x*d.footprint.z/10000))); }
function cape3dRectFree(plan,x,z,hx,hz,m,coastX){
  if(coastX-(x+hx)<160) return false;
  const nx=Math.max(2,Math.ceil(2*hx/12)), nz=Math.max(2,Math.ceil(2*hz/12));
  for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(cape3dSiteBlocked(plan,x-hx+2*hx*i/nx,z-hz+2*hz*j/nz,m)) return false; }
  return true;
}
function cape3dParkingPlan(plan,descriptors,coastX){
  const S=CAPE3D_STALL, BAY=2*S.d+S.aisle, avenueZ=capeWorldPoint(0,ISO_AV).z;
  const anchors=(descriptors||[]).filter(d=>d&&d.position&&CAPE3D_PARKING_RATE[d.type]);
  for(const d of anchors){
    let left=cape3dParkingStalls(d); const fx=d.footprint.x*.64, fz=d.footprint.z*.64, front=avenueZ>=d.position.z?1:-1, set=12, drive=9;
    /* slots: [axis the stall rows run along, length available along it, centre offset along it, face normal x, face normal z] */
    const slots=[['x',fx-drive,-(fx+drive)/2,0,front],['x',fx-drive,(fx+drive)/2,0,front],['z',fz*2,0,-1,0],['z',fz*2,0,1,0],['x',fx-drive,-(fx+drive)/2,0,-front],['x',fx-drive,(fx+drive)/2,0,-front]];
    for(const sl of slots){
      if(left<=0) break;
      const [axis,Lmax,off,nx,nz]=sl, perRowMax=Math.floor((Lmax-2*S.edge)/S.w); if(perRowMax<4) continue;
      const need=Math.ceil(left/(2*perRowMax));
      for(let nb=need;nb>=1;nb--){
        const perRow=nb===1?Math.min(perRowMax,Math.max(6,Math.ceil(left/2))):perRowMax, L=perRow*S.w+2*S.edge, D=nb*BAY+2*S.edge;
        /* hug the entrance drive: a shortened front lot keeps its inner edge at the drive */
        const along=axis==='x'?(off<0?off+(Lmax-L)/2:off-(Lmax-L)/2):off;
        const out=(axis==='x'?fz:fx)+set+D/2, x=d.position.x+(axis==='x'?along:nx*out), z=d.position.z+(axis==='x'?nz*out:along);
        const w=axis==='x'?L:D, dd=axis==='x'?D:L;
        if(!cape3dRectFree(plan,x,z,w/2,dd/2,4,coastX)) continue;
        const stalls=Math.min(left,nb*2*perRow), lot={x,z,hx:w/2,hz:dd/2,kind:'lot',w,d:dd,axis,bays:nb,perRow,stalls,key:d.key,face:axis==='x'?nz:nx};
        plan.lots.push(lot); plan.rects.push(lot); left-=stalls; break;
      }
    }
    if(d.type==='vab'||d.type==='prod'){ /* truck apron with dock trailers on a side or the back */
      const W=Math.min(d.footprint.x*.7,120), D=38;
      for(const t of [[0,-front],[-1,0],[1,0]]){ const x=d.position.x+t[0]*(fx+set+D/2), z=d.position.z+t[1]*(fz+set+D/2), w=t[0]?D:W, dd=t[0]?W:D;
        if(!cape3dRectFree(plan,x,z,w/2,dd/2,4,coastX)) continue;
        const apron={x,z,hx:w/2,hz:dd/2,kind:'lot',w,d:dd,truck:true,axis:t[0]?'z':'x',face:t[0]||t[1],key:d.key}; plan.lots.push(apron); plan.rects.push(apron); break; }
    }
  }
}
/* Propellant production + storage farm (2026-11-19): fills the hazard standoff between the campus and the pad, north
   of the avenue and south of the crawlerway, so fuel and oxidiser live near the pad, not beside occupied buildings. */
function cape3dTankFarmRect(descriptors,roads,coastX){
  const prod=(descriptors||[]).find(d=>d&&d.key==='prod'), pad=(descriptors||[]).find(d=>d&&d.key==='pad'); if(!prod||!pad) return null;
  const x0=prod.position.x+prod.footprint.x*.64+70, x1=pad.position.x-pad.footprint.x*.74-70, avenueZ=capeWorldPoint(0,ISO_AV).z;
  let z0=-1e9; for(const r of roads||[]){ if(r[3]!=='crawler') continue; for(let k=0;k<=20;k++){ const x=r[0].x+(r[1].x-r[0].x)*k/20, z=r[0].z+(r[1].z-r[0].z)*k/20; if(x>=x0-20&&x<=x1+20&&z<avenueZ) z0=Math.max(z0,z+r[2]*.5+30); } }
  const z1=avenueZ-7-30; if(z0<-1e8||x1-x0<220||z1-z0<140) return null;
  return {x:(x0+x1)/2,z:(z0+z1)/2,hx:(x1-x0)/2,hz:(z1-z0)/2,kind:'farm',key:'tankfarm'};
}
// Site plan: what must sit on flat ground, plus the parking lots, which are placed in whatever open space
// the authored buildings leave (so they follow the layout instead of hard-coding coordinates into it).
function cape3dSitePlan(descriptors,coastX){
  const rects=[], roads=cape3dRoadPlan(), lots=[];
  (descriptors||[]).forEach(d=>{ if(!d||!d.position) return; const pad=d.type==='pad'||d.type==='rivalpad';
    rects.push({x:d.position.x,z:d.position.z,hx:d.footprint.x*(pad?.74:.64),hz:d.footprint.z*(pad?.74:.64),kind:d.type,key:d.key}); });
  const plan={rects,roads,lots,coastX};
  // Propellant farm between the campus and the pad (placed before parking so the lots route around it).
  const farm=cape3dTankFarmRect(descriptors,roads,coastX); if(farm){ rects.push(farm); plan.farm=farm; }
  cape3dParkingPlan(plan,descriptors,coastX);
  // Bounding box of everything graded (plus the widest shoulder), so the heightmap only searches near the site.
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; const grow=(x,z,m)=>{ x0=Math.min(x0,x-m); x1=Math.max(x1,x+m); z0=Math.min(z0,z-m); z1=Math.max(z1,z+m); };
  rects.forEach(r=>{ grow(r.x-r.hx,r.z-r.hz,90); grow(r.x+r.hx,r.z+r.hz,90); }); roads.forEach(r=>{ grow(r[0].x,r[0].z,r[2]+70); grow(r[1].x,r[1].z,r[2]+70); });
  plan.bbox={x0,x1,z0,z1};
  return plan;
}
function cape3dTerrainHeight(x,z,plan,coastX,out){
  const T=CAPE3D_TERRAIN, S=T.seed, dc=cape3dCoastAt(z,coastX)-x, ds=Math.hypot((x-T.siteX)/1.15,z-T.siteZ), cm=cape3dCliff(z), top=cm>0?28+70*cape3dFbm2(z/5000,9.1,3,S+87):0;
  // Inland relief: barely a metre or two on the site, rolling country a few kilometres out, ranges far inland.
  // Fine relief fades out where the grid is too coarse to carry it (it would alias into slivers); broad
  // relief takes over there. Small lakes are allowed in the near country only.
  const near=1-cape3dSmooth(14000,40000,ds), rolling=cape3dFbm2(x/2600,z/2600,5,S)*2-.72, micro=near>0?cape3dFbm2(x/170,z/170,3,S+101)-.5:0, broad=ds>9000?cape3dFbm2(x/26000,z/26000,4,S+3)*2-.75:0;
  const ampR=(2.2+22*cape3dSmooth(1200,8000,ds))*(.3+.7*near);
  let land=.6+3*cape3dSmooth(1500,6000,ds)+ampR*rolling+150*cape3dSmooth(9000,90000,ds)*broad+micro*(2.6+3.4*cape3dSmooth(900,5000,ds))*near;
  if(ds>60000){ const m=cape3dSmooth(60000,420000,ds)*cape3dSmooth(.38,.62,cape3dFbm2(x/180000,z/180000,3,S+19)); if(m>0) land+=m*(cape3dRidge2(x/52000,z/52000,5,S+7)*1700-180); }
  if(land<CAPE3D_SEA_Y+1.2) land+=(CAPE3D_SEA_Y+1.2-land)*cape3dSmooth(30000,50000,ds);
  let h;
  if(dc<=0){
    // Seaward: a shelving surf zone with a sandbar ~70 m out, then the continental shelf.
    const off=-dc; h=CAPE3D_SEA_Y-.15-Math.min(off,150)*.032-Math.max(0,off-150)*.011-Math.min(260,off*off*2e-6)+.55*Math.exp(-Math.pow((off-70)/26,2));
    if(cm>0) h+=(CAPE3D_SEA_Y-2.5-off*.05-h)*cm; /* deep water right up to the cliff foot, no sandbar */
    h=Math.max(h,-320);
  } else {
    // Landward: beach rising off the waterline, a broken line of dunes, then the inland surface.
    const beach=CAPE3D_SEA_Y-.15+Math.min(1.9,dc*.032);
    const dune=dc<330?(3.2+4.5*cape3dFbm2(x/90,z/260,3,S+55))*Math.exp(-Math.pow((dc-120)/55,2))*cape3dSmooth(.38,.58,cape3dFbm2(3.7,z/900,2,S+57)):0;
    h=beach+dune;
    // Cliffs: a ragged rock face rising from a narrow ledge to a plateau that runs back into the land.
    if(cm>0){ const jag=(cape3dFbm2(x/60,z/90,3,S+89)-.5)*16, face=cape3dSmooth(1,30,dc+jag), rough=(cape3dFbm2(x/40,z/40,2,S+91)-.5)*4*face;
      h+=(CAPE3D_SEA_Y+.6+top*face+rough-h)*cm; land+=cm*top*(1-cape3dSmooth(500,2500,dc)); }
    h+=(land-h)*cape3dSmooth(140,650,dc);
    // No accidental ponds on the site itself; lakes are allowed further out.
    const dry=1-cape3dSmooth(2600,5200,ds); if(dc>60&&h<CAPE3D_SEA_Y+.35) h+=(CAPE3D_SEA_Y+.35-h)*dry;
  }
  const L=cape3dLagoon(z,coastX), dl=Math.abs(x-L.x)-L.w*.5;
  if(dl<160) h+=(CAPE3D_SEA_Y-2.4-h)*(1-cape3dSmooth(-60,160,dl));
  // Graded ground under everything built, with a soft shoulder back into the natural relief.
  let f=0;
  const bb=plan&&plan.bbox;
  if(plan&&(!bb||(x>bb.x0&&x<bb.x1&&z>bb.z0&&z<bb.z1))){
    for(const r of plan.rects){ const o=Math.hypot(Math.max(0,Math.abs(x-r.x)-r.hx),Math.max(0,Math.abs(z-r.z)-r.hz)), fall=r.kind==='lot'?40:80; if(o<fall) f=Math.max(f,1-cape3dSmooth(0,fall,o)); }
    for(const s of plan.roads){ const o=Math.max(0,cape3dSegDist(x,z,s[0],s[1])-s[2]*.5-8); if(o<55) f=Math.max(f,1-cape3dSmooth(0,55,o)); }
    f*=cape3dSmooth(0,20,dc);
  }
  h+=(0-h)*f;
  if(out){ out.h=h; out.f=f; } return h;
}
// Ground height for placing things on the land (no curvature: everything placed is near the site).
function cape3dGroundY(x,z){ const c=cape3dTerrainCtx; if(!c) return 0; return Math.max(CAPE3D_SEA_Y,cape3dTerrainHeight(x,z,c.plan,c.coastX,null)); }
function cape3dTerrainAxis(center,step,core,midStep,extent){
  const pos=[]; let s=step, p=0;
  /* fine to midStep, then a slower ramp to 400 m so the meandering shore keeps its shape for ~12 km, then fast */
  while(p<extent){ if(p>=core) s=s<midStep?s*1.02:(s<600?s*1.035:s*1.07); p=Math.min(extent,p+s); pos.push(p); }
  return pos.slice().reverse().map(v=>center-v).concat([center],pos.map(v=>center+v));
}
function cape3dTerrainGeometry(plan,coastX,origin,tierName){
  const T=CAPE3D_TERRAIN, step=tierName==='low'?20:T.step, xs=cape3dTerrainAxis(T.siteX,step,T.core,T.midStep,T.extent), zs=cape3dTerrainAxis(T.siteZ,step,T.core,T.midStep,T.extent);
  const nx=xs.length, nz=zs.length, N=nx*nz, H=new Float32Array(N), F=new Float32Array(N), S=new Float32Array(N), C=new Float32Array(N), K=new Float32Array(N), pos=new Float32Array(N*3), out={h:0,f:0};
  const ox=origin?origin.x:T.siteX, oz=origin?origin.z:T.siteZ;
  for(let j=0;j<nz;j++){ const cz=cape3dCoastAt(zs[j],coastX), ck=cape3dCliff(zs[j]); for(let i=0;i<nx;i++){ const k=j*nx+i; cape3dTerrainHeight(xs[i],zs[j],plan,coastX,out); H[k]=out.h; F[k]=out.f; C[k]=cz-xs[i]; K[k]=ck; } }
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){
    const k=j*nx+i, il=Math.max(0,i-1), ir=Math.min(nx-1,i+1), jd=Math.max(0,j-1), ju=Math.min(nz-1,j+1);
    // Hollows darken, crests lighten: the heightmap printed into the ground colour as well as the relief.
    const avg=(H[j*nx+il]+H[j*nx+ir]+H[jd*nx+i]+H[ju*nx+i])*.25, sp=((xs[ir]-xs[il])+(zs[ju]-zs[jd]))*.25;
    S[k]=1+Math.max(-1,Math.min(1,(H[k]-avg)/(.04*sp+.25)))*.14;
    const x=xs[i], z=zs[j]; pos[k*3]=x; pos[k*3+1]=Math.max(H[k],CAPE3D_SEA_Y)-cape3dCurveDrop(Math.hypot(x-ox,z-oz)); pos[k*3+2]=z;
  }
  const idx=new Uint32Array((nx-1)*(nz-1)*6); let q=0;
  for(let j=0;j<nz-1;j++) for(let i=0;i<nx-1;i++){ const a=j*nx+i, b=a+1, c=a+nx, d=c+1; idx[q++]=a; idx[q++]=c; idx[q++]=b; idx[q++]=b; idx[q++]=c; idx[q++]=d; }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('aH',new THREE.BufferAttribute(H,1)); geo.setAttribute('aFlat',new THREE.BufferAttribute(F,1)); geo.setAttribute('aShade',new THREE.BufferAttribute(S,1)); geo.setAttribute('aCoast',new THREE.BufferAttribute(C,1)); geo.setAttribute('aCliff',new THREE.BufferAttribute(K,1));
  geo.setIndex(new THREE.BufferAttribute(idx,1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
  geo.userData.grid={nx,nz};
  return geo;
}
const CAPE3D_TERRAIN_GLSL=`
float ovSq(float x){ return x*x; }
float tHash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float tN(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(tHash(i),tHash(i+vec2(1,0)),f.x),mix(tHash(i+vec2(0,1)),tHash(i+vec2(1,1)),f.x),f.y); }
float tFbm(vec2 p){ return .5*tN(p)+.27*tN(p*2.03+5.1)+.15*tN(p*4.07+1.7)+.08*tN(p*8.13+9.3); }`;
function cape3dTerrainMaterial(opts){
  const o=opts||{}, col=hex=>new THREE.Color(hex), R=CAPE3D_REGION, coastX=o.coastX;
  const u={uTime:{value:0},uSea:{value:CAPE3D_SEA_Y},uCoast:{value:coastX},uGround:{value:o.groundTx||null},uGroundReady:{value:0},
    uRegionA:{value:o.regionA||null},uRegionB:{value:o.regionB||null},uRegionOn:{value:(o.regionA&&o.regionB)?1:0},
    uRA:{value:new THREE.Vector4(coastX-R.width,R.siteZ-R.depth*.5,R.width,R.depth)},uRB:{value:new THREE.Vector4(coastX-R.nearWidth,R.siteZ-R.nearDepth*.5,R.nearWidth,R.nearDepth)},
    uGrassA:{value:col(0x5d7f3e)},uGrassB:{value:col(0x7a9450)},uGrassDry:{value:col(0xa59c62)},uForest:{value:col(0x2f4f2a)},uLawn:{value:col(CAPE3D_TERRAIN_STYLE.ground)},
    uDirt:{value:col(0x7d6a4c)},uRock:{value:col(0x8a8378)},uSandDry:{value:col(0xe3d3a6)},uSandDune:{value:col(0xcdbb8a)},uSandWet:{value:col(0x9d8b66)},uMud:{value:col(0x4f5238)},
    uShallow:{value:col(0x58b3b0)},uDeep:{value:col(0x0f4a6e)},uLagoonShallow:{value:col(0x5d8f7c)},uLagoonDeep:{value:col(0x2c5f6e)},uFoam:{value:col(0xf3fbfc)},uHazeCol:{value:new THREE.Color(0x9fc0d8)}};
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96,metalness:0});
  mat.userData.terrainUniforms=u; mat.userData.capeKeepDepth=true; mat.customProgramCacheKey=()=>'ov-cape-terrain-4';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute float aH; attribute float aFlat; attribute float aShade; attribute float aCoast; attribute float aCliff; varying vec3 vTW; varying vec3 vTN; varying float vTH; varying float vTF; varying float vTS; varying float vTC; varying float vTK;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvTW=(modelMatrix*vec4(transformed,1.0)).xyz; vTN=normalize(mat3(modelMatrix)*objectNormal); vTH=aH; vTF=aFlat; vTS=aShade; vTC=aCoast; vTK=aCliff;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vTW; varying vec3 vTN; varying float vTH; varying float vTF; varying float vTS; varying float vTC; varying float vTK;\nuniform float uTime,uSea,uCoast,uGroundReady,uRegionOn; uniform sampler2D uGround,uRegionA,uRegionB; uniform vec4 uRA,uRB;\nuniform vec3 uHazeCol,uGrassA,uGrassB,uGrassDry,uForest,uLawn,uDirt,uRock,uSandDry,uSandDune,uSandWet,uMud,uShallow,uDeep,uLagoonShallow,uLagoonDeep,uFoam;'+CAPE3D_TERRAIN_GLSL)
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 P=vTW.xz; float dc=vTC; /* distance to the local, meandering shore */ float camD=length(vTW-cameraPosition);
        float n1=tFbm(P/900.0), n2=tFbm(P/140.0+3.1), n3=tN(P/23.0), n4=tFbm(P/4200.0+11.0);
        float detail=1.0;
        if(uGroundReady>.5){ vec3 g=texture2D(uGround,P/400.0).rgb*.6+texture2D(uGround,P/131.0+.37).rgb*.4, gm=texture2D(uGround,P/400.0,12.0).rgb;
          detail=clamp(dot(g,vec3(.3,.59,.11))/max(.04,dot(gm,vec3(.3,.59,.11))),.55,1.5); detail=mix(detail,1.0,smoothstep(2500.0,9000.0,camD)); }
        detail*=.86+.28*mix(n3,.5,smoothstep(600.0,3000.0,camD));
        // Fine variation fades with distance (it would shimmer); continental-scale tones take over.
        float farV=smoothstep(6000.0,45000.0,camD), m1=tFbm(P/26000.0+2.3), m2=tFbm(P/110000.0+7.7);
        n1=mix(n1,.5,smoothstep(20000.0,70000.0,camD)); n2=mix(n2,.5,smoothstep(2500.0,12000.0,camD));
        vec3 base=mix(uGrassA,uGrassB,smoothstep(.3,.72,n1));
        base=mix(base,uGrassDry,smoothstep(.5,.78,n2)*.55);
        base=mix(base,uForest,smoothstep(.45,.75,mix(n4,.5,smoothstep(15000.0,60000.0,camD)))*.7);
        base=mix(base,uForest*1.1,smoothstep(.45,.7,m1)*.6*farV);
        base=mix(base,uGrassDry*.92,smoothstep(.5,.75,m2)*.5*farV);
        if(uRegionOn>.5){
          vec2 ua=vec2((P.x-uRA.x)/uRA.z,1.0-(P.y-uRA.y)/uRA.w); if(ua.x>0.0&&ua.x<1.0&&ua.y>0.0&&ua.y<1.0){ vec4 r=texture2D(uRegionA,ua); base=mix(base,r.rgb,r.a*.9); }
          vec2 ub=vec2((P.x-uRB.x)/uRB.z,1.0-(P.y-uRB.y)/uRB.w); if(ub.x>0.0&&ub.x<1.0&&ub.y>0.0&&ub.y<1.0){ vec4 r=texture2D(uRegionB,ub); base=mix(base,r.rgb,r.a); } }
        float slope=1.0-clamp(vTN.y,0.0,1.0);
        base=mix(base,uDirt,smoothstep(.10,.28,slope)*.8);
        base=mix(base,uRock,clamp(smoothstep(.25,.5,slope)+smoothstep(500.0,1300.0,vTH)*.7,0.0,1.0));
        base=mix(base,uLawn,vTF*.45);
        base*=detail;
        float edge=dc+(n2-.5)*140.0+(n3-.5)*30.0;
        float sand=(1.0-smoothstep(30.0,210.0,edge))*(1.0-smoothstep(11.0,18.0,vTH)); /* no beach on a cliff top */
        sand=clamp(sand+(mix(tN(P/7.0),.5,smoothstep(800.0,4000.0,camD))-.5)*4.8*sand*(1.0-sand),0.0,1.0);
        sand*=1.0-vTK; /* cliffs drop straight into the sea */
        base=mix(base,mix(uSandDry,uSandDune,smoothstep(.4,.8,n2))*(.92+.16*n3),sand);
        /* bare rock on the face and the ledge, banded by strata, fading back into grass on the cliff top */
        float rockK=vTK*(1.0-smoothstep(25.0,70.0,dc+(n2-.5)*40.0));
        base=mix(base,uRock*(.72+.3*n3)*(.86+.22*sin(vTH*.55+n2*4.0)),rockK);
        float wet=1.0-smoothstep(uSea+.02,uSea+.8,vTH);
        base=mix(base,mix(uSandWet,uMud,smoothstep(300.0,700.0,dc)),wet*.85);
        float depth=uSea-vTH, ovWater=smoothstep(0.0,.10,depth), lag=smoothstep(300.0,700.0,dc);
        vec3 wc=mix(mix(uShallow,uLagoonShallow,lag),mix(uDeep,uLagoonDeep,lag)*(.85+.3*tFbm(P/18000.0+4.0)),smoothstep(.3,mix(8.0,3.0,lag),depth));
        float near=1.0-smoothstep(1500.0,7000.0,camD);
        float foam=(1.0-smoothstep(0.0,.5,depth))*(.5+.5*sin(uTime*1.3+dc*.08+n2*6.0));
        foam+=exp(-ovSq((-dc-70.0+4.0*sin(uTime*.6+P.y*.01))/9.0))*(.45+.55*sin(uTime*1.1+P.y*.004+n1*5.0))*(1.0-lag);
        /* breaking water is streaked along the shore, never blotchy: stretch the breakup noise along the coast */
        foam*=smoothstep(.42,.75,tN(vec2(P.x/2.5+uTime*.4,P.y/30.0)))*(.6+.4*tN(vec2(P.x/9.0,P.y/90.0)))*near;
        wc=mix(wc,mix(uSandDry,uSandWet,.5),(1.0-smoothstep(.0,1.6,depth))*.45*(1.0-lag));
        wc=mix(wc,uFoam,clamp(foam,0.0,1.0)*.75);
        base=mix(base*mix(vTS,1.0,wet),wc,ovWater);
        diffuseColor.rgb=base;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.42,wet*(1.0-ovWater)),.07+.34*smoothstep(900.0,4500.0,camD)*(.75+.5*tFbm(P/5200.0+6.0)),ovWater);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        if(ovWater>.001){ vec2 Q=vTW.xz; float t=uTime, fd=1.0-smoothstep(900.0,4500.0,camD); Q+=(vec2(tN(Q*.006),tN(Q*.006+17.0))-.5)*110.0; /* from high up single waves are too small to see: they become roughness, or the sun's glint breaks into a grid */
          vec2 w=vec2(sin(Q.x*.06+t*1.3)+.6*sin((Q.x+Q.y)*.078-t*1.7)+.5*(tN(Q*.05+t*.07)-.5), cos(Q.y*.05+t*1.1)+.6*sin((Q.y-.75*Q.x)*.072+t*1.4)+.5*(tN(Q*.05-t*.06+9.0)-.5));
          vec3 pw=vec3(w.x,0.0,w.y)*.07*ovWater*fd; normal=normalize(normal+(viewMatrix*vec4(pw,0.0)).xyz); }`).replace('#include <fog_fragment>',`{ vec3 V=normalize(cameraPosition-vTW); float fres=pow(1.0-clamp(V.y,0.0,1.0),4.0);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,uHazeCol*1.08,fres*ovWater*.55);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,uHazeCol,(1.0-exp(-camD/110000.0))*.6); }
        #include <fog_fragment>`);
  };
  return mat;
}
function cape3dTerrain(root,plan,coastX,origin,opts){
  const tier=cape3dGraphicsTier(gfxQualityPref()); cape3dTerrainCtx={plan,coastX};
  const geo=cape3dTerrainGeometry(plan,coastX,origin,tier&&tier.tier), mat=cape3dTerrainMaterial(Object.assign({coastX},opts||{}));
  const mesh=new THREE.Mesh(geo,mat); mesh.name='cape3d_terrain'; mesh.receiveShadow=true; mesh.castShadow=false; mesh.renderOrder=-2;
  root.add(mesh); return mesh;
}
// --- merging helpers: hundreds of small static parts become one draw call per material -----------------
function cape3dMergeGeometries(parts){
  let n=0; const ng=parts.map(p=>{ const g=p.geo.index?p.geo.toNonIndexed():p.geo; n+=g.attributes.position.count; return g; });
  const pos=new Float32Array(n*3), nor=new Float32Array(n*3), uv=new Float32Array(n*2), anyCol=parts.some(p=>p.color!=null), col=anyCol?new Float32Array(n*3):null, c3=new THREE.Color(); let o=0;
  ng.forEach((g,i)=>{ const c=g.attributes.position.count; pos.set(g.attributes.position.array.subarray(0,c*3),o*3);
    if(g.attributes.normal) nor.set(g.attributes.normal.array.subarray(0,c*3),o*3); if(g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0,c*2),o*2);
    if(col){ c3.set(parts[i].color==null?0xffffff:parts[i].color); for(let k=0;k<c;k++){ col[(o+k)*3]=c3.r; col[(o+k)*3+1]=c3.g; col[(o+k)*3+2]=c3.b; } }
    o+=c; if(g!==parts[i].geo) g.dispose(); });
  const out=new THREE.BufferGeometry(); out.setAttribute('position',new THREE.BufferAttribute(pos,3)); out.setAttribute('normal',new THREE.BufferAttribute(nor,3)); out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  if(col) out.setAttribute('color',new THREE.BufferAttribute(col,3)); out.computeBoundingSphere(); return out;
}
function cape3dBatch(){
  const byMat=new Map(), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), v=new THREE.Vector3(), s=new THREE.Vector3(1,1,1);
  const add=(geo,mat,x,y,z,ry,rx,rz)=>{ e.set(rx||0,ry||0,rz||0,'YXZ'); q.setFromEuler(e); m4.compose(v.set(x||0,y||0,z||0),q,s); geo.applyMatrix4(m4); if(!byMat.has(mat)) byMat.set(mat,[]); byMat.get(mat).push(geo); return geo; };
  return { add,
    box:(w,h,d,mat,x,y,z,ry)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,ry),
    cyl:(r,h,mat,x,y,z,seg,rTop,rx,rz)=>add(new THREE.CylinderGeometry(rTop==null?r:rTop,r,h,seg||10),mat,x,y,z,0,rx,rz),
    sphere:(r,mat,x,y,z,sy)=>{ const g=new THREE.SphereGeometry(r,14,10); if(sy) g.scale(1,sy,1); return add(g,mat,x,y,z); },
    flush(group,shadow){ byMat.forEach((geos,mat)=>{ const mesh=new THREE.Mesh(cape3dMergeGeometries(geos.map(geo=>({geo}))),mat); mesh.castShadow=shadow!==false; mesh.receiveShadow=true; mesh.userData.batched=true; group.add(mesh); geos.forEach(g=>g.dispose()); }); byMat.clear(); } };
}
// --- vegetation: instanced slash pine, live oak, cabbage palm and palmetto scrub -------------------------
function cape3dTreeGeometries(){
  if(cape3dTreeGeometries._cache) return cape3dTreeGeometries._cache;
  const part=(geo,color,x,y,z,rx,ry,rz,sx,sy,sz)=>{ const m=new THREE.Matrix4().compose(new THREE.Vector3(x||0,y||0,z||0),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(sx||1,sy||1,sz||1)); geo.applyMatrix4(m); return {geo,color}; };
  const bark=0x5a4630, palmBark=0x8a7a5e;
  const pine=cape3dMergeGeometries([part(new THREE.CylinderGeometry(.22,.42,15,6),bark,0,7.5,0),part(new THREE.IcosahedronGeometry(3.4,0),0x2f4d2b,0,16.5,0,0,0,0,1,.72,1),part(new THREE.IcosahedronGeometry(2.6,0),0x3a5a31,1.1,14.2,.6,0,.6,0,1,.7,1),part(new THREE.IcosahedronGeometry(2.2,0),0x34552e,-.9,18.4,-.5,0,1.1,0,1,.7,1)]);
  const oak=cape3dMergeGeometries([part(new THREE.CylinderGeometry(.45,.75,5,6),bark,0,2.5,0),part(new THREE.DodecahedronGeometry(4.4,0),0x41622f,0,7.4,0,0,0,0,1.1,.7,1.1),part(new THREE.DodecahedronGeometry(3.4,0),0x4b6c34,2.6,6.4,1.6,0,.5,0,1,.7,1),part(new THREE.DodecahedronGeometry(3.2,0),0x3a5a2b,-2.4,6.6,-1.7,0,1,0,1,.7,1)]);
  const fronds=[]; for(let i=0;i<8;i++){ const a=i/8*Math.PI*2, c=new THREE.ConeGeometry(.9,6.2,4); c.translate(0,3.1,0); fronds.push(part(c,i%2?0x4f7a34:0x5f873b,Math.cos(a)*.4,9.6,Math.sin(a)*.4,0,-a,Math.PI*.5+.45,1,1,.35)); }
  // The frond cones are laid outward and drooping: rotate about z, then spin about y to their bearing.
  const palm=cape3dMergeGeometries([part(new THREE.CylinderGeometry(.28,.38,10,6),palmBark,0,5,0),part(new THREE.SphereGeometry(.7,6,5),0x6a6a3a,0,9.8,0),...fronds]);
  const scrub=cape3dMergeGeometries([part(new THREE.DodecahedronGeometry(1.5,0),0x56683a,0,.7,0,0,0,0,1.4,.6,1.2),part(new THREE.DodecahedronGeometry(1.1,0),0x627542,1.1,.6,.5,0,.7,0,1.2,.6,1)]);
  return (cape3dTreeGeometries._cache={pine,oak,palm,scrub});
}
function cape3dInstanced(geo,mat,list,shadow){
  const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length)), m=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), p=new THREE.Vector3(), s=new THREE.Vector3(), c=new THREE.Color();
  list.forEach((t,i)=>{ q.setFromAxisAngle(up,t.rot||0); m.compose(p.set(t.x,t.y,t.z),q,s.set(t.s,t.sy||t.s,t.s)); im.setMatrixAt(i,m); c.setRGB(t.tint,t.tint*(t.g||1),t.tint); im.setColorAt(i,c); });
  im.count=list.length; im.castShadow=shadow!==false; im.receiveShadow=true; im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.computeBoundingSphere(); return im;
}
// The district painter's wooded patches, regenerated from the same seed and the same draw order, so the
// 3D trees stand exactly where the map shows forest.
function cape3dRegionWoods(coastX){
  const R=CAPE3D_REGION, rnd=mulberry(R.seed), gx0=coastX-R.width, gz0=R.siteZ-R.depth*.5, woods=[];
  for(let i=0;i<340;i++){ const x=gx0+rnd()*R.width, z=gz0+rnd()*R.depth, r=260+rnd()*1500, ci=Math.floor(rnd()*6); rnd(); if(ci<2) woods.push([x,z,r]); }
  return woods;
}
function cape3dVegetation(root,materials,plan,coastX){
  const g=new THREE.Group(); g.name='cape3d_vegetation'; const G=cape3dTreeGeometries(), mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0});
  const lists={pine:[],oak:[],palm:[],scrub:[]}, rnd=mulberry(4421), R=CAPE3D_REGION, cx=Number.isFinite(coastX)?coastX:CAPE3D_COAST_X;
  const put=(kind,x,z,s)=>{ const y=cape3dGroundY(x,z); if(y<=CAPE3D_SEA_Y+.3) return false; lists[kind].push({x,y:y-.25,z,s,rot:rnd()*6.283,tint:.78+rnd()*.38,g:.94+rnd()*.14}); return true; };
  // On the site: the authored golden-angle scatter, now kept off buildings, lots and roads.
  for(let i=0;i<170;i++){
    const a=i*2.399, r=330+(i%14)*92, x=270+Math.cos(a)*r, z=230+Math.sin(a)*r*.72, k=i%5;
    if(cx-x<230||(Math.abs(x-420)<250&&Math.abs(z-290)<190)||(plan&&cape3dSiteBlocked(plan,x,z,14))) continue;
    put(k===0?'palm':k<3?'oak':'scrub',x,z,k===0?.9+(i%4)*.12:k<3?.7+(i%4)*.15:1+(i%3)*.4);
  }
  // Hammocks: clumps of oak and palm in the open ground around the campus, as on the real coast.
  for(let c=0;c<70;c++){
    const a=rnd()*6.283, rr=Math.sqrt(rnd()), hx=R.siteX+Math.cos(a)*rr*R.holeX*.85, hz=R.siteZ+Math.sin(a)*rr*R.holeZ*.85, n=6+Math.floor(rnd()*22), spread=25+rnd()*45;
    for(let i=0;i<n;i++){ const x=hx+(rnd()-.5)*2*spread, z=hz+(rnd()-.5)*2*spread; if(cx-x<240||(plan&&cape3dSiteBlocked(plan,x,z,16))) continue; const p=rnd(); put(p<.55?'oak':p<.8?'palm':p<.92?'pine':'scrub',x,z,.7+rnd()*.5); }
  }
  // The district's woods: trees stand where the map paints forest, out to ~9 km.
  const woods=cape3dRegionWoods(cx), roadZ=capeWorldPoint(0,ISO_AV).z, mx=R.size/R.width, mz=R.size/R.depth;
  const inHole=(x,z)=>Math.pow((x-R.siteX)/(R.holeX*.8),2)+Math.pow((z-R.siteZ)/(R.holeZ*.8),2)<1;
  const open=(x,z)=>{
    const c=cape3dCoastAt(z,cx);
    if(c-x<260||x<c-6900) return false;                                         /* dunes, and the farm belt */
    if(cape3dCliff(z)>.2&&c-x<500) return false;                                /* bare rock along the cliffs */
    if(Math.abs(x-(c-7050+260*Math.sin(z/4100)))<45) return false;               /* highway */
    if(Math.abs(z-roadZ)<170&&x<cx-300) return false;                            /* causeway */
    if(Math.abs(x-(c-430))<30||(Math.abs(x-(c-3600))<30&&z<roadZ)) return false;   /* service roads */
    const tx0=cx-9700, tz0=R.siteZ-2700; if(x>tx0-60&&x<tx0+2360&&z>tz0-60&&z<tz0+4360) return false; /* town */
    const dx=(x-(cape3dCoastAt(R.siteZ-4300,cx)-3300))*mx, dz=(z-(R.siteZ-4300))*mz, u=dx*Math.cos(-.5)+dz*Math.sin(-.5), v=-dx*Math.sin(-.5)+dz*Math.cos(-.5);
    if(Math.abs(u)<70*mx*1.6*2.4&&Math.abs(v)<3100*mz*.6) return false;          /* skid strip */
    const L=cape3dLagoon(z,cx); if(Math.abs(x-L.x)<L.w*.5+70) return false;
    return !inHole(x,z);
  };
  const caps={pine:6500,oak:2600,palm:900};
  for(let i=0;i<30000;i++){
    const w=woods[Math.floor(rnd()*woods.length)]; if(!w) break; const a=rnd()*6.283, d=Math.sqrt(rnd())*w[2]*.8, x=w[0]+Math.cos(a)*d, z=w[1]+Math.sin(a)*d, pick=rnd();
    if(Math.hypot(x-R.siteX,z-R.siteZ)>9000||!open(x,z)) continue;
    const kind=pick<.64?'pine':pick<.9?'oak':'palm'; if(lists[kind].length>=caps[kind]) continue;
    put(kind,x,z,.75+rnd()*.55);
  }
  // Palmetto and sea-grape scrub on the back dunes and in the open fields around the site.
  for(let i=0;i<4200&&lists.scrub.length<4000;i++){
    const dune=i%3!==0, z=dune?R.siteZ-6000+rnd()*12000:R.siteZ-3000+rnd()*6000, x=dune?cape3dCoastAt(z,cx)-80-rnd()*200:R.siteX-3000+rnd()*3800;
    if(!dune&&(!open(x,z)&&!(inHole(x,z)&&!(plan&&cape3dSiteBlocked(plan,x,z,10))))) continue;
    if(dune&&plan&&cape3dSiteBlocked(plan,x,z,25)) continue;
    put('scrub',x,z,.7+rnd()*.9);
  }
  // Only trees inside the sun's shadow box cast shadows; the district's forest would otherwise be drawn a
  // second time into a shadow map it never reaches.
  const casts=t=>Math.abs(t.x-R.siteX)<1100&&Math.abs(t.z-R.siteZ)<1100;
  ['pine','oak','palm','scrub'].forEach(k=>{ const nearL=lists[k].filter(casts), farL=lists[k].filter(t=>!casts(t));
    const fine=materials.kit&&k!=='scrub'; if(nearL.length){ const im=cape3dInstanced(fine?capeKitSolid(k):G[k],fine?materials.kit.leaf:mat,nearL,k!=='scrub'); im.name='cape3d_trees_'+k; g.add(im); }
    if(farL.length){ const im=cape3dInstanced(G[k],mat,farL,false); im.name='cape3d_trees_'+k+'_far'; g.add(im); } });
  g.userData.counts={pine:lists.pine.length,oak:lists.oak.length,palm:lists.palm.length,scrub:lists.scrub.length};
  root.add(g); return g;
}
// Growth that the site plan must leave room for: extra pads and the operations buildings.
function cape3dGrowthDescriptors(){
  const out=[];
  try{
    const sc=siteScale(), padDef=ISO_BUILDINGS.find(b=>b.key==='pad');
    for(let i=1;i<sc.pads;i++){ const off=[-2,-1,1,2][i-1]; if(off==null) break; out.push(capeFacilityDescriptor(Object.assign({},padDef,{key:'pad_extra_'+i,gy:padDef.gy+off,h:96}))); }
    out.push(...capeHalls());
    [['leoOps',0x5aa9e0],['lunarOps',0xb9c0c7],['marsOps',0xc1532b]].forEach((entry,i)=>{ if(!sc[entry[0]]) return; const p=capeWorldPoint(2.8+i*1.1,4.5+i*.5); out.push({key:entry[0],type:'ops',color:entry[1],position:p,footprint:{x:82,z:82},height:46}); });
  }catch(e){}
  return out;
}
// Detail that makes each facility read as a working building: structural bays, a low-bay wing with loading
// docks, a glazed entrance, rooftop plant, and the hardware particular to each kind of building.
function cape3dFacilityDetail(g,d,materials){
  const M=materials&&materials.detail; if(!M) return;
  const b=cape3dBatch(), w=d.footprint.x, z=d.footprint.z, h=d.height, avenueZ=capeWorldPoint(0,ISO_AV).z, front=avenueZ>=d.position.z?1:-1, r=mulberry(hashStr(String(d.key)));
  if(d.type==='pad'||d.type==='rivalpad'){
    const launchX=-w*.18, half=w*.7;
    // Perimeter fence with a gate where the crawlerway comes in from the west.
    for(let i=0;i<=Math.round(2*half/7);i++){ const s=-half+i*7; for(const e of [[s,-half],[s,half],[-half,s],[half,s]]){ if(e[0]===-half&&Math.abs(e[1])<20) continue; b.box(.3,3.2,.3,M.fence,e[0],1.6,e[1]); } }
    for(const zz of [-half,half]) b.box(2*half,.12,.12,M.fence,0,3.1,zz);
    for(const xx of [-half,half]) for(const seg of xx<0?[[-half,-20],[20,half]]:[[-half,half]]) b.box(.12,.12,seg[1]-seg[0],M.fence,xx,3.1,(seg[0]+seg[1])/2);
    // LOX and LH2 spheres on legs, piped to the launch mount.
    const sx=-w*.52;
    for(const [sz,rad] of [[-z*.5,7.5],[z*.5,9]]){
      b.sphere(rad,M.white,sx,rad+7,sz); for(let k=0;k<6;k++){ const a=k/6*6.283; b.cyl(.4,rad+7,M.steel,sx+Math.cos(a)*rad*.72,(rad+7)/2,sz+Math.sin(a)*rad*.72,6); }
      b.box(Math.abs(launchX-w*.1-sx),.9,.9,M.steel,(sx+launchX-w*.1)/2,1.4,sz*.92);
      b.box(.9,.9,Math.abs(sz*.92)-z*.16,M.steel,launchX-w*.1,1.4,Math.sign(sz)*(Math.abs(sz*.92)+z*.16)/2);
      for(let x=sx+8;x<launchX-w*.1;x+=9) b.box(.5,1,2.2,M.door,x,.5,sz*.92);
    }
    // Flame-trench outlet and the scorched spillway beyond it.
    b.box(18,5.5,1.2,M.door,launchX,2.8,z*.5+.4); b.box(22,.3,34,M.scorch,launchX,.32,z*.5+17); b.box(30,.25,6,M.scorch,launchX,.3,z*.5+36);
    // Camera posts at the slab corners, and a blockhouse bunker beside the pad.
    for(const p of [[-w*.45,-z*.45],[w*.45,-z*.45],[-w*.45,z*.45],[w*.45,z*.45]]){ b.cyl(.35,9,M.steel,p[0],4.5,p[1],6); b.box(1.6,1.2,2.2,M.door,p[0],9.3,p[1]); }
    const bunker=new THREE.SphereGeometry(9,18,8,0,Math.PI*2,0,Math.PI*.5); bunker.scale(1.3,.8,1); b.add(bunker,M.plinth,-w*.64,0,z*.08); b.box(5,3.2,3,M.door,-w*.64+11.5,1.6,z*.08);
  } else if(d.type==='dishes'){
    const count=3;
    for(let i=0;i<count;i++){ const x=((i-(count-1)/2)/(count||1))*w*.55; b.box(9,3,9,M.plinth,x,h*.22+1.5,0); b.cyl(4.5,2,M.steel,x,h*.22+4,0,16); }
    b.box(26,6,12,M.white,0,3,z*.4); b.box(26.6,.6,12.6,M.trim,0,6.3,z*.4); for(let i=0;i<3;i++) b.box(8,4,6,M.hvac,-8+i*8,2,z*.4+9);
    b.box(w*.6,.6,1.2,M.steel,0,h*.22+.8,z*.2);
  } else if(d.type==='dome'){
    const R=Math.min(w,z)*.38, y0=h*.18;
    for(let k=0;k<8;k++){ const arc=new THREE.TorusGeometry(R+.15,.45,4,24,Math.PI); arc.rotateY(k*Math.PI/8); b.add(arc,M.trim,0,y0,0); }
    for(const f of [.35,.7]){ const ring=new THREE.TorusGeometry(R*Math.cos(Math.asin(f))+.15,.4,4,40); ring.rotateX(Math.PI/2); b.add(ring,M.trim,0,y0+R*f,0); }
    b.box(16,9,10,materials.glass,0,4.5,front*(z*.5+5)); b.box(22,1,14,M.trim,0,9.5,front*(z*.5+6));
  } else if(d.type==='ops'){
    b.box(70,3,70,M.trim,0,47.5,0); b.box(20,6,14,M.hvac,-14,52,10); b.cyl(.4,22,M.steel,18,60,-18,6);
  } else {
    const wall=CAPE3D_FACILITY_WALL[d.type]||0x7e9cb3, bays=len=>Math.max(3,Math.round(len/22));
    // Structural bays: pilasters on every face, and a plinth.
    for(const s of [-1,1]){
      const n=bays(w); for(let i=0;i<=n;i++) b.box(1.8,h-3,1.4,M.trim,-w/2+i*w/n,(h-3)/2,s*(z/2+.7));
      const m=bays(z); for(let i=0;i<=m;i++) b.box(1.4,h-3,1.8,M.trim,s*(w/2+.7),(h-3)/2,-z/2+i*z/m);
    }
    b.box(w+2.6,2.2,z+2.6,M.plinth,0,1.1,0);
    // A low-bay wing on the back with its own glazing and three loading docks.
    const aw=w*.56, ad=Math.min(z*.12,26), ah=Math.max(9,Math.min(h*.34,24)), ax=-w*.14, az=-front*(z/2+ad/2);
    const fa=cape3dFacadeMaterial(wall,aw,ah,materials), fb=cape3dFacadeMaterial(wall,ad,ah,materials);
    g.add(cape3dMesh(new THREE.BoxGeometry(aw,ah,ad),[fb,fb,materials.roof,materials.roof,fa,fa],ax,ah/2,az));
    b.box(aw+1,1.6,ad+1,M.trim,ax,ah+.8,az);
    for(let i=0;i<3;i++){ b.box(7,6.5,.8,M.door,ax+aw*(-.3+i*.3),3.3,az-front*(ad/2+.3)); b.box(8.5,.5,3,M.trim,ax+aw*(-.3+i*.3),7.2,az-front*(ad/2+1.5)); }
    b.box(aw*.9,1.2,5,M.plinth,ax,.6,az-front*(ad/2+2.6));
    // Glazed entrance with a canopy, facing the avenue.
    const fz=front*(z/2), ew=Math.min(46,w*.3);
    b.box(ew,9,7,materials.glass,0,4.5,fz+front*3.5); b.box(ew+12,1,16,M.trim,0,10,fz+front*8);
    for(const sx of [-1,1]) b.box(.8,9.5,.8,M.steel,sx*(ew/2+5),4.75,fz+front*15);
    b.box(ew+16,.5,10,M.plinth,0,.25,fz+front*20);
    // Rooftop plant: packaged units with fans, a duct run, a stair penthouse and a mast.
    const units=Math.max(2,Math.min(9,Math.round(w*z/3500)));
    for(let i=0;i<units;i++){ const ux=(r()-.5)*w*.7, uz=(r()-.5)*z*.6; b.box(10,4,7,M.hvac,ux,h+2.2,uz); b.cyl(1.7,.6,M.fan,ux-2.4,h+4.5,uz,12); b.cyl(1.7,.6,M.fan,ux+2.4,h+4.5,uz,12); }
    b.box(w*.5,1.6,1.6,M.hvac,0,h+1.2,z*.05); b.box(1.6,1.6,z*.4,M.hvac,w*.25,h+1.2,-z*.1);
    b.box(8,6,8,M.plinth,w*.32,h+3,-z*.3); b.cyl(.35,18,M.steel,w*.32,h+15,-z*.3,6);
    if(d.type==='lab'){ for(let i=0;i<4;i++) b.cyl(1,12,M.steel,-w*.3+i*6,h+6,z*.28,10); b.cyl(3.2,14,M.white,ax-aw*.5-6,7,az,16); b.sphere(3.2,M.white,ax-aw*.5-6,14,az,.5); }
    if(d.type==='prod'){
      for(let i=0;i<4;i++){ const zz=-z*.3+i*z*.2; b.add(new THREE.BoxGeometry(w*.7,.4,8),M.skylight,0,h+3.2,zz,0,-.45); b.box(w*.7,3.4,.6,M.trim,0,h+1.7,zz+3.6); }
      for(const sx of [-1,1]) b.cyl(1.8,26,M.steel,w*.42*sx,h+13,-z*.38,12);
      for(let i=0;i<3;i++){ b.cyl(5,12,M.white,w/2+11,6,-z*.3+i*13,16); b.sphere(5,M.white,w/2+11,12,-z*.3+i*13,.35); }
    }
    if(d.type==='vab'){
      for(const s of [-1,1]){ b.box(w+1.6,1.4,1.2,M.trim,0,h*.74,s*(z/2+1)); b.box(1.2,1.4,z+1.6,M.trim,s*(w/2+1),h*.74,0); }
      b.box(w*.22,h*.28,.6,M.blue,w*.28,h*.6,front*(z/2+1.5)); b.box(w*.22,h*.05,.7,M.white,w*.28,h*.6,front*(z/2+1.6));
      for(let i=0;i<6;i++) b.box(.6,h*.28,.7,M.white,w*.28-w*.09+i*w*.036,h*.6,front*(z/2+1.55));
    }
    if(d.type==='control'){
      const bowl=new THREE.SphereGeometry(7,20,10,0,Math.PI*2,0,Math.PI*.4); bowl.rotateX(-Math.PI*.6); b.add(bowl,M.white,-w*.25,h+12,z*.2); b.box(3,8,3,M.steel,-w*.25,h+4,z*.2);
      for(let i=0;i<5;i++) b.cyl(.2,10+i*2,M.steel,w*.1+i*4,h+5+i,-z*.25,5);
    }
    if(d.type==='admin'){ for(let i=0;i<3;i++){ const x=-10+i*10, zz=fz+front*30; b.cyl(.25,16,M.steel,x,8,zz,6); b.box(4.8,3,.15,[M.blue,M.white,M.red][i],x+2.5,14.2,zz); } }
  }
  b.flush(g,true);
}
// Site furniture that ties the campus together: parking lots with cars, a perimeter fence and gatehouse,
// a water tower and light poles.
function cape3dSiteExtras(root,plan,materials,coastX){
  const M=materials.detail, g=new THREE.Group(); g.name='cape3d_site_extras'; const b=cape3dBatch(), rnd=mulberry(7741), cars=[], roadZ=capeWorldPoint(0,ISO_AV).z;
  const S=CAPE3D_STALL, BAY=2*S.d+S.aisle, trucks=[];
  for(const lot of plan.lots){
    const ax=lot.axis==='z', P=(u,v)=>ax?[lot.x+v,lot.z+u]:[lot.x+u,lot.z+v], L=ax?lot.d:lot.w, D=ax?lot.w:lot.d;
    if(lot.truck){ /* concrete truck apron: dock trailers backed against the building face */
      b.box(lot.w,.3,lot.d,M.plinth,lot.x,.15,lot.z); const n=Math.max(2,Math.floor((L-10)/9)), face=-(lot.face||1);
      for(let k=0;k<n;k++){ const u=-L/2+9+k*(L-18)/Math.max(1,n-1), v=face*(D/2-9.5), p=P(u,v); if(rnd()<.8) trucks.push({x:p[0],z:p[1],rot:ax?-(lot.face||1)*Math.PI/2:((lot.face||1)>0?Math.PI:0)}); /* cab faces away from the dock */ const q=P(u,face*(D/2-.6)); b.box(ax?.4:3.4,3.2,ax?3.4:.4,M.door,q[0],1.6,q[1]); }
      continue;
    }
    b.box(lot.w,.3,lot.d,M.asphalt,lot.x,.15,lot.z);
    let placed=0; const occ=.55+rnd()*.3;
    for(let i=0;i<lot.bays;i++){
      const v0=-D/2+S.edge+i*BAY;
      for(const [vc,face] of [[v0+S.d/2,1],[v0+S.d+S.aisle+S.d/2,-1]]){
        for(let k=0;k<=lot.perRow;k++){ const u=-L/2+S.edge+k*S.w, p=P(u,vc); b.box(ax?S.d*.95:.15,.05,ax?.15:S.d*.95,M.stripe,p[0],.33,p[1]); }
        for(let k=0;k<lot.perRow&&placed<lot.stalls;k++,placed++){ if(rnd()>occ) continue; const p=P(-L/2+S.edge+(k+.5)*S.w,vc); cars.push({x:p[0],z:p[1],rot:(ax?Math.PI/2:0)+(face>0?0:Math.PI)}); }
      }
      /* light standards down the aisle */
      for(let u=-L/2+14;u<L/2-8;u+=32){ const p=P(u,v0+S.d+S.aisle/2); b.cyl(.25,10,M.steel,p[0],5,p[1],6); b.box(2.4,.4,.8,M.door,p[0],10,p[1]); }
    }
    /* curb and planted end islands */
    for(const e of [-1,1]){ const p=P(e*(L/2-1),0); b.box(ax?D-2:1.2,.45,ax?1.2:D-2,M.plinth,p[0],.3,p[1]); }
  }
  // Perimeter fence (west, north and south; the beach is the eastern boundary), with a gate on the avenue.
  let fx0=1e9,fz0=1e9,fz1=-1e9; plan.rects.forEach(r=>{ fx0=Math.min(fx0,r.x-r.hx); fz0=Math.min(fz0,r.z-r.hz); fz1=Math.max(fz1,r.z+r.hz); });
  const X0=Math.round(fx0-50), X1=coastX-210, Z0=Math.round(fz0-50), Z1=Math.round(fz1+50), post=(x,z)=>{ const y=cape3dGroundY(x,z); b.box(.25,2.6,.25,M.fence,x,y+1.3,z); return y; };
  const run=(ax,az,bx,bz,gapAt)=>{ const len=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.round(len/8)); let prev=null;
    for(let i=0;i<=n;i++){ const x=ax+(bx-ax)*i/n, z=az+(bz-az)*i/n; if(gapAt&&Math.hypot(x-gapAt.x,z-gapAt.z)<18){ prev=null; continue; } const y=post(x,z);
      if(prev){ const mx=(x+prev.x)/2, mz=(z+prev.z)/2, my=(y+prev.y)/2, l=Math.hypot(x-prev.x,z-prev.z); b.add(new THREE.BoxGeometry(.08,.08,l),M.fence,mx,my+2.5,mz,Math.atan2(x-prev.x,z-prev.z),-Math.atan2(y-prev.y,l)); b.add(new THREE.BoxGeometry(.06,.06,l),M.fence,mx,my+1.2,mz,Math.atan2(x-prev.x,z-prev.z),-Math.atan2(y-prev.y,l)); }
      prev={x,z,y}; } };
  run(X0,Z0,X0,Z1,{x:X0,z:roadZ}); run(X0,Z0,X1,Z0,null); run(X0,Z1,X1,Z1,null);
  // Gatehouse with a canopy over the avenue and a barrier arm.
  const gx=X0+40, gy=cape3dGroundY(gx,roadZ);
  b.box(6,4,5,M.white,gx,gy+2,roadZ+13); b.box(6.4,.4,5.4,M.trim,gx,gy+4.2,roadZ+13); b.box(14,1,32,M.trim,gx,gy+7,roadZ+2);
  for(const s of [-1,1]) b.box(.7,7,.7,M.steel,gx+s*6,gy+3.5,roadZ+17); b.box(.3,.3,11,M.red,gx-3,gy+1.1,roadZ+5);
  // Water tower in the first open spot.
  for(const c of [[-150,120],[-160,560],[60,640],[620,650],[300,-150]]){
    if(cape3dSiteBlocked(plan,c[0],c[1],30)||coastX-c[0]<200) continue; const y=cape3dGroundY(c[0],c[1]), H=34;
    for(let k=0;k<4;k++){ const a=k/4*6.283+.785; b.add(new THREE.CylinderGeometry(.5,.7,H,6),M.steel,c[0]+Math.cos(a)*4.5,y+H/2,c[1]+Math.sin(a)*4.5,0,-Math.sin(a)*.12,Math.cos(a)*.12); }
    b.cyl(9,8,M.white,c[0],y+H+4,c[1],20); b.add(new THREE.ConeGeometry(9.2,4,20),M.white,c[0],y+H+10,c[1]); b.cyl(9.1,1.4,M.blue,c[0],y+H+3,c[1],20);
    break;
  }
  b.flush(g,true);
  if(materials.kit){ const pal=[[.86,.87,.88],[.86,.87,.88],[.05,.055,.06],[.36,.39,.42],[.42,.035,.03],[.04,.09,.26],[.62,.56,.42],[.1,.17,.12],[.5,.6,.68]], by={car:[],van:[],pickup:[]}; cars.forEach(c=>{ const k=rnd(); by[k<.7?'car':k<.87?'pickup':'van'].push(c); });
    for(const k in by) capeKitInstances(g,materials.kit,k,by[k],'cape3d_cars_'+k,()=>pal[Math.floor(rnd()*pal.length)]); capeKitInstances(g,materials.kit,'truck',trucks,'cape3d_trucks'); capeKitCrawler(g,materials); cars.length=trucks.length=0; }
  if(cars.length){
    const body=new THREE.BoxGeometry(1.9,1.1,4.5); body.translate(0,.75,0); const cab=new THREE.BoxGeometry(1.7,.75,2.4); cab.translate(0,1.65,-.2);
    const geo=cape3dMergeGeometries([{geo:body,color:0xffffff},{geo:cab,color:0x3a4650}]);
    const pal=[[.85,.86,.88],[.12,.13,.15],[.55,.58,.62],[.62,.12,.1],[.15,.25,.48],[.82,.8,.74],[.3,.34,.3]];
    const im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.45}),cars.length), m=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), p=new THREE.Vector3(), s=new THREE.Vector3(1,1,1), c=new THREE.Color();
    cars.forEach((car,i)=>{ q.setFromAxisAngle(up,car.rot); m.compose(p.set(car.x,.3,car.z),q,s); im.setMatrixAt(i,m); const k=pal[Math.floor(rnd()*pal.length)]; c.setRGB(k[0],k[1],k[2]); im.setColorAt(i,c); });
    im.castShadow=true; im.receiveShadow=true; im.name='cape3d_cars'; g.add(im);
  }
  if(trucks.length){
    const trailer=new THREE.BoxGeometry(2.6,3.6,15); trailer.translate(0,2.6,0); const cabG=new THREE.BoxGeometry(2.5,3.2,3.4); cabG.translate(0,2,-9.6);
    const geo=cape3dMergeGeometries([{geo:trailer,color:0xe8eaec},{geo:cabG,color:0x9a2f22}]);
    const im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.3}),trucks.length), m=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), p=new THREE.Vector3(), s=new THREE.Vector3(1,1,1);
    trucks.forEach((t,i)=>{ q.setFromAxisAngle(up,t.rot); m.compose(p.set(t.x,.3,t.z),q,s); im.setMatrixAt(i,m); });
    im.castShadow=true; im.receiveShadow=true; im.name='cape3d_trucks'; g.add(im);
  }
  root.add(g); return g;
}
/* The propellant farm: tanker loading rack, an RP-1 tank field inside a containment dike, an air-separation plant
   (cold box, distillation columns, compressor hall, cooling tower, substation) making LOX/LN2, LOX spheres and
   vacuum-jacketed tanks, LN2 bullets, LH2 spheres with a boil-off flare stack, and a pipe rack that runs across the
   avenue on a bridge and into the pad. Laid out west (campus side, the least hazardous) to east (the pad). */
function cape3dTankFarm(root,plan,materials,descriptors){
  const F=plan&&plan.farm; if(!F) return null;
  const M=materials.detail, g=new THREE.Group(); g.name='cape3d_tank_farm'; const b=cape3dBatch(), rnd=mulberry(9127);
  const X0=F.x-F.hx, X1=F.x+F.hx, Z0=F.z-F.hz, Z1=F.z+F.hz, W=X1-X0, tank=materials.tank, white=M.white, steel=M.steel, conc=M.plinth, trucks=[];
  const sx=f=>X0+W*f; /* zones by fraction of the farm's width */
  const legs=(x,z,r,yC)=>{ for(let k=0;k<8;k++){ const a=k/8*6.283; b.cyl(.55,yC,steel,x+Math.cos(a)*r*.78,yC/2,z+Math.sin(a)*r*.78,6); } b.cyl(r*.9,.6,steel,x,yC*.55,z,16); };
  const kitList=[]; const sphere=(x,z,r,mat)=>{ if(materials.kit){ kitList.push({m:'lox_sphere',x,y:0,z,s:r/9,ry:Math.PI/2}); return; } const yC=r+6; b.box(r*2.4,.5,r*2.4,conc,x,.25,z); b.sphere(r,mat||white,x,yC,z); legs(x,z,r,yC); b.cyl(.35,yC+r+2,steel,x+r*1.05,(yC+r+2)/2,z,6); /* stair/riser */ };
  const vtank=(x,z,r,h,mat)=>{ b.cyl(r,h,mat||tank,x,h/2,z,20); b.cyl(r*1.02,.6,M.trim,x,h+.3,z,20); b.cyl(r*.15,1.2,steel,x,h+.9,z,8); };
  const dike=(x0,z0,x1,z1,h)=>{ b.box(x1-x0,.3,z1-z0,conc,(x0+x1)/2,.15,(z0+z1)/2); for(const z of [z0,z1]) b.box(x1-x0,h,1,conc,(x0+x1)/2,h/2,z); for(const x of [x0,x1]) b.box(1,h,z1-z0,conc,x,h/2,(z0+z1)/2); };
  const pad=(x0,z0,x1,z1)=>b.box(x1-x0,.22,z1-z0,conc,(x0+x1)/2,.11,(z0+z1)/2);
  const zc=(Z0+Z1-30)/2, top=Z0+12, bot=Z1-36; /* usable band: the avenue side holds the service road and the pipe rack */
  /* perimeter fence for the whole farm */
  for(let x=X0;x<=X1;x+=8) for(const z of [Z0,Z1]) b.box(.25,2.8,.25,M.fence,x,1.4,z);
  for(let z=Z0;z<=Z1;z+=8) for(const x of [X0,X1]) b.box(.25,2.8,.25,M.fence,x,1.4,z);
  for(const z of [Z0,Z1]) b.box(W,.1,.1,M.fence,F.x,2.6,z); for(const x of [X0,X1]) b.box(.1,.1,F.hz*2,M.fence,x,2.6,F.z);
  /* internal service roads: one along the avenue side, spurs up between the zones */
  b.box(W-8,.25,10,M.asphalt,F.x,.3,Z1-12); for(const f of [.125,.335,.535,.735]) b.box(8,.25,Z1-12-top,M.asphalt,sx(f),.3,(top+Z1-12)/2);
  /* 1. tanker loading racks + control house (west) */
  { const x0=sx(.01), x1=sx(.115); pad(x0,top,x1,bot); const x=(x0+x1)/2;
    for(const z of [zc-40,zc+20]){ b.box(26,.6,40,M.trim,x,9,z); for(const dx of [-12,12]) for(const dz of [-18,0,18]) b.cyl(.5,9,steel,x+dx,4.5,z+dz,6);
      for(const dz of [-12,0,12]){ b.box(1.2,6,1.2,steel,x,3,z+dz); if(rnd()<.8) trucks.push({x:x+(dz>0?5:-5),z:z+dz,rot:Math.PI/2}); } }
    b.box(22,7,14,M.white,x,3.5,top+12); b.box(22.6,.5,14.6,M.trim,x,7.2,top+12); b.box(22,.25,20,M.asphalt,x,.3,bot-12); }
  /* 2. RP-1 tank field: 3 x 5 tanks in a containment dike */
  { const x0=sx(.135), x1=sx(.32), nx=3, nz=5, spx=(x1-x0-16)/nx, spz=(bot-top-12)/nz, r=Math.min(13,spx*.4,spz*.4);
    dike(x0,top,x1,bot,2); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) vtank(x0+8+spx*(i+.5),top+6+spz*(j+.5),r,13+((i+j)%3)*2.5,tank);
    for(let j=0;j<nz;j++) b.box(x1-x0-12,.5,.5,steel,(x0+x1)/2,1.2,top+6+spz*(j+.5)+r+2); }
  /* 3. air-separation plant (two trains): cold boxes, columns, compressor hall, cooling towers, substation */
  { const x0=sx(.345), x1=sx(.525), cx=(x0+x1)/2; pad(x0,top,x1,bot);
    for(const [dx,h] of [[-22,46],[8,40]]){ const x=cx+dx, z=zc-25; b.box(10,h,10,M.white,x,h/2,z); b.box(10.6,.6,10.6,M.trim,x,h+.3,z); for(let y=8;y<h;y+=9) b.box(11.2,.25,11.2,steel,x,y,z); b.cyl(2.6,h+8,steel,x+9,(h+8)/2,z-3,12); b.cyl(2,h-6,steel,x+9,(h-6)/2,z+5,12); }
    b.box(x1-x0-16,14,24,materials.building,cx,7,zc+18); b.box(x1-x0-15,.8,25,M.trim,cx,14.4,zc+18); for(let k=0;k<6;k++) b.cyl(1.6,6,M.hvac,x0+16+k*(x1-x0-32)/5,17,zc+18,10);
    const ct=top+14; for(const ox of [-26,26]){ b.box(40,10,14,M.trim,cx+ox,5,ct); for(let k=0;k<3;k++){ b.cyl(4.6,3.6,M.hvac,cx+ox-13+k*13,11.8,ct,16,4.2); b.cyl(4,.4,M.fan,cx+ox-13+k*13,13.7,ct,12); (g.userData.steam=g.userData.steam||[]).push({x:cx+ox-13+k*13,y:14,z:ct}); } }
    const ss=bot-12; for(let k=0;k<5;k++){ b.box(5,6,4,M.door,x0+14+k*9,3,ss); b.cyl(.35,9,steel,x0+14+k*9,4.5,ss+5,6); } b.box(44,.4,.4,steel,x0+32,9,ss+5);
    for(let x=x0+6;x<=x0+60;x+=3) for(const z of [ss-7,ss+9]) b.box(.2,2.4,.2,M.fence,x,1.2,z); }
  /* 4. LOX storage: 2 x 3 spheres + vacuum-jacketed verticals */
  { const x0=sx(.545), x1=sx(.725), r=Math.min(15,(x1-x0)/6.5); pad(x0,top,x1,bot);
    for(let i=0;i<2;i++) for(let j=0;j<3;j++) sphere(x0+r*1.5+i*(r*2.7),top+r*1.4+j*((bot-top-r*2.8)/2),r,white);
    for(let k=0;k<4;k++) vtank(x1-10,top+16+k*((bot-top-32)/3),4.4,28,white); }
  /* 5. LH2 spheres (2 x 2), a row of LN2/GN2 bullets between them, and the boil-off flare stack (east, nearest the pad) */
  { const x0=sx(.745), x1=sx(.95), r=Math.min(17,(x1-x0)/5.4); pad(x0,top,x1,bot);
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) sphere(x0+r*1.4+i*(r*2.8),top+r*1.5+j*((bot-top-r*3)),r,white);
    for(let k=0;k<6;k++){ const x=x0+12+k*((x1-x0-24)/5), z=zc; b.cyl(3,22,white,x,5.2,z,14,null,Math.PI/2); for(const dz of [-7,7]) b.box(5,2.6,1.2,conc,x,1.3,z+dz); }
    const fx=sx(.98), fz=top+8; b.cyl(.9,38,steel,fx,19,fz,8); b.cyl(1.2,3,M.red,fx,39.5,fz,10); for(let k=0;k<3;k++){ const a=k/3*6.283; b.cyl(.12,38,M.fence,fx+Math.cos(a)*8,19,fz+Math.sin(a)*8,4,.12,Math.sin(a)*.22,-Math.cos(a)*.22); } }
  /* 7. pipe rack: along the farm's avenue side, then on a bridge across the avenue into the pad */
  { const pad=(descriptors||[]).find(d=>d&&d.key==='pad'), rz=Z1-24, H=7;
    const bent=(x,z,alongX)=>{ for(const o of [-2.5,2.5]) b.box(.5,H,.5,steel,x+(alongX?0:o),H/2,z+(alongX?o:0)); b.box(alongX?.5:6,.5,alongX?6:.5,steel,x,H,z); };
    const run=(ax,az,bx,bz)=>{ const alongX=Math.abs(bx-ax)>Math.abs(bz-az), len=Math.hypot(bx-ax,bz-az); for(let t=0;t<=len;t+=12) bent(ax+(bx-ax)*t/len,az+(bz-az)*t/len,alongX);
      for(const o of [-1.8,-.6,.6,1.8]){ const mx=(ax+bx)/2, mz=(az+bz)/2; b.cyl(.35,len,o===-1.8?M.blue:white,mx+(alongX?0:o),H+.9,mz+(alongX?o:0),8,null,alongX?0:Math.PI/2,alongX?Math.PI/2:0); } };
    const xA=sx(.2), xB=X1+20; run(xA,rz,xB,rz);
    if(pad){ const pz=pad.position.z, px=pad.position.x-pad.footprint.x*.7-6; run(xB,rz,xB,pz); run(xB,pz,px,pz); } }
  b.flush(g,true); if(materials.kit){ capeKitPlace(g,materials.kit,kitList); capeKitInstances(g,materials.kit,'tanker',trucks,'cape3d_tankers'); trucks.length=0; }
  if(trucks.length){
    const trailer=new THREE.CylinderGeometry(1.4,1.4,12,12); trailer.rotateX(Math.PI/2); trailer.translate(0,2.6,0); const cabG=new THREE.BoxGeometry(2.5,3.2,3.4); cabG.translate(0,2,-8.2);
    const im=new THREE.InstancedMesh(cape3dMergeGeometries([{geo:trailer,color:0xdfe5e8},{geo:cabG,color:0x1f4f8a}]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.5}),trucks.length), m=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), p=new THREE.Vector3(), s=new THREE.Vector3(1,1,1);
    trucks.forEach((t,i)=>{ q.setFromAxisAngle(up,t.rot); m.compose(p.set(t.x,.4,t.z),q,s); im.setMatrixAt(i,m); }); im.castShadow=true; im.receiveShadow=true; im.name='cape3d_tankers'; g.add(im);
  }
  root.add(g); return g;
}
function cape3dFacilityGroup(d, materials){
  const g=new THREE.Group(); g.name='cape3d_'+d.key; g.userData.facilityKey=d.key;
  g.position.set(d.position.x,0,d.position.z); if(d.type==='hall') return capeHallGroup(g,d,materials);
  if(materials.kit){ if(d.type==='pad'||d.type==='rivalpad'){ capeKitPad(g,d,materials); return g; } if(capeKitFacility(g,d,materials)) return g; }
  const w=d.footprint.x, z=d.footprint.z, h=d.height;
  const dark=materials.dark, metal=materials.metal, concrete=materials.concrete, glass=materials.glass;
  if(d.type==='pad'||d.type==='rivalpad'){
    /* fallback geometry: lifted so its slab meets the raised deck height the vehicle stands on */
    g.position.y=CAPE3D_PAD_DECK_Y-(1+z*.04); cape3dBox(g,w,z*0.08+g.position.y,z,concrete,0,1-g.position.y*.5,0,false);
    const launchX=-w*.18, warning=cape3dMaterial(0xf2bd58,.55,.2), profile=d.type==='rivalpad'?cape3dVehicleDetailProfile({totalH:120,maxW:18}):cape3dCurrentVehicleDetailProfile();
    g.userData.padClass=profile.kind;
    // Every pad has a real exhaust opening and hold-down table; their scale grows with the vehicle.
    cape3dBox(g,w*(profile.rail ? .18 : .34),.38,z*(profile.rail ? .25 : .52),dark,launchX,2.18,0,false);
    cape3dBox(g,w*(profile.rail ? .13 : .21),.7,z*(profile.rail ? .18 : .31),metal,launchX,2.52,0,false);
    for(const zs of [-1,1]){ cape3dBox(g,w*.08,3.8,2.6,metal,launchX-w*.08,4.35,zs*z*.18); cape3dBox(g,w*.08,3.8,2.6,metal,launchX+w*.08,4.35,zs*z*.18); }
    for(let i=-3;i<=3;i++) cape3dBox(g,w*.028,.24,z*.5,i%2?warning:dark,launchX+i*w*.045,2.42,0,false);
    if(profile.rail){
      // A compact, portable guide rail and adjustable cradles suit the earliest sounding rockets.
      const railH=h*.62, railX=launchX+w*.13;
      for(const zs of [-1,1]) cape3dBox(g,2.2,railH,2.2,metal,railX,3+railH*.5,zs*7);
      for(let y=12;y<railH;y+=13){ cape3dBox(g,2.1,1.1,16,metal,railX,3+y,0); const brace=cape3dBox(g,1.2,16,1.2,metal,railX,3+y-6,0); brace.rotation.x=Math.PI*.25; }
      for(const y of [20,railH*.62]) cape3dBox(g,w*.13,1.5,3.2,warning,(railX+launchX)*.5,3+y,0,false);
      cape3dBox(g,w*.30,1.2,5,dark,w*.23,2.7,z*.30,false);
    } else {
      // Orbital strongbacks are deliberately shorter; heavy launchers receive a full-height lattice tower.
      const towerH=h*(profile.strongback ? .74 : 1), towerX=w*.28, tower=new THREE.Group(); tower.position.set(towerX,3+towerH*.5,0); g.add(tower);
      const towerHalf=profile.strongback?8:11;
      for(const sx of [-1,1]) for(const sz of [-1,1]) cape3dBox(tower,profile.strongback?2.2:3,towerH,profile.strongback?2.2:3,metal,sx*towerHalf,0,sz*towerHalf);
      for(let y=-towerH*.42;y<towerH*.43;y+=14){ cape3dBox(tower,towerHalf*2+3,1.3,1.3,metal,0,y,0); cape3dBox(tower,1.3,1.3,towerHalf*2+3,metal,0,y,0); }
      for(let i=0;i<profile.armCount;i++){
        const y=towerH*(.33+i*(profile.armCount===1?0:.48/(profile.armCount-1))), armW=(towerX-launchX)*.92;
        const arm=cape3dBox(g,armW,2.3,profile.kind==='superheavy'?8:5.5,metal,(towerX+launchX)*.5,y,0,false); arm.userData.serviceArm=true;
        cape3dBox(g,armW*.48,.65,profile.kind==='superheavy'?10:7,warning,(towerX+launchX)*.5,y-2,0,false);
      }
      // Tail-service masts put propellant, power and pneumatics at the base of the stack.
      for(const zs of [-1,1]){ cape3dBox(g,5,14,5,dark,launchX+w*.09,9,zs*z*.13); cape3dBox(g,w*.13,2.2,4,metal,launchX+w*.035,15,zs*z*.13); }
    }
    const mastPositions=profile.lightningMasts===3?[[-w*.23,-z*.38],[-w*.23,z*.38],[w*.48,0]]:(profile.lightningMasts===2?[[-w*.24,-z*.36],[-w*.24,z*.36]]:[[w*.42,z*.28]]);
    mastPositions.forEach(pos=>{ cape3dCylinder(g,.75,h*.95,metal,pos[0],h*.475,pos[1]); const cap=cape3dMesh(new THREE.ConeGeometry(1.7,7,8),warning,pos[0],h*.95+3.5,pos[1],false); g.add(cap); });
    for(let i=0;i<profile.tankCount;i++){ const x=-w*(.31+i*.14); cape3dCylinder(g,8.5,16,materials.tank,x,8,z*.28); const dome=cape3dMesh(new THREE.SphereGeometry(8.5,16,9),materials.tank,x,16,z*.28,false); dome.scale.y=.45; g.add(dome); }
    if(profile.deluge){
      const ring=cape3dMesh(new THREE.TorusGeometry(w*.13,1.25,8,28),materials.tank,launchX,6,0,false); ring.rotation.x=Math.PI*.5; g.add(ring);
      cape3dCylinder(g,1.3,34,materials.tank,-w*.54,17,-z*.22); cape3dBox(g,w*.38,2.5,2.5,materials.tank,-w*.36,33,-z*.22,false);
      const waterTank=cape3dMesh(new THREE.SphereGeometry(12,18,12),materials.tank,-w*.54,44,-z*.22,false); waterTank.scale.y=.72; g.add(waterTank);
    }
  } else if(d.type==='dishes'){
    cape3dBox(g,w,h*.22,z,dark,0,h*.11,0);
    const count=3;
    for(let i=0;i<count;i++){
      const dish=new THREE.Group(), x=((i-(count-1)/2)/(count||1))*w*.55; dish.position.set(x,h*.38,0); g.add(dish);
      cape3dCylinder(dish,2.4,h*.38,metal,0,0,0);
      const bowl=cape3dMesh(new THREE.SphereGeometry(24,24,14,0,Math.PI*2,0,Math.PI*.42),materials.dish,0,h*.38,0); bowl.rotation.x=-Math.PI*.52; dish.add(bowl);
      const feed=cape3dMesh(new THREE.SphereGeometry(3.2,12,8),materials.dark,0,h*.38+7,-10,false); dish.add(feed);
    }
  } else if(d.type==='dome'){
    cape3dBox(g,w*1.2,1.4,z*1.2,materials.apron||concrete,0,.1,0,false);
    cape3dBox(g,w,h*.18,z,dark,0,h*.09,0);
    if(materials.accent) cape3dBox(g,w*1.01,1.2,z*1.01,materials.accent,0,h*.18-2.2,0,false);
    const dome=cape3dMesh(new THREE.SphereGeometry(Math.min(w,z)*.38,24,14,0,Math.PI*2,0,Math.PI*.5),materials.dome,0,h*.18,0); g.add(dome);
  } else {
    const wall=CAPE3D_FACILITY_WALL[d.type]||0x7e9cb3, roof=materials.roof||metal;
    const sideZ=cape3dFacadeMaterial(wall,w,h,materials), sideX=cape3dFacadeMaterial(wall,z,h,materials);
    cape3dBox(g,w*1.26,1.4,z*1.26,materials.apron||concrete,0,.1,0,false);
    g.add(cape3dMesh(new THREE.BoxGeometry(w,h,z),[sideX,sideX,roof,roof,sideZ,sideZ],0,h*.5,0));
    // Parapet cap, a HUD-cyan accent line that glows after dark, and rooftop plant for scale.
    cape3dBox(g,w*1.02,3,z*1.02,metal,0,h+1.5,0);
    if(materials.accent) cape3dBox(g,w*1.03,1.5,z*1.03,materials.accent,0,h-3.5,0,false);
    const units=Math.max(1,Math.min(4,Math.round(w/70)));
    for(let i=0;i<units;i++){ const ux=((i+.5)/units-.5)*w*.7, uz=(i%2?-1:1)*z*.2; cape3dBox(g,Math.min(26,w*.14),6,Math.min(18,z*.14),roof,ux,h+6,uz); }
    if(d.type==='vab') for(let i=-1;i<=1;i++) cape3dBox(g,w*.16,h*.62,1.2,dark,i*w*.25,h*.31,z*.512,false);
    if(d.type==='prod') for(let i=-1;i<=1;i++) cape3dBox(g,w*.2,10,1.2,metal,i*w*.25,h+7,z*.505,false);
    if(d.type==='control') cape3dCylinder(g,2.2,26,metal,0,h+13,0);
  }
  try{ cape3dFacilityDetail(g,d,materials); }catch(e){}
  return g;
}
// Graphics pass 2 (2026-11-16): vehicle realism. Presentation only -- stage count, heights, radii,
// nozzle plane and sub-group topology are exactly what they were, so staging/trajectory code is
// untouched. The detail vocabulary is taken from flown hardware:
//   v2      A-4 / Redstone black-and-white roll-pattern quadrants
//   saturn  Saturn I / V black roll stripes and band on white
//   cryo    LH2/LOX stages: white insulation with a frost band (S-II, S-IVB, Centaur)
//   steel   stainless tankage with weld rings (Atlas balloon tanks, Starship)
//   titan   bare aluminium/olive-drab storable stages (Titan II, Proton, R-7 lineage)
//   solid   segmented motor casings with field joints (UA1205, Shuttle SRB)
const CAPE3D_ENGINE_HULL={a4:'v2',kerolox_mk1:'white',kerolox_le:'white',kerolox_mk2:'steel',vernier_v:'titan',kerolox_mk3:'saturn',f1_class:'saturn',hydrolox_up:'cryo',hydrolox_rl10:'cryo',hyper_storable:'titan',methalox:'steel',methalox_vac:'steel',solid_castor:'solid',solid_scout:'solid',solid_srb:'solid',corporal:'white',redstone_a7:'white',gamma2:'steel',gamma8:'steel',rd107:'titan',rd0110:'titan',rd119:'titan',lr87:'titan',lr91:'titan',rd253:'titan',nk33:'titan',rd180:'steel',merlin1d:'white',rs25:'cryo',rs68:'cryo',rl10b2:'cryo'};
function cape3dHullStyle(engineId){ return CAPE3D_ENGINE_HULL[String(engineId||'')]||'white'; }
const _cape3dHullTextures={};
/* OV-B2c: main tanks in the look of what they are made of. `ink` is for checks and lettering. Ordinary aluminium is painted, as it always was. */
const HULL_BARE={alli:{ink:'#1d2329',rough:.4,metal:.3},composite:{ink:'#aeb6bc',rough:.32,metal:.15},steel:{ink:'#1b2026',rough:.24,metal:.35}};
function cape3dHullBare(ctx,W,H,tank,asp,rnd){
  if(tank==='composite'){ const c=6, k=Math.max(2,Math.round(c/asp)); for(let y=0,j=0;y<H;y+=k,j++) for(let x=0,i=0;x<W;x+=c,i++){ const t=((i+j)%4)<2, v=(t?46:26)+Math.floor(rnd()*7); ctx.fillStyle='rgb('+v+','+(v+2)+','+(v+6)+')'; ctx.fillRect(x,y,c,k); } return; }
  const al=tank==='alli'; ctx.fillStyle=al?'#8f9ba6':'#c3ccd2'; ctx.fillRect(0,0,W,H);
  for(let i=0;i<900;i++){ ctx.fillStyle=rnd()>.5?'rgba(255,255,255,'+(al?.10:.16)+')':'rgba(28,38,50,'+(al?.10:.07)+')'; ctx.fillRect(rnd()*W,0,1+rnd()*2,H); }
  const n=al?10:16; for(let k=1;k<n;k++){ const y=Math.round(k*H/n); ctx.fillStyle=al?'rgba(228,238,246,.55)':'rgba(70,60,56,.35)'; ctx.fillRect(0,y,W,al?3:2); ctx.fillStyle='rgba(24,32,42,.35)'; ctx.fillRect(0,y+(al?3:2),W,1); } // weld beads; steel is rolled in narrow rings
}
function cape3dHullTexture(style,label,aspect,tank){ const bare=style!=='solid'&&HULL_BARE[tank]||null; if(!bare) tank='';
  // aspect = stage height / circumference, bucketed, so lettering is drawn pre-squashed and reads
  // undistorted once the square canvas is wrapped round a tall barrel.
  const asp=Math.max(.5,Math.min(6,Math.round((Number(aspect)||1)*2)/2)), key=style+'|'+(label||'')+'|'+asp+'|'+(tank||''); if(_cape3dHullTextures[key]) return _cape3dHullTextures[key];
  const cv=document.createElement('canvas'), W=512, H=512; cv.width=W; cv.height=H; const ctx=cv.getContext('2d'); if(!ctx) return null;
  const rnd=mulberry(style.length*977+31), ink=bare?bare.ink:'#14181c';
  ctx.fillStyle=style==='steel'?'#dfe5e8':(style==='titan'?'#c9cfc4':(style==='solid'?'#f1eee6':'#ffffff')); ctx.fillRect(0,0,W,H); if(bare) cape3dHullBare(ctx,W,H,tank,asp,rnd);
  if(style==='v2'){ for(let row=0;row<3;row++) for(let col=0;col<4;col++) if((row+col)%2){ ctx.fillStyle=ink; ctx.fillRect(col*W/4,row*H/3,W/4,H/3); } }
  if(style==='saturn'){
    ctx.fillStyle=ink; for(let col=0;col<4;col++){ ctx.fillRect(col*W/4+W/16,H*.60,W/8,H*.40); ctx.fillRect(col*W/4+W/16+W/8,H*.07,W/8,H*.21); }
    ctx.fillRect(0,H*.28,W,H*.035);
  }
  if(style==='cryo'){
    const g=ctx.createLinearGradient(0,H*.18,0,H*.62); g.addColorStop(0,'rgba(196,224,242,0)'); g.addColorStop(.35,'rgba(196,224,242,.42)'); g.addColorStop(1,'rgba(196,224,242,0)'); ctx.fillStyle=g; ctx.fillRect(0,H*.18,W,H*.44);
    for(let i=0;i<900;i++){ ctx.fillStyle='rgba(255,255,255,'+(.25+rnd()*.5)+')'; ctx.fillRect(rnd()*W,H*(.26+rnd()*.26),1+rnd()*3,1+rnd()*2); }
    ctx.fillStyle=ink; ctx.fillRect(0,H*.9,W,H*.03);
  }
  if(style==='steel'&&!bare){
    for(let i=0;i<260;i++){ ctx.fillStyle=rnd()>.5?'rgba(255,255,255,.10)':'rgba(40,50,60,.07)'; ctx.fillRect(rnd()*W,0,1+rnd()*2,H); }
    const g=ctx.createLinearGradient(0,H*.8,0,H); g.addColorStop(0,'rgba(90,70,60,0)'); g.addColorStop(1,'rgba(90,70,60,.30)'); ctx.fillStyle=g; ctx.fillRect(0,H*.8,W,H*.2);
  }
  if(style==='titan'&&!bare){ ctx.fillStyle='rgba(60,70,58,.55)'; ctx.fillRect(0,H*.44,W,H*.12); ctx.fillStyle=ink; ctx.fillRect(0,H*.02,W,H*.03); }
  if(style==='solid'){ ctx.fillStyle=ink; ctx.fillRect(0,H*.04,W,H*.035); for(let k=1;k<4;k++){ ctx.fillStyle='rgba(20,24,28,.75)'; ctx.fillRect(0,k*H/4-3,W,3); ctx.fillRect(0,k*H/4+5,W,2); } }
  // Shared construction detail: ring welds, longitudinal seams, rivet lines and light weathering.
  const rings=style==='steel'?9:6;
  for(let k=1;k<rings;k++){ const y=Math.round(k*H/rings); ctx.fillStyle='rgba(15,20,26,.24)'; ctx.fillRect(0,y,W,2); ctx.fillStyle='rgba(255,255,255,.20)'; ctx.fillRect(0,y+2,W,1);
    for(let x=4;x<W;x+=9){ ctx.fillStyle='rgba(15,20,26,.20)'; ctx.fillRect(x,y-4,2,2); } }
  for(let k=0;k<8;k++){ const x=Math.round(k*W/8); ctx.fillStyle='rgba(15,20,26,.13)'; ctx.fillRect(x,0,1,H); }
  for(let i=0;i<70;i++){ const x=rnd()*W, y=rnd()*H, len=20+rnd()*90; const g=ctx.createLinearGradient(0,y,0,y+len); g.addColorStop(0,'rgba(70,60,48,.10)'); g.addColorStop(1,'rgba(70,60,48,0)'); ctx.fillStyle=g; ctx.fillRect(x,y,1+rnd()*3,len); }
  if(label&&(style==='white'||style==='saturn'||style==='cryo'||style==='titan')){
    ctx.font='700 30px "Roboto Condensed","Arial Narrow",sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    for(const u of [.3125,.8125]){ ctx.save(); ctx.translate(W*u,H*(style==='saturn'?.45:.5)); ctx.rotate(-Math.PI/2); ctx.scale(1/asp,1); ctx.fillStyle=bare?(tank==='composite'?'#e6eaed':ink):style==='saturn'?'#b3261e':'#1b2026'; ctx.fillText(String(label).toUpperCase().slice(0,18),0,0); ctx.restore(); }
  }
  const tx=new THREE.CanvasTexture(cv); tx.wrapS=THREE.RepeatWrapping; if('colorSpace' in tx) tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8;
  return (_cape3dHullTextures[key]=tx);
}
function cape3dCorrugationTexture(){
  if(cape3dCorrugationTexture._tx) return cape3dCorrugationTexture._tx;
  const cv=document.createElement('canvas'); cv.width=32; cv.height=8; const ctx=cv.getContext('2d'); if(!ctx) return null;
  const g=ctx.createLinearGradient(0,0,32,0); g.addColorStop(0,'#5d6870'); g.addColorStop(.3,'#f4f7f9'); g.addColorStop(.6,'#aab4bb'); g.addColorStop(1,'#4d575e'); ctx.fillStyle=g; ctx.fillRect(0,0,32,8);
  const tx=new THREE.CanvasTexture(cv); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; if('colorSpace' in tx) tx.colorSpace=THREE.SRGBColorSpace;
  return (cape3dCorrugationTexture._tx=tx);
}
// A real nozzle contour (chamber, throat, bell) rather than a plain cone. Local y runs -5 (exit) .. +5.
function cape3dBellGeometry(exitR){
  const pts=[], n=12; for(let k=0;k<=n;k++){ const t=k/n; pts.push(new THREE.Vector2(exitR*(.26+.74*Math.pow(1-t,.55)),-5+t*8.2)); }
  pts.push(new THREE.Vector2(exitR*.40,3.9)); pts.push(new THREE.Vector2(exitR*.44,4.6)); pts.push(new THREE.Vector2(exitR*.30,5));
  return new THREE.LatheGeometry(pts,18);
}
// E4.7 visual staging: the rocket mesh is built once (buildCape3DScene) and reused across flights
// (cape3dEnterLaunchPresentation just repositions it), so any pieces detached during a PRIOR flight
// must be reattached before a new one starts — otherwise the second launch would be missing its
// first stage. Reattaches at identity local transform, exactly how each sub-group was originally
// built, so this is a true reset, not an approximation.
function cape3dResetStaging(rocket){
  if(!rocket||!rocket.userData) return;
  sepRestore(rocket);
  rocket.userData.separatedKeys={};
  (rocket.userData.hotBells||[]).forEach(m=>{ if(m){ m.userData.heat=0; m.emissiveIntensity=0; } });
}
function cape3dLaunchBaseY(rocket){
  const nozzleY=(rocket&&rocket.userData&&Number.isFinite(rocket.userData.nozzleY))?rocket.userData.nozzleY:0;
  return CAPE3D_PAD_DECK_Y+CAPE3D_NOZZLE_CLEARANCE-nozzleY;
}
function cape3dLandscapeLayout(){
  // A broad, low-detail coastal shelf keeps the Cape beneath the vehicle during the range-wide
  // camera beat. Land still ends exactly at the shoreline (never under the ocean), while the
  // detailed facilities/roads remain concentrated in their original kilometre-scale footprint.
  const landWidth=CAPE3D_EXTENDED_LAND_INLAND_M;
  return {coastX:CAPE3D_COAST_X,land:{width:landWidth,centerX:CAPE3D_COAST_X-landWidth*.5,depth:CAPE3D_EXTENDED_LAND_DEPTH_M},ocean:{width:CAPE3D_OCEAN_WIDTH_M,centerX:CAPE3D_COAST_X+CAPE3D_OCEAN_WIDTH_M*.5,depth:CAPE3D_OCEAN_DEPTH_M}};
}
function cape3dLandscapeTextureRepeat(layout,metresPerTile){
  const land=(layout&&layout.land)||{}, tile=Math.max(100,Number(metresPerTile)||400);
  return {x:Math.max(1,(Number(land.width)||1)/tile),y:Math.max(1,(Number(land.depth)||1)/tile)};
}
function cape3dRoads(materials){
  const g=new THREE.Group(); g.name='cape3d_roads';
  if(materials.kit) capeKitRoads(g,materials);
  for(const r of cape3dRoadPlan()) if(!(materials.kit&&r[3]==='crawler')) cape3dRoadSegment(g,r[0],r[1],r[2],r[3]==='crawler'?materials.crawlerway:materials.road);
  return g;
}
const cape3dParametricCache=new Map();
function cape3dTrajectoryGuideSamples(plan,maxSamples){
  if(!plan||!Array.isArray(plan.points)||!plan.points.length) return {points:[],events:[]};
  const cap=Math.max(8,Number(maxSamples)||180), stride=Math.max(1,Math.ceil(plan.points.length/cap)), points=[];
  for(let i=0;i<plan.points.length;i+=stride){ const p=plan.points[i]; points.push({t:p.t,xKm:p.xKm,altitudeKm:p.altitudeKm}); }
  const last=plan.points[plan.points.length-1]; if(!points.length||points[points.length-1].t!==last.t) points.push({t:last.t,xKm:last.xKm,altitudeKm:last.altitudeKm});
  return {points,events:(plan.stageEvents||[]).map(e=>({t:e.t,kind:e.kind,index:e.index,xKm:e.xKm,altitudeKm:e.altitudeKm}))};
}
// E4.7 visual staging: pure function turning a trajectory plan + current flight time into the
// per-event separation state the launch presentation animates. For each staging event recorded in
// the plan (booster jettison, spent-stage drop — real sim values from cape3dTrajectoryPlan's burn
// integration), returns how long ago it happened (fallTime, s) once time passes it. The visual
// layer uses fallTime to coast the jettisoned piece away from the still-climbing stack under a
// simple ballistic drift — only the post-separation tumble is cosmetic, not the separation TIME
// itself. Fully headless-testable; touches no Three.js and no authoritative sim state.
function cape3dSeparationStates(plan, time){
  if(!plan||!Array.isArray(plan.stageEvents)) return [];
  const now=Number(time)||0;
  return plan.stageEvents.map(ev=>({
    kind:ev.kind, index:ev.index, t:ev.t,
    separated: now>=ev.t,
    fallTime: Math.max(0, now-ev.t),   // seconds since this piece let go (0 until it does)
    altitudeKm: ev.altitudeKm, xKm: ev.xKm, vx:Number(ev.vx)||0, vy:Number(ev.vy)||0, lit:ev.lit||0, z:ev.z, vz:ev.vz
  }));
}
// E4.7 polish: a transient "STAGE N SEP" / "BOOSTER SEP" beat for the flight readout. Given the
// ascent/suborbital snapshot, finds the most recent staging event within BEAT_WINDOW seconds of the
// current flight time and returns a short label + fade (1→0 across the window). Returns null when no
// event is recent. Reuses the same real stageEvents the visual detach keys off — no new timing.
const SEP_BEAT_WINDOW=3.2;
function flightSeparationBeat(snapshot){
  try{
    const phase=snapshot&&snapshot.phase; if(phase!=='ascent'&&phase!=='suborbital') return null;
    const q=cape3dLaunchProfile(snapshot); if(!q||!q.trajectory||q.t==null) return null;
    const evs=(q.trajectory.stageEvents||[]).slice(), tf=phase==='ascent'?cape3dFairingJettisonTime(q.trajectory):null; if(tf!=null) evs.push({t:tf,kind:'fairing',index:-1});
    if(!evs.length) return null;
    let best=null;
    for(const ev of evs){ const dt=q.t-ev.t; if(dt>=0&&dt<=SEP_BEAT_WINDOW&&(!best||ev.t>best.ev.t)) best={ev,dt}; }
    if(!best) return null;
    const label=best.ev.kind==='booster'?'BOOSTER SEP':best.ev.kind==='tank'?'TANK SEP':(best.ev.kind==='fairing'?(q.trajectory.lid==='tower'?'TOWER JETTISON':'FAIRING SEP'):'STAGE '+(best.ev.index+1)+' SEP');
    return {label, fade:Math.max(0,1-best.dt/SEP_BEAT_WINDOW)};
  }catch(e){ return null; }
}
// E4.7 polish: a brief expanding puff at the interstage when a stage/booster lets go — the little
// pyro/ullage burst of a real separation. A small reused pool of additive sprites; each spawn sets
// a world position + start time, and cape3dTickSepPuffs expands/fades them over PUFF_LIFE. Purely
// cosmetic, no sim coupling.
const SEP_PUFF_LIFE=1.4; // s of the flight
function cape3dSepPuffPool(root){
  const pool=[]; for(let i=0;i<10;i++){ const m=new THREE.Sprite(new THREE.SpriteMaterial({map:cape3dPlumeTexture(),color:0xfff2d6,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); m.visible=false; root.add(m); pool.push({mesh:m,t0:0,active:false}); } // soft billboard, not a hard white sphere
  return pool;
}
function cape3dSpawnSepPuff(root,worldPos,way,t0,size){
  const pool=root.userData.sepPuffs; if(!pool) return;
  const slot=pool.find(p=>!p.active)||pool[0];
  slot.active=true; slot.t0=t0; slot.way=way; slot.size=Math.max(4,size||10); // it drifts on at the speed the rocket had
  slot.mesh.position.copy(worldPos); slot.mesh.visible=true; slot.mesh.scale.setScalar(2); slot.mesh.material.opacity=0;
}
function cape3dTickSepPuffs(root,t){
  const pool=root.userData.sepPuffs; if(!pool) return;
  for(const p of pool){ if(!p.active) continue; const age=((t||0)-p.t0)/SEP_PUFF_LIFE; if(age>=1||age<0){ p.active=false; p.mesh.visible=false; p.mesh.material.opacity=0; continue; }
    p.mesh.position.copy(p.way((t||0)-p.t0)); p.mesh.scale.setScalar(p.size*(.6+Math.sqrt(age)*2.4)); p.mesh.material.opacity=.6*(1-age)*(1-age); }
}
// Physics-less presentation trajectory (replay/old specs that predate the per-vehicle physics
// record). One INTEGRATED gravity turn instead of three independent parametric curves: a pitch
// program γ(p) (angle from vertical) and a speed program v(p) are integrated as d·alt=v·cosγ and
// d·downrange=v·sinγ, so the nose direction (γ) is the velocity direction by construction — a
// true zero-angle-of-attack gravity turn. Altitude is scaled to the mission target (orbital MECO
// = 185 km; suborbital burnout sits below apogee so the ballistic coast rises into the target
// band). Memoized per (reqDv, orbital): pure math, so identical inputs yield identical tables.
function cape3dParametricPlan(reqDv, orbital){
  const dv=Math.max(0,Number(reqDv)||0), key=(orbital?'o:':'s:')+dv;
  if(cape3dParametricCache.has(key)) return cape3dParametricCache.get(key);
  const targetAltitudeKm=orbital?185:(dv<=1200?Math.max(.15,dv*.00016):dv<=1900?15+(dv-1300)*.108:dv<=2900?80+(dv-1900)*.02:dv<=4200?100+(dv-2900)*.225:dv<=6000?393+(dv-4200)*.39:1100);
  // Max flight-path angle from vertical at burnout, scaled by mission energy. A metre-scale hop
  // (dv<=1200) never turns — it is a straight-up pad clearance, so it shows zero pitch/downrange.
  const maxTurnDeg=orbital?(dv>=9000?84:80):(dv<=1200?0:dv>=6000?78:dv>=2900?68:dv>=1900?52:38), maxTurn=maxTurnDeg*Math.PI/180;
  const pv=.05, N=240, dp=1/N, smooth=u=>{ const c=Math.max(0,Math.min(1,u)); return c*c*(3-2*c); };
  const gammaAt=p=>p<=pv?0:maxTurn*smooth((p-pv)/(1-pv)), speedShape=p=>Math.pow(Math.max(0,p),1.7);
  let altRaw=0, drRaw=0; const raw=[{p:0,altRaw:0,drRaw:0,gamma:0,v:0}];
  for(let i=1;i<=N;i++){ const p=i*dp, g=gammaAt(p), v=speedShape(p); altRaw+=v*Math.cos(g)*dp; drRaw+=v*Math.sin(g)*dp; raw.push({p,altRaw,drRaw,gamma:g,v}); }
  const altRawEnd=Math.max(1e-9,altRaw), qa=.42, coastK=1/((1-qa)*(1-qa));
  const apogeeKm=orbital?targetAltitudeKm:targetAltitudeKm*1.06;
  const burnoutAltKm=orbital?targetAltitudeKm:apogeeKm*(1-coastK*qa*qa), scale=burnoutAltKm/altRawEnd;
  const ascent=raw.map(pt=>({p:pt.p,altitudeKm:pt.altRaw*scale,downrangeKm:pt.drRaw*scale,gamma:pt.gamma,v:pt.v}));
  const burnoutDrKm=drRaw*scale, coastAltRate0=apogeeKm*coastK*2*qa, coastDrRate=Math.tan(maxTurn)*coastAltRate0;
  const maxSpeedMps=orbital?7800:Math.max(900,Math.min(7800,dv*.9));
  const plan={reqDv:dv,orbital,targetAltitudeKm,apogeeKm,maxSpeedMps,ascent,burnoutAltKm,burnoutDrKm,qa,coastK,coastDrRate};
  cape3dParametricCache.set(key,plan); if(cape3dParametricCache.size>16) cape3dParametricCache.delete(cape3dParametricCache.keys().next().value);
  return plan;
}
function cape3dParametricSample(plan, phase, progress){
  const p=Math.max(0,Math.min(1,progress||0));
  if(phase==='suborbital'){
    const q=p, apogee=plan.apogeeKm, dAltDq=-apogee*plan.coastK*2*(q-plan.qa);
    let altitudeKm=Math.max(0,apogee*(1-plan.coastK*(q-plan.qa)*(q-plan.qa))); if(altitudeKm<1e-6) altitudeKm=0; // snap sub-mm splashdown to exact sea level
    const downrangeKm=plan.burnoutDrKm+plan.coastDrRate*q, motion=Math.atan2(plan.coastDrRate,dAltDq), altFrac=apogee>0?altitudeKm/apogee:0;
    return {altitudeKm,downrangeKm,pitch:-motion,speedMps:plan.maxSpeedMps*Math.max(.12,.85-.55*q),apogeeKm:apogee,splash:altFrac<.08&&q>.5,splashProgress:Math.max(0,Math.min(1,(q-.9)/.09)),coast:true};
  }
  const pts=plan.ascent, idx=Math.min(pts.length-1,Math.max(0,p*(pts.length-1))), lo=Math.floor(idx), hi=Math.min(pts.length-1,lo+1), f=idx-lo, a=pts[lo], b=pts[hi], lerp=(u,v)=>u+(v-u)*f;
  const gamma=lerp(a.gamma,b.gamma), v=lerp(a.v,b.v);
  return {altitudeKm:lerp(a.altitudeKm,b.altitudeKm),downrangeKm:lerp(a.downrangeKm,b.downrangeKm),pitch:-gamma,speedMps:plan.maxSpeedMps*v,apogeeKm:plan.apogeeKm,splash:false,splashProgress:0,coast:false};
}
/* The flight as shown at a point of the climb's playback, which runs slower where more happens. */
function cape3dAscentAt(plan,p){ return plan?cape3dTrajectorySample(plan,'ascent',plan.burnoutTime>0?cape3dWarpAscentTime(plan,p)/plan.burnoutTime:p):null; }
function cape3dLaunchProfile(snapshot){
  const phase=snapshot&&snapshot.phase||'pad', p=Math.max(0,Math.min(1,(snapshot&&snapshot.phaseProgress)||0)), ignition=Math.max(0,Math.min(1,(snapshot&&snapshot.effects&&snapshot.effects.ignition)||0));
  const ascent=phase==='ascent', suborbital=phase==='suborbital', orbital=!!(snapshot&&(snapshot.isOrbital||snapshot.isCislunar)), reqDv=(snapshot&&snapshot.reqDv)||0;
  const lostP=snapshot&&snapshot.effects&&snapshot.effects.ascentFailure?Math.min(p,snapshot.effects.failFrac||ASCENT_FAIL_FRAC):p; // a lost rocket stops climbing
  let physics=snapshot&&snapshot.vehicle&&snapshot.vehicle.physics, trajectory=cape3dTrajectoryPlan(physics,{isOrbital:orbital,reqDv}), sample=trajectory&&(phase==='pad'?trajectory.points[0]:(ascent?cape3dAscentAt(trajectory,lostP):cape3dTrajectorySample(trajectory,phase,p))), live=trajectory&&trajectory.live&&phase!=='pad'?trajectory.sample:null, coast=ascent&&trajectory&&trajectory.orbit&&snapshot.coastT!=null?orbitCoastSample(trajectory,snapshot.coastT):null; if(coast) sample=coast; /* in orbit, engine off, still watched */ if(live) sample=live; // flown by hand: where it is now
  if(sample&&(phase==='pad'||ascent||suborbital)){
    const failed=!!(snapshot&&snapshot.effects&&snapshot.effects.ascentFailure), vacuum=Math.max(0,Math.min(1,sample.altitudeKm/85)), lowAtmos=Math.max(0,1-sample.altitudeKm/18), pathUp=sample.path!=null?sample.path:sample.speedMps>1?Math.atan2(sample.vy,Math.max(0,sample.vx)):Math.PI/2, pitch=sample.nose!=null?sample.nose-Math.PI/2:pathUp-Math.PI/2; // where it points; steering, that is not quite where it goes
    // Cape geometry is authored in metres. Keeping the flight in that same unit makes a
    // 100 m tower clear at ~0.1 km on the MSL instrument—not several kilometres later.
    const stg=coast?{throttle:0,relight:0}:ascent?cape3dStagingThrottle(trajectory,sample.t):{throttle:1,relight:0}; if(live) stg.throttle=ascent?live.thrust:0; else if(ascent&&trajectory.throttle&&!coast) stg.throttle*=flightLevelAt(trajectory,sample.t);
    return {phase,progress:p,t:sample.t,targetAltitudeKm:trajectory.maxAltitudeKm,apogeeKm:trajectory.maxAltitudeKm,altitudeKm:sample.altitudeKm,altitude:sample.altitudeKm*CAPE3D_METERS_PER_KM,downrangeKm:sample.xKm,offsetX:(coast?trajectory.rangeKm:sample.xKm)*CAPE3D_METERS_PER_KM,coast,speedMps:sample.speedMps,maxSpeedMps:trajectory.maxSpeedMps,qKpa:Number(sample.qKpa)||0,maxQKpa:Number(trajectory.maxQKpa)||0,mach:cape3dMach(sample.speedMps,sample.altitudeKm),relight:failed?0:stg.relight,pitch,pathUp,axes:live?live.axes:null,side:live?live.side:0,plume:failed?0:(phase==='pad'?ignition:(ascent?stg.throttle:0)),light:failed?0:(phase==='pad'?ignition*2.2:(ascent?2.8*Math.max(stg.throttle,stg.relight):0)),smoke:failed?0:(phase==='pad'?ignition:(ascent?lowAtmos*.9:0)),vacuum,failed,splash:suborbital&&sample.altitudeKm<.5,after:suborbital&&snapshot.after||0,splashProgress:suborbital?Math.min(1,(snapshot.after||0)/6):0,failureProgress:Math.max(0,Math.min(1,(snapshot&&snapshot.effects&&snapshot.effects.failureProgress)||0)),trajectory};
  }
  // Compatibility path for old/replay specs that predate the per-vehicle physics record: an
  // integrated gravity turn (cape3dParametricPlan) rather than three independent parametric curves.
  const failed=!!(snapshot&&snapshot.effects&&snapshot.effects.ascentFailure), plan=cape3dParametricPlan(reqDv,orbital);
  const failureProgress=Math.max(0,Math.min(1,(snapshot&&snapshot.effects&&snapshot.effects.failureProgress)||0));
  if(ascent||suborbital){
    const s=cape3dParametricSample(plan,phase,ascent?lostP:p), altitudeKm=Math.max(0,s.altitudeKm);
    // Vacuum shading and smoke are altitude-driven truth: smoke is a dense-atmosphere effect that
    // dies above ~13 km; vacuum saturates near the Kármán line. The engine is off through the
    // ballistic coast — only a brief shutdown fade right at burnout.
    const vacuum=Math.max(0,Math.min(1,(altitudeKm-8)/72)), smoke=altitudeKm<13?Math.max(0,1-altitudeKm/13)*.9:0;
    const coastPlume=s.coast?(p<.06?Math.max(0,1-p/.06)*.6:0):1;
    return {phase,progress:p,targetAltitudeKm:plan.targetAltitudeKm,apogeeKm:plan.apogeeKm,altitudeKm,altitude:altitudeKm*CAPE3D_METERS_PER_KM,downrangeKm:s.downrangeKm,offsetX:s.downrangeKm*CAPE3D_METERS_PER_KM,speedMps:s.speedMps,maxSpeedMps:plan.maxSpeedMps,pitch:s.pitch,plume:failed?0:coastPlume,light:failed?0:(s.coast?0:2.8),smoke:failed?0:(s.coast?0:smoke),vacuum,splash:!!s.splash,failed,splashProgress:s.splashProgress,failureProgress};
  }
  // Pad and other phases: no motion, ground ignition plume only.
  return {phase,progress:p,targetAltitudeKm:plan.targetAltitudeKm,apogeeKm:plan.apogeeKm,altitudeKm:0,altitude:0,downrangeKm:0,offsetX:0,speedMps:0,maxSpeedMps:plan.maxSpeedMps,pitch:0,plume:failed?0:ignition,light:failed?0:ignition*2.2,smoke:failed?0:ignition,vacuum:0,splash:false,failed,splashProgress:0,failureProgress};
}
function cape3dAscentBlend(progress){
  const p=Math.max(0,Math.min(1,progress||0)), space=Math.max(0,Math.min(1,(p-.20)/.42));
  // Darken the sky before the curved-Earth layer arrives. The overlap is intentional:
  // it prevents a bright day background from bleeding through a newly-loaded globe texture.
  // FIXED 2026-07-20: capeVisible previously cut off at a separately-chosen p<.72 — a full 0.10 of
  // progress AFTER `space` above already reaches 1 (fully-opaque Earth) at p=.62. That gap meant
  // the flat launch-site ground stayed fully visible for a stretch where the opaque Earth sphere
  // was ALSO fully visible — the two rendering simultaneously read as "mixed together," then the
  // ground popped off in a single frame. Aligning the cutoff to the same point Earth saturates
  // closes the double-exposure window entirely: the ground is only ever gone once Earth has
  // already fully taken over the view, so the handoff reads as one continuous reveal.
  return {atmosphere:Math.max(0,Math.min(1,(p-.45)/.26)),space,capeVisible:space<1};
}
// The 3D Earth handoff is altitude-driven, not animation-progress-driven: a high-thrust vehicle
// must not look "in space" merely because its playback is short. The Cape remains the reference
// until the real horizon opens up; the globe reaches full presentation only near the Kármán line.
function cape3dPhysicalAscentBlend(altitudeMeters){
  const km=Math.max(0,Number(altitudeMeters)||0)/1000, smooth=(x,a,b)=>{ const u=Math.max(0,Math.min(1,(x-a)/(b-a))); return u*u*(3-2*u); };
  // Earth-scale geometry cannot share the Cape's local FogExp2 density: even the old "4% at
  // space" floor erased a globe hundreds of kilometres away into one blue-grey field. Local haze
  // now falls exponentially with real altitude; the sky darkens before the solid Earth/horizon
  // completes its complementary handoff.
  const earthOpacity=smooth(km,38,96), skySpace=smooth(km,8,62), capeOpacity=1-earthOpacity;
  return {space:earthOpacity,earthOpacity,skySpace,capeOpacity,atmosphere:smooth(km,18,100),cloudOpacity:1-smooth(km,2,18),fogDensity:CAPE3D_HAZE*Math.exp(-km/1.8),capeVisible:capeOpacity>.001};
}
function cape3dAscentSiteFraming(altitudeMeters){
  const h=Math.max(0,Number(altitudeMeters)||0), smooth=(x,a,b)=>{ const u=Math.max(0,Math.min(1,(x-a)/(b-a))); return u*u*(3-2*u); };
  // Once the vehicle clears the tower, ease into a range-wide shot that frames the pad and
  // climbing rocket together. Release back to the close chase before the physical Earth handoff.
  const mix=smooth(h,60,350)*(1-smooth(h,2200,6500));
  return {mix,targetSiteWeight:.4*mix,distanceFloor:150+h*2.05*mix};
}
function cape3dApplySiteOpacity(objects,opacity){
  const op=Math.max(0,Math.min(1,Number(opacity)||0)), seen=new Set();
  for(const object of (objects||[])){
    if(!object) continue; object.visible=op>.001;
    const apply=node=>{ const mats=Array.isArray(node&&node.material)?node.material:[node&&node.material]; for(const material of mats){
      if(!material||seen.has(material)) continue; seen.add(material); material.userData=material.userData||{};
      if(material.userData.capeBaseOpacity==null){ material.userData.capeBaseOpacity=material.opacity==null?1:material.opacity; material.userData.capeBaseTransparent=!!material.transparent; material.userData.capeBaseDepthWrite=material.depthWrite!==false; }
      const transparent=material.userData.capeBaseTransparent||op<.999, depthWrite=(op>.995||material.userData.capeKeepDepth)?material.userData.capeBaseDepthWrite:false; /* the terrain keeps depth while it fades so its hills still occlude each other */
      if(material.transparent!==transparent){ material.transparent=transparent; if(material.userData.capeSolid) material.blending=transparent?THREE.NormalBlending:THREE.NoBlending; material.needsUpdate=true; }
      material.opacity=material.userData.capeBaseOpacity*op; material.depthWrite=depthWrite;
    } };
    if(typeof object.traverse==='function') object.traverse(apply); else apply(object);
  }
  return op;
}
function cape3dLaunchHorizonElevation(altitudeMeters, authoredElevation){
  const h=Math.max(0,Number(altitudeMeters)||0), km=h/1000, u=Math.max(0,Math.min(1,(km-2)/26)), blend=u*u*(3-2*u), earthR=6371000;
  const dip=Math.acos(earthR/(earthR+h)), horizon=Math.min(dip,Math.max(Math.min(6*Math.PI/180,dip*.45),dip-.21)); // high up, tilt toward the limb so Earth stays in frame
  return (Number(authoredElevation)||0)*(1-blend)+horizon*blend;
}
function cape3dEarthTextureVector(latitudeDeg,longitudeDeg){
  const lat=Math.max(-89.9,Math.min(89.9,Number(latitudeDeg)||0))*Math.PI/180, lon=(Number(longitudeDeg)||0)*Math.PI/180;
  // Three's SphereGeometry begins its U map at -180°: phi=longitude+180°, with
  // x=-cos(phi)sin(theta), y=cos(theta), z=sin(phi)sin(theta). Returning the exact local
  // surface vector lets a quaternion map the Cape to world +Y without Euler-order ambiguity.
  const phi=lon+Math.PI, cosLat=Math.cos(lat);
  return {x:-Math.cos(phi)*cosLat,y:Math.sin(lat),z:Math.sin(phi)*cosLat};
}
// Insertion burn at orbit entry: full thrust, then a crisp cutoff (SECO) over a short tail-off — not a
// slow fade. ORBIT_SECO_FRAC is shared with the readout and the cutoff sound.
const ORBIT_SECO_FRAC=.13, ORBIT_SECO_TAIL=.02;
function cape3dInsertionBurn(p){ const x=Number(p)||0; return x<=ORBIT_SECO_FRAC-ORBIT_SECO_TAIL?1:Math.max(0,Math.min(1,(ORBIT_SECO_FRAC-x)/ORBIT_SECO_TAIL)); }
function cape3dOrbitProfile(snapshot){
  const fx=snapshot&&snapshot.effects, deep=fx&&fx.deepFailure;
  // On a deep failure the craft never completes the orbit — it strands at the failure fraction
  // (mirroring the 2D renderer, which freezes progress there and fires the loss cue).
  const raw=Math.max(0,Math.min(1,(snapshot&&snapshot.phaseProgress)||0)), p=deep?Math.min(raw,fx.deepFailureFrac||.42):raw, a=-1.05+p*Math.PI*2.15;
  const op=(snapshot&&snapshot.orbitOps)||{}, peri=Math.max(35,Number(op.periapsis)||200), apo=Math.max(peri,Number(op.apoapsis)||205), mean=(peri+apo)*.5, ecc=(apo-peri)/Math.max(1,apo+peri+12742);
  const altitude=mean+(apo-peri)*.5*Math.cos(a), velocity=Math.sqrt(3.986004418e14/(6371000+altitude*1000));
  return {progress:p,angle:a,burn:deep?0:cape3dInsertionBurn(p),altitude,apoapsis:apo,periapsis:peri,inclination:Number(op.inclination)||28.4,eccentricity:ecc,velocity,deadStick:!!deep,failProgress:deep?(fx.deepFailureProgress||0):0};
}
function cape3dFlightCameraFar(altitudeMeters){
  const h=Math.max(0,Number(altitudeMeters)||0), earthR=6371000, horizon=Math.sqrt(Math.max(0,2*earthR*h+h*h));
  return Math.max(180000,Math.min(4200000,horizon+260000));
}
// Depth precision. The camera's near plane was a fixed 1 m for the whole flight while its far plane grows to
// thousands of kilometres, so at altitude the depth buffer could not tell a cloud deck from the ground below
// it (or one hill from the next): the decks flickered through the terrain as a pixelated layer. The near plane
// now grows with altitude, never past the closest part of the vehicle the camera is framing.
function cape3dFlightNear(distToVehicle,vehicleHeight,altitudeMeters){
  const alt=Math.max(0,Number(altitudeMeters)||0)/1000, d=Math.max(0,Number(distToVehicle)||0), hgt=Math.max(0,Number(vehicleHeight)||0);
  return Math.max(1,Math.min(250,1+alt*6,(d-hgt*.6)*.5));
}
function cape3dApplyFlightNear(rocket,altitudeMeters,room){ // room: free space in front of the camera when the player has come close
  if(!cape3d||!rocket) return; const cam=cape3d.camera, near=Math.max(.5,Math.min(room==null?Infinity:room,cape3dFlightNear(cam.position.distanceTo(rocket.position),rocket.userData&&rocket.userData.totalHeight,altitudeMeters)));
  if(Math.abs(cam.near-near)>Math.max(.5,cam.near*.05)){ cam.near=near; cam.updateProjectionMatrix(); }
}
function cape3dRestoreNear(){ if(cape3d&&cape3d.camera&&cape3d.camera.near!==1){ cape3d.camera.near=1; cape3d.camera.updateProjectionMatrix(); } }
function cape3dFlightCamera(position,target){ cape3d.camera.position.copy(position); cape3d.camera.lookAt(target); }
let _cape3dPlumeTexture=null;
function cape3dPlumeTexture(){
  if(_cape3dPlumeTexture) return _cape3dPlumeTexture;
  const cv=document.createElement('canvas'); cv.width=cv.height=64; const c=cv.getContext('2d'), g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.28,'rgba(255,255,255,.78)'); g.addColorStop(.62,'rgba(255,255,255,.22)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,64,64);
  _cape3dPlumeTexture=new THREE.CanvasTexture(cv); _cape3dPlumeTexture.needsUpdate=true; return _cape3dPlumeTexture;
}
function cape3dPlumeEnvelope(count,radius,length){
  const group=new THREE.Group(); group.name='cape3d_plume_envelope'; group.userData={radius,length}; const tx=cape3dPlumeTexture();
  for(let i=0;i<count;i++){
    const t=(i+.35)/count, phase=i*2.399, mat=new THREE.SpriteMaterial({map:tx,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}), puff=new THREE.Sprite(mat);
    puff.userData={t,phase}; puff.position.y=-length*t; puff.scale.setScalar(radius); group.add(puff);
  }
  return group;
}
function cape3dLaunchEffects(rocket){
  const g=new THREE.Group(); g.name='cape3d_launch_effects'; g.visible=false; g.position.y=rocket.userData.nozzleY||-10; rocket.add(g);
  // One soft pressure envelope replaces the old three concentric cone meshes. Overlapping
  // radial sprites create a continuous turbulent body with no hard geometric shell; position,
  // radius and opacity are pressure-shaped every frame below.
  const envelope=cape3dPlumeEnvelope(28,19,94); g.add(envelope);
  const flareMat=new THREE.SpriteMaterial({map:cape3dPlumeTexture(),color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}), flare=new THREE.Sprite(flareMat); flare.position.y=-5; flare.scale.set(10,16,1); g.add(flare);
  const shock=new THREE.Group(); const shockMat=new THREE.MeshBasicMaterial({color:0xb8e7ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  for(let i=0;i<3;i++){ const cell=new THREE.Mesh(new THREE.OctahedronGeometry(1,0),shockMat.clone()); cell.position.y=-17-i*18; cell.scale.set(3.0+i*.28,5.2+i*.35,3.0+i*.28); shock.add(cell); } g.add(shock);
  const smoke=new THREE.Group(), smokeTx=cape3dPlumeTexture();
  for(let i=0;i<9;i++){ const size=14+(i%3)*8, mat=new THREE.SpriteMaterial({map:smokeTx,color:0xdfe7e7,transparent:true,opacity:0,depthWrite:false}), puff=new THREE.Sprite(mat); puff.userData.size=size; puff.position.set((i%3-1)*12,-50-i*13,((i*7)%3-1)*10); smoke.add(puff); } g.add(smoke);
  const glow=cape3dFxLight(0xff8b35,0,360,2); glow.position.y=-8; g.add(glow);
  // Cinematic layer: the shader plume carries the body/turbulence/diamonds; the sprite envelope above
  // stays as its soft luminous halo (and is the whole plume if a shader ever fails to compile).
  g.traverse(o=>{ if(o.isSprite||(o.isMesh&&o.material&&o.material.transparent)) o.renderOrder=Math.max(o.renderOrder||0,CINE_AIR_ORDER); });
  let shaderPlume=null; try{ shaderPlume=cape3dShaderPlume(); g.add(shaderPlume.group); }catch(e){ shaderPlume=null; }
  let jet=null; try{ jet=plumeMake(); g.add(jet); }catch(e){ jet=null; }
  return {group:g,envelope,flare,shock,smoke,glow,shaderPlume,jet};
}
/* Every strap-on has a flame of its own, under its own nozzle, until it is empty or gone. Gives back how much they smoke. */
function cape3dBoosterFlames(rocket,q,level,clock,gfx){
  const u=rocket.userData, B=u.boosterGroup, spec=u.vehicleSpec&&u.vehicleSpec.boosters, kids=B&&B.parent===rocket?B.children:[]; if(!spec||!kids.length) return 0;
  const out=q.trajectory&&q.trajectory.boostOut, on=!q.failed&&(q.phase==='pad'||q.phase==='ascent')&&level>.01&&!(out!=null&&q.t>=out), k=spec.solid&&q.phase==='ascent'?1:level, P=on?cape3dPlumeProfile(k,q.vacuum,spec.eng,!!spec.solid):null;
  for(const b of kids){ const n=b.userData.nozzle; if(!n) continue; const r=n.r*VEHICLE_SCALE, L=Math.max(30,Math.min(r*16,(u.totalHeight||80)*.8)); let f=b.userData.flame;
    if(!f){ const g=new THREE.Group(); g.name='cape3d_booster_flame'; g.scale.setScalar(1/VEHICLE_SCALE); g.position.set(n.x,0,n.z); f=b.userData.flame={group:g,envelope:cape3dPlumeEnvelope(12,r*2.7,L),shader:null}; g.add(f.envelope); try{ f.shader=cape3dShaderPlume(); g.add(f.shader.group); }catch(e){ f.shader=null; } g.traverse(o=>{ if(o.isSprite) o.renderOrder=CINE_AIR_ORDER; }); }
    if(f.group.parent!==b) b.add(f.group); f.group.visible=on; if(!on) continue; if(plumeStrap(f,{gfx,fam:spec.solid?'solid':enginePlumeFamily(spec.eng),vac:q.vacuum,k,r,floor:q.altitude<1200?q.altitude+CAPE3D_NOZZLE_CLEARANCE+(q.altitude<8?6:0):0,hole:q.altitude<8,wide:34,t:clock+n.x})) continue; const sh=!!(f.shader&&gfx.shaderPlume); cape3dApplyPlumeEnvelope(f.envelope,P,q.t==null?clock:q.t); if(sh){ f.envelope.children.forEach(s=>{ s.material.opacity*=.5; }); cape3dApplyShaderPlume(f.shader,P,clock+n.x,{radius:r,length:L}); } else if(f.shader) f.shader.group.visible=false; }
  return on?P.smokeMult:0;
}
/* How wide what is still flying is, in the scene's units. */
function cape3dLiveGirth(rocket){ const u=rocket.userData; if(u.boosterGroup&&u.boosterGroup.children.length) return u.maxRadius||8; return Math.max(3,...(u.stageGroups||[]).filter(s=>s.group.parent===rocket).map(s=>s.radius||3)); }
function cape3dPlumeProfile(plume, vacuum, engineId, solid){
  const thrust=Math.max(0,Math.min(1,plume||0)), vac=Math.max(0,Math.min(1,vacuum||0));
  const style=enginePlumeStyle(engineId,solid), shockEnvelope=Math.max(0,1-Math.abs(vac-.20)/.42);
  return {family:style.family,vacuum:vac,width:style.width*(1+vac*1.65),length:Math.max(.08,thrust)*(1+vac*1.05),outerOpacity:thrust*(.54-vac*.18),coreOpacity:thrust*(.92-vac*.30),hotOpacity:thrust*(.82-vac*.48),shockOpacity:thrust*shockEnvelope*(style.family==='solid'?.55:1),smokeMult:style.smoke,outerColor:style.outer,coreColor:style.core,hotColor:style.hot,glowColor:style.glow};
}
function cape3dApplyPlumeEnvelope(envelope,profile,clock){
  if(!envelope) return; const vac=Math.max(0,Math.min(1,profile.vacuum||0)), radius=envelope.userData.radius||19, length=envelope.userData.length||94;
  envelope.children.forEach((p,i)=>{ const d=p.userData, t=d.t, pulse=reducedMotion()?1:(.96+.04*Math.sin((clock||0)*17+d.phase));
    const tight=.24+.54*Math.pow(Math.sin(Math.PI*t),.72)+.13*t, fan=.27+1.95*Math.pow(t,.76), shape=(tight+(fan-tight)*vac)*profile.width/(1+vac*1.65);
    const r=radius*shape*pulse, wander=(.10+.12*t)*(1-vac*.45); p.position.set(Math.cos(d.phase)*r*wander,-length*t*profile.length,Math.sin(d.phase)*r*wander); p.scale.setScalar(r*(1.78+(i%4)*.08)); p.material.color.setHex(profile.outerColor); p.material.opacity=profile.outerOpacity*(.64-.48*t)*(i%3===0?.82:1);
  });
}
function cape3dApplyLaunchPlume(fx,profile,clock){
  cape3dApplyPlumeEnvelope(fx.envelope,profile,clock); fx.flare.material.color.setHex(profile.hotColor); fx.flare.material.opacity=profile.coreOpacity; fx.flare.scale.set(8+profile.hotOpacity*4,12+profile.hotOpacity*8,1);
  fx.glow.color.setHex(profile.glowColor);
  fx.shock.children.forEach((cell,i)=>{ const visible=profile.shockOpacity>.04; cell.visible=visible; cell.material.color.setHex(profile.coreColor); cell.material.opacity=visible?profile.shockOpacity*(.095-i*.018):0; const pulse=reducedMotion()?1:(.97+.035*Math.sin((clock||0)*21+i*1.7)); cell.scale.set((3.0+i*.28)*pulse,(5.2+i*.35)*pulse,(3.0+i*.28)*pulse); });
}
function cape3dGroundSmokeProfile(phase, progress, ignition){
  const p=Math.max(0,Math.min(1,progress||0)), ign=Math.max(0,Math.min(1,ignition||0));
  const strength=phase==='pad'?Math.pow(ign,.55):(phase==='ascent'?Math.max(0,1-p/.42):0);
  const spread=phase==='pad'?.45+strength*2.35:(phase==='ascent'?2.8+strength*1.2:.45);
  return {strength,spread,lift:1+strength*1.65};
}
function cape3dGroundSmoke(root, origin){
  // Graphics pass (2026-11-15): soft camera-facing billows instead of lit 12-segment spheres, which
  // read as translucent faceted boulders; the cloud is also sized to the vehicle on the pad.
  const group=new THREE.Group(); group.name='cape3d_ground_smoke'; group.visible=false;
  const puffs=[], originPoint=origin.clone(), tx=cape3dPlumeTexture();
  for(let i=0;i<34;i++){
    const angle=i*2.399, radius=10+(i%7)*8, size=12+(i%5)*7;
    const puff=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,color:i%3?0xe4eaec:0xcfd6d9,transparent:true,opacity:0,depthWrite:false}));
    puff.userData={angle,radius,size,lift:2+(i%4)*4}; puff.visible=false; group.add(puff); puffs.push(puff);
  }
  root.add(group); return {group,puffs,origin:originPoint,vehicleScale:1,vehicleRef:null};
}
function cape3dUpdateGroundSmoke(smoke, phase, progress, ignition){
  if(!smoke) return;
  const q=cape3dGroundSmokeProfile(phase,progress,ignition); smoke.group.visible=q.strength>.01;
  if(!smoke.group.visible) return;
  const rocket=cape3d&&cape3d.root&&cape3d.root.userData.launchRocket;
  if(rocket&&smoke.vehicleRef!==rocket){ smoke.vehicleRef=rocket; const h=Number(rocket.userData&&rocket.userData.totalHeight)||70; smoke.vehicleScale=Math.max(.28,Math.min(1.5,h/75)); }
  const k=smoke.vehicleScale||1, lum=Math.max(.3,Math.min(1,.3+((cape3d&&cape3d.sun&&cape3d.sun.intensity)||1)/2.6));
  smoke.puffs.forEach((puff,i)=>{
    const d=puff.userData, radial=d.radius*q.spread*k, drift=(progress||0)*(18+i*2.4)*k, s=d.size*k*(.9+q.strength*(2.3+(i%5)*.28));
    puff.visible=true;
    puff.position.set(smoke.origin.x+Math.cos(d.angle)*radial+Math.cos(d.angle+.8)*drift,smoke.origin.y+s*.3+d.lift*q.lift*k,smoke.origin.z+Math.sin(d.angle)*radial+Math.sin(d.angle+.8)*drift*.5);
    if(smoke.trench&&i%2){ const run=radial*1.7+18*k, w=Math.sin(i*1.7)*(7+radial*.16); puff.position.set(smoke.origin.x+w+drift*.4,Math.max(3,smoke.origin.y-9)+s*.3+d.lift*q.lift*k*(.4+radial*.012),smoke.origin.z+run+drift); } /* half the exhaust leaves by the flame trench */
    puff.scale.set(s*1.25,s,1); puff.material.opacity=q.strength*(.30+(i%4)*.06); puff.material.color.setScalar(lum*(i%3?.92:.82));
  });
}
/* ---------- Cinematic launch layer (2026-11-17) ----------
   Presentation-only. Everything below READS the authoritative trajectory (cape3dTrajectoryPlan's
   integrated burn: real thrust/Isp/mass/drag/gravity-turn, real stage events, real q) and decides
   how to SHOW it. Nothing here feeds back into the sim, outcomes, telemetry values or timing totals.
   Pure helpers (no THREE) come first so the headless harness can lock their behaviour. */

// Event-aware time warp. The ascent plays in a fixed ~7 s of wall time while a real burn lasts
// minutes, so linear playback spent ~150 ms on the whole tower-clear and made every staging event a
// one-frame blink. This remaps DISPLAY progress u (0..1) to trajectory time T (0..burnout): liftoff
// and each separation window get a fixed share of the screen time, the quiet cruise between them
// plays faster. Monotone, continuous, endpoints fixed — the same sim sample is shown, just paced.
// Draw order for airborne translucent effects. Upstream's ocean (2) and shore sheets (5, 6) are transparent
// and write no depth, so anything airborne at the default order 0 was painted over wherever it hung in
// front of water — the exhaust trail and cloud decks vanished against the sea.
const CINE_AIR_ORDER=8;
const CINE_LIFTOFF_SHARE=.20, CINE_EVENT_SHARE=.075, CINE_MAX_WARP_SHARE=.62, CINE_EVENT_PRE=1.5, CINE_EVENT_POST=3.0, CINE_COAST_SHARE=.1;
// Payload-fairing jettison, read off the real trajectory: real vehicles drop the shroud once free-molecular
// heating (½ρv³) falls below ~1135 W/m² after max-Q — typically ~100–120 km. A flight that never gets there
// (a low suborbital hop) keeps its shroud; 'none' and crewed flights have nothing to drop.
const FAIRING_HEAT_LIMIT=1135;
function cape3dFairingJettisonTime(plan,fairingType){
  const f=fairingType!==undefined?fairingType:(plan&&plan.fairing); if(plan&&fairingType===undefined&&plan.lidT!==undefined) return plan.lidT; /* flown: the cover, or the escape tower */
  if(!plan||!Array.isArray(plan.points)||!f||f==='none') return null;
  if(plan._fairingT!==undefined&&fairingType===undefined) return plan._fairingT;
  let iMax=0; for(let i=1;i<plan.points.length;i++) if((plan.points[i].qKpa||0)>(plan.points[iMax].qKpa||0)) iMax=i;
  let out=null; const B=Number(plan.burnoutTime)||Infinity;
  for(let i=iMax;i<plan.points.length;i++){ const p=plan.points[i]; if(p.t>B) break; const y=p.altitudeKm*1000; if(y<60000) continue; if(.5*1.225*Math.exp(-y/8500)*Math.pow(p.speedMps||0,3)<FAIRING_HEAT_LIMIT){ out=p.t; break; } }
  if(fairingType===undefined) plan._fairingT=out; return out;
}
// OV-E7b: a first stage with legs or parachutes holds still while it clears the stack, then turns its engines forward. Its burns
// come minutes later, far down range: stage-home.js flies them, and the last-flight card shows them.
const RECOVERY_FLIP_START=1.4, RECOVERY_FLIP_END=11;
function cape3dRecoveryFlip(t){ const u=clampA(((Number(t)||0)-RECOVERY_FLIP_START)/(RECOVERY_FLIP_END-RECOVERY_FLIP_START),0,1); return Math.PI*u*u*(3-2*u); }
function cape3dAscentWarpTable(plan){
  if(!plan) return null; if(plan._cineWarp) return plan._cineWarp;
  const B=Math.max(1e-6,Number(plan.burnoutTime)||0), Tl=Math.min(B*.45,Math.max(6,Math.min(30,B*.08)));
  const raw=[{a:0,b:Tl,share:CINE_LIFTOFF_SHARE}];
  for(const ev of (plan.stageEvents||[])) if(ev.t>0&&ev.t<B) raw.push({a:Math.max(0,ev.t-CINE_EVENT_PRE),b:Math.min(B,ev.t+CINE_EVENT_POST),share:CINE_EVENT_SHARE});
  const tf=cape3dFairingJettisonTime(plan); if(tf!=null&&tf>0&&tf<B) raw.push({a:Math.max(0,tf-1),b:Math.min(B,tf+3),share:CINE_EVENT_SHARE*.7});
  // OV-P2: a coast with the engine off can last most of the flight. It passes quickly, and takes no time from the climb; its two ends are shown in full.
  const waits=plan.waits||[]; for(const w of waits) for(const t of w.from==='cut'?[w.a,w.b]:[w.b]) if(t<B) raw.push({a:Math.max(0,t-CINE_EVENT_PRE),b:Math.min(B,t+CINE_EVENT_POST),share:CINE_EVENT_SHARE*.7});
  raw.sort((x,y)=>x.a-y.a); const wins=[];
  for(const w of raw){ const last=wins[wins.length-1]; if(last&&w.a<=last.b){ last.b=Math.max(last.b,w.b); last.share+=w.share; } else wins.push(Object.assign({},w)); }
  const idle=[]; for(const w of waits){ let a=w.a; for(const x of wins.concat({a:w.b,b:w.b})){ if(x.b<=a) continue; if(Math.min(x.a,w.b)>a) idle.push({a,b:Math.min(x.a,w.b)}); a=Math.max(a,x.b); if(a>=w.b) break; } }
  const idleT=idle.reduce((n,w)=>n+w.b-w.a,0), idleShare=Math.min(CINE_COAST_SHARE,idleT/B), L=(B-idleT)/(1-idleShare); // L: the length the rest is measured against
  // A window never gets LESS than its linear share (the warp only ever slows a window down).
  wins.forEach(w=>{ w.share=Math.max(w.share,(w.b-w.a)/L); });
  let S=wins.reduce((n,w)=>n+w.share,0), inside=wins.reduce((n,w)=>n+(w.b-w.a),0);
  if(S>CINE_MAX_WARP_SHARE){ const lin=inside/L, k=(CINE_MAX_WARP_SHARE-lin)/Math.max(1e-9,S-lin); wins.forEach(w=>{ const l=(w.b-w.a)/L; w.share=l+(w.share-l)*Math.max(0,k); }); S=wins.reduce((n,w)=>n+w.share,0); }
  const free=B-inside-idleT, freeShare=1-S-idleShare, pts=[{u:0,T:0}];
  if(free<=1e-9||freeShare<=1e-9){ plan._cineWarp=[{u:0,T:0},{u:1,T:B}]; return plan._cineWarp; }
  for(const w of idle) wins.push({a:w.a,b:w.b,share:(w.b-w.a)/idleT*idleShare}); wins.sort((x,y)=>x.a-y.a);
  let T=0,u=0;
  for(const w of wins){ if(w.a>T+1e-9){ u+=(w.a-T)/free*freeShare; T=w.a; pts.push({u,T}); } u+=w.share; T=w.b; pts.push({u,T}); }
  if(T<B){ u+=(B-T)/free*freeShare; T=B; pts.push({u,T}); }
  pts[pts.length-1].u=1; plan._cineWarp=pts; return pts;
}
function cape3dWarpAscentTime(plan,progress){
  const pts=cape3dAscentWarpTable(plan); if(!pts) return 0; const u=Math.max(0,Math.min(1,Number(progress)||0));
  for(let i=1;i<pts.length;i++){ const a=pts[i-1],b=pts[i]; if(u<=b.u){ const f=b.u>a.u?(u-a.u)/(b.u-a.u):1; return a.T+(b.T-a.T)*f; } }
  return pts[pts.length-1].T;
}
// Inverse of the warp: the display progress at which trajectory time T is shown.
function cape3dUnwarpAscentTime(plan,T){
  const pts=cape3dAscentWarpTable(plan); if(!pts) return 0; const t=Math.max(0,Math.min(pts[pts.length-1].T,Number(T)||0));
  for(let i=1;i<pts.length;i++){ const a=pts[i-1],b=pts[i]; if(t<=b.T){ const f=b.T>a.T?(t-a.T)/(b.T-a.T):1; return a.u+(b.u-a.u)*f; } }
  return 1;
}
// International Standard Atmosphere speed of sound (troposphere lapse, isothermal tropopause,
// gentle stratospheric warming) — enough to place the transonic regime at the right altitude.
function cape3dSpeedOfSound(altKm){
  const h=Math.max(0,Number(altKm)||0), T=h<11?288.15-6.5*h:(h<20?216.65:Math.min(270.65,216.65+(h-20)));
  return Math.sqrt(1.4*287.05*T);
}
function cape3dMach(speedMps,altKm){ return Math.max(0,Number(speedMps)||0)/cape3dSpeedOfSound(altKm); }
// Prandtl–Glauert condensation collar: only in humid lower air, only around Mach 1.
function cape3dVaporStrength(mach,altKm){
  const h=Math.max(0,Number(altKm)||0), m=Math.max(0,Number(mach)||0); if(h>15||m<.82||m>1.3) return 0;
  return Math.exp(-Math.pow((m-1.0)/.11,2))*Math.max(0,1-h/15);
}
// Core-stage handoff as seen from outside: the spent stage's engines are out at its separation
// instant, a short dark coast while the stack clears, then the upper engine relights with a flash.
// Keyed to the REAL event time; boosters do not interrupt the core's thrust, so they never dip it.
const CINE_SEP_DARK=.9, CINE_SEP_RELIGHT=.8;
function cape3dStagingThrottle(plan,t){
  let throttle=1, relight=0; const now=Number(t)||0;
  for(const ev of ((plan&&plan.stageEvents)||[]).concat(((plan&&plan.waits)||[]).filter(w=>w.from==='cut').map(w=>({kind:'stage',t:w.a,dark:w.b-w.a})))){
    const dark=ev.dark||CINE_SEP_DARK; /* a coast stays dark until the engine lights */ if(ev.kind!=='stage') continue; const dt=now-ev.t; if(dt<0||dt>dark+CINE_SEP_RELIGHT) continue;
    if(dt<dark){ throttle=0; continue; }
    const r=(dt-dark)/CINE_SEP_RELIGHT, e=r*r*(3-2*r); throttle=Math.min(throttle,e); relight=Math.max(relight,Math.sin(Math.PI*Math.min(1,r*1.6))*(1-r*.4));
  }
  return {throttle,relight};
}
// Start-up transient: chamber pressure does not build smoothly — a ragged, flickering light-off
// that steadies as the engines reach mainstage. Deterministic in `seconds` so frames are stable.
function cape3dIgnitionFlicker(ignition,seconds){
  const ign=Math.max(0,Math.min(1,Number(ignition)||0)); if(ign<=0) return 0; if(ign>=1) return 1;
  const s=Number(seconds)||0, rag=.5+.25*Math.sin(s*41.3)+.15*Math.sin(s*73.7+1.3)+.1*Math.sin(s*19.1+.4), settle=Math.min(1,ign/.7);
  return ign*((1-settle)*(.45+.55*rag)+settle);
}
// Camera excitation (0..1): acoustic load near the ground at ignition/liftoff, aerodynamic
// load scaled by the vehicle's OWN dynamic pressure against its own peak, transonic buffet,
// and a jolt at upper-stage light. Reduced-motion players get none.
function cape3dLaunchShake(q,ignition,reduced){
  if(reduced||!q||q.failed) return 0;
  const alt=Math.max(0,Number(q.altitude)||0), ign=Math.max(0,Math.min(1,Number(ignition)||0));
  const acoustic=q.phase==='pad'?Math.pow(ign,1.4)*.55:(q.phase==='ascent'?.55*Math.exp(-alt/420):0);
  const qn=(Number(q.maxQKpa)||0)>0?Math.max(0,Math.min(1,(Number(q.qKpa)||0)/q.maxQKpa)):0, aero=q.phase==='ascent'?.42*qn*qn:0;
  const buffet=.35*cape3dVaporStrength(q.mach,q.altitudeKm), jolt=.45*(Number(q.relight)||0);
  return Math.max(0,Math.min(1,acoustic+aero+buffet+jolt));
}
// Rayleigh-inspired sky by real altitude: the zenith loses its blue with air column density
// (~7.5 km scale height) while the limb stays bright and narrows into a thin band; the geometric
// horizon dips below level as the vehicle climbs. Colours are linear 0..1 triples.
function cape3dSkyProfile(altKm,night){
  const h=Math.max(0,Number(altKm)||0), d=Math.exp(-h/7.5), mixc=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,f)));
  const space=[.004,.009,.022], dayZenith=[.16,.40,.74], dayHorizon=[.72,.83,.93], limb=[.25,.55,.95];
  let zenith=mixc(space,dayZenith,Math.pow(d,.55)), horizon=mixc(limb,dayHorizon,Math.pow(d,.32)), glow=Math.pow(d,.5);
  if(night){ zenith=mixc(space,[.012,.03,.07],Math.pow(d,.5)); horizon=mixc([.03,.08,.18],[.06,.11,.2],Math.pow(d,.3)); glow*=.15; }
  const R=6371, dip=-Math.acos(R/(R+h)), band=.02+.36*Math.pow(d,.38);
  const stars=night?Math.min(1,.55+.45*(1-d)):Math.max(0,Math.min(1,(h-18)/40));
  return {zenith,horizon,glow,band,dip,stars,ground:night?[.01,.02,.035]:mixc([.03,.09,.17],[.32,.42,.48],d)};
}
// The exhaust column the vehicle leaves behind, sampled from the ALREADY-FLOWN trajectory (by
// arc length so spacing stays even as speed climbs). Each sample knows its age, so the plume
// spreads and drifts on its own after the vehicle has gone — it is not glued to the rocket.
function cape3dTrajectoryArc(plan){
  if(!plan||!plan.points) return null; if(plan._cineArc) return plan._cineArc;
  const pts=plan.points, arc=new Float64Array(pts.length);
  for(let i=1;i<pts.length;i++){ const a=pts[i-1],b=pts[i]; arc[i]=arc[i-1]+Math.hypot((b.xKm-a.xKm)*1000,(b.altitudeKm-a.altitudeKm)*1000); }
  plan._cineArc=arc; return arc;
}
function cape3dTrailSamples(plan,headT,nowT,count,maxSpanM){
  const arc=cape3dTrajectoryArc(plan); if(!arc) return []; const pts=plan.points, n=Math.max(1,count|0), head=Math.max(0,Number(headT)||0), now=Math.max(head,Number(nowT)||0);
  const idxAt=t=>{ let lo=0,hi=pts.length-1; while(lo<hi){ const m=(lo+hi)>>1; if(pts[m].t<t) lo=m+1; else hi=m; } return lo; };
  const hi=idxAt(head), lo=Math.max(0,hi-1), f=pts[hi].t>pts[lo].t?(head-pts[lo].t)/(pts[hi].t-pts[lo].t):0, sHead=arc[lo]+(arc[hi]-arc[lo])*f;
  const span=Math.min(sHead,Math.max(50,Number(maxSpanM)||30000)), ds=Math.max(6,span/n), out=[];
  for(let k=0;k<n;k++){
    const s=sHead-(k+.35)*ds; if(s<0) break;
    let a=0,b=arc.length-1; while(a<b){ const m=(a+b)>>1; if(arc[m]<s) a=m+1; else b=m; }
    const j=Math.max(1,a), p0=pts[j-1], p1=pts[j], g=arc[j]>arc[j-1]?(s-arc[j-1])/(arc[j]-arc[j-1]):0, t=p0.t+(p1.t-p0.t)*g;
    out.push({t,age:now-t,xKm:p0.xKm+(p1.xKm-p0.xKm)*g,altitudeKm:p0.altitudeKm+(p1.altitudeKm-p0.altitudeKm)*g,ds});
  }
  return out;
}

/* ---- THREE-side builders/updaters (browser only) ---- */
const CINE_NOISE_GLSL=`
float ovSq(float x){ return x*x; } /* pow() of a negative number is undefined: on some cards it gives black or missing pixels */
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .55*vnoise(p)+.3*vnoise(p*2.03+7.1)+.15*vnoise(p*4.11+3.7); }`;
// Volumetric-looking exhaust: an open tube whose radius profile is evaluated in the vertex shader
// from ambient pressure (columnar at sea level → blooming in vacuum), with fbm turbulence flowing
// down-stream, a white-hot throat, family colours, and shock diamonds only while the plume is
// over-expanded in thick air. Soft silhouette from a view-angle falloff — no hard shell.
function cape3dShaderPlumeLayer(kind){
  const geo=new THREE.CylinderGeometry(1,1,1,28,36,true); geo.translate(0,-.5,0);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false,
    uniforms:{uTime:{value:0},uVacuum:{value:0},uLength:{value:80},uWidth:{value:5},uOpacity:{value:0},uShock:{value:0},uHot:{value:new THREE.Color(0xffffff)},uCore:{value:new THREE.Color(0xffd27a)},uOuter:{value:new THREE.Color(0xff7a32)},uSheath:{value:kind==='sheath'?1:0}},
    vertexShader:`uniform float uTime,uVacuum,uLength,uWidth,uSheath; varying float vAxial; varying vec3 vN; varying vec3 vV; varying float vAng;
      void main(){ float v=clamp(-position.y,0.0,1.0); float ang=atan(position.z,position.x);
        float sea=.42+.30*v+.06*sin(v*9.0); float vac=.42+2.7*pow(v,.62);
        float r=mix(sea,vac,uVacuum)*mix(1.0,1.55,uSheath); r*=1.0+.07*sin(v*17.0-uTime*26.0+ang*3.0)*v;
        vec3 p=vec3(position.x*r*uWidth,-v*uLength,position.z*r*uWidth); vAxial=v; vAng=ang;
        vec4 mv=modelViewMatrix*vec4(p,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*vec3(position.x,0.0,position.z)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:CINE_NOISE_GLSL+`uniform float uTime,uVacuum,uOpacity,uShock,uSheath; uniform vec3 uHot,uCore,uOuter; varying float vAxial; varying vec3 vN; varying vec3 vV; varying float vAng;
      void main(){ float facing=abs(dot(normalize(vN),normalize(vV))); float body=pow(facing,mix(1.3,2.2,uSheath));
        float n=fbm(vec3(cos(vAng)*1.6,sin(vAng)*1.6,vAxial*7.0-uTime*5.5));
        float head=smoothstep(0.0,.035,vAxial), tail=1.0-smoothstep(mix(.35,.55,uVacuum),1.0,vAxial);
        vec3 col=mix(uHot,uCore,smoothstep(0.0,.20,vAxial)); col=mix(col,uOuter,smoothstep(.15,.65,vAxial)+uSheath*.6);
        float diamonds=uShock*pow(.5+.5*cos(vAxial*38.0),6.0)*(1.0-smoothstep(.12,.55,vAxial))*(1.0-uSheath);
        float a=uOpacity*body*head*tail*(.55+.65*n)+diamonds*body*.9; col+=uHot*diamonds*.8;
        gl_FragColor=vec4(col,clamp(a,0.0,1.0)); }`});
  const mesh=new THREE.Mesh(geo,mat); mesh.frustumCulled=false; mesh.renderOrder=CINE_AIR_ORDER+(kind==='core'?2:1); mesh.name='cape3d_shader_plume_'+kind; return mesh;
}
function cape3dShaderPlume(){
  const g=new THREE.Group(); g.name='cape3d_shader_plume'; const sheath=cape3dShaderPlumeLayer('sheath'), core=cape3dShaderPlumeLayer('core'); g.add(sheath); g.add(core);
  return {group:g,core,sheath};
}
function cape3dApplyShaderPlume(sp,profile,clock,dims){
  if(!sp) return; const d=dims||{}, baseR=Math.max(1.2,Number(d.radius)||5), L=Math.max(30,Number(d.length)||80), on=profile.coreOpacity>.004;
  sp.group.visible=on; if(!on) return;
  const set=(m,len,width,op,shock)=>{ const u=m.material.uniforms; u.uTime.value=clock||0; u.uVacuum.value=profile.vacuum; u.uLength.value=len; u.uWidth.value=width; u.uOpacity.value=op; u.uShock.value=shock; u.uHot.value.setHex(profile.hotColor); u.uCore.value.setHex(profile.coreColor); u.uOuter.value.setHex(profile.outerColor); };
  const len=L*profile.length, width=baseR*profile.width*(d.cluster?1.18:1), vacFade=(1-.45*profile.vacuum)*(profile.family==='hydrolox'?1-.45*profile.vacuum:1);
  set(sp.core,len*.62,width*.62,Math.min(1,profile.coreOpacity*1.05*vacFade),Math.min(1,profile.shockOpacity*3.2));
  set(sp.sheath,len,width,profile.outerOpacity*.62*vacFade*vacFade,0);
}
function cape3dVaporCone(){
  const geo=new THREE.CylinderGeometry(.18,1,1,32,6,true); geo.translate(0,-.5,0);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,uniforms:{uOpacity:{value:0},uTime:{value:0}},
    vertexShader:`varying float vA; varying vec3 vN; varying vec3 vV; varying float vAng; void main(){ vA=-position.y; vAng=atan(position.z,position.x); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:CINE_NOISE_GLSL+`uniform float uOpacity,uTime; varying float vA; varying vec3 vN; varying vec3 vV; varying float vAng;
      void main(){ float edge=1.0-abs(dot(normalize(vN),normalize(vV))); float n=fbm(vec3(cos(vAng)*3.0,sin(vAng)*3.0,vA*4.0+uTime));
        float a=uOpacity*(.35+.65*edge)*smoothstep(1.0,.55,vA)*smoothstep(0.0,.25,vA)*(.45+.75*n); gl_FragColor=vec4(vec3(.96,.97,1.0),a); }`});
  const mesh=new THREE.Mesh(geo,mat); mesh.visible=false; mesh.renderOrder=CINE_AIR_ORDER+3; mesh.name='cape3d_vapor_cone'; return mesh;
}
let _cape3dFireballTexture=null;
function cape3dFireballTexture(){
  if(_cape3dFireballTexture) return _cape3dFireballTexture;
  const cv=document.createElement('canvas'); cv.width=cv.height=128; const c=cv.getContext('2d');
  for(let i=0;i<22;i++){ const a=i*2.399, r=(i%5)*7+6, x=64+Math.cos(a)*r, y=64+Math.sin(a)*r, rr=22+(i%4)*7, g=c.createRadialGradient(x,y,0,x,y,rr); g.addColorStop(0,'rgba(255,255,255,.55)'); g.addColorStop(.5,'rgba(255,255,255,.22)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,128,128); }
  _cape3dFireballTexture=new THREE.CanvasTexture(cv); return _cape3dFireballTexture;
}
function cape3dLaunchSkyDome(scene){
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
    uniforms:{uZenith:{value:new THREE.Color()},uHorizon:{value:new THREE.Color()},uGround:{value:new THREE.Color()},uSun:{value:new THREE.Vector3(0,1,0)},uBand:{value:.3},uDip:{value:0},uGlow:{value:1},uStars:{value:0}},
    vertexShader:`varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`uniform vec3 uZenith,uHorizon,uGround,uSun; uniform float uBand,uDip,uGlow,uStars; varying vec3 vDir;
      float sh(vec3 c){ return fract(sin(dot(c,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ vec3 d=normalize(vDir); float e=asin(clamp(d.y,-1.0,1.0))-uDip; vec3 col;
        if(e>=0.0){ float t=exp(-e/uBand); col=mix(uZenith,uHorizon,t); col+=uHorizon*.35*exp(-e/(uBand*.18))*uGlow; }
        else { col=mix(uHorizon,uGround,smoothstep(0.0,.06+uBand*.3,-e)); }
        float s=max(dot(d,normalize(uSun)),0.0); col+=vec3(1.0,.93,.78)*(pow(s,900.0)*3.0+pow(s,14.0)*.22*uGlow+pow(s,3.0)*.05*uGlow);
        if(uStars>0.0&&e>0.0){ vec3 g=d*180.0, c=floor(g), f=fract(g)-.5; float r=sh(c); if(r>.985){ float m=smoothstep(.32,.0,length(f))*(r-.985)/.015; float dark=1.0-clamp(dot(col,vec3(.3,.6,.1))*6.0,0.0,1.0); col+=vec3(.85,.9,1.0)*m*uStars*dark*(1.0-pow(s,4.0)); } }
        gl_FragColor=vec4(col,1.0); }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),mat); dome.name='cape3d_launch_sky'; dome.renderOrder=-1000; dome.frustumCulled=false; dome.visible=false; scene.add(dome); return dome;
}
function cape3dUpdateSkyDome(dome,camera,profile,sunPos){
  if(!dome||!camera||!profile) return; const u=dome.material.uniforms;
  u.uZenith.value.setRGB(profile.zenith[0],profile.zenith[1],profile.zenith[2]); u.uHorizon.value.setRGB(profile.horizon[0],profile.horizon[1],profile.horizon[2]); u.uGround.value.setRGB(profile.ground[0],profile.ground[1],profile.ground[2]);
  u.uBand.value=profile.band; u.uDip.value=profile.dip; u.uGlow.value=profile.glow; u.uStars.value=profile.stars||0; if(sunPos) u.uSun.value.copy(sunPos).normalize();
  dome.position.copy(camera.position); dome.scale.setScalar(camera.far*.85); dome.visible=true;
}
// Altitude-true cloud layers the vehicle climbs through: a broken cumulus deck near 2 km (one cell
// sits on the flight path so the stack punches through it) and a thin cirrus sheet near 9 km.
// They live in the launch world, so their parallax against the climbing camera IS the speed cue.
function cape3dCloudDecks(root,base){
  const g=new THREE.Group(); g.name='cape3d_cloud_decks'; g.visible=false; const tx=cape3dCloudTexture(), sprites=[];
  const add=(x,y,z,w,h,op,tint)=>{ const m=new THREE.SpriteMaterial({map:tx,transparent:true,opacity:0,depthWrite:false,color:tint}), s=new THREE.Sprite(m); s.position.set(base.x+x,base.y+y,base.z+z); s.scale.set(w,h,1); s.userData.baseOpacity=op; s.renderOrder=CINE_AIR_ORDER; g.add(s); sprites.push(s); };
  add(160,2150,40,1500,560,.55,0xffffff);
  for(let i=0;i<22;i++){ const a=i*2.399, r=1800+(i%7)*1500; add(Math.cos(a)*r+r*.35,1750+(i%5)*160,Math.sin(a)*r*.8,1500+(i%4)*700,520+(i%3)*180,.42+(i%3)*.08,i%2?0xf4f8ff:0xffffff); }
  for(let i=0;i<10;i++){ const a=i*1.7+.4, r=4000+(i%4)*5000; add(Math.cos(a)*r+6000,8800+(i%3)*500,Math.sin(a)*r*.7,6000+(i%3)*2600,700+(i%2)*260,.22+(i%2)*.06,0xeaf2ff); }
  root.add(g); return {group:g,sprites};
}
function cape3dSmokeTrail(root){
  const g=new THREE.Group(); g.name='cape3d_smoke_trail'; g.visible=false; const tx=cape3dPlumeTexture(), sprites=[];
  for(let i=0;i<64;i++){ const m=new THREE.SpriteMaterial({map:tx,transparent:true,opacity:0,depthWrite:false,color:0xe7eaec}), s=new THREE.Sprite(m); s.visible=false; s.material.rotation=i*1.37; s.renderOrder=CINE_AIR_ORDER; g.add(s); sprites.push(s); }
  root.add(g); return {group:g,sprites,failT:null};
}
let _cineTrailWarm=null;
function cape3dUpdateSmokeTrail(trail,plan,q,base,opts){
  if(!trail) return; const o=opts||{}, show=!!plan&&(q.phase==='ascent'||q.phase==='suborbital')&&o.visibility>.01;
  trail.group.visible=show; if(!show){ trail.sprites.forEach(s=>s.visible=false); return; }
  if(q.failed&&trail.failT==null) trail.failT=q.t; if(!q.failed) trail.failT=null;
  const n=Math.max(1,Math.min(trail.sprites.length,o.count||trail.sprites.length)), head=Math.min(q.t||0,plan.burnoutTime,trail.failT==null?Infinity:trail.failT), samples=cape3dTrailSamples(plan,head,q.t||0,n,o.maxSpan||32000);
  const night=!!o.night, strength=(.35+.65*Math.min(1,o.smokeMult||0))*o.visibility, baseCol=night?0x5c6168:0xe4e8eb;
  trail.sprites.forEach((s,i)=>{
    const smp=samples[i]; if(!smp||smp.altitudeKm>48){ s.visible=false; return; }
    const age=Math.max(0,smp.age), dens=Math.exp(-smp.altitudeKm/7.5), r=Math.max(smp.ds*1.25,(o.radius||6)*1.6+age*1.15);
    s.visible=true; s.position.set(base.x+smp.xKm*1000-age*1.2,base.y+smp.altitudeKm*1000,base.z-age*.5); s.scale.setScalar(r*2);
    s.material.opacity=Math.min(.85,strength*Math.pow(dens,.45)*Math.exp(-age/110)*(smp.altitudeKm*1000<25?.4:1)*.75);
    s.material.color.setHex(baseCol); const warm=Math.max(0,1-age/2.5)*(q.failed?0:1); if(warm>0) s.material.color.lerp(_cineTrailWarm||(_cineTrailWarm=new THREE.Color(0xffb070)),warm*(night?.85:.45));
  });
}
// Stable tracking: one steady three-quarter chase for the whole climb — no event cuts, no wide beat.
function cape3dCloseCameraProfile(q){
  const phase=q&&q.phase||'pad';
  if(phase==='pad') return {shot:'PAD CLOSE',az:-.48,el:.10,distMul:.78,targetLift:.46};
  return {shot:'CLOSE CHASE',az:-.52,el:.14,distMul:.62,targetLift:.42};
}
function cape3dStableCameraProfile(q){
  const phase=q&&q.phase||'pad';
  if(phase==='pad') return {shot:'PAD TRACKER',az:-.62,el:.24,distMul:1.42,targetLift:.40};
  return {shot:'STABLE TRACK',az:-.72,el:.30,distMul:1.15,targetLift:.32};
}
// Close-chase weight at orbit entry: 1 while the insertion burn and cutoff play, easing out to the
// wide orbit view. Stable camera mode skips the move (always the wide view).
function cape3dOrbitEntryClose(progress,cinematic){
  if(cinematic===false) return 0; const p=Math.max(0,Math.min(1,Number(progress)||0)), u=Math.max(0,Math.min(1,(p-.17)/.20));
  return 1-u*u*(3-2*u);
}
// Player camera preference, stored per browser like the playback speed (default cinematic):
//  cinematic — director framing: tower clear, wide range beat, staging moves, shake, orbit-entry chase
//  stable    — one steady three-quarter tracking shot, no event moves or shake
//  close     — tight chase on the vehicle (staging and plume detail), with shake
//  ground    — long-lens tracker on the range, ~3.5 km from the pad, until the vehicle leaves the site
const FLIGHT_CAMERA_MODES=['cinematic','stable','close','ground'];
const FLIGHT_CAMERA_LABELS={cinematic:'Cinematic',stable:'Tracking',close:'Close chase',ground:'Ground tracker'};
let _cineCamMode=null;
function cape3dCameraMode(){ if(_cineCamMode) return _cineCamMode; let v=null; try{ v=localStorage.getItem('ov_flight_cam'); }catch(e){} _cineCamMode=FLIGHT_CAMERA_MODES.includes(v)?v:'cinematic'; return _cineCamMode; }
function cape3dCinematicCamera(){ return cape3dCameraMode()!=='stable'; }
function setCape3dCameraMode(mode){ _cineCamMode=FLIGHT_CAMERA_MODES.includes(mode)?mode:'cinematic'; try{ localStorage.setItem('ov_flight_cam',_cineCamMode); }catch(e){} return _cineCamMode; }
// Long-lens field of view for the ground tracker: keep the vehicle (plus some plume) at a readable
// fraction of the frame as it recedes, clamped to a real telephoto range.
function cape3dGroundTrackerFov(distanceM,vehicleM){ const d=Math.max(1,Number(distanceM)||1), v=Math.max(20,Number(vehicleM)||80); return Math.max(1.2,Math.min(40,2*Math.atan((v*2.6)/(2*d))*180/Math.PI)); }
// Which mode actually drives the frame: the ground tracker hands back to the director once the site has
// faded out (Earth-scale flight), so it never stares at an empty range.
function cape3dEffectiveCameraMode(mode,capeOpacity){ return mode==='ground'&&(Number(capeOpacity)||0)<.35?'cinematic':mode; }
// Graphics presets for the launch presentation. 'auto' maps the existing hardware heuristic
// (cape3dFlightQualityProfile) onto a tier. Low drops the shader plume (the sprite halo carries the
// exhaust alone), cloud decks and vapour, and thins the trail; Ultra raises render resolution.
const GFX_QUALITY_TIERS=['auto','low','medium','high','ultra'];
function cape3dGraphicsTier(pref,caps){
  let tier=GFX_QUALITY_TIERS.includes(pref)?pref:'auto';
  if(tier==='auto'){ const hw=cape3dFlightQualityProfile(caps).name; tier=hw==='efficient'?'low':(hw==='cinematic'?'ultra':'high'); }
  const T={low:{pixelRatio:1,trail:20,shaderPlume:false,cloudDecks:false,vapor:false},medium:{pixelRatio:1,trail:36,shaderPlume:true,cloudDecks:true,vapor:true},high:{pixelRatio:1.25,trail:64,shaderPlume:true,cloudDecks:true,vapor:true},ultra:{pixelRatio:1.75,trail:64,shaderPlume:true,cloudDecks:true,vapor:true}}[tier];
  return Object.assign({tier,pref:GFX_QUALITY_TIERS.includes(pref)?pref:'auto'},T);
}
let _gfxPref=null;
function gfxQualityPref(){ if(_gfxPref) return _gfxPref; let v=null; try{ v=localStorage.getItem('ov_gfx_quality'); }catch(e){} _gfxPref=GFX_QUALITY_TIERS.includes(v)?v:'auto'; return _gfxPref; }
function setGfxQualityPref(v){
  _gfxPref=GFX_QUALITY_TIERS.includes(v)?v:'auto'; try{ localStorage.setItem('ov_gfx_quality',_gfxPref); }catch(e){}
  try{ if(typeof cape3d!=='undefined'&&cape3d&&cape3d.renderer){ const dpr=(typeof window!=='undefined'&&window.devicePixelRatio)||1; cape3d.renderer.setPixelRatio(Math.min(dpr,cape3dGraphicsTier(_gfxPref).pixelRatio)); const el=cape3d.renderer.domElement, host=el&&el.parentElement; if(host&&host.clientWidth) resizeCape3D(host.clientWidth,host.clientHeight); } }catch(e){}
  return _gfxPref;
}
// Nozzle heat with thermal lag: bells warm over ~0.6 s of burn and cool over ~3 s after cutoff.
function cape3dNozzleHeatStep(heat,target,dtS){ const h=Number(heat)||0, tg=Math.max(0,Math.min(1,Number(target)||0)), tau=tg>h?.6:3.0; return h+(tg-h)*(1-Math.exp(-Math.max(0,Number(dtS)||0)/tau)); }
function cape3dHideCinematic(root){
  if(!root||!root.userData) return; const c=root.userData.cinematic; if(!c) return;
  if(c.trail){ c.trail.group.visible=false; c.trail.failT=null; } if(c.decks) c.decks.group.visible=false; if(c.vapor) c.vapor.visible=false;
}
function cape3dSplashEffects(root){
  const group=new THREE.Group(); group.name='cape3d_suborbital_splash'; group.visible=false;
  const rings=[], spray=[], ringMat=new THREE.MeshBasicMaterial({color:0xc8f1ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  for(let i=0;i<3;i++){ const ring=new THREE.Mesh(new THREE.TorusGeometry(1,1.2,8,42),ringMat.clone()); ring.rotation.x=Math.PI*.5; ring.position.y=.25+i*.08; group.add(ring); rings.push(ring); }
  for(let i=0;i<18;i++){
    const mat=new THREE.MeshBasicMaterial({color:i%3?0xb9e9fa:0xf1fbff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}), drop=new THREE.Mesh(new THREE.SphereGeometry(1,9,7),mat), angle=i*2.399;
    drop.userData={angle,distance:24+(i%6)*9,height:48+(i%5)*13,delay:(i%4)*.025}; drop.visible=false; group.add(drop); spray.push(drop);
  }
  root.add(group); return {group,rings,spray};
}
function cape3dUpdateSplash(splash, q, base){
  if(!splash||!q||!base) return;
  const s=Math.max(0,Math.min(1,q.splashProgress||0)); splash.group.visible=s>0;
  if(s<=0){ splash.spray.forEach(drop=>drop.visible=false); return; }
  splash.group.position.set(base.x+(q.offsetX||0),CAPE3D_SEA_Y+.05-cape3dCurveDrop(q.offsetX||0),base.z);
  splash.rings.forEach((ring,i)=>{ const radius=16+i*13+s*(82+i*28); ring.scale.set(radius, radius, 1); ring.material.opacity=(.42-i*.08)*(1-s*.62); });
  splash.spray.forEach((drop,i)=>{
    const d=drop.userData, a=Math.max(0,Math.min(1,(s-d.delay)/(1-d.delay))); drop.visible=a>0;
    const distance=d.distance*(.25+a), height=Math.sin(Math.min(1,a*1.18)*Math.PI)*d.height+3;
    drop.position.set(Math.cos(d.angle)*distance,height,Math.sin(d.angle)*distance); drop.scale.set(2.2+(i%3),8+(i%4)*2.5,2.2+(i%3)); drop.material.opacity=(.58-(i%4)*.055)*(1-a*.76);
  });
}
function cape3dAscentWorld(root,pad,base){
  // Cape geometry and flight positions are authored in metres, so Earth can live at its actual
  // mean radius. It is anchored below the launch pad once, rather than following the vehicle;
  // the changing horizon therefore comes from altitude, not a moving backdrop.
  const g=new THREE.Group(); g.name='cape3d_ascent_world'; g.visible=false; const radius=6371000, anchor=base||new THREE.Vector3(), center=new THREE.Vector3(anchor.x,anchor.y-radius-30,anchor.z);
  // Reuse the packaged Earth day map from the solar renderer. It remains available under
  // file:// because build.js embeds it, and gives the ascent a recognisable limb instead
  // of a featureless bright sphere when the launch site falls away.
  const earthMap=null; // the flight Earth material binds its own maps lazily (cape3dSyncEarthMaterial)
  // A dark blue fallback is visible for the one or two frames before the data-URL map has
  // decoded. Never use white here: under the launch sun it clips to a full-screen flash.
  // The packaged texture is already a lit daytime composite. A Standard material applied the
  // launch scene's oblique key light a second time, turning the near-horizon ocean into a flat
  // grey field. Basic keeps the photographic color/contrast legible throughout the handoff.
  let earthMat; try{ earthMat=cape3dEarthMaterial(1/1000,false); }catch(e){ earthMat=new THREE.MeshBasicMaterial({color:0x396b86,map:null,transparent:true,opacity:0,depthWrite:false,fog:false}); }
  const earth=new THREE.Mesh(new THREE.SphereGeometry(radius,320,180),earthMat), capeSurface=cape3dEarthTextureVector(typeof LAUNCH_SITE_LAT==='number'?LAUNCH_SITE_LAT:28.4,-80.6), earthUp=new THREE.Vector3(0,1,0);
  earth.position.copy(center); earth.quaternion.setFromUnitVectors(new THREE.Vector3(capeSurface.x,capeSurface.y,capeSurface.z),earthUp);
  // Mapping a point to the tangent leaves one free roll around its normal. Quarter-turn the map so
  // the Florida/Bahamas coastline crosses the ascent camera's foreground instead of showing an
  // undifferentiated Atlantic patch; the tangent itself remains exactly 28.4°N, 80.6°W.
  earth.rotateOnWorldAxis(earthUp,Math.PI*.5); earth.receiveShadow=false; earth.renderOrder=-6; /* before the ground, which fades out over it */ g.add(earth); let cloudShell=null; try{ cloudShell=cape3dCloudShell(earth,radius,1/1000,256,144); groundWatch(earth,1/1000); }catch(e){} if(!earthMat.userData.isFlightEarth){ try{ cape3dEarthDetail(earthMat,1/1000); }catch(e){} }
  // Aerial perspective: brightness rises toward the limb (long path through air), not a flat tint.
  let atmoMat; try{ atmoMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.AdditiveBlending,fog:false,uniforms:{opacity:{value:0},uColor:{value:new THREE.Color(0x63b8ff)}},
    vertexShader:`varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform vec3 uColor; uniform float opacity; varying vec3 vN; varying vec3 vV; void main(){ float f=1.0-abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(uColor,clamp(opacity*(.25+pow(f,2.4)*2.2)*(1.0-smoothstep(.80,1.0,f)),0.0,1.0)); }`});
    Object.defineProperty(atmoMat,'opacity',{get(){ return this.uniforms.opacity.value; },set(v){ if(this.uniforms) this.uniforms.opacity.value=v; },configurable:true}); }
  catch(e){ atmoMat=new THREE.MeshBasicMaterial({color:0x63b8ff,transparent:true,opacity:0,side:THREE.FrontSide,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}); }
  const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(radius+80000,160,96),atmoMat); atmosphere.position.copy(center); g.add(atmosphere);
  const stars=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xeaf5ff,size:13,transparent:true,opacity:0,depthWrite:false,fog:false}));
  const pts=[]; for(let i=0;i<190;i++){ const a=i*2.399,b=(i%23)*.27; pts.push(Math.cos(a)*25000,9000+Math.sin(b)*16000,Math.sin(a)*25000); } stars.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); g.add(stars);
  const trail=new THREE.Group(), puffs=[]; for(let i=0;i<18;i++){ const puff=new THREE.Mesh(new THREE.SphereGeometry(18+(i%4)*10,10,8),new THREE.MeshBasicMaterial({color:i%3?0xb9d3df:0xffb15b,transparent:true,opacity:0,depthWrite:false})); puff.visible=false; trail.add(puff); puffs.push(puff); } g.add(trail);
  root.add(g); return {group:g,earth,earthMap,atmosphere,stars,trail,puffs,center,radius,cloudShell,earthBaseQuaternion:earth.quaternion.clone(),earthUp,textureApplied:false};
}
function cape3dFlightCraftModel(source,scale,plumeRadius,plumeLength,withGlow){
  const craft=cape3dVehicleMesh(source); craft.scale.setScalar(scale), v=cape3dFlightVehicleSpec(source), engine=(v.transferProp>0?v.transferEng:(v.stages.length&&v.stages[v.stages.length-1].eng))||'';
  const plume=new THREE.Group(); plume.name='cape3d_compact_plume'; plume.userData={engine,fx:{envelope:cape3dPlumeEnvelope(12,plumeRadius,plumeLength)}}; plume.add(plume.userData.fx.envelope);
  const flareMat=new THREE.SpriteMaterial({map:cape3dPlumeTexture(),color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}), flare=new THREE.Sprite(flareMat); flare.position.y=-3; flare.scale.set(plumeRadius*.65,plumeRadius*.92,1); plume.add(flare); plume.userData.fx.flare=flare;
  try{ const sp=cape3dShaderPlume(); plume.add(sp.group); plume.userData.fx.shader=sp; plume.userData.fx.dims={radius:plumeRadius*.42,length:plumeLength}; }catch(e){}
  try{ plume.add(plume.userData.fx.jet=plumeMake()); plume.userData.fx.jets=plumeJets(craft); }catch(e){ plume.userData.fx.jet=null; }
  plume.position.y=craft.userData.nozzleY||-10; craft.add(plume); // trails along -Y: craft is oriented nose-forward along its path
  let glow=null; if(withGlow){ glow=cape3dFxLight(0xffa04d,0,280,2); glow.position.y=craft.userData.nozzleY||-10; craft.add(glow); }
  return {craft,plume,glow};
}
function cape3dSetCompactPlume(plume,burn,clock){
  if(!plume||!plume.userData||!plume.userData.fx) return false; const thrust=Math.max(0,Math.min(1,Number(burn)||0)), profile=cape3dPlumeProfile(thrust,1,plume.userData.engine,false), fx=plume.userData.fx;
  if(fx.jet&&cape3dGraphicsTier(gfxQualityPref()).shaderPlume){ plume.visible=thrust>.01; fx.envelope.visible=fx.flare.visible=false; if(fx.shader) fx.shader.group.visible=false; plumeSet(fx.jet,{fam:profile.family,vac:1,k:thrust,r:fx.jets?fx.jets.r:fx.dims?fx.dims.radius*.6:3,jets:fx.jets,t:plumeClock(),look:1.9}); return plume.visible; } if(fx.jet){ fx.jet.visible=false; fx.envelope.visible=fx.flare.visible=true; }
  plume.visible=thrust>.01; cape3dApplyPlumeEnvelope(fx.envelope,profile,clock); fx.flare.material.color.setHex(profile.hotColor); fx.flare.material.opacity=profile.coreOpacity;
  if(fx.shader){ const on=cape3dGraphicsTier(gfxQualityPref()).shaderPlume; fx.shader.group.visible=on&&plume.visible; if(on&&plume.visible){ fx.envelope.children.forEach(sp=>{ sp.material.opacity*=.55; }); cape3dApplyShaderPlume(fx.shader,profile,reducedMotion()?0:(typeof performance!=='undefined'?performance.now():Date.now())/1000,fx.dims); } }
  return plume.visible;
}
function cape3dSyncFlightCraft(world,source,options){
  if(!world||!world.group||!source) return false;
  if(cape3dRocketMatchesVehicle(world.craft,source)) return true;
  if(world.craft) cape3dDisposeObject3D(world.craft);
  const o=options||{}, model=cape3dFlightCraftModel(source,o.scale||.7,o.plumeRadius||10,o.plumeLength||60,!!o.glow);
  world.group.add(model.craft); world.craft=model.craft; world.plume=model.plume; if(o.glow) world.glow=model.glow;
  return cape3dRocketMatchesVehicle(world.craft,source);
}
function cape3dOrbitWorld(root){
  const g=new THREE.Group(); g.name='cape3d_orbit_world'; g.visible=false;
  const earthMap=(typeof map3dPhotoTexture==='function')?map3dPhotoTexture('earth'):null;
  let earthMat; try{ earthMat=cape3dEarthMaterial(6371/355,true); }catch(e){ earthMat=new THREE.MeshStandardMaterial({color:0x477b94,map:earthMap,emissive:0x06121c,emissiveIntensity:.18,roughness:.94,metalness:0}); }
  const earth=new THREE.Mesh(new THREE.SphereGeometry(355,128,80),earthMat); g.add(earth); let cloudShell=null; try{ cloudShell=cape3dCloudShell(earth,355,6371/355,160,96); }catch(e){}
  // Limb glow: a view-angle (fresnel) falloff so the atmosphere reads as a thin scattering rim at the
  // edge of the disc rather than a uniformly tinted shell over the whole planet.
  let atmoMat; try{ atmoMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.AdditiveBlending,uniforms:{uColor:{value:new THREE.Color(0x5fb4ff)}},
    vertexShader:`varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform vec3 uColor; varying vec3 vN; varying vec3 vV; void main(){ float f=1.0-abs(dot(normalize(vN),normalize(vV))); float a=pow(f,4.0)*.75+pow(f,12.0)*.55; gl_FragColor=vec4(uColor*(1.0+pow(f,10.0)*.4),clamp(a,0.0,1.0)); }`}); }
  catch(e){ atmoMat=new THREE.MeshBasicMaterial({color:0x64b9ff,transparent:true,opacity:.18,side:THREE.FrontSide,depthWrite:false,blending:THREE.AdditiveBlending}); }
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(360.5,128,80),atmoMat); g.add(atmo); // ~100 km of glowing air at this 355-unit scale
  const orbitPts=[]; for(let i=0;i<=128;i++){ const a=-1.05+i/128*Math.PI*2.15; orbitPts.push(new THREE.Vector3(Math.cos(a)*690,Math.sin(a)*105,Math.sin(a)*505)); }
  const ribbon=new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbitPts),new THREE.LineBasicMaterial({color:0x67d7ff,transparent:true,opacity:.64})); g.add(ribbon);
  const markerMat=new THREE.MeshBasicMaterial({color:0xffcf63,transparent:true,opacity:.95});
  const apoMarker=new THREE.Mesh(new THREE.SphereGeometry(8,12,8),markerMat); const periMarker=new THREE.Mesh(new THREE.SphereGeometry(8,12,8),markerMat.clone()); g.add(apoMarker); g.add(periMarker);
  const model=cape3dFlightCraftModel(null,.72,12,72,true), craft=model.craft, plume=model.plume, glow=model.glow; g.add(craft);
  const stars=new THREE.BufferGeometry(), points=[]; for(let i=0;i<240;i++){ const a=i*2.399,b=(i%31)*.31,r=1800+(i%17)*90; points.push(Math.cos(a)*r,Math.sin(b)*r*.65,Math.sin(a)*r); } stars.setAttribute('position',new THREE.Float32BufferAttribute(points,3)); const starField=new THREE.Points(stars,new THREE.PointsMaterial({color:0xdcefff,size:4,transparent:true,opacity:.92,depthWrite:false})); g.add(starField);
  root.add(g); return {group:g,earth,cloudShell,atmo,ribbon,apoMarker,periMarker,craft,plume,glow,starField,orbitSignature:null};
}
// E4.7 cislunar transfer world. Kept separate from the Earth-orbit scene so successful lunar
// flights never fall back to the legacy canvas between injection and arrival.
// Point a craft's nose (+Y) along its direction of travel, then layer any dead-stick tumble on top. The
// orbit/transfer craft used to sit upright while moving sideways, with its exhaust out of its flank.
function cape3dOrientCraft(craft,from,to,tumble){
  if(!craft||!from||!to) return; const dir=to.clone().sub(from); if(dir.lengthSq()<1e-12) return; dir.normalize();
  craft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir); const k=Number(tumble)||0; if(k>0){ craft.rotateX(k*2.4); craft.rotateZ(k*1.9); }
}
function cape3dTransferProfile(snapshot){ const fx=snapshot&&snapshot.effects, deep=fx&&fx.deepFailure; const raw=Math.max(0,Math.min(1,(snapshot&&snapshot.phaseProgress)||0)); const p=deep?Math.min(raw,fx.deepFailureFrac||.42):raw; return {progress:p,x:-410+820*p,y:120+235*Math.sin(Math.PI*p),z:-90*Math.sin(Math.PI*p),burn:deep?0:Math.max(0,1-p/.16),arrival:deep?0:Math.max(0,(p-.84)/.16),deadStick:!!deep,failProgress:deep?(fx.deepFailureProgress||0):0}; }
function cape3dTransferWorld(root){
  const g=new THREE.Group(); g.visible=false; const earthMap=(typeof map3dPhotoTexture==='function')?map3dPhotoTexture('earth'):null;
  const earth=new THREE.Mesh(new THREE.SphereGeometry(175,48,30),new THREE.MeshStandardMaterial({color:0x467994,map:earthMap,roughness:.94})); earth.position.set(-410,0,0); g.add(earth);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(56,32,20),new THREE.MeshStandardMaterial({color:0xbfc5c4,roughness:.9})); moon.position.set(410,0,0); g.add(moon);
  const pts=[]; for(let i=0;i<=96;i++){const q=cape3dTransferProfile({phaseProgress:i/96});pts.push(new THREE.Vector3(q.x,q.y,q.z));} g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x75d9ff,transparent:true,opacity:.62})));
  const model=cape3dFlightCraftModel(null,.62,10,58,false), craft=model.craft, plume=model.plume; g.add(craft); root.add(g); return {group:g,earth,moon,craft,plume};
}
// ---- Reentry (realism pass) ----
// How the capsule comes down is flown in entry.js (cape3dReentryProfile). This only draws it.
const REENTRY_KM_PER_UNIT=.1;
// Parachute canopy: an open hemisphere with alternating gores (Apollo orange/white), plus rigging lines.
function cape3dCanopyTexture(){
  const cv=document.createElement('canvas'); cv.width=256; cv.height=32; const c=cv.getContext('2d');
  for(let i=0;i<16;i++){ c.fillStyle=i%2?'#f3f1ea':'#e8642c'; c.fillRect(i*16,0,16,32); }
  c.fillStyle='rgba(0,0,0,.18)'; for(let i=0;i<16;i++) c.fillRect(i*16,0,1,32);
  return new THREE.CanvasTexture(cv);
}
function cape3dCanopy(radius,tx,lines,riser){
  const g=new THREE.Group(), mat=new THREE.MeshStandardMaterial({map:tx,side:THREE.DoubleSide,roughness:.85,transparent:true,opacity:1});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(radius,24,10,0,Math.PI*2,0,Math.PI*.42),mat); g.add(dome);
  const pts=[]; for(let i=0;i<lines;i++){ const a=i*Math.PI*2/lines, r=radius*Math.sin(Math.PI*.42), y=radius*Math.cos(Math.PI*.42); pts.push(Math.cos(a)*r,y,Math.sin(a)*r, 0,-riser,0); }
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); const ln=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xcfd3d6,transparent:true,opacity:.75})); g.add(ln);
  g.userData={mat,lineMat:ln.material,radius,dome}; return g;
}
function cape3dReentryWorld(root){
  const g=new THREE.Group(); g.name='cape3d_reentry_world'; g.visible=false;
  // Earth at a consistent 1 unit = 100 m (REENTRY_KM_PER_UNIT), so the horizon dips as it really does from altitude.
  const R=6371/REENTRY_KM_PER_UNIT; let earthMat; try{ earthMat=cape3dEarthMaterial(REENTRY_KM_PER_UNIT,true); }catch(e){ earthMat=new THREE.MeshStandardMaterial({color:0x3e718b,roughness:.95}); }
  const earth=new THREE.Mesh(new THREE.SphereGeometry(R,256,160),earthMat); earth.frustumCulled=false; g.add(earth); try{ groundWatch(earth,REENTRY_KM_PER_UNIT); }catch(e){}
  // Recovery zone in the western Atlantic; the surface streams under the capsule as it sheds speed.
  const site=cape3dEarthTextureVector(27.5,-72), up=new THREE.Vector3(0,1,0); earth.quaternion.setFromUnitVectors(new THREE.Vector3(site.x,site.y,site.z),up); const earthBaseQ=earth.quaternion.clone();
  // Local sea for the last few kilometres: wave texture, fades in as the planet's texels get too coarse.
  const seaMat=new THREE.MeshStandardMaterial({color:0x2a6f8f,map:cape3dWaterTexture(),roughness:.32,metalness:.1,transparent:true,opacity:0,depthWrite:false});
  seaMat.map.repeat.set(60,60); const sea=new THREE.Mesh(new THREE.PlaneGeometry(40000,40000),seaMat); sea.rotation.x=-Math.PI/2; sea.renderOrder=1; g.add(sea);
  const capsule=new THREE.Group(); const body=new THREE.Mesh(new THREE.CylinderGeometry(15,23,34,24),new THREE.MeshStandardMaterial({color:0xd8dedf,roughness:.62,metalness:.15})); capsule.add(body);
  const shieldMat=new THREE.MeshStandardMaterial({color:0x2b2420,roughness:.9,emissive:new THREE.Color(0xff5a1a),emissiveIntensity:0});
  const shield=new THREE.Mesh(new THREE.SphereGeometry(23.5,24,10,0,Math.PI*2,Math.PI*.62,Math.PI*.38),shieldMat); shield.position.y=-6; capsule.add(shield);
  const apex=new THREE.Mesh(new THREE.CylinderGeometry(6,8,6,16),new THREE.MeshStandardMaterial({color:0x9aa3a8,roughness:.6})); apex.position.y=20; capsule.add(apex);
  for(const a of [-.5,.5]){ const win=new THREE.Mesh(new THREE.BoxGeometry(4,5,.6),new THREE.MeshStandardMaterial({color:0x0f1a22,metalness:.4,roughness:.2})); win.position.set(Math.sin(a)*19,4,Math.cos(a)*19); win.rotation.y=a; capsule.add(win); }
  g.add(capsule);
  // Plasma: a bow-shock shell ahead of the heat shield and a hot wake streaming behind (the plume shader).
  const shockMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uI:{value:0},uTime:{value:0}},
    vertexShader:`varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP=position; vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:CINE_NOISE_GLSL+`uniform float uI,uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f=1.0-abs(dot(normalize(vN),normalize(vV))); float n=fbm(vP*.08+vec3(0.0,uTime*3.0,0.0));
      float a=uI*(pow(f,1.6)*.9+.25)*(.6+.6*n)*smoothstep(.0,.35,-normalize(vP).y+.15); vec3 col=mix(vec3(1.0,.42,.16),vec3(1.0,.86,.95),pow(f,3.0)); gl_FragColor=vec4(col,clamp(a,0.0,1.0)); }`});
  const shock=new THREE.Mesh(new THREE.SphereGeometry(34,32,20),shockMat); shock.scale.set(1.05,.72,1.05); shock.renderOrder=CINE_AIR_ORDER+4; g.add(shock);
  let wake=null; try{ wake=cape3dShaderPlume(); g.add(wake.group); }catch(e){ wake=null; }
  const glow=cape3dFxLight(0xff7a3a,0,520,2); g.add(glow);
  // Ionised trail left high in the sky behind the capsule.
  const trail=[], ttx=cape3dPlumeTexture(); for(let i=0;i<26;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ttx,color:0xffa060,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); s.renderOrder=CINE_AIR_ORDER; g.add(s); trail.push(s); }
  const ctx=cape3dCanopyTexture(), drogues=[cape3dCanopy(9,ctx,10,70),cape3dCanopy(9,ctx,10,70)], mains=[cape3dCanopy(30,ctx,18,124),cape3dCanopy(30,ctx,18,124),cape3dCanopy(30,ctx,18,124)];
  const drogue=new THREE.Group(); drogues.forEach(c=>drogue.add(c)); const mainsG=new THREE.Group(); mains.forEach(c=>mainsG.add(c)); g.add(drogue); g.add(mainsG);
  // Splashdown: expanding rings and spray.
  const splash=new THREE.Group(), rings=[], spray=[]; for(let i=0;i<3;i++){ const r=new THREE.Mesh(new THREE.TorusGeometry(1,.6,6,48),new THREE.MeshBasicMaterial({color:0xdff6ff,transparent:true,opacity:0,depthWrite:false})); r.rotation.x=Math.PI/2; splash.add(r); rings.push(r); }
  for(let i=0;i<22;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ttx,color:0xeaf8ff,transparent:true,opacity:0,depthWrite:false})); s.userData={a:i*2.399,d:18+(i%6)*6,h:20+(i%5)*9}; splash.add(s); spray.push(s); }
  g.add(splash);
  // A couple of cumulus decks the capsule sinks through under its chutes.
  // One cumulus cell on the descent path (the capsule sinks through it) plus a few soft distant ones; the planet's
  // own cloud map carries the deck, so these stay sparse.
  const clouds=[], ctex=cape3dCloudTexture(); for(let i=0;i<6;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ctex,transparent:true,opacity:0,depthWrite:false})); const a=i*2.1+.6, r=i===0?0:2600+(i%3)*1400; s.userData={x:i===0?20:Math.cos(a)*r,z:i===0?-30:-1800-Math.abs(Math.sin(a))*r,alt:i===0?2.1:1.8+(i%2)*.4,base:i===0?.55:.32}; s.scale.set(i===0?260:1600+(i%3)*500,i===0?80:420+(i%2)*120,1); /* the near one stays clear of the sea, which would cut it off */ s.renderOrder=CINE_AIR_ORDER; g.add(s); clouds.push(s); }
  root.add(g);
  return {group:g,earth,earthBaseQ,R,sea,capsule,shield,shieldMat,shock,wake,glow,trail,drogue,drogues,mains:mainsG,mainCanopies:mains,splash,rings,spray,clouds,
    plasma:shock, atmo:null, ocean:sea};
}
function cape3dUpdateReentryPresentation(snapshot){
  if(!cape3d||!cape3d.root) return false; const root=cape3d.root, world=root.userData.reentryWorld; if(!world) return false;
  const orbit=root.userData.orbitWorld, ascent=root.userData.ascentWorld, fx=root.userData.launchEffects, rocket=root.userData.launchRocket, groundSmoke=root.userData.groundSmoke, splashFx=root.userData.launchSplash; if(orbit) orbit.group.visible=false; if(ascent) ascent.group.visible=false; if(fx) fx.group.visible=false; if(rocket) rocket.visible=false; if(groundSmoke) groundSmoke.group.visible=false; if(splashFx) splashFx.group.visible=false; cape3dApplySiteOpacity(root.userData.siteObjects,0); cape3dHideCinematic(root);
  cape3dRestoreLens();
  const q=cape3dReentryProfile(snapshot), night=!!root.userData.flightNight, gfx=cape3dGraphicsTier(gfxQualityPref()), clock=reducedMotion()?0:(typeof performance!=='undefined'?performance.now():Date.now())/1000;
  world.group.visible=true; root.userData.launchActive=false; root.userData.orbitActive=false; root.userData.reentryActive=true; root.userData.reentryProgress=q.progress; root.userData.reentryAltKm=q.altitudeKm; root.userData.launchSpace=1; detachCape3DInput();
  // Capsule rides at the origin; the planet sits altitude-below it and streams past at the capsule's speed.
  const cap=world.capsule, altU=q.altitudeKm/REENTRY_KM_PER_UNIT, bob=q.splash?Math.sin(clock*1.6)*1.4:0;
  cap.position.set(0,bob,0); cap.visible=!q.lost; // OV-P4b: burned through; only the glowing trail is left
  // Heat shield (local -Y) faces the direction of travel at a ~15° trim angle; upright and swinging under canopies.
  const faceTravel=-(Math.PI*.5-q.flightPath), trim=q.drogue>0?0:.26*(1-q.progress/q.marks.drogue);
  const tilt=q.mains>0?(1-q.mains)*.2+Math.sin(clock*.9)*.05*q.mains:(q.drogue>0?.18+Math.sin(clock*2.1)*.08:faceTravel+trim+Math.sin(clock*7)*.02*q.gLoad);
  cap.rotation.set(0,0,tilt);
  const em=world.earth.material; if(em.userData&&em.userData.isFlightEarth){ cape3dSyncEarthMaterial(em,gfx); const su=cape3dFlightSunDir(night,cape3d.sunAz); em.userData.earthDetail.uSun.value.set(su.x,su.y,su.z); em.userData.earthDetail.uDetail.value=1-Math.max(0,Math.min(1,(q.altitudeKm-250)/1200)); em.userData.earthDetail.uCloudShift.value=q.progress*.0008; }
  world.earth.quaternion.copy(world.earthBaseQ); world.earth.rotateOnWorldAxis(new THREE.Vector3(0,0,1),-q.toGoKm/6371); // surface flows from left to right beneath the descent
  world.earth.position.set(0,-altU-world.R-(q.splash?2:22),0);
  // Local sea and cloud decks for the last few km (the planet texture is ~10 km/texel up close).
  const seaA=Math.max(0,Math.min(1,(6-q.altitudeKm)/4)); world.sea.material.opacity=seaA*.92; world.sea.visible=seaA>.01; world.sea.position.y=-altU-(q.splash?2:22)+.2; if(world.sea.material.map) world.sea.material.map.offset.set(clock*.004,clock*.0025);
  world.clouds.forEach(s=>{ const d=s.userData, y=(d.alt-q.altitudeKm)/REENTRY_KM_PER_UNIT; s.position.set(d.x,y,d.z); s.material.opacity=d.base*Math.max(0,Math.min(1,(9-q.altitudeKm)/3))*Math.max(0,Math.min(1,(q.altitudeKm-(d.alt-.5))/.4))*(night?.25:1); s.visible=s.material.opacity>.01; });
  // Plasma: bow shock ahead of the shield, hot wake streaming behind, glowing shield, ionised trail.
  const P=q.plasma, dir=new THREE.Vector3(-Math.cos(q.flightPath),-Math.sin(q.flightPath),0).normalize(); // velocity direction (down-left)
  world.shock.visible=P>.01&&!q.lost; world.shock.position.copy(dir).multiplyScalar(14); world.shock.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),dir); world.shock.material.uniforms.uI.value=P*(night?1.25:1); world.shock.material.uniforms.uTime.value=clock;
  world.shieldMat.emissiveIntensity=P*2.2;
  if(world.wake){ const on=P>.02&&gfx.shaderPlume; world.wake.group.visible=on; if(on){ world.wake.group.position.copy(dir).multiplyScalar(-10); world.wake.group.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),dir.clone().negate());
    cape3dApplyShaderPlume(world.wake,{family:'plasma',vacuum:.35,width:1.6,length:1.0+P*.8,outerOpacity:P*.42,coreOpacity:P*.7,hotOpacity:P*.6,shockOpacity:0,outerColor:0xff5a2a,coreColor:0xffa070,hotColor:0xffe0d0},clock,{radius:16,length:230}); } }
  world.glow.position.copy(dir).multiplyScalar(30); world.glow.intensity=P*6*(night?1.5:1);
  world.trail.forEach((s,i)=>{ const k=(i+1)*26; s.position.copy(dir).multiplyScalar(-k-30); s.scale.setScalar(26+i*7); s.material.opacity=P*.38*Math.pow(1-i/world.trail.length,1.4); s.visible=s.material.opacity>.005; });
  // Parachutes: two drogues, then three mains — reefed, then fully open; they lie down on the water after splash.
  const canopyAt=(c,idx,count,spread,height,open,sway)=>{ const a=(idx-(count-1)/2)*spread; c.position.set(Math.sin(a)*height*.55+Math.sin(clock*.7+idx)*sway,height*Math.cos(a*.6),Math.cos(idx*2.1)*height*.12); c.rotation.set(0,0,-a*.9); const s=.25+.75*open; c.userData.dome.scale.set(s,.45+.55*open,s); };
  world.drogue.visible=q.drogue>.01&&q.mains<.6; world.drogues.forEach((c,i)=>{ canopyAt(c,i,2,.32,95,Math.min(1,q.drogue*1.4),3); c.userData.mat.opacity=Math.min(1,q.drogue*2)*(1-Math.max(0,q.mains-.3)/.3); });
  const reef=q.mains<.5?q.mains*1.2:.6+(q.mains-.5)*.8;
  world.mains.visible=q.mains>.01; world.mainCanopies.forEach((c,i)=>{ canopyAt(c,i,3,.42,150,Math.min(1,reef),q.splash?0:4); if(q.splash){ const sp=Math.min(1,q.splashProgress*2.2), e=sp*sp*(3-2*sp); c.position.y=150-e*150; c.position.x+=(i-1)*e*110; c.position.z-=(i===1?e*170:0); c.rotation.z+=(i-1)*e*1.3; c.userData.dome.scale.y*=1-e*.85; } c.userData.mat.opacity=q.splash?Math.max(0,1-q.splashProgress*1.6):1; /* released canopies settle and sink on the swell */ c.userData.lineMat.opacity=.75*c.userData.mat.opacity; });
  world.mains.position.set(0,0,0); world.drogue.position.set(0,0,0);
  // Splash rings and spray.
  const s=q.splashProgress; world.splash.visible=q.splash; if(q.splash){ world.splash.position.set(0,world.sea.position.y+.5,0);
    world.rings.forEach((r,i)=>{ const rr=10+i*12+s*(160+i*60); r.scale.set(rr,rr,1); r.material.opacity=(.5-i*.12)*(1-s); });
    world.spray.forEach(sp=>{ const d=sp.userData, a=Math.min(1,s*2.2); sp.position.set(Math.cos(d.a)*d.d*(.4+a),Math.sin(Math.min(1,a*1.1)*Math.PI)*d.h+2,Math.sin(d.a)*d.d*(.4+a)); sp.scale.setScalar(10+a*16); sp.material.opacity=.7*(1-a); }); }
  // Camera: follow, a little above and aft; buffeting at peak deceleration (cinematic modes only).
  const mode=cape3dCameraMode(), dist=q.mains>0?380:(q.drogue>0?300:210), shake=(mode==='cinematic'||mode==='close')&&!reducedMotion()?q.gLoad*2.2+q.plasma*.8:0;
  const eye=new THREE.Vector3(dist*.42+Math.sin(clock*41)*shake,dist*.20+(q.mains>0?60:(q.drogue>0?30:0))+Math.sin(clock*53+1)*shake,dist), target=new THREE.Vector3(0,q.splash?20:(q.mains>0?55:(q.drogue>0?42:0)),0);
  const desiredFar=Math.max(200000,Math.sqrt(Math.max(0,2*world.R*altU+altU*altU))+40000); if(Math.abs(cape3d.camera.far-desiredFar)>1){ cape3d.camera.far=desiredFar; cape3d.camera.updateProjectionMatrix(); }
  { const v=cape3d.reentryCam; if(v){ const o=eye.clone().sub(target).multiplyScalar(Math.max(.2,v.distMul)), R=o.length(), a=Math.atan2(o.x,o.z)+v.azOff, l=Math.max(-.2,Math.min(1.45,Math.asin(o.y/R)+v.elOff)); eye.set(R*Math.cos(l)*Math.sin(a),R*Math.sin(l),R*Math.cos(l)*Math.cos(a)).add(target); } } /* the player's own turn and zoom */
  cape3dFlightCamera(eye,target); return true;
}
function cape3dFailureEffects(root,rocket,launchEffects){
  const g=new THREE.Group(); g.name='cape3d_failure_effects'; g.visible=false;
  // Soft billboards (a turbulent fireball texture) instead of flat-shaded spheres, which read as hard
  // orange discs; plus a dark smoke pall that only persists where there is air to hold it.
  const fireTx=cape3dFireballTexture();
  const fire=new THREE.Sprite(new THREE.SpriteMaterial({map:fireTx,color:0xff7a28,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); g.add(fire);
  const core=new THREE.Sprite(new THREE.SpriteMaterial({map:cape3dPlumeTexture(),color:0xfff3c4,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); g.add(core);
  const pall=new THREE.Sprite(new THREE.SpriteMaterial({map:fireTx,color:0x3a3533,transparent:true,opacity:0,depthWrite:false})); pall.renderOrder=-1; g.add(pall);
  const flash=cape3dFxLight(0xff8a36,0,720,2); g.add(flash);
  const pieces=[]; // made when it happens, from what is still on the rocket: cape3dFailurePieces
  // Crew-escape "mini-arc" (BACKLOG #40): when a launch-escape-system save is signalled, the piece
  // holding the nose/capsule (isEscapePod above) gets a distinct clear-away treatment in
  // cape3dStartFailure/cape3dUpdateFailure instead of joining the generic debris field — a bright,
  // brief abort-motor flash of its own, so the story ("the escape system pulled the crew clear")
  // has something to actually watch, not just a log line under the same explosion as a full loss.
  const escapeFlash=cape3dFxLight(0xdff3ff,0,260,2); escapeFlash.visible=false; g.add(escapeFlash);
  const sparks=[]; const sparkMat=new THREE.MeshBasicMaterial({color:0xffd27b,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  for(let i=0;i<26;i++){ const spark=new THREE.Mesh(new THREE.SphereGeometry(2+(i%3),7,6),sparkMat.clone()); spark.visible=false; g.add(spark); const a=i*2.399; sparks.push({mesh:spark,velocity:new THREE.Vector3(Math.cos(a)*(75+(i%6)*15),30+(i%5)*20,Math.sin(a)*(75+(i%6)*15))}); }
  root.add(g); return {group:g,fire,core,pall,flash,escapeFlash,pieces,sparks,active:false,escaped:false,air:1,origin:new THREE.Vector3()};
}
/* The wreck: a copy of everything still on the rocket at that moment, each piece where it was and turning about its own middle. What was dropped before is not in it. */
function cape3dFailurePieces(failure,rocket){
  const u=rocket.userData, S=(u.stageGroups||[]).filter(s=>s.group.parent===rocket), top=S.length?S[S.length-1].group:null, list=S.map(s=>s.group).concat(u.boosterGroup?u.boosterGroup.children:[]); rocket.updateMatrixWorld(true);
  list.forEach((o,i)=>{
    const kept=[], fire=o.userData.flame&&o.userData.flame.group, on=fire&&fire.parent===o; if(on) o.remove(fire); o.traverse(n=>{ kept.push([n,n.userData]); n.userData={}; }); let mesh; try{ mesh=o.clone(true); }finally{ kept.forEach(([n,d])=>{ n.userData=d; }); }
    const box=new THREE.Box3().setFromObject(o), mid=box.isEmpty()?o.getWorldPosition(new THREE.Vector3()):box.getCenter(new THREE.Vector3()), at=new THREE.Vector3(), q=new THREE.Quaternion(), z=new THREE.Vector3(); if(on) o.add(fire); o.matrixWorld.decompose(at,q,z);
    mesh.traverse(n=>{ if(n.material&&n.material.clone) n.material=n.material.clone(); }); mesh.position.copy(at).sub(mid); mesh.quaternion.copy(q); mesh.scale.copy(z); const hub=new THREE.Group(); hub.add(mesh); failure.group.add(hub); const local=failure.group.worldToLocal(mid.clone()).sub(failure.origin), a=i*2.399, speed=52+(i%5)*18; hub.position.copy(failure.origin).add(local);
    failure.pieces.push({mesh:hub,local,velocity:new THREE.Vector3(Math.cos(a)*speed,45+(i%4)*24,Math.sin(a)*speed),spin:new THREE.Vector3(.8+(i%3)*.55,.5+(i%4)*.32,.65+(i%5)*.24),isEscapePod:o===top});
  });
}
function cape3dDropFailurePieces(failure){ failure.pieces.forEach(p=>{ failure.group.remove(p.mesh); p.mesh.traverse(n=>{ if(n.material&&n.material.dispose) n.material.dispose(); }); }); failure.pieces.length=0; } // the shapes belong to the rocket
function cape3dStartFailure(failure,rocket,escaped){
  failure.active=true; failure.escaped=!!escaped; failure.origin.copy(rocket.position); failure.group.visible=true; failure.air=Math.exp(-Math.max(0,rocket.position.y)/7500);
  cape3dDropFailurePieces(failure); cape3dFailurePieces(failure,rocket);
  // BACKLOG #40 mini-arc: on an escape-system save, the pod piece gets a fast, mostly-upward clear-away velocity (an abort motor is brief but powerful) instead of the radial spread every other piece gets.
  failure.pieces.forEach(piece=>{ if(failure.escaped&&piece.isEscapePod) piece.escapeVelocity=new THREE.Vector3(piece.velocity.x*.4,210,piece.velocity.z*.4); });
  failure.sparks.forEach(spark=>{ spark.mesh.visible=true; spark.mesh.position.copy(failure.origin); });
  if(failure.escaped){ failure.escapeFlash.visible=true; failure.escapeFlash.position.copy(failure.origin); }
}
function cape3dUpdateFailure(failure,p){
  const t=Math.max(0,Math.min(1,p))*2.8, fade=Math.max(0,1-p*.72);
  failure.fire.position.copy(failure.origin); failure.core.position.copy(failure.origin); const spr=failure.fire.isSprite?2.6:1; failure.fire.scale.setScalar((24+125*Math.min(1,p*3))*spr); failure.core.scale.setScalar((10+58*Math.min(1,p*4))*spr);
  if(failure.pall){ const air=failure.air==null?1:failure.air; failure.pall.position.copy(failure.origin); failure.pall.position.y+=p*40; failure.pall.scale.setScalar((60+260*Math.min(1,p*1.6))*2.4); failure.pall.material.opacity=air*.62*Math.min(1,p*3)*Math.max(0,1-p*.55); failure.pall.visible=air>.02; } failure.fire.material.opacity=.86*fade; failure.core.material.opacity=.95*Math.max(0,1-p*1.8); failure.flash.position.copy(failure.origin); failure.flash.intensity=10*Math.max(0,1-p*2.4);
  failure.pieces.forEach(piece=>{
    const escaping=failure.escaped&&piece.isEscapePod, v=escaping?piece.escapeVelocity:piece.velocity;
    // The pod decelerates like a real short abort burn (drag/gravity catching it) instead of
    // coasting forever, and fades much more slowly than the debris field — it's meant to be
    // watched leaving, not vanish with the explosion.
    const et=escaping?Math.min(1,t*.62):t, podFade=escaping?Math.max(0,1-p*.30):fade;
    piece.mesh.position.copy(failure.origin).add(piece.local).addScaledVector(v,et); piece.mesh.position.y-=(escaping?18:68)*et*et; piece.mesh.rotation.x=piece.spin.x*(escaping?et*.15:t); piece.mesh.rotation.y=piece.spin.y*(escaping?et*.15:t); piece.mesh.rotation.z=piece.spin.z*(escaping?et*.15:t);
    piece.mesh.traverse(node=>{ if(node.material&&'opacity' in node.material){ node.material.transparent=true; if(node.material.userData&&node.material.userData.capeSolid) node.material.blending=THREE.NormalBlending; node.material.opacity=escaping?podFade:fade; } });
  });
  failure.sparks.forEach(spark=>{ spark.mesh.position.copy(failure.origin).addScaledVector(spark.velocity,t); spark.mesh.position.y-=48*t*t; spark.mesh.material.opacity=Math.max(0,1-p*1.35); });
  if(failure.escaped){ failure.escapeFlash.position.copy(failure.origin).addScaledVector(new THREE.Vector3(0,210,0),Math.min(1,t*.62)*.28); failure.escapeFlash.intensity=6*Math.max(0,1-p*2.6); }
}
function cape3dResetFailure(failure){
  if(!failure) return; failure.active=false; failure.escaped=false; failure.group.visible=false; failure.fire.material.opacity=0; failure.core.material.opacity=0; if(failure.pall) failure.pall.material.opacity=0; failure.flash.intensity=0; if(failure.escapeFlash){ failure.escapeFlash.intensity=0; failure.escapeFlash.visible=false; } cape3dDropFailurePieces(failure); failure.sparks.forEach(spark=>spark.mesh.visible=false);
}
function cape3dDisposeObject3D(obj){
  if(!obj) return;
  try{ obj.traverse(node=>{ if(node.geometry&&node.geometry.dispose) node.geometry.dispose(); if(node.material){ const mats=Array.isArray(node.material)?node.material:[node.material]; mats.forEach(m=>{ if(m&&m.dispose) m.dispose(); }); } }); }catch(e){}
  try{ if(obj.parent) obj.parent.remove(obj); }catch(e){}
}
// Replace the cached idle-Cape rocket with the exact frozen vehicle for this launch. Dependent FX
// are rebuilt too: launchEffects is parented to the rocket and failureEffects clones its stage
// groups, so keeping either from an older design would recreate the same topology mismatch.
function cape3dInstallFlightVehicle(source){
  if(!cape3d||!cape3d.root) return false;
  const root=cape3d.root, vehicleSpec=cape3dFlightVehicleSpec(source), postAscentSpec=cape3dPostAscentVehicleSpec(vehicleSpec), pad=root.userData.launchPad;
  if(!vehicleSpec.stages.length||!pad) return false;
  root.userData.flightNight=!!(source&&source.effects?source.effects.night:source&&source.night);
  const current=root.userData.launchRocket;
  if(!cape3dRocketMatchesVehicle(current,vehicleSpec)){
    for(const d of (root.userData.stageDebris||[])){ if(d&&d.obj) cape3dDisposeObject3D(d.obj); }
    root.userData.stageDebris=[];
    const oldFailure=root.userData.launchFailure; if(oldFailure&&oldFailure.group) cape3dDisposeObject3D(oldFailure.group);
    if(current) cape3dDisposeObject3D(current);
    const rocket=cape3dVehicleMesh(vehicleSpec);
    rocket.position.set(pad.position.x-pad.footprint.x*.18,cape3dLaunchBaseY(rocket),pad.position.z);
    root.add(rocket);
    root.userData.launchRocket=rocket;
    root.userData.launchBase=rocket.position.clone();
    root.userData.launchEffects=cape3dLaunchEffects(rocket);
    root.userData.launchFailure=cape3dFailureEffects(root,rocket,root.userData.launchEffects); try{ capeKitFitPad(root,vehicleSpec); }catch(e){}
    if(root.userData.groundSmoke&&root.userData.groundSmoke.origin) root.userData.groundSmoke.origin.copy(rocket.position);
  }
  root.userData.launchRocket.visible=true; const launchOk=cape3dRocketMatchesVehicle(root.userData.launchRocket,vehicleSpec);
  const orbitOk=!root.userData.orbitWorld||cape3dSyncFlightCraft(root.userData.orbitWorld,postAscentSpec,{scale:.72,plumeRadius:12,plumeLength:72,glow:true});
  const transferOk=!root.userData.transferWorld||cape3dSyncFlightCraft(root.userData.transferWorld,postAscentSpec,{scale:.62,plumeRadius:10,plumeLength:58,glow:false});
  return launchOk&&orbitOk&&transferOk;
}
function cape3dEnterLaunchPresentation(source){
  if(!cape3d||!cape3d.root) return false;
  try{ const aw=cape3d.root.userData.ascentWorld; if(aw&&aw.earth) cape3dSyncEarthMaterial(aw.earth.material,cape3dGraphicsTier(gfxQualityPref())); }catch(e){} // start decoding the Earth maps during the countdown, not when Earth first appears
  if(source&&!cape3dInstallFlightVehicle(source)) return false;
  const root=cape3d.root, rocket=root.userData.launchRocket, fx=root.userData.launchEffects;
  if(!rocket||!fx) return false; cape3dRandomiseCloudShells(root); cape3dApplySiteOpacity(root.userData.siteObjects,1); cape3dResetStaging(rocket); fx.group.position.y=rocket.userData.nozzleY||-10; root.userData.stageDebris=[]; root.userData.launchActive=true; root.userData.orbitActive=false; root.userData.reentryActive=false; rocket.position.copy(root.userData.launchBase); rocket.visible=true; fx.group.visible=true; cape3d.launchCam=cape3dDefaultLaunchCam(); cape3d.orbitCam={azOff:0,elOff:0,distMul:1}; attachCape3DInput(); cape3dUpdateLaunchPresentation(source&&source.vehicle?source:null); return true;
}
function cape3dUpdateOrbitPresentation(snapshot){
  if(!cape3d||!cape3d.root) return false;
  const root=cape3d.root, orbit=root.userData.orbitWorld; if(!orbit) return false;
  const launch=root.userData.launchEffects, rocket=root.userData.launchRocket, ascent=root.userData.ascentWorld, groundSmoke=root.userData.groundSmoke, splash=root.userData.launchSplash;
  if(launch){ launch.group.visible=false; launch.glow.intensity=0; } if(rocket) rocket.visible=false; if(ascent) ascent.group.visible=false; cape3dHideCinematic(root);
  if(groundSmoke) groundSmoke.group.visible=false; if(splash) splash.group.visible=false;
  cape3dApplySiteOpacity(root.userData.siteObjects,0); root.userData.launchActive=false; root.userData.launchSpace=1; root.userData.orbitActive=true; attachCape3DInput(); orbit.group.visible=true;
  const oc0=cape3d.orbitCam||(cape3d.orbitCam={azOff:0,elOff:0,distMul:1}), camA0=-.85+(Math.max(0,Math.min(1,(snapshot&&snapshot.phaseProgress)||0)))*.34+oc0.azOff;
  const q=cape3dOrbitProfile(snapshot), inc=q.inclination*Math.PI/180, minR=600+(q.periapsis-185)*.62, maxR=600+(q.apoapsis-185)*.62, semi=(minR+maxR)*.5, off=(maxR-minR)*.5;
  const orbitPoint=a=>{ const radial=semi-off*Math.cos(a), px=Math.cos(a)*radial, pz=Math.sin(a)*radial; return new THREE.Vector3(px,pz*Math.sin(inc),pz*Math.cos(inc)); };
  const sig=[Math.round(q.periapsis),Math.round(q.apoapsis),q.inclination.toFixed(2)].join(':');
  if(orbit.orbitSignature!==sig){ const pts=[]; for(let i=0;i<=160;i++) pts.push(orbitPoint(-1.05+i/160*Math.PI*2.15)); orbit.ribbon.geometry.dispose(); orbit.ribbon.geometry=new THREE.BufferGeometry().setFromPoints(pts); orbit.apoMarker.position.copy(orbitPoint(Math.PI)); orbit.periMarker.position.copy(orbitPoint(0)); orbit.orbitSignature=sig; }
  const craftPos=orbitPoint(q.angle), x=craftPos.x,y=craftPos.y,z=craftPos.z;
  // E4.7 deep-failure stranding: the craft holds at the loss point and slowly tumbles, dead and
  // dark, instead of the flight cutting to the 2D fallback. failProgress ramps 0→1 from the moment
  // of loss so the tumble builds and the plume stays cut.
  const tumble=q.deadStick?q.failProgress:0;
  orbit.craft.position.set(x,y,z); cape3dOrientCraft(orbit.craft,craftPos,orbitPoint(q.angle+.01),tumble); orbit.earth.rotation.y=q.progress*.72; cape3dOrbitEarthLight(orbit,q,camA0); cape3dSetCompactPlume(orbit.plume,q.burn,q.progress*12); orbit.glow.color.setHex(enginePlumeStyle(orbit.plume.userData.engine,false).glow); orbit.glow.intensity=2.4*q.burn;
  const target=new THREE.Vector3(0,0,0), oc=cape3d.orbitCam||(cape3d.orbitCam={azOff:0,elOff:0,distMul:1}), camA=camA0, dist=1160*oc.distMul;
  const wideEye=new THREE.Vector3(Math.cos(camA)*dist,(650+Math.sin(q.progress*Math.PI)*115)+oc.elOff*760,Math.sin(camA)*dist);
  // Orbit entry continues the ascent's close chase (craft over the limb, insertion burn, cutoff), then
  // pulls back to reveal the orbit — instead of hard-cutting from a chase shot to the diagram.
  const close=cape3dOrbitEntryClose(q.progress,cape3dCinematicCamera());
  if(close>.001){ const r=craftPos.clone().normalize(), ahead=orbitPoint(q.angle+.01).sub(craftPos).normalize(), side=new THREE.Vector3().crossVectors(r,ahead).normalize();
    const closeEye=craftPos.clone().addScaledVector(r,52).addScaledVector(ahead,-46).addScaledVector(side,112); // side three-quarter: craft, burn and limb, not straight up the exhaust
    cape3dFlightCamera(wideEye.lerp(closeEye,close),target.lerp(craftPos,close)); return true; }
  cape3dFlightCamera(wideEye,target); return true;
}
function cape3dRestoreLens(){ if(cape3d&&cape3d.baseFov!=null&&Math.abs(cape3d.camera.fov-cape3d.baseFov)>.01){ cape3d.camera.fov=cape3d.baseFov; cape3d.camera.updateProjectionMatrix(); } }
function cape3dUpdateFlightPresentation(snapshot){
  if(snapshot&&!['pad','ascent','suborbital'].includes(snapshot.phase)) cape3dRestoreNear(); /* the altitude near plane belongs to the launch camera only */
  if(snapshot&&!['pad','ascent','suborbital'].includes(snapshot.phase)) cape3dRestoreLens(); // the ground tracker's long lens belongs to the launch only
  if(snapshot&&snapshot.phase==='orbit') return cape3dUpdateOrbitPresentation(snapshot);
  if(snapshot&&snapshot.phase==='transfer'){ const root=cape3d&&cape3d.root, world=root&&root.userData.transferWorld; if(!world) return false; const q=cape3dTransferProfile(snapshot); world.group.visible=true; world.craft.position.set(q.x,q.y,q.z); const tumble=q.deadStick?q.failProgress:0; if(world.craft.quaternion){ const nx=cape3dTransferProfile(Object.assign({},snapshot,{phaseProgress:Math.min(1,(snapshot.phaseProgress||0)+.004)})), back=nx.x===q.x&&nx.y===q.y&&nx.z===q.z?cape3dTransferProfile(Object.assign({},snapshot,{phaseProgress:Math.max(0,(snapshot.phaseProgress||0)-.004)})):null; if(back) cape3dOrientCraft(world.craft,new THREE.Vector3(back.x,back.y,back.z),new THREE.Vector3(q.x,q.y,q.z),tumble); else cape3dOrientCraft(world.craft,new THREE.Vector3(q.x,q.y,q.z),new THREE.Vector3(nx.x,nx.y,nx.z),tumble); } cape3dSetCompactPlume(world.plume,q.burn,q.progress*12); cape3dFlightCamera(new THREE.Vector3(q.x-310,q.y+210,720),new THREE.Vector3(q.x,q.y,0)); return true; }
  if(snapshot&&snapshot.phase==='reentry') return cape3dUpdateReentryPresentation(snapshot);
  const root=cape3d&&cape3d.root, orbit=root&&root.userData.orbitWorld;
  if(orbit&&orbit.group.visible){ orbit.group.visible=false; root.userData.orbitActive=false; }
  return cape3dUpdateLaunchPresentation(snapshot);
}
/* A rocket flown by hand points anywhere: its own axes, given along the launch, up and to the right. */
function flightPose(rocket,q){ const {X,Y}=q.axes, y=new THREE.Vector3(X[0],X[1],X[2]).normalize(), x=new THREE.Vector3(-Y[0],-Y[1],-Y[2]); x.addScaledVector(y,-x.dot(y)).normalize(); rocket.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,new THREE.Vector3().crossVectors(x,y))); rocket.position.z+=q.side||0; }
/* OV-P3c: a part the air has torn off tumbles away behind the rocket. */
function flightTorn(root,rocket,q){
  const lost=q.trajectory&&q.trajectory.lost, was=rocket.userData.torn||(rocket.userData.torn={}), now=q.t||0;
  for(const e of lost||[]) if(e.t<=now&&!was[e.j]){ was[e.j]=true; let part=null; rocket.traverse(o=>{ if(o.userData&&o.userData.outAt===e.j) part=o; }); if(!part) continue; if(now-e.t>4){ part.visible=false; continue; }
    rocket.updateMatrixWorld(true); const box=new THREE.Box3().setFromObject(part), at=box.getCenter(new THREE.Vector3()), side=rocket.worldToLocal(at.clone()).setY(0).normalize(), pivot=new THREE.Group(); root.add(pivot); pivot.position.copy(at); pivot.updateMatrixWorld(true); pivot.attach(part); pivot.userData={t:e.t,from:at.sub(rocket.position),out:side.applyQuaternion(rocket.quaternion),spin:1.5+e.j%3}; (root.userData.torn=root.userData.torn||[]).push(pivot); }
  const T=root.userData.torn; if(!T) return; const back=new THREE.Vector3(0,-1,0).applyQuaternion(rocket.quaternion); root.userData.torn=T.filter(p=>{ const u=p.userData, s=now-u.t; if(s>6||s<0){ root.remove(p); return false; } p.position.copy(rocket.position).add(u.from).addScaledVector(back,Math.min(1,s)*s*26).addScaledVector(u.out,s*9); p.rotation.set(s*u.spin*2.1,s*u.spin,s*u.spin*3.3); return true; });
}
function cape3dUpdateLaunchPresentation(snapshot){
  if(!cape3d||!cape3d.root||!cape3d.root.userData.launchActive) return false;
  const root=cape3d.root;
  if(snapshot&&snapshot.vehicle&&!cape3dRocketMatchesVehicle(root.userData.launchRocket,snapshot) && !cape3dInstallFlightVehicle(snapshot)) return false;
  const rocket=root.userData.launchRocket, fx=root.userData.launchEffects, base=root.userData.launchBase, q=cape3dLaunchProfile(snapshot), failure=root.userData.launchFailure; if(!rocket||!fx||!base) return false;
  const ascentVisual=fallBlend(cape3dPhysicalAscentBlend(q.altitude),q);
  rocket.position.copy(base); rocket.position.x+=q.offsetX||0; rocket.position.y+=q.altitude; if(q.axes) flightPose(rocket,q); else rocket.rotation.set(0,0,q.pitch||0); root.userData.launchSpace=ascentVisual.skySpace; root.userData.launchVisual=ascentVisual;
  if(snapshot&&snapshot.effects) root.userData.flightNight=!!snapshot.effects.night;
  if(!q.failed) flightTorn(root,rocket,q);
  // What has come off so far, and where it is: separation.js.
  sepUpdate(root,rocket,q,base,!!(snapshot&&(snapshot.effects&&snapshot.effects.recovering||snapshot.vehicle&&snapshot.vehicle.kit)),reducedMotion()?0:(typeof performance!=='undefined'?performance.now():Date.now())/1000,e=>{ // the flame moves up to the next stage
    const next=rocket.userData.stageGroups[e.index+1]; if(next) fx.group.position.y=next.baseY+(rocket.userData.nozzleY||0); });
  if(q.failed){ if(failure&&!failure.active) cape3dStartFailure(failure,rocket,snapshot&&snapshot.effects&&snapshot.effects.crewEscaped); rocket.visible=false; fx.group.visible=false; if(failure) cape3dUpdateFailure(failure,q.failureProgress); }
  else { rocket.visible=!(q.phase==='suborbital'&&(q.trajectory?q.after>.06:q.progress>=.999)); if(failure&&failure.active) cape3dResetFailure(failure); fx.group.visible=rocket.visible&&q.plume>0.01; }
  cape3dTickSepPuffs(root,q.t);
  cape3dUpdateGroundSmoke(root.userData.groundSmoke,q.phase,q.progress,(snapshot&&snapshot.effects&&snapshot.effects.ignition)||0);
  if(q.trajectory) root.userData.launchSplash.group.visible=false; else cape3dUpdateSplash(root.userData.launchSplash,q,base);
  const wallS=(typeof performance!=='undefined'?performance.now():Date.now())/1000, ignitionLevel=(snapshot&&snapshot.effects&&snapshot.effects.ignition)||0;
  // Start-up is ragged until mainstage; on the pad the visible thrust follows the flicker, not a clean ramp.
  const plumeLevel=q.phase==='pad'?cape3dIgnitionFlicker(q.plume,wallS):q.plume;
  const liveEngine=cape3dLiveEngine(rocket.userData.stageGroups,rocket), plume=cape3dPlumeProfile(plumeLevel,q.vacuum,liveEngine,false);
  const plumeClock=reducedMotion()?0:wallS, gfx=cape3dGraphicsTier(gfxQualityPref()), cineCam=cape3dCinematicCamera();
  plume.smokeMult=Math.max(plume.smokeMult,cape3dBoosterFlames(rocket,q,plumeLevel,plumeClock,gfx)); // the strap-ons smoke too
  cape3dApplyLaunchPlume(fx,plume,q.t==null?q.progress*12:q.t);
  if(fx.shaderPlume) fx.shaderPlume.group.visible=gfx.shaderPlume;
  if(fx.shaderPlume&&gfx.shaderPlume){
    // Halo dims to let the shader body read; the relight adds a brief over-bright bloom at upper-stage light.
    fx.envelope.children.forEach(sp=>{ sp.material.opacity*=.5; }); fx.flare.material.opacity=Math.min(1,fx.flare.material.opacity*(1+(q.relight||0)*1.5));
    const liveStages=(rocket.userData.stageGroups||[]).filter(sg=>sg.kind==='stage'&&sg.group.parent===rocket).sort((a,b)=>a.baseY-b.baseY), lowest=liveStages[0];
    cape3dApplyShaderPlume(fx.shaderPlume,plume,plumeClock,{radius:lowest?lowest.radius:6,cluster:lowest&&lowest.engines>1,length:Math.max(70,(rocket.userData.totalHeight||80)*.95)});
  }
  plumeLaunch(root,rocket,fx,q,plumeLevel,plumeClock,gfx);
  const reach=cape3dPlumeLightReach(!!root.userData.flightNight); fx.glow.distance=reach.distance;
  fx.glow.intensity=(q.phase==='pad'?plumeLevel*2.2:q.light)*(1-q.vacuum*.36)*(1+(q.relight||0)*.8)*reach.intensity;
  const cine=root.userData.cinematic||(root.userData.cinematic={trail:cape3dSmokeTrail(root),decks:cape3dCloudDecks(root,base)});
  { const hb=rocket.userData.hotBells||[], sgs=rocket.userData.stageGroups||[], now=wallS, dtH=Math.min(.25,Math.max(0,now-(rocket.userData.heatWall||now))); rocket.userData.heatWall=now;
    const live=sgs.filter(sg=>sg.kind==='stage'&&sg.group.parent===rocket).sort((a,b)=>a.baseY-b.baseY)[0];
    hb.forEach((m,i)=>{ if(!m) return; const sg=sgs[i], burning=live&&sg===live?plumeLevel:0; const target=q.failed?0:burning*(i>0?1:.4);
      m.userData.heat=cape3dNozzleHeatStep(m.userData.heat,target,dtH); m.emissiveIntensity=m.userData.heat*(i>0?1.1:.8); }); }
  // Transonic condensation collar, riding the upper body where the shoulder shock sits.
  if(!rocket.userData.vapor){ try{ rocket.userData.vapor=cape3dVaporCone(); rocket.add(rocket.userData.vapor); }catch(e){ rocket.userData.vapor=null; } }
  const vapor=rocket.userData.vapor, vaporA=(q.failed||!gfx.vapor)?0:cape3dVaporStrength(q.mach,q.altitudeKm);
  if(vapor){ vapor.visible=vaporA>.01&&rocket.visible; if(vapor.visible){ const spanV=cape3dLiveStageSpan(rocket.userData.stageGroups,rocket), topStage=(rocket.userData.stageGroups||[]).filter(sg=>sg.group.parent===rocket).slice(-1)[0], rv=(topStage&&topStage.radius)||5; vapor.position.y=spanV.baseY+(spanV.topY-spanV.baseY)*.86; vapor.scale.set(rv*3.4,rv*4.5,rv*3.4); vapor.material.uniforms.uOpacity.value=vaporA*.55; vapor.material.uniforms.uTime.value=plumeClock*3; } }
  cine.vapor=vapor;
  // Heat shimmer down the exhaust axis (High/Ultra), billboarded around the rocket axis toward the camera.
  if(gfx.pixelRatio>1&&!fx.shimmer&&fx.shimmer!==false){ try{ fx.shimmer=cape3dHeatShimmer()||false; if(fx.shimmer){ fx.shimmer.mesh.rotation.z=Math.PI; fx.group.add(fx.shimmer.mesh); } }catch(e){ fx.shimmer=false; } }
  if(fx.shimmer){ const sh=fx.shimmer, k=(gfx.pixelRatio>1&&sh.ok&&!q.failed)?cape3dShimmerStrength(q.altitude,plumeLevel,q.vacuum):0; sh.mesh.visible=k>.02&&fx.group.visible;
    if(sh.mesh.visible){ const liveS=(rocket.userData.stageGroups||[]).filter(sg=>sg.kind==='stage'&&sg.group.parent===rocket).sort((a,b)=>a.baseY-b.baseY)[0], w=((liveS&&liveS.radius)||6)*5.5, L=Math.max(60,(rocket.userData.totalHeight||80)*1.1);
      sh.mesh.scale.set(w,L,1); fx.group.updateMatrixWorld(true); const cl=fx.group.worldToLocal(cape3d.camera.position.clone()); sh.mesh.rotation.set(0,Math.atan2(cl.x,cl.z),Math.PI);
      sh.mesh.material.uniforms.uStrength.value=k; sh.mesh.material.uniforms.uTime.value=plumeClock; } }
  fx.smoke.children.forEach((p,i)=>{ const smokeStrength=q.smoke*plume.smokeMult, size=p.userData.size||16; p.visible=smokeStrength>.012; p.material.opacity=smokeStrength*(.07+.12*(1-i/fx.smoke.children.length)); p.scale.setScalar(size*(.35+smokeStrength*(.55+i*.045)+q.vacuum*i*.025)); p.position.x=(i%3-1)*(12+q.progress*42); p.position.z=((i*7)%3-1)*(10+q.progress*30); });
  // After a separation the remaining stack's lowest point is no longer the group origin (stage 0's
  // baseY=0) — that stage has left. Find the lowest still-attached stage group so the camera frames
  // the ACTUAL remaining vehicle and the flame sits at its real base, instead of aiming at the empty
  // space the dropped stage vacated (which read as "no rocket, just a plume floating at the pad-side").
  const live=cape3dLiveStageSpan(rocket.userData.stageGroups, rocket), camMode=cape3dEffectiveCameraMode(cape3dCameraMode(),ascentVisual.capeOpacity), director=camMode==='stable'?cape3dStableCameraProfile(q):(camMode==='close'?cape3dCloseCameraProfile(q):cape3dLaunchCameraProfile(q));
  let target;
  if(q.failed&&failure) target=failure.origin.clone().add(new THREE.Vector3(0,55,0));
  else{
    rocket.updateMatrixWorld(true);
    target=rocket.localToWorld(new THREE.Vector3(0,q.splashProgress>0?24:cape3dLiveStageTargetY(live,director.targetLift),0));
  }
  if(fallDown(q)&&q.after>0) target=new THREE.Vector3(rocket.position.x,base.y+8+34*Math.min(1,q.after/1.2),rocket.position.z); /* OV-E8: on the splash, not under the sea */
  const world=root.userData.ascentWorld, blend=ascentVisual;
  if(world){
    // The Earth no longer tracks the rocket. Crucially, the globe remains visible even while
    // its texture is decoding: use the material's dark-blue fallback first, then attach the
    // photo map once ready. The old "hide Earth until texture" guard left only the atmosphere
    // shell on screen, which read as an opaque pale haze.
    if(world.earthBaseQuaternion){ world.earth.quaternion.copy(world.earthBaseQuaternion); world.earth.rotateOnWorldAxis(world.earthUp,(q.t||0)*.000012); }
    /* The rocket flies on a level line, so the Earth stays below it and rolls by the distance flown. */
    const roll=(q.downrangeKm||0)*1000/world.radius; world.earth.position.x=world.atmosphere.position.x=world.center.x+(q.offsetX||0); world.earth.rotateOnWorldAxis(world.rollAxis||(world.rollAxis=new THREE.Vector3(0,0,1)),roll);
    const space=blend.earthOpacity, em=world.earth.material;
    if(em.userData&&em.userData.isFlightEarth&&!world.earthWarm&&space<=.001){ const u=em.userData.earthDetail; cape3dSyncEarthMaterial(em,gfx); const ts=[u.uDay.value,u.uNight.value,u.uClouds.value,u.uOcean.value].filter(Boolean); if(ts.length&&ts.every(cape3dTexReady)){ try{ ts.forEach(t=>cape3d.renderer.initTexture(t)); }catch(e){} world.earthWarm=true; } }
    if(world.earthWarm&&space<=.001&&em.userData.weather) em.userData.weather.step(cape3d.renderer); /* a new sky is made while the rocket is still low, not as the globe comes into sight */
    if(em.userData&&em.userData.isFlightEarth){ if(space>.001) cape3dSyncEarthMaterial(em,gfx); const su=cape3dFlightSunDir(!!root.userData.flightNight,cape3d.sunAz); em.userData.earthDetail.uSun.value.set(su.x*Math.cos(roll)-su.y*Math.sin(roll),su.x*Math.sin(roll)+su.y*Math.cos(roll),su.z); /* so night comes and goes as it rounds the Earth */ em.userData.earthDetail.uOpacity.value=1; /* solid from the start: the ground above it does the fading, so nothing dark shows between them */ em.userData.earthDetail.uCloudShift.value=(q.t||0)*2e-6; }
    else { const texReady=!!(world.earthMap&&world.earthMap.image); if(texReady&&!world.textureApplied){ em.map=world.earthMap; em.color.setHex(0xd2dde6); em.needsUpdate=true; world.textureApplied=true; } }
    const ed=em.userData&&em.userData.earthDetail; if(ed){ ed.uDetail.value=1-Math.max(0,Math.min(1,(q.altitude/1000-250)/1200)); ed.uTime.value=(q.t||0); }
    world.group.visible=space>0.0015; /* by now the ground is drawn after the globe */ world.earth.material.opacity=space; world.earth.material.depthWrite=space>.995; world.atmosphere.material.opacity=blend.atmosphere*(world.atmosphere.material.isShaderMaterial?.032:.026); world.stars.material.opacity=0; /* stars now live in the sky dome, always at infinity */ world.puffs.forEach(p=>p.visible=false);
    cape3dApplySiteOpacity(root.userData.siteObjects,blend.capeOpacity);
  }
  fallUpdate(root,rocket,q,base,plumeClock);
  cape3dUpdateSmokeTrail(cine.trail,q.trajectory,q,base,{visibility:blend.capeOpacity*(1-blend.earthOpacity*.6),night:!!root.userData.flightNight,smokeMult:plume.smokeMult,radius:6,count:gfx.trail}); plumeTrail(root,cine.trail,q,gfx,base,{visibility:blend.capeOpacity*(1-blend.earthOpacity*.6)});
  if(cine.decks){ const deckA=root.userData.flightNight?.18:1, fade=gfx.cloudDecks?blend.capeOpacity:0; cine.decks.group.visible=fade>.01; cine.decks.sprites.forEach(sp=>{ sp.material.opacity=sp.userData.baseOpacity*deckA*fade; }); }
  const desiredFar=cape3dFlightCameraFar(q.altitude); if(Math.abs(cape3d.camera.far-desiredFar)>1){ cape3d.camera.far=desiredFar; cape3d.camera.updateProjectionMatrix(); }
  // User-steerable chase: a base follow distance orbited by the player's drag/zoom offsets
  // (cape3d.launchCam). FIXED 2026-07-20: the previous formula scaled linearly with q.altitude in
  // RAW METRES (150+altitudeM*.05) — at a realistic ~300 km insertion that's 15,000+ units, far
  // beyond what the .35-3.2 zoom range could claw back, leaving the camera stranded no matter how
  // far the player zoomed in. Now grows with sqrt(altitude in KM), which stays close through the
  // low-altitude climb (where most of the visual interest — staging, the pad falling away — is)
  // and only grows gently at orbital altitudes, capped so it can never run away.
  const lc=cape3d.launchCam||(cape3d.launchCam=cape3dDefaultLaunchCam()), siteFrame=camMode==='cinematic'&&!fallDown(q)?cape3dAscentSiteFraming(q.altitude):{mix:0,targetSiteWeight:0,distanceFloor:0}, closeUp=Math.min(1,Math.max(0,(lc.distMul-.2)/.6)), /* zoomed in: the rocket alone, not the rocket and its pad */ siteTarget=new THREE.Vector3(base.x,base.y+24,base.z), cameraTarget=target.clone().lerp(siteTarget,siteFrame.targetSiteWeight*closeUp);
  const lock=flightLock; let wantEl=fallHigh(cape3dLaunchHorizonElevation(q.altitude,director.el),q); if(lock){ if(lock.az==null) Object.assign(lock,{az:director.az,el:wantEl,dist:director.distMul}); wantEl=lock.el; } /* locked: the director does not turn it either */
  const settle=q.coast?Math.min(1,snapshot.coastT/20):0, chaseDist=cape3dLaunchChaseDist(q.altitude)*(lock?lock.dist:director.distMul)*(1-.55*settle*settle*(3-2*settle))*fallNear(q), /* in orbit the camera closes in on what is left of the rocket */ girth=cape3dLiveGirth(rocket), baseDist=Math.max(girth*2.4+5,Math.max(chaseDist,siteFrame.distanceFloor*closeUp)*lc.distMul), az=(lock?lock.az:director.az)+lc.azOff, el=Math.min(1.5,wantEl+lc.elOff), ce=Math.cos(el), lowRise=(fallDown(q)?4:70)*Math.max(0,1-Math.min(1,q.altitude/12000))*Math.min(1,lc.distMul);
  const eye=new THREE.Vector3(cameraTarget.x+baseDist*ce*Math.sin(az), cameraTarget.y+lowRise+baseDist*Math.sin(el), cameraTarget.z+baseDist*ce*Math.cos(az));
  if(cape3d.flightFill){
    cape3d.flightFill.position.copy(eye); cape3d.flightFill.target.position.copy(target); cape3d.flightFill.target.updateMatrixWorld();
    cape3d.flightFill.intensity=root.userData.flightNight?1.18:.82;
  }
  // Shake scales with the chase distance so it reads the same at every zoom; smooth multi-sine, not random jitter.
  const shake=(camMode==='cinematic'||camMode==='close')?cape3dLaunchShake(q,ignitionLevel,reducedMotion()):(camMode==='ground'?.25*cape3dLaunchShake(q,ignitionLevel,reducedMotion()):0);
  if(shake>0){ const k=shake*baseDist*.0042, w=wallS; eye.x+=k*(Math.sin(w*37.1)+.6*Math.sin(w*71.3+1.1)); eye.y+=k*(Math.sin(w*43.7+2.0)+.5*Math.sin(w*89.9)); eye.z+=k*.6*Math.sin(w*29.3+.7); cameraTarget.y+=k*.5*Math.sin(w*53.9+.3); }
  // Ground tracker: a fixed range camera with a long lens, aimed at the vehicle; otherwise the normal lens.
  const cam=cape3d.camera; if(cape3d.baseFov==null) cape3d.baseFov=cam.fov;
  if(camMode==='ground'){
    const station=new THREE.Vector3(base.x-2400,base.y+28,base.z+2600), dist=station.distanceTo(target), fov=Math.max(.3,Math.min(50,cape3dGroundTrackerFov(dist,rocket.userData.totalHeight||80)*lc.distMul));
    if(Math.abs(cam.fov-fov)>.01){ cam.fov=fov; cam.updateProjectionMatrix(); }
    cape3dFlightCamera(station,target); cape3dApplyFlightNear(rocket,q.altitude); plumeFace(root); return true;
  }
  if(Math.abs(cam.fov-cape3d.baseFov)>.01){ cam.fov=cape3d.baseFov; cam.updateProjectionMatrix(); }
  cape3dFlightCamera(eye,cameraTarget); cape3dApplyFlightNear(rocket,q.altitude,(baseDist-girth*1.3)*.5); plumeFace(root); return true;
}
function cape3dExitLaunchPresentation(){
  if(!cape3d||!cape3d.root) return false; cape3dRestoreNear(); const root=cape3d.root, rocket=root.userData.launchRocket, fx=root.userData.launchEffects;
  if(rocket&&root.userData.launchBase){ cape3dResetStaging(rocket); if(rocket.userData.boosterGroup) rocket.userData.boosterGroup.children.forEach(b=>{ if(b.userData.flame) b.userData.flame.group.visible=false; }); rocket.position.copy(root.userData.launchBase); rocket.rotation.set(0,0,0); rocket.visible=true; } if(fx){ fx.group.visible=false; fx.glow.intensity=0; fx.group.position.y=rocket?(rocket.userData.nozzleY||-10):-10; } plumeQuiet(root); if(root.userData.groundSmoke) root.userData.groundSmoke.group.visible=false; if(root.userData.launchSplash) root.userData.launchSplash.group.visible=false; cape3dResetFailure(root.userData.launchFailure); root.userData.launchSpace=0;
  fallHide(root); for(const d of (root.userData.stageDebris||[])) root.remove(d.obj); root.userData.stageDebris=[]; cape3dHideCinematic(root);
  const world=root.userData.ascentWorld; if(world){ world.group.visible=false; world.puffs.forEach(p=>p.visible=false); } cape3dApplySiteOpacity(root.userData.siteObjects,1); root.userData.launchActive=false; root.userData.launchVisual=null; if(cape3d.flightFill) cape3d.flightFill.intensity=0;
  cape3d.camera.far=100000; if(cape3d.baseFov!=null) cape3d.camera.fov=cape3d.baseFov; cape3d.camera.updateProjectionMatrix(); cape3d.cam=cape3dDefaultCam(); cape3dApplyCamera(); attachCape3DInput(); return true;
}
function cape3dExitFlightPresentation(){
  if(!cape3d||!cape3d.root) return false;
  const root=cape3d.root, orbit=root.userData.orbitWorld, reentry=root.userData.reentryWorld, transfer=root.userData.transferWorld; if(orbit) orbit.group.visible=false; if(reentry) reentry.group.visible=false; if(transfer) transfer.group.visible=false; root.userData.orbitActive=false; root.userData.reentryActive=false; root.userData.reentryProgress=0;
  return cape3dExitLaunchPresentation();
}
function buildCape3DScene(scene){
  const root=new THREE.Group(); root.name='cape3d_root'; scene.add(root);
  const landscape=cape3dLandscapeLayout(), coastX=landscape.coastX;
  const groundTx=cape3dTexture('ground',1,1), pavementTx=cape3dTexture('pavement',8,8), concreteTx=cape3dConcreteTexture(5,5);
  const materials={
    road:new THREE.MeshStandardMaterial({color:0x344047,map:pavementTx,roughness:.93}), crawlerway:new THREE.MeshStandardMaterial({color:0x596163,map:pavementTx,roughness:.86}), concrete:new THREE.MeshStandardMaterial({color:0xc8c0af,map:concreteTx,roughness:.91}), metal:cape3dMaterial(0x6d8792,.55,.6), tank:cape3dMaterial(0xe6eff4,.32,.35), dark:cape3dMaterial(0x18242c,.8,.25), building:cape3dMaterial(0x3d6680,.74,.35), vab:cape3dMaterial(0x315b7c,.7,.4), control:cape3dMaterial(0x0f304d,.63,.45), glass:new THREE.MeshStandardMaterial({color:0x84c8ed,emissive:0x0d2534,roughness:.22,metalness:.15}), dish:new THREE.MeshStandardMaterial({color:0xd5dde2,roughness:.38,metalness:.35,side:THREE.DoubleSide}), dome:cape3dMaterial(0x2b536c,.4,.5),
    roof:cape3dMaterial(0x56646f,.86,.2), apron:new THREE.MeshStandardMaterial({color:0x9a9f9f,map:concreteTx,roughness:.92}), accent:new THREE.MeshStandardMaterial({color:0x0c2c3c,emissive:0x4cc9f0,emissiveIntensity:.3,roughness:.5}), facades:[],
    detail:{trim:cape3dMaterial(0x8c979e,.7,.35), plinth:new THREE.MeshStandardMaterial({color:0xb9b4a8,map:concreteTx,roughness:.9}), hvac:cape3dMaterial(0xa7afb3,.6,.45), fan:cape3dMaterial(0x23292d,.5,.4), door:cape3dMaterial(0x2b3236,.8,.3), steel:cape3dMaterial(0x9aa4aa,.45,.7), white:cape3dMaterial(0xe9edef,.45,.2), red:cape3dMaterial(0xb3312b,.6,.1), blue:cape3dMaterial(0x1f4f8a,.6,.1), asphalt:new THREE.MeshStandardMaterial({color:0x2d3236,map:pavementTx,roughness:.95}), stripe:cape3dMaterial(0xe7e6df,.8,0), fence:cape3dMaterial(0x7d878c,.6,.6), skylight:new THREE.MeshStandardMaterial({color:0x9fc4d6,roughness:.15,metalness:.3}), scorch:cape3dMaterial(0x2a2724,1,0)},
  };
  if(capeKitReady()){ materials.kit=capeKitMaterials(); root.userData.kit=materials.kit; root.userData.kitMaterials=materials; }
  const pad=capeFacilityDescriptors().find(d=>d.key==='pad'), roadZ=capeWorldPoint(0,ISO_AV).z;
  const regionA=cape3dRegionTexture(coastX,roadZ,{width:CAPE3D_REGION.width,depth:CAPE3D_REGION.depth,fine:false}), regionB=cape3dRegionTexture(coastX,roadZ,{width:CAPE3D_REGION.nearWidth,depth:CAPE3D_REGION.nearDepth,fine:true});
  const roads=cape3dRoads(materials); root.add(roads); root.userData.life=new THREE.Group(); root.userData.life.name='cape3d_life'; root.add(root.userData.life);
  const site=root.userData.site={materials,coastX,roads,origin:pad?{x:pad.position.x-pad.footprint.x*.18,z:pad.position.z}:null,groundTx,regionA,regionB};
  root.userData.windowMaterial=materials.glass; root.userData.facadeMaterials=materials.facades; root.userData.accentMaterial=materials.accent; root.userData.groundTx=groundTx;
  const descriptors=cape3dSetOut(root,site); root.userData.growthKey=capeGrowthKey();
  root.userData.clouds=cape3dClouds(root); root.userData.practicalLights=[...cape3dPracticalLights(root,descriptors,!!materials.kit),...cape3dStreetLights(root,materials)];
  if(pad){ const rocket=cape3dVehicleMesh(capeVehicleOf(capeReadyRocket())); rocket.position.set(pad.position.x-pad.footprint.x*.18,cape3dLaunchBaseY(rocket),pad.position.z); root.add(rocket); root.userData.launchPad=pad; root.userData.launchRocket=rocket; rocket.visible=!!capeScene().onPad; root.userData.launchBase=rocket.position.clone(); root.userData.launchEffects=cape3dLaunchEffects(rocket); root.userData.groundSmoke=cape3dGroundSmoke(root,rocket.position); root.userData.launchSplash=cape3dSplashEffects(root); root.userData.launchFailure=cape3dFailureEffects(root,rocket,root.userData.launchEffects); root.userData.ascentWorld=cape3dAscentWorld(root,pad,root.userData.launchBase); root.userData.orbitWorld=cape3dOrbitWorld(root); root.userData.transferWorld=cape3dTransferWorld(root); root.userData.reentryWorld=cape3dReentryWorld(root); root.userData.sepPuffs=cape3dSepPuffPool(root); root.userData.cloudShells=[root.userData.ascentWorld,root.userData.orbitWorld].map(w=>w&&w.cloudShell).filter(Boolean); capeKitFitPad(root,rocket.userData.vehicleSpec); cape3dSyncLife(root); }
  return root;
}
/* Ground, buildings, planting and tank farm. Runs again, on the same materials, whenever the company builds something. */
function cape3dSetOut(root,site){
  const {materials,coastX,roads,origin,groundTx,regionA,regionB}=site;
  // Site plan first: the terrain is graded flat under everything it lists.
  const descriptors=syncCape3DFromState(), growth=cape3dGrowthDescriptors(), plan=cape3dSitePlan(descriptors.concat(growth),coastX);
  const terrain=cape3dTerrain(root,plan,coastX,origin,{groundTx,regionA,regionB});
  root.userData.terrainUniforms=terrain.material.userData.terrainUniforms; root.userData.terrainMaterial=terrain.material; root.userData.sitePlan=plan;
  const facilities=new THREE.Group(); facilities.name='cape3d_facilities'; root.add(facilities);
  descriptors.forEach(d=>facilities.add(cape3dFacilityGroup(d,materials))); const vegetation=cape3dVegetation(root,materials,plan,coastX), extras=cape3dSiteExtras(root,plan,materials,coastX);
  // One continuous surface (land, beach, lagoon and sea) fades with the rest of the site during ascent.
  const tankFarm=cape3dTankFarm(root,plan,materials,descriptors);
  if(materials.kit){ const heads=[]; root.traverse(o=>{ if(o.userData.dishHeads&&o!==root) heads.push(...o.userData.dishHeads); }); root.userData.dishHeads=heads; if(tankFarm) capeKitSteam(root,tankFarm.userData.steam); }
  root.userData.siteObjects=[terrain,roads,facilities,vegetation,extras]; root.userData.siteObjects.push(root.userData.life); if(tankFarm) root.userData.siteObjects.push(tankFarm);
  // State-driven growth: extra pads use the full pad model, halls their own; operations buildings get simple massing plus detail.
  try{
    growth.forEach(d=>{
      if(d.type==='pad'||d.type==='hall'){ facilities.add(cape3dFacilityGroup(d,materials)); return; }
      const o=new THREE.Group(); o.position.set(d.position.x,0,d.position.z); cape3dBox(o,82,46,82,materials.dark,0,23,0); cape3dCylinder(o,4,5,new THREE.MeshStandardMaterial({color:d.color,emissive:d.color,emissiveIntensity:.35}),0,49,0); cape3dFacilityDetail(o,d,materials); facilities.add(o);
    });
  }catch(e){}
  return descriptors;
}
function syncCape3DFromState(){
  const descriptors=capeFacilityDescriptors();
  if(cape3d) cape3d.descriptors=descriptors;
  return descriptors;
}
function mountCape3D(hostId, hotspotHostId){
  if(!cape3d || !cape3d.renderer) return false;
  const host=$(hostId||'ccSceneHost'); if(!host) return false;
  if(host.classList) host.classList.add('cape3d-host');
  if(host.parentElement&&host.parentElement.classList) host.parentElement.classList.add('cape3d-zoom');
  if(cape3d.renderer.domElement.parentNode!==host) host.appendChild(cape3d.renderer.domElement);
  cape3d.mountId=hostId||'ccSceneHost'; cape3dSetHotspotHost(hotspotHostId); cape3dProjectHotspots();
  observeCape3DHost(host);
  return true;
}
// Layout pass (2026-11-14): the Cape renders at its host's real size wherever it's mounted (Command Center
// full-bleed, pop-out, full-screen flight), and follows that host when rails collapse or the window resizes.
// Same pattern as the Solar Map (map3dResizeObserver / scheduleMap3DResize).
let cape3dResizeObserver=null, cape3dResizeRAF=0;
function resizeCape3DToHost(){
  if(!cape3d) return false;
  const host=$(cape3d.mountId); if(!host) return false;
  const w=Math.round(host.clientWidth||0), h=Math.round(host.clientHeight||0);
  if(w<2||h<2) return false;
  resizeCape3D(w,h); cape3dProjectHotspots();
  try{ if(cape3d.paused&&!cape3d.opening) renderCape3DFrame(); }catch(e){}
  return true;
}
function scheduleCape3DResize(){
  if(cape3dResizeRAF) cancelAnimationFrame(cape3dResizeRAF);
  cape3dResizeRAF=requestAnimationFrame(()=>{ cape3dResizeRAF=0; resizeCape3DToHost(); });
}
function observeCape3DHost(host){
  if(typeof ResizeObserver!=='function' || !host) return;
  if(!cape3dResizeObserver) cape3dResizeObserver=new ResizeObserver(()=>scheduleCape3DResize());
  try{ cape3dResizeObserver.disconnect(); cape3dResizeObserver.observe(host); }catch(e){}
}
function resizeCape3D(width,height){
  if(!cape3d) return false;
  const w=Math.max(1,width||CAPE_W), h=Math.max(1,height||CAPE_H);
  cape3d.camera.aspect=w/h; cape3d.camera.updateProjectionMatrix(); cape3d.renderer.setSize(w,h,false);
  return true;
}
// Open on a bright morning rather than the dimmest dawn frame (also the frame reduced-motion holds).
const CAPE3D_SKY_START_SEC=44;
// During a launch the flight's own day/night flag (decided by the sim) sets the light, not wherever the
// Cape's ambient 240 s loop happens to be: a day flight flies in clear mid-morning, a night flight in full
// night with the plume as the key light. Outside a launch the ambient clock runs as before.
const FLIGHT_DAY_SKY_FRAC=.19, FLIGHT_NIGHT_SKY_FRAC=.75;
function cape3dFlightSkyClock(t,launchActive,night){ return launchActive?SKY_CYCLE_SEC*(night?FLIGHT_NIGHT_SKY_FRAC:FLIGHT_DAY_SKY_FRAC):t; }
// Plume light: at night the exhaust is what lights the pad, smoke column and vehicle, so it reaches much
// further; in daylight the sun dominates and the same light would read as a flat orange wash.
function cape3dPlumeLightReach(night){ return night?{intensity:3.2,distance:1600}:{intensity:1,distance:360}; }
function cape3dTick(){
  if(!cape3d||cape3d.paused) return;
  // Gate 6 F6: t drives only ambient decoration below (sky/sun sweep, water ripple, cloud
  // drift) -- never launchActive/reentryP/orbitActive or vehicle position, which live in
  // root.userData and are set elsewhere from real game/flight state. Freezing this local
  // accumulator under reduced motion therefore cannot suppress any outcome or telemetry.
  const realNow=Date.now();
  if(reducedMotion()){
    if(cape3d._motionT==null) cape3d._motionT=CAPE3D_SKY_START_SEC+(realNow-cape3d.startedAt)/1000;
    cape3d._motionLast=realNow;
  } else {
    if(cape3d._motionT==null) cape3d._motionT=CAPE3D_SKY_START_SEC+(realNow-cape3d.startedAt)/1000;
    cape3d._motionT+=(realNow-(cape3d._motionLast||realNow))/1000;
    cape3d._motionLast=realNow;
  }
  const t=cape3d._motionT;
  const root=cape3d.root, launchActive=!!(root&&root.userData.launchActive), atmo=skyAtmosphere(cape3dFlightSkyClock(t,launchActive||!!(root&&root.userData.reentryActive),root&&root.userData.flightNight)), c=atmo.mid.split(',').map(Number), reentryP=root&&root.userData.reentryActive?(root.userData.reentryProgress||0):null, spaceMix=Math.max(0,Math.min(1,((root&&root.userData.orbitActive)?1:(root&&root.userData.launchSpace)||0)));
  const cb=atmo.bot.split(',').map(Number), ct=atmo.top.split(',').map(Number), sky=new THREE.Color((c[0]+cb[0])/510,(c[1]+cb[1])/510,(c[2]+cb[2])/510), space=new THREE.Color(0x020914); cape3d.scene.background.copy(sky).lerp(space,spaceMix); if(cape3d.scene.fog){ cape3d.scene.fog.color.copy(cape3d.scene.background); cape3d.scene.fog.density=(root&&root.userData.orbitActive)||reentryP!=null?0:(launchActive&&root.userData.launchVisual?root.userData.launchVisual.fogDensity:CAPE3D_HAZE); }
  if(reentryP!=null){ const reentrySky=Math.max(0,Math.min(1,(60-(root.userData.reentryAltKm||0))/50)); /* black until there is air */ cape3d.scene.background.copy(space).lerp(new THREE.Color(0x315d77),reentrySky*.72); if(cape3d.scene.fog){ cape3d.scene.fog.color.copy(cape3d.scene.background); cape3d.scene.fog.density=.000025+reentrySky*.00007; } }
  const sunA=Math.max(.03,atmo.sunA), az=(atmo.sunX-.5)*Math.PI*1.6, alt=(.15+(1-atmo.sunY)*.75)*Math.PI*.5;
  cape3d.sun.position.set(800*Math.cos(alt)*Math.cos(az),800*Math.sin(alt),800*Math.cos(alt)*Math.sin(az)); cape3d.sunAz=az;
  if(cape3d.sky){ const dome=cape3d.sky, u=dome.material.uniforms, fade=reentryP!=null?0:1-spaceMix; dome.visible=fade>.01;
    if(dome.visible){ dome.position.copy(cape3d.camera.position); dome.scale.setScalar(Math.max(1000,cape3d.camera.far*.5)); u.fade.value=fade; u.space.value.copy(space); u.top.value.setRGB(ct[0]/255,ct[1]/255,ct[2]/255); u.mid.value.setRGB(c[0]/255,c[1]/255,c[2]/255); u.bot.value.copy(sky); u.sunDir.value.copy(cape3d.sun.position).normalize(); const sc=atmo.sunC.split(',').map(Number); u.sunCol.value.setRGB(sc[0]/255,sc[1]/255,sc[2]/255); u.sunA.value=atmo.sunA; } }
  // The daylight Cape needs a powerful key light; the textured Earth does not. Fade that
  // exposure as we leave the site so bright terrain lighting cannot clip the globe to white.
  cape3d.sun.intensity=(.08+sunA*3.0)*(1-spaceMix*.72); cape3d.hemi.intensity=(.16+sunA*.42)*(1-spaceMix*.36);
  if(launchActive){ cape3d.sun.intensity=Math.max(root.userData.flightNight ? 0.32 : 0.48,cape3d.sun.intensity); cape3d.hemi.intensity=Math.max(root.userData.flightNight ? 0.18 : 0.24,cape3d.hemi.intensity); }
  else if(cape3d.flightFill) cape3d.flightFill.intensity=0;
  // Cinematic sky: altitude-driven scattering dome during the launch presentation only; terrain fog
  // takes the dome's horizon colour so the ground melts into the same air instead of a flat colour.
  if((launchActive&&root.userData.launchVisual)||reentryP!=null){
    try{ if(!cape3d.skyDome) cape3d.skyDome=cape3dLaunchSkyDome(cape3d.scene); }catch(e){ cape3d.skyDome=null; }
    const rk=root.userData.launchRocket, base=root.userData.launchBase, altKm=reentryP!=null?(root.userData.reentryAltKm||0):(rk&&base?Math.max(0,rk.position.y-base.y)/1000:0), sp=cape3dSkyProfile(altKm,!!root.userData.flightNight);
    // Hand-off from the Cape's time-of-day dome (cape3d.sky): on the pad the launch sky wears the Cape's
    // current colours, then becomes the altitude-driven scattering profile by ~5 km — no pop at liftoff.
    { const w=Math.max(0,Math.min(1,(altKm-.3)/4.7)), e=w*w*(3-2*w), capeTop=[ct[0]/255,ct[1]/255,ct[2]/255], capeBot=[sky.r,sky.g,sky.b];
      sp.zenith=capeTop.map((v,k)=>v+(sp.zenith[k]-v)*e); sp.horizon=capeBot.map((v,k)=>v+(sp.horizon[k]-v)*e); sp.glow*=e; }
    if(cape3d.skyDome&&cape3d.sky) cape3d.sky.visible=false;
    if(cape3d.skyDome){ const fs=cape3dFlightSunDir(!!root.userData.flightNight,az); cape3dUpdateSkyDome(cape3d.skyDome,cape3d.camera,sp,new THREE.Vector3(fs.x,fs.y,fs.z)); if(cape3d.scene.fog) cape3d.scene.fog.color.setRGB(sp.horizon[0],sp.horizon[1],sp.horizon[2]); }
  } else if(cape3d.skyDome) cape3d.skyDome.visible=false;
  const night=Math.max(0,1-sunA); { const now=realNow/1000, dt=Math.min(1,Math.max(0,now-(cape3d._kitLast||now))); cape3d._kitLast=now; capeKitTick(root,t,night,sunA,launchActive,dt,reducedMotion()); }
  if(cape3d.root&&cape3d.root.userData.practicalLights) cape3d.root.userData.practicalLights.forEach(l=>{ l.light.intensity=((l.day===undefined?.04:l.day)+night*3.1)*(l.boost||1); l.fixture.material.emissiveIntensity=.08+night*2.6; });
  if(cape3d.root&&cape3d.root.userData.facadeMaterials){ const glowI=.01+Math.pow(night,2.4)*1.5; cape3d.root.userData.facadeMaterials.forEach(m=>{ m.emissiveIntensity=glowI; }); }
  if(cape3d.root&&cape3d.root.userData.accentMaterial) cape3d.root.userData.accentMaterial.emissiveIntensity=.22+night*1.5;
  if(cape3d.root&&cape3d.root.userData.windowMaterial) cape3d.root.userData.windowMaterial.emissiveIntensity=.08+night*2.25;
  const tu=cape3d.root&&cape3d.root.userData.terrainUniforms; if(tu){ tu.uTime.value=t; if(cape3d.scene.fog) tu.uHazeCol.value.copy(cape3d.scene.fog.color); if(!tu.uGroundReady.value&&cape3dTexReady(cape3d.root.userData.groundTx)) tu.uGroundReady.value=1; }
  const clouds=cape3d.root&&cape3d.root.userData.clouds, cloudFade=(root&&(root.userData.orbitActive||root.userData.reentryActive))?0:(launchActive&&root.userData.launchVisual?root.userData.launchVisual.cloudOpacity:1); /* the orbit/reentry worlds share the origin with the Cape's decor clouds */ if(clouds){ const F=CAPE3D_CLOUD_FIELD; clouds.forEach((cloud,i)=>{ const u=cloud.userData; cloud.position.x=F.x0+((((u.baseX-F.x0+t*(u.speed||.32))%F.w)+F.w)%F.w); cloud.material.opacity=(u.baseOpacity!=null?u.baseOpacity:.14+(i%3)*.06)*(.38+sunA*.62)*cloudFade; }); }
  capeLookTick(); cape3dProjectHotspots();
}
function renderCape3DFrame(){ if(cape3d){ cape3dTick(); cape3dSyncFxLights(cape3d); cape3d.renderer.render(cape3d.scene,cape3d.camera); } }
function cape3dLoop(){ if(!cape3d||cape3d.paused) return; renderCape3DFrame(); cape3d.raf=requestAnimationFrame(cape3dLoop); }
function startCape3D(hostId,width,height){
  if(!cape3dAvailable()) return false;
  try{
    if(cape3d){ mountCape3D(hostId); resizeCape3D(width,height); return true; }
    // Three may finish loading after the normal view has already created its Phaser fallback.
    // Destroy that canvas before mounting so it cannot occupy the visible host above the WebGL canvas.
    if(capeGame){ try{ capeGame.destroy(true); }catch(e){} capeGame=null; }
    const quality=cape3dFlightQualityProfile(), renderer=new THREE.WebGLRenderer({antialias:true});
    if('outputColorSpace' in renderer) renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min((typeof window!=='undefined'&&window.devicePixelRatio)||1,cape3dGraphicsTier(gfxQualityPref()).pixelRatio));
    const scene=new THREE.Scene(); scene.background=new THREE.Color(0x07101a); scene.fog=new THREE.FogExp2(0x07101a,CAPE3D_HAZE);
    const camera=new THREE.PerspectiveCamera(40,1,1,100000);
    camera.position.set(-850,650,1150); camera.lookAt(420,0,250);
    renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap;
    const sun=new THREE.DirectionalLight(0xffefcf,1.8); sun.castShadow=true; sun.shadow.mapSize.set(quality.shadowMap,quality.shadowMap); sun.shadow.camera.left=-950; sun.shadow.camera.right=950; sun.shadow.camera.top=950; sun.shadow.camera.bottom=-950; scene.add(sun);
    const hemi=new THREE.HemisphereLight(0x93cbed,0x14231a,.45); scene.add(hemi);
    // Camera-side directional fill keeps the actual vehicle readable through pitch changes and at
    // Earth-scale altitude. The earlier low-power PointLight fell off as distance² and contributed
    // almost nothing by staging, leaving a present upper stack indistinguishable from black space.
    const flightFill=new THREE.DirectionalLight(0xcbe8ff,0); scene.add(flightFill); scene.add(flightFill.target);
    const root=buildCape3DScene(scene), sky=cape3dSkyDome(scene); try{ if(root.userData.kit) capeKitEnvironment(renderer,root); }catch(e){}
    cape3d={renderer,scene,camera,sun,hemi,flightFill,root,sky,quality,descriptors:syncCape3DFromState(),mountId:hostId||'ccSceneHost',paused:false,startedAt:Date.now(),raf:0,cam:cape3dDefaultCam(),raycaster:new THREE.Raycaster(),inputAttached:false,fxBank:cape3dFxBank(scene)};
    renderer.domElement.style.position='absolute'; renderer.domElement.style.inset='0'; renderer.domElement.style.width='100%'; renderer.domElement.style.height='100%'; renderer.domElement.style.display='block';
    cape3dApplyCamera(); mountCape3D(hostId); resizeCape3D(width,height); attachCape3DInput();
    /* first look: build the programs in the background, then draw. A flight that starts meanwhile draws at once. */
    const mine=cape3d; mine.paused=true; mine.opening=true; cape3dOpeningNote(mine,true); cape3dKeepPrograms(mine); cape3dShareSolid(scene); cape3dTick(); gpuCompile(renderer,scene,camera,30000).then(()=>{ cape3dOpeningNote(mine,false); if(cape3d!==mine) return; if(mine.opening){ mine.opening=false; resumeCape3D(); } cape3dWarm(mine); });
    return true;
  }catch(e){ disposeCape3D(); return false; }
}
function pauseCape3D(){ if(cape3d){ cape3d.opening=false; cape3d.paused=true; if(cape3d.raf) cancelAnimationFrame(cape3d.raf); cape3d.raf=0; } }
function resumeCape3D(){ if(cape3d&&cape3d.paused&&!cape3d.opening){ cape3dOpeningNote(cape3d,false); cape3d.paused=false; renderCape3DFrame(); cape3d.raf=requestAnimationFrame(cape3dLoop); } }
function disposeCape3D(){
  if(!cape3d) return;
  try{ if(cape3d.raf) cancelAnimationFrame(cape3d.raf); detachCape3DInput(); cape3d.renderer.dispose(); const d=cape3d.renderer.domElement; if(d&&d.parentNode) d.parentNode.removeChild(d); }catch(e){}
  cape3d=null;
}
let CapeScene=null, capeGame=null;
function defineCapeScene(){
  if(CapeScene || !phaserOK()) return;
  CapeScene=class extends Phaser.Scene {
    constructor(){ super('cape'); }
    create(){
      const W=CAPE_W, H=CAPE_H;
      this.tex = this.textures.exists('capeTex') ? this.textures.get('capeTex') : this.textures.createCanvas('capeTex',W,H);
      this.add.image(0,0,'capeTex').setOrigin(0,0);
      ccPhaserSmoke=true;   // baked pad smoke replaced by emitters
      ccPhaserDetail=true;  // baked stars+clouds replaced by Phaser sky layers
      this._clock={}; // Gate 6 F6: own ambient clock, independent of the canvas-fallback loops
      try{ this.buildDetail(W,H); }catch(e){ console.warn('cape detail failed (base scene still renders):',e); }
    }
    // generate a texture once from a Graphics draw callback
    mkTex(key,draw,w,h){ if(this.textures.exists(key)) return; const g=this.make.graphics({x:0,y:0,add:false}); draw(g); g.generateTexture(key,w,h); g.destroy(); }
    buildDetail(W,H){
      // The iso drawCape paints sky/stars/sun/ground/buildings; Phaser adds pad smoke + a living camera.
      this.mkTex('smokeDot',g=>{g.fillStyle(0xffffff,1);g.fillCircle(16,16,16);},32,32);
      let pad; try{ pad=isoLayout().pad; }catch(e){}
      const px=pad?pad.sx-ISO_TW*0.35:W*0.5, py=pad?pad.sy:H*0.6;
      this.padSmoke=this.add.particles(px, py, 'smokeDot', { speedY:{min:-26,max:-58}, speedX:{min:-12,max:12}, scale:{start:0.18,end:0.9}, alpha:{start:0.30,end:0}, lifespan:2600, frequency:90, tint:0xc9d2dc });
      // (no camera breathe — CSS zoom/pan is the interaction now, and breathe would desync the hotspots)
    }
    update(time,delta){
      // Gate 6 F6: pad smoke is the one continuous Phaser-native effect layered over drawCape's
      // canvas art (which is frozen separately via ambientClockT below); toggle it the same way
      // plume/smoke emitters are toggled (this._plumeOn convention).
      const wantSmoke=!reducedMotion();
      if(this.padSmoke && wantSmoke!==this._smokeWanted){
        this._smokeWanted=wantSmoke;
        try{ if(wantSmoke) this.padSmoke.start(); else this.padSmoke.stop(); }catch(e){}
      }
      if(this.tex&&this.tex.canvas){ try{ drawCape(this.tex.canvas, ambientClockT(this._clock)); this.tex.refresh(); }catch(e){} }
    }
  };
}
function startCapeGame(){
  if(!phaserOK()){ return false; }
  defineCapeScene();
  if(capeGame){ resumeCapeGame(); return true; }
  if(!$('ccSceneHost')) return false;
  try{
    capeGame=new Phaser.Game({
      type:Phaser.AUTO, parent:'ccSceneHost', width:CAPE_W, height:CAPE_H,
      backgroundColor:'#05070d', banner:false, audio:{noAudio:true},
      scale:{mode:Phaser.Scale.NONE}, scene:[CapeScene]
    });
    // mirror the old .ccscene canvas sizing (CSS scales the fixed 900x420 canvas)
    const cv=capeGame.canvas; if(cv){ cv.style.width='100%'; cv.style.height='auto'; cv.style.display='block'; cv.style.borderRadius='8px'; }
  }catch(e){ capeGame=null; return false; }
  return true;
}
// CSS-transform zoom/pan over the Cape scene — moves the canvas AND the hotspot overlay
// together (so labels stay aligned), like the solar map's camera. Start slightly wider than
// native scale so the command center reads as a whole place rather than a close-up.
const CAPE_DEFAULT_ZOOM=0.86, CAPE_MIN_ZOOM=0.72, CAPE_MAX_ZOOM=3;
let capeZoom=CAPE_DEFAULT_ZOOM, capePanX=0, capePanY=0;
function applyCapeZoom(){ const z=$('ccZoom'); if(!z) return;
  // The 3D Cape has its own orbit camera. If the 2D scene was built first (Three loads async from the CDN) and the
  // 3D renderer later mounted into the same host, this CSS zoom must not shrink/offset the WebGL canvas.
  if(z.classList&&z.classList.contains('cape3d-zoom')){ z.style.transform=''; return; }
  z.style.transform=`translate(${capePanX}px,${capePanY}px) scale(${capeZoom})`; }
function capeClampPan(w,h){
  // At zoom-out scales the spare space is on the right/bottom rather than the left/top.
  // Keeping both cases bounded makes dragging useful at the overview default as well as
  // during a close inspection, without ever exposing more than the available margin.
  const clamp=(p,size)=>{ const edge=size*(1-capeZoom); return edge<0?Math.min(0,Math.max(edge,p)):Math.min(edge,Math.max(0,p)); };
  capePanX=clamp(capePanX,w); capePanY=clamp(capePanY,h);
}
function resetCapeZoom(w,h){
  capeZoom=CAPE_DEFAULT_ZOOM;
  // Centre a zoomed-out view; at 1× this naturally produces the old (0,0) reset.
  capePanX=w*(1-capeZoom)/2; capePanY=h*(1-capeZoom)/2;
  capeClampPan(w,h); applyCapeZoom();
}
function initCapeZoom(){
  const wrap=$('ccSceneWrap'); if(!wrap||wrap._zoomInit) return; wrap._zoomInit=true; wrap.style.cursor='grab';
  const rect=()=>wrap.getBoundingClientRect();
  const compactTouch=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia('(max-width: 1100px)').matches;
  let down=false, drag=false, pointerId=null, pointerIsCompactTouch=false, lx=0, ly=0, sx=0, sy=0, moved=0;
  const is3d=()=>{ const z=$('ccZoom'); return !!(z&&z.classList&&z.classList.contains('cape3d-zoom')); }; // 3D Cape owns input once mounted
  wrap.addEventListener('wheel',e=>{ if(is3d()) return; e.preventDefault(); const r=wrap.getBoundingClientRect(); const cx=e.clientX-r.left, cy=e.clientY-r.top, z0=capeZoom;
    capeZoom=Math.min(CAPE_MAX_ZOOM,Math.max(CAPE_MIN_ZOOM, capeZoom*(e.deltaY<0?1.12:0.89)));
    capePanX=cx-(cx-capePanX)*(capeZoom/z0); capePanY=cy-(cy-capePanY)*(capeZoom/z0);
    capeClampPan(r.width,r.height); applyCapeZoom(); },{passive:false});
  // Begin tracking every primary pointer, including at the overview zoom. Pointer capture only
  // begins after the motion threshold, preserving normal clicks on launch/building hotspots.
  wrap.addEventListener('pointerdown',e=>{ if(e.button!==undefined&&e.button!==0) return;
    if(is3d()) return;
    down=true; drag=false; pointerId=e.pointerId; pointerIsCompactTouch=e.pointerType==='touch'&&compactTouch(); moved=0; lx=sx=e.clientX; ly=sy=e.clientY; });
  wrap.addEventListener('pointermove',e=>{ if(!down||e.pointerId!==pointerId) return;
    const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY;
    moved=Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy);
    if(!drag){
      if(moved<5) return;
      // On the stacked/touch layout, let vertical swipes remain page scrolls. A clear
      // horizontal intent still starts the Cape pan, while desktop keeps free 2-D drag.
      if(pointerIsCompactTouch&&Math.abs(e.clientY-sy)>=Math.abs(e.clientX-sx)) return;
      drag=true; wrap.style.cursor='grabbing'; try{wrap.setPointerCapture(pointerId);}catch(_){}
    }
    const r=rect(); capePanX+=dx; capePanY+=dy; capeClampPan(r.width,r.height); applyCapeZoom(); });
  const end=e=>{ if(!down||(e&&e.pointerId!==pointerId)) return; try{wrap.releasePointerCapture(pointerId);}catch(_){} down=false; drag=false; pointerId=null; pointerIsCompactTouch=false; wrap.style.cursor='grab'; };
  wrap.addEventListener('pointerup',end); wrap.addEventListener('pointercancel',end);
  wrap.addEventListener('click',e=>{ if(moved>=5){ e.stopPropagation(); e.preventDefault(); moved=0; } }, true); // swallow click-through after a drag
  wrap.addEventListener('dblclick',()=>{ if(is3d()) return; const r=rect(); resetCapeZoom(r.width,r.height); });
  const r=rect(); resetCapeZoom(r.width,r.height);
}
// Transient liftoff lead-in on the iso Cape view: the pad rocket rises with a plume while the
// camera zooms in and pans to chase it, then we hand off into the unchanged playMission overlay.
// Click anywhere on the scene to skip straight to the ascent. The player's manual capeZoom/pan is
// saved on entry and restored on exit so their camera control is never left clobbered.
const LIFTOFF_DUR=2400; // ms — a short transition, not a cutscene (iso CC-scene liftoff — retired for launches, Slice A; kept defined for potential reuse)
const LIFTOFF_SEED_P=0.12; // (unused by launches as of Slice A — see PAD_PHASE_MS)
// Slice A: the pad phase now plays INSIDE the flight overlay, ahead of the ascent — one continuous
// container instead of a cut from the Cape popout into the overlay. HOLD_FRAC is the fraction of
// PAD_PHASE_MS spent on a silent countdown hold before the ignition ramp begins.
const PAD_PHASE_MS=2300;
const PAD_HOLD_FRAC=0.70;
// Slice B: a deferred (≥DEFER_CRUISE_DAYS) interplanetary departure ends the launch-day session with a
// "cruise begins / ETA" outro card played on the overlay's own canvas (spec.mode:'depart', the mirror of
// 'arrive'). This is how long that card plays before it settles and holds for the player to dismiss.
const DEPART_CARD_MS=4200;
// #73 Slice 3: a successful "fly it yourself" module delivery (spec.dock) ends its flight overlay with a
// rendezvous + soft-dock spectacle card — the terminal beat after the ascent + orbit/cislunar cruise. This
// is how long the module's approach-and-dock plays before it settles and holds for the player to dismiss.
const DOCK_CARD_MS=4600;
function playLiftoff(spec, next){
  if(!animEnabled){ next(); return; }
  if(state.tab!=='command'){ state.tab='command'; render(); } // auto-switch so the liftoff is actually on screen
  let pad=null; try{ pad=isoLayout().pad; }catch(e){}
  const wrap=(typeof document!=='undefined')?document.getElementById('ccSceneWrap'):null; // Phaser path only (fallback has no zoom wrapper)
  const clickTarget=wrap||(typeof document!=='undefined'?document.getElementById('ccCenter'):null);
  if(!pad){ next(); return; } // no iso scene to animate on — go straight to the ascent
  openCCPopout(); // every animated launch shows the liftoff via the pop-out view (idempotent: no-ops if already open)
  let svNormal=null, svPop=null; // lazily snapshot only the surface we actually drive, so the idle camera is never touched
  const rx=pad.sx-ISO_TW*0.35, ry0=pad.sy+2;
  const RISE=Math.max(150, ry0*0.85); // rise far enough that the rocket clears most of the frame
  _liftoff={start:ccNow(), dur:LIFTOFF_DUR, rise:0, intensity:0};
  let done=false;
  const finishSeq=()=>{
    if(done) return; done=true;
    // Seed the ascent at the altitude the pad rise had actually reached (eased progress, same curve as the
    // rise below) so a natural handoff OR a mid-animation skip both cut in with the rocket already airborne.
    const u=_liftoff?Math.min(1,(ccNow()-_liftoff.start)/_liftoff.dur):0;
    const seedP=(u*u)*LIFTOFF_SEED_P;
    if(_liftoffRAF){ cancelAnimationFrame(_liftoffRAF); _liftoffRAF=0; }
    _liftoff=null;
    if(svNormal){ capeZoom=svNormal.z; capePanX=svNormal.px; capePanY=svNormal.py; applyCapeZoom(); } // restore whichever manual camera we drove (hidden under the ascent overlay)
    if(svPop){ ccPop.z=svPop.z; ccPop.x=svPop.x; ccPop.y=svPop.y; }
    closeCCPopout(); // hand off to the ascent overlay — instant close is fine, the overlay covers the whole screen
    if(clickTarget) clickTarget.removeEventListener('click', onSkip, true);
    detachPopSkip();
    next(seedP);
  };
  const onSkip=(e)=>{ if(e){ e.stopPropagation(); e.preventDefault(); } finishSeq(); };
  if(clickTarget) clickTarget.addEventListener('click', onSkip, true);
  // Also allow skip from the CC pop-out (its own stage), if it's open now or opens mid-sequence. Use
  // pointerdown/up with a 5px threshold (mirroring initCanvasPopZoom) so a genuine tap skips but a
  // drag-to-pan release does not. The listener follows the live #ccPopStage, re-syncing each tick so it
  // attaches/detaches cleanly as the pop-out toggles, and never throws if the node is gone.
  let popSkipEl=null, pdX=0, pdY=0, pdDown=false;
  const onPopDown=(e)=>{ pdDown=true; pdX=e.clientX; pdY=e.clientY; };
  const onPopUp=(e)=>{ if(!pdDown) return; pdDown=false;
    if(Math.abs(e.clientX-pdX)+Math.abs(e.clientY-pdY)<6){ if(e) e.stopPropagation(); finishSeq(); } };
  const detachPopSkip=()=>{ if(popSkipEl){ popSkipEl.removeEventListener('pointerdown',onPopDown); popSkipEl.removeEventListener('pointerup',onPopUp); popSkipEl=null; } };
  const syncPopSkip=()=>{
    const st=(ccPopoutOpen&&typeof document!=='undefined')?document.getElementById('ccPopStage'):null;
    if(st&&popSkipEl!==st){ detachPopSkip(); st.addEventListener('pointerdown',onPopDown); st.addEventListener('pointerup',onPopUp); popSkipEl=st; }
    else if(!st&&popSkipEl){ detachPopSkip(); }
  };
  syncPopSkip();
  const step=()=>{
    if(done) return;
    syncPopSkip();
    const u=Math.min(1,(ccNow()-_liftoff.start)/_liftoff.dur);
    const e=u*u;                                    // easeInQuad — slow start, then accelerating (a rocket lifts from near-zero velocity)
    _liftoff.rise=e*RISE; _liftoff.intensity=Math.min(1,u*3);
    const Z=1+e*1.15;                              // zoom 1 → ~2.15, ramping into the chase on the same accelerating curve
    const fx=rx/CAPE_W, fy=(ry0-_liftoff.rise)/CAPE_H; // rocket's current fraction of the canvas
    if(ccPopoutOpen){
      // Drive the pop-out's CSS-transform camera. Now that #ccPopZoom's transform is measured against the
      // fitted art box (#ccPopFit, size = box), the target math is structurally identical to the normal-view
      // branch below: ccPop.z=Z and pan places the rocket at (0.5, 0.42) of the art box — the letterbox fit is
      // baked into the box size, so no per-blit fit/dw/dh terms survive.
      const box=(typeof document!=='undefined')?ccPopFitBox():null;
      if(box){
        if(!svPop) svPop={z:ccPop.z,x:ccPop.x,y:ccPop.y};
        ccPop.z=Z; ccPop.x=box.w*(0.5-fx*Z); ccPop.y=box.h*(0.42-fy*Z); // rocket → (0.5, 0.42) of the fitted scene
        applyCcPopZoom();
      }
    } else if(wrap){ const r=wrap.getBoundingClientRect();
      if(r.width>0&&r.height>0){
        if(!svNormal) svNormal={z:capeZoom,px:capePanX,py:capePanY};
        capeZoom=Z; capePanX=r.width*(0.5-fx*Z); capePanY=r.height*(0.42-fy*Z); // keep the rocket centred-ish as it climbs
        applyCapeZoom();
      }
    }
    if(u>=1){ finishSeq(); return; }
    _liftoffRAF=requestAnimationFrame(step);
  };
  _liftoffRAF=requestAnimationFrame(step);
}
// E0.5-A: sleep()/wake() (not pause()/resume()) so hidden Phaser scenes stop RENDERING, not
// just updating — pause() leaves the GPU redrawing every frame. isActive() only matches a
// RUNNING scene, so a slept scene is never re-slept; wake() on a running scene is a harmless no-op.
function pauseCapeGame(){ if(capeGame){ try{ if(capeGame.scene.isActive('cape')) capeGame.scene.sleep('cape'); }catch(e){} } }
function resumeCapeGame(){ if(capeGame){ try{ capeGame.scene.wake('cape'); }catch(e){} } }
function renderCommandCenter(){
  if(!$('ccStrip')) return;
  renderCCStrip(); // Phase 4 left summary deck: agency, programs and research
  renderCCSummaryRight(); // Phase 4 right deck: objective, launch readiness and live missions
  // renderCCLeft() now runs unconditionally from render() (slice 4: persistent left rail)
  renderCCCenter();
  renderCCRight();
  renderCCTimeline();
  // renderCCCenter starts the correct renderer (Phaser CapeScene, or the fallback RAF loop)
}
// Compact info strip above the Cape scene — replaced the two stacked execOverview + ccProgress cards
// (~250-350px) with one slim full-width row to reclaim vertical space for #ccCenter. Content: identity
// (company/date/era + folded gov-funding & current-vehicle), key stat chips (reusing the topbar .stat
// pattern), and inline mini progress bars for active R&D / builds / hangar-ready (Fly button preserved).
function renderCCLegacyStrip(){
  const el=$('ccStrip'); if(!el) return;
  const s=commandSummary();
  const supportView=typeof operatingSupportView==='function'?operatingSupportView():null;
  const netCol=s.net>=0?'var(--ok)':'var(--bad)';
  const fam=activeFamily();
  const vehName=(fam&&fam.name)?fam.name:(curMission()?curMission().name:'—');
  const netTitle=`+${fM(s.income)} in · −${fM(s.overhead)} ovh · −${fM(s.payroll)} pay`;
  const chips=`
    <div class="stat" title="${netTitle}"><span class="k">${domDot('economy')}Net</span><span class="v" style="color:${netCol}">${s.net>=0?'+':''}${fM(s.net)}/mo</span></div>
    <div class="stat"><span class="k">${domDot('economy')}Capital</span><span class="v" style="color:${state.money<1.5?'var(--bad)':'var(--ink)'}">${fM(s.capital)}</span></div>
    ${supportView?`<div class="stat" title="Restricted recurring-cost offset; not spendable Capital. Expires in ${supportView.daysLeft} days."><span class="k">${domDot('economy')}Operating support</span><span class="v" style="color:var(--readout)">${fM(supportView.remaining)} / ${fM(supportView.authorized)}</span></div>`:''}
    <div class="stat"><span class="k">${domDot('exploration')}Rep</span><span class="v">${fI(s.rep)}</span></div>
    <div class="stat"><span class="k">${domDot('research')}Science</span><span class="v" style="color:var(--dom-research)">${s.science}</span></div>
    <div class="stat"><span class="k">${domDot('crew')}Staff</span><span class="v">${(state.staff||[]).length}</span></div>
    <div class="stat"><span class="k">${domDot('engineering')}Flights</span><span class="v">${s.flights}${s.successRate!=null?` · ${s.successRate}%`:''}</span></div>
    <div class="stat"><span class="k">${domDot('warn')}Support</span><span class="v" style="color:${s.moodColor}">${s.support}%</span></div>`;
  const ar=state.activeResearch, rNode=ar&&RESEARCH.find(r=>r.id===ar.id);
  const rPct=(ar&&rNode)?clampA(Math.round(100*(rNode.months-ar.monthsLeft)/Math.max(1,rNode.months)),0,100):0;
  const rRow=(ar&&rNode)
    ? ccStripProg('⚗', rNode.name, fmtTimeLeft(ar.monthsLeft)+' left', rPct, 'var(--dom-research)')
    : `<div class="cc-strip-prow dim">⚗ No active project — <span onclick="setTab('rnd')" style="text-decoration:underline;cursor:pointer">start on the R&amp;D tab</span></div>`;
  const orders=buildQueueList().filter(orderWorking);
  const orderRows=orders.map(o=>ccStripProg('🏗', o.name, fmtTimeLeft(o.monthsLeft)+' left',
     clampA(Math.round(100*(o.monthsTotal-o.monthsLeft)/Math.max(1,o.monthsTotal)),0,100), 'var(--dom-engineering)')).join('');
  const hangar=hangarList();
  const hangarRows=hangar.map(h=>{ const view=readyHullActionView(h);
    if(!view) return `<div class="cc-strip-prow dim">✕ <b>${esc(h.name)}</b> · ${esc(rocketName(h.hullId))} · no job yet: give it one in Production</div>`;
    const q=view.quote, a=view.action;
    return `<div class="cc-strip-prow"><span class="cc-strip-pname">✓ <b>${h.name}</b> · ${esc(rocketName(h.hullId))} · ${fM(q.flightBurn)} + ${fM(q.launchCarry)} reserve</span><button class="btn launch" style="padding:1px 8px;font-size:12px;margin-left:auto" onclick="launchFromHangar('${h.id}','${h.hullId}','${a.id}')" ${actionButtonAttrs(a)}>Fly ▸</button></div>`; }).join('');
  const buildEmpty=(!orders.length&&!hangar.length)?`<div class="cc-strip-prow dim">🏗 Nothing building — commit a launch from the Bench.</div>`:'';
  el.innerHTML=`
    <div class="cc-strip-id">
      <b>${esc(state.company)}</b>
      <span class="dim">${dateStr()} · Era ${s.eraIdx}/${s.eraTotal} · ${s.era}</span>
      <span class="dim" style="font-size:10px">Gov +${fM(s.govFunding)}/mo · ${esc(vehName)}</span>
    </div>
    <div class="cc-strip-stats">${chips}</div>
    <div class="cc-strip-prog">${rRow}${orderRows}${hangarRows}${buildEmpty}</div>`;
}
// Phase 4 left deck. Derived only: the cards reuse commandSummary(), the ambition
// builders and research state, then route to the established Finance, Programs and R&D drills.
function renderCCStrip(){
  const el=$('ccStrip'); if(!el) return;
  const s=commandSummary(), amb=currentAmbition(), prog=ambitionProgress();
  const netCol=s.net>=0?'var(--ok)':'var(--bad)';
  const ar=state.activeResearch, node=ar&&RESEARCH.find(r=>r.id===ar.id);
  const pct=(ar&&node)?clampA(Math.round(100*(node.months-ar.monthsLeft)/Math.max(1,node.months)),0,100):0;
  const result=lastFlightCardHTML(true); /* OV-C2.3: a fresh result leads; the summaries it displaces return when it is dismissed */
  if(result){ el.innerHTML=`<div class="cc-result">${result}</div>${ccSummaryDeckHTML()}`; return; }
  el.innerHTML=`
    <section class="cc-deck-card dombar-economy">
      <div class="cc-deck-head"><div class="cc-panel-h">Venture overview</div><button class="btn ghost cc-deck-link" onclick="setTab('finance')">Finances &rarr;</button></div>
      <div class="cc-deck-metrics">
        ${ccDeckMetric('Capital',fM(s.capital),state.money<1.5?'var(--bad)':'var(--ink)')}
        ${ccDeckMetric('Net',`${s.net>=0?'+':''}${fM(s.net)}/mo`,netCol)}
        ${ccDeckMetric('Support',`${s.support}%`,s.moodColor)}
        ${ccDeckMetric('Reputation',fI(s.rep),'var(--dom-exploration)')}
      </div>
    </section>
    <section class="cc-deck-card dombar-exploration">
      <div class="cc-deck-head"><div class="cc-panel-h">Programs</div><button class="btn ghost cc-deck-link" onclick="openPrograms()">Programs &rarr;</button></div>
      <div class="cc-deck-title">${esc(amb.name)}</div>
      <div class="cc-deck-progress"><span style="width:${prog.pct}%;background:var(--ignite)"></span></div>
      <div class="cc-deck-sub">${prog.done}/${prog.total} ambition milestones &middot; ${prog.pct}% complete</div>
    </section>
    <section class="cc-deck-card dombar-research">
      <div class="cc-deck-head"><div class="cc-panel-h">Tech progress</div><button class="btn ghost cc-deck-link" onclick="setTab('rnd')">R&amp;D &rarr;</button></div>
      ${node?`<div class="cc-deck-title">${esc(node.name)}</div><div class="cc-deck-progress"><span style="width:${pct}%;background:var(--dom-research)"></span></div><div class="cc-deck-sub">Active research &middot; ${fmtTimeLeft(ar.monthsLeft)} remaining</div>`:`<div class="cc-deck-title">No active research</div><div class="cc-deck-sub">Choose the next capability for the program.</div>`}
    </section>
    ${ccSummaryDeckHTML()}`;
}
function ccDeckMetric(label,value,color){
  return `<div class="cc-deck-metric"><span class="k">${label}</span><span class="v" style="color:${color||'var(--ink)'}">${value}</span></div>`;
}
function ccMissionDeckItems(){ return outlinerItems().filter(it=>it.label.indexOf(' en route')!==-1); }
function ccMissionDeckGo(i){ const it=ccMissionDeckItems()[i]; if(it) it.go(); }
// Phase 4 summary deck. The objective/readiness display reuses missionAdvisor(), while active
// flights come from the ETA-sorted unified outliner rather than a parallel mission list. These
// cards live with the agency overview so the Command Center's left deck is one aligned column.
function ccSummaryDeckHTML(){
  const adv=missionAdvisor(), amb=currentAmbition(), prog=ambitionProgress();
  const hangar=hangarList(), orders=buildQueueList().filter(orderWorking).sort((a,b)=>a.monthsLeft-b.monthsLeft);
  const readyView=hangar[0]?readyHullActionView(hangar[0]):null;
  const launch=readyView
    ? {title:hangar[0].missionName||hangar[0].name, sub:`${orderSerial(hangar[0])} ready · ${fM(readyView.quote.flightBurn)} flight + ${fM(readyView.quote.launchCarry)} reserve`, action:`launchFromHangar('${hangar[0].id}','${hangar[0].hullId}','${readyView.action.id}')`, label:'Fly',descriptor:readyView.action}
    : orders[0]
      ? {title:orders[0].name||'Vehicle build', sub:`In build - ${fmtTimeLeft(orders[0].monthsLeft)} remaining`, action:"setTab('production')", label:'Build status'}
      : {title:adv.goal||'No launch queued', sub:adv.ready?'Vehicle can be prepared on the Bench.':(adv.summary||'Choose the next launch objective.'), action:"setTab('bench')", label:'Engineering'};
  const flights=ccMissionDeckItems().slice(0,4);
  const missionRows=flights.length ? flights.map((it,i)=>`<button type="button" class="cc-deck-row" onclick="ccMissionDeckGo(${i})" aria-label="Open active mission: ${esc(it.label)}. ${esc(outlinerEtaText(it.etaDays))} remaining."><span aria-hidden="true">${it.icon}</span><span class="cc-deck-label">${esc(it.label)}</span><span class="num" style="color:${it.color||'var(--readout)'}">${outlinerEtaText(it.etaDays)}</span></button>`).join('')
    : `<div class="cc-deck-sub">No missions en route.</div>`;
  return `
    <section class="cc-deck-card dombar-exploration">
      <div class="cc-deck-head"><div class="cc-panel-h">Next milestone</div><button class="btn ghost cc-deck-link" onclick="openPrograms()">Objectives &rarr;</button></div>
      <div class="cc-deck-title">${esc(adv.goal||amb.name)}</div>
      <div class="cc-deck-sub">${esc(adv.program||amb.name)}</div>
      <div class="cc-deck-progress"><span style="width:${prog.pct}%;background:var(--ignite)"></span></div>
      <div class="cc-deck-sub">${prog.done}/${prog.total} objectives complete &middot; ${prog.pct}%</div>
    </section>
    <section class="cc-deck-card dombar-engineering">
      <div class="cc-deck-head"><div class="cc-panel-h">Next launch</div><button class="btn ${launch.descriptor?'launch':'ghost'} cc-deck-link" onclick="${launch.action}" ${launch.descriptor?actionButtonAttrs(launch.descriptor):''}>${esc(launch.label)}</button></div>
      <div class="cc-deck-title">${esc(launch.title)}</div>
      <div class="cc-deck-sub">${esc(launch.sub)}</div>
      ${adv.reqs.length?`<div class="cc-deck-sub" style="margin-top:6px">${adv.reqs.filter(r=>!r.ok).slice(0,1).map(r=>'Pending: '+esc(r.label)).join('')||'Readiness checks clear'}</div>`:''}
    </section>
    <section class="cc-deck-card cc-active-missions dombar-crew">
      <div class="cc-deck-head"><div class="cc-panel-h">Active missions</div><button class="btn ghost cc-deck-link" onclick="showFlightsModal()">Flight log &rarr;</button></div>
      ${missionRows}
    </section>`;
}
function renderCCSummaryRight(){
  const el=$('ccSummaryRight'); if(el) el.innerHTML='';
}
function ccStripProg(icon,name,eta,pct,col){
  return `<div class="cc-strip-prow"><span class="cc-strip-pname">${icon} <b>${name}</b></span><div class="bar"><div class="fill" style="width:${pct}%;background:${col}"></div></div><span class="dim">${eta}</span></div>`;
}
// LEFT — "what should I do next?"
// ---- Mission Control Advisor body (slice 4) — reused by the persistent right-rail accordion ----
function railMissionHTML(){
  const adv=missionAdvisor();
  const reqRows=adv.reqs.map(r=>`<div class="adv-req"><span class="${r.ok?'adv-ok':'adv-no'}">${r.ok?'✓':'✗'}</span> ${r.label}</div>`).join('');
  const act=nextAction(), actBtns=act?`<button class="btn launch" style="width:100%;margin-top:6px;font-size:12px" onclick="${esc(advisorClick(act))}">▸ ${esc(act.title)}</button>`:'';
  return `<div class="rec-card">
        ${adv.goal?`<div class="lbl">${adv.ready?'cleared for launch':'goal'}</div><div class="ttl">${adv.goal}</div>${adv.program?`<div class="muted" style="font-size:12px">${adv.program}${adv.reward?` · reward ${fM(adv.reward.money)} / +${adv.reward.rep} rep`:''}</div>`:''}`:`<div class="muted" style="font-size:12px">${adv.summary||''}</div>`}
        ${reqRows?`<div class="adv-reqs">${reqRows}</div>`:''}
        ${actBtns}
      </div>`;
}
// ---- Flight plan (slice 4: folded from the retired Planner tab) ----
function railFlightPlanHTML(){
  const fpM=curMission();
  const fpShowPicker = !fpM || plannerShowMissions;
  const fpStepsHTML = fpM ? plannerSteps().map(s=>{
    const icon = s.skip?'<span class="dim">—</span>':(s.done?'<span style="color:var(--ok)">✓</span>':'<span style="color:var(--warn)">○</span>');
    let actBtn='';
    if(s.launch){ const view=s.actionView, a=view&&view.action;
      const onclick=view&&view.kind==='ready'?`launchFromHangar('${view.record.id}','${view.record.hullId}','${a.id}')`:`launch(false,null,'${a&&a.id||''}')`;
      const readyQuote=view&&view.kind==='ready'?` · ${fM(view.quote.flightBurn)} + ${fM(view.quote.launchCarry)} reserve`:'';
      actBtn=`<button class="launch" style="font-size:11px;padding:3px 8px" onclick="${onclick}" ${a?actionButtonAttrs(a):(s.ready?'':'disabled')} title="${s.ready?'':s.detail.replace(/"/g,'')}">${view&&view.kind==='ready'?'■ Fly exact hull':'■ Commit'}${readyQuote}</button>`; }
    else if(s.actLabel){ actBtn=`<button class="btn ghost" style="font-size:11px;padding:3px 7px" onclick="${plannerStepClick(s)}">${s.actLabel}</button>`; }
    return `<div class="obj-item" style="${s.skip?'opacity:.55':''}"><span class="obj-label" style="flex:1">${icon} ${s.title}</span>${actBtn}</div>`;
  }).join('') : '';
  const fpFlyable=MISSIONS.filter(x=>!state.completed[x.id]&&missionFlyable(x));
  const fpPicker = fpShowPicker ? `<div class="cc-panel-h" style="margin:8px 0 3px">${fpM?'Switch mission':'Available missions'}</div>`+(fpFlyable.length
      ? fpFlyable.map(x=>`<div class="obj-item clk" onclick="plannerSetMission('${x.id}')"><span class="obj-label" style="flex:1">${x.name}${x.id===(fpM&&fpM.id)?' <span class="pill active">sel</span>':''}</span><span class="obj-sub">${fM(x.payout)}</span></div>`).join('')
      : `<div class="dim" style="font-size:12px;margin-top:4px">No missions flyable yet — build reputation or research prerequisites.</div>`) : '';
  return `${fpM?`<div class="muted" style="font-size:12px;margin:2px 0 4px">${fpM.name}</div>`:''}${fpStepsHTML}${fpPicker}`;
}
// ---- Objectives checklist (slice 5) ----
function railObjectivesHTML(){
  const amb=currentAmbition(), prog=ambitionProgress();
  const bar=`<div style="height:8px;border-radius:4px;background:var(--bg);overflow:hidden;margin:7px 0 5px"><div style="height:100%;width:${prog.pct}%;background:var(--ok)"></div></div>`;
  const objHTML=objectivesList().map(g=>`
    <div class="cc-panel-h" style="margin:10px 0 3px">${g.title}</div>
    ${g.items.map(it=>`<div class="obj-item ${it.tab?'clk':''}" data-obj-id="${it.missionId||'__'+(it.label.replace(/\W/g,'_'))}"${it.tab?` onclick="${it.missionId?`selectMission('${it.missionId}')`:`setTab('${it.tab}')`}"`:''}>
        <span class="${it.done?'obj-done':'obj-todo'}">${it.done?'☑':'☐'}</span>
        <span class="obj-label">${it.label}</span>${it.sub?`<span class="obj-sub">${it.sub}</span>`:''}
      </div>`).join('')}`).join('');
  return `<div class="muted" style="font-size:12px;margin:0 0 2px">${amb.name}</div>
      ${bar}
      <div style="display:flex;justify-content:space-between;font-size:12px"><span class="dim">ambition ${prog.done}/${prog.total}</span><span class="num">${prog.pct}%</span></div>
      ${objHTML}
      <div style="display:flex;gap:6px;margin-top:10px">
        <button class="btn ghost" style="flex:1;font-size:12px" onclick="openPrograms()">Programs →</button>
      </div>`;
}
// Left rail keeps only the Basic-only focal "what to do next"; the advisor / flight plan / objectives
// now live in the persistent right-rail accordion (renderRailPersistent).
function renderCCLeft(){
  const scene=sceneDef(state.tab);
  const assemblyExpanded=scene && scene.id==='station' ? stationExpanded : scene && scene.id==='base' ? baseExpanded : false;
  const assemblyInSlot=!!(scene && scene.leftSlot==='assemblyPalette' && !assemblyExpanded);
  const workspaceInSlot=!!(scene && scene.leftSlot==='workspaceContext' && scene.workspace);
  const left=$('ccLeft'); if(!left) return;
  const pageOwn=!!(scene && scene.layout==='page'); /* OV-C2.3: department pages lead with their own next step; the checklist stays */
  left.classList.toggle('hidden',assemblyInSlot||workspaceInSlot||pageOwn);
  if(assemblyInSlot||workspaceInSlot||pageOwn){ left.innerHTML=''; return; }
  left.innerHTML=''; /* OV-C2.4: the one recommended action is the Next step card (renderCoach) */
}
// Persistent right-rail accordion: one click drops a section down to preview it; a second click on an
// already-open section navigates to its page (others collapse when a new one opens).
let railOpen=null;
const RAIL_ACC=[
  {key:'mission',    label:'Mission Control',    btn:'raccMission', body:'raccMissionBody', html:railMissionHTML,    nav:()=>setTab('command')},
  {key:'flight',     label:'Design Bench',       btn:'raccFlight',  body:'raccFlightBody',  html:railFlightPlanHTML, nav:()=>setTab('bench')},
  {key:'objectives', label:'Programs',           btn:'raccObj',     body:'raccObjBody',     html:railObjectivesHTML, nav:()=>openPrograms()},
  {key:'contracts',  label:'Contracts',          btn:'raccContracts', body:'raccContractsBody', html:railContractsHTML, nav:()=>setTab('commercial')},
];
let railClickTimer=null;
// Single click toggles a section open/closed (the +/− sign). We delay it briefly so a double-click can
// pre-empt the toggle and navigate to the section's page instead.
function railAccordClick(key){
  clearTimeout(railClickTimer);
  const owner=state;
  railClickTimer=setTimeout(()=>{ railClickTimer=null; if(state!==owner) return; railOpen=(railOpen===key)?null:key; renderRailPersistent(); }, 220);
}
function railAccordDbl(key){
  clearTimeout(railClickTimer); railClickTimer=null;
  const sec=RAIL_ACC.find(s=>s.key===key); if(sec) sec.nav();
}
function renderRailPersistent(){
  for(const s of RAIL_ACC){ const open=railOpen===s.key, btn=$(s.btn), body=$(s.body);
    if(btn) btn.classList.toggle('open', open);
    if(body){ body.classList.toggle('open', open);
      // #31 Slice 3: close objectives section → reset sparkle state
      if(s.key==='objectives'&&!open&&_objSectionOpen){ _prevObjDoneSet.clear(); _objSectionOpen=false; }
      setHTML(body, open ? s.html()+`<div class="dim rail-acc-hint">⇲ Double-click the header to open ${s.label} →</div>` : '');
      // #31 Slice 3: objective sparkle — seed on first open, diff on subsequent renders
      if(s.key==='objectives'&&open){ _applyObjSparkle(body); }
    }
  }
  // live Contracts badge on the persistent header — "N·+$X/mo" of signable opportunity, hidden at zero
  const _cs=contractsRailSummary(), _cb=$('badgeContracts');
  if(_cb){ const show=_cs.count>0; _cb.classList.toggle('hidden', !show);
    if(show){ _cb.textContent=_cs.signableMo>0 ? _cs.count+'·+'+fM(_cs.signableMo) : String(_cs.count);
      const _bb=$('raccContracts'); if(_bb) _bb.title=`${_cs.openMissions} mission contract(s) to fly · ${_cs.signable.length} passive contract(s) signable (+${fM(_cs.signableMo)}/mo). Double-click to open the full drill.`; } }
}
function _applyObjSparkle(body){
  const allItems=objectivesList().flatMap(g=>g.items);
  const nowDoneIds=new Set(allItems.filter(it=>it.done).map(it=>it.missionId||'__'+(it.label.replace(/\W/g,'_'))));
  if(!_objSectionOpen){ _objSectionOpen=true; nowDoneIds.forEach(id=>_prevObjDoneSet.add(id)); return; } // seed, no sparkle
  const newlyDone=[...nowDoneIds].filter(id=>!_prevObjDoneSet.has(id));
  nowDoneIds.forEach(id=>_prevObjDoneSet.add(id));
  newlyDone.forEach(id=>{ const el=body.querySelector(`[data-obj-id="${id}"]`);
    if(el){ el.classList.add('obj-just-done'); el.addEventListener('animationend',()=>el.classList.remove('obj-just-done'),{once:true}); } });
}
// CENTER — the animated Space Center (scene + clickable hotspots, reused verbatim)
// Single source of the Cape hotspot-overlay HTML, shared by the in-page Command Center
// (renderCCCenter) and the pop-out (openCCPopout / ccPopLoop) so the building list can never
// drift between the two views. Reuses ccHotspots()/buildingGlyph() exactly as before; the
// pop-out re-sequences the click (close-then-act) via event delegation, not by altering this HTML.
function ccSpotsHTML(){
  return ccHotspots().map(b=>{
    const planned=b.planned||!b.tab;
    const onclick=(!planned&&b.tab)?` onclick="${b.act||`setTab('${b.tab}')`}"`:''; // slice 5: a building may define a custom act (e.g. the Mission Control contracts drill)
    const style=`left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%`;
    const lx=b.labelDx?` style="transform:translateX(${b.labelDx}px)"`:''; // nudge a label clear of scene art (e.g. the pad rocket)
    const g=planned?null:buildingGlyph(b.key); // live status dot (attention/active/ok/idle)
    const dot=g?`<span class="ccglyph ccglyph-${g.state}"${b.labelDx?` style="transform:translateX(${b.labelDx}px)"`:''} title="${g.label}"></span>`:'';
    const titleTxt=g?`${b.name} — ${g.label}`:`${b.name} — ${b.status}`;
    const label=esc(`${b.name}. ${g?g.label+'. ':''}${b.status}.`);
    const tag=planned?'div':'button';
    const buttonAttrs=planned?'':` type="button" aria-label="${label}"`;
    return `<${tag} class="ccspot${planned?' planned':''}${g&&g.state==='attention'?' cc-attention':''}" data-cape3d-key="${esc(b.key)}" style="${style}"${buttonAttrs}${onclick} title="${esc(titleTxt)}">
      ${b.planned?`<span class="pill lock"${lx}>planned</span>`:''}
      ${dot}
      <span class="nm"${lx}>${esc(b.name)}</span>
      <span class="st"${lx}>${esc(b.status)}</span>
    </${tag}>`;
  }).join('');
}
function renderCCCenter(){
  const spots=ccSpotsHTML();
  if(cape3dAvailable()){
    if(!$('ccSceneHost')){
      $('ccCenter').innerHTML=`<div class="card cc-hero-card">
        <div class="cc-hero-head">
          <div class="cc-panel-h" style="margin:0">Cape Canaveral — click a building to drill in</div>
          <button class="btn ghost" onclick="openWorld()" title="The live world map: every craft, site and planet" style="font-size:12px;padding:3px 9px;margin-right:6px">World map</button><button class="btn ghost" onclick="openCCPopout()" title="Pop out — large 3D view + venture summary (Esc/Enter to close)" style="font-size:12px;padding:3px 9px">⤢ Pop out</button>
        </div>
        <div class="ccscene-wrap" id="ccSceneWrap">
          <div id="ccZoom">
            <div id="ccSceneHost" class="ccscene" style="position:absolute;inset:0;padding:0"></div>
            <div id="ccSpots">${spots}</div>
          </div>
          <div class="cc-zoomhint">drag to orbit · scroll to zoom · double-click reset</div>
        </div>
      </div>`;
    } else {
      const cs=$('ccSpots'); if(cs._ovSpots!==spots){ cs.innerHTML=spots; cs._ovSpots=spots; } /* skip identical rebuilds: each one reset the 3D labels to their 2D spots */
      // Host built earlier by the 2D path (Three wasn't loaded yet): drop its CSS zoom and 2D control hint.
      const z=$('ccZoom'); if(z&&z.style&&z.style.transform) z.style.transform='';
      const hint=document.querySelector&&document.querySelector('#ccSceneWrap .cc-zoomhint');
      if(hint&&hint.textContent!=='drag to orbit · scroll to zoom · double-click reset') hint.textContent='drag to orbit · scroll to zoom · double-click reset';
    }
    const host=$('ccSceneHost'), wrap=$('ccSceneWrap');
    const w=(host&&host.clientWidth)||(wrap&&wrap.clientWidth)||CAPE_W, h=(host&&host.clientHeight)||(wrap&&wrap.clientHeight)||CAPE_H;
    if(startCape3D('ccSceneHost',w,h)){ cape3dRefresh(); capeLookButton(); cape3dSetHotspotHost('ccSpots'); cape3dProjectHotspots(); /* rebuilt spots carry 2D iso positions -- place them before the next paint */ resumeCape3D(); return; }
  }
  if(phaserOK()){
    // persistent Phaser host: build the scaffold once, then only refresh the overlay
    if(!$('ccSceneHost')){
      $('ccCenter').innerHTML=`<div class="card cc-hero-card">
        <div class="cc-hero-head">
          <div class="cc-panel-h" style="margin:0">Cape Canaveral — click a building to drill in</div>
          <button class="btn ghost" onclick="openWorld()" title="The live world map: every craft, site and planet" style="font-size:12px;padding:3px 9px;margin-right:6px">World map</button><button class="btn ghost" onclick="openCCPopout()" title="Pop out — large pan/zoom view + venture summary (Esc/Enter to close)" style="font-size:12px;padding:3px 9px">⤢ Pop out</button>
        </div>
        <div class="ccscene-wrap" id="ccSceneWrap">
          <div id="ccZoom">
            <div id="ccSceneHost" class="ccscene" style="position:absolute;inset:0;padding:0"></div>
            <div id="ccSpots">${spots}</div>
          </div>
          <div class="cc-zoomhint">scroll to zoom · drag to pan · dbl-click reset</div>
        </div>
      </div>`;
      startCapeGame();
      initCapeZoom();
    } else {
      $('ccSpots').innerHTML=spots;
      resumeCapeGame();
    }
    return;
  }
  // fallback (no Phaser): the original 2D canvas + RAF loop
  $('ccCenter').innerHTML=`<div class="card cc-hero-card">
    <div class="cc-hero-head">
      <div class="cc-panel-h" style="margin:0">Cape Canaveral — click a building to drill in</div>
      <button class="btn ghost" onclick="openWorld()" title="The live world map: every craft, site and planet" style="font-size:12px;padding:3px 9px;margin-right:6px">World map</button><button class="btn ghost" onclick="openCCPopout()" title="Pop out — large pan/zoom view + venture summary (Esc/Enter to close)" style="font-size:12px;padding:3px 9px">⤢ Pop out</button>
    </div>
    <div class="ccscene-wrap">
      <canvas id="ccScene" class="ccscene" width="900" height="420"></canvas>
      ${spots}
    </div>
  </div>`;
  startCCScene();
}
// RIGHT — "what's happening right now?" (alerts · this-month · news)
function renderCCRight(){
  // Alerts box removed from the right rail per request — agencyAlerts() still drives advisor/log signals.
  const o=ccOpsSummary();
  const news=ccNews(7);
  const nRows=news.map(l=>`<div class="news-line"><span class="dim">${l.when}</span> <span class="${l.kind}">${tlStrip(l.msg)}</span></div>`).join('') || '<div class="dim" style="font-size:12px">No news yet.</div>';
  // slice 6: rivals mini-leaderboard (top threats) + deep-view modal — the Rivals tab's hub home
  // Tier 2 A2 (2026-08-04): surfaces what was previously modal-only. rivalProjectedYear(r) —
  // rivalFullProjection(r)[0] — is deliberately the FREE figure (see that function's own comment:
  // "the first entry is byte-identical to the number this used to compute... every free player sees
  // the same"); only the REST of the timeline is paid-intel-gated. Reusing that split here for free
  // is correct, not a leak — this mirrors exactly what the Rivals page already shows, just
  // condensed for a 3-row strip instead of a full card per rival.
  const rivalMini=RIVALS.map(r=>({r,score:(state.rivalThreat&&state.rivalThreat[r.id])||0}))
    .sort((a,b)=>b.score-a.score).slice(0,3)
    .map(({r,score})=>{ const tl=rivalThreatLabel(score);
      const pj=rivalProjectedYear(r);
      const projLine = !pj ? '<span class="dim" style="font-size:11px">all goals claimed</span>'
        : `<span class="dim" style="font-size:11px">${esc(pj.goal.name)} → <b>${pj.year}</b>`
          + (pj.year<pj.nominal?` <span style="color:var(--bad)">${pj.nominal-pj.year}y ahead of history</span>`
           : pj.year>pj.nominal?` <span style="color:var(--ok)">${pj.year-pj.nominal}y behind — you're slowing them</span>`:'')
          + '</span>';
      return `<div class="row-item" style="flex-direction:column;align-items:stretch;gap:2px">
        <div style="display:flex;justify-content:space-between;align-items:center"><span>${r.flag} ${r.name}</span><span class="pill" style="color:${tl.col};border-color:${tl.col}">${tl.txt}</span></div>
        ${projLine}
      </div>`; }).join('');
  // Player's own drag on the market — one shared line, not per-rival (rivalCrowdFactor() is global,
  // driven by state.passiveContracts.length, the same figure the Rivals page calls crowdTxt).
  const rivalCrowd=rivalCrowdFactor();
  const rivalCrowdLine = rivalCrowd<1
    ? `<div class="dim" style="font-size:11px;margin-top:4px">Your ${(state.passiveContracts||[]).length} passive contract${(state.passiveContracts||[]).length===1?'':'s'} are crowding the market — rival programs slowed to ×${rivalCrowd.toFixed(2)}</div>`
    : '';
  $('ccRight').innerHTML=`
    <div class="card adv-only">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="cc-panel-h" style="margin:0">Rivals</div>
        <span style="display:flex;gap:5px">
        <button class="btn ghost" style="font-size:11px;padding:3px 8px" onclick="openHistoryRecord()" title="Your century, scored — the timeline of firsts and your legacy grade">📖 Chronicle</button>
        <button class="btn ghost" style="font-size:11px;padding:3px 8px" onclick="setTab('rivals')">Deep view →</button></span>
      </div>
      ${rivalMini}
      ${rivalCrowdLine}
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="cc-panel-h" style="margin:0">This month</div>
        <button class="btn ghost" style="font-size:11px;padding:3px 8px" onclick="setTab('finance')" title="Detailed current/past/future cash flow">💰 Finances</button>
      </div>
      <div class="row-item"><span class="dim">Flights</span><span class="num">${o.flights}</span></div>
      <div class="row-item"><span class="dim">Revenue</span><span class="num" style="color:var(--ok)">+${fM(o.revenue)}</span></div>
      <div class="row-item"><span class="dim">Expenses</span><span class="num" style="color:var(--bad)">−${fM(o.expenses)}</span></div>
      <div class="row-item"><span class="dim">Net</span><span class="num" style="color:${o.net>=0?'var(--ok)':'var(--bad)'}">${o.net>=0?'+':''}${fM(o.net)}</span></div>
    </div>
    ${(()=>{ // Tier 2 A3: era-eligible crises not yet triggered, as a progress readout — "34/40" reads
      // as dramatic irony (every LEO launch loading the gun) instead of an ambush. Empty while a crisis
      // is already active (surfaced elsewhere) or none are era-eligible yet — card omits itself rather
      // than rendering empty chrome.
      const prox=crisisProximity();
      if(!prox.length) return '';
      const rows=prox.map(({c,val,pct})=>{
        const near = pct!=null && pct>=75;
        const readout = pct==null
          ? `<span class="dim" style="font-size:11px">watching political conditions</span>`
          : `<span class="num" style="color:${near?'var(--warn)':'inherit'}">${val}/${c.threshold}</span>`;
        return `<div class="row-item"><span class="dim">${c.icon} ${c.name}</span>${readout}</div>`;
      }).join('');
      return `<div class="card adv-only">
        <div class="cc-panel-h">Horizon</div>
        ${rows}
      </div>`;
    })()}
    <div class="card">
      <div class="cc-panel-h">Space news</div>
      <div class="news-scroll">${nRows}</div>
    </div>`;
}
// BOTTOM — global program timeline (eras + your firsts + rival firsts + now)
function renderCCTimeline(){
  const tl=ccTimeline();
  const eraBands=tl.eras.map((e,i)=>{
    const right=tl.eras[i+1]?tl.eras[i+1].pos:100;
    return `<div class="tl-era" style="left:${e.pos}%;width:${Math.max(0,right-e.pos)}%">${e.name}</div>`;
  }).join('');
  const marks=tl.markers.map(m=>`<div class="tl-mark ${m.who}${m.proj?' proj':''}" style="left:${m.pos}%" title="${m.year} · ${m.who==='you'?'You':'Rival'}${m.proj?' (projected)':''}: ${m.label.replace(/"/g,'')}"></div>`).join('');
  const axisYears=[tl.minYear,1957,1969,1981,2000,tl.maxYear].filter((y,i,a)=>y>=tl.minYear&&y<=tl.maxYear&&a.indexOf(y)===i);
  const axis=axisYears.map(y=>`<span>${y}</span>`).join('');
  $('ccTimeline').innerHTML=`
    <div class="cc-panel-h">Program timeline — <span style="color:var(--ok)">● you</span> · <span style="color:var(--bad)">● rivals</span> · <span style="color:var(--bad)">⇠ projected</span> · <span style="color:var(--ignite)">▮ now (${tl.curYear})</span></div>
    <div class="tl-track">
      ${eraBands}
      ${marks}
      <div class="tl-now" style="left:${tl.curPos}%"></div>
    </div>
    <div class="tl-axis">${axis}</div>`;
}
function applyDifficultyUI(){
  document.body.classList.toggle('hide-eq', !diff().showEquations);
  const ol=$('overheadLabel'); if(ol) ol.textContent=`(−${fM(diff().overhead)}/mo)`;
  applyUiLayer();
}
// #23: progressive UI complexity — independent of difficulty
const UI_LAYERS=['basic','advanced','expert'];
const UI_LAYER_LABEL={basic:'Basic',advanced:'Advanced',expert:'Expert'};
function uiLayer(){ return UI_LAYERS.includes(state.uiLayer)?state.uiLayer:'advanced'; }
function applyUiLayer(){
  const L=uiLayer();
  document.body.classList.toggle('ui-basic', L==='basic');
  document.body.classList.toggle('ui-advanced', L==='advanced');
  document.body.classList.toggle('ui-expert', L==='expert');
  const b=$('uiLayerBtn');
  if(b){
    b.textContent='View: '+UI_LAYER_LABEL[L];
    // Tier 3.1 (2026-08-04): name the current layer AND what the next click does — Tier 0.3 convention
    const next=UI_LAYERS[(UI_LAYERS.indexOf(L)+1)%UI_LAYERS.length];
    b.title=`Interface detail level: ${UI_LAYER_LABEL[L]}. Click to switch to ${UI_LAYER_LABEL[next]}.`+(L==='basic'?' Basic hides tabs you can\'t use yet; Advanced shows every tab.':'');
  }
}
function setUiLayer(L){ if(!UI_LAYERS.includes(L)) return; state.uiLayer=L; render(); }
// Tier 3.1: the header control is a fast CYCLE (basic→advanced→expert→basic), not a replacement for
// renderSettings()'s three explicit buttons — both call the same setUiLayer(), so they can't disagree.
function cycleUiLayer(){ setUiLayer(UI_LAYERS[(UI_LAYERS.indexOf(uiLayer())+1)%UI_LAYERS.length]); }
// #23 Expert-only: per-stage propellant mass fraction (propellant ÷ wet mass)
function massFractionHTML(v){
  if(!v||!Array.isArray(v.sm)||!v.sm.length) return '';
  const rows=v.sm.map((s,i)=>{
    const prop=(state.stages[i]&&state.stages[i].prop)||0, wet=s.dry+prop, mf=wet>0?prop/wet:0;
    return `<div class="leg"><span class="legname">Stage ${i+1}</span><span class="legdv">${mf.toFixed(3)}</span><span class="legdetail">${prop.toFixed(1)}t prop / ${wet.toFixed(1)}t wet · dry ${s.dry.toFixed(1)}t</span></div>`;
  }).join('');
  return `<div class="expert-only"><div class="mission-tag" style="margin-top:12px">Mass fractions (propellant ÷ wet) — Expert</div>
    <div class="legs" style="margin-top:6px">${rows}</div>
    <div class="dim" style="font-size:12px;margin-top:6px">Higher is better — a bigger propellant fraction means a lighter structure for the same Δv (the rocket equation rewards it exponentially).</div></div>`;
}
function setDifficulty(mode){
  if(!guardOrdinaryAction('Difficulty settings')) return false;
  if(!DIFFICULTY[mode] || state.difficulty===mode) return;
  if(mode==='custom' && !state.customDifficulty){
    const cur=diff(); // seed Custom from whatever mode is currently active
    const seed={}; CUSTOM_KNOBS.forEach(k=>seed[k.key]=cur[k.key]); seed.showEquations=cur.showEquations;
    state.customDifficulty=seed;
  }
  state.difficulty=mode;
  log('info',`Difficulty set to ${diffLabel(mode)} mode.`);
  render();
}
function setCustomKnob(key,val){
  if(!guardOrdinaryAction('Difficulty settings')) return false;
  if(!state.customDifficulty) state.customDifficulty=customDefaults();
  val=parseFloat(val); if(isNaN(val)) return;
  state.customDifficulty[key]=val;
  // keep the reliability floor at or below the cap whichever the player drags
  if(key==='relFloor' && val>state.customDifficulty.relCap) state.customDifficulty.relCap=val;
  if(key==='relCap'   && val<state.customDifficulty.relFloor) state.customDifficulty.relFloor=val;
  render();
}
function setCustomEq(on){
  if(!guardOrdinaryAction('Difficulty settings')) return false;
  if(!state.customDifficulty) state.customDifficulty=customDefaults();
  state.customDifficulty.showEquations=!!on;
  render();
}
function diffKnobTable(d){
  return `<div class="diffknobs">
    <span>Starting capital</span><span>${fM(d.startMoney)}</span>
    <span>Monthly overhead</span><span>${fM(d.overhead)}</span>
    <span>Reliability floor / cap</span><span>${(d.relFloor*100)|0}% / ${(d.relCap*100)|0}%</span>
    <span>Reliability bump</span><span>${d.relBonus>0?'+'+((d.relBonus*100)|0)+'%':'—'}</span>
    <span>Mission payouts</span><span>×${(+d.payoutMult).toFixed(2)}</span>
    <span>Build cost</span><span>×${(+d.buildCostMult).toFixed(2)}</span>
    <span>Rocket-equation math</span><span>${d.showEquations?'shown':'under the hood'}</span>
  </div>`;
}
function renderSettings(){
  const cur=state.difficulty;
  const cards=Object.keys(DIFFICULTY).map(k=>{
    const sel=k===cur;
    const d=(k==='custom')?Object.assign({},customDefaults(),state.customDifficulty||{}):DIFFICULTY[k];
    let extra='';
    if(k==='custom' && sel){
      const cd=state.customDifficulty||customDefaults();
      const sliders=CUSTOM_KNOBS.map(kn=>{
        const v=cd[kn.key];
        return `<label class="customrow">
          <span class="cl">${kn.label}</span>
          <input type="range" min="${kn.min}" max="${kn.max}" step="${kn.step}" value="${v}"
                 oninput="setCustomKnob('${kn.key}',this.value)">
          <span class="cv">${kn.fmt(v)}</span>
        </label>`;
      }).join('');
      extra=`<div class="customsliders" onclick="event.stopPropagation()">
        ${sliders}
        <label class="customrow" style="margin-top:4px">
          <span class="cl">Rocket-equation math</span>
          <input type="checkbox" ${cd.showEquations?'checked':''} onchange="setCustomEq(this.checked)">
          <span class="cv">${cd.showEquations?'shown':'hidden'}</span>
        </label>
        <div class="dim" style="font-size:12px;margin-top:8px">Changes apply immediately (starting capital only on a new game).</div>
      </div>`;
    }
    return `<div class="diffcard ${sel?'sel':''} ${k==='custom'?'wide':''}" onclick="setDifficulty('${k}')">
      <div class="tag">${DIFFICULTY[k].tag}${sel?' · active':''}</div>
      <h3>${DIFFICULTY[k].label} mode</h3>
      <p>${DIFFICULTY[k].blurb}</p>
      ${k==='custom'&&sel?extra:diffKnobTable(d)}
    </div>`;
  }).join('');
  const L=uiLayer();
  const layerInfo={basic:'Just the essentials — money, reputation, the active mission, research, success chance, and the recommended next step. Advanced metrics, breakdowns, and equations are hidden.',
    advanced:'The full interface — every metric, subsystem breakdown, and economy stat (the default).',
    expert:'Everything Advanced shows, plus the deepest internals: rocket-equation blocks (even if difficulty would hide them), per-stage mass fractions, subsystem failure percentages, and hidden rival stats.'};
  const layerBtns=UI_LAYERS.map(k=>`<button class="btn ${k===L?'':'ghost'}" style="flex:1" onclick="setUiLayer('${k}')">${UI_LAYER_LABEL[k]}${k===L?' · active':''}</button>`).join('');
  const layerCard=`<div class="card" style="background:var(--panel2);margin-bottom:12px">
    <div class="mission-name" style="font-size:15px">🪟 Interface detail level</div>
    <p class="muted" style="font-size:12px;margin:2px 0 8px">How much the UI shows — independent of difficulty (which controls the economy). Pick the depth that fits you; switch any time.</p>
    <div style="display:flex;gap:8px">${layerBtns}</div>
    <div class="dim" style="font-size:12px;margin-top:8px">${layerInfo[L]}</div>
  </div>`;
  const scaleCard=`<div class="card" style="background:var(--panel2);margin-bottom:12px">
    <div class="mission-name" style="font-size:15px">🔍 UI scale</div>
    <p class="muted" style="font-size:12px;margin:2px 0 8px">Zoom the whole interface (${UI_SCALE_MIN}–${UI_SCALE_MAX}% in ${UI_SCALE_STEP}% steps). Applies instantly; persists on this device, like the theme.</p>
    <label class="customrow">
      <span class="cl">UI scale</span>
      <input type="range" min="${UI_SCALE_MIN}" max="${UI_SCALE_MAX}" step="${UI_SCALE_STEP}" value="${uiScale}"
             oninput="setUiScale(this.value)">
      <span class="cv">${uiScale}%</span>
    </label>
  </div>`;
  $('settingsCard').innerHTML=`<h2>Settings — difficulty &amp; presentation</h2>
    ${layerCard}
    ${scaleCard}
    <p class="muted" style="font-size:12px;margin:-4px 0 6px">The rocket equation is identical in every mode — difficulty only scales the economy, how forgiving hardware reliability is, and how much of the underlying math is exposed. Switching mid-game applies from the next action onward; starting capital only applies to a new game.</p>
    <div class="diffgrid">${cards}</div>
    <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap">
      <button class="btn ghost" onclick="saveGame()">💾 Save</button>
      <button class="btn ghost" onclick="loadGame()">📂 Load</button>
      <button class="btn ghost" onclick="exportSave()">⬇ Export file</button>
      <button class="btn ghost" onclick="importSave()">⬆ Import file</button>
      <button class="btn ghost" onclick="showRestoreRing()">↻ Restore autosave…</button>
      <button class="btn ghost" onclick="showManageSaves()">🗂 Manage saves…</button>
      <button class="btn ghost" onclick="confirmNew()">New Game</button>
    </div>`;
}

// M5: first-stage recovery toggle + economics, shown on the booster once researched
function recoveryStageHTML(m){
  if(!recoveryAvailable()) return '';
  const on=!!state.recovery;
  const old=on&&refitCandidate(m);
  let econ;
  if(!on) econ=`<span class="dim">Flies once. With recovery hardware it comes back and can be refitted.</span>`;
  else if(old){
    const wear=refurbWear(), mult=refurbCostMult(), pen=refurbRelPenalty();
    const wearNote = wear>0
      ? ` · <span style="color:${wear>=REFLY_WEAR_MAX?'var(--warn)':'var(--ink)'}">wear ${wear.toFixed(1)} of ${REFLY_WEAR_MAX} · −${(pen*100).toFixed(1)}% rel${wear>=REFLY_WEAR_MAX?' (build a new one instead)':''}</span>`
      : '';
    econ=`<span style="color:var(--ok)">Your next order refits ${esc(old.serial)}: build ×${mult.toFixed(2)}, a month sooner</span> · <span class="dim">+${fM(BACK_KITS[backBy()].price)} for what brings it back</span>${wearNote}`;
  }
  else econ=`<span style="color:var(--warn)">+${fM(BACK_KITS[backBy()].price)} each flight</span> · <span class="dim">no recovered rocket is free to refit, so the next one is new</span>`;
  return `<div class="flag" style="margin-top:8px;flex-wrap:wrap;${on?'border-color:#2f6b4e':''}">
      <span style="display:flex;align-items:center;gap:8px">
        <button class="btn" style="font-size:12px;padding:4px 10px;${on?'border-color:var(--ok);color:var(--ok)':''}" onclick="toggleRecovery()">${on?'✓ Recovery ON':'Recovery OFF'}</button>
        <b style="color:${on?'var(--ok)':'var(--ink)'}">Reusable first stage</b>
      </span>
      <span style="font-size:12px;margin-top:4px">${econ}</span>
    </div>${on?backCardHTML(m):''}`;
}
// #27: stage role by position in the bottom→top stack (≤3 stages)
function stageRole(i, n){ if(i===0) return n>1?'1st stage · booster':'single stage'; if(i===n-1) return 'upper stage'; return 'core stage'; }
function renderStages(){
  const box=$('stages'); box.innerHTML=''; const curM=curMission();
  const n=state.stages.length;
  const cv=computeVehicle();
  // thrust per stage (kN) → relative bar scale across the stack
  const thrusts=state.stages.map(s=>{ const e=ENGINES[s.eng]; return e?e.thrustVac*s.count:0; });
  const maxThrust=Math.max(1, ...thrusts);
  state.stages.forEach((st,i)=>{
    const sm=stageMasses(st,i);
    const eng=ENGINES[st.eng]||{};
    const collapsed=!!collapsedStages[i];
    const opts=Object.values(ENGINES).filter(e=>state.unlocked[e.id] && !e.transferOnly)
      .map(e=>`<option value="${e.id}" ${e.id===st.eng?'selected':''}>${e.name} · ${e.prop} · Isp ${e.ispVac}s</option>`).join('');
    const dv=(cv&&cv.stageDv&&cv.stageDv[i]!=null)?fI(cv.stageDv[i]):'—';
    const sTwr=(cv&&cv.stageTwr&&cv.stageTwr[i]!=null)?cv.stageTwr[i]:null;
    const sLoss=(cv&&cv.stageGravLoss&&cv.stageGravLoss[i]!=null)?cv.stageGravLoss[i]:0;
    const nomTwr=i===0?GRAV_NOM_TWR0:GRAV_NOM_TWR_UP;
    // colour by gravity-loss bite: green = at/above nominal (no loss), amber/red as the penalty grows
    const twrCol = sTwr==null ? 'var(--muted)' : (sLoss<=0 ? 'var(--ok)' : (sLoss>250?'var(--bad)':'var(--warn)'));
    const thrSL=(eng.thrustSL||0)*st.count, thrVac=(eng.thrustVac||0)*st.count;
    const im=ispMult(), tm=thrustMult();
    const _hf=engineHeritageFrac(st.eng), _hn=engineHeritageFlights(st.eng);
    const _tags=`${eng.solid?` · <span style="color:var(--ok)">solid: −15% build, no restart</span>`:''}${_hf>0?` · <span style="color:var(--readout)">heritage ${_hn} flt: −${Math.round(ENG_HERITAGE_COST_MAX*_hf*100)}% build, +${(engineHeritageRelBonus(st.eng)*100).toFixed(1)}% rel</span>`:''}`;
    const engSpec = eng.name ? `${eng.name} · Isp ${eng.ispSL||0}/${eng.ispVac||0}s · ${fI(eng.thrustSL||0)}/${fI(eng.thrustVac||0)} kN ea · ${engineThrottleText(eng.id)}${st.count>1?` · ${st.count}× = ${fI(thrVac)} kN vac`:''} · ${(eng.mass||0).toFixed(2)} t ea${(im>1||tm>1)?` · R&D +${Math.round((im-1)*100)}% Isp/+${Math.round((tm-1)*100)}% thr`:''}${_tags}` : '—';
    const thrustPct=Math.round(thrusts[i]/maxThrust*100);
    const div=document.createElement('div'); div.className='stage stage-card'+(collapsed?' collapsed':'')+(benchSelStage===i?' rocket-sel':'');
    div.setAttribute('ondragover','stageDragOver(event)');
    div.setAttribute('ondragleave','stageDragLeave(event)');
    div.setAttribute('ondrop',`stageDrop(event,${i})`);
    div.innerHTML=`
      <div class="stage-head">
        <span class="grip" draggable="true" ondragstart="stageDragStart(event,${i})" ondragend="stageDragEnd()" title="Drag to reorder">⠿</span>
        <button class="stage-toggle" onclick="toggleStageCollapse(${i})" title="${collapsed?'Expand':'Collapse'}">${collapsed?'▸':'▾'}</button>
        <span class="label" style="cursor:pointer" onclick="benchSelectStage(${i})" title="Highlight this stage on the rocket">STAGE ${i+1}</span>
        <span class="stage-role">${stageRole(i,n)}</span>
        <span class="stage-chip" title="${eng.name||''} · ${eng.prop||''}">🚀 ${eng.prop||'—'}</span>
        <span style="flex:1"></span>
        <span class="stage-dv">Δv <b class="num">${dv}</b> m/s</span>
        <button class="btn x danger" onclick="removeStage(${i})" ${n<=1?'disabled':''}>×</button>
      </div>
      <div class="stage-thrust" title="Stage thrust ${fI(thrusts[i])} kN (vac)"><div class="stage-thrust-fill" style="width:${thrustPct}%"></div><span class="stage-thrust-lbl">${fI(thrusts[i])} kN${st.count>1?` · ${st.count}×`:''}</span></div>
      <div class="stage-body">
        <div class="row"><label>Engine</label><select onchange="setEngine(${i},this.value)" style="flex:1">${opts}</select></div>
        <div class="dim" style="font-size:10.5px;margin:-2px 0 4px 0">${engSpec}</div>
        <div class="row"><label>Count</label>
          <div class="stepper"><button onclick="setCount(${i},-1)">−</button><span class="val">${st.count}</span><button onclick="setCount(${i},1)">+</button></div>
          <span class="dim" style="font-size:12px">more engines = more thrust, more failure points</span></div>
        <div class="row"><label>Propellant</label>
          <input type="range" min="0.1" max="800" step="1" value="${st.prop}" oninput="setProp(${i},this.value)">
          <input type="number" min="0.1" max="1000" step="0.1" value="${st.prop.toFixed(1)}" style="width:74px" onchange="setProp(${i},this.value)"><span class="muted" style="font-size:12px">t</span></div>
        <div class="row"><label>Diameter</label>
          <input type="range" min="${GEO_DIA_MIN}" max="${GEO_DIA_MAX}" step="0.05" value="${stageDia(st)}" oninput="setStageDia(${i},this.value)">
          <span class="dim" style="font-size:12px">${Math.round(stageDia(st)*100)}% — ${stageDia(st)>1.02?'stouter (+rel, −Δv)':stageDia(st)<0.98?'slender (−rel, +Δv)':'standard'}</span></div>
        <div class="stage-stats">
          <span class="ss">dry <b>${sm.dry.toFixed(2)} t</b></span>
          <span class="ss">prop <b>${st.prop.toFixed(1)} t</b></span>
          <span class="ss">wet <b>${sm.wet.toFixed(2)} t</b></span>
          <span class="ss">Isp <b>${eng.ispVac||'—'} s</b></span>
          <span class="ss" title="Thrust-to-weight at this stage's ignition (lifting itself + everything above). Below the nominal TWR (${nomTwr.toFixed(2)}) the stage spends longer fighting gravity and loses Δv.${i===0?' Stage 1 must also exceed 1.0 to lift off.':''}">TWR@ign <b style="color:${twrCol}">${sTwr==null?'—':sTwr.toFixed(2)}</b></span>
          ${sLoss>1?`<span class="ss" title="Δv lost to gravity because this stage's TWR is below nominal (${nomTwr.toFixed(2)})">grav <b style="color:var(--warn)">−${fI(sLoss)} m/s</b></span>`:''}
        </div>
        ${i===0&&st.count>=3&&!state.research.redundant_avionics?`<div class="dim" style="font-size:11px;margin-top:4px" title="Research Redundant Avionics to reserve thrust for an engine failure.">🔒 Engine-out capability — needs Redundant Avionics</div>`:''}
        ${i===0&&st.count>=3&&state.research.redundant_avionics?`<div class="row" style="margin-top:4px"><label style="cursor:pointer" title="Reserve thrust margin so the vehicle can lose one first-stage engine and press on — the Saturn V and Falcon 9 both flew engine-out missions to success. Costs TWR (thrust computed at ${st.count-1}/${st.count}); +2.5% reliability."><input type="checkbox" ${state.engineOut?'checked':''} onchange="state.engineOut=this.checked;try{sfxThunk()}catch(e){};render()"> Engine-out capability</label><span class="dim" style="font-size:11px">${state.engineOut?`armed · TWR at ${st.count-1}/${st.count} thrust · +2.5% rel`:'off — full thrust, no failure margin'}</span></div>`:''}
        ${i===0?recoveryStageHTML(curM):''}
      </div>`;
    box.appendChild(div);
  });
  $('addStage').disabled = n>=3;
}

function ensureBoosterEng(){
  const b=state.boosters;
  if(!b.eng || !ENGINES[b.eng] || ENGINES[b.eng].transferOnly){
    const e=Object.values(ENGINES).find(x=>state.unlocked[x.id] && !x.transferOnly);
    b.eng = e ? e.id : firstUnlocked();
  }
  if(!b.prop || b.prop<0.1) b.prop=20;
}
function setBoosterCount(d){ if(!guardOrdinaryAction('Vehicle redesign')) return false;state.boosters=state.boosters||{eng:null,count:0,prop:0}; state.boosters.count=Math.max(0,Math.min(8,state.boosters.count+d)); if(state.boosters.count>0) ensureBoosterEng(); render(); }
function setBoosterEng(v){ if(!guardOrdinaryAction('Vehicle redesign')) return false;state.boosters.eng=v; render(); }
function setBoosterProp(v){ if(!guardOrdinaryAction('Vehicle redesign')) return false;state.boosters.prop=Math.max(0.1,Math.min(1000,parseFloat(v)||0.1)); render(); }
function renderBoosters(){
  const card=$('boostersCard'); if(!card) return;
  if(!state.research.strapon_integration){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const b=state.boosters||{eng:null,count:0,prop:0};
  const opts=Object.values(ENGINES).filter(e=>state.unlocked[e.id] && !e.transferOnly)
    .map(e=>`<option value="${e.id}" ${e.id===b.eng?'selected':''}>${e.name} · ${e.prop} · Isp ${e.ispVac}s</option>`).join('');
  const fitted=boostersFitted(), bm=boosterMasses(), v=computeVehicle();
  card.innerHTML=`<h2>Strap-on Boosters <span class="dim" style="font-size:12px;font-weight:normal">parallel "stage 0"</span></h2>
    <div class="sub" style="margin-bottom:10px">Clamp identical liquid boosters around the core. They light at liftoff for extra thrust and a Δv kick, then jettison — the core stack flies on unchanged.</div>
    <div class="row"><label>Count</label>
      <div class="stepper"><button onclick="setBoosterCount(-1)">−</button><span class="val">${b.count}</span><button onclick="setBoosterCount(1)">+</button></div>
      <span class="dim" style="font-size:12px">${b.count===0?'no boosters — core only (default)':`${b.count} strap-on${b.count>1?'s':''} around the core`}</span></div>
    <div class="row"><label>Engine</label><select onchange="setBoosterEng(this.value)" style="flex:1" ${fitted?'':'disabled'}>${opts}</select></div>
    <div class="row"><label>Propellant</label>
      <input type="range" min="0.1" max="800" step="1" value="${b.prop||0.1}" oninput="setBoosterProp(this.value)" ${fitted?'':'disabled'}>
      <input type="number" min="0.1" max="1000" step="0.1" value="${(b.prop||0).toFixed(1)}" style="width:74px" onchange="setBoosterProp(this.value)" ${fitted?'':'disabled'}><span class="muted" style="font-size:12px">t each</span></div>
    ${fitted&&bm?`<div class="stage-stats">
      <span class="ss">each <b>${(bm.wet/bm.count).toFixed(2)} t</b></span>
      <span class="ss">cluster wet <b>${bm.wet.toFixed(2)} t</b></span>
      <span class="ss">boost Δv <b class="num">+${fI(v.boostDv||0)} m/s</b></span>
      <span class="ss">liftoff TWR <b class="num">${v.twr.toFixed(2)}</b></span>
      <span class="ss">reliability <b class="num">−${Math.round((1-boosterRelPenalty())*100)}%</b></span>
    </div>
    <div class="dim" style="font-size:12px;margin-top:6px">Boosters lift the full wet stack, then drop away; the core's own Δv is unchanged. They add ${b.count} assembly unit${b.count>1?'s':''} (build time/cost) and combined liftoff thrust.</div>`:''}`;
}

function renderCrew(){
  const m=curMission();
  const card=$('crewCard');
  if(!m.crew){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const ls=lifeSupport(m,state.eclss);
  const durTxt = m.days<1 ? (m.days*24).toFixed(0)+' h' : m.days+' days';
  const tiers=Object.values(ECLSS).map(t=>{
    const locked=t.research && !state.research[t.research];
    const sel=state.eclss===t.id;
    const lt=lifeSupport(m,t.id);
    return `<button class="btn" style="flex:1;${sel?'border-color:var(--ignite);color:var(--ignite)':''}" onclick="setEclss('${t.id}')" ${locked?'disabled':''}>
      ${t.name}${locked?' 🔒':''}<br><span class="dim" style="font-size:11px">${(lt.recovery*100)|0}% recovery · ${lt.total.toFixed(2)} t</span></button>`;
  }).join('');
  const lsBonus=lsRecoveryBonus();
  const recNote = ls.baseRecovery>0 && lsBonus>0
    ? `<div class="dim" style="font-size:12px;margin-top:8px"><span style="color:var(--ok)">Recycling research +${Math.round(lsBonus*100)}%</span> on top of the closed-loop base → <b>${Math.round(ls.recovery*100)}%</b> recovery (capped at ${Math.round(LS_RECOVERY_CAP*100)}%). That much less food, water and air to lift.</div>`
    : (ls.baseRecovery===0
        ? `<div class="dim" style="font-size:12px;margin-top:8px">Open-loop carries every gram of consumables. Recovery tech (and crew-track recycling research) pays off as missions get longer.</div>`
        : `<div class="dim" style="font-size:12px;margin-top:8px">Crew-track research (Long-Duration Habitats, Closed Ecological Life Support) raises recycling further, shrinking consumable mass.</div>`);
  card.innerHTML=`<h2>Crew &amp; Life Support</h2>
    <div class="sub" style="margin-bottom:10px">${m.crew} crew · ${durTxt} aloft. Everything that keeps them alive is payload you have to lift.</div>
    <div class="row" style="gap:6px;align-items:stretch">${tiers}</div>
    <div class="metrics" style="margin-top:12px">
      <div class="metric"><div class="k">Capsule + crew</div><div class="v">${ls.capsule.toFixed(2)} t</div></div>
      <div class="metric"><div class="k">ECLSS system</div><div class="v">${ls.system.toFixed(2)} t</div></div>
      <div class="metric"><div class="k">Consumables</div><div class="v">${ls.consumables.toFixed(2)} t</div></div>
      <div class="metric"><div class="k">Life-support payload</div><div class="v" style="color:var(--ignite)">${ls.total.toFixed(2)} t</div></div>
    </div>
    ${landerFlown(m)?`<h3>On the Moon</h3>${landerLifeHTML(landerOf(m)||LANDER_STOCK)}`:''}
    ${recNote}
    ${capsuleHTML(m)}
    <div class="eq">consumables = ${m.crew} crew × ${m.days} d × 5 kg × (1 − ${(ls.recovery*100)|0}% recovery) = ${(ls.consumables*1000).toFixed(0)} kg<br>
      ${state.research.launch_escape?'<span style="color:var(--ok)">abort tower fitted — crew survive a launch failure</span>':'<span style="color:var(--bad)">no escape system — a launch failure means loss of crew</span>'}</div>`;
}

function setPowerSource(id){ if(!guardOrdinaryAction('Vehicle redesign')) return false;const s=POWER_SOURCES[id]; if(!s) return; if(s.research&&!state.research[s.research]) return; state.powerSource=id; render(); }
function renderPower(){
  const m=curMission(), card=$('powerCard'); if(!card) return;
  if(!(m&&m.profile)){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  if(selfPoweredCraft(m)){
    card.innerHTML=`<h2>Power</h2><div class="flag"><span style="color:var(--ok)">⚛ Nuclear-electric drive — self-powered</span><span class="dim">The NEP reactor powers the whole spacecraft anywhere in the Solar System; no separate power plant is needed.</span></div>`;
    return;
  }
  const demand=powerDemand(m), src=powerSourceDef(state.powerSource), pv=powerViable(m), mass=powerSystemMass(m), flux=destSolarFlux(m), destination=missionDestination(m);
  const sources=pickHTML(Object.values(POWER_SOURCES).map(s=>{ const locked=s.research&&!state.research[s.research], sp=s.kwPerTonne*(s.distScaled?flux:1), need=locked&&RESEARCH.find(r=>r.id===s.research); return [s.id,`${s.name}: ${locked?'needs '+(need?need.name.replace(/&amp;/g,'&'):'research'):s.distScaled&&flux<SOLAR_MIN_FLUX?'unusable here':sp>0?`${(demand/sp).toFixed(2)} t`:'—'}`,{off:!!locked}]; }),state.powerSource,'setPowerSource(this.value)',{label:'Power source'});
  const base=1.5+(radEnvironment(m)>=4?1.5:0), eclss=m.crew>0?m.crew*eclssPowerPerCrew():0, prop=(usesTransfer(m)&&transferEng().powerDraw)?transferEng().powerDraw:0;
  card.innerHTML=`<h2>Power — supply vs demand</h2>
    <div class="sub" style="margin-bottom:8px">The spacecraft needs electrical power for avionics, life support, and any electric drive. The power plant is mass you must lift — pick the source that's viable at the destination for the least mass.</div>
    ${sources}
    <div class="metrics" style="margin-top:12px">
      <div class="metric"><div class="k">Demand</div><div class="v" style="color:var(--ignite)">${demand.toFixed(1)} kW</div></div>
      <div class="metric"><div class="k">Source</div><div class="v">${src.name}</div></div>
      <div class="metric"><div class="k">Specific power here</div><div class="v">${powerSpecific(m).toFixed(1)} kW/t</div></div>
      <div class="metric"><div class="k">Power-plant mass</div><div class="v" style="color:${pv.ok?'var(--ignite)':'var(--bad)'}">${pv.ok?mass.toFixed(2)+' t':'—'}</div></div>
    </div>
    <div class="eq">demand = ${base.toFixed(1)} baseline${eclss>0?` + ${eclss.toFixed(1)} life support`:''}${prop>0?` + ${prop} electric drive`:''} = <b>${demand.toFixed(1)} kW</b> · ${Math.round(flux*100)}% sunlight at ${esc(destination.name)}${src.rad>0?` · ${src.name} add radiation — keep crews shielded`:''}</div>
    ${pv.ok?'':`<div class="flag warn"><span style="color:var(--warn)">⚠ Power not viable</span><span class="dim">${pv.why}</span></div>`}`;
}
function renderTransfer(){
  const m=curMission();
  const card=$('transferCard');
  if(!(m.tanker || (m.profile && m.modules.includes('transfer')))){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const opts=moduleOptions(state.transfer.eng, true);
  const dry=inSpaceDry(state.transfer), wet=inSpaceWet(state.transfer);
  if(m.tanker){
    card.innerHTML=`<h2>Cargo Tank — propellant for the depot</h2>
      <div class="sub" style="margin-bottom:8px">No engine fires on this run; the tank itself is the payload. Every tonne of propellant loaded here is a tonne delivered to the LEO depot.</div>
      <div class="row"><label>Propellant</label>
        <input type="range" min="0.1" max="90" step="0.5" value="${state.transfer.prop}" oninput="setTransferProp(this.value)">
        <input type="number" min="0.1" max="120" step="0.1" value="${state.transfer.prop.toFixed(1)}" style="width:74px" onchange="setTransferProp(this.value)"><span class="muted" style="font-size:12px">t</span></div>
      <div class="stage-stats">
        <span class="ss">tank dry <b>${dry.toFixed(2)} t</b></span>
        <span class="ss">propellant cargo <b>${state.transfer.prop.toFixed(1)} t</b></span>
        <span class="ss">total to LEO <b>${wet.toFixed(2)} t</b></span>
      </div>
      <div class="eq">Depot currently holds <b style="color:var(--ignite)">${state.depot.toFixed(1)} t</b>. This run would deliver <b style="color:var(--ignite)">${state.transfer.prop.toFixed(1)} t</b> more.</div>`;
    return;
  }
  card.innerHTML=`<h2>Transfer Stage — in-space propulsion</h2>
    <div class="sub" style="margin-bottom:8px">A separate vehicle, lit in vacuum. One tank must cover every deep-space burn while carrying the crew module.</div>
    ${fuelTransferHTML(m)}<div class="row"><label>Engine</label><select onchange="setTransferEng(this.value)" style="flex:1">${opts}</select></div>
    <div class="row"><label>Propellant</label>
      <input type="range" min="0.1" max="250" step="0.5" value="${state.transfer.prop}" oninput="setTransferProp(this.value)">
      <input type="number" min="0.1" max="400" step="0.1" value="${state.transfer.prop.toFixed(1)}" style="width:74px" onchange="setTransferProp(this.value)"><span class="muted" style="font-size:12px">t</span></div>
    <div class="stage-stats">
      <span class="ss">dry <b>${dry.toFixed(2)} t</b></span>
      <span class="ss">prop <b>${state.transfer.prop.toFixed(1)} t</b></span>
      <span class="ss">wet <b>${wet.toFixed(2)} t</b></span>
    </div>
    ${(ENGINES[state.transfer.eng]||{}).lowThrust?`<div class="flag"><span style="color:var(--readout)">⚠ Low-thrust drive</span><span class="dim">The NEP's thrust is measured in newtons — burns take weeks to months. The Δv budget here is impulsive; treat real transit/burn times as far longer. Best for uncrewed cargo or where mass ratio, not time, is the constraint.</span></div>`:''}
    ${(ENGINES[state.transfer.eng]||{}).powerDraw?`<div class="flag"><span style="color:var(--readout)">⚡ Electric drive — draws ${(ENGINES[state.transfer.eng]||{}).powerDraw} kW</span><span class="dim">Needs a power source sized for it (see the Power card). Solar works inner-system; the outer system needs a reactor.</span></div>`:''}
    ${(ENGINES[state.transfer.eng]||{}).selfPowered?`<div class="flag"><span style="color:var(--ok)">⚛ Self-powered (onboard reactor)</span><span class="dim">A nuclear-electric drive carries its own reactor — it powers the craft anywhere, no separate source needed.</span></div>`:''}
    ${renderDepotDraw()}
    ${renderAssemblyToggle()}`;
}
function renderDepotDraw(){
  if(!state.research.orbital_depot) return '';
  const max=Math.max(0.1, Math.min(state.depot, 60));
  return `<div class="stage-head" style="margin-top:12px"><span class="label">DEPOT TOP-OFF (in LEO)</span></div>
    <div class="sub" style="margin-bottom:6px">Depot holds <b style="color:var(--ignite)">${state.depot.toFixed(1)} t</b>. Propellant drawn here doesn't count toward the launch vehicle's lift — only the carried tank does.</div>
    <div class="row"><label>Draw</label>
      <input type="range" min="0" max="${max}" step="0.5" value="${Math.min(state.depotUse,max)}" oninput="setDepotUse(this.value)">
      <input type="number" min="0" max="${state.depot.toFixed(1)}" step="0.1" value="${state.depotUse.toFixed(1)}" style="width:74px" onchange="setDepotUse(this.value)"><span class="muted" style="font-size:12px">t</span></div>`;
}
// #6: orbital-assembly toggle — sits with the other in-LEO route options on the transfer card
function renderAssemblyToggle(){
  const m=curMission();
  if(!assemblyAvailable(m)) return '';
  const on=assemblyOn(m), n=assemblyModules(m).length, dock=assemblyDockPenalty(m);
  const hit=(1-dock)*100, hitTxt=hit>0&&hit<9.95?hit.toFixed(1).replace(/\.0$/,''):Math.round(hit), yard=stationServiceTier()>=4;
  const mods=assemblyModules(m).map(k=>k==='transfer'?'transfer stage':'lander').join(' + ');
  return `<div class="stage-head" style="margin-top:12px"><span class="label">ORBITAL ASSEMBLY (route)</span>
      <button class="btn ghost" style="font-size:12px;padding:4px 10px;${on?'border-color:var(--ignite);color:var(--ignite)':''}" onclick="setAssembleOrbit(${on?'false':'true'})">${on?'On ✓':'Off'}</button></div>
    <div class="sub">${on
      ? `Assembling <b>${mods}</b> in LEO across <b>${n}</b> extra launch${n>1?'es':''}. The main rocket no longer lifts ${n>1?'them':'it'} — but pays ${yard?'':`+${n} mo build, `}+${fM(n*ASSEMBLY_LAUNCH_COST)} launch, and a ${hitTxt}% docking-reliability hit${state.research.auto_rendezvous?' (halved by auto-rendezvous)':''}.${yard?' Your Orbital Shipyard mates them: no added build time, half the docking risk.':''}`
      : `Launch the heavy in-space modules separately and dock them in orbit, so a smaller rocket can fly the mission. Trades raw lift for extra flights and docking risk.`}</div>`;
}

function moduleOptions(sel, allowTransferOnly){
  // transferOnly (NTR/NEP) engines are available to the transfer stage only — never landers.
  // Solids are launch motors (no restart/throttle for precise in-space burns) — excluded from in-space modules.
  return Object.values(ENGINES).filter(e=>state.unlocked[e.id] && !e.solid && (allowTransferOnly || !e.transferOnly))
    .map(e=>`<option value="${e.id}" ${e.id===sel?'selected':''}>${e.truth==='speculative'?'[CONCEPT · MODELED] ':''}${e.name} · Isp ${e.ispVac}s vac${e.lowThrust?' · low-thrust':''}</option>`).join('');
}
function renderLander(){
  renderCraft();
  const m=curMission();
  const card=$('landerCard');
  { const b=$('hangarLanderBtn'); if(b) b.hidden=!(landerFlown(m)||m.id==='sample_return'&&state.research.lunar_lander); }
  if(!(m.profile && m.modules.includes('lander'))){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const d=state.descent, a=state.ascent;
  const dDry=inSpaceDry(d), dWet=inSpaceWet(d), aDry=inSpaceDry(a), aWet=inSpaceWet(a);
  card.innerHTML=`<h2>Lunar Lander — two stages, Apollo LM model</h2>
    <div class="sub" style="margin-bottom:8px">The descent stage carries everything down and is left on the surface. The ascent stage carries the crew back up on its own, separate tank.</div>
    ${landerFlown(m)?`<div class="row" style="align-items:center;gap:12px"><button class="btn launch" type="button" style="width:auto" onclick="showLanderShop()">Build the lander</button><span class="muted">${state[m.crew?'lander':'robot']?`Your own design, ${landerOf(m).parts.reduce((n,p)=>n+p.n,0)} parts.`:'The stock lander.'} Legs, thrusters, power and what it carries.</span></div>${landerLifeHTML(landerOf(m)||LANDER_STOCK)}`:''}
    <div class="stage-head"><span class="label">DESCENT STAGE</span></div>
    <div class="row"><label>Engine</label><select onchange="setDescentEng(this.value)" style="flex:1">${moduleOptions(d.eng)}</select></div>
    <div class="row"><label>Propellant</label>
      <input type="range" min="0.1" max="50" step="0.5" value="${d.prop}" oninput="setDescentProp(this.value)">
      <input type="number" min="0.1" max="60" step="0.1" value="${d.prop.toFixed(1)}" style="width:74px" onchange="setDescentProp(this.value)"><span class="muted" style="font-size:12px">t</span></div>
    <div class="stage-stats"><span class="ss">dry <b>${dDry.toFixed(2)} t</b></span><span class="ss">prop <b>${d.prop.toFixed(1)} t</b></span><span class="ss">wet <b>${dWet.toFixed(2)} t</b></span></div>

    <div class="stage-head" style="margin-top:12px"><span class="label">ASCENT STAGE</span></div>
    <div class="row"><label>Engine</label><select onchange="setAscentEng(this.value)" style="flex:1">${moduleOptions(a.eng)}</select></div>
    <div class="row"><label>Propellant</label>
      <input type="range" min="0.1" max="30" step="0.25" value="${a.prop}" oninput="setAscentProp(this.value)">
      <input type="number" min="0.1" max="40" step="0.1" value="${a.prop.toFixed(1)}" style="width:74px" onchange="setAscentProp(this.value)"><span class="muted" style="font-size:12px">t</span></div>
    <div class="stage-stats"><span class="ss">dry <b>${aDry.toFixed(2)} t</b></span><span class="ss">prop <b>${a.prop.toFixed(1)} t</b></span><span class="ss">wet <b>${aWet.toFixed(2)} t</b></span></div>
    <div class="eq" style="margin-top:10px">Lander to LEO = descent (${dWet.toFixed(2)} t) + ascent (${aWet.toFixed(2)} t) = ${(dWet+aWet).toFixed(2)} t — all of it lifted from Earth, carried to lunar orbit, and lowered to the surface before any of it does useful work.</div>`;
}

function renderWindowPlanner(){
  const m=curMission();
  const card=$('windowCard');
  if(!m.window){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  card.innerHTML=`<h2>When to leave for Mars</h2>
    <div class="sub" style="margin-bottom:8px">Mars comes into reach about every 26 months. These are the easiest trips. ${pageButton('Plan the trip','openPlan()')}</div>
    ${windowRowsHTML(m)}`;
}

// #3: vehicle families — persistent named lineages and their accumulated heritage
/* ---------- #24: Mission Planner wizard ----------
   A guided, linear on-ramp over the existing systems: choose a mission ->
   architecture -> design vehicle -> assign crew -> review reliability -> launch.
   Each step is a thin wrapper that reuses the same pure helpers the tabs do
   (computeVehicle / simulateMission / canLaunch / missionArch*) and links out to
   the tab that does the real work. The freeform tabs are unchanged. plannerSteps()
   is pure so it can be exercised headlessly. */
let plannerShowMissions=false;
function plannerChoose(){ plannerShowMissions=true; render(); }
function plannerSetMission(id){ const m=missionById(id); if(!m||!missionFlyable(m)) return; state.activeMission=id; plannerShowMissions=false; render(); }
function plannerSteps(){
  const m=curMission();
  if(!m) return [{key:'mission',n:1,title:'Choose a mission',done:false,detail:'Pick your objective to begin.',focus:'mission',actLabel:'Choose'}];
  const steps=[];
  steps.push({key:'mission',n:1,title:'Choose a mission',done:true,
    detail:`${m.name} — ${m.crew>0?m.crew+' crew · '+m.days+'d':'uncrewed'} · payout ${fM(m.payout)}`,focus:'mission',actLabel:'Change'});
  // architecture (only a real choice when the mission offers more than one)
  const archs=missionArchList(m.id);
  if(archs&&archs.length>1){ const a=missionArchOf(m.id); steps.push({key:'arch',n:2,title:'Choose architecture',done:true,detail:`${a?a.name:'—'} — ${archs.length} profiles available`,tab:'bench',actLabel:'Architecture'}); }
  else steps.push({key:'arch',n:2,title:'Architecture',done:true,skip:true,detail:'Standard profile — no architecture choice for this mission.'});
  // design feasibility
  const ready=hangarFor(m)[0], readyView=ready?readyHullActionView(ready):null;
  const v=readyView?readyView.vehicle:computeVehicle();
  const sim=readyView?readyView.simulation:(m.profile?simulateMission(m):null);
  let dOk,dDetail;
  if(m.profile){ const fails=sim.legs.filter(l=>!l.pass).length; dOk=!!sim.ok&&fails===0; dDetail=fails?`${fails} mission leg${fails>1?'s':''} short on Δv · TWR ${v.twr.toFixed(2)}`:`All ${sim.legs.length} legs pass · TWR ${v.twr.toFixed(2)}`; }
  else { const need=effectiveReqDv(m); dOk=v.totalDv>=need&&v.twr>1.0; dDetail=`Δv ${fI(v.totalDv)} / ${fI(need)} m/s · TWR ${v.twr.toFixed(2)}`; }
  steps.push({key:'design',n:3,title:'Design the vehicle',done:dOk,detail:dDetail,tab:'bench',actLabel:'Design Bench'});
  // crew
  if(m.crew>0){ const assigned=state.assignedAstronaut&&(state.staff||[]).some(s=>s.id===state.assignedAstronaut); steps.push({key:'crew',n:4,title:'Assign crew',done:!!assigned,detail:assigned?`${(personById(state.assignedAstronaut)||{}).name||'Astronaut'} assigned`:'No astronaut assigned to this crewed flight.',tab:'personnel',actLabel:'Personnel'}); }
  else steps.push({key:'crew',n:4,title:'Crew',done:true,skip:true,detail:'Uncrewed mission — no crew required.'});
  // reliability (advisory, not a hard gate)
  const relTarget=goRelTarget(m), relNow=readyView&&readyView.quote?readyView.quote.successProbability:shownOdds(m,v,sim), relOk=relNow>=relTarget;
  steps.push({key:'reliability',n:5,title:'Review reliability',done:relOk,detail:`${Math.round(relNow*100)}% reliability vs ${(relTarget*100)|0}% recommended${relOk?'':' — consider a test campaign or QA'}`,tab:'bench',actLabel:'Tune'});
  // launch — gated by the same canLaunch the bench uses
  const actionView=readyView||launchCommitmentActionView(m,v,sim), chk=actionView.check;
  steps.push({key:'launch',n:6,title:readyView?'Fly exact hangar hull':'Integrate & launch',done:chk.ok,ready:chk.ok,detail:chk.ok?(readyView?`${rocketName(ready.hullId)} is ready — ${fM(actionView.quote.flightBurn)} flight + ${fM(actionView.quote.launchCarry)} reserve.`:'All systems go — commit the displayed build and flight stages.'):chk.why,launch:true,actionView});
  return steps;
}
function plannerStepClick(s){ return s.focus==='mission'?'plannerChoose()':(s.tab?tabIntent(s.tab):''); } // slice 6: crew step → personnel modal via tabIntent
// renderPlanner() retired in slice 4 — the Planner tab folded into the left-rail advisor's
// "Flight plan" block (renderCCLeft), which reuses these same plannerSteps()/planner* helpers.
/* OV-R1: the chance of success every readout shows, from the same calculation as the go/no-go block. v.reliability is only the
   company-process part: it leaves out part choices, crew, family record, known flaws and the team ceiling. */
function shownOdds(m,v,sim){ return effectiveReliability(m,v,sim===undefined?(m&&m.profile?simulateMission(m):null):sim,!!(m&&m.crew>0)); }
/* OV-C1.4: why the selected family's benefits do or do not apply to the design on the bench */
function familyFitHTML(fam,fit){
  if(!fit||fit.relation==='same') return '';
  const list=fit.relation==='minor'?fit.minor:fit.major, shown=list.slice(0,4).map(esc).join(' · ')+(list.length>4?` · ${list.length-4} more`:'');
  if(fit.relation==='minor') return `<div class="dim" style="font-size:12px;margin-top:8px">Within ${esc(fam.name)}'s qualified range, full heritage applies: ${shown}.</div>`;
  const n=inheritedExperience(fam,fit);
  const next=fit.relation==='unrelated'?'It shares no core stage, so nothing carries over.'
    :n?`Register it to carry over ${n} flight${n===1?'':'s'} of experience from the ${esc(fit.core)}.`
    :`${esc(fam.name)} has too little experience to pass on yet.`;
  return `<div style="font-size:12px;margin-top:8px;color:var(--warn)">This design is no longer ${esc(fam.name)}: ${shown}. It flies untracked, with no heritage, build discount or maiden premium. ${next}</div>`;
}
function renderVehicleFamilies(){
  const card=$('vehicleFamilyCard'); if(!card) return;
  const fams=vehicleFamilies();
  const active=selectedFamily(), fit=active?familyFit(active,state,curMission()):null, fits=familyFitOk(fit);
  let activeHtml;
  if(active){
    const exp=familyExperience(active);
    const applies=fits?active:null, relB=Math.round(familyRelBonus(applies)*1000)/10; // % to 0.1
    const buildCut=Math.round((1-familyBuildMult(applies))*100);
    const sr=familySuccessRate(active);
    const parent=active.parentId?familyById(active.parentId):null;
    activeHtml=`<div class="card" style="background:var(--panel2);border-color:var(--ignite);margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div class="mission-name" style="margin:0;font-size:15px"><span style="color:var(--ignite)">▲ ${esc(active.name)}</span> <span class="pill ${fits?'active':''}" ${fits?'':'style="color:var(--warn)"'}>${fits?'flying':'design changed'}</span></div>
        <div class="dim" style="font-size:12px">since ${active.born}${parent?` · from ${esc(parent.name)}`:''}</div>
      </div>
      <div class="metrics" style="margin:8px 0 0">
        <div class="metric"><div class="k">Flights</div><div class="v">${active.flights||0}${sr!=null?` · ${sr}%`:''}</div></div>
        <div class="metric"><div class="k">Losses</div><div class="v" style="color:${active.losses?'var(--bad)':'var(--ink)'}">${active.losses||0}</div></div>
        <div class="metric"><div class="k">Reliability heritage</div><div class="v" style="color:var(--${fits?'ok':'dim'})">+${relB.toFixed(1)}%</div></div>
        <div class="metric"><div class="k">Build discount</div><div class="v" style="color:var(--${fits?'ok':'dim'})">−${buildCut}%</div></div>
      </div>
      ${familyFitHTML(active,fit)}
      <div style="margin-top:8px;font-size:12px">${pageLink('Its rockets, flights and earnings',`openFleet('product','${active.id}')`)}</div>
      ${fits?`<div class="dim" style="font-size:12px;margin-top:8px">${exp>=FAM_EXP_CAP?'Heritage maxed — a fully proven airframe.':`Heritage builds with every success (${exp}/${FAM_EXP_CAP}). Losing it would sting.`}</div>`:''}
    </div>`;
  }else{
    activeHtml=`<div class="dim" style="font-size:12px;margin-bottom:8px">Flying an <b>untracked one-off</b> — no heritage. Register this design as a family to start accumulating reliability, manufacturing savings, and brand reputation across its flights.</div>`;
  }
  const others=fams.filter(f=>!active||f.id!==active.id);
  const list=others.length?`<div class="mission-tag" style="margin-top:4px">Fleet lineages</div>`+others.map(f=>{
    const sr=familySuccessRate(f);
    return `<div class="item" style="margin-top:8px">
      <div class="body">
        <div class="title" style="font-size:13px">${esc(f.name)} ${f.parentId&&familyById(f.parentId)?`<span class="pill">↳ ${esc(familyById(f.parentId).name)}</span>`:''}</div>
        <div class="sub">${f.flights||0} flights${sr!=null?` · ${sr}% success`:''}${f.losses?` · ${f.losses} lost`:''} · +${(familyRelBonus(f)*100).toFixed(1)}% rel</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px">
        <button class="btn" style="font-size:12px;padding:4px 8px" onclick="loadFamily('${f.id}')">Load &amp; fly</button>
        <button class="btn ghost danger" style="font-size:12px;padding:4px 8px" onclick="retireFamily('${f.id}')">Retire</button>
      </div>
    </div>`;
  }).join(''):'';
  card.innerHTML=`<h2>Vehicle Family</h2>
    ${activeHtml}
    ${fit&&fit.relation==='same'?'':`<button class="btn" style="width:100%" onclick="saveAsFamily()">+ Register current design${fit&&fit.relation!=='unrelated'?` as a new family (derives from ${esc(active.name)})`:' as a new family'}</button>`}
    ${list}
    ${retiredFamilies().length?`<div class="dim" style="font-size:12px;margin-top:8px">Retired: ${retiredFamilies().map(f=>`${esc(f.name)} (${f.flights||0} flights, ${f.losses||0} lost)`).join(' · ')}. Registering the same hardware again puts its record back in service.</div>`:''}
    ${revisionCompareHTML()}`;
}
// #6: strategic routes to a deep-space destination — makes the branch choice explicit
function renderRoutes(){
  const card=$('routesCard'); if(!card) return;
  const m=curMission();
  if(!m || !m.profile){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const body=(BODIES.find(b=>(b.missions||[]).includes(m.id))||{}).name||'deep space';
  const rows=marsRoutes(m).map(r=>{
    const pill = r.active?'<span class="pill active">in use</span>':(r.available?'<span class="pill ok">available</span>':'<span class="pill lock">locked</span>');
    return `<div class="item" style="margin-bottom:8px;${r.active?'border-color:'+r.color:''}">
      <div style="width:4px;align-self:stretch;background:${r.color};border-radius:2px"></div>
      <div class="body"><div class="title" style="font-size:13px">${r.name} ${pill}</div>
        <div class="sub">${r.note}</div></div></div>`;
  }).join('');
  card.innerHTML=`<h2>Routes to ${body}</h2>
    <p class="muted" style="font-size:12px;margin:-4px 0 8px">Different tech branches reach the same destination differently — trade raw lift, propellant logistics, nuclear Isp, or in-orbit assembly. Unlock more in R&D; you can combine them.</p>
    ${rows}`;
}
// M12: mission-architecture selector — reshapes the profile/hardware/risk
function renderArchitecture(){
  const card=$('archCard'); if(!card) return;
  const id=state.activeMission;
  const list=missionArchList(id);
  if(!list){ card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const aid=activeArchId(id);
  const fork = id==='luna_landing'; // CE3(c): the committed, tech-gated lunar fork
  const committed = fork ? committedLunarArch() : null;
  const opts=list.map(a=>{
    const sel=a.id===aid;
    const locked = fork ? !lunarArchUnlocked(a) : !!(a.reqResearch&&!state.research[a.reqResearch]);
    const isCommitted = fork && committed===a.id;
    const tag = locked ? `🔒 needs ${a.needs}` : (fork ? (isCommitted?'committed — flying this way':(committed?`switch · ${fM(lunarSwitchCost())}`:'commit (free)')) : (sel?'flying this way':'choose'));
    const click = locked ? '' : ` onclick="setArchitecture('${id}','${a.id}')"`;
    return `<div class="diffcard ${sel?'sel':''}" style="${locked?'opacity:.55;cursor:not-allowed':'cursor:pointer'}"${click}>
      <div class="tag">${tag}</div>
      <h3 style="font-size:13px">${a.name}</h3>
      <p style="font-size:12px">${a.blurb}</p>
    </div>`;
  }).join('');
  const lead = fork
    ? `Your lunar architecture is a <b>one-way commitment</b> — three routes, each demanding a different technology. ${committed?`You're committed to <b>${missionArchOf(id).name}</b>; re-architecting costs ${fM(lunarSwitchCost())} and ${LUNAR_SWITCH_MONTHS} months.`:'The first commitment is free; switching later is a major capital event.'}`
    : 'How you get there is a strategy in itself — each path reshapes the burns, the hardware it needs, and the risk. Pick one, then size the vehicle for its profile on the right.';
  card.innerHTML=`<h2>Mission Architecture</h2>
    <p class="muted" style="font-size:12px;margin:-4px 0 8px">${lead}</p>
    <div class="diffgrid" style="grid-template-columns:${list.length>2?'1fr 1fr 1fr':'1fr 1fr'}">${opts}</div>`;
}
// M10: static, design-driven silhouette of the current vehicle on the bench —
// reuses the launch animation's buildVehicleShape/drawVehicle with no flame.
function currentVehicleSpec(){
  const m=curMission();
  return { stages: state.stages.map(s=>({prop:s.prop, count:s.count, dia:s.dia, eng:s.eng})),
    boosters: boosterSpec(),
    transferProp: (rideStage(m)||{prop:0}).prop,
    crewed: !!(m&&m.crew>0) };
}
// shared 2D draw of the bench silhouette onto any 2D context sized W×H
// One source of truth for how the bench preview lays the rocket out — the drawing AND the
// interactive hit zones both use this, so they can never drift apart.
function vehPreviewLayout(spec, W, H){
  let shape; try{ shape=buildVehicleShape(spec); }catch(e){ return null; }
  if(!shape.segs.length) return null;
  const scale=0.66*Math.min((H-42)/(shape.totalH+16), (W-30)/(shape.maxW*1.9));
  const baseX=W/2, baseY=H-34;
  // per-segment rects in scene/texture coordinates (bottom of stack at baseY, growing upward)
  const zones=[]; let y=baseY;
  shape.segs.forEach((s,i)=>{
    const hh=s.h*scale, ww=Math.max(s.w*scale, 18); // min grab width so slim stages stay touchable
    zones.push({ kind:s.kind, seg:i, x:baseX-ww/2-6, y:y-hh, w:ww+12, h:hh, cx:baseX, top:y-hh, bot:y, halfW:s.w*scale/2 });
    y-=hh;
  });
  const noseH=28*scale;
  zones.push({ kind:'nose', x:baseX-24, y:y-noseH-4, w:48, h:noseH+4, cx:baseX, top:y-noseH, bot:y });
  if(shape.boosters){ const b=shape.boosters, s0=zones[0];
    zones.push({ kind:'boosters', x:s0.x-b.w*scale-8, y:s0.bot-b.h*scale, w:b.w*scale+8, h:b.h*scale, cx:baseX });
    zones.push({ kind:'boosters', x:s0.x+s0.w, y:s0.bot-b.h*scale, w:b.w*scale+8, h:b.h*scale, cx:baseX }); }
  return {shape, scale, baseX, baseY, zones};
}
function drawVehiclePreviewTo(ctx, W, H, spec){
  ctx.clearRect(0,0,W,H);
  const L=vehPreviewLayout(spec,W,H); if(!L) return;
  ctx.save(); ctx.translate(L.baseX, L.baseY); drawVehicle(ctx, L.shape.segs, L.shape.nose, L.scale, 0, 0); ctx.restore();
}
function renderVehiclePreview(){
  const spec=currentVehicleSpec();
  const eng=state.stages.reduce((a,s)=>a+s.count,0);
  const el=$('vehicleLabel');
  const nm=(curLivery().name||'').trim();
  if(el) el.innerHTML=`${nm?`<div style="font-weight:600;color:var(--ink);font-size:13px;margin-bottom:2px">${esc(nm)}</div>`:''}${state.stages.length} stage${state.stages.length>1?'s':''} · ${eng} engine${eng>1?'s':''}${boostersFitted()?` · ${state.boosters.count} booster${state.boosters.count>1?'s':''}`:''}${spec.transferProp>0?' · transfer stage':''} · ${spec.crewed?'crew capsule':'payload fairing'}`;
  // Slice 2: prefer the Phaser-hosted preview scene; fall back to the plain 2D canvas.
  if(phaserOK() && startVehPreview(spec)) return;
  const cv=$('vehiclePreview'); if(!cv || !cv.getContext) return;
  const ctx=cv.getContext('2d'); if(!ctx) return;
  drawVehiclePreviewTo(ctx, cv.width, cv.height, spec);
  // fallback canvas gets click-to-select parity (drag-stretch is Phaser-only)
  if(!cv._benchWired){ cv._benchWired=true;
    cv.addEventListener('click',e=>{
      const r=cv.getBoundingClientRect();
      const x=(e.clientX-r.left)*(cv.width/r.width), y=(e.clientY-r.top)*(cv.height/r.height);
      const L=vehPreviewLayout(currentVehicleSpec(), cv.width, cv.height); if(!L) return;
      const z=L.zones.find(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h);
      if(z) benchSelectStage(z.kind==='stage'?z.seg:z.kind, true);
    }); }
}



/* ---------- Phase 2: static fire — reliability made tangible ----------
   Bolt the first stage to the stand and light it. $0.35M, no calendar time. Two outcomes,
   both worth having (that's real test culture — a found fault is a WIN):
   · Clean burn  → the stage-1 engine banks a heritage flight on the ground (capped at
     STATIC_HERITAGE_CAP static credits per engine — eventually you have to fly it).
   · Anomaly found → engineers trace and fix it: the NEXT launch carries +2% reliability.
   The gauge sweep + rumble make the number feel like hardware. */
const STATIC_FIRE_COST=0.35;
const STATIC_HERITAGE_CAP=5;       // ground testing only takes an engine so far
const STATIC_FIX_BONUS=0.02;       // one-launch reliability bonus after a found-and-fixed fault
function canStaticFire(){
  if(state.money<STATIC_FIRE_COST) return {ok:false, why:'Needs '+fM(STATIC_FIRE_COST)};
  const eng=state.stages[0]&&state.stages[0].eng; if(!eng) return {ok:false, why:'No first stage'};
  return {ok:true, eng};
}
function staticFireCleanChance(eng){ return 0.62+0.3*engineHeritageFrac(eng); }
function staticFireRoom(eng){ return engineHeritageFlights(eng)>=ENG_HERITAGE_MAX_FLIGHTS?0:Math.max(0,STATIC_HERITAGE_CAP-((state._staticFires||{})[eng]||0)); } /* clean burns that still teach this engine something */
function staticFire(){
  if(!guardOrdinaryAction('A separate Bench static fire')) return false;
  const chk=canStaticFire(); if(!chk.ok) return;
  state.money-=STATIC_FIRE_COST; bookCash(-STATIC_FIRE_COST,'tests','Static fire on the bench');
  const eng=chk.eng, def=ENGINES[eng]||{};
  const clean=campaignRandom() < staticFireCleanChance(eng); // greener engines find more faults — as they should
  state._staticFires=(state._staticFires||{}); state._staticFires[eng]=(state._staticFires[eng]||0);
  let verdict;
  if(clean){
    if(state._staticFires[eng]<STATIC_HERITAGE_CAP){
      state._staticFires[eng]++;
      if(!state.engineHeritage) state.engineHeritage={};
      state.engineHeritage[eng]=Math.min(ENG_HERITAGE_MAX_FLIGHTS,(state.engineHeritage[eng]||0)+1);
      verdict={good:true, title:'CLEAN BURN', body:`${def.name||eng} ran the full duration nominally. Heritage +1 (${engineHeritageFlights(eng)}/${ENG_HERITAGE_MAX_FLIGHTS}) — ground credits ${state._staticFires[eng]}/${STATIC_HERITAGE_CAP}.`};
    } else {
      verdict={good:true, title:'CLEAN BURN', body:`${def.name||eng} ran nominally — but the stand has taught this engine all it can (${STATIC_HERITAGE_CAP}/${STATIC_HERITAGE_CAP} ground credits). Further heritage must be earned in flight.`};
    }
    log('ok',`🔥 Static fire: ${def.name||eng} — clean burn.`);
  } else {
    state.staticFixBonus=STATIC_FIX_BONUS; state.staticFixEng=eng; // consumed by the next launch that carries this engine
    verdict={good:false, title:'ANOMALY FOUND', body:`Combustion instability traced to a fuel-rich startup transient — exactly the kind of fault that ends missions. Fixed on the stand: the next launch that uses this engine flies with +${Math.round(STATIC_FIX_BONUS*100)}% reliability.`};
    log('note',`🔥 Static fire: ${def.name||eng} — anomaly found and FIXED on the ground. Next launch that uses it +${Math.round(STATIC_FIX_BONUS*100)}% reliability.`);
  }
  if(!animEnabled){ render(); return verdict; }
  showStaticFireModal(def, verdict);
  return verdict;
}
function showStaticFireModal(def, verdict){
  showModal(`<div style="text-align:center">
    <h2 style="margin-bottom:2px">🔥 Static fire — ${def.name||'first stage'}</h2>
    <div class="dim" style="font-family:var(--mono);font-size:12px;margin-bottom:10px">${def.prop||''} · hold-down test, full duration</div>
    <svg id="sfGauge" viewBox="0 0 220 130" width="220" height="130" style="display:block;margin:0 auto">
      <path d="M 20 115 A 90 90 0 0 1 200 115" fill="none" stroke="#22303c" stroke-width="10" stroke-linecap="round"/>
      <path id="sfArc" d="M 20 115 A 90 90 0 0 1 200 115" fill="none" stroke="var(--ignite)" stroke-width="10" stroke-linecap="round" stroke-dasharray="283" stroke-dashoffset="283"/>
      <line id="sfNeedle" x1="110" y1="115" x2="30" y2="112" stroke="#e8e2d6" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="110" cy="115" r="5" fill="#e8e2d6"/>
      <text x="110" y="86" text-anchor="middle" fill="#8b98a5" font-size="11" font-family="ui-monospace,monospace">CHAMBER PRESSURE</text>
    </svg>
    <div id="sfVerdict" style="min-height:64px;font-size:13px;margin:8px 0"></div>
    <button id="sfClose" class="btn launch" onclick="hideModal();render()" style="visibility:hidden">Back to the bench ▸</button>
  </div>`);
  sfxRumbleStart();
  const t0=performance.now(), DUR=2300;
  const needle=$('sfNeedle'), arc=$('sfArc');
  (function sweep(){
    const u=Math.min(1,(performance.now()-t0)/DUR);
    const jitter=u>0.15&&u<0.95 ? (Math.random()-0.5)*0.06 : 0;
    const p=Math.min(1, u*1.12)+jitter;
    const ang=Math.PI*(1-Math.max(0,Math.min(1,p)));           // sweep left→right
    if(needle){ needle.setAttribute('x2',110+Math.cos(ang)*80); needle.setAttribute('y2',115-Math.sin(ang)*80); }
    if(arc) arc.setAttribute('stroke-dashoffset', 283*(1-Math.max(0,Math.min(1,p))));
    if(u<1){ requestAnimationFrame(sweep); return; }
    sfxRumbleStop(); sfxChime(verdict.good);
    const v=$('sfVerdict');
    if(v) v.innerHTML=`<div style="font-family:var(--mono);letter-spacing:.25em;font-size:13px;color:${verdict.good?'var(--ok)':'var(--warn)'};margin-bottom:5px">${verdict.title}</div><div class="muted" style="font-size:12px;line-height:1.5">${verdict.body}</div>`;
    const b=$('sfClose'); if(b) b.style.visibility='visible';
  })();
}

/* ---------- Phase 2: bench SFX (grafted onto the existing flight audio context) ----------
   Small procedural UI sounds for the workshop: tick (drag detents), thunk (part add/remove),
   chime (test verdicts), rumble (static fire). Uses the SAME AudioContext as launch audio
   (sfxCtx via sfxInit) — no second context — but routes straight to destination because
   sfxMaster's gain belongs to the flight mixer. state.sfxMute silences the bench layer. */
function benchAc(){ if(state.sfxMute) return null; try{ sfxInit(); return sfxCtx; }catch(e){ return null; } }
let _lastTick=0;
function sfxTick(){ const ac=benchAc(); if(!ac) return; const t=ac.currentTime; if(t-_lastTick<0.045) return; _lastTick=t;
  const o=ac.createOscillator(), g=ac.createGain();
  o.type='square'; o.frequency.value=1800+Math.random()*300; g.gain.setValueAtTime(0.012,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.03);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t+0.035); }
function sfxThunk(){ const ac=benchAc(); if(!ac) return; const t=ac.currentTime;
  const o=ac.createOscillator(), g=ac.createGain();
  o.type='sine'; o.frequency.setValueAtTime(140,t); o.frequency.exponentialRampToValueAtTime(52,t+0.10);
  g.gain.setValueAtTime(0.10,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t+0.18);
  const nb=sfxGetBuf('bench_click',0.05,(d)=>{ for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length); });
  if(nb){ const n=ac.createBufferSource(); n.buffer=nb; const ng=ac.createGain(); ng.gain.value=0.04; n.connect(ng).connect(ac.destination); n.start(t); } }
function sfxChime(good){ const ac=benchAc(); if(!ac) return; const t=ac.currentTime;
  (good?[523,659,784]:[392,330]).forEach((f,i)=>{ const o=ac.createOscillator(), g=ac.createGain();
    o.type='sine'; o.frequency.value=f; const at=t+i*0.09;
    g.gain.setValueAtTime(0.0001,at); g.gain.linearRampToValueAtTime(0.05,at+0.02); g.gain.exponentialRampToValueAtTime(0.0001,at+0.5);
    o.connect(g).connect(ac.destination); o.start(at); o.stop(at+0.55); }); }
let _benchRumble=null;
function sfxRumbleStart(){ const ac=benchAc(); if(!ac||_benchRumble) return;
  const nb=sfxNoiseBuf('brown'); if(!nb) return;
  const n=ac.createBufferSource(); n.buffer=nb; n.loop=true;
  const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=90; f.Q.value=0.8;
  const g=ac.createGain(); g.gain.setValueAtTime(0.0001,ac.currentTime); g.gain.linearRampToValueAtTime(0.35,ac.currentTime+0.5);
  n.connect(f).connect(g).connect(ac.destination); n.start();
  _benchRumble={n,g}; }
function sfxRumbleStop(){ if(!_benchRumble||!sfxCtx) return; try{ _benchRumble.g.gain.linearRampToValueAtTime(0.0001,sfxCtx.currentTime+0.45); const r=_benchRumble; setTimeout(()=>{ try{r.n.stop();}catch(e){} },600); }catch(e){} _benchRumble=null; }
function toggleSfx(){ state.sfxMute=!state.sfxMute; if(state.sfxMute) sfxRumbleStop(); render(); }

/* ---------- Phase 1: the rocket IS the bench (direct manipulation) ----------
   Click a stage on the rocket → its card opens, scrolls into view and flashes; the segment
   gets a selection ring. Drag a stage vertically → propellant stretches under your cursor
   with a live floating Δv/prop readout. Click the nose → crew card; boosters → booster card;
   transfer segment → transfer card. Selection also flows the other way from the cards. */
let benchSelStage=-1;   // -1 none · 0..2 stage index · 'transfer' | 'nose' | 'boosters'
function benchSelectStage(sel, fromRocket){
  state._benchTouched=true; // affordance hint no longer needed
  benchSelStage = (benchSelStage===sel && !fromRocket) ? -1 : sel;
  if(typeof sel==='number' && collapsedStages[sel]){ collapsedStages[sel]=false; }
  render();
  // scroll + flash the matching card so the eye lands where the hand pointed
  let el=null;
  if(typeof sel==='number') el=document.querySelectorAll('#stages .stage-card')[sel];
  else if(sel==='transfer') el=$('transferCard'); else if(sel==='nose') el=$('crewCard'); else if(sel==='boosters') el=$('boostersCard');
  if(el){ try{ el.scrollIntoView({behavior:'smooth', block:'nearest'}); }catch(e){}
    el.classList.remove('stage-flash'); void el.offsetWidth; el.classList.add('stage-flash'); }
  if(vehScene && vehScene.redraw) vehScene.redraw();
}
// Light-touch prop update during a drag: state + preview only; the full bench re-render
// happens once on pointer-up. Keeps 60fps while the tank stretches under the cursor.
function benchDragProp(i, factor){
  const st=state.stages[i]; if(!st) return null;
  st.prop=Math.round(clampA(st.prop*factor, 0.1, 800)*10)/10;
  let v=null; try{ v=computeVehicle(); }catch(e){}
  if(vehScene){ vehPending=currentVehicleSpec(); vehScene.redraw(); }
  return v;
}

/* ---------- Hybrid Phaser layer (Slice 2): VehiclePreviewScene ----------
   The bench silhouette in a Phaser scene: the proven 2D drawing on a CanvasTexture
   (redrawn live as you tune the vehicle) over ambient stars, with a soft engine-base
   glow and a gentle idle bob. Guarded + lazy; falls back to the 2D canvas. */
const VEH_W=480, VEH_H=720; // 2× internal res (displayed at ~240×360) so fine rocket detail stays crisp
let VehScene=null, vehGame=null, vehScene=null, vehPending=null;
function defineVehScene(){
  if(VehScene || !phaserOK()) return;
  VehScene=class extends Phaser.Scene {
    constructor(){ super('vehprev'); }
    create(){
      const W=VEH_W, H=VEH_H;
      const mk=(key,draw,w,h)=>{ if(!this.textures.exists(key)){ const g=this.make.graphics({x:0,y:0,add:false}); draw(g); g.generateTexture(key,w,h); g.destroy(); } };
      mk('vehStar',g=>{ g.fillStyle(0xffffff,1); g.fillCircle(2,2,2); },4,4);
      mk('vehGlow',g=>{ for(let i=10;i>=1;i--){ g.fillStyle(0xffffff,0.05); g.fillCircle(32,32,i*3); } },64,64);
      // Blueprint background: the Phaser canvas is opaque (transparent:false, below), so it paints
      // over the CSS .bench-rocket blueprint background entirely — draw the same navy + faint white
      // grid IN the scene itself so the "actual background behind the vehicle" matches, not just the
      // card's margins around the canvas. Internal res is 2× display size, so grid spacing is doubled
      // (20px/100px here → 10px/50px once the canvas is CSS-scaled down to its displayed size).
      this.cameras.main.setBackgroundColor('#0b2545');
      const grid=this.add.graphics();
      grid.lineStyle(1, 0xffffff, 0.05); grid.beginPath();
      for(let x=0;x<=VEH_W;x+=20){ grid.moveTo(x,0); grid.lineTo(x,VEH_H); }
      for(let y=0;y<=VEH_H;y+=20){ grid.moveTo(0,y); grid.lineTo(VEH_W,y); }
      grid.strokePath();
      grid.lineStyle(1, 0xffffff, 0.11); grid.beginPath();
      for(let x=0;x<=VEH_W;x+=100){ grid.moveTo(x,0); grid.lineTo(x,VEH_H); }
      for(let y=0;y<=VEH_H;y+=100){ grid.moveTo(0,y); grid.lineTo(VEH_W,y); }
      grid.strokePath();
      for(let i=0;i<46;i++){ const s=this.add.image(Math.random()*W, Math.random()*H, 'vehStar').setAlpha(0.12+Math.random()*0.5).setScale(0.4+Math.random()*0.9);
        this.tweens.add({targets:s, alpha:Math.random()*0.2, duration:900+Math.random()*2200, yoyo:true, repeat:-1, ease:'Sine.easeInOut'}); }
      this.tex=this.textures.exists('vehTex')?this.textures.get('vehTex'):this.textures.createCanvas('vehTex',W,H);
      this.glow=this.add.image(W/2, H-26, 'vehGlow').setTint(0xffb060).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setAlpha(0.5);
      this.tweens.add({targets:this.glow, alpha:0.75, scale:1.7, duration:1800, yoyo:true, repeat:-1, ease:'Sine.easeInOut'});
      // NOTE: no idle bob any more — an interactive surface must hold still under the cursor.
      this.img=this.add.image(W/2, H/2, 'vehTex').setOrigin(0.5,0.5);
      this.selG=this.add.graphics();           // selection ring + separation lines
      this.ann=[];                              // per-stage Δv/TWR labels
      this.dragLabel=this.add.text(0,0,'',{fontFamily:'ui-monospace,monospace',fontSize:'15px',color:themeColor('ignite'),backgroundColor:'#0b2545cc',padding:{x:6,y:3}}).setDepth(10).setVisible(false);
      // --- direct manipulation ---
      this._drag=null;
      const zoneAt=(x,y)=>{ if(!this._layout) return null;
        // prefer stage/transfer bodies, then nose, then boosters
        const zs=this._layout.zones;
        return zs.find(z=>z.kind==='stage'&&x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h)
            || zs.find(z=>(z.kind==='transfer'||z.kind==='nose'||z.kind==='boosters')&&x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h) || null; };
      this.input.on('pointermove',p=>{
        if(this._drag){
          const dy=p.y-this._drag.ly; this._drag.ly=p.y;
          // 1px of drag ≈ 0.8% propellant; up = stretch, down = shrink
          const v=benchDragProp(this._drag.seg, Math.pow(0.992, dy));
          this._drag.moved=true;
          const st=state.stages[this._drag.seg];
          const dvTot=v?fI(v.totalDv):'—';
          this.dragLabel.setText(`S${this._drag.seg+1} prop ${st.prop.toFixed(1)} t  ·  Δv ${dvTot} m/s`).setPosition(Math.min(p.x+14,VEH_W-190), p.y-10).setVisible(true);
          try{ sfxTick&&sfxTick(); }catch(e){}
          return;
        }
        const z=zoneAt(p.x,p.y);
        this.game.canvas.style.cursor = z ? (z.kind==='stage'?'ns-resize':'pointer') : 'default';
      });
      this.input.on('pointerdown',p=>{
        const z=zoneAt(p.x,p.y); if(!z) return;
        if(z.kind==='stage'){ this._drag={seg:z.seg, ly:p.y, moved:false}; }
        else { benchSelectStage(z.kind, true); }
      });
      const endDrag=()=>{ if(!this._drag) return;
        const wasClick=!this._drag.moved, seg=this._drag.seg;
        this._drag=null; this.dragLabel.setVisible(false);
        if(wasClick) benchSelectStage(seg, true); else render(); };
      this.input.on('pointerup',endDrag);
      this.input.on('pointerupoutside',endDrag);
      vehScene=this;
      this.redraw();
    }
    redraw(){
      if(vehPending) this._spec=vehPending; vehPending=null;
      if(!this._spec || !this.tex) return;
      try{ drawVehiclePreviewTo(this.tex.context, this.tex.canvas.width, this.tex.canvas.height, this._spec); this.tex.refresh(); }catch(e){}
      try{ this._layout=vehPreviewLayout(this._spec, VEH_W, VEH_H); this.drawOverlays(); }catch(e){}
    }
    // Selection ring, staging separation lines, and per-stage Δv/TWR annotations ON the rocket.
    drawOverlays(){
      const g=this.selG; if(!g) return; g.clear();
      this.ann.forEach(t=>t.destroy()); this.ann=[];
      const L=this._layout; if(!L) return;
      let cv=null; try{ cv=computeVehicle(); }catch(e){}
      const stages=L.zones.filter(z=>z.kind==='stage');
      stages.forEach((z,i)=>{
        // separation line between stages: dashed, faint
        if(i>0){ g.lineStyle(1,themeColorNum('dim'),0.55); for(let x=z.cx-z.halfW-14;x<z.cx+z.halfW+8;x+=7){ g.beginPath(); g.moveTo(x,z.bot); g.lineTo(x+4,z.bot); g.strokePath(); } }
        // annotation: Δv + TWR at ignition, tucked to the right of the segment
        const dv=cv&&cv.stageDv&&cv.stageDv[i]!=null?fI(cv.stageDv[i]):'—';
        const twr=cv&&cv.stageTwr&&cv.stageTwr[i]!=null?cv.stageTwr[i].toFixed(2):'—';
        const loss=cv&&cv.stageGravLoss&&cv.stageGravLoss[i]||0;
        const col=loss<=0?themeColor('ok'):(loss>250?themeColor('bad'):themeColor('warn'));
        const t=this.add.text(z.cx+z.halfW+10, (z.top+z.bot)/2, `S${i+1}  Δv ${dv}
     TWR ${twr}`, {fontFamily:'ui-monospace,monospace', fontSize:'13px', color:col, lineSpacing:2}).setOrigin(0,0.5).setAlpha(0.92);
        this.ann.push(t);
      });
      // selection ring
      const sel = typeof benchSelStage==='number' && benchSelStage>=0 ? stages[benchSelStage]
                : benchSelStage==='transfer' ? L.zones.find(z=>z.kind==='transfer')
                : benchSelStage==='nose' ? L.zones.find(z=>z.kind==='nose') : null;
      if(sel){ g.lineStyle(2,themeColorNum('ignite'),0.95); g.strokeRoundedRect(sel.x-2, sel.y-2, sel.w+4, sel.h+4, 5); }
      // affordance hint the first few times (until any selection has happened)
      if(benchSelStage===-1 && !state._benchTouched && stages[0]){
        const t=this.add.text(stages[0].cx, stages[0].bot+16, 'click a stage · drag to stretch tanks', {fontFamily:'ui-monospace,monospace', fontSize:'12px', color:themeColor('muted')}).setOrigin(0.5,0).setAlpha(0.8);
        this.ann.push(t);
      }
    }
  };
}
function ensureVehHost(){
  const host=$('vehHost'); if(!host) return false;
  host.style.display='block';
  const cv=$('vehiclePreview'); if(cv) cv.style.display='none';
  return true;
}
function startVehPreview(spec){
  defineVehScene();
  if(!ensureVehHost()) return false;
  try{
    vehPending=spec;
    if(!vehGame){
      vehGame=new Phaser.Game({ type:Phaser.AUTO, parent:'vehHost', width:VEH_W, height:VEH_H,
        transparent:false, banner:false, audio:{noAudio:true}, scale:{mode:Phaser.Scale.NONE}, scene:[VehScene] });
      const c=vehGame.canvas; if(c){ c.style.width='100%'; c.style.height='auto'; c.style.display='block'; c.style.borderRadius='8px'; }
    } else { resumeVehGame(); if(vehScene && vehScene.redraw) vehScene.redraw(); }
    return true;
  }catch(e){ console.warn('vehicle preview scene failed, using fallback:',e);
    const h=$('vehHost'); if(h) h.style.display='none';
    const cv=$('vehiclePreview'); if(cv) cv.style.display='block';
    return false;
  }
}
function pauseVehGame(){ if(vehGame){ try{ if(vehGame.scene.isActive('vehprev')) vehGame.scene.sleep('vehprev'); }catch(e){} } } // E0.5-A: sleep, not pause (stop render)
function resumeVehGame(){ if(vehGame){ try{ vehGame.scene.wake('vehprev'); }catch(e){} } }
/* ---------- Vehicle pop-out viewer ----------
   Lifts the bench rocket — and its live Build/Launch button — into a full-screen overlay above
   every layer, with grab-to-pan + wheel-to-zoom for a big look at the design. The rocket is
   redrawn vector-crisp at any zoom (canvas transform, not a stretched bitmap). Enter/Esc closes
   it and returns the button to its place on the bench card. */
let vehPopoutOpen=false, vpZoom=1, vpPanX=0, vpPanY=0, _vpLaunchHome=null, _vpEditorHome=null, _vpReadoutHome=null;
function drawVehPopout(){
  const stage=$('vehPopStage'), cv=$('vehPopCanvas'); if(!stage||!cv) return;
  const w=stage.clientWidth, h=stage.clientHeight; if(w<2||h<2) return;
  if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
  const ctx=cv.getContext('2d'); if(!ctx) return;
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,w,h);
  ctx.save(); ctx.translate(vpPanX,vpPanY); ctx.scale(vpZoom,vpZoom);
  let spec; try{ spec=currentVehicleSpec(); }catch(e){ ctx.restore(); return; }
  try{ drawVehiclePreviewTo(ctx, w, h, spec); }catch(e){}
  ctx.restore();
}
// User-directed pop-out sizing pass (2026-07-11): every pop-out's default view now fills ~10% more of
// the screen than before. Each pop-out's zoom transform is anchored at its content box's top-left (CSS
// transform-origin, or the canvas-translate order for the canvas-drawn ones) — a naive z>1 default would
// visually drift the content toward the bottom-right corner, so callers pair this with a compensating
// pan offset that keeps the (now-larger) content centered in the same box it used to exactly fill at z=1.
const POPOUT_ZOOM_BOOST=1.1;
function centeredZoomOffset(w,h,z){ return {x:-w*(z-1)/2, y:-h*(z-1)/2}; }
// Shared pop-out fade: every overlay fades in on open and out on close (150ms, matching scene transitions).
function fadeInScrim(ov){ if(!ov) return; ov.style.opacity='0'; requestAnimationFrame(()=>{ if(ov) ov.style.opacity='1'; }); }
function removeScrim(id){ const ov=$(id); if(!ov||!ov.parentNode) return; delete popoutPinned[id]; ov.id=''; ov.style.opacity='0'; setTimeout(()=>{ if(ov.parentNode) ov.parentNode.removeChild(ov); },170); }
const popoutPinned={};
function popoutIsPinned(id){ return !!popoutPinned[id]; }
function togglePopoutPin(id){
  popoutPinned[id]=!popoutPinned[id]; const ov=$(id); if(!ov) return;
  ov.classList.toggle('popout-pinned',popoutPinned[id]);
  const b=ov.querySelector&&ov.querySelector('.popout-pin'); if(b){ b.classList.toggle('pinned',popoutPinned[id]); b.textContent=popoutPinned[id]?'📌 Pinned':'📌 Pin'; }
}
// Shared desktop-window affordances for every pop-out. The title bar drags, the lower-right grip
// resizes, and a pinned window stops dimming/blocking the game beneath it.
function enablePopoutWindow(id){
  const ov=$(id); if(!ov||ov._windowReady||!ov.firstElementChild||!document.createElement) return;
  const panel=document.createElement('section'); panel.className='popout-window'; panel.dataset.popoutId=id;
  while(ov.firstChild) panel.appendChild(ov.firstChild);
  const bar=panel.querySelector&&panel.querySelector('.vehpop-bar');
  if(bar){ const actions=document.createElement('span'); actions.className='popout-actions'; actions.innerHTML=`<button class="vehpop-x popout-pin" type="button" title="Pin this window over the game">📌 Pin</button>`; bar.appendChild(actions); const pin=actions.querySelector('.popout-pin'); if(pin) pin.addEventListener('click',()=>togglePopoutPin(id)); }
  const grip=document.createElement('span'); grip.className='popout-resize'; panel.appendChild(grip); ov.appendChild(panel); ov._windowReady=true;
  const place=()=>{ const r=panel.getBoundingClientRect(); if(panel.style.position!=='absolute'){ panel.style.position='absolute'; panel.style.left=r.left+'px'; panel.style.top=r.top+'px'; } return r; };
  let drag=null;
  if(bar) bar.addEventListener('pointerdown',e=>{ if(e.target&&e.target.closest&&e.target.closest('button')) return; const r=place(); drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top}; try{bar.setPointerCapture(e.pointerId);}catch(_){}; });
  if(bar) bar.addEventListener('pointermove',e=>{ if(!drag) return; panel.style.left=Math.max(0,drag.left+e.clientX-drag.x)+'px'; panel.style.top=Math.max(0,drag.top+e.clientY-drag.y)+'px'; });
  if(bar) ['pointerup','pointercancel'].forEach(k=>bar.addEventListener(k,()=>{drag=null;}));
  let size=null;
  grip.addEventListener('pointerdown',e=>{ const r=place(); size={x:e.clientX,y:e.clientY,w:r.width,h:r.height}; try{grip.setPointerCapture(e.pointerId);}catch(_){}; e.preventDefault(); });
  grip.addEventListener('pointermove',e=>{ if(!size) return; panel.style.width=Math.max(440,size.w+e.clientX-size.x)+'px'; panel.style.height=Math.max(300,size.h+e.clientY-size.y)+'px'; });
  ['pointerup','pointercancel'].forEach(k=>grip.addEventListener(k,()=>{size=null;}));
}
// only one pop-out is open at a time — opening any closes the rest (they cross-fade)
function closeOtherPopouts(keep){
  if(keep!=='veh' && vehPopoutOpen && !popoutIsPinned('vehPopout')) closeVehPopout();
  if(keep!=='stn' && stnPopoutOpen && !popoutIsPinned('stnPopout')) closeStationPopout();
  if(keep!=='base' && basePopoutOpen && !popoutIsPinned('basePopout')) closeBasePopout();
  if(keep!=='earth' && earthPopoutOpen && !popoutIsPinned('earthPopout')) closeEarthPopout();
  if(keep!=='cc' && ccPopoutOpen && !popoutIsPinned('ccPopout')) closeCCPopout();
  if(keep!=='contracts' && contractsPopoutOpen && !popoutIsPinned('contractsPopout')) closeContractsPopout();
}
function openVehPopout(){
  if(hangar) return openHangar(); // the hangar is the builder; the flat pop-out is for computers without 3D
  if(vehPopoutOpen) return; vehPopoutOpen=true; closeOtherPopouts('veh'); vpZoom=POPOUT_ZOOM_BOOST; vpPanX=0; vpPanY=0;
  let title='Vehicle'; try{ title=(curLivery().name||'').trim() || (curMission()?curMission().name:'Vehicle'); }catch(e){}
  const ov=document.createElement('div'); ov.className='vehpop-scrim'; ov.id='vehPopout';
  ov.innerHTML=`<div class="vehpop-bar">
      <span class="vehpop-title">🚀 ${esc(title)}</span>
      <div class="vehpop-launchhost" id="vehPopLaunchHost"></div>
      <span class="vehpop-hint">drag to pan · scroll to zoom · double-click reset · Esc/Enter to close</span>
      <button class="vehpop-x" onclick="closeVehPopout()">✕ Close</button>
    </div>
    <div class="vehpop-body">
      <aside class="vehpop-stats wide left" id="vehPopEditor"></aside>
      <div class="vehpop-stage" id="vehPopStage"><canvas id="vehPopCanvas"></canvas></div>
      <aside class="vehpop-stats" id="vehPopStats"></aside>
    </div>`;
  document.body.appendChild(ov); enablePopoutWindow('vehPopout'); fadeInScrim(ov);
  // move the LIVE Build/Launch node into the bar, remembering its home so we can restore it exactly
  const host=$('benchLaunch');
  if(host){ _vpLaunchHome={parent:host.parentNode, next:host.nextSibling}; $('vehPopLaunchHost').appendChild(host); }
  // User-directed (2026-07-11): the pop-out hosts the FULL live Design Bench editor, not a read-only
  // stats summary — move the real editor-tabs subtree LEFT of the rocket and the real readout card
  // RIGHT of it (same ids/handlers, render() keeps populating them wherever they live), so you can
  // manipulate the vehicle on the left and read the mission-fit results on the right while the rocket
  // itself stays visible in the middle. Homes remembered to restore exactly on close.
  const ep=$('benchEditorPanel'); const epHost=$('vehPopEditor');
  if(ep && epHost){ _vpEditorHome={parent:ep.parentNode, next:ep.nextSibling}; epHost.appendChild(ep); }
  const rc=$('readoutCard'); const rcHost=$('vehPopStats');
  if(rc && rcHost){ _vpReadoutHome={parent:rc.parentNode, next:rc.nextSibling}; rcHost.appendChild(rc); }
  initVehPopZoom();
  drawVehPopout();
  window.addEventListener('resize', drawVehPopout);
}
function closeVehPopout(){
  if(!vehPopoutOpen) return; vehPopoutOpen=false;
  window.removeEventListener('resize', drawVehPopout);
  const host=$('benchLaunch');
  if(host && _vpLaunchHome && _vpLaunchHome.parent){ _vpLaunchHome.parent.insertBefore(host, _vpLaunchHome.next); } // back to its bench spot
  _vpLaunchHome=null;
  const rc=$('readoutCard');
  if(rc && _vpReadoutHome && _vpReadoutHome.parent){ _vpReadoutHome.parent.insertBefore(rc, _vpReadoutHome.next); }
  _vpReadoutHome=null;
  const ep=$('benchEditorPanel');
  if(ep && _vpEditorHome && _vpEditorHome.parent){ _vpEditorHome.parent.insertBefore(ep, _vpEditorHome.next); }
  _vpEditorHome=null;
  removeScrim('vehPopout');
}
function initVehPopZoom(){
  const stage=$('vehPopStage'); if(!stage) return;
  let drag=false, lx=0, ly=0;
  stage.addEventListener('wheel',e=>{ e.preventDefault(); const r=stage.getBoundingClientRect(), cx=e.clientX-r.left, cy=e.clientY-r.top, z0=vpZoom;
    vpZoom=Math.min(8,Math.max(0.4, vpZoom*(e.deltaY<0?1.12:0.89)));
    vpPanX=cx-(cx-vpPanX)*(vpZoom/z0); vpPanY=cy-(cy-vpPanY)*(vpZoom/z0); drawVehPopout(); },{passive:false});
  stage.addEventListener('pointerdown',e=>{ drag=true; lx=e.clientX; ly=e.clientY; stage.classList.add('grabbing'); try{stage.setPointerCapture(e.pointerId);}catch(_){}});
  stage.addEventListener('pointermove',e=>{ if(!drag) return; vpPanX+=e.clientX-lx; vpPanY+=e.clientY-ly; lx=e.clientX; ly=e.clientY; drawVehPopout(); });
  const end=()=>{ drag=false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup',end); stage.addEventListener('pointercancel',end);
  const resetCentered=()=>{ vpZoom=POPOUT_ZOOM_BOOST; const r=stage.getBoundingClientRect(), off=centeredZoomOffset(r.width,r.height,vpZoom); vpPanX=off.x; vpPanY=off.y; drawVehPopout(); };
  stage.addEventListener('dblclick', resetCentered);
  resetCentered(); // establishes the boosted, centered default view (called once at open, mirrors initSvgPopZoom)
}
/* ---------- Station pop-out viewer ----------
   Same overlay chrome (reuses the .vehpop-* styles) for the Station Bench: the annotated module
   SVG (vector-crisp at any zoom) with grab-to-pan + wheel-to-zoom via a CSS transform, and the
   module's engineering stats on the right. Enter/Esc closes. */
// Generic SVG pop-out pan/zoom: drag to pan, wheel to zoom toward the cursor, double-click reset.
// Transforms the zoom wrapper (SVG stays vector-crisp). State is a {z,x,y} object owned by the caller.
function initSvgPopZoom(stageId, zoomId, st){
  const stage=$(stageId); if(!stage) return;
  const apply=()=>{ const z=$(zoomId); if(z) z.style.transform=`translate(${st.x}px,${st.y}px) scale(${st.z})`; };
  let down=false, drag=false, lx=0, ly=0, sx=0, sy=0, pid=null;
  stage.addEventListener('wheel',e=>{ e.preventDefault(); const r=stage.getBoundingClientRect(), cx=e.clientX-r.left, cy=e.clientY-r.top, z0=st.z;
    st.z=Math.min(18,Math.max(0.3, st.z*(e.deltaY<0?1.12:0.89)));
    st.x=cx-(cx-st.x)*(st.z/z0); st.y=cy-(cy-st.y)*(st.z/z0); apply(); },{passive:false});
  // Don't capture the pointer on a plain click — only once it's clearly a drag — so clicks reach the SVG
  // bodies' onclick (selectBody). Capturing on pointerdown would redirect the click to the stage.
  stage.addEventListener('pointerdown',e=>{ down=true; drag=false; lx=sx=e.clientX; ly=sy=e.clientY; pid=e.pointerId; });
  stage.addEventListener('pointermove',e=>{ if(!down) return;
    if(!drag){ if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)<5) return; drag=true; stage.classList.add('grabbing'); try{stage.setPointerCapture(pid);}catch(_){} }
    st.x+=e.clientX-lx; st.y+=e.clientY-ly; lx=e.clientX; ly=e.clientY; apply(); });
  const end=()=>{ down=false; drag=false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup',end); stage.addEventListener('pointercancel',end);
  const resetCentered=()=>{ const r=stage.getBoundingClientRect(); st.z=POPOUT_ZOOM_BOOST; const off=centeredZoomOffset(r.width,r.height,st.z); st.x=off.x; st.y=off.y; apply(); };
  stage.addEventListener('dblclick', resetCentered);
  // Slice B (2026-07-24): keyboard pan/zoom, same math as the mouse handlers above, exposed on `st`
  // itself (not the private `apply` closure) so a shared document-level keydown listener can drive
  // any open SVG popout — map or station — without reaching into this function's internals.
  st.keyPan=(dx,dy)=>{ st.x+=dx; st.y+=dy; apply(); };
  st.keyZoom=(mult)=>{ const r=stage.getBoundingClientRect(), cx=r.width/2, cy=r.height/2, z0=st.z;
    st.z=Math.min(18,Math.max(0.3, st.z*mult));
    st.x=cx-(cx-st.x)*(st.z/z0); st.y=cy-(cy-st.y)*(st.z/z0); apply(); };
  resetCentered(); // establishes the boosted, centered default view (was a bare apply() at z:1)
}
let stnPopoutOpen=false, basePopoutOpen=false, stnPop={z:1,x:0,y:0}, basePop={z:1,x:0,y:0};
// Slice B (2026-07-24): shared by any SVG popout (map, station) via their initSvgPopZoom `st` object.
// st.x/st.y are a CONTENT offset (not a camera position), so a keyboard "d" (move the view right —
// the inverse of what a rightward drag does, since dragging right pans content to follow the finger)
// shifts content LEFT, not right; signs below are the inverse of the pointermove handler's dx/dy.
function svgPopKeyNav(st, key){
  if(!st || !st.keyPan) return false;
  const panStep=40;
  if(key==='w'||key==='ArrowUp'){ st.keyPan(0,panStep); }
  else if(key==='s'||key==='ArrowDown'){ st.keyPan(0,-panStep); }
  else if(key==='a'||key==='ArrowLeft'){ st.keyPan(panStep,0); }
  else if(key==='d'||key==='ArrowRight'){ st.keyPan(-panStep,0); }
  else if(key==='q'||key==='-'||key==='_'){ st.keyZoom(0.88); }
  else if(key==='e'||key==='='||key==='+'){ st.keyZoom(1.14); }
  else return false;
  return true;
}
function assemblyPopoutInfo(sceneId){
  const isStation=sceneId==='station', prefix=isStation?'stn':'base';
  const view=isStation ? stationCurrentView() : baseCurrentView();
  const cur=view.isDraft && !isStation ? {def:facilityById(BASE_DRAFT_FACID[baseDraftBody()]),fs:baseDraftFs(baseDraftBody())} : view.cur;
  const title=view.isDraft ? `${isStation?'Station':'Base'} — Blueprint` : cur.def.name;
  return {sceneId,isStation,prefix,view,cur,title,icon:isStation?'⬡':'⛰'};
}
function assemblyPopoutArt(info){ return info.isStation ? renderStationStackSVG(900,560,info.cur) : renderBaseSurfaceSVG(900,560,info.cur,false); }
function assemblyPopoutStats(info){
  if(info.view.isDraft) return info.isStation ? stationDraftStatsHTML(stationDraftFs()) : baseDraftStatsHTML();
  return info.isStation ? renderStationFacilityStats(info.view.built,info.cur) : renderStationFacilityStats(info.view.built,info.cur,state.baseFocus,'setBaseFocus');
}
function assemblyPopoutIds(info){ const p=info.prefix; return {overlay:`${p}Popout`,title:`${p}PopTitle`,stage:`${p}PopStage`,zoom:`${p}PopZoom`,stats:`${p}PopStats`}; }
function assemblyPopoutIsOpen(sceneId){ return sceneId==='station' ? stnPopoutOpen : basePopoutOpen; }
function setAssemblyPopoutOpen(sceneId,v){ if(sceneId==='station') stnPopoutOpen=v; else basePopoutOpen=v; }
function assemblyPopoutState(sceneId){ return sceneId==='station' ? stnPop : basePop; }
function setAssemblyPopoutState(sceneId,v){ if(sceneId==='station') stnPop=v; else basePop=v; }
function openAssemblyPopout(sceneId){
  if(assemblyPopoutIsOpen(sceneId)) return;
  const info=assemblyPopoutInfo(sceneId), ids=assemblyPopoutIds(info), closeFn=sceneId==='station'?'closeStationPopout':'closeBasePopout';
  setAssemblyPopoutOpen(sceneId,true); closeOtherPopouts(info.isStation?'stn':'base'); setAssemblyPopoutState(sceneId,{z:1,x:0,y:0});
  const ov=document.createElement('div'); ov.className='vehpop-scrim'; ov.id=ids.overlay;
  ov.innerHTML=`<div class="vehpop-bar">
      <span class="vehpop-title" id="${ids.title}">${info.icon} ${esc(info.title)}</span>
      <span class="vehpop-hint">drag to pan · scroll to zoom · WASD/arrows to nudge · double-click reset · Esc/Enter to close</span>
      <button class="vehpop-x" onclick="${closeFn}()">✕ Close</button>
    </div>
    <div class="vehpop-body">
      <div class="vehpop-stage" id="${ids.stage}"><div id="${ids.zoom}" style="position:absolute;inset:0;transform-origin:0 0;display:flex;align-items:center;justify-content:center">${assemblyPopoutArt(info)}</div></div>
      <aside class="vehpop-stats" id="${ids.stats}"></aside>
    </div>`;
  document.body.appendChild(ov); enablePopoutWindow(ids.overlay); fadeInScrim(ov);
  const stats=$(ids.stats); if(stats) stats.innerHTML=assemblyPopoutStats(info);
  initSvgPopZoom(ids.stage,ids.zoom,assemblyPopoutState(sceneId));
}
function closeAssemblyPopout(sceneId){
  if(!assemblyPopoutIsOpen(sceneId)) return;
  setAssemblyPopoutOpen(sceneId,false); removeScrim(assemblyPopoutIds(assemblyPopoutInfo(sceneId)).overlay);
}
// Refreshes only the pop-out's read-only projection. The main renderer remains the sole owner of
// facility state and palette actions, so opening a pop-out never duplicates simulation state.
function refreshAssemblyPopout(sceneId){
  if(!assemblyPopoutIsOpen(sceneId)) return;
  const info=assemblyPopoutInfo(sceneId), ids=assemblyPopoutIds(info);
  const title=$(ids.title); if(title) title.textContent=info.icon+' '+info.title;
  const zoom=$(ids.zoom); if(zoom) zoom.innerHTML=assemblyPopoutArt(info);
  const stats=$(ids.stats); if(stats) stats.innerHTML=assemblyPopoutStats(info);
}
function openStationPopout(){ openAssemblyPopout('station'); }
function closeStationPopout(){ closeAssemblyPopout('station'); }
function refreshStationPopout(){ refreshAssemblyPopout('station'); }
function openBasePopout(){ openAssemblyPopout('base'); }
function closeBasePopout(){ closeAssemblyPopout('base'); }
function refreshBasePopout(){ refreshAssemblyPopout('base'); }
/* ---------- Live Earth pop-out ----------
   A dedicated, animated globe: a rotating surface (coarse but recognisable continents over ocean) with a
   moving day/night terminator, on its own full-screen overlay with grab-pan/wheel-zoom. drawEarthOrbits()
   is the seam where stations, LEO satellites, and fuel depots will be drawn from game state later. */
const _DEG=Math.PI/180;
// Continent outlines as [lon,lat] rings (degrees) — hand-simplified but recognisable (Florida, Baja,
// the Brazil bulge, the Horn of Africa, the Indian subcontinent, Scandinavia, etc.). Not cartographic.
const EARTH_LANDS=[
  // North America — Alaska, arctic, Hudson Bay notch, east coast, Florida, Gulf, Central America, Pacific
  [[-166,68],[-160,71],[-140,70],[-128,70],[-110,69],[-95,70],[-90,72],[-82,73],[-78,67],[-80,62],[-71,60],[-64,60],[-56,53],[-55,47],[-65,45],[-70,42],[-74,40],[-76,36],[-81,31],[-80,27],[-80,25],[-83,29],[-88,30],[-92,29],[-95,29],[-97,26],[-95,22],[-95,18],[-88,15],[-83,9],[-87,13],[-95,16],[-104,19],[-110,23],[-114,29],[-117,33],[-121,35],[-123,38],[-124,42],[-124,47],[-126,50],[-131,54],[-138,58],[-146,60],[-152,59],[-158,56],[-162,58]],
  // South America — Caribbean, Brazil bulge, Río de la Plata, Patagonia tip, Andes coast
  [[-78,8],[-72,11],[-64,10],[-60,5],[-50,0],[-44,-2],[-38,-6],[-37,-9],[-39,-13],[-41,-18],[-44,-23],[-48,-26],[-54,-34],[-58,-38],[-63,-41],[-66,-45],[-69,-52],[-74,-52],[-73,-45],[-72,-40],[-71,-33],[-71,-24],[-75,-15],[-79,-8],[-81,-4],[-80,2]],
  // Africa — Senegal, Maghreb, Nile, Horn of Africa, Mozambique, Cape, Gulf of Guinea
  [[-16,15],[-17,21],[-13,26],[-9,30],[-5,35],[0,36],[10,37],[16,33],[24,32],[32,31],[34,27],[36,22],[38,18],[40,15],[43,12],[48,12],[51,11],[49,5],[44,2],[41,-4],[40,-11],[35,-18],[33,-25],[27,-33],[20,-35],[16,-29],[13,-22],[12,-17],[10,-5],[9,2],[5,5],[-4,5],[-8,4],[-13,9]],
  // Europe — Iberia, France, Scandinavia, Baltic, Italy boot, Balkans, Greece
  [[-10,37],[-9,43],[-4,44],[0,49],[2,51],[-2,52],[2,54],[8,54],[8,57],[6,58],[5,61],[8,63],[14,67],[20,70],[26,71],[30,67],[28,61],[24,57],[20,55],[14,54],[12,55],[10,50],[13,46],[18,42],[16,40],[19,40],[24,40],[23,37],[15,40],[12,38],[6,40],[0,41],[-4,37]],
  // Asia — Urals, Siberia, Kamchatka, China coast, SE Asia, India, Arabia, Anatolia, Caspian
  [[30,67],[45,66],[60,69],[73,72],[90,76],[105,77],[125,74],[140,73],[155,71],[168,69],[171,66],[162,61],[160,58],[155,56],[145,57],[138,54],[140,51],[135,44],[130,42],[127,39],[122,40],[121,37],[122,31],[118,24],[110,21],[106,16],[108,11],[105,9],[101,7],[100,13],[97,16],[94,18],[92,21],[88,22],[84,19],[80,13],[77,8],[73,16],[71,21],[67,24],[62,25],[57,25],[57,22],[54,18],[52,15],[45,13],[43,16],[40,22],[35,30],[36,36],[40,39],[46,40],[50,44],[48,48],[52,53],[58,55],[56,62],[48,64],[38,66]],
  // Australia
  [[114,-22],[122,-18],[126,-14],[131,-12],[137,-12],[140,-17],[143,-12],[146,-18],[149,-21],[153,-26],[151,-32],[148,-37],[143,-39],[139,-37],[137,-35],[132,-32],[126,-32],[123,-34],[118,-35],[115,-33],[114,-28]],
  // Greenland
  [[-45,60],[-42,64],[-32,68],[-24,71],[-19,74],[-22,77],[-30,81],[-42,83],[-55,82],[-60,77],[-53,72],[-50,68],[-48,64]],
  // Britain & Ireland, Japan, Madagascar, New Zealand, Indonesia (Sumatra/Java/Borneo)
  [[-8,51],[-5,50],[-2,53],[-3,57],[-6,58],[-7,55],[-10,54],[-9,52]],
  [[133,34],[136,35],[138,37],[141,40],[143,43],[141,39],[138,36],[135,34]],
  [[44,-16],[49,-13],[50,-20],[47,-25],[44,-22]],
  [[167,-46],[171,-44],[174,-41],[178,-38],[176,-41],[173,-43],[170,-46]],
  [[95,5],[100,1],[105,-6],[114,-8],[119,-9],[123,-4],[117,-2],[110,-7],[103,0],[98,3]],
];
// The expanded Earth view deliberately shares the Solar Map's packaged day-side albedo rather
// than maintaining a second, hand-drawn planet.  It stays optional: the vector globe below is a
// useful offline/loading fallback and keeps this canvas scene resilient if an asset is unavailable.
let earthPopSkin=null, earthPopSkinLoading=false;
function earthPopSkinSource(){
  const embedded=(typeof window!=='undefined' && window.__OV_TEXTURE_DATA__);
  return (embedded&&embedded.earth) || MAP3D_TEXTURE_ASSET.earth;
}
function earthPopSkinTextureX(longitude, width){
  // Packaged equirectangular maps begin at −180° on their left edge (not at Greenwich).
  return ((((longitude+180)%360)+360)%360)/360*width;
}
function ensureEarthPopSkin(){
  if(earthPopSkin || earthPopSkinLoading || typeof Image==='undefined') return;
  const src=earthPopSkinSource(); if(!src) return;
  earthPopSkinLoading=true;
  const image=new Image();
  image.onload=()=>{ earthPopSkin=image; earthPopSkinLoading=false; };
  image.onerror=()=>{ earthPopSkinLoading=false; };
  image.src=src;
}
function drawEarthPopSkin(ctx,cx,cy,R,center){
  const image=earthPopSkin;
  if(!image || !image.naturalWidth || !image.naturalHeight || !ctx.drawImage) return false;
  // A set of narrow longitude strips turns the equirectangular Solar Map skin into a readable
  // orthographic globe.  The denser center / compressed limb also makes manual rotation feel like
  // a world turning, rather than a flat image sliding behind a circular mask.
  const iw=image.naturalWidth, ih=image.naturalHeight, stripe=Math.max(1,Math.round(R/105));
  ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,R,0,7); ctx.clip();
  for(let x=-R;x<R;x+=stripe){
    const u=Math.max(-1,Math.min(1,(x+stripe*.5)/R));
    const lon=center+Math.asin(u)/_DEG;
    const sx=earthPopSkinTextureX(lon,iw);
    ctx.drawImage(image,sx,0,1,ih,cx+x,cy-R,stripe+0.7,R*2);
  }
  ctx.restore();
  return true;
}
function drawEarthOrbits(ctx,cx,cy,R,t){
  // SEAM — orbital infrastructure (stations, LEO satellites, fuel depots) will render here from state.
  ctx.save();
  ctx.strokeStyle='rgba(180,210,240,0.16)'; ctx.setLineDash([4,7]); ctx.lineWidth=1;
  ctx.beginPath(); ctx.ellipse(cx,cy,R*1.24,R*0.42,0,0,7); ctx.stroke(); // inclined LEO ring (placeholder)
  ctx.setLineDash([]);
  for(let i=0;i<5;i++){ const a=t*0.35+i*1.2566, x=cx+Math.cos(a)*R*1.24, y=cy+Math.sin(a)*R*0.42;
    ctx.fillStyle='rgba(220,235,250,0.85)'; ctx.fillRect(x-1.4,y-1.4,2.8,2.8); }
  ctx.restore();
}
function drawEarthGlobe(ctx,cx,cy,R,center,sunLon,tilt){
  ensureEarthPopSkin();
  const T=(tilt==null?0.33:tilt), cosT=Math.cos(T), sinT=Math.sin(T); // axial tilt (oscillates so both poles come into view)
  // Orthographic projection of the hemisphere centred on longitude `center`. East → screen +x (right),
  // north → screen +y (up); a point is front-facing when depth z ≥ 0 (within 90° of the centre meridian).
  const P=(lon,lat)=>{ const la=lat*_DEG, dlo=(lon-center)*_DEG; let x=Math.cos(la)*Math.sin(dlo), y=Math.sin(la), z=Math.cos(la)*Math.cos(dlo);
    const y2=y*cosT - z*sinT, z2=y*sinT + z*cosT; return {x, y:y2, z:z2}; };
  // ocean
  const og=ctx.createRadialGradient(cx-R*0.35,cy-R*0.35,R*0.1,cx,cy,R);
  og.addColorStop(0,'#2f7fc0'); og.addColorStop(0.6,'#1d5a96'); og.addColorStop(1,'#0c2c4e');
  ctx.fillStyle=og; ctx.beginPath(); ctx.arc(cx,cy,R,0,7); ctx.fill();
  const hasSkin=drawEarthPopSkin(ctx,cx,cy,R,center);
  // continents (clipped to the disc; back-facing vertices clamp to the limb)
  ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,R,0,7); ctx.clip();
  if(!hasSkin) for(const poly of EARTH_LANDS){
    const pts=poly.map(([lon,lat])=>P(lon,lat)); if(!pts.some(p=>p.z>=0)) continue;
    ctx.beginPath();
    pts.forEach((p,i)=>{ let sx,sy; if(p.z>=0){ sx=cx+p.x*R; sy=cy-p.y*R; } else { const m=Math.hypot(p.x,p.y)||1e-6; sx=cx+p.x/m*R; sy=cy-p.y/m*R; } i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy); });
    ctx.closePath(); ctx.fillStyle='#3f8a44'; ctx.fill();
  }
  // polar ice caps — true spherical caps (Arctic sea ice; Antarctica), shown when that pole faces us
  const drawCap=(lat,fill)=>{ ctx.beginPath(); for(let i=0;i<=36;i++){ const p=P(i*10, lat+Math.sin(i*0.9)*2.2); let sx,sy; if(p.z>=0){ sx=cx+p.x*R; sy=cy-p.y*R; } else { const m=Math.hypot(p.x,p.y)||1e-6; sx=cx+p.x/m*R; sy=cy-p.y/m*R; } i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy); } ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); };
  if(P(0,90).z>0.12) drawCap(74,'rgba(240,247,255,0.93)');    // Arctic sea ice
  if(P(0,-90).z>0.12) drawCap(-68,'rgba(232,240,250,0.96)');  // Antarctica
  ctx.restore();
  // day/night terminator — radial darkening from the sub-solar point (drifts as the sun longitude advances)
  const su=P(sunLon, 8); const ssx=cx+su.x*R, ssy=cy-su.y*R;
  ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,R,0,7); ctx.clip();
  const ng=ctx.createRadialGradient(ssx,ssy,R*0.1, ssx,ssy,R*2.3);
  ng.addColorStop(0,'rgba(4,8,20,0)'); ng.addColorStop(0.52,'rgba(4,8,20,0)'); ng.addColorStop(0.74,'rgba(3,6,16,0.72)'); ng.addColorStop(1,'rgba(2,4,12,0.9)');
  ctx.fillStyle=ng; ctx.fillRect(cx-R,cy-R,2*R,2*R);
  const hg=ctx.createRadialGradient(ssx,ssy,0, ssx,ssy,R*0.95); hg.addColorStop(0,'rgba(255,250,235,0.16)'); hg.addColorStop(1,'rgba(255,250,235,0)');
  ctx.fillStyle=hg; ctx.fillRect(cx-R,cy-R,2*R,2*R);
  ctx.restore();
  // atmosphere rim
  ctx.lineWidth=Math.max(2,R*0.05); ctx.strokeStyle='rgba(120,180,255,0.35)'; ctx.beginPath(); ctx.arc(cx,cy,R+R*0.012,0,7); ctx.stroke();
  ctx.lineWidth=Math.max(4,R*0.12); ctx.strokeStyle='rgba(90,150,235,0.10)'; ctx.beginPath(); ctx.arc(cx,cy,R+R*0.06,0,7); ctx.stroke();
  // Cape Canaveral marker (28.4°N, 80.6°W) — clickable hot-spot that jumps to Mission Control
  const cape=P(-80.6,28.4);
  if(cape.z>=0.04){
    const mx=cx+cape.x*R, my=cy-cape.y*R, mr=Math.max(3.4,R*0.026);
    const pulse=0.5+0.5*Math.sin((typeof ccNow==='function'?ccNow():Date.now())/280);
    ctx.save();
    ctx.beginPath(); ctx.arc(mx,my,mr*(1.8+pulse*0.9),0,7); ctx.fillStyle=`rgba(255,196,72,${0.20+pulse*0.18})`; ctx.fill();
    ctx.beginPath(); ctx.arc(mx,my,mr,0,7); ctx.fillStyle='#ffcb45'; ctx.fill();
    ctx.lineWidth=Math.max(1,R*0.006); ctx.strokeStyle='#7a4a06'; ctx.stroke();
    ctx.font=`600 ${Math.max(10,R*0.055)}px system-ui,sans-serif`; ctx.textBaseline='middle';
    const lx=mx+mr*2.0; ctx.fillStyle='rgba(8,12,22,0.6)';
    const lbl='Cape Canaveral', tw=ctx.measureText(lbl).width;
    ctx.fillRect(lx-3,my-Math.max(7,R*0.05),tw+6,Math.max(14,R*0.1));
    ctx.fillStyle='#ffe6a6'; ctx.fillText(lbl,lx,my+1);
    ctx.restore();
    _capeLocal={x:mx,y:my,r:mr,visible:true};
  } else _capeLocal={visible:false};
  // #45: ground track for the mission currently selected on the bench, if it specifies an inclination.
  // Pass 0 (solid) is anchored at the Cape; later passes (dashed, fading) drift west — a flavor
  // preview of the next couple orbits, not a precise prediction (see groundTrackPasses, sim.js).
  const gtM=(typeof missionById==='function')&&missionById(state.activeMission);
  if(gtM && gtM.inclination!=null){
    const passes=groundTrackPasses(gtM.inclination, -80.6, 3);
    passes.forEach((seg,pi)=>{
      ctx.save();
      ctx.lineWidth=Math.max(1.1,R*0.009);
      ctx.strokeStyle=`rgba(255,120,90,${pi===0?0.95:0.5-pi*0.12})`;
      if(pi>0) ctx.setLineDash([Math.max(2,R*0.02),Math.max(2,R*0.02)]);
      ctx.beginPath();
      let drawing=false;
      seg.forEach(({lon,lat})=>{
        const p=P(lon,lat);
        if(p.z<0){ drawing=false; return; }
        const sx=cx+p.x*R, sy=cy-p.y*R;
        if(!drawing){ ctx.moveTo(sx,sy); drawing=true; } else ctx.lineTo(sx,sy);
      });
      ctx.stroke();
      ctx.restore();
    });
  }
  drawEarthOrbits(ctx,cx,cy,R,center*_DEG);
}
let _capeLocal={visible:false};
function earthPopInfoHTML(){
  const gtM=missionById(state.activeMission);
  const gtCaption = (gtM && gtM.inclination!=null)
    ? `<div class="dim" style="font-size:12px;margin-bottom:6px">🛰 Ground track shown for <b>${esc(gtM.name)}</b> (${gtM.inclination}° inclination) — solid = current pass, dashed = next two, drifting west as Earth turns beneath the orbit.</div>`
    : '';
  return `<h4>Home World</h4>
    ${gtCaption}
    <div class="dim" style="font-size:12px;margin-bottom:6px">Live globe — <b>drag to spin</b> it east/west; <b>Auto-spin</b> toggles the idle rotation. The 🟡 marker is <b>Cape Canaveral</b> — click it to jump to Mission Control. Orbital infrastructure (stations, LEO satellites, fuel depots) will be represented in orbit here as it's built. <b>(Preview)</b></div>
    <button class="btn" style="width:100%;margin-bottom:8px" onclick="earthGoToCape()">🟡 Go to Cape Canaveral — Mission Control</button>
    ${planRead(()=>worldBodyHTML('earth'))}`;
}
let earthPopoutOpen=false, earthAnim=null, earthT0=0, earthLoopT=null, earthPop={z:1,x:0,y:0};
// Manual-spin view: `lon` is the centre meridian (driven by drag, or auto-advanced when `auto`).
let earthView={lon:-80,auto:true}, earthLastT=0, earthCapeHit={visible:false};
function earthLoop(){
  if(!earthPopoutOpen){ earthAnim=null; return; }
  const cv=$('earthPopCanvas'), stage=$('earthPopStage');
  if(cv&&stage){ const w=stage.clientWidth, h=stage.clientHeight;
    if(w>1&&h>1){ if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
      const ctx=cv.getContext('2d');
      if(ctx){ const now=ccNow();
        // Gate 6 F6: dt=0 under reduced motion freezes both auto-spin (earthView.lon) and the
        // terminator sweep (t passed to drawEarthGlobe below) at whatever position they were
        // last in. The ground-track overlay is inclination-based (groundTrackPasses), not
        // time-based, so it renders correctly either way -- nothing informational is hidden.
        let dt=reducedMotion() ? 0 : (now-(earthLastT||now))/1000; earthLastT=now; if(dt>0.1) dt=0.1;
        if(!reducedMotion()) earthLoopT=(earthLoopT||0)+dt; else if(earthLoopT==null) earthLoopT=(now-earthT0)/1000;
        const t=earthLoopT;
        if(earthView.auto) earthView.lon += dt*9; // ~9°/s auto-spin when enabled
        ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='#05080f'; ctx.fillRect(0,0,w,h);
        const rnd=mulberry(424242); for(let i=0;i<90;i++){ const x=rnd()*w, y=rnd()*h, tw=0.3+0.5*Math.abs(Math.sin(t*1.1+i)); ctx.fillStyle=`rgba(220,230,255,${(tw*0.5).toFixed(2)})`; ctx.fillRect(x,y,1.1,1.1); }
        const R=Math.min(w,h)*0.30;
        ctx.save(); ctx.translate(w/2+earthPop.x, h/2+earthPop.y); ctx.scale(earthPop.z,earthPop.z);
        drawEarthGlobe(ctx,0,0,R, earthView.lon, t*1.5, 0.2); // drag spins `lon`; sun drifts → terminator sweeps; fixed gentle tilt
        ctx.restore();
        // project the Cape marker into stage coords for hit-testing (globe-local → screen)
        if(_capeLocal && _capeLocal.visible){ earthCapeHit={ x:w/2+earthPop.x+_capeLocal.x*earthPop.z, y:h/2+earthPop.y+_capeLocal.y*earthPop.z, r:_capeLocal.r*earthPop.z, visible:true }; }
        else earthCapeHit={visible:false};
      } } }
  earthAnim=requestAnimationFrame(earthLoop);
}
function openEarthPopout(){
  if(earthPopoutOpen) return;
  closeOtherPopouts('earth');
  earthPopoutOpen=true; earthPop={z:POPOUT_ZOOM_BOOST,x:0,y:0}; earthView={lon:-80,auto:true}; earthLastT=0; earthLoopT=null; earthT0=ccNow(); state.selectedBody='earth';
  const ov=document.createElement('div'); ov.className='vehpop-scrim'; ov.id='earthPopout';
  ov.innerHTML=`<div class="vehpop-bar">
      <span class="vehpop-title">🌍 Earth</span>
      <span class="vehpop-hint">drag to spin · scroll to zoom · click 🟡 Cape Canaveral → Mission Control · Esc/Enter to close</span>
      <button class="vehpop-x" id="earthRotBtn" style="margin-right:8px" onclick="toggleEarthRot()"></button>
      <button class="vehpop-x" onclick="closeEarthPopout()">✕ Close</button>
    </div>
    <div class="vehpop-body">
      <div class="vehpop-stage" id="earthPopStage"><canvas id="earthPopCanvas"></canvas></div>
      <aside class="vehpop-stats" id="earthPopInfo"></aside>
    </div>`;
  document.body.appendChild(ov); enablePopoutWindow('earthPopout'); fadeInScrim(ov);
  const inf=$('earthPopInfo'); if(inf) inf.innerHTML=earthPopInfoHTML();
  initEarthPopZoom(); updateEarthRotBtn();
  earthAnim=requestAnimationFrame(earthLoop);
}
function toggleEarthRot(){ earthView.auto=!earthView.auto; updateEarthRotBtn(); }
function updateEarthRotBtn(){ const b=$('earthRotBtn'); if(b) b.textContent=earthView.auto?'⏸ Auto-spin: On':'🔄 Auto-spin: Off'; }
function earthGoToCape(){ closeEarthPopout(); setTab('command'); }
function closeEarthPopout(){ if(!earthPopoutOpen) return; earthPopoutOpen=false; if(earthAnim){ cancelAnimationFrame(earthAnim); earthAnim=null; } removeScrim('earthPopout'); }
// Generic canvas pop-out pan/zoom (the RAF loop reads the {z,x,y} state each frame; no redraw call needed).
// Drag only begins past a threshold so clicks can still reach future interactive overlays.
function initCanvasPopZoom(stageId, st){
  const stage=$(stageId); if(!stage) return;
  let down=false, drag=false, lx=0, ly=0, sx=0, sy=0, pid=null;
  stage.addEventListener('wheel',e=>{ e.preventDefault(); const r=stage.getBoundingClientRect(), ox=e.clientX-r.left-r.width/2, oy=e.clientY-r.top-r.height/2, z0=st.z;
    st.z=Math.min(8,Math.max(0.5, st.z*(e.deltaY<0?1.12:0.89)));
    st.x=ox-(ox-st.x)*(st.z/z0); st.y=oy-(oy-st.y)*(st.z/z0); },{passive:false});
  stage.addEventListener('pointerdown',e=>{ down=true; drag=false; lx=sx=e.clientX; ly=sy=e.clientY; pid=e.pointerId; });
  stage.addEventListener('pointermove',e=>{ if(!down) return;
    if(!drag){ if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)<5) return; drag=true; stage.classList.add('grabbing'); try{stage.setPointerCapture(pid);}catch(_){} }
    st.x+=e.clientX-lx; st.y+=e.clientY-ly; lx=e.clientX; ly=e.clientY; });
  const end=()=>{ down=false; drag=false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup',end); stage.addEventListener('pointercancel',end);
  stage.addEventListener('dblclick',()=>{ st.z=1; st.x=0; st.y=0; });
}
// Earth gets a bespoke handler: horizontal drag spins the globe (pausing auto-spin), wheel zooms,
// and a click (no drag) on the Cape Canaveral hot-spot jumps to Mission Control.
function earthOverCape(e){ if(!earthCapeHit||!earthCapeHit.visible) return false; const stage=$('earthPopStage'); if(!stage) return false;
  const r=stage.getBoundingClientRect(); return Math.hypot((e.clientX-r.left)-earthCapeHit.x,(e.clientY-r.top)-earthCapeHit.y) <= Math.max(15,earthCapeHit.r+9); }
function initEarthPopZoom(){
  const stage=$('earthPopStage'); if(!stage) return;
  let down=false, drag=false, sx=0, sy=0, lx=0, pid=null;
  stage.addEventListener('wheel',e=>{ e.preventDefault(); earthPop.z=Math.min(8,Math.max(0.6, earthPop.z*(e.deltaY<0?1.12:0.89))); },{passive:false});
  stage.addEventListener('pointerdown',e=>{ down=true; drag=false; sx=lx=e.clientX; sy=e.clientY; pid=e.pointerId; });
  stage.addEventListener('pointermove',e=>{
    if(!down){ stage.style.cursor=earthOverCape(e)?'pointer':'grab'; return; }
    if(!drag){ if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)<5) return; drag=true; earthView.auto=false; updateEarthRotBtn(); stage.classList.add('grabbing'); try{stage.setPointerCapture(pid);}catch(_){} }
    earthView.lon += (e.clientX-lx)*0.4; lx=e.clientX; });
  const end=e=>{ if(down && !drag && earthOverCape(e)){ earthGoToCape(); } down=false; drag=false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup',end); stage.addEventListener('pointercancel',()=>{down=false;drag=false;stage.classList.remove('grabbing');});
  stage.addEventListener('dblclick',()=>{ earthPop.z=POPOUT_ZOOM_BOOST; earthPop.x=0; earthPop.y=0; }); // already centered — draw loop translates to canvas-center first, then scales
}
/* ---------- Command Center pop-out ----------
   The animated Cape Canaveral scene blown up to full screen (drawn off-screen at native res, then
   blitted with grab-pan/wheel-zoom), with the agency summary on the right — same chrome as the others. */
let ccPopoutOpen=false, ccPopAnim=null, ccPopT0=0, ccPopClock={}, ccPop={z:1,x:0,y:0}, ccPopFrame=0;
function ccPopInfoHTML(){
  let s; try{ s=commandSummary(); }catch(e){ return ''; }
  const row=(l,v,c)=>`<div class="vps-row"><span class="lbl">${l}</span><span class="val"${c?` style="color:${c}"`:''}>${v}</span></div>`;
  return `<h4>${esc(state.company)}</h4>
    <div class="dim" style="font-size:12px;margin-bottom:6px">${dateStr()} · Era ${s.eraIdx}/${s.eraTotal} · ${s.era}</div>
    <h4>Finance</h4>
    ${row('Capital', fM(s.capital))}
    ${row('Monthly net', (s.net>=0?'+':'')+fM(s.net)+'/mo', s.net>=0?'var(--ok)':'var(--bad)')}
    ${row('Income', '+'+fM(s.income))}
    ${row('Overhead', '−'+fM(s.overhead))}
    ${row('Payroll', '−'+fM(s.payroll))}
    <h4>Standing</h4>
    ${row('Reputation', fI(s.rep))}
    ${row('Science', s.science)}
    ${row('Public support', s.support+'%', s.moodColor)}
    ${row('Flights', s.flights+(s.successRate!=null?` · ${s.successRate}%`:''))}
    <h4>Status board</h4>
    ${capeStatusBoardHTML()}
    <div class="dim" style="font-size:12px;margin-top:6px">Cape Canaveral. Click a building in the Command Center scene to drill in.</div>`;
}
// A compact status board mirroring the Cape glyphs — attention items first.
function capeStatusBoardHTML(){
  const order={attention:0, active:1, ok:2, idle:3};
  const rows=siteBuildings().filter(b=>b.tab||b.act).map(b=>({b, g:buildingGlyph(b.key)}))
    .sort((a,z)=>order[a.g.state]-order[z.g.state]);
  return rows.map(({b,g})=>`<div class="vps-row" style="align-items:center">
    <span class="lbl" style="display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${GLYPH_COLOR[g.state]};flex:0 0 auto"></span>${b.name}</span>
    <span class="val" style="font-size:11px;color:${g.state==='attention'?GLYPH_COLOR.attention:'var(--muted)'}">${g.label}</span>
  </div>`).join('');
}
// CSS-transform camera for the pop-out — same model as capeZoom / flightCam (a translate+scale on an
// inner wrapper, transform-origin 0 0). #ccPopZoom holds the art (and, in a later slice, DOM hotspots);
// #ccPopFit is the non-transformed letterbox-fitted art box that the transform is measured against.
function applyCcPopZoom(){ const z=$('ccPopZoom'); if(z) z.style.transform=`translate(${ccPop.x}px,${ccPop.y}px) scale(${ccPop.z})`; }
function ccPopClampPan(w,h){ ccPop.x=Math.min(0,Math.max(w*(1-ccPop.z),ccPop.x)); ccPop.y=Math.min(0,Math.max(h*(1-ccPop.z),ccPop.y)); }
// Size #ccPopFit to the letterbox-fit of CAPE_W×CAPE_H inside the stage (centered by its own CSS), so the
// art box is exactly the fitted scene. Returns {w,h} of that box (the transform's reference rect), or null.
function ccPopFitBox(){
  const stage=$('ccPopStage'), fit=$('ccPopFit'); if(!stage||!fit) return null;
  const w=stage.clientWidth, h=stage.clientHeight; if(w<1||h<1) return null;
  const k=Math.min(w/CAPE_W,h/CAPE_H), fw=CAPE_W*k, fh=CAPE_H*k;
  if(fit.style.width!==fw+'px') fit.style.width=fw+'px';
  if(fit.style.height!==fh+'px') fit.style.height=fh+'px';
  return {w:fw,h:fh};
}
// Interaction: drag-pan, wheel-zoom-toward-cursor, dblclick-reset — mirrors initFlightZoom/initCapeZoom but
// drives ccPop and measures the fitted art box (#ccPopFit). Listeners live on the whole stage so the letterbox
// margins stay interactive, matching the old blit-model pop-out. Range kept wide ([1,8]) for a detail view.
function initCcPopZoom(){
  const stage=$('ccPopStage'); if(!stage||stage._zoomInit) return; stage._zoomInit=true;
  let drag=false, lx=0, ly=0, moved=0;
  const ref=()=>{ const f=$('ccPopFit'); return f?f.getBoundingClientRect():stage.getBoundingClientRect(); };
  stage.addEventListener('wheel',e=>{ e.preventDefault(); const r=ref(); const cx=e.clientX-r.left, cy=e.clientY-r.top, z0=ccPop.z;
    ccPop.z=Math.min(8,Math.max(1, ccPop.z*(e.deltaY<0?1.12:0.89)));
    ccPop.x=cx-(cx-ccPop.x)*(ccPop.z/z0); ccPop.y=cy-(cy-ccPop.y)*(ccPop.z/z0);
    ccPopClampPan(r.width,r.height); applyCcPopZoom(); },{passive:false});
  stage.addEventListener('pointerdown',e=>{ if(ccPop.z<=1) return; drag=true; moved=0; lx=e.clientX; ly=e.clientY; try{stage.setPointerCapture(e.pointerId);}catch(_){}});
  stage.addEventListener('pointermove',e=>{ if(!drag) return; const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY; moved+=Math.abs(dx)+Math.abs(dy); const r=ref(); ccPop.x+=dx; ccPop.y+=dy; ccPopClampPan(r.width,r.height); applyCcPopZoom(); });
  stage.addEventListener('pointerup',()=>{ drag=false; });
  stage.addEventListener('pointercancel',()=>{ drag=false; });
  // Swallow the click-through after a drag-to-pan so panning that starts/ends on a hotspot div doesn't fire
  // its click (mirrors initCapeZoom). Capture-phase on the stage runs before #ccPopSpots' own capture handler.
  stage.addEventListener('click',e=>{ if(moved>6){ e.stopPropagation(); e.preventDefault(); moved=0; } }, true);
  stage.addEventListener('dblclick',()=>{ ccPop.z=POPOUT_ZOOM_BOOST; const fit=ccPopFitBox(), off=centeredZoomOffset(fit?fit.w:0, fit?fit.h:0, ccPop.z); ccPop.x=off.x; ccPop.y=off.y; applyCcPopZoom(); });
}
function ccPopLoop(){
  if(!ccPopoutOpen){ ccPopAnim=null; return; }
  const cv=$('ccPopCanvas');
  ccPopFitBox(); // keep the fitted art box in sync with the stage (handles resize)
  if(cv){ if(cv.width!==CAPE_W) cv.width=CAPE_W; if(cv.height!==CAPE_H) cv.height=CAPE_H;
    try{ drawCape(cv,ambientClockT(ccPopClock)); }catch(e){} } // draw straight onto the visible canvas at native res; CSS scales it, the wrapper transform pans/zooms
  // Refresh the hotspot glyphs ~2x/sec (every 30 frames): the canvas redraws every frame, but the status
  // glyphs only change on game-turn boundaries, so per-frame innerHTML churn would be wasteful. The delegated
  // click listener lives on the persistent #ccPopSpots container, so rebuilding its children here is safe.
  if((++ccPopFrame%30)===0){ const sp=$('ccPopSpots'), html=ccSpotsHTML(); if(sp&&sp._ovSpots!==html){ sp.innerHTML=html; sp._ovSpots=html; if(cape3d&&cape3d.hotspotHostId==='ccPopSpots') cape3dProjectHotspots(); } } /* only rebuild when a glyph actually changed: each rebuild reset 3D labels to 2D spots for a frame (twice-a-second flicker) */
  ccPopAnim=requestAnimationFrame(ccPopLoop);
}
function openCCPopout(){
  if(ccPopoutOpen) return;
  closeOtherPopouts('cc');
  ccPopoutOpen=true; ccPop={z:POPOUT_ZOOM_BOOST,x:0,y:0}; ccPopT0=ccNow(); ccPopClock={};
  const use3d=!!(cape3dAvailable()&&cape3d);
  const ov=document.createElement('div'); ov.className='vehpop-scrim'; ov.id='ccPopout';
  ov.innerHTML=`<div class="vehpop-bar">
      <span class="vehpop-title">⌂ Command Center</span>
      <span class="vehpop-hint">drag to pan · scroll to zoom · double-click reset · Esc/Enter to close</span>
      <button class="vehpop-x" onclick="closeCCPopout()">✕ Close</button>
    </div>
    <div class="vehpop-body">
      <div class="vehpop-stage" id="ccPopStage">${use3d?'<div id="ccPop3dHost" style="position:absolute;inset:0"></div><div id="ccPopSpots" style="position:absolute;inset:0"></div>':`<div id="ccPopFit" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)"><div id="ccPopZoom" style="position:absolute;inset:0;transform-origin:0 0"><canvas id="ccPopCanvas" width="${CAPE_W}" height="${CAPE_H}"></canvas><div id="ccPopSpots"></div></div></div>`}</div>
      <aside class="vehpop-stats" id="ccPopInfo"></aside>
    </div>`;
  document.body.appendChild(ov); enablePopoutWindow('ccPopout'); fadeInScrim(ov);
  const inf=$('ccPopInfo'); if(inf) inf.innerHTML=ccPopInfoHTML();
  const sp=$('ccPopSpots');
  if(sp){
    sp.innerHTML=ccSpotsHTML(); // same hotspots as the in-page view; ccPopLoop keeps the glyphs live
    // Close-then-act: the drill-in modals render below the pop-out scrim (z-index), so we must close the
    // pop-out BEFORE the building's action runs — mirroring earthGoToCape()'s close-then-navigate pattern.
    // Done via one delegated CAPTURE-phase listener on the container (which survives the periodic innerHTML
    // refresh) so the shared ccSpotsHTML() output is reused verbatim: the normal view's inline onclick stays
    // untouched, while here we intercept before it, closeCCPopout(), then invoke the original action ourselves.
    sp.addEventListener('click',e=>{
      const el=e.target&&e.target.closest?e.target.closest('.ccspot'):null;
      if(!el||!sp.contains(el)||typeof el.onclick!=='function') return; // planned/non-actionable spots have no onclick
      e.preventDefault(); e.stopPropagation();
      closeCCPopout();
      try{ el.onclick.call(el,e); }catch(_){}
    },true);
  }
  if(use3d){
    const stage=$('ccPopStage'), w=stage&&stage.clientWidth, h=stage&&stage.clientHeight;
    cape3dRefresh(); mountCape3D('ccPop3dHost','ccPopSpots'); resizeCape3D(w||CAPE_W,h||CAPE_H); resumeCape3D();
    return;
  }
  initCcPopZoom();
  const fit=ccPopFitBox(); if(fit){ const off=centeredZoomOffset(fit.w,fit.h,ccPop.z); ccPop.x=off.x; ccPop.y=off.y; }
  applyCcPopZoom();
  ccPopFrame=0;
  ccPopAnim=requestAnimationFrame(ccPopLoop);
}
function closeCCPopout(){
  if(!ccPopoutOpen) return;
  const return3d=!!(cape3d&&cape3d.mountId==='ccPop3dHost');
  ccPopoutOpen=false; if(ccPopAnim){ cancelAnimationFrame(ccPopAnim); ccPopAnim=null; } removeScrim('ccPopout');
  if(return3d){ const host=$('ccSceneHost'), w=host&&host.clientWidth, h=host&&host.clientHeight; mountCape3D('ccSceneHost','ccSpots'); resizeCape3D(w||CAPE_W,h||CAPE_H); resumeCape3D(); }
}
// Scene ↔ pop-out parity: the same Vehicle → Station → Base → Control Center order works whether
// you're in the normal scenes (1–9 open departments) OR popped out (Tab here switches pop-out → pop-out).
const POPOUT_OF = { bench:openVehPopout, station:openStationPopout, base:openBasePopout, command:openCCPopout };
const POPOUT_ORDER = ['bench','station','base','command'];
function anyPopoutOpen(){ return vehPopoutOpen||stnPopoutOpen||basePopoutOpen||earthPopoutOpen||ccPopoutOpen; }
function currentPopoutSceneKey(){ if(vehPopoutOpen)return'bench'; if(stnPopoutOpen)return'station'; if(basePopoutOpen)return'base'; if(ccPopoutOpen)return'command'; return null; }
function switchPopoutTo(key){ if(!POPOUT_OF[key]) return; closeOtherPopouts(null); state.tab=key; render(); POPOUT_OF[key](); } // underlying scene follows, so closing lands you here
function tabPopout(dir){ const cur=currentPopoutSceneKey(); let i=POPOUT_ORDER.indexOf(cur); if(i<0)i=0; switchPopoutTo(POPOUT_ORDER[((i+dir)%POPOUT_ORDER.length+POPOUT_ORDER.length)%POPOUT_ORDER.length]); }
// Capture-phase pop-out keys (beat the scene-nav + launch handlers): Esc/Enter close, Tab/Shift-Tab and
// number keys 1–4 hop pop-out → pop-out in the same order as the scenes.
document.addEventListener('keydown',function(e){
  if(!anyPopoutOpen()) return;
  if(e.repeat||isNativeInteractive(e)||modalOpen()) return;
  if(e.key==='Escape'||e.key==='Enter'){ e.preventDefault(); e.stopPropagation();
    if(earthPopoutOpen) closeEarthPopout(); if(vehPopoutOpen) closeVehPopout(); if(stnPopoutOpen) closeStationPopout(); if(basePopoutOpen) closeBasePopout(); if(ccPopoutOpen) closeCCPopout(); if(contractsPopoutOpen) closeContractsPopout(); return; }
  if(e.key==='Tab'){ e.preventDefault(); e.stopPropagation(); tabPopout(e.shiftKey?-1:1); return; }
  if(e.key>='1' && e.key<='4'){ const k=POPOUT_ORDER[+e.key-1]; if(k){ e.preventDefault(); e.stopPropagation(); switchPopoutTo(k); } }
},true);
document.addEventListener('keydown',function(e){
  if(e.repeat||isNativeInteractive(e)||modalOpen()) return;
  const key=e.key;
  let handled=false;
  if(stnPopoutOpen){ handled = svgPopKeyNav(stnPop,key); }
  else if(basePopoutOpen){ handled = svgPopKeyNav(basePop,key); }
  if(handled){ e.preventDefault(); e.stopPropagation(); }
},true);
// Presentation: the primary Build & Launch CTA sits directly under the rocket on the
// bench (in #vehicleCard), not in the right-rail readout. Same gate (canLaunch) + same
// label logic as the readout used to carry.
function launchButtonLabel(m,v,sim){
  if(!m) return '■ Build & Launch';
  return launchCommitmentActionView(m,v,sim).label;
}
/* ---------- One-more-launch: Last Flight → Next move (2026-11-18) ----------
   The bench turns state.lastDebrief into what happened, what it earned or opened, and up to three moves
   that act directly (resize, test campaign, research, hire, select a newly open mission). Every number is
   read from the systems that will apply it — nothing here changes an outcome. */
const DEBRIEF_TRACKS={propulsion:['testing','propulsion'], boosters:['testing','propulsion'], structures:['structures','testing','manufacturing'],
  separation:['testing','manufacturing'], avionics:['guidance','testing'], deep_propulsion:['deepspace','propulsion','testing'],
  life_support:['crew'], docking:['automation','guidance']};
function debriefReliabilityResearch(sub){
  const tracks=DEBRIEF_TRACKS[sub]||['testing'];
  const c=RESEARCH.filter(r=>!state.research[r.id]&&r.effect&&r.effect.reliability>0&&reqsMet(r)&&researchEraMet(r)&&!(state.activeResearch&&state.activeResearch.id===r.id));
  c.sort((a,b)=>((tracks.includes(b.track)?1:0)-(tracks.includes(a.track)?1:0)) || (b.effect.reliability/rdCostOf(b))-(a.effect.reliability/rdCostOf(a)));
  return c[0]||null;
}
/* eval #4: a node that cuts the failed subsystem's hazard on this kind of flight beats a generic reliability node — it
   still counts at the reliability cap, where the flat ones no longer do */
function debriefHazardResearch(sub,m){
  const c=RESEARCH.filter(r=>!state.research[r.id]&&r.effect&&r.effect.hazard&&r.effect.hazard.sub===sub&&hazardCondMet(r.effect.hazard.when,m)&&reqsMet(r)&&researchEraMet(r)&&!(state.activeResearch&&state.activeResearch.id===r.id));
  c.sort((a,b)=>(a.effect.hazard.mult-b.effect.hazard.mult)||(rdCostOf(a)-rdCostOf(b)));
  return c[0]||null;
}
function debriefSpecialistHire(sub){
  const specs=SUBSYS_SPECIALISTS[sub]; if(!specs||bestSpecialistSkill(sub)>0) return null;
  return availablePool().filter(p=>roleOf(p.id)==='eng'&&specs.includes(p.specialty)).sort((a,b)=>a.salary-b.salary)[0]||null;
}
// cash to keep back so the agency can still build and fly the bench rocket — the checklist's reserve formula
function debriefKeepToFly(m){ return m?round2(flightAttemptCost(m)):0; } /* Phase 1: the go/no-go block's runway */
// Re-price the proposed build, including the calendar cost of its extra work.
function debriefFlightQuote(m,level,rehearsal){
  const prior=state.testLevel, previousRehearsal=state.rehearsal;
  try{
    state.testLevel=level; state.rehearsal=rehearsal;
    return launchCommitmentQuote(m,computeVehicle(),m.profile?simulateMission(m):null,false);
  }finally{ state.testLevel=prior; state.rehearsal=previousRehearsal; }
}
function debriefNextMoves(d){
  const moves=[]; if(!d) return moves;
  const add=x=>{ if(x&&moves.length<3) moves.push(x); };
  let m=null; try{ m=curMission(); }catch(e){}
  /* anything short of success wants a remedy — an in-flight abort was the named subsystem flagging marginal */
  const sub=d.subsystem, subName=(SUBSYS_LABEL[sub]||'vehicle').toLowerCase(), failed=!d.success;
  if(sub==='capsule'){ add({icon:'🔧', label:'Change the capsule', detail:'It fails the same way every time until its design changes. No test or research helps.', action:'capsuleShow()'}); return moves; } // OV-P4b
  /* a Δv shortfall is fixed by the bench's own Resize button directly below this card — not repeated here */
  let relNow=null; try{ relNow=m?computeVehicle().reliability:null; }catch(e){}
  /* Phase 1: below-target odds on the next flight are the go/no-go block's job (RISKY + its test buttons);
     the card keeps the test move for what only it knows — this flight failed, or nearly did */
  const wantsTest=failed||(d.nearMiss&&d.nearMiss.margin<0.05);
  const keep=debriefKeepToFly(m);
  let tier=Math.min(TEST_LEVELS.length-1, failed&&(d.testLevel||0)>=1?(d.testLevel||0)+1:1); /* already static-fired and still lost it → the next tier */
  if(!wantsTest||!m) tier=0;
  while(tier>0 && (!testLevelUnlocked(tier)||debriefFlightQuote(m,tier,state.rehearsal).endToEndRunway>state.money)) tier--;
  /* an anomaly call that cost the objective: hardware testing doesn't touch those odds — rehearsal and a
     flight director do (flightReadiness / ctrlAnomScore, the same numbers the Flight plan shows) */
  if(failed&&d.anomaly&&d.anomaly.decided&&!sub){
    let rd=null; try{ rd=m?flightReadiness(m):null; }catch(e){}
    if(m&&rd&&rd.anomaly>0&&!state.rehearsal&&!d.rehearsed&&state.money>=debriefFlightQuote(m,state.testLevel,true).endToEndRunway)
      add({icon:'📋', label:`Rehearse the next ${m.name}`, detail:`in-flight anomaly odds ${Math.round(rd.anomaly*100)}% → ${Math.round(rd.anomalyRehearsed*100)}% · ${fM(rehearsalCost(m))}, +${REHEARSAL_MONTHS} mo`, action:'toggleRehearsal()'});
    let fd=null; try{ fd=ctrlAnomScore()>0?null:availablePool().filter(p=>roleOf(p.id)==='controller').sort((a,b)=>a.salary-b.salary)[0]||null; }catch(e){}
    if(fd && state.money>=keep+fd.salary) add({icon:'🎧', label:`Hire ${fd.name}`, detail:`flight director — nobody in Mission Control to head off anomalies or steady the calls · ${fM(fd.salary)}/mo`, action:`hirePersonnel('${fd.id}')`});
    return moves;
  }
  const capped=relNow!=null&&Math.min(diff().relCap,relNow+TEST_LEVELS[Math.max(1,tier)].rel)-relNow<0.01; /* already at the cap: a test buys nothing */
  if(wantsTest&&m&&tier>0&&!capped&&(state.testLevel||0)<tier){ const t=TEST_LEVELS[tier]; add({icon:'🔥', label:`${tier>1?'Fly an uncrewed test of':'Static-fire'} the ${m.name} build`,
    detail:`+${Math.round(t.rel*100)}% reliability on that flight${relNow!=null?` (${relNow*100|0}% → ${Math.min(diff().relCap,relNow+t.rel)*100|0}%)`:''} · ${fM(t.cost)}, +${t.months} mo`, action:`setTestLevel(${tier})`}); }
  if(failed){
    const hz=debriefHazardResearch(sub,m), r=hz||debriefReliabilityResearch(sub);
    if(r){ const afford=state.money-rdCostOf(r)>=keep, startable=!state.activeResearch&&afford&&sciGateMet(r); /* keep enough to fly again */
      add({icon:'🔬', label:`${startable?'Research':'Plan'}: ${r.name}`, detail:`${hz?`−${Math.round((1-hz.effect.hazard.mult)*100)}% ${subName} failure risk on flights like this`:`+${Math.round(r.effect.reliability*100)}% reliability on every flight`} · ${fM(rdCostOf(r))}${sciGateCost(r)?` + ${sciGateCost(r)} ⚛`:''} · ${r.months} mo${startable?'':state.activeResearch?' — after the current project':!afford?` — start it once you can still keep ${fM(keep)} to fly again`:''}`,
        action:startable?`buyResearch('${r.id}')`:`selectResearch('${r.id}');setTab('rnd')`}); }
    const e=debriefSpecialistHire(sub);
    if(e && state.money>=keep+e.salary) add({icon:'👷', label:`Hire ${e.name}`, detail:`${e.specialty} engineer — your ${subName} has no specialist · ${fM(e.salary)}/mo`, action:`hirePersonnel('${e.id}')`});
  }else{
    const open=(d.opened||[]).map(id=>missionById(id)).filter(x=>x&&(!m||x.id!==m.id))[0];
    if(open) add({icon:'★', label:`Now open: ${open.name}`, detail:`${fM(open.payout)} · +${open.rep} rep — this flight's reputation unlocked it`, action:`selectMission('${open.id}')`});
    try{ const rec=recommendedAction(); if(rec&&/^(research|science|crew|tracking)$/.test(rec.kind)) add({icon:'➜', label:rec.title, detail:rec.detail, action:advisorClick(rec)}); }catch(e){}
  }
  return moves;
}
// the success card's "what next": the mission now on the bench and whether the rocket you just flew fits it
const AUTOSIZE_BLOCK_RE=/Δv shortfall|leg falls short/; /* the canLaunch reasons Resize can address */
function resizeCostText(p){ return fM(p.cost)===fM(p.costBefore)?`build cost unchanged (${fM(p.cost)})`:`build ${fM(p.costBefore)} → ${fM(p.cost)}`; }
function nextBenchLineHTML(){
  let m=null, line='';
  try{ m=curMission(); if(!m||state.completed[m.id]&&!m.proc) return '';
    const v=computeVehicle(), sim=m.profile?simulateMission(m):null, chk=canLaunch(v,m,sim);
    if(chk.ok) line='your rocket can fly it — commit the build on the bench';
    else{ const p=AUTOSIZE_BLOCK_RE.test(chk.why||'')?autoSizePlan(m):null;
      line=p&&p.ok&&benchOwnProblem(m)?`${fI(p.need-p.dvBefore)} m/s short. How you close the gap is up to you`:p&&p.ok?`${p.multi?'a leg falls short':`${fI(p.need-p.dvBefore)} m/s short`} — the bench can resize it in one click, ${resizeCostText(p)}`:esc(p&&p.why?p.why:chk.why||''); }
  }catch(e){ return ''; }
  return `<p style="font-size:12px;margin:6px 0 10px;text-align:center"><span class="dim">Next on the bench:</span> <b>${esc(m.name)}</b> · ${fM(m.payout)} — ${line}</p>`;
}
/* Decision-loop Phase 2: open failure investigations, on the bench between the Last Flight card and the button.
   Known fact (what failed) vs the unknown (flaw or one-off, with the estimate), what flying as-is costs in odds,
   and the programs — inspect / integrated testing / redesign — or accept the risk. */
const INV_SHORT={inspect:'Inspect', test:'Test', redesign:'Redesign'};
function investigationHTML(inv, extra){
  const sub=(SUBSYS_LABEL[inv.sub]||inv.sub), subL=sub.toLowerCase();
  const pct=x=>Math.round((x||0)*100)+'%';
  const running=inv.program&&!inv.program.done;
  let state_;
  if(running){ const q=INV_PROGRAMS[inv.program.kind]; state_=`${q.icon} ${q.label}${inv.program.part?`: ${FAULTS[inv.sub].parts[inv.program.part]}`:''} under way — results ${dayToDate(inv.program.doneAbs)}`; }
  else if(inv.finding==='flaw') state_=`<span style="color:var(--bad)">Design flaw confirmed</span> — ${subL} failures ${FLAW_MULT}× as likely until redesigned`;
  else state_=`Design flaw or one-off? <b>${pct(inv.est)}</b> flaw${inv.est>=FLAW_REPEAT_EST?' (it has failed before)':''}`;
  let risk='';
  if(!running){ const r=investigationRiskOdds(inv);
    if(r&&r.present&&r.clean-r.now>=0.005) risk=` · flying as is ${pct(r.now)} vs ${pct(r.clean)} cleared`; }
  const acts=investigationActions(inv);
  const tip=k=>k==='inspect'?'Find out whether it is a design flaw or a one-off.':k==='test'?`Halves ${subL} failures on the next ${invTestFlights()} flights that fly it. A flaw stays.`
    :`${inv.finding==='flaw'?'Removes the flaw':'Removes a flaw if there is one'}; ${subL} failures ×${INV_TRIM} for good.`;
  const chips=acts.map(q=>{ const afford=state.money>=q.cost;
    return `<button class="btn inv-act" style="flex:1;padding:3px 4px;font-size:11px;line-height:1.25" onclick="startInvestigationProgram('${inv.id}','${q.kind}')" ${afford?'':'disabled'} title="${esc(tip(q.kind)+(q.note?' ('+q.note+')':'')+(afford?'':' Not enough cash.'))}">${q.icon} ${INV_SHORT[q.kind]}<br><span class="dim" style="font-size:10px">${fM(q.cost)} · ${q.months<1?Math.round(q.months*30)+' d':q.months+' mo'}</span></button>`; }).join('');
  const legend=acts.length?`<div class="dim" style="font-size:10px;margin-top:3px">${acts.map(q=>q.kind==='inspect'?'inspect: flaw or one-off?':q.kind==='test'?`test: ½ failures × ${invTestFlights()} flights`:`redesign: fixes it${q.note?', +1 mo w/o specialist':''}`).join(' · ')} · <a href="#" class="inv-accept" onclick="acceptInvestigationRisk('${inv.id}');return false" style="color:var(--dim)">accept the risk</a></div>`:'';
  /* OV-F2: the readings, and what each part would have done to them. The player matches them */
  const def=inv.reads&&!running&&inv.status==='open'?FAULTS[inv.sub]:null, evidence=def?`<div class="inv-evidence" style="margin-top:6px"><b>What the readings showed</b>${inv.reads.map(r=>`<div>${esc(r[0])}: <b>${esc(r[1])}</b></div>`).join('')}
    <div class="muted" style="margin:4px 0 2px">One reading in four misleads. Match them to a part:</div>${Object.keys(def.parts).map(k=>{ const q=partFixQuote(inv,k), says=Object.keys(def.reads).map(n=>def.reads[n][k]).join(' · ');
      return `<div style="display:flex;gap:6px;align-items:center;margin-top:3px"><span style="flex:1"><b>${esc(def.parts[k][0].toUpperCase()+def.parts[k].slice(1))}</b><br><span class="muted">${esc(says)}</span></span>${q?`<button class="btn" type="button" style="font-size:11px;padding:3px 6px" onclick="startInvestigationProgram('${inv.id}','fix','${k}')" ${state.money>=q.cost?'':'disabled'}>🔧 Fix it<br>${fM(q.cost)} · ${q.months} mo</button>`:'<span class="muted">sound</span>'}</div>`; }).join('')}</div>`:'';
  const also=(extra||[]).length?`<div style="font-size:11px;margin-top:4px">Also: ${extra.map(x=>`<a href="#" onclick="${esc(x.action)};return false" title="${esc(x.detail)}" style="color:var(--readout)">${esc(x.label)}</a>`).join(' · ')}</div>`:'';
  return `<div class="investigation" data-inv="${inv.id}" style="border:1px solid var(--warn);border-radius:4px;padding:5px 8px;margin-bottom:8px;text-align:left;font-size:12px">
    <div style="font:11px var(--mono);letter-spacing:.06em;color:var(--warn)">INVESTIGATION · ${esc(sub.toUpperCase())}</div>
    <div style="margin-top:2px">${state_}<span class="dim" style="font-size:11px">${risk}</span></div>
    ${chips?`<div style="display:flex;gap:4px;margin-top:4px">${chips}</div>`:''}${legend}${evidence}${also}</div>`;
}
function investigationsHTML(){
  const open=(state.investigations||[]).filter(x=>x.status==='open'); if(!open.length) return '';
  /* the last flight's other remedies (research, a specialist) ride along as links on its investigation; the
     go/no-go block's test buttons cover the bench test campaign */
  const d=state.lastDebrief, extra=d&&d.invId&&!state.over&&!state.launchTxn?debriefNextMoves(d).filter(x=>!/setTestLevel/.test(x.action)).slice(0,2):[];
  return open.slice(-2).reverse().map(x=>investigationHTML(x, d&&x.id===d.invId?extra:null)).join('');
}
/* atHQ: moves that only change a bench option also open the bench, where the player can see the effect */
function lastFlightCardHTML(atHQ){
  const d=state.lastDebrief; if(!d||d.dismissed||state.over||ordinaryActionsSuspended()) return '';
  const plan=postFlightPlan(d), guided=atHQ&&!!coachMode(); /* the Next step card beside it carries the action */
  const followUp=plan&&guided?`<div class="recovery-plan" style="margin-top:5px">${esc(settlementSummary(d))}</div>`:plan?`<div class="recovery-plan" style="margin-top:5px">${esc(plan.detail)}<br>${recoveryButton(plan)}</div>`:'';
  const soft=d.kind==='partial'||d.kind==='scrub'||d.kind==='abort'; /* the vehicle or the crew came home */
  const failed=!d.success, col=d.success?'var(--ok)':soft?'var(--warn)':'var(--bad)';
  const sub=d.subsystem?(SUBSYS_LABEL[d.subsystem]||d.subsystem):null, subL=(sub||'vehicle').toLowerCase(), ph=d.phase?` · ${d.phase}`:'';
  const verdict=d.success?(d.first?'first success':'success')
    :d.anomaly&&d.anomaly.decided&&!sub?`${d.kind==='partial'?'partial':d.kind==='strand'?'crew stranded':d.kind} — in-flight anomaly: ${esc(d.anomaly.title).toLowerCase()}`
    :d.kind==='partial'?`partial — ${subL} came up short${ph}`
    :d.kind==='scrub'?`aborted in flight — ${subL} flagged marginal${ph}`
    :d.kind==='abort'?`${subL} failure${ph} — crew escaped`
    :d.kind==='strand'?`${subL} failure${ph} — crew stranded`
    :`${subL} failure${ph}${d.crewed?' — crew lost':''}`;
  const gains=[!plan&&d.revenue>0?`<span style="color:var(--ok)">+${fM(d.revenue)}</span>`:'', d.rep?`<span style="color:${d.rep>0?'var(--readout)':'var(--bad)'}">${d.rep>0?'+':''}${d.rep} rep</span>`:'', d.sci>0?`+${Math.round(d.sci)} ⚛`:''].filter(Boolean).join(' · ');
  const why=failed&&d.story?`<div style="font-size:12px;margin-top:4px;color:var(--ink)">${esc(d.story)}</div>`
    :(d.success&&d.nearMiss&&d.nearMiss.margin<0.05?`<div style="font-size:12px;margin-top:4px;color:var(--warn)">Close call — the ${esc(String(d.nearMiss.label||'').toLowerCase())} came within ${Math.max(1,Math.round(d.nearMiss.margin*100))}% of failing.</div>`:'');
  const lostAt=d.lost?`<div style="font-size:12px;margin-top:2px">Lost at ${lossPointText(d.lost)}.</div>`:'';
  const flownLine=d.flown?`<div style="font-size:12px;margin-top:2px">${flownText(d.flown)} ${aimText(d.flown)}</div>`:d.landing&&d.success?`<div style="font-size:12px;margin-top:2px">${landingText(d.landing)}</div>`:'';
  const inv=d.invId?investigationById(d.invId):null;
  const moves=state.launchTxn || (inv&&inv.status==='open') || (plan&&plan.show!=='retry') ? [] : debriefNextMoves(d); /* Phase 2: with an investigation open, its block is the one remedy flow */
  if(d.success&&!plan&&!state.launchTxn&&state.flights===1&&d.missionId===OB_MISSION&&curMission()){
    moves.unshift({icon:'➜',label:`Review ${curMission().name}`,detail:'Check the payload, flight cost and odds on the bench.',action:"coachPulse('#goNoGo')"});
    moves.splice(3);
  }
  const invLine=inv&&inv.status==='closed'?(()=>{ const sl=(SUBSYS_LABEL[inv.sub]||inv.sub).toLowerCase();
    const t=inv.closedWhy==='oneoff'?`🔍 The ${sl} failure was a one-off — nothing to fix.`
      :inv.fixed?`🔧 Fixed: the ${FAULTS[inv.sub].parts[inv.fixed]} had a design flaw. It is gone.`
      :inv.closedWhy==='redesigned'?`🛠 Redesigned: ${inv.finding==='flaw'?'the flaw is gone':'no flaw found'}; ${sl} failures ×${(state.subsysTrim&&state.subsysTrim[inv.sub])||INV_TRIM} for good.`
      :inv.closedWhy==='tested'?`🧪 Tested: ${sl} failures halved for the next flights that fly it.${inv.finding==='flaw'?' The flaw remains.':''}`
      :inv.closedWhy==='accepted'?`Risk accepted — ${Math.round(((state.flawBelief&&state.flawBelief[inv.sub])||0)*100)}% flaw estimate still priced into the odds.`:'';
    return t?`<div style="font-size:12px;margin-top:4px">${t}</div>`:''; })():'';
  const busy=(()=>{ try{ const m=curMission(); return !!(m&&[...buildQueueList(),...hangarList()].some(h=>h&&h.missionId===m.id)); }catch(e){ return false; } })();
  const moveBtns=moves.map(x=>`<button class="btn" style="display:block;width:100%;text-align:left;margin-top:5px;font-size:12px;padding:6px 8px" onclick="${atHQ&&/^(setTestLevel|toggleRehearsal|coachPulse)\(/.test(x.action)?"setTab('bench');"+x.action:x.action}"><b>${x.icon} ${esc(x.label)}</b><br><span class="dim" style="font-size:11px">${esc(x.detail)}</span></button>`).join('');
  if(inv&&inv.status==='open'){ /* Phase 2: compact while its investigation is open — the investigation carries the detail */
    return `<div id="lastFlightCard" class="last-flight compact" style="border:1px solid ${col};border-left-width:3px;background:var(--panel2);border-radius:4px;padding:5px 8px;margin-bottom:6px;text-align:left;font-size:12px" title="${esc((d.story||'')+' · flew at '+Math.round((d.rel||0)*100)+'% reliability')}">
      <div style="display:flex;justify-content:space-between;gap:6px"><b style="color:${col}">${d.success?'✓':soft?'△':'✗'} ${esc(d.name)} — ${verdict}</b><button class="btn ghost" style="padding:0 5px;font-size:11px;align-self:flex-start" onclick="dismissDebrief()" title="Dismiss">✕</button></div>
      ${d.story?`<div class="dim" style="font-size:11px;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.story)}</div>`:''}${lostAt}${flownLine}${followUp||esc(settlementSummary(d))}${lastFlightComebackHTML(d)}${fellHTML(d)}</div>`;
  }
  return `<div id="lastFlightCard" class="last-flight" style="border:1px solid ${col};border-left-width:3px;background:var(--panel2);border-radius:4px;padding:8px 10px;margin-bottom:8px;text-align:left">
    <div style="display:flex;justify-content:space-between;align-items:center;font:11px var(--mono);letter-spacing:.08em;color:var(--dim)">LAST FLIGHT · ${dayToDate(d.abs)}<button class="btn ghost" style="padding:0 6px;font-size:11px" onclick="dismissDebrief()" title="Dismiss">✕</button></div>
    <div style="font-weight:700;color:${col};margin-top:2px">${d.success?'✓':soft?'△':'✗'} ${esc(d.name)} — ${verdict}</div>
    <div class="dim" style="font:11px var(--mono);margin-top:2px">flew at ${Math.round((d.rel||0)*100)}% shown odds${gains?' · '+gains:''}${atHQ?' · cash now '+fM(state.money):''}</div>
    ${why}${lostAt}${flownLine}${invLine}${lastFlightComebackHTML(d)}${fellHTML(d)}${followUp}
    ${moves.length&&!busy&&!guided?`<div style="font:11px var(--mono);letter-spacing:.08em;color:var(--dim);margin-top:7px">NEXT MOVE</div>${moveBtns}`:''}
  </div>`;
}
/* Decision-loop Phase 5: the flight team in the go/no-go block, and its picker */
function teamPersonChip(id, cls, seatLabel){
  if(!id) return `<span class="dim">${seatLabel} —</span>`;
  const p=personById(id), f=staffFatigue(id), fam=staffFamiliarity(id,cls);
  const col=f>=60?'var(--bad)':f>=30?'var(--warn)':'var(--ink)';
  return `<span title="${esc(`${p?p.name:id} — readiness ${Math.round(staffReadiness(id,cls)*100)}% · fatigue ${Math.round(f)}% · ${FAM_CLASS_LABEL[cls]} familiarity +${Math.round(fam*100)}%`)}"><span class="dim">${seatLabel}</span> <span style="color:${col}">${esc(((p&&p.name)||id).split(' ').slice(-1)[0])}</span></span>`;
}
function goTeamRowHTML(g){
  const tm=g.team&&g.team.plan; if(!tm) return '';
  const any=tm.director||CONSOLE_SEATS.some(s=>tm.console[s.key]);
  const hasStaff=(state.staff||[]).some(sr=>['controller','eng'].includes(roleOf(sr.id)));
  if(!any&&!hasStaff) return '';
  const cls=g.team.cls, tr=tm.director?(traitOf(tm.director)||{}).name:null;
  const chips=[teamPersonChip(tm.director,cls,'FD'), ...CONSOLE_SEATS.map(s=>teamPersonChip(tm.console[s.key],cls,s.label.slice(0,4)))].join(' · ');
  const review=g.team.major&&tm.auto&&!g.hull;
  return `<div class="gng-row gng-team" style="display:flex;gap:6px;align-items:baseline;margin-top:4px${review?';background:var(--panel2);border-radius:3px;padding:2px 3px':''}"><span style="width:16px;flex:none">👥</span><span style="flex:1;font-size:11px">${chips}${tr?` <span class="dim">· ${esc(tr)}</span>`:''} · <a href="#" onclick="showTeamPicker('${g.mission.id}');return false" style="color:var(--readout)">${review?'review team':'change'}</a>${review?`<div class="dim" style="font-size:10px">major flight — auto-picked; check who's rested</div>`:''}</span></div>`;
}
function showTeamPicker(missionId){
  const m=missionById(missionId); if(!m) return;
  const tm=plannedTeam(m), cls=missionFamClass(m);
  const opt=(id,cur)=>{ const p=personById(id), tr=traitOf(id)||{}; return `<option value="${id}" ${id===cur?'selected':''}>${esc(p?p.name:id)} — ready ${Math.round(staffReadiness(id,cls)*100)}% · tired ${Math.round(staffFatigue(id))}% · fam +${Math.round(staffFamiliarity(id,cls)*100)}%${tr.name?` · ${esc(tr.name)}`:''}</option>`; };
  const seatRow=(key,label,ids,cur,note)=>`<div style="margin:8px 0"><div class="mission-tag" style="margin:0">${label}</div><select class="btn ghost team-seat" data-seat="${key}" style="width:100%;font-size:12px;margin-top:3px" onchange="setTeamSeat('${m.id}','${key}',this.value);showTeamPicker('${m.id}')"><option value="">— nobody —</option>${ids.map(id=>opt(id,cur)).join('')}</select>${note?`<div class="dim" style="font-size:11px;margin-top:2px">${note}</div>`:''}</div>`;
  const dTr=tm.director?traitKeyOf(tm.director):null;
  const traitNote={coolhead:'Cool Head adds "nurse it" to live calls.', bythebook:'By-the-Book adds a 7-day procedural recycle to weather holds.', improviser:'Improviser adds a free jury-rigged return to crew rescues.'}[dTr]||'The director runs live calls, heads off anomalies and leads rescues.';
  showModal(`<h2>Flight team — ${esc(m.name)}</h2>
    <p class="dim" style="font-size:12px">${FAM_CLASS_LABEL[cls]} flight · readiness = skill × morale × familiarity × rest. Each flight adds ${FATIGUE_PER_FLIGHT}% fatigue; rest recovers ${FATIGUE_REST_PER_MONTH}% a month.</p>
    ${seatRow('director','Flight director',teamCandidates('controller'),tm.director,traitNote)}
    ${CONSOLE_SEATS.map(s=>seatRow(s.key,`${s.label} console`,teamCandidates('eng',s),tm.console[s.key],`cuts ${s.subs.map(x=>(SUBSYS_LABEL[x]||x).toLowerCase()).join(' & ')} failures by up to ${Math.round(CONSOLE_HAZARD_CUT*100)}%`)).join('')}
    <div style="display:flex;gap:6px;margin-top:10px"><button class="btn" onclick="hideModal();render()">Done</button><button class="btn ghost" onclick="state.flightTeam=null;showTeamPicker('${m.id}')">Auto-pick</button></div>`);
}
/* Decision-loop Phase 1: the go/no-go block under the bench's launch button — everything the commit decision
   turns on, from launchGoNoGo() (sim.js), which also decides the button. Full commitment text folds away. */
const GO_TEST_SHORT=['No test','Static fire','Test flight'];
function goNoGoHTML(g, detailsHTML, id='goNoGo'){
  if(!g) return '';
  const col=g.verdict==='go'?'var(--ok)':g.verdict==='risky'?'var(--warn)':'var(--bad)';
  const pct=x=>Math.round((x||0)*100)+'%';
  const head=g.verdict==='go'?`● GO — ${pct(g.odds.success)} to succeed`:g.verdict==='risky'?`▲ RISKY — ${esc(g.why)}`:`✕ NO-GO — ${esc(g.why)}`;
  const more=g.risks.length>1?`<div class="dim" style="font-size:11px;margin-top:2px">also: ${g.risks.slice(1).map(esc).join(' · ')}</div>`:'';
  const row=(icon,html,title)=>`<div class="gng-row" style="display:flex;gap:6px;align-items:baseline;margin-top:4px"${title?` title="${esc(title)}"`:''}><span style="width:16px;flex:none">${icon}</span><span style="flex:1">${html}</span></div>`;
  const mo=g.money, od=g.odds, e=g.economics;
  const result=e.net<0?'Projected loss '+fM(-e.net):e.net>0?'Projected cash gain '+fM(e.net):'Cash break-even';
  const forecast=`<div class="gng-forecast" style="color:${e.net<0?'var(--warn)':'var(--ink)'}">${result} if successful${e.contribution<0 && e.contribution!==e.net?' · job loss '+fM(-e.contribution):''}</div>`;
  const money=row('💰',`<b>${fM(mo.now)}</b> now${mo.atFlight>0.005?` · ${fM(mo.runway)} all-in to fly`:''} · <span style="color:${mo.after<0?'var(--bad)':'var(--ink)'}">${mo.after<0?fM(-mo.after)+' short':fM(mo.after)+' left after'}</span>`,
    `Cash ${fM(mo.cash)}. All-in = build, flight, tests, rehearsal and the agency's running costs until the mission ends: ${fM(mo.runway)}. The same figure the Last Flight card and the checklist keep back.`);
  const odds=row('🎯',`<b>${pct(od.success)}</b> success${od.ceiling!=null?` · <span style="color:var(--warn)">team cap ${pct(od.ceiling)}</span>`:''}${od.anomaly>0?` · anomaly ${pct(od.anomaly)}`:''}${od.weatherGo!=null?` · weather GO ${od.weatherGo}%`:''}`,
    `Recommended: ${pct(od.target)}+. Anomalies are in-flight calls (rehearsal and flight directors cut them); weather is the chance the range is GO on the day.`);
  let tests;
  if(g.test.fixed) tests=row('🔥',`<span class="dim">${esc(TEST_LEVELS[g.test.level].name)}${g.rehearsal.on?' · rehearsed':''} — set when this hull was committed</span>`);
  else{
    const chips=g.test.options.map(o=>`<button class="btn gng-test" style="flex:1;padding:3px 4px;font-size:11px;line-height:1.25;${g.test.level===o.level?'border-color:var(--readout);color:var(--readout)':''}" onclick="setTestLevel(${o.level})" ${o.locked?'disabled':''} title="${esc(o.name)}${o.cost?` · ${fM(o.cost)}, +${o.months} mo`:''}${o.locked?' — needs Flight Qualification research':''}">${o.locked?'🔒 ':''}${GO_TEST_SHORT[o.level]||esc(o.name)} ${o.locked?'':pct(o.odds)}${o.cost?`<br><span class="dim" style="font-size:10px">${fM(o.cost)} · ${o.months} mo</span>`:''}</button>`).join('');
    const reh=g.rehearsal.useful?`<button class="btn gng-reh" style="width:100%;margin-top:4px;padding:3px 4px;font-size:11px;${g.rehearsal.on?'border-color:var(--readout);color:var(--readout)':''}" onclick="toggleRehearsal()">📋 ${g.rehearsal.on?'Rehearsing':'Rehearse'} — anomaly ${pct(od.anomalyBase)} → ${pct(od.anomalyRehearsed)} · ${fM(g.rehearsal.cost)}, +${REHEARSAL_MONTHS} mo</button>`:'';
    tests=`<div class="gng-row" style="margin-top:5px"><div style="display:flex;gap:4px">${chips}</div>${reh}</div>`;
  }
  const team=goTeamRowHTML(g);
  const calls=row('📞',`Launch calls: <b>${LAUNCH_POLICIES[g.policy].label}</b> · <a href="#" onclick="cycleLaunchPolicy();return false" style="color:var(--readout)">change</a>`, LAUNCH_POLICIES[g.policy].tip+' In-flight anomalies always ask.');
  return `<div id="${esc(id)}" class="gonogo gng-${g.verdict}" data-verdict="${g.verdict}" style="border:1px solid ${col};border-radius:4px;padding:6px 8px;margin-top:6px;text-align:left;font-size:12px">
    <div class="gng-verdict" style="font-weight:700;color:${col}">${head}${g.verdict==='go'?' <span class="dim" style="font-weight:400">· Space</span>':''}</div>${more}
    ${money}${forecast}${odds}${tests}${team}${calls}
    ${detailsHTML?`<details class="gng-details" data-fold="commitment" style="margin-top:4px"><summary class="dim" style="font-size:11px;cursor:pointer">Commitment details</summary>${detailsHTML}</details>`:''}
  </div>`;
}
function renderBenchLaunch(){
  const host=$('benchLaunch'); if(!host) return;
  let m,v,sim,chk;
  try{ m=curMission(); if(!m){ setHTML(host,''); return; } v=computeVehicle(); sim=m.profile?simulateMission(m):null; chk=canLaunch(v,m,sim); }
  catch(e){ setHTML(host,''); return; }
  const sf=canStaticFire();
  const launchView=launchCommitmentActionView(m,v,sim), quote=launchView.quote;
  chk=launchView.check;
  const launchLabel=launchView.label, launchAction=launchView.action;
  const quoteStages=quote.trackedBuild
    ? `<div class="flag" style="margin-top:5px;text-align:left"><b>Commitment:</b> ${fM(quote.buildCost)} build now · ${fM(quote.buildCarry)} operating carry through rollout · ${fM(quote.flightBurn)} flight/test later · keep ${fM(quote.launchCarry)} launch-period reserve.<br><span class="dim">Nominal rollout ${dayToDate(quote.nominalReadyAbs)} · flight decision ${dayToDate(quote.nominalFlightAbs)} · end-to-end runway ${fM(quote.endToEndRunway)}. Outcome remains probabilistic (${Math.round(quote.successProbability*100)}% modeled reliability). Current projection; future flight/carry costs are recalculated at rollout.</span></div>`
    : `<div class="flag" style="margin-top:5px;text-align:left"><b>Commitment:</b> ${fM(quote.cashNow)} hardware/flight now${quote.buildCredit?` after ${fM(round2(quote.listedBuildCost-quote.buildCost))} prepaid stock credit`:''} · ${fM(quote.buildCarry+quote.launchCarry)} operating reserve.${quote.waitDays?` Window wait ${quote.waitDays} d · ${fM(quote.waitCarry)} carry.`:""}<br><span class="dim">${quote.buildSaveDays?`${quote.buildSaveDays} stock-saved assembly days · `:''}Nominal flight decision ${dayToDate(quote.nominalFlightAbs)} · end-to-end runway ${fM(quote.endToEndRunway)} · ${Math.round(quote.successProbability*100)}% modeled reliability. Current projection; non-committed future costs are recalculated at rollout.</span></div>`;
  const report=flightReport(m,v,sim,null);
  const fired=state._staticFires&&state._staticFires[state.stages[0]&&state.stages[0].eng]||0;
  const cap=padMassCap(), padUse=v&&cap!==Infinity?v.liftoff/cap:0;
  const padBar = padUse>0.6 ? `<div style="margin-top:6px" title="Pad structural limit — ground R&D raises it">
      <div style="display:flex;justify-content:space-between;font-size:11px;font-family:var(--mono)"><span class="dim">PAD LOAD</span><span style="color:${padUse>1?'var(--bad)':padUse>0.85?'var(--warn)':'var(--muted)'}">${v.liftoff.toFixed(0)} / ${cap} t</span></div>
      <div style="height:4px;background:var(--panel2);border-radius:2px;overflow:hidden"><div style="height:100%;width:${Math.min(100,padUse*100)}%;background:${padUse>1?'var(--bad)':padUse>0.85?'var(--warn)':'var(--readout)'}"></div></div>
    </div>` : '';
  /* one-more-launch: a finished hull for this mission flies first; a Δv shortfall offers the exact resize */
  const gng=launchGoNoGo();
  const readyView=gng.hull?gng.view:null, readyRec=readyView?.record;
  const sizePlan=!chk.ok&&!readyView&&AUTOSIZE_BLOCK_RE.test(chk.why||'')?autoSizePlan(m):null;
  const primaryHTML=readyView
    ? `<button class="launch" style="width:100%" onclick="launchFromHangar('${readyRec.id}','${readyRec.hullId}','${readyView.action.id}')" ${actionButtonAttrs(readyView.action)}>${readyView.check.ok?readyView.label:'Hull grounded'}</button>
       <div class="dim" style="font-size:12px;text-align:center;margin-top:4px">${esc(rocketName(readyRec.hullId))} is built and waiting in the hangar</div>${beforeFlyingHTML(m,readyRec)}${withOrderSpec(readyRec,()=>cutoffPanelHTML(readyRec))}
       ${goNoGoHTML(gng,missionNetHTML(m,readyView.vehicle,readyView.simulation,gng.economics))}${withOrderSpec(readyRec,()=>orbitClimbHTML(computeVehicle()))}
       <button class="btn ghost" style="width:100%;margin-top:6px;font-size:12px" onclick="launch(false,null,'${launchAction.id}')" ${actionButtonAttrs(launchAction)}>${chk.ok?'Or commit another build — '+fM(quote.cashNow)+' now':'Another build unavailable'}</button>`
    : `<button class="launch" ${sizePlan?'data-waiting ':''}style="width:100%" onclick="launch(false,null,'${launchAction.id}')" ${actionButtonAttrs(launchAction)}>${chk.ok?launchLabel:'Commit unavailable'}</button>
    ${goNoGoHTML(sizePlan&&gng?Object.assign({},gng,{why:'this rocket falls short of the job'}):gng,quoteStages)}${orbitClimbHTML(v)}`; /* the brief above already gives the numbers */
  const onOrder=buildQueueList().find(o=>o.missionId===m.id), handoff=readyView?`<button class="btn ghost bench-handoff" type="button" onclick="setTab('operations')">Review it in Operations →</button>`
    :onOrder?`<button class="btn ghost bench-handoff" type="button" onclick="setTab('production')">✓ On order. Follow it in Production →</button>`:'';
  const brief=benchBriefHTML(m,readyView?readyView.vehicle:v,readyView?readyView.simulation:sim,!!readyView,sizePlan);
  setHTML(host,`${brief}${handoff}${primaryHTML}${lastFlightCardHTML()}${investigationsHTML()}
    ${launchPadCap()>1?`<div class="dim" style="font-size:11px;text-align:center;margin-top:2px">Pads: ${padSlotsLeft()}/${launchPadCap()} free this month</div>`:''}
    ${damagedPadCount()>0?`<div class="dim" style="font-size:11px;text-align:center;margin-top:2px;color:var(--warn)" title="A catastrophic ascent loss damages the pad it flew from">⚠ ${damagedPadCount()} pad${damagedPadCount()===1?'':'s'} under repair</div>`:''}
    <div style="display:flex;gap:6px;margin-top:8px;align-items:center">
      <button class="btn" style="flex:1;font-size:12px" onclick="staticFire()" ${sf.ok?'':'disabled'} title="One-off Bench action: bolt the first stage to the stand and light it. Separate from Static Fire Test Program research. Clean burn = heritage credit (${fired}/${STATIC_HERITAGE_CAP} ground). Anomaly = fixed, next launch +${Math.round(STATIC_FIX_BONUS*100)}% rel.">🔥 Bench static fire ${sf.ok?fM(STATIC_FIRE_COST):('· '+sf.why)}</button>
      <button class="btn ghost" style="font-size:12px;padding:6px 9px" onclick="toggleSfx()" title="${state.sfxMute?'Unmute':'Mute'} workshop sounds">${state.sfxMute?'🔇':'🔊'}</button>
    </div>
    <div style="margin-top:5px;font-size:12px">${pageLink('Compare every test for this flight',"setTab('testing')")}</div>
    ${state.staticFixBonus?`<div class="flag ok" style="margin-top:5px">🔧 Test-stand fix waiting${state.staticFixEng&&ENGINES[state.staticFixEng]?` for ${ENGINES[state.staticFixEng].name}`:''}: next launch that uses it +${Math.round(state.staticFixBonus*100)}% reliability.</div>`:''}
    ${padBar}
    <div class="dim" style="margin-top:8px;padding-top:7px;border-top:1px solid var(--line);font:11px/1.45 var(--mono)">FLIGHT PLAN · ${report.payload>=1?report.payload.toFixed(2)+' t':Math.round(report.payload*1000)+' kg'} payload · ${report.liftoff.toFixed(1)} t liftoff · Δv ${Math.round(report.totalDv).toLocaleString()} m/s · TWR ${report.twr.toFixed(2)} · ${report.stages} stage${report.stages===1?'':'s'}${report.days?' · '+report.days+' d mission':''}</div>`);
}
// Design-bench editor tabs: consolidate the stacked editor cards under a few tabs. The cards keep
// their ids (render functions untouched); this only builds the tab bar, hides tabs whose cards are
// all empty/hidden for the current mission, and shows the active panel.
const BENCH_TABS=[
  {key:'vehicle',   label:'🚀 Vehicle'},
  {key:'modules',   label:'🛰 Modules'},
  {key:'customize', label:'🎨 Customize'},
  {key:'designs',   label:'💾 Saved Designs'},
  {key:'families',  label:'🧬 Families'},
  {key:'mission',   label:'◎ Mission'},
];
let benchTab='vehicle';
function setBenchTab(k){ benchTab=k; renderBenchTabs(); }
function renderBenchTabs(){
  const bar=$('benchTabs'); if(!bar) return;
  const panels=document.querySelectorAll('.bench-panel');
  const hasContent={};
  panels.forEach(p=>{ const k=p.getAttribute('data-benchtab'); let any=false;
    p.querySelectorAll('.card').forEach(c=>{ if(!c.classList.contains('hidden') && !(hangar&&c.classList.contains('bench-sliders')) && (c.innerHTML||'').trim()) any=true; });
    hasContent[k]=any; });
  const avail=BENCH_TABS.filter(t=>hasContent[t.key]);
  if(avail.length && !avail.some(t=>t.key===benchTab)) benchTab=avail[0].key; // active tab emptied → fall back
  bar.innerHTML=avail.map(t=>`<button class="bench-tab ${t.key===benchTab?'active':''}" onclick="setBenchTab('${t.key}')">${t.label}</button>`).join('');
  panels.forEach(p=>{ const k=p.getAttribute('data-benchtab'); p.classList.toggle('active', k===benchTab && !!hasContent[k]); });
}
// #37: bench readout line for the Max-Q structural check, driven by the same structuralLoadAssessment
// the outcome model uses. Presented as a qualitative band plus the fairing interaction,
// so the player can see WHY a fairing choice matters for THIS design before a failure teaches them.
function structuralLoadFlag(m, v){
  const crewed=!!(m&&m.crew>0), sl=structuralLoadAssessment(m, v, crewed);
  const cls = sl.band==='Severe'?'flag bad' : sl.band==='High'?'flag warn' : 'flag';
  let note='';
  if(!crewed){
    if(sl.fairing==='none' && sl.qStress>0.3) note=' — no fairing on this high-Q ascent; fit one to cut structural-failure risk';
    else if(sl.fairing==='none') note=' — no fairing, but this ascent is gentle enough to carry it';
    else if(sl.fairing==='heavy' && sl.qStress>0.2) note=' — the reinforced fairing is absorbing the load';
  } else if(sl.qStress>0.4) note=' — an aggressive, high-Q ascent for a crewed vehicle';
  if(!note&&sl.qStress>=0.3) note=' — a very hard climb: more propellant or fewer engines ease it';
  const dim=(sl.band==='Nominal'||sl.band==='Low')?' style="opacity:.85"':'';
  return `<div class="${cls}"${dim}>🛡 Structural load: ${sl.band}${note}</div>`;
}
function renderReadout(){
  const m=curMission();
  if(m.profile){ renderProfileReadout(m); return; }
  const v=computeVehicle();
  const need=effectiveReqDv(m); // #114: base reqDv + any plane-change surcharge
  const pct=Math.min(100, v.totalDv/need*100);
  const meets=v.totalDv>=need;
  const fillColor=meets?'var(--ok)':(pct>70?'var(--warn)':'var(--bad)');
  const markerPos=Math.min(100,(need/Math.max(v.totalDv,need))*100);
  const chk=canLaunch(v,m);
  const economics=missionNetEconomics(m,v,null,chk.quote), rel=shownOdds(m,v,null);
  const e0=v.sm[0].eng;
  const ispEff=(((e0.ispSL+e0.ispVac)/2)*ispMult()).toFixed(0); // #2b: reflect research Isp bonus in the shown equation

  let flags='';
  flags+=vehicleScaleHTML();
  flags+=structuralLoadFlag(m, v);
  { const _inc=inclinationDv(m); if(_inc>0){
      const below=m.inclination<LAUNCH_SITE_LAT;
      const why=below ? `below the Cape's ${LAUNCH_SITE_LAT}° — a plane change` : `above the Cape's ~${LAUNCH_SITE_MAX_DIRECT_INCL}° range-safety ceiling — a dogleg`;
      flags+=`<div class="flag">🛰 Target inclination ${m.inclination}° is ${why} adds +${fI(_inc)} m/s to the ${fI(m.reqDv)} m/s baseline (${fI(need)} m/s total).</div>`;
    } }
  if(!meets) flags+=`<div class="flag bad">▲ Δv short by ${fI(need-v.totalDv)} m/s.</div>`;
  if(v.twr<=1.0) flags+=`<div class="flag bad">▲ Liftoff TWR ${v.twr.toFixed(2)} ≤ 1 — won't leave the pad (add engines or cut mass).</div>`;
  else if(v.twr<1.2) flags+=`<div class="flag warn">△ Liftoff TWR ${v.twr.toFixed(2)} is marginal — leaves the pad sluggishly. (Upper-stage TWR is shown per stage but is advisory: Δv here is the ideal rocket equation, with no gravity-loss penalty.)</div>`;
  if(v.toOrbit){ if(v.gravLoss>1700) flags+=`<div class="flag warn">▾ Gravity takes ${fI(v.gravLoss)} m/s on the way up. A slow climb pays more: add thrust to get some of it back.</div>`; }
  else if(v.flown){ if(v.gravLoss>1200) flags+=`<div class="flag warn">▾ Gravity takes ${fI(v.gravLoss)} m/s while the engines burn. Add thrust to get some of it back.</div>`; }
  else if(v.gravLoss>200){ const worst=(v.stageGravLoss||[]).reduce((b,l,i)=>l>(b.l||0)?{l,i}:b,{l:0,i:0}); flags+=`<div class="flag ${v.gravLoss>800?'warn':''}">▾ Gravity losses −${fI(v.gravLoss)} m/s from low thrust-to-weight${(v.stageGravLoss&&v.stageGravLoss.length>1)?` (worst: stage ${worst.i+1})`:''} — add or upsize engines to recover that Δv.</div>`; }
  if(meets && v.twr>1.2) flags+=`<div class="flag ok">✓ Cleared to fly. Reliability ${Math.round(rel*100)}%.</div>`;
  if(bayBuildDelta(m)>0) flags+=`<div class="flag warn">△ Over assembly-bay capacity (${vehicleUnits(m)}/${bayCapacity()} units) — build runs +${bayBuildDelta(m)} mo and −${(overstretchRelPenalty(m)*100).toFixed(1)}% reliability. Expand Assembly Bays in Orbital Ops.</div>`;
  if(cadenceSurcharge()>0) flags+=`<div class="flag warn">△ Build cadence ${Math.round(cadenceLoad()*100)}% of sustainable — rush surcharge +${Math.round(cadenceSurcharge()*100)}% on this build. Slow down or expand Assembly Bays.</div>`;
  if(investorConfidenceBuildPenalty()>0) flags+=`<div class="flag warn">△ Investor confidence shaken — ${Math.round(recentLossSeverity()*10)/10} recent loss severity, +${Math.round(investorConfidenceBuildPenalty()*100)}% build cost, government funding down ${Math.round((1-investorConfidenceFundMult())*100)}%. Confidence rebuilds as losses age out or you fly a success.</div>`;
  { const _mb=materialCostMult(); if(_mb>1.05) flags+=`<div class="flag warn">△ Raw-material market hot — +${Math.round((_mb-1)*100)}% on this build. Prices drift back over the months.</div>`; else if(_mb<0.95) flags+=`<div class="flag ok">📦 Raw-material market favorable — −${Math.round((1-_mb)*100)}% on every order placed now.</div>`; }
  if(v.crewed && v.twr>1.2 && meets && !state.research.launch_escape) flags+=`<div class="flag warn">△ No escape system — a failure at ${100-Math.round(rel*100)}% odds loses the crew.</div>`;
  { const R=backRead(m); if(R&&!R.ok) flags+=`<div class="flag bad"><span>The first stage will be lost. ${R.why} ${R.tip}</span></div>`; }
  if(recoveryActive(m)) flags+=`<div class="flag ok">♻ Reusable booster fitted — ${recoveryRefly(m)?`the next order refits ${esc((refitCandidate(m)||{}).serial||'a recovered rocket')}: build ×${refurbCostMult().toFixed(2)}, turnaround −1 mo${refurbWear()>0?`, wear ${refurbWear().toFixed(1)} of ${REFLY_WEAR_MAX} (−${(refurbRelPenalty()*100).toFixed(1)}% rel)`:''}`:`+${fM(BACK_KITS[backBy()].price)}. No recovered rocket is free to refit, so this one is new`}.</div>`;
  if(ispMult()>1||thrustMult()>1) flags+=`<div class="flag ok">⚙ Propulsion R&D on the launch vehicle: +${Math.round((ispMult()-1)*100)}% Isp · +${Math.round((thrustMult()-1)*100)}% thrust.</div>`;
  { const _hw=hardwareMaturity(curMission()); _hw.rows.forEach(r=>{ if(r.qual<0.9999) flags+=`<div class="flag warn">△ New engine — ${r.name}: ${r.qualFlights}/${QUAL_FLIGHTS} qualification flights, −${((1-r.qual)*100).toFixed(1)}% reliability. Each success qualifies it further; a static fire counts ${TEST_QUAL_CREDIT[1]}, an uncrewed test flight ${TEST_QUAL_CREDIT[2]}${researchQualCredit()<5?', Testing research up to '+(5-researchQualCredit())+' more':''}.</div>`; else if(r.rating<0.99) flags+=`<div class="flag warn">△ ${r.name} is rated ${(ENGINES[r.id].rel*100).toFixed(1)}% — −${((1-r.rating)*100).toFixed(1)}% reliability vs the fleet norm. Raw power at a price in dependability.</div>`; else if(r.rating>1.005) flags+=`<div class="flag ok">✓ ${r.name} is rated ${(ENGINES[r.id].rel*100).toFixed(1)}% — +${((r.rating-1)*100).toFixed(1)}% reliability over the fleet norm.</div>`; }); }
  { const _el=earlyLessonRel(); if(_el>0) flags+=`<div class="flag ok">📓 Lessons from ${state.earlyLessons} failed flight${state.earlyLessons>1?'s':''}: +${Math.round(_el*100)}% reliability on the next attempt (a young program learns fast; spent on the next success).</div>`; }
  { const _fh=fleetHeritageRelBonus(); if(_fh>0){ const _best=(state.stages||[]).map(s=>s.eng).concat(boostersFitted&&boostersFitted()?[state.boosters.eng]:[]).reduce((b,id)=>engineHeritageFrac(id)>engineHeritageFrac(b)?id:b); flags+=`<div class="flag ok">🏅 Flight heritage: ${ENGINES[_best].name} has ${engineHeritageFlights(_best)} proven flights — +${(_fh*100).toFixed(1)}% reliability and a cheaper build. Old workhorses stay valuable.</div>`; } }
  { const _st=solidInsertionTax(m); if(_st>0) flags+=`<div class="flag warn">△ Solid final stage on an orbital insertion — no throttle or shutdown to trim the burn: −${(_st*100).toFixed(0)}% reliability. A restartable liquid upper stage inserts more precisely.</div>`; }
  if(boostersFitted()){ const relCost=Math.round((1-boosterRelPenalty())*100); flags+=`<div class="flag ok">⫶ ${v.boosters.count} strap-on booster${v.boosters.count>1?'s':''} (${v.boosters.eng.name}${v.boosters.eng.solid?', solid':''}) — +${fI(v.boostDv||0)} m/s boost-phase Δv, combined-thrust liftoff${relCost>0?` · −${relCost}% reliability (extra failure points)`:''}.</div>`; }
  if(mfgBuildMult()<1||groundLaunchMult()<1||buildTimeCut()>=0.5) flags+=`<div class="flag ok">🏭 Industrial R&D: −${Math.round((1-mfgBuildMult())*100)}% build cost · −${Math.round((1-groundLaunchMult())*100)}% launch-ops cost${buildTimeCut()>=0.5?` · −${Math.round(buildTimeCut())} mo build time`:''}.</div>`;
  { const _rs=radSeverity(m), _pr=(m.crew>0?powerRad(m):0); if(_rs>=0.12||_pr>0) flags+=`<div class="flag ${_rs>=0.5||_pr>=0.3?'warn':''}">☢ Radiation ${_rs>=0.7?'extreme':_rs>=0.4?'high':_rs>=0.12?'moderate':'low'} (env ${radEnvironment(m)} · ${m.days||0}d)${_pr>0?` + onboard ${selfPoweredCraft(m)?'NEP reactor':powerSourceDef(state.powerSource).name}`:''} — ${state.research.rad_shielding?'shielding fitted':'<b>no shielding</b>'}: equipment ×${radEquipMult(m).toFixed(2)} fragility${m.crew>0?` · crew ×${radCrewMult(m).toFixed(2)}`:''}.</div>`; }
  const testBtns=TEST_LEVELS.map((t,i)=>`<button class="btn" style="flex:1;font-size:12px;${state.testLevel===i?'border-color:var(--readout);color:var(--readout)':''}" onclick="setTestLevel(${i})" ${testLevelUnlocked(i)?'':'disabled title="Needs Flight Qualification research"'}>${testLevelUnlocked(i)?'':'🔒 '}${t.name}${t.rel>0?` +${(t.rel*100)|0}%`:''}${t.cost>0?`<br><span class="dim" style="font-size:11px">${fM(t.cost)} · ${t.months} mo</span>`:''}</button>`).join('');
  // E1.5: pre-flight phase-by-phase reliability decomposition for the hover tooltip (informational —
  // no governing subsystem yet, nothing has failed). Reuses the same machinery resolveFlight rolls on.
  const relTip=esc(phaseBreakdownLines(flightPhaseBreakdown(subsystemReport(m,v,null,v.crewed)),null).join('\n'));

  setHTML($('readoutCard'), `
    <div class="mission-tag">Flying against</div>
    <div class="mission-name">${m.name} ${m.crew?`<span class="pill" style="color:var(--ignite);border-color:var(--hud-line)">${m.crew} crew · ${m.days<1?(m.days*24).toFixed(0)+'h':m.days+'d'}</span>`:''} ${state.completed[m.id]?`<span class="pill ok" title="${esc(reflightTitle(m))}">routine · ${Math.round(reflightPayoutFrac(m)*100)}%</span>`:''}</div>

    <div class="gauge" title="Δv (delta-v): total velocity change your vehicle can produce — the fuel budget for the whole mission. Must clear the mission's required Δv (the marker) to be flyable.">
      <div class="nums"><span class="achieved" style="color:${meets?'var(--ok)':'var(--ink)'}">${fI(v.totalDv)}<span style="font-size:12px;color:var(--muted)"> m/s Δv</span></span>
        <span class="req">req ${fI(need)}</span></div>
      <div class="bar"><div class="fill" style="width:${pct}%;background:${fillColor}"></div><div class="marker" style="left:${markerPos}%"></div></div>
    </div>

    <div class="metrics">
      <div class="metric" title="Thrust-to-weight ratio at liftoff. Below 1.0 the vehicle can't lift off at all; below ~1.2 it wastes Δv fighting gravity on the way up (see Gravity loss)."><div class="k">Liftoff TWR</div><div class="v" style="color:${v.twr>1.2?'var(--ink)':(v.twr>1?'var(--warn)':'var(--bad)')}">${v.twr.toFixed(2)}</div></div>
      <div class="metric" title="${v.toOrbit?'Speed gravity takes back on the way to orbit. Every rocket pays about 900 to 1,600 m/s':'Speed gravity takes back while the engines burn. More thrust gets some of it back'}"><div class="k">Gravity loss</div><div class="v" style="color:${v.gravLoss>(v.toOrbit?2000:1500)?'var(--bad)':(v.gravLoss>(v.toOrbit?1700:1200)?'var(--warn)':'var(--ink)')}">${v.gravLoss>1?'−'+fI(v.gravLoss)+' m/s':'—'}</div></div>
      <div class="metric" title="${relTip}"><div class="k">${domDot('engineering')}Reliability</div><div class="v">${Math.round(rel*100)}%</div></div>
      <div class="metric"><div class="k">Liftoff mass</div><div class="v">${v.liftoff.toFixed(1)} t</div></div>
      <div class="metric"><div class="k">Payload</div><div class="v">${v.payload>=1?v.payload.toFixed(2)+' t':(v.payload*1000).toFixed(0)+' kg'}</div></div>
      <div class="metric"><div class="k">${domDot('economy')}Build cost</div><div class="v">${fM(v.buildCost)}</div></div>
      <div class="metric"><div class="k">${domDot('economy')}Launch cost</div><div class="v">${fM(v.launchCost)}</div></div>
      <div class="metric"><div class="k">To launch</div><div class="v">${economics.quote.nominalFlightAbs-absDay()} d</div></div>
    </div>

    ${benchAnalysisOpen(flags)}${missionNetHTML(m,v,null,economics)}<div class="adv-only">${buildCostBreakdownHTML(m)}${subsystemBreakdownHTML(m,v)}</div>
    ${massFractionHTML(v)}

    <div class="eq">${v.toOrbit?'Δv = 9,400 + what the flight to orbit has to spare':`Δv = ${fI(need)} + what the flight has to spare for ${subGoalText(subGoal(m))}`}<br>
      stage 1: ${ispEff} · 9.81 · ln(${v.liftoff.toFixed(1)}/${(v.liftoff-state.stages[0].prop).toFixed(1)}) = ${fI(v.stageDv[0]+(v.stageGravLoss?v.stageGravLoss[0]:0))} m/s${(v.stageGravLoss&&v.stageGravLoss[0]>1)?` − ${fI(v.stageGravLoss[0])} grav = ${fI(v.stageDv[0])}`:''}<br>
      σ ${curSigma()} · ${v.totalEng} engine${v.totalEng>1?'s':''} · ${state.stages.length} stage${state.stages.length>1?'s':''}</div>

    <div class="dim readout-launch-link" style="font-size:12px;margin:6px 0">🔥 Test campaign: <b style="color:var(--ink)">${esc(TEST_LEVELS[state.testLevel].name)}</b>${state.rehearsal?' · 📋 rehearsed':''} — choose tests, rehearsal and launch calls in the go/no-go block on the left.</div>

    ${flags}</details>
    ${benchQueueHTML(m)}`);
}

function renderProfileReadout(m){
  const v=computeVehicle();
  const sim=simulateMission(m);
  const chk=canLaunch(v,m,sim);
  const economics=missionNetEconomics(m,v,sim,chk.quote);
  const rel=shownOdds(m,v,sim);
  const fails=sim.legs.filter(l=>!l.pass).length;
  const legRows=sim.legs.map(l=>{
    const VEHICLE_LABEL={transfer:'transfer stage',descent:'descent stage',ascent:'ascent stage'};
    let detail;
    if(l.isru) detail=l.local?`<span style="color:var(--ok)">${l.local.tons.toFixed(1)} t made at ${esc(facilityById(l.local.site).name)}</span>, of ${l.local.have.toFixed(1)} t in its tank`:`<span style="color:var(--ok)">${l.isru}</span> covers this burn — no carried propellant spent`;
    else if(l.by==='lv') detail=`LV lofts ${l.mass.toFixed(1)} t · capacity ${fI(l.cap)} m/s${l.twr?` · TWR ${l.twr.toFixed(2)}`:''}`;
    else detail=`${VEHICLE_LABEL[l.by]||l.by} pushes ${l.mass.toFixed(1)} t · tank gives ${fI(l.cap)} m/s${l.ga?` · <span style="color:var(--ok)">gravity assist −8%</span>`:''}`;
    if(!l.isru&&l.local) detail+=`. <span style="color:var(--warn)">${esc(localFuelText(l.local))}</span>`;
    const depotNote = (l.name==='Ascent to LEO' && state.depotUse>0) ? ` · <span style="color:var(--readout)">+${state.depotUse.toFixed(1)} t from depot after this leg</span>` : '';
    const phasingNote = l.phasingDv ? ` · <span style="color:var(--warn)">+${fI(l.phasingDv)} m/s rendezvous phasing — this mission's plane doesn't match the depot's</span>` : '';
    return `<div class="leg ${l.pass?'':'bad'}">
      <span class="legname" style="color:${l.pass?'var(--ok)':'var(--bad)'}">${l.pass?'✓':'✕'} ${l.name}</span>
      <span class="legdv">${fI(l.dv)} m/s</span>
      <span class="legdetail">${detail}${depotNote}${phasingNote}</span></div>`;
  }).join('');
  const testBtns=TEST_LEVELS.map((t,i)=>`<button class="btn" style="flex:1;font-size:12px;${state.testLevel===i?'border-color:var(--readout);color:var(--readout)':''}" onclick="setTestLevel(${i})" ${testLevelUnlocked(i)?'':'disabled title="Needs Flight Qualification research"'}>${testLevelUnlocked(i)?'':'🔒 '}${t.name}${t.rel>0?` +${(t.rel*100)|0}%`:''}${t.cost>0?`<br><span class="dim" style="font-size:11px">${fM(t.cost)} · ${t.months} mo</span>`:''}</button>`).join('');

  let flags='';
  flags+=vehicleScaleHTML();
  flags+=structuralLoadFlag(m, v);
  if(fails) flags+=`<div class="flag bad">▲ ${fails} leg${fails>1?'s':''} short — fix the red rows above.</div>`;
  else flags+=`<div class="flag ok">✓ Every leg passes. Mission reliability ${Math.round(rel*100)}%.</div>`;
  if(sim.boiloff) flags+= sim.boiloff.controlled
    ? `<div class="flag ok">❄ Cryo boil-off (controlled): ~${sim.boiloff.lost} t evaporates as coast phases progress.</div>`
    : `<div class="flag warn">❄ Cryo boil-off: ~${sim.boiloff.lost} t of cryogenic propellant evaporates during coast phases. Cryogenic Boil-off Control research cuts the rate ~4×.</div>`;
  if(m.profile&&m.profile.some(l=>legCoastDays(l)>0)) flags+=`<div class="flag" style="opacity:.85">◷ Coast timing uses this profile's authored phase durations; remaining mission days are tail coast.</div>`;
  else if(m.profile&&(m.days||0)>0) flags+=`<div class="flag" style="opacity:.85">◷ Coast timing is approximate: this mission's duration is modeled after departure, before later burns when present.</div>`;
  if(bayBuildDelta(m)>0) flags+=`<div class="flag warn">△ Over assembly-bay capacity (${vehicleUnits(m)}/${bayCapacity()} units) — build runs +${bayBuildDelta(m)} mo and −${(overstretchRelPenalty(m)*100).toFixed(1)}% reliability. Expand Assembly Bays in Orbital Ops.</div>`;
  if(cadenceSurcharge()>0) flags+=`<div class="flag warn">△ Build cadence ${Math.round(cadenceLoad()*100)}% of sustainable — rush surcharge +${Math.round(cadenceSurcharge()*100)}% on this build. Slow down or expand Assembly Bays.</div>`;
  if(investorConfidenceBuildPenalty()>0) flags+=`<div class="flag warn">△ Investor confidence shaken — ${Math.round(recentLossSeverity()*10)/10} recent loss severity, +${Math.round(investorConfidenceBuildPenalty()*100)}% build cost, government funding down ${Math.round((1-investorConfidenceFundMult())*100)}%. Confidence rebuilds as losses age out or you fly a success.</div>`;
  { const _mb=materialCostMult(); if(_mb>1.05) flags+=`<div class="flag warn">△ Raw-material market hot — +${Math.round((_mb-1)*100)}% on this build. Prices drift back over the months.</div>`; else if(_mb<0.95) flags+=`<div class="flag ok">📦 Raw-material market favorable — −${Math.round((1-_mb)*100)}% on every order placed now.</div>`; }
  if(!state.research.launch_escape) flags+=`<div class="flag warn">△ No escape system — a failure at ${100-Math.round(rel*100)}% odds loses the crew.</div>`;
  { const R=backRead(m); if(R&&!R.ok) flags+=`<div class="flag bad"><span>The first stage will be lost. ${R.why} ${R.tip}</span></div>`; }
  if(recoveryActive(m)) flags+=`<div class="flag ok">♻ Reusable booster fitted — ${recoveryRefly(m)?`the next order refits ${esc((refitCandidate(m)||{}).serial||'a recovered rocket')}: build ×${refurbCostMult().toFixed(2)}, turnaround −1 mo${refurbWear()>0?`, wear ${refurbWear().toFixed(1)} of ${REFLY_WEAR_MAX} (−${(refurbRelPenalty()*100).toFixed(1)}% rel)`:''}`:`+${fM(BACK_KITS[backBy()].price)}. No recovered rocket is free to refit, so this one is new`}.</div>`;
  if(ispMult()>1||thrustMult()>1) flags+=`<div class="flag ok">⚙ Propulsion R&D on the launch vehicle: +${Math.round((ispMult()-1)*100)}% Isp · +${Math.round((thrustMult()-1)*100)}% thrust.</div>`;
  { const _hw=hardwareMaturity(curMission()); _hw.rows.forEach(r=>{ if(r.qual<0.9999) flags+=`<div class="flag warn">△ New engine — ${r.name}: ${r.qualFlights}/${QUAL_FLIGHTS} qualification flights, −${((1-r.qual)*100).toFixed(1)}% reliability. Each success qualifies it further; a static fire counts ${TEST_QUAL_CREDIT[1]}, an uncrewed test flight ${TEST_QUAL_CREDIT[2]}${researchQualCredit()<5?', Testing research up to '+(5-researchQualCredit())+' more':''}.</div>`; else if(r.rating<0.99) flags+=`<div class="flag warn">△ ${r.name} is rated ${(ENGINES[r.id].rel*100).toFixed(1)}% — −${((1-r.rating)*100).toFixed(1)}% reliability vs the fleet norm. Raw power at a price in dependability.</div>`; else if(r.rating>1.005) flags+=`<div class="flag ok">✓ ${r.name} is rated ${(ENGINES[r.id].rel*100).toFixed(1)}% — +${((r.rating-1)*100).toFixed(1)}% reliability over the fleet norm.</div>`; }); }
  { const _el=earlyLessonRel(); if(_el>0) flags+=`<div class="flag ok">📓 Lessons from ${state.earlyLessons} failed flight${state.earlyLessons>1?'s':''}: +${Math.round(_el*100)}% reliability on the next attempt (a young program learns fast; spent on the next success).</div>`; }
  { const _fh=fleetHeritageRelBonus(); if(_fh>0){ const _best=(state.stages||[]).map(s=>s.eng).concat(boostersFitted&&boostersFitted()?[state.boosters.eng]:[]).reduce((b,id)=>engineHeritageFrac(id)>engineHeritageFrac(b)?id:b); flags+=`<div class="flag ok">🏅 Flight heritage: ${ENGINES[_best].name} has ${engineHeritageFlights(_best)} proven flights — +${(_fh*100).toFixed(1)}% reliability and a cheaper build. Old workhorses stay valuable.</div>`; } }
  { const _st=solidInsertionTax(m); if(_st>0) flags+=`<div class="flag warn">△ Solid final stage on an orbital insertion — no throttle or shutdown to trim the burn: −${(_st*100).toFixed(0)}% reliability. A restartable liquid upper stage inserts more precisely.</div>`; }
  if(boostersFitted()){ const relCost=Math.round((1-boosterRelPenalty())*100); flags+=`<div class="flag ok">⫶ ${v.boosters.count} strap-on booster${v.boosters.count>1?'s':''} (${v.boosters.eng.name}${v.boosters.eng.solid?', solid':''}) — +${fI(v.boostDv||0)} m/s boost-phase Δv, combined-thrust liftoff${relCost>0?` · −${relCost}% reliability (extra failure points)`:''}.</div>`; }
  if(mfgBuildMult()<1||groundLaunchMult()<1||buildTimeCut()>=0.5) flags+=`<div class="flag ok">🏭 Industrial R&D: −${Math.round((1-mfgBuildMult())*100)}% build cost · −${Math.round((1-groundLaunchMult())*100)}% launch-ops cost${buildTimeCut()>=0.5?` · −${Math.round(buildTimeCut())} mo build time`:''}.</div>`;
  { const _rs=radSeverity(m), _pr=(m.crew>0?powerRad(m):0); if(_rs>=0.12||_pr>0) flags+=`<div class="flag ${_rs>=0.5||_pr>=0.3?'warn':''}">☢ Radiation ${_rs>=0.7?'extreme':_rs>=0.4?'high':_rs>=0.12?'moderate':'low'} (env ${radEnvironment(m)} · ${m.days||0}d)${_pr>0?` + onboard ${selfPoweredCraft(m)?'NEP reactor':powerSourceDef(state.powerSource).name}`:''} — ${state.research.rad_shielding?'shielding fitted':'<b>no shielding</b>'}: equipment ×${radEquipMult(m).toFixed(2)} fragility${m.crew>0?` · crew ×${radCrewMult(m).toFixed(2)}`:''}.</div>`; }

  // E1.5: pre-flight phase-by-phase reliability decomposition for the hover tooltip (informational —
  // no governing subsystem yet). sim is already computed above; crewed follows v.crewed as elsewhere.
  const relTip=esc(phaseBreakdownLines(flightPhaseBreakdown(subsystemReport(m,v,sim,v.crewed)),null).join('\n'));

  setHTML($('readoutCard'), `
    <div class="mission-tag">Mission profile — every leg must pass</div>
    <div class="mission-name">${m.name} <span class="pill" style="color:var(--ignite);border-color:var(--hud-line)">${m.crew} crew · ${m.days}d</span> ${state.completed[m.id]?`<span class="pill ok" title="${esc(reflightTitle(m))}">routine · ${Math.round(reflightPayoutFrac(m)*100)}%</span>`:''}</div>

    <div class="legs">${legRows}</div>

    <div class="metrics">
      <div class="metric" title="${relTip}"><div class="k">${domDot('engineering')}Mission reliability</div><div class="v">${Math.round(rel*100)}%</div></div>
      <div class="metric"><div class="k">${domDot('crew')}Crew module</div><div class="v">${sim.crewMass.toFixed(2)} t</div></div>
      <div class="metric"><div class="k">LV liftoff mass</div><div class="v">${v.liftoff.toFixed(1)} t</div></div>
      <div class="metric"><div class="k">To LEO</div><div class="v">${v.payload.toFixed(2)} t</div></div>
      <div class="metric"><div class="k">${domDot('economy')}Build cost</div><div class="v">${fM(v.buildCost)}</div></div>
      <div class="metric"><div class="k">${domDot('economy')}Launch cost</div><div class="v">${fM(v.launchCost)}</div></div>
      <div class="metric"><div class="k">To launch</div><div class="v">${economics.quote.nominalFlightAbs-absDay()} d</div></div>
    </div>

    ${benchAnalysisOpen(flags)}${missionNetHTML(m,v,sim,economics)}<div class="adv-only">${buildCostBreakdownHTML(m)}${subsystemBreakdownHTML(m,v)}</div>
    ${massFractionHTML(v)}

    <div class="eq">The launch vehicle lofts the whole stack (${v.payload.toFixed(1)} t) to LEO; the transfer stage then spends one tank across ${sim.inSpaceLegs} deep-space burn${sim.inSpaceLegs>1?'s':''}, lighter after each — yet every burn still hauls everything still attached.${m.modules.includes('lander')?' The descent stage is dropped on the surface after landing; the ascent stage returns alone to meet the transfer stage.':''}${state.depotUse>0?` This run draws <b style="color:var(--readout)">${state.depotUse.toFixed(1)} t</b> from the LEO depot — propellant that never had to be launched from Earth.`:''}${ISRU_FREE_LEG[m.id]&&state.research[ISRU_FREE_LEG[m.id].research]?` <b style="color:var(--ok)">${ISRU_FREE_LEG[m.id].label}</b> is online — the ${ISRU_FREE_LEG[m.id].leg} burn is produced on-site.`:''}${missionAerocaptureLeg(m)&&state.research.aerocapture?` <b style="color:var(--ok)">Aerocapture</b> is online — the ${missionAerocaptureLeg(m)} burn costs 70% less, the atmosphere doing the rest.`:''}</div>

    <div class="dim readout-launch-link" style="font-size:12px;margin:6px 0">🔥 Test campaign: <b style="color:var(--ink)">${esc(TEST_LEVELS[state.testLevel].name)}</b>${state.rehearsal?' · 📋 rehearsed':''} — choose tests, rehearsal and launch calls in the go/no-go block on the left.</div>

    ${flags}</details>
    ${benchQueueHTML(m)}`);
}
// Pure helpers (testable without Three.js):
const MAP3D_PLANET_SKIN_VARIANT='photographic'; // packaged locally: no external requests at play time
const MAP3D_TEXTURE_ASSET={
  sun:'assets/texture-sun.jpg', mercury:'assets/texture-mercury.jpg', venus:'assets/texture-venus.jpg',
  earth:'assets/texture-earth-daymap.jpg', moon:'assets/texture-moon.jpg', mars:'assets/texture-mars.jpg',
  jupiter:'assets/texture-jupiter.jpg', saturn:'assets/texture-saturn.jpg', uranus:'assets/texture-uranus.jpg', neptune:'assets/texture-neptune.jpg', pluto:'assets/texture-pluto.jpg', charon:'assets/texture-charon.jpg',
  earth_day8k:'assets/texture-earth-day-8k.jpg', earth_night:'assets/texture-earth-lights.jpg', earth_clouds:'assets/texture-earth-clouds-4k.jpg', earth_water:'assets/texture-earth-water-8k.png',
};
const map3dPhotoTextureCache={};
function map3dPhotoTexture(id){
  const embedded=(typeof window!=='undefined' && window.__OV_TEXTURE_DATA__);
  const asset=(embedded&&embedded[id]) || MAP3D_TEXTURE_ASSET[id];
  if(!asset) return null;
  if(map3dPhotoTextureCache[id]) return map3dPhotoTextureCache[id];
  const tx=new THREE.TextureLoader().load(asset);
  tx.wrapS=THREE.RepeatWrapping; tx.wrapT=THREE.ClampToEdgeWrapping; tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4;
  map3dPhotoTextureCache[id]=tx;
  return tx;
}
function map3dSurfaceTexture(b, variant=MAP3D_PLANET_SKIN_VARIANT){
  // Major planets and Earth's Moon use packaged CC-BY photographic/equirectangular maps. Smaller
  // moons remain intentionally procedural, so each has an individual rock/ice appearance instead
  // of looking like the Moon copied at a tiny scale.
  const photo=map3dPhotoTexture(b.id); if(photo) return photo;
  const W=variant==='realistic' && !b.around ? 1024 : 512, H=W/2;
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  const ctx=cv.getContext('2d');
  const rnd=mulberry(hashStr('map3d-surface-'+variant+'-'+b.id));
  ctx.fillStyle=b.color; ctx.fillRect(0,0,W,H);
  const band=(y,h,col,a)=>{ ctx.fillStyle=col; ctx.globalAlpha=a; ctx.fillRect(0,y,W,h); ctx.globalAlpha=1; };
  const blob=(x,y,rx,ry,col,a=1)=>{ ctx.fillStyle=col; ctx.globalAlpha=a; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,rnd()*0.8,0,7); ctx.fill(); ctx.globalAlpha=1; };
  if(b.id==='earth'){
    band(0,22,'#d7edf5',0.6); band(H-22,22,'#e8f7fb',0.72);
    for(let i=0;i<26;i++) blob(rnd()*W,rnd()*H,18+rnd()*40,7+rnd()*20,rnd()<0.55?'#3f8b52':'#6aaa52',0.92);
    for(let i=0;i<40;i++) blob(rnd()*W,rnd()*H,8+rnd()*30,2+rnd()*7,'#ffffff',0.20);
    for(let i=0;i<9;i++){ const y=28+rnd()*(H-56); ctx.strokeStyle='rgba(235,250,255,.24)'; ctx.lineWidth=1.5+rnd()*2; ctx.beginPath(); ctx.moveTo(0,y); ctx.bezierCurveTo(W*.3,y-18+rnd()*36,W*.65,y-18+rnd()*36,W,y); ctx.stroke(); }
  } else if(b.id==='mars'){
    band(0,22,'#f2eee5',0.75); band(H-22,22,'#f1eee5',0.70);
    for(let i=0;i<32;i++) blob(rnd()*W,rnd()*H,4+rnd()*18,2+rnd()*10,rnd()<0.6?'#823d24':'#d96c42',0.38);
    ctx.strokeStyle='rgba(80,30,18,0.58)'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(0,H*0.56); ctx.bezierCurveTo(W*.24,H*.43,W*.58,H*.68,W,H*.5); ctx.stroke();
    for(let i=0;i<18;i++){ const x=rnd()*W,y=30+rnd()*(H-60),r=2+rnd()*7; ctx.strokeStyle='rgba(95,42,24,.35)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.stroke(); }
  } else if(b.id==='jupiter'){
    for(let y=0;y<H;y+=11){ band(y,7,(y/11|0)%2?'#b47547':'#e3bc83',0.72); for(let i=0;i<5;i++) blob(rnd()*W,y+4,14+rnd()*38,1+rnd()*3,'#7e4f35',0.18); }
    blob(W*.69,H*.64,43,18,'#b54a2d',0.88); blob(W*.69,H*.64,25,10,'#d36a3a',0.65);
  } else if(b.id==='saturn'){
    for(let y=0;y<H;y+=14){ band(y,8,(y/14|0)%2?'#c59f61':'#f0d69a',0.58); band(y+8,2,'#8f7045',0.16); }
  } else if(b.id==='venus'){
    for(let y=0;y<H;y+=10){ band(y,6,(y/10|0)%2?'#f5df96':'#b58e49',0.44); blob(rnd()*W,y+4,24+rnd()*60,2+rnd()*4,'#fff4cf',0.18); }
  } else if(b.id==='mercury'){
    for(let i=0;i<110;i++){ const x=rnd()*W,y=rnd()*H,r=1+rnd()*9; blob(x,y,r,r*.76,'#282329',0.32); ctx.strokeStyle='rgba(238,226,210,.18)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.stroke(); }
  } else if(b.id==='io'){
    for(let i=0;i<38;i++) blob(rnd()*W,rnd()*H,2+rnd()*9,2+rnd()*6,rnd()<.45?'#c94c25':'#63301e',0.62);
  } else if(b.id==='europa'){
    for(let i=0;i<20;i++){ const y=rnd()*H; ctx.strokeStyle='rgba(95,122,142,.48)'; ctx.lineWidth=1+rnd()*2; ctx.beginPath(); ctx.moveTo(0,y); ctx.bezierCurveTo(W*.32,y-20+rnd()*40,W*.7,y-20+rnd()*40,W,y); ctx.stroke(); }
  } else if(b.id==='titan'){
    for(let i=0;i<24;i++) blob(rnd()*W,rnd()*H,8+rnd()*24,2+rnd()*8,'#8f5427',0.27);
  } else if(b.id==='ganymede'||b.id==='callisto'){
    for(let i=0;i<100;i++){ const x=rnd()*W,y=rnd()*H,r=1+rnd()*8; blob(x,y,r,r*.74,'#343239',0.27); }
  } else if(b.id==='phobos'||b.id==='deimos'||b.id==='rhea'||b.id==='iapetus'||b.id==='titania'||b.id==='oberon'||b.id==='triton'||b.id==='charon'){
    for(let i=0;i<90;i++){ const x=rnd()*W,y=rnd()*H,r=2+rnd()*10; blob(x,y,r,r*.72,'#25282e',0.34); ctx.strokeStyle='rgba(238,240,244,0.26)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.stroke(); }
  } else if(b.id==='neptune'||b.id==='uranus'){
    for(let y=0;y<H;y+=16) band(y,7,'#d4ffff',0.10+rnd()*0.16);
    for(let i=0;i<18;i++) blob(rnd()*W,rnd()*H,9+rnd()*32,2+rnd()*7,'#e7ffff',0.16);
    if(b.id==='neptune') blob(W*.64,H*.42,24,11,'#173c8f',0.48);
  } else if(b.id==='pluto'){
    blob(W*.57,H*.53,36,24,'#f0d7bd',0.62); blob(W*.49,H*.53,24,18,'#f2e5d5',0.44);
  } else {
    for(let i=0;i<45;i++) blob(rnd()*W,rnd()*H,3+rnd()*20,2+rnd()*11,'#000000',0.10+rnd()*0.16);
  }
  for(let i=0;i<720;i++){ ctx.fillStyle=rnd()<0.5?'#000':'#fff'; ctx.globalAlpha=0.035+rnd()*0.035; ctx.fillRect(rnd()*W,rnd()*H,1+rnd()*2,1+rnd()*2); } ctx.globalAlpha=1;
  const tx=new THREE.CanvasTexture(cv); tx.wrapS=THREE.RepeatWrapping; tx.wrapT=THREE.ClampToEdgeWrapping; tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4;
  return tx;
}

// E0.5-B: one visibility lifecycle for every sustained renderer. This is deliberately a snapshot,
// not a blanket wake: tabs/scenes that were already inactive remain inactive after the browser returns.
let _hiddenVisuals=null;
function phaserSceneActive(game,key){ try{ return !!(game&&game.scene&&game.scene.isActive(key)); }catch(e){ return false; } }
function pauseVisualLoopsForHidden(){
  if(_hiddenVisuals) return;
  _hiddenVisuals={
    cc:ccAnim!=null,
    cape3d:!!(cape3d&&cape3d.raf),
    cape:phaserSceneActive(capeGame,'cape'),
    vehicle:phaserSceneActive(vehGame,'vehprev'),
    assembly3d:!!(assembly3d&&assembly3d.raf),
    flightCanvas:!!(typeof animState!=='undefined'&&animState&&animState.raf&&!animState.held),
    earth:earthAnim!=null,
    ccPop:ccPopAnim!=null
  };
  if(_hiddenVisuals.cc) stopCCScene();
  if(_hiddenVisuals.cape3d) pauseCape3D();
  if(_hiddenVisuals.cape) pauseCapeGame();
  if(_hiddenVisuals.vehicle) pauseVehGame();
  if(_hiddenVisuals.assembly3d) pauseAssembly3D();
  if(_hiddenVisuals.flightCanvas){ try{ cancelAnimationFrame(animState.raf); animState.raf=0; }catch(e){} }
  if(_hiddenVisuals.earth){ try{ cancelAnimationFrame(earthAnim); earthAnim=null; }catch(e){} }
  if(_hiddenVisuals.ccPop){ try{ cancelAnimationFrame(ccPopAnim); ccPopAnim=null; }catch(e){} }
}
function resumeVisualLoopsFromHidden(){
  const v=_hiddenVisuals; _hiddenVisuals=null;
  if(!v) return;
  if(v.cc && state&&state.tab==='command') startCCScene();
  if(v.cape3d && cape3d) resumeCape3D();
  if(v.cape) resumeCapeGame();
  if(v.vehicle) resumeVehGame();
  if(v.assembly3d) resumeAssembly3D();
  if(v.flightCanvas && animState&&!animState.held&&!animState.raf){ animState.prevWall=performance.now(); animState.raf=requestAnimationFrame(animLoop); }
  if(v.earth && earthPopoutOpen&&!earthAnim){ earthLastT=0; earthAnim=requestAnimationFrame(earthLoop); }
  if(v.ccPop && ccPopoutOpen&&!ccPopAnim) ccPopAnim=requestAnimationFrame(ccPopLoop);
}

/* Show one world on the map. */
function selectBody(id){
  state.selectedBody=id; if(!worldView&&!openWorld(id)) return; worldSide('here'); worldPick(id); worldShow(true);
}
/* ---------- M6: Personnel tab ---------- */
function moraleColor(m){ return m>=70?'var(--ok)':m>=40?'var(--warn)':'var(--bad)'; }
// Deterministic generated "roster headshot" — unique per person id, no binary assets.
let _ppSeq=0;
function _phash(s){ let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function personPortrait(p, size){
  size=size||56;
  const id=(p&&p.id)||'x';
  let seed=_phash(id)||1;
  const rnd=()=>{ seed=(seed*1103515245+12345)>>>0; return seed/4294967296; };
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const isAstro=roleOf(id)==='astro';
  const skin=pick(['#f4cda6','#e7b38a','#cf9d6f','#b07c4f','#8d5a34','#6e4426']);
  const hairc=pick(['#23211f','#4a3526','#6b4a2a','#a8842f','#9aa3ab','#caa55a','#2b2b2b','#7a4a2a']);
  const bgA=pick(['#16222b','#1a2331','#221a2b','#122019','#231d18']);
  const suit=isAstro?pick(['#e08a4f','#d7dde1','#c9532b','#e0e4e8']):pick(['#39434f','#46506a','#4a5a4a','#5a4a3a','#3f4a55']);
  const hairStyle=Math.floor(rnd()*5);
  const glasses=!isAstro && rnd()<0.45;
  const beard=rnd()<0.26, mustache=!beard && rnd()<0.18;
  const eyeY=43, eyeDx=8, browY=37, uid='pp'+(_ppSeq++);
  let hair='';
  if(hairStyle!==4) hair+=`<path d="M30 41 Q30 19 50 18 Q70 19 70 41 Q66 29 50 28 Q34 29 30 41 Z" fill="${hairc}"/>`;
  else hair+=`<path d="M31 42 Q31 25 41 23 L41 33 Q34 34 31 42 Z" fill="${hairc}"/><path d="M69 42 Q69 25 59 23 L59 33 Q66 34 69 42 Z" fill="${hairc}"/>`;
  if(hairStyle===1) hair+=`<path d="M48 19 Q61 19 69 33 L66 23 Q58 18 48 19 Z" fill="${hairc}"/>`;
  if(hairStyle===3) hair+=`<ellipse cx="30" cy="45" rx="6" ry="12" fill="${hairc}"/><ellipse cx="70" cy="45" rx="6" ry="12" fill="${hairc}"/>`;
  const gl=glasses?`<g fill="none" stroke="#1c1c1c" stroke-width="1.6"><circle cx="${50-eyeDx}" cy="${eyeY}" r="5"/><circle cx="${50+eyeDx}" cy="${eyeY}" r="5"/><line x1="${50-eyeDx+5}" y1="${eyeY}" x2="${50+eyeDx-5}" y2="${eyeY}"/></g>`:'';
  const fh=beard?`<path d="M34 49 Q34 67 50 69 Q66 67 66 49 Q60 59 50 59 Q40 59 34 49 Z" fill="${hairc}" opacity="0.92"/>`:(mustache?`<path d="M42 55 Q50 59 58 55 Q50 57 42 55 Z" fill="${hairc}"/>`:'');
  const patch=isAstro?(()=>{ const pc=pick(['#ef6a73','#8de5ff','#65d39a','#58c7ff']); return `<rect x="59" y="85" width="12" height="9" rx="1.5" fill="${pc}" stroke="#0007"/><circle cx="65" cy="89.5" r="2" fill="#ffffffaa"/>`; })():'';
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="display:block;border-radius:8px;flex-shrink:0;background:var(--bg)" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bgA}"/><stop offset="1" stop-color="#0c1318"/></linearGradient></defs>
    <rect width="100" height="100" rx="10" fill="url(#${uid})"/>
    <ellipse cx="50" cy="104" rx="40" ry="28" fill="${suit}"/>
    <path d="M38 86 Q50 96 62 86" fill="none" stroke="#00000033" stroke-width="2"/>
    <rect x="44" y="61" width="12" height="17" rx="4" fill="${skin}"/>
    <ellipse cx="30" cy="47" rx="4" ry="6" fill="${skin}"/><ellipse cx="70" cy="47" rx="4" ry="6" fill="${skin}"/>
    <ellipse cx="50" cy="46" rx="19" ry="23" fill="${skin}"/>
    ${hair}
    <line x1="${50-eyeDx-3}" y1="${browY}" x2="${50-eyeDx+3}" y2="${browY-1}" stroke="${hairc}" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="${50+eyeDx-3}" y1="${browY-1}" x2="${50+eyeDx+3}" y2="${browY}" stroke="${hairc}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="${50-eyeDx}" cy="${eyeY}" r="2.1" fill="#2a2320"/><circle cx="${50+eyeDx}" cy="${eyeY}" r="2.1" fill="#2a2320"/>
    <path d="M50 47 L48 53 Q50 55 52 53" fill="none" stroke="#00000033" stroke-width="1.4"/>
    <path d="M44 57 Q50 60 56 57" fill="none" stroke="#7a4a44" stroke-width="1.8" stroke-linecap="round"/>
    ${fh}${gl}${patch}
  </svg>`;
}

function renderPersonnelCard(p, sr){
  const isEng = roleOf(p.id)==='eng';
  const isAstro = roleOf(p.id)==='astro';
  const morale = sr.morale|0;
  const mColor = moraleColor(morale);
  const canCommend = sr.commendCooldown===0;
  const assigned = state.assignedAstronaut===p.id;
  const ab = isAstro && assigned ? astroBonus() : null;
  const moraleFactor = Math.max(0.2, sr.morale/100);
  const engBonusStr = isEng ? (p.skill*moraleFactor*ENG_REL_BONUS_MAX).toFixed(3) : null;

  return `<div class="card" style="margin-bottom:8px;display:flex;gap:12px;align-items:flex-start">
    ${personPortrait(p,64)}
    <div style="flex:1;min-width:0">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div>
        <span style="font-size:14px;font-weight:600;color:var(--ink)">${p.name}</span>
        <span class="pill" style="margin-left:6px">${roleLabel(p)}</span>
        <span class="pill" style="margin-left:4px;color:var(--ignite);border-color:var(--hud-line)" title="${traitOf(p.id).desc}">${traitOf(p.id).name}</span>${isAstro&&astroInTraining(sr)?`<span class="pill" style="margin-left:4px;color:var(--warn)" title="Not flight-ready until training ends">🎓 Training until ${dayToDate(astroTrainedAbs(sr))}</span>`:''}${isAstro&&crewHurtUntil(sr)?`<span class="pill" style="margin-left:4px;color:var(--bad)" title="${esc(p.name)} ${esc(sr.hurtWhy||'')}">Off duty until ${dayToDate(sr.hurtUntil)}</span>`:''}
        ${isDeptLead(p.id)?'<span class="pill" style="margin-left:4px;color:var(--readout);border-color:var(--hud-line)" title="Department lead — steers this department\'s output">★ lead</span>':''}
        ${isAstro&&assigned?'<span class="pill active" style="margin-left:4px">assigned</span>':''}
        ${isAstro&&isCrewDeployed(p.id)?'<span class="pill" style="margin-left:4px;color:var(--readout);border-color:var(--hud-line)">🚀 in flight</span>':''}
        ${(()=>{ /* Phase 5: flight-team history */ const f=Math.round(sr.fatigue||0), fam=Object.entries(sr.fam||{}).filter(([,n])=>n>0);
          if(!f&&!fam.length) return '';
          return `<div class="dim" style="font-size:11px;margin-top:3px">${f?`<span style="color:${f>=60?'var(--bad)':f>=30?'var(--warn)':'inherit'}">fatigue ${f}%</span>`:'rested'}${fam.length?` · flown: ${fam.map(([k,n])=>`${FAM_CLASS_LABEL[k]||k} ×${n}`).join(', ')}`:''}</div>`; })()}
      </div>
      <span style="font-family:var(--mono);font-size:12px;color:var(--muted)">${p.salary.toFixed(2)}M/mo</span>
    </div>
    <p class="muted" style="font-size:12px;margin:3px 0 4px">${p.bio}</p>
    <p class="dim" style="font-size:12px;margin:0 0 6px"><b style="color:var(--ignite)">${traitOf(p.id).name}:</b> ${traitOf(p.id).desc}</p>
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
      <span style="font-size:12px;color:var(--dim);width:50px">Morale</span>
      <div style="flex:1;height:6px;background:var(--panel2);border-radius:3px;overflow:hidden">
        <div style="height:100%;width:${morale}%;background:${mColor}"></div>
      </div>
      <span style="font-family:var(--mono);font-size:12px;color:${mColor}">${morale}</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
      <span style="font-size:12px;color:var(--dim);width:50px">Skill</span>
      <div style="flex:1;height:6px;background:var(--panel2);border-radius:3px;overflow:hidden;position:relative">
        <div style="height:100%;width:${(p.skill*100)|0}%;background:var(--readout)"></div>
        ${skillGain(p.id)>0.001?`<div style="height:100%;width:${(skillGain(p.id)*100)|0}%;background:var(--ok);position:absolute;top:0;left:${(p.skill*100)|0}%"></div>`:''}
      </div>
      <span style="font-family:var(--mono);font-size:12px;color:var(--readout)">${(effSkill(p.id)*100)|0}${skillGain(p.id)>0.001?`<span style="color:var(--ok)"> +${Math.round(skillGain(p.id)*100)}</span>`:''}</span>
    </div>
    ${isAstro?(()=>{ const dose=Math.round(sr.dose||0); const dc=dose>=RAD_CAREER_WARN?'var(--bad)':dose>=RAD_CAREER_WARN*0.6?'var(--warn)':'var(--ok)';
      return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px" title="Career radiation dose — at ${RAD_CAREER_LIMIT} the astronaut must retire">
      <span style="font-size:12px;color:var(--dim);width:50px">☢ Dose</span>
      <div style="flex:1;height:6px;background:var(--panel2);border-radius:3px;overflow:hidden"><div style="height:100%;width:${Math.min(100,dose)}%;background:${dc}"></div></div>
      <span style="font-family:var(--mono);font-size:12px;color:${dc}">${dose}/${RAD_CAREER_LIMIT}</span>
    </div>`; })():''}
    <div class="adv-only" style="font-size:12px;color:var(--muted);margin-bottom:8px">
      ${isEng?`Reliability contribution: <span style="color:var(--ok)">+${engBonusStr}</span> (factors into team average)`:''}
      ${isAstro&&assigned&&ab?`<span style="color:var(--ok)">Crewed rel +${(ab.rel*100).toFixed(1)}% · Payout x${ab.payoutMult.toFixed(2)}</span>`:''}
      ${isAstro&&!assigned?`<span class="dim">Not assigned to crewed missions</span>`:''}
      ${isAstro&&astronautFlights(p.id).length?` · <span class="dim">${astronautFlights(p.id).length} flight${astronautFlights(p.id).length===1?'':'s'} flown</span>`:''}
      ${roleOf(p.id)==='sci'?`<span style="color:var(--ok)">Science division: yield +${(sciStaffYieldBonus()*100)|0}% · R&D +${(sciStaffRdBonus()*100)|0}%</span>`:''}
      ${roleOf(p.id)==='exec'?`<span style="color:var(--ok)">Front office: funding +${(execGovBonus()*100)|0}% · opex −${(execOpexCut()*100)|0}% · mandate +${(execMandateBonus()*100)|0}%</span>`:''}
      ${roleOf(p.id)==='controller'?`<span style="color:var(--ok)">Mission control: anomaly −${(ctrlAnomScore()*CTRL_ANOMALY_CUT_MAX*100)|0}% · call +${(ctrlCallScore()*CTRL_CALL_BONUS_MAX*100)|0}% · rescue +${(ctrlRescueScore()*CTRL_RESCUE_BONUS_MAX*100)|0}%</span>`:''}
    </div>
    ${isEng?`<div class="expert-only" style="font-size:12px;color:var(--dim);margin-bottom:8px;font-family:var(--mono)">rel = skill ${p.skill.toFixed(2)} × morale ${moraleFactor.toFixed(2)} × ${ENG_REL_BONUS_MAX} = +${engBonusStr}</div>`:''}
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      ${isDeptLead(p.id)
        ? `<button class="btn ghost" style="font-size:12px" onclick="stepDownLead('${deptOfPerson(p.id)}')" title="Remove ${p.name} as department lead">★ Step down as lead</button>`
        : `<button class="btn ghost" style="font-size:12px" onclick="promoteLead('${p.id}')" title="Promote ${p.name} to lead ${departmentDef(deptOfPerson(p.id))?departmentDef(deptOfPerson(p.id)).name:'their department'} — their skill, morale and temperament steer the whole department">☆ Make lead</button>`}
      <button class="btn ghost" style="font-size:12px" onclick="giveRaise('${p.id}')">Raise (+${(RAISE_SALARY_BUMP*1000)|0}k/mo, +${RAISE_MORALE_BUMP} morale)</button>
      <button class="btn ghost" style="font-size:12px" onclick="commendPersonnel('${p.id}')" ${canCommend?'':'disabled'}>${sr.commendCooldown>0?`Commend (${sr.commendCooldown}mo)`:`Commend (+${COMMEND_MORALE_BUMP} morale)`}</button>
      ${isAstro?`<button class="btn ghost" style="font-size:12px" onclick="assignAstronaut('${p.id}')">${assigned?'Unassign':'Assign to crew'}</button>`:''}
      <button class="btn ghost danger" style="font-size:12px;margin-left:auto" onclick="firePersonnel('${p.id}')">Let go</button>
    </div>${recordCount('person',p.id)?`<p style="margin:8px 0 0;font-size:12px">${recordLinkHTML('person',p.id)}</p>`:''}
    </div>
  </div>`;
}

const ASTRO_OUTCOME_LABEL={success:'✓ Success', partial:'◐ Partial', abort:'✗ Aborted', loss:'☠ Lost', strand:'☠ Lost', rescued:'⚑ Rescued', scrub:'⊘ Scrubbed'};
const ASTRO_OUTCOME_COLOR={success:'var(--ok)', partial:'var(--warn)', abort:'var(--bad)', loss:'var(--bad)', strand:'var(--bad)', rescued:'var(--warn)', scrub:'var(--dim)'};
function renderPersonnel(){
  const box=$('personnelCard');
  const hired=state.staff.map(sr=>({p:personById(sr.id),sr})).filter(x=>x.p);
  const available=availablePool();
  const engScore=(engTeamScore()*100)|0;
  const rdBonus=(engRdSpeedBonus()*100)|0;
  const relBonus=engRelBonus().toFixed(3);
  const monthlySalary=state.staff.reduce((a,s)=>{const p=personById(s.id);return a+(p?p.salary:0);},0);

  let html=`<div class="card dombar-crew" style="margin-bottom:10px">
    <h3>${hired.length} on staff</h3>
    <p class="muted" style="font-size:12px;margin:-4px 0 8px">Engineers boost reliability and R&D speed. Assign an astronaut to crewed missions for reliability and payout bonuses. Morale scales all bonuses and determines attrition.</p>
    <div class="metrics adv-only">
      <div class="metric"><div class="k">Monthly payroll</div><div class="v">${fM(monthlySalary)}</div></div>
      <div class="metric"><div class="k">Eng team score</div><div class="v">${engScore}/100</div></div>
      <div class="metric"><div class="k">R&D speed bonus</div><div class="v">+${rdBonus}%</div></div>
      <div class="metric"><div class="k">Reliability bonus</div><div class="v">+${relBonus}</div></div>
    </div>
  </div>`;

  // #19 slice C: workforce-planning banner — surfaces critical gaps (esp. unstaffed depts, which
  // otherwise have no member cards to render). Understaffed = a real reliability risk; leaderless = a nudge.
  const gaps=workforceGaps();
  if(gaps.length){
    const rows=gaps.map(g=>{
      const def=departmentDef(g.id);
      if(g.kind==='understaffed'&&staffingWarningQuiet()) return `<div class="muted" style="font-size:12px">○ <b>${def.icon} ${def.name}</b> has no one yet. That costs no reliability in this era.</div>`;
      return g.kind==='understaffed'
        ? `<div style="color:var(--bad);font-size:12px">⚠ <b>${def.icon} ${def.name}</b> is unstaffed — a core department with no engineers${deptStaffingRelPenalty()>0?` (flights capped at ${Math.round(teamRelCeiling()*100)}% reliability while any core department is empty)`:''}. Hire below.</div>`
        : `<div style="color:var(--warn);font-size:12px">○ <b>${def.icon} ${def.name}</b> has no lead — promote one to steer it.</div>`;
    }).join('');
    html+=`<div class="card" style="margin-bottom:10px;border-color:var(--hud-line);background:var(--panel2)">
      <div style="font-weight:700;font-size:13px;margin-bottom:4px">👥 Workforce planning</div>${rows}</div>`;
  }

  if(hired.length){
    html+=`<div style="margin-bottom:6px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)">Departments</div>`;
    // #19: group the on-staff list by department, each with an org header (lead + headcount)
    html+=DEPARTMENTS.map(def=>{
      const members=deptMembers(def.id); if(!members.length) return '';
      const leadRec=deptLeadRecord(def.id);
      const leadName=leadRec?(personById(leadRec.id)||{}).name:null;
      const leadTxt = leadName
        ? `<span style="color:var(--readout)">★ ${leadName}</span>`
        : `<span class="dim">no lead — promote one below</span>`;
      const ds=deptState(def.id);
      const isCritical=criticalDepts().includes(def.id);
      const health = !leadName && members.length ? {c:'var(--warn)', t:isCritical?'Critical department has no lead':'No lead assigned'}
                   : (leadName ? {c:'var(--ok)', t:'Staffed and led'} : {c:'var(--dim)', t:'Staffed'});
      const dot=`<span title="${health.t}" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${health.c};margin-right:2px"></span>`;
      const trainChk=canTrainDepartment(def.id);
      const trainBtn = ds.training>=TRAIN_MAX_LEVEL
        ? `<span class="pill" title="Training maxed">🎓 L${TRAIN_MAX_LEVEL} max</span>`
        : `<button class="btn ghost" style="font-size:12px;padding:3px 8px" onclick="trainDepartment('${def.id}')" ${trainChk.ok?'':'disabled'} title="${trainChk.ok?`Invest in training: accelerates this department's experience growth (${fM(trainChk.cost)})`:trainChk.why}">🎓 Train L${ds.training}→${ds.training+1} · ${fM(trainDepartmentCost(def.id))}</button>`;
      const trainCostGap = (trainChk.why==='Not enough capital.') ? affordWidgetHTML(trainDepartmentCost(def.id)) : '';
      const header=`<div class="card" style="background:var(--panel2);margin-bottom:6px;padding:8px 10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div><span style="font-weight:700">${dot}${def.icon} ${def.name}</span> <span class="pill" style="margin-left:4px">${members.length}</span>${ds.training>0?` <span class="pill" style="color:var(--ok);border-color:#2f5a2f" title="Training level accelerates experience growth">🎓 L${ds.training}</span>`:''}</div>
          <div style="display:flex;align-items:center;gap:10px;font-size:12px">Lead: ${leadTxt} ${trainBtn}</div>
        </div>
        ${trainCostGap?`<div style="max-width:260px;margin-left:auto">${trainCostGap}</div>`:''}
      </div>`;
      return header + members.map(sr=>renderPersonnelCard(personById(sr.id), sr)).join('');
    }).join('');
  }

  if(available.length){
    html+=`<div style="margin:12px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)">Available to Hire</div>`;
    html+=available.map(p=>{
      const isEng=roleOf(p.id)==='eng';
      return `<div class="card" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:10px">
        ${personPortrait(p,48)}
        <div style="flex:1">
          <span style="font-size:13px;font-weight:600;color:var(--ink)">${p.name}</span>
          <span class="pill" style="margin-left:6px">${roleLabel(p)}</span>
          <p class="muted" style="font-size:12px;margin:2px 0 0">${p.bio}</p>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-family:var(--mono);font-size:12px;color:var(--muted)">${p.salary.toFixed(2)}M/mo</div>
          <div style="font-size:12px;color:var(--dim)">skill ${(p.skill*100)|0}</div>
          <button class="btn" style="margin-top:4px;font-size:12px" onclick="hirePersonnel('${p.id}')">Hire</button>
        </div>
      </div>`;
    }).join('');
  } else if(!hired.length){
    html+=`<p class="dim" style="font-size:12px;margin-top:8px">No personnel available yet — build reputation and advance through eras to unlock the talent pool.</p>`;
  }

  const rosterIds=Object.keys(state.astronautLog||{}).sort((a,b)=>astronautFlights(b).length-astronautFlights(a).length);
  if(rosterIds.length){
    const lostIds=new Set(memorialRoll().map(f=>f.id));
    html+=`<div class="card" style="margin-top:12px">
      <h2>🚀 Astronaut Roster</h2>
      <p class="muted" style="font-size:12px;margin:-2px 0 8px">Every astronaut who has flown for this venture, most-flown first.</p>
      ${rosterIds.map(id=>{
        const p=personById(id); if(!p) return '';
        const flights=astronautFlights(id);
        const status=lostIds.has(id)?`<span style="color:var(--bad)">🕊 Lost</span>`:state.staff.some(s=>s.id===id)?`<span style="color:var(--ok)">Active</span>`:`<span class="dim">Off roster</span>`;
        return `<div style="padding:8px 0;border-top:1px solid var(--line);display:flex;gap:10px">
          ${personPortrait(p,40)}
          <div style="flex:1;min-width:0">
            <div style="font-size:13px"><b>${esc(p.name)}</b> ${status} <span class="pill" style="margin-left:4px" title="${esc(traitOf(id).desc)}">${esc(traitOf(id).name)}</span></div>
            <div class="dim" style="font-size:12px;margin:2px 0 4px">${flights.length} flight${flights.length===1?'':'s'} flown</div>
            ${flights.map(f=>`<div style="font-size:12px"><span class="dim">${f.when}</span> ${esc(f.mission)} <span style="color:${ASTRO_OUTCOME_COLOR[f.outcome]||'var(--dim)'}">${ASTRO_OUTCOME_LABEL[f.outcome]||f.outcome}</span></div>`).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }

  const fallen=memorialRoll().length;
  if(fallen) html+=`<div class="card" style="margin-top:12px">🕊 ${fallen} remembered on the Memorial Wall. <button class="btn ghost" type="button" onclick="openHistoryRecord()">Company History →</button></div>`;

  setHTML(box,html);
}

// M4b: Rivals tab — each rival's profile plus their "firsts" timeline,
// achieved vs upcoming, anchored to the current calendar year.
function rivalThreatLabel(score){
  if(score>=6) return {txt:'Dominant', col:'var(--bad)'};
  if(score>=4) return {txt:'Aggressive', col:'var(--bad)'};
  if(score>=2) return {txt:'Active', col:'var(--warn)'};
  if(score>=1) return {txt:'Emerging', col:'var(--warn)'};
  return {txt:'Dormant', col:'var(--dim)'};
}
function renderRivals(){
  const box=$('rivalsCard');
  let html=`<header class="page-head"><h2 class="scene-title">${domDot('military')}Rival agencies and firms</h2></header>
    <p class="muted" style="font-size:12px;margin:-4px 0 12px">Rivals are active competitors: they claim firsts (scooping your contracts), poach your low-morale staff, and when one commoditises launch the whole industry's payouts fall. Keep morale high and your edge sharp.</p>`;
  for(const r of RIVALS){
    const score=(state.rivalThreat&&state.rivalThreat[r.id])||0;
    const tl=rivalThreatLabel(score);
    const claimed=r.firsts.filter(f=>state.rivalFired[r.id+'|'+f.name]).length;
    const priceWar=(state.econEvents||[]).find(e=>e.id==='pricewar_'+r.id);
    html+=`<div class="card" style="margin-bottom:10px;border-color:${score>=4?'rgba(224,86,79,.4)':'var(--line)'}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <h2 style="margin-bottom:2px">${r.flag} ${r.name} <span class="pill">${r.kind}</span></h2>
        <span class="pill" style="color:${tl.col};border-color:${tl.col}">Threat: ${tl.txt}</span>
      </div>
      <p class="muted" style="font-size:12px;margin:2px 0 6px">${r.blurb}</p>
      <div class="dim" style="font-size:12px;margin-bottom:6px">${claimed}/${r.firsts.length} firsts claimed${priceWar?` · <span style="color:var(--bad)">price war active: payouts ×${priceWar.payoutMult} (${priceWar.monthsLeft} mo left)</span>`:''}</div>
      ${(()=>{ // CE1(c): Standings — momentum, live projection of the next goal, and the counter-poach lever
        const rs=(state.rivalState||{})[r.id]||{}, mom=rs.momentum||1;
        const arrow = mom>1.05?'<span style="color:var(--bad)">▲ surging</span>':(mom<0.95?'<span style="color:var(--ok)">▼ stalling</span>':'<span class="dim">▬ steady</span>');
        const pj=rivalProjectedYear(r);
        const projTxt = !pj ? '<span class="dim">all goals claimed</span>'
          : `next: <b>${pj.goal.name}</b> — projected <b>${pj.year}</b>`
            + (pj.year<pj.nominal?` <span style="color:var(--bad)">(${pj.nominal-pj.year}y ahead of history)</span>`
             : pj.year>pj.nominal?` <span style="color:var(--ok)">(${pj.year-pj.nominal}y behind — you're slowing them)</span>`:'');
        const crowd=rivalCrowdFactor();
        const crowdTxt = crowd<1 ? ` <span class="dim expert-only">· market crowding ×${crowd.toFixed(2)}</span>` : '';
        const canCP=state.money>=RIVAL_COUNTERPOACH_COST;
        const ownIntel=rivalIntelOwned(r.id), canIntel=state.money>=RIVAL_INTEL_COST;
        const intelBtn = ownIntel
          ? `<button class="btn ghost" style="font-size:12px;white-space:nowrap" disabled title="You hold a full intel dossier on this rival — their remaining program timeline is projected below">🕵 Dossier owned</button>`
          : `<button class="btn ghost" style="font-size:12px;white-space:nowrap" ${canIntel?'':'disabled'} onclick="buyRivalIntel('${r.id}')" title="Buy a one-time intel dossier: projects every remaining goal on their roadmap (not just the next), momentum-adjusted">🕵 Buy intel dossier −${fM(RIVAL_INTEL_COST)}</button>`;
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;font-size:12px">
          <span>Momentum ${arrow} <span class="dim expert-only" style="font-family:var(--mono)">${mom.toFixed(2)}×</span> · ${projTxt}${crowdTxt}</span>
          <span style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn ghost" style="font-size:12px;white-space:nowrap" ${canCP?'':'disabled'} onclick="counterPoach('${r.id}')" title="Hire away their engineers: knocks their momentum (−${RIVAL_COUNTERPOACH_MOM}), lifts your staff morale (+${RIVAL_COUNTERPOACH_MORALE}), +2 rep">Counter-poach −${fM(RIVAL_COUNTERPOACH_COST)}</button>
            ${intelBtn}
          </span>
        </div>`;
      })()}
      ${rivalIntelOwned(r.id)?(()=>{ // E1.1 slice B: paid intel dossier — the full remaining roadmap, momentum-adjusted (the paid twin of the static firsts list below)
        const proj=rivalFullProjection(r);
        if(!proj.length) return '';
        let rows='';
        for(const pj of proj){
          const frame = pj.year<pj.nominal?` <span style="color:var(--bad)">(${pj.nominal-pj.year}y ahead of history)</span>`
             : pj.year>pj.nominal?` <span style="color:var(--ok)">(${pj.year-pj.nominal}y behind — you're slowing them)</span>`:'';
          rows+=`<div style="display:flex;justify-content:space-between;gap:10px;padding:2px 0">
            <span>${pj.goal.name}</span>
            <span><b>${pj.year}</b>${frame}</span>
          </div>`;
        }
        return `<div style="background:var(--panel2);border:1px solid var(--line);border-radius:6px;padding:8px 10px;margin-bottom:8px;font-size:12px">
          <div class="dim" style="font-family:var(--mono);text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px">🕵 Full program projection</div>
          ${rows}
        </div>`;
      })():''}
      <div class="expert-only dim" style="font-size:12px;margin-bottom:6px;font-family:var(--mono)">threat score ${score.toFixed(1)}${priceWar?` · price-war payout ×${priceWar.payoutMult}`:''}</div>
      <div class="adv-only" style="display:flex;flex-direction:column;gap:4px">`;
    const plan=rivalFullProjection(r);
    for(const f of r.firsts){
      const key=r.id+'|'+f.name, at=plan.findIndex(p=>p.goal===f), when=state.rivalFired[key]?rivalClaimYear(r,f):at===0||(at>0&&rivalIntelOwned(r.id))?plan[at].year:null;
      const done=!!state.rivalFired[key];
      const cls = done?'ok':(when===state.year?'active':'lock');
      const status = done? (f.missionId&&featDone(f.missionId)&&!state.scooped[f.missionId]?'Matched later':'Claimed') : when===null?'Date unknown':(when<=state.year? 'This year' : `in about ${when-state.year}y`);
      let linkTxt='';
      if(f.missionId){
        const mm=MISSIONS.find(x=>x.id===f.missionId);
        if(featDone(f.missionId)&&!state.scooped[f.missionId]) linkTxt=` <span class="pill ok">you got there first</span>`;
        else if(done && state.scooped[f.missionId]) linkTxt=` <span class="pill lock">scooped "${mm.name}"</span>`;
        else linkTxt=` <span class="pill">linked: ${mm.name}</span>`;
      }
      html+=`<div style="display:flex;justify-content:space-between;gap:10px;font-size:12px;border-bottom:1px solid var(--line);padding:4px 0">
        <span>${f.name}${linkTxt}</span>
        <span style="display:flex;gap:8px;align-items:center"><span class="dim" style="font-family:var(--mono)">${when===null?'':when}</span><span class="pill ${cls}">${status}</span></span>
      </div>`;
    }
    html+=`</div></div>`;
  }
  setHTML(box,html);
}
/* ---------- Station Bench ----------
   STALE COMMENT CORRECTED (#73 Slice 0, 2026-07-11): this used to describe a framework stub — it
   isn't one. Real assembly (module library, per-facility fs.moduleList[], typed production,
   power-starve, port caps, dock palette) shipped 2026-07-02 (commit 5c60c8c) and lives in
   renderStation()/renderStationStackSVG()/renderStationFacilityStats() + sim.js's facility* functions,
   all pure-SVG. What's still genuinely missing (see #73 in ROADMAP.md/BACKLOG.md): docking a module is
   an instant purchase today, not a real launch — that's the actual remaining "launch modules, dock"
   scope, sliced separately. */
let stationExpanded=false;
let stationPanX=0, stationPanY=0, stationZoom=1;
function stationViewBox(W,H,zoom){
  const vw=W/zoom, vh=H/zoom;
  return `${stationPanX+(W-vw)/2} ${stationPanY+(H-vh)/2} ${vw} ${vh}`;
}
function setStationZoom(z){ stationZoom=Math.max(.65,Math.min(3,Number(z)||1)); renderStation(); }
function zoomStation(f){ if(assembly3dIsScene('station')) zoomAssembly3D(f); else setStationZoom(stationZoom*f); }
function resetStationView(){ stationPanX=0; stationPanY=0; stationZoom=1; if(assembly3dIsScene('station')) resetAssembly3DView('station'); else renderStation(); }
function toggleStationExpand(){ stationExpanded=!stationExpanded; placeSceneContextualSlots(); renderCCLeft(); renderStation(); }

/* ---------- Station + Base shared Three.js assembly viewport ----------
   One renderer moves between the Station and Base hosts, so these benches add ONE WebGL context
   rather than one per tab/pop-out. The simulation remains the authority: sceneSpec reads the same
   facilityModuleList/STATION_MODULES data the SVG fallback and stats panels already use. */
const ASSEMBLY3D=true;
let assembly3d=null;
let assembly3dEditScene=null, assembly3dSelection=null;
function assembly3dIsScene(sceneId){ return !!(assembly3d&&assembly3d.sceneId===sceneId&&assembly3d.dom&&assembly3d.dom.parentNode); }
function assembly3dLayoutScope(sceneId,cur){
  const def=cur&&cur.def;
  return sceneId+':'+((def&&def.id)||'draft');
}
function assembly3dLayoutMap(sceneId,cur){
  const scope=assembly3dLayoutScope(sceneId,cur), all=(state&&state.assemblyLayouts)||{};
  return all[scope]||{};
}
function assembly3dWriteLayout(sceneId,cur,index,pos){
  if(!state) return;
  const scope=assembly3dLayoutScope(sceneId,cur);
  state.assemblyLayouts=state.assemblyLayouts||{};
  state.assemblyLayouts[scope]=state.assemblyLayouts[scope]||{};
  state.assemblyLayouts[scope][index]={x:round2(pos.x),y:round2(pos.y||0),z:round2(pos.z),yaw:round2(pos.yaw||0),parent:pos.parent, dockTargetPort:pos.dockTargetPort||null,dockOwnPort:pos.dockOwnPort||null,hidden:pos.hidden===true};
}
function assembly3dClearLayout(sceneId,cur,index){
  if(!state||!state.assemblyLayouts) return;
  const scope=assembly3dLayoutScope(sceneId,cur), map=state.assemblyLayouts[scope];
  if(!map) return;
  if(index==null) delete state.assemblyLayouts[scope]; else delete map[index];
  if(!Object.keys(map).length) delete state.assemblyLayouts[scope];
}
function assembly3dSceneSpec(sceneId,cur,ignoreLayout){
  return facilityAssemblySceneSpec(sceneId,cur,ignoreLayout?{}:assembly3dLayoutMap(sceneId,cur));
}
const assembly3dDead=i=>{ const fs=assembly3d&&assembly3d.cur&&assembly3d.cur.fs; return fs&&fs.gear?gearDead(fs,i):null; }; // OV-B6: broken parts look broken
function assembly3dSpecKey(spec){ return gearLook(assembly3d&&assembly3d.cur)+'|'+spec.sceneId+'|'+spec.body+'|'+spec.nodes.map(n=>n.id+'@'+n.x.toFixed(2)+','+(n.y||0).toFixed(2)+','+n.z.toFixed(2)+','+(n.yaw||0).toFixed(2)+','+n.parent+','+(n.dockTargetPort||'')+','+(n.hidden?'hidden':'shown')).join(','); }
function assembly3dCameraDefault(sceneId,count){
  return sceneId==='station'
    ? {yaw:.72,pitch:.42,dist:Math.max(26,18+Math.sqrt(Math.max(1,count))*7),targetY:0}
    : {yaw:-.72,pitch:.66,dist:Math.max(24,17+Math.sqrt(Math.max(1,count))*5.4),targetY:.4};
}
function assembly3dMat(color,metalness,roughness,extra){
  return new THREE.MeshStandardMaterial(Object.assign({color,metalness:metalness==null ? .35 : metalness,roughness:roughness==null ? .55 : roughness},extra||{}));
}
function assembly3dCylinderX(radius,length,material,segments){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,segments||20),material);
  mesh.rotation.z=Math.PI/2; return mesh;
}
function assembly3dBox(w,h,d,material,x,y,z){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material); m.position.set(x||0,y||0,z||0); return m;
}
function assembly3dTube(a,b,r,material){
  const av=new THREE.Vector3(a.x,a.y,a.z), bv=new THREE.Vector3(b.x,b.y,b.z), dir=bv.clone().sub(av), len=dir.length();
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,12),material);
  m.position.copy(av.add(bv).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  return m;
}
function assembly3dLabel(text,color){
  const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const c=cv.getContext('2d');
  c.clearRect(0,0,256,64); c.fillStyle='rgba(3,9,14,.78)'; c.fillRect(1,8,254,48);
  c.strokeStyle=color||'#8bdcff'; c.lineWidth=2; c.strokeRect(1,8,254,48);
  c.font='600 23px ui-monospace,monospace'; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#e8f4fb'; c.fillText(text,128,32,234);
  const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false,depthWrite:false}));
  sp.name='assemblyLabel'; sp.scale.set(5.8,1.45,1); sp.visible=false; sp.raycast=()=>{}; sp.userData.assemblyTexture=tx; return sp;
}
// One set per live bench scene keeps module copies from allocating their own maps.
function assembly3dModuleTextures(scene){
  const textures={};
  for(const [index,finish] of ['panels','foil','ribs','cells','foliage'].entries()){
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d'), random=mulberry(731+index);
    ctx.fillStyle='#dedede'; ctx.fillRect(0,0,256,256);
    if(finish==='cells'){
      ctx.fillStyle='#292929'; ctx.fillRect(0,0,256,256);
      for(let y=0;y<256;y+=32) for(let x=0;x<256;x+=32){
        const shade=166+Math.floor(random()*67);
        const gradient=ctx.createLinearGradient(x,y,x+29,y+29);
        gradient.addColorStop(0,'#eeeeee'); gradient.addColorStop(1,'rgb('+[shade,shade,shade].join(',')+')');
        ctx.fillStyle=gradient; ctx.fillRect(x+1,y+1,29,29);
        ctx.fillStyle='#aaaaaa'; ctx.fillRect(x+14,y+1,1,29);
      }
    } else if(finish==='panels'){
      for(let row=0;row<4;row++) for(let col=0;col<4;col++){
        const x=col*64, y=row*64, shade=203+Math.floor(random()*40);
        ctx.fillStyle='rgb('+[shade,shade,shade].join(',')+')'; ctx.fillRect(x,y,64,64);
        ctx.fillStyle='#9a9a9a'; ctx.fillRect(x,y,64,1); ctx.fillRect(x,y,1,64);
        ctx.fillRect(x+5,y+5,2,2); ctx.fillRect(x+57,y+5,2,2);
        ctx.fillRect(x+5,y+57,2,2); ctx.fillRect(x+57,y+57,2,2);
      }
    } else if(finish==='ribs'){
      for(let y=0;y<256;y+=16){
        ctx.fillStyle='#929292'; ctx.fillRect(0,y,256,3);
        ctx.fillStyle='#eeeeee'; ctx.fillRect(0,y+3,256,2);
      }
    }
    if(finish==='foil'||finish==='foliage'){
      for(let i=0;i<420;i++){
        const x=random()*256,y=random()*256;
        ctx.fillStyle=random()>.47?'rgba(255,255,255,.24)':'rgba(20,20,20,.22)';
        if(finish==='foil'){
          ctx.fillRect(x,y,4+random()*23,1+random()*5);
        } else {
          ctx.beginPath(); ctx.ellipse(x,y,2+random()*7,2+random()*4,random()*Math.PI,0,Math.PI*2); ctx.fill();
        }
      }
    }
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=4;
    textures[finish]=texture;
  }
  scene.userData.moduleTextures=textures;
  return textures;
}
function assembly3dPanel(w,h,texture){
  const g=new THREE.Group(), frame=assembly3dMat('#8495a0',.75,.32);
  const cell=assembly3dMat('#3269ac',.22,.32,{map:texture,emissive:0x081426});
  g.add(assembly3dBox(w+.08,.024,h+.08,frame));
  g.add(assembly3dBox(w,.027,h,cell,0,.014,0));
  g.add(assembly3dBox(w,.033,.025,frame,0,.020,0));
  return g;
}
// Each leaf deploys on local +X from a fixed hinge beside the docking lane.
function assembly3dModule(d,mode,textures,dead){
  const own=d.design&&modInScene(d,mode==='base',dead); if(own){ assembly3dAddCollars(own,d,mode,assembly3dMat('#25343e',.48,.48),assembly3dMat('#aebbc3',.56,.38)); return own; } // OV-B5: your own, as built
  const id=d.id, ready=readyModule(d,mode), g=ready||new THREE.Group(), L=Math.max(2.2,(d.len||150)/48), R=Math.max(.62,(d.dia||80)/78); /* OV-G8: outpost-art.js */
  const hull=assembly3dMat(d.color||'#b8c0c7',.34,.5,{map:textures.panels,bumpMap:textures.panels,bumpScale:.025});
  const dark=assembly3dMat('#25343e',.48,.48), trim=assembly3dMat('#aebbc3',.56,.38);
  const radiator=assembly3dMat('#afb9be',.28,.63,{map:textures.ribs,bumpMap:textures.ribs,bumpScale:.035});
  const gold=assembly3dMat('#d5a83f',.65,.34,{map:textures.foil,bumpMap:textures.foil,bumpScale:.025,emissive:0x241400}), glass=assembly3dMat('#55b8e8',.18,.22,{emissive:0x12364b});
  // NASA's ISS/Gateway models informed the separate end cones, handrails and array booms.
  const addDock=(x)=>{
    const end=Math.sign(x), socket=assembly3dCylinderX(R*.57,.26,dark);
    socket.position.x=x+end*.1; g.add(socket);
    const shoulder=new THREE.Mesh(new THREE.CylinderGeometry(R*.58,R*.86,.25,24),hull);
    shoulder.rotation.z=-end*Math.PI/2; shoulder.position.x=x-end*.09; g.add(shoulder);
    for(const offset of [.05,.24]){
      const flange=new THREE.Mesh(new THREE.TorusGeometry(R*.51,.075,8,24),trim);
      flange.rotation.y=Math.PI/2; flange.position.x=x+end*offset; g.add(flange);
    }
  };
  if(ready){ if(id==='power_truss') outpostAddWings(g,id,mode,textures,trim); else if(id==='can_std'&&mode==='station') outpostAddWings(g,id,mode,textures,trim); }
  else if(mode==='base'&&id==='hab_dome'){
    const dome=new THREE.Mesh(new THREE.SphereGeometry(1.55,28,18,0,Math.PI*2,0,Math.PI/2),hull); dome.scale.y=.72; dome.position.y=.05; g.add(dome);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.12,8,28),trim); ring.rotation.x=Math.PI/2; g.add(ring);
    const skirt=new THREE.Mesh(new THREE.CylinderGeometry(1.54,1.54,.18,28),radiator);
    skirt.position.y=.12; g.add(skirt);
    // Recessed hatch framing and segmented shell follow the Habitat Demonstration Unit.
    // The hatch sits between (not on) the four radial collar axes, so its
    // frame cannot consume the south docking approach.
    g.add(assembly3dBox(.85,.65,.33,trim,1.0,.40,1.05),assembly3dBox(.64,.49,.31,dark,1.0,.40,1.11));
    g.add(assembly3dBox(.46,.37,.10,hull,1.0,.40,1.30),assembly3dBox(.09,.033,.04,gold,1.10,.41,1.36));
    for(const y of [.16,.26]) g.add(assembly3dBox(.74,.055,.16,trim,1.0,y,1.30));
    for(let a=0;a<Math.PI*2;a+=Math.PI/3){ const w=assembly3dBox(.34,.28,.08,glass,Math.cos(a)*1.18,.55,Math.sin(a)*1.18); w.rotation.y=-a; g.add(w); }
  } else if(mode==='base'&&id==='isru_plant'){
    g.add(assembly3dBox(3.4,1.25,2.1,hull,0,.65,0),assembly3dBox(3.0,.15,1.75,trim,0,1.32,0));
    for(const x of [-1.05,1.05]){ const tank=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,1.4,18),gold); tank.position.set(x,1.45,.45); g.add(tank); }
    g.add(assembly3dTube({x:-1.05,y:1.55,z:.45},{x:1.05,y:1.55,z:.45},.08,trim));
    g.add(assembly3dBox(1.36,.55,.12,radiator,0,.8,1.07));
    for(const x of [-1.05,1.05]){
      g.add(assembly3dTube({x,y:1.31,z:-.58},{x,y:2.18,z:-.58},.095,trim));
      g.add(assembly3dBox(.31,.14,.3,dark,x,2.18,-.58));
    }
  } else if(mode==='base'&&id==='reactor_pad'){
    const pad=new THREE.Mesh(new THREE.CylinderGeometry(1.8,2.15,.32,24),dark); pad.position.y=.16; g.add(pad);
    const core=new THREE.Mesh(new THREE.CylinderGeometry(.55,.72,2.2,20),hull); core.position.y=1.35; g.add(core);
    for(let i=0;i<8;i++){ const fin=assembly3dBox(.12,1.25,1.15,radiator,0,1.05,0); fin.rotation.y=i*Math.PI/4; fin.position.x=Math.cos(i*Math.PI/4)*.95; fin.position.z=Math.sin(i*Math.PI/4)*.95; g.add(fin); }
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.69,.69,.17,20),gold);
    cap.position.y=2.45; g.add(cap);
    g.add(assembly3dBox(.67,.39,.49,dark,1.18,.46,.9));
  } else if(mode==='base'&&id==='rover_garage'){
    g.add(assembly3dBox(3.8,1.55,2.6,hull,0,.78,0));
    const door=assembly3dBox(2.15,1.12,.08,radiator,0,.62,1.34); g.add(door);
    g.add(assembly3dBox(3.86,.14,2.7,trim,0,1.55,0),assembly3dBox(1.12,.22,.86,radiator,-.78,1.71,-.42));
    for(const x of [-1.28,1.28]) g.add(assembly3dBox(.29,.17,.14,gold,x,1.37,1.38));
    for(let x=-.75;x<=.75;x+=.5) g.add(assembly3dBox(.035,1.05,.10,trim,x,.62,1.40));
    const beacon=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:0xff6b45})); beacon.position.set(1.45,1.75,1.0); g.add(beacon);
  } else if(id==='greenhouse'){
    const glazing=assembly3dMat('#9ee4d0',.08,.23,{transparent:true,opacity:.27,depthWrite:false});
    g.add(assembly3dCylinderX(R*.92,L,glazing,28),assembly3dBox(L,.2,R*1.52,dark,0,-R*.48,0));
    const foliage=assembly3dMat('#71b65b',.05,.73,{map:textures.foliage,bumpMap:textures.foliage,bumpScale:.04});
    for(const z of [-R*.39,R*.39]){
      g.add(assembly3dBox(L*.86,.14,.57,trim,0,-R*.26,z));
      for(let i=-3;i<=3;i++) g.add(assembly3dBox(.35,.22,.49,foliage,i*L/8,-R*.11,z));
    }
    for(let i=-2;i<=2;i++){
      const rib=new THREE.Mesh(new THREE.TorusGeometry(R*.92,.055,8,28),trim);
      rib.rotation.y=Math.PI/2; rib.position.x=i*L/4; g.add(rib);
    }
    g.add(assembly3dBox(L*.8,.06,.08,glass,0,R*.67,0));
    addDock(-L/2); addDock(L/2);
  } else if(id==='depot_mod'){
    const tank=assembly3dMat('#d7dbdf',.31,.48,{map:textures.foil,bumpMap:textures.foil,bumpScale:.028}), radius=R*.43;
    g.add(assembly3dBox(L,.2,R*1.85,dark,0,-R*.45,0));
    for(const z of [-R*.5,R*.5]){
      const vessel=assembly3dCylinderX(radius,L*.66,tank,24);
      vessel.position.z=z; g.add(vessel);
      for(const sign of [-1,1]){
        const cap=new THREE.Mesh(new THREE.SphereGeometry(radius,20,12),tank);
        cap.scale.x=.72; cap.position.set(sign*L*.33,0,z); g.add(cap);
        const strap=new THREE.Mesh(new THREE.TorusGeometry(radius,.065,8,24),gold);
        strap.rotation.y=Math.PI/2; strap.position.set(sign*L*.21,0,z); g.add(strap);
      }
      g.add(assembly3dTube({x:L*.34,y:radius*.65,z},{x:L*.34,y:R*.72,z},.065,trim));
    }
    g.add(assembly3dTube({x:L*.34,y:R*.72,z:-R*.5},{x:L*.34,y:R*.72,z:R*.5},.075,trim));
    g.add(assembly3dBox(.32,.22,.36,gold,L*.34,R*.84,0));
    addDock(-L/2); addDock(L/2);
  } else if(id==='node_hub'){
    g.add(new THREE.Mesh(new THREE.SphereGeometry(R*1.18,24,16),hull));
    for(const v of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
      const p={x:v[0]*R*1.2,y:v[1]*R*1.2,z:v[2]*R*1.2}, q={x:v[0]*R*1.75,y:v[1]*R*1.75,z:v[2]*R*1.75};
      const rim={x:q.x+v[0]*.09,y:q.y+v[1]*.09,z:q.z+v[2]*.09};
      g.add(assembly3dTube(p,q,R*.32,dark),assembly3dTube(q,rim,R*.41,trim));
    }
  } else if(id==='power_truss'){
    for(const edge of [-.23,.23]) g.add(assembly3dBox(L,.12,.12,trim,0,.1,edge));
    for(let i=-2;i<=2;i++){
      const brace=assembly3dBox(L/4,.08,.10,trim,i*L/5,.1,0);
      brace.rotation.y=i%2?.64:-.64; g.add(brace);
    }
    g.add(assembly3dBox(.55,.28,.54,gold,0,.1,0));
    outpostAddWings(g,id,mode,textures,trim);
  } else {
    g.add(assembly3dCylinderX(R,L,hull,24)); addDock(-L/2-.02); addDock(L/2+.02);
    for(let x=-L*.32;x<=L*.32;x+=Math.max(.62,L/4)){ const ring=new THREE.Mesh(new THREE.TorusGeometry(R*.99,.035,6,24),trim); ring.rotation.y=Math.PI/2; ring.position.x=x; g.add(ring); }
    for(let x=-L*.28;x<=L*.28;x+=Math.max(.72,L/3)){ const w=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),glass); w.position.set(x,R*.15,R*.96); g.add(w); }
    if(id==='lab_mod'){
      const band=assembly3dCylinderX(R*1.015,L*.42,glass,24); g.add(band);
      // Roof instruments live in a diagonal bay, out of the top and radial
      // docking axes instead of spanning directly over the top collar.
      g.add(assembly3dBox(L*.59,.16,.60,radiator,0,R*.78,-R*1.36));
      g.add(assembly3dBox(.32,.25,.38,dark,L*.36,R*.78,-R*1.36));
    }
    if(id==='can_std'){
      for(const side of [-1,1]){
        const z=side*R*.58;
        g.add(assembly3dBox(L*.55,.06,.065,gold,0,R*.93,z));
        for(const x of [-L*.24,0,L*.24]) g.add(assembly3dBox(.06,.17,.07,trim,x,R*.85,z));
      }
      // Keep the thermal box off the top/bottom collar approach cylinder.  Rails and
      // stanchions remain on the shoulders too, leaving the radial faces unobstructed.
      g.add(assembly3dBox(.46,.27,.43,radiator,-L*.31,R*.98,-R*.63));
    }
    if(id==='can_std'&&mode==='station') outpostAddWings(g,id,mode,textures,trim);
  }
  if(mode==='base'&&id==='can_std') outpostAddWings(g,id,mode,textures,trim);
  assembly3dAddCollars(g,d,mode,dark,trim);
  const label=assembly3dLabel(d.name||id,d.color);
  label.position.y=mode==='base'?3.25:R+1.25;
  const marker=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshBasicMaterial({color:d.color||0x8bdcff}));
  marker.name='assemblyMarker'; marker.position.copy(label.position); marker.raycast=()=>{};
  g.add(label,marker);
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
  return g;
}
function assembly3dStars(scene,count,radius,seed){
  const pos=[], rnd=mulberry(seed||8221);
  for(let i=0;i<count;i++){ const th=rnd()*Math.PI*2, u=rnd()*2-1, rr=radius*(.7+rnd()*.3), s=Math.sqrt(1-u*u); pos.push(rr*s*Math.cos(th),rr*u,rr*s*Math.sin(th)); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xdcecff,size:.12,sizeAttenuation:true,transparent:true,opacity:.85})));
}
function assembly3dConnectionMaterials(mode){
  if(outpostKitArt()){ const at=n=>outpostMats()[outpostKitArt().mats.findIndex(m=>m[0]===n)]; return {shell:at('cloth'),rim:at('alu'),seam:at('dark')}; } /* OV-G8: the tunnels are made of what the modules are */
  return {
    shell:assembly3dMat(mode==='station'?'#53626c':'#8d9da6',.35,.53),
    rim:assembly3dMat('#bdc9cd',.48,.39),
    seam:assembly3dMat('#27333a',.18,.60)
  };
}
function assembly3dLink(from,to,axis,mode,materials){
  const g=new THREE.Group();
  const gap=to.clone().sub(from).dot(axis);
  if(gap<-.20) return g;
  const midpoint=from.clone().lerp(to,.5);
  g.position.copy(midpoint);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
  const cylinder=(radius,length,y,material)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,20),material);
    mesh.position.y=y; g.add(mesh);
    mesh.castShadow=true; mesh.receiveShadow=true;
  };
  const radius=mode==='station'?.48:.58, collar=mode==='station'?.13:.18;
  const rim=(y,material)=>{
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius+.025,.052,8,24),material);
    ring.rotation.x=Math.PI/2; ring.position.y=y; g.add(ring);
  };
  if(mode==='base'){
    // Rigid pressure tunnel with gasketed bulkheads and short flexible boots.
    // Close neighbours share the bulkhead directly.
    const span=Math.max(.12,gap);
    if(span>.48){
      cylinder(radius,span,0,materials.shell);
      for(const side of [-1,1]){
        const boot=Math.min(.36,span/4), edge=side*span/2;
        cylinder(radius*1.04,boot,edge-side*boot/2,materials.seam);
        for(const fraction of [.25,.62]) rim(edge-side*boot*fraction,materials.rim);
      }
      const sections=Math.ceil(span/1.65);
      for(let i=1;i<sections;i++) rim((i/sections-.5)*span,materials.rim);
      const bays=Math.ceil(span/2.5), upright=g.quaternion.clone().invert();
      for(let i=1;i<bays;i++){
        const pier=assembly3dBox(.28,.38,radius*1.32,materials.rim);
        pier.position.copy(axis).multiplyScalar((i/bays-.5)*span);
        pier.position.y=.19-midpoint.y; pier.position.applyQuaternion(upright);
        pier.quaternion.copy(upright); pier.castShadow=true; pier.receiveShadow=true; g.add(pier);
      }
    }
    for(const side of [-1,1]){
      const edge=side*span/2;
      g.add(assembly3dBox(radius*2.23,.16,radius*2.14,materials.rim,0,edge,0));
      cylinder(radius*.92,.12,edge-side*.11,materials.seam);
    }
  } else {
    // A long orbital gap shows the two exposed ports. Nearby ports meet at a
    // narrow gasket, including when the two hulls are already touching.
    const span=Math.max(.12,gap), reach=Math.min(span/2,.96), face=span/2-reach;
    for(const side of [-1,1]){
      cylinder(radius*.87,reach+.12,side*(span-reach)/2,materials.shell);
      cylinder(radius,collar,side*(face+collar/2),materials.rim);
    }
    rim(-face,materials.seam);
    if(face>0) rim(face,materials.seam);
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3, x=Math.cos(angle)*radius, z=Math.sin(angle)*radius;
      const positions=face>0?[-face-.10,face+.10]:[0];
      for(const y of positions){
        const lug=assembly3dBox(.12,.16,.065,materials.rim,x,y,z);
        lug.rotation.y=-angle; g.add(lug);
      }
    }
  }
  return g;
}
function assembly3dDisposeLinks(group){
  if(!group) return;
  group.traverse(o=>{ if(o.geometry) try{o.geometry.dispose();}catch(e){} });
  group.clear();
}
const ASSEMBLY_PORT_AXES={east:[1,0,0],west:[-1,0,0],north:[0,0,-1],south:[0,0,1],top:[0,1,0],bottom:[0,-1,0]};
const OUTPOST_MOUNT={hab_dome:.4,isru_plant:.65,reactor_pad:.65,rover_garage:.78,power_truss:.1}; // how far a module's ports are above its own zero
function assembly3dSiteLift(id,R){
  return OUTPOST_LEVEL-(ownModuleDef(id)?.65:OUTPOST_MOUNT[id]||0); // OV-G8b: every port at one height, so that tunnels lie level
}
// Socket face in module coordinates, shared by the model, target guides and docking math.
function assembly3dPortRadius(node,mode,portId){
  const d=stationModuleDef(node.id)||stationModuleDef('can_std'), L=Math.max(2.2,(d.len||150)/48), R=Math.max(.62,(d.dia||80)/78);
  const axial=portId==='east'||portId==='west';
  if(d.design){ const B=MOD_BODIES[d.design.body], side=(/hut/.test(d.design.body)?2.4:/truss/.test(d.design.body)?.7:B.wide)*MOD_SCALE+.14; return axial&&mode!=='base'?B.h*MOD_SCALE/2+.12:side; }
  if(mode==='base'){
    if(d.id==='hab_dome') return 1.55+.17;
    if(d.id==='rover_garage') return (axial?1.9:1.36)+.19;
    if(d.id==='isru_plant') return (axial?1.7:1.06)+.19;
    // Reactor fins sweep to roughly 1.5 units radially. Put the flange beyond
    // their tips, then let assembly3dAddCollars carry a service sleeve inward.
    if(d.id==='reactor_pad') return 1.72;
  }
  if(d.id==='node_hub') return R*1.75+.09;
  if(d.id==='power_truss') return (axial?L/2:.28)+.20;
  if(axial) return L/2+.24+(d.id==='greenhouse'||d.id==='depot_mod'?0:.02);
  return (d.id==='greenhouse'?R*.92:R)+.17;
}
function assembly3dPortPose(node,portId,mode){
  const [x,ny,z]=ASSEMBLY_PORT_AXES[portId], yaw=node.yaw||0;
  const nx=x*Math.cos(yaw)+z*Math.sin(yaw), nz=-x*Math.sin(yaw)+z*Math.cos(yaw);
  const d=stationModuleDef(node.id)||stationModuleDef('can_std'), R=Math.max(.62,(d.dia||80)/78);
  const height=mode==='base'?assembly3dSiteLift(d.id,R)+(d.design?.65:OUTPOST_MOUNT[d.id]||0):(node.y||0)+(d.id==='power_truss'?.1:0);
  const reach=assembly3dPortRadius(node,mode,portId);
  return {x:node.x+nx*reach,y:height+ny*reach,z:node.z+nz*reach,nx,ny,nz};
}
function assembly3dAddCollars(group,d,mode,dark,trim){
  if(d.id==='node_hub'||d.design&&mode!=='base') return; // The hub already has six flanged sockets.
  const R=Math.max(.62,(d.dia||80)/78), lift=mode==='base'?assembly3dSiteLift(d.id,R):0;
  const groundModule=mode==='base'&&(d.design||['hab_dome','isru_plant','reactor_pad','rover_garage'].includes(d.id));
  for(const port of assembly3dDockPorts(mode)){
    // Cylindrical hulls already have both axial flanges.
    const kit=!d.design&&outpostKitArt(); if(!kit&&!groundModule&&d.id!=='power_truss'&&(port==='east'||port==='west')) continue;
    const p=assembly3dPortPose({id:d.id,x:0,y:0,z:0},port,mode);
    const axis=new THREE.Vector3(p.nx,p.ny,p.nz), face=new THREE.Vector3(p.x,p.y-lift,p.z);
    const collarRadius=d.id==='power_truss'?.25:.38; if(kit){ group.add(outpostPort(face,axis,collarRadius)); continue; } /* OV-G8 */
    // Reactor ports are flanged outside the radiator-fin envelope; their longer
    // sleeve returns to the core rather than leaving a collar floating at a fin tip.
    const sleeve=d.id==='reactor_pad'?1.05:.55;
    const socket=assembly3dTube(face.clone().addScaledVector(axis,-sleeve),face,collarRadius,dark);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(collarRadius,.055,8,20),trim);
    ring.position.copy(face); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),axis);
    group.add(socket,ring);
  }
}
function assembly3dDockPorts(mode){ return mode==='station'?['east','west','north','south','top','bottom']:['east','west','north','south']; }
const ASSEMBLY_DOCK_COLLAR_GAP=.82;
function assembly3dDockPlacement(targetPose,ownPose,mode){
  const ownVertical=Math.abs(ownPose.ny)>.5, targetVertical=Math.abs(targetPose.ny)>.5, gap=ASSEMBLY_DOCK_COLLAR_GAP;
  if(ownVertical!==targetVertical) return null;
  if(targetVertical){
    if(ownPose.ny!==-targetPose.ny) return null;
    return {x:targetPose.x-ownPose.x,y:targetPose.y+targetPose.ny*gap-ownPose.y,z:targetPose.z-ownPose.z,yaw:0};
  }
  const localAngle=Math.atan2(ownPose.z,ownPose.x), ownReach=Math.hypot(ownPose.x,ownPose.z);
  const targetAngle=Math.atan2(targetPose.nz,targetPose.nx), yaw=localAngle-(targetAngle+Math.PI);
  return {x:targetPose.x+targetPose.nx*(ownReach+gap),y:mode==='base'?0:targetPose.y-(ownPose.y||0),z:targetPose.z+targetPose.nz*(ownReach+gap),yaw};
}
// Clearance uses the same port-pose dimensions that position a dock. This
// keeps it independent of display meshes while retaining collar clearance.
function assembly3dHullBox(node,mode){
  const e=assembly3dPortPose(node,'east',mode), w=assembly3dPortPose(node,'west',mode);
  const n=assembly3dPortPose(node,'north',mode), s=assembly3dPortPose(node,'south',mode);
  const d=stationModuleDef(node.id)||stationModuleDef('can_std');
  const y=mode==='station'?(node.y||0):Math.max(.28,assembly3dSiteLift(d.id,Math.max(.62,(d.dia||80)/78))*.55);
  const hy=mode==='station'?Math.max(.32,Math.hypot(n.x-s.x,n.y-s.y,n.z-s.z)/2):Math.max(.42,y+.32);
  return {x:node.x,y,z:node.z,yaw:node.yaw||0,hx:Math.max(.25,Math.hypot(e.x-w.x,e.y-w.y,e.z-w.z)/2),hy,hz:Math.max(.25,Math.hypot(n.x-s.x,n.y-s.y,n.z-s.z)/2)};
}
function assembly3dHullBoxesOverlap(a,b){
  if(Math.abs(a.y-b.y)>=a.hy+b.hy-.015) return false;
  const ax={x:Math.cos(a.yaw),z:-Math.sin(a.yaw)}, az={x:Math.sin(a.yaw),z:Math.cos(a.yaw)};
  const bx={x:Math.cos(b.yaw),z:-Math.sin(b.yaw)}, bz={x:Math.sin(b.yaw),z:Math.cos(b.yaw)}, dx=b.x-a.x,dz=b.z-a.z;
  for(const axis of [ax,az,bx,bz]){
    const distance=Math.abs(dx*axis.x+dz*axis.z);
    const ar=a.hx*Math.abs(ax.x*axis.x+ax.z*axis.z)+a.hz*Math.abs(az.x*axis.x+az.z*axis.z);
    const br=b.hx*Math.abs(bx.x*axis.x+bx.z*axis.z)+b.hz*Math.abs(bz.x*axis.x+bz.z*axis.z);
    if(distance>=ar+br-.015) return false;
  }
  return true;
}
function assembly3dAlignNode(child,parent,mode){
  const target=assembly3dPortPose(parent,child.dockTargetPort,mode), own=assembly3dPortPose(child,child.dockOwnPort,mode);
  child.x+=target.x+target.nx*ASSEMBLY_DOCK_COLLAR_GAP-own.x;
  child.z+=target.z+target.nz*ASSEMBLY_DOCK_COLLAR_GAP-own.z;
  if(mode==='station') child.y+=target.y+target.ny*ASSEMBLY_DOCK_COLLAR_GAP-own.y;
}
// Predict the whole attached branch, not only its selected root.
function assembly3dMovedBranch(data,index,next,detachedIndex){
  const old=data.nodes, out=old.map(n=>Object.assign({},n)), moved=new Set();
  // Reattaching a root to one of its descendants first cuts the one branch
  // which would otherwise form a cycle. It is fixed while the selected root
  // moves, matching assembly3dSnapNode's eventual commit.
  if(detachedIndex!=null&&out[detachedIndex]) out[detachedIndex].parent=-1;
  Object.assign(out[index],next); moved.add(index);
  const visit=parentIndex=>{
    const parent=out[parentIndex], oldParent=old[parentIndex], turn=(parent.yaw||0)-(oldParent.yaw||0);
    for(const child of out){
      if(child.hidden||child.parent!==parentIndex||moved.has(child.index)) continue;
      const was=old[child.index], dx=was.x-oldParent.x,dz=was.z-oldParent.z;
      child.x=parent.x+dx*Math.cos(turn)+dz*Math.sin(turn); child.z=parent.z-dx*Math.sin(turn)+dz*Math.cos(turn);
      child.y=(was.y||0)+(parent.y||0)-(oldParent.y||0); child.yaw=(was.yaw||0)+turn;
      if(child.dockTargetPort&&child.dockOwnPort) assembly3dAlignNode(child,parent,data.mode);
      moved.add(child.index); visit(child.index);
    }
  };
  visit(index); return {nodes:out,moved};
}
function assembly3dPortMated(data,node,other,port){
  if(node.parent===other.index){ const link=assembly3dConnectionPorts(data,node); return !!link&&link.ownPort===port; }
  if(other.parent===node.index) return (other.dockTargetPort||assembly3dFacingPort(data,node,other))===port;
  return false;
}
// The box extends one collar-length beyond each unoccupied port. A hull may
// be clear of another hull while still sitting squarely in this approach lane.
function assembly3dPortEnvelope(node,port,mode){
  const p=assembly3dPortPose(node,port,mode), depth=1.1, vertical=Math.abs(p.ny)>.5;
  if(vertical) return {x:p.x,y:p.y+p.ny*depth/2,z:p.z,yaw:0,hx:.48,hy:depth/2,hz:.48};
  return {x:p.x+p.nx*depth/2,y:p.y,z:p.z+p.nz*depth/2,yaw:Math.atan2(-p.nz,p.nx),hx:depth/2,hy:.48,hz:.48};
}
function assembly3dPortClearanceConflict(data,node,other){
  const otherHull=assembly3dHullBox(other,data.mode);
  for(const port of assembly3dDockPorts(data.mode)){
    if(!assembly3dPortMated(data,node,other,port)&&assembly3dHullBoxesOverlap(assembly3dPortEnvelope(node,port,data.mode),otherHull)) return true;
  }
  return false;
}
// Old saves can already overlap: allow a branch to move out, but do not let an
// edit introduce a new moving-vs-fixed hull/collar intrusion. The direct dock
// pair is the intended gasket and is excluded.
function assembly3dPlacementClear(data,index,next,beforeNodes,detachedIndex){
  const baseline=beforeNodes||data.nodes, baselineData=beforeNodes?Object.assign({},data,{nodes:baseline}):data;
  const proposal=assembly3dMovedBranch(baselineData,index,next,detachedIndex), proposalData=Object.assign({},data,{nodes:proposal.nodes});
  for(const movingIndex of proposal.moved){
    const moved=proposal.nodes[movingIndex]; if(moved.hidden) continue;
    for(const fixed of proposal.nodes){
      if(fixed.hidden||proposal.moved.has(fixed.index)) continue;
      const hullConflict=assembly3dHullBoxesOverlap(assembly3dHullBox(moved,data.mode),assembly3dHullBox(fixed,data.mode));
      const collarConflict=assembly3dPortClearanceConflict(proposalData,moved,fixed)||assembly3dPortClearanceConflict(proposalData,fixed,moved);
      if(hullConflict||collarConflict){
        const before=baseline[movingIndex], oldFixed=baseline[fixed.index];
        const oldConflict=assembly3dHullBoxesOverlap(assembly3dHullBox(before,data.mode),assembly3dHullBox(oldFixed,data.mode))||
          assembly3dPortClearanceConflict(baselineData,before,oldFixed)||assembly3dPortClearanceConflict(baselineData,oldFixed,before);
        if(!oldConflict) return false;
      }
    }
  }
  return true;
}
function assembly3dDockReattachmentChild(data,index,targetIndex){
  // A visited set makes corrupt legacy cycles inert.  For a descendant target,
  // return the one branch that must be detached before the new dock is saved.
  const seen=new Set(); let child=targetIndex;
  while(child>=0){
    if(seen.has(child)) return undefined;
    seen.add(child);
    const node=data.nodes[child], parent=node&&Number.isInteger(node.parent)?node.parent:-1;
    if(parent===index) return child;
    child=parent;
  }
  return null;
}
function assembly3dFacingPort(data,from,to){
  if(!to) return null;
  let best=null, score=-Infinity;
  for(const port of assembly3dDockPorts(data.mode)){
    const pose=assembly3dPortPose(from,port,data.mode);
    const dot=pose.nx*(to.x-from.x)+pose.ny*(to.y-from.y)+pose.nz*(to.z-from.z);
    if(dot>score){best=port; score=dot;}
  }
  return best;
}
function assembly3dPortOccupied(data,parentIndex,port,exceptIndex){
  const parent=data.nodes[parentIndex];
  return data.nodes.some(n=>!n.hidden&&n.index!==exceptIndex&&n.parent===parentIndex&&(n.dockTargetPort||assembly3dFacingPort(data,parent,n))===port);
}
function assembly3dConnectionPorts(data,child){
  const parent=child&&data.nodes[child.parent];
  if(!parent||parent.hidden) return null;
  // Older/generated layouts have only a parent link.  Infer both collars from their
  // current geometry so editing one naturally upgrades it to an explicit connection.
  return {parent,targetPort:child.dockTargetPort||assembly3dFacingPort(data,parent,child),ownPort:child.dockOwnPort||assembly3dFacingPort(data,child,parent)};
}
function assembly3dOwnPortOccupied(data,index,port,detachedIndex){
  const n=data.nodes[index], parent=data.nodes[n.parent];
  return !!(parent&&!parent.hidden&&index!==detachedIndex&&(n.dockOwnPort||assembly3dFacingPort(data,n,parent))===port);
}
function assembly3dSelectedNodeName(sceneId){
  const data=assembly3d?.scene?.userData.assemblyLayout, index=assembly3dSelection?.sceneId===sceneId&&assembly3dSelection.index;
  const n=data&&index!=null&&data.nodes[index], d=n&&stationModuleDef(n.id);
  return n&&(d?.name||d?.short||n.id);
}
function assembly3dAnnounce(sceneId,message){
  const status=$(sceneId+'AssemblyStatus');
  if(status&&status.textContent!==message) status.textContent=message;
}
function assembly3dDragShouldCommit(drag,event){ return !!(drag&&drag.moved&&event&&event.type!=='pointercancel'); }
function assembly3dGuideDistance(event,pose){
  if(!event||!assembly3d||!assembly3d.dom) return null;
  const rect=assembly3d.dom.getBoundingClientRect(); if(!rect.width||!rect.height) return null;
  const point=new THREE.Vector3(pose.x,pose.y,pose.z).project(assembly3d.camera);
  const x=rect.left+(point.x+1)*rect.width/2, y=rect.top+(1-point.y)*rect.height/2;
  return Math.hypot(event.clientX-x,event.clientY-y);
}
/* Every free collar this module could dock to, each with the turn that suits it best. `reach` gives a collar's distance, or null to
   skip it. Dragging and the Connect list both choose from here, so they always agree on what is allowed. */
function assembly3dDockOptions(data,index,preferredPort,reach){
  const n=data.nodes[index], ownPorts=assembly3dDockPorts(data.mode), out=[];
  if(!n||n.hidden) return out;
  const targetPorts=preferredPort&&ownPorts.includes(preferredPort)?[preferredPort]:ownPorts;
  for(const target of data.nodes){
    const detachChild=assembly3dDockReattachmentChild(data,index,target.index);
    if(target.index===index||target.hidden||detachChild===undefined) continue;
    for(const port of targetPorts){
      if(assembly3dPortOccupied(data,target.index,port,index)||assembly3dOwnPortOccupied(data,target.index,port,detachChild)) continue;
      const pose=assembly3dPortPose(target,port,data.mode);
      const distance=reach?reach(pose):0; if(distance==null) continue;
      let best=null;
      for(const ownPort of ownPorts){
        // Do not turn a collar already supporting one of this module's
        // children into a second, overlapping connection.
        if(assembly3dPortOccupied(data,index,ownPort,detachChild)) continue;
        const ownPose=assembly3dPortPose({id:n.id,x:0,y:0,z:0,yaw:0},ownPort,data.mode);
        const placement=assembly3dDockPlacement(pose,ownPose,data.mode); if(!placement) continue;
        const proposed=Object.assign({},n,{parent:target.index,dockTargetPort:port,dockOwnPort:ownPort,
          x:placement.x,y:placement.y,z:placement.z,yaw:(port==='top'||port==='bottom')?(n.yaw||0):Math.atan2(Math.sin(placement.yaw),Math.cos(placement.yaw))});
        // Descendant reattachment splits one branch before commit; the
        // predicate models that split and still screens the selected root.
        if(!assembly3dPlacementClear(data,index,proposed,null,detachChild)) continue;
        const yawDelta=Math.abs(Math.atan2(Math.sin(placement.yaw-n.yaw),Math.cos(placement.yaw-n.yaw)));
        if(!best||yawDelta<best.yawDelta) best={target,port,ownPort,placement,distance,yawDelta,detachChild};
      }
      if(best) out.push(best);
    }
  }
  return out;
}
function assembly3dDockCandidate(data,index,preferredPort,event){
  let best=null;
  for(const o of assembly3dDockOptions(data,index,preferredPort,pose=>{ const d=assembly3dGuideDistance(event,pose); return d==null||d>16?null:d; }))
    if(!best||o.distance<best.distance-.01||(Math.abs(o.distance-best.distance)<=.01&&o.yawDelta<best.yawDelta)) best=o;
  return best;
}
function assembly3dSnapNode(index,preferredPort,event){
  const data=assembly3d&&assembly3d.scene&&assembly3d.scene.userData.assemblyLayout, n=data&&data.nodes[index]; if(!n) return false;
  const dock=assembly3dDockCandidate(data,index,preferredPort,event); return dock?assembly3dApplyDock(index,dock):false;
}
function assembly3dApplyDock(index,dock){
  const data=assembly3d.scene.userData.assemblyLayout, n=data.nodes[index];
  if(dock.detachChild!=null){
    const child=data.nodes[dock.detachChild];
    if(child){ child.parent=-1; child.dockTargetPort=null; child.dockOwnPort=null; assembly3dWriteLayout(assembly3d.sceneId,assembly3d.cur,child.index,child); }
  }
  n.parent=dock.target.index; n.dockTargetPort=dock.port;
  n.dockOwnPort=dock.ownPort;
  n.x=dock.placement.x; n.y=dock.placement.y; n.z=dock.placement.z;
  if(dock.port!=='top'&&dock.port!=='bottom') n.yaw=Math.atan2(Math.sin(dock.placement.yaw),Math.cos(dock.placement.yaw));
  return true;
}
function assembly3dNodeLabel(n){ const d=stationModuleDef(n.id); return `${d?.name||n.id} #${n.index+1}`; }
/* The Connect button: the same docking as a drag, for anyone who would rather pick from a list. */
function assembly3dConnectSelected(sceneId){
  if(assembly3dEditScene!==sceneId||assembly3d?.sceneId!==sceneId||assembly3dSelection?.sceneId!==sceneId) return false;
  const data=assembly3d.scene.userData.assemblyLayout, index=assembly3dSelection.index, n=data.nodes[index], value=$(sceneId+'TargetSelect')?.value;
  const dock=assembly3dDockOptions(data,index).find(o=>value===o.target.index+':'+o.port);
  if(!dock){ assembly3dAnnounce(sceneId,'Choose a free port to connect to.'); return false; }
  const before=Object.assign({},n); assembly3dApplyDock(index,dock);
  assembly3dAnchorChildren(data,index,before); assembly3dPlaceNode(index,n,true,false);
  assembly3dAnnounce(sceneId,`Connected to ${assembly3dNodeLabel(dock.target)}, ${dock.port} port.`); return true;
}
/* A base module may also stand on open ground; a corridor then joins it to its neighbour. Null when there is no room there. */
function assembly3dGroundSpot(data,index,pos,start){
  if(data.mode!=='base'||Math.hypot(pos.x-start.x,pos.z-start.z)<1.5) return null;
  const spot=outpostSquare(data,data.nodes[index],{x:pos.x,y:0,z:pos.z,dockTargetPort:null,dockOwnPort:null}); // OV-G8b
  return assembly3dPlacementClear(data,index,Object.assign({},data.nodes[index],spot))?spot:null;
}
function assembly3dRefreshPortGuides(){
  if(!assembly3d||!assembly3d.scene) return;
  const data=assembly3d.scene.userData.assemblyLayout; if(!data) return;
  const editing=assembly3dEditScene===assembly3d.sceneId;
  if(data.guides) data.guides.visible=editing;
  if(!editing) return;
  if(!data.guides){
    data.guides=new THREE.Group();
    const ring=new THREE.TorusGeometry(.33,.045,8,24);
    for(const n of data.nodes) for(const port of assembly3dDockPorts(data.mode)){
      const marker=new THREE.Mesh(ring,new THREE.MeshBasicMaterial({color:0x65dfff,transparent:true,opacity:.86,depthTest:false,depthWrite:false}));
      marker.userData.nodeIndex=n.index; marker.userData.port=port;
      marker.renderOrder=9; data.guides.add(marker);
    }
    assembly3d.scene.add(data.guides);
  }
  const forward=new THREE.Vector3(0,0,1);
  for(const marker of data.guides.children){
    const n=data.nodes[marker.userData.nodeIndex], p=assembly3dPortPose(n,marker.userData.port,data.mode);
    marker.visible=!n.hidden;
    marker.material.opacity=.86;
    marker.position.set(p.x,p.y,p.z);
    marker.quaternion.setFromUnitVectors(forward,new THREE.Vector3(p.nx,p.ny,p.nz));
  }
}
function assembly3dHighlightGuide(candidate){
  const guides=assembly3d?.scene?.userData.assemblyLayout?.guides;
  if(!guides) return;
  for(const marker of guides.children){
    const hit=candidate&&candidate.target.index===marker.userData.nodeIndex&&candidate.port===marker.userData.port;
    marker.material.color.setHex(hit?0x9dffad:0x65dfff);
    marker.scale.setScalar(hit?1.55:1);
  }
}
// Bounds are local to the rigid part or wing, so a drag or a quarter turn only
// changes the transform. Labels, selection markers and deployable wings aren't hull.
function assembly3dHardwareBounds(root){
  const box=new THREE.Box3();
  function collect(object,transform){
    if(object.name==='assemblySolarWing'||object.name==='assemblyMarker'||object.isSprite) return;
    object.updateMatrix();
    const local=transform.clone().multiply(object.matrix);
    if(object.geometry){
      if(!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      box.union(object.geometry.boundingBox.clone().applyMatrix4(local));
    }
    for(const child of object.children) collect(child,local);
  }
  for(const child of root.children) collect(child,new THREE.Matrix4());
  return box;
}
function assembly3dSolarHardware(group,node,mode){
  const wings=[];
  group.traverse(part=>{
    const S=part.userData.span; if(part.name==='assemblySolarWing') wings.push({part,box:S?new THREE.Box3(new THREE.Vector3(S.arm*.85,-S.w/2,-S.w/2),new THREE.Vector3(S.len,S.w/2,S.w/2)):assembly3dHardwareBounds(part)}); /* all that it sweeps as it turns */
  });
  const def=stationModuleDef(node.id)||stationModuleDef('can_std');
  const blockers=[{box:assembly3dHardwareBounds(group),hull:true}];
  for(const port of assembly3dDockPorts(mode)){
    const p=assembly3dPortPose({id:node.id,x:0,y:0,z:0,yaw:0},port,mode);
    const face=new THREE.Vector3(p.x,p.y,p.z), normal=new THREE.Vector3(p.nx,p.ny,p.nz);
    const radius=Math.max(.47,(def.dia||80)/78*.51+.08);
    // Keep the opening clear from just behind its flange to beyond the mating gap.
    const box=new THREE.Box3().setFromPoints([face.clone().addScaledVector(normal,-.12),face.clone().addScaledVector(normal,1.35)]);
    const rim=new THREE.Vector3(1-Math.abs(p.nx),1-Math.abs(p.ny),1-Math.abs(p.nz)).multiplyScalar(radius);
    box.expandByVector(rim);
    blockers.push({box});
  }
  return {group,wings,blockers};
}
function assembly3dDeploySolar(data){
  if(!data.solarHardware) data.solarHardware=data.groups.map((group,i)=>assembly3dSolarHardware(group,data.nodes[i],data.mode));
  const obstacles=[], wings=[];
  for(const site of data.solarHardware){
    if(!site.group.visible) continue;
    site.group.updateWorldMatrix(true,false);
    for(const b of site.blockers) obstacles.push({box:b.box,matrix:site.group.matrixWorld,owner:b.hull?site:null});
    for(const wing of site.wings) wings.push({wing,site});
  }
  for(const link of data.links.children){
    if(!link.visible) continue;
    link.updateWorldMatrix(true,false);
    link.userData.clearanceBounds??=assembly3dHardwareBounds(link);
    if(!link.userData.clearanceBounds.isEmpty()) obstacles.push({box:link.userData.clearanceBounds,matrix:link.matrixWorld});
  }
  const transform=new THREE.Matrix4(), local=new THREE.Box3(), margin=.07;
  for(const {wing,site} of wings){
    const {part,box}=wing;
    part.scale.x=1;
    part.updateWorldMatrix(true,false);
    const inverse=part.matrixWorld.clone().invert();
    let reach=box.max.x;
    for(const obstacle of obstacles){
      if(obstacle.owner===site) continue;
      // Test in the hinge frame. Retraction scales only local X, so this
      // cross-section also encloses every intermediate deployment length.
      local.copy(obstacle.box).applyMatrix4(transform.multiplyMatrices(inverse,obstacle.matrix)).expandByScalar(margin);
      if(local.max.x<box.min.x||local.min.y>box.max.y||local.max.y<box.min.y||
         local.min.z>box.max.z||local.max.z<box.min.z) continue;
      reach=Math.min(reach,local.min.x);
    }
    part.scale.x=Math.max(0,reach/box.max.x);
    part.visible=part.scale.x>.08;
    if(part.visible){
      part.updateWorldMatrix(false,false);
      obstacles.push({box,matrix:part.matrixWorld,owner:site});
    }
  }
  for(const site of data.solarHardware) wingsAim(site.group,OUTPOST_SUN[data.mode]); // OV-G8b
}
function assembly3dRefreshLinks(){
  if(!assembly3d||!assembly3d.scene) return;
  const scene=assembly3d.scene, data=scene.userData.assemblyLayout;
  if(!data) return;
  if(data.links){ scene.remove(data.links); assembly3dDisposeLinks(data.links); }
  const links=new THREE.Group();
  for(const n of data.nodes){
    if(n.hidden||n.parent<0) continue;
    const p=data.nodes[n.parent];
    if(!p||p.hidden) continue;
    const way=data.mode==='base'&&outpostTunnel(data,p,n); /* OV-G8b: square corners */
    if(way&&(p.id==='reactor_pad'||n.id==='reactor_pad')&&Math.hypot(way.points[0].x-way.points[way.points.length-1].x,way.points[0].z-way.points[way.points.length-1].z)>2.6){ const c=outpostCable(way.points,data.materials); c.userData.parentIndex=n.parent; c.userData.childIndex=n.index; links.add(c); continue; }
    if(way){ for(let i=1;i<way.points.length;i++){ const a=way.points[i-1], b=way.points[i], u=new THREE.Vector3(a.x,a.y,a.z), v=new THREE.Vector3(b.x,b.y,b.z), link=assembly3dLink(u,v,v.clone().sub(u).normalize(),'base',data.materials); link.userData.parentIndex=n.parent; link.userData.childIndex=n.index; links.add(link); if(i>1){ const k=outpostCorner(a,data.materials); k.userData.parentIndex=n.parent; k.userData.childIndex=n.index; links.add(k); } } continue; }
    const targetPort=n.dockTargetPort||assembly3dFacingPort(data,p,n);
    const ownPort=n.dockOwnPort||assembly3dFacingPort(data,n,p);
    const start=assembly3dPortPose(p,targetPort,data.mode), end=assembly3dPortPose(n,ownPort,data.mode);
    const from=new THREE.Vector3(start.x,start.y,start.z), to=new THREE.Vector3(end.x,end.y,end.z);
    const axis=to.clone().sub(from);
    if(axis.lengthSq()<.0001) continue;
    axis.normalize();
    const link=assembly3dLink(from,to,axis,data.mode,data.materials);
    link.userData.parentIndex=n.parent; link.userData.childIndex=n.index; links.add(link);
  }
  data.links=links; scene.add(links);
  assembly3dDeploySolar(data);
  assembly3dRefreshPortGuides();
}
function assembly3dNodeRoot(group,node,mode){
  group.userData.assemblyNodeIndex=node.index;
  group.userData.assemblyNode=node;
  group.userData.assemblyMode=mode;
  return group;
}
function assembly3dBuildStation(scene,spec){
  scene.background=new THREE.Color(0x02060b); assembly3dStars(scene,420,95,4177);
  scene.add(new THREE.HemisphereLight(0x8db9dc,0x080b12,.72));
  const sun=new THREE.DirectionalLight(0xffe6ba,3.6); sun.position.set(...OUTPOST_SUN.station); sun.castShadow=true; scene.add(sun);
  const earthMat=assembly3dMat('#327bb5',.05,.78);
  try{ const earth=BODIES.find(b=>b.id==='earth'), tx=earth&&map3dSurfaceTexture(earth); if(tx) earthMat.map=tx; }catch(e){}
  const earth=new THREE.Mesh(new THREE.SphereGeometry(9,42,28),earthMat); earth.position.set(4,-22,-18); earth.rotation.z=-.35; scene.add(earth);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(9.28,42,28),new THREE.MeshBasicMaterial({color:0x78bfff,transparent:true,opacity:.10,side:THREE.BackSide})); glow.position.copy(earth.position); scene.add(glow);
  const textures=assembly3dModuleTextures(scene), groups=[];
  for(const n of spec.nodes){
    const d=stationModuleDef(n.id)||stationModuleDef('can_std'), g=assembly3dModule(d,'station',textures,assembly3dDead(n.index));
    g.position.set(n.x,n.y,n.z);
    g.rotation.y=n.yaw||0;
    g.visible=!n.hidden;
    scene.add(assembly3dNodeRoot(g,n,'station')); groups[n.index]=g;
  }
  scene.userData.assemblyLayout={mode:'station',nodes:spec.nodes,groups,materials:assembly3dConnectionMaterials('station'),links:null};
  assembly3dRefreshLinks();
}
// Graphics pass (2026-11-15): cratered regolith / dusty Mars soil instead of a flat-colour slab.
function assembly3dRegolithTexture(mars){
  const cv=document.createElement('canvas'); cv.width=cv.height=512; const ctx=cv.getContext('2d'); if(!ctx) return null;
  const rnd=mulberry(mars?4412:9137), W=512;
  ctx.fillStyle=mars?'#c9a58f':'#c4c6c8'; ctx.fillRect(0,0,W,W);
  for(let i=0;i<70;i++){ const x=rnd()*W,y=rnd()*W,r=30+rnd()*90,g=ctx.createRadialGradient(x,y,0,x,y,r), dark=rnd()>.5; g.addColorStop(0,dark?'rgba(40,38,36,.16)':'rgba(255,250,244,.13)'); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2); }
  for(let i=0;i<5200;i++){ ctx.fillStyle=rnd()>.5?'rgba(255,255,255,.07)':'rgba(20,18,16,.10)'; const q=1+rnd()*2.2; ctx.fillRect(rnd()*W,rnd()*W,q,q); }
  const craters=mars?10:26;
  for(let i=0;i<craters;i++){ const x=rnd()*W,y=rnd()*W,r=4+Math.pow(rnd(),2.4)*22;
    for(const ox of [-W,0,W]) for(const oy of [-W,0,W]){ const cx=x+ox, cy=y+oy; if(cx<-r*2||cx>W+r*2||cy<-r*2||cy>W+r*2) continue;
      let g=ctx.createRadialGradient(cx,cy,r*.2,cx,cy,r); g.addColorStop(0,'rgba(18,17,16,.34)'); g.addColorStop(.8,'rgba(18,17,16,.20)'); g.addColorStop(1,'rgba(18,17,16,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,r,0,7); ctx.fill();
      ctx.strokeStyle='rgba(255,252,246,.20)'; ctx.lineWidth=Math.max(1,r*.16); ctx.beginPath(); ctx.arc(cx,cy,r*1.02,Math.PI*.9,Math.PI*1.9); ctx.stroke();
      ctx.strokeStyle='rgba(10,10,10,.22)'; ctx.beginPath(); ctx.arc(cx,cy,r*1.02,-Math.PI*.1,Math.PI*.9); ctx.stroke(); } }
  const tx=new THREE.CanvasTexture(cv); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.repeat.set(7,7); if('colorSpace' in tx) tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4; return tx;
}
function assembly3dBuildBase(scene,spec){
  const mars=spec.body==='mars', sky=mars?0xa8683f:0x02050a;
  scene.background=new THREE.Color(sky); if(mars) scene.fog=new THREE.Fog(0xa8683f,38,150); else assembly3dStars(scene,520,190,7711);
  scene.add(new THREE.HemisphereLight(mars?0xf4bd86:0x91b7d8,mars?0x3a160c:0x080a0d,mars?1.45:.72));
  const sun=new THREE.DirectionalLight(mars?0xffd0a1:0xf4f7ff,mars?3.1:4.1); sun.position.set(...OUTPOST_SUN.base); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); { const c=sun.shadow.camera; c.left=c.bottom=-30; c.right=c.top=30; c.near=1; c.far=90; } sun.shadow.bias=-.0008; sun.shadow.normalBias=.06; /* wide enough for the whole base, and no speckles on thin plates */ scene.add(sun);
  // A wide apron of terrain that rises into low hills hides the old hard plane edge; the build
  // zone in the middle stays flat so module placement and snapping are untouched.
  const geo=new THREE.PlaneGeometry(360,360,120,120); geo.rotateX(-Math.PI/2);
  const pa=geo.attributes.position, rnd=mulberry(mars?2881:1999);
  for(let i=0;i<pa.count;i++){ const x=pa.getX(i),z=pa.getZ(i), edge=Math.min(1,Math.max(0,(Math.abs(x)-12)/24)+(Math.max(0,Math.abs(z)-9)/18)), r=Math.hypot(x,z), far=Math.max(0,(r-46)/70);
    pa.setY(i,(rnd()-.5)*(mars?.42:.24)*(0.25+edge)+far*far*(mars?9:7)*(1+.55*Math.sin(x*.061+1.3)+.45*Math.cos(z*.073-.4)+.3*Math.sin((x+z)*.11))); }
  geo.computeVertexNormals();
  const soilTx=assembly3dRegolithTexture(mars), soil=assembly3dMat(mars?'#9a5a40':'#7c8084',.05,.96); if(soilTx){ soil.map=soilTx; soil.bumpMap=soilTx; soil.bumpScale=.6; }
  const ground=new THREE.Mesh(geo,soil); ground.receiveShadow=true; scene.add(ground);
  if(!mars){ try{ const earthDef=BODIES.find(b=>b.id==='earth'), etx=earthDef&&map3dSurfaceTexture(earthDef), em=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,emissive:0x16324a,emissiveIntensity:.35}); if(etx) em.map=etx; else em.color.set(0x327bb5);
    const home=new THREE.Mesh(new THREE.SphereGeometry(7.5,36,24),em); home.position.set(-52,46,-150); home.rotation.set(.3,2.2,-.35); scene.add(home);
    const halo=new THREE.Mesh(new THREE.SphereGeometry(7.9,36,24),new THREE.MeshBasicMaterial({color:0x78bfff,transparent:true,opacity:.14,side:THREE.BackSide})); halo.position.copy(home.position); scene.add(halo); }catch(e){} }
  const feet=assembly3dMat(mars?'#806b61':'#6b7277',.12,.86), textures=assembly3dModuleTextures(scene), groups=[];
  for(const n of spec.nodes){
    const site=new THREE.Group(), d=stationModuleDef(n.id)||stationModuleDef('can_std'), mound=(d.design||READY_GROUND.includes(n.id))&&outpostMound(d,soil); if(mound) site.add(mound);
    const foundationWidth=Math.min(2.8,(d.dia||80)/38), foundationLength=Math.max(2.25,(d.len||150)/53);
    if(!mound) for(const z of [-foundationWidth*.32,foundationWidth*.32]){
      const skid=assembly3dBox(foundationLength,.18,.32,feet,0,.09,z);
      skid.receiveShadow=true; site.add(skid);
    }
    const groundMounted=(d.design||['hab_dome','isru_plant','reactor_pad','rover_garage'].includes(n.id));
    const g=assembly3dModule(d,'base',textures,assembly3dDead(n.index));
    const radius=Math.max(.62,(d.dia||80)/78);
    g.position.y=assembly3dSiteLift(n.id,radius); site.add(g);
    if(!groundMounted){
      for(const x of [-foundationLength*.29,foundationLength*.29]){
        const saddle=assembly3dBox(.26,g.position.y,foundationWidth*.8,feet,x,g.position.y/2,0);
        saddle.castShadow=true; saddle.receiveShadow=true; site.add(saddle);
      }
    }
    site.rotation.y=n.yaw||0; site.position.set(n.x,0,n.z); site.visible=!n.hidden; scene.add(assembly3dNodeRoot(site,n,'base')); groups[n.index]=site;
  }
  scene.userData.assemblyLayout={mode:'base',nodes:spec.nodes,groups,materials:assembly3dConnectionMaterials('base'),links:null};
  assembly3dRefreshLinks();
  const rockMat=assembly3dMat(mars?'#62301e':'#34383b',.05,1), rockRnd=mulberry(mars?901:603);
  for(let i=0;i<90;i++){ const x=(rockRnd()-.5)*150,z=(rockRnd()-.5)*120; if(Math.abs(x)<18&&Math.abs(z)<12) continue;
    const r=.18+rockRnd()*.8, rock=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),rockMat); rock.scale.y=.45+rockRnd()*.45; rock.position.set(x,r*.35,z); rock.rotation.set(rockRnd(),rockRnd(),rockRnd()); rock.castShadow=true; scene.add(rock); }
}
function assembly3dDisposeScene(scene){
  if(!scene) return;
  scene.traverse(o=>{
    if(o.geometry) try{o.geometry.dispose();}catch(e){}
    const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
    mats.forEach(m=>{ if(m.map&&m.map.userData&&m.map.userData.assemblyOwned) try{m.map.dispose();}catch(e){} try{m.dispose();}catch(e){} });
    if(o.userData&&o.userData.assemblyTexture) try{o.userData.assemblyTexture.dispose();}catch(e){}
  });
  for(const material of Object.values(scene.userData.assemblyLayout?.materials||{})) material.dispose();
  for(const texture of Object.values(scene.userData.moduleTextures||{})) texture.dispose();
  scene.clear();
}
function assembly3dApplyCamera(){
  if(!assembly3d) return;
  const a=assembly3d, cp=Math.cos(a.pitch);
  a.camera.position.set(a.target.x+a.dist*cp*Math.sin(a.yaw),a.target.y+a.dist*Math.sin(a.pitch),a.target.z+a.dist*cp*Math.cos(a.yaw));
  a.camera.lookAt(a.target);
  const scene=sceneDef(a.sceneId), zl=scene&&scene.assembly&&$(scene.assembly.zoomLabelId);
  if(zl) zl.textContent=Math.round(a.defaultDist/a.dist*100)+'%';
}
function assembly3dResize(){
  if(!assembly3d) return;
  const host=$(assembly3d.hostId); if(!host) return;
  const w=Math.max(2,Math.round(host.clientWidth||host.getBoundingClientRect().width||720)), h=Math.max(2,Math.round(host.clientHeight||host.getBoundingClientRect().height||520));
  if(w===assembly3d.width&&h===assembly3d.height) return;
  assembly3d.width=w; assembly3d.height=h; assembly3d.renderer.setSize(w,h,false); assembly3d.camera.aspect=w/h; assembly3d.camera.updateProjectionMatrix();
}
function assembly3dLoop(){
  if(!assembly3d) return;
  assembly3dResize(); assembly3dApplyCamera();
  assembly3d.renderer.render(assembly3d.scene,assembly3d.camera);
  assembly3d.raf=requestAnimationFrame(assembly3dLoop);
}
function assembly3dRootFor(object){
  for(let o=object;o;o=o.parent){
    if(!o.visible) return null;
    if(o.userData.assemblyNodeIndex!=null) return o;
  }
  return null;
}
function assembly3dPick(event){
  if(!assembly3d||!assembly3d.scene) return null;
  const rect=assembly3d.dom.getBoundingClientRect();
  if(!rect.width||!rect.height) return null;
  const p=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  assembly3d.raycaster=assembly3d.raycaster||new THREE.Raycaster();
  assembly3d.raycaster.setFromCamera(p,assembly3d.camera);
  assembly3d.scene.updateMatrixWorld(true);
  const groups=assembly3d.scene.userData.assemblyLayout?.groups||[];
  for(const hit of assembly3d.raycaster.intersectObjects(groups.filter(group=>group.visible),true)){
    const root=assembly3dRootFor(hit.object); if(root) return {root,ray:assembly3d.raycaster.ray};
  }
  return null;
}
function assembly3dHasSavedLayout(sceneId,cur){ return Object.keys(assembly3dLayoutMap(sceneId,cur)).length>0; }
function assembly3dUpdateEditUI(){
  for(const sceneId of ['station','base']){
    const scene=sceneDef(sceneId), a=scene&&scene.assembly, editing=assembly3dEditScene===sceneId;
    const edit=a&&$(sceneId+'ArrangeBtn'), clear=a&&$(sceneId+'ClearPlacementBtn'), clearCanvas=a&&$(sceneId+'ClearCanvasBtn'), reset=a&&$(sceneId+'ResetLayoutBtn');
    const rotateLeft=a&&$(sceneId+'RotateLeftBtn'), rotateRight=a&&$(sceneId+'RotateRightBtn'), tray=a&&$(sceneId+'ModuleTray');
    if(edit){ edit.textContent=editing?'✓ Arrange mode':'↔ Arrange'; edit.classList.add('ghost'); edit.classList.toggle('assembly-arrange-active',editing); }
    const active=assembly3d&&assembly3d.sceneId===sceneId, available=!!(active&&threeOK()), selected=available&&assembly3dSelection&&assembly3dSelection.sceneId===sceneId;
    const data=active&&assembly3d.scene&&assembly3d.scene.userData.assemblyLayout, selectedNode=selected&&data&&data.nodes[assembly3dSelection.index];
    const visible=data?data.nodes.filter(n=>!n.hidden):[], hidden=data?data.nodes.filter(n=>n.hidden):[];
    if(edit){ edit.disabled=!available; edit.setAttribute('aria-pressed',String(editing)); }
    const placement=a&&$(sceneId+'PlacementControls'), pick=a&&$(sceneId+'ModuleSelect'), to=a&&$(sceneId+'TargetSelect');
    if(placement) placement.classList.toggle('hidden',!available||!editing);
    if(available&&editing&&placement&&pick&&to){
      const chosen=selectedNode&&!selectedNode.hidden?selectedNode:null, options=chosen?assembly3dDockOptions(data,chosen.index):[], was=to.value;
      setHTML(pick,'<option value="">Select a module</option>'+visible.map(n=>`<option value="${n.index}">${esc(assembly3dNodeLabel(n))}</option>`).join('')); pick.value=chosen?String(chosen.index):'';
      setHTML(to,`<option value="">${!chosen?'Pick a module first':options.length?'Choose a port':'No free port fits'}</option>`+options.map(o=>`<option value="${o.target.index}:${o.port}">${esc(`${assembly3dNodeLabel(o.target)}, ${o.port}`)}</option>`).join(''));
      if(options.some(o=>was===o.target.index+':'+o.port)) to.value=was; to.disabled=!options.length; placement.querySelector('button').disabled=!options.length;
    }
    if(clear) clear.disabled=!(selectedNode&&!selectedNode.hidden&&assembly3dLayoutMap(sceneId,assembly3d.cur)[assembly3dSelection.index]);
    if(rotateLeft) rotateLeft.disabled=!(selectedNode&&!selectedNode.hidden);
    if(rotateRight) rotateRight.disabled=!(selectedNode&&!selectedNode.hidden);
    if(clearCanvas) clearCanvas.disabled=!(available&&visible.length);
    if(reset) reset.disabled=!(available&&assembly3dHasSavedLayout(sceneId,assembly3d.cur));
    if(tray){
      tray.classList.toggle('hidden',!active||!hidden.length);
      tray.innerHTML=active&&hidden.length
        ? `<span class="assembly-tray-label">MODULE TRAY · ${hidden.length}</span>${hidden.map(n=>{ const d=stationModuleDef(n.id); return `<button class="btn ghost" type="button" onclick="assembly3dRestoreModule('${sceneId}',${n.index})">+ ${esc((d&&d.short)||n.id)}</button>`; }).join('')}`
        : '';
    }
    const host=a&&$(a.hostId); if(host) host.classList.toggle('layout-edit',editing&&active);
    if(active&&selectedNode&&!selectedNode.hidden) assembly3dAnnounce(sceneId,`${stationModuleDef(selectedNode.id)?.name||selectedNode.id} selected. Rotate it 90° with the buttons, [ / ], or Shift+R / R.`);
  }
}
function assembly3dUpdateLabels(){
  const data=assembly3d?.scene?.userData.assemblyLayout;
  if(!data) return;
  const index=assembly3dSelection?.sceneId===assembly3d.sceneId?assembly3dSelection.index:null;
  for(const group of data.groups){
    const nodeIndex=group.userData.assemblyNodeIndex;
    const label=group.getObjectByName('assemblyLabel'), marker=group.getObjectByName('assemblyMarker');
    if(!label||!marker) continue;
    label.visible=nodeIndex===index||nodeIndex===assembly3d.hoverIndex;
    marker.visible=!label.visible;
  }
}
function assembly3dHover(index){
  if(!assembly3d||assembly3d.hoverIndex===index) return;
  assembly3d.hoverIndex=index;
  assembly3dUpdateLabels();
}
function assembly3dSelectNode(sceneId,index){
  if(!assembly3d||assembly3d.sceneId!==sceneId) return;
  assembly3dSelection=index==null?null:{sceneId,index};
  assembly3dUpdateLabels();
  assembly3dUpdateEditUI();
  if(index==null) assembly3dAnnounce(sceneId,'No module selected. Click a module to select it.');
}
function assembly3dPreviewNode(index,pos){
  const data=assembly3d.scene.userData.assemblyLayout, group=data.groups[index];
  group.position.set(pos.x,data.mode==='base'?0:pos.y,pos.z);
  for(const link of data.links.children) link.visible=link.userData.parentIndex!==index&&link.userData.childIndex!==index;
  assembly3dDeploySolar(data);
  if(data.guides) for(const marker of data.guides.children){
    const target=marker.userData.nodeIndex, port=marker.userData.port;
    marker.visible=target!==index&&!data.nodes[target].hidden;
    if(marker.visible){
      const detached=assembly3dDockReattachmentChild(data,index,target);
      const occupied=assembly3dPortOccupied(data,target,port,index)||assembly3dOwnPortOccupied(data,target,port,detached);
      marker.material.opacity=occupied?.18:.86;
    }
  }
}
function assembly3dPlaceNode(index,pos,persist,snap){
  if(!assembly3d||!assembly3d.scene) return;
  const data=assembly3d.scene.userData.assemblyLayout, n=data&&data.nodes[index], g=data&&data.groups[index];
  if(!n||!g) return;
  n.x=snap===false?pos.x:Math.round(pos.x*2)/2; n.z=snap===false?pos.z:Math.round(pos.z*2)/2;
  if(data.mode==='station') g.position.set(n.x,n.y,n.z); else g.position.set(n.x,0,n.z);
  g.rotation.y=n.yaw||0; g.visible=!n.hidden;
  if(persist) assembly3dWriteLayout(assembly3d.sceneId,assembly3d.cur,index,n);
  assembly3dRefreshLinks();
  assembly3d.signature=assembly3dSpecKey({sceneId:assembly3d.sceneId,body:assembly3d.spec.body,ids:assembly3d.spec.ids,nodes:data.nodes});
  assembly3dUpdateEditUI();
}
function assembly3dClearPlacement(sceneId,index){
  if(!assembly3d||assembly3d.sceneId!==sceneId||!assembly3d.cur) return;
  const target=index==null?(assembly3dSelection&&assembly3dSelection.sceneId===sceneId?assembly3dSelection.index:null):index;
  if(target==null) return;
  assembly3dClearLayout(sceneId,assembly3d.cur,target);
  const base=assembly3dSceneSpec(sceneId,assembly3d.cur,true).nodes[target];
  const data=assembly3d.scene.userData.assemblyLayout;
  if(base&&data&&data.nodes[target]){ Object.assign(data.nodes[target],base); assembly3dPlaceNode(target,data.nodes[target],false,false); }
  assembly3dUpdateEditUI();
}
function assembly3dClearCanvas(sceneId){
  if(!assembly3d||assembly3d.sceneId!==sceneId||!assembly3d.cur) return;
  const data=assembly3d.scene.userData.assemblyLayout; if(!data) return;
  assembly3dEditScene=sceneId; assembly3dSelectNode(sceneId,null);
  for(const n of data.nodes){
    n.hidden=true; n.parent=-1; n.dockTargetPort=null; n.dockOwnPort=null;
    assembly3dWriteLayout(sceneId,assembly3d.cur,n.index,n);
    if(data.groups[n.index]) data.groups[n.index].visible=false;
  }
  assembly3dRefreshLinks(); assembly3dUpdateEditUI();
}
function assembly3dRestoreModule(sceneId,index){
  if(!assembly3d||assembly3d.sceneId!==sceneId||!assembly3d.cur) return;
  const data=assembly3d.scene.userData.assemblyLayout, n=data&&data.nodes[index]; if(!n) return;
  const visible=data.nodes.filter(x=>!x.hidden&&x.index!==index), anchor=visible[0];
  n.hidden=false; n.parent=-1; n.dockTargetPort=null; n.dockOwnPort=null; n.yaw=0;
  n.x=anchor?anchor.x+5.4:0; n.y=assembly3d.sceneId==='station'?0:0; n.z=anchor?anchor.z+4.2:0;
  assembly3dEditScene=sceneId; assembly3dPlaceNode(index,n,true,false); assembly3dSelectNode(sceneId,index);
}
function assembly3dAnchorChildren(data,parentIndex,before,seen=new Set()){
  if(seen.has(parentIndex)) return;
  seen.add(parentIndex);
  const parent=data.nodes[parentIndex], turn=(parent.yaw||0)-(before?.yaw||0);
  for(const child of data.nodes){
    if(child.hidden||child.parent!==parentIndex||seen.has(child.index)) continue;
    const old={x:child.x,y:child.y,z:child.z,yaw:child.yaw};
    if(before){
      const dx=child.x-before.x, dz=child.z-before.z;
      child.x=parent.x+dx*Math.cos(turn)+dz*Math.sin(turn);
      child.z=parent.z-dx*Math.sin(turn)+dz*Math.cos(turn);
      child.y+=parent.y-before.y; child.yaw=(child.yaw||0)+turn;
    }
    if(child.dockTargetPort&&child.dockOwnPort) assembly3dAlignNode(child,parent,data.mode);
    const g=data.groups[child.index]; g.position.set(child.x,child.y,child.z); g.rotation.y=child.yaw;
    assembly3dWriteLayout(assembly3d.sceneId,assembly3d.cur,child.index,child);
    assembly3dAnchorChildren(data,child.index,old,seen);
  }
}
function assembly3dRotateSelected(sceneId,direction){
  if(!assembly3d||assembly3d.sceneId!==sceneId||assembly3dSelection?.sceneId!==sceneId) return;
  const data=assembly3d.scene.userData.assemblyLayout, n=data.nodes[assembly3dSelection.index];
  if(!n||n.hidden) return;
  // Do every inference from the unturned geometry.  In particular, generated
  // layouts have no explicit child collar, so asking after a yaw change would
  // falsely move their occupied port to the prospective face.
  const baseline=data.nodes;
  const before=Object.assign({},n), proposed=Object.assign({},n,{yaw:(n.yaw||0)+(direction<0?-Math.PI/2:Math.PI/2)});
  const connection=assembly3dConnectionPorts(data,n);
  if(connection){
    const parent=connection.parent, target=assembly3dPortPose(parent,connection.targetPort,data.mode);
    let bestDot=Infinity;
    for(const port of assembly3dDockPorts(data.mode)){
      const p=assembly3dPortPose(proposed,port,data.mode), dot=p.nx*target.nx+p.ny*target.ny+p.nz*target.nz;
      if(dot<bestDot){bestDot=dot; proposed.dockOwnPort=port;}
    }
    const attemptedOwnPort=proposed.dockOwnPort;
    const occupied=baseline.some(child=>!child.hidden&&child.parent===n.index&&
      (child.dockTargetPort||assembly3dFacingPort(data,n,child))===attemptedOwnPort);
    if(occupied){
      assembly3dAnnounce(sceneId,`Rotation blocked: the ${attemptedOwnPort} port is occupied by a connected module.`);
      return false;
    }
    proposed.dockTargetPort=connection.targetPort;
    assembly3dAlignNode(proposed,parent,data.mode);
  }
  // Screen the rotated root and its attached branch before moving children or
  // writing layout state.  This keeps a failed quarter-turn entirely inert.
  if(!assembly3dPlacementClear(data,n.index,proposed)){
    assembly3dAnnounce(sceneId,'Rotation blocked: this quarter-turn would overlap another module or docking collar.');
    return false;
  }
  Object.assign(n,proposed);
  assembly3dAnchorChildren(data,n.index,before);
  assembly3dPlaceNode(n.index,n,true,false);
  assembly3dAnnounce(sceneId,`${stationModuleDef(n.id)?.name||n.id} rotated ${direction<0?'left':'right'} 90°${connection?' and remains docked.':'.'}`);
  return true;
}
function assembly3dResetLayout(sceneId){
  if(!assembly3d||assembly3d.sceneId!==sceneId||!assembly3d.cur) return;
  assembly3dClearLayout(sceneId,assembly3d.cur);
  const base=assembly3dSceneSpec(sceneId,assembly3d.cur,true);
  const data=assembly3d.scene.userData.assemblyLayout;
  for(const n of base.nodes){ Object.assign(data.nodes[n.index],n); assembly3dPlaceNode(n.index,data.nodes[n.index],false,false); }
  assembly3dSelectNode(sceneId,null); assembly3dUpdateEditUI();
}
function toggleAssembly3DArrange(sceneId){
  if(!assembly3dIsScene(sceneId)) return;
  assembly3dEditScene=assembly3dEditScene===sceneId?null:sceneId;
  assembly3dUpdateEditUI();
  assembly3dAnnounce(sceneId,assembly3dEditScene?'Arrange mode on: drag modules to cyan docking collars.':'Arrange mode off: click a module to select and rotate it.');
  assembly3dRefreshPortGuides();
}
function assembly3dWireInput(dom){
  if(dom._assemblyInput) return; dom._assemblyInput=true;
  let down=false,lx=0,ly=0,drag=null,clickPick=null,clickX=0,clickY=0;
  dom.addEventListener('pointerdown',e=>{
    if(!assembly3d||(e.button!==0&&e.button!==2)) return;
    try{ dom.focus({preventScroll:true}); }catch(_){ dom.focus(); }
    if(e.button===0&&assembly3dEditScene===assembly3d.sceneId){
      const hit=assembly3dPick(e);
      if(hit){
        const root=hit.root, node=root.userData.assemblyNode, normal=new THREE.Vector3(0,1,0), point=new THREE.Vector3();
        if(assembly3d.sceneId==='station'||Math.abs(hit.ray.direction.y)<.1) assembly3d.camera.getWorldDirection(normal);
        const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,root.position);
        if(hit.ray.intersectPlane(plane,point)){
          assembly3dSelectNode(assembly3d.sceneId,node.index);
          drag={index:node.index,plane,offset:root.position.clone().sub(point),startX:e.clientX,startY:e.clientY,moved:false,start:{x:node.x,y:node.y,z:node.z,yaw:node.yaw,parent:node.parent,dockTargetPort:node.dockTargetPort,dockOwnPort:node.dockOwnPort}};
          dom.parentNode?.classList.add('grabbing'); try{dom.setPointerCapture(e.pointerId);}catch(_){} e.preventDefault(); return;
        }
      }
      assembly3dSelectNode(assembly3d.sceneId,null);
    }
    if(e.button===0&&!drag){ clickPick=assembly3dPick(e); clickX=e.clientX; clickY=e.clientY; }
    down=true; lx=e.clientX; ly=e.clientY; dom.parentNode?.classList.add('grabbing'); try{dom.setPointerCapture(e.pointerId);}catch(_){}
    e.preventDefault();
  });
  dom.addEventListener('pointermove',e=>{
    if(!assembly3d) return;
    if(drag){
      const rect=dom.getBoundingClientRect(), p=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1), point=new THREE.Vector3();
      assembly3d.raycaster.setFromCamera(p,assembly3d.camera);
      if(assembly3d.raycaster.ray.intersectPlane(drag.plane,point)){
        drag.moved=drag.moved||Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>3;
        assembly3dPreviewNode(drag.index,point.add(drag.offset));
        const data=assembly3d.scene.userData.assemblyLayout;
        const dock=assembly3dDockCandidate(data,drag.index,e.shiftKey?'top':(e.altKey?'bottom':null),e); assembly3dHighlightGuide(dock);
        if(drag.moved) assembly3dAnnounce(assembly3d.sceneId,dock?`Release to connect to ${assembly3dNodeLabel(dock.target)}, ${dock.port} port.`:assembly3dGroundSpot(data,drag.index,point,drag.start)?'Release to place it on the ground here.':data.mode==='base'?'No room here. Move to open ground or a cyan port.':'Move onto a cyan port.');
      }
      return;
    }
    if(!down){
      assembly3dHover(assembly3dPick(e)?.root.userData.assemblyNodeIndex);
      return;
    }
    if(clickPick&&Math.hypot(e.clientX-clickX,e.clientY-clickY)>3) clickPick=null;
    const dx=e.clientX-lx,dy=e.clientY-ly; lx=e.clientX;ly=e.clientY; assembly3d.yaw-=dx*.007; assembly3d.pitch=clampA(assembly3d.pitch+dy*.006,-1.48,1.48); assembly3dApplyCamera();
  });
  const end=e=>{
    if(drag&&assembly3d){
      const snapped=assembly3dDragShouldCommit(drag,e)&&assembly3dSnapNode(drag.index,e.shiftKey?'top':(e.altKey?'bottom':null),e);
      const data=assembly3d.scene.userData.assemblyLayout, n=data&&data.nodes[drag.index];
      if(n){
        const spot=!snapped&&assembly3dDragShouldCommit(drag,e)&&assembly3dGroundSpot(data,n.index,data.groups[n.index].position,drag.start);
        if(spot){ Object.assign(n,spot); assembly3dAnchorChildren(data,n.index,drag.start); }
        else if(!snapped) Object.assign(n,drag.start);
        else assembly3dAnchorChildren(data,n.index,drag.start);
        assembly3dPlaceNode(drag.index,n,snapped||!!spot,false);
        if(drag.moved) assembly3dAnnounce(assembly3d.sceneId,snapped?`Connected to ${assembly3dNodeLabel(data.nodes[n.parent])}, ${n.dockTargetPort} port.`:spot?'Module placed.':'Placement unchanged.');
      }
    }
    if(clickPick&&e.type==='pointerup'&&assembly3d) assembly3dSelectNode(assembly3d.sceneId,clickPick.root.userData.assemblyNodeIndex);
    assembly3dHighlightGuide(null);
    down=false; drag=null; clickPick=null; dom.parentNode?.classList.remove('grabbing'); try{dom.releasePointerCapture(e.pointerId);}catch(_){}
  };
  dom.addEventListener('pointerleave',()=>assembly3dHover(undefined));
  dom.addEventListener('pointerup',end); dom.addEventListener('pointercancel',end);
  dom.addEventListener('contextmenu',e=>e.preventDefault());
  dom.addEventListener('wheel',e=>{ if(!assembly3d)return;e.preventDefault();assembly3d.dist=clampA(assembly3d.dist*(e.deltaY>0?1.1:.9),7,120);assembly3dApplyCamera();},{passive:false});
  dom.addEventListener('keydown',e=>{
    if(!assembly3d||!assembly3dSelection||e.altKey||e.ctrlKey||e.metaKey) return;
    const left=e.key==='['||(e.key.toLowerCase()==='r'&&e.shiftKey), right=e.key===']'||(e.key.toLowerCase()==='r'&&!e.shiftKey);
    if(!left&&!right) return;
    e.preventDefault(); assembly3dRotateSelected(assembly3d.sceneId,left?-1:1);
  });
  dom.addEventListener('dblclick',()=>{ if(assembly3d) resetAssembly3DView(assembly3d.sceneId); });
}
function startAssembly3D(sceneId,cur){
  const scene=sceneDef(sceneId), a=scene&&scene.assembly, host=a&&$(a.hostId), fallback=a&&$(a.canvasId);
  if(!ASSEMBLY3D||!a||!host||!threeOK()){ if(host)host.style.display='none'; if(fallback)fallback.style.display='block'; assembly3dUpdateEditUI(); return false; }
  try{
    if(!assembly3d){
      const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
      const camera=new THREE.PerspectiveCamera(42,1,.1,220), dom=renderer.domElement;
      dom.className='assembly-3d-canvas'; dom.tabIndex=0; dom.setAttribute('role','application'); dom.setAttribute('aria-label','Outpost layout. Click a module to select it; use bracket keys or R to rotate the selected module.'); assembly3d={renderer,camera,dom,scene:null,sceneId:null,hostId:null,signature:null,raf:0,width:0,height:0,yaw:0,pitch:0,dist:30,defaultDist:30,target:new THREE.Vector3(),cur:null,spec:null,raycaster:null};
      assembly3dWireInput(dom);
    }
    if(assembly3d.dom.parentNode!==host) host.appendChild(assembly3d.dom);
    assembly3d.hostId=a.hostId; host.style.display='block'; if(fallback) fallback.style.display='none';
    assembly3d.cur=cur; const spec=assembly3dSceneSpec(sceneId,cur), signature=assembly3dSpecKey(spec);
    assembly3d.spec=spec; let fresh=false;
    if(assembly3d.sceneId!==sceneId||assembly3d.signature!==signature){
      assembly3dDisposeScene(assembly3d.scene);
      assembly3d.hoverIndex=undefined;
      assembly3d.scene=new THREE.Scene(); assembly3d.sceneId=sceneId; assembly3d.signature=signature;
      if(sceneId==='station') assembly3dBuildStation(assembly3d.scene,spec); else assembly3dBuildBase(assembly3d.scene,spec);
      const d=assembly3dCameraDefault(sceneId,spec.ids.length); assembly3d.yaw=d.yaw;assembly3d.pitch=d.pitch;assembly3d.dist=assembly3d.defaultDist=d.dist;{ const o=outpostLook(assembly3d.spec.nodes,d.dist); assembly3d.target.set(o.x,d.targetY,o.z); assembly3d.dist=assembly3d.defaultDist=o.dist; } /* OV-G8b */
      assembly3d.width=assembly3d.height=0; fresh=true;
    }
    assembly3dResize(); assembly3dApplyCamera();
    if(assembly3dSelection&&assembly3dSelection.sceneId===sceneId) assembly3dSelectNode(sceneId,assembly3dSelection.index); else assembly3dUpdateEditUI();
    if(fresh) gpuOpenThen(assembly3d,()=>assembly3d,assembly3dLoop); else if(!assembly3d.raf) assembly3dLoop();
    return true;
  }catch(e){
    console.warn('assembly 3D failed, using SVG:',e);
    if(host)host.style.display='none'; if(fallback)fallback.style.display='block';
    return false;
  }
}
function pauseAssembly3D(){ if(assembly3d&&assembly3d.raf){ cancelAnimationFrame(assembly3d.raf); assembly3d.raf=0; } }
function resumeAssembly3D(){ if(assembly3d&&!assembly3d.raf&&(state.tab==='station'||state.tab==='base')) assembly3dLoop(); }
function zoomAssembly3D(f){ if(!assembly3d)return; assembly3d.dist=clampA(assembly3d.dist/(Number(f)||1),7,120); assembly3dApplyCamera(); }
function resetAssembly3DView(sceneId){
  if(!assembly3d||assembly3d.sceneId!==sceneId) return;
  const d=assembly3dCameraDefault(sceneId,(assembly3d.signature||'').split(',').length); assembly3d.yaw=d.yaw;assembly3d.pitch=d.pitch;assembly3d.dist=assembly3d.defaultDist=d.dist;{ const o=outpostLook(assembly3d.spec.nodes,d.dist); assembly3d.target.set(o.x,d.targetY,o.z); assembly3d.dist=assembly3d.defaultDist=o.dist; } /* OV-G8b */assembly3dApplyCamera();
}
/* ---------- Station blueprint mode (pre-facility drawing board) ----------
   Before any facility exists, the Station Bench is a free design sandbox: assemble a
   blueprint, watch the engineering totals react, and carry the plan (it saves) until
   Crewed Orbit makes the real thing possible. Dreaming is free; hardware is not. */
function stationDraftFs(){ state.stationDraft=state.stationDraft&&state.stationDraft.length?state.stationDraft:['can_std']; return {moduleList:state.stationDraft}; }
function draftAdd(modId){
  if(state.tab==='base') return draftAddBase(modId); // E1.8 D
  const fs=stationDraftFs();
  if(fs.moduleList.length>=facilityPortCap(fs,undefined) && !modIs(modId,'node_hub')){ log('note','Blueprint: all ports occupied — add a Docking Node for growth room.'); render(); return; }
  fs.moduleList.push(modId); state.stationDraft=fs.moduleList; render();
}
function draftRemove(){ if(state.tab==='base') return draftRemoveBase(); const fs=stationDraftFs(); if(fs.moduleList.length>1) fs.moduleList.pop(); state.stationDraft=fs.moduleList; render(); }
function draftClear(){ if(state.tab==='base') return draftClearBase(); state.stationDraft=['can_std']; render(); }
function draftCostAt(defId){
  const def=facilityById(defId); if(!def) return 0;
  const fs={moduleList:[]}; let cost=0;
  stationDraftFs().moduleList.forEach((id,i)=>{ const md=stationModuleDef(id); if(!md) return;
    if(i===0){ fs.moduleList.push(id); return; } // the core comes with founding the facility
    cost+=stationModuleCost(def, fs, md); fs.moduleList.push(id); });
  return round2(cost);
}
// Draft-mode stats panel, extracted so the station pop-out can show the identical blueprint stats
// (Slice 0) instead of duplicating this markup a second time.
function stationDraftStatsHTML(fs){
  const list=fs.moduleList;
  const pw=facilityPower(fs), crew=facilityCrew(fs), cap=facilityPortCap(fs,undefined);
  const mass=list.reduce((a,id)=>a+(((stationModuleDef(id)||{}).stats||{}).mass||0),0);
  const gated=[...new Set(list.filter(id=>{ const md=stationModuleDef(id); return md&&md.reqResearch&&!state.research[md.reqResearch]; })
    .map(id=>((RESEARCH.find(r=>r.id===stationModuleDef(id).reqResearch)||{}).name)||''))].filter(Boolean);
  const cell=(k,v,sub)=>`<div class="metric"><div class="k">${k}</div><div class="v">${v}</div>${sub?`<div class="dim" style="font-size:12px">${sub}</div>`:''}</div>`;
  return `<div class="mission-tag">Blueprint — drawing board</div>
      <p class="muted" style="font-size:12px;margin:4px 0 10px">No facilities exist yet — design freely. Found the real thing from <b>Command Center → Infrastructure</b> once <b>Crewed Orbit</b> is flown, then build it out module by module at these prices.</p>
      <div class="metrics">
        ${cell('Modules', list.length+' / '+cap+' ports')}
        ${cell('Mass', mass.toFixed(1)+' t')}
        ${cell('Power', (pw.net>=0?'+':'')+pw.net+' kW', pw.gen+' gen − '+pw.draw+' draw')}
        ${cell('Crew', crew.cap+' berths'+(crew.req?' / '+crew.req+' needed':''))}
        ${cell('Build-out at LEO', fM(draftCostAt('leo_station')), 'beyond the founding cost')}
        ${cell('…on the Moon / Mars', fM(draftCostAt('lunar_base'))+' / '+fM(draftCostAt('mars_base')))}
      </div>
      ${pw.net<0?`<div class="flag warn">△ Power-negative — this design would run at 60% output. Add a Solar Power Truss.</div>`:''}
      ${crew.req>crew.cap?`<div class="flag warn">△ Under-crewed — ${crew.req} crew needed, ${crew.cap} berths. Output would degrade.</div>`:''}
      ${gated.length?`<div class="flag warn">🔒 Blueprint uses research you don't have yet: ${gated.join(', ')}.</div>`:''}`;
}
function renderStationDraft(){
  const c=$('stationCanvas'), st=$('stationStats');
  const fs=stationDraftFs(), cur={def:facilityById('leo_station')||FACILITY_DEFS[0],fs};
  const use3d=startAssembly3D('station',cur);
  if(c){
    c.style.display=use3d?'none':'block';
    if(!use3d) c.innerHTML=renderStationStackSVG(720,280,{fs},true);
  }
  if(!use3d) wireStationPan(c);
  const zl=$('stationZoomLabel'); if(zl) zl.textContent=Math.round(stationZoom*100)+'%';
  if(st) st.innerHTML=outpostSwitcherHTML(null)+stationDraftStatsHTML(fs); /* Phase 4c */
  renderAssemblyPalette('station',{isDraft:true,cur:{fs}});
}

function wireStationPan(el){
  if(!el || el._stationPanWired) return;
  el._stationPanWired=true;
  let dragging=false,lastX=0,lastY=0;
  el.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#stationSvg')) return;
    dragging=true; lastX=e.clientX; lastY=e.clientY; el.setPointerCapture?.(e.pointerId);
    const svg=$('stationSvg'); if(svg) svg.style.cursor='grabbing';
  });
  el.addEventListener('pointermove',e=>{
    if(!dragging) return;
    const svg=$('stationSvg'); const z=Number(svg?.dataset.zoom||1);
    stationPanX-=(e.clientX-lastX)/z; stationPanY-=(e.clientY-lastY)/z; lastX=e.clientX; lastY=e.clientY;
    if(svg) svg.setAttribute('viewBox',stationViewBox(Number(svg.dataset.bw),Number(svg.dataset.bh),z));
  });
  el.addEventListener('wheel',e=>{
    if(!e.target.closest('#stationSvg')) return;
    e.preventDefault(); zoomStation(e.deltaY<0?1.12:1/1.12);
  },{passive:false});
  const stop=e=>{ if(!dragging) return; dragging=false; try{ el.releasePointerCapture?.(e.pointerId); }catch(err){} const svg=$('stationSvg'); if(svg) svg.style.cursor='grab'; };
  el.addEventListener('pointerup',stop); el.addEventListener('pointercancel',stop);
}

// #73 Slice 0 (2026-07-11): single source of truth for "what should the Station Bench show right
// now" — the focused real facility, or the pre-facility blueprint draft. Both renderStation() (main
// view) and the station pop-out read from this, so they can no longer independently drift out of sync
// the way the pop-out did (it was stuck on a hardcoded sample module while the real bench moved on).
function stationCurrentView(){
  const built=Object.keys(state.facilities||{}).map(id=>({def:facilityById(id), fs:state.facilities[id]})).filter(x=>x.def&&facilityBuilt(x.def.id)&&x.def.body==='earth'); // E1.8: surface bases (moon/mars) live on the Base Bench now
  if(!built.length) return {built:null, cur:{fs:stationDraftFs()}, isDraft:true};
  if(!state.stationFocus || !built.some(b=>b.def.id===state.stationFocus)) state.stationFocus=built[0].def.id;
  return {built, cur:built.find(b=>b.def.id===state.stationFocus), isDraft:false};
}
// Facility-tab click handler shared by the main view and the pop-out (renderStationFacilityStats'
// tabs call this) — refreshes whichever is currently showing, so switching facilities never leaves
// one of the two views stale.
function setStationFocus(id){ state.stationFocus=id; renderStation(); refreshStationPopout(); }
function renderStation(){
  const sv=$('stationView'); if(sv) sv.classList.toggle('expanded', stationExpanded);
  const eb=$('stationExpandBtn'); if(eb) eb.textContent = stationExpanded ? '⛶ Exit full screen' : '⛶ Expand';
  const v=stationCurrentView();
  if(v.isDraft){ renderStationDraft(); return; } // pre-facility: free blueprint drawing board
  const c=$('stationCanvas'), st=$('stationStats'), cur=v.cur;
  const use3d=startAssembly3D('station',cur);
  if(c){ c.style.display=use3d?'none':'block'; if(!use3d)c.innerHTML=renderStationStackSVG(720,300,cur,true); }
  const zl=$('stationZoomLabel'); if(zl) zl.textContent=Math.round(stationZoom*100)+'%';
  if(!use3d) wireStationPan(c);
  if(st) st.innerHTML=renderStationFacilityStats(v.built, cur);
  renderAssemblyPalette('station',v);
}
/* Decision-loop Phase 4b: the supply manifest card — stock curve, what is scheduled, the launches the window
   needs, and the recoveries when the stock runs short. Shared by the Station and Base benches. */
function manifestHTML(facId){
  const mf=supplyManifest(facId, state.manifestMonths||MANIFEST_MONTHS_DEFAULT); if(!mf) return '';
  const cells=mf.curve.map((v,i)=>{ const c=v<=0?'var(--bad)':v<=2?'var(--warn)':'var(--ok)'; return `<div title="${dayToDate(absDay()+(i+1)*DAYS_PER_MONTH)}: ${v.toFixed(1)} mo" style="flex:1;height:${Math.max(3,Math.round(v/supplyMax(facId)*22))}px;background:${c};align-self:flex-end;border-radius:1px"></div>`; }).join('');
  const head=mf.shortfall!=null?`<span style="color:var(--bad)">Runs out ${dayToDate(mf.shortfall)}</span>`
    :mf.low!=null?`<span style="color:var(--warn)">Low (≤2 mo) by ${dayToDate(mf.low)}</span>`
    :`<span style="color:var(--ok)">Covered for ${mf.months} months</span>${mf.auto?` <span class="dim">· auto-reorder${mf.reorders?` ×${mf.reorders}`:''}</span>`:''}`;
  const ev=mf.events.slice(0,6).map(e=>`<div style="display:flex;gap:6px"><span class="dim" style="width:84px;flex:none">${e.abs!=null?dayToDate(e.abs):'unscheduled'}</span><span>${{supply:'📦',crew:'👤',construction:'🏗',revenue:'💰'}[e.kind]||'•'} ${esc(e.label)}</span></div>`).join('');
  const L=mf.launches;
  const split=`Launches in the window: <b>${L.supply}</b> supply · <b>${L.crew}</b> crew · <b>${L.construction}</b> construction <span class="dim">· ${L.revenue} revenue flight${L.revenue===1?'':'s'} queued</span>`;
  const rec=mf.recoveries.length?`<div style="margin-top:6px">${mf.recoveries.map(r=>`<button class="btn ghost mf-rec" data-rec="${r.id}" style="display:block;width:100%;text-align:left;margin-top:3px;font-size:11px;padding:4px 7px" onclick="${r.action}" ${r.ok?'':`disabled title="${esc(r.why)}"`}><b>${esc(r.label)}</b> <span class="dim">— ${esc(r.detail)}</span></button>`).join('')}</div>`:'';
  const span=[12,24,36].map(n=>`<a href="#" onclick="state.manifestMonths=${n};render();return false" style="color:${mf.months===n?'var(--ink)':'var(--readout)'};${mf.months===n?'font-weight:700':''}">${n}</a>`).join(' · ');
  return `<div class="manifest" data-fac="${facId}" style="margin-top:10px;border:1px solid var(--line);border-radius:5px;padding:7px 9px;font-size:12px">
    <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="mission-tag" style="margin:0">Supply manifest</div><span class="dim" style="font-size:11px">months: ${span}</span></div>
    <div style="margin-top:3px">Provisions <b>${mf.stockNow.toFixed(1)} mo</b> on hand, −${round2(mf.drain)}/mo · ${head}</div>
    <div style="display:flex;gap:1px;height:24px;margin-top:5px" aria-label="Projected provisions by month">${cells}</div>
    <div style="font-size:11px;margin-top:5px;line-height:1.5">${ev||'<span class="dim">Nothing scheduled.</span>'}</div>
    <div style="font-size:11px;margin-top:5px">${split}</div>
    <div class="dim" style="font-size:11px;margin-top:2px">Runs on ${fM(mf.income)}/mo income against ${fM(mf.opex)}/mo running cost (${mf.income>=mf.opex?'pays its way':`${fM(mf.opex-mf.income)}/mo short`}).</div>
    ${rec}</div>`;
}
/* Phase 4c: one switcher for every outpost, orbital and surface, at the top of both boards. Before any exists it
   offers the two drafting boards instead. */
function outpostSwitcherHTML(currentId){
  const built=Object.keys(state.facilities||{}).map(id=>facilityById(id)).filter(d=>d&&facilityBuilt(d.id));
  const btn=(on,label,act,title)=>`<button class="btn ${on?'launch':'ghost'} outpost-pick" style="font-size:12px;padding:5px 9px;${on?'background:var(--panel2);border-color:var(--ignite);color:var(--ink);box-shadow:inset 0 -2px 0 var(--ignite);font-weight:600':''}" onclick="${act}"${title?` title="${esc(title)}"`:''}>${label}</button>`;
  const rows=built.map(d=>btn(d.id===currentId, `${d.icon} ${esc(d.name)}`, `goOutpost('${d.id}')`, d.body==='earth'?'Orbital station':'Surface base'));
  if(isOutpostTab(state.tab)) rows.unshift(btn(false,'← All sites',"setTab('sites')",'Supply, founding and the propellant market'));
  const hasOrbital=built.some(d=>d.body==='earth'), hasSurface=built.some(d=>d.body!=='earth');
  if(!hasOrbital) rows.push(btn(state.tab==='station'&&!currentId, '▣ Plan a station', "setTab('station')", 'Draw an orbital station blueprint — dreaming is free'));
  if(!hasSurface) rows.push(btn(state.tab==='base'&&!currentId, '⛰ Plan a base', "setTab('base')", 'Draw a Moon or Mars base blueprint — dreaming is free'));
  return `<div class="outpost-switcher" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${rows.join('')}</div>`;
}
// Facility tabs + aggregate stats for the focused facility
/* Phase 7: mothball / reactivate — cut a facility's carrying cost to zero when cash is short */
function mothballHTML(def){
  if(!facilityBuilt(def.id)) return '';
  if((facilityState(def.id)||{}).restart) return `<div class="flag warn" style="margin-top:8px">A crew is on its way. It opens ${dayToDate(facilityState(def.id).restart)}, with ${facilitySupplyMonths(def.id)} months of supplies in the stores${shipsTo(def.id).length?` and ${shipsTo(def.id).length} more ship${shipsTo(def.id).length===1?'':'s'} on the way`:''}.</div>`;
  if(facilityMothballed(def.id)) return `<div class="flag warn" style="margin-top:8px">⏸ Mothballed — no output, no carrying cost. <button class="btn" style="margin-left:6px" onclick="reactivateFacility('${def.id}')" ${state.money>=reactivateCost(def.id)?'':'disabled'}>Reactivate · ${fM(reactivateCost(def.id))}</button> <span class="dim">Opens ${restartDays(def.id)>60?`in ${craftMonths(restartDays(def.id)/30)}`:'in three weeks'}. The price rises 1% of its founding cost a year.</span></div>`+siteHighHTML(def);
  return siteHighHTML(def)+`<div class="dim" style="font-size:12px;margin-top:8px">Short of cash? <button class="btn ghost" style="font-size:12px;padding:2px 8px" onclick="mothballFacility('${def.id}')" title="Safe the systems and stand the crew down: no output, no opex, no provisions consumed, and no tenants or jobs from it. What was learned there makes flights cheaper for two more years. Reactivating costs ${fM(reactivateCost(def.id))} and takes ${craftMonths(restartDays(def.id)/30)}.">⏸ Mothball ${esc(def.name)}</button></div>`;
}
/* Phase 4: the base's progression ladder — where it is, what the next tier needs, what it would give */
function baseTierLadderHTML(def,fs){
  if(!fs) return ''; const base=isSurfaceBase(def), TIERS=outpostTiers(def), t=outpostTierFor(def,fs), x=base?null:stationTierFacts(fs);
  const needs=T=>base?T.need:T.need.map(q=>`<span style="color:var(--${q.ok(x)?'ok':'warn'})">${q.ok(x)?'✓':'○'} ${q.label}</span>`).join(' · ');
  return `<div style="margin-top:8px"><div class="mission-tag">${base?'Base':'Station'} progression — ${TIERS[t-1].name}</div>${TIERS.map(T=>{
    const done=T.n<=t, next=T.n===t+1;
    return `<div class="flag ${done?'ok':next?'warn':''}" style="margin:3px 0${done||next?'':';opacity:.55'}"><span>${done?'✓':next?'→':'·'}</span><span><b>${T.name}</b>${T.gain?` — ${T.gain}`:''}${next?`<br><span class="dim">Needs: ${needs(T)}</span>`:''}</span></div>`; }).join('')}</div>`;
}
function renderStationFacilityStats(built, cur, focusId, focusFn){ // E1.8: base bench reuses this panel with its own focus state
  focusId=focusId||state.stationFocus; focusFn=focusFn||'setStationFocus';
  const tabs=outpostSwitcherHTML(focusId); /* Phase 4c: every outpost, orbital and surface */
  const fs=cur.fs, def=cur.def, list=facilityModuleList(fs), pw=facilityPower(fs), pr=facilityProduction(def,fs), ops=stationOps(fs), rented=leaseTakes(def.id,pr);
  const mass=list.reduce((a,id)=>a+((stationModuleDef(id)||{}).stats||{}).mass||0,0);
  const crew=facilityCrew(fs), crewSlots=list.reduce((n,id)=>n+((stationModuleDef(id)?.stats?.crew)||0),0), syn=facilitySynergies(fs);
  const cell=(k,v,sub)=>`<div class="metric"><div class="k">${k}</div><div class="v">${v}</div>${sub?`<div class="dim" style="font-size:12px">${sub}</div>`:''}</div>`;
  const crewColor = crew.factor>=1?'var(--ok)':crew.factor>=0.7?'var(--warn)':'var(--bad)';
  const synHTML = syn.length
    ? `<div style="margin-top:8px"><div class="mission-tag">Synergies active</div>${syn.map(s=>{
        const bits=['income','fuel','rep','sci'].filter(k=>s[k]).map(k=>`+${Math.round(s[k]*100)}% ${k}`).join(' · ');
        return `<div class="flag ok" style="margin:3px 0">✦ ${s.label} — ${bits}</div>`; }).join('')}</div>`
    : `<div class="dim" style="font-size:12px;margin-top:8px">No synergies yet — pair a Lab or Greenhouse with a Habitat, keep power in surplus, or back a Depot with a Power Truss.</div>`;
  gearKeep(def.id);
  const crewNames=stationCrewIds(fs).map(id=>personById(id)?.name||id);
  const candidates=stationCrewCandidates();
  const crewHTML=ops.crewManaged
    ? `<div class="dim" style="font-size:12px;margin-top:8px">Station crew: ${crewNames.length?crewNames.join(', '):'none assigned'} · rotation ${stationRotationDue(fs)?'<span style="color:var(--warn)">due now</span>':`due in ${Math.max(0,ops.rotationDueAbs-absMonth())} mo`}</div>
       <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px">
         ${candidates.length&&crewNames.length<crewSlots?`<select class="btn ghost" style="font-size:11px" onchange="assignStationCrew('${def.id}',this.value);this.value=''" aria-label="Assign astronaut"><option value="">Assign astronaut…</option>${candidates.map(s=>`<option value="${s.id}">${esc(personById(s.id).name)}</option>`).join('')}</select>`:''}
         ${crewNames.map(id=>`<button class="btn ghost" style="font-size:11px" onclick="removeStationCrew('${def.id}','${id}')">Relieve ${esc(personById(id)?.name||id)}</button>`).join('')}
       </div>`
    : `<div class="dim" style="font-size:12px;margin-top:8px">Crew management is off — modules provide legacy crew capacity. Assign an astronaut to begin station rotations.</div>
       ${candidates.length?`<select class="btn ghost" style="font-size:11px;margin-top:5px" onchange="assignStationCrew('${def.id}',this.value);this.value=''" aria-label="Assign astronaut"><option value="">Assign astronaut…</option>${candidates.map(s=>`<option value="${s.id}">${esc(personById(s.id).name)}</option>`).join('')}</select>`:''}`;
  const contract=stationContractActive(fs), contractCost=resupplyContractCost(def.id);
  const contractHTML=`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px;font-size:12px"><span class="dim">Resupply contract</span><span>${contract?`active · ${Math.max(0,ops.resupplyContract.untilAbs-absMonth())} mo left`:'none'}</span></div>
    <div style="display:flex;gap:6px;margin-top:5px">${contract?`<button class="btn ghost" style="font-size:11px" onclick="cancelResupplyContract('${def.id}')">Cancel contract</button>`:`<button class="btn ghost" style="font-size:11px" onclick="signResupplyContract('${def.id}')" ${state.money>=contractCost?'':'disabled'}>Sign · ${fM(contractCost)} setup</button>`}</div>`;
  const dockHTML=def.body==='earth'?(()=>{
    const summary=stationVisitBerthSummary(def.id), crewPending=pendingStationVisit(def.id,'crew_rotation'), supplyPending=pendingStationVisit(def.id,'resupply');
    const crewCheck=canFlyStationVisit(def.id,'crew_rotation'), supplyCheck=canFlyStationVisit(def.id,'resupply');
    const pendingRow=(label,mission)=>mission?`<div class="flag warn" style="margin:4px 0">${label}: ${esc(mission.name)} · berth ${esc(mission.stationVisit.berthId.split(':').pop())} reserved <button class="btn ghost" style="font-size:10px;margin-left:5px" onclick="cancelStationVisitMission('${mission.id}')">Cancel</button></div>`:'';
    const visitors=ops.dockedVisitors.map(v=>`<div class="flag ok" style="margin:4px 0">● ${esc(v.actor.label)} remains at ${esc(v.berthId.split(':').pop())} · ${esc(rocketName(v.hullId)||'untracked')} <button class="btn ghost" style="font-size:10px;margin-left:5px" onclick="releaseStationVisitorToOrbit('${def.id}','${v.operationId}')">Release to orbit</button></div>`).join('');
    return `<div style="margin-top:10px"><div class="mission-tag">Visiting berths — ${summary.open} open / ${summary.total}</div>
      <div class="dim" style="font-size:12px;margin-top:4px">Temporary capsule and pod visits do not consume the station's ${facilityPortCap(fs,def)} permanent module ports. Each Docking Node adds two visiting berths.</div>
      ${pendingRow('Crew rotation',crewPending)}${pendingRow('Resupply',supplyPending)}${visitors}
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
        ${!crewPending?`<button class="btn ghost" style="font-size:11px" onclick="flyStationVisit('${def.id}','crew_rotation',false)" ${crewCheck.ok?'':`disabled title="${esc(crewCheck.why)}"`}>Fly crew rotation</button><button class="btn ghost" style="font-size:11px" onclick="flyStationVisit('${def.id}','crew_rotation',true)" ${crewCheck.ok?'':`disabled title="${esc(crewCheck.why)}"`}>Crew visit · remain</button>`:''}
        ${!supplyPending?`<button class="btn ghost" style="font-size:11px" onclick="flyStationVisit('${def.id}','resupply',false)" ${supplyCheck.ok?'':`disabled title="${esc(supplyCheck.why)}"`}>Fly resupply</button><button class="btn ghost" style="font-size:11px" onclick="flyStationVisit('${def.id}','resupply',true)" ${supplyCheck.ok?'':`disabled title="${esc(supplyCheck.why)}"`}>Resupply · remain</button>`:''}
      </div></div>`;
  })():'';
  return `${tabs}
    <div class="mission-tag">${def.name} — ${list.length} module${list.length>1?'s':''} / ${facilityPortCap(fs,def)} ports</div>
    <div class="metrics">
      ${cell('Mass', mass.toFixed(1)+' t')}
      ${cell('Crew', `<span style="color:${crewColor}">${crew.cap}/${crew.req||0}</span>`, crew.req>0?(crew.factor>=1?'fully crewed':`${Math.round(crew.factor*100)}% output — short ${crew.req-crew.cap} crew`):'no crew needed')}
      ${cell('Power', (pw.net>=0?'+':'')+pw.net+' kW', pw.gen+' gen − '+pw.draw+' draw')}
      ${cell('Income', '+'+fM(pr.income)+'/mo')}
      ${cell('Science', '+'+Math.max(0,pr.sci-rented.sci).toFixed(1)+'/mo', rented.sci>.05?`${rented.sci.toFixed(1)} more goes to tenants`:'')}
      ${cell('Resupply', fM(resupplyCostFull(def.id)/FAC_SUPPLY_MONTHS)+'/mo', `${fM(resupplyCostFull(def.id))} a full ${FAC_SUPPLY_MONTHS}-mo load${facilityGreenhouses(fs)?' · '+facilityGreenhouses(fs)+' greenhouse':''}`)}
      ${cell('Running cost', fM(facilityOpex(def.id))+'/mo', pr.income>=facilityOpex(def.id)?'income covers it':`${fM(facilityOpex(def.id)-pr.income)}/mo short`)}
    </div>
    ${stationHealthHTML(def,fs)}${supplyLineHTML(def,fs)}${manifestHTML(def.id)}    ${pw.net<0?`<div class="flag warn">△ Power-starved — production running at 60%. Dock a Solar Power Truss.</div>`:''}
    ${crew.req>crew.cap?`<div class="flag warn">△ Under-crewed (${crew.cap}/${crew.req}) — output at ${Math.round(crew.factor*100)}%. Dock a Habitat (each adds 3 crew).</div>`:''}
    ${list.length>=facilityPortCap(fs,def)?`<div class="flag warn">△ All ${facilityPortCap(fs,def)} ports occupied — a Docking Node adds 3 more.</div>`:''}
    ${mothballHTML(def)}${baseTierLadderHTML(def,fs)}${synHTML}${crewHTML}${contractHTML}${dockHTML}`;
}
// Radial station renderer: the save model remains an ordered module list, but the bench now
// lays modules out across a docking grid instead of flattening them into a left/right chain.
// SVG counterpart to the habitat's retractable 3D wings.  Split leaves preserve a visible
// centre passage through the top/bottom docking axis rather than painting a solid panel over it.
function stationHabSolarWingsSVG(x,y,L,hd,scale){
  const panelH=Math.max(5,8*scale), arraySpan=L*1.6, wingW=arraySpan*.30;
  let s='<g class="station-habitat-solar-wings">';
  for(const sy of [-1,1]){
    const hingeY=y+sy*hd*.62, panelY=y+sy*(hd+20*scale), top=panelY-panelH/2;
    for(const leafSide of [-1,1]){
      const hingeX=x+leafSide*arraySpan*.20, cx=x+leafSide*(arraySpan*.20+wingW/2), left=cx-wingW/2;
      s+=`<g class="assembly-solar-wing" data-retraction-axis="x"><circle cx="${hingeX}" cy="${hingeY}" r="${Math.max(1,1.25*scale)}" fill="#c5d1d8"/><path d="M ${hingeX} ${hingeY} L ${cx} ${panelY}" fill="none" stroke="#aebdc6" stroke-width="${Math.max(.55,.75*scale)}"/><rect x="${left}" y="${top}" width="${wingW}" height="${panelH}" rx="${Math.max(1,1.2*scale)}" fill="#173b61" stroke="#80aed0" stroke-width="${Math.max(.5,.7*scale)}"/>`;
      for(let c=1;c<4;c++) s+=`<path d="M ${left+wingW*c/4} ${top+.5*scale} V ${top+panelH-.5*scale}" stroke="#4d82aa" stroke-width="${Math.max(.3,.45*scale)}"/>`;
      s+='</g>';
    }
  }
  return s+'</g>';
}
function stationModuleSVG(id,d,x,y,scale){
  const L=Math.max(92,(d.len||150)*0.48)*scale, hd=Math.max(18,(d.dia||80)*0.30)*scale, c=d.color||'#b8c0c7';
  const stroke='#81909b', dark='#0a1520', glow=`filter="url(#stnGlow)"`;
  const hull=`<rect x="${-L/2}" y="${-hd}" width="${L}" height="${hd*2}" rx="${Math.min(14,hd*.28)}" fill="url(#g-${id})" stroke="${stroke}" stroke-width="1.5"/>`;
  let g=`<g transform="translate(${x} ${y})">`;
  if(id==='power_truss'){
    g+=`<g ${glow}><path d="M ${-L/2} 0 H ${L/2}" stroke="#bac6d0" stroke-width="6"/><path d="M ${-L/2} -9 L ${L/2} 9 M ${-L/2} 9 L ${L/2} -9" stroke="#e8b64c" stroke-width="1.5"/>`;
    for(const sy of [-1,1]){
      const py=sy*(hd+34*scale), ph=18*scale, arraySpan=L*1.6, wingW=arraySpan*.30, top=py-(sy<0?ph:0);
      for(const leafSide of [-1,1]){
        const hinge=leafSide*arraySpan*.20, cx=leafSide*(arraySpan*.20+wingW/2), left=cx-wingW/2;
        // The centre aisle is intentionally open: it is the top/bottom docking approach,
        // not a decorative gap.  Match the independently retractable Three.js leaves.
        g+=`<g class="assembly-solar-wing" data-retraction-axis="x"><circle cx="${hinge}" cy="${sy*4}" r="${Math.max(1.2,1.6*scale)}" fill="#c5d1d8"/><path d="M ${hinge} ${sy*4} L ${cx} ${py}" fill="none" stroke="#b6c5cf" stroke-width="${Math.max(.7,scale)}"/><rect x="${left}" y="${top}" width="${wingW}" height="${ph}" rx="1.5" fill="#132d4a" stroke="#78b9e8" stroke-width="${Math.max(.55,.8*scale)}"/>`;
        for(let i=1;i<4;i++) g+=`<path d="M ${left+wingW*i/4} ${top+.5} V ${top+ph-.5}" stroke="#3b6790" stroke-width=".55"/>`;
        g+=`</g>`;
      }
    }
    g+=`</g>`;
  } else if(id==='node_hub'){
    const r=Math.max(28,hd*1.25); g+=`<g ${glow}><circle r="${r}" fill="url(#g-node_hub)" stroke="${stroke}" stroke-width="2"/><circle r="${r*.55}" fill="none" stroke="#d3dbe2" stroke-opacity=".45"/>`;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) g+=`<g transform="translate(${dx*r} ${dy*r}) rotate(${dx?90:0})"><rect x="-8" y="-14" width="16" height="28" rx="3" fill="#778793" stroke="#c4d0d8"/><circle cy="-7" r="3" fill="#263743"/><circle cy="7" r="3" fill="#263743"/></g>`; g+=`</g>`;
  } else if(id==='depot_mod'){
    g+=`<g ${glow}>${hull}<ellipse rx="${L*.26}" ry="${hd*.72}" fill="none" stroke="#2d714a" stroke-width="3"/><ellipse rx="${L*.17}" ry="${hd*.52}" fill="none" stroke="#8bd69b" stroke-width="1.3"/><path d="M ${-L*.38} 0 H ${L*.38} M 0 ${-hd*.7} V ${hd*.7}" stroke="#69bd82" stroke-width="1.2"/><circle cx="${L*.4}" r="5" fill="#f0c66a"/><path d="M ${L*.4} 6 v 18 h 18" stroke="#8bd69b" fill="none" stroke-width="2"/></g>`;
  } else if(id==='greenhouse'){
    g+=`<g ${glow}><path d="M ${-L/2} ${hd} V ${-hd*.25} Q 0 ${-hd*1.35} ${L/2} ${-hd*.25} V ${hd} Z" fill="#173a27" fill-opacity=".85" stroke="#8fd27a" stroke-width="1.6"/>`;
    for(let i=-2;i<=2;i++) g+=`<path d="M ${i*L*.15} ${hd*.88} V ${-hd*.18} Q ${i*L*.15} ${-hd*.78} ${i*L*.15} ${-hd*.18}" stroke="#5ba967" stroke-width="1"/><path d="M ${i*L*.15-9} ${hd*.82} q 5 -9 10 0 q -5 7 -10 0 M ${i*L*.15-8} ${hd*.55} q 5 -9 10 0 q -5 7 -10 0" fill="#8ed477"/>`; g+=`<path d="M ${-L*.42} ${hd*.55} H ${L*.42} M ${-L*.42} ${hd*.78} H ${L*.42}" stroke="#c3e98f" stroke-width="1" opacity=".7"/></g>`;
  } else if(id==='lab_mod'){
    g+=`<g ${glow}>${hull}<rect x="${-L*.32}" y="${-hd*.72}" width="${L*.64}" height="${hd*1.44}" rx="4" fill="#183c59" stroke="#8bd3f4"/><path d="M ${-L*.25} ${-hd*.58} H ${L*.25} M ${-L*.25} 0 H ${L*.25} M ${-L*.25} ${hd*.58} H ${L*.25}" stroke="#65b9df"/>`; for(let i=-2;i<=2;i++) g+=`<circle cx="${i*L*.11}" cy="${-hd*.25}" r="3" fill="#d7f2ff"/><circle cx="${i*L*.11}" cy="${hd*.3}" r="3" fill="#f0c66a"/>`; g+=`<path d="M ${-L*.42} ${-hd*.84} h ${L*.84}" stroke="#f2cf72" stroke-width="2"/><circle cx="${L*.38}" cy="${-hd*1.15}" r="7" fill="#bce9ff" stroke="#6aa6c7"/></g>`;
  } else {
    g+=`<g ${glow}>${hull}<path d="M ${-L*.38} ${-hd} V ${hd} M ${-L*.12} ${-hd} V ${hd} M ${L*.14} ${-hd} V ${hd}" stroke="#ffffff" stroke-opacity=".3"/>`;
    for(let i=-2;i<=2;i++) g+=`<circle cx="${i*L*.13}" cy="${-hd*.25}" r="${Math.max(2,3*scale)}" fill="#d7f2ff" stroke="#587789"/>`;
    g+=`<path d="M ${-L*.38} ${hd*.55} H ${L*.38}" stroke="#f0c66a" stroke-width="2"/><path d="M ${-L*.2} ${-hd*.65} H ${L*.2}" stroke="#dbe4ea" stroke-width="1"/></g>`;
  }
  // Common small-scale orbital hardware: CBM rings, handrails, cable runs, antenna booms,
  // radiator fins and external equipment boxes keep the silhouettes from reading as flat cans.
  g+=`<path d="M ${-L*.36} ${-hd*.72} H ${L*.36} M ${-L*.36} ${hd*.72} H ${L*.36}" stroke="#f1c95f" stroke-width="1.4" stroke-dasharray="5 3"/><path d="M ${-L*.22} ${-hd*.98} V ${-hd*.72} M ${L*.22} ${hd*.98} V ${hd*.72}" stroke="#d9e3e9" stroke-width="1"/><rect x="${-L*.28}" y="${hd*.72}" width="${L*.14}" height="${hd*.22}" rx="2" fill="#354955" stroke="#b0c0c9"/><rect x="${L*.12}" y="${-hd*.94}" width="${L*.16}" height="${hd*.2}" rx="2" fill="#354955" stroke="#b0c0c9"/><path d="M ${L*.28} ${-hd} q ${L*.14} -${hd*.8} ${L*.28} -${hd*1.12}" fill="none" stroke="#b9c8d2" stroke-width="1"/><circle cx="${L*.56}" cy="-${hd*1.12}" r="3" fill="#f0c66a"/><path d="M ${-L*.5} ${hd*1.05} h ${L*.18} l 5 6 h ${L*.22}" fill="none" stroke="#9eb1bc" stroke-width="1"/><circle cx="${L/2+8}" r="6" fill="#293b47" stroke="#b9c8d2"/><circle cx="${-L/2-8}" r="6" fill="#293b47" stroke="#b9c8d2"/><circle cx="${L/2+8}" r="3" fill="#dce8ef" opacity=".7"/><circle cx="${-L/2-8}" r="3" fill="#dce8ef" opacity=".7"/><text y="${hd+18}" fill="#c1cfda" font-size="10" font-family="ui-monospace,monospace" text-anchor="middle" letter-spacing="1">${esc(d.short||id)}</text></g>`;
  return g;
}
function renderStationStackSVG(W,H,cur,interactive){
  const list=facilityModuleList(cur.fs), cell=164, slots=list.map((id,i)=>STATION_LAYOUT_SLOTS[i]||[i%5-2,Math.floor(i/5)+1]);
  const minX=Math.min(...slots.map(p=>p[0]))-1,maxX=Math.max(...slots.map(p=>p[0]))+1,minY=Math.min(...slots.map(p=>p[1]))-1,maxY=Math.max(...slots.map(p=>p[1]))+1;
  const scale=Math.min(1.25,(W-28)/((maxX-minX)*cell),(H-28)/((maxY-minY)*cell));
  const ox=W/2-(minX+maxX)*cell*scale/2, oy=H/2-(minY+maxY)*cell*scale/2;
  const viewBox=interactive?stationViewBox(W,H,stationZoom):`0 0 ${W} ${H}`;
  let s=`<svg id="${interactive?'stationSvg':''}" data-bw="${W}" data-bh="${H}" data-zoom="${interactive?stationZoom:1}" viewBox="${viewBox}" width="${W}" height="${H}" style="max-width:100%;height:auto;background:var(--bg);border-radius:8px 8px 0 0;cursor:${interactive?'grab':'default'};touch-action:none"><defs><filter id="stnGlow"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><pattern id="stnGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#6a9ab8" stroke-opacity=".08"/></pattern>${STATION_MODULES.map(d=>`<linearGradient id="g-${d.id}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${d.color}" stop-opacity=".95"/><stop offset=".48" stop-color="${d.color}"/><stop offset="1" stop-color="#293743"/></linearGradient>`).join('')}</defs><rect x="${-W*2}" y="${-H*2}" width="${W*5}" height="${H*5}" fill="#060d16"/><rect width="100%" height="100%" fill="url(#stnGrid)"/><text x="14" y="20" fill="#9bb6c8" font-size="10" font-family="ui-monospace,monospace" letter-spacing="1.5">ORBITAL ASSEMBLY PLAN · RADIAL DOCKING GRID</text>`;
  const pts=slots.map(([gx,gy])=>[ox+gx*cell*scale,oy+gy*cell*scale]);
  for(let i=1;i<pts.length;i++){ const parent=i<=4?0:Math.max(0,Math.floor((i-1)/4)); const [x1,y1]=pts[parent],[x2,y2]=pts[i]; s+=`<path d="M ${x1} ${y1} L ${x2} ${y2}" stroke="#6e8999" stroke-opacity=".5" stroke-width="3" stroke-dasharray="5 4"/><circle cx="${x2}" cy="${y2}" r="4" fill="#d4b35e"/>`; }
  list.forEach((id,i)=>{ const d=stationModuleDef(id)||stationModuleDef('can_std'),[x,y]=pts[i];
    if(id==='can_std') s+=stationHabSolarWingsSVG(x,y,Math.max(92,(d.len||150)*.48)*scale,Math.max(18,(d.dia||80)*.30)*scale,scale);
    s+=stationModuleSVG(id,d,x,y,scale);
  });
  s+=`<text x="${W-14}" y="${H-12}" fill="#718898" font-size="9" font-family="ui-monospace,monospace" text-anchor="end">${list.length} MODULE${list.length===1?'':'S'} · ${facilityPortCap(cur.fs,cur.def)} BERTHS</text></svg>`;
  return s;
}
// Palette of dockable modules with cost/gates
function renderStationPalette(cur){
  const surface = cur && cur.def && cur.def.body!=='earth';
  const ORBITAL_ONLY=['node_hub']; // radial berth-sphere is an orbital-assembly concept — no place on a surface base
  // E1.8 C: orbital bench shows all non-surface modules; surface bench shows surface modules plus the
  // shared ones (Habitat, Lab, Power Truss, Depot, Greenhouse) minus the orbital-only structure.
  const cards=STATION_MODULES.filter(md=> surface ? !ORBITAL_ONLY.includes(md.id) : !md.surface)
    .map(md=>stationModuleCard(md, cur, true)).join('');
  return `<div class="station-palette" style="margin-top:10px"><div class="cc-panel-h" style="margin-bottom:6px">⬡ Modules — dock to grow ${cur.def.name}</div>
    ${modShelfHTML(cur,true)}<div class="cc-panel-h" style="margin-bottom:6px">Ready-made</div><div style="display:flex;gap:10px;flex-wrap:wrap">${cards}</div></div>`;
}
function assemblyPaletteHTML(sceneId, view){
  if(!view.isDraft) return renderStationPalette(view.cur);
  if(sceneId==='station'){
    const fs=stationDraftFs(), cur={def:facilityById('leo_station')||FACILITY_DEFS[0],fs};
    const cards=STATION_MODULES.map(md=>stationModuleCard(md,cur,false)).join('');
    return `<div class="station-palette"><div class="cc-panel-h">⬡ Blueprint modules — orbital station</div>
      <div style="display:flex;gap:6px;margin:8px 0 4px"><button class="btn ghost" style="font-size:12px" onclick="draftRemove()">↶ Remove last</button><button class="btn ghost" style="font-size:12px" onclick="draftClear()">✕ Clear blueprint</button></div>
      <div style="margin-top:8px">${modShelfHTML(cur,false)}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${cards}</div></div>`;
  }
  const body=baseDraftBody(), def=facilityById(BASE_DRAFT_FACID[body]), fs=baseDraftFs(body), cur={def,fs};
  const tabs=`<button class="btn ${body==='moon'?'launch':'ghost'}" style="font-size:12px" onclick="setBaseDraftBody('moon')">◆ Luna</button><button class="btn ${body==='mars'?'launch':'ghost'}" style="font-size:12px" onclick="setBaseDraftBody('mars')">★ Mars</button>`;
  const cards=STATION_MODULES.filter(md=>md.id!=='node_hub').map(md=>stationModuleCard(md,cur,false)).join('');
  return `<div class="station-palette"><div class="cc-panel-h">⛰ Blueprint modules — ${esc(def.name)}</div>
    <div style="display:flex;gap:6px;margin:8px 0">${tabs}</div>
    <div style="display:flex;gap:6px;margin:0 0 4px"><button class="btn ghost" style="font-size:12px" onclick="draftRemove()">↶ Remove last</button><button class="btn ghost" style="font-size:12px" onclick="draftClear()">✕ Clear blueprint</button></div>
    <div style="margin-top:8px">${modShelfHTML(cur,false)}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${cards}</div></div>`;
}
function renderAssemblyPalette(sceneId, view){
  const scene=sceneDef(sceneId), a=scene&&scene.assembly;
  if(!a) return;
  const expanded=sceneId==='station'?stationExpanded:baseExpanded;
  const slot=$('assemblyPaletteSlot'), home=$(a.paletteHomeId), target=expanded?home:slot;
  if(slot){ slot.classList.toggle('hidden',expanded); slot.setAttribute('aria-hidden',String(expanded)); }
  if(home) home.classList.toggle('hidden',!expanded);
  setHTML(target,assemblyPaletteHTML(sceneId,view));
}
/* ---------- E1.8 slices A/B: Base Bench — surface-base sibling of the Station Bench ----------
   Lunar/Mars bases are full FACILITY_DEFS already running the complete station machinery
   (moduleList, power, crew, synergies, facilityProduction) — the Station Bench was merely
   hardwired to orbital facilities. This tab gives surface bases a ground-line layout: modules
   side by side on the regolith, joined by pressurized corridors, under a body-tinted sky.
   Module art, spec cards, docking, and the stats panel are all reused verbatim from the
   station bench — only the scene composition differs. Surface-specific modules are slice C
   (#112, follow-up); until then surface bases build from the shared pool, exactly as they
   already did via the facility modal. */
let baseExpanded=false;
let basePanX=0, basePanY=0, baseZoom=1;
function baseViewBox(W,H,zoom){
  const vw=W/zoom, vh=H/zoom;
  return `${basePanX+(W-vw)/2} ${basePanY+(H-vh)/2} ${vw} ${vh}`;
}
function setBaseZoom(z){ baseZoom=clampA(z,0.5,3); renderBase(); }
function zoomBase(f){ if(assembly3dIsScene('base')) zoomAssembly3D(f); else setBaseZoom(baseZoom*f); }
function resetBaseView(){ basePanX=0; basePanY=0; baseZoom=1; if(assembly3dIsScene('base')) resetAssembly3DView('base'); else renderBase(); }
function toggleBaseExpand(){ baseExpanded=!baseExpanded; placeSceneContextualSlots(); renderCCLeft(); renderBase(); }
function setBaseFocus(id){ state.baseFocus=id; renderBase(); refreshBasePopout(); }
function baseCurrentView(){
  const built=Object.keys(state.facilities||{}).map(id=>({def:facilityById(id), fs:state.facilities[id]})).filter(x=>x.def&&facilityBuilt(x.def.id)&&x.def.body!=='earth');
  if(!built.length) return {built:null, cur:null, isDraft:true};
  if(!state.baseFocus || !built.some(b=>b.def.id===state.baseFocus)) state.baseFocus=built[0].def.id;
  return {built, cur:built.find(b=>b.def.id===state.baseFocus)};
}
/* ---------- E1.8 slice D: Base Bench blueprint drawing board ----------
   Parity with the Station Bench's pre-facility draft mode ("dreaming is free"). One blueprint per
   surface body (Luna/Mars — a lunar outpost and a Mars settlement are different designs, unlike the
   Station Bench where only one orbital facility type exists), toggled in-view, carried in
   state.baseDraftByBody until each body's founding mission is flown. Reuses stationModuleCard,
   renderStationPalette (already body-filtered since slice C), and renderBaseSurfaceSVG verbatim —
   only the draft plumbing (add/remove/clear/cost/stats) is new, and even that is thin: draftAdd/
   draftRemove/draftClear now dispatch on state.tab so stationModuleCard's hardcoded onclick names
   need no changes at all. */
// C8: extended beyond {moon,mars}. Derived from FACILITY_DEFS rather than re-listing ids, so a future
// surface body only needs its FACILITY_DEFS entry — this map and baseDraftBody() below follow it.
const BASE_DRAFT_FACID=Object.fromEntries(FACILITY_DEFS.filter(d=>d.body!=='earth').map(d=>[d.body,d.id]));
const BASE_DRAFT_BODIES=Object.keys(BASE_DRAFT_FACID);
function baseDraftFs(body){
  state.baseDraftByBody=state.baseDraftByBody||{};
  const cur=state.baseDraftByBody[body];
  state.baseDraftByBody[body]=(cur&&cur.length)?cur:['can_std'];
  return {moduleList:state.baseDraftByBody[body]};
}
function baseDraftBody(){ return BASE_DRAFT_BODIES.includes(state.baseDraftBody)?state.baseDraftBody:'moon'; } // default Luna; C8: any surface facility body is valid
function setBaseDraftBody(body){ state.baseDraftBody=BASE_DRAFT_BODIES.includes(body)?body:'moon'; render(); }
function draftAddBase(modId){
  const body=baseDraftBody(), def=facilityById(BASE_DRAFT_FACID[body]), fs=baseDraftFs(body);
  fs.moduleList.push(modId); state.baseDraftByBody[body]=fs.moduleList; render();
}
function draftRemoveBase(){
  const body=baseDraftBody(), fs=baseDraftFs(body);
  if(fs.moduleList.length>1) fs.moduleList.pop(); state.baseDraftByBody[body]=fs.moduleList; render();
}
function draftClearBase(){ const body=baseDraftBody(); state.baseDraftByBody=state.baseDraftByBody||{}; state.baseDraftByBody[body]=['can_std']; render(); }
function baseDraftCostAt(body){
  const def=facilityById(BASE_DRAFT_FACID[body]); if(!def) return 0;
  const fs={moduleList:[]}; let cost=0;
  baseDraftFs(body).moduleList.forEach((id,i)=>{ const md=stationModuleDef(id); if(!md) return;
    if(i===0){ fs.moduleList.push(id); return; } // the core comes with founding the facility
    cost+=stationModuleCost(def, fs, md); fs.moduleList.push(id); });
  return round2(cost);
}
function baseDraftStatsHTML(){
  const body=baseDraftBody(), def=facilityById(BASE_DRAFT_FACID[body]), fs=baseDraftFs(body), list=fs.moduleList;
  const m=MISSIONS.find(x=>x.id===def.reqMission), flown=!!state.completed[def.reqMission];
  const pw=facilityPower(fs), crew=facilityCrew(fs);
  const mass=list.reduce((a,id)=>a+(((stationModuleDef(id)||{}).stats||{}).mass||0),0);
  const gated=[...new Set(list.filter(id=>{ const md=stationModuleDef(id); return md&&md.reqResearch&&!state.research[md.reqResearch]; })
    .map(id=>((RESEARCH.find(r=>r.id===stationModuleDef(id).reqResearch)||{}).name)||''))].filter(Boolean);
  const cell=(k,v,sub)=>`<div class="metric"><div class="k">${k}</div><div class="v">${v}</div>${sub?`<div class="dim" style="font-size:12px">${sub}</div>`:''}</div>`;
  return `<div class="mission-tag">Blueprint — ${def.name} drawing board</div>
      <p class="muted" style="font-size:12px;margin:4px 0 10px">${flown
        ? `Design freely, then found the real thing from the <b>Solar System map</b> and build it out module by module at these prices.`
        : `Design freely now — found the real thing once <b>${m?m.name:def.reqMission}</b> is flown.`}</p>
      <div class="metrics">
        ${cell('Modules', list.length+' — unlimited on the surface')}
        ${cell('Mass', mass.toFixed(1)+' t')}
        ${cell('Power', (pw.net>=0?'+':'')+pw.net+' kW', pw.gen+' gen − '+pw.draw+' draw')}
        ${cell('Crew', crew.cap+' berths'+(crew.req?' / '+crew.req+' needed':''))}
        ${cell('Build-out cost', fM(baseDraftCostAt(body)), 'beyond the founding cost')}
      </div>
      ${pw.net<0?`<div class="flag warn">△ Power-negative — this design would run at 60% output. Add a Surface Reactor or Power Truss.</div>`:''}
      ${crew.req>crew.cap?`<div class="flag warn">△ Under-crewed — ${crew.req} crew needed, ${crew.cap} berths. Output would degrade.</div>`:''}
      ${gated.length?`<div class="flag warn">🔒 Blueprint uses research you don't have yet: ${gated.join(', ')}.</div>`:''}`;
}
function renderBaseDraft(){
  const c=$('baseCanvas'), st=$('baseStats');
  const body=baseDraftBody(), def=facilityById(BASE_DRAFT_FACID[body]), fs=baseDraftFs(body);
  const cur={def, fs};
  const use3d=startAssembly3D('base',cur);
  if(c){
    c.style.display=use3d?'none':'block';
    if(!use3d) c.innerHTML=renderBaseSurfaceSVG(720,280,cur,true);
  }
  if(!use3d) wireBasePan(c);
  const zl=$('baseZoomLabel'); if(zl) zl.textContent=Math.round(baseZoom*100)+'%';
  if(st) st.innerHTML=outpostSwitcherHTML(null)+baseDraftStatsHTML(); /* Phase 4c */
  renderAssemblyPalette('base',{isDraft:true,cur});
}
// Body palettes: sky gradient stops + regolith tones. Luna: airless black over gray dust;
// Mars: butterscotch daylight over rust.
const BASE_BODY_LOOK={
  moon:{skyTop:'#03060b', skyBot:'#0a0f16', ground:'#3c4045', groundDark:'#26292d', label:'LUNA', stars:true},
  mars:{skyTop:'#8a5a35', skyBot:'#c98a52', ground:'#7a3f24', groundDark:'#5a2e19', label:'MARS', stars:false},
};
// SVG fallback counterpart to assembly3dSurfaceSolarWings().  These wings sit behind the
// habitat, with a roof-rooted boom and visible diagonal stays, so the initial one-module base
// reads as a viable outpost rather than a can beside some decorative panels.
function baseSolarWingsSVG(x,y,L,hd,scale){
  const panelH=Math.max(5,8*scale), panelY=y-hd*1.78, arraySpan=L*1.6, wingW=arraySpan*.30;
  let s=`<g class="surface-solar-wings">`;
  for(const side of [-1,1]){
    const hinge=x+side*arraySpan*.20, cx=x+side*(arraySpan*.20+wingW/2), left=cx-wingW/2, top=panelY-panelH/2;
    // Two stays land on the hull shoulder; they remain visible below the very thin array.
    s+=`<g class="assembly-solar-wing" data-retraction-axis="x"><circle cx="${hinge}" cy="${y-hd*.92}" r="${Math.max(1,1.3*scale)}" fill="#c5d1d8"/><path d="M ${hinge} ${y-hd*.92} L ${cx} ${panelY+panelH/2} M ${x+side*L*.40} ${y-hd*.70} L ${cx+side*wingW*.32} ${panelY+panelH/2}" fill="none" stroke="#aebdc6" stroke-width="${Math.max(.65,.85*scale)}"/>`;
    s+=`<rect x="${left}" y="${top}" width="${wingW}" height="${panelH}" rx="${Math.max(1,1.5*scale)}" fill="#173b61" stroke="#80aed0" stroke-width="${Math.max(.65,.9*scale)}"/>`;
    for(let c=1;c<4;c++) s+=`<path d="M ${left+wingW*c/4} ${top+.7*scale} V ${top+panelH-.7*scale}" stroke="#4d82aa" stroke-width="${Math.max(.4,.55*scale)}"/>`;
    s+=`<path d="M ${left+1*scale} ${panelY} H ${left+wingW-1*scale}" stroke="#a6d4ee" stroke-opacity=".75" stroke-width="${Math.max(.35,.5*scale)}"/></g>`;
  }
  return s+'</g>';
}
function renderBaseSurfaceSVG(W,H,cur,interactive){
  const list=facilityModuleList(cur.fs);
  const look=BASE_BODY_LOOK[cur.def.body]||BASE_BODY_LOOK.moon;
  const cell=164, groundY=H*0.72;
  const totalW=list.length*cell;
  const scale=Math.min(1.1,(W-40)/Math.max(totalW,cell));
  const ox=W/2-totalW*scale/2+cell*scale/2;
  const viewBox=interactive?baseViewBox(W,H,baseZoom):`0 0 ${W} ${H}`;
  let stars='';
  if(look.stars){ let sr=9973; const rnd=()=>((sr=(sr*1103515245+12345)&0x7fffffff)/0x7fffffff);
    for(let i=0;i<40;i++){ stars+=`<circle cx="${(rnd()*W).toFixed(1)}" cy="${(rnd()*groundY*0.9).toFixed(1)}" r="${(0.5+rnd()*0.9).toFixed(2)}" fill="#cfe0ee" opacity="${(0.3+rnd()*0.6).toFixed(2)}"/>`; } }
  let s=`<svg id="${interactive?'baseSvg':''}" data-bw="${W}" data-bh="${H}" data-zoom="${interactive?baseZoom:1}" viewBox="${viewBox}" width="${W}" height="${H}" style="max-width:100%;height:auto;border-radius:8px 8px 0 0;cursor:${interactive?'grab':'default'};touch-action:none">`
    +`<defs><linearGradient id="baseSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${look.skyTop}"/><stop offset="1" stop-color="${look.skyBot}"/></linearGradient>`
    +`<linearGradient id="baseGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${look.ground}"/><stop offset="1" stop-color="${look.groundDark}"/></linearGradient>`
    +`<filter id="stnGlowB"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    +modShelf().map(d=>`<linearGradient id="g-${d.id}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${d.color}" stop-opacity=".95"/><stop offset=".48" stop-color="${d.color}"/><stop offset="1" stop-color="#293743"/></linearGradient>`).join('')
    +`</defs>`
    +`<rect x="${-W*2}" y="${-H*2}" width="${W*5}" height="${H*5}" fill="url(#baseSky)"/>`
    +stars
    +`<rect x="${-W*2}" y="${groundY}" width="${W*5}" height="${H*3}" fill="url(#baseGround)"/>`
    +`<line x1="${-W*2}" x2="${W*3}" y1="${groundY}" y2="${groundY}" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>`
    +`<text x="14" y="20" fill="${look.stars?'#9bb6c8':'#3d2413'}" font-size="10" font-family="ui-monospace,monospace" letter-spacing="1.5">SURFACE BASE PLAN · ${look.label}</text>`;
  // modules sit ON the ground line, side by side; corridors join adjacent hull edges
  const modY=groundY, halfGap=cell*scale*0.5;
  const xs=list.map((_,i)=>ox+i*cell*scale);
  for(let i=1;i<xs.length;i++){ // pressurized corridor: short tube at ground level between neighbors
    const x1=xs[i-1]+halfGap*0.62, x2=xs[i]-halfGap*0.62, cy=modY-10*scale;
    s+=`<rect x="${x1}" y="${cy-6*scale}" width="${x2-x1}" height="${12*scale}" rx="${5*scale}" fill="#5b6b78" stroke="#81909b" stroke-width="1"/>`;
  }
  list.forEach((id,i)=>{
    const d=stationModuleDef(id)||stationModuleDef('can_std');
    const hd=Math.max(18,(d.dia||80)*0.30)*scale; // stationModuleSVG draws hull centered at (x,y) with half-height hd
    if(id==='can_std') s+=baseSolarWingsSVG(xs[i],modY-hd,Math.max(92,(d.len||150)*0.48)*scale,hd,scale);
    s+=`<g>${stationModuleSVG(id,d,xs[i],modY-hd,scale).split('url(#stnGlow)').join('url(#stnGlowB)')}</g>`;
    // landing pad shadow under each module grounds it visually
    s+=`<ellipse cx="${xs[i]}" cy="${modY+3*scale}" rx="${52*scale}" ry="${6*scale}" fill="#000" opacity="0.28"/>`;
  });
  s+=`<text x="${W-14}" y="${H-12}" fill="${look.stars?'#718898':'#3d2413'}" font-size="9" font-family="ui-monospace,monospace" text-anchor="end">${list.length} MODULE${list.length===1?'':'S'} · SURFACE GRID</text></svg>`;
  return s;
}
function wireBasePan(el){
  if(!el || el._basePanWired) return;
  el._basePanWired=true;
  let dragging=false,lastX=0,lastY=0;
  el.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#baseSvg')) return;
    dragging=true; lastX=e.clientX; lastY=e.clientY; el.setPointerCapture?.(e.pointerId);
    const svg=$('baseSvg'); if(svg) svg.style.cursor='grabbing';
  });
  el.addEventListener('pointermove',e=>{
    if(!dragging) return;
    const svg=$('baseSvg'); const z=Number(svg?.dataset.zoom||1);
    basePanX-=(e.clientX-lastX)/z; basePanY-=(e.clientY-lastY)/z; lastX=e.clientX; lastY=e.clientY;
    if(svg) svg.setAttribute('viewBox',baseViewBox(Number(svg.dataset.bw),Number(svg.dataset.bh),z));
  });
  const end=()=>{ dragging=false; const svg=$('baseSvg'); if(svg) svg.style.cursor='grab'; };
  el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end);
}
// (E1.8 D: the old empty-state baseLockedHTML() is superseded by renderBaseDraft() — the drawing
// board itself now carries the per-body founding-gate messaging, in baseDraftStatsHTML().)

function renderBase(){
  const bv=$('baseView'); if(!bv) return;
  bv.classList.toggle('expanded', baseExpanded);
  const eb=$('baseExpandBtn'); if(eb) eb.textContent = baseExpanded ? '⛶ Exit full screen' : '⛶ Expand';
  const c=$('baseCanvas'), st=$('baseStats');
  const v=baseCurrentView();
  if(v.isDraft){ renderBaseDraft(); return; } // E1.8 D: pre-facility free blueprint drawing board
  const use3d=startAssembly3D('base',v.cur);
  if(c){ c.style.display=use3d?'none':'block'; if(!use3d)c.innerHTML=renderBaseSurfaceSVG(720,300,v.cur,true); }
  const zl=$('baseZoomLabel'); if(zl) zl.textContent=Math.round(baseZoom*100)+'%';
  if(!use3d) wireBasePan(c);
  // stats panel: the station one is already facility-generic; only the focus-tab handler differs
  if(st) st.innerHTML=renderStationFacilityStats(v.built, v.cur, state.baseFocus, 'setBaseFocus');
  renderAssemblyPalette('base',v);
}
// One rich module spec card. mode: live docking (real facility) when addable=true; blueprint otherwise.
function stationModuleCard(md, cur, addable){
  const st=md.stats||{};
  const netPower=(cur&&cur.def?stationFacts({moduleList:[md.id]},cur.def.body).gen:st.powerGenKw||0)-(st.powerDrawKw||0); // as much sun as falls there
  // production line, in the same currency the stats panel uses
  const prod=md.prod||{};
  const prodBits=[];
  if(prod.income) prodBits.push(`<span style="color:var(--ok)">+${fM(prod.income)}/mo</span>`);
  if(prod.sci)    prodBits.push(`<span style="color:#5aa9e0">+${prod.sci} sci</span>`);
  if(prod.fuel)   prodBits.push(`<span style="color:#67c587">+${prod.fuel} t fuel</span>`);
  if(prod.rep)    prodBits.push(`<span style="color:#c9b06b">+${prod.rep} rep</span>`);
  const specRow=(k,v,color)=>`<div style="display:flex;justify-content:space-between;gap:8px;font-family:var(--mono);font-size:11px;padding:1px 0"><span class="dim">${k}</span><span style="color:${color||'var(--ink)'}">${v}</span></div>`;
  // live context vs THIS station (only when docking to a real facility)
  let context='';
  if(cur && cur.fs){
    const fs=cur.fs, pwNow=facilityPower(fs), crewNow=facilityCrew(fs);
    const pwAfter=pwNow.net+netPower;
    const bits=[];
    if(netPower<0){ bits.push(pwAfter<0
      ? `<span style="color:var(--warn)">⚡ would draw the station to ${pwAfter.toFixed(1)} kW — starves output unless you add power</span>`
      : `<span class="dim">⚡ station power ${pwNow.net.toFixed(1)} → ${pwAfter.toFixed(1)} kW</span>`); }
    else if(netPower>0){ bits.push(`<span style="color:var(--ok)">⚡ +${netPower.toFixed(1)} kW → station ${pwAfter.toFixed(1)} kW</span>`); }
    if(st.crewReq){ const haveSpare=crewNow.cap-crewNow.req;
      bits.push(haveSpare>=st.crewReq
        ? `<span class="dim">👤 ${st.crewReq} crew available</span>`
        : `<span style="color:var(--warn)">👤 needs ${st.crewReq} crew — ${haveSpare<=0?'none':haveSpare} spare aboard, add a Habitat</span>`); }
    { const inc=round2((md.prod&&md.prod.income||0)*facilityBodyMult(cur.def)), net=round2(inc-EMPIRE_FAC_OPEX_MODULE); /* Phase 4b: does it pay its way? */
      bits.push(`<span style="color:${net>=0?'var(--ok)':'var(--dim)'}">💰 earns ${fM(inc)}/mo vs ${fM(EMPIRE_FAC_OPEX_MODULE)}/mo to run${net<0&&md.prod&&md.prod.sci?` — the rest is paid in ${md.prod.sci} ⚛/mo`:''}</span>`); }
    if(bits.length) context=`<div style="margin:6px 0;padding:5px 7px;background:var(--panel2);border-radius:5px;font-size:11px;line-height:1.5">${bits.join('<br>')}</div>`;
  }
  const cost = (cur&&cur.fs) ? stationModuleCost(cur.def, cur.fs, md) : md.cost;
  const chk = addable && cur ? canAddStationModule(cur.def.id, md.id) : {ok:false};
  const gated = md.reqResearch && !state.research[md.reqResearch];
  const gateName = gated ? ((RESEARCH.find(r=>r.id===md.reqResearch)||{}).name||md.reqResearch) : '';
  // #73 (2026-07-11): the first module of a given type on a facility is a real "launch modules, dock"
  // choice — fly it yourself (real vehicle/launch, base cost, no premium — a simple synchronous
  // mission at LEO, Slice 1; a real profile-based cargo cruise at Moon/Mars, Slice 2) or pay a
  // contracted-delivery premium for the instant dock this whole card offered before. Repeats of an
  // already-proven type stay exactly as before: one click, instant, base cost — see
  // stationCurrentView()/#73 scoping notes for why (pacing).
  const first = addable && cur && cur.fs && !facilityModuleList(cur.fs).includes(md.id);
  const pending = first && cur ? pendingModuleDelivery(cur.def.id, md.id) : null;
  return `<div class="card" style="flex:1;min-width:230px;max-width:320px;display:flex;flex-direction:column;gap:2px">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px">
      <div><b style="color:${md.color};font-size:14px">${md.name}</b> <span class="dim" style="font-size:11px;font-family:var(--mono)">${md.short}</span></div>
      ${md.role?`<span class="pill" style="font-size:10px;border-color:${md.color};color:${md.color}">${md.role}</span>`:''}
    </div>
    <div class="dim" style="font-size:12px;margin:3px 0 6px;line-height:1.45">${md.blurb}</div>
    ${modCardTools(md,cur)}${prodBits.length?`<div style="font-family:var(--mono);font-size:12px;margin-bottom:5px">Output: ${prodBits.join(' · ')}</div>`:`<div class="dim" style="font-size:11px;margin-bottom:5px">No direct output — enabling infrastructure.</div>`}
    <div style="border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:4px 0;margin-bottom:5px">
      ${specRow('Mass', (st.mass||0).toFixed(1)+' t')}
      ${specRow('Power', (netPower>=0?'+':'')+netPower.toFixed(1)+' kW', netPower>=0?'var(--ok)':'var(--warn)')}
      ${st.crew?specRow('Crew berths','+'+st.crew,'var(--ok)'):''}
      ${st.crewReq?specRow('Crew required',st.crewReq,'var(--warn)'):''}
      ${md.ports?specRow('Docking ports',md.id==='node_hub'?`+${md.ports} permanent · +2 visiting`:'+'+md.ports+' berths','var(--ink)'):''}
      ${md.resupplyCut?specRow('Resupply','−'+Math.round(md.resupplyCut*100)+'% (self-feeding)','var(--ok)'):''}
      ${specRow('Build', fM(cost)+' · '+md.buildMo+' mo')}
    </div>
    ${md.synHint?`<div style="font-size:11px;color:#c9b8e0;line-height:1.45;margin-bottom:5px">◆ ${md.synHint}</div>`:''}
    ${context}
    ${md.hist?`<div class="dim" style="font-size:10.5px;font-style:italic;line-height:1.4;margin-bottom:7px;opacity:.8">${md.hist}</div>`:''}
    <div style="margin-top:auto">
    ${!addable
      ? `<button class="btn" style="width:100%;font-size:12px" onclick="draftAdd('${md.id}')"${gated?` title="Buildable now as a blueprint; needs ${gateName} to actually construct"`:''}>Add to blueprint ▸${gated?' 🔒':''}</button>`
      : pending
        ? `<div class="dim" style="font-size:12px;text-align:center;padding:6px 0">🚀 Delivery flight committed — build &amp; launch it from the bench.</div>`
        : first
          ? (()=>{ const flyChk=canFlyModuleDelivery(cur.def.id, md.id), conChk=canContractStationModule(cur.def.id, md.id);
              return `<div style="display:flex;gap:6px">
                <button class="btn ${flyChk.ok?'launch':''}" style="flex:1;font-size:11px" onclick="flyModuleDelivery('${cur.def.id}','${md.id}')" ${flyChk.ok?'':'disabled'} title="Design and launch a real delivery flight — pays only the base module cost on success, no premium">🚀 Fly it · ${fM(flyChk.cost||flyModuleCost(cur.def,cur.fs,md))}${flyChk.ok?'':' — '+flyChk.why}</button>
                <button class="btn ${conChk.ok?'':'ghost'}" style="flex:1;font-size:11px" onclick="contractStationModule('${cur.def.id}','${md.id}')" ${conChk.ok?'':'disabled'} title="Instant delivery, no flight — costs a premium over flying it yourself">📦 Contract · ${fM(conChk.cost||contractedModuleCost(cur.def,cur.fs,md))}</button>
              </div>`; })()
          : `<button class="btn ${chk.ok?'launch':''}" style="width:100%;font-size:12px" onclick="addStationModule('${cur.def.id}','${md.id}')" ${chk.ok?'':'disabled'}>${chk.ok?'Dock module ▸':chk.why}</button>`}
    </div>
  </div>`;
}
function renderMarketStat(){
  const wrap=$('stMarketWrap'), el=$('stMarket'); if(!wrap||!el) return;
  const ev=state.econEvents||[];
  wrap.classList.toggle('hidden', ev.length===0);
  if(!ev.length) return;
  const pm=econPayoutMult(), oh=econOverheadAdd();
  const parts=[];
  if(Math.abs(pm-1)>1e-6) parts.push(`payouts ${pm>1?'+':''}${Math.round((pm-1)*100)}%`);
  if(Math.abs(oh)>1e-6)   parts.push(`overhead ${oh>0?'+':'−'}${fM(Math.abs(oh))}`);
  el.textContent=parts.join(' · ')||`${ev.length} active`;
  el.style.color = (pm<1||oh>0)?'var(--bad)':'var(--ok)';
}
/* What the company has done first at a world. The world map's panel shows it. */
function bodyFirsts(bodyId){
  const b=BODIES.find(x=>x.id===bodyId); if(!b||!b.missions) return [];
  return b.missions.filter(mid=>state.completed[mid]).map(mid=>(MISSIONS.find(m=>m.id===mid)||{}).name||mid);
}
// #3 (physics realism): solar conjunction blackout — a flag while it lasts.
function conjunctionHTML(bodyId){
  const c=nextConjunction(bodyId); if(!c) return '';
  const name=(BODIES.find(b=>b.id===bodyId)||{}).name||bodyId;
  if(c.inBlackout) return `<div class="flag warn">🌞 Solar conjunction — ${esc(name)} is passing behind the Sun as seen from Earth. Comms degraded/blacked out, ~${c.daysRemaining}d remaining.</div>`;
  return '';
}
// #89 slice 2: the tracking-station build panel — lives in the Earth's panel on the world map. This is the
// one in-game surface that lets a player build a station, so flipping TRACKING_NETWORK_LIVE on and
// shipping this panel are the same slice: before this exists there's no way to satisfy the gate.
function trackingPanelHTML(){
  if(!TRACKING_NETWORK_LIVE) return ''; // dark until the gate is live (defensive; they flip together)
  const researched = !!(state.research && state.research.deep_space);
  const built=trackingStationCount(), total=TRACKING_STATIONS.length;
  const header=`<div class="mission-tag" style="margin-top:14px">📡 Deep Space Network <span class="pill ${built>0?'ok':''}">${built}/${total}</span>${trackingUpkeep()>0?` <span class="pill" style="font-size:11px">−${fM(trackingUpkeep())}/mo</span>`:''}</div>`;
  if(!researched){
    return header+`<div class="dim" style="font-size:12px;margin-top:4px">Ground stations to track spacecraft beyond Earth orbit. Unlocks with <b>Deep-Space Operations</b> research — deep-space missions can't fly without at least one.</div>`;
  }
  const intro=`<div class="dim" style="font-size:12px;margin:4px 0 8px">A ground station is required to fly any deep-space mission. Three sites ~120° apart give unbroken coverage as Earth turns.</div>`;
  const rows=TRACKING_STATIONS.map(sd=>{
    const isBuilt=stationBuilt(sd.id);
    const chk=isBuilt?null:canBuildStation(sd.id);
    const btn = isBuilt
      ? `<span class="pill ok" style="flex:0 0 auto">✓ online</span>`
      : `<button class="btn ${chk.ok?'':'ghost'}" style="padding:4px 10px;font-size:12px;flex:0 0 auto" onclick="buildTrackingStation('${sd.id}')" ${chk.ok?'':'disabled'} title="${chk.ok?`Setup ${fM(sd.setup)} · −${fM(sd.upkeep)}/mo`:chk.why}">Build · ${fM(sd.setup)}</button>`;
    return `<div class="item">
      <div class="body">
        <div class="title">${sd.icon} ${esc(sd.name)}</div>
        <div class="sub">${esc(sd.place)} · −${fM(sd.upkeep)}/mo</div>
        <div class="sub" style="margin-top:2px">${esc(sd.blurb)}</div>
      </div>
      <div style="display:flex;align-items:center">${btn}</div>
    </div>`;
  }).join('');
  return header+intro+rows;
}
function flyTo(missionId){
  if(earthPopoutOpen) closeEarthPopout(); // a job taken from the live globe returns to the normal flow
  const m=MISSIONS.find(x=>x.id===missionId);
  if(state.rep<m.minRep) return;
  if(!missionTechMet(m)) return;
  state.activeMission=missionId;
  closeLiveModal(); // slice 6: navigating to the bench closes any open deep-view modal
  state.tab='bench';
  render();
}
// #7: describe a production line's effect at a given level (current vs. a hypothetical next)
function prodEffectText(key,lvl){
  if(key==='bays') return `capacity ${BAY_CAP_BASE+BAY_CAP_PER*(lvl-1)} units`;
  if(key==='foundry') return `−${Math.round((1-Math.max(FOUNDRY_FLOOR,1-FOUNDRY_PER*(lvl-1)))*100)}% build cost`;
  if(key==='pads') return `−${Math.round((1-Math.max(PAD_FLOOR,1-PAD_PER*(lvl-1)))*100)}% launch cost`;
  if(key==='qa'){ const rel=Math.min(QA_REL_CAP,QA_REL_PER*(lvl-1))*100, frag=Math.min(QA_FRAG_CAP,QA_FRAG_PER*(lvl-1))*100; return `+${rel.toFixed(1)}% reliability · −${frag.toFixed(0)}% mfg-defect share`; }
  return '';
}
function yardNoteHTML(draw,one){ return draw.total?`<div class="flag ok" style="margin-top:6px">Your next order takes ${plural(draw.total,one)} from here: ${fM(draw.credit)} less to pay and ${draw.saveDays} days sooner${draw.tested?`. ${draw.tested} tested, worth +${(Math.min(BENCH_REL_CAP,BENCH_REL_PER*draw.tested)*100).toFixed(1)} points of reliability on that rocket only`:''}.</div>`:''; }
// #7 sub-assemblies: the Engine Yard panel — pre-build engines, see stock + the current build's draw.
function engineYardPanelHTML(){
  const engs=unlockedEngines(), m=curMission(), need=m?vehicleEngineNeeds(m):{};
  const rows=engs.map(id=>{
    const e=ENGINES[id], stk=engineStockCount(id), tst=engineStockTestedCount(id), needN=need[id]||0;
    const needNote = needN>0 ? `<span class="dim" style="font-size:12px"> · build uses ${needN} (${Math.min(needN,stk)} on hand)</span>` : '';
    const c1=canBuildEngineStock(id,1), c5=canBuildEngineStock(id,5), ct=canBuildEngineStock(id,1,true);
    return `<div class="leg" style="align-items:center;gap:8px">
      <span class="legname">${engineIcon(id)} ${e.name} <span class="pill ${stk>0?'ok':''}">×${stk}${tst>0?` · ⛉${tst}`:''}</span>${needNote}</span>
      <span class="legdetail">${fM(engineUnitCost(id))} · ${engineBuildDays()} d ea</span>
      <button class="btn ghost" style="padding:3px 8px;font-size:12px" onclick="buildEngineStock('${id}',1)" ${c1.ok?'':'disabled'} title="${c1.ok?`${fM(c1.cost)} · ${c1.days} d`:c1.why}">Build ×1</button>
      <button class="btn ghost" style="padding:3px 8px;font-size:12px" onclick="buildEngineStock('${id}',5)" ${c5.ok?'':'disabled'} title="${c5.ok?`${fM(c5.cost)} · ${c5.days} d`:c5.why}">×5</button>
      <button class="btn ghost" style="padding:3px 8px;font-size:12px" onclick="buildEngineStock('${id}',1,true)" ${ct.ok?'':'disabled'} title="${ct.ok?`Bench-test: ${fM(ct.cost)} · ${ct.days} d → +${(BENCH_REL_PER*100).toFixed(1)}% reliability when fitted`:ct.why}">⛉ test ×1</button>
    </div>`;
  }).join('');
  const draw=m?yardFit(m,computeVehicle().buildCost).engines:noYard();
  const drawNote=yardNoteHTML(draw,'engine');
  return `<div class="card adv-only dombar-engineering" style="background:var(--panel2);margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:baseline">
        <div class="mission-name" style="font-size:14px">⚙ Engine yard</div>
        <div class="dim" style="font-size:12px">Build engines ahead and the next order that needs them uses them: the same money, less time. Foundry L${prodLevel('foundry')} builds ${engineParallel()} at once. ⛉ A tested one makes its rocket more reliable</div>
      </div>
      <div class="legs" style="margin-top:6px">${rows||'<div class="dim" style="font-size:12px">No engines unlocked yet.</div>'}</div>
      ${drawNote}
    </div>`;
}
function partYardPanelHTML(){
  const keys=stockablePartKeys(), m=curMission(), need=m?vehiclePartNeeds(m):{};
  const rows=keys.map(key=>{
    const stk=partStockCount(key), tst=partStockTestedCount(key), needN=need[key]||0;
    const needNote = needN>0 ? `<span class="dim" style="font-size:12px"> · build uses ${needN} (${Math.min(needN,stk)} on hand)</span>` : '';
    const c1=canBuildPartStock(key,1), c3=canBuildPartStock(key,3), ct=canBuildPartStock(key,1,true);
    return `<div class="leg" style="align-items:center;gap:8px">
      <span class="legname">${partCompIcon(key)} ${partCompName(key)} <span class="pill ${stk>0?'ok':''}">×${stk}${tst>0?` · ⛉${tst}`:''}</span>${needNote}</span>
      <span class="legdetail">${fM(partCompCost(key))} · ${partBuildDays()} d ea</span>
      <button class="btn ghost" style="padding:3px 8px;font-size:12px" onclick="buildPartStock('${key}',1)" ${c1.ok?'':'disabled'} title="${c1.ok?`${fM(c1.cost)} · ${c1.days} d`:c1.why}">Build ×1</button>
      <button class="btn ghost" style="padding:3px 8px;font-size:12px" onclick="buildPartStock('${key}',3)" ${c3.ok?'':'disabled'} title="${c3.ok?`${fM(c3.cost)} · ${c3.days} d`:c3.why}">×3</button>
      <button class="btn ghost" style="padding:3px 8px;font-size:12px" onclick="buildPartStock('${key}',1,true)" ${ct.ok?'':'disabled'} title="${ct.ok?`Bench-test: ${fM(ct.cost)} · ${ct.days} d → +${(BENCH_REL_PER*100).toFixed(1)}% reliability when fitted`:ct.why}">⛉ test ×1</button>
    </div>`;
  }).join('');
  const draw=m?yardFit(m,computeVehicle().buildCost).parts:noYard();
  const drawNote=yardNoteHTML(draw,'part');
  return `<div class="card adv-only dombar-engineering" style="background:var(--panel2);margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:baseline">
        <div class="mission-name" style="font-size:14px">🛠 Structures &amp; habitats</div>
        <div class="dim" style="font-size:12px">Build tank sets and crew modules ahead and the next order that needs them uses them. Foundry L${prodLevel('foundry')} builds ${partParallel()} at once. ⛉ A tested one makes its rocket more reliable</div>
      </div>
      <div class="legs" style="margin-top:6px">${rows||'<div class="dim" style="font-size:12px">No structural components available yet.</div>'}</div>
      ${drawNote}
    </div>`;
}
function productionPanelHTML(){
  const m=curMission();
  const units=vehicleUnits(m), cap=bayCapacity(), delta=bayBuildDelta(m);
  const osPen=overstretchRelPenalty(m);
  const capNote = delta>0
    ? `<span style="color:var(--warn)">current build needs ${units} units — over capacity by ${units-cap} (+${delta} mo, −${(osPen*100).toFixed(1)}% reliability)</span>`
    : (delta<0 ? `<span style="color:var(--ok)">current build (${units} units) fits with room to spare (${delta} mo)</span>`
               : `<span class="dim">current build needs ${units}/${cap} units</span>`);
  const load=cadenceLoad(), surch=cadenceSurcharge();
  const loadPct=Math.round(load*100);
  const cadenceColor = surch>0?'var(--bad)':(load>0.8?'var(--warn)':(load>0?'var(--ok)':'var(--ink)'));
  const cadenceVal = `${loadPct}%${surch>0?` · +${Math.round(surch*100)}% rush`:''}`;
  const bn=bottleneckLine(m);
  const banner = bn==='bays'
    ? `<div class="flag warn" style="margin-bottom:8px">🏭 Bays bottleneck — recent build load ${loadPct}% of sustainable cadence${surch>0?`; paying a +${Math.round(surch*100)}% rush surcharge on every new build`:''}${delta>0?`; current order is over single-build capacity by ${units-cap} units`:''}. Upgrade Assembly Bays to relieve the pressure.</div>`
    : '';
  const cards=PRODUCTION_DEFS.map(d=>{
    const lvl=prodLevel(d.key), maxed=lvl>=PROD_MAX_LEVEL;
    const chk=canUpgradeProduction(d.key), cost=prodUpgradeCost(d.key);
    const upkeep=round2(d.upkeep*(lvl-1));
    const btn = maxed
      ? `<button class="btn" style="margin-top:10px;width:100%" disabled>At maximum (L${PROD_MAX_LEVEL})</button>`
      : `<button class="btn" style="margin-top:10px;width:100%" onclick="upgradeProduction('${d.key}')" ${chk.ok?'':'disabled'}>${chk.ok?`Upgrade → L${lvl+1} · ${fM(cost)} · ${d.months} mo`:chk.why}</button>`;
    return `<div class="card" style="background:var(--panel2);margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div class="mission-name" style="font-size:15px">${d.icon} ${d.name} <span class="pill ${lvl>1?'ok':''}">L${lvl}${maxed?' · max':''}</span></div>
        <div class="dim" style="font-size:12px">upkeep ${upkeep>0?'−'+fM(upkeep)+'/mo':'none'}</div>
      </div>
      <div class="sub" style="margin:2px 0 8px">${d.blurb}</div>
      <div class="metrics">
        <div class="metric"><div class="k">Now</div><div class="v" style="font-size:13px">${prodEffectText(d.key,lvl)}</div></div>
        ${maxed?'':`<div class="metric"><div class="k">Next level</div><div class="v" style="font-size:13px;color:var(--readout)">${prodEffectText(d.key,lvl+1)}</div></div>`}
        ${maxed?'':`<div class="metric"><div class="k">Added upkeep</div><div class="v" style="font-size:13px">−${fM(d.upkeep)}/mo</div></div>`}
      </div>
      ${btn}
    </div>`;
  }).join('');
  // Prices only: an order pays the day's price and keeps it (OV-C4.4).
  const blend=materialCostMult();
  const blendColor = blend>1.10?'var(--bad)':(blend>1.03?'var(--warn)':(blend<0.97?'var(--ok)':'var(--ink)'));
  const blendDelta = ((blend-1)*100);
  const materialRows = MATERIAL_DEFS.map(d=>{
    const s=materialState(d.key);
    const spotCol = s.spot>1.15?'var(--bad)':(s.spot>1.05?'var(--warn)':(s.spot<0.92?'var(--ok)':'var(--ink)'));
    const trend = s.spot>s.prev?'↑':(s.spot<s.prev?'↓':'·');
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 0;border-top:1px solid #2a2a2a">
      <div style="min-width:150px;font-weight:600">${d.icon} ${d.name} <span class="dim" style="font-size:11px;font-weight:400">· ${Math.round(d.share*100)}%</span></div>
      <div style="opacity:.95">${materialSparklineSVG(d.key, 84, 22)}</div>
      <div style="min-width:120px;text-align:right">
        <span style="color:${spotCol};font-weight:600">${s.spot.toFixed(2)}×</span> <span class="dim" style="font-size:11px">${trend}</span>
      </div>
      <div style="min-width:190px;text-align:right" class="dim">${isMaterialDip(d.key)?'<span style="color:var(--ok)">On sale</span>':s.spot>1.1?'Dear now':'About usual'}</div>
    </div>`;
  }).join('');
  return `<div class="card" style="margin-bottom:12px;border-color:var(--hud-line)">
      <h2 style="margin-bottom:6px">🏭 Manufacturing Capacity</h2>
      <p class="muted" style="font-size:12px;margin:-2px 0 8px">Industry is a resource of its own. Each production line costs capital to expand and adds monthly upkeep — so growing your factory competes with R&amp;D and missions for the budget. ${capNote}.</p>
      ${banner}
      <div class="metrics adv-only" style="margin-bottom:10px">
        <div class="metric"><div class="k">Assembly capacity</div><div class="v">${cap} units</div></div>
        <div class="metric" title="Recent build volume vs. sustainable cadence (last ${CADENCE_WINDOW} mo). Bar fills toward the dashed 100% line — once you cross it you pay a rush surcharge."><div class="k">Build cadence</div><div class="v" style="color:${cadenceColor}">${cadenceVal}</div><div style="margin-top:4px">${cadenceGaugeSVG(160,8)}</div></div>
        <div class="metric" title="Recent vehicle losses (last ${INVESTOR_CONF_WINDOW} mo) shake investor and government confidence — build cost rises, earned government funding falls. Fades as losses age out or you fly a success."><div class="k">Investor confidence</div><div class="v" style="color:${investorConfidenceBuildPenalty()>0?'var(--bad)':'var(--ink)'}">${investorConfidenceBuildPenalty()>0?`+${Math.round(investorConfidenceBuildPenalty()*100)}% build · −${Math.round((1-investorConfidenceFundMult())*100)}% funding`:'steady'}</div></div>
        <div class="metric"><div class="k">Build-cost economy</div><div class="v">−${Math.round((1-foundryCostMult())*100)}%</div></div>
        <div class="metric"><div class="k">Launch-cost economy</div><div class="v">−${Math.round((1-padLaunchMult())*100)}%</div></div>
        <div class="metric"><div class="k">Build quality</div><div class="v" style="color:${qaRelBonus()>0?'var(--ok)':'var(--ink)'}">+${(qaRelBonus()*100).toFixed(1)}% rel</div></div>
        <div class="metric"><div class="k">Defect catch</div><div class="v" style="color:${(1-qaFragMult())>0?'var(--ok)':'var(--ink)'}">−${Math.round((1-qaFragMult())*100)}% mfg share</div></div>
        <div class="metric" title="Blended raw-material multiplier on every new build: ${Math.round(MATERIAL_BASELINE_SHARE*100)}% baseline + ${MATERIAL_DEFS.map(d=>Math.round(d.share*100)+'% '+d.name.toLowerCase()).join(' + ')}."><div class="k">Materials</div><div class="v" style="color:${blendColor}">${blendDelta>=0?'+':''}${blendDelta.toFixed(0)}%</div></div>
        <div class="metric"><div class="k">Total upkeep</div><div class="v" style="color:${productionUpkeep()>0?'var(--bad)':'var(--ink)'}">${productionUpkeep()>0?'−'+fM(productionUpkeep())+'/mo':'none'}</div></div>
      </div>
      <div class="card adv-only dombar-economy" style="background:var(--panel2);margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <div class="mission-name" style="font-size:14px">📦 Raw-material supply</div>
          <div class="dim" style="font-size:12px">Prices drift each month. An order keeps the price of the day it is placed</div>
        </div>
        ${materialRows}
      </div>
      ${engineYardPanelHTML()}
      ${partYardPanelHTML()}
      ${cards}
    </div>`;
}
function renderInfrastructure(){
  const built=FACILITY_DEFS.filter(d=>facilityBuilt(d.id));
  const totalIncome=totalFacilityIncome();
  const yours=(d,k)=>{ const pr=facilityProduction(d,facilityState(d.id)); return Math.max(0,pr[k]-leaseTakes(d.id,pr)[k]); }; // OV-B7: what tenants leave you
  const totalFuel=built.reduce((a,d)=>a+yours(d,'fuel'),0);
  const totalSci=built.reduce((a,d)=>a+yours(d,'sci'),0);
  const cards=FACILITY_DEFS.map(def=>{
    const bodyName=(BODIES.find(b=>b.id===def.body)||{}).name||def.body;
    if(facilityBuilt(def.id)){
      const fs=facilityState(def.id), pr=facilityProduction(def,fs), bonus=facilityBonus(def.body);
      const ec=expandCost(def.id), em=expandMonths(def), canEx=state.money>=ec;
      // CE4(b): standing resupply obligation
      const sup=facilitySupplyMonths(def.id), starved=facilityStarved(def.id), rsC=resupplyCost(def.id), canRs=canResupply(def.id).ok;
      const orbitalVisit=def.body==='earth', visitRs=orbitalVisit?canFlyStationVisit(def.id,'resupply'):null, rsReady=orbitalVisit?visitRs.ok:canRs;
      const supFrac=Math.max(0,Math.min(1, facilitySupply(def.id)/supplyMax(def.id)));
      const supCol=starved?'var(--bad)':(sup<=2?'var(--warn,#d9a441)':'var(--ok)');
      const supLabel=starved?'OUT OF SUPPLY — crew on reserves':(sup<=2?`${sup} mo of provisions — resupply soon`:`${sup} mo of provisions`);
      return `<div class="card" style="background:var(--panel2);margin-bottom:12px;border-color:${starved?'var(--bad)':def.color}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div class="mission-name" style="font-size:15px"><span style="color:${def.color}">${def.icon} ${def.name}</span> <span class="pill ok">${fs.modules} module${fs.modules>1?'s':''}</span>${starved?' <span class="pill lock" style="color:var(--bad)">starved</span>':''}</div>
          <div class="dim" style="font-size:12px">at ${bodyName} · since ${fs.since||'—'}</div>
        </div>
        <div class="sub" style="margin:2px 0 8px">${def.blurb}</div>
        ${mothballHTML(def)}
        <div style="margin:6px 0 8px">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px"><span class="dim">Resupply</span><span style="color:${supCol}">${supLabel}</span></div>
          <div style="height:6px;border-radius:3px;background:var(--panel);overflow:hidden"><div style="height:100%;width:${Math.round(supFrac*100)}%;background:${supCol}"></div></div>
        </div>
        <div class="metrics">
          <div class="metric"><div class="k">Income</div><div class="v" style="color:var(--ok)">+${fM(pr.income)}/mo</div></div>
          ${pr.fuel>0?`<div class="metric"><div class="k">Propellant → ${(fs.tank||0)<tankMax(def.id)-.05?'its tank':'depot'}</div><div class="v">+${yours(def,'fuel').toFixed(1)} t/mo</div>${tankMax(def.id)?`<div class="dim" style="font-size:12px">${(fs.tank||0).toFixed(1)} of ${tankMax(def.id)} t in its tank</div>`:''}</div>`:''}
          <div class="metric"><div class="k">Science</div><div class="v" style="color:var(--readout)">+${yours(def,'sci').toFixed(1)} ⚛/mo</div></div>
          ${leasesAt(def.id).length?`<div class="metric"><div class="k">Tenants</div><div class="v" style="color:var(--ok)">+${fM(leasesAt(def.id).reduce((s,id)=>s+leasePays(id),0))}/mo</div></div>`:''}
          <div class="metric"><div class="k">Prestige</div><div class="v">+${pr.rep.toFixed(1)}/mo</div></div>
          <div class="metric"><div class="k">Home-field bonus</div><div class="v">−${Math.round(bonus.buildDiscount*100)}% build · +${(bonus.relBump*100).toFixed(1)}% rel</div></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button class="btn" style="flex:1" onclick="goOutpost('${def.id}')">Modules and crew</button>
          <button class="btn" style="flex:1" onclick="${orbitalVisit?`flyStationVisit('${def.id}','resupply',false)`:`resupplyFacility('${def.id}')`}" ${rsReady?'':'disabled'}>${orbitalVisit&&pendingStationVisit(def.id,'resupply')?'📦 Resupply visit planned':(!lineFar(def.id)&&resupplyInTransit(def.id)?'📦 Resupply en route':((lineFar(def.id)?shipLoad(def.id)<LINE_LEAST:facilitySupply(def.id)>=supplyMax(def.id))?(shipsTo(def.id).length?`${shipsTo(def.id).length} ship${shipsTo(def.id).length===1?'':'s'} on the way`:'Fully provisioned'):`${orbitalVisit?'Fly resupply':'Resupply'} · ${fM(rsC)}`))}</button>
          <button class="btn" style="flex:1" onclick="expandFacility('${def.id}')" ${canEx?'':'disabled'}>Expand → ${fs.modules+1} · ${fM(ec)} · ${em} mo</button>
        </div>
        ${canEx?'':affordWidgetHTML(ec)}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;font-size:12px">
          <span class="dim" title="When on, this base automatically ${lineFar(def.id)?'sends a supply ship whenever its stores would be low on the day it lands, several at once if need be. Each costs the same as sending it':`reorders resupply the moment its provisions fall to ${supplyOrderAt(def.id)} months or below — same cost and market price as clicking Resupply`} yourself. It can spend during a fuel-price spike, so watch the log.">Auto-resupply</span>
          <button class="btn ghost" style="font-size:12px;padding:4px 10px;${fs.autoResupply?'border-color:var(--ignite);color:var(--ignite)':''}" onclick="toggleAutoResupply('${def.id}')">${fs.autoResupply?'On ✓':'Off'}</button>
        </div>
        ${facilitySupply(def.id)>=supplyMax(def.id)?'':'<div class="dim" style="font-size:11px;margin-top:4px">Resupply cost incl. propellant at market rate.</div>'}
      </div>`;
    }
    const chk=canFound(def.id), reqDone=!def.reqMission||state.completed[def.reqMission];
    const reqName=def.reqMission?MISSIONS.find(m=>m.id===def.reqMission).name:'';
    return `<div class="card" style="margin-bottom:12px;opacity:${reqDone?1:0.7}">
      <div class="mission-name" style="font-size:15px"><span style="color:${def.color}">${def.icon} ${def.name}</span> ${reqDone?'<span class="pill">foundable</span>':`<span class="pill lock">needs ${reqName}</span>`}</div>
      <div class="sub" style="margin:2px 0 8px">${def.blurb}</div>
      <div class="dim" style="font-size:12px;margin-bottom:8px">Found at ${bodyName}: ${fM(facilityFoundCost(def.id))}${hubDiscountFor(def.id)?' (staged from your Logistics Hub, −30%)':''} · ${def.foundMonths} mo. ${aheadCost(def.id)?`Another ${fM(aheadCost(def.id))} sends ${aheadShips(def.id).length} supply ship${aheadShips(def.id).length===1?'':'s'} ahead, because one takes ${craftMonths(shipDays(def.id)/30)} to get there. `:''}Then expand it module by module — it produces income and propellant, and makes missions to ${bodyName} cheaper and more reliable, forever.</div>
      ${reqDone?coreChoiceHTML(def):''}<button class="btn launch" onclick="foundFacility('${def.id}')" ${chk.ok?'':'disabled'}>${chk.ok?`Establish ${def.name} · ${fM(foundTotal(def.id))}`:chk.why}</button>
      ${(reqDone&&!chk.ok&&state.money<foundTotal(def.id))?affordWidgetHTML(foundTotal(def.id)):''}
    </div>`;
  });
  /* built first, then what could be founded; the rest folds away */
  const siteStage=FACILITY_DEFS.map(d=>facilityBuilt(d.id)?0:!d.reqMission||state.completed[d.reqMission]?1:2), later=cards.filter((c,i)=>siteStage[i]===2);
  const fp=state.fuelPrice;
  const trend = fp>state.fuelPrevPrice+0.001?'<span style="color:var(--bad)">▲</span>':(fp<state.fuelPrevPrice-0.001?'<span style="color:var(--ok)">▼</span>':'<span class="dim">—</span>');
  const buyer=state.fuelBuyer;
  const depotCard = state.research.orbital_depot
    ? `<div class="card" style="margin-bottom:12px;background:var(--panel2)">
        <div class="mission-name" style="font-size:15px">⬢ LEO Propellant Market</div>
        <div class="sub" style="margin:2px 0 8px">Trade propellant through your depot. Sell what your ISRU bases and tanker runs produce, or stockpile cheap fuel to top off a big mission. Prices drift with supply and demand — and a rival short on fuel may pay a premium.</div>
        <div class="metrics">
          <div class="metric"><div class="k">Spot price</div><div class="v">${fM(fp)}/t ${trend}</div></div>
          <div class="metric"><div class="k">In depot</div><div class="v">${state.depot.toFixed(1)} / ${depotCapacity()} t</div></div>
          <div class="metric"><div class="k">Buy / Sell</div><div class="v">${fM(fuelBuyPrice())} / ${fM(fuelSellPrice())}</div></div>
          <div class="metric"><div class="k">Holdings value</div><div class="v" style="color:var(--ok)">${fM(round2(state.depot*fuelSellPrice()))}</div></div>
        </div>
        ${buyer?`<div class="flag ok" style="margin-top:8px"><span style="color:${buyer.color}">◆ ${buyer.name}</span> is buying at <b>${fM(buyer.price)}/t</b> · up to ${buyer.cap.toFixed(0)} t · ${buyer.monthsLeft} mo left</div>`:''}
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <button class="btn" onclick="buyFuel(10)" ${state.money>=10*fuelBuyPrice()?'':'disabled'}>Buy 10 t · ${fM(round2(10*fuelBuyPrice()))}</button>
          <button class="btn" onclick="buyFuel(25)" ${state.money>=25*fuelBuyPrice()?'':'disabled'}>Buy 25 t</button>
          <button class="btn" onclick="sellFuel(10)" ${state.depot>=10?'':'disabled'}>Sell 10 t</button>
          <button class="btn" onclick="sellFuel(${state.depot})" ${state.depot>0?'':'disabled'}>Sell all (${state.depot.toFixed(1)} t)</button>
        </div>
       </div>`
    : '';
  setHTML($('infraCard'),`${built.length?`<div class="metrics adv-only" style="margin-bottom:12px">
      <div class="metric"><div class="k">Facilities</div><div class="v">${built.length}</div></div>
      <div class="metric"><div class="k">Total income</div><div class="v" style="color:var(--ok)">+${fM(totalIncome)}/mo</div></div>
      <div class="metric"><div class="k">Propellant output</div><div class="v">+${totalFuel.toFixed(1)} t/mo</div></div>
      <div class="metric"><div class="k">Science output</div><div class="v" style="color:var(--readout)">+${totalSci.toFixed(1)} ⚛/mo · ${Math.round(state.science||0)} banked</div></div>
    </div>`:''}
    ${cards.filter((c,i)=>siteStage[i]<2).join('')}
    ${depotCard}
    ${later.length?`<details class="att-more" data-fold="later-sites"><summary>${later.length} more site${later.length===1?'':'s'} need${later.length===1?'s':''} a mission first</summary>${later.join('')}</details>`:''}`);
}
function renderNextObjective(){
  const el=$('nextObjStatus'); if(!el) return;
  const nx=nextObjective();
  setHTML(el, nx
    ? `<span style="color:var(--readout)">▶ Next:</span> ${nx.mission.name} <span class="dim">· ${nx.program.name}</span>`
    : `<span style="color:var(--ok)">All programs complete — the frontier is yours.</span>`);
}
function renderPrograms(){
  // ---- ambition card ----
  const amb=currentAmbition(), prog=ambitionProgress();
  const ambChips=AMBITIONS.map(a=>{
    const sel=a.id===state.ambition;
    const cap=MISSIONS.find(m=>m.id===a.capstone);
    return `<div class="diffcard ${sel?'sel':''}" style="cursor:pointer" onclick="setAmbition('${a.id}')">
      <div class="tag">${sel?'your ambition':'set as ambition'}</div>
      <h3>${a.name}</h3>
      <p>${a.blurb}</p>
      <div class="dim" style="font-size:12px;margin-top:6px">${a.goal?`Goal: ${a.goal}`:`Capstone: ${cap?cap.name:a.capstone}`}${ambitionDone(a)?' · <span style="color:var(--ok)">achieved</span>':''}</div>
    </div>`;
  }).join('');
  setHTML($('ambitionCard'),`<h2>Ambition — your company's long game</h2>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">A personal goal to chase across the decades. Every contract is a step toward it. Change it anytime — there is always a further horizon.</p>
    <div class="mission-tag">Progress toward “${amb.name}”</div>
    <div class="bar" style="margin:6px 0 4px"><div class="fill" style="width:${prog.pct}%;background:${prog.capstoneDone?'var(--ok)':'var(--ignite)'}"></div></div>
    <div class="dim" style="font-size:12px;margin-bottom:12px">${prog.done}/${prog.total} ${prog.unit||'milestones flown'} · ${prog.pct}%${prog.capstoneDone?' · <span style="color:var(--ok)">ambition fulfilled</span>':''}</div>
    <div class="diffgrid" style="grid-template-columns:1fr 1fr">${ambChips}</div>`);
  // ---- program ladder ----
  const nx=nextObjective();
  const rows=PROGRAMS.map(p=>{
    const done=programComplete(p), awarded=state.programsAwarded[p.id];
    const total=p.missions.length, completed=p.missions.filter(mid=>state.completed[mid]).length;
    const objs=p.missions.map(mid=>{
      const m=MISSIONS.find(x=>x.id===mid); if(!m) return '';
      const isDone=state.completed[mid];
      const repOk=state.rep>=m.minRep, resOk=missionTechMet(m);
      const isNext=nx&&nx.missionId===mid;
      const pill=isDone?'<span class="pill ok">done</span>'
                : (repOk&&resOk)?'<span class="pill">available</span>'
                : `<span class="pill lock">locked</span>`;
      const btn=(!isDone&&repOk&&resOk)?`<button class="btn" onclick="flyTo('${mid}')">Fly this</button>`:'';
      return `<div class="leg" style="${isNext?`background:${themeRgba('ignite',0.08)}`:''}">
        <span class="legname">${isNext?'▶ ':''}${m.name} ${pill}</span>
        <span class="legdv">${m.crew?`${m.crew} crew`:'robotic'}</span>
        <span class="legdetail" style="display:flex;justify-content:space-between;align-items:center"><span>${m.days?`${m.days<1?(m.days*24).toFixed(0)+'h':m.days+'d'}`:'suborbital'}</span>${btn}</span>
      </div>`;
    }).join('');
    const status=done?`<span class="pill ok">complete${awarded?' · bonus paid':''}</span>`:`<span class="pill">${completed}/${total}</span>`;
    return `<div class="card" style="background:var(--panel2);margin-bottom:12px;${done?'border-color:var(--ok)':''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div class="mission-name" style="font-size:15px">${p.name} ${status}</div>
        <div class="dim" style="font-size:12px;white-space:nowrap">Bonus: +${fM(p.reward.money)}, +${p.reward.rep} rep</div>
      </div>
      ${p.opensEra!=null&&ERAS[p.opensEra]?`<div class="dim" style="font-size:12px;margin-top:2px">${done?'Opened':'Completing it opens'} the <b>${ERAS[p.opensEra].name}</b> era${done?'':` (otherwise ${ERAS[p.opensEra].from})`} — new research, contracts and rivals' targets.</div>`:''}
      <div class="sub" style="margin:2px 0 8px">${p.blurb}</div>
      <div class="legs">${objs}</div>
    </div>`;
  }).join('');
  setHTML($('programsCard'),`<h2>Programs — campaigns, not one-off contracts</h2>
    <p class="muted" style="font-size:12px;margin:-4px 0 12px">Each program groups missions into a goal with a completion bonus. Fly them in any order you can unlock; finishing a program pays out, points you at the next, and can open the next era early — the world moves when someone proves the way.</p>
    ${rows}`);
}

function renderSpecialBanner(){
  const sc=state.specialContract; if(!sc) return '';
  const left=sc.deadlineAbs-absMonth();
  const m=MISSIONS.find(x=>x.id===sc.missionId);
  return `<div class="card" style="border-color:var(--ignite);margin-bottom:10px">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
      <b style="color:var(--ignite);font-size:13px">★ ${sc.title}</b>
      <span style="font-family:var(--mono);font-size:12px;color:${left<=3?'var(--warn)':'var(--muted)'}">${Number.isFinite(left)?left+' mo left':'when you are ready'}</span>
    </div>
    <p class="muted" style="font-size:12px;margin:4px 0">${sc.flavor}</p>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span style="font-family:var(--mono);font-size:13px;color:var(--ok)">+${fM(sc.bonus)} bonus on top of the normal payout</span>
      <button class="btn" style="font-size:12px" onclick="selectMission('${sc.missionId}');setTab('bench')">Fly ${m?m.name:''} ▸</button>
    </div>
  </div>`;
}
// E1.3: procedural filler contracts — a small rotating board of era + capability-gated offers,
// same mount pattern as renderSpecialBanner but for 0-CONTRACT_OFFER_CAP live offers at once.
function renderContractOffers(){
  const offers=state.contractOffers||[]; if(!offers.length) return '';
  return offers.map(o=>{
    const left=o.expiresAbs-absMonth();
    return `<div class="card" style="border-color:var(--readout);margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <b style="color:var(--readout);font-size:13px">📋 ${esc(o.name)}</b>
        <span style="font-family:var(--mono);font-size:12px;color:${left<=2?'var(--warn)':'var(--muted)'}">${Number.isFinite(left)?left+' mo left':'when you are ready'}</span>
      </div>
      <p class="muted" style="font-size:12px;margin:4px 0">${esc(o.blurb)}</p>
      ${o.rivalBid?(()=>{ const r=RIVALS.find(x=>x.id===o.rivalBid.rivalId); const left2=o.rivalBid.snatchAbs-absMonth();
        return `<p style="font-size:12px;color:var(--warn);margin:0 0 4px">${r?r.flag:''} ${r?esc(r.name):'A rival'} is bidding on this — commit within ${Math.max(0,left2)} mo or lose it.</p>`; })():''}
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-family:var(--mono);font-size:13px;color:var(--ok)">${o.free?goalOpen('first_sat')?'A goal to reach':'Nobody pays for this':`+${fM(o.payout)}, +${o.rep} rep`}</span>
        <button class="btn" style="font-size:12px" onclick="selectMission('${o.id}');setTab('bench')">Fly ▸</button>
      </div>
    </div>`;
  }).join('');
}
function serviceSpecText(d){ const m=serviceMission({income:0},d); const like=d.service.like&&MISSIONS.find(x=>x.id===d.service.like);
  if(like) return `flies the ${like.name} profile`;
  return `${m.crew?`${m.crew} crew · `:''}${m.payload?`${m.payload} t · `:''}${Math.round(m.reqDv).toLocaleString()} m/s`; }
function renderPassiveContracts(targetId){
  const box=$(targetId||'passiveCard'); if(!box) return;
  const totMo=passiveMonthlyIncome();
  const activeN=passiveActiveCount(), capN=passiveMaxActive();
  let html=`<h2>Passive Income${totMo>0?` <span class="pill ok">+${fM(totMo)}/mo</span>`:''}</h2>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">Service contracts pay per delivery: each posts a service flight every few months — fly it before the next is due, or it pays nothing and they bill you its fee. Licensing and doctrine retainers pay monthly. Terms expire onto a cooldown; each renewal pays a little less. Portfolio: ${activeN}/${capN} active.</p>`;
  let any=false;
  for(const cat in PASSIVE_CATS){
    const rows=PASSIVE_CONTRACT_DEFS.filter(d=>d.cat===cat).map(d=>{
      const st=passiveStatus(d.id), ac=passiveActive(d.id);
      if(st==='locked' && !ac) return ''; // hide contracts whose prerequisites aren't met yet
      any=true;
      const signings=passiveSignings(d.id);
      const dimNote = signings>0 ? ` <span class="dim">· renewals pay ${Math.round(passiveDiminish(d.id)*100)}% of base (${signings} prior)</span>` : '';
      let pill='', right='', btn='';
      if(ac){
        const pct=Math.round(100*(d.term-ac.monthsLeft)/d.term);
        pill=' <span class="pill ok">active</span>';
        right=ac.service
          ? `<div class="reward"><div class="p">${fM(serviceFee(ac,d))}/flight</div><div class="r">${serviceOfferFor(ac)?'flight on the board':`next in ${Math.max(0,ac.dueIn||0)} mo`} · ${ac.flown||0} flown${ac.missed?` · ${ac.missed} missed`:''} · ${ac.monthsLeft} mo left</div></div>`
          : `<div class="reward"><div class="p">+${fM(ac.income)}/mo</div><div class="r">${ac.monthsLeft} mo left</div></div>`;
        btn=`<button class="btn" disabled>Running</button>`;
        right+=`<div style="width:100%;height:4px;background:var(--panel2);border-radius:3px;margin-top:6px"><div style="width:${pct}%;height:100%;background:var(--ok);border-radius:3px"></div></div>`;
      } else if(st==='cooldown'){
        pill=' <span class="pill lock">cooldown</span>';
        right=`<div class="reward"><div class="r">renew in ${passiveCooldownLeft(d.id)} mo</div></div>`;
        btn=`<button class="btn" disabled>On cooldown</button>`;
      } else if(st==='capped'){
        pill=' <span class="pill lock">portfolio full</span>';
        right=`<div class="reward"><div class="p">${isServiceContract(d)?`${fM(serviceFee({income:passiveIncomeNow(d.id)},d))}/flight`:`+${fM(passiveIncomeNow(d.id))}/mo`}</div><div class="r">${d.term} mo term</div></div>`;
        btn=`<button class="btn" disabled title="Let a running contract expire to free a slot (${activeN}/${capN} active)">Portfolio full</button>`;
      } else {
        const inc=passiveIncomeNow(d.id), setup=passiveSetupCost(d), afford=state.money>=setup;
        right=isServiceContract(d)
          ? `<div class="reward"><div class="p">${fM(serviceFee({income:inc},d))}/flight</div><div class="r">every ${d.service.every} mo · ${Math.floor(d.term/d.service.every)} flights</div></div>`
          : `<div class="reward"><div class="p">+${fM(inc)}/mo</div><div class="r">${d.term} mo term</div></div>`;
        btn=`<button class="btn" onclick="signPassiveContract('${d.id}')" ${afford?'':'disabled'}>Sign · ${fM(setup)}</button>`;
      }
      const meta=isServiceContract(d)
        ? `${d.service.label} · ${serviceSpecText(d)} · setup ${fM(passiveSetupCost(d))} · ${(d.cooldown||PASSIVE_COOLDOWN)} mo cooldown${d.support?` · +${d.support} public support`:''}${dimNote}`
        : `base +${fM(d.income)}/mo · setup ${fM(d.setup)} · ${(d.cooldown||PASSIVE_COOLDOWN)} mo cooldown${d.support?` · +${d.support} public support`:''}${dimNote}`;
      const disp=passiveContractDisplay(d);
      const signable = !ac && st!=='cooldown' && st!=='capped';
      const gapWidget = (signable && state.money<passiveSetupCost(d)) ? affordWidgetHTML(passiveSetupCost(d)) : '';
      return `<div class="item"><div class="body"><div class="title">${disp.name}${pill}</div>
        <div class="sub">${disp.blurb}</div>
        <div class="sub num" style="margin-top:4px;color:var(--readout)">${meta}</div>${gapWidget}</div>${right}${btn}</div>`;
    }).filter(Boolean);
    if(!rows.length) continue;
    const open=contractAccordion[cat]!==false;
    html+=`<button class="rail-acc-btn ${open?'open':''}" style="margin-top:8px" onclick="toggleContractAccordion('${cat}')"><span>${PASSIVE_CATS[cat]}</span><span class="rail-acc-sign"></span></button><div class="rail-acc-body ${open?'open':''}">${rows.join('')}</div>`;
  }
  if(!any) html+=`<p class="dim" style="font-size:12px">No standing contracts available yet — reach orbit, fly crews and license technology to open them up.</p>`;
  box.innerHTML=html;
}

function renderFlightContractsPopout(){
  const rows=MISSIONS.filter(m=>!state.completed[m.id] && state.rep>=m.minRep && missionTechMet(m)).map(m=>`<div class="item"><div class="body"><div class="title">${esc(m.name)}</div><div class="sub">${(m.blurb||'')}</div><div class="sub num" style="margin-top:4px;color:var(--readout)">+${fM(m.payout)} · +${m.rep} rep</div></div><button class="btn" onclick="selectMission('${m.id}');closeContractsPopout();setTab('bench')">Fly ▸</button></div>`).join('');
  const offers=renderContractOffers();
  return `<button class="rail-acc-btn ${contractAccordion.flight?'open':''}" onclick="toggleContractAccordion('flight')"><span>Flight Contracts</span><span class="rail-acc-sign"></span></button><div class="rail-acc-body ${contractAccordion.flight?'open':''}">${offers}${rows||'<p class="dim" style="font-size:12px">No flyable contracts available right now.</p>'}</div>`;
}
let contractsPopoutOpen=false;
function openContractsPopout(){
  if(contractsPopoutOpen) return; contractsPopoutOpen=true; closeOtherPopouts('contracts');
  const ov=document.createElement('div'); ov.className='vehpop-scrim'; ov.id='contractsPopout';
  ov.innerHTML=`<div class="vehpop-bar"><span class="vehpop-title">⌁ Contracts</span><span class="vehpop-hint">expand categories · Esc/Enter to close</span><button class="vehpop-x" onclick="closeContractsPopout()">✕ Close</button></div><div class="vehpop-body"><main class="vehpop-stats wide" style="flex:1;max-width:none;border-left:0;padding:18px 22px"><div style="max-width:1100px;margin:0 auto"><div class="metrics"><div class="metric"><div class="k">Standing income</div><div class="v" style="color:var(--ok)">+${fM(passiveMonthlyIncome())}/mo</div></div><div class="metric"><div class="k">Mission contracts</div><div class="v">${availableContracts()}</div></div></div><div id="contractsPopFlight" style="margin-top:12px"></div><div id="contractsPopPassive" style="margin-top:12px"></div></div></main></div>`;
  document.body.appendChild(ov); enablePopoutWindow('contractsPopout'); fadeInScrim(ov);
  const flight=$('contractsPopFlight'); if(flight) flight.innerHTML=renderFlightContractsPopout();
  renderPassiveContracts('contractsPopPassive');
}
function closeContractsPopout(){ if(!contractsPopoutOpen) return; contractsPopoutOpen=false; removeScrim('contractsPopout'); }

function renderMissions(){
  { const el=$('specialBannerMount'); if(el) el.innerHTML=renderSpecialBanner(); }
  { const el=$('contractOffersMount'); if(el) el.innerHTML=renderContractOffers(); }
  renderPassiveContracts();
  const box=$('missionList'); box.innerHTML='';
  MISSIONS.forEach(m=>{
    const done=state.completed[m.id];
    const repOk=state.rep>=m.minRep;
    const resOk=!m.reqResearch||state.research[m.reqResearch];
    const avail=repOk&&resOk;
    const active=state.activeMission===m.id;
    const scooped = !done && state.scooped[m.id];
    let pill = active?'<span class="pill active">selected</span>'
            : done?'<span class="pill ok">done</span>'
            : !resOk?`<span class="pill lock">needs ${m.reqResearch?RESEARCH.find(r=>r.id===m.reqResearch).name:'research'}</span>`
            : !repOk?`<span class="pill lock">needs ${m.minRep} rep</span>`
            : '<span class="pill">open</span>';
    if(scooped && avail) pill += ' <span class="pill lock">scooped</span>';
    const previewPayout = done ? m.payout*0.4 : (scooped ? m.payout*SCOOP_PAYOUT_MULT : m.payout);
    const durTxt = m.days>=1 ? m.days+' days' : (m.days*24).toFixed(0)+' h';
    const detail = m.tanker
      ? `required Δv ${fI(m.reqDv)} m/s · delivers propellant to the LEO depot`
      : m.profile // deep-space missions: total profile Δv (no single reqDv)
      ? `${fI(m.profile.reduce((a,p)=>a+p.dv,0))} m/s total Δv${m.crew?` · ${m.crew} crew`:''} · ${durTxt}`
      : m.crew
      ? `required Δv ${fI(effectiveReqDv(m))} m/s · ${m.crew} crew · ${durTxt}`
      : `required Δv ${fI(effectiveReqDv(m))} m/s · payload ${(m.payload*1000).toFixed(0)} kg`;
    const sciTag = m.sciMission ? ' <span class="pill" style="color:var(--readout);border-color:var(--readout)">science</span>' : '';
    const div=document.createElement('div'); div.className='item';
    div.innerHTML=`
      <div class="body">
        <div class="title">${m.name} ${pill}${sciTag}</div>
        <div class="sub">${m.blurb}</div>
        <div class="sub num" style="margin-top:4px;color:var(--readout)">${detail}</div>
      </div>
      <div class="reward"><div class="p">+${fM(previewPayout)}</div><div class="r">+${done?2:m.rep} rep</div>${m.sciYield?`<div class="r" style="color:var(--readout)">+${m.sciYield} ⚛</div>`:''}</div>
      <button class="btn" onclick="selectMission('${m.id}')" ${avail?'':'disabled'}>${active?'Selected':'Select'}</button>`;
    box.appendChild(div);
  });
}

/* ---------- tech tree (Civ/KSP-style horizontal flow) ---------- */
function missionGateResearch(r){ return r.reqMissionDone ? (MISSIONS.find(m=>m.id===r.reqMissionDone)||{}).reqResearch : null; }
let _tierCache=null;
function researchTier(id){
  if(!_tierCache) _tierCache={};
  if(_tierCache[id]!=null) return _tierCache[id];
  _tierCache[id]=0; // cycle guard
  const r=RESEARCH.find(x=>x.id===id); if(!r){ return 0; }
  let t=0;
  r.req.forEach(q=>{ t=Math.max(t, researchTier(q)+1); });
  const gate=missionGateResearch(r);
  if(gate && RESEARCH.find(x=>x.id===gate)) t=Math.max(t, researchTier(gate)+1);
  _tierCache[id]=t; return t;
}
// C6 option (b), 2026-08-04: research is era-gated; MISSIONS deliberately are NOT. A node whose
// eraMin exceeds the current era reports 'era' rather than 'locked' — the player must be able to tell
// "I haven't earned this yet" (locked: go do the prereqs) from "this hasn't been invented yet"
// (era: nothing you can do but advance time), because those imply completely different actions.
// Checked BEFORE reqsMet so an era-gated node reads as era-gated even when its prereqs are done.
function researchEraMet(r){ return eraIndex(currentEra()) >= (r.eraMin||0); }
// step 5b: the crash-program offer on a next-era node
function crashButtonHTML(r,busy,style){
  if(!crashEligible(r)) return '';
  const cost=crashCost(r), ok=!busy&&!state.activeResearch&&state.money>=cost&&sciGateMet(r);
  const why=state.activeResearch?'another project is running':(state.money<cost?'not enough capital':(!sciGateMet(r)?`needs ${sciGateCost(r)} ⚛`:''));
  return `<button class="btn" style="${style}" onclick="crashResearch('${r.id}')" ${ok?'':'disabled'} title="Pull ${eraName(r.eraMin)}-era technology forward: ${CRASH_COST_MULT}× the price, ${CRASH_TIME_MULT}× the time.">⚡ Crash program · ${fM(cost)} · ${crashMonths(r)} mo${ok?'':` — ${why}`}</button>`;
}
function researchNodeState(r){
  if(state.research[r.id]) return 'done';
  if(state.activeResearch && state.activeResearch.id===r.id) return 'active';
  if(!researchEraMet(r)) return 'era';
  if(reqsMet(r)) return 'available';
  return 'locked';
}
// #6: pure swimlane layout — nodes grouped into per-track lanes, x by tier.
// No DOM access, so it can be exercised headlessly.
const TECH_DIMS={COLW:158, ROWH:50, NW:134, NH:42, PADX:118, PADTOP:12, LANEGAP:8};
function techLayout(){
  const D=TECH_DIMS;
  const nodes={}; const lanes=[]; let laneTop=D.PADTOP, maxTier=0;
  RESEARCH.forEach(r=>{ maxTier=Math.max(maxTier, researchTier(r.id)); });
  TRACKS.forEach(tr=>{
    const list=RESEARCH.filter(r=>(r.track||'propulsion')===tr.key).sort((a,b)=>researchTier(a.id)-researchTier(b.id));
    if(!list.length) return;
    // sub-row per node: nodes sharing a tier get distinct rows so none collide on (x,y)
    const tierSeen={}; let subRows=1;
    list.forEach(r=>{ const t=researchTier(r.id); const idx=(tierSeen[t]=(tierSeen[t]||0)); tierSeen[t]++; subRows=Math.max(subRows, idx+1);
      nodes[r.id]={x:D.PADX+t*D.COLW, y:laneTop+idx*D.ROWH, track:tr.key}; });
    const h=subRows*D.ROWH;
    lanes.push({key:tr.key, label:tr.label, color:tr.color, y:laneTop, h});
    laneTop+=h+D.LANEGAP;
  });
  const W=D.PADX+(maxTier+1)*D.COLW+14, H=laneTop-D.LANEGAP+D.PADTOP;
  return {nodes, lanes, W, H, NW:D.NW, NH:D.NH};
}
// Presentation pass: tech-tree zoom. techZoom scales the rendered SVG (the viewBox is
// unchanged, so coordinates/onclick stay correct); the #techTree pane scrolls to reach
// off-screen nodes. Driven by the toolbar buttons, wheel-to-zoom, and the +/-/0 keys.
let techZoom=1, techExpanded=false;
const TECH_ZOOM_MIN=0.5, TECH_ZOOM_MAX=2.4;
function setTechZoom(z){ techZoom=clampA(z, TECH_ZOOM_MIN, TECH_ZOOM_MAX); renderTechTree(); }
function zoomTech(factor){ setTechZoom(techZoom*factor); }
function resetTechZoom(){ setTechZoom(1); }
// pop the tree out to a full-screen overlay (same pane, so zoom/drag/clicks keep working)
function toggleTechExpand(){ techExpanded=!techExpanded; renderTechTree(); const el=$('techTree'); if(el){ try{ el.focus(); }catch(e){} } }

/* ---------- Tech tree interaction layer: filters, prereq-path highlight, progress ---------- */
let techFilter=null;        // track key to solo, or null for all
let techFocus=null;         // node id whose prereq chain is highlighted, or null
let techQuery='';           // searchable tech-tree text
// full transitive prerequisite set of a node (research reqs + mission-gate reqs)
function techPrereqChain(id, seen){
  seen=seen||new Set();
  const r=RESEARCH.find(x=>x.id===id); if(!r) return seen;
  const feed=[...(r.req||[])]; const gate=missionGateResearch(r); if(gate) feed.push(gate);
  feed.forEach(q=>{ if(q && !seen.has(q)){ seen.add(q); techPrereqChain(q, seen); } });
  return seen;
}
// the highlight set = the focused node + its entire prereq chain. Falls back to the pinned
// #14 research goal's chain when nothing is transiently click-focused, so the goal's path stays
// visible by default; clicking any node temporarily overrides it to show that node's chain instead.
function techHighlightSet(){
  const id=techFocus||state.researchGoal;
  if(!id) return null;
  const s=techPrereqChain(id); s.add(id); return s;
}
// per-track progress: {done, total, active}
function trackProgress(key){
  const list=RESEARCH.filter(r=>(r.track||'propulsion')===key);
  const done=list.filter(r=>state.research[r.id]).length;
  const active=state.activeResearch && trackOf(state.activeResearch.id)===key;
  return {done, total:list.length, active, pct: list.length?Math.round(done/list.length*100):0};
}
// #14: how far off is the pinned goal, and what can you buy right now that moves toward it?
// Returns null if nothing's pinned (or the pin turned out stale — already researched, or the tech
// tree reshaped it away; both self-heal here rather than needing a separate migration).
function researchGoalProgress(){
  const gid=state.researchGoal; if(!gid) return null;
  const g=RESEARCH.find(x=>x.id===gid);
  if(!g || state.research[gid]){ state.researchGoal=null; return null; }
  const chain=techPrereqChain(gid); chain.add(gid);
  const remaining=[...chain].filter(id=>!state.research[id]);
  const nextSteps=remaining.map(id=>RESEARCH.find(x=>x.id===id)).filter(r=>r && researchNodeState(r)==='available');
  return { goal:g, remaining:remaining.length, nextSteps };
}
function researchGoalBandHTML(){
  const p=researchGoalProgress(); if(!p) return '';
  const nextTxt = p.nextSteps.length ? ` · next: ${p.nextSteps.map(r=>r.name).join(', ')}` : '';
  return `<div style="margin-top:8px;padding:7px 9px;border:1px solid var(--ignite);border-radius:7px;background:${themeColor('ignite')}1e">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <div style="font-size:12px;font-weight:600;color:var(--ignite);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📌 ${esc(p.goal.name)}</div>
      <button class="btn ghost" style="padding:1px 7px;font-size:11px;flex:0 0 auto" onclick="clearResearchGoal()" title="Unpin goal">✕</button>
    </div>
    <div class="dim" style="font-size:11px;margin-top:3px">${p.remaining} step${p.remaining===1?'':'s'} to go${nextTxt}</div>
  </div>`;
}
// Vertical track-filter list for the R&D right rail — compact, no longer eats tree height.
function renderTechFilters(){
  const el=$('techFilters'); if(!el) return;
  const availN=availableTechCount();
  const rows=TRACKS.map(t=>{ const p=trackProgress(t.key); const on=techFilter===t.key; const complete=p.done>=p.total;
    return `<button onclick="setTechFilter('${t.key}')" title="${t.label} — ${p.done}/${p.total} researched. Click to filter the tree." style="display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:5px 8px;margin:0 0 3px;border-radius:7px;cursor:pointer;font-size:12px;border:1px solid ${on?t.color:'transparent'};background:${on?t.color+'1e':'transparent'};color:${on?t.color:'var(--muted)'}">
      <span style="width:9px;height:9px;border-radius:50%;background:${t.color};flex:0 0 auto;${complete?'':'opacity:.5'}"></span>
      <span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.label}</span>
      <b style="font-family:var(--mono);font-size:11px;opacity:${complete?1:0.75};color:${complete?t.color:'inherit'}">${p.done}/${p.total}</b>
    </button>`; }).join('');
  el.innerHTML=`<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
      <div class="cc-panel-h" style="margin:0">⚛ Tracks</div>
      ${availN>0 && !state.activeResearch?`<span style="font-size:11px;color:var(--ignite);font-family:var(--mono)" title="Nodes you can research right now">● ${availN} ready</span>`:''}
    </div>
    ${rows}
    ${researchGoalBandHTML()}
    ${(techFocus||techFilter)?`<button class="btn ghost" style="width:100%;margin-top:8px;font-size:12px;padding:4px" onclick="clearTechView()" title="Clear highlight & filter">✕ Clear filter / highlight</button>`:''}`;
}

function setTechFilter(key){ techFilter=(techFilter===key)?null:key; techFocus=null; renderTechTree(); }
function setTechFocus(id){ techFocus=(techFocus===id)?null:id; renderTechTree(); }
function clearTechFocus(){ if(techFocus){ techFocus=null; renderTechTree(); } }
function clearTechView(){ techFocus=null; techFilter=null; renderTechTree(); }
function setTechSearch(value){
  techQuery=String(value||'').trim().toLowerCase();
  renderTechTree();
  const input=$('techSearch');
  if(input){ input.focus(); input.setSelectionRange(input.value.length,input.value.length); }
}
function techSearchMatch(r){
  if(!r) return false;
  if(!techQuery) return true;
  const track=(TRACKS.find(t=>t.key===r.track)||{}).label||r.track||'';
  return [r.id,r.name,r.desc,r.track,track].some(v=>String(v||'').toLowerCase().includes(techQuery));
}
// how many not-yet-researched nodes are buyable right now
function availableTechCount(){ return RESEARCH.filter(r=>researchNodeState(r)==='available').length; }

function renderTechTree(){
  const el=$('techTree'); if(!el) return;
  const L=techLayout(), NW=L.NW, NH=L.NH;
  const palette={ done:{fill:'#13241b',text:'#cfe8d6'}, active:{fill:'#123653',text:'#bde8ff'}, era:{fill:'#1c1a24',text:'#6d6880'},
                  available:{fill:'#16222b',text:'#d0dce4'}, locked:{fill:'#0c1318',text:'#5a6a75'} };
  const hi=techHighlightSet(); // prereq-chain highlight (null = none)
  const inFilter=(key)=> !techFilter || key===techFilter;
  const nodeVisible=(r)=> inFilter(r.track||'propulsion');
  const nodeDim=(r)=> (hi && !hi.has(r.id)) || (techFilter && (r.track||'propulsion')!==techFilter) || !techSearchMatch(r);
  // faint lane bands + left-edge labels
  let bands='';
  L.lanes.forEach(ln=>{
    const dim=techFilter && ln.key!==techFilter;
    const p=trackProgress(ln.key);
    bands+=`<rect x="0" y="${ln.y-4}" width="${L.W}" height="${ln.h}" fill="${ln.color}" opacity="${dim?0.02:(ln.key===techFilter?0.09:0.05)}" rx="6"/>
      <text x="10" y="${ln.y+ln.h/2+3}" fill="${ln.color}" font-size="10" font-family="ui-sans-serif,system-ui" font-weight="600" opacity="${dim?0.3:0.85}">${ln.label} ${p.done}/${p.total}</text>`;
  });
  let edges='', nodes='';
  RESEARCH.forEach(r=>{
    const p=L.nodes[r.id]; if(!p) return; const x1=p.x, y1=p.y+NH/2;
    const drawEdge=(q,dashed)=>{ const pq=L.nodes[q]; if(!pq) return; const x0=pq.x+NW, y0=pq.y+NH/2;
      const done=state.research[q], col=trackColor(trackOf(q));
      const onChain = hi && hi.has(q) && hi.has(r.id);
      const dimmed = (hi && !onChain) || (techFilter && ((trackOf(q)!==techFilter) && ((r.track||'propulsion')!==techFilter))) || !techSearchMatch(RESEARCH.find(x=>x.id===q));
      const op = onChain?0.95 : dimmed?0.06 : (done?0.6:0.25);
      const w = onChain?2.4 : (done?1.7:1.1);
      edges+=`<path d="M ${x0} ${y0} C ${x0+38} ${y0}, ${x1-38} ${y1}, ${x1} ${y1}" fill="none" stroke="${onChain?'#ffd98a':col}" stroke-opacity="${op}" stroke-width="${w}" ${dashed?'stroke-dasharray="3,4"':''}/>`; };
    r.req.forEach(q=>drawEdge(q,false));
    const gate=missionGateResearch(r); if(gate) drawEdge(gate,true);
  });
  RESEARCH.forEach(r=>{
    const p=L.nodes[r.id]; if(!p) return;
    const st=researchNodeState(r), c=palette[st], tcol=trackColor(r.track);
    const sel=state.selectedResearch===r.id, locked=st==='locked';
    const dim=nodeDim(r), onChain=hi&&hi.has(r.id), avail=st==='available';
    const name=r.name.length>20?r.name.slice(0,19)+'…':r.name;
    const sub = st==='active' ? `${fmtTimeLeft(state.activeResearch.monthsLeft)} left` : `${fM(rdCostOf(r))}${sciGateCost(r)?` · ${sciGateCost(r)}⚛`:''} · ${r.months}mo`;
    const opacity = dim?0.18 : (locked?0.72:1);
    // available nodes you can afford right now get an amber 'ready' ring
    const canAfford = avail && state.money>=rdCostOf(r) && (!sciGateCost(r) || (state.science||0)>=sciGateCost(r)) && !state.activeResearch;
    const ring = canAfford && !dim ? `<rect x="${p.x-2.5}" y="${p.y-2.5}" width="${NW+5}" height="${NH+5}" rx="8" fill="none" stroke="var(--ignite)" stroke-width="1.6" stroke-opacity="0.9"><animate attributeName="stroke-opacity" values="0.9;0.35;0.9" dur="2s" repeatCount="indefinite"/></rect>` : '';
    const strokeCol = sel?'#ffffff' : onChain?'#ffd98a' : tcol;
    nodes+=`<g id="tn-${r.id}" style="cursor:pointer" onclick="selectResearch('${r.id}')" onmouseenter="showTechTip(event,'${r.id}')" onmousemove="moveTechTip(event)" onmouseleave="hideTechTip()" opacity="${opacity}">
      ${ring}
      <rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="6" fill="${c.fill}" stroke="${strokeCol}" stroke-width="${sel?2.2:onChain?2:1.3}"/>
      <rect x="${p.x}" y="${p.y}" width="4" height="${NH}" rx="2" fill="${tcol}"/>
      ${st==='done'?`<text x="${p.x+NW-7}" y="${p.y+13}" fill="#58c47a" font-size="11" text-anchor="end">✓</text>`:''}
      ${avail&&!dim?`<text x="${p.x+NW-7}" y="${p.y+13}" fill="var(--ignite)" font-size="10" text-anchor="end">●</text>`:''}
      ${state.researchGoal===r.id?`<text x="${p.x+7}" y="${p.y+13}" font-size="11">📌</text>`:''}
      ${r.option?`<text class="rk-star" x="${p.x+NW-7}" y="${p.y+NH-5}" style="fill:var(--ignite)" font-size="10" text-anchor="end">★</text>`:''}
      ${techParts(r.id).length||techPartGains(r.id).length?`<text class="tech-built" x="${p.x+NW-7-(r.option?13:0)}" y="${p.y+NH-5}" fill="${c.text}" font-size="9" text-anchor="end" opacity=".85">⚙${techParts(r.id).length||''}</text>`:''}
      <text x="${p.x+11}" y="${p.y+17}" fill="${c.text}" font-size="10" font-family="ui-sans-serif,system-ui" font-weight="600">${name}</text>
      <text x="${p.x+11}" y="${p.y+32}" fill="${c.text}" font-size="9" font-family="ui-monospace,monospace" opacity="0.8">${sub}</text>
    </g>`;
  });
  // Track filters now live in the right rail (renderTechFilters); the toolbar keeps only
  // the active filter label + view controls, so the tree gets its full vertical height back.
  const availN=availableTechCount();
  const activeTrack = techFilter ? (TRACKS.find(t=>t.key===techFilter)||{}) : null;
  const searchCount = techQuery ? RESEARCH.filter(techSearchMatch).length : RESEARCH.length;
  const filterLabel = activeTrack
    ? `<span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:${activeTrack.color}"><span style="width:9px;height:9px;border-radius:50%;background:${activeTrack.color}"></span>${activeTrack.label} only <b style="font-family:var(--mono);opacity:.8">${trackProgress(techFilter).done}/${trackProgress(techFilter).total}</b></span>`
    : `<span class="dim" style="font-size:12px">All tracks — filter from the ⚛ Tracks panel →</span>`;
  const zw=(L.W*techZoom).toFixed(0), zh=(L.H*techZoom).toFixed(0);
  el.innerHTML=`<div style="position:sticky;top:0;z-index:2;background:var(--panel);display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:0 2px 8px">
      <label style="display:flex;align-items:center;gap:6px;flex:1 1 220px;min-width:180px"><span class="dim" style="font-size:12px">⌕</span><input id="techSearch" type="search" value="${esc(techQuery)}" placeholder="Search technology…" aria-label="Search technology tree" oninput="setTechSearch(this.value)" style="width:100%;padding:5px 8px;border:1px solid var(--line);border-radius:6px;background:var(--panel2);color:var(--ink)"></label>
      ${techQuery?`<span class="dim" style="font-size:11px;white-space:nowrap">${searchCount} match${searchCount===1?'':'es'}</span>`:''}
      <div style="flex:1;min-width:120px;display:flex;align-items:center;gap:10px">
        ${filterLabel}
        ${availN>0 && !state.activeResearch?`<span style="font-size:12px;color:var(--ignite);font-family:var(--mono)" title="Nodes you can research right now">● ${availN} ready</span>`:''}
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        ${(techFocus||techFilter||techQuery)?`<button class="btn ghost" style="padding:2px 9px;font-size:12px" onclick="techQuery='';clearTechView()" title="Clear search, highlight & filter">✕ Clear</button>`:''}
        <button class="btn ghost" style="padding:2px 9px" onclick="zoomTech(1/1.2)" title="Zoom out (−)">−</button>
        <span class="dim" style="font-size:12px;width:40px;text-align:center">${Math.round(techZoom*100)}%</span>
        <button class="btn ghost" style="padding:2px 9px" onclick="zoomTech(1.2)" title="Zoom in (+)">+</button>
        <button class="btn ghost" style="padding:2px 9px;font-size:12px" onclick="resetTechZoom()" title="Reset (0)">Reset</button>
        <button class="btn ghost" style="padding:2px 9px;font-size:12px" onclick="toggleTechExpand()" title="Pop out to full screen">${techExpanded?'⛶ Close':'⛶ Pop out'}</button>
        <span class="dim" style="font-size:11px;margin-left:4px">drag = pan · scroll = zoom</span>
      </div>
    </div>
    <svg viewBox="0 0 ${L.W} ${L.H}" width="${zw}" height="${zh}" xmlns="http://www.w3.org/2000/svg" style="max-width:none;display:block" onclick="if(event.target.tagName==='svg'||event.target.tagName==='rect'&&!event.target.closest('g'))clearTechFocus()">${bands}${edges}${nodes}</svg>`;
  el.classList.toggle('expanded', techExpanded); // pop-out full-screen state
  // #31 Slice 2: amber glow on the just-unlocked tech node
  if(_lastUnlockedTech){ const tg=el.querySelector('#tn-'+_lastUnlockedTech); if(tg){ tg.classList.add('tech-just-unlocked'); tg.addEventListener('animationend',()=>{ tg.classList.remove('tech-just-unlocked'); _lastUnlockedTech=null; },{once:true}); } else { _lastUnlockedTech=null; } }
  // wire wheel-to-zoom + grab-to-pan once (the pane div persists across re-renders; only innerHTML changes)
  if(!el._zoomWired){
    el._zoomWired=true;
    el.addEventListener('wheel', function(e){ e.preventDefault(); zoomTech(e.deltaY<0?1.12:1/1.12); }, {passive:false});
    // grab-to-pan: press the canvas and drag to move around the tree, like grabbing a map
    let dragging=false, moved=false, sx=0, sy=0, sl=0, st=0;
    el.addEventListener('mousedown', function(e){
      if(e.button!==0 || e.target.closest('button')) return; // left-drag only; let toolbar buttons work
      dragging=true; moved=false; sx=e.clientX; sy=e.clientY; sl=el.scrollLeft; st=el.scrollTop;
      el.classList.add('grabbing');
    });
    window.addEventListener('mousemove', function(e){
      if(!dragging) return;
      const dx=e.clientX-sx, dy=e.clientY-sy;
      if(Math.abs(dx)>3 || Math.abs(dy)>3) moved=true;
      el.scrollLeft=sl-dx; el.scrollTop=st-dy;
    });
    window.addEventListener('mouseup', function(){ if(dragging){ dragging=false; el.classList.remove('grabbing'); } });
    // a drag that actually panned must not also select the node it ended on (capture beats the node's onclick)
    el.addEventListener('click', function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); moved=false; } }, true);
  }
}
function selectResearch(id){ state.selectedResearch=id; techFocus=id; render(); }
// hover tooltip: describe a tech, its benefits/modifiers, and a real-world example
const UNLOCK_LABELS={crew:'crewed missions',les:'launch-escape system',eclss:'advanced life support (ECLSS)',lunar:'cislunar / lunar missions',mars:'Mars missions',depot:'LEO propellant depot',lander:'two-stage lunar lander',assembly:'orbital assembly & docking',auto_dock:'automated rendezvous & docking',recovery:'first-stage recovery (reuse)',rad_shield:'deep-space radiation shielding',isru_moon:'lunar ISRU (in-situ propellant)',isru_mars:'Mars ISRU (Sabatier methalox)',isru_belt:'asteroid-belt ISRU'};
// CE3(b): a one-line readout of the branch-affinity effect on this node's R&D price
function branchAffinityNote(r){
  if(!r||!r.track) return '';
  const mult=branchAffinityMult(r.track), pct=Math.round((mult-1)*100);
  if(pct===0) return '';
  const cheaper=pct<0, aff=trackAffinity(r.track);
  const why=cheaper ? `${aff} node${aff===1?'':'s'} of ${r.track} focus` : `behind your strongest track`;
  return `<div class="dim" style="font-size:12px;margin:-2px 0 10px;color:${cheaper?'var(--ok,#4ade80)':'var(--bad,#f87171)'}">
    ${cheaper?'▼':'▲'} Branch affinity: <b>${cheaper?'':'+'}${pct}%</b> R&D cost — ${why}.</div>`;
}
function techModifierText(r){
  const e=r.effect||{}, bits=[];
  if(e.engine && ENGINES[e.engine]){ const en=ENGINES[e.engine]; bits.push(`${en.truth==='speculative'?truthBadge('speculative')+' Modeled game specification — ':''}Unlocks engine — <b>${en.name}</b> (${en.prop}, Isp ${en.ispVac}s vac, ${en.thrustVac} kN)`); }
  if(e.engines){ e.engines.filter(id=>ENGINES[id]).forEach(id=>{ const en=ENGINES[id]; bits.push(`${en.truth==='speculative'?truthBadge('speculative')+' Modeled game specification — ':''}Unlocks engine — <b>${en.name}</b> (${en.prop}, Isp ${en.ispVac}s vac, ${en.thrustVac} kN)`); }); }
  if(e.isp) bits.push(`<b>+${Math.round(e.isp*100)}% Isp</b> on the launch vehicle (more Δv)`);
  if(e.thrust) bits.push(`<b>+${Math.round(e.thrust*100)}% liftoff thrust</b> (higher TWR)`);
  if(e.reliability) bits.push(`<b>+${Math.round(e.reliability*100)}%</b> launch reliability`);
  if(e.hazard){ const H=e.hazard, W={deep:'on deep-space flights',nuclear:'with a nuclear transfer engine',ntr:'with a nuclear-thermal transfer engine',solar_electric:'with a solar-electric transfer engine',hydrolox_transfer:'with a hydrolox transfer engine',methalox_lv:'with methalox launch engines'}; bits.push(`<b>−${Math.round((1-H.mult)*100)}%</b> ${(SUBSYS_LABEL[H.sub]||H.sub).toLowerCase()} failure risk${H.when?' '+(W[H.when]||''):''} — counts even at the reliability cap`); }
  if(e.sigma) bits.push(`Structural coefficient σ → <b>${e.sigma}</b> (lighter tanks, better mass ratio)`);
  if(e.buildCostCut) bits.push(`<b>−${Math.round(e.buildCostCut*100)}%</b> vehicle build cost`);
  if(e.launchCostCut) bits.push(`<b>−${Math.round(e.launchCostCut*100)}%</b> launch-ops cost`);
  if(e.buildTimeCut) bits.push(`<b>−${e.buildTimeCut}</b> mo build time (industrial cadence)`);
  if(e.lsRecovery) bits.push(`<b>+${Math.round(e.lsRecovery*100)}%</b> life-support recycling (less consumable mass)`);
  if(e.sciYield) bits.push(`<b>+${Math.round(e.sciYield*100)}%</b> mission science yield`);
  if(e.unlock) bits.push(`Unlocks — <b>${UNLOCK_LABELS[e.unlock]||e.unlock}</b>`);
  if(isLeveledTech(r.id)){ const d=TECH_LEVELS[r.id]; const per=Object.entries(d.per||{}).map(([k,v])=>`+${Math.round(v*100)}% ${k}`).join(', '); bits.push(`Leveled technology — keep investing: <b>${per} per level</b>, up to L${d.max}`); }
  if(techParts(r.id).length) bits.push(`New parts — <b>${esc(techPartNames(r.id))}</b>`); techPartGains(r.id).forEach(t=>bits.push(esc(t)));
  if(!bits.length) bits.push('Capability/maturity prerequisite — gates later technologies and missions.');
  return bits;
}
function techTooltipHTML(r){
  const st=researchNodeState(r), tr=TRACKS.find(t=>t.key===r.track)||{};
  const stTag={done:'researched',active:'in progress',available:'available',locked:'locked'}[st];
  const meta = st==='active' ? `${fmtTimeLeft(state.activeResearch.monthsLeft)} left` : `${fM(rdCostOf(r))}${sciGateCost(r)?` · ${sciGateCost(r)} ⚛`:''} · ${r.months} mo`;
  const mods=techModifierText(r);
  const reqNames=r.req.map(q=>(RESEARCH.find(x=>x.id===q)||{}).name).filter(Boolean).join(', ');
  const gate=r.reqMissionDone?(MISSIONS.find(m=>m.id===r.reqMissionDone)||{}).name:null;
  const levelLine=(st==='done'&&isLeveledTech(r.id))?`<div class="tt-mod" style="color:var(--ignite)">Current level: <b>${techLevel(r.id)} / ${TECH_LEVELS[r.id].max} · ${techLevelName(r.id)}</b></div>`:'';
  const kind=researchKind(r);
  return `<div class="tt-head"><span class="tt-name">${r.name}</span><span class="tt-chip" style="color:${tr.color};border-color:${tr.color}">${tr.label||''}</span></div>
    <div class="tt-status">${stTag} · ${meta} · <span class="rk rk-${kind}" style="color:${kind==='option'?'var(--ignite)':'inherit'}">${RESEARCH_KIND_LABEL[kind]}</span></div>
    ${r.option?`<div class="tt-mod" style="color:var(--ignite)">★ ${esc(r.option)}</div>`:''}${r.gate?`<div class="tt-mod">▸ Unlocks: ${esc(r.gate)}</div>`:''}
    <div class="tt-mods">${mods.map(m=>`<div class="tt-mod">▸ ${m}</div>`).join('')}${levelLine}</div>
    <div class="tt-desc">${r.desc}</div>
    ${(reqNames||gate)?`<div class="tt-req">Requires: ${[reqNames,gate?`fly <b>${gate}</b>`:null].filter(Boolean).join(' · ')}</div>`:''}`;
}
function showTechTip(e,id){
  const r=RESEARCH.find(x=>x.id===id); const tip=$('techTip'); if(!r||!tip) return;
  tip.innerHTML=techTooltipHTML(r); tip.classList.remove('hidden'); moveTechTip(e);
}
function moveTechTip(e){
  const tip=$('techTip'); if(!tip||tip.classList.contains('hidden')) return;
  const pad=14, w=tip.offsetWidth, h=tip.offsetHeight, vw=window.innerWidth, vh=window.innerHeight;
  let x=e.clientX+pad, y=e.clientY+pad;
  if(x+w>vw-8) x=e.clientX-w-pad;            // flip left near the right edge
  if(y+h>vh-8) y=Math.max(8, vh-h-8);        // clamp above the bottom edge
  tip.style.left=x+'px'; tip.style.top=y+'px';
}
function hideTechTip(){ const tip=$('techTip'); if(tip) tip.classList.add('hidden'); }
function renderResearchDetail(){
  const el=$('researchDetail'); if(!el) return;
  let id=state.selectedResearch;
  if(!id || !RESEARCH.find(x=>x.id===id)){ id=(state.activeResearch&&state.activeResearch.id) || (RESEARCH.find(r=>researchNodeState(r)==='available')||RESEARCH[0]).id; state.selectedResearch=id; }
  const r=RESEARCH.find(x=>x.id===id), st=researchNodeState(r);
  const busy=!!state.activeResearch;
  const reqNames=r.req.map(q=>RESEARCH.find(x=>x.id===q).name).join(', ');
  const gateName=r.reqMissionDone?MISSIONS.find(m=>m.id===r.reqMissionDone).name:null;
  let action;
  if(st==='done' && isLeveledTech(id)){
    const d=TECH_LEVELS[id], lvl=techLevel(id), maxed=lvl>=d.max;
    const chk=canUpgradeTech(id), cost=techUpgradeCost(id);
    const perLine=Object.entries(d.per||{}).map(([k,v])=>`+${Math.round(v*100)}% ${k}`).join(' · ');
    const curBonus=Object.entries(d.per||{}).map(([k,v])=>`+${Math.round(v*(lvl-1)*100)}% ${k}`).join(' · ');
    action=`<div class="metric" style="margin-bottom:8px"><div class="k">Tech level</div><div class="v" style="color:var(--ignite)">${lvl} / ${d.max} · ${techLevelName(id)}</div></div>
      <div class="dim" style="font-size:12px;margin-bottom:8px">A leveled technology — keep investing to advance it. Each level: <b>${perLine}/level</b>${lvl>1?` · current bonus from this tech: <b style="color:var(--ok)">${curBonus}</b>`:''}.</div>
      ${maxed
        ? `<button class="btn" disabled style="width:100%">✓ ${techLevelName(id)} — max level (${d.max})</button>`
        : `<button class="launch" style="width:100%" onclick="upgradeTech('${id}')" ${chk.ok?'':'disabled'}>${chk.ok?`Upgrade → ${(d.names&&d.names[lvl])||('Level '+(lvl+1))} · ${fM(cost)} · ${d.months} mo`:chk.why}</button>${(!chk.ok&&state.money<cost)?affordWidgetHTML(cost):''}`}`;
  }
  else if(st==='done') action=`<button class="btn" disabled style="width:100%">✓ Researched</button>`;
  else if(st==='active'){
    const rc=rushCost(state.activeResearch.rushed||0), canRush=state.activeResearch.monthsLeft>1 && state.money>=rc;
    const sc=sciRushCost(state.activeResearch.sciRushed||0), canSci=state.activeResearch.monthsLeft>1 && (state.science||0)>=sc;
    action=`<button class="btn" disabled style="width:100%;margin-bottom:6px">${fmtTimeLeft(state.activeResearch.monthsLeft)} left</button>
      <button class="btn ghost" style="width:100%;font-size:12px;margin-bottom:5px" onclick="rushResearch()" ${canRush?'':'disabled'}>Rush −1 mo (${fM(rc)})</button>
      <button class="btn ghost" style="width:100%;font-size:12px" onclick="applyScience()" ${canSci?'':'disabled'}>Apply science −1 mo (${sc} ⚛)</button>`;
  } else {
    const afford=state.money>=rdCostOf(r), sciNeed=sciGateCost(r), sciOk=sciGateMet(r), ok=st==='available'&&afford&&sciOk&&!busy;
    const why = busy?'Another project is in progress':(st==='era'?`Not yet — ${eraName(r.eraMin)} era technology`:(st!=='available'?'Prerequisites not met':(!afford?'Not enough capital':(!sciOk?`Needs ${sciNeed} ⚛ (have ${Math.round(state.science||0)})`:''))));
    const sciTag = sciNeed?` · ${sciNeed} ⚛`:'';
    action=`<button class="launch" style="width:100%" onclick="buyResearch('${r.id}')" ${ok?'':'disabled'}>${ok?`Research · ${fM(rdCostOf(r))}${sciTag} · ${r.months} mo`:why}</button>${(st==='available'&&!busy&&!afford)?affordWidgetHTML(rdCostOf(r)):''}${crashButtonHTML(r,busy,'width:100%;margin-top:6px')}`;
  }
  const stateTag={done:'<span class="pill ok">researched</span>',active:'<span class="pill active">in progress</span>',available:'<span class="pill">available</span>',locked:'<span class="pill lock">locked</span>',era:'<span class="pill lock">not yet invented</span>'}[st]||''; // 'era' was missing: the title read "… undefined"
  const debtBanner = relDebt()>0 ? `<div class="flag bad" style="margin-bottom:8px">⚠ Cut-corner penalty: −${Math.round(relDebt()*100)}% reliability on every vehicle, from pushing a flawed project through a past setback. It's permanent — weigh the schedule against the risk next time.</div>` : '';
  // #14: pin/unpin this node as the standing planning goal — works on locked nodes too (that's the
  // point: plan toward something several prereqs away and see the whole path highlighted).
  const isGoal=state.researchGoal===r.id;
  const goalBtn = st==='done' ? '' : `<button class="btn ghost" style="width:100%;margin-top:8px;font-size:12px" onclick="pinResearchGoal('${r.id}')">${isGoal?'📌 Pinned as goal — unpin':'📌 Pin as goal'}</button>`;
  el.innerHTML=`${debtBanner}<div class="mission-tag">Technology</div>
    <div class="mission-name" style="font-size:16px">${r.name} ${stateTag} <span class="pill rk rk-${researchKind(r)}" style="font-size:11px;${researchKind(r)==='option'?'color:var(--ignite);border-color:var(--ignite)':''}">${RESEARCH_KIND_LABEL[researchKind(r)]}</span></div>
    ${r.option?`<div class="rk-option" style="margin:6px 0;padding:4px 8px;border-left:3px solid var(--ignite);font-size:12px"><b style="color:var(--ignite)">★ New option:</b> ${esc(r.option)}</div>`:''}
    ${r.gate?`<div class="rk-gate" style="margin:6px 0;padding:4px 8px;border-left:3px solid var(--line);font-size:12px"><b>Unlocks:</b> ${esc(r.gate)}</div>`:''}
    <div class="tt-mods adv-only" style="margin:8px 0 10px">${techModifierText(r).map(m=>`<div class="tt-mod">▸ ${m}</div>`).join('')}</div>
    <div class="sub" style="margin:8px 0 10px">${r.desc}</div>
    ${techPartsHTML(r.id)}
    <div class="metrics" style="margin-bottom:10px">
      <div class="metric"><div class="k">Cost</div><div class="v">${fM(rdCostOf(r))}</div></div>
      <div class="metric"><div class="k">Duration</div><div class="v">${r.months} mo</div></div>
      ${sciGateCost(r)?`<div class="metric"><div class="k">Science</div><div class="v" style="color:var(--readout)">${sciGateCost(r)} ⚛</div></div>`:''}
    </div>
    ${branchAffinityNote(r)}
    ${(reqNames||gateName)?`<div class="dim" style="font-size:12px;margin-bottom:10px">Requires: ${[reqNames, gateName?`fly <b>${gateName}</b>`:null].filter(Boolean).join(' · ')}</div>`:''}
    ${action}
    ${goalBtn}`;
}
// confirm/Research action bar shown inside the tech-tree card, so it's always in the
// same area as the tree (not only in the right-hand detail panel)
function renderTechAction(){
  const el=$('techAction'); if(!el) return;
  const nextR=state.researchNext?RESEARCH.find(x=>x.id===state.researchNext):null;
  if(state.researchNext && !nextR) state.researchNext=null; // stale id (tech-tree changed under it) — drop silently
  const nextRow=nextR?`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:5px 11px;margin-top:6px;border:1px dashed var(--line);border-radius:6px;font-size:12px">
      <span class="dim">Next up:</span><span style="font-weight:600">${nextR.name}</span><span class="dim">— auto-starts once ${state.activeResearch?'this project finishes and it\'s':'it\'s'} affordable/unlocked</span>
      <span style="flex:1;min-width:8px"></span><button class="btn ghost" style="font-size:11px;padding:2px 8px" onclick="clearResearchNext()">✕ Clear</button>
    </div>`:'';
  const r=RESEARCH.find(x=>x.id===state.selectedResearch);
  if(!r){ el.innerHTML=nextRow; return; }
  const st=researchNodeState(r), busy=!!state.activeResearch;
  const isQueued=state.researchNext===r.id;
  let btn;
  if(st==='done') btn=`<button class="btn" disabled>✓ Researched</button>`;
  else if(st==='active') btn=`<button class="btn" disabled>${fmtTimeLeft(state.activeResearch.monthsLeft)} left</button>`;
  else if(busy){
    // I5: a project's already running — offer to queue this one as next instead of a disabled Research button.
    btn=isQueued
      ? `<button class="btn ghost" disabled>📋 Queued next</button>`
      : `<button class="btn ghost" onclick="queueResearchNext('${r.id}')">📋 Queue next</button>`;
  } else{
    const afford=state.money>=rdCostOf(r), sciNeed=sciGateCost(r), sciOk=sciGateMet(r), ok=st==='available'&&afford&&sciOk;
    const why=st==='era'?`Not yet — ${eraName(r.eraMin)} era technology`:(st!=='available'?'Prerequisites not met':(!afford?'Not enough capital':(!sciOk?`Needs ${sciNeed} ⚛ (have ${Math.round(state.science||0)})`:'')));
    const sciTag=sciNeed?` · ${sciNeed} ⚛`:'';
    btn=`<button class="launch" onclick="buyResearch('${r.id}')" ${ok?'':'disabled'}>${ok?`Research · ${fM(rdCostOf(r))}${sciTag} · ${r.months} mo`:why}</button>${(st==='available'&&!afford)?affordWidgetHTML(rdCostOf(r)):''}${crashButtonHTML(r,false,'')}`;
  }
  const tag={done:'researched',active:'in progress',available:'available',locked:'locked',era:'not yet invented'}[st];
  el.innerHTML=`<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 11px;border:1px solid var(--line);border-radius:6px;background:var(--panel2)">
    <span style="font-weight:600">${r.name}</span><span class="dim" style="font-size:12px">${tag}</span>
    <span style="flex:1;min-width:8px"></span>${btn}</div>${nextRow}`;
}
function renderRnd(){
  setHTML($('researchLead'),researchLeadHTML());
  renderTechTree();
  renderTechFilters();
  renderTechAction();
  renderResearchDetail();
  renderDivisions();
  renderPartnerships();
}
// #4: Research Divisions panel — quality drives per-track research speed
function renderDivisions(){
  const box=$('divisionsCard'); if(!box) return;
  const activeDiv = state.activeResearch ? divisionForResearch(RESEARCH.find(r=>r.id===state.activeResearch.id)) : null;
  const cards=DIVISIONS.map(d=>{
    const s=divisionState(d.id), q=divisionQuality(d.id), bonus=Math.round(q*DIV_SPEED_MAX*100);
    const chk=canTrainDivision(d.id), cost=divisionTrainCost(d.id), maxed=s.skill>=1;
    const isActive=activeDiv===d.id, expanded=divisionCapitalized(d.id);
    const mColor=s.morale>=70?'var(--ok)':s.morale>=40?'var(--warn)':'var(--bad)';
    const trackChips=d.tracks.map(t=>{const tr=TRACKS.find(x=>x.key===t)||{};return `<span class="pill" style="color:${tr.color};border-color:${tr.color}">${tr.label||t}</span>`;}).join(' ');
    const bar=(label,val,col)=>`<div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span style="font-size:12px;color:var(--dim);width:46px">${label}</span><div style="flex:1;height:5px;background:var(--panel2);border-radius:3px;overflow:hidden"><div style="height:100%;width:${Math.round(val)}%;background:${col}"></div></div><span style="font-family:var(--mono);font-size:12px;color:${col};width:30px;text-align:right">${Math.round(val)}</span></div>`;
    return `<div class="card" style="background:var(--panel2);margin-bottom:10px;${isActive?'border-color:var(--ignite)':''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div class="mission-name" style="font-size:14px;margin:0">${d.name} ${expanded?'<span class="pill ok" style="font-size:11px">expanded · $0.25M/mo</span>':'<span class="pill" style="font-size:11px">core team · included</span>'} ${isActive?'<span class="pill active" style="font-size:11px">researching</span>':''}</div>
        <div style="text-align:right"><div class="dim" style="font-size:11px">R&D speed</div><div style="font-family:var(--mono);color:var(--ok)">+${bonus}%/mo</div></div>
      </div>
      <div style="margin:4px 0 2px">${trackChips}</div>
      <p class="muted" style="font-size:12px;margin:4px 0 2px">${d.blurb}</p>
      <div class="adv-only">
      ${bar('Skill', s.skill*100, 'var(--readout)')}
      ${bar('Experience', divisionExpLevel(d.id)*100, 'var(--ignite)')}
      ${bar('Morale', s.morale, mColor)}
      </div>
      <button class="btn" style="width:100%;margin-top:8px;font-size:12px" onclick="requestDivisionTraining('${d.id}')" ${chk.ok?'':'disabled'}>${maxed?'✓ Fully trained':`${chk.ok?`Train (+${Math.round(DIV_TRAIN_SKILL*100)}% skill · ${fM(cost)})`:chk.why} · ${chk.disclosure}`}</button>
      ${(!maxed&&!chk.ok&&state.money<cost)?affordWidgetHTML(cost):''}
    </div>`;
  }).join('');
  box.innerHTML=`${synergiesStripHTML()}<h2>Research Divisions <span class="pill">${DIVISIONS.length} teams</span></h2>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">Each division begins as a core team covered by base overhead. Experience and morale improve quality without adding cost. The first explicit training investment expands that team and adds <b>${fM(EMPIRE_DIV_OPEX)}/month</b> in standing operations; its confirmation shows the exact commitment before spending.</p>
    ${cards}`;
}

// #6: Research Partnerships panel — outside institutions that accelerate a research track
function renderPartnerships(){
  const box=$('partnershipsCard'); if(!box) return;
  const active=(state.partnerships||[]);
  const activeTrack = state.activeResearch ? (RESEARCH.find(r=>r.id===state.activeResearch.id)||{}).track : null;
  const cards=PARTNERS.map(p=>{
    const on=partnerActive(p.id), chk=canFormPartnership(p.id);
    const boosting = on && activeTrack && p.tracks.indexOf(activeTrack)>=0;
    const trackChips=p.tracks.map(t=>{const tr=TRACKS.find(x=>x.key===t)||{};return `<span class="pill" style="color:${tr.color};border-color:${tr.color};font-size:11px">${tr.label||t}</span>`;}).join(' ');
    const btn = on
      ? `<button class="btn ghost" style="width:100%;margin-top:8px;font-size:12px" onclick="dissolvePartnership('${p.id}')">Dissolve — ends the −${fM(p.upkeep)}/mo upkeep</button>`
      : `<button class="btn" style="width:100%;margin-top:8px;font-size:12px" onclick="formPartnership('${p.id}')" ${chk.ok?'':'disabled'}>${chk.ok?`Partner — ${fM(p.setup)} setup · −${fM(p.upkeep)}/mo`:chk.why}</button>`;
    return `<div class="card" style="background:var(--panel2);margin-bottom:10px;${on?'border-color:var(--dom-research)':''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div class="mission-name" style="font-size:14px;margin:0">${p.name} ${on?'<span class="pill ok" style="font-size:11px">active</span>':''}${boosting?' <span class="pill active" style="font-size:11px">boosting now</span>':''}</div>
        <div style="text-align:right"><div class="dim" style="font-size:11px">R&amp;D speed</div><div style="font-family:var(--mono);color:var(--dom-research)">+${Math.round(p.speed*100)}%</div></div>
      </div>
      <div style="margin:4px 0 2px">${trackChips}</div>
      <p class="muted" style="font-size:12px;margin:4px 0 2px">${p.blurb}</p>
      ${btn}
    </div>`;
  }).join('');
  box.innerHTML=`<h2><span class="dom-dot" style="background:var(--dom-research)"></span>Research Partnerships <span class="pill">${active.length}/${PARTNERSHIP_CAP} active</span>${partnershipUpkeep()>0?` <span class="pill" style="font-size:11px">−${fM(partnershipUpkeep())}/mo</span>`:''}</h2>
    <p class="muted" style="font-size:12px;margin:-4px 0 10px">Partner with outside institutions to accelerate a research <b>track</b> — a setup fee plus ongoing upkeep buys a standing R&amp;D-speed boost on their tracks (stacks with engineers + divisions, capped at +${Math.round(PARTNER_SPEED_CAP*100)}%). Hold up to <b>${PARTNERSHIP_CAP}</b> at once: back the fronts your program needs now, and dissolve them when the work is done.</p>
    ${cards}`;
}
function tlStripPlain(s){ return (s||'').replace(/<[^>]*>/g,''); }
function tlStrip(s){ return esc(tlStripPlain(s)); }
function tlAttr(s){ return tlStrip(s); }
// Forward-looking items derived from state (not stored in state.log): active R&D, in-progress
// builds, and a committed launch window. These ride at the front of the timeline as "UPCOMING".
function upcomingEvents(){
  const out=[];
  const ar=state.activeResearch;
  if(ar){ const r=RESEARCH.find(x=>x.id===ar.id); if(r) out.push({icon:'⚛', msg:`R&D: ${r.name} · ${fmtTimeLeft(ar.monthsLeft)} left`, nav:'rnd', cat:'research'}); }
  (state.buildQueue||[]).forEach(o=>{ out.push({icon:'🔧', msg:(o.started?`Build: ${o.missionName||o.name} · ${fmtTimeLeft(o.monthsLeft)} left`:`Queued: ${o.missionName||o.name}`), nav:'command', cat:'launch'}); });
  const cw=state.committedWindow;
  if(cw){ const m=missionById(cw.missionId); out.push({icon:'🪟', msg:`Window: ${m?m.name:cw.missionId} opens ${dayToDate(cw.abs)}`, nav:'map', cat:'launch'}); }
  return out;
}
// #29: coarse topic buckets for the timeline's category filter + per-entry icon. Heuristic
// text-sniffing, same spirit/precision as logNav below (not meant to be perfectly exhaustive —
// good enough for a filter). Checked most-specific-first so overlapping substrings (e.g. a
// mission "SUCCESS" line that also happens to mention "crew") land in the right bucket.
const TL_CATEGORIES=[
  {id:'all',      label:'All'},
  {id:'launch',   label:'Launches',       icon:svgIcon('launch')},
  {id:'research', label:'Research',       icon:svgIcon('research')},
  {id:'economy',  label:'Economy',        icon:'$'},
  {id:'rivals',   label:'Rivals',         icon:svgIcon('rivals')},
  {id:'crew',     label:'Crew',           icon:svgIcon('crew')},
  {id:'infra',    label:'Infrastructure', icon:svgIcon('infra')},
];
function logCategory(e){
  if(e.kind==='rival') return 'rivals';
  const s=tlStripPlain(e.msg);
  if(/R&D (complete|started|rush|SETBACK)|BREAKTHROUGH|breakthrough|Applied .* science to|Inquiry into|inquiry reliability credit/i.test(s)) return 'research';
  if(/\bhired\b|\bcommended\b|training invested|promoted to head of|quit due to low morale|\bpoached\b|Raise (given|invested)|angling for a raise|let go\. Monthly burn|radiation limit|absorbed .* radiation|is on a mission — they can be assigned|costly mistake.*morale|Astronaut .*(lost|retired)/i.test(s)) return 'crew';
  if(/yard — (manufacturing|fabricating)|expanded to (level|\d+ modules)|resupplied|resupply (shipment|delayed|expedited)|auto-resupply|: \w.* docked|established — your first permanent presence|abandoned — the outpost|evacuated and mothballed|power-starved|Standing production|Blueprint: all ports/i.test(s)) return 'infra';
  if(/SUCCESS|FAILURE|CATASTROPHE|ABORTED IN FLIGHT|LOST IN DEEP SPACE|RESCUED|Scooped|Rescue (launched|fell)|Mandate (accepted|declined|fulfilled|FAILED|offered)|Special contract|Launch committed|Manufacturing — (queued|cancelled|scrapped|rolled out)|static fire|Committed to the .* window|setback|reworked properly|flaw unresolved/i.test(s)) return 'launch';
  if(/Signed |Partnership (formed|dissolved|with)|contract (expired|has run)|royalt|Market —|Supply —|Sold .* propellant|Bought .* propellant|doctrine declared|Doctrine drift|bridge loan|Treasury (critical|warning)/i.test(s)) return 'economy';
  return 'other';
}
// Where clicking a past log entry should jump: explicit entry.nav wins, else infer from the text.
function logNav(e){
  if(e.nav) return e.nav;
  const s=tlStripPlain(e.msg);
  if(/R&D|research|breakthrough|σ|Isp|thrust/i.test(s)) return 'rnd';
  if(e.kind==='rival') return 'command';
  if(/SUCCESS|FAILURE|LOST|RESCUED|CATASTROPHE|reached|achieved|delivered|rolled out|crew/i.test(s)) return 'command';
  if(/facilit|outpost|depot|station|module|royalt/i.test(s)) return 'command';
  return null;
}
function timelineGo(nav){ if(nav) setTab(nav); }
// #29: category-filter pills + collapse toggle, rendered above the timeline strip itself.
function renderTlControls(){
  const box=$('tlControls'); if(!box) return;
  const filters=TL_CATEGORIES.map(c=>`<span class="tl-filter${_tlFilter===c.id?' active':''}" onclick="setTlFilter('${c.id}')" title="Show only ${c.label.toLowerCase()} entries">${c.icon?c.icon+' ':''}${c.label}</span>`).join('');
  const toggle=`<span class="tl-collapse" onclick="toggleTlCollapse()" title="${_tlCollapsed?'Expand':'Collapse'} the timeline strip">${_tlCollapsed?'▸ Show log':'▾ Hide log'}</span>`;
  box.classList.toggle('tl-one-line', !!_tlCollapsed);
  if(_tlCollapsed){ box.innerHTML=tlLatestLineHTML()+toggle; return; } // layout pass: one line — the newest entry, then expand
  box.innerHTML=filters+toggle;
}
// The collapsed log's single line: today's date and the newest entry, clickable to its home screen.
function tlLatestLineHTML(){
  const l=(state&&state.log||[])[0];
  if(!l) return `<span class="tl-latest dim">${dateStr()} · No flights or events yet — advance time or fly a mission.</span>`;
  const nav=logNav(l), icon=TL_CAT_ICON[logCategory(l)]||TL_CAT_ICON.other;
  return `<span class="tl-latest${nav?' clk':''}" ${nav?`onclick="timelineGo('${nav}')"`:''} title="${tlAttr(l.msg)}"><b>${dateStr()}</b> · ${l.when&&l.when!==dateStr()?esc(String(l.when))+' · ':''}${icon} ${tlStrip(l.msg)}</span>`;
}
// Always-visible flight & ops timeline: leading date, then UPCOMING items, then the recent log
// (newest first). Each chip jumps to a relevant screen when it has a navigation target.
function renderLog(){
  renderTlControls();
  const box=$('opsTimeline'); if(!box) return;
  // E0.3 Slice 2: box.innerHTML='' below resets scrollTop to 0 in a real browser even when the
  // rebuilt content is identical to what was there — capture/restore across every exit path (both
  // early returns below and the normal fall-through) so scrolling the log during a time-warp tick
  // doesn't get yanked back to the top on the next render. This function builds real DOM nodes via
  // appendChild rather than a single html string, so it can't route through setHTML()'s
  // string-memoize path — this is a scroll-only fix, not a churn-reduction one.
  const _scrollTop=box.scrollTop;
  try{
    box.classList.toggle('collapsed', _tlCollapsed);
    box.innerHTML='';
    // #31 Slice 3: slide in the newest chip when a new entry is added
    const hasNew=state.log.length>_prevLogLength; _prevLogLength=state.log.length;
    if(_tlCollapsed) return; // controls stay interactive; the strip itself is display:none
    const d=document.createElement('div'); d.className='tl-date'; d.innerHTML=`<small>DATE</small>${dateStr()}`; box.appendChild(d);
    const up=upcomingEvents().filter(u=>_tlFilter==='all'||u.cat===_tlFilter);
    up.forEach(u=>{ const c=document.createElement('div'); c.className='tl-chip next'+(u.nav?' clk':'');
      c.innerHTML=`<span class="tl-when">UPCOMING</span><span class="tl-msg" title="${tlAttr(u.msg)}">${u.icon} ${tlStrip(u.msg)}</span>`;
      if(u.nav) c.onclick=()=>timelineGo(u.nav); box.appendChild(c); });
    if(up.length){ const sep=document.createElement('div'); sep.className='tl-sep'; sep.textContent='◂ NOW'; box.appendChild(sep); }
    const entries=state.log.filter(l=>_tlFilter==='all'||logCategory(l)===_tlFilter);
    if(!entries.length){ const e=document.createElement('div'); e.className='tl-empty';
      e.textContent=state.log.length?'No entries in this category yet.':'No flights or events yet — advance time or fly a mission.'; box.appendChild(e); return; }
    let firstLogChip=true;
    entries.slice(0,_tlVisible).forEach(l=>{ const nav=logNav(l); const icon=TL_CAT_ICON[logCategory(l)]||TL_CAT_ICON.other;
      const c=document.createElement('div'); c.className='tl-chip '+(l.kind||'note')+(nav?' clk':'')+(hasNew&&firstLogChip&&l===state.log[0]?' tl-chip-new':'');
      firstLogChip=false;
      c.innerHTML=`<span class="tl-when">${l.when}</span><span class="tl-msg" title="${l.detail?tlAttr(l.msg)+'\n\n'+esc(l.detail):tlAttr(l.msg)}">${icon} ${tlStrip(l.msg)}</span>`; // E1.5: append the failure causal chain (if any) to the existing message tooltip
      if(nav) c.onclick=()=>timelineGo(nav); box.appendChild(c); });
    if(entries.length>_tlVisible){ const more=document.createElement('button'); more.className='btn ghost tl-more';
      more.textContent=`Show older · ${entries.length-_tlVisible} remaining`; more.onclick=showOlderLog; box.appendChild(more); }
  } finally {
    box.scrollTop=_scrollTop;
  }
}
