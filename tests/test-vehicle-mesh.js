// OV-W8 — the rocket on the pad and in flight is the one drawn in the hangar: same parts, same sizes, same paint. Built here with the real Three.js.
let pass=0, fail=0; const check=(n,c,x)=>{ if(c) pass++; else { fail++; console.log('FAIL: '+n+(x===undefined?'':' '+JSON.stringify(x).slice(0,400))); } };
globalThis.THREE=new Function(require('fs').readFileSync(require('path').join(process.cwd(),'vendor/three.min.js'),'utf8')+';return __OV_THREE__;')(); cape3dHullTexture=()=>null; cape3dCorrugationTexture=()=>null; cape3dPlumeTexture=()=>null;
for(const k of ['rocket','fairing','release','lander','craft']) new Function('window','atob',require('fs').readFileSync(require('path').join(process.cwd(),'assets',k+'-kit.js'),'utf8'))(window,globalThis.atob);
const near=(a,b,e)=>Math.abs(a-b)<=(e||1e-6), U=VEHICLE_SCALE, job=id=>{ newGame('engineer'); hideModal(); state.activeMission=id; }, pair=[{prop:30,count:2,dia:1.2,eng:'kerolox_mk1'},{prop:8,count:1,dia:1,eng:'hydrolox_up'}];
const benchLay=()=>hangarLayout(benchBuild(),hangarDress()), shape=l=>l.items.map(t=>[t.kind,+t.y.toFixed(4),+t.h.toFixed(4),+(t.r0||0).toFixed(4),+(t.r1||0).toFixed(4)]);
const same=n=>{ const a=shape(benchLay()), b=shape(vehicleLayout(cape3dCurrentVehicleSpec())); check(n,JSON.stringify(a)===JSON.stringify(b),[a,b]); };

/* the same rocket as in the hangar */
job('first_sat'); state.stages=pair.map(s=>({...s})); same('a two-stage rocket has the hangar’s parts at the hangar’s sizes');
state.boosters={count:3,prop:9,eng:'solid_castor'}; same('…with strap-ons'); state.parts.fairing='none'; same('…with no cover'); state.parts.fairing='standard'; state.boosters={count:0,prop:0,eng:null};
job('crew_orbit'); state.stages=pair.map(s=>({...s})); same('…with a crew'); job('reach_space'); same('…and the first small one');

/* what the flight takes apart */
job('first_sat'); state.stages=pair.map(s=>({...s})); state.boosters={count:2,prop:9,eng:'solid_castor'}; const v=cape3dCurrentVehicleSpec(), g=cape3dVehicleMesh(v), u=g.userData, l=vehicleLayout(v), S=u.stageGroups;
check('one group for each stage, and one for the strap-ons',S.length===2&&S.every(s=>s.kind==='stage'&&s.group.parent===g)&&u.boosterGroup.parent===g&&u.boosterCount===2&&u.boosterSolid===true); check('the flight takes it for its own rocket',cape3dRocketMatchesVehicle(g,v));
const eng=l.items.filter(t=>t.kind==='engine'||t.kind==='solid').map(t=>t.y).sort((a,b)=>a-b); check('each stage starts at the foot of its engines',S.every((s,i)=>near(s.baseY,eng[i]*U)),[S.map(s=>s.baseY),eng]); check('stages stand on each other, with room for the ring',S[1].baseY>=S[0].topY&&S[1].baseY-S[0].topY<4*S[0].radius);
check('they know their engines and width',S[0].engines===2&&S[0].engine==='kerolox_mk1'&&S[1].engine==='hydrolox_up'&&S[0].radius>S[1].radius); check('the flame starts where the engine ends',Math.abs(u.nozzleY)<.1); check('each stage has its own hot nozzle',u.hotBells.length===2&&u.hotBells[0]!==u.hotBells[1]&&u.hotBells.every(m=>m.emissiveIntensity===0));
const size=new THREE.Box3().setFromObject(g); check('it is one scale of the hangar’s',near(size.max.y,l.height*U,1.5)&&near(size.min.y,0,1.5)&&near(u.fullHeight,l.height*U),[size.max.y,l.height*U,size.min.y]);
const ring=l.items.find(t=>t.kind==='ring'), at=s=>s.at.children.some(p=>near(p.position.y,ring.y)); check('the ring leaves with the stage below it',at(S[0])&&!at(S[1]),[ring.y,S.map(s=>s.at.children.map(p=>p.position.y))]);

/* the cover */
check('the cover is two halves on the top stage, with a load under it',u.fairing&&u.fairing.halves.length===2&&!!S[1].group.getObjectByName('cape3d_payload')&&S[1].group.getObjectByName('cape3d_fairing')===u.fairing.group); { const f=new THREE.Box3().setFromObject(u.fairing.group), p=new THREE.Box3().setFromObject(S[1].group.getObjectByName('cape3d_payload')); check('the load fits inside it',f.containsBox(p),[f,p]); }
job('reach_space'); check('a small rocket’s cover opens too',!!cape3dVehicleMesh(cape3dCurrentVehicleSpec()).userData.fairing); check('a crew has none',(job('crew_orbit'),!cape3dVehicleMesh(cape3dCurrentVehicleSpec()).userData.fairing));

