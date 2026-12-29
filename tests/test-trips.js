// OV-C5.6 — the trip to Mars is chosen, designed for, launched and flown. Appended after harness.js + build/game.js.
let pass=0, fail=0; const check=(n,c,x)=>{ if(c) pass++; else { fail++; console.log('FAIL:',n,x===undefined?'':x); } }, near=(a,b,e)=>Math.abs(a-b)<=e;
const on=(y,m,d)=>absDayOf(y,m-1,d-1), M=id=>missionById(id), go=(y,id)=>{ newGame('engineer'); state.year=y; state.month=0; state.windows={}; state.activeMission=id; };
/* --- the planets are where they were --- */
{ const lon=(id,d)=>((planetHelio(id,d).theta/D2R)%360+360)%360, apart=(a,b)=>Math.abs(((a-b)%360+540)%360-180);
  check('Earth faces the September equinox on 23 Sep 1970', apart(lon('earth',on(1970,9,23)),0)<.5, lon('earth',on(1970,9,23)));
  check('Mars stood opposite the Sun on 10 Aug 1971', apart(lon('mars',on(1971,8,10)),lon('earth',on(1971,8,10)))<2);
  check('and on 25 Oct 1973', apart(lon('mars',on(1973,10,25)),lon('earth',on(1973,10,25)))<2);
  check('Jupiter stood opposite the Sun on 21 April 1970', apart(lon('jupiter',on(1970,4,21)),lon('earth',on(1970,4,21)))<4, apart(lon('jupiter',on(1970,4,21)),lon('earth',on(1970,4,21)))); }
/* --- the path really joins the two planets --- */
{ const a=tripBody('earth',on(1971,5,30)), b=tripBody('mars',on(1971,5,30)+168), p=tripPath(a.r,b.r,168); let r=a.r, v=p.v1; const N=8000,h=168/N, g=r=>{ const q=-TRIP_MU/Math.pow(tripLen(r),3); return r.map(x=>x*q); };
  for(let i=0;i<N;i++){ const g0=g(r), v2=v.map((x,k)=>x+g0[k]*h/2); r=r.map((x,k)=>x+v2[k]*h); const g1=g(r); v=v2.map((x,k)=>x+g1[k]*h/2); }
  check('a ship let go on this path meets Mars', tripLen(r.map((x,k)=>x-b.r[k]))*149597870<20000, tripLen(r.map((x,k)=>x-b.r[k]))*149597870);
  const c3=Math.pow(tripGap(p.v1,a.v)/1000,2); check('Mariner 9’s launch energy is about right', c3>7&&c3<12, c3);
  check('a leaving burn from low orbit', near(tripLeaveBurn(3000),3600,60), tripLeaveBurn(3000)); }
/* --- the kinds of trip --- */
check('kinds', ['mars_flyby','mars_orbit','mars_landing','astrobiology'].map(i=>tripKind(M(i))).join()==='flyby,round,round,round'&&tripKind(M('luna_landing'))===null&&tripKind(null)===null);
go(1968,'mars_orbit');
{ const w=windowsFor('mars_orbit'); check('real openings, 1969 and 1971', w[0].abs>on(1969,1,1)&&w[0].abs<on(1969,5,15)&&w[1].abs>on(1971,4,15)&&w[1].abs<on(1971,7,1), w.map(x=>dayToDate(x.abs)).join());
  const T=tripTerms(M('mars_orbit')), l=tripChoices(w[1].abs,T); check('more fuel always buys fewer days', l.length>5&&l.every((t,i)=>!i||t.days<l[i-1].days&&t.need>=l[i-1].need));
  check('burns add up', l.every(t=>near(t.need,t.leave+t.stop+t.home,2)&&t.days===t.out+t.wait+t.back));
  check('every trip comes home slowly enough for a heat shield', l.every(t=>{ const r=tripRow('b',t.abs+t.out+t.wait); return r.stop[(t.back-110)/10]<=TRIP_ENTRY; }));
  check('the day chosen is about the cheapest of its opening', [-60,-30,30,60].every(d=>tripLeast(w[1].abs+d,T)>=tripLeast(w[1].abs,T)));
  check('the bar and the list agree', near(tripLeast(w[1].abs,T),l[0].need,3), tripLeast(w[1].abs,T)+' '+l[0].need);
  const f=tripWindows(M('mars_flyby'),absDay(),1)[0].trip; check('a flyby is free at Mars and takes about two years', f.wait===0&&f.home<250&&f.days>600&&f.days<820&&f.leave>4000, JSON.stringify(f)); }
