/* ---------- OV-W4c: a Mars flight and the company ----------
   A Mars flight is kept just as a Moon flight is (moon-flight.js): ctx.moon is its trip, with `to:'mars'`. It is out there for the days of its trip, its moments are noted and called on their day, and its result comes with its end.
   Here is only what is different about Mars: what a job does there, how it sets out, and the words and lines on the map. */
const MARS_SAYS={
  go:{name:'Burn for Mars',ask:'It is time to leave the Earth. The way to Mars takes months.',log:n=>`${n}: the burn for Mars is done. It is on its way.`},
  stop:{name:'Slow down at Mars',ask:'It reaches Mars today. If it does not slow down there, it flies on round the Sun.',log:n=>`${n} is in orbit round Mars.`},
  lift:{name:'Climb out of the air',log:n=>`${n} braked in the air of Mars and is now in a safe orbit.`},
  pass:{name:'Pass Mars',ask:'It flies past Mars today, and the pull of Mars turns it for home.',log:n=>`${n} has flown past Mars and is on the way home.`},
  down:{name:'Lander goes down',log:n=>`${n}: the lander is on the ground on Mars.`}, climb:{name:'Lander comes back up',log:n=>`${n}: the lander is back in orbit round Mars.`},
  turn:{name:'Tilt the orbit',log:n=>`${n} has tilted its orbit, so that the way home lies in it.`},
  leave:{name:'Burn for home',ask:'It leaves Mars today. The planets will not stand like this again for two years.',log:n=>`${n} has left Mars and is coming home.`},
  give:{name:'Arrive at Mars'}};
const moonSay=(P,k)=>P.to==='mars'&&MARS_SAYS[k]||MOON_SAYS[k];
/* What a job does at Mars, or null for any other job (trips beyond Mars are planned in trips.js, but not flown on a real path yet). Its days are those of its trip (trips.js). */
function marsTrip(m){
  const kind=tripKind(m); if(!kind||tripWorld(m)!=='mars') return null; const f=m.trip?m:withTrip(m), trip=f.trip; if(!trip) return null; const has=n=>m.profile.some(l=>l.name===n), stay=has('Mars Orbit Insertion');
  return {to:'mars',kind,trip,stay,land:stay&&has('Powered Descent')&&kind==='round',home:!!trip.back,air:stay&&!!state.research.aerocapture,days:trip.days};
}
const farTrip=m=>moonTrip(m)||marsTrip(m);
const MARS_BURNS={go:'Trans-Mars Injection',stop:'Mars Orbit Insertion',lift:'Mars Orbit Insertion',turn:'Mars Orbit Insertion',pass:'Swing past Mars',leave:'Trans-Earth Injection'};
/* The trip as it will be flown, from today's launch. Null when no way is found. */
function marsSetOut(ctx,w,tx){
  const m=ctx.m, day=absDay(), trip=Object.assign(plainRecord(w.trip),{abs:day}), U=moonLaunch(day,state.orbitSec||0,t=>ocUnit(marsWay(trip,t))), low=FM_RE+185000, park=ocFromLaunch(m,ctx,U)||Object.assign({t:U.t+600},ocPlaced(low,0,Math.sqrt(FM_MU/low),U.tilt,U.node,U.past+20));
  const P=marsPlan(Object.assign({},w,{trip}),Object.assign({},park,{b:'earth'}),day); if(!P) return null; P.day=day; P.days=w.days; P.legs=P.legs.map(l=>Object.assign({},l));
  const o=ctx.outcome, at=(...k)=>{ for(const q of k){ const e=P.ev.find(x=>x.k===q); if(e) return e.t; } return P.home; }; if(o.kind==='strand'||o.kind==='loss') P.stop=o.subsystem==='life_support'?(at('leave','pass','stop')+P.home)/2:o.kind==='loss'?at('stop','pass'):at('leave','pass');
  moonBurns(P,ctx,tx&&tx.spec&&tx.spec.transfer||state.transfer); P.dark=U.dark; P.call=!ctx.routine&&!(delegation()&&delegation().flying===ctx.hullId); clockToLaunch(park); return P;
}

