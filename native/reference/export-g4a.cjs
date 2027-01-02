// Export native inspection fixtures from the real current hangar/launch drawing.
// Usage: node export-g4a.cjs <clean pinned checkout> <new output dir> [design.json]
// @napi-rs/canvas is used ONLY to render the original game's canvas textures in Node.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [checkout,destination,designPath]=process.argv.slice(2);
if(!checkout||!destination)throw Error('checkout and output required');
const root=path.resolve(checkout),out=path.resolve(destination),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const rev=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
assert.equal(rev,'01c229da6d460ff7797189dfcfc7f46462d09f23');
assert.equal(cp.execFileSync('git',['status','--porcelain','--','src','assets','vendor','build.js','tests'],{cwd:root,encoding:'utf8'}).trim(),'');
assert(!fs.existsSync(out)||fs.readdirSync(out).length===0,'use an empty output directory');
cp.execFileSync(process.execPath,['build.js','--check'],{cwd:root,stdio:'inherit'});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const kit=['fairing-kit','rocket-kit','craft-kit','release-kit','lander-kit','ship-kit'].map(k=>read('assets/'+k+'.js')).join('\n');
const body=String.raw`
const assert=require('node:assert/strict'), {createCanvas}=require('@napi-rs/canvas');
const standard={stages:[{eng:'kerolox_mk1',count:6,prop:95},{eng:'hyper_storable',count:1,prop:14}]};
newGame('engineer');hideModal();RESEARCH.forEach(r=>state.research[r.id]=true);for(const e in ENGINES)state.unlocked[e]=true;
state.money=900;state.rep=500;state.padLevel=9;state.launchPolicy='bold';MISSIONS.forEach(m=>{if(m.id!=='first_sat')state.completed[m.id]=true;});state.activeMission='first_sat';state.company='Orbital Ventures';
state.stages=(design?.stages||standard.stages).map(s=>({eng:s.eng,count:s.count,prop:s.prop,...(s.dia!=null?{dia:s.dia}:null)}));
assert.equal(state.stages.length,2);for(const s of state.stages)assert(ENGINES[s.eng]&&!ENGINES[s.eng].solid&&Number.isInteger(s.count)&&s.count>=1&&s.count<=8&&Number.isFinite(s.prop)&&s.prop>0&&s.prop<=1000&&(!s.dia||s.dia>=.7&&s.dia<=1.4),'unsupported stage');
state.boosters={count:0,prop:0,eng:'solid_srb'};state.outside=null;state.build=null;
if(design?.livery)state.livery={...defaultLivery(),...Object.fromEntries(['body','accent','nose'].filter(k=>/^#[0-9a-f]{6}$/i.test(design.livery[k])).map(k=>[k,design.livery[k]]))};
if(variant&&!design){
 const l=outLayout(curMission()), H=l.hulls, parts=[];
 // Use actual editor placement rules to make a deliberately asymmetric and physically valid test design.
 for(const [def,st,n,k] of [['tank_small',0,1,1.5],['vernier',0,2,1],['recorder',1,1,.8]]){
  let found=null;
  for(const y of [.5,.75,.25,.9,.1])for(const a of [0,30,60,90,120,150,180,210,240,270,300,330]){if(found)continue;const p={uid:'external'+parts.length,def,st,a,y,n,k};p.y=outYs(p,l);if(!outRefuses(parts,p,H))found=p;}
  assert(found,'could not place '+def);parts.push(found);
 }
 state.outside={parts};
}
if(design?.outside){
 const l=outLayout(curMission()),parts=[];
 assert(Array.isArray(design.outside.parts)&&design.outside.parts.length<=48);
 for(const [i,q] of design.outside.parts.entries()){
  const p={uid:'external'+i,def:q.def,st:q.st,a:q.a,y:q.y,n:q.n,k:q.k};
  assert(OUT_PARTS[p.def]&&!OUT_PARTS[p.def].drop&&Number.isInteger(p.st)&&p.st>=0&&p.st<2&&Number.isInteger(p.n)&&p.n>=1&&p.n<=8&&[p.a,p.y,p.k].every(Number.isFinite)&&p.a>=0&&p.a<360&&p.y>=0&&p.y<=1&&p.k>=.5&&p.k<=1.6,'unsupported external part');
  p.y=outYs(p,l); assert(!outRefuses(parts,p,l.hulls),'invalid attachment: '+p.def);parts.push(p);
 } state.outside={parts};
}
const m=curMission(), v=computeVehicle(), phys=flightPhysicsSpec(m,v,{}), body=phys.body, fm=fmVehicleOf(phys), source=cape3dCurrentVehicleSpec();
assert(m.id==='first_sat'&&body&&body.hulls.length===2&&source.stages.length===2&&!source.boosters&&!source.transferProp&&!source.crewed,'unsupported launch stack');
source.build=buildPlain(vehicleBuild(source));
const layout=vehicleLayout(source);assert(layout.items.every(t=>/^k\d+$/.test(t.uid)),'stable graph ids');
const oldCreate=document.createElement;document.createElement=function(tag){return tag==='canvas'?createCanvas(512,512):oldCreate.call(document,tag);};
const bell=hangarBellAt,oldDraw=HANGAR_PART_DRAW.engine,nozzleData=[];let drawing=null;
hangarBellAt=function(b,P,x,y,z,r,id){if(drawing)nozzleData.push({uid:drawing.uid,engine:id,at:[x,y+drawing.y,z],direction:[0,-1,0],radius:r});return bell(b,P,x,y,z,r,id);};
HANGAR_PART_DRAW.engine=function(b,P,t){drawing=t;try{return oldDraw(b,P,t);}finally{drawing=null;}};
let g;try{g=cape3dVehicleMesh(source);}finally{hangarBellAt=bell;HANGAR_PART_DRAW.engine=oldDraw;}
g.updateMatrixWorld(true);const U=VEHICLE_SCALE;assert.equal(U,3);
const stages=g.userData.stageGroups.map((s,i)=>({index:i,kind:s.kind,engine:s.engine,base:s.baseY/U,browserTop:s.topY/U,thrustSL:fm.stages[i].thrustSL,thrustVac:fm.stages[i].thrustVac,prop:fm.stages[i].prop,dry:fm.stages[i].dry,ispSL:fm.stages[i].ispSL,ispVac:fm.stages[i].ispVac,diameter:phys.stages[i].diameterM,swing:body.hulls[i].swing,throttleMin:engineThrottleMin(s.engine),steering:steerParts(body,i),steeringText:steerWith(m,i),nozzles:[]}));
const hasAncestor=(o,a)=>{while(o){if(o===a)return true;o=o.parent;}return false;};
const meshes=[],parts=new Map(),materials=[],textures=[],texByImage=new Map(),matMap=new Map(),bounds=new THREE.Box3(),point=new THREE.Vector3(),norm=new THREE.Vector3(),matrix=new THREE.Matrix4();
const pack=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
function material(mat){
 if(matMap.has(mat))return matMap.get(mat);let texture=-1,repeat=[1,1],offset=[0,0],flip=false;
 if(mat.map){const image=mat.map.image;assert(image&&image.toBuffer,'non-canvas texture unsupported');if(!texByImage.has(image)){texByImage.set(image,textures.length);textures.push(image.toBuffer('image/png').toString('base64'));}texture=texByImage.get(image);repeat=mat.map.repeat.toArray();offset=mat.map.offset.toArray();flip=mat.map.flipY;
  assert(!mat.map.rotation,'rotated texture unsupported');}
 const i=materials.length;matMap.set(mat,i);materials.push({color:'#'+mat.color.getHexString(),rough:mat.roughness??.6,metal:mat.metalness??0,double:mat.side===THREE.DoubleSide,texture,repeat,offset,flip});return i;
}
g.traverse(o=>{
 if(!o.isMesh)return;
 const stage=g.userData.stageGroups.findIndex(s=>hasAncestor(o,s.group));assert(stage>=0,'unassigned mesh');
 const half=g.userData.fairing?.halves.findIndex(h=>hasAncestor(o,h))??-1;let p=o;
 while(p.parent&&p.parent!==g&&!p.userData.uid&&!p.userData.out&&!p.name.match(/^cape3d_payload$|^cape3d_fairing_half_/))p=p.parent;
 const id=half>=0?'fairing'+half:p.userData.uid||p.userData.out&&p.userData.out+'_'+p.userData.outAt||p.name==='cape3d_payload'&&'payload'||'fairing_tail';
 const kind=half>=0?'fairing':p.userData.out?'external':layout.items.find(t=>t.uid===id)?.kind||id;
 const item=layout.items.find(t=>t.uid===id);
 if(!parts.has(id)){
  const anchor=p.getWorldPosition(new THREE.Vector3()).multiplyScalar(1/U).toArray();
  const t=p.matrixWorld.toArray().map((x,i)=>i===15?x:x/U);
  parts.set(id,{id,stage,kind,def:item?.defId||p.userData.info||kind,label:item?.name||p.userData.info?.replace('rocket:','')||kind,anchor,matrix:t,half,meshes:[]});
 }
 const part=parts.get(id);assert.equal(part.stage,stage);const geom=o.geometry,position=geom.attributes.position,normal=geom.attributes.normal,uv=geom.attributes.uv,idx=geom.index;
 assert(position&&normal);const nm=new THREE.Matrix3().getNormalMatrix(o.matrixWorld);const mats=Array.isArray(o.material)?o.material:[o.material],groups=Array.isArray(o.material)?geom.groups:[{start:0,count:idx?idx.count:position.count,materialIndex:0}];
 for(const gr of groups){
  const mat=mats[gr.materialIndex];assert(mat&&gr.count%3===0);const matIndex=material(mat),ma=materials[matIndex], seen=new Map(),pos=[],nor=[],tex=[],indices=[];
  const vertex=k=>{if(seen.has(k))return seen.get(k);const j=pos.length/3;seen.set(k,j);point.fromBufferAttribute(position,k).applyMatrix4(o.matrixWorld).multiplyScalar(1/U);bounds.expandByPoint(point);const q=point.clone().sub(new THREE.Vector3(...part.anchor));pos.push(...q.toArray());norm.fromBufferAttribute(normal,k).applyMatrix3(nm).normalize();nor.push(...norm.toArray());let u=uv?uv.getX(k):0,v=uv?uv.getY(k):0;u=u*ma.repeat[0]+ma.offset[0];v=v*ma.repeat[1]+ma.offset[1];tex.push(u,ma.flip?1-v:v);return j;};
  for(let k=gr.start;k<gr.start+gr.count;k+=3){const q=[k,k+1,k+2].map(j=>vertex(idx?idx.getX(j):j));indices.push(q[0],q[2],q[1]);}
  const n=pos.length/3;assert(n&&n<500000);
  const data={part:id,material:matIndex,vertices:n,triangles:indices.length/3,p:pack(Float32Array.from(pos)),n:pack(Float32Array.from(nor)),uv:pack(Float32Array.from(tex)),i:pack(Uint32Array.from(indices))};part.meshes.push(meshes.length);meshes.push(data);
 }
});
for(const q of nozzleData){const p=parts.get(q.uid);assert(p&&p.kind==='engine');stages[p.stage].nozzles.push(q);}
stages.forEach((s,i)=>{assert.equal(s.nozzles.length,source.stages[i].count);const actual=s.nozzles[0].at[1];assert(Math.abs(actual-s.base)<1e-6,'nozzle base');});
const stageItems=layout.items.map(t=>({uid:t.uid,defId:t.defId,kind:t.kind,stage:parts.get(t.uid)?.stage,y:t.y,h:t.h,r0:t.r0,r1:t.r1,engine:t.eng,prop:t.prop,count:t.count}));
assert(stageItems.every(t=>t.stage!=null));
const extern=outSpread(source.outside?.parts||[],layout.hulls).map((q,i)=>({uid:q.p.uid,index:i,def:q.p.def,stage:q.p.st,angle:q.a,anchor:[q.r*Math.cos(q.a*Math.PI/180),q.Y,q.r*Math.sin(q.a*Math.PI/180)],massCenter:[q.x,q.Y,q.z],dry:outShell(q)*1000,fuel:outFuel(q)*1000,scale:q.s}));
// External kit vertices were pre-transformed by outGeo. Restore a useful
// attachment pivot without moving the actual geometry; keep mount orientation/scale.
for(const e of extern){const part=parts.get(e.uid+'_'+e.index);assert(part&&part.stage===e.stage,'external ownership');const M=new THREE.Matrix4().makeRotationY(-e.angle*Math.PI/180).scale(new THREE.Vector3(e.scale,e.scale,e.scale)).setPosition(...e.anchor);part.attachmentMatrix=M.toArray();part.anchor=e.anchor;
 for(const j of part.meshes){const q=meshes[j],a=Buffer.from(q.p,'base64');for(let k=0;k<a.length;k+=4)a.writeFloatLE(a.readFloatLE(k)-e.anchor[(k/4)%3],k);q.p=a.toString('base64');}
}
const masses=stages.flatMap(s=>[1,.5,0].flatMap(f=>[true,false].map(hood=>{const left=f*s.prop,M=fbMass(fm,body,s.index,left,0,hood?fm.fairing?.mass||0:0,false,false);
 return {stage:s.index,fraction:f,hood,left,mass:M.m,com:[-M.y,M.h,M.z],pitchInertia:M.I,rollInertia:M.R};})));
assert(Math.abs(masses[0].mass-phys.liftoff*1000)<1e-5);
const radius=layout.R, height=layout.height, split=stages[1].base, ring=stageItems.find(p=>p.kind==='ring');
assert(ring&&ring.stage===0&&Math.abs(split-ring.y-ring.h)<1e-6,'ring belongs to lower stage');
assert(Math.abs(g.userData.fullHeight/U-height)<1e-7&&Math.abs(g.userData.maxRadius/U-radius)<1e-7);
assert(Math.abs(bounds.min.y)<.03&&Math.abs(bounds.max.y-height)<.1,'physical vertical bounds');
return {schema:1,id:design?'custom':variant?'asymmetric':'first_sat',name:design?String(design.name||'Custom test design').slice(0,70):variant?'Asymmetric equipment test':'First satellite · two stages',source:revision,mission:m.id,visualScale:U,units:'SI; metres, kg, N, seconds, radians',model:'original browser hangar in SI; texture canvas rendered in Node',height,radius,split,baseBounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},build:source.build,design:{stages:source.stages,outside:source.outside,livery:source.livery},layout:stageItems,extern,physics:phys,fm,body,stages,parts:[...parts.values()],materials,textures,meshes,masses,payload:fm.payload,hood:fm.fairing?.mass||0,launchMass:phys.liftoff*1000,twr:v.twr};
`;
const build=read('build/game.js'), harness=read('tests/harness.js'), three=read('vendor/three.min.js');
const compile=()=>new Function('require','variant','design','revision',[harness,three,'global.THREE=__OV_THREE__;',build,kit,body].join('\n'));
const outputs=designPath?[[false,JSON.parse(fs.readFileSync(designPath,'utf8'))]]:[[false,null],[true,null]];
fs.mkdirSync(out,{recursive:true});const report={schema:1,source:rev,htmlSha256:hash(fs.readFileSync(path.join(root,'orbital-ventures.html'))),cases:[]};
for(const [variant,design] of outputs){const data=compile()(require,variant,design,rev), bytes=Buffer.from(JSON.stringify(data)),name=data.id+'.ovvehicle',packed=z.gzipSync(bytes,{level:9});fs.writeFileSync(path.join(out,name),packed);const {meshes,textures,materials,parts,...summary}=data;report.cases.push({...summary,meshCount:meshes.length,triangleCount:meshes.reduce((n,q)=>n+q.triangles,0),vertexCount:meshes.reduce((n,q)=>n+q.vertices,0),textureCount:textures.length,parts:parts.map(({meshes,...q})=>({...q,surfaces:meshes.length})),sha256:hash(bytes),gzipSha256:hash(packed)});console.log(name,data.height,data.launchMass,data.masses[0].com,meshes.length,'surfaces',packed.length,'bytes');}
fs.writeFileSync(path.join(out,'manifest.ovdata'),JSON.stringify(report,null,2)+'\n');
