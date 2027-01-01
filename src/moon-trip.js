/* ---------- OV-W4: a real trip to the Moon ----------
   The path of a flight to the Moon and back, second by second, in the one frame of world.js. Near the Earth only the Earth pulls; within MOON_PULL of the Moon only the Moon does.
   A trip is a list of `legs`, {t,b,p,v}: from second t the craft flies freely round body b (metres from its middle). A burn is where one leg ends and the next begins at the same place.
   Everything here is worked out from the launch, with no random numbers. moon-flight.js is what the company does with it. */
const MOON_MU=4.9048695e12, MOON_R=WORLD_SIZE.moon*1000, MOON_PULL=66.1e6, MOON_LOW=110000, MOON_OUT=2.9*OC_DAY, MOON_AIR=FM_RE+120000, MOON_DIVE=FM_RE+42000; // how high it goes round; the way out; where the air begins; how low the way home aims
const moonMu=b=>b==='moon'?MOON_MU:FAR_MU[b]||FM_MU, moonV=t=>worldSpeed(worldMoon,t,30);
const moonSwap=(s,b)=>{ const k=b==='moon'?-1:1; return s.b===b?s:{t:s.t,b,p:ocMix(s.p,worldMoon(s.t),k),v:ocMix(s.v,moonV(s.t),k)}; };
const moonOn=(s,t)=>{ const o=worldCoast(s.p,s.v,t-s.t,moonMu(s.b)); if(s.turn) for(const k of ['p','v']) o[k]=farTurned(s.turn,o[k],t-s.t); /* OV-W4c: an orbit round Mars */ return {t,b:s.b,p:o.p,v:o.v}; };
/* The shape of free flight: nearest point, and seconds from there to any distance on the way in (-1) or out (1). */
function moonShape(s){
  const mu=moonMu(s.b), r=ocLen(s.p), vr=ocDot(s.p,s.v), h=ocCross(s.p,s.v), H=ocLen(h), al=2/r-ocDot(s.v,s.v)/mu, E=ocMix(ocTimes(ocCross(s.v,h),1/mu),s.p,-1/r), e=ocLen(E), a=1/al, near=H*H/mu/(1+e);
  const since=(R,way)=>{ const c=(1-R*al)/e; if(al>0){ const u=Math.acos(clampA(c,-1,1)); return way*Math.sqrt(a*a*a/mu)*(u-e*Math.sin(u)); } const u=Math.acosh(Math.max(1,c)); return way*Math.sqrt(-a*a*a/mu)*(e*Math.sinh(u)-u); };
  return {near,far:al>0?a*(1+e):Infinity,e,a,n:ocTimes(h,1/H),H,E:ocTimes(E,1/e),now:since(r,vr<0?-1:1),since,lap:al>0?2*Math.PI*Math.sqrt(a*a*a/mu):Infinity,fast:al<0?Math.sqrt(-mu*al):0};
}
/* Fly on until second `end`, or until it meets the ground or the air. Returns the legs, and why it stopped. */
function moonFly(s,end){
  const legs=[s]; for(let guard=0;guard<8;guard++){
    const o=moonShape(s), floor=s.b==='moon'?MOON_R:MOON_AIR;
    if(s.b==='moon'){ const hit=o.near<floor?o.since(floor,-1)-o.now:Infinity, out=o.far>MOON_PULL?o.since(MOON_PULL,1)-o.now:Infinity, dt=hit>0?Math.min(hit,out):out; if(s.t+dt>=end) return {legs,why:'time'}; s=moonOn(s,s.t+dt); if(dt===hit) return {legs,why:'ground',at:s}; s=moonSwap(s,'earth'); legs.push(s); continue; }
    let hit=o.near<floor?o.since(floor,-1)-o.now:Infinity; if(hit<=0) hit=Number.isFinite(o.lap)?hit+o.lap:Infinity; const stop=Math.min(end,s.t+hit); if(o.far<ocLen(worldMoon(s.t))-MOON_PULL*1.3) return stop<end?{legs,why:'air',at:moonOn(s,stop)}:{legs,why:'time'};
    const gap=t=>ocLen(ocLess(moonOn(s,t).p,worldMoon(t)))-MOON_PULL; let t=s.t, was=t, g=gap(t); if(g<1000){ t+=600; g=gap(t); } /* it has just come out */
    while(t<stop&&g>0){ was=t; t+=Math.max(20,g/12000); g=gap(t); } if(t>=stop&&g>0) return stop<end?{legs,why:'air',at:moonOn(s,stop)}:{legs,why:'time'};
    let lo=was, hi=t; for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(gap(m)>0) lo=m; else hi=m; } if(hi>=stop) return {legs,why:'time'}; s=moonSwap(moonOn(s,hi),'moon'); legs.push(s);
  } return {legs,why:'time'};
}

