/* ---------- OV-C6.2: the Cape shows what the company really has and is really doing ----------
   What stands on the pad, what is being put together, which pads are being repaired and how far the site has grown, read
   from the save in one place and shown by the 3D site, the 2D fallback and the labels alike. Nothing here changes the game. */

/* --- the facts --- */
/* The rocket as it was ordered: its own stages, paint and fairing, not the design now on the bench. Null if it has none. */
function capeVehicleOf(rec){
  const s=rec&&rec.spec; if(!s||!Array.isArray(s.stages)||!s.stages.length||rec.kind==='station-module') return null;
  const m=rec.missionId&&missionById(rec.missionId)||null, b=s.boosters, t=!!(m&&m.profile&&(m.modules||[]).includes('transfer')&&s.transfer), crewed=!!(m&&m.crew>0), eng=b&&ENGINES[b.eng];
  return {stages:s.stages.map(q=>({prop:q.prop,count:q.count,dia:q.dia,eng:q.eng})),boosters:b&&b.count>0&&eng?{count:b.count,prop:b.prop,eng:b.eng,solid:!!eng.solid}:null,
    transferProp:t?s.transfer.prop:0,transferEng:t?s.transfer.eng:'',crewed,fairing:crewed?null:((s.parts&&s.parts.fairing)||'standard'),cover:coverOfOrder(s,m),livery:Object.assign(defaultLivery(),plainRecord(s.livery),s.parts&&s.parts.tank&&s.parts.tank!=='standard'?{tank:s.parts.tank}:null),outside:s.outside||null,craft:s.craft&&s.craft.design||modCargo(m),...vehicleExtras(m,s)};
}
/* The finished rocket for the chosen job, or else the one that has waited longest. */
function capeReadyRocket(){ const l=hangarList().filter(r=>capeVehicleOf(r)); return l.find(r=>r.missionId&&r.missionId===state.activeMission)||l[0]||null; }
/* The rocket nearest to being finished, among those that have a bay. */
function capeBuilding(){ return buildQueueList().filter(o=>orderWorking(o)&&capeVehicleOf(o)).sort((a,b)=>a.monthsLeft-b.monthsLeft)[0]||null; }
function capeBuildShare(o){ return Math.max(0,Math.min(1,1-(o.monthsLeft||0)/Math.max(1e-6,o.monthsTotal||o.monthsLeft||1))); }
/* Stages stacked so far. The nose goes on with the last one. */
function capeStacked(o,stages){ return Math.min(stages,1+Math.floor(capeBuildShare(o)*stages)); }
/* onPad: standing on the main pad. atDoor: on the crawler outside the assembly building, either complete and waiting for the
   pad to be repaired, or part-built. */
function capeScene(){
  const ready=capeReadyRocket(), down=[]; for(let i=1;i<=prodLevel('pads');i++) if(isPadDamaged(i)) down.push(i);
  const onPad=ready&&!down.includes(1)?ready:null, waiting=ready&&!onPad?ready:null, building=waiting?null:capeBuilding();
  return {onPad,waiting,building,atDoor:waiting||building,down};
}
/* Changes when something has been built or closed, so the 3D site knows to redraw its ground and buildings. */
function capeGrowthKey(){ const s=siteScale(); return JSON.stringify([s.pads,s.vab,s.foundry,prodLevel('qa'),s.leoOps,s.lunarOps,s.marsOps,threeOK()&&capeKitReady()]); }
/* One hall for each level above the first. `gx,gy` place it in the 2D view, `x,z` on the 3D site. */
const CAPE_HALLS={foundry:[[5.5,1.5,30,270],[5.95,1.5,112,270],[5.5,2.15,30,385],[5.95,2.15,112,385]],qa:[[4.8,1.75,-100,292],[4.3,1.6,-185,292],[4.75,2.2,-100,400],[4.3,2.2,-185,400]]};
function capeHalls(){
  const out=[]; for(const kind in CAPE_HALLS) CAPE_HALLS[kind].slice(0,Math.max(0,prodLevel(kind)-1)).forEach((p,i)=>out.push({key:`${kind}_hall_${i+2}`,type:'hall',kind,gx:p[0],gy:p[1],position:{x:p[2],y:0,z:p[3]},footprint:{x:64,z:64},height:kind==='foundry'?24:18})); return out;
}
/* The words beside the pad and the assembly building. */
function capePadStatus(m){
  const c=capeScene(), left=(padDamageMap()[1]||0)-absMonth(), job=r=>{ const q=r.missionId&&missionById(r.missionId); return q?` for ${q.name}`:', no job yet'; };
  if(c.down.includes(1)) return `in repair, ${plural(Math.max(1,left),'month')} left${c.waiting?` · ${orderSerial(c.waiting)} is waiting`:''}`;
  if(c.onPad) return `${orderSerial(c.onPad)} ready${job(c.onPad)}`;
  if(c.building) return `empty · ${orderSerial(c.building)} ready in ${fmtTimeLeft(orderDaysLeft(c.building)/DAYS_PER_MONTH)}`;
  return m?`empty · ${m.name} needs ${fmtTimeLeft(buildMonths(m)+1+TEST_LEVELS[state.testLevel].months)}`:'empty';
}
function capeBaysStatus(){ const n=buildQueueList().filter(orderWorking).length, k=buildSlots(); return `Bays L${prodLevel('bays')} · ${n?`${n} of ${k} working`:'none working'}`; }

