/* OV-P3b: who flies. On the pad the player picks the autopilot or their own hands. Space starts the launch; Space again skips the countdown.
   Flown by hand, the rocket is stepped live by flight-body.js: the keys ask for a turn, and the computer holds the nose where it is let go.
   Only what the rocket carries can turn it. Nothing is paid or lost until the flight is over, and then what really happened counts.
   Hidden faults still happen. A loss in the climb ends the flight at the same second. A guidance fault makes the nose drift, and a good pilot can save that one.
   Every order is written down with its step, so a flight broken off by a reload is flown again to the same moment. */
const HAND_JOURNAL='ov_hand_journal', HAND_DRIFT=.45*Math.PI/180, HAND_TILT=3*Math.PI/180;
let _hand=null, _pad=null, _handFilm=null, padSkippedAt=-1e9;
let handRaw=false; try{ handRaw=localStorage.getItem('ov_raw')==='1'; }catch(e){}
let handKeep=false; try{ handKeep=localStorage.getItem('ov_staging')==='hand'; }catch(e){} // true: nothing empty leaves by itself
let handPick='auto'; try{ if(localStorage.getItem('ov_pilot')==='hand') handPick='hand'; }catch(e){}
const handKey=d=>[state.career&&state.career.id||'',d.id,state.launchTxn&&state.launchTxn.hullId||''].join('|');
function handJournal(key){ try{ const j=JSON.parse(localStorage.getItem(HAND_JOURNAL)||'null'); return j&&j.key===key&&Array.isArray(j.cmds)&&j.n>0?j:null; }catch(e){ return null; } }
function handWrite(H){ if(!H||H.end) return; H.d.data.cmds=H.cmds; H.d.data.n=H.n; try{ localStorage.setItem(HAND_JOURNAL,JSON.stringify({key:H.key,n:H.n,cmds:H.cmds})); }catch(e){} }
function handReset(){ _hand=_pad=_handFilm=null; const el=$('flightHand'); if(el) el.classList.add('hidden'); }

/* --- on the pad --- */
/* True: the launch waits on the pad, and goes on in continueLaunch. Without the 3D view there is nothing to wait for. */
function holdOnPad(ctx){
  if(!animEnabled||!state.launchTxn||!flight3dAvailable()) return false; const d=ensureLaunchTransactionDecision('pilot',ctx,{started:false,cmds:[],n:0},['auto','hand']); if(!d) return false; openPad(ctx,d); return true;
}
function openPad(ctx,d){
  _pad={ctx,d}; openFlightForDecision(ctx,{holdAt:'pad-start',pilot:true,buildPanel:padPanel}); const j=handJournal(handKey(d)), back=j&&j.n>=(d.data.n||0)?j:d.data;
  if((d.data.started||j)&&animState&&animState.pendingDecision&&animState.pendingDecision.pilot) handBegin(back.cmds||[],back.n||0);
}
const handCanFly=()=>flight3dOwnsFrame()&&!!(_pad&&handPhysicsFor(_pad.ctx).body);
function padPanel(){
  const m=_pad.ctx.m, can=handCanFly(), pick=can?handPick:'auto', goal=subGoal(m), many=state.stages.length>1, row=(id,label)=>({label:(pick===id?'● ':'○ ')+label,ghost:pick!==id,action:()=>padChoose(id)});
  return {title:'ON THE PAD',color:themeColor('readout'),focus:can?2:1,lines:[`${m.name}: ${goal?`get it ${subGoalText(goal)}`:'reach orbit'}.`,`Steers with: ${state.stages.map((s,i)=>(many?`stage ${i+1}, `:'')+steerWith(m,i)).join('; ')}.`,...(handPhysicsFor(_pad.ctx).day?[padWind()]:[]),
      ...(pick==='hand'?['W and S pitch down and up, A and D yaw left and right, Q and E roll. Let go and it holds. C is raw control: nothing holds it but you. G drops boosters and stages, J the fairing or the launch escape tower, V chooses whether empty ones also leave by themselves. What you do with it is what counts.']:[])],
    buttons:[row('auto','The autopilot flies'),...(can?[row('hand','I fly it')]:[]),{label:'Launch  [Space]',action:padLaunch}]};
}
/* The wind outside, and what the autopilot's flight would make of it. Nothing about hidden faults. */
function padWind(){ const p=handPhysicsFor(_pad.ctx), m=_pad.ctx.m, plan=cape3dTrajectoryPlan(p,{isOrbital:!p.goal,reqDv:m.reqDv||0}), e=plan&&plan.ending; return windText(p.day)+(!e?'':e.end==='broke'?' It breaks up in it with the autopilot.':!p.goal&&!plan.toOrbit?' It does not reach orbit in it with the autopilot.':` The autopilot's flight takes ${Math.round(Math.max(e.hull,e.parts)*100)}% of what the rocket can stand.`); }
function padChoose(id){ handPick=id; try{ localStorage.setItem('ov_pilot',id); }catch(e){} const p=padPanel(); if(!showFlight3DDecision(p)) drawDecisionPanel(p); return true; }
function padLaunch(){
  const A=animState; if(!A||!_pad||!A.pendingDecision||!A.pendingDecision.pilot) return false; clearFlight3DDecision();
  if(handPick==='hand'&&handCanFly()) return handBegin([],0); return padAuto();
}
function padAuto(){ const p=_pad, A=animState; if(!p) return false; const r=selectLaunchDecision('pilot','auto',state.launchTxn.id,p.d.revision); if(!r.ok||r.replay) return false; _pad=null; if(A) A.pendingDecision=null; continueLaunch(p.ctx); return true; }
/* Space, before anything else hears it. True: it was ours. */
function padSpace(){
  const A=animState; if(!A) return false; if(A.pendingDecision&&A.pendingDecision.pilot&&A.held){ padLaunch(); return true; } if(A.held||A.pendingDecision&&!A.hand) return false;
  if(A.padDur>0&&A.virtT<A.padDur){ if(A.virtT<A.padDur*PAD_HOLD_FRAC){ A.virtT=A.padDur*PAD_HOLD_FRAC; padSkippedAt=performance.now(); } return true; } // straight to ignition
  return !!A.hand||performance.now()-padSkippedAt<2500; // a third press by accident does not skip the flight
}

