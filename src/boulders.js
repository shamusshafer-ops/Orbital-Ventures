/* ---------- OV-X7g: boulders ----------
   Loose rocks that lie on the ground of every solid world, from a hand's breadth to some metres across. They are as solid as they look: a leg breaks against one, a hull comes down on one, and a lander goes over when one foot finds it. The autopilot looks for a spot without them.
   Where each one lies, how big it is and how it is turned follows from its place alone, so the flight, the autopilot and the picture all have the same ones and nothing is saved. boulderList() is the only source of them: never place one any other way.
   Three sizes, each in cells of its own (BOULDER_SIZES); a cell holds one or none. They lie in fields with clearer ground between. A world is a row in BOULDERS: how many cells of each size hold one, how flat they are, how round (0 blocks with sharp edges, 1 pebbles), and how much paler or darker than the ground. That Titan has rounded pebbles of ice and hardly anything larger, Venus flat slabs, and Mars stones everywhere was seen by the landers there; the rest is made to fit.
   For the flight a boulder is an egg with upright axes, sunk a little into the ground. It does not move. No random numbers. */
const BOULDER_SIZES=[{s:60,far:800,high:2500,d:5},{s:17,far:280,high:700,d:3},{s:5,far:80,high:170,d:1}], BOULDER_SMALL=.018, BOULDER_RANGE=9.5; // m: a cell, how far off one is drawn, from how high up; how finely it is modelled. Smallest radius as a share of its cell; the square of largest over smallest
const BOULDERS={ // share of cells [large, middle, small], flat: height for width, round, tone
  moon:{n:[.14,.34,.6],flat:.78,round:.25,tone:1.06}, mercury:{n:[.08,.24,.5],flat:.75,round:.3,tone:1.05}, venus:{n:[.06,.5,.75],flat:.34,round:.1,tone:.82}, mars:{n:[.12,.5,.85],flat:.68,round:.3,tone:.72}, belt:{n:[.18,.4,.6],flat:.8,round:.1,tone:1.02}, pluto:{n:[.05,.12,.3],flat:.85,round:0,tone:1.05}, io:{n:[.07,.18,.35],flat:.7,round:.15,tone:.8}, europa:{n:[.22,.4,.5],flat:.8,round:0,tone:1.04},
  ganymede:{n:[.1,.25,.45],flat:.8,round:.1,tone:1.05}, callisto:{n:[.06,.18,.35],flat:.8,round:.3,tone:1.2}, titan:{n:[0,.05,.9],flat:.72,round:1,tone:1.15}, rhea:{n:[.12,.28,.5],flat:.8,round:.1,tone:1.02}, iapetus:{n:[.1,.24,.45],flat:.8,round:.15,tone:1.05}, titania:{n:[.1,.25,.45],flat:.8,round:.1,tone:1.05}, oberon:{n:[.1,.25,.45],flat:.8,round:.15,tone:1.1}, triton:{n:[.04,.1,.25],flat:.8,round:0,tone:1}, charon:{n:[.1,.24,.45],flat:.82,round:.05,tone:1.05}};
const BOULDER_SUNK=.35, BOULDER_KINDS=4; // its middle lies so much of its half height over the ground; models for each size

