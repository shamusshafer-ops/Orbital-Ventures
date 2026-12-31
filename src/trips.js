/* ---------- OV-C5.6: planning a trip to Mars; OV-W4c-2: and beyond ----------
   A trip is the launch day, the days out, the wait and the days home. Its burns come from the planets' real positions, and once chosen it IS the
   mission: withTrip() puts its burns, coasts and days into the mission that is designed for, quoted, launched and flown.
   All pure except commitTrip(). Days are on a five-day grid, so every table can be kept and shared. */
const TRIP_STEP=5, TRIP_ENTRY=13000, TRIP_HORIZON=1600;
const TRIP_AU_MS=149597870700/86400, TRIP_MU=4*Math.PI*Math.PI/(GAME_YEAR_DAYS*GAME_YEAR_DAYS); /* Sun, in AU and days, matching planetPeriodDays() */
const TRIP_GM_EARTH=3.986e14, TRIP_GM_MARS=4.2828e13, TRIP_R_LEO=6.678e6, TRIP_R_MARS=3.79e6, TRIP_A_MARS=20.43e6; /* leave from 300 km; stop in a loose one-day orbit at Mars */
/* The worlds a trip can be planned to. out, back, wait: fewest days, most days, step (a whole number of five-day steps). gm, r, a: its pull, how far out the burns are made, and half the length of the orbit it stops in.
   home: the longest way back worth looking at after a wait. entry, flyEntry: the fastest a crew may come home, m/s. near: how close a flyby may pass. most: the hardest burn to leave on a flyby. much: more than this after orbit is a bad day. cap: more than this is never offered. lift: m/s to climb out of the air again after braking in it, where that is much. gap: fewest days between two good days. early: hours before its day that a ship which stays gets there, 64 if not said. comes: how often it comes round. asks: m/s to leave, to stop and to come home, days there, days there and back, for a list of what a ship could reach; only where no mission says it. */
const TRIP_TO={
  mercury:{name:'Mercury',go:'Trans-Mercury Injection',stop:'Mercury Orbit Insertion',gm:2.2032e13,r:2.84e6,a:2.84e6,out:[80,200,10],back:[80,200,10],wait:[30,200,10],home:200,entry:16000,much:2e4,cap:3e4,gap:70,early:3,comes:'about every four months',asks:[7550,7450,7400,115,390],ball:['#e4d8c8','#9a8a7a','#29221b'],ink:'#d3c4b2'}, /* 400 km up: it comes in so fast that lower is cheaper */
  venus:{name:'Venus',go:'Trans-Venus Injection',stop:'Venus Orbit Insertion',gm:3.24859e14,r:4e7,a:4e7,out:[80,240,10],back:[80,400,10],wait:[30,570,10],home:260,entry:14000,flyEntry:14500,near:6.352e6,most:6500,much:1.5e4,cap:3e4,lift:1380,early:14,comes:'about every nineteen months',asks:[3900,2050,2000,140,740],ball:['#fff4d2','#e0c068','#4f3d14'],ink:'#f0d893'}, /* a round orbit about a day long: it has no moons to turn a long one, and lower costs more */
  mars:{name:'Mars',go:'Trans-Mars Injection',stop:'Mars Orbit Insertion',gm:TRIP_GM_MARS,r:TRIP_R_MARS,a:TRIP_A_MARS,out:[110,440,10],back:[110,640,10],wait:[30,620,5],home:440,entry:TRIP_ENTRY,flyEntry:13500,near:3.69e6,most:6500,much:1.1e4,ball:['#ffd2b0','#cf6a3e','#3d1709'],ink:'#ffb896'},
  belt:{name:'Ceres',go:'Trans-Belt Injection',stop:'Ceres Orbit Insertion',gm:6.263e10,r:8.7e5,a:8.7e5,out:[200,900,20],back:[200,900,20],wait:[40,500,20],home:900,entry:14000,much:2e4,cap:3e4,ball:['#e6e2da','#8f8a82','#26231f'],ink:'#d5cfc4'}, /* 400 km up; it pulls so weakly that the engine does nearly all the stopping */
  jupiter:{name:'Jupiter',go:'Trans-Jupiter Injection',stop:'Jovian Orbit Insertion',gm:1.26687e17,r:2.86e8,a:2.043e9,out:[400,1500,20],back:[400,1500,20],wait:[40,440,20],home:1500,entry:15000,flyEntry:15500,near:1.43e8,most:8500,much:1.5e4,ball:['#fff0d8','#d9a066','#4a2c14'],ink:'#f0c795'}, /* a long loop from four times its radius out past Callisto */
  saturn:{name:'Saturn',go:'Trans-Saturn Injection',stop:'Saturn System Capture',gm:3.7931e16,r:1.507e8,a:1.295e9,out:[900,3000,50],back:[900,3000,50],wait:[50,400,50],home:3000,entry:16000,much:1.7e4,ball:['#fff6dc','#e3c68a','#54401c'],ink:'#ecd6a4'}, /* from just outside the rings to twice as far as Titan */
  uranus:{name:'Uranus',go:'Trans-Uranus Injection',stop:'Uranus System Capture',gm:5.794e15,r:3e7,a:7e8,out:[2500,6500,250],back:[2500,6500,250],wait:[50,400,50],home:6500,entry:17000,asks:[8000,1100,780,3500,9850],much:2e4,cap:3e4,ball:['#eaffff','#9fe3e0','#1d4648'],ink:'#b9ecea'},
  neptune:{name:'Neptune',go:'Trans-Neptune Injection',stop:'Neptune System Capture',gm:6.8365e15,r:2.7e7,a:7e8,out:[4000,12000,500],back:[4000,12000,500],wait:[50,400,50],home:12000,entry:17500,asks:[8700,1630,620,5000,16050],much:2e4,cap:3e4,ball:['#cfe0ff','#3a6ed0','#0d1d42'],ink:'#a9c4f5'}, /* both: from just above the clouds to past the big moons */
  pluto:{name:'Pluto',go:'Trans-Pluto Injection',stop:'Pluto Orbit Insertion',gm:8.696e11,r:1.6e6,a:1.6e6,out:[4000,14000,500],back:[4000,14000,500],wait:[50,400,50],home:14000,entry:18000,asks:[10400,4200,3900,14000,26300],much:2.5e4,cap:3.5e4,ball:['#fff0dc','#caa884','#3b2a1b'],ink:'#e2c8a8'}}; /* 400 km up; like Ceres it hardly pulls, so the engine does the stopping */
