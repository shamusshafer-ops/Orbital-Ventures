/* ---------- OV-X2b: go somewhere, the planets ----------
   As own-trip.js, for the planets, Ceres and Pluto (all of TRIP_TO). `to` is the world, `way` one of OWN_WAYS, and P.what also holds {to, kind, trip, air}: a trip as trips.js has them.
   An orbit of the Earth keeps its plane, and the way to a planet seldom lies in it. So there are two ways to leave, and the cheaper is taken: straight away, or by a high loop (`rise`), whose plane is turned at the top (`tilt`), where that costs little, to burn for the planet when it is low again (`go`).
   Dates are looked for with the real cost from the orbit it is in. No random numbers. */
const OWN_TOP=2.85e8, OWN_RING=48, OWN_WAIT=30, OWN_LATE=25, OWN_FAR_KIND={stay:'oneway',back:'round',round:'flyby'}, _ownDates=new Map(), _ownHomes=new Map(); // m from the middle of the Earth: just short of the pull of the Moon; places on an orbit it looks at; days at a planet before it may leave again; m/s that leaving a day after the good day is reckoned to cost
const ownPlace=to=>MOONLETS[to]?moonletName(to):to&&to!=='moon'?TRIP_TO[to].name:'the Moon', ownWayName=(way,to)=>way==='drop'?'Give it up and come home':way==='past'?`Past ${ownPlace(to)} and on`:way==='hit'?`Straight into ${ownPlace(to)}`:way==='sling'?`Swing past ${ownPlace(to)}`:way==='round'?`Past ${ownPlace(to)} and home`:`Into orbit round ${ownPlace(to)}, ${way==='stay'?'to stay':'and home'}`;
const ownFarWays=to=>['stay','back','round'].filter(w=>w!=='round'||TRIP_TO[to].near&&TRIP_TO[to].most);

