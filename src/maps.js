/* ---------- OV-X7e, step 4: measured ground ----------
   The real heights of the Moon, Mars and Mercury, of Venus, and of the halves of Pluto and Charon that were seen, as lasers, radar and stereo pictures measured them (LOLA, MOLA, MESSENGER, Magellan, New Horizons; USGS, public domain). Where nobody has looked, the map itself holds invented hills (tools/maps/fill.py and pack.js). tools/maps/ makes assets/ground-map-<world>.js from the files of the USGS.
   A world has one map all over, a dot every two to four km, and sharper tiles round its named places, whose dots lie on the same grid 2 to 16 times as fine and which must not lie over one another. What is smaller than a dot still comes from relief.js.
   Between the dots runs a smooth curve through nine of them. The sum is written twice, as in relief.js: mapAt() for the flight and MAP_GLSL for the picture. Change both or neither.
   Without the file of a world its ground is the invented one, everywhere: ask mapOf(b). Nothing is saved, no random numbers. */
const MAP_FAR=300000, _maps={}; // m: how far the ground under the eye reaches on a world with a map
/* Packed heights: each from its three neighbours before it, the difference in as few bits as its surroundings are rough. step: metres in one count. */
function mapReader(text,w,h,step){
  const s=atob(text), n=s.length, O=new Float32Array(w*h), A=new Float64Array(16).fill(8), N=new Float64Array(16).fill(1); let at=0, hold=0, have=0;
  const more=()=>{ while(have<=24){ hold|=(at<n?s.charCodeAt(at):0)<<(24-have); at++; have+=8; } };
  let up=new Int32Array(w+1), row=new Int32Array(w+1), y=0; /* so many rows more; true when all are there */ const go=rows=>{ for(const end=Math.min(h,y+rows);y<end;y++){ let W=y?up[1]:0, NW=W; for(let x=0;x<w;x++){ const T=y?up[x+1]:W, dg=Math.abs(W-NW)+Math.abs(T-NW), c=dg<8?dg:dg<64?8+(dg>>3):15, p=!y?W:NW>=(W>T?W:T)?(W<T?W:T):NW<=(W<T?W:T)?(W>T?W:T):W+T-NW; let k=0; while(k<20&&N[c]*(1<<k)<A[c]) k++;
      more(); let q=Math.clz32(~hold); if(q>=16){ hold<<=16; have-=16; more(); q=hold>>>12; hold<<=20; have-=20; } else { hold<<=q+1; have-=q+1; more(); if(k){ q=q<<k|hold>>>32-k; hold<<=k; have-=k; } }
      const e=q&1?-(q+1>>1):q>>1, v=p+e; A[c]+=q; if(++N[c]>64){ A[c]/=2; N[c]/=2; } row[x+1]=v; O[y*w+x]=v*step; NW=T; W=v; } const z=up; up=row; row=z; } return y>=h; }; return {O,go};
}
const mapUnpack=(...a)=>{ const R=mapReader(...a); R.go(1e9); return R.O; };
/* Toward a pole the dots of a row crowd together, and the steps in which heights are packed would show as streaks there. Each row is evened out over as much ground as a dot covers at the equator. */
function mapRound(d,w,h){ const o=new Float64Array(w); for(let y=0;y<h;y++){ const n=Math.min(w/2-1,Math.floor(.75/Math.sin((y+.5)/h*Math.PI))); if(n<1) continue; const at=y*w; for(let k=0;k<2;k++){ let s=0; for(let x=-n;x<=n;x++) s+=d[at+(x+w)%w]; for(let x=0;x<w;x++){ o[x]=s/(2*n+1); s+=d[at+(x+n+1)%w]-d[at+(x-n+w)%w]; } for(let x=0;x<w;x++) d[at+x]=o[x]; } } }
/* The map of a world, unpacked the first time it is asked for: {W, H, k, km: a dot in km, high, low, d: heights, tiles}. */
function mapOf(b){
  if(_maps[b]!==undefined) return _maps[b]; const Z=typeof window!=='undefined'&&window.__OV_GROUND_MAPS__&&window.__OV_GROUND_MAPS__[b]; if(!Z) return null; /* asked again later: the file may still come */
  let M=null; try{ const r=_mapReads[b]||mapReader(Z.d,Z.w,Z.h,Z.step), d=r.O; r.go(1e9); delete _mapReads[b]; mapRound(d,Z.w,Z.h); let high=-1e9, low=1e9; for(let i=0;i<d.length;i++){ if(d[i]>high) high=d[i]; if(d[i]<low) low=d[i]; } M={W:Z.w,H:Z.h,k:Z.k,km:2*Math.PI*WORLD_SIZE[b]/Z.w,d,tiles:Z.tiles.map(T=>({id:T.id,x:T.x,y:T.y,w:T.w,h:T.h,edge:Math.floor(Math.min(T.w,T.h)*.18),z:T.d,step:T.step,d:null}))}; for(const T of Z.tiles) high=Math.max(high,T.high); M.high=high; M.low=low; }catch(e){ console.warn('Map',b,e); } return _maps[b]=M;
}
/* After the page has loaded the maps are unpacked bit by bit, a few thousandths of a second at a time, so that nothing stands still when one is needed. */
const _mapReads={}; function mapWarm(list,was){
  const Z=window.__OV_GROUND_MAPS__||{}, b=list.find(q=>Z[q]&&_maps[q]===undefined); if(!b) return; const z=Z[b], r=_mapReads[b]||(_mapReads[b]=mapReader(z.d,z.w,z.h,z.step)), t=performance.now(), slice=was?clampA((t-was)*.2,7,150):7; /* on a slow machine, in larger pieces */ let done=false; while(!done&&performance.now()-t<slice) done=r.go(8); if(done) mapOf(b); const now=performance.now(); setTimeout(()=>mapWarm(list,now),done?200:12);
}
if(typeof window!=='undefined'&&window.addEventListener&&typeof performance!=='undefined') window.addEventListener('load',()=>setTimeout(()=>mapWarm(['moon','mars','mercury','venus','pluto','charon']),2500));
const mapTile=T=>T.d||(T.d=mapUnpack(T.z,T.w,T.h,T.step));
/* The curve through the nine dots round (u, v). x runs round the world; past a pole it goes on down the other side. */
function mapCurve(d,w,h,u,v,ball){
  const i=Math.floor(u+.5), j=Math.floor(v+.5), f=u-i, g=v-j, X=[.5*(.5-f)*(.5-f),.75-f*f,.5*(.5+f)*(.5+f)], Y=[.5*(.5-g)*(.5-g),.75-g*g,.5*(.5+g)*(.5+g)]; let H=0; for(let n=0;n<3;n++){ let y=j+n-1, turn=0; if(ball){ if(y<0){ y=-1-y; turn=w/2; } else if(y>=h){ y=2*h-1-y; turn=w/2; } } let r=0; for(let m=0;m<3;m++){ let x=i+m-1; if(ball) x=((x+turn)%w+w)%w; r+=X[m]*d[y*w+x]; } H+=Y[n]*r; } return H;
}
/* What a mission left behind stands on the real ground, where there is a map. */
const mapStand=(b,p,t)=>mapOf(b)?groundHighAt(b,p,t):0;
/* The usual height of the land for some 100 km round a point: from one of the small copies. */
function mapUsual(b,p,t){ const M=mapOf(b), L=mapPicture(b,()=>mapTexture(M.d,M.W,M.H)).mipmaps, C=L[Math.min(5,L.length-1)], [X,Y,Z]=groundAxes(b,t), lon=Math.atan2(ocDot(p,Y),ocDot(p,X))/(2*Math.PI)+.5, lat=.5-Math.asin(clampA(ocDot(p,Z)/ocLen(p),-1,1))/Math.PI; return mapCurve(C.data,C.width,C.height,lon*C.width-.5,lat*C.height-.5,true); }
const mapSoft=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
/* How much of a tile counts at its dot (x, y): all of it inside, nothing at its edge. */
const mapShare=(T,x,y)=>mapSoft((Math.min(x,y,T.w-1-x,T.h-1-y)-2)/T.edge);
/* Metres over the smooth ball at a place in km of the world's own frame. _tileOn is how much a sharp tile had to say there. */
let _tileOn=0;
function mapAt(b,x,y,z){
  const M=mapOf(b), lon=Math.atan2(-z,x)/(2*Math.PI)+.5, lat=.5-Math.atan2(y,Math.hypot(x,z))/Math.PI; _tileOn=0; let H=mapCurve(M.d,M.W,M.H,lon*M.W-.5,lat*M.H-.5,true); const T=mapTileAt(M,lon,lat); if(T){ const [u,v]=mapIn(M,T,lon,lat); _tileOn=mapShare(T,u,v); if(_tileOn>0) H+=(mapCurve(mapTile(T),T.w,T.h,u,v,false)-H)*_tileOn; } return H;
}
const mapIn=(M,T,lon,lat)=>{ const W=M.W*M.k; let u=lon*W-.5-T.x; u-=Math.round((u-T.w/2)/W)*W; return [u,lat*M.H*M.k-.5-T.y]; };
function mapTileAt(M,lon,lat){ for(const T of M.tiles){ const [u,v]=mapIn(M,T,lon,lat); if(u>2&&v>2&&u<T.w-3&&v<T.h-3) return T; } return null; }

