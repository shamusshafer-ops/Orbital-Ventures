/* OV-P3: what a rocket has to steer with, and how it flies because of it. Turns the design on the bench into the body that flight-body.js flies.
   A fixed fin only keeps it straight. An engine that swings, a steering motor, a moving fin or a gas jet can turn it, each only where it works. */
/* An engine's listed weight includes the frame that holds it; about 60% of it hangs below the tank. */
const JET_PUSH=110, FIN_TURN=20, SKIN_TOUGH=320; // N for a jet on a stage one metre wide; degrees; kPa a small part outside can stand

/* The rocket for mission m, in the shape flight-body.js wants. Null when there is no drawn hull to go by. */
function steerBody(m,spec){
  const l=outLayout(m), H=l&&l.hulls; if(!H||H.length!==spec.stages.length) return null; const items=l.items, last=H.length-1, bst=items.find(t=>t.kind==='booster'), swing=id=>((ENGINES[id]||{}).swing||0)*Math.PI/180, crew=m&&m.crew>0;
  const engAt=i=>items.filter(t=>t.kind==='engine').sort((a,b)=>a.y-b.y)[i], hulls=H.map((h,i)=>{ const s=spec.stages[i], e=ENGINES[s.engine]||{}, at=engAt(i); return {y0:h.y0,H:h.H,D:h.D,foot:at?at.y+at.h*.6:Math.max(0,h.y0-h.D*.5),eng:(e.mass||0)*600*s.count,swing:swing(s.engine),roll:s.count>1||!!e.vanes}; });
  const top=l.height, head=H[last].y0+H[last].H, noseD=l.cover?l.cover.r*2:H[last].D, tail=Math.max(1,...outStock(l).map(p=>p.k)), all=outSpread(state.outside?state.outside.parts:outStock(l),H), mount=t=>(t.d.hold*Math.pow(t.s,2.4)+all.filter(e=>e.d.brace&&e.p.st===t.p.st&&hullTurn(e.a,t.a)<12&&Math.abs(e.y-t.y)<t.h/2).reduce((n,e)=>n+e.d.brace*Math.pow(e.s,2.4),0))*1000*FM_G0, parts=all.map(p=>({st:p.p.st,y:p.Y,a:Math.PI-p.a*Math.PI/180,r:Math.hypot(p.x,p.z),kg:outShell(p)*1000,fuel:outFuel(p)*1000,push:(p.d.push||0)*1000*p.s*p.s,jets:p.d.jets?JET_PUSH*p.s*p.s:0,spin:!!p.d.spin,
    fin:p.d.fin?{slope:FIN_FLAT(p.d.fin,p.p.k)*Math.PI/4*H[p.p.st].D**2,area:(p.d.fin[0]+p.d.fin[1])/2*p.d.fin[2]*p.s*p.s,move:p.d.move?FIN_TURN*Math.min(1.2,p.d.move)*Math.PI/180:0,tol:p.d.tol*1000,lim:p.d.tol*1000/outBig(p,tail)}:0,what:outName(p.d,1),mount:p.d.fuel?mount(p):0,tough:p.d.fin||p.d.fuel||p.d.rib||p.d.low||p.d.brace?0:SKIN_TOUGH*1000}));
  const ribs=parts.length?all.filter(p=>p.d.rib).length:0;
  const fine=o=>JSON.parse(JSON.stringify(o,(k,x)=>typeof x==='number'?Math.round(x*1e5)/1e5:x));
  return fine({top,noseD,noseLen:Math.max(noseD,Math.min(top-head,noseD*3)),load:{y:(head+top)/2,len:top-head},hulls,parts,hold:FB_HOLD*Math.max(.7,Math.min(2.5,11/(top/Math.max(...H.map(h=>h.D)))))*(1+.25*Math.min(1,ribs/6/H.length)),
    boosters:spec.boosters&&bst?{y0:bst.y,H:bst.h,r:Math.hypot(bst.x||0,bst.z||0)||H[0].D/2+(bst.D||1)/2,side:(bst.D||1)*bst.h*Math.min(2,spec.boosters.count),swing:swing(spec.boosters.engine)}:null});
}

