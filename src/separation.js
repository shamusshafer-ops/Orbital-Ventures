/* What comes off a rocket in flight, and where it goes (OV-W9): stages, strap-ons one by one, side tanks, the two halves of the cover, the escape tower.
   A piece keeps the speed it had. Gravity, the Earth's curve and the air take it from there, each by its own weight and size, and small rockets or springs push it clear first.
   The rocket stands three times larger than life (VEHICLE_SCALE), so the push is three times as strong: it then clears the rocket in the time a real one takes.
   sepTrack knows nothing of the screen. sepRelease takes a piece off, sepMove puts it where it is now, sepRestore puts everything back for the next flight. */
const SEP_LONG=90, SEP_FAR=9000; // s, and metres from the rocket: after that nobody sees it
/* beta: kg over m² of drag. push: metres a second it is given along the rocket (up), and away from it (out), spread over `burn` seconds. turn: how fast it starts to roll over, rad/s. flame: where its small rockets fire. */
const SEP_KINDS={
  stage:{beta:420,up:-7.5,out:0,burn:.8,turn:.05,flame:'retro'}, booster:{beta:520,up:-1.5,out:4,burn:.6,turn:.24,flame:'side'}, tank:{beta:160,up:-1,out:3,burn:.3,turn:.3},
  half:{beta:45,up:0,out:3.4,burn:.35,turn:.5}, tower:{beta:260,up:19,out:3.6,burn:1.1,turn:.35,flame:'tower'}};
/* The way of one piece from the moment it goes, in the scene's metres and seconds: at(t) gives {x: along the ground, y: up, z, turn: radians}.
   s: {alt, vx, vy, vz, spin: speed the ground gives, n: where the rocket points, o: which way is off it, lit: seconds its own motor still burns} */
function sepTrack(kind,s){
  const K=SEP_KINDS[kind], U=VEHICLE_SCALE, P=[{t:0,x:0,y:0,z:0,turn:0}], n=s.n, o=s.o||[0,0,0], spin=s.spin||0, lit=s.lit||0; let x=0,y=0,z=0,vx=s.vx,vy=s.vy,vz=s.vz||0,t=0,turn=0,w=0;
  while(t<SEP_LONG){
    const h=t<3?.05:.25, alt=Math.max(0,s.alt+y), r=FM_RE+alt, air=fmAir(alt), V=Math.hypot(vx,vy,vz), q=.5*air.rho*V*V, D=q/K.beta/Math.max(1,V), k=t<K.burn?U/K.burn:0, own=t<lit?14:0; // a motor that is not done yet carries it on ahead
    vx+=h*(k*(K.up*n[0]+K.out*o[0])+own*n[0]-D*vx-2*vy*(vx+spin)/r); vy+=h*(k*(K.up*n[1]+K.out*o[1])+own*n[1]-D*vy+(vx+spin)*(vx+spin)/r-FM_MU/(r*r)); vz+=h*(k*(K.up*n[2]+K.out*o[2])+own*n[2]-D*vz);
    w+=h*(t<K.burn?K.turn/K.burn:Math.min(.5,q/6000)*(w<1.1?1:0)); x+=vx*h*FM_RE/r; /* x is measured on the ground below */ y+=vy*h; z+=vz*h; turn+=w*h; t+=h; P.push({t,x,y,z,turn}); // thick air tips it over faster
    if(s.alt+y<-50) break;
  }
  return {end:t,at(q){ if(q<=0) return P[0]; if(q>=t) return P[P.length-1]; const i=q<3?Math.min(60,q/.05|0):Math.min(P.length-2,60+((q-3)/.25|0)); let j=Math.max(0,Math.min(P.length-2,i)); while(j>0&&P[j].t>q) j--; while(j<P.length-2&&P[j+1].t<q) j++; const a=P[j], b=P[j+1], f=(q-a.t)/(b.t-a.t), m=c=>a[c]+(b[c]-a[c])*f; return {x:m('x'),y:m('y'),z:m('z'),turn:m('turn')}; }};
}
/* Where the rocket was at a moment of its flight, and how fast it went. Between two noted points it moves smoothly. */
function sepWhere(plan,t){
  const L=plan.points; let i=L.length-1; while(i>0&&L[i].t>t) i--; const a=L[i], b=L[Math.min(L.length-1,i+1)], h=b.t-a.t; if(!(h>1e-6)) return {x:a.xKm*1000,alt:a.altitudeKm*1000,vx:a.vx,vy:a.vy};
  const f=Math.max(0,Math.min(1,(t-a.t)/h)), f2=f*f, f3=f2*f, on=(p,q,u,v)=>(2*f3-3*f2+1)*p+(f3-2*f2+f)*h*u+(3*f2-2*f3)*q+(f3-f2)*h*v; return {x:on(a.xKm*1000,b.xKm*1000,a.vx*FM_RE/(FM_RE+a.altitudeKm*1000),b.vx*FM_RE/(FM_RE+b.altitudeKm*1000)),alt:on(a.altitudeKm*1000,b.altitudeKm*1000,a.vy,b.vy),vx:a.vx+(b.vx-a.vx)*f,vy:a.vy+(b.vy-a.vy)*f};
}

