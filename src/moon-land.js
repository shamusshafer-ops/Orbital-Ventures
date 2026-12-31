/* ---------- OV-W4b-2: the landing in the same world ----------
   Every landing place is a real spot on the Moon, and the way in is aimed so that the orbit passes over it. The lander leaves the ship half a lap before, falls to 15 km, brakes, and is a kilometre up at the second the landing screen (landing.js) takes over.
   Afterwards it stands there, on the map too, until it lifts off to meet the ship. What stays behind is kept in state.moonSites.
   Nothing here decides anything about the landing. A place is a direction from the Moon's middle; `spot` sets landings at one place a little apart. */
const MOON_AT={tranquility:[.67,23.47],descartes:[-8.97,15.5],hadley:[26.13,3.63],pole:[-84,0]}, MOON_POLE_WAYS=12; // degrees north and east. The Sun goes round the pole's horizon once a month, so a landing there picks the side that is lit: `spot` counts these ways round first
const MOON_BRAKE=690, MOON_CLIMB=440, MOON_DIP=15000, MOON_RISE=17000, MOON_GATE=[1150,1000,40,-30]; // s; m of the lowest points on the way down and up; and how the landing screen begins: m short of the place, m up, m/s ahead, m/s up
/* The Moon keeps one face to the Earth: ahead to the Earth, to its east, to its north. */
function moonAxes(t){ const Z=worldEq([0,0,1]), e=ocTimes(ocUnit(worldMoon(t)),-1), X=ocUnit(ocMix(e,Z,-ocDot(e,Z))); return [X,ocCross(Z,X),Z]; }
function moonSpotAt(place,spot){ const ring=place==='pole'?MOON_POLE_WAYS:1, way=(spot||0)%ring, q=(q=>[q[0],q[1]+way*360/ring])(MOON_AT[place]||MOON_AT.tranquility), d=Math.PI/180; spot=Math.floor((spot||0)/ring); const a=spot*2.4, r=spot?1.1*Math.sqrt(spot)/MOON_R*1000:0, la=q[0]*d+r*Math.sin(a), lo=q[1]*d+r*Math.cos(a)/Math.max(.05,Math.cos(q[0]*d)); return [Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)]; } // on the Moon's own axes
function moonSpot(place,t,spot){ const c=moonSpotAt(place,spot), [X,Y,Z]=moonAxes(t); return ocMix(ocMix(ocTimes(X,c[0]),Y,c[1]),Z,c[2]); }
/* How high the Sun stands there, in degrees. */
const moonSunUp=(place,t,spot)=>Math.asin(clampA(ocDot(moonSpot(place,t,spot),ocUnit(ocLess(worldBody('sun',t),worldMoon(t)))),-1,1))*180/Math.PI;
/* Somewhere new each time, in order, but only by day. Near the pole the Sun is always about on the horizon, so that will do when the others are dark. */
function moonPlaceFor(t){ const all=Object.keys(LAND_PLACES), first=landingPlaceNow(), i=all.indexOf(first); for(let k=0;k<all.length;k++){ const p=all[(i+k)%all.length]; if(p==='pole'||moonSunUp(p,t)>2) return {place:p,dark:k?first:null}; } return {place:'pole',dark:first}; }
/* Which spot there: clear of what already stands, and at the pole on the side with the most light over the days on the ground. */
function moonSpotFor(place,t){ const n=(state.moonSites||[]).filter(s=>s.place===place).length; if(place!=='pole') return n; let best=0, most=-99; for(let i=0;i<MOON_POLE_WAYS;i++){ const s=moonSunUp(place,t+1.5*OC_DAY,i); if(s>most){ most=s; best=i; } } return best+n*MOON_POLE_WAYS; }
/* The way round, seen from above, that takes a craft coming in along `s` over the place: against the Moon's own way when there is a choice. */
function moonOverPlane(s,place,t,N){ const n=ocCross(s,moonSpot(place,t)), l=ocLen(n); return l<.03?null:ocTimes(n,(ocDot(n,N)>0?-1:1)/l); }

