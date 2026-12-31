/* ---------- OV-X7a: down to the ground, on the screen ----------
   The lander aboard a ship of your own (hangar, Payload), the list of places with what each one costs, the landing by hand seen from outside, and the ground of every solid world from close by.
   ground.js is the only judge of the flight. While the player flies, V.land holds {L, S: where it is now, u: the orders}, and when the hands are let go the autopilot takes it from there: it comes down wherever that is. */
const GROUND_FUELS=[.5,1,1.5,2,3,4,5,6,8,10,12,15,20], GROUND_POINTS=[['back','Against its motion','1'],['forward','Along its motion','2'],['up','Straight up','3'],['north','North','4'],['south','South','5'],['east','East','6'],['west','West','7']];

/* --- in the hangar --- */
const groundOpen=()=>!!state.research.lunar_lander, groundFreight=f=>{ if(!f) return 0; const K=groundCraft(f); return (K.dry+K.fuel+K.gear)/1000; };
function groundChoose(f,k,v){
  if(k==='land') return v&&groundOpen()?{design:landerCopy(state.robot||ROBOT_STOCK),eng:'standard',prop:3,gear:false}:null; if(!f) return null; f=Object.assign({},f); if(k==='landEng'&&GROUND_ENGINES[v]) f.eng=v; else if(k==='landProp') f.prop=clampA(Math.round(Number(v)*10)/10||0,...GROUND_FUEL); else if(k==='landGear') f.gear=!!Number(v); else if(k==='landNew') f.design=landerCopy(state.robot||ROBOT_STOCK); return f;
}
const groundPack=f=>{ const K=groundCraft(f); return {f:plainRecord(f),t:(K.dry+K.fuel+K.gear)/1000}; };
function groundCardHTML(f,set,slide,row,off){
  if(!groundOpen()&&!f.land) return '<p class="dim">With Lunar Lander research it can carry a robot lander of your own.</p>'; const L=f.land, pick=(k,opts,cur)=>`<div class="shop-tabs" style="flex:1;margin:0">${opts.map(([v,t])=>`<button type="button" class="${cur===v?'on':''}" aria-pressed="${cur===v}" ${off} onclick="freeChange('${k}','${v}')">${t}</button>`).join('')}</div>`;
  let h=`<h3>Lander</h3><div class="row"><label>Aboard</label>${pick('land',[['','None'],['1','A robot lander']],L?'1':'')}</div>`; if(!L) return h+'<p class="dim">It can come down on any solid world the ship reaches, by the autopilot or by hand.</p>'; const K=groundCraft(L), a=K.thrust/(K.dry+K.fuel+K.gear), new_=JSON.stringify(L.design)!==JSON.stringify(state.robot||ROBOT_STOCK), dv=K.ve*Math.log((K.dry+K.fuel)/K.dry);
  h+=`<div class="row"><label>Its engine</label>${pick('landEng',Object.entries(GROUND_ENGINES).map(([k,e])=>[k,e.name]),L.eng)}</div>${slide('landProp','Its fuel',GROUND_FUEL,.1,L.prop,'t')}<div class="row"><label>For worlds with air</label>${pick('landGear',[['0','Nothing'],['1','Heat shield and parachute']],L.gear?'1':'0')}</div>`;
  h+=row('Lander',`${((K.dry+K.fuel+K.gear)/1000).toFixed(2)} t`)+row('It can brake',`${fI(dv)} m/s`)+row('Strong enough for',`up to ${(a/1.15).toFixed(1)} m/s² of pull`); const list=Object.keys(GROUND).filter(b=>a>groundG(b)*1.15||groundAir(b)).map(b=>[b,groundAsks(b)]).sort((x,y)=>x[1]-y[1]), can=list.filter(([b,x])=>x<dv&&(!groundAir(b)||L.gear)).map(([b])=>groundName(b));
  h+=row('Enough fuel to land on',can.length?can.map(x=>x.replace(/^the /,'The ')).join(', '):'nowhere yet')+`<p class="dim">For a place under the orbit of the ship. Turning the orbit over another place costs more.${L.gear?'':' Mars, Venus and Titan need the heat shield.'}</p>`;
  return h+`${set?'':`<div class="row">${orbBtn('Change the lander','showRobotShop()')}${new_?orbBtn('Take the newest design',"freeChange('landNew',1)"):''}</div>`}`;
}
const showRobotShop=()=>showLanderShop(true);
/* Roughly what a landing takes from the orbit a ship usually has there, m/s. */
const _groundAsks={};
function groundAsks(b){ if(_groundAsks[b]) return _groundAsks[b]; const R=groundR(b), mu=moonMu(b), r=b==='moon'?R+MOON_LOW:MOONLETS[b]?moonletLow(b):TRIP_TO[b].r, far=TRIP_TO[b]?2*TRIP_TO[b].a-r:r, v=Math.sqrt(mu*(2/far-2/(far+r))), low=Math.sqrt(mu*(2/far-2/(far+R))), air=groundAir(b); return _groundAsks[b]=Math.round(Math.abs(v-low)+(air?Math.min(600,Math.sqrt(2*20*groundG(b)/air[0])*8+150):Math.sqrt(mu*(2/R-2/(far+R)))*1.09+60)); }

