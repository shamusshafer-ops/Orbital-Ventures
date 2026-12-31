/* ---------- OV-X9: one planner ----------
   "Plan a trip" on the world map is one form: which ship, where to, what happens there, how fast; then the fine tuning, what the trip asks, and its whole path on the map, in the frame of each world it passes.
   It took the place of two menus: "Where should it go?" for a ship in orbit, and the list of jobs beside the planner. A job keeps its own card (trip-page.js), under the same drop-downs.
   Everything shown comes from the real path (own-trip.js, own-far.js, moonlets.js, ways.js), so what is planned here is what is flown. Looking changes nothing; only Go does. No random numbers. */
let _pln={who:null,to:'moon',way:'stay',then:'past',next:null,win:0,speed:'least',step:null,shift:0,wait:null,stay:3,soon:false,fly:null,low:null,far:null,pass:null,brake:'air',look:'whole',play:null}, _plnNow=null, _plnRun=0;
const _plans=new Map(), _plnFast=new Map();
const PLAN_NEW={id:'new',kind:'capsule',name:'A ship not built yet',plan:true,bodyId:'earth',crewId:null,orbit:{band:'low',inclination:28.5},resources:{fuel:1e9,rendezvousDv:0,dry:5,ve:3100,tank:0,eng:null}};
const PLAN_KM=[['mercury','venus','mars'],['belt'],['jupiter','saturn','uranus','neptune','pluto']], plnFar=to=>to!=='moon'&&to!=='earth', plnWorld=to=>MOONLETS[to]?moonletHome(to):to;
/* Who is asked. */
const plnShips=()=>orbitAssetList().filter(a=>!ownWhy(a)), plnJobs=()=>(m=>MISSIONS.concat(m&&!MISSIONS.some(x=>x.id===m.id)?m:[]))(jobInHand()).filter(m=>jobGoes(m)&&(m.id===state.activeMission||state.rep>=m.minRep&&missionTechMet(m)));
function plnWho(){ const m=jobInHand(); if(_pln.who==='job'&&!m) _pln.who=null; if(_pln.who&&_pln.who!=='job'&&_pln.who!=='new'&&!plnShips().some(a=>a.id===_pln.who)) _pln.who=null; if(!_pln.who) _pln.who=m?'job':(plnShips()[0]||{id:'new'}).id; return _pln.who; }
const plnShip=()=>{ const k=plnWho(); return k==='job'?null:k==='new'?PLAN_NEW:orbitAssetById(k); };
/* What can be done at a world. */
function plnWays(a,to){
  if(to==='earth') return ORBIT_BAND_ORDER.filter(b=>a.plan||b!==a.orbit.band).map(b=>['band:'+b,`Orbit ${orbKm(OC_BANDS[b])} up`]); const n=ownPlace(to), moon=!!MOONLETS[to]; if(moon) return [['stay',`Into orbit round ${n}, to stay`],['back',`Into orbit round ${n}, and home`],['hit',`Straight into ${n}`]];
  const out=[['stay',`Into orbit round ${n}, to stay`],['back',`Into orbit round ${n}, and home`]]; if(to==='moon'||ownFarWays(to).includes('round')) out.push(['round',`Fly past ${n} and come home`]); out.push(['past',`Fly past ${n} and on`]); if(to!=='moon'&&plnNexts(to).length) out.push(['sling',`Slingshot at ${n}, on to another world`]); out.push(['hit',`Straight into ${n}`]); return out;
}
const plnNexts=a=>Object.keys(TRIP_TO).filter(b=>b!==a&&slingFirst(b).includes(a));
/* Bring the choices in line with one another. */
function plnFix(a){
  const G=_pln, W=plnWays(a,G.to); if(!W.some(w=>w[0]===G.way)) G.way=W[0][0]; if(G.way==='sling'){ const N=plnNexts(G.to); if(!N.includes(G.next)) G.next=N.includes('jupiter')&&G.to!=='jupiter'?'jupiter':N.includes('saturn')?'saturn':N[0]; if(!/^(past|stay|hit)$/.test(G.then)) G.then='past'; } G.stay=clampA(Math.round(+G.stay||0),1,300); return G;
}
/* For a ship not built yet: the round orbit that lies best for that way out. */
function plnPark(W){ const pole=[0,0,1], s=ocUnit(W), n=ocUnit(ocMix(pole,s,-ocDot(pole,s))), p=ocCross(n,s), r=FM_RE+185000; return {t:ocNow(),b:'earth',p:ocTimes(p,r),v:ocTimes(ocCross(n,p),Math.sqrt(FM_MU/r))}; }
function plnMoonPark(){ const t=ocNow(), n=ocUnit(ocCross(worldMoon(t),moonV(t))), p=ocUnit(ocCross(n,[1,0,0])), r=FM_RE+185000; return {t,b:'earth',p:ocTimes(p,r),v:ocTimes(ocCross(n,p),Math.sqrt(FM_MU/r))}; }

