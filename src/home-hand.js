/* ---------- OV-E4: the way down by hand ----------
   The pilot chooses the moment to brake, throws off the service section, turns the shield forward, rolls the lift up or down to hold the push and to reach the ships, and opens the parachutes.
   Any step can be left to the autopilot, and everything is, unless the player says otherwise (state.homeHand).
   RULE: an order is only written down ([second, what, more] in `hand`) and the whole fall is then flown again with it: enFly() in entry.js is the one place where anything happens, and airFate() still the only judge.
   So what has been flown never changes, the forecast is always true ("if you do nothing more"), and a fall that is closed and opened again goes on from the same second.
   RULE: a fall nobody flies any more is the autopilot's from that second on (homeGiven). Nothing here is left to chance.
   A mission's capsule is flown here before its flight is settled (holdForHome): `_orb.home` is that flight, and its capsule is no craft of the company's fleet. */
const HOME_STEP=.05, HOME_JOURNAL='ov_home_journal', HOME_WARM=3e4; // s, the grid orders are written on (the shortest step of enFly); where a reload finds them; W/m² from where the air is hot
const HOME_WORDS={off:['Throw off the service section','Service section off'],turn:['Turn the shield forward','Shield forward'],drogue:['Open the small parachutes','Small parachutes'],mains:['Open the main parachutes','Main parachutes'],drop:['Drop the heat shield','Heat shield dropped'],retro:['Fire the landing motors','Landing motors']};
/* What weighs on a capsule until it is thrown off, in kg. */
const homeRest=(a,seats)=>{ const c=capStockKg(seats); return a.home?c*.7:Math.max(200,(ocDry(a)+Math.max(0,a.resources.fuel||0))*1000-c); };
/* What it says when the wrong side met the wind. */
function homeBare(E,at){ return E.dropAt>=0&&E.mainsAt<0?`its heat shield was dropped too early, and it burned up ${at} up.`:E.offAt<0||E.ripped?`the service section was still on, so its heat shield was covered, and it burned up ${at} up.`:`it met the air without its heat shield in front, and burned up ${at} up.`; }
/* The steps this craft has, in order. */
function homeSteps(B){ const L=B.whole?[]:['off','turn']; if(!B.cap.bold) L.push('drogue'); L.push('mains'); if(B.cap.soft>0) L.push('drop','retro'); return L; }
/* The orders with everything given back to the autopilot at second t. */
const homeTick=t=>Math.ceil(Math.max(0,t)/HOME_STEP-1e-6)*HOME_STEP;
const homeGiven=(hand,t)=>hand?hand.concat([[homeTick(t),'auto','all']]):null;
/* Who has a step now. */
function homeOwn(D){ const own={}, t=_orb?_orb.t-D.t0:0; for(const [,k,v] of D.hand||[]) if(k==='own'||k==='auto'){ for(const x of v==='all'?EN_STEPS:[v]) own[x]=k==='own'; } else if(k==='roll') own.roll=true; return own; }
const homeBy=D=>!!D&&!!D.hand&&Object.values(homeOwn(D)).some(Boolean);

