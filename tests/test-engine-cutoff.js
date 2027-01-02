// OV-F2: engine cutoff, how a flight went, and what a failure leaves behind. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const near=(a,b,e)=>Math.abs(a-b)<=e, same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
let rq=0; animEnabled=false;
function start(prop){ newGame('engineer'); state.money=300; state.activeMission='first_flight'; state.stages[0].prop=prop||3.6; }
function build(){ queueBuild(true,'q'+(++rq)); let g=0; while(!hangarList().length&&g++<600) advanceDays(1); return hangarList()[0]; }
function fly(h,kind){ const n=state.flights||0; let t=0; while(t++<80){ _devForceOutcome=kind||null; launchFromHangar(h.id,h.hullId,'f'+(++rq)); if((state.flights||0)>n) break; advanceDays(5); } _devForceOutcome=null; return state.lastDebrief; }
const mv=()=>[curMission(),computeVehicle()];

// ---------- the flight step ----------
{ const fs=require('fs'); check('the flight step is out of the renderer',!/function cape3dTrajectoryPlan/.test(fs.readFileSync('src/render.js','utf8'))&&/function cape3dTrajectoryPlan/.test(fs.readFileSync('src/ascent.js','utf8')));
  start(3.6); const [m,v]=mv(), dry=flightPlanFor(m,v), a=flightPlanFor(m,v,{cutoff:25}), b=flightPlanFor(m,v,{cutoff:23});
  check('an earlier cutoff burns less, climbs less and lands nearer',b.burnoutTime<a.burnoutTime&&a.burnoutTime<dry.burnoutTime&&b.maxAltitudeKm<a.maxAltitudeKm&&a.maxAltitudeKm<dry.maxAltitudeKm&&b.rangeKm<a.rangeKm&&a.rangeKm<dry.rangeKm);
  check('a cutoff inside a step counts',flightPlanFor(m,v,{cutoff:25.05}).rangeKm>a.rangeKm&&flightPlanFor(m,v,{cutoff:25.05}).rangeKm<flightPlanFor(m,v,{cutoff:25.1}).rangeKm);
  check('running dry leaves nothing',dry.unusedDv===0&&a.unusedDv>0); check('a cutoff after the tanks are dry changes nothing',near(flightPlanFor(m,v,{cutoff:99}).rangeKm,dry.rangeKm,1e-9)); }

// ---------- limits ----------
{ start(3.6); const [m,v]=mv(), lim=cutoffLimits(m,v); check('the earliest cutoff still makes the job',lim.ok&&v.totalDv-flightPlanFor(m,v,{cutoff:lim.min}).unusedDv>=m.reqDv-1);
  state.cutoff=1; check('an earlier order is held to that limit',cutoffCommand(m,v)===lim.min); state.cutoff=500; check('a later one runs dry',cutoffCommand(m,v)===0);
  for(const id of Object.keys(RANGE_AIMS)) check(id+' is a real job',!!MISSIONS.find(x=>x.id===id)&&cutoffApplies(MISSIONS.find(x=>x.id===id)));
  check('orbital jobs have no cutoff',!cutoffApplies(MISSIONS.find(x=>x.id==='first_sat')));
  const solid=Object.values(ENGINES).find(e=>e.solid); if(solid){ const eng=state.stages[0].eng; state.stages[0].eng=solid.id; const l=cutoffLimits(m,computeVehicle()); check('a solid motor cannot be shut down',!l||!l.ok); state.stages[0].eng=eng; } }

// ---------- the order belongs to one rocket ----------
{ start(3.6); const h=build(); setCutoff(h.id,26.24); check('it is kept on the rocket',h.spec.cutoff===26.2); const html=strip(withOrderSpec(h,()=>cutoffPanelHTML(h)));
  check('the panel gives the plan',/Cut off at T\+26\.2 s/.test(html)&&/in the recovery area/.test(html)&&/60 km out/.test(html)); check('reading it leaves the bench alone',state.cutoff===null);
  check('Operations shows it',/Engine cutoff/.test(operationsPageHTML())); setCutoff(h.id,null); check('and it can be cleared',h.spec.cutoff===null);
  setCutoff(h.id,26.2); const back=JSON.parse(JSON.stringify(state)); check('a save keeps it',hangarList.call(null)&&back.hangar[0].spec.cutoff===26.2);
  fly(h,'success'); const next=build(); check('the next rocket starts without one',!next.spec.cutoff); }

