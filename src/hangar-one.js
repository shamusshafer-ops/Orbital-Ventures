/* ---------- OV-B4: the hangar is the one builder ----------
   Stages and Outside build in 3D. The two other tabs hold cards the page already had (what the rocket carries; paint, parts and saved designs):
   the same live cards, moved here, so there is one of each. Without 3D they stay on the page, with the stage sliders. */
const HANGAR_CARDS={load:['freeCard','craftCard','transferCard','landerCard','crewCard','powerCard'],keep:['blueprintsCard','partsCard','liveryCard']};
const hangarCardTab=()=>hangar&&hangar.mode==='build'&&HANGAR_CARDS[hangar.tab]?hangar.tab:null;
function hangarTabsHTML(){
  const at=hangar&&hangar.tab||'stack', T=[['stack','Stages'],...(outKit()?[['out','Outside']]:[]),['load','Payload'],['keep','Look and saved']];
  return `<div class="shop-tabs">${T.map(([id,t])=>`<button type="button" class="${at===id?'on':''}" aria-pressed="${at===id}" onclick="hangarTab('${id}')">${t}</button>`).join('')}</div>`;
}
function hangarCardsIn(){ // take the cards off the page
  const box=$('hangarCards'); if(!box||!box.querySelector) return; for(const [tab,ids] of Object.entries(HANGAR_CARDS)){ const into=box.querySelector(`[data-cards="${tab}"]`); for(const id of ids){ const c=$(id); if(c&&c.parentNode!==into){ c._home=c.parentNode; into.appendChild(c); } } }
}
function hangarCardsOut(){ for(const id of Object.values(HANGAR_CARDS).flat()){ const c=$(id); if(c&&c._home){ c._home.appendChild(c); c._home=null; } } }
function hangarCardsShow(){
  const box=$('hangarCards'), P=$('hangarParts'); if(!box||!box.querySelector) return; const tab=hangarCardTab(); box.hidden=!tab; if(hangar.mode==='build') P.hidden=!!tab; if(!tab) return;
  hangarFill($('hangarCardTabs'),hangarTabsHTML()+(tab==='load'?hangarLoadHTML():'')); for(const d of box.querySelectorAll('[data-cards]')) d.hidden=d.dataset.cards!==tab;
}
function hangarLoadHTML(){ const m=curMission(); if(!m) return ''; if(m.free||HANGAR_CARDS.load.some(id=>{ const c=id!=='freeCard'&&$(id); return c&&!c.classList.contains('hidden'); })) return ''; return `<p class="dim">The customer brings ${m.payload?`${m.payload} t of cargo`:'the cargo'}. Nothing on top is yours to build for this job.</p>`; }

