/* OV-P4d: craft that stay in orbit have a real orbit, and can be flown. This file is the physics and the hands; orbit-view.js is the screen.
   A craft's `path` is {t, p, v}: where it was and how fast (m, m/s, the Earth's centre, z to the north), at t seconds (days times 86,400, plus state.orbitSec).
   No path means nobody has flown it yet: ocPathOf() gives the orbit its record speaks of, always the same one.
   Its engines have what `rendezvousDv` says, and more when propellant is loaded. The Earth is round here and nothing else pulls. */
const OC_PUSH=2, OC_GENTLE=.1, OC_TURN=8, OC_VE=3050, OC_AIR=100, OC_FAR=120000, OC_BESIDE=500, OC_STILL=.5, OC_DAY=86400; // m/s² of the engine and of the small jets, degrees a second, m/s, km where the air ends the flight, km too far for this map, m and m/s that count as alongside, s
const OC_BANDS={low:350,medium:8000,high:20200,geosynchronous:35786}, OC_DRY={capsule:1.5,pod:.8,tug:2,target:.3}; // km, t
const ocDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], ocCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], ocMix=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], ocLen=a=>Math.sqrt(ocDot(a,a)), ocTimes=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], ocUnit=a=>ocTimes(a,1/(ocLen(a)||1)), ocLess=(a,b)=>ocMix(a,b,-1);
/* Its path round the Earth: u up, f along the ground, n to the left of the way it goes (north, for a craft going east), c the conic. Null when it is leaving. */
function ocWay(s){ const r=ocLen(s.p), u=ocTimes(s.p,1/r), vr=ocDot(s.v,u), h=ocCross(s.p,s.v), n=ocUnit(h), vh=ocLen(h)/r, c=fmConic(r,vr,vh); return c?{r,u,vr,vh,n,f:ocCross(n,u),c}:null; }
/* Where it is dt seconds on. Worked from the place and speed themselves, never from the shape of the orbit: for an almost round one the shape is only good to centimetres, and docking needs better. */
function ocAt(s,dt){
  const r0=ocLen(s.p), a=1/(2/r0-ocDot(s.v,s.v)/FM_MU); if(!dt||!(a>0)||!Number.isFinite(a)) return {p:s.p.slice(),v:s.v.slice()}; const n=Math.sqrt(FM_MU/(a*a*a)), lap=2*Math.PI/n, t=dt-Math.round(dt/lap)*lap, M=n*t, A=1-r0/a, B=ocDot(s.p,s.v)/Math.sqrt(FM_MU*a); let lo=M-2.1, hi=M+2.1, x=M;
  for(let i=0;i<60;i++){ const f=x-A*Math.sin(x)+B*(1-Math.cos(x))-M; if(f>0) hi=x; else lo=x; let y=x-f/(1-A*Math.cos(x)+B*Math.sin(x)); if(!(y>=lo&&y<=hi)) y=(lo+hi)/2; if(Math.abs(y-x)<1e-15) { x=y; break; } x=y; }
  const h=Math.sin(x/2), c=2*h*h, S=Math.sin(x), g=t-(x-S)/n, p=ocMix(ocTimes(s.p,1-a/r0*c),s.v,g), r=ocLen(p); return {p,v:ocMix(ocTimes(s.v,1-a/r*c),s.p,-Math.sqrt(FM_MU*a)/(r*r0)*S)};
}
/* Which way each word points: forward is where it is going, out is away from the Earth, north is square to its orbit. */
function ocFrame(s){ const f=ocUnit(s.v), n=ocUnit(ocCross(s.p,s.v)); return {forward:f,back:ocTimes(f,-1),north:n,south:ocTimes(n,-1),out:ocCross(f,n),in:ocCross(n,f)}; }
/* What an orbit is, in km, seconds, degrees and m/s. */
function ocFigures(s){
  const k=ocWay(s); if(!k) return null; const c=k.c, lap=c.period, spot=nu=>{ let t=c.time(nu); while(t<0) t+=lap; while(t>=lap) t-=lap; return t; }, reach=c.peri<FM_RE+OC_AIR*1000&&k.r>FM_RE+OC_AIR*1000?c.time(c.reach(FM_RE+OC_AIR*1000)):null;
  return {apo:(c.apo-FM_RE)/1000,peri:(c.peri-FM_RE)/1000,toApo:spot(Math.PI),toPeri:spot(0),lap,tilt:Math.acos(Math.max(-1,Math.min(1,k.n[2])))*180/Math.PI,height:(k.r-FM_RE)/1000,speed:ocLen(s.v),climb:k.vr,falls:reach};
}
const ocBand=f=>{ const h=(f.apo+f.peri)/2; return h<2000?'low':h<14000?'medium':h<28000?'high':'geosynchronous'; };

