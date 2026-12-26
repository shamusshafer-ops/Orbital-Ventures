// OV-P1: the new flight model against real rockets, against itself, and beside the game. Appended after harness.js + build/game.js.
let pass=0, fail=0; const check=(n,ok,x)=>{ if(ok) pass++; else { fail++; console.log('FAIL: '+n+(x==null?'':' ('+x+')')); } }, within=(n,x,lo,hi)=>check(n,x>=lo&&x<=hi,Math.round(x*100)/100), disc=d=>Math.PI/4*d*d;

// ---------- the air: US Standard Atmosphere 1976 ----------
for(const [h,rho,p] of [[0,1.225,101325],[5000,.73643,54048],[11000,.36480,22700],[20000,.08891,5529],[50000,1.0269e-3,79.78]]){ const a=fmAir(h); within('density at '+h,a.rho/rho,.995,1.005); within('pressure at '+h,a.p/p,.995,1.005); }
within('speed of sound at sea level',fmAir(0).a,340,340.6); { let ok=true, was=9; for(let h=0;h<620000;h+=500){ const d=fmAir(h).rho; if(d>was||!(d>=0)) ok=false; was=d; } check('air only thins with height',ok); } within('no jump where the tables meet',fmAir(85999).rho/fmAir(86001).rho,.97,1.03);

// ---------- laws ----------
const ball={payload:1000,stages:[{prop:9000,dry:1000,thrustSL:4e5,thrustVac:4e5,ispSL:300,ispVac:300,area:0}]};
{ const f=fmFly(ball,{kick:0,spin:0}), s=f.sum; within('the engine gives what the rocket equation says',s.engine/(300*FM_G0*Math.log(11000/2000)),.99999,1.00001); check('no air, no drag',s.drag===0);
  const g=fmFly(ball,{kick:6}), t=g.sum; within('speed gained is engine less the losses',g.air/(t.engine-t.gravity-t.drag-t.steering),.9999,1.0001); check('the same flight every time',JSON.stringify(fmFly(ball,{kick:6}))===JSON.stringify(g)); }
{ const heavy={payload:1000,stages:[Object.assign({},ball.stages[0],{thrustSL:5e4,thrustVac:5e4})]}, f=fmFly(heavy,{kick:0,spin:0}); check('too weak at first, it stands on the pad until it is light enough',f.end==='ground'&&f.points.find(p=>p.alt>1).t>5); const dead={payload:9e4,stages:heavy.stages}; check('and never leaves it if it is too heavy',fmFly(dead,{kick:0}).end==='pad'); }

// ---------- V-2 ----------
const v2={payload:1000,stages:[{prop:8800,dry:3000,thrustSL:249e3,thrustVac:290e3,ispSL:203,ispVac:239,area:disc(1.65)}]};
within('V-2 range, km (real: about 320)',fmBestHop(v2,'range',{spin:0}).range/1000,290,370); within('V-2 straight up, km (real: 174 to 206)',fmFly(v2,{kick:0,spin:0}).apex/1000,170,210);

// ---------- Saturn V, Apollo 11 ----------
{ const f=fmBestAscent({payload:50600,stages:[{prop:2110e3,dry:136e3,thrustSL:33850e3,thrustVac:38850e3,ispSL:263,ispVac:304,area:disc(10.1),gLimit:4},{prop:444e3,dry:40.1e3,thrustSL:2430e3,thrustVac:5115e3,ispSL:200,ispVac:421,area:disc(10.1)},{prop:106.6e3,dry:11.7e3,thrustSL:486e3,thrustVac:902e3,ispSL:200,ispVac:421,area:disc(6.6)}]});
  check('Saturn V reaches its parking orbit',f.ok); within('greatest air pressure, kPa (real: 35)',f.maxQ/1000,30,40); within('at, s (real: 83)',f.maxQAt,72,92); within('first stage drops, km (real: 67)',f.events[0].alt/1000,54,75); within('first stage drops, s (real: 162)',f.events[0].t,150,170); within('mass in orbit, t (real: 135)',f.massEnd/1000,128,146); }