/* --- when --- */
/* From second `from`: when a craft in this orbit is `ahead` radians past the place. */
function moonWhen(orb,place,spot,ahead,from){
  const o=moonShape(orb), w=2*Math.PI/o.lap, gap=t=>{ const p=moonOn(orb,t).p, d=moonSpot(place,t,spot); let x=(ahead-Math.atan2(ocDot(ocCross(d,p),o.n),ocDot(d,ocMix(p,o.n,-ocDot(p,o.n)))))%(2*Math.PI); return x<0?x+2*Math.PI:x; }; let t=from+gap(from)/w; for(let i=0;i<5;i++){ let x=gap(t); if(x>Math.PI) x-=2*Math.PI; t+=x/w; } return t<from-1?t+o.lap:t;
}
/* The ellipse between the ship's height and a low point: half its lap, and the speed at the low point. */
const moonHalf=(high,low)=>{ const a=(high+low)/2; return {half:Math.PI*Math.sqrt(a*a*a/MOON_MU),v:Math.sqrt(MOON_MU*(2/low-1/a))}; };
const moonDownArc=E=>(E.v*MOON_BRAKE*.44)/MOON_R, moonUpArc=E=>(E.v*MOON_CLIMB*.42)/MOON_R;
function moonLandWhen(orb,place,spot,from){ const o=moonShape(orb), E=moonHalf(o.a,MOON_R+MOON_DIP), w=2*Math.PI/o.lap, t=moonWhen(orb,place,spot,w*(MOON_BRAKE+E.half)-Math.PI-moonDownArc(E),from); return {t,part:t-MOON_BRAKE-E.half}; }
function moonLiftWhen(orb,place,spot,from){ const o=moonShape(orb), E=moonHalf(o.a,MOON_R+MOON_RISE), w=2*Math.PI/o.lap; return moonWhen(orb,place,spot,Math.PI+moonUpArc(E)-w*(MOON_CLIMB+E.half),from); }
/* The landing and the lift-off for a trip that leaves the Moon at second `leave`. The lander stays the days it was built for (`w.ground`), or as long as the trip lets it, and the rest of the wait is in the ship. */
const moonGround=B=>B?Math.max(.1,Math.min(B.stay||2,B.real==null?99:B.real)):2;
function moonLandEv(orb,w,from,leave,lap){
  const late=leave-1.6*lap, up0=leave-2.6*lap; if(!w.place) return [{k:'land',t:from,dv:null},{k:'up',t:leave-2.5*lap,dv:null}]; const L=moonLandWhen(orb,w.place,w.spot,Math.max(from,orb.t+1.2*lap)); let up=moonLiftWhen(orb,w.place,w.spot,Math.max(L.t+1800,Math.min(up0,L.t+(w.ground||2)*OC_DAY-lap))); if(up>late) up-=lap; return [{k:'part',t:L.part,dv:null},{k:'land',t:L.t,dv:null},{k:'up',t:Math.max(up,L.t+3600),dv:null}];
}
/* A round orbit that misses the place: the burn, where the two planes cross, that turns it. Null when it passes near enough. */
function moonTurnTo(orb,place,spot,at){
  const n=moonShape(orb).n, d=moonSpot(place,at,spot), off=Math.asin(clampA(ocDot(n,d),-1,1)); if(Math.abs(off)<.035) return null; const to=ocUnit(ocMix(n,d,-ocDot(n,d))), x=ocUnit(ocCross(n,d)), o=moonShape(orb); let best=null;
  for(const u of [x,ocTimes(x,-1)]){ const p=moonOn(orb,orb.t+600).p; let a=Math.atan2(ocDot(ocCross(p,u),n),ocDot(p,u)); if(a<0) a+=2*Math.PI; const t=orb.t+600+a/(2*Math.PI)*o.lap; if(!best||t<best) best=t; }
  const s=moonOn(orb,best), r=ocUnit(s.p), up=ocDot(s.v,r), f=ocUnit(ocCross(to,r)), v=ocMix(ocTimes(f,ocLen(ocMix(s.v,r,-up))),r,up); return {off,s:{t:best,b:'moon',p:s.p,v},dv:ocLen(ocLess(v,s.v))};
}

