/* ---------- OV-C6.3: a failure, and the attempt that answers it ----------
   A flight that falls short keeps the design it flew and what the investigation concluded. The next attempt keeps what was
   different about it, fixed when it lifts off. Everything shown is known to the player: the hidden flaw (state.flaws) is never
   read here, and one good flight is never offered as proof of a cause. Nothing here changes a flight or asks a question. */

/* The part, as a player would say it, and whether it is plural. */
const PART_WORDS={propulsion:['engines',1],boosters:['boosters',1],structures:['structure',0],separation:['stage separation',0],avionics:['guidance system',0],deep_propulsion:['deep-space engine',0],docking:['docking system',0],life_support:['life-support system',0],capsule:['capsule',0]};
const partWord=s=>(PART_WORDS[s]||['rocket',0])[0], partMany=s=>!!(PART_WORDS[s]||[])[1], partDid=s=>s==='structures'?'held':'worked';

/* --- writing --- */
/* Called at lift-off, so a result that arrives while the flight is under way is not counted as part of its preparation. */
function comebackLiftoff(f,spec,m){
  const h=hullById(f.hull); f.built=spec&&spec.stages?hardwareConfig(spec,m):h&&h.config?plainRecord(h.config):null; f.paint=Object.assign({},spec&&spec.livery||curLivery());
  const was=flightBefore({name:f.name,fam:f.fam,up:f.up}); if(was&&was[0].sub) f.back={of:was[0].id,changed:hardwareChanges(was[0].built,f.built),lesson:lessonOf(was[0])};
}
function comebackLanding(f){
  if(f.back){ const was=flightRecord(f.back.of); f.back.held=was?partHeld(was,f):null; }
  if(!f.sub&&!f.back){ delete f.built; delete f.paint; } /* only a flight that taught something keeps its picture */
}
function comebackLesson(inv){
  const f=flightRecord(inv.flight); if(!f) return; const why=inv.status==='closed'?inv.closedWhy:'found';
  (f.lessons=f.lessons||[]).push({day:absDay(),why,flaw:inv.finding==='flaw'});
}

/* --- reading --- */
/* What is known today about the part that failed on this flight, read from every failure of it and every conclusion in order.
   A new failure reopens the question, unless a flaw is already known and still there. */
function lessonOf(f){
  const rank=x=>x.why?1:0, ev=flightLog().filter(x=>x.sub===f.sub&&x.kind).flatMap(x=>[{day:x.down||0},...(x.lessons||[])]).sort((a,b)=>a.day-b.day||rank(a)-rank(b)); let k='open';
  for(const e of ev){ const flawed=k==='flaw'||k==='flawtested', fixed=k==='fixed'||k==='sturdier';
    if(!e.why) k=flawed?'flaw':'open'; else if(e.why==='redesigned') k=e.flaw?'fixed':'sturdier'; else if(fixed) continue; else if(e.why==='tested') k=e.flaw||flawed?'flawtested':'tested'; else k=e.flaw||flawed?'flaw':e.why==='oneoff'?'oneoff':e.why==='accepted'?'accepted':k; }
  return k;
}
const lostIn=f=>f.phase==='deep'?'deep':livePhaseOf(f.sub);
/* Null when nobody can say: the new attempt ended before reaching that part of the flight. */
function partHeld(was,f){
  if(f.kind==='success') return true; if(!f.sub) return null; if(f.sub===was.sub) return false;
  const at=x=>FLIGHT_PHASE_ORDER.indexOf(lostIn(x)); return at(f)>at(was)?true:null;
}
function hardwareChanges(a,b){ if(!a||!b) return null; const c=compareHardware(a,b); return [...c.major,...c.minor]; }
function lessonText(k,sub){
  const p=partWord(sub), many=partMany(sub), was=many?'were':'was', it=many?'They':'It';
  return {fixed:`A design flaw in the ${p} was found and removed.`,sturdier:`The ${p} ${was} redesigned. No flaw was found in the old design.`,oneoff:`The inspection found no flaw. The failure was a one-off.`,flawtested:`The ${p} ${was} tested. The known flaw is still there.`,flaw:`A design flaw is known, and still there.`,tested:`The ${p} ${was} tested. The cause was not looked for.`,accepted:`${it} ${was} left alone. The cause was never proven.`,open:`The cause has not been settled.`}[k]||'';
}
function comebackVerdict(f){
  const b=f.back, was=b&&flightRecord(b.of); if(!was||!f.kind) return ''; const p=partWord(was.sub), k=b.lesson;
  if(b.held===false) return `The ${p} failed again.`; if(b.held===null) return `This attempt ended before the ${p} could be judged.`;
  const tail={fixed:'The flaw that was found had been removed.',sturdier:`The redesign may have helped, but no flaw was found.`,oneoff:'The inspection had called it a one-off.',flaw:'The known flaw is still there, so it can happen again.',flawtested:'The known flaw is still there, so it can happen again.'}[k]||'One good flight does not show what went wrong before.';
  return `This time the ${p} ${partDid(was.sub)}${f.kind==='success'?'':', but the flight fell short elsewhere'}. ${tail}`;
}
function attemptAfter(f){ return flightLog().find(x=>x.back&&x.back.of===f.id)||null; }
/* What the next try would be, if it is on hand: a finished rocket for the job, one on order, or the bench. */
function nextTry(f){
  const mine=r=>{ const m=missionById(r.missionId); return m&&m.name===f.name; }, rec=hangarList().find(mine)||buildQueueList().find(mine), m=rec?missionById(rec.missionId):curMission(); if(!m||m.name!==f.name) return null;
  const spec=rec?rec.spec:state, config=rec&&rec.config||hardwareConfig(spec,m); return {name:rec?orderSerial(rec):'On the bench',built:config,paint:spec.livery||curLivery(),changed:hardwareChanges(f.built,config),lesson:lessonOf(f)};
}
/* The failure a rocket about to fly this job would be answering. */
function failureBehind(m,fam){ const w=m&&flightBefore({name:m.name,fam:fam||null,up:absDay()}); return w&&w[0].sub?w[0]:null; }

