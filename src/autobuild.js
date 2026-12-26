/* ---------- OV-B4: design the whole rocket for a job ----------
   rocketDesign(m, aim) looks through what research allows and returns the best rocket it finds, or {ok:false, why}. It changes nothing.
   Every candidate is judged by the bench's own sums (computeVehicle, simulateMission, effectiveReliability), so what it promises is what the bench shows.
   aim: 'value' (least money for each success) or 'safe' (best odds, money second). No dice. */
const AUTO_TWR=[1.3,.75,.6], AUTO_SPLITS={1:[[1]],2:[[.35,.65],[.45,.55],[.55,.45]],3:[[.28,.34,.38],[.36,.34,.30]]}, AUTO_SPARE=1.02, AUTO_ORBIT=8800; // m/s a first sketch is given for low orbit; the flight then says what it really needs
const autoEngines=()=>Object.values(ENGINES).filter(e=>state.unlocked[e.id]&&!e.transferOnly);
/* Engines worth trying low and high on the rocket: a few by thrust for the money, a few by efficiency. */
function autoPicks(top){
  const L=autoEngines(), best=(f,n)=>L.slice().sort((a,b)=>f(b)-f(a)).slice(0,n), price=e=>Math.max(.05,engCost(e.id));
  return [...new Set(top?[...best(e=>e.ispVac,3),...best(e=>e.thrustVac/price(e),2),...best(e=>e.solid?-1:e.ispVac/price(e),1)]:[...best(e=>e.thrustSL/price(e),3),...best(e=>e.thrustSL,2),...best(e=>e.ispSL*(e.thrustSL>200?1:0),1)])];
}
/* Fuel and engines for one split of the speed between the stages, worked out from the top down. */
function autoStack(engs,split,dv,payload){
  const out=[]; let above=payload; for(let i=engs.length-1;i>=0;i--){ const e=engs[i], isp=(i?e.ispVac:(e.ispSL+2*e.ispVac)/3)*ispMult(), k=Math.exp(dv*split[i]/(9.80665*isp)), sig=curSigma(); let n=1, prop=0;
    for(let t=0;t<6;t++){ const fixed=above+e.mass*n, room=1-(k-1)*sig/(1-sig); if(room<=.03) return null; prop=(k-1)*fixed/room; const all=fixed+prop/(1-sig), need=Math.ceil(all*9.80665*AUTO_TWR[i]/(((i?e.thrustVac:e.thrustSL)||1)*thrustMult())); if(need>BENCH_MAX_ENGINES) return null; if(need===n) break; n=Math.max(1,need); }
    if(prop>1000) return null; prop=Math.max(.3,prop); out.unshift({eng:e.id,count:n,prop:Math.round(prop*10)/10,dia:1}); above+=e.mass*n+prop/(1-sig); }
  return out;
}
/* The smallest in-space loads that close their own legs, for the engines now fitted. False when they cannot. */
function autoInSpace(m){
  const mods=(m.modules||[]).includes('lander')&&!landerOf(m)?['ascent','descent','transfer']:['transfer'], most={transfer:400,descent:60,ascent:40}, own=k=>simulateMission(m).legs.filter(l=>l.by===k).every(l=>l.isru||l.cap>=l.dv*AUTO_SPARE);
  for(let round=0;round<8;round++){ let moved=false; for(const k of mods){ const s=state[k], was=s.prop; let lo=.1, hi=most[k]; s.prop=hi; if(!own(k)) return false; for(let i=0;i<13;i++){ const mid=(lo+hi)/2; s.prop=mid; if(own(k)) hi=mid; else lo=mid; } s.prop=Math.min(most[k],Math.ceil(hi*10)/10); if(Math.abs(s.prop-was)>.1) moved=true; } if(!moved) return true; } return true;
}
function rocketDesign(m,aim){
  m=m||curMission(); if(!m) return {ok:false,why:'There is no job on the bench.'}; if(!autoEngines().length) return {ok:false,why:'You have no engine yet.'};
  const crewed=m.crew>0, multi=!!m.profile&&!m.tanker, cap=padMassCap(), keep={}; for(const k of ['stages','boosters','transfer','descent','ascent','build','outside','powerSource']) keep[k]=state[k]; let best=null, heavy=false;
  const legsOK=sim=>!!sim&&sim.ok, value=(v,odds)=>aim==='safe'?-Math.round(odds*200)*100+v.buildCost:(v.buildCost+v.launchCost)/Math.pow(Math.max(.05,odds),1.5);
  const judge=()=>{ const v=computeVehicle(), sim=multi?simulateMission(m):null; return {v,sim,dv:multi?legsOK(sim):v.totalDv>=effectiveReqDv(m)*AUTO_SPARE,ok:v.twr>1.15}; }, toOrbit=missionReachesOrbit(m);
  /* OV-P2: to orbit, the speed over or under is known from one flight, and the rocket equation says what size takes it away; then it flies again to make sure. */
  const ideal=()=>computeVehicle().stageDv.reduce((a,b)=>a+b,0), over=r=>{ const l=multi?r.sim.legs.find(x=>x.by==='lv'):null; return l?l.cap-l.dv*1.005:r.v.totalDv-effectiveReqDv(m)*1.005; };
  try{
    state.outside=null; state.build=null; for(const k of ['transfer','descent','ascent']) state[k]=Object.assign({},state[k]); const rides=[];
    if(multi){ const own=landerOf(m), can=Object.values(ENGINES).filter(e=>state.unlocked[e.id]&&!e.solid).sort((a,b)=>b.ispVac-a.ispVac), slow=e=>crewed&&e.lowThrust&&(m.days||0)<100, land=(m.modules||[]).includes('lander')&&!own&&can.filter(e=>!e.transferOnly&&!e.lowThrust)[0]; if(land){ state.descent.eng=land.id; state.ascent.eng=land.id; }
      if(own&&simulateMission(m).legs.some(l=>(l.by==='descent'||l.by==='ascent')&&!l.pass)) return {ok:false,why:'The lander you built cannot make its own burns. Change it in the lander workshop first.'};
      // an electric drive pushes for weeks: no way to run a short crewed trip, unless nothing else will do it
      for(const L of [can.filter(e=>!slow(e)).slice(0,5),can.filter(slow).slice(0,3)]) if(!rides.length) for(const e of L){ state.transfer.eng=e.id; let P=null; for(const s of Object.values(POWER_SOURCES)){ if(s.research&&!state.research[s.research]) continue; state.powerSource=s.id; if(powerViable(m).ok&&(!P||powerSystemMass(m)<P.t)) P={id:s.id,t:powerSystemMass(m)}; } if(!P) continue; state.powerSource=P.id; if(autoInSpace(m)) rides.push({powerSource:P.id,transfer:Object.assign({},state.transfer),descent:Object.assign({},state.descent),ascent:Object.assign({},state.ascent),mass:lvPayload(m),cost:engCost(e.id)}); }
      if(!rides.length) return {ok:false,why:'No engine you have can make the burns in space, however much fuel it carries. It needs a better one.'}; rides.sort((a,b)=>a.mass-b.mass); rides.length=Math.min(2,rides.length); } else rides.push(null);
    const lv=multi?(m.profile.find(l=>l.by==='lv')||{dv:9400}).dv:m.tanker?m.reqDv:effectiveReqDv(m), low=autoPicks(false), top=autoPicks(true);
    for(const ride of rides){ if(ride) Object.assign(state,{transfer:ride.transfer,descent:ride.descent,ascent:ride.ascent,powerSource:ride.powerSource}); const load=lvPayload(m), tries=[];
      for(const n of [1,2,3]){ if(n===1&&lv>7000) continue; if(n===3&&lv<7000) continue; const mids=n===3?top.slice(0,3):[null]; for(const a of low) for(const b of n>1?top:[null]) for(const c of mids){ const E=n===1?[a]:n===2?[a,b]:[a,c,b]; for(const s of AUTO_SPLITS[n]){ const st=autoStack(E,s,toOrbit?lv-ORBIT_DV+AUTO_ORBIT:lv*1.03,load); if(st) tries.push({st,rough:st.reduce((q,x)=>q+engCost(x.eng)*x.count+.02*x.prop+.35*x.count,0)}); } } }
      tries.sort((a,b)=>a.rough-b.rough); for(const {st} of tries.slice(0,aim==='safe'?40:28)){
        state.stages=st.map(s=>Object.assign({},s)); state.boosters={eng:null,count:0,prop:0}; const base=st.map(s=>s.prop), scale=k=>state.stages.forEach((s,i)=>{ s.prop=Math.max(.3,Math.min(1000,Math.round(base[i]*k*10)/10)); });
        let r, k=1;
        if(toOrbit){ if(best&&aim!=='safe'){ /* flying is slow, prices are quick: a rocket with rather less speed in its tanks than the best one had, and already a worse buy, is not flown */ const goal=best.ideal-350; let lo=.3, hi=2.4; for(let j=0;j<9;j++){ const mid=(lo+hi)/2; scale(mid); if(ideal()>=goal) hi=mid; else lo=mid; } scale(lo); const v=computeVehicle(); if(value(v,effectiveReliability(m,v,multi?simulateMission(m):null,crewed))>=best.s) continue; k=hi; scale(k); } const size=turns=>{ let good=0; r=judge(); for(let i=0;i<turns;i++){ const x=over(r); if(x>=0){ good=k; if(x<70) break; } const goal=ideal()-x+25; let lo=.3, hi=2.4; for(let j=0;j<11;j++){ const mid=(lo+hi)/2; scale(mid); if(ideal()>=goal) hi=mid; else lo=mid; } if(Math.abs(hi-k)<.003) break; k=hi; scale(k); r=judge(); } if(over(r)<0){ if(!good) return false; k=good; } scale(k); r=judge(); return true; };
          orbitSketch={seen:new Map(),near:null}; let fits; try{ fits=size(5); } finally{ orbitSketch=null; } if(!fits) continue; const v=r.v; if(best&&aim!=='safe'&&(v.buildCost+v.launchCost)*.97>=best.s) continue; /* sized by quick looks; now the real flights */ if(!size(3)) continue; r.dv=multi?!!(r.sim&&r.sim.ok):over(r)>=0; }
        else { r=judge(); for(let i=0;i<12&&!r.dv;i++){ k*=1.07; scale(k); r=judge(); } if(!r.dv) continue; for(let i=0;i<8;i++){ scale(k*.965); const q=judge(); if(!q.dv||!q.ok) break; k*=.965; } scale(k); r=judge(); }
        for(let i=0;i<3&&!r.ok&&state.stages[0].count<BENCH_MAX_ENGINES;i++){ state.stages[0].count++; r=judge(); if(toOrbit) r.dv=over(r)>=0&&(!multi||r.sim.ok); } if(!r.dv||!r.ok) continue; if(r.v.liftoff>cap){ heavy=true; continue; } const odds=effectiveReliability(m,r.v,r.sim,crewed), s=value(r.v,odds);
        if(!best||s<best.s) best={s,odds,ideal:ideal(),cost:r.v.buildCost,dv:r.v.totalDv,twr:r.v.twr,liftoff:r.v.liftoff,stages:state.stages.map(x=>Object.assign({},x)),boosters:{eng:null,count:0,prop:0},...(ride?{transfer:ride.transfer,descent:ride.descent,ascent:ride.ascent,powerSource:ride.powerSource}:null)};
      } }
  } finally{ orbitSketch=null; Object.assign(state,keep); }
  return best?Object.assign({ok:true,missionId:m.id},best):{ok:false,why:heavy?'Every rocket that could do it is too heavy for your pad. Strengthen the pad, or find better engines.':'Nothing you can build today gets there. It needs a better engine.'};
}
function rocketDesignApply(aim){
  if(!guardOrdinaryAction('Vehicle redesign')) return false; const d=rocketDesign(curMission(),aim); if(!d.ok){ if(hangarBuilding()) hangarSay(d.why); else announceAction(d.why); return false; }
  benchTakeOver(); state.stages=d.stages; state.boosters=d.boosters; state.outside=null; for(const k of ['transfer','descent','ascent','powerSource']) if(d[k]) state[k]=d[k]; benchBuild(); render(); if(hangarBuilding()) hangarAfter(`${d.stages.length===1?'One stage':d.stages.length+' stages'}, ${fM(d.cost)}, ${Math.round(d.odds*100)}% odds. Undo brings yours back. `); return true;
}
