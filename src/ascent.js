/* OV-F2: the flight as the screen, the debrief and the money read it. The flight model flies it: orbit.js to orbit, suborbit.js for one that comes back down.
   Nothing here draws or depends on the frame rate. The cape3d names are older than this file. */
const cape3dTrajectoryCache=new Map(), cape3dTrajectoryObjectCache=typeof WeakMap!=='undefined'?new WeakMap():null;
function cape3dTrajectoryPlan(physics, options){
  if(!physics||!physics.stages||!physics.stages.length) return null;
  const orbital=!!(options&&options.isOrbital), goal=orbital?null:physics.goal||subGoalFor(Number(options&&options.reqDv)||0), variant=orbital?'orbit':'s'+goal.far+goal.km+'/'+goal.slope, seen=cape3dTrajectoryObjectCache&&cape3dTrajectoryObjectCache.get(physics); if(seen&&seen[variant]) return seen[variant];
  const key=variant+JSON.stringify(physics); let plan=cape3dTrajectoryCache.get(key);
  if(!plan){ plan=orbital?orbitPlan(physics):subPlan(physics,goal); cape3dTrajectoryCache.set(key,plan); if(cape3dTrajectoryCache.size>64) cape3dTrajectoryCache.delete(cape3dTrajectoryCache.keys().next().value); }
  if(cape3dTrajectoryObjectCache) cape3dTrajectoryObjectCache.set(physics,Object.assign(seen||{},{[variant]:plan})); return plan;
}
/* Puts a flown record in place of the planned one for this launch (a flight by hand). */
function setTrajectoryPlan(physics,options,plan){ const goal=options.isOrbital?null:physics.goal||subGoalFor(Number(options.reqDv)||0), variant=options.isOrbital?'orbit':'s'+goal.far+goal.km+'/'+goal.slope; if(cape3dTrajectoryObjectCache) cape3dTrajectoryObjectCache.set(physics,{[variant]:plan}); }
function cape3dTrajectorySample(plan, phase, progress){
  if(!plan||!plan.points||!plan.points.length) return null;
  const p=Math.max(0,Math.min(1,progress||0)), end=phase==='ascent'?plan.burnoutTime:plan.impactTime, start=phase==='suborbital'?plan.burnoutTime:0, time=start+(end-start)*p, pts=plan.points;
  let lo=0,hi=pts.length-1; while(lo<hi){ const mid=(lo+hi)>>1; if(pts[mid].t<time) lo=mid+1; else hi=mid; }
  const b=pts[lo], a=pts[Math.max(0,lo-1)], f=b.t===a.t?0:(time-a.t)/(b.t-a.t), lerp=(u,v)=>u+(v-u)*f;
  return {t:time,xKm:lerp(a.xKm,b.xKm),altitudeKm:Math.max(0,lerp(a.altitudeKm,b.altitudeKm)),vx:lerp(a.vx,b.vx),vy:lerp(a.vy,b.vy),speedMps:lerp(a.speedMps,b.speedMps),qKpa:lerp(Number(a.qKpa)||0,Number(b.qKpa)||0),...(a.nose!=null&&b.nose!=null?{nose:lerp(a.nose,b.nose)}:null)};
}