/* --- one flight of the body for each rocket, kept --- */
let steerRough=0; // the designer looks over many rockets with a roughly set turn, and tunes only the one it picks
const bodySeen=new Map(), bodyKeep=(key,make)=>{ if(bodySeen.has(key)) return bodySeen.get(key); const x=make(); bodySeen.set(key,x); if(bodySeen.size>2000) bodySeen.delete(bodySeen.keys().next().value); return x; };
const bodyKey=(p,goal)=>JSON.stringify([p.payload,p.stages,p.boosters,p.nose||p.fairing,p.noseK,p.side,p.fairingMass,p.spin,p.body,goal]);
const bodyKm=(goal,f)=>Math.max(0,goal.far?f.range:f.apex)/1000;
/* The planned turn, set for how this body really flies. */
function steerPlan(p,goal){ return bodyKeep((steerRough?'rough':'turn')+bodyKey(p,goal),()=>{
  const v=fmVehicleOf(p); if(goal) return fbBest(v,p.body,{kick:subPath(p,goal).kick,dip:30,spin:p.spin,top:!goal.far},f=>bodyKm(goal,f)-goal.km); const s=orbitSolve(p); return s.ok?fbBest(v,p.body,s.plan,null,s.margin,steerRough):s.plan; }); }
const bodyKick=(p,goal)=>steerPlan(p,goal).kick;
/* How that flight ends with the tanks run dry: {end, ok, margin, km, worst, ...}. Null for a record without a body. */
function bodySolve(p,goal){ if(!p.body||steerBlind||orbitSketch) return null; return bodyKeep((steerRough?'near':'end')+bodyKey(p,goal),()=>{ const v=fmVehicleOf(p); let f=goal?null:fbFly(v,p.body,Object.assign({},orbitSolve(p).plan,{every:1e9})); if(!f||!(f.ok&&f.margin>500&&f.trim<100)) f=fbFly(v,p.body,Object.assign({},steerPlan(p,goal),{every:1e9})); const e=f.events.find(x=>x.kind==='broke'); return {end:f.end,ok:f.ok,margin:f.margin,trim:f.trim,km:goal?bodyKm(goal,f):0,worst:f.worst/p.body.hold,maxQ:f.maxQ/1000,t:f.t,q:e?e.q/1000:0,stage:e?e.index:0}; }); }
/* The turn as it goes in still air: what the computer has in its memory when the wind blows. Up to the moment the engine stops or it steers for the orbit. */
const pitchProgram=(p,goal,kick,hop)=>bodyKeep('prog'+kick+(hop===undefined?'':hop)+bodyKey(p,goal),()=>{ const f=fbFlight(fmVehicleOf(p),p.body,Object.assign({},steerPlan(p,goal),{kick,quick:false},hop===undefined?null:{hop},{quick:false,every:.5,top:false})), out=[]; for(let n=0;n<200000&&f.step()&&!f.aimed&&!f.off;n++); for(const q of f.points) out.push({t:q.t,nose:Math.asin(Math.max(-1,Math.min(1,q.X[0]*q.up[0]+q.X[1]*q.up[1]+q.X[2]*q.up[2]))),path:Math.asin(Math.max(-1,Math.min(1,q.climb)))}); return out; });
/* A launch record flown for the screen and the debrief: the body if it has one, else the point. */
/* The turn for this day's wind. The winds are measured before a launch: when the usual turn does not reach orbit in them, another lean, or a climb without the coast, is flown instead. */
function dayPlan(p,goal){
  const s=steerPlan(p,goal), as=(kick,hop)=>({day:p.day,kick,hop,prog:pitchProgram(p,goal,kick,hop)}); if(goal){ const kick=p.kick||s.kick; return {day:p.day,kick,prog:pitchProgram(p,goal,kick)}; }
  return bodyKeep('day'+JSON.stringify(p.day)+bodyKey(p,goal),()=>{ const v=fmVehicleOf(p), H=!!s.hop; let best=null; for(const [k,hop] of [[1,H],[1,!H],[.95,H],[1.05,H],[.92,!H],[1.08,!H],[.85,H],[.85,!H]]){ const q=as(s.kick*k,hop), f=fbFly(v,p.body,Object.assign({},s,{quick:false,every:1e9,top:false,throttle:p.throttle},q)), x=f.end==='broke'?-20000+f.t:f.margin; if(!best||x>best.x) best={x,q}; if(f.ok&&f.margin>50) break; } return best.q; });
}
function flyRecord(p,goal){
  if(!p.body){ const s=goal?null:orbitSolve(p), more=p.throttle?{throttle:p.throttle}:null; return fmFly(fmVehicleOf(p),goal?{kick:p.kick||subPath(p,goal).kick,dip:30,spin:p.spin,cutoff:p.cutoff||0,throttle:p.throttle}:more?Object.assign({},s.plan,more):s.plan); }
  const plan=Object.assign({},steerPlan(p,goal),{quick:false,every:.25,top:false,throttle:p.throttle}); if(goal){ plan.cutoff=p.cutoff||0; if(p.kick) plan.kick=p.kick; } if(p.day) Object.assign(plan,dayPlan(p,goal)); return fbFly(fmVehicleOf(p),p.body,plan);
}
/* An empty stage hangs on for a moment before it is let go. On screen the two are one, unless the wait is long. */
function shownEvents(E){ const out=[]; E.forEach((e,i)=>{ if(e.kind==='dry'){ const s=E.slice(i+1).find(x=>x.kind==='stage'); if(!s||s.t-e.t>FM_SEP_GAP) out.push(Object.assign({},e,{kind:'cut'})); return; } const d=e.kind==='stage'&&E.slice(0,i).reverse().find(x=>x.kind==='dry'&&x.index===e.index); out.push(d&&e.t-d.t<=FM_SEP_GAP?Object.assign({},e,{t:d.t}):e); }); return out; }
const darkSpans=E=>E.map((e,i)=>e.kind==='cut'||e.kind==='stage'?{a:e.t,b:(E.slice(i+1).find(x=>x.kind==='light')||e).t,from:e.kind}:null).filter(w=>w&&w.b-w.a>FM_SEP_GAP+1);

