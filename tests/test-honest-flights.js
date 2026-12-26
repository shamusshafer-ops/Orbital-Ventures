// OV-F1: every flight number describes the flight that happened. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const near=(a,b,e)=>Math.abs(a-b)<=(e==null?1e-6:e);
let rq=0;
function start(prop){ newGame('engineer'); state.money=300; state.activeMission='first_flight'; if(prop) state.stages[0].prop=prop; }
function build(){ queueBuild(true,'q'+(++rq)); let g=0; while(!hangarList().length&&g++<600) advanceDays(1); return hangarList()[0]; }
function fly(kind){ animEnabled=false; const h=build(), n=state.flights||0; let t=0; while(t++<80){ _devForceOutcome=kind; launchFromHangar(h.id,h.hullId,'f'+(++rq)); if((state.flights||0)>n) break; advanceDays(5); } return state.lastDebrief; }
const planOf=(m,v)=>cape3dTrajectoryPlan(flightPhysicsSpec(m,v),{isOrbital:missionReachesOrbit(m),reqDv:m.reqDv});
const T={padDur:0,ascentDur:7200,cruiseDur:4800,reentryDur:0,totalDur:13200};
const specOf=(m,v,o)=>({title:m.name,success:o.kind==='success',failPhase:o.failPhase||null,isOrbital:missionReachesOrbit(m),reqDv:m.reqDv,stages:state.stages.map(s=>Object.assign({},s)),physics:flightPhysicsSpec(m,v),report:flightReport(m,v,null,o),rng:{wind:0,windFreq:1,windPhase:0,pitchJitter:0,sep:[0,0],apogee:1,bow:0}});
const card=(spec,final)=>{ flightReportCard(spec,final); return $('flightReportCard').innerHTML.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '); };
/* what the gauges of the view without 3D print at one moment */
function gauges(spec,t,canFail){ const cv=makeCanvasStub(900,520); animState=Object.assign({cv,ctx:cv.getContext('2d'),spec,shape:buildVehicleShape(spec),particles:[],stars:[],debris:[],trail:[],shakeX:0,shakeY:0},T); animState.presentation3d=flight3dPresentationSnapshot(spec,animState,t); let out=null; const was=drawTelemetry; drawTelemetry=d=>{ out={}; d.forEach(x=>out[x.label]=x.value); }; try{ t<T.ascentDur?drawAscent(t,canFail):drawSuborbital(t-T.ascentDur); } finally{ drawTelemetry=was; } const snap=animState.presentation3d; animState=null; return {out,snap}; }

// ---------- Max-Q is the climb, never the fall ----------
{ const q=[2,3,5,8.7].map(p=>{ start(p); return vehicleMaxQ(curMission(),computeVehicle()); });
  check('more propellant on one engine means a gentler climb',q[0]>q[1]&&q[1]>q[2]&&q[2]>q[3]);
  check('a full V-2 climbs at 60 to 100 kPa',q[3]>60&&q[3]<100);
  start(8.7); const p=planOf(curMission(),computeVehicle()); check('the fall is still simulated, down to the ground',p.points[p.points.length-1].altitudeKm<.5&&Math.max(...p.points.filter(x=>x.t>p.burnoutTime+200).map(x=>x.qKpa))>20); }

// ---------- a lost flight stops where it was lost ----------
{ start(2.4); const m=curMission(), v=computeVehicle(), o={kind:'loss',failPhase:'ascent',subsystem:'propulsion',story:'x',rel:.65}, spec=specOf(m,v,o), at=ascentLossPoint(m,v), plan=planOf(m,v);
  const s1=flight3dPresentationSnapshot(spec,T,3700), s2=flight3dPresentationSnapshot(spec,T,5900), q1=cape3dLaunchProfile(s1), q2=cape3dLaunchProfile(s2);
  check('the readings stop at the loss',q1.failed&&q2.failed&&q1.altitudeKm===q2.altitudeKm&&q1.downrangeKm===q2.downrangeKm&&q1.t===q2.t);
  check('the debrief gives the same moment',near(q1.t,at.t,.06)&&kmText(q1.altitudeKm)===kmText(at.altitudeKm)&&kmText(q1.downrangeKm)===kmText(at.distanceKm));
  check('it is short of the plan',at.t<plan.burnoutTime&&at.distanceKm<plan.rangeKm/10);
  check('the final card shows the loss, not the plan',card(spec,true).includes('ENDED AT T+'+Math.round(at.t)+' s')&&card(spec,true).includes('DISTANCE '+kmText(at.distanceKm))&&!card(spec,true).includes('PLANNED'));
  check('before the end the card gives only the plan',card(spec,false).includes('PLANNED DISTANCE')&&!card(spec,false).includes('ENDED'));
  const g=gauges(spec,5000,true); check('without 3D the gauges agree',g.out.ALT===kmText(q1.altitudeKm)&&g.out.DRANGE===kmText(q1.downrangeKm)&&g.out.ALT===kmText(flightAltitudeTelemetry(g.snap).altitudeKm));
  const part=flightReport(m,v,null,{kind:'partial',failPhase:'ascent',subsystem:'propulsion'}); check('a partial flew on, so it has no such point',!part.lost); }

// ---------- a success: view without 3D, view with it and the debrief ----------
{ start(3); const m=curMission(), v=computeVehicle(), spec=specOf(m,v,{kind:'success'}), plan=planOf(m,v);
  let ok=true; for(const t of [400,1800,3600,5400,7100,8000,9600,11500]){ const g=gauges(spec,t,false), q=cape3dLaunchProfile(g.snap); if(g.out.ALT!==kmText(q.altitudeKm)||g.out[t<7200?'SPEED':'VEL']!==Math.round(q.speedMps).toLocaleString()+' m/s') ok=false; }
  check('height and speed match at every point',ok);
  const early=gauges(spec,300,false).out, late=gauges(spec,7100,false).out;
  check('an engine that cannot throttle reads 100%',early.THROT==='100%'&&late.THROT==='100%');
  check('the clock ends at burnout',late['T+']==='0:'+String(Math.round(cape3dLaunchProfile(gauges(spec,7100,false).snap).t)).padStart(2,'0'));
  const g0=flightFeltG(plan,1); check('felt acceleration at the pad is thrust to weight',near(g0,v.twr,.35)); check('and grows as propellant burns off',flightFeltG(plan,plan.burnoutTime-1)>g0*1.6);
  check('the card gives the landing',card(spec,true).includes('DISTANCE '+Math.round(plan.rangeKm)+' km')); }

// ---------- the debrief never tells what an inspection charges for ----------
{ const odds=flawed=>{ start(); state.flawBelief={propulsion:.35}; if(flawed) state.flaws={propulsion:true}; state.randomState=12345; const m=curMission(), v=computeVehicle(); return resolveFlight(m,v,null,false); };
  const a=odds(true), b=odds(false);
  check('the roll still uses the truth',a.rel<b.rel-.01);
  check('what is shown is the same either way',a.shown.rel===b.shown.rel&&JSON.stringify(a.shown.phases)===JSON.stringify(b.shown.phases));
  start(); state.flawBelief={propulsion:.35}; state.randomState=12345; const m=curMission(), v=computeVehicle(); check('and is what the bench said',near(a.shown.rel,shownOdds(m,v)));
  const before=state.randomState; resolveFlightCore(m,v,null,false); const core=state.randomState; state.randomState=before; resolveFlight(m,v,null,false); check('it takes no extra draws',state.randomState===core);
  const fa=liveCallFlag(a,false), fb=liveCallFlag(b,false); check('an amber flag gives nothing away',JSON.stringify(fa)===JSON.stringify(fb)); }

// ---------- a flown loss, end to end ----------
{ start(); const d=fly('loss'); check('the result keeps where it was lost',d.kind==='loss'&&d.lost&&d.lost.t>0&&d.lost.distanceKm<5);
  check('the card says so',/Lost at T\+\d+ s/.test(lastFlightCardHTML(true)));
  start(); check('a success has no such line',fly('success').lost===null&&!/Lost at/.test(lastFlightCardHTML(true))); }

// ---------- one button per order, and names a player knows ----------
{ start(); const m=curMission(); check('one button orders the rocket',!/Queue/.test(benchQueueHTML(m))&&/Commit build/.test(launchCommitmentActionView(m).label)&&/order several/.test(benchQueueHTML(m)));
  start(); fly('loss'); state.activeMission='first_flight'; const h=build(), plan=postFlightPlan(state.lastDebrief); check('the next step names the rocket, not its id',!!plan&&plan.title==='Review '+rocketName(h.hullId)&&!/hull_/.test(plan.title)); }

console.log(pass+'/'+(pass+fail)+' checks passed');
process.exit(fail?1:0);
