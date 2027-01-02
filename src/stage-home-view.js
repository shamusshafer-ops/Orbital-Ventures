/* ---------- OV-E7b: a first stage that comes back, as it is seen ----------
   The rules are in stage-home.js. Here: the legs and grid fins on every picture of the rocket, and its way down on the orbit screen, where a dropped stage is watched (stage-view.js).
   What moves it is the flown way itself (backFly): engines, legs and parachutes only follow its moments. */
/* What the kit adds to a picture of the first stage, as parts of outside.js. Legs of the player's own take the place of those of the kit. */
const backKitOf=()=>state.recovery&&backFitted()?backBy():null;
function backKitParts(home,hulls,own){ if(home!=='legs'||!hulls||!hulls[0]) return []; const has=d=>(own||[]).some(p=>p.def===d&&p.st===0); return [...(has('leg')?[]:[{def:'leg',st:0,a:45,y:0,n:4,k:.95,kit:true}]),...(has('fin_grid')?[]:[{def:'fin_grid',st:0,a:45,y:1,n:4,k:.5,kit:true}])]; }

/* --- where it is --- */
/* What becomes of a first stage with a kit, in the form of airFate(). x.home: {st, e, spin}: its part of the flight record and the second it was let go. */
function backFate(a,x,s){
  const ph={spin:x.home.spin,stages:[x.home.st]}, by=x.home.st.home.by, solid=by==='legs'&&x.home.st.solid, f=solid?null:backPlan(ph,x.home.e,false); if(!f) return Object.assign(airFate(a,s),{home:{by,ok:false,why:'A solid motor cannot land on its legs.'}});
  const R=backTell(f,by), body=fellBody(a), at={p:s.p.slice(),v:s.v.slice()}; let E=f, F={E,kind:R.ok?'home':'smashed',ok:R.ok,s:at,body,t0:s.t,home:R,way:f}; body.off=[]; body.heat=[];
  if(f.end==='broke'){ /* from there it goes on as any other stage */ const q=airAt(F,f.t-.02), b=airFate(a,{t:s.t+f.t,p:q.p,v:q.v}), B=b.E, r0=f.points[f.points.length-1].range; for(const o of b.body.off) o.t+=f.t; for(const o of b.body.heat||[]) o.t+=f.t; E=Object.assign({},f,{end:B.end,t:f.t+B.t,touch:B.touch,rest:B.rest,range:r0+B.range,points:f.points.slice(0,-1).concat(B.points.map(p=>Object.assign({},p,{t:p.t+f.t,range:p.range+r0})))}); F=Object.assign(F,{E,body:b.body,path:null,broke:f.t}); }
  F.story=R.ok?by==='legs'?`it turned round${R.slow?', slowed down with its engines':''} and landed with ${R.left.toFixed(1)} t left`:`it came down under parachutes at ${backV(R.touch)}`:R.why[0].toLowerCase()+R.why.slice(1,-1); return F;
}
/* How far its engines are open now, and how many of them burn. */
function backBurn(F,t){ const P=F.E.points; if(t>=F.E.t||F.broke!=null&&t>=F.broke) return {k:0,n:0}; let lo=0, hi=P.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(P[m].t<=t) lo=m; else hi=m; } return {k:P[lo].burn||0,n:P[lo].n||0}; }
/* Engines first all the way: it turns round as soon as it is let go, and stands upright at the end. */
function backNose(F,q,t){
  const up=ocUnit(q.p), w=ocLen(q.w)>1?ocUnit(q.w):ocTimes(up,-1), n=ocUnit(ocCross(F.s.p,F.s.v)), side=ocUnit(ocCross(n,w)), f=clampA((t-1.5)/(BACK_FLIP*1.3),0,1), a=Math.PI*f*f*(3-2*f); if(q.over||F.E.end==='water'&&t>=F.E.t) return up; let to=ocMix(ocTimes(w,Math.cos(a)),side,Math.sin(a)+.02*Math.sin(t*.9)); if(f>=1) to=ocTimes(w,-1);
  if(q.mains>0) to=ocMix(ocTimes(ocUnit(to),1-q.mains),up,q.mains+.001); const k=F.home.by==='legs'&&f>=1?clampA((90-q.air)/70,0,1):0; if(k) to=ocMix(ocTimes(ocUnit(to),1-k),up,k+.001); return ocUnit(to);
}