/* --- the verdict --- */
const steerParts=(b,i)=>({swing:b.hulls[i].swing>0,push:b.parts.some(p=>p.st===i&&p.push),fins:b.parts.some(p=>p.st>=i&&p.fin&&p.fin.move),jets:b.parts.some(p=>p.st===i&&p.jets),spin:i>0&&b.parts.some(p=>p.st===i&&p.spin)});
const steerCan=(b,i)=>{ const s=steerParts(b,i); return s.swing||s.push||s.fins||s.spin; };
let _steerRead=null, _steerBusy=false;
/* Does the rocket on the bench hold its course? {doom:{sub,part,text,story,t}|null, worst, body}. The hangar, the odds and the launch all read it. */
function steerRead(m){
  if(!m||steerBlind||orbitSketch||_steerBusy) return null; const key=[steerRough,benchDesignSig(),m.id,m._arch&&m._arch.id,JSON.stringify(curParts()),JSON.stringify(state.transfer),JSON.stringify(state.outside),JSON.stringify(state.capsule||0),state.cutoff||0,Object.keys(state.research||{}).length,m.payload].join('|'); if(_steerRead&&_steerRead.key===key) return _steerRead.v;
  _steerBusy=true; let v=null; try{ v=steerJudge(m); } finally{ _steerBusy=false; } _steerRead={key,v}; return v;
}
function steerJudge(m){
  const v=computeVehicle(), p=flightPhysicsSpec(m,v,{}), goal=subGoal(m); if(!p.body||!(v.twr>1)) return null; if(goal?subKeep('spare'+subKey(p,goal),()=>subStop(fmVehicleOf(p),p,goal,goal.far?subPath(p,goal).kick:1).spare)<0:!orbitSolve(p).ok) return null; // too little fuel is another matter
  const f=bodySolve(p,goal), n=p.stages.length, i=f.stage, word=n>1?`Stage ${i+1}`:'The rocket', at=Math.round(f.t), out={doom:null,worst:f.worst,body:p.body,f}; if(f.end!=='broke'&&(goal?f.km>=goal.km*.97:f.end==='orbit'||f.end==='short')){
    const stop=goal?cutoffCommand(m,v):0, g=stop?flyRecord(Object.assign({},p,{cutoff:stop}),goal):null, e=g&&g.end==='broke'&&g.events.find(x=>x.kind==='broke'); if(e) out.doom={sub:'structures',part:'the engine stop',t:e.t,stage:e.index,text:`Stopping the engine at T+${stop.toFixed(1)} s leaves it without steering in thick air. It tips over and breaks up. Stop it at another moment, or fit bigger fins.`,story:'with its engine stopped it had nothing to steer with. It swung its nose into the wind, and the air broke it up.'};
    return out; }
  const B=p.body, bare=B.hulls.findIndex((h,k)=>!steerCan(B,k)), broke=f.end==='broke', k=broke?i:Math.max(0,bare), blind=!steerCan(B,k), name=n>1?`Stage ${k+1}`:'This rocket';
  const V=fmVehicleOf(p), M=fbMass(V,B,k,V.stages[k].prop,0,0,false,false), lean=Math.hypot(M.y,M.z);
  if(lean>B.hulls[k].D*.02){ out.doom={sub:'structures',part:'the uneven load',t:broke?f.t:null,stage:k,text:`${n>1?`Stage ${k+1}`:'The rocket'} is lopsided: its weight sits ${Math.round(lean*100)} cm off centre, and it cannot be held straight. ${broke?`It turns over ${at} s after liftoff.`:'It never gets there.'}`,story:`the uneven load pulled ${n>1?`stage ${k+1}`:'the rocket'} over faster than it could steer${broke?', and it broke up':''}.`}; return out; }
  out.doom=blind?{sub:'structures',part:'the lack of steering',t:broke?f.t:null,stage:k,text:`${name} has nothing to steer with. ${broke?`It tips over and breaks up ${at} s after liftoff.`:'It wanders off course.'} Give it moving fins, vernier engines, or an engine that swings.`,story:`${n>1?`stage ${k+1}`:'the rocket'} had nothing to steer with. ${broke?'It tipped over, and the air broke it up.':'It wandered off course and never got there.'}`}
    :broke?{sub:'structures',part:'the balance of the rocket',t:f.t,stage:k,text:`${word} tips over ${at} s after liftoff and breaks up. The nose catches more air than the tail, faster than it can steer. Put fins low down, or bigger ones.`,story:`${n>1?`stage ${i+1}`:'the rocket'} swung its nose into the wind faster than it could steer, and the air broke it up.`}
    :{sub:'structures',part:'the steering',t:null,stage:k,text:'It cannot hold its course well enough to get there. It needs stronger steering, or fins low down.',story:'it could not hold its course, and never got there.'};
  return out;
}

