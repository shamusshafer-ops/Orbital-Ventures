const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=process.argv[2],mode=process.argv[3],file=(n)=>path.join(dir,n),write=(n,x)=>fs.writeFileSync(file(n),JSON.stringify(x)),read=n=>JSON.parse(fs.readFileSync(file(n),'utf8'));
(async()=>{
 if(mode==='prepare'){for(const name of ['ordinary','strong-wind','pump-failure']){await g6Prepare(name);write(name+'.ovjob',g6Lab.job);write(name+'.ovlab',await g6Save());console.log(name,g6View());}return;}
 for(const name of ['ordinary','strong-wind','pump-failure']){
 const before=await g6Restore(read(name+'.ovlab')),r=read(name+'.ovresult');
 const bad={...r,sha256:'0'.repeat(64)};await assert.rejects(g6Inspect(bad));await assert.rejects(g6Inspect(read((name==='ordinary'?'pump-failure':'ordinary')+'.ovresult')));
 const tamper=await g6Unwrap(r);tamper.fuel+=5000;await assert.rejects(g6Inspect(await g6Wrap(tamper)));
 const result=await g6Unwrap(r),successful=result.terminal==='orbit';assert.equal(successful,name!=='pump-failure');
 for(const key of ['day','fault','request','order','scenario']){
   const altered={...result,[key]:key==='day'?{...result.day,jet:0}:key==='fault'?{part:'valve',t:1}:'tampered'};
   await assert.rejects(g6Inspect(await g6Wrap(altered)));
 }
 const cp=await g6Unwrap(read(name+'.ovlab')),job=await g6Unwrap(cp.job);cp.job=await g6Wrap({...job,day:{...job.day,jet:0}});await assert.rejects(g6Restore(await g6Wrap(cp)));
 if(name==='pump-failure'){const onset=result.events.find(e=>e.kind==='Frozen propulsion failure');assert.equal(onset.time,307.5);assert.equal(onset.stage,1);assert(result.time>onset.time+200);assert.equal(result.events.at(-1).mass,onset.mass);assert(result.peri<0);}
 const shadow=await g6Inspect(r);assert.deepEqual(shadow.current,before.pending);assert(shadow.preview);const settled=g6Apply();assert.equal(settled.current.completed,successful);assert.equal(settled.current.successes,successful?1:0);
 assert.equal(settled.current.flights,1);assert.equal(settled.current.hulls[0].status,successful?'expended':'lost');assert.deepEqual(await g6Inspect(r),settled);assert.throws(g6Apply);
 if(name==='pump-failure'){const s=JSON.parse(g6Lab.current);assert(s.investigations.some(i=>same(i.reads,result.fault.reads)));assert(s.lastDebrief.story.includes('Frozen turbopump fault'));assert.equal(s.lastDebrief.lost.speedMps,result.events.at(-1).speed);console.log('FAULT_INVESTIGATION PASS original diagnostic readings preserved');}
 const checkpoint=await g6Save();await g6Restore(checkpoint);assert.deepEqual(await g6Inspect(r),settled);await assert.rejects(g6Inspect(await g6Wrap({...await g6Unwrap(r),status:'different'})));
 await g6Restore(read(name+'.ovlab'));await g6Inspect(r);assert.deepEqual(g6Apply().current,settled.current);
 await g6Restore(read(name+'.ovlab'));const cancelled=g6Cancel();assert.deepEqual(cancelled.current,before.before);await assert.rejects(g6Inspect(r));
 write(name+'-settled.ovlab',checkpoint);console.log(JSON.stringify({scenario:name,before:before.before,pending:before.pending,settled:settled.current,receipt:'one',checks:'wrong-job, checksum, impossible fuel, changed condition, changed request, altered checkpoint, shadow, duplicate, reload, cancelled'}));
 }
 console.log('G6C_BROWSER PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
