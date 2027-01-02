/* OV-F3: the lunar landing. The flight waits here after the odds are settled and before any money moves.
   The pilot and the autopilot fly the same model in the same fixed step, and a landing is nothing but its list of commands:
   flying that list again gives the same landing, so a reload carries on from where it was and can never undo one. */
const LAND_DT=.05, MOON_G=1.62, LAND_TILT_RATE=20, LAND_TILT_MAX=60, LAND_FLOOR=.1; // seconds, m/s², degrees a second, degrees, lowest steady thrust
const LAND_GATE_DV=260, LAND_EARTH_DELAY=2.6; // m/s kept for the last kilometre; seconds there and back for a lander nobody is aboard
/* Where a landing can be. Each place has a safe plain and one spot worth more; x is metres ahead, z metres to the right, r half the width.
   tools/blender/landing/moon.py shapes the ground to match. */
const landSpotAt=(x,z,r)=>({x,z,r,from:x-r,to:x+r});
const LAND_PLACES={
  tranquility:{name:'Sea of Tranquility',about:'Flat and open. A big crater lies past the plain.',prize:'crater rim',plain:landSpotAt(0,0,150),rim:landSpotAt(450,110,30)},
  descartes:{name:'Descartes Highlands',about:'Old, broken hills, and only a small plain among them.',prize:'ridge',plain:landSpotAt(40,-90,105),rim:landSpotAt(400,-250,30)},
  hadley:{name:'Hadley Rille',about:'A winding valley at the foot of the mountains.',prize:'valley edge',plain:landSpotAt(-20,-60,130),rim:landSpotAt(400,90,30)},
  pole:{name:'South Pole',about:'The sun barely clears the hills, and the shadows are long.',prize:'crest',plain:landSpotAt(20,80,120),rim:landSpotAt(440,-120,30)}};
const landPlace=id=>LAND_PLACES[id]||LAND_PLACES.tranquility, LAND_KINDS=['plain','rim'];
/* The next flight goes somewhere new, in order. Nothing is rolled. */
function landingPlaceNow(){ const all=Object.keys(LAND_PLACES); return all[(landingPrefs().flown||0)%all.length]; }
const LAND_BONUS=.15, LAND_REP=5, LAND_ABORT_PAY=.35, LAND_JOURNAL='ov_landing';
const landZone=(x,z,place)=>{ const P=landPlace(place); return LAND_KINDS.find(k=>x>=P[k].from&&x<=P[k].to&&(z==null||Math.abs(z-P[k].z)<=P[k].r))||'rocks'; };

