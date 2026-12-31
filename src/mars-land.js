/* ---------- OV-W4c-3b: the landing on Mars in the same world ----------
   Every landing place is a real spot on Mars, which turns under the orbit as the real one does. The lander leaves the ship at the top of its long orbit, where a push costs least, and brakes in the thin upper air into a low orbit. There it waits for its place to come round by day, goes down behind its heat shield, then under a parachute, then on its engine, and stands there. Months later its upper half climbs to a low orbit and from there up to the ship.
   Nothing here decides anything about the landing: it was settled at launch. `P.site` is where; the moments `part`, `down`, `up` and `climb` are when, and everything else is worked out from those (marsLanderWay). What stays behind is kept in state.marsSites. No random numbers. */
const MARS_AT={
  chryse:{name:'Chryse Planitia',lat:22.3,lon:312.1,about:'A smooth, low plain where great floods once ended.'}, utopia:{name:'Utopia Planitia',lat:47.6,lon:134.3,about:'A wide plain in the north, with frost on the ground in winter.'},
  ares:{name:'Ares Vallis',lat:19.1,lon:326.8,about:'The mouth of a channel cut by floods, full of rocks from far away.'}, meridiani:{name:'Meridiani Planum',lat:-1.9,lon:354.5,about:'One of the flattest places known. Its rocks were laid down in water.'},
  gusev:{name:'Gusev Crater',lat:-14.6,lon:175.5,about:'An old crater that may once have held a lake.'}, gale:{name:'Gale Crater',lat:-4.6,lon:137.4,about:'A crater with a mountain of layers five kilometres high.'}, jezero:{name:'Jezero Crater',lat:18.4,lon:77.5,about:'A river once ran into a lake here and left a delta.'},
  elysium:{name:'Elysium Planitia',lat:4.5,lon:135.6,about:'A quiet plain of old lava.'}, melas:{name:'Melas Chasma',lat:-10,lon:287,about:'The floor of the great canyon, with walls far higher than any on the Earth.'}, vastitas:{name:'Vastitas Borealis',lat:68.2,lon:234.2,about:'Far in the north, with ice a hand deep under the soil.'},
  argyre:{name:'Argyre Basin',lat:-50,lon:317,about:'A huge old basin ringed by mountains.'}, hellas:{name:'Hellas Basin',lat:-42.4,lon:70.5,about:'The deepest place on Mars. The air is thickest here.'}, sirenum:{name:'Terra Sirenum',lat:-30,lon:200,about:'Old, cratered highlands in the south.'}, noachis:{name:'Noachis Terra',lat:-24,lon:341,about:'Some of the oldest ground on Mars.'}};
const marsPlace=id=>MARS_AT[id]||MARS_AT.chryse, MARS_SPIN=350.89198226/180*Math.PI/OC_DAY, MARS_PARK=130000, MARS_SKIM=300, MARS_DROP=70, MARS_LIFT=500, MARS_STRAIGHT=20, MARS_ARC=.27, MARS_ASIDE=9; // rad/s; the low orbit, down and up; s it brakes in the upper air to reach it; m/s that take it out again; s and rad of the climb, and how long it goes straight up first; m beside the ship at the start and the end
/* Mars, as it really turns: ahead to its first meridian, to the east of that, to the north. */
function marsAxes(t){ const Z=MARS_POLE, N=ocUnit([-Z[1],Z[0],0]), w=(176.63/180*Math.PI+MARS_SPIN*(t-21184.5*OC_DAY))%(2*Math.PI), X=ocMix(ocTimes(N,Math.cos(w)),ocCross(Z,N),Math.sin(w)); return [X,ocCross(Z,X),Z]; }
function marsSpot(site,t){ const q=marsPlace(site), d=Math.PI/180, [X,Y,Z]=marsAxes(t), c=Math.cos(q.lat*d); return ocMix(ocMix(ocTimes(X,c*Math.cos(q.lon*d)),Y,c*Math.sin(q.lon*d)),Z,Math.sin(q.lat*d)); }
const marsSunUp=(site,t)=>Math.asin(clampA(ocDot(marsSpot(site,t),ocUnit(ocLess(worldBody('sun',t),worldBody('mars',t)))),-1,1))*180/Math.PI;

