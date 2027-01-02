/* ---------- OV-P4d-3: outside ----------
   One of the crew goes out of the hatch of a craft on the orbit screen: first on a line, later, with research, free with a jet pack (WALK_KIT).
   _orb.walk is the walk under way. Places are metres from the middle of the craft: right, up (away from the Earth), forward (where its nose points). While somebody is out the craft hold still beside each other, so the hull and what is near stand fixed in those axes.
   walkHull() is the only judge of what can be touched, made from shipPlan() like the picture. walkJobs() says what there is to do out there and walkWhy() whether anybody may go out. No chance in any of it.
   On the hull the hands do the moving and cost nothing. Away from it a push costs gas. On a line nobody can be lost; with a jet pack the ship can come and fetch them (WALK_FETCH). */
const WALK_BODY=.5, WALK_REST=.55, WALK_NEAR=1.5, WALK_HAND=.5, WALK_KICK=.35, WALK_HURT=1.5, WALK_FETCH=10, WALK_LAST=600, WALK_MEND=900, WALK_DON=60; // m round the body, m from the hull when holding on, m that hands reach to do something, m/s along the hull, m/s of a push with the legs, m/s that hurts, m/s it costs the ship, s of air at which they come in, s to straighten a port, s to put a jet pack on or back
/* What they go out with: m it reaches, m/s of gas, m/s² of push, s of air; `still`: it stops by itself; `flies`: it finds its own way. */
const WALK_KIT={
  line:{name:'On a line',reach:25,gas:5,push:.06,air:14400,research:'orbital_eva'},
  jet_1:{name:'Jet pack',reach:100,gas:15,push:.08,air:18000,research:'jet_pack'},
  jet_2:{name:'Large jet pack',reach:300,gas:30,push:.10,air:21600,still:true,research:'jet_pack_2'},
  jet_3:{name:'Jet pack that flies itself',reach:500,gas:45,push:.12,air:25200,still:true,flies:true,research:'jet_pack_3'}};
const WALK_JETS=['jet_3','jet_2','jet_1'], walkJet=()=>WALK_JETS.find(k=>state.research[WALK_KIT[k].research])||null;

/* A jet pack is too wide for the hatch, so it waits outside on a rack, behind the hatch on top of the service section: m its frame reaches behind the astronaut, in front of them, below and above their middle, and half its width. From the meshes in suit_kit.py. */
const WALK_PACKS={jet_1:[.475,.345,-.165,.805,.34],jet_2:[.585,.385,-.231,.831,.41],jet_3:[.382,.177,-.115,.665,.29]}, WALK_RACK=.15;

/* --- the hull --- */
/* The round pieces and boxes of a craft, `z` along its nose. */
function walkSolids(x){
  const S=shipOf(x), R=[], B=[], put=(r,a,b)=>{ if(r>0&&b>a) R.push({r,a,b}); }; if(!S||!shipDock(x)||!/capsule|pod|tug/.test(x.kind)){ const D=dockSize(x); D.boxes.forEach((b,i)=>{ if(i||x.kind==='station') B.push([b[0],b[1],b[2],b[3],-b[5],-b[4]]); else put(Math.min(b[1],b[3]),-b[5],-b[4]); }); return {R,B,nose:D.nose,wide:D.wide}; }
  const p=shipPlan(S,x.kind); for(const [id,y,w,h,over,to] of p.parts){
    if(/^dome/.test(id)) for(let i=0;i<4;i++){ const k=i/4, r=w*Math.sqrt(1-k*k), a=.62*w*k, b=.62*w*(k+.25); over?put(r,y-b,y-a):put(r,y+a,y+b); }
    else if(/^(side|home|work)/.test(id)) put(w,y,y+h); else if(id==='neck') for(let i=0;i<3;i++) put(w+(to-w)*(i+.5)/3,y+h*i/3,y+h*(i+1)/3); else if(id==='bottles') put(to*.8+w,y-w,y+w); else if(id==='plate') put(w,y,y+h); else if(/^truss/.test(id)) put(w*.6,y,y+h);
    else if(id==='tug') put(1.05,y,y+2.27); else if(id==='pod') put(1.05,y,y+2.66); else if(/^chute/.test(id)) put(w,y,y+h); else if(id==='port') put(.45,y-.28,y); else if(id==='load'){ const b=bodyOf(S.load.body); put(b.wide,y,y+b.topY); }
    else if(/^cap_/.test(id)){ const C=SHIP_CAPS[+id.slice(4)]; for(let i=0;i<4;i++) put(C[0]+(C[1]-C[0])*(i+.4)/4,y+C[2]*i/4,y+C[2]*(i+1)/4); }
  }
  put(p.flame*.8,p.foot,p.foot+1.2); for(const w of p.wings) B.push([-w[1],w[1],-.06,.06,w[0]-w[2],w[0]+w[2]]); return {R,B,nose:p.top,wide:p.wide,plan:p};
}
/* Where its hatch is: on the upper side of the cabin, or of the widest part near the nose. {at, n}: in its own axes, and the way out. */
function walkDoor(x,H){ const p=H.plan, c=p&&p.parts.find(q=>/^cap_/.test(q[0])); if(!c) return {at:[0,H.wide,H.nose-1.2],n:[0,1,0]}; const C=SHIP_CAPS[+c[0].slice(4)], k=.42, lean=Math.atan2(C[0]-C[1],C[2]); return {at:[0,C[0]+(C[1]-C[0])*k,c[1]+C[2]*k],n:[0,Math.cos(lean),Math.sin(lean)]}; }
/* Where the pack waits, or null: {at, n: on the hull and the way out, spot: where the astronaut stands to have it on their back, top: over the pack, box: what it fills}. In its own axes. */
function walkRack(x,H){
  const kit=walkJet(), q=x.kind==='capsule'&&H.plan&&H.plan.parts.find(p=>p[0]==='work_1'); if(!kit||!q) return null; const [back,front,lo,hi,half]=WALK_PACKS[kit], w=q[2], z=q[1]+q[3]/2, off=back+WALK_RACK, mid=(lo+hi)/2;
  return {kit,at:[0,w,z],n:[0,1,0],spot:[0,w+off,z-mid],top:[0,w+off+front,z],box:[-half,half,w,w+off+front,z+lo-mid,z+hi-mid]};
}
/* Everything near, in the axes of the craft: its own, what it is docked to, and what lies alongside. */
function walkPlace(O){
  const a=orbCraft(), out=[], add=(x,off,flip)=>{ const H=walkSolids(x), s=flip?-1:1, D=walkDoor(x,H), K=walkRack(x,H), turn=v=>[v[0],v[1],v[2]*s], put=v=>ocMix(off,turn(v),1), rack=K&&{kit:K.kit,n:K.n,at:put(K.at),spot:put(K.spot),top:put(K.top)}; if(K) H.B.push(K.box); out.push({x,off,flip,rack,R:H.R.map(q=>({r:q.r,a:Math.min(q.a*s,q.b*s),b:Math.max(q.a*s,q.b*s)})),B:H.B.map(b=>[b[0],b[1],b[2],b[3],Math.min(b[4]*s,b[5]*s),Math.max(b[4]*s,b[5]*s)]),nose:ocMix(off,[0,0,s],H.nose),face:[0,0,s],door:ocMix(off,turn(D.at),1),way:turn(D.n)}); };
  add(a,[0,0,0],false); const b=a.dockedTo&&orbitAssetById(a.dockedTo); if(b) add(b,[0,0,dockSize(a).nose+dockSize(b).nose],true); const T=orbStands(); if(T&&T.beside){ const F=dockFrame(O.s); add(T.b.asset||T.b,dockIn(F,ocLess(T.q.p,O.s.p)),true); } return out;
}
/* How far a place is from the nearest hull, less than nothing inside it. */
function walkAway(W,p){
  let d=1e9; for(const c of W.near){ const x=p[0]-c.off[0], y=p[1]-c.off[1], z=p[2]-c.off[2]; for(const q of c.R){ const h=(q.b-q.a)/2, u=Math.hypot(x,y)-q.r, v=Math.abs(z-(q.a+q.b)/2)-h, e=Math.min(Math.max(u,v),0)+Math.hypot(Math.max(u,0),Math.max(v,0)); if(e<d) d=e; }
    for(const b of c.B){ const u=Math.abs(x-(b[0]+b[1])/2)-(b[1]-b[0])/2, v=Math.abs(y-(b[2]+b[3])/2)-(b[3]-b[2])/2, w=Math.abs(z-(b[4]+b[5])/2)-(b[5]-b[4])/2, e=Math.min(Math.max(u,v,w),0)+Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0)); if(e<d) d=e; } } return d;
}
function walkOut(W,p){ const e=.02, n=[0,1,2].map(i=>{ const a=p.slice(), b=p.slice(); a[i]+=e; b[i]-=e; return walkAway(W,a)-walkAway(W,b); }); return ocLen(n)>1e-9?ocUnit(n):[0,1,0]; }