/* --- the same for the picture --- */
/* The textures are read dot by dot, so nothing is rounded on the way. Each has smaller copies for a look from afar. */
function mapTexture(d,w,h){
  const L=[{data:d,width:w,height:h}]; while(L.length<9&&w%2===0&&h%2===0&&w>8&&h>8){ const a=L[L.length-1].data, W=w/2, H=h/2, o=new Float32Array(W*H); for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const i=2*y*w+2*x; o[y*W+x]=(a[i]+a[i+1]+a[i+w]+a[i+w+1])/4; } L.push({data:o,width:w=W,height:h=H}); }
  const t=new THREE.DataTexture(d,L[0].width,L[0].height,THREE.RedFormat,THREE.FloatType); t.internalFormat='R32F'; t.mipmaps=L; t.generateMipmaps=false; t.minFilter=THREE.NearestMipmapNearestFilter; t.magFilter=THREE.NearestFilter; t.unpackAlignment=4; t.needsUpdate=true; t.userData.levels=L.length; return t;
}
let _mapNone=null; const _mapTextures={};
const mapPicture=(key,make)=>_mapTextures[key]||(_mapTextures[key]=make());
/* uMs: dots round, dots from pole to pole, radius in km (0: no map), smaller copies. uTs: the same for the tile, in fine dots: how many times as fine (0: none), width, height, edge. uTo: its corner. uMc: the middle of the patch: the dot it lies on, and how far past it. uTc: the same in the tile. uMa: cosine and sine of its latitude, its distance from the axis and its height over the equator, km. uMe: cosine and sine of its longitude. uDatum: metres that the picture takes off. */
const MAP_GLSL=`uniform highp sampler2D uReal, uSharp; uniform vec4 uMs, uTs, uMa, uMc, uTc; uniform vec3 uTo; uniform vec2 uMe; uniform float uDatum;
float msoft(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float mdot(highp sampler2D m,ivec2 p,ivec2 n,bool ball,int l){ if(ball){ if(p.y<0){ p.y=-1-p.y; p.x+=n.x/2; } else if(p.y>=n.y){ p.y=2*n.y-1-p.y; p.x+=n.x/2; } p.x=((p.x%n.x)+n.x)%n.x; } else p=clamp(p,ivec2(0),n-1); return texelFetch(m,p,l).r; }
/* The curve through nine dots: its height in z, its slope by dots in xy. b: a dot, f: how far past it. */
vec3 mcurve(highp sampler2D m,ivec2 b,vec2 f,ivec2 n,bool ball,int l){ vec2 e=floor(f+.5); b+=ivec2(e); f-=e; vec3 X=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x)), Y=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y)), Xb=vec3(f.x-.5,-2.*f.x,f.x+.5), Yb=vec3(f.y-.5,-2.*f.y,f.y+.5), s=vec3(0.); for(int j=0;j<3;j++){ vec3 r=vec3(mdot(m,b+ivec2(-1,j-1),n,ball,l),mdot(m,b+ivec2(0,j-1),n,ball,l),mdot(m,b+ivec2(1,j-1),n,ball,l)); s+=vec3(Y[j]*dot(r,Xb),Yb[j]*dot(r,X),Y[j]*dot(r,X)); } return s; }
/* Between two copies, for dots w times as wide as they are. */
vec3 mlook(highp sampler2D m,vec4 c,vec2 d,ivec2 n,bool ball,float w,float levels){ float q=clamp(log2(max(w,1e-3))+.6,0.,levels-1.), a=floor(q), k=q-a; vec3 s=vec3(0.); for(int i=0;i<2;i++){ float g=i==0?1.-k:k; if(g<=.001) continue; float z=exp2(a+float(i)); int l=int(a)+i, y=1<<l; ivec2 b=ivec2(c.xy), o; o=ivec2(floor(vec2(b)/z)); vec2 f=(vec2(b-o*y)+c.zw+d+.5)/z-.5; vec3 h=mcurve(m,o,f,n/y,ball,l); s+=g*vec3(h.xy/z,h.z); } return s; }
/* Height in km in w, its slope in xyz. p: from the middle of the patch, or from the middle of the world. share: how much the sharp tile has to say. */
vec4 mapped(vec3 p,float w,vec3 up,out float share){ share=0.; if(uMs.z<=0.) return vec4(0.); float a,b; vec4 c=vec4(0.);
#ifdef PATCH
 /* from the middle of the patch, whose dot is known exactly: a graphics card could not tell metres apart in an angle */
 float out_=p.x*uMe.x-p.z*uMe.y, east=-p.x*uMe.y-p.z*uMe.x, h=uMa.z+out_, r=length(vec2(h,east)), dr=(2.*uMa.z*out_+out_*out_+east*east)/max(r+uMa.z,1e-4); a=atan(east,h); b=atan(p.y*uMa.x-dr*uMa.y,r*uMa.x+(uMa.w+p.y)*uMa.y); c=uMc;
#else
 a=atan(-p.z,p.x)+3.14159265; b=atan(p.y,length(p.xz))-1.57079633; c=vec4(0.,0.,-.5,-.5);
#endif
 float A=uMs.x/6.2831853, B=-uMs.y/3.14159265, cl=max(length(up.xz),1e-4), dotkm=uMs.z/A; vec2 d=vec2(a*A,b*B); vec3 s=mlook(uReal,c,d,ivec2(uMs.xy),true,w/dotkm,uMs.w), E=vec3(up.z,0.,-up.x)/cl, N=vec3(-up.y*up.x/cl,cl,-up.y*up.z/cl);
#ifdef PATCH
 if(uTs.x>0.){ float k=uTs.x; vec2 q=uTc.xy+uTc.zw+d*k; float e=min(min(q.x,q.y),min(uTs.y-1.-q.x,uTs.z-1.-q.y)); share=msoft((e-2.)/uTs.w)*smoothstep(1.2,.4,w/dotkm); if(share>0.){ vec3 f=mlook(uSharp,uTc,d*k,ivec2(uTs.yz),false,w/dotkm*k,uTo.z); f.xy*=k; s=mix(s,f,share); } }
#endif
 return vec4((E*s.x*A/(uMs.z*cl)+N*s.y*B/uMs.z)*.001,s.z*.001); }
`;
/* What a world gives its picture. Without a map: nothing, and nothing is taken off. */
function mapPaints(b){
  if(!_mapNone){ _mapNone=new THREE.DataTexture(new Float32Array(1),1,1,THREE.RedFormat,THREE.FloatType); _mapNone.internalFormat='R32F'; _mapNone.needsUpdate=true; } const M=mapOf(b), v=(...a)=>({value:new THREE.Vector4(...a)}), t=M&&mapPicture(b,()=>mapTexture(M.d,M.W,M.H)); return {uReal:{value:t||_mapNone},uSharp:{value:_mapNone},uMs:M?v(M.W,M.H,WORLD_SIZE[b],t.userData.levels):v(0,0,0,0),uTs:v(0,0,0,0),uMa:v(1,0,0,0),uMc:v(0,0,0,0),uTc:v(0,0,0,0),uTo:{value:new THREE.Vector3()},uMe:{value:new THREE.Vector2(1,0)},uDatum:{value:0}};
}
/* Where the patch lies: o in km of the world's own frame. */
function mapSet(q,b,o){
  const M=mapOf(b); if(!M) return; const r=Math.hypot(o.x,o.z), lon=Math.atan2(-o.z,o.x), lat=Math.atan2(o.y,r), u=(lon/(2*Math.PI)+.5)*M.W-.5, v=(.5-lat/Math.PI)*M.H-.5, i=Math.round(u), j=Math.round(v), T=mapTileAt(M,lon/(2*Math.PI)+.5,.5-lat/Math.PI)||mapTileNear(M,u,v); q.uMc.value.set(i,j,u-i,v-j); q.uMa.value.set(Math.cos(lat),Math.sin(lat),r,o.y); q.uMe.value.set(Math.cos(lon),Math.sin(lon));
  if(!T){ q.uTs.value.set(0,0,0,0); return; } const t=mapPicture(b+'|'+T.id,()=>mapTexture(mapTile(T),T.w,T.h)), [a,c]=mapIn(M,T,lon/(2*Math.PI)+.5,.5-lat/Math.PI), m=Math.round(a), n=Math.round(c); q.uSharp.value=t; q.uTs.value.set(M.k,T.w,T.h,T.edge); q.uTc.value.set(m,n,a-m,c-n); q.uTo.value.set(T.x,T.y,t.userData.levels);
}
/* The nearest tile that the patch may still reach. */
function mapTileNear(M,u,v){ let best=null, far=MAP_FAR/1000/M.km; for(const T of M.tiles){ const cx=(T.x+T.w/2)/M.k, cy=(T.y+T.h/2)/M.k, c=Math.cos((.5-v/M.H)*Math.PI), d=Math.hypot((((u-cx)%M.W+M.W*1.5)%M.W-M.W/2)*c,v-cy)-T.h/2/M.k; if(d<far){ far=d; best=T; } } return best; }
