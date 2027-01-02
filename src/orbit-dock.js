/* OV-P4d-2: docking by hand. From alongside to contact, with small jets, in the same physics as the rest of the orbit.
   The craft being met holds its port toward where it came from, so arrivals wait behind it. Places are measured from the middle of that craft: right, up (away from the Earth) and forward (the way it is going), in metres.
   What decides is orbDockJudge(): how fast, how far off the middle and how crooked the two ports meet. No chance in it. */
const DOCK_FAST=.35, DOCK_SLOW=.03, DOCK_OFF=.25, DOCK_SLIP=.1, DOCK_TILT=5, DOCK_BEND=1, DOCK_RING=.9, DOCK_TURN=3, DOCK_FINE=.02; // m/s the latches hold at, too slow to latch, m off the middle, m/s sideways, degrees, m/s that bends a port, m where the rings still touch, degrees a second, m/s² of the fine jets
/* Of each craft: from its middle to its port, how wide it is, and the boxes that can be hit: [least, most] for right, up and forward. */
const DOCK_SIZE={
  capsule:{nose:2.67,wide:1.32,boxes:[[-1.3,1.3,-1.3,1.3,-2.3,2]]}, target:{nose:.92,wide:.75,boxes:[[-.7,.7,-.7,.7,-.65,.75]]},
  pod:{nose:2.14,wide:1.1,boxes:[[-1.07,1.07,-1.07,1.07,-1.8,1.9],[-4.8,-1.3,-.65,.65,.2,.4],[1.3,4.8,-.65,.65,.2,.4]]}, satellite:{nose:1.4,wide:1,boxes:[[-.75,.75,-1,1,-1,1],[-5.5,5.5,-.6,.6,-.1,.1]]},
  station:{nose:4.62,wide:1.7,boxes:[[-1.6,1.6,-1.6,1.6,-4.2,4.4],[-1.2,1.2,1.4,6.4,-1.2,1.2],[-13.8,-4.4,-3.5,3.5,2.5,2.7],[4.4,13.8,-3.5,3.5,2.5,2.7],[-4.5,4.5,-.15,.15,2.45,2.75]]}};
/* Of a kind, or of one craft as it was designed (ship.js). */
const dockSize=x=>x&&x.kind?shipDock(x)||dockSize(x.kind):DOCK_SIZE[x==='tug'?'pod':x]||DOCK_SIZE.target;
const dockAdd=(F,v)=>ocMix(ocMix(ocTimes(F.r,v[0]),F.u,v[1]),F.f,v[2]), dockIn=(F,v)=>[ocDot(v,F.r),ocDot(v,F.u),ocDot(v,F.f)];
function dockFrame(q){ const u=ocUnit(q.p), n=ocUnit(ocCross(q.p,q.v)), f=ocCross(n,u); return {u,f,r:ocCross(f,u),n,w:ocTimes(n,ocLen(ocCross(q.p,q.v))/ocDot(q.p,q.p))}; }
const dockBody=D=>{ const k=Math.PI/180, a=Math.sin(D.yaw*k), b=Math.cos(D.yaw*k), c=Math.sin(D.pitch*k), d=Math.cos(D.pitch*k); return {right:[b,0,-a],up:[-a*c,d,-b*c],nose:[a*d,c,b*d]}; };

