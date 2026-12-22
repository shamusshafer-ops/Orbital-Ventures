// Eval follow-up #5 (2026-12-22) — proven vs advanced parts: part reliability is a subsystem hazard that counts at the cap,
// and advanced parts qualify over flights. Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
function mature(mid){ newGame('engineer'); state.successes=12; RESEARCH.forEach(r=>{ if(r.track==='testing') state.research[r.id]=true; }); state.activeMission=mid||'first_sat'; }
function odds(slot,id){ state.parts=defaultParts(); if(slot) state.parts[slot]=id; const m=curMission(), v=computeVehicle(), sim=m.profile?simulateMission(m):null; return {R:effectiveReliability(m,v,sim,m.crew>0), v, rep:subsystemReport(m,v,sim,m.crew>0)}; }
const sub=(o,k)=>o.rep.subsystems.find(x=>x.key===k).rel;

// ---------- the case that used to do nothing: a program at the reliability cap ----------
mature(); const base=odds();
check('process reliability is at the cap', base.v.reliability>=diff().relCap-1e-9);
check('steel is safer at the cap', odds('tank','steel').R>base.R+1e-4);
check('…through structures', sub(odds('tank','steel'),'structures')>sub(base,'structures'));
check('better avionics is safer at the cap, in order', odds('avionics','triple').R>odds('avionics','standard').R && odds('avionics','standard').R>base.R+1e-4);
check('no fairing is riskier, an extended one safer', odds('fairing','none').R<base.R && odds('fairing','heavy').R>base.R);
check('Al-Li is never free, even qualified', (state.partHeritage={'tank:alli':6}, odds('tank','alli').R<base.R-1e-4));
check('parts no longer move the capped process number', ['alli','steel'].every(t=>odds('tank',t).v.reliability===base.v.reliability));

// ---------- qualification ----------
newGame('engineer'); state.activeMission='first_sat'; state.testLevel=0;
check('defaults are a zero-impact baseline', !partsHazardActive() && ['structures','avionics'].every(k=>partsHazardMult(k,curMission())===1));
check('a first Al-Li flight carries its full new-technology hazard', partHazard('tank','alli')===TANK_MATERIALS.alli.adv.haz);
{ let last=partHazard('tank','alli'), falling=true; const spec={parts:{tank:'alli',avionics:'basic',fairing:'standard'}};
  for(let i=0;i<PART_QUAL_FLIGHTS;i++){ creditPartHeritage(spec); const k=partHazard('tank','alli'); if(!(k<last)) falling=false; last=k; }
  check('each success lowers it, to the qualified hazard', falling && Math.abs(last-TANK_MATERIALS.alli.haz)<1e-9);
  creditPartHeritage(spec); check('credit stops at the cap', state.partHeritage['tank:alli']===PART_QUAL_FLIGHTS);
  check('only advanced parts are tracked', Object.keys(state.partHeritage).length===1);
  check('one material does not qualify another', partQualFlights('tank','composite')===0); }
state.parts={tank:'steel',avionics:'basic',fairing:'standard'}; state.partHeritage={};
creditPartHeritage({parts:{tank:'composite',avionics:'digital',fairing:'standard'}});
check('the flown spec earns the credit, not the bench', state.partHeritage['tank:composite']===1&&state.partHeritage['avionics:digital']===1);
state.partHeritage={}; state.testLevel=2; check('an uncrewed test flight counts toward qualification', partQualFlights('tank','alli')===PART_TEST_CREDIT[2]); state.testLevel=0;
state.year=2005; check('two eras on, the technology is off the shelf', partHazard('tank','alli')===TANK_MATERIALS.alli.haz); newGame('engineer');

check('no option is dominated: qualified digital is lighter and cheaper, triple stays safest', AVIONICS.digital.haz>AVIONICS.triple.haz&&AVIONICS.digital.mass<AVIONICS.triple.mass&&AVIONICS.digital.cost<AVIONICS.triple.cost);

// ---------- gates ----------
check('composite tanks and digital avionics are locked at the start', !partUnlocked('tank','composite')&&!partUnlocked('avionics','digital')&&partUnlocked('tank','alli'));
setPart('tank','composite'); check('a locked part cannot be fitted', curParts().tank==='standard');
check('nor stocked in the structures yard', !canBuildPartStock('tank:composite',1).ok);
state.research.composite_isogrid_structures=true; setPart('tank','composite'); check('research opens it', curParts().tank==='composite');
check('part gates name real research', Object.values(PART_TABLES).every(t=>Object.values(t).every(p=>!p.research||RESEARCH.some(r=>r.id===p.research))));

// ---------- crewed, options, go/no-go ----------
mature('first_astro'); if(curMission()&&curMission().crew>0){ const a=odds(), b=odds('fairing','none'); check('a crewed capsule ignores the fairing', Math.abs(a.R-b.R)<1e-12); } else check('crewed mission present', false);
mature(); state.parts=defaultParts(); { const before=JSON.stringify(state.parts), o=partOptions('tank',curMission());
  check('the picker shows the odds you then get', Math.abs(o.steel.odds-odds('tank','steel').R)<1e-12);
  state.parts=defaultParts(); partOptions('avionics',curMission()); check('previewing options changes nothing', JSON.stringify(state.parts)===before);
  check('Al-Li buys delta-v', o.alli.dv>o.standard.dv && o.composite.dv>o.alli.dv); }
newGame('engineer'); state.parts={tank:'alli',avionics:'basic',fairing:'standard'};
check('go/no-go lists unproven parts', unprovenParts().length===1 && unprovenParts({tank:'steel'}).length===0);
{ const old=launchGoNoGo; const keep=state.money; state.money=500; const g=launchGoNoGo(); check('…as a risk when the design can fly', !g||g.verdict==='blocked'||g.risks.some(r=>/Aluminum-lithium is new technology/.test(r))); state.money=keep; }

// ---------- a real flight, through the player path ----------
animEnabled=false; let rq=0;
function fly(kind, afterBuild){ newGame('engineer'); state.money=500; state.activeMission='first_flight'; state.stages=[{eng:'a4',count:1,prop:9}]; state.parts={tank:'alli',avionics:'basic',fairing:'standard'};
  queueBuild(true,'q'+(++rq)); let g=0; while(!hangarList().length&&g++<600) advanceDays(1);
  const h=hangarList()[0]; if(!h) return false; if(afterBuild) afterBuild();
  const n0=state.flights||0; let t=0; while(t++<80){ _devForceOutcome=kind; launchFromHangar(h.id,h.hullId,'f'+(++rq)); if((state.flights||0)>n0) return true; advanceDays(5); } return false; }
check('a success flies', fly('success',()=>{ state.parts=defaultParts(); }));
check('…and qualifies the flown Al-Li tank by exactly one flight, though the bench had moved on', state.partHeritage['tank:alli']===1);
check('a loss flies', fly('loss')); check('…and earns no qualification', !state.partHeritage['tank:alli']);
console.log(`${pass}/${pass+fail} checks passed`); if(fail) process.exitCode=1;