/* --- giving orders --- */
function homeOrder(k,v){
  const O=_orb, D=O&&O.fall; if(!D||O.down||!D.F.body.home) return false; const t=homeTick(O.t-D.t0), L=D.hand=(D.hand||[]).filter(x=>!(x[0]===t&&k==='roll'&&x[1]==='roll')); L.push(v===undefined?[t,k]:[t,k,v]);
  D.F=airFate(orbCraft(),D.F.s,L); O.moved=true; if(orbView) D.near=null; homeWrite(O); return true;
}
/* Do a step. */
function homeDo(k){
  const O=_orb, D=O&&O.fall; if(!D||O.down||O.wait) return false; const E=D.F.E, t=O.t-D.t0, w=homeState(D,k,t); if(w.done) return false; if(w.not){ O.say=w.not; orbShow(); return false; }
  const own=homeOwn(D); if(!own[k]) homeOrder('own',k); homeOrder(k); O.say={off:'The service section is off.',turn:'Turning the shield forward.',drogue:'The small parachutes are out.',mains:'The main parachutes are out.',drop:'The heat shield is off.',retro:'Fire!'}[k]; try{ (k==='turn'?sfxTick:k==='retro'?sfxBoom:sfxSep)(); }catch(e){} orbShow(); return true;
}
/* The step that comes next, for the one key that does it. */
function homeNext(D,t){ return homeSteps(D.F.body).find(k=>!homeState(D,k,t).done)||null; }
function homeRoll(v,by){ const O=_orb, D=O&&O.fall; if(!D||O.down||O.wait||!D.F.body.cap.lift) return false; const was=homeTurn(D), x=clampA(by?Math.round((was+v)*4)/4:v,-1,1); if(homeOwn(D).roll&&Math.abs(x-was)<.01) return false; homeOrder('roll',x); O.say=x>.7?'Lift up: gentler, and farther.':x<-.7?'Lift down: harder, and shorter.':''; orbShow(); return true; }
const homeTurn=D=>{ const L=(D.hand||[]).filter(x=>x[1]==='roll'); return homeOwn(D).roll&&L.length?L[L.length-1][2]:clampA(homeAt(D,_orb.t-D.t0).turn||0,-1,1); };
const homeAt=(D,t)=>{ const P=D.F.E.points; let lo=0, hi=P.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(P[m].t<=t) lo=m; else hi=m; } return P[lo]||{}; };
/* Take a step, or all of them; or give them to the autopilot. */
function homeMine(k,on){ const O=_orb; if(!O||!O.fall) return false; const r=homeOrder(on?'own':'auto',k); if(k==='all'){ O.say=on?'You have it.':'The autopilot has it.'; if(on&&O.fall.F.body.cap.lift) homeOrder('roll',Math.round(clampA(homeAt(O.fall,O.t-O.fall.t0).turn||0,-1,1)*4)/4); } orbShow(); return r; }
/* The choice that lasts: who flies the next one. */
function homePref(on){ state.homeHand=!!on; const O=_orb; if(O&&O.home&&!O.fall) homeWrite(O); if(orbView) orbShow(true); else render(); }

/* --- how a step stands --- */
/* {done, auto: the second it was done, now: it is time, late, not: why it cannot be done yet, warn} at second t of the fall. */
function homeState(D,k,t){
  const E=D.F.E, B=D.F.body, q=homeAt(D,t), when={off:E.offAt,turn:E.faceAt,drogue:E.drogueAt,mains:E.mainsAt,drop:E.dropAt,retro:E.retroAt}[k], own=homeOwn(D), told=(D.hand||[]).some(x=>x[1]===k), plain=!D.hand, at=plain&&k==='turn'?0:when, auto=plain&&(k==='drop'||k==='retro'); if(told||!auto&&at>=0&&at<=t+1e-6) return {done:true,at}; const s={done:false,at:at>t?at:null};
  const hot=q.heat>HOME_WARM, tear=k==='mains'?B.cap.holds||3800:(B.cap.holds||3800)*EN_DROGUE_HOLDS;
  if(k==='off') Object.assign(s,{now:true,late:hot}); else if(k==='turn') Object.assign(s,E.offAt>=0&&E.offAt<=t?{now:true,late:hot}:{not:'The service section is still in front of the shield.'});
  else if(k==='drogue'||k==='mains'){ const high=k==='mains'?EN_MAINS:EN_DROGUE; if(!B.whole&&!(E.offAt>=0&&E.offAt<=t)) s.not='The parachutes are under the service section’s cables. Throw it off first.'; s.now=q.alt<=high; s.late=q.alt<high*.55; if(q.q>tear||q.heat>EN_MELT) s.warn='They would tear at this speed.'; else if(!s.now&&q.q<20&&q.alt>6e4) s.warn='Far too high.'; }
  else if(k==='drop'){ s.now=E.mainsAt>=0&&t-E.mainsAt>13&&t>=E.mainsAt; if(!(E.mainsAt>=0&&E.mainsAt<=t)) s.warn='It is still needed.'; } else { const drop=E.dropAt>=0&&E.dropAt<=t; if(!drop) s.not='The landing motors are behind the heat shield. Drop it first.'; else if(!(E.mainsAt>=0&&E.mainsAt<=t)) s.warn='Too early.'; s.fire=homeFire(B,q); s.now=drop&&q.alt<=s.fire+.6; }
  s.own=!!own[k]; return s;
}
/* How high over the ground the landing motors should fire, in m: they have done their work just as it touches. */
const homeFire=(B,q)=>Math.max(.6,q.air*EN_KICK-.5*B.cap.soft*EN_KICK+q.air*.1);
/* Seconds of this fall at which the clock slows down by itself for a step that is the pilot's. */
function homeMarks(D){ if(D.near&&D.near.F===D.F) return D.near.L; const own=homeOwn(D), P=D.F.E.points, E=D.F.E, L=[]; if(homeBy(D)){ const low=h=>{ const p=P.find(p=>p.alt<=h); return p&&p.t; }, S=homeSteps(D.F.body); if(own.drogue&&S.includes('drogue')&&E.drogueAt<0) L.push(low(EN_DROGUE)-3); if(own.mains&&E.mainsAt<0) L.push(low(EN_MAINS)-3); if(own.drop&&S.includes('drop')&&E.dropAt<0&&E.mainsAt>=0) L.push(E.mainsAt+14); if(own.retro&&S.includes('retro')&&E.retroAt<0) L.push(E.t-9); } D.near={F:D.F,L:L.filter(Number.isFinite).sort((a,b)=>a-b)}; return D.near.L; }

