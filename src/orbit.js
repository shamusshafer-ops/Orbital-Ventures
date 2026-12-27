/* OV-P2: a rocket reaches orbit when it flies there. The flight model (flight-model.js) flies every launch that is bound for orbit:
   the bench, the designers, the go/no-go, the climb on screen and the debrief all read the one flight.
   Jobs still say 9,400 m/s, the usual price of low orbit with its losses. A rocket's Δv is then 9,400 plus what the flight has to spare,
   or less what it lacks, so one number still answers the question. Flights that come back down are in suborbit.js. */
const ORBIT_DV=9400, ORBIT_HOPELESS=8050, ORBIT_RESERVE=140; // below this much speed in the tanks no path reaches orbit, so none is tried
/* Speed the pad gives toward an orbit of this tilt. A due-east launch gets the most. */
const padSpin=m=>FM_SPIN*FM_RE*Math.cos(Math.max(LAUNCH_SITE_LAT,m&&m.inclination||0)*Math.PI/180);
const orbitSeen=new Map();
let steerBlind=0; // above zero while the designer works: rockets are sized without flying their bodies
let orbitSketch=null; // while the designer sizes a rocket: {seen, near}. Quick looks, never shown to anyone and never kept with the real ones
/* The best flight for one launch record: {margin, gravity, drag, steering, engine, maxQ, plan, ...}. Kept by the record, so the same rocket is flown once. */
function orbitSolve(spec){
  const key=JSON.stringify([spec.payload,spec.stages,spec.boosters,spec.nose,spec.side,spec.fairingMass,spec.spin]), had=(orbitSketch?orbitSketch.seen:orbitSeen).get(key); if(had) return had;
  const v=fmVehicleOf(spec), f=fmBestAscent(v,Object.assign({spin:spec.spin,quick:true},orbitSketch?{rough:true,near:orbitSketch.near}:null)), out={margin:f.margin,ok:f.ok,end:f.end,engine:f.sum.engine,gravity:f.sum.gravity,drag:f.sum.drag,steering:f.sum.steering,maxQ:f.maxQ/1000,maxG:f.maxG,burnout:f.burnout,plan:Object.assign({},f.plan,{quick:false})};
  if(orbitSketch){ orbitSketch.seen.set(key,out); orbitSketch.near=f.margin>-2500?f.plan:null; return out; }
  orbitSeen.set(key,out); if(orbitSeen.size>3000) orbitSeen.delete(orbitSeen.keys().next().value); return out;
}
/* The rocket's Δv for a launch to orbit. `ideal` is what the engines could give with no losses at all. */
function orbitDv(spec,ideal){
  if(!(ideal>ORBIT_HOPELESS)) return {dv:Math.max(0,Math.min(ORBIT_DV-600,ideal+500)),f:null};
  const f=orbitSolve(spec), b=f.ok&&f.margin<500?bodySolve(spec,null):null, m=b&&(b.end==='orbit'||b.end==='short')?Math.min(f.margin,b.margin):f.margin; return {dv:m<=-12000?Math.min(ORBIT_DV-600,ideal+500):Math.max(0,ORBIT_DV+m-ORBIT_RESERVE),f};
}
/* Puts the flown figures on a performance record. They are worked out when somebody first reads them: most readers only want the price or the weight. */
function orbitFigures(o,m,payload,perf){
  const spec=flightPhysicsSpec(m,{sm:perf.sm,payload,liftoff:perf.liftoff},{}), stageDv=perf.stageDv.map((d,i)=>d+(perf.stageGravLoss[i]||0)); stageDv[0]+=perf.dragLoss||0;
  const ideal=stageDv.reduce((a,b)=>a+b,0)+(perf.boosters?idealBoost(perf,payload):0); let got=null; const goal=subGoal(m), read=()=>got||(got=goal?{dv:Math.max(0,effectiveReqDv(m)+subMargin(spec,goal)),get f(){ return subPath(spec,goal); }}:orbitDv(spec,ideal));
  Object.assign(o,{stageDv,stageGravLoss:stageDv.map(()=>0),toOrbit:!goal,flown:true});
  for(const [k,f] of [['totalDv',()=>read().dv],['gravLoss',()=>{ const x=read().f; return x?x.gravity:0; }],['dragLoss',()=>{ const x=read().f; return x?x.drag:0; }],['climb',()=>read().f]])
    Object.defineProperty(o,k,{enumerable:k!=='climb',configurable:true,get:()=>f(),set:x=>Object.defineProperty(o,k,{value:x,writable:true,enumerable:true,configurable:true})});
  return o;
}
const idealBoost=(perf,payload)=>{ const b=perf.boosters, on=payload+perf.sm.reduce((n,s)=>n+s.wet,0); return (b.eng.ispSL+b.eng.ispVac)/2*ispMult()*G0*Math.log((on+b.wet)/(on+b.dry)); };

