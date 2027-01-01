/* ---------- OV-E3: heat shields, parachutes and landing motors as parts you choose ----------
   One catalogue for three kinds of craft: the capsule of a crew (capsule.js), a lander for a world with air (ground.js), and a ship with nobody aboard that should come home (free-flight.js).
   A choice that is not made is what it always was: the stock capsule, and the standard set of a lander. This file says what each part can bear and what it weighs; who flies with it says what becomes of it.
   RULE: no chance. The workshop flies the same way down as the flight itself, so what fails was named before. */

/* eats: J a kilo takes away; soak: kg/m² that only keep what is behind it cool; flux: W/m² that it bears at most; frame: kg/m² of what holds it up; wide: how much wider than the craft it gets; price: $M a kilo. */
const SHIELDS={
  ablator:{name:'Ablative heat shield',eats:4e6,soak:12,flux:1.5e8,frame:0,wide:1,price:.0015,about:'Chars and wears away, and takes the heat with it. Good for any speed.'},
  sink:{name:'Beryllium heat sink',eats:1.9e6,soak:0,flux:1.9e6,frame:0,wide:1,price:.006,about:'A thick metal plate that soaks up the heat. Lightest for a short hop, heavy from orbit.'},
  carbon:{name:'Light carbon ablator',eats:9e6,soak:7,flux:1.2e7,frame:0,wide:1,price:.007,needs:'advanced_composite_structures',about:'As an ablative shield, at about half the weight.'},
  fold:{name:'Inflatable heat shield',eats:7e6,soak:2.5,flux:5e5,frame:2,wide:2.2,price:.008,needs:'inflatable_shields',about:'Packed small, and blown up in space to more than twice as wide. Slows down higher up, where it is cooler. Not for the speeds of a way home from far.'}};
/* kg: for each m² of cloth and its lines; holds: Pa at which it tears. */
const CANOPIES={
  nylon:{name:'Nylon parachutes',kg:.16,holds:3800,price:.0004,about:'Need small parachutes before them, or they tear.'},
  strong:{name:'Kevlar-ribbed parachutes',kg:.21,holds:7000,price:.0014,needs:'parachute_recovery',about:'Hold at twice the push, so they can open without small ones before them.'}};
const SHIELD_SPARE=1.35, SHIELD_LOWER=2, SHIELD_KEEP=.4, CANOPY_CD=.8, SOFT_MOST=8; // thickness to spare when it is fitted for you; how much wider than the craft a stiff shield may be: it must go under the nose cover; the share of `soak` that a lander needs, with nobody against the wall; drag of cloth; m/s that landing motors take off at most
const partOpen=q=>!q.needs||!!state.research[q.needs], shieldOf=k=>SHIELDS[k]||SHIELDS.ablator, canopyOf=k=>CANOPIES[k]||CANOPIES.nylon, softOpen=()=>!!state.research.landing_motors;
/* Kilo on each m² that so much heat asks for. */
const shieldNeeds=(load,k)=>{ const q=shieldOf(k); return load/q.eats+q.soak; };
const softKg=(kg,dv)=>dv>0?16+kg*(Math.exp(dv/2100)-1)*1.7:0;
const shieldPick=(list,cur,act,off)=>`<div class="shop-tabs">${Object.entries(list).filter(([k,q])=>k===cur||partOpen(q)).map(([k,q])=>`<button type="button" class="${k===cur?'on':''}" aria-pressed="${k===cur}" data-info="air:${k}" title="${esc(q.about)}" ${off||''} onclick="${act}('${k}')">${q.name}</button>`).join('')}</div>`;
const shieldShut=list=>{ const L=Object.values(list).filter(q=>!partOpen(q)); return L.length?`<p class="dim">${L.map(q=>`${q.name}: needs ${RESEARCH.find(r=>r.id===q.needs).name.replace(/&amp;/g,'&')}`).join('. ')}.</p>`:''; };

