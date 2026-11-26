// Eval follow-up #4 (2026-11-26) — the reliability-only "Improvement" nodes outside Testing now cut one subsystem's hazard.
// Appended after harness.js + build/game.js.
let pass=0, fail=0;
function check(name,cond){ if(cond) pass++; else{ fail++; console.log('FAIL:',name); } }
const node=id=>RESEARCH.find(r=>r.id===id);
const CONVERTED=['flight_automation','quantum_navigation','high_gain_antenna','radiation_countermeasures','artificial_gravity','reactor_materials','bimodal_ntr','high_power_sep','deep_throttling','expander_cycle','full_flow_staged'];

// ---------- the data ----------
check('eleven nodes carry a hazard cut and no flat reliability', CONVERTED.every(id=>{ const e=node(id).effect; return e.hazard && !e.reliability && e.hazard.mult<1 && e.hazard.mult>=0.75 && SUBSYS_LABEL[e.hazard.sub]; }));
check('the Testing track is untouched', RESEARCH.filter(r=>r.track==='testing').every(r=>!(r.effect&&r.effect.hazard)));
check('"New option" nodes keep their flat reliability (owner, Phase 3)', ['digital_computer','redundant_avionics','autonomous_navigation','ai_mission_management','fleet_autonomy'].every(id=>node(id).effect.reliability>0 && !node(id).effect.hazard));
check('no reliability-only Improvement node remains outside Testing', RESEARCH.filter(r=>r.track!=='testing'&&researchKind(r)==='improvement'&&r.effect&&r.effect.reliability).every(r=>Object.keys(r.effect).length>1));
check('descriptions no longer promise flat reliability', CONVERTED.every(id=>!/\+\d% (crewed )?reliability/.test(node(id).desc) && /failure risk/.test(node(id).desc)));

// ---------- the process number no longer moves ----------
newGame('engineer'); state.successes=12;
const r0=curRel(); CONVERTED.forEach(id=>state.research[id]=true);
check('owning them leaves the capped process number alone', Math.abs(curRel()-r0)<1e-12);

// ---------- it counts at the cap, on the subsystem it names ----------
function relFor(mid, setup){
  newGame('engineer'); state.successes=12; RESEARCH.forEach(r=>{ if(r.track==='testing') state.research[r.id]=true; });
  state.activeMission=mid; if(setup) setup();
  const m=missionById(mid), v=computeVehicle(), sim=m.profile?simulateMission(m):null; return {m,v,sim,R:effectiveReliability(m,v,sim,!!m.crew), rep:subsystemReport(m,v,sim,!!m.crew)};
}
{ const a=relFor('first_sat'), b=relFor('first_sat',()=>{ state.research.flight_automation=true; });
  check('process reliability is at the cap here (the case that used to do nothing)', a.v.reliability>=diff().relCap-1e-9);
  check('Flight Automation lifts a capped flight', b.R>a.R+1e-6);
  const av=x=>x.rep.subsystems.find(s=>s.key==='avionics').rel;
  check('…through its avionics', av(b)>av(a)); }
{ const a=relFor('first_sat'), b=relFor('first_sat',()=>{ state.research.high_gain_antenna=true; state.research.quantum_navigation=true; });
  check('deep-space-only nodes do nothing in LEO', Math.abs(a.R-b.R)<1e-12);
  const c=relFor('mars_flyby'), d=relFor('mars_flyby',()=>{ state.research.high_gain_antenna=true; });
  check('…and help a deep-space profile', d.R>c.R+1e-6); }
{ const chem=()=>{ state.transfer={eng:'hydrolox_rl10',prop:20}; }, ntr=()=>{ state.transfer={eng:'ntr_nerva',prop:20}; };
  const a=relFor('mars_flyby',()=>{ chem(); }), b=relFor('mars_flyby',()=>{ chem(); state.research.reactor_materials=true; state.research.bimodal_ntr=true; });
  check('nuclear nodes do nothing for a chemical transfer stage', Math.abs(a.R-b.R)<1e-12);
  const c=relFor('mars_flyby',()=>{ ntr(); }), d=relFor('mars_flyby',()=>{ ntr(); state.research.reactor_materials=true; });
  check('…and help a nuclear-thermal one', d.R>c.R+1e-6);
  const e=relFor('mars_flyby',()=>{ chem(); state.research.expander_cycle=true; });
  check('Expander Cycle helps a hydrolox transfer stage', e.R>a.R+1e-6); }
{ const a=relFor('first_sat'), b=relFor('first_sat',()=>{ state.research.full_flow_staged=true; });
  check('Full-Flow Staged Combustion needs methalox launch engines', Math.abs(a.R-b.R)<1e-12);
  const c=relFor('first_sat',()=>{ state.stages.forEach(s=>s.eng='methalox'); }), d=relFor('first_sat',()=>{ state.stages.forEach(s=>s.eng='methalox'); state.research.full_flow_staged=true; });
  check('…and helps when the launch vehicle burns methane', d.R>c.R+1e-6); }
{ const a=relFor('mars_flyby'), b=relFor('mars_flyby',()=>{ state.research.radiation_countermeasures=true; state.research.artificial_gravity=true; });
  check('crew nodes help a long crewed flight', b.R>a.R+1e-6); }