/* --- letting it go --- */
const groundLanders=()=>state.landers||(state.landers=[]), groundLanded=()=>state.landed||(state.landed=[]);
const groundBody=rec=>{ const s=moonLegAt(moonOf(rec),ocNow()); return groundOk(s.b)&&moonShape(s).far<(FAR_PULL[s.b]||MOON_PULL)&&moonShape(s).near>groundR(s.b)?s.b:null; };
const groundReady=rec=>{ if(!isOwn(rec)) return false; const a=ownCraft(rec); return !!(a&&a.resources.lander&&!moonOf(rec).live&&groundBody(rec)); };
const groundKOf=f=>Object.assign(groundCraft(f),{design:landerCopy(f.design)});
/* Its state: just clear of the nose of the ship by hand; for a plan exactly where the plan began, because in days a push of centimetres a second grows to many kilometres. */
function groundStart(rec,K,plan){ const s=moonLegAt(moonOf(rec),ocNow()), n=ocUnit(s.v); return {t:s.t,p:plan?s.p:ocMix(s.p,n,9),v:plan?s.v:ocMix(s.v,n,.3),nose:ocTimes(n,-1),fuel:K.fuel,gear:K.gear>0,chute:0}; }
function groundRelease(id,plan){
  const rec=moonFlights().find(f=>f.id===id); if(!rec||!groundReady(rec)||moonHolds(rec)&&!moonGive(true)) return null; const b=groundBody(rec), a=ownCraft(rec), P=moonOf(rec), X=a.resources.lander, K=groundKOf(X.f); state.landSeq=(state.landSeq||0)+1;
  const L={id:'g'+state.landSeq,ground:true,bot:true,body:b,name:`${rec.name}'s lander`,ship:rec.name,design:K.design,k:K,born:ocNow(),from:groundStart(rec,K,plan),burns:plan?plan.burns.map(q=>({t:q.t,dv:q.dv.slice()})):[],site:plan?plan.site:null,rev:0};
  ownKeep(rec); a.resources.dry=Math.max(.1,ocDry(a)-X.t); delete a.resources.lander; P.own.dry=ocDry(a); P.fuel=ocLeft(a); P.spare=Math.max(0,P.fuel-moonNeed(P.ev)); for(const S of [rec.ship,a.ship,a.vehicleSnapshot&&a.vehicleSnapshot.ship]) if(S&&S.lander&&S.lander.own) S.lander=null; groundLanders().push(L);
  log('note',`${L.name} has left the ship${plan?` and is to land at ${groundWhere(b,plan.site)}, on ${groundName(b)}, on ${dayToDate(Math.floor(plan.land/OC_DAY))}`:` over ${groundName(b)}`}.`); return L;
}

/* --- where it is --- */
const _groundWays=new WeakMap();
/* Its way down by itself, from where it was last known. */
function groundWay(L){ const key=L.rev+'|'+L.from.t+'|'+L.burns.length, was=_groundWays.get(L); if(was&&was.key===key) return was; const W=Object.assign(groundFly(L.body,L.k,L.from,L.burns),{key}); if(!W.out) W.end=Infinity; _groundWays.set(L,W); return W; }
const groundHeld=L=>!!(worldView&&worldView.land&&worldView.land.L===L);
function groundNow(L,t){ if(groundHeld(L)){ const H=worldView.land; return Object.assign({},H.S,{say:H.S.over?'ground':H.S.chute?'chute':H.S.thr?'brake':H.S.heat>1e6?'air':'fall',chute:H.S.chute?H.S.t-(H.S.open||H.S.t)+.01:0}); } return groundAt_(groundWay(L),L.body,t); }
/* As moonLanderPose. */
function groundPose(L,t){
  const q=groundNow(L,t); if(!q) return null; const b=L.body, up=ocUnit(q.p), high=ocLen(q.p)-groundR(b), w=ocLess(q.v,groundWind(b,q.p)), near=high<groundR(b)*.03+2e4, phase={ground:'ground',air:'air',chute:'chute',brake:'brake',final:'brake',burn:'fall',coast:'fall',fall:'fall'}[q.say]||'fall', soft=x=>marsSoft(x), way=ocUnit(ocMix(ocCross(groundPole(b),up),[1e-6,0,0],1)), o={L:{p:q.p,phase,q},up,way,q}; if(phase==='ground') return Object.assign(o,{nose:up,fire:false,fold:0});
  const air=groundAir(b); return Object.assign(o,{v:near?w:q.v,nose:q.nose,fire:q.thr||0,shield:q.gear?1:0,chute:q.chute?.12+.88*soft((q.chute-1)/2.5):0,fall:0,heat:air&&q.gear?clampA((q.heat||0)/7e8,0,1):0,fold:q.gear?1:1-soft((t-L.born-25)/10)});
}
function groundThings(add,now){
  for(const L of state.landers||[]){ add({id:'lander:'+L.id,name:L.name,group:'way',kind:'lander',body:L.body,ground:true,lander:L,rec:{id:L.id,name:L.name,ctx:{moon:L}},at:t=>{ const q=groundNow(L,t); return ocMix(q.p,worldBody(L.body,t),1); }}); const s=groundHeld(L)?worldView.land.aim:L.site; if(s) add({id:'aim:'+L.id,name:groundHeld(L)?'Comes down here':groundWhere(L.body,s),group:'far',kind:'spot',body:L.body,ground:true,spot:s,at:t=>ocMix(ocTimes(groundDir(L.body,s,t),groundR(L.body)),worldBody(L.body,t),1)}); }
  for(const s of state.landed||[]) add({id:'lander:'+s.id,name:s.name,group:'far',kind:'lander',body:s.body,ground:true,landed:s,at:t=>ocMix(ocTimes(groundDir(s.body,s.at,t),groundR(s.body)),worldBody(s.body,t),1)});
}
/* What has come down since the last look, and what has stopped working. */
function groundMarks(now){
  for(const L of (state.landers||[]).slice()){ if(groundHeld(L)) continue; const W=groundWay(L); if(W.out&&now>=W.end) groundDown(L,W.out,W.S,false); }
  for(const s of state.landed||[]) if(!s.over&&s.until!=null&&now>=s.until){ s.over=true; log('note',`${s.name} has gone silent at ${groundWhere(s.body,s.at)}, on ${groundName(s.body)}: ${s.why}.`); }
}
function groundDown(L,x,S,byHand){
  state.landers=groundLanders().filter(q=>q!==L); const b=L.body, n=groundName(b), at=x.at||groundUnder(b,S.p,S.t), where=groundWhere(b,at), speed=x.v!=null?`${x.v.toFixed(1)} m/s down, ${x.h.toFixed(1)} m/s across`:''; if(x.grade==='soft'||x.grade==='hard'){
    const F=x.grade==='hard', life=groundLife(b,at,S.t,L.design), hours=F&&life.hours===Infinity?24*30:F?life.hours*.5:life.hours, s={id:L.id,ground:true,stays:true,body:b,at,name:L.name,ship:L.ship,abs:Math.floor(S.t/OC_DAY),design:L.design,grade:x.grade,byHand:!!byHand,v:x.v,h:x.h,left:Math.round(L.k.ve*Math.log((L.k.dry+S.fuel)/L.k.dry)),temp:Math.round(life.temp),bar:life.bar,until:hours===Infinity?null:S.t+hours*3600,why:F&&life.hours===Infinity?'damage from its hard landing':life.why}; groundLanded().push(s);
    log(F?'note':'ok',`${L.name} stands on ${n}: ${where}. ${speed}${byHand?', by hand':''}.${F?` A hard landing: ${x.why}.`:''}`); recordEvent('flight',F?'note':'ok',`${L.name} landed on ${n}, ${where}.`);
  } else { log('bad',`${L.name} was lost on ${n}: ${x.grade==='burned'?'it burned up in the air without a heat shield':x.why||'it hit the ground too hard'}.${speed?' '+speed+'.':''}`); recordEvent('flight','bad',`${L.name} was lost on ${n}.`); }
  if(worldView){ const V=worldView, here=V.id==='lander:'+L.id; V.skip=0; V.rate=Math.min(V.rate,1); if(here) V.landSaid=x.grade==='soft'?`Touchdown. ${speed}.`:x.grade==='hard'?`A hard landing: ${x.why}. ${speed}.`:x.grade==='burned'?'It burned up in the air.':`It crashed: ${x.why||'it came in too fast'}. ${speed}.`; worldList(true); if(here) announceAction(V.landSaid); }
}