/* --- the dates and the speeds --- */
function plnDates(a){
  const G=_pln, to=plnWorld(G.to), s=a.plan?null:ownOrbit(a), way=MOONLETS[G.to]&&G.way==='hit'?'stay':G.way; if(G.way==='sling') return slingDates(to,G.next,G.then==='stay',5); return ownDates(s,to,way,{count:5,air:airLeft(a),fuel:a.plan?undefined:ocLeft(a),brake:way!=='round'&&G.brake==='air'&&ownBrakes(a,to)});
}
/* Every trip of one day, from the least fuel to the shortest. */
function plnSpeeds(a,day){
  const G=_pln, to=plnWorld(G.to), moon=!!MOONLETS[G.to], one=/^(past|hit)$/.test(G.way)&&!moon, W=TRIP_TO[to], stop=one||G.way==='round'?0:G.brake==='air'&&ownBrakes(a,to)&&!moon?.12:1; return tripChoices(day,{to,kind:OWN_FAR_KIND[moon&&G.way==='hit'?'stay':G.way],go:1,stop,home:1});
}
/* The stay there set by hand: the best way home after it. */
function plnWait(t,wait){
  const to=tripTo(t), W=TRIP_TO[to], w=Math.round(clampA(wait,W.wait[0],W.wait[1])/5)*5, q=tripRow('b',t.abs+t.out+w,to); let k=-1; for(let i=0;i<q.go.length&&tripDays(W.back,i)<=W.home;i++) if(q.stop[i]<=W.entry&&q.go[i]<3e4&&(k<0||q.go[i]<q.go[k])) k=i; if(k<0) return null; const back=tripDays(W.back,k); return Object.assign({},t,{wait:w,back,days:t.out+w+back,home:Math.round(q.go[k]),need:t.leave+t.stop+Math.round(q.go[k])});
}
/* What the sliders say, as ownOffer and ownFarOffer want it. */
function plnTune(a,to){
  const G=_pln, R=plnRanges(a,to), o={}; for(const k in R) if(G[k]!=null&&/^(low|far|pass)$/.test(k)) o[k]=clampA(+G[k],R[k].min,R[k].max)*1000; const ball=farBall(to); if(o.low!=null&&o.far!=null) o.far=Math.max(o.far,o.low); return Object.assign(G.brake==='engine'?{engine:true}:{},plnShape(to,o,ball));
}
function plnShape(to,o,ball){
  const G=_pln, q={}; if(to==='moon'){ if(o.low!=null) q.low=o.low; if(o.pass!=null) q.pass=ball+o.pass; if(G.fly) q.fly=G.fly; return q; } if(MOONLETS[to]){ if(o.low!=null) q.moonLow=ball+o.low; return q; }
  const S=G.way==='sling', K=S?['nextLow','nextFar','nextPass']:['low','far','pass']; if(o.low!=null||o.far!=null){ const D=plnOrbit(to), low=o.low!=null?ball+o.low:D.low, far=Math.max(low,o.far!=null?ball+o.far:D.far); q[K[0]]=low; if(G.way!=='back') q[K[1]]=far; } if(o.pass!=null) q[K[2]]=ball+o.pass; return q;
}
/* The orbit it goes into when nothing is asked, m from the middle. */
const plnOrbit=to=>{ const W=TRIP_TO[to]; return {low:W.r,far:2*W.a-W.r}; };
/* The sliders that mean something for this trip: {key: {name, min, max, now, unit}}; heights in km over the ground. */
function plnRanges(a,to){
  const G=_pln, R={}, way=G.way==='sling'?G.then:G.way, km=m=>Math.round(m/1000), moon=!!MOONLETS[to], ball=farBall(to), add=(k,name,min,max,now)=>{ R[k]={name,min:Math.round(min),max:Math.round(max),now:Math.round(now)}; };
  if(to==='moon'){ if(way==='stay'||way==='back') add('low','Height of the orbit',60,way==='back'?300:400,MOON_LOW/1000); else if(way!=='hit') add('pass','Height it passes at',way==='round'?250:60,way==='round'?2300:4e4,way==='round'?500:900); return R; }
  if(moon){ if(way!=='hit') add('low','Height of the orbit',(MOONLET_UP[to]||1e5)/1000*.6,km(Math.min(FAR_PULL[to]*.25,ball*3)),(moonletLow(to)-ball)/1000); return R; }
  const D=plnOrbit(to), air=G.brake==='air'&&ownBrakes(a,to); if(way==='stay'){ const lo=Math.max(farBall(to)*.02,to==='saturn'?8.2e7:wayFloor(to)-ball+7e4); add('low','Lowest point of the orbit',km(lo),km(Math.min(FAR_PULL[to]*.1,D.far*1.5)-ball),km((air&&DEEP_AT[to]&&DEEP_AT[to].up||D.low)-ball)); add('far','Highest point of the orbit',km(lo),km(Math.min(FAR_PULL[to]*.25,D.far*5)-ball),km(D.far-ball)); }
  else if(way==='back'&&to!=='mars') add('low',D.far<=D.low?'Height of the orbit':'Lowest point of the orbit',km(D.low*.75-ball>1e5?D.low*.75-ball:1.5e5),km(D.low*2.5-ball),km((air&&DEEP_AT[to].up||D.low)-ball)); else if(way==='past'||way==='round') add('pass','How near it passes',km(Math.max(wayFloor(to)-ball+7e4,(wayNear(to)||0)-ball)),km(FAR_PULL[to]*.1),km((wayNear(to)||TRIP_TO[to].r)-ball)); return R;
}

