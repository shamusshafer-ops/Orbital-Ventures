/* OV-F3: the Moon landing from the pilot's seat. The flight itself lives in landing.js; this only shows it.
   Back to front: the Moon (WebGL), the live gauges (a flat canvas), then the cockpit, a picture with real holes in it.
   All three are laid out in the pixels of that picture, 2400 x 1080. Art: tools/blender/landing. */
let landView=null, landViewFailed=false;
const LAND_WINDOW=[60,40,2340,690], LAND_LOOK=48, LAND_FOV=62, LAND_EYE=4.6; // the glass; degrees the pilot looks down; metres above the feet
const landArt=()=>typeof window!=='undefined'&&window.__OV_LANDING_ART__||null;
const landViewReady=()=>!landViewFailed&&threeOK()&&!!landArt()&&openLandView();

/* --- the ground --- */
function landHeights(kind){ const A=landArt(), raw=atob(A.heights[kind]), b=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++) b[i]=raw.charCodeAt(i); const v=new DataView(b.buffer), out=new Float32Array(b.length/2), k=kind==='near'?20:4; for(let i=0;i<out.length;i++) out[i]=v.getInt16(i*2,true)/k; return out; }
function landHeightAt(V,x,z){ const M=landArt().land.map, n=M.grid.near, sp=M.span.near, u=clampA((x-M.cx+sp/2)/sp*(n-1),0,n-1.001), v=clampA((z-M.cz+sp/2)/sp*(n-1),0,n-1.001), i=Math.floor(u), j=Math.floor(v), f=u-i, g=v-j, H=V.near; return (H[j*n+i]*(1-f)+H[j*n+i+1]*f)*(1-g)+(H[(j+1)*n+i]*(1-f)+H[(j+1)*n+i+1]*f)*g; }
const LAND_GROUND_VS='varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';
const LAND_GROUND_FS=`uniform sampler2D map, soil, shade; uniform vec4 box; uniform float hole, edge, thr, t; uniform vec3 at, sunR, sunU, sunTo; varying vec2 vUv; varying vec3 vP;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float ring(float a,float n,float s){ float x=a*n, i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i+s),h1(mod(i+1.,n*6.2831853)+s),f); }
void main(){ vec2 q=abs(vP.xz-box.xy); float m=max(q.x,q.y); if(m<hole) discard; float c=texture2D(map,vUv).r;
 float d=length(vP-cameraPosition); float s1=texture2D(soil,vP.xz/61.).r/.52, s2=texture2D(soil,mat2(.8,.6,-.6,.8)*vP.xz/9.3).r/.52; c*=mix(1.,s1,.55*exp(-d/900.))*mix(1.,s2,.6*exp(-d/110.)); if(d<60.){ float s3=texture2D(soil,mat2(.28,.96,-.96,.28)*vP.xz/1.9).r/.52; c*=mix(1.,s3,.55*exp(-d/14.)); }
 vec3 r=vP-at-vec3(0.,3.,0.); vec2 uvS=.5+vec2(dot(r,sunR),dot(r,sunU))/11.; float D=max(0.,-dot(r,sunTo));
 if(uvS.x>0.&&uvS.x<1.&&uvS.y>0.&&uvS.y<1.) c*=1.-.86*textureLod(shade,uvS,log2(max(1.,D*.0093*23.))).r*exp(-D/1400.);
 vec3 col=vec3(c,c*.985,c*.955)*1.06;
 if(thr>0.){ vec2 o=vP.xz-at.xz; float R=length(o), a=atan(o.y,o.x)+3.14159265; float low=thr*smoothstep(36.,6.,at.y); float st=.45*ring(a,14.,floor(t*7.))+.35*ring(a,37.,3.+floor(t*11.))+.2*ring(a,90.,floor(t*17.)); float run=.75+.25*sin(R*.9-t*34.+st*9.); col=mix(col,vec3(.80,.78,.735),clamp(low*(.25+1.15*st)*run*smoothstep(.6,3.,R)*exp(-R/38.)*2.5,0.,.95)); }
 gl_FragColor=vec4(col,clamp((box.z-m)/edge,0.,1.)); }`;