/* Parts that would let this rocket hold its course, added to what it has: {parts, added:'4 steering fins'} or null. Tried in flight, the lightest first. */
function steerFix(m){
  const doom=steerRead(m), l=outLayout(m); if(!doom||!doom.doom||!l) return null; const was=state.outside, have=(was?was.parts:outStock(l)).map(p=>Object.assign({},p)), H=l.hulls, uneven=doom.doom.part==='the uneven load'; if(uneven) return null;
  const bare=!steerCan(doom.body,doom.doom.stage), out=(sets)=>{ const parts=have.filter(p=>!sets.some(s=>OUT_PARTS[s[0]].fin&&OUT_PARTS[p.def].fin&&p.st===s[1])); for(const [def,st,n,k] of sets){ if(!outOpen(OUT_PARTS[def])) return null; let ok=false; for(const a of [0,45,22.5]){ const p={uid:outUid(parts),def,st,a,y:OUT_PARTS[def].fin?0:.15,n,k}; p.y=outYs(p,l); if(!outRefuses(parts,p,H)){ parts.push(p); ok=true; break; } } if(!ok) return null; } return parts; };
  let sets=[], parts=null; const rank=['fin_swept','fin_move','fin_shape','vernier'].filter(d=>outOpen(OUT_PARTS[d])), say=x=>x.map(([d,st,n])=>`${n} ${outName(OUT_PARTS[d],n)}${H.length>1?` on stage ${st+1}`:''}`).join(' and ');
  try{ for(let round=0;round<H.length;round++){ const r=steerRead(m); if(!r||!r.doom) break; const st=r.doom.stage, blind=!steerCan(r.body,st); let best=null;
      const tries=[]; for(const d of rank) if(!(blind&&d==='fin_swept')) for(const k of [1,1.3,1.6]) tries.push([[d,st,4,k]]); if(rank.includes('vernier')) for(const d of rank) if(d!=='vernier') tries.push([['vernier',st,4,1],[d,st,4,1.3]]);
      for(const t of tries){ const p=out(sets.concat(t)); if(!p) continue; state.outside={parts:p}; const q=steerRead(m); if(!q||!q.doom){ best={t,p}; break; } if(q.doom.stage>st&&!best) best={t,p}; }
      if(!best) return null; sets=sets.concat(best.t); parts=best.p; state.outside={parts}; }
    const end=steerRead(m), more=outRead(m); return parts&&(!end||!end.doom)&&!(more&&more.doom)?{parts,added:say(sets)}:null;
  } finally{ state.outside=was; }
}

