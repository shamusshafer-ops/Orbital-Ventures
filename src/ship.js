/* ---------- OV-W5a: what you designed is what you see ----------
   A craft in space is drawn from the order it was launched with: the capsule for its crew, its heat shield, parachutes and braking motor, the transfer stage with its propellant and engine, the lander, your satellite, your station.
   shipDesign() takes from an order what shows. It is kept on the flight (rec.ship) or the craft in orbit (vehicleSnapshot.ship), so a later design never changes one that has left.
   shipPlan() is the only judge of what stands where: the picture and the docking both read it. Metres, y towards the nose. Meshes: tools/blender/landing/ship_kit.py. */
const shipKitArt=()=>typeof window!=='undefined'&&window.__OV_SHIP_KIT__||null;
const SHIP_CAPS={1:[.95,.40,2.05],2:[1.15,.52,2.45],3:[1.95,.62,2.65],4:[2.45,.80,3.05]}; // of the capsule for so many: radius at the foot and at the top, height
/* Engines: how far the mesh hangs down and how wide its mouth is. */
const SHIP_ENGINES={storable:[1.83,.78],cold:[2.36,.92],warm:[1.81,.74],reactor:[3.96,.98],ion:[.53,.9],torch:[2.75,1.3],solid:[1.35,.62]};
/* How a propellant is kept: kg a cubic metre, the skin of its tank, and its engine. */
function shipFuel(id){ const p=String((ENGINES[id]||{}).prop||''), k=String(id); if(/fusion/.test(k)) return {rho:140,skin:'foam',eng:'torch'}; if(/ntr/.test(k)) return {rho:70,skin:'foam',eng:'reactor'}; if(/ion|hall|nep/.test(k)) return {rho:1500,skin:'gas',eng:'ion'}; if(/solid/.test(k)) return {rho:1750,skin:'steel',eng:'solid'}; if(/hydrolox|LH2/i.test(k+p)) return {rho:340,skin:'foam',eng:'cold'}; if(/kero|meth|a4/i.test(k)) return {rho:900,skin:'steel',eng:'warm'}; return {rho:1180,skin:'foil',eng:'storable'}; }
const SHIP_FAR=/^(jupiter|saturn|titan|oort)/; // too dim out there for solar wings

/* What shows of an order. `s` is the order as queueSpecSnapshot() keeps it. */
function shipDesign(m,s){
  if(!m) return null; s=s||{}; const go=m.free?m.free.go:(m.modules||[]).includes('transfer')&&s.transfer, crew=m.crew||0; let cap=null; if(crew){ if(s.capsule) cap=s.capsule; else try{ cap=capsuleOpen(m)?capsuleStock(m):null; }catch(e){} cap=Object.assign({shield:60,chute:70*crew+40,brake:0,lift:crew>2},cap); }
  const L=s.livery||{}, bot=m.id==='sample_return', land=landerFlown(m), own=s.craft&&s.craft.design||null, mod=!own&&modCargo(m); return plainRecord({crew,days:Math.round(m.days||0),far:SHIP_FAR.test(m.id)||undefined,cap,go:go?{eng:go.eng,prop:go.prop}:null,...(m.free&&freeBack(m)?{back:true}:null),body:L.body||DEFAULT_LIVERY.body,accent:L.accent||DEFAULT_LIVERY.accent,lander:m.free&&m.free.land?{bot:landerRobot(m.free.land.design),own:true,design:m.free.land.design}:land?{bot,design:(bot?s.robot:s.lander)||null}:crew&&m.window&&(m.profile||[]).some(l=>l.by==='descent')?{bot:false,design:null}:null, /* a crew that lands on another world has its lander on the nose */ ...(land&&releaseOf(m,s.parts||{})?{rel:releaseOf(m,s.parts||{}),last:bot?undefined:(q=>q?{eng:q.eng,prop:q.prop}:undefined)((s.stages||[]).filter(q=>q&&q.prop>0).pop())}:null),load:own||mod||null});
}
/* The same for the flight that is leaving now. */
function shipLeaving(m){ const tx=state.launchTxn; try{ return shipDesign(m,tx&&tx.missionId===m.id&&tx.spec||queueSpecSnapshot(m)); }catch(e){ return null; } }
const shipOf=x=>x&&(x.ship||x.rec&&x.rec.ship||((x.asset||x).vehicleSnapshot||{}).ship)||null;

