/* ---------- OV-G7: the small jets ----------
   A craft turns and nudges itself with small thrusters, and in space they are seen: a short, thin, wide open fan that is there at once and gone at once. Which ones fire follows from what the craft does.
   rcsNozzles() says where the thrusters of a craft are and which way each one blows, from the same plan that draws the craft. rcsSet() picks those that give the push and the turn that are asked for. rcsTurning() works out that turn from the picture itself: a craft fires as it starts to turn and again as it stops, not in between.
   Without air a jet is not a flame. The gas runs straight out from the nozzle and thins with the square of the distance; what is seen along one line of sight falls with the distance at which that line passes the nozzle. RCS_FRAG is that sum, so nothing has to be marched through. Metres, in the frame of the craft's mesh. Nothing in the simulation depends on it. */
const RCS_GAS={ // the gas: [its light near the nozzle, further out], how much light of its own, how much it throws back of the Sun's, how wide it opens, how far it is seen in radii of the nozzle
  mono:{hot:0xfff6ea,far:0xe4ecf6,glow:.35,sun:1.0,wide:.50,len:50}, green:{hot:0xffe9d2,far:0xe6eef4,glow:.6,sun:1.1,wide:.50,len:50},
  hyper:{hot:0xffe2c4,far:0xc9dcf2,glow:1.1,sun:1.2,wide:.52,len:52}, cold:{hot:0xffffff,far:0xe6f0fa,glow:.1,sun:1.25,wide:.58,len:64}, steam:{hot:0xffffff,far:0xf4f8fb,glow:.06,sun:1.15,wide:.55,len:56}};
