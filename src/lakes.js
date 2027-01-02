/* ---------- OV-X7g, step 3: the seas of Titan ----------
   Near the poles of Titan stand lakes and seas of liquid methane, with ethane and nitrogen in it. Where they lie, and how large they are, is as Cassini's radar saw them; their outlines are made to resemble its pictures, and no more than that. All lie at one level, about 280 m under the usual ground. The bed falls away from the shore as it does in Ligeia Mare and Ontario Lacus, which were sounded: some 160 m in the middle of the one, 90 m in the other (Mastrogiuseppe and others, 2014 and 2018). Kraken Mare is deeper than the radar reached; here it is not.
   A lake is a few lines on the globe with a width, and a ragged edge. lakeIn() says how many km a place lies inside one; reliefAt() (relief.js) lowers the land there, and wherever the bed lies under the level there is liquid. So shallow bays, drowned river mouths and islands come by themselves.
   groundHigh() is the top of whatever is there, liquid too; groundBed() is the solid ground; lakeDeep() the liquid over it. The same sum is written twice, here and in LAKE_GLSL for the picture: change both or neither. No random numbers.
   What floats: a part with `hull`, the cubic metres in it that no liquid gets into. Each is lifted by what it pushes aside, where it sits. So a lander floats, sinks or turns over as its weight, its tanks and its balance have it (lakePush, for touch.js). */
const LAKES={titan:{level:-280,thick:540,rise:3,deep:170,chill:1.5,name:'liquid methane',
  lakes:[['Kraken Mare',64,-302,67,-317,140],['Kraken Mare',60,-299,64,-302,92],['Kraken Mare',68,-317,73,-314,44],['Kraken Mare',75,-298,77,-315,150],['Kraken Mare',78,-286,76,-300,105],['Kraken Mare',80.5,-314,82.3,-320,48],
    ['Ligeia Mare',79.6,-247,78,-252,165],['Ligeia Mare',81.6,-238,80,-245,88],['Ligeia Mare',76.6,-239,78,-246,80],['Ligeia Mare',78.4,-262,79,-284,17],['Punga Mare',85.1,-339.7,85.3,-330,158],['Punga Mare',86.6,-5,85.5,-350,58],
    ['Ontario Lacus',-70.6,-180.5,-73.2,-184.5,36],['Ontario Lacus',-73,-183,-73.4,-186,46],['Jingpo Lacus',72.8,-331,73.2,-342,46],['Bolsena Lacus',75.75,-10.3,75.5,-11.5,44],['Mackay Lacus',78.6,-96,77.7,-99.5,68],['Neagh Lacus',81.1,-32.2,80.8,-34,44],
    ['Kivu Lacus',87,-121,86.9,-118,35],['Uvs Lacus',69.6,-245.7,69.5,-246,20],['Feia Lacus',73.7,-64.4,73.6,-65.5,24],['Sparrow Lacus',84.3,-64.7,84.1,-67,37]],
  isles:[['Mayda Insula',79.1,-312.2,62]]}};
