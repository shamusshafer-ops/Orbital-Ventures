/* ---------- OV-X2a: go somewhere ----------
   A craft that is in orbit already chooses a place and goes, with no mission. So far: the orbits of the Earth, and the Moon.
   On its way it is a Moon flight like any other: a record in state.activeFlights with ctx.moon, so the map, the calls, the display and the hands are those of moon-flight.js and moon-hand.js.
   What is different: kind 'own', `craft` is the id of the orbit asset it is, and P.own holds {way, can, dry, ve, airEnd}. The asset stays in state.orbitAssets, the one owner of crew, hull and stores, with bodyId 'moon' while it is away.
   P.what is what it is to do: {own, way, stay, home, stayFor, days}. P.open: it stays there until it is told otherwise. P.fuel is the truth while it is away; ownKeep() writes it into the tanks.
   Faults: the odds of the same legs on a mission, drawn once as it leaves (ownDraw). A broken engine or air supply is something to get out of, not the end by itself. */
const OWN_STAYS=50*366*OC_DAY, OWN_DRIFT=60*OC_DAY, OWN_SPARE=15, OWN_LOOK=15, OWN_HOME=950, OWN_LAST=8; // s that stands for "until told otherwise"; s until a craft that cannot be helped is given up; m/s to keep in hand; days it looks ahead for a good moment; m/s for the way home from there; days of air at which a crew thinks of home
const OWN_WAYS={round:{name:'Round the Moon and home',stay:false,home:true,legs:2},stay:{name:'Into orbit round the Moon, to stay',stay:true,home:false,legs:2},back:{name:'Into orbit round the Moon, and home',stay:true,home:true,legs:3}};
const ownTrip=a=>a&&(state.activeFlights||[]).find(f=>f&&f.kind==='own'&&f.craft===a.id)||null, isOwn=rec=>!!rec&&rec.kind==='own', ownCraft=rec=>orbitAssetById(rec.craft);
const ownShield=a=>a.kind==='capsule'; // only a capsule comes through the air whole
const ownDate=t=>`${dayToDate(Math.floor(t/OC_DAY))}, ${moonClock(t)}`;

/* --- when to go --- */
/* Its orbit keeps its plane, and the Moon passes through that plane twice a month: that is when leaving is cheap. Every quarter of a day: {list:[{t,cost}], best}. */
function ownLeaves(s,out){
  const o=moonShape(s), list=[]; let best=null; if(!Number.isFinite(o.lap)) return null; for(let d=0;d<=OWN_LOOK;d+=.25){ let x=null; for(let i=0;i<36;i++){ const t=s.t+900+d*OC_DAY+i*o.lap/36, a=moonOn(s,t), L=ocLambert(a.p,worldMoon(t+out),out,o.n); if(L){ const cost=ocLen(ocLess(L.v1,a.v)); if(!x||cost<x.cost) x={cost}; } } if(!x) continue; x.t=s.t+900+d*OC_DAY; list.push(x); if(!best||x.cost<best.cost-3) best=x; } return best&&{list,best};
}
/* The whole trip from an orbit of the Earth, or null. o: {stayFor: days there, most: m/s it may cost to leave; with it, the first moment that is cheap enough}. */
function ownPlan(way,s,o){
  const W=OWN_WAYS[way], D=ownLeaves(s,W.stay?MOON_OUT:2.65*OC_DAY); if(!D) return null; const near=D.list.filter(x=>x.cost<=Math.max(D.best.cost+25,o.most||0)), tries=[near[0],D.best].filter((x,i,l)=>x&&l.indexOf(x)===i);
  for(const x of tries){ const day=Math.floor(x.t/OC_DAY), what={own:true,way,stay:W.stay,home:W.home,land:false,stayFor:o.stayFor||0,days:x.t/OC_DAY-day+(W.stay?2.9+(W.home?(o.stayFor||0)+3.6:0):6.2)}, P=moonPlan(what,s,day,x.t-s.t); if(P) return Object.assign(ownOpen(P,what,s.t),{what,day}); } return null;
}
/* Without a way home there is no end: it stays. */
function ownOpen(R,w,t){ if(R&&!w.home){ R.ev=R.ev.filter(e=>e.k!=='give'); R.home=t+OWN_STAYS; R.open=true; } return R; }
/* The rest of the trip from anywhere, for moonAgain. */
function ownRest(w,did,s,P,job){
  if(w.to) return ownFarRest(w,did,s,P,job); /* own-far.js */
  if(!job) return P.own.can?moonRest(Object.assign({},w,{home:true}),did,s,P.day,false):null; if(!did.go&&s.b==='earth'&&Number.isFinite(moonShape(s).lap)&&moonShape(s).far<2.5e8){ const R=ownPlan(w.way,s,{stayFor:w.stayFor}); if(!R) return null; w.days=R.day-P.day+R.what.days; return {legs:R.legs.slice(1),ev:R.ev,home:R.home,open:R.open,cost:moonNeed(R.ev)}; }
  return ownOpen(moonRest(w,did,s,P.day,true),w,s.t);
}

