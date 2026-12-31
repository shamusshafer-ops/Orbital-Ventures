/* ---------- OV-W4: a Moon flight and the company ----------
   A flight that gets away for the Moon is out there for as long as it really takes, while the company goes on. It can be followed on the world map from the parking orbit to the air of the Earth, left, and joined again.
   Its result was settled at launch like every other, and is learned when it happens: a stage that fails does so at the burn it was needed for, the landing is flown on the day of the landing, and the pay comes with the way home.
   ctx.moon is the trip (moon-trip.js) with {id, call, stop, ops}; it is saved with the flight. `ev` are its moments, each {k, t, dv, sec, done, asked}. */
const MOON_SAYS={
  go:{name:'Burn for the Moon',ask:'It is time to leave the Earth.',log:n=>`${n}: the burn for the Moon is done. It is on its way.`},
  stop:{name:'Slow down at the Moon',ask:'It passes behind the Moon and has to slow down there, or it flies on.',log:n=>`${n} is in orbit round the Moon.`},
  pass:{name:'Pass the Moon',ask:'It goes round the far side today.',log:n=>`${n} has been round the far side of the Moon.`},
  trim:{name:'Correct the way home',log:n=>`${n} has set its path for home.`},
  pull:{name:'Pull out the lander',ask:'The lander is still in the rocket. The ship turns round, docks with it and pulls it out.',log:n=>`${n} has docked with its lander and pulled it out.`},
  part:{name:'The lander leaves',ask:'The lander parts from the ship today and starts down.',log:n=>`${n}: the lander is on its way down.`}, turn:{name:'Turn the orbit',log:n=>`${n} has turned its orbit to pass over the landing place.`},
  land:{name:'Landing',ask:'The lander goes down today.'},
  up:{name:'Lift off from the Moon',log:n=>`${n}: the lander is back in orbit round the Moon.`},
  leave:{name:'Burn for home',ask:'It leaves the Moon today. One burn decides whether it comes home.',log:n=>`${n} has left the Moon and is coming home.`},
  fix:{name:'Correct the path',log:n=>`${n} has corrected its path.`}, round:{name:'Make the orbit round',log:n=>`${n} is in a low, round orbit of the Moon.`}, hand:{name:'Burned by hand'},
  give:{name:'Hand over the cargo'}, home:{name:'Back in the air of the Earth'}};
/* What a job does at the Moon, or null for any other job. */
function moonTrip(m){
  const has=n=>m.profile.some(l=>l.name===n); if(!m||!m.profile||!has('Trans-Lunar Injection')) return null; const stay=has('Lunar Orbit Insertion'); return {stay,land:has('Powered Descent'),home:!stay||has('Trans-Earth Injection'),days:Math.max(5,Math.round(m.days||0))};
}
const flightCruises=m=>!!m&&(Math.round(m.days||0)>=DEFER_CRUISE_DAYS||!!farTrip(m)); // it is away while the company goes on
const moonOf=rec=>rec&&rec.ctx&&rec.ctx.moon||null, moonFlights=()=>(state.activeFlights||[]).filter(f=>f&&f.deferred&&moonOf(f));
const moonLands=ctx=>!/^(strand|loss)$/.test(ctx.outcome.kind);
/* The moment it next needs the company: a landing, its end, or the thing that goes wrong. */
function moonDue(rec){ const P=moonOf(rec), L=P.ev.find(e=>e.k==='land'&&!e.done); return Math.min(P.home,P.stop||Infinity,L&&moonLands(rec.ctx)?L.t:Infinity); }
const flightDue=f=>moonOf(f)?ocNow()>=moonDue(f):absDay()>=finiteRecordNumber(f.arriveAbs);
const moonNext=rec=>moonOf(rec).ev.find(e=>!e.done&&e.t>ocNow())||null;
const moonNextTime=()=>moonFlights().reduce((t,f)=>Math.min(t,moonDue(f),...moonOf(f).ev.filter(e=>!e.done).map(e=>e.t)),Infinity);