/* --- the capsule --- */
/* A capsule design as enFly() wants it. d: {shield, chute, brake, lift} and, when chosen, kind, cloth, drogue (false: none), soft. */
function capShape(cap,d,kg,bears){
  const q=shieldOf(d.kind), W=enWide(kg); return Object.assign(cap,{area:W.area*q.wide*q.wide,width:W.width*q.wide,nose:W.nose*q.wide},d.lift?{lift:cap.lift||EN_LIFT[2],feel:cap.feel||EN_FEEL[2]}:{lift:0,feel:0},{mains:Math.max(1,d.chute*CANOPY_CD),shield:d.shield,eats:q.eats,soak:q.soak,flux:q.flux,holds:canopyOf(d.cloth).holds,bold:d.drogue===false,soft:d.soft||0,bears});
}
/* The thickness and the cloth this design needs for this job. */
function capFit(m,d){
  if((!d.kind||d.kind==='ablator')&&(!d.cloth||d.cloth==='nylon')&&d.drogue!==false&&!d.soft&&!d.bags&&d.right!==false) return capsuleStock(m); const kg=capStockKg(m.crew), v=8.5; d=Object.assign({},d,{shield:60}); for(let i=0;i<3;i++){ const r=capsuleRead(m,d); d.shield=clampA(Math.ceil((r&&r.need||CAP_SOAK)*SHIELD_SPARE),CAP_KNOBS.shield.min,CAP_KNOBS.shield.max); } d.chute=Math.ceil(2*kg*FM_G0/(1.225*v*v)/CANOPY_CD/5)*5; if(d.drogue===false){ const x=capsuleRead(m,d); if(x&&x.E.tornAt>=0) d.drogue=true; } return d;
}
const capPrice=(d,seats)=>{ const w=capWeighs(d,seats), q=shieldOf(d.kind); return w.shield*q.price+(q.wide>1?.35:0)+w.chute*canopyOf(d.cloth).price*5+(d.soft>0?.25:0)+(d.bags?.06:0); };
/* $M more than the stock capsule. */
function capsuleCost(m){ const d=m&&m.crew>0?capsuleOf(m):null; return d?Math.max(0,capPrice(d,m.crew)-capPrice(capsuleStock(m),m.crew)):0; }

