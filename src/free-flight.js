/* ---------- OV-X1: a launch without a mission ----------
   A ship of your own goes to low orbit and stays there. Nobody pays for it, and it counts for no mission.
   It is an ordinary launch to orbit in every sum there is: a job in state.contractOffers with `free` {go, seats, days, sent} on it, and an `orbitDeployment`
   that leaves the ship up. What rides on the rocket is the job's payload: for a crew, the capsule and supplies come on top of it (lifeSupport).
   free.go is the engine stage that goes up with the ship: {eng, prop, fill}, or null. `prop` is what its tanks hold, and so how big it is; `fill` is what is in them at launch, missing when full (OV-X2c). It is dropped by nobody: in orbit it IS the ship's engine.
   What the ship has left is kept with the craft: resources {fuel, dry, ve, tank, seats, air}: tonnes, tonnes, m/s of its exhaust, tonnes it can hold, people, days of air. */
const FREE_POD=.8, FREE_DAYS=[1,4000], FREE_PROP=[.5,250], FREE_JETS=60, FREE_OWN=500; // t of an empty ship, days of air, t of propellant, m/s of its small jets beside a stage, and of its own small engine without one
const isFree=m=>!!(m&&m.free);
/* The stage that rides on top, for the pictures and the cover: the transfer stage of a mission or that of your own ship. `s` is an order; without one, the bench. */
const rideStage=(m,s)=>!m?null:m.free?m.free.go||null:m.profile&&(m.modules||[]).includes('transfer')?(s||state).transfer||null:null;
const freeEngines=()=>Object.values(ENGINES).filter(e=>state.unlocked[e.id]&&!e.solid&&!e.lowThrust);
const freeCost=m=>!isFree(m)?0:(m.free.go?engCost(m.free.go.eng)+.02*m.free.go.prop:0)+(m.free.land?groundCraft(m.free.land).cost:0)+(freeBack(m)?.35+freeBack(m).kg*SHIELDS.fold.price:0)+(freeBrake(m)?.3+freeBrake(m).kg*BRAKE.price:0), freeFill=g=>!g?0:g.fill==null?g.prop:clampA(g.fill,0,g.prop), freeProp=m=>isFree(m)?freeFill(m.free.go):0;
/* What brings a ship home that has nobody aboard, or null. */
const freeBack=m=>isFree(m)&&m.free.back&&!m.free.seats?backSet(FREE_POD+(m.free.go?inSpaceDry(m.free.go):0)+(m.free.land?.2:0)):null;
const freeJobs=()=>(state.contractOffers||[]).filter(isFree);
/* Its rocket is on order, built or flying: the ship is as it is. */
const freeSet=m=>!!m&&(buildQueueList().some(o=>o.missionId===m.id)||hangarList().some(h=>h.missionId===m.id)||flightUnderWay(m.id)||!!(state.launchTxn&&state.launchTxn.missionId===m.id&&state.launchTxn.phase!=='done'));
/* Which way its orbit lies: over the paths of your other craft, so that it can meet them, or in the way of the Moon, so that it can leave at once. */
const freeAim=m=>m.free.aim||(freeFigures(m).dv>=3250?'moon':'home');
const freeSeats=()=>state.research.crew_capsule?4:0;