/* --- away from the Earth --- */
/* From place a of its orbit along W: straight, or with `top` by a loop that goes so high. {c, c1, c2, c3: m/s, f: forward, f2: forward after the tilt, vp: speed low on the loop, out} or null. */
function ownLeaveAt(a,W,top){
  const r=ocLen(a.p), u=ocTimes(a.p,1/r), out=farAway(a.p,W,FM_MU); if(ocDot(u,out)<0&&moonShape({t:0,b:'earth',p:a.p,v:out}).near<MOON_AIR) return null; if(!top) return {c:ocLen(ocLess(out,a.v)),out}; if(r>top*.5) return null;
  const n=ocUnit(ocCross(a.p,a.v)), k=ocCross(a.p,out), f=ocCross(n,u), vp=Math.sqrt(2*FM_MU*top/(r*(r+top))); if(ocLen(k)<1) return null; const f2=ocCross(ocUnit(k),u), c1=ocLen(ocLess(ocTimes(f,vp),a.v)), c2=vp*r/top*ocLen(ocLess(f2,f)), c3=ocLen(ocLess(out,ocTimes(f2,vp))); return {c:c1+c2+c3,c1,c2,c3,f,f2,vp,out,r};
}
const ownTops=s=>{ const far=moonShape(s).far; return far>5e7&&far<FAR_PULL.earth?[0,OWN_TOP,far]:[0,OWN_TOP]; };
/* The least that leaving along W can cost: a quick answer, for the search. */
function ownLeaveCost(ring,tops,W){ let c=1e5; for(const a of ring) for(const top of tops){ const x=ownLeaveAt(a,W,top); if(x&&x.c<c) c=x.c; } return c; }
const ownRing=s=>{ const o=moonShape(s), lap=o.lap; return Array.from({length:OWN_RING},(_,i)=>moonOn(s,s.t+i*lap/OWN_RING)).concat(o.far>o.near*1.5?moonOn(s,s.t-o.now+lap):[]); }; // a craft in a long loop is low for minutes only, so that place is always looked at
/* The way out along W, burning for the planet about second D: {legs: what it flies till then, from `s` on, ev, go: when it burns}. */
function ownClimb(s,W,D){
  const o=moonShape(s); if(!Number.isFinite(o.lap)||o.near<MOON_AIR) return null; let best=null;
  for(const top of ownTops(s)){ const loop=top?2*Math.PI*Math.sqrt(Math.pow((o.near+top)/2,3)/FM_MU):0; if(top===OWN_TOP&&D>s.t+901&&D-loop<s.t) continue; /* no time left for it before that day; when the day is past, a week more matters less than the fuel */ const from=Math.max(s.t+900,D-loop-o.lap/2), look=t=>{ if(t<s.t+600) return; const a=moonOn(s,t), x=ownLeaveAt(a,W,top); put(x,a,t,0); }, put=(x,a,t,by)=>{ if(!x) return; const go=t+(top?2*Math.PI*Math.sqrt(Math.pow((x.r+top)/2,3)/FM_MU):0), w=x.c+OWN_LATE*Math.max(0,(go-D)/OC_DAY-1); if(!mine||w<mine.w-by) mine={x,a,t,top,w}; }; let mine=null; if(o.far>o.near*1.5){ /* the lowest places of the loop it is in; the one just passed will do when it need not burn there */ const same=top&&Math.abs(top-o.far)<1, t0=s.t-(o.now%o.lap+o.lap)%o.lap, n=Math.max(same&&t0+o.lap/2>s.t+600?0:1,Math.round((D-loop-t0)/o.lap)); for(const k of [n,n+1]){ const t=t0+k*o.lap; if(k&&t<s.t+600) continue; const a=moonOn(s,t), x=ownLeaveAt(a,W,top); put(x,a,t,1); } } for(let i=0;i<OWN_RING;i++) look(from+i*o.lap/OWN_RING); for(let k=0,st=o.lap/OWN_RING/2;mine&&k<9;k++,st/=1.8){ const c=mine.t; look(c-st); look(c+st); } if(mine&&(!best||mine.w<best.w-1)) best=mine; }
  if(!best) return null; const {x,a,t,top}=best, legs=[Object.assign({},s)], ev=[]; if(!top) return {legs,ev,go:t}; const lap=2*Math.PI*Math.sqrt(Math.pow((x.r+top)/2,3)/FM_MU);
  if(x.c1>=2){ legs.push({t,b:'earth',p:a.p,v:ocTimes(x.f,x.vp)}); ev.push({k:'rise',t,dv:Math.round(x.c1)}); } if(x.c2>=2){ const q=moonOn(legs[legs.length-1],t+lap/2); legs.push({t:q.t,b:'earth',p:q.p,v:ocTimes(x.f2,-ocLen(q.v))}); ev.push({k:'tilt',t:q.t,dv:Math.round(x.c2)}); } return {legs,ev,go:t+lap};
}
/* The whole trip from an orbit of the Earth, or null. `w` is what P.what is to be. */
function ownFarPlan(w,s){
  const T=w.trip; let D=Math.max(T.abs*OC_DAY,s.t+900), C=null; for(let i=0;i<3;i++){ const L=farLambert('earth',D,w.to,D+T.out*OC_DAY); C=L&&ownClimb(s,L.out,D); if(!C) return null; if(Math.abs(C.go-D)<OC_DAY) break; D=C.go; /* it cannot be there by that day */ } const day=Math.floor(C.go/OC_DAY+.1) /* just before midnight still counts as the day itself */, last=C.legs[C.legs.length-1], what=Object.assign({},w,{trip:Object.assign({},T,{abs:day})}), P=(w.way==='sling'?slingPlan:w.to==='mars'?marsPlan:deepPlan)(Object.assign({goAt:C.go},what),last,day,C.go-last.t); if(!P) return null;
  P.legs=C.legs.concat(P.legs.slice(1)); P.ev=C.ev.concat(P.ev); P.day=day; P.what=what; P.at=P.ends||P.ev.find(e=>/^(stop|pass|hit)$/.test(e.k)).t; if(w.way==='sling'){ P.swing=P.ev.find(e=>e.k==='pass').t; delete P.ends; } return ownOpen(P,what,s.t);
}