const tripTo=t=>t&&t.to||'mars', tripDays=(r,j)=>r[0]+j*r[2], tripCount=r=>(r[1]-r[0])/r[2]+1; /* a trip kept before 2026-12-28 has no `to`: it goes to Mars */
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
/* Speed far from a world to the burn made close to it, and back. */
const tripLeaveBurn=v=>Math.sqrt(v*v+2*TRIP_GM_EARTH/TRIP_R_LEO)-Math.sqrt(TRIP_GM_EARTH/TRIP_R_LEO);
const tripStopBurn=(W,v)=>Math.sqrt(v*v+2*W.gm/W.r)-Math.sqrt(W.gm*(2/W.r-1/W.a));
const tripEntry=v=>Math.sqrt(v*v+2*TRIP_GM_EARTH/6.5e6);
/* One day's legs. `out`: burns to leave and to stop. `back`: the burn to come home, or 1e5 when it would arrive too fast for a heat shield. */
function tripRow(kind,d,to){ to=to||'mars'; return tripKeep(_tripRows,kind+to+d,()=>{
  const out=kind==='o', W=TRIP_TO[to], R=out?W.out:W.back, n=tripCount(R), a=tripBody(out?'earth':to,d), go=new Float64Array(n).fill(1e5), stop=new Float64Array(n).fill(1e5), vin=out?new Array(n):null;
  for(let j=0;j<n;j++){ const f=tripDays(R,j), b=tripBody(out?to:'earth',d+f), p=tripPath(a.r,b.r,f); if(!p) continue; const v1=tripGap(p.v1,a.v), v2=tripGap(p.v2,b.v);
    if(out){ go[j]=tripLeaveBurn(v1); stop[j]=tripStopBurn(W,v2); vin[j]=p.v2.map((x,k)=>(x-b.v[k])*TRIP_AU_MS); } else { go[j]=tripStopBurn(W,v1); stop[j]=tripEntry(v2); } }
  let home=1e5; if(!out) for(let j=0;j<n&&tripDays(R,j)<=W.home;j++) if(stop[j]<=W.entry&&go[j]<home) home=go[j];
  return {go,stop,vin,home}; },6000); }

