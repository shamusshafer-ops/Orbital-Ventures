// OV-F3: the lunar landing, by hand or on the autopilot. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const near=(a,b,e)=>Math.abs(a-b)<=e, same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
const body=()=>$('modalBody').innerHTML||'';
const envOf=(T,isp,m,extra)=>{ const ve=isp*G0; return {thrust:T,ve,floor:.1,m0:m,prop:m*(1-Math.exp(-(260+(extra||0))/ve)),delay:0}; };
animEnabled=false; const raf=globalThis.requestAnimationFrame; let rq=0;
const store={}; if(typeof localStorage==='undefined'||!localStorage.setItem) globalThis.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};

// ---------- one model ----------
{ const env=envOf(100,321,12); let all=true, auto=0; for(const site of ['plain','rim']) for(const T of [70,100,265,900,2000]) for(const m of [4,8,16,30,60]){ if(T/(m*MOON_G)<1.4||T*.1/m>12) continue; const d=landingFly(envOf(T,321,m),[[0,'auto',site]]).done; auto++; if(d.grade!=='soft'||d.zone!==site) all=false; }
  check(`the autopilot lands ${auto} different landers softly, on both sites`,all&&auto>25);
  /* a pilot who gives exactly the autopilot's orders gets a landing from the same physics */
  const a=landingStart(env), orders=[]; while(!a.done){ const n=a.n; landingStep(env,a,[]); orders.push([n,a.thr*100,a.want]); } const b=landingFly(env,orders); check('the same orders give the same landing, whoever gives them',near(b.done.v,a.done.v,1e-9)&&near(b.done.x,a.done.x,1e-9)&&near(b.prop,a.prop,1e-9)&&b.done.byHand&&!a.done.byHand);
  const more=landingFly(envOf(100,321,12,150),[[0,'auto','plain']]).done; check('a lander sized with more propellant has longer to hover',more.left>landingFly(env,[[0,'auto','plain']]).done.left+40); }

// ---------- limits ----------
{ const env=envOf(100,321,12), s=landingStart(env); let turn=0, prev=0; const cmds=[[0,100,60]]; for(let i=0;i<60;i++){ landingStep(env,s,cmds); turn=Math.max(turn,Math.abs(s.tilt-prev)/LAND_DT); prev=s.tilt; } check('it turns no faster than it can',near(turn,LAND_TILT_RATE,1e-6)); check('full thrust is the most there is',near(s.firing,1,1e-9));
  const low=landingStart(env); landingStep(env,low,[[0,3,0]]); check('no thrust below the lowest steady setting',near(low.firing,LAND_FLOOR,1e-9)); const cut=landingStart(env); landingStep(env,cut,[[0,0,0]]); check('but it can be cut',cut.firing===0&&cut.prop===env.prop);
  const dry=landingFly(env,[[0,100,0]]); check('thrust stops with the propellant',dry.prop<1e-9&&dry.done.grade==='crash'&&dry.done.dry); const fall=landingFly(env,[[0,0,0]]); check('doing nothing ends badly',fall.done.grade==='crash'&&fall.done.v>50);
  const late=Object.assign({},env,{delay:LAND_EARTH_DELAY}), q=landingStart(late); for(let i=0;i<52;i++) landingStep(late,q,[[0,0,30]]); check('an order from Earth takes 2.6 s to arrive',q.auto==='plain'); landingStep(late,q,[[0,0,30]]); check('and then it counts',q.auto===null); }

// ---------- grades ----------
{ const touch=(v,h,tilt,x)=>{ const env=envOf(100,321,12), s=landingStart(env); Object.assign(s,{x,z:x>=420?110:0,y:.0001,vx:h,vy:-v,tilt,want:tilt,auto:null,thr:0}); landingStep(env,s,[]); return s.done.grade; };
  check('soft, hard and lost',touch(2,1,2,0)==='soft'&&touch(4.5,1,2,0)==='hard'&&touch(9,0,0,0)==='crash'&&touch(2,2.5,2,0)==='hard'&&touch(2,5,2,0)==='crash'&&touch(1,.2,30,0)==='crash'); check('rocks make a soft landing a hard one',touch(1,.2,0,300)==='hard'&&touch(1,.2,0,450)==='soft'); }

