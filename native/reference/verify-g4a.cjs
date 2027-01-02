// Verify all originally captured SI geometry packages without Godot or canvas.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../godot/vehicles'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.ovdata'))),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(manifest.source,'01c229da6d460ff7797189dfcfc7f46462d09f23');
assert.deepEqual(manifest.cases.map(x=>x.id),['first_sat','asymmetric']);
for(const d of manifest.cases){
 const compressed=fs.readFileSync(path.join(root,d.id+'.ovvehicle')),raw=z.gunzipSync(compressed),p=JSON.parse(raw);
 assert.equal(hash(compressed),d.gzipSha256);assert.equal(hash(raw),d.sha256);
 assert.equal(p.visualScale,3);assert.equal(p.stages.length,2);assert.deepEqual(p.stages.map(s=>s.nozzles.length),[6,1]);
 assert(Math.abs(p.height-29.268290179963603)<1e-9&&Math.abs(p.split-16.388656776803288)<1e-9);
 const ids=new Set(p.parts.map(q=>q.id));assert.equal(ids.size,p.parts.length);
 assert.equal(p.parts.flatMap(q=>q.meshes).length,p.meshes.length);
 assert.equal(new Set(p.parts.flatMap(q=>q.meshes)).size,p.meshes.length);
 assert(p.layout.every(q=>p.parts.some(t=>t.id===q.uid&&t.stage===q.stage)));assert.equal(p.parts.filter(q=>q.half>=0).length,2);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const q of p.meshes){const b=Buffer.from(q.p,'base64'),n=Buffer.from(q.n,'base64'),uv=Buffer.from(q.uv,'base64'),ix=Buffer.from(q.i,'base64'),a=p.parts.find(x=>x.id===q.part).anchor;
  assert.equal(b.length,q.vertices*12);assert.equal(n.length,q.vertices*12);assert.equal(uv.length,q.vertices*8);assert.equal(ix.length,q.triangles*12);
  for(let i=0;i<b.length;i+=4){const k=i/4%3,v=b.readFloatLE(i)+a[k];assert(Number.isFinite(v));min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);}
  for(let i=0;i<ix.length;i+=4)assert(ix.readUInt32LE(i)<q.vertices);
 }
 for(let i=0;i<3;i++){assert(Math.abs(min[i]-p.baseBounds.min[i])<1e-5);assert(Math.abs(max[i]-p.baseBounds.max[i])<1e-5);}
 assert(Math.abs(p.stages.reduce((sum,s)=>sum+s.dry+s.prop,p.payload+p.hood)-p.launchMass)<1e-5);
 assert.equal(p.masses.length,12);assert(p.masses.every(m=>m.mass>0&&m.pitchInertia>0&&m.rollInertia>0));
 if(p.id==='asymmetric'){assert(p.extern.length===4&&p.masses[0].com[0]>.4);for(const e of p.extern){const a=p.parts.find(q=>q.id===e.uid+'_'+e.index);assert.deepEqual(a.anchor,e.anchor);assert.equal(a.stage,e.stage);assert.equal(a.attachmentMatrix.length,16);}}
 else assert.equal(p.extern.length,0);
 console.log(p.id,p.height.toFixed(3)+' m',p.launchMass.toFixed(3)+' kg',p.meshes.length+' surfaces',d.triangleCount+' triangles');
}
console.log('G4A_REFERENCE PASS');
