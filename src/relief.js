/* ---------- OV-X7e: real ground ----------
   How high the ground is, for every place on a world with an entry in RELIEF: hills, and craters from kilometres down to a stride across. The same sum is written twice, once here for the flight and once in RELIEF_GLSL for the picture, so what is seen is what is hit. Change both or neither (test-relief.js compares them).
   Places are kilometres in the world's own frame, as the picture has them: x to its first meridian, y to its north, z to its west. Heights are metres over the smooth ball. No random numbers: each hill and crater follows from where it is.
   Levels 0 to 2 are the hills: [size of a cell in km, how far up and down in m]. The other thirteen are craters: [size of a cell in km, how steep]. */
const RELIEF_CRATERS=(few,many)=>Array.from({length:13},(_,i)=>[24*Math.pow(.47,i),.42*(i<2?few:many)]);
const RELIEF={moon:[[9,110],[3.1,38],[1.05,11],...RELIEF_CRATERS(.5,.8)]};
const RELIEF_TOP=1500, RELIEF_OFF=i=>i<3?1.7+3.17*i:(i-3)*7.31; // m: nothing stands higher; km by which each level is shifted
const groundRough=b=>!!RELIEF[b];
/* Three numbers from 0 to 1 for a cell, in whole numbers only: a graphics card and a processor round fractions differently, and that moved hills by metres. */
const _h3=[0,0,0]; function reliefHash(x,y,z){ x=Math.imul(x,1664525)+1013904223|0; y=Math.imul(y,1664525)+1013904223|0; z=Math.imul(z,1664525)+1013904223|0; x=x+Math.imul(y,z)|0; y=y+Math.imul(z,x)|0; z=z+Math.imul(x,y)|0; x^=x>>>16; y^=y>>>16; z^=z>>>16; x=x+Math.imul(y,z)|0; y=y+Math.imul(z,x)|0; z=z+Math.imul(x,y)|0; _h3[0]=(x>>>8)/16777216; _h3[1]=(y>>>8)/16777216; _h3[2]=(z>>>8)/16777216; return _h3; }
/* A crater across its radius: a bowl, a rim at 1, level ground from 1.5 on. */
function reliefBowl(d){ if(d<.85) return -.3197+.625*d*d; if(d<1.03){ const u=d-.85; return .1319+1.0625*u-4.8958*u*u; } const u=1.5-d; return u>0?.74468*u*u:0; }
function reliefAt(b,x,y,z){
  const L=RELIEF[b]; if(!L) return 0; let H=0; for(let i=0;i<L.length;i++){ const s=L[i][0], o=RELIEF_OFF(i), qx=(x+o)/s, qy=(y+o)/s, qz=(z+o)/s;
    if(i<3){ const ix=Math.floor(qx), iy=Math.floor(qy), iz=Math.floor(qz), f=t=>t*t*(3-2*t), u=f(qx-ix), v=f(qy-iy), w=f(qz-iz); let n=0; for(let k=0;k<8;k++){ const a=k&1, c=k>>1&1, e=k>>2&1; n+=(a?u:1-u)*(c?v:1-v)*(e?w:1-w)*reliefHash(ix+a&1023,iy+c&1023,iz+e&1023)[0]; } H+=(n*2-1)*L[i][1]; continue; }
    const bx=Math.floor(qx-.5), by=Math.floor(qy-.5), bz=Math.floor(qz-.5); for(let k=0;k<8;k++){ const cx=bx+(k&1), cy=by+(k>>1&1), cz=bz+(k>>2&1), h=reliefHash(cx&1023,cy&1023,cz&1023), r=.13+.32*h[0]*h[1], dx=qx-cx-.3-.4*h[0], dy=qy-cy-.3-.4*h[1], dz=qz-cz-.3-.4*h[2], d2=dx*dx+dy*dy+dz*dz; if(d2<2.25*r*r) H+=L[i][1]*s*1000*r*(.35+.65*h[2])*reliefBowl(Math.sqrt(d2)/r); } } return H;
}
/* Metres over the smooth ball: at a place {lat, lon}, or below a point p at second t. */
function groundHigh(b,s){ if(!RELIEF[b]) return 0; const k=Math.PI/180, R=groundR(b)/1000, c=Math.cos(s.lat*k)*R; return reliefAt(b,c*Math.cos(s.lon*k),Math.sin(s.lat*k)*R,-c*Math.sin(s.lon*k)); }
function groundHighAt(b,p,t){ if(!RELIEF[b]) return 0; const [X,Y,Z]=groundAxes(b,t), k=groundR(b)/1000/ocLen(p); return reliefAt(b,ocDot(p,X)*k,ocDot(p,Z)*k,-ocDot(p,Y)*k); }
/* How high p is over the ground right below it. */
const groundOver=(b,p,t)=>{ const h=ocLen(p)-groundR(b); return h>4e4?h:h-groundHighAt(b,p,t); };
/* The place e metres east and n metres north of s. */
function groundPast(b,s,e,n){ const k=Math.PI/180, R=groundR(b), a=s.lat*k, o=s.lon*k, E=[-Math.sin(o),Math.cos(o),0], N=[-Math.sin(a)*Math.cos(o),-Math.sin(a)*Math.sin(o),Math.cos(a)], U=[Math.cos(a)*Math.cos(o),Math.cos(a)*Math.sin(o),Math.sin(a)], u=ocUnit(ocMix(ocMix(U,E,e/R),N,n/R)); return {lat:Math.asin(clampA(u[2],-1,1))/k,lon:Math.atan2(u[1],u[0])/k}; }
/* The lie of the land over `w` metres: {slope: degrees, up: its normal as east, north, up, rough: metres it strays from flat}. */
function groundLie(b,s,w){
  if(!RELIEF[b]) return {slope:0,up:[0,0,1],rough:0}; const r=w/2, d=r*.7071, P=[[r,0],[d,d],[0,r],[-d,d],[-r,0],[-d,-d],[0,-r],[d,-d]].map(([e,n])=>[e,n,groundHigh(b,groundPast(b,s,e,n))]), m=groundHigh(b,s), mean=P.reduce((q,p)=>q+p[2],0)/8, e=P.reduce((q,p)=>q+p[0]*p[2],0)/(4*r*r), n=P.reduce((q,p)=>q+p[1]*p[2],0)/(4*r*r); return {slope:Math.atan(Math.hypot(e,n))*180/Math.PI,up:ocUnit([-e,-n,1]),rough:P.reduce((q,p)=>Math.max(q,Math.abs(p[2]-mean-e*p[0]-n*p[1])),Math.abs(m-mean))};
}
/* East, north and up of a place, at second t, among the stars. */
function groundEast(b,s,t){ const Z=groundPole(b), u=groundDir(b,s,t); let e=ocCross(Z,u); if(ocLen(e)<1e-6) e=[1,0,0]; e=ocUnit(e); return [e,ocCross(u,e),u]; }
/* The most level spot within `far` metres: {lat, lon, slope}. A lander's feet are about `w` apart. */
function groundLevel(b,s,far,w){
  if(!RELIEF[b]) return Object.assign({slope:0},s); let best=null; const look=(e,n)=>{ const q=groundPast(b,s,e,n), L=groundLie(b,q,w), c=L.slope+L.rough*30+Math.hypot(e,n)/far*1.5; if(!best||c<best.c) best={c,e,n,q,slope:L.slope}; }; look(0,0); if(best.c<2) return Object.assign(best.q,{slope:best.slope}); for(let i=1;i<=5;i++) for(let j=0;j<4+3*i;j++){ const a=(j+i*.37)/(4+3*i)*2*Math.PI, r=far*i/5; look(r*Math.cos(a),r*Math.sin(a)); } for(const h of [far/10,far/25]){ const {e,n}=best; for(const [x,y] of [[h,0],[-h,0],[0,h],[0,-h]]) look(e+x,n+y); } return Object.assign(best.q,{slope:best.slope});
}