/* --- the good days --- */
/* For each time the planet comes round, the trip that asks least of this craft. o: {count, air: days that its air lasts, fuel: m/s it has, brake: it slows down in the air there}. Without `s`: as if the orbit lay in the way. */
function ownDates(s,to,way,o){
  const now=absDay(), key=[to,way,now,o.count,o.air==null?'':o.air,Math.round(o.fuel||0),!!o.brake,s?[s.t,s.p[0],s.v[0]].join():''].join('|'); return tripKeep(_ownDates,key,()=>{
    const W=TRIP_TO[to], ring=s&&ownRing(s), tops=s&&ownTops(s), kind=OWN_FAR_KIND[way], out=[]; // a little is needed to climb out of the air again
    for(const mid of tripOpenings(now-85,o.count+2,to)){
      const all=[]; for(let d=tripGrid(Math.max(now+(s?1:0),mid-90));d<=mid+90;d+=kind==='flyby'?20:10){
        if(kind==='flyby'){ for(const t of tripChoices(d,{to,kind,go:1,stop:0,home:1})) if(Number.isFinite(t.need)) all.push({t,rest:t.home,book:t.leave}); continue; }
        const r=tripRow('o',d,to); for(let j=0;j<r.go.length;j++){ if(r.go[j]>2e4) continue; const f=tripDays(W.out,j), stop=/^(past|hit)$/.test(way)?0:o.brake?W.lift||r.stop[j]*.12:r.stop[j], t={to,abs:d,out:f,wait:0,back:0,days:f,leave:Math.round(r.go[j]),stop:Math.round(stop),home:0}; if(kind==='oneway'){ all.push({t,rest:stop,book:r.go[j]}); continue; }
          let b=null; for(let w=W.wait[0];w<=W.wait[1];w+=W.wait[2]){ const q=tripRow('b',d+f+w,to); if(q.home>3e4) continue; const v=q.home+w; if(!b||v<b.v) b={v,w,home:q.home,k:q.go.findIndex((x,i)=>x===q.home&&q.stop[i]<=W.entry)}; } if(!b||b.k<0) continue; const back=tripDays(W.back,b.k); all.push({t:Object.assign(t,{wait:b.w,back,days:f+b.w+back,home:Math.round(b.home)}),rest:stop+b.home,book:r.go[j]}); } }
      all.sort((a,b)=>a.book+a.rest-b.book-b.rest); let best=null, fits=null; for(const x of all){ if(x.book+x.rest-400>(fits||best||{need:1e6}).need) break; const L=ring&&farLambert('earth',x.t.abs*OC_DAY,to,(x.t.abs+x.t.out)*OC_DAY); if(ring&&!L) continue; const go=ring?ownLeaveCost(ring,x.t.abs<now+8?[0]:tops,L.out):x.book, /* a loop takes a week */ need=go+x.rest, t=Object.assign({},x.t,{leave:Math.round(go),need:Math.round(need)}), v=need+t.days*TRIP_DAY_WORTH; if(!best||v<best.v) best={need,v,t}; if(o.air!=null&&t.abs+t.days-now<o.air-1&&(!fits||v<fits.v)) fits={need,v,t}; }
      const pick=fits&&fits.need<=(o.fuel||1e9)?fits:best; if(pick&&(!out.length||pick.t.abs-out[out.length-1].abs>(W.gap||120))) out.push(pick.t); if(out.length>=o.count) break; }
    return out; },60);
}
/* The good days to start for home from an orbit round world `to`, from day `from` on and home by day `till`: trips with no way out, best of each half year. */
function ownHomes(to,from,till,at){
  const a=Math.ceil(from/10)*10; return tripKeep(_ownHomes,[to,a,Math.min(till,1e6)|0,at].join('|'),()=>{ const W=TRIP_TO[to], all=[]; for(let d=a;d<a+1300;d+=10){ const q=tripRow('b',d,to); let b=null; for(let k=0;k<q.go.length&&tripDays(W.back,k)<=W.home;k++){ const f=tripDays(W.back,k); if(q.stop[k]<=W.entry&&q.go[k]<2e4&&d+f<till&&(!b||q.go[k]+f<b.v)) b={v:q.go[k]+f,f,home:q.go[k]}; } if(b) all.push({v:b.v,t:{to,abs:at,out:0,wait:d-at,back:b.f,days:d-at+b.f,leave:0,stop:0,home:Math.round(b.home),need:Math.round(b.home)}}); }
    all.sort((x,y)=>x.v-y.v); const L=[]; for(const x of all) if(L.length<4&&!L.some(y=>Math.abs(y.wait-x.t.wait)<200)) L.push(x.t); return L.sort((x,y)=>x.wait-y.wait); },80);
}
/* The day a new ship should be launched for, and the way it leaves then. */
const ownAimTrip=to=>ownDates(null,to,'stay',{count:1})[0]||null, ownAimWay=to=>{ const T=ownAimTrip(to), L=T&&farLambert('earth',T.abs*OC_DAY,to,(T.abs+T.out)*OC_DAY); return L?ocUnit(L.out):null; };