/* --- leaving the Earth --- */
/* An orbit from the Cape that has the Moon in its plane when the craft gets there: tilt, where it crosses the equator, and the second of liftoff today. By day when there is a choice. `to`: another way to go, by the second of liftoff. */
function moonLaunch(day,notBefore,to){
  let best=null; for(const k of [0,1]){ let up=(day+.5)*OC_DAY, tilt=0, node=0, u=null, was=0; for(let i=0;i<4;i++){ was=up; const m=to?to(up):ocUnit(worldMoon(up+9000+MOON_OUT)), dec=Math.asin(m[2]), ra=Math.atan2(m[1],m[0]); tilt=Math.max(28.7,Math.abs(dec)*180/Math.PI+.6); const x=Math.asin(clampA(-Math.tan(dec)/Math.tan(tilt*Math.PI/180),-1,1)); node=(ra+(k?Math.PI-x:x))*180/Math.PI; u=liftoffMoment(tilt,node,day); up=u.t; }
    const dark=launchInDark({t:up}), late=up<day*OC_DAY+(notBefore||0), w=(Math.abs(up-was)>300?9:0)+(late?2:0)+(dark?1:0)+(up/OC_DAY-day)*.1; if(!best||w<best.w) best={w,t:up,tilt,node,past:u.past,dark}; }
  return best;
}
/* From the free path `s`: the push at second tb that passes the Moon `low` metres up over the far side, arriving about second ta. */
function moonHit(s,tb,ta,low,over){
  const a=moonOn(s,tb), n0=moonShape(s).n; let off=[0,0,0], out=null; for(let i=0;i<14;i++){
    const L=ocLambert(a.p,ocMix(worldMoon(ta),off,1),ta-tb,n0); if(!L) return null; const go={t:tb,b:'earth',p:a.p,v:L.v1}, F=moonFly(go,ta+OC_DAY), in_=F.legs[1]; if(!in_||in_.b!=='moon') return null; const o=moonShape(in_); if(!(o.fast>0)) return null; const s=ocMix(ocTimes(o.E,1/o.e),ocCross(o.n,o.E),Math.sqrt(1-1/(o.e*o.e))), B=ocTimes(ocCross(s,o.n),o.H/o.fast);
    const N=ocUnit(ocCross(worldMoon(in_.t),moonV(in_.t))), n=over&&moonOverPlane(s,over,in_.t-o.now+.9*OC_DAY,N)||ocUnit(ocMix(ocTimes(N,-1),s,ocDot(N,s))), R=MOON_R+low, want=ocTimes(ocCross(s,n),R*Math.sqrt(1+2*MOON_MU/(R*o.fast*o.fast))), miss=ocLess(want,B); out={go,in:in_,near:in_.t-o.now,low:o.near-MOON_R,cost:ocLen(ocLess(L.v1,a.v)),from:a}; if(ocLen(miss)<200) break; off=ocMix(off,miss,.9); }
  return out;
}
/* The burn for the Moon: when and how, so that the craft passes `low` metres over the far side, going round against the Moon's own way. */
function moonLeave(park,from,low,out_,over){
  const way=out_||MOON_OUT, aim=(tb,ta)=>{ const a=moonOn(park,tb), L=ocLambert(a.p,worldMoon(ta),ta-tb,moonShape(park).n); return L?{a,v:L.v1,cost:ocLen(ocLess(L.v1,a.v))}:null; }, lap=moonShape(park).lap; let best=null, step=lap/60;
  const look=tb=>{ const x=aim(tb,tb+way); if(x&&(!best||x.cost<best.cost)) best=Object.assign(x,{tb}); }; for(let i=0;i<60;i++) look(from+i*step); if(!best) return null; for(let k=0;k<8;k++){ const c=best.tb; step/=2; look(c-step); look(c+step); }
  const out=moonHit(park,best.tb,best.tb+way,low,over);
  return out&&Math.abs(out.low-low)<5000?out:null;
}

