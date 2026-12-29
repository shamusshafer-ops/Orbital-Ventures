/* ---------- OV-C5.6, OV-W4c-2: the trip planner on the Solar System page ----------
   Plan the trip for the job in hand, or follow a ship that is on one. Everything shown is asked of the rocket you have: a finished one for this job,
   one being built, or the one on the bench. Looking changes nothing; only "Choose this trip" does. */
let _trip={mid:null,d:0,i:null,follow:null,play:null}, _tripYaw=0, _tripTilt=48, _tripRun=0, _tripFill=0;
function tripFlights(){ return (state.activeFlights||[]).filter(f=>f&&f.deferred&&f.trip); }
function tripMissionBase(){ const m=missionById(state.activeMission); return tripKind(m)?m:null; }
/* The rocket this trip is asked of, and the first day it could leave. */
function tripRocket(m){
  const now=absDay(), hull=hangarFor(m)[0], order=!hull&&buildQueueList().find(o=>o.missionId===m.id&&o.kind!=='station-module'), rec=hull||order||null, p=comparePlan(m), prep=p?p.prep:30, build=p?p.buildDays:0, line=order?bayTimeline().ready[order.id]:null;
  return {rec,kind:hull?'hull':order?'order':'bench',name:rec?rocketName(rec.hullId)||rec.name:'the rocket on your bench',ready:(hull?now:order?line||now:now+build)+prep};
}
function tripAsk(rk,read){ return rk.rec&&rk.rec.spec?withOrderSpec(rk.rec,read):whatIf({activeMission:tripMissionBase().id},read); }
/* Can this rocket fly it? `short` names the first burn it cannot make. */
function tripFit(m,t){ const sim=simulateMission(tripMission(m,t)), bad=sim.legs.find(l=>!l.pass); return {ok:!!sim.ok&&!bad,bad:bad||null}; }
function tripShipKey(rk){ return JSON.stringify([rk.rec?rk.rec.id:0,rk.rec?rk.rec.spec:queueSpecSnapshot(),state.eclss,Object.keys(state.research).length,state.depotUse]); }
/* 2: this rocket can go. 1: a good day, for a stronger rocket. 0: no. */
const _tripDays=new Map();
function tripDay(m,rk,key,d){ return tripKeep(_tripDays,m.id+d+key,()=>{ const terms=tripTerms(m), much=TRIP_TO[terms.to].much; if(terms.kind!=='flyby'&&tripLeast(d,terms)>much) return 0; const l=tripChoices(d,terms); if(!l.length||l[0].need>much) return 0;
  const good=tripBest(d,terms); if(tripAsk(rk,()=>tripFit(m,l[0]).ok||good!==l[0]&&tripFit(m,good).ok)) return 2; /* the least fuel can mean the most food */ const near=tripWindows(m,d-120,2).filter(w=>Math.abs(w.abs-d)<=120)[0]; return near&&l[0].need<near.trip.need+500?1:0; },6000); }