// ---------- a real flight ----------
function ready(){ newGame('engineer'); _gameStarted=true; hideModal(); RESEARCH.forEach(r=>state.research[r.id]=true); state.year=1985; state.money=5000; state.rep=900; state.lunarArch='lor'; state.launchPolicy='bold'; state.padLevel=9; MISSIONS.filter(m=>/^(first_sat|crew_orbit|luna_flyby|luna_orbit)$/.test(m.id)).forEach(m=>state.completed[m.id]=true);
  state.activeMission='luna_landing'; state.stages=[{eng:'methalox',count:20,prop:2600},{eng:'methalox_vac',count:4,prop:500}]; state.transfer={eng:'hydrolox_up',prop:80}; state.descent={eng:'hyper_storable',prop:24}; state.ascent={eng:'hyper_storable',prop:8}; }
/* The flight as finalizeLaunch receives it, on its way to the Moon */
function arrive(){ ready(); const m=curMission(), v=computeVehicle(), sim=simulateMission(m); sim.legs.forEach(l=>{ l.pass=true; if(l.by==='lv') l.cap=Math.max(l.cap,l.dv); });
  state.launchTxn=makeLaunchTransactionRecord({id:'ltxT',requestId:'t'+(++rq),source:'arrival',phase:'settling',missionId:m.id,spec:queueSpecSnapshot(m),context:{},applied:{ownership:true,cash:true,stock:true,time:true,pad:true,liftoff:true,cruise:true}});
  const ctx={m,v,sim,windowQuality:1,flightExpense:5,routine:false,crewed:true,transactionId:'ltxT',outcome:{kind:'success',rel:.8,subsystem:null,failPhase:null}}; _flightResolving=true; return ctx; }
const reload=()=>{ const t=JSON.parse(JSON.stringify(state)); resetSimTransients(); $('modal').classList.add('hidden'); state=t; rehydrateLaunchTransaction(); resumeLaunchTransactionUI(); };
{ const ctx=arrive(), env=landingEnvOf(ctx); check('the lander comes from the flight itself',!!env&&env.m0>5&&env.prop>0&&env.thrust===ENGINES.hyper_storable.thrustVac&&env.delay===0);
  const m0=state.money; finalizeLaunch(ctx,null); check('the flight waits, unpaid',state.money===m0&&state.launchTxn.decision.kind==='landing'&&landingHolds()&&!state.launchTxn.applied.outcome&&/Fly it by hand/.test(body()));
  check('Escape cannot drop it',hideModal()===false&&landingHolds()); check('the rim has to be flown first',!/Autopilot, to the rim/.test(body())&&landingAuto('rim')===false);
  landingBegin(true); _landing.s=landingFly(_landing.env,[[0,0,0]]); showLanding(); check('a crash in practice costs nothing',/Practise again/.test(body())&&landingFinish()===false&&state.money===m0&&!state.launchTxn.applied.outcome&&!state.launchTxn.decision.data.started); landingBack(); check('and leads back to the real one',/Fly it by hand/.test(body()));
  landingAuto('plain'); const paid=state.money-m0; check('the autopilot lands and the flight is paid',paid>0&&!landingHolds()&&state.lastDebrief.kind==='success'&&state.lastDebrief.landing.grade==='soft'); check('the card tells how',/Landed on the autopilot on the plain/.test(strip(lastFlightCardHTML(true))));
  const after=state.money; check('it cannot be settled twice',landingFinish()===false&&landingAuto('plain')===false&&(reload(),true)&&!landingHolds()&&state.money===after&&!activeLaunchTransaction()); globalThis._plainPay=state.lastDebrief.revenue; }

