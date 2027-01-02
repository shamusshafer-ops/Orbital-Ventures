// OV-C5.4: who was first is separate from what a contract pays; rivals' real dates; an honest race page; parts under the team limit.
let pass=0, fail=0;
function check(name,ok,why){ if(ok) pass++; else { fail++; console.log('FAIL:',name,why===undefined?'':JSON.stringify(why)); } }
rollMissionEvents=()=>null; rollWeather=()=>({id:'clear',adverse:false,pen:0}); liveCallFlag=()=>null; maybeRivalDisaster=()=>{}; checkPoaching=()=>{};
const clear=()=>{ _pendingSetback=null; _pendingRivalDisaster=null; hideModal(); }, day=()=>{ advanceDays(1); clear(); };
const text=h=>String(h).replace(/<[^>]+>/g,' ').replace(/\s+/g,' '), M=id=>missionById(id);
const V=RIVALS.find(r=>r.firsts.some(f=>f.missionId==='crew_orbit')), CF=V.firsts.find(f=>f.missionId==='crew_orbit'), key=V.id+'|'+CF.name;
function fresh(){ newGame('engineer'); seedRNG(7); animEnabled=false; hideModal(); state.uiLayer='advanced'; state.money=3000; state.rep=600; state.science=500; state.specialCooldown=999; for(const r of RESEARCH) if((r.eraMin||0)<=2){ state.research[r.id]=true; for(const e of [].concat(r.effect.engine||[],r.effect.engines||[])) state.unlocked[e]=true; } for(const m of ['first_flight','sounding','reach_space','high_alt','reentry_test','first_astro','first_sat']) state.completed[m]=true; }
function fly(id){ state.stages=[{eng:'kerolox_mk3',count:5,prop:170},{eng:'hydrolox_up',count:1,prop:40},{eng:'vernier_v',count:1,prop:6}]; state.activeMission=id; if(!readyAstronauts().length){ hirePersonnel(availablePool().find(p=>roleOf(p.id)==='astro').id); let g=0; while(!readyAstronauts().length&&g++<400) day(); } if(computeVehicle().totalDv<effectiveReqDv(M(id))) applyAutoSize(); queueBuild(true,'q'+id); let g=0,h; while(!(h=hangarList().find(x=>x.missionId===id))&&g++<900) day(); _devForceOutcome='success'; launchFromHangar(h.id,h.hullId,'f'+id); clear(); }

/* ---- which missions show which feats ---- */
fresh(); check('nothing flown, nothing shown', !featDone('crew_orbit')&&!featDone('jupiter_flyby')&&!featDone('belt_survey'));
for(const [id,feat,want] of [['multi_day','crew_orbit',true],['endurance','crew_orbit',true],['first_astro','crew_orbit',false],['tanker_leo','crew_orbit',false],['jupiter_orbit','jupiter_flyby',true],['belt_mining','belt_survey',true],['mars_orbit','luna_landing',false],['multi_day','luna_landing',false]]){ fresh(); state.completed[id]=true; check(`${id} ${want?'shows':'does not show'} ${feat}`, featDone(feat)===want); }
fresh(); delete state.completed.first_sat; state.completed.first_astro=true; check('a hop is not a satellite', !featDone('first_sat')); state.completed.multi_day=true; check('a crew in orbit is', featDone('first_sat'));

