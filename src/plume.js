/* ---------- OV-G6: flames and smoke ----------
   One flame for every engine in the game: at the pad, in the climb, in space and over the ground of other worlds. Presentation only: nothing here is read by a flight.
   A flame is a volume, and the picture steps through it along each line of sight. Every nozzle has a jet of its own; they run together further down. How it looks follows from the propellant (PLUMES) and from the air round it: in thick air a narrow, ragged jet with shock cells, the thinner the air the wider and fainter, in space a pale bell that is hardly there.
   Sooty flames (kerosene, solids) hide what is behind them, clean ones (hydrogen, methane, storables) only shine. That is why it is not simply added to the picture: against a bright sky it would turn pink.
   Lengths inside a flame are counted in radii of its nozzle. Smoke is a volume too: the cloud at the pad (BANK, filled from the puffs of plumeCloudStep()) and the trail (TUBE, pieces along the path flown). Dust on other worlds is round puffs (CLOUD). With Graphics on Low none of this is used and the older sprites of render.js stand in. */
const PLUMES={ // len: how far it shines in thick air, radii of one nozzle. soot: how much it hides. glow: how much it shines by itself. cell: how clear its shock cells are. rag: how ragged. smoke: what it leaves behind. hot, core, out: colours from the middle outward; disc: of the shock cells
  kerolox:{len:44,soot:.42,glow:1.15,cell:.12,rag:1,smoke:.34,hot:0xfff3d6,core:0xffbe5c,out:0xf0641a,disc:0xfff0c8,end:0x7f6cff},
  solid:{len:58,soot:.62,glow:1.35,cell:.05,rag:1.15,smoke:1,hot:0xfff8e6,core:0xffd27a,out:0xff8a2c,disc:0xffffff},
  hydrolox:{len:22,soot:0,glow:.115,cell:1,rag:.45,smoke:.03,hot:0xf4f8ff,core:0x9fbcff,out:0x5f7fe8,disc:0xffe9d8},
  methalox:{len:30,soot:.012,glow:.20,cell:.9,rag:.6,smoke:.05,hot:0xf3edff,core:0xa9a2ff,out:0x6a5cf0,disc:0xffd2b4},
  hypergolic:{len:24,soot:.02,glow:.17,cell:.55,rag:.6,smoke:.10,hot:0xfff0dc,core:0xffb48a,out:0xd9684a,disc:0xffe2c0},
  electric:{len:26,soot:0,glow:.16,cell:0,rag:0,smoke:0,hot:0xe8f2ff,core:0x7fb4ff,out:0x3f6dff,disc:0xffffff},
  fusion:{len:60,soot:0,glow:.34,cell:0,rag:.12,smoke:0,hot:0xffffff,core:0xd6a8ff,out:0x8a46ff,disc:0xffffff}};
