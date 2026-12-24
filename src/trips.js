/* ---------- OV-C5.6: planning a trip to Mars ----------
   A trip is the launch day, the days out, the wait and the days home. Its burns come from the planets' real positions, and once chosen it IS the
   mission: withTrip() puts its burns, coasts and days into the mission that is designed for, quoted, launched and flown.
   All pure except commitTrip(). Days are on a five-day grid, so every table can be kept and shared. */
const TRIP_STEP=5, TRIP_OUT=[110,440], TRIP_BACK=[110,640], TRIP_WAIT=[30,620], TRIP_ENTRY=13000, TRIP_ENTRY_FLYBY=13500, TRIP_HORIZON=1600;
const TRIP_AU_MS=149597870700/86400, TRIP_MU=4*Math.PI*Math.PI/(GAME_YEAR_DAYS*GAME_YEAR_DAYS); /* Sun, in AU and days, matching planetPeriodDays() */
const TRIP_GM_EARTH=3.986e14, TRIP_GM_MARS=4.2828e13, TRIP_R_LEO=6.678e6, TRIP_R_MARS=3.79e6, TRIP_A_MARS=20.43e6; /* leave from 300 km; stop in a loose one-day orbit at Mars */
const TRIP_TI=(TRIP_OUT[1]-TRIP_OUT[0])/10+1, TRIP_TB=(TRIP_BACK[1]-TRIP_BACK[0])/10+1, tripTof=j=>110+j*10;
const _tripPos=new Map(), _tripRows=new Map(), _tripBest=new Map();
const tripKeep=(map,key,make,max)=>{ let v=map.get(key); if(v===undefined){ if(map.size>=max) map.clear(); v=make(); map.set(key,v); } return v; };

/* --- where things are: AU, x and y in the plane of Earth's orbit, z above it --- */
function tripBodyAt(id,d){ const el=ORBITAL_ELEMENTS[id], p=planetHelio(id,d), u=p.theta-el.node*D2R, i=el.inc*D2R, cn=Math.cos(el.node*D2R), sn=Math.sin(el.node*D2R), cu=Math.cos(u), su=Math.sin(u)*Math.cos(i); return [p.r*(cn*cu-sn*su),p.r*(sn*cu+cn*su),p.r*Math.sin(u)*Math.sin(i)]; }
function tripBody(id,d){ return tripKeep(_tripPos,id+d,()=>{ const a=tripBodyAt(id,d-.05), b=tripBodyAt(id,d+.05); return {r:tripBodyAt(id,d),v:a.map((x,k)=>(b[k]-x)/.1)}; },20000); }
const tripLen=v=>Math.hypot(v[0],v[1],v[2]), tripGap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*TRIP_AU_MS;
/* The one path around the Sun from r1 to r2 in `tof` days, the way the planets turn, in less than one lap. */
function tripPath(r1,r2,tof){
  const R1=tripLen(r1), R2=tripLen(r2); let th=Math.acos(clampA((r1[0]*r2[0]+r1[1]*r2[1]+r1[2]*r2[2])/(R1*R2),-1,1)); if(r1[0]*r2[1]-r1[1]*r2[0]<0) th=2*Math.PI-th;
  const A=Math.sin(th)*Math.sqrt(R1*R2/(1-Math.cos(th))); if(!(Math.abs(A)>1e-6)) return null;
  let c=0,s=0,y=0; const time=z=>{ if(z>1e-6){ const q=Math.sqrt(z); c=(1-Math.cos(q))/z; s=(q-Math.sin(q))/(q*z); } else if(z<-1e-6){ const q=Math.sqrt(-z); c=(Math.cosh(q)-1)/-z; s=(Math.sinh(q)-q)/(q*-z); } else { c=.5; s=1/6; }
    y=R1+R2+A*(z*s-1)/Math.sqrt(c); return y<0?-1:(Math.pow(y/c,1.5)*s+A*Math.sqrt(y))/Math.sqrt(TRIP_MU); };
  let lo=-60, hi=39.47, fl=time(lo)-tof, fh=time(hi)-tof, z=0, f=0; if(fl>0||fh<0) return null;
  for(let i=0;i<60;i++){ z=i<4||i%3===2?(lo+hi)/2:lo-fl*(hi-lo)/(fh-fl); f=time(z)-tof; if(Math.abs(f)<.005) break; if(f<0){ lo=z; fl=f; } else { hi=z; fh=f; } }
  if(Math.abs(f)>.05||!(y>0)) return null; const F=1-y/R1, G=A*Math.sqrt(y/TRIP_MU), D=1-y/R2;
  return {v1:r1.map((x,k)=>(r2[k]-F*x)/G), v2:r1.map((x,k)=>(D*r2[k]-x)/G)};
}
/* Speed far from a planet to the burn made close to it, and back. */
const tripLeaveBurn=v=>Math.sqrt(v*v+2*TRIP_GM_EARTH/TRIP_R_LEO)-Math.sqrt(TRIP_GM_EARTH/TRIP_R_LEO);
const tripMarsBurn=v=>Math.sqrt(v*v+2*TRIP_GM_MARS/TRIP_R_MARS)-Math.sqrt(TRIP_GM_MARS*(2/TRIP_R_MARS-1/TRIP_A_MARS));
const tripEntry=v=>Math.sqrt(v*v+2*TRIP_GM_EARTH/6.5e6);
/* One day's legs. `out`: burns to leave and to stop. `back`: the burn to come home, or 1e5 when it would arrive too fast for a heat shield. */
function tripRow(kind,d){ return tripKeep(_tripRows,kind+d,()=>{
  const out=kind==='o', n=out?TRIP_TI:TRIP_TB, a=tripBody(out?'earth':'mars',d), go=new Float64Array(n).fill(1e5), stop=new Float64Array(n).fill(1e5), vin=out?new Array(n):null;
  for(let j=0;j<n;j++){ const b=tripBody(out?'mars':'earth',d+tripTof(j)), p=tripPath(a.r,b.r,tripTof(j)); if(!p) continue; const v1=tripGap(p.v1,a.v), v2=tripGap(p.v2,b.v);
    if(out){ go[j]=tripLeaveBurn(v1); stop[j]=tripMarsBurn(v2); vin[j]=p.v2.map((x,k)=>(x-b.v[k])*TRIP_AU_MS); } else { go[j]=tripMarsBurn(v1); stop[j]=tripEntry(v2); } }
  let home=1e5; if(!out) for(let j=0;j<TRIP_TI;j++) if(stop[j]<=TRIP_ENTRY&&go[j]<home) home=go[j]; /* only trips up to 440 days: a longer one is never better after a wait */
  return {go,stop,vin,home}; },6000); }