/* --- a lander for a world with air --- */
/* f.gear: nothing, true (the standard set), or {kind, thick, wide, cloth, chute}: kg/m², m across, m². */
const gearOwn=g=>g&&typeof g==='object'?g:null;
/* How far out the lander reaches with its legs folded, and what reaches farthest: [{name, r}], widest first. */
function gearReach(design){
  const B=LANDER_BASES[design.base], C=LANDER_CABINS[design.cabin], body=Math.max(...[0,45,90,135].map(a=>Math.max(B.r(a),C.r(a)))), out=landerSpread(design).map(q=>q.d.reach?{name:'folded legs',r:B.r(q.a)+.35}:{name:partLow(q.d.name),r:q.p.on==='deck'?q.r+q.d.w/2:q.r+q.d.out}); out.push({name:'hull',r:body}); return out.sort((a,b)=>b.r-a.r);
}
const gearWidest=(g,design)=>{ const r=gearReach(design)[0].r*2; return Math.round(r*(shieldOf(g.kind).wide>1?4:SHIELD_LOWER)*10)/10; };
/* What it weighs and does, for a lander of so many kilo without it. */
function gearFacts(g,design,kg){
  const q=shieldOf(g.kind), c=canopyOf(g.cloth), A=Math.PI/4*g.wide*g.wide, stiff=q.wide>1?0:4, out=[...new Set(gearReach(design).filter(x=>x.r>g.wide/2+.05).map(x=>x.name))];
  const shield=A*(g.thick+q.frame+stiff)+(q.wide>1?18:0), cloth=g.chute*c.kg*(g.chute>0?1.15:1)+(g.chute>0?4:0); return {kg:Math.round(shield+cloth),shield,cloth,A,C:g.chute*CANOPY_CD,nose:g.wide*(q.wide>1?.45:.6),eats:q.eats,soak:q.soak*SHIELD_KEEP,thick:g.thick,flux:q.flux,holds:c.holds,out,wide:g.wide,kind:g.kind||'ablator',price:shield*q.price+(q.wide>1?.35:0)+cloth*c.price*5};
}
/* What the air does to a shield of its own in h seconds. Says why it is lost, or ''. */
function gearHeat(b,X,S,rho,v,h){
  const q=AIR_GAS[b].heat*Math.sqrt(rho/X.nose)*v*v*v; S.soak=(S.soak||0)+q*h; if(q>(S.peak||0)) S.peak=q; if(X.out.length&&S.heat>GROUND_BURNS) return `its ${X.out[0]} stuck out from behind the heat shield`; return q>X.flux?'its heat shield got hotter than it can bear':S.soak/X.eats+X.soak>X.thick?'its heat shield burned through':'';
}
/* The way down through the air of a world, as from the orbit a ship usually has there. The autopilot flies it. {ok, why, soak, peak, torn, v: m/s where the engine or the parachute has it in hand} */
const _gearTries=new Map();
function gearTry(b,f){
  const key=b+(fastKnown()?'+':'')+JSON.stringify(f), had=_gearTries.get(key); if(had) return had; const K=groundKOf(f), R=groundR(b), mu=moonMu(b), A=groundAir(b), T=TRIP_TO[b], r=b==='titan'?moonletLow(b):T.r, far=T?2*T.a-r:r, x=airTry(b,K,far,airDip(b,K,far)).x;
  if(_gearTries.size>60) _gearTries.clear(); _gearTries.set(key,x); return x;
}
/* One way in, flown by the autopilot: from an orbit that reaches out to `far`, with its low point dip times the thickness of the air over the ground. */
function airTry(b,K,far,dip){
  const R=groundR(b), mu=moonMu(b), A=groundAir(b), top=R+A[1]*15.9, low=R+dip*A[1], h=Math.sqrt(2*mu*far*low/(far+low)), v=Math.sqrt(mu*(2/top-2/(far+low))), side=h/top, drop=-Math.sqrt(Math.max(0,v*v-side*side));
  const t=ocNow(), u=groundDir(b,{lat:0,lon:0},t), e=ocUnit(ocCross(groundPole(b),u)), S={t,p:ocTimes(u,top),v:ocMix(ocTimes(e,side),u,drop),nose:ocTimes(e,-1),fuel:K.fuel,gear:K.gear>0,chute:0,wait:true,flat:true}, W=groundFly(b,K,S,[],true,true), o=W.out||{}, fast=o.grade==='soft'&&ocLen(ocLess(W.S.v,groundWind(b,W.S.p)))>25, x={ok:/soft|hard/.test(o.grade)&&!fast,why:fast?'it is still too fast near the ground: a bigger parachute, a wider shield or a stronger engine':o.grade==='burned'?o.why||'it burns up without a heat shield':W.dry?'it runs out of fuel on the way down':o.why||'it does not come down',soak:W.S.soak||0,peak:W.S.peak||0,torn:!!W.S.torn,left:Math.round(W.S.fuel),told:airTold(b,W.S)}; return {x,W};
}
/* A set that is right for a world: as wide as it must be, as thick as the heat asks, as much cloth as helps. */
function gearFit(b,f,kind,cloth){
  kind=kind||'ablator'; cloth=cloth||'nylon'; const reach=gearReach(f.design)[0].r*2, K=groundCraft(Object.assign({},f,{gear:false})), A=groundAir(b), M=K.dry+K.fuel, fold=shieldOf(kind).wide>1, thin=Math.sqrt(2*100*groundG(b)/A[0])>40, want=Math.sqrt(M*1.12/(1.5*Math.PI/4*(fold?45:100)))/reach, g={kind,cloth,thick:60,wide:Math.ceil(reach*(fold?clampA(want,1.6,4):thin?clampA(want,1.06,SHIELD_LOWER):1.06)*10)/10,chute:thin?clampA(Math.round(M/9/CANOPY_CD/5)*5,20,2000):0};
  for(let i=0;i<2;i++){ const x=gearTry(b,Object.assign({},f,{gear:Object.assign({},g,{thick:i?Math.max(g.thick,8)*2:80})})); g.thick=clampA(Math.ceil((x.soak/shieldOf(kind).eats+shieldOf(kind).soak*SHIELD_KEEP)*SHIELD_SPARE*2)/2,1,300); } return g;
}
/* In the workshop: what each world with air makes of it. */
const gearWorlds=()=>Object.keys(GROUND).filter(b=>groundAir(b));
function gearHTML(f,set,slide,off){
  const g=gearOwn(f.gear); if(!g) return ''; const X=gearFacts(g,f.design,0), q=shieldOf(g.kind), row=(k,x,bad)=>`<div class="shop-row${bad?' bad':''}"><span>${k}</span><b>${x}</b></div>`; const rows=gearWorlds().map(b=>{ const r=gearTry(b,f), need=r.soak?r.soak/q.eats+q.soak*SHIELD_KEEP:0; return row(groundName(b),r.ok?`comes down. ${need.toFixed(1)} of ${g.thick} kg/m² used${r.torn?', but the parachute tears':''}`:r.why,!r.ok); }).join('');
  return `<h3>Against the air</h3>${shieldPick(SHIELDS,g.kind||'ablator','gearKind',off)}<p class="dim">${q.about}</p>${slide('gearThick','Thickness',[1,120],.5,g.thick,'kg/m²')}${slide('gearWide','Width',[1,gearWidest(g,f.design)],.1,g.wide,'m')}${X.out.length?`<p class="shop-warn bad">${esc(X.out.slice(0,3).join(', ').replace(/^./,c=>c.toUpperCase()))} ${X.out.length>1||/s$/.test(X.out[0])?'stick':'sticks'} out into the wind. It must be ${(gearReach(f.design)[0].r*2).toFixed(1)} m wide.</p>`:''}
    ${shieldPick(CANOPIES,g.cloth||'nylon','gearCloth',off)}${slide('gearChute','Parachute',[0,2000],5,g.chute,'m²')}${row('Shield and parachute',`${fI(X.kg)} kg`)}${rows}
    ${set?'':`<div class="row"><label>Fit it for</label>${gearWorlds().map(b=>orbBtn(groundName(b),`freeChange('gearFit','${b}')`)).join('')}</div>`}${shieldShut(Object.assign({},SHIELDS,CANOPIES))}`;
}
const gearKind=k=>freeChange('gearKind',k), gearCloth=k=>freeChange('gearCloth',k);
function gearChange(f,k,v){
  const g=Object.assign({},gearOwn(f.gear)), n=Number(v)||0; if(k==='gearFit'){ if(!groundAir(v)) return f; return Object.assign({},f,{gear:gearFit(v,f,g.kind,g.cloth)}); } if(!gearOwn(f.gear)) return f;
  if(k==='gearKind'&&SHIELDS[v]&&partOpen(SHIELDS[v])){ const was=shieldOf(g.kind).wide>1; g.kind=v; if(was!==shieldOf(v).wide>1) g.wide=Math.ceil(gearReach(f.design)[0].r*2*(was?1.06:2)*10)/10; } else if(k==='gearCloth'&&CANOPIES[v]&&partOpen(CANOPIES[v])) g.cloth=v; else if(k==='gearThick') g.thick=clampA(Math.round(n*2)/2,1,120); else if(k==='gearWide') g.wide=clampA(Math.round(n*10)/10,1,gearWidest(g,f.design)); else if(k==='gearChute') g.chute=clampA(Math.round(n/5)*5,0,2000); return Object.assign({},f,{gear:g});
}