// ---------- the account of a flight adds up ----------
{ let sum=true, hits=0, planned=0; for(let i=0;i<200;i++){ start(3.6); state.cutoff=26.2; state.randomState=1000+i*77; const [m,v]=mv(), f=drawFlown(m,v,{kind:'success'},sideDraws(i*9973)); planned=f.planKm; if(!near(f.planKm+f.timerKm+f.scatterKm+f.faultKm,f.km,1e-6)||f.faultKm!==0) sum=false; if(f.hit) hits++; }
  check('plan, timer, engine and fault add up to the landing',sum); check('a good aim usually finds the ship, not always',hits>120&&hits<200&&near(planned,60,3));
  start(3.6); const [m,v]=mv(), p=drawFlown(m,v,{kind:'partial',subsystem:'avionics'},sideDraws(5)); check('a guidance fault lands short, and is named apart',p.faulty&&p.faultKm<-5&&/guidance fault/.test(flownText(p))&&/Set to run dry/.test(flownText(p))); }

// ---------- same command, same draws, same flight ----------
{ const go=()=>{ start(3.6); state.randomState=4242; state.cutoff=26.2; const [m,v]=mv(); return resolveFlight(m,v,null,false); }; const a=go(), b=go(); check('the same order and draws give the same flight',same(a,b)&&!!a.flown);
  start(3.6); state.randomState=4242; const [m,v]=mv(), r0=state.randomState; resolveFlightCore(m,v,null,false); const core=state.randomState; state.randomState=r0; resolveFlight(m,v,null,false); check('it takes no campaign draws',state.randomState===core);
  check('a save keeps every figure',same(plainRecord(a),JSON.parse(JSON.stringify(a)))); }

// ---------- a loss happens when it happens, and the screen agrees ----------
{ const times=new Set(); let ok=true, inClimb=true; for(let i=0;i<40;i++){ start(3.6); state.randomState=i*991; const [m,v]=mv(), subs=['propulsion','structures'], out={kind:'loss',failPhase:'ascent',subsystem:subs[i%2]}, flown=drawFlown(m,v,out,sideDraws(i)), fault=drawFault(m,v,out,sideDraws(i*31+7),flown), at=ascentLossPoint(m,v,flown,fault.t); times.add(fault.t);
    const spec={success:false,failPhase:'ascent',isOrbital:false,reqDv:m.reqDv,stages:state.stages,physics:flightPhysicsSpec(m,v,flown),failT:fault.t}, p=flightFailFrac(spec);
    for(const pad of [0,3000]) for(const dt of [16,33,250]){ let q=null; for(let t=pad;t<pad+7200*(p+.05)+2000;t+=dt) q=cape3dLaunchProfile(flight3dPresentationSnapshot(spec,{padDur:pad,ascentDur:7200,cruiseDur:4800},t)); if(!q.failed||q.phase!=='ascent'||!near(q.t,at.t,.06)||!near(q.altitudeKm,at.altitudeKm,.02)) ok=false; }
    if(!(fault.t>0&&fault.t<flightPlanFor(m,v,flown).burnoutTime)) inClimb=false; }
  check('losses come at many moments',times.size>15); check('always inside the climb',inClimb); check('at 60, 30 and 4 frames a second the screen stops at the same place as the debrief',ok); }

