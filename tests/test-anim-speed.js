// Flight animation playback speed range widened (2026-07-20): from a narrow 0.5/1/2x cycle to
// 0.1x (sub-fps slow-mo) through 50x (fast-forward long coasts), defaulting to slow-mo for launches. Default changed to 1x on 2026-11-14 (owner request); last choice persists.
let pass=0, fail=0;
function check(n,c){ if(c) pass++; else{ fail++; console.log('FAIL:',n); } }

check('speed set includes a genuinely slow (sub-1x, near sub-fps) option', ANIM_SPEEDS.some(s=>s.mult<=0.1));
check('speed set includes a fast option well beyond the old 2x ceiling', ANIM_SPEEDS.some(s=>s.mult>=25));
check('speed set includes exactly one 1x Normal entry', ANIM_SPEEDS.filter(s=>s.mult===1).length===1);
check('multipliers are strictly increasing (sensible cycle order)', ANIM_SPEEDS.every((s,i)=>i===0||s.mult>ANIM_SPEEDS[i-1].mult));

check('default speed index points at the 1x normal entry', ANIM_SPEEDS[animSpeedIdx].mult===1 && animSpeedIdx===ANIM_SPEED_DEFAULT_IDX);
{
  const before=animSpeedIdx;
  cycleAnimSpeed();
  check('cycling persists the chosen speed for the next session', localStorage.getItem('ov_anim_speed')===String(animSpeedIdx));
  while(animSpeedIdx!==before) cycleAnimSpeed();
}
check('animSpeed() returns 1 by default', animSpeed()===1);
{
  const btn={textContent:'stale'}; const orig=document.getElementById;
  document.getElementById=id=>id==='animSpeedBtn'?btn:orig.call(document,id);
  try{ syncAnimSpeedBtn(); } finally { document.getElementById=orig; }
  check('speed button label is synced from animSpeedIdx, not static markup', btn.textContent===ANIM_SPEEDS[animSpeedIdx].label);
  const fs=require('fs'), path=require('path');
  const flightPath=[path.join(process.cwd(),'src','flight.js'), path.join(process.cwd(),'..','src','flight.js')].find(p=>fs.existsSync(p));
  const src=flightPath?fs.readFileSync(flightPath,'utf8'):'';
  check('playMission syncs the speed button when the overlay opens', /function playMission[\s\S]{0,300}syncAnimSpeedBtn\(\)/.test(src));
}

{
  const start=animSpeedIdx;
  cycleAnimSpeed();
  check('cycling moves to the next entry', animSpeedIdx===(start+1)%ANIM_SPEEDS.length);
  check('animSpeed() reflects the new index', animSpeed()===ANIM_SPEEDS[animSpeedIdx].mult);
  for(let i=0;i<ANIM_SPEEDS.length;i++) cycleAnimSpeed();
  check('cycling wraps back around to the same index after a full loop', animSpeedIdx===(start+1)%ANIM_SPEEDS.length);
}

// 2026-12-26 (owner): a launch plays in real time; left and right change it.
{
  const handlers=[], add=document.addEventListener, home=animSpeedIdx; setAnimSpeed(ANIM_SPEED_DEFAULT_IDX); const kept=localStorage.getItem('ov_anim_speed');
  const spec={title:'t',mode:'launch',crewed:false,success:true,failPhase:null,stages:[{prop:9,count:1,dia:1}],boosters:{count:0},transferProp:0,isCislunar:false,isOrbital:false,reqDv:1000,rng:{wind:0,windFreq:1,windPhase:0,pitchJitter:0,sep:[],apogee:1,bow:0}};
  playMission(spec,()=>{}); check('a launch starts at 1x',animSpeed()===1);
  setAnimSpeed(animSpeedIdx+1); check('faster is the next step up',animSpeed()===2); setAnimSpeed(animSpeedIdx+1); check('and the next',animSpeed()===5); setAnimSpeed(-3); check('it stops at the slowest',animSpeedIdx===0); setAnimSpeed(99); check('and at the fastest',animSpeedIdx===ANIM_SPEEDS.length-1);
  check('a launch does not change the speed kept for other scenes',localStorage.getItem('ov_anim_speed')===kept); launchSpeedStart(false); check('which then comes back',animSpeedIdx===ANIM_SPEED_DEFAULT_IDX); launchSpeedStart(true); launchSpeedStart(true); check('the next launch starts at 1x again',animSpeed()===1); launchSpeedStart(false); check('and still gives it back',animSpeedIdx===ANIM_SPEED_DEFAULT_IDX);
  animState=null; animSpeedIdx=home;
}

