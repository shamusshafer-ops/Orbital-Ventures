/* ---------- OV-G5: parts that move ----------
   A mesh from Blender may be made of pieces: each vertex keeps the number of its piece (landGeo), and the part's `j` says what the pieces turn on, in the part's own metres.
   jointsPose(g, turns) sets them, on the shape itself, so a leg stays one mesh, and its shadow and its picture under the mouse go with it. Nothing here changes how anything flies:
   where the feet stand and what a lander weighs is in lander.js. Models: leg(), gimbal() and part('ladder') in tools/blender/landing/lander_kit.py. */
/* How far each part of a leg has come, from folded (1) to out (0): the hook drops first, the strut swings, its lower half slides down last and locks. */
const LEG_STEPS={hook:[0,.10],swing:[.10,.68],slide:[.52,.97]};
function legStep(k,at){ const [a,b]=LEG_STEPS[at], u=clampA((1-k-a)/(b-a),0,1); return u*u*(3-2*u); }
const _jq=()=>new THREE.Quaternion(), jointV=a=>new THREE.Vector3(...a);
/* Turned by q about p, then moved to `to`. */
const jointTurn=(q,p,to)=>new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition((to||p).clone().sub(p.clone().applyQuaternion(q)));
/* The matrices of a leg's pieces when it is folded by k. */
function legTurns(j,k){
  const P=jointV(j.P), F=jointV(j.F), D=F.clone().sub(P).normalize(), S=new THREE.Vector3(j.lean,-1,0).normalize(), full=_jq().setFromUnitVectors(D,S), swing=_jq().slerp(full,1-legStep(k,'swing')), up=j.slide*(1-legStep(k,'slide')), leg=jointTurn(swing,P), slid=D.clone().multiplyScalar(-up), I=new THREE.Matrix4();
  const foot=F.clone().add(slid).applyMatrix4(leg), out=[I,leg,leg.clone().multiply(new THREE.Matrix4().makeTranslation(slid.x,slid.y,slid.z)),new THREE.Matrix4().makeTranslation(foot.x-F.x,foot.y-F.y,foot.z-F.z),jointTurn(_jq().setFromAxisAngle(new THREE.Vector3(0,0,1),-1.45*legStep(k,'hook')),jointV(j.hook))];
  for(const [r,t] of j.B){ const R=jointV(r), T=jointV(t), T1=T.clone().applyMatrix4(leg), q=_jq().setFromUnitVectors(T.clone().sub(R).normalize(),T1.clone().sub(R).normalize()); out.push(jointTurn(q,R),jointTurn(q,T,T1)); } return out;
}
/* A ladder lies along the strut it is fixed to (`leg`: that leg's joints), and folds with it. */
function ladderTurns(j,k,leg){
  const D=jointV(j.D), S=new THREE.Vector3(j.lean,-1,0).normalize(), L=leg?jointV(leg.F).sub(jointV(leg.P)).normalize():D, now=_jq().setFromUnitVectors(L,S), q=_jq().slerp(now,1-legStep(k,'swing')).multiply(_jq().setFromUnitVectors(D,L)); return [new THREE.Matrix4(),jointTurn(q,jointV(j.P))];
}
/* A dish pointed along `to` (in the part's own frame), as far as its joints go. {turns, az, el, far: by how much it misses, rad}. */
function dishTurns(j,to){
  const d=jointV(j.d), rest=Math.atan2(d.y,d.x), k=Math.PI/180, t=to.clone().normalize(), az=clampA(Math.atan2(-t.z,t.x),-j.az*k,j.az*k), el=clampA(Math.atan2(t.y,Math.hypot(t.x,t.z)),j.el[0]*k,j.el[1]*k), Q=_jq().setFromAxisAngle(new THREE.Vector3(0,1,0),az), N=_jq().setFromAxisAngle(new THREE.Vector3(0,0,1),el-rest), at=jointV(j.at), fork=jointTurn(Q,j.turn?jointV(j.turn):at);
  return {turns:[new THREE.Matrix4(),fork,fork.clone().multiply(jointTurn(N,at))],az,el,far:new THREE.Vector3(Math.cos(el)*Math.cos(az),Math.sin(el),-Math.cos(el)*Math.sin(az)).angleTo(t)};
}
/* Sets the pieces of a shape. `place` is where the part itself stands: landGeo keeps it up to date. */
function jointsPose(g,turns){
  const J=g.userData.joints, S=g.attributes.skin, N=g.attributes.skinN, p=g.attributes.position, n=g.attributes.normal; if(!J||!S) return; const M=turns.map(t=>new THREE.Matrix4().multiplyMatrices(J.place,t).elements);
  for(let i=0,k=0;i<p.count;i++,k+=3){ const e=M[J.of[i]]||M[0], x=S.array[k], y=S.array[k+1], z=S.array[k+2], a=N.array[k], b=N.array[k+1], c=N.array[k+2]; p.array[k]=e[0]*x+e[4]*y+e[8]*z+e[12]; p.array[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13]; p.array[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14]; n.array[k]=e[0]*a+e[4]*b+e[8]*c; n.array[k+1]=e[1]*a+e[5]*b+e[9]*c; n.array[k+2]=e[2]*a+e[6]*b+e[10]*c; }
  p.needsUpdate=n.needsUpdate=true; g.boundingBox=g.boundingSphere=null;
}
/* --- legs --- */
/* The leg a ladder is fixed to: the one at the same side of the base, or null. */
function ladderLeg(design,a){ const K=landerKitArt(); for(const p of design.parts) if(LANDER_PARTS[p.def]&&LANDER_PARTS[p.def].reach) for(let i=0;i<p.n;i++) if(Math.abs(((p.a+360*i/p.n-a)%360+540)%360-180)<9) return K&&(K.parts[p.def]||{}).j||null; return null; }
/* Folds a leg or ladder shape by k. False when it is neither. */
function legPose(g,k){ const J=g.userData.joints; if(!J||!/leg|ladder/.test(J.k)) return false; if(J.fold===k) return true; J.fold=k; jointsPose(g,J.k==='leg'?legTurns(J.j,k):ladderTurns(J.j,k,J.leg)); return true; }
/* --- dishes --- */
const jointDishes=G=>G.userData.dishes||(G.userData.dishes=(L=>{ G.traverse(o=>{ const J=o.geometry&&o.geometry.userData.joints; if(J&&J.k==='dish') L.push(o); }); return L; })([]));
/* Turns every dish of a hull towards `to`, a direction in the scene, at the pace of a real motor. dt: seconds that passed for the player. */
function dishesAim(G,to,dt){
  const L=jointDishes(G); if(!L.length||!to) return 0; G.updateMatrixWorld(true); let most=0; for(const o of L){ const J=o.geometry.userData.joints, q=o.getWorldQuaternion(_jq()).multiply(_jq().setFromRotationMatrix(new THREE.Matrix4().extractRotation(J.place))).invert(), t=dishTurns(J.j,orbV(to).applyQuaternion(q)), was=J.aim, turn=was?((t.az-was.az+Math.PI*3)%(Math.PI*2))-Math.PI:0, step=.6*Math.max(0,dt||0); let az=t.az, el=t.el; most=Math.max(most,t.far);
    if(was&&J.j.az<180) az=was.az+clampA(t.az-was.az,-step,step); else if(was) az=was.az+clampA(turn,-step,step); if(was) el=was.el+clampA(t.el-was.el,-step,step); if(was&&Math.abs(az-was.az)+Math.abs(el-was.el)<.002) continue; J.aim={az,el}; jointsPose(o.geometry,dishTurns(J.j,new THREE.Vector3(Math.cos(el)*Math.cos(az),Math.sin(el),-Math.cos(el)*Math.sin(az))).turns); } return most;
}
/* --- the legs under way ---
   `legState` {t, k, to, stuck} says how far they were folded (k: 1 folded, 0 out) at second t and where they are going (to). It is kept on what flies: on the state of a lander flown by hand, where the ground feels it (touch.js), and on a lander or a flight that flies itself, where it is for the eye and ends in time for the landing. */
