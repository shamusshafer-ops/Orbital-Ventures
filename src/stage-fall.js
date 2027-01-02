/* ---------- OV-E7a: what becomes of the pieces a rocket drops ----------
   Stages, strap-ons, the halves of the cover and the escape tower are flown on from the second they were let go, by the same forces as every capsule (enFly in entry.js), until they hit the sea or there is
   nothing left. A stage is empty metal: it turns over and over, and it is the push of the air more than the heat that breaks its tanks. What goes on then is the engines, which are small, heavy and made for heat.
   fellOf() keeps with the last flight where each piece was let go; fellFate() works out what becomes of it. No chance in it, and nothing in the company depends on it. stage-view.js draws it.
   RULE: a piece of a stage is a line in HEAT_PIECES like those of a ship, and heatRun() is the only place where one gives way. */
Object.assign(HEAT_PIECES,{
  ring:{name:'ring on top',metal:'al',skin:9,face:.34,bears:9000},
  upper:{name:'upper tank',metal:'al',skin:12,face:.30,bears:15000},
  lower:{name:'lower tank',metal:'al',skin:13,face:.30,bears:18500},
  motors:{name:'engines',many:true,metal:'nb',skin:42,face:.34,bears:9e5,whole:true},
  casing:{name:'casing',metal:'steel',skin:60,face:.30,bears:4e5,whole:true},
  cover:{name:'half of the cover',metal:'al',skin:11,face:.34,bears:26000},
  mastof:{name:'escape tower',metal:'steel',skin:26,face:.36,bears:6e4,whole:true}});
const FELL_WORDS=['first','second','third','fourth','fifth','sixth'], FELL_SLIM=3.4; // length over width at which a tank bears what HEAT_PIECES says: a longer one breaks sooner, as it turns over