/* --- the kinds of trip --- */
/* Which world a job's trip goes to, or null when it has no trip to plan. */
function tripWorld(m){ if(!m||!m.window||!m.profile) return null; for(const id in TRIP_TO) if(m.profile.some(l=>l.name===TRIP_TO[id].go)) return id; return null; }
function tripKind(m){
  const to=tripWorld(m); if(!to) return null; const has=n=>m.profile.some(l=>l.name===n);
  return has('Trans-Earth Injection')?'round':has(TRIP_TO[to].stop)?'oneway':m.crew>0?'flyby':'oneway';
}
/* Whose dates a planet's own card and map talk about: the job in hand when it goes there, else the first trip listed. */
function bodyTripMission(bodyId){ const l=bodyMissions(bodyId).filter(m=>tripKind(m)); return l.find(m=>m.id===state.activeMission)||l[0]||null; }
/* What a company still has to burn for, as a share of each burn: other planets help it on its way, aerocapture brakes in the air, and fuel made on the spot covers the way home. */
function tripTerms(m){ const f=ISRU_FREE_LEG[m.id], made=f&&f.leg==='Trans-Earth Injection'&&state.research[f.research]; to=tripWorld(m), W=TRIP_TO[to], share=name=>legBurn({name,dv:1e6})/1e6; return {to,kind:tripKind(m),go:W?share(W.go):1,stop:!W||!m.profile.some(l=>l.name===W.stop)?0:share(W.stop),home:made?0:1}; }
const tripTermsKey=t=>(t.to||'mars')+t.kind+(t.go||1)+'|'+t.stop+t.home;
/* Passing a world bends the path for free, up to a limit; a burn at the closest point does the rest. */
function tripSwing(W,a,c){ const A=tripLen(a), C=tripLen(c), rp=W.near, gm=W.gm, turn=Math.acos(clampA((a[0]*c[0]+a[1]*c[1]+a[2]*c[2])/(A*C),-1,1)), free=Math.asin(1/(1+rp*A*A/gm))+Math.asin(1/(1+rp*C*C/gm));
  return Math.abs(Math.sqrt(A*A+2*gm/rp)-Math.sqrt(C*C+2*gm/rp))+(turn>free?2*Math.min(A,C)*Math.sin((turn-free)/2):0); }
/* Every trip that leaves on day d, as the least fuel for each length: a list from the longest worth taking down to the shortest. */
function tripChoices(d,terms){ return tripKeep(_tripBest,tripTermsKey(terms)+d,()=>{
  const to=terms.to||'mars', W=TRIP_TO[to], far=to==='mars'?{}:{to}, o=tripRow('o',d,to), nb=tripCount(W.back), by=new Map(), add=(out,wait,back,leave,stop,home)=>{ const need=leave*(terms.go||1)+stop*terms.stop+home*terms.home; if(need>(W.cap||4e4)) return; const n=out+wait+back, was=by.get(n); if(!was||need<was.need) by.set(n,{...far,abs:d,out,wait,back,days:n,leave:Math.round(leave),stop:Math.round(stop),home:Math.round(home),need:Math.round(need)}); };
  for(let j=0;j<o.go.length;j++){ if(o.go[j]>3e4) continue; const out=tripDays(W.out,j), a=d+out;
    if(terms.kind==='oneway'){ add(out,0,0,o.go[j],terms.stop?o.stop[j]:0,0); continue; }
    if(terms.kind==='flyby'){ if(o.go[j]>W.most) continue; const M=tripBody(to,a); for(let k=0;k<nb;k++){ const f=tripDays(W.back,k), E=tripBody('earth',a+f), p=tripPath(M.r,E.r,f); if(!p||tripEntry(tripGap(p.v2,E.v))>W.flyEntry) continue; add(out,0,f,o.go[j],0,tripSwing(W,o.vin[j],p.v1.map((x,i)=>(x-M.v[i])*TRIP_AU_MS))); } continue; }
    for(let w=W.wait[0];w<=W.wait[1];w+=W.wait[2]){ const b=tripRow('b',a+w,to); if(b.home>3e4) continue; for(let k=0;k<nb&&tripDays(W.back,k)<=W.home;k++) if(b.stop[k]<=W.entry&&b.go[k]<3e4) add(out,w,tripDays(W.back,k),o.go[j],o.stop[j],b.go[k]); } }
  /* keep only trips that buy a shorter absence with more fuel */
  const L=[...by.values()].sort((a,b)=>a.need-b.need||a.days-b.days), keep=[]; let days=Infinity; for(const t of L) if(t.days<days){ keep.push(t); days=t.days; } return keep; },400); }
/* The least any trip leaving on day d needs. Cheap enough to ask of every day in the bar. */
function tripLeast(d,terms){ if(terms.kind==='flyby'){ const l=tripChoices(d,terms)[0]; return l?l.need:1e5; } const to=terms.to||'mars', W=TRIP_TO[to], o=tripRow('o',d,to); let best=1e5;
  for(let j=0;j<o.go.length;j++){ let v=o.go[j]*(terms.go||1)+o.stop[j]*terms.stop; if(v>=best) continue; if(terms.kind==='round'&&terms.home){ let h=1e5; for(let w=W.wait[0];w<=W.wait[1];w+=W.wait[2]) h=Math.min(h,tripRow('b',d+tripDays(W.out,j)+w,to).home); v+=h; } if(v<best) best=v; } return best; }
