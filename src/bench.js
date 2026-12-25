/* OV-C2.5: the bench brief. The job, the requirement that limits this rocket, what a proposed change does,
   and one line of guidance sit together above the commit button. Read-only: nothing here changes the design. */

/* The requirement closest to stopping this rocket. ok=false means it stops it now. */
function benchLimit(m,v,sim){
  if(!m||!v) return null;
  const lim=(title,have,need,unit,text)=>({title,have,need,unit,ok:have>=need,spare:have-need,frac:need>0?have/need:1,text});
  if(m.profile&&!m.tanker){
    const legs=(sim&&sim.legs||[]).filter(l=>!l.isru); if(!legs.length) return null;
    const leg=legs.find(l=>!l.pass)||legs.reduce((a,b)=>(b.cap||0)/b.dv<(a.cap||0)/a.dv?b:a);
    const r=lim(leg.name,leg.cap||0,leg.dv,'m/s',`${legs.filter(l=>l.pass).length} of ${legs.length} legs close`); r.ok=!!leg.pass; return r;
  }
  const cap=padMassCap(), need=m.tanker?m.reqDv:effectiveReqDv(m);
  if(v.liftoff>cap){ const r=lim('Pad limit',v.liftoff,cap,'t','The pad cannot hold this much'); r.ok=false; r.over=true; return r; }
  const dv=lim('Δv',v.totalDv,need,'m/s','Speed the rocket can gain');
  if(!dv.ok) return dv;
  if(v.twr<=1){ const r=lim('Liftoff thrust',v.twr,1,'× weight','It must be above 1 to leave the pad'); r.ok=false; return r; }
  return dv;
}
function benchAmount(x,unit){ return unit==='m/s'?`${fI(x)} m/s`:unit==='t'?`${x.toFixed(0)} t`:`${x.toFixed(2)} ${unit}`; }
function benchLimitHTML(l){
  if(!l) return '';
  const gap=benchAmount(Math.abs(l.spare),l.unit), word=l.ok?`${gap} to spare`:l.over?`${gap} too heavy`:l.unit==='m/s'?`${gap} short`:'too low';
  return `<div class="bench-limit ${l.ok?'ok':'short'}" title="${esc(l.text)}">
    <div class="bench-limit-h"><span>${l.ok?'Tightest requirement':'Limiting requirement'}</span><b>${l.ok?'✓':'△'} ${word}</b></div>
    <div class="bench-limit-n"><b>${esc(l.title)}</b> ${benchAmount(l.have,l.unit)} <span class="dim">of ${benchAmount(l.need,l.unit)}</span></div>
    <div class="bench-bar" aria-hidden="true"><span style="width:${Math.max(2,Math.min(100,Math.round(l.frac*100)))}%"></span></div></div>`;
}

/* --- What a proposed change does, before it is applied --- */
function benchPreviewHTML(p){
  const same=[], row=(k,a,b)=>{ if(a===b){ same.push(`${k.toLowerCase()} ${a}`); return ''; } return `<tr><th scope="row">${k}</th><td>${a}</td><td>${b}</td></tr>`; }, pct=x=>`${Math.round((x||0)*100)}%`;
  return `<table class="bench-preview"><thead><tr><th scope="col">Resize preview</th><th scope="col">Now</th><th scope="col">After</th></tr></thead><tbody>
    ${p.changes.map(c=>row(`Tank, ${esc(c.label)}`,`${c.from.toFixed(1)} t`,`${c.to.toFixed(1)} t`)).join('')}
    ${p.multi?row('Legs that close',`${p.legsBefore} of ${p.legs}`,`${p.legs} of ${p.legs}`):row('Δv',`${fI(p.dvBefore)} m/s`,`${fI(p.dv)} m/s`)}
    ${row('Thrust to weight',p.twrBefore.toFixed(2),p.twr.toFixed(2))}${row('Vehicle reliability',pct(p.relBefore),pct(p.rel))}${row('Build cost',fM(p.costBefore),fM(p.cost))}</tbody></table>${same.length?`<div class="dim">No change: ${same.join(', ')}.</div>`:''}`;
}
function benchResizeHTML(p){
  if(!p||p.fits) return '';
  if(!p.ok) return `<div id="benchResizeNo" class="dim bench-note">⚙ No one-click resize: ${esc(p.why)}</div><button class="btn ghost" type="button" onclick="rocketDesignApply('value')">Design a new rocket for it</button>`;
  return `${benchPreviewHTML(p)}<button id="benchResize" class="btn" type="button" onclick="applyAutoSize()">⚙ Resize: ${autoSizeChangeText(p)}${p.multi?`<br><span class="dim">${p.legs===2?'both legs close':`all ${p.legs} legs close`}</span>`:''}</button>`;
}

