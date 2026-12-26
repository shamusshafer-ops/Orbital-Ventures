/* OV-P1: the flight model. A rocket flown from the pad by forces alone, to orbit or back to the ground.
   Nothing here reads the game, the screen or the clock, so the file runs anywhere. Kilograms, metres, seconds, newtons, pascals.
   The Earth is round and turns, and the air turns with it. The flight stays in one plane; of the Earth's turning, only the part
   along that plane counts. Not modelled: the Earth's bulge, wind, lift, and the rocket's own rotation (it points where it is told). */
const FM_MU=3.986004418e14, FM_RE=6371000, FM_SPIN=7.2921159e-5, FM_G0=9.80665, FM_P0=101325, FM_R=287.053, FM_GAMMA=1.4;

/* --- the air: US Standard Atmosphere 1976 to 86 km, then its density table --- */
const FM_LAYERS=[[0,288.15,-.0065],[11000,216.65,0],[20000,216.65,.001],[32000,228.65,.0028],[47000,270.65,0],[51000,270.65,-.0028],[71000,214.65,-.002]]; // geopotential m, K, K per m
const FM_LAYER_P=(()=>{ const p=[FM_P0]; for(let i=1;i<FM_LAYERS.length;i++){ const [h,T,L]=FM_LAYERS[i-1], d=FM_LAYERS[i][0]-h; p.push(p[i-1]*(L?Math.pow(1+L*d/T,-FM_G0/(FM_R*L)):Math.exp(-FM_G0*d/(FM_R*T)))); } return p; })();
const FM_HIGH=[[86000,6.958e-6],[90000,3.416e-6],[100000,5.604e-7],[110000,9.708e-8],[120000,2.222e-8],[130000,8.152e-9],[140000,3.831e-9],[150000,2.076e-9],[180000,5.194e-10],[200000,2.541e-10],[250000,6.073e-11],[300000,1.916e-11],[400000,2.803e-12],[500000,5.215e-13]]; // m, kg/m³
function fmAir(alt){
  const z=Math.max(0,alt);
  if(z<86000){ const h=z*6356766/(6356766+z); let i=FM_LAYERS.length-1; while(i>0&&h<FM_LAYERS[i][0]) i--;
    const [hb,Tb,L]=FM_LAYERS[i], d=h-hb, T=Tb+L*d, p=FM_LAYER_P[i]*(L?Math.pow(T/Tb,-FM_G0/(FM_R*L)):Math.exp(-FM_G0*d/(FM_R*Tb))); return {rho:p/(FM_R*T),p,a:Math.sqrt(FM_GAMMA*FM_R*T)}; }
  const last=FM_HIGH.length-1; if(z>=600000) return {rho:0,p:0,a:274};
  let i=0; while(i<last-1&&z>=FM_HIGH[i+1][0]) i++;
  const [za,ra]=FM_HIGH[i], [zb,rb]=FM_HIGH[i+1]; return {rho:ra*Math.pow(rb/ra,(z-za)/(zb-za)),p:0,a:274};
}

/* --- drag against Mach number, for a slender rocket flying straight: a steep rise at the speed of sound, then a long fall --- */
const FM_CD=[[0,.30],[.6,.28],[.8,.30],[.95,.42],[1.1,.54],[1.3,.52],[1.5,.47],[2,.38],[3,.28],[4,.23],[5,.20],[8,.18]];
function fmCd(M){ if(M>=8) return .18; let i=0; while(M>=FM_CD[i+1][0]) i++; const [a,x]=FM_CD[i], [b,y]=FM_CD[i+1]; return x+(y-x)*(M-a)/(b-a); }

/* --- the rocket ---
   {payload, dragK, boosters:null|engine set, stages:[engine set]}; engine set: {prop, dry, thrustSL, thrustVac, ispSL, ispVac, area, gLimit, drop:{prop,dry}}
   Boosters burn beside the first stage. Each has its own tanks, flow and moment of burnout. */