/* --- what it has --- */
const ownOrbit=a=>{ const t=ocNow(), x=ocPathOf(a), q=ocAt(x,t-x.t); return {t,b:'earth',p:q.p,v:q.v}; };
/* Write what was spent into the tanks: the big engine's propellant first, so that the small jets are left for the end. */
function ownKeep(rec){ const a=ownCraft(rec), P=moonOf(rec); if(!a||!P) return; const R=a.resources, d=ocLeft(a)-P.fuel; if(d<.001) return; const f=ocFuelDv(a), big=Math.min(d,f); R.fuel=Math.max(0,ocDry(a)*(Math.exp((f-big)/ocVe(a))-1)); R.rendezvousDv=Math.max(0,R.rendezvousDv-(d-big)); }
/* The job as moon-flight.js reads one. */
const ownJob=(a,w)=>({id:'own_'+a.id,proc:true,name:a.name,crew:a.crewId?a.resources.seats||1:0,days:Math.max(1,Math.ceil(w.days)),payout:0,rep:0,modules:[],profile:['Trans-Lunar Injection'].concat(w.stay?['Lunar Orbit Insertion']:[],w.home?['Trans-Earth Injection']:[]).map(name=>({name,dv:0,by:'transfer'}))});
/* Would its capsule bring the crew through the air from there? '' or what goes wrong. */
function ownDoom(a,trip){ const S=a.vehicleSnapshot&&a.vehicleSnapshot.launchSpec, d=S&&S.capsule||null; if(!a.crewId||!d) return null; const r=capsuleRead({id:'own_'+a.id,crew:a.resources.seats||1,days:(a.resources.spent||0)+8,profile:[{name:'Trans-Lunar Injection'}],...(trip?{trip,body:tripTo(trip),days:(a.resources.spent||0)+trip.days}:null)},d,null); return r&&r.doom||null; }

/* --- the odds --- */
/* {engine, air}: the chance that each lasts, as on a mission with these legs, flown by the rocket that brought it up. The rest of a mission's dangers are behind it. */
function ownOdds(a,legs,days){
  const spec=a.vehicleSnapshot&&a.vehicleSnapshot.launchSpec, base=MISSIONS.find(m=>m.id==='luna_orbit'), R=a.resources, crew=a.crewId?R.seats||1:0, m=Object.assign({},base,{crew,days:Math.ceil(days),profile:base.profile.filter(l=>/^(Launch|Trans-|Lunar Orbit)/.test(l.name))});
  const read=()=>whatIf(Object.assign({outside:null},R.eng?{transfer:{eng:R.eng,prop:Math.max(1,R.tank||R.fuel||1),count:1}}:null),()=>{ const r=subsystemReport(m,computeVehicle(),{inSpaceLegs:legs},crew>0,1), of=k=>{ const s=r.subsystems.find(x=>x.key===k); return s?s.rel:1; }; return {engine:of('deep_propulsion'),air:crew?of('life_support'):1}; });
  return spec&&Array.isArray(spec.stages)?withOrderSpec({missionId:base.id,spec:Object.assign(queueSpecSnapshot(base),plainRecord(spec))},read):read();
}
/* Drawn once, as it leaves. Where a fault shows is the burn it is needed for, or half way home for the air. */
function ownDraw(rec,legs,days){
  const a=ownCraft(rec), P=moonOf(rec), at=k=>{ const e=P.ev.find(x=>x.k===k&&!x.done); return e&&e.t; }; let k=null, o; _hazardTruth=true; try{ o=ownOdds(a,legs,days); }finally{ _hazardTruth=false; }
  if(_devForceOutcome){ k={success:null,partial:null,loss:'engine',strand:a.crewId?'air':'engine'}[_devForceOutcome]; _devForceOutcome=null; } else { const x=campaignRandom(), y=campaignRandom(); k=x>o.engine?'engine':y>o.air?'air':null; }
  P.bad=null; P.stopAt=null; delete P.stop; if(k==='engine') P.bad=P.what.home&&a.crewId&&P.what.stay||!P.what.stay||moonDid(P,'stop')?'leave':P.what.air?null:'stop'; if(k==='air'){ P.bad='time'; const h=at('leave')||at('trim')||at('pass'); P.stopAt=P.stop=h?(h+P.home)/2:(at('stop')||ocNow())+2*OC_DAY; } ownStop(rec); return k;
}
/* When it next needs somebody by itself: a fault, or the last of the air where no way home is planned. */
function ownStop(rec){ const P=moonOf(rec); if(P.short){ rec.arriveAbs=Math.ceil(P.stop/OC_DAY); return; } const f=moonFaultAt(P), end=P.open&&P.own.airEnd||Infinity, t=Math.min(f||Infinity,end); if(Number.isFinite(t)) P.stop=t; else delete P.stop; rec.arriveAbs=Math.ceil(P.home/OC_DAY); }