/* --- on the screen --- */
function sepFlames(obj,kind,size,at){ // small rockets, burning for a moment: a stage fires them forward, a strap-on and a tower away from the rocket
  const how=SEP_KINDS[kind].flame; if(!how) return null; const G=new THREE.Group(), tx=cape3dPlumeTexture(), put=(p,d,len)=>{ for(let i=0;i<5;i++){ const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,color:i<2?0xfff0c8:0xffb067,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); m.position.set(p[0]+d[0]*len*i/4,p[1]+d[1]*len*i/4,p[2]+d[2]*len*i/4); m.scale.setScalar(size*(.3+.16*i)); m.userData.dim=1-i*.17; G.add(m); } };
  if(how==='retro') for(let k=0;k<4;k++){ const a=k*Math.PI/2+.6, c=Math.cos(a), s=Math.sin(a); put([c*at.r*1.02,at.top,s*at.r*1.02],[c*.35,1,s*.35],size*2.2); } else if(how==='side') for(const y of [at.top,at.foot]) put([-at.o[0]*at.r,y,-at.o[2]*at.r],[-at.o[0],.15,-at.o[2]],size*1.8); else for(let k=0;k<3;k++){ const a=k*2.094, c=Math.cos(a), s=Math.sin(a); put([c*at.r,at.top,s*at.r],[c*.5,-1,s*.5],size*2.6); }
  G.name='cape3d_sep_flames'; obj.add(G); return G;
}
/* Takes a piece off. e: {t, lit, z, vz}. o: which way is off the rocket, in the rocket's own axes. */
function sepRelease(root,rocket,q,base,obj,kind,e,o,key){
  if(!obj||!obj.parent) return null; const home={obj,parent:obj.parent,pos:obj.position.clone(),quat:obj.quaternion.clone(),scale:obj.scale.clone()}; (rocket.userData.loose||(rocket.userData.loose=[])).push(home); rocket.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(obj), mid=box.isEmpty()?obj.getWorldPosition(new THREE.Vector3()):box.getCenter(new THREE.Vector3()), size=box.isEmpty()?new THREE.Vector3(1,1,1):box.getSize(new THREE.Vector3()); root.attach(obj); obj.updateMatrixWorld(true); const own=obj.worldToLocal(mid.clone()).multiply(obj.scale);
  const n=new THREE.Vector3(0,1,0).applyQuaternion(rocket.quaternion), a=(o?new THREE.Vector3(o[0],0,o[2]):new THREE.Vector3(1,0,0)).normalize().applyQuaternion(rocket.quaternion), w=sepWhere(q.trajectory,e.t), axis=new THREE.Vector3().crossVectors(n,a).normalize();
  const track=sepTrack(kind,{alt:w.alt,vx:w.vx,vy:w.vy,vz:q.axes?e.vz||0:0,spin:FM_SPIN*FM_RE*.88,n:n.toArray(),o:o?a.toArray():null,lit:e.lit||0}), from=new THREE.Vector3(base.x+w.x,base.y+w.alt,q.axes&&e.z!=null?base.z+e.z:rocket.position.z).add(root.worldToLocal(mid.clone()).sub(rocket.position));
  const drift=sepTrack('stage',{alt:w.alt,vx:w.vx,vy:w.vy,vz:0,spin:FM_SPIN*FM_RE*.88,n:[0,0,0],o:null}); const s=(rocket.userData.stageGroups||[])[e.index], joint=kind==='stage'&&s?new THREE.Vector3(0,s.topY,0).applyQuaternion(rocket.quaternion).add(from).sub(root.worldToLocal(mid.clone())).add(rocket.position):from; /* the flash is at the joint */
  if(kind!=='half') cape3dSpawnSepPuff(root,joint.clone(),t=>{ const d=drift.at(t); return new THREE.Vector3(joint.x+d.x,joint.y+d.y,joint.z+d.z); },e.t,kind==='stage'&&s?s.radius*1.6:Math.min(size.x,size.y,size.z)*.8);
  const piece={obj,key,kind,t:e.t,track,from,own,axis,quat:obj.quaternion.clone(),lit:e.lit||0}; const list=root.userData.stageDebris||(root.userData.stageDebris=[]); list.push(piece); return piece;
}
/* Every loose piece, where it is at second t of the flight. */
function sepMove(root,rocket,t,drift){
  const list=root.userData.stageDebris||[]; for(let i=list.length-1;i>=0;i--){ const p=list[i], s=Math.max(0,t-p.t), d=p.track.at(s), turn=new THREE.Quaternion().setFromAxisAngle(p.axis,d.turn); p.obj.quaternion.copy(turn).multiply(p.quat); p.obj.position.set(p.from.x+d.x,p.from.y+d.y,p.from.z+d.z).sub(p.own.clone().applyQuaternion(p.obj.quaternion)); if(drift){ p.obj.position.x-=drift[0]; p.obj.position.y-=drift[1]; }
    if(p.flames){ const burn=SEP_KINDS[p.kind].burn, k=s<burn?Math.min(1,(burn-s)/.15):0; p.flames.visible=k>0; p.flames.children.forEach(m=>{ m.material.opacity=k*m.userData.dim; }); }
    if(p.fire){ p.fire.group.visible=s<p.lit; if(p.fire.shader) for(const m of [p.fire.shader.core,p.fire.shader.sheath]) m.material.uniforms.uTime.value=t; } // dropped while still burning
    if(p.moved) p.moved(p,s); if(!p.keep&&(s>=p.track.end||p.obj.position.distanceTo(rocket.position)>SEP_FAR)){ p.obj.visible=false; root.remove(p.obj); list.splice(i,1); } }
}
function sepRestore(rocket){
  const L=rocket.userData.loose||[]; while(L.length){ const h=L.pop(), F=h.obj.children.filter(c=>c.name==='cape3d_sep_flames'); F.forEach(f=>h.obj.remove(f)); h.parent.add(h.obj); h.obj.position.copy(h.pos); h.obj.quaternion.copy(h.quat); h.obj.scale.copy(h.scale); h.obj.visible=true; }
  for(const k of ['fairing','tower']) if(rocket.userData[k]) rocket.userData[k].gone=false;
}
/* What has come off by now: called on every frame of the climb. */
function sepUpdate(root,rocket,q,base,recovering,clock,onStage){
  const u=rocket.userData, S=u.stageGroups||[], gone=u.separatedKeys||(u.separatedKeys={}); if(!q.trajectory||q.phase!=='ascent'&&q.phase!=='suborbital') return;
  if(q.failed){ const s=(q.failureProgress||0)*2.8, w=sepWhere(q.trajectory,q.t); sepMove(root,rocket,q.t+s,[w.vx*s,w.vy*s]); return; } // the picture stays with the wreck, and what fell off before falls on
 
  for(const e of cape3dSeparationStates(q.trajectory,q.t)){ const key=e.kind+':'+e.index, s=S[e.index]; if(!e.separated||gone[key]) continue; gone[key]=true;
    if(e.kind==='booster'){ if(u.boosterGroup) u.boosterGroup.children.slice().forEach((b,i)=>{ const a=b.userData.away||0, o=[Math.cos(a),0,Math.sin(a)], fire=b.userData.flame; if(fire) b.remove(fire.group); /* its size is that of the metal */ const p=sepRelease(root,rocket,q,base,b,'booster',e,o,key+i); if(p){ p.flames=sepLight(b,'booster',o); if(e.lit&&fire){ b.add(fire.group); p.fire=fire; } } }); }
    else if(e.kind==='tank'){ if(s&&s.drops) s.drops.children.slice().forEach((b,i)=>{ const a=b.userData.away||0; sepRelease(root,rocket,q,base,b,'tank',e,[Math.cos(a),0,Math.sin(a)],key+i); }); }
    else if(s&&s.group.parent===rocket){ const p=sepRelease(root,rocket,q,base,s.group,'stage',e,null,key); if(p){ if(recovering&&e.index===0) p.moved=sepHome(root,rocket,s,clock); else p.flames=sepFlames(s.group,'stage',s.radius*.8,{r:s.radius,top:s.topY-s.radius*.4}); p.keep=!!p.moved; } if(onStage) onStage(e); } }
  const tf=cape3dFairingJettisonTime(q.trajectory); if(tf!=null&&q.t>=tf){ const e={t:tf,z:q.trajectory.lidZ,vz:q.trajectory.lidVz}, F=u.fairing, T=u.tower;
    if(F&&!F.gone){ F.gone=true; F.halves.forEach((h,i)=>sepRelease(root,rocket,q,base,h,'half',e,[i?-1:1,0,0],'cover'+i)); } if(T&&!T.gone){ T.gone=true; const p=sepRelease(root,rocket,q,base,T.group,'tower',e,[1,0,0],'tower'); if(p) p.flames=sepFlames(T.group,'tower',T.radius*.7/T.group.scale.x,{r:T.radius*.2/T.group.scale.x,top:T.height*.62/T.group.scale.x}); } }
  sepMove(root,rocket,q.t);
}
const sepLight=(b,kind,o)=>{ const g=b.children[0]&&b.children[0].geometry; if(!g) return null; if(!g.boundingBox) g.computeBoundingBox(); const y=g.boundingBox, all=new THREE.Box3(); b.children.forEach(c=>{ if(c.geometry){ c.geometry.computeBoundingBox(); all.union(c.geometry.boundingBox); } }); const r=Math.min(all.max.x-all.min.x,all.max.z-all.min.z)*.4, mx=(all.max.x+all.min.x)/2, mz=(all.max.z+all.min.z)/2, f=sepFlames(b,kind,r,{r:r*.4,top:all.max.y*.88,foot:all.min.y+(all.max.y-all.min.y)*.12,o}); if(f) f.position.set(mx,0,mz); return f; };
/* A first stage that flies home: it drifts off, turns round and burns, as it did before. */
function sepHome(root,rocket,s,clock){ return (p,t)=>{ const v=p.v||(p.v=(()=>{ const a=p.track.at(0), b=p.track.at(.05); return {x:(b.x-a.x)/.05,y:(b.y-a.y)/.05}; })()), rp=cape3dRecoveryProfile(t,v.x,v.y), off=Math.min(1,t/1.4), push=24*off*off*(3-2*off); p.obj.quaternion.setFromAxisAngle(new THREE.Vector3(0,0,1),rp.flip).multiply(p.quat); const n=new THREE.Vector3(0,-1,0).applyQuaternion(p.quat);
  p.obj.position.set(p.from.x+rp.dx+n.x*push,p.from.y+rp.dy+n.y*push,p.from.z+n.z*push).sub(p.own.clone().applyQuaternion(p.obj.quaternion)); cape3dRecoveryBurnFx(p.obj,rp.burn,clock,s); p.obj.userData.recoveryBurn=rp.burn; }; }
