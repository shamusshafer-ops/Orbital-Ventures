/* ---------- OV-X8a: what else can happen there ----------
   Until now a craft went into orbit round a world, or past it and home. Here is the rest: `past` (by it and on, for good), `hit` (straight into it) and `sling` (by one world to be thrown on to another).
   P.what may also hold: low, far: the lowest and highest place of the orbit it wants, m from the middle; pass: how near it is to pass, m from the middle; fly: days on the way to the Moon; hit; next: for a sling, what it is to do at the second world, as a P.what of its own.
   A sling is flown as two trips: P.to is the world it swings past until that is done (wayOn), and then the next one. No random numbers. */
Object.assign(OWN_WAYS,{past:{name:'Past the Moon and on',stay:false,home:false,legs:1},hit:{name:'Straight into the Moon',stay:false,home:false,legs:1},sling:{name:'Swing past',stay:false,home:false,legs:2}}); Object.assign(OWN_FAR_KIND,{past:'oneway',hit:'oneway',sling:'oneway'});
Object.assign(MOON_SAYS,{hit:{name:'It hits the ground',log:n=>`${n} is about to hit the ground.`}});
const WAY_DEEP=.4, WAY_AFTER=1200*OC_DAY, WAY_BURN=1800, WAY_SWING={mercury:2.64e6,saturn:1.5e8,uranus:2.75e7,neptune:2.65e7}, wayNear=to=>TRIP_TO[to].near||WAY_SWING[to]||null; // how near the middle an impact is aimed, as a share of the radius; how much of the path after a pass is drawn; m/s: a swing that needs a harder burn than this is no swing; how near a swing may pass where trips.js does not say, for Saturn outside its rings
const wayAim=(w,to)=>w.hit?farBall(to)*WAY_DEEP:w.pass||wayNear(to)||TRIP_TO[to].r;
/* The end of a way in x ({in, near}): past and on, or into the ground. {legs, ev, home, open} */
function wayEnds(w,x,to){
  const o=moonShape(x.in); if(w.hit){ const t=x.in.t+o.since(farBall(to),-1)-o.now; return o.near<farBall(to)&&Number.isFinite(t)?{legs:[],ev:[{k:'hit',t,dv:null}],home:t}:null; }
  const F=farFly(x.in,x.near+WAY_AFTER,to); return {legs:F.legs.slice(1),ev:[{k:'pass',t:x.near,dv:null}],home:x.near+OWN_STAYS,open:true};
}
/* The rest of a trip that ends that way, from anywhere on the way there: as farRest. */
function wayRest(w,did,s,P){
  const to=w.to, mars=to==='mars', pack=(L,E)=>E&&{legs:L.legs.concat(E.legs),ev:L.ev.concat(E.ev),home:E.home,open:E.open,cost:moonNeed(L.ev)}; if(did.pass) return {legs:farFly(s,s.t+WAY_AFTER,to).legs.slice(1),ev:[],home:s.t+OWN_STAYS,open:true,cost:0};
  const at=P.at||(P.day+w.trip.out)*OC_DAY, here=s.b===to, R=wayAim(w,to), o=moonShape(s); if(here&&o.now>=0) return w.hit?null:pack({legs:[],ev:[]},{legs:farFly(s,s.t+WAY_AFTER,to).legs.slice(1),ev:[],home:s.t+OWN_STAYS,open:true}); const N=farComes(s,to,to,at+200*OC_DAY); if(N&&(w.hit?N.low<farBall(to)*.9:Math.abs(N.low-R)<R*(w.pass?.1:.3)&&N.low>wayFloor(to)+2e4)) return pack(N,wayEnds(w,N,to));
  const days=(N?[N.near]:[]).concat([0,-8,8,20,40].map(d=>at+d*OC_DAY).filter(t=>t>s.t+3*OC_DAY)), x=here?farNudge(s,R):mars?farFixes(s,to,to,days,R,farEast(MARS_POLE)):deepFixes(s,to,days,R,deepSide(w)); return x&&pack(x,wayEnds(w,x,to));
}
/* The same at the Moon. */
const wayMoonLow=w=>w.hit?MOON_R*(WAY_DEEP-1):w.pass?w.pass-MOON_R:9e5;
function wayMoonEnds(w,in_){ const o=moonShape(in_), near=in_.t-o.now; if(w.hit){ const t=in_.t+o.since(MOON_R,-1)-o.now; return o.near<MOON_R&&Number.isFinite(t)?{legs:[],ev:[{k:'hit',t,dv:null}],home:t}:null; } return {legs:moonFly(in_,near+40*OC_DAY).legs.slice(1),ev:[{k:'pass',t:near,dv:null}],home:near+OWN_STAYS,open:true}; }
function wayMoonRest(w,did,s){
  const pack=(L,E)=>E&&{legs:L.legs.concat(E.legs),ev:L.ev.concat(E.ev),home:E.home,open:E.open,cost:moonNeed(L.ev)}, none={legs:[],ev:[]}, on=()=>({legs:moonFly(s,s.t+40*OC_DAY).legs.slice(1),ev:[],home:s.t+OWN_STAYS,open:true}); if(did.pass) return pack(none,on()); const low=wayMoonLow(w);
  if(s.b==='moon'){ const o=moonShape(s); if(o.now>=0) return w.hit?null:pack(none,on()); if(w.hit?o.near<MOON_R*.9:o.near>MOON_R+5e4) return pack(none,wayMoonEnds(w,s)); const x=moonTo(moonOn(s,s.t+Math.min(600,-o.now/3)),MOON_R+low); return x&&pack({legs:[x.s],ev:[{k:'fix',t:x.s.t,dv:x.cost}]},wayMoonEnds(w,x.s)); }
  const F=moonFly(s,s.t+6*OC_DAY), i=F.legs.findIndex(l=>l.b==='moon'); if(i>0){ const h=moonShape(F.legs[i]).near; if(w.hit?h<MOON_R*.9:Math.abs(h-MOON_R-low)<2e5+low*.1) return pack({legs:F.legs.slice(1,i+1),ev:[]},wayMoonEnds(w,F.legs[i])); } const f=moonFixes(s,[low],1800)[0]; return f?pack(f,wayMoonEnds(w,f.in)):null;
}

