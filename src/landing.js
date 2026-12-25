/* OV-F3: the lunar landing. The flight waits here after the odds are settled and before any money moves.
   The pilot and the autopilot fly the same model in the same fixed step, and a landing is nothing but its list of commands:
   flying that list again gives the same landing, so a reload carries on from where it was and can never undo one. */
const LAND_DT=.05, MOON_G=1.62, LAND_TILT_RATE=10, LAND_TILT_MAX=60, LAND_FLOOR=.1; // seconds, m/s², degrees a second, degrees, lowest steady thrust
const LAND_GATE_DV=260, LAND_EARTH_DELAY=2.6; // m/s kept for the last kilometre; seconds there and back for a lander nobody is aboard
const LAND_SITES={plain:{x:0,from:-150,to:150,label:'the plain'},rim:{x:450,from:420,to:480,label:'the crater rim'}};
const LAND_BONUS=.15, LAND_REP=5, LAND_ABORT_PAY=.35, LAND_JOURNAL='ov_landing';
const landZone=x=>Object.keys(LAND_SITES).find(k=>x>=LAND_SITES[k].from&&x<=LAND_SITES[k].to)||'rocks';

/* The lander as it reaches the last kilometre, from this flight's own legs. Null when there is nothing to fly. */
function landingEnvOf(ctx){
  const legs=ctx&&ctx.sim&&ctx.sim.legs||[], at=legs.findIndex(l=>/^Powered Descent/.test(l.name||'')), leg=legs[at], last=legs[legs.length-1]; if(!leg||!leg.pass) return null;
  const spec=state.launchTxn&&state.launchTxn.spec||{}, own=leg.by!=='transfer', mod=own?spec.descent||state.descent:spec.transfer||state.transfer, e=ENGINES[mod&&mod.eng]; if(!e) return null;
  /* a lander goes down alone; the transfer stage waits in orbit */
  const ve=e.ispVac*G0, start=own?leg.mass-Math.max(0,last.mass-(ctx.sim.crewMass||0)):leg.mass, spare=Math.max(0,(own?leg.cap-leg.dv:last.cap-last.dv)||0); if(!(start>0)) return null;
  const m0=start*Math.exp(-Math.max(0,leg.dv-LAND_GATE_DV)/ve), env={thrust:e.thrustVac,ve,floor:e.solid?1:LAND_FLOOR,m0,prop:m0*(1-Math.exp(-(LAND_GATE_DV+spare)/ve)),delay:ctx.m.crew>0?0:LAND_EARTH_DELAY,crew:ctx.m.crew||0,engine:e.name};
  return landingFly(env,[[0,'auto','plain']]).done.grade==='soft'?env:null;
}
function landingStart(env){ return {n:0,i:0,x:-1150,y:1000,vx:40,vy:-30,tilt:0,want:0,thr:0,prop:env.prop,auto:'plain',done:null}; }
const landMass=(env,s)=>env.m0-env.prop+s.prop;
const landHover=(env,s)=>landMass(env,s)*MOON_G/env.thrust; // the throttle that holds it still
const landSeconds=(env,s)=>s.prop*env.ve/(landMass(env,s)*MOON_G); // how long it could hover
const landCanAbort=s=>!s.done&&(s.vy>=0||s.y>s.vy*s.vy/6+5);
/* The autopilot: slow to a walk over the site, then sink. It gives the same two orders a pilot does. */
function landingAutopilot(env,s){
  const d=LAND_SITES[s.auto].x-s.x, near=Math.abs(d)<12&&Math.abs(s.vx)<.6||s.y<6, vx=Math.sign(d)*Math.min(40,Math.sqrt(2*.5*Math.abs(d)),Math.abs(d)*.1), room=near?s.y:Math.max(0,s.y-25);
  const vy=near||s.y>25?-Math.min(30,(near?1:0)+Math.sqrt(2*.45*room),(near?1:0)+room*.25):.5;
  const ax=clampA((vx-s.vx)*(Math.abs(d)<60?.4:.7),-1.8,1.8), ay=Math.max(.3,MOON_G+(vy-s.vy)*1.1), lim=s.y<8?5:Math.abs(d)<60?15:40;
  s.want=clampA(Math.atan2(ax,ay)*180/Math.PI,-lim,lim); const thr=ay/Math.max(.5,Math.cos(s.tilt*Math.PI/180))*landMass(env,s)/env.thrust;
  s.thr=thr>=env.floor?Math.min(1,thr):s.vy<vy?env.floor:0;
}
/* One step. Commands are [step, throttle %, tilt], [step,'auto',site] or [step,'abort']; each arrives after the signal delay. */
function landingStep(env,s,cmds){
  if(s.done) return s; const late=Math.round((env.delay||0)/LAND_DT);
  while(s.i<cmds.length&&cmds[s.i][0]+(cmds[s.i][1]==='auto'?0:late)<=s.n){ const c=cmds[s.i++]; if(c[1]==='auto') s.auto=c[2]; else if(c[1]==='abort'){ if(landCanAbort(s)){ s.done={grade:'abort',t:s.n*LAND_DT,x:s.x}; return s; } } else { s.auto=null; s.thr=c[1]/100; s.want=c[2]; } }
  if(s.auto) landingAutopilot(env,s);
  const turn=LAND_TILT_RATE*LAND_DT; s.tilt+=clampA(clampA(s.want,-LAND_TILT_MAX,LAND_TILT_MAX)-s.tilt,-turn,turn);
  let thr=s.thr>0?clampA(s.thr,env.floor,1):0, burn=env.thrust*thr/env.ve*LAND_DT; if(burn>s.prop){ thr*=burn>0?s.prop/burn:0; burn=s.prop; } s.firing=thr;
  const a=env.thrust*thr/landMass(env,s), r=s.tilt*Math.PI/180; s.prop-=burn;
  s.vx+=a*Math.sin(r)*LAND_DT; s.vy+=(a*Math.cos(r)-MOON_G)*LAND_DT; s.x+=s.vx*LAND_DT; s.y+=s.vy*LAND_DT; s.n++;
  if(s.y<=0){ s.y=0; const v=Math.max(0,-s.vy), h=Math.abs(s.vx), tilt=Math.abs(s.tilt), zone=landZone(s.x); let grade=v<=3&&h<=1.5&&tilt<=8?'soft':v<=6&&h<=3&&tilt<=18?'hard':'crash'; if(grade==='soft'&&zone==='rocks') grade='hard';
    s.done={grade,zone,v,h,tilt,x:s.x,t:s.n*LAND_DT,left:landSeconds(env,s),byHand:!s.auto,dry:s.prop<=1e-9}; }
  return s;
}
/* Fly a list of commands: to touchdown, or as far as step `to`. */
function landingFly(env,cmds,to){ const s=landingStart(env), end=to==null?20000:to; while(!s.done&&s.n<end) landingStep(env,s,cmds); if(to==null&&!s.done) s.done={grade:'crash',zone:'rocks',v:0,h:0,tilt:0,x:s.x,t:s.n*LAND_DT,left:0,byHand:!s.auto,dry:true}; return s; }