/* --- down through the air ---
   From the low orbit, once it has slowed a little, to standing still on the ground: {T: seconds, X: metres along the ground, at(x): {h, X, v, dip, phase}, when(phase)}. A blunt shield with a little lift, a parachute from about 430 m/s, and the engine for the last stretch. The same every time, so it is worked out once. */
let _marsAir=null;
function marsAir(){
  if(_marsAir) return _marsAir; const S=[], dt=.5; let h=MARS_PARK, X=0, u=Math.sqrt(MARS_MU/(MARS_R+h))-MARS_DROP, a=0, phase='air', t=0; S.push({h,X,v:u,dip:a,phase});
  while(h>0&&t<4000){ const g=MARS_MU/((MARS_R+h)*(MARS_R+h)), rho=.0158*Math.exp(-h/11100); if(phase==='air'&&(u<430||h<6500)) phase='chute'; const need=1+Math.min(Math.sqrt(2*5*h),h*.5); if(phase==='chute'&&h<2500&&u*Math.sin(a)>=need*.98) phase='brake';
    if(phase==='brake'){ const down=Math.min(u*Math.sin(a),need), side=u*Math.cos(a)*(1-dt*.25); h-=down*dt; X+=side*dt; u=Math.hypot(down,side); a=Math.atan2(down,side); }
    else { const D=rho*u*u/2/(phase==='air'?115:9), L=phase==='air'&&h<60000&&a>-.01?D*.26:0; u+=(g*Math.sin(a)-D)*dt; a+=((g/u-u/(MARS_R+h))*Math.cos(a)-L/u)*dt; h-=u*Math.sin(a)*dt; X+=u*Math.cos(a)*dt*MARS_R/(MARS_R+h); }
    t+=dt; S.push({h:Math.max(0,h),X,v:u,dip:a,phase}); }
  const T=(S.length-1)*dt, at=x=>{ const q=clampA(x/dt,0,S.length-1), i=Math.min(S.length-2,Math.floor(q)), f=q-i, A=S[i], B=S[i+1], m=k=>A[k]+(B[k]-A[k])*f; return {h:m('h'),X:m('X'),v:m('v'),dip:m('dip'),phase:A.phase}; }, when=p=>{ const i=S.findIndex(s=>s.phase===p); return i<0?T:i*dt; }; return _marsAir={T,X,at,when};
}
/* --- where and when --- */
const marsRing=(legs,t)=>{ let s=null; for(const l of legs) if(l.t<=t+1e-6) s=l; return s&&s.b==='mars'&&Number.isFinite(moonShape(s).lap)?s:null; };
/* The seconds between a and b at which the ship is at its highest. */
function marsTops(legs,a,b){ const out=[]; let t=a; for(let g=0;g<900&&t<b;g++){ const l=marsRing(legs,t); if(!l) break; const o=moonShape(l), i=legs.indexOf(l), end=Math.min(b,i+1<legs.length?legs[i+1].t:b), first=l.t+o.lap/2-o.now; let q=first+Math.ceil((t-first)/o.lap)*o.lap; for(;q<end&&out.length<900;q+=o.lap) out.push(q); if(end>=b) break; t=end+1; } return out; }
/* The way down that starts from the ship at its highest, at second t: half an ellipse to the low orbit, the braking there, a wait of less than a lap, and the fall through the air. {site, t, low, park, te, land, tilt: how far it has to turn away from the ship's own way round} */
function marsFall(legs,t,site){
  const l=marsRing(legs,t); if(!l) return null; const s=moonOn(l,t), ra=ocLen(s.p), u=ocTimes(s.p,1/ra), n=ocUnit(ocCross(s.p,s.v)), rp=MARS_R+MARS_PARK, a=(ra+rp)/2, low=t+Math.PI*Math.sqrt(a*a*a/MARS_MU), w=Math.sqrt(MARS_MU/(rp*rp*rp)), fast=Math.sqrt(MARS_MU*(2/rp-1/a))/rp, skim=(fast+w)/2*MARS_SKIM, A=marsAir(), X=A.X/MARS_R, park=low+MARS_SKIM, b=ocTimes(u,-1); let wait=0, out=null;
  for(let i=0;i<8;i++){ const te=park+wait, D=marsSpot(site,te), c=ocCross(u,D), m=ocLen(c)>1e-6?ocTimes(ocUnit(c),ocDot(c,n)<0?-1:1):n; let x=(Math.atan2(ocDot(ocCross(b,D),m),ocDot(b,D))-skim-X)%(2*Math.PI); if(x<0) x+=2*Math.PI; if(i&&Math.abs(x-wait*w)>Math.PI) x+=x<wait*w?2*Math.PI:-2*Math.PI; /* the same lap as before */ out={site,t,low,park,te,land:te+A.T,m,D,u,b,a,ra,rp,w,fast,skim,wait,v0:Math.sqrt(MARS_MU*(2/ra-1/a)),tilt:Math.acos(clampA(ocDot(m,n),-1,1))}; if(Math.abs(x/w-wait)<.01) break; wait=x/w; } return out;
}
/* The landing and the way back for a stay between two seconds: {site, part, down, up, climb}, or null. `kept`: the place and the landing when it is down already. */
function marsLandPlan(legs,from,end,kept){
  const span=end-from, seen={}; for(const s of state.marsSites||[]) seen[s.site]=(seen[s.site]||0)+1; let best=null; if(!(span>2*OC_DAY)) return null;
  if(kept) best=kept; else for(const t of marsTops(legs,from+.4*OC_DAY,from+Math.max(2.6*OC_DAY,Math.min(20*OC_DAY,span*.3)))) for(const site in MARS_AT){ const x=marsFall(legs,t,site), sun=x?marsSunUp(site,x.land):0, w=x&&(seen[site]||0)*1.2+x.tilt*2+Math.max(0,x.tilt-.4)*6+(sun<15?(15-sun)*.1:0)+(t-from)/OC_DAY*.01; if(x&&(!best||w<best.w)) best={w,site,part:t,down:x.land}; }
  if(!best) return null; let up=null; const tops=marsTops(legs,Math.max(best.down+1.2*OC_DAY,end-60*OC_DAY),end-.2*OC_DAY); for(const t of tops){ const x=marsRise(legs,t,best.site); if(!x||x.up<best.down+OC_DAY/2) continue; const w=x.tilt+(end-t)/OC_DAY*.012+(marsSunUp(best.site,x.up)<8?.6:0); if(!up||w<up.w) up=Object.assign(x,{w}); } if(!up) return null;
  return {site:best.site,part:best.part,down:best.down,up:up.up,climb:up.t};
}
/* The way up that joins the ship at its highest, at second t: the climb, a wait in low orbit until the ship's high point lies opposite, and half an ellipse. */
function marsRise(legs,t,site){
  const l=marsRing(legs,t); if(!l) return null; const s=moonOn(l,t), ra=ocLen(s.p), u=ocTimes(s.p,1/ra), n=ocUnit(ocCross(s.p,s.v)), rp=MARS_R+MARS_PARK, a=(ra+rp)/2, half=Math.PI*Math.sqrt(a*a*a/MARS_MU), w=Math.sqrt(MARS_MU/(rp*rp*rp)), go=t-half; let wait=0, out=null;
  for(let i=0;i<8;i++){ const te=go-wait, D=marsSpot(site,te), c=ocCross(D,u), m=ocLen(c)>1e-6?ocTimes(ocUnit(c),ocDot(c,n)<0?-1:1):n; let x=(Math.atan2(ocDot(ocCross(D,ocTimes(u,-1)),m),ocDot(D,ocTimes(u,-1)))-MARS_ARC)%(2*Math.PI); if(x<0) x+=2*Math.PI; if(i&&Math.abs(x-wait*w)>Math.PI) x+=x<wait*w?2*Math.PI:-2*Math.PI; /* the same lap as before */ out={t,up:te-MARS_LIFT,te,go,m,D,u,a,half,w,rp,ra,wait,tilt:Math.acos(clampA(ocDot(m,n),-1,1)),turn:x}; if(Math.abs(x/w-wait)<.01) break; wait=x/w; } return out;
}
/* The moments of a landing, as they go into the list of the trip. */
const marsLandEv=L=>['part','down','up','climb'].map(k=>({k,t:L[k],dv:null}));

