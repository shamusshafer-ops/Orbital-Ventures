/* OV-W7c: the weather picture: when it is made, how large, and where a shadow falls. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':JSON.stringify(extra)); };
const fs=require('fs'), path=require('path'), root=[process.cwd(),path.join(process.cwd(),'..')].find(d=>fs.existsSync(path.join(d,'assets'))), R=f=>fs.readFileSync(path.join(root,'src',f),'utf8');

/* --- when it is made --- */
{ const had=globalThis.THREE; let targets=[], freed=0; class T{ constructor(w,h,o){ Object.assign(this,{width:w,height:h,o,texture:{}}); targets.push(this); } dispose(){ freed++; } } class N{ constructor(){ this.geometry={dispose(){}}; this.material={dispose(){}}; } add(){} }
  globalThis.THREE={WebGLRenderTarget:T,Scene:N,OrthographicCamera:N,PlaneGeometry:N,ShaderMaterial:N,Mesh:N};
  try{
    const u={uShellSeed:{value:3},uShellCover:{value:.5},uCloudMapOn:{value:0},uClouds:{value:null},uPhoto:{value:1},uWeather:{value:null},uWeatherOn:{value:0}}; let gone=null; const earth={material:{userData:{earthDetail:u},addEventListener:(n,f)=>{ gone=f; }}};
    let at='screen', drawn=0, fail=false; const gl={capabilities:{maxTextureSize:16384},shadowMap:{autoUpdate:true},getRenderTarget:()=>at,setRenderTarget:t=>{ at=t; },render:()=>{ if(fail) throw new Error('lost'); drawn++; }};
    const W=weatherWatch(earth), draw=()=>earth.onBeforeRender(gl); draw(); draw(); draw(); check('one sky is made once, however many frames are drawn',drawn===1&&W.made===1&&u.uWeatherOn.value===1&&u.uWeather.value===targets[0].texture); check('the screen is given back',at==='screen'&&gl.shadowMap.autoUpdate===true);
    u.uShellSeed.value=9; draw(); check('a new sky makes a new one, in the same place',drawn===2&&targets.length===1); u.uClouds.value={uuid:'a'}; u.uCloudMapOn.value=1; draw(); draw(); check('and so does the photograph, once it is there',drawn===3);
    check('fine as a rule',targets[0].width===8192&&targets[0].height===4096); u.uPhoto.value=0; draw(); check('half that on Low, and the old one is freed',targets[1].width===4096&&freed===1&&u.uWeatherOn.value===1); u.uPhoto.value=1; gl.capabilities.maxTextureSize=4096; draw(); check('and on a card that cannot hold more',targets.length===2);
    const kept=console.warn; console.warn=()=>{}; fail=true; u.uShellSeed.value=11; draw(); const d=drawn; draw(); console.warn=kept; check('if it cannot be made, the painted clouds come back and it is not tried again',W.bad&&u.uWeatherOn.value===0&&at==='screen'&&drawn===d); check('it goes with its globe',typeof gone==='function'&&gone===W.free);
  }finally{ if(had===undefined) delete globalThis.THREE; else globalThis.THREE=had; } }

/* --- where a shadow falls: the sums of ovSkyStep, with the picture laid on the ball as three.js does --- */
{ const dir=(lat,lon)=>{ const u=(lon+180)/360*2*Math.PI, v=(90-lat)/180*Math.PI; return [-Math.cos(u)*Math.sin(v),Math.cos(v),Math.sin(u)*Math.sin(v)]; }, uv=d=>[((Math.atan2(d[2],-d[0])/(2*Math.PI))+1)%1,1-Math.acos(d[1])/Math.PI], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const step=(d,o)=>{ const s=Math.max(Math.hypot(d[0],d[2]),.06), e=[d[2]/s,0,-d[0]/s]; return [dot(o,e)/(2*Math.PI*s),dot(o,cross(d,e))/Math.PI]; }; let worst=0;
  for(const [la,lo] of [[0,10],[45,-80],[-60,130],[70,5]]) for(const [p,q] of [[.001,0],[0,.001],[-.001,.001]]){ const a=dir(la,lo), b=dir(la+p*57.3,lo+q*57.3), o=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], s=step(a,o), A=uv(a), B=uv(b); worst=Math.max(worst,Math.abs(A[0]+s[0]-B[0]),Math.abs(A[1]+s[1]-B[1])); }
  check('a step over the ground lands in the right place on the picture',worst<3e-6,worst); check('the shader has the same sums',WEATHER_GLSL.includes('vec3(dir.z,0.0,-dir.x)/s')&&WEATHER_GLSL.includes('dot(o,e)/(6.2831853*s),dot(o,cross(dir,e))/3.1415927')); }

/* --- in the scenes --- */
{ const em=cape3dEarthMaterial.toString(); check('the ground looks up at the clouds the layer draws',em.includes('ovCloudShade(vUv')&&CLOUD_SHELL_FS.includes('textureGrad(uWeather')&&cape3dCloudShell.toString().includes('uWeather:u.uWeather')); check('no cloud is painted on the ground as well',em.includes('if(uWeatherOn>.5) c=0.0')); check('no glint in the shade',em.includes('*sunny*sunny'));
  check('the ground tiles leave the weather alone',/if\(was\) was\(renderer,scene,camera\)/.test(groundWatch.toString())); check('a launch makes its sky before the globe is seen',/space<=\.001&&em\.userData\.weather\) em\.userData\.weather\.step/.test(R('render.js'))); check('weather is not worked out again for every pixel',!CLOUD_SHELL_FS.includes('ovCloudField')&&!em.includes('ovCloudField')); }

console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