/* Keep the job in step with what is known today: a lighter tank makes a lighter stage. Not once a rocket is ordered for it. */
function freeSync(m){
  m=m||missionById(state.activeMission); if(!isFree(m)||freeSet(m)) return; const f=m.free, crew=f.seats, wet=(f.go?inSpaceDry(f.go)+freeFill(f.go):0)+groundFreight(f.land)+(freeBrake(m)?freeBrake(m).kg/1000:0);
  Object.assign(m,{crew,days:crew?f.days:1,payload:Math.round(((crew?0:FREE_POD+(goalSoilCap(f)?SOIL_CAP:0)+(freeBack(m)?freeBack(m).kg/1000:0))+wet)*1000)/1000,reqResearch:crew?'crew_capsule':undefined,orbitDeployment:{kind:crew?'capsule':'pod',bodyId:'earth',orbit:{band:'low',inclination:28.5}},
    blurb:`A ship of your own, with no mission. It goes to low orbit and stays there${crew?`, with ${crew} aboard and air for ${f.days} days`:''}. Nobody pays for it, unless it reaches a goal.`});
}
/* What it should be in orbit: {total, dry, fuel, ve, dv, own}. */
function freeFigures(m){
  const g=m.free.go, fuel=freeFill(g), total=m.crew>0?lifeSupport(m,state.eclss).total:m.payload, dry=Math.max(.1,total-fuel), ve=g?ENGINES[g.eng].ispVac*G0:OC_VE, own=g?FREE_JETS:FREE_OWN; return {total,dry,fuel,ve,own,tank:g?g.prop:0,dv:own+ve*Math.log(1+fuel/dry)};
}
/* The places that would reach, one way and there and back. Orbits by the sums of the orbit screen, the rest by what the missions there ask. */
let _freePlaces=null;
function freePlaces(){
  if(_freePlaces) return _freePlaces; const L=[['8,000 km up',ocMoveCost(185,8000,0)],['35,786 km up',ocMoveCost(185,35786,0)]].map(([name,dv])=>({name,near:true,ways:[{how:'there',dv,days:1},{how:'there and back down',dv:dv*2,days:2}]}));
  const legs=(id,names)=>{ const m=MISSIONS.find(x=>x.id===id); return m.profile.filter(l=>names.includes(l.name)).reduce((n,l)=>n+l.dv,0); }, moon=['Trans-Lunar Injection','Lunar Orbit Insertion','Trans-Earth Injection'];
  L.push({name:'The Moon',ways:[{how:'past it and home',dv:legs('luna_orbit',moon.slice(0,1)),days:6},{how:'into orbit there, to stay',dv:legs('luna_orbit',moon.slice(0,2)),days:4},{how:'into orbit there, and home',dv:legs('luna_orbit',moon),days:8}]});
  for(const to in TRIP_TO){ const T=TRIP_TO[to], all=MISSIONS.filter(m=>m.window&&m.profile&&m.profile.some(l=>l.name===T.go)&&m.profile.some(l=>l.name===T.stop)), m=all.find(x=>x.profile.some(l=>l.name==='Trans-Earth Injection'))||all[0]; if(!m){ if(T.asks){ const [go,stop,home]=T.asks, d=T.asks[3]; L.push({name:T.name,ways:[{how:'past it, not home again',dv:go,days:d},{how:'into orbit there, to stay',dv:go+stop,days:d},{how:'into orbit there, and home',dv:go+stop+home,days:T.asks[4]}]}); } continue; } const days=Math.round((T.out[0]+T.out[1])/20)*10, go=legs(m.id,[T.go]), stop=go+legs(m.id,[T.stop]), home=legs(m.id,['Trans-Earth Injection']), ways=[{how:'past it, not home again',dv:go,days},{how:'into orbit there, to stay',dv:stop,days}]; if(home) ways.push({how:'into orbit there, and home',dv:stop+home,days:m.days}); L.push({name:T.name,ways}); }
  return _freePlaces=L;
}
/* For each place the most it could do, or how much is lacking: {name, best, lack, air}. air: days its crew would be short. */
function freeReach(dv,crew,air){ return freePlaces().map(p=>{ const can=p.ways.filter(w=>w.dv<=dv), best=can[can.length-1]||null, home=crew?can.filter(w=>/home|back/.test(w.how)).pop()||null:null, b=crew&&home?home:best; return {name:p.name,near:!!p.near,best:b,lack:b?0:Math.round(p.ways[0].dv-dv),air:b&&crew&&b.days>air?b.days-air:0,stuck:!!(b&&crew&&!home)}; }); }