/* --- setting out --- */
/* Why it cannot go anywhere now, or ''. */
function ownWhy(a){
  if(!a) return 'It is not there any more.'; if(a.kind==='satellite') return 'A satellite has no engine for that.'; if(ownTrip(a)) return 'It is under way already.'; if(a.bodyId!=='earth'||a.status!=='free') return 'Undock it first.'; if(activeOrbitDockOperationForAsset(a.id)) return 'It is meeting another craft. Finish that first.'; const F=ocFigures(ocPathOf(a)); return !F||F.peri<OC_AIR+20?'Its orbit dips into the air. Raise it first.':'';
}
/* One way to the Moon, worked out for this craft: {way, P, need, left, arrives, home, bad: it cannot go, warn: it can, but}. */
function ownOffer(a,way,o){
  const W=OWN_WAYS[way], s=ownOrbit(a), fuel=ocLeft(a), P=ownPlan(way,s,{stayFor:o.stayFor,most:o.soon?fuel-OWN_SPARE-(W.stay?880:20)-(way==='back'?920:0):0}), out={way,name:W.name,P}; if(!P) return Object.assign(out,{bad:'No way there was found from this orbit.'});
  const need=moonNeed(P.ev), left=ownSpend(a,P.ev,s.t), air=airLeft(a), there=P.ev.find(e=>e.k==='stop'||e.k==='pass'), crew=!!a.crewId, doom=W.home&&crew?ownDoom(a):null; Object.assign(out,{need,left,go:P.ev[0].t,arrives:there.t,home:P.open?null:P.home,days:((P.open?there.t:P.home)-s.t)/OC_DAY,doom});
  if(left<OWN_SPARE) out.bad=`${fI(Math.ceil(OWN_SPARE-left))} m/s short.`; else if(doom) out.bad=`The crew would not get home. ${doom.text}`; else if(air!=null&&(out.home||there.t)-s.t>air*OC_DAY) out.bad=`Air for ${fI(Math.ceil(((out.home||there.t)-s.t)/OC_DAY-air))} more days is needed.`;
  if(!out.bad&&P.open){ const later=left>=OWN_HOME&&ownShield(a), rest=air!=null?air-out.days:Infinity; if(crew) out.warn=ownDoom(a)?`One way: ${ownDoom(a).text}`:!later?'One way: it will not have the fuel to come home. The crew lives until the air runs out.':rest<5?'One way: there will not be enough air left for the way home.':null; if(!out.warn&&later) out.note=crew?`It can come home later. The crew must start back with about ${OWN_LAST} days of air left, and does so by itself.`:'It can come home later.'; if(!crew&&!later) out.note='One way: it stays there for good.'; }
  if(!out.bad&&!P.open&&!ownShield(a)) out.warn='It has no heat shield, and burns up in the air when it comes back.'; return out;
}
/* Go. */
function ownGo(id,way,o){
  if(!guardOrdinaryAction('A trip')) return {ok:false,why:'Ordinary actions are suspended.'}; if(typeof orbKeep==='function'&&_orb&&_orb.id===id) orbKeep(); const a=orbitAssetById(id), why=ownWhy(a); if(why||!OWN_WAYS[way]) return {ok:false,why:why||'There is no such way.'};
  const to=o&&o.to||'moon', O=o&&o.trip?ownFarOffer(a,to,way,o.trip):ownOffer(a,way,o||{}); if(O.bad) return {ok:false,why:O.bad}; if(orbView||_orb&&_orb.id===id) closeOrbit(true); const now=ocNow(), R=a.resources, crew=a.crewId?R.seats||1:0, P=Object.assign({},O.P), m=ownJob(a,P.what), E=R.eng&&ENGINES[R.eng];
  const rec={id:'flt'+(++_flightSeq),kind:'own',craft:a.id,mission:m.id,name:a.name,launchAbs:absDay(),arriveAbs:0,phase:'cruise',deferred:true,ship:shipOf(a)||null,crew,marginSnapshot:null,ctx:{m,crewed:crew>0,crewId:null,hullId:null,outcome:{kind:'success'},sim:null,moon:P}};
  Object.assign(P,{id:rec.id,own:{can:ownShield(a),dry:ocDry(a),ve:ocVe(a),airEnd:R.air!=null&&crew?now+R.air*OC_DAY:null},fuel:ocLeft(a),spare:0,over:0,live:false,tr:E?{eng:R.eng,count:1}:null,given:{kind:'success'},bad:null,stopAt:null,days:P.what.days,call:true}); P.spare=Math.max(0,P.fuel-moonNeed(P.ev)); R.deep=1;
  state.activeFlights=state.activeFlights||[]; state.activeFlights.push(rec); a.bodyId=to; moonBurns(P,rec.ctx,P.tr); ownDraw(rec,OWN_WAYS[way].legs,O.days);
  log('note',`${a.name} is to go to ${farName(P)}${P.open?' and stay there':P.what.stay?' and come back':', past it and home'}. It leaves on ${ownDate(O.go)}.`); return {ok:true,rec};
}
/* Before it has left: back to what it was, a craft in orbit. */
const ownMayStop=rec=>{ const P=moonOf(rec), s=moonLegAt(P,ocNow()), F=s.b==='earth'&&!moonDid(P,'go')&&ocFigures(s); return !!F&&F.apo<OC_FAR&&!P.live; };
function ownCancel(id){
  const rec=moonFlights().find(f=>f.id===id); if(!isOwn(rec)||!ownMayStop(rec)) return false; const a=ownCraft(rec), s=moonLegAt(moonOf(rec),ocNow()), F=ocFigures(s); if(moonHolds(rec)) moonGive(true); ownKeep(rec); completeFlight(rec); a.bodyId='earth'; delete a.resources.deep; a.path={t:s.t,p:s.p,v:s.v}; a.orbit={band:ocBand(F),inclination:Math.round(F.tilt*100)/100};
  log('note',`${a.name} stays in orbit round the Earth. The trip is called off.`); if(worldView){ worldList(true); worldPick(a.id); worldShow(true); } return true;
}

