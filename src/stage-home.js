/* ---------- OV-E7b: first stages that come back ----------
   A first stage may carry parachutes and a float, or legs and propellant held back for landing. What is held back is not burned on the way up, so the rocket carries less.
   Its way down is flown from the second it was let go (backFly): it coasts, turns its engines forward, slows down with them if the air would break it, falls, and comes down under cloth or on a burn to a stop, on a ship.
   backRead() is the only judge: the bench, the order, the settlement, the debrief and the picture all read it, so a loss was always named first. No chance in it.
   It reads only the flight record's physics, where the first stage has `home` {by, keep, kit} in tonnes. state.landBy is the choice: {by: 'legs' or 'chute', keep: share of the stage's propellant}. state.recovery stays the switch.
   Not modelled: wind, a landing back at the pad, strap-ons, what is under it when the flight goes over land. */
/* kit: weight, as a share of the empty stage. push: Pa on its end that it bears with its usual shape. flux: W/m² on its engine end. touch: m/s it bears at the end. soak: wear from salt water. */
const BACK_KITS={
  legs:{name:'Propulsive landing on legs',short:'Legs',needs:'propulsive_landing',kit:.11,price:1.2,push:125000,flux:4e5,touch:6,soak:0},
  chute:{name:'Parachute splashdown',short:'Parachutes',needs:'parachute_recovery',kit:.05,price:.5,push:100000,flux:3.5e5,touch:14,soak:.45}};
const BACK_STEEL={push:3,flux:2,touch:2}, BACK_CLOTH=45000, BACK_SPARE=1.10, BACK_FLIP=10, BACK_ENDS=[22000,32000,44000]; // a thick steel casing bears this many times as much; Pa that tears the small parachutes; held back over what it takes; s until the engines point forward
const backBy=()=>state.landBy&&BACK_KITS[state.landBy.by]?state.landBy.by:state.research.propulsive_landing||!state.research.parachute_recovery?'legs':'chute', backCan=by=>!!state.research[BACK_KITS[by].needs], backFitted=()=>!!state.recovery&&backCan(backBy())&&state.stages.length>1;
/* What it adds to the first stage, in tonnes: {by, kit, keep}. */
function backMasses(st,dry){ if(!backFitted()) return null; const by=backBy(), e=ENGINES[st.eng]||{}; return {by,kit:dry*BACK_KITS[by].kit,keep:by==='legs'&&!e.solid?st.prop*clampA(state.landBy&&state.landBy.keep!=null?state.landBy.keep:.1,0,.6):0}; }

