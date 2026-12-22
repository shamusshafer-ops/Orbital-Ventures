/* Keeps 3D play free of shader-compile stalls (2026-12-21). Presentation only.
   three.js builds a new GPU program whenever a material's settings OR the number of lights in the scene changes, and the
   first draw with an unfinished program blocks the page. So: the light count never changes, each program is cheap to
   build, and everything a flight will need is built in the background while the player is still on the site. */

/* Point lights as a real loop: three.js pastes the loop body once per light, which the Windows GPU compiler is slow on.
   Same maths, same pixels; lights that contribute nothing at a pixel are skipped. */
function tuneThreeShaders(T){
  const C=T&&T.ShaderChunk, src=C&&C.lights_fragment_begin; if(!src||src.includes('OV_POINT_LOOP')) return false;
  const a=src.indexOf('#pragma unroll_loop_start',src.indexOf('PointLight pointLight;')), end='#pragma unroll_loop_end', b=src.indexOf(end,a); if(a<0||b<0||!src.slice(a,b).includes('NUM_POINT_LIGHTS')) return false;
  const old=src.slice(a,b+end.length), loop=`#if NUM_POINT_LIGHT_SHADOWS == 0 /* OV_POINT_LOOP */
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		if ( directLight.visible ) { RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
	}
	#else
	${old}
	#endif`;
  try{ C.lights_fragment_begin=src.slice(0,a)+loop+src.slice(b+end.length); }catch(e){ return false; }
  return true;
}

/* Effect lights (engine glow, explosions, reentry) come and go. Each is a plain marker that carries the light's settings;
   a fixed bank of real lights is moved onto the brightest visible markers just before a frame is drawn. */
const CAPE3D_FX_LIGHTS=3, _cape3dFxMarkers=[];
function cape3dFxLight(color,intensity,distance,decay){
  const o=new THREE.Object3D(); o.isFxLight=true; o.color=new THREE.Color(color); o.intensity=intensity; o.distance=distance||0; o.decay=decay==null?2:decay; _cape3dFxMarkers.push(o); return o;
}
function cape3dFxBank(scene){ const bank=[]; for(let i=0;i<CAPE3D_FX_LIGHTS;i++){ const l=new THREE.PointLight(0xffffff,0,100,2); l.name='cape3d_fx_light'; scene.add(l); bank.push(l); } return bank; }
function cape3dPickFxLights(markers,scene,n){
  const lit=[]; for(const m of markers){ if(!(m.intensity>0)) continue; let o=m, on=true; while(o&&on){ on=o.visible; if(o===scene) break; o=o.parent; } if(on&&o===scene) lit.push(m); }
  return lit.sort((a,b)=>b.intensity-a.intensity).slice(0,n);
}
function cape3dSyncFxLights(c){
  if(!c||!c.fxBank) return; if(_cape3dFxMarkers.length>40) for(let i=_cape3dFxMarkers.length-1;i>=0;i--){ let o=_cape3dFxMarkers[i]; while(o.parent) o=o.parent; if(o!==c.scene) _cape3dFxMarkers.splice(i,1); }
  const on=cape3dPickFxLights(_cape3dFxMarkers,c.scene,c.fxBank.length);
  c.fxBank.forEach((l,i)=>{ const m=on[i]; if(!m){ l.intensity=0; return; } m.updateWorldMatrix(true,false); l.position.setFromMatrixPosition(m.matrixWorld); l.color.copy(m.color); l.intensity=m.intensity; l.distance=m.distance; l.decay=m.decay; });
}

/* Build programs without blocking, hidden objects included. Resolves when all are ready, or after `limit` ms. (three's own
   compileAsync stops with an error if any material has no program yet, so readiness is polled here.) */
function gpuCompile(renderer,scene,camera,limit){
  if(!renderer||typeof renderer.compile!=='function') return Promise.resolve(false);
  try{ renderer.compile(scene,camera); }catch(e){ return Promise.resolve(false); }
  const until=Date.now()+(limit||15000), gl=renderer.getContext(); let parallel=null, fence=null;
  try{ parallel=gl.getExtension('KHR_parallel_shader_compile'); if(!parallel&&gl.fenceSync){ fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0); gl.flush(); } }catch(e){}
  /* Firefox has no readiness query and blocks when asked about an unfinished program. A fence queued behind the builds can be
     watched without blocking. */
  return new Promise(done=>{ const look=()=>{ let ready=true; try{ ready=fence?gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED:(renderer.info.programs||[]).every(p=>!p||!p.isReady||p.isReady()); }catch(e){} if(ready||Date.now()>until){ if(fence) try{ gl.deleteSync(fence); }catch(e){} done(ready); } else setTimeout(look,16); }; setTimeout(look,fence?30:0); });
}
/* During ascent the site fades out, which makes solid materials transparent. three.js builds a separate program for the
   solid case; drawing solids with blending switched off looks the same and lets one program serve both. */
