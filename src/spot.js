/* ---------- OV-X7e, step 3: the exact spot ----------
   How rough a place is, before one goes there; and on the last kilometres down, which piece of it to stand on. The player points at the ground, or moves the spot by steps, and the autopilot goes there if its fuel allows; flying by hand, the mark shows the way. A ring lies on the ground where it will stand: green, yellow or red by how it leans there. `G` paints the steep ground.
   The spot is `from.pad` {lat, lon} of a lander under way; groundFinal() (ground.js) goes to it. By hand it is only a mark, worldView.land.mark. No random numbers. */
const SPOT_HIGH=15000, SPOT_FAR=1500, SPOT_STEP=20, SPOT_TELL=3000; // m: from here down one may choose; how far off; one step; from here down the ring is there
/* Degrees a design may lean and still stand well: some way short of where it goes over. */
const groundSafe=K=>clampA(landerFacts(K.design||ROBOT_STOCK,Math.max(1,K.dry/1000)).tip*.75,3,18);
const spotLean=(b,K,s)=>{ const l=groundLie(b,s,2*touchShape(K,{fuel:0}).reach); return l.slope+l.rough*12; }, spotGrade=(b,K,s)=>{ if(lakeDeep(b,s)>LAKE_TELL) return lakeTry(b,K)==='floats'?'good':'bad'; const x=spotLean(b,K,s), m=iceSafe(b,K,s), q=boulderGrade(b,K,s); return q.bad?'bad':x<=m*.6&&!q.fair?'good':x<=m?'fair':'bad'; };
/* The ground round a place, for a design: {slope: the usual lean in degrees, fit: the share it could stand on}. */
function groundRoughly(b,K,s,far){
  if(!groundRough(b)) return {slope:0,fit:1,ice:0}; { const d=lakeDeep(b,s); if(d>LAKE_TELL) return {slope:0,fit:1,ice:0,lake:d}; } const N=48, A=[], safe=groundSafe(K), w=2*touchShape(K,{fuel:0}).reach; let fit=0, ice=0; for(let i=0;i<N;i++){ const r=(far||300)*Math.sqrt((i+.5)/N), a=i*2.39996, q=groundPast(b,s,r*Math.cos(a),r*Math.sin(a)), l=groundLie(b,q,w), k=iceAt(b,q); ice+=k; A.push(l.slope); if(l.slope+l.rough*12<=Math.min(safe,iceHold(b,k))&&!boulderGrade(b,K,q).bad) fit++; } A.sort((x,y)=>x-y); return {slope:A[N>>1],fit:fit/N,ice:ice/N};
}
const roughWord=x=>x<1.5?'level':x<4?'gentle':x<8?'uneven':'steep';
function roughSay(q,tilt,b){ if(q.lake) return `This is ${LAKES[b].name}, ${lakeSay(q.lake)}.${tilt!=null?` The lander floats there${tilt<1?'':`, leaning ${Math.round(tilt)}°`}.`:''}`; return `The ground is ${roughWord(q.slope)}, ${q.slope<1?'under 1':'about '+Math.round(q.slope)}° in most parts, and ${q.fit>.985?'nearly all':Math.round(q.fit*100)+'%'} of it is fit for this lander.${b&&q.ice?(s=>s&&' '+s)(iceSay(b,q.ice)):''}${tilt!=null?` It would stand ${tilt<1?'level':`leaning ${Math.round(tilt)}°`}.`:''}`; }