// ---------- by hand, and reloading ----------
const steer=env=>{ const s=landingStart(env), out=[]; s.auto='rim'; let last=''; while(!s.done){ const n=s.n; landingAutopilot(env,s); const o=[Math.max(0,Math.round(s.thr*100)),Math.round(s.want),Math.round(s.wantR)], k=o.join(); if(k!==last){ out.push([n,...o]); last=k; } s.auto=null; s.thr=o[0]/100; s.want=o[1]; s.wantR=o[2]; landingStep(env,s,[]); s.auto='rim'; } return {cmds:out,done:s.done}; };
const play=(upto)=>{ const L=_landing; while(!L.s.done&&L.s.n<upto){ const due=L.plan.filter(c=>c[0]===L.s.n); for(const c of due) landingCommand(c.slice(1)); landingStep(L.env,L.s,L.cmds); if(L.s.n%10===0||L.s.done) writeLanding(); } };
{ globalThis.requestAnimationFrame=()=>0; let ctx=arrive(); finalizeLaunch(ctx,null); const plan=steer(_landing.env); landingBegin(false); _landing.plan=plan.cmds; const m0=state.money; play(9999); const straight=_landing.s.done; check('whole-number orders can reach the rim',straight.grade==='soft'&&straight.zone==='rim'&&straight.byHand); check('still unpaid at touchdown',state.money===m0);
  landingFinish(); const paid=state.money-m0; check('the rim pays 15% more',paid>0&&near(state.lastDebrief.revenue/_plainPay,1+LAND_BONUS,.001)); check('and the autopilot has learned it',state.landing.rim===true&&state.landing.hand===1);
  ctx=arrive(); finalizeLaunch(ctx,null); const p2=steer(_landing.env); landingBegin(false); _landing.plan=p2.cmds; let resumed=true; for(const stop of [7,203,640,1001]){ play(stop); const n=_landing.s.n, st=JSON.stringify(_landing.s); reload(); if(!landingHolds()||n-_landing.s.n>10||_landing.run||!/carries on from there/.test(body())) resumed=false; _landing.plan=p2.cmds; _landing.run=true; while(_landing.s.n<n) landingStep(_landing.env,_landing.s,_landing.cmds); if(JSON.stringify(_landing.s)!==st) resumed=false; }
  check('a reload carries on from the same place',resumed); play(9999); check('and ends in the same landing',near(_landing.s.done.v,straight.v,1e-9)&&near(_landing.s.done.x,straight.x,1e-9)); landingFinish(); }
{ const ctx=arrive(); finalizeLaunch(ctx,null); landingBegin(false); _landing.plan=[[0,0,0]]; const before=JSON.parse(JSON.stringify(state)); play(9999); check('a crash is a crash',_landing.s.done.grade==='crash'); const s=JSON.stringify(_landing.s.done);
  reload(); check('a reload after touchdown shows the same crash',landingHolds()&&JSON.stringify(_landing.s.done)===s&&/Crashed/.test(body())&&landingBegin(false)===false);
  resetSimTransients(); state=before; state.launchTxn.decision.data.cmds=[]; state.launchTxn.decision.data.n=0; rehydrateLaunchTransaction(); resumeLaunchTransactionUI(); check('so does an older save of the same flight',!!_landing.s.done&&_landing.s.done.grade==='crash');
  const m0=state.money, crew=state.crewLost||0; landingFinish(); check('the crew is lost and nobody is paid',state.lastDebrief.kind==='loss'&&(state.crewLost||0)>crew&&state.money<=m0); const text=state.log.map(l=>l.msg||l.text||'').join(' '); check('it is told as a landing, not a broken part',/CATASTROPHE\. The lander crashed/.test(text)&&!/undefined|null/.test(strip(lastFlightCardHTML(true)))&&!/launch-escape system before/.test(text.split('CATASTROPHE')[1]||'')); check('and opens no investigation',!state.lastDebrief.invId); }
{ const ctx=arrive(); finalizeLaunch(ctx,null); landingBegin(false); _landing.plan=[]; play(200); _landing.run=true; landingInput('abort'); play(9999); check('an abort brings the crew home',_landing.s.done.grade==='abort'); const m0=state.money; landingFinish(); check('for part of the pay',state.lastDebrief.kind==='partial'&&state.money>m0&&state.money-m0<_plainPay*.5); }
{ const ctx=arrive(); finalizeLaunch(ctx,null); landingBegin(false); _landing.cmds=[]; state.launchTxn.decision.data.cmds=[]; state.launchTxn.decision.data.n=0; try{ localStorage.removeItem(LAND_JOURNAL); }catch(e){} reload(); check('if the record is gone the autopilot has it',_landing.data.started&&_landing.cmds[0][1]==='auto'&&landingBegin(false)===false); _landing.plan=[]; play(9999); landingFinish(); check('and it still ends once',!landingHolds()&&state.lastDebrief.kind==='success'); }