/* --- choosing a place --- */
let _groundPick=null;
function showGround(id){
  const rec=moonFlights().find(f=>f.id===id); if(!rec||!groundReady(rec)) return false; const b=groundBody(rec), X=ownCraft(rec).resources.lander, K=groundKOf(X.f); if(groundAir(b)&&!K.gear&&b!=='pluto') K.bare=true; const G=_groundPick={id,b,K,now:ocNow(),list:groundPlaces(b).map(site=>({site,O:null})),n:0}; try{ stopTimeAuto(); }catch(e){}
  if(worldView) worldRate(0); groundListShow(); groundListStep(G); return true;
}
/* One place at a time, so that the page stays alive. */
function groundListStep(G){
  if(_groundPick!==G) return; const x=G.list.find(q=>!q.O); if(!x) return; groundWork(G,x); groundListShow(); if(typeof setTimeout==='function') setTimeout(()=>groundListStep(G),10);
}
function groundWork(G,x){
  const rec=moonFlights().find(f=>f.id===G.id); if(!rec){ x.O={bad:'The ship has gone.'}; return; } const P=moonOf(rec); let O; try{ O=groundPlan(G.b,G.K,()=>moonLegAt(P,G.now),G.now,x.site); }catch(e){ console.warn('Landing',e); O={bad:'No way down was found.'}; }
  if(!O.bad){ O.life=groundLife(G.b,x.site,O.land,G.K.design); O.sun=groundSun(G.b,x.site,O.land); if(O.dry) O.bad=`The lander runs out of fuel ${O.out.v!=null?`and hits the ground at ${Math.round(O.out.v)} m/s`:'on the way down'}.`; else if(O.out.grade==='burned') O.bad='It would burn up in the air. It needs a heat shield.'; else if(O.out.grade==='crash') O.bad=`This design would crash: ${O.out.why}.`; else if(O.out.grade==='hard') O.warn=`A hard landing: ${O.out.why}.`; } x.O=O;
}
function groundListShow(){
  const G=_groundPick; if(!G) return; const n=groundName(G.b), ms=v=>`${fI(Math.round(v))} m/s`, rec=moonFlights().find(f=>f.id===G.id), dv=G.K.ve*Math.log((G.K.dry+G.K.fuel)/G.K.dry), air=groundAir(G.b), T=G.K.thrust/(G.K.dry+G.K.fuel+G.K.gear);
  const rows=G.list.map((x,i)=>{ const O=x.O, name=esc(x.site.name||groundSay(x.site)); if(!O) return `<div class="go-row"><div><b>${name}</b><span class="dim">Working it out…</span></div></div>`; const facts=O.bad&&!O.cost?'':`<span>${ms(O.all)}: ${O.cost.turn>=1?`${fI(Math.round(O.cost.turn))} to turn the orbit, `:''}${fI(Math.round(O.cost.drop))} to drop, ${fI(Math.round(O.cost.brake))} to brake. ${O.left>0?`${ms(O.left)} left`:'Nothing left'}</span><span>Down ${ownDate(O.land)}, ${O.sun>2?`by day, the Sun ${Math.round(O.sun)}° up`:O.sun>-5?'in twilight':'at night'}. ${Math.round(O.life.temp)} °C${O.life.bar>=.5?`, ${O.life.bar} bar`:''}. It works for ${groundLasts(O.life.hours)}${O.life.why?`, then ${O.life.why} ${/its power/.test(O.life.why)?'':'stops it'}`.replace('then its power running out ','then its power runs out').trimEnd():''}.</span>`;
    return `<div class="go-row"><div><b>${name}</b>${facts}${O.bad?`<span class="shop-warn bad">${esc(O.bad)}</span>`:O.warn?`<span class="shop-warn">${esc(O.warn)}</span>`:''}</div><button class="btn ${O.bad?'ghost':'launch'}" type="button" ${O.bad?'disabled':''} onclick="groundGo(${i})">Land here</button></div>`; }).join('');
  showModal(`<h2>${esc(rec?rec.name:'')}: land on ${esc(n)}</h2><p>The lander has ${ms(dv)}. The pull is ${groundG(G.b).toFixed(2)} m/s², and its engine gives ${T.toFixed(1)}.${air?G.K.gear?' There is air, and it has a heat shield and a parachute.':' There is air, and it has no heat shield.':' There is no air: the engine does all the braking.'}</p>${rows}<div class="row"><label for="gLat">Any other place</label><input id="gLat" type="number" min="-90" max="90" step="0.1" placeholder="° north" style="width:96px" aria-label="Degrees north"><input id="gLon" type="number" min="-180" max="180" step="0.1" placeholder="° east" style="width:96px" aria-label="Degrees east">${orbBtn('Work it out','groundAdd()')}</div>
  <div class="orb-row"><button class="btn" type="button" onclick="groundGo(-1)">Let it go and fly it myself</button><button class="btn ghost" type="button" onclick="groundShut()">Close</button></div><p class="dim">By hand you may come down anywhere. The autopilot can take over at any moment, and lands it where it then is.</p>`);
}
function groundAdd(){ const G=_groundPick, a=$('gLat'), o=$('gLon'); if(!G||!a||a.value===''||o.value==='') return false; const lat=clampA(Number(a.value)||0,-90,90), lon=clampA(Number(o.value)||0,-180,180); G.list.unshift({site:{lat,lon},O:null}); groundListShow(); if(typeof setTimeout==='function') setTimeout(()=>groundListStep(G),10); return true; }
function groundShut(){ _groundPick=null; hideModal(); return true; }
function groundGo(i){
  const G=_groundPick, x=i>=0&&G?G.list[i]:null; if(!G||i>=0&&(!x||!x.O||x.O.bad)) return false; if(ocNow()-G.now>300&&x) { showGround(G.id); return false; } const L=groundRelease(G.id,x&&Object.assign({},x.O,{site:x.site})); groundShut(); if(!L) return false; if(worldView||openWorld('lander:'+L.id,.03)){ worldList(true); worldPick('lander:'+L.id); worldView.want=.05; if(i<0) groundTake(L.id); worldRate(1); } return L;
}