/* What stands where. {parts:[[mesh, y, wide, tall, turned over]], top, foot, wide, mouth, flame, len}: y is measured from the middle of the craft; `mouth` is where the flame starts. */
const _shipPlans=new Map();
function shipPlan(S,kind){
  const key=kind+JSON.stringify(S||0), had=_shipPlans.get(key); if(had) return had; const parts=[], put=(id,y,w,h,over)=>parts.push([id,y,w==null?1:w,h==null?w==null?1:w:h,!!over]); S=S||{crew:kind==='capsule'?3:0,days:3,cap:null,go:null,body:DEFAULT_LIVERY.body,accent:DEFAULT_LIVERY.accent};
  const crew=kind==='capsule'||S.crew>0, C=SHIP_CAPS[clampA(S.crew||3,1,4)], cr=crew?C[0]:1.05, F=S.go&&shipFuel(S.go.eng); let y=0, wide=cr, mouth, flame, eng; let r=cr;
  const neck=(to,h)=>{ parts.push(['neck',y,r,h,false,to]); y+=h; r=to; };
  if(F){ // the transfer stage
    eng=F.eng; const vol=Math.max(.3,S.go.prop*1000/F.rho); if(F.skin==='gas'){ const n=6, b=clampA(Math.cbrt(vol/n*6/Math.PI),.35,1.6); r=Math.max(cr*.8,b*1.05); parts.push(['bottles',y+b*.5,b,b,false,r]); y+=b*1.05; parts.push(['plate',y,r,.08]); y+=.08; wide=Math.max(wide,r+b*.5); }
    else { const R=clampA(Math.cbrt(vol/7),.95,4.2), dome=.62*R, side=Math.max(.35,vol/(Math.PI*R*R)-dome*4/3); put('dome_'+F.skin+'_1',y+dome,R,R,true); put('side_'+F.skin+'_1',y+dome,R,side); put('dome_'+F.skin+'_1',y+dome+side,R,R); y+=dome+side; r=R; wide=Math.max(wide,R); }
    const e=SHIP_ENGINES[eng], k=clampA(r*.62/e[1],.55,2), sunk=F.skin==='gas'?0:.06*r; put('eng_'+eng,sunk,k); mouth=sunk-e[0]*k; flame=e[1]*k;
    const next=crew?cr*.97:r*.8, h=Math.max(F.skin==='gas'?.4:.62*r+.12,Math.abs(next-r)*.8); if(/reactor|torch/.test(eng)){ neck(1,Math.max(.62*r+.1,.8)); put('truss_1',y,1.5,3.2); y+=3.2; r=.9; neck(next,.5); } else neck(next,h);
  } else if(crew){ eng='storable'; mouth=-SHIP_ENGINES.storable[0]*cr*.42; flame=SHIP_ENGINES.storable[1]*cr*.42; put('eng_storable',.04,cr*.42); r=cr*.97; }
  if(crew){
    if(S.days>30){ const R=clampA(cr*1.05,1.5,2.2), h=clampA(1.6+S.days/320*Math.sqrt(S.crew||1),2.2,7.5); if(Math.abs(R-r)>.05) neck(R,Math.abs(R-r)*.7+.05); const n=Math.max(1,Math.round(h/2.4)); y+=.1*h/n; for(let i=0;i<n;i++){ put('home_1',y,R,h/n*.86); y+=h/n; } r=R; wide=Math.max(wide,R); neck(cr*.97,.3); }
    const w=cr*.97, h=.9+cr*.45; put('work_1',y,w,h); parts.push(['stripe',y+h*.90,w,h*.05]); parts.push(['jets',y+h*.5,w,Math.max(.7,cr*.5)]); if(S.days>2) parts.push(['mast',y+h*.35,w,1+cr*.25]); if(S.days>14) parts.push([S.far?'atoms':'wings',y+h*.5,w,(F&&F.skin==='gas'?2.6:1.5)*(.8+.1*(S.crew||1))]); y+=h;
    const c=Object.assign({shield:60,chute:70*(S.crew||3)+40,brake:0,lift:false},S.cap), b=c.brake>0&&!F?clampA(cr*.72*Math.cbrt(c.brake/110),cr*.4,cr*.95):0; const thick=clampA(.5+c.shield/70,.6,2.6)*cr; if(b){ parts.push(['posts',y,cr*.9,b+thick*.21]); put('retro_1',y+b*.95,b); y+=b*1.0; } y+=thick*.2; if(c.kind==='fold'){ parts.push(['shield_1',y,cr,thick*.6,false,'fold']); } else parts.push(['shield_1',y,cr,thick,false,c.kind||'']); y+=thick*.045; put('cap_'+clampA(S.crew||3,1,4),y); if(c.lift) parts.push(['flap',y+.06,cr,Math.max(.7,cr*.6)]);
    y+=C[2]; const p=C[1]*clampA(Math.cbrt(c.chute/(85*(S.crew||3)))*1.05,.7,1.5); put('chute_1',y-.03,p,p*.8); y+=p*.8; put('port',y+.28); y+=.28;
  } else if(kind==='tug'){ put('tug',y); y+=2.27; put('port',y+.28); y+=.28; r=1; if(mouth==null){ put('eng_storable',.04,.6); mouth=-1.1; flame=.47; } }
  else if(S.load&&bodyOf(S.load.body)){ const B=bodyOf(S.load.body); if(!F){ r=Math.max(.5,B.wide*.8); put('eng_storable',.04,r*.5); mouth=.04-SHIP_ENGINES.storable[0]*r*.5; flame=SHIP_ENGINES.storable[1]*r*.5; put('work_1',y,r,.7); y+=.7; } parts.push(['load',y,1,1]); y+=B.topY; wide=Math.max(F?wide:0,B.wide); }
  else if(S.lander&&S.lander.bot&&F) parts.push(['plate',y,r,.08]);
  else { if(F) y+=.02; put('pod',y); if(S.back) parts.push(['pack',y+2.28,.78,.3]); parts.push(['wings',y+.9,1.05,1.05]); parts.push(['jets',y+1.9,1.05,.7]); if(mouth==null){ put('eng_storable',.04,.5); mouth=-.9; flame=.39; } y+=2.66; put('port',y+.24); y+=.24; }
  if(S.lost&&S.lost.length){ /* what burned or tore off on an earlier pass through the air (heat.js) */ const at=parts.findIndex(q=>q[0]==='shield_1'), keep=parts.filter((q,i)=>!(S.lost.includes('rest')&&at>0&&i<at)&&!S.lost.includes(heatPieceOf(q[0]))); parts.length=0; parts.push(...keep); if(!parts.some(q=>/^eng_/.test(q[0]))&&parts.length){ mouth=Math.min(...parts.map(q=>q[1]))-.05; flame=.3; if(at>0&&S.lost.includes('rest')) wide=cr; } }
  const mid=(y+mouth)/2, low=parts.find(p=>/^dome_/.test(p[0])), neck_=parts.find(p=>p[0]==='plate'), wing=parts.filter(p=>p[0]==='wings').map(p=>[p[1]-mid,p[2]+3.16*p[3],.36*p[3]]); for(const p of parts) p[1]-=mid; const plan={parts,top:y-mid,foot:mouth-mid,wide,mouth:mouth-mid,flame,burns:eng,len:y-mouth,wings:wing,look:S,base:-mid+(low?low[1]+mid:0),r0:low?low[2]:cr*.97,neck:neck_?neck_[2]:null}; if(_shipPlans.size>80) _shipPlans.clear(); _shipPlans.set(key,plan); return plan;
}

