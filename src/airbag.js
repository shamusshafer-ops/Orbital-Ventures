/* ---------- OV-E5b: air bags for a lander ----------
   A robot that stays where it falls can do without a soft touch: 15 m up its bags blow up round it, the engine is shut off for good, and it drops, bounces and rolls until it lies still. Then the gas goes out, and it opens and stands. So came Luna 9 to the Moon in 1966 and Mars Pathfinder to Mars in 1997.
   RULE: it is the same touchdown as ever (touch.js): the bags are only other things that can touch, twelve balls round the hull (bagShape). groundMove() blows them up, for the autopilot and for the player alike. No chance in it. */
const BAG_HIGH=15, BAG_MOST=26, BAG_BACK=.55, BAG_LONG=900, BAG_FLAT=14, BAG_DRAG=.2; // m over the ground at which they blow up; m/s at which they burst; the share of the blow they give back; s it may bounce and roll; s until they are flat; what rolling costs them, as a share of its weight: they lie still on a slope of up to 11°
const bagAllowed=f=>!!f&&!f.up&&landerRobot(f.design||ROBOT_STOCK), bagWeighs=dry=>.025+.13*dry; // t
/* Twelve balls: from the middle of the hull to each, and how big. */
const BAG_DIRS=(()=>{ const g=(1+Math.sqrt(5))/2, n=Math.hypot(1,g), L=[]; for(const a of [-1,1]) for(const b of [-g,g]) L.push([0,a/n,b/n],[a/n,b/n,0],[b/n,0,a/n]); return L; })();
const _bagShapes=new WeakMap();
function bagShape(K,S){
  const T=touchShape(K,Object.assign({},S,{bag:0,legState:{t:S.t,k:0,to:0}})), had=_bagShapes.get(T); if(had) return had; const H=T.P.filter(q=>!q.foot&&!q.bell), lo=Math.min(...H.map(q=>q.p[1]),.2), hi=Math.max(...H.map(q=>q.p[1])), mid=(lo+hi)/2, R=Math.max(1.3,...H.map(q=>Math.hypot(q.p[0],q.p[1]-mid,q.p[2])))+.35, r=R*.5, X=Object.assign({},T,{bag:true,R,r,midY:mid,P:BAG_DIRS.map(d=>({bag:true,r,p:[d[0]*R*.58,mid+d[1]*R*.58,d[2]*R*.58]})),reach:R*1.1,fold:0,loose:false,belly:99,cone:99,com:[T.com[0]*.4,T.com[1]*.5+mid*.5,T.com[2]*.4],k2:.42*R*R}); _bagShapes.set(T,X); return X;
}
/* It lies still, and opens. */
function bagEnd(b,K,S,at){
  const B=S.body, T=touchShape(K,S), o=ocLess(B.c,touchOut(B,touchZ(B),[0,0,0])), h=(e,n)=>touchHigh(b,B,o[0]+e,o[1]+n), e=1.2, N=ocUnit([h(-e,0)-h(e,0),h(0,-e)-h(0,e),2*e]), x=ocUnit(ocMix([1,0,0],N,-N[0])), tilt=Math.acos(clampA(N[2],-1,1))*180/Math.PI, place=groundPast(b,B.at,o[0],o[1]), high=groundHigh(b,place), slid=Math.hypot(o[0],o[1]), W=lakeDeep(b,place)>LAKE_TELL?lakeTry(b,K):null;
  const grade=B.burst?'crash':W&&W!=='floats'?'crash':'soft', why=B.burst?'its air bags burst: it hit too fast':grade==='crash'?'it opened on the liquid and sank':''; S.over={grade,why,bags:true,bounces:B.n||0,...(W==='floats'?{wet:'float'}:null),v:Math.round(B.down*100)/100,h:Math.round(B.side*100)/100,tilt:Math.round(tilt*10)/10,slid:Math.round(slid*10)/10,at:place,high:Math.round(high*100)/100,rest:[x,N].map(v=>v.map(q=>Math.round(q*1e4)/1e4)),tip:[B.x,B.y].map(v=>v.map(q=>Math.round(q*1e3)/1e3)).concat(Math.round((o[2]-(high-B.base))*100)/100)}; delete S.body;
}
const bagSay=x=>x.bags?`It bounced ${x.bounces} time${x.bounces===1?'':'s'} in its air bags and came to rest ${x.slid<1000?`${Math.round(x.slid)} m`:`${(x.slid/1000).toFixed(1)} km`} away.`:'';

