const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=process.argv[2],mode=process.argv[3],file=(n)=>path.join(dir,n),write=(n,x)=>fs.writeFileSync(file(n),JSON.stringify(x)),read=n=>JSON.parse(fs.readFileSync(file(n),'utf8'));
(async()=>{
 if(mode==='prepare'){for(const name of ['nominal','upper-cutoff']){await g6Prepare();write(name+'.ovjob',g6Lab.job);write(name+'.ovlab',await g6Save());console.log(name,g6View());}return;}
 for(const name of ['nominal','upper-cutoff']){
 const before=await g6Restore(read(name+'.ovlab')),r=read(name+'.ovresult');
 const bad={...r,sha256:'0'.repeat(64)};await assert.rejects(g6Inspect(bad));await assert.rejects(g6Inspect(read((name==='nominal'?'upper-cutoff':'nominal')+'.ovresult')));
 const tamper=await g6Unwrap(r);tamper.fuel+=5000;await assert.rejects(g6Inspect(await g6Wrap(tamper)));
 const shadow=await g6Inspect(r);assert.deepEqual(shadow.current,before.pending);assert(shadow.preview);const settled=g6Apply();assert.equal(settled.current.completed,name==='nominal');assert.equal(settled.current.successes,name==='nominal'?1:0);
 assert.equal(settled.current.flights,1);assert.equal(settled.current.hulls[0].status,name==='nominal'?'expended':'lost');assert.deepEqual(await g6Inspect(r),settled);assert.throws(g6Apply);
 const checkpoint=await g6Save();await g6Restore(checkpoint);assert.deepEqual(await g6Inspect(r),settled);await assert.rejects(g6Inspect(await g6Wrap({...await g6Unwrap(r),status:'different'})));
 await g6Restore(read(name+'.ovlab'));await g6Inspect(r);assert.deepEqual(g6Apply().current,settled.current);
 await g6Restore(read(name+'.ovlab'));const cancelled=g6Cancel();assert.deepEqual(cancelled.current,before.before);await assert.rejects(g6Inspect(r));
 console.log(JSON.stringify({program:name,before:before.before,pending:before.pending,settled:settled.current,receipt:'one',checks:'wrong-job, checksum, impossible fuel, shadow, duplicate, reload, cancelled'}));
 }
 console.log('G6_BROWSER PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