const LAKE_RAG=[[61,14,53.7],[13.7,4,19.1]], LAKE_EDGE=30, LAKE_CALM=18, LAKE_WET=-6, LAKE_POLE=.74, LAKE_WAVE=[.0031,.00083], LAKE_TELL=.3; // km: how large the bends of a shore are, how far they stray, a shift; km of land that slopes down to a lake; km over which its large hills give way; no liquid farther out than this; sine of the latitude nearer the equator than which there is none; km, size of the waves; m of liquid that count
const lakeWay=(lat,lon)=>{ const k=Math.PI/180, c=Math.cos(lat*k); return [c*Math.cos(lon*k),Math.sin(lat*k),-c*Math.sin(lon*k)]; }, _lakeLines={};
function lakeLines(b){ return _lakeLines[b]||(_lakeLines[b]=(W=>{ const R=WORLD_SIZE[b], at=(a,o)=>lakeWay(a,o).map(v=>v*R); return {lakes:W.lakes.map(([,a,o,c,d,r])=>{ const p=at(a,o), q=at(c,d), v=q.map((x,i)=>x-p[i]); return [...p,...v,r,v[0]*v[0]+v[1]*v[1]+v[2]*v[2]]; }),isles:W.isles.map(([,a,o,r])=>[...at(a,o),r])}; })(LAKES[b])); }
/* Km inside a lake, less than 0 for land. x, y, z: km in the world's own frame, as the picture has them. */
function lakeIn(b,x,y,z){
  const W=LAKES[b]; if(!W||Math.abs(y)<LAKE_POLE*Math.hypot(x,y,z)) return -1e9; const L=lakeLines(b); let f=-1e9; for(const q of L.lakes){ const a=x-q[0], c=y-q[1], d=z-q[2], u=Math.max(0,Math.min(1,(a*q[3]+c*q[4]+d*q[5])/q[7])), e=q[6]-Math.hypot(a-u*q[3],c-u*q[4],d-u*q[5]); if(e>f) f=e; } if(f<-LAKE_EDGE-LAKE_RAG[0][1]-LAKE_RAG[1][1]) return f;
  for(const q of L.isles) f=Math.min(f,Math.hypot(x-q[0],y-q[1],z-q[2])-q[3]); for(const [s,a,o] of LAKE_RAG) f+=(reliefHills((x+o)/s,(y+o)/s,(z+o)/s)[0]*2-1)*a; return f;
}
/* How much the land there belongs to a lake, and how much of the hills is left: [0 to 1, 0 to 1]. */
const lakeShare=f=>[reliefSoft((f+LAKE_EDGE)/LAKE_EDGE),reliefSoft((f+LAKE_EDGE)/LAKE_CALM)];
/* What is left of a level of hills (relief.js): large ones go, lesser ones and old river beds stay in part. */
const lakeKeep=(l,calm)=>1-calm*(l[2]===2&&l[0]>1||l[0]>1&&l[0]<3?.6:l[0]>=3?1:0);
const lakeBed=(W,f)=>W.level+(f<0?-f*W.rise:-W.deep*(1-Math.exp(-f*W.rise/W.deep)));
/* The top of what is there, from the solid height h and how far inside a lake that is. */
const lakeTop=(b,h,f)=>f>LAKE_WET&&h<LAKES[b].level?LAKES[b].level:h;
/* Metres of liquid over the ground at a place. */
function lakeDeep(b,s){ if(!LAKES[b]) return 0; const h=groundBed(b,s); return _lakeF>LAKE_WET?Math.max(0,LAKES[b].level-h):0; }
/* Which lake a place lies on, or ''. */
function lakeName(b,s){ if(!lakeDeep(b,s)) return ''; const R=groundR(b)/1000, [x,y,z]=lakeWay(s.lat,s.lon).map(v=>v*R); let n='', best=-1e9; lakeLines(b).lakes.forEach((q,i)=>{ const a=x-q[0], c=y-q[1], d=z-q[2], u=clampA((a*q[3]+c*q[4]+d*q[5])/q[7],0,1), e=q[6]-Math.hypot(a-u*q[3],c-u*q[4],d-u*q[5]); if(e>best){ best=e; n=LAKES[b].lakes[i][0]; } }); return n; }
/* In degrees of slope, for the autopilot: it stays on land as long as there is some within reach. */
const lakeCost=(b,q)=>LAKES[b]&&lakeDeep(b,q)>LAKE_TELL?60:0;
const lakeSay=d=>d<1?'under 1 m deep':`about ${d<10?Math.round(d):Math.round(d/5)*5} m deep`;