/* Coming close without docking, for a space walk: metres between the ports. */
const ORB_CLOSE=9;
function orbCloseWhy(){ const O=_orb, a=orbCraft(), w=orbStands(); return !O||!a||O.watch||!w?'Choose a craft first.':!w.beside?'Come alongside first.':a.crewId&&state.research.orbital_eva?'':'Nobody aboard can go outside.'; }
/* Why it cannot dock with what it is after, or nothing. */
function orbDockWhy(){
  const O=_orb, a=orbCraft(), w=orbStands(); if(!O||!a||O.watch||!w) return 'Choose a craft to dock with first.'; if(a.bent) return 'Its docking port is bent, so it cannot dock. Somebody can straighten it on a space walk.'; if(!w.beside) return 'Come alongside first.';
  if(!w.b.asset){ if(a.kind!=='capsule'&&a.kind!=='pod') return 'Only a capsule or a cargo pod can dock with a station.'; return facilityOpenVisitingBerth(w.b.id.slice(5),`berth:${a.id}`)?'':`${w.b.name} has no free place. A Docking Node adds two.`; }
  if(w.b.asset.bent) return 'The other docking port is bent. Somebody can straighten it on a space walk.'; _orbBeside=true; try{ const c=canPlanOrbitDocking(a.id,w.b.id); return c.ok?'':c.why; } finally{ _orbBeside=false; }
}
/* Begin. `auto`: the autopilot flies it, by the same rules. */
function orbDockBegin(auto,stop){
  const O=_orb, why=stop?orbCloseWhy():orbDockWhy(); if(why){ if(O) O.say=why; return false; } const b=ocThing(O.target), q=ocThingAt(b,O.t), F=dockFrame(q), n=dockIn(F,O.nose), k=180/Math.PI; O.plan=null; O.burn=false; O.speed=0; O.say='';
  O.dock={id:b.id,name:b.name,them:dockSize(b),me:dockSize(orbCraft()),q,yaw:Math.atan2(n[0],n[2])*k,pitch:Math.asin(Math.max(-1,Math.min(1,n[1])))*k,push:[0,0,0],turn:[0,0],align:true,still:false,auto:!!auto,stop:stop||0,fine:false,round:false,said:''}; O.dock.was=orbDockAt(O).gap; return true;
}
/* Where it is: x its middle, v its speed, off how far its port is off the middle line (right, up), gap how far the ports are apart, close how fast that shrinks, slip the speed sideways, tilt how crooked. */
function orbDockAt(O){
  const D=O.dock, F=dockFrame(D.q), rel=ocLess(O.s.p,D.q.p), x=dockIn(F,rel), v=dockIn(F,ocLess(ocLess(O.s.v,D.q.v),ocCross(F.w,rel))), B=dockBody(D), c=ocMix(x,B.nose,D.me.nose); return {F,B,x,v,off:[c[0],c[1]],gap:-D.them.nose-c[2],close:v[2],slip:Math.hypot(v[0],v[1]),wide:Math.hypot(c[0],c[1]),tilt:Math.acos(Math.max(-1,Math.min(1,B.nose[2])))*180/Math.PI};
}
/* Would it hold if the ports met like this? {ok, why, bend}. */
function orbDockJudge(w){
  const n=v=>v.toFixed(2); if(w.close>DOCK_BEND) return {ok:false,bend:true,why:`It hit the port at ${n(w.close)} m/s and bent its own.`}; if(w.close>DOCK_FAST) return {ok:false,why:`Too fast: ${n(w.close)} m/s. The latches hold up to ${DOCK_FAST} m/s, so it bounced off.`}; if(w.wide>DOCK_OFF) return {ok:false,why:`${n(w.wide)} m off the middle. Within ${DOCK_OFF} m the latches catch.`};
  if(w.tilt>DOCK_TILT) return {ok:false,why:`Angular misalignment ${Math.round(w.tilt)}°. Up to ${DOCK_TILT}° holds.`}; if(w.slip>DOCK_SLIP) return {ok:false,why:`Sliding sideways at ${n(w.slip)} m/s. Up to ${DOCK_SLIP} m/s holds.`}; if(w.close<DOCK_SLOW) return {ok:false,why:`Too slow to push the latches in. It takes at least ${DOCK_SLOW} m/s.`}; return {ok:true,why:''};
}
/* What to do next, in a few words. */
function orbDockAdvice(w){
  if(w.gap<-.05) return ['You are past the port. Go wide, back away, and come round behind it.',true]; if(w.close>DOCK_BEND&&w.gap<w.close*w.close*5+4) return ['Far too fast. A hit now would bend your port.',true]; if(w.close>DOCK_FAST&&w.gap<3) return [`Too fast. Under ${DOCK_FAST} m/s holds.`,true];
  if(w.tilt>DOCK_TILT) return ['Turn to face the port.',w.gap<5]; if(w.wide>DOCK_OFF&&w.gap<5) return ['Off the middle. Push toward the dot.',true]; if(w.close<DOCK_SLOW) return [w.close<-.05?'You are drifting away. Push forward.':'Push forward gently.',false]; return [w.gap<5?'Good. Keep it like this.':'Good. Slow down as you come closer.',false];
}
/* The speed the autopilot wants: straight in when it is behind the port, or first out to the side and back when it is not. */
function orbDockWish(w,D){
  const clear=Math.max(...D.them.boxes.map(b=>Math.max(Math.hypot(Math.max(-b[0],b[1]),Math.max(-b[2],b[3])))))+D.me.wide+5; if(w.gap<1.5&&(w.gap<0||w.wide>.6)||w.gap<8&&w.wide>4+w.gap) D.round=true; if(D.round&&w.gap>12) D.round=false;
  if(D.round){ const k=w.wide||1, out=w.wide>.01?[w.off[0]/k,w.off[1]/k]:[0,-1]; if(w.wide<clear&&w.gap<3) return w.gap>-D.them.nose&&w.wide<D.them.wide+D.me.wide+1?[0,0,-.4]:[out[0]*.6,out[1]*.6,0]; return [0,0,-1]; }
  const k=Math.min(.12,.8/Math.max(1,w.wide)), near=w.wide<.12+w.gap*.12&&w.tilt<3; return [-w.off[0]*k,-w.off[1]*k,D.stop?near||w.gap>D.stop+8?clampA((w.gap-D.stop)*.05,-.3,1.5):0:near?Math.max(.12,Math.min(1.5,w.gap*.04)):w.gap<6?-.1:0];
}
function orbDockShift(O,w,x,v){ if(x) O.s.p=ocMix(O.s.p,dockAdd(w.F,x),1); if(v) O.s.v=ocMix(O.s.v,dockAdd(w.F,v),1); O.moved=true; }
function orbDockHit(O,why,bend){ const D=O.dock, a=orbCraft(); D.said=why; if(!bend) return; a.bent=true; D.said=''; O.dock=null; O.say=why+' It cannot dock until somebody straightens it, on a space walk.'; log('bad',`${a.name}: ${why.charAt(0).toLowerCase()+why.slice(1)}`); orbKeep(); }
/* Fly `sec` seconds of it. */
function orbDockFly(sec){
  const O=_orb, a=orbCraft(); let left=sec, n=0;
  while(left>1e-9&&O.dock&&n++<4000){
    const D=O.dock, h=Math.min(left,.05); left-=h; let w=orbDockAt(O); const turn=DOCK_TURN*h, to=x=>Math.abs(x)<=turn?0:x-Math.sign(x)*turn;
    if(D.auto||D.align){ D.yaw=to(D.yaw); D.pitch=to(D.pitch); } else { D.yaw=((D.yaw+D.turn[0]*turn+540)%360)-180; D.pitch=Math.max(-85,Math.min(85,D.pitch+D.turn[1]*turn)); }
    let dv=[0,0,0]; const jet=D.fine?DOCK_FINE:OC_GENTLE; if(D.auto||D.still){ const wish=D.auto?orbDockWish(w,D):[0,0,0]; dv=ocLess(wish,w.v); const L=ocLen(dv), most=OC_GENTLE*h; dv=L<(D.auto?.004:.0005)?[0,0,0]:ocTimes(dv,Math.min(1,most/L)); } else if(D.push.some(Boolean)) dv=ocTimes(ocMix(ocMix(ocTimes(w.B.right,D.push[0]),w.B.up,D.push[1]),w.B.nose,D.push[2]),jet*h);
    const cost=ocLen(dv); D.jet=null; if(cost>0){ if(ocLeft(a)<cost){ D.said='Propellant depleted.'; } else { ocSpend(a,cost); O.spent+=cost; D.jet=dv; orbDockShift(O,w,null,dv); } }
    O.s=ocAt(O.s,h); D.q=ocAt(D.q,h); O.t+=h; w=orbDockAt(O); O.nose=ocUnit(dockAdd(w.F,w.B.nose));
    if(D.was>0&&w.gap<=0&&w.wide<DOCK_RING){ const j=orbDockJudge(w); if(j.ok){ orbDockJoin(O); return; } orbDockShift(O,w,[0,0,w.gap-.02],[0,0,-Math.max(.03,w.close*1.4)]); w=orbDockAt(O); orbDockHit(O,j.why,j.bend); if(!O.dock) return; }
    else { const R=D.me.wide; for(const b of D.them.boxes){ const near=[0,1,2].map(i=>Math.max(b[i*2],Math.min(b[i*2+1],w.x[i]))), d=ocLess(w.x,near), L=ocLen(d); if(L>=R||L<1e-6) continue; const out=ocTimes(d,1/L), into=-ocDot(w.v,out); orbDockShift(O,w,ocTimes(out,R-L+.01),into>0?ocTimes(out,into*1.3):null); w=orbDockAt(O); if(into>.02) orbDockHit(O,`It bumped into ${D.name} at ${into.toFixed(2)} m/s${into>DOCK_BEND?' and bent its docking port':''}.`,into>DOCK_BEND); if(!O.dock) return; } }
    D.was=w.gap; if(D.stop&&D.auto&&Math.abs(w.gap-D.stop)<.6&&w.wide<1&&ocLen(w.v)<.08){ O.dock=null; O.say=`${D.name} is ${Math.round(D.stop)} m away. Now somebody can go outside.`; orbKeep(); return; } if(w.gap>OC_BESIDE||ocLen(w.x)>OC_BESIDE*1.5){ O.dock=null; O.say='You drifted too far away.'; orbKeep(); return; }
  }
}
/* The latches caught. */
function orbDockJoin(O){ const D=O.dock, site=D.id.startsWith('site:'); O.dock=null; if(site) return orbBerth(D.id.slice(5)); const r=orbDock(); if(!r.ok) O.dock=null; return r; }
/* A capsule or pod joins a station: from then on the station keeps it, as it keeps the ones that were launched to it, with what was in its tanks. */
function orbBerth(fid){
  const O=_orb, a=orbCraft(), fs=facilityState(fid), def=facilityById(fid), op=`berth:${a.id}:${absDay()}:${stationOps(fs).dockedVisitors.length}`, berth=facilityOpenVisitingBerth(fid,op), h=hullById(a.hullId); if(!berth||!h){ O.say='The station has no free place.'; return {ok:false,why:O.say}; }
  const port=makeDockInterface(Object.assign({},plainRecord(a.interfaces[0]),{occupiedBy:null})), fit=dockCompatibility(port,berth.interface,{operationId:op}); if(!fit.ok){ O.say='Its port does not fit the station.'; return {ok:false,why:O.say}; } port.occupiedBy=op; berth.interface.occupiedBy=op;
  const v=makeStationDockVisitor({id:`visitor:${op}`,operationId:op,missionId:`orbit:${a.id}`,facilityId:fid,berthId:berth.id,hullId:a.hullId,kind:a.kind,actor:{id:`orbit-asset:${a.id}`,label:a.name,interfaces:[port]},target:{id:`facility:${fid}`,label:def.name,interfaces:[plainRecord(berth.interface)]},services:fit.services,arrivedAbs:absDay(),transfer:{kind:'none',status:'none',services:fit.services,cargo:a.cargo},crewId:a.crewId,kept:{guests:(a.guests||[]).slice(),name:a.name,resources:plainRecord(a.resources),ship:plainRecord(shipOf(a))}});
  stationOps(fs).dockedVisitors.push(v); state.orbitAssets=orbitAssetList().filter(x=>x!==a); h.status='docked'; addHullEvent(h,'docked',v.missionId); state.orbitSec=Math.max(0,Math.min(OC_DAY-1,O.t-absDay()*OC_DAY)); log('ok',`${a.name} docked with ${def.name}.`); O.berth=fid; return {ok:true,visitor:v};
}
/* Where a craft let go by a station floats: 60 m behind it. */
function orbFromStation(fid){ const x=ocThing('site:'+fid); if(!x) return null; const t=ocNow(), q=ocThingAt(x,t), F=dockFrame(q); return {t,p:ocMix(q.p,F.f,-60),v:ocMix(q.v,ocCross(F.w,ocTimes(F.f,-60)),1)}; }

