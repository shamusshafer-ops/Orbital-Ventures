/* ---------- OV-W6: how the craft is ----------
   One display for every craft in space: the nav ball, how fast, which way, and what is left. It is under the world map and on the orbit screen.
   craftState() is the only judge of what it says, and stateFacts() of the words. Both only read the flight: what the game does not know (the tanks of a craft on its way to Mars) is left out, never guessed. */
const STATE_BALL={earth:null,moon:{sky:'#26323f',ground:'#77777a'},mercury:{sky:'#2c2824',ground:'#857566'},venus:{sky:'#3a3218',ground:'#bfa14e'},uranus:{sky:'#1b3133',ground:'#7fb9b7'},neptune:{sky:'#16223c',ground:'#3f68b4'},pluto:{sky:'#2b2520',ground:'#a3866a'},mars:{sky:'#3a2a26',ground:'#a4552f'},belt:{sky:'#26282c',ground:'#77736b'},jupiter:{sky:'#33291f',ground:'#a9794a'},saturn:{sky:'#332e20',ground:'#b39a62'},sun:{sky:'#1a2438',ground:'#8a6a24'}}, STATE_OF={earth:'the Earth',moon:'the Moon',sun:'the Sun'}, STATE_SHADE=60, STATE_LOOK=4*3600; // s: how finely, and how far ahead, it looks for the next shadow
for(const to in TRIP_TO) STATE_OF[to]=TRIP_TO[to].name;
const stateHas=x=>!!x&&!x.landed&&!x.craft&&x.group!=='far'&&(x.kind==='lander'?!!x.lander:!!(x.way||x.path&&x.group==='orbit'));
/* A direction as the ball wants it: degrees up from level, and from north. */
function stateWay(d,u,pole){ let east=ocCross(pole,u); east=ocLen(east)<1e-6?[1,0,0]:ocUnit(east); const north=ocCross(u,east); return {pitch:Math.asin(clampA(ocDot(d,u),-1,1))*180/Math.PI,heading:(Math.atan2(ocDot(d,east),ocDot(d,north))*180/Math.PI+360)%360}; }
/* How much of the Sun reaches it: p in metres from the Earth, b the world it goes round. */
const stateLit=(p,b,t)=>{ const sun=ocUnit(ocLess(worldBody('sun',t),p)); return iceShades(b,p,t)>.5?0:b==='moon'?moonLit(ocLess(p,worldMoon(t)),sun):TRIP_TO[b]||MOONLETS[b]?marsLit(ocLess(p,worldBody(b,t)),sun,b):ocLen(p)<4e8?orbLit(p,sun):1; };
/* Seconds until light turns to shadow or back, or null when neither comes soon. Kept until it has passed. */
function stateShade(S,x,key){
  const lit=q=>stateLit(x.at(q),S.b,q)>.5, now=lit(S.t), was=stateShade.kept; if(was&&was.key===key&&was.now===now&&S.t>=was.from&&S.t<(was.at||was.from+600)) return {lit:now,at:was.at}; let at=null;
  for(let q=S.t+STATE_SHADE;q<S.t+STATE_LOOK;q+=STATE_SHADE) if(lit(q)!==now){ let lo=q-STATE_SHADE, hi=q; while(hi-lo>.5){ const mid=(lo+hi)/2; if(lit(mid)===now) lo=mid; else hi=mid; } at=hi; break; } stateShade.kept={key,now,from:S.t,at}; return {lit:now,at};
}
/* Where it is, how it moves and which way it points, seen from the world it goes round. V: the map it is on, for what the player's hands do. */
function craftState(V,x,t){
  if(!stateHas(x)) return null; const W=x.way, P=W&&W.moon, H=V&&V.hand&&V.hand.rec===x.rec?V.hand:null, S={t,b:'earth',fire:false,guide:null}; let L=null;
  if(x.kind==='lander'){ const q=moonLanderPose(x.lander,t); if(!q) return null; Object.assign(S,{b:x.body,say:{skim:'Aerobraking',air:'Aerodynamic braking',chute:'Under the parachute',fall:x.ground?'Free fall':undefined}[q.L.phase],p:q.L.p,v:q.v||[0,0,0],nose:q.nose,fire:!!q.fire,ground:q.L.phase==='ground'}); }
  else if(P){ L=H?H.s:moonLegAt(P,Math.min(t,P.home)); Object.assign(S,{b:L.b,p:L.p,v:L.v,nose:worldNose(V,x,t),fire:H?H.on:!!moonBurning(P,t)}); const e=moonGoal(P), l=e&&moonGoalLeg(P,e); if(H) S.guide=moonAimAt(H); else if(l&&Math.abs(e.t-t)<3600){ const d=ocLess(l.v,moonBefore(P,l).v); if(ocLen(d)>.01) S.guide=ocUnit(d); } }
  else if(W&&W.sun) Object.assign(S,{b:'sun',p:W.helio(t),v:worldSpeed(W.helio,t,30),nose:worldNose(V,x,t)});
  else if(x.path){ const s=ocAt(x.path,t-x.path.t); Object.assign(S,{p:s.p,v:s.v,nose:worldNose(V,x,t)}); } else Object.assign(S,{p:x.at(t),v:worldSpeed(x.at,t,.5),nose:worldNose(V,x,t)});
  return stateBall(S);
}
/* The rest follows from place, speed and nose. */
function stateBall(S){
  const u=ocUnit(S.p), pole=S.b==='earth'?[0,0,1]:worldEq([0,0,1]); S.speed=ocLen(S.v); S.climb=ocDot(S.v,u); S.nose=ocUnit(S.nose); S.off=S.guide?Math.acos(clampA(ocDot(S.nose,S.guide),-1,1))*180/Math.PI:0;
  S.att=Object.assign(stateWay(S.nose,u,pole),{roll:0,look:STATE_BALL[S.b],prograde:S.speed>.5?stateWay(ocUnit(S.v),u,pole):null,guide:S.guide?stateWay(S.guide,u,pole):null}); return S;
}
/* What it does, in a few words. */
function stateDoes(S){
  if(S.ground) return 'Standing on the ground'; if(S.say) return S.say; if(S.fire) return 'Engine burning'; if(S.off>2) return `Turning, ${Math.round(S.off)}° to go`; const u=ocUnit(S.p), f=S.speed>.5?ocDot(S.nose,ocUnit(S.v)):0, up=ocDot(S.nose,u); return 'Coasting, nose '+(f>.985?'forward':f<-.985?'backward':up>.985?'up':up<-.985?'down':'to the side');
}
/* The rows beside the ball: [name, words, how full 0 to 1, how much of that the plan needs, bad]. */
function stateFacts(S,x,V){
  const out=[['Now',stateDoes(S)]], t=S.t, W=x.way, P=x.kind!=='lander'&&W&&W.moon, a=x.asset, ms=n=>fI(Math.round(n))+' m/s', where=S.b==='sun'?null:x.at(t);
  if(x.ground&&x.lander) out.push(...groundFacts(x,t)); else if(P&&P.fuel!=null){ const need=P.live?0:moonNeed(P.ev), full=Math.max(1,P.fuel+(P.live?P.used||0:0)+P.ev.reduce((n,e)=>n+(e.done?e.dv||0:0),0)); out.push(['Δv remaining',`${ms(P.fuel)}${need?`, the plan needs ${fI(Math.round(need))}`:''}`,P.fuel/full,need/full,need>P.fuel+.5||P.fuel<1]); }
  else if(a&&!a.fell) out.push(a.kind==='satellite'?['Δv remaining','no engine']:['Δv remaining',ms(ocLeft(a)),null,null,ocLeft(a)<1]);
  if(airLeft(a)!=null) out.push(['Consumables',`${fI(airLeft(a))} days`,null,null,airLeft(a)<4]);
  if(P&&P.own){ if(P.own.airEnd){ const left=Math.max(0,(P.own.airEnd-t)/OC_DAY); out.push(['Consumables',`${left.toFixed(left<3?1:0)} days${P.live||P.short||P.open?'':`, home in ${Math.max(0,(P.home-t)/OC_DAY).toFixed(1)}`}`,null,null,left<4||!P.open&&!P.live&&P.home>P.own.airEnd]); } } else if(P&&P.fuel!=null&&x.rec.crew){ const w=farTrip(x.rec.ctx.m), all=(P.days||w.days)+(farOf(P)?MARS_LATE:MOON_LATE), left=P.day*1+all-t/OC_DAY; out.push(['Consumables',`${Math.max(0,left).toFixed(left<3?1:0)} days${P.live||P.short?'':`, home in ${Math.max(0,(P.home-t)/OC_DAY).toFixed(1)}`}`,clampA(left/all,0,1),P.live||P.short?null:clampA((P.home-t)/OC_DAY/all,0,1),left<1||!P.live&&!P.short&&(P.home-t)/OC_DAY>left]); }
  if(where&&!(a&&a.fell)){ const q=stateShade(S,x,[x.id,P?P.legs.length+'/'+P.home:x.path?x.path.t:''].join()), by=STATE_OF[S.b]; out.push(['Lighting',(q.lit?'in the sun':iceShades(S.b,x.at(t),t)>.5?'in the dark of the crater':`behind ${by}`)+(q.at?`, ${orbTime(q.at-t)} more`:'')]);
    const hid=S.b==='moon'&&moonHidden(S,t)||marsHidden(S,t), mute=a&&heatLost(a).includes('mast'), ears=hid||mute?[]:worldHeard(where,t), c=V&&V.call; out.push(['Ground stations',mute?'nobody: its antenna is gone':hid?`nobody: ${by} is in the way`:(ears.length?ears.map(e=>e.name.replace(/ (Tracking Station|Station)$/,'')).join(', '):'nobody')+(x.path&&c&&c.in!=null?`, ${c.now?'lost':'again'} in ${orbTime(Math.max(0,c.at+c.in-t))}`:'')]); }
  if(a&&(a.bent||heatLost(a).length)) out.push(['Damage',[a.bent?'the docking port is bent':'',heatDamage(a)].filter(Boolean).join('; '),null,null,true]); if(a&&a.kind==='satellite') out.push(['Condition',Math.round(a.health*100)+'%',a.health,null,a.health<.3]); return out;
}