/* --- another plan on the way --- */
/* What it can still do from where it is: [{way, name, R, need, left, home, bad, now: it is the plan already}]. more: days it is to stay from now. */
function ownChoices(rec,more){
  if(farOf(moonOf(rec))) return ownFarChoices(rec);
  const P=moonOf(rec), did=moonState(P), a=ownCraft(rec), t=ocNow(), s=moonLegAt(P,t), there=did.stop, list=did.leave||did.pass?[]:there?['stay','back']:['round','stay','back']; ownKeep(rec);
  return list.map(way=>{ const W=OWN_WAYS[way], day=Math.floor(t/OC_DAY), w={own:true,way,stay:W.stay,home:W.home,land:false,stayFor:more||0,days:t/OC_DAY-day+(there?0:W.stay?3.4:6.4)+(more||0)+3.6}, q=Object.assign({},P,{day,what:w}); let R=null; try{ R=ownRest(w,did,s,q,true); }catch(e){ console.warn('Own trip',e); }
    const out={way,name:there?way==='stay'?'Stay in orbit round the Moon':'Come home':W.name,w,R,day,now:P.what.way===way&&!P.lost&&!P.short}; if(!R) return Object.assign(out,{bad:'There is no way to do that from here.'}); const need=moonNeed(R.ev), doom=W.home?ownDoom(a):null; Object.assign(out,{need,left:P.fuel-need,home:R.open?null:R.home});
    if(P.fuel<need) out.bad=`${fI(Math.ceil(need-P.fuel))} m/s short.`; else if(doom) out.bad=doom.text; else if(P.own.airEnd&&R.home>P.own.airEnd&&!R.open) out.bad='There is not enough air for that.'; else if(R.open&&a.crewId&&(out.left<OWN_HOME||P.own.airEnd-t<OWN_LAST*OC_DAY)) out.warn='The crew could not come home after that.'; else if(!R.open&&!P.own.can) out.warn='It burns up in the air: it has no heat shield.'; return out; });
}
function ownOrder(id,way,more){
  const rec=moonFlights().find(f=>f.id===id); if(!isOwn(rec)) return false; if(moonHolds(rec)) moonGive(true); const P=moonOf(rec), c=ownChoices(rec,more).find(x=>x.way===way); if(!c||c.bad) return false; const s=moonLegAt(P,ocNow()), fresh=P.open&&c.w.home; P.what=c.w; P.day=c.day; P.days=c.w.days; rec.ctx.m=ownJob(ownCraft(rec),c.w); if(P.open&&!c.w.home) return true; delete P.last;
  moonAgain(rec,s); if(fresh&&!P.bad) ownDraw(rec,1,farOf(P)?c.w.days:4); log('note',`${rec.name}: ${c.w.way==='drop'?'it gives up its trip and comes home':way==='round'?'it will go round the Moon and come home':way==='stay'?`it will stay in orbit round ${farName(P)}`:`it will come home, leaving ${farName(P)} on ${ownDate((P.ev.find(e=>e.k==='leave')||{t:P.home}).t)}`}.`); if(worldView) worldShow(true); return true;
}