// The real-time clock: seconds on screen are seconds of flight, whatever the frame rate, and the keys multiply it.
{
  newGame('engineer'); const home=animSpeedIdx, real=performance.now; let now=1000; performance.now=()=>now;
  const sp=(m,n,over)=>{ state.activeMission=m; state.stages=n; const v=computeVehicle(), mi=curMission(); return Object.assign({title:'t',mode:'launch',crewed:false,success:true,failPhase:null,stages:n,boosters:{count:0},transferProp:0,isCislunar:false,isOrbital:missionReachesOrbit(mi),reqDv:mi.reqDv,physics:flightPhysicsSpec(mi,v),rng:{wind:0,windFreq:1,windPhase:0,pitchJitter:0,sep:[],apogee:1,bow:0}},over); };
  const ride=(spec,speed,ms,secs)=>{ animSpeedIdx=ANIM_SPEED_DEFAULT_IDX; playMission(spec,()=>{}); const A=animState; animSpeedIdx=ANIM_SPEEDS.findIndex(x=>x.mult===speed); A.virtT=A.padDur; A.prevWall=now; for(let i=0;i<secs*1000/ms;i++){ now+=ms; flightClockStep(A,ms,animSpeed()); } return A; }, T=A=>{ const at=A.virtT-A.padDur, P=A.clock.plan; return at<A.ascentDur?cape3dWarpAscentTime(P,at/A.ascentDur):P.burnoutTime+(at-A.ascentDur)/A.cruiseDur*(P.impactTime-P.burnoutTime); };
  const orbit=()=>sp('first_sat',[{eng:'kerolox_mk1',count:3,prop:60,dia:1},{eng:'kerolox_mk1',count:1,prop:12,dia:1},{eng:'vernier_v',count:1,prop:3,dia:1}]);
  for(const [speed,ms,secs] of [[1,16,60],[1,200,60],[.25,16,40],[10,16,9]]){ const A=ride(orbit(),speed,ms,secs), want=speed*Math.round(secs*1000/ms)*ms/1000; check(`${speed}x at ${ms} ms a frame: ${secs} s on screen is ${secs*speed} s of flight`,Math.abs(T(A)-want)<.05); }
  { const A=ride(orbit(),1,16,1), b=$('animSpeedBtn'); syncAnimSpeedBtn(); check('the button says real time',b.textContent==='Real time'); setAnimSpeed(animSpeedIdx+1); check('and how many times it',b.textContent==='2× real time'); flightClockStep(A,60000,1); check('a hidden tab does not run ahead',T(A)<1.6);
    animSpeedIdx=ANIM_SPEEDS.length-1; for(let i=0;i<4000&&flightInRealTime();i++) flightClockStep(A,16,animSpeed()); check('when the climb ends the speed goes back',!flightInRealTime()&&animSpeed()===1&&A.virtT===A.padDur+A.ascentDur); check('and the button with it',b.textContent===ANIM_SPEEDS[ANIM_SPEED_DEFAULT_IDX].label); const v=A.virtT; flightClockStep(A,16,1); check('what follows runs as before',A.virtT===v+16);
    const w=A.clock.plan.waits.slice().sort((p,q)=>(q.b-q.a)-(p.b-p.a))[0]; check('this rocket coasts',!!w); const at=t=>{ const q=flight3dPresentationSnapshot(A.spec,A,A.padDur+A.ascentDur*cape3dUnwarpAscentTime(A.clock.plan,t)); updateFlight3DReadout(q); return panelText(); }; check('the readout counts down to the relight',/COAST TO APOAPSIS/.test(at(w.b-30))&&/IGNITION IN · 00:(30|31)/.test(at(w.b-30))&&/T\+ /.test(at(30))&&!/IGNITION IN/.test(at(30)),at(w.b-30)); }
  { const A=ride(sp('reach_space',[{eng:'a4',count:1,prop:8,dia:1}]),1,50,200); check('a flight that comes back down stays in real time to the sea',A.clock.arc>0&&A.clock.plan.impactTime>200&&Math.abs(T(A)-200)<.1&&flightInRealTime()); }
  { const A=ride(orbit(),50,16,.01), s=orbit(); Object.assign(s,{success:false,failPhase:'ascent',failT:70}); const B=ride(s,50,16,3); check('a lost rocket is lost at its real moment, then the scene plays at its own speed',Math.abs(cape3dWarpAscentTime(B.clock.plan,B.clock.climb/B.ascentDur)-70)<.1&&animSpeed()===1&&B.virtT>B.padDur+B.clock.climb); }
  { const s=orbit(); delete s.physics; const A=ride(s,1,16,1); check('an old record without its rocket plays as before',A.clock===null&&Math.abs(A.virtT-A.padDur-1000)<20); }
  check('minutes and hours',flightTimeText(65)==='01:05'&&flightTimeText(3725)==='1:02:05'); try{ dismissAnim(); }catch(e){} performance.now=real; launchSpeedStart(false); animSpeedIdx=home;
}

console.log(pass+'/'+(pass+fail)+' checks passed');
process.exit(fail?1:0);