// ---------- the controls ----------
{ const start=()=>{ const ctx=arrive(); finalizeLaunch(ctx,null); landingBegin(true); return _landing; }, run=(L,n)=>{ for(let i=0;i<n&&!L.s.done;i++){ landingPilot(L); landingStep(L.env,L.s,L.cmds); } };
  let L=start(); run(L,20); check('nothing held leaves the autopilot flying',L.s.auto==='plain'&&!L.cmds.length);
  landingHold('right',true); run(L,90); check('holding a side key leans',near(L.s.tilt,LAND_LEAN,.01)&&!L.s.auto); landingHold('right',false); run(L,40); check('letting go levels',near(L.s.tilt,0,.01));
  landingInput('hover'); run(L,60); const lever=L.lever; check('hover thrust holds the sink rate',Math.abs((()=>{ const v=L.s.vy; run(L,40); return L.s.vy-v; })())<.15);
  landingHold('up',true); run(L,20); landingHold('up',false); run(L,20); check('the throttle stays where it is left',near(L.lever,lever+LAND_LEVER,.01)&&near(L.s.thr*100,L.lever,.51));
  const set=L.lever; landingHold('boost',true); run(L,2); const early=L.s.thr; run(L,40); check('full thrust builds, it does not jump',early<.95&&L.s.thr===1); landingHold('boost',false); run(L,40); check('and settles back to the throttle',near(L.s.thr*100,set,.51)&&L.lever===set);
  landingHold('left',true); landingHold('left',false); run(L,1); check('a quick tap still counts',L.cmds.some(c=>c[2]===-LAND_LEAN)); landingHold('down',true); run(L,80); landingHold('down',false); check('the throttle stops at the lowest steady thrust',near(L.lever,LAND_FLOOR*100,.01)); landingInput('cut'); run(L,2); check('only Cut stops the engine',L.s.firing===0); landingInput('auto'); run(L,5); check('the autopilot takes over again',L.s.auto==='plain'&&!L.hand); landingBack(); landingAuto('plain');
  /* someone who only holds and lets go of keys, and looks about three times a second */
  const human=(env,every)=>{ const s0=start(); L=s0; if(env) L.env=env; L.s=landingStart(L.env); while(!L.s.done&&L.s.n<8000){ const s=L.s; if(s.n%every===0){ const dx=-s.x, want=Math.sign(dx)*Math.min(40,Math.sqrt(.8*Math.abs(dx)),Math.abs(dx)*.12), e=want-s.vx, dead=s.y<60?.5:1.2; landingHold('right',e>dead&&(s.y>8)); landingHold('left',e<-dead&&(s.y>8));
      const sink=Math.abs(s.vx)>4?Math.min(25,Math.max(0,(s.y-60)*.1)):Math.min(25,1.2+s.y*.1), v=-s.vy-sink; landingHold('boost',v>5); landingHold('up',v>.6&&v<=5); landingHold('down',v<-.6); if(Math.abs(v)<=.6) landingInput('hover'); } run(L,1); } const d=L.s.done, n=L.cmds.length, again=landingFly(L.env,L.cmds).done; landingBack(); landingAuto('plain'); return {d,n,same:same(again,d)}; };
  const tries=[[null,6],[null,8],[envOf(100,321,12),6],[envOf(265,321,22),6],[envOf(400,321,45),6]].map(a=>human(...a)); if(tries.some(t=>!t.d||t.d.grade!=='soft')) console.log(JSON.stringify(tries)); check('it can be landed softly with keys alone',tries.every(t=>t.d&&t.d.grade==='soft'&&t.d.byHand)); check('and replays exactly',tries.every(t=>t.same)); }