/* The climb as the screen and the debrief want it (cape3dTrajectoryPlan's shape). Speeds are over the ground. */
function orbitPlan(physics){
  if(!physics||!physics.stages||!physics.stages.length) return null;
  return orbitShown(physics,flyRecord(physics,null));
}
/* A point of a flown body or point flight, as the screen wants it. */
const shownPoint=p=>({t:p.t,xKm:p.range/1000,altitudeKm:Math.max(0,p.alt)/1000,vx:p.air>1?Math.sqrt(Math.max(0,1-p.climb*p.climb))*p.air:0,vy:p.air>1?p.climb*p.air:0,speedMps:p.air,qKpa:p.q/1000,left:p.left,bl:p.bl,mass:p.mass,stage:p.stage,boosting:p.boosting,on:p.on,level:p.level,nose:p.nose,...(p.yaw!=null?{yaw:p.yaw,off:p.off}:null)});
/* When the cover opened, or the escape tower left. A cover with no weight of its own is only seen to go, so its moment may be missing. */
function shownLid(physics,f){ const e=f.events.find(x=>x.kind==='fairing'); return {lid:physics.lid||null,...(e?{lidT:e.t}:physics.lid==='tower'||physics.fairingMass>0?{lidT:null}:null)}; }
function orbitShown(physics,f){
  const P=f.points.filter(p=>p.t<=f.burnout+1e-6), at=t=>P.find(p=>p.t>=t-1e-6)||P[P.length-1], flat=p=>Math.sqrt(Math.max(0,1-p.climb*p.climb))*p.air;
  const points=P.map(shownPoint); if(!points.length) return null; points[0].t=0;
  if(!physics.body) for(let i=1;i<points.length;i++){ const a=points[i-1], b=points[i], most=.05*(b.t-a.t); b.nose=a.nose+Math.max(-most,Math.min(most,b.nose-a.nose)); } // shown turning no faster than 3° a second, where the steering takes over at once
  const last=physics.stages.length-1, E=shownEvents(f.events), waits=darkSpans(E);
  const stageEvents=E.filter(e=>['booster','tank','stage'].includes(e.kind)&&!(e.kind==='stage'&&e.index>=last)).map(e=>{ const p=at(e.t); return {t:e.t,kind:e.kind,index:e.kind==='booster'?-1:e.index,altitudeKm:p.alt/1000,xKm:p.range/1000,vx:flat(p),vy:p.climb*p.air,...(e.kind==='stage'&&waits.some(w=>w.a===e.t)?{dark:waits.find(w=>w.a===e.t).b-e.t}:null)}; });
  const end=points[points.length-1]; return {points,stageEvents,throttle:physics.throttle||null,waits,burnoutTime:end.t,impactTime:end.t,maxAltitudeKm:Math.max(...points.map(p=>p.altitudeKm)),rangeKm:end.xKm,maxSpeedMps:Math.max(...points.map(p=>p.speedMps)),maxQKpa:f.maxQ/1000,unusedDv:Math.max(0,f.margin||0),airborne:points.some(p=>p.altitudeKm>.001),fairing:physics.fairing||null,...shownLid(physics,f),toOrbit:f.ok,orbit:f.ok&&f.end==='orbit'?f.state:null,lost:f.lost||[],ending:{end:f.end,t:f.t,hull:physics.body?f.worst/physics.body.hold:0,parts:f.hardest||0,torn:f.lost||[],...(f.events.find(e=>e.kind==='broke')||null)}};
}