/* --- what was let go --- */
/* How big each stage and strap-on is, in metres: the hangar's own sizes. */
function fellSizes(v){
  const L=vehicleLayout(v), out={stages:[],booster:null}; if(!L) return out; let c=null; const col=L.items.filter(t=>t.kind!=='booster').reverse(), close=()=>{ if(c) out.stages.push(c); c=null; };
  for(const t of col){ if(/^(core|capsule|nose)$/.test(t.kind)) continue; c=c||{D:0,len:0,tank:0,eng:0,ring:0,solid:false}; c.len+=t.h; c.D=Math.max(c.D,2*t.r0,2*t.r1); if(t.kind==='engine') c.eng+=t.h; else if(t.kind==='ring') c.ring+=t.h; else c.tank+=t.h; if(t.kind==='solid') c.solid=true; if(t.kind==='ring') close(); } close();
  out.stages.forEach((c,i)=>{ if(v.stages[i]&&(ENGINES[v.stages[i].eng]||{}).solid) c.solid=true; }); const b=L.items.find(t=>t.kind==='booster'); if(b) out.booster={D:b.D,len:b.h,tank:b.h*.86,eng:b.h*.14,ring:0,solid:!!(ENGINES[b.eng]||{}).solid}; if(L.cover) out.cover={D:L.cover.r*2,len:L.cover.l+L.cover.n}; return out;
}
/* Kept with the last flight: {night, spin, vehicle: what it looked like, list: [{k, i, n, t, alt, x, vx, vy: at the second it was let go, kg, size, back}]}. Null when nothing fell. */
function fellOf(spec){
  const ph=spec&&spec.physics; if(!ph||!ph.stages) return null; const P=cape3dTrajectoryPlan(ph,{isOrbital:!!spec.isOrbital||!!spec.isCislunar,reqDv:spec.reqDv||0}); if(!P||!P.airborne) return null;
  const v=plainRecord(cape3dFlightVehicleSpec(Object.assign({},spec,{physics:null}))), Z=fellSizes(v), list=[], lost=spec.success?null:spec.failT, round=x=>Math.round(x*100)/100;
  const put=(k,i,n,e,kg,size)=>{ if(size&&kg>0&&!(lost!=null&&e.t>=lost)) list.push({k,i,n,t:round(e.t),alt:round(e.altitudeKm*1000),x:round(e.xKm),vx:round(e.vx),vy:round(e.vy),kg:Math.round(kg),size:plainRecord(size),...(k==='stage'&&i===0&&ph.stages[0].home?{home:{st:plainRecord(ph.stages[0]),e:{altitudeKm:e.altitudeKm,xKm:e.xKm,vx:e.vx,vy:e.vy,t:e.t},spin:ph.spin||0}}:null)}); };
  for(const e of P.stageEvents||[]){ if(e.kind==='stage') put('stage',e.index,1,e,ph.stages[e.index].dry*1000,Z.stages[e.index]); else if(e.kind==='booster'&&ph.boosters) put('booster',0,ph.boosters.count,e,ph.boosters.dry*1000/ph.boosters.count,Z.booster); }
  /* OV-P4d-4: the last stage, left in the orbit it reached */ { const e=P.points[P.points.length-1], i=ph.stages.length-1, w=(ph.spin||flightSpinRate(ph)*FM_RE)/FM_RE; if(spec.success!==false&&lost==null&&i>0&&e&&e.altitudeKm>120&&Z.stages[i]){ const r=FM_RE+e.altitudeKm*1000, c=fmConic(r,e.vy,e.vx+w*r); if(c&&c.peri>FM_RE+12e4){ put('stage',i,1,e,ph.stages[i].dry*1000,Z.stages[i]); const q=list[list.length-1]; if(q&&q.i===i) q.last=true; } } }
  const tf=P.lidT; if(tf!=null&&P.lid){ const w=sepWhere(P,tf), e={t:tf,altitudeKm:w.alt/1000,xKm:w.x/1000,vx:w.vx*(1+w.alt/FM_RE),vy:w.vy}; if(P.lid==='tower') put('tower',0,1,e,CAPSULE.les*1000,{D:.9,len:4.6}); else if(Z.cover||ph.fairingMass>0) put('half',0,2,e,Math.max(120,(ph.fairingMass||.3)*500),Z.cover||{D:2.6,len:5}); }
  list.sort((a,b)=>a.t-b.t); return list.length?{night:!!spec.night,spin:round(ph.spin||flightSpinRate(ph)*FM_RE),vehicle:v,list}:null;
}
const fellName=x=>x.k==='stage'?`${FELL_WORDS[x.i]||'last'} stage`:x.k==='booster'?x.n>1?`${x.n} boosters`:'booster':x.k==='half'?'two halves of the cover':'escape tower', fellOne=x=>x.n>1?x.k==='half'?'half of the cover':`one of ${x.n} boosters`:fellName(x), fellBig=s=>s[0].toUpperCase()+s.slice(1);

