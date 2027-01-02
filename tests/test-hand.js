// OV-P3b: who flies. The pad waits for the player; a flight by hand is stepped live and settled by what really happened. Appended after harness.js + build/game.js.
let pass=0, fail=0; const check=(n,c,x)=>{ if(c) pass++; else{ fail++; console.log('FAIL:',n,x===undefined?'':JSON.stringify(x)); } }, near=(a,b,e)=>Math.abs(a-b)<=e;
flight3dAvailable=()=>true; flight3dOwnsFrame=()=>true; drawScene=()=>{}; animLoop=()=>{}; showFlight3DDecision=p=>{ panel=p; return true; }; updateFlight3DSession=()=>{}; let panel=null, rq=0; // a stand-in for the screen
const store={}; Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}}});
const S2=[['kerolox_mk1',6,160],['hyper_storable',1,14]];
const set=(id,st,out)=>{ handReset(); animState=null; newGame('engineer'); hideModal(); RESEARCH.forEach(r=>state.research[r.id]=true); for(const e in ENGINES) state.unlocked[e]=true; state.money=900; state.rep=500; state.padLevel=9; state.launchPolicy='bold'; MISSIONS.forEach(m=>{ if(m.id!==id) state.completed[m.id]=true; }); state.activeMission=id; state.stages=st.map(([eng,count,prop])=>({eng,count,prop})); state.boosters={count:0,prop:0,eng:'solid_srb'}; state.outside=out?{parts:out}:null; };
/* The pad at the moment the launch has been resolved, with the outcome given. */
const pad=(o)=>{ const m=curMission(), v=computeVehicle(), id='t'+(++rq), ctx={m,v,sim:null,windowQuality:1,flightExpense:1,routine:false,crewed:m.crew>0,outcome:Object.assign({kind:'success',rel:.9,failPhase:null,subsystem:null,phases:[],shown:{rel:.9,phases:[]}},o),transactionId:id,crewId:null,ab:{rel:0,payoutMult:1}};
  animEnabled=true; state.launchTxn=makeLaunchTransactionRecord({id,requestId:'r'+id,missionId:m.id,phase:'settling',context:{},outcome:ctx.outcome,applied:{ownership:true,cash:true,stock:true,time:true,pad:true,liftoff:true}}); panel=null; animState=null; check('the launch waits on the pad',holdOnPad(ctx)===true&&animState.pendingDecision.pilot===true); animState.held=true; return ctx; };
function keys(H,o={}){ const N=H.live.nav, g=o.aim?o.aim(H):N.guide, D=o.dead||.03; if((H.f.cue==='cut'&&H.engine)||(H.f.cue==='light'&&!H.engine)){ H.held={}; if(H.seen){ H.seen=0; handEngine(); } else H.seen=1; return; } H.held={}; if(!g||H.auto) return; const v=navBallPoint(N,g.pitch,g.heading); if(v.y>D) H.held.up=true; else if(v.y<-D) H.held.down=true; if(v.x>D) H.held.right=true; else if(v.x<-D) H.held.left=true; }
function fly(H,o={}){ for(let i=0;i<200000&&!H.end;i++){ H.T+=1/20; while(!H.end&&H.f.t<H.T) handTick(H); handShow(H); if(!o.none) keys(H,o); if(o.on) o.on(H); } return handJudge(H); }
const begin=(id,st,o,out)=>{ set(id,st,out); const ctx=pad(o); handPick='hand'; handBegin([],0); return {ctx,H:_hand}; };

// ---------- the pad ----------
{ set('first_sat',S2); handPick='auto'; const ctx=pad(), p=padPanel(); check('it says what the rocket steers with, and offers both pilots',/its engine/.test(p.lines[1])&&p.buttons.length===3&&/autopilot/i.test(p.buttons[0].label)&&/I fly it/.test(p.buttons[1].label),p.lines);
  let went=null; const cl=continueLaunch; continueLaunch=c=>{ went=c; }; padChoose('hand'); check('the choice is kept',localStorage.getItem('ov_pilot')==='hand'&&/●/.test(padPanel().buttons[1].label)&&/W and S/.test(padPanel().lines.join())); padChoose('auto');
  check('Space launches',padSpace()===true&&went===ctx&&ctx.outcome.kind==='success'&&!ctx.byHand&&state.launchTxn.decision.selected==='auto'); animState.held=false; animState.virtT=100;
  check('Space again goes straight to ignition',padSpace()===true&&near(animState.virtT,animState.padDur*PAD_HOLD_FRAC,1e-6)); check('and a third press does not skip the flight',padSpace()===true&&!!animState); animState.virtT=animState.padDur+100; check('not even just after liftoff',padSpace()===true); padSkippedAt=-1e9; check('later on it does as before',padSpace()===false); continueLaunch=cl; }
{ set('first_sat',S2); animEnabled=false; check('with no picture nobody is asked',holdOnPad({m:curMission()})===false); }