const fmEngine=(e,p)=>{ const k=1-Math.min(1,p/FM_P0), thrust=e.thrustSL+(e.thrustVac-e.thrustSL)*k, isp=e.ispSL+(e.ispVac-e.ispSL)*k; return {thrust,flow:isp>0?thrust/(isp*FM_G0):0}; };
/* Speed the tanks still hold, in vacuum, from stage i with `left` propellant. */
function fmDvLeft(v,i,left){ let sum=0, above=v.payload; for(let k=v.stages.length-1;k>i;k--){ const s=v.stages[k]; sum+=s.ispVac*FM_G0*Math.log((above+s.dry+s.prop)/(above+s.dry)); above+=s.dry+s.prop; }
  const s=v.stages[i]; return s?sum+s.ispVac*FM_G0*Math.log((above+s.dry+left)/(above+s.dry)):sum; }

/* --- one flight ---
   plan: {kick: degrees off vertical at 60 m/s; after that the rocket follows its own path through the air (a gravity turn),
          coast: seconds between the last two stages, orbit: target height in m or 0, cutoff: seconds, spin: m/s the pad gives along the path, dt}
   For orbit, once the air is thin the computer steers: it works out the time left to burn and the climb that ends level at the target. */
const FM_KICK_V=60, FM_THIN_Q=800, FM_SEP_GAP=2, FM_MIN_PERIGEE=150000;
function fmFly(v,plan){
  const DT=plan.dt||.25, rt=plan.orbit?FM_RE+plan.orbit:0, w=(plan.spin==null?FM_SPIN*FM_RE*Math.cos(28.5*Math.PI/180):plan.spin)/FM_RE, kick=(plan.kick||0)*Math.PI/180, N=v.stages.length, coast=N>1&&plan.coast||0;
  let mass=v.payload+v.stages.reduce((n,s)=>n+s.dry+s.prop,0)+(v.boosters?v.boosters.dry+v.boosters.prop:0);
  /* x,y from the Earth's centre, not turning; then speed, both tanks, and the running sums: engine, gravity, drag, steering */
  let S=[0,FM_RE,w*FM_RE,0,v.stages[0].prop,v.boosters?v.boosters.prop:0,0,0,0,0];
  let t=0, i=0, mode='up', on=true, wait=0, boost=!!v.boosters, dropped=false, off=false, dir=0, rmode=false, end='', sinAim=0, cosHold=1, burnout=0, maxQ=0, maxQAt=0, maxQAlt=0, maxG=0, apex=0, lifted=false, dry=mass-S[4]-S[5], cut=null, last=null, lean=2, hWas=1;
  const pts=[], events=[], area=()=>{ let a=0; for(let k=Math.min(i,N-1);k<N;k++) a=Math.max(a,v.stages[k].area); return a+(boost?v.boosters.area:0); };
  let A=area()*(v.dragK||1);
  const rates=s=>{
    const r=Math.hypot(s[0],s[1]), ux=s[0]/r, uy=s[1]/r, alt=r-FM_RE, air=fmAir(alt), ax=s[2]-w*s[1], ay=s[3]+w*s[0], V=Math.hypot(ax,ay), m=dry+Math.max(0,s[4])+Math.max(0,s[5]);
    let F=0, f1=0, f2=0;
    if(on){ const e=fmEngine(v.stages[i],air.p); F=e.thrust; f1=e.flow; if(boost){ const b=fmEngine(v.boosters,air.p); F+=b.thrust; f2=b.flow; }
      const lim=v.stages[i].gLimit; if(lim&&F>lim*m*FM_G0){ const k=lim*m*FM_G0/F; F*=k; f1*=k; f2*=k; } }
    /* where it points: c is along the ground, d is up */
    let c=0, d=1; if(rmode){ d=sinAim; c=Math.sqrt(1-d*d); } else if(mode==='kick'){ c=Math.sin(kick); d=Math.cos(kick); } else if(mode==='turn'&&V>1){ d=(ax*ux+ay*uy)/V; c=(ax*uy-ay*ux)/V; }
    const tx=c*uy+d*ux, ty=-c*ux+d*uy, D=.5*air.rho*V*V*fmCd(V/air.a)*A, g=FM_MU/(r*r), k=V>1e-3?D/(m*V):0, along=V>1?(tx*ax+ty*ay)/V:1, climb=V>1?(ax*ux+ay*uy)/V:1;
    last={r,alt,V,q:.5*air.rho*V*V,m,F,D,g,climb,mach:V/air.a};
    return [s[2],s[3],F/m*tx-g*ux-k*ax,F/m*ty-g*uy-k*ay,-f1,-f2,F/m,(g-w*w*r)*climb,D/m,F/m*(1-along)];
  };
  const add=(s,k,h)=>s.map((x,n)=>x+k[n]*h);
  const orbitNow=()=>{ const r=Math.hypot(S[0],S[1]), V2=S[2]*S[2]+S[3]*S[3], E=V2/2-FM_MU/r, h=S[1]*S[2]-S[0]*S[3], a=-FM_MU/(2*E), ecc=Math.sqrt(Math.max(0,1+2*E*h*h/(FM_MU*FM_MU))); return {energy:E,perigee:E<0?a*(1-ecc)-FM_RE:h*h/FM_MU/(1+ecc)-FM_RE,apogee:E<0?a*(1+ecc)-FM_RE:Infinity}; };
  const steer=()=>{ /* time left from the speed still missing, over every stage left; then a climb rate that eases to zero at the height wanted */
    const r=Math.hypot(S[0],S[1]), vr=(S[0]*S[2]+S[1]*S[3])/r, vh=(S[1]*S[2]-S[0]*S[3])/r, need=Math.max(0,Math.sqrt(FM_MU/rt)-vh)/cosHold; let go=need, T=0;
    for(let k=i;k<N&&go>0;k++){ const s=v.stages[k], p=k===i?S[4]:s.prop, ve=s.ispVac*FM_G0, flow=s.thrustVac/ve, m0=k===i?last.m:v.payload+v.stages.slice(k).reduce((n,q)=>n+q.dry+q.prop,0), dv=ve*Math.log(m0/(m0-p)); T+=go>dv?p/flow+(k<N-1?FM_SEP_GAP:0):m0/flow*(1-Math.exp(-go/ve)); go-=dv; }
    if(T>4){ const up=6*(rt-r)/(T*T)-4*vr/T, a=last.F/last.m; if(a>0) sinAim=Math.max(-.5,Math.min(.95,(up+last.g-vh*vh/r)/a)); }
    else { const a=last.F/last.m; if(a>0) sinAim=Math.max(-.3,Math.min(.6,(last.g-vh*vh/r-vr/Math.max(1,T))/a)); }
    cosHold=Math.max(.5,(Math.sqrt(1-sinAim*sinAim)+1)/2);
  };
  const stop=(why)=>{ cut={why,left:fmDvLeft(v,i,Math.max(0,S[4])),orbit:orbitNow(),sum:S.slice(6),air:Math.hypot(S[2]-w*S[1],S[3]+w*S[0])}; burnout=t; on=false; off=true; rmode=false; };
  for(let n=0;n<60000&&!end;n++){
    let k1=rates(S); const L=last;
    if(L.V>1&&L.alt>1) lifted=true;
    if(!off&&L.q>maxQ){ maxQ=L.q; maxQAt=t; maxQAlt=L.alt; } const felt=Math.abs(L.F-L.D)/(L.m*FM_G0); if(!off&&felt>maxG) maxG=felt; if(L.alt>apex) apex=L.alt;
    if(!plan.quick){ const ang=Math.atan2(S[0],S[1])-w*t; pts.push({t,alt:L.alt,range:ang*FM_RE,speed:Math.hypot(S[2],S[3]),air:L.V,q:L.q,mach:L.mach,g:felt,climb:L.climb,mass:L.m}); }
    if(lifted&&L.alt<=0&&L.climb<0){ end='ground'; break; } if(!lifted&&t>5&&(off||L.F<=L.m*L.g)&&!wait){ if(off){ end='pad'; break; } }
    if(mode==='up'&&L.V>=FM_KICK_V) mode=kick?'kick':'turn'; else if(mode==='kick'&&L.climb<=Math.cos(kick)) mode='turn';
    if(rt&&!off&&!rmode&&t>20&&mode==='turn'&&L.q<FM_THIN_Q&&L.alt>35000&&!boost&&(!coast||i===N-1)) rmode=true;
    if(rt&&on&&rmode){ steer(); k1=rates(S); }
    /* the step, cut short where a tank runs dry, a wait ends or the engine is told to stop */
    let h=off&&L.alt>120000?DT*8:DT, ev=''; const take=(x,what)=>{ if(x<=h+1e-9){ h=Math.max(1e-6,x); ev=what; } };
    if(wait>0) take(wait,'light');
    if(mode==='up'&&lifted){ const gain=(L.F-L.D)/L.m-L.g; if(gain>0&&L.V<FM_KICK_V) take((FM_KICK_V-L.V)/gain+1e-4,'turn'); } else if(mode==='kick'){ const rate=(lean-L.climb)/hWas; if(lean<2&&rate>0) take(Math.max(.002,(L.climb-Math.cos(kick))/rate+1e-4),'turn'); lean=L.climb; }
    if(on&&k1[4]<0){ take(-S[4]/k1[4],'dry'); const s=v.stages[i]; if(s.drop&&!dropped) take(-(S[4]-(s.prop-s.drop.prop))/k1[4],'drop'); } if(on&&boost&&k1[5]<0) take(-S[5]/k1[5],'boost'); if(on&&plan.cutoff&&i===N-1&&plan.cutoff>t) take(plan.cutoff-t,'cut');
    if(!lifted&&L.F<=L.m*L.g){ /* held by the pad until the engines can lift it */ S[4]+=k1[4]*h; S[5]+=k1[5]*h; S[6]+=k1[6]*h; S[7]+=k1[6]*h; const a=w*h, x=S[0], y=S[1]; S[0]=x*Math.cos(a)+y*Math.sin(a); S[1]=y*Math.cos(a)-x*Math.sin(a); S[2]=w*S[1]; S[3]=-w*S[0]; }
    else { const k2=rates(add(S,k1,h/2)), k3=rates(add(S,k2,h/2)), k4=rates(add(S,k3,h)), was=S; S=S.map((x,j)=>x+h/6*(k1[j]+2*k2[j]+2*k3[j]+k4[j]));
      if(rt&&on&&rmode){ const goal=-FM_MU/(2*rt), E1=orbitNow().energy; if(E1>=goal){ /* orbit speed inside this step: go back and stop on it */ let lo=0, hi=h; for(let b=0;b<14;b++){ const mid=(lo+hi)/2; S=add(was,k1,mid); const e=orbitNow().energy; if(e>=goal) hi=mid; else lo=mid; } S=add(was,k1,hi); t+=hi; stop('orbit'); end='orbit'; break; } } }
    t+=h; hWas=h; if(wait>0) wait=ev==='light'?0:wait-h;
    if(ev==='light') on=true;
    else if(ev==='boost'){ S[5]=0; dry-=v.boosters.dry; boost=false; A=area()*(v.dragK||1); events.push({t,kind:'booster',alt:L.alt,speed:L.V}); }
    else if(ev==='drop'){ dropped=true; dry-=v.stages[i].drop.dry; events.push({t,kind:'tank',alt:L.alt,speed:L.V}); }
    else if(ev==='cut') stop('command');
    else if(ev==='dry'){ S[4]=0; if(boost){ boost=false; S[5]=0; dry-=v.boosters.dry; }
      events.push({t,kind:'stage',index:i,alt:L.alt,speed:L.V}); if(i<N-1){ dry-=v.stages[i].dry-(dropped?v.stages[i].drop.dry:0); i++; dropped=false; S[4]=v.stages[i].prop; dry-=S[4]; /* its propellant was cargo until now */ A=area()*(v.dragK||1); on=false; wait=FM_SEP_GAP+(i===N-1?coast:0); } else { stop('dry'); if(rt) end='short'; } }
    if(t>20000) end='time';
  }
  const r=Math.hypot(S[0],S[1]), vr=(S[0]*S[2]+S[1]*S[3])/r, vh=(S[1]*S[2]-S[0]*S[3])/r, orbit=cut?cut.orbit:orbitNow(), sum=cut?cut.sum:S.slice(6), miss=rt?Math.hypot(Math.sqrt(FM_MU/rt)-vh,vr)+Math.max(0,rt-r)*.0012:0;
  const ok=end==='orbit'&&orbit.perigee>=FM_MIN_PERIGEE, margin=!rt?null:ok?cut.left:-(end==='orbit'?Math.max(30,miss):end==='short'?miss:12000);
  return {end,ok,margin,t,burnout,orbit,maxQ,maxQAt,maxQAlt,maxG,apex,range:(Math.atan2(S[0],S[1])-w*t)*FM_RE,events,points:pts,massEnd:last?last.m:0,sum:{engine:sum[0],gravity:sum[1],drag:sum[2],steering:sum[3]},air:cut?cut.air:0,plan};
}