function landGround(V,kind,order){
  const M=landArt().land.map, n=M.grid[kind], sp=M.span[kind], H=kind==='near'?V.near:landHeights(kind), P=new Float32Array(n*n*3), U=new Float32Array(n*n*2), I=new Uint32Array((n-1)*(n-1)*6); let q=0;
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i, x=(i/(n-1)-.5)*sp, z=(j/(n-1)-.5)*sp; P[k*3]=M.cx+x; P[k*3+1]=H[k]-(x*x+z*z)/3474800; P[k*3+2]=M.cz+z; U[k*2]=i/(n-1); U[k*2+1]=1-j/(n-1); if(i<n-1&&j<n-1){ I[q++]=k; I[q++]=k+n; I[q++]=k+1; I[q++]=k+1; I[q++]=k+n; I[q++]=k+n+1; } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('uv',new THREE.BufferAttribute(U,2)); g.setIndex(new THREE.BufferAttribute(I,1));
  const inner={near:0,mid:M.span.near/2-330,far:M.span.mid/2-1300}[kind], m=new THREE.ShaderMaterial({vertexShader:LAND_GROUND_VS,fragmentShader:LAND_GROUND_FS,transparent:true,uniforms:Object.assign({map:{value:V.tex(kind,1)},box:{value:new THREE.Vector4(M.cx,M.cz,sp/2,0)},hole:{value:inner},edge:{value:kind==='far'?9000:kind==='mid'?1200:320}},V.shared)});
  const o=new THREE.Mesh(g,m); o.renderOrder=order; o.frustumCulled=false; o.onBeforeRender=r=>r.clearDepth(); return o; // each finer square is laid over the coarser one
}
function landRocks(V){
  const L=landArt().land, out=[]; L.shapes.forEach((sh,k)=>{ const g0=new THREE.BufferGeometry(); g0.setAttribute('position',new THREE.BufferAttribute(new Float32Array(sh.v.map(v=>v/1000)),3)); g0.setIndex(sh.f); const g=g0.toNonIndexed(); g.computeVertexNormals(); g0.dispose(); const list=L.rocks.filter(r=>r[4]===k);
    const m=new THREE.ShaderMaterial({uniforms:V.shared,vertexShader:'varying vec3 vN, vP; void main(){ vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader:'uniform sampler2D soil; uniform vec3 sunTo; varying vec3 vN, vP; void main(){ float d=length(vP-cameraPosition); if(d>1300.) discard; float l=max(0.,dot(normalize(vN),sunTo)); float s=texture2D(soil,(vP.xz+vP.y)/5.).r/.52; float c=(.07+.72*sqrt(l))*mix(1.,s,.4); gl_FragColor=vec4(vec3(c,c*.985,c*.95),1.); }'});
    const o=new THREE.InstancedMesh(g,m,list.length), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0); list.forEach((r,i)=>{ Q.setFromAxisAngle(up,r[3]); M.compose(new THREE.Vector3(r[0],landHeightAt(V,r[0],r[1])+r[2]*.1,r[1]),Q,new THREE.Vector3(r[2],r[2],r[2])); o.setMatrixAt(i,M); }); o.frustumCulled=false; o.renderOrder=5; m.transparent=true; out.push(o); }); return out;
}
function landSky(V){
  const n=1400, P=new Float32Array(n*3), C=new Float32Array(n*3); for(let i=0;i<n;i++){ const u=landRock(i)*2-1, a=landRock(i+5000)*6.283, r=Math.sqrt(1-u*u), b=.25+.75*Math.pow(landRock(i+9000),4); P.set([r*Math.cos(a)*9e4,u*9e4,r*Math.sin(a)*9e4],i*3); C.set([b,b,b*1.02],i*3); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); const stars=new THREE.Points(g,new THREE.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,depthTest:false,depthWrite:false})); stars.renderOrder=-2; stars.frustumCulled=false; const all=new THREE.Group(); all.add(stars);
  const src=(window.__OV_TEXTURE_DATA__||{}).earth||(typeof MAP3D_TEXTURE_ASSET!=='undefined'&&MAP3D_TEXTURE_ASSET.earth); if(src){ const e=new THREE.Mesh(new THREE.SphereGeometry(1500,40,24),new THREE.ShaderMaterial({depthTest:false,uniforms:{map:{value:V.load(src)},sunTo:V.shared.sunTo},vertexShader:'varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'uniform sampler2D map; uniform vec3 sunTo; varying vec2 vUv; varying vec3 vN; void main(){ gl_FragColor=vec4(texture2D(map,vUv).rgb*(.02+1.25*max(0.,dot(normalize(vN),sunTo))),1.); }'})); e.position.set(80000,19000,21000); e.rotation.set(.3,2.2,.2); e.renderOrder=-1; e.frustumCulled=false; all.add(e); }
  return all;
}

/* --- opening and closing --- */
function openLandView(){
  if(landView) return true; const A=landArt(); let renderer=null;
  try{
    renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); renderer.outputColorSpace=THREE.LinearSRGBColorSpace; renderer.autoClear=false; // the ground comes already lit, so its colours pass straight through
    const host=document.createElement('div'); host.className='land-host'; const hud=document.createElement('canvas'), img=document.createElement('img'); img.alt=''; img.src=A.cockpit; host.append(renderer.domElement,hud,img);
    const V={scale:1,host,renderer,hud,img,g:hud.getContext('2d'),part:1,shake:0,raf:0,last:0,textures:[],t0:performance.now(),w:0,h:0};
    V.load=(src,wrap)=>{ const t=new THREE.TextureLoader().load(src); t.colorSpace=THREE.NoColorSpace; t.anisotropy=8; if(wrap) t.wrapS=t.wrapT=THREE.RepeatWrapping; V.textures.push(t); return t; }; V.tex=k=>V.load(A[k]);
    const [el,az]=A.land.sun.map(v=>v*Math.PI/180), to=new THREE.Vector3(-Math.cos(el)*Math.cos(az),Math.sin(el),-Math.cos(el)*Math.sin(az)), right=new THREE.Vector3(0,1,0).cross(to).normalize(), up=to.clone().cross(right);
    V.shared={soil:{value:V.load(A.soil,true)},shade:{value:V.tex('shadow')},sunTo:{value:to},sunR:{value:right},sunU:{value:up},at:{value:new THREE.Vector3()},thr:{value:0},t:{value:0}};
    V.near=landHeights('near'); V.scene=new THREE.Scene(); V.sky=landSky(V); V.scene.add(V.sky,landGround(V,'far',1),landGround(V,'mid',2),landGround(V,'near',3),...landRocks(V));
    V.cam=new THREE.PerspectiveCamera(LAND_FOV,3.5,.4,140000); V.down=new THREE.PerspectiveCamera(64,1,.3,140000); renderer.domElement.addEventListener('webglcontextlost',()=>{ landViewFailed=true; closeLandView(); if(_landing) showLanding(); });
    landView=V; V.cape=typeof cape3d!=='undefined'&&cape3d&&!cape3d.paused; if(V.cape) pauseCape3D(); V.raf=requestAnimationFrame(landViewFrame); return true;
  }catch(e){ try{ console.warn('Landing view unavailable',e); if(renderer) renderer.dispose(); }catch(_){} landViewFailed=true; return false; }
}
function closeLandView(){
  const V=landView; if(!V) return; landView=null; cancelAnimationFrame(V.raf); try{ landSound(V,null); V.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); if(o.isInstancedMesh) o.dispose(); }); V.textures.forEach(t=>t.dispose()); V.renderer.dispose(); V.renderer.forceContextLoss(); }catch(e){}
  try{ V.host.remove(); if(V.cape) resumeCape3D(); }catch(e){}
}
function landSound(V,s){
  const on=!!s&&!s.done&&_landing&&_landing.run; try{ if(on&&!V.sound){ V.sound=true; sfxInit(); sfxStartEngine(1,4); } if(V.sound&&on) sfxUpdateEngine(s.firing>0?.18+.55*s.firing:0,.9,0); if(V.sound&&!on){ V.sound=false; sfxEngineOff(); if(!s) sfxStop(); } }catch(e){}
}

