/* ---------- OV-X7e: touchdown ----------
   From the first foot that meets the ground until it stands still, a lander is a stiff body on springy legs. Every foot, the corners of the hull and the engine bell each meet the ground where it really is. So it rocks, bounces, slides downhill, digs a leg in, or goes over on its side and rolls, as its stance, its balance and the pull of that world have it.
   It counts in a small frame of its own at the place of first contact: metres east, north and up. S.body is that state: {at: the place, base: its height, c: the middle of its weight, v, x and y: the way its front and its top point, w: how it turns (rad/s), t: since contact, still, ...}. groundMove() hands over to it and takes the lander back when its engine lifts it off again. No random numbers. */
const TOUCH_STEP=1/200, TOUCH_GRIP=.62, TOUCH_MOST=90, TOUCH_LEAN=35, TOUCH_FAST=12, TOUCH_SHORT=.8; // s; friction on dust and stone, more when it skids and digs in (a leg crushes at a set load, and what it crushed does not spring back); s it may roll; degrees at which it does not count as standing; m/s at which nothing holds; m a broken leg gives way
const _touch=new WeakMap();
/* What of a design can touch, metres from the middle of its feet: feet, hull corners, bell. */
function touchShape(K,S){
  const D=K.design||ROBOT_STOCK, was=_touch.get(D); const m=Math.round(groundMass(K,S)/100)/10, fold=Math.round(legFoldAt(S,S.t)*50)/50; if(was&&was.m===m&&was.fold===fold) return was; /* in steps of 0.1 t, so that the same landing is always the same */ const F=landerFacts(D,m), C=LANDER_CABINS[D.cabin], B=LANDER_BASES[D.base], low=F.low, ring=(r,y,n)=>Array.from({length:n},(_,i)=>{ const a=(i+.5)/n*2*Math.PI, q=typeof r==='function'?r(a*180/Math.PI):r; return [q*Math.cos(a),y-low,q*Math.sin(a)]; }), com=[F.com[0],F.com[1]-low,F.com[2]], feet=!fold?F.feet.map(f=>[f[0],f[2]-low,f[1]]):landerSpread(D).filter(q=>q.d.reach).map(q=>{ const [x,y]=legFoot(q.d.reach,fold), a=q.a*Math.PI/180, r=q.r+x; return [r*Math.cos(a),q.p.y+y-low,r*Math.sin(a)]; }); /* legs that are not out stand where they have got to */
  const P=feet.map(p=>({p,foot:true})).concat(ring(B.r,1.4,6).map(p=>({p})),ring(C.r,C.top,6).map(p=>({p,top:true})),[{p:[0,.48-low,0],bell:true}]), r=Math.max(...P.map(q=>Math.hypot(q.p[0],q.p[2]))), O={m,fold,loose:fold>.03&&fold<.97,com,P,soft:F.soft,hard:F.hard,feet:F.feet.length,reach:r,k2:(3*2.1*2.1+Math.pow(C.top-low,2))/12}; _touch.set(D,O); return O;
}
/* Heights round the place of contact, a hand's breadth apart, worked out as they are asked for. They are not saved. */
const _touchLand=new WeakMap(), TOUCH_GRID=.3;
function touchHigh(b,B,e,n){
  if(!groundRough(b)) return 0; let M=_touchLand.get(B); if(!M) _touchLand.set(B,M=new Map()); const x=e/TOUCH_GRID, y=n/TOUCH_GRID, i=Math.floor(x), j=Math.floor(y), u=x-i, v=y-j, at=(i,j)=>{ const k=i*100003+j; let h=M.get(k); if(h===undefined) M.set(k,h=groundHigh(b,groundPast(b,B.at,i*TOUCH_GRID,j*TOUCH_GRID))-B.base); return h; }; return at(i,j)*(1-u)*(1-v)+at(i+1,j)*u*(1-v)+at(i,j+1)*(1-u)*v+at(i+1,j+1)*u*v;
}
const touchZ=B=>ocCross(B.x,B.y), touchOut=(B,z,p)=>[0,1,2].map(i=>B.x[i]*p[0]+B.y[i]*p[1]+z[i]*p[2]);
/* The lander's own axes from where it points: its front looks north when it stands straight. */
function touchAxes(nose,way){ const x=ocUnit(ocMix(way,nose,-ocDot(way,nose))); return [x,nose]; }
const groundFront=(b,up)=>ocUnit(ocMix(ocCross(groundPole(b),up),[1e-6,0,0],1));
/* Has something of it reached the ground? Asked only in the last metres. */
function touchNow(b,K,S){
  const high=groundOver(b,S.p,S.t); if(high>6) return false; if(!groundRough(b)||S.top) return high<=0; const T=touchShape(K,S), at=groundUnder(b,S.p,S.t), base=groundHigh(b,at), r0=ocLen(S.p)-groundR(b)-base, [E,N,U]=groundEast(b,at,S.t), loc=v=>[ocDot(v,E),ocDot(v,N),ocDot(v,U)], y=loc(S.nose), [x]=touchAxes(y,loc(S.way||groundFront(b,U))), B={x,y,at,base}, z=touchZ(B);
  for(const q of T.P){ const p=touchOut(B,z,q.p); if(high<3+T.reach&&r0+p[2]-(groundHigh(b,groundPast(b,at,p[0],p[1]))-base)<=0) return true; } return high<=0;
}
/* First contact: from the stars into the small frame. */
function touchBegin(b,K,S){
  const T=touchShape(K,S), at=groundUnder(b,S.p,S.t), base=groundHigh(b,at), [E,N,U]=groundEast(b,at,S.t), loc=v=>[ocDot(v,E),ocDot(v,N),ocDot(v,U)], y=loc(S.nose), [x]=touchAxes(y,loc(S.way||groundFront(b,U))), v=loc(ocLess(S.v,groundWind(b,S.p))), B={at,base,x,y,v,...(S.legState?(S.legState={t:S.t,k:T.fold,to:S.legState.to,stuck:true},null):null),w:[0,0,0],t:0,still:0,down:Math.max(0,-v[2]),side:Math.hypot(v[0],v[1]),lean:Math.acos(clampA(y[2],-1,1))*180/Math.PI,broke:[],hit:0};
  const z=touchZ(B); B.c=ocMix([0,0,ocLen(S.p)-groundR(b)-base],touchOut(B,z,T.com),1); let deep=0; for(const q of T.P){ const p=ocMix(B.c,touchOut(B,z,ocLess(q.p,T.com)),1); deep=Math.max(deep,touchHigh(b,B,p[0],p[1])-p[2]); } B.c[2]+=deep; S.body=B; return B; /* it may have come a little too far in one step */
}
/* Back among the stars, for the picture and for whoever flies on. */
function touchPlace(b,K,S){
  const B=S.body, T=touchShape(K,S), z=touchZ(B), o=ocLess(B.c,touchOut(B,z,T.com)), s=groundPast(b,B.at,o[0],o[1]), [E,N,U]=groundEast(b,B.at,S.t), out=v=>ocMix(ocMix(ocTimes(E,v[0]),N,v[1]),U,v[2]); S.p=ocTimes(groundDir(b,s,S.t),groundR(b)+B.base+o[2]); S.v=ocMix(groundWind(b,S.p),out(B.v),1); S.nose=ocUnit(out(B.y)); S.way=ocUnit(out(B.x)); return s;
}
/* One stretch of h seconds. u: the same two orders as ever. */
function touchMove(b,K,S,u,h){
  const B=S.body, m=groundMass(K,S), T=touchShape(K,S), g=groundG(b), I=m*T.k2, n=Math.max(1,Math.ceil(h/TOUCH_STEP-1e-6)), dt=h/n, [E,N,U]=groundEast(b,B.at,S.t), legs=Math.max(3,T.feet), k=m*170/legs, c=m*19/legs; let thr=u.thr>0&&S.fuel>0?clampA(u.thr,GROUND_FLOOR,1):0; const want=[ocDot(u.nose,E),ocDot(u.nose,N),ocDot(u.nose,U)];
  for(let i=0;i<n;i++){ const z=touchZ(B); let F=[0,0,-m*g], Q=[0,0,0], on=0, clear=1e9;
    T.P.forEach((q,j)=>{ let p=q.p; if(q.foot&&B.broke.includes(j)) p=[p[0],p[1]+TOUCH_SHORT,p[2]]; const r=touchOut(B,z,ocLess(p,T.com)), at=ocMix(B.c,r,1), deep=touchHigh(b,B,at[0],at[1])-at[2]; clear=Math.min(clear,-deep); if(deep<=0) return; on++; const e=.35, G=[touchHigh(b,B,at[0]-e,at[1])-touchHigh(b,B,at[0]+e,at[1]),touchHigh(b,B,at[0],at[1]-e)-touchHigh(b,B,at[0],at[1]+e),2*e], N=ocUnit(G), v=ocMix(B.v,ocCross(B.w,r),1), vn=ocDot(v,N), d=deep*N[2];
      if(vn<0&&!q.touching){ if(q.foot){ if(-vn>(T.loose?.3:T.hard)&&!B.broke.includes(j)) B.broke.push(j); } else if(q.bell) B.bell=true; else B.hit=Math.max(B.hit,-vn); } const push=Math.max(0,k*d-c*vn)*(vn>0?Math.max(.12,1-3*vn):1), load=q.foot?Math.min(m*26/legs,push):push, t=ocMix(v,N,-vn), s=ocLen(t), drag=s>1e-6?Math.min((TOUCH_GRIP+.06*Math.min(s,6))*load,s*m*90/legs):0, f=ocMix(ocTimes(N,load),s>1e-6?ocTimes(t,1/s):[0,0,0],-drag); F=ocMix(F,f,1); Q=ocMix(Q,ocCross(r,f),1); if(!q.foot&&!q.bell) B.down_=true; });
    if(thr){ const burn=thr*K.thrust/K.ve*dt; F=ocMix(F,B.y,thr*K.thrust); S.fuel=Math.max(0,S.fuel-burn); if(!S.fuel) thr=0; } if(B.t<6||thr){ /* its small jets hold it upright as long as it is being flown */ const x=ocCross(B.y,want); Q=ocMix(Q,ocMix(ocTimes(x,Math.min(1,.16/Math.max(.001,ocLen(x)))),B.w,-.6),I*.8); }
    B.v=ocMix(B.v,F,dt/m); B.c=ocMix(B.c,B.v,dt); B.w=ocTimes(ocMix(B.w,Q,dt/I),on?1-.4*dt:1); const a=ocTimes(B.w,dt); B.x=ocMix(B.x,ocCross(a,B.x),1); B.y=ocUnit(ocMix(B.y,ocCross(a,B.y),1)); B.x=ocUnit(ocMix(B.x,B.y,-ocDot(B.x,B.y))); B.t+=dt; S.t+=dt;
    if(thr&&!on&&clear>.35&&B.t>.3){ B.away=true; break; } B.still=!thr&&on&&ocLen(B.v)<.03&&ocLen(B.w)<.012?B.still+dt:0; if(B.still>1||B.t>TOUCH_MOST&&!thr){ B.over=true; break; } }
  const at=touchPlace(b,K,S); S.thr=thr; if(B.away){ delete S.body; if(S.legState) S.legState={t:S.t,k:S.legState.k,to:S.legState.to}; } else if(B.over) touchEnd(b,K,S,at); return S;
}
/* It lies still. What became of it? */
function touchEnd(b,K,S,at){
  const B=S.body, T=touchShape(K,S), tilt=Math.acos(clampA(B.y[2],-1,1))*180/Math.PI, slid=Math.hypot(...ocLess(B.c,touchOut(B,touchZ(B),T.com)).slice(0,2)), high=ocLen(S.p)-groundR(b), fell=tilt>TOUCH_LEAN; let grade='soft', why='';
  if(fell){ grade='crash'; why=T.fold>.03?'its legs were not out, and it fell over':T.feet<3?'it had too few legs to stand on':slid>T.reach*2.5?'it went over and rolled':B.broke.length?'its legs broke and it fell over':B.side>1.5?'it was still moving sideways, and tipped over':'it tipped over on the slope'; } else if(B.hit>2.5){ grade='crash'; why='it came down too fast'; }
  else if(T.fold>.03){ grade='hard'; why=T.loose?'its legs were not locked, and gave way':'its legs were not out'; } else if(B.broke.length){ grade='hard'; why=`${B.broke.length===1?'a leg':B.broke.length+' legs'} broke under it`; } else if(B.bell){ grade='hard'; why='the engine bell struck the ground'; } else if(B.down_){ grade='hard'; why='its hull struck the ground'; } else if(B.side>3){ grade='hard'; why='it skidded over the ground'; } else if(B.down>T.soft){ grade='hard'; why='the legs buckled under the weight'; } else if(tilt>20){ grade='hard'; why=`it stands leaning ${Math.round(tilt)}°`; }
  S.over={grade,why,...(T.fold?{fold:T.fold}:null),v:Math.round(B.down*100)/100,h:Math.round(B.side*100)/100,tilt:Math.round(tilt*10)/10,slid:Math.round(slid*10)/10,at,high:Math.round(high*100)/100,rest:[B.x,B.y].map(v=>v.map(q=>Math.round(q*1e4)/1e4))}; delete S.body;
}
/* How something that stands there points at second t: {nose, way}. */
function groundRest(b,at,rest,t){ const [E,N,U]=groundEast(b,at,t); if(!rest) return {nose:U,way:groundFront(b,U)}; const out=v=>ocUnit(ocMix(ocMix(ocTimes(E,v[0]),N,v[1]),U,v[2])); return {nose:out(rest[1]),way:out(rest[0])}; }