/* --- setting out --- */
/* The second it really happens, and how long the engine burns for it. */
function moonBurns(P,ctx,tr){
  const legs=(ctx.sim&&ctx.sim.legs||[]).filter(l=>l.by==='transfer'), E=tr&&ENGINES[tr.eng], of={go:'Trans-Lunar Injection',stop:'Lunar Orbit Insertion',leave:'Trans-Earth Injection',fix:'Lunar Orbit Insertion',round:'Lunar Orbit Insertion',turn:'Lunar Orbit Insertion',trim:'Trans-Earth Injection'}, names=farOf(P)?farBurns(P):of, long=farOf(P)?900:1500; /* a weak engine leaves for a planet in several burns; they are flown as one of fifteen minutes, or ten when it is a big one: a longer burn starts so far ahead of the low point that it pushes the craft down into the air */
  let tank=P.fuel||0; for(const e of P.ev){ if(e.dv==null||e.done) continue; const most=e.k==='go'&&e.dv>5000&&farOf(P)?600:long; if(P.own) tank=Math.max(0,tank-e.dv); const l=legs.find(x=>x.name===names[e.k]), ve=E?E.ispVac*FM_G0:3200, kg=P.own?P.own.dry*1000*Math.exp((tank+e.dv)/P.own.ve):(l&&l.mass||20)*1000, push=E?E.thrustVac*1000*Math.max(1,tr.count||1):kg*(P.own?OC_PUSH:8); e.sec=Math.round(clampA(kg*(1-Math.exp(-e.dv/ve))*ve/push,2,most)); e.push=e.sec>2&&(e.sec<most||farOf(P))?e.dv/e.sec:push/kg; }
}
function moonSetOut(ctx,w,tx){
  if(farOf(w)) return marsSetOut(ctx,w,tx); /* OV-W4c */
  const m=ctx.m, day=absDay(), U=moonLaunch(day,state.orbitSec||0), low=FM_RE+185000, park=ocFromLaunch(m,ctx,U)||Object.assign({t:U.t+600},ocPlaced(low,0,Math.sqrt(FM_MU/low),U.tilt,U.node,U.past+20)), where=w.land?moonPlaceFor(U.t+4.5*OC_DAY):null, spec=tx&&tx.spec||{}; const B=where?(landingEnvFrom(ctx,spec)||{}).build:null; if(where) Object.assign(w,{ground:moonGround(B),place:where.place,spot:moonSpotFor(where.place,U.t+4.5*OC_DAY)}); const P=moonPlan(w,Object.assign({},park,{b:'earth'}),day); if(!P) return null; if(where){ Object.assign(P,{ground:w.ground,days:Math.max(w.days,Math.ceil(P.home/OC_DAY)-day),place:w.place,spot:w.spot,notPlace:where.dark,spec:{lander:spec.lander||null,robot:spec.robot||null,descent:spec.descent||null,transfer:spec.transfer||null}}); P.design=B?landerCopy(B.design):null; releaseSets(P,ctx,spec,park); if(P.release&&P.spec) P.spec.release=P.release; }
  const o=ctx.outcome, at=k=>{ const e=P.ev.find(x=>x.k===k); return e&&e.t; }; if(o.kind==='strand'||o.kind==='loss') P.stop=o.subsystem==='life_support'?((at('leave')||at('trim'))+P.home)/2:o.kind==='loss'?at('stop')||at('pass'):at('leave')||at('trim'); /* a stage that fails does it when it is needed */
  moonBurns(P,ctx,tx&&tx.spec&&tx.spec.transfer||state.transfer); moonFill(P,ctx,tx&&tx.spec&&tx.spec.transfer||state.transfer,day); P.dark=U.dark; P.call=!ctx.routine&&!(delegation()&&delegation().flying===ctx.hullId); clockToLaunch(park); return P;
}
/* Called once by finalizeLaunch, before anything is paid. True: the flight is out there, and settles later. */
function moonGoes(ctx,ops,outcome,tx){
  const w=farTrip(ctx.m); if(!w||ops.moonHome||ctx.moonless) return false; const P=ctx.moon; if(!P&&tx&&tx.source==='arrival') return false; /* it left before there were real trips there */
  if(P){ if(/^(scrub|abort)$/.test(outcome.kind)) return false; if(ops.moonLand&&!ops.landing){ delete ops.moonLand; if(holdForLanding(ctx,ops,outcome)) return true; } else if(outcome.kind==='loss') return false; return moonAway(ctx,ops,tx); }
  if(/^(scrub|abort)$/.test(outcome.kind)||outcome.failPhase==='ascent'||outcome.certain||outcome.kind==='partial'&&!ops.outcomeOverride&&outcome.subsystem==='avionics') return false; /* it never left for the Moon */
  const at=state.orbitSec; let trip=null; try{ trip=moonSetOut(ctx,w,tx); }catch(e){ console.warn('Moon trip',e); } if(!trip){ state.orbitSec=at; ctx.moonless=true; if(farOf(w)){ continueLaunch(ctx); return true; } advanceDays(w.days); return false; }
  ctx.moon=trip; ctx.outcome=ctx.outcome||outcome; return moonAway(ctx,ops,tx,true);
}
/* Out there, for the first time or again after the landing. */
function moonAway(ctx,ops,tx,first){
  const P=ctx.moon, m=ctx.m; ops=Object.assign({},ops); delete ops.landingSeen; let rec;
  if(first){ rec=registerFlight(m,ctx.crewed,Math.round(m.days||0)); rec.deferred=true; P.id=rec.id; rec.arriveAbs=Math.ceil(P.home/OC_DAY); let tight=Infinity; for(const l of ctx.sim&&ctx.sim.legs||[]) if(l&&l.cap!=null&&l.dv!=null) tight=Math.min(tight,l.cap-l.dv); rec.marginSnapshot={rel:ctx.outcome.rel!=null?(ctx.outcome.shown||ctx.outcome).rel:null,tightDv:isFinite(tight)?Math.round(tight):null}; P.rec={id:rec.id,ship:rec.ship,launchAbs:rec.launchAbs,arriveAbs:rec.arriveAbs,crew:rec.crew,marginSnapshot:rec.marginSnapshot}; if(rec.trip) P.rec.trip=rec.trip;
    state.testLevel=0; state.rehearsal=false; state.depotUse=0; state.assembleOrbit=false; if(ctx.crewId) state.assignedAstronaut=null; log('note',`${m.name}: in orbit round the Earth. It leaves for ${farName(P)} in ${orbTime(P.ev.find(e=>e.k==='go').t-ocNow())}, and should be ${P.ev.some(e=>e.k==='give')?'done':'home'} on ${dayToDate(rec.arriveAbs)}.${P.place?` It is to land at ${landPlace(P.place).name}${P.notPlace?`, because it is night at ${landPlace(P.notPlace).name}`:''}.`:''}`);
  }else{ rec=Object.assign({mission:m.id,name:m.name,phase:'cruise',deferred:true},plainRecord(P.rec)); state.activeFlights=state.activeFlights||[]; state.activeFlights.push(rec); }
  if(!first) moonTouched(ctx,ops); rec.ctx=ctx; rec.crewId=ctx.crewId||null; P.ops=plainRecord(ops); const film=first&&animEnabled?moonFilm(ctx,tx,rec):null;
  if(tx){ tx.phase='cruise'; tx.nextAction='await-arrival'; tx.decision=null; tx.applied.cruise=true; rec.txn=plainRecord(tx); state.launchTxn=null; checkpointLaunchSave(); }
  _liftoffArmed=false; const settle=()=>{ _flightResolving=false; delegationSettled(); if(evaluateTerminalAfterTransaction()) return; if(!flyOnNow) render(); moonMarks(); if(!flyOnNow){ pumpFlightArrivals(); if(P.seen&&!activeLaunchTransaction()&&!modalOpen()&&!animState) { if(P.seen==='lander'&&moonLanderAway(rec)) openWorld('lander:'+rec.id,.06); else openWorld('flight:'+rec.id,hullNear('flight:'+rec.id)); } } resumeCampaignNotice(); };
  if(film){ const A=animState, was=A&&A.coast; if(!resumeFlightForDecision(film,settle)) playMission(film,settle); else if(was&&animState===A&&A.clock){ A.coast.done=false; A.virtT=(A.padDur||0)+A.clock.climb-.01; } } else { if(!first&&animState){ cancelAnimationFrame(animState.raf); animState.done=null; dismissAnim(); } settle(); } return true;
}
/* The film of the launch ends in orbit round the Earth. The rest is flown for real. */
function moonFilm(ctx,tx,rec){
  const m=ctx.m, L=tx&&tx.spec||{}, s=buildDepartSpec(m,ctx.crewed,Math.round(m.days||0),rec.arriveAbs); s.physics=handPhysics(ctx)||s.physics; s.flyMoon=rec.id; s.destName=farOf(ctx.moon)?farName(ctx.moon):'The Moon'; s.oneWay=ctx.moon.ev.some(e=>e.k==='give'); if(Array.isArray(L.stages)) s.stages=L.stages.map(x=>({prop:x.prop,count:x.count,dia:x.dia,eng:x.eng})); if(L.livery) s.livery=L.livery; if(L.outside!==undefined) s.outside=L.outside; if(L.transfer){ s.transferProp=L.transfer.prop; s.transferEng=L.transfer.eng; }
  s.night=animState&&animState._openedForDecision&&animState.spec?animState.spec.night:!!ctx.moon.dark; return s;
}