/* --- a station of your own --- */
/* Modules lie as in the station view, where half a unit is a metre. It turns the side with the most room to arrivals and puts its port there, on a tunnel. */
function stationPlan(fid){
  const fd=facilityById(fid), fs=facilityState(fid); if(!fd||!fs||!facilityModuleList(fs).length) return null; const spec=facilityAssemblySceneSpec('station',{def:fd,fs},(state.assemblyLayouts||{})['station:'+fid]||{}), nodes=spec.nodes.filter(n=>!n.hidden); if(!nodes.length) return null;
  const box=nodes.map(n=>{ const d=stationModuleDef(n.id)||stationModuleDef('can_std'), l=Math.max(2.2,(d.len||150)/48)/2, R=Math.max(.62,(d.dia||80)/78), c=Math.abs(Math.cos(n.yaw||0)), s=Math.abs(Math.sin(n.yaw||0)), P=d.design?d.design.parts:[], out=Math.max(0,...P.map(p=>p.on==='in'?0:/wing|panel2/.test(p.def)?2.9:/dish/.test(p.def)?.8:.2)); return {n,x:n.x,y:n.y||0,z:n.z,hx:l*c+R*s,hz:l*s+R*c,R,out,wings:outpostWingBoxes(n,'station').map(w=>{ const c=Math.abs(Math.cos(w.yaw)), s=Math.abs(Math.sin(w.yaw)); return {x:w.x,y:w.y,z:w.z,hx:w.hx*c+w.hz*s,hy:w.hy,hz:w.hx*s+w.hz*c}; })}; });
  const front=box.reduce((a,b)=>b.z-b.hz<a.z-a.hz?b:a), far=Math.max(...box.map(b=>Math.max(-(b.z-front.z)+b.hz+b.out,...b.wings.map(w=>-(w.z-front.z)+w.hz)))), nose=(far+.9)*2, boxes=box.flatMap(b=>{ const e=b.out; return [[-(b.x-front.x)-b.hx-e,-(b.x-front.x)+b.hx+e,b.y-front.y-b.R,b.y-front.y+b.R,b.z-front.z-b.hz,b.z-front.z+b.hz],...b.wings.map(w=>[-(w.x-front.x)-w.hx,-(w.x-front.x)+w.hx,w.y-front.y-w.hy,w.y-front.y+w.hy,w.z-front.z-w.hz,w.z-front.z+w.hz])].map(q=>q.map(v=>v*2)); });
  boxes.push([-1,1,-1,1,-nose+.8,0]); const reach=Math.max(...boxes.map(b=>Math.max(...b.map(Math.abs)))); return {spec,front,nose,boxes,wide:front.R*2,len:reach*2};
}
/* Sizes for docking (orbit-dock.js), of a craft or station: null when it is not one that was designed. */
function shipDock(x){
  const id=String(x.id||''); if(id.startsWith('site:')){ const p=stationPlan(id.slice(5)); return p&&{nose:p.nose,wide:p.wide,boxes:p.boxes}; } const S=shipOf(x); if(!S||!/capsule|pod|tug/.test(x.kind)) return null; const p=shipPlan(S,x.kind); return {nose:p.top,wide:Math.min(p.wide+.05,4.3),boxes:[[-p.wide,p.wide,-p.wide,p.wide,-(p.top-.6),-p.foot],...p.wings.map(w=>[-w[1],w[1],-w[2],w[2],-w[0]-.2,-w[0]+.2])]};
}

