// Disposable experiment only. Runs beside the unchanged pinned browser engine in a dedicated worker.
const G6={protocol:'ov-career-flight-v3',source:'01c229da6d460ff7797189dfcfc7f46462d09f23',saveVersion:142,fixture:'disposable-weather-602',package:'7aaf396d4c582e6705c19d6cd070105f0a8e379b0c67f38261e9db7389c32bf7',mission:'first_sat'};
const g6Check=(x,msg)=>{if(!x)throw Error(msg)};
const g6Hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const g6Wrap=async x=>{const payload=JSON.stringify(x);return {payload,sha256:await g6Hash(payload)}};
const g6Unwrap=async e=>{g6Check(e&&typeof e.payload==='string'&&e.payload.length<4000000&&e.sha256===await g6Hash(e.payload),'File checksum or size invalid');return JSON.parse(e.payload)};
function g6Head(x){for(const [k,v] of Object.entries(G6))g6Check(x[k]===v,'Unsupported '+k);}
function g6Summary(){return {money:state.money,day:absDay(),flights:state.flights,successes:state.successes,rep:state.rep,science:state.science,hulls:hullList().map(h=>({id:h.id,status:h.status})),completed:!!state.completed.first_sat,transaction:state.launchTxn?.id||null};}
const CONDITIONS={
 ordinary:{seed:602,weather:'go',risk:'nominal',jet:30.4},
 'strong-wind':{seed:603,weather:'wind',risk:'nominal',jet:69.6},
 'pump-failure':{seed:610,weather:'go',risk:'propulsion',jet:30.4}
};
const same=(a,b)=>stableRecordJson(a)===stableRecordJson(b);
const checkDigest=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const checkGuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const frozenDay=c=>({seed:574521433,jet:c.jet,at:9542.1,low:3.7,to:72.9,gust:1.3,heading:90,shear:0});
const frozenFault=c=>c.risk==='propulsion'?{part:'pump',reads:[['Chamber pressure','sagged over two seconds'],['Vibration','a rising whine'],['Pump speed','ran away']],t:307.5}:null;
function g6Conditions(tx,j){
 const c=CONDITIONS[j.scenario],o=tx?.outcome;
 g6Check(c&&tx.draws.weather.id===c.weather&&same(o,tx.draws.outcome)&&!o.steer&&same(o.day,frozenDay(c))&&same(o.fault||null,frozenFault(c))&&!o.flown,'Original frozen weather or fault differs from supported profile');
 g6Check(c.risk==='propulsion'?o.kind==='loss'&&o.subsystem==='propulsion'&&o.failPhase==='ascent':o.kind==='success'&&o.subsystem==null&&o.failPhase==null,'Unsupported independent reliability draw');
 g6Check(j.weather===c.weather&&j.risk===c.risk&&j.launchSeed===c.seed&&same(j.day,o.day)&&same(j.fault,o.fault||null),'Job conditions do not match original frozen draw');
}
function g6Audit(s){const issues=auditLifecycleState(s);g6Check(!issues.length,'Original lifecycle: '+issues.join('; '));}
async function g6ValidateJob(w){
 const j=await g6Unwrap(w);g6Head(j);const c=CONDITIONS[j.scenario];
 g6Check(c&&checkGuid(j.jobId)&&j.hull==='hull_1'&&j.transaction==='ltx1'&&j.request==='lab-launch:'+j.jobId&&j.order==='ord1'&&checkDigest(j.readyHash)&&checkDigest(j.pendingHash)&&j.risk===c.risk&&j.weather===c.weather&&j.launchSeed===c.seed&&same(j.day,frozenDay(c))&&same(j.fault,frozenFault(c)),'Invalid job identity or profile');
 g6Check(j.launchMass===G6Hardware.stages.reduce((a,x)=>a+x.dry+x.prop,G6Hardware.payload+G6Hardware.fairing.mass)&&j.lowerFuel===G6Hardware.stages[0].prop&&j.upperFuel===G6Hardware.stages[1].prop,'Invalid hardware ledger');
 return j;
}
let g6Lab=null,g6Preview=null;
function g6Fixture(){
 seedRNG(602);newGame('engineer');hideModal();animEnabled=false;
 RESEARCH.forEach(r=>state.research[r.id]=true);for(const e in ENGINES)state.unlocked[e]=true;
 state.money=900;state.rep=500;state.padLevel=9;state.launchPolicy='bold';
 for(const m of MISSIONS){if(m.id==='first_sat')break;state.completed[m.id]=true;}
 state.activeMission='first_sat';state.company='Orbital Ventures Weather Lab G6c';
 state.stages=[{eng:'kerolox_mk1',count:6,prop:95},{eng:'hyper_storable',count:1,prop:14}];
 state.boosters={count:0,prop:0,eng:'solid_srb'};state.outside=null;state.build=null;
 g6Check(queueBuild(true,'lab-build'),'Original queue rejected fixture');for(let i=0;i<100&&buildQueueList().length;i++)advanceDays(1);
 g6Check(hangarList().length===1,'Expected one ready hull');hideModal();
}
async function g6Prepare(scenario){
 const c=CONDITIONS[scenario];g6Check(c,'Choose a supported browser condition');
 g6Fixture();const before=JSON.stringify(state),beforeSummary=g6Summary();
 const jobId=crypto.randomUUID(),request='lab-launch:'+jobId;let ctx=null;const original=holdOnPad;seedRNG(c.seed);_sky=null;holdOnPad=c=>{ctx=c;return true;};
 try{const h=hangarList()[0];g6Check(launchFromHangar(h.id,h.hullId,request),'Launch rejected');}finally{holdOnPad=original;}
 g6Check(ctx&&state.launchTxn&&!ctx.crewed&&!ctx.routine&&ctx.m.id==='first_sat'&&!hullRecoveryFitted(ctx.hullId),'Fixture no longer supports the frozen launch');
 const physics=flightPhysicsSpec(ctx.m,ctx.v,{}),f=fmVehicleOf(physics);
 g6Check(same(f,G6Hardware)&&same(physics.body,G6Body),'Resolved hardware differs from native');
 g6Audit(state);
 const pending=JSON.stringify(state),pendingSummary=g6Summary(),conditions={scenario,launchSeed:c.seed,weather:state.launchTxn.draws.weather.id,risk:c.risk,day:ctx.outcome.day,fault:ctx.outcome.fault||null};
 g6Conditions(state.launchTxn,conditions);
 const job=await g6Wrap({...G6,...conditions,jobId,request,order:'ord1',readyHash:await g6Hash(before),hull:ctx.hullId,transaction:ctx.transactionId,pendingHash:await g6Hash(pending),launchMass:G6Hardware.stages.reduce((a,x)=>a+x.dry+x.prop,G6Hardware.payload+G6Hardware.fairing.mass),lowerFuel:f.stages[0].prop,upperFuel:f.stages[1].prop});
 g6Lab={...G6,scenario,phase:'pending',before,pending,job,beforeSummary,pendingSummary,receipt:null,current:pending};g6Preview=null;
 return g6View();
}
function g6View(){g6Check(g6Lab,'Prepare or restore a lab first');return {scenario:g6Lab.scenario,conditions:JSON.parse(g6Lab.job.payload),flight:g6Preview?.flight||g6Lab.flight||null,phase:g6Lab.phase,before:g6Lab.beforeSummary,pending:g6Lab.pendingSummary,current:g6Summary(),preview:g6Preview?.summary||null,terminal:g6Preview?.terminal||null,receipt:g6Lab.receipt,job:g6Lab.job};}
function g6Compare(actual,expected,path='trace'){
 if(typeof expected==='number'){g6Check(typeof actual==='number'&&Number.isFinite(actual)&&Math.abs(actual-expected)<=Math.max(.005,Math.abs(expected)*1e-8),'Invalid '+path);return;}
 if(expected&&typeof expected==='object'){g6Check(actual&&typeof actual==='object'&&Object.keys(actual).length===Object.keys(expected).length,'Invalid '+path);for(const k of Object.keys(expected))g6Compare(actual[k],expected[k],path+'.'+k);return;}
 g6Check(actual===expected,'Invalid '+path);
}
async function g6Inspect(envelope){
 g6Preview=null;g6Check(g6Lab,'No active lab');const r=await g6Unwrap(envelope),job=await g6ValidateJob(g6Lab.job);
 for(const k of ['protocol','source','saveVersion','jobId','hull','transaction','request','order','scenario','weather','risk'])g6Check(r[k]===job[k],'Result does not match '+k);
 g6Check(r.jobHash===g6Lab.job.sha256,'Wrong job digest');
 if(g6Lab.phase==='settled'){g6Check(g6Lab.receipt===envelope.sha256,'Already settled with a different result');return g6View();}
 g6Check(g6Lab.phase==='pending','No pending launch');
 g6Check(same(r.day,job.day)&&same(r.fault,job.fault),'Result has different original conditions');
 g6Check(r.program==='nominal','Frozen program cannot be changed');const reference=G6References[job.scenario];g6Check(reference,'Unknown command program');
 const {jobId,jobHash,hull,transaction,request,order,...trace}=r;
 g6Compare(trace,reference);
 g6Check(Math.abs(job.launchMass-r.mass-r.consumed-r.discarded)<.005&&r.fuel>=0&&r.fuel<=(r.stage===0?job.lowerFuel:job.upperFuel),'Bad propellant ledger');
 const rad=Math.hypot(r.px,r.py),vel=Math.hypot(r.vx,r.vy),h=r.py*r.vx-r.px*r.vy,energy=vel*vel/2-3.986004418e14/rad,a=-3.986004418e14/(2*energy),ecc=Math.sqrt(Math.max(0,1+2*energy*h*h/(3.986004418e14**2)));
 g6Check(Math.abs(a*(1-ecc)-6371000-r.peri)<1&&Math.abs(a*(1+ecc)-6371000-r.apo)<1,'Orbit recomputation mismatch');
 const wind=dayWind(job.day);g6Check(r.windSamples.length===14,'Wind profile sample count');
 for(const w of r.windSamples){const [along,across]=wind(w.h);g6Check(Math.abs(w.along-along)<1e-9&&Math.abs(w.across-across)<1e-9,'Native wind differs from original browser function');}
 const old=JSON.stringify(state);g6Check(old===g6Lab.pending,'Pending state changed');
 try{
   state=JSON.parse(g6Lab.pending);const tx=state.launchTxn,ctx=launchTransactionContext(tx);
   g6Check(tx.id===job.transaction&&tx.hullId===job.hull&&tx.requestId===job.request&&tx.applied.liftoff,'Stored launch unavailable');
   g6Conditions(tx,job);const physics=flightPhysicsSpec(ctx.m,ctx.v,{});g6Check(same(fmVehicleOf(physics),G6Hardware)&&same(physics.body,G6Body),'Frozen hardware changed');ctx.byHand=true;
   const faultEvent=r.events.find(e=>e.kind==='Frozen propulsion failure');
   g6Check(job.fault?!!faultEvent&&Math.abs(faultEvent.time-job.fault.t)<1e-7&&r.terminal==='loss':!faultEvent,'Frozen propulsion event mismatch');
   if(r.terminal==='loss')ctx.outcome={...ctx.outcome,kind:'loss',subsystem:job.fault?'propulsion':'structures',failPhase:'ascent',govPhase:'ascent',failAt:job.fault?.t??r.time,story:job.fault?'Frozen turbopump fault; native unpowered trajectory: '+r.status:'Native physical flight loss: '+r.status,lost:{t:r.time,altitudeKm:(rad-6371000)/1000,distanceKm:r.downrange/1000,speedMps:r.events.at(-1).speed},hand:{km:r.downrange/1000,highKm:r.peak/1000}};
   else ctx.outcome={...ctx.outcome,story:'Native orbital insertion in frozen launch-day wind',hand:{km:r.downrange/1000,highKm:r.peak/1000}};
   seedRNG(603);animEnabled=false;_flightResolving=true;
   // Native flight has already performed insertion. Use original anomaly and settlement, not a second fictional insertion.
   g6Check(r.terminal==='loss'||!rollMissionEvents(ctx),'Unsupported mission event'); // fixed settlement seed; stop on an unsupported anomaly
   finalizeLaunch(ctx,{log:r.terminal==='orbit'?'Native insertion accepted':'Native physical loss accepted'});
   g6Audit(state);g6Check(!state.launchTxn&&requestReceipt(job.request).status==='resolved'&&state.flights===1&&state.successes===(r.terminal==='orbit'?1:0)&&hullById(job.hull).status===(r.terminal==='orbit'?'expended':'lost'),'Browser settlement did not resolve');
   g6Preview={receipt:envelope.sha256,current:JSON.stringify(state),summary:g6Summary(),terminal:r.terminal,flight:{terminal:r.terminal,time:r.time,peak:r.peak,peri:r.peri,apo:r.apo,peakQ:r.peakQ,peakG:r.peakG,fuel:r.fuel,faultEvent:faultEvent||null,status:r.status}};
 }finally{state=JSON.parse(old);_flightResolving=false;hideModal();}
 return g6View();
}
function g6Apply(){g6Check(g6Lab?.phase==='pending'&&g6Preview,'Preview a matching result first');g6Check(JSON.stringify(state)===g6Lab.pending,'Pending state changed');g6Lab.current=g6Preview.current;g6Lab.receipt=g6Preview.receipt;g6Lab.flight=g6Preview.flight;g6Lab.phase='settled';state=JSON.parse(g6Lab.current);g6Preview=null;return g6View();}
function g6Cancel(){g6Check(g6Lab?.phase==='pending','No pending job');g6Lab.phase='cancelled';g6Lab.current=g6Lab.before;state=JSON.parse(g6Lab.before);g6Preview=null;return g6View();}
async function g6Save(){g6Check(g6Lab,'No lab to save');return g6Wrap({...g6Lab,currentHash:await g6Hash(g6Lab.current)});}
async function g6Restore(envelope){
 const x=await g6Unwrap(envelope);g6Head(x);g6Check(['pending','settled','cancelled'].includes(x.phase),'Invalid checkpoint phase');const j=await g6ValidateJob(x.job);g6Check(x.scenario===j.scenario,"Wrong checkpoint scenario");
 g6Check(j.pendingHash===await g6Hash(x.pending)&&j.readyHash===await g6Hash(x.before)&&x.currentHash===await g6Hash(x.current)&&typeof x.before==='string'&&typeof x.current==='string','Invalid pending snapshot');
 const pre=JSON.parse(x.before),pending=JSON.parse(x.pending),cur=JSON.parse(x.current);
 g6Check([pre,pending,cur].every(s=>s.company==='Orbital Ventures Weather Lab G6c')&&[pre,pending].every(s=>s.activeMission==='first_sat')&&pre.flights===0&&pending.flights===1&&pending.launchTxn?.id===j.transaction&&pending.launchTxn.hullId===j.hull&&pending.launchTxn.requestId===j.request&&pending.launchTxn.applied.liftoff,'Not a supported disposable career');
 g6Check(x.phase==='pending'?x.current===x.pending&&x.receipt===null:x.phase==='cancelled'?x.current===x.before&&x.receipt===null:typeof x.receipt==='string'&&x.receipt.length===64&&!cur.launchTxn&&cur.requestReceipts?.[j.request]?.status==='resolved'&&cur.requestReceipts[j.request].subjectId===j.hull&&cur.requestReceipts[j.request].resultId===j.transaction&&cur.flights===1,'Invalid checkpoint state');
 g6Check(pre.hangar.some(h=>h.id===j.order&&h.hullId===j.hull&&same(h.spec,pending.launchTxn.spec)),'Ready hull mismatch');g6Conditions(pending.launchTxn,j);if(x.phase==='settled')g6Check(x.flight&&cur.successes===(x.flight.terminal==='orbit'?1:0)&&cur.hulls.find(h=>h.id===j.hull)?.status===(x.flight.terminal==='orbit'?'expended':'lost'),'Settled hull mismatch');delete x.currentHash;[pre,pending,cur].forEach(g6Audit);g6Lab=x;state=cur;g6Preview=null;animEnabled=false;_flightResolving=false;return g6View();
}