/* --- where they are --- */
/* East, north and up of a place in the world's own frame: first meridian, 90° east, north. */
const boulderAxes=s=>{ const k=Math.PI/180, a=s.lat*k, o=s.lon*k, A=Math.cos(a), B=Math.sin(a), C=Math.cos(o), D=Math.sin(o); return [[-D,C,0],[-B*C,-B*D,A],[A*C,A*D,B]]; };
/* How thick they lie there: 0 clear, 1 as the table says on average, 2.4 in the middle of a field. */
const boulderField=(x,y,z)=>{ const a=reliefHills(x/410+3.3,y/410+3.3,z/410+3.3)[0], c=reliefHills(x/95+8.1,y/95+8.1,z/95+8.1)[1]; return .1+2.3*reliefSoft((a*.65+c*.35-.4)/.24); };
const _boulderKept=new Map();
/* One cell: its boulder, or null. u: the way to it; r: radii along, across and up; turn: about the upright; high: of the ground under it, m over the ball. */
function boulderIn(b,k,i,j,l){
  const key=b+k+'|'+i+'|'+j+'|'+l; let o=_boulderKept.get(key); if(o!==undefined) return o; o=null; const Z=BOULDER_SIZES[k], s=Z.s, R=groundR(b), W=BOULDERS[b], h=reliefHash(i+k*7919,j-k*104729,l+k*1299709), x=(i+h[0])*s, y=(j+h[1])*s, z=(l+h[2])*s, far=Math.sqrt(x*x+y*y+z*z);
  if(Math.abs(far-R)<s/2){ const g=reliefHash(i*3+k+11,j*5-7,l*7+13), a=g[0], c=g[1], e=g[2]; if(a<W.n[k]*boulderField(x,y,z)*(b==='mars'?1-.97*iceLand(b,[x/far,z/far,-y/far]):1)){ /* none on the caps of Mars */ const q=reliefHash(i*11+1,j*13+k,l*17-5), r=s*BOULDER_SMALL/Math.sqrt(1-c*(1-1/BOULDER_RANGE)), u=[x/far,y/far,z/far], lat=Math.asin(clampA(u[2],-1,1))*180/Math.PI, lon=Math.atan2(u[1],u[0])*180/Math.PI; o={k,u,lat,lon,r:[r*(1+.28*q[0]),r*(1-.24*q[1]),r*W.flat*(.8+.4*q[2])],turn:e*2*Math.PI,kind:Math.floor(e*977)%BOULDER_KINDS,tone:q[1],high:groundBed(b,{lat,lon})}; o.top=o.r[2]*(1+BOULDER_SUNK); o.wide=Math.max(o.r[0],o.r[1]); if(LAKES[b]&&lakeDeep(b,o)>o.top) o=null; /* wholly under a lake */ } }
  if(_boulderKept.size>40000) _boulderKept.clear(); _boulderKept.set(key,o); return o;
}
/* All of size k (all sizes without it) whose edge comes within `far` metres of a place. */
function boulderList(b,at,far,k){
  const out=[]; if(!BOULDERS[b]||!RELIEF[b]) return out; if(k==null){ for(let q=0;q<3;q++) out.push(...boulderList(b,at,far,q)); return out; } if(!BOULDERS[b].n[k]) return out; const s=BOULDER_SIZES[k].s, R=groundR(b), u=boulderAxes(at)[2], p=ocTimes(u,R), w=far+s*.08, m=w+s*.5, lo=p.map(v=>Math.floor((v-m)/s)), hi=p.map(v=>Math.floor((v+m)/s)), thick=s*1.37;
  for(let i=lo[0];i<=hi[0];i++) for(let j=lo[1];j<=hi[1];j++) for(let l=lo[2];l<=hi[2];l++){ const x=(i+.5)*s, y=(j+.5)*s, z=(l+.5)*s; if(Math.abs(Math.sqrt(x*x+y*y+z*z)-R)>thick) continue; const o=boulderIn(b,k,i,j,l); if(o&&R*ocLen(ocLess(o.u,u))-o.wide<far) out.push(o); } return out;
}

