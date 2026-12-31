/* ---------- OV-W5c: how the lander comes out ----------
   state.parts.release is the player's choice for a robot lander: 'spin' or 'jets'; without one it is springs. A crewed ship pulls its lander out itself, before the burn for the Moon: here the ship's own engine makes that burn.
   A choice weighs and costs something, and the lander has more or less left for the last kilometre. Nothing in it is chance.
   What is seen is worked out from two moments of the flight (P.ev): `pull`, when the ship has hold of its lander, and `part`, when the lander lets go at the Moon. pullAt() and partAt() are the only judges of what is where.
   By hand the ship docks with the sums of orbit-dock.js. Metres, seconds. Meshes: tools/blender/landing/release_kit.py. */
const RELEASES={
  springs:{name:'Springs',mass:0,cost:0,gain:0,about:'Four springs push it off. Simple and light. It tips a little and has to steady itself.'},
  spin:{name:'Spin table',mass:.06,cost:.4,gain:12,about:'Turns it like a top before it goes, so it holds its aim. It has to stop turning before it lands.'},
  jets:{name:'Small thrusters',mass:.03,cost:.9,gain:20,about:'It backs away under its own control and starts down from exactly the right place.'},
  pull:{name:'Pulled out by the ship',mass:0,cost:0,gain:0,crew:true,about:'The ship lets go of the rocket, turns round, docks with the lander and pulls it out.'}}; // tonnes, $M, m/s more for the last kilometre
const releaseKitArt=()=>typeof window!=='undefined'&&window.__OV_RELEASE_KIT__||null;
/* Does this job have a lander that has to come out of something? One put together in orbit was never inside. */
const releaseUsed=m=>landerFlown(m)&&!(m.crew>0&&(m.modules||[]).includes('assembly'));
function releaseOf(m,parts){ if(!releaseUsed(m)) return null; if(m.crew>0) return 'pull'; const k=(parts||curParts()).release; return RELEASES[k]&&!RELEASES[k].crew?k:'springs'; }
const releaseMass=m=>(RELEASES[releaseOf(m)]||{}).mass||0, releaseCost=m=>(RELEASES[releaseOf(m)]||{}).cost||0;
/* m/s more in the lander's tanks for the last kilometre. `spec`: the order it flew with; without one, the bench. */
function releaseGain(m,spec){ const s=spec||{}, k=s.release||(s.parts||s.descent?releaseOf(m,s.parts||{}):releaseOf(m)); return (RELEASES[k]||{}).gain||0; }
function setRelease(id){ if(!RELEASES[id]||RELEASES[id].crew||!guardOrdinaryAction('Vehicle redesign')) return false; const p=ensureParts(); if(id==='springs') delete p.release; else p.release=id; render(); if(hangar&&hangar.layout){ outRedraw(); outNoseLook(); } return true; }
function releaseHTML(m){
  m=asFlown(m); if(!releaseUsed(m)) return m&&m.crew>0&&landerFlown(m)?'<p class="dim">The lander is joined to the ship in orbit, so it never rides inside this rocket.</p>':''; const at=releaseOf(m), crew=m.crew>0, kg=t=>`${Math.round(t*1000)} kg`;
  return `<h3>How the lander comes out</h3>${Object.entries(RELEASES).map(([id,r])=>{ const off=!!r.crew!==crew; return `<button type="button" class="hangar-card out-nose out-way${at===id?' on':''}" aria-pressed="${at===id}" ${off?'disabled':''} onclick="setRelease('${id}')">${r.name}<span>${off?crew?'the crew must dock to get in':'needs a crew and a docking port':[r.mass?'+'+kg(r.mass):'',r.cost?'+'+fM(r.cost):'',r.gain?`about ${Math.round(r.gain/MOON_G)} s more to hover`:''].filter(Boolean).join(' · ')||'no extra cost'}</span></button>`; }).join('')}<p class="dim">${RELEASES[at].about}${crew?' It happens in orbit round the Earth, before the burn for the Moon. You can watch, or dock by hand.':''}</p>`;
}

/* For the film and the pad: your robot lander, or null. */
const robotRides=(m,o)=>{ m=asFlown(m); if(m&&m.free&&m.free.land) return m.crew>0?null:{design:m.free.land.design,rel:'springs'}; /* OV-X7a */ return m&&!(m.crew>0)&&releaseUsed(m)?{design:(o?landerOf(m,o.robot||null):landerOf(m))||null,rel:releaseOf(m,o&&o.parts)}:null; }; /* o: an order; nothing for the bench */

