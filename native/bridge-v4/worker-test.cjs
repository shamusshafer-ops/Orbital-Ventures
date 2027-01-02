const fs=require('fs'),{Worker}=require('worker_threads'),assert=require('assert/strict'),path=require('path'),cp=require('child_process');
const [html,dir,exe]=process.argv.slice(2),source=JSON.parse(fs.readFileSync(html,'utf8').match(/const source=(.*);\nconst \$/)[1]);
const worker=new Worker("const {parentPort}=require('worker_threads');globalThis.postMessage=x=>parentPort.postMessage(x);parentPort.on('message',data=>globalThis.onmessage({data}));\n"+source,{eval:true});
let seq=0;const rpc=(method,arg)=>new Promise((resolve,reject)=>{const id=++seq;const f=r=>{if(r.id!==id)return;worker.off('message',f);r.ok?resolve(r.value):reject(Error(r.error))};worker.on('message',f);worker.postMessage({id,method,arg});});
const file=n=>path.join(dir,n),read=n=>JSON.parse(fs.readFileSync(file(n),'utf8')),write=(n,x)=>fs.writeFileSync(file(n),JSON.stringify(x));
(async()=>{
 for(const order of ['123','132','213','231','312','321']){
  for(let i=1;i<=3;i++){const stem=order+'-'+i;const pending=await rpc('restore',read(stem+'.ovlab'));if(i>1)assert.deepEqual((await rpc('inspect',read(order+'-'+(i-1)+'.ovresult'))).current,pending.current);const shadow=await rpc('inspect',read(stem+'.ovresult'));assert.deepEqual(shadow.current,pending.current);assert(shadow.preview);const v=await rpc('apply');assert.deepEqual(v.current,(await rpc('restore',read(stem+'-settled.ovlab'))).current);assert.deepEqual((await rpc('inspect',read(stem+'.ovresult'))).current,v.current);assert.deepEqual((await rpc('restore',await rpc('save'))).current,v.current);}
  console.log('G6D_WORKER PASS '+order);
 }
 // A genuinely new worker campaign, with new identities and measured scene results.
 let v=await rpc('start');assert.equal(v.ready.length,3);
 for(const [i,h] of ['hull_3','hull_1','hull_2'].entries()){
  v=await rpc('dispatch',h);const stem='worker-'+(i+1);write(stem+'.ovjob',v.job);write(stem+'.ovlab',await rpc('save'));
  const p=cp.spawnSync(exe,['--headless','--','--g6-ui-check',file(stem+'.ovjob'),'nominal',file(stem+'.ovresult')],{encoding:'utf8',timeout:120000});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);assert.match(p.stdout,/G6_UI PASS/);
  const shadow=await rpc('inspect',read(stem+'.ovresult'));assert.deepEqual(shadow.current,v.current);v=await rpc('apply');write(stem+'-settled.ovlab',await rpc('save'));await rpc('restore',read(stem+'-settled.ovlab'));
 }
 assert.equal(v.current.flights,3);assert.equal(v.current.successes,2);assert.equal(v.current.investigations,1);assert.equal(v.ready.length,0);console.log('G6D_WORKER LIVE_CAMPAIGN PASS new UUIDs, three actual scene flights, restored receipts');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>worker.terminate());
