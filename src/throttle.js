/* The bottom row of the flight view: what is left in each tank, the speed those tanks still hold, and the throttle.
   Left Shift opens the throttle, Left Ctrl closes it, only while an engine that can be throttled is burning, and only as deep as that engine goes.
   A new setting is flown: the flight model flies the rocket again from the pad with every setting made so far, so the way behind it stays the same and the way ahead is true. */

/* The lowest thrust an engine can hold, as a part of full thrust. Null when it only runs at full. */
function engineThrottleMin(id){ const e=ENGINES[id]; return !e||e.noThrottle||e.solid?null:(e.deepThrottle&&state.research&&state.research.deep_throttling?e.deepThrottle:e.minThrottle)||null; }
const engineThrottleText=id=>{ const m=engineThrottleMin(id); return m?`throttles to ${Math.round(m*100)}%`:'full thrust only'; };

/* Speed left in the tanks, in space and with nothing lost: {boost, stages:[m/s], total}. at: {stage, left, bl, mass, boosting}, in kg. */
function fmSpeedLeft(v,at){
  const out={boost:0,stages:v.stages.map(()=>0),total:0}, i=at.stage, s=v.stages[i], ve=s.ispVac*FM_G0; let m=at.mass, left=Math.max(0,at.left);
  if(at.boosting&&at.bl>0){ const B=v.boosters, vb=B.ispVac*FM_G0, fb=B.thrustVac/vb, fc=s.thrustVac/ve, use=Math.min(left,fc*at.bl/fb), both=(s.thrustVac+B.thrustVac)/(fc+fb)*Math.log(m/(m-at.bl-use)); out.boost=both; m-=at.bl+use+B.dry; left-=use; }
  out.stages[i]=ve*Math.log(m/(m-left)); let above=v.payload; for(let k=v.stages.length-1;k>i;k--){ const x=v.stages[k]; out.stages[k]=x.ispVac*FM_G0*Math.log((above+x.dry+x.prop)/(above+x.dry)); above+=x.dry+x.prop; }
  out.total=out.boost+out.stages.reduce((a,b)=>a+b,0); return out;
}
/* The tanks and the throttle at one moment of a flown plan. */
function flightTanksAt(plan,physics,t){
  const L=plan&&plan.points; if(!L||!L.length||L[0].left==null||!physics) return null; let lo=0, hi=L.length-1; while(lo<hi){ const mid=(lo+hi+1)>>1; if(L[mid].t<=t+1e-6) lo=mid; else hi=mid-1; }
  const a=L[lo], b=L[lo+1], f=b&&b.stage===a.stage&&b.boosting===a.boosting&&b.t>a.t?Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))):0, mix=k=>f?a[k]+(b[k]-a[k])*f:a[k], v=plan._tanks||(plan._tanks=fmVehicleOf(physics)), at={stage:a.stage,left:mix('left'),bl:mix('bl'),mass:mix('mass'),boosting:a.boosting}, dv=fmSpeedLeft(v,at), on=a.on&&t<plan.burnoutTime-1e-6;
  const rows=v.stages.map((s,i)=>({name:'Stage '+(i+1),part:i<at.stage?0:i===at.stage?at.left/s.prop:1,kg:i<at.stage?0:i===at.stage?at.left:s.prop,dv:dv.stages[i],gone:i<at.stage,on:on&&i===at.stage})).reverse(); if(v.boosters) rows.push({name:'Boosters',part:at.boosting?at.bl/v.boosters.prop:0,kg:at.boosting?at.bl:0,dv:dv.boost,gone:!at.boosting,on:on&&at.boosting});
  return {rows,dv:dv.total,on,stage:at.stage,level:a.level,mass:at.mass,left:at.left,bl:at.bl,boosting:at.boosting};
}
const flightLevelAt=(plan,t)=>{ let k=1; if(plan&&plan.throttle) for(const p of plan.throttle){ if(p.t>t+1e-6) break; k=p; } if(k===1) return 1; const drop=plan.stageEvents.find(e=>e.kind==='stage'&&e.index===k.i); return drop&&drop.t<=t?1:k.k; };