/* --- what happens to it --- */
/* Each day: a crew that stays goes home while it still can. True when the clock should stop. */
function ownDay(){
  for(const rec of moonFlights().filter(isOwn)){ const P=moonOf(rec); if(!P.open||!P.own.airEnd||P.live||moonHolds(rec)||P.short||!moonDid(P,'stop')) continue; if(farOf(P)){ if(ownFarDay(rec)) return true; continue; } if(P.own.airEnd-ocNow()>OWN_LAST*OC_DAY) continue; if(P.fuel>=700&&ownOrder(rec.id,'back',0)){ ownTell(rec,'The crew starts for home',`The air is running low, so ${esc(rec.name)} goes home while it still can.`); return true; } if(!P.told){ P.told=true; ownTell(rec,'The air is running out',`${esc(rec.name)} has air for ${Math.max(0,Math.floor((P.own.airEnd-ocNow())/OC_DAY))} more days, and no way home.`); return true; } } return false;
}
function ownTell(rec,title,text,gone){ try{ stopTimeAuto(); }catch(e){} log(gone==='bad'?'bad':'note',`${rec.name}: ${title.charAt(0).toLowerCase()+title.slice(1)}. ${String(text).replace(/<[^>]*>/g,'')}`); if(!animEnabled||modalOpen()) return; showModal(`<h2>${esc(rec.name)}: ${title.charAt(0).toLowerCase()+title.slice(1)}</h2><p>${text}</p><div class="orb-row">${gone?'':`<button class="btn launch" type="button" data-first onclick="moonGoTo('${esc(rec.id)}')">Go to it</button>`}<button class="btn ghost" type="button" onclick="hideModal()">${gone?'Close':'Later'}</button></div>`); }
/* Its moment has come: home, a fault, or the end. Called by pumpFlightArrivals. */
function ownReaches(rec){
  const P=moonOf(rec), now=ocNow(), o=rec.ctx.outcome||{}, stop=P.stop!=null&&P.stop<=now&&P.stop<=P.home; if(!ownCraft(rec)){ completeFlight(rec); return; } ownKeep(rec); if(stop&&P.bad&&!P.short&&o.certain!=='flown') return ownFault(rec); if(!stop) return ownHome(rec);
  return ownLost(rec,P.short||o.certain==='flown'?o.story||'it could not be helped.':'the air ran out, far from home.');
}
/* Something breaks. What is left is a ship with small jets, or one with little air, and a new plan for it if there is one. */
function ownFault(rec){
  const P=moonOf(rec), a=ownCraft(rec), R=a.resources, now=ocNow(), kind=P.bad, live=P.live; if(moonHolds(rec)) moonGive(true); const from=live?null:P.legs.filter(l=>l.t<P.stop-.01).pop()||P.legs[0], s=live?moonLegAt(P,now):kind==='time'?moonLegAt(P,now):moonOn(from,now); P.bad=null; P.stopAt=null; delete P.stop;
  if(kind==='time'){ R.air=Math.min(R.air==null?4:R.air,4); P.own.airEnd=Math.min(P.own.airEnd||Infinity,now+4*OC_DAY); } else { R.fuel=0; R.tank=0; P.fuel=Math.max(0,R.rendezvousDv); P.tr=null; } moonAgain(rec,s); ownStop(rec);
  const what=kind==='time'?['The air supply has broken down','There is air for four days, not more.']:['The engine does not light',`Its propellant is of no use now. The small jets have ${fI(Math.floor(P.fuel))} m/s.`], then=P.short?moonAlarm(P):P.open?'It stays where it is.':`There is a way home: it would be back on ${ownDate(P.home)}.`; ownTell(rec,what[0],`${what[1]} ${then}`); if(worldView) worldShow(true);
}
/* Down through the air of the Earth. */
function ownHome(rec){
  const a=ownCraft(rec), P=moonOf(rec), from=farName(P), doom=ownDoom(a,farOf(P)&&P.what.trip.back?P.what.trip:null), shield=ownShield(a); if(doom) return ownLost(rec,doom.story,'return'); ownPutDown(rec); completeFlight(rec); a.bodyId='earth'; a.path=null; const name=a.name, crew=a.crewId; returnOrbitAsset(a.id);
  recordEvent('flight',shield?'ok':'note',shield?`${name} came home from ${from}.`:`${name} came back from ${from} and burned up in the air.`,[aboutPerson(crew)]); ownTell(rec,shield?'It is home':'It has burned up',shield?`${esc(name)} came down on ${dayToDate(absDay())}${crew?', and the crew is well':''}.`:`${esc(name)} came back into the air without a heat shield, as was known.`,'ok');
}
/* The map lets go of it. */
function ownPutDown(rec){ if(worldView&&(moonHolds(rec)||worldView.id==='flight:'+rec.id)) closeWorld(true); }
/* It is lost, and whoever is aboard with it: what that costs is what it costs on a mission. */
function ownLost(rec,story,phase){
  const a=ownCraft(rec), h=hullById(a.hullId), crew=a.crewId, seats=a.resources.seats||1, m=Object.assign({},rec.ctx.m,{crew:crew?seats:0}), ctx=Object.assign({},rec.ctx,{m,crewId:crew,hullId:a.hullId}), outcome={kind:'loss',subsystem:phase?'capsule':'deep_propulsion',failPhase:phase||'deep',story}; ownPutDown(rec); completeFlight(rec); state.orbitAssets=orbitAssetList().filter(x=>x!==a); if(h){ h.status='lost'; addHullEvent(h,'lost',m.id); }
  const had=state.rep; state.rep-=Math.min(had,crew?40:8); personnelMissionEvent(false); addSupport(supportDelta(crew?'lossCrewed':'lossUncrewed'),crew?'lossCrewed':'lossUncrewed'); recordLoss(crew?INVESTOR_CONF_SEV_CREWED:INVESTOR_CONF_SEV_UNCREWED); const who=[aboutPerson(crew)]; recordEvent('flight','bad',`${a.name} was lost: ${story}`,who);
  for(const g of a.guests||[]) loseAssignedCrew(g,a.name,story); if(crew){ loseAssignedCrew(crew,a.name,story); state.crewLost=(state.crewLost||0)+seats; crewLossPage(ctx,m,outcome); applyEraStakes('loss of the crew'); state.poachHeat=Math.max(state.poachHeat||0,POACH_HEAT_ON_FATAL); }
  ownTell(rec,crew?'The ship and its crew are lost':'It is lost',`${esc(story.charAt(0).toUpperCase()+story.slice(1))} That costs ${fI(Math.round(had-state.rep))} reputation.`,'bad'); if(crew) triggerHearing(ctx);
}