/* The lander as it reaches the last kilometre, from this flight's own legs. Null when there is nothing to fly. */
function landingEnvOf(ctx){ const env=landingEnvFrom(ctx,state.launchTxn&&state.launchTxn.spec||{}); return env&&(env.build||landingFly(env,[[0,'auto','plain']]).done.grade==='soft')?env:null; }
/* The same sum for a flight and for the lander workshop. */
function landingEnvFrom(ctx,spec){
  const legs=ctx&&ctx.sim&&ctx.sim.legs||[], at=legs.findIndex(l=>/^Powered Descent/.test(l.name||'')), leg=legs[at], last=legs[legs.length-1]; if(!leg||!leg.pass) return null;
  const own=leg.by!=='transfer', mod=own?spec.descent||state.descent:spec.transfer||state.transfer, e=ENGINES[mod&&mod.eng]; if(!e) return null;
  /* a lander goes down alone; the transfer stage waits in orbit */
  const ve=e.ispVac*G0, start=own&&!leg.alone?leg.mass-Math.max(0,last.mass-(ctx.sim.crewMass||0)):leg.mass, spare=Math.max(0,(own?leg.cap-leg.dv:last.cap-last.dv-(ctx.moon&&ctx.moon.over||0))||0)+releaseGain(ctx.m,spec); // OV-W5c
  if(!(start>0)) return null;
  const m0=start*Math.exp(-Math.max(0,leg.dv-LAND_GATE_DV)/ve), env={thrust:e.thrustVac,ve,floor:e.solid?1:LAND_FLOOR,m0,prop:m0*(1-Math.exp(-(LAND_GATE_DV+spare)/ve)),delay:ctx.m.crew>0?0:LAND_EARTH_DELAY,crew:ctx.m.crew||0,engine:e.name};
  const own_=own&&landerOf(ctx.m,spec.descent?spec[ctx.m.crew?'lander':'robot']||null:undefined); if(own_){ env.build=Object.assign(landerFacts(own_,m0-env.prop),{design:landerCopy(own_)}); } return env; // OV-B1: what was built is what flies, sound or not
}
function landingStart(env){ return {n:0,i:0,x:-1150,y:1000,z:0,vx:40,vy:-30,vz:0,tilt:0,want:0,roll:0,wantR:0,thr:0,prop:env.prop,auto:'plain',done:null}; }
const landMass=(env,s)=>env.m0-env.prop+s.prop;
const landHover=(env,s)=>landMass(env,s)*MOON_G/env.thrust; // the throttle that holds it still
const landSeconds=(env,s)=>s.prop*env.ve/(landMass(env,s)*MOON_G); // how long it could hover
const landCanAbort=s=>!s.done&&(s.vy>=0||s.y>s.vy*s.vy/6+5);
/* Which way the lander's top points: ahead, up, right. It leans both ways at once. */
function landUp(s){ const f=Math.tan(s.tilt*Math.PI/180), q=Math.tan((s.roll||0)*Math.PI/180), c=1/Math.sqrt(1+f*f+q*q); return [f*c,c,q*c]; }
const landLean=s=>Math.acos(Math.min(1,landUp(s)[1]))*180/Math.PI;
/* The autopilot: slow to a walk over the site, then sink. It gives the same two orders a pilot does. */
function landingAutopilot(env,s){
  const y=s.y+(env.build&&env.build.blind||0); // without a radar it believes a wrong height
  const site=landPlace(env.place)[s.auto], dx=site.x-s.x, dz=site.z-s.z, d=Math.hypot(dx,dz), near=d<12&&Math.hypot(s.vx,s.vz)<.6||y<6, go=Math.min(40,Math.sqrt(2*.5*d),d*.1)/Math.max(d,1e-9), room=near?y:Math.max(0,y-25);
  const vy=near||y>25?-Math.min(30,(near?1:0)+Math.sqrt(2*.45*room),(near?1:0)+room*.25):.5, k=d<60?.4:.7;
  const ax=clampA((dx*go-s.vx)*k,-1.8,1.8), az=clampA((dz*go-s.vz)*k,-1.8,1.8), ay=Math.max(.3,MOON_G+(vy-s.vy)*1.1), lim=y<8?5:d<60?15:40, lean=a=>clampA(Math.atan2(a,ay)*180/Math.PI,-lim,lim);
  s.want=lean(ax); s.wantR=lean(az); const thr=ay/Math.max(.5,landUp(s)[1])*landMass(env,s)/env.thrust;
  s.thr=thr>=env.floor?Math.min(1,thr):s.vy<vy?env.floor:0;
}
/* One step. Commands are [step, throttle %, lean forward, lean right], [step,'auto',site] or [step,'abort']; each arrives after the signal delay. */
function landingStep(env,s,cmds){
  if(s.done) return s; const late=Math.round((env.delay||0)/LAND_DT);
  while(s.i<cmds.length&&cmds[s.i][0]+(cmds[s.i][1]==='auto'?0:late)<=s.n){ const c=cmds[s.i++]; if(c[1]==='auto') s.auto=c[2]; else if(c[1]==='abort'){ if(landCanAbort(s)){ s.done={grade:'abort',t:s.n*LAND_DT,x:s.x}; return s; } } else { s.auto=null; s.thr=c[1]/100; s.want=c[2]; s.wantR=c[3]||0; } }
  if(s.auto) landingAutopilot(env,s);
  const own=env.build; for(const [k,w,i] of [['tilt','want',0],['roll','wantR',1]]){ const turn=(own?own.turn[i]:LAND_TILT_RATE)*LAND_DT; s[k]+=clampA(clampA(s[w],-LAND_TILT_MAX,LAND_TILT_MAX)-s[k],-turn,turn); }
  let thr=s.thr>0?clampA(s.thr,env.floor,1):0, burn=env.thrust*thr/env.ve*LAND_DT; if(burn>s.prop){ thr*=burn>0?s.prop/burn:0; burn=s.prop; } s.firing=thr;
  const a=env.thrust*thr/landMass(env,s), [fx,up,fz]=landUp(own?{tilt:s.tilt+own.bias[0],roll:(s.roll||0)+own.bias[1]}:s); s.prop-=burn; // lopsided weight tilts the push
  s.vx+=a*fx*LAND_DT; s.vy+=(a*up-MOON_G)*LAND_DT; s.vz+=a*fz*LAND_DT; s.x+=s.vx*LAND_DT; s.z+=s.vz*LAND_DT; s.y+=s.vy*LAND_DT; s.n++;
  if(s.y<=0){ s.y=0; const v=Math.max(0,-s.vy), h=Math.hypot(s.vx,s.vz), tilt=landLean(s), zone=landZone(s.x,s.z,env.place); let grade=v<=3&&h<=1.5&&tilt<=8?'soft':v<=6&&h<=3&&tilt<=18?'hard':'crash'; if(grade==='soft'&&zone==='rocks') grade='hard'; const t=own&&landerTouch(own,env.place||'tranquility',zone,v,h,tilt); if(t) grade=t.grade;
    s.done={grade,zone,place:env.place||'tranquility',v,h,tilt,x:s.x,z:s.z,t:s.n*LAND_DT,left:landSeconds(env,s),byHand:!s.auto,dry:s.prop<=1e-9}; if(t) Object.assign(s.done,{why:t.why,work:t.work,own:t.own,flag:t.flag}); if(own&&own.robot) s.done.robot=true; }
  return s;
}
/* Fly a list of commands: to touchdown, or as far as step `to`. */
function landingFly(env,cmds,to){ const s=landingStart(env), end=to==null?20000:to; while(!s.done&&s.n<end) landingStep(env,s,cmds); if(to==null&&!s.done) s.done={grade:'crash',zone:'rocks',v:0,h:0,tilt:0,x:s.x,t:s.n*LAND_DT,left:0,byHand:!s.auto,dry:true}; return s; }