let throttleHeld=0, throttleStepAt=0, throttleNote={text:'',until:0};
const throttleSay=text=>{ throttleNote={text,until:performance.now()+3500}; return false; };
/* What the pilot can do now: {t, plan, tanks, engine, min}, or null when there is no climb to steer. */
function flightThrottleNow(){
  const A=animState; if(A&&A.hand){ const H=A.hand, id=H.physics.stages[H.f.i].engine, tanks=H.n&&flightTanksAt(H.live,H.physics,H.T); if(!tanks) return null; tanks.level=H.level; return {A,t:H.T,plan:H.live,tanks,engine:id,min:engineThrottleMin(id)}; } if(!A||A.held||!A.clock||flightCoasting(A)||!flight3dOwnsFrame()) return null; const at=A.virtT-(A.padDur||0); if(at<=0||at>=A.clock.climb) return null;
  const plan=A.clock.plan, t=cape3dWarpAscentTime(plan,at/A.ascentDur), tanks=flightTanksAt(plan,A.spec.physics,t); if(!tanks) return null; const engine=A.spec.physics.stages[tanks.stage].engine; return {A,t,plan,tanks,engine,min:engineThrottleMin(engine)};
}
/* The turn planned for full thrust may be wrong for less. The computer then looks for the best one for the rest of the climb, from where the rocket is now. */
function throttleNewTurn(P,before,set){
  const v=fmVehicleOf(P), base=P.body?steerPlan(P,null):orbitSolve(P).plan, see=turn=>{ const plan=Object.assign({},base,{quick:true,every:1e9,throttle:before.concat(Object.assign({},set,{turn}))}), f=P.body?fbFly(v,P.body,plan):fmFly(v,Object.assign(plan,{dt:.5})); return {turn,ok:f.ok,score:f.end==='broke'?-20000+f.t:f.score==null?f.margin-3*f.trim:f.score}; }; let best=null;
  const now=(before.length&&before[before.length-1].turn)||{kick:base.kick,hop:!!base.hop,dip:base.dip||FM_DIPS[0]}, take=turn=>{ const f=see(turn); if(!best||f.score>best.score) best=f; };
  for(const k of [.8,.6,.45,.3,1.3]){ take(Object.assign({},now,{kick:now.kick*k})); if(best.ok) break; } // most often a gentler lean will do
  if(!best.ok) for(const dip of P.body?[FM_DIPS[0],FM_DIPS[3]]:FM_DIPS){ for(const hop of [false,true]) for(let kick=84;kick>1;kick/=P.body?1.7:1.4) take({kick,hop,dip}); if(best.ok) break; }
  for(const d of [.12,.05]) for(const q of [1+d,1/(1+d)]) take(Object.assign({},best.turn,{kick:best.turn.kick*q})); return best.ok?best.turn:null;
}
/* Would the job still be done if the engine stayed at this setting? The launch was credited at liftoff, so the film may not end another way. */
function throttleMisses(A,was,plan){
  if(was.toOrbit) return plan&&plan.orbit?'':'orbit'; if(!plan||!(plan.burnoutTime>0)) return 'its goal'; const g=was.goal; if(!g) return '';
  const got=p=>g.far?p.rangeKm:p.maxAltitudeKm, first=cape3dTrajectoryPlan(Object.assign({},A.spec.physics,{throttle:undefined}),{isOrbital:false,reqDv:A.spec.reqDv||0}); if(got(was)>=g.km&&got(plan)<g.km) return `its goal, ${subGoalText(g)}`;
  return Math.abs(plan.rangeKm-first.rangeKm)>Math.max(2,first.rangeKm*AIM_TOL)?'the recovery ship':'';
}
function setFlightThrottle(level){
  if(_hand) return handThrottle(level);
  const n=flightThrottleNow(); if(!n) return throttleSay('No engine is running'); if(!n.tanks.on) return throttleSay('The engine is off'); if(!n.min) return throttleSay(`${ENGINES[n.engine]?ENGINES[n.engine].name:'This engine'}: full thrust only`);
  const k=Math.round(Math.max(n.min,Math.min(1,level))*100)/100, {A}=n; if(Math.abs(k-n.tanks.level)<.005) return false; const P=A.spec.physics, bMin=P.boosters?engineThrottleMin(P.boosters.engine):null;
  const before=(P.throttle||[]).filter(e=>e.t<n.t-1e-6), last=before[before.length-1], set=Object.assign({t:n.t,i:n.tanks.stage,k,b:bMin?Math.max(bMin,k):1},last&&last.turn?{turn:last.turn}:null), orbital=!!(A.spec.isOrbital||A.spec.isCislunar);
  const go=e=>{ const physics=Object.assign({},P,{throttle:before.concat(e)}); return {physics,plan:cape3dTrajectoryPlan(physics,{isOrbital:orbital,reqDv:A.spec.reqDv||0})}; }; let now=go(set);
  if(n.plan.orbit&&!(now.plan&&now.plan.orbit)){ const turn=throttleNewTurn(P,before,set); if(turn) now=go(Object.assign({},set,{turn})); }
  const why=throttleMisses(A,n.plan,now.plan); if(why){ throttleHeld=0; return throttleSay(`Any ${k<n.tanks.level?'lower':'higher'} and it would miss ${why}`); } const physics=now.physics;
  A.spec.physics=physics; A.clock=flightClock(A.spec,A); A.virtT=(A.padDur||0)+Math.min(A.clock.climb-.01,cape3dUnwarpAscentTime(A.clock.plan,n.t)*A.ascentDur); throttleNote.until=0; return true;
}
const nudgeThrottle=d=>{ const n=flightThrottleNow(); return setFlightThrottle((n?n.tanks.level:1)+d); };
/* A held key moves it steadily: from full to 40% in about a second. */
function flightThrottleStep(now){ if(!throttleHeld||now-throttleStepAt<65) return; throttleStepAt=now; nudgeThrottle(throttleHeld*.04); }
const throttleKey=e=>e.code==='ShiftLeft'?1:e.code==='ControlLeft'?-1:0;
document.addEventListener('keydown',function(e){ const d=throttleKey(e); if(!d||!animState||isTyping(e)||modalOpen()||(typeof _landing!=='undefined'&&_landing)) return; e.preventDefault(); if(e.repeat) return; throttleHeld=d; throttleStepAt=performance.now(); nudgeThrottle(d*.04); },true);
document.addEventListener('keyup',function(e){ if(throttleKey(e)&&throttleKey(e)===throttleHeld) throttleHeld=0; },true);
if(typeof window!=='undefined'&&window.addEventListener) window.addEventListener('blur',()=>{ throttleHeld=0; });