/* --- where it comes down --- */
const homeSpot=(F,t0)=>{ if(F.E.end!=='water') return null; if(F.spot&&F.spot.t0===t0) return F.spot; const t=F.E.t, u=worldUnder(airAt(F,t).p,t0+t); return F.spot={t0,lat:u.lat,lon:u.lon,range:F.E.range}; };
const homeKm=(a,b)=>{ const d=Math.PI/180, x=Math.sin(a.lat*d)*Math.sin(b.lat*d)+Math.cos(a.lat*d)*Math.cos(b.lat*d)*Math.cos((a.lon-b.lon)*d); return Math.acos(clampA(x,-1,1))*FM_RE/1000; };
/* How far from the ships, in km: below zero is short of them. Null when it does not reach the ground. */
const homeUp=(at,t)=>{ const d=Math.PI/180, l=at.lon*d+worldTurn(t), c=Math.cos(at.lat*d); return [c*Math.cos(l),c*Math.sin(l),Math.sin(at.lat*d)]; }; // which way that ground is at second t
function homeMiss(D){ const x=D.aim&&homeSpot(D.F,D.t0); if(!x) return null; const km=homeKm(x,D.aim), t=D.t0+D.F.E.t, p=homeUp(x,t), n=ocCross(D.F.s.p,D.F.s.v); return ocDot(ocLess(homeUp(D.aim,t),p),ocCross(n,p))>0?-km:km; }
/* Where whoever fetches them waits, when nobody has said: where the autopilot would come down. */
const homeAim=(F,t0)=>{ const x=homeSpot(F,t0); return x?{lat:x.lat,lon:x.lon,land:!airWet(x)}:null; };
const homeMissText=(km,aim)=>{ const who=aim&&aim.land?'the recovery team':'the ships'; return km==null?'':Math.abs(km)<5?`Right beside ${who}`:`${fI(Math.round(Math.abs(km)))} km ${km<0?'short of':'beyond'} ${who}`; };
/* The next laps on which it can come home from this orbit: where each comes down. The ships go to the one that is chosen. */
function homeLaps(O,a,n){
  const p=airHomePlan(); if(!p) return []; const F=ocFigures(O.s), b=p.shape.burns[0], L=[]; for(let i=0;i<(n||6);i++){ const t=b.in+i*F.lap, q=ocAt(O.s,t), s={p:q.p,v:ocMix(q.v,ocUnit(q.v),b.push)}, x=airAhead(a,s); if(!x||x.F.kind==='through') continue; const t0=O.t+t+x.in, at=homeSpot(x.F,t0); if(!at) continue; const end=t0+x.F.E.t; L.push({lap:i,in:t,lat:at.lat,lon:at.lon,wet:airWet(at),sky:meetSky(at,end,airWet(at)),day:ocDot(ocUnit(airAt(x.F,x.F.E.t).p),orbSun(end/OC_DAY))>.05,ok:x.F.ok}); } return L;
}
const homePlace=x=>`${Math.abs(x.lat).toFixed(0)}° ${x.lat<0?'S':'N'} ${Math.abs(x.lon).toFixed(0)}° ${x.lon<0?'W':'E'}`;
function homeLapGo(i){ const O=_orb, V=orbView, W=V&&V.laps, x=W&&W.L[i]; if(!x) return false; if(!airHome()) return false; O.plan.jobs[0].laps=Math.max(0,Math.round((x.in-(O.t-W.t))/ocFigures(O.s).lap-O.plan.when/ocFigures(O.s).lap)); O.aim={lat:x.lat,lon:x.lon,land:!x.wet}; O.say=`${x.wet?'The ships go':'The recovery team goes'} to ${homePlace(x)}.`; V.laps=null; orbShow(true); return true; }
function homeLapsShow(){ const V=orbView; if(!V) return; V.laps=V.laps?null:{t:_orb.t,L:homeLaps(_orb,orbCraft())}; orbShow(true); }

