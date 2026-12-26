/* OV-F2: the flight itself. One fixed 0.2 s step flies the rocket; the screen, the debrief and the money all read the result.
   Nothing here draws or depends on the frame rate. The cape3d names are older than this file. */
const cape3dTrajectoryCache=new Map(), cape3dTrajectoryObjectCache=typeof WeakMap!=='undefined'?new WeakMap():null;
function cape3dTrajectoryPlan(physics, options){
  if(!physics||!physics.stages||!physics.stages.length) return null;
  if(options&&options.isOrbital&&!physics.old){ /* OV-P2: to orbit, the flight model flies it */ const k='orbit'+JSON.stringify(physics); let p=cape3dTrajectoryObjectCache&&(cape3dTrajectoryObjectCache.get(physics)||{}).orbit||cape3dTrajectoryCache.get(k); if(!p){ p=orbitPlan(physics); cape3dTrajectoryCache.set(k,p); if(cape3dTrajectoryCache.size>64) cape3dTrajectoryCache.delete(cape3dTrajectoryCache.keys().next().value); } if(cape3dTrajectoryObjectCache) cape3dTrajectoryObjectCache.set(physics,Object.assign(cape3dTrajectoryObjectCache.get(physics)||{},{orbit:p})); return p; }
  const opts=options||{}, variant=(opts.isOrbital?'o':'s')+':' +(Number(opts.reqDv)||0), objectHit=cape3dTrajectoryObjectCache&&cape3dTrajectoryObjectCache.get(physics);
  if(objectHit&&objectHit[variant]) return objectHit[variant];
  const key=JSON.stringify([physics,variant]);
  if(cape3dTrajectoryCache.has(key)) return cape3dTrajectoryCache.get(key);
  const stages=physics.stages.map(s=>Object.assign({},s)), booster=physics.boosters?Object.assign({},physics.boosters):null, reqDv=Number(opts.reqDv)||0;
  let mass=Number(physics.liftoff)||((Number(physics.payload)||0)+stages.reduce((n,s)=>n+(Number(s.wet)||0),0)+(booster?(Number(booster.wet)||0):0));
  let stageIndex=0, coreProp=Math.max(0,Number(stages[0].prop)||0), boosterProp=booster?Math.max(0,Number(booster.prop)||0):0, boosterAttached=!!booster;
  const coreBurnEstimate=stages.reduce((n,s)=>{ const thrust=(Number(s.thrustSL)+Number(s.thrustVac))*.5, isp=(Number(s.ispSL)+Number(s.ispVac))*.5; return n+(thrust>0?(Number(s.prop)||0)/(thrust/(Math.max(1,isp)*G0)):0); },0);
  // The shipped performance model treats boosters as a serial-equivalent "stage 0": combined
  // liftoff thrust during a booster-Isp boost segment, then the untouched core stack flies on.
  // Include that segment in the gravity-turn clock so long-burn default boosters do not compress
  // the whole turn into the later core burn.
  const boostBurnEstimate=booster?(()=>{ const core=stages[0]||{}, thrust=(Number(core.thrustSL)+Number(core.thrustVac)+Number(booster.thrustSL)+Number(booster.thrustVac))*.5, isp=(Number(booster.ispSL)+Number(booster.ispVac))*.5; return thrust>0?(Number(booster.prop)||0)/(thrust/(Math.max(1,isp)*G0)):0; })():0;
  const burnEstimate=coreBurnEstimate+boostBurnEstimate;
  const maxTurnDeg=reqDv>=9000?82:(reqDv>=6000?72:(reqDv>=2900?62:(reqDv>=1900?48:34))), maxTurn=maxTurnDeg*Math.PI/180;
  const points=[{t:0,xKm:0,altitudeKm:0,vx:0,vy:0,speedMps:0,qKpa:0}], dt=.2, earthR=6371000, cd=.34;
  const stageEvents=[]; // E4.7 visual staging: {t, kind:'booster'|'stage', index, altitudeKm, xKm, vx, vy} at each real drop
  let t=0,x=0,y=0,vx=0,vy=0,burnoutTime=null,airborne=false,maxAltitude=0,maxSpeed=0,maxQKpa=0;
  const cutoffT=Number(physics.cutoff)||0; let unusedDv=0; // OV-F2: a commanded shutdown of the last engine
  while(t<2400){
    const stage=stages[stageIndex]||null, powered=!!stage, rho=1.225*Math.exp(-Math.max(0,y)/8500), vacuumMix=Math.max(0,Math.min(1,1-rho/1.225));
    let thrust=0, propBurn=0;
    if(stage&&boosterAttached&&boosterProp>0){
      // Serial-equivalent booster phase: core + strap-on thrust is paid from the boost segment at
      // booster Isp, leaving coreProp untouched until BOOSTER SEP. This mirrors stackPerformance's
      // existing contract and, critically, makes every fitted booster leave before stage 1.
      const isp=(Number(booster.ispSL)||0)+(Number(booster.ispVac)-Number(booster.ispSL))*vacuumMix;
      const coreThrust=(Number(stage.thrustSL)||0)+(Number(stage.thrustVac)-Number(stage.thrustSL))*vacuumMix;
      const boostThrust=(Number(booster.thrustSL)||0)+(Number(booster.thrustVac)-Number(booster.thrustSL))*vacuumMix, combinedThrust=coreThrust+boostThrust, mdot=combinedThrust/(Math.max(1,isp)*G0), burn=Math.min(boosterProp,mdot*dt);
      if(mdot>0){ thrust+=combinedThrust*(burn/(mdot*dt)); propBurn+=burn; boosterProp-=burn; }
    } else if(stage){
      const isp=(Number(stage.ispSL)||0)+(Number(stage.ispVac)-Number(stage.ispSL))*vacuumMix, stageThrust=(Number(stage.thrustSL)||0)+(Number(stage.thrustVac)-Number(stage.thrustSL))*vacuumMix, mdot=stageThrust/(Math.max(1,isp)*G0), burn=Math.min(coreProp,mdot*(cutoffT&&stageIndex===stages.length-1?Math.max(0,Math.min(dt,cutoffT-t)):dt));
      if(mdot>0){ thrust+=stageThrust*(burn/(mdot*dt)); propBurn+=burn; coreProp-=burn; }
    }
    const burnP=Math.max(0,Math.min(1,t/Math.max(1,burnEstimate))), turnP=Math.max(0,Math.min(1,(burnP-.16)/.84)), turnEase=turnP*turnP*(3-2*turnP), tilt=maxTurn*turnEase;
    const speed=Math.hypot(vx,vy), dia=stage?Math.max(.25,Number(stage.diameterM)||1):1, area=Math.PI*dia*dia*.25, dragKn=.5*rho*speed*speed*cd*area/1000, dragAx=speed>.1?dragKn/mass*(vx/speed):0, dragAy=speed>.1?dragKn/mass*(vy/speed):0;
    // #37 Max-Q: real dynamic pressure q = ½·ρ·v² (Pa→kPa), the same ρ and speed the drag term
    // above uses — so it reflects THIS vehicle's actual mass/thrust/diameter/gravity-turn profile,
    // not a cosmetic reqDv approximation. Tracked as a running peak for the structural-load check.
    const qKpa=0.5*rho*speed*speed/1000; if(burnoutTime==null&&qKpa>maxQKpa) maxQKpa=qKpa; // OV-F1: the climb only. The empty rocket falling back says nothing about the load it flew through
    const gravity=G0*Math.pow(earthR/(earthR+Math.max(0,y)),2), ax=(thrust/mass)*Math.sin(tilt)-dragAx, ay=(thrust/mass)*Math.cos(tilt)-gravity-dragAy;
    vx+=ax*dt; vy+=ay*dt;
    if(y<=0&&vy<0&&powered){ y=0; vy=0; } else y+=vy*dt;
    x=Math.max(0,x+vx*dt); mass=Math.max(.01,mass-propBurn); t+=dt;
    if(y>1) airborne=true;
    if(boosterAttached&&boosterProp<=1e-7){ mass=Math.max(.01,mass-(Number(booster.dry)||0)); boosterAttached=false; stageEvents.push({t,kind:'booster',index:-1,altitudeKm:Math.max(0,y)/1000,xKm:x/1000,vx,vy}); }
    if(stage&&stage.drop&&!stage.dropped&&coreProp<=stage.prop-stage.drop.prop+1e-7){ stage.dropped=true; mass=Math.max(.01,mass-stage.drop.dry); stageEvents.push({t,kind:'tank',index:stageIndex,altitudeKm:Math.max(0,y)/1000,xKm:x/1000,vx,vy}); } // OV-B2b
    const cut=!!(stage&&cutoffT&&stageIndex===stages.length-1&&coreProp>1e-7&&t>=cutoffT-1e-6);
    if(cut) unusedDv=Number(stage.ispVac)*G0*Math.log(mass/Math.max(.01,mass-coreProp));
    if(stage&&(cut||coreProp<=1e-7)){
      if(stageIndex<stages.length-1){ mass=Math.max(.01,mass-(Number(stage.dry)||0)+(stage.dropped?stage.drop.dry:0)); stageEvents.push({t,kind:'stage',index:stageIndex,altitudeKm:Math.max(0,y)/1000,xKm:x/1000,vx,vy}); }
      stageIndex++; coreProp=stageIndex<stages.length?Math.max(0,Number(stages[stageIndex].prop)||0):0;
      if(stageIndex>=stages.length) burnoutTime=t;
    }
    const nowSpeed=Math.hypot(vx,vy); maxAltitude=Math.max(maxAltitude,y); maxSpeed=Math.max(maxSpeed,nowSpeed);
    points.push({t,xKm:x/1000,altitudeKm:Math.max(0,y)/1000,vx,vy,speedMps:nowSpeed,qKpa});
    if(burnoutTime!=null&&opts.isOrbital&&t>=burnoutTime+.4) break;
    if(burnoutTime!=null&&airborne&&y<=0&&vy<=0) break;
    if(!airborne&&burnoutTime!=null&&t>burnoutTime+2) break;
  }
  if(burnoutTime==null) burnoutTime=t;
  const last=points[points.length-1], plan={points,stageEvents,burnoutTime,impactTime:last.t,maxAltitudeKm:maxAltitude/1000,rangeKm:last.xKm,maxSpeedMps:maxSpeed,maxQKpa,unusedDv,airborne,fairing:physics.fairing||null};
  cape3dTrajectoryCache.set(key,plan); if(cape3dTrajectoryCache.size>64) cape3dTrajectoryCache.delete(cape3dTrajectoryCache.keys().next().value);
  if(cape3dTrajectoryObjectCache){ const variants=objectHit||{}; variants[variant]=plan; cape3dTrajectoryObjectCache.set(physics,variants); }
  return plan;
}
function cape3dTrajectorySample(plan, phase, progress){
  if(!plan||!plan.points||!plan.points.length) return null;
  const p=Math.max(0,Math.min(1,progress||0)), end=phase==='ascent'?plan.burnoutTime:plan.impactTime, start=phase==='suborbital'?plan.burnoutTime:0, time=start+(end-start)*p, pts=plan.points;
  let lo=0,hi=pts.length-1; while(lo<hi){ const mid=(lo+hi)>>1; if(pts[mid].t<time) lo=mid+1; else hi=mid; }
  const b=pts[lo], a=pts[Math.max(0,lo-1)], f=b.t===a.t?0:(time-a.t)/(b.t-a.t), lerp=(u,v)=>u+(v-u)*f;
  return {t:time,xKm:lerp(a.xKm,b.xKm),altitudeKm:Math.max(0,lerp(a.altitudeKm,b.altitudeKm)),vx:lerp(a.vx,b.vx),vy:lerp(a.vy,b.vy),speedMps:lerp(a.speedMps,b.speedMps),qKpa:lerp(Number(a.qKpa)||0,Number(b.qKpa)||0),...(a.nose!=null&&b.nose!=null?{nose:lerp(a.nose,b.nose)}:null)};
}