const tripGrid=d=>Math.ceil(d/TRIP_STEP)*TRIP_STEP;
/* "Least fuel", without spending months of a crew's life to save the last few metres a second. */
const TRIP_DAY_WORTH=1;
function tripBest(d,terms){ return tripChoices(d,terms).reduce((a,t)=>!a||t.need+t.days*TRIP_DAY_WORTH<a.need+a.days*TRIP_DAY_WORTH?t:a,null); }
/* The best launch day of each opening from `from` on, in the {abs, quality} shape every window reader uses. Pay no longer depends on it. */
const _tripWindows=new Map(), _tripOpens={};
/* When a world comes round, kept: the search is long and this is asked on every redraw. */
function tripOpenings(from,count,to){ const _tripOpen=_tripOpens[to]||(_tripOpens[to]=[]); while(_tripOpen.filter(d=>d>=from).length<count){ const last=_tripOpen[_tripOpen.length-1], more=computeWindows(to,last===undefined?0:last+60,6); if(!more.length) break; _tripOpen.push(...more.map(w=>w.abs)); } return _tripOpen.filter(d=>d>=from).slice(0,count); }
function tripWindows(m,from,count){
  const terms=tripTerms(m), key=tripTermsKey(terms), out=[]; for(const c of tripOpenings(from-150,count+2,terms.to)){ const mid=tripGrid(c);
    const day=tripKeep(_tripWindows,key+mid,()=>{ let best=null; const look=(a,b,s)=>{ for(let d=a;d<=b;d+=s){ const n=tripLeast(d,terms); if(!best||n<best.n) best={d,n}; } }; if(terms.kind==='flyby'){ look(mid-90,mid+90,20); look(best.d-10,best.d+10,TRIP_STEP); } else look(mid-90,mid+90,TRIP_STEP); return best.d; },400);
    if(day>from&&(!out.length||day-out[out.length-1].abs>200)&&out.length<count) out.push({abs:day,quality:1,terms:key,trip:tripBest(day,terms)}); }
  return out.filter(w=>w.trip);
}

/* --- the trip becomes the mission --- */
function tripMission(m,t){
  const legs=[], W=TRIP_TO[tripTo(t)], swing='Swing past '+W.name; for(const l of m.profile){
    if(l.name===W.go){ legs.push(Object.assign({},l,{dv:t.leave})); if(tripKind(m)==='flyby'&&t.home>0) legs.push({name:swing,dv:t.home,by:'transfer',coastDays:t.out}); }
    else if(l.name===W.stop) legs.push(Object.assign({},l,{dv:t.stop,coastDays:t.out}));
    else if(l.name==='Trans-Earth Injection') legs.push(Object.assign({},l,{dv:t.home,coastDays:t.wait}));
    else if(l.name!==swing) legs.push(l); }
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
function tripTracks(t){ return tripKeep(_tripTracks,[tripTo(t),t.abs,t.out,t.wait,t.back].join(),()=>{ const to=tripTo(t);
  const leg=(from,to,d,days)=>{ const a=tripBody(from,d), b=tripBody(to,d+days), p=tripPath(a.r,b.r,days); if(!p) return [a.r,b.r]; const n=Math.max(60,Math.round(days/2)), h=days/n, out=[a.r], pull=r=>{ const q=-TRIP_MU/Math.pow(tripLen(r),3); return [r[0]*q,r[1]*q,r[2]*q]; }; let r=a.r, v=p.v1, g=pull(r);
    for(let i=0;i<n;i++){ v=v.map((x,k)=>x+g[k]*h/2); r=r.map((x,k)=>x+v[k]*h); g=pull(r); v=v.map((x,k)=>x+g[k]*h/2); out.push(r); } const miss=b.r.map((x,k)=>x-out[n][k]); return out.map((q,i)=>q.map((x,k)=>x+miss[k]*i/n)); };
  return {out:leg('earth',to,t.abs,t.out), back:t.back?leg(to,'earth',t.abs+t.out+t.wait,t.back):null}; },60); }
/* Position and what the crew is doing, `el` days after launch. */
function tripShip(t,el){
  el=clampA(el,0,t.days); const T=tripTracks(t), on=(P,f)=>{ const q=f*(P.length-1), i=Math.min(P.length-2,Math.floor(q)); return P[i].map((x,k)=>x+(P[i+1][k]-x)*(q-i)); };
  if(el<t.out||!t.back) return {phase:'out',r:on(T.out,el/t.out),f:el/t.out,day:el}; if(el<t.out+t.wait) return {phase:'wait',r:tripBodyAt(tripTo(t),t.abs+el),f:(el-t.out)/t.wait,day:el-t.out};
  return {phase:'back',r:on(T.back,(el-t.out-t.wait)/t.back),f:(el-t.out-t.wait)/t.back,day:el-t.out-t.wait};
}