/* --- where things are --- */
const ocNow=()=>absDay()*OC_DAY+(state.orbitSec||0);
const ocHash=id=>{ let h=2166136261; for(const ch of String(id)) h=Math.imul(h^ch.charCodeAt(0),16777619); return (h>>>0)/4294967296; };
/* An orbit from its size and its place: r, vr and vh where it is, tilt, where its plane crosses the equator, and how far past that it is (degrees). */
function ocPlaced(r,vr,vh,tilt,node,past){ const d=Math.PI/180, i=tilt*d, N=node*d, a=past*d, X=[Math.cos(N),Math.sin(N),0], Y=[-Math.sin(N)*Math.cos(i),Math.cos(N)*Math.cos(i),Math.sin(i)], u=ocMix(ocTimes(X,Math.cos(a)),Y,Math.sin(a)), f=ocMix(ocTimes(Y,Math.cos(a)),X,-Math.sin(a)); return {p:ocTimes(u,r),v:ocMix(ocTimes(u,vr),f,vh)}; }
/* The orbit a record speaks of. The company launches into one plane, so its own craft can meet; a customer's satellite has a plane of its own. */
function ocPathOf(a){
  if(a.path) return a.path; const h=ocHash(a.id), high=(OC_BANDS[a.orbit.band]||350)*1000+(a.orbit.band==='low'?(h-.5)*60000:0), r=FM_RE+high; return Object.assign({t:0},ocPlaced(r,0,Math.sqrt(FM_MU/r),a.orbit.inclination,a.kind==='satellite'?ocHash(a.id+'n')*360:0,h*360));
}
/* Something else in orbit by its id: a craft, or 'site:' and a station. */
function ocThing(id){ if(String(id).startsWith('site:')){ const f=facilityById(id.slice(5)); return f&&facilityBuilt(f.id)?{id,name:f.name,kind:'station',path:Object.assign({t:0},ocPlaced(FM_RE+400000,0,Math.sqrt(FM_MU/(FM_RE+400000)),28.5,0,200))}:null; } const a=orbitAssetById(id); return a?{id,name:a.name,kind:a.kind,path:ocPathOf(a),asset:a}:null; }
const ocThingAt=(x,t)=>ocAt(x.path,t-x.path.t);
const ocThings=me=>orbitAssetList().filter(a=>a.id!==me&&a.bodyId==='earth').map(a=>a.id).concat(FACILITY_DEFS.filter(f=>f.body==='earth'&&facilityBuilt(f.id)).map(f=>'site:'+f.id)).map(ocThing).filter(Boolean);
/* The orbit a launch really ended in, for a craft it leaves there. */
function ocFromLaunch(m,ctx,id){ try{ const ph=handPhysics(ctx)||handPhysicsFor(ctx), P=cape3dTrajectoryPlan(ph,{isOrbital:true,reqDv:m.reqDv||0}), o=P&&P.orbit; if(!o||!fmConic(o.r,o.vr,o.vh)||fmConic(o.r,o.vr,o.vh).peri<FM_RE+OC_AIR*1000) return null; return Object.assign({t:ocNow()},ocPlaced(o.r,o.vr,o.vh,m.orbitDeployment&&m.orbitDeployment.orbit.inclination||28.5,0,ocHash(id)*360)); }catch(e){ return null; } }
/* Two craft that are joined, or side by side, go the same way. */
function ocTogether(a,b){ if(!b.path) b.path=plainRecord(ocPathOf(b)); a.path=plainRecord(b.path); a.orbit=Object.assign({},b.orbit); }

