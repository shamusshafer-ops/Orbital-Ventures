/* OV-P1: the new flight model beside the one the game uses. It only looks: no odds, money, saved state or flight on screen reads anything here. */
const flightCompareSeen=new Map(), flightCompareAsked=new Map();
/* Speed the pad gives toward an orbit of this tilt. A due-east launch gets the most. */
const padSpin=m=>FM_SPIN*FM_RE*Math.cos(Math.max(LAUNCH_SITE_LAT,m&&m.inclination||0)*Math.PI/180);
/* What the comparison needs, as plain numbers taken from the rocket on the bench. */
function flightCompareInput(m,v){
  const spec=flightPhysicsSpec(m,v), orbit=missionReachesOrbit(m), leg=m.profile&&!m.tanker?((simulateMission(m)||{}).legs||[]).find(l=>l.by==='lv'):null;
  return {spec,orbit,reqDv:m.reqDv||0,spin:padSpin(m),turn:inclinationDv(m),now:Math.round(leg?leg.cap-leg.dv:v.totalDv-effectiveReqDv(m))};
}
/* Both models on one rocket: `now` and `next` are m/s to spare for orbit. Below orbit the new model gives how high and how far. */
function flightCompare(q){
  const c=fmVehicleOf(q.spec), opt={spin:q.spin,cutoff:q.orbit?0:q.spec.cutoff||0}, old=cape3dTrajectoryPlan(q.spec,{isOrbital:q.orbit,reqDv:q.reqDv});
  const f=q.orbit?fmBestAscent(c,opt):fmBestHop(c,'range',opt), up=q.orbit?null:fmBestHop(c,'apex',opt); return {orbit:q.orbit,now:q.now,next:q.orbit?Math.round(f.margin-q.turn):null,crash:q.orbit&&f.end==='ground',turn:q.turn,f,up,old};
}
function flightCompareRun(key){ const q=flightCompareAsked.get(key); if(!q) return; if(!flightCompareSeen.has(key)) flightCompareSeen.set(key,flightCompareText(flightCompare(q))); render(); }
/* The climb in both models, height against distance, to engine shutdown. */
function flightCompareChart(c){
  const W=300,H=120, A=c.old.points.filter(p=>p.t<=c.old.burnoutTime).map(p=>[p.xKm,p.altitudeKm]), B=c.f.points.filter(p=>p.t<=c.f.burnout).map(p=>[p.range/1000,p.alt/1000]), all=A.concat(B), X=Math.max(1,...all.map(p=>p[0])), Y=Math.max(1,...all.map(p=>p[1]));
  const path=L=>{ const step=Math.max(1,Math.ceil(L.length/80)); return L.filter((p,i)=>i%step===0||i===L.length-1).map((p,i)=>(i?'L':'M')+(4+p[0]/X*(W-8)).toFixed(1)+' '+(H-4-p[1]/Y*(H-8)).toFixed(1)).join(''); };
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The climb in both models: height against distance" style="width:100%;height:auto;display:block;margin:6px 0;border-bottom:1px solid var(--dim)"><path d="${path(A)}" fill="none" stroke="var(--dim)" stroke-width="2" stroke-dasharray="5 4"/><path d="${path(B)}" fill="none" stroke="var(--readout)" stroke-width="2"/></svg>
    <div class="dim" style="font-size:11px">Climb to engine shutdown, up to ${kmText(Y)} high and ${kmText(X)} away. Solid: new model. Dashed: the game now.</div>`;
}
function flightCompareText(c){
  const f=c.f, ms=x=>Math.round(x).toLocaleString()+' m/s', row=(k,x)=>`<div style="display:flex;justify-content:space-between;gap:8px"><span class="dim">${k}</span><span>${x}</span></div>`, spare=x=>x>=0?ms(x)+' to spare':ms(-x)+' short';
  const head=c.orbit?(c.crash?'It falls back before it reaches orbit.':c.next>=0?'It reaches orbit.':f.ok?'It reaches orbit, but not the tilt this job wants.':'It does not reach orbit.'):`It climbs to ${kmText(f.apex/1000)} and lands ${kmText(f.range/1000)} away. Flown steeply it reaches ${kmText(c.up.apex/1000)}.`;
  return `<b>${head}</b>${c.orbit?row('The game now',spare(c.now))+(c.crash?'':row('New model',spare(c.next))):row('The game now',`${kmText(c.old.maxAltitudeKm)} high, ${kmText(c.old.rangeKm)} away`)}${row('Lost to gravity',ms(f.sum.gravity))}${row('Lost to air drag',ms(f.sum.drag))}${row('Lost to steering',ms(f.sum.steering))}${c.turn?row('Reaching this orbit’s tilt',ms(c.turn)):''}${row('Greatest air pressure',Math.round(f.maxQ/1000)+' kPa')}${row('Strongest push',f.maxG.toFixed(1)+' g')}${flightCompareChart(c)}`;
}
/* Drawn with the rocket's own design loaded, as the go/no-go block is. */
let flightCompareIds=0;
function flightCompareHTML(){
  const m=curMission(); if(!m) return ''; const v=computeVehicle(); if(!(v.twr>1)) return ''; const q=flightCompareInput(m,v), sig=JSON.stringify(q); let key=null; for(const [k,x] of flightCompareAsked) if(x.sig===sig) key=k;
  if(!key){ key='fc'+(++flightCompareIds); flightCompareAsked.set(key,Object.assign(q,{sig})); if(flightCompareAsked.size>40){ const old=flightCompareAsked.keys().next().value; flightCompareAsked.delete(old); flightCompareSeen.delete(old); } }
  const body=flightCompareSeen.get(key);
  return `<div class="flag" id="flightCompare" style="display:block;text-align:left;margin:6px 0"><b>New flight model</b> <span class="dim">· a trial, changes nothing in the game</span>${body?`<div style="margin-top:5px">${body}</div>`:`<button class="btn ghost" type="button" style="width:100%;margin-top:5px" onclick="flightCompareRun('${key}')">Fly this rocket in the new model</button>`}</div>`;
}
