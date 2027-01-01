/* Launch site kit: places the models made in Blender (tools/blender, exported to assets/cape-models.js) in the Cape
   scene. Presentation only. Without the model file every caller keeps its older procedural geometry. */
const CAPE_KIT_BUILDING={vab:'vab',lab:'lab',admin:'admin',control:'control',prod:'prod',dome:'dome',dishes:'tracking'};
const CAPE_KIT_PAD_W=156; /* pad_base is authored for the main pad's footprint */
function capeKitData(){ return (typeof window!=='undefined'&&window.__OV_CAPE_MODELS__)||null; }
function capeKitReady(){ return !!(capeKitData()&&threeOK()); }

/* --- decode: base64 -> typed arrays, once per model --- */
const _capeKitCache={};
function capeKitBytes(s){ const b=atob(s), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; }
function capeKitModel(name){
  if(_capeKitCache[name]) return _capeKitCache[name];
  const src=capeKitData()[name]; if(!src) return null;
  const lin=v=>{ const c=v/255; return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4); }, pal=src.pal.map(h=>[lin(h>>16&255),lin(h>>8&255),lin(h&255)]), out={};
  for(const surf in src.parts){
    const p=src.parts[surf], q=new Uint16Array(capeKitBytes(p.p).buffer), nn=new Int8Array(capeKitBytes(p.q).buffer), cc=capeKitBytes(p.c), aa=capeKitBytes(p.a), ib=capeKitBytes(p.i).buffer;
    const pos=new Float32Array(p.n*3), nor=new Float32Array(p.n*3), col=new Float32Array(p.n*3);
    for(let i=0;i<p.n;i++){ const c=pal[cc[i]], a=aa[i]/255; for(let k=0;k<3;k++){ pos[i*3+k]=src.lo[k]+q[i*3+k]/65535*src.sp[k]; nor[i*3+k]=nn[i*3+k]/127; col[i*3+k]=c[k]*a; } }
    out[surf]={n:p.n,pos,nor,col,idx:p.n<65536?new Uint16Array(ib):new Uint32Array(ib)};
  }
  return (_capeKitCache[name]=out);
}
/* Merge placements [{m,x,y,z,ry,sx,sy,sz}] into one geometry per surface. */
function capeKitMerge(list){
  const by={};
  for(const pl of list){ const mdl=capeKitModel(pl.m); if(!mdl) continue; for(const surf in mdl) (by[surf]=by[surf]||[]).push([mdl[surf],pl]); }
  const out={};
  for(const surf in by){
    let nv=0, ni=0; by[surf].forEach(([g])=>{ nv+=g.n; ni+=g.idx.length; });
    const pos=new Float32Array(nv*3), nor=new Float32Array(nv*3), col=new Float32Array(nv*3), idx=nv<65536?new Uint16Array(ni):new Uint32Array(ni); let v=0, o=0, x0=1e9, y0=1e9, z0=1e9, x1=-1e9, y1=-1e9, z1=-1e9;
    for(const [g,pl] of by[surf]){
      const c=Math.cos(pl.ry||0), s=Math.sin(pl.ry||0), sx=pl.sx||pl.s||1, sy=pl.sy||pl.s||1, sz=pl.sz||pl.s||1, px=pl.x||0, py=pl.y||0, pz=pl.z||0, even=sx===sy&&sy===sz, P=g.pos, Q=g.nor, n3=g.n*3;
      for(let a=0,b=v*3;a<n3;a+=3,b+=3){ const x=P[a]*sx, z=P[a+2]*sz, X=px+x*c+z*s, Y=py+P[a+1]*sy, Z=pz-x*s+z*c; pos[b]=X; pos[b+1]=Y; pos[b+2]=Z;
        if(X<x0) x0=X; if(X>x1) x1=X; if(Y<y0) y0=Y; if(Y>y1) y1=Y; if(Z<z0) z0=Z; if(Z>z1) z1=Z;
        let nx=Q[a], ny=Q[a+1], nz=Q[a+2]; if(!even){ nx/=sx; ny/=sy; nz/=sz; const l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1); nx*=l; ny*=l; nz*=l; } nor[b]=nx*c+nz*s; nor[b+1]=ny; nor[b+2]=-nx*s+nz*c; }
      col.set(g.col,v*3); for(let i=0;i<g.idx.length;i++) idx[o+i]=g.idx[i]+v; v+=g.n; o+=g.idx.length;
    }
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('normal',new THREE.BufferAttribute(nor,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3)); geo.setIndex(new THREE.BufferAttribute(idx,1)); geo.boundingSphere=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),Math.hypot(x1-x0,y1-y0,z1-z0)/2); out[surf]=geo;
  }
  return out;
}
function capeKitPlace(group,kit,list){
  const geos=capeKitMerge(list);
  for(const surf in geos){ const mesh=new THREE.Mesh(geos[surf],kit[surf]||kit.matte), solid=!['glass','lit','lamp','beacon'].includes(surf); mesh.castShadow=solid; mesh.receiveShadow=solid; mesh.userData.kitSurface=surf; group.add(mesh); }
  return group;
}
/* One geometry for instancing: every surface drawn with the same paint. */
function capeKitSolid(name){
  const g=capeKitMerge([{m:name}]), keys=Object.keys(g); return keys.length===1?g[keys[0]]:cape3dMergeKitParts(keys.map(k=>g[k]));
}
function cape3dMergeKitParts(parts){
  let n=0; const flat=parts.map(g=>{ const f=g.toNonIndexed(); n+=f.attributes.position.count; g.dispose(); return f; }), out=new THREE.BufferGeometry();
  for(const a of ['position','normal','color']){ const arr=new Float32Array(n*3); let o=0; flat.forEach(f=>{ arr.set(f.attributes[a].array,o); o+=f.attributes[a].array.length; }); out.setAttribute(a,new THREE.BufferAttribute(arr,3)); }
  out.computeBoundingSphere(); return out;
}

