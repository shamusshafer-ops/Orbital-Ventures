/* ---------- OV-G8: the ready-made modules, modelled ----------
   The ten modules a station or base can be built of, their docking port and their solar wing are Blender models (tools/blender/landing/outpost_kit.py -> assets/outpost-kit.js), in metres, lying along x. Without that file, and in the flat view, the plain shapes of render.js stand in, so keep both.
   readyModule() draws one; what it takes up and where its ports are is still said by assembly3dPortPose() in render.js, and nothing here changes that.
   kitSkin() gives flat coloured kit materials the look of what they are: quilted cloth, creased foil, brushed metal. It is worked out from the place on the part, in metres, so it needs no picture. No random numbers; nothing in the simulation depends on any of it. */
const outpostKitArt=()=>typeof window!=='undefined'&&window.__OV_OUTPOST_KIT__||null;
const KIT_SKINS={cloth:1,white:1,light:1,suit:1,mli:5,foil:2,amber:2,copper:2,alu:3,silver:3,steel:3,grey:3,soil:4}; // 1 cloth, 2 foil, 3 metal, 4 ground, 5 a blanket of thin layers
const KIT_SKIN_GLSL=`varying vec3 vKit;
float kh(vec3 p){ p=fract(p*vec3(.1031,.1130,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float kn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }
/* creases: where the nearest two of some scattered points are equally far */
float kc(vec3 p){ vec3 i=floor(p), f=fract(p); float a=9., b=9.; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++) for(int z=-1;z<2;z++){ vec3 g=vec3(float(x),float(y),float(z)), o=vec3(kh(i+g),kh(i+g+17.3),kh(i+g+41.7))-f+g; float d=dot(o,o); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
vec3 kbump(vec3 n, float h){ vec3 p=-vViewPosition, dx=dFdx(p), dy=dFdy(p), a=cross(dy,n), b=cross(n,dx); float d=dot(dx,a); vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b); return normalize(abs(d)*n-g); }`;
const KIT_SKIN_HIGH={1:`float h=kn(vKit*3.1)*.030+kn(vKit*9.)*.010*near1; h+=(sin(vKit.x*420.)*sin((vKit.y+vKit.z)*420.))*.0006*near2;`,2:`float h=kc(vKit*6.5)*.020*near1+kn(vKit*4.)*.016;`,3:`float h=kn(vKit*vec3(2.,2.,2.))*.006+kn(vKit*vec3(8.,160.,160.))*.0009*near2;`,5:`float h=kc(vKit*4.3)*.030+kc(vKit*13.)*.007*near1+kn(vKit*6.)*.018;`,4:`float h=kn(vKit*9.)*.05+kn(vKit*31.)*.016*near1;`};
const KIT_SKIN_LOOK={1:`diffuseColor.rgb*=.93+.12*kn(vKit*1.3+7.)-.05*kn(vKit*14.)*near1;`,2:`diffuseColor.rgb*=.80+.40*kn(vKit*5.);`,3:`diffuseColor.rgb*=.90+.17*kn(vKit*2.2+3.);`,5:`diffuseColor.rgb*=.84+.24*kn(vKit*2.6+5.)-.08*kn(vKit*17.)*near1;`,4:`diffuseColor.rgb*=.72+.5*kn(vKit*12.);`};
/* m: a MeshStandardMaterial of a kit, in metres. name: what the kit calls it. */
function kitSkin(m,name){
  const k=KIT_SKINS[name]; if(!k||m.userData.skin) return m; m.userData.skin=k; const was=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ if(was) was(s,r); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vKit;').replace('#include <begin_vertex>','#include <begin_vertex>\nvKit=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+KIT_SKIN_GLSL).replace('#include <color_fragment>',`#include <color_fragment>\nfloat kitW=length(fwidth(vKit)), near1=1.-smoothstep(.02,.09,kitW), near2=1.-smoothstep(.0015,.005,kitW); ${KIT_SKIN_LOOK[k]}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{ ${KIT_SKIN_HIGH[k]} normal=kbump(normal,h*(1.-smoothstep(.06,.22,kitW))); }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.82+.36*kn(vKit*${k===3?'3.5':'5.'})),.05,1.);`); };
  m.customProgramCacheKey=()=>'kitskin'+k; return m;
}
let _outpostMats=null;
function outpostMats(){
  if(_outpostMats) return _outpostMats; return _outpostMats=outpostKitArt().mats.map(([n,r,g,b,rough,metal])=>{ const m=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(r,g,b),roughness:rough,metalness:Math.min(.42,metal),side:THREE.DoubleSide}); if(n==='clear'){ m.transparent=true; m.opacity=.16; m.depthWrite=false; m.roughness=.06; m.metalness=.2; } if(n==='glow'){ m.emissive.setRGB(.95,.42,.85); m.emissiveIntensity=1.5; } if(n==='lamp'){ m.emissive.setRGB(1,.9,.7); m.emissiveIntensity=.9; } if(n==='red') m.emissive.setRGB(.06,.004,.002); return kitSkin(m,n); });
}
/* One piece of the kit, in the units of the scene. */
function outpostPiece(id){ const K=outpostKitArt(); if(!K||!K.parts[id]) return null; const o=new THREE.Mesh(landGeo(K.parts[id]),outpostMats()); o.scale.setScalar(MOD_SCALE); o.castShadow=o.receiveShadow=true; return o; }
/* A ready-made module as it was built, without its ports and wings; null where there is no model for it, or it stands where it was not made for. */
const READY_GROUND=['isru_plant','reactor_pad','hab_dome','rover_garage'];
function readyModule(d,mode){ if(d.design||!outpostKitArt()||READY_GROUND.includes(d.id)&&mode!=='base') return null; const o=outpostPiece('mod_'+d.id); if(!o) return null; o.userData.info='module:'+d.id; const g=new THREE.Group(); g.add(o); return g; }
/* A port at `face`, opening along `axis`; r: its radius in the scene. */
function outpostPort(face,axis,r){ const o=outpostPiece('port'); if(!o) return null; o.position.copy(face); o.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),axis); const k=r/.38; o.scale.set(MOD_SCALE,MOD_SCALE*k,MOD_SCALE*k); return o; }
/* A wing of w by h in place of a flat panel, its hinge at x = -w/2. */
function outpostLeaf(w,h,kind){ const o=outpostPiece(kind==='hab'?'leaf_mir':'leaf'); if(!o) return null; o.scale.set(w/7,MOD_SCALE,h/2.1); o.position.x=-w/2; const g=new THREE.Group(); g.add(o); return g; }
/* The finer hulls for modules of one's own take the place of those of station_kit.py (k: the kit they join). What is bare metal on them goes by the names that the chosen material colours (partSkinned). */
function outpostHulls(k){ const K=outpostKitArt(); if(!K) return; const mats=k.mats.slice(), at=K.mats.map(m=>{ const n={alu:'silver',steel:'grey'}[m[0]]||m[0], i=mats.findIndex(q=>q[0]===n); return i>=0?i:mats.push(m)-1; }); k.mats=mats; for(const id in K.parts) if(/^hull_/.test(id)) k.parts[id]=Object.assign({},K.parts[id],{g:K.parts[id].g.map(([a,n,m])=>[a,n,at[m]])}); }