/* --- one plan --- */
const plnKey=(a,x)=>JSON.stringify([a.id,absDay(),a.path?[a.path.t,a.path.p[0]]:0,a.plan?0:Math.round(ocLeft(a)),airLeft(a),_pln.to,_pln.way,_pln.then,_pln.next,_pln.stay,_pln.soon,_pln.fly,_pln.low,_pln.far,_pln.pass,_pln.brake,x]);
function plnTry(a,trip){
  const G=_pln, end=G.way==='sling'?G.next:G.to, world=plnWorld(G.to), key=plnKey(a,trip); return tripKeep(_plans,key,()=>{ const o=plnTune(a,end); let O=null, args=null; try{
    if(G.to==='moon'){ args=Object.assign({stayFor:G.stay,soon:G.soon&&!a.plan},o); O=ownOffer(a,G.way,Object.assign({},args,a.plan?{from:plnMoonPark()}:null)); }
    else { args=Object.assign({to:world,trip},MOONLETS[G.to]?{moon:G.to}:null,o,G.way==='sling'?{then:G.then}:null); let from=null; if(a.plan){ const L=farLambert('earth',trip.abs*OC_DAY,world,(trip.abs+trip.out)*OC_DAY); from=L&&plnPark(L.out); } O=ownFarOffer(a,world,G.way,trip,args.moon||null,Object.assign({},args,from?{from}:null)); }
  }catch(e){ console.warn('Planner',e); } if(!O) return {bad:'No way there was found.',args}; O.args=args; O.trip=trip||null; if(a.plan&&O.P){ delete O.bad; delete O.warn; delete O.note; } return O; },60);
}
/* The plan on the screen: {a, dates, trip, speeds, i, O}. */
function plnMake(a){
  const G=plnFix(a), V={a}; if(G.to==='earth') return V; if(G.to==='moon'){ if(G.speed==='least'||G.way==='round') G.fly=null; else if(G.speed==='mid') G.fly=G.way==='stay'||G.way==='back'?2.4:2.1; else if(G.speed==='fast') G.fly=tripKeep(_plnFast,plnKey(a,'moon'),()=>{ for(const f of [1.3,1.6,1.9,2.2,2.5]){ G.fly=f; const O=plnTry(a,null); if(O.P&&!O.bad) return f; } return null; },40); V.O=plnTry(a,null); return V; }
  V.dates=plnDates(a); if(!V.dates.length){ V.O={bad:G.way==='sling'?'The planets do not stand well for that swing in the years ahead.':'No good day was found in the years ahead.'}; return V; } G.win=clampA(G.win|0,0,V.dates.length-1); let t=V.dates[G.win]; const day=t.abs;
  if(G.way!=='sling'){ const d=Math.max(tripGrid(absDay()+2),tripGrid(day)+G.shift); let L=plnSpeeds(a,d); if(G.shift&&L.length) t=L.reduce((x,y)=>y.need+y.days*TRIP_DAY_WORTH<x.need+x.days*TRIP_DAY_WORTH?y:x); if(!L.length&&G.shift){ V.O={bad:'No way there leaves on that day.'}; V.day=d; return V; } /* from the least fuel to the shortest */ L=L.filter(x=>x.need<(TRIP_TO[plnWorld(G.to)].much||2e4)*1.3&&x.days<=t.days&&x.need>=t.need-600); V.speeds=L; V.i=G.speed==='own'&&G.step!=null?clampA(G.step,0,Math.max(0,L.length-1)):-1;
    if(G.speed==='own'&&L[V.i]) t=L[V.i]; else if(G.speed==='mid'&&L.length>2){ const lo=L[0].days, hi=L[L.length-1].days, mid=(lo+hi)/2; V.i=L.reduce((b,x,i)=>Math.abs(x.days-mid)<Math.abs(L[b].days-mid)?i:b,0); t=L[V.i]; } else if(G.speed==='fast'&&L.length){ V.i=plnFastest(a,L,t); if(V.i>=0) t=L[V.i]; }
    if(G.way==='back'&&G.wait!=null){ const x=plnWait(t,G.wait); if(x) t=x; else { V.O={bad:'No way home leaves after that many days there.'}; V.trip=t; return V; } } }
  V.trip=t; V.O=plnTry(a,t); return V;
}
/* The shortest trip that the tanks and the air allow. For a ship not built yet: the shortest for half as much again as the least. */
function plnFastest(a,L,t){ return tripKeep(_plnFast,plnKey(a,[t.abs,'fast']),()=>{ if(a.plan){ let i=-1; L.forEach((x,k)=>{ if(x.need<=t.need*1.5) i=k; }); return i; } const have=ocLeft(a); let n=0; for(let i=L.length-1;i>=0&&n<7;i--){ if(L[i].leave*.75+L[i].stop+L[i].home>have) continue; n++; const O=plnTry(a,L[i]); if(O.P&&!O.bad) return i; } return -1; },40); }