/* --- the picture --- */
/* The rocket as it flew, with the whole of the part that failed marked. The game knows the part, not which engine or which tank. */
function rocketFigureSVG(config,paint,sub,tone,label){
  const v={stages:config.stages,outside:config.outside||null,boosters:config.boosters?Object.assign({},config.boosters,{solid:!!(ENGINES[config.boosters.eng]||{}).solid}):null,transferProp:config.transfer?config.transfer.prop:0,transferEng:config.transfer?config.transfer.eng:'',crewed:config.crewed}, s=buildVehicleShape(v), liv=Object.assign(defaultLivery(),plainRecord(paint));
  const W=170, H=230, k=Math.min(180/(s.totalH+22),110/s.maxW), cx=W/2, marks=[], n=x=>x.toFixed(1), mark=(x,y,w,h)=>marks.push(`<rect x="${n(x-4)}" y="${n(y-4)}" width="${n(w+8)}" height="${n(h+8)}" rx="4" fill="${tone}" fill-opacity=".22" stroke="${tone}" stroke-width="2"/>`); let y=H-18, out='';
  const bells=(x,w,at,c)=>{ let o=''; const q=Math.min(c||1,5), bw=w/q; for(let i=0;i<q;i++){ const a=x-w/2+bw*(i+.5); o+=`<path d="M${n(a-bw*.2)} ${n(at)}L${n(a+bw*.2)} ${n(at)}L${n(a+bw*.42)} ${n(at+8)}L${n(a-bw*.42)} ${n(at+8)}Z" fill="#59656e"/>`; } return o; };
  s.segs.forEach((g,i)=>{ const w=g.w*k, h=g.h*k, x=cx-w/2, top=y-h, tr=g.kind==='transfer';
    out+=bells(cx,w,y,g.engines)+`<rect x="${n(x)}" y="${n(top)}" width="${n(w)}" height="${n(h)}" fill="${tr?'#8a949e':hullBodyColor(g.engine,liv)}" stroke="#27333d"/>`; if(!tr) hullMarks(g.engine).forEach(q=>{ out+=`<rect x="${n(x+q[0]*w)}" y="${n(top+q[1]*h)}" width="${n(q[2]*w)}" height="${n(q[3]*h)}" fill="${q[4]}"/>`; }); out+=`<rect x="${n(x)}" y="${n(top+h*.11)}" width="${n(w)}" height="${n(Math.max(1.5,h*.035))}" fill="${liv.accent}"/>`;
    if(sub==='propulsion'&&!tr||sub==='deep_propulsion'&&tr) mark(x,y-3,w,11); if(sub==='structures'&&!tr) mark(x,top,w,h); if(sub==='separation'&&i) mark(x,y-3,w,8); y=top; });
  if(s.boosters){ const b=s.boosters, w=b.w*k, h=b.h*k, w0=s.segs[0].w*k; for(const q of [-1,1]){ const x=cx+q*(w0/2+w/2+1); out=bells(x,w,H-18,1)+`<rect x="${n(x-w/2)}" y="${n(H-18-h)}" width="${n(w)}" height="${n(h)}" rx="${n(w*.3)}" fill="#dfe5e8" stroke="#27333d"/>`+out; if(sub==='boosters') mark(x-w/2,H-18-h,w,h+8); } }
  const tw=s.segs[s.segs.length-1].w*k, nh=Math.max(10,18*k); out+=s.nose==='capsule'?`<path d="M${n(cx-tw/2)} ${n(y)}L${n(cx-tw*.2)} ${n(y-nh)}L${n(cx+tw*.2)} ${n(y-nh)}L${n(cx+tw/2)} ${n(y)}Z" fill="#ccd4da" stroke="#27333d"/>`:`<path d="M${n(cx-tw/2)} ${n(y)}Q${n(cx-tw*.4)} ${n(y-nh)} ${n(cx)} ${n(y-nh*1.5)}Q${n(cx+tw*.4)} ${n(y-nh)} ${n(cx+tw/2)} ${n(y)}Z" fill="#dce4ea" stroke="#27333d"/>`;
  if(sub==='avionics') mark(cx-tw/2,y-2,tw,7); if(sub==='docking'||sub==='life_support'||sub==='capsule') mark(cx-tw/2,y-nh,tw,nh);
  if(sub==='separation'&&s.segs.length<2) mark(cx-tw/2,y-4,tw,6);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${out}${marks.join('')}</svg>`;
}
/* How far each attempt got, on one line each. */
const TRACK_WORDS={ascent:'Climb',staging:'Staging',deep:'In space',docking:'Docking'};
function comebackTrackHTML(was,f){
  const reach=x=>x.kind==='success'||!x.sub?null:lostIn(x), used=['ascent','staging',...(was.built&&was.built.transfer||reach(was)==='deep'||f&&reach(f)==='deep'?['deep']:[]),...(reach(was)==='docking'||f&&reach(f)==='docking'?['docking']:[])], stops=[...used.map(p=>TRACK_WORDS[p]),'Done'];
  const row=(x,name)=>{ const r=reach(x), at=r===null?(x.kind==='success'?stops.length:-1):used.indexOf(r); return `<div class="cb-track"><span>${esc(name)}</span>${stops.map((w,i)=>{ const c=i<at?'ok':i===at?'bad':''; return `<i class="${c}">${c==='ok'?'✓':c==='bad'?'✕':'·'} ${w}</i>`; }).join('')}</div>`; };
  return row(was,rocketName(was.hull)||'Then')+(f&&f.kind?row(f,rocketName(f.hull)||'Now'):'');
}

/* --- the page --- */
let _failureShown=null;
function showFailure(id){ if(!flightRecord(id)) return false; _failureShown=id; activeModal=showFailureModal; showFailureModal(); return true; }
function showFailureModal(){
  const f=flightRecord(_failureShown), was=f&&f.back&&f.kind==='success'?flightRecord(f.back.of):f; if(!was) return; const next=was===f?attemptAfter(was):f, plan=next?null:nextTry(was), after=next||plan;
  const inv=(state.investigations||[]).find(x=>x.flight===was.id&&x.status==='open'), entry=(state.annals||[]).find(e=>e.type==='flight'&&e.key===was.id), p=partWord(was.sub), story=entry&&entry.note?entry.note.split(' On the way: ')[0]:'', lost=FLIGHT_LOST.test(was.kind);
  const fig=(x,name,sub,tone,label)=>x.built?`<figure class="cb-fig">${rocketFigureSVG(x.built,x.paint,sub,tone,label)}<figcaption>${name}</figcaption></figure>`:'';
  const held=next&&next.back?next.back.held:null, tone=!next||!next.kind||held===null?'#e8b64c':held?'#5fae62':'#e8604c', changed=after&&(next?next.back.changed:plan.changed), lesson=next?next.back.lesson:lessonOf(was);
  showModal(`<h2>${esc(was.name)}: ${next&&next.kind==='success'?'then and now':'what went wrong'}</h2>
    <div class="cb-figs">${fig(was,`<b>${esc(rocketName(was.hull))}</b><br>${dayToDate(was.down||was.up)}<br><span style="color:var(--bad)">${esc(p)} ${lost?'failed':'fell short'}</span>`,was.sub,'#e8604c',`${rocketName(was.hull)}, with the ${p} marked as the part that failed`)}${after?fig(after,`<b>${esc(next?rocketName(next.hull):plan.name)}</b><br>${next?dayToDate(next.up):'next attempt'}<br><span style="color:${tone}">${next&&next.kind?held===null?'not reached':held?`${esc(p)} ${partDid(was.sub)}`:`${esc(p)} failed again`:next?'under way':'not flown yet'}</span>`,was.sub,tone,`The next attempt, with the ${p} marked`):''}</div>
    ${next&&next.kind?`<p class="cb-verdict">${esc(comebackVerdict(next))}</p>`:''}${comebackTrackHTML(was,next)}
    <div class="cb-text"><h3>What is known</h3><p>The ${esc(p)} ${lost?'failed':'fell short'} on ${esc(rocketName(was.hull)||'this flight')}.${story?` ${esc(story)}`:''}</p>
    <p>${esc(lessonText(lesson,was.sub))}${inv&&inv.finding==null?` A design flaw is about ${Math.round((inv.est||0)*100)}% likely.`:''}</p>
    ${after?`<h3>${next?'What was different':'What is different so far'}</h3>${changed===null||changed===undefined?'<p class="muted">The older design was not kept, so they cannot be compared.</p>':changed.length?`<ul class="cb-list">${changed.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>The rocket itself is the same.</p>'}`:''}</div>
    <div class="page-actions">${inv&&!inv.program?`<button class="btn" type="button" onclick="hideModal();setTab('bench')">Decide what to do about it</button>`:''}<button class="btn ghost" type="button" onclick="hideModal();openRecordOf('rocket','${esc(was.hull||'')}')">${esc(rocketName(was.hull)||'Rocket')} in the record</button><button class="btn" type="button" onclick="hideModal()">Close</button></div>`);
}
const failureLink=(id,label)=>`<button class="link-btn" type="button" onclick="showFailure('${esc(id)}')">${label}</button>`;
/* On the last-flight card: what went wrong, or how this attempt answers the one before. */
function lastFlightComebackHTML(d){
  const f=d&&flightRecord(d.flight); if(!f||!f.kind) return ''; if(!f.back) return f.sub?`<div class="cb-line">${failureLink(f.id,'See what went wrong')}</div>`:'';
  return `<div class="cb-line"><b>${esc(comebackVerdict(f))}</b> ${failureLink(f.id,f.kind==='success'?'Then and now':'See what went wrong')}</div>`;
}
/* Beside a finished rocket: what it has to answer for. */
function beforeFlyingHTML(m,rec){
  const was=failureBehind(m,((rec&&hullById(rec.hullId))||{}).familyId); if(!was) return ''; const c=rec&&hardwareChanges(was.built,rec.config||hardwareConfig(rec.spec,m));
  return `<div class="cb-line">Last time, the ${esc(partWord(was.sub))} ${FLIGHT_LOST.test(was.kind)?'failed':'fell short'}. ${esc(lessonText(lessonOf(was),was.sub))}${c?c.length?` ${c.length} thing${c.length===1?' is':'s are'} different on this rocket.`:' This rocket is the same as that one.':''} ${failureLink(was.id,'Compare them')}</div>`;
}

/* --- during the flight --- */
/* Where the attempt before was lost. A flight that only fell short has no such moment on screen. */
function comebackMark(id){
  const f=flightRecord(id), was=f&&f.back&&flightRecord(f.back.of); if(!was||!FLIGHT_LOST.test(was.kind)) return null; const ph=lostIn(was); if(ph==='docking') return null;
  return {deep:ph==='deep',who:rocketName(was.hull)||'the last rocket',part:partWord(was.sub)};
}
/* Said the same way whatever is about to happen, so it cannot give the result away. */
function comebackCaption(s){
  const c=s&&s.comeback; if(!c||(s.effects&&(s.effects.ascentFailure||s.effects.deepFailure))) return ''; if(c.deep?!['orbit','transfer'].includes(s.phase):s.phase!=='ascent') return '';
  const at=c.deep?.42:.5, p=s.phaseProgress; return p<at-.2?'':p<at?`Coming up: where ${c.who} was lost. Watch the ${c.part}.`:p<at+.06?'':p<at+.36?`Past the point where ${c.who} was lost.`:'';
}
function updateFlightComeback(s){
  const text=comebackCaption(s); let e=$('flightComeback'); if(!e){ if(!text) return false; const w=$('flightCanvasWrap'); if(!w||!document.createElement) return false; e=document.createElement('div'); e.id='flightComeback'; e.className='flight-comeback hidden'; e.setAttribute('role','status'); w.appendChild(e); }
  if(e.textContent!==text) e.textContent=text; e.classList.toggle('hidden',!text); return !!text;
}