/* --- on the screen --- */
const DOCK_PADS=[['Forward',2,1,'w'],['Back',2,-1,'s'],['Left',0,-1,'a'],['Right',0,1,'d'],['Up',1,1,'r'],['Down',1,-1,'f']], DOCK_TURNS=[['Turn left',0,-1,'ArrowLeft'],['Turn right',0,1,'ArrowRight'],['Turn up',1,1,'ArrowUp'],['Turn down',1,-1,'ArrowDown']], DOCK_KEY={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓'};
function orbDockHTML(){
  const row=(k,id)=>`<div class="shop-row"><span>${k}</span><b id="${id}"></b></div>`, pad=(L,what)=>L.map(([t,i,d,k])=>`<button type="button" class="btn ghost" data-pad="${what}" data-i="${i}" data-d="${d}" title="Hold. Key ${(DOCK_KEY[k]||k).toUpperCase()}">${t}</button>`).join('');
  return `<h3 id="orbDockName"></h3><p id="orbDockTip" class="orb-tip" role="status"></p>${row('Range, port to port','orbDockGap')}${row('Closing rate','orbDockClose')}${row('Lateral offset','orbDockOff')}${row('Angular misalignment','orbDockTilt')}<h3>Jets, hold to push</h3><div class="orb-points">${pad(DOCK_PADS,'push')}</div><div class="orb-row"><button type="button" class="btn ghost" data-pad="still" title="Hold. Key Space">Hold still</button><label><input type="checkbox" id="orbDockFine" onchange="orbDockFine(this.checked)"> Fine jets</label></div><h3>Turning</h3><div class="orb-points">${pad(DOCK_TURNS,'turn')}</div><div class="orb-row">${orbBtn('Face the port','orbDockFace()','id="orbDockFace"')}${orbBtn('','orbDockLook()','id="orbDockLook"')}</div><div class="orb-row">${orbBtn('','orbDockAuto()','id="orbDockAuto"')}${orbBtn('Stop docking','orbDockStop()')}</div>`;
}
function orbDockStart(auto,stop){ const V=orbView; if(!orbDockBegin(auto,stop)){ orbShow(true); return false; } if(V){ V.port=!auto; V.auto=true; if(V.gl) V.big=false; } orbShow(true); return true; }
function orbDockStop(){ const O=_orb; if(!O||!O.dock) return; O.dock=null; O.say='You stopped docking.'; orbKeep(); orbReset(); orbShow(true); }
function orbDockAuto(){ const D=_orb&&_orb.dock; if(!D) return; D.auto=!D.auto; D.push=[0,0,0]; D.round=false; D.align=true; if(!D.auto) _orb.speed=0; if(orbView) orbView.auto=true; orbShow(); }
function orbDockFace(){ const D=_orb&&_orb.dock; if(D){ D.align=true; orbShow(); } }
function orbDockFine(on){ const D=_orb&&_orb.dock; if(D) D.fine=!!on; const e=$('orbDockFine'); if(e) e.checked=!!on; }
function orbDockLook(){ if(orbView){ orbView.port=!orbView.port; orbShow(); } }
/* One jet or turn, held or let go. Any of them takes over from the autopilot. */
function orbDockHand(what,i,d,on){ const D=_orb&&_orb.dock; if(!D||modalOpen()&&on) return; if(on&&D.auto){ D.auto=false; _orb.speed=0; } if(on) D.said=''; if(what==='still') D.still=on; else if(what==='push') D.push[i]=on?d:D.push[i]===d?0:D.push[i]; else { if(on) D.align=false; D.turn[i]=on?d:D.turn[i]===d?0:D.turn[i]; } }
function orbDockLoose(){ const D=_orb&&_orb.dock; if(D){ D.push=[0,0,0]; D.turn=[0,0]; D.still=false; } }
function orbDockKey(k,on){ const c=k.length===1?k.toLowerCase():k; let x; if(c===' ') orbDockHand('still',0,0,on); else if(x=DOCK_PADS.find(p=>p[3]===c)) orbDockHand('push',x[1],x[2],on); else if(x=DOCK_TURNS.find(p=>p[3]===c)) orbDockHand('turn',x[1],x[2],on); else if(!on) return; else if(c==='v') orbDockLook(); else if(c==='g') orbDockFine(!_orb.dock.fine); else if(c==='1'||c==='2') orbSpeed(+c-1); }
function orbDockInput(host){ if(!host||!host.querySelectorAll) return; for(const b of host.querySelectorAll('[data-pad]')){ const go=on=>orbDockHand(b.dataset.pad,+b.dataset.i,+b.dataset.d,on); b.addEventListener('pointerdown',e=>{ e.preventDefault(); go(true); try{ b.setPointerCapture(e.pointerId); }catch(_){} }); for(const k of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(k,()=>go(false)); } }
function orbDockShow(V){
  const O=_orb, D=O.dock, w=orbDockAt(O), tip=D.auto?[D.stop&&!D.round?`Coming to ${D.stop} m from it.`:D.round?'The autopilot is going round to the port.':'The autopilot is flying it in.',false]:orbDockAdvice(w), side=(v,a,b)=>Math.abs(v)<.05?'':`${Math.abs(v).toFixed(v>9.95||v<-9.95?0:1)} m ${v>0?a:b}`, far=[side(w.off[0],'right','left'),side(w.off[1],'high','low')].filter(Boolean).join(', ');
  orbText('orbDockName',`Docking with ${D.name}`); orbText('orbDockTip',D.said||tip[0]); const e=$('orbDockTip'); if(e&&e.classList) e.classList.toggle('bad',!!D.said||tip[1]); orbText('orbDockGap',w.gap<0?'past it':`${w.gap<10?w.gap.toFixed(2):w.gap.toFixed(0)} m`); orbText('orbDockClose',`${(Math.abs(w.close)<.005?0:w.close).toFixed(2)} m/s`); orbText('orbDockOff',far||'on the middle'); orbText('orbDockTilt',w.tilt.toFixed(0)+'°');
  orbText('orbDockAuto',D.auto?'I will fly it':'Dock for me'); orbText('orbDockLook',V.port?'Look from outside':'Look from the port'); const L=$('orbDockLook'); if(L) L.hidden=!V.gl;
}
/* In place of the nav ball: a dot where the port is, and a cross where to turn. Both belong in the middle; the ring is what the latches allow. */
function orbDockGauge(g,S,D,w){
  D=D||_orb.dock; w=w||orbDockAt(_orb); const c=S/2, R=c-6, full=Math.max(.8,Math.min(40,w.gap*.25+.8)), put=(x,y)=>{ const L=Math.hypot(x,y), k=L>1?1/L:1; return [c+x*k*R,c-y*k*R]; }, good=w.wide<=DOCK_OFF&&w.tilt<=DOCK_TILT; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,S,S); g.setLineDash([]); g.beginPath(); g.arc(c,c,R,0,Math.PI*2); g.fillStyle='rgba(5,14,22,.9)'; g.fill(); g.strokeStyle='#5d7f93'; g.lineWidth=2; g.stroke();
  g.beginPath(); g.moveTo(c-R,c); g.lineTo(c+R,c); g.moveTo(c,c-R); g.lineTo(c,c+R); g.strokeStyle='rgba(140,180,200,.35)'; g.lineWidth=1.5; g.stroke(); g.beginPath(); g.arc(c,c,Math.max(9,DOCK_OFF/full*R),0,Math.PI*2); g.strokeStyle=good?'#8dff9a':'#d7e6ee'; g.lineWidth=2.5; g.stroke();
  const t=put(-D.yaw/20,-D.pitch/20); g.beginPath(); g.moveTo(t[0]-13,t[1]); g.lineTo(t[0]+13,t[1]); g.moveTo(t[0],t[1]-13); g.lineTo(t[0],t[1]+13); g.strokeStyle='#ffb02e'; g.lineWidth=3; g.stroke(); const p=put(-w.off[0]/full,-w.off[1]/full); g.beginPath(); g.arc(p[0],p[1],7,0,Math.PI*2); g.fillStyle=good?'#8dff9a':'#ff9ad5'; g.fill();
}
/* The camera at the docking port, looking out along it. */
function orbDockCam(V){ const O=_orb, w=orbDockAt(O), at=ocTimes(dockAdd(w.F,w.B.nose),O.dock.me.nose+.05), up=orbV(dockAdd(w.F,w.B.up)); V.cam.position.copy(orbV(at)); V.cam.up.copy(up); V.cam.lookAt(orbV(ocMix(at,O.nose,10))); }