/* --- the panel --- */
function homeHTML(D,O){
  const B=D.F.body, E=D.F.E, t=O.t-D.t0, by=homeBy(D), q=homeAt(D,t), own=homeOwn(D), next=homeNext(D,t), row=(k,v,bad)=>`<div class="shop-row${bad?' bad':''}"><span>${k}</span><b>${v}</b></div>`; if(!B.home) return ''; if(O.down){ const M=airMeet(orbCraft(),D); return M&&M.pts&&D.F.ok?`<h3>${M.ok?'Down':'Lost'}</h3><p>${M.ok?meetTold(M):M.story}</p><div class="orb-row">${orbBtn('Go on','airDown()')}</div>`:''; }
  let h=`<h3>${by?'By hand':'The autopilot flies it'}</h3><div class="orb-row">${by?orbBtn('Autopilot, take it all',"homeMine('all',false)",'title="Key A"'):orbBtn('Take it by hand',"homeMine('all',true)",'title="Key A"')}</div>`; if(!by&&!D.aim) return h;
  const miss=homeMiss(D); if(miss!=null) h+=row('Comes down',homeMissText(miss,D.aim),Math.abs(miss)>150); const meet=airMeet(orbCraft(),D); if(meet) h+=row('There',meetSkyText(meet));
  if(by){ if(B.cap.lift&&!(E.drogueAt>=0&&E.drogueAt<=t)){ const v=homeTurn(D); h+=`<div class="home-roll"><span>Lift</span>${[[1,'Up'],[.5,'½'],[0,'Side'],[-.5,'½'],[-1,'Down']].map(([x,w])=>`<button type="button" class="btn ghost${own.roll&&Math.abs(v-x)<.13?' on':''}" onclick="homeRoll(${x})">${w}</button>`).join('')}</div><label class="home-auto"><input type="checkbox" ${own.roll?'':'checked'} onchange="homeMine('roll',!this.checked)"> The autopilot rolls it</label>`; }
    h+='<div class="home-steps">'+homeSteps(B).map(k=>{ const s=homeState(D,k,t), w=HOME_WORDS[k]; if(s.done) return `<div class="home-step done"><span>✓ ${w[1]}</span>${k==='off'&&E.ripped?'<small>tore off by itself</small>':k==='turn'&&E.righted?'<small>turned by itself</small>':k==='mains'&&E.tornAt>=0&&E.tornAt<=t||k==='drogue'&&E.clothAt>=0&&E.clothAt<=t?'<small class="bad">torn</small>':''}</div>`; if(!own[k]) return `<div class="home-step"><span>${w[1]}</span><label class="home-auto"><input type="checkbox" checked onchange="homeMine('${k}',true)"> by itself</label></div>`;
      return `<div class="home-step${s.now&&!s.not?' now':''}"><button type="button" class="btn${s.now&&!s.not?'':' ghost'}" ${s.not?'disabled':''} onclick="homeDo('${k}')">${w[0]}${k===next?' <kbd>Space</kbd>':''}</button>${s.now&&!s.not?`<small class="${s.late?'bad':''}">${s.late?'Late: now!':k==='retro'?'Now!':'Now'}</small>`:k==='retro'&&!s.not&&!s.warn?`<small>at ${s.fire.toFixed(0)} m, now ${fI(Math.round(q.alt))}</small>`:s.warn?`<small>${s.warn}</small>`:''}<label class="home-auto"><input type="checkbox" onchange="homeMine('${k}',false)"> by itself</label></div>`; }).join('')+'</div>';
    const f=D.F, fine=f.ok&&f.kind!=='through'&&(!meet||meet.ok&&!meet.hurt); h+=`<p class="${fine?'dim':'shop-warn bad'}">If you do nothing more: ${f.ok&&meet&&!fine?meetSay(meet).replace(/^It/,'it')+'.':f.kind==='through'?'it goes out of the air again.':f.ok?`it comes down safely, with ${E.maxG.toFixed(1)} g at most.`:f.story}</p>`; }
  return h;
}
/* Before the fall: when to come home, and who flies. */
function homeBefore(V,O,a){
  const pref=`<label class="home-auto"><input type="checkbox" ${state.homeHand?'checked':''} onchange="homePref(this.checked)"> I fly the way down by hand</label>`; if(O.home) return homeMissionHTML(V,O,pref); if(O.watch||a.kind!=='capsule'&&!a.resources.back) return ''; if(!airHomePlan()&&!O.plan) return pref;
  const L=V.laps&&V.laps.L, gone=V.laps?O.t-V.laps.t:0; return `<div class="orb-row">${O.plan?'':orbBtn(V.laps?'Hide the places':'Choose where to come down','homeLapsShow()')}</div>${L?L.length?L.map((x,i)=>x.in-gone<30?'':`<div class="shop-row"><span>in ${orbTime(x.in-gone)}: ${homePlace(x)}, ${x.wet?`sea, waves ${x.sky.high.toFixed(1)} m`:'land'}${x.day?'':', night'}</span>${orbBtn('Come down there',`homeLapGo(${i})`)}</div>`).join(''):'<p class="dim">No way down from this orbit.</p>':''}${pref}`;
}
function homeShow(V){
  const O=_orb, a=orbCraft(), box=$('homeBox'), D=O.fall; if(!box) return; const h=D?homeReady(O)||homeHTML(D,O):O.dock||O.walk?'':homeBefore(V,O,a), set=(e,x)=>{ if(e._was!==x){ e._was=x; e.innerHTML=x; } }; if(V.homeDown) return; /* a button that is being pressed must not be swapped under the finger */ set(box,h); box.hidden=!h;
}
/* Keys during a fall. True: it was one of these. */
function homeKey(k,e){
  const O=_orb, D=O&&O.fall; if(!D||!D.F.body.home) return false; if(O.down){ if(k===' '&&!e.repeat&&O.rest>1){ airDown(); return true; } return k===' '; } if(O.wait){ if(k===' '||k==='Enter'){ homeBegin(); return true; } return false; } const t=O.t-D.t0;
  if(k===' '){ const x=!e.repeat&&homeBy(D)&&homeNext(D,t), s=x&&homeState(D,x,t); if(s&&s.warn){ O.say=s.warn; orbShow(); } else if(x) homeDo(x); return true; } if(k==='ArrowUp'||k==='w'||k==='W'){ homeRoll(.25,true); return true; } if(k==='ArrowDown'||k==='s'||k==='S'){ homeRoll(-.25,true); return true; } if(k==='a'||k==='A'){ if(!e.repeat) homeMine('all',!homeBy(D)); return true; } return false;
}