/* --- another spot --- */
/* The lander one may still choose for, or null: under way by itself, low enough, and not yet down. */
function spotLander(V){ const L=V&&V.at&&V.at.kind==='lander'&&V.at.ground&&V.at.lander; if(!L||L.rise) return null; if(groundHeld(L)) return V.land.S.body?null:L; const W=groundWay(L), t=ocNow(); return W.out&&t<W.end-3&&!/^(touch|ground)$/.test((groundNow(L,t)||{}).say)&&groundOver(L.body,groundNow(L,t).p,t)<SPOT_HIGH&&!L.burns.some(B=>B.t>t)?L:null; }
/* Where it will stand as things are. */
const spotNow=L=>groundHeld(L)?worldView.land.mark||worldView.land.aim:L.from.pad||(groundWay(L).out||{}).at||null;
/* Its state at this moment, as a new start. */
function spotFrom(L,t){ const q=groundNow(L,t); return {t,p:q.p.slice(),v:q.v.slice(),nose:q.nose.slice(),fuel:q.fuel,gear:!!q.gear,chute:q.chute?1:0,...(q.chute?{open:t-q.chute}:null),heat:q.heat||0,...(q.soak?{soak:q.soak,peak:q.peak}:null),...(L.from.base!=null?{base:L.from.base}:null),...(/^(brake|final)$/.test(q.say)?{lit:true}:null),...(q.say==='final'?{last:true}:null)}; }
/* Send it to another spot. Tries the whole of it first, and leaves everything as it was when that does not work. Returns {ok, say}. */
function spotGo(L,s){
  const b=L.body, t=ocNow(); if(groundHeld(L)){ const H=worldView.land; H.mark={lat:s.lat,lon:s.lon}; return {ok:true,say:'The mark is there. T hands over to the autopilot, which goes to it.'}; }
  const W=groundWay(L), at=(W.out||{}).at; if(at&&spotFar(b,at,s)>SPOT_FAR) return {ok:false,say:'That is too far from where it comes down.'}; const from=Object.assign(spotFrom(L,t),{pad:{lat:s.lat,lon:s.lon}}), X=groundFly(b,L.k,from,[]); if(!X.out||!/soft|hard/.test(X.out.grade)) return {ok:false,say:X.dry?'There is not enough propellant to get there.':X.out&&/heavy/.test(X.out.why||'')?'It would sink there.':X.out&&/boulder/.test(X.out.why||'')?'It would come down on a boulder there.':X.out&&/lean|tip|went|broke|hull/.test(X.out.why||'')?'It would fall over there.':'It cannot get there any more.'};
  const left=L.k.ve*Math.log((L.k.dry+X.S.fuel)/L.k.dry); if(left<8) return {ok:false,say:'There is not enough propellant to get there.'}; L.from=JSON.parse(JSON.stringify(from)); L.burns=[]; L.site={lat:s.lat,lon:s.lon}; L.rev=(L.rev||0)+1; return {ok:true,say:`It goes there, and ${X.out.wet==='float'?'floats':'stands'} ${X.out.tilt<1?'level':`leaning ${Math.round(X.out.tilt)}°`}. ${fI(Math.round(left))} m/s left after that.${X.out.grade==='hard'?' It is a rough landing there: something may break.':''}`,hard:X.out.grade==='hard'};
}
const spotFar=(b,p,q)=>{ const k=Math.PI/180; return groundR(b)*Math.hypot((q.lat-p.lat)*k,((q.lon-p.lon+540)%360-180)*k*Math.cos(p.lat*k)); };
function spotDo(s){ const V=worldView, L=spotLander(V); if(!L||!s) return false; const r=spotGo(L,s); announceAction(r.say); if(V.land) V.land.say=r.say; V.spotSaid=r.say; if(r.ok) worldList(true); worldShow(true); return r.ok; }
function spotStep(e,n){ const V=worldView, L=spotLander(V), s=L&&spotNow(L); return !!s&&spotDo(groundPast(L.body,s,e*SPOT_STEP,n*SPOT_STEP)); }
/* The best ground within reach of the spot it has now. */
function spotBetter(){ const V=worldView, L=spotLander(V), s=L&&spotNow(L); return !!s&&spotDo(groundLevel(L.body,s,120,2*touchShape(L.k,{fuel:0}).reach)); }
function spotPick(){ const V=worldView; if(!V||!spotLander(V)) return false; V.pick=!V.pick; const e=$('wvStage'); if(e) e.style.cursor=V.pick?'crosshair':''; V.spotSaid=V.pick?'Click on the ground where it should stand.':''; worldShow(true); return true; }
function spotPaint(){ const V=worldView; if(!V) return false; V.slopes=!V.slopes; worldShow(true); return true; }
/* The ground seen at a point of the picture (0 to 1 across and down): {lat, lon}, or null. */
function spotSeen(V,b,x,y,t){
  if(typeof THREE==='undefined'||!V.cam||!V.eyeNow) return null; const d=new THREE.Vector3(x*2-1,1-y*2,.5).unproject(V.cam).sub(V.cam.position).normalize(), way=[d.x,-d.z,d.y], eye=ocLess(V.eyeNow.at,worldBody(b,t)); return spotRay(b,eye,way,t);
}
function spotRay(b,eye,way,t){ let r=0, was=0; for(let n=0;n<600&&r<4e4;n++){ const p=ocMix(eye,way,r), h=groundOver(b,p,t); if(h<=.05){ let lo=was, hi=r; for(let i=0;i<20;i++){ const m=(lo+hi)/2; if(groundOver(b,ocMix(eye,way,m),t)>0) lo=m; else hi=m; } return groundUnder(b,ocMix(eye,way,hi),t); } was=r; r+=Math.max(.3,h*.35); } return null; }
/* A click that was no drag. */
function spotClick(e){ const V=worldView, L=V&&V.pick&&spotLander(V), el=$('wvStage'); if(!L||!el||!el.getBoundingClientRect) return false; const r=el.getBoundingClientRect(), s=spotSeen(V,L.body,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,ocNow()); if(!s){ announceAction('There is no ground there.'); return true; } spotDo(s); return true; }
function spotKey(k){ const V=worldView; if(!V||!V.at||V.at.kind!=='lander'||!V.at.ground) return false; if(k==='g'||k==='G') return spotPaint(); if(k==='p'||k==='P') return spotPick(); return false; }