const PLUME_ONE={R:0,n:1,ph:0,mid:true}, PLUME_STEPS={medium:20,high:30,ultra:44};
/* How wide it opens: the tangent of half its angle, by how little air there is (0 sea level, 1 space). */
const plumeOpen=(vac,fam)=>fam==='electric'?.10:Math.tan((1.3+(fam==='fusion'?17:32)*Math.pow(clampA(vac,0,1),1.15))*Math.PI/180);
/* The size of it, in radii of a nozzle: {open, len, a, b: the cone round it, floor}. jets: {R: of the ring, n, mid}. floor: how far below the nozzle something stops it; hole: it goes down a hole, and cannot spread; wide: how far it may. */
function plumeShape(fam,vac,k,jets,floor,hole,wide){
  const P=PLUMES[fam]||PLUMES.kerolox, J=jets||PLUME_ONE, all=Math.max(1,(J.R>0?J.n:0)+(J.mid?1:0)), open=plumeOpen(vac,fam), len=P.len*Math.pow(all,.36)*(.35+.65*k)*(1+.55*vac), S=Math.min(len,floor>0?floor:1e9), wall=S<len?(hole?J.R*.4+1.5:(3.2+J.R*1.1+Math.sqrt(all)*3.4*k)*Math.pow(1-S/len,.6)):0, wall_=wide?Math.min(wall,wide/1.9):wall, a=J.R+1.5, b=Math.max(open*1.7+.075,S<len?wall_*1.9/Math.max(1,S):0); return {P,open,len,S,a,b,wall:wall_,all};
}
let _plumeNoise=null;
/* Hills in three dimensions that join at their edges, 48 a side: coarse in red, finer in green, round lumps (as on a cauliflower) in blue. */
function plumeNoise(){
  if(_plumeNoise) return _plumeNoise; const N=48, D=new Uint8Array(N*N*N*4), lat=(s,c)=>{ const L=new Float32Array(c*c*c); for(let i=0;i<L.length;i++) L[i]=hangarNoise(i*1.7+s*977+.5); return (x,y,z)=>{ const f=c/N, X=x*f, Y=y*f, Z=z*f, i=Math.floor(X), j=Math.floor(Y), k=Math.floor(Z), u=X-i, v=Y-j, w=Z-k, U=u*u*(3-2*u), V=v*v*(3-2*v), W=w*w*(3-2*w), g=(a,b,d)=>L[((i+a)%c)+c*(((j+b)%c)+c*((k+d)%c))], m=(a,b,t)=>a+(b-a)*t; return m(m(m(g(0,0,0),g(1,0,0),U),m(g(0,1,0),g(1,1,0),U),V),m(m(g(0,0,1),g(1,0,1),U),m(g(0,1,1),g(1,1,1),U),V),W); }; };
  const A=[lat(1,4),lat(2,8),lat(3,16)], B=[lat(4,8),lat(5,16),lat(6,24)]; const lump=(s,c)=>{ const n=c*c*c, L=new Float32Array(n*3); for(let i=0;i<n*3;i++) L[i]=hangarNoise(i*1.3+s*613+.25); return (x,y,z)=>{ const f=c/N, X=x*f, Y=y*f, Z=z*f, i=Math.floor(X), j=Math.floor(Y), k=Math.floor(Z); let m=9; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) for(let d=-1;d<2;d++){ const q=3*(((i+a+c)%c)+c*(((j+b+c)%c)+c*((k+d+c)%c))), u=i+a+L[q]-X, v=j+b+L[q+1]-Y, w=k+d+L[q+2]-Z, e=u*u+v*v+w*w; if(e<m) m=e; } return Math.max(0,1-m); }; }, C=[lump(7,5),lump(8,10)];
  let o=0; for(let z=0;z<N;z++) for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const r=A[0](x,y,z)*.55+A[1](x,y,z)*.3+A[2](x,y,z)*.15, g=B[0](x,y,z)*.5+B[1](x,y,z)*.32+B[2](x,y,z)*.18; D[o++]=clampA((r-.5)*1.7+.5,0,1)*255; D[o++]=clampA((g-.5)*1.7+.5,0,1)*255; D[o++]=(C[0](x,y,z)*.72+C[1](x,y,z)*.28)*255; D[o++]=255; }
  const t=new THREE.Data3DTexture(D,N,N,N); t.format=THREE.RGBAFormat; t.minFilter=t.magFilter=THREE.LinearFilter; t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping; t.unpackAlignment=1; t.needsUpdate=true; return _plumeNoise=t;
}
const PLUME_VERT=`uniform vec3 uH; varying vec3 vP; varying vec3 vO; void main(){ float s=clamp(-position.y,0.,1.); vec3 p=vec3(position.x*(uH.x+uH.y*s*uH.z)*1.012,-s*uH.z,position.z*(uH.x+uH.y*s*uH.z)*1.012); vP=p; vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const PLUME_FRAG=`precision highp sampler3D; uniform sampler3D uNoise; uniform vec3 uH; uniform vec4 uJ,uA,uB,uC; uniform vec3 uHot,uCore,uOut,uDisc; uniform float uSteps,uWall; uniform vec4 uEnd; varying vec3 vP; varying vec3 vO;
/* uH: cone radius at the top, its slope, its length. uJ: ring radius, jets in it, turn, one in the middle. uA: length of the flame, air gone 0..1, throttle, seconds. uB: soot, glow, cells, rag. uC: opening, cell length, merged after, floor or 0 */
float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec3 o=vO, d=normalize(vP-vO); float t0=0., t1=1e6;
 /* between top and bottom */ { float i=abs(d.y)<1e-5?1e-5:d.y, a=-o.y/i, b=(-uH.z-o.y)/i; t0=max(t0,min(a,b)); t1=min(t1,max(a,b)); }
 /* inside the cone */ { float m=uH.y, c=uH.x-m*o.y, A=dot(d.xz,d.xz)-m*m*d.y*d.y, B=dot(o.xz,d.xz)+m*d.y*c, C=dot(o.xz,o.xz)-c*c, q=B*B-A*C; if(A>1e-5){ if(q<=0.) discard; q=sqrt(q); t0=max(t0,(-B-q)/A); t1=min(t1,(-B+q)/A); } }
 if(t1<=t0) discard; float N=uSteps, vac=uA.y; /* in thin air nearly all its light is close to the nozzle: look more often there */ float tc=clamp(-dot(o+vec3(0.,1.2,0.),d),t0,t1), pw=mix(1.,2.1,smoothstep(.3,.8,vac)), fa=pow(tc-t0,1./pw), fb=pow(t1-tc,1./pw), sh=fa/max(fa+fb,1e-5), jit=hash(gl_FragCoord.xy), t=t0, dt; vec3 col=vec3(0.); float T=1., n=uJ.y, seg=6.2831853/max(n,1.);
 for(int i=0;i<64;i++){ if(float(i)>=N||T<.02) break; float g0=(float(i)+1.)/N, g1=g0<sh?tc-(tc-t0)*pow(1.-g0/sh,pw):tc+(t1-tc)*pow((g0-sh)/max(1.-sh,1e-5),pw); dt=max(0.,g1-t); vec3 p=o+d*(t+dt*jit); t=g1; float s=-p.y; if(s<0.) continue; float r=length(p.xz);
  /* it leaves exactly as wide as the nozzle. Thick air squeezes it at once; only then it widens */ float w=.98-.13*(1.-vac)*(1.-exp(-s*.8))+uC.x*s*(1.+.9*vac*exp(-s*.22)), cell=s/uC.y, near_=exp(-cell*.30); w*=1.+.10*uB.z*(1.-vac)*near_*(cos(6.2831853*cell)-1.)*.5;
  /* the nearest jet of the ring, and the one in the middle */
  float one=1e3; vec2 q=p.xz; if(uJ.x>0.){ float g=atan(p.z,p.x)-uJ.z; g=(fract(g/seg+.5)-.5)*seg; one=length(vec2(cos(g),sin(g))*r-vec2(uJ.x,0.)); } if(uJ.w>.5) one=min(one,r);
  float m=uJ.x>0.?smoothstep(.25,1.,s/uC.z):0., Wm=max(1.,uJ.x*.8+1.1), W=mix(w,uJ.x*.80+w*1.15,m), x=mix(one/w,r/(uJ.x*.80+w*1.15),m);
  /* It leaves at kilometres a second: straight and smooth, with long streaks. Only its skin is torn, more so further down, in lumps much smaller than its width: larger ones would bend the whole jet to and fro */
  float n1=texture(uNoise,vec3(p.xz/W*.34,s*.050/Wm-uA.w*5.5)).r, n2=texture(uNoise,vec3(p.xz/W*.46+.37,s*.026/Wm-uA.w*2.9)).g, rag=uB.w*(1.-.55*vac)*smoothstep(.36,1.,s/uA.x);
  x+=rag*((n1-.5)*.42+(n2-.5)*.30); float soft=mix(.24,.80,smoothstep(0.,.45,s/uA.x)), thick=1.-smoothstep(1.-soft,1.,x), airy=smoothstep(.12,.34,exp(-x*x*1.9))*exp(-x*x*1.5), body=mix(thick,airy,smoothstep(.05,.7,vac));
  float fade=s/uA.x, tail=pow(clamp(1.-fade,0.,1.),mix(.75,1.5,vac))*(1.-rag*.55*smoothstep(.35,1.,fade)*n1); float thin=pow(w,-mix(.25,1.30,vac)), den=body*tail*thin;
  /* in thick air it is white through and through, and cools along its way; its skin must not hide that */ float heat=clamp(mix((.50+.50*body)*(1.34-fade*1.12),body*(1.15-fade*1.05)*thin*1.3,vac)+(n2-.5)*(.10+.24*rag)*uB.w*(1.-vac),0.,1.);
  /* where it meets the ground it turns outward */
  if(uC.w>0.){ float h=max(0.,uC.w-s), gn=texture(uNoise,vec3(p.x,p.z,s-uA.w*34.)*.030).r, th=1.1+r*.10+(gn-.5)*1.8, lay=exp(-h*h/(th*th))*exp(-pow(r/uWall,1.6))*smoothstep(0.,1.,uWall/3.)*(.45+.9*n2); if(lay>den){ heat=mix(heat,clamp(lay*.95,0.,1.),.8); den=max(den,lay*.9*(1.-.6*vac)); } }
  float disc=0.; if(uB.z>.02&&m<.9){ float c=cell-.55, z=cos(3.1415927*c); z*=z; z*=z; z*=z; z*=z; disc=uB.z*(1.-smoothstep(.10,.42,vac))*z*exp(-one*one*7.)*exp(-max(cell,0.)*.34)*step(.0,c+.45)*(1.-m); disc+=uB.z*.16*(1.-vac)*exp(-one*one*2.6)*near_*(.5-.5*cos(6.2831853*(cell-.05)))*(1.-m); disc*=1.-smoothstep(.72,1.,one/w); }
  float lip=exp(-s*1.1)*(1.-smoothstep(.45,.96,one/w)); vec3 c=mix(uOut,uCore,smoothstep(.10,.52,heat)); c=mix(c,uHot,smoothstep(.48,.92,heat)); float gone=uEnd.w*(1.-vac)*smoothstep(.50,.86,fade+(n2-.5)*.5), soot=uB.x*(1.-.93*gone); c=mix(c,uEnd.xyz,gone); float j=(soot*2.1+uB.y*(1.-.80*gone))*den*uA.z;
  vec3 e=c*j*(.55+1.1*heat)+uDisc*disc*1.5*uA.z+uHot*lip*(.35+.5*uB.y)*uA.z; float k=soot*den*2.6; float a=exp(-k*dt); col+=T*e*(k>1e-4?(1.-a)/k:dt); T*=a; }
 col=1.-exp(-col*1.25); float A=1.-T; gl_FragColor=vec4(col,A); }`;
/* One flame. Its group hangs at the nozzle and shines down -y. */
function plumeMake(){
  const g=new THREE.CylinderGeometry(1,1,1,40,1,false); g.translate(0,-.5,0); const v=()=>new THREE.Vector4(), c=()=>({value:new THREE.Color()}), m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{uNoise:{value:plumeNoise()},uH:{value:new THREE.Vector3(2,.1,30)},uJ:{value:v()},uA:{value:v()},uB:{value:v()},uC:{value:v()},uHot:c(),uCore:c(),uOut:c(),uDisc:c(),uEnd:{value:v()},uSteps:{value:28},uWall:{value:1}},vertexShader:PLUME_VERT,fragmentShader:PLUME_FRAG});
  const o=new THREE.Mesh(g,m); o.name='plume'; o.frustumCulled=false; o.renderOrder=CINE_AIR_ORDER+2; o.visible=false; const at=new THREE.Vector3();
  o.onBeforeRender=(r,s,cam)=>{ const u=m.uniforms, H=u.uH.value; at.setFromMatrixPosition(cam.matrixWorld); o.worldToLocal(at); const in_=at.y<.5&&at.y>-H.z-.5&&Math.hypot(at.x,at.z)<H.x-H.y*at.y+.8; /* the eye is in the flame: draw its far side */ const side=in_?THREE.BackSide:THREE.FrontSide; if(m.side!==side){ m.side=side; m.depthTest=!in_; } }; return o;
}
/* o: {fam, vac: 0 thick air to 1 none, k: throttle, r: radius of the nozzle in the units of its parent, jets, floor: in the same units, t: seconds, look: a share of its brightness} */
function plumeSet(p,o){
  const k=clampA(o.k,0,1); p.visible=k>.012; if(!p.visible) return p; const J=o.jets||PLUME_ONE, r=o.r||1, N={R:(J.R||0)/r,n:J.n||1,ph:J.ph||0,mid:J.mid!==false}, Q=plumeShape(o.fam,o.vac,k,N,o.floor>0?o.floor/r:0,o.hole,o.wide?o.wide/r:0), P=Q.P, u=p.material.uniforms, still=reducedMotion(); p.scale.setScalar(r);
  u.uH.value.set(Q.a,Q.b,Q.S); u.uJ.value.set(N.R,N.n,N.ph,N.mid?1:0); u.uA.value.set(Q.len,clampA(o.vac,0,1),Math.pow(k,.7)*(o.look==null?1:o.look),still?3:(o.t||0)%4096); u.uB.value.set(P.soot*(1-.75*o.vac),P.glow,P.cell,P.rag); u.uC.value.set(Q.open,2.7*(1+3.2*o.vac),N.R>0?Math.max(4,(N.R*2*Math.sin(Math.PI/Math.max(2,N.n))-1)*9/(1+14*o.vac)+5):1,Q.S<Q.len?Q.S:0); u.uWall.value=Math.max(.1,Q.wall); u.uHot.value.setHex(P.hot,THREE.LinearSRGBColorSpace); u.uCore.value.setHex(P.core,THREE.LinearSRGBColorSpace); u.uOut.value.setHex(P.out,THREE.LinearSRGBColorSpace); u.uDisc.value.setHex(P.disc,THREE.LinearSRGBColorSpace); const E=P.end||0; u.uEnd.value.set((E>>16)/255,(E>>8&255)/255,(E&255)/255,E?1:0); u.uSteps.value=plumeSteps(); return p;
}
function plumeSteps(){ return PLUME_STEPS[cape3dGraphicsTier(gfxQualityPref()).tier]||12; }
/* The nozzles of the lowest stage still on a rocket (vehicle-mesh.js writes them down). */
function plumeJets(rocket){ const s=(rocket.userData.stageGroups||[]).filter(q=>q.kind==='stage'&&q.group.parent===rocket).sort((a,b)=>a.baseY-b.baseY)[0]; return s&&s.jets||null; }
const plumeClock=()=>(typeof performance!=='undefined'?performance.now():Date.now())/1000;

/* --- the light it throws on the launch site --- */
/* Shared by every surface of the site (capeKitWeather): two places that shine, xyz and how far, and their colour. Not real lights: the number of those is part of every shader. */
let _plumeFire=null; function plumeFire(){ return _plumeFire||(_plumeFire={uFireA:{value:new THREE.Vector4(0,0,0,0)},uFireB:{value:new THREE.Vector4(0,0,0,0)},uFireC:{value:new THREE.Color(0,0,0)}}); }

/* --- smoke and steam --- */
/* A cloud of round puffs that face the eye, each shaded as a ball with hills on it. Two meshes: what lies behind the flame is drawn before it, what lies before it after. */
const CLOUD_VERT=`attribute vec3 iAt; attribute vec4 iA; attribute float iWarm; uniform float uT; varying vec2 vQ; varying vec4 vA; varying vec3 vW,vC; varying float vWarm;
void main(){ vQ=position.xy; vA=iA; vWarm=iWarm; float g=iA.z*6.2831853, c=cos(g), s=sin(g); vec4 w=modelMatrix*vec4(iAt,1.); vC=w.xyz; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 p=w.xyz+(X*position.x+Y*position.y)*iA.x; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const CLOUD_FRAG=`precision highp sampler3D; uniform sampler3D uNoise; uniform vec3 uSun,uSunC,uSky,uSoil,uFireC,uTint; uniform vec4 uFireA,uFireB; uniform float uT,uGround; varying vec2 vQ; varying vec4 vA; varying vec3 vW,vC; varying float vWarm;
vec3 fire(vec4 f,vec3 n){ if(f.w<=0.) return vec3(0.); vec3 d=f.xyz-vW; float l=length(d), r=f.w; return uFireC*(.30+.70*max(dot(n,d/max(l,.1)),0.))/(1.+l*l/(r*r)); }
void main(){ float l=length(vQ); if(l>1.) discard; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]), Z=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
 vec3 b=vec3(vQ,sqrt(max(0.,1.-l*l))), q=vec3(vQ*.25,vA.z*9.+uT*.018)+vec3(vA.z*5.3,vA.z*2.7-uT*.012,0.); vec4 n0=texture(uNoise,q), n1=texture(uNoise,q*2.3+.31); float h=n0.r*.55+n0.g*.30+n1.g*.25, e=.055; float hx=texture(uNoise,q+vec3(e,0.,0.)).r*.55+texture(uNoise,q*2.3+.31+vec3(e*2.3,0.,0.)).g*.4-n0.r*.55-n1.g*.4, hy=texture(uNoise,q+vec3(0.,e,0.)).r*.55+texture(uNoise,q*2.3+.31+vec3(0.,e*2.3,0.)).g*.4-n0.r*.55-n1.g*.4;
 float edge=l+(.55-h)*.95, a=vA.y*smoothstep(1.02,.50,edge)*smoothstep(1.,.86,l); a*=smoothstep(uGround-.1,uGround+vA.x*.22+.1,vW.y)*smoothstep(.4,1.5,length(vC-cameraPosition)/vA.x); if(a<.004) discard;
 vec3 n=normalize(X*(b.x-hx*2.5)+Y*(b.y-hy*2.5)+Z*(b.z*.8+.25)); float s=dot(n,uSun)*.5+.5; vec3 c=uTint*vA.w*(uSunC*(.30+.70*s*s)*(.62+.55*h)+mix(uSoil,uSky,n.y*.5+.5)*(.55+.5*h)); c+=uTint*(fire(uFireA,n)+fire(uFireB,n))*.75+uFireC*vWarm*(.35+h*.9);
 gl_FragColor=vec4(c*a,a); }`;
function cloudMake(parent,n){
  const u={uNoise:{value:plumeNoise()},uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color(1,1,1)},uSky:{value:new THREE.Color(.4,.5,.6)},uSoil:{value:new THREE.Color(.25,.25,.25)},uTint:{value:new THREE.Color(1,1,1)},uT:{value:0},uGround:{value:-1e6},...plumeFire()};
  const half=order=>{ const q=new THREE.PlaneGeometry(2,2), g=new THREE.InstancedBufferGeometry(); g.index=q.index; g.setAttribute('position',q.attributes.position); const A=(k,w)=>{ const a=new THREE.InstancedBufferAttribute(new Float32Array(n*w),w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k,a); return a; }; const at=A('iAt',3), a=A('iA',4), warm=A('iWarm',1), m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:u,vertexShader:CLOUD_VERT,fragmentShader:CLOUD_FRAG}), o=new THREE.Mesh(g,m); o.frustumCulled=false; o.renderOrder=order; o.visible=false; o.name='plume_cloud'; parent.add(o); return {o,g,at,a,warm}; };
  return {u,n,far:half(CINE_AIR_ORDER),near:half(CINE_AIR_ORDER+4),list:[]};
}
/* L: [{x,y,z: in the parent's own frame, r, a, s: 0..1 its own number, w: how light, f: how much it glows itself}]. eye and mid in the same frame. */
function cloudDraw(C,L,eye,mid){
  const dx=eye.x, dy=eye.y, dz=eye.z, split=mid?Math.hypot(mid.x-dx,mid.y-dy,mid.z-dz):0; for(const p of L) p.d=Math.hypot(p.x-dx,p.y-dy,p.z-dz); L.sort((p,q)=>q.d-p.d); for(const [H,pick] of [[C.far,p=>p.d>=split],[C.near,p=>p.d<split]]){ let i=0; for(const p of L){ if(i>=C.n||p.a<.004||!pick(p)) continue; H.at.setXYZ(i,p.x,p.y,p.z); H.a.setXYZW(i,p.r,p.a,p.s,p.w); H.warm.setX(i,p.f||0); i++; } H.g.instanceCount=i; H.o.visible=i>0; if(i) H.at.needsUpdate=H.a.needsUpdate=H.warm.needsUpdate=true; }
}
const cloudHide=C=>{ if(C) C.far.o.visible=C.near.o.visible=false; };
/* --- the cloud at the pad, and the trail: one mass each, with lumps cut into it --- */
/* Lumps as on a cauliflower, 0 to 1, of the size 1/5 and smaller. */
const LUMP_GLSL=`float lumps(vec3 q){ float w=texture(uNoise,q*.37+.13).b, a=texture(uNoise,q).b, b=texture(uNoise,q*2.57+.31).b; return w*.46+a*.34+b*.20; }`;
const SMOKE_FIRE=`vec3 fire(vec4 f,vec3 p){ if(f.w<=0.) return vec3(0.); vec3 d=f.xyz-p; return uFireC/(1.+dot(d,d)/(f.w*f.w)); }`;
const SMOKE_U=()=>({uNoise:{value:plumeNoise()},uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color(1,1,1)},uSky:{value:new THREE.Color(.4,.5,.6)},uSoil:{value:new THREE.Color(.25,.25,.25)},uTint:{value:new THREE.Color(1,1,1)},uT:{value:0},uSteps:{value:64},...plumeFire()});
const SMOKE_MIX=()=>({transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
/* The pad's cloud. The puffs of plumeCloudStep() say where there is smoke; they are poured into a grid (bankFill), the light of the Sun is let down through it, and the picture steps through that. Drawn twice: what lies beyond the flame before it, what lies nearer after it. It hides what stands behind its surface and is hidden by what stands before it (gl_FragDepth). */
const BANK=[44,32,44];
const BANK_FRAG=`precision highp sampler3D; uniform sampler3D uNoise,uGrid; uniform vec3 uLo,uHi,uSun,uSunC,uSky,uSoil,uFireC,uTint; uniform vec4 uFireA,uFireB; uniform vec2 uCut; uniform float uT,uSteps,uSize,uSeen; uniform mat4 uView; varying vec3 vP,vO; ${LUMP_GLSL} ${SMOKE_FIRE}
void main(){ vec3 d=normalize(vP-vO), i=1./(d+step(abs(d),vec3(1e-5))*1e-5), a=(uLo-vO)*i, b=(uHi-vO)*i, lo=min(a,b), hi=max(a,b); float t0=max(max(lo.x,lo.y),max(lo.z,uCut.x)), t1=min(min(hi.x,uCut.y),min(hi.y,hi.z)); if(t1<=t0) discard; vec3 span=uHi-uLo; float big=min(span.x/${BANK[0]}.,span.y/${BANK[1]}.)*.9, fine=uSize*1.5*(96./uSteps), t=t0+big*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), T=1., hit=0.; vec3 col=vec3(0.);
 for(int n=0;n<160;n++){ if(float(n)>=uSteps||t>t1||T<.03) break; vec3 p=vO+d*t; vec4 g=texture(uGrid,(p-uLo)/span); if(g.r<.03){ t+=big; continue; }
  float far_=1.+t*.0012, dt=fine*far_; t+=dt; vec3 q=vec3(p.x,p.y-uT*3.2,p.z-uT*1.6)/(uSize*74.); float h=lumps(q), m=g.r*1.42-(1.-h)*1.10, den=smoothstep(.08,.26,m)*smoothstep(.2,1.6,p.y-uLo.y)*smoothstep(6.,46.,t); if(den<.01) continue;
  float hs=lumps(q+uSun*.07), sun=g.g*clamp(.60+(h-hs)*3.4,.06,1.2), up=clamp(.30+.70*smoothstep(.1,.6,m),0.,1.), open_=mix(1.05,.46,clamp(m*1.3,0.,1.)); /* between the lumps it is dark */ float crease=mix(.40,1.08,smoothstep(.34,.72,h));
  vec3 c=uTint*(uSunC*sun*1.42+mix(uSoil,uSky,.35+.65*g.g)*.74*open_)*crease+uTint*(fire(uFireA,p)+fire(uFireB,p))*vec3(.24,.15,.075)*crease+uFireC*g.b*vec3(1.,.66,.36)*(.08+h*.26);
  c=1.-exp(-c*1.62); float e=exp(-den*dt*.34/uSize), T0=T; col+=T*(1.-e)*c; T*=e; hit+=T0*(1.-e)*t; }
 float A=(1.-T)*uSeen; if(A<.004) discard; hit/=max(1.-T,1e-3); vec4 w=projectionMatrix*viewMatrix*modelM*vec4(vO+d*hit,1.); gl_FragDepth=clamp(w.z/w.w*.5+.5,0.,1.); gl_FragColor=vec4(col*uSeen,A); }`.replace('uniform mat4 uView;','uniform mat4 projectionMatrix,modelM;');
function bankMake(parent){
  const n=BANK[0]*BANK[1]*BANK[2], D=new Uint8Array(n*4), tex=new THREE.Data3DTexture(D,...BANK); tex.format=THREE.RGBAFormat; tex.minFilter=tex.magFilter=THREE.LinearFilter; tex.unpackAlignment=1; tex.needsUpdate=true;
  const u=SMOKE_U(); Object.assign(u,{uGrid:{value:tex},uLo:{value:new THREE.Vector3(-1,-1,-1)},uHi:{value:new THREE.Vector3(1,1,1)},uSize:{value:1},uSeen:{value:1},modelM:{value:new THREE.Matrix4()}}); const g=new THREE.BoxGeometry(1,1,1); g.translate(.5,.5,.5);
  const half=order=>{ const o=new THREE.Mesh(g,new THREE.ShaderMaterial({...SMOKE_MIX(),side:THREE.BackSide,uniforms:{...u,uCut:{value:new THREE.Vector2(0,1e9)}},vertexShader:'uniform vec3 uLo,uHi; varying vec3 vP,vO; void main(){ vec3 p=mix(uLo,uHi,position); vP=p; vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',fragmentShader:BANK_FRAG})); o.frustumCulled=false; o.renderOrder=order; o.visible=false; o.name='plume_bank'; parent.add(o); return o; };
  return {u,tex,D,sum:new Float32Array(n),hot:new Float32Array(n),sun:new Float32Array(n),far:half(CINE_AIR_ORDER),near:half(CINE_AIR_ORDER+4),turn:0};
}
/* Puffs into the grid, and the light down through it. L: as plumeCloudStep() keeps them; S: toward the Sun; low: the ground. */
function bankFill(B,L,S,low){
  const [X,Y,Z]=BANK, lo=B.u.uLo.value, hi=B.u.uHi.value, sum=B.sum, hot=B.hot, sun=B.sun, D=B.D; let a=1e9,b=-1e9,c=low+20,e=1e9,f=-1e9; for(const p of L){ a=Math.min(a,p.x-p.r); b=Math.max(b,p.x+p.r); c=Math.max(c,p.y+p.r); e=Math.min(e,p.z-p.r); f=Math.max(f,p.z+p.r); } const k=B.fresh?.25:1, go=(o,key,v,out)=>{ o[key]=out?v:o[key]+(v-o[key])*k; }; /* it grows at once and shrinks slowly, or the lumps would swim */ go(lo,'x',a,a<lo.x||!B.fresh); go(hi,'x',b,b>hi.x||!B.fresh); go(hi,'y',c,c>hi.y||!B.fresh); go(lo,'z',e,e<lo.z||!B.fresh); go(hi,'z',f,f>hi.z||!B.fresh); lo.y=low; B.fresh=true;
  const sx=(hi.x-lo.x)/X, sy=(hi.y-lo.y)/Y, sz=(hi.z-lo.z)/Z; sum.fill(0); hot.fill(0);
  for(const p of L){ if(p.a<.01) continue; const r=p.r, x=(p.x-lo.x)/sx-.5, y=(p.y-lo.y)/sy-.5, z=(p.z-lo.z)/sz-.5, rx=Math.max(1.3,r/sx), ry=Math.max(1.3,r/sy), rz=Math.max(1.3,r/sz), x0=Math.max(0,Math.ceil(x-rx)), x1=Math.min(X-1,Math.floor(x+rx)), y0=Math.max(0,Math.ceil(y-ry)), y1=Math.min(Y-1,Math.floor(y+ry)), z0=Math.max(0,Math.ceil(z-rz)), z1=Math.min(Z-1,Math.floor(z+rz)); for(let k_=z0;k_<=z1;k_++){ const w=(k_-z)/rz, ww=1-w*w; for(let j=y0;j<=y1;j++){ const v=(j-y)/ry, vv=ww-v*v; if(vv<=0) continue; let o=x0+X*(j+Y*k_); for(let i=x0;i<=x1;i++,o++){ const q=(i-x)/rx, m=vv-q*q; if(m>0){ const s=m*p.a*1.05; sum[o]+=s; if(p.f>.01) hot[o]+=s*p.f; } } } } }
  /* light: what a cell gets is what its neighbours toward the Sun let through */
  const ax=Math.abs(S.x)/sx, ay=Math.abs(S.y)/sy, az=Math.abs(S.z)/sz, all=ax+ay+az||1, dx=S.x>=0?1:-1, dy=S.y>=0?1:-1, dz=S.z>=0?1:-1, path=1/all, big=Math.max(1,(hi.y-low)/40); let o;
  for(let kk=0;kk<Z;kk++){ const z=dz>0?Z-1-kk:kk; for(let jj=0;jj<Y;jj++){ const y=dy>0?Y-1-jj:jj; for(let ii=0;ii<X;ii++){ const x=dx>0?X-1-ii:ii; o=x+X*(y+Y*z); const A=x+dx>=0&&x+dx<X?sun[o+dx]:1, C=y+dy>=0&&y+dy<Y?sun[o+dy*X]:1, E=z+dz>=0&&z+dz<Z?sun[o+dz*X*Y]:1, s=sum[o], d=1-Math.exp(-s*1.1); sun[o]=(A*ax+C*ay+E*az)/all*Math.exp(-d*path*.115/big*1.0); D[o*4]=d*255; D[o*4+1]=sun[o]*255; D[o*4+2]=s>.001?Math.min(1,hot[o]/s)*255:0; } } }
  B.tex.needsUpdate=true;
}
/* eye and mid in the frame of its parent: where it is cut in two. */
function bankDraw(B,L,eye,mid,o){
  const on=L.length>0&&o.seen>.01; B.far.visible=B.near.visible=on; if(!on){ B.fresh=false; return; } if(!(B.turn++%2)||!B.fresh) bankFill(B,L,B.u.uSun.value,o.low); const cut=mid?Math.hypot(mid.x-eye.x,mid.y-eye.y,mid.z-eye.z):0; B.near.visible=!!mid; B.far.material.uniforms.uCut.value.set(cut,1e9); B.near.material.uniforms.uCut.value.set(0,cut); B.u.uSize.value=o.size; B.u.uSeen.value=o.seen; B.u.uSteps.value=smokeSteps(); B.far.updateWorldMatrix(true,false); B.u.modelM.value.copy(B.far.matrixWorld);
}
const smokeSteps=()=>({medium:64,high:96,ultra:140})[cape3dGraphicsTier(gfxQualityPref()).tier]||48;
/* The trail: a solid column along the path flown, cut into short closed pieces by planes across it. Each piece steps only through what lies between its own two planes, so together they fill the column once, from whichever side it is seen; the farthest is drawn first. */
const TUBE_RINGS=170;
const TUBE_FRAG=`precision highp sampler3D; uniform sampler3D uNoise; uniform vec3 uSun,uSunC,uSky,uSoil,uFireC,uTint; uniform vec4 uFireA,uFireB; uniform float uT,uSteps; centroid varying vec3 vP; varying vec3 vO; flat varying vec3 vC,vE,vM,vN; flat varying vec4 vR; ${LUMP_GLSL} ${SMOKE_FIRE}
float lump2(vec3 p,float l,float f){ float s=exp2(l); return mix(lumps(p/s),lumps(p/(s*2.)),f); }
void main(){ vec3 d=normalize(vP-vO), A=normalize(vE-vC); float big=max(vR.x,vR.y)*1.45, t0=0., t1=1e9;
 /* between the planes: n points forward along the piece */ { float h=dot(vC-vO,vM), k=dot(d,vM); if(abs(k)<1e-5){ if(h>0.) discard; } else if(k>0.) t0=max(t0,h/k); else t1=min(t1,h/k); h=dot(vE-vO,vN); k=dot(d,vN); if(abs(k)<1e-5){ if(h<0.) discard; } else if(k>0.) t1=min(t1,h/k); else t0=max(t0,h/k); }
 /* and inside the round of it */ { vec3 o=vO-vC, m=o-A*dot(o,A), n=d-A*dot(d,A); float a=dot(n,n), b=dot(m,n), c=dot(m,m)-big*big; if(a<1e-6){ if(c>0.) discard; } else { float q=b*b-a*c; if(q<=0.) discard; q=sqrt(q); t0=max(t0,(-b-q)/a); t1=min(t1,(-b+q)/a); } }
 if(t1<=t0) discard; float N=clamp(ceil((t1-t0)/(big*6.2/uSteps)),1.,48.), dt=(t1-t0)/N, t=t0+dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), T=1.; vec3 col=vec3(0.), up=uSun-A*dot(uSun,A);
 for(int i=0;i<48;i++){ if(float(i)>=N||T<.03) break; vec3 p=vO+d*t; t+=dt; float a=max(0.,dot(p-vC,vM)), b=max(0.,dot(vE-p,vN)), w=a/max(a+b,1e-4), R=mix(vR.x,vR.y,w), thick=mix(vR.z,vR.w,w); vec3 v=p-mix(vC,vE,w); v=(v-A*dot(v,A))/R; float g=1.46-length(v); if(g<=0.||thick<.005) continue;
  float lv=log2(R*6.), l=floor(lv), f=lv-l, h=lump2(p,l,f), k=g-(1.-smoothstep(.34,.86,h))*1.12, den=smoothstep(.10,.30,k); if(den<.01) continue;
  float hs=lump2(p+uSun*R*.24,l,f), sun=smoothstep(-.95,.75,dot(v,up))*clamp(.72+(h-hs)*3.0,.12,1.15), crease=mix(.60,1.06,smoothstep(.34,.66,h)); vec3 c=uTint*(uSunC*sun*1.62+mix(uSoil,uSky,.5+.5*clamp(v.y,-1.,1.))*.80)*crease+uTint*fire(uFireA,p)*vec3(.35,.24,.14)*crease; c=1.-exp(-c*c*.9-c*1.05);
  float e=exp(-den*dt*thick*4.2/R); col+=T*(1.-e)*c; T*=e; }
 if(T>.996) discard; gl_FragColor=vec4(col,1.-T); }`;
const TUBE_VERT=`attribute vec3 iC,iE,iM,iN; attribute vec4 iR; centroid varying vec3 vP; varying vec3 vO; flat varying vec3 vC,vE,vM,vN; flat varying vec4 vR;
void main(){ vC=iC; vE=iE; vM=iM; vN=iN; vR=iR; vec3 A=normalize(iE-iC), U=normalize(abs(A.y)<.9?cross(A,vec3(0.,1.,0.)):cross(A,vec3(1.,0.,0.))), W=cross(A,U); float R=max(iR.x,iR.y)*1.53, over=R*.12; vP=mix(iC,iE,position.y+.5)+A*over*sign(position.y)+(U*position.x+W*position.z)*R; vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }`;
function tubeMake(parent){
  const q=new THREE.CylinderGeometry(1,1,1,14,1,false), g=new THREE.InstancedBufferGeometry(), at={}; g.index=q.index; g.setAttribute('position',q.attributes.position); for(const [k,w] of [['iC',3],['iE',3],['iM',3],['iN',3],['iR',4]]){ const a=new THREE.InstancedBufferAttribute(new Float32Array(TUBE_RINGS*w),w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k,a); at[k]=a; }
  const u=SMOKE_U(), o=new THREE.Mesh(g,new THREE.ShaderMaterial({...SMOKE_MIX(),uniforms:u,vertexShader:TUBE_VERT,fragmentShader:TUBE_FRAG})); o.frustumCulled=false; o.renderOrder=CINE_AIR_ORDER; o.visible=false; o.name='plume_trail'; parent.add(o); return {u,o,g,at};
}
/* L: rings from the flame backward: [{x,y,z, r, a: how thick, 0..1}]. The pieces between them, each before the ones that stand before it: {c, e: its two middles, m, n: across it there, r} */
function tubePieces(L,eye){
  const n=Math.min(L.length,TUBE_RINGS), W=[], out=[]; for(let i=0;i<n;i++){ const a=L[Math.max(0,i-1)], b=L[Math.min(n-1,i+1)], x=b.x-a.x, y=b.y-a.y, z=b.z-a.z, l=Math.hypot(x,y,z)||1; W.push([x/l,y/l,z/l]); }
  for(let i=0;i<n-1;i++){ const p=L[i], q=L[i+1]; out.push({c:[p.x,p.y,p.z],e:[q.x,q.y,q.z],m:W[i],n:W[i+1],r:[p.r,q.r,p.a,q.a]}); }
  /* of two neighbours the one on the eye's side of their cut is the nearer: distances cannot tell when the eye is level with it */ let k=0; while(k<n&&(eye.x-L[k].x)*W[k][0]+(eye.y-L[k].y)*W[k][1]+(eye.z-L[k].z)*W[k][2]>0) k++; return out.slice(0,Math.max(0,k-1)).concat(out.slice(Math.max(0,k-1)).reverse());
}
function tubeDraw(B,L,eye){
  B.o.visible=L.length>2; if(!B.o.visible) return; const P=tubePieces(L,eye), A=B.at; P.forEach((p,i)=>{ A.iC.setXYZ(i,...p.c); A.iE.setXYZ(i,...p.e); A.iM.setXYZ(i,...p.m); A.iN.setXYZ(i,...p.n); A.iR.setXYZW(i,...p.r); }); for(const k in A) A[k].needsUpdate=true; B.g.instanceCount=P.length;
}
/* One step of the cloud at the pad. E: what feeds it: {k: how much fire there is, size, mouth: {x,y,z,w}, foot: {x,y,z}, high: of the nozzle over the deck, reach: how far down the flame still pushes, smoke, wet}. No random numbers that a flight could feel: it has a row of its own. */
const CLOUD_MOST=560;
function plumeCloudStep(W,E,dt){
  const L=W.list, k=E.k, rnd=()=>hangarNoise(W.seed=(W.seed+1)%1e5), z=E.size; for(const p of L){ p.age+=dt; const drag=Math.exp(-dt*p.drag); p.vx=p.vx*drag+W.wind*(1-drag); p.vz*=drag; p.vy=p.vy*Math.exp(-dt*.5)+p.lift*dt; p.x+=p.vx*dt; p.y=Math.max(p.low+p.r*.34,p.y+p.vy*dt); p.z+=p.vz*dt; p.r=p.r0+p.grow*(1-Math.exp(-p.age*.30)); const f=p.age/p.life; p.a=p.a0*Math.min(1,p.age*5)*Math.min(1,Math.pow(Math.max(0,1-f),.9)*1.5); p.f=p.hot*Math.exp(-p.age*2.1); } for(let i=L.length-1;i>=0;i--) if(L[i].age>=L[i].life) L.splice(i,1);
  const put=(x,y,zz,vx,vy,vz,o)=>{ if(L.length>=CLOUD_MOST) return; L.push(Object.assign({x,y,z:zz,vx,vy,vz,r0:5*z,r:5*z,grow:26*z,drag:.55,lift:1.5,life:13,age:0,a0:.62,a:0,low:.2,hot:0,s:rnd(),w:.92,f:0},o)); };
  W.due=(W.due||0)+dt; const every=.07; while(W.due>every){ W.due-=every; if(k<.03) continue; const low=E.high<E.deep*1.2, push=Math.max(0,1-E.high/E.reach); /* out of the trench, as long as the flame still goes into the hole */
    if(E.mouth&&push>.05){ const into=low?1:push*.55; for(let i=0;i<2;i++) if(rnd()<into) put(E.mouth.x+(rnd()-.5)*E.mouth.w,E.mouth.y+rnd()*5*z,E.mouth.z-(rnd()<.45?34:12)*z+rnd()*16*z,(rnd()-.5)*46*z,(1+rnd()*9)*z,(40+rnd()*74)*z*(.45+.55*k),{drag:.24+rnd()*.5,r0:(5.5+rnd()*3)*z,grow:(20+rnd()*24)*z,lift:1.4+rnd()*rnd()*6,a0:(.90+.10*E.smoke)*(.4+.6*k),hot:E.hot*(.5+rnd()),w:.84+rnd()*.14,life:26+rnd()*15}); }
    /* what escapes round the table, and steam from the water */
    if(low?rnd()<.8:rnd()<push*1.4){ const a=rnd()*6.2831853, c=Math.cos(a), s=Math.sin(a), v=low?(16+rnd()*18):(30+rnd()*26)*push, r=low?7+rnd()*5:5+rnd()*9; put(E.foot.x+c*r*z,E.foot.y+1.5*z,E.foot.z+s*r*z,c*v*z,(1+rnd()*3)*z,s*v*z,{r0:(3.4+rnd()*2)*z,grow:(low?8+rnd()*9:13+rnd()*13)*z,lift:low?.5+rnd()*1.3:1.2+rnd()*3.4,a0:(low?.50+.30*E.wet:.85)*(.5+.5*k),low:E.foot.y-.5,w:.95+rnd()*.07,life:8+rnd()*6,hot:low?0:E.hot*.5*push}); } }
}
/* Fire running along the trench, and out of it. A box in the frame of the pad: metres there, times its scale. */
const TRENCH={x:-28,w:11.7,z0:4,z1:150,top:46,mouth:80};
const TRENCH_FRAG=`precision highp sampler3D; uniform sampler3D uNoise; uniform vec3 uLo,uHi,uHot,uCore,uOut; uniform vec4 uA; uniform float uSteps; varying vec3 vP,vO;
void main(){ vec3 d=normalize(vP-vO), i=1./(d+step(abs(d),vec3(1e-5))*1e-5), a=(uLo-vO)*i, b=(uHi-vO)*i, lo=min(a,b), hi=max(a,b); float t0=max(max(lo.x,lo.y),max(lo.z,0.)), t1=min(hi.x,min(hi.y,hi.z)); if(t1<=t0) discard; float N=uSteps, dt=(t1-t0)/N, t=t0+dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), T=1.; vec3 col=vec3(0.);
 for(int n=0;n<64;n++){ if(float(n)>=N||T<.02) break; vec3 p=vO+d*t; t+=dt; float Z=p.z-${TRENCH.z0.toFixed(1)}, out_=max(0.,p.z-${(TRENCH.mouth-12).toFixed(1)}), n1=texture(uNoise,vec3(p.x,p.y-uA.w*5.,p.z-uA.w*62.)*.021).r, n2=texture(uNoise,vec3(p.x,p.y-uA.w*9.,p.z-uA.w*78.)*.061+.4).g;
  float bed=.4+9.2*pow(clamp(1.-(p.z+9.)/29.,0.,1.),2.1), h=2.6+Z*.035+out_*.16, y=(p.y-bed-h*.25)/h, w=${TRENCH.w.toFixed(1)}+out_*.22, x=max(0.,abs(p.x-(${TRENCH.x.toFixed(1)}))-w*.80)/(w*.30);
  float f=Z/uA.x, r=max(y,0.)*max(y,0.)+max(-y,0.)*2.+x*x+(n1-.5)*1.5+(n2-.5)*.8, den=smoothstep(.16,.5,exp(-r*1.2))*pow(clamp(1.-f,0.,1.),.9); if(out_<=0.&&abs(p.x-(${TRENCH.x.toFixed(1)}))>${(TRENCH.w+.1).toFixed(1)}) den=0.; if(den<=0.) continue;
  float heat=clamp(den*(1.12-f*.95)+(n2-.5)*.35,0.,1.); vec3 c=mix(uOut,uCore,smoothstep(.15,.55,heat)); c=mix(c,uHot,smoothstep(.55,.95,heat)); float k=uA.y*den, e=exp(-k*dt); col+=T*c*(uA.y*1.15+uA.z)*den*(.5+heat)*(k>1e-4?(1.-e)/k:dt); T*=e; }
 col=1.-exp(-col*1.25); gl_FragColor=vec4(col,1.-T); }`;
function trenchMake(pad){
  const s=pad.userData.padScale||1, lo=new THREE.Vector3(TRENCH.x-TRENCH.w-16,.4,TRENCH.z0), hi=new THREE.Vector3(TRENCH.x+TRENCH.w+16,TRENCH.top,TRENCH.z1), g=new THREE.BoxGeometry(hi.x-lo.x,hi.y-lo.y,hi.z-lo.z); g.translate((lo.x+hi.x)/2,(lo.y+hi.y)/2,(lo.z+hi.z)/2); const c=()=>({value:new THREE.Color()});
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{uNoise:{value:plumeNoise()},uLo:{value:lo},uHi:{value:hi},uHot:c(),uCore:c(),uOut:c(),uA:{value:new THREE.Vector4()},uSteps:{value:28}},vertexShader:'varying vec3 vP,vO; void main(){ vP=position; vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:TRENCH_FRAG})); o.scale.setScalar(s); o.name='plume_trench'; o.renderOrder=CINE_AIR_ORDER+1; o.frustumCulled=false; o.visible=false; pad.add(o); const at=new THREE.Vector3(); o.onBeforeRender=(r,sc,cam)=>{ at.setFromMatrixPosition(cam.matrixWorld); o.worldToLocal(at); const in_=at.x>lo.x&&at.x<hi.x&&at.y>lo.y&&at.y<hi.y&&at.z>lo.z&&at.z<hi.z, side=in_?THREE.BackSide:THREE.FrontSide; if(o.material.side!==side){ o.material.side=side; o.material.depthTest=!in_; } }; return o;
}

/* --- the launch --- */
/* How much fire a stage and its strap-ons make: the radius of one nozzle as wide as all of them, units of the site. */
function plumeForce(rocket,J){ const u=rocket.userData, B=u.boosterGroup&&u.boosterGroup.parent===rocket?u.boosterGroup.children:[]; let a=J?J.r*J.r*((J.R>0?J.n:0)+(J.mid?1:0)):0; for(const b of B) if(b.userData.nozzle) a+=Math.pow(b.userData.nozzle.r*VEHICLE_SCALE,2); return Math.sqrt(a); }
/* In place of the older sprites, each frame of a launch. */
function plumeLaunch(root,rocket,fx,q,level,clock,gfx){
  const on=!!(fx.jet&&gfx.shaderPlume), J=plumeJets(rocket), W=root.userData.plumeWorks; if(!on||!J){ if(fx.jet) fx.jet.visible=false; fx.envelope.visible=fx.flare.visible=fx.shock.visible=fx.smoke.visible=true; if(W) plumeQuiet(root); return false; }
  fx.envelope.visible=fx.flare.visible=fx.shock.visible=fx.smoke.visible=false; if(fx.shaderPlume) fx.shaderPlume.group.visible=false; if(root.userData.groundSmoke) root.userData.groundSmoke.group.visible=false; const fam=enginePlumeFamily(cape3dLiveEngine(rocket.userData.stageGroups,rocket),false), pad=root.getObjectByName('cape3d_pad'), kit=!!(pad&&pad.userData.padScale), s=kit?pad.userData.padScale:1, deck=kit?pad.userData.padDeck:CAPE3D_PAD_DECK_Y, over=q.altitude+CAPE3D_NOZZLE_CLEARANCE, deep=kit?deck*.9:0, inHole=kit&&over<deep*1.15;
  const floor=q.phase==='pad'||over<1200?inHole?over+deck*.48:over:0; plumeSet(fx.jet,{fam,vac:q.vacuum,k:q.failed?0:level,r:J.r,jets:J,floor,t:clock,look:1+(q.relight||0)*.8,hole:inHole,wide:over<90?34*s:0});
  plumeGround(root,rocket,fx,q,level,clock,{fam,J,pad:kit?pad:null,s,deck,over,deep,inHole}); return true;
}
/* What it leaves behind in the air: rings along the path flown, from the end of the flame back to the pad. They drift and bend with the wind, more the older they are. */
function plumeTrail(root,trail,q,gfx,base,o){
  const W=root.userData.plumeWorks; if(!W||!trail) return; if(!gfx.shaderPlume){ W.T.o.visible=false; return; } const show=trail.group.visible; trail.group.visible=false; const L=W.rings, plan=q.trajectory, arc=show&&plan&&cape3dTrajectoryArc(plan); L.length=0; if(!arc||W.thick<.05){ W.T.o.visible=false; return; }
  const P=plan.points, R=W.girth, head=Math.min(q.t||0,plan.burnoutTime,trail.failT==null?Infinity:trail.failT), soft=(v,n)=>{ const i=Math.floor(v), f=v-i, g=f*f*(3-2*f); return hangarNoise(i+n)*(1-g)+hangarNoise(i+1+n)*g-.5; }; let i=P.length-1; while(i>0&&P[i].t>head) i--; let s=i<P.length-1?arc[i]+(arc[i+1]-arc[i])*(head-P[i].t)/Math.max(1e-6,P[i+1].t-P[i].t):arc[i], n=0; s-=W.tail; const from=s, young=clampA(s/(R*16)-.5,0,1); /* none while it still stands over the pad */
  while(n<TUBE_RINGS&&s>0){ while(i>0&&arc[i]>s) i--; const a=P[i], b=P[Math.min(P.length-1,i+1)], d=arc[Math.min(P.length-1,i+1)]-arc[i], f=d>1e-6?(s-arc[i])/d:0, t=a.t+(b.t-a.t)*f, km=a.altitudeKm+(b.altitudeKm-a.altitudeKm)*f, x=(a.xKm+(b.xKm-a.xKm)*f)*1000, v=b.t>a.t?d/(b.t-a.t):50, age=Math.max(0,(q.t||0)-t); if(age>110||km>42) break; const r=(R*1.6+R*2.9*(1-Math.exp(-age*.45))+age*(1.9+v*.011))*(1+.30*soft(s/(R*6),300))*(1+.9*Math.min(1,km/25)), sway=Math.min(1,age/14)*r*1.1;
    L.push({x:base.x+x-age*1.2+soft(s/(R*17),700)*sway,y:base.y+km*1000,z:base.z-age*.5+soft(s/(R*17),900)*sway,r:r*Math.sqrt(Math.min(1,(n+.5)/7)),a:clampA(W.thick*o.visibility*Math.pow(Math.exp(-km/7.5),.45)*Math.exp(-age/46)*Math.min(1,n/7)*young,0,1)}); n++; s-=Math.max(r*.55,(from)/TUBE_RINGS*.9); }
  W.T.o.visible=L.length>2; W.T.u.uSteps.value=smokeSteps();
}
/* Once the camera of this frame stands: the pieces of the trail in their order from there. */
function plumeFace(root){ const W=root.userData.plumeWorks; if(W&&W.T.o.visible) tubeDraw(W.T,W.rings,root.worldToLocal(cape3d.camera.position.clone())); }
function plumeQuiet(root){ const W=root.userData.plumeWorks; if(!W) return; W.list.length=0; W.C.far.visible=W.C.near.visible=false; W.C.fresh=false; W.T.o.visible=false; if(W.trench) W.trench.visible=false; if(_plumeFire){ _plumeFire.uFireA.value.w=_plumeFire.uFireB.value.w=0; } }
/* The pad's share of it: cloud, fire in the trench, light. */
function plumeGround(root,rocket,fx,q,level,clock,o){
  let W=root.userData.plumeWorks; if(!W){ W=root.userData.plumeWorks={list:[],seed:37,due:0,wind:3,rings:[],C:bankMake(root),T:tubeMake(root),trench:null,last:clock}; } if(o.pad&&(!W.trench||W.trench.parent!==o.pad)) W.trench=trenchMake(o.pad);
  const P=PLUMES[o.fam], B=rocket.userData.boosterGroup, solid=!!(rocket.userData.boosterSolid&&B&&B.parent===rocket&&B.children.length), smoke=Math.max(P.smoke,solid?1:0), R=plumeForce(rocket,o.J), base=root.userData.launchBase, k=q.failed?0:level, size=clampA(R/8.5,.3,1.25)*o.s, reach=plumeShape(o.fam,0,1,{R:o.J.R/o.J.r,n:o.J.n,mid:o.J.mid},0).len*o.J.r*.9;
  let dt=clampA(clock-W.last,0,.8); W.last=clock; if(q.phase==='pad'&&k<.02) W.list.length=0; if(reducedMotion()){ dt=0; if(k>.1&&!W.list.length){ for(let i=0;i<90;i++) plumeCloudStep(W,plumeFeed(W,o,base,k,size,reach,smoke,P),.08); } }
  W.feed=()=>plumeFeed(W,o,base,k,size,reach,smoke,P); if(dt>0) for(let i=0,n=Math.ceil(dt/.1);i<n;i++) plumeCloudStep(W,W.feed(),dt/n);
  const c=cape3d, cam=c.camera, eye=root.worldToLocal(cam.position.clone()), mid=rocket.position, night=!!root.userData.flightNight, sun=c.sun, seen=root.userData.launchVisual?root.userData.launchVisual.capeOpacity:1; plumeLight(W.C.u,c,night,clock); plumeLight(W.T.u,c,night,clock); W.C.u.uTint.value.setRGB(1,.965,.925); W.T.u.uTint.value.setRGB(1,.955,.90); bankDraw(W.C,W.list,eye,o.over<400?mid:null,{low:o.pad?o.pad.position.y:base.y-CAPE3D_NOZZLE_CLEARANCE,size:Math.max(.45,size),seen});
  W.thick=smoke>.5?1.5:smoke*2.3; W.girth=R; W.tail=reach*(solid?.42:.84);
  /* fire in the trench */
  const F=plumeFire(), hot=(solid?1:{kerolox:1,hypergolic:.45,methalox:.5,hydrolox:.22}[o.fam]||.5), down=o.inHole?1:Math.max(0,1-(o.over-o.deep)/(reach*.45)), fireK=k*down*hot; if(W.trench){ const u=W.trench.material.uniforms; W.trench.visible=fireK>.03; if(W.trench.visible){ const Q=solid?PLUMES.solid:P; u.uHot.value.setHex(Q.hot,THREE.LinearSRGBColorSpace); u.uCore.value.setHex(Q.core,THREE.LinearSRGBColorSpace); u.uOut.value.setHex(Q.out,THREE.LinearSRGBColorSpace); u.uA.value.set((36+56*Math.min(1.1,size/o.s))*(.3+.7*fireK),Math.max(.008,Q.soot*.24),Math.max(Q.glow*.038,.016)*(.4+.6*k),reducedMotion()?3:clock%4096); u.uSteps.value=plumeSteps(); } }
  const flick=reducedMotion()?1:1+.06*Math.sin(clock*31)+.05*Math.sin(clock*47.3), C=solid?PLUMES.solid:P, g=(night?2.3:.85)*flick*k*Math.min(1.3,.45+size/o.s*.7)*(.35+.65*hot); F.uFireC.value.setHex(C.core,THREE.LinearSRGBColorSpace).multiplyScalar(g); const far=o.over<900?34*o.s+R*2.2:0; F.uFireA.value.set(rocket.position.x,rocket.position.y-Math.min(o.J.r*6,Math.max(1,o.over*.5)),rocket.position.z,k>.02?far:0); if(o.pad) F.uFireB.value.set(o.pad.position.x+TRENCH.x*o.s,o.pad.position.y+7*o.s,o.pad.position.z+44*o.s,fireK>.03?30*o.s*Math.sqrt(fireK):0); else F.uFireB.value.w=0;
}
function plumeFeed(W,o,base,k,size,reach,smoke,P){ const p=o.pad; return {k,size,high:o.over,deep:o.deep||8,reach,smoke,wet:p?1:0,hot:P.soot>.1?.55:.12,mouth:p?{x:p.position.x+TRENCH.x*o.s,y:p.position.y+1.5,z:p.position.z+TRENCH.mouth*o.s,w:20*o.s}:null,foot:{x:base.x,y:p?p.position.y+o.deck:base.y-CAPE3D_NOZZLE_CLEARANCE,z:base.z}}; }
/* The day's light on smoke. */
function plumeLight(u,c,night,clock){ u.uSun.value.copy(c.sun.position).sub(c.sun.target?c.sun.target.position:u.uSun.value.set(0,0,0)).normalize(); const k=night?.36:clampA(c.sun.intensity/2.2,.35,1.05); u.uSunC.value.setRGB(1,.965,.91).multiplyScalar(k*.92); u.uSky.value.setRGB(.60,.70,.80).multiplyScalar(night?.30:.22+.34*k); u.uSoil.value.setRGB(.42,.40,.36).multiplyScalar(night?.20:.12+.26*k); u.uT.value=reducedMotion()?0:clock%4096; }
/* A strap-on's own flame: f is what cape3dBoosterFlames() keeps for it, r the radius of its nozzle there. False: the older one is to be used. */
function plumeStrap(f,o){ if(f.jet===undefined){ try{ f.jet=plumeMake(); f.group.add(f.jet); }catch(e){ f.jet=null; } } const on=!!(f.jet&&o.gfx.shaderPlume); f.envelope.visible=!on; if(!on){ if(f.jet) f.jet.visible=false; return false; } if(f.shader) f.shader.group.visible=false; plumeSet(f.jet,o); return true; }

/* --- in space, and over the ground of other worlds --- */
/* Which propellant the engines of ship.js burn. */
const SHIP_FLAMES={storable:'hypergolic',cold:'hydrolox',warm:'kerolox',reactor:'hydrolox',ion:'electric',torch:'fusion',solid:'solid'};
/* The flame of a craft in the orbit screen and on the world map. hull: its mesh, which says how wide its nozzle is and what it burns. o: {k, vac, floor: m, t, fam, r} */
function flameSet(F,hull,o){ const u=hull&&hull.userData||{}, fam=o.fam||SHIP_FLAMES[u.burns]||'hypergolic', vac=o.vac==null?1:o.vac; plumeSet(F.userData.jet,{fam,vac,k:o.k,r:o.r||u.flame||.62,floor:o.floor||0,t:o.t,look:1+(fam==='electric'||fam==='fusion'?.6:2.4)*vac}); /* stronger than it would be in space, or there would be nothing to see */ }
/* How thin the air is for a flame at a height over the ground of a world: 0 as at sea level or thicker, 1 none. */
function flameAir(b,high){ if(b==='earth'||!GROUND[b]) return 1; const p=groundBar(b,high); return p>0?clampA(-Math.log(Math.min(1,p))/11.3,0,1):1; }
/* The same for a lander, from what it is doing. */
function flameOfLander(x,pose,t){ const L=x.lander, b=x.body||'moon', own=x.ground&&L&&L.k, p=ocLess(x.at(t),worldBody(b,t)), low=own?groundOver(b,p,t):ocLen(p)-WORLD_SIZE[b]*1000; return {fam:own&&L.k.ve>3400?'methalox':'hypergolic',vac:flameAir(b,Math.max(0,low)),floor:low<60?Math.max(.3,low+.5):0,r:.62}; }
/* Dust that the jet of a lander throws up where there is air to carry it. Where there is none it flies off flat, and groundDust() draws that. u: the way up, N: to the Sun, as the picture has them; tint: the ground's colour. */
function flameDust(V,x,pose,at,high,u,N,tint,t,lit){
  let W=V.duster; const b=x.body, air=groundAir(b), fire=pose&&pose.fire||0, wet=lakeDeep(b,groundUnder(b,pose?pose.q.p:ocLess(x.at(t),worldBody(b,t)),t))>LAKE_TELL; if(!air){ if(W) cloudHide(W.C); return; } if(!W){ const G=new THREE.Group(); V.near.add(G); W=V.duster={list:[],seed:71,due:0,wind:1.2,C:cloudMake(G,150),G,last:t,id:''}; } if(W.id!==x.id||t<W.last||t-W.last>20){ W.list.length=0; W.id=x.id; W.last=t; }
  const thick=clampA(Math.pow(groundBar(b,0),.25),.3,1); let dt=Math.min(6,t-W.last); W.last=t; W.G.position.copy(at); W.G.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),u); const E={k:wet||high>24?0:Math.min(1,fire*1.6+.2)*(fire>0?1:0),size:.26,high,deep:-1,reach:26,smoke:.4,wet:0,hot:0,mouth:null,foot:{x:0,y:0,z:0}}; while(dt>1e-4){ const h=Math.min(.1,dt); plumeCloudStep(W,E,h); dt-=h; } if(!W.list.length){ cloudHide(W.C); return; }
  const q=W.C.u; q.uGround.value=-1e6; q.uSun.value.copy(N); q.uSunC.value.setRGB(1,.97,.93).multiplyScalar(.55+.55*lit); q.uSky.value.setRGB(.55,.52,.48).multiplyScalar(.25+.5*lit); q.uSoil.value.setRGB(.34,.32,.30).multiplyScalar(.2+.6*lit); q.uTint.value.setRGB(...tint.map(v=>Math.min(1,v*1.18))); q.uT.value=t%4096; for(const p of W.list) p.a*=.75*thick; W.G.updateMatrixWorld(true); cloudDraw(W.C,W.list,W.G.worldToLocal(new THREE.Vector3()),null);
}
