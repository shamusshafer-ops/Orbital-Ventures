/* The rocket outside the hangar: on the pad, by the assembly building, in the launch film and in orbit. It is the hangar's own drawing (hangar-parts.js), part by
   part and at the same sizes, only sorted into what comes apart in flight: stages, strap-ons, drop tanks and the two halves of the cover.
   RULE: nothing about how a rocket looks is decided here. Draw it in hangar-parts.js, and it is the same everywhere. */
const VEHICLE_SCALE=3; /* units of the launch site to a metre of rocket: rockets have always stood larger than life there, or they would be lost beside the buildings */
/* --- which parts, and how they are put together --- */
const buildPlain=b=>{ const at=new Map(b.parts.map((p,i)=>[p.uid,'k'+i])); return {parts:b.parts.map(p=>{ const q={uid:at.get(p.uid),defId:p.defId,sym:p.sym||1}; for(const k of ['_engOverride','_propOverride','_countOverride','_diaOverride']) if(p[k]!=null) q[k]=p[k]; return q; }),links:b.links.map(l=>({parent:at.get(l.parent),parentNode:l.parentNode,child:at.get(l.child),childNode:l.childNode})),root:at.get(b.root)}; };
/* What an order keeps of the bench's parts: null when they are only what the stages say, as they are for most rockets. */
function buildKept(){
  try{ const b=state.build; if(!b||!b.parts||!b.parts.length||buildDesignSig(b)!==benchDesignSig()) return null; const live=buildPlain(b), std=stateDesignToBuild(state), bare=x=>JSON.stringify(Object.assign({},x,{parts:x.parts.map(p=>p.uid===x.root&&/^(capsule_mk1|probe_core)$/.test(p.defId)?Object.assign({},p,{defId:''}):p)})); return std&&bare(buildPlain(std))===bare(live)?null:live; }catch(e){ return null; }
}
/* The parts of a rocket described by its stages, and by `build` if it was put together in a way of its own. */
function vehicleBuild(v){
  const own=v.build&&buildDesignSig(v.build)===designSig(v.stages,v.boosters||{count:0}), b=own?benchClone(v.build):stateDesignToBuild({stages:v.stages,boosters:v.boosters}); if(b) benchSyncPayloadRoot(b,!!v.crewed); return b;
}
/* Only the top stage and what it carries. */
function buildTop(b){
  if(!b) return null; b=benchClone(b); const ring=stackSpine(b).find((p,i,l)=>partDef(p.defId).phys.isDecoupler&&l.slice(0,i).some(q=>q._propOverride||partDef(q.defId).phys.propMass)); if(ring) detachPart(b,ring.uid);
  const kept=new Set([b.root]); for(let n=-1;n!==kept.size;){ n=kept.size; b.links.forEach(l=>{ if(kept.has(l.parent)) kept.add(l.child); }); } b.parts=b.parts.filter(p=>kept.has(p.uid)); b.links=b.links.filter(l=>kept.has(l.parent)&&kept.has(l.child)); return b;
}
/* What the job adds to a flown rocket's description. s: the order, or nothing for the design on the bench. */
function vehicleExtras(m,s){
  const o=s||{build:buildKept(),lander:state.lander,robot:state.robot,parts:curParts()}, f=asFlown(m), L=f&&landerFlown(f)&&releaseUsed(f), crew=!!(f&&f.crew>0); let adapter=null;
  if(L&&crew&&releaseKitArt()&&landerKitArt()&&coverKitArt()){ const d=landerOf(f,o.lander||null)||null; adapter={design:d?landerCopy(d):null,z:landerSizes(d,false)}; }
  return {build:o.build||null,kit:s?s.recovery&&s.stages&&s.stages.length>1?(s.landBy||{by:'legs'}).by:null:backKitOf(),robot:robotRides(m,s),adapter,tower:crew&&towerFitted()};
}
/* --- the drawing --- */
function vehicleLayout(v){
  const b=vehicleBuild(v); if(!b) return null; const l=hangarLayout(b,{transferProp:v.transferProp,transferEng:v.transferEng,crewed:v.crewed,fairing:!v.crewed&&v.fairing!=='none',cover:v.cover,adapter:v.adapter,tower:v.tower}); l.hulls=outHulls(l); return l;
}
/* What rides on top when it is not a craft of your own: a foil-wrapped satellite, r across at the foot. */
function vehiclePayload(v,r,room,P){
  const G=new THREE.Group(); G.name='cape3d_payload'; const own=v.craft?craftOnRocket(v.craft,v.craftOpen,r*.81,room*.62,1):v.robot&&releaseKitArt()&&landerKitArt()&&coverKitArt()?landerRide(v.robot.design,v.robot.rel,relLiv(P.liv)):null; if(own){ G.add(own); return G; }
  const q=r*.56, h=Math.min(room*.5,q*2.4), b=cape3dBatch(); b.cyl(q,h*.18,P.dark,0,h*.09,0,20,q*.8); b.cyl(q,h*.62,P.gold,0,h*.49,0,12); for(const a of [0,Math.PI]) b.box(q*.06,h*.55,q*1.1,P.panel||(P.panel=new THREE.MeshStandardMaterial({color:0x1d2c52,metalness:.4,roughness:.35})),Math.cos(a)*q*1.05,h*.5,0); const d=new THREE.SphereGeometry(q*.55,14,8,0,Math.PI*2,0,Math.PI*.35); d.rotateX(Math.PI); b.add(d,P.detail,0,h*.82+q*.4,0); b.flush(G); return G;
}
/* Everything the flight needs to know stays in the units of the launch site: baseY is the foot of a stage's engines, and the flame starts at nozzleY below it. */
function cape3dVehicleMesh(source){
  const U=VEHICLE_SCALE, g=new THREE.Group(); g.name='cape3d_active_vehicle'; const asked=cape3dFlightVehicleSpec(source), v=asked.stages.length?asked:cape3dCurrentVehicleSpec(), u=g.userData, layout=vehicleLayout(v)||vehicleLayout(Object.assign({},v,{stages:[{prop:2,count:1,dia:1,eng:'a4'}],boosters:null,build:null}));
  const P=hangarRocketPaint(v.livery), stages=[], hot=[], n=v.stages.length, col=layout.items.filter(t=>t.kind!=='booster').reverse(), payload=t=>/^(core|capsule|nose)$/.test(t.kind);
  const part=()=>{ const o=new THREE.Group(); o.scale.setScalar(U); return o; }, stage=(kind,engine)=>{ const s={index:stages.length,group:new THREE.Group(),baseY:Infinity,topY:0,radius:2.4,engines:1,kind,engine:engine||''}; s.group.name='cape3d_stage_'+s.index; s.at=part(); s.group.add(s.at); g.add(s.group); stages.push(s); return s; };
  for(let i=0;i<n;i++){ const s=stage('stage',v.stages[i].eng), bell=P.bell.clone(); s.engines=Math.max(1,v.stages[i].count||1); bell.emissive=new THREE.Color(0xff5a1e); bell.emissiveIntensity=0; bell.userData.heat=0; hot[i]=bell; s.paint=Object.assign({},P,{bell}); }
  let k=0, cut=false, fair=null, tower=null; const top=v.transferProp>0?stage('transfer',v.transferEng):stages[n-1];
  const draw=(t,s)=>{ if(t.tower){ t=Object.assign({},t,{apart:true}); const b=cape3dBatch(), o=part(), h=t.cr*TOWER_H; o.name='cape3d_escape_tower'; o.userData.info='ship:tower'; HANGAR_PART_DRAW.tower(b,P,t,0); b.flush(o); o.position.y=(t.y+t.h-h)*U; s.group.add(o); tower={group:o,height:h*U,radius:t.cr*U,gone:false}; } /* it leaves by itself */
    const b=cape3dBatch(), p=new THREE.Group(); HANGAR_PART_DRAW[t.kind](b,s.paint||P,t); b.flush(p); p.position.y=t.y; p.userData.uid=t.uid; p.userData.kind=t.kind; p.userData.info=rocketInfoKey(t); s.at.add(p); if(t.adapter) p.add(adapterMesh(t.adapter.a,t.adapter.design,P.liv).G); if(t.fins&&!v.outside) hangarTailFins(p,t,layout,P); };
  for(const t of col){
    if(payload(t)){ draw(t,top); if(top.kind==='transfer'&&t.transfer){ top.baseY=Math.min(top.baseY,t.y*U); top.topY=Math.max(top.topY,(t.y+t.join+t.transfer.L)*U); top.radius=Math.max(2.4,t.transfer.D/2*U); }
      if(t.kind==='core'&&(t.fairing?coverKitArt():!(layout.items.some(q=>q.kind==='nose')))){ const c=t.cover||coverOwnShape(t.r1), M=t.fairing?coverMesh(c,t.r1,P.liv):null, y=M?t.y+t.h-M.up-c.l-c.n:t.y+t.h, room=c.l+c.n, load=vehiclePayload(v,t.r1,room,P); load.position.y=y+(M?M.up:0)+.05; top.at.add(load);
        if(M){ M.tail.position.y=y; top.at.add(M.tail); const G=new THREE.Group(), halves=M.halves.map((h,i)=>{ const o=new THREE.Group(); o.name='cape3d_fairing_half_'+i; o.userData.info='ship:cover'; h.scale.setScalar(U); o.add(h); G.add(o); return o; }); G.name='cape3d_fairing'; G.position.y=y*U; top.group.add(G); fair={type:v.fairing||'standard',group:G,halves,height:(M.up+room)*U,radius:c.r*U,gone:false,debris:[]}; } }
      continue; }
    if(cut){ k=Math.min(k+1,n-1); cut=false; } const s=stages[k]; draw(t,s); if(t.kind==='ring'){ cut=true; continue; } /* the ring stays with the stage it was fixed to */
    if(t.bell&&(t.kind==='engine'||t.kind==='solid')&&!(s.jets&&s.jets.y<=t.y)) s.jets=Object.assign({y:t.y},hangarJets(t,U)); /* where its flames start: plume.js */
    s.baseY=Math.min(s.baseY,t.y*U); s.topY=Math.max(s.topY,(t.y+t.h)*U); s.radius=Math.max(s.radius,Math.max(t.r0,t.r1)*U);
  }
  stages.forEach((s,i)=>{ if(!Number.isFinite(s.baseY)) s.baseY=s.topY=i?stages[i-1].topY:0; delete s.paint; });
  let boosterGroup=null; if(v.boosters){ boosterGroup=new THREE.Group(); boosterGroup.name='cape3d_boosters'; for(const t of layout.items.filter(q=>q.kind==='booster')) for(let j=0;j<t.n;j++){ const b=cape3dBatch(), p=part(); HANGAR_PART_DRAW.booster(b,P,Object.assign({},t,{only:j})); b.flush(p); p.userData.info=rocketInfoKey(t); p.userData.booster=true; p.position.y=t.y*U; { const a=j*Math.PI*2/t.n; p.userData.away=a; p.userData.nozzle={x:Math.cos(a)*t.off,z:Math.sin(a)*t.off,r:t.D/2}; } /* where its flame starts */ boosterGroup.add(p); } g.add(boosterGroup); }
  const kit=backKitParts(v.kit,n>1?layout.hulls:null,v.outside&&v.outside.parts); if((v.outside||kit.length)&&outKit()) outDraw((st,drop)=>{ const s=stages[Math.min(st,n-1)]; if(!drop) return s.at; if(!s.drops) s.group.add(s.drops=part()); return s.drops; },(v.outside?v.outside.parts:[]).concat(kit).filter(p=>OUT_PARTS[p.def]&&layout.hulls[p.st]).map(p=>Object.assign({},p,{y:outYs(p,layout)})),layout.hulls,outMats(v.livery,v.outside&&v.outside.mat)); /* they leave with their stage */
  const shape=buildVehicleShape(v); u.vehicleClass=cape3dVehicleDetailProfile(shape,{methane:v.stages.some(s=>s.eng.includes('methalox'))}).kind; if(fair) u.fairing=fair; if(tower) u.tower=tower;
  Object.assign(u,{vehicleVisualKey:cape3dVehicleVisualKey(v),vehicleSpec:v,coreStageCount:n,boosterCount:v.boosters?v.boosters.count:0,boosterSolid:!!(v.boosters&&v.boosters.solid),hotBells:hot,stageGroups:stages,boosterGroup,nozzleY:-.01,totalHeight:stages[stages.length-1].topY,fullHeight:layout.height*U,maxRadius:layout.R*U}); return g;
}
