/* ---------- OV-W2: one world ----------
   Where everything really is, at any second: the ground that turns, craft in orbit, the Moon, flights under way and the planets.
   One frame for all of it, the same as a craft's `path` (orbit-fly.js): metres from the middle of the Earth, z to the north, x to the spring point, time in seconds since 1 January 1942.
   This file only reads the game, and draws no random numbers. world-view.js is the screen. */
const WORLD_AU=149597870700, WORLD_TILT=23.4393*Math.PI/180, WORLD_START=100.2*Math.PI/180, WORLD_SUN_MU=1.32712440018e20; // the Earth's tilt; how far it had turned as 1942 began
const WORLD_SIZE={sun:696000,mercury:2440,venus:6052,earth:6371,moon:1737.4,mars:3389.5,phobos:11.1,deimos:6.2,belt:470,jupiter:69911,io:1821.6,europa:1560.8,ganymede:2634,callisto:2410,saturn:58232,titan:2575,rhea:764,iapetus:735,uranus:25362,titania:788,oberon:761,neptune:24622,triton:1353,pluto:1188,charon:606}; // radius, km
const WORLD_MOONS={phobos:['mars',9376,.3189],deimos:['mars',23463,1.2624],io:['jupiter',421800,1.7691],europa:['jupiter',671100,3.5512],ganymede:['jupiter',1070400,7.1546],callisto:['jupiter',1882700,16.689],titan:['saturn',1221870,15.945],rhea:['saturn',527100,4.518],iapetus:['saturn',3560800,79.32],titania:['uranus',436300,8.706],oberon:['uranus',583500,13.463],triton:['neptune',354800,-5.877],charon:['pluto',19591,6.387]}; // goes round, km, days
const WORLD_PAD={id:'pad',name:'Cape Canaveral',lat:28.6083,lon:-80.6041}, WORLD_DISHES={goldstone:[35.4259,-116.8895],madrid:[40.4314,-4.2481],canberra:[-35.4014,148.9817]}, WORLD_LOW=5*Math.PI/180; // a dish cannot see lower than this above the horizon

/* --- the turning ground --- */
const worldTurn=t=>(WORLD_START+FM_SPIN*t)%(2*Math.PI);
const worldFixed=(lat,lon,r)=>{ const a=lat*Math.PI/180, b=lon*Math.PI/180, c=Math.cos(a)*r; return [c*Math.cos(b),c*Math.sin(b),Math.sin(a)*r]; };
const worldSpot=(lat,lon,t,high)=>worldFixed(lat,lon*1+worldTurn(t)*180/Math.PI,FM_RE+(high||0));
/* What is below: degrees north and east, and km up. */
function worldUnder(p,t){ const r=ocLen(p); let lon=(Math.atan2(p[1],p[0])-worldTurn(t))*180/Math.PI; lon=((lon+180)%360+360)%360-180; return {lat:Math.asin(p[2]/r)*180/Math.PI,lon,km:(r-FM_RE)/1000}; }

/* --- the sky --- */
const worldEq=r=>{ const c=Math.cos(WORLD_TILT), s=Math.sin(WORLD_TILT); return [r[0],r[1]*c-r[2]*s,r[1]*s+r[2]*c]; }; // from the plane of the planets to the frame above
/* The real Moon, from the largest terms of its motion: good to about a third of a degree. */
function worldMoon(t){
  const T=(2430360.5+t/OC_DAY-2451545)/36525, d=Math.PI/180, L=218.3164+481267.8812*T, D=(297.8502+445267.1115*T)*d, M=(357.5291+35999.0503*T)*d, Q=(134.9634+477198.8676*T)*d, F=(93.2721+483202.0175*T)*d, S=Math.sin, C=Math.cos;
  const lon=(L+6.289*S(Q)+1.274*S(2*D-Q)+.658*S(2*D)+.214*S(2*Q)-.185*S(M)-.114*S(2*F))*d, lat=(5.128*S(F)+.281*S(Q+F)+.278*S(Q-F)+.173*S(2*D-F))*d, r=(385001-20905*C(Q)-3699*C(2*D-Q)-2956*C(2*D)-570*C(2*Q))*1000;
  return worldEq([r*C(lat)*C(lon),r*C(lat)*S(lon),r*S(lat)]);
}
const worldHelio=(id,t)=>worldEq(ocTimes(tripBodyAt(id,t/OC_DAY),WORLD_AU)); // from the Sun
function worldBody(id,t){
  if(id==='earth') return [0,0,0]; if(id==='moon') return worldMoon(t); const E=worldHelio('earth',t); if(id==='sun') return ocTimes(E,-1);
  const m=WORLD_MOONS[id]; if(!m) return ocLess(worldHelio(id,t),E); const a=ocHash(id)*2*Math.PI+2*Math.PI*t/OC_DAY/m[2], r=m[1]*1000; return ocMix(worldBody(m[0],t),worldEq([r*Math.cos(a),r*Math.sin(a),0]),1);
}
const worldSpeed=(at,t,h)=>ocTimes(ocLess(at(t+h),at(t-h)),1/(2*h));

