/* OV-X1: a launch without a mission. */
let pass=0, fail=0; const check=(n,c,x)=>{ if(c) pass++; else { fail++; console.log('FAIL',n,x===undefined?'':JSON.stringify(x)); } };
const fresh=()=>{ newGame('engineer'); try{ hideModal(); }catch(e){} };
const setUp=(y=1969)=>{ fresh(); state.year=y; for(const e in ENGINES) if(!ENGINES[e].lowThrust&&!ENGINES[e].transferOnly) state.unlocked[e]=true; for(const r of RESEARCH) if(r.eraMin<=3) state.research[r.id]=true; state.money=5000; state.rep=2000; state.completed.first_sat=true; /* OV-X6: that goal has a suite of its own */ };
const rocket=m=>{ const d=rocketDesign(m,'value'); if(d.ok) Object.assign(state,{stages:d.stages,boosters:d.boosters,outside:d.outside||null}); return d; };
const hull=id=>{ const h=makeHull({recovery:false},id); markHullLaunched(h.id,id); return h; };
const ctxOf=(m,h,kind='success')=>{ const v=computeVehicle(); return {m,v,sim:null,windowQuality:1,flightExpense:v.buildCost,routine:false,crewed:m.crew>0,outcome:Object.assign({kind,rel:1,phases:null},kind==='success'?null:{subsystem:'propulsion',failPhase:'ascent',story:'It broke.'}),docking:dockingMissionCapability(m,dockingBuildCapability(m)),hullId:h.id,crewId:m.crew>0?state.assignedAstronaut:null,ab:{rel:0,payoutMult:1},maiden:true}; };
const astro=()=>{ const p=STAFF_POOLS.find(q=>q.role==='astro').list[0]; state.staff=(state.staff||[]).filter(s=>s.id!==p.id).concat({id:p.id,hiredAbs:0,trainedAbs:0}); state.assignedAstronaut=p.id; return p.id; };

/* the job */
setUp(); let m=freeStart();
check('there is a job',isFree(m)&&state.activeMission===m.id); check('asking again gives the same one',freeStart()===m&&freeJobs().length===1);
check('one aboard to begin with',m.crew===1&&m.days===14); check('it pays nothing',m.payout===0&&m.rep===0);
freeChange('seats',0); check('without a crew it is a pod',m.crew===0&&m.orbitDeployment.kind==='pod'&&m.payload===FREE_POD);
freeChange('seats',9); check('at most four',m.crew===4); freeChange('seats',2); freeChange('days',5000); check('air has an end',m.days===FREE_DAYS[1]); freeChange('days',30);
freeChange('name','  <b>Wanderer '); check('the name is clean',m.name==='bWanderer',m.name);
const bare=lvPayload(curMission()), cost0=computeVehicle().buildCost; freeChange('eng','aj10'); if(!m.free.go) freeChange('eng',freeEngines()[0].id); freeChange('prop',12);
check('a stage weighs what it weighs',Math.abs(lvPayload(curMission())-bare-inSpaceWet(m.free.go))<.01,[bare,lvPayload(curMission())]); check('and costs money',computeVehicle().buildCost>cost0); { const r=buildCostBreakdown(curMission()), k=Array.isArray(r)?r:r.rows; check('both sums agree on the cost',Math.abs(k[k.length-1].running-computeVehicle().buildCost)<.02,[k[k.length-1].running,computeVehicle().buildCost]); }
const F=freeFigures(m); check('fuel by the rocket equation',Math.abs(F.dv-FREE_JETS-ENGINES[m.free.go.eng].ispVac*G0*Math.log(F.total/F.dry))<1e-6&&F.dv>1000,F);
check('the engine list has no solids and no slow ones',freeEngines().every(e=>!e.solid&&!e.lowThrust)); const E0=m.free.go.eng; freeChange('eng','nonsense'); check('an unknown engine is none',m.free.go===null); freeChange('eng',E0); freeChange('prop',12);