/* --- each frame --- */
function landViewFrame(now){
  const V=landView; if(!V) return; V.raf=requestAnimationFrame(landViewFrame); const L=_landing; if(!L||!L.s||!V.host.isConnected) return; const dt=Math.min(.1,(now-(V.last||now))/1000); V.last=now;
  const w=V.host.clientWidth, h=V.host.clientHeight; if(!w||!h) return; if(dt>0&&document.hasFocus()){ V.pace=(V.pace||.017)*.95+dt*.05; V.frames=(V.frames||0)+1; if(V.frames>50&&V.pace>.021&&V.scale>.55){ V.scale=Math.max(.55,V.scale*.84); V.frames=0; V.w=0; } } // too slow to fly well: draw the Moon a little coarser
  const dpr=Math.min(2,window.devicePixelRatio||1), k=Math.min(h/1080,w/1860), ox=(w-2400*k)/2, oy=(h-1080*k)/2;
  if(V.w!==w||V.h!==h||V.dpr!==dpr){ Object.assign(V,{w,h,dpr}); V.renderer.setPixelRatio(dpr*V.scale); V.renderer.setSize(w,h); V.hud.width=w*dpr; V.hud.height=h*dpr; V.hud.style.width=w+'px'; V.hud.style.height=h+'px'; V.img.style.width=2400*k+'px'; V.img.style.height=1080*k+'px'; }
  let s=L.s; if(L.was&&!s.done&&L.run){ const m=q=>L.was[q]+(L.s[q]-L.was[q])*clampA(V.part,0,1); s=Object.assign({},s,{x:m('x'),y:m('y'),z:m('z'),tilt:m('tilt'),roll:m('roll')}); }
  const fire=s.done||!L.run?0:s.firing||0; if(s.done&&!V.ended){ V.ended=now; V.shake=s.done.grade==='soft'?5:s.done.grade==='abort'?0:s.done.grade==='hard'?22:60; try{ if(s.done.grade!=='abort'){ sfxInit(); if(s.done.grade==='crash') sfxBoom(); else sfxThunk(); } }catch(e){} } if(!s.done) V.ended=0; V.shake*=Math.exp(-dt*3.2); landSound(V,s);
  const calm=V.calm??(V.calm=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)), j=calm?0:V.shake+fire*1.5, jx=(Math.random()-.5)*j*k, jy=(Math.random()-.5)*j*k; V.img.style.left=ox+jx+'px'; V.img.style.top=oy+jy+'px';
  const g0=landHeightAt(V,s.x,s.z)*(1-clampA((s.y-15)/170,0,1)), U=landUp(s), Q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...U)), feet=new THREE.Vector3(s.x,s.y+g0,s.z); V.feet=feet; V.shared.at.value.copy(feet); V.shared.thr.value=fire; V.shared.t.value=(now-V.t0)/1000;
  const look=(cam,eye,deg,up)=>{ const a=deg*Math.PI/180, f=new THREE.Vector3(Math.cos(a),-Math.sin(a),0), u=up||new THREE.Vector3(Math.sin(a),Math.cos(a),0); cam.position.copy(eye.applyQuaternion(Q).add(feet)); cam.up.copy(u.applyQuaternion(Q)); cam.lookAt(cam.position.clone().add(f.applyQuaternion(Q))); cam.updateMatrixWorld(); };
  const R=V.renderer, view=(cam,r)=>{ const x=ox+r[0]*k, y=oy+r[1]*k, W=(r[2]-r[0])*k, H=(r[3]-r[1])*k; cam.aspect=W/H; cam.updateProjectionMatrix(); R.setViewport(x,h-y-H,W,H); R.setScissor(x,h-y-H,W,H); R.setScissorTest(true); R.setClearColor(0,1); R.clear(); V.sky.position.copy(cam.position); R.render(V.scene,cam); };
  look(V.cam,new THREE.Vector3(1.3,LAND_EYE,0),LAND_LOOK); view(V.cam,LAND_WINDOW); const P=landArt().panel.gauges; look(V.down,new THREE.Vector3(0,1.1,0),90,new THREE.Vector3(1,0,0)); view(V.down,P.down);
  const g=V.g; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,V.hud.width,V.hud.height); g.setTransform(k*dpr,0,0,k*dpr,ox*dpr,oy*dpr); landGlass(g,V,L,s); landPanel(g,V,L,s,P,now);
  if(s.done&&s.done.grade==='crash'){ const a=clampA((now-V.ended)/500,0,1); g.fillStyle=`rgba(0,0,0,${.8*a})`; g.fillRect(-400,0,3200,1080); if(!calm) for(let i=0;i<26;i++){ g.fillStyle=`rgba(200,205,210,${Math.random()*.10})`; g.fillRect(-400,Math.random()*1080,3200,1+Math.random()*4); } }
}

