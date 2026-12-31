/* ---------- OV-W4c: a flight to another planet and the company ----------
   It is kept just as a Moon flight is (moon-flight.js): ctx.moon is its trip, with `to`: 'mars', or another key of TRIP_TO ('belt' is Ceres). It is out there for the days of its trip, its moments are noted and called on their day, and its result comes with its end.
   Here is only what is different so far out: what a job does there, how it sets out, and the words and lines on the map. */
const MARS_SAYS={
  rise:{name:'Climb into a high loop',ask:'It is time to go. First it climbs into a high loop round the Earth, so that it can leave the right way.',log:n=>`${n} has climbed into a high loop round the Earth.`},
  tilt:{name:'Tilt the loop',log:n=>`${n} has tilted its loop round the Earth. It now lies in the way it has to go.`},
  go:{name:'Burn for Mars',ask:'It is time to leave the Earth. The way to Mars takes months.',log:n=>`${n}: the burn for Mars is done. It is on its way.`},
  stop:{name:'Slow down at Mars',ask:'It reaches Mars today. If it does not slow down there, it flies on round the Sun.',log:n=>`${n} is in orbit round Mars.`},
  lift:{name:'Climb out of the air',log:n=>`${n} braked in the air of Mars and is now in a safe orbit.`},
  pass:{name:'Pass Mars',ask:'It flies past Mars today, and the pull of Mars turns it for home.',log:n=>`${n} has flown past Mars and is on the way home.`},
  part:{name:'The lander leaves',ask:'The lander is ready. It leaves the ship today and goes down to the ground of Mars.',log:n=>`${n}: the lander has left the ship and is on its way down.`}, up:{name:'Lift off',log:n=>`${n}: the lander has lifted off from Mars.`},
  down:{name:'Lander goes down',log:n=>`${n}: the lander is on the ground on Mars.`}, climb:{name:'Lander comes back up',log:n=>`${n}: the lander is back in orbit round Mars.`},
  turn:{name:'Tilt the orbit',log:n=>`${n} has tilted its orbit, so that the way home lies in it.`},
  leave:{name:'Burn for home',ask:'It leaves Mars today. The planets will not stand like this again for two years.',log:n=>`${n} has left Mars and is coming home.`},
  give:{name:'Arrive at Mars'}};
const farOf=P=>P&&P.to&&P.to!=='moon'?TRIP_TO[P.to]:null; // the world of a trip to another planet, or null for the Moon
const farName=P=>(farOf(P)||{name:'the Moon'}).name;
/* The same words for the worlds beyond Mars, with what is not the same there. */
const FAR_SAYS={}; for(const to in TRIP_TO) if(to!=='mars'){ const n=TRIP_TO[to].name, at=s=>s.replace(/Mars/g,n), S=FAR_SAYS[to]={}; for(const k in MARS_SAYS){ const m=MARS_SAYS[k]; S[k]={name:at(m.name)}; if(m.ask) S[k].ask=at(m.ask); if(m.log) S[k].log=x=>at(m.log('\u0001')).replace('\u0001',()=>x); } S.go.ask=`It is time to leave the Earth. The way to ${n} takes ${TRIP_TO[to].out[0]>=2500?'many years':to==='saturn'?'years':TRIP_TO[to].out[0]<100?'some months':'one year or more'}.`; S.leave.ask=`It leaves ${n} today. The planets will not stand like this again for ${to==='mercury'?'months':to==='mars'||to==='venus'?'more than a year':'about a year'}.`; }
FAR_SAYS.saturn.down.log=n=>`${n}: the lander is on the ground on Titan.`; FAR_SAYS.saturn.climb.log=n=>`${n}: the lander is back from Titan and has joined the ship.`; FAR_SAYS.saturn.down.name='Lander goes down to Titan'; FAR_SAYS.saturn.climb.name='Lander comes back from Titan';
const moonSay=(P,k)=>farOf(P)&&(P.to==='mars'?MARS_SAYS:FAR_SAYS[P.to])[k]||MOON_SAYS[k];
/* What a job does at its planet, or null for any other job. Its days are those of its trip (trips.js). */
function marsTrip(m){
  const kind=tripKind(m), to=tripWorld(m); if(!kind) return null; const f=m.trip?m:withTrip(m), trip=f.trip; if(!trip) return null; const has=n=>m.profile.some(l=>l.name===n), stay=has(TRIP_TO[to].stop);
  return {to,kind,trip,stay,land:stay&&m.profile.some(l=>l.by==='descent')&&kind==='round',home:!!trip.back,air:stay&&!!state.research.aerocapture&&farAir(to),days:trip.days};
}
const farTrip=m=>moonTrip(m)||marsTrip(m);
const farBurns=P=>{ const W=farOf(P); return {go:W.go,stop:W.stop,lift:W.stop,turn:W.stop,fix:W.stop,trim:'Trans-Earth Injection',pass:'Swing past '+W.name,leave:'Trans-Earth Injection'}; };
/* The trip as it will be flown, from today's launch. Null when no way is found. */
function marsSetOut(ctx,w,tx){
  const m=ctx.m, day=absDay(), trip=Object.assign(plainRecord(w.trip),{abs:day}), U=moonLaunch(day,state.orbitSec||0,t=>ocUnit(marsWay(trip,t))), low=FM_RE+185000, park=ocFromLaunch(m,ctx,U)||Object.assign({t:U.t+600},ocPlaced(low,0,Math.sqrt(FM_MU/low),U.tilt,U.node,U.past+20));
  const P=(w.to==='mars'?marsPlan:deepPlan)(Object.assign({},w,{trip}),Object.assign({},park,{b:'earth'}),day); if(!P) return null; P.day=day; P.days=w.days; P.legs=P.legs.map(l=>Object.assign({},l));
  const o=ctx.outcome, at=(...k)=>{ for(const q of k){ const e=P.ev.find(x=>x.k===q); if(e) return e.t; } return P.home; }; if(o.kind==='strand'||o.kind==='loss') P.stop=o.subsystem==='life_support'?(at('leave','pass','stop')+P.home)/2:o.kind==='loss'?at('stop','pass'):at('leave','pass');
  const tr=tx&&tx.spec&&tx.spec.transfer||state.transfer; moonBurns(P,ctx,tr); { /* it can be flown by hand (planet-hand.js, deep-hand.js) */ moonFill(P,ctx,tr,day); P.what=plainRecord(Object.assign({},w,{trip})); P.at=at('stop','pass','give'); if(P.site) log('note',`${m.name}: it is to land at ${marsPlace(P.site).name}.`); } P.dark=U.dark; P.call=!ctx.routine&&!(delegation()&&delegation().flying===ctx.hullId); clockToLaunch(park); return P;
}