/* --- going out --- */
/* Why nobody can go outside now, or ''. how: 'line' or 'jet'. */
function walkWhy(a,how){
  const O=_orb; if(!O||!a) return 'It is not on the screen.'; if(!a.crewId) return 'Nobody is aboard.'; if(!state.research.orbital_eva) return 'It needs the research Orbital EVA Suits.'; if(O.walk) return 'Somebody is outside already.'; if(O.dock) return 'Finish the docking first.'; if(O.plan||O.burn) return 'Stop the engine and the autopilot first.'; if(O.pump) return 'Stop pumping first.'; const F=ocFigures(O.s); if(F&&F.falls!=null) return 'Its orbit dips into the air. Raise it first.';
  if(how==='jet'){ if(!walkJet()) return 'It needs the research Jet Pack.'; if((a.resources.seats||1)<2) return 'Without a line somebody must stay inside, to come and fetch them if it goes wrong.'; if(ocLeft(a)<WALK_FETCH) return `The ship needs ${WALK_FETCH} m/s in its tanks, to be able to fetch them.`; } return '';
}
function walkBegin(how){
  const O=_orb, a=orbCraft(), why=walkWhy(a,how); if(why){ if(O) O.say=why; return false; } const free=!walkWhy(a,'jet'), p=personById(a.crewId); O.point='forward'; O.nose=ocFrame(O.s).forward; O.speed=0; O.say='';
  const near=walkPlace(O), me=near[0], kit=how==='jet'&&!me.rack?walkJet():'line', K=WALK_KIT[kit], W=O.walk={who:a.crewId,name:p?p.name:'The astronaut',kit,free,flew:kit!=='line',near,x:ocMix(me.door,me.way,WALK_REST+.05),v:[0,0,0],yaw:0,pitch:-.35,push:[0,0,0],still:false,hold:true,keep:!!K.still,gas:K.gas,air:K.air,t:0,work:null,fly:null,pull:false,said:'',jet:null,far:0}; const T=orbStands(); W.beside=T&&T.beside?{id:T.b.id,off:dockIn(dockFrame(T.q),ocLess(O.s.p,T.q.p))}:null; W.n=walkOut(W,W.x); if(how==='jet'&&me.rack) walkTask(walkJobs(W).find(j=>j.k==='pack')); return true;
}
const walkEyes=W=>{ const a=Math.sin(W.yaw), b=Math.cos(W.yaw), c=Math.sin(W.pitch), d=Math.cos(W.pitch); return {f:[a*d,c,b*d],r:[b,0,-a],u:[-a*c,d,-b*c]}; };
/* What can be done outside: {k, name, at, n, x, secs, why}. */
function walkJobs(W){
  const out=[], me=W.near[0], put=(k,name,at,n,x,more)=>out.push(Object.assign({k,name,at,n,x,away:ocLen(ocLess(ocMix(at,n,WALK_REST),W.x))},more)); const worn=W.kit!=='line', K=me.rack; put('in',worn&&K?'Stow the pack and go in':'Go back in',me.door,me.way,me.x,worn&&K?{secs:WALK_DON,spot:K.spot}:null); if(K&&(worn||W.free)) put(worn?'stow':'pack',worn?'Put the jet pack back':'Put on the jet pack',worn?K.at:K.top,K.n,me.x,{secs:WALK_DON,spot:K.spot});
  for(const c of W.near){ if(c.x.bent) put('port',`Straighten the docking port of ${c.x.name}`,c.nose,c.face,c.x,{secs:WALK_MEND}); if(c!==me&&c.x.kind==='capsule'&&c.x.resources) put('cross',`Go aboard ${c.x.name}`,c.door,c.way,c.x,{why:walkCrossWhy(me.x,c.x)}); } return out;
}
const walkAt=W=>walkJobs(W).filter(j=>j.away<WALK_NEAR).sort((a,b)=>a.away-b.away)[0]||null;

