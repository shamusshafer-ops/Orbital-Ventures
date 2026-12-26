// OV-P1: what the new flight model says about the rockets the game itself would draw up, beside what the game says now.
// Appended after harness.js + build/game.js:  cat tests/harness.js build/game.js tools/flight-compare.js > /tmp/fc.js && node /tmp/fc.js
{ newGame('engineer'); state.successes=6; state.money=1e5;
  const know=f=>{ for(const r of RESEARCH) if(f(r)){ state.research[r.id]=true; const e=r.effect||{}; if(e.engine) state.unlocked[e.engine]=true; if(e.engines) e.engines.forEach(x=>state.unlocked[x]=true); if(e.sigma) state.sigma=Math.min(state.sigma,e.sigma); } };
  const rows=[], look=(id,era)=>{ state.activeMission=id; const m=curMission(); if(!m) return; const d=rocketDesign(m,'value'); if(!d.ok){ rows.push([era,id,'no design: '+d.why]); return; }
    for(const k of ['stages','boosters','transfer','descent','ascent','powerSource']) if(d[k]) state[k]=d[k]; state.outside=null; state.build=null;
    const v=computeVehicle(), at=Date.now(), c=flightCompare(flightCompareInput(m,v)), f=c.f, s=f.sum;
    rows.push([era,id,state.stages.map(x=>x.count+'x'+x.eng+' '+x.prop+'t').join(' + '),'TWR '+v.twr.toFixed(2),'game '+c.now,c.orbit?'new '+(c.crash?'crash':c.next)+(c.turn?' after '+c.turn.toFixed(0)+' for the tilt':''):'up '+(c.up.apex/1000).toFixed(0)+' km, far '+(f.range/1000).toFixed(0)+' km',`engine ${s.engine.toFixed(0)} gravity ${s.gravity.toFixed(0)} drag ${s.drag.toFixed(0)} steer ${s.steering.toFixed(0)}`,`q ${(f.maxQ/1000).toFixed(0)} g ${f.maxG.toFixed(1)} kick ${f.plan.kick.toFixed(1)} coast ${(f.plan.coast||0).toFixed(0)}`,(Date.now()-at)+' ms']); };
  for(const id of ['first_flight','sounding','reach_space','high_alt','reentry_test']) look(id,0);
  for(const era of [1,2,3,5,9]){ know(r=>(r.eraMin||0)<=era); if(era===9) for(const e in ENGINES) state.unlocked[e]=true; for(const id of ['first_astro','first_sat','crew_orbit','multi_day','tanker_leo','luna_orbit','luna_landing','mars_landing']) if(MISSIONS.some(m=>m.id===id)) look(id,era); }
  console.log(rows.map(r=>r.join(' | ')).join('\n')); process.exit(0); }