// ---------- flying ----------
{ const {H}=begin('first_sat',S2), q=fly(H); check('a careful pilot reaches orbit',q.kind==='success'&&H.end==='orbit'&&H.f.orbitNow().perigee>159000,[q.kind,q.story,H.end]); check('and it kept inside the strength of the hull',H.f.result().worst<H.physics.body.hold); 
  const n=H.n, c=H.cmds, s=Array.from(H.f.S); set('first_sat',S2); pad(); handBegin(c,n); check('the same orders fly the same flight',JSON.stringify(Array.from(_hand.f.S))===JSON.stringify(s)&&_hand.paused); }
{ const {H}=begin('first_sat',S2), q=fly(H,{none:true}); check('straight up is no way to orbit',q.kind==='loss'&&q.failPhase==='ascent'&&q.failAt>1000,q.story); check('and the figures stay sane',H.f.result().apex<2e7&&isFinite(H.f.S[0])); }
{ const {H}=begin('first_sat',S2), q=fly(H,{aim:H=>H.f.t>40?{pitch:0,heading:90}:H.live.nav.guide}); check('a hard turn in thick air breaks it',H.end==='broke'&&/off the wind in thick air/.test(q.story)&&q.lost.t<60&&endedInClimb(q),q.story); }
{ const {H}=begin('first_sat',S2), q=fly(H,{aim:H=>{ const g=H.live.nav.guide; return g&&{pitch:g.pitch,heading:g.heading-(H.f.t>150?20:0)}; }}); check('steered north, it misses the orbit asked for',q.kind==='partial'&&/tilted/.test(q.story),q.story); }
{ const {H}=begin('first_sat',S2), q=fly(H,{on:H=>{ if(H.f.t>200&&!H.x){ H.x=1; handAuto(); } }}); check('handed to the autopilot, it is flown on from there',q.kind==='success'&&H.auto,q.story); }
{ const {H}=begin('first_sat',S2), q=fly(H,{on:H=>{ if(H.f.t>420&&!H.x){ H.x=1; handEngine(); } if(H.f.t>430&&H.x===1){ H.x=2; check('the engine is out',!H.f.on&&H.live.sample.thrust===0); handEngine(); } }}); check('stopped and lit again, it still gets there',q.kind==='success',q.story); }
{ const {H}=begin('reach_space',[['a4',1,4.4]]), q=fly(H), g=H.goal; check('a flight up and down is judged by its height',q.kind==='success'&&q.hand.highKm>=g.km&&H.end==='ground',q); }
{ const {H}=begin('reach_space',[['a4',1,4.4]]), q=fly(H,{on:H=>{ if(H.f.t>25&&!H.x){ H.x=1; handEngine(); } }}); check('stopped too early, it falls short',q.kind==='partial'&&/The job needed/.test(q.story),q.story); }
{ const {H}=begin('reach_space',[['a4',1,4.4]],null,[]), q=fly(H); check('without fins the pilot loses it too',q.kind==='loss'&&H.end==='broke',q.story); }

// ---------- which way is up ----------
{ const go=k=>{ const {H}=begin('first_sat',S2), hold=(x,t)=>{ while(H.f.t<t){ H.held={}; if(x) H.held[x]=true; H.T+=.05; while(H.f.t<H.T) handTick(H); } H.held={}; handShow(H); }; hold('down',14); const a=H.live.nav; hold(k,15.5); return [a,H.live.nav,H]; };
  const [a,w]=go('down'); check('W tips the nose toward the horizon, down the range',a.pitch<89&&w.pitch<a.pitch-1&&near(w.heading,90,1)&&near(w.roll,0,1),[a.pitch,w.pitch,w.heading,w.roll]); const [b,s]=go('up'); check('S brings it up',s.pitch>b.pitch+1); const [c,d,H]=go('right'), turn=x=>((x+540)%360)-180; check('D turns it right, A left',turn(d.heading-c.heading)>1&&turn(go('left')[1].heading-c.heading)<-1,[c.heading,d.heading]); const e=go('rollR')[1]; check('E rolls it right',e.roll>2,e.roll);
  const n=d.pitch; for(let i=0;i<20;i++){ H.T+=.05; while(H.f.t<H.T) handTick(H); } handShow(H); check('let go, it holds',near(H.live.nav.pitch,n,2.5)); }