const LEG_TIME=20; // s from folded to locked
function legFoldAt(S,t){ const g=S&&S.legState; return !g?0:g.stuck?g.k:clampA(g.k+(t-g.t)/LEG_TIME*(g.to?1:-1),0,1); }
/* Where a foot of this reach is when its leg is folded by k: metres out from the hull and up from where the leg is fixed. The same sum as legTurns, for the rules, which must not ask a picture. test-joints holds the two together. */
function legFoot(reach,k){
  const P=[.13,.65], F=[reach-.04,-2.15], L=Math.hypot(F[0]-P[0],F[1]-P[1]), slide=Math.min(L*.55-.32,L-2.12), D=Math.atan2(F[1]-P[1],F[0]-P[0]), S=Math.atan2(-1,.05), a=D+(S-D)*(1-legStep(k,'swing')), r=L-slide*(1-legStep(k,'slide')); return [P[0]+Math.cos(a)*r+.04,P[1]+Math.sin(a)*r-.15];
}
const legsOf=design=>(design||LANDER_STOCK).parts.some(p=>(LANDER_PARTS[p.def]||{}).reach);
/* The latest that legs may still be folded so that they are locked when it lands at `end`. */
const legsDue=(end,t)=>end===Infinity||end==null?1:clampA((end-8-t)/LEG_TIME,0,1);
/* What the legs of the lander in view are doing: {x, L, k, own, why: why they cannot be moved now, end}. Null when it is no lander, or stands. */
function legsView(){
  const V=worldView, x=V&&V.at; if(!x||x.kind!=='lander'||!x.lander||V.pull) return null; const L=x.lander, t=ocNow(), pose=moonLanderPose(L,t); if(!pose) return null; const ph=pose.L.phase, own=!!x.ground, H=own&&groundHeld(L)?V.land:null, e=!own&&L.ev&&L.ev.find(q=>!q.done&&(q.k==='land'||q.k==='down')), W=own&&!H?groundWay(L):null, end=own?W&&W.out&&W.end:e&&e.t;
  const why=own&&L.rise||/^(climb|park|meet)$/.test(ph)?'This half has no legs. They stayed on the ground.':!legsOf(L.design)?'It has no legs.':ph==='ground'||ph==='touch'||H&&H.S.body?'It stands on them.':pose.shield>0||H&&H.S.gear?'The heat shield is in the way of the legs. It has to go first.':''; return {x,L,H,t,end,why,k:legsShown(x,pose,t)};
}
/* How the legs are folded in the picture. */
function legsShown(x,pose,t){
  if(!pose) return x.landed&&x.landed.fold||0; if(x.ground) return pose.fold||0; const P=x.lander, e=P.legState&&P.ev&&P.ev.find(q=>!q.done&&(q.k==='land'||q.k==='down')); if(!P.legState||pose.shield>0||/^(ground|climb|park|meet)$/.test(pose.L.phase)) return pose.fold||0; return Math.min(legFoldAt(P,t),legsDue(e&&e.t,t));
}
const legsSay=k=>k>=1?'folded':k<=0?'out and locked':`${Math.round((1-k)*100)}% out`;
/* L, or the button: the legs go the other way, from wherever they are. */
function legsTurn(){
  const q=legsView(); if(!q) return false; const say=s=>{ if(q.H){ q.H.say=s; worldShow(); } else announceAction(s); }; if(q.why){ say(q.why); return true; } const had=q.H?q.H.S.legState:q.L.legState, to=had&&q.k>0&&q.k<1?had.to?0:1:q.k>.5?0:1, legs={t:q.H?q.H.S.t:q.t,k:q.k,to}; if(q.H) q.H.S.legState=legs; else { if(to&&q.end!=null&&q.end-q.t<LEG_TIME*3){ say('It lands too soon for that. The autopilot leaves them out.'); return true; } q.L.legState=legs; } if(worldView.rate===0) worldRate(1);
  say(to?q.H?'Legs up. They have to be out again before you land.':'Legs up. The autopilot puts them out in time for the landing.':'Legs down. They take '+LEG_TIME+' seconds to lock.'); worldShow(true); return true;
}
function legsRow(){ const q=legsView(); if(!q||q.why) return ''; return `<div class="shop-row"><span>Legs</span><b>${legsSay(q.k)}</b></div>${q.H?'':`<div class="orb-row"><button class="btn ghost" type="button" title="L" onclick="legsTurn()">${legsWord(q)}</button></div>`}`; }
const legsWord=q=>{ const g=q.H?q.H.S.legState:q.L.legState, up=g&&q.k>0&&q.k<1?!g.to:q.k<=.5; return up?'Raise the legs':'Lower the legs'; };
/* --- what is heard of the legs ---
   Heard through the frame, as the crew would: a gear motor with a hydraulic pump for as long as they move, and heavy latches at either end. */
