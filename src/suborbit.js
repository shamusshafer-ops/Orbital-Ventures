/* OV-P2d: flights that come back down, flown by the same model as the ones to orbit (flight-model.js).
   Each job has a goal the flight must meet: a height at the top, or a distance to the landing. The speed a job quotes sets its goal, so an old contract asks what it always did.
   A rocket's Δv is then the job's speed plus what the flight has to spare, or less what it lacks. */
const SUB_SPARE=1.06; // the flight is planned to pass its goal by this much, for engines a little weak
const SUB_HIGH=[[0,0],[1000,20],[1700,80],[1900,100],[2500,190],[3100,300],[4200,700],[6000,1700],[9000,6000]], SUB_FAR=[[0,0],[3000,500],[4000,1000],[5000,2000],[6000,3300],[6500,4000],[9000,9000]]; // m/s quoted, km
const curveAt=(L,x)=>{ let i=1; while(i<L.length-1&&x>L[i][0]) i++; const [a,p]=L[i-1], [b,q]=L[i]; return p+(q-p)*Math.max(0,Math.min(1,(x-a)/(b-a))); };
const subGoalFor=(dv,far,aim)=>{ const km=Math.max(5,Math.round(curveAt(far?SUB_FAR:SUB_HIGH,dv)/5)*5); return {far:!!far,km,slope:far?0:aim?1.25*km/aim:.45}; }; // slope: height at the top over distance flown
/* The goal of a job, or null for one that goes to orbit. Range tests are the contracts from 4,000 m/s up. */
function subGoal(m){ return !m||missionReachesOrbit(m)?null:subGoalFor(m.reqDv||0,m.goal==='far'||!!m.proc&&(m.reqDv||0)>=4000,rangeAim(m)); }
const subGoalText=g=>g.far?`${fI(g.km)} km away`:`${fI(g.km)} km high`;

const subSeen=new Map(), subKeep=(key,make)=>{ if(subSeen.has(key)) return subSeen.get(key); const x=make(); subSeen.set(key,x); if(subSeen.size>3000) subSeen.delete(subSeen.keys().next().value); return x; };
const subKey=(p,goal)=>JSON.stringify([p.payload,p.stages,p.boosters,p.nose||p.fairing,p.side,p.spin,goal]);
/* Speed at the ground that would carry a stone that high, or that far. Turns a miss in km into one in m/s. */
const subSpeed=(goal,km)=>{ if(!goal.far) return Math.sqrt(2*FM_MU*(1/FM_RE-1/(FM_RE+Math.max(0,km)*1000))); const s=Math.sin(Math.min(Math.PI,Math.max(0,km)*1000/FM_RE)/2); return Math.sqrt(FM_MU/FM_RE*2*s/(1+s)); };
const subFly=(v,p,o)=>fmFly(v,Object.assign({spin:p.spin,quick:true,dt:.5,dip:30},o)), subKm=(goal,f)=>Math.max(0,goal.far?f.range:f.apex)/1000;
/* The earliest engine stop on one path that still meets the goal, and the speed left in the tanks then. The last engine must be running to be stopped. */
function subStop(v,p,goal,kick){
  const want=goal.km*SUB_SPARE, fly=cutoff=>subFly(v,p,{kick,cutoff,top:!goal.far}), dry=fly(0), got=subKm(goal,dry); if(got<want) return {ok:false,spare:subSpeed(goal,got)-subSpeed(goal,want),cut:0};
  const lit=dry.events.filter(e=>e.kind==='light').pop(); let lo=(lit?lit.t:0)+.05, hi=dry.burnout; const first=fly(lo), at=subKm(goal,first); if(at>=want) return {ok:true,cut:lo,spare:first.left+subSpeed(goal,at)-subSpeed(goal,want)};
  let left=0; for(let i=0;i<11;i++){ const mid=(lo+hi)/2, f=fly(mid); if(subKm(goal,f)>=want){ hi=mid; left=f.left; } else lo=mid; } return {ok:true,cut:hi,spare:left};
}
/* The turn. For distance, the one that goes farthest. For height, a lean toward the recovery ship, and steeper when the rocket needs all it has to get up there. */
function subPath(p,goal){ return subKeep('path'+subKey(p,goal),()=>{
  const v=fmVehicleOf(p), whole=k=>subFly(v,p,{kick:k}); let kick;
  if(goal.far){ const R=x=>whole(Math.exp(x)).range, G=(Math.sqrt(5)-1)/2; let a=0, b=Math.log(80), c=b-G*(b-a), d=a+G*(b-a), rc=R(c), rd=R(d); for(let i=0;i<9;i++){ if(rc>=rd){ b=d; d=c; rd=rc; c=b-G*(b-a); rc=R(c); } else { a=c; c=d; rc=rd; d=a+G*(b-a); rd=R(d); } } kick=Math.exp(rc>=rd?c:d); }
  else { let lo=1, hi=80; const fit=k=>{ const f=whole(k); return f.apex>=goal.km*1000*SUB_SPARE&&f.apex>=goal.slope*f.range; }; if(fit(hi)) lo=hi; else for(let i=0;i<9;i++){ const mid=Math.sqrt(lo*hi); if(fit(mid)) lo=mid; else hi=mid; } kick=lo; }
  const f=whole(kick), stop=subStop(v,p,goal,kick); return {kick,cut:stop.ok?stop.cut:0,burn:f.burnout,apexKm:f.apex/1000,rangeKm:Math.max(0,f.range)/1000,engine:f.sum.engine,gravity:f.sum.gravity,drag:f.sum.drag,steering:f.sum.steering,maxQ:f.maxQ/1000,maxG:f.maxG};
}); }
/* Speed to spare for the goal, in m/s, on the path that serves it best: straight up for height. Below zero it falls short. */
function subMargin(p,goal){
  const spare=subKeep('spare'+subKey(p,goal),()=>subStop(fmVehicleOf(p),p,goal,goal.far?subPath(p,goal).kick:1).spare), b=spare>=0&&spare<500?bodySolve(p,goal):null;
  return b&&b.end!=='broke'&&b.km<goal.km?Math.min(spare,subSpeed(goal,b.km)-subSpeed(goal,goal.km)):spare; }