/* --- on the screen --- */
const stateHTML=(id,ball)=>`<div class="nav-side"><span>SPEED</span><strong id="${id}Speed"></strong><div class="nav-units" role="group" aria-label="Speed unit">${Object.entries(SPEED_UNITS).map(([k,u])=>`<button type="button" data-unit="${k}" onclick="setSpeedUnit('${k}');stateAgain()">${u.label}</button>`).join('')}</div><small id="${id}Of"></small></div><canvas id="${ball}" width="224" height="224" role="img" aria-label="Nav ball"></canvas><div class="nav-side"><span id="${id}ClimbWord">CLIMB</span><strong id="${id}Climb"></strong><small id="${id}Nose"></small></div><div class="cs-facts" id="${id}Facts"></div>`;
function stateAgain(){ if(worldView) worldShow(); if(orbView) orbShow(); }
function stateShow(id,S,facts){
  const host=$(id), put=(k,x)=>{ const e=$(id+k); if(e&&e.textContent!==x) e.textContent=x; }; if(!host) return; put('Speed',speedText(S.speed)); put('Of','past '+(S.of||STATE_OF[S.b])); put('ClimbWord',S.climb<-.5?'SINKING':'CLIMB'); put('Climb',speedText(Math.abs(S.climb))); put('Nose',`Nose ${Math.abs(Math.round(S.att.pitch))}° ${Math.round(S.att.pitch)<0?'down':'up'} · ${String(Math.round(S.att.heading)%360).padStart(3,'0')}°`);
  const html=facts.map(([k,v,full,need,bad])=>`<div class="cs-row${bad?' bad':''}"><span>${k}</span><b>${esc(v)}</b>${full==null?'':`<i><u style="width:${(clampA(full,0,1)*100).toFixed(1)}%"></u>${need?`<s style="left:${(clampA(need,0,1)*100).toFixed(1)}%" title="What the plan needs"></s>`:''}</i>`}</div>`).join(''), f=$(id+'Facts'); if(f&&f._was!==html){ f._was=html; f.innerHTML=html; }
  if(host.querySelectorAll) for(const b of host.querySelectorAll('[data-unit]')){ const on=b.dataset.unit===speedUnit; if(b._on!==on){ b._on=on; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); } }
}
function stateDraw(id,S){ const cv=$(id), g=cv&&cv.getContext&&cv.getContext('2d'); if(g&&g.ellipse) navBallDraw(g,cv.width,S.att); }
/* Under the world map. Docking by hand has a gauge of its own, so it gives way to that. */
function worldState(V,t,words){
  const e=$('wvState'); if(!e) return; const S=V.pull?null:craftState(V,V.at,t), off=!S; if(e.hidden!==off){ e.hidden=off; words=true; } if(S){ if(words) stateShow('wvState',S,stateFacts(S,V.at,V)); stateDraw('wvBall',S); }
  if(words){ const f=$('wvFoot'); V.foot=f&&f.offsetHeight||0; if(V.host&&V.host.classList) V.host.classList.toggle('has-state',!off); }
}
/* The picture stands in the free part of the screen, above what is at its foot. */
function worldLift(V,wall){ const to=V.foot>60?(V.foot-20)/2:0; V.lift=(V.lift||0)+(to-(V.lift||0))*Math.min(1,wall*5); if(Math.abs(to-V.lift)<.5) V.lift=to; const y=Math.round(V.lift); if(!V.w||V.lifted===y+'|'+V.w+'|'+V.h) return; V.lifted=y+'|'+V.w+'|'+V.h; for(const c of [V.cam,V.camE]) c.setViewOffset(V.w,V.h,0,y,V.w,V.h); }
/* On the orbit screen, the same. */
function orbState(O){ const x={id:O.id,kind:orbCraft().kind,group:'orbit',asset:orbCraft(),path:O.s.path||{t:O.t,p:O.s.p,v:O.s.v},at:q=>ocAt(O.s,q-O.t).p}, j=O.plan&&O.plan.jobs[0], S={t:O.t,b:'earth',p:O.s.p,v:O.s.v,nose:O.nose,fire:!!O.burn,guide:null}; if(j) try{ const w=orbWants(O,Object.assign({},j)); if(w&&ocLen(w.go)>.02) S.guide=ocUnit(w.go); }catch(e){} else if(!O.watch&&!O.dock&&O.point) S.guide=ocFrame(O.s)[O.point]||null; if(O.fall){ const q=airAt(O.fall.F,O.t-O.fall.t0), T=stateBall(Object.assign(S,{v:q.w})); T.say=airSay(O.fall.F,q); T.of='the air'; return {S:T,x}; } return {S:stateBall(S),x}; }