/* --- the rest of it --- */
/* As ownRest, for moonAgain. */
function ownFarRest(w,did,s,P,job){
  const o=moonShape(s), by=P.own.airEnd||Infinity, held=s.b==='earth'&&Number.isFinite(o.lap)&&o.far<FAR_PULL.earth;
  if(did.go&&w.way==='sling'&&job) return slingRest(w,did,s,P); if(did.go&&!w.moon&&/^(past|hit)$/.test(w.way)&&job) return wayRest(w,did,s,P);
  if(!did.go&&held){ if(!job||w.way==='drop') return P.own.can||w.way==='drop'?moonBack(s,1800,by):null; const R=ownFarPlan(w,s); if(!R) return null; P.day=R.day; P.at=R.at; w.trip=R.what.trip; return {legs:R.legs.slice(1),ev:R.ev,home:R.home,open:R.open,cost:moonNeed(R.ev)}; }
  if(did.stop&&!w.home&&(w.moon?did.moor&&s.b===w.moon:s.b===w.to)) return job?{legs:[],ev:[],home:s.t+OWN_STAYS,open:true,cost:0}:null;
  const at=!!MOONLETS[s.b]||s.b===w.to&&o.far<FAR_PULL[w.to]; if(w.way==='drop'||!job){ if(!P.own.can&&w.way!=='drop'||at&&!w.trip.back) return null; if(!at) return marsBack(s,(P.day+w.trip.days)*OC_DAY-3600,by,0,w.to); } const R=farRest(w,did,s,P,job,by); return job?ownOpen(R,w,s.t):R;
}