let flightTanksShown='';
const flightTanksHTML=()=>`<div class="nav-throttle"><span>THROTTLE</span><strong id="navThr"></strong><div class="thr-bar"><i id="navThrBar"></i><b id="navThrMin"></b></div><div class="nav-units"><button type="button" onclick="nudgeThrottle(-.05)" aria-label="Throttle down" title="Throttle down [Left Ctrl]">−</button><button type="button" onclick="nudgeThrottle(.05)" aria-label="Throttle up" title="Throttle up [Left Shift]">+</button></div><small id="navThrNote"></small></div>`;
const flightFuelHTML=()=>`<div class="nav-fuel"><div class="nav-dv" title="The speed the tanks could still give in space, with nothing lost to gravity or air"><span>ΔV LEFT</span><strong id="navDv"></strong></div><div id="navTanks"></div></div>`;
function updateFlightTanks(snapshot){
  const host=$('navTanks'); if(!host||!snapshot) return false; let q=null, d=null; try{ q=cape3dLaunchProfile(snapshot); const P=snapshot.vehicle&&snapshot.vehicle.physics; d=q&&q.trajectory&&flightTanksAt(q.trajectory,P,snapshot.phase==='pad'?0:q.t); }catch(e){} if(!d) return false;
  const pad=snapshot.phase==='pad', lost=!!q.failed, burning=d.on&&!pad&&!lost, eng=snapshot.vehicle.physics.stages[d.stage].engine, min=engineThrottleMin(eng), level=burning?d.level:0, note=performance.now()<throttleNote.until?throttleNote.text:pad?'':!burning?'Engine off':min?`${Math.round(min*100)}% to 100%`:'Full thrust only';
  const key=[d.rows.map(r=>(r.part*100).toFixed(0)+r.dv.toFixed(0)+r.on),level,min,note,lost].join(); if(key===flightTanksShown) return true; flightTanksShown=key;
  $('navDv').textContent=lost?'—':fI(d.dv)+' m/s'; $('navThr').textContent=Math.round(level*100)+'%'; $('navThrBar').style.width=Math.round(level*100)+'%'; $('navThrMin').style.left=Math.round((min||1)*100)+'%'; $('navThrNote').textContent=note;
  host.innerHTML=d.rows.map(r=>`<div class="tank${r.gone||lost?' gone':''}${r.on&&burning?' on':''}" title="${(r.kg/1000).toFixed(1)} t of propellant left"><span>${r.name}</span><i><b style="width:${(r.part*100).toFixed(1)}%"></b></i><em>${r.gone||lost?'gone':Math.round(r.part*100)+'%'}</em><u>${r.gone||lost?'':fI(r.dv)+' m/s'}</u></div>`).join(''); return true;
}
