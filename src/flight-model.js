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

/* The same air and drag, looked up: every 100 m to 200 km, and every hundredth of a Mach number to 8. Above 200 km there is none worth counting. */
const FM_T=(()=>{ const n=2002, rho=new Float64Array(n), p=new Float64Array(n), a=new Float64Array(n), cd=new Float64Array(802); for(let i=0;i<n;i++){ const x=fmAir(i*100); rho[i]=i<2000?x.rho:0; p[i]=x.p; a[i]=x.a; } for(let i=0;i<802;i++) cd[i]=fmCd(i/100); return {rho,p,a,cd}; })();

/* --- the rocket ---
   {payload, dragK, fairing:{mass} or null, boosters:null|engine set, stages:[engine set]}
   engine set: {prop, dry, thrustSL, thrustVac, ispSL, ispVac, area, side, gLimit, drop:{prop,dry}}. `side` is the area, in m², that parts fixed outside add.
   Boosters burn beside the first stage. Each has its own tanks, flow and moment of burnout. The fairing falls away once the air no longer heats. */
/* Speed the tanks still hold, in vacuum, from stage i with `left` propellant. `extra` is carried all the way. */
function fmDvLeft(v,i,left,extra){ let sum=0, above=v.payload+(extra||0); for(let k=v.stages.length-1;k>i;k--){ const s=v.stages[k]; sum+=s.ispVac*FM_G0*Math.log((above+s.dry+s.prop)/(above+s.dry)); above+=s.dry+s.prop; }
  const s=v.stages[i]; return s?sum+s.ispVac*FM_G0*Math.log((above+s.dry+left)/(above+s.dry)):sum; }

/* --- one flight ---
   plan: {kick: degrees off vertical to lean to. It rises straight until it is clear of the tower, then leans over slowly, and the thicker the air rushing past, the closer it must keep to its own path.
                Once its path has that lean it simply follows it (a gravity turn),
          hop: true to stop the engine once the arc is high enough, coast up, and light it again near the top, orbit: target height in m or 0, dip: how many degrees under its path the nose may point, cutoff: seconds, throttle: [{t, i: stage, k: part of full thrust, b: the same for the boosters, turn: {kick,hop,dip} for the rest of the climb, if the old one no longer serves}], a setting that lasts until that stage is done, top: true to end at the top of the arc once the engine has stopped, spin: m/s the pad gives along the path, dt}
   For orbit, once the air is thin the computer steers: it works out the time left to burn and the climb that ends level at the target.
   A weak upper stage needs all that time and burns straight through; a strong one would be done too low, so it hops. A solid motor cannot stop, only wait to be lit.
   What the flight has to spare is the speed left in the tanks, less what it would take to put the last errors of the orbit right. */
