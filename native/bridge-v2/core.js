// G6b is an explicitly disposable two-hull campaign. Browser career ownership remains original.
const B6={protocol:'ov-career-flight-v2',source:'01c229da6d460ff7797189dfcfc7f46462d09f23',saveVersion:142,fixture:'disposable-two-hulls-602',mission:'first_sat'};
const bCheck=(ok,msg)=>{if(!ok)throw Error(msg)};
const bCopy=x=>JSON.parse(JSON.stringify(x)),bEq=(a,b)=>stableRecordJson(a)===stableRecordJson(b);
const bHash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const bDigest=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const bGuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const bWrap=async x=>{const payload=JSON.stringify(x);return {payload,sha256:await bHash(payload)}};
const bUnwrap=async e=>{bCheck(e&&typeof e.payload==='string'&&e.payload.length<4000000&&bDigest(e.sha256)&&e.sha256===await bHash(e.payload),'Invalid file checksum or size');return JSON.parse(e.payload)};
function bHeader(x){for(const [k,v] of Object.entries(B6))bCheck(x[k]===v,'Unsupported '+k);}
function bDesign(hull){return hull==='hull_1'?BCatalog.first_sat:hull==='hull_2'?BCatalog.asymmetric:null;}
function bSummary(s){return {money:s.money,day:absDayOf(s.year,s.month,s.day),flights:s.flights,successes:s.successes,rep:s.rep,science:s.science,hulls:s.hulls.map(h=>({id:h.id,serial:h.serial,status:h.status,design:bDesign(h.id)?.id})),completed:!!s.completed.first_sat,transaction:s.launchTxn?.id||null};}
function bReady(s){return s.hangar.map(h=>({hull:h.hullId,order:h.id,serial:s.hulls.find(x=>x.id===h.hullId).serial,design:bDesign(h.hullId).id,name:bDesign(h.hullId).name,mass:bDesign(h.hullId).launchMass}));}
function bSpec(spec,design){bCheck(spec&&bEq(spec.stages,design.design.stages)&&bEq(spec.outside||null,design.design.outside)&&!spec.recovery,'Frozen design does not match the supported package');}
function bAudit(s){
 bCheck(s&&s.company==='Orbital Ventures Bridge Lab G6b'&&Array.isArray(s.hulls)&&s.hulls.length===2&&s.hulls.every(h=>bDesign(h.id)),'Not a supported G6b disposable campaign');
 bCheck(Number.isFinite(s.money)&&Number.isInteger(s.flights)&&s.flights>=0&&s.flights<=2&&s.successes>=0&&s.successes<=s.flights,'Invalid career ledger');
 const errors=auditLifecycleState(s);bCheck(!errors.length,'Original lifecycle audit: '+errors.join('; '));
 for(const h of s.hangar){const d=bDesign(h.hullId);bCheck(d&&h.id==='ord'+(d.index+1)&&h.missionId==='first_sat','Unknown ready order');bSpec(h.spec,d);}
}
function bPhysics(ctx,design){const p=flightPhysicsSpec(ctx.m,ctx.v,{});bCheck(bEq(fmVehicleOf(p),design.fm)&&bEq(p.body,design.body),'Resolved mass, propulsion or body geometry differ from native package');}
function bRisk(o,design){
 if(design.id==='first_sat'&&o.kind==='success'&&!o.steer&&!o.fault&&o.subsystem==null&&o.failPhase==null)return 'nominal';
 const subs=o.phases?.flatMap(p=>p.subsystems)||[],structure=subs.find(x=>x.key==='structures');
 // The original hand-flight path treats steer=true as a physical prediction rather than an independent fault.
 // Only this known exact deterministic steering veto (all other subsystem reliabilities 1) is delegable.
 if(design.id==='asymmetric'&&o.kind==='loss'&&o.steer===true&&o.subsystem==='structures'&&o.failPhase==='ascent'&&o.certain==='the uneven load'&&o.rel===.01&&o.fault?.t===null&&structure?.rel===0&&subs.map(x=>x.key).sort().join(',')==='avionics,propulsion,separation,structures'&&subs.filter(x=>x.key!=='structures').every(x=>x.rel===1))return 'physical-steering';
 throw Error('Unsupported frozen reliability outcome; lab will not override random faults.');
}
let bLab=null,bPreview=null,bNotice='';
function bClearTransient(){animEnabled=false;_flightResolving=false;_pendingLaunch=null;_pendingLive=null;_pendingReserve=null;_pendingOps=null;_pendingOrbitOps=null;_benchBuild=null;hideModal();}
function bView(){
 bCheck(bLab,'Create or restore a G6b lab');const s=JSON.parse(bLab.current),a=bLab.active;
 return {phase:bLab.phase,campaignId:bLab.campaignId,ready:bReady(s),current:bSummary(s),before:a?bSummary(JSON.parse(a.before)):bLab.last?.before||null,pending:a?bSummary(s):bLab.last?.pending||null,preview:bPreview?bSummary(JSON.parse(bPreview.current)):null,flight:bPreview?.flight||null,history:bCopy(bLab.receipts),notice:bNotice,job:a?.job||null,active:a?{hull:a.hull,design:a.design,risk:a.risk,transaction:a.transaction}:null};
}
async function bStart(){
 seedRNG(602);newGame('engineer');hideModal();animEnabled=false;
 RESEARCH.forEach(r=>state.research[r.id]=true);for(const e in ENGINES)state.unlocked[e]=true;
 state.money=900;state.rep=500;state.padLevel=9;state.launchPolicy='bold';
 for(const m of MISSIONS){if(m.id==='first_sat')break;state.completed[m.id]=true;}
 state.activeMission='first_sat';state.company='Orbital Ventures Bridge Lab G6b';state.boosters={count:0,prop:0,eng:'solid_srb'};
 for(const design of Object.values(BCatalog)){
   state.stages=bCopy(design.design.stages);state.outside=bCopy(design.design.outside);state.livery=bCopy(design.design.livery);state.build=null;_benchBuild=null;
   bSpec(queueSpecSnapshot(),design);bPhysics({m:curMission(),v:computeVehicle()},design);
   bCheck(queueBuild(true,'lab-build:'+design.id),'Original build queue rejected '+design.id);
 }
 for(let i=0;i<100&&buildQueueList().length;i++)advanceDays(1);
 bCheck(hangarList().length===2,'Expected two actual ready hangar orders');bAudit(state);bClearTransient();
 bLab={...B6,campaignId:crypto.randomUUID(),phase:'ready',current:JSON.stringify(state),active:null,receipts:[],cancelled:[],last:null};bPreview=null;bNotice='Two independently built hulls are ready. Choose one exact hull.';return bView();
}
async function bValidateJob(job){
 const j=await bUnwrap(job);bHeader(j);const d=bDesign(j.hull);
 bCheck(d&&j.design===d.id&&j.package===d.package&&j.order==='ord'+(d.index+1)&&bGuid(j.campaignId)&&bGuid(j.jobId)&&j.request==='lab-launch:'+j.jobId&&['ltx1','ltx2'].includes(j.transaction)&&bDigest(j.readyHash)&&bDigest(j.pendingHash)&&j.risk===(d.index===0?'nominal':'physical-steering'),'Invalid job identity or package');
 bCheck(Math.abs(j.launchMass-d.launchMass)<.001&&Math.abs(j.lowerFuel-d.fm.stages[0].prop)<.001&&Math.abs(j.upperFuel-d.fm.stages[1].prop)<.001,'Invalid job hardware ledger');
 return j;
}
async function bDispatch(hull){
 bCheck(bLab&&!(bLab.active)&&bLab.phase!=='pending','Resolve or cancel the active launch first');
 const d=bDesign(hull);bCheck(d,'Unsupported hull');const before=bLab.current;state=JSON.parse(before);bAudit(state);
 const h=hangarList().find(x=>x.hullId===hull);bCheck(h&&hullById(hull).status==='hangar','That exact hull is not ready');bSpec(h.spec,d);
 let ctx=null;const original=holdOnPad,jobId=crypto.randomUUID(),request='lab-launch:'+jobId;
 bPreview=null;bNotice='';
 try{
   seedRNG(602+17*state.flights);hideModal();animEnabled=false;holdOnPad=c=>{ctx=c;return true;};
   bCheck(launchFromHangar(h.id,hull,request),'Original launch refused');
   const tx=state.launchTxn;bCheck(ctx&&tx&&tx.id===ctx.transactionId&&tx.requestId===request&&tx.hullId===hull&&ctx.hullId===hull&&ctx.m.id==='first_sat'&&!ctx.crewed&&!hullRecoveryFitted(hull)&&tx.draws.weather.id==='go','Unsupported preparation or weather');
   bCheck(bEq(tx.spec,h.spec),'Original transaction changed the frozen order');bPhysics(ctx,d);const risk=bRisk(ctx.outcome,d);
   bAudit(state);bCheck(state.flights===JSON.parse(before).flights+1&&hullById(hull).status==='in-flight','Original launch ownership did not transfer exactly once');
   const pending=JSON.stringify(state),job=await bWrap({...B6,campaignId:bLab.campaignId,jobId,design:d.id,package:d.package,hull,order:h.id,transaction:tx.id,request,risk,readyHash:await bHash(before),pendingHash:await bHash(pending),launchMass:d.launchMass,lowerFuel:d.fm.stages[0].prop,upperFuel:d.fm.stages[1].prop});
   bLab.active={job,hull,design:d.id,risk,transaction:tx.id,before};bLab.current=pending;bLab.phase='pending';bNotice=risk==='physical-steering'?'Original browser predicts a deterministic steering loss. Godot is authorized to resolve this physical case only.':'Original browser risk is nominal. Fly the measured job in Godot.';
   return bView();
 }catch(err){state=JSON.parse(before);bClearTransient();throw err;}finally{holdOnPad=original;}
}
function bCompare(a,e,p='trace'){
 if(typeof e==='number'){bCheck(typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-e)<=Math.max(.005,Math.abs(e)*1e-8),'Invalid '+p);return;}
 if(e&&typeof e==='object'){bCheck(a&&typeof a==='object'&&Object.keys(a).length===Object.keys(e).length,'Invalid '+p);for(const k of Object.keys(e))bCompare(a[k],e[k],p+'.'+k);return;}
 bCheck(a===e,'Invalid '+p);
}
async function bInspect(envelope){
 bPreview=null;bNotice='';bCheck(bLab,'No active campaign');const r=await bUnwrap(envelope);
 for(const k of ['protocol','source','saveVersion'])bCheck(r[k]===B6[k],'Result has wrong '+k);
 bCheck(r.campaignId===bLab.campaignId,'Result belongs to another campaign');
 const prior=bLab.receipts.find(x=>x.jobId===r.jobId);
 if(prior){bCheck(prior.sha256===envelope.sha256,'Settled job received a different result');bNotice='Duplicate result already settled; no changes.';return bView();}
 bCheck(!bLab.cancelled.includes(r.jobId),'That job was cancelled');bCheck(bLab.phase==='pending'&&bLab.active,'No pending job');
 const j=await bValidateJob(bLab.active.job);
 for(const k of ['campaignId','jobId','design','package','hull','order','transaction','request','risk'])bCheck(r[k]===j[k],'Result does not match '+k);
 bCheck(r.jobHash===bLab.active.job.sha256,'Wrong job digest');
 const reference=BReferences[r.design]?.[r.program];bCheck(reference,'Unknown design or command program');
 const {jobId,jobHash,hull,transaction,campaignId,request,order,...trace}=r;bCompare(trace,reference);
 bCheck(Math.abs(j.launchMass-r.mass-r.consumed-r.discarded)<.005&&r.fuel>=0&&r.fuel<=j.upperFuel,'Invalid propellant or mass ledger');
 const rad=Math.hypot(r.px,r.py),vel=Math.hypot(r.vx,r.vy),h=r.py*r.vx-r.px*r.vy,energy=vel*vel/2-3.986004418e14/rad,a=-3.986004418e14/(2*energy),ecc=Math.sqrt(Math.max(0,1+2*energy*h*h/(3.986004418e14**2)));
 bCheck(Math.abs(a*(1-ecc)-6371000-r.peri)<1&&Math.abs(a*(1+ecc)-6371000-r.apo)<1,'Independent orbit reconstruction failed');
 const old=bLab.current;bCheck(await bHash(old)===j.pendingHash&&JSON.stringify(state)===old,'Pending state changed');
 try{
   state=JSON.parse(old);bAudit(state);const tx=state.launchTxn,ctx=launchTransactionContext(tx),d=bDesign(j.hull);
   bCheck(tx.id===j.transaction&&tx.requestId===j.request&&tx.hullId===j.hull&&tx.applied.liftoff&&bRisk(tx.outcome,d)===j.risk&&bEq(tx.outcome,tx.draws.outcome),'Frozen risk or transaction changed');
   bSpec(tx.spec,d);bPhysics(ctx,d);ctx.byHand=true;
   // Do not leak old deterministic steering-failure data into a successful native outcome.
   const {fault,lost,steer,certain,certainAt,nearMiss,govPhase,failAt,...base}=ctx.outcome;
   if(r.terminal==='orbit')ctx.outcome={...base,kind:'success',subsystem:null,failPhase:null,govPhase:null,...(j.risk==='nominal'&&nearMiss?{nearMiss}:null),story:j.risk==='physical-steering'?'Native steering overcame the browser-predicted physical loss':'Native orbital insertion',hand:{km:r.downrange/1000,highKm:r.peak/1000}};
   else ctx.outcome={...base,kind:'loss',subsystem:'structures',failPhase:'ascent',govPhase:'ascent',failAt:r.time,story:'Native upper-stage cutoff: '+r.status,lost:{t:r.time,altitudeKm:(rad-6371000)/1000,distanceKm:r.downrange/1000,speedMps:vel},hand:{km:r.downrange/1000,highKm:r.peak/1000}};
   seedRNG(603);animEnabled=false;_flightResolving=true;
   bCheck(r.terminal==='loss'||!rollMissionEvents(ctx),'Unsupported separate mission anomaly');
   finalizeLaunch(ctx,{log:r.terminal==='orbit'?'Measured native insertion accepted':'Measured native physical loss accepted'});
   bAudit(state);bCheck(!state.launchTxn&&requestReceipt(j.request)?.status==='resolved'&&hullById(j.hull).status===(r.terminal==='orbit'?'expended':'lost'),'Original settlement failed');
   const before=JSON.parse(old);for(const x of before.hulls.filter(x=>x.id!==j.hull))bCheck(bEq(x,hullById(x.id)),'Settlement changed another hull');
   bCheck(state.flights===before.flights&&state.successes===before.successes+(r.terminal==='orbit'?1:0),'Flight count or success applied incorrectly');
   const current=JSON.stringify(state),receipt={jobId:j.jobId,jobHash:r.jobHash,design:j.design,hull:j.hull,transaction:j.transaction,request:j.request,risk:j.risk,terminal:r.terminal,sha256:envelope.sha256,settledHash:await bHash(current)};
   bPreview={current,receipt,flight:{program:r.program,terminal:r.terminal,peri:r.peri,apo:r.apo,peak:r.peak,time:r.time,fuel:r.fuel,peakQ:r.peakQ,peakG:r.peakG}};bNotice='Verified '+r.terminal+'; inspect the shadow before applying.';
 }finally{state=JSON.parse(old);bClearTransient();}
 return bView();
}
function bApply(){
 bCheck(bLab?.phase==='pending'&&bPreview&&bLab.active&&JSON.stringify(state)===bLab.current,'Preview the active job first');
 bLab.last={before:bSummary(JSON.parse(bLab.active.before)),pending:bSummary(JSON.parse(bLab.current))};
 bLab.current=bPreview.current;bLab.receipts.push(bPreview.receipt);bLab.active=null;bLab.phase='settled';state=JSON.parse(bLab.current);bPreview=null;bNotice='Applied exactly once. Save a checkpoint before dispatching the remaining hull.';return bView();
}
async function bCancel(){
 bCheck(bLab?.phase==='pending'&&bLab.active,'No pending job');const j=await bValidateJob(bLab.active.job);
 bCheck(await bHash(bLab.active.before)===j.readyHash,'Ready snapshot changed');bLab.cancelled.push(j.jobId);bLab.current=bLab.active.before;bLab.active=null;bLab.phase=bLab.receipts.length?'settled':'ready';state=JSON.parse(bLab.current);bPreview=null;bClearTransient();bNotice='Cancelled: exact pre-launch state and ready hull restored.';return bView();
}
async function bSave(){bCheck(bLab,'No campaign');return bWrap({...bLab,currentHash:await bHash(bLab.current)});}
async function bRestore(envelope){
 const x=await bUnwrap(envelope);bHeader(x);bCheck(bGuid(x.campaignId)&&['ready','pending','settled'].includes(x.phase)&&Array.isArray(x.receipts)&&Array.isArray(x.cancelled)&&x.cancelled.every(bGuid)&&new Set(x.cancelled).size===x.cancelled.length&&await bHash(x.current)===x.currentHash,'Invalid checkpoint identity or current snapshot');
 const cur=JSON.parse(x.current);bAudit(cur);const settled=new Set(),owned=new Set();
 for(const r of x.receipts){
   bCheck(bGuid(r.jobId)&&bDigest(r.jobHash)&&bDigest(r.sha256)&&bDigest(r.settledHash)&&bDesign(r.hull)?.id===r.design&&r.request==='lab-launch:'+r.jobId&&['orbit','loss'].includes(r.terminal)&&!settled.has(r.jobId)&&!owned.has(r.hull)&&!x.cancelled.includes(r.jobId),'Invalid historical receipt');
   const rr=cur.requestReceipts?.[r.request];bCheck(rr?.status==='resolved'&&rr.resultId===r.transaction&&rr.subjectId===r.hull&&cur.hulls.find(h=>h.id===r.hull)?.status===(r.terminal==='orbit'?'expended':'lost'),'Missing original receipt or hull disposition');settled.add(r.jobId);owned.add(r.hull);
 }
 bCheck(cur.successes===x.receipts.filter(r=>r.terminal==='orbit').length&&cur.flights===x.receipts.length+(x.phase==='pending'?1:0),'Checkpoint flight ledger differs from original receipts');
 if(x.phase==='pending'){
   const a=x.active,j=await bValidateJob(a?.job),before=JSON.parse(a.before);bAudit(before);
   bCheck(j.campaignId===x.campaignId&&j.hull===a.hull&&j.design===a.design&&j.transaction===a.transaction&&j.risk===a.risk&&!settled.has(j.jobId)&&!owned.has(j.hull)&&!x.cancelled.includes(j.jobId)&&j.readyHash===await bHash(a.before)&&j.pendingHash===x.currentHash&&cur.launchTxn?.id===j.transaction&&cur.launchTxn.hullId===j.hull&&cur.launchTxn.requestId===j.request&&before.flights===x.receipts.length&&!before.launchTxn,'Pending checkpoint identity mismatch');
   const order=before.hangar.find(h=>h.id===j.order&&h.hullId===j.hull);bCheck(order&&bEq(order.spec,cur.launchTxn.spec)&&cur.launchTxn.applied.liftoff&&bEq(cur.launchTxn.outcome,cur.launchTxn.draws.outcome)&&bRisk(cur.launchTxn.outcome,bDesign(j.hull))===j.risk,'Pending ready hull or risk mismatch');
 }else bCheck(!x.active&&!cur.launchTxn&&((x.phase==='settled')===!!x.receipts.length)&&(!x.receipts.length||x.receipts.at(-1).settledHash===x.currentHash),'Settled checkpoint no longer matches receipt');
 // Check the original launch receipt set; no hidden extra launch or duplicate.
 const original=Object.values(cur.requestReceipts||{}).filter(r=>r.kind==='launch');bCheck(original.length===cur.flights,'Original receipt ledger length differs');
 delete x.currentHash;bLab=x;state=cur;bPreview=null;bClearTransient();bNotice='Checkpoint restored. Original hull and transaction audit passed.';return bView();
}
