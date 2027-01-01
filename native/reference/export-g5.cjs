const fs=require('node:fs'),cp=require('node:child_process'),z=require('node:zlib'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]),target=path.resolve(process.argv[3]),rev=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
assert.equal(rev,'01c229da6d460ff7797189dfcfc7f46462d09f23');
assert.equal(cp.execFileSync('git',['status','--porcelain','--','src','assets','tests'],{cwd:root,encoding:'utf8'}).trim(),'');
const read=p=>fs.readFileSync(path.join(root,'src',p),'utf8');
const solve=new Function('v','target',read('flight-model.js')+String.raw`
const f=fmBestAscent(v.fm,{orbit:target,dt:.5});
const g=fmFly(v.fm,{...f.plan,quick:false,dt:.1});
return {plan:f.plan,end:g.end,ok:g.ok,trim:g.trim,margin:g.margin,burnout:g.burnout,orbit:g.orbit,events:g.events,points:g.points.filter((q,i)=>i===0||i===g.points.length-1||Math.floor(q.t/2)>Math.floor(g.points[i-1].t/2)).map(q=>({t:q.t,alt:q.alt,range:q.range,air:q.air,climb:q.climb,nose:q.nose,stage:q.stage,on:q.on,left:q.left,q:q.q})),state:g.state};
`);
const fixtures=[];
for(const name of ['first_sat','asymmetric']){
 const raw=z.gunzipSync(fs.readFileSync(path.join(__dirname,'../godot/vehicles/'+name+'.ovvehicle'))),v=JSON.parse(raw);
 const f=solve(v,200000);fixtures.push({id:name,sha256:crypto.createHash('sha256').update(raw).digest('hex'),...f});
 console.log(name,JSON.stringify({...f,points:undefined}));
}
const conics=new Function(read('flight-model.js')+String.raw`
const R=FM_RE+200000, mu=FM_MU;
return [{r:R,vr:0,vh:Math.sqrt(mu/R)},{r:R,vr:0,vh:Math.sqrt(mu*(2/R-2/(R+FM_RE+600000)))},{r:FM_RE+400000,vr:430,vh:7550}].map(s=>{
 const c=fmConic(s.r,s.vr,s.vh);if(!c)throw Error("invalid conic fixture");
 return {state:s,e:c.e,period:c.period,peri:c.peri,apo:c.apo,samples:[0,.1,.5,1,3.25].map(f=>({t:c.period*f,...c.at(c.period*f)}))};});
` )();
fs.writeFileSync(target,JSON.stringify({schema:1,source:rev,target:200000,fixtures,conics},null,2)+'\n');