/* Free flight round any one body, fast or slow, closed path or open: where it is dt seconds on. */
function worldCoast(p,v,dt,mu){
  const r0=ocLen(p), vr=ocDot(p,v)/r0, al=2/r0-ocDot(v,v)/mu, q=Math.sqrt(mu); if(!dt) return {p:p.slice(),v:v.slice()};
  const CS=z=>{ if(z>1e-5){ const s=Math.sqrt(z); return [(1-Math.cos(s))/z,(s-Math.sin(s))/(s*z)]; } if(z<-1e-5){ const s=Math.sqrt(-z); return [(Math.cosh(s)-1)/-z,(Math.sinh(s)-s)/(s*-z)]; } return [.5-z/24,1/6-z/120]; };
  const f=x=>{ const [C,S]=CS(al*x*x); return r0*vr/q*x*x*C+(1-al*r0)*x*x*x*S+r0*x-q*dt; }; /* it only ever grows, so it is boxed in and then halved or stepped */
  let step=q*Math.abs(dt)/r0, lo=0, hi=0; if(al>0) step=Math.min(step,Math.max(2*Math.PI/Math.sqrt(al),q*al*Math.abs(dt)*1.5)); else step=Math.min(step,30/Math.sqrt(-al+1e-30)); if(dt>0) hi=step; else lo=-step; for(let i=0;i<60&&f(hi)<0;i++) hi=hi*1.6+1; for(let i=0;i<60&&f(lo)>0;i++) lo=lo*1.6-1;
  let x=(lo+hi)/2; for(let i=0;i<90;i++){ const y=f(x); if(y>0) hi=x; else lo=x; const z=al*x*x, [C,S]=CS(z), g=r0*vr/q*x*(1-z*S)+(1-al*r0)*x*x*C+r0; let n=x-y/g; if(!(n>lo&&n<hi)) n=(lo+hi)/2; if(Math.abs(n-x)<=1e-14*Math.abs(x)){ x=n; break; } x=n; }
  const z=al*x*x, [C,S]=CS(z), F=1-x*x*C/r0, G=dt-x*x*x*S/q, P=ocMix(ocTimes(p,F),v,G), r=ocLen(P); return {p:P,v:ocMix(ocTimes(p,q/(r*r0)*(z*S-1)*x),v,1-x*x*C/r)};
}

/* --- flights under way ---
   {to, from, till, at(t): metres from the Earth, sun: the path is round the Sun, helio(t)} or null. */