/* --- moving --- */
/* A push of the jets: at most this much, paid in gas. */
function walkGas(W,dv,h){ const L=ocLen(dv), K=WALK_KIT[W.kit]; if(L<1e-6) return; const g=Math.min(L,K.push*h,W.gas); if(!(g>0)){ W.said='The gas is used up.'; return; } W.gas-=g; W.jet=ocTimes(dv,1/L); W.v=ocMix(W.v,W.jet,g); }
/* The way to a job that its own computer takes: to a spot straight out from it, round the hull where that is in the way, then in. */
function walkSteer(W,j){
  const goal=ocMix(j.at,j.n,WALK_REST), d0=ocLess(W.x,goal), up=ocDot(d0,j.n), side=ocLen(ocMix(d0,j.n,-up)), spot=side<.5+up*.3&&up>-.2?goal:ocMix(j.at,j.n,3), to=ocLess(spot,W.x), L=ocLen(to), n=walkOut(W,W.x), d=walkAway(W,W.x); let dir=ocTimes(to,1/Math.max(L,1e-6)); if(spot!==goal&&d<2.4){ const into=ocDot(dir,n); if(into<.3){ dir=ocMix(dir,n,-into); if(ocLen(dir)<.15) dir=ocMix(dir,ocUnit(ocCross(n,Math.abs(n[2])<.9?[0,0,1]:[0,1,0])),1); dir=ocUnit(ocMix(ocUnit(dir),n,(2-d)*.5)); } }
  const most=WALK_KIT[W.kit].push; return ocTimes(dir,Math.min(spot===goal?.45:1.2,Math.sqrt(2*most*.4*L)+.03));
}
function walkFly(sec){
  const O=_orb, a=orbCraft(); let left=sec, n=0;
  while(left>1e-9&&O.walk&&n++<20000){
    const W=O.walk, K=WALK_KIT[W.kit], h=Math.min(left,W.work||W.hold&&!W.push.some(Boolean)?1:.05); left-=h; O.t+=h; W.t+=h; W.air-=h; W.jet=null; if(W.beside){ const b=ocThing(W.beside.id); if(b){ const q=ocThingAt(b,O.t), F=dockFrame(q), r=dockAdd(F,W.beside.off); O.s={p:ocMix(q.p,r,1),v:ocMix(q.v,ocCross(F.w,r),1)}; O.moved=true; } else O.s=ocAt(O.s,h); } else O.s=ocAt(O.s,h); O.nose=ocFrame(O.s).forward;
    if(W.air<WALK_LAST){ walkEnd(`${W.name} came in with the last of the air.`); return; }
    if(W.work){ const to=W.work.spot&&ocLess(W.work.spot,W.x), L=to?ocLen(to):0; if(L>.01){ W.x=ocMix(W.x,to,Math.min(1,WALK_HAND*h/L)); W.far=ocLen(ocLess(W.x,W.near[0].door)); continue; } W.work.left-=h; if(W.work.left<=0) walkDone(W.work.k,W.work.id); continue; }
    const E=walkEyes(W), wish=ocMix(ocMix(ocTimes(E.r,W.push[0]),E.u,W.push[1]),E.f,W.push[2]), asked=ocLen(wish)>0, home=W.near[0];
    if(W.pull){ const to=ocLess(ocMix(home.door,home.way,WALK_REST),W.x), L=ocLen(to); if(L<.5||(W.pulled+=h)>240){ walkEnd(''); return; } W.hold=false; const dv=ocLess(ocTimes(walkSteer(W,{at:home.door,n:home.way}),.8),W.v), l=ocLen(dv); W.v=ocMix(W.v,dv,Math.min(1,.4*h/Math.max(l,1e-6))); }
    else if(W.fly){ const j=walkJobs(W).find(q=>q.k===W.fly.k&&q.x.id===W.fly.id); if(!j){ W.fly=null; continue; } if(j.away<.35){ W.fly=null; W.hold=true; W.v=[0,0,0]; W.said='There.'; } else { W.hold=false; walkGas(W,ocLess(walkSteer(W,j),W.v),h); } }
    if(W.hold){ W.v=[0,0,0]; if(asked){ const nn=walkOut(W,W.x), go=ocMix(wish,nn,-ocDot(wish,nn)); if(ocLen(go)>.05){ const was=W.x; W.x=ocMix(W.x,ocUnit(go),WALK_HAND*h); for(let i=0;i<3;i++) W.x=ocMix(W.x,walkOut(W,W.x),WALK_REST-walkAway(W,W.x)); if(ocLen(ocLess(W.x,home.door))>K.reach&&W.kit==='line'){ W.x=was; W.said='The line is at its end.'; } } } W.n=walkOut(W,W.x); W.far=ocLen(ocLess(W.x,home.door)); continue; }
    if(!W.pull&&!W.fly){ if(asked) walkGas(W,ocTimes(ocUnit(wish),K.push*h),h); else if(W.still||W.keep){ if(ocLen(W.v)>.004) walkGas(W,ocTimes(W.v,-1),h); else W.v=[0,0,0]; } }
    W.x=ocMix(W.x,W.v,h); const d=walkAway(W,W.x); if(d<WALK_BODY){ const nn=walkOut(W,W.x), into=-ocDot(W.v,nn); W.x=ocMix(W.x,nn,WALK_BODY-d); if(into>WALK_HURT){ walkEnd(`${W.name} hit the hull at ${into.toFixed(1)} m/s. The suit held, but it hurt, and the others brought them in.`,'bad'); return; } if(into>0) W.v=ocMix(W.v,nn,into*1.1); W.v=ocTimes(W.v,Math.max(0,1-.5*h)); }
    const from=ocLess(W.x,home.door), L=W.far=ocLen(from); if(W.kit==='line'&&L>K.reach){ const u=ocTimes(from,1/L), out=ocDot(W.v,u); W.x=ocMix(home.door,u,K.reach); if(out>0) W.v=ocMix(W.v,u,-out*1.2); if(out>.05) W.said='The line is at its end.'; }
    if(W.kit!=='line'&&(L>K.reach*1.5||W.gas<=0&&ocLen(W.v)>.01&&d>2&&ocDot(W.v,walkOut(W,W.x))>0)){ walkFetch(L>K.reach*1.5?'went too far out':'ran out of gas'); return; }
  }
}
/* The ship comes for them. */
function walkFetch(why){ const O=_orb, W=O&&O.walk, a=orbCraft(); if(!W) return; ocSpend(a,Math.min(WALK_FETCH,ocLeft(a))); walkEnd(`${W.name} ${why||'asked for help'}, and the ship went to fetch them. That took ${WALK_FETCH} m/s.`,'note'); }
/* Hold on to the hull, or let go with a push of the legs. */
function walkGrab(){ const W=_orb&&_orb.walk; if(!W||W.work) return; W.fly=null; W.pull=false; W.said=''; if(W.hold){ W.hold=false; W.v=ocTimes(walkOut(W,W.x),WALK_KICK); return; } const d=walkAway(W,W.x); if(d>1.1){ W.said='Too far from the hull to hold on.'; return; } if(ocLen(W.v)>.8){ W.said='Too fast to hold on.'; return; } W.hold=true; W.v=[0,0,0]; for(let i=0;i<3;i++) W.x=ocMix(W.x,walkOut(W,W.x),WALK_REST-walkAway(W,W.x)); }
/* Do what is within reach. */
function walkDo(){ const O=_orb, W=O&&O.walk, j=W&&!W.work&&walkAt(W); if(!W) return false; if(!j){ W.said='There is nothing to do within reach.'; return false; } if(j.why){ W.said=j.why; return false; } return walkTask(j); }
/* Start on it, at the spot where it is done. The clock helps: faster for a long job. */
function walkTask(j){ const O=_orb, W=O.walk; W.fly=null; W.pull=false; W.hold=true; W.v=[0,0,0]; W.said=''; if(!j.secs){ walkDone(j.k,j.x.id); return true; } W.work={k:j.k,id:j.x.id,name:j.name,left:j.secs,all:j.secs,spot:j.spot||null}; O.speed=j.spot?1:2; return true; }
/* The pack goes on, or back on its rack. It holds air of its own, and its gas is filled up there. */
function walkWear(kit){
  const W=_orb.walk, me=W.near[0], was=WALK_KIT[W.kit], K=WALK_KIT[kit], on=kit!=='line'; W.kit=kit; W.gas=K.gas; W.air+=K.air-was.air; W.keep=!!K.still; if(on) W.flew=true; me.B=walkPlace(_orb)[0].B; if(on) me.B.pop(); /* its box is the last */ for(let i=0;i<3;i++) W.x=ocMix(W.x,walkOut(W,W.x),WALK_REST-walkAway(W,W.x)); W.n=walkOut(W,W.x);
}
function walkDone(k,id){
  const O=_orb, W=O.walk, x=orbitAssetById(id), a=orbCraft(); W.work=null; O.speed=0; if(!x) return; if(k==='in'){ walkEnd(''); return; } if(k==='pack'){ walkWear(walkJet()); W.said='The pack is on, and the line is off. Space pushes off.'; return; } if(k==='stow'){ walkWear('line'); W.said='The pack is back on its rack, and the line is on.'; return; }
  if(k==='port'){ x.bent=false; W.mended=true; W.said=`The docking port of ${x.name} is straight again.`; log('ok',`${W.name} went outside and straightened the docking port of ${x.name}.`); recordEvent('walk','ok',`${W.name} straightened the bent docking port of ${x.name} in space.`,[aboutPerson(W.who)]); return; }
  if(k==='cross'){ const r=crewCross(a,x); if(!r.ok){ W.said=r.why; return; } log('ok',`${r.all?'The crew of '+a.name:r.name} crossed through space to ${x.name}.`); walkEnd(`${r.all?'The crew is':r.name+' is'} aboard ${x.name}.`); }
}
/* It is over: they are inside. */
function walkEnd(say,kind){
  const O=_orb, W=O&&O.walk; if(!W) return; O.walk=null; O.speed=0; O.say=say||`${W.name} is back inside.`; const line=!W.flew, S=state.walks=state.walks||{line:0,jet:0}, first=!S[line?'line':'jet']; S[line?'line':'jet']++; if(kind) log(kind,say); log('note',`${W.name} was outside for ${Math.max(1,Math.round(W.t/60))} minutes${line?', on a line':', with a jet pack'}.`);
  if(first) recordEvent('walk','ok',line?`${W.name} made the company’s first space walk.`:`${W.name} was the first of the company to fly free in space, with no line.`,[aboutPerson(W.who)],{first:true}); orbKeep(); if(orbView){ orbView.ways=null; if(orbReset) orbReset(); orbShow(true); }
}