/* --- what the hangar says about it --- */
const engineSwingText=e=>e.swing?`It leans ${e.swing}° each way to steer${e.vanes?', with vanes in the exhaust':''}.`:'Its nozzle is fixed: it cannot steer.';
/* What stage i steers with, in words. */
function steerWith(m,i){ const s=state.stages[i], e=s&&ENGINES[s.eng]; if(!e) return ''; const l=outLayout(m), P=(state.outside?state.outside.parts:l?outStock(l):[]).filter(p=>OUT_PARTS[p.def]), on=f=>P.some(p=>f(OUT_PARTS[p.def],p)), out=[];
  if(e.swing) out.push(`its engine, ${e.swing}°`); if(on((d,p)=>d.push&&p.st===i)) out.push('vernier engines'); if(on((d,p)=>d.fin&&d.move&&p.st>=i)) out.push('moving fins, in air'); if(on((d,p)=>d.jets&&p.st===i)) out.push('attitude thrusters'); if(i>0&&!e.swing&&on((d,p)=>d.spin&&p.st===i)) out.push('its spin, held still'); return out.length?out.join(', '):'nothing'; }
function steerRowsHTML(m){ return state.stages.map((s,i)=>`<div class="shop-row"><span>${state.stages.length>1?`Stage ${i+1} steers`:'Steers'} with</span><b>${steerWith(m,i)}</b></div>`).join(''); }
const steerFixHTML=m=>{ const r=steerRead(m); return r&&!r.doom?windFixHTML(m):r&&r.doom&&/balance|steering/.test(r.doom.part)?'<div class="hangar-row"><button class="btn ghost" type="button" onclick="steerFixApply()" title="Adds the lightest fins or vernier engines you have that keep it straight">Make it steerable</button></div>':''; };
function steerFixApply(){
  if(!guardOrdinaryAction('Vehicle redesign')) return false; const m=curMission(), fix=steerFix(m), say=t=>{ if(hangarBuilding()) hangarSay(t); else announceAction(t); };
  if(!fix){ say('No fins or motors you have today can hold this one. Give it more propellant, a longer body, or a gentler engine.'); return false; }
  benchTakeOver(); state.outside={parts:fix.parts}; benchBuild(); render(); const t=`Added ${fix.added}. It holds its course now.`; if(hangarBuilding()) hangarAfter(t); else announceAction(t); return true;
}