/* ---- the stage a chosen part belongs to, counted from the bottom ---- */
function hangarStageOf(b,uid){ const g=spineGroups(b); if(g.error) return -1; return g.groups.slice().reverse().filter(q=>q.some(p=>{ const d=partDef(p.defId); return d&&d.engId; })).findIndex(q=>q.some(p=>p.uid===uid)); }
const hangarEngines=()=>Object.values(ENGINES).filter(e=>state.unlocked[e.id]&&!e.transferOnly);
function hangarSwap(uid,id){ const c=benchClone(benchBuild()), p=buildPart(c,uid); if(!p||!hangarEngines().some(e=>e.id===id)) return; p._engOverride=id; if(benchReplace(c)) hangarAfter(`${ENGINES[id].name} fitted. `); }
function hangarWidth(uid,v){ const c=benchClone(benchBuild()), p=buildPart(c,uid); if(!p) return; p._diaOverride=Math.round(clampA(+v||1,GEO_DIA_MIN,GEO_DIA_MAX)*100)/100; if(benchReplace(c)) hangarAfter(''); }
const hangarWideText=d=>`${Math.round(d*100)}%${d>1.02?', stouter: steadier, slower':d<.98?', slender: faster, weaker':''}`;
function hangarStageHTML(b,t){ // everything else there is to choose about the stage this part is in
  const e=ENGINES[t.eng], swap=(t.kind==='engine'||t.kind==='booster')&&e?`<label class="hangar-pick"><span>Engine</span><select onchange="hangarSwap('${t.uid}',this.value)">${hangarEngines().concat(hangarEngines().includes(e)?[]:[e]).map(x=>`<option value="${x.id}" ${x.id===t.eng?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label><p class="dim">${esc(e.prop)}. ${fI(t.kind==='booster'?e.thrustSL:e.thrustVac)} kN each, exhaust worth ${e.ispVac} s.${e.solid?' Burns until it is empty.':engineThrottleMin(e.id)?` It ${engineThrottleText(e.id)}.`:' It runs at full thrust only.'} ${engineSwingText(e)}</p>`:'';
  const p=buildPart(b,t.uid), d=p&&(p._diaOverride!=null?p._diaOverride:partDef(p.defId).dia)||1, wide=t.kind==='tank'?`<label class="hangar-row"><span>Width</span><b id="hangarWide">${hangarWideText(d)}</b><input type="range" style="width:100%" min="${GEO_DIA_MIN}" max="${GEO_DIA_MAX}" step="0.05" value="${d}" oninput="$('hangarWide').textContent=hangarWideText(+this.value)" onchange="hangarWidth('${t.uid}',this.value)"></label>`:'';
  const i=t.kind==='booster'?-1:hangarStageOf(b,t.uid), v=i>=0&&!benchFlyable(buildToStageIR(b))?computeVehicle():null, st=v&&state.stages[i]; if(!st) return swap+wide; const fuel=t.kind==='tank'||t.kind==='engine'||t.kind==='solid'?fuelStageHTML(b,t.uid,i):'';
  const twr=v.stageTwr&&v.stageTwr[i], loss=v.stageGravLoss&&v.stageGravLoss[i]||0;
  return fuel+swap+wide+`<h3>Stage ${i+1} of ${state.stages.length}</h3><div class="hangar-row"><span>Speed it adds</span><b>${fI(v.stageDv&&v.stageDv[i]||0)} m/s</b></div>${twr==null?'':`<div class="hangar-row"><span>Thrust to weight at start</span><b>${twr.toFixed(2)}</b></div>`}${loss>1?`<p class="dim">A slow start costs it ${fI(loss)} m/s to gravity. More thrust gets that back.</p>`:''}<div class="hangar-row"><span>Steers with</span><b>${steerWith(curMission(),i)}</b></div>`
    +(i===0&&st.count>=3&&state.research.redundant_avionics?`<label class="hangar-pick"><span><input type="checkbox" ${state.engineOut?'checked':''} onchange="state.engineOut=this.checked;render()"> Can lose an engine and carry on</span></label><p class="dim">Thrust is counted with one engine fewer. Adds 2.5% to the odds.</p>`:'')+(i===0?recoveryStageHTML(curMission()):'');
}
function hangarAutoHTML(){ const m=curMission(); if(!m) return ''; if(benchOwnProblem(m)) return '<p class="dim">This first one is yours to work out. After it, your engineers can draw up a rocket for you.</p>'; const B=(t,a,w)=>`<button class="btn ghost" type="button" title="${w}" onclick="rocketDesignApply('${a}')">${t}</button>`; return `<h3>Design it for me</h3><div class="hangar-row">${B('Best value','value','The least money for each success')}${B('Safest','safe','The best odds, whatever it costs')}</div>`; }

/* ---- saved designs: does each one do the job on the bench? ---- */
function designFits(spec,m){ // null when there is no job, else {ok, text}
  if(!m||!spec||!spec.stages) return null; const pick={}; for(const k of ['stages','boosters','transfer','descent','ascent','powerSource','recovery','landBy','engineOut','parts']) if(spec[k]!==undefined) pick[k]=spec[k]; pick.outside=spec.outside||null; pick.build=null;
  try{ return whatIf(pick,()=>{ const v=computeVehicle(), sim=m.profile?simulateMission(m):null, l=benchLimit(m,v,sim), power=m.profile&&!m.tanker?powerViable(m).ok:true, light=v.liftoff<=padMassCap(), ok=!!(l&&l.ok&&v.twr>1&&power&&light); return {ok,text:ok?`Does this job: ${fM(v.buildCost)}, ${Math.round(effectiveReliability(m,v,sim,m.crew>0)*100)}% odds`:!light?'Too heavy for your pad':l&&!l.ok?`Falls short: ${l.title}`:'Not enough power'}; }); }catch(e){ return null; }
}