/* --- what a landing means for the flight --- */
function landingText(d){
  if(!d) return ''; if(d.grade==='abort') return `The landing was called off ${Math.round(d.t)} s into the last descent. ${d.robot?'The lander climbed back to orbit with nothing to bring home':'The crew climbed back to orbit and came home'}.`;
  const who=d.byHand?d.robot?'by radio':'by hand':'on the autopilot', P=landPlace(d.place), where=(d.zone==='rocks'?'among the rocks':d.zone==='rim'?'on the '+P.prize:'on the plain')+', '+P.name, speed=`${d.v.toFixed(1)} m/s down, ${d.h.toFixed(1)} m/s across`;
  if(d.grade==='soft') return `Landed ${who} ${where}: ${speed}, with ${Math.round(d.left)} s of hover left.${(d.own||[]).map(t=>' '+t).join('')}`;
  const why=d.why?d.why:d.dry?'the propellant ran out':d.zone==='rocks'&&d.v<=3&&d.h<=1.5&&d.tilt<=8?'the ground was rough':d.v>3?'it came down too fast':d.h>1.5?'it was still moving sideways':'it was tilted too far';
  return d.grade==='hard'?`A hard landing ${who} ${where}: ${why} (${speed}). ${d.robot?'It still lifted off again':'The crew got home'}, but the work on the surface was cut short.${(d.own||[]).map(t=>' '+t).join('')}`:`The lander crashed ${where}, flown ${who}: ${why} (${speed}).`;
}
function landingOps(prior,d){
  const o=Object.assign({},prior||{}), text=landingText(d); let pay=o.payoutMult==null?1:o.payoutMult; o.landing=Object.assign({},d); o.log=[prior&&prior.log,text].filter(Boolean).join(' ');
  if(d.work!=null&&d.grade!=='crash'&&d.grade!=='abort'){ o.payoutMult=pay=pay*(d.work||1); if(!d.work){ o.story=text; o.outcomeOverride='partial'; } } // OV-B1: what the lander could do down there
  if(d.flag) o.repDelta=(o.repDelta||0)+d.flag;
  if(d.grade==='soft'){ if(d.zone==='rim'){ o.payoutMult=pay*(1+LAND_BONUS); o.repDelta=(o.repDelta||0)+LAND_REP; } }
  else { o.story=text; o.outcomeOverride=d.grade==='crash'?'loss':'partial'; if(d.grade==='abort') o.payoutMult=pay*LAND_ABORT_PAY; }
  return o;
}
const landingPrefs=()=>state.landing||(state.landing={hand:0,flown:0,rims:{},auto:null});
const landingProven=place=>!!landingPrefs().rims[place||'tranquility']; // landed softly on that spot by hand, so the autopilot may go there
function setLandingAuto(site){ const p=landingPrefs(); p.auto=site==='rim'&&Object.keys(p.rims).length?'rim':site==='plain'?'plain':null; render(); return true; }