/* ---- a real Multi-Day flight before Crewed Orbit ---- */
fresh(); { check('the race is on', racesFor().some(x=>x.m.id==='crew_orbit')); const pay0=estMissionPayout(M('crew_orbit'),false), mom=rivalStateFor(V).momentum; fly('multi_day');
  check('Multi-Day flew, Crewed Orbit did not', !!state.completed.multi_day&&!state.completed.crew_orbit);
  check('the race is over', !racesFor().some(x=>x.m.id==='crew_orbit')&&featDone('crew_orbit'));
  check('the log says why, once', state.log.filter(l=>/was also/.test(l.text||l.msg||l.t||JSON.stringify(l))&&/Crewed Orbit is still open/.test(JSON.stringify(l))).length===1);
  check('the rival loses momentum', rivalStateFor(V).momentum<mom);
  check('the contract is still open', !state.completed.crew_orbit&&missionFlyable(M('crew_orbit'))&&PROGRAMS.find(p=>p.id==='mercury').missions.some(id=>!state.completed[id]));
  fireRivalFirst(V,CF); check('a rival who follows cannot scoop it', !state.scooped.crew_orbit&&state.rivalFired[key]); check('and the contract pays in full', Math.abs(estMissionPayout(M('crew_orbit'),false)/pay0-1)<0.15,[pay0,estMissionPayout(M('crew_orbit'),false)]);
  check('the Rivals page says matched', (renderRivals(),/Matched later/.test($('rivalsCard').innerHTML))); check('they are not said to be first', !/did it first/.test(rivalRaceLine('crew_orbit'))&&/before|beat/.test(rivalRaceLine('crew_orbit')),rivalRaceLine('crew_orbit'));
  const m1=rivalStateFor(V).momentum; fly('crew_orbit'); check('flying it later pays, and is not a second blow to the rival', !!state.completed.crew_orbit&&rivalStateFor(V).momentum>=m1-1e-9); }
fresh(); fireRivalFirst(V,CF); check('a rival who is first does scoop it', state.scooped.crew_orbit===true&&/did it first/.test(rivalRaceLine('crew_orbit')));

fresh(); { state.completed.multi_day=true; const m0=rivalStateFor(V).momentum, n=state.log.length; creditFeats(M('crew_orbit')); check('a feat already shown costs the rival nothing more', rivalStateFor(V).momentum===m0&&state.log.length===n); }

/* ---- when rivals really did things ---- */
fresh(); state.year=1951; state.month=4; fireRivalFirst(V,CF); check('the real month is kept', rivalClaimYear(V,CF)===1951&&rivalClaimAbs(V,CF)===absMonth()); { const e=chronicleEntries().find(x=>x.who===V.name); check('the chronicle uses it', e&&e.abs===absMonth(),e); } check('so does the message', /in 1951\./.test(rivalRaceLine('crew_orbit')));
delete state.rivalDates; check('an older save falls back to history', rivalClaimYear(V,CF)===CF.year); { const back=JSON.parse(JSON.stringify(state)); check('and still draws', !/undefined|NaN/.test(chronicleRecordHTML()+rivalsPageHTML())&&!!back); }

/* ---- the race page ---- */
fresh(); { state.trackingStations=[]; const m=M('luna_landing'), e=raceEntry(m); check('a tracking station has a price', e.needs.some(t=>/tracking station: \$.*ready at once/.test(t)),e.needs); const s=TRACKING_STATIONS.filter(x=>!x.reqResearch||state.research[x.reqResearch]).sort((a,b)=>a.setup-b.setup)[0], m0=state.money; check('the card offers it', new RegExp("buildTrackingStation\\('"+s.id).test(raceCardHTML(racesFor().find(x=>x.m.id==='luna_landing')))); buildTrackingStation(s.id); check('and then stops', !/buildTrackingStation/.test(raceCardHTML(racesFor().find(x=>x.m.id==='luna_landing')))); check('and that is what it costs', Math.abs(m0-state.money-s.setup)<1e-6&&trackingStationCount()===1&&!raceEntry(m).needs.some(t=>/tracking/.test(t))); }
fresh(); { const x=racesFor().find(y=>y.known&&!y.lost), e=raceEntry(x.m), v=(gap,o)=>raceVerdict(Object.assign({},x,{day:1000+gap}),Object.assign({},e,{at:null,soonest:1000,undated:false},o))[0];
  check('behind: it says so', /can’t beat/.test(v(-1))); check('a year or less: only just', /Only just possible/.test(v(RACE_TIGHT_DAYS-1))&&/Only just possible/.test(v(100,{undated:true}))); check('more than a year: there is time', /time to beat/.test(v(RACE_TIGHT_DAYS))); check('unsettled steps: no date', /can’t put a date/.test(v(RACE_TIGHT_DAYS,{undated:true}))); }