/* --- the flight --- */
/* The engine as it really is today, without the fault that a guidance failure would put in its timer: that one is flown. */
function handPhysicsFor(ctx){ const F=flownBy(ctx.outcome); if(ctx._hp===undefined) Object.defineProperty(ctx,'_hp',{value:flightPhysicsSpec(ctx.m,ctx.v,F?Object.assign({},F,{cutoff:F.cmd?F.cmd+F.timer:0,day:ctx.outcome.day}):undefined),enumerable:false}); return ctx._hp; }
function handBegin(cmds,n){
  const A=animState, {ctx,d}=_pad; if(!A) return false; const physics=handPhysicsFor(ctx), goal=physics.goal||null, opt={isOrbital:!goal,reqDv:A.spec.reqDv||0}, planned=cape3dTrajectoryPlan(physics,opt), plan=Object.assign({},steerPlan(physics,goal),{quick:false,every:1e9,top:false,live:true}); if(goal){ plan.cutoff=physics.cutoff||0; if(physics.kick) plan.kick=physics.kick; } if(physics.day) Object.assign(plan,dayPlan(physics,goal));
  const f=fbFlight(fmVehicleOf(physics),physics.body,plan), o=ctx.outcome||{}, own=o.steer, part=x=>x-Math.floor(x), t=o.fault&&o.fault.t!=null?o.fault.t:o.lost&&o.lost.t;
  const H=_hand={ctx,d,key:handKey(d),A,physics,goal,f,planned,opt,cmds:(cmds||[]).slice(),n:0,ci:0,T:0,level:1,engine:true,auto:false,raw:handRaw,keep:handKeep,drop:0,sure:null,held:{},tap:{},paused:false,end:'',say:'',sayTill:0,said:0,
    fault:endedInClimb(o)&&!own&&t!=null?{t}:null, drift:o.kind==='partial'&&o.subsystem==='avionics'&&!own?{t:planned.burnoutTime*(.3+.3*part(state.flights*.618)),y:part(state.flights*.317)<.5?-1:1,z:part(state.flights*.731)<.5?-1:1}:null}; // a weak design is no fault: the physics says how that goes
  H.a=H.b=f.peek(); H.live={live:true,points:[shownPoint(H.b)],stageEvents:[],waits:[],throttle:null,burnoutTime:planned.burnoutTime,impactTime:planned.impactTime,maxAltitudeKm:planned.maxAltitudeKm,rangeKm:planned.rangeKm,maxSpeedMps:planned.maxSpeedMps,maxQKpa:planned.maxQKpa,fairing:physics.fairing||null,lid:physics.lid||null,lidT:null,airborne:true,toOrbit:false,orbit:null,goal,planned:planned.points,lost:f.lost};
  const again=n>0; while(H.n<n&&!H.end) handTick(H,true); if(again){ const c=H.cmds[H.ci-1]; if(c){ H.level=c[4]/100; H.engine=!!c[5]; H.auto=!!c[6]; H.raw=!!c[7]; H.keep=!!c[8]; } H.T=f.t; H.paused=true; handSay(H,'The flight is back where you left it. Press P to go on.',1e9); }
  d.data.started=true; if(!again){ handWrite(H); checkpointLaunchSave(); }
  A.spec.physics=physics; setTrajectoryPlan(physics,opt,H.live); A.pendingDecision=null; A.hand=H; A.spec.success=true; A.spec.failPhase=null; if(again) A.virtT=A.padDur; handShow(H); A.held=false; A.prevWall=performance.now(); animLoop(); return true;
}
const handSay=(H,text,ms)=>{ H.say=text; H.sayTill=performance.now()+(ms||4500); return false; };
const handStick=(H,k)=>H.held[k]||H.tap[k]?1:0;
/* What the pilot asks for now, in whole numbers, so that it can be written down and flown again exactly: [pitch, yaw, roll, throttle %, engine, computer, raw, staging by hand, let go now (1 the next piece, 2 the cover or tower)]. */
function handOrder(H){ const s=k=>handStick(H,k), a=H.auto; const o=[a?0:s('up')-s('down'),a?0:s('left')-s('right'),a?0:s('rollR')-s('rollL'),Math.round(H.level*100),H.engine?1:0,a?1:0,!a&&H.raw?1:0,!a&&H.keep?1:0,a?0:H.drop]; H.drop=0; H.tap={}; return o; }
function handTick(H,replay){
  const f=H.f, B=H.physics.boosters; if(!replay){ const o=handOrder(H), last=H.cmds[H.cmds.length-1]; if(!last||o.some((x,i)=>x!==last[i+1])) H.cmds.push([H.n,...o]); }
  while(H.ci<H.cmds.length&&H.cmds[H.ci][0]<=H.n) H.ci++; const c=H.cmds[H.ci-1]||[0,0,0,0,100,1,0,0], level=c[4]/100, bMin=B?engineThrottleMin(B.engine):null, lost=H.drift&&f.t>=H.drift.t, stage=f.i, was=f.events.length;
  f.step({hand:!c[6],raw:!!c[7],pitch:c[1],yaw:c[2],roll:c[3],level,levelB:bMin?Math.max(bMin,level):1,engine:!!c[5],keep:!!c[8],drop:c[9]||0,drift:lost?[H.drift.y*HAND_DRIFT,H.drift.z*HAND_DRIFT]:null}); H.n++; H.a=H.b; H.b=f.peek();
  if(f.i!==stage){ H.level=1; if(!replay) handSay(H,`Stage ${f.i} dropped. Stage ${f.i+1} takes over.`); }
  const p=shownPoint(H.b), L=H.live; if(p.t-L.points[L.points.length-1].t>=.25||f.end||f.i!==stage) L.points.push(p);
  for(const e of f.events.slice(was)){ if(!replay&&!f.end) handTold(H,e); if(e.kind==='spent'&&e.what==='boosters') L.boostOut=e.t; if(e.kind==='fairing'){ L.lidT=e.t; L.lidZ=H.b.side; L.lidVz=H.b.air3[2]; } else if(e.kind==='lost'){ if(!replay&&!f.end){ handSay(H,`${e.what.replace(/^./,x=>x.toUpperCase())} torn off!`,7000); } } else if(e.kind==='booster'||e.kind==='tank'||e.kind==='stage') L.stageEvents.push({t:e.t,kind:e.kind,index:e.kind==='booster'?-1:e.index,altitudeKm:p.altitudeKm,xKm:p.xKm,vx:p.vx,vy:p.vy,z:H.b.side,vz:H.b.air3[2],...(e.lit?{lit:e.lit}:null)}); }
  if(lost&&!H.lost){ H.lost=true; H.auto=false; if(!replay) handSay(H,'Guidance fault: the nose is drifting. Keep it on the blue mark yourself.',9000); }
  if(H.fault&&f.t>=H.fault.t) H.end='fault'; else if(f.end) H.end=f.end; else if(!H.goal&&f.off&&H.b.climb<0&&H.b.alt<70000&&H.ctx.crewed) H.end='capsule';
}
/* One frame: the countdown, then as many steps as the time calls for. */
function handClock(A,wallMs,speed){
  const H=A.hand; if(H.paused) return; if(A.virtT<A.padDur){ A.virtT=Math.min(A.padDur,A.virtT+clampWallDt(wallMs)*speed); if(A.virtT<A.padDur) return; }
  H.T+=Math.min(REAL_MAX_WALL_DT,wallMs)*speed/1000; for(let n=0;n<20000&&!H.end&&H.f.t<H.T;n++) handTick(H); if(H.end) H.T=H.f.t; const now=performance.now(); if(now-H.said>1000){ H.said=now; handWrite(H); }
  handShow(H); handSound(H);
}
function handSound(H){ const A=H.A, on=H.f.on, lit=!!H.b.on; if(!A._engineStarted) return; if(H.heard===undefined) H.heard=true; if(on&&!H.heard){ const es=A._engSpec||{engCount:1,totalProp:0}; sfxStartEngine(es.engCount,es.totalProp); H.heard=true; } else if(!on&&!lit&&H.heard&&(H.f.off||H.f.quiet||H.f.empty)){ sfxStop(); sfxCutoff(); H.heard=false; } }
const handLid=H=>H.physics.lid==='tower'?'launch escape tower':'cover', handNextName=H=>{ const k=H.f.next(); return k==='boosters'?'the boosters':k==='tank'?'the drop tanks':k==='stage'?`stage ${H.f.i+1}`:''; };
/* What the pilot is told when something leaves or runs dry. */
function handTold(H,e){
  if(e.kind==='booster') handSay(H,e.lit?'Boosters gone, still burning.':'Boosters away.'); else if(e.kind==='tank') handSay(H,'Drop tanks away.'); else if(e.kind==='fairing') handSay(H,H.f.early?H.f.early.what==='tower'?'The launch escape tower is gone. Nothing can pull the crew clear in the air now.':'The fairing is off. The air is still thick enough to wreck the cargo.':H.physics.lid==='tower'?'Launch escape tower away. It is not needed any more.':'Fairing jettisoned.');
}