/* --- what it is to a lander --- */
/* The pieces of a design that hold liquid out or stand in its way: [{p: from the middle of its feet, v: m³ kept dry, h: half its height, a: m² it pushes against}]. */
function lakeHull(D,low){
  const B=LANDER_BASES[D.base], C=LANDER_CABINS[D.cabin], out=[], ring=(n,r,y,v,h,a)=>{ for(let i=0;i<n;i++){ const q=(i+.5)/n*2*Math.PI; out.push({p:[r*Math.cos(q),y-low,r*Math.sin(q)],v:v/n,h,a:a/n}); } }, wide=r=>[0,45,90,135].reduce((n,a)=>n+r(a),0)/4, b=wide(B.r), c=wide(C.r); ring(8,b*.66,2.25,B.hull,.8,Math.PI*b*b); ring(4,c*.5,(3.1+C.top)/2,C.hull,(C.top-3.1)/2,Math.PI*c*c*.6);
  for(const q of landerSpread(D)) if(q.d.hull) out.push({p:[q.x,q.y-low,q.z],v:q.d.hull,h:q.d.h/2,a:q.d.w*q.d.h*.7}); return out;
}
/* Tonnes a design bears before it goes under. */
const lakeBears=(b,D)=>{ let v=0; for(const q of lakeHull(D,0)) v+=q.v; return v*LAKES[b].thick/1000; };
/* Lift and drag of the liquid on a lander that has made contact (touch.js): adds to the force F and the turning Q, and returns {F, Q, sub: how much of it is under, 0 to 1}. top: the level in its small frame. fuel: kg; it lies in the tanks of the base, lower than landerFacts() reckons, and that keeps a lander upright. */
function lakePush(b,T,B,z,F,Q,g,top,fuel){
  const W=LAKES[b], rho=W.thick; let all=0, under=0; for(const q of T.Q){ all+=q.v; const r=touchOut(B,z,ocLess(q.p,T.com)), u=clampA((top-(B.c[2]+r[2]-q.h))/(2*q.h),0,1); if(!u) continue; const k=u*u*(3-2*u), v=ocMix(B.v,ocCross(B.w,r),1), s=ocLen(v), f=ocMix([0,0,rho*q.v*g*k],v,-k*(.5*rho*q.a*s+rho*(q.v+q.a*.25)*.7)); under+=q.v*k; F=ocMix(F,f,1); Q=ocMix(Q,ocCross(r,f),1); } if(under) Q=ocMix(Q,ocCross(touchOut(B,z,[0,-T.mid,0]),[0,0,-fuel*g*under/all]),1); return {F,Q,sub:under/all};
}
/* How it lies in the end: what touchEnd() makes of one that came down in liquid, or null when it stands in the shallows as on land. */
function lakeEnd(b,B,T,tilt){
  if(!B.wet) return null; const deep=B.lake-touchHigh(b,B,B.c[0],B.c[1]), name=LAKES[b].name; if(B.sank) return {grade:'crash',why:`it was too heavy to float, and sank in the ${name}`}; if(!B.afloat&&deep<T.belly) return null; const no=(grade,why)=>({grade,why,wet:B.afloat?'float':'stand'});
  if(B.down>9) return no('crash','it hit the liquid too fast'); if(tilt>TOUCH_LEAN) return no('crash','it turned over in the liquid'); if(!B.afloat&&deep>T.deck) return no('crash',`it went under in the ${name}`); return B.down>6?no('hard','it hit the liquid hard'):no('soft','');
}
/* A design put down gently in the middle of a sea: 'floats', 'turns over' or 'sinks'. K as from groundCraft; kg of fuel, or the little that is left after most landings. */
const _lakeTried=new Map();
function lakeTry(b,K,fuel){
  if(fuel==null) fuel=Math.round(K.fuel*.15); const key=JSON.stringify([K.dry,fuel,K.design.base,K.design.cabin,K.design.parts.map(p=>[p.def,p.on,p.a,p.y,p.n])]), was=_lakeTried.get(key); if(was) return was; if(_lakeTried.size>60) _lakeTried.clear();
  const s={lat:79,lon:-250}, t=ocNow(), u=groundDir(b,s,t), p=ocTimes(u,groundR(b)+groundHigh(b,s)), S={t,p,v:ocMix(groundWind(b,p),u,-.7),nose:u,fuel,gear:false,chute:0,thr:0}; touchBegin(b,K,S); let n=0; while(!S.over&&n++<2600) touchMove(b,K,S,{nose:u,thr:0},.05); const o=S.over||{}, r=o.wet==='float'&&o.grade!=='crash'?'floats':/heavy/.test(o.why||'')?'sinks':'turns over'; _lakeTried.set(key,r); return r;
}
/* For the workshop: how this design fares on a lake, with little fuel left. */
function lakeShopSay(D){ const bot=landerRobot(D), K=Object.assign(groundCraft({design:D,eng:bot?'light':'standard',prop:bot?1:3,gear:false}),{design:D}), left=bot?300:600, r=lakeTry('titan',K,left), m=(K.dry+left)/1000; return `On a sea of Titan it ${r}. Its tanks, cabin and floats bear ${lakeBears('titan',D).toFixed(1)} t, and with its propellant nearly gone it weighs about ${m.toFixed(1)} t.${r==='floats'?'':r==='sinks'?' Floats help, or less weight.':' Floats far out from the middle keep it upright.'}`; }