/* where that would reach */
const P=freePlaces(); check('orbits, the Moon and four worlds',P.length===3+Object.keys(TRIP_TO).length,P.map(p=>p.name)); check('each way costs more than the one before',P.every(p=>p.ways.every((w,i)=>w.dv>0&&(!i||w.dv>=p.ways[i-1].dv))),P);
const moon=dv=>freeReach(dv,1,30).find(r=>r.name==='The Moon'); check('too little for the Moon',!moon(3000).best&&moon(3000).lack===120,moon(3000)); check('round it',/past/.test(moon(3200).best.how)); check('a crew is offered the way it gets home',/past/.test(moon(4100).best.how)); check('nobody aboard: it may stay',/to stay/.test(freeReach(4100,0,0).find(r=>r.name==='The Moon').best.how)); check('there and back',/and home/.test(moon(5000).best.how));
check('air is counted',freeReach(5000,1,3).find(r=>r.name==='The Moon').air===5); const far=freeReach(1e5,2,30).find(r=>r.name==='Mars'); check('Mars needs far more air',far.air>300,far); check('one way is said to be one way',freeReach(4400,1,900).some(r=>r.stuck),freeReach(4400,1,900));

/* the card */
freeChange('seats',1); freeChange('days',20); let html=freeCardHTML(); check('the card says what is left and where it reaches',/Left in orbit/.test(html)&&/The Moon/.test(html)&&/Give up/.test(html)); check('no undefined on it',!/undefined|NaN/.test(html)); selectMission('first_sat'); check('a mission on the bench: the way in',/No mission: just to orbit/.test(freeCardHTML())); selectMission(m.id);

/* a capsule that would not bring them home */
state.capsule=Object.assign(capsuleStock(m),{shield:15}); check('it stays on the ground',/would not get home/.test(freeWhy(m))&&!canLaunch(computeVehicle(),curMission(),null,false).ok); state.capsule=null; check('the stock one is fine',freeWhy(m)==='');

/* up it goes, with a crew */
astro(); freeSync(m); const d=rocket(curMission()); check('the engineers can draw a rocket for it',d.ok,d.why); check('it may be ordered',canLaunch(computeVehicle(),curMission(),null,false).ok||/NO_/.test(canLaunch(computeVehicle(),curMission(),null,false).reason||''),canLaunch(computeVehicle(),curMission(),null,false).why);
const q=launchCommitmentQuote(curMission(),computeVehicle(),null,false); check('no mission days are waited for',q.missionDays===0,q.missionDays);
const who=state.assignedAstronaut, before={money:state.money,rep:state.rep,sci:state.science||0,done:Object.keys(state.completed).length,proc:state.procDelivered||0}, h=hull('x1'); const want=freeFigures(m); quietFlight(()=>finalizeLaunch(ctxOf(curMission(),h),null));
let a=orbitAssetList().find(x=>x.hullId===h.id); check('it is in orbit',!!a&&a.status==='free'&&a.kind==='capsule'); check('under its own name',a.name===m.name); check('with its crew',a.crewId===who&&isCrewDeployed(who)&&state.assignedAstronaut===null); check('and its fuel',Math.abs(ocLeft(a)-want.dv)<2,[ocLeft(a),want.dv]); check('and its air',airLeft(a)===20&&a.resources.seats===1); check('its own design',shipOf(a)&&shipOf(a).go.eng===m.free.go.eng&&shipOf(a).go.prop===12,[a.vehicleSnapshot.ship,m.free]); check('a real orbit',!!a.path&&ocFigures(a.path).peri>150);
check('nobody paid',state.money===before.money&&state.rep===before.rep&&(state.science||0)===before.sci,[state.money-before.money,state.rep-before.rep]); check('no mission was completed',Object.keys(state.completed).length===before.done&&(state.procDelivered||0)===before.proc); check('the job is gone',!missionById(m.id)); check('the record is sound',orbitAssetErrors(a).length===0,orbitAssetErrors(a));
check('it survives a save',orbitAssetErrors(makeOrbitAsset(JSON.parse(JSON.stringify(a)))).length===0&&makeOrbitAsset(JSON.parse(JSON.stringify(a))).resources.air===20);