/* --- the form --- */
function plnSet(x,quick){
  const G=_pln; if('to' in x||'way' in x||'who' in x||'then' in x||'next' in x) Object.assign(G,{low:null,far:null,pass:null,wait:null,step:null,shift:0,win:0},'to' in x||'way' in x?{speed:'least',fly:null}:null); if('win' in x) Object.assign(G,{shift:0,step:null}); if('speed' in x&&x.speed!=='own') G.step=null; Object.assign(G,x); G.play=null; _plnRun++; if(worldView){ worldView.sideKey=null; if(!quick) plnLook(G.look); worldShow(true); } return true;
}
function plnPick(k){ if(k.startsWith('job:')){ const id=k.slice(4); _pln.who='job'; if(id!==state.activeMission) return worldJob(id); worldSide('plan'); return true; } return plnSet({who:k}); }
const plnOpts=(L,cur)=>L.map(([id,t])=>`<option value="${esc(id)}"${id===cur?' selected':''}>${esc(t)}</option>`).join(''), plnField=(id,label,opts,js,off)=>`<label class="pln-pick" for="${id}"><span>${label}</span><select id="${id}"${off?' disabled':''} onchange="${js}">${opts}</select></label>`;
function plnPlaces(cur){ const one=k=>[k,TRIP_TO[k].name], rows=ks=>ks.flatMap(k=>[one(k)].concat(moonletsOf(k).map(m=>[m,'– '+moonletName(m)]))); return `<optgroup label="Near home">${plnOpts([['earth','Another orbit of the Earth'],['moon','The Moon']],cur)}</optgroup>`+[['The inner planets',PLAN_KM[0]],['The belt',PLAN_KM[1]],['The outer worlds and their moons',PLAN_KM[2]]].map(([t,k])=>`<optgroup label="${t}">${plnOpts(rows(k),cur)}</optgroup>`).join(''); }
function plannerHTML(){
  const who=plnWho(), jobs=plnJobs(), ships=plnShips(), m=jobInHand(), G=_pln, a=plnShip(), grp=(t,L)=>L.length?`<optgroup label="${t}">${plnOpts(L,who==='job'?'job:'+(m&&m.id):who)}</optgroup>`:'';
  const top=plnField('plnWho','Ship or job',grp('Ships in orbit',ships.map(x=>[x.id,x.name]))+grp('Jobs',jobs.map(x=>['job:'+x.id,x.name]))+grp('Only planning',[['new',PLAN_NEW.name]]),'plnPick(this.value)');
  if(!a){ const k=tripKind(m), to=k?tripWorld(m):'moon', w=k?null:moonTrip(m); return top+plnField('plnTo','Fly to',plnOpts([[to,k?TRIP_TO[to].name:'The Moon']],to),'',true)+plnField('plnWay','What happens there',plnOpts([['x',JOB_WAYS(w||{land:m.profile.some(l=>l.by==='descent')&&k==='round',stay:k==='round',home:k!=='oneway'})]],'x'),'',true)+'<p class="dim">The job says where it goes and what it does there.'+(k?' The day and the length of the trip are yours.':'')+'</p>'; }
  plnFix(a); let h=top+plnField('plnTo','Fly to',plnPlaces(G.to),'plnSet({to:this.value})')+plnField('plnWay',G.to==='earth'?'New orbit':'What happens there',plnOpts(plnWays(a,G.to),G.way),'plnSet({way:this.value})');
  if(G.way==='sling') h+=plnField('plnNext','Then on to',plnOpts(plnNexts(G.to).map(b=>[b,TRIP_TO[b].name]),G.next),'plnSet({next:this.value})')+plnField('plnThen','And there',plnOpts([['past','Fly past and on'],['stay','Into orbit, to stay'],['hit','Straight into it']],G.then),'plnSet({then:this.value})');
  if(G.to==='earth') return h; const V=_plnNow||{}; if(G.to==='moon'){ if(!a.plan) h+=plnField('plnWin','Leave',plnOpts([['0','When it is cheapest'],['1','As soon as the fuel allows']],G.soon?'1':'0'),"plnSet({soon:this.value==='1'},true)"); } else if(V.dates&&V.dates.length) h+=plnField('plnWin','Leave about',V.dates.map((t,i)=>`<option value="${i}"${i===G.win?' selected':''}>${dayToDate(t.abs)}, ${fI(t.need)} m/s</option>`).join(''),'plnSet({win:+this.value},true)');
  if(G.way!=='sling'&&!(G.to==='moon'&&G.way==='round')) h+=plnField('plnSpeed','Speed',plnOpts([['least','Least fuel'],['mid','In between'],['fast',a.plan?'Fast, for half as much fuel again':'As fast as the tanks allow'],['own','My own choice']],G.speed),'plnSet({speed:this.value},true)'); const end=G.way==='sling'?G.next:plnWorld(G.to); if(plnFar(G.to)&&!MOONLETS[G.to]&&ownBrakes(a,end)&&/^(stay|back)$/.test(G.way==='sling'?G.then:G.way)) h+=plnField('plnBrake','Slow down',plnOpts([['air','In the air there'],['engine','With the engine']],G.brake),'plnSet({brake:this.value},true)'); return h;
}
/* A slider over a wide range of heights moves by equal shares, not by equal steps. */
const plnSpot=(r,v)=>Math.round(100*Math.log(clampA(v,r.min,r.max)/r.min)/Math.log(r.max/r.min)), plnAt=(r,x)=>{ const v=r.min*Math.pow(r.max/r.min,x/100), k=Math.pow(10,Math.max(0,Math.floor(Math.log10(v))-1)); return clampA(Math.round(v/k)*k,r.min,r.max); };
const plnKm=k=>k<1e6?`${fI(Math.round(k))} km`:`${(k/1e6).toFixed(2)} million km`;
/* While it is dragged only its own words change; the plan is made again when it is let go. */
function plnSlide(k,x){ const a=plnShip(), G=_pln, e=$('plnT_'+k); let v=+x, say=''; const R=/^(low|far|pass)$/.test(k)&&plnRanges(a,G.way==='sling'?G.next:G.to)[k]; if(R){ v=plnAt(R,v); say=plnKm(v); } else say=k==='shift'?plnShift(v):k==='step'?(t=>t?plnLong(t):'')((_plnNow&&_plnNow.speeds||[])[v]):`${v} days`; if(e) e.textContent=say; return v; }
const plnShift=v=>v?`${Math.abs(v)} days ${v<0?'earlier':'later'}`:'on the best day', plnLong=t=>`${fI(t.back?t.days:t.out)} days ${t.back?'away':'on the way'}, about ${fI(t.need)} m/s`;
function plnTuneHTML(V){
  const G=_pln, a=V.a, out=[], bar=(k,name,min,max,step,val,say,js,ends)=>out.push(`<label class="trip-lab" for="pln_${k}">${name}: <b id="plnT_${k}">${say}</b></label><input id="pln_${k}" type="range" min="${min}" max="${max}" step="${step}" value="${val}" oninput="plnSlide('${k}',this.value)" onchange="${js}">${ends?`<p class="trip-ends"><span>${ends[0]}</span><span>${ends[1]}</span></p>`:''}`);
  if(G.to==='earth') return ''; if(G.speed==='own'&&V.speeds&&V.speeds.length>1) bar('step',V.speeds[0].back?'Length of the trip':'Time on the way',0,V.speeds.length-1,1,Math.max(0,V.i),plnLong(V.speeds[Math.max(0,V.i)]),"plnSet({step:+this.value},true)",['Less fuel','Sooner']); if(G.to==='moon'&&G.way!=='round'&&G.speed==='own'){ const f=G.fly||(G.way==='stay'||G.way==='back'?2.9:2.65); bar('fly','Time on the way',1.2,5,.1,f,f+' days',"plnSet({fly:+this.value},true)"); }
  if(plnFar(G.to)&&G.way!=='sling'&&V.dates&&V.dates.length) bar('shift','Leave',-60,60,5,G.shift,plnShift(G.shift),"plnSet({shift:+this.value,step:null},true)",['Earlier','Later']); if(G.to==='moon'&&G.way==='back') bar('stay','Days there',1,60,1,G.stay,G.stay+' days',"plnSet({stay:+this.value},true)"); if(plnFar(G.to)&&G.way==='back'&&V.trip){ const W=TRIP_TO[plnWorld(G.to)].wait; bar('wait','Days there',W[0],W[1],5,V.trip.wait,V.trip.wait+' days',"plnSet({wait:+this.value},true)"); }
  const R=plnRanges(a,G.way==='sling'?G.next:G.to); for(const k in R){ const r=R[k], v=G[k]==null?r.now:G[k]; bar(k,r.name,0,100,1,plnSpot(r,v),plnKm(v),`plnSet({${k}:plnSlide('${k}',this.value)},true)`); } if(!out.length) return ''; const own=['low','far','pass','wait','fly'].some(k=>G[k]!=null&&!(k==='fly'&&G.speed!=='own'))||G.shift;
  const note=G.way==='back'&&G.to==='mars'?'<p class="dim">The orbit round Mars is chosen so that the way home lies in it.</p>':G.way==='round'&&G.pass==null&&plnFar(G.to)?'<p class="dim">Left alone, it passes at the height that turns its path for home.</p>':''; return `<details data-fold="pln-tune" open><summary>Fine tuning</summary>${out.join('')}${note}${own?`<p>${orbBtn('Back to the usual','plnSet({low:null,far:null,pass:null,wait:null,shift:0,fly:null},true)')}</p>`:''}</details>`;
}