/* --- the paint the bench, the pad and the flight share --- */
/* Bare-metal tanks keep their own colour; the rest wear the company's. Same choices as the 3D hull textures. */
function hullBodyColor(eng,liv){ const s=cape3dHullStyle(eng); return s==='steel'?'#c9d2d7':s==='titan'?'#c3c9bf':liv.body; }
/* Markings as [left, top, width, height, colour], each a share of the tank's visible side. */
const HULL_MARKS={v2:[[0,0,.5,.33],[.5,.33,.5,.33],[0,.66,.5,.34]].map(q=>[...q,'rgba(20,24,28,.86)']),saturn:[[0,.28,1,.035,'#14181c'],[.12,.6,.22,.4,'#14181c'],[.66,.6,.22,.4,'#14181c'],[.4,.07,.2,.21,'#14181c']],
  cryo:[[0,.26,1,.26,'rgba(196,224,242,.4)'],[0,.9,1,.03,'#14181c']],steel:[[0,.8,1,.2,'rgba(90,70,60,.22)']],titan:[[0,.44,1,.12,'rgba(60,70,58,.55)'],[0,.02,1,.03,'#14181c']],solid:[[0,.04,1,.035,'#14181c'],[0,.25,1,.012,'#14181c'],[0,.5,1,.012,'#14181c'],[0,.75,1,.012,'#14181c']],white:[]};
function hullMarks(eng){ return HULL_MARKS[cape3dHullStyle(eng)]||[]; }