/* --- Sounding Rocket: the same rocket with heavier cargo --- */
function benchDvFor(missionId){
  const prior=state.activeMission;
  try{ state.activeMission=missionId; return {m:curMission(), v:computeVehicle()}; } catch(e){ return null; } finally{ state.activeMission=prior; }
}
/* The smallest first-stage load that still flies the job, or null when the present load is already the smallest. */
function benchTrim(m,v){
  const s=state.stages[0], p0=s.prop, need=effectiveReqDv(m)*AUTOSIZE_MARGIN, step=Math.max(0.1,Math.round(p0)/100); let best=null;
  try{ for(let p=p0-step,i=0;p>=0.1&&i<120;p-=step,i++){ s.prop=Math.round(p*10)/10; const t=computeVehicle(); if(t.totalDv<need||t.twr<=AUTOSIZE_MIN_TWR) break; best={to:s.prop,cost:t.buildCost}; } }
  finally{ s.prop=p0; }
  return best&&{from:p0,to:best.to,saves:round2(v.buildCost-best.cost)};
}
function benchLessonHTML(m,v){
  if(m.id!=='sounding'||state.completed.sounding) return '';
  const light=benchDvFor('first_flight'), kg=x=>`${Math.round(x*1000)} kg`, need=effectiveReqDv(m);
  if(!light||!light.v||light.v.payload>=v.payload) return '';
  const lost=Math.round(light.v.totalDv-v.totalDv);
  let text=`<b>Same rocket, heavier cargo.</b> First Flight carried ${kg(light.v.payload)}. This job carries ${kg(v.payload)}, which costs your rocket ${fI(lost)} m/s: ${fI(light.v.totalDv)} → ${fI(v.totalDv)}.`;
  if(v.totalDv>=need){ const t=benchTrim(m,v);
    text+=` It still clears ${fI(need)}, so you do not have to change anything.${t?(t.saves>=0.01?` ${t.to.toFixed(1)} t of propellant instead of ${t.from.toFixed(1)} t would also do it and save ${fM(t.saves)}.`:` A smaller tank would save less than ${fM(0.01)}.`):''}`;
  }else text+=` The job needs ${fI(need)}.`;
  return `<div class="bench-lesson" id="benchLesson">${text}</div>`;
}

/* --- Reach Space: the player's own problem. Help stays one click away. --- */
function benchOwnProblem(m){ return !!m&&m.id==='reach_space'&&!state.completed.reach_space; }
function benchOwnHTML(m,p){
  return `<div class="bench-lesson" id="benchOwn"><b>This one is yours to solve.</b> Try more propellant or a second stage, and watch the bar as you change the rocket. Undo is above the drawing.</div>
    <details class="bench-help" data-fold="help"><summary>Show me one answer</summary>${benchResizeHTML(p)}</details>`;
}

/* --- What the player's own edits have done since this job was opened --- */
let _benchBase=null;
function benchEditHTML(m,v){
  const sig=benchDesignSig(), now={dv:v.totalDv,twr:v.twr,cost:v.buildCost};
  if(!_benchBase||_benchBase.owner!==state||_benchBase.id!==m.id) _benchBase=Object.assign({owner:state,id:m.id,sig},now);
  if(_benchBase.sig===sig) return '';
  const b=_benchBase, sign=x=>x<0?'−':'+', dDv=Math.round(now.dv-b.dv), dC=round2(now.cost-b.cost);
  return `<div class="bench-edits dim" id="benchEdits">Your changes so far: Δv ${sign(dDv)}${fI(Math.abs(dDv))} m/s · thrust to weight ${b.twr.toFixed(2)} → ${now.twr.toFixed(2)} · <span style="white-space:nowrap">build ${dC===0?'cost unchanged':sign(dC)+fM(Math.abs(dC))}</span></div>`;
}

function benchBriefHTML(m,v,sim,ready,plan){ /* ready: a finished hull, whose design can no longer change */
  const pay=v.payload>=1?`${v.payload.toFixed(1)} t`:`${Math.round(v.payload*1000)} kg`;
  const head=`<div class="bench-job"><b>${esc(m.name)}</b><span class="dim">${m.crew?`${m.crew} crew`:`${pay} payload`} · pays ${fM(missionPayoutNow(m))}</span></div>`;
  const change=ready?'':`${benchFamilyLineHTML(m)}${benchEditHTML(m,v)}${benchLessonHTML(m,v)}${plan?(benchOwnProblem(m)?benchOwnHTML(m,plan):benchResizeHTML(plan)):''}`;
  return `<section id="benchBrief" aria-label="This job">${head}${benchLimitHTML(benchLimit(m,v,sim))}${outWarnHTML(m)}${change}</section>`;
}
function missionPayoutNow(m){ const j=jobView(m); return j?j.payout:m.payout; }

/* --- The guide, as one row at the top of the bench. A step done here needs no button. --- */
function benchGuideHTML(){
  const mode=coachMode(); if(!mode) return '';
  const row=(tag,title,detail,button)=>`<div class="bench-guide" title="${esc(detail.replace(/<[^>]*>/g,''))}"><span class="coach-title">▶ ${tag}</span><button class="coach-x" type="button" onclick="dismissCoach()" title="Hide (Menu brings it back)" aria-label="Hide">×</button><div class="bench-guide-t">${title}</div>${button}</div>`;
  if(mode==='next'){ const a=nextAction(), here=a.kind==='design'||(a.kind==='launch'&&a.missionId===state.activeMission);
    return row('Next step',esc(a.title),a.detail||'',here?'':a.kind==='recovery'?recoveryButton(a):`<button class="btn coach-go" type="button" onclick="${advisorClick(a)}">Go</button>`); }
  const steps=onboardingSteps(), n=steps.filter(s=>s.done).length, s=steps.find(x=>x.current); if(!s) return '';
  const button=s.plan?recoveryButton(s.plan):s.key==='rollout'?`<button class="btn coach-go" type="button" onclick="onboardingAdvanceToRollout()">Advance to rollout</button>`
    :s.show&&s.key!=='commit'?`<button class="btn coach-go" type="button" onclick="coachShow('${s.show}')">${s.go||'Show me'}</button>`:'';
  return row(`First Flight ${n}/${steps.length}`,esc(s.title)+(s.key==='commit'?'<div class="dim">You pay for the rocket now and for the flight later.</div>':''),s.detail||'',button);
}
/* The long analysis under the figures. Expert starts with it open; the summary counts what deserves a look. */
function benchAnalysisOpen(flags){
  const n=(flags.match(/class="flag (?:bad|warn)/g)||[]).length;
  return `<details class="readout-more" data-fold="analysis"${uiLayer()==='expert'?' open':''}><summary>Full analysis${n?` · ${n} warning${n===1?'':'s'}`:''}</summary>`;
}
