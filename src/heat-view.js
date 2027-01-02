/* ---------- OV-E2: what the heat looks like ----------
   Drawn from what heat.js wrote down, never the other way round: which piece is how hot, and when each came off. Pieces that came off fly their own way (heavier and narrower ones fall behind more slowly), turn over, glow,
   and break again into sparks. Everything is a function of the clock and of the numbers in hangarNoise, so closing and opening the screen shows the same fall.
   Three things are made with the scene and only hidden: the glow (a volume, as the flames are), the streaks (every spark, trail and glowing bit in one mesh) and the lamp. */
const HEAT_MAX={medium:320,high:760,ultra:1200}, HEAT_STEPS={medium:18,high:30,ultra:44};
const heatTier=()=>cape3dGraphicsTier(gfxQualityPref()).tier;

/* --- the glow: a bright layer before the front, a skin round the body and a torn wake behind it --- */
/* Lengths are in radii of what it flows round; +y is downwind and y=0 the front of the body. */
const HEAT_VERT=`varying vec3 vP,vO; void main(){ vP=position; vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const HEAT_FRAG=`precision highp sampler3D; uniform sampler3D uNoise; uniform vec4 uA; uniform vec3 uHot,uSkin,uWake; uniform float uSteps,uBack,uFront; varying vec3 vP,vO;
/* uA: how strong 0..1, seconds, gust 0..1, length of the wake */
float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec3 o=vO, d=normalize(vP-vO); float t0=0., t1=1e6, y0=-.5, y1=16.;
 { float i=abs(d.y)<1e-5?1e-5:d.y, a=(y0-o.y)/i, b=(y1-o.y)/i; t0=max(t0,min(a,b)); t1=min(t1,max(a,b)); }
 { float m=.075, c=1.5+m*(o.y-y0), A=dot(d.xz,d.xz)-m*m*d.y*d.y, B=dot(o.xz,d.xz)-m*d.y*c, C=dot(o.xz,o.xz)-c*c, q=B*B-A*C; if(A>1e-5){ if(q<=0.) discard; q=sqrt(q); t0=max(t0,(-B-q)/A); t1=min(t1,(-B+q)/A); } }
 if(t1<=t0) discard;
 /* the body hides what is behind it */ float hid=1e6, deep=0.; { vec3 k=vec3(1.1,1.35,1.1), a=(o-vec3(0.,.72,0.))*k, b=d*k; float A=dot(b,b), B=dot(a,b), C=dot(a,a)-.9, q=B*B-A*C; if(q>0.){ hid=(-B-sqrt(q))/A; deep=smoothstep(0.,.55,q/A); } if(hid<0.) hid=1e6; }
 float K=uA.x, dt=(t1-t0)/uSteps, jit=hash(gl_FragCoord.xy), tc=clamp(-dot(o-vec3(0.,.2,0.),d),t0,t1), t=t0; vec3 col=vec3(0.); float A=0.;
 for(int i=0;i<64;i++){ if(float(i)>=uSteps) break; /* look more often where the front is */ float g=(float(i)+1.)/uSteps, sh=(tc-t0)/(t1-t0), e=g<sh?tc-(tc-t0)*pow(1.-g/max(sh,1e-4),1.7):tc+(t1-tc)*pow((g-sh)/max(1.-sh,1e-4),1.7); dt=max(0.,e-t); vec3 p=o+d*(t+dt*jit); float at=t+dt*jit; t=e;
  float y=p.y, r=length(p.xz); vec2 sw=p.xz+.16*y*vec2(sin(y*.33-uA.y*3.1),cos(y*.27-uA.y*2.3))*smoothstep(1.5,6.,y)*(.5+uA.z); vec4 n1=texture(uNoise,vec3(sw*.30,y*.075-uA.y*2.9)), n2=texture(uNoise,vec3(sw*.78+.3,y*.19-uA.y*4.7)); float n=n1.r*.55+n2.g*.45;
  float rs=sqrt(max(0.,(y+.30)*4.1)), far_=1.17+.062*max(y,0.)+(n-.5)*.10*smoothstep(.5,4.,y); rs=min(rs,far_)-.07*exp(-pow((rs-far_)/.22,2.));
  float in_=smoothstep(rs+.05,rs-.07,r), front=in_*smoothstep(.34,-.06,y)*(.75+.5*n), wide=.085+.034*max(y,0.), skin=exp(-pow((r-rs+.05)/wide,2.))*exp(-max(y,0.)*.30)*pow(clamp(n*1.9-.42,0.,1.6),1.5)*step(-.30,y);
  float rw=mix(.92,.40,smoothstep(.9,3.4,y))+max(0.,y-3.4)*.058, torn=pow(clamp((n1.g*.5+n2.r*.5-.34)*3.1,0.,1.5),1.35), wake=exp(-pow(r/rw,2.)*1.5)*smoothstep(.7,2.,y)*exp(-max(0.,y-1.)/uA.w)*(.05+1.5*torn)*(.75+.5*uA.z);
  float s=mix(1.,uBack,deep*smoothstep(hid-.1,hid+.7,at)); vec3 c=uHot*front*uFront*(.45+1.1*n)+uSkin*skin*1.9+mix(uWake,uHot,clamp(torn*exp(-y*.33)*.8,0.,1.))*wake*1.25; col+=c*s*dt; A+=(front*uFront*.5+skin*1.1+wake*1.0)*s*dt; }
 col*=K*(.86+.28*uA.z); col=1.-exp(-col*1.15); gl_FragColor=vec4(col,clamp(1.-exp(-A*K*.95),0.,.95)); }`;
function heatBlend(m){ m.blending=THREE.CustomBlending; m.blendSrc=THREE.OneFactor; m.blendDst=THREE.OneMinusSrcAlphaFactor; return m; }
function heatGlow(){
  const g=new THREE.CylinderGeometry(1.5+.075*16.5,1.5,16.5,40,1,false); g.translate(0,-.5+16.5/2,0); const c=(r,a,b)=>({value:new THREE.Color().setRGB(r,a,b)}), m=heatBlend(new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,uniforms:{uNoise:{value:plumeNoise()},uA:{value:new THREE.Vector4(0,0,0,5)},uHot:c(1,.82,.62),uSkin:c(1,.42,.30),uWake:c(1,.36,.13),uSteps:{value:HEAT_STEPS[heatTier()]||14},uBack:{value:.10},uFront:{value:3.4}},vertexShader:HEAT_VERT,fragmentShader:HEAT_FRAG}));
  const o=new THREE.Mesh(g,m), at=new THREE.Vector3(); o.frustumCulled=false; o.renderOrder=6; o.onBeforeRender=(r,s,cam)=>{ at.setFromMatrixPosition(cam.matrixWorld); o.worldToLocal(at); const inside=at.y>-.7&&at.y<16.2&&Math.hypot(at.x,at.z)<1.6+.075*(at.y+.5); const side=inside?THREE.BackSide:THREE.FrontSide; if(m.side!==side){ m.side=side; m.depthTest=!inside; } }; return o;
}
/* k: 0..1, how hot the front is. Faint and red at first, then orange, nearly white at the worst of it. */
function heatGlowSet(o,k,t,gust,wake){ const u=o.material.uniforms; u.uA.value.set(Math.pow(k,.85)*1.25,t%400,gust,wake); u.uHot.value.setRGB(1,.50+.36*k,.30+.42*k); u.uSkin.value.setRGB(1,.34+.16*k,.30-.06*k); u.uWake.value.setRGB(1,.28+.16*k,.14); }

/* --- streaks: sparks, trails and glowing bits, all in one mesh --- */
/* One quad each, laid along the wind and turned to the eye: a round head and a tail that thins out. */
const STREAK_VERT=`attribute vec4 iA,iB; uniform vec3 uW; varying vec2 vQ; varying vec4 vB; void main(){ vec3 p=(modelMatrix*vec4(iA.xyz,1.)).xyz, e=cameraPosition-p, s=cross(uW,e); s=length(s)>1e-4?normalize(s):vec3(1.,0.,0.); float R=iA.w, L=iB.x; vec3 up=normalize(cross(normalize(e),s)); float f=position.y; /* seen end on it is still round */ vec3 q=p+s*position.x*R*2.6+(f<0.?-normalize(up*sign(dot(up,uW)+1e-5))*R*2.6:uW*L*f); vQ=vec2(position.x*2.6,f<0.?-2.6:f*max(L/R,2.6)); vB=iB; vB.x=max(L/R,2.6); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
const STREAK_FRAG=`varying vec2 vQ; varying vec4 vB; void main(){ float k=vB.y, hot=vB.z, head=exp(-dot(vQ,vQ)*1.35), y=max(vQ.y,0.)/vB.x, w=mix(.85,.22,y), tail=vQ.y<0.?0.:pow(max(0.,1.-y),1.7)*exp(-vQ.x*vQ.x/(w*w)*1.5)*.62; vec3 c=mix(vec3(1.,.30,.07),vec3(1.,.62,.26),hot), h=mix(vec3(1.,.62,.28),vec3(1.,.95,.84),hot); vec3 e=(h*head*1.7+mix(c,h,pow(max(0.,1.-y),5.)*.8)*tail)*k; float a=max(e.r,e.g); if(a<.004) discard; gl_FragColor=vec4(1.-exp(-e*1.3),min(1.,a*vB.w)); }`;
function streakMake(n){
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,0,0,1,0,0,-1,1,0,1,1,0]),3)); g.setIndex([0,1,2,2,1,3,2,3,4,4,3,5]); const A=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4), B=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4); g.setAttribute('iA',A); g.setAttribute('iB',B); g.instanceCount=0;
  const o=new THREE.Mesh(g,heatBlend(new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide,uniforms:{uW:{value:new THREE.Vector3(0,1,0)}},vertexShader:STREAK_VERT,fragmentShader:STREAK_FRAG}))); o.frustumCulled=false; o.renderOrder=8; return {o,A,B,n,c:0};
}
const streakBegin=(S,wind)=>{ S.c=0; S.o.material.uniforms.uW.value.copy(wind); };
/* p: place; R: m, half as wide as the bright head; L: m of tail; k: how bright; hot: 0 red, 1 white; cover: how much it hides what is behind it. */
function streakAdd(S,p,R,L,k,hot,cover){ if(S.c>=S.n||k<.01) return; const i=S.c++*4; S.A.array.set([p.x,p.y,p.z,R],i); S.B.array.set([L,k,hot,cover==null?.4:cover],i); }
function streakEnd(S){ S.o.geometry.instanceCount=S.c; S.A.needsUpdate=S.B.needsUpdate=true; S.o.visible=S.c>0; }

