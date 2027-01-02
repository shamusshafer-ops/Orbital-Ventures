const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=process.argv[2],mode=process.argv[3],file=n=>path.join(dir,n),write=(n,x)=>fs.writeFileSync(file(n),JSON.stringify(x)),read=n=>JSON.parse(fs.readFileSync(file(n),'utf8'));
(async()=>{
 if(mode==='prepare'){
   for(const [design,hull] of [['first_sat','hull_1'],['asymmetric','hull_2']]){const init=await bStart();assert.equal(init.ready.length,2);const pending=await bDispatch(hull);write(design+'.ovjob',pending.job);write(design+'.ovlab',await bSave());console.log(design,pending.active,pending.current);}
   return;
 }
 const cases=['first_sat','asymmetric'],programs=['nominal','upper-cutoff'];
 for(const d of cases)for(const p of programs){
   const name=d+'-'+p,other=d==='first_sat'?'asymmetric':'first_sat',otherHull=other==='first_sat'?'hull_1':'hull_2',r=read(name+'.ovresult');
   const before=await bRestore(read(d+'.ovlab'));
   const bad={...r,sha256:'0'.repeat(64)};await assert.rejects(bInspect(bad));
   await assert.rejects(bInspect(read(other+'-nominal.ovresult')));
   const tamper=await bUnwrap(r);tamper.design=other;await assert.rejects(bInspect(await bWrap(tamper)));
   tamper.design=d;tamper.fuel+=100;await assert.rejects(bInspect(await bWrap(tamper)));
   const wrongHull=await bUnwrap(r);wrongHull.hull=otherHull;await assert.rejects(bInspect(await bWrap(wrongHull)));
   const wrongOrder=await bUnwrap(r);wrongOrder.order='ord9';await assert.rejects(bInspect(await bWrap(wrongOrder)));
   const wrongEvent=await bUnwrap(r);[wrongEvent.events[0],wrongEvent.events[1]]=[wrongEvent.events[1],wrongEvent.events[0]];await assert.rejects(bInspect(await bWrap(wrongEvent)));
   const frozen=bCopy(state.launchTxn.outcome),unsupported=bCopy(frozen);unsupported.steer=false;unsupported.kind='loss';assert.throws(()=>bRisk(unsupported,bDesign(before.active.hull)));
   if(d==='asymmetric'){const additional=bCopy(frozen);additional.phases.flatMap(p=>p.subsystems).find(s=>s.key==='propulsion').rel=.9;assert.throws(()=>bRisk(additional,bDesign(before.active.hull)));}
   const wrongCheckpoint=await bUnwrap(read(d+'.ovlab'));wrongCheckpoint.active.before=JSON.stringify({...JSON.parse(wrongCheckpoint.active.before),money:999});await assert.rejects(bRestore(await bWrap(wrongCheckpoint)));
   const preview=await bInspect(r);assert.deepEqual(preview.current,before.current);assert(preview.preview);
   const settled=bApply();assert.equal(settled.current.flights,1);assert.equal(settled.current.successes,p==='nominal'?1:0);assert.equal(settled.ready.length,1);assert.equal(settled.ready[0].hull,otherHull);
   assert.equal(settled.current.hulls.find(h=>h.id===before.active.hull).status,p==='nominal'?'expended':'lost');
   assert.throws(bApply);const done=await bSave();await bRestore(done);assert.deepEqual((await bInspect(r)).current,settled.current);
   const changed=await bUnwrap(r);changed.status='Different';await assert.rejects(bInspect(await bWrap(changed)));
   // Recovery from pending and shadow repeat using the exact original engine.
   await bRestore(read(d+'.ovlab'));await bInspect(r);assert.deepEqual(bApply().current,settled.current);
   // A cancel is an exact pre-state rollback, and the cancelled job can never be applied.
   await bRestore(read(d+'.ovlab'));const cancelled=await bCancel();assert.deepEqual(cancelled.current,before.before);await assert.rejects(bInspect(r));
   const re=await bDispatch(before.active.hull);assert.deepEqual(re.current,before.current);assert.notEqual(re.job.sha256,before.job.sha256);await assert.rejects(bInspect(r));
   await bRestore(done);const second=await bDispatch(otherHull);assert.equal(second.current.flights,2);assert.equal(second.active.transaction,'ltx2');assert.equal(second.ready.length,0);
   const duplicate=await bInspect(r);assert.deepEqual(duplicate.current,second.current);assert.match(duplicate.notice,/Duplicate/);assert.throws(bApply);
   if(mode==='sequence-prepare'){write(name+'-second.ovjob',second.job);write(name+'-second.ovlab',await bSave());console.log('G6B_SEQUENCE_PREPARE',name,JSON.stringify({afterFirst:settled.current,second:second.current}));continue;}
   if(mode!=='verify')throw Error('unknown mode');
   for(const q of programs){
     const pending=await bRestore(read(name+'-second.ovlab')),secondResult=read(name+'-second-'+q+'.ovresult');
     assert.deepEqual(pending.current,second.current);const s=await bInspect(secondResult);assert.deepEqual(s.current,pending.current);const end=bApply();
     assert.equal(end.current.flights,2);assert.equal(end.current.successes,(p==='nominal'?1:0)+(q==='nominal'?1:0));assert.equal(end.current.completed,end.current.successes>0);assert.equal(end.ready.length,0);assert.equal(end.history.length,2);
     assert.equal(end.current.hulls.find(h=>h.id===otherHull).status,q==='nominal'?'expended':'lost');assert.deepEqual(end.current.hulls.find(h=>h.id!==otherHull),settled.current.hulls.find(h=>h.id!==otherHull));
     const saved=await bSave();await bRestore(saved);assert.deepEqual((await bInspect(secondResult)).current,end.current);assert.deepEqual((await bInspect(r)).current,end.current);
     const fake=await bUnwrap(saved);fake.receipts.pop();await assert.rejects(bRestore(await bWrap(fake)));
     console.log('G6B_SEQUENCE '+JSON.stringify({first:d,firstProgram:p,second:other,secondProgram:q,afterFirst:settled.current,end:end.current,receipts:end.history.length}));
   }
 }
 console.log('G6B_BROWSER PASS '+mode);

})().catch(e=>{console.error(e);process.exitCode=1;});