/* --- the way down --- */
function backLimits(st,by){ const K=BACK_KITS[by], z=hangarTankSize(st.prop+(st.home?st.home.keep:0),'small',1,st.eng||st.engine), slim=clampA(Math.sqrt(FELL_SLIM/Math.max(1,z.L/z.D)),.9,1.15), s=st.solid?BACK_STEEL:{push:slim,flux:1,touch:1}; return {push:K.push*s.push,flux:K.flux*s.flux,touch:K.touch*(by==='chute'?s.touch:1)}; }
/* How high it would stop if the engines lit now, in metres; below zero: too late. */
function backStop(h,V,m,T,A,isp){ for(let i=0;i<400&&V>0;i++){ const d=V>300?.3:.1, air=fmAir(Math.max(0,h)), M=V/air.a, c=M>=2?1.5:M<=.8?1:1+.5*(M-.8)/1.2, a=(T+.5*air.rho*V*V*A*c)/m-FM_G0; if(a<=0) return -1; h-=V*d-.5*a*d*d; V-=a*d; m-=T/(isp*FM_G0)*d; if(h<-50) return h; } return h; }
/* One way down. e: the separation as the flight record has it. target: m/s to which the first burn slows it, or null for none. free: the tanks never run dry. {points, end, t, touch, used, …} as enFly() gives it. */
function backFly(ph,e,target,free,low_){
  const st=ph.stages[0], H=st.home, by=H.by, eng=ENGINES[st.engine]||{}, N=Math.max(1,st.count), D=st.diameterM, A=Math.PI/4*D*D*(by==='legs'?1.8:1.2), w=(ph.spin||0)/FM_RE, lim=backLimits(st,by), dry=(st.dry-H.keep)*1000, g0=FM_G0, each={v:st.thrustVac*1000/N,s:st.thrustSL*1000/N}, low=eng.minThrottle||.6;
  let r=FM_RE+e.altitudeKm*1000, th=0, vr=e.vy, vh=e.vx+w*r, prop=H.keep*1000, t=0, end='', used=0, first=target==null?2:0, landing=false, landAt=-1, burnAt=-1, burnEnd=-1, drogueAt=-1, mainsAt=-1, tornAt=-1, maxG=0, maxHeat=0, load=0, peak=0, dryAt=null, over=null, n1=1, n2=1, fell=0, L={}, was=0; const pts=[];
  while(n1<N&&each.v*n1/(dry+prop)<45) n1++;
  for(let i=0;i<60000&&!end;i++){
    const alt=r-FM_RE, air=fmAir(alt), ax=vh-w*r, V=Math.max(1e-6,Math.hypot(ax,vr)), m=dry+prop, q=.5*air.rho*V*V, M=V/air.a, climb=vr/V, H_=landing||alt<400||by==='legs'&&vr<0&&first!==1&&alt<9000||by==='chute'&&alt<3200?.05:.2, back=clampA(t/BACK_FLIP,0,1);
    let T=0, n=0, k=0; if(by==='legs'){
      if(first===0&&vr<0&&(alt<(low_||30000)||alt+vr*.75*Math.max(0,V-target)/Math.min(55,each.v*n1/m)<(low_||30000))){ first=1; burnAt=t; } if(first===1){ if(V<=target) { first=2; burnEnd=t; } else { n=n1; k=clampA(55*m/(each.v*n1),low,1); } }
      if(!landing&&first!==1&&vr<0&&alt<12000){ n2=1; while(n2<N&&each.s*n2/m<2.2*g0) n2++; const a=each.s*n2/m*.94-g0; if(V*V/(2*Math.max(.5,a))>=alt-2&&backStop(alt,V,m,each.s*n2*.92,A,st.ispSL)<9){ landing=true; landAt=t; } } if(landing){ const need=(V*V/(2*Math.max(.3,alt-.4))+g0)*m-q*A*1.05; n=Math.max(1,Math.min(n2,Math.ceil(need/each.s-.02))); const open=V>12&&backStop(alt,V,m,each.s*n2*.97,A,st.ispSL)<4; if(open) n=n2; k=alt<1&&V<2?clampA(g0*m/(each.s*n),0,1):open?1:clampA(need/(each.s*n),V<40?.2:low,1); /* the air holds it less and less as it slows, so a heavy one opens up in time */ if(V<1.2&&alt<4) k=clampA(g0*m*.96/(each.s*n),0,1); else if(V<2&&alt>=4) k=clampA(g0*m*.9/(each.s*n),0,1); } }
    if(n&&!(prop>0)&&!free){ if(dryAt==null) dryAt={t,alt,V}; n=0; } if(n){ const p=clampA(air.p/101325,0,1); T=(each.v+(each.s-each.v)*p)*n*k; const isp=st.ispVac+(st.ispSL-st.ispVac)*p, use=Math.min(free?1e12:prop,T/(isp*g0)*H_); used+=use; prop=free?Math.max(0,prop-use):prop-use; }
    let cda=A*(M>=2?1.5:M<=.8?1.0:1.0+.5*(M-.8)/1.2); if(by==='chute'){ if(drogueAt<0&&vr<0&&alt<7500){ drogueAt=t; if(q>BACK_CLOTH) tornAt=t; } if(tornAt<0&&drogueAt>=0){ const open=clampA((t-drogueAt)/5,0,1); if(mainsAt<0) cda+=2*m*g0/(.59*80*80)*open; if(mainsAt<0&&alt<3000) mainsAt=t; if(mainsAt>=0) cda+=2*m*g0/(1.225*Math.pow(lim.touch*.72,2))*(t-mainsAt<8?.1+.15*clampA((t-mainsAt)/4,0,1):clampA(.25+(t-mainsAt-8)/5*.75,0,1)); } }
    const D_=q*cda/m, a=T/m, g=FM_MU/(r*r), heat=EN_SUTTON*Math.sqrt(air.rho/(D/2))*V*V*V*(first===1?.35:1), felt=(D_+a)/g0; /* the flame keeps the worst of the heat away */
    if(q>peak&&T===0) peak=q; if(felt>maxG) maxG=felt; if(heat>maxHeat) maxHeat=heat; load+=heat*H_; if(!over&&(T===0||landing)&&q>lim.push*(.35+.65*back)) over={t,alt,how:'push',q}; if(!over&&heat>lim.flux) over={t,alt,how:'heat',q}; L={t,alt,V,climb,q,M,felt,heat,T:k*n/N,n,k};
    if(t>=was-1e-9){ was=t+(alt<400?.2:.5); pts.push({t,alt:Math.max(0,alt),range:(th-w*t)*FM_RE,air:V,speed:Math.hypot(vr,vh),climb,q,mach:M,g:felt,heat,turn:0,burn:n?k:0,n}); }
    if(over) end='broke'; const s=-(D_+a)*1/V, h=vh*r; vr+=H_*(s*vr-g+vh*vh/r); vh+=H_*(s*ax-vr*vh/r); const r1=r+vr*H_; if(r1<=FM_RE){ const f=(r-FM_RE)/Math.max(1e-9,r-r1); t+=H_*f; th+=vh/r*H_*f; r=FM_RE; fell=Math.hypot(vh-w*r,vr); end='water'; } else { th+=vh/r*H_; r=r1; t+=H_; if(landing&&vr>0&&alt<30){ vr=0; } } if(t>3000) end='time';
  }
  pts.push({t,alt:Math.max(0,r-FM_RE),range:(th-w*t)*FM_RE,air:Math.hypot(vh-w*r,vr),speed:Math.hypot(vr,vh),climb:vr/Math.max(1e-6,Math.hypot(vh-w*r,vr)),q:L.q,mach:L.M,g:1,heat:end==='broke'?L.heat:0,turn:0,burn:0,n:0});
  return {end,t,points:pts,touch:fell,used:used/1000,left:prop/1000,dryAt,over,peak,lim,maxG,maxHeat,load,drogueAt,mainsAt,tornAt,burnAt,burnEnd,landAt,offAt:-1,faceAt:-1,dropAt:-1,retroAt:-1,crushedAt:-1,clothAt:-1,bare:0,range:(th-w*t)*FM_RE,leave:{r,vr,vh},n1,n2};
}
/* The way down the autopilot picks: no first burn if the air lets it, else the shortest that will do. */
function backPlan(ph,e,free){
  const by=ph.stages[0].home.by, plain=backFly(ph,e,null,free); if(by!=='legs'||!plain.over) return plain; let best=null;
  for(const low of BACK_ENDS){ const ok=v=>{ const f=backFly(ph,e,v,true,low); return !f.over&&f.peak<f.lim.push*.92&&f.maxHeat<f.lim.flux*.95&&f; }; let v=Math.hypot(e.vx,e.vy)+300, hi=v, f=null; while(v>150&&!(f=ok(v))){ hi=v; v*=.88; } if(!f) continue; for(let i=0;i<4;i++){ const m=(v+hi)/2, g=ok(m); if(g){ v=m; f=g; } else hi=m; } if(!best||f.used<best.used) best={used:f.used,v,low}; }
  return best?Object.assign(backFly(ph,e,best.v,free,best.low),{slow:best.v}):Object.assign(plain,{hopeless:true});
}
const backGood=f=>f.end==='water'&&f.touch<=f.lim.touch;
/* The least it must hold back, in tonnes, with BACK_SPARE over it; null when nothing will do. at(keep): {ph, e} of a climb with that much held back. */
function backNeed(at,prop){
  let keep=.06*prop, out=null; for(let r=0;r<3;r++){ const C=at(keep); if(!C||!C.e) return null; const s=C.ph.stages[0], dry=s.dry-s.home.keep, good=q=>{ s.home.keep=q*prop; s.dry=dry+q*prop; return backGood(backPlan(C.ph,C.e,false)); }; let lo=0, hi=null; for(let q=.01;q<=.6;q*=1.3){ if(good(q)){ hi=q; break; } lo=q; } if(hi==null) return out; for(let i=0;i<4;i++){ const m=(lo+hi)/2; if(good(m)) hi=m; else lo=m; } const was=keep; keep=out=hi*BACK_SPARE*prop; if(Math.abs(was-keep)<.03*keep) break; } return out;
}