/* --- coming home --- */
/* From beside the Moon or beyond: the smallest push across the line to the Earth that brings the path down to the air. */
function moonTrim(s){
  s=moonSwap(s,'earth'); const r=ocLen(s.p), u=ocTimes(s.p,1/r), vr=ocDot(s.v,u), T=ocMix(s.v,u,-vr), w=ocLen(T); if(!(vr<0)) return null; const vt=MOON_DIVE*Math.sqrt((vr*vr+2*FM_MU*(1/MOON_DIVE-1/r))/(r*r-MOON_DIVE*MOON_DIVE)); return {s:{t:s.t,b:'earth',p:s.p,v:ocMix(ocTimes(u,vr),T,vt/w)},cost:Math.abs(vt-w)};
}
/* From an orbit round the Moon: the cheapest burn ahead, within one lap of second `from`, that reaches the air of the Earth by `by`. */
function moonHome(orb,from,by,bend){
  const lap=moonShape(orb).lap, dive=(t,dv)=>{ const a=moonOn(orb,t), f=ocUnit(a.v), v=ocLen(a.v)+dv, go={t,b:'moon',p:a.p,v:ocMix(ocTimes(f,v*Math.cos(bend||0)),ocCross(ocUnit(a.p),f),v*Math.sin(bend||0))}, o=moonShape(go); if(o.far<MOON_PULL) return null; const e=moonSwap(moonOn(go,t+o.since(MOON_PULL,1)-o.now),'earth'), q=moonShape(e), vr=ocDot(e.p,e.v); return {go,a,e,near:vr<0?q.near:4e8,home:vr<0?e.t+q.since(MOON_AIR,-1)-q.now:Infinity}; }; let best=null;
  const refine=(t,lo,hi)=>{ let a=dive(t,lo), b=dive(t,hi); for(let i=0;i<34;i++){ const m=(lo+hi)/2, c=dive(t,m); if(!c) return null; if((c.near>MOON_DIVE)===(a.near>MOON_DIVE)){ lo=m; a=c; } else { hi=m; b=c; } } return Object.assign(b.near<MOON_AIR?b:a,{cost:bend?ocLen(ocLess(b.go.v,b.a.v)):hi,t}); };
  const look=t=>{ let was=null; for(let dv=780;dv<=1500;dv+=30){ const x=dive(t,dv); if(x&&was&&(x.near>MOON_DIVE)!==(was.x.near>MOON_DIVE)){ const y=refine(t,was.dv,dv); if(y&&Math.abs(y.near-MOON_DIVE)<3000&&y.home<=by&&(!best||y.cost<best.cost)) best=y; } was=x?{x,dv}:null; } };
  const N=bend?24:48; for(let i=0;i<N;i++) look(from+lap*i/N); if(best) for(let k=0,st=lap/N;k<5;k++){ const c=best.t; st/=2; look(c-st); look(c+st); } return best;
}

/* Home by second `by`, or else on the first day after it that the tanks can pay for: an orbit over the high north or the pole seldom points home on the right day. The burn may turn it a little, or come up to a day sooner. */
const MOON_HOME_MOST=930, MOON_HOME_WAIT=6; // m/s; days
function moonHomeBy(orb,first,by){
  const lap=moonShape(orb).lap; let best=null; for(let d=0;d<=MOON_HOME_WAIT;d++){ const end=by+d*OC_DAY, at=[3.1,4].map(x=>Math.max(first,end-x*OC_DAY-lap)); if(at[1]>at[0]-60) at.pop();
    for(const b of [0,8,-8,16,-16]) for(const t of at){ const H=moonHome(orb,t,end,b*Math.PI/180); if(H&&(!best||H.cost<best.cost)) best=H; if(!b&&best&&best.cost<=MOON_HOME_MOST) return best; } if(best&&best.cost<=MOON_HOME_MOST) return best; }
  return best||moonHome(orb,Math.max(first,by-3.1*OC_DAY-lap),Infinity);
}

