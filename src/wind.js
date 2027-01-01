/* OV-P3c: the wind of the day. Every launch has its own: a breeze on the ground, a fast river of air some 11 km up, gusts, and on bad days a sharp layer or a gale.
   It is made from one number, so a flight in it can be flown again exactly. It draws nothing from the campaign's own luck.
   day: {seed, jet: m/s at its strongest, at: m, low: m/s near the ground, to: the heading it blows toward, gust: m/s, heading: of the launch, shear:{at,by,turn}|0} */
const windDraw=n=>mulberryValue((Math.imul(n>>>0,0x9E3779B1)+MULBERRY_INCREMENT)>>>0);
const WIND_GUSTS=[3100,1450,690,330,160]; // metres from one gust to the next
/* The air's own speed at a height: [along the launch, to the right of it], m/s. */
function dayWind(d){
  const D=Math.PI/180, G=WIND_GUSTS.map((l,k)=>({l,a:Math.cbrt(l/3100),p:windDraw(d.seed+11*k+1)*6.283,q:windDraw(d.seed+11*k+2)*6.283})), scale=d.gust/Math.sqrt(G.reduce((n,g)=>n+g.a*g.a/2,0)), s=d.shear, turn=(windDraw(d.seed+77)-.5)*50*D, to=(d.to-d.heading)*D;
  return h=>{ h=Math.max(0,h); if(h>60000) return [0,0]; const u=(h-d.at)/(h<d.at?5200:4600), v=d.low*Math.exp(-h/9000)+d.jet*Math.exp(-u*u)+(h>d.at?d.jet*.2*(1-Math.exp(-u*u)):0), a=to+turn*Math.max(0,1-h/d.at); let x=v*Math.cos(a), z=v*Math.sin(a);
    const near=Math.min(1,.35+h/2500)*(h>16000?Math.max(.25,1-(h-16000)/12000):1)*scale; for(const g of G){ const k=6.283*h/g.l, e=g.a*near; x+=e*Math.sin(k+g.p); z+=e*.8*Math.sin(k+g.q); }
    if(s){ const k=(h-s.at)/350, b=s.by*Math.exp(-k*k); x+=b*Math.cos(s.turn*D); z+=b*Math.sin(s.turn*D); } return [x,z]; };
}
/* The wind for one launch. kind: what the range found that morning. */
function drawDay(kind,seed,heading){
  const u=k=>windDraw(seed+1000+k), d={seed,jet:8+24*u(1)**1.4,at:9500+3500*u(2),low:2+5*u(3),to:90+(u(4)-.5)*70,gust:1+1.6*u(5),heading,shear:0}; // from the west, mostly
  if(kind==='wind') d.jet=52+26*u(6); else if(kind==='shear'){ d.jet=22+14*u(6); d.gust+=1; d.shear={at:7000+5000*u(7),by:26+16*u(8),turn:u(9)*360}; } else if(kind==='storm'){ d.gust=4.5+2*u(6); d.low+=6; }
  for(const k of ['jet','at','low','to','gust']) d[k]=Math.round(d[k]*10)/10; if(d.shear) for(const k of ['at','by','turn']) d.shear[k]=Math.round(d.shear[k]*10)/10; return d;
}