/* --- where the lander is --- */
const _marsWays=new WeakMap();
function marsLanderWay(P){
  const e=k=>(P.ev.find(x=>x.k===k)||{}).t, part=e('part'), land=e('down'), up=e('up'), meet=e('climb'); if(!P.site||part==null||land==null) return null; const key=[P.site,part,land,up,meet,P.legs.length].join(), was=_marsWays.get(P); if(was&&was.key===key) return was; if(!marsRing(P.legs,part)) return null;
  const F=marsFall(P.legs,part,P.site), A=marsAir(), W={key,site:P.site,part,land,up:up==null?Infinity:up,end:meet==null?Infinity:meet,F,A,chute:F.te+A.when('chute'),brake:F.te+A.when('brake')};
  if(up!=null&&meet!=null&&marsRing(P.legs,meet)) W.rise=marsRise(P.legs,meet,P.site); _marsWays.set(P,W); return W;
}
const marsRolled=(p,dt)=>farRoll(p,MARS_POLE,MARS_SPIN*dt), marsSoft=x=>{ x=clampA(x,0,1); return x*x*(3-2*x); };
/* Metres from the middle of Mars, and what it is doing: 'down' falling, 'skim' braking in the upper air, 'low' in low orbit, 'air', 'chute', 'brake', 'ground', 'climb', 'park', 'meet'. Null while it is part of the ship. */
function marsLander(P,t){
  const W=marsLanderWay(P); if(!W||t<W.part||t>=W.end) return null;
  const F=W.F, on=(b,m,a,r)=>ocTimes(ocMix(ocTimes(b,Math.cos(a)),ocCross(m,b),Math.sin(a)),r);
  if(t<F.low){ const x=t-W.part, s=worldCoast(ocTimes(F.u,F.ra),ocTimes(ocCross(F.m,F.u),F.v0),x,MARS_MU); return {phase:'down',p:ocMix(s.p,F.u,MARS_ASIDE*marsSoft(x/20+.3)*(1-marsSoft((x-3e3)/9e3)))}; }
  if(t<F.park){ const x=t-F.low, q=x/MARS_SKIM; return {phase:'skim',p:on(F.b,F.m,F.fast*x+(F.w-F.fast)*x*q/2,F.rp-45000*Math.pow(Math.sin(Math.PI*q),2)),k:Math.sin(Math.PI*q)}; }
  if(t<F.te) return {phase:'low',p:on(F.b,F.m,F.skim+F.w*(t-F.park),F.rp)};
  if(t<W.land){ const x=t-F.te, q=W.A.at(x); return {phase:q.phase,p:marsRolled(on(F.D,F.m,(q.X-W.A.X)/MARS_R,MARS_R+q.h),x),q}; }
  if(t<W.up||!W.rise) return {phase:'ground',p:ocTimes(marsSpot(W.site,t),MARS_R)}; const R=W.rise, along=a=>ocMix(ocTimes(R.D,Math.cos(a)),ocCross(R.m,R.D),Math.sin(a));
  if(t<R.te){ const x=t-W.up, L=MARS_LIFT; return {phase:'climb',p:marsRolled(ocTimes(along(x<MARS_STRAIGHT?0:moonEase(0,MARS_ARC,0,R.w,L-MARS_STRAIGHT,x-MARS_STRAIGHT)),MARS_R+moonEase(0,MARS_PARK,0,0,L,x)),t-R.te)}; }
  if(t<R.go) return {phase:'park',p:ocTimes(along(MARS_ARC+R.w*(t-R.te)),R.rp)}; const b=ocTimes(R.u,-1), s=worldCoast(ocTimes(b,R.rp),ocTimes(ocCross(R.m,b),Math.sqrt(MARS_MU*(2/R.rp-1/R.a))),t-R.go,MARS_MU); return {phase:'meet',p:ocMix(s.p,R.u,MARS_ASIDE*marsSoft((t-R.go)/R.half))};
}
/* Which way its top points, how fast it goes past the ground once it is in the air, and what burns or hangs on it. As moonLanderPose. */
function marsLanderPose(P,t){
  const L=marsLander(P,t); if(!L) return null; const W=marsLanderWay(P), up=ocUnit(L.p); if(L.phase==='ground') return {L,up,nose:up,fire:false,way:ocUnit(ocCross(MARS_POLE,up))};
  const near=/^(air|chute|brake|climb)$/.test(L.phase), F=W.F, R=W.rise, [lo,hi]={down:[W.part+20,F.low],skim:[F.low,F.park],low:[F.park,F.te],air:[F.te,W.land],chute:[F.te,W.land],brake:[F.te,W.land],climb:[W.up,R&&R.te],park:[R&&R.te,R&&R.go],meet:[R&&R.go,W.end]}[L.phase], h=L.phase==='brake'?.5:2, c=clampA(t,lo+h,hi-h), a=(marsLander(P,c-h)||L).p, b=(marsLander(P,c+h)||L).p; let v=ocTimes(ocLess(b,a),1/(2*h)); if(near) v=ocLess(v,ocTimes(ocCross(MARS_POLE,L.p),MARS_SPIN));
  const f=ocLen(v)>.01?ocUnit(v):up, back=ocTimes(f,-1), east=ocUnit(ocCross(MARS_POLE,up)), along=ocCross(L.phase==='climb'?marsRolled(R.m,t-R.te):L.phase==='park'||L.phase==='meet'?R.m:near?marsRolled(F.m,t-F.te):F.m,up), turned=k=>ocUnit(ocMix(ocTimes(along,k),east,1-k+1e-6)), way=L.phase==='climb'?turned(marsSoft((t-W.up)/20)):L.phase==='brake'?turned(1-marsSoft((t-W.brake)/12)):along, /* it stands on the ground facing east */ open=x=>marsSoft(x);
  if(L.phase==='climb'){ const k=marsSoft((t-W.up-MARS_STRAIGHT)/MARS_LIFT*1.8); return {L,up,v,way,fire:true,nose:ocUnit(ocMix(ocTimes(up,1-k*.93),way,k))}; } if(L.phase==='park') return {L,up,v,way,fire:t>R.go-60,nose:f}; if(L.phase==='meet') return {L,up,v,way:up,fire:false,nose:f};
  if(L.phase==='brake'){ const k=marsSoft((t-W.brake)/8); return {L,up,v,way,fire:true,nose:ocUnit(ocMix(ocTimes(back,1-k*.6),up,k)),loose:t-W.brake}; }
  return {L,up,v,way,fire:false,nose:back,fold:L.phase==='chute'?1-open((t-W.chute-14)/5):1,shield:t<W.chute+22?open((t-W.part-40)/50):0,fall:L.phase==='chute'?Math.max(0,t-W.chute-9):0,chute:L.phase==='chute'?.12+.88*open((t-W.chute-1)/2.5):0,heat:L.phase==='skim'?.7*L.k:L.phase==='air'?clampA(L.q.v*L.q.v*L.q.v*Math.sqrt(.0158*Math.exp(-L.q.h/11100))/7e8,0,1):0};
}
/* It has come down: what will stand there from now on. */
function marsTouched(rec){ const P=moonOf(rec); if(!P.site||P.kept) return; P.kept=true; P.down=true; (state.marsSites=state.marsSites||[]).push({id:P.id,site:P.site,name:rec.ctx.m.name,abs:absDay(),crew:rec.ctx.m.crew||0,design:P.design?landerCopy(P.design):null}); }