/* --- from one craft to another --- */
const crewOn=a=>a.crewId?Math.max(1,a.resources.seats||1):0;
/* As many as it was built for, and one more at a squeeze. */
const crewRoom=a=>a.kind!=='capsule'?0:((shipOf(a)||{}).crew||3)+1-crewOn(a);
function walkCrossWhy(a,b){ if(b.kind!=='capsule') return 'It has no cabin.'; const n=crewOn(b)?1:crewOn(a), room=crewRoom(b); return room<n?`${b.name} has room for ${Math.max(0,room)}.`:''; }
/* Into an empty craft the whole crew goes; into one with a crew, one at a time. The air stays where it is, and lasts longer for fewer. */
function crewCross(a,b){
  const why=walkCrossWhy(a,b), n=crewOn(a), m=crewOn(b); if(!n) return {ok:false,why:'Nobody is aboard.'}; if(why) return {ok:false,why}; const go=m?1:n, last=go===n, share=(x,was,now)=>{ if(x.resources.air!=null) x.resources.air*=Math.max(1,was)/Math.max(1,now); }, who=last?a.crewId:null, name=who&&personById(who)?personById(who).name:'One of the crew';
  /* OV-X6: the days in space go with the people */ { const A=a.resources, B=b.resources; if(m){ const from=Object.assign({},B.from); for(let k=m+1;k<=m+go;k++) from[k]=B.spent||0; B.from=from; } else { B.spent=A.spent||0; if(A.from) B.from=A.from; else delete B.from; } if(last){ A.spent=0; delete A.from; } else if(A.from){ for(const k in A.from) if(+k>n-go) delete A.from[k]; } }
  share(a,n,n-go); share(b,m,m+go); a.resources.seats=n-go; b.resources.seats=m+go; if(last){ if(m) (b.guests=b.guests||[]).push(who); else b.crewId=who; for(const g of a.guests||[]) (b.guests=b.guests||[]).push(g); a.crewId=null; a.guests=[]; } return {ok:true,all:go>1,name,who};
}