/* The best way up for this rocket: tries turns and coasts, keeps the one with most speed to spare, then refines it. */
function fmBestAscent(v,opts){
  const o=Object.assign({orbit:185000},opts), run=(kick,coast)=>({kick,coast,m:fmFly(v,Object.assign({},o,{kick,coast,quick:true,dt:.5})).margin}); let best=null; const see=c=>{ if(!best||c.m>best.m) best=c; };
  for(const coast of v.stages.length>1?[0,40,100,180,280,400]:[0]) for(let k=.3;k<45;k*=1.45) see(run(k,coast));
  for(let dk=.2,dc=30;dk>.004;dk/=2,dc/=2){ for(let n=0;n<4;n++){ const was=best; see(run(was.kick*(1+dk),was.coast)); see(run(was.kick/(1+dk),was.coast)); if(was.coast){ see(run(was.kick,was.coast+dc)); see(run(was.kick,Math.max(1,was.coast-dc))); } if(best===was) break; } }
  return fmFly(v,Object.assign({},o,{kick:best.kick,coast:best.coast}));
}
/* The turn that gives the most of one thing on a flight that comes back down: 'range' or 'apex'. */
function fmBestHop(v,what,opts){ let best=null; const go=k=>{ const f=fmFly(v,Object.assign({},opts,{kick:k,quick:true,dt:.5})); if(!best||f[what]>best.f[what]) best={k,f}; }; for(let k=0;k<60;k+=k<4?.5:2) go(k); const c=best.k; for(let d=-.4;d<=.41;d+=.1) if(c+d>0) go(c+d); return fmFly(v,Object.assign({},opts,{kick:best.k})); }

/* The game's own record of a launch vehicle (flightPhysicsSpec: tonnes, kilonewtons, metres) as this model wants it. */
function fmVehicleOf(p){
  const set=(s,each)=>({prop:s.prop*1000,dry:s.dry*1000,thrustSL:s.thrustSL*1000,thrustVac:s.thrustVac*1000,ispSL:s.ispSL,ispVac:s.ispVac,area:Math.PI/4*s.diameterM*s.diameterM*(each||1),drop:s.drop?{prop:s.drop.prop*1000,dry:s.drop.dry*1000}:null});
  return {payload:Math.max(1,p.payload*1000),dragK:p.fairing==='none'?1.4:1,stages:p.stages.map(s=>set(s)),boosters:p.boosters?set(p.boosters,p.boosters.count):null};
}