const RCS_MOST=40, RCS_PULSE=.07, RCS_FULL=.1, RCS_SPIN=14; // jets of one craft; s the shortest push lasts; m/s² that keeps a jet open all the time; degrees a second, each second, that do the same
const RCS_PACKS={jet_1:[-.355,.24,-.10,.74,.06],jet_2:[-.355,.30,-.13,.73,.10],jet_3:[-.225,.216,-.05,.60,.10]}; // where the corners of a jet pack are: behind, to each side, low and high, and how far out its nozzles reach (suit_kit.py)
const _rcsSets=new Map();
/* One block with four nozzles on a wall r from the middle, at angle a (from x to z): up, down and both ways round. k: its size. */
function rcsQuad(out,r,y,a,k,far,wide){ const c=Math.cos(a), s=Math.sin(a), u=[c,0,s], w=[-s,0,c]; for(const d of [[0,1,0],[0,-1,0],w,ocTimes(w,-1)]){ const n=ocUnit(ocMix(d,u,.18)); out.push({p:ocMix(ocMix(ocTimes(u,r),[0,y,0],1),n,far*k),n,r:wide*k}); } }
/* The jets of a craft: {list:[{p, n: the way it blows, r: of its mouth}], gas}. */
function rcsNozzles(kind,S){
  const key=kind+JSON.stringify(S||0), had=_rcsSets.get(key); if(had) return had; const out=[]; let gas=S&&typeof S==='object'&&kind!=='ring'&&(S.rcs||S.gas)?rcsFuel(S.rcs||S.gas).gas:'hyper';
  if(kind==='suit'){ gas='cold'; if(S==='line') out.push({p:[.45,.30,.2],n:[-1,0,0],r:.012},{p:[.45,.30,.2],n:[1,0,0],r:.012}); else { const [x,z,lo,hi,d]=RCS_PACKS[S]||RCS_PACKS.jet_2; for(const y of [lo,hi]) for(const s of [-1,1]) for(const n of [[-1,0,0],...(S==='jet_1'?[]:[[1,0,0]]),[0,y===lo?-1:1,0],[0,0,s]]) out.push({p:ocMix([x,y,z*s],n,d),n,r:.014}); } }
  else if(kind==='lander'){ const D=S||LANDER_STOCK, B_=landerFacts(D), low=B_.feet&&B_.feet.length?B_.low:0 /* as moonLanderMesh has it */; for(const q of landerSpread(D)) if(q.d.jet){ const a=Math.atan2(q.z,q.x), r=Math.hypot(q.x,q.z), big=q.p.def==='rcs_hot', y=q.y-low; if(q.d.out>.4) rcsQuad(out,r,y,a,big?1.35:1,.29,.082); else for(const s of [1,-1]){ const n=ocUnit([.25*Math.cos(a),s,.25*Math.sin(a)]); out.push({p:ocMix([r*Math.cos(a),y+s*.1,r*Math.sin(a)],n,.29),n,r:.082}); } } }
  else if(kind==='eagle') for(const [x,y,z,a,b,c] of LAND_PUFFS) out.push({p:[x,y,z],n:ocUnit([a*.2,b,c*.2]),r:.082});
  else if(kind==='ring'){ for(let i=0;i<4;i++) rcsQuad(out,S.r,S.y,(i/4+.125)*2*Math.PI,S.k||1,.33,.056); }
  else { let p=null; try{ p=shipPlan(S,kind); }catch(e){} const J=p&&p.parts.find(q=>q[0]==='jets'); if(J) for(let i=0;i<4;i++) rcsQuad(out,J[2]+.07*J[3],J[1],(i/4+.125)*2*Math.PI,J[3],.33,.056); else for(let i=0;i<4;i++) rcsQuad(out,(p?p.wide:1.1)+.05,p?(p.top+p.foot)*.35:.9,(i/4+.125)*2*Math.PI,.8,.33,.056); }
  const A={list:out.slice(0,RCS_MOST),gas,mid:out.length?ocTimes(out.reduce((m,q)=>ocMix(m,q.p,1),[0,0,0]),1/out.length):[0,0,0]}; if(kind==='capsule'||kind==='pod'||kind==='tug') A.mid=[0,0,0]; A.arm=Math.max(.3,...A.list.map(q=>ocLen(ocLess(q.p,A.mid)))); if(_rcsSets.size>60) _rcsSets.clear(); _rcsSets.set(key,A); return A;
}
/* How hard each jet has to blow, 0 to 1, for a push (m/s², the way the craft is to go) and a turn (round that axis, degrees a second each second). */
function rcsLevels(A,push,turn){
  const P=ocLen(push||[0,0,0]), T=ocLen(turn||[0,0,0]), a=P>1e-7?ocTimes(push,1/P):null, w=T>1e-7?ocTimes(turn,1/T):null, kp=Math.min(1,P/RCS_FULL), kt=Math.min(1,T/RCS_SPIN);
  return A.list.map(q=>{ const go=a?-ocDot(q.n,a):0, m=w?ocDot(ocCross(ocLess(q.p,A.mid),ocTimes(q.n,-1)),w)/A.arm:0; return clampA((go>.5?(go-.3)/.7*kp:0)+(m>.35?m*kt:0),0,1); });
}

const RCS_VERT=`attribute vec3 iP, iN; attribute vec4 iK; varying vec3 vP, vO, vN; varying vec4 vK; void main(){ float R=iK.x, L=iK.y; vec3 n=normalize(iN), a=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))), b=cross(n,a); float s=position.y*L, w=R*1.4+s*1.05; vec3 q=n*s+(a*position.x+b*position.z)*w; vP=q+n*R*1.1; vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-iP+n*R*1.1; vN=n; vK=iK; gl_Position=projectionMatrix*modelViewMatrix*vec4(iP+q,1.); }`;
/* vK: radius, length, front, back: how far the first and the last of the gas have come, as shares of the length. */
const RCS_FRAG=`uniform vec3 uHot, uFar; uniform vec3 uG; uniform float uT; varying vec3 vP, vO, vN; varying vec4 vK; float h1(float x){ return fract(sin(x*91.7)*43758.5); }
void main(){ vec3 d=normalize(vP-vO); float t=max(0.,-dot(vO,d)); vec3 q=vO+d*t; float b=length(q), R=vK.x, L=vK.y, c=dot(q,vN)/max(b,1e-5), th=acos(clamp(c,-1.,1.)), s=b/L;
 float fan=exp(-pow(th/uG.z,2.2)), core=exp(-pow(th/(uG.z*.34),2.)), I=(fan*.55+core*1.1)*pow(R/(b+R*.5),.66)*5.2; I*=(1.-smoothstep(vK.z*.55,vK.z,s))*smoothstep(vK.w*.55,vK.w+1e-4,s+1e-4)*pow(max(0.,1.-s),1.5);
 vec3 e=abs(vN.y)<.9?normalize(cross(vN,vec3(0.,1.,0.))):normalize(cross(vN,vec3(1.,0.,0.))); float az=atan(dot(q,cross(vN,e)),dot(q,e)), k=floor(az*9.55+uT*37.); I*=.86+.28*h1(k+floor(th*14.)*7.);
 vec3 col=mix(uFar,uHot,exp(-b/(R*7.)))*(uG.x*exp(-b/(R*7.))*1.6+uG.y); float a=1.-exp(-I*1.15); gl_FragColor=vec4((1.-exp(-col*I*1.35)),a*.42); if(a<.004) discard; }`;