/* --- what a landing means for the flight --- */
function landingText(d){
  if(!d) return ''; if(d.grade==='abort') return `The landing was called off ${Math.round(d.t)} s into the last descent. The crew climbed back to orbit and came home.`;
  const who=d.byHand?'by hand':'on the autopilot', where=d.zone==='rocks'?'among the rocks':d.zone==='rim'?'on the crater rim':'on the plain', speed=`${d.v.toFixed(1)} m/s down, ${d.h.toFixed(1)} m/s across`;
  if(d.grade==='soft') return `Landed ${who} ${where}: ${speed}, with ${Math.round(d.left)} s of hover left.`;
  const why=d.dry?'the tanks ran dry':d.zone==='rocks'&&d.v<=3&&d.h<=1.5&&d.tilt<=8?'the ground was rough':d.v>3?'it came down too fast':d.h>1.5?'it was still moving sideways':'it was tilted too far';
  return d.grade==='hard'?`A hard landing ${who} ${where}: ${why} (${speed}). The crew got home, but the work on the surface was cut short.`:`The lander crashed ${where}, flown ${who}: ${why} (${speed}).`;
}
function landingOps(prior,d){
  const o=Object.assign({},prior||{}), text=landingText(d), pay=o.payoutMult==null?1:o.payoutMult; o.landing=Object.assign({},d); o.log=[prior&&prior.log,text].filter(Boolean).join(' ');
  if(d.grade==='soft'){ if(d.zone==='rim'){ o.payoutMult=pay*(1+LAND_BONUS); o.repDelta=(o.repDelta||0)+LAND_REP; } }
  else { o.story=text; o.outcomeOverride=d.grade==='crash'?'loss':'partial'; if(d.grade==='abort') o.payoutMult=pay*LAND_ABORT_PAY; }
  return o;
}
const landingPrefs=()=>state.landing||(state.landing={hand:0,rim:false,auto:null});
function setLandingAuto(site){ const p=landingPrefs(); p.auto=site==='rim'&&p.rim?'rim':site==='plain'?'plain':null; render(); return true; }

