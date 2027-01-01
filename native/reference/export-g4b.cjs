// Capture the pinned game's point-mass vertical baseline and a deterministic wind profile.
// Usage: node native/reference/export-g4b.cjs ../ov-g4-ref output.ovdata
const fs=require('node:fs'),cp=require('node:child_process'),z=require('node:zlib'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]), target=path.resolve(process.argv[3]);
const rev=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
assert.equal(rev,'01c229da6d460ff7797189dfcfc7f46462d09f23');
assert.equal(cp.execFileSync('git',['status','--porcelain','--','src','assets','tests'],{cwd:root,encoding:'utf8'}).trim(),'');
const read=p=>fs.readFileSync(path.join(root,'src',p),'utf8'), input=fs.readFileSync(path.join(__dirname,'../godot/vehicles/first_sat.ovvehicle'));
const v=JSON.parse(z.gunzipSync(input));
const rng=read('shell.js').match(/const MULBERRY_INCREMENT=.*?\nfunction mulberryValue\(a\)\{[\s\S]*?\n\}/)[0];
const calc=new Function('v',read('flight-model.js')+'\n'+rng+'\n'+read('wind.js')+String.raw`
const flight=fmFly(v.fm,{kick:0,spin:0,top:true,dt:.02});
const at=t=>flight.points.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a);
const samples=[0,10,20,30,40,50,60,70,80,90,100].map(at);
const day=drawDay('go',7001,90), wind=dayWind(day);
return {samples,events:flight.events,maxQ:flight.maxQ,maxQAt:flight.maxQAt,burnout:flight.burnout,apex:flight.apex,windDay:day,windAlong:Array.from({length:601},(_,i)=>wind(i*100)[0]),windAcross:Array.from({length:601},(_,i)=>wind(i*100)[1]),air:[0,11000,25000,85000,100000,200000].map(h=>({h,...fmAir(h),cd:fmCd(1.1)}))};
`)(v);
const out={schema:1,source:rev,fixtureSha:crypto.createHash('sha256').update(z.gunzipSync(input)).digest('hex'),...calc};
fs.writeFileSync(target,JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({stage:out.events.find(x=>x.kind==='stage'),maxQ:out.maxQ,maxQAt:out.maxQAt,burnout:out.burnout,apex:out.apex,samples:out.samples.map(q=>[q.t,q.alt,q.air,q.left])},null,2));