/* --- engine cutoff --- */
const RANGE_AIMS={first_flight:60,sounding:100,reach_space:200,high_alt:600,reentry_test:3700}; // km downrange, where the recovery ship waits
const AIM_TOL=.05, AIM_BONUS=.15, TIMER_ERR_S=.25, TIMER_ERR_COMPUTER_S=.08, THRUST_SCATTER=.015, ISP_SCATTER=.005;
const rangeAim=m=>m&&RANGE_AIMS[m.id]||0;
const timerError=()=>state.research&&state.research.digital_computer?TIMER_ERR_COMPUTER_S:TIMER_ERR_S;
function cutoffApplies(m){ return !!m&&!m.profile&&!m.tanker&&!missionReachesOrbit(m)&&Math.round(m.days||0)===0; }
function flightPlanFor(m,v,flown){ return cape3dTrajectoryPlan(flightPhysicsSpec(m,v,flown||{}),{isOrbital:missionReachesOrbit(m),reqDv:(m&&m.reqDv)||0}); }
/* The span the engine can be told to stop in: late enough to meet the job's goal, no later than the tanks last. */
function cutoffLimits(m,v){
  if(!cutoffApplies(m)) return null;
  const last=state.stages[state.stages.length-1], dry=flightPlanFor(m,v); if(!dry||!dry.airborne) return null;
  const burn=dry.burnoutTime, spare=v.totalDv-effectiveReqDv(m), ev=dry.stageEvents, start=(ev.length?ev[ev.length-1].t:0)+1;
  if(ENGINES[last.eng]&&ENGINES[last.eng].solid) return {ok:false,burn,why:'A solid motor burns until it is empty. It cannot be shut down.'};
  if(spare<=0||start>=burn-.3) return {ok:false,burn,why:'This rocket needs all its propellant for the job.'};
  const p=subPath(flightPhysicsSpec(m,v,{}),subGoal(m)), min=p.cut?Math.ceil(Math.max(start,p.cut)*10-1e-6)/10:burn; return min<burn-.15?{ok:true,min,burn}:{ok:false,burn,why:'This rocket needs all its propellant for the job.'};
}
/* What the flight computer will carry out: seconds after liftoff, or 0 to run the tanks dry. */
function cutoffCommand(m,v){ if(!state.cutoff||!cutoffApplies(m)) return 0; const lim=cutoffLimits(m,v); return !lim||!lim.ok||state.cutoff>=lim.burn-.05?0:Math.max(lim.min,state.cutoff); }
function cutoffForecast(m,v){
  const cmd=cutoffCommand(m,v), km=o=>flightPlanFor(m,v,Object.assign({cutoff:cmd},o)).rangeKm, plan=flightPlanFor(m,v,{cutoff:cmd}), te=timerError();
  const timer=cmd?(km({cutoff:cmd+te})-km({cutoff:cmd-te}))/2:0, thrust=(km({thrustK:1+THRUST_SCATTER,ispK:1+ISP_SCATTER})-km({thrustK:1-THRUST_SCATTER,ispK:1-ISP_SCATTER}))/2;
  return {cmd,km:plan.rangeKm,highKm:plan.maxAltitudeKm,burn:plan.burnoutTime,spreadKm:Math.hypot(timer,thrust)};
}
/* The flight as it went: the command, then the timer, then the engine's own scatter, then any fault, each with the distance it moved. */
function drawFlown(m,v,out,rnd,day){
  if(!cutoffApplies(m)) return null; const tri=()=>rnd()-rnd(), cmd=cutoffCommand(m,v), te=tri()*timerError(), thrustK=1+THRUST_SCATTER*tri(), ispK=1+ISP_SCATTER*tri(), early=.12+.2*rnd();
  const last=state.stages[state.stages.length-1], base=flightPlanFor(m,v,{cutoff:cmd}); if(!base||!base.airborne) return null;
  const at=cmd?cmd+te:0, r1=flightPlanFor(m,v,{cutoff:at}), r2=flightPlanFor(m,v,{cutoff:at,thrustK,ispK}), ev=r2.stageEvents;
  const faulty=out.kind==='partial'&&out.subsystem==='avionics'&&!(ENGINES[last.eng]&&ENGINES[last.eng].solid), cutoff=faulty?Math.max((ev.length?ev[ev.length-1].t:0)+.6,r2.burnoutTime*(1-early)):at;
  const r3=faulty?flightPlanFor(m,v,{cutoff,thrustK,ispK}):r2, aim=rangeAim(m), r4=day?flightPlanFor(m,v,{cutoff,thrustK,ispK,day}):r3;
  return {cmd,timer:cmd?te:0,thrustK,ispK,cutoff,faulty,planKm:base.rangeKm,timerKm:r1.rangeKm-base.rangeKm,scatterKm:r2.rangeKm-r1.rangeKm,faultKm:r3.rangeKm-r2.rangeKm,windKm:r4.rangeKm-r3.rangeKm,km:r4.rangeKm,aim,hit:!!aim&&out.kind==='success'&&Math.abs(r4.rangeKm-aim)<=aim*AIM_TOL};
}
const signedKm=x=>(x<0?'−':'+')+kmText(Math.abs(x));
function flownText(f){
  if(!f||!(f.km>0)) return ''; if(f.byHand) return `You flew it. It landed ${kmText(f.km)} away.`; const by=[];
  if(f.cmd) by.push(Math.abs(f.timer)<.005?'the timer was on time':`the timer ran ${Math.abs(f.timer).toFixed(2)} s ${f.timer<0?'early':'late'} (${signedKm(f.timerKm)})`);
  by.push(`the engine gave ${Math.abs((f.thrustK-1)*100).toFixed(1)}% ${f.thrustK<1?'less':'more'} thrust than planned (${signedKm(f.scatterKm)})`);
  if(f.faulty) by.push(`a guidance fault shut the engine down early (${signedKm(f.faultKm)})`);
  if(Math.abs(f.windKm||0)>=.05) by.push(`the wind carried it (${signedKm(f.windKm)})`);
  const list=by.length>1?by.slice(0,-1).join(', ')+' and '+by[by.length-1]:by[0];
  return `${f.cmd?`Set to cut off at T+${f.cmd.toFixed(1)} s`:'Set to run dry'}, for ${kmText(f.planKm)}. It landed at ${kmText(f.km)}: ${list}.`;
}
const aimText=f=>!f||!f.aim?'':f.hit?`Inside the recovery area at ${f.aim} km: +${Math.round(AIM_BONUS*100)}% pay.`:`The recovery ship waited at ${f.aim} km.`;