// ---------- Falcon 9, thrown away ----------
const f9=p=>({payload:p,stages:[{prop:411e3,dry:24.1e3,thrustSL:7607e3,thrustVac:8227e3,ispSL:282,ispVac:311,area:disc(5.2),gLimit:4.5},{prop:107.5e3,dry:4e3,thrustSL:4e5,thrustVac:981e3,ispSL:150,ispVac:348,area:disc(5.2)}]});
{ const f=fmBestAscent(f9(22800),{orbit:200000}); check('Falcon 9 lifts its stated 22.8 t',f.ok); within('with little to spare, m/s',f.margin,0,500); check('and not 27 t',!fmBestAscent(f9(27000),{orbit:200000}).ok); within('a round orbit, km',f.orbit.apogee/1000-f.orbit.perigee/1000,0,5);
  const fine=fmFly(f9(22800),Object.assign({},f.plan,{dt:.0625})); within('a step four times finer changes it by, m/s',Math.abs(fine.margin-f.margin),0,10); check('launching with the Earth’s turn helps',fmBestAscent(f9(22800),{orbit:200000,spin:0}).margin<f.margin-250); }
{ const p=Object.assign(f9(22800),{boosters:{prop:4e5,dry:22e3,thrustSL:7607e3,thrustVac:8227e3,ispSL:282,ispVac:311,area:disc(3.7)}}), f=fmFly(p,{kick:5,orbit:200000}), b=f.events.find(e=>e.kind==='booster'), s=f.events.find(e=>e.kind==='stage'); check('boosters burn beside the core and drop first',b&&s&&b.t<s.t&&s.t<170); }

// ---------- the cover and what is fixed outside ----------
{ const base=f9(20000), m=v=>fmBestAscent(v,{orbit:200000}), a=m(base), side=n=>{ const v=f9(20000); v.stages[0].side=n; return m(v).margin; }; check('parts fixed outside cost speed',side(6)<a.margin-5); check('and more of them cost more',side(12)<side(6)-5);
  const hood=Object.assign(f9(20000),{fairing:{mass:1900}}), h=m(hood), inside=m(f9(21900)); const e=h.events.find(x=>x.kind==='fairing'); check('the cover falls away in thin air',e&&e.alt>85000&&e.alt<180000,e&&e.alt); check('so its weight costs less than cargo would',h.margin<a.margin&&h.margin>inside.margin+50); }