/* --- on the map --- */
function marsLandThings(add,now){
  const here=[]; for(const rec of moonFlights()){ const P=moonOf(rec); if(P.to!=='mars'||!P.site||P.live) continue; const down=P.ev.find(e=>e.k==='down'); if(down&&!down.done&&!P.lost) add({id:'place:'+rec.id,name:marsPlace(P.site).name,group:'far',kind:'spot',body:'mars',place:P.site,at:t=>ocMix(ocTimes(marsSpot(P.site,t),MARS_R),worldBody('mars',t),1)});
    const L=marsLander(P,now); if(L){ if(/^(ground|air|chute|brake)$/.test(L.phase)) here.push(P.id); add({id:'lander:'+rec.id,name:'Lander',group:'way',kind:'lander',body:'mars',rec,lander:P,at:t=>{ const q=marsLander(P,t); return q?ocMix(q.p,worldBody('mars',t),1):moonPlace(P,t); }}); } }
  for(const [i,s] of (state.marsSites||[]).entries()) if(!here.includes(s.id)) add({id:'landed:mars'+i,name:`${marsPlace(s.site).name} lander`,group:'far',kind:'lander',body:'mars',landed:s,at:t=>ocMix(ocTimes(marsSpot(s.site,t),MARS_R),worldBody('mars',t),1)});
}
/* What is still to come for the lander: [what it is called, second]. */
const marsStops=W=>[['braking in the upper air',W.F.low],['into the air',W.F.te],['the parachute',W.chute],['the touchdown',W.land],['lift off',W.up],['back to the ship',W.end]].filter(s=>Number.isFinite(s[1]));
const marsStop=(W,t)=>marsStops(W).find(s=>s[1]-t>25)||null;
function marsDownSkip(V,P){ const s=marsStop(marsLanderWay(P),ocNow()); if(!s) return false; V.skip=s[1]-(s[0]==='back to the ship'?60:20); V.rate=1; worldShow(); return true; }
function marsLanderInfo(x,t){
  const row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, act=(l,js,main)=>`<button class="btn ${main?'launch':'ghost'}" type="button" onclick="${js}">${l}</button>`; if(x.landed){ const s=x.landed; return row('Flight',esc(s.name))+row('At',marsPlace(s.site).name)+row('Landed',dayToDate(s.abs))+(s.crew?row('Crew',s.crew):'')+'<p>The lower half still stands where it came down.</p>'; }
  const P=x.lander, W=marsLanderWay(P), q=marsLanderPose(P,t); if(!q) return ''; const id=esc(x.rec.id), v=q.v||[0,0,0], up=ocDot(v,q.up), side=ocLen(ocMix(v,q.up,-up)), sun=marsSunUp(W.site,t), next=marsStop(W,t), say={down:'Falling toward Mars',skim:'Braking in the upper air',low:'In a low orbit, waiting for its place to come round',air:'Behind the heat shield',chute:'Under the parachute',brake:'Engine on, slowing down',ground:'On the ground',climb:'Lifting off',park:'In a low orbit, waiting for the ship to come round',meet:'On its way to the ship'}[q.L.phase];
  return `<p class="moon-now">${say}</p>`+row('Place',marsPlace(W.site).name)+(q.L.phase==='ground'?row('There it is',sun>2?`day, the Sun ${Math.round(sun)}° up`:sun>-5?'twilight':'night')+(Number.isFinite(W.up)?row('Lifts off',W.up-t>2*OC_DAY?dayToDate(Math.floor(W.up/OC_DAY)):'in '+orbTime(W.up-t)):''):row('Height',(h=>h<1000?fI(Math.round(h))+' m':worldFar(h))(Math.max(0,ocLen(q.L.p)-MARS_R)))+row('Speed across',speedText(side))+row(up<0?'Speed down':'Speed up',speedText(Math.abs(up))))+(t<W.land?row('Touches down','in '+orbTime(W.land-t)):'')+row('To the ship',worldFar(ocLen(ocLess(moonPlace(P,t),ocMix(q.L.p,worldBody('mars',t),1)))))
   +`<div class="orb-row">${next?act('Go on to: '+next[0],'moonDownSkip()',true):''}${act('Back to the ship',`worldPick('flight:${id}')`)}</div>`;
}