/* A craft whose orbit dips into the air comes down, whether anyone is watching or not. What it is joined to comes with it. */
function ocFall(a){ const b=a.dockedTo; if(b) undockOrbitAssets(a.id); const r=returnOrbitAsset(a.id); if(b) returnOrbitAsset(b); return r; }
function ocDay(){ const now=ocNow(); for(const a of orbitAssetList().slice()){ if(!a.path||a.bodyId!=='earth'||a.status==='reserved'||!orbitAssetById(a.id)||(_orb&&_orb.id===a.id)) continue; const F=ocFigures(a.path); if(F&&F.falls!=null&&now>=a.path.t+F.falls){ log('note',`${a.name}: its orbit dipped into the air, and it came down.`); ocFall(a); } } }

/* --- the tanks --- */
const ocDry=a=>OC_DRY[a.kind]||1, ocFuelDv=a=>OC_VE*Math.log(1+Math.max(0,a.resources.fuel)/ocDry(a)), ocLeft=a=>a?Math.max(0,a.resources.rendezvousDv)+ocFuelDv(a):0;
function ocSpend(a,dv){ const R=a.resources, own=Math.min(dv,Math.max(0,R.rendezvousDv)); R.rendezvousDv-=own; const more=dv-own; if(more>0) R.fuel=Math.max(0,ocDry(a)*(Math.exp((ocFuelDv(a)-more)/OC_VE)-1)); }
/* What it takes to go from one height to another and turn the plane, the cheapest way: half an ellipse, turning while slow. */
function ocMoveCost(kmA,kmB,turn){ const a=FM_RE+Math.min(kmA,kmB)*1000, b=FM_RE+Math.max(kmA,kmB)*1000, v=r=>Math.sqrt(FM_MU/r), e=(r,o)=>Math.sqrt(2*FM_MU*o/(r*(r+o))), hi=e(b,a), T=Math.cos(turn*Math.PI/180); return Math.abs(e(a,b)-v(a))+Math.sqrt(Math.max(0,hi*hi+v(b)*v(b)-2*hi*v(b)*T)); }