/* --- on the glass: where the sites are, and where the lander is going --- */
const LAND_INK='#d9e2e6', LAND_CYAN='#7bcff0', LAND_AMBER='#ffbe5a', LAND_OK='#7fdc93', LAND_BAD='#ff6a55';
const landFont=(g,px,bold)=>{ g.font=`${bold?'700 ':''}${px}px "Roboto Condensed",sans-serif`; };
function landSpot(V,x,z){ const p=new THREE.Vector3(x,landHeightAt(V,x,z),z).applyMatrix4(V.cam.matrixWorldInverse); if(p.z>-.5) return null; p.applyMatrix4(V.cam.projectionMatrix); return [LAND_WINDOW[0]+(p.x*.5+.5)*(LAND_WINDOW[2]-LAND_WINDOW[0]),LAND_WINDOW[1]+(.5-p.y*.5)*(LAND_WINDOW[3]-LAND_WINDOW[1])]; }
function landGlass(g,V,L,s){
  if(s.done) return; V.cam.matrixWorldInverse.copy(V.cam.matrixWorld).invert(); g.save(); g.beginPath(); g.rect(LAND_WINDOW[0],LAND_WINDOW[1],LAND_WINDOW[2]-LAND_WINDOW[0],LAND_WINDOW[3]-LAND_WINDOW[1]); g.clip(); g.textAlign='center';
  for(const id of Object.keys(LAND_SITES)){ const q=LAND_SITES[id], col=id==='rim'?LAND_AMBER:LAND_OK, N=12; g.strokeStyle=col; g.globalAlpha=.8; g.lineWidth=2.5; g.beginPath(); let last=null; for(let e=0;e<4;e++) for(let i=0;i<=N;i++){ const f=i/N*2-1, c=[[f,-1],[1,f],[-f,1],[-1,-f]][e], p=landSpot(V,q.x+c[0]*q.r,q.z+c[1]*q.r); if(p&&last) g.lineTo(...p); else if(p) g.moveTo(...p); last=p; } g.stroke(); g.globalAlpha=1;
    const c=landSpot(V,q.x,q.z), d=Math.hypot(q.x-s.x,q.z-s.z); if(d<q.r*.8) continue; const name=(id==='rim'?'CRATER RIM':'PLAIN')+'  '+Math.round(d)+' m', X=c?clampA(c[0],640,1760):q.x<s.x?1200:q.z>s.z?1760:640, above=c&&c[1]<60, Y=above?112:c?clampA(c[1]-26,112,638):638; landFont(g,24,true); g.lineWidth=5; g.strokeStyle='rgba(0,0,0,.7)'; const out=!c||c[1]>650||c[0]<560||c[0]>1840, txt=out?(c&&c[1]<=650?(c[0]<560?'◀ ':'▶ ')+name:(q.x<s.x-q.r?'BEHIND  ':'▼ ')+name):above?'▲ '+name:name; g.strokeText(txt,X,Y); g.fillStyle=col; g.fillText(txt,X,Y); }
  if(s.vy<-.4&&s.y>3){ const t=s.y/-s.vy, p=landSpot(V,s.x+s.vx*t,s.z+s.vz*t); if(p){ const bad=landCueDeep(L.env,s); g.lineWidth=3; for(const [c,w] of [['rgba(0,0,0,.6)',6],[bad?LAND_AMBER:LAND_CYAN,3]]){ g.strokeStyle=c; g.lineWidth=w; g.beginPath(); g.arc(p[0],p[1],15,0,7); g.moveTo(p[0]-15,p[1]); g.lineTo(p[0]-34,p[1]); g.moveTo(p[0]+15,p[1]); g.lineTo(p[0]+34,p[1]); g.moveTo(p[0],p[1]-15); g.lineTo(p[0],p[1]-27); g.stroke(); } } }
  const say=(t,y,size,col)=>{ landFont(g,size,true); const w=g.measureText(t).width+36; g.fillStyle='rgba(8,11,15,.72)'; g.fillRect(1200-w/2,y-size,w,size*1.42); g.fillStyle=col; g.fillText(t,1200,y); };
  const cue=L.run&&landingCue(L.env,s); if(cue) say(cue,150,32,LAND_AMBER); else if(L.run&&s.auto&&s.n<500) say('The autopilot has it. Press any flying key to take over.',150,26,LAND_INK); g.restore();
}
/* The pilot's one warning, for an eye that looks ahead */
function landCueDeep(env,s){
  if(s.done||s.auto) return ''; const up=env.thrust/landMass(env,s)-MOON_G; if(s.vy<-3&&s.vy*s.vy/(2*Math.max(1,s.y-3))>up*.6) return 'Sinking too fast. Hold Shift.';
  const site=s.x<LAND_SITES.plain.to&&s.z<250?LAND_SITES.plain:LAND_SITES.rim, over=(v,p,c)=>Math.abs(v)>1.4&&(s.y<60||v*v/1.4>Math.max(0,v>0?c+site.r*.65-p:p-c+site.r*.65)), a=over(s.vx,s.x,site.x), b=over(s.vz,s.z,site.z);
  if(a&&(!b||Math.abs(s.vx)>=Math.abs(s.vz))) return s.vx>0?'Going forward too fast. Lean back (S).':'Going backward too fast. Lean forward (W).'; if(b) return s.vz>0?'Sliding right too fast. Lean left (A).':'Sliding left too fast. Lean right (D).'; return s.y<25&&landLean(s)>8?'Let go to level out.':'';
}