/* --- on the bench: how this rocket gets to orbit --- */
function orbitChart(P){
  const W=300,H=110,X=Math.max(1,P.rangeKm),Y=Math.max(1,P.maxAltitudeKm), L=P.points, step=Math.max(1,Math.ceil(L.length/90)), xy=p=>`${(4+p.xKm/X*(W-8)).toFixed(1)} ${(H-4-p.altitudeKm/Y*(H-14)).toFixed(1)}`;
  const wait=(P.waits||[]).reduce((n,w)=>n+w.b-w.a,0);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The climb: height against distance" style="width:100%;height:auto;display:block;margin:6px 0;border-bottom:1px solid var(--dim)"><path d="${L.filter((p,i)=>i%step===0||i===L.length-1).map((p,i)=>(i?'L':'M')+xy(p)).join('')}" fill="none" stroke="var(--readout)" stroke-width="2"/>${P.stageEvents.map(e=>{ const [x,y]=xy(e).split(' '); return `<circle cx="${x}" cy="${y}" r="3" fill="var(--ignite)"/>`; }).join('')}</svg><div class="dim" style="font-size:11px">${kmText(Y)} high and ${kmText(X)} away ${P.toOrbit===false&&P.goal?`at the landing, ${Math.max(1,Math.round(P.impactTime/60))} minutes after liftoff`:`when the engine stops, ${Math.round(P.burnoutTime/60)} minutes after liftoff`}.${wait>90?` It coasts for ${Math.round(wait/60)} of them with the engine off, then lights it again near the top.`:''}${P.stageEvents.length?' Dots: something drops away.':''}</div>`;
}
function orbitClimbHTML(v){
  const m=curMission(); if(m&&v&&v.flown&&!v.toOrbit) return subClimbHTML(m,v); if(!m||!v||!v.toOrbit||!(v.twr>1)) return ''; const f=v.climb, ms=x=>`${fI(Math.abs(x))} m/s`, row=(k,x)=>`<div style="display:flex;justify-content:space-between;gap:8px"><span class="dim">${k}</span><span>${x}</span></div>`;
  if(!f) return `<div class="flag bad" id="orbitClimb">The tanks hold far too little speed for orbit.</div>`;
  const head=f.ok&&f.margin<ORBIT_RESERVE?`Flown, it only just reaches orbit: ${ms(f.margin)} left, and ${ms(ORBIT_RESERVE)} must stay in reserve`:f.ok?`Flown, it reaches orbit with ${ms(f.margin)} left in the tanks`:f.end==='ground'?'Flown, it falls back before it reaches orbit':`Flown, it ends ${ms(f.margin)} short of orbit`, spec=flightPhysicsSpec(m,v,{});
  return `<details class="flag" id="orbitClimb" data-fold="climb" style="display:block;text-align:left;margin:6px 0"><summary style="cursor:pointer">${head}</summary><div style="margin-top:5px">${row('Engines give',ms(f.engine))}${row('Lost to gravity',ms(f.gravity))}${row('Lost to air drag',ms(f.drag))}${row('Lost to steering',ms(f.steering))}${row('The turning Earth gives',ms(spec.spin))}${row('Kept in reserve, for engines a little weak',ms(ORBIT_RESERVE))}${inclinationDv(m)?row('Reaching this orbit’s tilt takes',ms(inclinationDv(m))):''}${row('Greatest air pressure',Math.round(f.maxQ)+' kPa')}${row('Strongest push',f.maxG.toFixed(1)+' g')}${orbitChart(orbitPlan(spec))}</div></details>`;
}