/* --- what broke, and what it left behind --- */
/* For each system: three parts, and three readings with what each part does to them. A reading shows the broken part three times in four. */
const FAULT_READ_TRUE=.75;
const FAULTS={
  propulsion:{parts:{pump:'turbopump',injector:'injector',valve:'propellant valve'},reads:{'Chamber pressure':{pump:'sagged over two seconds',injector:'swung up and down',valve:'dropped at once'},'Vibration':{pump:'a rising whine',injector:'a hard shake',valve:'normal'},'Pump speed':{pump:'ran away',injector:'steady',valve:'rose a little'}}},
  structures:{parts:{tank:'tank wall',fin:'fin mount',nose:'nose section'},reads:{'Tank pressure':{tank:'fell before the break',fin:'steady',nose:'jumped at the break'},'Attitude':{tank:'straight',fin:'a growing roll',nose:'a sudden pitch'},'Highest strain':{tank:'at the tank',fin:'at the tail',nose:'at the front'}}},
  separation:{parts:{bolts:'release bolts',pushers:'pushers',ignition:'upper-stage igniter'},reads:{'Release signal':{bolts:'one bolt silent',pushers:'all fired',ignition:'all fired, on time'},'Gap between stages':{bolts:'opened on one side',pushers:'opened slowly',ignition:'opened cleanly'},'Upper engine':{bolts:'held off',pushers:'lit too close',ignition:'never lit'}}},
  boosters:{parts:{casing:'casing',nozzle:'nozzle',mount:'mount'},reads:{'Booster pressure':{casing:'fell suddenly',nozzle:'fell slowly',mount:'normal'},'Side temperature':{casing:'a hot spot',nozzle:'hot at the tail',mount:'normal'},'Attitude':{casing:'a sudden kick',nozzle:'a slow drift',mount:'a wobble'}}},
  avionics:{parts:{gyro:'gyroscope',timer:'flight timer',wiring:'wiring'},reads:{'Attitude signal':{gyro:'drifted',timer:'steady',wiring:'cut in and out'},'Command clock':{gyro:'on time',timer:'jumped ahead',wiring:'on time, with gaps'},'Bus voltage':{gyro:'normal',timer:'normal, then a step',wiring:'spiked'}}},
  deep_propulsion:{parts:{igniter:'restart igniter',insulation:'tank insulation',valve:'propellant valve'},reads:{'Restart':{igniter:'no flame',insulation:'lit, then faded',valve:'lit late'},'Tank pressure':{igniter:'normal',insulation:'climbed for days',valve:'fell slowly'},'Propellant left':{igniter:'as planned',insulation:'well short',valve:'a little short'}}},
  docking:{parts:{latches:'latches',radar:'range radar',thruster:'thruster'},reads:{'Contact':{latches:'made, then lost',radar:'too fast',thruster:'off centre'},'Range signal':{latches:'steady',radar:'jumped',thruster:'steady, with drift'},'Thruster firing':{latches:'normal',radar:'late',thruster:'uneven'}}},
  life_support:{parts:{oxygen:'oxygen supply',scrubber:'air scrubber',seal:'cabin seal'},reads:{'Cabin pressure':{oxygen:'normal',scrubber:'a little high',seal:'fell'},'Carbon dioxide':{oxygen:'normal, then low',scrubber:'climbed',seal:'normal'},'Oxygen flow':{oxygen:'stopped',scrubber:'normal',seal:'rose to keep up'}}}};