function tripStart(){ return tripGrid(absDay()+1); }
function tripView(m){
  const rk=tripRocket(m), terms=tripTerms(m), from=tripStart(), cw=committedTrip(m.id);
  if(_trip.mid!==m.id||_trip.d<from){ _trip={mid:m.id,d:cw?cw.abs:0,i:null,follow:_trip.follow,play:null}; if(!_trip.d||_trip.d<from) _trip.d=((tripWindows(m,Math.max(from,rk.ready),1)[0])||{abs:from}).abs; }
  const list=tripChoices(_trip.d,terms), best=tripBest(_trip.d,terms); let i=_trip.i; if(i===null) i=cw&&cw.abs===_trip.d?list.findIndex(t=>t.days===cw.days):-1; if(i<0||i>=list.length) i=list.indexOf(best);
  const t=list[i]||null, fit=t?tripAsk(rk,()=>tripFit(m,t)):null, soon=t&&!fit.ok?list.find(x=>tripAsk(rk,()=>tripFit(m,x).ok)):null, chosen=!!(cw&&t&&cw.abs===t.abs&&cw.days===t.days);
  const food=t&&m.crew?tripAsk(rk,()=>lifeSupport(tripMission(m,t),state.eclss).consumables):0;
  return {m,rk,terms,from,list,i,t,fit,other:soon||null,chosen,cw,food,late:!!t&&t.abs<rk.ready};
}
const tripYears=d=>d<700?`${Math.round(d/30.4)} months`:`${(d/365.25).toFixed(1)} years`;
function tripVerdict(v){
  const t=v.t; if(!t) return [`No route to ${TRIP_TO[v.terms.to].name} leaves on this day.`,'--bad'];
  if(v.late) return [`${v.rk.kind==='bench'?'A rocket ordered today':esc(v.rk.name)} can’t leave before ${dayToDate(v.rk.ready)}.`,'--bad'];
  if(!v.fit.ok){ const b=v.fit.bad; if(v.other) return ['Too much for this rocket. Move the slider towards less fuel.','--bad']; return [b&&b.by==='lv'?`${v.rk.kind==='bench'?'This rocket':esc(v.rk.name)} can’t lift this ship to orbit.${v.rk.kind==='bench'?' Choose the trip, then design for it.':''}`:`${v.rk.kind==='bench'?'This rocket':esc(v.rk.name)} is not strong enough for this trip.${v.rk.kind==='bench'?' Choose it, then design for it.':''}`,'--bad']; }
  return [v.terms.kind==='oneway'?`There in ${tripYears(t.days)}.`:`Home again in ${tripYears(t.days)}.`,'--ok'];
}
function tripLimit(v){
  const t=v.t, to=TRIP_TO[v.terms.to].name; if(!t) return `The planets. ${to} is out of reach from here on this day.`; if(v.late) return 'Time. The rocket is not ready yet.';
  if(!v.fit.ok){ const b=v.fit.bad; return b?`The ship. “${esc(b.name)}” needs ${fI(b.dv)} m/s and it has ${fI(Math.max(0,b.cap||0))}.`:'The ship.'; }
  if(v.terms.kind==='flyby') return `The path. ${to} swings the ship back towards Earth, so once it leaves there is no way to come home early.`;
  if(v.terms.kind==='oneway') return `The planets. ${to} has to be there when the ship arrives.`;
  const next=v.list[v.i+1], can=next&&tripAsk(v.rk,()=>tripFit(v.m,next).ok); if(t.wait<=60) return `The flight itself. The crew hardly waits at ${to}.`;
  return `The way home. The crew waits ${t.wait} days at ${to} for the planets to line up. ${can?'Your rocket could bring them back sooner, for more fuel.':next?`A stronger ship could leave ${to} sooner.`:'No route brings them home sooner from this launch day.'}`;
}
function tripFactsHTML(v){ const t=v.t, to=TRIP_TO[v.terms.to].name, row=(k,x)=>`<div><dt>${k}</dt><dd>${x}</dd></div>`; if(!t) return '';
  return row('Leave Earth',dayToDate(t.abs))+(v.terms.kind==='flyby'?row('Pass '+to,dayToDate(t.abs+t.out)):row('Reach '+to,dayToDate(t.abs+t.out)))+(t.wait?row('Leave '+to,dayToDate(t.abs+t.out+t.wait)):'')+(t.back?row('Home',dayToDate(t.abs+t.days)):'')
    +row('Burns after orbit',`${fI(t.need)} m/s`)+(v.m.crew?row(`Food, water and air for ${v.m.crew}`,`${v.food.toFixed(1)} t`):''); }