/* --- working out burns. A burn is {in, dv}: seconds from now, and the change of velocity --- */
/* To make the highest and lowest point these heights (km). {burns:[{in, push}], cost}: push along the way it is going. */
function ocShape(s,apoKm,periKm){
  const k=ocWay(s), F=ocFigures(s); if(!k) return null; const RA=FM_RE+Math.max(apoKm,periKm)*1000, RP=FM_RE+Math.min(apoKm,periKm)*1000, at=(r,o)=>Math.sqrt(2*FM_MU*o/(r*(r+o))), rA=k.c.apo, rP=k.c.peri;
  const go=(r1,old,opp,last,wait)=>{ const v1=at(r1,opp), a=v1-at(r1,old), b=at(opp,last)-at(opp,r1), half=Math.PI*Math.sqrt(Math.pow((r1+opp)/2,3)/FM_MU), burns=[]; if(Math.abs(a)>.02) burns.push({in:wait,push:a}); if(Math.abs(b)>.02) burns.push({in:wait+half,push:b}); return {burns,cost:Math.abs(a)+Math.abs(b)}; };
  const x=go(rP,rA,RA,RP,F.toPeri), y=go(rA,rP,RP,RA,F.toApo); return Math.abs(x.cost-y.cost)<Math.max(.5,x.cost*.01)?(x.burns.length&&(!y.burns.length||x.burns[0].in<=y.burns[0].in)?x:y):x.cost<y.cost?x:y;
}
/* To turn its plane into another: {in, dv, angle}. Where the two planes cross, the slower crossing if it saves anything. */
function ocPlane(s,n2){
  const k=ocWay(s); if(!k) return null; const x=ocCross(k.n,n2), sin=ocLen(x), angle=Math.atan2(sin,ocDot(k.n,n2)); if(sin<1e-7) return {in:0,dv:[0,0,0],angle:0,cost:0}; const X=ocTimes(x,1/sin), all=[1,-1].map(sg=>{ const U=ocTimes(X,sg); let nu=k.c.nu0+Math.atan2(ocDot(U,k.f),ocDot(U,k.u)); let t=k.c.time(nu); while(t<1) t+=k.c.period; const q=ocAt(s,t), v=q.v, a=angle*sg, C=Math.cos(a), S=Math.sin(a), turned=ocMix(ocMix(ocTimes(v,C),ocCross(U,v),S),U,ocDot(U,v)*(1-C)); const dv=ocLess(turned,v); return {in:t,dv,angle,cost:ocLen(dv)}; });
  return all[0].cost<all[1].cost*.97||(all[0].cost<all[1].cost*1.03&&all[0].in<all[1].in)?all[0]:all[1];
}
/* The free path from p1 to p2 in t seconds, going round the way n says, in less than one lap: {v1, v2}, or null. */
function ocLambert(p1,p2,t,n){
  const r1=ocLen(p1), r2=ocLen(p2), x=ocCross(p1,p2), cos=Math.max(-1,Math.min(1,ocDot(p1,p2)/(r1*r2))), long=ocDot(x,n)<0, A=(long?-1:1)*Math.sqrt(r1*r2*(1+cos)); if(Math.abs(A)<r1*1e-5||1-cos<1e-13) return null; const want=Math.sqrt(FM_MU)*t;
  const CS=z=>{ if(z>1e-4){ const q=Math.sqrt(z); return [(1-Math.cos(q))/z,(q-Math.sin(q))/(q*z)]; } if(z<-1e-4){ const q=Math.sqrt(-z); return [(Math.cosh(q)-1)/-z,(Math.sinh(q)-q)/(q*-z)]; } return [.5-z/24,1/6-z/120]; };
  const Y=z=>{ const [C,S]=CS(z); return r1+r2+A*(z*S-1)/Math.sqrt(C); }, T=z=>{ const [C,S]=CS(z), y=r1+r2+A*(z*S-1)/Math.sqrt(C); return y<0?-1:Math.pow(y/C,1.5)*S+A*Math.sqrt(y)-want; };
  let lo=-40, hi=4*Math.PI*Math.PI-1e-6; if(T(hi)<0) return null; let flo=T(lo); if(flo>0) return null; for(let i=0;i<70&&hi-lo>1e-13;i++){ const z=(lo+hi)/2, f=T(z); if(f>0) hi=z; else lo=z; if(Math.abs(f)<want*1e-13) break; }
  const y=Y((lo+hi)/2); if(!(y>0)) return null; const f=1-y/r1, g=A*Math.sqrt(y/FM_MU), gd=1-y/r2; return {v1:ocTimes(ocLess(p2,ocTimes(p1,f)),1/g),v2:ocTimes(ocLess(ocTimes(p2,gd),p1),1/g)};
}
/* The nearest it comes to another craft while neither burns: {km, in, speed}. */
function ocNear(s,b,span){
  const gap=t=>ocLen(ocLess(ocAt(s,t).p,ocAt(b,t).p)), N=240; let best=0, d=gap(0); for(let i=1;i<=N;i++){ const t=span*i/N, x=gap(t); if(x<d){ d=x; best=t; } } let lo=Math.max(0,best-span/N), hi=Math.min(span,best+span/N); for(let i=0;i<40;i++){ const a=lo+(hi-lo)*.382, c=lo+(hi-lo)*.618; if(gap(a)<gap(c)) hi=c; else lo=a; } const t=(lo+hi)/2, x=ocAt(s,t), y=ocAt(b,t); return {km:ocLen(ocLess(x.p,y.p))/1000,in:t,speed:ocLen(ocLess(x.v,y.v))};
}
/* Ways to meet another craft: {soon, cheap}, each {first, leave, arrive, cost}. first: a burn now that sets the timing, along the way it is going; leave and arrive: seconds from now.
   It tries many moments to leave and many lengths of trip, and keeps none that dips into the air. */