const sideDraws=seed=>()=>mulberryValue(seed=(seed+MULBERRY_INCREMENT)>>>0); // a private run of the campaign's generator
function drawFault(m,v,out,rnd,flown){
  const def=FAULTS[out.subsystem]; if(!def) return null; const trust=outTrust(m,out.subsystem,FAULT_READ_TRUE);
  const keys=Object.keys(def.parts), known=state.flaws&&state.flaws[out.subsystem]&&state.flawPart&&state.flawPart[out.subsystem], pick=keys[Math.floor(rnd()*3)], part=def.parts[known]?known:pick, others=keys.filter(k=>k!==part);
  const reads=Object.keys(def.reads).map(n=>{ const a=rnd(), b=rnd(); return [n,def.reads[n][a<trust?part:others[b<.5?0:1]]]; }), u=rnd(), w=rnd(), fault={part,reads,t:null};
  if(!endedInClimb(out)) return fault;
  const plan=flightPlanFor(m,v,flown), B=plan&&plan.burnoutTime||0; if(!(B>0)) return fault; const ev=plan.stageEvents, boost=ev.find(x=>x.kind==='booster'), seps=ev.filter(x=>x.kind==='stage');
  if(out.certainAt!=null){ fault.t=Math.max(.1,Math.min(plan.impactTime-.05,out.certainAt)); return fault; }
  let t=B*(.08+.86*u);
  if(out.subsystem==='structures'){ let top=plan.points[0]; for(const p of plan.points) if(p.t<=B&&p.qKpa>top.qKpa) top=p; t=top.t+B*.12*(u-.5); }
  else if(out.subsystem==='separation'&&seps.length) t=seps[Math.floor(w*seps.length)].t+.3;
  else if(out.subsystem==='boosters'&&boost) t=boost.t*(.1+.85*u);
  fault.t=Math.round(Math.max(B*.05,Math.min(B*.97,t))*10)/10; return fault;
}
/* Where the climb on screen reaches a given flight time: the 3D view slows some moments down. */
function flightFailFrac(spec){
  const t=spec&&spec.failT; if(t==null||!spec.physics) return ASCENT_FAIL_FRAC;
  const plan=cape3dTrajectoryPlan(spec.physics,{isOrbital:!!(spec.isOrbital||spec.isCislunar),reqDv:spec.reqDv||0}); if(!plan) return ASCENT_FAIL_FRAC;
  let lo=0,hi=1; for(let i=0;i<30;i++){ const mid=(lo+hi)/2; if(cape3dWarpAscentTime(plan,mid)<t) lo=mid; else hi=mid; } return Math.max(.02,Math.min(.98,hi));
}