/* --- the 3D site --- */
/* A plain hall in the campus style. The foundry's have stacks and roof vents; inspection halls have a glass front. */
function capeHallGroup(g,d,materials){
  const M=materials.detail, b=cape3dBatch(), w=d.footprint.x, z=d.footprint.z, h=d.height, foundry=d.kind==='foundry';
  b.box(w*1.2,1.2,z*1.2,M.plinth,0,0,0); b.box(w,h,z,foundry?M.trim:M.white,0,h/2,0); b.box(w+.8,3,z+.8,foundry?M.red:M.blue,0,h-4,0); b.box(w+1.6,1.2,z+1.6,M.trim,0,h+.6,0);
  for(let i=0;i<=8;i++) for(const q of [-1,1]) b.box(.7,h-1,.5,M.trim,-w/2+i*w/8,h/2,q*(z/2+.2));
  if(foundry){ b.box(16,15,.8,M.door,0,7.5,z/2+.5); for(const x of [-w*.3,0,w*.3]) b.box(w*.13,4,z*.8,M.hvac,x,h+3,0); for(const x of [-1,1]) b.cyl(2.2,22,M.steel,x*w*.36,h+11,-z*.36,12); }
  else { for(let i=0;i<5;i++) b.box(9,9,.8,materials.glass,-w*.36+i*w*.18,7.5,z/2+.5); b.box(14,5,10,M.hvac,-w*.2,h+3,-z*.2); b.box(w*.3,.8,z*.5,M.skylight,w*.2,h+1.5,0); }
  b.flush(g); return g;
}
/* A damaged pad: burnt concrete, scaffolding and a crane until the repair is finished. */
function capeRepairGroup(d,materials){
  const g=new THREE.Group(), M=materials.detail, b=cape3dBatch(), y=CAPE3D_PAD_DECK_Y, x=-d.footprint.x*.18, amber=(materials.kit&&materials.kit.yellow)||M.red; g.name='cape3d_repair_'+d.key; g.position.set(d.position.x,0,d.position.z);
  b.cyl(21,.3,M.scorch,x,y+.2,0,28); for(let k=0;k<11;k++){ const q=k*2.4, r=17+(k*7%5)*2.4; b.cyl(3+k%4*1.6,.28,M.scorch,x+Math.cos(q)*r,y+.2,Math.sin(q)*r,12); }
  for(const sx of [-9,9]) for(const sz of [-9,9]) b.box(.8,34,.8,M.steel,x+sx,y+17,sz);
  for(let k=1;k<=5;k++){ for(const q of [-9,9]){ b.box(19,.7,.7,M.steel,x,y+k*6.6,q); b.box(.7,.7,19,M.steel,x+q,y+k*6.6,0); } b.box(19,.3,5,amber,x,y+k*6.6,9); }
  const cx=x-24, cz=-34, mast=62; b.box(10,2,10,M.plinth,cx,y+1,cz); for(const q of [-1.2,1.2]) for(const p of [-1.2,1.2]) b.box(.5,mast,.5,amber,cx+q,y+mast/2,cz+p); for(let k=1;k<15;k++){ b.box(2.8,.35,2.8,amber,cx,y+k*4.2,cz); }
  b.box(52,.5,.5,amber,cx+15,y+mast+2,cz-1); b.box(52,.5,.5,amber,cx+15,y+mast+2,cz+1); b.box(52,.4,.4,amber,cx+15,y+mast+4,cz); for(let k=0;k<14;k++) b.box(.4,2.2,2.4,amber,cx-10+k*3.9,y+mast+3,cz); b.box(6,4,4,M.trim,cx-9,y+mast,cz); b.box(.25,24,.25,M.fence,cx+30,y+mast-10,cz); b.box(4,3,4,M.trim,cx+30,y+mast-23,cz);
  for(let i=0;i<9;i++) b.box(5,2,.8,i%2?M.white:M.red,x-28+i*7,y+1.2,40); b.flush(g); return g;
}
/* Everything on the site that comes and goes without changing the ground: repairs, and the rocket outside the assembly building. */
function cape3dSyncLife(root){
  const u=root.userData, c=capeScene(), life=u.life; if(!life) return;
  const down=c.down.join(); if(u.lifeDown!==down){ u.lifeDown=down; if(u.repairs) cape3dDropShapes(u.repairs); u.repairs=new THREE.Group(); life.add(u.repairs); const pads=[u.launchPad,...cape3dGrowthDescriptors().filter(d=>d.type==='pad')]; c.down.forEach(i=>{ if(pads[i-1]) u.repairs.add(capeRepairGroup(pads[i-1],u.site.materials)); }); }
  const v=capeVehicleOf(c.atDoor), n=v?v.stages.length+(v.transferProp>0?1:0):0, up=v?(c.waiting?n:capeStacked(c.building,n)):0, key=v?cape3dVehicleVisualKey(v)+up:'';
  if(u.lifeDoor===key) return; u.lifeDoor=key; if(u.doorRocket) cape3dDisposeObject3D(u.doorRocket); u.doorRocket=null; if(!v) return;
  const r=cape3dVehicleMesh(v), at=cape3dCrawlerSpot(); r.name='cape3d_door_vehicle'; r.userData.stageGroups.forEach((s,i)=>{ s.group.visible=i<up; }); if(r.userData.boosterGroup) r.userData.boosterGroup.visible=up===n;
  r.position.set(at.x,9.4-(r.userData.nozzleY||0),at.z); life.add(r); u.doorRocket=r;
}
function cape3dCrawlerSpot(){ const r=cape3dRoadPlan().find(x=>x[3]==='crawler'), dx=r[1].x-r[0].x, dz=r[1].z-r[0].z, t=Math.min(.6,134/Math.hypot(dx,dz)); return {x:r[0].x+dx*t,z:r[0].z+dz*t}; }
/* Frees shapes only: these materials belong to the whole site. */
function cape3dDropShapes(o){ o.traverse(n=>{ if(n.geometry) n.geometry.dispose(); }); if(o.parent) o.parent.remove(o); }
/* Something was built: grade the ground and set out the buildings again, keeping the rocket, sky, lights and flight scenes. */
function cape3dRegrow(root){
  const u=root.userData, s=u.site; if(!s) return false; const mats=l=>{ const out=new Set(); l.forEach(o=>o.traverse(n=>(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m&&out.add(m)))); return out; };
  const old=u.siteObjects.filter(o=>o!==s.roads&&o!==u.life), steam=root.getObjectByName('cape3d_steam'); if(steam) old.push(steam); const was=mats(old);
  old.forEach(o=>root.remove(o)); s.materials.facades.length=0; cape3dSetOut(root,s); const fresh=mats(u.siteObjects.filter(o=>o!==u.life));
  if(u.siteEnv) fresh.forEach(m=>{ if(m.isMeshStandardMaterial&&!m.envMap&&m!==u.terrainMaterial){ m.envMap=u.siteEnv; m.envMapIntensity=u.envLevel==null?.8:u.envLevel; m.needsUpdate=true; u.envMaterials.push(m); } });
  /* the old materials go only after the new ones are in use, so no shader has to be built again */
  const keep=new Set([...mats([root]),...Object.values(s.materials.kit||{}),...Object.values(s.materials.detail),...Object.values(s.materials)]); u.retired=[...was].filter(m=>!keep.has(m)); if(u.envMaterials) u.envMaterials=u.envMaterials.filter(m=>!u.retired.includes(m));
  old.forEach(o=>o.traverse(n=>{ if(n.geometry) n.geometry.dispose(); })); u.lifeDown=null; return true;
}
/* Brings the 3D site up to date with the company. Never during a flight, which shows its own rocket. */
function cape3dRefresh(){
  const c=cape3d, root=c&&c.root; if(!root||root.userData.launchActive||root.userData.orbitActive||root.userData.reentryActive) return false;
  const u=root.userData, key=capeGrowthKey(); let changed=false;
  if(u.site&&u.growthKey!==key){ cape3dRegrow(root); u.growthKey=key; changed=true; } syncCape3DFromState();
  const before=u.launchRocket, pad=capeScene().onPad, v=capeVehicleOf(pad); if(v) cape3dInstallFlightVehicle(v); if(changed) capeKitFitPad(root,u.launchRocket.userData.vehicleSpec);
  if(u.launchRocket) u.launchRocket.visible=!!v; const door=u.lifeDoor; cape3dSyncLife(root); changed=changed||before!==u.launchRocket||door!==u.lifeDoor;
  if(changed) cape3dWarmVehicle(c); if(u.retired){ u.retired.forEach(m=>m.dispose()); u.retired=null; } return changed;
}