/* --- on the map --- */
function marsWhere(P,t){
  const e=k=>P.ev.find(x=>x.k===k), after=k=>e(k)&&t>=e(k).t, s=moonLegAt(P,t); if(!after('go')) return 'Round the Earth, checking everything'; if(after('leave')||after('pass')) return s.b==='mars'?'Leaving Mars':s.b==='earth'?'Close to the Earth, coming in':'On the way home';
  if(after('stop')) return after('down')&&!after('climb')?'Round Mars, lander on the ground':e('lift')&&!after('lift')?'Climbing out of the air of Mars':'In orbit round Mars'; return s.b==='mars'?'Close to Mars':s.b==='earth'?'Leaving the Earth':'On the way to Mars';
}
/* Is Mars between it and the Earth? */
function marsHidden(s,t){ if(s.b!=='mars') return false; const d=ocTimes(ocUnit(worldBody('mars',t)),-1), k=ocDot(s.p,d); return k<0&&ocLen(ocMix(s.p,d,-k))<MARS_R; }
const marsLit=(p,sun)=>{ const d=ocDot(p,sun); return d>0?1:clampA((ocLen(ocMix(p,sun,-d))-MARS_R+15000)/30000,0,1); }; // in the shadow of Mars or not
const marsWord=m=>{ const s=m/LIGHT; return s<90?`${s.toFixed(1)} s each way`:`${(s/60).toFixed(1)} minutes each way`; };
function marsInfo(rec,t){
  const P=moonOf(rec), s=moonLegAt(P,Math.min(t,P.home)), o=moonShape(s), p=moonPlace(P,t), row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, act=(label,js,main)=>`<button class="btn ${main?'launch':'ghost'}" type="button" onclick="${js}">${label}</button>`, e=moonNext(rec), burn=moonBurning(P,t), id=esc(rec.id), R=s.b==='mars'?MARS_R:FM_RE, bound=s.b!=='sun'&&o.far<(FAR_PULL[s.b]||0), mars=ocLen(ocLess(worldBody('mars',t),p));
  return `<p class="moon-now">${burn?`Engine burning, ${orbTime(burn.t+burn.sec/2-t)} to go`:marsWhere(P,t)}</p>`+[s.b==='sun'?row('From the Sun',worldFar(ocLen(s.p))):row('Height over '+(s.b==='mars'?'Mars':'the Earth'),worldFar(Math.max(0,ocLen(s.p)-R))),bound?row('Highest point',worldFar(o.far-R))+row('Lowest point',worldFar(Math.max(0,o.near-R)))+row('One lap',orbTime(o.lap)):'',s.b==='mars'&&!bound&&o.now<0?row('Passes at',worldFar(o.near-R)):'',s.b!=='mars'?row('From Mars',worldFar(Math.max(0,mars-MARS_R))):'',ocLen(p)>1e8?row('From the Earth',worldFar(ocLen(p)-FM_RE))+(marsHidden(s,t)?row('Radio','Mars is in the way'):row('A word takes',marsWord(ocLen(p)-FM_RE))):'',rec.crew?row('Crew',rec.crew):'',row(P.ev.some(x=>x.k==='give')?'There on':'Home on',dayToDate(rec.arriveAbs))].join('')
  +`<h4>The trip</h4><ol class="moon-list">${P.ev.map(x=>`<li class="${x.done||x.t<=t?'done':x===e?'next':''}"><span>${moonSay(P,x.k).name}${x.dv?` <i>${fI(x.dv)} m/s</i>`:''}</span><b>${x.done||x.t<=t?'done':x===e?'in '+orbTime(x.t-t):dayToDate(Math.floor(x.t/OC_DAY))}</b></li>`).join('')}</ol><div class="orb-row">${e?act(e.t-t>120?'Go on to: '+moonSay(P,e.k).name.toLowerCase():'Go past it','moonSkip()',true):''}${act(P.call?'Calls are on':'Calls are off',`moonCall('${id}')`)}</div>`;
}
/* The lines of its path, each round the world it belongs to: the ways round the Sun always, those close to a world only near their time, and round Mars the orbit it is in. Kept, and drawn again each day it goes round Mars, because that orbit turns. */
const MARS_SOON=30*OC_DAY;
function marsShown(P,i,t){ const l=P.legs[i], end=i+1<P.legs.length?P.legs[i+1].t:P.home, before=P.legs[i-1]; if(l.b==='sun') return true; if(l.b==='mars'&&Number.isFinite(moonShape(l).lap)) return t<end&&(t>=l.t||t>l.t-MARS_SOON&&!Number.isFinite(moonShape(before).lap)); return t>l.t-MARS_SOON&&t<end+(l.b==='mars'?MARS_SOON:0); }
const _marsLines=new WeakMap();
function marsLines(P,t){
  const day=Math.floor(t/OC_DAY)+'|'+P.legs.filter(l=>l.t<=t).length, was=_marsLines.get(P); if(was&&was.day===day) return was.out; const n=P.legs.length, out=P.legs.map((l,i)=>{ const end=i+1<n?P.legs[i+1].t:P.home, o=moonShape(l), ring=l.turn||Number.isFinite(o.lap)&&l.b!=='sun', pts=[]; let id=[l.t,l.p[0],end].join();
    if(ring){ const at=clampA(t,l.t,end), low=l.t-o.now+Math.floor((at-l.t+o.now)/o.lap)*o.lap, part=l.turn?null:Math.min(1,(end-l.t)/o.lap), N=256; for(let k=0;k<=N;k++){ if(part!=null&&part<1){ pts.push(moonOn(l,l.t+(end-l.t)*k/N).p); continue; } const E=2*Math.PI*k/N, q=low+(E-o.e*Math.sin(E))/(2*Math.PI)*o.lap, s=moonOn(Object.assign({},l,{turn:null}),q).p; pts.push(l.turn?farTurned(l.turn,s,at-l.t):s); } if(l.turn) id+=','+Math.floor(at/OC_DAY); }
    else { const N=360, span=end-l.t, near=l.b==='mars'&&o.now<0&&-o.now<=span+1?-o.now:l.b!=='sun'&&o.now<0&&-o.now>span?span:null; for(let k=0;k<=N;k++){ const x=k/N; let q=l.t+span*x; if(l.b!=='sun') q=near==null?l.t+span*x*x*x:near>=span?l.t+span*(1-Math.pow(1-x,3)):l.t+(x<.5?near*(1-Math.pow(1-2*x,3)):near+(span-near)*Math.pow(2*x-1,3)); pts.push(moonOn(l,q).p); } }
    return {key:i,b:l.b,pts,id}; }).filter((l,i)=>marsShown(P,i,t)); _marsLines.set(P,{day,out}); return out;
}