/* --- holding the flight, and the record that survives a reload --- */
let _landing=null; // the landing on screen
const landingHolds=()=>!!_landing;
const landingKey=d=>[state.career&&state.career.id||'',d.id,state.launchTxn.hullId||'',absDay()].join('|');
function landingJournal(key){ try{ const j=JSON.parse(localStorage.getItem(LAND_JOURNAL)||'null'); return j&&j.key===key&&Array.isArray(j.cmds)?j:null; }catch(e){ return null; } }
function writeLanding(){ const L=_landing; if(!L||L.practice||!L.data) return; L.data.cmds=L.cmds; L.data.n=L.s.n; try{ localStorage.setItem(LAND_JOURNAL,JSON.stringify({key:L.key,n:L.s.n,cmds:L.cmds})); }catch(e){} }
/* Called once by finalizeLaunch. True: the landing has the flight, and settles it later. */
function holdForLanding(ctx,ops,outcome){
  if(!ctx.m||ctx.m.id!=='luna_landing'&&!landerFlown(ctx.m)||outcome.kind!=='success'||ops.landing||!state.launchTxn) return false;
  const env=landingEnvOf(ctx); if(!env) return false; const p=landingPrefs(); env.place=ctx.moon&&ctx.moon.place||landingPlaceNow();
  if(p.auto){ settleLanding(ctx,ops,landingFly(env,[[0,'auto',p.auto==='rim'&&landingProven(env.place)?'rim':'plain']]).done,null); return true; }
  const d=ensureLaunchTransactionDecision('landing',ctx,{env,ops:plainRecord(ops),started:false,cmds:[],n:0},['fly','auto','rim']); if(!d) return false;
  if(!animEnabled||ctx.moon) openLanding(ctx,d);
  else openFlightForDecision(ctx,{holdAt:'cislunar-start',buildPanel:()=>({title:'THE MOON',color:themeColor('readout'),lines:['Three days out, the lander has left orbit. The last kilometre is yours or the autopilot\'s.'],buttons:[{label:'Go to the landing',action:()=>openLanding(ctx,d)}]})}); // the launch plays first
  return true;
}
function openLanding(ctx,d){
  const data=d.data, key=landingKey(d), j=landingJournal(key), saved=j&&j.n>=(data.n||0)?j:data;
  _landing={ctx,decision:d,data,env:data.env,ops:data.ops||{},key,cmds:(saved.cmds||[]).slice(),s:null,practice:false,run:false,hand:false,lever:0,out:0,held:{},tap:{}};
  if(data.started||j){ data.started=true; _landing.s=landingFly(data.env,_landing.cmds,saved.n||0); _landing.resumed=true; if(!_landing.s.done&&!(saved.n>0)){ _landing.cmds=[[0,'auto','plain']]; } writeLanding(); showLanding(); }
  else { _landing.s=landingStart(data.env); showLanding(); }
}
function settleLanding(ctx,ops,done,how){
  const p=landingPrefs(), d=state.launchTxn&&state.launchTxn.decision; if(how&&d&&d.kind==='landing'){ const r=selectLaunchDecision('landing',how,state.launchTxn.id,d.revision); if(!r.ok||r.replay) return false; }
  if(done.byHand&&done.grade==='soft'){ p.hand++; if(done.zone==='rim') p.rims[done.place]=true; } p.flown=(p.flown||0)+1;
  _landing=null; closeLandView(); hideModal(); finalizeLaunch(ctx,Object.assign(landingOps(ops,done),how?{landingSeen:true}:null)); return true;
}
/* The buttons */
function landingAuto(site){ const L=_landing; if(!L||L.data.started||L.practice||site==='rim'&&!landingProven(L.env.place)) return false; return settleLanding(L.ctx,L.ops,landingFly(L.env,[[0,'auto',site]]).done,site==='rim'?'rim':'auto'); }
function landingAlways(){ const L=_landing; if(!L||L.data.started||L.practice) return false; const go=landingProven(L.env.place)?'rim':'plain'; landingPrefs().auto=go; return landingAuto(go); }
function landingBegin(practice){
  const L=_landing; if(!L||!practice&&L.data.started) return false; L.practice=!!practice; L.cmds=[]; L.s=landingStart(L.env); L.resumed=false; L.run=true; L.hand=false; landingLetGo();
  if(!practice){ L.data.started=true; writeLanding(); checkpointLaunchSave(); } showLanding(); landingLoop(); return true;
}
function landingBack(){ const L=_landing; if(!L||!L.practice) return false; if(L.shop){ L.run=false; _landing=null; closeLandView(); hideModal(); return showLanderShop(); } L.practice=false; L.run=false; L.cmds=[]; L.s=landingStart(L.env); showLanding(); return true; }
function landingPause(){ const L=_landing; if(!L||L.s.done) return false; L.run=!L.run; L.resumed=false; landingLetGo(); showLanding(); if(L.run) landingLoop(); return true; }
function landingFinish(){ const L=_landing; if(!L||L.practice||!L.s.done) return false; return settleLanding(L.ctx,L.ops,L.s.done,'fly'); }
/* An order from the pilot, kept before it is flown */
function landingCommand(c){
  const L=_landing; if(!L||L.s.done||!L.run) return false; const n=L.s.n, last=L.cmds[L.cmds.length-1], cmd=[n,...c]; if(last&&last[0]===n&&L.s.i<L.cmds.length) L.cmds[L.cmds.length-1]=cmd; else L.cmds.push(cmd); writeLanding(); return true;
}
function landingOrder(){ const L=_landing, s=L.s; for(let i=L.cmds.length-1;i>=0;i--){ const c=L.cmds[i]; if(c[1]==='abort') continue; if(c[1]==='auto') break; return {thr:c[1],tilt:c[2],roll:c[3]||0}; } return {thr:Math.round(s.thr*100),tilt:Math.round(s.want),roll:Math.round(s.wantR)}; }
/* The pilot's hands. Keys are held, not counted: lean while a side key is down and level when it is let go, a throttle lever that
   stays where it is left, and full thrust while Shift is down. The engine follows at its own pace. All of it ends up as ordinary orders. */