/* --- what it is to a lander --- */
/* Those near (e, n) in the small frame of a touchdown (touch.js): middle c, radii r, cosine and sine of its turn. */
const _boulderNear=new WeakMap(), BOULDER_NEAR=5;
/* As they lie in that frame. */
function boulderLocal(b,B,L){ const [E,N,U]=boulderAxes(B.at), R=groundR(b); return L.map(o=>{ const d=ocLess(o.u,U); return {c:[ocDot(d,E)*R,ocDot(d,N)*R,o.high-B.base+o.r[2]*BOULDER_SUNK],r:o.r,cos:Math.cos(o.turn),sin:Math.sin(o.turn),o}; }); }
function boulderNear(b,B,e,n){
  if(!BOULDERS[b]) return []; if(B.rocks) return B.rocks; let M=_boulderNear.get(B); if(!M) _boulderNear.set(B,M=new Map()); const i=Math.floor(e/BOULDER_NEAR), j=Math.floor(n/BOULDER_NEAR), k=i*100003+j; let L=M.get(k); if(L) return L;
  const at=groundPast(b,B.at,(i+.5)*BOULDER_NEAR,(j+.5)*BOULDER_NEAR); L=boulderLocal(b,B,boulderList(b,at,BOULDER_NEAR*.72)); M.set(k,L); return L;
}
/* How deep a point lies in it and which way is out: {deep, N}, or null. pad: half the width of a foot, which meets it sooner and stands on it better than a point would. */
function boulderHit(q,p,pad){ if(pad) q={c:q.c,r:[q.r[0]+pad,q.r[1]+pad,q.r[2]],cos:q.cos,sin:q.sin};
  const x=p[0]-q.c[0], y=p[1]-q.c[1], z=(p[2]-q.c[2])/q.r[2]; if(z>=1) return null; const a=(x*q.cos+y*q.sin)/q.r[0], c=(y*q.cos-x*q.sin)/q.r[1], f=Math.sqrt(a*a+c*c+z*z); if(f>=1) return null; if(f<.05) return {deep:q.r[2],N:[0,0,1]};
  const ga=a/q.r[0]/f, gc=c/q.r[1]/f, gz=z/q.r[2]/f, g=Math.sqrt(ga*ga+gc*gc+gz*gz); return {deep:(1-f)/g,N:[(ga*q.cos-gc*q.sin)/g,(ga*q.sin+gc*q.cos)/g,gz/g]};
}
/* Its point that reaches furthest along d. */
function boulderTip(q,d){ const a=(d[0]*q.cos+d[1]*q.sin)*q.r[0], c=(d[1]*q.cos-d[0]*q.sin)*q.r[1], z=d[2]*q.r[2], n=Math.sqrt(a*a+c*c+z*z)||1, x=a*q.r[0]/n, y=c*q.r[1]/n; return [q.c[0]+x*q.cos-y*q.sin,q.c[1]+x*q.sin+y*q.cos,q.c[2]+z*q.r[2]/n]; }

/* --- what it is to a choice of spot --- */
/* The worst boulder a lander with its feet `reach` from its middle would have to do with: m it stands up, 0 for none that matters. */
function boulderTop(b,s,reach,L){ let top=0; const u=boulderAxes(s)[2], R=groundR(b); for(const o of L||boulderList(b,s,reach)) if(R*ocLen(ocLess(o.u,u))-o.wide<reach&&o.top>top) top=o.top; return top; }
/* Degrees of slope it counts as, for groundLevel(): pebbles hardly matter, anything to the knee is worse than any slope. Big ones are kept away from. */
function boulderCost(b,s,reach,L){ let c=0; const u=boulderAxes(s)[2], R=groundR(b); for(const o of L){ const d=R*ocLen(ocLess(o.u,u))-o.wide-reach; if(d<0) c+=o.top<.12?.5*o.top:o.top<.3?3+12*o.top:25+20*o.top; else if(o.top>.3&&d<2) c+=(2-d)*4; } return c; }
const BOULDER_FAIR=.2, BOULDER_BAD=.38; // m: a foot on this much still stands; on this much no more
const boulderGrade=(b,K,s)=>{ const top=boulderTop(b,s,touchShape(K,{fuel:0}).reach+.4); return {top,bad:top>BOULDER_BAD,fair:top>BOULDER_FAIR}; }, boulderSay=top=>`a boulder ${top<1?`${Math.round(top*20)*5} cm`:`${top.toFixed(1)} m`} high`;