/* --- what comes of it --- */
const backKm=m=>m<1500?`${fI(Math.round(m/10)*10)} m`:`${(m/1000).toFixed(m<20000?1:0)} km`, backV=v=>`${fI(Math.round(v))} m/s`;
/* Reads one way down: {ok, by, why, tip, wear, …}. wear: 1 is what a flight used to cost a booster. */
function backTell(f,by){
  const o={by,ok:false,why:'',tip:'',t:Math.round(f.t),far:Math.round(f.range/1000),touch:Math.round(f.touch*10)/10,left:Math.round(f.left*100)/100,slow:f.slow?Math.round(f.slow):0};
  if(f.over&&f.end==='broke'){ o.why=f.over.how==='push'?`The air breaks it ${backKm(f.over.alt)} up. It comes in too fast.`:`The air heats it too much ${backKm(f.over.alt)} up. It comes in too fast.`; o.tip=by==='chute'?'Parachutes suit a first stage that is let go low and slow. Give the upper stage more of the work, or fit legs.':f.dryAt?'Reserve more landing propellant, so that it can make an entry burn.':'It is too heavy for its width. A wider first stage would slow down higher up.'; }
  else if(f.dryAt&&!(f.end==='water'&&f.touch<=f.lim.touch)){ o.why=`It runs out of propellant ${backKm(f.dryAt.alt)} up, still at ${backV(f.dryAt.V)}.`; o.tip='Reserve more landing propellant.'; }
  else if(f.tornAt>=0){ o.why='It is too fast at drogue deployment, and the drogues tear.'; o.tip='Let it go lower and slower.'; }
  else if(f.end!=='water'){ o.why='It does not come down.'; } else if(f.touch>f.lim.touch){ o.why=`It hits the ${by==='legs'?'deck':'water'} at ${backV(f.touch)}.`; o.tip=by!=='legs'?'':f.left>.02*f.used?'It is too heavy for its engines with so much propellant left. Reserve less.':'Reserve more landing propellant.'; } else o.ok=true;
  if(o.ok) o.wear=Math.round(clampA(.3+.45*f.peak/f.lim.push+.3*f.maxHeat/f.lim.flux+BACK_KITS[by].soak,.3,1.6)*100)/100; return o;
}
/* The first stage of a flight record, on its way home; null when it has no kit or is never let go. */
function backOfRecord(ph,isOrbital,reqDv){
  const s=ph&&ph.stages&&ph.stages[0]; if(!s||!s.home) return null; if(s.home.by==='legs'&&s.solid) return {by:'legs',ok:false,why:'A solid motor cannot stop and start again, so it cannot land on its legs.',tip:'Fit parachutes, or an engine that burns liquids.'};
  const P=cape3dTrajectoryPlan(ph,{isOrbital,reqDv:reqDv||0}), e=P&&(P.stageEvents||[]).find(x=>x.kind==='stage'&&x.index===0); if(!e) return {by:s.home.by,ok:false,why:'The first stage is not let go on this flight.',tip:''};
  const f=backPlan(ph,e,false), o=backTell(f,s.home.by); Object.defineProperty(o,'f',{value:f,enumerable:false}); Object.defineProperty(o,'e',{value:e,enumerable:false}); return o;
}
/* What the bench expects. Null when nothing is fitted. */
let _backRead=null;
const backKey=m=>[benchDesignSig(),m.id,m._arch&&m._arch.id,JSON.stringify([state.landBy,curParts(),state.transfer,state.outside,state.capsule,state.cutoff,state.engineOut,state.rider,m.payload]),Object.keys(state.research).length].join('|');
function backRead(m){ if(!m||!backFitted()) return null; const key=backKey(m); if(_backRead&&_backRead.key===key) return _backRead.v; let v=null; try{ v=backOfRecord(flightPhysicsSpec(m,computeVehicle(),{}),missionReachesOrbit(m),m.reqDv); }catch(e){} _backRead={key,v}; return v; }
/* The same for a flight that has left: what it was told at liftoff, or what the pilot flew. */
function backOfFlight(m,v,outcome,hand){ try{ return backFitted()?plainRecord(backOfRecord(hand||flightPhysicsSpec(m,v,flownBy(outcome)),missionReachesOrbit(m),m.reqDv)):null; }catch(e){ return null; } }
/* Fit it for me: the least that brings it home, with a tenth to spare. */
function backFit(){
  if(!guardOrdinaryAction('Vehicle redesign')) return false; const m=curMission(), st=state.stages[0]; if(!m||!backFitted()||backBy()!=='legs'||!st) return; if((ENGINES[st.eng]||{}).solid) return;
  const keep=backNeed(k=>whatIf({landBy:{by:'legs',keep:k/st.prop}},()=>{ const ph=flightPhysicsSpec(m,computeVehicle(),{}), P=cape3dTrajectoryPlan(ph,{isOrbital:missionReachesOrbit(m),reqDv:m.reqDv}); return {ph,e:P&&(P.stageEvents||[]).find(x=>x.kind==='stage'&&x.index===0)}; }),st.prop);
  if(keep==null) announceAction('No amount of landing propellant brings this first stage back. It is let go too fast, or it is too heavy for its width.'); else { state.landBy={by:'legs',keep:Math.ceil(keep/st.prop*1000)/1000}; announceAction(`${(state.landBy.keep*100).toFixed(1)}% of its propellant is held back for landing.`); } render();
}
function setBackBy(by){ if(!guardOrdinaryAction('Vehicle redesign')) return false; if(!BACK_KITS[by]||!backCan(by)) return; state.landBy={by,keep:state.landBy&&state.landBy.keep!=null?state.landBy.keep:.1}; render(); }
function setBackKeep(v){ if(!guardOrdinaryAction('Vehicle redesign')) return false; state.landBy={by:'legs',keep:clampA((+v||0)/100,0,.6)}; render(); }
/* The card on the bench and in the hangar. */
function backCardHTML(m){
  const by=backBy(), st=state.stages[0]||{}, R=backRead(m), ways=Object.keys(BACK_KITS).filter(backCan); if(state.stages.length<2) return '<p class="dim">Only the first stage comes back, so the rocket needs a second one to go on.</p>'; const x=backMasses(st,(ENGINES[st.eng]||{mass:0}).mass*st.count+tankStruct(st.prop,stageDia(st))), keep=state.landBy&&state.landBy.keep!=null?state.landBy.keep:.1;
  const pick=ways.length>1?`<label class="hangar-pick"><span>Comes down on</span><select onchange="setBackBy(this.value)">${ways.map(k=>`<option value="${k}" ${k===by?'selected':''}>${BACK_KITS[k].name}</option>`).join('')}</select></label>`:`<p class="dim">${BACK_KITS[by].name}</p>`;
  const row=by==='legs'&&!(ENGINES[st.eng]||{}).solid?`<label class="hangar-row"><span>Held back for landing</span><b id="backKeep">${(keep*100).toFixed(1)}%, ${x.keep.toFixed(1)} t</b><input type="range" style="width:100%" min="0" max="40" step="0.5" value="${keep*100}" oninput="$('backKeep').textContent=(+this.value).toFixed(1)+'%, '+(this.value/100*${st.prop}).toFixed(1)+' t'" onchange="setBackKeep(this.value)"></label><button class="btn ghost" type="button" onclick="backFit()" title="The least that brings it home, with a tenth to spare">Fit it for me</button>`:'';
  return `${pick}${row}<p class="dim">${by==='legs'?'Legs, grid fins and a cover for the heat':'Parachutes, a float and a cover for the heat'}: ${x.kit.toFixed(1)} t. ${by==='legs'?'Reserved propellant is not burned on the way up.':'Sea water wears it more, and refitting costs more.'}</p>${R?backSays(R):''}`;
}
const backSays=R=>R.ok?`<div class="flag ok"><span>Comes back: ${R.by==='legs'?`lands ${fI(R.far)} km out with ${R.left.toFixed(1)} t left`:`under parachutes, ${fI(R.far)} km out, at ${backV(R.touch)}`}. Wear ${R.wear.toFixed(1)}.</span></div>`:`<div class="flag bad"><span>It will be lost. ${R.why} ${R.tip}</span></div>`;