/* What the 3D view, the instruments and the map read: the rocket between its last two steps. */
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit3=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
function handShow(H){
  const {a,b,A,f}=H, D=180/Math.PI, k=b.t>a.t?Math.max(0,Math.min(1,(H.T-a.t)/(b.t-a.t))):1, m=x=>a[x]+(b[x]-a[x])*k, m3=x=>a[x].map((v,i)=>v+(b[x][i]-v)*k), u=unit3(m3('up')), e=unit3([u[1],-u[0],0]), s=cross3(e,u), local=v=>[dot3(v,e),dot3(v,u),dot3(v,s)]; // along the launch, up, right
  const X=local(unit3(m3('X'))), Y=local(unit3(m3('Y'))), v=local(m3('air3')), speed=Math.hypot(v[0],v[1],v[2]), t=Math.min(Math.max(H.T,a.t),b.t), L=H.live, h0=launchHeading(H.physics), to=w=>{ const n=unit3(w); return {pitch:Math.asin(Math.max(-1,Math.min(1,n[1])))*D,heading:h0+Math.atan2(n[2],n[0])*D}; };
  const flatX=Math.hypot(X[0],X[2]), nose=flatX>1e-4?to(X):{pitch:X[1]>0?90:-90,heading:to(X[1]>0?Y.map(x=>-x):Y).heading}; let roll=0; if(flatX>1e-4){ const U=unit3([-X[1]*X[0],1-X[1]*X[1],-X[1]*X[2]]), R=cross3(X,U); roll=Math.atan2(dot3(Y,R),dot3(Y,U))*D; }
  let guide=null; if(!f.off&&f.on&&f.lifted&&H.n){ const g=f.guide(); guide=g?to(local(g)):handPlanned(H,t,v,speed,m('q'),to,f.wind&&speed>30?unit3(local(m3('rel'))):null); }
  const down=H.goal&&(f.off||f.quiet&&v[1]<0), free=speed>5&&f.lifted?flightFreePath({a:m('range')/FM_RE,r:FM_RE+Math.max(0,m('alt')),up:v[1],along:v[0]},flightSpinRate(H.physics)):null; H.free=free;
  L.sample={t,xKm:m('range')/1000,altitudeKm:Math.max(0,m('alt'))/1000,vx:v[0],vy:v[1],vz:v[2],speedMps:speed,qKpa:m('q')/1000,nose:m('nose'),path:speed>1?Math.atan2(v[1],v[0]):Math.PI/2,axes:{X,Y},side:m('side'),thrust:b.on&&f.on?b.level:0}; L.burnoutTime=f.off?f.burnout:f.quiet?f.quietAt:Math.max(H.planned.burnoutTime,t+5);
  H.now={off:m('off')*D,load:Math.max(b.q/1000*Math.min(90,b.off*D)/H.physics.body.hold,f.strain),part:f.strain>.75&&f.weak?f.weak.what:'',wind:f.wind,q:b.q,grip:f.held?-1:f.grip?f.grip[1]*D:0}; L.nav={pitch:nose.pitch,heading:(nose.heading+360)%360,roll,speed,climb:v[1],prograde:speed>5?to(v):null,guide,air:null}; if(f.wind&&speed>5&&b.q>300){ const w=local(m3('rel')), z=Math.hypot(w[0],w[1],w[2])||1; if(dot3(w,v)/z/speed<.9997) L.nav.air=to(w); }
  if(A.virtT>=A.padDur) A.virtT=A.padDur+(down?A.ascentDur+A.cruiseDur*Math.max(0,Math.min(.985,(t-L.burnoutTime)/Math.max(1,t-L.burnoutTime+(free&&free.land?free.land.in:0)))):A.ascentDur*Math.max(1e-6,Math.min(.985,cape3dUnwarpAscentTime(H.planned,t)))); handHud(H);
}

