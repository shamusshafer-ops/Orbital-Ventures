/* The one panel of readings in a flight (OV-W10), top left. What the flight is doing, how high and fast, where its path leads, and the air round it.
   flightInfo says what there is to read, updateFlight3DReadout writes it. The rocket's own figures (payload, thrust and so on) fold out with a click or I. */
let flightInfoOpen=false; try{ flightInfoOpen=localStorage.getItem('ov_flight_info')==='open'; }catch(e){}
/* The air at a height. Above 86 km the figures of the 1976 standard atmosphere, up to where a thermometer means nothing any more. */
const AIR_HIGH=[[86,.3734,186.9],[90,.1836,186.9],[95,.0760,188.4],[100,.0320,195.1],[110,.00710,null],[120,.00254,null],[150,4.54e-4,null],[200,8.47e-5,null]];
function flightAir(km){
  const z=Math.max(0,Number(km)||0); if(z<86){ const a=fmAir(z*1000); return {pa:a.p,c:a.a*a.a/(FM_GAMMA*FM_R)-273.15}; } if(z>=200) return {pa:0,c:null};
  let i=0; while(i<AIR_HIGH.length-2&&z>=AIR_HIGH[i+1][0]) i++; const [za,pa,ta]=AIR_HIGH[i], [zb,pb,tb]=AIR_HIGH[i+1], f=(z-za)/(zb-za); return {pa:pa*Math.pow(pb/pa,f),c:ta!=null&&tb!=null?ta+(tb-ta)*f-273.15:null};
}
const airText=pa=>pa>=1000?(pa/1000).toFixed(pa>=9995?1:2)+' kPa':pa>=1?(pa>=99.5?Math.round(pa):pa.toFixed(1))+' Pa':pa>=.001?pa.toFixed(3)+' Pa':'vacuum';
const infoKm=km=>km<0?'−'+Math.round(-km).toLocaleString()+' km':km<1?Math.round(km*1000)+' m':km<100?km.toFixed(1)+' km':Math.round(km).toLocaleString()+' km';
/* Where the path leads if nothing more is done, as {ap, pe: km, period, toAp, toPe: s}. Null on the ground, or if it leaves the Earth. */
function flightPathNow(snapshot,q){
  if(!q) return null; let c=null, past=0;
  if(q.coast&&q.trajectory&&q.trajectory.orbit){ c=orbitConic(q.trajectory); past=snapshot.coastT||0; }
  else { if(!(q.speedMps>5)) return null; const s=q.trajectory&&q.trajectory.live&&q.trajectory.sample, r=FM_RE+q.altitude, up=s?s.vy:q.speedMps*Math.sin(q.pathUp), on=s?s.vx:q.speedMps*Math.cos(q.pathUp), w=flightSpinRate(snapshot.vehicle&&snapshot.vehicle.physics); c=fmConic(r,up,Math.hypot(on+w*r,s&&s.vz||0)); }
  if(!c) return null; const lap=c.period, wait=nu=>{ const t=c.time(nu)-past; return ((t%lap)+lap)%lap; }; return {ap:(c.apo-FM_RE)/1000,pe:(c.peri-FM_RE)/1000,period:lap,toAp:wait(Math.PI),toPe:wait(0)};
}
/* {state, clock, bar: 0..1, note, cells: [label, value, small print, dim]}. Null where the panel has nothing to say. */
function flightInfo(snapshot){
  if(!snapshot) return null; const phase=snapshot.phase, p=Math.max(0,Math.min(1,snapshot.phaseProgress||0)), pc=Math.round(p*100), fx=snapshot.effects||{}, deep=fx.deepFailure, I={state:'',clock:'',bar:p,note:'',cells:[]}, cell=(l,v,s,dim)=>I.cells.push([l,v,s||'',!!dim]);
  const air=km=>{ const a=flightAir(km); cell('AIR PRESSURE',airText(a.pa),'',a.pa<.001); cell('AIR TEMPERATURE',a.c==null?'—':(a.c<-.5?'−':'')+Math.abs(Math.round(a.c))+' °C',a.c==null?'too thin':'',a.c==null); };
  const path=o=>{ const up=o&&o.pe>0; cell('APOAPSIS',o?infoKm(o.ap):'—',o&&o.toAp!=null&&(up||o.toAp<o.period/2)?'in '+flightTimeText(o.toAp):'',!o); cell('PERIAPSIS',o?infoKm(o.pe):'—',up&&o.toPe!=null?'in '+flightTimeText(o.toPe):'',!up); cell('ORBITAL PERIOD',up?flightTimeText(o.period):'—',up?'':'not in orbit',!up); };
  if(phase==='pad'||phase==='ascent'||phase==='suborbital'){
    let q=null; try{ q=cape3dLaunchProfile(snapshot); }catch(e){} I.state=phase==='pad'?'COUNTDOWN':phase==='suborbital'?'SUBORBITAL ARC':'ASCENT';
    if(fx.crewEscaped) I.state='LAUNCH ESCAPE — CREW CLEAR'; else if(fx.ascentFailure) I.state='VEHICLE LOSS';
    else if(phase==='ascent'&&q&&q.coast) I.state='IN ORBIT · REV '+q.coast.lap; else if(phase==='ascent'&&q&&q.trajectory){ I.state=q.plume<=.02?'MECO · STAGE COAST':q.relight>.05?'UPPER STAGE IGNITION':'POWERED ASCENT'; const w=(q.trajectory.waits||[]).find(w=>q.t>=w.a&&q.t<w.b); if(w){ I.state='COAST TO APOAPSIS'; I.note='IGNITION IN · '+flightTimeText(Math.ceil(w.b-q.t)); } } // powered or coasting is said, not implied
    if(!q) return I; if(phase!=='pad'&&q.trajectory&&q.t!=null) I.clock='T+ '+flightTimeText(q.t); if(q.coast) I.bar=null; const km=q.altitudeKm||0;
    cell('ALTITUDE',infoKm(Math.max(0,km))); cell(q.coast?'ORBITAL SPEED':'SPEED',speedText(q.coast?q.coast.orbitMps:phase==='pad'?0:q.speedMps||0)); path(phase==='pad'||q.failed?null:flightPathNow(snapshot,q)); cell('DOWNRANGE',infoKm(Math.max(0,q.downrangeKm||0))); air(km);
  } else if(phase==='orbit'){
    const cut=Math.round(ORBIT_SECO_FRAC*100), o=flightOrbitTelemetry(snapshot); I.state=deep?'SPACECRAFT LOST':pc<cut?'INSERTION BURN':pc<cut+6?'ENGINE CUTOFF · ORBIT':'COAST · EARTH ORBIT'; if(!o.visible) return I; const km=cape3dOrbitProfile(snapshot).altitude, a=FM_RE+(o.apoapsis+o.periapsis)*500;
    cell('ALTITUDE',infoKm(km)); cell('SPEED',speedText(o.velocity)); path({ap:o.apoapsis,pe:o.periapsis,period:2*Math.PI*Math.sqrt(a*a*a/FM_MU)}); cell('INCLINATION',o.inclination.toFixed(1)+'°'); air(km); if(o.remainingDv>0) I.note='FOR MANEUVERS · '+Math.round(o.remainingDv).toLocaleString()+' m/s'; if(o.phase&&!/^(INSERTION|ORBITAL OPS)$/.test(o.phase)) I.state=deep?I.state:o.phase;
  } else if(phase==='transfer') I.state=deep?'SPACECRAFT LOST':'CISLUNAR TRANSFER';
  else if(phase==='reentry'){
    let r=null; try{ r=cape3dReentryProfile(snapshot); }catch(e){} I.state='ATMOSPHERIC ENTRY'; if(!r) return I;
    I.state=r.lost?'CAPSULE LOST':r.wreck?'HARD SPLASHDOWN':r.splash?'SPLASHDOWN':r.mains>0?'MAIN CHUTES':r.drogue>0?'DROGUE DEPLOY':r.blackout?'PEAK HEATING · COMMS BLACKOUT':r.altitudeKm>95?'ENTRY INTERFACE':'ATMOSPHERIC ENTRY'; if(r.silent) I.note='NO REPLY FROM THE CREW';
    cell('ALTITUDE',infoKm(Math.max(0,r.altitudeKm))); cell('SPEED',speedText(r.speedMps||0)); if(!r.splash&&!r.lost){ cell('G LOAD',r.g.toFixed(1)+' g'); if(!(r.drogue>0)) cell('HEAT SHIELD',fI(Math.round(r.shieldC/10)*10)+' °C'); } if(r.toGoKm>=1) cell('TO LANDING',infoKm(r.toGoKm)); cell('TIME SINCE ENTRY',flightTimeText(r.t)); air(r.altitudeKm);
  } else return null;
  return I;
}
/* The rocket and its job: the same for the whole flight. */
function flightInfoMore(snapshot){
  const r=snapshot.report||{}, L=[]; if(r.payload!=null) L.push(['PAYLOAD',r.payload>=1?r.payload.toFixed(2)+' t':Math.round(r.payload*1000)+' kg']); if(r.liftoff) L.push(['LIFTOFF MASS',r.liftoff.toFixed(1)+' t']); if(r.totalDv) L.push(['ΔV',Math.round(r.totalDv).toLocaleString()+' m/s']); if(r.twr) L.push(['THRUST-TO-WEIGHT',r.twr.toFixed(2)]); if(r.stages) L.push(['STAGES',r.stages]); if(r.days) L.push(['DURATION',r.days+' d']); if(r.planKm||r.distanceKm) L.push(['PLANNED DISTANCE',(r.planKm||r.distanceKm).toLocaleString()+' km']); L.push(['FLIGHT',(snapshot.crewed?'crewed':'no crew')+', '+(snapshot.effects&&snapshot.effects.night?'night':'day')]); return L;
}
function updateFlight3DReadout(snapshot){
  const host=$('flight3dReadout'); if(!host||!snapshot) return false; const I=flightInfo(snapshot); if(!I) return clearFlight3DReadout();
  const one=([l,v,s,dim],i)=>`<div class="fi-cell${i<2?' big':''}${dim?' dim':''}"><span>${l}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`, more=flightInfoOpen?flightInfoMore(snapshot):null;
  const html=`<div class="fi-top"><strong>${I.state}</strong><em>${I.clock}</em></div>${I.bar==null?'':`<i class="fi-bar"><b style="width:${Math.round(I.bar*100)}%"></b></i>`}${I.note?`<div class="fi-note">${I.note}</div>`:''}<div class="fi-grid">${I.cells.map(one).join('')}</div>${more?`<div class="fi-more">${more.map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>`:''}<div class="fi-foot">${more?'▴ Less':'▾ Rocket and mission'} [I]</div>`;
  if(host._shown!==html){ host._shown=html; host.innerHTML=html; } if(!host.onclick) host.onclick=()=>flightInfoToggle(); host.classList.remove('hidden'); return true;
}
function flightInfoToggle(){ flightInfoOpen=!flightInfoOpen; try{ localStorage.setItem('ov_flight_info',flightInfoOpen?'open':'small'); }catch(e){} const A=animState; if(A&&A.presentation3d&&flight3dOwnsFrame()) updateFlight3DReadout(A.presentation3d); return flightInfoOpen; }