/* --- a ship with nobody aboard that comes home --- */
/* An inflatable shield on its nose and parachutes at its tail, sized for the ship with empty tanks. {wide, thick, chute, kg}. */
const backOpen=()=>partOpen(SHIELDS.fold);
const _backSets=new Map();
function backSet(dry){ const had=_backSets.get(dry); if(had) return Object.assign({},had); const q=SHIELDS.fold, M=dry*1000*1.12, wide=Math.ceil(Math.max(3.2,Math.sqrt(M/(1.5*55)*4/Math.PI))*10)/10, A=Math.PI/4*wide*wide, chute=Math.ceil(2*M*FM_G0/(1.225*8.5*8.5)/CANOPY_CD/5)*5, R=FM_RE+350e3, w=FM_SPIN*.88, from=enFromOrbit({r:R,vr:0,vh:Math.sqrt(FM_MU/R),w},80), E=enFly({kg:M,area:A,width:wide,nose:wide*.45,lift:0,feel:0,mains:chute*CANOPY_CD},from,{dt:.5}), thick=Math.ceil((E.load/q.eats+q.soak)*1.5*2)/2, set={wide,thick,chute,kg:Math.round(A*(thick+q.frame)+18+chute*CANOPIES.nylon.kg)}; if(_backSets.size>50) _backSets.clear(); _backSets.set(dry,set); return Object.assign({},set); }
function backBody(a){ const s=a.resources.back, q=SHIELDS.fold, kg=(ocDry(a)+Math.max(0,a.resources.fuel||0))*1000, A=Math.PI/4*s.wide*s.wide; return {home:true,whole:true,seats:0,kg,design:{kind:'fold',shield:s.thick,chute:s.chute},cap:{kg,area:A,width:s.wide,nose:s.wide*.45,lift:0,feel:0,mains:s.chute*CANOPY_CD,shield:s.thick,eats:q.eats,soak:q.soak,flux:q.flux,holds:CANOPIES.nylon.holds}}; }