/* --- on the map --- */
function marsWhere(P,t){
  const e=k=>P.ev.find(x=>x.k===k), after=k=>e(k)&&t>=e(k).t, s=moonLegAt(P,t), n=farName(P), at=s.b===P.to; if(P.short) return moonAlarm(P); if(P.live) return 'Flown by hand'; if(P.lost) return at?'Close to '+n:'On the way home'; if(!after('go')) return P.own?P.what.way==='drop'?'On the way home':after('rise')||after('tilt')?'In a high loop round the Earth, before it leaves':'Round the Earth, waiting for the day to leave':'Round the Earth, checking everything'; if(P.own&&P.what.way==='drop') return 'On the way home'; if(after('leave')||after('pass')) return at?'Leaving '+n:s.b==='earth'?'Close to the Earth, coming in':'On the way home';
  if(after('stop')&&after('part')&&!after('climb')&&P.site) return `Round ${n}, lander ${after('up')?'on its way up':after('down')?'on the ground':'on its way down'}`; if(after('stop')) return after('down')&&!after('climb')?P.to==='saturn'?'Round Saturn, lander on Titan':`Round ${n}, lander on the ground`:e('lift')&&!after('lift')?'Climbing out of the air of '+n:`In orbit round ${n}${P.to!=='mars'&&P.legs.some(l=>l.turn)?', its moons turning the path for home':''}`; return at?'Close to '+n:s.b==='earth'?'Leaving the Earth':'On the way to '+n;
}
/* Is the planet it is at between it and the Earth? */
const farBall=b=>WORLD_SIZE[b]*1000;
function marsHidden(s,t){ if(!TRIP_TO[s.b]) return false; const d=ocTimes(ocUnit(worldBody(s.b,t)),-1), k=ocDot(s.p,d); return k<0&&ocLen(ocMix(s.p,d,-k))<farBall(s.b); }
const marsLit=(p,sun,b)=>{ const d=ocDot(p,sun); return d>0?1:clampA((ocLen(ocMix(p,sun,-d))-farBall(b||'mars')+15000)/30000,0,1); }; // in the shadow of that planet or not
const marsWord=m=>{ const s=m/LIGHT; return s<90?`${s.toFixed(1)} s each way`:`${(s/60).toFixed(1)} minutes each way`; };
function marsInfo(rec,t){
  const P=moonOf(rec), s=moonLegAt(P,Math.min(t,P.home)), o=moonShape(s), p=moonPlace(P,t), row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, act=(label,js,main)=>`<button class="btn ${main?'launch':'ghost'}" type="button" onclick="${js}">${label}</button>`, e=moonNext(rec), burn=moonBurning(P,t), id=esc(rec.id), n=farName(P), here=s.b===P.to, R=here?farBall(P.to):FM_RE, bound=s.b!=='sun'&&o.far<(FAR_PULL[s.b]||0), mars=ocLen(ocLess(worldBody(P.to,t),p));
  return `<p class="moon-now">${burn?`Engine burning, ${orbTime(burn.t+burn.sec/2-t)} to go`:marsWhere(P,t)}</p>`+[s.b==='sun'?row('From the Sun',worldFar(ocLen(s.p))):row('Height over '+(here?n:'the Earth'),worldFar(Math.max(0,ocLen(s.p)-R))),bound?row('Highest point',worldFar(o.far-R))+row('Lowest point',worldFar(Math.max(0,o.near-R)))+row('One lap',orbTime(o.lap)):'',here&&!bound&&o.now<0?row('Passes at',worldFar(o.near-R)):'',!here?row('From '+n,worldFar(Math.max(0,mars-farBall(P.to)))):'',ocLen(p)>1e8?row('From the Earth',worldFar(ocLen(p)-FM_RE))+(marsHidden(s,t)?row('Radio',n+' is in the way'):row('A word takes',marsWord(ocLen(p)-FM_RE))):'',rec.crew?row('Crew',rec.crew):'',P.open||P.short?'':row(P.ev.some(x=>x.k==='give')?'There on':'Home on',dayToDate(rec.arriveAbs)),P.site&&!P.lost?row(moonDid(P,'down')?'Landed at':'Lands at',marsPlace(P.site).name):'',P.lost&&!P.short?'<p class="dim">It is coming home without doing its job.</p>':''].join('')
  +`<h4>The trip</h4><ol class="moon-list">${P.ev.map(x=>`<li class="${x.done||x.t<=t?'done':x===e?'next':''}"><span>${moonSay(P,x.k).name}${x.dv?` <i>${fI(x.dv)} m/s</i>`:''}</span><b>${x.done||x.t<=t?'done':x===e?'in '+orbTime(x.t-t):dayToDate(Math.floor(x.t/OC_DAY))}</b></li>`).join('')}</ol><div class="orb-row">${ownButtons(rec,act)}${moonLanderAway(rec)?act('Follow the lander',`moonFollow('${id}')`,true):''}${e?act(e.t-t>120?'Go on to: '+moonSay(P,e.k).name.toLowerCase():'Go past it','moonSkip()',true):''}${moonHolds(rec)?'':moonWhyNot(rec,t)?`<p class="dim">${moonWhyNot(rec,t)}</p>`:act('Fly it yourself',`moonTake('${id}')`)}${act(P.call?'Calls are on':'Calls are off',`moonCall('${id}')`)}</div>`;
}
/* The lines of its path, each round the world it belongs to: the ways round the Sun always, those close to a world only near their time, and round Mars the orbit it is in. Kept, and drawn again each day it goes round Mars, because that orbit turns. */
const MARS_SOON=30*OC_DAY;
function marsShown(P,i,t){ const l=P.legs[i], end=i+1<P.legs.length?P.legs[i+1].t:P.home, before=P.legs[i-1]; if(l.b==='sun') return true; if(l.b!=='earth'&&Number.isFinite(moonShape(l).lap)) return t<end&&(t>=l.t||t>l.t-MARS_SOON&&!Number.isFinite(moonShape(before).lap)); return t>l.t-MARS_SOON&&t<end+(l.b!=='earth'?MARS_SOON:0); }
const _marsLines=new WeakMap();
function marsLines(P,t){
  const day=Math.floor(t/OC_DAY)+'|'+P.legs.filter(l=>l.t<=t).length+(P.live?'|'+Math.floor(t/5):''), was=_marsLines.get(P); if(was&&was.day===day) return was.out; const n=P.legs.length, out=P.legs.map((l,i)=>{ const end=i+1<n?P.legs[i+1].t:P.home, o=moonShape(l), ring=l.turn||Number.isFinite(o.lap)&&l.b!=='sun', pts=[]; let id=[l.t,l.p[0],end].join();
    if(ring){ const at=clampA(t,l.t,end), low=l.t-o.now+Math.floor((at-l.t+o.now)/o.lap)*o.lap, part=l.turn?null:Math.min(1,(end-l.t)/o.lap), N=256; for(let k=0;k<=N;k++){ if(part!=null&&part<1){ pts.push(moonOn(l,l.t+(end-l.t)*k/N).p); continue; } const E=2*Math.PI*k/N, q=low+(E-o.e*Math.sin(E))/(2*Math.PI)*o.lap, s=moonOn(Object.assign({},l,{turn:null}),q).p; pts.push(l.turn?farTurned(l.turn,s,at-l.t):s); } if(l.turn) id+=','+Math.floor(at/OC_DAY); }
    else { const N=360, span=end-l.t, near=l.b!=='earth'&&l.b!=='sun'&&o.now<0&&-o.now<=span+1?-o.now:l.b!=='sun'&&o.now<0&&-o.now>span?span:null; for(let k=0;k<=N;k++){ const x=k/N; let q=l.t+span*x; if(l.b!=='sun') q=near==null?l.t+span*x*x*x:near>=span?l.t+span*(1-Math.pow(1-x,3)):l.t+(x<.5?near*(1-Math.pow(1-2*x,3)):near+(span-near)*Math.pow(2*x-1,3)); pts.push(moonOn(l,q).p); } }
    return {key:i,b:l.b,pts,id}; }).filter((l,i)=>marsShown(P,i,t)); _marsLines.set(P,{day,out}); return out;
}