/* Low down the mark is the planned climb at this moment, but never farther off the way it is going than the air allows here. */
function handPlanned(H,t,v,speed,q,to,air){
  const P=H.planned.points; if(t>=H.planned.burnoutTime) return null; let i=H.pi||0; while(i<P.length-1&&P[i+1].t<=t) i++; H.pi=i; const a=P[i], b=P[Math.min(P.length-1,i+1)], k=b.t>a.t?Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))):0, going=speed>20?Math.atan2(v[1],Math.hypot(v[0],v[2])*(v[0]<0?-1:1)):Math.PI/2;
  const path=a.speedMps>20?Math.atan2(a.vy,a.vx):Math.PI/2, nose=a.nose+(b.nose-a.nose)*k, plan=Math.abs(nose-path)<.45?nose:path, room=Math.min(.35,.3*H.physics.body.hold/Math.max(.1,q/1000)*Math.PI/180), g=Math.max(going-room,Math.min(going+room,plan)); if(air){ const n=[Math.cos(plan),Math.sin(plan),0], a=Math.acos(Math.max(-1,Math.min(1,dot3(n,air)))); if(a<=room||a<1e-4) return to(n); const s=Math.sin(a), k=room/a; return to(n.map((x,i)=>(x*Math.sin(k*a)+air[i]*Math.sin((1-k)*a))/s)); } return to([Math.cos(g),Math.sin(g),0]);
}

