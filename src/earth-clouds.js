/* OV-W7c: clouds with height, and their shadows. The weather is worked out once for each new sky and kept as a picture of the whole globe (how high the cloud
   stands at each place, 0 to 1). The cloud layer looks down through it in steps, so near clouds hide far ones and their sunward sides are bright; the ground
   looks up through it toward the Sun, so a shadow falls beside its cloud and grows long in the evening. Making the weather again for every
   pixel of every frame would leave no time for the steps. If the card cannot keep it, the clouds of the photograph are painted on the ground. */
const WEATHER={w:8192,deep:13}; /* deep: km from the tops of the highest clouds down to their feet, a little more than in life so that it shows from orbit w: across, half that high; half as fine on Low or on a card that cannot hold it. */
const WEATHER_GLSL=`
uniform sampler2D uWeather; uniform float uWeatherOn,uCloudShift;
/* How far a step o (in Earth radii, along the ground) moves on the picture, at the place dir. */
vec2 ovSkyStep(vec3 dir,vec3 o){ float s=max(length(dir.xz),.06); vec3 e=vec3(dir.z,0.0,-dir.x)/s; return vec2(dot(o,e)/(6.2831853*s),dot(o,cross(dir,e))/3.1415927); }
/* Sunlight that reaches the ground at dir, 1 where no cloud is in the way. sun: toward the Sun, in the globe's own directions. */
float ovCloudShade(vec2 uv,vec3 dir,vec3 sun){ float up=dot(dir,sun); vec2 to=ovSkyStep(dir,(sun-dir*up)/max(up,.13)*(10.0/6371.0)); float c=texture2D(uWeather,uv+vec2(uCloudShift,0.0)+to,.5).r; return 1.0-.80*smoothstep(.10,.46,c)*smoothstep(-.02,.10,up); }
`;
const WEATHER_BAKE_FS=`uniform sampler2D uClouds; uniform float uCloudMapOn,uSeed,uCover; varying vec2 vUv;
void main(){ float a=vUv.x*6.2831853, b=(1.0-vUv.y)*3.1415927; vec3 d=vec3(-cos(a)*sin(b),cos(b),sin(a)*sin(b));
  float n=smoothstep(uCover-.02,uCover+.26,ovCloudField(d,uSeed)), p=uCloudMapOn>.5?smoothstep(.08,1.0,texture2D(uClouds,vUv).r)*.75:0.0, c=1.0-(1.0-n*.9)*(1.0-p);
  float lump=fbm(d*95.0+uSeed)*.45+fbm(d*330.0)*.35+fbm(d*900.0)*.20; /* inside a bank of cloud there are towers and hollows */
  float calm=smoothstep(.40,.62,fbm(d*11.0+uSeed*.3)); c*=mix(clamp(.62+(lump-.5)*2.1,.22,1.0)+.12,.66+(lump-.5)*.7,calm*.8); /* and some banks are smooth */
  gl_FragColor=vec4(clamp(c,0.0,1.0),0.0,0.0,1.0); }`;
