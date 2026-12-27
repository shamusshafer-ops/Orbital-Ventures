/* OV-W7b: the ground close up. NASA's picture of the Earth is cut into 40 x 20 tiles (tools/earth_tiles.py), 0.93 km a pixel. The 25 under the eye are kept
   in one texture that wraps round: a tile always has the same place in it, so moving on only replaces the row that fell behind. Where no tile is ready the
   picture of the whole globe shows, made from the same photograph. Everything is worked out from the camera, so any scene with the Earth in it can use it. */
const GROUND_TILE={cols:40,rows:20,px:1080,side:5,top:2600,fast:2.5}; /* top: no tiles above this height, km; fast: nor when more than this many go by in a second */
const GROUND_GLSL=`
uniform sampler2D uGround,uWet; uniform vec3 uNear; uniform float uSlot[25];
/* How much of the close picture to show here: none beyond its edge or where the tile is still to come. */
float ovNear(vec2 p){ vec2 d=p-uNear.xy; d.x-=40.0*floor(d.x/40.0+.5); int k=int(mod(floor(p.x),5.0)+.5)+5*int(mod(floor(p.y),5.0)+.5); return uNear.z*uSlot[k]*(1.0-smoothstep(1.45,1.95,max(abs(d.x),abs(d.y)))); }
`;
function groundTiles(){ return typeof window!=='undefined'&&window.OV_GROUND||null; }
/* Which tile an eye at p (in the globe's own directions) is over: x from the left edge of the picture, y from the top. */
function groundPlace(p){ const l=Math.hypot(p.x,p.y,p.z)||1; return {x:((Math.atan2(p.z,-p.x)/(2*Math.PI)+1)%1)*GROUND_TILE.cols,y:Math.acos(clampA(p.y/l,-1,1))/Math.PI*GROUND_TILE.rows,r:l}; }
/* The tiles to have there, nearest first. */
function groundWant(at){
  const T=GROUND_TILE, h=(T.side-1)/2, ci=Math.floor(at.x), cj=Math.floor(at.y), L=[]; for(let a=-h;a<=h;a++) for(let b=-h;b<=h;b++){ const j=cj+b; if(j<0||j>=T.rows) continue; const i=((ci+a)%T.cols+T.cols)%T.cols; L.push({i,j,key:i+','+j,slot:i%T.side+T.side*(j%T.side),far:Math.hypot(ci+a+.5-at.x,j+.5-at.y)}); } return L.sort((p,q)=>p.far-q.far);
}
/* Two pictures, as large as the 25 tiles: the colour, and where there is water. */
function groundTextures(renderer){
  const gl=renderer.getContext(), S=GROUND_TILE.px*GROUND_TILE.side; if(!gl.texStorage2D||gl.getParameter(gl.MAX_TEXTURE_SIZE)<S) return null; const any=gl.getExtension('EXT_texture_filter_anisotropic'), make=f=>{ const x=gl.createTexture(); renderer.state.bindTexture(gl.TEXTURE_2D,x); gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(S))+1,f,S,S); const set=(k,v)=>gl.texParameteri(gl.TEXTURE_2D,k,v); set(gl.TEXTURE_WRAP_S,gl.REPEAT); set(gl.TEXTURE_WRAP_T,gl.REPEAT); set(gl.TEXTURE_MAG_FILTER,gl.LINEAR); set(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); if(any) gl.texParameterf(gl.TEXTURE_2D,any.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(any.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return {x,t:new THREE.ExternalTexture(x)}; };
  return {gl,color:make(gl.SRGB8_ALPHA8),wet:make(gl.R8)};
}
function groundFree(G){ if(G.tex){ try{ for(const k of ['color','wet']){ G.tex.gl.deleteTexture(G.tex[k].x); G.tex[k].t.dispose(); } }catch(e){} } G.tex=null; G.own.fill(null); G.on.fill(0); G.gen++; G.busy=0; }
/* Undo the pictures away from the drawing, then put both on the card at once. */
function groundLoad(G,renderer,w,data){
  const bit=s=>{ const b=atob(s), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return createImageBitmap(new Blob([u],{type:'image/webp'})); }, gen=G.gen; G.busy++; G.own[w.slot]=w.key; G.on[w.slot]=0;
  return Promise.all(data.map(bit)).then(P=>{ if(G.gen===gen&&G.own[w.slot]===w.key) G.ready.push({w,P}); else P.forEach(p=>p.close()); }).catch(()=>{ G.bad[w.key]=1; }).finally(()=>{ if(G.gen===gen) G.busy--; });
}
function groundPut(G,renderer,{w,P}){
  if(G.own[w.slot]!==w.key||!G.tex) return P.forEach(p=>p.close()); const gl=G.tex.gl, s=renderer.state, n=GROUND_TILE.px, x=w.i%GROUND_TILE.side*n, y=w.j%GROUND_TILE.side*n, store=(k,v)=>s.pixelStorei?s.pixelStorei(k,v):gl.pixelStorei(k,v); store(gl.UNPACK_FLIP_Y_WEBGL,false); store(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); store(gl.UNPACK_ALIGNMENT,4);
  [['color',gl.RGBA],['wet',gl.RED]].forEach(([k,f],i)=>{ s.bindTexture(gl.TEXTURE_2D,G.tex[k].x); gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,f,gl.UNSIGNED_BYTE,P[i]); gl.generateMipmap(gl.TEXTURE_2D); P[i].close(); }); G.on[w.slot]=.001; /* from here it fades in */
}
/* Once a frame, just before the globe is drawn. km: how many km one unit of the globe's own size is. */
function groundStep(G,renderer,mesh,camera,km){
  const u=mesh.material.userData.earthDetail, tiles=groundTiles(), now=performance.now(), v=G.eye||(G.eye=new THREE.Vector3()); u.uNear.value.z=0; if(!tiles||!u.uReady.value||!u.uOceanOn.value) return; /* not on Low */
  mesh.worldToLocal(v.setFromMatrixPosition(camera.matrixWorld)); const at=groundPlace(v), hi=at.r*km-6371; if(!(hi<GROUND_TILE.top)) return;
  const dt=Math.min(.1,(now-(G.at||now))/1000), dx=G.last?Math.abs(((at.x-G.last.x+60)%40)-20):0, go=dt>0?Math.hypot(dx,at.y-G.last.y)/dt:0; G.speed=(G.speed||0)*.9+Math.min(go,40)*.1; G.at=now; G.last=at;
  if(!G.tex){ if(G.none) return; G.tex=groundTextures(renderer); if(!G.tex){ G.none=true; return; } u.uGround.value=G.tex.color.t; u.uWet.value=G.tex.wet.t; }
  const want=groundWant(at); if(G.ready.length) groundPut(G,renderer,G.ready.shift()); /* one a frame */
  for(const w of want){ if(G.own[w.slot]===w.key){ if(G.on[w.slot]>0) G.on[w.slot]=Math.min(1,G.on[w.slot]+dt*2.5); } else { G.on[w.slot]=0; if(G.busy<3&&G.ready.length<3&&G.speed<GROUND_TILE.fast&&tiles[w.key]&&!G.bad[w.key]) groundLoad(G,renderer,w,tiles[w.key]); } }
  u.uSlot.value.set(G.on); u.uNear.value.set(at.x,at.y,1-clampA((hi-GROUND_TILE.top*.6)/(GROUND_TILE.top*.4),0,1)); u.uFine.value=1-clampA((hi-250)/650,0,1);
}
/* Give a globe its ground. */
function groundWatch(mesh,km){
  const m=mesh&&mesh.material; if(!m||!m.userData||!m.userData.isFlightEarth||!THREE.ExternalTexture||typeof createImageBitmap!=='function') return null; const G={own:Array(25).fill(null),on:new Float32Array(25),ready:[],bad:{},busy:0,gen:0,tex:null};
  const was=mesh.onBeforeRender; mesh.onBeforeRender=(renderer,scene,camera)=>{ if(was) was(renderer,scene,camera); if(G.none) return; try{ groundStep(G,renderer,mesh,camera,km); }catch(e){ G.none=true; m.userData.earthDetail.uNear.value.z=0; try{ console.warn('ground',e); }catch(_){} } }; m.addEventListener('dispose',()=>groundFree(G)); return m.userData.ground=G;
}
