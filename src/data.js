/* ============================================================
   ORBITAL VENTURES — M1 vertical slice
   Core loop: design (rocket equation) → launch → economy → research
   ============================================================ */
const G0 = 9.81;
/* Gate 1: one public truth and vocabulary contract. Content must say what kind
   of claim it is instead of letting historical fact, counterfactual campaign
   fiction, and schematic visualization blur together. These records are plain
   JSON-safe data so docs/tests/UI can consume the same authority. */
const TRUTH_KINDS=Object.freeze({
  history:{label:'Historical record',badge:'HISTORY',description:'A sourced event or capability from real spaceflight history.'},
  fiction:{label:'Alternate-history fiction',badge:'ALT-HISTORY',description:'A counterfactual event or institution that exists only in this campaign.'},
  schematic:{label:'Schematic visualization',badge:'SCHEMATIC',description:'Real relationships shown at deliberately non-literal scale or timing.'},
  simulation:{label:'Simulation rule',badge:'SIMULATION',description:'A gameplay abstraction, estimate, or decision model rather than a sourced measurement.'},
  speculative:{label:'Speculative engineering',badge:'CONCEPT',description:'A studied concept whose demonstrated performance is not established fact.'},
});
const CONTENT_SOURCES=Object.freeze({
  voyager_heliopause:Object.freeze({kind:'history',title:'Voyager 1',publisher:'NASA Science',url:'https://science.nasa.gov/mission/voyager/voyager-1/'}),
  oort_cloud:Object.freeze({kind:'schematic',title:'Oort Cloud facts',publisher:'NASA Science',url:'https://science.nasa.gov/solar-system/oort-cloud/facts/'}),
  daedalus_study:Object.freeze({kind:'speculative',title:'Project Daedalus final study',publisher:'Journal of the British Interplanetary Society',url:'https://ui.adsabs.harvard.edu/abs/1978JBIS...31S...1B/abstract'}),
  daedalus_history:Object.freeze({kind:'history',title:'Project Daedalus final study record',publisher:'NASA ADS',url:'https://ui.adsabs.harvard.edu/abs/1978JBIS...31S...1B/abstract'}),
});
const GAME_TRUTH=Object.freeze({
  premise:Object.freeze({kind:'fiction',text:'A government-enabled public-private launch venture is founded in 1942. Its institutions, contracts, and achievements form an alternate history.'}),
  physics:Object.freeze({kind:'simulation',text:'The rocket equation and mission budgets are authoritative simulation inputs; costs, schedules, reliability, and operations are decision-bearing abstractions.'}),
  maps:Object.freeze({kind:'schematic',text:'Orbital angles use modeled geometry, while body sizes, orbital radii, travel playback, and scene spacing are schematic.'}),
  calendar:Object.freeze({rule:'real Gregorian calendar: variable month lengths (28-31 days), leap years on the standard divisible-by-4/not-100/except-400 rule', nominalMonthDays:365.2425/12}),
  currency:Object.freeze({symbol:'$',suffix:'M',basis:'millions of nominal campaign-year US dollars; no inflation model'}),
  units:Object.freeze({money:'millions of nominal campaign-year US dollars ($M); no inflation model',mass:'metric tonnes (t) or kilograms (kg)',velocity:'metres per second (m/s)',duration:'30-day campaign months and whole mission days',reliability:'modeled probability, not a safety certification'}),
});
const LIFECYCLE_TERMS=Object.freeze({
  family:'A named design lineage and its accumulated heritage.',
  order:'A paid manufacturing commitment for one physical article.',
  hull:'One serial-numbered physical vehicle owned by exactly one lifecycle state.',
  transaction:'One launch attempt joining an exact mission, hull, quote, timeline, resolved draws, and next required action.',
  history:'The resolved event record for a hull or mission; distinct from the permanent campaign annals.',
  annals:'The permanent campaign-wide record of significant resolved events.',
});
const LIFECYCLE_SCHEMA_VERSION=2;
const ORDER_STATUSES=Object.freeze(['queued','building','paused','fulfilled','cancelled']);
const HULL_STATUSES=Object.freeze(['hangar','preparing','in-flight','in-orbit','docked','recovered','expended','lost','scrapped']);
const LAUNCH_TRANSACTION_PHASES=Object.freeze(['preparing','decision','liftoff','cruise','settling','presentation','resolved','rolled-back']);
const LAUNCH_SOURCES=Object.freeze(['hangar','window','arrival','recall']);
function plainRecord(value){ return value==null?value:JSON.parse(JSON.stringify(value)); }
function finiteRecordNumber(value,fallback){ const n=Number(value); return Number.isFinite(n)?n:(fallback==null?0:fallback); }
function makeFamilyRecord(x){ x=x||{}; return {schema:LIFECYCLE_SCHEMA_VERSION,id:String(x.id||''),name:String(x.name||''),born:String(x.born||''),parentId:x.parentId||null,inherited:finiteRecordNumber(x.inherited),flights:finiteRecordNumber(x.flights),successes:finiteRecordNumber(x.successes),losses:finiteRecordNumber(x.losses),reflights:finiteRecordNumber(x.reflights),cancelled:finiteRecordNumber(x.cancelled),spec:plainRecord(x.spec||{}),config:plainRecord(x.config||null),revisions:plainRecord(x.revisions||null)}; }
const ORDER_KINDS=Object.freeze(['vehicle','station-module']);
// #119: `kind` discriminates a normal vehicle build from a station-module build sharing the same
// assembly bays. It DEFAULTS to 'vehicle', so every pre-#119 record, every existing caller and
// every Gate contract suite sees the identical shape it always did -- the module fields below are
// null on a vehicle order and are only read on the 'station-module' path.
function makeOrderRecord(x){ x=x||{}; const started=!!x.started; return {schema:LIFECYCLE_SCHEMA_VERSION,id:String(x.id||''),kind:ORDER_KINDS.includes(x.kind)?x.kind:'vehicle',familyId:x.familyId||null,hullId:x.hullId||null,missionId:String(x.missionId||''),missionName:String(x.missionName||''),name:String(x.name||''),spec:plainRecord(x.spec||{}),units:finiteRecordNumber(x.units),monthsTotal:finiteRecordNumber(x.monthsTotal),monthsLeft:finiteRecordNumber(x.monthsLeft),cost:finiteRecordNumber(x.cost),status:ORDER_STATUSES.includes(x.status)?x.status:(started?'building':'queued'),started,committed:!!x.committed,standing:!!x.standing,requestId:x.requestId||null,facilityId:x.facilityId==null?null:String(x.facilityId),moduleId:x.moduleId==null?null:String(x.moduleId),builtAbs:x.builtAbs==null?null:finiteRecordNumber(x.builtAbs),
  /* OV-C4.4: `config` is the hardware ordered, `serial` its number, `refit` the recovered hull it is built around, `stock` the yard parts it took, `run` its place in a batch, `load` its entry in the cadence buffer */
  serial:finiteRecordNumber(x.serial)||null,config:plainRecord(x.config||null),refit:x.refit||null,stock:plainRecord(x.stock||null),run:plainRecord(x.run||null),load:plainRecord(x.load||null),siteFactor:finiteRecordNumber(x.siteFactor)||1}; }
function makeHullHistoryEvent(x){ x=x||{}; return {schema:LIFECYCLE_SCHEMA_VERSION,abs:finiteRecordNumber(x.abs),outcome:String(x.outcome||''),missionId:x.missionId||null,transactionId:x.transactionId||null}; }
function makeHullRecord(x){ x=x||{}; const history=Array.isArray(x.history)?x.history:[]; return {schema:LIFECYCLE_SCHEMA_VERSION,id:String(x.id||''),serial:String(x.serial||''),familyId:x.familyId||null,familyName:String(x.familyName||'Untracked vehicle'),builtAbs:finiteRecordNumber(x.builtAbs),status:HULL_STATUSES.includes(x.status)?x.status:'hangar',flights:finiteRecordNumber(x.flights),reuseCount:finiteRecordNumber(x.reuseCount),recoveryFitted:!!x.recoveryFitted,spared:finiteRecordNumber(x.spared),...(x.cameBack!=null?{cameBack:!!x.cameBack}:null),back:plainRecord(x.back||null),config:plainRecord(x.config||null),builds:plainRecord(Array.isArray(x.builds)?x.builds:[]),history:history.map(makeHullHistoryEvent)}; }
function makeCampaignAnnal(x){ x=x||{}; return {schema:LIFECYCLE_SCHEMA_VERSION,when:String(x.when||''),y:finiteRecordNumber(x.y),kind:String(x.kind||'other'),msg:String(x.msg||''),
  /* OV-C6.1: what it was about. Left out when empty, to keep saves small. */
  ...(Number.isFinite(x.day)?{day:x.day}:{}),...(x.type?{type:String(x.type)}:{}),...(x.key?{key:String(x.key)}:{}),...(x.first?{first:true}:{}),...(x.joined?{joined:true}:{}),...(x.note?{note:String(x.note)}:{}),
  ...(Array.isArray(x.about)&&x.about.length?{about:x.about.map(a=>a.slice(0,4).map(String))}:{})}; }
// Gate 2 foreground transaction. Only JSON-safe snapshots and stable ids live
// here; callbacks, DOM nodes, animation frames, and authored mission objects are
// reconstructed projections. Applied receipts are monotonic and make replay a
// no-op after the corresponding mutation has completed.
function makeLaunchTransactionRecord(x){
  x=x||{};
  return {schema:LIFECYCLE_SCHEMA_VERSION,id:String(x.id||''),requestId:String(x.requestId||''),intentFingerprint:String(x.intentFingerprint||''),
    revision:finiteRecordNumber(x.revision),phase:LAUNCH_TRANSACTION_PHASES.includes(x.phase)?x.phase:'preparing',
    source:LAUNCH_SOURCES.includes(x.source)?x.source:'hangar',missionId:String(x.missionId||''),mission:plainRecord(x.mission||null),orderId:x.orderId||null,hullId:x.hullId||null,
    quote:plainRecord(x.quote||null),spec:plainRecord(x.spec||null),timing:plainRecord(x.timing||{}),context:plainRecord(x.context||null),
    decision:plainRecord(x.decision||null),outcome:plainRecord(x.outcome||null),resolution:plainRecord(x.resolution||null),draws:plainRecord(x.draws||{}),receipts:plainRecord(x.receipts||{}),
    applied:Object.assign({ownership:false,cash:false,stock:false,time:false,pad:false,liftoff:false,cruise:false,decision:false,outcome:false,hull:false,ledger:false,terminal:false},plainRecord(x.applied||{})),
    terminalPending:!!x.terminalPending,nextAction:x.nextAction||null};
}
function recordIsJsonSafe(record){
  const seen=new Set();
  function visit(value){
    if(value===null) return true;
    const type=typeof value;
    if(type==='string'||type==='boolean') return true;
    if(type==='number') return Number.isFinite(value);
    if(type!=='object'||seen.has(value)) return false;
    const proto=Object.getPrototypeOf(value);
    if(!Array.isArray(value)&&proto!==Object.prototype&&proto!==null) return false;
    if(typeof Object.getOwnPropertySymbols==='function'&&Object.getOwnPropertySymbols(value).length) return false;
    seen.add(value);
    for(const key of Object.keys(value)){ if(!visit(value[key])){ seen.delete(value); return false; } }
    seen.delete(value); return true;
  }
  return visit(record);
}
function lifecycleRecordErrors(kind,record){
  const errors=[];
  if(!record||typeof record!=='object') return ['record must be an object'];
  if(record.schema!==LIFECYCLE_SCHEMA_VERSION) errors.push('schema');
  if(!record.id && kind!=='annal' && kind!=='history') errors.push('id');
  if(kind==='family' && !record.name) errors.push('name');
  if(kind==='order' && (!record.missionId||!ORDER_STATUSES.includes(record.status))) errors.push('missionId/status');
  if(kind==='hull' && (!record.serial||!HULL_STATUSES.includes(record.status))) errors.push('hull identity/status');
  if(kind==='transaction' && (!record.requestId||!record.missionId||!LAUNCH_TRANSACTION_PHASES.includes(record.phase))) errors.push('transaction identity/phase');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
/* Docking D0: one JSON-safe authority for flight docking interfaces. These
   records are deliberately separate from the parts bench's structural attach
   nodes and the Station Bench's cosmetic 3D port layout. */
const DOCKING_SCHEMA_VERSION=1;
const DOCKING_STANDARDS=Object.freeze(['probe_drogue','androgynous','berthing']);
const DOCKING_SIZES=Object.freeze(['small','standard','heavy']);
const DOCKING_ROLES=Object.freeze(['active','passive','androgynous']);
const DOCKING_SERVICE_KEYS=Object.freeze(['crew','cargo','fuel','power','data','permanent']);
const DOCKING_OPERATION_STATUSES=Object.freeze(['planned','reserved','approach','soft_capture','hard_dock','released','failed']);
const DOCKING_BERTH_KINDS=Object.freeze(['visiting','permanent']);
const DOCKING_TRANSFER_KINDS=Object.freeze(['crew_rotation','resupply','module_delivery','none']);
const DOCKING_VISIT_DISPOSITIONS=Object.freeze(['return','remain']);
function makeDockServices(x){
  x=x||{}; const out={}; for(const key of DOCKING_SERVICE_KEYS) out[key]=x[key]===true; return out;
}
function makeDockInterface(x){
  x=x||{};
  return {schema:DOCKING_SCHEMA_VERSION,id:String(x.id||''),
    standard:DOCKING_STANDARDS.includes(x.standard)?x.standard:'probe_drogue',
    size:DOCKING_SIZES.includes(x.size)?x.size:'standard',
    role:DOCKING_ROLES.includes(x.role)?x.role:'androgynous',
    services:makeDockServices(x.services),occupiedBy:x.occupiedBy==null?null:String(x.occupiedBy)};
}
function dockInterfaceErrors(port){
  const errors=[];
  if(!port||typeof port!=='object'||Array.isArray(port)) return ['interface must be an object'];
  if(port.schema!==DOCKING_SCHEMA_VERSION) errors.push('schema');
  if(typeof port.id!=='string'||!port.id) errors.push('id');
  if(!DOCKING_STANDARDS.includes(port.standard)) errors.push('standard');
  if(!DOCKING_SIZES.includes(port.size)) errors.push('size');
  if(!DOCKING_ROLES.includes(port.role)) errors.push('role');
  if(!port.services||typeof port.services!=='object'||Array.isArray(port.services)||
     DOCKING_SERVICE_KEYS.some(key=>typeof port.services[key]!=='boolean')) errors.push('services');
  if(port.occupiedBy!=null&&(typeof port.occupiedBy!=='string'||!port.occupiedBy)) errors.push('occupiedBy');
  if(!recordIsJsonSafe(port)) errors.push('json-safe');
  return errors;
}
function makeDockActor(x){
  x=x||{}; const interfaces=Array.isArray(x.interfaces)?x.interfaces:[];
  return {schema:DOCKING_SCHEMA_VERSION,id:String(x.id||''),label:String(x.label||x.id||''),interfaces:interfaces.map(makeDockInterface)};
}
function dockActorErrors(actor){
  const errors=[];
  if(!actor||typeof actor!=='object'||Array.isArray(actor)) return ['actor must be an object'];
  if(actor.schema!==DOCKING_SCHEMA_VERSION) errors.push('schema');
  if(typeof actor.id!=='string'||!actor.id||typeof actor.label!=='string'||!actor.label) errors.push('identity');
  if(!Array.isArray(actor.interfaces)||!actor.interfaces.length) errors.push('interfaces');
  else{
    const ids=new Set();
    for(const port of actor.interfaces){ if(dockInterfaceErrors(port).length) errors.push(`interface:${port&&port.id||'unknown'}`); if(port&&ids.has(port.id)) errors.push('duplicate interface'); if(port) ids.add(port.id); }
  }
  if(!recordIsJsonSafe(actor)) errors.push('json-safe');
  return errors;
}
function makeDockBerth(x){
  x=x||{};
  return {schema:DOCKING_SCHEMA_VERSION,id:String(x.id||''),ownerId:String(x.ownerId||''),label:String(x.label||x.id||''),
    kind:DOCKING_BERTH_KINDS.includes(x.kind)?x.kind:'visiting',enabled:x.enabled!==false,interface:makeDockInterface(x.interface||{})};
}
function dockBerthErrors(berth){
  const errors=[];
  if(!berth||typeof berth!=='object'||Array.isArray(berth)) return ['berth must be an object'];
  if(berth.schema!==DOCKING_SCHEMA_VERSION) errors.push('schema');
  if(typeof berth.id!=='string'||!berth.id||typeof berth.ownerId!=='string'||!berth.ownerId||typeof berth.label!=='string'||!berth.label) errors.push('identity');
  if(!DOCKING_BERTH_KINDS.includes(berth.kind)) errors.push('kind');
  if(typeof berth.enabled!=='boolean') errors.push('enabled');
  if(dockInterfaceErrors(berth.interface).length) errors.push('interface');
  if(!recordIsJsonSafe(berth)) errors.push('json-safe');
  return errors;
}
function dockBerthAvailability(berth,operationId){
  const errors=dockBerthErrors(berth); if(errors.length) return {ok:false,reason:'invalid-berth',operationId:null};
  const id=operationId==null?null:String(operationId);
  if(!berth.enabled) return {ok:false,reason:'berth-disabled',operationId:berth.interface.occupiedBy};
  if(berth.interface.occupiedBy!=null&&berth.interface.occupiedBy!==id) return {ok:false,reason:'berth-unavailable',operationId:berth.interface.occupiedBy};
  return {ok:true,reason:null,operationId:berth.interface.occupiedBy};
}
function makeDockOperation(x){
  x=x||{}; const services=Array.isArray(x.services)?x.services.filter((key,i,a)=>DOCKING_SERVICE_KEYS.includes(key)&&a.indexOf(key)===i):[];
  const reliability=Math.max(0,Math.min(1,finiteRecordNumber(x.reliability,1)));
  return {schema:DOCKING_SCHEMA_VERSION,id:String(x.id||''),missionId:String(x.missionId||''),purpose:String(x.purpose||''),
    status:DOCKING_OPERATION_STATUSES.includes(x.status)?x.status:'planned',actorId:String(x.actorId||''),actorPortId:String(x.actorPortId||''),
    targetId:String(x.targetId||''),targetPortId:String(x.targetPortId||''),services,reliability,source:String(x.source||'mission')};
}
function dockOperationErrors(operation){
  const errors=[];
  if(!operation||typeof operation!=='object'||Array.isArray(operation)) return ['operation must be an object'];
  if(operation.schema!==DOCKING_SCHEMA_VERSION) errors.push('schema');
  for(const key of ['id','missionId','purpose','actorId','actorPortId','targetId','targetPortId','source']) if(typeof operation[key]!=='string'||!operation[key]) errors.push(key);
  if(operation.actorId===operation.targetId&&operation.actorPortId===operation.targetPortId) errors.push('self-dock');
  if(!DOCKING_OPERATION_STATUSES.includes(operation.status)) errors.push('status');
  if(!Array.isArray(operation.services)||!operation.services.length||operation.services.some(key=>!DOCKING_SERVICE_KEYS.includes(key))) errors.push('services');
  if(typeof operation.reliability!=='number'||!Number.isFinite(operation.reliability)||operation.reliability<0||operation.reliability>1) errors.push('reliability');
  if(!recordIsJsonSafe(operation)) errors.push('json-safe');
  return errors;
}
function dockRolesCompatible(a,b){ return a==='androgynous'||b==='androgynous'||(a==='active'&&b==='passive')||(a==='passive'&&b==='active'); }
function dockAdapterMatches(adapter,a,b){
  if(!adapter||typeof adapter!=='object') return false;
  const standards=Array.isArray(adapter.standards)?adapter.standards:[], sizes=Array.isArray(adapter.sizes)?adapter.sizes:[];
  const standardOK=standards.length===2&&((standards[0]===a.standard&&standards[1]===b.standard)||(standards[1]===a.standard&&standards[0]===b.standard));
  const sizeOK=!sizes.length||(sizes.length===2&&((sizes[0]===a.size&&sizes[1]===b.size)||(sizes[1]===a.size&&sizes[0]===b.size)));
  return standardOK&&sizeOK;
}
function dockAdapterSizeMatches(adapter,a,b){
  if(!adapter||typeof adapter!=='object') return false;
  const standards=Array.isArray(adapter.standards)?adapter.standards:[], sizes=Array.isArray(adapter.sizes)?adapter.sizes:[];
  const sizeOK=sizes.length===2&&((sizes[0]===a.size&&sizes[1]===b.size)||(sizes[1]===a.size&&sizes[0]===b.size));
  const standardOK=!standards.length||(standards.length===2&&((standards[0]===a.standard&&standards[1]===b.standard)||(standards[1]===a.standard&&standards[0]===b.standard)));
  return sizeOK&&standardOK;
}
// Pure compatibility query: no caller-owned port, service map, or reservation is mutated.
function dockCompatibility(actorPort,targetPort,options){
  options=options||{}; const reasons=[];
  const actorErrors=dockInterfaceErrors(actorPort), targetErrors=dockInterfaceErrors(targetPort);
  if(actorErrors.length) reasons.push('invalid-actor-interface');
  if(targetErrors.length) reasons.push('invalid-target-interface');
  if(reasons.length) return {ok:false,reasons,services:[]};
  const adapters=Array.isArray(options.adapters)?options.adapters:[];
  const standardAdapter=adapters.some(a=>dockAdapterMatches(a,actorPort,targetPort));
  const sizeAdapter=adapters.some(a=>dockAdapterSizeMatches(a,actorPort,targetPort));
  if(actorPort.standard!==targetPort.standard&&!standardAdapter) reasons.push('standard-mismatch');
  if(actorPort.size!==targetPort.size&&!sizeAdapter) reasons.push('size-mismatch');
  if(!dockRolesCompatible(actorPort.role,targetPort.role)) reasons.push('role-mismatch');
  const operationId=options.operationId==null?null:String(options.operationId);
  if(actorPort.occupiedBy!=null&&actorPort.occupiedBy!==operationId) reasons.push('actor-port-unavailable');
  if(targetPort.occupiedBy!=null&&targetPort.occupiedBy!==operationId) reasons.push('target-port-unavailable');
  const overlap=DOCKING_SERVICE_KEYS.filter(key=>actorPort.services[key]&&targetPort.services[key]);
  const required=Array.isArray(options.services)?options.services.filter(key=>DOCKING_SERVICE_KEYS.includes(key)):[];
  if(required.length?required.some(key=>!overlap.includes(key)):!overlap.length) reasons.push('service-mismatch');
  return {ok:reasons.length===0,reasons,services:overlap,adapter:(standardAdapter||sizeAdapter)};
}
function findDockInterface(actors,actorId,portId){
  const actor=(Array.isArray(actors)?actors:[]).find(a=>a&&a.id===actorId);
  const port=actor&&Array.isArray(actor.interfaces)?actor.interfaces.find(p=>p&&p.id===portId):null;
  return actor&&port?{actor,port}:null;
}
// Pure reservation transition. A repeated reservation by the same operation is idempotent.
function reserveDockingOperation(operation,actors,options){
  const op=makeDockOperation(operation), cloned=(Array.isArray(actors)?actors:[]).map(makeDockActor);
  if(dockOperationErrors(op).length) return {ok:false,reasons:['invalid-operation'],operation:op,actors:cloned,compatibility:null};
  const actor=findDockInterface(cloned,op.actorId,op.actorPortId), target=findDockInterface(cloned,op.targetId,op.targetPortId);
  if(!actor||!target) return {ok:false,reasons:['interface-not-found'],operation:op,actors:cloned,compatibility:null};
  const compatibility=dockCompatibility(actor.port,target.port,Object.assign({},options||{},{operationId:op.id,services:op.services}));
  if(!compatibility.ok) return {ok:false,reasons:compatibility.reasons.slice(),operation:op,actors:cloned,compatibility};
  actor.port.occupiedBy=op.id; target.port.occupiedBy=op.id; op.status='reserved';
  return {ok:true,reasons:[],operation:op,actors:cloned,compatibility};
}
function releaseDockingReservation(actors,operationId){
  const id=String(operationId||''), cloned=(Array.isArray(actors)?actors:[]).map(makeDockActor);
  for(const actor of cloned) for(const port of actor.interfaces) if(port.occupiedBy===id) port.occupiedBy=null;
  return cloned;
}
function makeDockingCapability(x){
  x=x||{}; const actors=Array.isArray(x.actors)?x.actors:[], operations=Array.isArray(x.operations)?x.operations:[];
  return {schema:DOCKING_SCHEMA_VERSION,missionId:String(x.missionId||''),guidance:['manual','assisted','automated'].includes(x.guidance)?x.guidance:'manual',
    actors:actors.map(makeDockActor),operations:operations.map(makeDockOperation),presentation:plainRecord(Array.isArray(x.presentation)?x.presentation:[]),
    reliability:plainRecord(x.reliability||{factor:1,additive:0}),rejections:plainRecord(Array.isArray(x.rejections)?x.rejections:[])};
}
function dockingCapabilityErrors(capability){
  const errors=[];
  if(!capability||typeof capability!=='object'||Array.isArray(capability)) return ['capability must be an object'];
  if(capability.schema!==DOCKING_SCHEMA_VERSION||typeof capability.missionId!=='string'||!capability.missionId) errors.push('identity');
  if(!['manual','assisted','automated'].includes(capability.guidance)) errors.push('guidance');
  if(!Array.isArray(capability.actors)||capability.actors.some(actor=>dockActorErrors(actor).length)) errors.push('actors');
  if(!Array.isArray(capability.operations)||capability.operations.some(op=>dockOperationErrors(op).length)) errors.push('operations');
  if(!Array.isArray(capability.presentation)) errors.push('presentation');
  if(!Array.isArray(capability.rejections)) errors.push('rejections');
  if(!capability.reliability||typeof capability.reliability.factor!=='number'||typeof capability.reliability.additive!=='number') errors.push('reliability');
  if(!recordIsJsonSafe(capability)) errors.push('json-safe');
  return errors;
}
function dockingReservationErrors(capability){
  const errors=dockingCapabilityErrors(capability).slice();
  if(errors.length) return errors;
  const opIds=new Set(), occupied=new Map();
  for(const operation of capability.operations){ if(opIds.has(operation.id)) errors.push(`duplicate operation ${operation.id}`); opIds.add(operation.id); }
  for(const actor of capability.actors) for(const port of actor.interfaces){
    const key=`${actor.id}:${port.id}`;
    if(occupied.has(key)) errors.push(`duplicate interface owner ${key}`);
    occupied.set(key,port.occupiedBy);
    if(port.occupiedBy!=null&&!opIds.has(port.occupiedBy)) errors.push(`interface ${key} reserved by unknown operation ${port.occupiedBy}`);
  }
  for(const operation of capability.operations){
    const actorKey=`${operation.actorId}:${operation.actorPortId}`, targetKey=`${operation.targetId}:${operation.targetPortId}`;
    if(!occupied.has(actorKey)||!occupied.has(targetKey)) errors.push(`operation ${operation.id} references a missing interface`);
    if(['reserved','approach','soft_capture','hard_dock'].includes(operation.status)&&
       (occupied.get(actorKey)!==operation.id||occupied.get(targetKey)!==operation.id)) errors.push(`operation ${operation.id} does not uniquely own both interfaces`);
  }
  return errors;
}
function dockingPresentationSpec(operation,actors,body){
  const op=makeDockOperation(operation), actor=findDockInterface(actors,op.actorId,op.actorPortId), target=findDockInterface(actors,op.targetId,op.targetPortId);
  if(dockOperationErrors(op).length||!actor||!target) return null;
  return {schema:DOCKING_SCHEMA_VERSION,operationId:op.id,purpose:op.purpose,phase:'docking',body:String(body||'earth'),standard:actor.port.standard,size:actor.port.size,
    services:op.services.slice(),actor:{id:actor.actor.id,label:actor.actor.label,portId:actor.port.id,role:actor.port.role},
    target:{id:target.actor.id,label:target.actor.label,portId:target.port.id,role:target.port.role}};
}
// D2 station-visiting records. A reservation owns one exact facility berth
// before launch; a visitor owns the same berth only after a successful hard
// dock chooses to remain. Transfer receipts are frozen simulation facts, not
// animation callbacks or renderer state.
function makeStationDockReservation(x){
  x=x||{};
  return {schema:DOCKING_SCHEMA_VERSION,id:String(x.id||''),operationId:String(x.operationId||''),missionId:String(x.missionId||''),
    facilityId:String(x.facilityId||''),berthId:String(x.berthId||''),purpose:String(x.purpose||''),createdAbs:finiteRecordNumber(x.createdAbs)};
}
function stationDockReservationErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['reservation must be an object'];
  if(record.schema!==DOCKING_SCHEMA_VERSION) errors.push('schema');
  for(const key of ['id','operationId','missionId','facilityId','berthId','purpose']) if(typeof record[key]!=='string'||!record[key]) errors.push(key);
  if(typeof record.createdAbs!=='number'||!Number.isFinite(record.createdAbs)) errors.push('createdAbs');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function makeDockTransferReceipt(x){
  x=x||{};
  const services=Array.isArray(x.services)?x.services.filter((key,i,a)=>DOCKING_SERVICE_KEYS.includes(key)&&a.indexOf(key)===i):[];
  return {schema:DOCKING_SCHEMA_VERSION,kind:DOCKING_TRANSFER_KINDS.includes(x.kind)?x.kind:'none',status:x.status==='applied'?'applied':'none',
    services,crewInId:x.crewInId||null,crewOutId:x.crewOutId||null,cargo:plainRecord(x.cargo||{}),appliedAbs:x.appliedAbs==null?null:finiteRecordNumber(x.appliedAbs)};
}
function dockTransferReceiptErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['transfer receipt must be an object'];
  if(record.schema!==DOCKING_SCHEMA_VERSION) errors.push('schema');
  if(!DOCKING_TRANSFER_KINDS.includes(record.kind)||!['none','applied'].includes(record.status)) errors.push('kind/status');
  if(!Array.isArray(record.services)||record.services.some(key=>!DOCKING_SERVICE_KEYS.includes(key))) errors.push('services');
  if(record.appliedAbs!=null&&(typeof record.appliedAbs!=='number'||!Number.isFinite(record.appliedAbs))) errors.push('appliedAbs');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function makeStationDockVisitor(x){
  x=x||{};
  return {schema:DOCKING_SCHEMA_VERSION,id:String(x.id||''),operationId:String(x.operationId||''),missionId:String(x.missionId||''),
    facilityId:String(x.facilityId||''),berthId:String(x.berthId||''),hullId:x.hullId==null?null:String(x.hullId),kind:['capsule','pod'].includes(x.kind)?x.kind:'pod',
    actor:makeDockActor(x.actor||{}),target:makeDockActor(x.target||{}),services:Array.isArray(x.services)?x.services.filter((key,i,a)=>DOCKING_SERVICE_KEYS.includes(key)&&a.indexOf(key)===i):[],
    status:'docked',arrivedAbs:finiteRecordNumber(x.arrivedAbs),transfer:makeDockTransferReceipt(x.transfer||{}),crewId:x.crewId||null,kept:x.kept?plainRecord(x.kept):null};
}
function stationDockVisitorErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['visitor must be an object'];
  if(record.schema!==DOCKING_SCHEMA_VERSION) errors.push('schema');
  for(const key of ['id','operationId','missionId','facilityId','berthId']) if(typeof record[key]!=='string'||!record[key]) errors.push(key);
  if(record.hullId!=null&&(typeof record.hullId!=='string'||!record.hullId)) errors.push('hullId');
  if(!['capsule','pod'].includes(record.kind)||record.status!=='docked') errors.push('kind/status');
  if(dockActorErrors(record.actor).length||dockActorErrors(record.target).length) errors.push('actors');
  if(!Array.isArray(record.services)||!record.services.length||record.services.some(key=>!DOCKING_SERVICE_KEYS.includes(key))) errors.push('services');
  if(dockTransferReceiptErrors(record.transfer).length) errors.push('transfer');
  if(typeof record.arrivedAbs!=='number'||!Number.isFinite(record.arrivedAbs)) errors.push('arrivedAbs');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
// Docking D3 persistent spacecraft. activeFlights owns transit and a station's
// dockedVisitors owns an attached visitor; this record is the one durable owner
// for a free or vehicle-docked craft between turns. A target reservation lives
// on the target asset and its exact interface, never in renderer/UI state.
const ORBIT_ASSET_SCHEMA_VERSION=2; // v2 (#116-A): + 'satellite' kind, payload-derived (hull-less), with a health field
const ORBIT_ASSET_KINDS=Object.freeze(['capsule','pod','tug','target','satellite']);
const ORBIT_ASSET_STATUSES=Object.freeze(['free','reserved','soft-captured','docked','retired']);
// #116-A: satellites are PAYLOADS, not launch-vehicle hulls. Every other orbit-asset kind is a
// physical hull that went up and can come back, so hullId is required and uniquely bound to one
// asset. A satellite is deployed BY a hull that then departs or is expended, so it owns no hull
// and its hullId is ''. This is the one documented exception to the hullId rule; keep it narrow.
function orbitAssetIsHullBound(kind){ return kind!=='satellite'; }
function makeOrbitAssetReservation(x){
  x=x||{};
  return {schema:ORBIT_ASSET_SCHEMA_VERSION,operationId:String(x.operationId||''),missionId:String(x.missionId||''),
    actorKind:ORBIT_ASSET_KINDS.includes(x.actorKind)?x.actorKind:'capsule',targetPortId:String(x.targetPortId||''),
    services:Array.isArray(x.services)?x.services.filter((key,i,a)=>DOCKING_SERVICE_KEYS.includes(key)&&a.indexOf(key)===i):[],createdAbs:finiteRecordNumber(x.createdAbs)};
}
function orbitAssetReservationErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['reservation must be an object'];
  if(record.schema!==ORBIT_ASSET_SCHEMA_VERSION) errors.push('schema');
  for(const key of ['operationId','missionId','targetPortId']) if(typeof record[key]!=='string'||!record[key]) errors.push(key);
  if(!ORBIT_ASSET_KINDS.includes(record.actorKind)) errors.push('actorKind');
  if(!Array.isArray(record.services)||!record.services.length||record.services.some(key=>!DOCKING_SERVICE_KEYS.includes(key))) errors.push('services');
  if(typeof record.createdAbs!=='number'||!Number.isFinite(record.createdAbs)) errors.push('createdAbs');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function makeOrbitAsset(x){
  x=x||{}; const interfaces=Array.isArray(x.interfaces)?x.interfaces:[];
  const orbit=x.orbit||{}, resources=x.resources||{};
  return {schema:ORBIT_ASSET_SCHEMA_VERSION,id:String(x.id||''),hullId:String(x.hullId||''),
    name:String(x.name||x.id||'Orbital craft'),kind:ORBIT_ASSET_KINDS.includes(x.kind)?x.kind:'target',bodyId:String(x.bodyId||'earth'),
    orbit:{band:String(orbit.band||'low'),inclination:finiteRecordNumber(orbit.inclination,28.5)},
    vehicleSnapshot:plainRecord(x.vehicleSnapshot||{}),interfaces:interfaces.map(makeDockInterface),
    status:ORBIT_ASSET_STATUSES.includes(x.status)?x.status:'free',dockedTo:x.dockedTo==null?null:String(x.dockedTo),
    dockOperation:x.dockOperation?makeDockOperation(x.dockOperation):null,
    reservation:x.reservation?makeOrbitAssetReservation(x.reservation):null,crewId:x.crewId==null?null:String(x.crewId),
    cargo:plainRecord(x.cargo||{}),resources:{rendezvousDv:finiteRecordNumber(resources.rendezvousDv),fuel:finiteRecordNumber(resources.fuel),power:finiteRecordNumber(resources.power),...Object.fromEntries(['dry','ve','tank','eng','rcs','seats','air','spent','deep','from'].filter(k=>resources[k]!=null).map(k=>[k,resources[k]])),...(resources.lander&&resources.lander.f?{lander:plainRecord(resources.lander)}:null),...(resources.back&&resources.back.wide?{back:plainRecord(resources.back)}:null),...(resources.brake&&resources.brake.wide?{brake:plainRecord(resources.brake)}:null)}, // OV-X7a: and the lander it carries. OV-X1: what a ship of your own took along
    // #116-A: health is 1.0 at deployment and decays for satellites (see satelliteDegradeDay in
    // sim.js). Present on every kind so the record shape stays uniform and save/validation logic
    // doesn't need a per-kind branch; only satellites currently decay it.
    health:x.health==null?1:Math.max(0,Math.min(1,finiteRecordNumber(x.health,1))),
    path:x.path&&Array.isArray(x.path.p)&&Array.isArray(x.path.v)?plainRecord(x.path):null, // OV-P4d: its real orbit, once it has one (orbit-fly.js)
    ...(x.hold===false?{hold:false}:null),...(x.told?{told:finiteRecordNumber(x.told)}:null), // OV-P4d-4: whether it holds its height, and what has been said of it
    bent:!!x.bent, // OV-P4d-2: its docking port was hit too hard
    ...(Array.isArray(x.guests)&&x.guests.length?{guests:x.guests.map(String)}:null), // OV-P4d-3: people of another crew that came aboard
    createdAbs:finiteRecordNumber(x.createdAbs)};
}
function orbitAssetErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['asset must be an object'];
  if(record.schema!==ORBIT_ASSET_SCHEMA_VERSION) errors.push('schema');
  for(const key of ['id','name','bodyId']) if(typeof record[key]!=='string'||!record[key]) errors.push(key);
  // #116-A: hull-bound kinds must name a hull; satellites are payloads and must NOT claim one.
  if(orbitAssetIsHullBound(record.kind)){ if(typeof record.hullId!=='string'||!record.hullId) errors.push('hullId'); }
  else if(record.hullId!==''){ errors.push('satellite must not own a hull'); }
  if(typeof record.health!=='number'||!Number.isFinite(record.health)||record.health<0||record.health>1) errors.push('health');
  if(!ORBIT_ASSET_KINDS.includes(record.kind)||!ORBIT_ASSET_STATUSES.includes(record.status)) errors.push('kind/status');
  if(!record.orbit||typeof record.orbit.band!=='string'||!record.orbit.band||typeof record.orbit.inclination!=='number'||!Number.isFinite(record.orbit.inclination)) errors.push('orbit');
  if(!record.vehicleSnapshot||typeof record.vehicleSnapshot!=='object'||Array.isArray(record.vehicleSnapshot)) errors.push('vehicleSnapshot');
  if(!Array.isArray(record.interfaces)||!record.interfaces.length) errors.push('interfaces');
  else{
    const ids=new Set();
    for(const port of record.interfaces){ if(dockInterfaceErrors(port).length) errors.push(`interface:${port&&port.id||'unknown'}`); if(port&&ids.has(port.id)) errors.push('duplicate interface'); if(port) ids.add(port.id); }
  }
  if(record.crewId!=null&&(typeof record.crewId!=='string'||!record.crewId)) errors.push('crewId');
  if(!record.cargo||typeof record.cargo!=='object'||Array.isArray(record.cargo)) errors.push('cargo');
  if(!record.resources||['rendezvousDv','fuel','power'].some(key=>typeof record.resources[key]!=='number'||!Number.isFinite(record.resources[key]))) errors.push('resources');
  if(typeof record.createdAbs!=='number'||!Number.isFinite(record.createdAbs)) errors.push('createdAbs');
  if(record.status==='reserved'){
    if(orbitAssetReservationErrors(record.reservation).length) errors.push('reservation');
    else if(!record.interfaces.some(port=>port.id===record.reservation.targetPortId&&port.occupiedBy===record.reservation.operationId)) errors.push('reservation interface');
  }else if(record.reservation!=null) errors.push('unexpected reservation');
  if(record.status==='docked'||record.status==='soft-captured'){
    if(typeof record.dockedTo!=='string'||!record.dockedTo||!record.dockOperation||dockOperationErrors(record.dockOperation).length) errors.push('dock link');
    else if(record.status==='docked'&&record.dockOperation.status!=='hard_dock') errors.push('dock status');
    else if(record.status==='soft-captured'&&record.dockOperation.status!=='soft_capture') errors.push('dock status');
  }else if(record.dockedTo!=null||record.dockOperation!=null) errors.push('unexpected dock link');
  if(record.status==='free'&&record.interfaces.some(port=>port.occupiedBy!=null)) errors.push('free interface occupied');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
// Docking D4 persistent operations. These records are the durable command-and-
// receipt ledger for spacecraft that already exist in orbit. They reference
// physical assets/facilities by id, retain the exact ports used for a dock, and
// keep applied mutations in JSON-safe receipts so a repeated request can replay
// without charging reserve or moving crew/cargo twice.
const ORBIT_OPERATION_SCHEMA_VERSION=1;
const ORBIT_OPERATION_KINDS=Object.freeze(['dock','undock','relocate','return','transfer','refuel','service']);
const ORBIT_OPERATION_PHASES=Object.freeze(['stationkeeping','soft_capture','hard_dock','wave_off','cancelled','undocked','relocated','returned','transferred','refueled','serviced']);
const ORBIT_OPERATION_REF_TYPES=Object.freeze(['orbit-asset','station-visitor','facility','depot']);
function makeOrbitOperationRef(x){
  x=x||{};
  return {type:ORBIT_OPERATION_REF_TYPES.includes(x.type)?x.type:'orbit-asset',id:String(x.id||'')};
}
function orbitOperationRefErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['reference'];
  if(!ORBIT_OPERATION_REF_TYPES.includes(record.type)||typeof record.id!=='string'||!record.id) errors.push('identity');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function makeOrbitOperationReceipt(x){
  x=x||{};
  return {requestId:String(x.requestId||''),action:String(x.action||''),atAbs:finiteRecordNumber(x.atAbs),details:plainRecord(x.details||{})};
}
function orbitOperationReceiptErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['receipt'];
  if(typeof record.requestId!=='string'||!record.requestId||typeof record.action!=='string'||!record.action) errors.push('identity');
  if(typeof record.atAbs!=='number'||!Number.isFinite(record.atAbs)) errors.push('atAbs');
  if(!record.details||typeof record.details!=='object'||Array.isArray(record.details)) errors.push('details');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function makeOrbitOperation(x){
  x=x||{};
  const services=Array.isArray(x.services)?x.services.filter((key,i,a)=>DOCKING_SERVICE_KEYS.includes(key)&&a.indexOf(key)===i):[];
  const receipts=Array.isArray(x.receipts)?x.receipts:[];
  return {schema:ORBIT_OPERATION_SCHEMA_VERSION,id:String(x.id||''),requestId:String(x.requestId||''),
    kind:ORBIT_OPERATION_KINDS.includes(x.kind)?x.kind:'service',phase:ORBIT_OPERATION_PHASES.includes(x.phase)?x.phase:'serviced',
    actor:makeOrbitOperationRef(x.actor||{}),target:makeOrbitOperationRef(x.target||{}),
    actorPortId:x.actorPortId==null?null:String(x.actorPortId),targetPortId:x.targetPortId==null?null:String(x.targetPortId),services,
    dockOperation:x.dockOperation?makeDockOperation(x.dockOperation):null,sourceOperationId:x.sourceOperationId==null?null:String(x.sourceOperationId),
    payload:plainRecord(x.payload||{}),receipts:receipts.map(makeOrbitOperationReceipt),
    createdAbs:finiteRecordNumber(x.createdAbs),updatedAbs:finiteRecordNumber(x.updatedAbs,x.createdAbs)};
}
function orbitOperationErrors(record){
  const errors=[];
  if(!record||typeof record!=='object'||Array.isArray(record)) return ['operation'];
  const actor=record.actor&&typeof record.actor==='object'?record.actor:{}, target=record.target&&typeof record.target==='object'?record.target:{}, services=Array.isArray(record.services)?record.services:[];
  if(record.schema!==ORBIT_OPERATION_SCHEMA_VERSION) errors.push('schema');
  for(const key of ['id','requestId']) if(typeof record[key]!=='string'||!record[key]) errors.push(key);
  if(!ORBIT_OPERATION_KINDS.includes(record.kind)||!ORBIT_OPERATION_PHASES.includes(record.phase)) errors.push('kind/phase');
  if(orbitOperationRefErrors(record.actor).length||orbitOperationRefErrors(record.target).length) errors.push('references');
  if(actor.type&&target.type&&actor.type===target.type&&actor.id===target.id) errors.push('self-operation');
  if(record.actorPortId!=null&&(typeof record.actorPortId!=='string'||!record.actorPortId)) errors.push('actorPortId');
  if(record.targetPortId!=null&&(typeof record.targetPortId!=='string'||!record.targetPortId)) errors.push('targetPortId');
  if(!Array.isArray(record.services)||record.services.some(key=>!DOCKING_SERVICE_KEYS.includes(key))) errors.push('services');
  if(record.dockOperation!=null&&dockOperationErrors(record.dockOperation).length) errors.push('dockOperation');
  if(record.sourceOperationId!=null&&(typeof record.sourceOperationId!=='string'||!record.sourceOperationId)) errors.push('sourceOperationId');
  if(!record.payload||typeof record.payload!=='object'||Array.isArray(record.payload)) errors.push('payload');
  if(!Array.isArray(record.receipts)||record.receipts.some(receipt=>orbitOperationReceiptErrors(receipt).length)) errors.push('receipts');
  else{
    const ids=new Set();
    for(const receipt of record.receipts){ if(ids.has(receipt.requestId)) errors.push('duplicate receipt'); ids.add(receipt.requestId); }
  }
  if(typeof record.createdAbs!=='number'||!Number.isFinite(record.createdAbs)||typeof record.updatedAbs!=='number'||!Number.isFinite(record.updatedAbs)) errors.push('timestamps');
  const phases={dock:['stationkeeping','soft_capture','hard_dock','wave_off','cancelled'],undock:['undocked'],relocate:['relocated'],return:['returned'],transfer:['transferred'],refuel:['refueled'],service:['serviced']};
  if(phases[record.kind]&&!phases[record.kind].includes(record.phase)) errors.push('phase contract');
  if(record.kind==='dock'&&(!record.actorPortId||!record.targetPortId||!services.length||!record.dockOperation)) errors.push('dock contract');
  if(['dock','undock'].includes(record.kind)&&(actor.type!=='orbit-asset'||target.type!=='orbit-asset')) errors.push('spacecraft contract');
  if(record.kind==='undock'&&!record.sourceOperationId) errors.push('undock source');
  if(['relocate','return'].includes(record.kind)&&actor.type!=='orbit-asset') errors.push('asset contract');
  if(record.kind==='transfer'&&services.length!==1) errors.push('transfer service');
  if(record.kind==='refuel'&&(actor.type!=='depot'||target.type!=='orbit-asset'||services.length!==1||services[0]!=='fuel')) errors.push('refuel contract');
  if(record.kind==='service'&&(actor.type!=='orbit-asset'||target.type!=='orbit-asset'||services.length!==1||!['power','data'].includes(services[0]))) errors.push('service contract');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
// Gate 3 continuity records are deliberately separate from Gate 2 launch
// transactions. They retain stable identities and receipts, but never contain
// callbacks, DOM state, RNG functions, or unrestricted sponsor cash.
const REORGANIZATION_SCHEMA_VERSION=1;
const REORGANIZATION_RULES=Object.freeze({
  standdownDays:360,rivalMonths:12,recoveryMissionId:'first_flight',recoveryCrew:0,
  repLossFraction:0.15,repLossFloor:10,repDeficitRate:2,publicSupportLoss:10,legacyPenalty:10,
  loanInterestMultiplier:0.5,loanRenegotiationsPerCampaign:1,exitSupportDays:90,
  exitSupportMonths:3,
});
const INSOLVENCY_STATUSES=Object.freeze(['open','reorganization','resolved']);
const INSOLVENCY_RESOLUTIONS=Object.freeze(['loan','reorganization-success','restart','closure']);
const ACTIVE_REORGANIZATION_PHASES=Object.freeze(['standdown','planning','building','ready','launching','settling']);
const TERMINAL_REORGANIZATION_PHASES=Object.freeze(['succeeded','failed']);
const REORGANIZATION_PHASES=Object.freeze([...ACTIVE_REORGANIZATION_PHASES,...TERMINAL_REORGANIZATION_PHASES]);
function makeCampaignRules(x){ x=x||{}; return {schema:REORGANIZATION_SCHEMA_VERSION,ironman:x.ironman===true}; }
function nullableRecordId(value){ return value==null?null:String(value); }
function nullableRecordNumber(value){ return value==null?null:finiteRecordNumber(value); }
function reorganizationMoney(value){ return Math.round(finiteRecordNumber(value)*100)/100; }
function reorganizationAccrual(value){ return Math.round(finiteRecordNumber(value)*1000000)/1000000; }
// Gate 3 tuning (design re-audit D2/D3): the reputation penalty now scales with
// the absolute deficit forgiven (so shedding a large obligation costs more than
// a rounding error), and the legacy penalty escalates with the cycle index (so
// repeat reorganizations are a worsening permanent mark, not a free reset). Both
// inputs default to the original flat contract (deficit 0, cycle 1), so callers
// that pass only `rep` observe unchanged first-cycle terms.
function calculateReorganizationPenaltyTerms(rep,deficitForgiven,cycleIndex){
  const before=Math.max(0,finiteRecordNumber(rep));
  const deficit=Math.max(0,finiteRecordNumber(deficitForgiven));
  const cycle=Math.max(1,Math.round(finiteRecordNumber(cycleIndex)||1));
  const baseRep=Math.max(REORGANIZATION_RULES.repLossFloor,Math.round(REORGANIZATION_RULES.repLossFraction*before));
  const deficitRep=Math.round(REORGANIZATION_RULES.repDeficitRate*deficit);
  return {repBefore:before,repLoss:Math.min(before,baseRep+deficitRep),
    supportLoss:REORGANIZATION_RULES.publicSupportLoss,legacyLoss:REORGANIZATION_RULES.legacyPenalty*cycle,
    deficitForgiven:reorganizationMoney(deficit),cycleIndex:cycle};
}
function calculateReorganizationDebtTerms(interest,alreadyRenegotiated){
  const before=Math.max(0,reorganizationMoney(interest));
  const renegotiatedNow=!alreadyRenegotiated;
  return {interestBefore:before,interestAfter:renegotiatedNow?reorganizationMoney(before*REORGANIZATION_RULES.loanInterestMultiplier):before,
    alreadyRenegotiatedBefore:!!alreadyRenegotiated,renegotiatedNow};
}
function makeInsolvencyRecord(x){
  x=x||{};
  return {schema:REORGANIZATION_SCHEMA_VERSION,id:String(x.id||''),sequence:finiteRecordNumber(x.sequence),revision:finiteRecordNumber(x.revision),
    status:INSOLVENCY_STATUSES.includes(x.status)?x.status:'open',atAbs:finiteRecordNumber(x.atAbs),cash:reorganizationMoney(x.cash),
    sourceTransactionId:nullableRecordId(x.sourceTransactionId),reorganizationId:nullableRecordId(x.reorganizationId),
    resolvedBy:INSOLVENCY_RESOLUTIONS.includes(x.resolvedBy)?x.resolvedBy:null,resolvedAbs:nullableRecordNumber(x.resolvedAbs),receipts:plainRecord(x.receipts||{})};
}
function makeReorganizationRecord(x){
  x=x||{};
  const penalties=x.penalties||calculateReorganizationPenaltyTerms(0), debt=x.debt||calculateReorganizationDebtTerms(0,false);
  const mission=x.mission||{}, escrow=x.escrow||{}, foreground=x.administrativeForeground;
  return {schema:REORGANIZATION_SCHEMA_VERSION,id:String(x.id||''),sequence:finiteRecordNumber(x.sequence),insolvencyId:String(x.insolvencyId||''),
    retryOf:nullableRecordId(x.retryOf),revision:finiteRecordNumber(x.revision),phase:REORGANIZATION_PHASES.includes(x.phase)?x.phase:'standdown',
    acceptedAbs:finiteRecordNumber(x.acceptedAbs),standdownEndsAbs:finiteRecordNumber(x.standdownEndsAbs),clockAbs:finiteRecordNumber(x.clockAbs),
    rivalMonthsApplied:finiteRecordNumber(x.rivalMonthsApplied),closedAbs:nullableRecordNumber(x.closedAbs),
    penalties:{repBefore:finiteRecordNumber(penalties.repBefore),repLoss:finiteRecordNumber(penalties.repLoss),supportLoss:finiteRecordNumber(penalties.supportLoss),legacyLoss:finiteRecordNumber(penalties.legacyLoss),deficitForgiven:reorganizationMoney(penalties.deficitForgiven),cycleIndex:Math.max(1,Math.round(finiteRecordNumber(penalties.cycleIndex)||1)),applied:!!penalties.applied},
    debt:{interestBefore:reorganizationMoney(debt.interestBefore),interestAfter:reorganizationMoney(debt.interestAfter),alreadyRenegotiatedBefore:!!debt.alreadyRenegotiatedBefore,renegotiatedNow:!!debt.renegotiatedNow,applied:!!debt.applied},
    mission:{missionId:String(mission.missionId||REORGANIZATION_RULES.recoveryMissionId),crew:finiteRecordNumber(mission.crew),specFingerprint:String(mission.specFingerprint||''),spec:plainRecord(mission.spec||null),
      buildRequestId:nullableRecordId(mission.buildRequestId),orderId:nullableRecordId(mission.orderId),hullId:nullableRecordId(mission.hullId),
      launchRequestId:nullableRecordId(mission.launchRequestId),launchTransactionId:nullableRecordId(mission.launchTransactionId)},
    escrow:{currency:'USD_M',purpose:'first-flight-recovery',authorized:reorganizationMoney(escrow.authorized),spent:reorganizationMoney(escrow.spent),returned:reorganizationMoney(escrow.returned),
      quoteFingerprint:nullableRecordId(escrow.quoteFingerprint),quote:plainRecord(escrow.quote||null),receipts:plainRecord(escrow.receipts||{})},
    administrativeForeground:foreground?{transactionId:String(foreground.transactionId||''),kind:String(foreground.kind||''),
      cashBaseline:reorganizationMoney(foreground.cashBaseline),startedAbs:finiteRecordNumber(foreground.startedAbs),data:plainRecord(foreground.data||{})}:null,
    receipts:plainRecord(x.receipts||{}),outcome:plainRecord(x.outcome||null)};
}
const OPERATING_SUPPORT_CLOSE_REASONS=Object.freeze(['expired','exhausted','new-reorganization','campaign-ended']);
function makeOperatingSupportRecord(x){
  x=x||{};
  return {schema:REORGANIZATION_SCHEMA_VERSION,id:String(x.id||''),reorganizationId:String(x.reorganizationId||''),
    startAbs:finiteRecordNumber(x.startAbs),endAbs:finiteRecordNumber(x.endAbs),monthsLeft:finiteRecordNumber(x.monthsLeft),
    monthlyCap:reorganizationMoney(x.monthlyCap),authorized:reorganizationAccrual(x.authorized),remaining:reorganizationAccrual(x.remaining),paid:reorganizationAccrual(x.paid),
    eligibleSnapshot:plainRecord(x.eligibleSnapshot||{}),receipts:plainRecord(x.receipts||{}),ledgerFingerprint:String(x.ledgerFingerprint||''),
    closedReason:OPERATING_SUPPORT_CLOSE_REASONS.includes(x.closedReason)?x.closedReason:null};
}
function operatingSupportLedgerFingerprint(record){
  record=record||{};
  return requestIntentFingerprint('operating-support-ledger',{id:record.id,reorganizationId:record.reorganizationId,
    startAbs:record.startAbs,endAbs:record.endAbs,monthsLeft:record.monthsLeft,monthlyCap:record.monthlyCap,authorized:record.authorized,
    remaining:record.remaining,paid:record.paid,eligibleSnapshot:record.eligibleSnapshot,receipts:record.receipts,closedReason:record.closedReason});
}
function finiteNumberField(value){ return typeof value==='number'&&Number.isFinite(value); }
function nonnegativeIntegerField(value){ return finiteNumberField(value)&&Number.isInteger(value)&&value>=0; }
function plainObjectField(value){ return !!value&&typeof value==='object'&&!Array.isArray(value); }
function insolvencyRecordErrors(record){
  const errors=[];
  if(!plainObjectField(record)) return ['record must be an object'];
  if(record.schema!==REORGANIZATION_SCHEMA_VERSION) errors.push('schema');
  if(typeof record.id!=='string'||!record.id) errors.push('id');
  if(!Number.isInteger(record.sequence)||record.sequence<1) errors.push('sequence');
  if(!nonnegativeIntegerField(record.revision)) errors.push('revision');
  if(!INSOLVENCY_STATUSES.includes(record.status)) errors.push('status');
  if(!nonnegativeIntegerField(record.atAbs)||!finiteNumberField(record.cash)) errors.push('atAbs/cash');
  for(const key of ['sourceTransactionId','reorganizationId']) if(record[key]!=null&&(typeof record[key]!=='string'||!record[key])) errors.push(key);
  if(record.resolvedBy!=null&&!INSOLVENCY_RESOLUTIONS.includes(record.resolvedBy)) errors.push('resolvedBy');
  if(record.resolvedAbs!=null&&(!nonnegativeIntegerField(record.resolvedAbs)||record.resolvedAbs<record.atAbs)) errors.push('resolvedAbs');
  if(record.status==='resolved'&&(!record.resolvedBy||record.resolvedAbs==null)) errors.push('resolution incomplete');
  if(record.status!=='resolved'&&(record.resolvedBy!=null||record.resolvedAbs!=null)) errors.push('premature resolution');
  if(record.status==='reorganization'&&!record.reorganizationId) errors.push('reorganizationId');
  if(!plainObjectField(record.receipts)) errors.push('receipts');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function reorganizationRecordErrors(record){
  const errors=[];
  if(!plainObjectField(record)) return ['record must be an object'];
  if(record.schema!==REORGANIZATION_SCHEMA_VERSION) errors.push('schema');
  if(typeof record.id!=='string'||!record.id||typeof record.insolvencyId!=='string'||!record.insolvencyId) errors.push('identity');
  if(!Number.isInteger(record.sequence)||record.sequence<1) errors.push('sequence');
  if(record.retryOf!=null&&(typeof record.retryOf!=='string'||!record.retryOf||record.retryOf===record.id)) errors.push('retryOf');
  if(!nonnegativeIntegerField(record.revision)||!REORGANIZATION_PHASES.includes(record.phase)) errors.push('revision/phase');
  if(!nonnegativeIntegerField(record.acceptedAbs)||!nonnegativeIntegerField(record.standdownEndsAbs)||record.standdownEndsAbs!==record.acceptedAbs+REORGANIZATION_RULES.standdownDays) errors.push('standdown identity');
  if(!nonnegativeIntegerField(record.clockAbs)||record.clockAbs<record.acceptedAbs) errors.push('clockAbs');
  if(!Number.isInteger(record.rivalMonthsApplied)||record.rivalMonthsApplied<0||record.rivalMonthsApplied>REORGANIZATION_RULES.rivalMonths) errors.push('rivalMonthsApplied');
  if(record.phase!=='standdown'&&(record.clockAbs<record.standdownEndsAbs||record.rivalMonthsApplied!==REORGANIZATION_RULES.rivalMonths)) errors.push('standdown incomplete');
  const terminal=TERMINAL_REORGANIZATION_PHASES.includes(record.phase);
  if(terminal&&(!nonnegativeIntegerField(record.closedAbs)||record.closedAbs<record.acceptedAbs)) errors.push('closedAbs');
  if(!terminal&&record.closedAbs!=null) errors.push('premature close');
  const p=record.penalties, expected=p&&calculateReorganizationPenaltyTerms(p.repBefore,p.deficitForgiven,p.cycleIndex);
  if(!plainObjectField(p)||!finiteNumberField(p.repBefore)||p.repBefore<0||!finiteNumberField(p.repLoss)||!finiteNumberField(p.supportLoss)||!finiteNumberField(p.legacyLoss)||!finiteNumberField(p.deficitForgiven)||p.deficitForgiven<0||!nonnegativeIntegerField(p.cycleIndex)||p.cycleIndex<1||typeof p.applied!=='boolean') errors.push('penalties');
  else if(!p.applied||p.repLoss!==expected.repLoss||p.supportLoss!==expected.supportLoss||p.legacyLoss!==expected.legacyLoss) errors.push('penalty contract');
  const d=record.debt;
  if(!plainObjectField(d)||!finiteNumberField(d.interestBefore)||d.interestBefore<0||!finiteNumberField(d.interestAfter)||d.interestAfter<0||typeof d.alreadyRenegotiatedBefore!=='boolean'||typeof d.renegotiatedNow!=='boolean'||typeof d.applied!=='boolean') errors.push('debt');
  else { const expectedDebt=calculateReorganizationDebtTerms(d.interestBefore,d.alreadyRenegotiatedBefore);
    if(!d.applied||d.renegotiatedNow!==expectedDebt.renegotiatedNow||d.interestAfter!==expectedDebt.interestAfter) errors.push('debt contract'); }
  if(plainObjectField(d)&&((record.sequence===1&&d.alreadyRenegotiatedBefore)||(record.sequence>1&&(!d.alreadyRenegotiatedBefore||d.renegotiatedNow)))) errors.push('debt sequence contract');
  const m=record.mission;
  if(!plainObjectField(m)||m.missionId!==REORGANIZATION_RULES.recoveryMissionId||m.crew!==REORGANIZATION_RULES.recoveryCrew||typeof m.specFingerprint!=='string'||!m.specFingerprint||!plainObjectField(m.spec)) errors.push('mission contract');
  else {
    for(const key of ['buildRequestId','orderId','hullId','launchRequestId','launchTransactionId']) if(m[key]!=null&&(typeof m[key]!=='string'||!m[key])) errors.push(`mission ${key}`);
    if(m.orderId&&!m.buildRequestId) errors.push('order without build request');
    if(m.hullId&&!m.orderId) errors.push('hull without order');
    if(m.launchTransactionId&&(!m.hullId||!m.launchRequestId)) errors.push('transaction without exact hull/request');
    const hasBuild=['building','ready','launching','settling','succeeded','failed'].includes(record.phase);
    const hasHull=['ready','launching','settling','succeeded','failed'].includes(record.phase);
    const hasLaunch=['launching','settling','succeeded','failed'].includes(record.phase);
    if(hasBuild!==!!(m.buildRequestId&&m.orderId)) errors.push('build phase identity');
    if(hasHull!==!!m.hullId) errors.push('hull phase identity');
    if(hasLaunch!==!!(m.launchRequestId&&m.launchTransactionId)) errors.push('launch phase identity');
    if(m.specFingerprint!==requestIntentFingerprint('reorganization-spec',m.spec)) errors.push('mission spec fingerprint');
    if(typeof canonicalRecoverySpec==='function'&&m.specFingerprint!==requestIntentFingerprint('reorganization-spec',canonicalRecoverySpec())) errors.push('mission is not the authorized recovery article');
  }
  const e=record.escrow;
  if(!plainObjectField(e)||e.currency!=='USD_M'||e.purpose!=='first-flight-recovery'||!finiteNumberField(e.authorized)||!finiteNumberField(e.spent)||!finiteNumberField(e.returned)||e.authorized<0||e.spent<0||e.returned<0||e.spent+e.returned>e.authorized+1e-9||!plainObjectField(e.receipts)) errors.push('escrow');
  else if((e.quote!=null&&!e.quoteFingerprint)||(e.quoteFingerprint!=null&&(typeof e.quoteFingerprint!=='string'||!e.quoteFingerprint))||
    (e.quote!=null&&e.quoteFingerprint!==requestIntentFingerprint('sponsor-quote',e.quote))) errors.push('escrow quote identity');
  if(plainObjectField(e)){
    const auth=e.receipts&&e.receipts.authorization, debits=e.receipts&&e.receipts.debits;
    if(e.quote!=null){
      if(!plainObjectField(auth)||!finiteNumberField(auth.atAbs)||!finiteNumberField(auth.endToEndRunway)||!finiteNumberField(auth.weatherContingency)||!finiteNumberField(auth.authorized)||
        !finiteNumberField(auth.monthlyBurnBasis)||typeof auth.fingerprint!=='string'||!auth.fingerprint||auth.endToEndRunway!==e.quote.endToEndRunway||
        auth.weatherContingency!==round2(auth.monthlyBurnBasis*30/DAYS_PER_MONTH)||round2(auth.endToEndRunway+auth.weatherContingency)!==e.authorized||auth.authorized!==e.authorized||
        auth.fingerprint!==requestIntentFingerprint('sponsor-authorization',{quoteFingerprint:e.quoteFingerprint,monthlyBurnBasis:auth.monthlyBurnBasis,
          weatherContingency:auth.weatherContingency,authorized:auth.authorized})) errors.push('escrow authorization receipt');
      if(!plainObjectField(record.receipts.plan)||record.receipts.plan.quoteFingerprint!==e.quoteFingerprint||record.receipts.plan.authorized!==e.authorized) errors.push('escrow plan receipt');
    }else if(e.authorized!==0||e.spent!==0||e.returned!==0||auth!=null||debits!=null) errors.push('premature escrow authority');
    if(e.spent>0||e.quote!=null){
      if(!Array.isArray(debits)) errors.push('escrow debit receipts');
      else {
        const allowed=['article-build','build-operating-carry','flight-and-test','launch-operating-carry','weather-operating-carry'];
        let debitTotal=0;
        for(const debit of debits){
          if(!plainObjectField(debit)||!nonnegativeIntegerField(debit.atAbs)||!allowed.includes(debit.purpose)||!finiteNumberField(debit.amount)||debit.amount<0) errors.push('escrow debit receipt');
          else debitTotal+=debit.amount;
        }
        if(round2(debitTotal)!==e.spent) errors.push('escrow debit total');
      }
    }
    if(terminal&&round2(e.spent+e.returned)!==e.authorized) errors.push('terminal escrow closure');
    if(!terminal&&e.returned!==0) errors.push('premature escrow return');
  }
  const foreground=record.administrativeForeground;
  if(foreground!=null){
    if(!plainObjectField(foreground)||typeof foreground.transactionId!=='string'||!foreground.transactionId||
      !['hearing','sample'].includes(foreground.kind)||!finiteNumberField(foreground.cashBaseline)||
      !nonnegativeIntegerField(foreground.startedAbs)||!plainObjectField(foreground.data)) errors.push('administrative foreground');
    const arrivals=record.receipts&&record.receipts.administrativeArrivals;
    if(!plainObjectField(arrivals)||!plainObjectField(arrivals[foreground.transactionId])) errors.push('administrative foreground receipt');
  }
  if(!plainObjectField(record.receipts)) errors.push('receipts');
  else {
    const accepted=record.receipts.accepted, penaltyReceipt=record.receipts.penalties, debtReceipt=record.receipts.debt;
    if(!plainObjectField(accepted)||accepted.atAbs!==record.acceptedAbs||typeof accepted.requestId!=='string'||!accepted.requestId) errors.push('acceptance receipt');
    if(!plainObjectField(penaltyReceipt)||penaltyReceipt.atAbs!==record.acceptedAbs||penaltyReceipt.repBefore!==record.penalties.repBefore||
      penaltyReceipt.repLoss!==record.penalties.repLoss||penaltyReceipt.repAfter!==Math.max(0,record.penalties.repBefore-record.penalties.repLoss)||
      !finiteNumberField(penaltyReceipt.supportBefore)||penaltyReceipt.supportLoss!==record.penalties.supportLoss||
      penaltyReceipt.supportAfter!==clampA(penaltyReceipt.supportBefore-record.penalties.supportLoss,SUPPORT_MIN,SUPPORT_MAX)||
      !nonnegativeIntegerField(penaltyReceipt.legacyBefore)||penaltyReceipt.legacyLoss!==record.penalties.legacyLoss||
      penaltyReceipt.legacyAfter!==penaltyReceipt.legacyBefore+record.penalties.legacyLoss) errors.push('penalty receipt');
    if(!plainObjectField(debtReceipt)||debtReceipt.atAbs!==record.acceptedAbs||debtReceipt.interestBefore!==record.debt.interestBefore||
      debtReceipt.interestAfter!==record.debt.interestAfter||debtReceipt.alreadyRenegotiatedBefore!==record.debt.alreadyRenegotiatedBefore||
      debtReceipt.renegotiatedNow!==record.debt.renegotiatedNow) errors.push('debt receipt');
  }
  if(record.phase==='succeeded'&&(!plainObjectField(record.outcome)||record.outcome.kind!=='success')) errors.push('success outcome');
  if(record.phase==='failed'&&(!plainObjectField(record.outcome)||record.outcome.kind==='success')) errors.push('failure outcome');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function operatingSupportRecordErrors(record){
  const errors=[];
  if(!plainObjectField(record)) return ['record must be an object'];
  if(record.schema!==REORGANIZATION_SCHEMA_VERSION) errors.push('schema');
  if(typeof record.id!=='string'||!record.id||typeof record.reorganizationId!=='string'||!record.reorganizationId) errors.push('identity');
  if(!nonnegativeIntegerField(record.startAbs)||!nonnegativeIntegerField(record.endAbs)||record.endAbs-record.startAbs!==REORGANIZATION_RULES.exitSupportDays) errors.push('support window');
  if(!Number.isInteger(record.monthsLeft)||record.monthsLeft<0||record.monthsLeft>REORGANIZATION_RULES.exitSupportMonths) errors.push('monthsLeft');
  if(!finiteNumberField(record.monthlyCap)||!finiteNumberField(record.authorized)||!finiteNumberField(record.remaining)||!finiteNumberField(record.paid)||record.monthlyCap<0||record.authorized<0||record.remaining<0||record.paid<0) errors.push('support amounts');
  else if(Math.abs(record.authorized-record.monthlyCap*REORGANIZATION_RULES.exitSupportMonths)>1e-6||record.remaining+record.paid>record.authorized+1e-6) errors.push('support cap');
  if(!plainObjectField(record.eligibleSnapshot)) errors.push('eligibleSnapshot');
  if(typeof record.ledgerFingerprint!=='string'||!record.ledgerFingerprint||record.ledgerFingerprint!==operatingSupportLedgerFingerprint(record)) errors.push('support ledger fingerprint');
  if(!plainObjectField(record.receipts)) errors.push('receipts');
  else {
    const opened=record.receipts.opened;
    if(!plainObjectField(opened)||opened.atAbs!==record.startAbs) errors.push('support opened receipt');
    let receiptPaid=0;
    for(const key of Object.keys(record.receipts).filter(k=>/^period:\d+$/.test(k))){
      const p=record.receipts[key];
      if(!plainObjectField(p)||!nonnegativeIntegerField(p.fromAbs)||!nonnegativeIntegerField(p.throughAbs)||p.throughAbs<p.fromAbs||
        !Number.isInteger(p.days)||p.days<1||p.days>DAYS_PER_MONTH||!finiteNumberField(p.eligibleBurn)||p.eligibleBurn<0||!finiteNumberField(p.paid)||p.paid<0) errors.push('support period receipt');
      else receiptPaid+=p.paid;
    }
    if(Math.abs(reorganizationAccrual(receiptPaid)-record.paid)>1e-6) errors.push('support paid receipts');
  }
  if(record.closedReason!=null&&!OPERATING_SUPPORT_CLOSE_REASONS.includes(record.closedReason)) errors.push('closedReason');
  if(record.closedReason!=null&&(record.monthsLeft!==0||record.remaining!==0)) errors.push('closed support retains authority');
  if(record.closedReason==null&&(record.monthsLeft===0||record.remaining===0)) errors.push('active support is exhausted');
  if(record.closedReason==null&&Math.abs(record.remaining+record.paid-record.authorized)>1e-6) errors.push('active support authority');
  if(!recordIsJsonSafe(record)) errors.push('json-safe');
  return errors;
}
function auditReorganizationState(snapshot){
  const s=snapshot||{}, errors=[];
  if(!plainObjectField(s.campaignRules)||s.campaignRules.schema!==REORGANIZATION_SCHEMA_VERSION||typeof s.campaignRules.ironman!=='boolean') errors.push('campaignRules');
  if(typeof s.debtRenegotiated!=='boolean') errors.push('debtRenegotiated');
  for(const key of ['legacyPenalty','insolvencySeq','reorganizationSeq','reorganizationAttempts','reorganizationSuccesses']) if(!nonnegativeIntegerField(s[key])) errors.push(key);
  if(nonnegativeIntegerField(s.reorganizationAttempts)&&nonnegativeIntegerField(s.reorganizationSeq)&&s.reorganizationAttempts!==s.reorganizationSeq) errors.push('reorganization attempt sequence');
  if(nonnegativeIntegerField(s.reorganizationSuccesses)&&nonnegativeIntegerField(s.reorganizationAttempts)&&s.reorganizationSuccesses>s.reorganizationAttempts) errors.push('reorganization success count');
  if(nonnegativeIntegerField(s.legacyPenalty)&&nonnegativeIntegerField(s.reorganizationAttempts)&&s.legacyPenalty!==REORGANIZATION_RULES.legacyPenalty*s.reorganizationAttempts*(s.reorganizationAttempts+1)/2) errors.push('legacy penalty count');
  if(nonnegativeIntegerField(s.reorganizationAttempts)&&typeof s.debtRenegotiated==='boolean'&&s.debtRenegotiated!==(s.reorganizationAttempts>0)) errors.push('debt renegotiation count');
  const insolvencies=[['insolvency',s.insolvency],['lastInsolvency',s.lastInsolvency]], reorganizations=[['reorganization',s.reorganization],['lastReorganization',s.lastReorganization]];
  for(const [name,rec] of insolvencies) if(rec!=null) errors.push(...insolvencyRecordErrors(rec).map(e=>`${name}: ${e}`));
  for(const [name,rec] of reorganizations) if(rec!=null) errors.push(...reorganizationRecordErrors(rec).map(e=>`${name}: ${e}`));
  if(s.operatingSupport!=null) errors.push(...operatingSupportRecordErrors(s.operatingSupport).map(e=>`operatingSupport: ${e}`));
  if(s.insolvency&&s.insolvency.sequence!==s.insolvencySeq) errors.push('insolvency sequence owner');
  if(s.lastInsolvency&&s.lastInsolvency.sequence>s.insolvencySeq) errors.push('last insolvency sequence');
  if(s.insolvencySeq>0&&!s.insolvency&&!s.lastInsolvency) errors.push('missing insolvency record');
  if(!s.insolvency&&s.lastInsolvency&&s.lastInsolvency.sequence!==s.insolvencySeq) errors.push('last insolvency is not latest');
  if(s.insolvency&&s.lastInsolvency&&s.lastInsolvency.sequence>=s.insolvency.sequence) errors.push('insolvency sequence overlap');
  if(s.insolvency&&s.lastInsolvency&&s.insolvency.id===s.lastInsolvency.id) errors.push('duplicate insolvency owner');
  if(s.lastInsolvency&&s.lastInsolvency.status!=='resolved') errors.push('lastInsolvency is not resolved');
  if(s.reorganization&&s.reorganization.sequence!==s.reorganizationSeq) errors.push('reorganization sequence owner');
  if(s.lastReorganization&&s.lastReorganization.sequence>s.reorganizationSeq) errors.push('last reorganization sequence');
  if(s.reorganizationSeq===0&&(s.reorganization||s.lastReorganization)) errors.push('unexpected reorganization record');
  if(s.reorganizationSeq>0&&!s.reorganization&&!s.lastReorganization) errors.push('missing reorganization record');
  if(!s.reorganization&&s.lastReorganization&&s.lastReorganization.sequence!==s.reorganizationSeq) errors.push('last reorganization is not latest');
  if(s.reorganization&&s.lastReorganization&&s.lastReorganization.sequence>=s.reorganization.sequence) errors.push('reorganization sequence overlap');
  if(s.reorganization&&s.lastReorganization&&s.reorganization.id===s.lastReorganization.id) errors.push('duplicate reorganization owner');
  if(s.reorganization&&!ACTIVE_REORGANIZATION_PHASES.includes(s.reorganization.phase)) errors.push('active reorganization is terminal');
  if(s.lastReorganization&&!TERMINAL_REORGANIZATION_PHASES.includes(s.lastReorganization.phase)) errors.push('last reorganization is active');
  if(s.reorganization&&(!s.insolvency||s.reorganization.insolvencyId!==s.insolvency.id||s.insolvency.status!=='reorganization'||s.insolvency.reorganizationId!==s.reorganization.id)) errors.push('reorganization/insolvency identity');
  if(s.reorganization&&s.reorganization.debt&&s.reorganization.debt.applied&&reorganizationMoney(s.loanInterest)!==s.reorganization.debt.interestAfter) errors.push('active debt settlement');
  if(s.lastReorganization&&s.lastReorganization.phase==='succeeded'&&s.reorganizationSuccesses<1) errors.push('success counter');
  if(s.operatingSupport&&s.operatingSupport.closedReason==null){
    if(s.reorganization) errors.push('operating support overlaps reorganization');
    if(!s.lastReorganization||s.lastReorganization.phase!=='succeeded'||s.lastReorganization.id!==s.operatingSupport.reorganizationId) errors.push('operating support/reorganization identity');
    else if(s.operatingSupport.startAbs!==s.lastReorganization.closedAbs||s.operatingSupport.endAbs!==s.lastReorganization.closedAbs+REORGANIZATION_RULES.exitSupportDays) errors.push('operating support/reorganization window');
    const now=absDayOf(finiteRecordNumber(s.year), finiteRecordNumber(s.month), finiteRecordNumber(s.day));
    const elapsed=Math.max(0,Math.min(REORGANIZATION_RULES.exitSupportDays,Math.floor(now-s.operatingSupport.startAbs)));
    const expectedMonths=Math.max(0,REORGANIZATION_RULES.exitSupportMonths-Math.floor(elapsed/DAYS_PER_MONTH));
    const receiptDays=Object.keys(s.operatingSupport.receipts||{}).filter(k=>/^period:\d+$/.test(k))
      .reduce((n,k)=>n+finiteRecordNumber(s.operatingSupport.receipts[k]&&s.operatingSupport.receipts[k].days),0);
    if(s.operatingSupport.monthsLeft!==expectedMonths||receiptDays!==elapsed) errors.push('operating support elapsed ledger');
  }
  const r=s.reorganization, tx=s.launchTxn;
  if(r&&r.mission&&r.mission.launchTransactionId&&tx){
    if(tx.id!==r.mission.launchTransactionId||tx.missionId!==r.mission.missionId||tx.hullId!==r.mission.hullId||((tx.orderId||null)!==r.mission.orderId)) errors.push('reorganization/launch transaction identity');
  }
  if(r&&r.administrativeForeground&&tx) errors.push('administrative foreground overlaps launch transaction');
  if(r){
    const buildMatches=(s.buildQueue||[]).filter(o=>o&&o.id===r.mission.orderId);
    const readyMatches=(s.hangar||[]).filter(o=>o&&o.id===r.mission.orderId&&o.hullId===r.mission.hullId);
    if(r.phase==='building'&&(buildMatches.length!==1||requestIntentFingerprint('reorganization-spec',buildMatches[0]&&buildMatches[0].spec)!==r.mission.specFingerprint)) errors.push('reorganization/build owner');
    if(r.phase==='ready'&&(readyMatches.length!==1||requestIntentFingerprint('reorganization-spec',readyMatches[0]&&readyMatches[0].spec)!==r.mission.specFingerprint||
      (s.hulls||[]).filter(h=>h&&h.id===r.mission.hullId&&h.status==='hangar').length!==1)) errors.push('reorganization/ready owner');
    if(['launching','settling'].includes(r.phase)){
      const funding=tx&&tx.context&&tx.context.funding;
      if(!tx||tx.id!==r.mission.launchTransactionId||tx.missionId!==r.mission.missionId||tx.orderId!==r.mission.orderId||tx.hullId!==r.mission.hullId||
        !funding||funding.source!=='restricted-program-funds'||funding.reorganizationId!==r.id||funding.escrowQuoteFingerprint!==r.escrow.quoteFingerprint) errors.push('reorganization/sponsored launch owner');
    }
  }
  return errors;
}
function truthBadge(kind){ const t=TRUTH_KINDS[kind]||TRUTH_KINDS.simulation; return `<span class="truth-badge truth-${kind}">${t.badge}</span>`; }
function truthModelNote(){ return `${truthBadge('simulation')} ${GAME_TRUTH.units.money}; ${GAME_TRUTH.units.duration}; reliability is a ${GAME_TRUTH.units.reliability}.`; }
// User-directed icon set (2026-07-11): the timeline-category icons were emoji, which render
// differently per OS/browser and can't pick up the theme's ink color. Small inline SVG line icons,
// 16x16, stroke=currentColor so they theme-sync for free (no JS color table needed, unlike the
// canvas HUD chrome — these are plain DOM/innerHTML, currentColor just works). ~1em sizing so they
// sit inline with surrounding text exactly like the emoji they replace.
const ICON_PATHS={
  launch:  '<path d="M8 2 L12 12 L8 10 L4 12 Z" fill="currentColor" stroke="none"/>',
  research:'<g fill="none" stroke="currentColor" stroke-width="1.3"><ellipse cx="8" cy="8" rx="6.2" ry="2.3"/><ellipse cx="8" cy="8" rx="6.2" ry="2.3" transform="rotate(60 8 8)"/><ellipse cx="8" cy="8" rx="6.2" ry="2.3" transform="rotate(120 8 8)"/></g><circle cx="8" cy="8" r="1.3" fill="currentColor" stroke="none"/>',
  rivals:  '<path d="M4 2 L4 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M4.5 2.5 L11.5 3.8 L9 6 L11.5 8.2 L4.5 9.2 Z" fill="currentColor" stroke="none"/>',
  crew:    '<g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="5.3" cy="5.8" r="2.1"/><circle cx="10.7" cy="5.8" r="2.1"/><path d="M1.5 14 C1.5 10.6 3.3 9.2 5.3 9.2 C6.3 9.2 7.1 9.5 7.8 10"/><path d="M14.5 14 C14.5 10.6 12.7 9.2 10.7 9.2 C9.7 9.2 8.9 9.5 8.2 10"/></g>',
  infra:   '<g fill="currentColor" stroke="none"><rect x="1.5" y="9" width="3" height="5"/><rect x="6.5" y="5.5" width="3" height="8.5"/><rect x="11.5" y="2.5" width="3" height="11.5"/></g>',
  other:   '<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/>',
};
function svgIcon(name, size){
  const p=ICON_PATHS[name]; if(!p) return '';
  return `<svg width="${size||'1em'}" height="${size||'1em'}" viewBox="0 0 16 16" style="display:inline-block;vertical-align:-0.15em" aria-hidden="true">${p}</svg>`;
}
const TL_CAT_ICON={launch:svgIcon('launch'), research:svgIcon('research'), economy:'$', rivals:svgIcon('rivals'), crew:svgIcon('crew'), infra:svgIcon('infra'), other:svgIcon('other')};
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');

const ERAS = [
  {id:'pioneer',      name:'Pioneer',           from:1942, to:1957, blurb:'Liquid/solid sounding rockets, captured/derived V-2-class tech. Sub-orbital, upper atmosphere.'},
  {id:'early_orbital',name:'Early Orbital',     from:1957, to:1969, blurb:'First satellites, expendable orbital launchers. LEO, basic comms/recon sats.'},
  {id:'crewed_lunar', name:'Crewed &amp; Lunar',     from:1961, to:1975, blurb:'Human spaceflight, capsules, lunar trajectories. Crewed LEO, Moon flybys &amp; landings.'},
  {id:'station_shuttle',name:'Station &amp; Shuttle',from:1975, to:2000, blurb:'Partial reuse, long-duration stations, deep-space probes. LEO stations, planetary probes.'},
  {id:'commercial',   name:'Commercial',        from:2000, to:2030, blurb:'Cheap reusable launch, smallsats, commercial crew. Megaconstellations, crewed commercial.'},
  {id:'expansion',    name:'Expansion',         from:2030, to:2060, blurb:'In-space refueling, ISRU, lunar/Mars surface ops. Lunar base, Mars landing.'},
  {id:'interplanetary',name:'Interplanetary',   from:2060, to:2100, blurb:'Nuclear thermal/electric, asteroid mining, cyclers. Belt, outer-planet moons.'},
  {id:'speculative',  name:'Speculative',       from:2100, to:9999, blurb:'Fusion drives, large-scale settlement, mass drivers. Whole system economy, precursor interstellar.'},
];
// Spine step 1 (2026-11-16): the FRONTIER. The world's era is the later of the calendar era and the era
// opened by the most recent Program completed by anyone — you, or rivals claiming its missions. Finishing
// the Pioneer Program is a Sputnik moment: Early Orbital opens then, not in 1957. A typical-pace player sees
// the calendar unchanged; a fast one is no longer locked out of research for a decade (measured: 13 years
// of re-flying First Satellite, EVALUATION-2026-11-GAMEPLAY.md). Derived from state every call — nothing
// persisted, monotonic because completions never revert. Every era reader (research gates, contract
// archetypes, funding and cap scalars, visuals, the era interstitial) follows it through currentEra().
function calendarEraIndex(){ return eraIndexForYear(state&&state.year); }
function rivalClaimedMission(mid){
  const fired=state&&state.rivalFired; if(!fired||typeof RIVALS==='undefined') return false;
  return RIVALS.some(r=>(r.firsts||[]).some(f=>f.missionId===mid && fired[r.id+'|'+f.name]));
}
// A Program is done "by the world" when each of its missions was flown by you or claimed by a rival.
function programDoneByWorld(p){ return !!(p&&p.missions.length&&p.missions.every(mid=>(state.completed&&state.completed[mid])||rivalClaimedMission(mid))); }
function frontierProgram(){ let best=null; for(const p of (typeof PROGRAMS!=='undefined'?PROGRAMS:[])){ if(p.opensEra!=null&&programDoneByWorld(p)&&(!best||p.opensEra>best.opensEra)) best=p; } return best; }
function frontierEraIndex(){ const p=frontierProgram(); return p?Math.min(ERAS.length-1,p.opensEra):0; }
function currentEra(){
  if(!state) return ERAS[0];
  return ERAS[Math.max(calendarEraIndex(), frontierEraIndex())];
}
// Why the current era is what it is: 'calendar' or the Program that opened it early.
function eraSource(){ const f=frontierEraIndex(), c=calendarEraIndex(); return f>c?{kind:'program',program:frontierProgram()}:{kind:'calendar'}; }
function eraIndex(e){ return ERAS.indexOf(e); }
function eraName(i){ const e=ERAS[i]; return e?e.name:'a later'; } // C6(b): names an eraMin for UI copy
// #38 backlog: night launches, era-dependent. Early Pioneer-era ranges rarely worked night ops
// (visual tracking, no radar-independent range safety); night launches became routine as the
// program matured. Scales 8% (Pioneer) to 32% (Commercial+), plateauing at the last couple eras.
function nightLaunchChance(){ return Math.min(0.32, 0.08+eraIndex(currentEra())*0.035); }
// P6 6.1: pure era-index-from-year (currentEra reads global state.year; this takes an explicit
// year so it can run at load/migration time before `state` is assigned). Same "last era whose
// start has been reached" rule — ERAS.from is strictly increasing, so break-on-first-greater holds.
function eraIndexForYear(year){ let idx=0; for(let i=0;i<ERAS.length;i++){ if((year||1942)>=ERAS[i].from) idx=i; else break; } return idx; }
// User-directed era-evolving visual identity (2026-07-11): the console itself ages up as the
// campaign advances, automatically (tied to state.year via eraIndex/currentEra — not a manual
// picker like THEMES). Groups the 8 ERAS entries into 4 visual eras matching the ask (Apollo →
// 80s NASA/Shuttle → 90s/2000s Commercial → SpaceX-modern) — coarser than the gameplay era
// granularity on purpose, so the console doesn't visually reskin every few gameplay years.
// Applied in render.js's applyEraVisual() as a body.era-* class (see shell.html for the CSS).
// All 4 keys have real distinct CSS (shell.html): apollo reuses Apollo Beige's palette, 80s reuses
// Control Room Green's, 90s2000s and spacex are new palettes with no existing theme to reuse.
const ERA_VISUAL_MAP=['apollo','apollo','apollo','80s','90s2000s','spacex','spacex','spacex']; // indexed by eraIndex(currentEra())
function eraVisualKey(){ return ERA_VISUAL_MAP[eraIndex(currentEra())]||ERA_VISUAL_MAP[ERA_VISUAL_MAP.length-1]; }
// P6 6.1: baseline metrics for the era-retrospective diff — flights flown, firsts claimed by the
// player (completed missions) vs. scooped by rivals, treasury, reputation. Read from global state.
function eraSnapshot(){ return {
  flights: state.flights||0,
  playerFirsts: Object.keys(state.completed||{}).length,
  rivalFirsts: Object.keys(state.scooped||{}).length,
  money: state.money||0,
  rep: state.rep||0
}; }

// M4b: Rival agencies/firms — each pursues its own "firsts" on a calendar
// roughly anchored to ERAS, independent of player progress. Surfaced as
// log/news entries only (no economy effect — that's M4c).
// M4c: if a rival claims a "first" tied to one of your not-yet-completed
// missions, your own first-time completion payout for that mission is cut by
// this factor (your rep reward is unaffected — you still proved capability).
const SCOOP_PAYOUT_MULT = 0.6;

/* ---------- M6: Personnel ---------- */
// Named engineer pool. era: earliest era index (0=Pioneer) when they become hirable.
// specialty: propulsion | structures | avionics | production
const ENGINEERS = [
  {id:'e01', name:'Wernher Haas',     specialty:'propulsion',  skill:0.82, salary:0.08, era:0, bio:'Propulsion veteran — drafted from the old V-2 program. Knows how to coax every Isp point out of an engine.'},
  {id:'e02', name:'Ruth Kessler',     specialty:'structures',  skill:0.74, salary:0.07, era:0, bio:'Stress-analysis specialist. Her margins keep vehicles from shaking themselves apart.'},
  {id:'e03', name:'Dmitri Volkov',    specialty:'avionics',    skill:0.68, salary:0.06, era:0, bio:'Guidance and navigation. Launched his first gyroscope before the war ended.'},
  {id:'e04', name:'Anita Rhys',       specialty:'production',  skill:0.71, salary:0.06, era:0, bio:'Manufacturing lead — cuts build time and keeps the factory floor from chaos.'},
  {id:'e05', name:'James Osei',       specialty:'propulsion',  skill:0.78, salary:0.09, era:1, bio:'Kerolox combustion expert. Arrived just as RP-1 was starting to look interesting.'},
  {id:'e06', name:'Lena Marchetti',   specialty:'avionics',    skill:0.85, salary:0.11, era:1, bio:'Chief GNC. Her autopilot code flies tighter arcs than anyone else in the industry.'},
  {id:'e07', name:'Sam Treadwell',    specialty:'structures',  skill:0.80, salary:0.10, era:2, bio:'Lightweight alloys and thermal protection. Critical once reentry heating became real.'},
  {id:'e08', name:'Yuki Tanaka',      specialty:'production',  skill:0.88, salary:0.13, era:2, bio:'Rapid-integration specialist. Can cut a build campaign by weeks through sheer process discipline.'},
  {id:'e09', name:'Priya Nambiar',    specialty:'propulsion',  skill:0.91, salary:0.15, era:3, bio:'Cryogenic propulsion lead. Wrote the book on LH2 handling in the field.'},
  {id:'e10', name:'Carlos Reyes',     specialty:'avionics',    skill:0.87, salary:0.13, era:3, bio:'Fault-tolerant flight software. His triple-redundancy architecture has never lost a mission.'},
  {id:'e11', name:'Saoirse Flynn',    specialty:'structures',  skill:0.93, salary:0.16, era:4, bio:'Composite structures. Cuts dry mass in ways that would have been impossible a decade earlier.'},
  {id:'e12', name:'Marcus Chen',      specialty:'production',  skill:0.95, salary:0.18, era:4, bio:'Star hire. Built the automated factory floor that made rapid reuse economically viable.'},
  {id:'e13', name:'Grace Okonkwo',    specialty:'propulsion',  skill:0.84, salary:0.11, era:2, bio:'Hypergolic storable-propellant specialist. Her upper stages restart cold after a long coast.'},
  {id:'e14', name:'Dieter Falk',      specialty:'propulsion',  skill:0.94, salary:0.17, era:4, bio:'Full-flow staged-combustion authority. Squeezes chamber pressures others call reckless.'},
  {id:'e15', name:'Tomas Ceballos',   specialty:'structures',  skill:0.77, salary:0.08, era:1, bio:'Thin-wall balloon-tank welder from the Atlas school. Saves dry mass by the ounce.'},
  {id:'e16', name:'Freya Lindholm',   specialty:'structures',  skill:0.89, salary:0.14, era:3, bio:'Cryogenic tank insulation lead. Kept boil-off in check long before anyone had a name for it.'},
  {id:'e17', name:'Raj Malhotra',     specialty:'avionics',    skill:0.83, salary:0.11, era:2, bio:'Inertial-platform engineer. His drift budgets made unmanned deep-space navigation trustworthy.'},
  {id:'e18', name:'Ingrid Sato',      specialty:'avionics',    skill:0.94, salary:0.17, era:4, bio:'Autonomous flight-management architect. Her software flies rendezvous no human could hand-fly.'},
  {id:'e19', name:'Bram de Vries',    specialty:'production',  skill:0.76, salary:0.08, era:1, bio:'Assembly-line foreman. Turned one-off rocket craft into repeatable manufacturing.'},
  {id:'e20', name:'Zainab Farah',     specialty:'production',  skill:0.90, salary:0.14, era:3, bio:'Integration-flow specialist. Parallelizes build campaigns to keep every pad busy.'},
  {id:'e21', name:'Margaret Hale',    specialty:'software',    skill:0.75, salary:0.08, era:1, bio:'Wrote guidance code by hand when "software" was barely a word. Rope-core memory was her canvas.'},
  {id:'e22', name:'Viktor Novak',     specialty:'software',    skill:0.84, salary:0.11, era:2, bio:'Real-time executive scheduler. His priority-interrupt design keeps the flight computer from ever locking up.'},
  {id:'e23', name:'Amara Blackwood',  specialty:'software',    skill:0.93, salary:0.16, era:4, bio:'Autonomous GNC software. Her fault-detection stack reasons through failures faster than any ground loop.'},
  {id:'e24', name:'Otto Brand',       specialty:'materials',   skill:0.74, salary:0.07, era:1, bio:'Metallurgist. Knows which alloy cracks at which temperature before the test stand does.'},
  {id:'e25', name:'Lucia Ferrari',    specialty:'materials',   skill:0.88, salary:0.13, era:3, bio:'Composite-layup and thermal-protection expert. Her ablators come home unscorched.'},
  {id:'e26', name:'Hiroshi Ono',      specialty:'materials',   skill:0.94, salary:0.17, era:4, bio:'Additive-manufacturing and exotic-alloy lead. Prints engine parts that used to be un-machinable.'},
];

// Named astronaut pool. era: earliest era index when hirable.
const ASTRONAUTS = [
  {id:'a01', name:'Jack Morrow',    skill:0.72, salary:0.05, era:1, bio:'Test pilot. Flew everything the Air Force had. Calm under pressure.'},
  {id:'a02', name:'Valentina Sorokina', skill:0.78, salary:0.06, era:1, bio:'Aeronautical engineer and pilot. Her mission reports are as rigorous as her flying.'},
  {id:'a03', name:'Ed Kamau',       skill:0.74, salary:0.05, era:1, bio:'Naval aviator. Specialized in high-G reentry profiles.'},
  {id:'a04', name:'Mei-Lin Fong',   skill:0.82, salary:0.08, era:2, bio:'Mission specialist. Spacewalk record holder and ECLSS expert.'},
  {id:'a05', name:'Renzo Bianchi',  skill:0.80, salary:0.07, era:2, bio:'Lunar surface geologist and pilot. Has spent more time on simulators than most have in orbit.'},
  {id:'a06', name:'Aisha Diallo',   skill:0.88, salary:0.10, era:3, bio:'Commander-class. Her crew management cut mission-critical errors by 40% on long-duration flights.'},
  {id:'a07', name:'Sven Lindqvist', skill:0.85, salary:0.09, era:3, bio:'Flight surgeon and pilot. Indispensable on multi-month crewed missions.'},
  {id:'a08', name:'Nora Vasquez',   skill:0.93, salary:0.13, era:4, bio:'Star astronaut. Three deep-space missions, two EVA records, zero incidents. Rivals are trying to poach her.'},
  {id:'a09', name:'Gus Halloran',   skill:0.75, salary:0.05, era:1, bio:'X-plane test pilot. Deadstick landings are his party trick.'},
  {id:'a10', name:'Imani Serwaa',   skill:0.83, salary:0.08, era:2, bio:'EVA and rendezvous specialist. Logged more spacewalk hours than anyone in her cohort.'},
  {id:'a11', name:'Anton Rykov',    skill:0.87, salary:0.10, era:3, bio:'Long-duration commander. Ran a station crew for a year without a serious incident.'},
  {id:'a12', name:'Sofia Delgado',  skill:0.92, salary:0.12, era:4, bio:'Interplanetary mission commander. Trained for Mars-transit isolation and thrives in it.'},
];

// Named scientist pool — boost science yield and R&D. era: earliest era index when hirable (≥1).
const SCIENTISTS = [
  {id:'s01', name:'Dr. Cecelia Vaughn', skill:0.76, salary:0.07, era:1, bio:'Astrophysicist. Turns every flight into a data harvest the rest of the field envies.'},
  {id:'s02', name:'Dr. Kwame Asante',   skill:0.85, salary:0.10, era:2, bio:"Planetary geochemist. Reads a world's history from a single spectrometer trace."},
  {id:'s03', name:'Dr. Yelena Mirova',  skill:0.93, salary:0.15, era:4, bio:'Exobiologist and lab director. Her instruments answer questions others cannot even pose.'},
];

// Named executive pool — lift government funding, cut overhead, sweeten mandates. era ≥1.
const EXECUTIVES = [
  {id:'x01', name:'Howard Blaine',   skill:0.76, salary:0.08, era:1, bio:'Ex-defense-contract negotiator. Turns a handshake into a line item on the federal budget.'},
  {id:'x02', name:'Priyanka Rao',    skill:0.85, salary:0.11, era:2, bio:'CFO who reads a balance sheet like a trajectory. Finds the fuel margin hiding in the books.'},
  {id:'x03', name:'Gerald Fox',      skill:0.93, salary:0.16, era:4, bio:'Rainmaker. His government relationships open funding doors that were bolted shut.'},
];

// Named mission-controller pool — prevent anomalies, steady live calls, run rescues. era ≥1.
const CONTROLLERS = [
  {id:'k01', name:'Gene Braddock',  skill:0.77, salary:0.08, era:1, bio:'Flight director from the first crewed programs. Calm voice, faster calls than the computers.'},
  {id:'k02', name:'Nadia Petrov',   skill:0.86, salary:0.11, era:2, bio:'Ascent-and-entry specialist. Has talked more vehicles through anomalies than anyone on the loop.'},
  {id:'k03', name:'Dale Okafor',    skill:0.93, salary:0.16, era:4, bio:'Lead flight director. His mission-ops discipline turns near-losses into recoveries.'},
];

// How many months of low morale (<20) before the person quits
const MORALE_QUIT_MONTHS = 3;
// M9: personnel traits — each hire has a temperament that bends their contribution.
// Assigned deterministically per person id (stable across a save). rel/rd/pay are
// multipliers on that person's reliability / R&D / astronaut-payout effect; `team`
// (mentors) lifts the whole engineering team.
const ENG_TRAITS={
  perfectionist:{name:'Perfectionist', rel:1.30, rd:0.82, desc:'Obsessive margins — harder hardware, but slower research.'},
  risk_taker:   {name:'Risk-taker',    rel:0.85, rd:1.30, desc:'Moves fast and breaks things — quick R&D, looser reliability.'},
  visionary:    {name:'Visionary',     rel:1.00, rd:1.42, desc:'Sees three steps ahead — accelerates the research timeline.'},
  veteran:      {name:'Veteran',       rel:1.35, rd:0.95, desc:'Decades of hard-won heritage — rock-steady hardware.'},
  mentor:       {name:'Mentor',        rel:1.10, rd:1.10, team:0.12, desc:'Lifts the whole team\'s game.'},
};
const ASTRO_TRAITS={
  steady:     {name:'Steady',       rel:1.30, pay:1.00, desc:'Calm under pressure — safer crewed flights.'},
  daredevil:  {name:'Daredevil',    rel:0.85, pay:1.40, desc:'Bold and bankable — big PR, more risk.'},
  charismatic:{name:'Charismatic',  rel:1.00, pay:1.55, desc:'A household name — sponsors love them.'},
  iron:       {name:'Iron-willed',  rel:1.45, pay:1.00, desc:'Endures the longest missions without a wobble.'},
};
// Scientist temperaments — own trait table (never fold into ENG/ASTRO keys; see registry note below).
const SCI_TRAITS={
  theorist:   {name:'Theorist',   rd:1.30, yield:1.00, desc:'Chases the deep model — accelerates research more than raw data yield.'},
  empiricist: {name:'Empiricist', rd:1.00, yield:1.30, desc:'Lives in the data — squeezes more knowledge out of every mission.'},
  polymath:   {name:'Polymath',   rd:1.15, yield:1.15, desc:'Ranges across fields — lifts both research pace and science yield.'},
};
// Executive temperaments — own trait table (channels: gov funding / opex / mandate).
const EXEC_TRAITS={
  lobbyist:   {name:'Lobbyist',    gov:1.30, opex:1.00, mandate:1.10, desc:'Works the halls of power — maximizes government funding.'},
  costcutter: {name:'Cost-cutter', gov:1.00, opex:1.35, mandate:1.00, desc:'Ruthless with overhead — trims the monthly burn hardest.'},
  dealmaker:  {name:'Dealmaker',   gov:1.05, opex:1.00, mandate:1.40, desc:'Lives for the big contract — squeezes the most out of mandates.'},
};
// Mission-controller temperaments — own trait table (channels: anom prevention / live call / rescue).
const CTRL_TRAITS={
  coolhead:   {name:'Cool Head',   call:1.30, anom:1.00, rescue:1.10, desc:'Unflappable on the loop — gets the most out of a live call.'},
  bythebook:  {name:'By-the-Book', call:1.00, anom:1.30, rescue:1.00, desc:'Procedure-perfect — heads off anomalies before they start.'},
  improviser: {name:'Improviser',  call:1.10, anom:1.00, rescue:1.35, desc:'Thinks fast when it goes wrong — best at pulling off a rescue.'},
};
const ENG_TRAIT_KEYS=Object.keys(ENG_TRAITS), ASTRO_TRAIT_KEYS=Object.keys(ASTRO_TRAITS), SCI_TRAIT_KEYS=Object.keys(SCI_TRAITS), EXEC_TRAIT_KEYS=Object.keys(EXEC_TRAITS), CTRL_TRAIT_KEYS=Object.keys(CTRL_TRAITS);
/* ===== Staff role registry — generalizes the old engineer/astronaut binary so new hire
   categories (controllers, scientists, executives) slot in without a growing if/else at
   every touchpoint. Each pool = one role with its own named list + trait table. With only
   engineers + astronauts registered, every lookup below is identical to the old binary.
   NOTE: never reorder or extend ENG_TRAITS / ASTRO_TRAITS keys — trait assignment is
   hash(id) % keys.length (derived, not saved), so changing those lists silently reassigns
   every existing character's personality mid-save. New roles get their OWN trait tables. */
const STAFF_POOLS = [
  {role:'eng',   list:ENGINEERS,  traits:ENG_TRAITS,   traitKeys:ENG_TRAIT_KEYS,   label:null},
  {role:'astro', list:ASTRONAUTS, traits:ASTRO_TRAITS, traitKeys:ASTRO_TRAIT_KEYS, label:'astronaut'},
  {role:'sci',   list:SCIENTISTS, traits:SCI_TRAITS,   traitKeys:SCI_TRAIT_KEYS,   label:'scientist'},
  {role:'exec',  list:EXECUTIVES, traits:EXEC_TRAITS,  traitKeys:EXEC_TRAIT_KEYS,  label:'executive'},
  {role:'controller', list:CONTROLLERS, traits:CTRL_TRAITS, traitKeys:CTRL_TRAIT_KEYS, label:'flight director'},
];
function roleMeta(role){ return STAFF_POOLS.find(P=>P.role===role); }
// BACKLOG #68: procedural replacements — generated at retirement/death so the small named rosters
// above never permanently run dry across a long campaign. Persisted in state (not the static
// arrays above, which are shared, unowned consts) so they save/load and reset cleanly per-campaign.
function proceduralDefs(){ return Array.isArray(state.proceduralStaffDefs) ? state.proceduralStaffDefs : (state.proceduralStaffDefs=[]); }
function poolOf(id){
  for(const P of STAFF_POOLS){ if(P.list.some(p=>p.id===id)) return P; }
  const pd=proceduralDefs().find(x=>x.id===id);
  if(!pd) return null;
  const meta=roleMeta(pd.role); if(!meta) return null;
  return {role:meta.role, list:proceduralDefs().filter(x=>x.role===meta.role), traits:meta.traits, traitKeys:meta.traitKeys, label:meta.label};
}
function roleOf(id){ const P=poolOf(id); return P?P.role:null; }
// Deterministic (per-id, save-stable) starting hire age / retirement age — no per-record fields
// needed on the ~40 hand-authored named characters, and procedural hires get the same treatment.
const HIRE_AGE_BASE=26, HIRE_AGE_SPREAD=20;       // hired between 26 and 45
const RETIRE_AGE_BASE=58, RETIRE_AGE_SPREAD=12;   // retires between 58 and 69
function startingHireAge(id){ return HIRE_AGE_BASE + (_hashStr(id+'_hire')%HIRE_AGE_SPREAD); }
function retirementAge(id){ return RETIRE_AGE_BASE + (_hashStr(id+'_retire')%RETIRE_AGE_SPREAD); }
const FIRST_NAMES=['Wei','Anders','Fatima','Diego','Naledi','Ingrid','Kenji','Rosa','Omar','Elin',
  'Tariq','Beatriz','Soren','Aiyana','Felix','Nia','Lars','Camila','Yusuf','Freya','Mateo','Amina',
  'Erik','Sofia','Kwabena','Ines','Nikolai','Layla','Bjorn','Priscilla'];
const LAST_NAMES=['Nakamura','Solberg','Reyes','Adeyemi','Kowalski','Moreau','Petrov','Lindgren',
  'Okafor','Bianchi','Kaur','Hoffmann','Silva','Andersson','Haddad','Novak','Osei','Ferreira',
  'Larsson','Chowdhury','Vance','Renner','Kimura','Duarte','Steiner','Mbeki'];

// Human-readable role tag: engineers show their specialty; other roles show their label.
function roleLabel(p){ if(!p) return ''; const P=poolOf(p.id); if(!P) return ''; return P.label || p.specialty || P.role; }
function _hashStr(s){ let h=0; for(let i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))|0; } return Math.abs(h); }
function isEngineerId(id){ return roleOf(id)==='eng'; }
function traitKeyOf(id){ const P=poolOf(id); const keys=P?P.traitKeys:ENG_TRAIT_KEYS; return keys[_hashStr(id)%keys.length]; }
function traitOf(id){ const P=poolOf(id); const tbl=P?P.traits:ENG_TRAITS; return tbl[traitKeyOf(id)]; }
// Engineer team effects on reliability and R&D speed
const ENG_REL_BONUS_MAX  = 0.08; // max reliability boost from a fully-skilled, high-morale team
const ENG_RD_SPEED_MAX   = 0.30; // max fraction of extra R&D progress per month (0.3 = 30% faster)
// Astronaut effects on crewed missions
const ASTRO_REL_BONUS_MAX  = 0.06; // max reliability boost from the assigned astronaut
const ASTRO_PAYOUT_BONUS_MAX = 0.15; // max payout multiplier bonus from assigned astronaut
// Raise cost and morale effect
const RAISE_SALARY_BUMP = 0.02; // $M/mo increase per raise
const RAISE_MORALE_BUMP = 20;
const COMMEND_MORALE_BUMP = 8;
const COMMEND_COOLDOWN_MONTHS = 3;

/* ===== #19 Organizational scaling — departments ============================
   A department is an ORG LAYER over the staff you already hire, not a replacement
   for the named individuals (which carry the #9 traits, #5 poaching, and M6 morale).
   Membership is DERIVED: an engineering department's members are your hired engineers
   of that specialty; the Astronaut Corps' members are your hired astronauts. Each
   department can have one promoted LEAD, whose skill/morale/trait amplify that
   department's contribution. Everything is balance-neutral with no leads declared
   (the lead weight collapses to 1.0), so a fresh game plays exactly as before. */
const DEPARTMENTS = [
  {id:'propulsion', name:'Propulsion',      icon:'🔥', kind:'eng',   specialty:'propulsion', blurb:'Engines, combustion, Isp. Turns propellant into Δv.'},
  {id:'structures', name:'Structures',      icon:'🏗', kind:'eng',   specialty:'structures', blurb:'Airframes, tankage, thermal protection. Keeps the stack from tearing itself apart.'},
  {id:'avionics',   name:'Avionics',        icon:'📡', kind:'eng',   specialty:'avionics',   blurb:'Guidance, navigation, flight software. Flies the trajectory.'},
  {id:'production', name:'Production',       icon:'⚙',  kind:'eng',   specialty:'production', blurb:'Factory floor, integration, build cadence. Gets vehicles out the door.'},
  {id:'sciencedept',name:'Science Division', icon:'🔬', kind:'sci',   specialty:null,         blurb:'Researchers who turn missions into knowledge and speed the R&D pipeline.'},
  {id:'software',   name:'Flight Software',  icon:'💻', kind:'eng',   specialty:'software',   blurb:'Flight code, real-time executives, autonomy. The mind that flies the vehicle.'},
  {id:'materials',  name:'Materials & Processes', icon:'🧪', kind:'eng', specialty:'materials', blurb:'Alloys, composites, thermal protection. The stuff everything else is made of.'},
  {id:'frontoffice',name:'Front Office',     icon:'💼', kind:'exec',  specialty:null,         blurb:'Finance, government relations, contracts. Keeps the money flowing.'},
  {id:'missionops', name:'Mission Control',  icon:'🎧', kind:'controller', specialty:null,     blurb:'Flight directors and controllers. Prevent anomalies, steady live calls, run rescues.'},
  {id:'astronaut',  name:'Astronaut Corps', icon:'🧑‍🚀', kind:'astro', specialty:null,         blurb:'The crews who fly. Leadership here steadies every crewed mission.'},
];
function departmentDef(id){ return DEPARTMENTS.find(d=>d.id===id); }
// A promoted department lead counts for LEAD_WEIGHT in its team's weighted average
// (vs 1.0 for a rank-and-file member) — so promoting your best-trait engineer amplifies
// that trait across the whole team score. Neutral when no leads exist (all weights 1.0).
const DEPT_LEAD_WEIGHT = 1.6;
// The Astronaut Corps lead lends a small flat crewed-reliability steadiness on top of the
// assigned astronaut's own bonus (leadership → fewer crew errors). Zero with no corps lead.
const CORPS_LEAD_REL_BONUS_MAX = 0.03;
// #19 slice C: workforce planning — a fully-unstaffed CORE engineering specialty is a real risk.
// Era-scaled (0 in Pioneer, like CE4 stakes) so early game is provably unchanged.
// Spine step 8: the core engineering departments set a reliability CEILING per world era, instead of a
// small subtractive penalty. Unstaffed, a company can't fly better than this in era i (1 = no ceiling, so
// Pioneer and Early Orbital are unchanged); each staffed core department (propulsion, structures,
// avionics) closes a third of the gap up to TEAM_REL_CEIL_FULL.
const TEAM_REL_CEIL_UNSTAFFED = [1, 1, 0.90, 0.86, 0.82, 0.78, 0.74, 0.70];
const TEAM_REL_CEIL_FULL = 0.995;
const DEPT_UNDERSTAFF_REL_CAP = TEAM_REL_CEIL_FULL - Math.min(...TEAM_REL_CEIL_UNSTAFFED); // deepest possible cut (all three empty, last era)
function defaultDepartments(){ const o={}; for(const d of DEPARTMENTS) o[d.id]={lead:null, training:0}; return o; }

const RIVALS = [
  {
    id:'vostochny', name:'Vostochny Dynamics', flag:'🛰', kind:'State Agency', color:'#e0564f',
    blurb:'A state-funded launch directorate that moves fast on national-prestige firsts, especially early in the space race.',
    firsts:[
      {year:1957, name:'First artificial satellite reaches orbit', missionId:'first_sat', body:'earth'},
      {year:1961, name:'First crewed orbital flight', missionId:'crew_orbit', body:'earth'},
      {year:1965, name:'First spacewalk (EVA)', body:'earth'},
      {year:1971, name:'First space station launched', body:'earth'},
      {year:1986, name:'First modular space station core', body:'earth'},
      {year:2009, name:'First robotic sample return from a near-Earth asteroid', body:'belt'},
      {year:2049, name:'First flyby of the Jovian system', missionId:'jupiter_flyby', body:'jupiter'},
    ],
  },
  {
    id:'meridian', name:'Meridian Aerospace', flag:'🚀', kind:'Legacy Contractor', color:'#5aa9e0',
    blurb:'A well-funded, methodical contractor that wins the big crewed-lunar and station-era programs through sheer budget and engineering depth.',
    firsts:[
      {year:1969, name:'First crewed lunar landing', missionId:'luna_landing', body:'moon'},
      {year:1981, name:'First reusable crewed orbiter', body:'earth', marketImpact:{payoutMult:0.9, months:24, note:'shuttle-class reuse pressures the launch market'}},
      {year:1998, name:'First multinational station module integrated', body:'earth'},
      {year:2012, name:'First robotic Mars rover with surface mobility', body:'mars'},
      {year:2025, name:'First crewed lunar return (post-Apollo)', body:'moon'},
      {year:2035, name:'First robotic mining survey of the Asteroid Belt', missionId:'belt_survey', body:'belt'},
      {year:2060, name:'First orbiter inserted around a Jovian moon', missionId:'jupiter_orbit', body:'jupiter'},
    ],
  },
  {
    id:'halcyon', name:'Halcyon Systems', flag:'⚡', kind:'Commercial Newcomer', color:'#f5a623',
    blurb:'A scrappy commercial upstart, late to the game but disruptive — drives down launch costs and pushes the reusability/expansion frontier.',
    firsts:[
      {year:2008, name:'First privately developed orbital launch vehicle', body:'earth', marketImpact:{payoutMult:0.9, months:24, note:'commercial entrants undercut launch prices'}},
      {year:2015, name:'First propulsive landing of an orbital booster', body:'earth', marketImpact:{payoutMult:0.8, months:36, note:'reusable boosters commoditise launch'}},
      {year:2020, name:'First commercial crew flight to orbit', body:'earth'},
      {year:2031, name:'First commercial lunar surface delivery', body:'moon'},
      {year:2045, name:'First commercial propellant depot in LEO', body:'earth'},
      {year:2053, name:'First commercial platinum-group claim in the Belt', missionId:'belt_mining', body:'belt'},
    ],
  },
];
// CE1 slice (a): rival AGENTS. Each rival's `firsts` become GOALS, not scripted dates.
// A rival accrues budget into capital and "buys" its next goal when capital clears the
// goal's cost; momentum (reactive to the race) speeds or slows that. Because
// cost = income·12·window and accrual = income·momentum, income cancels in timing —
// a goal fires after ~12·window/momentum months from its saving window opening, so
// MOMENTUM is the whole reactive lever (>1 pulls the date in, <1 slips it). A historical
// floor (MAX_PULL_IN) keeps the year plausible; income magnitude is reserved for the
// shared-resource levers in slice (b) (contract crowding draining capital).
const RIVAL_PROFILES = {
  vostochny:{income:1.0}, // fast-moving state agency
  meridian: {income:1.2}, // deep-budgeted legacy contractor
  halcyon:  {income:1.5}, // disruptive commercial newcomer (late but accelerating)
};
// P4 [QW] · Rival voice — short flavor communiqués attributed to each rival, keyed by its
// existing archetype (state agency / legacy contractor / commercial newcomer). STRINGS ONLY:
// no gameplay effect, no persisted state. A line is picked at random when a rival event fires
// (`taunt` when a rival claims a first from tickRivals(); `defiant` when you beat it to a goal).
const RIVAL_VOICE = {
  vostochny:{ // Vostochny Dynamics — state directorate, prestige-driven, dry propaganda
    taunt:[
      'The State salutes another first. History will note who came second.',
      'The directorate does not race. It arrives — on schedule, ahead of you.',
      'A first for the program, a lesson for the competition.',
      'Another milestone for the motherland. We trust you took notes.',
    ],
    defiant:[
      'A setback is a rounding error in a five-year plan.',
      'Enjoy the lead. The State is patient.',
      'You claimed one milestone. The directorate keeps a longer list.',
    ],
    distress:[ // P5: said when the rival suffers a disaster (crewed or uncrewed)
      'A regrettable anomaly. The commission will convene. The program continues.',
      'The State mourns, and the State perseveres. There will be no pause.',
      'An engineering variance, nothing the directorate cannot absorb.',
    ],
    humbled:[ // P5: said when the PLAYER successfully rescues the rival's crew
      'The directorate acknowledges your assistance. This will be noted in the record.',
      'Our crew is home. The State does not forget a debt — however unwelcome.',
      'A gesture. The competition remains. But — thank you.',
    ],
  },
  meridian:{ // Meridian Aerospace — legacy contractor, corporate, methodical
    taunt:[
      "Decades of engineering depth, delivered on budget. Nothing personal.",
      "Meridian doesn't gamble on firsts. We schedule them.",
      'Another line item closed. Our shareholders send their regards.',
      'This is what a mature program looks like. Study it.',
    ],
    defiant:[
      'One quarter’s miss. Meridian plans in decades.',
      'A minor variance. The program remains fully funded.',
      "You moved fast. We move deliberately — and we don't stop.",
    ],
    distress:[ // P5: said when the rival suffers a disaster (crewed or uncrewed)
      'A loss. Our review board will be thorough, as always. The contract holds.',
      'Setbacks are priced into a mature program. We proceed on schedule.',
      'The shareholders have been briefed. Meridian will recover, deliberately.',
    ],
    humbled:[ // P5: said when the PLAYER successfully rescues the rival's crew
      'Meridian records its gratitude, formally, for the assistance rendered.',
      'A competitor today, a colleague in a crisis. Our crew thanks you.',
      "We'll return the professional courtesy. Off the record: well flown.",
    ],
  },
  halcyon:{ // Halcyon Systems — scrappy commercial newcomer, brash, cheap and fast
    taunt:[
      'Late to the party, first out the door. Move fast, remember?',
      "We did it cheaper and we did it first. You're welcome, industry.",
      'Turns out the upstarts fly too. Keep up.',
      'Iterate, launch, repeat. The old guard never saw us coming.',
    ],
    defiant:[
      "Cute. We'll ship the next one before you finish the paperwork.",
      "One loss won't slow the burn rate. Back to the pad.",
      'You want a race? Halcyon lives for this.',
    ],
    distress:[ // P5: said when the rival suffers a disaster (crewed or uncrewed)
      "Okay, that one hurt. Root-cause it, patch it, fly again. That's the model.",
      'We move fast; sometimes we break things. Back to the pad, wiser.',
      'Rough day at Halcyon. The burn rate does not care. Neither do we.',
    ],
    humbled:[ // P5: said when the PLAYER successfully rescues the rival's crew
      "You saved our people. We won't forget that — even if we still beat you.",
      'No swagger today. Just thanks. Our crew is alive because of you.',
      "That's the real win, and it's yours. Halcyon owes you one.",
    ],
  },
};
// P4 [QW] · pick a random voice line for a rival event; returns null if none defined (safe no-op).
function rivalVoiceLine(r, kind){
  const v=RIVAL_VOICE[r.id]; if(!v||!v[kind]||!v[kind].length) return null;
  return v[kind][Math.floor(Math.random()*v[kind].length)];
}
// Spine step 6 (2026-11-16): rivals run on the WORLD clock — the calendar plus the furthest the frontier has
// ever led history (state.rivalLead, never decreases). Before this a rival could not claim a first before
// RIVAL_MAX_PULL_IN years ahead of its nominal year, so a player who opened the orbital age in 1944 raced no
// one. When the lead jumps, each rival is credited the savings it would have made over the skipped years
// (capped at RIVAL_CATCHUP_CAP of its pending goal's cost) so it arrives keeping pace rather than starting from
// zero — but still has to finish saving, so a jump never hands it a first on the spot (an uncapped credit
// cascaded: an instant claim completed a Program, which jumped the clock again, and so on). Four late
// rival firsts now name the player mission they contest (Jovian flyby, Belt survey, Jovian-moon orbiter,
// Belt mining claim), so the race runs past 1969.
function frontierLeadYears(){ const f=frontierEraIndex(), c=calendarEraIndex(); return f>c?Math.max(0,ERAS[f].from-state.year):0; }
function rivalYear(){ return state.year+(state.rivalLead||0); }
const RIVAL_CATCHUP_CAP=0.5;
const RIVAL_FIRST_RUNWAY=6;  // years a rival "saves" before its debut goal's nominal year
const RIVAL_MAX_PULL_IN=4;   // a goal can fire at most this many years before its nominal year
const RIVAL_MIN_WINDOW=2;    // floor on a goal's saving window (years) so cost stays sane
const RIVAL_MOM_MIN=0.5, RIVAL_MOM_MAX=1.8; // momentum bounds (slip ↔ pull-in)
const RIVAL_MOM_SENS=0.18;   // momentum sensitivity to how far ahead/behind the rival is
const RIVAL_MOM_DRIFT=0.15;  // monthly drift of momentum toward its standing-derived target
const RIVAL_MOM_RUBBER=0.8;  // rubber-band floor: a dominated rival never fully stalls
// CE1 slice (b) — player levers against the rival agents.
const RIVAL_CROWD_PER=0.06;  // each active passive contract slows EVERY rival's saving by this
const RIVAL_CROWD_CAP=0.35;  // ...up to this much (cornering the market starves rivals)
const RIVAL_DENY_MOM=0.30;   // momentum knocked off a rival when you beat it to its pending goal
const RIVAL_DENY_DRAIN=0.5;  // and its accumulated capital toward that goal is cut to this
const RIVAL_POACH_MOM_BUMP=0.08; // a successful poach feeds the rival's momentum (it got your talent)
const RIVAL_COUNTERPOACH_COST=2.5; // $M to counter-poach a rival's engineers
const RIVAL_COUNTERPOACH_MOM=0.25; // momentum knocked off the rival you counter-poach
const RIVAL_COUNTERPOACH_MORALE=4; // morale lift to your staff when you win a talent fight
const RIVAL_INTEL_COST=1.5; // $M, one-time per rival, unlocks the full remaining-firsts projected timeline (cheaper than the momentum-affecting counter-poach — pure information)
// Ambient economy events — fire on the monthly tick (rate-limited), adjust capital
// or apply a temporary market modifier. Gated by year/rep/flights so the early game
// stays quiet. money/dur are [min,max] ranges rolled at fire time.
const ECONOMY_EVENTS=[
  {id:'gov_grant', kind:'good', weight:3, minYear:1945, maxEra:3, label:'Government research grant', money:[1.5,4.0], blurb:'A national science directorate underwrites part of your program.'}, // P6 6.2: agency-underwriting flavor; retired once the Commercial era (idx 4) arrives.
  {id:'investor',  kind:'good', weight:2, minYear:1950, minRep:40, label:'Investor windfall', money:[2.0,5.0], blurb:'A backer buys into your rising reputation.'},
  {id:'patent',    kind:'good', weight:2, minYear:1955, reqFlights:5, label:'Patent licensing payout', money:[1.0,3.0], blurb:'Rivals quietly license your hard-won engineering.'},
  {id:'insurance', kind:'good', weight:1, minYear:1948, reqFlights:1, label:'Insurance settlement', money:[0.8,2.0], blurb:'A claim from an earlier loss finally pays out.'},
  {id:'budget_cut',kind:'bad',  weight:2, minYear:1950, label:'Budget shortfall', money:[-3.0,-1.0], blurb:'A program overrun eats into your reserves.'},
  {id:'liability', kind:'bad',  weight:2, minYear:1952, reqFlights:3, label:'Accident liability', money:[-2.5,-0.8], blurb:'A ground mishap brings a settlement.'},
  {id:'supply',    kind:'bad',  weight:2, minYear:1955, label:'Propellant price spike', money:[-2.0,-0.6], blurb:'Commodity markets move against you.'},
  {id:'boom',      kind:'good', weight:3, minYear:1957, label:'Launch market boom', dur:[5,9], payoutMult:1.15, blurb:'Demand for launch surges — contracts pay more.'},
  {id:'downturn',  kind:'bad',  weight:3, minYear:1957, label:'Launch market downturn', dur:[5,9], payoutMult:0.85, blurb:'A glut of capacity drives contract prices down.'},
  {id:'subsidy',   kind:'good', weight:2, minYear:1960, maxEra:4, label:'Operations subsidy', dur:[4,8], overheadAdd:-0.05, blurb:'A standing grant offsets your monthly overhead.'}, // P6 6.2: standing government subsidy; persists through Commercial (commercial-crew subsidies) then retires at Expansion (idx 5).
  {id:'austerity', kind:'bad',  weight:2, minYear:1960, label:'Austerity audit', dur:[4,8], overheadAdd:0.06, blurb:'Compliance overhead raises your monthly burn.'},
  // M2: fuel-market events (only once a LEO depot exists to trade through)
  {id:'fuel_shortage', kind:'bad',  weight:2, minYear:1965, reqDepot:true, label:'Propellant shortage', fuelShock:1.45, blurb:'A supply crunch spikes orbital propellant prices.'},
  {id:'fuel_glut',     kind:'good', weight:2, minYear:1965, reqDepot:true, label:'Propellant glut', fuelShock:0.7, blurb:'Oversupply drives propellant prices down — a buyer\'s market.'},
  {id:'fuel_buyer',    kind:'good', weight:2, minYear:1965, reqDepot:true, label:'Rival propellant buy order', buyer:true, blurb:'A rival needs fuel fast and is paying a premium at your depot.'},
  // 2.3: route interruption — only eligible while a logistics shipment is actually in cruise (reqLogi gate)
  {id:'logi_mishap',   kind:'bad',  weight:2, minYear:1965, reqLogi:true, label:'Resupply route interruption', logiMishap:true, blurb:'A cruise anomaly threatens to set a resupply shipment back.'},
  // ── P6 6.2: per-era event pools. minEra/maxEra are ERA INDEX bounds, inclusive (see ERAS ~:751).
  //   Effect kinds/magnitudes mirror the era-agnostic entries above (money windfalls sized to gov_grant/
  //   investor scale, hits to budget_cut/liability scale). No new persisted state; no SAVE_VERSION bump.
  // Cold War prestige band — eras 1–2 (Early Orbital 1957 → Crewed & Lunar, ~1974): space-race politics.
  {id:'cw_prestige',      kind:'good', weight:2, minEra:1, maxEra:2, label:'Prestige funding surge', money:[2.0,5.0], blurb:'A rival\'s headline sparks a prestige panic — emergency program funds are rushed through.'},
  {id:'cw_audit',         kind:'bad',  weight:2, minEra:1, maxEra:2, label:'Prestige program audit', money:[-2.5,-1.0], blurb:'A legislative prestige audit freezes discretionary funds pending review.'},
  // Commercial investor-mania band — eras 4–5 (Commercial 2000 → Expansion): speculative launch-stock capital.
  {id:'investor_mania',   kind:'good', weight:2, minEra:4, maxEra:5, minRep:60, label:'Investor mania', money:[2.5,5.5], blurb:'Retail money floods launch stocks — a secondary offering clears at a frothy valuation.'},
  {id:'market_correction',kind:'bad',  weight:2, minEra:4, maxEra:6, label:'Market correction', money:[-4.0,-1.5], blurb:'The launch-stock bubble corrects; a down round wipes value off your balance sheet.'},
  // Expansion / ISRU band — eras 5–7 (Expansion 2030 → Speculative): off-world resource economics.
  {id:'isru_windfall',    kind:'good', weight:2, minEra:5, maxEra:7, label:'ISRU surplus sale', money:[2.5,5.5], blurb:'In-situ propellant output exceeds your own needs — the surplus sells at a premium off-world.'},
  {id:'offworld_dispute', kind:'bad',  weight:2, minEra:5, maxEra:7, label:'Off-world claims dispute', money:[-3.5,-1.0], blurb:'A resource-rights dispute over your off-world claims ties up assets in arbitration.'},
];
const EVENT_CHANCE=0.14;   // monthly probability of a new event (when off cooldown)
const EVENT_MIN_GAP=5;     // months of quiet enforced after each event
// M2: LEO propellant market
const FUEL_BASE=0.4, FUEL_MIN=0.18, FUEL_MAX=0.95, FUEL_SPREAD=0.10;

// ── Passive-income contracts (repeatable, with cooldown + diminishing returns) ──
// Standing service / licensing / defense contracts that pay a fixed monthly income for
// a fixed term, then expire onto a cooldown before they can be re-signed. Each renewal
// of the same contract pays a little less (PASSIVE_DIMINISH^signings, floored), so they
// are a renewable-but-fading revenue stream rather than infinite money. Gated by flown
// mission / research / reputation.
const PASSIVE_DIMINISH=0.85;        // each renewal of a contract pays 85% of the previous
const PASSIVE_FLOOR=0.40;           // …but never below 40% of the contract's base income
const PASSIVE_COOLDOWN=12;          // default months a contract rests before it can re-sign
// Money & Budget balance pass (2026-07-24): a portfolio cap so passive income can't be stacked
// wholesale the moment enough contracts unlock — it grows with era (more infrastructure, more
// bandwidth to run parallel retainers) but stays a real constraint through the mid-game where most
// of the roster (9+ rep-gated contracts by station_shuttle era) would otherwise all fit at once.
const PASSIVE_MAX_ACTIVE_BASE=3, PASSIVE_MAX_ACTIVE_PER_ERA=1;
// Spine step 5a (2026-11-16): SERVICE contracts. The bot's money ledger showed standing contracts were the
// biggest income source of the 1940s-50s — a 3.6x return with no flights. Contracts with a `service` spec
// (satellite, tourism, defense) now pay per delivery: every `every` months they post a service flight (a
// procedural mission sized by the spec) that pays income x every; it stays open until the next is due.
// A missed one pays nothing and costs SERVICE_MISS_REP; SERVICE_MISS_LIMIT misses in a row and the client
// walks. Setup is SERVICE_SETUP_MULT of the old fee because the flights now cost money. Fees are cost-plus:
// the old margin (income x every) plus `allow`, a launch allowance sized to a typical vehicle for the job
// (first measured run without it: weather-satellite flights paid $5.4M against ~$5-7M rockets). Licensing and
// doctrine retainers have no `service` and stay passive (royalties, not launches).
const SERVICE_SETUP_MULT=0.5, SERVICE_MISS_REP=2, SERVICE_MISS_LIMIT=2;
// OV-C5.3: a broken promise has a price. The customer buys that launch elsewhere and bills you its fee, but never more than this
// share of your cash, so a young company is hurt and not killed. A customer who cancels stays away twice as long each time.
const SERVICE_MISS_CASH=0.25, SERVICE_AWAY_MAX=60;
// Spine step 5b: costs grow with the era. Hardware, launches, prebuilt stock, fixed overhead and the service
// launch allowance scale by ERA_COST_GROWTH per era index (x1.0 Pioneer .. x2.4 Speculative). Research is
// already priced by tier and salaries belong to step 8, so neither scales here. Because the era follows the
// frontier (step 1), a company that races ahead pays the later era's prices sooner.
const ERA_COST_GROWTH=0.2;
function eraCostMult(){ return 1+ERA_COST_GROWTH*eraIndex(currentEra()); }
function isServiceContract(d){ return !!(d&&d.service); }
function passiveSetupCost(d){ return d?round2(d.setup*(isServiceContract(d)?SERVICE_SETUP_MULT:1)):0; }
function passiveMaxActive(){ return PASSIVE_MAX_ACTIVE_BASE + PASSIVE_MAX_ACTIVE_PER_ERA*eraIndex(currentEra()); }
const PASSIVE_CONTRACT_DEFS=[
  {id:'svc_orbit', cat:'sat', service:{every:6, payload:2.0, allow:7, label:'servicing tug'},  name:'Satellite Servicing Fleet', income:2.6, term:30, setup:20.0,
    reqResearch:'onorbit_servicing', minRep:150, blurb:'Robotic tugs refuel, repair and relocate customer satellites on retainer — the fleet On-Orbit Servicing research put in reach.'},
  // satellite services — open up once you can reach orbit
  {id:'sat_weather', cat:'sat', client:'National Weather Service', service:{every:6, payload:0.3, allow:5, label:'weather satellite'},  name:'Weather Satellite Operations', income:0.9, term:36, setup:8.0,
    reqMission:'first_sat', minRep:40, blurb:'Feed meteorological data to shipping, agriculture and media clients under a commercial met-data contract.',
    eraVariants:[{maxEra:3, blurb:'Operate a meteorological satellite for the national weather service.'}]}, // P6 6.3: government weather service (eras 0-3) → commercial met-data (era 4+)
  {id:'sat_comms', cat:'sat', client:'National Telecom Authority', service:{every:6, payload:0.6, allow:5.5, label:'relay satellite'},  name:'Commercial Comms Relay', income:1.6, term:36, setup:16.0,
    reqMission:'first_sat', minRep:90, blurb:'Lease transponder capacity on a commercial communications relay.',
    eraVariants:[{maxEra:3, name:'Experimental Comms Relay', blurb:'Lease capacity on an experimental communications relay for the national telecom authority.'}]}, // P6 6.3: experimental/state relay (eras 0-3) → commercial transponder lease (era 4+)
  {id:'sat_imaging', cat:'sat', client:'National Mapping Office', service:{every:6, payload:1.0, allow:6, label:'imaging satellite'},  name:'Earth-Imaging Constellation', income:2.4, term:36, setup:24.0,
    reqMission:'first_sat', minRep:140, blurb:'Sell multispectral imagery to agriculture, insurance and mapping clients.',
    eraVariants:[{maxEra:3, name:'Cartographic Survey Satellite', blurb:'Return survey imagery to the national mapping and resource-survey office.'}]}, // P6 6.3: state cartographic survey (eras 0-3) → commercial imaging constellation (era 4+)
  /* OV-C5.3 C: network agreements. The same customer (`frameOf`), once you have kept your promises: five years, every four months, heavier, and `rep` for each delivery. The margin per month is the ordinary contract's: the reward is standing, not cash. */
  {id:'net_weather', cat:'sat', client:'National Weather Service', frameOf:'sat_weather', cooldown:6, service:{every:4, payload:0.6, allow:6, rep:6, label:'weather satellite'}, name:'Weather Network Agreement', income:0.9, term:60, setup:9.0,
    reqMission:'first_sat', blurb:'Keep a whole network of weather satellites working. They depend on every delivery.'},
  {id:'net_comms', cat:'sat', client:'National Telecom Authority', frameOf:'sat_comms', cooldown:6, service:{every:4, payload:1.2, allow:7, rep:6, label:'relay satellite'}, name:'Relay Network Agreement', income:1.6, term:60, setup:16.0,
    reqMission:'first_sat', blurb:'Carry a national relay network, one heavier satellite every four months.'},
  {id:'net_imaging', cat:'sat', client:'National Mapping Office', frameOf:'sat_imaging', cooldown:6, service:{every:4, payload:2.0, allow:7.5, rep:6, label:'imaging satellite'}, name:'Mapping Network Agreement', income:2.4, term:60, setup:24.0,
    reqMission:'first_sat', blurb:'Keep a full set of survey satellites over the whole country.'},
  // human spaceflight / tourism
  {id:'tour_suborbit', cat:'tour', service:{every:4, reqDv:2500, payload:0, crew:1, days:0.2, allow:1.5, label:'suborbital tourist flight'},  name:'Suborbital Tourism', income:0.7, term:30, setup:6.0,
    reqMission:'first_astro', minRep:70, blurb:'Fly paying passengers on suborbital arcs to the edge of space.'},
  {id:'tour_orbital', cat:'tour', service:{every:5, payload:0, crew:1, days:3, allow:7, label:'orbital tourist flight'},  name:'Orbital Tourism', income:1.8, term:30, setup:18.0,
    reqMission:'crew_orbit', minRep:120, blurb:'Private astronauts buy seats for a few days in orbit.'},
  {id:'tour_lunar', cat:'tour', service:{every:9, like:'luna_flyby', allow:20, label:'lunar tourist flight'},  name:'Lunar Flyby Tourism', income:4.5, term:36, setup:48.0,
    reqMission:'luna_flyby', minRep:240, blurb:'The ultimate ticket: a free-return loop around the Moon.'},
  // technology licensing — needs the technology, not just a flight
  {id:'lic_recovery', cat:'lic', name:'Booster-Recovery Licensing', income:2.0, term:36, setup:20.0,
    reqResearch:'propulsive_landing', minRep:120, blurb:'License your propulsive-landing IP to other launch providers.'},
  {id:'lic_ntr', cat:'lic', name:'Nuclear-Thermal Patent Licensing', income:3.5, term:36, setup:36.0,
    reqResearch:'nuclear_thermal', minRep:200, blurb:'Space agencies and defense pay to use your NTR designs.'},
  {id:'lic_isru', cat:'lic', name:'Sabatier ISRU Licensing', income:2.8, term:36, setup:28.0,
    reqResearch:'mars_isru', minRep:220, blurb:'License in-situ propellant production to the wider industry.'},
  // P8: Rapid Refurbishment synergy unlock (rapid_inspection + qa_program)
  {id:'lic_refurb', cat:'lic', name:'Fleet Refurbishment Licensing', income:2.4, term:36, setup:24.0,
    reqSynergy:'rapid_refurb', minRep:150, blurb:'License your rapid-turnaround inspection and refurbishment process to other operators running reusable fleets.'},
  // P9: one doctrine-exclusive standing contract per doctrine — only signable while that doctrine
  // is declared (reqDoctrine). An already-signed one keeps running if you later switch doctrine
  // (same as any other req-gated contract whose gate later stops holding) — just not renewable.
  {id:'doct_reuse', cat:'doct', name:'Turnaround Advisory Retainer', income:1.8, term:30, setup:12.0,
    reqDoctrine:'reuse', minRep:60, blurb:'Other operators pay a standing retainer for your rapid-refly turnaround expertise.'},
  {id:'doct_heavy', cat:'doct', name:'Heavy-Cargo Charter', income:2.2, term:30, setup:16.0,
    reqDoctrine:'heavy', minRep:60, blurb:'A standing charter for oversized payloads only your throw-weight can lift.'},
  {id:'doct_commercial', cat:'doct', name:'Manifest Brokerage', income:2.0, term:30, setup:14.0,
    reqDoctrine:'commercial', minRep:60, blurb:'Broker spare manifest capacity to other payload customers on a standing commission.'},
  {id:'doct_statecraft', cat:'doct', name:'National Prestige Program', income:1.6, term:30, setup:12.0, support:2,
    reqDoctrine:'statecraft', minRep:60, blurb:'A standing state retainer to keep the flag-planting program visible.'},
  {id:'doct_science', cat:'doct', name:'Research Consortium Grant', income:1.6, term:30, setup:12.0,
    reqDoctrine:'science', minRep:60, blurb:'A standing multi-university grant funding your ongoing science manifest.'},
  // military & defense — pay more, shorter terms (more churn), and lift public support
  {id:'mil_launch', cat:'mil', service:{every:6, payload:1.5, allow:6.5, label:'defense payload'},  name:'Defense Launch Services', income:2.2, term:24, setup:20.0, cooldown:10, support:3,
    reqMission:'first_sat', minRep:90, blurb:'Assured-access launch for military payloads on a standing contract.',
    eraVariants:[{maxEra:3, name:'Strategic Launch Mandate', blurb:'Guarantee the government assured access to space for military payloads by direct mandate — no interruption tolerated for national security.'}]}, // P6 6.3: Cold War strategic mandate (eras 0-3) → standing commercial defense contract (era 4+)
  {id:'mil_recon', cat:'mil', service:{every:6, payload:1.2, allow:6, label:'reconnaissance satellite'},  name:'Reconnaissance Satellite Program', income:3.2, term:24, setup:32.0, cooldown:10, support:4,
    reqMission:'first_sat', minRep:160, blurb:'Build and operate classified imaging satellites for the defense ministry.',
    eraVariants:[{minEra:4, name:'Commercial Reconnaissance Partnership', blurb:'License classified-grade imaging capacity to the intelligence community under a commercial remote-sensing partnership.'}]}, // P6 6.3: classic state recon program (eras 0-3) → commercial-partnership imagery (era 4+)
  {id:'mil_warning', cat:'mil', service:{every:8, payload:2.5, allow:9, label:'early-warning satellite'},  name:'Missile-Warning Constellation', income:4.0, term:30, setup:44.0, cooldown:12, support:5,
    reqMission:'crew_orbit', minRep:220, blurb:'Early-warning infrared sentinels in high orbit — a national-security backbone.',
    eraVariants:[{maxEra:3, name:'Strategic Early-Warning Network', blurb:'Field infrared missile-warning sentinels in high orbit for the national defense command — the backbone of nuclear deterrence.'}]}, // P6 6.3: Cold War deterrence network (eras 0-3) → national-security backbone (era 4+)
];
const PASSIVE_CATS={sat:'Satellite Services', tour:'Human Spaceflight', lic:'Technology Licensing', mil:'Military & Defense', doct:'Doctrine'};
// P6 6.3: resolve a passive contract's era-appropriate name/blurb. eraVariants entries are checked in
// order (first bound match wins); a variant may override just name, just blurb, or both — anything it
// doesn't set falls through to the base def. No eraVariants / no match → base def, unchanged.
function passiveContractDisplay(d){
  if(d.eraVariants){
    const era=eraIndex(currentEra());
    for(const v of d.eraVariants){
      if(v.minEra!=null && era<v.minEra) continue;
      if(v.maxEra!=null && era>v.maxEra) continue;
      return {name:v.name||d.name, blurb:v.blurb||d.blurb};
    }
  }
  return {name:d.name, blurb:d.blurb};
}

// #8 Program politics (first slice): public support drives government funding.
// Support is a 0–100 mood dial; missions move it, the rivalry erodes it (national
// prestige), and it mean-reverts toward neutral. High support unlocks real monthly
// government grants — so a launch's value is reputational + political, not just cash.
const SUPPORT_BASE=50, SUPPORT_MIN=0, SUPPORT_MAX=100;
const SUPPORT_REVERT=0.04;        // monthly pull back toward neutral (slow — events lead)
const GOV_FUNDING_BASE=1.0;       // $M/mo at 100% support, era 0; grows +15%/era. Earned above neutral support only (see govMonthlyFunding).
const SUPPORT_TIERS=[             // ordered high→low; first match wins
  {min:85, label:'Galvanized',  color:'var(--ok)'},
  {min:65, label:'Supportive',  color:'var(--ok)'},
  {min:45, label:'Neutral',     color:'var(--readout)'},
  {min:25, label:'Skeptical',   color:'var(--warn)'},
  {min:0,  label:'Hostile',     color:'var(--bad)'},
];
const SUPPORT_DELTA={             // outcome-driven support swings
  routineSuccess:0.5, partial:1.0, abort:-3, lossUncrewed:-2,
  lossCrewed:-12, strand:-14, rivalFirst:-2.5, rivalFirstDone:-0.5,
};
// #53: one label per addSupport() call site (sim.js), keyed the same as SUPPORT_DELTA where that
// table already supplies the key. Grouped by the story each swing tells, not by code location --
// e.g. every mission-outcome flavor stays distinct rather than collapsing to one "mission" bucket,
// since "a crewed loss" and "a routine success" are very different answers to "why did support move".
const SUPPORT_REASON_LABELS={
  reviewObjective:'Annual objective met', reviewObjectiveMissed:'Annual objective missed',
  hearingFunded:'Budget hearing — funded', hearingDefended:'Budget hearing — defended the record',
  hearingBlamed:'Budget hearing — blamed for setbacks', mandateMissed:'National mandate missed',
  mandateWon:'National mandate achieved', contractSigned:'Contract signed', scoopBonus:'News scoop',
  rivalFirst:'A rival claimed a first', rivalFirstDone:'Matched a rival\u2019s first',
  rivalRescue:'Rescued a stranded rival crew', rivalDecline:'Declined to rescue a rival crew',
  routineSuccess:'Routine mission success', partial:'Mission partially salvaged',
  lossCrewed:'Crewed mission lost', abort:'Mission aborted', strand:'Crew stranded',
  lossUncrewed:'Uncrewed mission lost', reorganizationLoss:'Bankruptcy reorganization',
  crisisMitigated:'Crisis mitigated', crisisEndured:'Crisis endured', other:'Other',
};
// P6 6.4: era-sensitive public mood. Pioneer through Station & Shuttle (eras 0-3) — the space race is
// still front-page news — keep every SUPPORT_DELTA value exactly as tuned (mult 1, byte-identical).
// From Commercial era on, spaceflight is progressively more routine and a single mission's outcome
// swings public opinion less; same idiom as the sat_*/mil_* era reskins and gov_grant/subsidy retirement
// elsewhere in P6 (old-era behavior is the untouched reference, later eras are the ones that change).
const SUPPORT_ERA_MULT=[1,1,1,1, 0.85,0.7,0.55,0.45]; // indexed by era (Pioneer..Speculative)
function supportEraMult(){ return SUPPORT_ERA_MULT[eraIndex(currentEra())] ?? 1; }
function supportDelta(key){ return (SUPPORT_DELTA[key]||0)*supportEraMult(); }

/* minThrottle: the lowest thrust it can hold, as a part of full; deepThrottle: the same once Deep Throttling is known. With neither it only runs at full, as nearly all engines did until the 1970s.
   The J-2 changed its thrust by about a fifth through its mixture; an RL10 was run down to a tenth on the test stand; the methane engine follows Raptor. */
/* swing: how many degrees an engine can lean to steer. No swing: a fixed nozzle, which cannot steer at all, like the plain solid motors.
   Looked up: the Agena's 2.5 and the F-1's 6. The V-2 kept its engine still and turned graphite vanes in the jet (vanes), so its 5 is the lean of the push, an estimate. The rest are estimates too. */
const ENGINES = {
  /* OV-F2: every engine here is a real one, with its own figures: thrust in kN and specific impulse in s, at sea level and in vacuum, weight in tonnes. Sources: the makers' sheets as collected by Purdue University, Encyclopedia Astronautica and Wikipedia; engines of the same type are named by the version that flew most. Estimated, because no figure was found: the sea-level figures of engines that only ever lit in space, and the specific impulse of the Corporal. `mass` is the engine alone, but for the pressure-fed Corporal, which also counts its gas bottles. chambers: how many nozzles one engine has. wide: a nozzle made for vacuum. Costs are the game's own. */
  a4:          {id:'a4',          name:'V-2 (A-4) Powerplant',            fuel:'alcolox', prop:'Alcohol/LOX', ispSL:203, ispVac:239, thrustSL:249, thrustVac:294, mass:0.93, cost:0.30, rel:0.96, swing:5, vanes:true, base:true},
  corporal:    {id:'corporal',    name:'JPL Corporal E',                  fuel:'aniline', prop:'RFNA/Aniline', ispSL:190, ispVac:222, thrustSL:89, thrustVac:104, mass:0.24, cost:0.16, rel:0.975, swing:4, vanes:true},
  redstone_a7: {id:'redstone_a7', name:'Rocketdyne A-7 (Redstone)',       fuel:'alcolox', prop:'Alcohol/LOX', ispSL:235, ispVac:265, thrustSL:367, thrustVac:414, mass:0.66, cost:0.45, rel:0.965, swing:5, vanes:true},
  gamma2:      {id:'gamma2',      name:'Bristol Siddeley Gamma 2',        fuel:'htp', prop:'RP-1/HTP', ispSL:251, ispVac:265, thrustSL:64.6, thrustVac:68.2, mass:0.173, cost:0.28, rel:0.985, swing:7, chambers:2},
  gamma8:      {id:'gamma8',      name:'Bristol Siddeley Gamma 8',        fuel:'htp', prop:'RP-1/HTP', ispSL:243, ispVac:265, thrustSL:235, thrustVac:256, mass:0.342, cost:0.50, rel:0.985, swing:7, chambers:8},
  kerolox_mk1: {id:'kerolox_mk1', name:'Rocketdyne S-3D',  fuel:'kerolox', prop:'RP-1/LOX',    ispSL:247, ispVac:282, thrustSL:600, thrustVac:685, mass:0.725, cost:0.85, rel:0.96, swing:7},
  // BC4 sidegrade: the Atlas booster engine, stronger and dearer than the S-3D
  kerolox_le:  {id:'kerolox_le',  name:'Rocketdyne LR89-NA-5',  fuel:'kerolox', prop:'RP-1/LOX',    ispSL:256, ispVac:290, thrustSL:726, thrustVac:822, mass:0.72, cost:1.10, rel:0.95, swing:5},
  vernier_v:   {id:'vernier_v',   name:'Bell XLR81-BA-7 (Agena B)',      fuel:'acid', prop:'UDMH/IRFNA',ispSL:120, ispVac:293, thrustSL:29,  thrustVac:71.2,  mass:0.134, cost:0.45, rel:0.97, swing:2.5, wide:true},
  kerolox_mk2: {id:'kerolox_mk2', name:'Rocketdyne LR105-NA-5 (Atlas sustainer)',fuel:'kerolox', prop:'RP-1/LOX',    ispSL:220, ispVac:316, thrustSL:269, thrustVac:386, mass:0.46, cost:0.75, rel:0.95, swing:3, wide:true},
  rd107:       {id:'rd107',       name:'Glushko RD-107',                  fuel:'kerolox', prop:'RP-1/LOX', ispSL:256, ispVac:313, thrustSL:810, thrustVac:1000, mass:1.19, cost:1.40, rel:0.965, swing:4, chambers:4},
  rd0110:      {id:'rd0110',      name:'Kosberg RD-0110',                 fuel:'kerolox', prop:'RP-1/LOX', ispSL:137, ispVac:326, thrustSL:125, thrustVac:298, mass:0.408, cost:0.90, rel:0.965, swing:4, chambers:4, wide:true},
  rd119:       {id:'rd119',       name:'Glushko RD-119',                  fuel:'udmhlox', prop:'UDMH/LOX', ispSL:220, ispVac:352, thrustSL:65.6, thrustVac:106, mass:0.1685, cost:1.10, rel:0.955, swing:3, wide:true},
  kerolox_mk3: {id:'kerolox_mk3', name:'Rocketdyne H-1',    fuel:'kerolox', prop:'RP-1/LOX',    ispSL:263, ispVac:289, thrustSL:912,thrustVac:1002, mass:0.91, cost:1.20, rel:0.965, swing:8},
  hyper_storable:{id:'hyper_storable',name:'Aerojet AJ10-137 (Apollo SPS)',fuel:'aerozine', prop:'Aerozine/N₂O₄',ispSL:130,ispVac:314, thrustSL:38,  thrustVac:91.2,  mass:0.295, cost:0.70, rel:0.975, swing:6, wide:true},
  lr87:        {id:'lr87',        name:'Aerojet LR87-AJ-5 (Titan II)',    fuel:'aerozine', prop:'Aerozine/N₂O₄', ispSL:258, ispVac:297, thrustSL:1900, thrustVac:2187, mass:1.48, cost:2.40, rel:0.965, swing:4, chambers:2},
  lr91:        {id:'lr91',        name:'Aerojet LR91-AJ-5 (Titan II)',    fuel:'aerozine', prop:'Aerozine/N₂O₄', ispSL:160, ispVac:315, thrustSL:226, thrustVac:445, mass:0.50, cost:1.00, rel:0.965, swing:3, wide:true},
  rd253:       {id:'rd253',       name:'Glushko RD-253 (Proton)',         fuel:'udmhnto', prop:'UDMH/N₂O₄', ispSL:285, ispVac:316, thrustSL:1470, thrustVac:1630, mass:1.08, cost:2.10, rel:0.955, swing:7.5},
  hydrolox_up: {id:'hydrolox_up', name:'Rocketdyne J-2', fuel:'hydrolox', prop:'LH₂/LOX',     ispSL:200, ispVac:421, thrustSL:486, thrustVac:1033,  mass:1.79, cost:1.90, rel:0.95, swing:7, minThrottle:.8},
  f1_class:    {id:'f1_class',    name:'Rocketdyne F-1',  fuel:'kerolox', prop:'RP-1/LOX',    ispSL:263, ispVac:304, thrustSL:6770,thrustVac:7770, mass:8.40, cost:5.50, rel:0.93, swing:6},
  nk33:        {id:'nk33',        name:'Kuznetsov NK-33',                 fuel:'kerolox', prop:'RP-1/LOX', ispSL:297, ispVac:331, thrustSL:1510, thrustVac:1680, mass:1.24, cost:2.20, rel:0.945, swing:4, minThrottle:.5},
  // BC4 sidegrade: small high-Isp cryo upper — far higher Isp but little thrust; light
  hydrolox_rl10:{id:'hydrolox_rl10',name:'Pratt & Whitney RL10A-3-3A', fuel:'hydrolox', prop:'LH₂/LOX', ispSL:110, ispVac:444, thrustSL:18, thrustVac:73.4, mass:0.141, cost:1.20, rel:0.965, swing:4, deepThrottle:.1},
  rl10b2:      {id:'rl10b2',      name:'Pratt & Whitney RL10B-2',         fuel:'hydrolox', prop:'LH₂/LOX', ispSL:60, ispVac:465, thrustSL:14, thrustVac:110, mass:0.30, cost:1.80, rel:0.965, swing:4, deepThrottle:.1, wide:true},
  rs25:        {id:'rs25',        name:'Rocketdyne RS-25 (SSME)',         fuel:'hydrolox', prop:'LH₂/LOX', ispSL:366, ispVac:452, thrustSL:1860, thrustVac:2279, mass:3.18, cost:6.50, rel:0.975, swing:10.5, minThrottle:.65, wide:true},
  rs68:        {id:'rs68',        name:'Rocketdyne RS-68',                fuel:'hydrolox', prop:'LH₂/LOX', ispSL:360, ispVac:410, thrustSL:2950, thrustVac:3370, mass:6.60, cost:4.00, rel:0.965, swing:10, minThrottle:.57},
  rd180:       {id:'rd180',       name:'Energomash RD-180',               fuel:'kerolox', prop:'RP-1/LOX', ispSL:311, ispVac:338, thrustSL:3830, thrustVac:4150, mass:5.48, cost:4.80, rel:0.975, swing:8, minThrottle:.47, chambers:2},
  merlin1d:    {id:'merlin1d',    name:'SpaceX Merlin 1D',                fuel:'kerolox', prop:'RP-1/LOX', ispSL:282, ispVac:311, thrustSL:845, thrustVac:932, mass:0.47, cost:0.75, rel:0.97, swing:5, minThrottle:.4},
  // Propulsion expansion: methane (full-flow, reusable) — high Isp AND high thrust, usable on launch stages
  methalox:    {id:'methalox',    name:'SpaceX Raptor 2', fuel:'methalox', prop:'CH₄/LOX', ispSL:327, ispVac:347, thrustSL:2256, thrustVac:2394, mass:1.63, cost:1.90, rel:0.95, swing:15, minThrottle:.4},
  // BC4 sidegrade: vacuum-optimized methalox upper
  methalox_vac:{id:'methalox_vac',name:'SpaceX Raptor Vacuum', fuel:'methalox', prop:'CH₄/LOX', ispSL:170, ispVac:380, thrustSL:1130, thrustVac:2530, mass:1.90, cost:2.30, rel:0.95, swing:4, minThrottle:.4, wide:true},
  // Solid motors: high thrust, low Isp (little altitude compensation → SL≈Vac), cheap, very reliable to
  // ignite but no throttle and no shutdown once lit (solid:true). Usable as launch stages + strap-on boosters.
  solid_castor:{id:'solid_castor',name:'Castor Solid Motor', fuel:'solid', prop:'Solid (PBAN)', ispSL:235, ispVac:265, thrustSL:430, thrustVac:480, mass:1.10, cost:0.50, rel:0.975, solid:true, noThrottle:true},
  solid_scout: {id:'solid_scout', name:'Scout-class Solid Stage', fuel:'solid', prop:'Solid (CTPB)', ispSL:250, ispVac:278, thrustSL:100, thrustVac:120, mass:0.50, cost:0.55, rel:0.975, solid:true, noThrottle:true},
  solid_srb:   {id:'solid_srb',   name:'Segmented Solid Booster', fuel:'solid', prop:'Solid (APCP)', ispSL:242, ispVac:268, thrustSL:13000, thrustVac:14000, mass:11.0, cost:6.50, rel:0.965, swing:8, solid:true, noThrottle:true},
  // M7 outer-system nuclear engines + solar-electric — in-space (transfer stage) only, blocked from launch-vehicle stages
  ntr_nerva:   {id:'ntr_nerva',   name:'NERVA (NRX) NTR', fuel:'hydrogen', prop:'LH₂ (nuclear-thermal)', ispSL:0, ispVac:825, thrustSL:0, thrustVac:330, mass:6.80, cost:7.00, rel:0.95, transferOnly:true},
  nep_snap:    {id:'nep_snap',    name:'SNAP-derived NEP', fuel:'xenon', prop:'Xe (nuclear-electric)', ispSL:0, ispVac:3000, thrustSL:0, thrustVac:5, mass:5.50, cost:9.00, rel:0.97, transferOnly:true, lowThrust:true, selfPowered:true},
  hall_thruster:{id:'hall_thruster',name:'Hall-Effect Thruster', fuel:'xenon', prop:'Xe (solar-electric)', ispSL:0, ispVac:1800, thrustSL:0, thrustVac:3, mass:1.20, cost:3.50, rel:0.98, transferOnly:true, lowThrust:true, solarElectric:true, powerDraw:15},
  ion_xenon:   {id:'ion_xenon',   name:'Gridded Ion Thruster', fuel:'xenon', prop:'Xe (solar-electric)', ispSL:0, ispVac:3600, thrustSL:0, thrustVac:0.5, mass:0.80, cost:4.00, rel:0.98, transferOnly:true, lowThrust:true, solarElectric:true, powerDraw:25},
  fusion_torch:{id:'fusion_torch', name:'Daedalus-inspired Fusion Drive', fuel:'dhe3', prop:'D–He₃ plasma', ispSL:0, ispVac:6000, thrustSL:0, thrustVac:60, mass:9.0, cost:25.0, rel:0.92, transferOnly:true, truth:'speculative', sources:['daedalus_study'], modeledSpec:true},
};

const MISSIONS = [
  {id:'first_flight', name:'First Flight',          reqDv:1000, payload:0.05, crew:0, days:0, payout:1.6,  rep:5,  minRep:0,  blurb:'Get an uncrewed vehicle off the pad and prove the company can fly. Without fitted recovery hardware, the launch vehicle is expended rather than returned intact.<span class="hist"><span class="context-label">CONTEXT</span>↳ Goddard\'s first liquid-fuel rocket rose just 12 m over a Massachusetts field in 1926.</span>'},
  {id:'sounding',     name:'Sounding Rocket',       reqDv:1700, payload:0.10, crew:0, days:0, payout:2.3,  rep:9,  minRep:4,  blurb:'Loft instruments into the upper atmosphere, roughly 80 km.<span class="hist"><span class="context-label">CONTEXT</span>↳ The WAC Corporal and Aerobee first carried science into the upper atmosphere in the late 1940s.</span>'},
  {id:'reach_space',  name:'Reach Space',           reqDv:1900, payload:0.10, crew:0, days:0, payout:3.3,  rep:15, minRep:10, blurb:'Cross the Kármán line, 100 km up.<span class="hist"><span class="context-label">CONTEXT</span>↳ A V-2 fired straight up in 1944 became the first craft to cross 100 km into space.</span>'},
  {id:'high_alt',     name:'High-Altitude Science', reqDv:4200, payload:0.25, crew:0, days:0, payout:5.0,  rep:22, minRep:16, blurb:'Carry a heavier package higher than the A-4 can reach — kerosene or staging required.<span class="hist"><span class="context-label">CONTEXT</span>↳ The two-stage Bumper-WAC hit 393 km in 1949 — altitudes a single stage couldn\'t touch.</span>'},
  {id:'reentry_test', name:'Reentry Test Vehicle',  goal:'far', reqDv:6000, payload:0.10, crew:0, days:0, payout:8.5,  rep:38, minRep:26, blurb:'Loft a scaled nose cone on a high-energy ballistic arc far downrange — a staging and booster-clustering trial just short of orbital speed.<span class="hist"><span class="context-label">CONTEXT</span>↳ Jupiter-C, 1956: a Redstone with clustered solid upper stages flew 1,094 km high and 5,300 km downrange — it would have orbited but for an inert final stage, a year before Sputnik.</span>'},
  {id:'first_sat',    name:'First Satellite',       reqDv:9400, payload:0.05, crew:0, days:0, payout:16.5, rep:60, minRep:38, blurb:'Reach orbital velocity (~9,400 m/s incl. losses). The Pioneer-era summit.<span class="hist"><span class="context-label">CONTEXT</span>↳ Sputnik 1, October 1957: an 84 kg sphere whose radio beep opened the Space Age.</span>'},
  {id:'first_astro',  name:'First Astronaut',       reqDv:2500, payload:0.0, crew:1, days:0.2, payout:16.0, rep:50,  minRep:80,  reqResearch:'crew_capsule', blurb:'Put a person on a suborbital arc and bring them home alive. Man-rating begins here.<span class="hist"><span class="context-label">CONTEXT</span>↳ Alan Shepard\'s 15-minute suborbital hop aboard Freedom 7, May 1961.</span>'},
  {id:'crew_orbit',   name:'Crewed Orbit',          reqDv:9400, payload:0.0, crew:1, days:1,   inclination:65, payout:31.5, rep:70,  minRep:105, reqResearch:'crew_capsule', blurb:'One astronaut, a day in orbit, a safe reentry. The defining flight of the era.<span class="hist"><span class="context-label">CONTEXT</span>↳ Yuri Gagarin circled the Earth once aboard Vostok 1 on 12 April 1961, in a 65° orbit — easy from Baikonur\'s high-latitude, over-land range, but steeper than the Cape\'s ~57° direct-azimuth ceiling, so it costs a small dogleg here.</span>'},
  {id:'multi_day',    name:'Multi-Day Mission',     reqDv:9400, payload:0.0, crew:2, days:7,   payout:34.0, rep:65,  minRep:145, reqResearch:'crew_capsule', blurb:'Two crew, a week in orbit. Consumable mass starts to matter.<span class="hist"><span class="context-label">CONTEXT</span>↳ Project Gemini stretched two-crew flights from days to two weeks through 1965.</span>'},
  {id:'endurance',    name:'Endurance Flight',      reqDv:9400, payload:0.0, crew:3, days:120, payout:67.5, rep:140, minRep:195, reqResearch:'crew_capsule', blurb:'Three crew, four months. Open-loop life support gets heavy — recovery tech pays for itself.<span class="hist"><span class="context-label">CONTEXT</span>↳ Skylab\'s last crew logged 84 days in 1973–74; Salyut soon pushed past 120 by recycling air and water.</span>'},
  {id:'luna_flyby',   name:'Lunar Flyby',           crew:1, days:6, payout:50.0, rep:110, minRep:210, reqResearch:'deep_space',
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Lunar Injection', dv:3120, by:'transfer'}],
    blurb:'Loop a crew around the far side on a free-return trajectory and home again.<span class="hist"><span class="context-label">CONTEXT</span>↳ Apollo 8 carried the first humans around the Moon at Christmas 1968.</span>'},
  {id:'luna_orbit',   name:'Lunar Orbit',           crew:1, days:8, payout:72.0, rep:150, minRep:300, reqResearch:'deep_space',
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Lunar Injection', dv:3120, by:'transfer'},{name:'Lunar Orbit Insertion', dv:900, by:'transfer'},{name:'Trans-Earth Injection', dv:900, by:'transfer'}],
    blurb:'Capture into lunar orbit, hold, then burn home. Your transfer stage must do all three deep-space burns on one tank.<span class="hist"><span class="context-label">CONTEXT</span>↳ Apollo 10 rehearsed the full profile bar the landing in May 1969.</span>'},
  {id:'luna_landing', name:'Lunar Landing',         crew:2, days:10, payout:95.0, rep:260, minRep:420, reqResearch:null, archFork:'luna_landing', // CE3(c): gated by the committed lunar architecture (LOR/Direct/EOR), not a single tech
    modules:['lv','transfer','lander','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},
             {name:'Trans-Lunar Injection', dv:3120, by:'transfer'},
             {name:'Lunar Orbit Insertion', dv:900, by:'transfer'},
             {name:'Powered Descent', dv:1730, by:'descent', dropAfter:['descent'], alone:true},
             {name:'Ascent to Lunar Orbit', dv:1730, by:'ascent', dropAfter:['ascent'], alone:true},
             {name:'Trans-Earth Injection', dv:900, by:'transfer'}],
    blurb:'Two crew descend to the surface and lift off again to rejoin the transfer stage for the trip home. The descent stage stays on the Moon; the ascent stage is left in lunar orbit.<span class="hist"><span class="context-label">CONTEXT</span>↳ Apollo 11, July 1969: the LM\'s descent stage became the launch pad for its own ascent stage.</span>'},
  {id:'mars_flyby',   name:'Mars Flyby',            crew:2, days:730, payout:220.0, rep:200, minRep:480, reqResearch:'mars_traj', window:true,
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Mars Injection', dv:4350, by:'transfer'}],
    blurb:'A free-return swing past Mars and back: two years aloft. Closed-loop life support stops being optional.<span class="hist"><span class="context-label">CONTEXT</span>↳ The 1960s-era Mars flyby studies that became the basis for crewed deep-space mission planning.</span>'},
  {id:'mars_orbit',   name:'Mars Orbit',            crew:3, days:950, payout:340.0, rep:280, minRep:560, reqResearch:'mars_traj', window:true,
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Mars Injection', dv:3600, by:'transfer'},{name:'Mars Orbit Insertion', dv:1400, by:'transfer'},{name:'Trans-Earth Injection', dv:1400, by:'transfer'}],
    blurb:'Capture into Mars orbit, wait out the return window, then burn home — over two and a half years away from Earth on one tank.<span class="hist"><span class="context-label">CONTEXT</span>↳ Mars mission architectures from the 1980s onward converge on long-stay, opposition-class profiles like this one.</span>'},
  // I1: the Ares Program's missing capstone — precision_edl already existed as a research node
  // ("Curiosity and Perseverance landed with guided entry and skycrane precision") with nothing to
  // unlock. Ascent (4100 dv) deliberately dwarfs the Moon's (1730): Mars's thin atmosphere still
  // cushions descent (reused at 1000, same as mars_orbit's implied surface leg) but gives no lift
  // on the way back up, unlike the Moon's symmetric descent/ascent. window:true like every other
  // Mars mission — it launches on the same 26-month synodic cadence.
  {id:'mars_landing', name:'Mars Landing',          crew:2, days:950, payout:400.0, rep:460, minRep:820, reqResearch:'precision_edl', window:true,
    modules:['lv','transfer','lander','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},
             {name:'Trans-Mars Injection', dv:3600, by:'transfer'},
             {name:'Mars Orbit Insertion', dv:1400, by:'transfer'},
             {name:'Powered Descent', dv:1000, by:'descent', dropAfter:['descent'], alone:true},
             {name:'Ascent to Mars Orbit', dv:4100, by:'ascent', dropAfter:['ascent'], alone:true},
             {name:'Trans-Earth Injection', dv:1400, by:'transfer'}],
    blurb:'Two crew descend to the surface and lift off again to rejoin the transfer stage for the trip home — Mars\'s thin atmosphere cushions the way down, but there\'s no help getting back up. The ascent stage alone is a harder burn than the entire trip to Earth orbit.<span class="hist"><span class="context-label">CONTEXT</span>↳ Every serious Mars architecture since the 1990s (Mars Direct, NASA\'s Design Reference Architecture) treats the ascent vehicle as the single hardest problem in the mission.</span>'},
  {id:'belt_survey',  name:'Belt Survey',           crew:0, days:580, window:true, payout:280.0, rep:220, minRep:620, reqResearch:'nuclear_thermal',
    modules:['lv','transfer'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Belt Injection', dv:5300, by:'transfer'},{name:'Ceres Orbit Insertion', dv:4600, by:'transfer'}],
    blurb:'A robotic prospector to the Asteroid Belt — well over a year of cruise on a single nuclear tank, then a long braking burn at Ceres, which is too small to help with the stopping. No return.<span class="hist"><span class="context-label">CONTEXT</span>↳ Dawn used ion propulsion to orbit both Vesta and Ceres, proving low-thrust transfer to the Belt.</span>'},
  {id:'belt_mining',  name:'Belt Mining Claim',     crew:2, days:1100, window:true, payout:320.0, rep:300, minRep:760, reqResearch:'nuclear_thermal',
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Belt Injection', dv:6000, by:'transfer'},{name:'Ceres Orbit Insertion', dv:5300, by:'transfer'},{name:'Trans-Earth Injection', dv:5400, by:'transfer'}],
    pgm:true,
    blurb:'Two crew stake the first platinum-group mining claim in the Belt and bring a sample home. First success opens a standing royalty stream. The return burn is brutal — Belt Volatiles ISRU all but requires it.<span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ A single metallic asteroid may hold more platinum-group metal than has ever been mined on Earth.</span>'},
  {id:'jupiter_flyby',name:'Jupiter Flyby',         crew:2, days:1640, window:true, payout:480.0, rep:360, minRep:900, reqResearch:'rad_shielding',
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Jupiter Injection', dv:6700, by:'transfer'}],
    blurb:'A crewed free-return swing through the Jovian system — about four and a half years aloft through the harshest radiation in the Solar System. Shielding is mandatory.<span class="hist"><span class="context-label">CONTEXT</span>↳ Pioneer 10 was the first craft to cross the Belt and reach Jupiter, in 1973.</span>'},
  {id:'jupiter_orbit',name:'Jupiter Orbital Mission',crew:3, days:1800, window:true, payout:680.0, rep:480, minRep:1100, reqResearch:'rad_shielding',
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Jupiter Injection', dv:6700, by:'transfer'},{name:'Jovian Orbit Insertion', dv:1700, by:'transfer'},{name:'Trans-Earth Injection', dv:1700, by:'transfer'}],
    blurb:'Capture three crew into the Jovian system, survey the Galilean moons, and burn home — about five years on one transfer stage. The far edge of the inner giants; only nuclear-electric makes the mass ratio close.<span class="hist"><span class="context-label">CONTEXT</span>↳ Galileo orbited Jupiter for eight years; a crewed equivalent is the defining goal of the outer-system era.</span>'}, // I1: "capstone" wording retired — Saturn/Titan now sit beyond it
  // I1: the Saturn/Titan pair — BODIES already fully defined the ring system + Titan's aerobrake
  // capture with nothing to fly. nuclear_electric ("makes the deep outer system reachable") is the
  // gate, a sibling of Jupiter's rad_shielding off the same nuclear_thermal prereq — no soft-lock.
  {id:'saturn_orbit', name:'Saturn Orbital Survey', crew:3, days:3200, window:true, payout:950.0, rep:620, minRep:1400, reqResearch:'nuclear_electric',
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Saturn Injection', dv:7500, by:'transfer'},{name:'Saturn System Capture', dv:1700, by:'transfer'},{name:'Trans-Earth Injection', dv:1500, by:'transfer'}],
    blurb:'Survey the rings and the largest moons from orbit, then bring the crew of three home — about nine years there and back on a single nuclear-electric tank.<span class="hist"><span class="context-label">CONTEXT</span>↳ Cassini orbited Saturn for 13 years before its final plunge into the planet in 2017.</span>'},
  {id:'titan_landing', name:'Titan Landing',         crew:2, days:3200, window:true, payout:950.0, rep:780, minRep:1650, reqResearch:'nuclear_electric',
    modules:['lv','transfer','lander','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},
             {name:'Trans-Saturn Injection', dv:7500, by:'transfer'},
             {name:'Saturn System Capture', dv:1700, by:'transfer'},
             {name:'Titan Descent (aerobrake)', dv:400, by:'descent', dropAfter:['descent'], alone:true},
             {name:'Ascent from Titan', dv:1500, by:'ascent', dropAfter:['ascent'], alone:true},
             {name:'Trans-Earth Injection', dv:1500, by:'transfer'}],
    blurb:'A thick nitrogen atmosphere and a seventh of Earth\'s gravity make Titan the gentlest landing — and the gentlest departure — of any world beyond the Moon. Descend through orange haze onto a methane shoreline, then leave it again on a fraction of what Mars demands.<span class="hist"><span class="context-label">CONTEXT</span>↳ Huygens returned the only images ever taken from Titan\'s surface, in January 2005 — a 2.5-hour parachute descent through a genuine atmosphere.</span>'},
  {id:'tanker_leo',   name:'Tanker Run (LEO Depot)', crew:0, days:0, payout:0, rep:6, minRep:38, reqResearch:'orbital_depot', reqDv:9400,
    payload:0, tanker:true,
    blurb:'No crew, no science — just propellant. Deliver a tank of fuel to the LEO depot for future missions to draw from.<span class="hist"><span class="context-label">CONTEXT</span>↳ Propellant depots were proposed for Apollo-era architectures and became central to post-2010 reusable-launch economics.</span>'},
  // P8: Autonomous Landing synergy unlock (propulsive_landing + autonomous_navigation) — an uncrewed
  // mission type that couldn't exist on either tech alone: precision propulsive landing needs precise
  // autonomous guidance to place a high-value payload exactly, not just get it to orbit.
  {id:'precision_cargo', name:'Precision Cargo Delivery', reqDv:9400, payload:0.30, crew:0, days:0, payout:20.0, rep:55, minRep:180, reqSynergy:'autonomous_landing',
    blurb:'Autonomous guidance flies the final approach and a propulsive landing sets a high-value, fragile payload down exactly on target — no crew, no margin for drift.<span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Precision propulsive landing under full autonomy is the capability that makes uncrewed point-delivery viable.</span>'},
  // #3: prestige science missions — pay little money, but bank a large knowledge windfall (sciYield)
  // that funds the science-gated deep-tech nodes (#1). The reason to collect science.
  {id:'space_telescope', name:'Orbital Observatory',  reqDv:9700, payload:0.12, crew:0, days:0, payout:6.0,  rep:24, minRep:70,  sciMission:true, sciYield:22, blurb:'Loft a long-baseline space telescope above the atmosphere — little commercial return, but years of discovery and prestige. A pure science play that banks the knowledge to unlock deep tech.<span class="hist"><span class="context-label">CONTEXT</span>↳ The Hubble Space Telescope reshaped astronomy from low Earth orbit after its 1990 launch.</span>'},
  {id:'sample_return',   name:'Lunar Sample Return',   crew:0, days:12, payout:14.0, rep:40, minRep:230, reqResearch:'deep_space', sciMission:true, sciYield:42,
    modules:['lv','transfer'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Lunar Injection', dv:3120, by:'transfer'},{name:'Lunar Orbit Insertion', dv:900, by:'transfer'},{name:'Trans-Earth Injection', dv:900, by:'transfer'}],
    blurb:'A robotic lander scoops lunar regolith and rockets the capsule home — modest pay, a scientific windfall that funds your deep-tech programs.<span class="hist"><span class="context-label">CONTEXT</span>↳ Luna 16 returned the first robotic soil sample from the Moon in 1970.</span>'},
  {id:'astrobiology',    name:'Astrobiology Survey',   crew:2, days:950, payout:48.0, rep:70, minRep:600, reqResearch:'mars_traj', window:true, sciMission:true, sciYield:78,
    modules:['lv','transfer','crew'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Mars Injection', dv:3600, by:'transfer'},{name:'Mars Orbit Insertion', dv:1400, by:'transfer'},{name:'Trans-Earth Injection', dv:1400, by:'transfer'}],
    blurb:'A dedicated search for life in the Martian subsurface — the science payoff dwarfs the contract fee, and only flights like this bank enough knowledge for the deepest tech.<span class="hist"><span class="context-label">CONTEXT</span>↳ Viking\'s 1976 biology experiments remain the only direct astrobiology tests run on another planet.</span>'},
  // I1: the true endgame capstone. fusion_propulsion_research's own description already called this
  // out — "the drive every other transfer stage has been building toward" / "the most-studied path to
  // true interstellar precursor missions" — a research node with nothing to unlock until now.
  // Uncrewed (Voyager precedent, no return — the point is the burn, not the destination) and priced
  // as the biggest single payday in the game, matching its status as the last program on the list.
  {id:'oort_precursor', name:'Interstellar Precursor', crew:0, days:5500, payout:1800.0, rep:900, minRep:1900, reqResearch:'fusion_propulsion_research', sciMission:true, sciYield:120, destination:Object.freeze({id:'heliopause',name:'Heliopause / Interstellar Boundary',kind:'boundary',environment:Object.freeze({solarFlux:0,radiation:4})}), truth:'speculative', sources:['voyager_heliopause','daedalus_study'],
    modules:['lv','transfer'],
    profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Solar System Escape Injection', dv:8500, by:'transfer'}],
    blurb:`${truthBadge('speculative')} An uncrewed probe uses a conceptual fusion drive to pass the heliopause and enter interstellar space — a precursor demonstration, not a flight to another star or through the distant Oort Cloud. No return; the point is sustained propulsion and a heliopause crossing.<span class="hist truth-history" data-sources="voyager_heliopause"><span class="truth-badge truth-history">HISTORY</span>Voyager 1 crossed the heliopause in 2012; Voyager 2 followed in 2018.</span><span class="hist truth-history" data-sources="daedalus_history"><span class="truth-badge truth-history">HISTORY</span>Project Daedalus studied an uncrewed fusion-propelled interstellar probe, but no such drive has flown.</span>`},
];
// resolves EITHER an authored mission or a live procedural contract offer by id — the only
// lookup any "what mission is this id" call site needs once procedural ids exist (E1.3)
function missionById(id){ return MISSIONS.find(x=>x.id===id) || (state.contractOffers||[]).find(x=>x.id===id); }

/* ---------- E1.3: procedural contract generator ----------
   Fills the troughs between authored missions with repeatable, era + capability-gated filler
   contracts. Deliberately NOT authored milestones: proc:true opts them out of the firsts/completed
   tracking (finalizeLaunch), so they never trigger a milestone modal, rival-goal denial, or
   first-of-design prestige — see the proc gate at finalizeLaunch's success branch. Priced below the
   comparable authored mission (see each archetype's payout) so routine reflying of an authored
   mission stays the better long-run play; these are the "no station in range" filler, not the goal. */
// Pioneer-era contract pricing follows the authored suborbital ladder (≈1.6·(Δv/1000)^0.93 $M for a first-time
// milestone) at 55%: above re-flying a comparable milestone (40%), below flying it the first time.
function proc0Payout(reqDv,payload,eraIdx){ return round2((0.88*Math.pow(reqDv/1000,0.93)+payload*2)*(1+0.15*eraIdx)); }
const CONTRACT_ARCHETYPES=[
  // Spine step 1: Pioneer-era work. Before these, every archetype was minEra>=1, so 1942-57 had nothing to
  // fly but repeats. Suborbital, no profile; weight fades as the frontier moves on so they stay early texture.
  { kind:'upper_air', label:'Upper-Atmosphere Research', minEra:0,
    req:st=>(st.flights||0)>=1,
    weight:st=>Math.max(0.15, 1.6-0.5*eraIndex(currentEra())),
    build:eraIdx=>{ const reqDv=1900+100*Math.floor(campaignRandom()*13), payload=round2(0.08+0.04*Math.floor(campaignRandom()*5));
      return { name:'Upper-Atmosphere Research', reqDv, payload, crew:0, days:0, minRep:0,
        payout:proc0Payout(reqDv,payload,eraIdx), rep:3,
        blurb:'A university consortium wants instruments lofted through the ionosphere — winds, cosmic rays, the sky\'s chemistry. Small money, steady work, and the data gets cited.' }; } },
  { kind:'range_test', label:'Range Test Flight', minEra:0,
    req:st=>!!(st.completed&&st.completed.reach_space),
    weight:st=>Math.max(0.15, 1.3-0.4*eraIndex(currentEra())),
    build:eraIdx=>{ const reqDv=4000+250*Math.floor(campaignRandom()*11), payload=round2(0.2+0.1*Math.floor(campaignRandom()*4));
      return { name:'Range Test Flight', reqDv, payload, crew:0, days:0, minRep:0,
        payout:proc0Payout(reqDv,payload,eraIdx), rep:4,
        blurb:'The military range wants a long downrange shot to calibrate its tracking radars — a dummy payload, a precise impact box, and no questions about what comes next.' }; } },
  { kind:'comsat', label:'Comsat Block Buy', minEra:1,
    req:st=>(st.leoFlights||0)>=3,
    weight:st=>1+Math.min(3,(st.leoFlights||0)/10),
    build:eraIdx=>{ const payload=round2(0.3+0.05*eraIdx);
      return { name:'Comsat Block Buy', reqDv:9400, payload, crew:0, days:0, minRep:0, inclination:0,
        payout:round2((18+3.4*eraIdx)*0.6), rep:6,
        blurb:'A commercial operator wants a standing block of comsats in equatorial (0°) geostationary orbit — the manifest pays well, but reaching the equatorial plane from the Cape\'s 28.4° latitude is a costly plane change. Real money, no headlines.' }; } },
  { kind:'crew_rotation', label:'Crew Rotation', minEra:2, reqResearch:'crew_capsule',
    req:st=>!!(st.research&&st.research.crew_capsule) && (st.crewFlown||0)>=1,
    weight:st=>1+Math.min(3,(st.crewFlown||0)/6),
    build:eraIdx=>{ const days=3+Math.floor(campaignRandom()*10);
      return { name:'Crew Rotation', reqDv:9400, payload:0, crew:1, days, minRep:0, reqResearch:'crew_capsule',
        payout:round2((6+1.2*days)*(1+0.1*eraIdx)*0.6), rep:8,
        blurb:'A standing crew slot needs rotating out — no new ground broken, but the manifest has to fly.' }; } },
  // Slice B: profile-shaped (short cruise, stays under DEFER_CRUISE_DAYS so it resolves synchronously
  // like the authored Lunar Sample Return — no deferred/activeFlights interaction to worry about).
  // Deliberately NO sciYield (unlike the authored mission it echoes) — that bonus is explicitly
  // first-flight-only (see finalizeLaunch), and a regenerating procedural offer would farm it forever.
  { kind:'sample_return', label:'Deep-Space Sample Return', minEra:2, reqResearch:'deep_space',
    req:st=>!!(st.research&&st.research.deep_space) && (st.deepFlights||0)>=1,
    weight:st=>1+Math.min(3,(st.deepFlights||0)/4),
    build:eraIdx=>{ const days=10+Math.floor(campaignRandom()*8);
      return { name:'Deep-Space Sample Return', reqDv:9400, payload:0, crew:0, days, minRep:0, reqResearch:'deep_space',
        modules:['lv','transfer'],
        profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Lunar Injection', dv:3120, by:'transfer'},{name:'Lunar Orbit Insertion', dv:900, by:'transfer'},{name:'Trans-Earth Injection', dv:900, by:'transfer'}],
        payout:round2((14+1.5*eraIdx)*0.55), rep:12,
        blurb:'A commercial lab wants another regolith sample — a proven profile, a standing customer, no new ground broken.' }; } },
  // Phase 8 (comprehensive evaluation 2026-11-19): demand that only an outpost creates. A Research Base on the Moon draws
  // agencies and labs who rent seats and rack space at it — standing work for the fleet that grows with the base.
  { kind:'base_crew', label:'Lunar Base Crew Exchange', minEra:2, reqResearch:'deep_space',
    req:st=>typeof baseTier==='function' && baseTier('lunar_base')>=2,
    weight:st=>1+0.5*baseTier('lunar_base'),
    build:eraIdx=>{ const days=8+Math.floor(campaignRandom()*7), crew=2;
      return { name:'Lunar Base Crew Exchange', site:'lunar_base', reqDv:9400, payload:0, crew, days, minRep:0, reqResearch:'deep_space', body:'moon',
        modules:['lv','transfer','crew'],
        profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Lunar Injection', dv:3120, by:'transfer'},{name:'Lunar Orbit Insertion', dv:900, by:'transfer'},{name:'Trans-Earth Injection', dv:900, by:'transfer'}],
        payout:round2((32+4*eraIdx)*0.6*(1+0.1*(baseTier('lunar_base')-2))), rep:10,
        blurb:'A partner agency has bought a rotation at your lunar base — fly their crew out to the base shuttle in lunar orbit and bring the outgoing team home. The bigger the base, the more partners want in.' }; } },
  { kind:'base_cargo', label:'Lunar Base Science Cargo', minEra:2, reqResearch:'deep_space',
    req:st=>typeof baseTier==='function' && baseTier('lunar_base')>=2,
    weight:st=>1+0.5*baseTier('lunar_base'),
    build:eraIdx=>{ const payload=round2(2+Math.floor(campaignRandom()*4));
      return { name:'Lunar Base Science Cargo', site:'lunar_base', reqDv:9400, payload, crew:0, days:5, minRep:0, reqResearch:'deep_space', body:'moon',
        modules:['lv','transfer'],
        profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Lunar Injection', dv:3120, by:'transfer'},{name:'Lunar Orbit Insertion', dv:900, by:'transfer'}],
        payout:round2((16+2.5*eraIdx)*0.6*(1+0.1*(baseTier('lunar_base')-2))+payload*1.5), rep:6,
        blurb:'Instrument racks and experiment hardware for the labs at your lunar base — one-way to the base shuttle in lunar orbit. Your base\'s own industry makes these flights cheaper to build.' }; } },
  // Station customers (2026-11-26): the LEO station's version of the base demand above. A staffed station with a lab
  // draws partner-agency crews and commercial experiment racks; each lab past the first raises what they pay 15%.
  // lane:'station' — dealt by tickOutpostCustomers (sim.js) on their own stream, never from the shared board.
  { kind:'station_crew', client:'Partner space agencies', label:'Station Crew Exchange', lane:'station', minEra:2, reqResearch:'crew_capsule',
    req:st=>typeof stationCustomerLabs==='function' && stationCustomerLabs()>=1 && !!(st.research&&st.research.crew_capsule),
    weight:st=>1+0.5*stationCustomerLabs(),
    build:eraIdx=>{ const days=2+Math.floor(campaignRandom()*3), crew=2;
      return { name:'Station Crew Exchange', reqDv:9400, payload:0, crew, days, minRep:0, reqResearch:'crew_capsule', body:'earth',
        payout:round2((20+2.5*eraIdx)*0.6*stationCustomerMult()), rep:6,
        blurb:'A partner agency has bought an expedition aboard your station — fly their two-person crew up to it and bring the outgoing pair home. The more laboratories you run, the more they pay for the seat.' }; } },
  { kind:'station_cargo', client:'Station lab tenants', label:'Microgravity Lab Cargo', lane:'station', minEra:2,
    req:st=>typeof stationCustomerLabs==='function' && stationCustomerLabs()>=1,
    weight:st=>1+0.5*stationCustomerLabs(),
    build:eraIdx=>{ const payload=round2(1+0.5*Math.floor(campaignRandom()*5));
      return { name:'Microgravity Lab Cargo', reqDv:9400, payload, crew:0, days:1, minRep:0, body:'earth',
        payout:round2((10+1.5*eraIdx)*0.6*stationCustomerMult()+payload*1.5), rep:4,
        blurb:'Commercial experiment racks — crystal growth, biology, alloys — rented by the month in your station\'s labs. Fly the hardware up; the customers pay for the rack time.' }; } },
  // Base customers beyond the Moon (2026-11-26, eval follow-up #2; owner's choices: Mars gets cargo + crew, the outer
  // worlds cargo only; Mars offers share the single committed transfer window). lane:'base' — dealt by tickOutpostCustomers
  // on their own stream once the base is a Research Base (tier 2), paying +10% per tier above that, like the Moon's.
  // Priced so the expected profit is positive at the bot sizer's rocket costs (1975–95: Mars cargo ≈$61M, crew ≈$84M, Callisto
  // and Titan cargo ≈$74M), and the crew exchange beats re-flying Mars Orbit. Mars offers stay open through the first window at least six months out.
  { kind:'mars_cargo', client:'Mars base scientists', label:'Mars Base Science Cargo', lane:'base', facility:'mars_base', minEra:2, reqResearch:'mars_traj', window:true,
    req:st=>typeof baseTier==='function' && baseTier('mars_base')>=2,
    build:eraIdx=>{ const payload=round2(3+0.5*Math.floor(campaignRandom()*7));
      return { name:'Mars Base Science Cargo', reqDv:9400, payload, crew:0, days:LOGI_TRANSIT_DAYS.mars, minRep:0, reqResearch:'mars_traj', body:'mars', window:true,
        modules:['lv','transfer'],
        profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Mars Injection', dv:3600, by:'transfer'},{name:'Mars Orbit Insertion', dv:1400, by:'transfer'}],
        payout:round2((140+10*eraIdx)*0.6*baseCustomerTierMult('mars_base')+payload*3), rep:10,
        blurb:'Instruments, sample-return kits and lab consumables for the scientists at your Mars base — one way, on the next transfer window, to the base shuttle in Mars orbit. It uses your one committed window.' }; } },
  { kind:'mars_crew', client:'Mars expedition partners', label:'Mars Base Crew Exchange', lane:'base', facility:'mars_base', minEra:2, reqResearch:'mars_traj', window:true,
    req:st=>typeof baseTier==='function' && baseTier('mars_base')>=2,
    build:eraIdx=>({ name:'Mars Base Crew Exchange', reqDv:9400, payload:0, crew:2, days:950, minRep:0, reqResearch:'mars_traj', body:'mars', window:true,
        modules:['lv','transfer','crew'],
        profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Mars Injection', dv:3600, by:'transfer'},{name:'Mars Orbit Insertion', dv:1400, by:'transfer'},{name:'Trans-Earth Injection', dv:1400, by:'transfer'}],
        payout:round2((220+12*eraIdx)*0.6*baseCustomerTierMult('mars_base')), rep:20, /* above a Mars Orbit re-flight (40% of 340), below its first flight */
        blurb:'A partner agency has bought an expedition at your Mars base — fly their crew out on the transfer window, swap them for the outgoing team at the base shuttle in orbit, and bring that team home two and a half years after launch. It uses your one committed window.' }) },
  { kind:'callisto_cargo', client:'Callisto outpost scientists', label:'Callisto Outpost Cargo', lane:'base', facility:'callisto_base', minEra:2, reqResearch:'rad_shielding', lead:12,
    req:st=>typeof baseTier==='function' && baseTier('callisto_base')>=2,
    build:eraIdx=>{ const payload=round2(2+0.5*Math.floor(campaignRandom()*5));
      return { name:'Callisto Outpost Cargo', reqDv:9400, payload, crew:0, days:LOGI_TRANSIT_DAYS.callisto, minRep:0, reqResearch:'rad_shielding', body:'callisto',
        modules:['lv','transfer'],
        profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Jupiter Injection', dv:6300, by:'transfer'},{name:'Jovian Orbit Insertion', dv:1000, by:'transfer'}],
        payout:round2((230+12*eraIdx)*0.6*baseCustomerTierMult('callisto_base')+payload*5), rep:14,
        blurb:'Radiation-hardened experiment racks and ice-drilling spares for the outpost on Callisto — a three-year cruise to the base shuttle in Jovian orbit. The customers pay on delivery.' }; } },
  { kind:'titan_cargo', client:'Titan station scientists', label:'Titan Station Cargo', lane:'base', facility:'titan_base', minEra:2, reqResearch:'nuclear_electric', lead:12,
    req:st=>typeof baseTier==='function' && baseTier('titan_base')>=2,
    build:eraIdx=>{ const payload=round2(2+0.5*Math.floor(campaignRandom()*5));
      return { name:'Titan Station Cargo', reqDv:9400, payload, crew:0, days:LOGI_TRANSIT_DAYS.titan, minRep:0, reqResearch:'nuclear_electric', body:'titan',
        modules:['lv','transfer'],
        profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Saturn Injection', dv:7000, by:'transfer'},{name:'Saturn System Capture', dv:1100, by:'transfer'}],
        payout:round2((300+15*eraIdx)*0.6*baseCustomerTierMult('titan_base')+payload*5), rep:16,
        blurb:'Cryogenic sample kits and lake-probe hardware for Titan Station — a four-year cruise to the base shuttle in the Saturn system. The customers pay on delivery.' }; } },
];

/* ---------- Programs & long-term ambition (the "dream" layer) ----------
   Programs group the existing missions into named campaigns with objectives and a
   one-time completion bonus. Ambitions are the player's chosen long-term goal; the
   game tracks progress toward a capstone mission. Neither changes the rocket
   equation — they frame the missions you already fly so each one means something. */
const PROGRAMS = [
  {id:'pioneer',  opensEra:1, name:'Pioneer Program',     blurb:'Get off the pad and to the edge of space.',                  missions:['first_flight','sounding','reach_space','high_alt','reentry_test'], reward:{money:4, rep:15}},
  {id:'vanguard', opensEra:2, name:'Vanguard Program',    blurb:'Reach orbital velocity — the Space Age begins.',             missions:['first_sat'],                                       reward:{money:6, rep:25}},
  {id:'mercury',  name:'Mercury Program',     blurb:'Put a human in space and bring them home.',                  missions:['first_astro','crew_orbit'],                        reward:{money:10, rep:35}},
  {id:'gemini',   name:'Gemini Program',      blurb:'Endurance and operations — the skills the Moon demands.',    missions:['multi_day','endurance'],                           reward:{money:16, rep:45}},
  {id:'apollo',   opensEra:3, name:'Apollo Program',      blurb:'Fly to the Moon, orbit it, and land.',                       missions:['luna_flyby','luna_orbit','luna_landing'],          reward:{money:35, rep:90}},
  {id:'ares',     opensEra:5, name:'Ares Program',        blurb:'Carry a crew to Mars, land, and bring them home.',           missions:['mars_flyby','mars_orbit','mars_landing'],          reward:{money:100, rep:190}}, // I1: capstone extended to the landing; reward bumped for the 3rd, much harder objective
  {id:'outer',    opensEra:6, name:'Outer Worlds Program',blurb:'The Belt and the Jovian system — the deep frontier.',        missions:['belt_survey','belt_mining','jupiter_flyby','jupiter_orbit'], reward:{money:110, rep:220}},
  {id:'cronus',   opensEra:7, name:'Cronian Frontier',    blurb:'Saturn\'s rings, then Titan itself — the furthest a crew has ever gone.', missions:['saturn_orbit','titan_landing'],                    reward:{money:180, rep:340}}, // I1: the program beyond Outer Worlds — Saturn/Titan
  {id:'daedalus', name:'Daedalus Program',    blurb:'Demonstrate conceptual fusion propulsion with a probe that crosses the heliopause into interstellar space.', missions:['oort_precursor'],                                  reward:{money:250, rep:450}}, // I1: the last program on the list — the interstellar-precursor capstone
];
const AMBITIONS = [
  {id:'carrier',    name:'The Dependable Carrier', blurb:'Become the company everyone relies on. Finish a network agreement for all three national customers with every promise kept.', goal:'A network agreement kept for all three customers', met:()=>carrierKept().length>=carrierNeeds().length, count:()=>[carrierKept().length,carrierNeeds().length]},
  {id:'flag',       name:'Plant the Flag',     blurb:'Put boots on another world. The Moon is the prize — and the proof your company can do the impossible.', capstone:'luna_landing'},
  {id:'red_planet', name:'The Red Planet',     blurb:'Land a crew on Mars and bring them home. The hardest thing anyone has ever attempted.',                capstone:'mars_landing'}, // I1: capstone raised from mars_orbit — a landing, not just an orbit, is the actual hardest-thing-attempted
  {id:'belt_baron', name:'Baron of the Belt',  blurb:'Build a mining fortune in the Asteroid Belt — turn platinum-group metals into a launch empire.',       capstone:'belt_mining'},
  {id:'jovian',     name:'The Jovian Frontier',blurb:'Carry a crew to Jupiter and back — once the deep frontier, now the doorway to it.',                    capstone:'jupiter_orbit'}, // I1: "furthest humans have ever gone" retired — Titan now sits beyond it
  {id:'titan_bound',name:'The Methane Shore',  blurb:'Land a crew on Titan, past Saturn\'s rings — the furthest anyone has ever set foot.',                  capstone:'titan_landing'}, // I1: the new furthest-out ambition
  {id:'interstellar',name:'First Light, First Star', blurb:'Send an uncrewed precursor across the heliopause — evidence that a Daedalus-class concept may one day support a true interstellar attempt.', capstone:'oort_precursor'}, // I1: the true endgame ambition
];

/* ---------- Persistent infrastructure (stations & bases that remain and grow) ----------
   Found a facility once you've proven the capability (reqMission), then invest capital to
   expand it module by module across the decades. Built facilities persist in
   state.facilities[] and produce every month (passive income, propellant into the LEO
   depot, prestige) and give a "home-field" bonus (cheaper builds + a small reliability
   bump) to missions at that body. Unlike a one-off contract, what you build stays. */
const FACILITY_DEFS = [
  {id:'leo_station', name:'LEO Station', body:'earth', icon:'▣', color:'#5aa9e0',
   reqMission:'crew_orbit', foundCost:18, foundMonths:6,
   blurb:'A crewed outpost in low Earth orbit — laboratory, fuel node, and a permanent foothold above the atmosphere.',
   decayReason:'atmospheric drag — real orbital decay, same reason the ISS needs periodic reboosts',
   base:{income:0.7, fuel:0, rep:1, sci:1.5}, perModule:{income:0.5, fuel:0, rep:0.5, sci:1.2}},
  {id:'lunar_base', name:'Lunar Base', body:'moon', icon:'◆', color:'#b9c0c7',
   reqMission:'luna_landing', foundCost:55, foundMonths:12,
   blurb:'A permanent settlement on the Moon. Habitats, an ISRU plant cracking polar ice into propellant, and the first town beyond Earth.',
   decayReason:'thermal cycling and abrasive dust — no atmosphere to erode it, but no orbit to decay either',
   base:{income:1.4, fuel:0.4, rep:2, sci:2.5}, perModule:{income:1.0, fuel:0.5, rep:1, sci:2}},
  {id:'mars_base', name:'Mars Base', body:'mars', icon:'★', color:'#c1532b',
   reqMission:'mars_orbit', foundCost:130, foundMonths:18,
   blurb:'A foothold on Mars. Sabatier methalox production, greenhouses, and the seed of a self-sustaining second home for humanity.',
   decayReason:'dust storms and thin-CO₂ weathering on exposed seals and panels',
   base:{income:2.6, fuel:0.6, rep:3, sci:4}, perModule:{income:1.8, fuel:0.8, rep:1.5, sci:3}},
  /* C8 (2026-08-04): outer-system bases. Both reuse STATION_MODULES and the existing surface-module
     gating wholesale — no new module types. Their defining difficulty is BODY_HAZARD (sim.js), which
     makes them cost more to sustain and wear out faster, rather than paying out less. Callisto is the
     game's own nominated safe Jovian site (see its BODIES note: "outside the worst radiation, the
     safest Jovian base site") — Io is deliberately NOT a facility body, since volcanism is a
     structural-risk problem rather than a sustained-cost one and needs its own mechanic. */
  {id:'callisto_base', name:'Callisto Outpost', body:'callisto', icon:'◇', color:'#6f6a63',
   reqMission:'jupiter_orbit', foundCost:210, foundMonths:24,
   blurb:'A hardened outpost on the outermost Galilean moon — far enough from Jupiter to sit outside the killing radiation belts, close enough to stage the whole Jovian system. Ice mining, a deep-space relay, and humanity\'s first foothold beyond the asteroid belt.',
   decayReason:'Jovian radiation and the slow embrittlement of everything left exposed to it',
   base:{income:3.4, fuel:0.9, rep:5, sci:6}, perModule:{income:2.2, fuel:1.0, rep:2.2, sci:4}},
  {id:'titan_base', name:'Titan Station', body:'titan', icon:'◈', color:'#d8a24a',
   reqMission:'titan_landing', foundCost:260, foundMonths:30,
   blurb:'A base on the only other world with a thick atmosphere and standing liquid on its surface. Cryogenic methane lakes feed the propellant plant; the haze overhead is thick enough to shield what is underneath it.',
   decayReason:'cryogenic embrittlement and methane-solvent attack on seals at 94 K',
   base:{income:3.0, fuel:1.4, rep:5, sci:7}, perModule:{income:2.0, fuel:1.6, rep:2.2, sci:4.5}},
];

// #89: three real Deep Space Network analogs — the actual historical siting (~120° apart in
// longitude) for genuine round-the-clock coverage of a probe as Earth turns. `body:'earth'` matches
// the FACILITY_DEFS convention (unused this slice; groundwork for slice 2's map marker). Setup/upkeep
// costs are a first pass, sized similarly to Research Partnerships (sim.js PARTNERS) — not a final
// balance call. Lifecycle functions (trackingStationCount/canBuildStation/buildTrackingStation) live in
// sim.js, same FACILITY_DEFS(data.js)/facility-functions(sim.js) split already used for facilities.
const TRACKING_STATIONS = [
  {id:'goldstone', name:'Goldstone Deep Space Complex', place:'Mojave Desert, California', body:'earth', icon:'▲', color:'#8fc4ff',
   reqResearch:'deep_space', setup:3.0, upkeep:0.10,
   blurb:'The original Deep Space Network site — dishes in the Mojave that have tracked everything from Mariner to Voyager.'},
  {id:'madrid', name:'Madrid Deep Space Complex', place:'Robledo de Chavela, Spain', body:'earth', icon:'▲', color:'#8fc4ff',
   reqResearch:'deep_space', setup:3.5, upkeep:0.12,
   blurb:'The European leg of the network — closes the gap as Earth turns Goldstone away from a distant probe.'},
  {id:'canberra', name:'Canberra Deep Space Complex', place:'Tidbinbilla, Australia', body:'earth', icon:'▲', color:'#8fc4ff',
   reqResearch:'deep_space', setup:4.0, upkeep:0.14,
   blurb:'The southern-hemisphere anchor — with Goldstone and Madrid, closes full round-the-clock coverage.'},
];

// Side-view module spec (model space, +x downstream): a pressurized can with an axial docking
// node, radial berthing ports, dish + whip antennas, solar wings and a radiator. Each `parts`
// entry is a labelled detail the bench annotates with a leader line — the hook future content
// extends. Coordinates are relative to the module centre.
// Renderer-neutral orbital assembly topology. The Three assembly bench, SVG
// fallback and flight docking card all project this same saved layout.
const STATION_LAYOUT_SLOTS=[[0,0],[1,0],[-1,0],[0,-1],[0,1],[2,0],[-2,0],[0,-2],[0,2],[1,-1],[-1,-1],[1,1],[-1,1],[3,0],[-3,0],[0,-3],[0,3]];
const STATION_MODULES = [
  { id:'can_std', name:'Pressurized Habitat', short:'HAB', len:200, dia:88, color:'#b8c0c7',
    cost:8, buildMo:4, stats:{ mass:18.0, crew:3, powerGenKw:6.0, powerDrawKw:4.2 },
    prod:{ income:0.5, fuel:0, rep:0.5, sci:0.8 }, role:'Core / crew',
    blurb:'Crew quarters, galley and workstations — the living space every station grows from.',
    hist:'Skylab (1973) gave the US its first roomy orbital home; Mir\'s core module (1986) proved a station could be permanently crewed for a decade.',
    synHint:'Supplies the crew that Labs, Depots and Greenhouses need. Pairs with a Lab for +20% science and a Greenhouse for +15% income.',
    parts:[
      { key:'axial_dock', label:'Axial docking port',   x:120,  y:0,   note:'Forward CBM / androgynous dock' },
      { key:'port_p',     label:'Radial berthing port', x:30,   y:-48, note:'Side hatch for branch modules' },
      { key:'port_s',     label:'Radial berthing port', x:-30,  y:48,  note:'Side hatch (opposite face)' },
      { key:'dish',       label:'High-gain antenna',    x:-70,  y:-78, note:'Steerable comms dish' },
      { key:'whip',       label:'Omni antenna',         x:70,   y:-72, note:'Low-gain whip' },
      { key:'solar_p',    label:'Solar array wing',     x:0,    y:-150,note:'Photovoltaic wing (port)' },
      { key:'solar_s',    label:'Solar array wing',     x:0,    y:150, note:'Photovoltaic wing (starboard)' },
      { key:'radiator',   label:'Thermal radiator',     x:-95,  y:60,  note:'Heat-rejection panel' },
      { key:'aft',        label:'Aft node / endcap',    x:-120, y:0,   note:'Pressure dome + utility trunk' },
    ] },
  { id:'lab_mod', name:'Research Laboratory', short:'LAB', len:180, dia:84, color:'#5aa9e0',
    cost:11, buildMo:5, stats:{ mass:16.5, crew:0, crewReq:2, powerGenKw:0, powerDrawKw:5.5 },
    prod:{ income:0.3, fuel:0, rep:0.3, sci:2.6 }, role:'Science',
    blurb:'Racks of microgravity experiments — materials, biology, fluids. The station\'s science engine.',
    hist:'The ISS Destiny lab (2001) and Europe\'s Columbus (2008) turned the station into a permanent research platform, running thousands of experiments a year.',
    synHint:'Big science, but power-hungry and needs 2 crew from a Habitat. With a Habitat aboard, crewed research runs +20% science.' },
  { id:'power_truss', name:'Solar Power Truss', short:'PWR', len:150, dia:36, color:'#e8b64c',
    cost:6, buildMo:3, stats:{ mass:12.0, crew:0, powerGenKw:16.0, powerDrawKw:0.4 },
    prod:{ income:0.45, fuel:0, rep:0, sci:0 }, role:'Power',
    blurb:'Deployable photovoltaic wings and batteries. Power-hungry modules need one of these behind them.',
    hist:'The ISS Integrated Truss carries an acre of solar arrays generating ~120 kW — the backbone that lets every other module run at once.',
    synHint:'+16 kW keeps Labs and Greenhouses out of the 60%-output power-starve penalty. Push the station to +8 kW net surplus for a station-wide efficiency bonus.' },
  { id:'node_hub', name:'Docking Node', short:'NODE', len:90, dia:76, color:'#8f9aa6', reqResearch:'station_keeping', /* Phase 3 */
    cost:5, buildMo:3, stats:{ mass:9.0, crew:0, powerGenKw:0, powerDrawKw:0.8 },
    prod:{ income:0.45, fuel:0, rep:0.2, sci:0 }, ports:3, role:'Structure',
    blurb:'A six-port junction sphere. Every node adds 3 permanent growth ports and 2 visiting berths to the station.',
    hist:'The ISS nodes Unity, Harmony and Tranquility are the junctions everything else bolts onto — without them the station couldn\'t branch.',
    synHint:'Cheap and light. The only way past the 4-port base limit, and the way to host more than one visiting capsule or pod at a time.' },
  { id:'depot_mod', name:'Propellant Depot Module', short:'FUEL', len:170, dia:96, color:'#67c587',
    cost:12, buildMo:5, stats:{ mass:20.0, crew:0, crewReq:1, powerGenKw:0, powerDrawKw:2.2 }, reqResearch:'orbital_depot',
    prod:{ income:0.6, fuel:0.8, rep:0.3, sci:0 }, role:'Logistics',
    blurb:'Insulated tankage and transfer plumbing — the station becomes a gas station, feeding the LEO depot economy.',
    hist:'Long theorized (von Braun sketched orbital tankers in the 1950s), propellant depots are the enabling infrastructure for cheap deep-space missions that never launch full.',
    synHint:'Produces depot propellant that cuts the launch mass of your deep missions. Add a Power Truss and the pumps run +25% fuel throughput.' },
  { id:'greenhouse', name:'Greenhouse Module', short:'GRN', len:190, dia:90, color:'#7bc46a',
    cost:10, buildMo:5, stats:{ mass:15.0, crew:0, crewReq:1, powerGenKw:0, powerDrawKw:4.8 }, reqResearch:'eclss_partial',
    prod:{ income:0.45, fuel:0, rep:0.4, sci:0.4 }, resupplyCut:0.15, role:'Life support',
    blurb:'Crops under grow-lights. Each greenhouse cuts this facility\'s standing resupply cost 15% — food grown on-site never needs launching.',
    hist:'Salyut cosmonauts grew the first plants in orbit; the ISS Veggie system (2014) served the first space-grown salad. Closed-loop food is the key to bases far from resupply.',
    synHint:'Each one cuts standing resupply 15% and feeds itself — decisive on the Moon/Mars where resupply is 2–4× costlier. With a Habitat, closed-loop life support adds +15% income.' },
  // ---- E1.8 slice C: surface-only base modules (surface:true). Excluded from the orbital station
  // bench; surface benches exclude the orbital-only modules (Docking Node's berth-sphere, the
  // radiator-heavy structure) in turn. Wider/shorter hulls read as ground hardware, not cans. ----
  { id:'isru_plant', name:'ISRU Plant', short:'ISRU', len:210, dia:104, color:'#c88a4a', surface:true,
    cost:14, buildMo:6, stats:{ mass:22.0, crew:0, crewReq:1, powerGenKw:0, powerDrawKw:7.5 }, reqResearch:'lunar_isru',
    prod:{ income:0.6, fuel:1.4, rep:0.5, sci:0.3 }, role:'Surface / propellant',
    blurb:'Cracks local ice or atmosphere into propellant on the surface — the reason a base pays for itself. Feeds the depot economy from the Moon or Mars instead of from Earth.',
    hist:'Every serious lunar or Mars architecture since Apollo has turned on ISRU — making the return propellant on-site instead of hauling it across the Solar System.',
    synHint:'Big surface fuel output, power-hungry. Back it with a Reactor Pad or Power Truss; each Greenhouse-cut on resupply keeps it running cheaper.' },
  { id:'reactor_pad', name:'Surface Reactor', short:'RTG', len:160, dia:80, color:'#d0563a', surface:true,
    cost:13, buildMo:6, stats:{ mass:14.0, crew:0, powerGenKw:24.0, powerDrawKw:0.6 }, reqResearch:'surface_fission_power',
    prod:{ income:0.45, fuel:0, rep:0.2, sci:0 }, resupplyCut:0.1, role:'Surface / power',
    blurb:'A compact fission reactor that powers the base through the long lunar night or a Martian winter — the surface answer to arrays that go dark.',
    hist:'NASA\'s Kilopower / Fission Surface Power work targets tens of kilowatts on another world — steady power regardless of sun angle or dust.',
    synHint:'+24 kW day or night, unlike solar. The power backbone every crewed surface base wants; also trims standing resupply 10%.' },
  { id:'hab_dome', name:'Habitat Dome', short:'DOME', len:220, dia:120, color:'#c3cad1', surface:true,
    cost:12, buildMo:5, stats:{ mass:20.0, crew:4, powerGenKw:5.0, powerDrawKw:5.0 },
    prod:{ income:0.6, fuel:0, rep:0.8, sci:0.9 }, role:'Surface / crew',
    blurb:'A regolith-shielded pressurized dome — more crew capacity than an orbital can, and the social heart of a surface settlement.',
    hist:'Buried or regolith-piled habitats are the standard concept for shielding a surface crew from radiation and micrometeorites over long stays.',
    synHint:'The surface Habitat: crew for ISRU plants and Labs, plus a rep/income lift from a growing settlement. Pairs with a Lab and a Greenhouse just like the orbital Habitat.' },
  { id:'rover_garage', name:'Rover Garage', short:'ROV', len:190, dia:98, color:'#9aa6b0', surface:true,
    cost:9, buildMo:4, stats:{ mass:13.0, crew:0, crewReq:1, powerGenKw:0, powerDrawKw:3.0 },
    prod:{ income:0.45, fuel:0, rep:0.5, sci:1.4 }, role:'Surface / mobility',
    blurb:'Pressurized rovers and an airlock bay — extends the base\'s reach for field science and prospecting far beyond the habitat.',
    hist:'Apollo\'s Lunar Roving Vehicle tripled crew traverse range; pressurized rovers are the concept for multi-week surface expeditions on the Moon and Mars.',
    synHint:'Steady field science that grows with the base. Needs a crew slot from a Habitat Dome — mobility is people-driven.' },
];
const STATION_PORT_BASE=4; // a core stack holds 4 modules; each Docking Node adds its ports

/* ---------- #7: Manufacturing capacity (first slice) ----------
   Money was nearly the only resource. This adds an industrial layer: three
   leveled production lines you fund with capital AND ongoing monthly upkeep, so
   "another pad vs. hydrogen engines" becomes a real allocation decision. All
   three start at level 1 (the garage baseline) with NO effect, so early-game
   balance is preserved — only investment changes the pipeline.
     • Assembly Bays  — a CAPACITY CONSTRAINT: a vehicle's integration "units"
       (stages + transfer/lander/crew + assembly flights) must fit your bay
       throughput, or build time balloons; surplus bays streamline every build.
     • Engine Foundry — economies of scale cut the marginal BUILD COST.
     • Launch Pads    — more ground capacity amortizes LAUNCH COST per flight.
   Later slices (tracked in ROADMAP #7): raw-material supply chains, production
   scheduling/bottlenecks, QA→#16 reliability, inventory, refurbishment. */
const PRODUCTION_DEFS = [
  {key:'bays',    name:'Assembly Bays', icon:'🏭', baseCost:6, months:3, upkeep:0.05,
   blurb:'Parallel integration cells. Capacity to assemble complex vehicles without overstretching the line — and surplus bays streamline every build.'},
  {key:'foundry', name:'Engine Foundry', icon:'⚙', baseCost:8, months:4, upkeep:0.06,
   blurb:'In-house engine and tank production. Economies of scale cut the marginal cost of every vehicle you build.'},
  {key:'pads',    name:'Launch Pads', icon:'🛫', baseCost:5, months:3, upkeep:0.04,
   blurb:'Additional pads and integration towers. Each level both amortizes launch operations (cheaper per launch) AND raises launch CADENCE — fly one prebuilt rapid flight per pad in the same month (L1 → 1/mo, L5 → 5/mo) so a real fleet flies on a tempo, not one at a time.'},
  {key:'qa',      name:'Quality Assurance', icon:'🔬', baseCost:7, months:3, upkeep:0.05,
   blurb:'Inspection, traceability, and process control on the line — fewer manufacturing defects, so every vehicle you build flies a little more reliably.'},
];
const PROD_MAX_LEVEL = 5;
const BAY_CAP_BASE = 3, BAY_CAP_PER = 2;        // assembly capacity = base + per·(level−1)
const BAY_SPEED_CAP = 2;                         // most build-months a roomy plant can shave
const FOUNDRY_PER = 0.05, FOUNDRY_FLOOR = 0.78;  // build-cost multiplier (≤22% off at L5)
const PAD_PER = 0.12, PAD_FLOOR = 0.60;          // launch-cost multiplier (≤40% off at L5)
// BACKLOG #39: a catastrophic pad-phase loss damages one pad, taking it offline for a repair
// window. Higher Pads level = better infrastructure/crews = faster repair (floored at 1 month).
const PAD_REPAIR_BASE_MONTHS = 3, PAD_REPAIR_PER_LEVEL = 0.4;
const QA_REL_PER = 0.012, QA_REL_CAP = 0.05;     // #7 slice 2: QA reliability bonus per level / cap (≤+4.8% at L5)
const QA_FRAG_PER = 0.05, QA_FRAG_CAP = 0.20;    // #7 slice 3 (QA→#16): mfg-subsystem fragility weight cut per level / cap (≤−20% at L5)
const QA_MFG_SUBSYS = new Set(['propulsion','structures','separation','boosters']); // subsystems QA can actually fix (welds, tolerances, pyros, integration) — avionics/life-support/deep-propulsion are software/environment-driven
const OVERSTRETCH_REL_PER = 0.015, OVERSTRETCH_REL_CAP = 0.06; // reliability lost per build-month over bay capacity / cap
// #7 slice 5 — cadence pressure: pushing builds through faster than the line can sustain costs extra (overtime, expediting parts).
const CADENCE_WINDOW = 12;             // months of recent build history that counts
const CADENCE_SURCHARGE_PER = 0.05;    // +5% buildCost per 0.10 load over capacity
const CADENCE_SURCHARGE_CAP = 0.30;    // ≤30% rush surcharge at extreme cadence
// Money & Budget balance pass, Option C (2026-07-24) — "investor confidence": a rolling loss-streak
// surcharge, same shape as the cadence surcharge above (rolling window, self-decaying, capped). Fills
// the one real gap the audit found: a routine UNCREWED loss had zero economic consequence beyond the
// sunk build cost (crewed losses already carry rep/era-stakes/hearing consequences elsewhere — this
// is deliberately lighter on those so it doesn't double-punish). Traced against Option A's tightened
// starting cash before shipping: a worst-case 4-consecutive-failure opening (~1.5% probability at 65%
// reliability) already exhausts a no-staff Engineer-mode bankroll with this mechanism OFF — this
// surcharge only shaves the remaining margin, it doesn't create the risk — and running out of money
// is a designed jeopardy moment (gameOver's bridge-loan/restart choice), not a silent dead end.
const INVESTOR_CONF_WINDOW = 12;          // months of recent losses that count
const INVESTOR_CONF_SEV_UNCREWED = 1.0;   // severity weight per uncrewed vehicle loss
const INVESTOR_CONF_SEV_CREWED = 0.5;     // halved — crewed losses already carry heavier consequences elsewhere
const INVESTOR_CONF_BUILD_RATE = 0.05, INVESTOR_CONF_BUILD_CAP = 0.25; // +5% buildCost per severity point, ≤25%
const INVESTOR_CONF_FUND_RATE = 0.04, INVESTOR_CONF_FUND_CAP = 0.20;   // −4% gov funding per severity point, ≤20%
// #7 slice 6 — raw-material supply chains. Two commodities you can't avoid buying;
// the spot price wanders and a long-term contract trades a small premium for predictability.
const MATERIAL_DEFS = [
  {key:'alloy',       name:'Alloys',      icon:'⛓', share:0.50, blurb:'Aerospace-grade aluminum, steel, and titanium for tankage, structures, and engines.'},
  {key:'electronics', name:'Electronics', icon:'💾', share:0.20, blurb:'Avionics-grade integrated circuits, guidance hardware, sensors.'},
];
const MATERIAL_BASELINE_SHARE = 0.30;  // labor + everything that isn't a tracked commodity
const MATERIAL_PRICE_MIN = 0.7;
const MATERIAL_PRICE_MAX = 1.4;
const MATERIAL_PRICE_REVERT = 0.10;    // mean-revert pull toward 1.0
const MATERIAL_PRICE_WALK = 0.05;      // ±5% random walk per month
// (The 12-mo contract-lock constants were removed here — retired with the market collapse,
// no longer referenced anywhere; materialPriceTick() still decrements/expires any contract
// object a legacy save might carry, using the stored monthsLeft directly.)
// OV-C4.4: there is no material stockpile. An order pays the day's price and keeps it, so cheap metal is a reason to
// order a run. The old stockpile cost the same whatever the rocket and counted its discount twice.
const MATERIAL_HISTORY_LEN = 24;        // months of spot-price history retained for the sparkline
const MATERIAL_DIP_THRESHOLD = 0.88;    // spot at/below this counts as cheap and is pointed out
const METRIC_HISTORY_LEN = 24;          // #28: months of core-metric history retained for dashboard sparklines
const METRIC_ARCHIVE_BUCKET = 3;        // E0.5-B: three evicted monthly samples become one quarterly point
// #28: per-metric monthly trend buffers (capital/rep/support/success-rate/science)
// Finances tab: revenue/expenses/net added — money[] is the capital LEVEL each month (a running
// balance), these three are the recurring FLOW for that month (state.lastMonth, snapshotted here
// rather than derived by diffing money[], since one-time windfalls would otherwise pollute the diff).
function defaultMetricHist(){ return {money:[], rep:[], support:[], success:[], science:[], revenue:[], expenses:[], net:[]}; }
function defaultMetricArchive(){ return defaultMetricHist(); }
function defaultMetricArchivePending(){ return defaultMetricHist(); }
// Bench customization slice 1: cosmetic livery (body + accent color, nose style, name).
// Pure visual — read by drawVehicle, so it shows on the bench preview AND in flight.
const DEFAULT_LIVERY={ body:'#d4dee4', accent:'#e0564f', nose:'auto', name:'' };
function defaultLivery(){ return Object.assign({}, DEFAULT_LIVERY); }
/* OV-B2c: how the rocket looks, so also what its main tanks are made of. `tank` is there only when it is not the ordinary aluminium, and always
   comes from the parts fitted, never from a stored paint job. */
function curLivery(){ const l=Object.assign(defaultLivery(),state&&state.livery); delete l.tank; const t=state&&state.parts&&state.parts.tank; return t&&t!=='standard'&&TANK_MATERIALS[t]?Object.assign(l,{tank:t}):l; }
// Bench customization slice 2 (BC2): performance parts — engineering levers that feed
// computeVehicle. The DEFAULT of each lever is a zero-impact baseline (sigmaMult 1, cost 0,
// rel 0, mass 0) so default vehicles compute EXACTLY as before — every option is a real
// tradeoff away from that baseline, keeping existing balance intact.
/* Eval follow-up #5 (2026-12-22), proven vs advanced: a part's reliability is a HAZARD multiplier on the one subsystem it
   belongs to (`haz`: tank and fairing -> structures, avionics -> guidance), applied after the process cap through the
   Phase 2 ratio. The old flat +/-% sat inside the capped sum: measured on a mature program, every option gave the same
   95.0% - Al-Li's risk was free, steel's ruggedness and better avionics bought nothing.
   `adv:{era,haz}` marks an ADVANCED part: its first flight carries `adv.haz`, falling to the part's own `haz` over
   PART_QUAL_FLIGHTS successful flights of that part. Off-the-shelf (fully qualified) once the world is two eras past `era`. */
const TANK_MATERIALS={
  standard:{name:'Aluminum alloy',    sigmaMult:1.00, costMult:1.00, haz:1,    desc:'2014 or 2219 alloy. Baseline structural mass.'},
  alli:    {name:'Aluminum-lithium',  sigmaMult:0.85, costMult:1.30, haz:1.1,  adv:{era:2,haz:1.8}, desc:'2195 alloy. −15% structural mass, +30% build cost. Thinner gauge.'},
  composite:{name:'Carbon composite', sigmaMult:0.74, costMult:1.60, haz:1.15, adv:{era:3,haz:2.4}, research:'composite_isogrid_structures', desc:'Carbon fiber in resin (CFRP). −26% structural mass, +60% build cost. Bonded joints and cryogenic microcracking take flights to learn.'},
  steel:   {name:'Stainless steel',   sigmaMult:1.20, costMult:0.78, haz:0.75, desc:'300-series. +20% structural mass (less Δv), −22% build cost. Rugged.'},
};
/* OV-F2b: how the tank walls are built and how the two tanks are closed off from each other, two choices for the whole vehicle like the material. They multiply the structural coefficient (curSigma) and the build cost; the first of each is what every rocket always had. only: the materials it can be made of. Shares of weight are the game's, set between what the builders claimed: a waffle or isogrid wall saves a tenth or more over riveted stringers, and a common bulkhead saved the S-II stage 3.6 tonnes. */
const TANK_WALLS={
  stringer:   {name:'Skin-and-stringer', sigmaMult:1,    costMult:1,    haz:1,    desc:'Semi-monocoque: a thin skin riveted or welded to lengthwise stringers and ring frames. Redstone, Saturn S-IC.'},
  hung:       {name:'Non-integral tanks',sigmaMult:1.16, costMult:0.94, haz:0.85, desc:'Separate tanks hung inside a load-bearing airframe, as in the V-2. Heavy, cheap and forgiving.'},
  monocoque:  {name:'Monocoque',         sigmaMult:1.07, costMult:0.97, haz:0.93, desc:'A plain skin, thick enough to carry every load without stiffeners. Easy to build, heavy when it is large.'},
  balloon:    {name:'Pressure-stabilized (balloon)', sigmaMult:0.66, costMult:1.12, haz:1.15, adv:{era:1,haz:1.8}, only:['steel'], research:'balloon_tanks', desc:'Stainless sheet thinner than a coin, kept stiff by its own pressure. It collapses if the pressure is lost. Atlas and Centaur.'},
  waffle:     {name:'Orthogrid (waffle)',sigmaMult:0.93, costMult:1.06, haz:0.97, only:['standard','alli'], research:'machined_walls', desc:'Square pockets milled out of thick plate leave skin and ribs in one piece. Saturn S-IVB.'},
  isogrid:    {name:'Isogrid',           sigmaMult:0.88, costMult:1.11, haz:0.95, adv:{era:3,haz:1.4}, only:['standard','alli'], research:'isogrid_walls', desc:'Triangular pockets milled out of plate: equally stiff in every direction. Delta, Atlas V, Skylab.'},
  orthofsw:   {name:'Friction-stir-welded orthogrid', sigmaMult:0.84, costMult:1.14, haz:0.9, adv:{era:4,haz:1.4}, only:['standard','alli'], research:'composite_isogrid_structures', desc:'Milled panels joined by a spinning tool that never melts the metal, so the welds are almost as strong as the plate. The later Shuttle external tanks and SLS.'},
  wound:      {name:'Filament-wound shell', sigmaMult:0.90, costMult:1.10, haz:1, adv:{era:4,haz:1.7}, only:['composite'], research:'advanced_composite_structures', desc:'Carbon tow laid over a mandrel by machine in one unbroken shell, without longitudinal seams. The motor cases of Pegasus.'},
};
const TANK_DOMES={
  separate:{name:'Separate bulkheads', sigmaMult:1,    costMult:1,    haz:1,    desc:'Two closed tanks with an intertank between them. Saturn S-IC, Space Shuttle external tank.'},
  common:  {name:'Common bulkhead',    sigmaMult:0.92, costMult:1.05, haz:1.06, adv:{era:2,haz:1.6}, research:'common_bulkhead', desc:'One insulated dome closes both tanks, so the intertank is gone. A leak through it is fatal. Centaur, Saturn S-II and S-IVB.'},
};
const AVIONICS={
  basic:   {name:'Basic guidance',    haz:1,    cost:0,   mass:0,    desc:'Minimal autopilot — baseline.'},
  standard:{name:'Inertial + radio',  haz:0.7,  cost:0.4, mass:0.05, desc:'+$0.4M · +0.05 t.'},
  triple:  {name:'Triple-redundant',  haz:0.45, cost:1.0, mass:0.12, desc:'+$1.0M · +0.12 t.'},
  digital: {name:'Digital fly-by-wire',haz:0.55,cost:0.7, mass:0.04, adv:{era:2,haz:1.5}, research:'digital_computer', desc:'+$0.7M · +0.04 t. Light and precise — once the software has flown.'},
};
const FAIRINGS={
  standard:{name:'Standard fairing',  mass:0,   cost:0,    haz:1,    desc:'Protects the payload through max-Q. Weighs about 8% of the cargo on a flight to orbit, and drops away in thin air.'},
  none:    {name:'No fairing',        mass:0,   cost:-0.1, haz:1.3,  desc:'Strip the shroud — −$0.1M, payload exposed. Uncrewed only.'},
  heavy:   {name:'Reinforced fairing',mass:0.5, cost:0.4,  haz:0.75, desc:'Thicker walls that take rough air better: +0.5 t and about 12% of the cargo to loft, and +$0.4M.'},
};
const PART_TABLES={tank:TANK_MATERIALS, wall:TANK_WALLS, dome:TANK_DOMES, avionics:AVIONICS, fairing:FAIRINGS};
const PART_SUBSYS={tank:'structures', wall:'structures', dome:'structures', avionics:'avionics', fairing:'structures'};
const PART_QUAL_FLIGHTS=6;
const PART_TEST_CREDIT=[0,1,3]; // per TEST_LEVELS index: a ground test teaches little about a tank or flight software; an uncrewed flight teaches more
function defaultParts(){ return {tank:'standard', wall:'stringer', dome:'separate', avionics:'basic', fairing:'standard'}; }
function curParts(){ const p=state&&state.parts; return p?Object.assign(defaultParts(),p):defaultParts(); }
/* Material, walls and bulkheads together: what they make of the structural mass and of the build cost. */
function tankBuild(){ const p=curParts(), L=[tankMaterial(),TANK_WALLS[p.wall]||TANK_WALLS.stringer,TANK_DOMES[p.dome]||TANK_DOMES.separate]; return {sigma:L.reduce((a,q)=>a*q.sigmaMult,1),cost:L.reduce((a,q)=>a*q.costMult,1)}; }
const wallFits=(wall,tank)=>{ const w=TANK_WALLS[wall]; return !!w&&(!w.only||w.only.includes(tank)); };
function tankMaterial(){ return TANK_MATERIALS[curParts().tank]||TANK_MATERIALS.standard; }
function avionicsPart(){ return AVIONICS[curParts().avionics]||AVIONICS.basic; }
function fairingPart(){ return FAIRINGS[curParts().fairing]||FAIRINGS.standard; }
// extra lofted mass from parts (avionics always; fairing only on uncrewed flights, which use a capsule)
function partsExtraMass(m){ const crewed=!!(m&&m.crew>0); return avionicsPart().mass + (crewed?0:fairingPart().mass); }
// additive part build cost (fairing only on uncrewed)
function partsBuildCost(crewed){ return avionicsPart().cost + (crewed?0:fairingPart().cost); }
// BC3: per-stage geometry — diameter as a multiplier around the natural (volume-derived)
// size. Default 1.0 == today's shape AND mass (so balance is unchanged). Wider = stouter
// (more structural mass → less Δv, but +reliability); narrower = slender (lighter → more
// Δv, but −reliability). Length follows from propellant volume, so diameter is the lever.
const GEO_DIA_MIN=0.7, GEO_DIA_MAX=1.4;
const GEO_MASS_K=0.5;  // structural-mass sensitivity to diameter (0.7→0.85×, 1.4→1.20×)
const GEO_REL_K=0.06;  // reliability per stage per unit diameter deviation
function stageDia(st){ return clampA((st&&st.dia)||1, GEO_DIA_MIN, GEO_DIA_MAX); }
function geoStructMult(dia){ dia=dia||1; return clampA(1+GEO_MASS_K*(dia-1), 0.6, 1.6); }
function geoRelBonus(){ let s=0; for(const st of (state.stages||[])) s+=GEO_REL_K*(stageDia(st)-1); return clampA(s,-0.05,0.05); }

/* ---------- Mission architectures (how you get there is a strategy) ----------
   For supported missions, the player picks an architecture that reshapes the
   mission profile (which legs, which stage does them), the hardware (modules),
   the duration, and the risk. The rocket-equation engine already simulates any
   profile, so an architecture is just a profile/modules/days swap + a small
   reliability modifier — no new missions, but a deep strategic fork. */
const MISSION_ARCH = {
  luna_landing: [
    // CE3(c): the lunar architecture fork — a committed, mutually-exclusive company choice.
    // Each route demands a DIFFERENT enabling technology (lander vs heavy-lift vs rendezvous),
    // so your research focus (CE3b) decides which path is open and cheap. reqResearch gates which
    // architectures you may commit to; the base luna_landing mission is flyable once ANY is unlocked.
    {id:'lor', name:'Lunar Orbit Rendezvous', relMod:0, reqResearch:'lunar_lander', needs:'a dedicated lunar lander',
     blurb:'A dedicated two-stage lander descends while the transfer stage waits in orbit — the mass-efficient route Apollo took. Needs the lander, but the lightest propellant bill.',
     modules:['lv','transfer','lander','crew'],
     profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},
              {name:'Trans-Lunar Injection', dv:3120, by:'transfer'},
              {name:'Lunar Orbit Insertion', dv:900, by:'transfer'},
              {name:'Powered Descent', dv:1730, by:'descent', dropAfter:['descent'], alone:true},
              {name:'Ascent to Lunar Orbit', dv:1730, by:'ascent', dropAfter:['ascent'], alone:true},
              {name:'Trans-Earth Injection', dv:900, by:'transfer'}]},
    {id:'direct', name:'Direct Ascent', relMod:0.02, reqResearch:'heavy_lift_infrastructure', needs:'heavy-lift ground infrastructure',
     blurb:'No separate lander — the transfer stage carries the whole crew stack down to the surface and back. Far fewer separations (steadier reliability), but it must haul all the return propellant down and up: a brutal mass penalty demanding an enormous launcher.',
     modules:['lv','transfer','crew'],
     profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},
              {name:'Trans-Lunar Injection', dv:3120, by:'transfer'},
              {name:'Lunar Orbit Insertion', dv:900, by:'transfer'},
              {name:'Powered Descent', dv:1730, by:'transfer'},
              {name:'Ascent from Surface', dv:1730, by:'transfer'},
              {name:'Trans-Earth Injection', dv:900, by:'transfer'}]},
    {id:'eor', name:'Earth Orbit Rendezvous', relMod:-0.02, reqResearch:'orbital_assembly', days:12, needs:'orbital assembly & docking',
     blurb:'Assemble the lunar stack in Earth orbit from several smaller launches, then depart as one — the route for a company that mastered rendezvous instead of a giant rocket or a bespoke lander. A lander still descends (mass-efficient), but every docking is a chance to fail: more ops, more risk.',
     modules:['lv','transfer','lander','crew','assembly'],
     profile:[{name:'Ascent to LEO (assembled)', dv:9400, by:'lv'},
              {name:'Trans-Lunar Injection', dv:3120, by:'transfer'},
              {name:'Lunar Orbit Insertion', dv:900, by:'transfer'},
              {name:'Powered Descent', dv:1730, by:'descent', dropAfter:['descent'], alone:true},
              {name:'Ascent to Lunar Orbit', dv:1730, by:'ascent', dropAfter:['ascent'], alone:true},
              {name:'Trans-Earth Injection', dv:900, by:'transfer'}]},
  ],
  /* OV-B1b: the first is how it always flew; the second lands a robot you build. */
  sample_return: [
    {id:'orbit', name:'Bought-in sampler', relMod:0, blurb:'A partner\'s small lander does the work below. Your rocket goes to lunar orbit and brings the capsule home.'},
    {id:'lander', name:'Your own robot lander', relMod:0, payout:52, needs:'a lunar lander', reqResearch:'lunar_lander', blurb:'Build a robot lander, set it down on the Moon by radio and fly the sample home. Pays more, and more again for what it does down there.',
     modules:['lv','transfer','lander'],
     profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},
              {name:'Trans-Lunar Injection', dv:3120, by:'transfer'},
              {name:'Lunar Orbit Insertion', dv:900, by:'transfer'},
              {name:'Powered Descent', dv:1730, by:'descent', dropAfter:['descent'], alone:true},
              {name:'Ascent to Lunar Orbit', dv:1730, by:'ascent', dropAfter:['ascent'], alone:true},
              {name:'Trans-Earth Injection', dv:900, by:'transfer'}]}],
};
function missionArchList(id){ return MISSION_ARCH[id]||null; }
// ---------- CE3 slice (c): the lunar architecture fork — a committed, mutually-exclusive choice ----------
// luna_landing's three routes each demand a different enabling tech; you can only commit to one you've
// unlocked, the base mission is flyable once ANY is unlocked, and switching afterward (you've built a
// whole program around it) costs heavy capital + months — a genuine either/or, the one hard fork.
function lunarArchUnlocked(a){ return !!(a && (!a.reqResearch || (state.research && state.research[a.reqResearch]))); }
function anyLunarArchUnlocked(){ const l=missionArchList('luna_landing')||[]; return l.some(lunarArchUnlocked); }
function firstUnlockedLunarArch(){ const l=missionArchList('luna_landing')||[]; const a=l.find(lunarArchUnlocked); return a?a.id:(l[0]&&l[0].id)||null; }
function committedLunarArch(){ return state.lunarArch||null; }
const LUNAR_SWITCH_MONTHS=8;
function lunarSwitchCost(){ return round2(Math.max(20, (state.flights||0)*1.0 + 15)); } // re-architecting a lunar program is a major capital event
function canCommitLunarArch(id){
  const l=missionArchList('luna_landing')||[]; const a=l.find(x=>x.id===id);
  if(!a) return {ok:false,why:'unknown architecture'};
  if(!lunarArchUnlocked(a)) return {ok:false,why:`needs ${a.needs}`};
  if(state.lunarArch===id) return {ok:false,why:'already committed'};
  if(!state.lunarArch) return {ok:true, first:true};                       // first commitment is free
  if(state.money < lunarSwitchCost()) return {ok:false,why:`re-architecting costs ${fM(lunarSwitchCost())}`};
  return {ok:true, first:false};
}
function commitLunarArch(id){
  if(!guardOrdinaryAction('Mission architecture')) return false;
  const chk=canCommitLunarArch(id); if(!chk.ok) return;
  const a=(missionArchList('luna_landing')||[]).find(x=>x.id===id);
  if(chk.first){
    state.lunarArch=id;
    log('ok',`Lunar architecture committed: ${a.name}. Your whole lunar program is built around it now.`);
  }else{
    const cost=lunarSwitchCost();
    state.money=round2(state.money-cost); bookCash(-cost,'plan',`Lunar route: ${a.name}`); state.lunarArch=id;
    log('note',`Lunar program re-architected to ${a.name} — ${fM(cost)} and ${LUNAR_SWITCH_MONTHS} months of redesign.`);
    advance(LUNAR_SWITCH_MONTHS);
  }
  render();
}
// #89: does mission m need the tracking network at all, right now? Shared by missionTechMet (the
// real gate) and missionAdvisor (the explainer, render.js) so the two can never drift out of sync.
// Applies to deep-space EXPLORATION missions (.profile) that haven't been flown yet. Two exemptions:
//  - already-completed missions (grandfathered — nothing already earned gets taken away);
//  - module-delivery logistics runs (.deliverModule) to a base you already operate — those are
//    resupply, not an exploration first, and they never set state.completed, so without this exemption
//    they'd be permanently gated (and it's the wrong call besides: you built the base, DSN or no).
function needsTrackingNetwork(m){ return TRACKING_NETWORK_LIVE && !!(m && m.profile) && !m.deliverModule && !state.completed[m.id]; }
// the gate a player actually flies through: normal reqResearch, plus the luna_landing arch fork
function missionTechMet(m){
  if(!m) return false;
  if(m.reqResearch && !(state.research && state.research[m.reqResearch])) return false;
  if(m.reqSynergy && !synergyUnlocked(m.reqSynergy)) return false; // P8: cross-track synergy unlock
  // #89: MUST come before the luna_landing branch below — that branch returns early, and
  // luna_landing is itself a .profile mission, so inserting this after would silently bypass it.
  if(needsTrackingNetwork(m) && trackingStationCount()<1) return false;
  if(m.id==='luna_landing') return anyLunarArchUnlocked();
  return true;
}
function activeArchId(id){
  const list=missionArchList(id); if(!list) return null;
  if(id==='luna_landing') return committedLunarArch() || firstUnlockedLunarArch() || list[0].id; // committed fork (or first unlocked preview)
  return (state.architectures&&state.architectures[id]) || list[0].id;
}
function missionArchOf(id){ const list=missionArchList(id); if(!list) return null; const aid=activeArchId(id); return list.find(a=>a.id===aid)||list[0]; }
// the active mission as the player will actually fly it (base merged with the chosen architecture)
function missionWithArch(id){
  const base=missionById(id);
  if(!base) return base;
  const arch=missionArchOf(base.id);
  if(!arch) return withTrip(base); /* OV-C5.6: a Mars mission flies the trip that was chosen */
  return Object.assign({}, base, {profile:arch.profile||base.profile, modules:arch.modules||base.modules, days:arch.days!=null?arch.days:base.days, payout:arch.payout||base.payout, _arch:arch});
}
function curMission(){ return missionWithArch(state.activeMission); }
function setArchitecture(missionId, archId){
  if(!guardOrdinaryAction('Mission architecture')) return false;
  if(!missionArchList(missionId)) return;
  if(missionId==='luna_landing'){ commitLunarArch(archId); return; } // CE3(c): the lunar fork is a committed choice, not a free toggle
  const want=missionArchList(missionId).find(a=>a.id===archId); if(!want||want.reqResearch&&!state.research[want.reqResearch]) return;
  state.architectures=state.architectures||{}; state.architectures[missionId]=archId; render();
}

/* ---------- #3: Vehicle families (named lineages with heritage) ----------
   A family is a persistent, named saved design (OV-1 → OV-2 → OV-Heavy) that lives
   in state.vehicles, distinct from the live bench config. Flying the active family
   accrues heritage: reliability climbs as it proves itself, manufacturing knowledge
   makes it cheaper to build, milestones earn brand reputation, and a derived family
   inherits a fraction of its parent's experience. All bonuses are bounded so the
   existing reliability caps remain the ceiling. activeVehicle=null = an untracked
   one-off (the original behaviour, zero heritage). */
const FAM_REL_PER = 0.02, FAM_REL_CAP = 0.12;   // +rel per experience point, capped
const FAM_BUILD_PER = 0.03, FAM_BUILD_FLOOR = 0.70; // build-cost learning curve floor
const FAM_INHERIT = 0.4;                          // fraction of parent experience carried to a derived family
const FAM_EXP_CAP = 6;                            // experience contribution saturates here
const FAM_MILESTONES = [5,10,20];                 // successful-flight brand-rep milestones
function vehicleFamilies(){ return state.vehicles||(state.vehicles=[]); }
function retiredFamilies(){ return state.retiredVehicles||(state.retiredVehicles=[]); }
// Retired families stay resolvable: hulls already built under the name keep their record.
function familyById(fid){ return vehicleFamilies().find(f=>f.id===fid)||retiredFamilies().find(f=>f.id===fid); }
/* OV-C1.4: benefits follow the hardware, not the selected name.
   hardwareConfig is the canonical record of what flies: launch stages in order, strap-ons, structure, and the in-space
   and crew hardware this mission actually carries. Livery, names and unused bench settings never enter it.
   compareHardware reads a design against a family's registered configuration, which never moves, so repeated small
   edits cannot walk the family onto a different vehicle:
     same       identical hardware
     minor      tank loads within FAM_TANK_RANGE, small diameter trims, fairing choice — full heritage
     derivative anything larger on the same core stage — register it to carry FAM_INHERIT of the experience
     unrelated  a different core stage — nothing carries over
   The maiden premium has its own test, designArchKey: engines, stage order, strap-ons, modules and crew. Tanks, tank
   material, avionics and other fit-outs are not a new vehicle, so they cannot earn it again. */
const FAM_TANK_RANGE=0.15, FAM_DIA_RANGE=0.05;
function hardwareConfig(spec,m){
  spec=spec||{}; const parts=Object.assign(defaultParts(),spec.parts||{});
  const mods=(m&&m.profile&&m.modules)||[], lander=mods.includes('lander');
  const tank=t=>t?{eng:t.eng||null,count:t.count||1,prop:finiteRecordNumber(t.prop),dia:stageDia(t)}:null;
  const b=spec.boosters, crewed=!!(m&&m.crew>0);
  return {stages:(spec.stages||[]).map(tank), boosters:b&&b.count>0&&b.eng?tank(b):null,
    transfer:mods.includes('transfer')?tank(spec.transfer):null,
    descent:lander||mods.includes('descent')?tank(spec.descent):null,
    ascent:lander||mods.includes('ascent')?tank(spec.ascent):null,
    crewed, eclss:crewed?(spec.eclss||'open'):null, power:m&&m.profile?(spec.powerSource||'solar'):null,
    tank:parts.tank, ...(parts.wall!=='stringer'?{wall:parts.wall}:null), ...(parts.dome!=='separate'?{dome:parts.dome}:null), avionics:parts.avionics, fairing:crewed?null:parts.fairing, ...(parts.size&&!crewed?{size:plainRecord(parts.size)}:null), ...(parts.release&&!crewed?{release:parts.release}:null),
    recovery:!!spec.recovery, ...(spec.recovery&&spec.landBy?{landBy:{by:spec.landBy.by,keep:finiteRecordNumber(spec.landBy.keep)}}:null), engineOut:!!spec.engineOut};
}
function familyConfig(fam){ return (fam&&fam.config)||hardwareConfig(fam&&fam.spec,null); }
function designArchKey(c){
  const t=x=>x?x.eng+'x'+x.count:'-';
  return [c.stages.map(t).join('+'),t(c.boosters),t(c.transfer),t(c.descent),t(c.ascent),c.crewed?'crew':'uncrewed'].join('|');
}
function compareHardware(ref,cur){
  const minor=[], major=[], eng=t=>`${(ENGINES[t.eng]||{}).name||t.eng} ×${t.count}`;
  const unit=(label,a,b)=>{
    if(!a&&!b) return;
    if(!a||!b){ major.push(`${label} ${a?'removed':'added'}`); return; }
    if(a.eng!==b.eng||a.count!==b.count) major.push(`${label}: ${eng(a)} → ${eng(b)}`);
    const dp=b.prop-a.prop, frac=a.prop>0?Math.abs(dp)/a.prop:(dp?Infinity:0);
    if(frac>1e-6) (frac<=FAM_TANK_RANGE+1e-9?minor:major).push(`${label} propellant ${a.prop.toFixed(1)} → ${b.prop.toFixed(1)} t`);
    const dd=Math.abs(b.dia-a.dia);
    if(dd>1e-6) (dd<=FAM_DIA_RANGE+1e-9?minor:major).push(`${label} diameter ×${a.dia.toFixed(2)} → ×${b.dia.toFixed(2)}`);
  };
  for(let i=0;i<Math.max(ref.stages.length,cur.stages.length);i++) unit(`Stage ${i+1}`,ref.stages[i],cur.stages[i]);
  unit('Strap-ons',ref.boosters,cur.boosters); unit('Transfer stage',ref.transfer,cur.transfer);
  unit('Descent stage',ref.descent,cur.descent); unit('Ascent stage',ref.ascent,cur.ascent);
  if(ref.crewed!==cur.crewed) major.push(cur.crewed?'Crew systems added':'Crew systems removed');
  else if(ref.eclss!==cur.eclss) major.push('Life support changed');
  if(ref.power!==cur.power) major.push('Spacecraft power changed');
  if(ref.tank!==cur.tank) major.push('Tank material changed');
  if((ref.wall||'stringer')!==(cur.wall||'stringer')) major.push('Tank construction changed');
  if((ref.dome||'separate')!==(cur.dome||'separate')) major.push('Tank bulkheads changed');
  if(ref.avionics!==cur.avionics) major.push('Avionics changed');
  if(ref.recovery!==cur.recovery) major.push(`Recovery hardware ${cur.recovery?'added':'removed'}`);
  else if(cur.recovery){ const a=ref.landBy||{by:'legs',keep:.1}, b=cur.landBy||{by:'legs',keep:.1}; if(a.by!==b.by) major.push(`First stage comes back on ${b.by==='legs'?'legs':'parachutes'}`); else if(b.by==='legs'&&Math.abs(a.keep-b.keep)>.0005) minor.push(`Landing propellant ${(a.keep*100).toFixed(1)}% → ${(b.keep*100).toFixed(1)}%`); } // OV-E7b
  if(ref.engineOut!==cur.engineOut) major.push(`Engine-out fit ${cur.engineOut?'added':'removed'}`);
  if(ref.fairing!==cur.fairing&&ref.crewed===cur.crewed) minor.push('Fairing changed');
  else if(ref.crewed===cur.crewed&&JSON.stringify(ref.size||null)!==JSON.stringify(cur.size||null)) minor.push('Fairing size changed'); if(ref.crewed===cur.crewed&&(ref.release||null)!==(cur.release||null)) minor.push('Lander comes out another way');
  const a=ref.stages[0], b=cur.stages[0], sharedCore=!!a&&!!b&&a.eng===b.eng&&a.count===b.count;
  return {relation:major.length?(sharedCore?'derivative':'unrelated'):(minor.length?'minor':'same'), minor, major,
    core:sharedCore?eng(b)+' core stage':null};
}
// The family picked on the bench, whether or not the current design still qualifies as one.
function selectedFamily(){ return state.activeVehicle?familyById(state.activeVehicle):null; }
function familyFit(fam,spec,m){ return compareHardware(familyConfig(fam),hardwareConfig(spec,m)); }
function familyFitOk(fit){ return !!fit&&(fit.relation==='same'||fit.relation==='minor'); }
function familyForSpec(spec,m,config){ /* `config`: the hardware as ordered, once the job itself may be gone */
  const fam=spec&&spec.activeVehicle?familyById(spec.activeVehicle):null;
  return fam&&familyFitOk(compareHardware(familyConfig(fam),config||hardwareConfig(spec,m)))?fam:null;
}
// The family this design flies, builds and is paid as: null for a one-off or a design outside the family's range.
function activeFamily(m){ return state.activeVehicle?familyForSpec(state,m||curMission()):null; }
function inheritedExperience(parent,fit){ return parent&&fit&&fit.relation!=='unrelated'?Math.floor(FAM_INHERIT*familyExperience(parent)):0; }
// Awarded once per architecture. Any earlier flight of it, tracked or not, uses up the novelty.
function maidenEligible(m,fam=activeFamily(m)){
  const flown=state.flownArchs||{}; /* OV-C4.2: a company's very first rocket is not a new design, because there is no old one */
  return !!fam&&!fam.flights&&Object.keys(flown).length>0&&!flown[designArchKey(hardwareConfig(state,m))];
}
function familyExperience(fam){ return fam?Math.min(FAM_EXP_CAP,(fam.successes||0)+(fam.inherited||0)):0; }
function familyRelBonus(fam){ return Math.min(FAM_REL_CAP, FAM_REL_PER*familyExperience(fam)); }
function familyBuildMult(fam){ return fam?Math.max(FAM_BUILD_FLOOR, 1-FAM_BUILD_PER*(fam.successes||0)):1; }
function familySuccessRate(fam){ return (fam&&fam.flights>0)?Math.round(100*(fam.successes||0)/fam.flights):null; }
function nextFamilyName(){
  let n=1; const taken=new Set([...vehicleFamilies(),...retiredFamilies()].map(f=>f.name));
  while(taken.has('OV-'+n)) n++;
  return 'OV-'+n;
}
function benchSpecSnapshot(){ const s=fullBenchSnapshot(); delete s.livery; return s; }
function saveAsFamily(){
  if(!guardOrdinaryAction('Vehicle-family registration')) return false;
  const m=curMission(), config=hardwareConfig(state,m), selected=selectedFamily();
  const isSame=f=>compareHardware(familyConfig(f),config).relation==='same';
  // One record per configuration: registering it again returns to that record, retired ones included.
  const existing=selected&&isSame(selected)?selected:(vehicleFamilies().find(isSame)||retiredFamilies().find(isSame));
  if(existing){
    const reopened=retiredFamilies().includes(existing);
    if(reopened){ state.retiredVehicles=retiredFamilies().filter(f=>f!==existing); vehicleFamilies().push(existing); recordEvent('rocket','note',`${existing.name} back in service.`,[aboutProduct(existing.id)]); }
    state.activeVehicle=existing.id; adoptOneOffs(existing);
    log('info',`This is already ${existing.name}${reopened?', now back in service':''}. Its record of ${existing.flights||0} flight${existing.flights===1?'':'s'} and ${existing.losses||0} loss${existing.losses===1?'':'es'} stands.`);
    render(); return existing;
  }
  const fit=selected?compareHardware(familyConfig(selected),config):null;
  const parent=fit&&fit.relation!=='unrelated'?selected:null;
  const fam=makeFamilyRecord({ id:'veh_'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),
    name:nextFamilyName(), born:dateStr(), parentId:parent?parent.id:null,
    inherited:inheritedExperience(parent,fit),
    flights:0, successes:0, losses:0, spec:benchSpecSnapshot(), config, revisions:[{n:1,born:absDay(),config}] });
  vehicleFamilies().push(fam); const adopted=adoptOneOffs(fam);
  recordEvent('rocket','note',`${fam.name} registered${parent?`, developed from ${parent.name}`:''}.`,[aboutProduct(fam.id),parent&&aboutProduct(parent.id,'came before')]);
  state.activeVehicle=fam.id;
  log('info',`New vehicle family registered: ${fam.name}${parent?` (derived from ${parent.name}, inheriting ${fam.inherited} flights of heritage from the ${fit.core})`:''}.${adopted?` The ${adopted===1?'flight':`${adopted} flights`} this rocket has already made count${adopted===1?'s':''} toward its record.`:''} Heritage will build as it flies.`);
  render(); return fam;
}
function loadFamily(fid){
  if(!guardOrdinaryAction('Vehicle redesign')) return false;
  const fam=familyById(fid); if(!fam) return;
  applyFullSnapshot(fam.spec);
  state.activeVehicle=fid;
  render();
}
function retireFamily(fid){
  if(!guardOrdinaryAction('Vehicle-family registry')) return false;
  const fam=vehicleFamilies().find(f=>f.id===fid); if(!fam) return;
  state.vehicles=vehicleFamilies().filter(f=>f.id!==fid);
  retiredFamilies().push(fam); // the record outlives production: failures and lineage are not erased
  if(state.activeVehicle===fid) state.activeVehicle=null;
  recordEvent('rocket','note',`${fam.name} retired after ${fam.flights||0} flight${fam.flights===1?'':'s'}, ${fam.successes||0} of them successful.`,[aboutProduct(fam.id)]);
  log('info',`${fam.name} retired from the fleet after ${fam.flights} flight${fam.flights===1?'':'s'}.`);
  render();
}
// Saved designs (blueprints): the FULL bench configuration — stages (incl. per-stage
// diameter), boosters, in-space stages, ECLSS, power, recovery, plus the BC livery & parts —
// captured to a named slot and reloadable, independent of the family/heritage system.
function blueprints(){ return state.blueprints||(state.blueprints=[]); }
function fullBenchSnapshot(){
  return JSON.parse(JSON.stringify({
    stages:state.stages, boosters:state.boosters, transfer:state.transfer, descent:state.descent, ascent:state.ascent,
    eclss:state.eclss, powerSource:state.powerSource, recovery:state.recovery, landBy:state.landBy||null, engineOut:!!state.engineOut,
    livery:curLivery(), parts:curParts(), outside:state.outside||null, capsule:state.capsule||null
  }));
}
function applyFullSnapshot(s){
  if(!s) return;
  if(s.stages){ state.stages=JSON.parse(JSON.stringify(s.stages)); state.outside=s.outside?plainRecord(s.outside):null; } // OV-B2: the parts belong to those stages
  if(s.boosters) state.boosters=JSON.parse(JSON.stringify(s.boosters));
  if(s.transfer) state.transfer=JSON.parse(JSON.stringify(s.transfer));
  if(s.descent) state.descent=JSON.parse(JSON.stringify(s.descent));
  if(s.ascent) state.ascent=JSON.parse(JSON.stringify(s.ascent));
  if(s.eclss) state.eclss=s.eclss; if('capsule' in s) state.capsule=s.capsule?plainRecord(s.capsule):null;
  if(s.powerSource) state.powerSource=s.powerSource;
  if(typeof s.recovery==='boolean') state.recovery=s.recovery; if('landBy' in s) state.landBy=s.landBy?plainRecord(s.landBy):null;
  if(typeof s.engineOut==='boolean') state.engineOut=s.engineOut;
  if(s.livery) state.livery=Object.assign(defaultLivery(), s.livery);
  if(s.parts) state.parts=Object.assign(defaultParts(), s.parts);
}
function blueprintSummary(){
  const eng=state.stages.reduce((a,s)=>a+s.count,0);
  return `${state.stages.length} stage${state.stages.length>1?'s':''} · ${eng} eng${boostersFitted()?` · ${state.boosters.count} bstr`:''}`;
}
function saveBlueprint(){
  if(!guardOrdinaryAction('Saved designs')) return false;
  const inp=$('bpName'); let name=((inp&&inp.value)||'').trim();
  if(!name) name='Design '+(blueprints().length+1);
  const bp={ id:'bp_'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),
    name:name.slice(0,28), born:dateStr(), summary:blueprintSummary(), spec:fullBenchSnapshot() };
  blueprints().push(bp);
  log('info',`Design saved: ${bp.name}.`);
  render();
}
function loadBlueprint(id){
  if(!guardOrdinaryAction('Vehicle redesign')) return false;
  const bp=blueprints().find(b=>b.id===id); if(!bp) return;
  benchTakeOver(); applyFullSnapshot(bp.spec);
  log('info',`Design loaded: ${bp.name}.`);
  render();
}
function deleteBlueprint(id){
  if(!guardOrdinaryAction('Saved designs')) return false;
  const bp=blueprints().find(b=>b.id===id);
  state.blueprints=blueprints().filter(b=>b.id!==id);
  if(bp) log('info',`Design deleted: ${bp.name}.`);
  render();
}

const RESEARCH = [
  {id:'kerosene', track:'propulsion', eraMin:0,     name:'Kerosene Propulsion',           cost:2.0, months:3, req:[],          effect:{engines:['kerolox_mk1','kerolox_le']}, desc:'Unlocks the Rocketdyne S-3D (600 kN) and the LR89 (726 kN, dearer) — more thrust and Isp than alcohol/LOX.<span class="hist"><span class="context-label">CONTEXT</span>↳ Refined kerosene (RP-1) replaced the V-2\'s alcohol in Rocketdyne\'s Atlas and Thor engines.</span>'},
  {id:'vac_upper', track:'propulsion', eraMin:1,    name:'Vacuum-Optimized Upper Stage',  cost:2.5, months:3, req:[],          effect:{engine:'vernier_v'},   desc:'Unlocks the Bell XLR81-BA-7, the Agena upper-stage engine (Isp 293 s in vacuum). UDMH and nitric acid are hypergolic and storable: no igniter, no boil-off.<span class="hist"><span class="context-label">CONTEXT</span>↳ Restartable vacuum stages like the Agena turned launchers into orbit-and-beyond vehicles.</span>'},
  {id:'sustainer', track:'propulsion', eraMin:1,    name:'Altitude-Optimized Sustainer',         cost:3.0, months:4, req:['turbopump'],effect:{engine:'kerolox_mk2'}, desc:'Unlocks the Rocketdyne LR105, the Atlas sustainer: a 25:1 nozzle for a vacuum Isp of 316 s, at the price of sea-level thrust. An upper stage, or a core beside boosters.<span class="hist"><span class="context-label">CONTEXT</span>↳ Atlas\'s sustainer kept firing to orbit after the boosters dropped away — &ldquo;stage-and-a-half.&rdquo;</span>'},
  {id:'nitric_acid', track:'propellants', eraMin:0, name:'Hypergolic Nitric-Acid Propellants', cost:1.5, months:2, req:[], effect:{engines:['corporal']}, desc:'Unlocks the JPL Corporal E: pressure-fed, and RFNA lights aniline on contact, so it needs neither turbopump nor igniter. Low Isp, toxic and corrosive, but storable.<span class="hist"><span class="context-label">CONTEXT</span>↳ Frank Malina\'s group at Caltech found the pair in 1940. The WAC Corporal passed 70 km in 1945.</span>'},
  {id:'alcohol_boosters', track:'propellants', eraMin:0, name:'Film-Cooled Alcohol Engines', cost:1.5, months:2, req:[], effect:{engines:['redstone_a7']}, desc:'Unlocks the Rocketdyne A-7: the V-2 engine redesigned around one flat injector and film cooling. Half again the thrust for two thirds of the mass.<span class="hist"><span class="context-label">CONTEXT</span>↳ It powered the Redstone missile and, in 1961, Alan Shepard\'s Mercury flight.</span>'},
  {id:'peroxide_engines', track:'propellants', eraMin:0, name:'High-Test Peroxide Engines', cost:2.5, months:3, req:['alcohol_boosters'], effect:{engines:['gamma2','gamma8']}, desc:'Unlocks the Gamma 2 and Gamma 8. 85% hydrogen peroxide is dense, not cryogenic, and decomposes on a silver catalyst into steam hot enough to light the kerosene. Modest Isp, very high reliability.<span class="hist"><span class="context-label">CONTEXT</span>↳ Black Knight flew 22 times on Gammas. Black Arrow orbited Prospero in 1971.</span>'},
  {id:'udmh_lox', track:'propellants', eraMin:1, name:'UDMH/LOX Engines', cost:3.5, months:4, req:['vac_upper'], effect:{engines:['rd119']}, desc:'Unlocks the RD-119, a small upper-stage engine with a very long nozzle and a vacuum Isp of 352 s, the best of its day without liquid hydrogen.<span class="hist"><span class="context-label">CONTEXT</span>↳ It flew on the second stage of Kosmos-2 from 1961.</span>'},
  {id:'hydrazine_catalyst', gate:'New RCS propellant: hydrazine.', track:'propellants', eraMin:1, name:'Catalytic Hydrazine Thrusters', cost:2.5, months:3, req:['peroxide_engines'], effect:{}, desc:'Opens hydrazine as a monopropellant for the small jets of capsules, landers and ships of your own: Isp 230 s from one tank and one valve, and it keeps for decades. Toxic.<span class="hist"><span class="context-label">CONTEXT</span>↳ Shell 405, an iridium catalyst of 1964, lights it again and again without an igniter. Both Voyagers still steer on hydrazine.</span>'},
  {id:'green_monoprop', gate:'New RCS propellant: ASCENT.', track:'propellants', eraMin:4, name:'Green Monopropellants', cost:4.0, months:4, req:['hydrazine_catalyst'], effect:{}, desc:'Opens ASCENT for the small jets: 40% denser than hydrazine, a little more Isp, and no protective suits at loading.<span class="hist"><span class="context-label">CONTEXT</span>↳ The Swedish satellite Prisma flew its relative LMP-103S in 2010. ASCENT flew on NASA\'s Green Propellant Infusion Mission in 2019.</span>'},
  {id:'nitrogen_tetroxide', track:'propellants', eraMin:2, name:'Nitrogen Tetroxide & Aerozine 50', cost:5.0, months:5, req:['hypergolic','turbopump'], effect:{engines:['lr87','lr91']}, desc:'Unlocks the Titan II engines: LR87 for the first stage and LR91 for the second. Storable and hypergolic with pump-fed thrust, so a vehicle can stand loaded for months.<span class="hist"><span class="context-label">CONTEXT</span>↳ Titan II stood loaded in its silo and launched all ten crewed Gemini flights.</span>'},
  {id:'storable_staged', track:'propellants', eraMin:2, name:'Storable Staged Combustion', cost:6.5, months:7, req:['nitrogen_tetroxide','chamber_pressure'], effect:{engines:['rd253']}, desc:'Unlocks the RD-253: UDMH and N₂O₄ in an oxidizer-rich staged-combustion cycle at 147 bar. First-stage Isp of 285 s at sea level from storable propellants.<span class="hist"><span class="context-label">CONTEXT</span>↳ Six of them have lifted every Proton since 1965.</span>'},
  {id:'clustered_chambers', track:'propulsion', eraMin:1, name:'Multi-Chamber Engines', cost:3.5, months:4, req:['turbopump'], effect:{engines:['rd107','rd0110']}, desc:'Unlocks the RD-107 (first stage) and RD-0110 (upper stage). One turbopump feeds four small chambers, which avoids the combustion instability of a single large one.<span class="hist"><span class="context-label">CONTEXT</span>↳ Valentin Glushko\'s RD-107 launched Sputnik and Gagarin. Its descendants still launch Soyuz.</span>'},
  {id:'ox_rich_staged', track:'propulsion', eraMin:3, name:'Oxidizer-Rich Staged Combustion', cost:7.0, months:8, req:['chamber_pressure','storable_staged'], effect:{engines:['nk33','rd180']}, desc:'Unlocks the NK-33 and RD-180. All the turbine gas goes through the main chamber, so nothing is dumped overboard. It needs alloys and coatings that survive hot oxygen.<span class="hist"><span class="context-label">CONTEXT</span>↳ Built for the Soviet N1F Moon rocket. American engineers doubted it until they tested one in 1995.</span>'},
  {id:'fuel_rich_staged', track:'propulsion', eraMin:3, name:'Fuel-Rich Staged Combustion', cost:8.0, months:9, req:['expander_cycle','chamber_pressure'], effect:{engines:['rs25']}, desc:'Unlocks the RS-25: hydrogen at 206 bar, from the pad to orbit on one nozzle, and built to fly again. Very dear.<span class="hist"><span class="context-label">CONTEXT</span>↳ Three of them flew on every Space Shuttle, and four fly on SLS.</span>'},
  {id:'low_cost_engines', track:'propulsion', eraMin:4, name:'Design-to-Cost Gas-Generator Engines', cost:5.0, months:5, req:['chamber_pressure','cad_manufacturing'], effect:{engines:['merlin1d','rs68']}, desc:'Unlocks the Merlin 1D and RS-68. Fewer parts and simple cycles: a little Isp given up for much lower cost.<span class="hist"><span class="context-label">CONTEXT</span>↳ The RS-68 has 80% fewer parts than the RS-25. Nine Merlins lift each Falcon 9.</span>'},
  {id:'machined_walls', gate:'New tank construction: orthogrid (waffle).', track:'structures', eraMin:1, name:'Integrally Machined Tank Walls', cost:3.0, months:4, req:['alloy_tanks'], effect:{}, desc:'Mill square pockets out of thick plate, so that skin and stiffeners are one piece.<span class="hist"><span class="context-label">CONTEXT</span>↳ The S-IVB stage of Saturn V had waffle-pattern walls.</span>'},
  {id:'common_bulkhead', gate:'New tank bulkheads: one common dome.', track:'structures', eraMin:2, name:'Common Bulkheads', cost:4.0, months:5, req:['machined_walls'], effect:{}, desc:'One insulated sandwich dome between fuel and oxidizer replaces two domes and the intertank.<span class="hist"><span class="context-label">CONTEXT</span>↳ The S-II stage kept oxygen at −183 °C and hydrogen at −253 °C on either side of one.</span>'},
  {id:'isogrid_walls', gate:'New tank construction: isogrid.', track:'structures', eraMin:3, name:'Isogrid Structures', cost:5.0, months:5, req:['machined_walls'], effect:{}, desc:'Triangular pockets make a wall equally stiff in every direction, and lighter than stringers.<span class="hist"><span class="context-label">CONTEXT</span>↳ McDonnell Douglas worked it out for NASA and built Delta tanks with it in the 1970s.</span>'},
  {id:'alloy_tanks', track:'structures', eraMin:0,  name:'Welded Alloy Tanks',            cost:2.0, months:3, req:[],          effect:{sigma:0.09},           desc:'Lowers σ from 0.12 to 0.09. Lighter tanks, better mass ratio.<span class="hist"><span class="context-label">CONTEXT</span>↳ Welded aluminium alloy replaced the heavy riveted steel of the earliest airframes.</span>'},
  {id:'balloon_tanks', gate:'New tank construction: pressure-stabilized steel.', track:'structures', eraMin:1,name:'Pressure-Stabilized (Balloon) Tanks',       cost:3.0, months:3, req:['alloy_tanks'],effect:{sigma:0.07},        desc:'Lowers σ to 0.07. The mass-ratio edge that makes orbit reachable.<span class="hist"><span class="context-label">CONTEXT</span>↳ Atlas used pressure-stabilized stainless &ldquo;balloon&rdquo; tanks so thin they\'d crumple unless kept inflated.</span>'},
  {id:'test_program', track:'testing', eraMin:0, name:'Static Fire Test Program',      cost:1.5, months:2, req:[],          effect:{reliability:0.08},     desc:'Establish the engineering, instrumentation, and procedures for systematic ground testing: a permanent +8% launch reliability. This research program is separate from the one-off $0.35M Bench static fire action on the Design Bench.<span class="hist"><span class="context-label">CONTEXT</span>↳ Test stands from Peenemünde to Santa Susana turned ground explosions into flight reliability.</span>'},
  {id:'composite_isogrid_structures', track:'structures', eraMin:3, name:'Composite Structures &amp; Friction-Stir Welding', cost:6.5, months:6, req:['balloon_tanks'], effect:{sigma:0.050}, desc:'Machined isogrid panels and filament-wound composite tanks push mass ratio hard, and solid-state friction-stir welds make the joins both lighter and stronger. Lowers σ to 0.050 — the last big gain chemistry can give you.<span class="hist"><span class="context-label">CONTEXT</span>↳ Saturn used machined isogrid before later stages and fairings went to carbon-fibre composites; friction stir welding gave modern launch tanks their light, defect-free seams.</span>'},
  {id:'flight_qualification', option:'Unlocks the uncrewed test-flight campaign (+12% for one flight, $2.5M, 3 mo).', track:'testing', eraMin:1, name:'Flight Instrumentation &amp; Qualification', cost:3.5, months:4, req:['test_program'], effect:{reliability:0.07}, desc:'Dense sensor suites and downlinked telemetry turn every flight into data you can act on, while shake tables and acoustic chambers qualify the vehicle against launch loads before it ever flies. +7% reliability.<span class="hist"><span class="context-label">CONTEXT</span>↳ Heavily instrumented early flights let engineers trace failures to a single valve or weld — the brutal acoustic environment of liftoff has killed more hardware than vacuum ever has, and qualification testing tames it.</span>'},
  {id:'qa_program', track:'testing', eraMin:1, name:'Quality-Assurance Program', cost:2.5, months:3, req:['test_program'], effect:{reliability:0.05}, desc:'Inspection, traceability, and process control across the whole build — catching defects on the bench instead of on the pad. +5% reliability.<span class="hist"><span class="context-label">CONTEXT</span>↳ Apollo-era QA traced every part to its lot and operator; process discipline, not heroics, is what made crewed flight survivable.</span>'},
  {id:'redundant_avionics', option:'Unlocks engine-out capability on first stages with 3+ engines (survive losing one).', track:'guidance', eraMin:3, name:'Redundant Flight Avionics', cost:3.5, months:4, req:['qa_program'], effect:{reliability:0.05}, desc:'Triple-redundant flight computers that vote out a failed unit mid-ascent, so a single fault no longer loses the vehicle. +5% reliability.<span class="hist"><span class="context-label">CONTEXT</span>↳ The Shuttle flew four identical computers voting in lockstep plus a fifth on independent software — fault tolerance as doctrine.</span>'},
  {id:'heavy_booster', track:'propulsion', eraMin:2,name:'Heavy Booster',                 cost:4.0, months:5, req:['sustainer','turbopump','engine_test_stands'],   effect:{engine:'kerolox_mk3'}, desc:'Unlocks the Rocketdyne H-1 — the lift needed to put crew and life support into orbit.<span class="hist"><span class="context-label">CONTEXT</span>↳ The high-thrust machines that first lifted people: Atlas for Mercury, the clustered R-7 for Vostok.</span>'},
  {id:'strapon_integration', track:'propulsion', eraMin:2, name:'Strap-on Booster Integration', cost:3.5, months:4, req:['turbopump'], effect:{}, desc:'Structural attach points, separation ordnance and combined-thrust guidance to clamp strap-on boosters around a core stage — extra liftoff thrust and a Δv kick without redesigning the core. <b>Unlocks the Boosters card on the design bench.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Strap-on boosters — from the Titan III to Atlas V, Ariane and the Delta IV Heavy — are how a core stage is scaled up without a clean-sheet vehicle.</span>'},
  {id:'solid_propellant', track:'propulsion', eraMin:0, name:'Solid Propellant Casting', cost:1.5, months:2, req:[], effect:{engines:['solid_castor','solid_scout']}, desc:'Cast composite solid grains, igniters and ablative nozzles — motors with no turbopumps to fail, ready to fire after years in storage. High thrust and dead-simple, but low Isp and no throttle or shutdown once lit. <b>Unlocks the Castor strap-on motor and the Scout-class solid stage.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ From JATO bottles to the all-solid Scout and the Minuteman ICBM, cast solids are the simplest path to high thrust.</span>'},
  {id:'segmented_srb', track:'propulsion', eraMin:2, name:'Segmented Solid Motors', cost:4.5, months:5, req:['solid_propellant'], effect:{engine:'solid_srb'}, desc:'Field-jointed segmented casings let a solid motor scale to enormous thrust — the heavy-lift strap-on that augments a liquid core off the pad. <b>Unlocks the Segmented Solid Booster.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ The Space Shuttle SRBs, Ariane 5 EAP and Titan III UA1205 were segmented solids — the most powerful boosters ever flown. Their field joints are also what doomed Challenger.</span>'},
  {id:'propulsive_landing', track:'reuse', eraMin:4, name:'Propulsive Landing & Recovery', cost:5.0, months:6, req:['kerosene','heavy_booster'], effect:{unlock:'recovery'}, desc:'Landing legs, grid fins, and a reserved propellant margin let the first stage fly itself back instead of being thrown away. Choose how much propellant the first stage holds back: it is not burned on the way up, so the rocket carries less. A stage that comes home is refitted for the next order, far cheaper and sooner than a new one.<span class="hist"><span class="context-label">CONTEXT</span>↳ Reusing the most expensive part of the rocket — the booster — is what finally bent the launch-cost curve downward.</span>'},
  {id:'crew_capsule', track:'crew', eraMin:1, name:'Pressurized Crew Capsule',      cost:3.0, months:4, req:[],              effect:{unlock:'crew'},        desc:'Pressure vessel, heat shield, parachutes. Enables crewed missions.<span class="hist"><span class="context-label">CONTEXT</span>↳ Mercury and Vostok — blunt-body capsules with ablative heat shields and parachute recovery.</span>'},
  {id:'launch_escape', track:'crew', eraMin:1,name:'Launch Escape System',          cost:2.5, months:3, req:['crew_capsule'],effect:{unlock:'les'},         desc:'Abort tower (+0.3 t). Crew survive a launch failure instead of being lost with the vehicle.<span class="hist"><span class="context-label">CONTEXT</span>↳ In 1983 a Soyuz escape tower pulled its two crew clear of a rocket exploding on the pad.</span>'},
  {id:'eclss_partial', track:'crew', eraMin:2,name:'CO₂ &amp; Water Recovery',          cost:3.0, months:4, req:['crew_capsule'],effect:{unlock:'eclss'},       desc:'Scrub CO₂, recycle water: 60% consumable recovery. Pays off on multi-day missions.<span class="hist"><span class="context-label">CONTEXT</span>↳ Gemini and Apollo scrubbed CO₂ with lithium-hydroxide canisters and carried their water.</span>'},
  {id:'eclss_closed', track:'crew', eraMin:3, name:'Closed-Loop ECLSS',             cost:4.5, months:5, req:['eclss_partial'],effect:{unlock:'eclss'},       desc:'90% recovery plus its own power — heavy. Only worth it on very long missions (foreshadows deep space).<span class="hist"><span class="context-label">CONTEXT</span>↳ Mir and the ISS recover most of their water and oxygen to sustain months-long stays.</span>'},
  {id:'hypergolic', track:'propulsion', eraMin:1,   name:'Storable Hypergolic Propulsion',cost:3.5, months:4, req:['vac_upper'],     effect:{engine:'hyper_storable'},desc:'Unlocks the AJ10-137 (Aerozine 50/N₂O₄) — a restartable, storable, pressure-fed engine (Isp 314 s) ideal for transfer stages and landers that must coast for days then reignite.<span class="hist"><span class="context-label">CONTEXT</span>↳ Aerozine-50/N₂O₄ powered the Apollo service and lunar modules: storable, hypergolic, restart-on-demand.</span>'},
  {id:'cryo_upper', track:'propulsion', eraMin:2,   name:'Cryogenic Hydrogen Upper Stage',cost:4.0, months:5, req:['vac_upper'],     effect:{engines:['hydrolox_up','hydrolox_rl10']},  desc:'Unlocks the Rocketdyne J-2 (high-thrust) and the RL10A-3-3A (small, very high Isp) LH₂/LOX upper-stage engines (Isp 421 and 444 s), the energy to throw heavy payloads to orbit and beyond. (Cryogenic: boils off over long coasts.)<span class="hist"><span class="context-label">CONTEXT</span>↳ The hydrogen-fuelled Centaur and Saturn\'s S-IVB gave deep-space launch its decisive edge.</span>'},
  {id:'deep_space', track:'deepspace', eraMin:2,   name:'Lunar Trajectory &amp; Deep-Space Tracking',cost:4.0, months:5, req:['digital_computer','sustainer'],effect:{unlock:'lunar'},desc:'Trajectory design and a tracking network — enough to navigate to the Moon and back. Unlocks cislunar missions. (Navigation, not lift: the Moon-bound Δv still comes from the vehicle you build — a heavy booster is wanted, not required, here.)<span class="hist"><span class="context-label">CONTEXT</span>↳ NASA\'s Deep Space Network and Apollo\'s guidance computers turned a quarter-million-mile shot into routine.</span>'},
  {id:'lunar_lander', track:'deepspace', eraMin:2, name:'Lunar Lander (Descent &amp; Ascent)', cost:6.0, months:7, req:['deep_space','hypergolic'], effect:{unlock:'lander'}, desc:'A two-stage lander: a descent stage for the powered landing, left on the surface, and a separate ascent stage to return to orbit. Unlocks Lunar Landing.<span class="hist"><span class="context-label">CONTEXT</span>↳ The Apollo Lunar Module flew as two stages — Eagle\'s descent stage is still on the Sea of Tranquility.</span>'},
  {id:'super_heavy', track:'propulsion', eraMin:2,  name:'Rocketdyne F-1 Engine Development',  cost:7.0, months:8, req:['lunar_lander','chamber_pressure'], effect:{engine:'f1_class'}, desc:'A first-stage engine an order of magnitude beyond anything before it (6.8 MN thrust). The lander\'s mass — lifted, carried to the Moon, and lowered to the surface — demands a booster this size.<span class="hist"><span class="context-label">CONTEXT</span>↳ Five F-1 engines powered the Saturn V\'s first stage, still the most powerful rocket ever flown.</span>'},
  {id:'mars_traj', track:'deepspace', eraMin:2,    name:'Mars Transfer Trajectory Planning', cost:6.5, months:7, req:['deep_space'], sciCost:18, effect:{unlock:'mars'}, desc:'Interplanetary navigation for Hohmann-class transfers to Mars. Launch windows open roughly every 26 months — miss one and you wait for the next.<span class="hist"><span class="context-label">CONTEXT</span>↳ Mariner and Viking proved the trajectories; the synodic period of Earth and Mars sets the rhythm ever since.</span>'},
  {id:'orbital_depot', track:'refueling', eraMin:2,name:'Orbital Propellant Depot',       cost:5.5, months:6, req:['deep_space'], effect:{unlock:'depot'}, desc:'A propellant tank farm in LEO. Tanker Run contracts deposit fuel into it; any mission\'s transfer stage can then top off from the depot instead of carrying that propellant up from Earth.<span class="hist"><span class="context-label">CONTEXT</span>↳ Depot-based architectures let a transfer stage launch nearly empty and fill up in orbit — the key to breaking the rocket equation\'s compounding.</span>'},
  {id:'lunar_isru', track:'refueling', eraMin:3,   name:'Lunar ISRU (Water → LOX/LH₂)',   cost:6.0, months:7, req:[], reqMissionDone:'luna_landing', effect:{unlock:'isru_moon'}, desc:'Polar water ice, electrolyzed into liquid oxygen and hydrogen at a surface plant. Once established, your lander\'s ascent stage refuels on the Moon — that propellant no longer has to be launched from Earth.<span class="hist"><span class="context-label">CONTEXT</span>↳ Permanently shadowed craters at the lunar poles hold water ice — the resource every lunar architecture since Apollo has wanted to reach.</span>'},
  {id:'mars_isru', track:'refueling', eraMin:4,    name:'Mars ISRU (Sabatier Methalox)',  cost:7.5, months:8, req:[], reqMissionDone:'mars_orbit', effect:{unlock:'isru_mars'}, desc:'Atmospheric CO₂ plus water ice, run through the Sabatier reaction, yields methane and oxygen on the Martian surface. The return propellant for Trans-Earth Injection is made on Mars, not carried there.<span class="hist"><span class="context-label">CONTEXT</span>↳ Sabatier-process ISRU is the linchpin of every serious Mars architecture — making the return fuel on-site instead of hauling it from Earth.</span>'},
  {id:'nuclear_thermal', track:'nuclear', eraMin:3, name:'Nuclear Thermal Propulsion (NERVA)', cost:9.0, months:10, req:['cryo_upper','deep_space'], sciCost:30, effect:{engine:'ntr_nerva'}, desc:'A solid-core reactor heats liquid hydrogen to ~825 s Isp — roughly double the best chemical upper stage. Unlocks the NERVA transfer engine, the key to the high-Δv burns the outer system demands.<span class="hist"><span class="context-label">CONTEXT</span>↳ The NERVA program ground-tested flight-class nuclear-thermal engines through the late 1960s before cancellation in 1973.</span>'},
  {id:'nuclear_electric', track:'nuclear', eraMin:4, name:'Nuclear-Electric Propulsion', cost:12.0, months:12, req:['nuclear_thermal'], sciCost:45, effect:{engine:'nep_snap'}, desc:'A reactor-driven electric thruster: ~3,000 s Isp at minuscule thrust. Burns measured in months, not minutes — but the mass ratio it buys makes the deep outer system reachable. Unlocks the SNAP-derived NEP transfer engine.<span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ SNAP reactors flew in the 1960s; nuclear-electric remains the leading concept for crewed outer-planet transfer.</span>'},
  {id:'rad_shielding', track:'deepspace', eraMin:4, name:'Deep-Space Radiation Shielding', cost:6.0, months:6, req:['nuclear_thermal'], sciCost:24, effect:{unlock:'rad_shield'}, desc:'Storm shelters and hydrogen-rich shielding to keep crews alive through Jovian radiation and multi-year cruises. Required for any crewed Jupiter mission.<span class="hist"><span class="context-label">CONTEXT</span>↳ Jupiter\'s magnetosphere is the harshest radiation environment in the Solar System short of the Sun itself.</span>'},
  {id:'belt_volatiles', track:'refueling', eraMin:5, name:'Belt Volatiles ISRU', cost:8.0, months:9, req:['nuclear_thermal'], reqMissionDone:'belt_mining', effect:{unlock:'isru_belt'}, desc:'Water and volatiles mined from carbonaceous asteroids, cracked into hydrogen/oxygen propellant at the claim. Once established, the Belt return burn (Trans-Earth Injection) is fuelled on-site instead of hauled from Earth.<span class="hist"><span class="context-label">CONTEXT</span>↳ C-type asteroids are up to ~10% water by mass — the propellant depots of a spacefaring economy.</span>'},
  {id:'orbital_assembly', track:'assembly', eraMin:2, name:'Orbital Assembly &amp; Docking', cost:5.0, months:6, req:['deep_space'], effect:{unlock:'assembly'}, desc:'Rendezvous and docking, plus the structures and procedures to mate modules in orbit. Lets you launch a heavy in-space stack (transfer stage, lander) on separate flights and assemble it in LEO — so no single rocket has to lift the whole thing. An alternative to brute-force heavy lift.<span class="hist"><span class="context-label">CONTEXT</span>↑ From Gemini’s first dockings to the on-orbit assembly of Mir and the ISS — the route to big spacecraft without a giant booster.</span>'},
  {id:'auto_rendezvous', track:'assembly', eraMin:3, name:'Automated Rendezvous &amp; Docking', cost:4.0, months:5, req:['orbital_assembly'], effect:{unlock:'auto_dock'}, desc:'Sensors and guidance for hands-off docking. Halves the reliability penalty of orbital assembly, making multi-launch architectures dependable enough to bet a crewed mission on.<span class="hist"><span class="context-label">CONTEXT</span>↑ Progress, ATV and Dragon refined fully automated rendezvous — turning docking from a piloted feat into routine logistics.</span>'},
  // ── R&D epic slice 2: early-era depth (Propulsion / Guidance / Testing) ──
  // These are organisational/capability gates: they cost capital and months and
  // are prerequisites for later engines and the whole deep-space era, lengthening
  // the road through the early game. They carry no direct stat effect yet
  // (quantitative +Isp/+thrust effects await the engine-model extension in a
  // later slice) — so the rocket equation and reliability ceilings are untouched.
  {id:'turbopump', track:'propulsion', eraMin:0, name:'Turbopump-Fed Combustion', cost:3.5, months:5, req:['kerosene'], effect:{thrust:0.09}, desc:'Baffled injectors and acoustic cavities tame the combustion instabilities that wreck kerosene engines on the test stand, and high-speed turbopumps feed propellant at the pressures big chambers demand — the difference between a pressure-fed toy and a real launch engine. <b>+9% liftoff thrust.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ The F-1 program spent years beating combustion instability before the engine could be trusted to fly; the turbopump itself is the beating heart of a liquid engine — the V-2\'s steam-driven pump was its most advanced single component.</span>'},
  {id:'chamber_pressure', track:'propulsion', eraMin:2, name:'Regenerative Cooling &amp; High Chamber Pressure', cost:5.0, months:6, req:['turbopump'], effect:{isp:0.08,thrust:0.05}, desc:'Cryogenic propellant routed through the chamber walls cools the engine so it can sustain the high-output firing longer burns need, and pushing chamber pressure higher squeezes more thrust and efficiency from the same engine size — the discipline a truly heavy booster is built on. <b>+8% Isp, +5% thrust.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Regenerative cooling let engines run for minutes instead of seconds without melting their own throats; staged-combustion engines reach chamber pressures of hundreds of atmospheres, and raw pressure is raw performance.</span>'},
  {id:'digital_computer', option:'Abort to orbit: 40% of upper-stage and staging losses on orbital missions end as partial successes.', track:'guidance', eraMin:2, name:'Onboard Guidance & Flight Computer', cost:5.0, months:5, req:[], effect:{reliability:0.07}, desc:'The full arc of self-contained guidance: ground radio steering giving way to inertial platforms &mdash; gyros and accelerometers that know where the vehicle is without help from the ground &mdash; driving a programmable onboard computer that flies the vehicle and runs navigation in real time. The hard prerequisite for any mission that has to navigate to another world. <b>+7% reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>&#8627; From radio-steered Atlas flights to inertial platforms to the Apollo Guidance Computer &mdash; kilobytes of memory that flew humans to the Moon and back.</span>'},
  {id:'engine_test_stands', option:'Failure telemetry: investigation inspections cost half and report in about 10 days.', track:'testing', eraMin:0, name:'Integrated Engine &amp; Stage Test Facilities', cost:3.5, months:5, req:['test_program'], effect:{reliability:0.05}, desc:'Dedicated stands fire engines through their full duty cycle on the ground, again and again, until they\'re trusted — then a complete stage is qualified as one integrated system before it ever flies. The backbone of a real test discipline. <b>+5% reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Sprawling test-stand complexes at Santa Susana, Edwards and Stennis turned engine development from guesswork into engineering; full-stage green runs caught integration failures no single-component test ever could.</span>'},
  // ── R&D epic slice 6: mid/late-era content across every track (heavily mission-gated) ──
  // Structures & Materials — extend the mass-ratio ladder
  {id:'advanced_composite_structures', track:'structures', eraMin:4, name:'Carbon-Fiber, Self-Healing &amp; Metamaterial Structures', cost:22.0, months:20, req:['composite_isogrid_structures'], effect:{sigma:0.040}, desc:'Filament-wound carbon-fiber cryotanks hold cryogenic propellant at a fraction of the dry mass of metal, microcapsule/vascular composites seal micrometeoroid and fatigue damage in flight, and engineered metamaterial lattices — stiffer, lighter, and tunable in ways no natural material is — push structural coefficient to its practical floor. Lowers σ to 0.040, the last word in mass ratio.<span class="hist"><span class="context-label">CONTEXT</span>↳ Composite cryotanks are the structural holy grail chased from the X-33 onward; self-healing polymers and architected metamaterials are the frontier beyond it.</span>'},
  // Testing & Reliability
  {id:'autonomous_test_program', option:'Integrated testing after a failure costs half and covers 5 flights instead of 3.', track:'testing', eraMin:4, name:'Autonomous Life-Cycle Testing', cost:10.0, months:9, req:['flight_qualification'], sciCost:20, effect:{reliability:0.09}, desc:'Compressed years of thermal, vacuum and load cycles find what wears out before it flies; a high-fidelity digital twin, updated from flight data, predicts failures before the hardware does; and machine-vision inspection qualifies hardware continuously, with no human in the loop. <b>+9% reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Accelerated-life rigs let engineers age a part decades in months; digital twins now shadow real spacecraft through their entire lives; automated NDE catches defects tired human inspectors miss.</span>'},
  // Guidance & Avionics
  {id:'autonomous_navigation', option:'In-flight anomalies gain a third call: hand it to the autonomous navigator (85% clean recovery).', track:'guidance', eraMin:4, name:'Autonomous Deep-Space Navigation', cost:7.0, months:7, req:['digital_computer'], effect:{reliability:0.06}, desc:'Optical star trackers fix attitude against the sky to arc-second precision, and onboard optical navigation lets a spacecraft fix its own position against planets and stars without waiting on light-lagged ground tracking. <b>+6% reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>&#8627; Star trackers are the gold standard for deep-space attitude reference; Deep Impact and OSIRIS-REx proved autonomous optical nav at other worlds.</span>'},
  // Crew & Life Support
  {id:'orbital_eva', option:'Space walks on a line, from any of your own ships in orbit: straighten a bent docking port, or cross to another craft.', track:'crew', eraMin:2, name:'Orbital EVA Suits', cost:4.0, months:5, req:['crew_capsule'], reqMissionDone:'crew_orbit', effect:{}, desc:'Pressure suits, airlocks and tethers for working outside the spacecraft. <b>Crewed missions become more reliable (in-flight inspection &amp; repair: crew penalty 0.92 → 0.95).</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Leonov first floated free of his Voskhod in 1965; EVA became routine by Gemini.</span>'},
  {id:'jet_pack', option:'Space walks without a line, up to 100 m from the ship.', track:'crew', eraMin:2, name:'Jet Pack', cost:5.0, months:6, req:['orbital_eva'], effect:{}, desc:'A frame of small gas jets worn on the back. <b>An astronaut can leave the line and fly up to 100 m from the ship, with 15 m/s of gas. Stopping is up to them, and somebody must stay inside to fetch them.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Gemini 9 carried the first one in 1966. The astronaut was worn out before reaching it, and it never flew free.</span>'},
  {id:'jet_pack_2', option:'The jet pack reaches 300 m, holds twice the gas and stops by itself.', track:'crew', eraMin:3, name:'Large Jet Pack', cost:8.0, months:7, req:['jet_pack'], effect:{}, desc:'Twenty-four jets, bigger bottles, and gyroscopes that feel every drift. <b>300 m from the ship, 30 m/s of gas, six hours of air. It holds still by itself when nothing is pressed.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Tried inside Skylab in 1973 and flown from the Shuttle in 1984, when Bruce McCandless went almost 100 m out with no line.</span>'},
  {id:'jet_pack_3', option:'The jet pack flies by itself to the hatch, a port or another craft, up to 500 m out.', track:'crew', eraMin:4, name:'Jet Pack That Flies Itself', cost:9.0, months:8, req:['jet_pack_2','digital_computer'], effect:{}, desc:'A thin pack with a computer that knows the way. <b>500 m from the ship, 45 m/s of gas, seven hours of air. Choose a place and it flies there, round the hull if need be.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Station crews have worn a small pack since 1994, which steadies them if they come loose.</span>'},
  {id:'long_duration_hab', track:'crew', eraMin:3, name:'Long-Duration Habitats', cost:5.5, months:6, req:['eclss_closed'], reqMissionDone:'multi_day', effect:{reliability:0.02,lsRecovery:0.02}, desc:'Galleys, sleep stations, exercise and hygiene that keep crews healthy and effective for months. <b>+2% crewed reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Salyut, Skylab and the ISS turned spacecraft into places people live.</span>'},
  {id:'radiation_countermeasures', track:'crew', eraMin:4, name:'Radiation Countermeasures', cost:6.0, months:6, req:['long_duration_hab'], effect:{hazard:{sub:'life_support', mult:0.85}}, desc:'Storm shelters, dosimetry and pharmacology to keep crews within dose limits on multi-year flights. <b>−15% life-support failure risk on crewed flights.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Solar-particle events make radiation the gating crew-health problem for Mars.</span>'},
  // Deep Space
  {id:'high_gain_antenna', track:'deepspace', eraMin:2, name:'High-Gain Antennas', cost:3.5, months:4, req:['deep_space'], effect:{hazard:{sub:'avionics', mult:0.8, when:'deep'}}, desc:'Steerable dish antennas and deep-space transponders that hold a data link across hundreds of millions of kilometers. <b>−20% avionics failure risk on deep-space flights.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ The Deep Space Network and onboard high-gain dishes keep distant probes in contact.</span>'},
  {id:'precision_edl', track:'deepspace', eraMin:3, name:'Precision Entry, Descent & Landing', cost:6.5, months:7, req:['mars_traj'], reqMissionDone:'mars_flyby', effect:{}, desc:'Guided hypersonic entry, supersonic retropropulsion and terrain-relative navigation to put a lander within meters of its target on another world. A lander made after it can brake with its engine while it is still faster than sound.<span class="hist"><span class="context-label">CONTEXT</span>↳ Curiosity and Perseverance landed with guided entry and skycrane precision.</span>'},
  // Nuclear
  {id:'reactor_materials', track:'nuclear', eraMin:3, name:'High-Temperature Reactor Materials', cost:7.0, months:7, req:['nuclear_thermal'], effect:{hazard:{sub:'deep_propulsion', mult:0.8, when:'nuclear'}}, desc:'Refractory fuel elements and moderators that survive the extreme temperatures a nuclear engine demands. <b>−20% in-space propulsion failure risk with a nuclear transfer engine.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Coated-particle and carbide fuels are the heart of modern nuclear-thermal designs.</span>'},
  {id:'surface_fission_power', track:'nuclear', eraMin:5, name:'Surface Fission Power', cost:8.0, months:8, req:['nuclear_thermal'], reqMissionDone:'luna_landing', effect:{}, desc:'A compact surface reactor that powers a base through the long lunar night or a Martian winter. <b>Cuts every facility&apos;s standing resupply cost by 25%</b> — a base that makes its own power ships fewer consumables.<span class="hist"><span class="context-label">CONTEXT</span>↳ NASA Kilopower / FSP work targets tens of kilowatts on the surface of another world.</span>'},
  // Refueling & ISRU
  {id:'cryo_boiloff_control', track:'refueling', eraMin:3, name:'Cryogenic Boil-off Control', cost:5.0, months:6, req:['cryo_upper'], effect:{}, desc:'Active cooling, multilayer insulation and zero-boil-off systems. <b>Cryogenic in-space stages (LH₂; methane at half rate) now lose propellant to boil-off on long missions — this cuts the loss rate ~4× (1.5%/mo → 0.4%/mo).</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Boil-off is the quiet enemy of every long cryogenic mission; zero-boil-off cryocoolers are the answer.</span>'},
  {id:'electrolysis_scaleup', track:'refueling', eraMin:4, name:'Electrolysis Scale-Up', cost:6.0, months:7, req:['orbital_depot'], effect:{}, desc:'Industrial-scale water electrolysis and propellant liquefaction — the plant that turns mined water into tonnes of LOX and LH2 at a depot or base.<span class="hist"><span class="context-label">CONTEXT</span>↳ Scaling electrolysis is what turns a trickle of ISRU propellant into a real supply.</span>'},
  // Orbital Operations
  {id:'station_keeping', option:'Unlocks the Docking Node: stations can grow past their 4-module core.', track:'assembly', eraMin:3, name:'Station Keeping', cost:4.0, months:5, req:['orbital_assembly'], effect:{}, desc:'Reaction control, momentum management and orbit maintenance that hold a large structure in a stable orbit and attitude for years.<span class="hist"><span class="context-label">CONTEXT</span>↳ Control moment gyros keep stations pointed without burning precious propellant.</span>'},
  {id:'large_space_stations', option:'Docking Nodes carry 5 growth ports instead of 3.', track:'assembly', eraMin:3, name:'Large Space Stations', cost:6.5, months:7, req:['station_keeping'], reqMissionDone:'crew_orbit', effect:{}, desc:'Multi-module pressurized complexes assembled in orbit — the staging posts, laboratories and shipyards of a spacefaring economy.<span class="hist"><span class="context-label">CONTEXT</span>↳ Mir and the ISS proved that permanent, expandable orbital outposts are possible.</span>'},
  {id:'onorbit_servicing', track:'assembly', eraMin:3, name:'On-Orbit Servicing', cost:6.0, months:7, req:['auto_rendezvous'], effect:{}, desc:'Robotic refueling, repair and upgrade of spacecraft already in orbit. <b>Unlocks the Satellite Servicing Fleet standing contract</b> ($2.6M/mo retainer).<span class="hist"><span class="context-label">CONTEXT</span>↳ MEV-1 docked with and relocated a live commercial satellite in 2020.</span>'},
  // Manufacturing & Production
  {id:'assembly_line', track:'manufacturing', eraMin:0, name:'Assembly-Line Production', cost:2.5, months:3, req:[], effect:{buildCostCut:0.04,buildTimeCut:0.5}, desc:'Move vehicle build off the artisan bench and onto a repeatable line with stations, jigs and travelers — the foundation of building more than one of anything.<span class="hist"><span class="context-label">CONTEXT</span>↳ The assembly line is what turned aircraft, then rockets, from craft into industry.</span>'},
  {id:'modular_design', option:'A second build line: one more vehicle can be assembled in parallel.', track:'manufacturing', eraMin:2, name:'Modular Vehicle Design', cost:3.5, months:4, req:['assembly_line'], effect:{reliability:0.02,buildCostCut:0.05,buildTimeCut:0.5}, desc:'Standard interfaces and interchangeable modules so subsystems are designed once and reused across the fleet. <b>+2% reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Common cores and modular buses cut cost and risk across whole families of vehicles.</span>'},
  {id:'cad_manufacturing', track:'manufacturing', eraMin:3, name:'Computer-Aided Manufacturing', cost:4.5, months:5, req:['modular_design'], effect:{reliability:0.02,buildCostCut:0.05,buildTimeCut:0.5}, desc:'CNC machining and digital work instructions tie design straight to the shop floor, cutting human error out of fabrication. <b>+2% reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ CAM closed the loop from CAD model to finished part.</span>'},
  {id:'additive_manufacturing', track:'manufacturing', eraMin:4, name:'Additive Manufacturing', cost:6.0, months:6, req:['cad_manufacturing'], reqMissionDone:'first_sat', effect:{reliability:0.02,buildCostCut:0.06,buildTimeCut:1.0}, desc:'3D-printed combustion chambers, brackets and structures — fewer parts, fewer joints, fewer ways to fail. <b>+2% reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Printed engine parts went from novelty to flight hardware within a decade.</span>'},
  // Ground Infrastructure
  {id:'concrete_pads', gate:"Raises the pad's mass limit from 350 t to 900 t.", track:'ground', eraMin:0, name:'Reinforced Launch Pads', cost:2.0, months:3, req:[], effect:{launchCostCut:0.04}, desc:'Hardened concrete pads, hold-downs and blast protection that let a real launch vehicle leave the ground without destroying the site.<span class="hist"><span class="context-label">CONTEXT</span>↳ The pad is the unglamorous foundation every launch depends on.</span>'},
  {id:'flame_trenches', gate:"Raises the pad's mass limit to 2,000 t (Saturn-class).", track:'ground', eraMin:0, name:'Flame Trenches & Deluge', cost:3.0, months:4, req:['concrete_pads'], effect:{launchCostCut:0.04}, desc:'Flame deflectors, trenches and sound-suppression water that channel a booster exhaust and tame the acoustic shock of ignition.<span class="hist"><span class="context-label">CONTEXT</span>↳ Sound-suppression deluge protects both pad and vehicle from their own noise.</span>'},
  {id:'mobile_service_tower', gate:"Removes the pad's mass limit.", track:'ground', eraMin:1, name:'Mobile Service Towers', cost:4.0, months:5, req:['flame_trenches'], effect:{launchCostCut:0.05,buildTimeCut:0.5}, desc:'Gantries and swing arms for vertical integration, crew access and propellant loading — the scaffolding of a real launch campaign.<span class="hist"><span class="context-label">CONTEXT</span>↳ Service towers and crawler-transporters defined the look of the Apollo pads.</span>'},
  {id:'cryo_ground_systems', track:'ground', eraMin:1, name:'Cryogenic Ground Systems', cost:5.0, months:6, req:['mobile_service_tower'], reqMissionDone:'first_sat', effect:{launchCostCut:0.05,buildTimeCut:0.5}, desc:'Storage farms, vacuum-jacketed lines and fast-fill systems to load deep-cryo propellants reliably, the ground half of any hydrogen or methane vehicle.<span class="hist"><span class="context-label">CONTEXT</span>↳ Cryogenic ground support is as demanding as the flight hardware it feeds.</span>'},
  // Automation & AI
  {id:'flight_automation', track:'automation', eraMin:2, name:'Flight Automation', cost:4.0, months:5, req:['digital_computer'], effect:{hazard:{sub:'avionics', mult:0.85}}, desc:'Automated countdown, abort and range-safety logic that reacts faster and more consistently than any human operator. <b>−15% avionics failure risk on every flight.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Autonomous flight-termination systems replaced ground range-safety officers.</span>'},
  {id:'autonomous_operations', track:'automation', eraMin:4, name:'Autonomous Mission Operations', cost:5.5, months:6, req:['flight_automation'], reqMissionDone:'crew_orbit', effect:{}, desc:'Spacecraft that plan, sequence and recover from faults on their own — essential where light-lag makes ground control too slow to help.<span class="hist"><span class="context-label">CONTEXT</span>↳ Remote Agent flew an AI that ran a spacecraft autonomously back in 1999.</span>'},
  {id:'ai_mission_management', option:'Mission Control software takes in-flight anomaly calls itself — no interruption.', track:'automation', eraMin:5, name:'AI Mission Management', cost:8.0, months:8, req:['autonomous_operations'], effect:{reliability:0.03}, desc:'A learning mission-management layer that coordinates whole fleets and campaigns, anticipating failures before they cascade. <b>+3% reliability.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Fleet-scale autonomy is the frontier of modern mission operations.</span>'},
  // Science & Exploration
  {id:'earth_observation', track:'science', eraMin:1, name:'Earth Observation', cost:2.0, months:3, req:[], effect:{sciYield:0.10}, desc:'Imaging, weather and remote-sensing instruments — the first science payloads, and the contracts that pay for an early program.<span class="hist"><span class="context-label">CONTEXT</span>↳ TIROS and Landsat turned orbit into a vantage point on our own world.</span>'},
  {id:'planetary_science', track:'science', eraMin:2, name:'Planetary Science Instruments', cost:3.5, months:4, req:['earth_observation'], effect:{sciYield:0.12}, desc:'Cameras, spectrometers and particle detectors built to characterize other worlds from flyby and orbit.<span class="hist"><span class="context-label">CONTEXT</span>↳ Mariner and Voyager carried the instruments that first mapped the planets.</span>'},
  {id:'sample_return_science', track:'science', eraMin:2, name:'Sample-Return Science', cost:6.0, months:7, req:['planetary_science'], reqMissionDone:'luna_landing', effect:{sciYield:0.15}, desc:'Curation, containment and analysis of returned material — the deepest science a robotic or crewed mission can deliver.<span class="hist"><span class="context-label">CONTEXT</span>↳ Apollo, Hayabusa and OSIRIS-REx brought pieces of other worlds home to the lab.</span>'},
  {id:'astrobiology', track:'science', eraMin:4, name:'Astrobiology', cost:7.0, months:8, req:['sample_return_science'], reqMissionDone:'mars_orbit', effect:{sciYield:0.15}, desc:'Life-detection instruments and planetary-protection protocols — the search for whether we are alone, and the prestige missions that chase it.<span class="hist"><span class="context-label">CONTEXT</span>↳ From Viking biology to Mars Sample Return, astrobiology drives the boldest missions.</span>'},
  // Reusability
  {id:'parachute_recovery', track:'reuse', eraMin:1, name:'Parachute Recovery', cost:2.5, months:3, req:[], effect:{launchCostCut:0.02}, gate:'Parachutes and a float for the first stage of a rocket with two or more.', desc:'Recover first stages and capsules by parachute — the first, simplest step toward not throwing the rocket away. It suits a first stage that is let go low and slow; a fast one breaks up in the air before they can open.<span class="hist"><span class="context-label">CONTEXT</span>↳ Mercury capsules and Shuttle SRBs were fished from the Atlantic and reflown.</span>'},
  {id:'rapid_inspection', track:'reuse', eraMin:4, name:'Rapid Inspection & Refurbishment', cost:5.0, months:6, req:['propulsive_landing'], effect:{launchCostCut:0.05}, desc:'Borescopes, automated NDE and lean refurbishment that turn a landed booster around in days instead of months — the difference between reuse and rapid reuse.<span class="hist truth-simulation"><span class="truth-badge truth-simulation">SIMULATION</span>↳ Fast inspection is what separates an airliner from a refurbished spacecraft.</span>'},
  {id:'reusable_upper_stage', track:'reuse', eraMin:5, name:'Reusable Upper Stage', cost:9.0, months:9, req:['propulsive_landing','cryo_upper'], reqMissionDone:'first_sat', effect:{buildCostCut:0.05}, desc:'A heat-shielded, recoverable upper stage — the hardest part of full reuse, since it must survive orbital re-entry. The last piece of a fully reusable vehicle.<span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ A reusable second stage is the holy grail that bends launch cost toward airline economics.</span>'},
  // ── Propulsion expansion: methane, electric, and deeper cryogenic branches ──
  {id:'methane_propulsion', track:'propulsion', eraMin:4, name:'Methane Propulsion', cost:4.5, months:5, req:['chamber_pressure'], effect:{engines:['methalox','methalox_vac']}, desc:'Liquid methane burns clean, stores at temperatures close to oxygen, and can be made from CO2 and water off-world. Unlocks the full-flow Raptor 2 and the Raptor Vacuum — high Isp and high thrust together, and the basis of a reusable booster. <b>Unlocks the Methalox Full-Flow engine + a vacuum-optimized methalox upper.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Methane went from a fringe choice to the propellant of the reusable era.</span>'},
  {id:'deep_throttling', track:'propulsion', eraMin:4, name:'Deep Throttling', cost:4.0, months:4, req:['methane_propulsion'], effect:{hazard:{sub:'deep_propulsion', mult:0.85}}, desc:'Run an engine smoothly from full thrust down to a fraction of it — the control authority a powered landing and a gentle crewed ascent both demand. <b>−15% in-space propulsion failure risk. The RL10 can throttle to 10%.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Deep, stable throttling is what lets a booster hover and set itself down.</span>'},
  {id:'ion_propulsion', track:'propulsion', eraMin:3, name:'Ion Thrusters', cost:5.0, months:5, req:['vac_upper'], effect:{engine:'ion_xenon'}, desc:'Electrostatically accelerate xenon ions to enormous exhaust velocity — vanishingly little thrust, but Isp no chemical engine can touch. A solar-electric transfer drive for patient cargo. <b>Unlocks the Gridded Ion Thruster (transfer stage).</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Deep Space 1 and Dawn proved ion propulsion on real interplanetary missions.</span>'},
  {id:'hall_effect', track:'propulsion', eraMin:3, name:'Hall-Effect Thrusters', cost:4.5, months:5, req:['ion_propulsion'], effect:{engine:'hall_thruster'}, desc:'A higher-thrust electric drive that trades some Isp for thrust — the workhorse between gridded ion and chemical. <b>Unlocks the Hall-Effect Thruster (transfer stage).</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Hall thrusters now fly by the thousand on commercial satellites.</span>'},
  {id:'high_power_sep', track:'propulsion', eraMin:4, name:'High-Power Solar Electric', cost:6.0, months:6, req:['hall_effect'], effect:{hazard:{sub:'deep_propulsion', mult:0.8, when:'solar_electric'}}, desc:'Large, lightweight solar arrays feeding clustered thrusters — the power to push real cargo with electric propulsion. <b>−20% in-space propulsion failure risk with a solar-electric transfer engine.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Roll-out solar arrays made tens-of-kilowatt electric propulsion practical.</span>'},
  {id:'megawatt_electric', track:'propulsion', eraMin:6, name:'Megawatt Electric Propulsion', cost:9.0, months:9, req:['high_power_sep'], reqMissionDone:'belt_survey', effect:{}, desc:'Megawatt-class electric drives — nuclear- or vast-array-powered. <b>+10% Isp on every electric drive (Hall, Ion, NEP).</b> The freight engine of an interplanetary economy.<span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ MW-class electric propulsion is the leading concept for crewed and cargo outer-system transport.</span>'},
  {id:'hydrogen_storage', track:'propulsion', eraMin:2, name:'Liquid Hydrogen Storage', cost:4.0, months:4, req:['cryo_upper'], effect:{}, desc:'Densified hydrogen, advanced insulation and slosh control that make the lightest, highest-Isp propellant manageable on a real vehicle.<span class="hist"><span class="context-label">CONTEXT</span>↳ Taming liquid hydrogen is half the battle of every high-energy upper stage.</span>'},
  {id:'expander_cycle', track:'propulsion', eraMin:2, name:'Expander Cycle', cost:5.0, months:5, req:['hydrogen_storage'], effect:{hazard:{sub:'deep_propulsion', mult:0.85, when:'hydrolox_transfer'}}, desc:'Drive the turbopumps with propellant warmed by the chamber walls instead of a gas generator — an inherently benign, restartable upper-stage cycle. <b>−15% in-space propulsion failure risk with a hydrolox transfer engine.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ The expander-cycle RL10 has flown reliably for over half a century.</span>'},
  {id:'advanced_cryo_upper', track:'propulsion', eraMin:3, name:'Advanced Cryogenic Upper Stage', cost:6.0, months:6, req:['expander_cycle'], effect:{isp:0.02,engines:['rl10b2']}, desc:'A long-duration, restartable hydrolox upper stage with low boil-off and high performance — the energy to throw heavy payloads onto interplanetary trajectories. <b>+2% Isp.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Centaur and the S-IVB set the template every high-energy upper stage still follows.</span>'},
  // ── R&D epic slice 6d: far-future / capstone tier (gated to the deepest missions) ──
  {id:'full_flow_staged', track:'propulsion', eraMin:4, name:'Full-Flow Staged Combustion', cost:9.0, months:9, req:['chamber_pressure'], effect:{hazard:{sub:'propulsion', mult:0.85, when:'methalox_lv'}}, desc:'Burn every gram of propellant through the turbines before the chamber — the most efficient, most durable, hardest-to-build engine cycle there is. <b>−15% launch propulsion failure risk with methalox engines on the launch vehicle.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Full-flow staged combustion ran on test stands for decades before flight hardware finally caught up.</span>'},
  {id:'bimodal_ntr', track:'nuclear', eraMin:6, name:'Bimodal Nuclear Thermal', cost:11.0, months:11, req:['reactor_materials'], effect:{hazard:{sub:'deep_propulsion', mult:0.85, when:'ntr'}}, desc:'A nuclear engine that doubles as a power reactor between burns — thrust when you need it, kilowatts the rest of the cruise. <b>−15% in-space propulsion failure risk with a nuclear-thermal transfer engine.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Bimodal NTR concepts promise both propulsion and abundant electrical power on one reactor.</span>'},
  {id:'fusion_propulsion_research', track:'nuclear', eraMin:7, name:'Fusion Propulsion Research', cost:16.0, months:16, req:['nuclear_electric'], reqMissionDone:'jupiter_orbit', effect:{engine:'fusion_torch'}, desc:'The long-shot program: a Daedalus-inspired confined-plasma concept, represented by modeled game values rather than demonstrated hardware. <b>Unlocks the Daedalus-inspired Fusion Drive</b> — simulated Isp 6,000 s and thrust 60 kN.<span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Fusion propulsion remains the most-studied path to true interstellar precursor missions.</span>'},
  {id:'full_vehicle_reuse', track:'reuse', eraMin:5, name:'Full Vehicle Reuse', cost:12.0, months:10, req:['reusable_upper_stage'], effect:{launchCostCut:0.06}, desc:'Both stages fly home, are inspected, and fly again — the airline model finally applied to spaceflight. <b>−6% launch-ops cost.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Full reuse is the line beyond which launch stops being an event and becomes a schedule.</span>'},
  {id:'quantum_navigation', track:'guidance', eraMin:6, name:'Quantum Inertial Navigation', cost:8.0, months:8, req:['autonomous_navigation'], effect:{hazard:{sub:'avionics', mult:0.85, when:'deep'}}, desc:'Cold-atom interferometers that measure acceleration with quantum precision, holding a position fix for years without drift. <b>−15% avionics failure risk on deep-space flights.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Quantum inertial sensors promise GPS-free navigation that never drifts.</span>'},
  {id:'fleet_autonomy', option:'Every pad turns around faster: one more launch each month.', track:'automation', eraMin:6, name:'Fleet Autonomy', cost:10.0, months:9, req:['ai_mission_management'], effect:{reliability:0.02}, desc:'Whole fleets of vehicles that coordinate, refuel and repair each other with no ground intervention — the nervous system of an interplanetary logistics network. <b>+2% reliability.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Fleet-scale autonomy is the prerequisite for any self-sustaining off-world economy.</span>'},
  {id:'artificial_gravity', track:'crew', eraMin:6, name:'Artificial Gravity', cost:9.0, months:9, req:['radiation_countermeasures'], reqMissionDone:'mars_orbit', effect:{hazard:{sub:'life_support', mult:0.8}}, desc:'Rotating habitats that spin up a fraction of a gee, holding off the bone and muscle loss of years in freefall. <b>−20% life-support failure risk on crewed flights.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Tethered or rotating habitats are the leading answer to long-duration deconditioning.</span>'},
  {id:'closed_ecology', track:'crew', eraMin:5, name:'Closed Ecological Life Support', cost:9.0, months:9, req:['long_duration_hab'], reqMissionDone:'endurance', sciCost:36, effect:{reliability:0.02,lsRecovery:0.07}, desc:'A bioregenerative loop — plants, algae and microbes — that grows food and recycles air and water indefinitely. The biology a self-sufficient colony runs on. <b>+2% crewed reliability.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ BIOS-3 and MELiSSA pioneered the closed ecologies a Mars colony will need.</span>'},
  {id:'gravity_assist_planning', track:'deepspace', eraMin:3, name:'Gravity-Assist Trajectory Design', cost:6.0, months:6, req:['high_gain_antenna'], effect:{}, desc:'Multi-body trajectory optimization that steals momentum from planets. <b>Jupiter, Saturn and Belt transfer burns cost 8% less Δv.</b> The math that opened the outer system.<span class="hist"><span class="context-label">CONTEXT</span>↳ Voyager toured four planets on a single gravity-assist chain discovered by a grad student.</span>'},
  {id:'aerocapture', track:'deepspace', eraMin:5, name:'Aerocapture', cost:7.5, months:7, req:['precision_edl'], effect:{}, desc:'Skim a planetary atmosphere once to shed orbital velocity, capturing into orbit with almost no propellant. <b>−70% Δv on Mars, Jovian and Saturn orbital-capture burns.</b> The trick that makes heavy outer-planet orbiters affordable. Ships of your own can carry a brake of carbon cloth for it, at every planet with air but Jupiter.<span class="hist"><span class="context-label">CONTEXT</span>↳ Aerocapture has been studied for every ice-giant mission as the enabling technology.</span>'},
  {id:'atmospheric_isru', track:'refueling', eraMin:6, name:'Atmospheric ISRU', cost:10.0, months:10, req:['electrolysis_scaleup'], reqMissionDone:'jupiter_orbit', effect:{launchCostCut:0.08}, desc:'Scoop and process the atmospheres of the gas giants and their moons for hydrogen, helium-3 and volatiles — refueling at the edge of the Solar System cuts the propellant every outer-system flight must haul from Earth.<span class="hist"><span class="context-label">CONTEXT</span>↳ Gas-giant atmospheres are the largest propellant and helium-3 reservoirs in the system.</span>'},
  {id:'orbital_shipyards', track:'assembly', eraMin:6, name:'Orbital Shipyards', cost:13.0, months:12, req:['large_space_stations'], reqMissionDone:'mars_orbit', effect:{buildCostCut:0.05}, desc:'Build spacecraft in orbit that never have to survive a launch — larger, lighter, and assembled from delivered parts. <b>−5% build cost.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ A true orbital shipyard is the point where spacecraft stop being launched and start being built in space.</span>'},
  {id:'heavy_lift_infrastructure', track:'ground', eraMin:2, name:'Heavy-Lift Infrastructure', cost:8.0, months:8, req:['cryo_ground_systems'], effect:{launchCostCut:0.04,buildTimeCut:0.5}, desc:'The largest pads, transporters and integration buildings — the ground footprint a super-heavy launch program needs. <b>−4% launch-ops cost · −0.5 mo build.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ The biggest rockets demand the biggest ground infrastructure ever built.</span>'},
  {id:'dual_launch_pads', track:'ground', eraMin:3, name:'Dual Launch Pads', cost:9.0, months:8, req:['heavy_lift_infrastructure'], effect:{launchCostCut:0.04}, desc:'A second and third pad so one vehicle can fly while the next is integrated — the difference between a launch and a launch cadence. <b>−4% launch-ops cost.</b><span class="hist truth-simulation"><span class="truth-badge truth-simulation">SIMULATION</span>↳ Parallel pads are how a program flies dozens of times a year instead of a few.</span>'},
  {id:'surface_thermal', track:'deepspace', eraMin:2, name:'Keeping Warm, Keeping Cool', cost:4.0, months:4, req:['lunar_lander'], effect:{}, gate:'Four parts for landers of your own.', desc:'Foil blankets, radiators, warm pellets of plutonium and salt that melts: what a machine needs to live through a night of two weeks at −170 °C and a noon at 120. <b>Four parts for landers of your own.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Apollo 11 left a seismometer on the Moon with plutonium heaters in it. Lunokhod 1 slept through ten lunar nights on polonium.</span>'},
  {id:'landing_motors', track:'reuse', eraMin:2, name:'Landing Retro-Rockets', cost:3.0, months:4, req:['parachute_recovery'], effect:{}, gate:'Motors that soften the touchdown of a capsule of your own.', desc:'Small solid motors that fire a meter over the ground, set off by a probe or a radar, and take most of the last speed away. <b>Motors that soften the touchdown of a capsule of your own.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Voskhod 1 first came down on them with a crew in 1964, and every Soyuz has since.</span>'},
  {id:'inflatable_shields', track:'reuse', eraMin:4, name:'Inflatable Heat Shields', cost:7.0, months:7, req:['parachute_recovery','precision_edl'], sciCost:14, effect:{}, gate:'A heat shield wider than the rocket, for capsules, landers and ships with nobody aboard.', desc:'Rings of hose under a cloth that bears 1,500 °C, packed small for the launch and blown up in space. <b>A heat shield wider than the rocket, for capsules, landers and ships with nobody aboard.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Russia flew one from orbit in 2000. NASA\'s LOFTID, 6 m across, came back from orbit in 2022.</span>'},
  {id:'deep_atmosphere', track:'deepspace', eraMin:3, name:'Deep-Atmosphere Hulls', cost:6.5, months:7, req:['surface_thermal','planetary_science'], sciCost:14, effect:{}, gate:'A pressure shell and packed walls for landers of your own.', desc:'A titanium ball that holds against 92 bar, and walls that keep an oven out. <b>A pressure shell and packed walls for landers of your own.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Venera 7 reached the ground of Venus in 1970. Venera 13 sent pictures from there for 127 minutes in 1982; it was built for 32.</span>'},
  {id:'surface_cooling', track:'deepspace', eraMin:4, name:'Cooling Machines for Hot Worlds', cost:9.0, months:9, req:['deep_atmosphere','reactor_materials'], sciCost:24, effect:{}, gate:'A cooling machine for landers of your own.', desc:'A refrigerator that works in air at 460 °C, for as long as something feeds it. <b>A cooling machine for landers of your own.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Studied for Venus since the 1990s, with a nuclear battery driving a Stirling engine. None has flown.</span>'},
  {id:'exoplanet_survey', track:'science', eraMin:4, name:'Exoplanet Survey', cost:8.0, months:8, req:['astrobiology'], effect:{sciYield:0.10}, desc:'Space telescopes that find and characterize worlds around other stars — the science that frames every long-term ambition. <b>+10% mission science yield.</b><span class="hist"><span class="context-label">CONTEXT</span>↳ Kepler and TESS turned exoplanets from theory into thousands of catalogued worlds.</span>'},
  {id:'advanced_research_institutes', track:'science', eraMin:5, name:'Advanced Research Institutes', cost:11.0, months:10, req:['exoplanet_survey'], effect:{sciYield:0.12}, desc:'In-house laboratories and university partnerships that compound every discovery into the next. <b>+12% mission science yield.</b><span class="hist truth-simulation"><span class="truth-badge truth-simulation">SIMULATION</span>↳ Standing research institutes are how agencies turn one-off missions into durable knowledge.</span>'},
  {id:'automated_factory', track:'manufacturing', eraMin:5, name:'Fully Automated Factory', cost:12.0, months:10, req:['additive_manufacturing'], effect:{buildCostCut:0.05,buildTimeCut:1.0}, desc:'A lights-out plant where robots build vehicles end to end, around the clock. <b>−5% build cost · −1 mo build.</b><span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Full factory automation is the endgame of manufacturing — the line that builds itself.</span>'},
  {id:'megastructure_construction', option:'Stations have no port limit — grow them without Docking Nodes.', track:'assembly', eraMin:7, name:'Megastructure Construction', cost:18.0, months:18, req:['orbital_shipyards'], reqMissionDone:'jupiter_orbit', effect:{buildCostCut:0.10, buildTimeCut:1.5}, desc:'Kilometer-scale orbital construction — solar collectors, rotating colonies, the bones of a spacefaring civilization. Building at this scale rewrites your whole production economy: everything you build afterward is cheaper and faster.<span class="hist truth-speculative"><span class="truth-badge truth-speculative">CONCEPT</span>↳ Megastructures are where an aerospace company becomes a civilization-scale enterprise.</span>'},
];

// Tier 2 B5 (2026-08-04): standing allowlist for RESEARCH nodes whose `effect:{}` is empty. Audited
// all 14 that existed at the time this was written — every one is legitimately empty, for one of
// three reasons (see the comment on each id below). `effect:{}` is the GENERIC effect bus that
// researchEffectSum() pools for stats like reliability/cost-cut/isp; a node with a bespoke mechanic
// implements it at the point it belongs (e.g. aerocapture's -70% capture Δv lives at its actual burn
// calculation, not in a pooled sum) and correctly leaves the generic bus empty — that is NOT the same
// thing as the node doing nothing. A prior review read "empty effect bus" as "does nothing" and was
// wrong; this allowlist exists so nobody has to re-derive that conclusion, and so a genuinely new
// empty-effect placeholder (which SHOULD be flagged) doesn't get lost among the 14 legitimate ones.
// Test-enforced: test-research-effect-gates.js fails if any RESEARCH node has effect:{} and isn't
// listed here, or if a listed id no longer exists / no longer has effect:{}.
/* Decision-loop Phase 3: what kind of change a node makes, for the R&D labels. "New option" nodes add a decision
   or an action (their \`option\` text says which); engines and unlocks add content; improvements move numbers. */
const RESEARCH_KIND_LABEL={option:'New option', engine:'Engine', unlock:'Unlock', improvement:'Improvement', prereq:'Stepping stone'};
function researchKind(r){
  if(!r) return 'improvement';
  if(r.option) return 'option';
  if(r.gate) return 'unlock'; /* a node whose real effect is a gate elsewhere (pad limits) */
  const e=r.effect||{};
  if(e.engine||e.engines) return 'engine';
  if(e.unlock) return 'unlock';
  const why=RESEARCH_EMPTY_EFFECT_ALLOWLIST[r.id];
  if(why) return /^prereq for/.test(why)?'prereq':'unlock';
  return 'improvement';
}
const RESEARCH_EMPTY_EFFECT_ALLOWLIST={
  hydrazine_catalyst:'Opens an RCS propellant (RCS_FUELS.n2h4.needs).', green_monoprop:'Opens an RCS propellant (RCS_FUELS.green.needs).',
  machined_walls:         'opens the orthogrid (waffle) tank construction: TANK_WALLS.waffle, read by partUnlocked()',
  common_bulkhead:        'opens the common bulkhead: TANK_DOMES.common, read by partUnlocked()',
  isogrid_walls:          'opens the isogrid tank construction: TANK_WALLS.isogrid, read by partUnlocked()',
  // bespoke-implemented: real mechanic wired at its own point of use, not through the generic bus
  strapon_integration:   'gates the Boosters card on the design bench (render.js)',
  orbital_eva:            'crew reliability penalty 0.92→0.95 in curRel() (sim.js) + an EVA option on the Tier 1.1 dock_latch anomaly',
  jet_pack:               'space walks without a line: WALK_KIT.jet_1 in walk.js, read by walkJet()',
  jet_pack_2:             'WALK_KIT.jet_2 in walk.js, read by walkJet()',
  jet_pack_3:             'WALK_KIT.jet_3 in walk.js, read by walkJet()',
  cryo_boiloff_control:   'boiloffMargin() rate BOILOFF_RATE_CONTROLLED vs _BASE, consumed by resupplyCostFull() (sim.js)',
  megawatt_electric:      '+10% Isp multiplier on electric drives, sim.js ~line 4232',
  surface_thermal:         'four Protection parts in LANDER_PARTS (lander.js), read by endure.js',
  deep_atmosphere:         'pressure shell and packed walls in LANDER_PARTS (lander.js), read by endure.js',
  landing_motors:          'soft in the capsule design (capsule.js, shield.js)',
  inflatable_shields:      'SHIELDS.fold (shield.js) and free.back (free-flight.js)',
  surface_cooling:         'cooling machine in LANDER_PARTS (lander.js), read by endure.js',
  gravity_assist_planning:'gaMult 0.92 on Jupiter/Saturn/Belt transfer burns, sim.js ~line 3781',
  aerocapture:             'aeroMult 0.3 on Mars/Jovian/Saturn capture burns, sim.js ~line 3782',
  surface_fission_power:  '×0.75 facility resupply cost in resupplyCostFull() (sim.js)',
  // capability gates: the node's only job is a reqResearch check elsewhere, no numeric effect at all
  precision_edl:           'reqResearch gate on the Mars Landing mission (data.js)',
  onorbit_servicing:       'reqResearch gate on the Satellite Servicing Fleet passive contract (data.js)',
  // pure prereqs: tree-structure nodes whose only job is unlocking a successor node's req:[...]
  electrolysis_scaleup:    'prereq for atmospheric_isru',
  station_keeping:         'gates the Docking Node station module (reqResearch in STATION_MODULES) and is the prereq for large_space_stations',
  large_space_stations:    'Docking Nodes carry +2 ports in facilityPortCap() (sim.js); prereq for orbital_shipyards',
  autonomous_operations:   'prereq for ai_mission_management',
  hydrogen_storage:        'prereq for expander_cycle',
};
// P8: Cross-Track Synergies. Thoughtful composition across ≥2 research tracks earns a bonus no
// single node grants alone. Fully derived from the researched set — no new state. The two
// numeric-fold seeds fold into the SAME reliability accumulator as familyRelBonus/doctrineRelMod/
// inquiryRelBonus (existing 0.995 cap still bounds everything); the other two are upgraded to
// real unlocks (a new mission type, a new passive contract) per the plan, gated via reqSynergy.
const SYNERGIES=[
  {id:'lightweight_cryo', name:'Lightweight Cryotanks', requires:['balloon_tanks','cryo_upper'],
    effect:{reliability:0.01}, blurb:'Thin-wall balloon-tank construction and cryogenic upper-stage propulsion compound into a more mature, better-integrated stage.'},
  {id:'autonomous_landing', name:'Autonomous Landing', requires:['propulsive_landing','autonomous_navigation'],
    blurb:'Precision propulsive landing plus autonomous guidance is precise enough to unlock uncrewed Precision Cargo Delivery contracts.'},
  {id:'rad_hardening', name:'Radiation Hardening', requires:['rad_shielding','redundant_avionics','radiation_countermeasures'],
    effect:{reliability:0.015}, blurb:'Shielding, fault-tolerant avionics and crew countermeasures compound into a further reliability trim on deep missions.'},
  {id:'rapid_refurb', name:'Rapid Refurbishment', requires:['rapid_inspection','qa_program'],
    blurb:'Fast-turnaround inspection plus a mature QA line is process know-how other operators will pay to license.'},
];
function synergyActive(s){ return s.requires.every(id=>!!(state.research&&state.research[id])); }
function activeSynergies(){ return SYNERGIES.filter(synergyActive); }
// reqSynergy on a mission/contract references a SYNERGY's own id directly (not a separate unlock key)
function synergyUnlocked(id){ const s=SYNERGIES.find(x=>x.id===id); return !!s && synergyActive(s); }
function synergyRelBonus(){ return activeSynergies().reduce((a,s)=>a+((s.effect&&s.effect.reliability)||0),0); }
function synergiesStripHTML(){
  const chips=SYNERGIES.map(s=>{
    const active=synergyActive(s);
    const missing=s.requires.filter(id=>!(state.research&&state.research[id])).map(id=>(RESEARCH.find(r=>r.id===id)||{}).name||id);
    const title=(active?s.blurb:`${s.blurb} Needs: ${missing.join(', ')}.`).replace(/"/g,'&quot;');
    return `<span class="pill ${active?'ok':'lock'}" title="${title}" style="margin:0 6px 6px 0;display:inline-block">${active?'✓':'○'} ${s.name}</span>`;
  }).join('');
  return `<div style="margin-bottom:10px"><div class="cc-panel-h" style="margin:0 0 4px">⚗ Cross-Track Synergies</div><div>${chips}</div></div>`;
}

// #6: research tracks — divergent branches, used by the swimlane tech-tree layout.
// R&D epic slice 1: the old combined 'structures' track is split into
// Structures & Materials, Testing & Reliability, and Guidance & Avionics.
// 'assembly' is relabelled Orbital Operations (key kept for back-compat).
const TRACKS = [
  {key:'propulsion', label:'Propulsion',             color:'#f5a623'},
  {key:'propellants',label:'Propellants',            color:'#d98a5f'},
  {key:'structures', label:'Structures & Materials', color:'#9aa7b0'},
  {key:'testing',    label:'Testing & Reliability',  color:'#cf7a6a'},
  {key:'guidance',   label:'Guidance & Avionics',    color:'#c9a23a'},
  {key:'crew',       label:'Crew & Life Support',    color:'#58c47a'},
  {key:'deepspace',  label:'Deep Space',             color:'#5aa9e0'},
  {key:'nuclear',    label:'Nuclear',                color:'#b07ce0'},
  {key:'refueling',  label:'Refueling & ISRU',       color:'#4fd1d9'},
  {key:'assembly',   label:'Orbital Operations',     color:'#e08a4f'},
  // R&D epic slice 6: the remaining tracks from the 13-track vision
  {key:'manufacturing', label:'Manufacturing & Production', color:'#7e9b54'},
  {key:'ground',        label:'Ground Infrastructure',      color:'#9c8b6e'},
  {key:'reuse',         label:'Reusability',                color:'#5bb8a0'},
  {key:'automation',    label:'Automation & AI',            color:'#c77fb0'},
  {key:'science',       label:'Science & Exploration',      color:'#b9d04a'},
];
function trackOf(id){ const r=RESEARCH.find(x=>x.id===id); return (r&&r.track)||'propulsion'; }
function trackColor(key){ const t=TRACKS.find(x=>x.key===key); return t?t.color:'#9aa7b0'; }

/* ---------- Solar System map data ---------- */
// Orbital radius is schematic (log-ish spacing for legibility), not to scale.
// legs: each Δv segment a mission must budget, in sequence from Earth's surface.
const BODIES = [
  {id:'mercury', name:'Mercury', kind:'planet', r:40, dotR:5, color:'#9a8a7a', note:'Sun-scorched and airless — a high-Δv target deep in the Sun\'s gravity well, mostly a gravity-assist waypoint.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Mercury transfer', dv:6400, note:'Shedding Earth\'s orbital speed to fall inward is expensive.'},{label:'Transfer → Mercury orbit', dv:4500, note:'No atmosphere to brake against — all propulsive.'}]},
  {id:'venus', name:'Venus', kind:'planet', r:60, dotR:8, color:'#e0c068', note:'Earth\'s near-twin in size, hostile in every other way — crushing pressure, acid clouds. Flyby and gravity-assist target.',
    legs:[
      {label:'Surface → LEO', dv:9400},
      {label:'LEO → Trans-Venus Injection', dv:3300, note:'Inbound transfer; capture into orbit costs considerably more due to Venus\'s deep gravity well and thick atmosphere.'},
    ]},
  {id:'earth', name:'Earth', kind:'planet', r:82, dotR:8, color:'#3a7bd5', note:'Home. Every mission starts (and most end) here.',
    missions:['first_flight','sounding','reach_space','high_alt','reentry_test','first_sat','first_astro','crew_orbit','multi_day','endurance'],
    legs:[{label:'Surface → LEO', dv:9400, note:'The great filter — gravity, drag, and steering losses included.'}]},
  {id:'moon', name:'The Moon', kind:'moon', around:'earth', moonR:14, dotR:5, color:'#b9c0c7', note:'Closest body beyond Earth. Water ice at the poles makes it the first refueling target.',
    missions:['luna_flyby','luna_orbit','luna_landing'],
    legs:[
      {label:'Surface → LEO', dv:9400},
      {label:'LEO → Trans-Lunar Injection', dv:3120},
      {label:'TLI → Lunar Orbit (LOI)', dv:900},
      {label:'Lunar Orbit → Surface (descent)', dv:1730, note:'Ascent back to orbit costs roughly the same.'},
    ]},
  {id:'mars', name:'Mars', kind:'planet', r:104, dotR:6, color:'#c1532b', note:'The long-term goal. CO₂ + water ice enables Sabatier-process methalox — propellant made on-site.',
    missions:['mars_flyby','mars_orbit','mars_landing'],
    legs:[
      {label:'Surface → LEO', dv:9400},
      {label:'LEO → Trans-Mars Injection', dv:3600, note:'Window-dependent — opens roughly every 26 months.'},
      {label:'TMI → Mars Orbit (MOI)', dv:1400, note:'Less with aerobraking.'},
      {label:'Mars Orbit → Surface', dv:1000, note:'Mostly aerodynamic; powered terminal descent — but ascent back to orbit costs far more. No atmosphere left to push against on the way up.'},
    ]},
  {id:'phobos', name:'Phobos', kind:'moon', around:'mars', moonR:11, dotR:3, color:'#8a8378', note:'Tiny, low-gravity Mars moon — a candidate staging point that barely costs anything to land on.',
    legs:[
      {label:'Surface → LEO', dv:9400},
      {label:'LEO → Trans-Mars Injection', dv:3600},
      {label:'TMI → Phobos rendezvous', dv:1500, note:'Phobos\'s gravity is negligible — this is essentially matching orbits.'},
    ]},
  {id:'deimos', name:'Deimos', kind:'moon', around:'mars', moonR:17, dotR:3, color:'#a69a87', note:'Mars\'s outer, potato-shaped moon — smaller and farther out than Phobos, with an exceptionally gentle surface gravity.',
    legs:[
      {label:'Surface → LEO', dv:9400},
      {label:'LEO → Trans-Mars Injection', dv:3600},
      {label:'TMI → Deimos rendezvous', dv:1550, note:'A small matching burn reaches Mars\'s more distant natural satellite.'},
    ]},
  {id:'belt', name:'Asteroid Belt (Ceres)', kind:'belt', r:128, color:'#9aa0a6', note:'Volatiles for propellant, metals, and platinum-group bounty — at the cost of years of transit.',
    missions:['belt_survey','belt_mining'],
    legs:[
      {label:'Surface → LEO', dv:9400},
      {label:'LEO → Belt transfer', dv:5300, note:'Highly target-dependent — figure is illustrative.'},
      {label:'Transfer → Ceres orbit', dv:4600, note:'Ceres pulls so weakly that the engine has to do nearly all the stopping.'},
    ]},
  {id:'jupiter', name:'Jupiter System', kind:'planet', r:156, dotR:14, color:'#d9a066', note:'Europa and Ganymede beckon — but radiation, distance, and light-lag make this an autonomous-era destination.',
    missions:['jupiter_flyby','jupiter_orbit'],
    legs:[
      {label:'Surface → LEO', dv:9400},
      {label:'LEO → Jupiter transfer', dv:6300, note:'Gravity assists can reduce this substantially.'},
      {label:'Transfer → Jovian system capture', dv:1000, note:'Highly mission-dependent — orbit insertion around a moon, not Jupiter itself.'},
    ]},
  {id:'io', name:'Io', kind:'moon', around:'jupiter', moonR:18, dotR:4, color:'#e8d44a', note:'The most volcanically active world in the system — sulphur plains under a lethal radiation bath.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Jupiter transfer', dv:6300},{label:'Capture → Io orbit', dv:1700, note:'Deep in Jupiter\'s radiation belts.'}]},
  {id:'europa', name:'Europa', kind:'moon', around:'jupiter', moonR:25, dotR:4, color:'#cdb89a', note:'An ice shell over a global ocean — the system\'s prime astrobiology target.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Jupiter transfer', dv:6300},{label:'Capture → Europa orbit', dv:1400}]},
  {id:'ganymede', name:'Ganymede', kind:'moon', around:'jupiter', moonR:32, dotR:5, color:'#9a8f80', note:'The largest moon in the solar system — bigger than Mercury, with its own magnetic field.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Jupiter transfer', dv:6300},{label:'Capture → Ganymede orbit', dv:1100}]},
  {id:'callisto', name:'Callisto', kind:'moon', around:'jupiter', moonR:39, dotR:5, color:'#6f6a63', note:'The most heavily cratered body known — outside the worst radiation, the safest Jovian base site.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Jupiter transfer', dv:6300},{label:'Capture → Callisto orbit', dv:900}]},
  {id:'saturn', name:'Saturn System', kind:'planet', r:188, dotR:12, color:'#e3c68a', note:'The ringed jewel — Titan and Enceladus make it a premier outer-system destination.',
    missions:['saturn_orbit'],
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Saturn transfer', dv:7000, note:'Gravity assists strongly recommended.'},{label:'Transfer → Saturn system capture', dv:1100}]},
  {id:'titan', name:'Titan', kind:'moon', around:'saturn', moonR:18, dotR:5, color:'#d98a3a', note:'A thick nitrogen atmosphere and methane lakes — you can aerobrake here, and almost fly.',
    missions:['titan_landing'],
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Saturn transfer', dv:7000},{label:'Capture → Titan (aerobrake)', dv:700, note:'The atmosphere does most of the braking.'}]},
  {id:'rhea', name:'Rhea', kind:'moon', around:'saturn', moonR:26, dotR:4, color:'#c8ccd0', note:'Saturn\'s second-largest moon — a cratered iceball.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Saturn transfer', dv:7000},{label:'Capture → Rhea orbit', dv:900}]},
  {id:'iapetus', name:'Iapetus', kind:'moon', around:'saturn', moonR:34, dotR:4, color:'#a9a09a', note:'Saturn\'s two-tone outer moon — bright ice on one hemisphere, dark material across the other.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Saturn transfer', dv:7000},{label:'Capture → Iapetus orbit', dv:1050}]},
  {id:'uranus', name:'Uranus System', kind:'planet', r:218, dotR:9, color:'#9fe3e0', note:'The tipped ice giant — orbiting on its side, a cold and distant frontier.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Uranus transfer', dv:7700},{label:'Transfer → Uranus system capture', dv:1000}]},
  {id:'titania', name:'Titania', kind:'moon', around:'uranus', moonR:15, dotR:4, color:'#b8a89a', note:'Uranus\'s largest moon — fault canyons across an icy crust.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Uranus transfer', dv:7700},{label:'Capture → Titania orbit', dv:800}]},
  {id:'oberon', name:'Oberon', kind:'moon', around:'uranus', moonR:21, dotR:4, color:'#9a8a80', note:'The outermost large Uranian moon — ancient, dark, cratered.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Uranus transfer', dv:7700},{label:'Capture → Oberon orbit', dv:700}]},
  {id:'neptune', name:'Neptune System', kind:'planet', r:246, dotR:9, color:'#3a6ed0', note:'The windiest world — supersonic storms on the outermost ice giant.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Neptune transfer', dv:8200},{label:'Transfer → Neptune system capture', dv:1100}]},
  {id:'triton', name:'Triton', kind:'moon', around:'neptune', moonR:16, dotR:4, color:'#cfe0e6', note:'A captured Kuiper-belt world orbiting backwards, with nitrogen geysers — likely an ocean within.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Neptune transfer', dv:8200},{label:'Capture → Triton orbit', dv:900, note:'Retrograde orbit makes capture geometry tricky.'}]},
  {id:'pluto', name:'Pluto', kind:'dwarf', r:272, dotR:4, color:'#caa884', note:'The classic ninth — a nitrogen-ice dwarf with a heart-shaped plain, far out in the Kuiper Belt.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Pluto transfer', dv:8800, note:'A decade-plus cruise even with assists.'},{label:'Transfer → Pluto orbit', dv:1300, note:'No atmosphere — all propulsive capture.'}]},
  {id:'charon', name:'Charon', kind:'moon', around:'pluto', moonR:18, dotR:4, color:'#a59b91', note:'Pluto\'s large binary companion — the pair orbit a shared barycenter above Pluto\'s surface.',
    legs:[{label:'Surface → LEO', dv:9400},{label:'LEO → Pluto transfer', dv:8800},{label:'Pluto transfer → Charon orbit', dv:1400}]},
  {id:'oort', name:'Oort Cloud', kind:'cloud', r:320, color:'#8fb3c8', truth:'schematic', sources:['oort_cloud'], note:'A hypothesized spherical reservoir of icy bodies roughly 2,000–100,000 AU from the Sun and a likely source of long-period comets. Schematic reference only; no campaign mission targets it.',
    legs:[{label:'Reference distance from the Sun', dv:0, note:'Not a flight plan or reachable campaign destination.'}]},
];

/* ---------- M2: crew & life support ---------- */
const DAILY_CONSUMABLE = 0.005; // t per crew per day (~5 kg: O2 + water + food + packaging)
const CAPSULE = { base:0.5, perCrew:0.4, les:0.3 }; // tonnes
const ECLSS = {
  open:    {id:'open',    name:'Open-Loop',           recovery:0.00, sysBase:0.05, perCrew:0.05, research:null},
  partial: {id:'partial', name:'CO₂/Water Recovery',  recovery:0.60, sysBase:0.40, perCrew:0.12, research:'eclss_partial'},
  closed:  {id:'closed',  name:'Closed-Loop',         recovery:0.90, sysBase:1.20, perCrew:0.18, research:'eclss_closed'},
};
const TEST_LEVELS = [
  {name:'No campaign',         rel:0.00, cost:0.0, months:0},
  {name:'Static fire',         rel:0.05, cost:0.6, months:1},
  {name:'Uncrewed test flight',rel:0.12, cost:2.5, months:3},
];
// Crew & Life Support research that improves recycling (e.g. bioregenerative loops)
// pushes consumable recovery beyond the base ECLSS tier — directly shrinking the
// supply mass you must lift. Only applies once you have an actual recycling system
// (partial/closed tier), and can never reach a perfect 100% closed loop.
const LS_RECOVERY_CAP=0.98;
function lsRecoveryBonus(){ return researchEffectSum('lsRecovery'); }
function eclssRecovery(eclssId){
  const t=ECLSS[eclssId]||ECLSS.open;
  return t.recovery>0 ? Math.min(LS_RECOVERY_CAP, t.recovery + lsRecoveryBonus()) : t.recovery;
}
function lifeSupport(m, eclssId){
  const t=ECLSS[eclssId]||ECLSS.open;
  const recovery = eclssRecovery(eclssId); // base tier + crew-research recycling bonus (capped)
  const consumables = m.crew*m.days*DAILY_CONSUMABLE*(1-recovery);
  const system = t.sysBase + t.perCrew*m.crew;
  const capsule = CAPSULE.base + CAPSULE.perCrew*m.crew + (state.research.launch_escape?CAPSULE.les:0) + (state.capsule?capsuleExtra(m):0); // OV-P4b
  const total = capsule + system + consumables + (m.payload||0);
  return {consumables, system, capsule, total, recovery, baseRecovery:t.recovery};
}

/* ---------- difficulty (design §13: math exposure / forgiveness) ----------
   Difficulty NEVER touches the rocket equation — Δv math is identical in both
   modes. It scales economy, reliability forgiveness, and how much of the math
   is exposed. Napkin: friendlier numbers, equations under the hood. Engineer:
   sub-scale budgets, green-company unreliability, full math on display. */
const DIFFICULTY={
  napkin:{
    label:'Napkin', tag:'Forgiving',
    blurb:'Back-of-the-envelope mode. The budget is roomier, hardware is more reliable, and the rocket equation stays under the hood — you see the results, not the derivations.',
    startMoney:8.0, overhead:0.08, relBonus:0.12, relFloor:0.55, relCap:0.985,
    payoutMult:1.25, buildCostMult:0.85, showEquations:false, govFloor:0.05
  },
  engineer:{
    label:'Engineer', tag:'Detailed & unforgiving',
    blurb:'Slide-rule mode. Tight abstracted budgets, the unreliability of a green company, and the full rocket-equation math exposed at every step. This is a detailed simulation setting, not a claim of literal historical fidelity.',
    startMoney:3.5, overhead:0.12, relBonus:0.0, relFloor:0.35, relCap:0.95,
    payoutMult:1.0, buildCostMult:1.0, showEquations:true
  },
  custom:{
    label:'Custom', tag:'Your rules',
    blurb:'Set every knob yourself. Drag the sliders below to dial in budget, overhead, reliability, payouts, build cost, and whether the rocket-equation math is on display.',
    // these double as the seed defaults for state.customDifficulty
    startMoney:5.0, overhead:0.12, relBonus:0.06, relFloor:0.45, relCap:0.97,
    payoutMult:1.1, buildCostMult:0.95, showEquations:true, custom:true
  }
};
// Adjustable knobs for Custom mode: key, label, slider range, and value formatter.
const CUSTOM_KNOBS=[
  {key:'startMoney',    label:'Starting capital',  min:2,    max:20,   step:0.5,   fmt:v=>fM(v)},
  {key:'overhead',      label:'Monthly overhead',  min:0.02, max:0.30, step:0.01,  fmt:v=>fM(v)},
  {key:'relBonus',      label:'Reliability bump',  min:0,    max:0.25, step:0.01,  fmt:v=>(v>0?'+':'')+Math.round(v*100)+'%'},
  {key:'relFloor',      label:'Reliability floor', min:0.20, max:0.80, step:0.05,  fmt:v=>Math.round(v*100)+'%'},
  {key:'relCap',        label:'Reliability cap',   min:0.80, max:0.999,step:0.005, fmt:v=>(v*100).toFixed(1)+'%'},
  {key:'payoutMult',    label:'Mission payouts',   min:0.5,  max:2.0,  step:0.05,  fmt:v=>'×'+v.toFixed(2)},
  {key:'buildCostMult', label:'Build cost',        min:0.5,  max:1.5,  step:0.05,  fmt:v=>'×'+v.toFixed(2)}
];
function customDefaults(){
  const c=DIFFICULTY.custom, o={};
  CUSTOM_KNOBS.forEach(k=>o[k.key]=c[k.key]);
  o.showEquations=c.showEquations;
  return o;
}
function diff(){
  const m=(state&&state.difficulty)||'engineer';
  if(m==='custom') return Object.assign({label:'Custom',tag:'Your rules',custom:true}, customDefaults(), (state&&state.customDifficulty)||{});
  return DIFFICULTY[m] || DIFFICULTY.engineer;
}
function diffLabel(m){ return (DIFFICULTY[m]&&DIFFICULTY[m].label)||'Engineer'; }