/* --- how it falls --- */
/* The body the air meets. It turns over and over, so what it shows the wind is the middle between its side and its end. */
function fellBody(a){
  const x=a.fell.list[a.n], z=x.size, D=z.D, off=[], list=[], add=(id,kg,area,edge,more)=>{ const b=Object.assign({id,i:[list.length],y:0},HEAT_PIECES[id],{kg,area,edge},more), M=HEAT_METAL[b.metal]; b.T=20; b.c=M[0]*b.skin+(b.wet?HEAT_WET:0); b.most=M[1]; b.left=M[2]*b.skin; b.foam=0; list.push(b); };
  const side=L=>.62*D*L, end=.2*Math.PI*D*D; let root='motors', tied=[]; const B_={};
  if(x.k==='half'){ root='cover'; add('cover',x.kg,.55*D*z.len,D/2); } else if(x.k==='tower'){ root='mastof'; add('mastof',x.kg,.7*D*z.len*.5,.25); } else if(z.solid){ root='casing'; add('casing',x.kg,side(z.len)+end,D/2); }
  else { const v=a.fell.vehicle, e=ENGINES[x.k==='booster'?v.boosters.eng:v.stages[x.i].eng]||{}, n=x.k==='booster'?1:v.stages[x.i].count, eng=Math.min(x.kg*.6,Math.max(x.kg*.16,(e.mass||.5)*n*1000)), rest=x.kg-eng, slim=Math.sqrt(FELL_SLIM/Math.max(1,z.tank/D)), steel=/LH/.test(e.prop||''), skin=clampA(rest*.55/(Math.PI*D*Math.max(1,z.tank)),7,34), ring=z.ring>0?.1:0;
    if(ring) add('ring',rest*ring,side(z.ring),D/2); add('upper',rest*(.44-ring/2),side(z.tank*.46),D/2,{skin,bears:HEAT_PIECES.upper.bears*slim}); add('lower',rest*(.56-ring/2),side(z.tank*.54),D/2,{skin,bears:HEAT_PIECES.lower.bears*slim,wet:true,fuel:steel?0:1}); add('motors',eng,side(z.eng)*.5+end*.8,Math.max(.3,D/5)); B_.single=n===1; tied=[['upper',['ring']],['lower',['upper','ring']]]; }
  const B={home:false,fell:true,single:!!B_.single,root,tied,design:null,seats:0,kg:x.kg,pieces:list,off,heat:[]}; B.cap={kg:x.kg,area:list.reduce((s,b)=>s+b.area,0),width:D,nose:D/2,lift:0,feel:0,free:true,climbs:true,each:(L,H,t)=>heatRun(B,L,H,t)}; return B;
}
/* Where it was let go, in space: the flight record counts along the ground from the pad, and the ground turns. t0: the second the rocket left the pad. */
function fellAt(R,x,t0){
  const pad=worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,t0), u0=ocUnit(pad), east=ocUnit(ocCross([0,0,1],u0)), north=ocCross(u0,east), w=R.spin/FM_RE, c=clampA(R.spin/(FM_SPIN*FM_RE)/Math.cos(WORLD_PAD.lat*Math.PI/180),-1,1), h=ocMix(ocTimes(east,c),north,Math.sqrt(1-c*c)), a=x.x*1000/FM_RE+w*x.t, u=ocMix(ocTimes(u0,Math.cos(a)),h,Math.sin(a)), f=ocMix(ocTimes(h,Math.cos(a)),u0,-Math.sin(a)), r=FM_RE+x.alt;
  return {t:t0+x.t,p:ocTimes(u,r),v:ocMix(ocTimes(u,x.vy),f,x.vx+w*r)};
}
/* The second of the day when it left: the morning, or the evening when the film was flown in the dark. Only the light depends on it. */
function fellWhen(R,day){ let best=null; for(let s=0;s<OC_DAY;s+=600){ const t=day*OC_DAY+s, at=q=>ocDot(ocUnit(worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,q)),ocUnit(worldBody('sun',q))), d=at(t), e=Math.abs(d-(R.night?-.4:.5))+((at(t+600)>d)===!R.night?0:1); if(!best||e<best.e) best={e,t}; } return best.t; }
/* The thing that falls, as the orbit screen wants a craft. */
const fellCraft=(R,n,day)=>({id:`fell:${day}:${n}:${R.list[n].kg}:${R.list[n].t}`,name:fellBig(fellOne(R.list[n])),kind:'fell',fell:R,n,hullId:'',bodyId:'earth',orbit:{band:'low',inclination:28.5},interfaces:[],status:'free',dockedTo:null,crewId:null,vehicleSnapshot:{},resources:{rendezvousDv:0,fuel:0,power:0},health:1,path:null});
/* What becomes of it: {a, s, t0: when it was let go, F: as airFate(), stays: it is in orbit}. */
const _fellSeen=new WeakMap();
function fellFate(R,n,day){
  const had=_fellSeen.get(R)||[]; if(had[n]&&had[n].day===day) return had[n]; const x=R.list[n], a=fellCraft(R,n,day), s=fellAt(R,x,fellWhen(R,day)), k=ocWay(s), stays=!!k&&k.c.peri>FM_RE+80000, late=stays?thinLate(x,s):null, at=late?late.s:s, out={a,x,s:at,day,t0:at.t,stays:stays&&!late,late,F:late?airFate(a,at):stays?null:x.home?backFate(a,x,s):airFate(a,s)}; if(late) out.F.story=fellStory(out.F,x,true); had[n]=out; /* late: OV-P4d-4 */ _fellSeen.set(R,had); return out;
}
/* What it says of itself. off: what the air broke. */
function fellStory(F,x,late){ // late: it went round for days first, so a place says more than a distance
  const E=F.E, km=m=>`${fI(Math.round(m/1000))} km`, broke=F.body.off.find(q=>/^(upper|lower)$/.test(q.id)), wet=E.end==='water'&&airWet(homeSpot(F,F.t0||0)||{lat:28,lon:-75}), far=km(x.x*1000+E.range), on=`${late&&!_airWater?'the surface':wet?'the sea':'the ground'} ${late?'near '+airPlace(airAt(F,E.t).p,(F.t0||0)+E.t):far+' from the pad'} at ${fI(Math.round(E.touch))} m/s`, many=x.n>1;
  if(E.end==='burnt') return `${many?'they':'it'} broke up and burned ${km((E.points[E.points.length-1]||{alt:0}).alt)} up`; if(!broke) return `${many?'they':'it'} came down whole and hit ${on}`;
  const all=F.body.off.some(q=>q.id==='lower'), how=broke.how==='heat'?'melted':broke.how==='burst'?'heated and burst':'broke', their=many?'their':'its'; return all?`the air ${how} ${their} tanks ${km(broke.alt)} up, and the ${F.body.single&&!many?'engine':'engines'} hit ${on}`:`the air ${how} ${their} upper tank ${km(broke.alt)} up, and the rest hit ${on}`;
}
/* One line for each thing that fell. */
function fellLine(R,n,day){
  const x=R.list[n], name=fellBig(fellName(x)), from=x.last?`left in orbit ${fI(Math.round(x.alt/1000))} km up`:`let go ${fI(Math.round(x.alt/1000))} km up at ${speedText(Math.hypot(x.vx,x.vy))}`; const f=fellFate(R,n,day); return f.stays?`${name}: ${from}; it stays in orbit.`:`${name}: ${from}; ${f.late?`it goes round for about ${thinSpan(f.late.days)}, and then `:''}${f.late?fellStory(f.F,x,true):f.F.story}.`;
}
/* In two or three words, for the debrief of the film. */
function fellRows(spec){
  try{ const R=fellOf(spec), day=absDay(); return R?R.list.filter(x=>x.k!=='half'&&x.k!=='tower').map(x=>{ const n=R.list.indexOf(x), f=fellFate(R,n,day), b=f&&f.F&&f.F.body.off.find(q=>/^(upper|lower)$/.test(q.id)); return [fellName(x).toUpperCase(),f.F&&f.F.ok?f.F.home.by==='legs'?'landed':'in the sea, whole':f.stays?'in orbit':f.late?`falls in ${thinSpan(f.late.days)}`:b?`broke up ${Math.round(b.alt/1000)} km up`:f.F.E.end==='burnt'?'burned up':`hit at ${Math.round(f.F.E.touch)} m/s`]; }):[]; }catch(e){ return []; }
}
/* On the last-flight card. */
function fellHTML(d){
  const R=d&&d.fell; if(!R||!R.list||!R.list.length) return ''; try{ return `<details class="fell" ${fellOpen?'open':''} ontoggle="fellOpen=this.open"><summary>What fell: ${R.list.map(fellName).join(', ')}</summary>${R.list.map((x,n)=>{ const f=fellFate(R,n,d.abs); return `<div class="cb-line">${esc(fellLine(R,n,d.abs))}${!f.stays?` <button class="link-btn" type="button" onclick="openFell(${n})">Watch</button>`:''}</div>${starHTML(f,n)}`; }).join('')}</details>`; }catch(e){ return ''; }
}
let fellOpen=false;