/* --- the chosen trip is the mission --- */
{ go(1968,'mars_orbit'); const m=M('mars_orbit'), T=tripTerms(m), d=windowsFor(m.id)[1].abs, l=tripChoices(d,T), slow=l[0], fast=l[l.length-1], a0=JSON.stringify(state); tripWindows(m,absDay(),3); curMission(); simulateMission(m); tripCardHTML(); tripView(m); check('looking changes nothing', JSON.stringify(state)===a0);
  const legs=()=>curMission().profile.map(x=>x.dv).join(); commitTrip(m.id,slow); const A=legs(), foodA=lifeSupport(curMission(),0).consumables, dA=curMission().days; check('burns, coasts and days come from the trip', A===['9400',slow.leave,slow.stop,slow.home].join()&&dA===slow.days&&curMission().profile[2].coastDays===slow.out&&curMission().profile[3].coastDays===slow.wait);
  commitTrip(m.id,fast); check('a faster trip burns more', simulateMission(m).legs.slice(1).reduce((s,x)=>s+x.dv,0)>slow.need+500&&legs()!==A); check('and packs less food', lifeSupport(curMission(),0).consumables<foodA, foodA);
  check('a plain mission from the list is flown on the trip too', simulateMission(m).legs[1].dv===fast.leave&&launchCommitmentQuote(m,computeVehicle(),simulateMission(m),false).missionDays===fast.days);
  check('a copy made for another purpose is left alone', simulateMission(Object.assign({},m,{days:10})).legs[1].dv===3600);
  check('pay does not depend on the day', state.committedWindow.quality===1); check('a day that has passed is refused', commitTrip(m.id,Object.assign({},slow,{abs:absDay()-5}))===false&&state.committedWindow.trip.days===fast.days);
  cancelWindow(); check('with nothing chosen, the next good trip stands in', curMission().trip.abs===windowsFor(m.id)[0].abs); }
/* --- research --- */
{ go(1968,'mars_orbit'); const m=M('mars_orbit'), w0=windowsFor(m.id)[1]; state.research.aerocapture=true; const w1=windowsFor(m.id)[1]; check('aerocapture changes the trips worth taking', w1.terms!==w0.terms&&w1.trip.need<w0.trip.need-300, w0.trip.need+' '+w1.trip.need);
  state.committedWindow={missionId:m.id,abs:w1.abs,quality:1,trip:w1.trip}; check('and is not counted twice', simulateMission(m).legs[2].dv===Math.round(w1.trip.stop*.3)); }
/* --- a cargo offer asked before it is listed --- */
{ go(1968,'mars_orbit'); state.windows={}; const b=CONTRACT_ARCHETYPES.find(a=>a.kind==='mars_cargo').build(3), o=Object.assign({id:'pc_77',proc:true},b); windowsFor('pc_77'); state.contractOffers=[o]; const w=windowsFor('pc_77'); check('cargo goes one way on a trip of its own', !!w[0].trip&&w[0].trip.back===0&&w[0].trip.days===w[0].trip.out); }
/* --- the ship in flight --- */
{ go(1968,'mars_orbit'); const t=windowsFor('mars_orbit')[1].trip, at=(id,d)=>tripBodyAt(id,d), miss=(a,b)=>tripLen(a.map((x,k)=>x-b[k])); check('leaves Earth, meets Mars, waits, comes home', miss(tripShip(t,0).r,at('earth',t.abs))<1e-6&&miss(tripShip(t,t.out).r,at('mars',t.abs+t.out))<1e-3&&miss(tripShip(t,t.out+t.wait).r,at('mars',t.abs+t.out+t.wait))<1e-3&&miss(tripShip(t,t.days).r,at('earth',t.abs+t.days))<1e-3);
  check('phases', tripShip(t,5).phase==='out'&&tripShip(t,t.out+5).phase==='wait'&&tripShip(t,t.days-5).phase==='back'); let jump=0; for(let d=1;d<t.days;d++) jump=Math.max(jump,miss(tripShip(t,d).r,tripShip(t,d-1).r)); check('it never jumps', jump<.03, jump);
  const m=tripMission(M('mars_orbit'),t); state.year=1971; state.month=6; const rec=registerFlight(m,3,'h1',t.days,{m}); check('the flight keeps its trip, from the day it left', rec.trip&&rec.trip.out===t.out&&rec.trip.abs===rec.launchAbs&&rec.launchAbs!==t.abs, JSON.stringify(rec.trip));
  rec.deferred=true; const A=worldFlight(rec), T1=(rec.launchAbs+t.out+1)*86400, p=A.at(T1), q=worldBody('mars',T1); check('the map draws it at Mars once it gets there', Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<6e9);
  const back=JSON.parse(JSON.stringify(state)).activeFlights[0]; check('and it survives a save', back.trip.days===t.days); }
/* --- the planner page --- */
{ go(1968,'mars_orbit'); const m=M('mars_orbit'), v=tripView(m); check('the bench rocket is judged', v.rk.kind==='bench'&&!v.fit.ok&&/Choose/.test(tripVerdict(v)[0])); check('says what limits it', /The ship/.test(tripLimit(v))); openPlan(); renderTripCard(); check('a trip can be chosen before the rocket is good enough', /onclick="tripChoose\(\)">Choose this trip/.test($('tripA').innerHTML), $('tripA').innerHTML); closeWorld(); check('page draws', /Plan the trip: Mars Orbit/.test(tripCardHTML()));
  state.activeMission='luna_landing'; check('no planner for the Moon', tripCardHTML()===''); }
/* --- old saves --- */
{ const s={windows:{a:1},committedWindow:{missionId:'mars_orbit',abs:9000,quality:1}}; migrateEphemerisWindows(s,91); check('an old booking is dropped', s.committedWindow===null&&!s.windows.a); const t={windows:{},committedWindow:{missionId:'mars_orbit',abs:9000,trip:{days:1}}}; migrateEphemerisWindows(t,91); check('a new one is kept', !!t.committedWindow); }
console.log(`trips: ${pass}/${pass+fail}`); if(fail) process.exitCode=1;
