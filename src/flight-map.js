/* The map of a launch: the Earth from the side, in the plane of the flight, true to scale. The ground stays still, so a landing shows where it really is.
   It draws the way flown, the way planned, and where the rocket would go if the engine stopped now. That last line needs only a place and a speed,
   so a rocket flown by hand can use it as it is. After it: watching a rocket that has reached orbit, for as long as you like. */
let flightMapOn=false, flightMapZoom=1, flightMapView=null;

/* The line a body follows from here with no engine and no air: {points:[{a,r}], apo, peri, toApo, toPeri, land}. a is the angle over the ground from the pad.
   at: {a, r, up, along}: speeds over the ground. w: how fast the ground turns under the path. Null when it is standing still or leaving the Earth. */
function flightFreePath(at,w){
  const c=fmConic(at.r,at.up,at.along+w*at.r); if(!c||Math.hypot(at.up,at.along)<5||(at.up<0&&at.r<FM_RE+1)) return null;
  const falls=c.peri<FM_RE, end=falls?c.reach(FM_RE):c.nu0+Math.PI*2, points=[], N=falls?120:240; if(!(end>c.nu0)) return null;
  for(let i=0;i<=N;i++){ const nu=c.nu0+(end-c.nu0)*i/N; points.push({a:at.a+nu-c.nu0-w*c.time(nu),r:c.radius(nu)}); }
  const spot=nu=>{ while(nu<c.nu0) nu+=Math.PI*2; return nu>end+1e-9?null:{a:at.a+nu-c.nu0-w*c.time(nu),km:(c.radius(nu)-FM_RE)/1000,in:c.time(nu)}; };
  return {points,falls,apo:spot(Math.PI),peri:falls?null:spot(0),land:falls?{a:points[N].a,km:points[N].a*FM_RE/1000,in:c.time(end)}:null,lap:c.period};
}
const flightSpinRate=physics=>(physics&&physics.spin!=null?physics.spin:FM_SPIN*FM_RE*Math.cos(28.5*Math.PI/180))/FM_RE;
/* Everything the map shows at this moment, or null when there is no flight to show. */
function flightMapData(snapshot){
  if(!snapshot||!['pad','ascent','suborbital'].includes(snapshot.phase)) return null; const q=cape3dLaunchProfile(snapshot), P=q&&q.trajectory; if(!P) return null;
  const R=FM_RE, pt=p=>({a:p.xKm*1000/R,r:R+p.altitudeKm*1000}), step=Math.max(1,Math.ceil(P.points.length/300)), way=P.points.filter((p,i)=>i%step===0||i===P.points.length-1), now=snapshot.phase==='pad'?0:q.t, w=flightSpinRate(snapshot.vehicle&&snapshot.vehicle.physics);
  const here={a:(q.downrangeKm||0)*1000/R,r:R+(q.altitudeKm||0)*1000,nose:Math.PI/2+(q.pitch||0),path:q.pathUp!=null?q.pathUp:Math.PI/2}, flown=way.filter(p=>p.t<=now).map(pt), coast=snapshot.coastT;
  if(coast>0){ const from=Math.max(0,coast-(P.orbit?orbitConic(P).period:0)); if(from>0) flown.length=0; for(let i=0;i<=160;i++) flown.push(pt(orbitCoastSample(P,from+(coast-from)*i/160))); } flown.push({a:here.a,r:here.r});
  const speed=q.speedMps||0, free=snapshot.phase==='pad'||q.failed?null:flightFreePath({a:here.a,r:here.r,up:speed*Math.sin(here.path),along:speed*Math.cos(here.path)},w);
  return {here,flown,planned:P.planned?P.planned.filter((p,i)=>i%Math.max(1,Math.ceil(P.planned.length/300))===0).map(pt):way.map(pt),free,lost:!!q.failed,burning:snapshot.phase==='ascent'&&coast==null&&q.plume>.02,events:P.stageEvents.filter(e=>e.t<=now).map(e=>Object.assign(pt(e),{kind:e.kind}))};
}
/* Turn, centre and scale that fit the way flown and the way it would go from here, or the whole plan before it leaves the pad. The wheel shows more or less. */
function flightMapFit(d,w,h){
  const all=(d.free?d.free.points:d.planned).concat(d.flown,[{a:0,r:FM_RE}]), as=all.map(p=>p.a), lo=Math.min(...as), hi=Math.max(...as), whole=hi-lo>2.6, turn=whole?0:(lo+hi)/2; let x0=1e12,x1=-1e12,y0=1e12,y1=-1e12;
  for(const p of whole?all.concat([0,1,2,3].map(k=>({a:k*Math.PI/2,r:FM_RE}))):all){ const x=p.r*Math.sin(p.a-turn), y=p.r*Math.cos(p.a-turn); if(x<x0) x0=x; if(x>x1) x1=x; if(y<y0) y0=y; if(y>y1) y1=y; }
  const wide=Math.max(20000,x1-x0), tall=Math.max(12000,y1-y0); return {turn,x:(x0+x1)/2,y:(y0+y1)/2,scale:Math.min(w/wide,h/tall)};
}
function flightMapDraw(g,W,H,d,k,snap){
  const top=142*k, foot=150*k, side=70*k, fit=flightMapFit(d,W-side*2,Math.max(80,H-top-foot)), V=flightMapView, e=.1; flightMapView=!V||snap?fit:{turn:V.turn+(fit.turn-V.turn)*e,x:V.x+(fit.x-V.x)*e,y:V.y+(fit.y-V.y)*e,scale:V.scale*Math.pow(fit.scale/V.scale,e)};
  const v=flightMapView, S=v.scale*flightMapZoom, near=Math.max(0,1-1/flightMapZoom), hx=d.here.r*Math.sin(d.here.a-v.turn), hy=d.here.r*Math.cos(d.here.a-v.turn), cx=v.x+(hx-v.x)*near, cy=v.y+(hy-v.y)*near, mx=W/2, my=top+(H-top-foot)/2;
  const xy=p=>({x:mx+(p.r*Math.sin(p.a-v.turn)-cx)*S,y:my-(p.r*Math.cos(p.a-v.turn)-cy)*S}), ex=mx-cx*S, ey=my+cy*S;
  g.setTransform(1,0,0,1,0,0); g.fillStyle='#050c14'; g.fillRect(0,0,W,H);
  const disc=(r,fill,line)=>{ g.beginPath(); if(r*S<6000) g.arc(ex,ey,r*S,0,Math.PI*2); else { const mid=Math.atan2(cx,cy), span=Math.min(Math.PI,1.3*(W+H)/(r*S)); for(let i=0;i<=160;i++){ const a=mid-span+2*span*i/160, x=ex+r*S*Math.sin(a), y=ey-r*S*Math.cos(a); if(i) g.lineTo(x,y); else g.moveTo(x,y); } g.lineTo(mx+W*2,my+H*3); g.lineTo(mx-W*2,my+H*3); } g.closePath(); if(fill){ g.fillStyle=fill; g.fill(); } if(line){ g.strokeStyle=line; g.lineWidth=1.5*k; g.stroke(); } };
  disc(FM_RE+100000,'rgba(70,150,220,.10)'); disc(FM_RE+30000,'rgba(90,175,240,.14)'); disc(FM_RE,'#12395a','#5fb4e6');
  const line=(L,col,w,dash)=>{ if(L.length<2) return; g.strokeStyle=col; g.lineWidth=w*k; g.setLineDash(dash?dash.map(x=>x*k):[]); g.beginPath(); L.forEach((p,i)=>{ const q=xy(p); if(i) g.lineTo(q.x,q.y); else g.moveTo(q.x,q.y); }); g.stroke(); g.setLineDash([]); };
  line(d.planned,'rgba(200,220,235,.55)',1.5,[3,6]); if(d.free) line(d.free.points,'#ffb02e',2,[9,6]); line(d.flown,'#6fe3ff',3);
  g.font=`600 ${Math.round(12*k)}px monospace`; g.textBaseline='middle'; const took=[], word=(t,p,col,up)=>{ const w=g.measureText(t).width, x=Math.max(8*k,Math.min(W-w-8*k,p.x-w/2)); let y=p.y+(up?-16:18)*k; for(let i=0;i<4&&took.some(b=>x<b.x+b.w&&b.x<x+w&&Math.abs(b.y-y)<15*k);i++) y+=(up?-16:16)*k; took.push({x,y,w}); g.fillStyle='rgba(5,12,20,.72)'; g.fillRect(x-4*k,y-8*k,w+8*k,16*k); g.fillStyle=col; g.textAlign='left'; g.fillText(t,x,y); }, dot=(p,col,r)=>{ g.fillStyle=col; g.beginPath(); g.arc(p.x,p.y,r*k,0,Math.PI*2); g.fill(); };
  const pad=xy({a:0,r:FM_RE}); dot(pad,'#fff',3.5); word('Launch pad',pad,'#dcefff',false); for(const s of d.events) dot(xy(s),'#ff7b54',3.5);
  const F=d.free, inT=s=>s>5?` in ${flightTimeText(s)}`:''; if(F){ if(F.apo){ const p=xy({a:F.apo.a,r:FM_RE+F.apo.km*1000}); dot(p,'#ffb02e',4); word(`Apoapsis ${kmText(F.apo.km)}${inT(F.apo.in)}`,p,'#ffcf7d',true); } if(F.peri){ const p=xy({a:F.peri.a,r:FM_RE+F.peri.km*1000}); dot(p,'#ffb02e',4); word(`Periapsis ${kmText(F.peri.km)}${inT(F.peri.in)}`,p,'#ffcf7d',false); } if(F.land){ const p=xy({a:F.land.a,r:FM_RE}); dot(p,'#ffb02e',4); word(`Comes down ${kmText(Math.abs(F.land.km))} away`,p,'#ffcf7d',false); } }
  { const p=xy(d.here), a=d.here.a-v.turn, n=d.here.nose, dx=Math.cos(n)*Math.cos(a)+Math.sin(n)*Math.sin(a), dy=Math.cos(n)*Math.sin(a)-Math.sin(n)*Math.cos(a); g.save(); g.translate(p.x,p.y); g.rotate(Math.atan2(dy,dx)); g.fillStyle=d.lost?'#ff5a4e':'#fff'; g.strokeStyle='#050c14'; g.lineWidth=1.5*k; g.beginPath(); g.moveTo(12*k,0); g.lineTo(-7*k,6*k); g.lineTo(-3*k,0); g.lineTo(-7*k,-6*k); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  const keys=[['#6fe3ff','Flown',null],['rgba(200,220,235,.75)','Planned',[3,6]]]; if(F) keys.push(['#ffb02e',d.burning?'If the engine stops now':'Where it is going',[9,6]]); if(d.events.length) keys.push(['#ff7b54','Something dropped away','dot']);
  g.font=`${Math.round(11*k)}px monospace`; keys.forEach(([c,t,dash],i)=>{ const y=H-((_hand?212:W/k<1160?126:18)+(keys.length-1-i)*17)*k; /* above the bottom row where it would be hidden */ if(dash==='dot') dot({x:29*k,y},c,3.5); else { g.strokeStyle=c; g.lineWidth=2.5*k; g.setLineDash(dash?dash.map(x=>x*k):[]); g.beginPath(); g.moveTo(16*k,y); g.lineTo(42*k,y); g.stroke(); g.setLineDash([]); } g.fillStyle='#c9dfec'; g.textAlign='left'; g.fillText(t,50*k,y); });
  const target=130*k/S/1000, base=Math.pow(10,Math.floor(Math.log10(target))), km=[5,2,1].map(x=>x*base).find(x=>x<=target)||base, len=km*1000*S, X=W-18*k, low=(W/k<900?108:0)*k; g.strokeStyle='#c9dfec'; g.lineWidth=1.5*k; g.beginPath(); g.moveTo(X-len,H-low-24*k); g.lineTo(X-len,H-low-18*k); g.lineTo(X,H-low-18*k); g.lineTo(X,H-low-24*k); g.stroke(); g.fillStyle='#c9dfec'; g.textAlign='right'; g.fillText(km>=1?`${fI(km)} km`:`${Math.round(km*1000)} m`,X,H-low-34*k);
}
function updateFlightMap(snapshot){
  const cv=$('flightMap'), b=$('flightMapBtn'); syncFlightContinue(); let d=null; try{ d=snapshot&&(flightMapOn||b)?(flightMapOn?flightMapData(snapshot):['pad','ascent','suborbital'].includes(snapshot.phase)):null; }catch(e){}
  if(b){ b.disabled=!d; b.setAttribute('aria-pressed',String(!!(flightMapOn&&d))); const t=flightMapOn&&d?'Back to the rocket':'Map'; if(b.textContent!==t) b.textContent=t; }
  if(!cv) return false; if(!flightMapOn||!d){ cv.classList.add('hidden'); flightMapView=null; return false; } cv.classList.remove('hidden');
  const k=Math.min(2,window.devicePixelRatio||1), W=Math.round((cv.clientWidth||900)*k), H=Math.round((cv.clientHeight||520)*k); let snap=false; if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; snap=true; }
  const g=cv.getContext&&cv.getContext('2d'); if(g&&g.setLineDash) flightMapDraw(g,W,H,d,k,snap||reducedMotion()); return true;
}
function setFlightMap(on){ flightMapOn=!!on; flightMapZoom=1; flightMapView=null; const A=animState; updateFlightMap(A&&A.presentation3d); return flightMapOn; }
function toggleFlightMap(){ return animState?setFlightMap(!flightMapOn):false; }
function flightMapWheel(e){ e.preventDefault(); e.stopPropagation(); flightMapZoom=Math.max(.02,Math.min(400,flightMapZoom*(e.deltaY<0?1.2:1/1.2))); }
document.addEventListener('keydown',function(e){ if((e.key!=='m'&&e.key!=='M')||e.metaKey||e.ctrlKey||e.altKey||e.repeat||!animState||isTyping(e)||modalOpen()) return; toggleFlightMap(); e.preventDefault(); e.stopPropagation(); },true);