/* --- holding the flight, and the record that survives a reload --- */
let _landing=null; // the landing on screen
const landingHolds=()=>!!_landing;
const landingKey=d=>[state.career&&state.career.id||'',d.id,state.launchTxn.hullId||'',absDay()].join('|');
function landingJournal(key){ try{ const j=JSON.parse(localStorage.getItem(LAND_JOURNAL)||'null'); return j&&j.key===key&&Array.isArray(j.cmds)?j:null; }catch(e){ return null; } }
function writeLanding(){ const L=_landing; if(!L||L.practice||!L.data) return; L.data.cmds=L.cmds; L.data.n=L.s.n; try{ localStorage.setItem(LAND_JOURNAL,JSON.stringify({key:L.key,n:L.s.n,cmds:L.cmds})); }catch(e){} }
/* Called once by finalizeLaunch. True: the landing has the flight, and settles it later. */
function holdForLanding(ctx,ops,outcome){
  if(!ctx.m||ctx.m.id!=='luna_landing'||outcome.kind!=='success'||ops.landing||!state.launchTxn) return false;
  const env=landingEnvOf(ctx); if(!env) return false; const p=landingPrefs();
  if(p.auto){ settleLanding(ctx,ops,landingFly(env,[[0,'auto',p.auto]]).done,null); return true; }
  const d=ensureLaunchTransactionDecision('landing',ctx,{env,ops:plainRecord(ops),started:false,cmds:[],n:0},['fly','auto','rim']); if(!d) return false;
  if(!animEnabled) openLanding(ctx,d);
  else openFlightForDecision(ctx,{holdAt:'cislunar-start',buildPanel:()=>({title:'THE MOON',color:themeColor('readout'),lines:['Three days out, the lander has left orbit. The last kilometre is yours or the autopilot\'s.'],buttons:[{label:'Go to the landing',action:()=>openLanding(ctx,d)}]})}); // the launch plays first
  return true;
}
function openLanding(ctx,d){
  const data=d.data, key=landingKey(d), j=landingJournal(key), saved=j&&j.n>=(data.n||0)?j:data;
  _landing={ctx,decision:d,data,env:data.env,ops:data.ops||{},key,cmds:(saved.cmds||[]).slice(),s:null,practice:false,run:false,held:{}};
  if(data.started||j){ data.started=true; _landing.s=landingFly(data.env,_landing.cmds,saved.n||0); _landing.resumed=true; if(!_landing.s.done&&!(saved.n>0)){ _landing.cmds=[[0,'auto','plain']]; } writeLanding(); showLanding(); }
  else { _landing.s=landingStart(data.env); showLanding(); }
}
function settleLanding(ctx,ops,done,how){
  const p=landingPrefs(), d=state.launchTxn&&state.launchTxn.decision; if(how&&d&&d.kind==='landing'){ const r=selectLaunchDecision('landing',how,state.launchTxn.id,d.revision); if(!r.ok||r.replay) return false; }
  if(done.byHand&&done.grade==='soft'){ p.hand++; if(done.zone==='rim') p.rim=true; }
  _landing=null; hideModal(); finalizeLaunch(ctx,Object.assign(landingOps(ops,done),how?{landingSeen:true}:null)); return true;
}
/* The buttons */
function landingAuto(site){ const L=_landing; if(!L||L.data.started||L.practice||site==='rim'&&!landingPrefs().rim) return false; return settleLanding(L.ctx,L.ops,landingFly(L.env,[[0,'auto',site]]).done,site==='rim'?'rim':'auto'); }
function landingAlways(){ const L=_landing; if(!L||L.data.started||L.practice) return false; landingPrefs().auto=landingPrefs().rim?'rim':'plain'; return landingAuto(landingPrefs().auto); }
function landingBegin(practice){
  const L=_landing; if(!L||!practice&&L.data.started) return false; L.practice=!!practice; L.cmds=[]; L.s=landingStart(L.env); L.resumed=false; L.run=true;
  if(!practice){ L.data.started=true; writeLanding(); checkpointLaunchSave(); } showLanding(); landingLoop(); return true;
}
function landingBack(){ const L=_landing; if(!L||!L.practice) return false; L.practice=false; L.run=false; L.cmds=[]; L.s=landingStart(L.env); showLanding(); return true; }
function landingPause(){ const L=_landing; if(!L||L.s.done) return false; L.run=!L.run; L.resumed=false; showLanding(); if(L.run) landingLoop(); return true; }
function landingFinish(){ const L=_landing; if(!L||L.practice||!L.s.done) return false; return settleLanding(L.ctx,L.ops,L.s.done,'fly'); }
/* An order from the pilot, kept before it is flown */
function landingCommand(c){
  const L=_landing; if(!L||L.s.done||!L.run) return false; const n=L.s.n, last=L.cmds[L.cmds.length-1], cmd=[n,...c]; if(last&&last[0]===n&&L.s.i<L.cmds.length) L.cmds[L.cmds.length-1]=cmd; else L.cmds.push(cmd); writeLanding(); return true;
}
function landingOrder(){ const L=_landing, q=[...L.cmds].reverse().find(c=>c[1]!=='abort'), s=L.s; return q&&q[1]!=='auto'?{thr:q[1],tilt:q[2]}:{thr:Math.round(s.thr*100),tilt:Math.round(s.want)}; }
function landingInput(key){
  const L=_landing; if(!L||!L.run||L.s.done) return false; const o=landingOrder(), low=Math.round(L.env.floor*100);
  if(key==='up') o.thr=o.thr<low?low:Math.min(100,o.thr+1); else if(key==='down') o.thr=o.thr<=low?0:o.thr-1; else if(key==='left') o.tilt=Math.max(-LAND_TILT_MAX,o.tilt-2); else if(key==='right') o.tilt=Math.min(LAND_TILT_MAX,o.tilt+2);
  else if(key==='level') o.tilt=0; else if(key==='hover') o.thr=Math.max(low,Math.min(100,Math.round(landHover(L.env,L.s)*100))); else if(key==='cut') o.thr=0; else if(key==='auto') return landingCommand(['auto','plain']); else if(key==='abort') return landCanAbort(L.s)&&landingCommand(['abort']); else return false;
  return landingCommand([o.thr,o.tilt]);
}
const LAND_KEYS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',l:'level',h:'hover',x:'cut'};
try{ document.addEventListener('keydown',e=>{ if(!_landing||e.ctrlKey||e.metaKey||e.altKey) return; const k=e.key&&e.key.length===1?e.key.toLowerCase():e.key;
  if(k==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); if(_landing.run) landingPause(); return; } if(k==='p'&&_landing.s&&(_landing.practice||_landing.data.started)){ e.preventDefault(); e.stopImmediatePropagation(); landingPause(); return; }
  if(LAND_KEYS[k]&&_landing.run){ e.preventDefault(); e.stopImmediatePropagation(); landingInput(LAND_KEYS[k]); } },true); }catch(e){}