const LAND_LEAN=35, LAND_LEVER=35, LAND_SPOOL=120; // degrees; per cent a second for the lever and for the engine
const LAND_HOLDS={ahead:1,back:1,left:1,right:1,up:1,down:1,boost:1};
function landingTake(L){ if(L.hand) return; const o=landingOrder(), low=Math.round(L.env.floor*100); L.hand=true; L.lever=L.out=o.thr>0||!L.s.auto?o.thr:Math.max(low,Math.min(100,Math.round(landHover(L.env,L.s)*100))); }
function landingHold(key,down){ const L=_landing; if(!L||!LAND_HOLDS[key]) return false; if(!down){ L.held[key]=false; return true; } if(!L.run||L.s.done) return false; landingTake(L); L.held[key]=true; L.tap[key]=true; return true; }
function landingLetGo(){ if(_landing){ _landing.held={}; _landing.tap={}; } }
const landDeep=()=>typeof landView!=='undefined'&&!!landView;
/* Side view only: hold the line of whichever site is ahead */
function landKeepLine(s){ const P=landPlace(_landing&&_landing.env.place), z=s.x>P.plain.to+70?P.rim.z:P.plain.z, v=clampA((z-s.z)*.12,-8,8), lim=s.y<8?4:20; return Math.round(clampA(Math.atan2(clampA((v-s.vz)*.5,-1,1),MOON_G)*180/Math.PI,-lim,lim)); }
/* Before each step: turn what is held into this step's order */
function landingPilot(L){
  if(!L.hand){ if(L.s.auto||L.s.i<L.cmds.length) return; landingTake(L); } const on=k=>L.held[k]||L.tap[k], low=L.env.floor*100, ease=(v,to,rate)=>v+clampA(to-v,-rate*LAND_DT,rate*LAND_DT);
  if(on('up')) L.lever=Math.min(100,Math.max(low,L.lever+LAND_LEVER*LAND_DT)); else if(on('down')&&L.lever>0) L.lever=Math.max(low,L.lever-LAND_LEVER*LAND_DT);
  const to=on('boost')?100:L.lever; L.out=ease(L.out,to,LAND_SPOOL); if(L.out<low) L.out=to>0?low:0;
  const way=(a,b)=>(on(a)?1:0)-(on(b)?1:0); let f=way('ahead','back'), r=way('right','left');
  if(!landDeep()){ f=r; r=0; } // the side view has no left and right, so the keys mean back and ahead and the lander minds the rest itself
  const both=f&&r?.75:1, tilt=Math.round(f*LAND_LEAN*both), roll=landDeep()?Math.round(r*LAND_LEAN*both):landKeepLine(L.s), thr=Math.round(L.out), o=landingOrder(); L.tap={}; if(o.thr!==thr||o.tilt!==tilt||o.roll!==roll||L.s.auto) landingCommand([thr,tilt,roll]);
}
function landingInput(key){
  const L=_landing; if(!L||!L.run||L.s.done) return false; const low=Math.round(L.env.floor*100);
  if(key==='hover'){ landingTake(L); L.lever=Math.max(low,Math.min(100,Math.round(landHover(L.env,L.s)*100))); return true; }
  if(key==='cut'){ landingTake(L); L.lever=L.out=0; return true; }
  if(key==='auto'){ L.hand=false; landingLetGo(); return landingCommand(['auto','plain']); }
  return key==='abort'&&landCanAbort(L.s)&&landingCommand(['abort']);
}
const LAND_KEYS={ArrowLeft:'left',ArrowRight:'right',a:'left',d:'right',e:'up',q:'down',Shift:'boost',' ':'boost',h:'hover',x:'cut'};
const landKey=k=>/^(w|ArrowUp)$/.test(k)?(landDeep()?'ahead':'up'):/^(s|ArrowDown)$/.test(k)?(landDeep()?'back':'down'):LAND_KEYS[k];
try{ const keyOf=e=>e.key&&e.key.length===1?e.key.toLowerCase():e.key, eat=e=>{ e.preventDefault(); e.stopImmediatePropagation(); };
  document.addEventListener('keydown',e=>{ const L=_landing; if(!L||e.ctrlKey||e.metaKey||e.altKey) return; const k=keyOf(e), a=landKey(k);
    if(k==='Escape'){ eat(e); if(L.run) landingPause(); return; } if(k==='p'&&L.s&&(L.practice||L.data.started)){ eat(e); if(!e.repeat) landingPause(); return; }
    if(k==='v'&&landDeep()){ eat(e); if(!e.repeat) landSwitch(); return; }
    if(a&&L.run){ eat(e); if(e.repeat) return; if(LAND_HOLDS[a]) landingHold(a,true); else landingInput(a); } else if(k===' '&&e.repeat) eat(e); },true); // still holding thrust at touchdown must not press Continue
  document.addEventListener('keyup',e=>{ const L=_landing; if(!L) return; const k=keyOf(e), a=landKey(k); if(a&&LAND_HOLDS[a]){ landingHold(a,false); if(L.run) eat(e); } },true);
  document.addEventListener('wheel',e=>{ const L=_landing; if(!L||!L.run||!landDeep()||L.s.done) return; landingTake(L); L.lever=clampA(L.lever-Math.sign(e.deltaY)*3,Math.round(L.env.floor*100),100); },{passive:true});
  window.addEventListener('blur',()=>{ landingLetGo(); if(_landing&&_landing.run) landingPause(); });
  for(const t of ['pointerup','pointercancel']) document.addEventListener(t,landingLetGo,true); }catch(e){}