/* --- engine cutoff --- */
const RANGE_AIMS={first_flight:60,sounding:200,reach_space:560,high_alt:1300,reentry_test:2500}; // km downrange, where the recovery ship waits
const AIM_TOL=.1, AIM_BONUS=.15, TIMER_ERR_S=.25, TIMER_ERR_COMPUTER_S=.08, THRUST_SCATTER=.015, ISP_SCATTER=.005;
const rangeAim=m=>m&&RANGE_AIMS[m.id]||0;
const timerError=()=>state.research&&state.research.digital_computer?TIMER_ERR_COMPUTER_S:TIMER_ERR_S;
function cutoffApplies(m){ return !!m&&!m.profile&&!m.tanker&&!missionReachesOrbit(m)&&Math.round(m.days||0)===0; }
function flightPlanFor(m,v,flown){ return cape3dTrajectoryPlan(flightPhysicsSpec(m,v,flown||{}),{isOrbital:missionReachesOrbit(m),reqDv:(m&&m.reqDv)||0}); }
/* The span the engine can be told to stop in: late enough to make the job's speed, no later than the tanks last. */
function cutoffLimits(m,v){
  if(!cutoffApplies(m)) return null;
  const last=state.stages[state.stages.length-1], dry=flightPlanFor(m,v); if(!dry||!dry.airborne) return null;
  const burn=dry.burnoutTime, spare=v.totalDv-effectiveReqDv(m), ev=dry.stageEvents, start=(ev.length?ev[ev.length-1].t:0)+1;
  if(ENGINES[last.eng]&&ENGINES[last.eng].solid) return {ok:false,burn,why:'A solid motor burns until it is empty. It cannot be shut down.'};
  if(spare<=0||start>=burn-.3) return {ok:false,burn,why:'This rocket needs all its propellant for the job.'};
  if(!dry._cutMin) dry._cutMin={}; const key=Math.round(spare*10);
  if(dry._cutMin[key]==null){ let lo=start, hi=burn; for(let i=0;i<14;i++){ const mid=(lo+hi)/2; if(flightPlanFor(m,v,{cutoff:mid}).unusedDv<=spare) hi=mid; else lo=mid; } dry._cutMin[key]=Math.ceil(hi*10-1e-6)/10; }
  const min=dry._cutMin[key]; return min<burn-.15?{ok:true,min,burn}:{ok:false,burn,why:'This rocket needs all its propellant for the job.'};
}
/* What the flight computer will carry out: seconds after liftoff, or 0 to run the tanks dry. */
function cutoffCommand(m,v){ if(!state.cutoff||!cutoffApplies(m)) return 0; const lim=cutoffLimits(m,v); return !lim||!lim.ok||state.cutoff>=lim.burn-.05?0:Math.max(lim.min,state.cutoff); }
function cutoffForecast(m,v){
  const cmd=cutoffCommand(m,v), km=o=>flightPlanFor(m,v,Object.assign({cutoff:cmd},o)).rangeKm, plan=flightPlanFor(m,v,{cutoff:cmd}), te=timerError();
  const timer=cmd?(km({cutoff:cmd+te})-km({cutoff:cmd-te}))/2:0, thrust=(km({thrustK:1+THRUST_SCATTER,ispK:1+ISP_SCATTER})-km({thrustK:1-THRUST_SCATTER,ispK:1-ISP_SCATTER}))/2;
  return {cmd,km:plan.rangeKm,highKm:plan.maxAltitudeKm,burn:plan.burnoutTime,spreadKm:Math.hypot(timer,thrust)};
}
/* The flight as it went: the command, then the timer, then the engine's own scatter, then any fault, each with the distance it moved. */
function drawFlown(m,v,out,rnd){
  if(!cutoffApplies(m)) return null; const tri=()=>rnd()-rnd(), cmd=cutoffCommand(m,v), te=tri()*timerError(), thrustK=1+THRUST_SCATTER*tri(), ispK=1+ISP_SCATTER*tri(), early=.12+.2*rnd();
  const last=state.stages[state.stages.length-1], base=flightPlanFor(m,v,{cutoff:cmd}); if(!base||!base.airborne) return null;
  const at=cmd?cmd+te:0, r1=flightPlanFor(m,v,{cutoff:at}), r2=flightPlanFor(m,v,{cutoff:at,thrustK,ispK}), ev=r2.stageEvents;
  const faulty=out.kind==='partial'&&out.subsystem==='avionics'&&!(ENGINES[last.eng]&&ENGINES[last.eng].solid), cutoff=faulty?Math.max((ev.length?ev[ev.length-1].t:0)+.6,r2.burnoutTime*(1-early)):at;
  const r3=faulty?flightPlanFor(m,v,{cutoff,thrustK,ispK}):r2, aim=rangeAim(m);
  return {cmd,timer:cmd?te:0,thrustK,ispK,cutoff,faulty,planKm:base.rangeKm,timerKm:r1.rangeKm-base.rangeKm,scatterKm:r2.rangeKm-r1.rangeKm,faultKm:r3.rangeKm-r2.rangeKm,km:r3.rangeKm,aim,hit:!!aim&&out.kind==='success'&&Math.abs(r3.rangeKm-aim)<=aim*AIM_TOL};
}
const signedKm=x=>(x<0?'−':'+')+kmText(Math.abs(x));
function flownText(f){
  if(!f||!(f.km>0)) return ''; const by=[];
  if(f.cmd) by.push(Math.abs(f.timer)<.005?'the timer was on time':`the timer ran ${Math.abs(f.timer).toFixed(2)} s ${f.timer<0?'early':'late'} (${signedKm(f.timerKm)})`);
  by.push(`the engine gave ${Math.abs((f.thrustK-1)*100).toFixed(1)}% ${f.thrustK<1?'less':'more'} thrust than planned (${signedKm(f.scatterKm)})`);
  if(f.faulty) by.push(`a guidance fault shut the engine down early (${signedKm(f.faultKm)})`);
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
