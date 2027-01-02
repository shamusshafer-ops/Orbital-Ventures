/* ---------- OV-P4d-4: low orbits decay ----------
   There is still a little air hundreds of kilometres up. It slows whatever is there, so a low orbit shrinks, first by metres a day, then by kilometres, until air.js takes over and it falls.
   thinOrbit() is the only judge of how an orbit shrinks: the calendar, the forecast, the last stage of a rocket and a closed station all ask it. There is no chance in it. The air is fmAir(), the same as everywhere.
   A craft with something in its tanks holds its height by itself and pays for it (thinPay); asset.hold === false lets it sink. What a capsule needs to come home is never spent on that.
   A station in use is pushed up with the propellant that comes with its supplies. A closed or starving one sinks; fs.high is its height in km (none: STATION_HIGH).
   Not modelled: the Sun, which makes this air several times thicker in some years than in others. A customer's satellite keeps itself up while it works. */
const THIN_TOP=600, THIN_END=98, THIN_CD=2.2, THIN_STEP=1800, THIN_STEER=130, THIN_HOME=130, THIN_LIGHT=180; // km without air above; km where it is about to fall; drag; m an orbit may shrink in one step of the sum; km below which no small engine holds it; m/s kept for the way home; kg behind each m², at least
const STATION_HIGH=400, STATION_PARK=470, STATION_LOST=150, STATION_TELL=12; // km in use, and where it is left when it is closed; km where it is given up; months ahead that it is called

/* --- the sum --- */
/* B: m² of drag for each kg. Loss of size, of roundness and of speed in one second, on average over a lap: {a, e, dv}. */
function thinRate(a,e,B){
  let A=0, E=0, V=0; const N=24, w=Math.PI/N, root=Math.sqrt(FM_MU/a); for(let i=0;i<N;i++){ const u=(i+.5)/N, x=Math.PI*u*u, k=2*u*w, c=Math.cos(x), h=a*(1-e*c)-FM_RE; if(h>=THIN_TOP*1000) continue; const rho=fmAir(h).rho, p=Math.sqrt((1+e*c)/(1-e*c)); A+=k*rho*(1+e*c)*p; E+=k*rho*p*c; V+=k*rho*(1+e*c)*p; }
  const f=1/Math.PI; return {a:-B*a*root*A*f,e:-B*root*(1-e*e)*E*f,dv:B*FM_MU/a*V*f/2};
}
/* The size and roundness of an orbit after `sec` seconds, or when it is about to fall: {a, e, t: seconds used}. */
function thinSizes(a,e,B,sec){
  let t=0; for(let i=0;i<4000&&t<sec;i++){ if(a*(1-e)<FM_RE+THIN_END*1000) break; const r=thinRate(a,e,B), q=Math.abs(r.a); if(!(q>0)) return {a,e,t:sec}; const h=Math.min(sec-t,Math.max(e>.02?THIN_STEP*3*(1+e*40):THIN_STEP,THIN_STEP*Math.max(.2,(a*(1-e)-FM_RE-9e4)/1e5))/q), m=thinRate(a+r.a*h/2,Math.max(0,e+r.e*h/2),B); a+=m.a*h; e=Math.max(0,e+m.e*h); t+=h; } return {a,e,t};
}
/* The same plane, the same way round, another size. */
function thinMade(s,a,e){ const k=ocWay(s), nu=k.c.nu0, p=a*(1-e*e), r=p/(1+e*Math.cos(nu)), v=Math.sqrt(FM_MU/p); return {p:ocTimes(k.u,r),v:ocMix(ocTimes(k.u,v*e*Math.sin(nu)),k.f,v*(1+e*Math.cos(nu)))}; }
const thinShape=s=>{ const k=ocWay(s); return k?{a:(k.c.apo+k.c.peri)/2,e:Math.max(0,(k.c.apo-k.c.peri)/(k.c.apo+k.c.peri)),peri:(k.c.peri-FM_RE)/1000}:null; };
/* An orbit `sec` seconds later. {s, t}: t short of sec means it is about to fall. */
function thinOrbit(s,B,sec){ const q=thinShape(s); if(!q||q.peri>=THIN_TOP||q.peri<THIN_END) return {s,t:q&&q.peri<THIN_END?0:sec}; const x=thinSizes(q.a,q.e,B,sec); return {s:thinMade(s,x.a,x.e),t:x.t}; }
/* Days until it falls with nobody pushing. Infinity: not in a hundred years. */
function thinDays(s,B){ const q=thinShape(s); if(!q||q.peri>=THIN_TOP) return Infinity; const most=36525*OC_DAY, x=thinSizes(q.a,q.e,B,most); return x.t>=most?Infinity:x.t/OC_DAY; }