const _worldWays=new Map();
function worldFlight(rec){
  if(!rec||rec.launchAbs==null||rec.arriveAbs==null) return null; if(moonOf(rec)) return moonWay(rec); /* OV-W4: a real path */ const key=[rec.id,rec.launchAbs,rec.arriveAbs,rec.mission,rec.facId].join(); if(_worldWays.has(key)) return _worldWays.get(key); if(_worldWays.size>60) _worldWays.clear();
  const def=rec.facId&&facilityById(rec.facId), to=rec.trip?tripTo(rec.trip):def?def.body:(rec.ctx&&rec.ctx.m&&rec.ctx.m.destination&&WORLD_SIZE[rec.ctx.m.destination.id]?rec.ctx.m.destination.id:null)||flightTargetBody(rec.mission), d0=rec.launchAbs, d1=Math.max(rec.arriveAbs,d0+.5), t0=d0*OC_DAY, t1=d1*OC_DAY; let W=null;
  /* it starts and ends at a world's surface, never at its middle */
  const clear=(p,body,t)=>{ const c=worldBody(body,t), rel=ocLess(p,c), low=(WORLD_SIZE[body]||1000)*1000+300000, r=ocLen(rel); return r<low?ocMix(c,r>1?ocTimes(rel,1/r):[1,0,0],low):p; };
  if(!to||!WORLD_SIZE[to]) W=null;
  else if(to==='earth'){ const f=ocThing('site:leo_station'); W={to,at:t=>{ const k=clampA((t-t0)/(t1-t0),0,1); return f?ocThingAt(f,t-(1-k)*900).p:ocPlaced(FM_RE+300000,0,7726,28.5,0,(t-t0)/15).p; }}; }
  else if(to==='moon'){
    const e=worldMoon(t1), n=ocUnit(ocCross(e,worldSpeed(worldMoon,t1,60))), far=ocUnit(e), a=2.6, side=ocUnit(ocCross(n,far)), p0=ocTimes(ocMix(ocTimes(far,Math.cos(a)),side,-Math.sin(a)),FM_RE+300000), L=t1-t0<12*OC_DAY?ocLambert(p0,e,t1-t0,n):null;
    W={to,at:t=>{ t=clampA(t,t0,t1); const k=(t-t0)/(t1-t0); return clear(L?worldCoast(p0,L.v1,t-t0,FM_MU).p:ocMix(ocTimes(p0,1-k),worldMoon(t),k),'moon',t); }};
  }else{
    let helio; if(rec.trip) helio=t=>worldEq(ocTimes(tripShip(rec.trip,clampA(t/OC_DAY-d0,0,rec.trip.days)).r,WORLD_AU));
    else{ const parent=(WORLD_MOONS[to]||[to])[0], a=worldHelio('earth',t0), b=worldHelio(parent,t1), L=tripPath(tripBodyAt('earth',d0),tripBodyAt(parent,d1),d1-d0), v=L&&worldEq(ocTimes(L.v1,WORLD_AU/OC_DAY));
      if(v) helio=t=>worldCoast(a,v,clampA(t,t0,t1)-t0,WORLD_SUN_MU).p; else { const A=Math.atan2(a[1],a[0]), ra=ocLen(a), rb=ocLen(b); let turn=Math.atan2(b[1],b[0])-A; while(turn<Math.PI*.4) turn+=2*Math.PI; helio=t=>{ const k=clampA((t-t0)/(t1-t0),0,1), r=ra*Math.pow(rb/ra,k), g=A+turn*k; return [r*Math.cos(g),r*Math.sin(g),a[2]*(1-k)*r/ra+b[2]*k*r/rb]; }; } }
    W={to,sun:true,helio,at:t=>clear(clear(ocLess(helio(t),worldHelio('earth',t)),'earth',t),to,t)};
  }
  if(W) Object.assign(W,{from:t0,till:t1}); _worldWays.set(key,W); return W;
}

/* --- everything there is ---
   {id, name, group, kind, at(t), and what it is: body, path, rec, asset, craft, site, dish} */
