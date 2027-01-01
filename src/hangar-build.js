/* ---------- Building in the hangar (2026-12-24, OV-H2) ----------
   Lift a part off the rocket with everything below it, stand it on the floor, put it back or add a new one.
   RULE: no assembly rules live here. What fits is subTargets()/placeSub() (parts.js), and every change goes through
   benchReplace() or the bench's own actions, so undo, guards, limits and the flown design behave as on the bench. */
const HANGAR_FLOOR_MAX=4, HANGAR_SNAP_PX=70;
function hangarBuilding(){ return !!(hangar&&hangar.mode==='build'&&hangar.ctx); }
function hangarSay(t){ const el=$('hangarSay'); if(el) el.textContent=t||''; }
function hangarSubName(sub){ const n=sub.parts.length, l=hangarLayout(sub), t=l.items.find(i=>i.uid===sub.root), name=t?t.name:'part'; return n>1?`${name} and ${n-1} more`:name; }
function hangarSetMode(mode){
  const h=hangar; if(!h||!h.renderer||!h.ctx) return; if(h.end) h.end(); hangarLetGo(); h.outHold=null; h.outSel=null; h.mode=mode; h.sel=null; h.at=null; const on=mode==='build';
  $('hangarParts').hidden=!on; if(!on) $('hangarInfo').hidden=$('hangarCards').hidden=true; $('hangarNote').hidden=on; $('hangarBuildBtn').textContent=on?'Look around':'Build';
  $('hangarHint').textContent=on?'drag a part to lift it · drag anywhere else to look around · scroll to zoom':'drag to look around · scroll to move closer or back · Shift-drag to go up or down';
  hangarRebuild(); hangarLabels(hangarNow()); hangarSay(''); hangarSize(); hangarLook(on?'rocket':'hall');
}
// The whole hall again: on changing mode, or when the rocket needs a higher roof.
function hangarRebuild(room){
  const h=hangar, now=hangarNow(room), next=buildHangarScene(now,h.mode==='build'); hangarDropScene(h); Object.assign(h,next,{floor:null,shell:null,ghost:null,hover:null,hallId:hangarHallId(now.plan.year),key:h.hold?null:hangarRocketKey(now)});
  if(h.mode==='build'){ h.step=hangarStep; h.marks=hangarMarks; h.rootW=h.rootWant=h.ctx.base+h.layout.rootY; hangarFloor(); hangarPanels(); } else h.step=h.marks=null;
  hangarAsk();
}
function hangarFreeGroup(g){ if(!g) return; g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); if(g.parent) g.parent.remove(g); }
// Redraw only the rocket. Its payload stays where it is while the stack below changes, then settles on the stand.
function hangarShowRocket(build,settle){
  if(JSON.stringify(hangar.paint.liv)!==JSON.stringify(curLivery())) hangar.paint=hangarRocketPaint(); // a new colour, or new tanks
  const h=hangar, l=outDress(hangarLayout(build,hangarDress())); hangarFreeGroup(h.rig); h.outG=null; h.rig=hangarRocketGroup(l,h.paint); h.scene.add(h.rig); h.layout=l;
  if(settle){ const c=h.ctx; c.T=l.height; c.R=l.R; c.base=Math.max(.9,Math.min(9,l.height*.075)); hangarDrawStand(c,h.stand); h.rootWant=c.base+l.rootY; if(!Number.isFinite(h.rootW)) h.rootW=h.rootWant; }
  h.rig.position.y=h.rootW-l.rootY; hangarShell3d(); hangarAsk();
}
function hangarRefresh(){ if(hangarBuilding()) hangarSync(); } // after any commit, undo or redo
function hangarStep(){ const h=hangar, d=h.rootWant-h.rootW, still=Math.abs(d)<.004||reducedMotion()||!animEnabled; h.rootW=still?h.rootWant:h.rootW+d*.16; h.rig.position.y=h.rootW-h.layout.rootY; if(h.shell) hangarShellAt(); return !still; }
/* ---- loose assemblies on the floor ---- */
function hangarFloor(){
  const h=hangar; hangarFreeGroup(h.floor); h.floor=new THREE.Group(); const X={'-1':h.layout.span*1.3+.8,'1':h.layout.span*1.3+.8}; const list=h.hold&&h.hold.spare!=null?_benchSpares.filter((_,i)=>i!==h.hold.spare):_benchSpares;
  for(const s of list){ const l=hangarLayout(s), g=hangarRocketGroup(l,h.paint), side=h.floor.children.length%2?-1:1, at=Math.min(h.ctx.W/2-l.span-1,X[side]+l.span); g.position.set(side*at,.05,h.ctx.R*.3); X[side]=at+l.span+.8; Object.assign(g.userData,{spare:_benchSpares.indexOf(s),R:l.span}); h.floor.add(g); }
  h.scene.add(h.floor);
}
/* ---- picking ---- */
function hangarRay(e){ const h=hangar, r=h.renderer.domElement.getBoundingClientRect(), ray=h.ray||(h.ray=new THREE.Raycaster()); ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),h.camera); return ray; }
function hangarPick(e){
  const h=hangar; if(!h.rig) return null; const hit=hangarRay(e).intersectObjects([h.rig,h.floor].filter(Boolean),true)[0]; if(!hit) return null;
  let uid=null; for(let o=hit.object;o;o=o.parent){ if(o.userData.out) return {out:o.userData.out}; if(uid==null&&o.userData.uid) uid=o.userData.uid; if(o.userData.spare!=null) return {spare:o.userData.spare}; } return uid?{uid}:null;
}
function hangarHover(e){ const h=hangar; if(!hangarBuilding()||h.hold) return; if(outTab()) return outHover(e); const p=hangarPick(e), uid=p&&p.uid||null; h.renderer.domElement.style.cursor=p?'grab':''; if(uid!==h.hover){ h.hover=uid; hangarShell3d(); hangarAsk(); } }
function hangarSelect(uid){ const h=hangar; if(!hangarBuilding()) return; h.sel=h.sel===uid?null:uid; hangarShell3d(); hangarPanels(); hangarAsk(); }
// A soft glow round the part under the pointer, or the one chosen.
function hangarShell3d(){
  const h=hangar; if(h.shell){ h.shell.geometry.dispose(); h.shell.material.dispose(); h.scene.remove(h.shell); h.shell=null; } const uid=h.hold?null:h.hover||h.sel, t=uid&&h.layout.items.find(i=>i.uid===uid); if(!t) return;
  const r=t.kind==='booster'?t.off+t.D*.56:Math.max(t.r0,t.r1,t.cr||0)*1.07+.05; h.shell=new THREE.Mesh(new THREE.CylinderGeometry(r,r,t.h+.08,40,1,true),new THREE.MeshBasicMaterial({color:0x63d2ff,transparent:true,opacity:h.hover===uid?.26:.18,side:THREE.DoubleSide,depthWrite:false})); h.shell.userData.y=t.y+t.h/2; h.scene.add(h.shell); hangarShellAt();
}
function hangarShellAt(){ hangar.shell.position.y=hangar.rig.position.y+hangar.shell.userData.y; }
/* ---- holding ---- */
// from: {} for a new part, {uid} off the rocket, {spare} off the floor.
function hangarHold(sub,work,from,e){
  const h=hangar; if(!benchGuard()){ hangarSay('The rocket cannot be changed while the program is under sponsor administration.'); return false; }
  const l=hangarLayout(sub), targets=subTargets(work,sub), workL=hangarLayout(work,hangarDress()), below=l.items[0].kind==='booster'||l.items[0].kind==='nose'?0:l.height;
  const root=h.ctx.base+Math.max(workL.rootY+below,h.layout.rootY)+.4, top=root+workL.height-workL.rootY; if(top+3>h.plan.h) hangarRebuild(top); // lift it clear, under a high enough roof
  h.hover=null; h.hold=Object.assign({sub,work,targets,layout:l,near:null,x:e?e.clientX:0,y:e?e.clientY:0,moved:false,sticky:false},from); if(from.spare!=null) hangarFloor();
  h.rootWant=root; hangarShowRocket(work); h.ghost=hangarRocketGroup(l,h.paint); h.ghost.visible=!!e; h.scene.add(h.ghost); $('hangarView').classList.add('holding'); hangarInfoDraw(); hangarMakeMarks(); if(h.at==='rocket') hangarFrame(top);
  hangarSay(targets.length?`${hangarSubName(sub)}: drop it on a ring, on the floor, or on the parts list to put it away.`:hangarNoPlace(sub,work)); if(e) hangarPoint(e); hangarAsk(); return true;
}
function hangarNoPlace(sub,work){ // why nothing takes it: the clearest reason from an open joint
  const head=buildPart(sub,sub.root), why=[]; if(partDef(head.defId).engId&&hangarLayout(work).items.some(t=>t.kind==='engine')&&!hangarLayout(work).items.some((t,i,a)=>t.kind==='tank'&&!(a[i+1]&&a[i+1].kind==='engine'))) return 'Every tank already has an engine. Lift the old one off first, or stand this on the floor.'; for(const p of work.parts) for(const n of openNodes(work,p.uid)) if(n.at!=='top'){ const c=canAttach(work,p.uid,n.id,head.defId); if(!c.ok) why.push(c.why); }
  return `Nowhere to put this yet${why.length?`: ${why.find(w=>/transfer|decoupler/.test(w))||why[0]}`:''}. You can stand it on the floor.`;
}
function hangarFrame(top){ // the rocket and everything on the floor, in the part of the window the panels leave free
  const h=hangar, c=h.ctx, t=Math.tan(25*Math.PI/180), w=h.renderer.domElement.clientWidth||1500, m=hangarInsets(), open=Math.max(.3,(w-m.l-m.r)/w)*h.camera.aspect; let half=h.layout.span*1.6, front=c.R;
  for(const g of h.floor?h.floor.children:[]){ half=Math.max(half,Math.abs(g.position.x)+g.userData.R+.4); front=Math.max(front,g.position.z+g.userData.R); }
  Object.assign(h.want,{yaw:h.floor&&h.floor.children.length?0:.36,pitch:.05,ty:top*.5,dist:Math.max(top*1.2/2/t,half/t/open)+front}); hangarLimit(h.want,c); hangarAsk();
}
function hangarMakeMarks(){
  const h=hangar; h.hold.targets.forEach((t,i)=>{ const b=document.createElement('button'); b.type='button'; b.className='hangar-mark'+(t.insert?' between':''); b.textContent='+'; const it=h.layout.items.find(x=>x.uid===t.parent); b.setAttribute('aria-label',`${t.insert?'Put it in below':t.at==='radial'?'Strap it to':t.at==='top'?'Put it on top of':'Attach under'} ${it?it.name:'the rocket'}`); b.title=b.getAttribute('aria-label'); b.onclick=()=>hangarPlace(t); b.onfocus=()=>{ if(h.hold&&h.hold.sticky) hangarNear(t); }; $('hangarStage').appendChild(b); t.el=b; });
  h.hold.home=h.layout; hangarMarks();
}
function hangarMarks(){ // keep the rings on their joints as the camera or the rocket moves
  const h=hangar, k=h.hold; if(!k) return; const c=h.renderer.domElement, w=c.clientWidth, t=c.clientHeight, v=new THREE.Vector3(), side=new THREE.Vector3(1,0,0).applyQuaternion(h.camera.quaternion);
  for(const q of k.targets){ const it=k.home.items.find(x=>x.uid===q.parent); if(!it||!q.el) continue; const y=h.rootW-k.home.rootY+(q.at==='top'?it.y+it.h:q.at==='radial'?it.y+it.h*.5:it.y); v.set(0,y,0); if(q.at==='radial') v.addScaledVector(side,it.r0*1.25); v.project(h.camera); q.px={x:(v.x+1)/2*w,y:(1-v.y)/2*t}; q.el.style.left=q.px.x+'px'; q.el.style.top=q.px.y+'px'; }
}
function hangarNear(t){ // show the rocket as it would be, with the numbers that would change
  const h=hangar, k=h.hold; if(!k||k.near===t) return; if(k.near&&k.near.el) k.near.el.classList.remove('near'); k.near=t; const b=t?placeSub(k.work,t,k.sub):null; if(t&&t.el) t.el.classList.add('near');
  h.ghost.visible=!b&&k.moved; hangarShowRocket(b||k.work); hangarFigures(b);
}
function hangarPoint(e){
  const h=hangar, k=h&&h.hold; if(!k) return; if(Math.hypot(e.clientX-k.x,e.clientY-k.y)>6) k.moved=true; const r=h.renderer.domElement.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top; hangarMarks();
  const over=document.elementFromPoint(e.clientX,e.clientY), panel=over&&over.closest&&over.closest('#hangarParts,#hangarInfo'); k.panel=panel?panel.id:x<0||y<0||x>r.width||y>r.height?'outside':null; $('hangarParts').classList.toggle('bin',k.moved&&k.panel==='hangarParts');
  let best=null, d=HANGAR_SNAP_PX; if(!k.panel) for(const t of k.targets) if(t.px){ const q=Math.hypot(t.px.x-x,t.px.y-y); if(q<d){ d=q; best=t; } } hangarNear(best);
  if(!best){ const dir=new THREE.Vector3(h.camera.position.x,0,h.camera.position.z).normalize(), plane=new THREE.Plane(dir,-(h.ctx.R*1.3+k.layout.R)), at=hangarRay(e).ray.intersectPlane(plane,new THREE.Vector3()); if(at){ at.y=Math.max(.05,Math.min(h.plan.h-1,at.y-k.layout.height/2)); h.ghost.position.copy(at); h.ghost.visible=k.moved&&!k.panel; } }
  hangarAsk();
}
function hangarLetGo(){ // forget what is held; the build is as it was
  const h=hangar, k=h&&h.hold; if(!k) return; h.hold=null; h.key=null; k.targets.forEach(t=>{ if(t.el) t.el.remove(); }); hangarFreeGroup(h.ghost); h.ghost=null; $('hangarView').classList.remove('holding','sticky'); $('hangarParts').classList.remove('bin'); document.querySelectorAll('.hangar-card.on').forEach(b=>b.classList.remove('on')); if(h.renderer) h.renderer.domElement.style.cursor='';
}
function hangarCancel(){ if(!hangar||!hangar.hold) return; const back=hangar.hold.card; hangarLetGo(); hangarRefresh(); hangarSay(''); const b=back&&document.querySelector(`[data-part="${back}"]`); if(b) b.focus({preventScroll:true}); }
function hangarSparesWithout(k){ return k.spare!=null?_benchSpares.filter((_,i)=>i!==k.spare):_benchSpares.slice(); }
function hangarDone(build,spares,text,sel){ hangarLetGo(); if(benchReplace(build,spares)){ hangar.sel=sel||null; hangarRefresh(); hangarSay(text+hangarNext()); } else hangarRefresh(); }
function hangarPlace(t){ const k=hangar&&hangar.hold; if(!k) return; const b=placeSub(k.work,t,k.sub); if(!b){ hangarSay('That does not fit there.'); return; } const card=k.card, key=k.keys; hangarDone(b,hangarSparesWithout(k),`${hangarSubName(k.sub)}: attached. `,k.sub.root); if(key){ const c=document.querySelector(`[data-part="${card}"]`)||hangar.renderer.domElement; c.focus({preventScroll:true}); } }
function hangarDrop(e){
  const h=hangar, k=h&&h.hold; if(!k) return; if(e) hangarPoint(e); const name=hangarSubName(k.sub);
  if(k.near) return hangarPlace(k.near);
  if(k.panel==='hangarParts'){ if(!k.uid&&k.spare==null) return hangarCancel(); return hangarDone(k.work,hangarSparesWithout(k),`${name}: put away. `); }
  if(k.panel) return hangarCancel(); const spares=hangarSparesWithout(k); if(k.spare!=null) return hangarCancel();
  if(spares.length>=HANGAR_FLOOR_MAX){ hangarCancel(); hangarSay(`The floor is full. Put one of the ${HANGAR_FLOOR_MAX} loose assemblies away first.`); return; }
  hangarDone(k.work,spares.concat([k.sub]),`${name}: standing on the floor. `);
}
function hangarNext(){ const why=benchFlyable(buildToStageIR(benchBuild())); return why?`Not ready to fly yet: ${why}.`:''; }
/* ---- starting a hold ---- */
function hangarNewSub(id){ const d=partDef(id); return newSub(id,d.nodes.every(n=>n.at==='radial')?2:1); } // boosters come as a pair
function hangarTrack(k){ // follow the pointer over the whole window until it is let go
  const h=hangar; if(h.end) h.end(); const move=e=>{ if(hangar===h&&h.hold) hangarPoint(e); }, up=e=>{ if(hangar!==h||!h.hold) return stop(); const q=h.hold; if(!q.sticky&&!q.moved){ if(q.uid){ stop(); const u=q.uid; hangarCancel(); hangarSelect(u); return; } if(q.spare!=null){ q.sticky=true; } else q.sticky=true; $('hangarView').classList.add('sticky'); return; } if(e.target&&e.target.closest&&e.target.closest('.hangar-mark')) return; stop(); hangarDrop(e); }, off=()=>{ stop(); if(hangar===h) hangarCancel(); };
  const stop=()=>{ document.removeEventListener('pointermove',move); document.removeEventListener('pointerup',up); document.removeEventListener('pointercancel',off); h.end=null; };
  document.addEventListener('pointermove',move); document.addEventListener('pointerup',up); document.addEventListener('pointercancel',off); h.end=stop;
}
function hangarCardDown(e,id){ const h=hangar; if(!hangarBuilding()||e.button||h.hold) return; e.preventDefault(); if(!partAvailable(partDef(id))) return; if(hangarHold(hangarNewSub(id),benchBuild(),{card:id},e)){ e.currentTarget.classList.add('on'); hangarTrack(); } }
function hangarCardKey(e,id){ if(e.detail!==0||!hangarBuilding()||hangar.hold||!partAvailable(partDef(id))) return; hangarKeyHold(hangarNewSub(id),benchBuild(),{card:id}); } // Enter or Space: choose a ring with Tab
function hangarKeyHold(sub,work,from){ if(!hangarHold(sub,work,Object.assign({sticky:true,keys:true},from))) return; hangar.hold.sticky=true; $('hangarView').classList.add('sticky'); hangarTrack(); const t=hangar.hold.targets[0]; if(t&&t.el) t.el.focus({preventScroll:true}); }
function hangarGrab(e){ // pointerdown on the canvas: true when it lifts something
  const h=hangar; if(!hangarBuilding()) return false; if(outTab()) return outGrab(e); if(e.button||e.shiftKey) return false; if(h.hold) return true; const p=hangarPick(e); if(!p) return false; if(p.out){ hangarTab('out'); h.outSel=p.out; outRedraw(); return true; } const b=benchBuild();
  if(p.spare!=null){ hangarHold(_benchSpares[p.spare],b,{spare:p.spare},e); hangarTrack(); return true; }
  const took=takeSub(b,p.uid); if(!took){ hangarSelect(p.uid); return false; } // the payload stays: it is the mission's
  if(hangarHold(took.sub,took.build,{uid:p.uid},e)) hangarTrack(); return true;
}
/* ---- buttons in the panel ---- */
function hangarAct(what,uid,n){
  const h=hangar; if(!hangarBuilding()||h.hold) return; const b=benchBuild(), it=h.layout.items.find(t=>t.uid===uid), name=it?it.name:'';
  if(what==='off'){ const t=takeSub(b,uid); if(t&&_benchSpares.length<HANGAR_FLOOR_MAX) hangarDone(t.build,_benchSpares.concat([t.sub]),`${hangarSubName(t.sub)}: standing on the floor. `); else hangarSay('The floor is full. Put a loose assembly away first.'); }
  else if(what==='move'){ const t=takeSub(b,uid); if(t) hangarKeyHold(t.sub,t.build,{uid}); }
  else if(what==='one'){ const t=takeOne(b,uid)||(partBranch(b,uid).length===1?takeSub(b,uid):null); if(t) hangarDone(t.build,_benchSpares,`${name}: removed. `); }
  else if(what==='count'){ benchSetEngineCount(uid,n); hangarAfter(''); }
  else if(what==='sym'){ benchSetSymmetry(uid,n); hangarAfter(''); }
  else if(what==='fuel'){ const c=benchClone(b), p=buildPart(c,uid); p._propOverride=Math.max(.5,Math.min(1000,Math.round(n*10)/10)); if(benchReplace(c)) hangarAfter(''); }
  else if(what==='undo'){ outDrop(); benchUndo(); hangarAfter('Undone. '); } else if(what==='redo'){ outDrop(); benchRedo(); hangarAfter('Done again. '); }
  else if(what==='clear'){ benchReset(); hangarAfter('Cleared. Undo brings it back. '); }
  else if(what==='takeSpare') hangarKeyHold(_benchSpares[n],b,{spare:n}); else if(what==='binSpare') hangarDone(benchClone(b),_benchSpares.filter((_,i)=>i!==n),'Put away. ');
}
function hangarAfter(t){ hangarRefresh(); hangarSay(t+hangarNext()); }
function hangarBuildKey(e){ // true when the key was ours
  const h=hangar; if(!hangarBuilding()) return false; const k=e.key; if(outTab()&&outKey(e)) return true;
  if((e.ctrlKey||e.metaKey)&&!e.altKey){ const z=k.toLowerCase(); if(z==='z'||z==='y'){ hangarAct(z==='y'||e.shiftKey?'redo':'undo'); return true; } return false; }
  if(k==='Escape'){ if(h.hold){ if(h.end) h.end(); hangarCancel(); } else if(h.sel) hangarSelect(h.sel); else return false; return true; }
  if((k==='Delete'||k==='Backspace')&&h.sel&&!h.hold){ hangarAct('one',h.sel); return true; } return false;
}
/* ---- panels ---- */
function hangarPartCardHTML(d){ const e=d.engId&&ENGINES[d.engId], s=d.phys.propMass?`${d.phys.propMass} t`:e?`${fI(Math.round(e.thrustVac))} kN`:d.phys.dryMass?`${d.phys.dryMass} t`:''; return `<button type="button" class="hangar-card" data-part="${d.id}" title="${esc(d.blurb||'')}" onpointerdown="hangarCardDown(event,'${d.id}')" onclick="hangarCardKey(event,'${d.id}')">${partThumb(d)}${esc(d.name)}<span>${s}</span></button>`; }
function hangarPartsHTML(){
  const all=Object.values(PART_DEFS).filter(d=>!d.phys.isPayload), can=all.filter(d=>partAvailable(d)), pick=f=>can.filter(f).map(hangarPartCardHTML).join(''), eng=d=>!!d.engId, locked=all.length-can.length;
  const sec=(t,f)=>{ const x=pick(f); return x?`<div data-partgroup><h3>${t}</h3>${x}</div>`:''; };
  if(outTab()) return outPartsHTML();
  return hangarTabsHTML()+`<div class="hangar-row"><button class="btn ghost" type="button" onclick="hangarAct('undo')" ${_benchUndo.length?'':'disabled'}>Undo</button><button class="btn ghost" type="button" onclick="hangarAct('redo')" ${_benchRedo.length?'':'disabled'}>Redo</button><button class="btn ghost" type="button" onclick="hangarAct('clear')">Clear</button></div>`+PART_INFO_HINT+hangarAutoHTML()+tankMatHTML()
    +partFindHTML('hangarParts')+partNoneHTML()+sec('Tanks',d=>!eng(d)&&d.phys.propMass)+sec('Engines',d=>eng(d)&&!d.phys.propMass)+sec('Solid rockets',d=>eng(d)&&d.phys.propMass)+sec('Joints and nose',d=>!eng(d)&&!d.phys.propMass)+(locked?`<p class="dim">${locked} more part${locked===1?'':'s'} to unlock in Research.</p>`:'');
}
function hangarFiguresHTML(candidate){
  const b=candidate||benchBuild(), ir=buildToStageIR(b), why=benchFlyable(ir), m=curMission();
  if(why) return `<div class="flag warn">Not ready to fly: ${esc(why)}.</div><p class="dim">Your last working rocket is kept until this one can fly.</p>`;
  const read=()=>{ const v=computeVehicle(); return {v,l:benchLimit(m,v,m&&m.profile?simulateMission(m):null)}; }, now=read(), then=candidate?whatIf({stages:ir.stages.map(s=>Object.assign({},s)),boosters:ir.boosters||{eng:null,count:0,prop:0},build:candidate},read):now;
  const row=(k,f)=>{ const a=f(now), c=f(then); return `<div class="metric"><div class="k">${k}</div><div class="v">${c}</div>${candidate&&a!==c?`<div class="dim">now ${a}</div>`:''}</div>`; };
  return benchLimitHTML(then.l)+(candidate||outTab()?'':outWarnHTML(m))+`<div class="metrics">${row('Δv',x=>fI(x.v.totalDv)+' m/s')}${row('Liftoff',x=>x.v.liftoff.toFixed(1)+' t')}${row('Thrust to weight',x=>x.v.twr.toFixed(2))}${row('Build cost',x=>fM(x.v.buildCost))}</div>`;
}
function hangarFigures(candidate){ const el=$('hangarFigures'); if(el) el.innerHTML=hangarFiguresHTML(candidate); }
function hangarSelHTML(b){
  const h=hangar, t=h.sel&&h.layout.items.find(i=>i.uid===h.sel); if(!t) return ''; if(t.uid===b.root) return `<h3>${esc(t.name)}</h3><p class="dim">This comes with the mission, so it stays.</p>`;
  const n=partBranch(b,t.uid).length, B=(txt,act,off)=>`<button class="btn ghost" type="button" onclick="${act}" ${off?'disabled':''}>${txt}</button>`, step=(label,act,v,max)=>`<div class="hangar-row"><span>${label}</span>${B('−',`hangarAct('${act}','${t.uid}',${v-1})`,v<=1)}<b>${v}</b>${B('+',`hangarAct('${act}','${t.uid}',${v+1})`,v>=max)}</div>`, one=n===1||!!takeOne(b,t.uid);
  return `<h3>${esc(t.name)}</h3>`+(t.kind==='engine'?step('Engines','count',t.count,BENCH_MAX_ENGINES):'')+(t.kind==='booster'?step('How many','sym',t.n,SYMMETRY_MAX):'')
    +(t.kind==='tank'||t.kind==='solid'||t.kind==='booster'?`<label class="hangar-row"><span>Propellant</span><b id="hangarFuel">${t.prop} t</b><input type="range" style="width:100%" min="0" max="1000" step="1" value="${Math.round(1000*Math.log(t.prop/.5)/Math.log(2000))}" oninput="$('hangarFuel').textContent=hangarFuelOf(this.value)+' t'" onchange="hangarAct('fuel','${t.uid}',hangarFuelOf(this.value))"></label>`:'')+hangarStageHTML(b,t)
    +`<div class="hangar-row">${B(n>1?`Move with ${n-1} below`:'Move',`hangarAct('move','${t.uid}')`)}${B('Set on the floor',`hangarAct('off','${t.uid}')`)}${one?B('Remove',`hangarAct('one','${t.uid}')`):''}</div>`;
}
function hangarFuelOf(x){ const v=.5*Math.pow(2000,x/1000); return v<20?Math.round(v*10)/10:Math.round(v); } // finer steps for small tanks
function hangarInfoHTML(){ // full screen shows everything; in the page the bench's own cards carry the figures and the stack
  if(outTab()) return outInfoHTML();
  const h=hangar, b=benchBuild(), list=h.layout.items.slice().sort((x,y)=>(y.y+y.h)-(x.y+x.h)); return (h.full||h.hold?`<div id="hangarFigures">${hangarFiguresHTML()}</div>`:'')+(h.sel&&!h.hold?`<div>${hangarSelHTML(b)}</div>`:'')
    +(h.full?`<div><h3>Your rocket, top to bottom</h3>${list.map(t=>`<button type="button" class="hangar-card${t.uid===h.sel?' on':''}" aria-pressed="${t.uid===h.sel}" data-stack="${t.uid}" onclick="hangarSelect('${t.uid}')">${esc(t.name)}<span>${t.kind==='tank'?t.prop+' t':t.count>1?'×'+t.count:t.n>1?'×'+t.n:''}</span></button>`).join('')}</div>`:'')
    +(_benchSpares.length&&!h.hold?`<div><h3>On the floor</h3>${_benchSpares.map((s,i)=>`<div class="hangar-row"><span>${esc(hangarSubName(s))}</span><button class="btn ghost" type="button" onclick="hangarAct('takeSpare','',${i})">Pick up</button><button class="btn ghost" type="button" onclick="hangarAct('binSpare','',${i})">Put away</button></div>`).join('')}</div>`:'');
}
// Panels are rewritten only when their content changes, so a running clock never disturbs a slider or a press.
function hangarFill(el,html){ if(el._html===html||(el.contains(document.activeElement)&&document.activeElement.type==='range'&&document.activeElement.matches(':active'))) return; const y=el.scrollTop; el._html=html; el.innerHTML=html; el.scrollTop=y; }
function hangarInfoDraw(){ const el=$('hangarInfo'); if(!el||!hangarBuilding()) return; el._html=null; hangarFill(el,hangarInfoHTML()); el.hidden=!el.innerHTML; }
function hangarPanels(){
  if(!hangarBuilding()) return; const a=document.activeElement, key=a&&a.dataset&&(a.dataset.part?`[data-part="${a.dataset.part}"]`:a.dataset.stack?`[data-stack="${a.dataset.stack}"]`:null), P=$('hangarParts'), I=$('hangarInfo'); if(!P||!I) return;
  hangarFill(P,hangarPartsHTML()); if(!outTab()) partFindApply('hangarParts'); const html=hangarInfoHTML(); hangarFill(I,html); I.hidden=!html; hangarCardsShow(); const f=key&&document.activeElement===document.body&&document.querySelector('#hangarView '+key); if(f) f.focus({preventScroll:true});
}
