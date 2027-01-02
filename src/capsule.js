/* OV-P4b: the capsule is part of the design. entry.js flies it; this file says what it is made of, what that weighs, and what will go wrong.
   state.capsule: null is the stock capsule: as heavy as it always was, and fit for whatever it is asked. Otherwise {shield, chute, brake, lift}: heat shield in kg on each m²,
   parachutes in m² of cloth, braking motor in m/s, and whether it can steer with lift. A design does not change by itself when the job does.
   RULE: capsuleRead() is the only judge. The card on the bench, the odds, the go/no-go and the end of the flight all read it, so a warning and a loss can never disagree.
   RULE: no chance here. A fault is certain, it has a name, and the bench has already said so. */
const CAP_EATS=4e6, CAP_SOAK=12, CAP_ROOM=1.35, CAP_HARD=13, CAP_ROUGH=10.5, CAP_FAR=8000; // J a kilo of shield takes away, kg/m² that must be left to keep the cabin cool, what the stock shield has to spare, m/s on the water that kills and that hurts, m/s left far away: beyond this only the stock capsule flies
const CAP_KNOBS={shield:{name:'Heat shield',unit:'kg/m²',min:4,max:160,step:1},chute:{name:'Main parachutes',unit:'m²',min:40,max:900,step:5},brake:{name:'Retro-rocket',unit:'m/s',min:0,max:250,step:5},soft:{name:'Soft-landing motors',unit:'m/s',min:0,max:SOFT_MOST,step:.5}};
/* How many g a crew can bear for a second and a half, lying on their backs. Months without weight take the strength out of them. */
const capBears=days=>days>90?11:15;
const capStockKg=seats=>(CAPSULE.base+CAPSULE.perCrew*seats)*1000;
const capNeeds=load=>load/CAP_EATS+CAP_SOAK; // kg on each m²
const capWeighs=(d,seats)=>{ const kg=capStockKg(seats), q=shieldOf(d.kind); return {shield:(d.shield+q.frame)*q.wide*q.wide*kg/EN_LOAD,chute:d.chute*canopyOf(d.cloth).kg-(d.drogue===false?14+kg*.008:0),soft:softKg(kg,d.soft)+(d.bags?bagKg(kg):0)-(d.right===false?rightKg(kg):0),brake:kg*(Math.exp(d.brake/2250)-1)*1.25,lift:d.lift?kg*.04:0,rcs:rcsOver(d.gas,RCS_CAPSULE,kg/1000)}; };
const capSum=w=>w.shield+w.chute+w.brake+w.lift+w.soft+(w.rcs||0);
/* Whether this job has a capsule of its own to design. */
function capsuleOpen(m){ if(!m||!(m.crew>0)) return false; const h=homeWay(m); return h.far==null||h.far<=CAP_FAR; }
/* A sound set for this job: what the stock capsule carries. Kept by seats and speed, so asking is cheap. */
const _capStock=new Map();
function capsuleStock(m){
  const h=homeWay(m), far=h.far==null?null:h.far<0?-1:Math.ceil(h.far/250)*250, key=h.seats+'|'+far+(h.hop?'|hop':''); let v=_capStock.get(key); if(v) return Object.assign({},v);
  const kg=capStockKg(h.seats), w=flightSpinRate(null), cap=enCapsule(kg,h.seats,far!=null), R=FM_RE+185000, f=enFly(cap,far!=null?enFromFar(cap,far,w):enFromOrbit({r:R,vr:0,vh:Math.sqrt(FM_MU/R),w},EN_RETRO));
  v={shield:Math.ceil(capNeeds(f.load)*CAP_ROOM),chute:Math.ceil(2*kg*FM_G0/(1.225*8.5*8.5)/.8/5)*5,brake:far==null&&!h.hop?EN_RETRO:0,lift:cap.lift>0}; _capStock.set(key,v); return Object.assign({},v);
}
const capsuleOf=m=>state.capsule&&capsuleOpen(m)?state.capsule:null;
/* What a design of your own adds to the weight of the capsule, in tonnes. Below zero when it is lighter than stock. */
function capsuleExtra(m,design){ const d=design===undefined?capsuleOf(m):design; return d?(capSum(capWeighs(d,m.crew))-capSum(capWeighs(capsuleStock(m),m.crew)))/1000:0; }