/* --- the pictures --- */
let _shipMats={};
function shipMats(S){ const k=S.body+S.accent; if(_shipMats[k]) return _shipMats[k]; const mats=shipKitArt().mats.map(([n,r,g,b,rough,metal])=>new THREE.MeshStandardMaterial({color:n==='paint'?new THREE.Color(S.body):new THREE.Color().setRGB(r,g,b),roughness:Math.max(.4,rough),metalness:metal*.4,side:THREE.DoubleSide})); return _shipMats[k]=mats; }
const shipGeo=id=>landGeo(shipKitArt().parts[id]);
/* cut: 'home' is a capsule from its heat shield up, 'rest' what it leaves behind (air-view.js). */
/* What a chosen shield is made of: bare metal, dark carbon, or cloth. */
const _shieldMats={};
function shieldMats(mats,kind){ return _shieldMats[kind]||(_shieldMats[kind]=mats.map(m=>{ const c=m.clone(); if(kind==='sink'){ c.color.setHex(0x9aa0a6); c.roughness=.34; c.metalness=.75; } else if(kind==='carbon') c.color.setHex(0x3a3733); else if(kind==='fold') c.color.setHex(0xb9b2a2); return c; })); }
function shipMesh(S,kind,cut){
  const p=shipPlan(S,kind), look=p.look, mats=shipMats(look), at=n=>mats[shipKitArt().mats.findIndex(m=>m[0]===n)], G=new THREE.Group(), add=(g,m,x,y,z)=>{ const o=new THREE.Mesh(g,m); o.position.set(x||0,y||0,z||0); G.add(o); return o; }, round=(id,y,r,k,n,off)=>{ for(let i=0;i<n;i++){ const a=(i/n+(off||0))*Math.PI*2, o=add(shipGeo(id),mats,Math.cos(a)*r,y,Math.sin(a)*r); o.rotation.y=-a; o.scale.setScalar(k); } };
  const at_=p.parts.findIndex(q=>q[0]==='shield_1'); for(const q of cut==='home'?p.parts.slice(at_):cut==='rest'?p.parts.slice(0,at_):Array.isArray(cut)?cut.map(i=>p.parts[i]):p.parts){ const [id,y,w,h,over,to]=q, first=G.children.length, info=id==='shield_1'&&to?'air:'+to:shipInfoKey(id,look); 
    if(id==='neck'){ add(new THREE.CylinderGeometry(to,w,h,48),at('paint'),0,y+h/2); for(const [r,yy] of [[w,y+.03],[to,y+h-.03]]) add(new THREE.CylinderGeometry(r+.02,r+.02,.06,48),at('silver'),0,yy); }
    else if(id==='stripe') add(new THREE.CylinderGeometry(w*1.012,w*1.012,h,56,1,true),new THREE.MeshStandardMaterial({color:look.accent,roughness:.5,metalness:.1}),0,y);
    else if(id==='plate') add(new THREE.CylinderGeometry(w,w,h,40),at('grey'),0,y+h/2);
    else if(id==='posts'){ for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; add(new THREE.CylinderGeometry(.03,.03,h,8),at('silver'),Math.cos(a)*w,y+h*.5,Math.sin(a)*w); } }
    else if(id==='pack'){ const t=add(new THREE.TorusGeometry(w,h*.5,12,48),new THREE.MeshStandardMaterial({color:0xd8cfae,roughness:.85}),0,y); t.rotation.x=Math.PI/2; t.userData.info='air:fold'; }
    else if(id==='bottles') for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; add(shipGeo('gas'),mats,Math.cos(a)*to*.8,y,Math.sin(a)*to*.8).scale.setScalar(w); }
    else if(id==='jets') round('work_jets',y,w,h,4,.125); else if(id==='mast') round('mast',y,w,h,1,.8); else if(id==='flap') round('flap',y,w,h,1,.5);
    else if(id==='wings'||id==='atoms'){ const K=craftKitArt(); if(K){ const m=K.mats.map(craftMake); for(let i=0;i<2;i++){ const a=i*Math.PI, o=add(landGeo(K.parts[id==='wings'?'wing_big':'rtg']),m,Math.cos(a)*w,y,Math.sin(a)*w); o.rotation.y=-a; o.scale.setScalar(h); } } }
    else if(id==='load'){ const o=craftMesh(look.load,true,craftMats(partMat(look.load.mat))); o.position.y=y; G.add(o); }
    else { const o=add(shipGeo(id),id==='shield_1'&&to?shieldMats(mats,to):mats,0,y); o.scale.set(w,h,w); if(id==='shield_1'&&to==='fold'){ const t=new THREE.Mesh(new THREE.TorusGeometry(w*.9,w*.10,10,48),new THREE.MeshStandardMaterial({color:0xd8cfae,roughness:.85})); t.rotation.x=Math.PI/2; t.position.y=y-h*.1; t.userData.info='air:fold'; G.add(t); } if(over) o.rotation.x=Math.PI; }
    if(info) for(const o of G.children.slice(first)) if(!o.userData.info) o.userData.info=info;
  }
  G.userData={nozzle:p.mouth,flame:p.flame,burns:p.burns,size:p.len,top:p.top}; return G;
}
/* The lander on the nose, door to door; a robot lander stands on the stage that carries it. */
function shipCarry(G,S,half){
  const bot=S.lander.bot; if(S.rel&&!half&&releaseKitArt()&&landerKitArt()&&coverKitArt()){ const m=moonLanderMesh(S.lander.design||(bot?ROBOT_STOCK:LANDER_STOCK),''), z=landerSizes(S.lander.design,bot); legsFold(m,1); if(S.rel==='jets') jetsMesh(m,S.lander.design,relLiv(S)); if(bot){ const s=shipHold(G,S); m.position.y=G.userData.top+s.y; if(S.rel==='spin') G.userData.turn.position.y=0; const T=G.userData.turn, up=G.userData.top; m.position.y-=up; T.add(m); } else { const q=landerPort(S.lander.design); m.rotation.z=Math.PI; m.position.set(q.x,G.userData.top+q.y,0); G.add(m); } G.userData.size+=z.high-z.low; return G; } const m=moonLanderMesh(S.lander.design||(bot?ROBOT_STOCK:null),half), b=new THREE.Box3().setFromObject(m), over=!bot; if(over){ m.rotation.x=Math.PI; m.position.y=G.userData.top+b.max.y-.25; } else m.position.y=G.userData.top-b.min.y; G.add(m); G.userData.size+=b.max.y-b.min.y; return G;
}
let _stationTex=null;
function stationMesh(fid){
  const P=stationPlan(fid); if(!P) return null; const G=new THREE.Group(), I=new THREE.Group(), tex=_stationTex||(_stationTex=assembly3dModuleTextures({userData:{}})), fs=facilityState(fid), dead=i=>fs.gear?gearDead(fs,i):null, groups=[]; for(const n of P.spec.nodes){ const g=assembly3dModule(stationModuleDef(n.id)||stationModuleDef('can_std'),'station',tex,dead(n.index)); g.position.set(n.x,n.y,n.z); g.rotation.y=n.yaw||0; g.visible=!n.hidden; I.add(assembly3dNodeRoot(g,n,'station')); groups[n.index]=g; }
  const data={mode:'station',nodes:P.spec.nodes,groups,materials:assembly3dConnectionMaterials('station'),links:new THREE.Group()}; I.add(data.links); for(const n of data.nodes){ const p=data.nodes[n.parent]; if(n.hidden||!p||p.hidden) continue; const a=assembly3dPortPose(p,n.dockTargetPort||assembly3dFacingPort(data,p,n),'station'), b=assembly3dPortPose(n,n.dockOwnPort||assembly3dFacingPort(data,n,p),'station'), u=new THREE.Vector3(a.x,a.y,a.z), v=new THREE.Vector3(b.x,b.y,b.z), d=v.clone().sub(u); if(d.lengthSq()>1e-4) data.links.add(assembly3dLink(u,v,d.normalize(),'station',data.materials)); } assembly3dDeploySolar(data); I.traverse(o=>{ if(o.isSprite||o.name==='assemblyMarker') o.visible=false; }); /* the names and dots of the station page */
  I.position.set(-P.front.x*2,P.front.z*2,-(P.front.y||0)*2); I.rotation.x=Math.PI/2; I.scale.setScalar(2); G.add(I); if(shipKitArt()){ const S={body:DEFAULT_LIVERY.body,accent:DEFAULT_LIVERY.accent}, m=shipMats(S), t=new THREE.Mesh(shipGeo('tunnel_1'),m), o=new THREE.Mesh(shipGeo('port'),m); t.scale.set(1.3,P.nose-.25,1.3); o.position.y=P.nose; o.scale.setScalar(1.3); o.scale.y=1; if(outpostKitArt()){ t.geometry=new THREE.CylinderGeometry(.5,.5,1,36,4,true).translate(0,.5,0); t.material=assembly3dConnectionMaterials('station').shell; } /* OV-G8: in the same cloth as the modules */ G.add(t,o); } G.userData={size:P.len,top:P.nose,nozzle:-2}; return G;
}