/* --- while it is away --- */
/* Note what has happened since the last look. */
function moonMarks(){ const now=ocNow(); for(const f of moonFlights()){ const P=moonOf(f); if(P.live) moonTidy(f); if(P.live) continue; const byHand=moonHolds(f), end=Math.min(P.home,P.stop||Infinity); for(const e of P.ev) if(!e.done&&e.t<=now&&e.t<end&&!(e.k==='land'&&moonLands(f.ctx))&&!(byHand&&e.sec)){ e.done=true; if(e.dv&&P.fuel!=null) P.fuel=Math.max(0,P.fuel-e.dv); const s=moonSay(P,e.k); if(s.log&&!(e.k==='pass'&&P.what&&P.what.way==='sling')) log('note',s.log(f.name)); if(e.k==='pass'&&P.what&&P.what.way==='sling') wayOn(f); if(e.k==='down') marsTouched(f); } if(isOwn(f)) ownKeep(f); } }
/* It has come to the landing, to its end, or to what goes wrong. Called by pumpFlightArrivals. */
function moonReaches(rec){
  const ctx=rec.ctx, P=ctx.moon, now=ocNow(), L=P.ev.find(e=>e.k==='land'&&!e.done), ops=Object.assign({},P.ops); P.seen=worldView?worldView.id==='flight:'+rec.id?'ship':worldView.id==='lander:'+rec.id?'lander':false:false; if(worldView) closeWorld(true); if(orbView||_orb) closeOrbit(true); /* another craft was being flown */ try{ stopTimeAuto(); }catch(e){}
  if(L&&moonLands(ctx)&&L.t<=now&&L.t<Math.min(P.home,P.stop||Infinity)){ L.done=true; ops.moonLand=true; } else { ops.moonHome=true; P.live=false; for(const e of P.ev) if(e.t<=now) e.done=true; } finalizeLaunch(ctx,ops);
}
/* Each new day. True: stop here, it needs the player. */
function moonDay(){
  const L=moonFlights(); if(!L.length||activeLaunchTransaction()||_flightResolving) return false; moonMarks(); if(L.some(flightDue)||ownDay()) return true; if(!animEnabled||modalOpen()||animState) return false; const now=ocNow();
  for(const f of L){ const P=moonOf(f), e=moonNext(f); if(!P.call||!e||e.asked||!moonSay(P,e.k).ask||e.t-now>OC_DAY||worldView&&worldView.id==='flight:'+f.id) continue; e.asked=true; moonAsk(f,e); return true; } return false;
}
const moonClock=t=>{ const s=Math.floor(t%OC_DAY); return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}`; };
function moonAsk(f,e){
  try{ stopTimeAuto(); }catch(_){} const s=moonSay(moonOf(f),e.k), land=e.k==='land', id=esc(f.id); showModal(`<h2>${esc(f.name)}: ${s.name.toLowerCase()}</h2><p>${s.ask}</p><p class="muted">In ${orbTime(e.t-ocNow())}, at ${moonClock(e.t)} on ${dayToDate(Math.floor(e.t/OC_DAY))}.${e.dv?` The burn is ${fI(e.dv)} m/s and takes ${orbTime(e.sec)}.`:''}</p>
  <div class="orb-row"><button class="btn launch" type="button" data-first onclick="moonGoTo('${id}',true)">Go to it</button><button class="btn ghost" type="button" onclick="hideModal()">${land?'Later':'Leave it to the '+(f.crew?'crew':'autopilot')}</button><button class="btn ghost" type="button" onclick="moonCall('${id}',false);hideModal()">Do not call again on this flight</button></div>${land?'<p class="dim">You are asked again when the lander is ready to go down.</p>':''}`);
}
function moonCall(id,on){ const f=moonFlights().find(x=>x.id===id); if(!f) return false; moonOf(f).call=on===undefined?!moonOf(f).call:!!on; if(worldView) worldShow(); return true; }
/* Go to the flight on the map, and on to just before its next moment. */
function moonGoTo(id,skip){ const f=moonFlights().find(x=>x.id===id); if(!f) return false; if(modalOpen()) hideModal(); if(!openWorld('flight:'+id,hullNear('flight:'+id))) return false; if(skip) moonSkip(); return true; }
function moonSkip(){ const V=worldView, f=V&&V.at&&V.at.rec, e=f&&moonOf(f)&&moonNext(f); if(!e) return false; if((e.k==='land'||farOf(moonOf(f))&&/^(down|up|climb)$/.test(e.k))&&moonLanderAway(f)&&moonFollow(f.id)) return moonDownSkip(); const lead=V.hand?(e.sec||0)/2+30:e.k==='pull'?moonLead(e):Math.min(90,moonLead(e)); V.skip=e.t-lead>ocNow()?e.t-lead:e.t+(e.sec||0)/2+5; V.rate=1; worldShow(); return true; }
/* How far the clock may go in this frame of the map: a jump that was asked for, or a stop just before something happens to the flight on screen. */
function moonStep(V,wall,sec){
  const now=ocNow(); if(V.hand&&(V.hand.on||moonOf(V.hand.rec).live)) return moonHandStep(V,wall,sec); if(V.skip){ const left=V.skip-now; if(left<=.5){ V.skip=0; V.rate=1; return Math.max(0,left); } return Math.min(left,Math.max(wall*60,left*Math.min(1,wall*1.6))); }
  if(V.hand) return moonHandStep(V,wall,sec); const f=V.at&&V.at.rec, P=f&&moonOf(f); if(!P||!P.call||sec<=wall*1.01) return sec; const e=P.ev.find(x=>!x.done&&x.t-moonLead(x)>now); if(!e) return sec; const left=e.t-moonLead(e)-now; if(left>sec) return sec; V.rate=1; return left+.01;
}

/* --- on the map --- */
function moonWay(rec){ const P=moonOf(rec); return {to:P.to||'moon',moon:P,from:P.legs[0].t,till:P.home,at:t=>moonPlace(P,Math.min(t,P.home))}; }
/* The burn it is in at second t, if any. */
const moonBurning=(P,t)=>P.ev.find(e=>e.sec&&Math.abs(t-e.t)<=e.sec/2)||null;
/* Which way its nose points: along its path, and backward to slow down. */
function moonNose(P,t){ const a=pullEv(P)&&pullAt(pullTime(P,t)).turn; if(a){ const F=dockFrame(moonLegAt(P,t)), q=a*Math.PI; return ocMix(ocTimes(F.f,Math.cos(q)),F.r,Math.sin(q)); } const s=moonLegAt(P,Math.min(t,P.home)), e=P.ev.find(x=>x.sec&&Math.abs(t-x.t)<900), l=e&&moonGoalLeg(P,e); if(l){ const d=ocLess(l.v,moonBefore(P,l).v); if(ocLen(d)>.01) return ocUnit(d); } return ocUnit(s.v); }
/* The lines of its path: round the Earth as seen from here, and round the Moon where the Moon is when it is there. */
function moonLines(P,t){ if(farOf(P)) return marsLines(P,t);
  const out=[], n=P.legs.length; P.legs.forEach((l,i)=>{ const end=i+1<n?P.legs[i+1].t:P.home, o=moonShape(l), lap=Math.min(end-l.t,Number.isFinite(o.lap)?o.lap:Infinity), N=l.b==='moon'?200:360, pts=[]; for(let k=0;k<=N;k++){ const x=k/N; let t=l.t+lap*x; if(!Number.isFinite(o.lap)||o.far>2e8||l.b==='earth'&&i){ const near=o.now<0&&l.b==='moon'&&-o.now<lap?-o.now:null; t=near==null?l.t+lap*(o.now>=0?x*x*x:1-Math.pow(1-x,3)):l.t+(x<.5?near*(1-Math.pow(1-2*x,3)):near+(lap-near)*Math.pow(2*x-1,3)); } pts.push(moonOn(l,t).p); } out.push({key:i,b:l.b,pts,id:[l.t,l.p[0],l.v[0],end].join()}); }); return out;
}
/* When its lines round the Moon belong: from the first second the Moon has it to the last. */
function moonHeld(P){ const i=P.legs.findIndex(l=>l.b==='moon'); if(i<0) return [P.home,P.home]; let j=i; while(j+1<P.legs.length&&P.legs[j+1].b==='moon') j++; return [P.legs[i].t,j+1<P.legs.length?P.legs[j+1].t:P.home]; }
function moonWhere(P,t){ if(farOf(P)) return marsWhere(P,t); if(P.own&&P.what.way==='past'&&P.ev.some(x=>x.k==='pass'&&t>=x.t)&&!P.short&&!P.live) return 'Past the Moon, and not coming back'; const e=k=>P.ev.find(x=>x.k===k), s=moonLegAt(P,t); if(P.short) return moonAlarm(P); if(P.live) return 'Flown by hand'; { const x=pullNow(P,t); if(x) return x; } const g=e('go')||P.ev[0]; if(P.own&&g&&g.k==='go'&&t<g.t) return 'Round the Earth, waiting for the moment to leave'; if(g&&t<g.t) return 'Round the Earth, checking everything'; if(s.b==='moon') return e('stop')&&t>=e('stop').t?e('part')&&t>=e('part').t&&!(e('land')&&e('land').done)?t<e('part').t+PART_CLEAR?'The lander is drifting clear':'Round the Moon, lander on its way down':e('land')&&e('land').done&&t<e('up').t?'Round the Moon, lander on the ground':'In orbit round the Moon':'Close to the Moon'; return (e('leave')||e('trim'))&&t>=(e('leave')||e('trim')).t||e('pass')&&t>e('pass').t?'On the way home':'On the way to the Moon'; }
function moonInfo(rec,t){ if(farOf(moonOf(rec))) return marsInfo(rec,t);
  const P=moonOf(rec), s=moonLegAt(P,Math.min(t,P.home)), o=moonShape(s), R=s.b==='moon'?MOON_R:FM_RE, round=s.b==='moon'?'Moon':'Earth', row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, act=(label,js,main)=>`<button class="btn ${main?'launch':'ghost'}" type="button" onclick="${js}">${label}</button>`, e=moonNext(rec), burn=moonBurning(P,t), p=moonPlace(P,t), ears=worldHeard(p,t), hid=s.b==='moon'&&moonHidden(s,t), id=esc(rec.id);
  const say=burn?`<p class="moon-now">Engine burning, ${orbTime(burn.t+burn.sec/2-t)} to go</p>`:`<p class="moon-now">${moonWhere(P,t)}</p>`, bound=o.far<4.5e8&&!(s.b==='moon'&&o.far>MOON_PULL);
  return say+[row('Height over the '+round,worldFar(Math.max(0,ocLen(s.p)-R))),bound?row('Highest point',worldFar(o.far-R)):'',o.near>R-2e5&&(o.now<0||bound)?row('Lowest point',worldFar(Math.max(0,o.near-R))):'',bound&&o.lap<OC_DAY?row('One lap',orbTime(o.lap)):'',s.b==='earth'&&moonDid(P,'go')?row('To the Moon',worldFar(ocLen(ocLess(worldMoon(t),p))-MOON_R)):s.b==='moon'?row('From the Earth',worldFar(ocLen(p)-FM_RE)):'',hid||ears.length&&ocLen(p)-FM_RE>LIGHT/10?moonRadio(P,t,p,hid,row):'',rec.crew?row('Crew',rec.crew):'',P.place&&!P.lost?row(moonDid(P,'land')?'Landed at':'Lands at',landPlace(P.place).name):'',P.release&&!moonDid(P,'part')?row('Lander comes out by',RELEASES[P.release].name.toLowerCase().replace('pulled out by the ship','the ship')):'',P.lost&&!P.short?'<p class="dim">It is coming home without doing its job.</p>':''].join('')
  +(P.ev.length?`<h4>The trip</h4><ol class="moon-list">${P.ev.map(x=>`<li class="${x.done||x.t<=t?'done':x===e?'next':''}"><span>${MOON_SAYS[x.k].name}${x.dv?` <i>${fI(x.dv)} m/s</i>`:''}</span><b>${x.done||x.t<=t?'done':x===e?'in '+orbTime(x.t-t):dayToDate(Math.floor(x.t/OC_DAY)).replace(/,? \d{4}$/,'')}</b></li>`).join('')}</ol>`:'')
  +`<div class="orb-row">${ownButtons(rec,act)}${moonLanderAway(rec)?act('Follow the lander',`moonFollow('${id}')`,true):''}${e?act(e.t-t>120?'Go on to: '+MOON_SAYS[e.k].name.toLowerCase():'Go past it','moonSkip()',true):''}${pullWaits(P)&&!pullHand()&&!pullWhyNot(rec,t)?act('Dock with it yourself',`pullTake('${id}')`):''}${moonHolds(rec)||pullWaits(P)?'':moonWhyNot(rec,t)?`<p class="dim">${moonWhyNot(rec,t)}</p>`:act('Fly it yourself',`moonTake('${id}')`)}${act(P.call?'Calls are on':'Calls are off',`moonCall('${id}')`)}</div>`;
}
/* How long a word takes to get there, and when the Moon next cuts it off or gives it back. */
const LIGHT=299792458; let _moonGap=null; // the last crossing worked out: {P, from, at, hid}
function moonGap(P,t){ // the next second at which it goes behind the Moon, or comes out from behind it; null when none is near
  const G=_moonGap; if(G&&G.P===P&&t>=G.from&&t<(G.at||G.from+600)) return G.at; const out=x=>{ const s=moonLegAt(P,x); return s.b==='moon'&&moonHidden(s,x); }, [a,b]=moonHeld(P), end=Math.min(b,P.home,t+6*3600), was=out(t); let at=null;
  if(end>a) for(let x=Math.max(t,Math.min(a,end)-1);x<end;x+=120) if(out(Math.min(end,x+120))!==was){ let lo=x, hi=Math.min(end,x+120); while(hi-lo>.5){ const mid=(lo+hi)/2; if(out(mid)===was) lo=mid; else hi=mid; } at=hi; break; } _moonGap={P,from:t,at,hid:was}; return at;
}
function moonRadio(P,t,p,hid,row){ const at=moonGap(P,t), sec=(ocLen(p)-FM_RE)/LIGHT; return (hid?'':row('A word takes',`${sec.toFixed(1)} s each way`))+(at?row(hid?'In touch again':'Behind the Moon','in '+orbTime(at-t)):''); }
/* Is the Moon between it and the Earth? */
function moonHidden(s,t){ const d=ocTimes(ocUnit(worldMoon(t)),-1), k=ocDot(s.p,d); return k<0&&ocLen(ocMix(s.p,d,-k))<MOON_R; }
const moonLit=(p,sun)=>{ const d=ocDot(p,sun); return d>0?1:clampA((ocLen(ocMix(p,sun,-d))-MOON_R+8000)/16000,0,1); }; // in the shadow of the Moon or not