/* How fast it leans, in degrees a second. A small rocket turns quicker than a big one, and one that leaps off the pad has to: 100 t at 1.5 times its weight: 1.5, a Saturn V: 0.6. */
const fmLeanRate=(kg,twr)=>Math.max(.5,Math.min(4,1.5*Math.cbrt(1e5/kg)*Math.min(2,twr/1.5)));
const FM_KICK_V=60, FM_CLEAR=150, FM_DIPS=[12,20,30,90], FM_LEAN_Q=180000, FM_THIN_Q=800, FM_SEP_GAP=2, FM_HEAT=1135; // m/s, m, degrees off its path at most, Pa times degrees (less where the air is thick), Pa, s, W/m²
function fmFly(v,plan){
  const DT=plan.dt||.25, rt=plan.orbit?FM_RE+plan.orbit:0, w=(plan.spin==null?FM_SPIN*FM_RE*Math.cos(28.5*Math.PI/180):plan.spin)/FM_RE, N=v.stages.length, B=v.boosters, ST=v.stages, {rho:TR,p:TP,a:TA,cd:TC}=FM_T;
  const above=[]; { let m=v.payload; for(let k=N-1;k>=0;k--){ m+=ST[k].dry+ST[k].prop; above[k]=m; } } // mass from stage k up, full, without the fairing
  /* x,y from the Earth's centre, not turning; then speed, both tanks, and the running sums: engine, gravity, drag, steering */
  let S=[0,FM_RE,w*FM_RE,0,ST[0].prop,B?B.prop:0,0,0,0,0], hood=v.fairing?v.fairing.mass:0, dry=above[0]-ST[0].prop+hood+(B?B.dry:0);
  let t=0, i=0, mode=0, on=true, wait=0, boost=!!B, dropped=false, off=false, aimed=false, end='', sinAim=0, cosAim=1, cosHold=1, idle=false, toGo=0, gapWas=0, burnout=0, maxQ=0, maxQAt=0, maxQAlt=0, maxG=0, apex=0, lifted=false, cut=null, leanAt=0, lean=0, leanRate=(kg=>fmLeanRate(kg,(ST[0].thrustSL+(B?B.thrustSL:0))/(kg*FM_G0)))(above[0]+(v.fairing?v.fairing.mass:0)+(B?B.prop+B.dry:0)), sinLean=0, cosLean=1, hWas=1, A=0, lv=1, lvB=1, ti=0; let dip=plan.dip||FM_DIPS[0], kick=(plan.kick||0)*Math.PI/180, hop=!!(rt&&plan.hop); const TH=plan.throttle||[]; // mode 0 up, 1 tipping over, 2 turning
  const areaNow=()=>{ let a=0, side=0; for(let k=Math.min(i,N-1);k<N;k++){ if(ST[k].area>a) a=ST[k].area; side+=ST[k].side||0; } A=Math.max(a*.7,a*(v.dragK||1)+side)+(boost?B.area:0); }; areaNow();
  const pts=[], events=[], K1=new Float64Array(10), K2=new Float64Array(10), K3=new Float64Array(10), K4=new Float64Array(10);
  let Lr=0,Lalt=0,LV=0,Lq=0,Lm=0,LF=0,LD=0,Lg=0,Lclimb=1,Lmach=0,Lheat=0;
  const rates=(x,y,vx,vy,p1,p2,K)=>{
    const r=Math.sqrt(x*x+y*y), ux=x/r, uy=y/r, alt=r-FM_RE, ax=vx-w*y, ay=vy+w*x, V=Math.sqrt(ax*ax+ay*ay), m=dry+(p1>0?p1:0)+(p2>0?p2:0);
    let rho=0, pr=0, snd=274; if(alt<200000){ const h=alt>0?alt*.01:0, n=h|0, f=h-n; rho=TR[n]+(TR[n+1]-TR[n])*f; pr=TP[n]+(TP[n+1]-TP[n])*f; snd=TA[n]+(TA[n+1]-TA[n])*f; }
    let F=0, f1=0, f2=0;
    if(on){ const k=pr>=FM_P0?0:1-pr/FM_P0, e=ST[i]; F=e.thrustSL+(e.thrustVac-e.thrustSL)*k; const isp=e.ispSL+(e.ispVac-e.ispSL)*k; f1=isp>0?F/(isp*FM_G0):0; if(lv<1){ F=Math.max(0,F-(1-lv)*e.thrustVac); f1*=lv; } // the air outside pushes back as hard at low thrust
      if(boost){ const T=B.thrustSL+(B.thrustVac-B.thrustSL)*k; f2=T/((B.ispSL+(B.ispVac-B.ispSL)*k)*FM_G0)*lvB; F+=lvB<1?Math.max(0,T-(1-lvB)*B.thrustVac):T; }
      const lim=e.gLimit; if(lim&&F>lim*m*FM_G0){ const q=lim*m*FM_G0/F; F*=q; f1*=q; f2*=q; } }
    /* where it points: c is along the ground, d is up */
    const climb=V>1?(ax*ux+ay*uy)/V:1; let c=0, d=1; if(aimed){ d=sinAim; c=cosAim; } else if(mode===1){ c=sinLean; d=cosLean; } else if(mode===2&&V>1){ d=climb; c=(ax*uy-ay*ux)/V; }
    let cd=0; const M=V/snd; if(rho>0){ if(M>=8) cd=.18; else { const h=M*100, n=h|0; cd=TC[n]+(TC[n+1]-TC[n])*(h-n); } }
    const tx=c*uy+d*ux, ty=d*uy-c*ux, q=.5*rho*V*V, D=q*cd*A, g=FM_MU/(r*r), k=V>1e-3?D/(m*V):0, T=F/m, along=V>1?(tx*ax+ty*ay)/V:1;
    Lr=r; Lalt=alt; LV=V; Lq=q; Lm=m; LF=F; LD=D; Lg=g; Lclimb=climb; Lmach=M; Lheat=q*V;
    K[0]=vx; K[1]=vy; K[2]=T*tx-g*ux-k*ax; K[3]=T*ty-g*uy-k*ay; K[4]=-f1; K[5]=-f2; K[6]=T; K[7]=(g-w*w*r)*climb; K[8]=D/m; K[9]=T*(1-along);
  };
  const at=(K,h,out)=>rates(S[0]+K[0]*h,S[1]+K[1]*h,S[2]+K[2]*h,S[3]+K[3]*h,S[4]+K[4]*h,S[5]+K[5]*h,out), here=K=>rates(S[0],S[1],S[2],S[3],S[4],S[5],K);
  const energy=()=>(S[2]*S[2]+S[3]*S[3])/2-FM_MU/Math.sqrt(S[0]*S[0]+S[1]*S[1]);
  const orbitNow=()=>{ const E=energy(), h=S[1]*S[2]-S[0]*S[3], a=-FM_MU/(2*E), ecc=Math.sqrt(Math.max(0,1+2*E*h*h/(FM_MU*FM_MU))); return {energy:E,perigee:E<0?a*(1-ecc)-FM_RE:h*h/FM_MU/(1+ecc)-FM_RE,apogee:E<0?a*(1+ecc)-FM_RE:Infinity}; };
  const toTop=()=>{ /* seconds to the top of the arc, by Kepler's equation */
    const r=Lr, rv=S[0]*S[2]+S[1]*S[3], a=-FM_MU/(2*energy()); if(rv<=0) return 0; if(!(a>0)) return 1e9; const ec=1-r/a, es=rv/Math.sqrt(FM_MU*a), E=Math.atan2(es,ec); return (Math.PI-E+es)*Math.sqrt(a*a*a/FM_MU); };
  const steer=()=>{ /* time left from the speed still missing, over every stage left; then a climb rate that eases to zero at the height wanted */
    const r=Lr, vr=(S[0]*S[2]+S[1]*S[3])/r, vh=(S[1]*S[2]-S[0]*S[3])/r, need=Math.max(0,Math.sqrt(FM_MU/rt)-vh)/cosHold; let go=need, T=0;
    for(let k=i;k<N&&go>0;k++){ const s=ST[k], p=k===i?S[4]:s.prop, ve=s.ispVac*FM_G0, flow=s.thrustVac/ve*(k===i?lv:1), m0=k===i?Lm:above[k], dv=ve*Math.log(m0/(m0-p)); T+=go>dv?p/flow+(k<N-1?FM_SEP_GAP:0):m0/flow*(1-Math.exp(-go/ve)); go-=dv; }
    toGo=T; const a=LF/Lm; if(!(a>0)) return;
    if(T>4) sinAim=Math.max(-.5,Math.min(.95,(6*(rt-r)/(T*T)-4*vr/T+Lg-vh*vh/r)/a)); else sinAim=Math.max(-.3,Math.min(.6,(Lg-vh*vh/r-vr/Math.max(1,T))/a));
    { const lo=Math.sin(Math.max(-1.5,Math.asin(Math.max(-1,Math.min(1,Lclimb)))-dip*Math.PI/180)); if(sinAim<lo) sinAim=lo; }
    cosAim=Math.sqrt(1-sinAim*sinAim); cosHold=Math.max(.5,(cosAim+1)/2);
  };
  const stop=why=>{ cut={why,left:fmDvLeft(v,i,Math.max(0,S[4]),hood),orbit:orbitNow(),sum:S.slice(6),air:Math.hypot(S[2]-w*S[1],S[3]+w*S[0])}; burnout=t; on=false; off=true; aimed=false; mode=2; };
  for(let n=0;n<60000&&!end;n++){
    while(ti<TH.length&&TH[ti].t<=t+1e-9){ if(TH[ti].i===i){ lv=TH[ti].k; lvB=TH[ti].b; } const c=TH[ti].turn; if(c){ dip=c.dip; if(mode<2) kick=c.kick*Math.PI/180; hop=!!(rt&&c.hop); } ti++; }
    here(K1); const alt=Lalt, V=LV, climb=Lclimb, F=LF, D=LD, m=Lm, g=Lg, r0=Lr;
    if(V>1&&alt>1) lifted=true; if(alt>apex) apex=alt;
    const felt=Math.abs(F-D)/(m*FM_G0); if((!off||t===burnout)&&Lq>maxQ){ maxQ=Lq; maxQAt=t; maxQAlt=alt; } if(!off&&felt>maxG) maxG=felt;
    if(!plan.quick) pts.push({t,alt,range:(Math.atan2(S[0],S[1])-w*t)*FM_RE,speed:Math.hypot(S[2],S[3]),air:V,q:Lq,mach:Lmach,g:felt,climb,mass:m,left:Math.max(0,S[4]),bl:boost?Math.max(0,S[5]):0,stage:i,boosting:boost,on,level:lv,nose:aimed?Math.atan2(sinAim,cosAim):mode===1?Math.PI/2-lean:mode===0?Math.PI/2:Math.asin(Math.max(-1,Math.min(1,climb)))});
    if(lifted&&alt<=0&&climb<0){ end='ground'; break; } if(!lifted&&t>5&&off){ end='pad'; break; } if(plan.top&&off&&lifted&&climb<0){ end='top'; break; }
    if(hood&&alt>85000&&Lheat<FM_HEAT){ dry-=hood; hood=0; events.push({t,kind:'fairing',alt,speed:V}); here(K1); }
    if(mode===0&&V>=FM_KICK_V&&alt>=FM_CLEAR){ mode=kick?1:2; leanAt=t; }
    if(mode===1){ const deg=Math.PI/180, path=Math.acos(Math.min(1,climb)); if(path>=kick||alt>60000) mode=2; else { lean=Math.max(path,Math.min(kick,leanRate*deg*(t-leanAt+DT/2),path+deg*Math.min(dip,25,FM_LEAN_Q/Math.max(1,Lq)))); sinLean=Math.sin(lean); cosLean=Math.cos(lean); } here(K1); }
    if(rt&&!off&&!aimed&&t>20&&mode===2&&Lq<FM_THIN_Q&&alt>35000&&!boost&&!hop) aimed=true;
    let soon=0; // seconds to the next moment that must be met exactly
    if(hop&&!off&&!aimed&&!boost&&mode===2&&alt>30000&&(idle||on)){
      if(on&&!ST[i].solid&&Lq<FM_THIN_Q*4){ const short=plan.orbit+Math.max(0,100000-alt)*.06-orbitNow().apogee; if(short>0){ if(gapWas>short) soon=short/((gapWas-short)/hWas)+1e-3; gapWas=short; } else { on=false; idle=true; events.push({t,kind:'cut',index:i,alt,speed:V}); } }
      if(idle){ steer(); const late=toTop()-toGo/2; if(late>.01) soon=late; else { idle=false; on=true; aimed=true; events.push({t,kind:'light',index:i,alt,speed:V}); here(K1); } } }
    else if(hop&&!off&&!aimed&&on&&!boost&&mode===2&&alt>90000&&Lclimb<=0) aimed=true;
    if(rt&&on&&aimed){ steer(); here(K1); }
    /* the step, cut short where a tank runs dry, a wait ends or the engine is told to stop */
    let h=off&&alt>120000?DT*8:DT, ev=''; if(rt&&on&&lifted){ const a=F/m; if(a*h>30) h=30/a; if(aimed&&toGo<8*h) h=Math.max(.04,toGo/8); } if(soon>0&&soon<h) h=soon; const take=(x,what)=>{ if(x<=h+1e-9){ h=Math.max(1e-6,x); ev=what; } };
    if(ti<TH.length) take(TH[ti].t-t,'throttle'); if(wait>0) take(wait,'light');
    if(mode===0&&lifted){ const gain=(F-D)/m-g; if(V<FM_KICK_V){ if(gain>0) take((FM_KICK_V-V)/gain+1e-4,'turn'); } else if(alt<FM_CLEAR) take((FM_CLEAR-alt)/V+1e-4,'turn'); }
    if(on){ if(K1[4]<0){ take(-S[4]/K1[4],'dry'); const s=ST[i]; if(s.drop&&!dropped) take(-(S[4]-(s.prop-s.drop.prop))/K1[4],'drop'); } if(boost&&K1[5]<0) take(-S[5]/K1[5],'boost'); if(plan.cutoff&&i===N-1&&plan.cutoff>t) take(plan.cutoff-t,'cut'); }
    if(!lifted&&F<=m*g){ /* held by the pad until the engines can lift it */ S[4]+=K1[4]*h; S[5]+=K1[5]*h; S[6]+=K1[6]*h; S[7]+=K1[6]*h; const a=w*h, x=S[0], y=S[1]; S[0]=x*Math.cos(a)+y*Math.sin(a); S[1]=y*Math.cos(a)-x*Math.sin(a); S[2]=w*S[1]; S[3]=-w*S[0]; }
    else { const near=rt&&on&&aimed, was=near?S.slice():null; at(K1,h/2,K2); at(K2,h/2,K3); at(K3,h,K4); for(let j=0;j<10;j++) S[j]+=h/6*(K1[j]+2*K2[j]+2*K3[j]+K4[j]);
      if(near){ const goal=-FM_MU/(2*rt); if(energy()>=goal){ /* orbit speed inside this step: go back and stop on it */ const part=f=>{ for(let j=0;j<10;j++) S[j]=was[j]+K1[j]*f; }; let lo=0, hi=h; for(let b=0;b<14;b++){ const mid=(lo+hi)/2; part(mid); if(energy()>=goal) hi=mid; else lo=mid; } part(hi); t+=hi; stop('orbit'); end='orbit'; break; } } }
    t+=h; hWas=h; if(wait>0) wait=ev==='light'?0:wait-h;
    if(ev==='light'){ if(hop&&!aimed&&orbitNow().apogee>=plan.orbit) idle=true; else { on=true; events.push({t,kind:'light',index:i,alt,speed:V}); } }
    else if(ev==='boost'){ S[5]=0; dry-=B.dry; boost=false; areaNow(); events.push({t,kind:'booster',alt,speed:V}); }
    else if(ev==='drop'){ dropped=true; dry-=ST[i].drop.dry; events.push({t,kind:'tank',index:i,alt,speed:V}); }
    else if(ev==='cut') stop('command');
    else if(ev==='dry'){ S[4]=0; if(boost){ boost=false; S[5]=0; dry-=B.dry; events.push({t,kind:'booster',alt,speed:V}); }
      if(i<N-1){ events.push({t,kind:'stage',index:i,alt,speed:V}); dry-=ST[i].dry-(dropped?ST[i].drop.dry:0); i++; lv=lvB=1; dropped=false; S[4]=ST[i].prop; dry-=S[4]; /* its propellant was cargo until now */ areaNow(); on=false; wait=FM_SEP_GAP; } else { stop('dry'); if(rt) end='short'; } }
    if(t>20000) end='time';
  }
  if(!plan.quick&&(end==='orbit'||end==='short')){ here(K1); pts.push({t,alt:Lalt,range:(Math.atan2(S[0],S[1])-w*t)*FM_RE,speed:Math.hypot(S[2],S[3]),air:LV,q:Lq,mach:Lmach,g:0,climb:Lclimb,mass:Lm,left:Math.max(0,S[4]),bl:0,stage:i,boosting:false,on:false,level:lv,nose:pts.length?pts[pts.length-1].nose:Math.PI/2}); }
  const r=Math.hypot(S[0],S[1]), vr=(S[0]*S[2]+S[1]*S[3])/r, vh=(S[1]*S[2]-S[0]*S[3])/r, orbit=cut?cut.orbit:orbitNow(), sum=cut?cut.sum:S.slice(6), miss=rt?Math.hypot(Math.sqrt(FM_MU/rt)-vh,vr)+Math.max(0,rt-r)*.0012:0;
  /* an orbit more than 150 m/s out of true dips into the air or the ground: that is no orbit */
  const trim=rt?Math.hypot(Math.sqrt(FM_MU/r)-vh,vr)+Math.max(0,rt-10000-r)*.0015:0, margin=!rt?null:end==='orbit'?(trim>150?Math.min(cut.left-trim,-trim):cut.left-trim):end==='short'?-Math.max(1,miss):-12000, ok=!!rt&&margin>=0;
  return {end,ok,margin,score:margin==null?null:end==='orbit'?margin-3*trim:margin,trim,t,burnout,orbit,maxQ,maxQAt,maxQAlt,maxG,apex,range:(Math.atan2(S[0],S[1])-w*t)*FM_RE,events,points:pts,massEnd:Lm,sum:{engine:sum[0],gravity:sum[1],drag:sum[2],steering:sum[3]},air:cut?cut.air:0,left:cut?cut.left:0,state:{r,vr,vh,w},plan};
}