/* --- what it is told --- */
/* m/s left after these burns, with what boils away between them. Below zero: so much is lacking. */
function ownSpend(a,ev,t){
  const R=a.resources, k=R.eng?freeBoils(R.eng)/DAYS_PER_MONTH:0, dry=ocDry(a), ve=ocVe(a), have=f=>ve*Math.log(1+f/dry); let f=Math.max(0,R.fuel), jets=Math.max(0,R.rendezvousDv); for(const e of ev) if(e.dv&&!e.done){ f*=Math.pow(1-k,Math.max(0,e.t-t)/OC_DAY); t=e.t; const big=Math.min(e.dv,have(f)); f=dry*(Math.exp((have(f)-big)/ve)-1); jets-=e.dv-big; } return jets+have(Math.max(0,f));
}
const ownBrakes=(a,to)=>ownShield(a)&&!!state.research.aerocapture&&farAir(to); // slows down in the air there
/* One trip to a planet, worked out for this craft: as ownOffer. */
function ownFarOffer(a,to,way,trip,moon,o){
  const s=o&&o.from||ownOrbit(a), W_=OWN_WAYS[way], w={own:true,way,to,kind:OWN_FAR_KIND[way],trip,stay:W_.stay||!!moon,home:W_.home,land:false,air:(W_.stay||!!moon)&&!(o&&o.engine)&&ownBrakes(a,to),days:trip.days}, out={way,to,trip,name:ownWayName(way,moon||to)}; if(moon) w.moon=moon; if(way==='hit') w.hit=true; for(const k of ['low','far','pass','moonLow']) if(o&&o[k]) w[k]=o[k]; if(way==='sling') w.next=Object.assign({own:true,to:trip.next,kind:'oneway',home:false,land:false,air:o&&o.then==='stay'&&!(o&&o.engine)&&ownBrakes(a,trip.next),days:trip.days,trip:{to:trip.next,abs:trip.abs,out:trip.out+trip.on,wait:0,back:0,days:trip.days,leave:trip.leave,stop:trip.stop,home:0}},{way:o&&o.then||'past',stay:!!(o&&o.then==='stay'),hit:!!(o&&o.then==='hit')},o&&o.nextLow?{low:o.nextLow}:null,o&&o.nextFar?{far:o.nextFar}:null,o&&o.nextPass?{pass:o.nextPass}:null); let P=null; for(const d of w.home?moon?[0,40,80,130]:[0,20,-20,50]:moon?[0,2,-2,5]:[0]){ /* now and then no path home fits that very day */ if(P||trip.wait+d<0) continue; try{ P=ownFarPlan(d?Object.assign({},w,{days:trip.days+d,trip:Object.assign({},trip,!w.home?{out:trip.out+d,days:trip.days+d}:way==='back'?{wait:trip.wait+d,days:trip.days+d}:{back:trip.back+d,days:trip.days+d})}):w,s); }catch(e){ console.warn('Own trip',e); } } if(!P) return Object.assign(out,{go:trip.abs*OC_DAY,bad:'No way there was found on that day.'});
  const need=moonNeed(P.ev), left=ownSpend(a,P.ev,s.t), air=airLeft(a), crew=!!a.crewId, one=way==='past'||way==='sling'&&w.next.way==='past', hit=way==='hit'||way==='sling'&&w.next.hit, doom=w.home&&crew?ownDoom(a,P.what.trip):null, end=P.open?P.at:P.home, days=(end-s.t)/OC_DAY, boils=freeBoils(a.resources.eng)>0; Object.assign(out,{P,need,left,go:P.ev[0].t,loop:P.ev[0].k==='rise',arrives:moon?(P.ev.find(e=>e.k==='moor'||e.k==='hit')||{t:P.at}).t:P.at,home:P.open||hit?null:P.home,hit,swing:P.swing||null,days,doom});
  if(left<OWN_SPARE) out.bad=`${fI(Math.ceil(OWN_SPARE-left))} m/s short${boils?', partly because its cold fuel boils away on the way':''}.`; else if(hit&&crew) out.bad='Nobody may be aboard for that.'; else if(way==='sling'&&P.ev.some(e=>e.k==='pass'&&e.dv>2800)) out.bad='The planets do not stand well enough for it: the pass would need too hard a burn.'; else if(doom) out.bad=`The crew would not get home. ${doom.text}`; else if(air!=null&&days>air) out.bad=`Air for ${fI(Math.ceil(days-air))} more days is needed.`;
  if(out.bad||hit) return out; if(one){ out[crew?'warn':'note']=crew?'One way: it does not come back, and the crew lives until the air runs out.':'It goes round the Sun for good.'; return out; } const end_=way==='sling'?trip.next:to; if(!P.open){ if(!ownShield(a)) out.warn='It has no heat shield, and burns up in the air when it comes back.'; return out; }
  const there=Math.ceil(P.at/OC_DAY), L=ownShield(a)?ownHomes(end_,there+OWN_WAIT,air!=null?absDay()+air:Infinity,there).filter(t=>t.home<left-OWN_SPARE):[], back=L[0]; if(crew&&!back) out.warn='One way: it could not come home before its fuel or its air is gone. The crew lives until the air runs out.'; else if(back) out.note=`It can come home later: the first good day to start back is about ${dayToDate(there+back.wait)}.${crew?' If you say nothing, the crew starts back on the last good day.':''}`; else out.note='One way: it stays there for good.'; return out;
}
const ownFarOffers=(a,to,way,moon)=>ownDates(ownOrbit(a),to,moon&&way==='hit'?'stay':way,{count:4,air:airLeft(a),fuel:ocLeft(a),brake:way!=='round'&&ownBrakes(a,to)}).map(t=>ownFarOffer(a,to,way,t,moon));
/* What it can still do: as ownChoices. */
function ownFarChoices(rec){
  const P=moonOf(rec), did=moonState(P), a=ownCraft(rec), t=ocNow(), s=moonLegAt(P,t), to=P.to, day=Math.floor(t/OC_DAY), was=P.what, there=did.stop, held=s.b==='earth'&&!did.go; ownKeep(rec); if(did.leave||did.pass||was.way==='drop') return [];
  const air=P.own.airEnd?P.own.airEnd/OC_DAY:Infinity, w=(way,more)=>Object.assign({},was,{hit:false,pass:null,way,kind:OWN_FAR_KIND[way]||was.kind,stay:way==='stay'||way==='back',home:way!=='stay'},more), list=[];
  if((there||did.go)&&was.way!=='sling'){ list.push({way:'stay',name:there?`Stay in orbit round ${ownPlace(MOONLETS[s.b]?s.b:was.moon&&!did.moor?was.moon:to)}`:ownWayName('stay',was.moon||to),w:w('stay',there&&(did.moor||!was.moon)?{moon:MOONLETS[s.b]?s.b:null}:null),day:P.day}); if(there){ if(MOONLETS[s.b]) list.push({way:'planet',name:`Back into orbit round ${ownPlace(to)}`,w:w('stay',{moon:null}),day:P.day}); for(const m of moonletsOf(to)) if(m!==s.b&&!(m===was.moon&&!did.moor)) list.push({way:'moon:'+m,name:ownWayName('stay',m),w:w('stay',{moon:m}),day:P.day}); } const at=there?day:Math.ceil(P.at/OC_DAY); ownHomes(to,there?day+2:at+OWN_WAIT,air,there?day:at).forEach((T,i)=>{ const trip=there?T:Object.assign({},T,{abs:P.day,out:at-P.day,days:at-P.day+T.days}); list.push({way:'back'+i,name:`${there?'Come home':'Into orbit there, and home'}, leaving about ${dayToDate((there?day:at)+T.wait)}`,w:w('back',{trip,days:trip.days}),day:there?day:P.day}); }); }
  if(!there&&(held&&!ownMayStop(rec)||did.go)) list.push({way:'drop',name:ownWayName('drop'),w:w('drop',{stay:false}),day:P.day});
  return list.map(c=>{ const q=Object.assign({},P,{day:c.day,what:c.w}), D=/^(moon:|planet)/.test(c.way)?Object.assign({},did,{moor:false,away:false,cross:false}):did; let R=null; try{ R=ownFarRest(c.w,D,s,q,true); }catch(e){ console.warn('Own trip',e); } const out=Object.assign(c,{R,now:was.way===c.w.way&&c.w.way==='stay'&&!P.lost&&!P.short}); if(!R) return Object.assign(out,{bad:'There is no way to do that from here.'});
    const need=moonNeed(R.ev), left=ownSpend(a,R.ev,t), doom=c.w.home&&a.crewId?ownDoom(a,c.w.trip):null; Object.assign(out,{need,left,home:R.open?null:R.home}); if(left<0) out.bad=`${fI(Math.ceil(-left))} m/s short.`; else if(doom) out.bad=doom.text; else if(P.own.airEnd&&!R.open&&R.home>P.own.airEnd) out.bad='There is not enough air for that.'; else if(R.open&&a.crewId&&!there) out.warn='The crew must be told when to come home, or starts back on the last good day.'; else if(!R.open&&!P.own.can) out.warn='It burns up in the air: it has no heat shield.'; return out; });
}
/* Each day, for a crew that stays: P.last is the last good day to start home, 0 when there is none. True when the clock should stop. */
function ownFarDay(rec){
  const P=moonOf(rec), day=absDay(); if(P.last==null){ const L=P.own.can?ownHomes(P.to,day+2,P.own.airEnd/OC_DAY,day).filter(t=>t.home<P.fuel-OWN_SPARE):[]; P.last=L.length?day+L[L.length-1].wait:0; }
  if(P.last){ if(day<P.last-5) return false; const c=ownFarChoices(rec).find(x=>/^back/.test(x.way)&&!x.bad); P.last=0; if(c&&ownOrder(rec.id,c.way)){ ownTell(rec,'The crew starts for home',`This is the last good time to leave ${farName(P)} before the air runs out, so ${esc(rec.name)} gets ready to come home.`); return true; } }
  if(P.told) return false; P.told=true; ownTell(rec,'No way home',`${esc(rec.name)} has air for ${fI(Math.max(0,Math.floor((P.own.airEnd-ocNow())/OC_DAY)))} more days, and no way to be home by then.`); return true;
}