/* --- the kinds of trip --- */
function tripKind(m){
  if(!m||!m.window||!m.profile||missionTargetBody(m.id)!=='mars'&&m.body!=='mars') return null; const has=n=>m.profile.some(l=>l.name===n);
  return !has('Trans-Mars Injection')?null:has('Trans-Earth Injection')?'round':has('Mars Orbit Insertion')?'oneway':m.crew>0?'flyby':'oneway';
}
/* Whose dates a planet's own card and map talk about: the job in hand when it goes there, else the first trip listed. */
function bodyTripMission(bodyId){ const l=bodyMissions(bodyId).filter(m=>tripKind(m)); return l.find(m=>m.id===state.activeMission)||l[0]||null; }
/* What a company still has to burn for: aerocapture brakes in the air, and fuel made on Mars covers the way home. */
function tripTerms(m){ const f=ISRU_FREE_LEG[m.id], made=f&&f.leg==='Trans-Earth Injection'&&state.research[f.research]; return {kind:tripKind(m),stop:!m.profile.some(l=>l.name==='Mars Orbit Insertion')?0:state.research.aerocapture?.3:1,home:made?0:1}; }
const tripTermsKey=t=>t.kind+t.stop+t.home;
/* Passing Mars bends the path for free, up to a limit; a burn at the closest point does the rest. */
function tripSwing(a,c){ const A=tripLen(a), C=tripLen(c), rp=3.69e6, turn=Math.acos(clampA((a[0]*c[0]+a[1]*c[1]+a[2]*c[2])/(A*C),-1,1)), free=Math.asin(1/(1+rp*A*A/TRIP_GM_MARS))+Math.asin(1/(1+rp*C*C/TRIP_GM_MARS));
  return Math.abs(Math.sqrt(A*A+2*TRIP_GM_MARS/rp)-Math.sqrt(C*C+2*TRIP_GM_MARS/rp))+(turn>free?2*Math.min(A,C)*Math.sin((turn-free)/2):0); }
