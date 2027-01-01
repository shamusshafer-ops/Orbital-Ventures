/* ---------- OV-X7g, step 2: ice ----------
   Ground on which a foot slips. Where it lies: on the Moon and Mercury only in craters near the poles whose floor the Sun never reaches, mixed with dust; on Mars on the two caps that stay all year; on Europa, Pluto and Triton nearly everywhere. It lies in patches, some tens to hundreds of metres across.
   How slippery: not like a rink. Ice far below freezing has no film of water on it, and the colder it is the more it holds, so the caps of Mars (about -110 °C) are the slickest and Europa (-160 °C) is not far from stone (Schulson and Fortt measured this for the cracks of Europa, 2012). That the ice of Pluto and Triton, which is nitrogen, holds a little less is a guess.
   iceAt(b, place) is the only judge of where it lies, 0 to 1, and iceGrip() of how it holds. The same sum is written twice, here and in ICE_GLSL for the picture: change both or neither. No random numbers, nothing saved. */
const ICE={ // grip: friction (dust and stone: TOUCH_GRIP). cut: hidden hills over this carry ice; mean: the share of it seen from far off. show: how much of its colour shows. caps: [latitude, longitude, degrees from there to the edge]
  moon:{dark:1.54,grip:.38,cut:.44,mean:.6,show:.55}, mercury:{dark:.04,grip:.33,cut:.34,mean:.8,show:.75}, mars:{caps:[[90,0,9.3],[-87,-45,3.6]],grip:.2,cut:.22,mean:.95,show:.8},
  europa:{all:true,grip:.42,cut:.36,mean:.75,show:.3}, pluto:{all:true,grip:.32,cut:.42,mean:.52,show:.3}, triton:{all:true,grip:.32,cut:.42,mean:.52,show:.3}};