/* --- when and where --- */
/* Seconds of the pull-out, from the moment the ship lets go: clear of it, turned round, docked, pulls, out, turned back. */
const PULL={clear:70,round:130,dock:205,hold:240,out:340,turn:400,far:18}, PULL_AT=2600, PULL_SHOW=1500, PULL_JETS=20, PULL_FAST=.8; // m it backs off to; s after the climb; s the stage stays in sight; m/s of jets; m/s the computer allows it
const PART_CLEAR=118, PART_JOIN=300, PART_SPIN=Math.PI/3, PART_LEAD=45; // s until its engine sends it down, until it is on the real path; radians a second
const relEase=(a,b,x)=>{ x=clampA((x-a)/(b-a),0,1); return x*x*(3-2*x); };
/* {phase, off: 0 to 1 of the way clear, gap: m between the ports, turn: 0 to 1 of the way round, out: m the stage is behind, own: the lander is on the ship}. s: seconds since it let go. */
function pullAt(s){
  const L=PULL, turn=s<L.turn?relEase(L.clear,L.round,s)-relEase(L.out,L.turn,s):0; return {phase:s<0?'wait':s<L.clear?'clear':s<L.round?'round':s<L.dock?'come':s<L.hold?'hold':s<L.out?'pull':s<L.turn?'back':'done',off:relEase(0,L.clear,s),gap:s<L.round?L.far:s<L.dock?L.far*(1-relEase(L.round,L.dock,s)):0,turn,out:s<L.hold?0:.0015*Math.min(100,s-L.hold)**2+Math.max(0,s-L.out)*.3,own:s>=L.dock,petals:Math.max(0,s)};
}
const PULL_SAYS={wait:'The lander is still in the rocket behind it',clear:'Moving clear of the rocket',round:'Turning round to the lander',come:'Coming in to dock with the lander',hold:'Docked with the lander',pull:'Pulling the lander out',back:'Turning back, lander on its nose'};
const pullEv=P=>P&&P.ev.find(e=>e.k==='pull')||null, pullTime=(P,t)=>{ const e=pullEv(P); return e?t-e.t+PULL.dock:null; };
/* How the lander leaves at the Moon, d seconds after it lets go: m along the ship's nose, how far it has turned, tipped (degrees) and folded its legs out. */
function partAt(kind,d){
  const jets=kind==='jets'||kind==='pull', w=PART_SPIN, spin=kind!=='spin'||d<-25?0:d<0?w*(d+25)**2/50:w*12.5+(d<45?w*d:w*45+(d<70?w*((d-45)-(d-45)**2/50):w*12.5)); return {z:d<=0?0:jets?d<12?.035*d*d:5.04+.84*(d-12):kind==='spin'?.35*d:.45*d,spin,tip:kind==='springs'&&d>0?14*relEase(0,20,d)*(1-relEase(22,60,d)):0,fold:1-relEase(12,26,d),puff:jets&&d>0&&d<12};
}
const partKind=P=>P.release||(P.ev.some(e=>e.k==='pull')?'pull':'springs');
const partFlip=d=>relEase(58,110,d); // a robot lander stands nose first on its stage, so it turns round to brake
/* From the ship to its lander, metres in the world's frame, while it is still leaving. `real`: where its own path has it, from the ship. Null once it is on that path. */
function partGap(P,t,real){ const d=t-(moonLanderWay(P)||{part:Infinity}).part; if(!(d>=0&&d<PART_JOIN)) return null; const k=relEase(PART_CLEAR,PART_JOIN,d), n=moonNose(P,t), way=ocMix(ocTimes(n,(P.seat||4)+partAt(partKind(P),d).z),ocCross(n,ocUnit(moonLegAt(P,t).p)),P.side||0); return ocMix(ocTimes(way,1-k),real,k); }
/* How it stands meanwhile: {top, spin, fold, fire}. */
function partPose(P,t,v){
  const d=t-moonLanderWay(P).part, a=partAt(partKind(P),d), n=moonNose(P,t), bot=P.bot, back=ocTimes(ocUnit(v),-1), up=ocUnit(moonLegAt(P,t).p), side=ocUnit(ocCross(n,up)); let top=bot?n:ocTimes(n,-1); if(bot){ const f=partFlip(d)*Math.PI; top=ocMix(ocTimes(n,Math.cos(f)),up,Math.sin(f)); } if(a.tip){ const q=a.tip*Math.PI/180; top=ocMix(ocTimes(top,Math.cos(q)),side,Math.sin(q)); }
  const k=relEase(PART_CLEAR-6,PART_CLEAR,d); return {way:ocTimes(side,bot?1:-1),top:k?ocUnit(ocMix(ocTimes(top,1-k),back,k)):top,spin:a.spin,fold:a.fold,puff:a.puff,fire:d>PART_CLEAR&&d<PART_CLEAR+34};
}
/* The first time from `from` on that the Sun shines on all of it, before the burn. */
function pullWhen(P,from,till){ const lit=t=>orbLit(moonLegAt(P,t).p,ocUnit(worldBody('sun',t)))>=1; for(let t=from;t<till;t+=60) if(lit(t-PULL.dock)&&lit(t+PULL.turn-PULL.dock)) return t; return from; }
/* Called as a flight sets out. */
function releaseSets(P,ctx,spec,park){ const m=ctx.m, k=releaseOf(m,spec&&spec.parts||{}); if(!k||!P.place) return; P.release=k; if(!(m.crew>0)) P.bot=true; const go=P.ev.find(e=>e.k==='go'); if(k==='pull'&&go&&go.t-park.t>PULL_AT+1200) P.ev.unshift({k:'pull',t:pullWhen(P,park.t+PULL_AT,go.t-(go.sec||0)/2-900),dv:null}); }
/* How long before each moment there is something to see. */
const moonLead=e=>e.k==='pull'?PULL.dock+15:e.k==='part'?PART_LEAD:(e.sec||0)/2+20;
const pullWaits=P=>{ const e=pullEv(P); return !!e&&!e.done; };
function pullNow(P,t){ const s=pullTime(P,t); return s==null||s<-60||s>=PULL.turn?'':PULL_SAYS[pullAt(s).phase]; }