function ocMeet(s,b,most){
  const me=ocFigures(s), it=ocFigures(b), lap=me.lap, days=2.2*OC_DAY, floor=FM_RE+Math.min(OC_AIR+40,me.peri-5,it.peri-5)*1000, n=ocWay(s).n, F=ocFrame(s).forward, all=[];
  const start=first=>first?{p:s.p,v:ocMix(s.v,F,first)}:s, judge=(first,leave,trip)=>{ const q=start(first), a=ocAt(q,leave), e=ocAt(b,leave+trip), L=ocLambert(a.p,e.p,trip,n); if(!L) return null; const w=fmConicPeri(a.p,L.v1,trip); if(w<floor) return null; return {first,leave,arrive:leave+trip,cost:Math.abs(first)+ocLen(ocLess(L.v1,a.v))+ocLen(ocLess(e.v,L.v2))}; };
  const trips=[.36,.45,.52,.62,.8].map(k=>k*(lap+it.lap)/2); for(const first of [0,12,-12,35,-35,80,-80]){ if(Math.abs(first)*2>most) continue; const w=ocFigures(start(first)); if(!w||w.peri*1000+FM_RE<floor) continue; const step=lap/8; for(let t=first?w.lap*.5:0;t<days;t+=step) for(const k of trips){ const x=judge(first,t,k); if(x&&x.cost<=most) all.push(x); } }
  if(!all.length) return null; const refine=x=>{ let d=lap/16, e=lap/16; for(let i=0;i<26;i++){ let better=null; for(const [a,c] of [[d,0],[-d,0],[0,e],[0,-e],[d,-d],[-d,d]]){ const l=x.leave+a, t=x.arrive-x.leave+c; if(l<0||t<lap*.2||t>lap*.93) continue; const y=judge(x.first,l,t); if(y&&y.cost<(better||x).cost-.01) better=y; } if(better) x=better; else { d/=2; e/=2; } } return x; };
  const cheap=refine(all.reduce((a,c)=>c.cost<a.cost?c:a)), fair=Math.min(most,Math.max(cheap.cost*2.5,cheap.cost+40,most*.4)), soon=refine(all.filter(x=>x.cost<=fair).reduce((a,c)=>c.arrive<a.arrive?c:a)); return {cheap,soon:soon.arrive<cheap.arrive-lap*.5?soon:null};
}
/* The lowest it gets on the way, in m from the Earth's centre: only if the lowest point is passed during the trip. */
function fmConicPeri(p,v,trip){ const s={p,v}, k=ocWay(s); if(!k) return 0; let t=k.c.time(0); while(t<0) t+=k.c.period; return t<=trip?k.c.peri:Math.min(k.r,ocLen(ocAt(s,trip).p)); }

/* --- flying --- */
let _orb=null; // the craft on the screen: {id, s, t, point, nose, burn, gentle, speed, plan, target, watch, say}
const ORB_SPEEDS=[1,10,100,1000,10000];
const orbCraft=()=>_orb&&orbitAssetById(_orb.id);
const orbCanFly=a=>!!a&&a.kind!=='satellite'&&a.status==='free'&&a.bodyId==='earth';
function orbStart(id){ const a=orbitAssetById(id); if(!a||a.bodyId!=='earth') return null; const t=ocNow(), path=ocPathOf(a); _orb={id,s:ocAt(path,t-path.t),t,point:'forward',nose:null,burn:false,gentle:false,speed:0,plan:null,target:null,watch:!orbCanFly(a),spent:0,say:''}; _orb.nose=ocFrame(_orb.s).forward; return _orb; }
/* Write down where it is. */
function orbKeep(){ const O=_orb, a=orbCraft(); if(!O||!a) return false; state.orbitSec=Math.max(0,Math.min(OC_DAY-1,O.t-absDay()*OC_DAY)); if(!O.moved) return true; const F=ocFigures(O.s); a.path={t:O.t,p:O.s.p.slice(),v:O.s.v.slice()}; if(F) a.orbit={band:ocBand(F),inclination:Math.round(F.tilt*100)/100}; a.resources.rendezvousDv=round2(a.resources.rendezvousDv); if(a.dockedTo){ const b=orbitAssetById(a.dockedTo); if(b) ocTogether(b,a); } return true; }
/* One push: half the time free, then the change of speed, then the other half. */
function orbPush(O,dir,sec,push){ const a=orbCraft(), dv=Math.min(push*sec,ocLeft(a)); if(!(dv>0)){ O.burn=false; return 0; } const x=ocAt(O.s,sec/2), was=O.s; x.v=ocMix(x.v,dir,dv); const F=ocFigures(x); if(!F||F.apo>OC_FAR){ O.burn=false; O.say='Any faster and it leaves the Earth.'; O.s=ocAt(was,sec); return 0; } O.s=ocAt(x,sec/2); ocSpend(a,dv); O.spent+=dv; O.moved=true; return dv; }
/* Turn the nose toward a direction. True when it is there. */
function orbTurn(O,to,sec){ const c=Math.max(-1,Math.min(1,ocDot(O.nose,to))), left=Math.acos(c), k=OC_TURN*Math.PI/180*sec; if(left<=k+1e-3){ O.nose=to.slice(); return true; } let side=ocLess(to,ocTimes(O.nose,c)); if(ocLen(side)<1e-6) side=ocFrame(O.s).out; side=ocUnit(side); O.nose=ocUnit(ocMix(ocTimes(O.nose,Math.cos(k)),side,Math.sin(k))); return false; }