/* --- the picture --- */
/* Made with the piece (fellMade): the legs by themselves, each on a hinge at its top. M: the piece, from: the stage, D: its matrix into metres about its middle. */
function backLegs(M,from,D,look){
  const L=[]; from.traverse(o=>{ if(!o.isMesh||o.userData.kit!=='leg'&&o.userData.info!=='rocket:leg') return; const m=D.clone().multiply(o.matrixWorld), g=o.geometry.clone().applyMatrix4(m), b=new THREE.Box3().setFromBufferAttribute(g.attributes.position), c=b.getCenter(new THREE.Vector3()), a=Math.atan2(c.z,c.x), r=Math.hypot(c.x,c.z)-.04*M.wide, H=new THREE.Group(), q=new THREE.Group(); H.position.set(r*Math.cos(a),b.max.y,r*Math.sin(a)); H.rotation.y=-a; g.translate(-H.position.x,-H.position.y,-H.position.z).rotateY(a); const mesh=new THREE.Mesh(g,Array.isArray(o.material)?o.material.map(look):look(o.material)); q.add(mesh); H.add(q); L.push({H,q,len:b.max.y-b.min.y,top:b.max.y}); }); return L;
}
const BACK_SPLAY=.66, BACK_LEG=5; // rad that a leg swings out; s that it takes
const backReach=M=>M.wide*.55; // m from the engines down to the deck
function backLegsSet(M,k){ k=k*k*(3-2*k); for(const l of M.legs||[]){ l.q.rotation.z=BACK_SPLAY*k; const need=(l.top+M.len/2+backReach(M))/Math.cos(BACK_SPLAY); l.q.scale.y=1+(need/l.len-1)*k; } }
/* The deck of the ship, 90 m long; on land a round of concrete. */
function backDeck(){
  const G=new THREE.Group(), mat=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:.15}), box=(w,h,d,m,x,y,z)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); G.add(o); return o; }, ship=new THREE.Group(), steel=mat(0x3b4046,.8), dark=mat(0x1d2124,.9), white=new THREE.MeshStandardMaterial({color:0xd8dcdd,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2});
  ship.add(box(92,1.2,52,steel,0,-.6,0),box(88,7,46,dark,0,-4.6,0),box(7,5.5,30,mat(0xaab0b3,.7),-42,2.7,0),box(7,5.5,30,mat(0xaab0b3,.7),42,2.7,0)); G.add(ship); const land=new THREE.Mesh(new THREE.CylinderGeometry(34,34,.6,64),mat(0x8b8d8a,.95)); land.position.y=-.3; G.add(land);
  const ring=(a,b)=>{ const o=new THREE.Mesh(new THREE.RingGeometry(a,b,64),white); o.rotation.x=-Math.PI/2; o.position.y=.03; G.add(o); }; ring(16,17.4); ring(5.5,6.3); for(const a of [Math.PI/4,-Math.PI/4]){ const o=new THREE.Mesh(new THREE.PlaneGeometry(9,1),white); o.rotation.set(-Math.PI/2,0,a); o.position.y=.03; G.add(o); } G.userData={ship,land}; G.visible=false; return G;
}
/* Everything it needs, made with the screen so that nothing is built on the way down. */
function backKitView(V,K,F){
  const M=fellKit(orbCraft()), x=orbCraft().fell.list[orbCraft().n], by=F.home.by; K.back={M,by}; K.backLow=M.len/2+(by==='legs'?backReach(M):0); K.burn=plumeMake(); V.near.add(K.burn); if(by==='legs'){ K.deck=backDeck(); V.near.add(K.deck); K.dust=Array.from({length:26},(_,i)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cape3dPlumeTexture(),color:0xe6ebee,transparent:true,opacity:0,depthWrite:false})); s.visible=false; s.renderOrder=5; V.near.add(s); return s; }); }
}
/* In airDraw(), after the piece has been put in its place. at: where its middle is, quat: how it stands. */
function backDraw(V,K,F,t,o){
  const B=K.back; if(!B) return; const M=B.M, E=F.E, b=backBurn(F,t), legs=B.by==='legs', whole=F.broke==null||t<F.broke, down=new THREE.Vector3(0,-1,0).applyQuaternion(o.quat), wet=F.wet!==false; backLegsSet(M,legs&&whole&&E.landAt>=0?clampA((t-(E.t-BACK_LEG-1.2))/BACK_LEG,0,1):0);
  const J=M.jets||{r:.5,R:0,n:1,mid:true}, eng=x=>x.home.st, st=eng(orbCraft().fell.list[orbCraft().n]), all=st.count, n=Math.min(b.n,all), vac=clampA(1-fmAir(o.alt).p/101325,0,1); K.burn.visible=false; V.backOn=b.k>.05&&!o.q.over; if(V.backOn){ K.burn.quaternion.copy(o.quat); K.burn.position.copy(down).multiplyScalar(M.len/2-.05).add(o.at); plumeSet(K.burn,{fam:cape3dPlumeProfile(1,vac,st.engine,st.solid).family,vac,k:Math.max(.25,b.k),r:J.r,jets:n>1?{R:n>=all?J.R:Math.min(J.R,J.r*2.3),n,ph:J.ph,mid:n>=all?J.mid:n%2===1}:null,t:o.now/1000,floor:o.alt<400?Math.max(.4,o.alt+(legs?backReach(M):0)):0}); K.fire.intensity=Math.max(K.fire.intensity,90*b.k); K.fire.position.copy(K.burn.position).addScaledVector(down,M.wide*2); }
  if(K.deck){ const near=o.alt<9000&&whole&&F.ok, D=K.deck; D.visible=near; if(near){ D.userData.ship.visible=wet; D.userData.land.visible=!wet; D.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),o.up); D.position.copy(o.up).multiplyScalar(-o.alt-K.backLow); }
    /* what the flame throws up from the deck */ const puff=near&&(V.backOn&&o.alt<45||o.q.over&&o.rest<5), since=o.q.over?o.rest:0; K.dust.forEach((s,i)=>{ s.visible=puff; if(!puff) return; const h=k=>hangarNoise(i*2.3+k*4.1), u=(o.now/1000*(.55+.4*h(1))+h(2))%1, a=h(3)*6.283, r=M.wide*(.6+u*7), w=clampA(1-o.alt/45,0,1)*(1-since/5); s.position.copy(o.up).multiplyScalar(-o.alt-K.backLow+.6+u*3.5).addScaledVector(o.E.X,Math.cos(a)*r).addScaledVector(o.E.Z,Math.sin(a)*r); s.scale.setScalar(M.wide*(.8+u*3)); s.material.opacity=.34*w*Math.sin(Math.PI*u)*o.day; }); }
}
/* Where its middle is: after a splash it sinks in a little, and bobs there upright with its float. */
function backShift(F,q,rest,up,now){ const v=new THREE.Vector3(); if(!q.over||!F.ok||F.home.by==='legs') return v; const L=fellKit(orbCraft()).len; return v.copy(up).multiplyScalar(-L*(.34*(1-Math.exp(-rest*.9))+.07*Math.exp(-rest*.35)*Math.sin(rest*1.5))+Math.sin(now/900)*.12); }
/* Large parachutes for a large stage: {n, r of each}. */
function backCloth(F){ const x=orbCraft().fell.list[orbCraft().n], all=2*x.kg*FM_G0/(1.225*CANOPY_CD*Math.pow(Math.max(6,F.home.touch||10),2)); return {cloth:all,n:3}; }