/* The free path from one place and speed: no engine, no air. nu is the angle round the Earth from the lowest point, nu0 where it is now. Null if it leaves the Earth. */
function fmConic(r,vr,vh){
  const E=(vr*vr+vh*vh)/2-FM_MU/r, h=r*vh; if(!(E<0)||!(Math.abs(h)>1)) return null; const a=-FM_MU/(2*E), e=Math.sqrt(Math.max(0,1+2*E*h*h/(FM_MU*FM_MU))), p=h*h/FM_MU, n=Math.sqrt(FM_MU/(a*a*a)), full=Math.PI*2, lo=Math.sqrt(1-e), hi=Math.sqrt(1+e);
  const nu0=Math.atan2(h*vr/FM_MU,p/r-1), ecc=nu=>{ const k=Math.round(nu/full), x=nu-k*full; return 2*Math.atan2(lo*Math.sin(x/2),hi*Math.cos(x/2))+k*full; }, mean=nu=>{ const x=ecc(nu); return x-e*Math.sin(x); }, m0=mean(nu0), radius=nu=>p/(1+e*Math.cos(nu));
  return {nu0,e,period:full/n,apo:a*(1+e),peri:a*(1-e),radius,time:nu=>(mean(nu)-m0)/n,reach:R=>{ const c=(p/R-1)/e; let nu=-Math.acos(Math.max(-1,Math.min(1,c))); while(nu<nu0) nu+=full; return nu; },
    at:t=>{ const M=m0+n*t; let a0=M-e-1e-9, b0=M+e+1e-9, x=M+e*Math.sin(M); for(let i=0;i<60;i++){ const f=x-e*Math.sin(x)-M; if(Math.abs(f)<1e-12) break; if(f>0) b0=x; else a0=x; x-=f/(1-e*Math.cos(x)); if(!(x>a0&&x<b0)) x=(a0+b0)/2; }
      const k=Math.round(x/full), y=x-k*full, nu=2*Math.atan2(hi*Math.sin(y/2),lo*Math.cos(y/2))+k*full, R=radius(nu); return {r:R,vr:FM_MU/h*e*Math.sin(nu),vh:h/R,turned:nu-nu0}; }};
}
/* The best way up for this rocket: tries turns, straight through and with a hop, keeps the one with most speed to spare, then refines it.
   The answer is flown once more in fine steps. A path so near the edge that it only worked in coarse steps gives way to a slightly gentler one.
   The same rocket always gets the same answer. `rough` is a quick look for sizing a design; `near` starts it from a similar rocket's path. */