// ---------- OV-P2: it decides ----------
newGame('engineer'); state.activeMission='first_flight'; { const v=computeVehicle(), m=curMission(); check('a flight that comes back down is flown too',v.flown&&!v.toOrbit&&/peaks/.test(orbitClimbHTML(v))&&'spin' in flightPhysicsSpec(m,v)); }
for(const r of RESEARCH) if((r.eraMin||0)<=1){ state.research[r.id]=true; const e=r.effect||{}; if(e.engine) state.unlocked[e.engine]=true; if(e.engines) e.engines.forEach(x=>state.unlocked[x]=true); }
state.successes=6; state.money=1e4;
for(const id of ['first_sat','crew_orbit']){ state.activeMission=id; const m=curMission(), d=rocketDesign(m,'value'); state.stages=d.stages; state.boosters=d.boosters; state.outside=d.outside||null; const v=computeVehicle(), s=orbitSolve(flightPhysicsSpec(m,v,{})), f=fmFly(fmVehicleOf(flightPhysicsSpec(m,v,{})),s.plan);
  check(id+': the Δv shown is what the flight had to spare, less the reserve',Math.abs(v.totalDv-ORBIT_DV+ORBIT_RESERVE-f.margin)<1e-6&&f.ok); check(id+': enough for the job, and not much more',v.totalDv>=effectiveReqDv(m)&&v.totalDv<effectiveReqDv(m)+400,v.totalDv); check(id+': the game lets it fly',canQueue(m,v,null).why!=='Δv shortfall');
  const P=cape3dTrajectoryPlan(flightPhysicsSpec(m,v),{isOrbital:true,reqDv:m.reqDv}), end=P.points[P.points.length-1]; check(id+': the climb on screen is that flight',Math.abs(P.burnoutTime-flyRecord(flightPhysicsSpec(m,v),null).burnout)<1e-6&&end.altitudeKm>180&&end.altitudeKm<215&&Math.abs(vehicleMaxQ(m,v)-P.maxQKpa)<P.maxQKpa*.2,end.altitudeKm);
  check(id+': on screen only real parts drop away, and the engine is dark while it coasts',P.stageEvents.every(e=>['stage','booster','tank'].includes(e.kind))&&P.stageEvents.length===v.sm.length-1&&P.waits.every(w=>cape3dStagingThrottle(P,(w.a+w.b)/2).throttle===0&&cape3dStagingThrottle(P,w.b+2).throttle===1));
  { const U=t=>cape3dUnwarpAscentTime(P,t); let up=true; for(let u=0,t=-1;u<=1;u+=.01){ const x=cape3dWarpAscentTime(P,u); if(x<t) up=false; t=x; } check(id+': the clock runs forward, and a long coast passes quickly',up&&Math.abs(cape3dWarpAscentTime(P,1)-P.burnoutTime)<1e-6&&P.waits.every(w=>U(w.b-2)-U(w.a+4)<.2),P.waits.map(w=>U(w.b-2)-U(w.a+4))); }
  const h=orbitClimbHTML(v); check(id+': the bench tells how it went',/it reaches orbit/.test(h)&&/<svg/.test(h)&&!/NaN|undefined|Infinity/.test(h)); const was=JSON.stringify(v); check(id+': the same every time',JSON.stringify(computeVehicle())===was);
  const p=state.stages.map(x=>x.prop); state.stages.forEach(x=>x.prop*=.8); const w=computeVehicle(); check(id+': with a fifth less fuel it falls short, and the game says so',w.totalDv<effectiveReqDv(m)&&canQueue(m,w,null).why==='Δv shortfall',w.totalDv); state.stages.forEach((x,i)=>x.prop=p[i]); }
{ state.activeMission='first_sat'; const m=curMission(), dv=()=>computeVehicle().totalDv, a=dv(); state.outside={parts:[{uid:'x1',def:'fin_delta',st:0,a:0,y:0,n:8,k:1.6}]}; const b=dv(), side=flightPhysicsSpec(m,computeVehicle(),{}).side; check('fins you fix on reach the flight',side[0]>0&&b<a-10,a-b); state.outside=null; state.parts.fairing='none'; { const w=lvPayload(m); state.parts.fairing='standard'; check('the cover weighs about a twelfth of the cargo, and is dropped on the way',Math.abs(lvPayload(m)-w-m.payload*.08)<.002&&Math.abs(flightPhysicsSpec(m,computeVehicle(),{}).fairingMass-m.payload*.08)<.002); state.parts.fairing='none'; } check('flying without a cover changes the climb',Math.abs(dv()-a)>5); { const s=flightPhysicsSpec(m,computeVehicle(),{}), f=n=>orbitSolve(Object.assign({},s,{nose:n})).margin; check('a bare cargo of the same weight does worse',f('none')<f('standard')-5); } state.parts.fairing='standard'; check('and taking it all back gives the same rocket',dv()===a);
  check('a steep orbit gets less from the Earth’s turn',padSpin({inclination:65})<padSpin({})*.6); state.stages=[{eng:'a4',count:1,prop:5,dia:1}]; check('a hopeless rocket is not flown, and says so',computeVehicle().totalDv<9000&&/far too little/.test(orbitClimbHTML(Object.assign(computeVehicle(),{twr:2})))); }
console.log(`${pass}/${pass+fail} checks passed`); process.exit(fail?1:0);