// ---------- stacking floors ----------
newGame('engineer'); state.transfer={eng:'ntr_nerva',prop:20}; const mm=missionById('mars_flyby');
['reactor_materials','bimodal_ntr','deep_throttling'].forEach(id=>state.research[id]=true);
check('stacked cuts multiply', Math.abs(researchHazardMult('deep_propulsion',mm)-0.8*0.85*0.85)<1e-9);
state.transfer={eng:'hall_thruster',prop:20}; state.research.high_power_sep=true; state.research.expander_cycle=true;
check('only the cuts whose condition holds apply', Math.abs(researchHazardMult('deep_propulsion',mm)-0.85*0.8)<1e-9);
HAZARD_NODES.push({id:'_t',effect:{hazard:{sub:'deep_propulsion',mult:0.1}}}); state.research._t=true;
check('stacking floors at ×0.5', researchHazardMult('deep_propulsion',mm)===RESEARCH_HAZARD_FLOOR);
HAZARD_NODES.pop(); delete state.research._t;

// ---------- the R&D card says what it does ----------
check('the tooltip names the subsystem and the condition', /−20%<\/b> deep-space propulsion failure risk with a nuclear transfer engine/.test(techModifierText(node('reactor_materials')).join(' ')) && /counts even at the reliability cap/.test(techModifierText(node('flight_automation')).join(' ')));

// ---------- the Last Flight card names the node that cuts the failed subsystem ----------
{ newGame('engineer'); state.money=500; RESEARCH.forEach(r=>{ if(!/high_gain_antenna|quantum_navigation|flight_automation/.test(r.id)) state.research[r.id]=true; });
  state.year=1990; state.activeMission='mars_flyby'; state.transfer={eng:'hydrolox_rl10',prop:20};
  const hz=debriefHazardResearch('avionics', missionById('mars_flyby'));
  check('after an avionics loss on a deep flight, the card picks the strongest deep-space avionics cut', hz && hz.id==='high_gain_antenna');
  check('in LEO the deep-only nodes are not offered', (debriefHazardResearch('avionics', missionById('first_sat'))||{}).id==='flight_automation');
  const moves=debriefNextMoves({success:false, subsystem:'avionics', kind:'loss', missionId:'mars_flyby'});
  check('…and says what it buys on flights like this', moves.some(x=>/High-Gain Antennas/.test(x.label) && /−20% guidance failure risk on flights like this/.test(x.detail))); }

console.log(`hazard-research: ${pass}/${pass+fail}`);
if(fail) process.exitCode=1;