/* --- the panel on a finished rocket --- */
function setCutoff(id,val){
  if(!guardOrdinaryAction('Setting the engine cutoff')) return false; const h=hangarList().find(x=>x.id===id); if(!h||!h.spec) return false;
  const n=Number(val); h.spec.cutoff=val==null||!(n>0)?null:Math.round(n*10)/10; render(); return true;
}
function cutoffLine(m,v){ const f=cutoffForecast(m,v), aim=rangeAim(m), off=Math.abs(f.km-aim)<=aim*AIM_TOL;
  return `<b>${f.cmd?`Cut off at T+${f.cmd.toFixed(1)} s`:`Run dry at T+${f.burn.toFixed(1)} s`}</b> · plan ${kmText(f.km)} away, give or take ${kmText(f.spreadKm)} · ${kmText(f.highKm)} high · <span style="color:var(${off?'--ok':'--warn'})">${off?'in the recovery area':f.km>aim?'too far':'too short'}</span>`; }
function cutoffPreview(el,id){ const h=hangarList().find(x=>x.id===id), box=el&&el.closest&&el.closest('.cutoff-panel'), out=box&&box.querySelector('.cutoff-line'); if(!h||!out) return;
  out.innerHTML=withOrderSpec(h,()=>{ state.cutoff=Number(el.value)||null; return cutoffLine(curMission(),computeVehicle()); }); }
/* Drawn with the rocket's own spec loaded (withOrderSpec). */
function cutoffPanelHTML(rec){
  const m=curMission(), aim=rangeAim(m); if(!rec||!aim||!cutoffApplies(m)) return ''; const v=computeVehicle(), lim=cutoffLimits(m,v); if(!lim) return '';
  const head=`<b>Engine cutoff</b><div class="muted">The recovery ship waits ${aim} km out. Land within ${Math.round(aim*AIM_TOL)} km of it for ${Math.round(AIM_BONUS*100)}% more pay. Missing it costs nothing.</div>`;
  if(!lim.ok) return `<div class="cutoff-panel flag" style="display:block;text-align:left;margin:6px 0">${head}<div class="cutoff-line">${cutoffLine(m,v)}</div><div class="muted">${lim.why}</div></div>`;
  const cmd=cutoffCommand(m,v), at=cmd||Math.floor(lim.burn*10)/10, step=d=>Math.max(lim.min,Math.min(lim.burn,Math.round((at+d)*10)/10));
  return `<div class="cutoff-panel flag" style="display:block;text-align:left;margin:6px 0">${head}<div style="display:flex;gap:6px;align-items:center;margin:5px 0">
    <button class="btn ghost" type="button" aria-label="Cut off a tenth of a second earlier" onclick="setCutoff('${rec.id}',${step(-.1)})">−</button>
    <input type="range" style="flex:1;min-width:0" min="${lim.min}" max="${(Math.ceil(lim.burn*10)/10).toFixed(1)}" step="0.1" value="${at}" aria-label="Engine cutoff, seconds after liftoff" oninput="cutoffPreview(this,'${rec.id}')" onchange="setCutoff('${rec.id}',this.value)">
    <button class="btn ghost" type="button" aria-label="Cut off a tenth of a second later" onclick="setCutoff('${rec.id}',${step(.1)})">+</button>
    <button class="btn ghost" type="button" onclick="setCutoff('${rec.id}',null)" ${cmd?'':'disabled'}>Run dry</button></div><div class="cutoff-line">${cutoffLine(m,v)}</div></div>`;
}
