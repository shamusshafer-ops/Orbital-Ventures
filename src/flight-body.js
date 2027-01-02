/* OV-P3: the rocket as a body that can turn, tip over and break. Flown step by step, so a computer or a pilot can hold the stick.
   Like flight-model.js, whose air, masses and engines it shares, it reads nothing of the game. Kilograms, metres, seconds, newtons, radians.
   World axes: x along the ground the way it was launched, y up at the pad, z to the side; the Earth's centre is at 0. Body axes: X out of the nose, Y and Z across. Heights on the rocket are above the pad.
   The air pushes on every part by itself, each with the wind that part feels, so the turning of the rocket damps itself.
     The nose and each step in the hull: slender body theory; falling tail first, the tail is the nose. Each fin: Barrowman's slope, a stall, then a flat plate. The hull from the side: a cylinder in cross flow.
   A stage with spin motors and a fixed engine spins like a bullet: its nose stays put, and nobody steers it. The spin itself is not stepped through.
   Wind (plan.day, from wind.js) moves the air it flies through. The computer then turns the nose toward the wind it feels while the air presses hard, as real ones do.
   Every part fixed outside carries its own load, and comes off when that is more than it can take: a fin bends at its root or shakes loose, a side tank tears its mount and the hull with it, small things are blown away.
   Not modelled: bending of the hull, sloshing, how one part's wake touches the next. */

/* body: {top, noseD, load:{y}, hulls:[{y0,H,D,foot,eng:kg,swing:rad,rate:rad/s,n:engines,roll:bool}], boosters:{y0,H,r,swing}|null, parts:[{st,y,a:rad,r,kg,fuel:kg, fin:{area,slope,move:rad, tol:Pa}|0, push:N, jets:N, mount:N|0, tough:Pa|0, what:name}], hold: kPa·degrees the hull stands} */
const FB_FIN_M=[[0,1],[.8,1.15],[1,1.35],[1.3,1.25],[2,.85],[3,.6],[5,.4],[9,.25]], FB_STALL=.3, FB_CROSS=.75, FB_SEG=8, FB_HOLD=450, FB_FLAW=.0012, FB_FREE=.5, TURN_THIN=6*Math.PI/180, FB_SPIN_Q=2000, FB_ORBIT_LOW=25000, FB_FIN_BEND=.2, FB_FIN_SHAKE=3, FB_MOUNT=1.6, FB_RELIEF=.4, FB_SCATTER=.1, FB_SETTLE=10, FB_STICK=.25, FB_EASE=.12; /* a second of leaning on the stick, as a part of its way; how gentle it is near the middle */ /* Pa: a spinning stage keeps its nose where it was let go, until the air is thicker than this. Then: metres an orbit flown by hand may be lower than planned */ // rad; part of a cylinder's drag from the side; pieces; kPa·deg; rad the engines sit out of true; s between a stage letting go and the next engine
const fbLook=(L,x)=>{ let i=1; while(i<L.length-1&&x>L[i][0]) i++; const [a,p]=L[i-1], [b,q]=L[i]; return p+(q-p)*Math.max(0,Math.min(1,(x-a)/(b-a))); };

/* Weight, balance point and how hard it is to turn. Liquid sinks as it is used, in two tanks one over the other; a solid burns from the middle outward. */
function fbMass(v,B,i,left,bl,hood,boost,drop){
  let M=0,My=0,Mz=0,Mh=0,I=0,R=0; const put=(m,h,len,r)=>{ if(!(m>0)) return; M+=m; Mh+=m*h; I+=m*(h*h+len*len/12+r*r/4); R+=m*r*r/2; };
  for(let k=i;k<v.stages.length;k++){ const s=v.stages[k], h=B.hulls[k], p=k===i?Math.max(0,left):s.prop, r=h.D/2, dry=s.dry-(k===i&&drop?s.drop.dry:0), e=Math.min(dry*.7,h.eng), f=s.prop>0?p/s.prop:0;
    put(e,(h.foot+h.y0)/2,h.y0-h.foot,r*.5); { const c=k===v.stages.length-1?B.load.len*.5/(B.load.len*.5+h.H):0; put((dry-e)*(1-c),h.y0+h.H/2,h.H,r*1.41); put((dry-e)*c,B.load.y-B.load.len*.12,B.load.len*.8,r); } if(s.solid) put(p,h.y0+h.H/2,h.H,r); else { put(p/2,h.y0+h.H*f/4,h.H*f/2,r); put(p/2,h.y0+h.H*(.5+f/4),h.H*f/2,r); } }
  put(v.payload+hood,B.load.y,B.load.len,B.noseD/2); if(boost){ const b=B.boosters; put(v.boosters.dry+Math.max(0,bl),b.y0+b.H/2,b.H,.01); R+=(v.boosters.dry+Math.max(0,bl))*b.r*b.r; }
  for(const p of B.parts) if(p.st>=i){ const s=v.stages[p.st], m=p.kg+p.fuel*(p.st===i&&s.prop>0?Math.max(0,left)/s.prop:1); My+=m*p.r*Math.cos(p.a); Mz+=m*p.r*Math.sin(p.a); R+=m*p.r*p.r; }
  const h=Mh/M; return {m:M,h,y:My/M,z:Mz/M,I:Math.max(1,I-M*h*h),R:Math.max(1,R)};
}

/* One flight. plan is what fmFly takes. step(input) moves it on; the input is the pilot's, or nothing for the computer:
   {hand, pitch, yaw, roll: -1 to 1, level, levelB: throttles, engine: false to stop it and true to light it again, drift: [rad/s, rad/s] a failing gyro}.
   keep: the pilot does the staging, so nothing empty leaves by itself; drop: 1 lets go of what is next (boosters, side tanks, the stage), 2 the cover or the escape tower.
   With hand off the computer flies, from wherever the rocket is by then. plan.live: a flight on screen, which goes on after the tanks are dry. */