/* The jets of one mesh, hung on it. */
function rcsMake(A){
  const n=A.list.length, g=new THREE.InstancedBufferGeometry(), box=new THREE.BoxGeometry(2,1,2); box.translate(0,.5,0); g.index=box.index; g.setAttribute('position',box.attributes.position); const at=(k,f,w)=>{ const d=new Float32Array(n*w); A.list.forEach((q,i)=>d.set(f(q),i*w)); g.setAttribute(k,new THREE.InstancedBufferAttribute(d,w)); }; at('iP',q=>q.p,3); at('iN',q=>q.n,3); at('iK',q=>[q.r,1,0,0],4); g.instanceCount=n;
  const G=RCS_GAS[A.gas], m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,side:THREE.FrontSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{uHot:{value:new THREE.Color(G.hot)},uFar:{value:new THREE.Color(G.far)},uG:{value:new THREE.Vector3(G.glow,G.sun,G.wide)},uT:{value:0}},vertexShader:RCS_VERT,fragmentShader:RCS_FRAG});
  const o=new THREE.Mesh(g,m); o.name='rcs'; o.frustumCulled=false; o.renderOrder=CINE_AIR_ORDER+1; o.visible=false; o.userData={A,G,due:new Float32Array(n),on:new Float32Array(n).fill(9),off:new Float32Array(n).fill(9),lit:new Uint8Array(n)}; return o;
}
/* One moment of it. dt: s of the clock on the wall. o: {push, turn: in the frame of the mesh, lit: 0 to 1 how much Sun there is, t}. A small push is made of short ones, as a real one is. */
function rcsSet(o,dt,x){
  const U=o.userData, A=U.A, K=o.geometry.attributes.iK, L=rcsLevels(A,x.push,x.turn); let any=false; dt=Math.min(.1,dt);
  for(let i=0;i<L.length;i++){ const want=L[i], R=A.list[i].r; U.on[i]+=dt; U.off[i]+=dt; if(want>.02) U.due[i]=Math.min(RCS_PULSE*2,U.due[i]+want*dt); else U.due[i]=Math.max(0,U.due[i]-dt*.02); const open=want>.85||(U.lit[i]?U.on[i]<RCS_PULSE:want>.02&&U.due[i]>=RCS_PULSE); if(open&&!U.lit[i]){ U.lit[i]=1; U.on[i]=0; } if(U.lit[i]&&want<=.85&&!(U.on[i]<RCS_PULSE)){ U.lit[i]=0; U.off[i]=0; } if(U.lit[i]) U.due[i]=Math.max(0,U.due[i]-dt); const live=U.lit[i]||U.off[i]<.14; if(live) any=true; K.setXYZW(i,R,live?R*U.G.len:1e-4,U.lit[i]?Math.min(1.4,.15+U.on[i]*16):1.4,U.lit[i]?0:U.off[i]*9); }
  K.needsUpdate=true; o.visible=any; if(any){ const u=o.material.uniforms; u.uG.value.set(U.G.glow,U.G.sun*(.06+.94*clampA(x.lit==null?1:x.lit,0,1)),U.G.wide); u.uT.value=Math.floor((x.t||0)*24)%997; } return any;
}
/* How hard it turns, from how it lies now and how it lay before: {q, w} is kept on the mesh. Smoothed, or every uneven frame would fire the jets. In its own frame, degrees a second each second. */
function rcsTurning(o,quat,dt){
  const U=o.userData, W=U.was||(U.was={q:quat.clone(),w:new THREE.Vector3(),n:0}); if(!(dt>1e-4)) return [0,0,0]; if(dt>.25){ W.q.copy(quat); W.w.set(0,0,0); W.n=0; return [0,0,0]; } const d=W.q.clone().invert().multiply(quat); W.q.copy(quat); if(d.w<0) d.set(-d.x,-d.y,-d.z,-d.w); const s=Math.hypot(d.x,d.y,d.z), a=2*Math.atan2(s,d.w)*180/Math.PI/dt, w=s>1e-9?new THREE.Vector3(d.x/s*a,d.y/s*a,d.z/s*a):new THREE.Vector3(); if(!W.n++||w.length()>90){ W.w.copy(w); return [0,0,0]; } const k=Math.min(1,dt/.14), g=w.clone().sub(W.w).multiplyScalar(1/.14); W.w.addScaledVector(w.sub(W.w),k); return g.length()<3?[0,0,0]:[g.x,g.y,g.z];
}
/* A craft's own jets, made when first asked for. */
function rcsOf(mesh,kind,S){ const A=rcsNozzles(kind,S); if(!A.list.length) return null; let o=mesh.userData.rcs; if(!o||o.userData.A!==A){ if(o){ mesh.remove(o); o.geometry.dispose(); o.material.dispose(); } o=mesh.userData.rcs=rcsMake(A); mesh.add(o); } return o; }
/* A way in the picture, in the frame of a mesh. */
function rcsIn(mesh,v){ const q=new THREE.Vector3(v.x,v.y,v.z).applyQuaternion(mesh.quaternion.clone().invert()); return [q.x,q.y,q.z]; }
/* The whole of it for a craft in a picture. push: THREE vector, the way it is pushed and how hard (m/s²), or null. quick: time runs too fast to see single jets. */
function rcsDraw(mesh,kind,S,{push,lit,now,quick,turn}){
  const o=rcsOf(mesh,kind,S); if(!o) return null; const U=o.userData, dt=U.at==null?0:Math.max(0,(now-U.at)/1000); U.at=now; let spin=rcsTurning(o,mesh.quaternion,dt); if(quick||turn===false) spin=[0,0,0]; rcsSet(o,dt,{push:push&&!quick?rcsIn(mesh,push):null,turn:spin,lit,t:now/1000}); return o;
}
/* On the world map, beside a craft: it turns before a burn, and a lander holds itself straight. pose.jet: a push it is given there, m/s² (tiny worlds). */
function rcsBeside(V,m,x,pose,t,lit){
  const now=performance.now(), R=V.rcs||(V.rcs={now,t,pace:1}), dw=(now-R.now)/1000; if(dw>.01){ R.pace+=((t-R.t)/dw-R.pace)*Math.min(1,dw*5); R.now=now; R.t=t; } const land=x.kind==='lander'; if(land){ if(x.landed||!x.lander) { if(m.userData.rcs) m.userData.rcs.visible=false; return; } const o=rcsDraw(m,'lander',x.lander.design||null,{push:pose&&pose.jet?orbV(pose.jet):null,lit,now,quick:Math.abs(R.pace)>14,turn:!!pose&&pose.phase!=='ground'&&pose.phase!=='touch'&&pose.phase!=='chute'}); return o; }
  if(!/capsule|pod|tug/.test(x.kind)||skimBusy(x,t)) return null; return rcsDraw(m,x.kind,shipOf(x),{push:null,lit,now,quick:Math.abs(R.pace)>14});
}
const skimBusy=(x,t)=>{ const P=x.way&&x.way.moon; return !!(P&&skimLeg(P,t)); };