/* Any craft on the map or in the orbit screen: a name for its looks, and the mesh. */
function hullLook(x,t){
  if(x.fell) return fellLook(x); // OV-E7a
  const site=String(x.id||'').startsWith('site:')&&x.id.slice(5); if(site&&x.kind==='station'){ const p=stationPlan(site); if(p) return {key:'site|'+site+JSON.stringify(p.spec.nodes.map(n=>[n.id,n.x,n.y,n.z,n.yaw,n.hidden])),size:p.len,make:()=>stationMesh(site)}; }
  if(x.craft&&x.craft.design&&craftKitArt()){ const c=x.craft, d=craftWithout(c.design,c.lost||[]), B=bodyOf(d.body), tall=B.topY, wide=B.wide+Math.max(0,...d.parts.filter(p=>p.on==='side').map(p=>(partOf(p.def)||{}).out||0)); return {key:'craft|'+JSON.stringify(d),size:Math.max(1.3,tall*1.4,wide*1.8),make:()=>{ const G=new THREE.Group(), m=craftMesh(d,true,craftMats(partMat(d.mat))); m.position.y=-tall/2; G.add(m); return G; }}; }
  const kind=x.kind, S=shipOf(x); if(/capsule|pod|tug/.test(kind)&&shipKitArt()){ const p=shipPlan(S,kind), P=x.rec&&moonOf(x.rec); const half=!S||!S.lander?null:S.lander.own?'':P?shipHalf(P,t):''; return {key:'ship|'+kind+'|'+half+'|'+JSON.stringify(S),size:p.len+(half==null?P&&pullWaits(P)?14:0:half?3:6),make:()=>{ const G=shipMesh(S,kind); if(half==null&&S&&S.lander&&S.lander.bot&&S.rel&&releaseKitArt()&&landerKitArt()&&coverKitArt()) shipHold(G,S); return half!=null?shipCarry(G,S,half):G; }}; }
  return {key:kind,size:kind==='station'?14:kind==='satellite'?11:9,make:()=>orbCraftMesh(kind)};
}
/* What of its lander a Moon flight has with it: all of it (''), the upper half ('top'), or none (null). */
function shipHalf(P,t){ if(farOf(P)){ const f=(...k)=>k.map(q=>P.ev.find(x=>x.k===q)).find(Boolean), d=f('part','down'), up=P.site&&f('climb'), go=f('leave'); return d&&t<d.t?'':up&&P.down&&t>=up.t&&go&&t<go.t?'top':null; } if(pullEv(P)&&t<pullEv(P).t) return null; const e=k=>(P.ev.find(x=>x.k===k)||{}).t, part=e('part'), leave=e('leave'), W=moonLanderWay(P); if(part==null) return e('land')!=null&&t<e('land')?'':null; if(t<part) return ''; return P.down&&W&&t>=W.end&&(leave==null||t<leave)?'top':null; }
/* How far to stand off to see all of it: in metres, and in km for the thing on the map with this name. */
const hullFar=x=>clampA(hullLook(x,ocNow()).size*3.4,4.4,170);
const hullNear=id=>{ const x=worldThings().find(q=>q.id===id); return x?hullFar(x)/1000:.04; };