/* The whole flight as the screen and the debrief want it (cape3dTrajectoryPlan's shape), from the pad to the landing. */
function subPlan(physics,goal){
  const f=flyRecord(physics,goal), E=shownEvents(f.events), last=physics.stages.length-1, cut=f.burnout||f.t;
  const flat=p=>Math.sqrt(Math.max(0,1-p.climb*p.climb))*p.air, points=f.points.map(p=>({t:p.t,xKm:Math.max(0,p.range)/1000,altitudeKm:Math.max(0,p.alt)/1000,vx:p.air>1?flat(p):0,vy:p.air>1?p.climb*p.air:0,speedMps:p.air,qKpa:p.q/1000,left:p.left,bl:p.bl,mass:p.mass,stage:p.stage,boosting:p.boosting,on:p.on,level:p.level,nose:p.nose,...(p.yaw!=null?{yaw:p.yaw,off:p.off}:null)})); if(!points.length) return null;
  if(!physics.body) for(let i=1;i<points.length;i++){ const a=points[i-1], b=points[i], most=(b.t<=cut?.05:.1)*(b.t-a.t); b.nose=a.nose+Math.max(-most,Math.min(most,b.nose-a.nose)); }
  const at=t=>points.find(p=>p.t>=t-1e-6)||points[points.length-1], stageEvents=E.filter(e=>['booster','tank','stage'].includes(e.kind)&&!(e.kind==='stage'&&e.index>=last)).map(e=>{ const p=at(e.t); return {t:e.t,kind:e.kind,index:e.kind==='booster'?-1:e.index,altitudeKm:p.altitudeKm,xKm:p.xKm,vx:p.vx,vy:p.vy}; }), end=points[points.length-1];
  return {points,stageEvents,throttle:physics.throttle||null,burnoutTime:cut,waits:darkSpans(E),impactTime:end.t,maxAltitudeKm:f.apex/1000,rangeKm:end.xKm,maxSpeedMps:Math.max(...points.map(p=>p.speedMps)),maxQKpa:f.maxQ/1000,unusedDv:physics.cutoff?f.left:0,airborne:points.some(p=>p.altitudeKm>.001),fairing:physics.fairing||null,toOrbit:false,goal};
}

/* --- on the bench --- */
function subClimbHTML(m,v){
  if(!(v.twr>1)) return ''; const g=subGoal(m), f=v.climb, P=flightPlanFor(m,v), ms=x=>`${fI(Math.abs(x))} m/s`, row=(k,x)=>`<div style="display:flex;justify-content:space-between;gap:8px"><span class="dim">${k}</span><span>${x}</span></div>`; if(!P||!f) return '';
  const spare=v.totalDv-effectiveReqDv(m), head=g.far?`Flown, it lands ${kmText(P.rangeKm)} away. The job needs ${fI(g.km)} km`:`Flown, it peaks ${kmText(P.maxAltitudeKm)} up. The job needs ${fI(g.km)} km`;
  return `<details class="flag${spare<0?' bad':''}" id="orbitClimb" data-fold="climb" style="display:block;text-align:left;margin:6px 0"><summary style="cursor:pointer">${head}</summary><div style="margin-top:5px">${row('Engines give',ms(f.engine))}${row('Lost to gravity while they burn',ms(f.gravity))}${row('Lost to air drag',ms(f.drag))}${row('Lost to steering',ms(f.steering))}${row('Greatest air pressure',Math.round(f.maxQ)+' kPa')}${row('Strongest push',f.maxG.toFixed(1)+' g')}${row(spare<0?'Speed it still lacks':'Speed to spare',ms(spare))}${row('Lands',kmText(P.rangeKm)+' away')}${orbitChart(P)}</div></details>`;
}