/* Every trip that leaves on day d, as the least fuel for each length: a list from the longest worth taking down to the shortest. */
function tripChoices(d,terms){ return tripKeep(_tripBest,tripTermsKey(terms)+d,()=>{
  const o=tripRow('o',d), by=new Map(), add=(out,wait,back,leave,stop,home)=>{ const need=leave+stop*terms.stop+home*terms.home; if(need>4e4) return; const n=out+wait+back, was=by.get(n); if(!was||need<was.need) by.set(n,{abs:d,out,wait,back,days:n,leave:Math.round(leave),stop:Math.round(stop),home:Math.round(home),need:Math.round(need)}); };
  for(let j=0;j<TRIP_TI;j++){ if(o.go[j]>3e4) continue; const out=tripTof(j), a=d+out;
    if(terms.kind==='oneway'){ add(out,0,0,o.go[j],terms.stop?o.stop[j]:0,0); continue; }
    if(terms.kind==='flyby'){ if(o.go[j]>6500) continue; const M=tripBody('mars',a); for(let k=0;k<TRIP_TB;k++){ const E=tripBody('earth',a+tripTof(k)), p=tripPath(M.r,E.r,tripTof(k)); if(!p||tripEntry(tripGap(p.v2,E.v))>TRIP_ENTRY_FLYBY) continue; add(out,0,tripTof(k),o.go[j],0,tripSwing(o.vin[j],p.v1.map((x,i)=>(x-M.v[i])*TRIP_AU_MS))); } continue; }
    for(let w=TRIP_WAIT[0];w<=TRIP_WAIT[1];w+=TRIP_STEP){ const b=tripRow('b',a+w); if(b.home>3e4) continue; for(let k=0;k<TRIP_TI;k++) if(b.stop[k]<=TRIP_ENTRY&&b.go[k]<3e4) add(out,w,tripTof(k),o.go[j],o.stop[j],b.go[k]); } }
  /* keep only trips that buy a shorter absence with more fuel */
  const L=[...by.values()].sort((a,b)=>a.need-b.need||a.days-b.days), keep=[]; let days=Infinity; for(const t of L) if(t.days<days){ keep.push(t); days=t.days; } return keep; },400); }
/* The least any trip leaving on day d needs. Cheap enough to ask of every day in the bar. */
function tripLeast(d,terms){ if(terms.kind==='flyby'){ const l=tripChoices(d,terms)[0]; return l?l.need:1e5; } const o=tripRow('o',d); let best=1e5;
  for(let j=0;j<TRIP_TI;j++){ let v=o.go[j]+o.stop[j]*terms.stop; if(v>=best) continue; if(terms.kind==='round'&&terms.home){ let h=1e5; for(let w=TRIP_WAIT[0];w<=TRIP_WAIT[1];w+=TRIP_STEP) h=Math.min(h,tripRow('b',d+tripTof(j)+w).home); v+=h; } if(v<best) best=v; } return best; }
const tripGrid=d=>Math.ceil(d/TRIP_STEP)*TRIP_STEP;
/* "Least fuel", without spending months of a crew's life to save the last few metres a second. */
const TRIP_DAY_WORTH=1;
function tripBest(d,terms){ return tripChoices(d,terms).reduce((a,t)=>!a||t.need+t.days*TRIP_DAY_WORTH<a.need+a.days*TRIP_DAY_WORTH?t:a,null); }
/* The best launch day of each opening from `from` on, in the {abs, quality} shape every window reader uses. Pay no longer depends on it. */
const _tripWindows=new Map(), _tripOpen=[];
/* When Mars comes round, kept: the search is long and this is asked on every redraw. */
function tripOpenings(from,count){ while(_tripOpen.filter(d=>d>=from).length<count){ const last=_tripOpen[_tripOpen.length-1], more=computeWindows('mars',last===undefined?0:last+60,6); if(!more.length) break; _tripOpen.push(...more.map(w=>w.abs)); } return _tripOpen.filter(d=>d>=from).slice(0,count); }
function tripWindows(m,from,count){
  const terms=tripTerms(m), key=tripTermsKey(terms), out=[]; for(const c of tripOpenings(from-150,count+2)){ const mid=tripGrid(c);
    const day=tripKeep(_tripWindows,key+mid,()=>{ let best=null; const look=(a,b,s)=>{ for(let d=a;d<=b;d+=s){ const n=tripLeast(d,terms); if(!best||n<best.n) best={d,n}; } }; if(terms.kind==='flyby'){ look(mid-90,mid+90,20); look(best.d-10,best.d+10,TRIP_STEP); } else look(mid-90,mid+90,TRIP_STEP); return best.d; },400);
    if(day>from&&(!out.length||day-out[out.length-1].abs>200)&&out.length<count) out.push({abs:day,quality:1,terms:key,trip:tripBest(day,terms)}); }
  return out.filter(w=>w.trip);
}