/* --- choosing one --- */
function freeNew(name){ state.freeSeq=(state.freeSeq||0)+1; const m={id:`fl_${state.freeSeq}`,proc:true,name:name||`Ship ${state.freeSeq}`,reqDv:9400,minRep:0,payout:0,rep:0,free:{go:null,seats:freeSeats()?1:0,days:14}}; freeSync(m); state.contractOffers=(state.contractOffers||[]).concat(m); return m; }
function freeStart(){
  if(!guardOrdinaryAction('Planning a launch')) return false; const m=freeJobs().find(x=>!freeSet(x))||freeNew();
  selectMission(m.id); if(typeof hangarBuilding==='function'&&hangarBuilding()) hangarTab('load'); return m;
}
function freeDrop(id){ const m=missionById(id); if(!isFree(m)||freeSet(m)) return false; return cancelOrbitMission(id); }
function freeChange(k,v){
  if(!guardOrdinaryAction('Vehicle redesign')) return false; const m=missionById(state.activeMission); if(!isFree(m)||freeSet(m)) return false; const f=Object.assign({},m.free), n=Number(v)||0;
  if(k==='seats'){ f.seats=clampA(Math.round(n),0,freeSeats()); if(!f.seats) state.assignedAstronaut=null; } else if(k==='days') f.days=clampA(Math.round(n),...FREE_DAYS); else if(k==='name'){ const t=String(v||'').replace(/[<>]/g,'').trim().slice(0,28); if(t) m.name=t; } else if(k==='aim') f.aim=v==='moon'||TRIP_TO[v]||freeWith(v)?v:'home';
  else if(k==='eng') f.go=v&&freeEngines().some(e=>e.id===v)?{eng:v,prop:f.go?f.go.prop:4}:null; else if(k==='prop'&&f.go) { const prop=clampA(Math.round(n*10)/10,...FREE_PROP), full=f.go.fill==null; f.go=Object.assign({eng:f.go.eng,prop},full?null:{fill:Math.min(f.go.fill,prop)}); } else if(k==='fill'&&f.go){ const fill=clampA(Math.round(n*10)/10,0,f.go.prop); f.go=Object.assign({eng:f.go.eng,prop:f.go.prop},fill<f.go.prop?{fill}:null); }
  else if(k==='brake') f.brake=!!n&&brakeOpen(); else if(k==='back') f.back=!!n&&backOpen(); else if(/^(land|gear)/.test(k)) f.land=groundChoose(f.land,k,v,f.seats); f.land=groundMatch(f.land,f.seats);
  m.free=f; freeSync(m); render(); return true;
}
/* Why it cannot be ordered, or ''. A capsule that would not bring its crew home stays on the ground: here there is no mission worth that. */
function freeWhy(m){ if(!isFree(m)||!(m.crew>0)) return ''; const x=capsuleDoom(m); return x?`The crew would not get home. ${x.text}`:''; }

