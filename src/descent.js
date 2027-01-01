/* ---------- OV-E6a: down through the air of another world ----------
   What the air does to a lander is added up by groundMove() as it flies (airFeels): how fast it came in, how hard it presses, how hot the shield gets, how long it hangs under its parachute. The list of places and the panel read those sums.
   Faster than sound the exhaust of an engine pointed into the wind is blown back and the fire goes out, until Precision Entry is known (K.fast, fixed when the lander is designed). With it, a lander too heavy for the air can brake with its engine while it is still supersonic.
   RULE: fastStop() is the only judge of whether that burn is needed, and it asks the same air as groundMove(). A lander that gets down without it never uses it. No chance in it. */
const FAST_MACH=1.5, FAST_PUSH=300, FAST_COVER=8, CREW_BEARS=15; // times the speed of sound, and Pa of wind, at which an untrained engine goes out; how much less the air brakes while the exhaust holds it off; g a crew can bear
const fastKnown=()=>!!state.research.precision_edl, fastSpeed=(b,h)=>{ const G=AIR_GAS[b]; return G?FAST_MACH*Math.sqrt(G.k*G.R*Math.max(G.cold,G.T-G.drop*Math.max(0,h)/1000)):Infinity; };
/* The sums, once a step. d: m/s² that the air takes off it. */
function airFeels(b,K,S,rho,v,d,h){ const q=AIR_GAS[b].heat*Math.sqrt(rho/(S.gear?K.air?K.air.nose:2.5:.6))*v*v*v; if(d>1&&v>(S.airTop||0)) S.airTop=v; if(d>(S.airG||0)*G0) S.airG=d/G0; if(q>(S.airHot||0)) S.airHot=q; if(S.chute) S.airHung=(S.airHung||0)+h; return q; }
const airBeta=(K,S,M)=>S.gear&&K.air?M/(1.5*K.air.A+(S.chute?K.air.C:0)):S.chute?9:S.gear?100:K.beta||160; // kg/m²: how hard it is for the air to slow it
const airTears=K=>K.air?K.air.holds:GROUND_TEAR, airThin=b=>Math.sqrt(2*100*groundG(b)/groundAir(b)[0])>40; // Pa that tear its parachute; air in which a shield alone never slows down enough
/* Would it hit the ground before its engine can stop it, if it waits until it is slower than sound? Flown ahead with its shield and its parachute. */
function fastStop(b,K,S){
  const A=groundAir(b), R=groundR(b), mu=moonMu(b), base=S.base||0, M=groundMass(K,S), up=ocUnit(S.p), w=ocLess(S.v,groundWind(b,S.p)), X=Object.assign({},S), side=ocUnit(ocMix(w,up,-ocDot(w,up))); let h=ocLen(S.p)-R, v=ocLen(w), dip=Math.asin(clampA(-ocDot(w,up)/Math.max(1,v),-1,1)), n=0;
  while(n++<700){ if(h-base<250) return true; const rho=A[0]*Math.exp(-Math.max(0,h)/A[1]), q=rho*v*v/2; if(!X.chute&&!X.torn&&X.gear&&v<450&&h-base<A[1]*1.1&&airThin(b)&&(!K.air||K.air.C>0&&q<K.air.holds*.85)) X.chute=1; const d=q/airBeta(K,X,M), dt=clampA(Math.min((h-base)/Math.max(1,v)/12,v/Math.max(1,d)/12),.1,4), g=mu/((R+h)*(R+h))-v*v*Math.cos(dip)*Math.cos(dip)/(R+h);
    if(v<fastSpeed(b,h)&&n%3===0){ const p=ocTimes(up,R+h); if(groundStops(b,K,Object.assign({},X,{p,v:ocMix(ocMix(groundWind(b,p),side,v*Math.cos(dip)),up,-v*Math.sin(dip)),gear:false}),GROUND_LIT)>GROUND_STOP) return false; }
    v=Math.max(1,v+(g*Math.sin(dip)-d)*dt); dip=Math.min(Math.PI/2,dip+g/v*Math.cos(dip)*dt); h-=v*Math.sin(dip)*dt; } return false;
}
/* Is this the moment? Waiting, the air first takes more speed off it than the height it loses is worth. When that turns, it lights. A: the memory of the autopilot. */
function fastNow(b,K,S,A,seen,d){
  if(d<1||S.heat*.25>GROUND_BURNS) return false; /* without its shield it would burn */ if(A.rushAt==null||S.t-A.rushAt>12){ A.rushAt=S.t; A.rush=fastStop(b,K,S); } if(!A.rush) return false;
  const m=groundStops(b,K,Object.assign({},seen,{gear:false}),GROUND_LIT), was=A.room; A.room=m; if(was==null||m<-9e5) return false; if(m>was+1) A.rose=true; return !!A.rose&&m<was&&m<GROUND_STOP*4;
}
/* How steeply it goes in. The usual way is steep, and any light lander takes it. One that would hit the ground, or crush its crew, looks for a flatter way, which gives the air more time. */
const AIR_DIPS=[-2.5,-1.4,-.6,0,.5,1,1.5,2.1,2.8], _airDips=new Map();
function airDip(b,K,far){
  const key=[b,K.dry,K.fuel,K.gear,K.thrust,K.fast?1:0,K.crew?1:0,Math.round(Math.log(far)*25),K.air?JSON.stringify(K.air):''].join(), had=_airDips.get(key); if(had!=null) return had; let best=AIR_DIPS[0], burns=null; for(const d of AIR_DIPS){ const {x,W}=airTry(b,K,far,d); if(x.ok&&!W.S.airFast){ burns=null; best=d; break; } /* the burn costs fuel: only when nothing else will do */ if(x.ok&&burns==null) burns=d; if(x.why==='it does not come down') break; } if(burns!=null) best=burns;
  if(_airDips.size>200) _airDips.clear(); _airDips.set(key,best); return best;
}
/* What the air did, in words. S: how its flight ended. */
function airTold(b,S){
  if(!groundAir(b)||!(S.airTop>50)) return ''; const T=Math.round(shieldHeat(S.airHot)/10)*10; return `The air slows it from ${fI(Math.round(S.airTop/10)*10)} m/s, at ${S.airG<1?S.airG.toFixed(1):Math.round(S.airG)} g at most${T>150?` and ${fI(T)} °C`:', and it stays cool'}. ${S.airHung>1?`It hangs ${groundLasts_(S.airHung)} under its parachute.`:''}${S.airFast?` Its engine brakes it from ${fI(Math.round(S.airFast/10)*10)} m/s, faster than sound.`:''}`.trim();
}
const groundLasts_=s=>s<100?`${Math.round(s)} seconds`:`${Math.round(s/60)} minutes`;
const fastHint=(b,K,x)=>x&&x.grade==='crash'&&groundAir(b)&&!K.fast&&Math.hypot(x.v,x.h)>150?' The air is too thin to slow it in time. Precision Entry would let its engine brake while it is faster than sound.':'';