/* --- craft --- */
/* m² of drag for each kg, for a craft and what it is joined to. It turns slowly, so it shows the air its side and its end. */
function thinBody(a){ const one=x=>{ if(x.kind==='satellite') return {kg:600,m2:9}; const p=/capsule|pod|tug/.test(x.kind)?shipPlan(shipOf(x),x.kind):{wide:1.1,len:4.4}, len=p.top!=null&&p.foot!=null?Math.max(2,p.top-p.foot):p.len||4; return {kg:(ocDry(x)+Math.max(0,x.resources.fuel||0))*1000,m2:.64*2*p.wide*len+.5*Math.PI*p.wide*p.wide+3}; }, q=one(a), b=a.dockedTo&&orbitAssetById(a.dockedTo); if(b){ const w=one(b); q.kg+=w.kg; q.m2+=w.m2; } return THIN_CD*q.m2/Math.max(THIN_LIGHT*q.m2,q.kg); }
const thinPair=a=>[a,a.dockedTo&&orbitAssetById(a.dockedTo)].filter(Boolean), thinKeeps=a=>a.kind==='capsule'||a.resources.back||a.crewId?THIN_HOME:0;
/* m/s that the pair can spend on holding its height. */
const thinSpare=a=>thinPair(a).reduce((n,x)=>n+(x.kind==='satellite'||x.hold===false?0:Math.max(0,ocLeft(x)-thinKeeps(x))),0);
/* Is this one subject to it at all? */
const thinOn=a=>a.bodyId==='earth'&&!ownTrip(a)&&a.status!=='reserved'&&(a.kind!=='satellite'||a.status==='retired');
/* What it is going to do: {on, holds, day: m/s a day that holding costs, days: until it falls, tank: days until it can no longer hold}. */
const _thinSaw=new Map();
function thinView(a,s0){
  const s=s0||ocPathOf(a), q=thinShape(s); if(!q||!thinOn(a)||q.peri>=THIN_TOP) return {on:false,holds:false,day:0,days:Infinity,tank:Infinity}; const B=thinBody(a), spare=thinSpare(a), key=[a.id,Math.round(q.a/150),Math.round(q.e*3000),Math.round(B*1e5)].join(); let days=_thinSaw.get(key); if(days==null){ if(_thinSaw.size>200) _thinSaw.clear(); _thinSaw.set(key,days=thinDays(s,B)); }
  const day=thinRate(q.a,q.e,B).dv*OC_DAY, holds=q.peri>=THIN_STEER&&spare>=day&&day<40, tank=holds?day>0?spare/day:Infinity:0; return {on:true,holds,day,tank,days:days+(holds?tank:0),free:days};
}
const thinSpan=d=>!(d<36525)?'more than a century':d<1.5?'a day':d<60?`${Math.round(d)} days`:d<730?`${Math.round(d/30.4)} months`:`${Math.round(d/365.25)} years`;
/* In a sentence. */
function thinSay(a,s){
  const v=thinView(a,s); if(!v.on) return ''; const fine=v.day<.005?'less than 0.01':v.day.toFixed(v.day<1?2:1); if(v.holds) return v.days>36525?`Atmospheric drag slows it a little. It holds its altitude, and its tanks will last for that.`:`Atmospheric drag slows it. Station-keeping takes ${fine} m/s a day, and it can do that for ${thinSpan(v.tank)}.${v.day>1?' Higher up it takes far less.':''}`;
  return `Atmospheric drag slows it, and nothing pushes it back up. It falls in about ${thinSpan(v.days)}.${a.hold===false?' You told it not to hold its altitude.':ocLeft(a)>0&&a.kind!=='satellite'?' The Δv it has left is kept for the way home.':''}`;
}
/* One more day for a craft. s: where it is now when it is on the screen. Gives back where it is then, or null when its path is the same. */
function thinDay(a,s){
  const v=thinView(a,s); if(!v.on) return null;
  if(v.holds){ let due=v.day; for(const x of thinPair(a)){ if(x.hold===false||x.kind==='satellite') continue; const d=Math.min(due,Math.max(0,ocLeft(x)-thinKeeps(x))); if(d>0){ ocSpend(x,d); due-=d; } } if(v.tank<30&&!a.told){ a.told=1; log('warn',`${a.name} has propellant to hold its altitude for ${thinSpan(v.tank)} more. After that it sinks, and falls about ${thinSpan(v.free)} later.${v.day>1?' Higher up it would last far longer.':''}`); } return null; }
  if(a.kind!=='satellite'){ const step=v.days<7?3:v.days<30?2:0; if(step>(a.told||0)){ a.told=step; log('warn',`${a.name} is sinking. It falls in about ${thinSpan(v.days)}${orbCanFly(a)&&ocLeft(a)>0?', unless you push it up':''}.`); } else if(v.days>60&&a.told) a.told=0; }
  return thinOrbit(s,thinBody(a),OC_DAY).s;
}
/* Every craft round the Earth, once a day, before ocDay() sees which of them fall. */
function thinTick(){
  const now=ocNow(), done=new Set(), O=_orb; for(const a of orbitAssetList().slice()){
    if(done.has(a.id)||!thinOn(a)) continue; const b=a.dockedTo&&orbitAssetById(a.dockedTo); if(b) done.add(b.id); const mine=O&&!O.own&&(O.id===a.id||b&&O.id===b.id); if(mine&&(O.fall||O.plan||O.burn||O.dock||O.walk)) continue; if(a.path&&a.path.t>now) continue;
    const at=mine?O.s:(q=>ocAt(q,now-q.t))(ocPathOf(a)), w=thinShape(at); if(!w||w.peri>=THIN_TOP||w.peri<THIN_END) continue; const s=thinDay(a,at); if(!s) continue; if(mine){ O.s=s; O.moved=true; continue; }
    a.path={t:now,p:s.p,v:s.v}; const F=ocFigures(a.path); if(F) a.orbit={band:ocBand(F),inclination:Math.round(F.tilt*100)/100}; if(b) ocTogether(b,a); }
  for(const f of FACILITY_DEFS) if(f.body==='earth'&&facilityBuilt(f.id)) thinSite(f.id);
}
function thinHold(id,on){ const a=orbitAssetById(id); if(!a) return false; for(const x of thinPair(a)) x.hold=on?undefined:false; a.told=0; if(orbView) orbShow(true); return true; }
/* Up to where the air is thin enough to live in, as an order from its page: {cost, ok}. */
const THIN_SAFE=350;
function thinLift(a){ const F=ocFigures(ocPathOf(a)), f=F&&ocShape(ocPathOf(a),THIN_SAFE,THIN_SAFE), cost=f?f.cost:0, left=thinPair(a).reduce((n,x)=>n+(x.kind==='satellite'?0:ocLeft(x)),0); return {cost,ok:!!F&&thinOn(a)&&a.kind!=='satellite'&&F.peri<THIN_SAFE-60&&F.peri>THIN_END&&F.apo<2000&&left>=cost}; }
function thinRaise(id){
  if(!guardOrdinaryAction('Raising an orbit')) return false; const a=orbitAssetById(id), L=a&&thinLift(a); if(!L||!L.ok) return false; const now=ocNow(), p=ocPathOf(a), s=ocAt(p,now-p.t); let due=L.cost; for(const x of thinPair(a)){ const d=Math.min(due,x.kind==='satellite'?0:ocLeft(x)); if(d>0){ ocSpend(x,d); due-=d; } }
  const q=thinMade(s,FM_RE+THIN_SAFE*1000,0); a.path={t:now,p:q.p,v:q.v}; a.told=0; const F=ocFigures(a.path); a.orbit={band:ocBand(F),inclination:Math.round(F.tilt*100)/100}; const b=a.dockedTo&&orbitAssetById(a.dockedTo); if(b) ocTogether(b,a); log('ok',`${a.name} went up to ${THIN_SAFE} km, for ${orbMs(L.cost)}.`); return true;
}
/* The choices on its page. */
function thinHTML(a){
  const t=thinSay(a); if(!t) return ''; const L=thinLift(a), go=f=>`${f};showOrbitAssetOperations('${a.id}')`, b=(w,f)=>` <button class="link-btn" type="button" onclick="${go(f)}">${w}</button>`; return `<p style="font-size:12px;margin:0 0 10px">${esc(t)}${L.ok?b(`Raise it to ${THIN_SAFE} km, for ${orbMs(L.cost)}`,`thinRaise('${a.id}')`):''}${thinCan(a)?b(a.hold===false?'Hold its altitude':'Let it sink',`thinHold('${a.id}',${a.hold===false})`):''}</p>`;
}
const thinCan=a=>thinOn(a)&&a.kind!=='satellite'&&thinPair(a).some(x=>ocLeft(x)>0);