/* --- where the lander is --- */
const moonEase=(a,b,va,vb,T,t)=>{ const x=clampA(t/T,0,1), y=x*x, z=y*x; return a*(2*z-3*y+1)+va*T*(z-2*y+x)+b*(3*y-2*z)+vb*T*(z-y); }; // from a to b in T seconds, with these speeds at the ends
let _moonWayDown=new WeakMap();
function moonLanderWay(P){
  const e=k=>P.ev.find(x=>x.k===k), part=e('part'), land=e('land'), up=e('up'); if(!P.place||!part||!land) return null; const key=[part.t,land.t,up&&up.t,P.place,P.spot].join(), was=_moonWayDown.get(P); if(was&&was.key===key) return was;
  const leg=t=>moonLegAt(P,t), W={key,part:part.t,land:land.t,up:up?up.t:Infinity,place:P.place,spot:P.spot||0}, plan=(t,arcOf,low)=>{ const s=leg(t), n=moonShape(s).n, d=moonSpot(P.place,t,P.spot), m=ocUnit(ocMix(n,d,-ocDot(n,d))), E=moonHalf(ocLen(s.p),MOON_R+low), arc=arcOf(E), at=a=>ocMix(ocTimes(d,Math.cos(a)),ocCross(m,d),Math.sin(a)); return {at,E,arc,m,d}; };
  { const Q=plan(land.t,moonDownArc,MOON_DIP), u=Q.at(-Q.arc), s={p:ocTimes(u,MOON_R+MOON_DIP),v:ocTimes(ocCross(Q.m,u),Q.E.v)}; W.down={Q,s,t:land.t-MOON_BRAKE}; const a=worldCoast(s.p,s.v,part.t-W.down.t,MOON_MU).p; W.down.off=ocLess(leg(part.t).p,a); }
  if(up){ const Q=plan(up.t,moonUpArc,MOON_RISE), u=Q.at(Q.arc), s={p:ocTimes(u,MOON_R+MOON_RISE),v:ocTimes(ocCross(Q.m,u),Q.E.v)}, t=up.t+MOON_CLIMB; W.rise={Q,s,t,end:t+Q.E.half}; W.rise.off=ocLess(leg(W.rise.end).p,worldCoast(s.p,s.v,Q.E.half,MOON_MU).p); W.end=W.rise.end; } else W.end=Infinity; _moonWayDown.set(P,W); return W;
}
/* Metres from the Moon's middle, and what it is doing: 'down' falling, 'brake', 'ground', 'climb', 'meet'. Null while it is part of the ship. */
function moonLander(P,t){ if(P.ground===true){ const q=groundPose(P,t); return q&&q.L; } if(farOf(P)) return marsLander(P,t);
  const W=moonLanderWay(P); if(!W||t<W.part||t>=W.end) return null; const ease=x=>{ x=clampA(x,0,1); return x*x*(3-2*x); };
  if(t<W.down.t){ const D=W.down, s=worldCoast(D.s.p,D.s.v,t-D.t,MOON_MU); const q=ocMix(s.p,D.off,1-ease((t-W.part)/(D.t-W.part))), at=t-W.part<PART_JOIN&&moonLegAt(P,t).p, g=at&&P.release?partGap(P,t,ocLess(q,at)):null; return {phase:'down',p:g?ocMix(at,g,1):q}; }
  if(t<=W.land){ const D=W.down, Q=D.Q, x=t-D.t, G=MOON_GATE; return {phase:'brake',p:ocTimes(Q.at(moonEase(-Q.arc*MOON_R,-G[0],Q.E.v,G[2],MOON_BRAKE,x)/MOON_R),MOON_R+moonEase(MOON_DIP,G[1],0,G[3],MOON_BRAKE,x))}; }
  if(!P.down) return null; if(t<W.up) return {phase:'ground',p:ocTimes(moonSpot(W.place,t,W.spot),MOON_R)}; const R=W.rise, Q=R.Q, x=t-W.up;
  if(t<R.t) return {phase:'climb',p:ocTimes(Q.at(moonEase(0,Q.arc*MOON_R,0,Q.E.v,MOON_CLIMB,x)/MOON_R),MOON_R+moonEase(0,MOON_RISE,0,0,MOON_CLIMB,x))}; const s=worldCoast(R.s.p,R.s.v,t-R.t,MOON_MU); return {phase:'meet',p:ocMix(s.p,R.off,ease((t-R.t)/(R.end-R.t)))};
}
/* Which way its top points, and whether its engine burns. The engine holds it up and slows it, so its push says how it leans. */
function moonLanderPose(P,t){ if(P.ground===true) return groundPose(P,t); if(farOf(P)) return marsLanderPose(P,t);
  const L=moonLander(P,t); if(!L) return null; const up=ocUnit(L.p); if(L.phase==='ground') return {L,up,nose:up,fire:false}; const at=x=>(moonLander(P,x)||L).p, W=moonLanderWay(P), fire=L.phase==='brake'||L.phase==='climb', lo=L.phase==='brake'?W.down.t:W.up, hi=L.phase==='brake'?W.land:W.rise&&W.rise.t, m=fire?clampA(t,lo+2,hi-2):t, a=at(m-2), b=at(m), c=at(m+2), v=ocTimes(ocLess(c,a),1/4);
  if(!fire){ const f=ocUnit(v), q=L.phase==='down'&&P.release?partPose(P,t,moonLegAt(P,t).v):null; if(q) return {L,up,v,fire:q.fire,nose:q.top,spin:q.spin,fold:q.fold,puff:q.puff,way:q.way}; return {L,up,v,fire,nose:L.phase==='down'?ocTimes(f,-1):f}; } const acc=ocTimes(ocMix(ocMix(a,c,1),b,-2),1/4), r=ocLen(b), push=ocUnit(ocMix(acc,b,MOON_MU/(r*r*r))), k=L.phase==='brake'?clampA((W.land-t)/30,0,1):1; return {L,up,v,fire,nose:ocUnit(ocMix(ocTimes(push,k),up,1-k))}; // upright when the landing screen begins
}
const moonLanderAway=rec=>{ const P=moonOf(rec); return P&&!P.live&&!!moonLander(P,ocNow()); };
/* The landing is over: does it stand there, and what is left when it goes. */
function moonTouched(ctx,ops){
  const P=ctx.moon, d=ops.landing; if(!P.place) return; P.down=!d||d.grade!=='abort'&&d.grade!=='crash'; if(!P.down||P.kept) return; P.kept=true; const B=(landingEnvFrom(ctx,P.spec||{})||{}).build;
  (state.moonSites=state.moonSites||[]).push({id:P.id,place:P.place,spot:P.spot||0,name:ctx.m.name,abs:absDay(),crew:ctx.m.crew||0,stays:!P.ev.some(e=>e.k==='up'),design:B?landerCopy(B.design):null});
}

