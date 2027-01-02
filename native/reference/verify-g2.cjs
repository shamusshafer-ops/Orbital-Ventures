// Cross-check derived poses against G1's independently saved state and report
// inherited geometry differences. Run from any directory, with Node alone.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const native=path.resolve(__dirname,'..'),root=path.join(native,'godot','replay');
const read=(name,base=root)=>JSON.parse(fs.readFileSync(path.join(base,name)));
const packed=(name,base=root)=>JSON.parse(z.gunzipSync(fs.readFileSync(path.join(base,name))));
const index=read('index.ovdata'),manifest=read('manifest.json',path.join(native,'evidence','18016c8'));
assert.equal(index.source,manifest.revision);assert(index.maxVertexError<.00001);
const err=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])), conv=a=>[a[0],a[2],-a[1]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mul=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);
const part=packed('leg_std.ovpart'),pos=Buffer.from(part.p,'base64'),norm=Buffer.from(part.n,'base64');
const feet=[];for(let i=0;i<norm.length/4;i++)if(norm[4*i+3]===3)feet.push([0,1,2].map(j=>pos.readInt16LE(i*6+j*2)/2000));
const center=[0,1,2].map(i=>{const vals=feet.map(p=>p[i]),min=Math.min(...vals);return i===1?min:(min+Math.max(...vals))/2;});
const report={schema:1,source:index.source,kitSha256:index.kitSha256,vertexErrorMeters:index.maxVertexError,cases:[]};
for(const c of manifest.cases){
 const bytes=z.gunzipSync(fs.readFileSync(path.join(native,'evidence','18016c8',c.name+'.gz')));
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),c.sha256);
 const {drop:d}=JSON.parse(bytes),p=packed(c.mode+'-'+c.id+'.ovtrace');
 assert.equal(p.frames.length,d.trace.length);assert.equal(p.outcome.grade,d.outcome.grade);
 assert.equal(p.first.length>0,true);
 let maxCom=0,maxAxis=0,maxHeight=0,maxTri=0;
 const h=d.patch.heights;for(let j=0;j<h.length;j++)for(let i=0;i<h[j].length;i++){
  maxHeight=Math.max(maxHeight,Math.abs(h[j][i]-p.patch.heights[j][i]));
  if(j&&i)maxTri=Math.max(maxTri,Math.abs(h[j][i]-h[j-1][i]-h[j][i-1]+h[j-1][i-1])/36);
 }
 for(let i=0;i<p.frames.length;i++){
  const s=d.trace[i],f=p.frames[i];
  assert(Math.abs(f.t-(s.t-d.epoch))<1e-6 && f.fuel===s.fuel);
  if(s.body){
   maxCom=Math.max(maxCom,err(f.com,conv(s.body.c)));
   maxAxis=Math.max(maxAxis,err(f.x,conv(s.body.x)),err(f.y,conv(s.body.y)),err(f.z,conv(cross(s.body.x,s.body.y))));
   assert.deepEqual(f.points.slice(0,4).map((q,i)=>q.broken?i:null).filter(q=>q!==null),s.body.broke.slice().sort((a,b)=>a-b));
  }
 }
 assert(maxCom<1e-6&&maxAxis<1e-6&&maxHeight<1e-6&&maxTri<.01);
 const mount=index.instances.filter(i=>i.def==='leg_std'),k=['L1','L2','L3'].indexOf(c.id);
 const padErrors=mount.map((inst,i)=>err(mul(inst.poses[k][3],center),d.initialShape.P[i].p));
 const bell=packed('bell.ovpart'),bp=Buffer.from(bell.p,'base64'),mins=[];
 for(let i=0;i<bp.length/6;i++)mins.push(bp.readInt16LE(6*i+2)/2000);
 const bellOffset=Math.abs(Math.min(...mins)-d.initialShape.P[16].p[1]);
 report.cases.push({mode:c.mode,id:c.id,samples:p.frames.length,maxComErrorMeters:maxCom,maxAxisError:maxAxis,maxHeightErrorMeters:maxHeight,triangulationBoundMeters:maxTri,padErrorsMeters:padErrors,bellOffsetMeters:bellOffset,firstLoaded:p.first[0],grade:p.outcome.grade});
}
report.samples=report.cases.reduce((n,c)=>n+c.samples,0);
console.log(JSON.stringify(report,null,2));