/* --- the instruments --- */
const landGoodRate=y=>Math.min(28,1.2+y*.085); // a sink rate that is comfortable at this height
function landPanel(g,V,L,s,P,now){
  const env=L.env, on='#0a0d10', box=r=>{ g.fillStyle=on; g.fillRect(r[0]-16,r[1]-16,r[2]-r[0]+32,r[3]-r[1]+32); }, clip=(r,round,f)=>{ g.save(); g.beginPath(); if(round) g.arc((r[0]+r[2])/2,(r[1]+r[3])/2,150,0,7); else g.rect(r[0]-10,r[1]-10,r[2]-r[0]+20,r[3]-r[1]+20); g.clip(); f(r[0],r[1],r[2]-r[0],r[3]-r[1]); g.restore(); };
  const word=(t,x,y,px,col,al,bold)=>{ landFont(g,px,bold); g.textAlign=al||'center'; g.fillStyle=col||LAND_INK; g.fillText(t,x,y); }, line=(a,b,c,d,col,w)=>{ g.strokeStyle=col; g.lineWidth=w||2; g.beginPath(); g.moveTo(a,b); g.lineTo(c,d); g.stroke(); }; for(const k of Object.keys(P)) if(k!=='down') box(P[k]);
  const low=s.y<150, sink=-s.vy, side=Math.hypot(s.vx,s.vz), left=landSeconds(env,s), hover=landHover(env,s), lever=(L.hand?L.lever:s.thr*100)/100, fire=s.done?0:s.firing||0, lean=landLean(s), grade=(v,a,b)=>v<=a?LAND_OK:v<=b?LAND_AMBER:LAND_BAD;
  clip(P.thrust,false,(x,y,w,h)=>{ // thrust and propellant
    const top=y+46, H=h-108, at=v=>top+H*(1-clampA(v,0,1)); word('THRUST',x+66,y+32,20,'#9fb0b8'); word('FUEL',x+158,y+32,20,'#9fb0b8'); g.fillStyle='#1b2228'; g.fillRect(x+48,top,34,H); g.fillRect(x+146,top,30,H); g.fillStyle=LAND_AMBER; g.fillRect(x+48,at(fire),34,H*fire);
    for(let i=0;i<=10;i++) line(x+40,at(i/10),x+48,at(i/10),'#67757d',i%5?1:2); const hv=clampA(hover,0,1); g.fillStyle=LAND_CYAN; g.beginPath(); g.moveTo(x+84,at(hv)); g.lineTo(x+100,at(hv)-9); g.lineTo(x+100,at(hv)+9); g.fill(); word('HOLD',x+103,at(hv)+6,16,LAND_CYAN,'left'); line(x+42,at(lever),x+88,at(lever),'#fff',4);
    const f=clampA(left/160,0,1), c=left>45?LAND_OK:left>20?LAND_AMBER:LAND_BAD; g.fillStyle=c; g.fillRect(x+146,top+H*(1-f),30,H*f); word(Math.round(fire*100)+'%',x+66,y+h-28,26,LAND_INK,'center',true); word(Math.round(left)+' s',x+156,y+h-28,26,c,'center',true); });
  clip(P.ball,true,(x,y,w,h)=>{ // attitude
    const cx=x+w/2, cy=y+h/2, z=3.4; g.save(); g.translate(cx,cy); g.rotate(-(s.roll||0)*Math.PI/180); const p=s.tilt*z; let q=g.createLinearGradient(0,-150-p,0,-p); q.addColorStop(0,'#0c0f14'); q.addColorStop(1,'#39424d'); g.fillStyle=q; g.fillRect(-260,-700-p,520,700); g.fillStyle='#8b8880'; g.fillRect(-260,-p,520,700); line(-260,-p,260,-p,'#fff',3);
    for(let a=-60;a<=60;a+=10) if(a){ const Y=-p-a*z, W=a%20?26:48; line(-W,Y,W,Y,a>0?'#c8d2d8':'#22252a',2); if(!(a%20)) word(Math.abs(a),W+18,Y+7,18,a>0?'#c8d2d8':'#22252a'); } g.restore();
    q=g.createRadialGradient(cx-40,cy-50,20,cx,cy,150); q.addColorStop(0,'rgba(255,255,255,.13)'); q.addColorStop(.6,'rgba(0,0,0,0)'); q.addColorStop(1,'rgba(0,0,0,.72)'); g.fillStyle=q; g.fillRect(x-10,y-10,w+20,h+20); line(cx-78,cy,cx-26,cy,LAND_AMBER,6); line(cx+26,cy,cx+78,cy,LAND_AMBER,6); g.fillStyle=LAND_AMBER; g.fillRect(cx-4,cy-4,8,8); word('LEAN '+Math.round(lean)+'°',cx,y+h-26,24,low?grade(lean,8,18):LAND_INK,'center',true); });
  clip(P.tapes,false,(x,y,w,h)=>{ // height and sink rate
    const cy=y+h/2+10, span=s.y>220?200:s.y>45?50:12, px=(h/2-30)/span, step=span/4; word('HEIGHT m',x+58,y+30,19,'#9fb0b8'); word('SINK m/s',x+172,y+30,19,'#9fb0b8'); g.save(); g.beginPath(); g.rect(x-10,y+40,w+20,h-30); g.clip();
    for(let v=Math.floor((s.y-span)/step)*step;v<=s.y+span*1.2;v+=step){ if(v<0) continue; const Y=cy-(v-s.y)*px; line(x+92,Y,x+108,Y,'#8fa0a8',2); word(Math.round(v),x+86,Y+7,20,'#8fa0a8','right'); } if(s.y<span*1.3){ g.fillStyle='#6f6b63'; g.fillRect(x-10,cy+s.y*px,118,400); }
    const rs=s.y>220?40:s.y>60?16:8, ry=v=>y+56+(h-96)*clampA((v+rs*.12)/(rs*1.12),0,1); g.fillStyle='rgba(127,220,147,.30)'; g.fillRect(x+150,ry(0),20,ry(3)-ry(0)); for(let i=0;i<=4;i++){ const v=rs*i/4; line(x+142,ry(v),x+150,ry(v),'#8fa0a8',2); word(v,x+136,ry(v)+6,17,'#8fa0a8','right'); }
    const good=ry(landGoodRate(s.y)); g.fillStyle=LAND_CYAN; g.beginPath(); g.moveTo(x+150,good); g.lineTo(x+170,good-9); g.lineTo(x+170,good+9); g.fill(); const r=ry(sink), c=low?grade(sink,Math.max(3,landGoodRate(s.y)*1.2),6+s.y*.12):LAND_INK; line(x+150,r,x+226,r,c,4); word(Math.abs(s.vy).toFixed(1),x+226,r-10,28,c,'right',true); g.restore();
    g.fillStyle='#000'; g.fillRect(x-6,cy-23,100,44); g.strokeStyle=LAND_INK; g.lineWidth=2; g.strokeRect(x-6,cy-23,100,44); word(s.y<100?s.y.toFixed(1):Math.round(s.y),x+86,cy+12,34,LAND_INK,'right',true); });
  clip(P.cross,true,(x,y,w,h)=>{ // which way it is sliding, seen from above
    const cx=x+w/2, cy=y+h/2, rs=side>12?40:side>4?12:4, z=118/rs; for(const f of [1,.5]){ g.strokeStyle='#33414a'; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,118*f,0,7); g.stroke(); } line(cx-130,cy,cx+130,cy,'#33414a'); line(cx,cy-130,cx,cy+130,'#33414a'); g.fillStyle='rgba(127,220,147,.22)'; g.strokeStyle=LAND_OK; g.beginPath(); g.arc(cx,cy,Math.max(5,1.5*z),0,7); g.fill(); g.stroke();
    const c=low?grade(side,1.5,3+s.y*.08):LAND_INK, X=cx+clampA(s.vz*z,-128,128), Y=cy-clampA(s.vx*z,-128,128); line(cx,cy,X,Y,c,4); g.fillStyle=c; g.beginPath(); g.arc(X,Y,9,0,7); g.fill(); word('AHEAD',cx,y+30,17,'#7f9099'); word(rs,cx+126,cy-6,17,'#7f9099','right'); word('DRIFT '+side.toFixed(1),cx,y+h-22,25,c,'center',true); });
  clip(P.map,false,(x,y,w,h)=>{ // the approach, from above
    const z=h/2100, X=v=>x+w/2+v*z-10, Y=v=>y+h-(v+1230)*z; for(const id of Object.keys(LAND_SITES)){ const q=LAND_SITES[id], r=Math.max(7,q.r*z); g.strokeStyle=id==='rim'?LAND_AMBER:LAND_OK; g.lineWidth=2.5; g.strokeRect(X(q.z)-r,Y(q.x)-r,r*2,r*2); word(id==='rim'?'RIM':'PLAIN',X(q.z)+(id==='rim'?14:28),Y(q.x)+7,18,g.strokeStyle,'left'); }
    for(const v of [-1000,-500]) { line(x+8,Y(v),x+22,Y(v),'#46545c'); word(-v,x+28,Y(v)+6,16,'#6b7b84','left'); } const a=X(clampA(s.z,-800,800)), b=Y(clampA(s.x,-1230,850)); if(s.vy<-.4){ const t=s.y/-s.vy; line(a,b,X(s.z+s.vz*t),Y(s.x+s.vx*t),LAND_CYAN,2); } g.fillStyle='#fff'; g.beginPath(); g.moveTo(a,b-11); g.lineTo(a+8,b+8); g.lineTo(a-8,b+8); g.fill(); word('APPROACH',x+w/2+34,y+30,19,'#9fb0b8'); });
  { const r=P.down, cx=(r[0]+r[2])/2, cy=(r[1]+r[3])/2; g.save(); g.beginPath(); g.rect(r[0],r[1],r[2]-r[0],r[3]-r[1]); g.clip(); line(cx-146,cy,cx-22,cy,'rgba(123,207,240,.75)'); line(cx+22,cy,cx+146,cy,'rgba(123,207,240,.75)'); line(cx,cy-146,cx,cy-22,'rgba(123,207,240,.75)'); line(cx,cy+22,cx,cy+146,'rgba(123,207,240,.75)'); g.strokeStyle='rgba(123,207,240,.75)'; g.beginPath(); g.arc(cx,cy,22,0,7); g.stroke(); g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(r[0],r[1],152,38); word('STRAIGHT DOWN',r[0]+18,r[1]+29,18,LAND_CYAN,'left'); g.restore(); }
  const cue=landCueDeep(env,s), blink=now%600<380, lamps=[[s.auto?'AUTOPILOT':'MANUAL',s.auto?LAND_CYAN:LAND_OK,true],['SINK RATE',LAND_BAD,/^Sinking/.test(cue)&&blink],['DRIFT',LAND_AMBER,/^(Going|Sliding)/.test(cue)&&blink],['LEAN',LAND_AMBER,s.y<25&&lean>8&&blink],['LOW FUEL',LAND_BAD,left<30&&(blink||left<15)],['CONTACT',LAND_CYAN,s.y<1.7]];
  landArt().panel.lamps.forEach((r,i)=>{ const [t,c,lit]=lamps[i]; g.fillStyle=lit?c:'#15191d'; g.fillRect(r[0]-6,r[1]-6,r[2]-r[0]+12,r[3]-r[1]+16); word(t,(r[0]+r[2])/2,r[1]+26,21,lit?'#0a0d10':'#59646b','center',true); });
}