/* --- the hands --- */
const groundLander=id=>(state.landers||[]).find(L=>L.id===id)||null;
function groundTake(id){
  const V=worldView, L=groundLander(id); if(!V||!L||V.id!=='lander:'+id||V.land) return false; moonGive(true); const q=groundAt_(groundWay(L),L.body,ocNow()), S={t:ocNow(),p:q.p.slice(),v:q.v.slice(),nose:q.nose.slice(),fuel:q.fuel,gear:!!q.gear,chute:q.chute?1:0,open:q.chute?ocNow()-q.chute:0,thr:q.thr||0,heat:q.heat||0}; V.skip=0; V.rate=1; V.land={L,S,mode:'back',lean:null,thr:q.thr||0,keys:{},aim:null,aimAt:0,say:'You have the lander. Point it, and use the engine to slow down.'}; groundHandBuild(V); worldList(true); worldShow(true); return true;
}
/* Let go: the autopilot goes on from here, and lands it wherever that is. */
function groundGive(quiet){
  const V=worldView, H=V&&V.land; if(!H) return false; const L=H.L; V.land=null; const e=$('wvLand'); if(e) e.hidden=true; if(groundLander(L.id)){ const S=groundCopy(H.S); delete S.over; L.from=JSON.parse(JSON.stringify(S)); L.burns=[]; L.site=null; L.rev=(L.rev||0)+1; } if(!quiet){ worldList(true); worldShow(true); } return true;
}
/* The autopilot lands it now: if it is still in orbit, it first drops out of it. */
function groundAuto(){
  const V=worldView, H=V&&V.land; if(!H) return false; const L=H.L, b=L.body, S=H.S, s={t:S.t,b,p:S.p,v:S.v}, o=moonShape(s); groundGive(true); if(o.near>groundR(b)-3000){ const at=S.t+90, q=moonOn(s,at), dip=groundDip(b,L.k,L.from,Math.min(o.far,groundR(b)*9)), x=dip&&moonTo(Object.assign({b},q),dip); if(x&&x.cost>.5){ L.burns=[{t:at,dv:ocLess(x.s.v,q.v)}]; L.rev++; } } const W=groundWay(L); announceAction(!W.out?'The autopilot cannot bring it down from here. It stays in its orbit.':/soft|hard/.test(W.out.grade)?`The autopilot has it. It comes down ${groundWhere(b,W.out.at)}.`:`The autopilot has it, but it will not be enough: ${W.dry?'the tanks run dry':W.out.why||'it comes in too fast'}.`); worldList(true); worldShow(true); return true;
}
function groundMode(k){ const H=worldView&&worldView.land; if(!H||!GROUND_POINTS.some(p=>p[0]===k)) return false; H.mode=k; H.lean=null; worldShow(); return true; }
function groundThr(x){ const H=worldView&&worldView.land; if(!H) return false; H.thr=x>0?clampA(x,GROUND_FLOOR,1):0; if(H.thr&&!(H.S.fuel>0)){ H.thr=0; H.say='The tanks are empty.'; } else H.say=''; if(worldView.rate===0) worldRate(1); worldShow(); return true; }
function groundDrop(k){
  const H=worldView&&worldView.land; if(!H) return false; const S=H.S, air=groundAir(H.L.body); if(k==='chute'){ if(S.chute){ S.chute=0; S.torn=true; S.gear=false; H.say='The parachute is cut loose.'; } else if(!S.gear||S.torn) H.say='There is no parachute any more.'; else if(!air) H.say='There is no air to fill it.'; else { S.chute=1; S.open=S.t; H.say='The parachute is out.'; } } else if(S.gear){ S.gear=false; if(S.chute){ S.chute=0; S.torn=true; } H.say='The heat shield is gone.'; } worldShow(); return true;
}
/* Where it points. Leaning by hand goes by what is seen: W away from you, S toward you, A left, D right. */
function groundAimNose(V,H,h){
  const S=H.S, b=H.L.body, up=ocUnit(S.p), k=H.keys, x=(k.d?1:0)-(k.a?1:0), y=(k.w?1:0)-(k.s?1:0), w=ocLess(S.v,groundWind(b,S.p)), m=ocLen(w)>.5?ocUnit(w):ocTimes(up,-1);
  if(x||y){ const e=ocUnit(ocCross([0,0,1],up)), n=ocCross(up,e), away=ocTimes(ocMix(ocTimes(e,Math.cos(V.yaw)),n,Math.sin(V.yaw)),-1), right=ocCross(away,up), push=ocUnit(ocMix(ocTimes(away,y),right,x)); let from=H.lean||S.nose; from=ocUnit(ocMix(from,push,Math.min(.5,H.L.k.turn*Math.PI/180*h))); H.lean=from; H.mode='free'; } if(H.mode==='free') return H.lean||S.nose;
  if(H.mode==='back') return ocLen(w)>.5?ocTimes(m,-1):up; if(H.mode==='forward') return m; if(H.mode==='up') return up; const east=ocUnit(ocCross(groundPole(b),up)), north=ocCross(up,east); return {north,south:ocTimes(north,-1),east,west:ocTimes(east,-1)}[H.mode]||up;
}
/* How much time this frame may take: near the ground, in the air and under power it is flown at its own pace. */
function groundHandStep(V,wall,sec){ const H=V.land, S=H.S, b=H.L.body, R=groundR(b), high=ocLen(S.p)-R, air=groundAir(b), v=ocLen(ocLess(S.v,groundWind(b,S.p))); if(H.thr||Object.values(H.keys).some(Boolean)) return Math.min(sec,wall*(V.rate>1&&high>5000?4:1)); if(air&&high<air[1]*16) return Math.min(sec,wall*(V.rate>1&&high>1500?v<150?20:4:1)); return Math.min(sec,wall*Math.max(1,Math.min(600,high/Math.max(50,v)*.25))); }
function groundHandFly(V,wall){
  const H=V.land, S=H.S, b=H.L.body, K=H.L.k, R=groundR(b), air=groundAir(b), now=ocNow(); if(H.keys.up||H.keys.down){ const x=H.thr+(H.keys.up?1:-1)*wall*.55; H.thr=H.keys.up?Math.max(GROUND_FLOOR,Math.min(1,x)):x<GROUND_FLOOR?0:x; } let n=0;
  while(now-S.t>1e-6&&!S.over&&n++<6000){ const left=now-S.t, high=ocLen(S.p)-R, v=ocLen(S.v); if(!H.thr&&left>1&&high>(air?air[1]*16:0)+v*left*1.2+500){ const q=moonOn({t:S.t,b,p:S.p,v:S.v},now); S.t=now; S.p=q.p; S.v=q.v; S.thr=0; S.heat=0; S.nose=groundAimNose(V,H,.1); break; } const h=Math.min(left,groundPace(b,S,H.thr)), torn=S.torn; groundMove(b,K,S,{nose:groundAimNose(V,H,h),thr:H.thr},h); if(S.torn&&!torn) H.say='The parachute tore: it was opened too fast.'; if(H.thr&&!(S.fuel>0)){ H.thr=0; H.say='The tanks are empty.'; } }
  if(S.over){ const L=H.L; V.land=null; const e=$('wvLand'); if(e) e.hidden=true; groundDown(L,S.over,S,true); worldShow(true); return; }
  if(now-H.aimAt>1||H.aimAt>now){ H.aimAt=now; H.aim=groundAhead(b,K,S); H.late=!!H.aim&&!air&&ocLen(S.v)>25&&K.thrust/groundMass(K,S)>groundG(b)&&groundStops(b,K,S,.96)<500; /* full power from now on stops it only just */ if((V.n||0)%30<2) worldList(); }
}
/* Where it comes down if nothing more is done, or null when it stays up. */
function groundAhead(b,K,S){
  const s={t:S.t,b,p:S.p,v:S.v}, o=moonShape(s), R=groundR(b), air=groundAir(b); if(o.near>R+(air?air[1]*4:0)) return null; if(ocLen(S.p)-R<30&&ocLen(ocLess(S.v,groundWind(b,S.p)))<1) return Object.assign(groundUnder(b,S.p,S.t),{t:S.t}); if(!air){ let q=o.since(R,-1)-o.now; if(q<0&&Number.isFinite(o.lap)) q+=o.lap; if(!(q>=0)) return null; const x=moonOn(s,S.t+q); return Object.assign(groundUnder(b,x.p,x.t),{t:x.t,v:ocLen(ocLess(x.v,groundWind(b,x.p)))}); }
  const x=groundCopy(S), edge=R+air[1]*16; delete x.over; if(ocLen(x.p)>edge){ let q=o.since(edge,-1)-o.now; if(q<0&&Number.isFinite(o.lap)) q+=o.lap; const y=moonOn(s,S.t+q); x.t=y.t; x.p=y.p; x.v=y.v; } let n=0; while(!x.over&&n++<4000) groundMove(b,Object.assign({},K,{thrust:0}),x,{nose:x.nose,thr:0},Math.max(.5,Math.min(8,(ocLen(x.p)-R)/Math.max(30,ocLen(ocLess(x.v,groundWind(b,x.p))))/6))); return x.over?Object.assign(groundUnder(b,x.p,x.t),{t:x.t,v:x.over.v!=null?Math.hypot(x.over.v,x.over.h):null,burn:x.over.grade==='burned'}):null;
}
function groundKey(e,on){
  const V=worldView, H=V&&V.land; if(!H) return false; const k=String(e.key).toLowerCase(), hold={w:'w',a:'a',s:'s',d:'d',shift:'up','+':'up','=':'up',control:'down','-':'down'}[k]; if(hold){ H.keys[hold]=on; return true; } if(!on) return false; const p=GROUND_POINTS.find(q=>q[2]===k); if(p) return groundMode(p[0]); if(k==='z') return groundThr(1); if(k==='x') return groundThr(0); if(k===' ') return e.repeat||groundThr(H.thr?0:H.was||.5); if(k==='c') return groundDrop('chute'); if(k==='h') return groundDrop('shield'); if(k==='t') return groundAuto(); return false;
}
if(typeof window!=='undefined'&&window.addEventListener){ window.addEventListener('keydown',e=>{ if(worldView&&worldView.land&&e.key==='Control') groundKey(e,true); },true); window.addEventListener('keyup',e=>{ if(worldView&&worldView.land) groundKey(e,false); },true); window.addEventListener('blur',()=>{ if(worldView&&worldView.land) worldView.land.keys={}; }); }
function groundHandBuild(V){
  let h=$('wvLand'); if(!h){ h=document.createElement('aside'); h.id='wvLand'; h.className='orb-panel wv-hand'; h.setAttribute('aria-label','Landing by hand'); ($('wvFoot')||V.host).prepend(h); }
  h.innerHTML=`<div class="wv-hand-top"><b id="wvgHigh"></b><span id="wvgSpeed"></span></div><p id="wvgAhead"></p><div class="wv-points" role="group" aria-label="Where it points">${GROUND_POINTS.map(([k,t,n])=>`<button type="button" class="btn ghost" data-gpoint="${k}" title="Key ${n}" onclick="groundMode('${k}')">${t}</button>`).join('')}</div>
  <div class="orb-row"><button type="button" class="btn ghost" title="X" onclick="groundThr(0)">Engine off</button><label class="wvg-thr"><span id="wvgThr"></span><input id="wvgBar" type="range" min="0" max="100" step="1" aria-label="Throttle" oninput="groundThr(this.value/100)"></label><button type="button" class="btn ghost" title="Z" onclick="groundThr(1)">Full</button><button type="button" class="btn ghost" id="wvgChute" title="C" onclick="groundDrop('chute')">Parachute</button><button type="button" class="btn ghost" id="wvgShield" title="H" onclick="groundDrop('shield')">Drop the shield</button>${orbBtn('Let the autopilot land it','groundAuto()')}</div><p id="wvgSay" class="moon-now" role="status"></p><div class="dim wv-hand-keys">W A S D lean · Shift and Ctrl throttle · Z full · X off · 1–7 point · C parachute · H shield · T autopilot</div>`; h.hidden=false; V.landText={};
}
function groundHandShow(V){
  const H=V.land; if(!H) return; const S=H.S, b=H.L.body, K=H.L.k, up=ocUnit(S.p), w=ocLess(S.v,groundWind(b,S.p)), fall=-ocDot(w,up), side=ocLen(ocMix(w,up,fall)), high=Math.max(0,ocLen(S.p)-groundR(b)+K.blind), a=K.thrust/groundMass(K,S), g=groundG(b), put=(id,x,bad)=>{ const e=$(id), key=x+(bad?'!':''); if(e&&V.landText[id]!==key){ V.landText[id]=key; e.textContent=x; e.classList.toggle('bad',!!bad); } }, ms=v=>`${v<20?v.toFixed(1):fI(Math.round(v))} m/s`, q=H.aim;
  put('wvgHigh',high<10000?`${fI(Math.round(high))} m up`:`${worldFar(high)} up`); put('wvgSpeed',`${fall>=0?'down':'up'} ${ms(Math.abs(fall))} · across ${ms(side)}`); const v=ocLen(w), stop=H.late&&v>25; put('wvgAhead',stop?'Brake now, at full':q?q.burn?'Burns up in the air like this':`Comes down in ${orbTime(Math.max(0,q.t-S.t))}: ${groundWhere(b,q)}${q.v>8?`, at ${ms(q.v)} if nothing is done`:''}`:'Stays in orbit like this. Slow down to come down.',stop||q&&q.burn);
  put('wvgThr',`Engine ${Math.round(H.thr*100)}%, ${(H.thr*a).toFixed(1)} m/s². Holds it up at ${Math.round(g/a*100)}%`); put('wvgSay',H.say||''); if(H.thr) H.was=H.thr; const bar=$('wvgBar'); if(bar&&bar!==document.activeElement) bar.value=Math.round(H.thr*100); for(const [id,off] of [['wvgChute',!K.gear||S.torn||!S.gear&&!S.chute],['wvgShield',!S.gear]]){ const e=$(id); if(e) e.hidden=!!off; } const all=V.host.querySelectorAll?V.host.querySelectorAll('[data-gpoint]'):[]; for(const e of all){ const on=e.dataset.gpoint===H.mode; e.classList.toggle('on',on); e.setAttribute('aria-pressed',String(on)); }
}