/* --- looking at the pad up close --- */
function cape3dPadCam(){
  const u=cape3d.root.userData, r=u.launchRocket, h=Math.max(24,r&&r.visible?(r.userData.totalHeight||40):60), b=u.launchBase;
  return {az:2.3,el:.1,dist:Math.max(150,h*2.6),target:{x:b.x,y:CAPE3D_PAD_DECK_Y+h*.5,z:b.z},view:'pad'};
}
function capeLook(){
  if(!cape3d||!cape3d.root||cape3d.root.userData.launchActive) return false; const to=cape3d.cam.view==='pad'?cape3dDefaultCam():cape3dPadCam();
  cape3d.camMove=reducedMotion()?null:{from:cape3d.cam,to,at:Date.now()}; if(!cape3d.camMove) cape3d.cam=to; else cape3d.cam=Object.assign({},cape3d.cam,{view:to.view}); cape3dApplyCamera(); capeLookLabel(); return true;
}
/* The page frame may have been built by the 2D view before 3D had loaded, so the button is added here. */
function capeLookButton(){ if($('ccLook')) return; const h=$('ccCenter'), pop=h&&h.querySelector&&h.querySelector('.cc-hero-head button'); if(!pop||!pop.insertAdjacentHTML) return; pop.insertAdjacentHTML('beforebegin','<button class="btn ghost" id="ccLook" onclick="capeLook()" style="font-size:12px;padding:3px 9px;margin-right:6px">See the pad</button>'); }
function capeLookLabel(){ const e=$('ccLook'); if(!e||!cape3d) return; const t=cape3d.cam.view==='pad'?'Whole site':'See the pad'; if(e.textContent!==t) e.textContent=t; }
function capeLookTick(){
  const c=cape3d, m=c&&c.camMove; if(m){ if(c.drag||c.root.userData.launchActive){ c.camMove=null; return; }
    const k=Math.min(1,(Date.now()-m.at)/900), e=k*k*(3-2*k), mix=(a,b)=>a+(b-a)*e, A=m.from, B=m.to; c.cam={az:mix(A.az,B.az),el:mix(A.el,B.el),dist:mix(A.dist,B.dist),target:{x:mix(A.target.x,B.target.x),y:mix(A.target.y,B.target.y),z:mix(A.target.z,B.target.z)},view:B.view}; cape3dApplyCamera(); if(k>=1) c.camMove=null; }
  capeLookLabel();
}