// ---------- faults ----------
{ const {H}=begin('first_sat',S2,{kind:'loss',subsystem:'propulsion',failPhase:'ascent',story:'an engine failed during powered ascent.',fault:{t:50}}), q=fly(H); check('a hidden loss still comes at its second',H.end==='fault'&&near(H.f.t,50,.2)&&q.kind==='loss'&&/engine failed/.test(q.story)&&q.lost.altitudeKm>5,q); }
{ const o={kind:'partial',subsystem:'avionics',failPhase:null,story:'guidance drifted'}, {H}=begin('first_sat',S2,o), q=fly(H); check('a pilot can save a guidance fault',H.lost&&q.kind==='success',[H.lost,q.kind,q.story]); check('the computer cannot take that one',handAuto()===false&&!H.auto);
  const {H:K}=begin('first_sat',S2,o), r=fly(K,{on:H=>{ if(H.lost) H.held={}; }}); check('left alone, the drift spoils it',r.kind!=='success',[r.kind,r.story]); }
{ const {H}=begin('first_sat',S2,{kind:'loss',subsystem:'deep_propulsion',failPhase:'deep',story:'x'}), q=fly(H); check('a fault after the climb is still to come',q.kind==='loss'&&q.failPhase==='deep'); }

// ---------- the controls ----------
{ const {H}=begin('first_sat',S2); while(H.f.t<30){ H.T+=.05; while(H.f.t<H.T) handTick(H); handShow(H); keys(H); } const min=engineThrottleMin('kerolox_mk1'); setFlightThrottle(.1); if(min){ handTick(H); check('the throttle answers at once, and stops where the engine does',near(H.level,min,.005)&&near(H.f.lv,min,.005),[H.level,min]); setFlightThrottle(1); } else check('an engine without a throttle says so',H.level===1&&/full thrust only/.test(throttleNote.text));
  handPause(true); const t=H.f.t; handClock(H.A,1000,1); check('paused, nothing moves',H.f.t===t); handPause(false); H.A.virtT=Math.max(H.A.virtT,H.A.padDur); for(let i=0;i<4;i++) handClock(H.A,200,1); check('and on again',H.f.t>t); const el=$('flightHand'); check('the map draws the plan and the way flown',!!flightMapData(Object.assign(flight3dPresentationSnapshot(H.A.spec,H.A,H.A.virtT)))); }

// ---------- the pay comes after ----------
{ const full=o=>{ const {ctx,H}=begin('first_sat',S2); const m0=state.money; fly(H,o); check('nothing is settled while it flies',state.money===m0&&!state.completed.first_sat); let end=null; const fin=resumeFlightForDecision; handFinish(H); return {ctx,H}; };
  const a=full({}); check('it goes on as a success',a.ctx.outcome.kind==='success'&&a.ctx.byHand&&!_hand&&state.log.some(l=>/flown by hand/.test(JSON.stringify(l)))); check('the film shows the orbit it really reached',(()=>{ const P=cape3dTrajectoryPlan(a.H.physics,{isOrbital:true,reqDv:9400}); return P.toOrbit&&P.orbit&&orbitReached(P).pe>=159&&!P.live; })());
  const b=full({aim:H=>H.f.t>40?{pitch:0,heading:90}:H.live.nav.guide}); check('a lost one pays nothing',!state.completed.first_sat&&b.ctx.outcome.kind==='loss',b.ctx.outcome.kind); }
{ const {H}=begin('first_sat',S2); while(H.f.t<60){ H.T+=.05; while(H.f.t<H.T) handTick(H); handShow(H); keys(H); } let got=null; const cl=continueLaunch; continueLaunch=c=>{ got=c.outcome; }; handSkip(); check('Skip hands it to the autopilot from where it is',got&&got.kind==='success'&&!_hand,got&&got.story);
  const x=begin('first_sat',S2); got=null; x.H.A.virtT=100; handSkip(); check('skipped on the pad, it is the autopilot’s own flight',got===x.ctx.outcome&&!x.ctx.byHand); continueLaunch=cl; }

// ---------- broken off by a reload ----------
{ const {H}=begin('first_sat',S2); while(H.f.t<90){ H.T+=.05; while(H.f.t<H.T) handTick(H); handShow(H); keys(H); } handWrite(H); const at=Array.from(H.f.S), n=H.n, save=JSON.parse(JSON.stringify({v:SAVE_VERSION,ts:1,state})); applyLoadedSave(save); check('the save still owns the launch',!!state.launchTxn&&state.launchTxn.decision.kind==='pilot'&&!_hand); animState=null; resumeLaunchTransactionUI();
  check('the flight is back at the same moment',_hand&&_hand.n===n&&_hand.paused&&JSON.stringify(Array.from(_hand.f.S))===JSON.stringify(at),[_hand&&_hand.n,n]); }
console.log(`hand: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
