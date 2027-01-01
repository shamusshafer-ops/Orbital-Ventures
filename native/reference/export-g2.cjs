// Reuse the pinned game's own Blender mesh pack, part mounting, joint math,
// coordinate conversions and touchdown solver. No files in the source checkout change.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),cp=require('node:child_process'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [, , checkout, destination]=process.argv;
if(!checkout||!destination) throw Error('node export-g2.cjs <built 18016c8 checkout> <output directory>');
const root=path.resolve(checkout), out=path.resolve(destination), native=path.resolve(__dirname,'..');
const rev=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
assert.equal(rev,'18016c8d0e6d2724a927f78b3f1f420989c7c5b9');
const dirty=cp.execFileSync('git',['status','--porcelain','--','src','assets','vendor','build.js','tests'],{cwd:root,encoding:'utf8'});
assert.equal(dirty,'');
cp.execFileSync(process.execPath,['build.js','--check'],{cwd:root,stdio:'inherit'});
const read=p=>fs.readFileSync(path.join(root,p),'utf8'), hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(native,'evidence','18016c8','manifest.json')));
assert.equal(hash(fs.readFileSync(path.join(root,'orbital-ventures.html'))),manifest.htmlSha256);
const raws=manifest.cases.map(c=>{
 const bytes=z.gunzipSync(fs.readFileSync(path.join(native,'evidence','18016c8',c.name+'.gz')));
 assert.equal(hash(bytes),c.sha256);return JSON.parse(bytes).drop;
});
const source=read('build/game.js');
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'instrumentation anchor '+a);return s.replace(a,b)};
let game=replace(source,'const press=(q,j,r,d,N,rock)=>{ on++;','const press=(q,j,r,d,N,rock)=>{ __press(S.t,j,ocMix(B.c,r,1),d); on++;');
game=replace(game,'S.over={grade,why,...(T.fold?','__lastBody=structuredClone(B); S.over={grade,why,...(T.fold?');
const kit=read('assets/lander-kit.js');
const body=`
newGame();
const parts=landerKitArt().parts, mats=landerKitArt().mats.map(([name,r,g,b,rough,metal])=>({name,color:[r,g,b],rough:Math.max(.45,rough),metal:metal*.35}));
const design=raws[0].config.design, low=landerFacts(design).low||0, mounts=[];
for(const [name,def] of [['descent',design.base],['ascent',design.cabin],['bell','bell']]) mounts.push({name,def,M:new THREE.Matrix4().makeTranslation(0,-low,0)});
for(const p of design.parts) for(let i=0;i<p.n;i++){
 const a=(p.a+360*i/p.n)%360,t=a*Math.PI/180,s=landerSkin(design,p.on,a,p.y),r=p.on==='deck'?p.y:s;
 mounts.push({name:p.def+'_'+p.uid+'_'+i,def:p.def,M:new THREE.Matrix4().makeRotationY(-t).setPosition(r*Math.cos(t),(p.on==='deck'?s:p.y)-low,r*Math.sin(t)),ladder:p.def==='ladder'?ladderLeg(design,a):null});
}
const unique=Object.fromEntries([...new Set(mounts.map(p=>p.def))].map(k=>[k,parts[k]]));
const poses=[0,1,.5], instances=mounts.map(p=>({name:p.name,def:p.def,poses:poses.map(k=>{
 const j=parts[p.def].j;
 const turns=j?.k==='leg'?legTurns(j,k):j?.k==='ladder'?ladderTurns(j,k,p.ladder):[new THREE.Matrix4()];
 return turns.map(t=>p.M.clone().multiply(t).toArray());
})}));
let maxVertexError=0;
for(let f=0;f<poses.length;f++){
 const geos=landerGeos(design,low);
 geos.forEach(([name,g],i)=>{
  if(name!==instances[i].name)throw Error('part order');
  legPose(g,poses[f]);
  const src=new Int16Array(LAND_BYTES(parts[instances[i].def].p)), n=new Int8Array(LAND_BYTES(parts[instances[i].def].n)), actual=g.attributes.position;
  for(let a=0;a<actual.count;a++){
   const matrices=instances[i].poses[f],m=new THREE.Matrix4().fromArray(matrices[n[4*a+3]]||matrices[0]), p=new THREE.Vector3(src[3*a]/2000,src[3*a+1]/2000,src[3*a+2]/2000).applyMatrix4(m);
   maxVertexError=Math.max(maxVertexError,p.distanceTo(new THREE.Vector3().fromBufferAttribute(actual,a)));
  }
 });
}
if(maxVertexError>.00001)throw Error('Mesh transform mismatch '+maxVertexError);
const conv=p=>[p[0],p[2],-p[1]]; // ENU -> Godot/Three (east, up, south), proper rotation
function derive(d){
 const b=d.body,K=structuredClone(d.config), patch=d.patch, S=structuredClone(d.trace[0]), frames=[], first=[], active=new Set();

 const save=(s,B)=>{
  const T=touchShape(K,s), [E,N,U]=groundEast(b,patch.at,s.t), loc=v=>[ocDot(v,E),ocDot(v,N),ocDot(v,U)];
  let x,y,o,v,c;
  if(B){x=B.x;y=B.y; o=ocLess(B.c,touchOut(B,touchZ(B),T.com)); c=B.c;v=B.v;}
  else {y=loc(s.nose);[x]=touchAxes(y,loc(s.way||groundFront(b,ocUnit(s.p))));const u=loc(ocUnit(s.p));o=[u[0]/u[2]*groundR(b),u[1]/u[2]*groundR(b),ocLen(s.p)-groundR(b)-patch.base]; c=ocMix(o,touchOut({x,y},ocCross(x,y),T.com),1); v=loc(ocLess(s.v,groundWind(b,s.p)));}
  const z=ocCross(x,y), points=T.P.map((q,j)=>{
   const broken=!!(q.foot&&B?.broke.includes(j)), p=broken?[q.p[0],q.p[1]+TOUCH_SHORT,q.p[2]]:q.p;
   const w=ocMix(o,touchOut({x,y},z,p),1);
   return {at:conv(w),gap:w[2]-touchHigh(b,patch,w[0],w[1]),broken};
  });
  frames.push({t:s.t-d.epoch,o:conv(o),x:conv(x),y:conv(y),z:conv(z),com:conv(c),v:conv(v),fuel:s.fuel,fold:T.fold,tilt:Math.acos(clampA(y[2],-1,1))*180/Math.PI,points,active:[...active].sort((a,b)=>a-b)});
 };
 __press=(t,j,p,depth)=>{active.add(j);if(depth>1e-6&&!first.some(e=>e.index===j))first.push({t:t-d.epoch,index:j,at:conv(p),depth});};
 save(S,null);
 for(let i=0;i<d.calls.length;i++){
  const {dt,control}=d.calls[i];active.clear();__lastBody=null;groundMove(b,K,S,d.controls[control],dt);
  if(JSON.stringify(S)!==JSON.stringify(d.trace[i+1]))throw Error(d.id+' trace differs at '+i);
  save(S,S.body||__lastBody);
 }
 return {id:d.id,mode:d.withMap?'map':'fallback',frames,first,events:d.events,patch:d.patch,outcome:d.outcome,shape:d.initialShape};
}
const cases=[];
for(const d of raws){
 if(d.withMap) new Function('window',mapSource)(window); else delete window.__OV_GROUND_MAPS__; // map cache handled below
 if(!!mapOf(d.body)!==d.withMap)throw Error('Map mode mismatch');
 cases.push(derive(d));
}
return {mats,unique,instances,cases,maxVertexError,low};
`;
// Each map mode gets a fresh process/scope because the production map decoder caches maps.
const run=mode=>{
 const f=new Function('require','raws','mapSource','__press','__lastBody',[
 read('tests/harness.js'),read('vendor/three.min.js'),'global.THREE=__OV_THREE__;',game,kit,body
 ].join('\n'));
 return f(require,raws.filter(d=>d.withMap===mode),read('assets/ground-map-moon.js'),()=>{},null);
};
const a=run(true), b=run(false);
assert.deepEqual(a.instances,b.instances);assert.deepEqual(a.mats,b.mats);
fs.mkdirSync(out,{recursive:true});
const rounded=(k,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v;
const write=(name,obj)=>fs.writeFileSync(path.join(out,name),z.gzipSync(JSON.stringify(obj,rounded),{level:9}));
for(const [k,v] of Object.entries(a.unique))write(k+'.ovpart',v);
for(const d of [...a.cases,...b.cases])write(d.mode+'-'+d.id+'.ovtrace',d);
const summary={schema:1,source:rev,kitSha256:hash(Buffer.from(kit)),maxVertexError:Math.max(a.maxVertexError,b.maxVertexError),mats:a.mats,instances:a.instances,low:a.low,cases:[...a.cases,...b.cases].map(d=>({id:d.id,mode:d.mode,frames:d.frames.length,first:d.first,outcome:d.outcome}))};
fs.writeFileSync(path.join(out,'index.ovdata'),JSON.stringify(summary,(k,v)=>typeof v==='number'&&k!=='maxVertexError'?Math.round(v*1e9)/1e9:v)+'\n');
console.log('Mesh verification max error (m)',summary.maxVertexError);
for(const d of summary.cases)console.log(d.mode,d.id,d.frames,d.first[0]);