function landingLoop(){
  const L=_landing; if(!L||L.looping) return; L.looping=true; let prev=null, owed=0, kept=L.s.n;
  const tick=now=>{ if(_landing!==L||!L.run){ L.looping=false; return; } if(prev!=null) owed+=Math.min(.25,(now-prev)/1000); prev=now;
    while(owed>=LAND_DT&&!L.s.done){ landingPilot(L); L.was={x:L.s.x,y:L.s.y,z:L.s.z,tilt:L.s.tilt,roll:L.s.roll}; landingStep(L.env,L.s,L.cmds); owed-=LAND_DT; }
    if(L.s.done||L.s.n-kept>=10){ kept=L.s.n; writeLanding(); } if(L.s.done){ L.run=false; L.looping=false; showLanding(); return; } landingPaint(owed/LAND_DT); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

/* --- the screen --- */
function showLanding(){
  const L=_landing; if(!L) return; const p=landingPrefs(), s=L.s, m=L.ctx.m, asking=!L.practice&&!L.data.started, bonus=`${Math.round(LAND_BONUS*100)}% more pay and ${LAND_REP} reputation`;
  try{ const o=$('animOverlay'); if(o&&animState) o.classList.add('hidden'); }catch(e){}
  if(landViewReady()){ showLandingDeep(asking,bonus); return; }
  if(asking){ activeModal=null; showModal(`<div class="mission-tag">${esc(m.name)}</div><h2>${landPlace(L.env.place).name}</h2>
    <p>The lander is 1,000 m up with ${Math.round(landSeconds(L.env,s))} s of hover aboard. The plain below is safe. The ${landPlace(L.env.place).prize}, ${landPlace(L.env.place).rim.x-landPlace(L.env.place).plain.x} m farther on, is worth ${bonus}, but there are rocks on both sides of it.</p>
    <p class="muted">${L.env.crew?'Flying by hand risks the crew.':'Your orders take 2.6 s to reach it.'} The autopilot flies the same lander and will take over whenever you ask.</p>
    <div class="land-ask"><button class="btn launch" type="button" data-first onclick="landingBegin(false)">Fly it by hand</button><button class="btn" type="button" onclick="landingBegin(true)">Practise first. Nothing counts</button>
    <button class="btn" type="button" onclick="landingAuto('plain')">Autopilot, to the plain</button>${landingProven(L.env.place)?`<button class="btn" type="button" onclick="landingAuto('rim')">Autopilot, to the ${landPlace(L.env.place).prize}</button>`:`<p class="muted">Land on the ${landPlace(L.env.place).prize} by hand once and the autopilot can do it for you.</p>`}
    <button class="btn ghost" type="button" onclick="landingAlways()">Always use the autopilot</button></div>`); return; }
  const b=(k,label,tip)=>`<button class="btn" type="button" title="${tip}" onclick="landingInput('${k}')">${label}</button>`, d=s.done, hold=(k,label,tip)=>`<button class="btn" type="button" title="Hold. ${tip}" onpointerdown="landingHold('${k}',true)">${label}</button>`;
  const foot=d?`<div class="land-result"><b>${d.grade==='soft'?'Down safely':d.grade==='hard'?'Down hard':d.grade==='abort'?'Called off':'Crashed'}</b><p>${landingText(d)}${d.grade==='soft'&&d.zone==='rim'?` That earns ${bonus}.`:''}</p>${L.practice?`<button class="btn launch" type="button" data-first onclick="landingBegin(true)">Practise again</button> <button class="btn" type="button" onclick="landingBack()">Back to the real one</button>`:`<button class="btn launch" type="button" data-first onclick="landingFinish()">Continue</button>`}</div>`
    :`<div class="land-keys">${hold('left','◀ Lean','A. Let go to level')}${hold('right','Lean ▶','D. Let go to level')}${hold('up','▲ Throttle','W')}${hold('down','▼ Throttle','S')}${hold('boost','Full thrust','Shift or Space')}${b('hover','Hover','H')}${b('cut','Cut','X')}</div>
      <div class="land-keys"><button class="btn ${L.run?'':'launch'}" type="button" ${L.run?'':'data-first'} onclick="landingPause()">${L.run?'Pause':L.resumed?'Carry on':'Resume'}</button>${b('auto','Autopilot','Hands the landing over, to the plain')}<button class="btn" type="button" id="landAbort" title="Climb back to orbit. ${Math.round(LAND_ABORT_PAY*100)}% of the pay for a partial flight" onclick="landingInput('abort')">Abort to orbit</button>${L.practice?'<button class="btn ghost" type="button" onclick="landingBack()">Stop practising</button>':''}</div>
      <p class="muted">${L.resumed?'You were in the middle of this landing. It carries on from there.':'The autopilot flies until you touch a control. Hold A or D to lean, and let go to level. W and S move the throttle, which stays where you leave it. Hold Shift or Space for full thrust. H sets hover thrust, X cuts the engine, P pauses.'}${L.env.delay?` Every order takes ${L.env.delay} s to reach the lander.`:''}</p>`;
  activeModal=null; showModal(`<div class="land" data-landing><h2>${L.practice?'Practice landing':esc(m.name)}</h2><canvas id="landCanvas" width="920" height="400" role="img" aria-label="The lander over the Moon"></canvas><div class="land-hud" id="landHud"></div>${foot}</div>`,true);
  landingPaint(); try{ const f=document.querySelector('#modalBody [data-first]'); if(f) f.focus({preventScroll:true}); }catch(e){}
}
function landingHudHTML(env,s,o){
  const cell=(k,v,ok)=>`<div><span>${k}</span><b${ok==null?'':` style="color:var(${ok?'--ok':'--warn'})"`}>${v}</b></div>`, low=s.y<150, hover=landHover(env,s)*100;
  return cell('Altitude',s.y<100?s.y.toFixed(1)+' m':Math.round(s.y)+' m')+cell(s.vy>.05?'Ascent rate':'Descent rate',Math.abs(s.vy).toFixed(1)+' m/s',low?-s.vy<=3:null)+cell(`Across ${s.vx>0?'▶':'◀'}`,Math.abs(s.vx).toFixed(1)+' m/s',low?Math.abs(s.vx)<=1.5:null)+cell('Tilt',Math.round(s.tilt)+'°',low?landLean(s)<=8:null)
    +cell('Thrust',`${s.auto?Math.round(s.thr*100):o.thr}%`)+cell('Hover throttle',hover<env.floor*100?`${hover.toFixed(0)}%, below its lowest ${Math.round(env.floor*100)}%`:hover.toFixed(0)+'%')+cell('Hover left',Math.round(landSeconds(env,s))+' s',landSeconds(env,s)>25)+cell('Flown by',s.auto?'autopilot':'you');
}
function landingPaint(part){
  if(landDeep()){ landView.part=part==null?1:part; return; } // the cockpit paints itself
  const L=_landing, cv=$('landCanvas'); if(!L||!cv||!cv.getContext) return; const hud=$('landHud'); if(hud) hud.innerHTML=landingHudHTML(L.env,L.s,landingOrder()); const ab=$('landAbort'); if(ab) ab.disabled=!landCanAbort(L.s);
  const g=cv.getContext('2d'); if(!g) return; let v=L.s; if(part!=null&&L.was&&!v.done){ const mid=k=>L.was[k]+(L.s[k]-L.was[k])*clampA(part,0,1); v=Object.assign({},L.s,{x:mid('x'),y:mid('y'),tilt:mid('tilt')}); } // between two steps, so it moves smoothly
  drawLanding(g,cv.width,cv.height,L.env,v); landingGauge(g,cv.width,L);
}
/* What a pilot would feel: one short warning at a time */
function landingCue(env,s){
  if(s.done||s.auto) return ''; if(landDeep()) return landCueDeep(env,s); const up=env.thrust/landMass(env,s)-MOON_G, side=s.vx>0?'left':'right', key=s.vx>0?'A':'D', P=landPlace(env.place), site=s.x<P.plain.to?P.plain:P.rim, room=s.vx>0?site.to-50-s.x:s.x-site.from-50;
  if(s.vy<-3&&s.vy*s.vy/(2*Math.max(1,s.y-3))>up*.6) return 'Sinking too fast. Hold Shift.';
  if(Math.abs(s.vx)>1.5&&(s.y<60||s.vx*s.vx/1.4>room)) return `Moving ${s.vx>0?'right':'left'} too fast. Lean ${side} (${key}).`;
  return s.y<25&&Math.abs(s.tilt)>8?'Let go to level out.':'';
}
/* Thrust: the engine now, the lever, and what would hold it still */
function landingGauge(g,W,L){
  const x=W-34, top=30, h=230, at=v=>top+h*(1-clampA(v,0,1)), hover=landHover(L.env,L.s), lever=(L.hand?L.lever:L.s.thr*100)/100, fire=L.s.firing||0; g.fillStyle='rgba(20,26,34,.9)'; g.fillRect(x,top,14,h); g.fillStyle='#ffbe5a'; g.fillRect(x,at(fire),14,h*fire);
  g.fillStyle='#fff'; g.fillRect(x-4,at(lever)-1.5,22,3); g.fillStyle='#7bcff0'; g.fillRect(x-14,at(hover)-1,28,2); g.font='12px sans-serif'; g.textAlign='right'; g.fillText('holds still',x-18,at(hover)+4); g.textAlign='center'; g.fillStyle='#cfd3d6'; g.fillText('THRUST',x-2,top-10);
  const cue=landingCue(L.env,L.s); if(cue){ g.font='bold 16px sans-serif'; g.fillStyle='#ffbe5a'; g.fillText(cue,W/2,28); }
}
const landRock=i=>{ const v=Math.sin(i*127.1)*43758.5453; return v-Math.floor(v); };
function drawLanding(g,W,H,env,s){
  const span=clampA(s.y*1.3+45,60,1350), k=(H-95)/span, ground=H-70, cx=W*.42, X=x=>cx+(x-s.x)*k, Y=y=>ground-y*k;
  g.fillStyle='#05070b'; g.fillRect(0,0,W,H); g.fillStyle='rgba(255,255,255,.6)'; for(let i=0;i<70;i++) g.fillRect(landRock(i)*W,landRock(i+300)*(H-90),1.3,1.3);
  g.fillStyle='#6d6b68'; g.fillRect(0,ground,W,H-ground); g.fillStyle='#575552'; g.fillRect(0,ground+14,W,H-ground-14);
  for(const id of LAND_KINDS){ const q=landPlace(env.place)[id], a=X(q.from), b=X(q.to); if(b<0||a>W) continue; g.fillStyle=id==='rim'?'#e8b04a':'#7fc38a'; g.fillRect(a,ground-2,Math.max(3,b-a),5); g.font='12px sans-serif'; g.textAlign='center'; g.fillText(id==='rim'?landPlace(env.place).prize.toUpperCase():'PLAIN',clampA((a+b)/2,40,W-40),ground+26); }
  const from=Math.floor((s.x-cx/k)/9), to=Math.ceil((s.x+(W-cx)/k)/9); if(to-from<900) for(let i=from;i<=to;i++){ const x=i*9+landRock(i)*7; if([x,x-4,x+4].some(q=>landZone(q,null,env.place)!=='rocks')) continue; const r=Math.max(1.2,(.6+landRock(i+77)*1.9)*k); g.fillStyle=i%2?'#8a8783':'#78756f'; g.beginPath(); g.arc(X(x),ground+r*.2,r,Math.PI,0); g.fill(); }
  /* the lander, 7 m tall, never smaller than can be seen */
  const u=Math.max(k,2.6), px=X(s.x), py=Y(s.y); g.save(); g.translate(px,py); g.rotate(s.tilt*Math.PI/180);
  if(s.done&&s.done.grade==='crash'){ g.rotate(1.1); }
  if(!s.done&&s.firing>0){ g.fillStyle='rgba(255,190,90,.85)'; g.beginPath(); g.moveTo(-.8*u,-1.4*u); g.lineTo(.8*u,-1.4*u); g.lineTo(0,(1+s.firing*9)*u); g.fill(); }
  g.strokeStyle='#cfd3d6'; g.lineWidth=Math.max(1,.25*u); g.beginPath(); for(const q of [-1,1]){ g.moveTo(q*1.8*u,-3*u); g.lineTo(q*3.4*u,0); g.moveTo(q*2.7*u,0); g.lineTo(q*4.1*u,0); } g.stroke();
  g.fillStyle='#c9a24a'; g.fillRect(-2.1*u,-3.6*u,4.2*u,2*u); g.fillStyle='#d8dcdf'; g.beginPath(); g.moveTo(-1.8*u,-3.6*u); g.lineTo(-1.3*u,-6.6*u); g.lineTo(1.3*u,-6.6*u); g.lineTo(1.8*u,-3.6*u); g.fill(); g.fillStyle='#1b2733'; g.fillRect(-.8*u,-5.9*u,1.6*u,1*u); g.restore();
  /* where it is heading, and the whole approach in one strip */
  if(!s.done){ const v=Math.hypot(s.vx,s.vy); if(v>.3){ const n=18+Math.min(60,v*2), ux=s.vx/v, uy=-s.vy/v; g.strokeStyle='#7bcff0'; g.lineWidth=2; g.beginPath(); g.moveTo(px+ux*16,py-3*u+uy*16); g.lineTo(px+ux*n,py-3*u+uy*n); g.stroke(); } }
  const sx=x=>20+(clampA(x,-1200,800)+1200)/2000*(W-40), sy=H-14; g.fillStyle='rgba(5,7,11,.85)'; g.fillRect(0,H-28,W,28); g.fillStyle='#4a4d52'; g.fillRect(20,sy,W-40,3); for(const id of LAND_KINDS){ const q=landPlace(env.place)[id]; g.fillStyle=id==='rim'?'#e8b04a':'#7fc38a'; g.fillRect(sx(q.from),sy-1,sx(q.to)-sx(q.from),5); } g.fillStyle='#fff'; g.beginPath(); g.moveTo(sx(s.x),sy-2); g.lineTo(sx(s.x)-5,sy-11); g.lineTo(sx(s.x)+5,sy-11); g.fill();
}
/* On the Operations page once there is a landing to talk about */
function landingPolicyHTML(){ const p=state.landing; if(!p||!(p.auto||p.hand)) return ''; const b=(v,label)=>`<button class="btn ghost" type="button" role="radio" aria-checked="${(p.auto||null)===v}" onclick="setLandingAuto(${v?`'${v}'`:'null'})" style="flex:1;font-size:12px;${(p.auto||null)===v?'border-color:var(--ignite);color:var(--ignite)':''}">${label}</button>`;
  return `<h3 style="margin-top:12px">Moon landings</h3><div style="display:flex;gap:6px;flex-wrap:wrap" role="radiogroup" aria-label="Who flies Moon landings">${b(null,'Ask me')}${b('plain','Autopilot, to the plain')}${Object.keys(p.rims).length?b('rim','Autopilot, to the bonus spot where proven'):''}</div>`; }