/* `k` as in legsFold. Called every frame with a place to remember in. In very fast time there is only the latch. */
function legsHear(V,key,k){
  const was=V.legsAt; V.legsAt={key,k}; if(!was||was.key!==key) return false; const d=k-was.k; if(!d) return false; if(Math.abs(d)>.34){ if(k===0||k===1) legsSound('lock'); return k===0||k===1?'lock':false; }
  legsMotor(d<0); const s=was.k===1||was.k===0?'free':k===0||k===1?'lock':false; if(s) legsSound(s); return s||'move';
}
const _legMotor={src:null,g:null,till:0};
/* Kept running by being asked for again: 0.35 s after the last call it dies away by itself, so a closed screen can never leave it on. */
function legsMotor(down){
  try{ if(!sfxCtx||!sfxBus) sfxInit(); }catch(e){ return; } if(!sfxCtx||!sfxBus||!sfxCtx.createBufferSource) return; const M=_legMotor, now=sfxCtx.currentTime; if(!M.src||now>M.till){
    const buf=sfxGetBuf('legs_motor',4,(d,sr)=>{ for(let i=0;i<d.length;i++) d[i]=legWaves.motor(i/sr,sr); }), src=sfxLoopSrc(buf), lp=sfxCtx.createBiquadFilter(), g=sfxCtx.createGain(); lp.type='lowpass'; lp.frequency.value=1500; lp.Q.value=.4; g.gain.setValueAtTime(.0001,now); g.gain.linearRampToValueAtTime(.62,now+.45); src.playbackRate.value=down?1:.93; src.connect(lp); lp.connect(g); g.connect(sfxBus); src.start(); M.src=src; M.g=g; M.from=now; sfxEngNodes.push(src);
  }
  M.src.playbackRate.value=down?1:.93; M.till=now+.55; try{ M.g.gain.cancelScheduledValues(now); M.g.gain.setValueAtTime(Math.min(.62,.62*(now-M.from)/.45+.0001),now); M.g.gain.linearRampToValueAtTime(Math.min(.62,.62*(now+.35-M.from)/.45),now+.25); M.g.gain.linearRampToValueAtTime(.0001,now+.55); M.src.stop(now+.6); }catch(e){}
}
/* The sounds as sums of t. All tones are low and die at once: a big dull part, not a bell. Whole numbers of turns in 4 s, so that the motor has no seam. */
const legWaves=(()=>{
  const TWO=Math.PI*2, noise=(()=>{ let h=2463534242; return ()=>{ h^=h<<13; h^=h>>>17; h^=h<<5; return (h>>>0)/2147483648-1; }; })(), lp=()=>{ let v=0; return (x,a)=>v+=a*(x-v); }, oil=lp(), oil2=lp(), grit=lp();
  const saw=x=>2*(x-Math.floor(x))-1;
  const motor=t=>{ const turn=14*t, load=1+.10*Math.sin(TWO*1.25*t)+.06*Math.sin(TWO*2.75*t), gear=.5+.5*Math.sin(TWO*turn), n=noise(), flow=oil(n,.16)-oil2(n,.03), tick=Math.pow(1-(turn*2%1),14); return load*(saw(84*t)*.13+Math.sin(TWO*28*t)*.07+Math.sin(TWO*112*t)*.11+Math.sin(TWO*168*t)*.12+(Math.sin(TWO*322*t)+.55*Math.sin(TWO*644*t)+.25*Math.sin(TWO*966*t))*.095*(.45+.55*gear)+flow*.42+grit(noise()*tick,.35)*.75); };
  /* A heavy part stopped by another: a push too low to have a tone, the plates, and the grit between them. */
  const blow=(t,f,w)=>{ if(t<0) return 0; const a=Math.min(1,t/.0015); return a*w*(Math.sin(TWO*(f*t-f*.9*t*t))*Math.exp(-t*17)*.95+Math.sin(TWO*f*2.63*t)*Math.exp(-t*34)*.62+Math.sin(TWO*f*4.18*t+.7)*Math.exp(-t*48)*.46+Math.sin(TWO*f*6.9*t)*Math.exp(-t*72)*.30); }, scrape=(t,len,d)=>t<0||t>len?0:noise()*Math.exp(-t*d)*Math.sin(Math.PI*Math.min(1,t/.006)/2);
  const free=t=>blow(t,74,.55)+scrape(t,.05,90)*.34+blow(t-.11,58,.85)+scrape(t-.11,.16,26)*.16+blow(t-.15,96,.25), lock=t=>[0,.07,.16,.21].reduce((s,d,i)=>s+blow(t-d,52+i*5,.62)+scrape(t-d,.045,100)*.26,0)+blow(t-.42,44,.9)+scrape(t-.42,.25,16)*.11; return {motor,free,lock};
})();
function legsSound(what){
  try{ if(!sfxCtx||!sfxBus) sfxInit(); }catch(e){ return; } if(!sfxCtx||!sfxBus) return; const buf=sfxGetBuf('legs_'+what,1.3,(d,sr)=>{ for(let i=0;i<d.length;i++) d[i]=legWaves[what](i/sr); }), src=sfxCtx.createBufferSource(), lp=sfxCtx.createBiquadFilter(), g=sfxCtx.createGain(); src.buffer=buf; lp.type='lowpass'; lp.frequency.value=1900; g.gain.value=.62; src.connect(lp); lp.connect(g); g.connect(sfxBus); src.start(); sfxEngNodes.push(src);
}
/* --- at a screen --- */
/* Seconds that passed for the player since this screen last drew. */
function jointsClock(V){ const now=performance.now(), dt=V.jointsAt?Math.min(.5,(now-V.jointsAt)/1000):0; V.jointsAt=now; return dt; }
/* The world map beside a craft: its dishes look for the Earth, and its legs are heard. p: where it is, metres from the Earth. */
function jointsBeside(V,x,pose,p){ const dt=jointsClock(V), to=ocTimes(ocUnit(p),-1); for(const k in V.hulls) if(V.hulls[k].visible) dishesAim(V.hulls[k],to,dt); if(x.kind==='lander') legsHear(V,x.id,pose&&pose.fold||0); }
/* The dishes at the Cape follow what the company really has up, each its own; with nothing in sight they look up and wait. x is east there and z south. */
let _capeSky=null;
function capeDishGoals(t){
  const now=ocNow(), spot=s=>worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,s); if(!_capeSky||Math.abs(t-_capeSky.t)>6||_capeSky.day!==now){ let L=[]; try{ L=worldThings().filter(x=>/^(orbit|way|far)$/.test(x.group)&&x.kind!=='spot'&&!x.off); }catch(e){} _capeSky={t,day:now,L}; }
  const s=now+(t-_capeSky.t), o=spot(s), up=ocUnit(o), east=ocUnit(ocCross([0,0,1],up)), north=ocCross(up,east), out=[]; for(const x of _capeSky.L){ if(out.length>2) break; const d=ocUnit(ocLess(x.at(s),o)), el=Math.asin(clampA(ocDot(d,up),-1,1)); if(el>.14&&!out.some(q=>ocDot(q.d,d)>.9998)) out.push({id:x.id,d,el,turn:Math.atan2(ocDot(d,east),-ocDot(d,north))}); } return out;
}
function capeDishesTurn(heads,t,dt,still){
  if(!heads||!heads.length) return; const G=capeDishGoals(t); heads.forEach((h,i)=>{ const g=G.length?G[i%G.length]:{el:1.35,turn:.9+i*.05}, u=h.userData, k=still||u.el==null?9:.09*dt, by=((g.turn-h.rotation.y)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI; h.rotation.y+=clampA(by,-k,k); u.el=u.el==null?g.el:u.el+clampA(g.el-u.el,-k,k); if(u.bowl) u.bowl.rotation.x=-u.el; });
}