/* fuel is spent by its own mass and engine */
{ const c=JSON.parse(JSON.stringify(a)), was=ocLeft(c); ocSpend(c,1000); check('a burn costs what it says',Math.abs(was-ocLeft(c)-1000)<1e-6); const ve=c.resources.ve; check('the tonnes fit the rocket equation',Math.abs((c.resources.fuel+c.resources.dry)-(a.resources.fuel+a.resources.dry)*Math.exp(-(1000-FREE_JETS)/ve))<.001); }
{ const pod={kind:'pod',resources:{rendezvousDv:500,fuel:1,power:100}}; check('other craft are as they were',Math.abs(ocLeft(pod)-500-OC_VE*Math.log(1+1/.8))<1e-9); }
a.interfaces[0].services.fuel=true; state.depot=20; a.orbit.band='low'; check('a full tank takes no more',refuelOrbitAssetFromDepot(a.id,1,'t1').ok===false); a.resources.fuel-=3; check('one with room does',refuelOrbitAssetFromDepot(a.id,2,'t2').ok===true); check('up to the brim',refuelOrbitAssetFromDepot(a.id,2,'t3').ok===false);

/* the days go by */
check('the air is on the list of dates',outlinerItems().some(i=>/air for 3 more days/.test(i.label)&&i.etaDays===17),outlinerItems().map(i=>i.label)); check('the outpost screens open',(showOrbitAssetOperations(a.id),true));
for(let i=0;i<12;i++) advanceDays(1); check('twelve days on',airLeft(a)===8&&a.resources.spent===12,a.resources); for(let i=0;i<8;i++) advanceDays(1); check('the crew came home',!orbitAssetById(a.id)&&!isCrewDeployed(who)&&!!staffRecord(who)); check('it says so',state.log.some(l=>/air is used up/.test(l.msg||l.m||JSON.stringify(l)))); check('the flight is in their log',astronautFlights(who).some(x=>x.mission===a.name)); check('the capsule is back',hullById(h.id).status==='recovered',hullById(h.id).status);

/* without a crew */
m=freeStart(); check('the next one is another',m.id!=='fl_1'&&m.name==='Ship 2'); freeChange('seats',0); freeChange('eng',E0); freeChange('prop',6); rocket(curMission()); const h2=hull('x2'); quietFlight(()=>finalizeLaunch(ctxOf(curMission(),h2),null)); const b=orbitAssetList().find(x=>x.hullId===h2.id); check('a pod with a stage',b&&b.kind==='pod'&&airLeft(b)===null&&b.resources.fuel===6&&!!shipOf(b).go); const n0=orbitAssetList().length; advanceDays(200); check('it needs no air',orbitAssetList().length===n0);
b.resources.eng=Object.keys(ENGINES).find(e=>/LH₂/.test(ENGINES[e].prop||'')); b.hold=false; /* OV-P4d-4: it would spend some on holding its height */ if(b.path) b.path=null; const f0=b.resources.fuel; advanceDays(30); check('cold propellant boils away',b.resources.fuel<f0*.997&&b.resources.fuel>f0*.98,[f0,b.resources.fuel]);

/* one that fails, and one that is given up */
m=freeStart(); freeChange('seats',0); rocket(curMission()); const n=orbitAssetList().length; quietFlight(()=>finalizeLaunch(ctxOf(curMission(),hull('x3'),'loss'),null)); check('a lost one leaves nothing up',orbitAssetList().length===n); check('and may be tried again',!!missionById(m.id)); check('giving up',freeDrop(m.id)&&!missionById(m.id)&&!isFree(missionById(state.activeMission)));
m=freeStart(); check('a new ship after that',isFree(m)); state.buildQueue=[{id:'o1',missionId:m.id,monthsLeft:2,spec:queueSpecSnapshot(m)}]; const p0=JSON.stringify(m.free); check('an ordered ship is fixed',freeSet(m)&&freeChange('seats',0)===false&&!freeDrop(m.id)&&JSON.stringify(m.free)===p0); check('another can be planned beside it',freeStart()!==m); state.buildQueue=[];
/* before there are capsules */
fresh(); m=freeStart(); check('early on: no crew',m.crew===0); freeChange('seats',2); check('and none to choose',m.crew===0&&!/undefined|NaN/.test(freeCardHTML()));
/* the pictures */
check('the stage is drawn for a ship and for a mission, and for nothing else',rideStage(null)===null&&rideStage(MISSIONS.find(x=>x.id==='luna_orbit'))===state.transfer&&rideStage(MISSIONS.find(x=>x.id==='first_sat'))===null);
check('no way home is filmed for a ship that stays',!flightHasReentry({success:true,isOrbital:true,crewed:true,stays:true})&&flightHasReentry({success:true,isOrbital:true,crewed:true}));
console.log(`${pass}/${pass+fail} checks passed`); if(fail) process.exit(1);