/* --- the wind on a launch --- */
let _sky=null; // {kind, seed}: what the range found this morning, until the rocket leaves
const skySeed=m=>{ let h=(Math.imul(absDay()|0,7919)^Math.imul((state.flights||0)+1,104729))>>>0; for(const c of String(m.id)) h=(Math.imul(h,31)+c.charCodeAt(0))>>>0; return h%1000000007; };
const skyDay=(m,sky)=>drawDay(sky.kind,sky.seed,launchHeading({spin:padSpin(m)}));
/* What a launch record needs to know of an outcome: the engine as it was, and the wind. */
const flownBy=out=>out&&(out.flown||out.day)?Object.assign({},out.flown,out.day?{day:out.day}:null):undefined;
/* The strongest wind of the day, below 20 km: {v, h, from}. */
function dayPeak(d){ const w=dayWind(Object.assign({},d,{gust:0})); let best={v:0,h:0}; for(let h=0;h<=20000;h+=250){ const [x,z]=w(h), v=Math.hypot(x,z); if(v>best.v) best={v,h,from:(d.heading+Math.atan2(z,x)*180/Math.PI+180+360)%360}; } return best; }
const windFrom=a=>['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(a/45)%8];
const windText=d=>{ const p=dayPeak(d); return `Wind: ${Math.round(d.low)} m/s on the ground, up to ${Math.round(p.v)} m/s at ${Math.round(p.h/1000)} km, from the ${windFrom(p.from)}.${d.shear?` It changes sharply near ${Math.round(d.shear.at/1000)} km.`:''}${d.gust>=4?' Strong gusts.':''}`; };
/* The autopilot's flight in this wind: {broke, t, strain, torn, ok, plan}, or null for a rocket without a body. */
function dayFlight(m,v,out,day){
  const p=flightPhysicsSpec(m,v,Object.assign({},out&&out.flown,{day})); if(!p.body) return null; const plan=cape3dTrajectoryPlan(p,{isOrbital:missionReachesOrbit(m),reqDv:(m&&m.reqDv)||0}); if(!plan||!plan.ending) return null; const e=plan.ending;
  return {broke:e.end==='broke'?e:null,t:e.t,strain:Math.max(e.hull,e.parts),torn:e.torn,ok:p.goal?(p.goal.far?plan.rangeKm:plan.maxAltitudeKm)>=p.goal.km*.97:plan.toOrbit,plan,goal:p.goal};
}
const tornText=L=>{ const by={}; for(const x of L) by[x.what]=(by[x.what]||0)+1; return Object.entries(by).map(([w,n])=>n>1?`${n} × ${w}`:`a ${w}`).join(' and '); };
/* How a hull that broke up went: the part that let go first, or the place it bent. */
function brokeText(e,torn,n){
  const w=e.where, deg=Math.round(e.off*180/Math.PI), at=Math.round(e.t), first=torn&&torn.find(x=>x.how==='mount')||torn&&torn[0];
  if(first&&first.how==='mount') return `a ${first.what} tore off its mount and took the hull with it, ${at} s after liftoff.`;
  const place=!w?'':w.kind==='joint'?` It snapped at the joint between stages ${w.index+1} and ${w.index+2}.`:w.kind==='nose'?' The nose snapped off first.':n>1?` It folded in the middle of stage ${w.index+1}.`:' It folded in the middle.';
  if(first) return `a ${first.what} ${first.how==='shook'?'shook itself loose':first.how==='bent'?'was bent off by the air':'was torn off by the air'} ${Math.round(first.t)} s after liftoff. The rocket swung ${deg}° off its path and broke up.${place}`;
  return `its nose was ${deg}° off the wind in thick air, and it broke up ${at} s after liftoff.${place}`;
}
/* The day's wind on a flight whose luck is already drawn. What the air does to the rocket counts, whatever the luck was. */
function dayTell(m,v,out,crewed,day){
  if(!day||!out||out.steer) return out; const f=dayFlight(m,v,out,day); if(!f) return out; out=Object.assign({},out,{day}); const own=out.kind==='success';
  if(f.broke){ const away=crewed&&!!state.research.launch_escape; return Object.assign(out,{kind:crewed&&away?'abort':'loss',subsystem:'structures',failPhase:'ascent',steer:true,certain:'the wind',certainAt:f.broke.t,nearMiss:null,story:'in the wind, '+brokeText(f.broke,f.torn,v.sm?v.sm.length:1)+(away?' The escape system pulled the crew clear.':'')}); }
  if(f.torn.length) out.torn=f.torn.map(x=>({what:x.what,t:Math.round(x.t)}));
  if(own&&!f.ok&&flightPlanOk(m,v,out)){ const g=f.goal, got=g&&(g.far?f.plan.rangeKm:f.plan.maxAltitudeKm); return Object.assign(out,g?{kind:'partial',subsystem:'avionics',steer:true,certain:'the wind',story:`the wind pushed it off its course. It ${g.far?`came down ${kmText(got)} away`:`got ${kmText(got)} high`}. The job needed ${kmText(g.km)}.`}:{kind:'loss',subsystem:'structures',failPhase:'ascent',steer:true,certain:'the wind',certainAt:f.t,story:'the wind pushed it off its course, and it did not reach orbit.'}); }
  return out;
}
const flightPlanOk=(m,v,out)=>{ const f=dayFlight(m,v,out,null); return !!f&&f.ok&&!f.broke; };
/* An ordinary day is only held when its wind would spoil this very flight. */
function skyMild(m,wx,sky){
  const day=skyDay(m,sky), f=dayFlight(m,computeVehicle(),null,day); if(!f||!f.broke&&f.ok||!flightPlanOk(m,computeVehicle(),null)) return wx;
  return Object.assign(wx,{id:'wind',adverse:true,breaks:true,penalty:.9,clear:1,label:'The wind is too much for this rocket',detail:`${windText(day)} That is an ordinary day, but flown by the autopilot this rocket ${f.broke?'breaks up':'is tipped off its course and falls short'}. ${WIND_TIP}`});
}
const WIND_TIP='Tail fins steady it in the air, attitude thrusters while it coasts.', WIND_TRIALS=6;
/* How the rocket on the bench takes ordinary days: {n, ok}, or null when it does not fly in still air either. */
let _windRead=null;
function windRead(m){
  const r=steerRead(m); if(!r||r.doom||steerRough) return null; const key=[benchDesignSig(),m.id,m.payload,JSON.stringify(state.outside),JSON.stringify(state.transfer),Object.keys(state.research||{}).length].join('|'); if(_windRead&&_windRead.key===key) return _windRead.v;
  const v=computeVehicle(); let x=null; if(flightPlanOk(m,v,null)){ x={n:WIND_TRIALS,ok:0}; for(let i=0;i<WIND_TRIALS;i++){ const f=dayFlight(m,v,null,drawDay('go',7001+i*97,90)); if(f&&f.ok&&!f.broke) x.ok++; } } _windRead={key,v:x}; return x;
}
/* The lightest fins, or jets, that let it take the wind: {parts, added} or null. */
function windFix(m){
  const now=windRead(m), l=outLayout(m); if(!now||now.ok===now.n||!l) return null; const was=state.outside, have=(was?was.parts:outStock(l)).map(p=>Object.assign({},p)), H=l.hulls, top=H.length-1; let best=null;
  try{ for(const [def,st,n,k] of [...['fin_swept','fin_shape','fin_move'].flatMap(d=>[1,1.3].map(k=>[d,0,4,k])),...(top?[['gas_jets',0,2,1],['gas_jets',0,4,1]]:[]),['gas_jets',top,2,1],['jets_smart',top,2,1]]){ const d=OUT_PARTS[def]; if(!d||!outOpen(d)) continue; const parts=have.filter(p=>!(d.fin&&OUT_PARTS[p.def].fin&&p.st===st)).map(p=>Object.assign({},p)); let put=false; for(const a of [0,45,22.5]){ const p={uid:outUid(parts),def,st,a,y:d.fin?0:.15,n,k}; p.y=outYs(p,l); if(!outRefuses(parts,p,H)){ parts.push(p); put=true; break; } } if(!put) continue;
      state.outside={parts}; const o=outRead(m), w=o&&o.doom?null:windRead(m); if(w&&w.ok>(best?best.ok:now.ok)) best={ok:w.ok,parts,added:`${n} ${outName(d,n)}${H.length>1?` on stage ${st+1}`:''}`}; if(best&&best.ok===WIND_TRIALS) break; } } finally{ state.outside=was; } return best;
}
const windWarnText=m=>{ const w=windRead(m); return w&&w.ok<w.n?`Shaky in the wind: it made ${w.ok} of ${w.n} trial flights on ordinary days. ${WIND_TIP}`:''; };
const windFixHTML=m=>{ const t=windWarnText(m); return t?`<div class="flag warn">▾ ${t}</div><div class="hangar-row"><button class="btn ghost" type="button" onclick="windFixApply()" title="Adds the lightest fins or jets you have that steady it in the wind">Make it steadier</button></div>`:''; };
function windFixApply(){
  if(!guardOrdinaryAction('Vehicle redesign')) return false; const m=curMission(), fix=windFix(m), say=t=>{ if(hangarBuilding()) hangarSay(t); else announceAction(t); };
  if(!fix){ say('No fins or jets you have today steady it. A longer burn on the first stage, or a wider body, may help.'); return false; }
  benchTakeOver(); state.outside={parts:fix.parts}; benchBuild(); render(); const t=`Added ${fix.added}. It made ${fix.ok} of ${WIND_TRIALS} trial flights in the wind.`; if(hangarBuilding()) hangarAfter(t); else announceAction(t); return true;
}
/* The range's word on winds aloft, from the flight itself: no guess where it can be known. */
function skyCheck(m,wx,sky){
  wx.sky=sky; if(!/^(wind|shear|storm)$/.test(sky.kind)) return skyMild(m,wx,sky); const day=skyDay(m,sky), f=dayFlight(m,computeVehicle(),null,day); if(!f) return wx; const short=!f.broke&&!f.ok&&flightPlanOk(m,computeVehicle(),null), bad=!!f.broke||short;
  const say=short?`Flown by the autopilot, this rocket is pushed off its course and does not ${f.goal?'get far enough':'reach orbit'}.`:f.broke?`Flown by the autopilot, this rocket breaks up ${Math.round(f.broke.t)} s after liftoff.`:`The autopilot's flight takes ${Math.round(f.strain*100)}% of what this rocket can stand.`; wx.breaks=bad; wx.detail=(sky.kind==='storm'?wx.detail+' ':'')+windText(day)+' '+say; if(sky.kind!=='storm'){ wx.flown=true; wx.penalty=bad?.9:0; } else if(bad) wx.penalty=.9; return wx;
}