function tripCardHTML(){
  const wide=planOn(), m=tripMissionBase(), F=wide?[]:tripFlights(), follow=F.find(f=>f.id===_trip.follow)||(!m?F[0]:null), pick=F.length&&(m||F.length>1)?`<div class="page-actions trip-tabs" role="group" aria-label="What to show">${m?`<button class="btn" aria-pressed="${!follow}" onclick="tripFollow(null)">Plan ${esc(m.name)}</button>`:''}${F.map(f=>`<button class="btn" aria-pressed="${follow===f}" onclick="tripFollow('${f.id}')">Follow ${esc(f.name)}</button>`).join('')}</div>`:'';
  if(!m&&!follow) return '';
  const map=(planDrawn()?'':'<canvas id="tripMap" class="trip-map" role="img" aria-label="The Sun, Earth, the world it goes to and the ship’s path. Drag to turn it."></canvas>')+'<canvas id="tripBar" role="img" aria-label="Days flying and waiting"></canvas>';
  if(follow) return `${pick}<h3>${esc(follow.name)}</h3><div class="trip-grid"><div>${map}</div><div><p class="cmp-verdict" id="tripV" role="status"></p><dl class="job-facts" id="tripF"></dl></div></div>`;
  return `${pick}<h3>Plan the trip: ${esc(m.name)}</h3><div class="trip-grid"><div>${map}<label class="trip-lab" for="tripDay">Launch day</label><canvas id="tripDays" role="img" aria-label="Which days are open"></canvas><input id="tripDay" type="range" min="0" max="${TRIP_HORIZON}" step="${TRIP_STEP}" oninput="tripSet({d:tripStart()+ +this.value,i:null})">
      <p class="trip-key"><span><i style="background:var(--ok)"></i>this rocket can go</span><span><i style="background:var(--warn)"></i>open, for a stronger rocket</span></p>
      <div id="tripS"><label class="trip-lab" for="tripLen">Days away: <b id="tripN"></b></label><input id="tripLen" type="range" min="0" step="1" oninput="tripSet({i:+this.value})"><p class="trip-ends"><span>Less fuel</span><span>Home sooner</span></p></div></div>
    <div><p class="cmp-verdict" id="tripV" role="status"></p><div class="page-actions" id="tripA"></div><dl class="job-facts" id="tripF"></dl>
      <h4>What limits this trip</h4><p id="tripL"></p><p class="muted" id="tripR"></p></div></div>`;
}
function tripSet(x){ Object.assign(_trip,x,{play:null}); _tripRun++; renderTripCard(); }
function tripFollow(id){ _trip.follow=id; _trip.play=null; _tripRun++; renderTripCard(); }
function tripNear(step){ const w=tripWindows(tripMissionBase(),Math.max(tripStart()-1,step>0?_trip.d+30:0),6).filter(x=>x.abs<=tripStart()+TRIP_HORIZON&&(step>0||x.abs<_trip.d-30)); return (step>0?w[0]:w[w.length-1])||null; }
function tripJump(step){ const to=tripNear(step); if(to) tripSet({d:to.abs,i:null}); }
function tripChoose(){ const m=tripMissionBase(), v=m&&tripView(m); if(v&&v.t) commitTrip(m.id,v.t); }
function tripPlay(){ if(_trip.play!==null){ tripSet({}); return; } const me=++_tripRun, t0=performance.now(); _trip.play=0; const step=t=>{ if(me!==_tripRun) return; _trip.play=Math.min(1,Math.max(0,t-t0)/14000); tripDraw(); if(_trip.play<1&&(planDrawn()||$('tripMap')&&$('tripMap').clientWidth)) requestAnimationFrame(step); else { _trip.play=null; renderTripCard(); } }; renderTripCard(); requestAnimationFrame(step); }
let _tripShown=null;
function renderTripCard(){
  const wide=planOn(), el=$(wide?'wvTrip':'tripCard'); if(wide) setHTML($('tripCard'),''); /* one planner at a time */ if(!el) return; const html=tripCardHTML(); el.classList.toggle('hidden',!html); setHTML(el,html); if(!html){ _tripShown=null; return; }
  const put=(id,h)=>{ const e=$(id); if(e) setHTML(e,h); }, m=tripMissionBase(), F=wide?[]:tripFlights(), f=F.find(x=>x.id===_trip.follow)||(!m?F[0]:null), say=(x)=>{ const e=$('tripV'); if(e){ setHTML(e,x[0]); e.style.borderColor=`var(${x[1]})`; } };
  if(f){ const t=f.trip, to=TRIP_TO[tripTo(t)].name, el2=absDay()-f.launchAbs, s=tripShip(t,el2), row=(k,x)=>`<div><dt>${k}</dt><dd>${x}</dd></div>`, day=n=>dayToDate(f.launchAbs+n); _tripShown={t,el:el2,ok:true,live:true};
    say([s.phase==='out'?`Flying to ${to}, day ${fI(Math.floor(s.day))} of ${t.out}.`:s.phase==='wait'?`At ${to}, day ${fI(Math.floor(s.day))} of ${t.wait}.`:`Flying home, day ${fI(Math.floor(s.day))} of ${t.back}.`,'--ok']);
    put('tripF',row('Left Earth',day(0))+row(t.back&&!t.wait?(el2>=t.out?'Passed ':'Pass ')+to:(el2>=t.out?'Reached ':'Reach ')+to,day(t.out))+(t.wait?row((el2>=t.out+t.wait?'Left ':'Leave ')+to,day(t.out+t.wait)):'')+(t.back?row('Home',day(t.days)):'')+(f.crew?row('Aboard',`${f.crew} crew`):'')); }
  else { const v=tripView(m); _tripShown={t:v.t,el:0,ok:!!(v.t&&v.fit.ok&&!v.late),live:false,v}; say(tripVerdict(v)); put('tripF',tripFactsHTML(v)); put('tripL',tripLimit(v));
    const can=v.t&&!v.late&&(v.fit.ok||v.rk.kind==='bench'), /* a trip can be chosen first and the rocket designed for it */  B=(txt,js,on,main)=>`<button class="btn${main?' primary':''}" onclick="${js}"${on?'':' disabled'}>${txt}</button>`;
    put('tripA',(v.chosen?B('Cancel this trip','cancelWindow()',true):B(v.cw?'Change to this trip':'Choose this trip','tripChoose()',!!can,true))+B(_trip.play!==null?'Stop':'Watch it','tripPlay()',!!v.t)+B('Earlier window','tripJump(-1)',!!tripNear(-1))+B('Later window','tripJump(1)',!!tripNear(1))+(v.t&&!v.fit.ok&&!v.late&&v.rk.kind==='bench'?B('Open Engineering',"setTab('bench')",true):''));
    put('tripR',v.chosen?`Chosen. ${!v.fit.ok?'Engineering now designs for this trip.':v.rk.kind==='bench'?`Order the rocket so that it can leave on ${dayToDate(v.t.abs)}.`:`${esc(v.rk.name)} leaves on ${dayToDate(v.t.abs)}.`}`:v.cw?`Now chosen: leave ${dayToDate(v.cw.abs)}, ${fI(v.cw.days)} days.`:`Asked of ${v.rk.kind==='bench'?v.rk.name:esc(v.rk.name)}.`);
    const L=$('tripLen'); if(L&&v.t){ L.max=v.list.length-1; L.value=v.i; L.disabled=v.list.length<2; } const N=$('tripN'); if(N) N.textContent=v.t?fI(v.t.days):'none'; const S=$('tripS'); if(S) S.classList.toggle('hidden',v.terms.kind==='oneway'&&v.list.length<2); const D=$('tripDay'); if(D){ D.value=_trip.d-v.from; D.setAttribute('aria-valuetext',dayToDate(_trip.d)); } }
  tripDraw(); if(!f) tripDrawDays(m);
}