/* --- in the hangar --- */
function freeCardHTML(){
  const m=missionById(state.activeMission); if(!m) return ''; const btn=(t,f,c)=>`<button class="btn ${c||''}" type="button" onclick="${f}">${t}</button>`;
  if(!isFree(m)) return `<h2>No mission?</h2><p class="dim">Launch a ship of your own to low orbit and keep it there. You pay for the rocket, and nobody pays you.</p>${btn('No mission: just to orbit','freeStart()')}${goalNote(m.id)}`;
  const f=m.free, set=freeSet(m), F=freeFigures(m), R=freeReach(F.dv,m.crew,f.days), row=(k,x)=>`<div class="shop-row"><span>${k}</span><b>${x}</b></div>`, off=set?'disabled':'', most=freeSeats();
  const slide=(k,name,[a,b],step,v,unit)=>`<div class="row"><label for="free_${k}">${name}</label><input id="free_${k}" type="range" min="${a}" max="${b}" step="${step}" value="${v}" style="flex:1" ${off} onchange="freeChange('${k}',this.value)"><input type="number" aria-label="${name}" min="${a}" max="${b}" step="${step}" value="${v}" style="width:74px" ${off} onchange="freeChange('${k}',this.value)"><span class="muted">${unit}</span></div>`;
  const seats=[0,1,2,3,4].filter(n=>n<=most||n===f.seats).map(n=>`<button type="button" class="${f.seats===n?'on':''}" aria-pressed="${f.seats===n}" ${off} onclick="freeChange('seats',${n})">${n?n:'No crew'}</button>`).join('');
  const engs=freeEngines(), e=f.go&&ENGINES[f.go.eng], far=r=>r.best?`${r.stuck?'<span style="color:var(--warn)">△</span>':'<span style="color:var(--ok)">✓</span>'} ${r.best.how}, ${fI(r.best.dv)} m/s${r.stuck?', but not home again':''}${r.air?`. Air for ${fI(Math.ceil(r.air))} more days needed`:''}`:`${fI(r.lack)} m/s short`;
  return `<h2>Your own ship</h2>${set?'<p class="dim">Its rocket is ordered, so the ship is fixed.</p>':''}
    <div class="row"><label for="free_name">Name</label><input id="free_name" type="text" maxlength="28" value="${esc(m.name)}" style="flex:1" ${off} onchange="freeChange('name',this.value)"></div>
    <div class="row"><label>Crew</label><div class="shop-tabs" style="flex:1;margin:0">${seats}</div></div>${most?'':'<p class="dim">A crew needs the Crew Capsule research.</p>'}
    ${m.crew?slide('days','Air and food',FREE_DAYS,1,f.days,'days'):''}
    <div class="row"><label for="free_eng">Engine stage</label><select id="free_eng" style="flex:1" ${off} onchange="freeChange('eng',this.value)"><option value="">None: only its own small engine</option>${engs.concat(e&&!engs.includes(e)?[e]:[]).map(x=>`<option value="${x.id}" ${f.go&&f.go.eng===x.id?'selected':''}>${esc(x.name)}, ${x.ispVac} s</option>`).join('')}</select></div>
    ${f.go?slide('prop','Tank size',FREE_PROP,.5,f.go.prop,'t')+slide('fill','Filled with',[0,f.go.prop],.5,freeFill(f.go),'t'):''}
    ${m.crew?'':backOpen()||f.back?`<div class="row"><label>When it is done</label><div class="shop-tabs" style="flex:1;margin:0">${[[0,'It stays, or burns up'],[1,'It can come home']].map(([k,t])=>`<button type="button" class="${!!f.back===!!k?'on':''}" aria-pressed="${!!f.back===!!k}" ${off} onclick="freeChange('back',${k})">${t}</button>`).join('')}</div></div>${f.back?`<p class="dim">An inflatable heat shield on its nose, ${freeBack(m).wide} m across, and parachutes: ${fI(freeBack(m).kg)} kg. Made for the ship with its tanks nearly empty.</p>`:''}`:'<p class="dim">With Inflatable Heat Shields it could come home too.</p>'}
    ${brakeOpen()||f.brake?`<div class="row"><label>At a planet with air</label><div class="shop-tabs" style="flex:1;margin:0">${[[0,'It slows down with its engine'],[1,'In the air, with a brake']].map(([k,t])=>`<button type="button" class="${!!f.brake===!!k?'on':''}" aria-pressed="${!!f.brake===!!k}" ${off} onclick="freeChange('brake',${k})">${t}</button>`).join('')}</div></div>${f.brake?`<p class="dim" data-info="air:brake">An umbrella of woven carbon that opens in front of it, ${freeBrake(m).wide} m across: ${fI(freeBrake(m).kg)} kg. For Mars, Venus, Saturn, Uranus and Neptune. Jupiter is too fast for it.</p>`:''}`:''}
    ${groundCardHTML(f,set,slide,row,off)}
    ${row('The rocket must lift',`${F.total.toFixed(2)} t`)}${row('Left in orbit',`${fI(F.dv)} m/s`)}${f.go&&F.fuel<F.tank-.05?row('Filled up in orbit',`${fI(F.own+F.ve*Math.log(1+F.tank/F.dry))} m/s`)+'<p class="dim">A tanker that burns the same can dock with it and fill it up.</p>':''}
    <div class="row"><label>Its orbit lies</label><div class="shop-tabs" style="flex:1;margin:0">${[['home','With your other craft'],['moon','In the way of the Moon'],...Object.entries(TRIP_TO).map(([k,W])=>[k,'For '+W.name]),...freeWithList().map(a=>[FREE_WITH+a.id,'With '+esc(a.name)])].map(([k,t])=>`<button type="button" class="${freeAim(m)===k?'on':''}" aria-pressed="${freeAim(m)===k}" ${off} onclick="freeChange('aim','${k}')">${t}</button>`).join('')}</div></div><p class="dim">${TRIP_TO[freeAim(m)]?(T=>T?`The next good day for ${TRIP_TO[freeAim(m)].name} is about ${dayToDate(T.abs)}. It can leave cheaply around then, and waits in orbit until that day, so launch it shortly before.`:'No good day was found in the years ahead.')(ownAimTrip(freeAim(m))):freeWith(freeAim(m))?`It goes up when the pad passes under the orbit of ${esc(freeWith(freeAim(m)).name)}, so that they can meet cheaply.`:freeAim(m)==='moon'?'It can leave for the Moon within hours. Meeting your other craft would cost a lot of fuel.':'It can meet your other craft. To leave for the Moon it may have to wait up to two weeks.'}</p>
    ${goalShipHTML(m)}<h3>Enough fuel for</h3>${R.map(r=>row(esc(r.name),far(r))).join('')}<p class="dim">The planets' figures are for a good date. In orbit, choose Go somewhere. ${e&&freeBoils(f.go.eng)?` Its propellant is very cold: about ${(freeBoils(f.go.eng)*100).toFixed(1)}% boils away each month.`:''}</p>
    ${m.crew?'<p class="dim">When the air runs out, the crew comes home by itself.</p>':''}${set?'':btn('Give up this ship',`freeDrop('${m.id}')`,'ghost')}`;
}
function renderFree(){ const c=$('freeCard'); if(!c) return; c.classList.remove('hidden'); setHTML(c,freeCardHTML()); }