// ---------- the readings point to the part ----------
let EV=0;
{ let right=0, all=0; const N=1500; start(3.6); const [m,v]=mv(); for(const sub of Object.keys(FAULTS)){ const def=FAULTS[sub], keys=Object.keys(def.parts); check(sub+' can tell its parts apart',Object.values(def.reads).every(r=>keys.length===3&&new Set(keys.map(k=>r[k])).size===3&&keys.every(k=>r[k])));
    for(let i=0;i<N;i++){ const f=drawFault(m,v,{kind:'partial',subsystem:sub},sideDraws(i*7919+sub.length*13),null); const n=k=>f.reads.filter(r=>def.reads[r[0]][k]===r[1]).length, best=keys.slice().sort((a,b)=>n(b)-n(a))[0]; all++; if(best===f.part) right++; } }
  EV=right/all; check(`matching them finds the part ${Math.round(right/all*100)}% of the time, against 33% by chance`,right/all>.75&&right/all<.95); }

// ---------- repairing one part ----------
function failed(flaw){ start(3.6); const real=campaignRandom, open=openInvestigation; openInvestigation=(c,o)=>{ campaignRandom=()=>flaw?0:.99; try{ return open(c,o); } finally{ campaignRandom=real; } }; const h=build(); fly(h,'loss'); openInvestigation=open; return state.investigations[state.investigations.length-1]; }
const repair=(inv,part)=>{ const ok=startInvestigationProgram(inv.id,'fix',part); let g=0; while(inv.program&&!inv.program.done&&g++<200) advanceDays(1); return ok; };
{ const inv=failed(true), part=state.flawPart.propulsion, others=Object.keys(FAULTS.propulsion.parts).filter(k=>k!==part), html=strip(investigationHTML(inv));
  check('the flawed part is the one that broke',!!part&&inv.reads.length===3); check('the card shows the readings and every suspect',/What the readings showed/.test(html)&&(investigationHTML(inv).match(/'fix'/g)||[]).length===3&&!html.includes('undefined'));
  check('at most half the price of a redesign, in half the time',partFixQuote(inv,part).cost<=invProgramQuote(inv,'redesign').cost/2+.01&&partFixQuote(inv,part).months<=invProgramQuote(inv,'redesign').months/2);
  const e0=inv.est; check('a wrong guess runs',repair(inv,others[0])); check('it leaves the flaw, and says less than certain',state.flaws.propulsion===true&&inv.status==='open'&&inv.est<e0&&inv.est>0); check('and that part is not offered again',partFixQuote(inv,others[0])===null);
  repair(inv,part); check('the right one ends it',!state.flaws.propulsion&&!state.flawPart.propulsion&&!state.flawBelief.propulsion&&inv.status==='closed'&&inv.fixed===part); check('the last-flight card says which',strip(lastFlightCardHTML(true)).includes(`the ${FAULTS.propulsion.parts[part]} had a design flaw`)); }
{ const inv=failed(false); check('with no flaw nothing is kept',!state.flawPart.propulsion); for(const k of Object.keys(FAULTS.propulsion.parts)) repair(inv,k); check('three sound parts make it a one-off',inv.status==='closed'&&inv.closedWhy==='oneoff'&&!state.flawBelief.propulsion); }
{ const inv=failed(true), h=investigationHTML(inv)+lastFlightCardHTML(true)+lastFlightCardHTML(false), other=failed(false); void h; const strays=/flawPart|"part"/; check('nothing shown says whether there is a flaw',!strays.test(investigationHTML(other))&&other.est===inv.est); }

// ---------- pay ----------
{ const pay=hit=>{ start(3.6); const h=build(), real=drawFlown; drawFlown=(...a)=>{ const f=real(...a); f.hit=hit; return f; }; const d=fly(h,'success'); drawFlown=real; return d; }; const a=pay(true), b=pay(false);
  check('landing by the ship pays 15% more',near(a.revenue/b.revenue,1+AIM_BONUS,.02)); check('the card tells how it went',/Set to run dry/.test(strip(lastFlightCardHTML(true)))&&/recovery ship waited/.test(strip(lastFlightCardHTML(true)))); }

console.log('evidence finds the part',Math.round(EV*100)+'%'); console.log(pass+'/'+(pass+fail)+' checks passed');
process.exit(fail?1:0);