/* --- on the map --- */
function moonLandThings(add,now){ groundThings(add,now); marsLandThings(add,now); /* OV-W4c-3b */
  const here=[]; for(const rec of moonFlights()){ const P=moonOf(rec); if(!P.place||P.live) continue; const land=P.ev.find(e=>e.k==='land'); if(land&&!land.done&&!P.lost) add({id:'place:'+rec.id,name:landPlace(P.place).name,group:'far',kind:'spot',body:'moon',place:P.place,spot:P.spot,at:t=>ocMix(ocTimes(moonSpot(P.place,t,P.spot),MOON_R),worldMoon(t),1)});
    const L=moonLander(P,now); if(L){ if(L.phase==='ground') here.push(P.id); add({id:'lander:'+rec.id,name:'Lander',group:'way',kind:'lander',body:'moon',rec,lander:P,at:t=>{ const q=moonLander(P,t); return q?ocMix(q.p,worldMoon(t),1):moonPlace(P,t); }}); } }
  for(const [i,s] of (state.moonSites||[]).entries()) if(!here.includes(s.id)) add({id:'landed:'+i,name:`${landPlace(s.place).name} lander`,group:'far',kind:'lander',body:'moon',landed:s,at:t=>ocMix(ocTimes(moonSpot(s.place,t,s.spot),MOON_R),worldMoon(t),1)});
}
function moonLanderInfo(x,t){ if(x.ground) return groundInfo(x,t); if(x.body==='mars') return marsLanderInfo(x,t);
  const row=(k,v)=>`<div class="shop-row"><span>${k}</span><b>${v}</b></div>`, act=(l,js,main)=>`<button class="btn ${main?'launch':'ghost'}" type="button" onclick="${js}">${l}</button>`; if(x.landed){ const s=x.landed; return row('Flight',esc(s.name))+row('At',landPlace(s.place).name)+row('Landed',dayToDate(s.abs))+(s.crew?row('Crew',s.crew):'')+`<p>${s.stays?'It still stands where it came down.':'The lower half still stands where it came down.'}</p>`; }
  const P=x.lander, W=moonLanderWay(P), q=moonLanderPose(P,t); if(!q) return ''; const id=esc(x.rec.id), v=q.v||[0,0,0], up=ocDot(v,q.up), side=ocLen(ocMix(v,q.up,-up)), say={down:'Falling toward the Moon',brake:'Engine on, slowing down',ground:'On the ground',climb:'Lifting off',meet:'On its way to the ship'}[q.L.phase], ship=moonPlace(P,t);
  return `<p class="moon-now">${say}</p>`+row('Place',landPlace(W.place).name)+(q.L.phase==='ground'?row('Lifts off','in '+orbTime(W.up-t)):row('Height',worldFar(ocLen(q.L.p)-MOON_R))+row('Speed across',speedText(side))+row(up<0?'Speed down':'Speed up',speedText(Math.abs(up))))+(t<W.down.t?row('Engine on','in '+orbTime(W.down.t-t)):'')+(t<W.land?row('Last kilometre','in '+orbTime(W.land-t)):'')+row('To the ship',worldFar(ocLen(ocLess(ship,ocMix(q.L.p,worldMoon(t),1)))))
   +`<div class="orb-row">${t<W.land?act(t<W.down.t-60?'Go on to: engine on':'Go on to the landing','moonDownSkip()',true):''}${act('Back to the ship',`worldPick('flight:${id}')`)}</div>`;
}
/* On to just before the engine lights, or to the last few seconds before the landing is yours. */
function moonDownSkip(){ const V=worldView, P=V&&V.at&&V.at.lander; if(!P) return false; if(P.ground===true) return groundSkip(); if(farOf(P)) return marsDownSkip(V,P); const W=moonLanderWay(P), t=ocNow(); V.skip=t<W.down.t-60?W.down.t-15:Math.max(t+.5,W.land-20); V.rate=1; worldShow(); return true; }
function moonFollow(id){ worldList(true); worldPick('lander:'+id); const V=worldView; if(V&&V.id==='lander:'+id){ V.want=.045; worldShow(true); return true; } return false; }

