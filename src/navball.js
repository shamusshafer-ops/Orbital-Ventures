/* The flight instruments: a nav ball, speed in the unit you choose, and climb. They only read the flight.
   navBallDraw takes any attitude (pitch, heading and roll), so a rocket flown by hand can use it as it is. */
const SPEED_UNITS={ms:{label:'m/s',k:1},kmh:{label:'km/h',k:3.6},mph:{label:'mph',k:2.2369362921}};
let speedUnit='ms'; try{ const u=localStorage.getItem('ov_speed_unit'); if(Object.prototype.hasOwnProperty.call(SPEED_UNITS,u)) speedUnit=u; }catch(e){}
function speedText(mps){ const u=SPEED_UNITS[speedUnit]; return Math.round((Number(mps)||0)*u.k).toLocaleString()+' '+u.label; }
function setSpeedUnit(u){ if(!Object.prototype.hasOwnProperty.call(SPEED_UNITS,u)) return; speedUnit=u; try{ localStorage.setItem('ov_speed_unit',u); }catch(e){} flightNavShown=null; const A=animState; if(A&&A.presentation3d){ updateFlightNav(A.presentation3d); updateFlight3DReadout(A.presentation3d); } }

/* Which way a launch heads: due east unless the orbit is tilted more than the pad's own latitude. Degrees from north. */
function launchHeading(physics){ if(!physics||physics.spin==null) return 90; const k=physics.spin/(FM_SPIN*FM_RE)/Math.cos(LAUNCH_SITE_LAT*Math.PI/180); return Math.asin(Math.max(0,Math.min(1,k)))*180/Math.PI; }
/* What the instruments say at this moment, in degrees and m/s, or null when there is nothing honest to show. */
function flightNavTelemetry(snapshot){
  const phase=snapshot&&snapshot.phase; if(!['pad','ascent','suborbital'].includes(phase)||(snapshot.effects&&snapshot.effects.ascentFailure)) return null;
  const q=cape3dLaunchProfile(snapshot), heading=launchHeading(snapshot.vehicle&&snapshot.vehicle.physics); if(!q) return null; if(q.trajectory&&q.trajectory.live&&phase!=='pad') return q.trajectory.nav;
  const deg=180/Math.PI, speed=phase==='pad'?0:q.speedMps||0, path=q.pathUp!=null?q.pathUp*deg:90+(q.pitch||0)*deg, pitch=phase==='pad'?90:90+(q.pitch||0)*deg;
  return {pitch,heading,roll:0,speed,climb:speed*Math.sin(path/deg),prograde:speed>5?{pitch:path,heading}:null};
}
/* A direction on the ball, seen with the nose straight ahead: x right, y up, z towards the viewer. */
function navBallPoint(att,pitch,heading){
  const d=Math.PI/180, sp=Math.sin(att.pitch*d), cp=Math.cos(att.pitch*d), a=(heading-att.heading)*d, c=Math.cos(pitch*d), u=Math.sin(pitch*d), f=c*Math.cos(a), x=c*Math.sin(a), y=u*cp-f*sp, r=(att.roll||0)*d;
  return {x:x*Math.cos(r)-y*Math.sin(r),y:x*Math.sin(r)+y*Math.cos(r),z:f*cp+u*sp};
}
function navBallDraw(g,size,att){
  const c=size/2, R=c-5, sp=Math.sin(att.pitch*Math.PI/180), at=(p,h)=>{ const v=navBallPoint(att,p,h); return {x:v.x*R,y:-v.y*R,z:v.z}; };
  g.save(); g.clearRect(0,0,size,size); g.translate(c,c); g.beginPath(); g.arc(0,0,R,0,Math.PI*2); g.clip();
  g.save(); g.rotate(-(att.roll||0)*Math.PI/180); g.fillStyle=att.look?att.look.sky:'#2f79b5'; g.fillRect(-R,-R,2*R,2*R); g.beginPath(); g.arc(0,0,R,0,Math.PI); g.ellipse(0,0,R,R*Math.abs(sp),0,Math.PI,sp>=0?0:Math.PI*2,sp>=0); g.closePath(); g.fillStyle=att.look?att.look.ground:'#7a5230'; g.fill(); g.restore();
  const line=(pts,col,w)=>{ g.strokeStyle=col; g.lineWidth=w; g.beginPath(); let on=false; for(const p of pts){ if(p.z<=.02){ on=false; continue; } if(on) g.lineTo(p.x,p.y); else g.moveTo(p.x,p.y); on=true; } g.stroke(); };
  for(let p=-80;p<=80;p+=10){ const pts=[]; for(let h=0;h<=360;h+=6) pts.push(at(p,h)); line(pts,p?'rgba(255,255,255,'+(p%30?.2:.5)+')':'#fff',p?1:2.2); }
  for(let h=0;h<360;h+=45){ const pts=[]; for(let p=-80;p<=80;p+=8) pts.push(at(p,h)); line(pts,'rgba(255,255,255,.38)',1); }
  g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; g.font='600 '+Math.round(size*.095)+'px monospace';
  const word=(t,p,h)=>{ const v=at(p,h); if(v.z>.3) g.fillText(t,v.x,v.y); }; for(const [t,h] of [['N',0],['E',90],['S',180],['W',270]]) for(const p of [5,45]) word(t,p,h);
  for(const p of [-60,-30,30,60]) for(const h of [att.heading-14,att.heading+166]) word(Math.abs(p),p,h);
  /* where it is really going, and where it came from */
  const mark=(p,h,back)=>{ const v=at(p,h); if(v.z<=0) return; const r=size*.052; g.strokeStyle='#d7ff3e'; g.lineWidth=2.4; g.beginPath(); g.arc(v.x,v.y,r,0,Math.PI*2); for(const a of back?[Math.PI/6,Math.PI*5/6,Math.PI*1.5]:[0,Math.PI,Math.PI*1.5]){ g.moveTo(v.x+Math.cos(a)*r,v.y+Math.sin(a)*r); g.lineTo(v.x+Math.cos(a)*r*1.9,v.y+Math.sin(a)*r*1.9); } if(back){ g.moveTo(v.x-r*.7,v.y-r*.7); g.lineTo(v.x+r*.7,v.y+r*.7); g.moveTo(v.x+r*.7,v.y-r*.7); g.lineTo(v.x-r*.7,v.y+r*.7); } else { g.moveTo(v.x+1.5,v.y); g.arc(v.x,v.y,1.5,0,Math.PI*2); } g.stroke(); };
  if(att.air){ const v=at(att.air.pitch,att.air.heading), r=size*.045; if(v.z>0){ g.strokeStyle='#ff9ad5'; g.lineWidth=2.4; g.beginPath(); g.moveTo(v.x,v.y-r); g.lineTo(v.x+r,v.y); g.lineTo(v.x,v.y+r); g.lineTo(v.x-r,v.y); g.closePath(); g.stroke(); } } // where the air comes from, when that is not where it is going
  if(att.guide){ const v=at(att.guide.pitch,att.guide.heading), r=size*.07; if(v.z>0){ g.strokeStyle='#4fc3ff'; g.lineWidth=3; g.beginPath(); for(let i=0;i<4;i++){ const a=i*Math.PI/2; g.moveTo(v.x+Math.cos(a)*r*.45,v.y+Math.sin(a)*r*.45); g.lineTo(v.x+Math.cos(a)*r*1.3,v.y+Math.sin(a)*r*1.3); } g.stroke(); } } // where the autopilot would point
  if(att.prograde){ mark(att.prograde.pitch,att.prograde.heading,false); mark(-att.prograde.pitch,att.prograde.heading+180,true); }
  const s=g.createRadialGradient(-R*.3,-R*.35,R*.2,0,0,R); s.addColorStop(0,'rgba(255,255,255,.14)'); s.addColorStop(.6,'rgba(0,0,0,0)'); s.addColorStop(1,'rgba(0,0,0,.6)'); g.fillStyle=s; g.fillRect(-R,-R,2*R,2*R); g.restore();
  /* the nose, fixed in the middle */
  g.save(); g.translate(c,c); g.strokeStyle='#ffb02e'; g.lineWidth=3.2; g.lineJoin='round'; g.beginPath(); g.moveTo(-size*.2,0); g.lineTo(-size*.075,0); g.lineTo(0,size*.06); g.lineTo(size*.075,0); g.lineTo(size*.2,0); g.stroke(); g.fillStyle='#ffb02e'; g.beginPath(); g.arc(0,0,2.4,0,Math.PI*2); g.fill(); g.strokeStyle='rgba(190,215,230,.55)'; g.lineWidth=3; g.beginPath(); g.arc(0,0,R+1,0,Math.PI*2); g.stroke(); g.restore();
}
let flightNavShown=null;
function clearFlightNav(){ const host=$('flightNav'); flightNavShown=null; flightTanksShown=''; if(host) host.classList.add('hidden'); return false; }
function flightNavHTML(){ return flightTanksHTML()+`<div class="nav-side"><span>SPEED</span><strong id="navSpeed"></strong><div class="nav-units" role="group" aria-label="Speed unit">${Object.entries(SPEED_UNITS).map(([k,u])=>`<button type="button" data-unit="${k}" onclick="setSpeedUnit('${k}')">${u.label}</button>`).join('')}</div></div><canvas id="navBall" width="224" height="224" role="img" aria-label="Nav ball"></canvas><div class="nav-side"><span id="navClimbWord">CLIMB</span><strong id="navClimb"></strong><small id="navPoint"></small></div>`+flightFuelHTML(); }
function updateFlightNav(snapshot){
  const host=$('flightNav'); if(!host) return false; let n=null; try{ n=flightNavTelemetry(snapshot); }catch(e){} if(!n) return clearFlightNav();
  if(!host.dataset.built){ host.innerHTML=flightNavHTML(); host.dataset.built='1'; }
  const key=[n.pitch.toFixed(1),n.heading.toFixed(1),(n.roll||0).toFixed(1),n.guide?n.guide.pitch.toFixed(1)+'/'+n.guide.heading.toFixed(1):'',n.prograde?n.prograde.heading.toFixed(1):'',n.air?n.air.pitch.toFixed(1)+'/'+n.air.heading.toFixed(1):'',n.prograde?n.prograde.pitch.toFixed(1):'',speedText(n.speed),speedText(n.climb)].join(); if(key===flightNavShown) return true; flightNavShown=key; host.classList.remove('hidden');
  $('navSpeed').textContent=speedText(n.speed); $('navClimbWord').textContent=n.climb<-.5?'SINKING':'CLIMB'; $('navClimb').textContent=speedText(Math.abs(n.climb)); $('navPoint').textContent=`Nose ${Math.abs(Math.round(n.pitch))}° ${Math.round(n.pitch)<0?'down':'up'} · ${String(Math.round(n.heading)).padStart(3,'0')}°`;
  if(host.querySelectorAll) for(const b of host.querySelectorAll('[data-unit]')){ const on=b.dataset.unit===speedUnit; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); }
  const cv=$('navBall'), g=cv&&cv.getContext&&cv.getContext('2d'); if(g&&g.ellipse) navBallDraw(g,cv.width,n); return true;
}
