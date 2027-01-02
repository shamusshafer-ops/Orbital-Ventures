const fs=require('fs'),{Worker}=require('worker_threads'),assert=require('assert/strict'),path=require('path');
const [html,dir]=process.argv.slice(2),source=JSON.parse(fs.readFileSync(html,'utf8').match(/const source=(.*);\nconst \$/)[1]);
const worker=new Worker("const {parentPort}=require('worker_threads');globalThis.postMessage=x=>parentPort.postMessage(x);parentPort.on('message',data=>globalThis.onmessage({data}));\n"+source,{eval:true});
let seq=0;const rpc=(method,arg)=>new Promise((resolve,reject)=>{const id=++seq;const f=r=>{if(r.id!==id)return;worker.off('message',f);r.ok?resolve(r.value):reject(Error(r.error))};worker.on('message',f);worker.postMessage({id,method,arg});});
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n)));
(async()=>{
 const start=await rpc('start');assert.equal(start.ready.length,2);const prep=await rpc('dispatch','hull_2');assert.equal(prep.active.risk,'physical-steering');const checkpoint=await rpc('save');await rpc('cancel');await rpc('restore',checkpoint);assert.equal((await rpc('view')).phase,'pending');
 for(const [name,p] of [['first_sat-nominal','upper-cutoff'],['asymmetric-upper-cutoff','nominal']]){
   let v=await rpc('restore',read(name+'-second.ovlab'));assert.equal(v.history.length,1);
   const r=read(name+'-second-'+p+'.ovresult'),shadow=await rpc('inspect',r);assert.deepEqual(shadow.current,v.current);v=await rpc('apply');assert.equal(v.current.flights,2);assert.equal(v.current.successes,1);assert.equal(v.history.length,2);
   const saved=await rpc('save');await rpc('restore',saved);assert.deepEqual((await rpc('inspect',r)).current,v.current);assert.deepEqual((await rpc('inspect',read(name+'.ovresult'))).current,v.current);
   console.log('G6B_WORKER PASS '+name+' then '+p);
 }
 console.log('G6B_WORKER PASS fresh start, dispatch, cancel, restore, older duplicate');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>worker.terminate());