const CLOUD_SHELL_VS=`varying vec2 vUv; varying vec3 vDir; varying vec3 vWN; varying vec3 vWP; varying vec3 vSunO; varying vec3 vEyeO; uniform vec3 uSun;
void main(){ vUv=uv; vDir=normalize(position); vWN=normalize(mat3(modelMatrix)*normal); vec4 wp=modelMatrix*vec4(position,1.0); vWP=wp.xyz; mat3 back=transpose(mat3(modelMatrix)); vSunO=back*uSun; vEyeO=back*(cameraPosition-wp.xyz); gl_Position=projectionMatrix*viewMatrix*wp; }`;
const CLOUD_SHELL_FS=`uniform vec3 uSun; uniform float uOpacity; varying vec2 vUv; varying vec3 vDir; varying vec3 vWN; varying vec3 vWP; varying vec3 vSunO; varying vec3 vEyeO;
void main(){
  if(uWeatherOn<.5) discard;
  vec3 D=normalize(vDir), Lo=normalize(vSunO), Vo=normalize(vEyeO), N=normalize(vWN), L=normalize(uSun); float ndl=dot(N,L), nv=max(dot(D,Vo),0.0), up=dot(D,Lo);
  vec2 uv=vUv+vec2(uCloudShift,0.0), gx=dFdx(vUv), gy=dFdy(vUv); const float deep=${(WEATHER.deep/6371).toFixed(7)};
  vec3 flatSun=Lo-D*up; float slant=length(flatSun); flatSun/=max(slant,.001);
  vec2 down=ovSkyStep(D,-(Vo-D*dot(D,Vo))/max(nv,.16)*deep), nextTo=ovSkyStep(D,flatSun*(7.0/6371.0)), sunward=ovSkyStep(D,flatSun*min(slant/max(up,.12),5.0)*deep);
  float px=length(fwidth(D))*6371.0, near=1.0-smoothstep(1.2,7.0,px), fine=0.0, fine2=0.0; vec3 P=D*6371.0;
  if(near>.01){ fine=(fbm(P/7.0)*.6+fbm(P/2.1)*.4-.5)*near; vec3 Q=P+flatSun*1.1; fine2=(fbm(Q/7.0)*.6+fbm(Q/2.1)*.4-.5)*near; } /* smaller than a pixel of the weather picture; and the same a step nearer the Sun */
  float seen=1.0, sum=0.0, glow=0.0;
  for(int i=0;i<6;i++){ /* from the top down */
    float h=1.0-(float(i)+.5)/6.0; vec2 q=uv+down*(1.0-h); float c0=textureGrad(uWeather,q,gx,gy).r, c=c0+fine*1.3*c0*(1.6-c0);
    float d=smoothstep(h*.72+.02,h*.72+.26,c); if(d<.004) continue;
    float slope=(c0-textureGrad(uWeather,q+nextTo,gx,gy).r)*2.4+(fine-fine2)*1.5*c0; /* does it lean toward the Sun or away? */
    float block=smoothstep((h+.30)*.72,(h+.30)*.72+.34,textureGrad(uWeather,q+sunward*.30,gx,gy).r), a=(1.0-exp(-d*1.15))*seen; /* and is there higher cloud between here and the Sun? */
    sum+=a; glow+=a*clamp(.60+.24*h+slope*(.35+.65*slant),.16,1.08)*(1.0-.55*block); seen-=a;
  }
  { float v=textureGrad(uWeather,uv+down,gx,gy).r, a=.34*smoothstep(.015,.26,v)*seen; sum+=a; glow+=a*.74; } /* thin veils and haze round the edges */
  if(sum<.004) discard; float bright=glow/sum;
  float lit=smoothstep(-.08,.26,ndl), band=exp(-ovSq((ndl-.03)/.13)); vec3 sunCol=mix(vec3(1.0),vec3(1.0,.55,.33),band*.85);
  vec3 col=(sunCol*bright*1.12+vec3(.09,.15,.24)*(1.0-bright))*lit+(ovNight(N)*1.25+ovDusk(ndl))*(1.0-lit)*(.55+.45*bright); /* what the Sun does not reach is lit by blue sky */
  if(uNightOn>.5) col+=vec3(1.0,.66,.34)*ovLit(texture2D(uNight,vUv,4.5).r)*.34*smoothstep(.02,-.14,ndl); /* towns light the clouds above them */
  gl_FragColor=vec4(col,clamp(sum*.97*uOpacity*smoothstep(0.0,.12,nv+.02),0.0,1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* What the picture was made from: a new one is made when any of it changes. */
const weatherWide=(renderer,u)=>u.uPhoto.value>.5&&renderer.capabilities.maxTextureSize>=WEATHER.w?WEATHER.w:WEATHER.w/2;
function weatherKey(u,wide){ return [wide,u.uShellSeed.value,u.uShellCover.value,u.uCloudMapOn.value>.5&&u.uClouds.value?u.uClouds.value.uuid:0].join('|'); }
function weatherMake(renderer,W,u,wide){
  if(W.rt&&W.rt.width!==wide) W.free();
  if(!W.rt){ W.rt=new THREE.WebGLRenderTarget(wide,wide/2,{format:THREE.RedFormat,type:THREE.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping});
    W.rt.texture.anisotropy=8; W.scene=new THREE.Scene(); W.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    W.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,fog:false,toneMapped:false,uniforms:{uClouds:u.uClouds,uCloudMapOn:u.uCloudMapOn,uSeed:u.uShellSeed,uCover:u.uShellCover},vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',fragmentShader:CINE_NOISE_GLSL+CAPE3D_CLOUD_SHELL_GLSL+WEATHER_BAKE_FS})); W.quad.frustumCulled=false; W.scene.add(W.quad); }
  const was=renderer.getRenderTarget(), shadows=renderer.shadowMap.autoUpdate; try{ renderer.shadowMap.autoUpdate=false; renderer.setRenderTarget(W.rt); renderer.render(W.scene,W.cam); }finally{ renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate=shadows; }
  u.uWeather.value=W.rt.texture; u.uWeatherOn.value=1;
}
/* Before the globe is drawn, see that its weather is there. */
function weatherWatch(earth){
  const u=earth.material.userData.earthDetail, W={key:null,rt:null,bad:false,made:0};
  W.free=()=>{ if(W.rt) W.rt.dispose(); if(W.quad){ W.quad.geometry.dispose(); W.quad.material.dispose(); } W.rt=W.quad=null; W.key=null; u.uWeatherOn.value=0; u.uWeather.value=null; };
  W.step=renderer=>{ if(W.bad) return; const wide=weatherWide(renderer,u), key=weatherKey(u,wide); if(key===W.key) return; try{ weatherMake(renderer,W,u,wide); W.key=key; W.made++; }catch(e){ W.free(); W.bad=true; try{ console.warn('weather',e); }catch(_){} } };
  earth.onBeforeRender=renderer=>W.step(renderer); earth.material.addEventListener('dispose',W.free); return earth.material.userData.weather=W;
}