/* --- the picture --- */
/* As the ground of the Moon, with its own photograph (10 km to a dot), few and worn craters, and wind-blown sand. */
const MARS_GROUND=MOON_GROUND.replace('vec3 ground(vec2 uv){',`float soft_(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float s=0.; for(int k=0;k<8;k++){ vec3 o=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)); vec3 w=mix(1.-f,f,o); s+=w.x*w.y*w.z*h3(mod(i+o,1024.)).x; } return s-.5; }
vec3 ground(vec2 uv){`).replace('(i<2?.5:.8)*dents(','(i<2?.10:i>7?.80:.22)*dents(').replace('n=normalize(n-.42*',`{ float q=9.; for(int i=0;i<9;i++){ float k=smoothstep(.5,.12,w/q); if(k>0.) tone+=k*(i>4?.26:.16)*soft_(vP/q+float(i)*3.7); q*=.31; } }
 n=normalize(n-.42*`).replace('log2(w/2.7','log2(w/10.4').replace('return c*(','c*=vec3(1.14,1.02,.86); return c*(');
/* Its thin, dusty air: a pale edge from outside, a sky the colour of sand from below. */
function marsSky(){
  const o=new THREE.Mesh(new THREE.SphereGeometry(MARS_R/1000+60,160,96),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:{uSun:{value:new THREE.Vector3(1,0,0)},uMid:{value:new THREE.Vector3()},uK:{value:1}},vertexShader:'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform vec3 uSun,uMid; uniform float uK; varying vec3 vW; void main(){ vec3 d=normalize(vW-cameraPosition), c=(uMid-cameraPosition)/uK; float R=3389.5, s=dot(c,d), here=max(length(c)-R,0.); vec3 low=s>0.?d*s-c:-c; float h=max(length(low)-R,0.); vec3 up=normalize(low); float a=s>0.?1.5*exp(-h/11.):exp(-here/11.)*min(1.5,1.1/(max(dot(up,d),0.)+.40)); float sun=dot(up,uSun), day=smoothstep(-.12,.16,sun), at=max(dot(d,uSun),0.); vec3 col=mix(vec3(.72,.50,.34),vec3(.93,.80,.64),clamp(a*.5,0.,1.)); col=mix(col,vec3(.62,.72,.86),pow(at,24.)*smoothstep(.35,.0,sun)); /* round a low Sun the sky of Mars is blue */ float A=clamp(a,0.,1.), B=1.-pow(1.-A,4.); /* by day the stars are gone before the sky is bright */ gl_FragColor=vec4(col*day*A/max(B,.001),B*max(day,.02)); }'})); o.frustumCulled=false; o.visible=false; return o;
}
function marsSkyAt(V,m,km,h){ const o=V.marsSky; if(!o) return; o.visible=m.visible!==false&&WORLD_SIZE.mars/km*h>40; if(!o.visible) return; const k=m.scale.x/WORLD_SIZE.mars; o.position.copy(m.position); o.scale.setScalar(k); const u=o.material.uniforms; u.uK.value=k; u.uMid.value.copy(m.position); u.uSun.value.copy(m.material.uniforms.uSun.value); }
/* The heat shield, the parachute and the glow, hung on the lander: made in Blender (tools/blender/landing/mars_kit.py). */
const marsKitArt=()=>typeof window!=='undefined'&&window.__OV_MARS_KIT__||null;
let _marsMats=null; const _marsGeo={};
function marsGear(m,q){
  const K=marsKitArt(); if(!K) return; let G=m.userData.gear; if(!G){ if(!q.shield&&!q.chute&&!q.heat&&q.loose==null) return; const mats=_marsMats||(_marsMats=K.mats.map(([n,r,g,b,rough,metal])=>new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(r,g,b),roughness:Math.max(.4,rough),metalness:metal*.4,side:THREE.DoubleSide}))), geo=k=>_marsGeo[k]||(_marsGeo[k]=landGeo(K.parts[k])), top=m.children.reduce((y,o)=>{ if(!o.isMesh) return y; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); return Math.max(y,o.position.y+o.geometry.boundingBox.max.y); },0); /* on the lander itself, wherever it is */
    G=m.userData.gear={shield:new THREE.Mesh(geo('shield'),mats),chute:new THREE.Mesh(geo('chute'),mats),glow:marsGlow(),top}; m.add(G.shield,G.chute,G.glow); }
  const s=q.shield||0, k=q.chute||0, off=q.loose; G.shield.visible=s>.02; if(s>.02){ const w=.24+.76*s, f=q.fall||0; G.shield.scale.set(w,.4+.6*s,w); G.shield.position.y=-2.2*f*f; } /* it drops away faster than the lander, which hangs from the parachute */
  G.chute.visible=k>0||off!=null&&off<7; if(G.chute.visible){ const w=off!=null?Math.max(.35,1-off*.2):k, x=off||0; G.chute.scale.set(2.5*w,2.5*(.75+.25*Math.min(1,k+(off!=null?1:0))),2.5*w); G.chute.position.set(x*x*1.5,G.top-7*(.75+.25*Math.min(1,k+(off!=null?1:0)))+x*x*4,0); }
  G.glow.visible=(q.heat||0)>.03; if(G.glow.visible) G.glow.material.uniforms.uK.value=q.heat;
}
/* The air in front of the shield, so hot that it shines, and the tail it draws. */
function marsGlow(){
  const P=[[.01,-3.9],[2.4,-3.75],[4.6,-3.0],[6.2,-1.9],[7.0,-.6],[7.1,1.5],[6.4,6],[5,13],[3,22],[.6,32]].map(p=>new THREE.Vector2(p[0],p[1])), o=new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(60),64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uK:{value:0}},vertexShader:'varying float vY, vE; void main(){ vY=position.y; vec4 q=modelViewMatrix*vec4(position,1.); vE=1.-abs(dot(normalize(normalMatrix*normal),normalize(q.xyz))); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform float uK; varying float vY, vE; void main(){ float a=(vY<-.6?1.:exp(-(vY+.6)/7.))*(.28+.9*vE*vE); vec3 c=mix(vec3(1.,.30,.08),vec3(1.,.78,.52),clamp(a*uK,0.,1.)); gl_FragColor=vec4(c*a*uK*.62,1.); }'})); o.frustumCulled=false; return o;
}
/* The half that stays behind, seen while the other half climbs away from it. */
function lowerHalf(V,x,pose,t,rel,S){
  if(x.body!=='mars'&&!x.ground||x.landed||!pose||pose.L.phase!=='climb') return; const y=V.things.find(q=>q.landed&&q.landed.id===(x.ground?x.lander.rise&&x.lander.rise.low:x.lander.id)); if(!y) return; const p=y.at(t), r=rel(p); if(ocLen(r)>2e4) return; const m=moonLanderHull(V,y), u=ocUnit(ocLess(p,worldBody(x.body,t))); m.visible=true; m.position.copy(orbV(r)); if(y.landed.rest){ const q=groundRest(x.body,y.landed.at,y.landed.rest,t); landerStand(m,q.nose,q.way); } else landerStand(m,u,ocCross(x.ground?groundPole(x.body):MARS_POLE,u)); legsFold(m,0); moonShade(V,m,y,t,S);
}
