/* ---------- OV-X7b: up again, on the screen ----------
   When a lander that stands somewhere may lift off, the order for it, coming back to the ship, and what becomes of a crew that does not.
   rise.js flies it. A lander that stands is in state.landed: `up` is what its upper half can do, `rec` the flight it belongs to, `crew` {id, seats} who is down there, `lift` when it is to go, `gone` that the upper half has gone. */
/* Does the ship have to wait for people who are away from it? */
const groundAway=rec=>!!rec&&((state.landers||[]).some(L=>L.rec===rec.id&&L.crew)||(state.landed||[]).some(s=>s.rec===rec.id&&s.crew));
/* Where its ship is at any second, or null when it is not round this world any more. */
const groundShip=x=>{ const rec=moonFlights().find(f=>f.id===x.rec); return rec&&moonLegAt(moonOf(rec),ocNow()).b===x.body?t=>moonLegAt(moonOf(rec),t):null; };
const groundStanding=id=>(state.landed||[]).find(s=>s.id===id)||null;
/* When it can lift off: the soonest, and the one that asks least. */
function riseChoices(s){
  if(!s.up||s.gone) return {bad:'It cannot fly again.'}; const ship=groundShip(s), rec=moonFlights().find(f=>f.id===s.rec), P=rec&&moonOf(rec), now=ocNow(); if(!ship||!P) return {bad:'Its ship is not in orbit here any more.'};
  const till=Math.min(now+10*OC_DAY,s.until||Infinity,P.own&&P.own.airEnd||Infinity); return till<now+900?{bad:'There is no time left for it.'}:riseOffers(s.body,s.up,Object.assign({rest:s.rest},s.at),ship,now+600,till);
}
let _risePick=null;
function showRise(id){
  const s=groundStanding(id); if(!s||s.gone||s.lift) return false; try{ stopTimeAuto(); }catch(e){} if(worldView) worldRate(0); const O=riseChoices(s), L=O.bad?[]:O, least=L.length?L.reduce((x,y)=>y.all<x.all?y:x):null, tok=esc(id), ms=v=>`${fI(Math.round(v))} m/s`; _risePick={id,L};
  showModal(`<h2>${esc(s.name)}: lift off</h2><p>The ascent stage has ${ms(s.up.ve*Math.log((s.up.dry+s.up.fuel)/s.up.dry))}. It climbs into a low orbit, goes over to the ship and joins it. The descent stage stays on ${esc(groundName(s.body))}.</p>${O.bad?`<p class="shop-warn bad">${esc(O.bad)}</p>`:L.map((x,i)=>`<div class="go-row"><div><b>${ownDate(x.t0)}${L.length>1?x===least?', least propellant':', soonest':''}</b><span>${ms(x.all)}, ${fI(Math.round(x.left))} left. With the ship ${orbTime(x.meet-x.t0)} after it lifts off.</span></div><button class="btn launch" type="button" onclick="riseGo('${tok}',${i})">Lift off then</button></div>`).join('')}<div class="orb-row"><button class="btn" type="button" onclick="riseGo('${tok}',-1)">Lift off now and fly it myself</button><button class="btn ghost" type="button" onclick="hideModal()">Close</button></div><p class="dim">By hand it lifts off when its thrust is more than its weight. The autopilot can take it to the ship at any moment.</p>`); return true;
}
function riseGo(id,i){
  const s=groundStanding(id), x=i>=0&&_risePick&&_risePick.id===id?_risePick.L[i]:null; if(!s||s.gone||s.lift||i>=0&&!x) return false; hideModal(); const L=riseOrder(s,x?x.t0:ocNow(),!x); if(worldView||openWorld('lander:'+L.id,.04)){ worldList(true); worldPick('lander:'+L.id); worldView.want=.045; if(!x) groundTake(L.id); worldRate(1); } return L;
}
/* The upper half is a lander of its own from here on; it stands until its time. */
function riseOrder(s,t0,byHand){
  const now=ocNow(), u=groundDir(s.body,s.at,now), p=ocTimes(u,groundR(s.body)+(s.high||0)), L={id:s.id+'u',ground:true,bot:!s.crew,rec:s.rec,crew:s.crew||null,body:s.body,name:s.name,ship:s.ship,design:s.design,k:Object.assign({},s.up,{design:s.design}),born:now-900,site0:s.at,from:{t:now,p,v:groundWind(s.body,p),nose:u,fuel:s.up.fuel,gear:false,chute:0,top:true,ground0:s.high||0,...(s.rest?{rest:s.rest}:null)},burns:[],site:null,rise:{t0,low:s.id},until:s.crew?s.until:null,rev:0};
  s.lift=t0; groundLanders().push(L); if(!byHand) log('note',`${s.name} is to lift off from ${groundName(s.body)} on ${ownDate(t0)}.`); return L;
}
/* It is off the ground: what stands there now is the lower half. */
function riseLeft(L){ const s=groundStanding(L.rise.low); if(!s||s.gone) return; findUpTo(s,s.lift||ocNow()); s.gone=true; s.stays=false; for(const k of ['crew','lift','up']) delete s[k]; log('note',`${L.name} has lifted off from ${groundName(L.body)}.`); }
/* Back with the ship. */
function riseMet(L,byHand){
  const s=groundStanding(L.rise.low), rec=moonFlights().find(f=>f.id===L.rec); riseLeft(L); if(s) s.back=true; if(rec&&!L.crew&&landerFacts(L.design,1).ladder){ const P=moonOf(rec); if(!(P.soil||(P.soil=[])).includes(L.body)) P.soil.push(L.body); } state.landers=groundLanders().filter(q=>q!==L); log('ok',`${L.name} is back with ${L.ship}${L.crew?', and the crew is aboard':''}${byHand?', flown by hand':''}.`); recordEvent('flight','ok',`${L.name} came back to ${L.ship} from ${groundName(L.body)}.`,L.crew?[aboutPerson(L.crew.id)]:undefined);
  if(worldView){ const V=worldView, here=V.id==='lander:'+L.id; V.skip=0; V.rate=Math.min(V.rate,1); worldList(true); if(here){ if(rec) worldPick('flight:'+rec.id); announceAction(`Back with the ship${L.crew?'. The crew is aboard':''}.`); } }
}
/* Each look at a crew on the ground. They do not wait for their last hour: with nothing ordered they lift off by themselves while they still can. */
function groundRecall(s,now){
  const L=(state.landers||[]).find(q=>q.rise&&q.rise.low===s.id); if(L){ if(!groundHeld(L)&&now>=L.rise.t0&&groundWay(L).out) riseLeft(L); else if(now>=s.until) groundMourn(L,'their supplies ran out on the ground.'); return; } if(now>=s.until){ s.over=true; s.why='their supplies running out'; groundMourn(s,'their supplies ran out on the ground.'); return; }
  const all=s.until-s.abs*OC_DAY; if(s.asked&&now<s.asked||s.until-now>Math.max(OC_DAY*.75,all*.35)) return; s.asked=now+OC_DAY/4; const O=riseChoices(s); if(O.bad) return; riseOrder(s,O.reduce((p,q)=>q.all<p.all?q:p).t0); log('note',`${s.name}: the supplies are running low, so the crew gets ready to lift off.`);
}
/* They are lost. The ship is not, and flies on without a crew. x: the lander, under way or standing. */
function groundMourn(x,story){
  const who=x.crew; if(!who) return; const rec=moonFlights().find(f=>f.id===x.rec), a=rec&&ownCraft(rec), P=rec&&moonOf(rec), m=Object.assign({},rec?rec.ctx.m:{id:'own_lander',name:x.name,days:1,payout:0,rep:0,profile:[]},{crew:who.seats}), ctx=Object.assign({},rec?rec.ctx:null,{m,crewId:who.id,crewed:true}), had=state.rep; state.landers=groundLanders().filter(q=>q!==x); delete x.crew; if(x.rise){ const s=groundStanding(x.rise.low); if(s){ delete s.crew; delete s.lift; } }
  state.rep-=Math.min(had,40); personnelMissionEvent(false); addSupport(supportDelta('lossCrewed'),'lossCrewed'); recordLoss(INVESTOR_CONF_SEV_CREWED); recordEvent('flight','bad',`The crew of ${x.name} was lost on ${groundName(x.body)}: ${story}`,[aboutPerson(who.id)]); loseAssignedCrew(who.id,x.name,story); state.crewLost=(state.crewLost||0)+who.seats;
  if(a){ a.crewId=null; delete a.resources.seats; delete a.resources.air; rec.crew=0; rec.ctx.crewed=false; rec.ctx.crewId=null; rec.ctx.m.crew=0; P.own.airEnd=null; ownStop(rec); }
  crewLossPage(ctx,m,{kind:'loss',subsystem:'capsule',failPhase:'deep',story}); applyEraStakes('loss of the crew'); state.poachHeat=Math.max(state.poachHeat||0,POACH_HEAT_ON_FATAL); if(rec) ownTell(rec,'The crew of the lander is lost',`${esc(story.charAt(0).toUpperCase()+story.slice(1))} That costs ${fI(Math.round(had-state.rep))} reputation.`,'bad'); triggerHearing(ctx);
}