/* The verdict: {E, doom:{kind,sub,part,text,story}|null, warn:[{bad,text}], need, touch, g, bears}. `physics` is the flight it comes home from; without one, the flight the bench plans. */
let _capRead=null;
function capsuleRead(m,design,physics){
  const d=design===undefined?capsuleOf(m):design; if(!d||!m||!(m.crew>0)) return null; const own=physics===undefined; let key='';
  if(own){ key=[benchDesignSig(),m.id,m.crew,m.days,m.reqDv,m.trip&&m.trip.abs,state.eclss,JSON.stringify([d,state.outside,curParts(),state.transfer]),Object.keys(state.research||{}).length,steerBlind,!!orbitSketch,state.cutoff||0].join('|'); if(_capRead&&_capRead.key===key) return _capRead.v; physics=steerBlind||orbitSketch||m.profile?null:flightPhysicsSpec(m,computeVehicle(),{}); }
  const E=entryFly({home:homeOf(m,d),physics,isOrbital:!m.profile&&missionReachesOrbit(m),reqDv:m.reqDv||0},true), W=E.whole||E, h=homeWay(m), out={E,down:W.end==='water',doom:null,warn:[],need:W.load?shieldNeeds(W.load,d.kind):0,touch:W.touch||0,g:W.maxG||0,bears:capBears(m.days||0)}, bad=(kind,sub,part,text,story)=>{ out.warn.push({bad:true,text}); if(!out.doom) out.doom={kind,sub,part,text,story}; }, note=text=>out.warn.push({bad:false,text}), n1=x=>x.toFixed(1);
  if(E.end==='stuck') bad('stuck','capsule','the braking motor','The braking motor is too weak to leave orbit. The crew would be stuck up there.','the braking motor was too weak to bring the capsule out of orbit.');
  if(E.end==='burnt'&&E.hot) bad('burnt','capsule','the heat shield',`The ${partLow(shieldOf(d.kind).name)} gets hotter than it can bear, ${kmText(E.points[E.points.length-1].alt/1000)} up. Choose another kind.`,`the heat shield got hotter than it could bear at ${kmText(E.points[E.points.length-1].alt/1000)}, on the way home.`); else if(E.end==='burnt') bad('burnt','capsule','the heat shield',`The heat shield burns through ${kmText(E.points[E.points.length-1].alt/1000)} up. Make it thicker.`,`the heat shield burned through at ${kmText(E.points[E.points.length-1].alt/1000)}, on the way home.`);
  if(W.crushedAt>=0) bad('crushed','capsule','the way it came in',`It pulls more than ${out.bears} g on the way down${m.days>90?', too much after months without weight':''}. Let it steer with lift.`,`it fell too steeply and pulled more than ${out.bears} g. The crew did not survive it.`);
  if(E.end!=='stuck'&&W.end!=='water') bad('stuck','capsule','the braking motor','It skips off the air and does not come down in time. Use a stronger braking motor.','the capsule skipped off the air and did not come down in time.');
  if(W.end==='water'&&W.tornAt>=0) bad('torn','capsule','the parachutes',`The parachutes open at ${n1(W.points.find(p=>p.t>=W.mainsAt).air)} m/s and tear. ${d.drogue===false?'Fit drogue parachutes, or stronger cloth':'Use stronger cloth'}.`,'the parachutes opened too fast and tore.'); else if(W.end==='water'&&W.touch>CAP_HARD) bad('hard','capsule','the parachutes',`The parachutes are too small: it hits the water at ${n1(W.touch)} m/s. The crew can bear ${CAP_HARD}.`,`the parachutes were too small, and the capsule hit the water at ${n1(E.touch)} m/s.`);
  if(rcsStale(d,m.days||0)!==d) note(`The peroxide of its thrusters has decomposed after ${rcsFuel(d.gas).keeps} days, and this flight takes ${Math.round(m.days)}: it cannot use its lift, and falls in steeply.`);
  if(!out.doom){
    if(out.need>1&&d.shield<out.need*1.1) note(`The heat shield has only ${Math.round((d.shield/out.need-1)*100)}% to spare.`); if(E.touch>CAP_ROUGH) note(`It hits the water hard, at ${n1(E.touch)} m/s: the crew would be hurt, and off duty for ${meetWeeks(E.touch,CAP_ROUGH,CAP_HARD)} weeks.`); if(E.maxG>out.bears*.75) note(`It pulls ${n1(E.maxG)} g. The crew can bear ${out.bears}.`);
    if(h.far==null&&!h.hop&&!enFromOrbit(E.orbit,d.brake*.85)) note('The braking motor only just brings it down.');
  }
  if(own) _capRead={key,v:out}; return out;
}
const capsuleDoom=m=>{ const r=state.capsule?capsuleRead(m):null; return r&&r.doom||null; };