/* --- slingshots --- */
/* The path from place `s`, low beside the first world, on to the second about second tb: {legs, ev, home, open, at, cost: of the burn at s, out: its way far out} */
function slingOn(w,s,tb){
  const N=w.next, b=N.to, hit=!N.stay, W=TRIP_TO[b], R=hit?wayAim(N,b):N.air&&N.skim?N.skim.R||skimR(N,b,SKIM_FAST[b]):N.air&&DEEP_AT[b]&&DEEP_AT[b].skim||(N.air&&b==='mars'?MARS_AIR:N.low||W.r), side=b==='mars'?farEast(MARS_POLE):deepSide(N), near=ocLen(s.p)<FAR_PULL[s.b], free=s.b==='sun'; let H=null, ta=tb;
  for(let i=0;i<5;i++){ H=farHit(s,b,ta,R,side,free?sunGuess(s,b,ta):near?deepGuess(s,b,ta):null); if(!H) return null; const late=H.near-tb; if(Math.abs(late)<7200) break; ta-=late; } if(Math.abs(H.low-R)>Math.max(2e4,R*.01)) return null;
  const E=hit?wayEnds(N,H,b):(y=>y&&({legs:y.legs,ev:y.ev,home:y.t+OWN_STAYS,open:true}))(b==='mars'?slingMars(N,moonOn(H.in,H.near)):deepIn(N,moonOn(H.in,H.near),null)); return E&&{legs:[H.go,H.mid,H.in].filter(Boolean).concat(E.legs),ev:E.ev,home:E.home,open:E.open,at:H.near,cost:H.cost,go:H.go};
}
/* Into orbit round Mars, as marsPlan does it for a ship that stays. */
function slingMars(w,a){ const low=w.low||MARS_LOW, k=marsLap(low,w.far||2*TRIP_A_MARS-MARS_LOW), y=w.air&&w.skim?(o=>o&&{orb:o})(skimStop(w,a,w.far||2*TRIP_A_MARS-MARS_LOW)):marsRound(a,k,ocLen(a.p)); if(!y) return null; if(!w.air) return {legs:[y.orb],ev:[{k:'stop',t:a.t,dv:y.cost}],orb:y.orb,t:a.t}; const q=moonShape(y.orb), top=moonOn(Object.assign({},y.orb,{turn:null}),y.orb.skim?y.orb.t+q.lap/2-q.now:a.t+q.lap/2), v=ocTimes(ocUnit(top.v),Math.sqrt(MARS_MU*(2/ocLen(top.p)-2/(ocLen(top.p)+low)))), orb={t:top.t,b:'mars',p:top.p,v}; return {legs:[y.orb,orb],ev:[...(y.orb.skim?skimEv(y.orb):[{k:'stop',t:a.t,dv:null}]),{k:'lift',t:top.t,dv:ocLen(ocLess(v,top.v))}],orb,t:top.t}; }
const marsLap=(low,far)=>2*Math.PI*Math.sqrt(Math.pow((low+far)/2,3)/MARS_MU)/MARS_SOL; // in Martian days
/* Past world w.to, thrown on: the cheapest way through. `hitAt(R, side)`: a way in that passes at R; I: how it comes in, far out. */
function slingThrough(w,hitAt,I,ta,tb){
  const to=w.to, b=w.next.to, L=farLambert(to,ta,b,tb), near=wayNear(to), mu=TRIP_TO[to].gm; if(!L||!I) return null; let A=I, C=L.out, best=null, was=Infinity; for(let i=0;i<9;i++){ const R=w.pass||farSwing(A,C,mu,near,FAR_PULL[to]*.6), n=ocCross(A,C), H=hitAt(R,()=>n); if(!H) break; const x=slingOn(w,moonOn(H.in,H.near),tb); if(!x) break; const all=H.cost+x.cost; if(!best||all<best.all) best={H,x,all}; if(x.cost<15||x.cost>was-1&&i>2) break; was=x.cost; A=ocTimes(H.S,H.fast); C=farGone(moonShape(x.go)); } return best;
}
function slingPack(B,L,ev){ return {legs:L.concat(B.x.legs),ev:ev.concat({k:'pass',t:B.H.near,dv:B.x.cost},B.x.ev),home:B.x.home,open:B.x.open,at:B.x.at,cost:B.all}; }
/* The whole of it from an orbit of the Earth: as deepPlan. T.out: days to the first world, T.on: days from there to the second. */
function slingPlan(what,park,day,soon){
  const T=what.trip, to=what.to, start={t:park.t,b:'earth',p:park.p,v:park.v}, from=park.t+(soon||5400); let best=null; for(const d of [0,-10,10]){ const ta=from+(T.out+d)*OC_DAY, tb=from+(T.out+T.on)*OC_DAY, L=farLambert('earth',from,to,ta); if(!L) continue; const g=moonOn(start,what.goAt||farWhen(start,from,L.out)), B=slingThrough(what,(R,side)=>deepHit(g,to,ta,R,side),L.in,ta,tb); if(B&&(!best||B.all<best.all)) best=B; if(best&&best.x.cost<150) break; }
  if(!best) return null; const {H}=best, P=slingPack(best,[start,H.go,H.mid,H.in],[{k:'go',t:H.go.t,dv:H.cost}]); for(const e of P.ev) if(e.dv!=null) e.dv=Math.round(e.dv); return {legs:P.legs,ev:P.ev,home:P.home,low:H.low-farBall(to),to,ends:P.at,open:P.open};
}
/* What is still to come before the swing is done. */
function slingRest(w,did,s,P){
  const to=w.to, at=(P.ev.find(e=>e.k==='pass')||{}).t||P.swing||(P.day+w.trip.out)*OC_DAY, tb=P.at||(P.day+w.trip.out+w.trip.on)*OC_DAY, here=s.b===to, o=moonShape(s); if(here&&o.now>=-60){ const x=slingOn(w,moonOn(s,s.t+600),tb); return x&&{legs:x.legs,ev:[{k:'pass',t:s.t+600,dv:x.cost}].concat(x.ev),home:x.home,open:x.open,cost:x.cost+moonNeed(x.ev)}; }
  const N=farComes(s,to,to,at+200*OC_DAY), pack=B=>{ const r=slingPack(B,B.H.legs,B.H.ev); r.cost=moonNeed(r.ev); return r; }; let best=null; if(N&&N.low>wayFloor(to)+2e4){ const x=slingOn(w,moonOn(N.in,N.near),tb); if(x) best={H:N,x,all:x.cost}; if(best&&best.all<25) return pack(best); } const ta=N?N.near:at, I=N?ocTimes(N.S,N.fast):s.b==='sun'?null:(farLambert('earth',P.day*OC_DAY,to,ta)||{}).in, J=I||(K=>K&&ocLess(moonOn({t:s.t,b:'sun',p:s.p,v:K},ta).v,farSun_(to,ta)))(sunGuess(s,to,ta));
  const B=slingThrough(w,(R,side)=>here?farNudge(s,R):deepFixes(s,to,[ta],R,side),J,ta,tb); if(B&&(!best||B.all<best.all)) best=B; return best&&pack(best);
}
const farSun_=(b,t)=>worldSpeed(q=>worldHelio(b,q),t,900);
/* The first world is behind it: from here on it is a trip to the second. */
function wayOn(rec){
  const P=moonOf(rec), w=P.what; if(!P.own||w.way!=='sling'||!w.next) return false; for(const e of P.ev) if(e.done&&e.k==='pass'){ e.old=true; e.name='Swing past '+TRIP_TO[w.to].name; } P.to=w.next.to; P.what=w.next; const a=ownCraft(rec); if(a) a.bodyId=P.to; log('note',`${rec.name} has swung past ${TRIP_TO[w.to].name} and is on its way to ${TRIP_TO[P.to].name}.`); return true;
}
/* The good dates: for each time the three worlds lie well, {to, on, abs, out, on_: days, need, leave, swing, stop}. years: how far ahead. */
const _slings=new Map(), SLING_YEARS=[12,25];
const slingFirst=b=>Object.keys(TRIP_TO).filter(k=>k!==b&&wayNear(k)&&k!=='mercury'); /* what is worth swinging past on the way there */
function slingDates(a,b,stay,count){
  const now=absDay(), far=/^(jupiter|saturn|uranus|neptune|pluto)$/, years=SLING_YEARS[far.test(a)&&far.test(b)?1:0]; return tripKeep(_slings,[a,b,stay,now,count].join('|'),()=>{
    const A=TRIP_TO[a], B=TRIP_TO[b], step=far.test(a)?20:10, grid=d=>Math.ceil(d/step)*step, outs=(W,n)=>{ const L=[]; for(let i=0;i<=n;i++) L.push(grid(W.out[0]+(W.out[1]-W.out[0])*i/n)); return [...new Set(L)]; }, days=outs(A,12), near=wayNear(a), T=outs({out:[far.test(b)?Math.min(400,B.out[0]):60,far.test(b)?B.out[1]:Math.max(400,B.out[1])]},14), ons=new Map(), out=[];
    const on=d=>{ let L=ons.get(d); if(!L){ L=[]; const M=tripBody(a,d); for(const f of T){ const E=tripBody(b,d+f), p=tripPath(M.r,E.r,f); if(p) L.push({f,v:p.v1.map((x,i)=>(x-M.v[i])*TRIP_AU_MS),stop:stay?tripStopBurn(B,tripGap(p.v2,E.v)):0}); } ons.set(d,L); } return L; };
    for(let d=grid(now+30);d<now+years*365;d+=step){ const E=tripBody('earth',d); let best=null; for(const f of days){ const M=tripBody(a,d+f), p=tripPath(E.r,M.r,f); if(!p) continue; const go=tripLeaveBurn(tripGap(p.v1,E.v)); if(go>1.1e4||best&&go>best.need) continue; const v=p.v2.map((x,i)=>(x-M.v[i])*TRIP_AU_MS); for(const q of on(d+f)){ const s=tripSwing({near,gm:A.gm},v,q.v); if(!(s<WAY_BURN)) continue; const need=go+s+q.stop, x=need+(f+q.f)*.3; if(!best||x<best.x) best={x,to:a,next:b,abs:d,out:f,on:q.f,wait:0,back:0,days:f+q.f,leave:Math.round(go),swing:Math.round(s),stop:Math.round(q.stop),home:0,need:Math.round(need)}; } } if(best) out.push(best); }
    const top=[]; for(const x of out.slice().sort((p,q)=>p.x-q.x)) if(top.length<count&&!top.some(y=>Math.abs(y.abs-x.abs)<200)) top.push(x); return top.sort((p,q)=>p.abs-q.abs); },40);
}
/* It hits what it was aimed at. */
function wayHit(rec){
  const a=ownCraft(rec), P=moonOf(rec), h=hullById(a.hullId), n=P.what.moon?moonletName(P.what.moon):farName(P); ownPutDown(rec); completeFlight(rec); state.orbitAssets=orbitAssetList().filter(x=>x!==a); if(h){ h.status='expended'; addHullEvent(h,'expended',rec.ctx.m.id); }
  recordEvent('flight','note',`${a.name} flew into ${n}, as it was meant to.`); ownTell(rec,'It has hit its target',`${esc(a.name)} flew into ${n} on ${dayToDate(absDay())}, as it was meant to.`,'ok');
}
