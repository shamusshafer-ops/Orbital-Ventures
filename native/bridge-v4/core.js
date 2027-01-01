// G6d is an explicitly disposable two-hull campaign. Browser career ownership remains original.
const B6={protocol:'ov-career-flight-v4',source:'01c229da6d460ff7797189dfcfc7f46462d09f23',saveVersion:142,fixture:'disposable-unified-three-hulls-602',mission:'first_sat'};
const bCheck=(ok,msg)=>{if(!ok)throw Error(msg)};
const bCopy=x=>JSON.parse(JSON.stringify(x)),bEq=(a,b)=>stableRecordJson(a)===stableRecordJson(b);
const bHash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const bDigest=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const bGuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const bWrap=async x=>{const payload=JSON.stringify(x);return {payload,sha256:await bHash(payload)}};
const bUnwrap=async e=>{bCheck(e&&typeof e.payload==='string'&&e.payload.length<4000000&&bDigest(e.sha256)&&e.sha256===await bHash(e.payload),'Invalid file checksum or size');return JSON.parse(e.payload)};
function bHeader(x){for(const [k,v] of Object.entries(B6))bCheck(x[k]===v,'Unsupported '+k);}
function bDesign(hull){return hull==='hull_1'||hull==='hull_3'?BCatalog.first_sat:hull==='hull_2'?BCatalog.asymmetric:null;}
const bHulls=['hull_1','hull_2','hull_3'];
const bOrdinal=h=>bHulls.indexOf(h)+1;
const bOrder=h=>'ord'+bOrdinal(h);
const bProfile=(h,slot)=>h+'-slot'+slot;
const bSequence=(receipts,h)=>receipts.map(r=>bOrdinal(r.hull)).join('')+(h?bOrdinal(h):'');
const bConditionKeys=['scenario','launchSeed','weather','sky','day','dayOrigin','risk','fault','forecastFault'];
function bConditions(tx,j){
 const p=BProfiles[j.profile],o=tx?.outcome;
 bCheck(p&&o&&bEq(o,tx.draws.outcome)&&!o.flown&&!o.torn,'Unsupported original frozen outcome');
 const risk=bRisk(o,bDesign(j.hull));
 const actualDay=o.day||skyDay(missionById('first_sat'),tx.draws.weather.sky);
 bCheck(risk===p.risk&&tx.draws.weather.id===p.weather&&bEq(tx.draws.weather.sky,p.sky)&&bEq(actualDay,p.day)&&(o.day?'outcome':'range-sky')===p.dayOrigin,'Original range or reliability conditions changed');
 bCheck(bEq(o.fault||null,risk==='propulsion'?p.fault:risk==='physical-steering'?p.forecastFault:null),'Original fault or forecast diagnostic changed');
 for(const k of bConditionKeys)bCheck(bEq(j[k],p[k]),'Job condition differs from frozen profile: '+k);
}
function bSummary(s){return {money:s.money,day:absDayOf(s.year,s.month,s.day),flights:s.flights,successes:s.successes,rep:s.rep,science:s.science,hulls:s.hulls.map(h=>({id:h.id,serial:h.serial,status:h.status,design:bDesign(h.id)?.id})),investigations:(s.investigations||[]).filter(i=>i.status==='open').length,completed:!!s.completed.first_sat,transaction:s.launchTxn?.id||null};}
function bReady(s){return s.hangar.map(h=>({hull:h.hullId,order:h.id,serial:s.hulls.find(x=>x.id===h.hullId).serial,design:bDesign(h.hullId).id,name:bDesign(h.hullId).name,mass:bDesign(h.hullId).launchMass}));}
function bSpec(spec,design){bCheck(spec&&bEq(spec.stages,design.design.stages)&&bEq(spec.outside||null,design.design.outside)&&!spec.recovery,'Frozen design does not match the supported package');}
function bAudit(s){
 bCheck(s&&s.company==='Orbital Ventures Bridge Lab G6d'&&Array.isArray(s.hulls)&&s.hulls.length===3&&bHulls.every(id=>s.hulls.filter(h=>h.id===id).length===1),'Not a supported G6d disposable campaign');
 bCheck(Number.isFinite(s.money)&&Number.isInteger(s.flights)&&s.flights>=0&&s.flights<=3&&s.successes>=0&&s.successes<=s.flights,'Invalid career ledger');
 const errors=auditLifecycleState(s);bCheck(!errors.length,'Original lifecycle audit: '+errors.join('; '));
 for(const h of s.hangar){const d=bDesign(h.hullId);bCheck(d&&h.id===bOrder(h.hullId)&&h.missionId==='first_sat','Unknown ready order');bSpec(h.spec,d);}
}
function bPhysics(ctx,design){const p=flightPhysicsSpec(ctx.m,ctx.v,{});bCheck(bEq(fmVehicleOf(p),design.fm)&&bEq(p.body,design.body),'Resolved mass, propulsion or body geometry differ from native package');}
function bRisk(o,design){
 if(design.id==='first_sat'&&o.kind==='success'&&!o.steer&&!o.fault&&o.subsystem==null&&o.failPhase==null)return 'nominal';
 if(design.id==='first_sat'&&o.kind==='loss'&&!o.steer&&o.subsystem==='propulsion'&&o.failPhase==='ascent'&&o.day&&o.fault&&Number.isFinite(o.fault.t)&&['pump','valve','injector'].includes(o.fault.part))return 'propulsion';
 const subs=o.phases?.flatMap(p=>p.subsystems)||[],structure=subs.find(x=>x.key==='structures');
 // The original hand-flight path treats steer=true as a physical prediction rather than an independent fault.
 // Only this known exact deterministic steering veto (all other subsystem reliabilities 1) is delegable.
 if(design.id==='asymmetric'&&o.kind==='loss'&&o.steer===true&&o.subsystem==='structures'&&o.failPhase==='ascent'&&o.certain==='the uneven load'&&o.rel===.01&&o.fault?.t===null&&structure?.rel===0&&subs.map(x=>x.key).sort().join(',')==='avionics,propulsion,separation,structures'&&subs.filter(x=>x.key!=='structures').every(x=>x.rel===1))return 'physical-steering';
 throw Error('Unsupported frozen reliability outcome; lab will not override random faults.');
}
let bLab=null,bPreview=null,bNotice='';
function bClearTransient(){animEnabled=false;_flightResolving=false;_pendingLaunch=null;_pendingLive=null;_pendingReserve=null;_pendingOps=null;_pendingOrbitOps=null;_benchBuild=null;_sky=null;hideModal();}
function bView(){
 bCheck(bLab,'Create or restore a G6d lab');const s=JSON.parse(bLab.current),a=bLab.active;
 return {phase:bLab.phase,campaignId:bLab.campaignId,ready:bReady(s),current:bSummary(s),before:a?bSummary(JSON.parse(a.before)):bLab.last?.before||null,pending:a?bSummary(s):bLab.last?.pending||null,preview:bPreview?bSummary(JSON.parse(bPreview.current)):null,flight:bPreview?.flight||null,history:bCopy(bLab.receipts),notice:bNotice,job:a?.job||null,active:a?JSON.parse(a.job.payload):null};
}
async function bStart(){
 seedRNG(602);newGame('engineer');hideModal();animEnabled=false;
 RESEARCH.forEach(r=>state.research[r.id]=true);for(const e in ENGINES)state.unlocked[e]=true;
 state.money=900;state.rep=500;state.padLevel=9;state.launchPolicy='bold';
 for(const m of MISSIONS){if(m.id==='first_sat')break;state.completed[m.id]=true;}
 state.activeMission='first_sat';state.company='Orbital Ventures Bridge Lab G6d';state.boosters={count:0,prop:0,eng:'solid_srb'};
 for(const hull of bHulls){const design=bDesign(hull);
   state.stages=bCopy(design.design.stages);state.outside=bCopy(design.design.outside);state.livery=bCopy(design.design.livery);state.build=null;_benchBuild=null;
   bSpec(queueSpecSnapshot(),design);bPhysics({m:curMission(),v:computeVehicle()},design);
   bCheck(queueBuild(true,'lab-build:'+hull),'Original build queue rejected '+design.id);
 }
 for(let i=0;i<100&&buildQueueList().length;i++)advanceDays(1);
 bCheck(hangarList().length===3,'Expected three actual ready hangar orders');bAudit(state);bClearTransient();
 bLab={...B6,campaignId:crypto.randomUUID(),phase:'ready',current:JSON.stringify(state),active:null,receipts:[],cancelled:[],last:null};bPreview=null;bNotice='Three independently built hulls are ready. Choose one exact hull.';return bView();
}
async function bValidateJob(job){
 const j=await bUnwrap(job);bHeader(j);const d=bDesign(j.hull);
 const p=BProfiles[j.profile];
 bCheck(d&&p&&p.hull===j.hull&&p.design===j.design&&j.design===d.id&&j.package===d.package&&j.order===bOrder(j.hull)&&bGuid(j.campaignId)&&bGuid(j.jobId)&&j.request==='lab-launch:'+j.jobId&&typeof j.sequence==='string'&&/^[123]{1,3}$/.test(j.sequence)&&new Set(j.sequence).size===j.sequence.length&&Number(j.sequence.at(-1))===bOrdinal(j.hull)&&p.slot===j.sequence.length&&j.transaction==='ltx'+p.slot&&j.profile===bProfile(j.hull,p.slot)&&bDigest(j.readyHash)&&bDigest(j.pendingHash),'Invalid job identity or package');
 for(const k of bConditionKeys)bCheck(bEq(j[k],p[k]),'Invalid frozen profile '+k);
 bCheck(Math.abs(j.launchMass-d.launchMass)<.001&&Math.abs(j.lowerFuel-d.fm.stages[0].prop)<.001&&Math.abs(j.upperFuel-d.fm.stages[1].prop)<.001,'Invalid job hardware ledger');
 return j;
}
async function bDispatch(hull){
 bCheck(bLab&&!(bLab.active)&&bLab.phase!=='pending','Resolve or cancel the active launch first');
 const d=bDesign(hull);bCheck(d,'Unsupported hull');const before=bLab.current;state=JSON.parse(before);bAudit(state);
 const h=hangarList().find(x=>x.hullId===hull);bCheck(h&&hullById(hull).status==='hangar','That exact hull is not ready');bSpec(h.spec,d);
 let ctx=null;const original=holdOnPad,jobId=crypto.randomUUID(),request='lab-launch:'+jobId;
 bPreview=null;bNotice='';
 const slot=state.flights+1,profile=bProfile(hull,slot),p=BProfiles[profile],sequence=bSequence(bLab.receipts,hull);bCheck(p&&slot===sequence.length,'Unsupported flight slot');
 try{
   seedRNG(p.launchSeed);_sky=null;hideModal();animEnabled=false;holdOnPad=c=>{ctx=c;return true;};
   bCheck(launchFromHangar(h.id,hull,request),'Original launch refused');
   const tx=state.launchTxn;bCheck(ctx&&tx&&tx.id===ctx.transactionId&&tx.requestId===request&&tx.hullId===hull&&ctx.hullId===hull&&ctx.m.id==='first_sat'&&!ctx.crewed&&!hullRecoveryFitted(hull),'Unsupported preparation or weather');
   bCheck(bEq(tx.spec,h.spec),'Original transaction changed the frozen order');bPhysics(ctx,d);const risk=bRisk(ctx.outcome,d),conditions={profile,...Object.fromEntries(bConditionKeys.map(k=>[k,p[k]]))};bConditions(tx,{...conditions,hull});
   bAudit(state);bCheck(state.flights===JSON.parse(before).flights+1&&hullById(hull).status==='in-flight','Original launch ownership did not transfer exactly once');
   const pending=JSON.stringify(state),job=await bWrap({...B6,campaignId:bLab.campaignId,jobId,design:d.id,package:d.package,hull,order:h.id,transaction:tx.id,request,...conditions,sequence,readyHash:await bHash(before),pendingHash:await bHash(pending),launchMass:d.launchMass,lowerFuel:d.fm.stages[0].prop,upperFuel:d.fm.stages[1].prop});
   bLab.active={job,hull,design:d.id,risk,transaction:tx.id,before};bLab.current=pending;bLab.phase='pending';bNotice=risk==='physical-steering'?'Original browser predicts a deterministic steering loss. Godot is authorized to resolve this physical case only.':risk==='propulsion'?'Actual original propulsion fault is frozen at T+'+p.fault.t+' s. Native will fly the failure.':'Original browser risk is nominal with frozen launch-day weather.';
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
 for(const k of ['campaignId','jobId','design','package','hull','order','transaction','request','risk','profile','sequence','scenario','launchSeed','weather','dayOrigin'])bCheck(r[k]===j[k],'Result does not match '+k);
 bCheck(r.jobHash===bLab.active.job.sha256,'Wrong job digest');
 bCheck(r.program==='nominal'&&bEq(r.day,j.day)&&bEq(r.sky,j.sky)&&bEq(r.fault,j.fault)&&bEq(r.forecastFault,j.forecastFault),'Frozen program or conditions changed');
 const reference=BReferences[r.profile];bCheck(reference,'Unknown design or command program');
 const {jobId,jobHash,hull,transaction,campaignId,request,order,sequence,...trace}=r;bCompare(trace,reference);
 bCheck(Math.abs(j.launchMass-r.mass-r.consumed-r.discarded)<.005&&r.fuel>=0&&r.fuel<=(r.stage===0?j.lowerFuel:j.upperFuel),'Invalid propellant or mass ledger');
 const rad=Math.hypot(r.px,r.py),vel=Math.hypot(r.vx,r.vy),h=r.py*r.vx-r.px*r.vy,energy=vel*vel/2-3.986004418e14/rad,a=-3.986004418e14/(2*energy),ecc=Math.sqrt(Math.max(0,1+2*energy*h*h/(3.986004418e14**2)));
 bCheck(Math.abs(a*(1-ecc)-6371000-r.peri)<1&&Math.abs(a*(1+ecc)-6371000-r.apo)<1,'Independent orbit reconstruction failed');
 const wind=dayWind(j.day);bCheck(r.windSamples.length===14,'Wind profile sample count');
 for(const w of r.windSamples){const [along,across]=wind(w.h);bCheck(Math.abs(w.along-along)<1e-9&&Math.abs(w.across-across)<1e-9,'Native wind differs from original browser function');}
 const faultEvent=r.events.find(e=>e.kind==='Frozen propulsion failure');
 bCheck(j.fault?!!faultEvent&&Math.abs(faultEvent.time-j.fault.t)<1e-7&&r.terminal==='loss':!faultEvent,'Original timed propulsion event mismatch');
 const old=bLab.current;bCheck(await bHash(old)===j.pendingHash&&JSON.stringify(state)===old,'Pending state changed');
 try{
   state=JSON.parse(old);bAudit(state);const tx=state.launchTxn,ctx=launchTransactionContext(tx),d=bDesign(j.hull);
   bCheck(tx.id===j.transaction&&tx.requestId===j.request&&tx.hullId===j.hull&&tx.applied.liftoff&&j.sequence===bSequence(bLab.receipts,j.hull),'Frozen risk or transaction changed');
   bConditions(tx,j);bSpec(tx.spec,d);bPhysics(ctx,d);ctx.byHand=true;
   // Do not leak old deterministic steering-failure data into a successful native outcome.
   const {fault,lost,steer,certain,certainAt,nearMiss,govPhase,failAt,...base}=ctx.outcome;
   if(r.terminal==='orbit')ctx.outcome={...base,day:j.day,kind:'success',subsystem:null,failPhase:null,govPhase:null,...(j.risk==='nominal'&&nearMiss?{nearMiss}:null),story:j.risk==='physical-steering'?'Native steering overcame the browser-predicted physical loss':'Native orbital insertion in frozen launch-day wind',hand:{km:r.downrange/1000,highKm:r.peak/1000}};
   else ctx.outcome={...base,day:j.day,kind:'loss',subsystem:j.fault?'propulsion':'structures',failPhase:'ascent',govPhase:'ascent',...(j.fault?{fault:j.fault}:{}),failAt:j.fault?.t??r.time,story:j.fault?'Frozen propulsion fault ('+j.fault.part+'); native unpowered trajectory: '+r.status:'Native physical loss: '+r.status,lost:{t:r.time,altitudeKm:(rad-6371000)/1000,distanceKm:r.downrange/1000,speedMps:r.events.at(-1).speed},hand:{km:r.downrange/1000,highKm:r.peak/1000}};
   seedRNG(603);animEnabled=false;_flightResolving=true;
   bCheck(r.terminal==='loss'||!rollMissionEvents(ctx),'Unsupported separate mission anomaly');
   finalizeLaunch(ctx,{log:r.terminal==='orbit'?'Measured native insertion accepted':'Measured native physical loss accepted'});
   bAudit(state);bCheck(!state.launchTxn&&requestReceipt(j.request)?.status==='resolved'&&hullById(j.hull).status===(r.terminal==='orbit'?'expended':'lost'),'Original settlement failed');
   const before=JSON.parse(old);for(const x of before.hulls.filter(x=>x.id!==j.hull))bCheck(bEq(x,hullById(x.id)),'Settlement changed another hull');
   bCheck(state.flights===before.flights&&state.successes===before.successes+(r.terminal==='orbit'?1:0),'Flight count or success applied incorrectly');
   if(j.fault)bCheck((state.investigations||[]).some(i=>i.flight===j.transaction&&i.sub==='propulsion'&&bEq(i.reads,j.fault.reads)),'Original propulsion investigation did not preserve readings');
   const current=JSON.stringify(state),receipt={jobId:j.jobId,jobHash:r.jobHash,design:j.design,hull:j.hull,transaction:j.transaction,request:j.request,risk:j.risk,profile:j.profile,sequence:j.sequence,weather:j.weather,day:j.day,dayOrigin:j.dayOrigin,fault:j.fault,forecastFault:j.forecastFault,terminal:r.terminal,sha256:envelope.sha256,settledHash:await bHash(current)};
   bPreview={current,receipt,flight:{program:r.program,terminal:r.terminal,peri:r.peri,apo:r.apo,peak:r.peak,time:r.time,fuel:r.fuel,peakQ:r.peakQ,peakG:r.peakG,faultEvent:faultEvent||null,status:r.status}};bNotice='Verified '+r.terminal+'; inspect the shadow before applying.';
 }finally{state=JSON.parse(old);bClearTransient();}
 return bView();
}
function bApply(){
 bCheck(bLab?.phase==='pending'&&bPreview&&bLab.active&&JSON.stringify(state)===bLab.current,'Preview the active job first');
 bLab.last={before:bSummary(JSON.parse(bLab.active.before)),pending:bSummary(JSON.parse(bLab.current))};
 bLab.current=bPreview.current;bLab.receipts.push(bPreview.receipt);bLab.active=null;bLab.phase='settled';state=JSON.parse(bLab.current);bPreview=null;bNotice='Applied exactly once. Save a checkpoint before dispatching another ready hull.';return bView();
}
async function bCancel(){
 bCheck(bLab?.phase==='pending'&&bLab.active,'No pending job');const j=await bValidateJob(bLab.active.job);
 bCheck(await bHash(bLab.active.before)===j.readyHash,'Ready snapshot changed');bLab.cancelled.push(j.jobId);bLab.current=bLab.active.before;bLab.active=null;bLab.phase=bLab.receipts.length?'settled':'ready';state=JSON.parse(bLab.current);bPreview=null;bClearTransient();bNotice='Cancelled: exact pre-launch state and ready hull restored.';return bView();
}
async function bSave(){bCheck(bLab,'No campaign');return bWrap({...bLab,currentHash:await bHash(bLab.current)});}
async function bRestore(envelope){
 const x=await bUnwrap(envelope);bHeader(x);bCheck(bGuid(x.campaignId)&&['ready','pending','settled'].includes(x.phase)&&Array.isArray(x.receipts)&&Array.isArray(x.cancelled)&&x.cancelled.every(bGuid)&&new Set(x.cancelled).size===x.cancelled.length&&await bHash(x.current)===x.currentHash,'Invalid checkpoint identity or current snapshot');
 const cur=JSON.parse(x.current);bAudit(cur);const settled=new Set(),owned=new Set();
 for(const [index,r] of x.receipts.entries()){
   const p=BProfiles[bProfile(r.hull,index+1)];
   bCheck(p&&r.profile===bProfile(r.hull,index+1)&&r.sequence===bSequence(x.receipts.slice(0,index),r.hull)&&r.transaction==='ltx'+(index+1)&&r.risk===p.risk&&r.weather===p.weather&&bEq(r.day,p.day)&&r.dayOrigin===p.dayOrigin&&bEq(r.fault,p.fault)&&bEq(r.forecastFault,p.forecastFault),'Historical frozen profile mismatch');
   if(p.fault)bCheck((cur.investigations||[]).some(i=>i.flight===r.transaction&&i.sub==='propulsion'&&bEq(i.reads,p.fault.reads)),'Missing original propulsion investigation');
   bCheck(bGuid(r.jobId)&&bDigest(r.jobHash)&&bDigest(r.sha256)&&bDigest(r.settledHash)&&bDesign(r.hull)?.id===r.design&&r.request==='lab-launch:'+r.jobId&&['orbit','loss'].includes(r.terminal)&&!settled.has(r.jobId)&&!owned.has(r.hull)&&!x.cancelled.includes(r.jobId),'Invalid historical receipt');
   const rr=cur.requestReceipts?.[r.request];bCheck(rr?.status==='resolved'&&rr.resultId===r.transaction&&rr.subjectId===r.hull&&cur.hulls.find(h=>h.id===r.hull)?.status===(r.terminal==='orbit'?'expended':'lost'),'Missing original receipt or hull disposition');settled.add(r.jobId);owned.add(r.hull);
 }
 bCheck(cur.successes===x.receipts.filter(r=>r.terminal==='orbit').length&&cur.flights===x.receipts.length+(x.phase==='pending'?1:0),'Checkpoint flight ledger differs from original receipts');
 if(x.phase==='pending'){
   const a=x.active,j=await bValidateJob(a?.job),before=JSON.parse(a.before);bAudit(before);
   bCheck(j.campaignId===x.campaignId&&j.hull===a.hull&&j.design===a.design&&j.transaction===a.transaction&&j.risk===a.risk&&!settled.has(j.jobId)&&!owned.has(j.hull)&&!x.cancelled.includes(j.jobId)&&j.sequence===bSequence(x.receipts,j.hull)&&j.readyHash===await bHash(a.before)&&j.pendingHash===x.currentHash&&cur.launchTxn?.id===j.transaction&&cur.launchTxn.hullId===j.hull&&cur.launchTxn.requestId===j.request&&before.flights===x.receipts.length&&!before.launchTxn,'Pending checkpoint identity mismatch');
   bCheck(!x.receipts.length||x.receipts.at(-1).settledHash===j.readyHash,'Pending state does not descend from previous settlement');const order=before.hangar.find(h=>h.id===j.order&&h.hullId===j.hull);bCheck(order&&bEq(order.spec,cur.launchTxn.spec)&&cur.launchTxn.applied.liftoff,'Pending ready hull mismatch');bConditions(cur.launchTxn,j);
 }else bCheck(!x.active&&!cur.launchTxn&&((x.phase==='settled')===!!x.receipts.length)&&(!x.receipts.length||x.receipts.at(-1).settledHash===x.currentHash),'Settled checkpoint no longer matches receipt');
 // Check the original launch receipt set; no hidden extra launch or duplicate.
 const original=Object.values(cur.requestReceipts||{}).filter(r=>r.kind==='launch');bCheck(original.length===cur.flights,'Original receipt ledger length differs');
 delete x.currentHash;bLab=x;state=cur;bPreview=null;bClearTransient();bNotice='Checkpoint restored. Original hull and transaction audit passed.';return bView();
}