/* --- the end of a flight --- */
/* The crew comes home in the capsule that was launched (ctx.capsule), from the orbit that was flown. `stuck` asks only whether it can leave orbit, before a rescue is offered.
   A crew that stays aboard a station has not come home yet, and one that was rescued came home in something else. */
function capsuleReturns(ctx,m,outcome,ops,stuck){
  if(ops.home&&!ops.home.auto) return stuck?outcome:homeOutcome(outcome,ops.home); // OV-E4: it has been flown
  const d=ctx.capsule; if(!d||!ctx.crewed||ops.rescueResolved||!(/^(success|partial)$/.test(outcome.kind)||outcome.kind==='scrub'&&outcome.failPhase!=='ascent')||m.free&&outcome.kind==='success'||m.stationVisit&&m.stationVisit.disposition==='remain') return outcome;
  const r=capsuleRead(m,d,m.profile?null:handPhysics(ctx)||handPhysicsFor(ctx)), x=r&&r.doom; if(!x||(x.kind==='stuck')!==!!stuck) return outcome;
  return Object.assign({},outcome,{kind:stuck?'strand':'loss',subsystem:x.sub,failPhase:stuck?'deep':'return',certain:x.part,capsule:x.kind,nearMiss:null,story:x.story});
}

/* --- on the bench --- */
function capsuleShow(){ setTab('bench'); if(hangarBuilding()) hangarTab('load'); coachPulse('#capsuleBox'); }
function capsuleSet(k,v){
  if(!guardOrdinaryAction('Vehicle redesign')) return false; const m=curMission(); if(!capsuleOpen(m)) return false;
  if(k==='stock') state.capsule=null; else if(k==='own'||k==='fit') state.capsule=k==='fit'&&state.capsule?capFit(m,state.capsule):capsuleStock(m); else if(k==='gas'){ if(!state.capsule||v&&!rcsOpen(v)) return false; state.capsule=Object.assign({},state.capsule); if(v) state.capsule.gas=v; else delete state.capsule.gas; } else if(state.capsule){ const q=CAP_KNOBS[k]; if(k==='kind'&&!(SHIELDS[v]&&partOpen(SHIELDS[v]))||k==='cloth'&&!(CANOPIES[v]&&partOpen(CANOPIES[v]))||k==='soft'&&!softOpen()) return false; state.capsule=Object.assign({},state.capsule,{[k]:q?Math.max(q.min,Math.min(q.max,Number(v)||0)):/^(kind|cloth)$/.test(k)?v:!!v}); if(k==='kind') state.capsule=Object.assign({},state.capsule,{shield:capFit(m,state.capsule).shield}); }
  render(); return true;
}
/* Who flies them home. */
const capsulePilot=()=>`<label class="home-auto"><input type="checkbox" ${state.homeHand?'checked':''} onchange="homePref(this.checked)"> I fly the way home by hand</label>`;
function capsuleHTML(m){
  if(!m||!(m.crew>0)) return ''; const head='<h3>The capsule</h3>'; if(!capsuleOpen(m)) return head+'<p class="dim">It comes home from too far, and too fast, for a capsule of your own. The stock capsule flies.</p>'+capsulePilot();
  const d=state.capsule, h=homeWay(m), row=(k,x)=>`<div class="shop-row"><span>${k}</span><b>${x}</b></div>`, tabs=pickHTML([['stock','The stock capsule'],['own','Your own']],d?'own':'stock','capsuleSet(this.value)',{label:'Which one flies'});
  if(!d) return `<div id="capsuleBox">${head}${tabs}<p class="dim">The stock capsule is fit for every job. Build your own to save weight, or to make the way home gentler.</p>${capsulePilot()}</div>`;
  const r=capsuleRead(m), w=capWeighs(d,m.crew), extra=Math.round(capsuleExtra(m)*1000), E=r.E, down=r.down, kg=x=>`${fI(Math.round(x))} kg`;
  const knob=k=>{ const q=CAP_KNOBS[k]; return `<div class="row"><label for="cap_${k}">${q.name}</label><input id="cap_${k}" type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${d[k]||0}" style="flex:1" onchange="capsuleSet('${k}',this.value)"><span class="val" style="min-width:118px;text-align:right">${+(d[k]||0)} ${q.unit} · ${kg(w[k])}</span></div>`; };
  return `<div id="capsuleBox">${head}${tabs}${shieldPick(SHIELDS,d.kind||'ablator','capKind')}<p class="dim">${shieldOf(d.kind).about}</p>${knob('shield')}${shieldPick(CANOPIES,d.cloth||'nylon','capCloth')}${knob('chute')}<div class="row"><label><input type="checkbox" ${d.drogue===false?'':'checked'} onchange="capsuleSet('drogue',this.checked)"> Drogue parachutes</label><span class="dim" style="font-size:12px">They steady it and slow it down, so the large ones do not tear</span></div>${softOpen()||d.soft?knob('soft'):''}${rcsPickHTML(d.gas||'','capsuleSet(\'gas\',this.value)',{id:'cap_gas',none:'Standard set: MMH/N₂O₄',more:d.gas&&rcsFuel(d.gas).keeps?`After ${rcsFuel(d.gas).keeps} days it can no longer steer the capsule on the way down.`:''})}<div class="row" data-info="air:balloons"><label><input type="checkbox" ${d.right===false?'':'checked'} onchange="capsuleSet('right',this.checked)"> Uprighting bags</label><span class="dim" style="font-size:12px">${Math.round(rightKg(capStockKg(m.crew)))} kg. Turn it upright again when a sea has turned it over</span></div><div class="row" data-info="air:bags"><label><input type="checkbox" ${d.bags?'checked':''} onchange="capsuleSet('bags',this.checked)"> Air bags</label><span class="dim" style="font-size:12px">${Math.round(bagKg(capStockKg(m.crew)))} kg. For coming down on land: without them or landing motors, over ${MEET_LAND[0]} m/s hurts the crew there</span></div>${h.far==null&&(!h.hop||d.brake)?knob('brake'):''}<div class="row"><label><input type="checkbox" ${d.lift?'checked':''} onchange="capsuleSet('lift',this.checked)"> Lifting entry</label><span class="dim" style="font-size:12px">${d.lift?`${kg(w.lift)} of jets and ballast. Gentler, but hotter for longer`:'Falls like a stone: harder on the crew, sooner over'}</span></div>`
    +(down?row('Peak deceleration',`${r.g.toFixed(1)} g of ${r.bears}`)+row('Heat-shield areal density needed',`${Math.round(r.need)} of ${d.shield} kg/m²`)+row('Splashdown speed',`${r.touch.toFixed(1)} m/s`):'')+row('Mass against the stock capsule',extra?`${extra<0?'−':'+'}${kg(Math.abs(extra))}`:'the same weight')
    +r.warn.map(x=>`<p class="shop-warn${x.bad?' bad':''}">${esc(x.text)}</p>`).join('')+(r.warn.length?'':'<p class="dim">It brings them home.</p>')+`<button class="btn ghost" type="button" onclick="capsuleSet('fit')">Fit it for this job</button>${capsulePilot()}${shieldShut(Object.assign({},SHIELDS,CANOPIES,softOpen()?{}:{soft:{name:'Soft-landing motors',needs:'landing_motors'}}))}</div>`;
}

const capKind=k=>capsuleSet('kind',k), capCloth=k=>capsuleSet('cloth',k);