/* --- the pieces --- */
/* A craft cut into what comes off by itself. F: the fate it has (airFate or airRest); home: the capsule in front of its shield, which only ever goes as a whole. */
function heatSet(V,a,F,home){
  const S=shipOf(a), ship=/capsule|pod|tug/.test(a.kind)&&shipKitArt(), G=new THREE.Group(), set={G,F,home:!!home,free:new THREE.Group(),items:[]}, p=ship?shipPlan(S,a.kind):null, at=p?p.parts.findIndex(q=>q[0]==='shield_1'):-1;
  const list=home?[{id:'core',i:p.parts.map((_,i)=>i).filter(i=>i>=at),kg:F.body.kg,area:F.body.cap.area,metal:'al',most:600}]:F.body.pieces;
  if(a.fell){ set.made=fellKit(a); set.cold=true; }
  for(const b of list){ let g=a.fell?set.made.parts[b.id]:ship?shipMesh(S,a.kind,b.i):orbCraftMesh(a.kind); if(ship&&!home&&b.id==='core'&&S&&S.lander) try{ g=shipCarry(shipMesh(S,a.kind,b.i),S,''); }catch(e){ g=shipMesh(S,a.kind,b.i); }
    const mine=new Map(), chunks=[]; g.traverse(o=>{ if(!o.isMesh) return; const one=m=>{ if(!mine.has(m)){ const c=m.clone(); c.userData={}; if(c.isMeshStandardMaterial) heatSkin(c); mine.set(m,c); } return mine.get(m); }; o.material=Array.isArray(o.material)?o.material.map(one):one(o.material); }); [...g.children].forEach((o,i)=>{ if(!/eng|tank/.test(b.id)||i<8) chunks.push({o,at:o.position.clone(),q:o.quaternion.clone(),n:hangarNoise(i*5.7+b.id.length*3.3+b.i[0]*2.1)*97+i}); });
    G.add(g); set.items.push({b,id:b.id,g,chunks,mats:[...mine.values()],off:home?(F.kind==='burnt'?{t:F.E.t,how:'end',id:'core'}:null):F.body.off.find(x=>x.id===b.id)||null}); }
  V.near.add(G,set.free); set.len=set.made?set.made.len:p?p.len:3.4; set.wide=set.made?set.made.wide:p?p.wide:1.1; return set;
}
function heatSetDrop(V,set){ if(!set) return; for(const G of [set.G,set.free]){ V.near.remove(G); G.traverse(o=>{ for(const m of [].concat(o.material||[])) m.dispose(); }); } }
/* Hot metal: it glows most on the side that faces the wind, in patches, and chars. One program for all pieces, built with the scene (airKit keeps a hidden one). uH: heat 0..1, char 0..1; uWv: where the wind comes from, as the eye sees it. */
function heatSkin(m){
  const u=m.userData.heat={uH:{value:new THREE.Vector2()},uWv:{value:new THREE.Vector3(0,1,0)}}; m.onBeforeCompile=sh=>{ sh.uniforms.uH=u.uH; sh.uniforms.uWv=u.uWv; sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHp=position*(modelMatrix[0].xyz==vec3(0.)?1.:length(modelMatrix[0].xyz));');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vHp; uniform vec2 uH; uniform vec3 uWv; float hh(vec3 p){ p=fract(p*.3183+vec3(.11,.17,.13)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float hn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{ float p=hn(vHp*2.3)*.55+hn(vHp*6.1+3.)*.3+hn(vHp*17.)*.15, w=dot(normal,uWv)*.5+.5, h=clamp(uH.x*(.34+.95*w*w)+(p-.5)*.55*smoothstep(.05,.5,uH.x),0.,1.3); diffuseColor.rgb*=mix(vec3(1.),vec3(.20,.17,.15),clamp(uH.y*(.5+1.0*p),0.,.92)); totalEmissiveRadiance+=vec3(1.5*pow(h,1.7),.62*pow(h,2.9),.26*pow(h,4.6))*1.15; }`); }; m.customProgramCacheKey=()=>'heat'; return m;
}
/* How a piece looks at x of the heat it bears: first it chars, then it glows. */
function heatTint(mats,x,most,wind){ const k=Math.pow(clampA((x-.40)/.60,0,1),1.25)*(.62+.38*Math.min(1,most/1400)), d=clampA((x-.15)/.7,0,1); for(const m of mats){ const u=m.userData.heat; if(!u) continue; u.uH.value.set(k,Math.max(d,u.uH.value.y)); if(wind) u.uWv.value.copy(wind); } }
/* Everything of a set at second t of its fall. at: where its middle is; stand: how it is turned; E: {W: downwind, X, Z, q: push in Pa, lit, clock: seconds on the wall, rest: seconds since it ended, K, nose(t)}. Gives back how bright the last break is, 0..1. */
function heatSetDraw(set,t,at,quat,E){
  const F=set.F, S=E.K.streaks, fire=set.cold?clampA((E.lit-.3)*1.1,0,1):1 /* broken by the push and not by heat: cold metal, and only a few sparks */, v=new THREE.Vector3(), now=t+E.rest, N=set.home?null:heatAt(F,t), P=F.E.points; let flash=0; set.G.position.copy(at); set.G.quaternion.copy(quat); set.G.visible=true;
  for(const it of set.items){ const T=N&&N.list.find(x=>x.id===it.id), x=it.off&&now>=it.off.t?1:T?T.T/it.b.most:0; if(!set.home) heatTint(it.mats,Math.max(0,x),it.b.most,E.Wv);
    if(!it.off||now<it.off.t){ it.free=false; continue; } const u=now-it.off.t, burst=it.off.how==='burst'||F.body.burstAt!=null&&Math.abs(it.off.t-F.body.burstAt)<2.5; flash=Math.max(flash,fire*Math.exp(-u*3.2)*(burst?1:it.off.how==='end'?.8:.12));
    if(!it.free){ it.free=true; it.quat=E.nose(it.off.t); const q=airAt(F,it.off.t); it.a=clampA(q.q*1.2/Math.max(4,it.off.kg?it.off.kg/Math.max(.1,it.off.area):it.b.kg/it.b.area)-q.g*FM_G0,2.2,70); it.sp=Math.max(0,q.air); for(const c of it.chunks) set.free.add(c.o); }
    it.chunks.forEach((c,i)=>{ const h=k=>hangarNoise(c.n*1.31+k*7.9), tough=it.b.whole, life=(tough?16+h(1)*6:3.2+h(1)*5.5)*(set.cold?2:1), ang=h(2)*Math.PI*2, kick=(burst?5+h(3)*11:.9+h(3)*3.4), down=.5*it.a*(.6+.9*h(4))*u*u+(burst?(h(5)-.62)*9:.8)*u, o=c.o;
      v.copy(c.at).applyQuaternion(it.quat).add(at).addScaledVector(E.X,Math.cos(ang)*kick*u/(1+.05*u)).addScaledVector(E.Z,Math.sin(ang)*kick*u/(1+.05*u)).addScaledVector(E.W,down); const alive=u<life&&down<1400; o.visible=alive;
      if(alive){ o.position.copy(v); o.quaternion.setFromAxisAngle(E.v2.set(h(6)-.5,h(7)-.5,h(8)-.5).normalize(),u*(1.5+h(9)*7)).multiply(it.quat).multiply(c.q); const k=Math.min(1,u*2)*(.5+.5*E.lit)*clampA((life-u)/1.2,0,1), R=(tough?.34:.2)+h(10)*.16; streakAdd(S,v,R,(5+22*E.lit)*Math.min(1,u*.9)*(.6+.8*h(11)),fire*k*(.8+.3*Math.sin(E.clock*31+c.n)),.45+.5*h(12)); }
      if(alive&&i===0) heatTint(it.mats,Math.max(.45,1.02-u*.09)*fire,it.b.most,E.Wv); /* and breaks again */ const w=u-life; if(!tough&&fire>.02&&w>0&&w<3.4&&down<1400) for(let j=0;j<6;j++){ const f=k=>hangarNoise(c.n*2.7+j*3.9+k*5.3), a=f(1)*Math.PI*2, e=(2+f(2)*9)*w; E.v2.copy(v).addScaledVector(E.X,Math.cos(a)*e).addScaledVector(E.Z,Math.sin(a)*e).addScaledVector(E.W,(8+f(3)*34)*w); const k=clampA(1-w/(1.2+f(4)*2.2),0,1); streakAdd(S,E.v2,.03+.06*f(5),3+9*f(6),fire*k*(.7+.5*E.lit),f(7)); } });
    /* the smallest bits, in a cloud */ if(u<7){ const many=it.off.how==='end'&&it.id==='core'?130:burst&&it.id==='tank'?110:26; for(let j=0;j<many;j++){ const f=k=>hangarNoise(j*4.7+k*6.1+it.id.charCodeAt(0)), a=f(1)*Math.PI*2, e=Math.sqrt(f(2))*(burst?13:4.5)*u/(1+.12*u)+f(8)*set.wide*.8, k=clampA(1-u/(1.3+f(4)*5),0,1); v.copy(at).addScaledVector(E.X,Math.cos(a)*e).addScaledVector(E.Z,Math.sin(a)*e).addScaledVector(E.W,(f(3)*26+3)*u*(1+.35*u)-(burst?f(9)*6*u:0)); streakAdd(S,v,.025+.10*f(5)*f(5)*f(5),(3+13*f(6))*Math.min(1,u*2),fire*k*(.75+.4*Math.sin(E.clock*(20+20*f(7))+j)),.3+.7*f(7)); } }
  }
  set.G.visible=set.items.some(x=>!x.free); return flash;
}
/* Sparks torn off the front and the edges. They come in gusts, and more of them the hotter it is. front: m from the middle to the front; R: m; len: how far back they start. */
function heatSparks(E,at,front,R,len,rate){
  const S=E.K.streaks, n=Math.round((HEAT_MAX[heatTier()]||160)*.36), v=E.v2; for(let i=0;i<n;i++){ const per=.28+.55*hangarNoise(i*3.17), x=E.clock/per+hangarNoise(i*1.9)*9, turn=Math.floor(x), u=(x-turn)*per, f=k=>hangarNoise(i*2.3+turn*1.77+k*4.1); if(f(1)>rate*(.35+1.1*E.gust)) continue;
    const a=f(2)*Math.PI*2, r=R*(.55+.5*Math.sqrt(f(3))), y=-front+(r>R*.9?f(4)*f(4)*len:.02), go=(14+46*f(5))*u+70*u*u, out=(.6+5*f(6)*f(6))*u+Math.sin(u*34+f(7)*9)*.09*(1+u*6), k=Math.min(1,u*14)*clampA(1-u/(per*(.45+.55*f(8))),0,1);
    v.copy(at).addScaledVector(E.X,Math.cos(a)*(r+out)).addScaledVector(E.Z,Math.sin(a)*(r+out)).addScaledVector(E.W,y+go); streakAdd(S,v,.011+.022*f(9)*f(9),.5+3.4*f(10)*(.3+u*3),k*1.5,.1+.7*f(11),.25); }
}

/* --- shaking, and what one hears --- */
/* 0..1, never the same for long: how hard the air tears at it this moment. */
const heatGust=c=>clampA(.5+.27*Math.sin(c*2.3+Math.sin(c*.73)*2.1)+.18*Math.sin(c*7.1+1.3)+.14*Math.sin(c*17.3+Math.sin(c*3.1)),0,1);
function heatShake(c,V,q,lit,flash){ if(reducedMotion()) return; const t=performance.now()/1000, g=heatGust(t), a=clampA(q.g/5,0,1)*.006+lit*.0035*(.4+g)+(flash||0)*.02; if(a<2e-4||q.drogue>0) return; const s=(f,p)=>Math.sin(t*f+p)*.6+Math.sin(t*f*1.73+p*2.1)*.4; c.rotateX(a*s(41,.3)); c.rotateY(a*s(47,1.7)); c.rotateZ(a*1.6*s(33,2.9)); }
/* The air against the hull: a low roar that rises with the push, and hisses while it glows. Quiet under the parachutes and when the screen is closed. */
function heatSound(V,q,lit,on){
  let N=V.roar; try{ if(!on||!sfxCtx){ if(N){ N.out.gain.setTargetAtTime(0,sfxCtx.currentTime,.12); const s=N.list; setTimeout(()=>s.forEach(x=>{ try{ x.stop(); }catch(e){} }),700); V.roar=null; } return; }
    if(!N){ const out=sfxCtx.createGain(); out.gain.value=0; out.connect(sfxBus||sfxCtx.destination); const low=sfxLoopSrc(sfxNoiseBuf('brown')), hiss=sfxLoopSrc(sfxNoiseBuf('pink')), lp=sfxCtx.createBiquadFilter(), bp=sfxCtx.createBiquadFilter(), a=sfxCtx.createGain(), b=sfxCtx.createGain(); lp.type='lowpass'; bp.type='bandpass'; bp.Q.value=.7; a.gain.value=.5; b.gain.value=0; low.connect(lp); lp.connect(a); a.connect(out); hiss.connect(bp); bp.connect(b); b.connect(out); low.start(); hiss.start(); N=V.roar={out,lp,bp,a,b,list:[low,hiss]}; }
    const t=sfxCtx.currentTime, p=clampA(Math.log10(1+q.q)/4.2,0,1), g=heatGust(performance.now()/1000); N.out.gain.setTargetAtTime(p*p*.34*(.75+.5*g)*(q.mains>0?.25:1),t,.09); N.lp.frequency.setTargetAtTime(90+620*p*(.7+.6*g),t,.09); N.bp.frequency.setTargetAtTime(900+2600*lit,t,.1); N.b.gain.setTargetAtTime(lit*.30*(.5+g),t,.08); }catch(e){} }