/* A lander of your own and its ship, drawn together while they are close. For some time after it leaves, the sums have the two at one place: the picture lets it drift off, so that neither stands in the other. */
const BESIDE_FAR=4000;
function groundBeside(V,t,rel,x){
  if(typeof THREE==='undefined') return; const own=x.kind==='lander'&&x.ground&&x.lander?x.lander:null, put=(L,rec,ship)=>{
    const q=groundPose(L,t); if(!q||q.L.phase==='ground') return; const S=moonOn(moonLegAt(moonOf(rec),t),t), gap=ocLen(ocLess(q.L.p,S.p)); if(!(gap<BESIDE_FAR)) return;
    const n=moonNose(moonOf(rec),t), W=worldBody(L.body,t), off=L.rise?0:Math.max(0,8+Math.min(60,.3*Math.max(0,t-L.born))-gap); let g;
    if(ship){ const h=hullLook({kind:'capsule',rec,id:'flight:'+rec.id},t); g=V.hulls[h.key]; if(!g){ g=V.hulls[h.key]=h.make(); V.near.add(g); } g.position.copy(orbV(rel(ocMix(ocMix(S.p,n,-off),W,1)))); orbStand(g,n,ocUnit(S.p)); }
    else { g=moonLanderHull(V,{kind:'lander',body:L.body,ground:true,lander:L,rec:{id:L.id,name:L.name,ctx:{moon:L}}}); g.position.copy(orbV(rel(ocMix(ocMix(q.L.p,n,off),W,1)))); landerStand(g,ocUnit(q.nose),q.way||ocUnit(S.v)); legsFold(g,q.fold||0); }
    g.visible=true; };
  if(own){ const rec=moonFlights().find(f=>f.id===own.rec); if(rec) put(own,rec,true); } else if(x.rec&&x.way&&x.way.moon) for(const L of state.landers||[]) if(L.rec===x.rec.id) put(L,x.rec,false);
}