/* --- on the screen --- */
let _go=null; // the choice on the screen: {id, stayFor, soon}
function showGo(id,change){
  const a=orbitAssetById(id); if(_orb&&_orb.id===id) orbKeep(); const why=ownWhy(a); if(why){ announceAction(why); return false; } if(!_go||_go.id!==id) _go={id,stayFor:3,soon:false,to:'moon',far:'stay'}; if(change) Object.assign(_go,change); _go.stayFor=clampA(Math.round(Number(_go.stayFor)||0),1,300); const air=airLeft(a), tok=esc(id), F=ocFigures(ocPathOf(a)), row=(k,x)=>`<div class="shop-row"><span>${k}</span><b>${x}</b></div>`;
  const orbits=ORBIT_BAND_ORDER.filter(b=>b!==a.orbit.band).map(b=>{ const cost=orbitRelocationCost(a,{band:b,inclination:a.orbit.inclination}), ok=ocLeft(a)>=cost; return `<div class="go-row"><div><b>${orbKm(OC_BANDS[b])} up</b><span>${fI(Math.round(cost))} m/s, ${ok?`${fI(Math.floor(ocLeft(a)-cost))} left after it`:`<span class="shop-warn bad">${fI(Math.ceil(cost-ocLeft(a)))} m/s short</span>`}</span></div><button class="btn ghost" type="button" ${ok?'':'disabled'} onclick="ownMove('${tok}','${b}')">Go</button></div>`; }).join('');
  const far=_go.to!=='moon', moon=far?'':Object.keys(OWN_WAYS).map(w=>ownOffer(a,w,_go)).map(O=>`<div class="go-row"><div><b>${O.name}</b>${O.P?`<span>Leaves ${ownDate(O.go)}, there ${dayToDate(Math.floor(O.arrives/OC_DAY))}${O.home?`, home ${dayToDate(Math.floor(O.home/OC_DAY))}`:''}</span><span>${fI(O.need)} m/s${O.left>=0?`, ${fI(Math.floor(O.left))} left after it`:''} · ${O.days.toFixed(1)} days</span>`:''}${O.bad?`<span class="shop-warn bad">${esc(O.bad)}</span>`:O.warn?`<span class="shop-warn">${esc(O.warn)}</span>`:O.note?`<span>${esc(O.note)}</span>`:''}</div><button class="btn ${O.bad?'ghost':'launch'}" type="button" ${O.bad?'disabled':''} onclick="ownStart('${tok}','${O.way}')">${O.warn?'Go anyway':'Go'}</button></div>`).join('');
  const long=far?Math.round((TRIP_TO[_go.to].out[0]+TRIP_TO[_go.to].out[1])/2)*(_go.far==='stay'?1:2):10, odds=ownOdds(a,3,long), pc=x=>x>.995?'over 99%':Math.round(x*100)+'%';
  showModal(`<h2>Where should ${esc(a.name)} go?</h2>${row('In the tanks',orbMs(ocLeft(a)))}${pumpGoHTML(a)}${air!=null?row('Air and food',`${fI(air)} days for ${a.resources.seats||1}`):''}${row('Now',`${orbKm(F.peri)} to ${orbKm(F.apo)} up`)}
  <div class="shop-tabs go-to" role="group" aria-label="Where to">${['moon'].concat(Object.keys(TRIP_TO)).map(k=>`<button type="button" class="${_go.to===k?'on':''}" aria-pressed="${_go.to===k}" onclick="showGo('${tok}',{to:'${k}'})">${k==='moon'?'The Earth and the Moon':TRIP_TO[k].name}</button>`).join('')}</div>
  ${far?ownFarHTML(a,_go):`<h3>Round the Earth</h3>${orbits}<h3>The Moon</h3><div class="row"><label for="goStay">Days in orbit there</label><input id="goStay" type="number" min="1" max="300" value="${_go.stayFor}" style="width:74px" onchange="showGo('${tok}',{stayFor:this.value})"><div class="shop-tabs" style="margin:0 0 0 auto" role="group" aria-label="When to leave">${[[false,'When it is cheapest'],[true,'As soon as the fuel allows']].map(([v,t])=>`<button type="button" class="${_go.soon===v?'on':''}" aria-pressed="${_go.soon===v}" onclick="showGo('${tok}',{soon:${v}})">${t}</button>`).join('')}</div></div>${moon}<p class="dim">Twice a month the Moon passes through the plane of this orbit, and then it is cheap to leave.</p>`}
  <p class="dim">The engine lasts for there and back with ${pc(odds.engine)} certainty${a.crewId?`, the air supply with ${pc(odds.air)}`:''}.</p><div class="orb-row"><button class="btn ghost" type="button" onclick="hideModal()">Close</button></div>`,true); return true;
}
function ownMove(id,band){ const r=relocateOrbitAsset(id,band); if(!r.ok){ announceAction(r.why); return false; } if(orbView&&_orb&&_orb.id===id){ hideModal(); openOrbit(id); return true; } if(worldView){ hideModal(); worldList(true); worldPick(id); return true; } showOrbitAssetOperations(id); return true; }
function ownStart(id,way,i){ const a=orbitAssetById(id), G=_go||{}, O=i!=null&&a&&ownFarOffers(a,G.to,way)[i], r=ownGo(id,way,i==null?Object.assign({},G,{to:null}):{to:G.to,trip:O&&O.trip}); if(!r.ok){ announceAction(r.why); showGo(id); return false; } _go=null; hideModal(); if(!moonGoTo(r.rec.id)) render(); return true; }
/* Another plan, from the map. */
let _ownMore=0;
function showOwnPlan(id,more){
  const rec=moonFlights().find(f=>f.id===id); if(!isOwn(rec)) return false; if(more!=null) _ownMore=clampA(Math.round(Number(more)||0),0,300); const P=moonOf(rec), L=ownChoices(rec,_ownMore), tok=esc(id);
  showModal(`<h2>${esc(rec.name)}: another plan</h2><p>${fI(Math.floor(P.fuel))} m/s in the tanks${P.own.airEnd?`, air for ${fI(Math.floor((P.own.airEnd-ocNow())/OC_DAY))} days`:''}.</p>${L.length?farOf(P)?'':`<div class="row"><label for="ownMore">Days to stay there first</label><input id="ownMore" type="number" min="0" max="300" value="${_ownMore}" style="width:74px" onchange="showOwnPlan('${tok}',this.value)"></div>`:`<p>${farOf(P)&&!moonDid(P,'leave')&&!moonDid(P,'pass')&&P.what.way!=='drop'?`It is on its way to ${farName(P)}, and cannot turn back. In orbit there it can be told something else.`:'It is on its way home, and stays on it.'}</p>`}${L.map(c=>`<div class="go-row"><div><b>${c.name}</b>${c.R&&c.need?`<span>${fI(c.need)} m/s still to burn${c.left>=0?`, ${fI(Math.floor(c.left))} left after it`:''}${c.home?`, home ${ownDate(c.home)}`:''}</span>`:''}${c.bad?`<span class="shop-warn bad">${esc(c.bad)}</span>`:c.warn?`<span class="shop-warn">${esc(c.warn)}</span>`:''}</div><button class="btn ${c.bad||c.now&&!c.w.home?'ghost':'launch'}" type="button" ${c.bad||c.now&&!c.w.home?'disabled':''} onclick="hideModal();ownOrder('${tok}','${c.way}',${_ownMore})">${c.now&&!c.w.home?'The plan now':'Do this'}</button></div>`).join('')}<div class="orb-row"><button class="btn ghost" type="button" onclick="hideModal()">Close</button></div>`); return true;
}
/* Its buttons on the map. */
function ownButtons(rec,act){ if(!isOwn(rec)) return ''; const id=esc(rec.id), P=moonOf(rec); return (ownMayStop(rec)?act('Call off the trip',`ownCancel('${id}')`):'')+(P.live||moonDid(P,'leave')||moonDid(P,'pass')?'':act('Another plan',`showOwnPlan('${id}')`)); }
