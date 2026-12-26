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

// ---------- beside the game ----------
newGame('engineer'); state.activeMission='first_flight'; render(); // the first redraw sets its own tab flags
{ const m=curMission(), v=computeVehicle(), was=JSON.stringify(state), rel=v.reliability; let h=flightCompareHTML(); check('it is offered',/Fly this rocket in the new model/.test(h)&&/changes nothing in the game/.test(h)); const key=h.match(/flightCompareRun\('(\w+)'\)/)[1]; flightCompareRun(key); h=flightCompareHTML(); check('it answers',/It climbs to/.test(h)&&/<svg/.test(h)&&!/NaN|undefined|Infinity/.test(h));
  check('the game is untouched',JSON.stringify(state)===was&&computeVehicle().reliability===rel); state.stages[0].prop+=1; check('a changed rocket asks again',/flightCompareRun/.test(flightCompareHTML())); }
{ for(const r of RESEARCH) if((r.eraMin||0)<=1){ state.research[r.id]=true; const e=r.effect||{}; if(e.engine) state.unlocked[e.engine]=true; if(e.engines) e.engines.forEach(x=>state.unlocked[x]=true); }
  for(const id of ['first_sat','crew_orbit']){ state.activeMission=id; const m=curMission(), d=rocketDesign(m,'value'); state.stages=d.stages; state.boosters=d.boosters; const c=flightCompare(flightCompareInput(m,computeVehicle())), t=flightCompareText(c); check(id+': the game’s own design reaches orbit in the new model too',c.next>0&&/It reaches orbit/.test(t),c.next); check(id+': and says so in numbers',!/NaN|undefined|Infinity/.test(t)); }
  check('a steep orbit gets less from the Earth’s turn',padSpin({inclination:65})<padSpin({})*.6); }
console.log(`${pass}/${pass+fail} checks passed`); process.exit(fail?1:0);