/* --- the 2D view --- */
let _capeLeaving=null; /* the rocket last seen on the pad, still drawn while it lifts off */
function capeRocket2D(ctx,v,x,y,maxH,maxW,up){
  let shape; try{ shape=buildVehicleShape(v); }catch(e){ return; } if(!shape.segs.length) return; const n=up==null?shape.segs.length:up, segs=shape.segs.slice(0,n); if(n===shape.segs.length) segs.boosters=shape.segs.boosters;
  let k=.4; if(shape.totalH*k>maxH) k=maxH/shape.totalH; if(shape.maxW*k>maxW) k=maxW/shape.maxW; if(shape.totalH*k<11) k=11/shape.totalH; /* one physical scale, so a first rocket looks small */
  ctx.save(); ctx.translate(x,y); drawVehicle(ctx,segs,n===shape.segs.length?shape.nose:'none',k,0,0,false,v.livery); ctx.restore();
}
function capePadRocket2D(ctx,x,y,maxH,maxW){ const c=capeScene(); if(c.onPad) _capeLeaving=capeVehicleOf(c.onPad); const v=c.onPad?_capeLeaving:_liftoff?_capeLeaving:null; if(v) capeRocket2D(ctx,v,x,y,maxH,maxW); }
function capeRepair2D(ctx,x,y,t){ ctx.fillStyle='rgba(18,14,12,.6)'; ctx.beginPath(); ctx.ellipse(x,y+3,26,11,0,0,7); ctx.fill(); isoScaffold(ctx,x-8,y+3,44); isoScaffold(ctx,x+6,y+6,30); ctx.fillStyle=Math.sin(t*3)>0?'#f5b942':'#7a5a20'; ctx.beginPath(); ctx.arc(x-8,y-43,2.4,0,7); ctx.fill(); }
/* Halls, pads in repair and the rocket outside the assembly building, for the 2D view's depth sort. */
function capeLifeItems2D(ctx,t){
  const c=capeScene(), items=[], pad=ISO_BUILDINGS.find(b=>b.key==='pad'), mfg=ISO_BUILDINGS.find(b=>b.key==='mfg');
  capeHalls().forEach(h=>{ const x=isoX(h.gx,h.gy), y=isoY(h.gx,h.gy); items.push({d:h.gx+h.gy,draw:()=>{ const box=isoBox(ctx,x,y,.36,.36,h.height,h.kind==='foundry'?'#6a4a3a':'#3d6680'), top=box.up([x,y]); if(h.kind==='foundry'){ ctx.fillStyle='#363c42'; ctx.fillRect(top[0]-6,top[1]-15,4,15); ctx.fillRect(top[0]+3,top[1]-13,4,13); } else isoWindows(ctx,box.Cl,box.Cf,h.height,1,3,'140,205,240'); }}); });
  c.down.forEach(i=>{ const gy=pad.gy+(i===1?0:[-2,-1,1,2][i-2]), x=isoX(pad.gx,gy), y=isoY(pad.gx,gy); items.push({d:pad.gx+gy+.01,draw:()=>capeRepair2D(ctx,i===1?x-ISO_TW*.17:x,y,t)}); });
  const v=capeVehicleOf(c.atDoor), n=v?v.stages.length+(v.transferProp>0?1:0):0, gx=mfg.gx+1.15, gy=mfg.gy+.75, x=isoX(gx,gy), y=isoY(gx,gy); /* the crawler, with or without a rocket on it */
  items.push({d:gx+gy,draw:()=>{ isoBox(ctx,x,y,.42,.34,8,'#8a6a3a'); if(v) capeRocket2D(ctx,v,x,y-8,120,34,c.waiting?null:capeStacked(c.building,n)); }});
  return items;
}