const ICE_CELL=[.26,.057,.0052], ICE_OFF=[41.7,67.3,29.9], ICE_EDGE=1.3, ICE_N=192, ICE_CAP=8.6, ICE_LIMB=.3; // km: the size of the patches, of their fringes, and of the unevenness in which the Sun glitters (for the eye only), and how far they are shifted; degrees over which a cap thins out; dots across the map of the dark; degrees round a pole that it covers; half the width of the Sun and a little more
/* --- where the Sun never comes --- */
/* For both poles of a world: by how many degrees the land round a place stands higher than the Sun ever does. More than 0: dark for good. The highest Sun in any direction is that of midsummer. Worked out once, when it is first asked for, from the large shapes of the land. North in the first half, south in the second; x to the first meridian, z to the west, as the picture has them. */
const _iceDark={};
function iceDark(b){
  if(_iceDark[b]) return _iceDark[b]; const N=ICE_N, K=40, W=N+2*K, R=groundR(b)/1000, half=R*Math.sin(ICE_CAP*Math.PI/180), cell=2*half/N, D=new Float32Array(2*N*N), H=new Float32Array(W*W), steps=[1,2,3,4,5,6,8,10,13,17,22,28,36], A=24, map=mapOf(b), deg=180/Math.PI;
  for(let p=0;p<2;p++){ const up=p?-1:1; for(let j=0;j<W;j++) for(let i=0;i<W;i++){ const x=(i-K+.5)*cell-half, z=(j-K+.5)*cell-half, y=up*Math.sqrt(Math.max(0,R*R-x*x-z*z)); H[j*W+i]=(map?mapAt(b,x,y,z):reliefAt(b,x,y,z))/1000; }
    for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const x=(i+.5)*cell-half, z=(j+.5)*cell-half, r=Math.hypot(x,z)||1e-6, colat=Math.asin(Math.min(1,r/R))*deg, h0=H[(j+K)*W+i+K]; let least=90; for(let a=0;a<A&&least>-2;a++){ const q=a/A*2*Math.PI, c=Math.cos(q), s=Math.sin(q), sun=ICE[b].dark+ICE_LIMB+colat*(x*c+z*s)/r; let most=-9; for(const n of steps){ const d=n*cell, h=H[Math.round(j+K+s*n)*W+Math.round(i+K+c*n)], e=(h-h0)/d-d/(2*R); if(e>most) most=e; } least=Math.min(least,Math.atan(most)*deg-sun); } D[(p*N+j)*N+i]=least; } }
  return _iceDark[b]={d:D,k:N/(2*half)*R};
}
/* How dark it is there for good, 0 to 1. u: the way to the place in the world's own frame (first meridian, north, west). */
function iceShade(b,u){
  const W=ICE[b]; if(!W||W.dark==null||Math.abs(u[1])<Math.cos((ICE_CAP-.4)*Math.PI/180)) return 0; const M=iceDark(b), N=ICE_N, x=u[0]*M.k+N/2-.5, z=u[2]*M.k+N/2-.5, i=Math.floor(x), j=Math.floor(z), f=x-i, g=z-j, at=(a,c)=>M.d[((u[1]<0?N:0)+clampA(c,0,N-1))*N+clampA(a,0,N-1)]; return reliefSoft((at(i,j)*(1-f)*(1-g)+at(i+1,j)*f*(1-g)+at(i,j+1)*(1-f)*g+at(i+1,j+1)*f*g)/.8);
}
const iceWay=s=>{ const k=Math.PI/180, c=Math.cos(s.lat*k); return [c*Math.cos(s.lon*k),Math.sin(s.lat*k),-c*Math.sin(s.lon*k)]; }, iceDarkAt=(b,s)=>iceShade(b,iceWay(s));
/* --- where it lies --- */
const iceCaps=b=>(ICE[b].caps||[]).map(([lat,lon,r])=>{ const k=Math.PI/180; return [...iceWay({lat,lon}),Math.cos((r+ICE_EDGE)*k),Math.cos((r-ICE_EDGE)*k)]; }), _iceCaps={};
/* Whether a place belongs to icy ground at all, patches aside: 0 to 1. */
function iceLand(b,u){ const W=ICE[b]; if(!W) return 0; if(W.all) return 1; if(W.dark!=null) return iceShade(b,u); let n=0; for(const c of _iceCaps[b]||(_iceCaps[b]=iceCaps(b))) n=Math.max(n,reliefSoft((u[0]*c[0]+u[1]*c[1]+u[2]*c[2]-c[3])/(c[4]-c[3]))); return n; }
/* How much of the ground there is ice. */
function iceAt(b,s){
  const W=ICE[b]; if(!W) return 0; const u=iceWay(s), on=iceLand(b,u); if(on<=.001) return 0; const R=groundR(b)/1000, h=k=>reliefHills(...u.map(v=>(v*R+ICE_OFF[k])/ICE_CELL[k]))[0], n=h(0)*.72+h(1)*.28; return reliefSoft((n-(1.05+(W.cut-1.05)*on))/.16);
}
/* --- what it is to a lander --- */
const iceGrip=(b,k)=>k>0?TOUCH_GRIP+(ICE[b].grip-TOUCH_GRIP)*k:TOUCH_GRIP;
/* Degrees of slope on which a foot still holds there, with something to spare. */
const iceHold=(b,k)=>Math.atan(iceGrip(b,k))*180/Math.PI*.8;
/* The steepest good ground for a design at a place: as it stands, or as the ice holds it. */
const iceSafe=(b,K,s)=>Math.min(groundSafe(K),iceHold(b,iceAt(b,s)));
/* Under the feet of a touchdown, a stride apart, kept as the heights are (touch.js). */
const _iceFeet=new WeakMap();
function iceFoot(b,B,e,n){ if(!ICE[b]) return 0; let M=_iceFeet.get(B); if(!M) _iceFeet.set(B,M=new Map()); const i=Math.round(e), j=Math.round(n), k=i*100003+j; let v=M.get(k); if(v===undefined) M.set(k,v=iceAt(b,groundPast(b,B.at,i,j))); return v; }
/* Degrees of slope it counts as, for the autopilot's choice of a spot: a little by itself, more where it slopes. */
const iceCost=(b,q,slope)=>{ if(!ICE[b]) return 0; const k=iceAt(b,q); return k*(1+slope*(TOUCH_GRIP/ICE[b].grip-1)*.8); };
const ICE_TELL=.35, iceName=b=>b==='pluto'||b==='triton'?'nitrogen ice':ICE[b]&&ICE[b].dark!=null?'ice and dust':'ice', iceWord=b=>ICE[b].grip<.25?'very slippery':ICE[b].grip<.35?'slippery':'a little slippery';
const iceSay=(b,share)=>share<.03?'':`${share>.97?'All':share<.1?'A little':'About '+Math.round(share*20)*5+'%'} of it is ${iceName(b)}, ${iceWord(b)}.`;
/* --- the same for the picture --- */
/* uIce: kind (0 none, 1 everywhere, 2 in the dark, 3 caps), cut, mean, how much shows. uIceK: dots of the dark map for one radius, tangent of the slope that still holds. */
const ICE_GLSL=`uniform vec4 uIce, uCapA, uCapB; uniform vec2 uIceK, uCapW; uniform highp sampler2D uDark;
#ifdef PATCH
uniform vec3 uIB[3], uIF[3]; varying vec3 vW;
/* which way the ice leans from one stride to the next */
vec3 iceWave(float w){ vec4 A,B; float k=smoothstep(.5,.1,w/${ICE_CELL[2]}); if(k<=0.) return vec3(0.); hills(uIF[2]+vL/${ICE_CELL[2]},uIB[2],A,B); return A.xyz*k; }
#endif
float darkDot(ivec2 p,int s){ return texelFetch(uDark,ivec2(clamp(p.x,0,${ICE_N-1}),clamp(p.y,0,${ICE_N-1})+s),0).r; }
float dark(vec3 n){ if(uIce.x<1.5||uIce.x>2.5||abs(n.y)<${Math.cos((ICE_CAP-.4)*Math.PI/180).toFixed(7)}) return 0.; vec2 q=n.xz*uIceK.x+${(ICE_N/2-.5).toFixed(1)}, b=floor(q), f=q-b; ivec2 i=ivec2(b); int s=n.y<0.?${ICE_N}:0; return soft(mix(mix(darkDot(i,s),darkDot(i+ivec2(1,0),s),f.x),mix(darkDot(i+ivec2(0,1),s),darkDot(i+ivec2(1,1),s),f.x),f.y)/.8); }
float ice(vec3 p,vec3 n,float w,float shade){ if(uIce.x<.5) return 0.; float on=uIce.x<1.5?1.:uIce.x<2.5?shade:max(soft((dot(n,uCapA.xyz)-uCapA.w)/uCapW.x),soft((dot(n,uCapB.xyz)-uCapB.w)/uCapW.y)); if(on<=.001) return 0.; float far=smoothstep(.1,.4,w/${ICE_CELL[0]}), m=0.; if(far<1.){ vec4 A,B,C,D;
#ifdef PATCH
 hills(uIF[0]+p/${ICE_CELL[0]},uIB[0],A,B); hills(uIF[1]+p/${ICE_CELL[1]},uIB[1],C,D);
#else
 hills((p+${ICE_OFF[0]})/${ICE_CELL[0]},vec3(0.),A,B); hills((p+${ICE_OFF[1]})/${ICE_CELL[1]},vec3(0.),C,D);
#endif
 m=soft((A.w*.72+mix(C.w,.5,smoothstep(.1,.4,w/${ICE_CELL[1]}))*.28-mix(1.05,uIce.y,on))/.16); } return mix(m,on*uIce.z,far); }
`;
/* How much a thing at p (among the stars) is in the dark of such a crater: only lower than some hundred metres over the floor, or with `floor` the ground below it. */
function iceShades(b,p,t,floor){ if(!ICE[b]||ICE[b].dark==null) return 0; const q=ocLess(p,worldBody(b,t)), k=iceDarkAt(b,groundUnder(b,q,t)); return !k||floor?k:k*clampA(2-groundOver(b,q,t)/600,0,1); }
/* Nothing throws a shadow there, and what stands there is lit by the rim alone. */
function iceLight(V,t){ const x=V.at, k=x&&x.ground&&V.dist<20?iceShades(x.body,x.at(t),t):0; V.inDark=k; if(V.sunLight) V.sunLight.intensity=3.2*(1-.985*k); }
let _iceNone=null; const _icePictures={};
function icePaints(b){ if(!_iceNone){ _iceNone=new THREE.DataTexture(new Float32Array(1).fill(-9),1,1,THREE.RedFormat,THREE.FloatType); _iceNone.internalFormat='R32F'; _iceNone.needsUpdate=true; } const W=ICE[b], c=W&&W.caps?iceCaps(b):[[0,1,0,2,3],[0,1,0,2,3]], v=q=>({value:new THREE.Vector4(q[0],q[1],q[2],q[3])}); return {uIce:{value:new THREE.Vector4(...(W?[W.all?1:W.caps?3:0,W.cut,W.mean,W.show]:[0,1,0,0]))},uIceK:{value:new THREE.Vector2(1,W?Math.tan(iceHold(b,1)*Math.PI/180):1)},uDark:{value:_iceNone},uCapA:v(c[0]),uCapB:v(c[1]),uCapW:{value:new THREE.Vector2(c[0][4]-c[0][3],c[1][4]-c[1][3])}}; }
/* Where the patch lies (o: km in the world's own frame); and near a pole with dark craters the map of them, which is made the first time it is needed. */
function iceSet(q,b,o,high){ const W=ICE[b]; if(!W) return; const a=[o.x,o.y,o.z]; ICE_CELL.forEach((s,i)=>{ const c=a.map(v=>(v+ICE_OFF[i])/s), f=c.map(Math.floor); q.uIB.value[i].set(...f.map(v=>(v%1024+1024)%1024)); q.uIF.value[i].set(...c.map((v,k)=>v-f[k])); }); if(W.dark!=null&&q.uIce.value.x===0&&high<2e5&&Math.abs(o.y)/Math.hypot(...a)>.97){ const M=iceDark(b), t=_icePictures[b]||(_icePictures[b]=(d=>{ const t=new THREE.DataTexture(d,ICE_N,2*ICE_N,THREE.RedFormat,THREE.FloatType); t.internalFormat='R32F'; t.minFilter=t.magFilter=THREE.NearestFilter; t.needsUpdate=true; return t; })(M.d)); q.uDark.value=t; q.uIceK.value.x=M.k; q.uIce.value.x=2; } }
