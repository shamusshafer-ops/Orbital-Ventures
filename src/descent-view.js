/* ---------- OV-E6a: what it looks like ----------
   The glow, the hot metal and the sparks of heat-view.js, for a lander that falls through the air of another world. Each air glows in its own colour: in carbon dioxide and nitrogen hot cyanogen gives violet, where the Earth's air is orange.
   How hot is worked out from where the lander is and how fast it goes, as on the Earth. Under Graphics Low the older, simple glow of mars-land.js stays. */
/* [the front, the skin, the wake] at k, 0..1 */
const GLOW_GAS={mars:k=>[[1,.60+.32*k,.66+.32*k],[.93,.36+.20*k,.60],[.90,.30+.16*k,.33]],venus:k=>[[.97,.84+.12*k,.80+.20*k],[.70,.58+.12*k,1],[1,.50+.22*k,.34+.16*k]],titan:k=>[[.84,.62+.2*k,1],[.60,.36,1],[.62,.32,.82]]};
/* What the air does to a lander at this second: {v: away from the wind, W, rho, push: Pa, g, T: °C of its shield, lit: 0..1}, or null where there is none to speak of. */
function descentFeel(x,pose,t){
  const b=x.body, A=GROUND[b]&&groundAir(b), L=x.lander; if(!A||!L||!pose||/^(ground|touch|fall|down|low)$/.test(pose.L.phase)&&!pose.heat||/^(ground|touch|climb|park|meet)$/.test(pose.L.phase)) return null; const p=ocLess(x.at(t),worldBody(b,t)), h=ocLen(p)-groundR(b); if(h>A[1]*16) return null;
  const own=x.ground&&L.k, w=pose.L.q&&pose.L.q.p&&pose.L.q.v&&pose.L.q.v.length===3?ocLess(pose.L.q.v,groundWind(b,pose.L.q.p)):pose.v||[0,0,0], v=ocLen(w); if(v<1) return null; const rho=A[0]*Math.exp(-Math.max(0,h)/A[1]), push=rho*v*v/2, shield=pose.shield>.3, T=shieldHeat(AIR_GAS[b].heat*Math.sqrt(rho/(pose.set?pose.set.nose:2.5))*v*v*v), q=pose.L.q||{};
  return {b,h,v,W:ocTimes(w,-1/v),rho,push,T,shield,lit:shield?clampA((T-480)/1050,0,1):0,g:own?push/airBeta(L.k,{gear:!!q.gear,chute:pose.chute?1:0},groundMass(L.k,{fuel:q.fuel||0,gear:!!q.gear}))/G0:push/100/G0};
}
function descentKit(V){
  if(V.descent) return V.descent; const way=new THREE.Group(), glow=heatGlow(), S=streakMake(HEAT_MAX[heatTier()]||90); way.add(glow); way.visible=false; S.o.visible=false; V.near.add(way,S.o); return V.descent={way,glow,streaks:S,v2:new THREE.Vector3(),y:new THREE.Vector3(0,1,0)};
}
/* Once a frame, beside a lander that has something to show. */
function descentDraw(V,m,x,pose,t){
  const q=descentFeel(x,pose,t); V.airOn=false; if(V.descent) V.descent.way.visible=V.descent.streaks.o.visible=false; if(!q) return; const G=m.userData.gear, fine=!!HEAT_STEPS[heatTier()], wall=performance.now()/1000, gust=heatGust(wall), W=orbV(q.W).normalize();
  if(q.push>2){ heatSound(V,{q:q.push,mains:pose.chute>0?1:0},q.lit,true); V.airOn=true; } heatShake(V.cam,V,{g:q.g,drogue:pose.chute||0},q.lit,0);
  if(!G||!fine) return; G.glow.visible=false; const fold=G.fold&&G.fold.visible, R=pose.set?pose.set.wide/2:(G.across||(()=>{ G.shield.geometry.computeBoundingBox(); const B=G.shield.geometry.boundingBox; return B.max.x-B.min.x; })())/2;
  if(!G.hot){ G.hot=[].concat(G.shield.material).map(s=>{ const c=s.clone(); c.userData={}; return heatSkin(c); }); G.shield.material=Array.isArray(G.shield.material)?G.hot:G.hot[0]; } const hot=fold&&G.fold.userData.cloth?[G.fold.userData.cloth]:G.hot; G.burned=Math.max(G.burned||0,q.lit); const view=W.clone().negate().applyQuaternion(V.cam.quaternion.clone().invert()); for(const s of hot){ const u=s.userData.heat; if(u){ u.uH.value.set(Math.pow(q.lit,.8)*1.1,G.burned); u.uWv.value.copy(view); } }
  if(!(q.lit>.015)) return; const K=descentKit(V), B=G.shield.geometry.boundingBox||(G.shield.geometry.computeBoundingBox(),G.shield.geometry.boundingBox), front=fold?-G.fold.position.y+R*.1:-B.min.y*G.shield.scale.y-G.shield.position.y, E={K,W,X:new THREE.Vector3(W.y,W.z,-W.x).cross(W).normalize(),v2:K.v2,clock:wall,gust}; E.Z=new THREE.Vector3().crossVectors(W,E.X);
  K.way.visible=true; K.way.position.copy(m.position); K.way.quaternion.setFromUnitVectors(K.y,W); K.glow.scale.setScalar(R*1.02); K.glow.position.y=-front; heatGlowSet(K.glow,q.lit,wall,gust,3.2+3.6*q.lit); const c=GLOW_GAS[q.b]; if(c){ const [a,s,w]=c(q.lit), u=K.glow.material.uniforms; u.uHot.value.setRGB(...a); u.uSkin.value.setRGB(...s); u.uWake.value.setRGB(...w); }
  streakBegin(K.streaks,W); heatSparks(E,m.position,front,R,R*.7,Math.min(1,q.lit*1.1)); streakEnd(K.streaks);
}
const descentQuiet=V=>{ if(!V.airOn&&V.roar) heatSound(V,null,0,false); if(!V.airOn&&V.descent) V.descent.way.visible=V.descent.streaks.o.visible=false; V.airOn=false; };
/* For the panel beside it. */
function descentRows(x,pose,t,row){ const q=descentFeel(x,pose,t); if(!q||q.g<.02) return ''; return row('The air slows it by',`${q.g<10?q.g.toFixed(1):Math.round(q.g)} g`)+(q.shield&&q.T>60?row('Front of its shield',`${fI(Math.round(q.T/10)*10)} °C`):'')+(q.v>300?row('Times the speed of sound',(q.v/(fastSpeed(q.b,q.h)/FAST_MACH)).toFixed(1)):''); }