fresh(); { state.trackingStations=[]; const need=needsTrackingNetwork, m=M('first_sat'); state.stages=[{eng:'kerolox_mk3',count:3,prop:90},{eng:'hydrolox_up',count:1,prop:12}]; state.money=1; const a=raceEntry(m); needsTrackingNetwork=()=>true; const b=raceEntry(m), open=TRACKING_STATIONS.filter(x=>!x.reqResearch||state.research[x.reqResearch]).map(x=>x.setup), low=Math.min(...open);
  check('the cheapest station you can build, counted in the cash', a.fits&&b.fits&&Math.abs(b.short-a.short-low)<0.011&&b.needs.some(t=>t.includes(fM(low))),[a.short,b.short,open]); check('the prices differ, so this means something', new Set(open).size>1,open); needsTrackingNetwork=need; }
/* The earliest date must really be one nobody can beat: the smallest rocket, started today, may not arrive sooner. */
fresh(); { const m=M('crew_orbit'); state.stages=[{eng:'kerolox_mk3',count:1,prop:5}]; state.engineStock={}; state.partStock={}; const e=raceEntry(m); check('a floor when the bench cannot fly it', !e.fits&&e.soonest!==null); const start=absDay(); state.stages=[{eng:'kerolox_mk3',count:5,prop:170},{eng:'hydrolox_up',count:1,prop:40},{eng:'vernier_v',count:1,prop:6}]; const f=raceEntry(m); check('a rocket that works is not earlier than the floor', f.fits&&f.soonest>=e.soonest,[f.soonest-start,e.soonest-start]); }

/* ---- parts and the team limit ---- */
fresh(); { for(const r of RESEARCH) if((r.eraMin||0)<=3) state.research[r.id]=true; state.year=1965; state.staff=[]; state.engineHeritage=Object.fromEntries(Object.keys(ENGINES).map(k=>[k,20])); state.activeMission='first_sat'; state.stages=[{eng:'kerolox_mk3',count:3,prop:90},{eng:'hydrolox_up',count:1,prop:12}]; const odds=p=>{ state.parts=Object.assign({tank:'standard',avionics:'basic',fairing:'standard'},p); state.partHeritage={'avionics:digital':9,'tank:composite':9}; return shownOdds(M('first_sat'),computeVehicle()); };
  const c=teamRelCeiling(), base=odds({}); check('the limit binds here', c<1&&Math.abs(base-c)<1e-9,[c,base]); const good=odds({avionics:'triple'}); check('better guidance counts without a team', good>base+1e-4,[base,good]); check('but a team still matters far more', good-base<(1-c)/2); 
  for(const d of CORE_DEPTS) state.staff.push({id:ENGINEERS.find(e=>e.specialty===d).id,morale:80}); check('with a full team there is no limit to move', teamRelLimit(M('first_sat'),computeVehicle(),null,false)===1&&odds({})>base); }

/* ---- the lab ---- */
fresh(); { state.activeResearch=null; for(const r of RESEARCH) if(r.eraMin===2) delete state.research[r.id]; state.science=0; state.science=0; state.flights=9; const n=scienceShortNode(), item=()=>needsYouItems().find(i=>i.key==='science-short'); check('a lab waiting for science is mentioned', !!n&&!!item(),n&&n.id); if(n&&item()) check('with the project and the amount', JSON.stringify(item()).includes(n.name)); state.science=999; check('and not when it has enough', !item()); }
console.log(`${pass}/${pass+fail} progression checks passed`); process.exit(fail?1:0);
