/* OV-W3: from the pad to orbit without a break. The launch is timed to the orbit, the craft is where the climb left it, and the player flies on from there. */
{
let pass=0,total=0; const check=(n,ok,extra)=>{ total++; if(ok) pass++; else console.log('FAIL',n,extra===undefined?'':extra); };
const _els={}, _get=document.getElementById.bind(document); document.getElementById=id=>_els[id]||(_els[id]=_get(id));
const deg=180/Math.PI, near=(a,b,e)=>Math.abs(a-b)<=e, apart=(a,b)=>Math.acos(Math.max(-1,Math.min(1,ocDot(ocUnit(a),ocUnit(b)))))*deg;
newGame('engineer'); state.uiLayer='advanced'; state.money=500; for(const e in ENGINES) state.unlocked[e]=true; state.research.crew_capsule=true;

/* when the orbit passes over the pad */
for(const tilt of [28.5,35,51.6,90]) for(const node of [0,130]){ const u=liftoffMoment(tilt,node), s=ocPlaced(FM_RE,0,7800,tilt,node,u.past), p=worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,u.t); check(`tilt ${tilt}, node ${node}: the orbit is over the pad at liftoff`,apart(s.p,p)<.2,apart(s.p,p)); check(`tilt ${tilt}, node ${node}: it is this day, going north or level`,u.t>=absDay()*OC_DAY&&u.t<(absDay()+1)*OC_DAY&&s.v[2]>-60,[u.t-absDay()*OC_DAY,s.v[2]]); }

/* a real launch */
const m=flyOrbitAssetDeployment('capsule'), d=rocketDesign(m,'value'); state.stages=d.stages; state.boosters=d.boosters;
const h=makeHull({recovery:false},'t'); markHullLaunched(h.id,'t'); const ctx={m,v:computeVehicle(),sim:null,windowQuality:1,flightExpense:1,routine:false,crewed:false,outcome:{kind:'success',rel:.99,story:'',failPhase:null},rehearsed:false,famId:null,hullId:h.id,crewId:null,docking:dockingMissionCapability(m,dockingBuildCapability(m)),ab:{rel:0,payoutMult:1}};
let shown=null; const play=playMission, any=animEnabled; animEnabled=true; playMission=(spec,done)=>{ shown=spec; done(); }; finalizeLaunch(ctx,null); playMission=play; animEnabled=any; const c=orbitAssetList().find(x=>x.hullId===h.id);
check('the craft stays in orbit, and the film knows which it is',!!c&&!!c.path&&shown&&shown.flyOn===c.id,shown&&shown.flyOn);
const P=cape3dTrajectoryPlan(handPhysicsFor(ctx),{isOrbital:true,reqDv:m.reqDv}), end=P.points[P.points.length-1], up=c.path.t-P.burnoutTime, pad=worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,up);
check('the company clock stands at the moment the engine stopped',near(ocNow(),c.path.t,1e-3),[ocNow(),c.path.t]);
check('it is as high as the climb took it',near((ocLen(c.path.p)-FM_RE)/1000,end.altitudeKm,.5),[(ocLen(c.path.p)-FM_RE)/1000,end.altitudeKm]);
{ const over=worldUnder(c.path.p,c.path.t), km=apart(worldSpot(over.lat,over.lon,c.path.t),worldSpot(WORLD_PAD.lat,WORLD_PAD.lon,c.path.t))/deg*FM_RE/1000; check('it is as far from the pad over the ground as the climb went',near(km,end.xKm,25),[km,end.xKm]); check('and east of it',over.lon>WORLD_PAD.lon,over); }
for(const sec of [60,1500,6000]){ const a=ocAt(c.path,sec), b=orbitCoastSample(P,sec); check(`after ${sec} s the film and the orbit are at the same height`,near((ocLen(a.p)-FM_RE)/1000,b.altitudeKm,.5),[(ocLen(a.p)-FM_RE)/1000,b.altitudeKm]); check(`and going as fast`,near(ocLen(a.v),b.orbitMps,1),[ocLen(a.v),b.orbitMps]); }
{ const s=worldBody('sun',up), high=90-apart(pad,s); check('the film is dark when the pad is',shown.night===(high<-4),[shown.night,high]); }
{ const o=worldThings().find(x=>x.id===c.id); check('the world map has it in the same place',ocLen(ocLess(o.at(ocNow()),c.path.p))<1); }

/* the change-over, without 3D: nothing to press, nothing breaks */
check('without a film there is nothing to fly on from',flightFlyOn()===false&&!orbView);
{ const t=ocNow(); animState={spec:shown,coast:{sec:300,done:false},done:()=>{},raf:0}; check('the button knows its craft',flyOnCraft(animState)===c.id); let settled=0; animState.done=()=>{ settled++; }; check('flying on opens the orbit screen at that craft',flightFlyOn()===true&&!!orbView&&_orb.id===c.id); check('the flight was settled once',settled===1&&!animState); check('it goes on from the second the film had reached',near(_orb.t,t+300,1e-3),_orb.t-t); check('at the place the film had reached',near((ocLen(_orb.s.p)-FM_RE)/1000,orbitCoastSample(P,300).altitudeKm,.5)); closeOrbit(); }
{ animState={spec:Object.assign({},shown,{flyOn:null}),coast:{sec:300,done:false},raf:0}; check('a flight that leaves nothing up there has no such button',flyOnCraft(animState)===null); animState=null; }
{ openOrbit(c.id,{look:{yaw:1,pitch:.2,dist:30}}); check('the view begins where the film’s camera was',orbView.yaw===1&&orbView.dist===30&&orbView.ease===orbStandOff()); closeOrbit(); check('and nothing is left behind',!orbView&&!_orb&&!flyOnReady); }
console.log(`${pass}/${total} checks passed`); if(pass!==total) process.exitCode=1;
}