/* --- in words --- */
function groundFacts(x,t){ const L=x.lander, q=groundNow(L,t), dv=L.k.ve*Math.log((L.k.dry+q.fuel+(q.gear?L.k.gear:0))/(L.k.dry+(q.gear?L.k.gear:0))), full=L.k.ve*Math.log((L.k.dry+L.k.fuel)/L.k.dry); return [['Tanks',`${fI(Math.round(dv))} m/s`,dv/full,null,dv<60],['Engine',q.thr?`${Math.round(q.thr*100)}%`:'off']]; }
/* What is still to come for one that lands by itself: [words, second]. */
function groundStops_(L){ const W=groundWay(L), out=[]; L.burns.forEach((B,i)=>{ if(ocLen(B.dv)>.5) out.push([i===L.burns.length-1?'the burn to come down':'the burn that turns its orbit',B.t-ocLen(B.dv)*L.k.dry*2/L.k.thrust-20]); }); const air=W.pts.find(p=>p.say==='air'), ch=W.pts.find(p=>p.say==='chute'); if(air) out.push(['the air',air.t-5]); if(ch) out.push(['the parachute',ch.t-6]); if(W.brake) out.push(['the braking',W.brake-10]); if(W.out) out.push(['the touchdown',W.end-25]); return out; }
function groundSkip(){ const V=worldView, L=V&&V.at&&V.at.lander; if(!L||V.land) return false; const s=groundStops_(L).find(q=>q[1]>ocNow()+3); if(!s) return false; V.skip=s[1]; V.rate=1; worldShow(); return true; }
function groundInfo(x,t){
  const row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, act=(l,js,main)=>`<button class="btn ${main?'launch':'ghost'}" type="button" onclick="${js}">${l}</button>`, b=x.body, day=s=>{ const u=groundSun(b,s,t); return u>2?`day, the Sun ${Math.round(u)}° up`:u>-5?'twilight':'night'; };
  if(x.spot) return row('On',groundName(b).replace(/^t/,'T'))+row('Place',groundSay(x.spot))+row('There it is',day(x.spot))+row('Temperature',`${Math.round(groundTemp(b,x.spot,t))} °C`);
  if(x.landed){ const s=x.landed; return `<p class="moon-now">${s.over?'Silent':'Working'}</p>`+row('Place',esc(groundWhere(b,s.at)))+(groundWhere(b,s.at)===groundSay(s.at)?'':row('At',groundSay(s.at)))+row('Landed',`${dayToDate(s.abs)}, ${s.byHand?'by hand':'by the autopilot'}`)+row('Touchdown',`${s.v.toFixed(1)} m/s down, ${s.h.toFixed(1)} across`)+row('There it is',day(s.at))+row('Temperature',`${Math.round(groundTemp(b,s.at,t))} °C`)+(s.bar>=.5?row('Air pressure',`${s.bar} bar`):'')+(s.over?`<p>Stopped by ${esc(s.why)}.</p>`:row('It works for',s.until==null?'years':`${groundLasts((s.until-t)/3600)} more`)); }
  const L=x.lander, q=groundPose(L,t); if(!q) return ''; const W=groundHeld(L)?null:groundWay(L), v=ocLess(q.q.v,groundWind(b,q.q.p)), up=ocDot(v,q.up), next=W&&groundStops_(L).find(s=>s[1]>t+3), id=esc(L.id), here=groundUnder(b,q.q.p,t);
  return `<p class="moon-now">${groundHeld(L)?'Flown by hand':{fall:W.out?'On its way down':'In orbit',air:'Behind the heat shield',chute:'Under the parachute',brake:'Engine on, slowing down',ground:'On the ground'}[q.L.phase]}</p>`+row('Height',(h=>h<10000?fI(Math.round(h))+' m':worldFar(h))(Math.max(0,ocLen(q.q.p)-groundR(b))))+row('Over',groundSay(here))+row('Speed across',speedText(ocLen(ocMix(v,q.up,-up))))+row(up<0?'Speed down':'Speed up',speedText(Math.abs(up)))+(W&&W.out?row('Lands at',esc(groundWhere(b,L.site||W.out.at)))+row('Touches down','in '+orbTime(W.end-t)):'')+(W&&W.out&&!/soft|hard/.test(W.out.grade)?`<p class="shop-warn bad">It will not land like this: ${esc(W.dry?'the tanks run dry':W.out.why||'it burns up')}.</p>`:'')
    +`<div class="orb-row">${next?act('Go on to: '+next[0],'groundSkip()',true):''}${groundHeld(L)?'':act('Fly it myself',`groundTake('${id}')`)}</div>`;
}