/* --- the whole trip --- */
/* `what`: {stay: goes round it, land, home: comes back, days}; `park`: the orbit the climb ended in. Null when it cannot be flown that way. */
function moonPlan(what,park,day,soon){
  const by=(day+what.days)*OC_DAY-3600, from=park.t+(soon||5400); let legs=[park], ev=[]; const add=(k,t,dv)=>ev.push({k,t,dv:dv==null?null:Math.round(dv)}), start={t:park.t,b:'earth',p:park.p,v:park.v}; legs=[start];
  if(!what.stay){ let best=null; if(what.hit||what.way==='past'){ const L=moonLeave(start,from,wayMoonLow(what),(what.fly||2.65)*OC_DAY), E=L&&wayMoonEnds(what,L.in); if(!E) return null; add('go',L.go.t,L.cost); return {legs:[start,L.go,L.in].concat(E.legs),ev:ev.concat(E.ev),home:E.home,open:E.open,low:L.low}; } for(const out of [2.45,2.65,2.85]) for(const low of what.pass?[what.pass-MOON_R]:[250,500,900,1500,2300].map(x=>x*1000)){ const L=moonLeave(start,from,low,out*OC_DAY); if(!L) continue; const F=moonFly(L.go,L.near+3*OC_DAY), e=F.legs[2]; if(!e) continue; const T=moonTrim(e); if(!T) continue; const o=moonShape(T.s), home=T.s.t+o.since(MOON_AIR,-1)-o.now, w=L.cost+T.cost+Math.max(0,home-by)/OC_DAY*400; if(!best||w<best.w) best={w,L,T}; } if(!best) return null; const {L,T}=best, o=moonShape(T.s), home=T.s.t+o.since(MOON_AIR,-1)-o.now; legs.push(L.go,L.in,T.s); add('go',L.go.t,L.cost); add('pass',L.near); add('trim',T.s.t,T.cost); add('home',home); return {legs,ev,home,low:L.low}; }
  const L=moonLeave(start,from,what.low||MOON_LOW,(what.fly||0)*OC_DAY,what.land&&what.place); if(!L) return null; const a=moonOn(L.in,L.near), circ=Math.sqrt(MOON_MU/ocLen(a.p)), orb={t:L.near,b:'moon',p:a.p,v:ocTimes(ocUnit(a.v),circ)}; legs.push(L.go,L.in,orb); add('go',L.go.t,L.cost); add('stop',L.near,ocLen(a.v)-circ);
  if(!what.home){ const t=Math.max(L.near+7200,by-7200); add('give',t); return {legs,ev,home:t,low:L.low}; }
  const lap=moonShape(orb).lap, first=L.near+(what.land?1.6*OC_DAY:4*lap); const H=moonHomeBy(orb,first,by); if(!H) return null;
  if(what.land) for(const e of moonLandEv(orb,what,L.near+.9*OC_DAY,H.t,lap)) add(e.k,e.t); legs.push(H.go,H.e); add('leave',H.t,H.cost); add('home',H.home); return {legs,ev,home:H.home,low:L.low};
}
/* Where it is at second t, as a leg would have it, and in the frame of the world. */
function moonLegAt(P,t){ { const l=skimLeg(P,t); if(l){ const q=skimAt(l,t); return {t,b:q.b,p:q.p,v:q.v}; } } /* in the air: skim.js */ let s=P.legs[0]; for(const l of P.legs) if(l.t<=t) s=l; return moonOn(s,Math.max(t,P.legs[0].t)); }
const moonPlace=(P,t)=>{ const s=moonLegAt(P,t); return s.b==='earth'?s.p:ocMix(s.p,worldBody(s.b,s.t),1); };