/* --- the figures --- */
/* Tonnes still in its tanks. */
function backLeft(F,t){ const P=F.E.points; if(!F.sum){ let n=0; F.sum=P.map((p,i)=>i?n+=(P[i-1].burn||0)*(P[i-1].n||0)*(p.t-P[i-1].t):0); } let lo=0, hi=P.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(P[m].t<=t) lo=m; else hi=m; } const all=F.sum[P.length-1]; return Math.max(0,F.way.left+F.way.used*(1-(all>0?F.sum[t>=P[hi].t?hi:lo]/all:0))); }
function backNow(F,t){
  const q=airAt(F,t), E=F.E, b=backBurn(F,t), H=F.home, legs=H.by==='legs', broke=F.broke!=null&&t>=F.broke; return broke?'Broken, and falling':q.over?H.ok?legs?'Landed':'In the sea':'Lost':b.k>.02?E.landAt>=0&&t>=E.landAt?'Landing burn':'Slowing down with its engines':q.mains>0?q.mains<1?'The main parachutes are opening':'Under the main parachutes':q.drogue>0?'Under the small parachutes':t<BACK_FLIP*1.6?'Turning its engines forward':q.climb>0&&q.alt>4e4?'Coasting up':q.g>.05?'Falling engines first':'Falling';
}
function backRows(F,t){
  const q=airAt(F,t), E=F.E, b=backBurn(F,t), H=F.home, legs=H.by==='legs', broke=F.broke!=null&&t>=F.broke, now=backNow(F,t);
  const L=[['Now',now,broke||q.over&&!H.ok],['Height',q.alt<3000?`${fI(Math.round(q.alt))} m`:orbKm(q.alt/1000)],['Speed in the air',speedText(q.air)],['Push',`${q.g.toFixed(1)} g`],['The air presses with',`${(q.q/1000).toFixed(q.q<1e4?1:0)} kPa, ${Math.round(E.lim.push/1000)} is the most`,q.q>E.lim.push*.8]]; if(q.over) L.splice(3);
  if(legs){ const st=orbCraft().fell.list[orbCraft().n].home.st, left=backLeft(F,t); L.push(['Left for landing',`${left.toFixed(1)} t`,left<st.home.keep*.04]); if(b.k>.02) L.push(['Engines',`${b.n} of ${st.count}, at ${Math.round(b.k*100)}%`]); }
  const next=!q.over&&!broke&&[[E.burnAt,'First burn'],[E.drogueAt,'Small parachutes'],[E.mainsAt,'Main parachutes'],[E.landAt,'Landing burn'],[E.t,H.ok?'Touchdown':'The end']].find(z=>z[0]>t); if(next) L.push([next[1],'in '+orbTime(next[0]-t)]); return L;
}