/* --- in orbit --- */
/* What a ship takes along, for its record. */
function freeStores(m,ctx){ const F=freeFigures(m), r=x=>Math.round(x*1000)/1000; return {rendezvousDv:F.own,fuel:r(F.fuel),power:100,dry:r(F.dry),ve:Math.round(F.ve),tank:r(F.tank),...(m.free.go?{eng:m.free.go.eng}:null),...(m.free.land?{lander:groundPack(m.free.land)}:null),...(freeBack(m)?{back:freeBack(m)}:null),...(freeBrake(m)?{brake:freeBrake(m)}:null),...(m.crew>0?{seats:m.crew,air:m.free.days}:null)}; }
/* The part of a very cold propellant that boils away in a month. */
function freeBoils(eng){ const p=(ENGINES[eng]||{}).prop||'', cold=/LH₂/.test(p)?1:/CH₄|methal/i.test(p)?.5:0; return cold*(state.research.cryo_boiloff_control?BOILOFF_RATE_CONTROLLED:BOILOFF_RATE_BASE); }
const airLeft=a=>a&&a.crewId&&a.resources.air!=null?a.resources.air:null;
/* Each day: the crew breathes, cold propellant boils, and a crew without air comes home. A ship the player is flying is left alone until the controls are let go. */
function freeDay(){
  for(const a of orbitAssetList().slice()){
    const R=a.resources, trip=ownTrip(a); if(trip) ownKeep(trip); if(R.eng&&R.fuel>0){ const k=freeBoils(R.eng)/DAYS_PER_MONTH; if(k) R.fuel=Math.max(0,R.fuel*(1-k)); }
    if(trip) moonOf(trip).fuel=ocLeft(a); const air=airLeft(a); if(air==null) continue; R.air=Math.max(0,air-1); R.spent=(R.spent||0)+1; if(trip||R.air>0||_orb&&(_orb.id===a.id||a.dockedTo&&_orb.id===a.dockedTo)||a.status==='reserved') continue;
    log('note',`${a.name}: the air is used up, and the crew comes home.`); if(a.dockedTo) undockOrbitAssets(a.id); returnOrbitAsset(a.id);
  }
}
/* A crew that comes home from its own ship: the days it was up count, as after any flight. */
function freeHome(a){ const R=a.resources; if(!a.crewId||R.air==null) return; const as=typeof R.deep==='string'&&MISSIONS.find(x=>x.id===R.deep); applyCrewDose(as?Object.assign({},as,{crew:R.seats||1,days:R.spent||0}):{id:R.deep?'luna_orbit':'crew_orbit',crew:R.seats||1,days:R.spent||0},a.crewId); logAstronautFlight(a.crewId,a.name,'success'); goalHome(a); /* OV-X6 */ }