/* --- surfaces --- */
/* Weathering in world space: broad tone changes, fine grain that fades with distance, rain streaks on walls. */
function capeKitWeather(material,amount,lit){
  material.onBeforeCompile=sh=>{ /* strength and window glow are uniforms, so all kit surfaces share one GPU program */
    Object.assign(sh.uniforms,plumeFire()); sh.uniforms.uKitWear={value:amount}; sh.uniforms.uKitLit={value:lit?1:0};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vKitP; varying vec3 vKitN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvKitP=(modelMatrix*vec4(transformed,1.)).xyz; vKitN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vKitP; varying vec3 vKitN; uniform float uKitWear; uniform float uKitLit; uniform vec4 uFireA,uFireB; uniform vec3 uFireC;
      float kitFire(vec4 f){ vec3 d=f.xyz-vKitP; float l=length(d), r=abs(f.w); return f.w>0.?(.18+.82*max(dot(vKitN,d/max(l,.1)),0.))/(1.+l*l/(r*r)):0.; }
      float kitH(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      float kitNoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(kitH(i),kitH(i+vec2(1,0)),f.x),mix(kitH(i+vec2(0,1)),kitH(i+vec2(1,1)),f.x),f.y); }`)
     .replace('#include <color_fragment>',`#include <color_fragment>
      { float flatness=smoothstep(.55,.85,abs(vKitN.y)); vec2 uv=flatness>.5?vKitP.xz:vec2(vKitP.x*abs(vKitN.z)+vKitP.z*abs(vKitN.x),vKitP.y);
        float px=max(length(fwidth(uv)),1e-4), broad=kitNoise(uv*.07)*.6+kitNoise(uv*.23)*.4, grain=(kitNoise(uv*1.9)-.5)*clamp(1.-px*1.2,0.,1.)+(kitNoise(uv*7.)-.5)*clamp(1.-px*5.,0.,1.);
        float streak=(1.-flatness)*smoothstep(.55,.95,kitNoise(vec2(uv.x*1.1,uv.y*.035)))*clamp(1.-px*.7,0.,1.);
        diffuseColor.rgb*=1.+uKitWear*((broad-.5)*1.5+grain*.8-streak*.9); }`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n if(uKitLit>.5) totalEmissiveRadiance*=.35+.95*kitH(floor(vKitP.xz*.23)+floor(vKitP.y*.24)*7.);\n totalEmissiveRadiance+=diffuseColor.rgb*uFireC*(kitFire(uFireA)+kitFire(uFireB)); /* the fire of a launch */');
  };
  material.customProgramCacheKey=()=>'ov-kit'; return material;
}
function capeKitMaterials(){
  const std=(o,w,lit)=>capeKitWeather(new THREE.MeshStandardMaterial(Object.assign({vertexColors:true},o)),w,lit);
  return { matte:std({roughness:.92,metalness:0},.2), steel:std({roughness:.42,metalness:.72},.3), paint:std({roughness:.46,metalness:.08},.16),
    glass:std({roughness:.2,metalness:.6},.1), lit:std({roughness:.22,metalness:.55,emissive:0xffcf8a,emissiveIntensity:0},.1,true),
    lamp:new THREE.MeshStandardMaterial({color:0xfff6e0,emissive:0xffedc8,emissiveIntensity:.1,roughness:.4}), beacon:new THREE.MeshStandardMaterial({color:0xb3281a,emissive:0xff2a14,emissiveIntensity:.3,roughness:.4}),
    prop:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.25}), leaf:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0}),
    gravel:capeKitWeather(new THREE.MeshStandardMaterial({color:0xb9a988,roughness:1}),.5), line:new THREE.MeshStandardMaterial({color:0xe8e4d6,roughness:.85}), yellow:new THREE.MeshStandardMaterial({color:0xd9ab35,roughness:.85}), wire:new THREE.MeshStandardMaterial({color:0x596063,roughness:.6,metalness:.5}) };
}
/* A small painted sky gives metal and glass something to reflect. Site surfaces only: the vehicle and the globes are lit as before. */
function capeKitEnvironment(renderer,root){
  if(!root||typeof THREE.PMREMGenerator!=='function') return null;
  const sc=new THREE.Scene(), geo=new THREE.SphereGeometry(50,32,24), col=new Float32Array(geo.attributes.position.count*3), c=new THREE.Color(), a=new THREE.Color(), P=geo.attributes.position;
  const stop=[[-1,0x6d7050],[-.04,0x98997a],[0,0xf3eee2],[.2,0xcfdade],[1,0x7fa6c4]];
  for(let i=0;i<P.count;i++){ const y=P.getY(i)/50; let k=1; while(k<stop.length-1&&y>stop[k][0]) k++; const s=stop[k-1], e=stop[k]; c.set(s[1]).lerp(a.set(e[1]),Math.max(0,Math.min(1,(y-s[0])/(e[0]-s[0])))); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; }
  geo.setAttribute('color',new THREE.BufferAttribute(col,3)); sc.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  const sun=new THREE.Mesh(new THREE.SphereGeometry(4,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(9,8,6.4)})); sun.position.set(22,26,-30); sc.add(sun);
  const gen=new THREE.PMREMGenerator(renderer), tex=gen.fromScene(sc,.03).texture, mats=new Set();
  (root.userData.siteObjects||[]).forEach(o=>o.traverse&&o.traverse(n=>{ (Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{ if(m&&m.isMeshStandardMaterial&&!(root.userData.terrainMaterial===m)) mats.add(m); }); }));
  root.userData.siteEnv=tex; if(root.userData.site) Object.values(root.userData.site.materials.detail).forEach(m=>mats.add(m)); /* repairs and new halls use these later */
  if(root.userData.kit) Object.values(root.userData.kit).forEach(m=>mats.add(m)); /* the pad's service structure is rebuilt with these */
  mats.forEach(m=>{ m.envMap=tex; m.envMapIntensity=.8; m.needsUpdate=true; }); gen.dispose(); geo.dispose();
  root.userData.envMaterials=[...mats]; return tex;
}

/* --- pads --- */
function capeKitPad(g,d,materials){
  const kit=materials.kit, s=d.footprint.x/CAPE_KIT_PAD_W, deck=CAPE3D_PAD_DECK_Y*s, lx=-28*s, list=[{m:'pad_base',s}], put=(m,x,y,z,o)=>list.push(Object.assign({m,x:x*s,y,z:z*s,s},o||{}));
  put('lox_sphere',-108,0,-52); put('lox_sphere',-108,0,52,{ry:0}); put('blockhouse',-112,0,24,{ry:Math.PI});
  for(const p of [[-60,-52],[60,-52],[-60,52],[60,52]]){ const dx=-28-p[0], dz=-p[1], l=Math.hypot(dx,dz); put('flood_mast',p[0],deck,p[1],{ry:Math.atan2(dz/l,-dx/l)}); }
  capeKitPlace(g,kit,list); capeKitFence(g,materials,118*s,89*s,s);
  g.userData.padDeck=deck; g.userData.padLaunchX=lx; g.userData.padScale=s;
  const profile=d.type==='rivalpad'||d.key!=='pad'?cape3dVehicleDetailProfile({totalH:150,maxW:18}):cape3dCurrentVehicleDetailProfile();
  capeKitPadStructure(g,materials,profile,null);
}
function capeKitFence(g,materials,hx,hz,s){
  const b=cape3dBatch(), F=materials.detail.fence, gate=(x,z)=>(z<0&&Math.abs(x-48*s)<22)||(z>0&&Math.abs(x+28*s)<18)||(x<0&&Math.abs(z)<7);
  for(const [ax,az,bx,bz] of [[-hx,-hz,hx,-hz],[hx,-hz,hx,hz],[hx,hz,-hx,hz],[-hx,hz,-hx,-hz]]){ const n=Math.round(Math.hypot(bx-ax,bz-az)/6); let prev=null;
    for(let i=0;i<=n;i++){ const x=ax+(bx-ax)*i/n, z=az+(bz-az)*i/n; if(gate(x,z)){ prev=null; continue; } b.box(.2,2.8,.2,F,x,1.4,z); if(prev){ const l=Math.hypot(x-prev[0],z-prev[1]), r=Math.atan2(x-prev[0],z-prev[1]); for(const y of [.4,1.5,2.7]) b.box(.07,.07,l,F,(x+prev[0])/2,y,(z+prev[1])/2,r); } prev=[x,z]; } }
  b.flush(g,false);
}
/* Mount, gantry or tower, arms and lightning masts, sized to the vehicle standing there. size: {h, half} measured from the mesh. */
function capeKitPadStructure(g,materials,profile,size){
  const old=g.getObjectByName('cape3d_pad_structure'); if(old){ old.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); g.remove(old); }
  const kit=materials.kit, s=g.userData.padScale||1, deck=g.userData.padDeck, lx=g.userData.padLaunchX, h=(size&&size.h)||profile.height*s, half=Math.max(1.5,(size&&size.half)||profile.width*.5*s), st=new THREE.Group(); st.name='cape3d_pad_structure'; g.userData.padClass=profile.kind;
  const fixed=[], ms=Math.max(.62,Math.min(2.6,(half*2+2)/12)); fixed.push({m:'mount',x:lx,y:deck,z:0,sx:ms,sy:1,sz:ms}); st.userData.moving=[];
  if(profile.rail){
    const k=Math.max(.75,Math.min(1.9,(h+7)/44)), gantry=new THREE.Group(); capeKitPlace(gantry,kit,[{m:'gantry',sx:Math.min(k,1.2),sy:k,sz:Math.min(k,1.2)}]); gantry.position.set(lx+half+14.6*Math.min(k,1.2),deck,0); st.add(gantry); st.userData.moving.push({o:gantry,kind:'roll',x0:gantry.position.x,by:16});
  }else{
    const n=Math.max(4,Math.min(30,Math.ceil((h+12)/(12*s)))), reach=profile.kind==='superheavy'?17:profile.kind==='heavy'?14:11, tx=lx+half+(reach+7)*s;
    for(let i=0;i<n;i++) fixed.push({m:'tower_section',x:tx,y:deck+i*12*s,z:0,s}); fixed.push({m:'tower_top',x:tx,y:deck+n*12*s,z:0,s});
    const arms=Math.max(2,profile.armCount); for(let i=0;i<arms;i++){ const y=deck+4+h*(.3+.58*i/Math.max(1,arms-1)), pivot=new THREE.Group(); capeKitPlace(pivot,kit,[{m:'arm',sx:reach/14*s*.97,sy:s,sz:s}]); pivot.position.set(tx-7*s,y,(i%2?-3.6:3.6)*s*0); st.add(pivot); st.userData.moving.push({o:pivot,kind:'swing',by:(i%2?-1:1)*1.35}); }
    if(profile.deluge) fixed.push({m:'water_tower',x:-112*s,y:0,z:-19*s,ry:Math.PI,s});
  }
  const spots=profile.lightningMasts===3?[[-61,-34],[-61,32],[61,-34]]:profile.lightningMasts===2?[[-61,-34],[61,-34]]:[[61,-34]], H=Math.max(52*s,h*1.42+16), tops=[];
  for(const p of spots){ const k=Math.max(.6,Math.min(1.5,H/100)); fixed.push({m:'lightning_mast',x:p[0]*s,y:deck,z:p[1]*s,sx:k,sy:H/100,sz:k}); tops.push([p[0]*s,deck+H*.985,p[1]*s]); }
  capeKitPlace(st,kit,fixed);
  /* catenary ground wires from mast to mast and down to the skirts */
  const wire=(a,b,sag)=>{ const pts=[]; for(let i=0;i<=12;i++){ const f=i/12; pts.push(new THREE.Vector3(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f-sag*4*f*(1-f),a[2]+(b[2]-a[2])*f)); } st.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,.14,4),kit.wire)); };
  tops.forEach((t,i)=>{ if(tops.length>1&&i<tops.length-(tops.length===2?1:0)) wire(t,tops[(i+1)%tops.length],H*.05); wire(t,[Math.sign(t[0])*92*s,1,Math.sign(t[2])*84*s],H*.03); });
  st.userData.retract=0; g.add(st); return st;
}
/* The stand follows the vehicle: called when the scene is built and whenever a flight installs a different rocket. */
function capeKitFitPad(root,vehicleSource){
  const kit=root&&root.userData.kit, rocket=root&&root.userData.launchRocket, g=root&&root.getObjectByName&&root.getObjectByName('cape3d_pad'); if(!kit||!rocket||!g||!g.userData.padScale) return false;
  const y=rocket.rotation.x, box=new THREE.Box3().setFromObject(rocket), h=Math.max(8,rocket.userData.fullHeight||box.max.y-box.min.y), half=Math.max(1.5,Math.min(40,(rocket.userData.maxRadius||((box.max.z-box.min.z)*.5))));
  let methane=false; try{ const src=vehicleSource||cape3dCurrentVehicleSpec(); methane=!!(src.stages||[]).some(q=>String(q.eng||'').includes('methalox')); }catch(e){}
  const shape=vehicleSource?buildVehicleShape(vehicleSource):cape3dCurrentVehicleShape(), profile=cape3dVehicleDetailProfile(shape,{methane}), key=[profile.kind,Math.round(h),Math.round(half*2)].join('|');
  if(g.userData.fitKey===key) return true; g.userData.fitKey=key; if(root.userData.groundSmoke) root.userData.groundSmoke.trench=true; root.userData.padStructure=capeKitPadStructure(g,root.userData.kitMaterials,profile,{h,half}); return true;
}

/* --- buildings --- */
function capeKitFacility(g,d,materials){
  const name=CAPE_KIT_BUILDING[d.type]; if(!name) return false;
  const kit=materials.kit, front=capeWorldPoint(0,ISO_AV).z>=d.position.z?0:Math.PI, list=[{m:name,ry:front,sy:d.type==='vab'?d.height/143:1}];
  if(d.type!=='dishes'&&d.type!=='dome') cape3dBox(g,d.footprint.x*1.26,1.4,d.footprint.z*1.26,materials.apron,0,.1-.65,0,false);
  if(d.type==='dishes'){ g.userData.dishHeads=[]; for(const x of [-42,0,42]){ const c=Math.cos(front), s=Math.sin(front), px=x*c-12*s, pz=-x*s-12*c; list.push({m:'dish_base',x:px,y:1.4,z:pz,ry:front}); const head=new THREE.Group(); const bowl=new THREE.Group(); capeKitPlace(head,kit,[{m:'dish_fork'}]); capeKitPlace(bowl,kit,[{m:'dish_head'}]); bowl.position.y=6.5; head.add(bowl); head.userData.bowl=bowl; head.position.set(px,15.8,pz); g.add(head); g.userData.dishHeads.push(head); } }
  capeKitPlace(g,kit,list); return true;
}

/* --- roads: lane lines on the tarmac, and a crawlerway of two gravel tracks with a grass median --- */
function capeKitRoads(g,materials){
  const kit=materials.kit, b=cape3dBatch();
  for(const r of cape3dRoadPlan()){
    const dx=r[1].x-r[0].x, dz=r[1].z-r[0].z, len=Math.hypot(dx,dz); if(len<1) continue; const ry=Math.atan2(dx,dz), ux=dx/len, uz=dz/len, at=(t,o)=>[r[0].x+ux*t+uz*o,r[0].z+uz*t-ux*o];
    if(r[3]==='crawler'){ for(const o of [-8,8]){ const p=at(len/2,o); b.box(9.5,.3,len+16,kit.gravel,p[0],.16,p[1],ry); } continue; }
    for(const o of [-1,1]){ const p=at(len/2,o*(r[2]/2-.5)); b.box(.22,.04,len,kit.line,p[0],.38,p[1],ry); }
    for(let t=4;t<len-4;t+=9){ const p=at(t+2,0); b.box(.24,.04,4,kit.yellow,p[0],.38,p[1],ry); }
  }
  b.flush(g,false);
}
/* On the 3D site the crawlerway leaves the open high bay, passes north of Production, then rejoins the 2D route. */
function capeKitCrawlerRoute(route){
  const at=k=>{ const b=ISO_BUILDINGS.find(q=>q.key===k); return capeWorldPoint(b.gx,b.gy); }, v=at('mfg'), p=at('prod'), a=route[0], b=route[1], P=(x,z)=>({x,y:0,z}), jx=p.x+193, jz=a.z+(b.z-a.z)*(jx-a.x)/(b.x-a.x);
  return [P(v.x,v.z-42),P(v.x+172,v.z-42),P(p.x-118,p.z-96),P(p.x+126,p.z-96),P(jx,jz),...route.slice(1)];
}
/* Street lighting: a slim mast with a flat lamp head. */
function capeKitStreetLamp(g,kit,x,z,side){
  cape3dMeshInto(g,new THREE.CylinderGeometry(.12,.24,11,8),kit.wire,x,5.5,z); cape3dMeshInto(g,new THREE.BoxGeometry(3.2,.16,.16),kit.wire,x+side*1.5,10.9,z); return cape3dMeshInto(g,new THREE.BoxGeometry(1.5,.18,.6),kit.lamp,x+side*3.2,10.8,z);
}
function cape3dMeshInto(g,geo,mat,x,y,z){ const m=cape3dMesh(geo,mat,x,y,z,false); g.add(m); return m; }
/* The crawler-transporter waits on the crawlerway outside the assembly building. */
function capeKitCrawler(g,materials){
  const r=cape3dRoadPlan().find(x=>x[3]==='crawler'); if(!r) return; const dx=r[1].x-r[0].x, dz=r[1].z-r[0].z, l=Math.hypot(dx,dz), t=Math.min(.6,134/l);
  capeKitPlace(g,materials.kit,[{m:'crawler',x:r[0].x+dx*t,y:.3,z:r[0].z+dz*t,ry:Math.atan2(-dz,dx)}]);
}
function capeKitInstances(g,kit,name,list,label,tint){
  if(!list.length) return; const im=new THREE.InstancedMesh(capeKitSolid(name),kit.prop,list.length), m=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), p=new THREE.Vector3(), s=new THREE.Vector3(1,1,1), c=new THREE.Color();
  list.forEach((t,i)=>{ q.setFromAxisAngle(up,t.rot); m.compose(p.set(t.x,.3,t.z),q,s); im.setMatrixAt(i,m); if(tint){ const k=tint(i); c.setRGB(k[0],k[1],k[2]); im.setColorAt(i,c); } });
  im.castShadow=true; im.receiveShadow=true; im.name=label; im.computeBoundingSphere(); g.add(im);
}

/* --- lights and motion --- */
function capeKitPadLights(root,d,main){
  const g=root.getObjectByName('cape3d_'+d.key), kit=root.userData.kit, lamps=[]; if(!g||!g.userData.padScale) return lamps; const s=g.userData.padScale, deck=g.userData.padDeck, fixture={material:kit.lamp};
  if(main){ for(const p of [[-60,-52],[60,52]]){ const l=new THREE.SpotLight(0xfff0d2,0,420,.62,.7,2); l.position.set(d.position.x+p[0],deck+27,d.position.z+p[1]); l.target.position.set(d.position.x-28,deck+34,d.position.z); root.add(l); root.add(l.target); lamps.push({light:l,fixture,boost:15000,day:0}); } }
  const l=new THREE.PointLight(0xffdca6,0,230,2); l.position.set(d.position.x-6*s,deck+30,d.position.z+24*s); root.add(l); lamps.push({light:l,fixture,boost:main?2600:3600,day:0}); return lamps;
}
function capeKitTick(root,t,night,sunA,launching,dt,still){
  const u=root&&root.userData; if(!u||!u.kit) return;
  if(u.envMaterials){ const e=.05+Math.min(1,sunA)*.85; if(Math.abs((u.envLevel||0)-e)>.01){ u.envLevel=e; u.envMaterials.forEach(m=>{ m.envMapIntensity=e; }); } }
  u.kit.lit.emissiveIntensity=Math.pow(night,1.8)*1.5; u.kit.beacon.emissiveIntensity=.25+night*(still?1.6:(Math.sin(t*2.6)>.1?3.4:.35));
  capeDishesTurn(u.dishHeads,t,dt,still);
  const st=u.padStructure; if(st){ const goal=launching?1:0; let r=st.userData.retract||0; r=still?goal:r+Math.max(-dt/6,Math.min(dt/2.6,goal-r)); st.userData.retract=r; const e=r*r*(3-2*r);
    st.userData.moving.forEach(m=>{ if(m.kind==='roll') m.o.position.x=m.x0+m.by*e; else m.o.rotation.y=m.by*e; }); }
  (u.steam||[]).forEach((sp,i)=>{ const f=((t*.05+i*.137)%1+1)%1, b=sp.userData; sp.visible=!launching; sp.position.set(b.x+f*16,b.y+f*30,b.z+f*7); sp.scale.setScalar(7+f*24); sp.material.opacity=Math.sin(f*Math.PI)*.2*(.25+sunA*.75); });
}
function capeKitSteam(root,points){
  if(!points||!points.length) return; const tx=cape3dPlumeTexture(), g=new THREE.Group(); g.name='cape3d_steam'; root.userData.steam=[];
  points.forEach(p=>{ for(let k=0;k<3;k++){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,color:0xf4f7f8,transparent:true,opacity:0,depthWrite:false})); sp.userData=p; g.add(sp); root.userData.steam.push(sp); } }); root.add(g);
}