/* It keeps its nose near its path, as a real rocket does. One with far too much thrust climbs too steeply for that, and may push its nose down harder if it cannot reach a clean orbit otherwise. */
function fmBestAscent(v,opts){
  if(opts&&opts.near) return fmBestAscentAt(v,Object.assign({},opts,{dip:opts.near.dip})); const go=dip=>fmBestAscentAt(v,Object.assign({},opts,{dip})), good=f=>f.ok&&f.trim<60&&f.margin>250, [least,...more]=FM_DIPS, most=more.pop(), first=go(least);
  if(good(first)) return first; const free=go(most), best=free.score>first.score+(first.ok?60:0)?free:first; if(best===first||!best.ok) return best; // whatever it can do at all, it can do with a free nose
  for(const dip of more){ const f=go(dip); if(f.ok&&f.score>best.score-60) return f; } return best;
}
function fmBestAscentAt(v,opts){
  const o=Object.assign({orbit:185000},opts), dt=o.dt||.5, fly=(kick,hop,h)=>fmFly(v,Object.assign({},o,{kick,hop,rough:undefined,near:undefined,quick:true,dt:h})), see=(kick,hop,h)=>fly(kick,hop,h).score;
  const refine=(c,steps,h)=>{ for(const d of steps) for(let n=0;n<5;n++){ let to=null; for(const k of [c.kick*(1+d),c.kick/(1+d)]){ const m=see(k,c.hop,h); if(m>c.m){ to={kick:k,hop:c.hop,m}; break; } } if(!to) break; c=to; } return c; };
  if(o.near){ const c=o.near, m=see(c.kick,c.hop,1); if(m>-2500){ const b=refine({kick:c.kick,hop:c.hop,m},[.08,.03],1); return fly(b.kick,b.hop,1); } }
  const tops=[]; for(const hop of [false,true]){ let top=null, worse=0; for(let k=.5;k<60&&worse<4;k*=1.45){ const m=see(k,hop,1); if(!top||m>top.m){ top={kick:k,hop,m}; worse=0; } else if(top.m>-11000) worse++; } tops.push(top); }
  if(o.rough){ const b=tops.map(c=>refine(c,[.18,.06],1)).sort((a,b)=>b.m-a.m)[0]; return fly(b.kick,b.hop,1); }
  for(const c of tops) c.m=see(c.kick,c.hop,dt); tops.sort((a,b)=>b.m-a.m);
  let best=null; for(const top of tops[0].m-tops[1].m<900?tops:[tops[0]]){ const c=refine(top,[.18,.08,.03,.012],dt); if(!best||c.m>best.m) best=c; }
  const fine=dt/4; let f=fly(best.kick,best.hop,fine); for(let i=1,k=best.kick;i<=8&&f.score<best.m-60;i++){ k*=.98; const g=fly(k,best.hop,fine); if(g.score>f.score) f=g; } return f;
}
/* The turn that gives the most of one thing on a flight that comes back down: 'range' or 'apex'. */
function fmBestHop(v,what,opts){ let best=null; const go=k=>{ const f=fmFly(v,Object.assign({},opts,{kick:k,quick:true,dt:1})); if(!best||f[what]>best.f[what]) best={k,f}; }; for(let k=0;k<60;k+=k<4?.5:2) go(k); const c=best.k; for(let d=-.4;d<=.41;d+=.1) if(c+d>0) go(c+d); return fmFly(v,Object.assign({},opts,{kick:best.k})); }