/* --- what it asks --- */
const plnRow=(k,x,bad)=>`<div${bad?' class="bad"':''}><dt>${k}</dt><dd>${x}</dd></div>`;
function plnFactsHTML(V){
  const G=_pln, a=V.a, O=V.O||{}, P=O.P; if(G.to==='earth'){ const b=G.way.slice(5); if(a.plan) return '<p>A new ship can be launched into that orbit straight away.</p>'; const cost=orbitRelocationCost(a,{band:b,inclination:a.orbit.inclination}), left=ocLeft(a)-cost, F=ocFigures(ocPathOf(a)); return `<p class="cmp-verdict" style="border-color:var(${left<0?'--bad':'--ok'})">${left<0?`${fI(Math.ceil(-left))} m/s short.`:'It can go there.'}</p><dl class="job-facts">${plnRow('Now',`${orbKm(F.peri)} to ${orbKm(F.apo)} up`)}${plnRow('It takes',fI(Math.round(cost))+' m/s')}${plnRow('In the tanks',fI(Math.floor(ocLeft(a)))+' m/s')}</dl><div class="page-actions"><button class="btn primary" type="button" ${left<0?'disabled':''} onclick="ownMove('${esc(a.id)}','${b}')">Go</button></div>`; }
  const say=O.bad||O.warn||(a.plan?'This is what a new ship would need.':'It can go.'), col=O.bad?'--bad':O.warn?'--warn':'--ok', verdict=`<p class="cmp-verdict" role="status" style="border-color:var(${col})">${esc(say)}</p>`; if(!P) return verdict;
  const D=t=>dayToDate(Math.floor(t/OC_DAY)), ev=P.ev, at=k=>ev.find(e=>e.k===k), w=P.what, last=w.next||w, n=ownPlace(G.to), end=at('hit')||at('moor')||(G.way==='sling'?{t:P.at}:at('stop')||ev.filter(e=>e.k==='pass').pop()||{t:P.at}), done=P.open||w.hit||last.hit?end.t:P.home, now=ocNow(), row=plnRow, days=x=>x<3?x.toFixed(1)+' days':x<900?fI(Math.round(x))+' days':`${(x/365.25).toFixed(1)} years`;
  const go=at('go')||ev[0], time=[row('Leaves the Earth',D(go.t)),O.loop?row('First burn',D(ev[0].t)):'',G.way==='sling'?row('Swings past '+n,D(P.swing)):'',row(last.hit||w.hit?'Hits '+ownPlace(G.way==='sling'?G.next:G.to):`${last.stay||w.moon?'In orbit round':'Passes'} ${ownPlace(G.way==='sling'?G.next:G.to)}`,D(end.t)),at('leave')?row('Leaves for home',D(at('leave').t)):'',P.open||w.hit||last.hit?'':row('Home',D(P.home)),row('On the way',days((end.t-go.t)/OC_DAY)),row('All in all',`${days((done-now)/OC_DAY)} from now`)].join('');
  const burns=ev.filter(e=>e.dv), names={go:'Burn for '+n,pass:'Burn as it passes'}, sum=moonNeed(ev), have=a.plan?0:ocLeft(a), X=Object.assign({},P,{id:'plan'}), nm=e=>names[e.k]||moonSay(X,e.k).name, bar=a.plan?'':`<div class="pln-bar" role="img" aria-label="${fI(Math.round(sum))} of ${fI(Math.round(have))} m/s used"><i style="width:${clampA(sum/Math.max(1,have)*100,1,100).toFixed(1)}%${sum>have?';background:var(--bad)':''}"></i></div>`, boil=a.plan?0:Math.max(0,have-sum-Math.max(0,O.left));
  const fuel=`<h4>Fuel</h4>${bar}<dl class="job-facts">${burns.map(e=>row(nm(e),fI(Math.round(e.dv))+' m/s')).join('')}${row('<b>Together</b>',`<b>${fI(Math.round(sum))} m/s</b>`)}${a.plan?row('A ship that burns like most',`${(100*(1-Math.exp(-sum/3100))).toFixed(0)}% of it fuel`):row('In the tanks',fI(Math.floor(have))+' m/s')+(boil>5?row('Boils away on the way',fI(Math.round(boil))+' m/s'):'')+row(O.left>=0?'Left at the end':'Missing',fI(Math.floor(Math.abs(O.left)))+' m/s',O.left<OWN_SPARE)+(plnTons(a,ev)?row('Fuel burned',plnTons(a,ev)):'')}</dl>${a.plan?'':pumpGoHTML(a)}`;
  const span=(done-now)/OC_DAY, air=airLeft(a), life=a.plan?`<h4>Life support</h4><dl class="job-facts">${row('Food, water and air for each person',`${lifeSupport({crew:1,days:Math.ceil((done-go.t)/OC_DAY)},state.eclss).consumables.toFixed(1)} t`)}</dl>`:a.crewId?`<h4>Life support</h4><div class="pln-bar"><i style="width:${clampA(span/Math.max(1,air)*100,1,100).toFixed(1)}%${span>air?';background:var(--bad)':''}"></i></div><dl class="job-facts">${row('Aboard for '+(a.resources.seats||1),`${fI(air)} days`)}${row(P.open?'Used by then':'Needed',`${fI(Math.ceil(span))} days`,span>air)}${row('Left',`${fI(Math.max(0,Math.floor(air-span)))} days`)}</dl>`:'<h4>Life support</h4><p class="dim">Nobody is aboard, so it needs none.</p>';
  const odds=a.plan?null:tripKeep(_plnFast,'odds'+plnKey(a,Math.round(span/50)),()=>ownOdds(a,burns.length>2?3:2,Math.max(4,span)),40), pc=x=>x>.995?'over 99%':Math.round(x*100)+'%';
  const short=`<p>${a.plan?`Needs ${fI(Math.round(sum))} m/s`:`Uses ${fI(Math.round(sum))} of ${fI(Math.floor(have))} m/s`}. ${days((end.t-go.t)/OC_DAY)} on the way there${P.open||w.hit||last.hit?'':`, ${days((P.home-go.t)/OC_DAY)} away`}.</p>`;
  return `${verdict}${short}${G.way==='sling'?'':goalPlanHTML(plnWorld(G.to),G.way,goalSeats(a),a.plan,{b:G.to,f:a.resources&&a.resources.lander&&a.resources.lander.f})}${O.note?`<p class="dim">${esc(O.note)}</p>`:''}<div class="page-actions">${a.plan?'':`<button class="btn primary" type="button" ${O.bad?'disabled':''} onclick="plnGo()">${O.warn&&!O.bad?'Go anyway':'Go'}</button>`}<button class="btn" type="button" onclick="plnPlay()">${G.play!=null?'Stop':'Watch it'}</button></div><h4>Time</h4><dl class="job-facts">${time}</dl>${fuel}${life}<h4>There</h4><dl class="job-facts">${plnThere(P,O).join('')}${odds?row('The engine lasts',pc(odds.engine))+(a.crewId?row('The air supply lasts',pc(odds.air)):''):''}</dl>`;
}
/* Tonnes burned, from the rocket equation. */
function plnTons(a,ev){ const dry=ocDry(a), ve=ocVe(a), have=ocLeft(a), sum=moonNeed(ev); if(!(have>0)||sum>have) return ''; const t=dry*(Math.exp(have/ve)-Math.exp((have-sum)/ve)); return t>.05?`${t.toFixed(1)} t`:''; }
/* The world it comes to: how near, how fast, the orbit there, how fast it comes home. */
function plnThere(P,O){
  const out=[], w=P.what, km=m=>worldFar(Math.max(0,m)), kms=v=>`${(v/1000).toFixed(1)} km/s`, name=b=>b==='moon'?'the Moon':MOONLETS[b]?moonletName(b):TRIP_TO[b]?TRIP_TO[b].name:'the Earth';
  for(const e of P.ev) if(e.k==='pass'||e.k==='hit'){ const s=moonLegAt(P,e.t-1), R=farBall(s.b); out.push(e.k==='hit'?plnRow('It hits the ground at',kms(ocLen(s.v))):plnRow(`Passes ${name(s.b)} at`,`${km(ocLen(s.p)-R)}, ${kms(ocLen(s.v))}`)); }
  const k=P.ev.filter(e=>/^(stop|lift|moor)$/.test(e.k)&&(w.home?e.k!=='lift'||!P.ev.some(x=>x.k==='away'&&x.t<e.t):true)).pop(); if(k){ const s=moonLegAt(P,k.t+1), o=moonShape(s), R=farBall(s.b); out.push(plnRow('Orbit round '+name(s.b),Math.abs(o.far/o.near-1)<.01?km(o.near-R)+' up':`${km(o.near-R)} to ${km(o.far-R)} up`),plnRow('One lap',orbTime(o.lap))); }
  const far=P.ev.find(e=>/^(stop|pass|hit)$/.test(e.k)), d=far&&ocLen(moonPlace(P,far.t)); if(d>1e9) out.push(plnRow('A word takes',marsWord(d-FM_RE))); if(!P.open&&!w.hit&&w.home){ const s=moonLegAt(P,P.home); out.push(plnRow('Comes into the air at',kms(ocLen(s.v)))); } return out;
}