function landingLoop(){
  const L=_landing; if(!L||L.looping) return; L.looping=true; let prev=null, owed=0, kept=L.s.n;
  const tick=now=>{ if(_landing!==L||!L.run){ L.looping=false; return; } if(prev!=null) owed+=Math.min(.25,(now-prev)/1000); prev=now;
    while(owed>=LAND_DT&&!L.s.done){ landingStep(L.env,L.s,L.cmds); owed-=LAND_DT; }
    if(L.s.done||L.s.n-kept>=10){ kept=L.s.n; writeLanding(); } if(L.s.done){ L.run=false; L.looping=false; showLanding(); return; } landingPaint(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

/* --- the screen --- */
function showLanding(){
  const L=_landing; if(!L) return; const p=landingPrefs(), s=L.s, m=L.ctx.m, asking=!L.practice&&!L.data.started, bonus=`${Math.round(LAND_BONUS*100)}% more pay and ${LAND_REP} reputation`;
  try{ const o=$('animOverlay'); if(o&&animState) o.classList.add('hidden'); }catch(e){}
  if(asking){ activeModal=null; showModal(`<div class="mission-tag">${esc(m.name)}</div><h2>The last kilometre</h2>
    <p>The lander is 1,000 m up with ${Math.round(landSeconds(L.env,s))} s of hover aboard. The plain below is safe. The crater rim, ${LAND_SITES.rim.x} m farther on, is worth ${bonus}, but there are rocks on both sides of it.</p>
    <p class="muted">Flying by hand risks the crew. The autopilot flies the same lander and will take over whenever you ask.</p>
    <div class="land-ask"><button class="btn launch" type="button" data-first onclick="landingBegin(false)">Fly it by hand</button><button class="btn" type="button" onclick="landingBegin(true)">Practise first. Nothing counts</button>
    <button class="btn" type="button" onclick="landingAuto('plain')">Autopilot, to the plain</button>${p.rim?`<button class="btn" type="button" onclick="landingAuto('rim')">Autopilot, to the rim</button>`:'<p class="muted">Land on the rim by hand once and the autopilot can do it for you.</p>'}
    <button class="btn ghost" type="button" onclick="landingAlways()">Always use the autopilot</button></div>`); return; }
  const b=(k,label,tip)=>`<button class="btn" type="button" title="${tip}" onclick="landingInput('${k}')">${label}</button>`, d=s.done;
  const foot=d?`<div class="land-result"><b>${d.grade==='soft'?'Down safely':d.grade==='hard'?'Down hard':d.grade==='abort'?'Called off':'Crashed'}</b><p>${landingText(d)}${d.grade==='soft'&&d.zone==='rim'?` That earns ${bonus}.`:''}</p>${L.practice?`<button class="btn launch" type="button" data-first onclick="landingBegin(true)">Practise again</button> <button class="btn" type="button" onclick="landingBack()">Back to the real one</button>`:`<button class="btn launch" type="button" data-first onclick="landingFinish()">Continue</button>`}</div>`
    :`<div class="land-keys">${b('left','◀ Tilt','Left arrow')}${b('right','Tilt ▶','Right arrow')}${b('level','Level','L')}${b('up','▲ Thrust','Up arrow')}${b('down','▼ Thrust','Down arrow')}${b('hover','Hover','H')}${b('cut','Cut','X')}</div>
      <div class="land-keys"><button class="btn ${L.run?'':'launch'}" type="button" ${L.run?'':'data-first'} onclick="landingPause()">${L.run?'Pause':L.resumed?'Carry on':'Resume'}</button>${b('auto','Autopilot','Hands the landing over, to the plain')}<button class="btn" type="button" id="landAbort" title="Climb back to orbit. ${Math.round(LAND_ABORT_PAY*100)}% of the pay for a partial flight" onclick="landingInput('abort')">Abort to orbit</button>${L.practice?'<button class="btn ghost" type="button" onclick="landingBack()">Stop practising</button>':''}</div>
      <p class="muted">${L.resumed?'You were in the middle of this landing. It carries on from there.':'The autopilot flies until you touch a control. Arrows tilt and set thrust, H holds hover thrust, L levels, X cuts the engine, P pauses.'}${L.env.delay?` Every order takes ${L.env.delay} s to reach the lander.`:''}</p>`;
  activeModal=null; showModal(`<div class="land" data-landing><h2>${L.practice?'Practice landing':esc(m.name)}</h2><canvas id="landCanvas" width="920" height="400" role="img" aria-label="The lander over the Moon"></canvas><div class="land-hud" id="landHud"></div>${foot}</div>`,true);
  landingPaint(); try{ const f=document.querySelector('#modalBody [data-first]'); if(f) f.focus({preventScroll:true}); }catch(e){}
}
function landingHudHTML(env,s,o){
  const cell=(k,v,ok)=>`<div><span>${k}</span><b${ok==null?'':` style="color:var(${ok?'--ok':'--warn'})"`}>${v}</b></div>`, low=s.y<150, hover=landHover(env,s)*100;
  return cell('Height',s.y<100?s.y.toFixed(1)+' m':Math.round(s.y)+' m')+cell(s.vy>.05?'Climbing':'Sinking',Math.abs(s.vy).toFixed(1)+' m/s',low?-s.vy<=3:null)+cell(`Across ${s.vx>0?'▶':'◀'}`,Math.abs(s.vx).toFixed(1)+' m/s',low?Math.abs(s.vx)<=1.5:null)+cell('Tilt',Math.round(s.tilt)+'°',low?Math.abs(s.tilt)<=8:null)
    +cell('Thrust',`${s.auto?Math.round(s.thr*100):o.thr}%`)+cell('Hover needs',hover<env.floor*100?`${hover.toFixed(0)}%, below its lowest ${Math.round(env.floor*100)}%`:hover.toFixed(0)+'%')+cell('Hover left',Math.round(landSeconds(env,s))+' s',landSeconds(env,s)>25)+cell('Flown by',s.auto?'autopilot':'you');
}
function landingPaint(){
  const L=_landing, cv=$('landCanvas'); if(!L||!cv||!cv.getContext) return; const hud=$('landHud'); if(hud) hud.innerHTML=landingHudHTML(L.env,L.s,landingOrder()); const ab=$('landAbort'); if(ab) ab.disabled=!landCanAbort(L.s);
  const g=cv.getContext('2d'); if(g) drawLanding(g,cv.width,cv.height,L.env,L.s);
}
const landRock=i=>{ const v=Math.sin(i*127.1)*43758.5453; return v-Math.floor(v); };
function drawLanding(g,W,H,env,s){
  const span=clampA(s.y*1.3+45,60,1350), k=(H-95)/span, ground=H-70, cx=W*.42, X=x=>cx+(x-s.x)*k, Y=y=>ground-y*k;
  g.fillStyle='#05070b'; g.fillRect(0,0,W,H); g.fillStyle='rgba(255,255,255,.6)'; for(let i=0;i<70;i++) g.fillRect(landRock(i)*W,landRock(i+300)*(H-90),1.3,1.3);
  g.fillStyle='#6d6b68'; g.fillRect(0,ground,W,H-ground); g.fillStyle='#575552'; g.fillRect(0,ground+14,W,H-ground-14);
  for(const id of Object.keys(LAND_SITES)){ const q=LAND_SITES[id], a=X(q.from), b=X(q.to); if(b<0||a>W) continue; g.fillStyle=id==='rim'?'#e8b04a':'#7fc38a'; g.fillRect(a,ground-2,Math.max(3,b-a),5); g.font='12px sans-serif'; g.textAlign='center'; g.fillText(id==='rim'?'CRATER RIM':'PLAIN',clampA((a+b)/2,40,W-40),ground+26); }
  const from=Math.floor((s.x-cx/k)/9), to=Math.ceil((s.x+(W-cx)/k)/9); if(to-from<900) for(let i=from;i<=to;i++){ const x=i*9+landRock(i)*7; if(landZone(x)!=='rocks'||landZone(x-4)!=='rocks'||landZone(x+4)!=='rocks') continue; const r=Math.max(1.2,(.6+landRock(i+77)*1.9)*k); g.fillStyle=i%2?'#8a8783':'#78756f'; g.beginPath(); g.arc(X(x),ground+r*.2,r,Math.PI,0); g.fill(); }
  /* the lander, 7 m tall, never smaller than can be seen */
  const u=Math.max(k,2.6), px=X(s.x), py=Y(s.y); g.save(); g.translate(px,py); g.rotate(s.tilt*Math.PI/180);
  if(s.done&&s.done.grade==='crash'){ g.rotate(1.1); }
  if(!s.done&&s.firing>0){ g.fillStyle='rgba(255,190,90,.85)'; g.beginPath(); g.moveTo(-.8*u,-1.4*u); g.lineTo(.8*u,-1.4*u); g.lineTo(0,(1+s.firing*9)*u); g.fill(); }
  g.strokeStyle='#cfd3d6'; g.lineWidth=Math.max(1,.25*u); g.beginPath(); for(const q of [-1,1]){ g.moveTo(q*1.8*u,-3*u); g.lineTo(q*3.4*u,0); g.moveTo(q*2.7*u,0); g.lineTo(q*4.1*u,0); } g.stroke();
  g.fillStyle='#c9a24a'; g.fillRect(-2.1*u,-3.6*u,4.2*u,2*u); g.fillStyle='#d8dcdf'; g.beginPath(); g.moveTo(-1.8*u,-3.6*u); g.lineTo(-1.3*u,-6.6*u); g.lineTo(1.3*u,-6.6*u); g.lineTo(1.8*u,-3.6*u); g.fill(); g.fillStyle='#1b2733'; g.fillRect(-.8*u,-5.9*u,1.6*u,1*u); g.restore();
  /* where it is heading, and the whole approach in one strip */
  if(!s.done){ const v=Math.hypot(s.vx,s.vy); if(v>.3){ const n=18+Math.min(60,v*2), ux=s.vx/v, uy=-s.vy/v; g.strokeStyle='#7bcff0'; g.lineWidth=2; g.beginPath(); g.moveTo(px+ux*16,py-3*u+uy*16); g.lineTo(px+ux*n,py-3*u+uy*n); g.stroke(); } }
  const sx=x=>20+(clampA(x,-1200,800)+1200)/2000*(W-40), sy=H-14; g.fillStyle='rgba(5,7,11,.85)'; g.fillRect(0,H-28,W,28); g.fillStyle='#4a4d52'; g.fillRect(20,sy,W-40,3); for(const id of Object.keys(LAND_SITES)){ const q=LAND_SITES[id]; g.fillStyle=id==='rim'?'#e8b04a':'#7fc38a'; g.fillRect(sx(q.from),sy-1,sx(q.to)-sx(q.from),5); } g.fillStyle='#fff'; g.beginPath(); g.moveTo(sx(s.x),sy-2); g.lineTo(sx(s.x)-5,sy-11); g.lineTo(sx(s.x)+5,sy-11); g.fill();
}
/* On the Operations page once there is a landing to talk about */
function landingPolicyHTML(){ const p=state.landing; if(!p||!(p.auto||p.hand||p.rim)) return ''; const b=(v,label)=>`<button class="btn ghost" type="button" role="radio" aria-checked="${(p.auto||null)===v}" onclick="setLandingAuto(${v?`'${v}'`:'null'})" style="flex:1;font-size:12px;${(p.auto||null)===v?'border-color:var(--ignite);color:var(--ignite)':''}">${label}</button>`;
  return `<h3 style="margin-top:12px">Moon landings</h3><div style="display:flex;gap:6px;flex-wrap:wrap" role="radiogroup" aria-label="Who flies Moon landings">${b(null,'Ask me')}${b('plain','Autopilot, to the plain')}${p.rim?b('rim','Autopilot, to the rim'):''}</div>`; }