// ---------- leaving it to the autopilot ----------
{ let ctx=arrive(); finalizeLaunch(ctx,null); landingAlways(); check('"always" is remembered',state.landing.auto==='plain'); const keep=state.landing; ctx=arrive(); state.landing=Object.assign({},keep,{rim:true,auto:'rim'}); finalizeLaunch(ctx,null); check('then nothing asks, and a proven rim landing is its own',!landingHolds()&&state.lastDebrief.landing.zone==='rim'&&!state.lastDebrief.landing.byHand);
  check('Operations can change it back',/Moon landings/.test(landingPolicyHTML())&&setLandingAuto(null)&&state.landing.auto===null); newGame('engineer'); check('a new company sees no such setting',landingPolicyHTML()===''); }
{ const ctx=arrive(); ctx.outcome={kind:'partial',subsystem:'avionics',rel:.8,failPhase:null}; finalizeLaunch(ctx,null); check('a flight that already fell short has no landing to fly',!landingHolds()&&state.lastDebrief.kind==='partial'); }
{ const ctx=arrive(); ctx.sim.legs=ctx.sim.legs.filter(l=>!/^Powered/.test(l.name)); finalizeLaunch(ctx,null); check('nor one with no descent on record',!landingHolds()&&state.lastDebrief.kind==='success'); }
// ---------- sideways, and the view from the seat ----------
{ const env=envOf(100,321,12), s=landingStart(env), c=[[0,50,0,20]]; for(let i=0;i<100;i++) landingStep(env,s,c); check('leaning right slides right and nothing else',s.vz>1&&near(s.vx,40,1e-9)); const old=landingFly(env,[[0,45,-10]],50), now=landingFly(env,[[0,45,-10,0]],50); check('orders from an older save still read',same(old,now));
  const off=landingStart(env); Object.assign(off,{z:-240,vz:-6}); while(!off.done) landingStep(env,off,[]); check('the autopilot comes back from off to one side',off.done.grade==='soft'&&off.done.zone==='plain'&&Math.abs(off.done.z)<15);
  check('the rim is off to the right',landZone(450,110)==='rim'&&landZone(450,0)==='rocks'); check('without 3D the side view is used',landViewReady()===false&&!landDeep());
  const src=require('fs').readFileSync(require('path').join(process.cwd(),'assets/landing-art.js'),'utf8'), w={}; new Function('window',src)(w); const A=w.__OV_LANDING_ART__, L=A.land; check('the art is all there',['cockpit','near','mid','far','soil','shadow'].every(k=>/^data:image\/webp;base64,/.test(A[k]))&&A.panel.lamps.length===6&&L.shapes.length===4);
  check('no boulder stands on either site',L.rocks.length>3000&&L.rocks.every(r=>landZone(r[0],r[1])==='rocks')); check('and there are plenty between them',L.rocks.filter(r=>r[0]>150&&r[0]<420&&Math.abs(r[1])<200).length>150); }
globalThis.requestAnimationFrame=raf;

console.log(pass+'/'+(pass+fail)+' checks passed');
process.exit(fail?1:0);