/* --- the picture --- */
/* A model about one unit in radius: a ball cut by planes, so it has flat faces and edges like broken rock. The rounder, the less is cut off. */
function boulderGeo(d,seed,round){
  const g=new THREE.IcosahedronGeometry(1,d), P=g.attributes.position, n=round>.8?22:11, C=[]; for(let i=0;i<n;i++){ const h=reliefHash(seed*31+i,seed*7-i,i*3+1), z=h[0]*2-1, a=h[1]*2*Math.PI, q=Math.sqrt(1-z*z); C.push([q*Math.cos(a),z,q*Math.sin(a),.66+.34*Math.max(round*.9,h[2])]); }
  let sum=0; const N=new Float32Array(P.count*3), at=v=>{ let r=1.12, w=null; for(const c of C){ const k=v[0]*c[0]+v[1]*c[1]+v[2]*c[2]; if(k>.05&&c[3]/k<r){ r=c[3]/k; w=c; } } return [r,w]; }; for(let i=0;i<P.count;i++){ const v=ocUnit([P.getX(i),P.getY(i),P.getZ(i)]), [r,w]=at(v), m=w?ocUnit(ocMix(w,v,.25+round)):v; P.setXYZ(i,v[0]*r,v[1]*r,v[2]*r); N.set(m.slice(0,3),i*3); sum+=r; } const k=P.count/sum; for(let i=0;i<P.count;i++) P.setXYZ(i,P.getX(i)*k,P.getY(i)*k,P.getZ(i)*k); g.setAttribute('normal',new THREE.BufferAttribute(N,3)); g.deleteAttribute('uv'); return g;
}
/* Both are lit as the ground is, from the same settings. aLie: the slope of the ground under it, and how far down that is. aTone: how light, and its edge of sight. */
const BOULDER_GLSL=`attribute vec4 aLie; attribute vec2 aTone; uniform vec3 uSun; uniform mat3 uRot; uniform float uFar;
vec3 place(out vec3 mid){ mid=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float k=1.-smoothstep(uFar*.72,uFar,length(mid-cameraPosition)); vec3 w=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vec3 low=mid-normalize(mat3(modelMatrix)*vec3(aLie.xyz))*aLie.w; return low+(w-low)*k; }`;
function boulderPaint(b,u,far){
  const own={uFar:{value:far},uShade:{value:groundAir(b)?b==='mars'?.72:.3:.93},uSky:{value:groundAir(b)?b==='mars'?.16:.3:0},uTone:{value:BOULDERS[b].tone},uNight:{value:0}}, all=Object.assign({uMap:u.uMap,uOn:u.uOn,uTint:u.uTint,uBase:u.uBase,uOver:u.uOver,uGain:u.uGain,uSun:u.uSun,uRot:u.uRot,uWarn:u.uWarn,uStain:u.uStain,uPale:u.uPale},own);
  const rock=new THREE.ShaderMaterial({uniforms:all,vertexShader:BOULDER_GLSL+`
attribute vec3 aDir; uniform sampler2D uMap; uniform vec3 uTint,uBase,uStain,uPale; uniform float uOn,uOver,uTone; varying vec3 vN,vQ,vC; varying float vUp,vTop,vD; varying vec3 vG;
void main(){ vec3 mid, w=place(mid); mat3 m=mat3(instanceMatrix); vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=normalize(m*(normal/s)); vQ=position*sqrt(s)+aTone.x*57.; vG=normalize(aLie.xyz); vUp=(position.y*sqrt(s.y)+aLie.w)/max(.05,aLie.w*4.); vTop=aLie.w; vD=length(w-cameraPosition);
 vC=mix(mix(uTint,textureLod(uMap,vec2(.5+atan(-aDir.z,aDir.x)/6.2831853,.5+asin(aDir.y)/3.14159265),0.).rgb,uOn),uBase,uOver); vC=mix(vC,aTone.x>.5?uStain:uPale,.22*uOver*abs(aTone.x*2.-1.))*uTone*(.86+.28*aTone.x); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
   fragmentShader:`uniform vec3 uSun; uniform mat3 uRot; uniform float uGain,uSky,uWarn,uNight; varying vec3 vN,vQ,vC,vG; varying float vUp,vTop,vD;
float h1(vec3 p){ uvec3 v=uvec3(ivec3(floor(p))+4096)*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; return float(v.x>>8u)/16777216.; }
vec4 bump(vec3 q){ vec3 b=floor(q), f=q-b, u=f*f*(3.-2.*f), v=6.*f*(1.-f); vec4 A=vec4(0.); for(int j=0;j<8;j++){ vec3 o=vec3(float(j&1),float((j>>1)&1),float((j>>2)&1)), m=mix(1.-u,u,o), d=(o*2.-1.)*v; A+=vec4(d.x*m.y*m.z,m.x*d.y*m.z,m.x*m.y*d.z,m.x*m.y*m.z)*h1(b+o); } return A; }
void main(){ float near=1.-smoothstep(25.,90.,vD); vec3 n=normalize(vN), c=vC; if(near>0.){ vec4 a=bump(vQ*3.1), e=bump(vQ*11.), f=bump(vQ*37.); vec3 g=a.xyz*.30+e.xyz*.20+f.xyz*.13*(1.-smoothstep(4.,14.,vD)); n=normalize(n-(g-n*dot(g,n))*near); c*=1.+near*((a.w-.5)*.3+(e.w-.5)*.22+(f.w-.5)*.14); }
 vec3 up=normalize(uRot*vG), s=normalize(uRot*n); float d=max(dot(s,uSun),0.), high=dot(up,uSun), day=smoothstep(-.03,.03,high), foot=smoothstep(0.,.5,vUp); c*=(d*1.25*day*mix(.72,1.,foot)+max(high,0.)*(.17*(1.-dot(s,up))*.5+uSky*(.5+.5*dot(s,up))))*uGain*(1.-uNight)+uNight*.05*(.35+.65*max(0.,dot(s,up)))+.012;
 if(uWarn>0.&&vTop>0.) c=mix(c,vec3(.80,.10,.07)*(.18+1.3*dot(c,vec3(.3,.5,.2))),step(${BOULDER_FAIR.toFixed(2)},vTop*${((1+BOULDER_SUNK)/BOULDER_SUNK).toFixed(3)})*.6); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
  const shade=new THREE.ShaderMaterial({uniforms:all,blending:THREE.CustomBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:BOULDER_GLSL+`
varying float vK; void main(){ vec3 mid, w=place(mid), U=normalize(mat3(modelMatrix)*aLie.xyz), low=mid-U*aLie.w; float h=dot(U,uSun), up=max(0.,dot(w-low,U)); vK=smoothstep(.015,.07,h); w-=uSun*up/max(h,.07)+U*(dot(w-low,U)-up); w+=U*(.03+.0008*length(w-cameraPosition)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,fragmentShader:'uniform float uShade,uNight; varying float vK; void main(){ gl_FragColor=vec4(.012,.012,.014,uShade*vK*(1.-uNight)); }'}); return {rock,shade};
}
/* Everything one world needs, made together with its ground. */
function boulderMake(V,b){
  if(!BOULDERS[b]||!V.floors[b]) return; const G=new THREE.Group(), u=V.floors[b].material.uniforms; G.userData.sets=BOULDER_SIZES.map((Z,k)=>{ if(!BOULDERS[b].n[k]) return null; const M=boulderPaint(b,u,Z.far); return {at:null,n:0,kinds:Array.from({length:BOULDER_KINDS},(_,i)=>({g:boulderGeo(Z.d,i+1+k*10,BOULDERS[b].round),M,rock:null,shade:null,room:0}))}; }); G.visible=false; (V.rocks=V.rocks||{})[b]=G; V.near.add(G); return G;
}
function boulderRoom(G,q,n){ if(q.room>=n) return; const room=Math.max(32,Math.ceil(n*1.5)); for(const m of [q.rock,q.shade]) if(m){ G.remove(m); m.dispose(); } const g=q.g; g.setAttribute('aLie',new THREE.InstancedBufferAttribute(new Float32Array(room*4),4)); g.setAttribute('aTone',new THREE.InstancedBufferAttribute(new Float32Array(room*2),2)); g.setAttribute('aDir',new THREE.InstancedBufferAttribute(new Float32Array(room*3),3)); q.rock=new THREE.InstancedMesh(g,q.M.rock,room); q.shade=new THREE.InstancedMesh(g,q.M.shade,room); q.shade.instanceMatrix=q.rock.instanceMatrix; for(const m of [q.rock,q.shade]){ m.frustumCulled=false; m.count=0; G.add(m); } q.shade.renderOrder=.5; q.rock.renderOrder=.6; /* after the ground, and the shadows before the boulders, so that none lies over the foot of one */ q.room=room; }
/* Those round the eye, laid out again when it has moved on. In the world's own frame of the picture (first meridian, north, west), from a place near by. lift: m the land is drawn higher there. pad: a mission's own landing place, which is level and kept clear: {u, here, r}. */
function boulderLay(G,b,at,high,lift,pad){
  const R=groundR(b), own=u=>[u[0],u[2],-u[1]], A=boulderAxes(at)[2]; let any=false; if(!G.userData.at||R*ocLen(ocLess(A,G.userData.at))>3000||G.userData.lift!==lift||G.userData.pad!==!!pad){ G.userData.at=A; G.userData.lift=lift; G.userData.pad=!!pad; for(const s of G.userData.sets) if(s) s.at=null; } const O=ocTimes(G.userData.at,R);
  G.userData.sets.forEach((s,k)=>{ if(!s) return; const Z=BOULDER_SIZES[k], on=high<Z.high; for(const q of s.kinds){ if(q.rock) q.rock.visible=q.shade.visible=on; } if(!on){ s.at=null; return; } any=true; if(s.at&&R*ocLen(ocLess(A,s.at))<Z.far*.12) return; s.at=A; const L=boulderList(b,at,Z.far*1.12,k), by=s.kinds.map(()=>[]); for(const o of L){ if(pad&&R*ocLen(ocLess(o.u,pad.u))-o.wide<pad.clear) continue; by[o.kind].push(o); } s.n=L.length;
    s.kinds.forEach((q,i)=>{ const N=by[i]; boulderRoom(G,q,Math.max(1,N.length)); /* none at all: out on a lake */ const g=q.g.attributes, D=q.rock.instanceMatrix.array; N.forEach((o,j)=>{ const [E,N_,U]=boulderAxes(o), c=Math.cos(o.turn), d=Math.sin(o.turn), x=own(ocMix(ocTimes(E,c),N_,d)), z=own(ocMix(ocTimes(N_,-c),E,d)), y=own(U), lie=o.lie||(o.lie=k===2?[0,0,1]:((w=>{ const e=groundHigh(b,groundPast(b,o,w,0))-groundHigh(b,groundPast(b,o,-w,0)), n=groundHigh(b,groundPast(b,o,0,w))-groundHigh(b,groundPast(b,o,0,-w)); return ocUnit([-e,-n,2*w]); })(o.wide*1.5))), n=own(ocMix(ocMix(ocTimes(E,lie[0]),N_,lie[1]),U,lie[2])), sunk=o.r[2]*BOULDER_SUNK; let h=o.high; if(pad){ const r=R*ocLen(ocLess(o.u,pad.u)); h=pad.here+(h-pad.here)*reliefSoft((r-pad.r)/(pad.r*7)); } const p=own(ocLess(ocTimes(o.u,R+h+lift+sunk),O));
      D.set([x[0]*o.r[0],x[1]*o.r[0],x[2]*o.r[0],0,y[0]*o.r[2],y[1]*o.r[2],y[2]*o.r[2],0,z[0]*o.r[1],z[1]*o.r[1],z[2]*o.r[1],0,p[0],p[1],p[2],1],j*16); g.aLie.setXYZW(j,n[0],n[1],n[2],sunk); g.aTone.setXY(j,o.tone,0); g.aDir.setXYZ(j,...y); }); q.rock.count=q.shade.count=N.length; q.rock.visible=q.shade.visible=true; q.rock.instanceMatrix.needsUpdate=true; g.aLie.needsUpdate=g.aTone.needsUpdate=g.aDir.needsUpdate=true; }); }); return any;
}
/* Each picture, after the ground has been put in its place. */
function boulderDraw(V,t,rel){
  for(const b in V.floors||{}){ const p=V.floors[b], m=V.balls[b]; let G=V.rocks&&V.rocks[b]; if(!p.visible){ if(G) G.visible=false; continue; } if(!BOULDERS[b]||!G&&!(G=boulderMake(V,b))) continue; const M=worldBody(b,t), eye=ocLess(V.eyeNow.at,M), R=groundR(b), q=p.material.uniforms, D=mapOf(b)?groundDatum(V,t,b,mapOf(b),eye,M):null, lift=D?D.up-D.off:0, at=groundUnder(b,eye,t), high=Math.max(0,ocLen(eye)-R-lift-groundHigh(b,at)); if(high>BOULDER_SIZES[0].high){ G.visible=false; continue; }
    const r=q.uPad.value, x=r>0?groundUnder(b,ocLess(V.at.at(t),M),t):null, pad=x?{u:boulderAxes(x)[2],here:q.uHc.value||0,r,clear:22}:null; G.visible=boulderLay(G,b,at,high,lift,pad); if(!G.visible) continue; const night=iceDarkAt(b,at); for(const s of G.userData.sets) if(s) s.kinds[0].M.rock.uniforms.uNight.value=night; const [X,Y,Z]=groundAxes(b,t), o=G.userData.at, w=ocMix(ocMix(ocTimes(X,o[0]),Y,o[1]),Z,o[2]); G.position.copy(orbV(rel(ocMix(M,w,R)))); G.quaternion.copy(m.quaternion); }
}