/* --- how it ended --- */
/* The distance over the ground from the pad, whichever way it went. */
const handAway=f=>{ const S=f.S, w=f.w*f.t, r=Math.hypot(S[0],S[1],S[2]); return Math.acos(Math.max(-1,Math.min(1,(S[0]*Math.sin(w)+S[1]*Math.cos(w))/r)))*FM_RE/1000; };
/* The outcome of the flight, in the shape resolveFlight gives. */
function handJudge(H){
  const {f,ctx,goal}=H, base=ctx.outcome||{}, r=f.result(), end=H.end, b=H.b, crew=ctx.crewed, km=x=>kmText(Math.max(0,x)), away=handAway(f), high=r.apex/1000, lost={t:Math.round(f.t*10)/10,altitudeKm:Math.max(0,b.alt)/1000,distanceKm:away,speedMps:Math.round(b.air)};
  const keep={rel:base.rel,phases:base.phases,govPhase:null,shown:base.shown,hand:{km:away,highKm:high},day:base.day,...(f.lost.length?{torn:f.lost.map(x=>({what:x.what,t:Math.round(x.t)}))}:null)}, tell=(kind,story,more)=>Object.assign({kind,subsystem:'avionics',failPhase:null,story,certain:'the hand on the stick'},keep,more);
  const early=f.early, bare=crew&&!!state.research.launch_escape&&early&&early.what==='tower'&&b.alt<85000, noTower=bare?` The launch escape tower had already been dropped at ${km(early.alt/1000)}, so nothing could pull the crew clear.`:'';
  const gone=(story,sub)=>{ story+=noTower; const out=crew&&!!state.research.launch_escape&&!bare; return tell(crew&&out?'abort':'loss',story+(crew&&out?' The escape system pulled the crew clear.':''),{subsystem:sub||'structures',failPhase:'ascent',failAt:f.t,lost}); };
  if(end==='fault') return Object.assign({},base,{lost,failAt:f.t,hand:keep.hand},bare&&base.kind==='abort'?{kind:'loss',story:String(base.story||'').replace(/ The escape system pulled the crew clear\.$/,'')+noTower}:null);
  if(end==='broke'){ const e=f.events.filter(x=>x.kind==='broke').pop(); return gone(brokeText(e,f.lost,H.physics.stages.length)); }
  if(end==='pad') return tell('loss','it never left the pad.',{subsystem:'propulsion',failPhase:'ascent',failAt:f.t,lost});
  const F=base.flown, flown=F?Object.assign({},F,{byHand:true,faulty:false,km:away,hit:!!F.aim&&Math.abs(away-F.aim)<=F.aim*AIM_TOL}):undefined, fine=base.kind==='success'||base.kind==='partial'&&base.subsystem==='avionics'||base.steer;
  const good=()=>f.spoiled&&!crew?tell('partial',`it got there, but the fairing came off ${km(early.alt/1000)} up and the airflow wrecked the cargo.`,{subsystem:'structures',...(flown?{flown}:null)}):fine?Object.assign({kind:'success',failPhase:null,subsystem:null},keep,flown?{flown}:null,base.kind==='success'&&base.nearMiss?{nearMiss:base.nearMiss}:null):Object.assign({},base,{hand:keep.hand}); // a fault that comes later still comes
  if(goal){ const got=goal.far?away:high; return got>=goal.km?good():tell('partial',`it ${goal.far?`came down ${km(got)} away`:`got ${km(got)} high`}. The job needed ${km(goal.km)}.`,flown?{flown}:null); }
  if(end==='orbit'){ const o=r.orbit, tilt=r.tilt*180/Math.PI, ok=o.perigee>=f.orbitGoal-FB_ORBIT_LOW-1||r.ok; return ok&&r.tilt<=HAND_TILT?good():tell('partial',ok?`it reached orbit, but tilted ${tilt.toFixed(1)}° away from the one asked for.`:`it reached orbit, but the periapsis is only ${km(o.perigee/1000)} up.`); }
  if(end==='capsule') return tell('abort',`it ran out of propellant short of orbit and fell back from ${km(high)}. The crew came down under their parachutes.`,{subsystem:'propulsion',failPhase:'ascent',failAt:f.t,lost});
  return tell('loss',`it did not reach orbit. It fell back from ${km(high)} and ${end==='fell'?'broke up on the way down':`hit the ground ${km(away)} away`}.`,{subsystem:'propulsion',failPhase:'ascent',failAt:f.t,lost});
}
/* The finished flight as a record the rest of the film plays from, and the launch goes on to be settled. */
function handFinish(H){
  const {A,ctx,f,goal,physics,opt}=H, out=handJudge(H), r=f.result(), gone=out.failPhase==='ascent'; if(!f.points.length||f.points[f.points.length-1].t<f.t) f.points.push(f.peek());
  const film=Object.assign({},H.live,{live:false,sample:null,nav:null,planned:undefined}); film.points=H.live.points.map(p=>Object.assign({},p)); film.impactTime=film.points[film.points.length-1].t; film.burnoutTime=gone?film.impactTime*1.05+1:r.burnout||r.quietAt||film.impactTime; film.maxAltitudeKm=r.apex/1000; film.rangeKm=film.points[film.points.length-1].xKm; film.maxSpeedMps=Math.max(...film.points.map(p=>p.speedMps)); film.maxQKpa=r.maxQ/1000;
  if(!goal&&!gone){ film.toOrbit=true; film.orbit=r.state; } H.end=H.end||'done'; _hand=null; _pad=null; A.hand=null; A.held=true; try{ localStorage.removeItem(HAND_JOURNAL); }catch(e){} const el=$('flightHand'); if(el) el.classList.add('hidden');
  setTrajectoryPlan(physics,opt,film); _handFilm={id:ctx.transactionId,physics,placed:false}; A.clock=flightClock(A.spec,A);
  const tx=state.launchTxn; selectLaunchDecision('pilot','hand',tx.id,H.d.revision); H.d.data={started:true,cmds:[],n:0}; ctx.outcome=out; ctx.byHand=true; tx.outcome=plainRecord(out); tx.context=mergedLaunchTransactionContext(tx,ctx);
  const o=r.orbit; log('note',`${ctx.m.name}: flown by hand for ${flightTimeText(f.t)}. ${goal?`It rose ${kmText(out.hand.highKm)} and ended ${kmText(out.hand.km)} from the pad.`:gone?`It ended ${kmText(Math.max(0,H.b.alt)/1000)} up.`:`It reached an orbit ${Math.round(o.perigee/1000)} by ${Math.round(o.apogee/1000)} km.`}`);
  handPlace(A,gone); continueLaunch(ctx); return true;
}
/* The film picks up where the pilot left off. */
function handPlace(A,gone){
  const F=_handFilm; if(!F||!A||A.spec.physics!==F.physics||A.hand) return; gone=gone||A.spec.success===false&&A.spec.failPhase==='ascent'; if(F.placed&&!gone) return; F.placed=true; A.clock=flightClock(A.spec,A);
  A.virtT=A.padDur+(gone?A.ascentDur*(A.spec.failT!=null?flightFailFrac(A.spec):.95):A.spec.isOrbital||A.spec.isCislunar?A.ascentDur-.01:A.ascentDur+A.cruiseDur*.999);
}
const handPhysics=ctx=>_handFilm&&ctx&&_handFilm.id===ctx.transactionId?_handFilm.physics:null;
/* Skip: the autopilot takes it from here and flies it to the end at once. Before liftoff that is simply the autopilot's flight. */
function handSkip(){
  const A=animState, H=A&&A.hand; if(!H) return false; cancelAnimationFrame(A.raf); sfxStop(); if(!H.n){ handDrop(H); return padAuto(); }
  H.held={}; H.tap={}; H.drop=0; H.keep=false; H.level=1; H.engine=true; if(!H.lost) H.auto=true; for(let n=0;n<400000&&!H.end;n++){ if(H.lost) H.auto=false; handTick(H); } H.T=H.f.t; H.paused=false; return handFinish(H);
}
function handDrop(H){ const A=H.A; _hand=null; A.hand=null; A.held=true; H.d.data={started:false,cmds:[],n:0}; try{ localStorage.removeItem(HAND_JOURNAL); }catch(e){} setTrajectoryPlan(H.physics,H.opt,H.planned); A.clock=flightClock(A.spec,A); const el=$('flightHand'); if(el) el.classList.add('hidden'); }