/* --- stations --- */
const siteHigh=fid=>{ const h=(facilityState(fid)||{}).high; return h>0?h:STATION_HIGH; }, sitePushed=fid=>siteOpen(fid)&&facilitySupply(fid)>0;
function siteKg(fid){ let m=0; try{ m=stationFacts(facilityState(fid),'earth').mass; }catch(e){} return Math.max(8000,(m>0?m:12*Math.max(1,facilityModuleList(facilityState(fid)).length))*1000); }
/* A module of 20 t shows about 40 m², its solar wings as much again. */
const siteBody=fid=>{ const kg=siteKg(fid); return THIN_CD*(18+kg/1000*2.2)/kg; }, siteRound=h=>{ const r=FM_RE+h*1000; return {a:r,e:0}; };
function siteDays(fid,from){ const t=thinSizes(siteRound(from||siteHigh(fid)).a,0,siteBody(fid),36525*OC_DAY).t/OC_DAY; return t>=36525?Infinity:t; }
/* What it takes to send a tug that pushes it back up: its propellant and the flight. */
function sitePushCost(fid){ const dv=ocMoveCost(Math.min(siteHigh(fid),STATION_PARK),STATION_PARK,0), t=siteKg(fid)/1000*(Math.exp(dv/OC_VE)-1); return round2((1.6+t*.9)*eraCostMult()); }
function sitePush(fid){
  if(!guardOrdinaryAction('Raising a station')) return false; const fs=facilityState(fid), def=facilityById(fid), cost=sitePushCost(fid); if(!fs||!facilityBuilt(fid)||siteHigh(fid)>=STATION_PARK-5) return false; if(state.money<cost){ announceAction(`Raising ${def.name} needs ${fM(cost)}.`); return false; }
  state.money-=cost; bookCash(-cost,'supply',`${def.name} raised`,fid); fs.high=STATION_PARK; fs.sank=0; log('ok',`${def.icon} A tug pushed ${def.name} up to ${STATION_PARK} km (−${fM(cost)}). It stays up for about ${thinSpan(siteDays(fid))} more.`); render(); return true;
}
/* A station in use is pushed back up, a few km a day. Any other one sinks. */
function thinSite(fid){
  const fs=facilityState(fid), def=facilityById(fid), h=siteHigh(fid); if(_orb&&_orb.target==='site:'+fid) return;
  if(sitePushed(fid)){ if(h!==STATION_HIGH){ const to=h<STATION_HIGH?Math.min(STATION_HIGH,h+4):Math.max(STATION_HIGH,h-2); fs.high=to===STATION_HIGH?null:to; fs.sank=0; } return; }
  const B=siteBody(fid), x=thinSizes(siteRound(h).a,0,B,OC_DAY); fs.high=(x.a-FM_RE)/1000; const days=siteDays(fid), step=days<45?3:days<180?2:days<STATION_TELL*30.4?1:0;
  if(step>(fs.sank||0)){ fs.sank=step; log(step>1?'bad':'warn',`${def.icon} ${def.name} is ${Math.round(fs.high)} km up and sinking, with nobody aboard to push it. It falls in about ${thinSpan(days)}. A tug can raise it for ${fM(sitePushCost(fid))}, or open it again.`); }
  if(fs.high<STATION_LOST) siteFalls(fid);
}
/* It comes down. Whatever is docked there casts off first. */
function siteFalls(fid){
  const fs=facilityState(fid), def=facilityById(fid); for(const v of (stationOps(fs).dockedVisitors||[]).slice()) if(v) releaseStationVisitorToOrbit(fid,v.operationId); const t=ocNow(), x=ocThing('site:'+fid), u=x?worldUnder(ocThingAt(x,t+OC_DAY*.4).p,t+OC_DAY*.4):null, where=u?`near ${Math.abs(u.lat).toFixed(0)}° ${u.lat<0?'S':'N'}, ${Math.abs(u.lon).toFixed(0)}° ${u.lon<0?'W':'E'}`:'over the sea', kg=siteKg(fid);
  fs.built=false; fs.mothballed=false; fs.restart=null; fs.high=null; fs.sank=0; state.rep=Math.max(0,state.rep-15); state.publicSupport=clampA(publicSupport()-4,SUPPORT_MIN,SUPPORT_MAX); const say=`${def.name} came down. It broke up in the air, and about ${Math.round(kg*.25/1000)} t of it fell ${where}. Nobody was aboard.`; recordEvent('site','bad',say,[aboutSite(fid)]); log('bad',`${def.icon} ${say} That costs 15 reputation.`);
}
/* On its page. */
function siteHighHTML(def){
  if(def.body!=='earth'||!facilityBuilt(def.id)) return ''; const h=Math.round(siteHigh(def.id)); if(sitePushed(def.id)) return `<p class="dim" style="font-size:12px;margin:8px 0 0">${h} km up. Atmospheric drag pulls it down, so the crew pushes it back up each month with propellant from the supplies.</p>`; const days=siteDays(def.id), cost=sitePushCost(def.id), low=h<STATION_PARK-5;
  return `<div class="flag ${days<365?'bad':'warn'}" style="margin-top:8px"><span>${h} km up and sinking: nobody is there to push it. It falls in about ${thinSpan(days)}.${low?` <button class="btn" type="button" style="margin-left:6px" onclick="sitePush('${def.id}')" ${state.money>=cost?'':'disabled'}>Raise it to ${STATION_PARK} km · ${fM(cost)}</button>`:''}</span></div>`;
}
/* For "Needs you": what can still be helped. */
function thinNeeds(){
  const out=[]; for(const a of orbitAssetList()) if(thinOn(a)&&a.kind!=='satellite'&&a.hold!==false&&(a.crewId||ocLeft(a)>0)){ const v=thinView(a); if(!v.holds&&v.days<60) out.push({name:a.name,days:v.days,go:()=>showOrbitAssetOperations(a.id),key:'sink|'+a.id}); } for(const f of FACILITY_DEFS) if(f.body==='earth'&&facilityBuilt(f.id)&&!sitePushed(f.id)){ const d=siteDays(f.id); if(d<STATION_TELL*30.4) out.push({name:f.name,days:d,go:()=>goOutpost(f.id),key:'sink|'+f.id}); } return out;
}

/* --- the last stage of a rocket --- */
/* Dropped in orbit: {days, s: where it is as it starts to fall}, or null when it stays for good. */
function thinLate(x,s){ const z=x.size, B=THIN_CD*(.5*z.D*z.len*Math.PI/2+.25*Math.PI*z.D*z.D*.5)/Math.max(50,x.kg), q=thinShape(s), most=36525*OC_DAY; if(!q||q.peri>=THIN_TOP) return null; if(q.peri<THIN_END) return {days:0,s:Object.assign({t:s.t},s)}; const r=thinSizes(q.a,q.e,B,most); if(r.t>=most) return null; const at=ocAt(s,r.t), m=thinMade({p:at.p,v:at.v},r.a,r.e); return {days:r.t/OC_DAY,s:{t:s.t+r.t,p:m.p,v:m.v}}; }