/* --- the hands --- */
const WALK_PADS=[['Forward',2,1,'w'],['Back',2,-1,'s'],['Left',0,-1,'a'],['Right',0,1,'d'],['Up',1,1,'r'],['Down',1,-1,'f']];
function walkHTML(){
  const row=(k,id)=>`<div class="shop-row" id="${id}Row"><span>${k}</span><b id="${id}"></b></div>`;
  return `<h3 id="walkName"></h3><p id="walkTip" class="orb-tip" role="status"></p><div class="wv-bar" id="walkBar" hidden><b id="walkBarIn"></b></div>${row('Air','walkAir')}${row('Gas for the jets','walkGasLeft')}${row('Speed','walkSpeed')}${row('From the hull','walkHullAway')}${row('From the hatch','walkFar')}
  <div class="orb-row">${orbBtn('','walkDo();orbShow()','id="walkDo"')}${orbBtn('','walkGrab();orbShow()','id="walkGrab"')}</div><h3>Move, hold to push</h3><div class="orb-points">${WALK_PADS.map(([t,i,d,k])=>`<button type="button" class="btn ghost" data-walk="push" data-i="${i}" data-d="${d}" title="Hold. Key ${k.toUpperCase()}">${t}</button>`).join('')}</div>
  <div class="orb-row"><button type="button" class="btn ghost" data-walk="still" title="Hold. Key X">Stop</button><label id="walkKeepRow"><input type="checkbox" id="walkKeep" onchange="walkKeep(this.checked)"> Stop by itself</label></div><div class="orb-row" id="walkGo"></div><div class="orb-row">${orbBtn('','walkPull();orbShow()','id="walkPull"')}${orbBtn('Look through the visor','walkLook()','id="walkLook"')}${orbBtn('See the front','walkFront()','id="walkFront" title="Key C. Drag with the right button, or with Shift, to go round"')}</div>`;
}
function walkStart(how){ const V=orbView; if(!walkBegin(how)){ orbShow(true); return false; } if(V){ V.auto=true; V.visor=false; V.swing=null; V.manAt=null; if(V.gl) V.big=false; V.walkDist=4.2; } orbShow(true); return true; }
function walkHand(what,i,d,on){ const W=_orb&&_orb.walk; if(!W||modalOpen()&&on) return; if(on){ W.said=''; if(W.work){ W.work=null; _orb.speed=0; } W.fly=null; W.pull=false; } if(what==='still') W.still=on; else W.push[i]=on?d:W.push[i]===d?0:W.push[i]; }
function walkLoose(){ const W=_orb&&_orb.walk; if(W){ W.push=[0,0,0]; W.still=false; } }
function walkKeep(on){ const W=_orb&&_orb.walk; if(W) W.keep=!!on&&!!WALK_KIT[W.kit].still; }
/* On a line: be pulled in. With a jet pack: be fetched. */
function walkPull(){ const W=_orb&&_orb.walk; if(!W) return; if(W.kit!=='line'){ const j=walkJobs(W)[0]; if(j.away<WALK_NEAR) walkTask(j); else walkFetch(''); return; } W.work=null; W.fly=null; W.pull=!W.pull; W.pulled=0; W.said=''; }
function walkAuto(k,id){ const W=_orb&&_orb.walk; if(!W||!WALK_KIT[W.kit].flies) return false; W.work=null; W.pull=false; W.said=''; W.fly={k,id}; orbShow(); return true; }
function walkLook(){ if(orbView){ orbView.visor=!orbView.visor; orbView.swing=null; orbShow(); } }
/* The camera goes round the astronaut without turning them: `swing` is how far, [sideways, up], added to where they look. Null is from behind. */
function walkSwing(dx,dy){ const V=orbView, W=_orb&&_orb.walk; if(!V||!W||V.visor) return; const s=V.swing||[0,0]; V.swing=[s[0]+dx*.005,clampA(W.pitch+s[1]-dy*.005,-1.5,1.5)-W.pitch]; }
/* To the front, a little to one side, or back behind. With both hands on the hull the front is against it, so then from beside, on the side with the most room. */
function walkFront(){
  const V=orbView, W=_orb&&_orb.walk; if(!V||!W) return; V.visor=false; if(V.swing){ V.swing=null; orbShow(); return; }
  const n=W.hold?W.n||walkOut(W,W.x):null, body=n&&Math.hypot(n[0],n[2])>.2?Math.atan2(-n[0],-n[2]):W.yaw, room=yaw=>walkAway(W,ocMix(W.x,walkEyes({yaw,pitch:-.12}).f,-3)), [yaw]=(n?[Math.PI/2,-Math.PI/2]:[Math.PI-.5,Math.PI+.5]).map(a=>body+a).map(y=>[y,room(y)]).sort((a,b)=>b[1]-a[1])[0]; V.swing=[yaw-W.yaw,-.12-W.pitch]; orbShow();
}
const walkSeen=(W,V)=>V.swing&&!V.visor?walkEyes({yaw:W.yaw+V.swing[0],pitch:clampA(W.pitch+V.swing[1],-1.5,1.5)}):walkEyes(W);
function walkTurn(dx,dy){ const W=_orb&&_orb.walk; if(!W) return; W.yaw+=dx*.005; W.pitch=clampA(W.pitch-dy*.005,-1.5,1.5); }
function walkKey(k,on){ const c=k.length===1?k.toLowerCase():k, x=WALK_PADS.find(p=>p[3]===c); if(x) walkHand('push',x[1],x[2],on); else if(c==='x') walkHand('still',0,0,on); else if(!on) return; else if(c===' ') walkGrab(); else if(c==='e'||c==='Enter') walkDo(); else if(c==='v') walkLook(); else if(c==='c') walkFront(); else if(c==='q') walkPull(); else if(c==='1'||c==='2') orbSpeed(+c-1); else if(c.startsWith('Arrow')) walkTurn(c==='ArrowRight'?24:c==='ArrowLeft'?-24:0,c==='ArrowDown'?24:c==='ArrowUp'?-24:0); if(orbView) orbShow(); }
function walkInput(host){ if(!host||!host.querySelectorAll) return; for(const b of host.querySelectorAll('[data-walk]')){ const go=on=>walkHand(b.dataset.walk,+b.dataset.i,+b.dataset.d,on); b.addEventListener('pointerdown',e=>{ e.preventDefault(); go(true); try{ b.setPointerCapture(e.pointerId); }catch(_){} }); for(const k of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(k,()=>go(false)); } }

/* --- the panel --- */
const walkM=x=>x<10?x.toFixed(1)+' m':Math.round(x)+' m';
function walkTip(W){
  const K=WALK_KIT[W.kit], j=walkAt(W); if(W.said) return [W.said,false]; if(W.work) return [`${W.work.name}: ${orbTime(W.work.left)} to go.`,false]; if(W.pull) return ['The others are pulling the line in.',false]; if(W.fly) return ['The pack is finding its own way.',false]; if(W.air<1800) return ['The air is running low. Go in.',true]; if(ocLen(W.v)>1.2) return ['That is fast. A hit at 1.5 m/s hurts.',true]; if(W.kit!=='line'&&W.far>K.reach) return ['Too far out. Turn back, or the ship has to come for you.',true]; if(!W.hold&&W.kit!=='line'&&W.gas<ocLen(W.v)*1.5+1) return ['Little gas left. Go back to the hull.',true];
  if(j) return [`${j.name}: press E.`,false]; return [W.hold?'Holding on. Move along the hull by hand, or press Space to push off.':walkAway(W,W.x)<1.1?'Close enough to hold on: press Space.':'Drifting. Each push of the jets costs gas.',false];
}
function walkShow(V){
  const W=_orb.walk, K=WALK_KIT[W.kit], tip=walkTip(W), j=walkAt(W), hide=(id,x)=>{ const e=$(id); if(e&&e.hidden!==x) e.hidden=x; }; orbText('walkName',`${W.name}, ${W.kit==='line'?'on a line':'with a jet pack'}`); orbText('walkTip',tip[0]); { const e=$('walkTip'); if(e&&e.classList) e.classList.toggle('bad',tip[1]); }
  orbText('walkAir',orbTime(Math.max(0,W.air-WALK_LAST))); orbText('walkGasLeft',`${W.gas.toFixed(1)} of ${K.gas} m/s`); orbText('walkSpeed',`${ocLen(W.v).toFixed(2)} m/s`); orbText('walkHullAway',walkM(Math.max(0,walkAway(W,W.x)-WALK_BODY))); orbText('walkFar',`${walkM(W.far)} of ${K.reach} m`); hide('walkBar',!W.work); if(W.work){ const e=$('walkBarIn'); if(e&&e.style) e.style.width=Math.round((1-W.work.left/W.work.all)*100)+'%'; }
  orbText('walkDo',W.work?'Working':j?j.name:'Nothing within reach'); { const e=$('walkDo'); if(e) e.disabled=!j||!!W.work; } orbText('walkGrab',W.hold?'Push off':'Hold on'); orbText('walkPull',W.kit==='line'?W.pull?'Stop pulling':'Pull me in':'Come and fetch me'); orbText('walkLook',V.visor?'Look from outside':'Look through the visor'); hide('walkLook',!V.gl); orbText('walkFront',V.swing?'See from behind':'See the front'); hide('walkFront',!V.gl); hide('walkKeepRow',!K.still); { const e=$('walkKeep'); if(e&&e.checked!==W.keep) e.checked=W.keep; }
  const go=K.flies?walkJobs(W).filter(q=>q.k!=='stow').map(q=>orbBtn('Fly there: '+esc(q.k==='in'?'the hatch':q.k==='port'?'the port of '+q.x.name:q.x.name),`walkAuto('${q.k}','${esc(q.x.id)}')`)).join(''):''; if(V.text.walkGo!==go){ V.text.walkGo=go; const e=$('walkGo'); if(e) e.innerHTML=go; }
}
/* What the panel of the craft says about going out. */
function walkOfferHTML(a){ if(!a.crewId) return ''; const L=walkWhy(a,'line'), J=walkWhy(a,'jet'), jet=walkJet(); return `<h3>Go outside</h3>${L?`<p class="dim">${esc(L)}</p>`:`<div class="orb-row">${orbBtn('On a line',"walkStart('line')")}${J?'':orbBtn(WALK_KIT[jet].name,"walkStart('jet')")}</div>${J?`<p class="dim">Jet pack: ${esc(J.charAt(0).toLowerCase()+J.slice(1))}</p>`:''}`}`; }

/* --- the picture --- */
const suitKit=()=>typeof window!=='undefined'&&window.__OV_SUIT_KIT__||null, WALK_JOINTS={neck:[0,.49,0],shoulder:[0,.40,.185],elbow:-.267,hip:[0,-.06,.098],knee:-.425}, WALK_PORT={at:[.165,.044,-.195],way:[.098,-.983,-.157]}; /* the port: where the hose leaves the sleeve on the chest, and which way */
let _suitMats=null; const _suitGeo={};
/* What the gold visor and the bare metal mirror: a dark sky over a bright Earth, up is away from the Earth. suitSky() turns and dims it. */
function suitMirror(){
  const c=document.createElement('canvas'); c.width=512; c.height=256; const g=c.getContext('2d'), sky=g.createLinearGradient(0,0,0,256); for(const [k,q] of [[0,'#05070c'],[.55,'#0a0f18'],[.603,'#16263c'],[.612,'#eef4f8'],[.64,'#c3d2de'],[.76,'#8b9cab'],[1,'#5d6c79']]) sky.addColorStop(k,q); g.fillStyle=sky; g.fillRect(0,0,512,256);
  g.fillStyle='#fff'; for(let i=0;i<150;i++){ const y=.645+.35*hangarNoise(i+40); g.globalAlpha=.10+.22*hangarNoise(i+80); g.beginPath(); g.ellipse(hangarNoise(i)*512,y*256,(6+26*hangarNoise(i+120))*(.4+y),1.2+5*(y-.62)*hangarNoise(i+160)*4,0,0,7); g.fill(); } const t=new THREE.CanvasTexture(c); t.mapping=THREE.EquirectangularReflectionMapping; t.colorSpace=THREE.SRGBColorSpace; return t;
}
function suitMats(){
  if(_suitMats) return _suitMats; const K=suitKit(), load=(d,rgb)=>{ const t=new THREE.TextureLoader().load(d); if(rgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }, map=load(K.sheet.colour,true), normalMap=load(K.sheet.normal), sky=suitMirror();
  return _suitMats=K.mats.map(([n,r,g,b,rough,metal])=>{
    if(K.sheet.mats.includes(n)) return new THREE.MeshStandardMaterial({map,normalMap,roughness:rough,metalness:metal*.85,...(n==='metal'?{envMap:sky}:null)});
    return new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(r,g,b),roughness:n==='visor'?.07:Math.max(.4,rough),metalness:n==='visor'?1:metal*.4,side:THREE.DoubleSide,...(n==='visor'?{envMap:sky,emissive:0x1c0f02}:n==='lamp'?{emissive:0xfff2c8}:null)}); });
}
function suitSky(up,lit){ const q=new THREE.Quaternion().setFromUnitVectors(up,new THREE.Vector3(0,1,0)).invert(); for(const m of suitMats()) if(m.envMap){ m.envMapRotation.setFromQuaternion(q); m.envMapIntensity=.05+1.1*lit; } }
/* A piece that has a place on the sheet is packed finer than the other kits: 1/scale m, normals and places on the sheet in 16 bits. */
function suitGeo(id){
  if(_suitGeo[id]) return _suitGeo[id]; const K=suitKit(), p=K.parts[id]; if(!p.u) return _suitGeo[id]=landGeo(p); const g=new THREE.BufferGeometry(), F=(d,k)=>Float32Array.from(d,v=>v/k);
  g.setAttribute('position',new THREE.BufferAttribute(F(new Int16Array(LAND_BYTES(p.p)),K.scale),3)); g.setAttribute('normal',new THREE.BufferAttribute(F(new Int16Array(LAND_BYTES(p.n)),32000),3)); g.setAttribute('uv',new THREE.BufferAttribute(F(new Uint16Array(LAND_BYTES(p.u)),65535),2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(LAND_BYTES(p.i)),1)); for(const q of p.g) g.addGroup(...q); return _suitGeo[id]=g;
}
function suitPart(id){ return new THREE.Mesh(suitGeo(id),suitMats()); }
/* The ribbed joints at the elbows and knees: one mesh that follows the bend, the top with the upper limb and the bottom with the lower. */
function suitRibs(id){ const m=suitPart(id), g=m.geometry=m.geometry.clone(); g.computeBoundingBox(); m.userData={p:g.attributes.position.array.slice(),n:g.attributes.normal.array.slice(),top:g.boundingBox.max.y,at:0}; m.frustumCulled=false; return m; }
function suitBend(m,a){
  const U=m.userData, g=m.geometry; if(Math.abs(a-U.at)<.001) return; U.at=a; const P=g.attributes.position, N=g.attributes.normal, p=U.p, n=U.n;
  for(let i=0;i<p.length;i+=3){ let t=clampA((U.top-p[i+1])/(2*U.top),0,1); t=t*t*(3-2*t); const c=Math.cos(a*t), s=Math.sin(a*t); P.array[i]=p[i]*c-p[i+1]*s; P.array[i+1]=p[i]*s+p[i+1]*c; N.array[i]=n[i]*c-n[i+1]*s; N.array[i+1]=n[i]*s+n[i+1]*c; } P.needsUpdate=N.needsUpdate=true;
}
/* The astronaut: facing x, y up, z to the right. Its joints are in userData. On a line the hose hangs on the chest; without one a cap closes the port. */
function suitMesh(kit){
  const G=new THREE.Group(), J={ribs:[]}, on=(o,at)=>{ const g=new THREE.Group(); g.position.fromArray(at); o.add(g); return g; }, A=WALK_JOINTS; G.add(suitPart('torso'),suitPart('pack')); if(kit==='line') G.add(suitPart('coupling')); else G.add(suitPart('cap'),suitPart(kit)); J.head=on(G,A.neck); J.head.add(suitPart('helmet'));
  const ribs=(id,o,at,limb)=>{ const m=suitRibs(id); m.position.fromArray(at); o.add(m); J.ribs.push([m,limb]); };
  for(const [k,s] of [['l',-1],['r',1]]){ const a=J['arm_'+k]=on(G,[A.shoulder[0],A.shoulder[1],A.shoulder[2]*s]); a.add(suitPart('arm_'+k)); const f=J['fore_'+k]=on(a,[0,A.elbow,0]); f.add(suitPart('fore_'+k)); ribs('elbow',a,[0,A.elbow,0],f); const t=J['thigh_'+k]=on(G,[A.hip[0],A.hip[1],A.hip[2]*s]); t.add(suitPart('thigh_'+k)); const c=J['shin_'+k]=on(t,[0,A.knee,0]); c.add(suitPart('shin_'+k)); ribs('knee',t,[0,A.knee,0],c); }
  J.gun=suitPart('gun'); J.tool=suitPart('tool'); for(const o of [J.gun,J.tool]){ o.position.set(.02,-.29,0); o.rotation.z=-Math.PI/2; o.visible=false; J.fore_r.add(o); } G.userData=J; return G;
}
/* The hose to the ship: a ribbed white one, with a blue and a grey line held against it by bands. hoseLay() lays it along a curve; nothing is made anew. */
const HOSE_N=150, HOSE_BANDS=60;
function hoseMesh(){
  const H=new THREE.Group(), rib=new Uint8Array(64), dark=new Uint8Array(64); for(let i=0;i<16;i++){ const a=i/16*2*Math.PI, y=.75*Math.sin(a), l=Math.hypot(y,1), k=188+67*(.5+.5*Math.cos(a)); rib.set([128,Math.round(128+127*y/l),Math.round(128+127/l),255],i*4); dark.set([k,k,k,255],i*4); }
  const tex=d=>{ const t=new THREE.DataTexture(d,1,16); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; return t; };
  const tube=(r,k,off,mat)=>{ const g=new THREE.BufferGeometry(), n=(HOSE_N+1)*(k+1), ix=[]; for(let i=0;i<HOSE_N;i++) for(let j=0;j<k;j++){ const a=i*(k+1)+j, b=a+k+1; ix.push(a,b,a+1,b,b+1,a+1); } for(const [q,w] of [['position',3],['normal',3],['uv',2]]) g.setAttribute(q,new THREE.BufferAttribute(new Float32Array(n*w),w)); g.setIndex(ix); const m=new THREE.Mesh(g,mat); m.frustumCulled=false; m.userData={r,k,off}; H.add(m); return m; };
  const say=(c,more)=>new THREE.MeshStandardMaterial({color:c,roughness:.75,side:THREE.DoubleSide,...more}); H.userData.tubes=[tube(.0205,14,[0,0],say(0xe6e1d8,{map:tex(dark),normalMap:tex(rib)})),tube(.0062,7,[.0265,-.0068],say(0x2a5aa6)),tube(.0062,7,[.0265,.0068],say(0x3c3e43))];
  const g=new THREE.CylinderGeometry(.0268,.0268,.024,18).translate(.0065,0,0), b=H.userData.bands=new THREE.InstancedMesh(g,say(0x34363b),HOSE_BANDS); b.frustumCulled=false; H.add(b); return H;
}
function hoseLay(H,curve,side){
  const P=[], T=[], S=[0]; for(let i=0;i<=HOSE_N;i++){ P.push(curve.getPoint(i/HOSE_N)); if(i) S.push(S[i-1]+P[i].distanceTo(P[i-1])); } for(let i=0;i<=HOSE_N;i++) T.push(P[Math.min(HOSE_N,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize());
  /* from the chest outwards, so that the lines never spin there */ const A=[], B=[]; let a=side.clone(); for(let i=HOSE_N;i>=0;i--){ a=a.clone().addScaledVector(T[i],-a.dot(T[i])); if(a.lengthSq()<1e-6) a.set(T[i].y,T[i].z,T[i].x).cross(T[i]); a.normalize(); A[i]=a; B[i]=new THREE.Vector3().crossVectors(T[i],a); }
  for(const m of H.userData.tubes){ const {r,k,off}=m.userData, p=m.geometry.attributes.position, n=m.geometry.attributes.normal, u=m.geometry.attributes.uv; for(let i=0,q=0;i<=HOSE_N;i++) for(let j=0;j<=k;j++,q++){ const c=Math.cos(j/k*2*Math.PI), s=Math.sin(j/k*2*Math.PI), x=A[i].x*c+B[i].x*s, y=A[i].y*c+B[i].y*s, z=A[i].z*c+B[i].z*s; n.setXYZ(q,x,y,z); p.setXYZ(q,P[i].x+A[i].x*off[0]+B[i].x*off[1]+x*r,P[i].y+A[i].y*off[0]+B[i].y*off[1]+y*r,P[i].z+A[i].z*off[0]+B[i].z*off[1]+z*r); u.setXY(q,j/k,(S[HOSE_N]-S[i])/.0085); } p.needsUpdate=n.needsUpdate=u.needsUpdate=true; }
  const L=S[HOSE_N], gap=Math.max(.22,L/HOSE_BANDS), b=H.userData.bands, M=new THREE.Matrix4(); let c=0; for(let i=HOSE_N,d=.13;i>0&&c<HOSE_BANDS;){ if(L-S[i-1]<d){ i--; continue; } const f=(L-d-S[i-1])/Math.max(1e-6,S[i]-S[i-1]); M.makeBasis(A[i],T[i],B[i]).setPosition(P[i-1].clone().lerp(P[i],f)); b.setMatrixAt(c++,M); d+=gap; } b.count=c; b.instanceMatrix.needsUpdate=true;
}
/* How the limbs lie: [swing forward, spread] of each, in radians. */
function suitPose(W,now){
  const s=Math.sin(now*.0011), c=Math.cos(now*.0008), w=W.work?Math.sin(now*.009):0; if(W.work&&W.work.spot) /* backing into the pack, or out of it, feet up and hands at the latches */ return {arm_l:[-.25+w*.08,.42],fore_l:[1.15,0],arm_r:[-.25-w*.08,.42],fore_r:[1.15,0],thigh_l:[1.15,.10],shin_l:[-1.05,0],thigh_r:[1.05,.10],shin_r:[-1.0,0],head:-.15}; if(W.work) return {arm_l:[1.5,.15],fore_l:[.55,0],arm_r:[1.25+w*.12,.05],fore_r:[.75+w*.4,0],thigh_l:[.35,.15],shin_l:[-.7,0],thigh_r:[.25,.15],shin_r:[-.6,0],head:-.25,tool:true};
  if(W.hold||W.pull){ const m=W.pull||W.push.some(Boolean)?Math.sin(now*.005):0; return {arm_l:[1.75+m*.35,.2],fore_l:[.55-m*.2,0],arm_r:[1.75-m*.35,.2],fore_r:[.55+m*.2,0],thigh_l:[.25+s*.06,.12],shin_l:[-.5,0],thigh_r:[.15-s*.06,.12],shin_r:[-.45,0],head:.05}; }
  if(W.kit!=='line') return {arm_l:[.18,.38],fore_l:[1.30,0],arm_r:[.18,.38],fore_r:[1.30,0],thigh_l:[.42+s*.03,.08],shin_l:[-.75,0],thigh_r:[.36-s*.03,.08],shin_r:[-.7,0],head:0};
  return {arm_l:[.55+s*.12,.45],fore_l:[.85+c*.1,0],arm_r:[1.15,.1],fore_r:[.42,0],thigh_l:[.5+c*.06,.16],shin_l:[-.85+s*.06,0],thigh_r:[.32-c*.06,.14],shin_r:[-.7,0],head:.02,gun:true};
}
function suitMove(G,W,now,k){ const J=G.userData, P=suitPose(W,now); for(const n in P){ const v=P[n]; if(n==='head'){ J.head.rotation.z+=(v-J.head.rotation.z)*k; continue; } if(!Array.isArray(v)) continue; const o=J[n], side=/_l$/.test(n)?1:-1; o.rotation.z+=(v[0]-o.rotation.z)*k; o.rotation.x+=(v[1]*side-o.rotation.x)*k; } for(const [m,o] of J.ribs) suitBend(m,o.rotation.z); J.gun.visible=!!P.gun; J.tool.visible=!!P.tool; }
/* From the axes of the craft to the scene. */
const walkV=(F,v)=>orbV(dockAdd(F,v));
function walkBasis(F,f,u){ const x=walkV(F,f).normalize(), y=walkV(F,u); y.addScaledVector(x,-y.dot(x)); if(y.lengthSq()<1e-4) y.set(x.y,x.z,x.x).addScaledVector(x,-(x.x*x.y+x.y*x.z+x.z*x.x)); y.normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,new THREE.Vector3().crossVectors(x,y))); }
function walkCam(V){
  const O=_orb, W=O.walk, F=dockFrame(O.s), E=walkSeen(W,V), at=walkV(F,W.x), f=walkV(F,E.f), u=walkV(F,E.u); V.cam.up.copy(u); if(V.visor){ let p=ocMix(ocMix(W.x,E.u,.64),E.f,.12); for(let i=0;i<4;i++){ const d=walkAway(W,p); if(d<.35) p=ocMix(p,walkOut(W,p),.35-d); } /* the head stays out of the hull */ V.cam.position.copy(walkV(F,p)); } else { let k=V.walkDist||4.2; const near=V.swing?Math.min(1,Math.hypot(...V.swing)):0, lift=k=>(k*.16+.35)*(1-near)+.12*near; /* from behind they stand low in the picture, from the front in the middle */ for(let i=0;i<8;i++){ const p=ocMix(ocMix(W.x,E.f,-k),E.u,lift(k)); if(walkAway(W,p)>.25) break; k*=.82; } V.cam.position.copy(at).addScaledVector(f,-k).addScaledVector(u,lift(k)); } V.cam.lookAt(V.cam.position.clone().addScaledVector(f,10)); V.cam.near=.05; V.cam.updateProjectionMatrix();
}
/* The bent port on any craft, seen from every view. */
function bentShow(m,x){ if(!m||!x) return; let b=m.userData.bent; if(!x.bent){ if(b) b.visible=false; return; } if(!b){ if(!suitKit()||m.userData.top==null) return; b=m.userData.bent=suitPart('bent'); b.rotation.z=Math.PI/2; b.position.y=m.userData.top; m.add(b); } b.visible=true; }
/* The rack on any ship with a crew once there are jet packs, and the pack on it unless somebody wears it. */
function rackShow(m,x){
  if(!m||!x) return; let r=m.userData.rack; const kit=walkJet(); if(!kit||x.kind!=='capsule'||!suitKit()||!suitKit().parts.rack){ if(r) r.visible=false; return; } if(r&&r.userData.kit!==kit){ m.remove(r); r=null; }
  if(!r){ const K=walkRack(x,walkSolids(x)); if(!K) return; r=m.userData.rack=new THREE.Group(); const at=(o,v)=>{ o.position.set(0,v[2]-K.at[2],v[1]-K.at[1]); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0),new THREE.Vector3(-1,0,0))); r.add(o); return o; }; at(suitPart('rack'),K.at); r.userData={kit,pack:at(suitPart(kit),K.spot)}; r.position.set(0,K.at[2],K.at[1]); m.add(r); }
  const W=_orb&&_orb.walk; r.visible=true; r.userData.pack.visible=!(W&&W.kit!=='line'&&W.near[0].x.id===x.id);
}
function walkDraw(V,now){
  const W=_orb.walk, M=V.man; if(!W||!suitKit()){ if(M){ M.G.visible=M.door.visible=M.line.visible=false; for(const p of M.puffs) p.visible=false; for(const o of M.doors) o.visible=false; walkMarks(V,null); } return; }
  const F=dockFrame(_orb.s), wall=Math.min(.1,(now-(V.manT||now))/1000); V.manT=now; let A=M; if(!A||A.kit!==W.kit){ const old=A; if(A) V.near.remove(A.G,A.door,A.line,...A.puffs,...A.doors); A=V.man={kit:W.kit,G:suitMesh(W.kit),door:suitPart('hatch'),doors:[],line:hoseMesh(),puffs:[0,1].map(()=>{ const p=V.puff.clone(); p.material=p.material.clone(); p.material.opacity=.22; p.scale.set(.16,.42,.16); return p; })}; if(old){ A.G.quaternion.copy(old.G.quaternion); for(const k in old.G.userData){ const o=old.G.userData[k]; if(o&&o.isGroup) A.G.userData[k].rotation.copy(o.rotation); } } V.near.add(A.G,A.door,A.line,...A.puffs); }
  const hatch=(o,c)=>{ o.position.copy(walkV(F,ocMix(c.door,c.way,.0))); o.quaternion.copy(walkBasis(F,c.way,[0,0,1])); o.scale.setScalar(.95); o.visible=true; }; hatch(A.door,W.near[0]); W.near.slice(1).filter(c=>c.x.kind==='capsule').forEach((c,i)=>{ if(!A.doors[i]){ A.doors[i]=suitPart('hatch'); V.near.add(A.doors[i]); } hatch(A.doors[i],c); });
  const at=walkV(F,W.x), E=walkEyes(W), j=W.work&&walkAt(W), touch=W.hold||W.pull, n=W.hold?W.n||walkOut(W,W.x):null, q=W.work&&W.work.spot?walkBasis(F,W.near[0].rack.n,[0,0,1]):touch&&n?walkBasis(F,ocTimes(n,-1),Math.abs(ocDot(E.u,n))>.9?E.f:E.u):walkBasis(F,W.pull?ocUnit(ocLess(W.near[0].door,W.x)):E.f,E.u), k=V.manAt?1-Math.exp(-wall*4):1; if(V.manAt) A.G.quaternion.slerp(q,k); else A.G.quaternion.copy(q); A.G.position.copy(at); V.manAt=true; suitMove(A.G,W,now,k); A.G.visible=!V.visor; 
  suitSky(orbV(ocUnit(_orb.s.p)).normalize(),orbLit(_orb.s.p,orbSun(_orb.t/OC_DAY)));
  A.line.visible=W.kit==='line'; if(A.line.visible){ const turn=v=>new THREE.Vector3(...v).applyQuaternion(A.G.quaternion), port=turn(WALK_PORT.at).add(at), way=turn(WALK_PORT.way), from=walkV(F,ocMix(W.near[0].door,[0,0,1],-.40)), out=walkV(F,W.near[0].way), L=from.distanceTo(port), slack=Math.max(0,Math.min(3,WALK_KIT.line.reach-L)*.35), s=now*.0004, drift=new THREE.Vector3(Math.sin(s),Math.cos(s*1.3),Math.sin(s*.7)).multiplyScalar(slack*.25), bow=port.clone().addScaledVector(way,.26).lerp(from,Math.min(.12,.12/Math.max(L,.5))).add(turn([.05,0,-.06])), mid=from.clone().lerp(bow,.5).addScaledVector(out,slack*.8).add(drift); hoseLay(A.line,new THREE.CatmullRomCurve3([from,from.clone().addScaledVector(out,.3+slack*.25),mid,bow,port.clone().addScaledVector(way,.09),port]),turn([0,0,-1])); }
  A.puffs.forEach((p,i)=>{ p.visible=!!W.jet&&!V.visor; if(!p.visible) return; const away=walkV(F,ocTimes(W.jet,-1)).normalize(), side=new THREE.Vector3(0,0,(i?1:-1)*(W.kit==='line'?.12:.30)).applyQuaternion(A.G.quaternion), root=new THREE.Vector3(W.kit==='line'?.45:-.35,.30,W.kit==='line'?.2:0).applyQuaternion(A.G.quaternion); p.position.copy(at).add(root).add(side).addScaledVector(away,.08); p.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),away); });
  V.soft.intensity+=.25; V.lamp.intensity=9+24*(1-orbLit(_orb.s.p,orbSun(_orb.t/OC_DAY))); V.lamp.position.set(.30,.74,0).applyQuaternion(A.G.quaternion).add(at); V.lamp.target.position.set(10,-2,0).applyQuaternion(A.G.quaternion).add(at); /* the lamp on the helmet */ walkMarks(V,W,F);
}
/* The names of what there is to do, where it is. */
function walkMarks(V,W,F){
  const box=$('walkMarks'); if(!box) return; const L=W?walkJobs(W):[]; while(box.children&&box.children.length<L.length){ const e=document.createElement('div'); e.className='orb-mark walk-mark'; box.appendChild(e); } if(!box.children) return; [...box.children].forEach((e,i)=>{ const j=L[i]; if(!j){ e.hidden=true; return; } const p=walkV(F,ocMix(j.at,j.n,.1)), ahead=p.clone().sub(V.cam.position).dot(new THREE.Vector3(0,0,-1).applyQuaternion(V.cam.quaternion))>0; p.project(V.cam); const on=ahead&&Math.abs(p.x)<.97&&Math.abs(p.y)<.95; e.hidden=!on; if(!on) return; e.style.left=(p.x*.5+.5)*V.w+'px'; e.style.top=(.5-p.y*.5)*V.h+'px'; const t=`${j.k==='in'?'The hatch':j.k==='port'?'Bent port':j.k==='pack'?'Jet pack':j.k==='stow'?'Rack':j.x.name} · ${walkM(j.away)}`; if(e.textContent!==t) e.textContent=t; });
}