/* --- the ground from close by --- */
/* How rough it is: big and small craters, uneven tone, and what colours its picture. */
const GROUND_LOOK={mercury:[.5,.8,.25,[1,.97,.92]],venus:[.05,.12,.5,[1.1,.82,.55]],belt:[.45,.7,.35,[1,1,1]],pluto:[.12,.3,.7,[1.08,1,.9]],io:[.04,.08,1,[1.02,.98,1.25]],europa:[.05,.10,.45,[1.08,1.18,1.42]],ganymede:[.3,.45,.6,[1.05,1,.94]],callisto:[.5,.75,.5,[.9,.84,.78]],titan:[.03,.08,.6,[1.05,.74,.42]],rhea:[.5,.7,.3,[1.08,1.08,1.06]],iapetus:[.5,.7,1.1,[1,.95,.88]],titania:[.4,.6,.4,[1.02,.98,.95]],oberon:[.45,.7,.45,[1,.93,.88]],triton:[.08,.18,.7,[1.12,1.03,1]],charon:[.3,.5,.55,[1,.97,.95]]};
const groundPaint=id=>{ const [big,small,tone,[r,g,b]]=GROUND_LOOK[id], f=x=>x.toFixed(3); return MARS_GROUND.replace('(i<2?.10:i>7?.80:.22)*dents(',`(i<3?${f(big)}:${f(small)})*dents(`).replace('tone+=k*(i>4?.26:.16)*',`tone+=k*${f(tone*.42)}*`).replace('log2(w/10.4',`log2(w/${f(Math.PI*WORLD_SIZE[id]/2048)}`).replace('c*=vec3(1.14,1.02,.86);',`c*=vec3(${f(r)},${f(g)},${f(b)});`); };
/* Made when the eye first comes near that world. */
function groundFloor(V){ const x=V.at, id=x&&(x.body&&GROUND[x.body]?x.body:GROUND[x.id]?x.id:x.way&&x.way.moon?moonLegAt(x.way.moon,ocNow()).b:null); if(!id||!GROUND_LOOK[id]||V.floors[id]||V.dist>groundR(id)/1000*12) return; try{ moonBall(V,V.balls[id],id); if(groundAir(id)) V.sky.add(V.skies[id]=groundSky(id)); }catch(e){ console.warn('Ground',e); } }
const GROUND_SKY={venus:{haze:9,low:[.62,.36,.12],high:[.93,.72,.40]},titan:{haze:7,low:[.50,.27,.07],high:[.86,.55,.20]}};
function groundSky(id){
  const Y=GROUND_SKY[id], R=WORLD_SIZE[id], H=groundAir(id)[1]/1000, f=x=>x.toFixed(3), v=a=>`vec3(${a.map(f).join(',')})`, o=new THREE.Mesh(new THREE.SphereGeometry(R+H*9,160,96),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:{uSun:{value:new THREE.Vector3(1,0,0)},uMid:{value:new THREE.Vector3()},uK:{value:1}},vertexShader:'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`uniform vec3 uSun,uMid; uniform float uK; varying vec3 vW; void main(){ vec3 d=normalize(vW-cameraPosition), c=(uMid-cameraPosition)/uK; float R=${f(R)}, s=dot(c,d), here=max(length(c)-R,0.); vec3 low=s>0.?d*s-c:-c; float h=max(length(low)-R,0.); vec3 up=normalize(low); float a=${f(Y.haze)}*(s>0.?exp(-h/${f(H)}):exp(-here/${f(H)})/(max(dot(up,d),0.)+.25)); float day=smoothstep(-.2,.3,dot(up,uSun)); vec3 col=mix(${v(Y.low)},${v(Y.high)},clamp(a*.22,0.,1.))*(.9+.35*pow(max(dot(d,uSun),0.),6.)); float A=1.-exp(-a); gl_FragColor=vec4(col*day*A,A); }`})); o.frustumCulled=false; o.visible=false; return o;
}
function groundSkyAt(V,id,m,km,h){ const o=V.skies&&V.skies[id]; if(!o) return; o.visible=m.visible!==false&&WORLD_SIZE[id]/km*h>40; if(!o.visible) return; const k=m.scale.x/WORLD_SIZE[id], u=o.material.uniforms; o.position.copy(m.position); o.scale.setScalar(k); u.uK.value=k; u.uMid.value.copy(m.position); u.uSun.value.copy(m.material.uniforms.uSun.value); }
/* Dust blown out flat along the ground by the engine, in the last metres. */
function groundDust(V,x,pose,m,t){
  let o=V.dust; const L=x.lander, high=pose&&x.ground&&L?ocLen(pose.q.p)-groundR(x.body):1e9, on=pose&&pose.fire&&high<45; if(!on){ if(o) o.visible=false; return; }
  if(!o){ o=V.dust=new THREE.Mesh(new THREE.CircleGeometry(1,72),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:0},uK:{value:0},uC:{value:new THREE.Color()}},vertexShader:'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'uniform float uT,uK; uniform vec3 uC; varying vec2 vP; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); } void main(){ float r=length(vP), a=atan(vP.y,vP.x); float s=n(vec2(a*14.,r*5.-uT*4.))*.6+n(vec2(a*37.,r*11.-uT*7.))*.4; gl_FragColor=vec4(uC,uK*s*smoothstep(.02,.16,r)*pow(max(0.,1.-r),1.4)); }'})); o.frustumCulled=false; o.renderOrder=3; V.near.add(o); }
  const u=orbV(pose.up), q=o.material.uniforms; o.visible=true; o.position.copy(m.position).addScaledVector(u,-high+.18); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),u); o.scale.setScalar(9+26*(1-high/45)); q.uT.value=t%1000; q.uK.value=.85*pose.fire**.5*(1-high/45); const c=GROUND_LOOK[x.body], tint=c?c[3]:x.body==='mars'?[.80,.52,.36]:[.62,.61,.59]; q.uC.value.setRGB(...tint.map(v=>Math.min(1,v*.62)));
}