/* --- on the map --- */
/* The offer whose path is on the map, or null. */
const plnShown=()=>planDrawn()&&(plnWho()==='job'?_trip.play==null&&jobPath():_plnNow&&_plnNow.O&&_plnNow.O.P)||null;
const PLN_LOOKS=[['whole','The whole way'],['leave','Leaving'],['there','Arriving']];
function plnMoments(P){ const go=P.ev.find(e=>e.k==='go')||P.ev[0], hit=P.ev.find(e=>e.k==='hit'), end=P.open||hit?(hit||P.ev[P.ev.length-1]).t+(hit?0:P.ev.some(e=>e.k==='pass')&&P.open?60*OC_DAY:0):P.home, there=P.what.way==='sling'?P.swing:(P.ev.find(e=>/^(stop|pass|hit)$/.test(e.k))||{t:P.at}).t; return {first:P.ev[0].t,go:go.t,there,end}; }
/* The camera for one part of the trip. */
function plnLook(k){
  const V=worldView, P=plnShown(); _pln.look=k; if(!V||!V.gl||V.flat) return; if(!P){ if(plnWho()!=='job'||tripMissionBase()) worldPick(plnWho()==='job'?'sun':plnFar(_pln.to)?'sun':'earth'); return; } const far=!!farOf(P)||P.what.way==='sling', b=P.to||'moon', at=(id,km)=>{ if(V.id!==id) worldPick(id); V.want=km; V.side='plan'; };
  if(k==='leave') at('earth',P.ev[0].k==='rise'?9e5:6e4); else if(k==='there'){ const s=moonLegAt(P,plnMoments(P).there+60), o=moonShape(s), R=Math.min(Number.isFinite(o.far)?o.far:o.near*6,FAR_PULL[b]||MOON_PULL)/1000; at(b==='moon'?'moon':b,Math.max(farBall(b)/1000*4,R*3)); } else if(far){ const ids=[P.to].concat(P.what.next?P.what.next.to:[]); at('sun',Math.max(1.3,...ids.map(i=>ORBITAL_ELEMENTS[i].a))*WORLD_AU/1000*3.4); V.pitch=1.05; } else { at('earth',1.25e6); V.pitch=1.05; }
}
function plnTime(P){ const M=plnMoments(P); if(_pln.play!=null){ return _pln.look==='leave'?M.first-600+(M.go+2*OC_DAY-M.first)*_pln.play:_pln.look==='there'?M.there+(_pln.play-.4)*(farOf(P)?40:1.5)*OC_DAY:M.go+(M.end-M.go)*_pln.play; } return _pln.look==='there'?M.there:_pln.look==='leave'?M.first:M.go; }
/* Its path: what worldPaths() draws. Leaving and arriving show each leg in the frame of the world it goes round. The whole way is one line in one frame, the Sun's or the Earth's, so that its pieces join. */
const _plnLines=new WeakMap();
function plnLines(P){
  const mid=_pln.look!=='whole'?null:farOf(P)||P.what.way==='sling'?'sun':'earth'; let L=_plnLines.get(P); if(!L) _plnLines.set(P,L={}); if(L[mid]) return L[mid]; const M=plnMoments(P), n=P.legs.length, back=(P.ev.find(e=>/^(leave|away|trim)$/.test(e.k))||P.ev.find(e=>e.k==='pass')||{t:Infinity}).t; all=P.legs.map((l,i)=>{ const carry=mid&&l.b!==mid&&!(mid==='sun'&&l.b==='earth'), o=moonShape(l), next=i+1<n?P.legs[i+1].t:Math.max(M.end,P.open?l.t+(Number.isFinite(o.lap)?o.lap:1200*OC_DAY):l.t), span=Math.min(next-l.t,Number.isFinite(o.lap)&&l.b!=='sun'&&!carry?o.lap:Infinity,l.b==='sun'?planetPeriodDays('pluto')*OC_DAY:Infinity); if(!(span>1)) return null; const c=l.t>=back-1?PLAN_BACK:PLAN_OUT;
    return {n:'plan#'+(carry?mid:l.b)+i,c,b:carry?mid:l.b,key:[mid,l.t,l.p[0],l.v[0],span].join(),pts:()=>{ const N=l.b==='sun'?480:300, free=Object.assign({},l,{turn:null}), near=l.b!=='sun'&&o.now<0?Math.min(-o.now,span):null, out=[]; for(let k=0;k<=N;k++){ const x=k/N, q=l.b==='sun'||Number.isFinite(o.lap)&&o.e<.6?span*x:Number.isFinite(o.lap)&&span>=o.lap*.999&&!carry?span*(x<.5?.5*Math.pow(2*x,3):1-.5*Math.pow(2-2*x,3)):near==null?span*x*x*x:near>=span?span*(1-Math.pow(1-x,3)):x<.5?near*(1-Math.pow(1-2*x,3)):near+(span-near)*Math.pow(2*x-1,3); { const te=l.t+q, p=moonOn(free,te).p; out.push(carry?ocLess(ocMix(worldBody(l.b,te),p,1),worldBody(mid,te)):p); } } return out; }}; }).filter(Boolean); return L[mid]=all;
}
function plnMarks(P,t){
  const V=worldView, wide=V.dist>3e6, out=[], local=V.at&&V.at.id, name=b=>b==='moon'?'the Moon':MOONLETS[b]?moonletName(b):TRIP_TO[b]?TRIP_TO[b].name:'the Earth', fix=te=>{ const s=moonLegAt(P,te); if(s.b!=='sun'&&s.b!=='earth'&&s.b===local) return q=>ocMix(worldBody(s.b,q),s.p,1); if(wide){ const p=ocLess(moonPlace(P,te),worldBody('sun',te)); return q=>ocMix(worldBody('sun',q),p,1); } const p=moonPlace(P,te); return ()=>p; }, put=(id,say,te,color)=>{ if(te>=t-1) out.push({id:'plan:'+id,name:say,group:'plan',kind:'plan',color,at:fix(te)}); }, D=te=>dayToDate(Math.floor(te/OC_DAY)); let n=0;
  for(const e of P.ev){ const b=moonLegAt(P,e.t-1).b; if(e.k==='rise'||e.k==='tilt'){ if(!wide) put(e.k,moonSay(P,e.k).name,e.t,PLAN_OUT); } else if(e.k==='go') put('go','Leave the Earth, '+D(e.t),e.t,PLAN_OUT); else if(e.k==='pass') put('pass'+n++,`${P.what.way==='sling'&&n===1?'Swing past':'Pass'} ${name(b)}, ${D(e.t)}`,e.t,PLAN_OUT); else if(e.k==='stop'||e.k==='moor') put(e.k,`${e.k==='moor'?'Into orbit round':'Reach'} ${name(b)}, ${D(e.t)}`,e.t,PLAN_OUT); else if(e.k==='hit') put('hit',`Hit ${name(b)}, ${D(e.t)}`,e.t,'#ff7a70'); else if(e.k==='leave') put('leave','Leave for home, '+D(e.t),e.t,PLAN_BACK); else if(e.k==='home') put('home','Home, '+D(e.t),e.t,PLAN_BACK); }
  if(_pln.play!=null) out.push({id:'plan:ship',name:'The ship',group:'plan',kind:'plan',color:'#ffffff',at:q=>{ const s=moonLegAt(P,Math.min(q,P.home)); return s.b==='earth'?s.p:ocMix(worldBody(s.b,q),s.p,1); }}); return out;
}
function plnWhen(P,t){ return `${dayToDate(Math.floor(t/OC_DAY))}: ${_pln.play!=null?`day ${fI(Math.max(0,Math.floor((t-plnMoments(P).go)/OC_DAY)))} of the trip`:_pln.look==='there'?'as it arrives':_pln.look==='leave'?'as it leaves':'the day it leaves the Earth'}`; }
function plnPlay(){ if(_pln.play!=null){ _pln.play=null; _plnRun++; worldShow(true); return; } if(plnWho()==='job') jobPath(true); if(!plnShown()) return; const me=++_plnRun, t0=performance.now(); _pln.play=0; worldView.sideKey=null; worldShow(true); const step=t=>{ if(me!==_plnRun||!worldView) return; _pln.play=Math.min(1,Math.max(0,t-t0)/14000); if(_pln.play<1) requestAnimationFrame(step); else { _pln.play=null; worldView.sideKey=null; worldShow(true); } }; requestAnimationFrame(step); }