/* --- what it looks like --- */
/* m: the lander's mesh. k: how full, 0 to 1; flat: how far the gas is out again, after it has come to rest; K: of the lander. */
function bagShow(m,K,design,k,flat){
  let G=m.userData.bags; if(!k&&!flat){ if(G){ G.visible=false; for(const s of G.userData.shade||[]) s.visible=false; } return; } if(!G){ const T=bagShape(K,{t:0,fuel:0}), F=landerFacts(design||ROBOT_STOCK,1), mat=new THREE.MeshStandardMaterial({color:0xcdbf9f,roughness:.82,metalness:0}), ball=new THREE.SphereGeometry(1,22,16), seam=new THREE.MeshStandardMaterial({color:0x8d7f63,roughness:.9}), ring=new THREE.TorusGeometry(1.003,.018,5,40);
    G=m.userData.bags=new THREE.Group(); G.userData={T,low:F.low}; BAG_DIRS.forEach(d=>{ const o=new THREE.Mesh(ball,mat); o.userData.info='air:bags'; for(const t of [0,Math.PI/2]){ const s=new THREE.Mesh(ring,seam); s.rotation.y=t; s.userData.info='air:bags'; o.add(s); } o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...d)); G.add(o); }); m.add(G); }
  G.visible=true; G.userData.flat=flat>.35; const {T,low}=G.userData, soft=x=>x*x*(3-2*x), f=flat?soft(clampA(flat,0,1)):0, s=Math.max(.05,k?soft(k):1); G.children.forEach((o,i)=>{ const d=BAG_DIRS[i], a=Math.atan2(d[2],d[0])+i*.9, out=T.R*(.95+.25*(i%3)), y=low+T.midY+d[1]*T.R*.58*s; o.position.set((d[0]*T.R*.58*s)*(1-f)+Math.cos(a)*out*f,y*(1-f)+(low+.06+.03*(i%4))*f,(d[2]*T.R*.58*s)*(1-f)+Math.sin(a)*out*f); const r=T.r*s*(1+.04*hangarNoise(i*7)); o.scale.set(r*(1+.25*f),r*(1-.9*f),r*(1+.1*f)); if(f>0){ if(!o.userData.was) o.userData.was=o.quaternion.clone(); o.quaternion.copy(o.userData.was).slerp(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a),f); } else if(o.userData.was) o.quaternion.copy(o.userData.was); });
}
/* Their shadow, in place of the lander's while they are full. e: what flattens it onto the ground, or null for none. L: the shadow of the lander. */
function bagShade(m,L,e){
  const G=m.userData.bags; if(!G){ return; } const on=!!e&&G.visible&&m.visible!==false; if(!G.userData.shade){ if(!on||!L[0]||!L[0].parent) return; G.userData.shade=G.children.map(o=>{ const s=new THREE.Mesh(o.geometry,L[0].material); s.matrixAutoUpdate=false; s.frustumCulled=false; s.renderOrder=L[0].renderOrder; L[0].parent.add(s); return s; }); }
  const flat=G.userData.flat; for(const s of G.userData.shade) s.visible=on&&!flat; if(!on||flat) return; if(G.children[0].scale.x>G.userData.T.r*.6) for(const q of L) q.visible=false; const M=new THREE.Matrix4(); G.children.forEach((o,i)=>{ o.updateMatrix(); const s=G.userData.shade[i]; s.matrix.copy(M.multiplyMatrices(e,m.matrix)).multiply(o.matrix); s.matrixWorldNeedsUpdate=true; });
}
/* As it came to rest it may lie on its side or its head. While the bags go flat its sides open and push it upright. */
const BAG_TIP=[1.2,5.5]; // s after it came to rest
function bagTip(m,s,t){
  m.userData.lift=0; const u=t-s.sec; if(!s.tip||u>BAG_TIP[1]||u<0) return; const k=clampA((u-BAG_TIP[0])/(BAG_TIP[1]-BAG_TIP[0]),0,1), f=k*k*(3-2*k), end=m.quaternion.clone(), G=groundRest(s.body,s.at,[s.tip[0],s.tip[1]],t); landerStand(m,G.nose,G.way); m.quaternion.slerp(end,f); m.position.addScaledVector(orbV(groundDir(s.body,s.at,t)),m.userData.lift=s.tip[2]*(1-f)); m.updateMatrix();
}
/* For a lander on the map: x the thing, pose how it points, t now. Returns whether its legs are still packed in the bags. */
function bagDraw(m,x,pose,t){
  const L=x.lander||x.landed, K=L&&(L.k||L.bagK), q=pose&&pose.q; if(!K||!K.bags){ if(m.userData.bags) bagShow(m,null,null,0,0); return false; } const s=x.landed; if(s){ bagTip(m,s,t); bagShow(m,K,L.design,0,clampA((t-s.sec-1.5)/BAG_FLAT,.001,1)); return t-s.sec<BAG_FLAT*.6; } if(pose&&pose.L&&pose.L.phase==='ground'){ bagShow(m,K,L.design,1,0); return true; }
  bagShow(m,K,L.design,q&&q.bag?clampA((t-q.bag)/.45,.05,1):0,0); return true;
}