const WORLD_GROUPS=[['ground','On the Earth'],['orbit','In orbit'],['way','On the way'],['far','On other worlds'],['sky','Sun, Moon and planets']];
/* A satellite of your own goes where its job is: high ones keep over the equator, eyes go over the poles. */
function worldSatPath(c){ const j=CRAFT_JOBS[c.key]||{}, a=ocHash(c.id), b=ocHash(c.id+'n'), high=j.high?35786000:480000+a*350000, r=FM_RE+high; return Object.assign({t:0},ocPlaced(r,0,Math.sqrt(FM_MU/r),j.high?.1:/clouds|detail/.test(j.gives)?98:28.5+a*20,b*360,a*360)); }
function worldThings(){
  const out=[], add=o=>{ out.push(o); }, onBody=(id,body,k)=>t=>{ const a=ocHash(id)*6.28+(body==='moon'?Math.atan2(-worldMoon(t)[1],-worldMoon(t)[0]):0), z=(ocHash(id+'z')-.5)*.8, w=Math.sqrt(1-z*z), r=WORLD_SIZE[body]*1000*k; return ocMix(worldBody(body,t),[w*Math.cos(a)*r,w*Math.sin(a)*r,z*r],1); };
  add({id:'pad',name:WORLD_PAD.name,group:'ground',kind:'pad',body:'earth',lat:WORLD_PAD.lat,lon:WORLD_PAD.lon,at:t=>worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,t)});
  for(const s of TRACKING_STATIONS){ const g=WORLD_DISHES[s.id]; if(g) add({id:'dish:'+s.id,name:s.name.split(' ')[0],group:'ground',kind:'dish',dish:s,off:!stationBuilt(s.id),body:'earth',lat:g[0],lon:g[1],at:t=>worldSpot(g[0],g[1],t)}); }
  for(const x of ocThings()) add({id:x.id,name:x.name,group:'orbit',kind:x.kind,asset:x.asset||null,site:x.asset?null:facilityById(x.id.slice(5)),body:'earth',path:x.path,at:t=>ocThingAt(x,t).p});
  for(const c of state.craftUp||[]){ if(c.over) continue; const g=/^probe_(\w+)/.exec(c.key), body=g&&WORLD_SIZE[g[1]]?g[1]:null; if(body) add({id:'up:'+c.id,name:c.name,group:'far',kind:'satellite',craft:c,body,at:onBody('up:'+c.id,body,1.6)}); else if(!(CRAFT_JOBS[c.key]||{}).deep){ const path=worldSatPath(c); add({id:'up:'+c.id,name:c.name,group:'orbit',kind:'satellite',craft:c,body:'earth',path,at:t=>ocAt(path,t-path.t).p}); } }
  for(const rec of state.activeFlights||[]){ const W=worldFlight(rec); if(W) add({id:'flight:'+rec.id,name:rec.name||(rec.facId&&facilityById(rec.facId)?`Supplies for ${facilityById(rec.facId).name}`:'A flight'),group:'way',kind:rec.crew?'capsule':'pod',rec,way:W,body:null,at:W.at}); }
  moonLandThings(add,ocNow()); /* OV-W4b-2 */
  for(const f of FACILITY_DEFS) if(f.body!=='earth'&&facilityBuilt(f.id)&&WORLD_SIZE[f.body]) add({id:'site:'+f.id,name:f.name,group:'far',kind:'base',site:f,body:f.body,at:onBody('site:'+f.id,f.body,1)});
  add({id:'sun',name:'The Sun',group:'sky',kind:'sun',at:t=>worldBody('sun',t)}); for(const b of BODIES) if(WORLD_SIZE[b.id]) add({id:b.id,name:b.id==='belt'?'Ceres':b.name.replace(/ System$/,''),group:'sky',kind:WORLD_MOONS[b.id]?'moon':b.id==='moon'?'moon':'planet',around:b.around||null,at:t=>worldBody(b.id,t)}); return out;
}
/* For the building at the Cape. */
function trackStatus(){ const L=worldThings(), up=L.filter(x=>x.group==='orbit').length, way=L.filter(x=>x.group==='way').length; return up||way?[up?`${up} in orbit`:'',way?`${way} on the way`:''].filter(Boolean).join(' · '):'the whole world, live'; }
const worldThing=id=>worldThings().find(x=>x.id===id)||null;

/* --- who can hear it --- */
const worldEars=()=>[{name:'The Cape',lat:WORLD_PAD.lat,lon:WORLD_PAD.lon}].concat(TRACKING_STATIONS.filter(s=>stationBuilt(s.id)&&WORLD_DISHES[s.id]).map(s=>({name:s.name.split(' ')[0],lat:WORLD_DISHES[s.id][0],lon:WORLD_DISHES[s.id][1]})));
function worldHeard(p,t,ears){ return (ears||worldEars()).filter(e=>{ const g=worldSpot(e.lat,e.lon,t), d=ocLess(p,g); return ocDot(d,g)/(ocLen(d)*ocLen(g))>Math.sin(WORLD_LOW); }); }
/* Until it is heard again, or lost: seconds, or null within a day. */
function worldNextCall(at,t){ const E=worldEars(), now=worldHeard(at(t),t,E).length>0; for(let s=30;s<OC_DAY;s+=s<7200?30:120) if((worldHeard(at(t+s),t+s,E).length>0)!==now) return {now,in:s}; return {now,in:null}; }
/* The line it draws over the ground, from `back` seconds ago to `on` seconds ahead. */
function worldTrack(at,t,back,on,n){ const out=[]; for(let i=0;i<=n;i++){ const s=-back+(back+on)*i/n; out.push(Object.assign(worldUnder(at(t+s),t+s),{s})); } return out; }

/* --- the clock: the company's own, by the second --- */
/* Let `sec` seconds pass. When a day ends its bills and events come. False when something needs the player. */
function worldPass(sec){
  let guard=0; while(sec>0&&guard++<40){ const end=OC_DAY-(state.orbitSec||0), h=Math.min(sec,end,Math.max(0,moonNextTime()-ocNow())+.001); state.orbitSec=(state.orbitSec||0)+h; sec-=h; moonMarks(); if(moonFlights().some(flightDue)){ pumpFlightArrivals(); return false; } if(state.orbitSec<OC_DAY-1e-6) continue; const at=absDay(); state.orbitSec=0; advanceDays(1); if(absDay()===at||state.over||animState) return false; if(typeof settleClock==='function') settleClock(); if(modalOpen()) return false; }
  return true;
}