/* --- in orbit: stay with the rocket --- */
const orbitConic=plan=>plan._conic||(plan._conic=fmConic(plan.orbit.r,plan.orbit.vr,plan.orbit.vh));
/* The orbit it ended in: lowest and highest point in km, speed, minutes for one lap. Null when it did not reach one. */
function orbitReached(plan){ if(!plan||!plan.orbit) return null; const c=orbitConic(plan); return {pe:Math.round((c.peri-FM_RE)/1000),ap:Math.round((c.apo-FM_RE)/1000),speed:Math.round(Math.hypot(plan.orbit.vr,plan.orbit.vh)),minutes:Math.round(c.period/60)}; }
/* Where it is, `sec` after the engine stopped, on the orbit it really reached. Speeds are over the ground, like the climb's. */
function orbitCoastSample(plan,sec){
  const o=plan.orbit, c=orbitConic(plan), end=plan.points[plan.points.length-1], s=c.at(sec), vx=s.vh-o.w*s.r, path=Math.atan2(s.vr,vx), k=Math.min(1,sec/20), ease=k*k*(3-2*k);
  return {t:plan.burnoutTime+sec,xKm:end.xKm+(s.turned-o.w*sec)*FM_RE/1000,altitudeKm:(s.r-FM_RE)/1000,vx,vy:s.vr,speedMps:Math.hypot(vx,s.vr),qKpa:0,nose:end.nose+(path-end.nose)*ease,orbitMps:Math.hypot(s.vh,s.vr),lap:Math.floor(s.turned/(Math.PI*2))+1};
}
const flightCanCoast=A=>!!(A&&A.clock&&A.clock.plan.toOrbit&&A.clock.plan.orbit&&!(A.spec.success===false&&A.spec.failPhase==='ascent')&&flight3dOwnsFrame());
const flightCoasting=A=>!!(A&&A.coast&&!A.coast.done);
/* On with the mission. A plain orbit has been watched already, so it goes straight to what comes after it: the way home, the docking or the debrief. */
function flightContinue(){
  const A=animState; if(!flightCoasting(A)) return false; if(flyOnMoon(A)) return flightFlyOn(); /* the rest of a Moon flight is on the world map, never on a flat card */ A.coast.done=true; const s=A.spec, pad=A.padDur||0, seen=s.isOrbital&&!s.isCislunar&&flightCameDown(s)&&s.mode!=='depart'&&!A.pendingDecision;
  A.virtT=pad+A.ascentDur+(!seen?0:A.reentryDur>0||s.dock?A.cruiseDur:A.totalDur-pad-A.ascentDur); launchSpeedStart(false); syncAnimSpeedBtn(); syncFlightContinue(); return true;
}
function syncFlightContinue(){ const b=$('flightContinueBtn'); if(b) b.classList.toggle('hidden',!flightCoasting(animState)||!!flyOnMoon(animState)); syncFlyOn(); }
