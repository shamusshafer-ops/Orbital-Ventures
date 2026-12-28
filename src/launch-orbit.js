/* ---------- OV-W3: from the pad to orbit without a break ----------
   A craft that stays in orbit goes up at the moment the company's orbit passes over the pad, and is afterwards exactly where the climb left it.
   While the film coasts, the orbit screen is made ready behind it. "Fly it from here" changes over with the same view: the last picture of the film fades out over the first of the orbit. */
/* The second of this day when an orbit of this tilt passes over the pad going north, and how far past the equator that is (degrees). An orbit tilted less than the pad's latitude never quite reaches it: then it is the nearest moment. */
function liftoffMoment(tilt,node,on){
  const d=Math.PI/180, i=tilt*d, a=Math.asin(Math.min(1,Math.sin(WORLD_PAD.lat*d)/Math.max(1e-6,Math.sin(i)))), across=Math.atan2(Math.cos(i)*Math.sin(a),Math.cos(a)), day=(on==null?absDay():on)*OC_DAY, turn=2*Math.PI, want=(node||0)*d+across-WORLD_PAD.lon*d, late=((want-worldTurn(day))%turn+turn)%turn;
  return {t:day+late/FM_SPIN,past:a/d};
}
/* The orbit a launch really ended in: where, how fast, and when. `day` is false when no orbit came of it. */
function ocFromLaunch(m,ctx,on){
  try{
    const ph=handPhysics(ctx)||handPhysicsFor(ctx), P=cape3dTrajectoryPlan(ph,{isOrbital:true,reqDv:m.reqDv||0}), o=P&&P.orbit, c=o&&fmConic(o.r,o.vr,o.vh); if(!c||c.peri<FM_RE+OC_AIR*1000) return null;
    const tilt=on?on.tilt:m.orbitDeployment&&m.orbitDeployment.orbit.inclination||28.5, node=on?on.node:0, up=on||liftoffMoment(tilt,0), end=P.points[P.points.length-1], turned=(end.xKm*1000/FM_RE+(o.w||0)*P.burnoutTime)*180/Math.PI;
    return Object.assign({t:up.t+P.burnoutTime},ocPlaced(o.r,o.vr,o.vh,tilt,node,up.past+turned));
  }catch(e){ return null; }
}
/* The company's clock goes to that moment. */
function clockToLaunch(path){ if(path) state.orbitSec=Math.max(0,Math.min(OC_DAY-1,path.t-absDay()*OC_DAY)); }
/* Is the pad in the dark then? */
function launchInDark(path){ const t=path.t, p=worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,t), s=worldBody('sun',t); return ocDot(ocUnit(p),ocUnit(s))<-.07; }

/* --- the change-over --- */
let flyOnNow=false; // the player is going straight on to fly the craft
let flyOnReady=null; // the orbit screen made ready during the coast: {id, V}
const flyOnCraft=A=>A&&A.spec&&A.spec.flyOn&&flightCoasting(A)&&orbitAssetById(A.spec.flyOn)?A.spec.flyOn:null;
function flyOnPrepare(A){
  const id=flyOnCraft(A); if(!id||flyOnReady||orbView||_orb||!flight3dOwnsFrame()||A.coast.sec<2) return false; if(!orbStart(id)) return false;
  const V=orbNewView(); try{ orbBuild(V); V.host.style.visibility='hidden'; orbScene(V); }catch(e){} _orb=null; flyOnReady={id,V}; return true;
}
function flyOnDrop(){ const R=flyOnReady; flyOnReady=null; if(R) orbDispose(R.V); }
/* The film's camera, in the orbit screen's terms. */
function flyOnLook(){
  try{ const c=cape3d, r=c.root.userData.launchRocket, d=c.camera.position.clone().sub(r.getWorldPosition(new THREE.Vector3())), l=d.length(); if(!(l>1)) return null; const pitch=Math.asin(d.y/l), cp=Math.max(.05,Math.cos(pitch)); return {yaw:Math.atan2(d.z/l/cp,-d.x/l/cp),pitch:clampA(pitch,-1.45,1.45),dist:clampA(l*.45,10,45)}; }catch(e){ return null; }
}
/* The last picture, laid over what comes next until that is ready. */
function flyOnCurtain(){
  try{ renderCape3DFrame(); const from=cape3d.renderer.domElement, cv=document.createElement('canvas'); cv.width=from.width; cv.height=from.height; cv.getContext('2d').drawImage(from,0,0); const box=from.getBoundingClientRect(); cv.className='fly-on'; cv.style.left=box.left+'px'; cv.style.top=box.top+'px'; cv.style.width=box.width+'px'; cv.style.height=box.height+'px'; document.body.appendChild(cv); return cv; }catch(e){ return null; }
}
/* A Moon flight goes on on the world map, in the orbit the film ended in. */
const flyOnMoon=A=>A&&A.spec&&A.spec.flyMoon&&flightCoasting(A)?A.spec.flyMoon:null;
function flyOnToMoon(A,id){
  const sec=A.coast.sec, cv=flyOnCurtain(); A.coast.done=true; state.orbitSec=Math.min(OC_DAY-1,(state.orbitSec||0)+sec); setFlightMap(false); cancelAnimationFrame(A.raf); flyOnNow=true; try{ dismissAnim(); }finally{ flyOnNow=false; }
  if(state.over||!openWorld('flight:'+id,.04)){ if(cv) cv.remove(); render(); return false; } if(cv){ const until=Date.now()+8000, wait=()=>{ if(!worldView||!worldView.gl||worldView.ready&&worldView.drawn||Date.now()>until){ cv.classList.add('gone'); setTimeout(()=>cv.remove(),reducedMotion()?0:1300); } else setTimeout(wait,30); }; wait(); } return true;
}
function flightFlyOn(){
  const moon=flyOnMoon(animState); if(moon) return flyOnToMoon(animState,moon); const A=animState, id=flyOnCraft(A); if(!id) return false; const sec=A.coast.sec, look=flyOnLook(), cv=flyOnCurtain(), R=flyOnReady; flyOnReady=null; A.coast.done=true; state.orbitSec=Math.min(OC_DAY-1,(state.orbitSec||0)+sec); setFlightMap(false);
  cancelAnimationFrame(A.raf); flyOnNow=true; try{ dismissAnim(); }finally{ flyOnNow=false; } /* the flight is settled and its news waits on top */ const lift=()=>{ if(!cv) return; const go=()=>{ cv.classList.add('gone'); setTimeout(()=>cv.remove(),reducedMotion()?0:1300); }, until=Date.now()+8000, wait=()=>{ if(!orbView||!orbView.gl||orbView.ready&&orbView.n>2||Date.now()>until) go(); else setTimeout(wait,30); }; wait(); };
  if(state.over||!orbitAssetById(id)||!openOrbit(id,{over:true,view:R&&R.id===id?R.V:null,look})){ if(R) orbDispose(R.V); if(cv) cv.remove(); render(); return false; } lift(); return true;
}
function syncFlyOn(){ const b=$('flightFlyOnBtn'), A=animState, moon=!!flyOnMoon(A), on=!!flyOnCraft(A); if(b){ b.classList.toggle('hidden',!on&&!moon); const say=moon?`On to ${!A.spec.destName||A.spec.destName==='The Moon'?'the Moon':A.spec.destName} ▸`:'Fly it from here ▸'; if(b.textContent!==say) b.textContent=say; } if(on) flyOnPrepare(A); else if(flyOnReady) flyOnDrop(); }