/* --- the ground from close by ---
   The photograph of the Moon has 5 km to a dot. Nearer than that, craters of every smaller size are worked out from the place itself, the same ones each time. The same sum draws the whole Moon and, low down, a patch of finer ground. */
const MOON_GROUND=`uniform sampler2D uMap; uniform float uOn, uGain; uniform vec3 uTint,uSun; uniform mat3 uRot; varying vec3 vP;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec3 dents(vec3 p,float s,inout float tone){ vec3 q=p/s, b=floor(q-.5), g=vec3(0.); for(int i=0;i<8;i++){ vec3 c=b+vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)), h=h3(mod(c,1024.)), o=c+.3+.4*h; float r=.13+.32*h.x*h.y, d=length(q-o)/r; if(d<1.5){ vec3 u=(q-o)/max(d*r,1e-4); float k=.35+.65*h.z; g+=u*k*(d<1.?1.25*d*smoothstep(1.02,.82,d):0.)-u*k*.75*smoothstep(.9,1.05,d)*smoothstep(1.5,1.05,d); tone+=k*.05*smoothstep(1.5,1.,d)*smoothstep(.7,1.,d); } } return g; }
vec3 ground(vec2 uv){ float w=length(dFdx(vP))+length(dFdy(vP)); vec3 n=normalize(vP), g=vec3(0.); float tone=0., s=24.; for(int i=0;i<13;i++){ float k=smoothstep(.30,.07,w/s); if(k>0.) g+=k*(i<2?.5:.8)*dents(vP+float(i)*7.31,s,tone); s*=.47; } n=normalize(n-.42*(g-n*dot(g,n)));
 vec3 c=mix(uTint,textureLod(uMap,uv,max(0.,log2(w/2.7+1e-6))).rgb,uOn)*(1.+tone); float d=dot(normalize(uRot*n),uSun), flat_=dot(normalize(uRot*vP),uSun); return c*(max(d,0.)*smoothstep(-.03,.03,flat_)*1.25*uGain+.012); }`;