/* --- on the screen --- */
const spotButtons=V=>`<button class="btn ghost${V.pick?' on':''}" type="button" title="P" aria-pressed="${!!V.pick}" onclick="spotPick()">${V.pick?'Click on the ground':'Choose the spot'}</button><button class="btn ghost${V.slopes?' on':''}" type="button" title="G" aria-pressed="${!!V.slopes}" onclick="spotPaint()">Show steep ground</button>`;
function spotInfo(V,L){
  if(!V||spotLander(V)!==L||groundHeld(L)) return ''; const s=spotNow(L); if(!s) return ''; const W=groundWay(L), left=L.k.ve*Math.log((L.k.dry+Math.max(0,W.S.fuel))/L.k.dry), g=spotGrade(L.body,L.k,s), step=(l,e,n)=>`<button class="btn ghost" type="button" title="${SPOT_STEP} m" onclick="spotStep(${e},${n})">${l}</button>`;
  return `<h4>The spot</h4>${W.out.grade==='crash'?'':`<div class="shop-row"><span>It will ${W.out.wet==='float'?'float':'stand'}</span><b>${W.out.tilt<1?'level':`leaning ${Math.round(W.out.tilt||0)}°`}</b></div>`}<div class="shop-row"><span>Propellant left then</span><b>${fI(Math.round(left))} m/s</b></div>${(r=>r.fair?`<p class="shop-warn${r.bad?' bad':''}">There is ${boulderSay(r.top)} under it.</p>`:lakeDeep(L.body,s)>LAKE_TELL?`<p class="${W.out.grade==='crash'?'shop-warn':'dim'}">There is ${LAKES[L.body].name} under it, ${lakeSay(lakeDeep(L.body,s))}.${W.out.grade==='crash'?' This lander is not fit to float there.':''}</p>`:g==='bad'?`<p class="shop-warn">That is steep for this lander${iceAt(L.body,s)>ICE_TELL?' on ice':''}.</p>`:'')(boulderGrade(L.body,L.k,s))}${iceAt(L.body,s)>ICE_TELL?`<p class="dim">There is ${iceName(L.body)} under it, ${iceWord(L.body)}.</p>`:''}${V.spotSaid?`<p class="dim">${esc(V.spotSaid)}</p>`:''}<div class="orb-row">${spotButtons(V)}</div><div class="orb-row">${step('North',0,1)}${step('South',0,-1)}${step('East',1,0)}${step('West',-1,0)}<button class="btn ghost" type="button" onclick="spotBetter()">Look for level ground</button></div>`;
}
/* The ring on the ground. */
const SPOT_COLOURS={good:0x59d98a,fair:0xffc94d,bad:0xff5a4d};
function spotRing(V,t,rel){
  let o=V.ring; const x=V.at, L=x&&x.kind==='lander'&&x.ground&&x.lander, q=L&&!L.rise&&V.dist<20?groundNow(L,t):null, b=L&&L.body, s=q&&!/^(touch|ground)$/.test(q.say)&&groundOver(b,q.p,t)<SPOT_TELL?spotNow(L):null; const f=V.floors&&V.floors[b||x&&x.body]; if(f&&f.material.uniforms.uWarn) f.material.uniforms.uWarn.value=V.slopes&&L&&!L.rise&&q&&!/^(touch|ground)$/.test(q.say)?Math.tan(groundSafe(L.k)*Math.PI/180):0;
  if(V.pick&&!spotLander(V)){ V.pick=false; const e=$('wvStage'); if(e) e.style.cursor=''; } if(!s){ if(o) o.visible=false; return; }
  if(!o){ const g=new THREE.RingGeometry(.86,1,64), c=new THREE.RingGeometry(0,.05,20); o=V.ring=new THREE.Group(); const m=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,depthTest:false,depthWrite:false,side:THREE.DoubleSide}); for(const y of [g,c]){ const k=new THREE.Mesh(y,m); k.renderOrder=4; o.add(k); } o.userData.m=m; V.near.add(o); }
  const w=touchShape(L.k,{fuel:0}).reach*1.15, F=groundEast(b,s,t), l=groundLie(b,s,2*w).up, n=ocUnit(ocMix(ocMix(ocTimes(F[0],l[0]),F[1],l[1]),F[2],l[2])), p=ocMix(ocTimes(F[2],groundR(b)+groundHigh(b,s)+.15),worldBody(b,t),1), far=ocLen(rel(p)); o.visible=true; o.position.copy(orbV(rel(p))); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),orbV(n)); o.scale.setScalar(Math.max(w,far*.012)); o.userData.m.color.setHex(SPOT_COLOURS[spotGrade(b,L.k,s)]);
}