/* --- a mission's capsule --- */
/* The capsule of a flight that comes home, as enFly() wants it: the one that was launched, or the stock one with its real limits. */
function homeBody(a){ const h=a.home, cap=enCapsule(h.kg,h.seats,h.far!=null), d=h.design; capShape(cap,d,capStockKg(h.seats),h.bears); cap.rest=homeRest(a,h.seats); return {cap,home:true,design:d,seats:h.seats,kg:h.kg}; }
const homeDesign=(ctx,m)=>ctx.capsule||capsuleStock(m);
/* The flight's own way down, by the same sums as its capsule was judged with. */
const homeEntry=(ctx,m,home)=>entryFly({home,physics:m.profile?null:handPhysics(ctx)||handPhysicsFor(ctx),isOrbital:!m.profile&&missionReachesOrbit(m),reqDv:m.reqDv||0},true);
const homeCan=(ctx,m,outcome,ops)=>ctx.crewed&&!ops.rescueResolved&&(/^(success|partial)$/.test(outcome.kind)||outcome.kind==='scrub'&&outcome.failPhase!=='ascent')&&!(m.free&&outcome.kind==='success')&&!(m.stationVisit&&m.stationVisit.disposition==='remain')&&!m.vehicleDocking;
/* Called once by finalizeLaunch, before anything is paid. True: the way home has the flight, and settles it later. */
function holdForHome(ctx,ops,outcome){
  const m=ctx.m; if(!state.homeHand||!animEnabled||!state.launchTxn||!m||!homeCan(ctx,m,outcome,ops)) return false; const home=homeOf(m,homeDesign(ctx,m)), E=homeEntry(ctx,m,home); if(!E.from||!/water|burnt/.test(E.end)) return false;
  const d=ensureLaunchTransactionDecision('home',ctx,{ops:plainRecord(ops),outcome:plainRecord(outcome),started:false},['fly','auto']); if(!d) return false; const go=()=>openHome(ctx,d), auto=()=>homeSettle(ctx,d,null);
  if(ctx.moon||ops.landingSeen||!animState&&d.data.started){ if(animState){ cancelAnimationFrame(animState.raf); animState.done=null; dismissAnim(); } go(); return true; }
  if(m.profile) openFlightForDecision(ctx,{holdAt:'cislunar-start',buildPanel:()=>homePanel('They are on the way back, and the Earth fills the window.',go,auto)}); else if(home.hop) openHome(ctx,d); else openFlightForDecision(ctx,{holdAt:'orbit-start',buildPanel:()=>homePanel('The work is done. It is time to leave orbit.',go,auto)}); return true;
}
const homePanel=(line,go,auto)=>({title:'THE WAY HOME',color:themeColor('readout'),lines:[line,'You said you would fly it by hand.'],buttons:[{label:'Fly it home',action:()=>{ if(animState){ cancelAnimationFrame(animState.raf); animState.done=null; dismissAnim(); } go(); }},{label:'Leave it to the autopilot',action:auto}]});
/* Place the flight over the Earth so that the autopilot would come down by the ships: in the sea off Florida when its orbit passes there. Everything about the fall itself is untouched: only the day side of the sky is chosen. */
function homeStart(ctx,m,a){
  const E=homeEntry(ctx,m,a.home), now=ocNow(), w=E.from.w||0, tilt=Math.acos(clampA(w/FM_SPIN,-1,1))*180/Math.PI, far=a.home.far!=null||a.home.hop, brake=a.home.design.brake||EN_RETRO; let best=null;
  const put=(node,past)=>{ if(far) return {s:ocPlaced(E.from.r,E.from.vr,E.from.vh,tilt,node,past),t0:now,burn:null}; const o=E.orbit, s=ocPlaced(o.r,o.vr,o.vh,tilt,node,past), k=ocFigures(s), lead=300, burn=Math.max(0,k.toApo), q=ocAt(s,burn-lead), at=ocAt(s,burn), v=ocMix(at.v,ocUnit(at.v),-brake), f=airIn({p:at.p,v}); return {s:q,t0:now+lead+f,burn:now+lead,entry:ocAt({p:at.p,v},f)}; };
  const land=x=>{ const F=airFate(a,x.entry||x.s); return homeSpot(F,x.t0)||{lat:0,lon:0,range:0}; }; for(let past=0;past<360;past+=15){ const x=put(0,past), L=land(x), e=Math.abs(L.lat-Math.min(28,tilt*.9)); if(!best||e<best.e) best={e,past,L}; } const x=put(-68-best.L.lon,best.past), L=land(x); return Object.assign(x,{aim:{lat:L.lat,lon:L.lon},brake});
}
const homeKey_=d=>[state.career&&state.career.id||'',d.id,state.launchTxn&&state.launchTxn.hullId||'',absDay()].join('|');
function homeRead(key){ try{ const j=JSON.parse(localStorage.getItem(HOME_JOURNAL)||'null'); return j&&j.key===key?j:null; }catch(e){ return null; } }
function homeWrite(O){ if(!O||!O.home) return; try{ localStorage.setItem(HOME_JOURNAL,JSON.stringify({key:O.home.key,t:O.t,wait:!!O.wait,fall:O.fall?{t0:O.fall.t0,s:O.fall.F.s,hand:O.fall.hand}:null})); }catch(e){} }
function openHome(ctx,d){
  const m=ctx.m, L=state.launchTxn&&state.launchTxn.spec||{}, home=homeOf(m,homeDesign(ctx,m)), h=ctx.hullId; if(modalOpen()) hideModal(); try{ stopTimeAuto(); }catch(e){} if(worldView) closeWorld(true); closeOrbit(true); home.bears=capBears(m.days||0);
  const a={id:'home',hullId:h||'',name:m.name,kind:'capsule',bodyId:'earth',orbit:{band:'low',inclination:28.5},interfaces:[orbitAssetPort('capsule')],status:'free',dockedTo:null,crewId:ctx.crewId||'crew',home,vehicleSnapshot:{launchSpec:{capsule:home.design},ship:shipDesign(m,L)},resources:{rendezvousDv:0,fuel:0,power:100,seats:m.crew,spent:m.days||0},health:1,path:null}, S=homeStart(ctx,m,a), key=homeKey_(d), j=homeRead(key);
  a.resources.rendezvousDv=S.burn==null?0:S.brake+.5; _orb={id:a.id,own:a,home:{ctx,d,key,S},s:{p:S.s.p.slice(),v:S.s.v.slice()},t:S.burn==null?S.t0:S.burn-300,point:'back',nose:null,burn:false,gentle:false,speed:0,plan:null,target:null,watch:true,spent:0,say:'',aim:S.aim,wait:true}; const O=_orb; O.nose=ocFrame(O.s).back;
  if(!d.data.started){ d.data.started=true; homeWrite(O); checkpointLaunchSave(); } else if(j&&j.fall){ O.t=j.fall.t0; O.s=j.fall.s; O.resume=homeGiven(j.fall.hand,j.t-j.fall.t0); airBegin(O,O.t); airFly(O,j.t-j.fall.t0); O.wait=!O.down; }
  if(S.burn==null&&!O.fall) airBegin(O,O.t); if(!S.burn) O.say=''; const V=orbView=orbNewView(); orbBuild(V); orbScene(V); if(!V.gl) V.big=true; V.cape=typeof cape3d!=='undefined'&&cape3d&&!cape3d.paused; if(V.cape) pauseCape3D(); V.yaw=2.15; V.pitch=.16; orbShow(true); V.raf=requestAnimationFrame(orbFrame); return true;
}
function homeBegin(){ const O=_orb; if(!O||!O.wait) return false; O.wait=false; homeWrite(O); orbShow(true); return true; }
/* Fire the braking motor: now, or when the autopilot would. */
function homeBrake(auto){ const O=_orb, S=O&&O.home&&O.home.S; if(!S||O.fall||O.plan||S.burn==null) return false; const half=S.brake/OC_PUSH/2, lap=ocFigures(O.s).lap; let t=auto?S.burn:O.t+half+.2; while(t<O.t+half) t+=lap; const q=ocAt(O.s,t-O.t); O.plan={jobs:[{kind:'brake',t,dv:ocTimes(ocUnit(q.v),-S.brake)}],cost:S.brake,when:t-O.t}; O.wait=false; if(!auto) O.say='Braking.'; if(orbView) orbView.auto=true; orbShow(true); return true; }
/* Where it would come down if it braked now. */
function homeIfNow(V,O){ const S=O.home.S; if(V.ifNow&&Math.abs(V.ifNow.t-O.t)<Math.max(1,2*ORB_SPEEDS[O.speed]*.5)) return V.ifNow; const s={p:O.s.p,v:ocMix(O.s.v,ocUnit(O.s.v),-S.brake)}, x=airAhead(orbCraft(),s); let miss=null, F=x&&x.F; if(x){ miss=homeMiss({F,t0:O.t+x.in,aim:O.aim}); } return V.ifNow={t:O.t,miss,F}; }
function homeMissionHTML(V,O,pref){
  const S=O.home.S, n=homeIfNow(V,O), left=S.burn-O.t, km=n.miss; if(O.plan) return `<h3>The way home</h3><p>${O.burn?'The braking motor burns.':`The braking motor fires in ${orbTime(O.plan.jobs[0].t-O.t)}.`}</p>${pref}`;
  return `<h3>The way home</h3><p>${O.wait?'The ships wait in the sea. Choose the second to brake: ten seconds late is 77 km too far.':`Brake ${left>1?`in ${orbTime(left)}`:left>-20?'now':'as soon as you can'} to come down by the ships.`}</p><div class="shop-row${km!=null&&Math.abs(km)>150?' bad':''}"><span>If you brake now</span><b>${n.F&&!n.F.ok?'it is lost':km==null?'it stays up':homeMissText(km)}</b></div><div class="orb-row">${O.wait?orbBtn('Start the clock','homeBegin()'):''}<button type="button" class="btn orb-burn" onclick="homeBrake()">Fire the braking motor</button>${orbBtn('Brake for me','homeBrake(true)')}</div>${pref}`;
}
/* The same for a fall that waits for the first key. */
const homeReady=O=>O.wait&&O.fall?`<h3>Ready</h3><p>The top of the air is ahead. The clock starts when you do.</p><div class="orb-row">${orbBtn('Start the clock','homeBegin()')}</div>`:'';
/* The screen is closed: the autopilot takes it from here, and the flight is settled. */
function homeLeave(){
  const O=_orb, a=orbCraft(), S=O.home.S; let D=O.fall; if(D) D={F:airFate(a,D.F.s,homeGiven(D.hand,O.t-D.t0)),t0:D.t0,aim:D.aim}; else { let s=O.s, t=O.t; if(O.plan||O.burn||ocLeft(a)>1){ const left=Math.min(ocLeft(a),S.brake); let at=O.plan?O.plan.jobs[0].t:S.burn; const lap=ocFigures(O.s).lap; while(at<t) at+=O.burn?t-at:lap; const q=ocAt(s,at-t); s={p:q.p,v:ocMix(q.v,ocUnit(q.v),-left)}; t=at; } const x=airAhead(a,s); D=x?{F:x.F,t0:t+x.in,aim:O.aim}:null; } return homeEnd(D);
}
/* It is down, or gone. D: the fall. */
function homeEnd(D){ const O=_orb, H=O.home, a=orbCraft(); let r=null; if(D){ const F=D.F, M=meetOf(a,F,D.t0,homeMiss(D)); r={ok:F.ok&&F.kind!=='through'&&(!M||M.ok),kind:F.kind,story:F.ok&&M&&!M.ok?M.story:F.story,meet:M&&{ok:M.ok,km:M.km,hurt:M.hurt,why:M.why,told:meetTold(M)},touch:F.E.touch,g:F.E.maxG,miss:F.kind==='down'?homeMiss(D):null,byHand:!!D.hand&&D.hand.some(x=>x[1]==='own')}; if(F.kind==='through') Object.assign(r,homeSkipped(a,F,D.t0)); } else r={ok:false,kind:'stuck',story:'it never came down.'};
  _orb=null; const V=orbView; orbView=null; if(V){ cancelAnimationFrame(V.raf); orbSound(V,false); orbDispose(V); try{ if(V.cape) resumeCape3D(); }catch(e){} } try{ localStorage.removeItem(HOME_JOURNAL); }catch(e){} return homeSettle(H.ctx,H.d,r); }
