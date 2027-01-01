const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
const [dir,mode,exe,project,referencePath]=process.argv.slice(2),file=n=>path.join(dir,n),write=(n,x)=>fs.writeFileSync(file(n),JSON.stringify(x)),read=n=>JSON.parse(fs.readFileSync(file(n),'utf8'));
const permutations=['123','132','213','231','312','321'];
const traceOf=r=>{const {jobId,jobHash,hull,transaction,campaignId,request,order,sequence,...trace}=r;return trace;};
function native(job,result,scene=false){
 const args=['--headless',...(project==='-'?[]:['--path',project]),'--',scene?'--g6-ui-check':'--g6-run-job',job,'nominal',result];
 const p=cp.spawnSync(exe,args,{encoding:'utf8',timeout:120000});if(p.status!==0||!(scene?/G6_UI PASS/:/G6_RUN PASS/).test(p.stdout))throw Error('Native failed: '+p.stdout+'\n'+p.stderr);
}
function unchanged(a,b){assert.deepEqual(a.current,b.current);assert.deepEqual(a.history,b.history);}
async function inspectFlight(base,jobFile,resultFile){
 const job=await bValidateJob(read(jobFile)),result=read(resultFile),r=await bUnwrap(result);
 assert.equal(r.terminal,job.risk==='propulsion'?'loss':'orbit');
 if(job.fault){const event=r.events.find(e=>e.kind==='Frozen propulsion failure');assert(event);assert.equal(event.stage,1);assert(Math.abs(event.time-job.fault.t)<1e-7);assert(r.time>event.time);assert(Math.abs(r.events.at(-1).mass-event.mass)<.005);}
 const shadow=await bInspect(result);unchanged(shadow,base);assert(shadow.preview);const settled=bApply();
 assert.equal(settled.current.flights,base.current.flights);assert.equal(settled.current.successes,base.current.successes+(r.terminal==='orbit'?1:0));assert.equal(settled.current.hulls.find(h=>h.id===job.hull).status,r.terminal==='orbit'?'expended':'lost');
 assert.equal(settled.history.length,base.history.length+1);
 unchanged(await bInspect(result),settled);assert.throws(bApply);
 return settled;
}
(async()=>{
 if(mode==='discover'){
  for(const order of permutations){
   let v=await bStart();const receipts=[];write(order+'-ready.ovlab',await bSave());assert.equal(v.ready.length,3);
   for(let i=0;i<3;i++){
    const stem=order+'-'+(i+1),h='hull_'+order[i];v=await bDispatch(h);const j=await bValidateJob(v.job);
    write(stem+'.ovjob',v.job);write(stem+'.ovlab',await bSave());
    native(file(stem+'.ovjob'),file(stem+'.ovresult'));const r=await bUnwrap(read(stem+'.ovresult')),trace=traceOf(r);
    if(BReferences[j.profile])assert.deepEqual(trace,BReferences[j.profile]);else BReferences[j.profile]=trace;
    const beforeApply=v;v=await inspectFlight(v,stem+'.ovjob',stem+'.ovresult');
    receipts.push(stem+'.ovresult');write(stem+'-settled.ovlab',await bSave());unchanged(await bRestore(read(stem+'-settled.ovlab')),v);
    console.log('G6D_FLIGHT',JSON.stringify({order,slot:i+1,hull:h,profile:j.profile,risk:j.risk,day:j.day,fault:j.fault,terminal:r.terminal,time:r.time,peri:r.peri,apo:r.apo,peak:r.peak,career:v.current}));
   }
   assert.equal(v.current.successes,2);assert.equal(v.current.flights,3);assert.equal(v.current.investigations,1);assert.equal(v.ready.length,0);assert.equal(v.history.length,3);console.log('G6D_CAMPAIGN',JSON.stringify({order,current:v.current,history:v.history.map(r=>({hull:r.hull,profile:r.profile,terminal:r.terminal,fault:r.fault}))}));
  }
  assert.equal(Object.keys(BReferences).length,9);fs.writeFileSync(referencePath,JSON.stringify(BReferences,null,2)+'\n');return;
 }
 if(mode==='verify'){
  for(const order of permutations){
   let previous=null;
   for(let i=0;i<3;i++){
    const stem=order+'-'+(i+1),pending=read(stem+'.ovlab'),result=read(stem+'.ovresult'),v=await bRestore(pending),j=await bValidateJob(v.job);
    if(previous){assert.deepEqual(v.before,previous.current);assert.deepEqual(v.history,previous.history);const past=read(order+'-'+i+'.ovresult');unchanged(await bInspect(past),v);assert.throws(bApply);}
    await assert.rejects(bDispatch('hull_'+order[(i+1)%3]));await assert.rejects(bInspect({...result,sha256:'0'.repeat(64)}));
    const foreign=read((order==='123'?'321':'123')+'-1.ovresult');await assert.rejects(bInspect(foreign));
    const r=await bUnwrap(result);
    for(const [k,val] of [['fuel',r.fuel+5000],['day',{...r.day,jet:0}],['fault',{part:'pump',t:10}],['forecastFault',{part:'fin',t:9}],['sequence','11'],['request','not-current'],['sky',{kind:'go',seed:1}],['profile','hull_9-slot1']])await assert.rejects(bInspect(await bWrap({...r,[k]:val})));
    const bad=await bUnwrap(pending),badJob=await bUnwrap(bad.active.job);bad.active.job=await bWrap({...badJob,day:{...badJob.day,jet:0}});await assert.rejects(bRestore(await bWrap(bad)));
    await bRestore(pending);const cancelled=await bCancel();assert.deepEqual(cancelled.current,v.before);await assert.rejects(bInspect(result));unchanged(await bRestore(await bSave()),cancelled);
    await bRestore(pending);previous=await inspectFlight(v,stem+'.ovjob',stem+'.ovresult');unchanged(await bRestore(read(stem+'-settled.ovlab')),previous);
    if(j.fault){const original=JSON.parse(bLab.current);assert(original.investigations.some(x=>x.flight===j.transaction&&x.sub==='propulsion'&&bEq(x.reads,j.fault.reads)));assert.equal(original.lastDebrief.lost.speedMps,r.events.at(-1).speed);}
   }
   assert.equal(previous.current.flights,3);assert.equal(previous.current.successes,2);assert.equal(previous.current.investigations,1);console.log('G6D_VERIFY PASS '+order);
  }
  console.log('G6D_BROWSER PASS all six flight orders, identity/weather/fault/sequence/ledger/duplicate/cancel/reload');
 }else if(mode==='scene'){
  for(const order of permutations)for(let i=1;i<=3;i++){const stem=order+'-'+i;native(file(stem+'.ovjob'),file(stem+'-scene.ovresult'),true);assert(fs.readFileSync(file(stem+'.ovresult')).equals(fs.readFileSync(file(stem+'-scene.ovresult'))));console.log('G6D_SCENE PASS '+stem);}
 }else throw Error('mode');
})().catch(e=>{console.error(e);process.exitCode=1;});
