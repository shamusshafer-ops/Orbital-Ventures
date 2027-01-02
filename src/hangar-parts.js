/* ---------- The rocket in the hangar, part by part (2026-12-24, OV-H2) ----------
   hangarLayout() turns the bench's part graph into sizes in metres; hangarRocketGroup() draws them.
   RULE: a part keeps its own size whatever else is on the stack, so a tank looks the same on the floor and on the rocket. */
const HANGAR_CLASS_DIA={tiny:1.1,small:1.7,large:3,huge:5};
const HANGAR_STAGE_TANK=8; // t: the standard tank, 1.7 m across
/* fuel: what is in it, an engine or a row of FUELS (OV-F1); left out, kerosene and oxygen. */
function hangarTankSize(prop,cls,dia,fuel){
  const room=fuelRoom(fuel), p=Math.max(.05,Number(prop)||0)*room, D=Math.max(HANGAR_CLASS_DIA[cls]||1.7,1.7*Math.pow(p/HANGAR_STAGE_TANK,.28)*(room>1?Math.pow(room,.18):1)) /* a light fuel gets a wider tank, not only a longer one, as on the Saturns */*Math.max(.7,Math.min(1.4,Number(dia)||1));
  return {D,L:p/(Math.PI*D*D/4)*1.15+Math.min(1.2,D*.45)};
}
function hangarBoosterSize(prop,fuel){ const p=Math.max(.1,Number(prop)||0)*(fuel?fuelRoom(fuel)/fuelRoom('solid'):1), D=.95*Math.pow(p/5,.36); return {D,L:p/(Math.PI*D*D/4*1.6)*1.1+D*1.3}; }
function hangarBell(engId){ const e=ENGINES[engId]||{}; return .37*Math.pow(Math.max(20,e.thrustVac||265)/265,.47)*((e.ispVac||0)>400?1.5:1); }
// Pure. opts: {transferProp, crewed, fairing} dress the payload; without them (a loose assembly) there is no dressing.
function hangarLayout(build,opts){
  const o=opts||{}, col=partsAboveRoot(build).concat(stackSpine(build)), nominal=(d,at)=>{ const n=d.nodes.find(x=>x.at===at)||d.nodes[0]; return HANGAR_CLASS_DIA[n&&n.class]||1.7; };
  const items=col.map(p=>{ const d=partDef(p.defId), eng=p._engOverride||d.engId||'', prop=p._propOverride!=null?p._propOverride:d.phys.propMass||0, n=d.nodes[0], capsule=!!d.phys.crew;
    const kind=d.phys.isPayload?(capsule?'capsule':'core'):d.phys.isDecoupler?'ring':eng&&prop?'solid':eng?'engine':prop?'tank':d.nodes.length===1?'nose':'adapter';
    const it={uid:p.uid,defId:p.defId,name:eng&&ENGINES[eng]&&kind==='engine'?ENGINES[eng].name:d.name,kind,eng,prop,count:p._countOverride||1,def:d}; if(kind==='tank'||kind==='solid'){ it.fuel=kind==='solid'?fuelKey(eng):p._fuel||''; it.cls=n.class; it.dia_=p._diaOverride; } return it; });
  items.forEach((t,i)=>{ if(t.kind==='tank'){ const e=items.slice(i+1).find(x=>x.kind==='engine'||x.kind==='ring'); if(e&&e.kind==='engine') t.fuel=fuelKey(e.eng); } if(t.cls) Object.assign(t,hangarTankSize(t.prop,t.cls,t.dia_,t.fuel)); });
  const look=(i,s)=>{ for(let j=i+s;items[j];j+=s){ if(items[j].D&&/tank|solid/.test(items[j].kind)) return items[j].D; if(/capsule|core|nose/.test(items[j].kind)) return 0; } return 0; };
  items.forEach((t,i)=>{ const up=look(i,-1), dn=look(i,1), above=items[i-1]; t.r0=t.r1=(t.D||0)/2; // r1 top, r0 bottom
    if(t.kind==='tank'||t.kind==='solid'){ t.h=t.L; if(above&&/tank|solid/.test(above.kind)&&above.D<t.D-.05){ t.r1=above.D/2; t.shoulder=(t.D-above.D)*.45; t.h+=t.shoulder; } if(t.kind==='solid') t.bell=t.D*.3, t.h+=t.bell*2; }
    else if(t.kind==='engine'){ t.r0=t.r1=(up||nominal(t.def,'top'))/2; const ch=(ENGINES[t.eng]||{}).chambers||1, n=t.jets=t.count*ch, fit=n===1?t.r1*.8:t.r1*.94/(1+1/Math.sin(Math.PI/(n>=5&&n%2?n-1:n))); t.bell=Math.min(hangarBell(t.eng)/Math.sqrt(ch),fit); t.mount=t.r1*.36; t.h=t.mount+t.bell*3.1; }
    else if(t.kind==='ring'){ t.r1=(up||dn||1.7)/2; t.r0=(dn||up||1.7)/2; t.h=Math.max(.45,Math.max(t.r0,t.r1)*.3)+Math.abs(t.r0-t.r1)*.9; if(above&&above.kind==='engine') t.cage=above.h; }
    else if(t.kind==='adapter'){ t.r1=(up||nominal(t.def,'top'))/2; t.r0=(dn||nominal(t.def,'bottom'))/2; t.h=.5+Math.abs(t.r0-t.r1)*1.1; }
    else if(t.kind==='nose'){ t.r0=t.r1=(dn||look(i+1,1)||1.7)/2; t.h=t.r0*4.4; }
    else { t.r0=(dn||1.7)/2; const tr=o.transferProp>0?hangarTankSize(o.transferProp,'small',1,o.transferEng):null; t.transfer=tr; const r=tr?tr.D/2:t.r0; t.h=0; if(tr){ t.join=Math.abs(tr.D/2-t.r0)*.9+tr.D*.3; if(o.adapter&&t.kind==='capsule'){ const z=o.adapter.z, a=adapterSizes(t.r0,tr.D/2,o.adapter.design,tr.D*.3); t.adapter={design:o.adapter.design,a}; t.join=a.top; } t.h+=t.join+tr.L; }
      if(t.kind==='capsule'){ t.cr=Math.max(.95,Math.min(2,r)); t.neck=Math.max(.25,Math.abs(r-t.cr)*1); t.r1=r; t.cone=t.cr*1.75; t.tower=!!o.tower; t.h+=t.neck+t.cone+t.cr*(t.tower?TOWER_H:.22); }
      else { t.r1=r; t.band=Math.max(.5,r*.55); t.h+=t.band; t.fairing=!!(o.fairing&&!(above&&above.kind==='nose')); if(t.fairing){ const c=t.cover=o.cover||null; t.h+=c?coverTail(c,r)+c.l+c.n:r*5.2; } } } });
  let y=0; for(let i=items.length-1;i>=0;i--){ items[i].y=y; y+=items[i].h; }
  const low=items.slice().reverse().find(t=>t.kind==='tank'); if(low&&y<24&&items[items.length-1].kind==='engine'&&cape3dHullStyle(items[items.length-1].eng)==='v2'){ low.fins=true; items[items.length-1].tail=true; }
  items.forEach((t,i)=>{ if(t.kind==='tank'){ const e=items.slice(i+1).find(x=>x.kind==='engine'||x.kind==='ring'); t.style=cape3dHullStyle(e&&e.kind==='engine'?e.eng:''); } });
  let R=Math.max(.5,...items.map(t=>Math.max(t.r0,t.r1,t.cr||0,t.cover?t.cover.r:0))); const column=items.slice();
  for(const {link,part} of radialParts(build)){ const host=column.find(t=>t.uid===link.parent), d=partDef(part.defId); if(!host||!d) continue; const prop=part._propOverride!=null?part._propOverride:d.phys.propMass, s=hangarBoosterSize(prop,part._engOverride||d.engId), off=host.r0+s.D*.56;
    items.push({uid:part.uid,defId:part.defId,name:d.name,kind:'booster',eng:part._engOverride||d.engId,prop,def:d,n:part.sym||1,D:s.D,h:s.L,r0:s.D/2,r1:s.D/2,off,y:Math.max(.05,host.y-s.L*.12)}); R=Math.max(R,off+s.D/2); }
  if(column.length===1&&column[0].def.nodes.every(n=>n.at==='radial')){ const t=column[0], s=hangarBoosterSize(t.prop,t.eng); Object.assign(t,{kind:'booster',n:1,D:s.D,h:s.L,r0:s.D/2,r1:s.D/2,off:0,y:0}); y=s.L; R=s.D/2; }
  const root=column.find(t=>t.uid===build.root); return {items,height:Math.max(y,...items.map(t=>t.y+t.h)),R,span:Math.max(R,low&&low.fins?low.D*1.1:0),rootY:root?root.y:0,cover:(column.find(t=>t.cover)||{}).cover||null};
}
const TOWER_H=3.1, towerFitted=()=>!!(state.research&&state.research.launch_escape); /* the escape tower on a crew's capsule, in capsule radii */
function hangarDress(){ const s=cape3dCurrentVehicleSpec(); return {transferProp:s.transferProp||0,transferEng:s.transferEng||'',crewed:!!s.crewed,fairing:!s.crewed&&curParts().fairing!=='none',cover:coverDrawn(curMission()),adapter:releaseAdapter(curMission()),tower:towerFitted()}; }
// Height of any design, metres: a V-2 class rocket about 12 m, a Saturn V class about 110 m.
function hangarRocketHeight(spec){
  try{ const st=((spec&&spec.stages)||[]).filter(s=>s&&Number(s.prop)>0); if(!st.length) return 5; const b=stateDesignToBuild({stages:st,boosters:spec.boosters}); return b?Math.max(3,Math.min(220,hangarLayout(b,{transferProp:spec.transferProp,transferEng:spec.transferEng,fairing:true}).height)):5; }catch(e){ return 5; }
}
// The flown design in metres, for the bench's readout: the same figures as the rocket standing in the hall.
function vehicleScale(){
  try{ const live=state.build&&state.build.parts&&state.build.parts.length&&buildDesignSig(state.build)===benchDesignSig()?state.build:stateDesignToBuild(state); if(!live) return null; const g=benchClone(live); benchSyncPayloadRoot(g);
    const l=hangarLayout(g,hangarDress()), col=l.items.filter(t=>t.kind!=='booster'), stages=[]; let cur=0, fuel=false; for(const t of col.filter(t=>!/capsule|core|nose/.test(t.kind))){ if(t.kind==='ring'){ if(fuel) stages.unshift(cur); cur=0; fuel=false; continue; } cur+=t.h; fuel=fuel||t.prop>0; } if(fuel) stages.unshift(cur);
    return {height:l.height,wide:2*Math.max(...col.map(t=>Math.max(t.r0,t.r1,t.cover?t.cover.r:0))),stages}; }catch(e){ return null; }
}
function vehicleScaleHTML(){ const d=vehicleScale(); return d?`<div class="flag" style="opacity:.85">📏 Vehicle scale: ${d.height.toFixed(0)} m tall · ${d.wide.toFixed(1)} m across${d.stages.length>1?` (${d.stages.map((h,i)=>`stage ${i+1}: ${h.toFixed(0)} m`).join(', ')})`:''}</div>`:''; }
/* ---- drawing ---- */
function hangarRocketPaint(paint){
  const liv=paint||curLivery(), m=(color,r,k)=>new THREE.MeshStandardMaterial({color,roughness:r,metalness:k||0}), label=String(state.company||''), hull={}, corr={};
  return {liv,accent:m(liv.accent,.42,.2),dark:m(0x23282d,.65,.2),detail:m(0xb9c2c8,.45,.25),bell:new THREE.MeshStandardMaterial({color:0x4a5158,roughness:.38,metalness:.4,side:THREE.DoubleSide}),nose:m(liv.body,.42,.12),glass:m(0x101d26,.2,.3),gold:m(0xc99a3e,.4,.35),
    hull(style,r,h){ const tx=cape3dHullTexture(style,label,h/(Math.PI*2*r),liv.tank), k=style+(tx?tx.uuid:''), bare=tx&&style!=='solid'&&HULL_BARE[liv.tank]; return hull[k]||(hull[k]=bare?new THREE.MeshStandardMaterial({color:0xffffff,map:tx,roughness:bare.rough,metalness:bare.metal}):new THREE.MeshStandardMaterial({color:style==='steel'?0xd9e0e4:style==='titan'?0xe6e9e2:liv.body,map:tx,roughness:style==='steel'?.34:.5,metalness:style==='steel'?.3:.12})); },
    corr(r){ const n=Math.max(12,Math.round(r*14)); if(corr[n]) return corr[n]; const t=cape3dCorrugationTexture(), x=m(0xdfe5e8,.5,.2); if(t){ x.map=t.clone(); x.map.repeat.set(n,1); x.map.needsUpdate=true; } return corr[n]=x; }};
}
function hangarOgive(b,mat,r,h,y,x,z,steps=12,sides=28){ const pts=[]; for(let i=0;i<=steps;i++){ const q=i/steps; pts.push(new THREE.Vector2(Math.max(.001,r*Math.cos(q*Math.PI/2)**.72),q*h)); } b.add(new THREE.LatheGeometry(pts,sides),mat,x||0,y,z||0); }
// Surface rings need only their outside wall. The underlying part closes the ends.
function rocketBand(b,m,x,y,z,r,h,top=r,n=32){
  b.add(new THREE.CylinderGeometry(top,r,h,n,1,true),m,x,y,z);
}
function rocketLines(b,P,x,y,z,r,h,solid=false){
  const metal=solid?P.dark:P.detail;
  // An enclosed cable run with retaining saddles, plus a separate feed line on liquid stages.
  const a=.56, dx=Math.sin(a)*r, dz=Math.cos(a)*r;
  b.box(.115*r,h*.81,.08*r,metal,x+dx*1.02,y+h*.5,z+dz*1.02,a);
  for(const q of [.13,.36,.62,.87]) b.box(.162*r,Math.min(h*.037,r*.085),.092*r,metal,x+dx*1.04,y+h*q,z+dz*1.04,a);
  if(solid){
    for(const q of [.23,.51,.78]) rocketBand(b,metal,x,y+h*q,z,r*1.014,Math.min(h*.016,.085*r));
  }else{
    const X=x-r*.84,Z=z+r*.68;
    b.cyl(.065*r,.62*h,metal,X,y+.48*h,Z,10);
    for(const q of [.17,.48,.79]) b.box(.21*r,.054*r,.157*r,metal,X+.04*r,y+h*q,Z-.034*r,-.89);
    for(const q of [.19,.77]) b.cyl(.087*r,.07*r,metal,X,y+h*q,Z,10);
  }
}
/* The nozzles of an engine section as HANGAR_PART_DRAW.engine sets them: {r: of each, R: of their ring, n: in the ring, ph: where the first stands, mid}. */
function hangarJets(t,U){ const n=t.kind==='solid'?1:t.jets||t.count||1, mid=n>=5&&n%2===1, ring=mid?n-1:n; return {r:t.bell*U,R:n===1?0:(t.r1*.94-t.bell)*U,n:ring,ph:mid?Math.PI/4:0,mid:mid||n===1}; }
function hangarBellAt(b,P,x,y,z,r,id='solid'){
  const solid=id==='solid', vac=/hydrolox|vac|hyper/.test(id)||!!(ENGINES[id]||{}).wide, early=id==='a4', heavy=id==='f1_class';
  const H=solid?1.82:vac?2.38:early?1.55:1.98, throat=solid?.38:vac?.17:early?.46:.29;
  const radius=q=>throat+(1-throat)*Math.pow(1-q,early?.86:vac?.49:.64);
  const path=[new THREE.Vector2(.96*r,0)];
  for(const q of [0,.22,.49,.73,.9,.98,1]) path.push(new THREE.Vector2(radius(q)*r,H*r*q));
  path.push(new THREE.Vector2((throat+.09)*r,(H+.14)*r));
  b.add(new THREE.LatheGeometry(path,solid?16:20),P.bell,x,y,z);
  const collar=(q,w,d)=>rocketBand(b,P.detail,x,y+H*q*r,z,r*(radius(q-w)+d),2*w*H*r,r*(radius(q+w)+d),solid?16:20);
  collar(.02,.019,.022);
  if(solid) return;
  collar(heavy?.405:vac?.28:.56,heavy?.055:.027,heavy?.086:.038);
  collar(.81,.023,.045);
  const chamber=throat+.11;
  b.cyl(chamber*r,(3.12-H)*r,P.dark,x,y+(H+3.12)*r/2,z,14);
  rocketBand(b,P.detail,x,y+(H+.18)*r,z,(chamber+.055)*r,.11*r,undefined,14);
  // Off-axis turbomachinery, return duct and inclined thrust links. All share three batches.
  const pump=heavy?.24:vac?.135:.17;
  for(const s of [-1,1]){
    const u=s*.565, v=s===1?.29:-.26, size=s===1?pump:.126;
    b.cyl(size*r,.56*r,P.detail,x+u*r,y+2.66*r,z+v*r,9);
    rocketBand(b,P.dark,x+u*r,y+2.76*r,z+v*r,(size+.03)*r,.095*r,undefined,9);
    hangarStrut(b,P.detail,x+u*r,y+2.91*r,z+v*r,x,y+3.03*r,z,.112*r);
    hangarStrut(b,P.detail,x+s*.73*r,y+3.1*r,z-.33*r,x+s*chamber*r,y+(H+.16)*r,z,.09*r);
    const q=heavy?.405:vac?.28:.56;
    hangarStrut(b,P.detail,x+u*r,y+2.42*r,z+v*r,x+s*.81*radius(q)*r,y+H*q*r,z+Math.sign(v)*.59*radius(q)*r,heavy&&s===1?.175*r:.072*r);
  }
}
function rocketJoint(b,P,t){
  const h=t.h, at=q=>t.r0+(t.r1-t.r0)*q, r=at(.878);
  rocketBand(b,P.accent,0,h*.944,0,at(.904)*1.022,h*.08,at(.984)*1.022);
  rocketBand(b,P.accent,0,h*.13,0,at(.04)*1.022,h*.18,at(.22)*1.022);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    b.box(.098*r,.23*h,.075*r,P.accent,Math.sin(a)*r*1.012,h*.872,Math.cos(a)*r*1.012,a);
  }
}
const HANGAR_PART_DRAW={
  tank(b,P,t){ const r=t.D/2, h=t.h-(t.shoulder||0), hull=P.hull(t.style,r,h), skirt=Math.min(h*.16,r*.5); b.cyl(r,h,hull,0,h/2,0,40); if(t.shoulder) b.cyl(r,t.shoulder,P.corr(r),0,h+t.shoulder/2,0,40,t.r1);
    if(t.style!=='steel'){ rocketBand(b,P.corr(r),0,skirt/2,0,r*1.012,skirt); rocketBand(b,P.corr(r),0,h-skirt*.28,0,r*1.012,skirt*.55); } rocketBand(b,P.accent,0,h*.83,0,r*1.014,Math.max(.12,h*.035));
    rocketLines(b,P,0,0,0,r,h); },
  solid(b,P,t){ const r=t.D/2, y=t.bell*2, h=t.h-y-(t.shoulder||0); hangarBellAt(b,P,0,0,0,t.bell); b.cyl(r*.7,y*.5,P.dark,0,y*.8,0,28,r); b.cyl(r,h,P.hull('solid',r,h),0,y+h/2,0,40); if(t.shoulder) b.cyl(r,t.shoulder,P.corr(r),0,y+h+t.shoulder/2,0,40,t.r1); rocketLines(b,P,0,y,0,r,h,true); rocketBand(b,P.accent,0,y+h*.86,0,r*1.012,h*.04); },
  engine(b,P,t){ const r=t.r1, n=t.jets||t.count, top=t.h-t.mount, mid=n>=5&&n%2===1, ring=mid?n-1:n, orbit=n===1?0:r*.94-t.bell; b.cyl(r*(n===1?.62:.95),t.mount,P.dark,0,top+t.mount/2,0,32,r*.99); const at=(x,z)=>hangarBellAt(b,P,x,0,z,t.bell,t.eng);
    if(mid) at(0,0); for(let i=0;i<ring;i++){ const a=i*Math.PI*2/ring+(mid?Math.PI/4:0); at(Math.cos(a)*orbit,Math.sin(a)*orbit); } if(t.tail) b.cyl(Math.max(t.bell*1.06,r*.62),t.h*.72,P.dark,0,t.h*.64,0,32,r); },
  ring(b,P,t){ rocketJoint(b,P,t); b.cyl(t.r0*1.005,t.h,P.corr(Math.max(t.r0,t.r1)),0,t.h/2,0,40,t.r1*1.005);
    if(t.cage){ const n=Math.max(8,Math.round(t.r1*7))&~1, T=Math.max(.05,t.r1*.035), r=t.r1*.98; for(let k=0;k<n;k++){ const a=k*Math.PI*2/n, e=(k+(k%2?-1:1))*Math.PI*2/n; hangarStrut(b,P.detail,Math.cos(a)*r,t.h,Math.sin(a)*r,Math.cos(e)*r,t.h+t.cage,Math.sin(e)*r,T); } } },
  adapter(b,P,t){ rocketJoint(b,P,t); b.cyl(t.r0,t.h,P.corr(Math.max(t.r0,t.r1)),0,t.h/2,0,40,t.r1); },
  nose(b,P,t){ rocketBand(b,P.accent,0,t.r0*.54,0,t.r0*1.009,t.r0*.042); b.cyl(t.r0,t.r0*.3,P.accent,0,t.r0*.15,0,40); hangarOgive(b,P.nose,t.r0,t.h-t.r0*.3,t.r0*.3); },
  payload(b,P,t){ let y=0; if(t.transfer){ const T=t.transfer, r=T.D/2; if(!t.adapter) b.cyl(t.r0,t.join,P.corr(r),0,t.join/2,0,40,r); rocketLines(b,P,0,t.join,0,r,T.L); b.cyl(r,T.L,P.hull('cryo',r,T.L),0,t.join+T.L/2,0,40); y=t.join+T.L; } return y; },
  core(b,P,t){ let y=HANGAR_PART_DRAW.payload(b,P,t); const r=t.r1; b.cyl(r,t.band,P.gold,0,y+t.band/2,0,40); for(let i=0;i<6;i++){ const a=i*Math.PI/3+.3; b.box(r*.3,t.band*.6,r*.12,P.dark,Math.cos(a)*r,y+t.band/2,Math.sin(a)*r,Math.PI/2-a); } for(const q of [.08,.92]) rocketBand(b,P.dark,0,y+t.band*q,0,r*1.025,t.band*.09);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+.3;
      for(const q of [-.13,.13]) b.box(.235*r,.075*t.band,.035*r,P.gold,Math.cos(a)*r*1.06,y+t.band*(.5+q),Math.sin(a)*r*1.06,Math.PI/2-a);
    }
    y+=t.band; if(t.fairing&&!coverKitArt()){ if(t.cover){ const c=t.cover, u=coverTail(c,r); if(u) b.cyl(r,u,P.nose,0,y+u/2,0,40,c.r); if(c.l>.01) b.cyl(c.r,c.l,P.nose,0,y+u+c.l/2,0,40); hangarOgive(b,P.nose,c.r,c.n,y+u+c.l); } else { b.cyl(r*1.02,r*1.8,P.nose,0,y+r*.9,0,40); b.cyl(r*1.03,.1,P.accent,0,y+r*1.7,0,40); b.box(r*2.05,r*1.7,.04,P.detail,0,y+r*.9,0); hangarOgive(b,P.nose,r*1.02,r*3.4,y+r*1.8); } } },
  capsule(b,P,t){ let y=HANGAR_PART_DRAW.payload(b,P,t); const c=t.cr; b.cyl(t.r1,t.neck,P.corr(t.r1),0,y+t.neck/2,0,40,c); y+=t.neck; rocketBand(b,P.dark,0,y+.05,0,c*1.01,.1,.98*c); b.cyl(c,t.cone,P.nose,0,y+t.cone/2,0,40,c*.36); const plate=(a,q,w,h,d,m)=>{
      const r=c*(1-.64*q+d);
      b.add(new THREE.BoxGeometry(c*w,c*h,.028*c),m,Math.sin(a)*r,y+t.cone*q,Math.cos(a)*r,a,-.351);
    };
    plate(0,.392,.58,.86,.008,P.dark); plate(0,.392,.52,.8,.023,P.detail);
    plate(0,.45,.26,.24,.044,P.glass); plate(0,.26,.22,.05,.044,P.dark);
    for(const a of [-.68,.68,2.6,3.68]){
      plate(a,.54,.335,.27,.009,P.detail); plate(a,.54,.28,.22,.027,P.dark); plate(a,.54,.225,.173,.044,P.glass);
    }
    rocketBand(b,P.dark,0,y+c*.168,0,.963*c,.052*c,.945*c);
    rocketBand(b,P.detail,0,y+c*1.54,0,.463*c,.065*c,.436*c);
    y+=t.cone; b.cyl(c*.36,c*.22,P.detail,0,y+c*.11,0,20); if(t.tower&&!t.apart) HANGAR_PART_DRAW.tower(b,P,t,y); },
  tower(b,P,t,y){ const c=t.cr, h=c*1.3, q0=c*.33, q1=c*.12; for(let k=0;k<4;k++){ const a=k*Math.PI/2+.78, e=a+Math.PI/2; hangarStrut(b,P.accent,Math.cos(a)*q0,y+c*.2,Math.sin(a)*q0,Math.cos(a)*q1,y+h,Math.sin(a)*q1,c*.045); hangarStrut(b,P.accent,Math.cos(a)*q0,y+c*.2,Math.sin(a)*q0,Math.cos(e)*q1*1.5,y+h*.62,Math.sin(e)*q1*1.5,c*.03); } for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      b.add(new THREE.CylinderGeometry(c*.045,c*.088,c*.31,10),P.accent,c*.224*Math.sin(a),y+h+.105*c,c*.224*Math.cos(a),a,-.72);
    }
    rocketBand(b,P.accent,0,y+h+.35*c,0,.16*c,.09*c,.16*c,16);
    b.cyl(c*.15,c*1.3,P.nose,0,y+h+c*.65,0,16); hangarOgive(b,P.accent,c*.15,c*.5,y+h+c*1.3,0,0,7,16); },
  booster(b,P,t){ for(let k=t.only||0;k<(t.only==null?t.n:t.only+1);k++){ const a=k*Math.PI*2/t.n, x=Math.cos(a)*t.off, z=Math.sin(a)*t.off, r=t.D/2, bell=r*.62, y=bell*2, h=t.h-y-t.D*.9; hangarBellAt(b,P,x,0,z,bell); b.cyl(r*.75,y*.4,P.dark,x,y*.85,z,24,r); b.cyl(r,h,P.hull('solid',r,h),x,y+h/2,z,32); rocketLines(b,P,x,y,z,r,h,true); rocketBand(b,P.accent,x,y+h*.9,z,r*1.02,h*.04); hangarOgive(b,P.nose,r,t.D*.9,y+h,x,z); if(t.off) for(const q of [.12,.85]) hangarStrut(b,P.dark,Math.cos(a)*(t.off-r*1.5),y+h*q,Math.sin(a)*(t.off-r*1.5),x,y+h*q,z,r*.16); } },
};
/* The cover, and what is under it: with the Nose page open, one half is off so that you can see in. */
function hangarCover(g,t,P){
  const c=t.cover||coverOwnShape(t.r1), M=coverMesh(c,t.r1,P.liv); if(!M) return; const y=t.h-M.up-c.l-c.n, open=typeof outTab==='function'&&hangar&&hangar.outGroup==='Nose'&&outTab(); M.tail.position.y=y; g.add(M.tail); M.halves.forEach((h,i)=>{ if(open&&!i) return; h.position.y=y; g.add(h); }); if(!open) return; const m=curMission(), k=m&&coverNow(m), K=coverKitArt(); if(!k) return; const q=cargoMesh(m), s=new THREE.Mesh(landGeo(K.parts.seat_1),coverMats(P.liv.body,P.liv.accent)), r=Math.min(c.r*.9,Math.max(.3,k.cargo.list[0][0]*.9)); s.scale.set(r,M.up+.12,r); s.position.y=y-.02; g.add(s); q.position.y=y+M.up+.1; g.add(q);
}
/* The four fins a small rocket has when nothing else is fixed to it. */
function hangarTailFins(p,t,layout,P){ const e=layout.items.find(x=>x.tail), k=outTailSize(layout), y=-(e?Math.min(t.y-.1,Math.max(e.h*.55,outHang({D:t.D,y0:t.y},k))):0); for(let i=0;i<4;i++) cape3dTaperedFin(p,P.accent,t.D/2*.96,y,t.D*1.7,t.D*.56*Math.max(1.1,k),i*Math.PI/2,.07).userData.outAt=i; } /* outAt: the one the air can tear off */
function hangarRocketGroup(layout,P){
  const g=new THREE.Group(); for(const t of layout.items){ const b=cape3dBatch(), p=new THREE.Group(); HANGAR_PART_DRAW[t.kind](b,P,t); b.flush(p); p.position.y=t.y; p.userData.uid=t.uid; if(t.kind==='core'&&t.fairing) hangarCover(p,t,P); if(t.adapter) hangarAdapter(p,t,P);
    if(t.fins&&!layout.outside) hangarTailFins(p,t,layout,P); g.add(p); }
  if(layout.outside||layout.kit&&layout.kit.length) outOnRig(g,layout,P); return g;
}