/* --- what it looks like --- */
/* An inflatable shield w m across: rings of hose under a cloth, a blunt cone that opens upward (+y). k: 0 packed, 1 blown up. */
function foldMesh(w,inner){
  const G=new THREE.Group(), cloth=heatSkin(new THREE.MeshStandardMaterial({color:0xb9b2a2,roughness:.92,metalness:.02,side:THREE.DoubleSide})), hose=new THREE.MeshStandardMaterial({color:0xd8cfae,roughness:.8,metalness:0}), R=w/2, in_=inner?Math.min(inner*1.03,R*.7):R*.26, cap=in_*.34, n=7, r=(R-in_)/n/1.75, slope=.42, P=[[0,-cap],[in_*.35,-cap*.93],[in_*.68,-cap*.62],[in_*.9,-cap*.22],[in_,0]]; cloth.userData.own=true;
  for(let i=0;i<n;i++){ const q=in_+(i+.5)*(R-in_)/n; P.push([q,(q-in_)*slope-r*.15+(i%2?.012:0)*R]); const t=new THREE.Mesh(new THREE.TorusGeometry(q,r,10,56),hose); t.rotation.x=Math.PI/2; t.position.y=(q-in_)*slope+r*.95; t.userData.info='air:fold'; G.add(t); } P.push([R,(R-in_)*slope],[R*1.005,(R-in_)*slope+r*.9]);
  const o=new THREE.Mesh(new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(p[0],p[1])),64),cloth); o.userData.info='air:fold'; G.add(o); const ring=new THREE.Mesh(new THREE.CylinderGeometry(in_*.96,in_*.9,in_*.16,40),new THREE.MeshStandardMaterial({color:0x8b949a,roughness:.5,metalness:.5})); ring.position.y=in_*.04; G.add(ring); G.userData={R,cloth,deep:(R-in_)*slope}; return G;
}
const foldOpen=(G,k)=>{ const s=.2+.8*k; G.visible=k>.02; G.scale.set(s,.3+.7*k,s); };