/* --- the autopilot: a list of jobs. Each says how long until it needs the engine, and what change of speed it still wants --- */
const orbWord=j=>({shape:'Changing the orbit',plane:'Turning the plane',first:'Setting the timing',leave:'Leaving for the meeting',arrive:'Matching its speed',close:'Closing in'})[j.kind];
function orbPlanShape(apo,peri){ const O=_orb, p=O&&ocShape(O.s,apo,peri); if(!p||!p.burns.length) return null; return {jobs:[{kind:'shape',apo,peri,tries:0}],cost:p.cost,when:p.burns[0].in,shape:p}; }
function orbPlanPlane(){ const O=_orb, b=O&&O.target&&ocThing(O.target); if(!b) return null; const p=ocPlane(O.s,ocWay(ocThingAt(b,O.t)).n); return p.cost<.05?null:{jobs:[{kind:'plane',id:b.id,t:O.t+p.in,dv:p.dv}],cost:p.cost,when:p.in}; }
function orbPlanMeet(x){ const O=_orb; if(!O||!O.target||!x) return null; const t=O.t, jobs=[]; if(x.first) jobs.push({kind:'first',t,dv:ocTimes(ocFrame(O.s).forward,x.first)}); jobs.push({kind:'leave',id:O.target,t:t+x.leave,to:t+x.arrive},{kind:'arrive',id:O.target,t:t+x.arrive},{kind:'close',id:O.target,tries:0}); return {jobs,cost:x.cost,when:x.first?0:x.leave,arrive:x.arrive}; }
const orbBehind=(q,m)=>ocMix(q.p,ocUnit(q.v),-m);
/* What the job at hand wants now: {wait: seconds until its burn is due, go: the change of speed}, or null when it is done. */
function orbWants(O,j){
  const at=(t,dv)=>({wait:t-ocLen(dv)/OC_PUSH/2-O.t,go:dv});
  if(j.kind==='shape'){ if(j.dv) return at(j.t,j.dv); const F=ocFigures(O.s), hi=Math.max(j.apo,j.peri), lo=Math.min(j.apo,j.peri); if(Math.abs(F.apo-hi)<.6&&Math.abs(F.peri-lo)<.6||j.tries++>5) return null; const p=ocShape(O.s,hi,lo), b=p&&p.burns.find(x=>Math.abs(x.push)>.05); if(!b) return null; j.t=O.t+b.in; j.dv=ocTimes(ocUnit(ocAt(O.s,b.in).v),b.push); return at(j.t,j.dv); }
  if(j.kind==='plane'||j.kind==='first') return j.did?null:at(j.t,j.dv);
  const b=ocThing(j.id); if(!b) return null;
  if(j.kind==='leave'){ if(j.did) return null; const wait=j.t-O.t, a=ocAt(O.s,Math.max(0,wait)), e=ocThingAt(b,j.to), L=ocLambert(a.p,orbBehind(e,200),j.to-Math.max(O.t,j.t),ocWay(O.s).n); if(!L) return null; const go=ocLess(L.v1,a.v); return {wait:j.lit?0:wait-ocLen(go)/OC_PUSH/2,go,live:true}; }
  const now=ocThingAt(b,O.t), gap=ocLen(ocLess(now.p,O.s.p));
  if(j.kind==='arrive'){ if(j.did) return null; const wait=Math.max(0,j.t-O.t), go=ocLess(ocThingAt(b,O.t+wait).v,ocAt(O.s,wait).v); return {wait:j.lit?0:wait-ocLen(go)/OC_PUSH/2,go,live:true}; }
  if(j.kind==='close'){ const rel=ocLess(now.v,O.s.v); if(!j.to){ if(gap<OC_BESIDE*.6&&ocLen(rel)<OC_STILL*.5||j.tries++>8) return null; if(gap<OC_BESIDE*.6) j.to=O.t; else { j.to=O.t+Math.max(420,Math.min(2400,gap/4)); j.leg=1; } } if(j.leg===1){ const L=ocLambert(O.s.p,orbBehind(ocThingAt(b,j.to),120),j.to-O.t,ocWay(O.s).n); if(!L){ j.to=0; return {wait:1,go:[0,0,0]}; } return {wait:0,go:ocLess(L.v1,O.s.v),live:true}; } return {wait:j.lit?0:Math.max(0,j.to-O.t-ocLen(rel)/OC_PUSH/2),go:rel,live:true}; }
  return null;
}
/* That burn is over. */
function orbBurned(O,j){ if(j.kind==='shape') j.dv=null; else if(j.kind==='close'){ if(j.leg===1) j.leg=2; else { j.to=0; j.leg=0; } } else j.did=true; j.lit=false; }
/* Fly `sec` seconds. By hand the engine pushes where the nose points; the autopilot turns first, and goes gently for the last of it. */
function orbFly(sec){
  const O=_orb; if(!O) return; if(O.dock) return orbDockFly(sec); /* OV-P4d-2 */ let left=sec, n=0;
  while(left>1e-9&&n++<4000){
    const j=O.plan&&O.plan.jobs[0];
    if(j){
      const w=orbWants(O,j); if(!w){ O.plan.jobs.shift(); if(!O.plan.jobs.length){ O.plan=null; O.speed=0; const b=j.kind==='close'&&orbStands(); O.say=b?(b.beside?`Alongside ${b.b.name}.`:`Close to ${b.b.name}, but not alongside.`):'Done.'; orbKeep(); } continue; }
      const need=ocLen(w.go), lead=180/OC_TURN+4; if(w.wait<1e-3) w.wait=0; /* a wait shorter than the clock can count would never end */ if(need<.004){ if(w.wait>0){ const h=Math.min(left,w.wait); O.s=ocAt(O.s,h); O.t+=h; left-=h; } else orbBurned(O,j); O.burn=false; continue; }
      if(w.wait>lead+1e-3){ const h=Math.min(left,w.wait-lead); O.s=ocAt(O.s,h); O.t+=h; left-=h; O.burn=false; orbTurn(O,ocFrame(O.s).forward,h); continue; }
      const dir=ocUnit(w.go), h=Math.min(left,.5), there=orbTurn(O,dir,h); if(w.wait>0||!there&&need>.5){ const g=w.wait>0?Math.min(h,w.wait):h; O.s=ocAt(O.s,g); O.t+=g; left-=g; O.burn=false; continue; }
      if(ocLeft(orbCraft())<.01){ O.plan=null; O.burn=false; O.speed=0; O.say='The tanks are empty.'; orbKeep(); continue; }
      j.lit=true; const g=Math.min(h,need/OC_PUSH), got=orbPush(O,dir,g,OC_PUSH); O.t+=g; left-=g; O.burn=true; if(!got){ O.plan=null; O.speed=0; O.burn=false; orbKeep(); continue; } if(!w.live) j.dv=ocLess(w.go,ocTimes(dir,got)); if(!w.live&&ocLen(j.dv)<.004||need<=got+.003){ orbBurned(O,j); O.burn=false; orbKeep(); } continue;
    }
    const to=O.point==='target'&&O.target&&ocThing(O.target)?ocUnit(ocLess(ocThingAt(ocThing(O.target),O.t).p,O.s.p)):ocFrame(O.s)[O.point]||O.nose, h=O.burn?Math.min(left,.25):Math.min(left,60); orbTurn(O,to,h);
    if(O.burn){ if(!orbPush(O,O.nose,h,O.gentle?OC_GENTLE:OC_PUSH)&&ocLeft(orbCraft())<.01) O.say='The tanks are empty.'; } else O.s=ocAt(O.s,h); O.t+=h; left-=h;
    if(ocLen(O.s.p)<FM_RE+OC_AIR*1000) { O.down=true; O.burn=false; return; }
  }
  if(ocLen(O.s.p)<FM_RE+OC_AIR*1000){ O.down=true; O.burn=false; }
}
/* How it stands to the craft it is after: {b, gap (m), speed, near, tilt, beside}. */
function orbStands(){ const O=_orb, b=O&&O.target&&ocThing(O.target); if(!b) return null; const q=O.dock?O.dock.q:ocThingAt(b,O.t), gap=ocLen(ocLess(q.p,O.s.p)), speed=ocLen(ocLess(q.v,O.s.v)); return {b,q,gap,speed,tilt:Math.acos(Math.max(-1,Math.min(1,ocDot(ocWay(O.s).n,ocWay(q).n))))*180/Math.PI,beside:gap<OC_BESIDE&&speed<OC_STILL}; }
/* Join up with the craft alongside. It flew there itself, so the usual charge for a rendezvous is not made. */
let _orbBeside=false;
/* What going to meet it costs from the menu: the usual charge, and the real price of the move once their orbits differ. */
function orbitAttemptDv(a,b){ if(_orbBeside) return 0; if(!a.path&&!b.path||a.bodyId!=='earth') return ORBIT_RENDEZVOUS_ATTEMPT_DV; const x=ocFigures(ocPathOf(a)), y=ocFigures(ocPathOf(b)), tilt=Math.acos(Math.max(-1,Math.min(1,ocDot(ocWay(ocPathOf(a)).n,ocWay(ocPathOf(b)).n))))*180/Math.PI; if(!x||!y) return ORBIT_RENDEZVOUS_ATTEMPT_DV; const more=ocMoveCost((x.apo+x.peri)/2,(y.apo+y.peri)/2,tilt); return more<40?ORBIT_RENDEZVOUS_ATTEMPT_DV:round2(ORBIT_RENDEZVOUS_ATTEMPT_DV+more); }
function orbDock(){
  const O=_orb, w=orbStands(); if(!O||!w||!w.beside||!w.b.asset||O.watch) return {ok:false,why:'Come alongside first.'}; orbKeep(); let r; _orbBeside=true; try{ const c=canPlanOrbitDocking(O.id,w.b.id); r=c.ok?planOrbitDockingOperation(O.id,w.b.id):c; if(r.ok){ const id=r.operation.id; r=hardDockOrbitOperation(id); if(!r.ok) cancelOrbitOperation(id); } } finally{ _orbBeside=false; }
  if(r.ok){ const a=orbCraft(); O.watch=!orbCanFly(a); O.plan=null; O.burn=false; O.s=ocAt(a.path,O.t-a.path.t); O.say=`Docked with ${w.b.name}.`; O.target=null; } else O.say=r.why||'It could not dock.'; return r;
}
function orbUndock(){ const O=_orb, r=O&&undockOrbitAssets(O.id); if(r&&r.ok){ O.watch=!orbCanFly(orbCraft()); O.target=r.target.id===O.id?r.actor.id:r.target.id; const back=ocMix(O.s.p,ocUnit(O.s.v),-60); O.s={p:back,v:O.s.v.slice()}; O.moved=true; O.say='Undocked.'; orbKeep(); } else if(O) O.say=r&&r.why||''; return r; }