/* The game's own record of a launch vehicle (flightPhysicsSpec: tonnes, kilonewtons, metres) as this model wants it.
   What the nose does to the drag: a fairing is what the curve was drawn for; a capsule is blunter, a reinforced fairing rougher, and a bare satellite much worse.
   `side` is what each stage's outside parts add, in the drag points of OUT_PARTS. A quarter of a point is drag coefficient on the widest hull. */
const FM_NOSE={standard:1,heavy:1.15,none:1.4,crew:1.12}, FM_SIDE=.25;
function fmVehicleOf(p){
  const wide=Math.max(...p.stages.map(s=>s.diameterM)), hull=Math.PI/4*wide*wide, hood=p.fairingMass||0;
  const set=(s,n,i)=>({prop:s.prop*1000,dry:s.dry*1000,thrustSL:s.thrustSL*1000,thrustVac:s.thrustVac*1000,ispSL:s.ispSL,ispVac:s.ispVac,area:Math.PI/4*s.diameterM*s.diameterM*n,side:i==null||!p.side?0:(p.side[i]||0)*FM_SIDE/FM_CD[0][1]*hull,drop:s.drop?{prop:s.drop.prop*1000,dry:s.drop.dry*1000}:null,solid:!!s.solid});
  return {payload:Math.max(1,(p.payload-hood)*1000),fairing:hood>0?{mass:hood*1000}:null,lid:p.lid||'',dragK:(FM_NOSE[p.nose||p.fairing||'crew']||1)*(p.noseK||1),stages:p.stages.map((s,i)=>set(s,1,i)),boosters:p.boosters?set(p.boosters,p.boosters.count):null};
}