/* --- the controls --- */
function handThrottle(level){
  const H=_hand; if(!H) return false; const f=H.f, id=H.physics.stages[f.i].engine, min=engineThrottleMin(id); if(H.auto) return throttleSay('The autopilot has the throttle'); if(!f.on) return throttleSay('The engine is off'); if(!min) return throttleSay(`${ENGINES[id]?ENGINES[id].name:'This engine'}: full thrust only`);
  H.level=Math.round(Math.max(min,Math.min(1,level))*100)/100; throttleNote.until=0; return true;
}
function handEngine(){
  const H=_hand; if(!H||H.end) return false; const f=H.f; if(!f.lifted) return handSay(H,'Not before it has left the pad.'); if(H.auto) return handSay(H,'The autopilot has the engine. Press T to take over.'); if(f.off) return handSay(H,'Propellant depleted, or the timer has stopped it for good.');
  if(f.empty) return handSay(H,`Stage ${f.i+1} is empty. Press G to let it go.`); if(H.physics.stages[f.i].solid) return handSay(H,'A solid motor cannot be stopped.'); if(f.boost&&!f.bdry) return handSay(H,'Not while the boosters burn.'); if(f.hang>0||f.wait>0) return handSay(H,'Between two stages. Wait for the next engine.');
  if(!H.engine&&H.goal&&H.b.climb<0) return handSay(H,'It is on its way down. The engine stays off.'); H.engine=!H.engine; return handSay(H,H.engine?'Engine on.':'Engine stopped. Press X to light it again.')||true;
}
function handAuto(){ const H=_hand; if(!H||H.end) return false; if(H.lost) return handSay(H,'The computer has lost its bearings. You have to fly it.'); H.auto=!H.auto; H.level=1; H.engine=true; if(!H.auto&&!H.f.on&&!H.f.off) H.engine=false; handSay(H,H.auto?'The autopilot flies.':'You have it.'); return true; }
/* The staging key: boosters first, then side tanks, then the stage. What would hurt has to be asked for twice. */
function handSure(H,key,why){ const now=performance.now(); if(H.sure&&H.sure.key===key&&now<H.sure.till){ H.sure=null; return true; } H.sure={key,till:now+4000}; handSay(H,why+' Press again to do it anyway.',4000); return false; }
function handStage(){
  const H=_hand; if(!H||H.end||H.paused) return false; const f=H.f, what=f.next(), k=f.i+1; if(H.auto) return handSay(H,'The autopilot does the staging. Press T to take over.'); if(!f.lifted) return handSay(H,'Not before it has left the pad.'); if(f.off) return handSay(H,'The last engine has stopped. There is nothing left to drop.'); if(f.hang>0||f.wait>0) return handSay(H,'Between two stages. Wait for the next engine.');
  if(!what) return handSay(H,'This is the last stage.'); const left=what==='stage'?H.b.left/(H.physics.stages[f.i].prop*1000):what==='boosters'?f.bdry?0:H.b.bl/(H.physics.boosters.prop*1000):f.tdry?0:1, pct=Math.max(1,Math.round(left*100));
  if(what==='stage'&&f.on&&H.physics.stages[f.i].solid) return handSay(H,'A burning solid motor would run into you. Wait until it is out.');
  if(what==='boosters'&&left>.01&&!handSure(H,'b'+k,`The boosters still have ${pct}% and are burning.`)) return false; if(what==='tank'&&!f.tdry&&!handSure(H,'t'+k,'The drop tanks are not empty yet.')) return false; if(what==='stage'&&left>.02&&!handSure(H,'s'+k,`Stage ${k} still has ${pct}% of its propellant.`)) return false;
  H.drop|=1; return true;
}
/* The cover, or the escape tower. */
function handJettison(){
  const H=_hand; if(!H||H.end||H.paused) return false; const f=H.f; if(H.auto) return handSay(H,'The autopilot does this. Press T to take over.'); if(!f.lid) return handSay(H,H.physics.lid?`The ${handLid(H)} is already gone.`:'There is no fairing or launch escape tower on this rocket.'); if(!f.lifted) return handSay(H,'Not before it has left the pad.');
  if(!f.thin()&&!handSure(H,'lid',f.lid==='tower'?'Too low: without the tower the crew cannot get away from a failure in the air.':'Too low: the air would wreck the cargo.')) return false; H.drop|=2; return true;
}
function handKeepToggle(){ const H=_hand; if(!H||H.end) return false; if(H.auto) return handSay(H,'The autopilot does the staging. Press T to take over.'); H.keep=handKeep=!H.keep; try{ localStorage.setItem('ov_staging',H.keep?'hand':'auto'); }catch(e){} handSay(H,H.keep?'You do the staging: nothing leaves until you press G or J.':'Empty stages, the fairing and the tower leave by themselves. G and J still work.'); handHud(H); return true; }
function handPause(on){ const H=_hand; if(!H||H.end) return false; H.paused=on==null?!H.paused:!!on; H.held={}; H.tap={}; H.sayTill=0; if(H.paused){ handWrite(H); if(H.A.sfxEnginePhase==='ascent'&&H.heard!==false){ sfxStop(); H.heard=false; } } handHud(H); return true; }
function handRawToggle(){ const H=_hand; if(!H||H.end) return false; if(H.auto) return handSay(H,'The autopilot flies. Press T to take over.'); H.raw=handRaw=!H.raw; try{ localStorage.setItem('ov_raw',H.raw?'1':'0'); }catch(e){} handSay(H,H.raw?H.f.flip>.5?'Raw control. This rocket wants to tumble in the airflow: be quick, or press C again.':'Raw control: the keys lean on the stick, and nothing stops the turn but you.':'The computer holds the nose when you let go.'); handHud(H); return true; }
const HAND_HOLDS={KeyW:'down',KeyS:'up',KeyA:'left',KeyD:'right',KeyQ:'rollL',KeyE:'rollR'}, HAND_TAPS={KeyC:()=>handRawToggle(),KeyX:handEngine,KeyT:handAuto,KeyG:handStage,KeyJ:handJettison,KeyV:handKeepToggle,KeyP:()=>handPause(),Escape:()=>handPause()}, HAND_THR={KeyR:1,KeyF:-1};
try{ const eat=e=>{ e.preventDefault(); e.stopImmediatePropagation(); };
  document.addEventListener('keydown',e=>{ if(!animState||isTyping(e)||modalOpen()) return; if(e.code==='Space'||e.key===' '){ if(e.repeat?!!(animState.hand||animState.pendingDecision&&animState.pendingDecision.pilot):padSpace()) eat(e); return; }
    const H=animState.hand; if(!H||e.metaKey||e.altKey) return; const c=e.code; if(HAND_HOLDS[c]){ eat(e); if(e.repeat||H.paused) return; if(H.auto) handSay(H,'The autopilot flies. Press T to take over.'); else { H.held[HAND_HOLDS[c]]=true; H.tap[HAND_HOLDS[c]]=true; } return; }
    if(HAND_TAPS[c]){ eat(e); if(!e.repeat) HAND_TAPS[c](); return; } if(HAND_THR[c]){ eat(e); if(!e.repeat){ throttleHeld=HAND_THR[c]; throttleStepAt=performance.now(); nudgeThrottle(throttleHeld*.04); } return; } if(e.key==='Enter') eat(e); },true);
  document.addEventListener('keyup',e=>{ const H=_hand; if(!H) return; const k=HAND_HOLDS[e.code]; if(k){ H.held[k]=false; eat(e); } if(HAND_THR[e.code]===throttleHeld) throttleHeld=0; if(e.code==='Space') eat(e); },true);
  window.addEventListener('blur',()=>{ if(_hand&&_hand.n) handPause(true); });
  window.addEventListener('beforeunload',e=>{ if(_hand&&_hand.n&&!_hand.end){ handWrite(_hand); if(!_hand.paused){ handPause(true); e.preventDefault(); e.returnValue=''; } } }); // Left Ctrl and W together would close the tab
}catch(e){}

