// Disposable experiment only. Runs beside the unchanged pinned browser engine in a dedicated worker.
const G6={protocol:'ov-career-flight-v1',source:'01c229da6d460ff7797189dfcfc7f46462d09f23',saveVersion:142,fixture:'disposable-engineer-602',package:'7aaf396d4c582e6705c19d6cd070105f0a8e379b0c67f38261e9db7389c32bf7',mission:'first_sat'};
const g6Check=(x,msg)=>{if(!x)throw Error(msg)};
const g6Hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const g6Wrap=async x=>{const payload=JSON.stringify(x);return {payload,sha256:await g6Hash(payload)}};
const g6Unwrap=async e=>{g6Check(e&&typeof e.payload==='string'&&e.payload.length<4000000&&e.sha256===await g6Hash(e.payload),'File checksum or size invalid');return JSON.parse(e.payload)};
function g6Head(x){for(const [k,v] of Object.entries(G6))g6Check(x[k]===v,'Unsupported '+k);}
function g6Summary(){return {money:state.money,day:absDay(),flights:state.flights,successes:state.successes,rep:state.rep,science:state.science,hulls:hullList().map(h=>({id:h.id,status:h.status})),completed:!!state.completed.first_sat,transaction:state.launchTxn?.id||null};}
let g6Lab=null,g6Preview=null;
function g6Fixture(){
 seedRNG(602);newGame('engineer');hideModal();animEnabled=false;
 RESEARCH.forEach(r=>state.research[r.id]=true);for(const e in ENGINES)state.unlocked[e]=true;
 state.money=900;state.rep=500;state.padLevel=9;state.launchPolicy='bold';
 for(const m of MISSIONS){if(m.id==='first_sat')break;state.completed[m.id]=true;}
 state.activeMission='first_sat';state.company='Orbital Ventures Bridge Lab';
 state.stages=[{eng:'kerolox_mk1',count:6,prop:95},{eng:'hyper_storable',count:1,prop:14}];
 state.boosters={count:0,prop:0,eng:'solid_srb'};state.outside=null;state.build=null;
 g6Check(queueBuild(true,'lab-build'),'Original queue rejected fixture');for(let i=0;i<100&&buildQueueList().length;i++)advanceDays(1);
 g6Check(hangarList().length===1,'Expected one ready hull');hideModal();
}
async function g6Prepare(){
 g6Fixture();const before=JSON.stringify(state),beforeSummary=g6Summary();
 let ctx=null;const original=holdOnPad;holdOnPad=c=>{ctx=c;return true;};
 try{const h=hangarList()[0];g6Check(launchFromHangar(h.id,h.hullId,'lab-launch'),'Launch rejected');}finally{holdOnPad=original;}
 g6Check(ctx&&state.launchTxn&&ctx.outcome.kind==='success'&&!ctx.crewed&&!ctx.routine&&ctx.m.id==='first_sat'&&!hullRecoveryFitted(ctx.hullId),'Fixture no longer supports nominal frozen risk');
 const f=fmVehicleOf(flightPhysicsSpec(ctx.m,ctx.v,{}));
 g6Check(JSON.stringify(f)===JSON.stringify(G6Hardware),'Resolved hardware differs from native');
 const pending=JSON.stringify(state),pendingSummary=g6Summary(),jobId=crypto.randomUUID();
 const job=await g6Wrap({...G6,jobId,hull:ctx.hullId,transaction:ctx.transactionId,pendingHash:await g6Hash(pending),launchMass:G6Hardware.stages.reduce((a,x)=>a+x.dry+x.prop,G6Hardware.payload+G6Hardware.fairing.mass),lowerFuel:f.stages[0].prop,upperFuel:f.stages[1].prop});
 g6Lab={...G6,phase:'pending',before,pending,job,beforeSummary,pendingSummary,receipt:null,current:pending};g6Preview=null;
 return g6View();
}
function g6View(){g6Check(g6Lab,'Prepare or restore a lab first');return {phase:g6Lab.phase,before:g6Lab.beforeSummary,pending:g6Lab.pendingSummary,current:g6Summary(),preview:g6Preview?.summary||null,terminal:g6Preview?.terminal||null,receipt:g6Lab.receipt,job:g6Lab.job};}
function g6Compare(actual,expected,path='trace'){
 if(typeof expected==='number'){g6Check(typeof actual==='number'&&Number.isFinite(actual)&&Math.abs(actual-expected)<=Math.max(.005,Math.abs(expected)*1e-8),'Invalid '+path);return;}
 if(expected&&typeof expected==='object'){g6Check(actual&&typeof actual==='object'&&Object.keys(actual).length===Object.keys(expected).length,'Invalid '+path);for(const k of Object.keys(expected))g6Compare(actual[k],expected[k],path+'.'+k);return;}
 g6Check(actual===expected,'Invalid '+path);
}
async function g6Inspect(envelope){
 g6Preview=null;g6Check(g6Lab,'No active lab');const r=await g6Unwrap(envelope),job=await g6Unwrap(g6Lab.job);
 for(const k of ['protocol','source','saveVersion','jobId','hull','transaction'])g6Check(r[k]===job[k],'Result does not match '+k);
 g6Check(r.jobHash===g6Lab.job.sha256,'Wrong job digest');
 if(g6Lab.phase==='settled'){g6Check(g6Lab.receipt===envelope.sha256,'Already settled with a different result');return g6View();}
 g6Check(g6Lab.phase==='pending','No pending launch');
 const reference=G6References[r.program];g6Check(reference,'Unknown command program');
 const {jobId,jobHash,hull,transaction,...trace}=r;
 g6Compare(trace,reference);
 g6Check(Math.abs(job.launchMass-r.mass-r.consumed-r.discarded)<.005&&r.fuel>=0&&r.fuel<=job.upperFuel,'Bad propellant ledger');
 const rad=Math.hypot(r.px,r.py),vel=Math.hypot(r.vx,r.vy),h=r.py*r.vx-r.px*r.vy,energy=vel*vel/2-3.986004418e14/rad,a=-3.986004418e14/(2*energy),ecc=Math.sqrt(Math.max(0,1+2*energy*h*h/(3.986004418e14**2)));
 g6Check(Math.abs(a*(1-ecc)-6371000-r.peri)<1&&Math.abs(a*(1+ecc)-6371000-r.apo)<1,'Orbit recomputation mismatch');
 const old=JSON.stringify(state);g6Check(old===g6Lab.pending,'Pending state changed');
 try{
   state=JSON.parse(g6Lab.pending);const tx=state.launchTxn,ctx=launchTransactionContext(tx);
   g6Check(tx.id===job.transaction&&tx.hullId===job.hull&&tx.outcome.kind==='success'&&tx.applied.liftoff,'Stored launch unavailable');
   ctx.byHand=true;
   if(r.terminal==='loss')ctx.outcome={...ctx.outcome,kind:'loss',subsystem:'structures',failPhase:'ascent',failAt:r.time,story:'Native programmed cutoff and hull load loss',lost:{t:r.time,altitudeKm:(rad-6371000)/1000,speedMps:vel}};
   else ctx.outcome={...ctx.outcome,story:'Native 200 km orbital insertion'};
   seedRNG(603);animEnabled=false;_flightResolving=true;
   // Native flight has already performed insertion. Use original anomaly and settlement, not a second fictional insertion.
   g6Check(r.terminal==='loss'||!rollMissionEvents(ctx),'Unsupported mission event'); // fixed settlement seed; stop on an unsupported anomaly
   finalizeLaunch(ctx,{log:r.terminal==='orbit'?'Native insertion accepted':'Native physical loss accepted'});
   g6Check(!state.launchTxn&&requestReceipt('lab-launch').status==='resolved','Browser settlement did not resolve');
   g6Preview={receipt:envelope.sha256,current:JSON.stringify(state),summary:g6Summary(),terminal:r.terminal};
 }finally{state=JSON.parse(old);_flightResolving=false;hideModal();}
 return g6View();
}
function g6Apply(){g6Check(g6Lab?.phase==='pending'&&g6Preview,'Preview a matching result first');g6Check(JSON.stringify(state)===g6Lab.pending,'Pending state changed');g6Lab.current=g6Preview.current;g6Lab.receipt=g6Preview.receipt;g6Lab.phase='settled';state=JSON.parse(g6Lab.current);g6Preview=null;return g6View();}
function g6Cancel(){g6Check(g6Lab?.phase==='pending','No pending job');g6Lab.phase='cancelled';g6Lab.current=g6Lab.before;state=JSON.parse(g6Lab.before);g6Preview=null;return g6View();}
async function g6Save(){g6Check(g6Lab,'No lab to save');return g6Wrap(g6Lab);}
async function g6Restore(envelope){
 const x=await g6Unwrap(envelope);g6Head(x);g6Check(['pending','settled','cancelled'].includes(x.phase),'Invalid checkpoint phase');const j=await g6Unwrap(x.job);g6Head(j);
 g6Check(j.pendingHash===await g6Hash(x.pending)&&typeof x.before==='string'&&typeof x.current==='string','Invalid pending snapshot');
 const pre=JSON.parse(x.before),pending=JSON.parse(x.pending),cur=JSON.parse(x.current);
 g6Check([pre,pending,cur].every(s=>s.company==='Orbital Ventures Bridge Lab')&&[pre,pending].every(s=>s.activeMission==='first_sat')&&pre.flights===0&&pending.flights===1&&pending.launchTxn?.id===j.transaction&&pending.launchTxn.hullId===j.hull&&pending.launchTxn.outcome.kind==='success','Not a supported disposable career');
 g6Check(x.phase==='pending'?x.current===x.pending&&x.receipt===null:x.phase==='cancelled'?x.current===x.before&&x.receipt===null:typeof x.receipt==='string'&&x.receipt.length===64&&!cur.launchTxn&&cur.requestReceipts?.['lab-launch']?.status==='resolved','Invalid checkpoint state');
 g6Lab=x;state=cur;g6Preview=null;animEnabled=false;_flightResolving=false;return g6View();
}