/* --- the same for the picture --- */
/* PATCH is the piece of ground under the eye. It works from its own middle, with the cell that lies there and how far into it (uB, uF), because a graphics card counts too coarsely to tell a stride in 1,737 km. */
const RELIEF_GLSL=`uniform sampler2D uMap; uniform float uOn, uGain; uniform vec3 uTint,uSun; uniform mat3 uRot; uniform vec2 uL[16]; varying vec3 vP;
#ifdef PATCH
uniform vec3 uB[16], uF[16]; varying vec3 vL;
#endif
vec3 h3(vec3 p){ uvec3 v=uvec3(ivec3(p)&1023)*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v>>8u)/16777216.; }
float bowl(float d){ if(d<.85) return -.3197+.625*d*d; if(d<1.03){ float u=d-.85; return .1319+1.0625*u-4.8958*u*u; } float u=max(1.5-d,0.); return .74468*u*u; }
float steep(float d){ return d<.85?1.25*d:d<1.03?1.0625-9.7917*(d-.85):-1.48936*max(1.5-d,0.); }
/* The slope of the ground at p in xyz, or for the corners of the patch its height in km in w, without what is smaller than w can show. */
vec4 relief(vec3 p,float w,inout float tone){ vec4 g=vec4(0.); for(int i=0;i<16;i++){ float s=uL[i].x, a=uL[i].y, k=smoothstep(.30,.07,w/s); if(k<=0.) continue; vec3 at=vec3(0.), q;
#ifdef PATCH
 q=uF[i]+p/s; at=uB[i];
#else
 q=(p+(i<3?1.7+3.17*float(i):float(i-3)*7.31))/s;
#endif
 if(i<3){ vec3 b=floor(q), f=q-b, u=f*f*(3.-2.*f), v=6.*f*(1.-f); for(int j=0;j<8;j++){ vec3 o=vec3(float(j&1),float((j>>1)&1),float((j>>2)&1)), m=mix(1.-u,u,o), d=(o*2.-1.)*v; float h=(h3(b+o+at).x*2.-1.)*a*.001*k; g+=h*vec4(vec3(d.x*m.y*m.z,m.x*d.y*m.z,m.x*m.y*d.z)/s,m.x*m.y*m.z); } continue; }
 vec3 b=floor(q-.5); for(int j=0;j<8;j++){ vec3 c=b+vec3(float(j&1),float((j>>1)&1),float((j>>2)&1)), h=h3(c+at), o=c+.3+.4*h; float r=.13+.32*h.x*h.y, d; vec3 e=q-o; d=dot(e,e)/(r*r); if(d<2.25){ d=sqrt(d); float m=.35+.65*h.z;
#ifdef VERTEX
 g.w+=a*k*m*s*r*bowl(d);
#else
 g.xyz+=e*(a*k*m*steep(d)/max(d*r,1e-4)); tone+=k*m*.05*smoothstep(1.5,1.,d)*smoothstep(.7,1.,d);
#endif
 } } } return g; }
#ifndef VERTEX
vec3 ground(vec2 uv){ float w=length(dFdx(vP))+length(dFdy(vP)), tone=0.; vec3 n=normalize(vP);
#ifdef PATCH
 w=length(dFdx(vL))+length(dFdy(vL)); vec3 g=relief(vL,w,tone).xyz;
#else
 vec3 g=relief(vP,w,tone).xyz;
#endif
 n=normalize(n-(g-n*dot(g,n)));
 vec3 c=mix(uTint,textureLod(uMap,uv,max(0.,log2(w/2.7+1e-6))).rgb,uOn)*(1.+tone); float d=dot(normalize(uRot*n),uSun), flat_=dot(normalize(uRot*vP),uSun); return c*(max(d,0.)*smoothstep(-.03,.03,flat_)*1.25*uGain+.012); }
#endif`;
/* The whole world as a ball, in place of the plain picture of it, and the patch with it. */
function reliefBall(V,m,id){
  const u=Object.assign(m.material.uniforms,{uRot:{value:new THREE.Matrix3()},uGain:{value:1},uL:{value:reliefLevels(id)}}); m.material.dispose(); m.geometry=new THREE.SphereGeometry(1,384,240); m.material=new THREE.ShaderMaterial({uniforms:u,vertexShader:`varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position*${(groundR(id)/1000).toFixed(1)}; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:'varying vec2 vUv;\n'+RELIEF_GLSL+'\nvoid main(){ gl_FragColor=vec4(ground(vUv),1.);\n#include <colorspace_fragment>\n}'}); const p=(V.floors=V.floors||{})[id]=reliefPatch(id,u); p.frustumCulled=false; p.visible=false; V.near.add(p);
}
/* Keeps the eye out of the hills: where it looks from, at least so far over the ground. */
function reliefEye(b,E,t){ if(!b||!RELIEF[b]) return E; const M=worldBody(b,t), p=ocLess(E.at,M), r=ocLen(p)-groundR(b); if(r>RELIEF_TOP) return E; const low=Math.max(1.3,ocLen(ocLess(E.at,E.c))*.05)-groundOver(b,p,t); if(low<=0) return E; const at=ocMix(E.at,ocUnit(p),low); return Object.assign(E,{at,eye:ocUnit(ocLess(at,E.c))}); }
const reliefLevels=b=>RELIEF[b].map(([s,a])=>new THREE.Vector2(s,a));
/* The ground under the eye as rings, close together near the middle: each ring as far from the last as its points are from each other. */
const RELIEF_RINGS=[170,128,.25,90000];
function reliefPatch(b,u){
  const [N,M,near,far]=RELIEF_RINGS, R=groundR(b), P=[], I=[]; for(let j=0;j<=N;j++){ const r=j?near*Math.pow(far/near,(j-1)/(N-1)):0; for(let i=0;i<=M;i++){ const a=i/M*2*Math.PI; P.push(r*Math.cos(a),-r*r/(R+Math.sqrt(R*R-r*r)),r*Math.sin(a)); if(j<N&&i<M){ const k=j*(M+1)+i; I.push(k,k+1,k+M+1,k+1,k+M+2,k+M+1); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); const none=()=>Array.from({length:16},()=>new THREE.Vector3());
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:Object.assign({},u,{uO:{value:new THREE.Vector3()},uM:{value:new THREE.Matrix3()},uB:{value:none()},uF:{value:none()},uUp:{value:1},uPad:{value:0}}),
    vertexShader:'#define PATCH\n#define VERTEX\nuniform vec3 uO; uniform mat3 uM; uniform float uUp,uPad;\n'+RELIEF_GLSL+`\nvoid main(){ float r=length(position.xz), tone=0.; vL=uM*position*.001; vP=uO+vL; float h=relief(vL,r*.0000${Math.round(2*Math.PI/M*1e5)}+1e-6,tone).w*1000.; h*=uUp*(1.-smoothstep(55000.,85000.,r)); if(uPad>0.) h*=smoothstep(uPad,uPad*8.,r); gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,position.y+h,position.z,1.); }`,
    fragmentShader:'#define PATCH\n'+RELIEF_GLSL+'\nvoid main(){ vec3 n=normalize(vP); gl_FragColor=vec4(ground(vec2(.5+atan(-n.z,n.x)/6.2831853,.5+asin(n.y)/3.14159265)),1.);\n#include <colorspace_fragment>\n}'})); o.userData.relief=b; return o;
}
/* Where the patch lies now: o, its middle, in km of the world's own frame. */
function reliefSet(p,o,high,pad){ const L=RELIEF[p.userData.relief], q=p.material.uniforms, a=[o.x,o.y,o.z]; L.forEach(([s],i)=>{ const c=a.map(x=>(x+RELIEF_OFF(i))/s), b=c.map(Math.floor); q.uB.value[i].set(...b.map(x=>(x%1024+1024)%1024)); q.uF.value[i].set(...c.map((x,k)=>x-b[k])); }); q.uUp.value=1-marsSoft(clampA((high-9000)/9000,0,1)); q.uPad.value=pad||0; }