/* --- all of it --- */
function renderPlanner(V){
  const job=plnWho()==='job', a=plnShip(); _plnNow=job?null:plnMake(a); const drawn=!!V.gl&&!V.flat; setHTML($('wvForm'),plannerHTML()); setHTML($('wvTune'),job?'':plnTuneHTML(_plnNow)); setHTML($('wvFacts'),job?'':plnFactsHTML(_plnNow)); setHTML($('wvLooks'),!drawn||!plnShown()?'':`<div class="shop-tabs" role="group" aria-label="What the map shows">${PLN_LOOKS.map(([k,t])=>`<button type="button" class="${_pln.look===k?'on':''}" aria-pressed="${_pln.look===k}" onclick="plnSet({look:'${k}'})">${t}</button>`).join('')}</div>`);
}
/* Go: the plan on the screen, as it stands. */
function plnGo(){ const V=_plnNow, a=V&&V.a; if(!a||a.plan||!V.O||!V.O.args) return false; const r=ownGo(a.id,_pln.way,V.O.args); if(!r.ok){ announceAction(r.why); if(worldView){ worldView.sideKey=null; worldShow(true); } return false; } _pln.who=null; _plnNow=null; _plans.clear(); if(!moonGoTo(r.rec.id)) render(); return true; }
/* "Go somewhere", from anywhere: the planner, with this ship. */
function showGo(id,x){ const a=orbitAssetById(id); if(_orb&&_orb.id===id) orbKeep(); const why=ownWhy(a); if(why){ announceAction(why); return false; } if(modalOpen()) hideModal(); if(orbView) closeOrbit(true); if(!worldView&&!openWorld('earth')) return false; plnSet(Object.assign({who:id},x),true); worldSide('plan'); return true; }