/* --- drawing --- */
function tripCanvas(id,h){ const c=$(id); if(!c||!c.getContext||!c.clientWidth) return null; const w=c.clientWidth, H=typeof h==='function'?h(w):h, p=window.devicePixelRatio||1; if(c.width!==Math.round(w*p)||c.height!==Math.round(H*p)){ c.width=Math.round(w*p); c.height=Math.round(H*p); c.style.height=H+'px'; } const x=c.getContext('2d'); if(!x) return null; x.setTransform(p,0,0,p,0,0); x.clearRect(0,0,w,H); return {x,w,h:H,c}; }
const TRIP_OUTC='#f5a623', TRIP_BACKC='#5fd0dc', TRIP_WAITC='#a65f41', TRIP_FONT='"Roboto Condensed","Segoe UI",sans-serif';
const _tripRings={};
function tripDraw(){
  const S=_tripShown, g=S&&tripCanvas('tripMap',w=>Math.round(clampA(w*.6,280,540))); if(!g){ if(S) tripDrawBar(S); return; } const {x,w,h,c}=g, t=S.t, to=t?tripTo(t):S.v?S.v.terms.to:'mars', W=TRIP_TO[to], wide=ORBITAL_ELEMENTS[to].a/ORBITAL_ELEMENTS.mars.a, el=S.live?S.el:_trip.play===null?0:_trip.play*(t?t.days:0), now=(t?t.abs:_trip.d)+el;
  if(!c._ov){ c._ov=true; c.addEventListener('pointerdown',e=>c.setPointerCapture(e.pointerId)); c.addEventListener('pointermove',e=>{ if(!e.buttons) return; _tripYaw+=e.movementX*.006; _tripTilt=clampA(_tripTilt-e.movementY*.3,0,86); tripDraw(); }); }
  const rings=_tripRings[to]||(_tripRings[to]=['earth',to].map(id=>Array.from({length:181},(_,i)=>tripBodyAt(id,i/180*planetPeriodDays(id)))));
  const ct=Math.cos(_tripTilt*D2R), sn=Math.sin(_tripTilt*D2R), k=Math.min(w/2/1.95,h/2/(1.7*ct+.16))/wide, cy=Math.cos(_tripYaw), sy=Math.sin(_tripYaw), P=r=>{ const X=r[0]*cy-r[1]*sy, Y=r[0]*sy+r[1]*cy; return [w/2+X*k,h/2+8-(Y*ct+r[2]*sn)*k]; }, s=w<520?.8:1;
  x.fillStyle='#03070d'; x.fillRect(0,0,w,h); for(let i=0;i<200;i++){ const f=v=>v-Math.floor(v); x.fillStyle=`rgba(210,225,240,${(i%5+1)/9})`; x.fillRect(f(Math.sin(i*127.1)*43758.5)*w,f(Math.sin(i*311.7)*24634.6)*h,1.3,1.3); }
  const c0=P([0,0,0]), sun=x.createRadialGradient(c0[0],c0[1],2,c0[0],c0[1],80*s); sun.addColorStop(0,'rgba(255,225,150,.9)'); sun.addColorStop(.18,'rgba(255,190,80,.4)'); sun.addColorStop(1,'rgba(255,170,60,0)'); x.fillStyle=sun; x.fillRect(0,0,w,h); x.fillStyle='#fff3cf'; x.beginPath(); x.arc(c0[0],c0[1],12*s,0,7); x.fill();
  const line=(pts,col,wd,dash)=>{ x.strokeStyle=col; x.lineWidth=wd; x.setLineDash(dash||[]); x.beginPath(); pts.forEach((r,i)=>{ const p=P(r); i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]); }); x.stroke(); x.setLineDash([]); };
  line(rings[0],'rgba(90,160,230,.4)',1.2); line(rings[1],'rgba(226,125,85,.4)',1.2);
  const ball=(r,rad,cols)=>{ const p=P(r), q=Math.hypot(c0[0]-p[0],c0[1]-p[1])||1, G=x.createRadialGradient(p[0]+(c0[0]-p[0])/q*rad*.5,p[1]+(c0[1]-p[1])/q*rad*.5,rad*.1,p[0],p[1],rad); G.addColorStop(0,cols[0]); G.addColorStop(.6,cols[1]); G.addColorStop(1,cols[2]); x.fillStyle=G; x.beginPath(); x.arc(p[0],p[1],rad,0,7); x.fill(); };
  const e=tripBodyAt('earth',now), m=tripBodyAt(to,now), used=[], M1=t&&tripBodyAt(to,t.abs+t.out), M2=t&&t.wait&&tripBodyAt(to,t.abs+t.out+t.wait), E2=t&&t.back&&tripBodyAt('earth',t.abs+t.days), sh=t&&tripShip(t,el);
  const say=(r,txt,col)=>{ const a=P(r), dx=a[0]-c0[0], q=Math.hypot(dx,a[1]-c0[1])||1, tw=x.measureText(txt).width; let bx=clampA(a[0]+dx/q*20-(dx<0?tw:0),6,w-tw-6), by=clampA(a[1]+(a[1]-c0[1])/q*22+5,64,h-8); for(let z=0;z<4;z++) for(const u of used) if(Math.abs(u[1]-by)<18&&bx<u[0]+u[2]+8&&u[0]<bx+tw+8) by=u[1]+(by<u[1]?-19:19); used.push([bx,by,tw]); x.lineWidth=4; x.strokeStyle='#03070d'; x.strokeText(txt,bx,by); x.fillStyle=col; x.fillText(txt,bx,by); };
  if(t){ const T=tripTracks(t), cut=(L,f)=>L.slice(0,Math.max(1,Math.ceil(f*(L.length-1))+1)), bad='rgba(255,122,112,.8)'; line(T.out,S.ok?TRIP_OUTC:bad,2,S.ok?[7,5]:[3,7]); if(T.back) line(T.back,S.ok?TRIP_BACKC:bad,2,S.ok?[7,5]:[3,7]);
    if(el>0){ line(sh.phase==='out'?cut(T.out,sh.f):T.out,TRIP_OUTC,3.5); if(sh.phase==='back') line(cut(T.back,sh.f),TRIP_BACKC,3.5); }
    const spot=(r,col)=>{ const p=P(r); x.strokeStyle=col; x.lineWidth=1.6; x.beginPath(); x.arc(p[0],p[1],12*s,0,7); x.stroke(); }; if(el<t.out) spot(M1,TRIP_OUTC); if(M2&&el<t.out+t.wait) spot(M2,TRIP_BACKC); if(E2&&el<t.days) spot(E2,TRIP_BACKC); }
  ball(e,11*s,['#d8efff','#3f8fdc','#0c2747']); ball(m,9*s,W.ball); x.font=`${Math.round(14*s+1)}px ${TRIP_FONT}`; say(e,'Earth','#a9d4ff'); say(m,W.name,W.ink);
  if(t){ let n=1; if(el<t.out) say(M1,`${n}  ${t.back&&!t.wait?'Pass':'Reach'} ${W.name}`,TRIP_OUTC); n++; if(M2){ if(el<t.out+t.wait) say(M2,`${n}  Leave ${W.name}`,TRIP_BACKC); n++; } if(E2&&el<t.days) say(E2,`${n}  Home`,TRIP_BACKC); }
  if(t&&el>0&&el<t.days){ const p=P(sh.r), n=P(tripShip(t,el+2).r), wt=sh.phase==='wait'; x.save(); x.translate(p[0],p[1]-(wt?16:0)); x.rotate(wt?0:Math.atan2(n[1]-p[1],n[0]-p[0])); x.fillStyle='#fff'; x.strokeStyle='#03070d'; x.lineWidth=2; x.beginPath(); x.moveTo(11,0); x.lineTo(-7,6); x.lineTo(-3,0); x.lineTo(-7,-6); x.closePath(); x.stroke(); x.fill(); x.restore(); }
  x.font=`600 ${Math.round(18*s)}px ${TRIP_FONT}`; x.fillStyle='#e6f1f8'; x.fillText(dayToDate(now),14,26); x.font=`14px ${TRIP_FONT}`; x.fillStyle='#9dbdd0'; x.fillText(S.live?'today':el===0?'the day you leave':sh.phase==='out'?`flying out, day ${Math.floor(sh.day)}`:sh.phase==='wait'?`at ${W.name}, day ${Math.floor(sh.day)} of ${t.wait}`:`flying home, day ${Math.floor(sh.day)}`,14,45); x.textAlign='right'; x.fillText('drag to turn and tilt',w-12,h-10); x.textAlign='left';
  tripDrawBar(S);
}
/* The days flying and waiting. */
function tripDrawBar(S){
  const t=S.t, b=tripCanvas('tripBar',52); if(!b||!t) return; const W=TRIP_TO[tripTo(t)], el=S.live?S.el:_trip.play===null?0:_trip.play*t.days, y=b.x, f=(b.w-4)/Math.max(1100,t.days); let X=2; y.font=`14px ${TRIP_FONT}`; for(const [n,d,col] of [['Out',t.out,TRIP_OUTC],['Wait at '+W.name,t.wait,TRIP_WAITC],['Home',t.back,TRIP_BACKC]]){ if(!d) continue; const W=d*f; y.fillStyle=col; y.fillRect(X,20,W-2,22); let q=`${n} ${d}`; if(y.measureText(q).width>W-10) q=String(d); if(y.measureText(q).width<W-6){ y.fillStyle=col===TRIP_WAITC?'#fff':'#04101a'; y.fillText(q,X+6,36); } X+=W; } y.fillStyle='#9dbdd0'; y.fillText(`The whole trip: ${fI(t.days)} days`,2,13); if(el>0){ y.fillStyle='#fff'; y.fillRect(2+Math.min(el,t.days)*f-1,15,3,32); }
}
/* The open days, worked out a little at a time so the page never waits for them. */
function tripDrawDays(m){
  const g=tripCanvas('tripDays',34); if(!g) return; const rk=tripRocket(m), key=tripShipKey(rk), from=tripStart(), {x,w}=g, X=d=>8+(d-from)/TRIP_HORIZON*(w-16), run=++_tripFill; x.fillStyle='#152a3b'; x.fillRect(8,18,w-16,14); x.font=`12px ${TRIP_FONT}`; x.fillStyle='#9dbdd0'; x.textAlign='center';
  for(let y=dayToYear(from)+1;;y++){ const d=absDayOf(y,0,0); if(d>from+TRIP_HORIZON) break; x.fillRect(X(d),13,1,5); if(X(d)>18&&X(d)<w-18) x.fillText(y,X(d),11); }
  const css=getComputedStyle(document.documentElement), ok=css.getPropertyValue('--ok').trim()||'#58c47a', open=css.getPropertyValue('--warn').trim()||'#e8b341', W=TRIP_STEP/TRIP_HORIZON*(w-16)+.6; let d=from;
  const go=()=>{ if(run!==_tripFill||!$('tripDays')) return; const t0=performance.now(); while(d<=from+TRIP_HORIZON&&performance.now()-t0<14){ const s=d<rk.ready?0:tripDay(m,rk,key,d); if(s){ x.fillStyle=s===2?ok:open; x.fillRect(X(d)-W/2,18,W,14); } d+=TRIP_STEP; } if(d<=from+TRIP_HORIZON) setTimeout(go,0); }; go();
}
function dayToYear(d){ return absDayToParts(d).y; }
if(typeof window!=='undefined'&&window.addEventListener) window.addEventListener('resize',()=>{ if(state&&(state.tab==='map'||planOn())) renderTripCard(); });