/* It went out of the air again, without a service section: how that ends. It must come back before its air is gone. */
function homeSkipped(a,F,t0){ const LIMIT=1.5*OC_DAY; let o=airOut(F), t=0; for(let n=0;n<30;n++){ const k=ocWay(o); if(!k||k.vr>0&&k.c.period>LIMIT) break; const x=airAhead(a,o); if(!x) break; t+=x.in+x.F.E.t; if(t>LIMIT) break; if(x.F.kind!=='through') return {ok:x.F.ok,kind:x.F.kind,story:x.F.story,touch:x.F.E.touch,g:Math.max(F.E.maxG,x.F.E.maxG),miss:null,skipped:true}; o=airOut(x.F); } return {ok:false,kind:'skip',story:'the capsule came in too flat, skipped off the air and did not come down in time.'}; }
function homeSettle(ctx,d,r){ if(d&&state.launchTxn&&d.selected==null){ const x=selectLaunchDecision('home',r?'fly':'auto',state.launchTxn.id,d.revision); if(!x.ok||x.replay) return false; } const ops=Object.assign({},d&&d.data&&d.data.ops,{home:r||{auto:true}}); if(r) ops.landingSeen=true; finalizeLaunch(ctx,ops); return true; }
/* What the capsule's own judge says of it: the outcome of the flight, changed when they did not come home. */
function homeOutcome(outcome,r){ return !r||r.auto||r.ok?outcome:Object.assign({},outcome,{kind:'loss',subsystem:'capsule',failPhase:'return',certain:'the way it was flown home',capsule:r.kind,nearMiss:null,story:r.story}); }