/* --- the trip becomes the mission --- */
function tripMission(m,t){
  const legs=[]; for(const l of m.profile){
    if(l.name==='Trans-Mars Injection'){ legs.push(Object.assign({},l,{dv:t.leave})); if(tripKind(m)==='flyby'&&t.home>0) legs.push({name:'Swing past Mars',dv:t.home,by:'transfer',coastDays:t.out}); }
    else if(l.name==='Mars Orbit Insertion') legs.push(Object.assign({},l,{dv:t.stop,coastDays:t.out}));
    else if(l.name==='Trans-Earth Injection') legs.push(Object.assign({},l,{dv:t.home,coastDays:t.wait}));
    else if(l.name!=='Swing past Mars') legs.push(l); }
  return Object.assign({},m,{profile:legs,days:t.days,trip:t});
}
function committedTrip(id){ const cw=state.committedWindow; return cw&&cw.missionId===id&&cw.trip||null; }
/* The mission as it would fly: the committed trip, or the next good one while nothing is chosen. */
function withTrip(m){ if(!tripKind(m)) return m; const t=committedTrip(m.id)||(tripWindows(m,absDay(),1)[0]||{}).trip; return t?tripMission(m,t):m; }
/* A mission handed over straight from the list is flown on its trip, whoever asks. A copy made for some other purpose is left alone. */
function asFlown(m){ return m&&m.window&&!m.trip&&m===missionById(m.id)?withTrip(m):m; }
function commitTrip(missionId,trip){
  if(!guardOrdinaryAction('Transfer-window commitments')) return false; const m=missionById(missionId); if(!tripKind(m)||!trip||trip.abs<=absDay()) return false;
  state.committedWindow={missionId,abs:trip.abs,quality:1,trip:Object.assign({},trip)};
  log('note',`${m.name}: leaving ${dayToDate(trip.abs)}, ${trip.back?`home ${dayToDate(trip.abs+trip.days)}`:`arriving ${dayToDate(trip.abs+trip.days)}`}. ${fI(trip.days)} days, ${fI(trip.need)} m/s after orbit. Build and test before it leaves.`); render(); return true;
}

/* --- where the ship is --- */
const _tripTracks=new Map();
/* The two flown paths, as evenly timed points. */
function tripTracks(t){ return tripKeep(_tripTracks,[t.abs,t.out,t.wait,t.back].join(),()=>{
  const leg=(from,to,d,days)=>{ const a=tripBody(from,d), b=tripBody(to,d+days), p=tripPath(a.r,b.r,days); if(!p) return [a.r,b.r]; const n=Math.max(60,Math.round(days/2)), h=days/n, out=[a.r], pull=r=>{ const q=-TRIP_MU/Math.pow(tripLen(r),3); return [r[0]*q,r[1]*q,r[2]*q]; }; let r=a.r, v=p.v1, g=pull(r);
    for(let i=0;i<n;i++){ v=v.map((x,k)=>x+g[k]*h/2); r=r.map((x,k)=>x+v[k]*h); g=pull(r); v=v.map((x,k)=>x+g[k]*h/2); out.push(r); } const miss=b.r.map((x,k)=>x-out[n][k]); return out.map((q,i)=>q.map((x,k)=>x+miss[k]*i/n)); };
  return {out:leg('earth','mars',t.abs,t.out), back:t.back?leg('mars','earth',t.abs+t.out+t.wait,t.back):null}; },60); }
/* Position and what the crew is doing, `el` days after launch. */
function tripShip(t,el){
  el=clampA(el,0,t.days); const T=tripTracks(t), on=(P,f)=>{ const q=f*(P.length-1), i=Math.min(P.length-2,Math.floor(q)); return P[i].map((x,k)=>x+(P[i+1][k]-x)*(q-i)); };
  if(el<t.out||!t.back) return {phase:'out',r:on(T.out,el/t.out),f:el/t.out,day:el}; if(el<t.out+t.wait) return {phase:'wait',r:tripBodyAt('mars',t.abs+el),f:(el-t.out)/t.wait,day:el-t.out};
  return {phase:'back',r:on(T.back,(el-t.out-t.wait)/t.back),f:(el-t.out-t.wait)/t.back,day:el-t.out-t.wait};
}