function moonBall(V,m,id){ if(groundRough(id||'moon')) return reliefBall(V,m,id||'moon'); const R_=farBall(id||'moon'), G=id==='mars'?MARS_GROUND:!id||id==='moon'?MOON_GROUND:groundPaint(id); // in place of the plain picture used for the other worlds
  const u=Object.assign(m.material.uniforms,{uRot:{value:new THREE.Matrix3()},uGain:{value:1}}); m.material.dispose(); m.geometry=new THREE.SphereGeometry(1,384,240); m.material=new THREE.ShaderMaterial({uniforms:u,vertexShader:`varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position*${(R_/1000).toFixed(1)}; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:'varying vec2 vUv;\n'+G+'\nvoid main(){ gl_FragColor=vec4(ground(vUv),1.);\n#include <colorspace_fragment>\n}'});
  const N=72, R=96, P=[], I=[]; for(let j=0;j<=N;j++){ const r=j?6*Math.pow(90000/6,(j-1)/(N-1)):0; for(let i=0;i<=R;i++){ const a=i/R*2*Math.PI, x=r*Math.cos(a), z=r*Math.sin(a); P.push(x,-r*r/(R_+Math.sqrt(R_*R_-r*r)),z); if(j<N&&i<R){ const k=j*(R+1)+i; I.push(k,k+1,k+R+1,k+1,k+R+2,k+R+1); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I);
  const q=Object.assign({},u,{uO:{value:new THREE.Vector3()},uM:{value:new THREE.Matrix3()}}), p=(V.floors=V.floors||{})[id||'moon']=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:q,vertexShader:'uniform vec3 uO; uniform mat3 uM; varying vec3 vP; void main(){ vP=uO+uM*position*.001; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:G+'\nvoid main(){ vec3 n=normalize(vP); gl_FragColor=vec4(ground(vec2(.5+atan(-n.z,n.x)/6.2831853,.5+asin(n.y)/3.14159265)),1.);\n#include <colorspace_fragment>\n}'})); p.frustumCulled=false; p.visible=false; V.near.add(p);
}
function moonTurn(m,t,axes){ const [X,Y,Z]=axes||moonAxes(t); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(orbV(X),orbV(Z),orbV(ocTimes(Y,-1)))); if(m.material.uniforms.uRot) m.material.uniforms.uRot.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(m.quaternion)); }
/* The patch under the eye. True when it is low enough to need one. */
function moonFloorAt(V,t,rel){ let any=false; for(const id in V.floors||{}) if(groundAt(V,t,rel,id)) any=true; return any; }
function groundAt(V,t,rel,id){
  const p=V.floors[id], M=worldBody(id,t), R=WORLD_SIZE[id]*1000, eye=ocLess(V.eyeNow.at,M), high=ocLen(eye)-R, sun=ocDot(ocUnit(eye),ocUnit(ocLess(worldBody('sun',t),M))); p.material.uniforms.uGain.value=1+(clampA(.5/Math.max(.05,sun),1,5)-1)*clampA(1-high/3e5,0,1)*clampA((sun+.02)/.05,0,1); /* the eye gets used to a low Sun */ p.visible=high<20000; const m=V.balls[id], hills=p.userData.relief; if(hills) m.visible=true; if(!p.visible) return false; if(hills&&high<2200) m.visible=false; /* down here the patch reaches past the horizon, and its valleys lie lower than the ball */ const x=V.at.body===id&&V.dist<20?ocLess(V.at.at(t),M):eye, u=ocUnit(x), U=orbV(u), inv=m.quaternion.clone().invert(), l=U.clone().applyQuaternion(inv), side=new THREE.Vector3(0,1,0).cross(l); if(side.lengthSq()<1e-6) side.set(1,0,0); side.normalize(); const B=new THREE.Matrix4().makeBasis(side,l,new THREE.Vector3().crossVectors(side,l));
  p.position.copy(orbV(rel(ocMix(M,u,R)))); p.quaternion.setFromRotationMatrix(B).premultiply(m.quaternion); const q=p.material.uniforms; q.uO.value.copy(l).multiplyScalar(R/1000); q.uM.value.setFromMatrix4(B); if(hills) reliefSet(p,l.clone().multiplyScalar(R/1000),high,V.at.kind==='lander'&&V.at.body===id&&!V.at.ground?60:0); return true; /* a mission's own landing place is level */
}

/* --- the lander itself --- */
/* The player's own when one was designed. It lifts off as its upper half ('top') and leaves the lower one ('low'). */
const moonUpper=(design,name,uid)=>name==='ascent'||!!uid&&((design&&design.parts.find(p=>p.uid===uid)||{on:'base'}).on!=='base'); // the deck is the cabin's roof
function moonLanderMesh(design,half){
  const G=new THREE.Group(), kit=design&&landerKitArt(), A=kit||(landArt()||{}).craft; if(!A) return orbCraftMesh('pod'); const make=([n,r,g,b,rough,metal])=>new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(r,g,b),roughness:Math.max(.45,rough),metalness:metal*.35}), mats=A.mats.map(make), B=kit?landerFacts(design):null, low=B&&B.feet&&B.feet.length?B.low:0, frame=kit?partSkinned(A.mats.map(m=>m[0]),mats,i=>make(A.mats[i]),design.mat,1):mats, dark=new THREE.MeshBasicMaterial({color:0x07070a});
  G.userData.shade=[]; G.userData.nozzle=(half==='top'?2.6:.4)-low; for(const [name,g,uid] of kit?landerGeos(design,low):Object.entries(A.parts).map(([k,p])=>[k,landGeo(p)])){ if(half&&(half==='top')!==moonUpper(design,name,uid)) continue; const o=new THREE.Mesh(g,kit&&landerFramed(design,name,uid)?frame:mats); G.add(o); const leg=kit&&uid&&design.parts.find(p=>p.uid===uid); const long=leg&&(LANDER_PARTS[leg.def].reach||leg.def==='ladder'&&(LANDER_PARTS[(design.parts.find(p=>LANDER_PARTS[p.def].reach)||{}).def]||{}).reach); if(long){ const i=+name.slice(name.lastIndexOf('_')+1), a=(leg.a+360*i/leg.n)*Math.PI/180, r=(design.base&&LANDER_BASES[leg.on==='base'?design.base:'base_oct'].r((leg.a+360*i/leg.n)%360))||2; o.userData.leg={at:new THREE.Vector3(Math.cos(a)*r,LANDER_LEG_DROP-low,Math.sin(a)*r),axis:new THREE.Vector3(Math.sin(a),0,-Math.cos(a)),angle:Math.max(.15,Math.atan(long/2.3)-.1)}; (G.userData.legs=G.userData.legs||[]).push(o); } const s=new THREE.Mesh(g,dark); s.matrixAutoUpdate=false; s.frustumCulled=false; s.visible=false; G.userData.shade.push(s); } return G;
}
const moonHalfOf=x=>x.landed?x.landed.stays?'':'low':/^(climb|park|meet)$/.test((moonLander(x.lander,ocNow())||{}).phase)?'top':'';
const moonLanderKey=x=>{ const d=x.landed?x.landed.design:moonOf(x.rec).design; return 'lander|'+moonHalfOf(x)+'|'+(d?JSON.stringify(d):''); };
function moonLanderHull(V,x){ const k=moonLanderKey(x); let m=V.hulls[k]; if(!m){ const s=x.landed; m=V.hulls[k]=moonLanderMesh(s?s.design:moonOf(x.rec).design||(moonOf(x.rec).release?moonOf(x.rec).bot?ROBOT_STOCK:LANDER_STOCK:null),moonHalfOf(x)); if(!s&&moonOf(x.rec).release==='jets'&&releaseKitArt()&&!moonHalfOf(x)) jetsMesh(m,moonOf(x.rec).design,relLiv(shipOf(x.rec))); V.near.add(m); for(const q of m.userData.shade||[]) V.near.add(q); } return m; }
/* Its shadow, thrown flat on the ground. */
function moonShade(V,m,x,t,S){
  const L=m.userData.shade||[], b=x.body||'moon', M=worldBody(b,t), p=ocLess(x.at(t),M), high=ocLen(p)-WORLD_SIZE[b]*1000, up=ocUnit(p), at=x.ground&&groundRough(b)&&high<RELIEF_TOP?groundUnder(b,p,t):null, land=at?groundHigh(b,at):0, tall=high-land, lie=at&&tall<120?groundLie(b,at,7).up:null, U=orbV(lie?((F)=>ocUnit(ocMix(ocMix(ocTimes(F[0],lie[0]),F[1],lie[1]),F[2],lie[2])))(groundEast(b,at,t)):up), h=U.dot(S), on=tall<120&&h>.05; for(const q of L) q.visible=on; if(!on) return; const base=m.position.clone().addScaledVector(orbV(up),-tall).addScaledVector(U,.06), d=base.dot(U)/h, e=new THREE.Matrix4().set(1-S.x*U.x/h,-S.x*U.y/h,-S.x*U.z/h,S.x*d,-S.y*U.x/h,1-S.y*U.y/h,-S.y*U.z/h,S.y*d,-S.z*U.x/h,-S.z*U.y/h,1-S.z*U.z/h,S.z*d,0,0,0,1); m.updateMatrix(); for(const q of L){ q.matrix.multiplyMatrices(e,m.matrix); q.matrixWorldNeedsUpdate=true; }
}