/* --- the panel --- */
function handGoalText(H){
  const f=H.f, F=H.free; if(!f.lifted) return H.goal?`Goal: ${subGoalText(H.goal)}`:'Goal: orbit'; if(H.goal) return H.goal.far?`Lands ${F&&F.land?kmText(Math.max(0,F.land.km)):'—'} away. Goal ${H.goal.km} km`:`Tops out at ${kmText(Math.max(f.apex/1000,F&&F.apo?F.apo.km:H.b.alt/1000))}. Goal ${H.goal.km} km`;
  const o=f.orbitNow(), p=o.perigee/1000, tilt=f.tilt()*180/Math.PI; const want=Math.round((f.orbitGoal-FB_ORBIT_LOW)/1000); return `${p<-1000?`Tops out at ${o.apogee<1e9?kmText(Math.max(0,o.apogee/1000)):'—'}. Goal: an orbit above ${want} km`:`Periapsis ${p<0?`${Math.round(p)} km`:kmText(p)}. Goal ${want} km`}${tilt>1?` · ${tilt.toFixed(1)}° off the planned orbit`:''}`;
}
function handHud(H){
  const el=$('flightHand'); if(!el) return false; if(!el.dataset.built){ el.dataset.built='1'; el.innerHTML=`<strong id="handWho"></strong><div id="handGoal"></div><div class="hand-load"><span>LOAD</span><i><b id="handLoad"></b></i><em id="handOff"></em></div><div id="handWind"></div><div id="handSay" role="status" aria-live="polite"></div><div class="hand-btns"><button type="button" class="btn ghost" id="handEng" onclick="handEngine()"></button><button type="button" class="btn ghost" id="handAutoB" onclick="handAuto()"></button><button type="button" class="btn ghost" id="handRawB" onclick="handRawToggle()"></button><button type="button" class="btn ghost" id="handPauseB" onclick="handPause()"></button></div><div class="hand-btns"><button type="button" class="btn ghost" id="handStageB" onclick="handStage()"></button><button type="button" class="btn ghost" id="handLidB" onclick="handJettison()"></button><button type="button" class="btn ghost" id="handKeepB" onclick="handKeepToggle()"></button></div><small>W S pitch · A D yaw · Q E roll<br>R F or Shift Ctrl throttle · blue mark: where the autopilot would point · pink: where the air comes from</small>`; }
  const N=H.now||{off:0,load:0,grip:0}, now=performance.now(), started=H.A.virtT>=H.A.padDur, put=(id,t)=>{ const x=$(id); if(x&&x.textContent!==t) x.textContent=t; }, say=H.f.empty&&!H.auto&&!H.paused&&!(H.sure&&now<H.sure.till)?`Stage ${H.f.i+1} is empty. Press G to let it go.`:now<H.sayTill?H.say:H.paused?'Press P to go on.':!started?'':H.auto?'':H.f.bdry?'The boosters are empty. Press G to drop them.':H.f.tdry?'The drop tanks are empty. Press G to drop them.':H.keep&&H.f.lid&&H.f.lifted&&H.f.thin()?`The air is thin enough. Press J to ${H.f.lid==='tower'?'drop the launch escape tower':'jettison the fairing'}.`:H.f.cue==='cut'?'Let go of the keys, then stop the engine and coast up. Press X.':H.f.cue==='light'?'Light the engine now. Press X.':H.f.cue==='coast'?`Coasting to apoapsis. Light the engine in ${flightTimeText(H.f.late)}.`:N.part?`The ${N.part} is close to its limit.`:N.load>.7?'Too far off the wind for this air. Bring the nose back.':H.f.off?H.goal?'Engine out. It coasts from here.':'Propellant depleted. It is falling back. Skip ends the flight.':N.grip<0?'This stage spins and holds still. It cannot be steered.':N.grip<.2&&H.f.t>1?'Nothing to steer with here.':'';
  el.classList.remove('hidden'); put('handWho',H.paused?'PAUSED':H.auto?'THE AUTOPILOT FLIES':H.lost?'YOU FLY · GUIDANCE FAULT':H.raw?'YOU FLY · RAW CONTROL':'YOU FLY'); put('handGoal',handGoalText(H)); put('handOff',`${N.off<9.95?N.off.toFixed(1):Math.round(N.off)}° off`); put('handSay',say); put('handEng',(H.f.on?'Stop engine':'Ignite engine')+' [X]'); put('handAutoB',(H.auto?'Take over':'Autopilot')+' [T]'); put('handRawB',(H.raw?'Raw':'Holds')+' [C]'); put('handWind',N.wind&&N.q>50?`Wind ${Math.round(Math.hypot(N.wind[0],N.wind[1]))} m/s`:''); { const nx=H.f.lifted&&!H.f.off?handNextName(H):'', b=$('handStageB'), l=$('handLidB'); put('handStageB',nx?`Drop ${nx.replace('the ','')} [G]`:'Last stage'); put('handLidB',H.f.lid?`${H.f.lid==='tower'?'Drop tower':'Jettison fairing'} [J]`:H.physics.lid==='tower'?'Tower gone':H.physics.lid?'Fairing gone':'No fairing'); put('handKeepB',(H.keep&&!H.auto?'Staging: you':'Staging: auto')+' [V]'); if(b) b.disabled=!nx||H.auto; if(l) l.disabled=!H.f.lid||H.auto; }
  put('handPauseB',(H.paused?'Go on':'Pause')+' [P]');
  const bar=$('handLoad'); if(bar){ bar.style.width=Math.round(Math.min(1,N.load)*100)+'%'; bar.style.background=N.load>.7?'var(--bad,#ff5a4e)':N.load>.4?'#ffb02e':'#6fe3ff'; } return true;
}