/* paint, outside parts and tanks that drop */
{ const c=Object.assign({},v,{livery:Object.assign(defaultLivery(),{body:'#112233',accent:'#445566'})}), seen=new Set(); cape3dVehicleMesh(c).traverse(o=>{ if(o.material&&o.material.color) seen.add(o.material.color.getHexString()); }); check('it wears its own paint, not the bench’s',seen.has('445566')&&curLivery().accent!=='#445566',[...seen]); }
{ const plain=cape3dVehicleMesh(Object.assign({},v,{boosters:null,outside:null})), def=Object.keys(OUT_PARTS).find(k=>OUT_PARTS[k].drop); if(outKit()&&def){ const r=cape3dVehicleMesh(Object.assign({},v,{boosters:null,outside:{parts:[{uid:'o1',def,st:0,a:0,y:0,n:2,k:1}]}})), s=r.userData.stageGroups[0]; check('drop tanks can leave on their own',s.drops&&s.drops.parent===s.group&&!plain.userData.stageGroups[0].drops); const world=new THREE.Group(), q={trajectory:{points:[{t:0,xKm:0,altitudeKm:20,vx:500,vy:500},{t:9,xKm:4.5,altitudeKm:24.5,vx:500,vy:500}],stageEvents:[{t:1,kind:'tank',index:0},{t:2,kind:'stage',index:0}],fairing:null},t:3,phase:'ascent'}; world.add(r); r.position.set(1500,21500,0); sepUpdate(world,r,q,new THREE.Vector3(),false,0); check('they do in flight, and so does the stage',s.group.parent===world&&s.drops.children.length===0&&world.userData.stageDebris.length===3,world.userData.stageDebris.length); cape3dResetStaging(r); check('and are back for the next flight',s.group.parent===r&&s.drops.parent===s.group&&s.drops.children.length===2&&near(s.drops.scale.x,U)&&near(s.drops.children[0].scale.x,1,1e-4)); } }

/* orders keep how it was put together */
job('first_sat'); state.stages=pair.map(s=>({...s})); check('an ordinary rocket has nothing more to keep',(benchBuild(),queueSpecSnapshot(curMission()).build===null));
{ const b=benchClone(benchBuild()), nose=newPartUid(); b.parts.push({uid:nose,defId:'nosecone',x:0,y:0,rot:0,sym:1}); b.links.push({parent:b.root,parentNode:'top',child:nose,childNode:'bot'}); _benchBuild=b; state.build=b; const s=queueSpecSnapshot(curMission()); check('one of your own arrangement is kept',!!(s.build&&s.build.parts.some(p=>p.defId==='nosecone'))); same('…and looks as it did in the hangar');
  const rec=makeOrderRecord({id:'t',name:'V',missionId:'first_sat',spec:s,units:1,monthsTotal:1,monthsLeft:0,status:'fulfilled'}), was=shape(benchLay()); state.stages=[{prop:3,count:1,dia:1,eng:'a4'}]; check('the pad draws the order, whatever is on the bench now',JSON.stringify(shape(vehicleLayout(capeVehicleOf(rec))))===JSON.stringify(was)); loadOrderSpec(rec.spec); check('loading the order brings it back',JSON.stringify(shape(benchLay()))===JSON.stringify(was)); check('a stale arrangement is not used',!vehicleBuild({stages:pair.slice(0,1),build:s.build}).parts.some(p=>p.defId==='nosecone')); }

/* every piece stands on the rocket: a part drawn off to the side is a lost part */
{ const src=dress=>Object.assign({stages:pair.map(s=>({...s}))},dress), wide=g=>{ g.updateMatrixWorld(true); const b=new THREE.Box3().setFromObject(g); return Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z); }, bare=wide(cape3dVehicleMesh(cape3dFlightVehicleSpec(src({fairing:'none'}))));
  for(const [n,d] of [['a crew and its tower',{crewed:true,tower:true}],['a crew without',{crewed:true}],['the usual cover',{}]]) check(n+': nothing hangs beside it',wide(cape3dVehicleMesh(cape3dFlightVehicleSpec(src(d))))<bare*1.35,[wide(cape3dVehicleMesh(cape3dFlightVehicleSpec(src(d)))),bare]); }

/* it must not be swapped for another at ignition */
for(const id of ['first_sat','crew_orbit','luna_landing','sample_return'].filter(i=>missionById(i))){ job(id); for(const r of RESEARCH) state.research[r.id]=true; state.stages=pair.map(s=>({...s})); const m=curMission(), sp=buildDepartSpec(m,m.crew>0,3,0), k=cape3dVehicleVisualKey(sp), t={padDur:1000,ascentDur:7200,cruiseDur:4800,totalDur:14200};
  check(id+': the flight shows the rocket from the pad',[500,3000,9000].every(x=>cape3dVehicleVisualKey(flight3dPresentationSnapshot(sp,t,x))===k)); check(id+': the pad shows the rocket on the bench',cape3dVehicleVisualKey(capeVehicleOf({kind:'',missionId:id,spec:queueSpecSnapshot(m)}))===cape3dVehicleVisualKey(cape3dCurrentVehicleSpec()),[capeVehicleOf({missionId:id,spec:queueSpecSnapshot(m)}),cape3dCurrentVehicleSpec()]);
  const top=cape3dPostAscentVehicleSpec(sp), r=cape3dVehicleMesh(top); check(id+': only the top stage goes on',r.userData.coreStageCount===1&&r.userData.stageGroups[0].engine==='hydrolox_up'&&!r.userData.fairing&&cape3dRocketMatchesVehicle(r,top)); }
check('saves say so',SAVE_VERSION>=122);
console.log(`${pass}/${pass+fail} checks passed`); process.exit(fail?1:0);