/* --- the same for the picture --- */
/* uLake: level in m, or -1e6 where there is none; seconds, for the waves. uRip: km from the middle of the patch to where something came down, and seconds since. */
const lakeNumbers=b=>{ const L=lakeLines(b), f=x=>{ const s=x.toFixed(4); return /\./.test(s)?s:s+'.'; }; return `const vec4 LK_A[${L.lakes.length}]=vec4[${L.lakes.length}](${L.lakes.map(q=>`vec4(${[q[0],q[1],q[2],q[6]].map(f)})`).join(',')}); const vec4 LK_B[${L.lakes.length}]=vec4[${L.lakes.length}](${L.lakes.map(q=>`vec4(${[q[3],q[4],q[5],q[7]].map(f)})`).join(',')});`; };
/* Goes in front of relief() in the shader: lakeAt() gives km inside a lake and the way that grows. */
function lakeGLSL(){
  const b='titan', W=LAKES[b], n=W.lakes.length, f=x=>x.toFixed(4), I=lakeLines(b).isles; return `uniform vec2 uLake; float lkIn=-1e9; vec3 lkBy=vec3(0.);
${lakeNumbers(b)}
void lakeAt(vec3 p,vec3 up){ lkIn=-1e9; if(uLake.x<-1e5||abs(up.y)<${f(LAKE_POLE)}) return; for(int i=0;i<${n};i++){ vec3 a=p-LK_A[i].xyz; a-=LK_B[i].xyz*clamp(dot(a,LK_B[i].xyz)/LK_B[i].w,0.,1.); float l=length(a), e=LK_A[i].w-l; if(e>lkIn){ lkIn=e; lkBy=-a/max(l,1e-3); } } if(lkIn<${f(-LAKE_EDGE-LAKE_RAG[0][1]-LAKE_RAG[1][1])}) return;
 ${I.map(q=>`{ vec3 a=p-vec3(${q.slice(0,3).map(f)}); float l=length(a); if(l-${f(q[3])}<lkIn){ lkIn=l-${f(q[3])}; lkBy=a/max(l,1e-3); } }`).join(' ')}
 vec4 A,B; ${LAKE_RAG.map(([s,a,o])=>`hills((p+${f(o)})/${f(s)},vec3(0.),A,B); lkIn+=(A.w*2.-1.)*${f(a)}; lkBy+=A.xyz*${f(2*a/s)};`).join(' ')} }
`;
}
/* Its colour. c: the lit ground below; deep: m; u: up; day: how light it is. */
const LAKE_PAINT=`#ifdef PATCH
uniform vec3 uKB[2],uKF[2]; uniform vec4 uRip;
vec3 lakeWave(float w){ vec4 A,B; vec3 g=vec3(0.); float k=smoothstep(.5,.1,w/${LAKE_WAVE[0]}); if(k>0.){ hills(uKF[0]+vL/${LAKE_WAVE[0]}+vec3(.05,.07,.03)*uLake.y,uKB[0],A,B); g+=A.xyz*k*.017; } k=smoothstep(.5,.1,w/${LAKE_WAVE[1]}); if(k>0.){ hills(uKF[1]+vL/${LAKE_WAVE[1]}+vec3(-.11,.13,.09)*uLake.y,uKB[1],A,B); g+=A.xyz*k*.012; }
 if(uRip.w>=0.&&uRip.w<40.){ vec3 d=(vL-uRip.xyz)*1000.; float r=length(d), x=r-.85*uRip.w-1.5; g+=d/max(r,.3)*.16*exp(-uRip.w/9.)*exp(-x*x/(5.+uRip.w*.6))*cos(x*2.4); } return g; }
#endif
vec3 lake(vec3 c,float deep,vec3 u,float w,float day){ vec3 body=c*.42*exp(-deep/1.4)+vec3(.016,.0095,.0045)*day;
#ifdef PATCH
 vec3 g=lakeWave(w), n=normalize(uRot*(u-(g-u*dot(g,u)))), up=uRot*u, e=normalize(cameraPosition-vW); float s=clamp(dot(n,e),0.,1.), F=.016+.984*pow(1.-s,5.); vec3 r=reflect(-e,n); float h=max(dot(r,up),0.); vec3 sky=mix(vec3(.71,.27,.034),vec3(.30,.095,.012),smoothstep(0.,.75,h)); return body+(F*sky*(.9+.35*pow(max(dot(r,uSun),0.),6.))+pow(max(dot(r,uSun),0.),40.)*.05*vec3(1.,.6,.25))*day;
#else
 return body+vec3(.022,.009,.0015)*day;
#endif
}
`;
function lakePaints(b){ return {uLake:{value:new THREE.Vector2(LAKES[b]?LAKES[b].level:-1e6,0)}}; }
/* Where the patch lies, for the waves, and the time. p: its uniforms, o: its middle in km of the world's own frame. */
function lakeSet(q,b,o){ if(!LAKES[b]) return; const a=[o.x,o.y,o.z]; LAKE_WAVE.forEach((s,i)=>{ const c=a.map(v=>v/s), f=c.map(Math.floor); q.uKB.value[i].set(...f.map(v=>(v%1024+1024)%1024)); q.uKF.value[i].set(...c.map((v,k)=>v-f[k])); }); const t=ocNow(); q.uLake.value.y=reducedMotion()?0:t%4096; const x=worldView&&worldView.at, L=x&&x.ground&&x.body===b&&(x.lander||x.landed), since=L?lakeSince(x,t):-1; q.uRip.value.w=since; if(since>=0){ const u=groundDir(b,L.at||groundUnder(b,groundNow(L,t).p,t),t), [X,Y,Z]=groundAxes(b,t), R=groundR(b)/1000; q.uRip.value.set(ocDot(u,X)*R-a[0],ocDot(u,Z)*R-a[1],-ocDot(u,Y)*R-a[2],since); } }
/* The lander in the mirror of the liquid: its own pieces once more, upside down, drawn only where the liquid lies before them. After the ground, before the lander itself. pose: null for one that stands. */
function lakeMirror(V,m,x,t){
  const b=x.body, L=m.userData.mirror, off=()=>{ if(L&&m.userData.mirrored){ m.userData.mirrored=false; for(const q of L) q.visible=false; for(const q of m.children) q.renderOrder=0; } }; if(!LAKES[b]||!x.ground||!(m.userData.shade||[]).length) return off(); const p=ocLess(x.at(t),worldBody(b,t)), over=ocLen(p)-groundR(b)-LAKES[b].level; if(over>90||over<-6||lakeDeep(b,groundUnder(b,p,t))<LAKE_TELL) return off();
  let M=L; if(!M){ const kept=new Map(), twin=a=>{ let c=kept.get(a); if(!c){ c=a.clone(); c.blending=THREE.CustomBlending; c.blendSrc=THREE.SrcAlphaFactor; c.blendDst=THREE.OneMinusSrcAlphaFactor; c.transparent=false; c.depthFunc=THREE.GreaterDepth; c.depthWrite=false; kept.set(a,c); } return c; }; M=m.userData.mirror=m.children.filter(q=>q.isMesh&&q.geometry).map(q=>{ const k=new THREE.Mesh(q.geometry,Array.isArray(q.material)?q.material.map(twin):twin(q.material)); k.userData.of=q; k.matrixAutoUpdate=false; k.frustumCulled=false; k.renderOrder=.7; V.near.add(k); return k; }); m.userData.twins=[...kept.values()]; }
  const u=orbV(ocUnit(p)), d=m.position.clone().addScaledVector(u,-over), k=2*d.dot(u), E=new THREE.Matrix4().set(1-2*u.x*u.x,-2*u.x*u.y,-2*u.x*u.z,k*u.x,-2*u.y*u.x,1-2*u.y*u.y,-2*u.y*u.z,k*u.y,-2*u.z*u.x,-2*u.z*u.y,1-2*u.z*u.z,k*u.z,0,0,0,1), low=clampA(-d.clone().normalize().dot(u),0,1), F=(.02+.98*Math.pow(1-low,5))*.85; m.userData.mirrored=true; m.updateMatrix(); for(const c of m.userData.twins) c.opacity=F;
  for(const q of M){ const o=q.userData.of; o.renderOrder=.8; o.updateMatrix(); q.visible=m.visible&&o.visible&&low>.002; q.matrix.multiplyMatrices(E,m.matrix).multiply(o.matrix); q.matrixWorldNeedsUpdate=true; }
}
/* Seconds since the one on the screen came down in liquid, or -1. */
function lakeSince(x,t){ if(x.landed) return -1; if(groundHeld(x.lander)){ const B=worldView.land.S.body; return B&&B.wet?B.t:-1; } const W=groundWay(x.lander), q=W.pts.find(p=>p.say==='touch'); return q&&t>=q.t&&W.out&&W.out.wet?t-q.t:-1; }