function fbFlight(v,B,plan){
  B=Object.assign({},B,{parts:B.parts.map((p,j)=>Object.assign({j},p))}); const day=plan.day||null, windAt=day?dayWind(day):null, strong=j=>day?1+(windDraw(day.seed+91*j+7)-.5)*FB_SCATTER:1; // no two parts are quite equally strong
  const ST=v.stages, N=ST.length, BO=v.boosters, {rho:TR,p:TP,a:TA,cd:TC}=FM_T, D2=Math.PI/180, w=(plan.spin==null?FM_SPIN*FM_RE*Math.cos(28.5*D2):plan.spin)/FM_RE, rt=plan.orbit?FM_RE+plan.orbit:0;
  const above=[]; { let m=v.payload; for(let k=N-1;k>=0;k--){ m+=ST[k].dry+ST[k].prop; above[k]=m; } }
  const q0=Math.SQRT1_2, S=new Float64Array([0,FM_RE,0,w*FM_RE,0,0,q0,0,0,q0,0,0,-w,ST[0].prop,BO?BO.prop:0,0,0,0,0]), NS=19, K1=new Float64Array(NS), K2=new Float64Array(NS), X=new Float64Array(NS);
  const f={t:0,i:0,on:true,boost:!!BO,hood:v.fairing?v.fairing.mass:0,end:'',lifted:false,mode:0,aimed:false,idle:false,off:false,wait:0,hang:0,late:0,flip:0,drop:false,lv:1,lvB:1,u:[0,0,0],sum:[0,0,0],cut:null,burnout:0,maxQ:0,maxQAt:0,maxQAlt:0,maxG:0,apex:0,worst:0,worstAt:0,events:[],points:[],why:'',nose:[0,1,0],hand:false,lost:[],strain:0,weak:null,wind:null,hardest:0,lid:v.lid||(v.fairing?'cover':''),bdry:false,tdry:false,empty:false,now:false,bare:false,early:null,spoiled:false};
  let pi=0, kick=(plan.kick||0)*D2, hop=!!(rt&&plan.hop), dip=plan.dip||FM_DIPS[0], leanAt=0, sinAim=0, cosAim=1, cosHold=1, toGo=0, gapWas=0, hWas=1, ti=0, A=0, mp=null, tq=[0,0,0], said=-1; const TH=plan.throttle||[], leanRate=fmLeanRate(above[0]+f.hood+(BO?BO.prop+BO.dry:0),(ST[0].thrustSL+(BO?BO.thrustSL:0))/((above[0]+f.hood+(BO?BO.prop+BO.dry:0))*FM_G0));
  const L={}; let aero=[], noseWas=Math.PI/2; const turnOf=a=>noseWas=a+2*Math.PI*Math.round((noseWas-a)/(2*Math.PI)); // counted on through a full turn, so a tumble looks like one
  /* what meets the air from stage i up */
  const shape=()=>{ let a=0, side=0; for(let k=f.i;k<N;k++){ if(ST[k].area>a) a=ST[k].area; side+=ST[k].side||0; } A=Math.max(a*.7,a*(f.bare?Math.max(FM_NOSE.none,v.dragK||1):v.dragK||1)+side)+(f.boost?BO.area:0);
    const area=d=>Math.PI/4*d*d, H=B.hulls; aero=[{h:B.top-B.noseLen*.55,s:2*area(B.noseD)}]; let was=B.noseD; for(let k=N-1;k>=f.i;k--){ const d=H[k].D; if(Math.abs(d-was)>.01) aero.push({h:H[k].y0+H[k].H,s:2*(area(d)-area(was))}); was=d; }
    f.spin=!H[f.i].swing&&B.parts.some(p=>p.spin&&p.st===f.i); const foot=H[f.i].foot, len=B.top-foot, dy=len/FB_SEG; for(let j=0;j<FB_SEG;j++){ const h=foot+dy*(j+.5); let d=B.noseD; for(let k=f.i;k<N;k++) if(h<H[k].y0+H[k].H){ d=H[k].D; break; } aero.push({h,c:FB_CROSS*d*dy}); } if(f.boost) aero.push({h:B.boosters.y0+B.boosters.H/2,c:FB_CROSS*B.boosters.side});
    f.fins=B.parts.filter(p=>p.fin&&p.st>=f.i).map(p=>({p,g:0,h:p.y,r:p.r,y:Math.cos(p.a),z:Math.sin(p.a),s:p.fin.slope,area:p.fin.area,move:p.fin.move})); };
  shape();
  const airAt=(alt)=>{ if(alt>=200000){ L.rho=0; L.pr=0; L.snd=274; return; } const h=alt>0?alt*.01:0, n=h|0, k=h-n; L.rho=TR[n]+(TR[n+1]-TR[n])*k; L.pr=TP[n]+(TP[n+1]-TP[n])*k; L.snd=TA[n]+(TA[n+1]-TA[n])*k; };
  const thrust=(pr,left,bl,m)=>{ L.F=L.f1=L.f2=L.Fb=0; if(!f.on) return; const k=pr>=FM_P0?0:1-pr/FM_P0, e=ST[f.i]; let F=e.thrustSL+(e.thrustVac-e.thrustSL)*k; const isp=e.ispSL+(e.ispVac-e.ispSL)*k; L.f1=isp>0?F/(isp*FM_G0)*f.lv:0; if(f.lv<1) F=Math.max(0,F-(1-f.lv)*e.thrustVac); let Fb=0;
    if(f.boost&&!f.bdry){ const T=BO.thrustSL+(BO.thrustVac-BO.thrustSL)*k; L.f2=T/((BO.ispSL+(BO.ispVac-BO.ispSL)*k)*FM_G0)*f.lvB; Fb=f.lvB<1?Math.max(0,T-(1-f.lvB)*BO.thrustVac):T; } L.F=F; L.Fb=Fb; };
  /* all forces on the rocket as it is in x, and what they do to it */
  const rates=(x,K)=>{
    const r=Math.sqrt(x[0]*x[0]+x[1]*x[1]+x[2]*x[2]), ux=x[0]/r, uy=x[1]/r, uz=x[2]/r, alt=r-FM_RE, wd=f.wind; airAt(alt); const m=mp.m; thrust(L.pr,x[13],x[14],m);
    const a=x[6],b=x[7],c=x[8],d=x[9], Xx=1-2*(c*c+d*d),Xy=2*(b*c+a*d),Xz=2*(b*d-a*c), Yx=2*(b*c-a*d),Yy=1-2*(b*b+d*d),Yz=2*(c*d+a*b), Zx=Xy*Yz-Xz*Yy,Zy=Xz*Yx-Xx*Yz,Zz=Xx*Yy-Xy*Yx, wx=x[10],wy=x[11],wz=x[12];
    const ax=x[3]-w*x[1]-(wd?wd[0]*uy:0), ay=x[4]+w*x[0]+(wd?wd[0]*ux:0), az=x[5]-(wd?wd[1]:0), V=Math.sqrt(ax*ax+ay*ay+az*az), M=V/L.snd, q=.5*L.rho*V*V;
    const vX=ax*Xx+ay*Xy+az*Xz, vY=ax*Yx+ay*Yy+az*Yz, vZ=ax*Zx+ay*Zy+az*Zz; let FX=0,FY=0,FZ=0,TX=0,TY=0,TZ=0;
    if(L.rho>0&&V>.5){ const hr=.5*L.rho, mk=f.fins.length?fbLook(FB_FIN_M,M):0;
      for(const p of aero){ const l=(p.s&&vX<0?B.hulls[f.i].foot:p.h)-mp.h, sY=vY+wz*l, sZ=vZ-wy*l; let g; if(p.s) g=-hr*p.s*Math.abs(vX); else g=-hr*p.c*Math.sqrt(sY*sY+sZ*sZ)*(M>1?1.25:1); const y=g*sY, z=g*sZ; FY+=y; FZ+=z; TY-=l*z; TZ+=l*y; }
      for(const p of f.fins){ const l=p.h-mp.h, sY=vY+wz*l-wx*p.r*p.z, sZ=vZ-wy*l+wx*p.r*p.y, s=-sY*p.z+sZ*p.y, tilt=p.move?Math.max(-p.move,Math.min(p.move,p.move*((f.u[2]*p.z+f.u[1]*p.y)*(l>0?-1:1)+f.u[0]))):0; // across the fin's face
        const th=Math.atan2(s,Math.abs(vX))-tilt, at=Math.abs(th), sn=Math.sin(th), co=Math.cos(th), hold=at<FB_STALL?1:Math.max(.35,1-(at-FB_STALL)*2.2), g=-hr*(vX*vX+s*s)*(p.s*mk*sn*co*hold+1.2*p.area*sn*Math.abs(sn)), y=-g*p.z, z=g*p.y; p.g=Math.abs(g); FY+=y; FZ+=z; TX+=p.r*g; TY-=l*z; TZ+=l*y; } }
    if(f.off&&!rt&&x[0]*x[3]+x[1]*x[4]+x[2]*x[5]<0) FY=FZ=0; // spent and falling back it tumbles: what lifts it one moment pushes it down the next
    /* engines: the push goes through the foot of the stage, tilted; off the balance point it turns the rocket */
    const e=B.hulls[f.i], gy=L.F>0?f.u[1]*e.swing:0, gz=L.F>0?f.u[2]*e.swing:0, F=L.F+L.Fb, l=e.foot-mp.h; let pY=L.F*(-gz+(f.held?0:FB_FLAW)), pZ=L.F*gy; if(L.Fb&&B.boosters.swing){ pY-=L.Fb*f.u[2]*B.boosters.swing; pZ+=L.Fb*f.u[1]*B.boosters.swing; }
    FX+=F; if(F>0){ FY+=pY; FZ+=pZ; TY-=l*pZ; TZ+=l*pY; TY-=mp.z*F; TZ+=mp.y*F; if(e.roll) TX+=f.u[0]*L.F*Math.sin(e.swing)*e.D*.3; }
    const small=f.small; TX+=f.u[0]*small[0]; TY+=f.u[1]*small[1]; TZ+=f.u[2]*small[1];
    const drag=q*(M>=8?.18:TC[M*100|0]+(TC[(M*100|0)+1]-TC[M*100|0])*(M*100-(M*100|0)))*A, k=V>.01?drag/V:0, g=FM_MU/(r*r);
    const lx=(FX*Xx+FY*Yx+FZ*Zx-k*ax)/m, ly=(FX*Xy+FY*Yy+FZ*Zy-k*ay)/m, lz=(FX*Xz+FY*Yz+FZ*Zz-k*az)/m;
    K[0]=x[3];K[1]=x[4];K[2]=x[5]; K[3]=lx-g*ux;K[4]=ly-g*uy;K[5]=lz-g*uz; K[6]=.5*(-b*wx-c*wy-d*wz);K[7]=.5*(a*wx+c*wz-d*wy);K[8]=.5*(a*wy-b*wz+d*wx);K[9]=.5*(a*wz+b*wy-c*wx);
    const I=mp.I, R=mp.R; if(f.held) K[10]=K[11]=K[12]=0; else { K[10]=TX/R; K[11]=(TY+(I-R)*wz*wx)/I; K[12]=(TZ+(R-I)*wx*wy)/I; } K[13]=-L.f1; K[14]=-L.f2;
    const gx=x[3]-w*x[1], gy2=x[4]+w*x[0], gV=Math.sqrt(gx*gx+gy2*gy2+x[5]*x[5]), climb=gV>1?(gx*ux+gy2*uy+x[5]*uz)/gV:1, along=V>1?vX/V:1; K[15]=F/m; K[16]=(g-w*w*r)*climb; K[17]=drag/m; K[18]=F/m*(1-along);
    L.r=r;L.alt=alt;L.V=V;L.gV=gV;L.q=q;L.M=M;L.climb=climb;L.g=g;L.m=m;L.felt=Math.sqrt(lx*lx+ly*ly+lz*lz)/FM_G0;L.D=drag;L.push=F;L.heat=q*V;L.X=[Xx,Xy,Xz];L.Y=[Yx,Yy,Yz];L.Z=[Zx,Zy,Zz];L.off=V>5?Math.acos(Math.max(-1,Math.min(1,vX/V))):0;L.vX=vX;L.vY=vY;L.vZ=vZ;L.air=[gx,gy2,x[5]];L.rel=wd?[ax,ay,az]:L.air;L.u=[ux,uy,uz];
  };
  const v2=()=>S[3]*S[3]+S[4]*S[4]+S[5]*S[5], energy=()=>v2()/2-FM_MU/Math.sqrt(S[0]*S[0]+S[1]*S[1]+S[2]*S[2]);
  const flat=()=>{ const r=Math.sqrt(S[0]*S[0]+S[1]*S[1]+S[2]*S[2]), vr=(S[0]*S[3]+S[1]*S[4]+S[2]*S[5])/r; return {r,vr,vh:Math.sqrt(Math.max(0,v2()-vr*vr))}; };
  const orbitNow=()=>{ const E=energy(), {r,vh}=flat(), h=r*vh, a=-FM_MU/(2*E), ecc=Math.sqrt(Math.max(0,1+2*E*h*h/(FM_MU*FM_MU))); return {energy:E,perigee:E<0?a*(1-ecc)-FM_RE:h*h/FM_MU/(1+ecc)-FM_RE,apogee:E<0?a*(1+ecc)-FM_RE:Infinity}; };
  const toTop=()=>{ const {r,vr}=flat(), rv=r*vr, a=-FM_MU/(2*energy()); if(rv<=0) return 0; if(!(a>0)) return 1e9; const es=rv/Math.sqrt(FM_MU*a), E=Math.atan2(es,1-r/a); return (Math.PI-E+es)*Math.sqrt(a*a*a/FM_MU); };
  const steer=()=>{ const {r,vr,vh}=flat(), need=Math.max(0,Math.sqrt(FM_MU/rt)-vh)/cosHold; let go=need, T=0;
    for(let k=f.i;k<N&&go>0;k++){ const s=ST[k], p=k===f.i?S[13]:s.prop, ve=s.ispVac*FM_G0, flow=s.thrustVac/ve*(k===f.i?f.lv:1), m0=k===f.i?mp.m:above[k], dv=ve*Math.log(m0/(m0-p)); T+=go>dv?p/flow+(k<N-1?FM_SEP_GAP:0):m0/flow*(1-Math.exp(-go/ve)); go-=dv; }
    toGo=T; const a=(L.push||ST[f.i].thrustVac)/mp.m; if(T>4) sinAim=Math.max(-.5,Math.min(.95,(6*(f.hand&&r>rt?0:rt-r)/(T*T)-4*vr/T+L.g-vh*vh/r)/a)); else sinAim=Math.max(-.3,Math.min(.6,(L.g-vh*vh/r-vr/Math.max(1,T))/a));
    const lo=Math.sin(Math.max(-1.5,Math.asin(Math.max(-1,Math.min(1,L.climb)))-dip*D2)); if(sinAim<lo) sinAim=lo; cosAim=Math.sqrt(1-sinAim*sinAim); cosHold=Math.max(.5,(cosAim+1)/2); };
  const say=(kind,more)=>f.events.push(Object.assign({t:f.t,kind,alt:L.alt,speed:L.gV},more)), stop=why=>{ f.cut={why,left:fmDvLeft(v,f.i,Math.max(0,S[13]),f.hood),orbit:orbitNow(),sum:Array.from(S.slice(15,19)),air:L.gV}; f.burnout=f.t; f.on=false; f.off=true; f.aimed=false; f.mode=2; };
  /* the strength of the steering, in newton metres at full stick: [roll, pitch and yaw], now */
  const grip=()=>{ const e=B.hulls[f.i], l=Math.abs(e.foot-mp.h); let R=0, T=0; f.small=[0,0];
    for(const p of B.parts) if(p.st===f.i){ const n=(p.push&&f.on?p.push*.8:0)+(p.jets||0); if(n){ f.small[0]+=n*p.r*.7; f.small[1]+=n*Math.abs(p.y-mp.h)*.5; } } if(f.idle&&!f.on&&rt) f.small[1]+=mp.I*(L.q>3?.1:.02); /* a stage that coasts on the computer before it lights again has attitude-control jets, strong enough to hold it in the last of the air */ R=f.small[0]; T=f.small[1];
    if(L.push>0){ T+=L.F*e.swing*l; if(e.roll) R+=L.F*Math.sin(e.swing)*e.D*.3; if(L.Fb&&B.boosters.swing) T+=L.Fb*B.boosters.swing*l; }
    if(L.q>1) for(const p of f.fins) if(p.move){ const n=L.q*p.s*fbLook(FB_FIN_M,L.M)*Math.sin(p.move)*.9; T+=n*Math.abs(p.h-mp.h)*.5; R+=n*p.r; } return [R,T]; };
  /* how hard the air turns it for each radian the nose is off the wind; above zero it wants to swap ends */
  const upset=()=>{ let n=0; for(const p of aero) if(p.s) n+=p.s*(p.h-mp.h); const k=fbLook(FB_FIN_M,L.M); let a=0, b=0; for(const p of f.fins){ const s=p.s*k*(p.h-mp.h); a+=s*p.z*p.z; b+=s*p.y*p.y; } return {worst:L.q*(n+Math.max(a,b)),n:L.q*(n+(a+b)/2)}; };
  const nextHolds=()=>{ const k=f.i+1, s=ST[k], H=B.hulls, m=fbMass(v,B,k,s.prop,0,f.hood,false,false), M=fbLook(FB_FIN_M,L.M), a=d=>Math.PI/2*d*d; let n=a(B.noseD)*(B.top-B.noseLen*.55-m.h), T=s.thrustVac*H[k].swing*(m.h-H[k].foot); for(let j=N-1,was=B.noseD;j>=k;j--){ n+=(a(H[j].D)-a(was))*(H[j].y0+H[j].H-m.h); was=H[j].D; }
    let y=0,z=0; for(const p of B.parts) if(p.st>=k){ if(p.fin){ const g=p.fin.slope*M*(p.y-m.h); y+=g*Math.sin(p.a)**2; z+=g*Math.cos(p.a)**2; if(p.fin.move) T+=L.q*p.fin.slope*M*.17*Math.abs(p.y-m.h); } if(p.push&&p.st===k) T+=p.push*Math.abs(p.y-m.h)*.4; } const up=L.q*(n+Math.max(y,z)); return up<=0||L.q<1500||up/m.I<1&&T>.14*up; };
  const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
  /* where the computer wants the nose */
  const want=()=>{ const u=L.u, e=[u[1],-u[0],0], mix=(s,c)=>[u[0]*s+e[0]*c,u[1]*s+e[1]*c,u[2]*s]; if(f.idle&&!f.aimed&&L.V>200) return L.q>3?L.rel.map(x=>x/L.V):L.X.slice(); /* coasting: nose first, or the last of the air would turn it over; above it the jets only stop its turning, and the engine brings it round when it lights */ if(f.aimed||f.idle){ const n=mix(sinAim,cosAim), a=Math.max(1,ST[f.i].thrustVac/mp.m); n[2]-=Math.max(-.15,Math.min(.15,S[5]/Math.max(12,toGo)/a*3)); return n; }
    if(f.told0&&!hop&&f.mode===2&&f.on&&f.i<N-1&&K1[13]<0&&-S[13]/K1[13]<FB_SETTLE&&L.q>100&&L.V>200) return L.rel.map(x=>x/L.V); // a stage about to run dry leaves nothing to steer with for a while: straight into the air first, so that it does not tip over. Not before a planned coast, which needs the slow turn it has
    if(f.told0&&f.mode<=2&&f.mode>0){ const P=plan.prog; while(pi<P.length-1&&P[pi+1].t<=f.t) pi++; const a=P[pi], b=P[Math.min(P.length-1,pi+1)], k=b.t>a.t?Math.max(0,Math.min(1,(f.t-a.t)/(b.t-a.t))):0, up=a.nose+(b.nose-a.nose)*k, was=a.path+(b.path-a.path)*k, now=Math.asin(Math.max(-1,Math.min(1,L.climb))), g=up+Math.max(-.12,Math.min(.12,(was-now)*1.2)), n=mix(Math.sin(g),Math.cos(g)); n[2]-=Math.max(-.1,Math.min(.1,S[5]/Math.max(60,L.gV)*1.2)); return n; } // in a wind: the turn as it was planned in still air, and back to the planned path
    if(f.mode===0) return [u[0],u[1],u[2]-Math.max(-.03,Math.min(.03,S[5]*.01))]; if(f.mode===1) return mix(Math.cos(f.lean||0),Math.sin(f.lean||0)); const V=L.gV; if(V<1) return u; const n=[L.air[0]/V,L.air[1]/V,L.air[2]/V]; n[2]-=Math.max(-.03,Math.min(.03,S[5]/V)); return n; };
  /* In a wind the nose may not stand off the air it meets by more than the hull takes: closer to the wind, and a little off the planned way. */
  const relief=n=>{ if(!windAt||L.q<1500||L.V<30) return n; const a=L.rel.map(x=>x/L.V), z=Math.hypot(n[0],n[1],n[2]), m=n.map(x=>x/z), c=Math.max(-1,Math.min(1,dot(a,m))), g=Math.acos(c), most=FB_RELIEF*B.hold*D2/(L.q/1000); if(g<=most||g>1) return n; const k=1-most/g, s=Math.sin(g); return m.map((x,j)=>(x*Math.sin((1-k)*g)+a[j]*Math.sin(k*g))/s); };
  /* What each part outside carries, as a share of what it can. The worst is kept in f.strain and f.weak. Those over the limit come off. */
  const bear=()=>{ f.strain=0; f.weak=null; const q=L.q; if(q<500&&L.felt<1) return false; let off=null; const see=(p,x,how)=>{ x/=strong(p.j); if(x>f.strain){ f.strain=x; f.weak=p; } if(x>1) (off=off||[]).push([p,how]); };
    for(const e of f.fins){ const F=e.p.fin; if(!F.tol) continue; const bend=e.g/(FB_FIN_BEND*F.tol*F.slope), shake=q/(FB_FIN_SHAKE*F.lim); see(e.p,Math.max(bend,shake),bend>shake?'bent':'shook'); }
    if(!(f.t<1)) for(const p of B.parts) if(p.st>=f.i){ if(p.mount){ const m=p.kg+p.fuel*(p.st===f.i&&ST[f.i].prop>0?Math.max(0,S[13])/ST[f.i].prop:1); see(p,m*L.felt*FM_G0/(FB_MOUNT*p.mount),'mount'); } else if(p.tough) see(p,q*(1+5*Math.sin(Math.min(1.5,L.off)))/p.tough,'blown'); }
    if(f.strain>f.hardest) f.hardest=f.strain; if(!off) return false;
    for(const [p,how] of off){ B.parts=B.parts.filter(x=>x!==p); f.lost.push({t:f.t,j:p.j,how,what:p.what,st:p.st,q,alt:L.alt}); say('lost',{index:p.st,j:p.j,how,what:p.what,q,off:L.off}); } shape(); mp=fbMass(v,B,f.i,S[13],S[14],f.hood,f.boost,f.drop); return off.some(([p,how])=>how==='mount'); };
  /* Where the hull gives way: the joint or the middle of a tank that is bent hardest for its width. */
  const snap=()=>{ const H=B.hulls, bend=h=>{ let y=0,z=0; for(const p of aero) if(p.h>h){ const l=p.h-mp.h, sY=L.vY+S[12]*l, sZ=L.vZ-S[11]*l, g=p.s?p.s*Math.abs(L.vX):p.c*Math.hypot(sY,sZ); y+=g*sY*(p.h-h); z+=g*sZ*(p.h-h); } return Math.hypot(y,z); }; let best=null; const see=(h,D,where)=>{ const x=bend(h)/D**3; if(!best||x>best.x) best={x,where,h}; };
    for(let k=f.i;k<N;k++){ see(H[k].y0+H[k].H*.5,H[k].D,{kind:'tank',index:k}); if(k<N-1) see(H[k].y0+H[k].H,Math.min(H[k].D,H[k+1].D)*.95,{kind:'joint',index:k}); else see(H[k].y0+H[k].H,B.noseD*.9,{kind:'nose',index:k}); } return best.where; };
  /* the computer's hands: turn toward the mark, no faster than it can stop again */
  const pilot=(h,inp)=>{ const g=grip(), aR=g[0]/mp.R, aT=g[1]/mp.I, W=[S[10],S[11],S[12]], hand=!!(inp&&inp.hand), most=Math.max(4*D2,Math.min(20*D2,leanRate*D2*4)); let need=[0,0,0]; if(hand&&inp.raw) f.mark=null; f.grip=[aR,aT]; const flip=Math.sqrt(Math.max(0,upset().worst)/mp.I), kp=Math.max(1.3,1.1*flip), kd=Math.max(4,2.6*flip); f.flip=flip; // the faster it would swap ends, the quicker the computer must be
    if(hand&&inp.raw){ // the key leans on a stick: a tap is a small push, a long press goes all the way, and it springs back when let go
      const K=f.stick||(f.stick=[0,0,0]); [inp.roll,inp.yaw,inp.pitch].forEach((x,j)=>{ x=x||0; if(x*K[j]<0) K[j]=0; K[j]=x?Math.max(-1,Math.min(1,K[j]+x*h*(FB_STICK+Math.abs(K[j])*1.2))):K[j]*Math.max(0,1-h*8); if(Math.abs(K[j])<.004) K[j]=0; }); const way=j=>K[j]*Math.max(Math.abs(K[j]),FB_EASE); need=[aR*way(0),aT*way(1),aT*way(2)]; } else { f.stick=null;
      let wy=0, wz=0; const turning=hand&&(inp.pitch||inp.yaw); if(hand&&(turning||!f.mark)){ f.mark=null; f.press=turning?(f.press||0)+h:0; const rate=Math.min(most,10*D2,Math.max(D2,.3*B.hold*D2/Math.max(.1,L.q/1000)))*Math.min(1,.2+f.press*.8); wy=(inp.yaw||0)*rate; wz=(inp.pitch||0)*rate; /* gentler where the air is thick */ if(!turning&&Math.hypot(W[1],W[2])<1.5*D2) f.mark=L.X.slice(); }
      else { if(!hand) f.mark=null; else if(inp.drift){ const [dy,dz]=inp.drift, k=f.mark; for(let j=0;j<3;j++) k[j]+=(L.Y[j]*dy+L.Z[j]*dz)*h; const z=Math.hypot(k[0],k[1],k[2]); for(let j=0;j<3;j++) k[j]/=z; } const n=hand?f.mark:relief(want()), c=dot(n,L.X)/Math.hypot(n[0],n[1],n[2]), ang=Math.acos(Math.max(-1,Math.min(1,c))), eY=-dot(n,L.Z), eZ=dot(n,L.Y), s=Math.hypot(eY,eZ)||1, r=Math.min(kp*ang,Math.sqrt(aT*ang),L.q<300&&f.t>30?TURN_THIN:most*2); wy=eY/s*r; wz=eZ/s*r; if(ang<.0005){ wy=wz=0; } f.miss=ang;
        if(!hand){ const z=Math.hypot(n[0],n[1],n[2]), was=f.told; f.told=[n[0]/z,n[1]/z,n[2]/z]; if(was&&f.toldAt===f.i+'/'+f.mode+f.aimed+f.idle){ const d=[0,1,2].map(j=>(f.told[j]-was[j])/hWas), c=.1, F=f.lead=f.lead?f.lead.map((x,j)=>x+(d[j]-x)*c):d; const m=Math.hypot(F[0],F[1],F[2]), k=m>most?most/m:1; wy-=k*dot(F,L.Z); wz+=k*dot(F,L.Y); } else f.lead=null; f.toldAt=f.i+'/'+f.mode+f.aimed+f.idle; } }
      const lim=x=>Math.max(-.5*aT,Math.min(.5*aT,x)); need=[-2*W[0]+(hand?(inp.roll||0)*most*2:0),kd*(wy-W[1]),kd*(wz-W[2])]; f.sum[1]=lim(f.sum[1]+need[1]*h*.6); f.sum[2]=lim(f.sum[2]+need[2]*h*.6); need[1]+=f.sum[1]; need[2]+=f.sum[2]; }
    const slew=h/(flip>2?.12:.25); [aR,aT,aT].forEach((a,j)=>{ const x=a>1e-9?Math.max(-1,Math.min(1,need[j]/a)):0; f.u[j]+=Math.max(-slew,Math.min(slew,x-f.u[j])); }); };
  f.told0=!!(windAt&&plan.prog&&plan.prog.length>1); f.L=L; f.S=S; f.small=[0,0]; const note=()=>f.points.push({t:f.t,alt:L.alt,range:(Math.atan2(S[0],S[1])-w*f.t)*FM_RE,speed:Math.sqrt(v2()),air:L.gV,strain:f.strain,q:L.q,mach:L.M,g:L.felt,climb:L.climb,mass:mp.m,left:Math.max(0,S[13]),bl:f.boost?Math.max(0,S[14]):0,stage:f.i,boosting:f.boost&&!f.bdry,on:f.on,level:f.lv,off:L.off,side:S[2],u:f.u.slice(),X:L.X,Y:L.Y,Z:L.Z,up:L.u,air3:L.air,rel:L.rel,push:L.push,nose:turnOf(Math.atan2(dot(L.X,L.u),L.X[0]*L.u[1]-L.X[1]*L.u[0])),yaw:Math.asin(Math.max(-1,Math.min(1,L.X[2])))});
  /* where it is after the last step, without moving it: what a screen needs between two steps */
  f.peek=()=>{ mp=fbMass(v,B,f.i,S[13],S[14],f.hood,f.boost,f.drop); rates(S,K1); note(); return f.points.pop(); };
  f.guide=()=>f.aimed&&!f.off&&f.on?want():null;
  const handOrbit=()=>{ const o=orbitNow(); if(o.perigee>=(f.off?100000:plan.orbit-FB_ORBIT_LOW)){ if(!f.off) stop('orbit'); f.end='orbit'; } return !!f.end; };
  f.orbitNow=orbitNow; f.w=w; f.orbitGoal=plan.orbit||0; f.tilt=()=>{ const x=S[1]*S[5]-S[2]*S[4], y=S[2]*S[3]-S[0]*S[5], z=S[0]*S[4]-S[1]*S[3]; return Math.acos(Math.max(-1,Math.min(1,-z/(Math.hypot(x,y,z)||1)))); }; // how far its path leans out of the plane it was launched in
  /* --- letting go by hand --- */
  const thin=()=>L.alt>85000&&L.heat<FM_HEAT, weigh=()=>{ mp=fbMass(v,B,f.i,S[13],S[14],f.hood,f.boost,f.drop); };
  f.next=()=>f.boost?'boosters':ST[f.i].drop&&!f.drop?'tank':f.i<N-1?'stage':''; f.thin=thin;
  const loose={boosters(){ const lit=f.on&&!f.bdry&&K1[14]<0?S[14]/-K1[14]:0; S[14]=0; f.boost=f.bdry=false; shape(); say('booster',lit>0?{lit}:null); }, tank(){ const s=ST[f.i]; S[13]=Math.min(S[13],s.prop-s.drop.prop); f.drop=true; f.tdry=false; say('tank',{index:f.i}); },
    stage(){ if(f.hang>0||f.wait>0) return; f.on=f.quiet=f.empty=false; f.askAt=null; f.now=true; f.hang=.05; f.wait=.05+FB_FREE*2; },
    lid(){ if(!thin()){ f.early={alt:L.alt,t:f.t,what:f.lid}; f.bare=f.lid==='cover'; } f.hood=0; const what=f.lid; f.lid=''; shape(); say('fairing',{what}); }};
  f.step=inp=>{
    if(f.end) return false; mp=fbMass(v,B,f.i,S[13],S[14],f.hood,f.boost,f.drop); while(ti<TH.length&&TH[ti].t<=f.t+1e-9){ if(TH[ti].i===f.i){ f.lv=TH[ti].k; f.lvB=TH[ti].b; } const c=TH[ti].turn; if(c){ dip=c.dip; if(f.mode<2) kick=c.kick*D2; hop=!!(rt&&c.hop); } ti++; }
    const hand=f.hand=!!(inp&&inp.hand); if(windAt) f.wind=windAt(L.alt||0,f.t); const own=hand&&!!inp.keep; if(hand&&inp.drop&&f.lifted){ if(inp.drop&1&&f.next()) loose[f.next()](); if(inp.drop&2&&f.lid) loose.lid(); weigh(); }
    if(!own&&(f.bdry||f.tdry||f.empty)){ if(f.bdry) loose.boosters(); if(f.tdry) loose.tank(); if(f.empty) loose.stage(); f.now=false; weigh(); } // the computer clears up what was left hanging on
    if(f.bare&&(L.q>500||L.heat>FM_HEAT*10)) f.spoiled=true; if(inp&&inp.level!=null){ f.lv=inp.level; f.lvB=inp.levelB==null?1:inp.levelB; }
    if(hand){ if(f.idle){ f.idle=false; f.quiet=true; } if(!f.off&&!f.empty&&(!f.boost||f.bdry)&&!ST[f.i].solid&&!(f.hang>0)&&!(f.wait>0)){ if(inp.engine===false&&f.on){ if(f.askAt==null) f.askAt=f.t; if(f.t-f.askAt>3||Math.hypot(S[11],S[12])<.03*D2||!(f.grip&&f.grip[1]>.01)){ f.askAt=null; /* the turning is stopped first: without its engine it may have nothing to stop it with */ f.on=false; f.quiet=true; f.quietAt=f.t; } } else if(inp.engine&&f.quiet){ f.on=true; f.quiet=false; } } }
    else if(f.quiet&&!f.off&&rt){ f.quiet=false; if(L.alt>30000&&f.mode===2){ hop=f.idle=true; f.aimed=false; } else f.on=true; } // the computer takes back a rocket with its engine stopped
    { const was=f.held; f.held=f.i>0&&f.spin&&!f.off&&!(L.q>FB_SPIN_Q); if(f.held&&!was){ S[10]=S[11]=S[12]=0; f.u=[0,0,0]; } } rates(S,K1); const alt=L.alt, V=L.gV;
    if(V>1&&alt>1) f.lifted=true; if(alt>f.apex) f.apex=alt; if((!f.off||f.t===f.burnout)&&L.q>f.maxQ){ f.maxQ=L.q; f.maxQAt=f.t; f.maxQAlt=alt; } if(!f.off&&L.felt>f.maxG) f.maxG=L.felt;
    const load=L.q/1000*Math.min(90,L.off/D2); if(load>f.worst&&(!f.off&&!f.quiet||L.climb>0)){ f.worst=load; f.worstAt=f.t; }
    const torn=f.lifted&&!f.end&&(!f.off&&!f.quiet||L.climb>0)&&bear(); // what happens to it on the way down is not looked at yet
    if(f.t-said>=(plan.every||.25)-1e-9){ said=f.t; note(); }
    if(f.lifted&&alt<=0&&L.climb<0){ f.end='ground'; return false; } if(!f.lifted&&f.t>5&&(f.off||f.quiet)){ f.end='pad'; return false; } if(plan.top&&f.off&&f.lifted&&L.climb<0){ f.end='top'; return false; }
    if(torn){ f.end='broke'; if(!f.off) f.burnout=f.t; say('broke',{load,index:f.i,off:L.off,q:L.q,part:f.lost[f.lost.length-1]}); return false; }
    if(load>B.hold&&(!f.off&&!f.quiet||!rt&&L.climb>0&&alt>=f.apex)){ f.end='broke'; if(!f.off) f.burnout=f.t; say('broke',{load,index:f.i,off:L.off,q:L.q,where:snap()}); return false; }
    if(plan.live&&(rt&&(f.off||f.quiet||f.empty)&&load>B.hold*3&&L.climb<0||!(V<20000))){ f.end='fell'; return false; }
    if((f.hood||f.lid)&&!own&&alt>85000&&L.heat<FM_HEAT){ f.hood=0; say('fairing',{what:f.lid}); f.lid=''; mp=fbMass(v,B,f.i,S[13],S[14],0,f.boost,f.drop); }
    if(f.mode===0&&V>=FM_KICK_V&&alt>=FM_CLEAR){ f.mode=kick?1:2; leanAt=f.t; }
    if(f.mode===1){ const path=Math.acos(Math.min(1,L.climb)); if(path>=kick||alt>60000) f.mode=2; else f.lean=Math.max(path,Math.min(kick,leanRate*D2*(f.t-leanAt),path+Math.min(D2*Math.min(dip,25,FM_LEAN_Q/Math.max(1,L.q)),.35*grip()[1]/Math.max(1,Math.abs(upset().worst))))); }
    if(rt&&!f.off&&!f.aimed&&f.t>20&&f.mode===2&&L.q<FM_THIN_Q&&alt>35000&&!f.boost&&!hop) f.aimed=true;
    if(rt&&plan.live&&!f.off&&(hand||f.quiet)&&alt>100000&&handOrbit()) return false;
    f.cue=''; if(hand&&hop&&!f.off&&!f.boost&&f.mode===2&&alt>30000){ // a climb planned with a coast: the pilot is told when to stop the engine, and when to light it
      if(f.quiet){ steer(); f.late=toTop()-toGo/2-2-Math.acos(Math.max(-1,Math.min(1,L.X[0]*L.u[1]-L.X[1]*L.u[0])))/Math.max(4*D2,Math.min(20*D2,leanRate*D2*4)); /* a little early: a hand is slower, and the nose has wandered in the coast */ f.cue=f.late>0?'coast':'light'; f.aimed=true; } else if(f.on&&!f.aimed&&!ST[f.i].solid&&L.q<FM_THIN_Q*4&&orbitNow().apogee>=plan.orbit+Math.max(0,100000-alt)*.06){ f.cue='cut'; f.cueAt=f.cueAt||f.t; if(f.t-f.cueAt>8) f.aimed=true; } }
    let soon=0; if(hop&&!hand&&!f.off&&!f.aimed&&!f.boost&&f.mode===2&&alt>30000&&(f.idle||f.on)){
      if(f.on&&!ST[f.i].solid&&L.q<FM_THIN_Q*4){ const short=plan.orbit+Math.max(0,100000-alt)*.06-orbitNow().apogee; if(short>0){ if(gapWas>short) soon=short/((gapWas-short)/hWas)+1e-3; gapWas=short; } else { f.on=false; f.idle=true; say('cut',{index:f.i}); } }
      if(f.idle){ steer(); const late=toTop()-toGo/2; if(late>.01) soon=late; else { f.idle=false; f.on=true; f.aimed=true; say('light',{index:f.i}); } } }
    else if(hop&&!hand&&!f.off&&!f.aimed&&f.on&&!f.boost&&f.mode===2&&alt>90000&&L.climb<=0) f.aimed=true;
    if(rt&&f.on&&f.aimed) steer();
    const thick=L.q>300||f.t<20; let h=thick?.04:f.off?(alt>120000?1:.1):L.q<20&&f.t>60?.2:.1, ev=''; if(f.flip>2.5) h=Math.min(h,plan.live?Math.max(.003,.25/f.flip):.02); if(plan.dt&&thick) h=plan.dt; if(f.off&&L.q>20000){ const u=upset(); h=Math.min(h,Math.max(.002,.3/Math.sqrt(Math.max(Math.abs(u.n),Math.abs(u.worst))/mp.I+1e-9))); } /* falling back fast, the air swings it quicker than a long step can follow */ if(rt&&f.on&&f.aimed&&toGo<8*h) h=Math.max(.02,toGo/8); if(soon>0&&soon<h) h=soon; const take=(x,what)=>{ if(x<=h+1e-9){ h=Math.max(1e-6,x); ev=what; } };
    if(ti<TH.length) take(TH[ti].t-f.t,'throttle'); if(f.hang>0) take(f.hang,'part'); if(f.wait>0) take(f.wait,'light');
    if(f.on){ if(K1[13]<0){ take(-S[13]/K1[13],'dry'); const s=ST[f.i]; if(s.drop&&!f.drop&&!f.tdry) take(-(S[13]-(s.prop-s.drop.prop))/K1[13],'drop'); } if(f.boost&&K1[14]<0) take(-S[14]/K1[14],'boost'); if(plan.cutoff&&f.i===N-1&&plan.cutoff>f.t) take(plan.cutoff-f.t,'cut'); }
    if(!f.lifted&&L.push<=mp.m*L.g){ S[13]+=K1[13]*h; S[14]+=K1[14]*h; S[15]+=K1[15]*h; S[16]+=K1[15]*h; const a=w*h, x=S[0], y=S[1]; S[0]=x*Math.cos(a)+y*Math.sin(a); S[1]=y*Math.cos(a)-x*Math.sin(a); S[3]=w*S[1]; S[4]=-w*S[0]; }
    else { if(!f.held) pilot(h,inp); const near=rt&&f.on&&f.aimed&&!hand, goal=-FM_MU/(2*(rt||1)), was=near?energy():0; for(let j=0;j<NS;j++) X[j]=S[j]+K1[j]*h/2; rates(X,K2); for(let j=0;j<NS;j++) S[j]+=K2[j]*h; const n=Math.hypot(S[6],S[7],S[8],S[9]); for(let j=6;j<10;j++) S[j]/=n; if(f.off) for(let j=10;j<13;j++) S[j]=Math.max(-30,Math.min(30,S[j]));
      if(!f.lifted){ S[10]=S[11]=0; S[12]=-w; } if(near&&energy()>=goal){ const now=energy(), back=h*(now-goal)/Math.max(1e-9,now-was); for(let j=0;j<6;j++) S[j]-=K2[j]*back; for(let j=13;j<NS;j++) S[j]-=K2[j]*back; f.t+=h-back; stop('orbit'); f.end='orbit'; return false; } }
    f.t+=h; hWas=h; if(f.wait>0) f.wait=ev==='light'?0:f.wait-h; if(f.hang>0) f.hang=ev==='part'?0:f.hang-h;
    if(ev==='part'&&!f.now&&f.late<60&&L.climb>0&&!nextHolds()){ f.hang+=.5; f.wait+=.5; f.late+=.5; ev=''; } // a stage let go in thick air would be turned over: the computer coasts to thinner air first
    if(ev==='part'){ say('stage',{index:f.i,left:Math.max(0,S[13])}); f.i++; f.lv=f.lvB=1; f.drop=f.tdry=f.now=false; S[13]=ST[f.i].prop; shape(); f.sum=[0,0,0]; } // the empty stage holds the rest straight until just before the next engine lights
    else if(ev==='light'){ if(hop&&!hand&&!f.aimed&&orbitNow().apogee>=plan.orbit) f.idle=true; else if(hand&&inp.engine===false){ f.quiet=true; f.quietAt=f.t; } else { f.on=true; say('light',{index:f.i}); } }
    else if(ev==='boost'){ S[14]=0; if(own){ f.bdry=true; say('spent',{what:'boosters'}); } else { f.boost=false; shape(); say('booster'); } } else if(ev==='drop'){ if(own){ f.tdry=true; say('spent',{what:'tank'}); } else { f.drop=true; say('tank',{index:f.i}); } } else if(ev==='cut') stop('command');
    else if(ev==='dry'){ S[13]=0; if(f.boost){ S[14]=0; if(own) f.bdry=true; else { f.boost=false; say('booster'); } } if(f.i<N-1&&own){ f.on=false; f.empty=true; say('spent',{what:'stage'}); } else if(f.i<N-1){ say('dry',{index:f.i}); f.on=false; f.hang=FM_SEP_GAP-FB_FREE; f.wait=FM_SEP_GAP; } else { stop('dry'); if(rt&&!(plan.live&&!handOrbit())) f.end=f.end||'short'; } }
    if(f.t>20000) f.end='time'; return !f.end;
  };
  f.result=()=>{ if(f.end&&said<f.t&&mp){ said=f.t; rates(S,K1); note(); } const {r,vr,vh}=flat(), sum=f.cut?f.cut.sum:Array.from(S.slice(15,19)), orbit=f.cut?f.cut.orbit:orbitNow(), miss=rt?Math.hypot(Math.sqrt(FM_MU/rt)-vh,vr)+Math.max(0,rt-r)*.0012:0, trim=rt?Math.hypot(Math.sqrt(FM_MU/r)-vh,vr)+Math.max(0,rt-10000-r)*.0015:0, left=f.cut?f.cut.left:0;
    const margin=!rt?null:f.end==='orbit'?(trim>150?Math.min(left-trim,-trim):left-trim):f.end==='short'?-Math.max(1,miss):-12000; return {end:f.end,quietAt:f.quiet?f.quietAt:0,tilt:f.tilt(),ok:!!rt&&margin>=0,margin,trim,t:f.t,burnout:f.burnout,orbit,maxQ:f.maxQ,maxQAt:f.maxQAt,maxQAlt:f.maxQAlt,maxG:f.maxG,apex:f.apex,range:(Math.atan2(S[0],S[1])-w*f.t)*FM_RE,worst:f.worst,worstAt:f.worstAt,hardest:f.hardest,lost:f.lost,events:f.events,points:f.points,sum:{engine:sum[0],gravity:sum[1],drag:sum[2],steering:sum[3]},left,state:{r,vr,vh,w},plan}; };
  return f;
}
const fbFly=(v,B,plan)=>{ const f=fbFlight(v,B,plan); for(let n=0;n<200000&&f.step();n++); return f.result(); };
/* The computer knows its own rocket: it flies the planned turn on the body, and leans a little more or less where that serves better. */
function fbBest(v,B,plan,good,best,rough){
  const see=(k,hop)=>{ const f=fbFly(v,B,Object.assign({},plan,{kick:plan.kick*k,hop,every:1e9})); return {k,hop,score:f.end==='broke'?-20000+f.t:good?good(f):f.end==='orbit'?f.margin-3*f.trim:f.margin,ok:f.ok}; }, H=!!plan.hop, take=(k,hop)=>{ const c=see(k,hop); if(c.score>b.score) b=c; };
  let b=see(good?1:.85,H); const done=()=>best!=null&&b.ok&&b.score>=best-60, out=()=>Object.assign({},plan,{kick:plan.kick*b.k,hop:b.hop}); if(!(plan.kick>0)||good&&b.score>=0) return Object.assign({},plan); // most bodies want a little less lean than the point
  if(!good) for(const k of [1,.7]){ if(done()) return out(); take(k,H); } if(done()) return out();
  for(const k of b.ok&&b.score>150?[]:good?[.7,.45,.25,.12,.06,.03,1.3]:[.92,.78,.6,.5,.42,1.1]){ take(k,H); if(good&&b.score>=0) break; }
  if(rough&&!good){ if(b.score>-2000) for(const q of [1.05,1/1.05]) take(b.k*q,b.hop); return out(); }
  if(!good&&!b.ok) for(const k of [2.4,1.6,1.1,.8,.55,.35]) take(k,!H); // coasting to the top and lighting again, or not
  if(!good||b.score<0) for(const d of b.ok||good?[.05,.02]:[.15,.08,.04,.02]) for(let n=0,was=null;n<(b.ok||good?1:3)&&was!==b;n++){ was=b; for(const q of [1+d,1/(1+d)]) take(was.k*q,was.hop); } return out();
}
