// OV-P2: the rockets the game itself draws up, and what each costs. Appended after harness.js + build/game.js:
//   node build.js && cat tests/harness.js build/game.js tools/orbit-designs.js > /tmp/od.js && node /tmp/od.js
{ newGame('engineer'); state.successes=6; state.money=1e5; const rows=[];
  const know=f=>{ for(const r of RESEARCH) if(f(r)){ state.research[r.id]=true; const e=r.effect||{}; if(e.engine) state.unlocked[e.engine]=true; if(e.engines) e.engines.forEach(x=>state.unlocked[x]=true); if(e.sigma) state.sigma=Math.min(state.sigma,e.sigma); } };
  const look=(id,era)=>{ state.activeMission=id; const m=curMission(), at=Date.now(), d=rocketDesign(m,'value'), ms=Date.now()-at; if(!d.ok){ rows.push([era,id,'none: '+d.why,ms+' ms']); return; }
    for(const k of ['stages','boosters','transfer','descent','ascent','powerSource']) if(d[k]) state[k]=d[k]; state.outside=null; state.build=null; const v=computeVehicle(), sim=m.profile&&!m.tanker?simulateMission(m):null;
    rows.push([era,id,state.stages.map(x=>x.count+'x'+x.eng+' '+x.prop+'t').join(' + '),'TWR '+v.twr.toFixed(2),v.liftoff.toFixed(0)+' t','build '+v.buildCost.toFixed(2),'launch '+v.launchCost.toFixed(2),'pays '+m.payout,'odds '+Math.round(d.odds*100),'dv '+Math.round(v.totalDv)+' '+(sim?sim.ok:v.totalDv>=effectiveReqDv(m)),ms+' ms']); };
  const E=(process.env.ERAS||'0,1,2,3,5,9').split(',').map(Number); if(E.includes(0)) for(const id of ['first_flight','reach_space','reentry_test','first_sat']) look(id,0);
  for(const era of E.filter(x=>x)){ know(r=>(r.eraMin||0)<=era); if(era===9) for(const e in ENGINES) state.unlocked[e]=true; for(const id of ['first_sat','crew_orbit','multi_day','tanker_leo','luna_orbit','luna_landing','mars_landing']) if(MISSIONS.some(m=>m.id===id)) look(id,era); }
  console.log(rows.map(r=>r.join(' | ')).join('\n')); process.exit(0); }