function cape3dShareSolid(scene){
  let n=0; scene.traverse(o=>{ if(!o.material) return; (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m&&!m.transparent&&m.blending===THREE.NormalBlending&&!m.alphaToCoverage){ m.userData=m.userData||{}; m.userData.capeSolid=true; m.blending=THREE.NoBlending; n++; } }); }); return n;
}
/* While the first programs build, the canvas stays out of the page: Firefox stops the whole page to show a canvas whose
   work is still queued. A short note stands in for it. */
function cape3dOpeningNote(c,on){
  const dom=c.renderer.domElement; dom.style.display=on?'none':'block';
  if(!on){ if(c.note){ c.note.remove(); c.note=null; } return; }
  const host=dom.parentNode; if(!host||c.note) return; c.note=document.createElement('div'); c.note.className='cape3d-opening'; c.note.setAttribute('role','status'); c.note.textContent='Preparing the launch site…'; host.appendChild(c.note);
}
/* Plume, vapour and heat-shimmer shaders belong to each rocket and are thrown away with it, so every new rocket would build
   them again. One hidden copy of each keeps the program alive. */
function cape3dKeepPrograms(c){
  const keep=c.keep||(c.keep=new THREE.Group()), have=new Set(keep.children.map(m=>m.material.fragmentShader)); keep.name='cape3d_kept_programs'; keep.visible=false;
  const add=o=>{ const m=o.material; if(!m||!m.isShaderMaterial||have.has(m.fragmentShader)) return; have.add(m.fragmentShader); const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,uniforms:m.uniforms,defines:Object.assign({},m.defines),transparent:m.transparent,depthWrite:m.depthWrite,depthTest:m.depthTest,side:m.side,blending:m.blending,fog:m.fog})); mesh.visible=false; keep.add(mesh); };
  if(c.root.userData.launchRocket) c.root.userData.launchRocket.traverse(add);
  for(const make of [cape3dVaporCone,()=>{ const h=cape3dHeatShimmer(); return h&&h.mesh; }]) try{ const o=make(); if(o) add(o); }catch(e){}
  if(!keep.parent) c.scene.add(keep);
}
/* A newly installed rocket. Only a head start: whatever goes wrong here, the flight carries on and draws as usual. */
function cape3dWarmVehicle(c){ try{ if(!c||!c.scene||!c.renderer) return false; cape3dShareSolid(c.scene); gpuCompile(c.renderer,c.scene,c.camera); return true; }catch(e){ return false; } }
/* Once the site is up: the ascent sky, which is otherwise created at the first launch. */
async function cape3dWarm(c){
  if(!c||c.warmed) return; c.warmed=true; try{ if(!c.skyDome) c.skyDome=cape3dLaunchSkyDome(c.scene); }catch(e){} cape3dShareSolid(c.scene); await gpuCompile(c.renderer,c.scene,c.camera);
  try{ const cv=$('flightCanvas'); if(cv&&typeof animState!=='undefined'&&!animState) cv.getContext('webgl',FLIGHT_GL_OPTIONS); }catch(e){} /* the flight view's own canvas takes a quarter second to set up in Firefox */
}
/* A new map or outpost scene: build its programs first, then start its loop. `raf` holds -1 while waiting, so nothing else
   starts the loop; pausing sets it to 0, which cancels the wait. */
function gpuOpenThen(view,live,loop){
  if(view.raf&&view.raf!==-1) cancelAnimationFrame(view.raf); view.raf=-1; const scene=view.scene; view.renderer.domElement.style.display='none';
  gpuCompile(view.renderer,scene,view.camera,6000).then(()=>{ view.renderer.domElement.style.display='block'; if(live()===view&&view.raf===-1&&view.scene===scene){ view.raf=0; loop(); } });
}