/* --- the few things that are not instruments --- */
const LAND_HELP=[['W A S D','Lean the lander, and slide that way. Let go and it levels'],['Shift','Hold for full thrust'],['Q / E','Throttle down and up. It stays where you leave it'],['H','Set the throttle to hold steady'],['X','Cut the engine']];
function showLandingDeep(asking,bonus){
  const L=_landing, s=L.s, d=s.done, p=landingPrefs(), btn=(label,run,first)=>`<button class="btn${first?' launch':''}" type="button"${first?' data-first':''} onclick="${run}">${label}</button>`, help=`<div class="land-keyhelp">${LAND_HELP.map(([k,t])=>`<b>${k}</b><span>${t}</span>`).join('')}</div>`; let card='';
  if(asking) card=`<h2>The last kilometre</h2><p>You have ${Math.round(landSeconds(L.env,s))} s of hover aboard. The plain ahead is safe. The crater rim, ${LAND_SITES.rim.x} m past it and to the right, is worth ${bonus}, with rocks all round it. Flying by hand risks the crew.</p>${help}<div class="land-ask">${btn('Fly it by hand','landingBegin(false)',true)}${btn('Practise first. Nothing counts','landingBegin(true)')}${btn('Autopilot, to the plain',"landingAuto('plain')")}${p.rim?btn('Autopilot, to the rim',"landingAuto('rim')"):'<p class="muted">Land on the rim by hand once and the autopilot can do it for you.</p>'}<button class="btn ghost" type="button" onclick="landingAlways()">Always use the autopilot</button></div>`;
  else if(d) card=`<h2>${d.grade==='soft'?'Down safely':d.grade==='hard'?'Down hard':d.grade==='abort'?'Called off':'Crashed'}</h2><p>${landingText(d)}${d.grade==='soft'&&d.zone==='rim'?` That earns ${bonus}.`:''}</p><div class="land-ask land-result">${L.practice?btn('Practise again','landingBegin(true)',true)+btn('Back to the real one','landingBack()'):btn('Continue','landingFinish()',true)}</div>`;
  else if(!L.run) card=`<h2>${L.resumed?'Where you left off':'Paused'}</h2>${L.resumed?'<p>You were in the middle of this landing. It carries on from there.</p>':''}${help}${L.env.delay?`<p>Every order takes ${L.env.delay} s to reach the lander.</p>`:''}<div class="land-ask">${btn(L.resumed?'Carry on':'Resume','landingPause()',true)}</div>`;
  const bar=asking||d?'':`<div class="land-bar">${L.run?btn('Pause (P)','landingPause()'):''}${btn('Autopilot',"landingInput('auto')")}${btn('Abort to orbit',"landingInput('abort')")}${L.practice?btn('Stop practising','landingBack()'):''}</div>`;
  activeModal=null; showModal(`<div class="land" data-landing><div id="landMount"></div>${bar}${card?`<div class="land-card">${card}</div>`:''}</div>`,'land-full'); const m=$('landMount'); if(m&&landView&&landView.host.parentNode!==m) m.appendChild(landView.host);
  try{ const f=document.querySelector('#modalBody [data-first]'); if(f) f.focus({preventScroll:true}); else if(document.activeElement) document.activeElement.blur(); }catch(e){}
}