/* --- docking with it by hand --- */
/* V.pull: {rec, on, D}. Until the ship has turned round the crew's computer flies; then D is where the ship is: x from the lander's port (right, up, ahead), v, and how it is turned. */
const pullHand=()=>worldView&&worldView.pull||null;
function pullNose(D,q){ const F=dockFrame(q), f=ocTimes(F.f,-1); return dockAdd({r:ocCross(f,F.u),u:F.u,f},dockBody(D).nose); }
const pullWhyNot=(rec,t)=>{ const P=moonOf(rec), e=pullEv(P), go=P&&P.ev.find(x=>x.k==='go'); return !e||e.done?'done':go.t-(go.sec||0)/2-t<900?'The burn for the Moon is too close.':''; };
function pullTake(id){
  const V=worldView, rec=moonFlights().find(x=>x.id===id); if(!V||!rec||V.id!=='flight:'+id||V.hand||V.pull||pullWhyNot(rec,ocNow())) return false; const P=moonOf(rec), e=pullEv(P), t=ocNow(), s=pullTime(P,t); if(s<-20) e.t=t+PULL.dock+8; V.skip=0; V.rate=1; V.pull={rec,on:false,D:null,say:'You have the controls when it has turned round.'}; pullPanel(V); worldShow(true); return true;
}
function pullStart(V){ const S=shipOf(V.pull.rec), me=S&&shipPlan(S,'capsule'); V.pull.on=true; V.pull.say=''; V.pull.D={yaw:-4,pitch:3,push:[0,0,0],turn:[0,0],align:false,still:false,fine:false,round:false,left:PULL_JETS,x:[1.6,-1.1,-PULL.far-(me?me.top:3)],v:[0,.01,0],me:{nose:me?me.top:3,wide:me?me.wide:2},them:{nose:0}}; V.pull.D.was=pullSee(V.pull.D).gap; }
/* The same figures orbDockAt() gives, so that the same judge and the same words serve. */
function pullSee(D){ const B=dockBody(D), c=ocMix(D.x,B.nose,D.me.nose); return {B,x:D.x,v:D.v,off:[c[0],c[1]],gap:-c[2],close:D.v[2],slip:Math.hypot(D.v[0],D.v[1]),wide:Math.hypot(c[0],c[1]),tilt:Math.acos(clampA(B.nose[2],-1,1))*180/Math.PI}; }
/* Fly `sec` seconds. 'in' when the latches caught. */
function pullFly(D,sec){
  let left=sec; while(left>1e-9){
    const h=Math.min(left,.05), turn=DOCK_TURN*h, to=x=>Math.abs(x)<=turn?0:x-Math.sign(x)*turn; left-=h; if(D.align){ D.yaw=to(D.yaw); D.pitch=to(D.pitch); } else { D.yaw=clampA(D.yaw+D.turn[0]*turn,-85,85); D.pitch=clampA(D.pitch+D.turn[1]*turn,-85,85); }
    const B=dockBody(D), most=(D.fine?DOCK_FINE:OC_GENTLE)*h; let dv=[0,0,0]; if(D.still){ const L=ocLen(D.v); if(L>.0005) dv=ocTimes(D.v,-Math.min(1,OC_GENTLE*h/L)); } else if(D.push.some(Boolean)) dv=ocTimes(ocMix(ocMix(ocTimes(B.right,D.push[0]),B.up,D.push[1]),B.nose,D.push[2]),most); let c=ocLen(dv); D.jet=c>0&&D.left>0?dv:null; if(D.jet){ if(ocLen(ocMix(D.v,dv,1))>PULL_FAST&&ocLen(ocMix(D.v,dv,1))>ocLen(D.v)){ c=0; dv=[0,0,0]; } D.left=Math.max(0,D.left-c); D.v=ocMix(D.v,dv,1); }
    D.x=ocMix(D.x,D.v,h); const w=pullSee(D); if(D.was>0&&w.gap<=0&&w.wide<4.5){ const j=w.wide<DOCK_RING?orbDockJudge(w):{ok:false,why:'You touched the side of the lander.'}; if(j.ok) return 'in'; D.said=j.why.replace(/ and bent its own/,''); D.x[2]+=w.gap-.02; D.v=[D.v[0]*.5,D.v[1]*.5,-Math.max(.04,Math.abs(w.close)*.5)]; } D.was=pullSee(D).gap;
  } return D.left<=0?'dry':ocLen(D.x)>120?'far':'';
}
/* Each frame of the map. The moment of docking stays ahead until it has happened. */
function pullTick(V,wall){
  const H=V.pull; if(!H) return; const P=moonOf(H.rec), e=pullEv(P), t=ocNow(); if(!e||V.id!=='flight:'+H.rec.id||e.done) return pullGive(true); if(!H.on){ if(pullTime(P,t)>=PULL.round) pullStart(V); else return; } if(V.rate>1) V.rate=1; e.t=t+PULL.dock-PULL.round; const go=P.ev.find(x=>x.k==='go'); if(go.t-(go.sec||0)/2-t<600){ pullGive(); V.say='The burn for the Moon is near, so the autopilot docked.'; return; }
  const r=pullFly(H.D,wall); if(r==='in'){ const w=pullSee(H.D); e.t=t-.01; e.hand=true; V.pull=null; pullPanel(V); log('ok',`${H.rec.name}: you docked with the lander at ${w.close.toFixed(2)} m/s.`); worldShow(true); } else if(r){ pullGive(); }
}
/* The autopilot takes it from here. */
function pullGive(quiet){ const V=worldView, H=V&&V.pull; if(!H) return false; const e=pullEv(moonOf(H.rec)); if(H.on&&e&&!e.done) e.t=ocNow()+PULL.dock-PULL.round; V.pull=null; pullPanel(V); if(!quiet) worldShow(true); return true; }
function pullPress(what,i,d,on){ const H=pullHand(), D=H&&H.D; if(!D||modalOpen()&&on) return; if(on) D.said=''; if(what==='still') D.still=on; else if(what==='push') D.push[i]=on?d:D.push[i]===d?0:D.push[i]; else { if(on) D.align=false; D.turn[i]=on?d:D.turn[i]===d?0:D.turn[i]; } }
/* True: the key was one of these. */
function pullKey(k,on){ const H=pullHand(); if(!H) return false; const c=k.length===1?k.toLowerCase():k; let x; if(c===' ') pullPress('still',0,0,on); else if(x=DOCK_PADS.find(p=>p[3]===c)) pullPress('push',x[1],x[2],on); else if(x=DOCK_TURNS.find(p=>p[3]===c)) pullPress('turn',x[1],x[2],on); else if(!on) return false; else if(c==='v') pullLook(); else if(c==='g') pullSet('fine'); else if(c==='Escape') pullGive(); else return false; return true; }
function pullSet(k){ const H=pullHand(); if(H&&H.D){ H.D[k]=k==='align'?true:!H.D[k]; const e=$('pullFine'); if(e) e.checked=!!H.D.fine; } }
function pullLook(){ const H=pullHand(); if(H) H.port=!H.port; }
function pullPanel(V){
  let h=$('wvPull'); const H=V.pull; if(!H){ if(h) h.hidden=true; return; } if(!V.host||!V.host.appendChild) return; if(!h){ h=document.createElement('aside'); h.id='wvPull'; h.className='orb-panel wv-hand wv-pull'; h.setAttribute('aria-label','Docking by hand'); ($('wvFoot')||V.host).prepend(h); }
  const pad=(L,what)=>L.map(([t,i,d,k])=>`<button type="button" class="btn ghost" data-pad="${what}" data-i="${i}" data-d="${d}" title="Hold. Key ${(DOCK_KEY[k]||k).toUpperCase()}">${t}</button>`).join('');
  h.innerHTML=`<canvas id="pullDial" width="150" height="150" aria-hidden="true"></canvas><div><p id="pullTip" class="orb-tip" role="status"></p><p id="pullRead"></p><div class="wv-points" role="group" aria-label="Jets, hold to push">${pad(DOCK_PADS,'push')}</div><div class="wv-points" role="group" aria-label="Turning">${pad(DOCK_TURNS,'turn')}</div><div class="orb-row"><button type="button" class="btn ghost" data-pad="still" title="Hold. Key Space">Hold still</button>${orbBtn('Face the port',"pullSet('align')")}${orbBtn('Change the view','pullLook()')}<label><input type="checkbox" id="pullFine" onchange="pullSet('fine')"> Fine jets</label>${orbBtn('Give it to the autopilot','pullGive()')}</div></div>`; h.hidden=false;
  if(h.querySelectorAll) for(const b of h.querySelectorAll('[data-pad]')){ const go=on=>pullPress(b.dataset.pad,+b.dataset.i,+b.dataset.d,on); b.addEventListener('pointerdown',e=>{ e.preventDefault(); go(true); try{ b.setPointerCapture(e.pointerId); }catch(_){} }); for(const k of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(k,()=>go(false)); }
}
function pullShow(V){
  const H=V.pull; if(!H) return; const D=H.D, e=$('pullTip'), say=(id,x)=>{ const q=$(id); if(q&&q.textContent!==x) q.textContent=x; }; if(!D){ say('pullTip',H.say); return; } const w=pullSee(D), tip=orbDockAdvice(w); say('pullTip',D.said||tip[0]); if(e&&e.classList) e.classList.toggle('bad',!!D.said||tip[1]); say('pullRead',`${Math.max(0,w.gap).toFixed(w.gap<10?2:0)} m to go at ${w.close.toFixed(2)} m/s · ${w.wide.toFixed(2)} m off the middle · crooked by ${w.tilt.toFixed(0)}° · ${D.left.toFixed(1)} m/s of jets left`);
  const cv=$('pullDial'), g=cv&&cv.getContext&&cv.getContext('2d'); if(g&&g.setLineDash) orbDockGauge(g,cv.width,D,w);
}
if(typeof window!=='undefined'&&window.addEventListener) window.addEventListener('keyup',e=>{ if(pullHand()) pullKey(e.key,false); },true);

/* --- the pictures --- */
let _relMats={};
function relMats(body,accent){ const k=body+accent; return _relMats[k]||(_relMats[k]=releaseKitArt().mats.map(([n,r,g,b,rough,metal])=>new THREE.MeshStandardMaterial({color:n==='paint'?new THREE.Color(body):n==='trim'?new THREE.Color(accent):new THREE.Color().setRGB(r,g,b),roughness:Math.max(.4,rough),metalness:metal*.4,side:THREE.DoubleSide}))); }
const relGeo={}; const relShape=id=>relGeo[id]||(relGeo[id]=landGeo(releaseKitArt().parts[id]));
/* Legs in (1) or out (0). */
function legsFold(G,k){ for(const o of G.userData.legs||[]){ const f=o.userData.leg; o.quaternion.setFromAxisAngle(f.axis,f.angle*k); o.position.copy(f.at).sub(f.at.clone().applyQuaternion(o.quaternion)); } }
/* A lander to carry: legs folded, and its sizes. {low, high, base: where its frame begins, r}. */
const _carried={};
function landerSizes(design,bot){ const d=design||(bot?ROBOT_STOCK:LANDER_STOCK), key=JSON.stringify(d); if(_carried[key]) return _carried[key]; const G=moonLanderMesh(d,''); legsFold(G,1); G.updateMatrixWorld(true); const b=new THREE.Box3().setFromObject(G), low=landerFacts(d).low||0, q={low:b.min.y,high:b.max.y,base:1.42-low,r:Math.min(4,Math.max(b.max.x,-b.min.x,b.max.z,-b.min.z))}; for(const o of G.children) if(o.geometry) o.geometry.dispose(); return _carried[key]=q; }
/* Its docking port: m to the side of its middle, and up from its own zero. */
const landerPort=design=>{ const d=design||LANDER_STOCK, K=LANDER_CABINS[d.cabin], p=K.port||[0,K.top]; return {x:p[0],y:p[1]-(landerFacts(d).low||0)-.1}; };
/* What holds it, standing on y=0 and `h` high. {G, turn}: `turn` goes round with the lander. */
function holdMesh(kind,r,h,liv){
  const G=new THREE.Group(), turn=new THREE.Group(), K=coverKitArt(), m=relMats(liv.body,liv.accent), put=(to,id,x,y,z,sx,sy)=>{ const o=new THREE.Mesh(relShape(id),m); o.position.set(x||0,y||0,z||0); o.scale.set(sx||1,sy||sx||1,sx||1); to.add(o); return o; }, q=r*.62, top=kind==='spin'?h-.42*q:h-.12; if(K&&top>.2){ const s=new THREE.Mesh(landGeo(K.parts.seat_1),coverMats(liv.body,liv.accent)); s.scale.set(q/.6,top,q/.6); G.add(s); }
  if(kind==='spin'){ put(G,'table_1',0,top,0,q,q*.48); put(turn,'turn_1',0,top,0,q,q*.48); } else put(G,'clamp_1',0,top-.02,0,q,.12);
  if(kind==='springs'||kind==='pull') for(let i=0;i<4;i++){ const a=Math.PI*(i/2+.25); put(G,'spring',Math.cos(a)*q*.8,h-.33,Math.sin(a)*q*.8); } G.add(turn); return {G,turn};
}
/* The thruster blocks a lander with `jets` carries round its foot, and their puffs. */
function jetsMesh(G,design,liv){ const s=landerSizes(design,true), r=LANDER_BASES[(design||ROBOT_STOCK).base].r(45), m=relMats(liv.body,liv.accent); for(let i=0;i<4;i++){ const a=Math.PI*(i/2+.25), o=new THREE.Mesh(relShape('quad'),m); o.position.set(Math.cos(a)*r,s.base+.3,Math.sin(a)*r); o.rotation.y=-a; G.add(o); } return G; }
function puffsOn(G,on,y,r){ let p=G.userData.puffs; if(!p){ if(!on) return; p=G.userData.puffs=new THREE.Group(); const m=new THREE.MeshBasicMaterial({color:0xdfefff,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}); for(let i=0;i<4;i++){ const a=Math.PI*(i/2+.25), c=new THREE.Mesh(new THREE.ConeGeometry(.16,.9,12,1,true),m); c.position.set(Math.cos(a)*r,y,Math.sin(a)*r); p.add(c); } G.add(p); } p.visible=!!on; }
const relLiv=S=>({body:S&&S.body||DEFAULT_LIVERY.body,accent:S&&S.accent||DEFAULT_LIVERY.accent});
/* A robot lander on its stage: where it stands above the stage, and what holds it. */
function seatOf(S){ const z=landerSizes(S.lander.design,true); return {z,h:.05-z.low+z.base,y:.05-z.low}; }
function shipHold(G,S){ const s=seatOf(S), k=S.rel||'springs', H=holdMesh(k,LANDER_BASES[(S.lander.design||ROBOT_STOCK).base].r(45),s.h,relLiv(S)); H.G.position.y=G.userData.top; G.add(H.G); G.userData.turn=H.turn; G.userData.size+=s.h; return s; }

/* The adapter: four petals from the rocket's width out to the lander's and in to the ship's. Everything in metres above the rocket's top. */
function adapterSizes(foot,ship,design,bell){ const z=landerSizes(design,false), rb=Math.max(foot,z.r+.22), tail=rb>foot*1.03?(rb-foot)*.9:0, h=.05-z.low+z.base, land=tail+.05-z.low, port=land+landerPort(design).y, base=land+z.high+Math.max(.5,bell)+.1; return {foot,rb,rt:ship,tail,h,land,port,base,top:base+.1,seat:tail}; }
function petalGeo(a){ const g=landGeo(releaseKitArt().parts.petal_1), p=g.attributes.position, H=a.top-a.tail, in_=.62; for(let i=0;i<p.count;i++){ const y=p.getY(i), k=y<=in_?1:1+(a.rt/a.rb-1)*(y-in_)/(1-in_); p.setXYZ(i,p.getX(i)*k*a.rb,y*H,p.getZ(i)*k*a.rb); } g.computeVertexNormals(); return g; }
/* {G, petals}: standing on the rocket's top. */
function adapterMesh(a,design,liv){
  const G=new THREE.Group(), m=relMats(liv.body,liv.accent), geo=petalGeo(a), petals=[]; if(a.tail>.01){ const c=new THREE.Mesh(new THREE.CylinderGeometry(a.rb,a.foot,a.tail,56,1,true),m[releaseKitArt().mats.findIndex(q=>q[0]==='paint')]); c.position.y=a.tail/2; G.add(c); } const ring=new THREE.Mesh(relShape('clamp_1'),m); ring.scale.set(a.rb*.985,.16,a.rb*.985); ring.position.y=a.tail-.1; G.add(ring); const H=holdMesh('pull',LANDER_BASES[(design||LANDER_STOCK).base].r(45),a.h,liv); H.G.position.y=a.tail; G.add(H.G);
  for(let i=0;i<4;i++){ const P=new THREE.Group(), o=new THREE.Mesh(geo,m); P.rotation.y=Math.PI*(i/2+.25); P.position.y=a.tail; o.castShadow=true; P.add(o); G.add(P); petals.push(o); } return {G,petals};
}
/* Petals swing out on their hinges and drift off. s: seconds since they let go. */
function petalsAt(A,a,s){ for(const o of A.petals){ const q=relEase(0,7,s)*.9, far=Math.max(0,s-6), x=a.rb, c=Math.cos(q), d=Math.sin(q); o.visible=s<150; o.rotation.z=-q-far*.012; o.position.set(x-x*Math.cos(o.rotation.z)+far*.55,-x*Math.sin(o.rotation.z)+far*.25,0); if(s<=0) o.position.set(0,0,0); } }
/* The last stage of the rocket, its top at y=0, with the adapter and the lander in it. */
function carrierMesh(S){
  const G=new THREE.Group(), L=S.last||{prop:8,eng:'hydrolox_up'}, T={crew:0,days:0,cap:null,go:L,body:S.body,accent:S.accent,lander:{bot:true,design:null},load:null}, m=shipMesh(T,'pod'), pod=shipPlan(T,'pod'), me=shipPlan(S,'capsule'), a=adapterSizes(pod.neck||pod.wide*.8,me.r0,S.lander.design,me.base-me.mouth), A=adapterMesh(a,S.lander.design,relLiv(S)); m.position.y=-m.userData.top; G.add(m,A.G); const lander=moonLanderMesh(S.lander.design||LANDER_STOCK,''); legsFold(lander,1); lander.position.y=a.land; G.add(lander); G.userData={a,A,lander,seated:a.base-me.base,port:a.port,side:landerPort(S.lander.design).x,size:pod.len}; return G;
}

/* Drawn after the craft you are beside, in the same light. m: its mesh, p: its place, x: the thing. */
function releaseDraw(V,t,rel,x,m,p){
  const P=x.lander||x.way&&x.way.moon, rec=x.rec, S=rec&&shipOf(rec); if(!P||!S||!S.lander||!P.place||!shipKitArt()||!releaseKitArt()||!landerKitArt()) return; const show=(key,make)=>{ let g=V.hulls[key]; if(!g){ g=V.hulls[key]=make(); V.near.add(g); } g.visible=true; return g; }, add=(a,b)=>ocMix(a,b,1); if(!P.seat) try{ P.seat=Math.round(seatFar(S)*100)/100; P.side=S.lander.bot?0:landerPort(S.lander.design).x; }catch(e){}
  const s=pullTime(P,t); if(s!=null&&x.way&&s<PULL.turn+PULL_SHOW&&moonLegAt(P,t).b==='earth'){
    const H=V.pull&&V.pull.D, a=pullAt(H?PULL.round:s), F=dockFrame(moonLegAt(P,t)), C=show('carrier|'+JSON.stringify(S),()=>carrierMesh(S)), u=C.userData, me=shipPlan(S,'capsule'), B={f:ocTimes(F.f,-1),u:F.u}; B.r=ocCross(B.f,B.u); const top=H?ocMix(ocMix(ocTimes(B.r,-H.x[0]),B.u,-H.x[1]),F.f,H.x[2]-u.port):ocTimes(F.f,-(a.phase==='wait'||a.phase==='clear'?u.seated+(u.port+me.top+PULL.far-u.seated)*a.off:u.port+me.top+a.gap+a.out)); /* from the ship back to the top of the stage */
    C.position.copy(orbV(rel(add(p,ocMix(top,B.r,u.side*(H?1:a.phase==='wait'?0:a.off)))))); orbStand(C,F.f,F.u); u.lander.visible=!a.own; petalsAt(u.A,u.a,H?200:a.petals); if(H) puffsOn(m,!!H.jet,-me.r0*.2,me.wide*1.05); else puffsOn(m,s>0&&s<4||s>PULL.hold&&s<PULL.hold+5,-me.r0*.2,me.wide*1.05); return;
  }
  const W=moonLanderWay(P); if(!W) return; const d=t-W.part, kind=partKind(P); if(d<-30||d>PART_JOIN+500) return; if(x.way&&m.userData.turn) m.userData.turn.rotation.y=partAt(kind,d).spin; if(d<0) return;
  if(x.way){ const L=moonLander(P,t), q=L&&moonLanderPose(P,t); if(!L) return; const g=show('gone|'+JSON.stringify(S.lander)+kind,()=>partLander(P,S)); g.position.copy(orbV(rel(ocMix(L.p,worldMoon(t),1)))); landerPosed(g,q,P); }
  else if(x.lander){ const ship=moonPlace(P,t), n=moonNose(P,t), h=hullLook({kind:'capsule',rec,id:'flight:'+rec.id},t), g=show(h.key,h.make); if(g.userData.turn) g.userData.turn.rotation.y=partAt(kind,d).spin; g.position.copy(orbV(rel(ship))); orbStand(g,n,ocUnit(moonLegAt(P,t).p)); }
}
function partLander(P,S){ const g=moonLanderMesh(S.lander.design||(P.bot?ROBOT_STOCK:LANDER_STOCK),''); if(P.release==='jets') jetsMesh(g,S.lander.design,relLiv(S)); return g; }
/* Stands a lander as its pose says, with its turning, its legs and its puffs. */
function landerPosed(g,q,P){ landerStand(g,q.nose,q.way||q.v||[0,0,1]); if(q.spin) g.rotateY(q.spin); legsFold(g,q.fold||0); puffsOn(g,q.puff,P.bot?1.2:4.6,P.bot?1.5:1.9); }
/* How far from the ship's middle the lander's own zero is when it lets go, with `half` its mesh. */
function seatFar(S,kind){ const p=shipPlan(S,kind||(S.crew>0?'capsule':'pod')); if(S.lander.bot) return p.top+seatOf(S).y; return p.top+landerPort(S.lander.design).y; }
/* In the hangar: the adapter under a crewed ship. Null when there is none to draw. */
function releaseAdapter(m){ try{ m=asFlown(m); if(!m||!(m.crew>0)||releaseOf(m)!=='pull'||!releaseKitArt()||!landerKitArt()||!coverKitArt()) return null; const L=landerOf(m)||null; return {design:L?landerCopy(L):null,z:landerSizes(L,false)}; }catch(e){ return null; } }
function hangarAdapter(g,t,P){ const q=t.adapter, a=q.a, A=adapterMesh(a,q.design,P.liv), open=typeof outTab==='function'&&hangar&&hangar.outGroup==='Nose'&&outTab(); g.add(A.G); if(!open) return; A.petals[0].visible=A.petals[3].visible=false; const l=moonLanderMesh(q.design||LANDER_STOCK,''); legsFold(l,1); l.position.y=a.land; g.add(l); }
/* Your robot lander under the nose cover, in the rocket's own scale. */
function landerRide(design,kind,liv){ const G=new THREE.Group(), z=landerSizes(design,true), H=holdMesh(kind||'springs',LANDER_BASES[(design||ROBOT_STOCK).base].r(45),.05-z.low+z.base,liv), l=moonLanderMesh(design||ROBOT_STOCK,''); legsFold(l,1); if(kind==='jets') jetsMesh(l,design,liv); l.position.y=.05-z.low; G.add(H.G,l); return G; }
