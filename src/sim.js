let state;
// OV-C1.3. Only simulation draws advance this saved Mulberry32 cursor.
// Rendering, audio and external graphics libraries may freely use Math.random.
function campaignRandom(){
  const seed=state.randomState>>>0;
  state.randomState=(seed+MULBERRY_INCREMENT)>>>0;
  return mulberryValue(state.randomState);
}
function newCampaignSeed(){ return Math.floor(Math.random()*4294967296); }
// Gate 1 state authority. Every new campaign is constructed here; callers never
// clone a live state or reuse a mutable default object.
function createFreshState(difficulty){
  const mode=DIFFICULTY[difficulty]?difficulty:'engineer';
  const customDifficulty=customDefaults();
  const startMoney=mode==='custom'?customDifficulty.startMoney:DIFFICULTY[mode].startMoney;
  return {
    schemaId:'ov-campaign-v1',
    company:'ORBITAL VENTURES',
    difficulty:mode, customDifficulty,
    year:1942, month:0, day:0, // month 0 = Jan; day 0..DAYS_PER_MONTH-1 (Time Granularity epic)
    money:startMoney, rep:0, sigma:0.12,
    successes:0, flights:0,
    research:{}, unlocked:{a4:true}, activeResearch:null,
    completed:{}, activeMission:'first_flight',
    stages:[{eng:'a4', count:1, prop:2.4}], // enough for First Flight, a little short for the Sounding Rocket
    boosters:{eng:null, count:0, prop:0}, // parallel strap-on boosters (count:0 = none)
    transfer:{eng:'hyper_storable', prop:10.0},
    descent:{eng:'hyper_storable', prop:6.0},
    ascent:{eng:'hyper_storable', prop:2.5},
    eclss:'open', testLevel:0, engineOut:false, landBy:null, /* OV-E7b: how the first stage comes back: {by, keep} */
    windows:{}, committedWindow:null, selectedBody:'moon', mapZoom:null,
    depot:0, depotUse:0,
    tab:'command', won:false, wonM2:false, wonM3a:false, wonM3aii:false, wonM3b:false, wonM3bii:false, over:false,
    log:[], annals:[], rivalFired:{}, rivalDates:{}, scooped:{}, rivalThreat:{}, rivalState:{}, rivalLead:0, bailouts:0,
    staff:[], assignedAstronaut:null, persEventCooldown:5, proceduralStaffDefs:[],
    departments:defaultDepartments(), // #19: org layer over hired staff (per-dept lead + training)
    econEvents:[], eventCooldown:6, pgmRoyalty:0, launchPolicy:'nominal', reflights:{}, review:null, lastDebrief:null, flightTeam:null, staticFixBonus:0, staticFixEng:null, flaws:{}, flawPart:{}, flawBelief:{}, cutoff:null, rider:0, lander:null, robot:null, outside:null, capsule:null, crafts:{}, craftNow:null, craftUp:[], craftSeq:0, probes:{}, probeSeq:0, quiet:null, knocks:[], landing:{hand:0,flown:0,rims:{},auto:null}, subsysTrim:{}, subsysTest:{}, investigations:[], invSeq:0, serviceDelivered:0, procDelivered:0, // spine step 2: absMonth of each recent paid re-flight, per mission
    passiveContracts:[], contractCooldown:{}, contractCancels:{}, contractSignings:{}, engineHeritage:{}, partHeritage:{}, // passive-income contracts (repeatable + cooldown + diminishing)
    publicSupport:SUPPORT_BASE, // #8: program politics — public mood dial
    production:{bays:1,foundry:1,pads:1,qa:1}, // #7: manufacturing capacity — leveled production lines
    engineStock:{}, // #7 sub-assemblies: pre-built engines in the yard (engId -> count)
    engineStockTested:{}, // #7 slice 3: bench-tested subset of engineStock (engId -> count)
    partStock:{}, // #7 sub-assemblies slice 2: pre-built tank sets / crew modules ("kind:sub" -> count)
    partStockTested:{}, // #7 slice 3: bench-tested subset of partStock ("kind:sub" -> count)
    delegation:null, // OV-C4.5: the standing order, or null (src/delegation.js)
    clients:{}, // OV-C3.2: lasting customer records by contract id (src/clients.js)
    ledger:null, // OV-C3.1: dated entries, monthly books and the forecast each month opened with (src/ledger.js)
    lastMonth:{revenue:0,expenses:0,net:0,flights:0}, // #18: rolling ops-summary ledger
    history:{}, // #18: missionId -> completion year, for the Home timeline
    metricHist:defaultMetricHist(), // #28: monthly trend buffers for dashboard sparklines
    metricArchive:defaultMetricArchive(), metricArchivePending:defaultMetricArchivePending(), // E0.5-B: full-run quarterly trends + incomplete quarter
    livery:defaultLivery(), // bench customization: cosmetic vehicle livery
    parts:defaultParts(), // BC2: performance parts (tank material / avionics / fairing)
    blueprints:[], // saved full ship designs (reloadable blueprints)
    frontPages:[], // P7: The Orbital Wire — headline records for the Chronicle scrapbook
    crisis:null, crisisDone:null, leoFlights:0, deepFlights:0, crisisHistory:[], crisisArchive:null, // P11/I3 + E0.5-B: recent crisis records plus aggregate archive
    researchNext:null, // I5: queued "start next" research pick — auto-starts once the active project finishes and it's affordable/eligible
    researchGoal:null, // #14: pinned research goal — the tech tree persistently highlights this node's full prereq chain (and the R&D rail shows steps remaining) until it's researched or unpinned
    trackingStations:[], // #89: built tracking-station ids (see TRACKING_STATIONS, data.js). Gate itself is OFF (TRACKING_NETWORK_LIVE=false) until slice 2 ships a build UI.
    ambition:'flag', programsAwarded:{}, ambitionFulfilled:false, look:{met:{},due:[],kept:[]}, // OV-C7.4: aims met, look backs to show and kept (src/look-back.js)
   
    facilities:{}, assemblyLayouts:{}, stationVisitSeq:0, // D2 visiting-berth reservations/visitors live on exact facility records
    orbitSec:0, orbitAssets:[], orbitAssetSeq:0, orbitMissionSeq:0, // D3 surviving free/docked spacecraft and separately launched targets
    orbitOps:[], orbitOpSeq:0, // D4 durable rendezvous, undock, relocation, return and transfer receipts
    dockingPresentation:{successful:0}, // D5 first-docking ceremony / proven routine playback
    fuelPrice:FUEL_BASE, fuelPrevPrice:FUEL_BASE, fuelBuyer:null,
    architectures:{}, science:0,
    vehicles:[], retiredVehicles:[], flownArchs:{}, activeVehicle:null, // #3: named vehicle lineages with heritage; OV-C1.4: retired records and architectures already flown
    assembleOrbit:false, // #6: orbital-assembly route toggle (per-launch, resets after flight)
    recovery:false, // M5: reusability — first-stage recovery fitted to the current design (persists)
    rehearsal:false, // #20 slice 4: pre-flight rehearsal fitted to this flight (per-launch, resets after flight)
    techLevel:{}, // #3: per-tech investment level for leveled technologies
    divisions:{}, // #4: research divisions (skill/exp/morale per division)
    partnerships:[], // #6: active research-partnership ids (accelerate a track for setup + upkeep)
    breakthroughCooldown:3, // #5: division R&D breakthrough rate-limiter
    relDebt:0, // #26: permanent reliability penalty from "ship it degraded" research setbacks
    powerSource:'solar', // Phase 2: vehicle power plant (solar/rtg/reactor)
    recentBuilds:[], // #7 slice 5: rolling ring buffer {at,units} of the last CADENCE_WINDOW months of builds
    recentLosses:[], // Option C: rolling {at,severity} of the last INVESTOR_CONF_WINDOW months of vehicle losses
    materials:defaultMaterialsState(), // #7 slice 6: per-commodity spot price + optional fixed-price contract
    buildQueue:[], hangar:[], hulls:[], hullSeq:0, orderSeq:0, flightLog:[], // OV-C4.1: flightLog is one record per flight (src/fleet.js)
    launchTxn:null, launchTxnSeq:0, requestReceipts:{}, // Gate 2: one foreground launch owner plus durable mutation receipts
    campaignRules:makeCampaignRules({ironman:false}), // Gate 3: immutable-at-creation rules; current campaigns are Standard
    debtRenegotiated:false, legacyPenalty:0, // one campaign-wide debt workout; explicit cumulative legacy cost
    insolvencySeq:0, insolvency:null, lastInsolvency:null,
    reorganizationSeq:0, reorganizationAttempts:0, reorganizationSuccesses:0, reorganization:null, lastReorganization:null,
    operatingSupport:null, // bounded 90-day post-success recurring-operations support; never ordinary cash
    padMonthAbs:-1, padMonthUsed:0, // CE2(b): launch-cadence — pad slots used in the current calendar month
    standingProd:null, juggernautReached:false, // CE2(c): juggernaut capstone — standing production line + milestone flag
    career:null, rescue:null, doctrine:null, // CE3(a): company doctrine (strategic identity) — null = undeclared/neutral
    lunarArch:null, // CE3(c): committed lunar architecture (LOR/Direct/EOR) — null = uncommitted
    uiLayer:'advanced', // #23: progressive UI complexity (basic/advanced/expert), independent of difficulty — newGame() starts Basic (#4)
    onboarding:{seen:{}, tabHidden:{}, newTabs:{}}, // #4: First Flight checklist — only what campaign state can't express
    loanInterest:0, // CE4(c): permanent monthly bridge-loan debt service
    eraSeen:0, eraStartSnapshot:{flights:0,playerFirsts:0,rivalFirsts:0,money:startMoney,rep:0}, // P6 6.1: canonical Pioneer-era baseline
  };
}
function resetSessionTransients(){
  try{ countPlay(Date.now()); keepCareer(); resetPlayClock(); }catch(e){} // OV-C5.1: close the career being left
  resetSimTransients();
  try{ if(typeof resetSaveTransients==='function') resetSaveTransients(); }catch(e){}
  try{ if(typeof resetShellTransients==='function') resetShellTransients(); }catch(e){}
  try{ if(typeof resetFlightTransients==='function') resetFlightTransients(); }catch(e){}
  try{ if(typeof resetRenderTransients==='function') resetRenderTransients(); }catch(e){}
}
function newGame(difficulty){
  resetSessionTransients();
  state=createFreshState(difficulty);
  state.randomState=newCampaignSeed();
  state.uiLayer='basic'; // #4 (2026-11-14): new campaigns start in Basic; the header View button switches
  state.onboarding.tracked=true; // #4: this campaign's checklist runs from step 1 (older saves that have flown count as done)
  log('info','Public-private venture founded in the alternate 1942 timeline. The pad is yours — go make some noise.');
  reconcileEngineMods(); // reset engine stats to base for a fresh company
  startLedger(); // OV-C3.1
  startCareer(); // OV-C5.1
}

/* ---------- helpers ---------- */
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
// Gregorian calendar core (added when the Time Granularity epic's flat 30-day/360-day
// abstraction was replaced with a real calendar). Two things now share one epoch but serve
// different jobs: (1) the CALENDAR -- absDay/dayToDate/advanceDays' month rollover -- uses
// real variable month lengths and the real leap-year rule below, so a displayed date is a
// genuine Gregorian date and the orbital-mechanics ephemeris (GAME_YEAR_DAYS, sim.js ~3700)
// derives every body's period from the real 365.2425-day year. (2) DURATIONS -- a build's
// "N months", perDay() rate conversion, fmtTimeLeft() countdowns -- stay pegged to the
// NOMINAL average month (GREGORIAN_YEAR_DAYS/12 ~= 30.4368d) via DAYS_PER_MONTH below, so a
// "$X/month" cost does not quietly vary depending on whether the current calendar month is
// January or February. Deliberately NOT the same axis: a duration has no fixed position on
// the calendar to derive a real month length from.
const GREGORIAN_YEAR_DAYS = 365.2425; // exact Gregorian average: 146097 days / 400 years
const MONTH_LENGTHS = [31,28,31,30,31,30,31,31,30,31,30,31]; // Jan..Dec, non-leap February
function isLeapYear(y){ return (y%4===0 && y%100!==0) || y%400===0; }
function monthLength(y,m){ return (m===1 && isLeapYear(y)) ? 29 : MONTH_LENGTHS[m]; }
function daysInYear(y){ return isLeapYear(y) ? 366 : 365; }
const $=id=>document.getElementById(id);
const fM=v=>GAME_TRUTH.currency.symbol+v.toFixed(2)+GAME_TRUTH.currency.suffix;
const fI=v=>Math.round(v).toLocaleString();
const ACTION_ROLES=Object.freeze(['primary','secondary','danger']);
function makeActionDescriptor(x){
  x=x||{};
  const subjectType=String(x.subjectType||''), subjectId=x.subjectId==null?null:String(x.subjectId), revision=Number(x.revision||0);
  // The fallback is deterministic: a second render of the same logical action must not
  // mint a different request identity. Callers with multiple actions for one subject
  // provide a semantic id explicitly (for example, queue:mission:nextOrder).
  const id=x.id||`action:${subjectType}:${subjectId||'none'}:r${revision}`;
  return {id:String(id),label:String(x.label||''),role:ACTION_ROLES.includes(x.role)?x.role:'secondary',enabled:x.enabled!==false,disabledReason:x.enabled===false?String(x.disabledReason||'Unavailable'):'',subjectType,subjectId,quote:plainRecord(x.quote||null),revision};
}
function actionDescriptorErrors(a){ const e=[]; if(!a||typeof a!=='object') return ['descriptor']; if(!a.id)e.push('id'); if(!a.label)e.push('label'); if(!ACTION_ROLES.includes(a.role))e.push('role'); if(!a.subjectType||!a.subjectId)e.push('subject'); if(!a.enabled&&!a.disabledReason)e.push('disabledReason'); if(!recordIsJsonSafe(a))e.push('json-safe'); return e; }
function actionButtonAttrs(a){ return `data-action-id="${esc(a.id)}" data-action-role="${esc(a.role)}" data-subject-type="${esc(a.subjectType)}" data-subject-id="${esc(a.subjectId||'')}" aria-label="${esc(a.label)}"${a.enabled?'':` disabled aria-disabled="true" title="${esc(a.disabledReason)}"`}`; }
function announceAction(message){ try{ const el=$('actionStatus'); if(el) el.textContent=String(message||''); }catch(e){} }
// #30 domain color-coding — the shared vocabulary. Each domain maps to a CSS custom property
// (defined in :root) so dynamic markup can tint to match the static .dom-* / .dombar-* classes.
const DOMAINS={
  economy:    {label:'Economy',     color:'var(--dom-economy)'},
  engineering:{label:'Engineering', color:'var(--dom-engineering)'},
  research:   {label:'Research',    color:'var(--dom-research)'},
  military:   {label:'Military',    color:'var(--dom-military)'},
  exploration:{label:'Exploration', color:'var(--dom-exploration)'},
  crew:       {label:'Crew',        color:'var(--dom-crew)'},
  warn:       {label:'Warning',     color:'var(--dom-warn)'},
};
function domColor(d){ return (DOMAINS[d]||{}).color || 'var(--ink)'; }
function domDot(d){ return `<span class="dom-dot" style="background:${domColor(d)}"></span>`; } // a small colored chip prefix
function dateStr(){return ((state.day||0)+1)+' '+MONTHS[state.month]+' '+state.year;} // "14 Mar 1962" — day-of-month is 1-based (Time Granularity)
function log(kind,msg,nav,detail){state.log.unshift({when:dateStr(),kind,msg,nav,detail}); if(state.log.length>40)state.log.pop();} // E1.5: optional 4th `detail` (plain text) — transient UI-only causal chain for failure entries, never persisted (JSON drops undefined)
// Tier 3.2 (2026-08-04): the persistent history archive, separate from the 40-entry live log above.
// The live log is a scrolling console (newest-first, capped, transient detail); annals are the
// permanent record of SIGNIFICANT events only — flights resolved, crises, facilities, research —
// stored oldest-first and surfaced in the Chronicle. A compact record (date, year, kind, one-line
// summary) with no nav/detail, so it serializes cheaply. Not every log() call becomes an annal; the
// caller decides, by choosing to call this. See the appendAnnal call sites for the significance
// predicate. Cap is generous (a full campaign produces a few hundred significant events); if it ever
// trips, oldest drops, standard ring-buffer.
const ANNALS_CAP=2000;
function appendAnnal(kind,summary,more){ // OV-C6.1: `more` is {type,about,day,key,first,note}; see record.js
  if(!summary) return;
  state.annals=state.annals||[];
  const day=more&&Number.isFinite(more.day)?more.day:absDay(), list=state.annals; let at=list.length;
  while(at>0&&list[at-1].day>day) at--; // a flight is settled after its stand-down has run, and belongs on the day it ended
  list.splice(at,0,makeCampaignAnnal({...more,day,when:dayToDate(day),y:absDayToParts(day).y,kind,msg:summary}));
  if(list.length>ANNALS_CAP) dropAnnal(list);
}
function curSigma(){return clampA(state.sigma * tankMaterial().sigmaMult, 0.02, 0.9);} // BC2: tank material scales structural coefficient
function curRel(){
  let base=0.65+0.025*Math.min(state.successes,12); // heritage: green company is genuinely unreliable
  // sum every completed node that buys reliability — now spread across the Testing & Reliability and Guidance & Avionics tracks (test_program, telemetry, QA, vibration, redundant avionics); track-agnostic so the split is balance-neutral
  for(const r of RESEARCH){ if(state.research[r.id] && r.effect && r.effect.reliability) base+=r.effect.reliability; }
  base+=techLevelEffectSum('reliability'); // #3: any reliability from leveled techs (still under relCap)
  base+=engRelBonus(); // M6: engineer team reliability bonus
  base+=diff().relBonus; // difficulty: forgiveness bump
  base-=relDebt(); // #26: lasting penalty from research setbacks shipped with the flaw unresolved
  return base; // note: effectiveReliability still clamps to diff().relCap, so the cap preserves balance
}
// #26: bounded reliability debt accumulated from "ship it degraded" research-setback calls
function relDebt(){ return Math.min(SETBACK_REL_DEBT_CAP, state.relDebt||0); }
// R&D epic slice 2b: research-driven engine performance. Completed nodes can carry
// effect.isp / effect.thrust (fractional); these accumulate (capped) and scale the
// LAUNCH-VEHICLE stages' Isp/thrust — the rocket equation itself is untouched, only
// its inputs. In-space legs (transfer/lander) are deliberately NOT scaled, so
// deep-space mass ratios stay as balanced and the buff is bounded to ascent.
const ISP_BONUS_CAP=0.10, THRUST_BONUS_CAP=0.15;
function researchEffectSum(key){ let s=0; for(const r of RESEARCH){ if(state.research[r.id] && r.effect && r.effect[key]) s+=r.effect[key]; } return s + techLevelEffectSum(key); }
function ispMult(){ return 1 + Math.min(ISP_BONUS_CAP, researchEffectSum('isp')); }
function thrustMult(){ return 1 + Math.min(THRUST_BONUS_CAP, researchEffectSum('thrust')); }
// R&D epic slice 6b: wire the new-track gate nodes to real economy effects.
// Manufacturing/Reuse cut build cost; Ground/Reuse cut launch-ops cost; Science
// multiplies mission science yield. All feed researchEffectSum.
// CE2 · Power Curve (2026-06-26): the ECONOMY effects (build cost, launch-ops cost,
// build time) are released from hard ceilings to a *diminishing-but-unbounded* curve so
// a maxed late-game company genuinely builds far cheaper/faster than a startup — felt
// power that never touches the rocket equation. PHYSICS effects (Isp, thrust, reliability
// → relCap) keep their hard caps elsewhere; those bound Δv/reliability so missions can't
// trivialise. sciYield is a *payout* multiplier (not a cost curve) so it stays bounded —
// reward inflation is CE4's concern, not this epic's.
// dimCurve is the identity at/below the old cap (so a save already sitting under the cap
// sees ZERO change — exact balance preservation) and bends smoothly past it: slope 1 at
// the cap (C1-continuous, no kink), asymptoting toward `asymptote` but never reaching it,
// so every further node still pays off and cost/time can never hit zero (no runaway).
const BUILD_CUT_CAP=0.30, LAUNCH_CUT_CAP=0.30, SCI_YIELD_CAP=0.50, BUILD_TIME_CAP=3;
const BUILD_CUT_ASYMP=0.80, LAUNCH_CUT_ASYMP=0.80, BUILD_TIME_ASYMP=6; // CE2 curve ceilings (asymptotic — never reached)
function dimCurve(sum, cap, asymptote){
  if(sum<=cap) return sum;                          // identity below the old cap — balance preserved exactly
  const span=asymptote-cap;                          // headroom past the cap (>0)
  return cap + span*(1-Math.exp(-(sum-cap)/span));   // smooth join (slope 1 at cap), → asymptote
}
function mfgBuildMult(){ return 1 - dimCurve(researchEffectSum('buildCostCut'), BUILD_CUT_CAP, BUILD_CUT_ASYMP); }
function groundLaunchMult(){ return 1 - dimCurve(researchEffectSum('launchCostCut'), LAUNCH_CUT_CAP, LAUNCH_CUT_ASYMP); }
function sciYieldMult(){ return (1 + Math.min(SCI_YIELD_CAP, researchEffectSum('sciYield'))) * (1 + sciStaffYieldBonus()); } // research term stays bounded (CE4 owns reward inflation); science staff add a separate staffing-derived multiplier (0 when unstaffed)
function buildTimeCut(){ return dimCurve(researchEffectSum('buildTimeCut'), BUILD_TIME_CAP, BUILD_TIME_ASYMP); } // #6c: months shaved (Manufacturing/Ground), now uncapped-on-curve
// ---------- CE3 slice (a): Company Doctrine — strategic identity ----------
// A one-time, semi-irreversible identity choice. Each doctrine grants a standing BONUS *and* a
// standing PENALTY (multipliers folded into the existing economy hooks below), so "what kind of
// company am I?" becomes a real trade, not a cosmetic label. state.doctrine=null = UNDECLARED —
// every doctrine multiplier defaults to 1 / delta 0, i.e. today's exact neutral behaviour, so a
// save with no doctrine is unchanged. The first declaration is free; switching afterward (doctrine
// drift) costs heavy capital + rep + months of upheaval, making it a commitment, not a menu.
const DOCTRINES = {
  reuse:     { name:'Reusability', icon:'♻', tag:'fly it, land it, fly it again',
    blurb:'Cheap launch ops above all — at the price of a harder, costlier R&D road and shakier early hardware.',
    effects:{ launch:0.80, rd:1.20, relEarly:-0.05 },
    pros:['−20% launch-ops cost'], cons:['+20% R&D cost','−5% reliability, fading over your first 12 flights'] },
  heavy:     { name:'Heavy-Lift', icon:'🏗', tag:'no payload too big',
    blurb:'Brute-force throw weight. Vehicles are cheaper to build but expensive to fly — you move mass, not pennies.',
    effects:{ build:0.85, launch:1.15 },
    pros:['−15% build cost'], cons:['+15% launch-ops cost'] },
  commercial:{ name:'Commercial', icon:'$', tag:'spaceflight as a business',
    blurb:'Chase the contract. Missions pay more, but the state keeps its distance — far less public funding.',
    effects:{ payout:1.20, gov:0.70 },
    pros:['+20% mission payout'], cons:['−30% government funding'] },
  statecraft:{ name:'Statecraft', icon:'★', tag:'an instrument of the nation',
    blurb:'A flag-planting national program. Generous public funding and prestige — but commercial work pays you less.',
    effects:{ gov:1.40, rep:1.25, payout:0.88 },
    pros:['+40% government funding','+25% reputation gain'], cons:['−12% mission payout'] },
  science:   { name:'Science', icon:'⚗', tag:'knowledge is the mission',
    blurb:'Discovery first. Missions yield far more science, but the flights pay less and R&D runs dearer.',
    effects:{ sci:1.40, payout:0.85, rd:1.10 },
    pros:['+40% mission science yield'], cons:['−15% mission payout','+10% R&D cost'] },
};
function activeDoctrine(){ return state.doctrine ? DOCTRINES[state.doctrine] : null; }
function doctrineMult(key){ const d=activeDoctrine(); return d && d.effects && d.effects[key]!=null ? d.effects[key] : 1; }
// reliability delta — an early-heritage penalty that fades to 0 by 12 successes (bounded)
function doctrineRelMod(){
  const d=activeDoctrine(); if(!d||!d.effects||d.effects.relEarly==null) return 0;
  const fade=Math.max(0, 1 - Math.min(state.successes||0,12)/12);
  return d.effects.relEarly*fade;
}
// CE3 slice (b): branch opportunity cost (branchAffinity). Depth in a research track DISCOUNTS
// its further nodes (a focused line compounds toward its capstone); tracks you've fallen behind
// on carry a SURCHARGE proportional to the gap below your most-developed track (the road not
// taken costs more). Purely derived from state.research + node.track — no new state, and at game
// start every track's affinity is 0 so the multiplier is exactly 1 (today's neutral behaviour).
// You can still get everything; focus just reaches its capstone far sooner than a generalist.
const BRANCH_DISC_PER=0.035, BRANCH_DISC_CAP=0.35;   // depth discount: per owned node in the track / cap
const BRANCH_SUR_PER=0.030,  BRANCH_SUR_CAP=0.30;    // neglect surcharge: per node of gap below your top track / cap
const BRANCH_MULT_FLOOR=0.55, BRANCH_MULT_CEIL=1.30; // net R&D-cost multiplier is clamped here (never free, never punitive)
function trackAffinity(track){ if(!track) return 0; let n=0; for(const r of RESEARCH){ if(r.track===track && state.research && state.research[r.id]) n++; } return n; }
function maxTrackAffinity(){ const seen={}; let mx=0; for(const r of RESEARCH){ if(state.research && state.research[r.id]){ seen[r.track]=(seen[r.track]||0)+1; if(seen[r.track]>mx) mx=seen[r.track]; } } return mx; }
function branchAffinityMult(track){
  const aff=trackAffinity(track);
  const discount=Math.min(BRANCH_DISC_CAP, BRANCH_DISC_PER*aff);            // your depth in THIS track
  const gap=Math.max(0, maxTrackAffinity()-aff);                            // how far behind your strongest line
  const surcharge=Math.min(BRANCH_SUR_CAP, BRANCH_SUR_PER*gap);            // the road not taken
  return clampA(1 - discount + surcharge, BRANCH_MULT_FLOOR, BRANCH_MULT_CEIL);
}
function rdCostOf(r){ return round2((r?r.cost:0)*doctrineMult('rd')*branchAffinityMult(r&&r.track)); } // doctrine + branch-affinity R&D price
// #1 science gate → spine step 8: science is a research CURRENCY. Every node past Pioneer costs banked
// science to start, scaled by its capital price and its era (SCI_COST_PER_M ⚛ per $M). Flights alone
// trickle enough for the early-orbital years; from the crewed era on, the tree needs the modules that
// make science — Science Division staff, the Orbital Observatory, station and base labs. Pioneer stays
// free so the opening is unchanged. A node's authored sciCost is a floor (the old flagship gates).
const SCI_COST_PER_M=[0, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.0];
function sciGateCost(r){ if(!r) return 0; const k=SCI_COST_PER_M[Math.min(SCI_COST_PER_M.length-1, r.eraMin||0)]||0; return Math.max(r.sciCost||0, Math.round((r.cost||0)*k)); }
function sciGateMet(r){ return (state.science||0) >= sciGateCost(r); }
// the cheapest node you could start right now but for science (era, prerequisites and capital all met)
function scienceShortNode(){
  let best=null;
  for(const r of RESEARCH){ if(state.research[r.id]||!reqsMet(r)||!researchEraMet(r)||sciGateMet(r)||state.money<rdCostOf(r)) continue; if(!best||sciGateCost(r)<sciGateCost(best)) best=r; }
  return best;
}
// where more science comes from, best available first — scientists, the Observatory, a lab, then flying
function scienceSourceAdvice(){
  const sci=availablePool().filter(p=>roleOf(p.id)==='sci').sort((a,b)=>b.skill-a.skill)[0];
  if(sci) return {title:`Hire: ${sci.name}`, detail:`A scientist produces about ${(sci.skill*SCI_STAFF_PER_MONTH).toFixed(1)} ⚛/month (${fM(sci.salary)}/mo salary).`, tab:'personnel', action:`hirePersonnel('${sci.id}')`};
  const obs=MISSIONS.find(m=>m.id==='space_telescope');
  if(obs && !state.scienceProgram && missionFlyable(obs)) return {title:`Launch: ${obs.name}`, detail:`The Observatory runs a ${TELESCOPE_SCI_BASE} ⚛/month science program for ${TELESCOPE_TERM/12|0} years.`, tab:'bench', missionId:obs.id};
  if(!Object.keys(state.facilities||{}).some(fid=>facilityBuilt(fid))) return {title:'Build a research station', detail:'Station and base labs produce science every month.', tab:'station'};
  return {title:'Fly new missions', detail:'First flights yield the most science; routine re-flights a little.', tab:'missions'};
}
// switching ("doctrine drift") is a real commitment: capital that grows with company size, rep, and time
const DOCTRINE_SWITCH_REP=20, DOCTRINE_SWITCH_MONTHS=6;
function doctrineSwitchCost(){ return round2(Math.max(8, (state.flights||0)*0.8 + 6)); }
function canSetDoctrine(id){
  if(!DOCTRINES[id]) return {ok:false,why:'unknown doctrine'};
  if(state.doctrine===id) return {ok:false,why:'already your doctrine'};
  if(!state.doctrine) return {ok:true, first:true};                         // first declaration is free
  if(state.money < doctrineSwitchCost()) return {ok:false,why:`switching costs ${fM(doctrineSwitchCost())}`};
  if(state.rep < DOCTRINE_SWITCH_REP) return {ok:false,why:`switching costs ${DOCTRINE_SWITCH_REP} rep`};
  return {ok:true, first:false};
}
function setDoctrine(id){
  if(!guardOrdinaryAction('Changing doctrine')) return false;
  const chk=canSetDoctrine(id); if(!chk.ok) return;
  if(chk.first){
    state.doctrine=id;
    log('ok',`Company doctrine declared: ${DOCTRINES[id].icon} ${DOCTRINES[id].name} — ${DOCTRINES[id].tag}.`);
  }else{
    const cost=doctrineSwitchCost();
    state.money=round2(state.money-cost); bookCash(-cost,'plan',`Doctrine: ${DOCTRINES[id].name}`); state.rep=Math.max(0,state.rep-DOCTRINE_SWITCH_REP);
    state.doctrine=id;
    log('note',`Doctrine drift — refocused to ${DOCTRINES[id].icon} ${DOCTRINES[id].name} at a cost of ${fM(cost)}, ${DOCTRINE_SWITCH_REP} rep and ${DOCTRINE_SWITCH_MONTHS} months of upheaval.`);
    advance(DOCTRINE_SWITCH_MONTHS);
  }
  render();
}
// R&D epic slice 3: Tech Levels — flagship technologies you keep investing in.
// After a leveled tech is researched (L1), capital + time raise it to L2..max; each
// level adds to the SAME isp/thrust/reliability accumulators above, so the existing
// caps still bound performance. Mirrors the #7 production-line level pattern.
const TECH_LEVELS = {
  cryo_upper: { name:'Cryogenic Engines', max:4, baseCost:4.0, costMul:1.7, months:5,
                names:['Atlas-Centaur','Saturn','Shuttle','Modern Reusable'],
                per:{ isp:0.02 } }, // +2% Isp per level beyond L1 (global Isp cap still applies)
  digital_computer: { name:'Flight Computers', max:3, baseCost:5.0, costMul:1.7, months:5,
                names:['Discrete Logic','Integrated Circuits','Fault-Tolerant AI'],
                per:{ reliability:0.015 } }, // +1.5% reliability per level beyond L1 (relCap still bounds it)
  full_vehicle_reuse: { name:'Vehicle Reuse', max:3, baseCost:8.0, costMul:1.7, months:6,
                names:['Refurbish','Rapid Reflight','Airline-like'],
                per:{ launchCostCut:0.02 } }, // deeper reuse keeps cutting launch-ops cost (capped)
  automated_factory: { name:'Automated Factory', max:3, baseCost:8.0, costMul:1.7, months:6,
                names:['Lights-out Line','Robotic Plant','Self-Replicating'],
                per:{ buildCostCut:0.02 } }, // a maturing factory keeps cutting build cost (capped)
};
function isLeveledTech(id){ return !!TECH_LEVELS[id]; }
function techLevel(id){ if(!state.research||!state.research[id]) return 0; return Math.max(1, (state.techLevel&&state.techLevel[id])||1); }
function techLevelName(id){ const d=TECH_LEVELS[id], l=techLevel(id); return (d&&d.names&&d.names[l-1])||('Level '+l); }
function techUpgradeCost(id){ const d=TECH_LEVELS[id]; return round2(d.baseCost*Math.pow(d.costMul, techLevel(id)-1)); }
function canUpgradeTech(id){
  const d=TECH_LEVELS[id]; if(!d) return {ok:false,why:'Not a leveled technology.'};
  if(!state.research||!state.research[id]) return {ok:false,why:'Research it first.'};
  if(techLevel(id)>=d.max) return {ok:false,why:'At maximum level.'};
  if(state.activeResearch) return {ok:false,why:'Another project in progress.'};
  if(state.money<techUpgradeCost(id)) return {ok:false,why:'Not enough capital.'};
  return {ok:true};
}
function upgradeTech(id){
  if(!guardOrdinaryAction('Technology upgrades')) return false;
  const chk=canUpgradeTech(id); if(!chk.ok) return;
  const d=TECH_LEVELS[id], cost=techUpgradeCost(id);
  state.money-=cost; bookCash(-cost,'research',`${(RESEARCH.find(x=>x.id===id)||{}).name} upgrade`,id);
  advance(d.months); // development time — the new level comes online after the work
  if(state.over){ render(); return; }
  if(!state.techLevel) state.techLevel={};
  state.techLevel[id]=techLevel(id)+1;
  log('ok',`${d.name} advanced to ${techLevelName(id)} (Level ${state.techLevel[id]}/${d.max}).`);
  render();
}
// total bonus contributed by leveled techs for an effect key (levels beyond L1)
function techLevelEffectSum(key){
  let s=0;
  for(const id in TECH_LEVELS){ const d=TECH_LEVELS[id]; if(d.per&&d.per[key]&&state.research&&state.research[id]) s+=d.per[key]*(techLevel(id)-1); }
  return s;
}

/* ---------- R&D epic slice 4: Research Divisions (first slice of #19) ----------
   Org-level depth above individual engineers (M6). Research is carried out by named
   divisions, each covering a few tracks. A division's QUALITY (skill + accumulated
   experience + morale) accelerates research in its tracks — a pure speed bonus that
   stacks with the engineer-team bonus. You invest capital to train a division
   (raise skill); experience grows as it completes projects; morale tracks financial
   health. Generalises the flat engRdSpeedBonus() into per-track speed. */
const DIVISIONS = [
  {id:'propulsion', name:'Propulsion Division',        tracks:['propulsion','nuclear','reuse'],          blurb:'Engines, combustion, nuclear, reusable boosters.'},
  {id:'structures', name:'Structures & Production Division', tracks:['structures','testing','manufacturing','ground'], blurb:'Airframes, materials, testing, factory & ground systems.'},
  {id:'avionics',   name:'Avionics & Software Division',tracks:['guidance','assembly','automation'],     blurb:'Guidance, flight computers, docking, automation & AI.'},
  {id:'lifesci',    name:'Life Sciences Division',     tracks:['crew'],                                  blurb:'Crew systems, life support, human factors.'},
  {id:'deepspace',  name:'Deep Space & Science Division', tracks:['deepspace','refueling','science'],    blurb:'Trajectories, deep-space ops, refueling/ISRU, science.'},
];
const DIV_EXP_FULL=8;        // completed projects for full experience credit
const DIV_SPEED_MAX=0.25;    // max fractional R&D-speed bonus from a top-quality division
const DIV_TRAIN_BASE=1.0;    // $M base training cost (escalates with skill)
const DIV_TRAIN_SKILL=0.12;  // skill gained per training investment
const DIV_TRAIN_MORALE=5;    // morale gained per training investment
const DIV_SKILL0=0.40, DIV_MORALE0=60; // starting skill / morale
function divisionDef(id){ return DIVISIONS.find(d=>d.id===id); }
function divisionState(id){ const s=(state.divisions&&state.divisions[id])||{}; return {skill:s.skill!=null?s.skill:DIV_SKILL0, exp:s.exp||0, morale:s.morale!=null?s.morale:DIV_MORALE0}; }
function divisionForTrack(track){ const d=DIVISIONS.find(x=>x.tracks.includes(track)); return d?d.id:null; }
function divisionForResearch(r){ return r?divisionForTrack(r.track||'propulsion'):null; }
function divisionExpLevel(id){ return Math.min(1, divisionState(id).exp/DIV_EXP_FULL); }
function divisionQuality(id){ const s=divisionState(id); return Math.max(0, Math.min(1, 0.5*s.skill + 0.3*divisionExpLevel(id) + 0.2*(s.morale/100))); }
function divisionSpeedBonus(r){ const id=divisionForResearch(r); if(!id) return 0; return divisionQuality(id)*DIV_SPEED_MAX; }
function divisionTrainCost(id){ return round2(DIV_TRAIN_BASE*(1+divisionState(id).skill*4)); }
// Experience improves quality without silently creating a standing organization.
// The first explicit training investment is the capitalization event that starts
// recurring division operations.
function divisionCapitalized(id){ return divisionState(id).skill>DIV_SKILL0+1e-9; }
function divisionTrainingUpkeepText(id){ return divisionCapitalized(id)?'no additional upkeep':`establishes ${fM(EMPIRE_DIV_OPEX)}/mo standing ops`; }

/* ===== #6 / R&D pillar — Research Partnerships =======================================
   Form a standing partnership with an external institution to accelerate one or more
   research TRACKS, in exchange for an upfront fee + ongoing monthly upkeep. A real
   strategic choice: a capped number of slots + the recurring cost mean you back only
   the tracks your program actually needs right now. Stacks additively (capped) with
   your engineers and Research Divisions on the active project's track. */
const PARTNERS = [
  {id:'university',    name:'University Aerospace Consortium', tracks:['structures','testing','guidance'], speed:0.18, setup:2.0, upkeep:0.08, minRep:30,  blurb:'Academic labs co-develop materials, test rigs and guidance — broad but modest acceleration.'},
  {id:'propulsion_lab',name:'National Propulsion Laboratory',  tracks:['propulsion','reuse'],              speed:0.30, setup:3.5, upkeep:0.14, minRep:70,  blurb:'A government engine lab — deep combustion and reusable-booster expertise.'},
  {id:'med_institute', name:'Aerospace Medical Institute',     tracks:['crew'],                            speed:0.32, setup:3.0, upkeep:0.12, minRep:95,  blurb:'Human-factors and life-support research for long-duration crews.'},
  {id:'planetary_sci', name:'Planetary Science Foundation',    tracks:['deepspace','refueling','science'], speed:0.24, setup:4.0, upkeep:0.15, minRep:130, blurb:'Trajectory science, ISRU chemistry and deep-space instrumentation.'},
  {id:'atomic',        name:'Atomic Energy Commission',        tracks:['nuclear'],                         speed:0.40, setup:6.0, upkeep:0.22, minRep:170, reqResearch:'deep_space', blurb:'Classified reactor work — the fast path through nuclear propulsion.'},
];
const PARTNERSHIP_CAP=3;       // simultaneous partnerships — you can't back every front at once
const PARTNER_SPEED_CAP=0.45;  // bound on the combined partner R&D-speed bonus for any one track
function partnerDef(id){ return PARTNERS.find(p=>p.id===id); }
function partnerActive(id){ return !!(state.partnerships && state.partnerships.indexOf(id)>=0); }
function partnerUnlocked(p){ if(!p) return false; if((state.rep||0)<p.minRep) return false; if(p.reqResearch && !(state.research&&state.research[p.reqResearch])) return false; return true; }
// fractional R&D-speed bonus a research node gets from active partnerships covering its track
function partnerSpeedBonus(r){ if(!r || !state.partnerships) return 0; const track=r.track||'propulsion'; let b=0;
  for(const id of state.partnerships){ const p=partnerDef(id); if(p && p.tracks.indexOf(track)>=0) b+=p.speed; }
  return Math.min(PARTNER_SPEED_CAP, b); }
function partnershipUpkeep(){ if(!state.partnerships) return 0; return round2(state.partnerships.reduce((a,id)=>{ const p=partnerDef(id); return a+(p?p.upkeep:0); },0)); }

/* ===== #89 — Tracking-station network (data model in data.js's TRACKING_STATIONS) ====================
   A hard requirement for new deep-space firsts (see needsTrackingNetwork/missionTechMet, data.js):
   build at least one of the three real DSN-analog sites to unlock them. Modeled directly on Research
   Partnerships just above (setup fee + ongoing upkeep, gated behind prerequisite research) but simpler:
   build-only for V1, no dissolve — decommissioning your only station would re-lock content that was
   flyable a moment ago, and there's no player-facing reason to want that yet.
   TRACKING_NETWORK_LIVE: the flag that actually turns the gate on. As of slice 2 (2026-07-17) the Map
   map's panel for the Earth carries the build panel (trackingPanelHTML, render.js), so the gate is now LIVE
   — a player who hits a locked deep-space mission has an in-game path to satisfy it. The flag is kept
   (rather than deleted) as a single kill-switch: flip to false to fully disable the requirement if a
   balance problem surfaces in playtest, without unwinding the wiring. Declared `let`, not `const` — the
   test suite flips it to exercise both gated and ungated branches, then restores it.
   NOTE: this was never run in a real browser (headless sandbox) — the marker cluster + build panel
   should get a real-browser eyeball before this is considered fully done (see ROADMAP.md #89 slice 2). */
let TRACKING_NETWORK_LIVE=true;
function stationDef(id){ return TRACKING_STATIONS.find(s=>s.id===id); }
function stationBuilt(id){ return !!(state.trackingStations && state.trackingStations.indexOf(id)>=0); }
function trackingStationCount(){ return (state.trackingStations||[]).length; }
function canBuildStation(id){
  const s=stationDef(id); if(!s) return {ok:false, why:'Unknown station.'};
  if(stationBuilt(id)) return {ok:false, why:'Already built.'};
  if(s.reqResearch && !(state.research && state.research[s.reqResearch])) return {ok:false, why:'Needs prerequisite research.'};
  if(state.money<s.setup) return {ok:false, why:'Not enough capital for the setup fee.'};
  return {ok:true, cost:s.setup};
}
function buildTrackingStation(id){
  if(!guardOrdinaryAction('Tracking-station construction')) return false;
  const chk=canBuildStation(id); if(!chk.ok) return;
  const s=stationDef(id);
  state.money-=s.setup; bookCash(-s.setup,'sitebuild',s.name); state.trackingStations=state.trackingStations||[]; state.trackingStations.push(id);
  log('ok', `Tracking station built — ${s.name} (${fM(s.setup)} setup · −${fM(s.upkeep)}/mo). Deep-space missions are online.`);
  render();
}
function trackingUpkeep(){ return round2((state.trackingStations||[]).reduce((a,id)=>{ const s=stationDef(id); return a+(s?s.upkeep:0); },0)); }
function canFormPartnership(id){
  const p=partnerDef(id); if(!p) return {ok:false, why:'Unknown partner.'};
  if(partnerActive(id)) return {ok:false, why:'Already partnered.'};
  if(!partnerUnlocked(p)) return {ok:false, why:(state.rep||0)<p.minRep?`Needs ${p.minRep} reputation.`:'Needs prerequisite research.'};
  if((state.partnerships||[]).length>=PARTNERSHIP_CAP) return {ok:false, why:`At the ${PARTNERSHIP_CAP}-partnership limit — dissolve one first.`};
  if(state.money<p.setup) return {ok:false, why:'Not enough capital for the setup fee.'};
  return {ok:true, cost:p.setup};
}
function formPartnership(id){
  if(!guardOrdinaryAction('Research partnerships')) return false;
  const chk=canFormPartnership(id); if(!chk.ok) return;
  const p=partnerDef(id); state.money-=p.setup; bookCash(-p.setup,'research',`Partnership: ${p.name}`); state.partnerships=state.partnerships||[]; state.partnerships.push(id);
  log('ok', `Partnership formed — ${p.name} (${fM(p.setup)} setup · −${fM(p.upkeep)}/mo). +${Math.round(p.speed*100)}% R&D speed on ${p.tracks.map(t=>(TRACKS.find(x=>x.key===t)||{}).label||t).join(', ')}.`);
  render();
}
function dissolvePartnership(id){
  if(!guardOrdinaryAction('Research partnerships')) return false;
  if(!partnerActive(id)) return; const p=partnerDef(id);
  state.partnerships=state.partnerships.filter(x=>x!==id);
  log('note', `Partnership with ${p.name} dissolved — its upkeep ends.`);
  render();
}
function canTrainDivision(id){
  if(!divisionDef(id)) return {ok:false,why:'Unknown division.'};
  const cost=divisionTrainCost(id);
  const establishes=!divisionCapitalized(id);
  const offer={cost, establishes, upkeepDelta:establishes?EMPIRE_DIV_OPEX:0, disclosure:divisionTrainingUpkeepText(id)};
  if(divisionState(id).skill>=1) return {...offer,ok:false,why:'Fully trained.'};
  if(state.money<cost) return {...offer,ok:false,why:'Not enough capital.'};
  return {...offer,ok:true};
}
function trainDivision(id){
  if(!guardOrdinaryAction('Division training')) return false;
  const chk=canTrainDivision(id); if(!chk.ok) return;
  const establishes=!divisionCapitalized(id);
  const cost=divisionTrainCost(id); state.money-=cost; bookCash(-cost,'research',`${divisionDef(id).name} training`);
  if(!state.divisions) state.divisions={};
  const cur=divisionState(id);
  state.divisions[id]={skill:Math.min(1, cur.skill+DIV_TRAIN_SKILL), exp:cur.exp, morale:Math.min(100, cur.morale+DIV_TRAIN_MORALE)};
  log('ok',`${divisionDef(id).name} trained${establishes?' and established':''} — skill now ${Math.round(state.divisions[id].skill*100)}% (−${fM(cost)}${establishes?`; +${fM(EMPIRE_DIV_OPEX)}/mo standing operations`:'; no additional upkeep'}).`);
  render();
}
function requestDivisionTraining(id){
  if(!guardOrdinaryAction('Division training')) return false;
  const d=divisionDef(id), chk=canTrainDivision(id);
  if(!d||!chk.ok) return false;
  if(!chk.establishes) return trainDivision(id);
  showModal(`<h2>Establish ${esc(d.name)}?</h2>
    <p class="muted" style="font-size:13px">The core team is already covered by base overhead. This first training investment expands it into a standing research division.</p>
    <div class="metrics" style="margin:10px 0;grid-template-columns:repeat(3,1fr)">
      <div class="metric"><div class="k">Training now</div><div class="v">${fM(chk.cost)}</div></div>
      <div class="metric"><div class="k">Standing operations</div><div class="v">${fM(chk.upkeepDelta)}/mo</div></div>
      <div class="metric"><div class="k">Skill gain</div><div class="v">+${Math.round(DIV_TRAIN_SKILL*100)}%</div></div>
    </div>
    <p class="muted" style="font-size:12px">Later training improves this division without adding another standing charge.</p>
    <button class="btn launch" style="width:100%" onclick="hideModal();trainDivision('${d.id}')">Confirm expansion · ${fM(chk.cost)} now + ${fM(chk.upkeepDelta)}/mo</button>
    <button class="btn ghost" style="width:100%;margin-top:6px" onclick="hideModal()">Keep the core team</button>`,false);
  return true;
}
function divisionGainExp(r){ const id=divisionForResearch(r); if(!id) return; if(!state.divisions) state.divisions={}; const cur=divisionState(id); state.divisions[id]={skill:cur.skill, exp:cur.exp+1, morale:Math.min(100,cur.morale+2)}; }
function tickDivisionMorale(){
  if(!state.divisions) state.divisions={};
  const healthy=state.money>0;
  for(const d of DIVISIONS){ const cur=divisionState(d.id); const target=healthy?70:25; const m=cur.morale + Math.sign(target-cur.morale)*0.6;
    state.divisions[d.id]={skill:cur.skill, exp:cur.exp, morale:Math.max(0,Math.min(100, m))}; }
}
/* R&D epic slice 5: Breakthrough Events — the division-driven sibling of the #9
   personnel breakthroughs (extends, doesn't duplicate: the #9 one is staff/trait-
   driven, this one is the active project's covering DIVISION). A higher-quality
   division rolls breakthroughs more often; each shaves months off the active
   project and lifts the division's morale. Rate-limited by its own cooldown. */
const BREAK_BASE_CHANCE=0.03, BREAK_QUALITY_SCALE=0.14, BREAK_GAP=4;
const BREAK_PHRASE={
  propulsion:'cracked a stubborn combustion-stability problem',
  nuclear:'stabilised a troublesome reactor design',
  structures:'found a markedly lighter structural layout',
  testing:'caught a hidden failure mode on the test stand',
  guidance:'simplified a thorny guidance algorithm',
  crew:'made a life-support breakthrough',
  deepspace:'refined the trajectory and navigation math',
  refueling:'improved the propellant-transfer process',
  assembly:'streamlined the rendezvous-and-docking procedure',
};
function checkDivisionBreakthroughs(){
  state.breakthroughCooldown=(state.breakthroughCooldown||0)-1;
  if(state.breakthroughCooldown>0) return;
  const ar=state.activeResearch; if(!ar || ar.monthsLeft<=1) return;
  const r=RESEARCH.find(x=>x.id===ar.id); if(!r) return;
  const divId=divisionForResearch(r); if(!divId) return;
  const q=divisionQuality(divId);
  if(campaignRandom() > BREAK_BASE_CHANCE + q*BREAK_QUALITY_SCALE) return; // higher quality → more frequent
  state.breakthroughCooldown=BREAK_GAP;
  const shave=Math.min(ar.monthsLeft-1, q>0.6?2:1);
  ar.monthsLeft=Math.max(1, ar.monthsLeft-shave);
  if(!state.divisions) state.divisions={}; const cur=divisionState(divId);
  state.divisions[divId]={skill:cur.skill, exp:cur.exp, morale:Math.min(100,cur.morale+4)};
  state.rep+=2;
  const phrase=BREAK_PHRASE[r.track]||'had a research breakthrough';
  log('ok',`⚡ BREAKTHROUGH! The ${divisionDef(divId).name} ${phrase} — ${shave} month${shave>1?'s':''} shaved off ${r.name}. +2 rep.`);
}
/* ---------- #26: Experimental research failures ----------
   The negative sibling of Breakthrough Events. While a project runs, it can hit a
   setback (combustion instability, a buckled test article, a guidance defect…) that
   pauses progress and forces a call: fund an emergency fix (capital, no delay), rework
   it properly (a schedule slip), or push it through with the flaw unresolved (a lasting
   reliability penalty via relDebt). Division quality lowers the odds, and a cooldown
   rate-limits it — exactly like breakthroughs. _pendingSetback freezes the research tick
   until resolved; the modal reuses the #20 anomaly-decision pattern. */
const SETBACK_BASE_CHANCE=0.05, SETBACK_QUALITY_SCALE=0.05, SETBACK_MIN_CHANCE=0.015, SETBACK_GAP=6;
const SETBACK_DELAY_MIN=2, SETBACK_DELAY_MAX=4;
const SETBACK_REL_DEBT=0.03, SETBACK_REL_DEBT_CAP=0.09;
const SETBACK_PHRASE={
  propulsion:'combustion instability destroyed a prototype on the test stand',
  nuclear:'a reactor test scrammed and set the program back',
  structures:'a structural test article buckled under load',
  testing:'the test campaign uncovered a flaw that needs rework',
  guidance:'a guidance-software defect failed verification',
  crew:'a life-support loop failed its qualification run',
  deepspace:'a navigation-model error invalidated months of analysis',
  refueling:'a cryogenic-transfer test sprang a leak',
  assembly:'the docking mechanism jammed in rehearsal',
};
let _pendingSetback=null;          // a research project paused at a setback decision (transient, like _pendingOps)
let _setbackCooldown=SETBACK_GAP;  // rate-limiter, mirrors state.breakthroughCooldown
function checkResearchSetback(){
  if(_pendingSetback) return;
  _setbackCooldown=(_setbackCooldown||0)-1;
  if(_setbackCooldown>0) return;
  const ar=state.activeResearch; if(!ar || ar.monthsLeft<=1) return; // need remaining work to disrupt
  const r=RESEARCH.find(x=>x.id===ar.id); if(!r) return;
  const divId=divisionForResearch(r);
  const q=divId?divisionQuality(divId):0.3; // a covered project (a trained division) fails less; uncovered work sits at a middling baseline
  const chance=Math.max(SETBACK_MIN_CHANCE, SETBACK_BASE_CHANCE - q*SETBACK_QUALITY_SCALE);
  if(campaignRandom()>=chance) return;
  _setbackCooldown=SETBACK_GAP;
  const delay=SETBACK_DELAY_MIN+Math.floor(campaignRandom()*(SETBACK_DELAY_MAX-SETBACK_DELAY_MIN+1));
  const fundCost=round2(Math.max(0.6, rdCostOf(r)*0.4)); // CE3(a): setback-recovery scales with the doctrine-adjusted R&D price
  _pendingSetback={ rId:r.id, rName:r.name, divId, phrase:SETBACK_PHRASE[r.track]||'hit an unexpected setback', delay, fundCost };
  log('bad',`⚠ R&D SETBACK — ${r.name}: ${_pendingSetback.phrase}. A decision is needed.`);
}
function maybeShowSetback(){ if(_pendingSetback) showSetbackModal(); }
function showSetbackModal(){
  const s=_pendingSetback; if(!s) return;
  const fundOk=state.money>=s.fundCost;
  showModal(`<h2 style="color:var(--bad)">⚠ Research setback</h2>
    <p><b>${s.rName}</b> — ${s.phrase}.</p>
    <p class="muted">Progress is halted until you make a call.</p>
    <button class="btn" onclick="resolveSetback('fund')" ${fundOk?'':'disabled'} title="${fundOk?'':'Not enough capital'}">Fund an emergency fix — ${fM(s.fundCost)} <span class="dim">· no delay</span></button>
    <button class="btn ghost" style="margin-top:8px" onclick="resolveSetback('delay')">Rework it properly — +${s.delay} mo <span class="dim">· free</span></button>
    <button class="btn ghost" style="margin-top:8px" onclick="resolveSetback('ship')">Push it through as-is <span class="dim">· −${Math.round(SETBACK_REL_DEBT*100)}% reliability, permanent</span></button>`);
}
function resolveSetback(choice){
  const s=_pendingSetback; if(!s) return;
  const ar=state.activeResearch;
  if(!ar || ar.id!==s.rId){ _pendingSetback=null; hideModal(); render(); return; } // research ended underneath us — just clear
  if(choice==='fund'){
    if(state.money<s.fundCost) return; // guarded; button is disabled when unaffordable
    state.money-=s.fundCost; bookCash(-s.fundCost,'research',`${s.rName} setback`,s.rId);
    log('note',`Emergency funding cleared the ${s.rName} setback — no schedule slip.`);
  } else if(choice==='delay'){
    ar.monthsLeft+=s.delay;
    if(s.divId){ const cur=divisionState(s.divId); state.divisions=state.divisions||{}; state.divisions[s.divId]={skill:cur.skill,exp:cur.exp,morale:Math.max(0,cur.morale-3)}; }
    log('note',`${s.rName} reworked properly — +${s.delay} mo to the schedule.`);
  } else { // ship it degraded
    state.relDebt=Math.min(SETBACK_REL_DEBT_CAP,(state.relDebt||0)+SETBACK_REL_DEBT);
    state.rep=Math.max(0,state.rep-1);
    log('bad',`${s.rName} pushed through with the flaw unresolved — a lasting −${Math.round(relDebt()*100)}% reliability penalty on every vehicle.`);
  }
  _pendingSetback=null; hideModal();
  if(state.money<0) gameOver(); else render();
  maybeShowMishap(); // if a logistics mishap also came due this tick, surface it now that the setback is cleared
  maybeShowHearing(); // then a pending budget hearing (E1.1, mutually exclusive with inquiry in practice)
}
/* ---------- 2.3: logistics route interruptions ----------
   A negative economy event (logi_mishap in ECONOMY_EVENTS, reqLogi-gated so it can only roll while
   a resupply shipment is actually in cruise) that threatens one randomly chosen in-transit shipment
   with a 20–45 day slip. The player decides: expedite (pay to hold the original arrival) or accept
   the delay for free. Mirrors _pendingSetback's transient pending-state + modal + resolve pattern;
   the slip is applied to the record's existing (persisted) arriveAbs only on 'accept', so no new
   persisted state and no SAVE_VERSION bump. */
const LOGI_MISHAP_DELAY_MIN=20, LOGI_MISHAP_DELAY_MAX=45;   // days added to the shipment's arrival on 'accept'
const LOGI_EXPEDITE_PER_MONTH=0.6;                          // expedite = fraction of a full month's resupply cost per 30 slip-days bought back
let _pendingLogiMishap=null;                                // a resupply shipment awaiting an expedite/accept decision (transient, like _pendingSetback)
// cost to hold the original schedule: scaled off the shipment's full (market-aware) resupply cost and the delay erased
function logiExpediteCost(facId, delay){ return round2(Math.max(0.4, resupplyCostFull(facId)*LOGI_EXPEDITE_PER_MONTH*(delay/30))); }
function triggerLogiMishap(inst){
  const flights=logiFlightsInTransit(); if(!flights.length) return; // reqLogi gate should guarantee ≥1; defensive
  const fl=flights[Math.floor(campaignRandom()*flights.length)];       // 2.3: exactly one shipment, picked at random
  const delay=LOGI_MISHAP_DELAY_MIN+Math.floor(campaignRandom()*(LOGI_MISHAP_DELAY_MAX-LOGI_MISHAP_DELAY_MIN+1));
  const def=facilityById(fl.facId);
  _pendingLogiMishap={ fltId:fl.id, facId:fl.facId, facName:def?def.name:'a facility', facIcon:def?def.icon:'📦',
    delay, expediteCost:logiExpediteCost(fl.facId, delay), blurb:inst.blurb };
  log('bad',`⚠ LOGISTICS MISHAP — ${_pendingLogiMishap.facIcon} ${_pendingLogiMishap.facName} resupply: ${inst.blurb} A decision is needed.`);
}
function maybeShowMishap(){ if(_pendingLogiMishap && !_pendingSetback) showMishapModal(); } // setback modal takes priority if both are pending
function showMishapModal(){
  const s=_pendingLogiMishap; if(!s) return;
  const payOk=state.money>=s.expediteCost;
  showModal(`<h2 style="color:var(--bad)">⚠ Resupply route interruption</h2>
    <p><b>${s.facIcon} ${s.facName}</b> — ${s.blurb}</p>
    <p class="muted">Its resupply shipment will arrive +${s.delay} days late unless you expedite it.</p>
    <button class="btn" onclick="resolveMishap('expedite')" ${payOk?'':'disabled'} title="${payOk?'':'Not enough capital'}">Expedite the shipment — ${fM(s.expediteCost)} <span class="dim">· holds its original arrival</span></button>
    <button class="btn ghost" style="margin-top:8px" onclick="resolveMishap('accept')">Accept the delay — +${s.delay} d <span class="dim">· free</span></button>`);
}
function resolveMishap(choice){
  const s=_pendingLogiMishap; if(!s) return;
  const fl=(state.activeFlights||[]).find(f=>f&&f.id===s.fltId);
  if(!fl){ _pendingLogiMishap=null; hideModal(); render(); return; } // shipment arrived/removed underneath us — nothing to delay
  const def=facilityById(s.facId);
  if(choice==='expedite'){
    if(state.money<s.expediteCost) return; // guarded; the button is disabled when unaffordable
    state.money-=s.expediteCost; bookCash(-s.expediteCost,'supply',`${def?def.name:'Site'} resupply expedited`,s.facId);
    log('note',`${def?def.icon+' '+def.name:'Facility'} resupply expedited — the shipment holds its original arrival (−${fM(s.expediteCost)}).`);
  } else { // accept the delay
    fl.arriveAbs=(fl.arriveAbs||0)+s.delay;
    log('bad',`${def?def.icon+' '+def.name:'Facility'} resupply delayed +${s.delay} d — arrival pushed back; the base draws down further before it lands.`);
  }
  _pendingLogiMishap=null; hideModal();
  if(state.money<0) gameOver(); else render();
  maybeShowHearing(); // then a pending budget hearing (E1.1)
}
/* P3's fund/decline failure inquiry was replaced by the Phase 2 investigation (see "failure learning"). */
// E1.7: space telescope standing program — term length, base monthly yield, and instrument-aging
// parameters. Base yield is deliberately modest (a fraction of a deep mission's science per month) since
// it compounds over the whole term rather than paying out once.
const TELESCOPE_TERM=60;          // months (5 years) before the program needs re-flying
const TELESCOPE_SCI_BASE=2;       // ⚛/month baseline drip
const TELESCOPE_HEALTH_DRAIN=1.2; // instrument wear per month absent a fault (slow — faults are the real driver)
const TELESCOPE_DISCOVERY_CHANCE=0.06; // per-month roll while the program is active
const TELESCOPE_FAULT_SHARE=0.35; // of discovery rolls, the fraction that are a fault (rest are windfalls)
const TELESCOPE_WINDFALL_SCI=8;   // flat bonus on a windfall roll
const TELESCOPE_FAULT_HEALTH=25;  // health lost if a fault is declined
const TELESCOPE_REPAIR_COST_FRAC=0.02; // fraction of current capital, floor below
const TELESCOPE_REPAIR_COST_FLOOR=0.4; // $M — max(floor, frac×basis) shape
/* ---------- #81: Sample-return disposition — bank vs sell ----------
   Every sciMission (space_telescope, sample_return, astrobiology, oort_precursor) used to bank a fixed
   sciYield windfall automatically on its first flight. This turns that windfall into a real choice,
   reusing the inquiry fund/decline modal shape: bank it (unchanged outcome — the windfall, computed with
   the same sciYieldMult/doctrineMult multipliers as before) or sell it (convert the same windfall into
   money at SCI_SELL_RATE). The baseline per-flight sciGain (present on every successful flight) is
   untouched either way — this only affects the prestige bonus. Gated identically to the line it replaces:
   first flight only, not routine, not procedural (the Deep-Space Sample Return contract carries no
   sciYield at all, by design — see its comment in data.js). */
const SCI_SELL_RATE=0.5; // $M per ⚛ if sold instead of banked — a first-pass number, not a final balance
                          // call: it roughly matches/beats a mission's own payout early (sample_return:
                          // 42⚛→$21M vs its $14M payout) and fades to irrelevant late (oort_precursor:
                          // 120⚛→$60M vs its own $1800M payout), so selling is tempting early, banking
                          // wins naturally once money stops being the bottleneck.
let _pendingSampleDecision=null; // a prestige science-mission windfall awaiting a bank/sell decision (transient, like _pendingHearing)
function triggerSampleDecision(m, sciAmount, data){ // data: measurements that were sent home, nothing that was brought
  if(_pendingSampleDecision){ // one at a time — extremely rare (two prestige flights resolving the same
    // tick via deferred arrivals); auto-bank rather than silently losing the second windfall or clobbering
    // the pending one.
    state.science=round2((state.science||0)+sciAmount);
    log('note',`${m.name}: sample data auto-banked (+${sciAmount} ⚛) — another disposition decision was already pending.`);
    return;
  }
  _pendingSampleDecision={ mName:m.name, sciAmount, moneyAmount:round2(sciAmount*SCI_SELL_RATE), ...(data?{data:true}:null) };
  log('note',`🧪 ${data?'RESULTS ARE IN':'SAMPLE RETURNED'} — ${m.name}: bank it for research or license it commercially. A decision is needed.`);
}
function maybeShowSampleDecision(){ if(_pendingSampleDecision && !_pendingSetback && !_pendingLogiMishap && !_pendingHearing && !_pendingRivalDisaster) showSampleDecisionModal(); } // lowest precedence — good news, not a crisis
function showSampleDecisionModal(){
  const s=_pendingSampleDecision; if(!s) return;
  showModal(`<h2 style="color:var(--readout)">🧪 ${s.data?'Results are in':'Sample returned'}</h2>
    <p><b>${s.mName}</b> ${s.data?'sent its measurements home — what happens to them?':'brought material/data home — what happens to it?'}</p>
    <button class="btn" onclick="resolveSampleDecision('bank')">Bank for research <span class="dim">· +${s.sciAmount} ⚛</span></button>
    <button class="btn ghost" style="margin-top:8px" onclick="resolveSampleDecision('sell')">License commercially <span class="dim">· +${fM(s.moneyAmount)}, no science</span></button>`);
}
function resolveSampleDecision(choice){
  const s=_pendingSampleDecision; if(!s) return;
  if(choice==='sell'){
    state.money+=s.moneyAmount; bookCash(s.moneyAmount,'sale',`${s.mName} sample licensed`);
    log('ok',`${s.mName}: sample licensed to industry — +${fM(s.moneyAmount)}, no science banked.`);
  } else {
    state.science=round2((state.science||0)+s.sciAmount);
    log('ok',`${s.mName}: sample banked for research — +${s.sciAmount} ⚛.`);
  }
  _pendingSampleDecision=null; hideModal(); if(goalNext()) return;
  if(typeof completeAdministrativeArrivalForeground==='function'&&completeAdministrativeArrivalForeground()) return;
  if(state.money<0) gameOver(); else render();
}
/* ---------- E1.7: space telescope standing program ----------
   Reuses two proven shapes rather than inventing new ones: the passive-contract tick/expiry loop
   (steady monthly drip, ages out) for the routine case, and the inquiry fund/decline decision for
   the occasional-event case (an instrument fault, needing a call). One program slot — seeded on a
   successful Orbital Observatory flight (see finish() above). */
let _pendingDiscovery=null; // an instrument fault awaiting a fund/decline repair decision (transient, like _pendingHearing)
function tickScienceProgram(){
  const sp=state.scienceProgram; if(!sp) return;
  state.science=round2((state.science||0)+sp.sciPerMonth);
  sp.monthsLeft--; sp.health=Math.max(0,sp.health-TELESCOPE_HEALTH_DRAIN);
  if(campaignRandom()<TELESCOPE_DISCOVERY_CHANCE) triggerDiscovery();
  if(sp.monthsLeft<=0){
    log('note','🔭 The Orbital Observatory has completed its program term — re-fly the mission to stand up a new one.');
    state.scienceProgram=null;
  } else if(sp.health<=0){
    log('bad','🔭 The Orbital Observatory has failed beyond repair — the program ends.');
    state.scienceProgram=null;
  }
}
function triggerDiscovery(){
  if(_pendingDiscovery || !state.scienceProgram) return; // one discovery decision at a time
  const isFault=campaignRandom()<TELESCOPE_FAULT_SHARE;
  if(isFault){
    const cost=round2(Math.max(TELESCOPE_REPAIR_COST_FLOOR, TELESCOPE_REPAIR_COST_FRAC*state.money));
    _pendingDiscovery={kind:'fault', cost};
    log('bad','⚠ Orbital Observatory: an instrument fault needs a decision.');
  } else {
    // windfalls pay out immediately — no decision needed, just the good news
    state.science=round2((state.science||0)+TELESCOPE_WINDFALL_SCI);
    log('ok',`🔭 Orbital Observatory discovery — an unplanned windfall banks +${TELESCOPE_WINDFALL_SCI}⚛ science.`);
  }
}
function maybeShowDiscovery(){ if(_pendingDiscovery && !_pendingSetback && !_pendingLogiMishap && !_pendingHearing && !_pendingRivalDisaster) showDiscoveryModal(); } // lowest precedence — the others are time-critical crises, this is routine upkeep
function showDiscoveryModal(){
  const s=_pendingDiscovery; if(!s) return;
  const fundOk=state.money>=s.cost;
  showModal(`<h2 style="color:var(--warn)">🔭 Instrument fault</h2>
    <p>The Orbital Observatory has developed a fault. Left unrepaired, the instrument keeps degrading.</p>
    <button class="btn" onclick="resolveDiscovery('fund')" ${fundOk?'':'disabled'} title="${fundOk?'':'Not enough capital'}">Fund the repair — ${fM(s.cost)} <span class="dim">· health restored</span></button>
    <button class="btn ghost" style="margin-top:8px" onclick="resolveDiscovery('decline')">Leave it <span class="dim">· −${TELESCOPE_FAULT_HEALTH} health</span></button>`);
}
function resolveDiscovery(choice){
  const s=_pendingDiscovery; if(!s) return;
  const sp=state.scienceProgram;
  if(choice==='fund' && sp){
    if(state.money<s.cost) return; // guarded; button disabled when unaffordable
    state.money-=s.cost; bookCash(-s.cost,'supply','Observatory repair'); sp.health=100;
    log('ok','Orbital Observatory fault repaired — the instrument is back to full health.');
  } else if(sp){
    sp.health=Math.max(0,sp.health-TELESCOPE_FAULT_HEALTH);
    log('note',`No repair funded — Orbital Observatory health down to ${Math.round(sp.health)}%.`);
    if(sp.health<=0){ log('bad','🔭 The Orbital Observatory has failed beyond repair — the program ends.'); state.scienceProgram=null; }
  }
  _pendingDiscovery=null; hideModal();
  if(state.money<0) gameOver(); else render();
}
/* ---------- E1.1: budget hearing after a fatal crewed loss ----------
   The inquiry above is the ENGINEERING response to an uncrewed failure; this is the POLITICAL
   response to a crewed one (catastrophe or strand) — the case P3's own comment explicitly left
   untouched ("crewed catastrophes keep their existing grounding narration"). Same transient
   pending-decision shape as _pendingSetback/_pendingInquiry; mutually exclusive with inquiry in
   practice (a flight is either crewed or not), but gated behind the same higher-priority pendings
   for consistency. No persisted state beyond the transient. */
const HEARING_FUND_COST=2.0, HEARING_SUPPORT_FUND=6, HEARING_SUPPORT_DEFEND=3, HEARING_SUPPORT_BLAME=4;
const HEARING_REP_COST_DEFEND=3, HEARING_MORALE_HIT_BLAME=8, HEARING_POACH_HEAT_BLAME=9;
let _pendingHearing=null; // a fatal crewed loss awaiting a fund/defend/blame decision (transient, like _pendingHearing)
function hearingFundCost(){ return round2(HEARING_FUND_COST*(1+eraStakesFrac())); } // later eras draw bigger scrutiny, same spirit as applyEraStakes
function triggerHearing(ctx){
  if(_pendingHearing) return; // one at a time
  // Slice B: an ascent crewed loss files a 'disaster' front page immediately before this call
  // (the strand branch does not) — capture that exact entry so the hearing modal can lead with the
  // Agency Wire disaster edition. Match kind+headline+month so a strand hearing (or a stale wire top)
  // never surfaces an unrelated front page.
  const fp=frontPages()[0];
  const disasterFP=(fp && fp.kind==='disaster' && fp.abs===absMonth() && fp.headline===ctx.m.name+': crew lost') ? fp : null;
  _pendingHearing={ mName:ctx.m.name, frontPage:disasterFP };
  log('bad',`⚠ BUDGET HEARING — ${ctx.m.name}: the fatal loss draws government scrutiny. A decision is needed.`);
}
function maybeShowHearing(){ if(_pendingHearing && !_pendingSetback && !_pendingLogiMishap) showHearingModal(); } // setback/mishap/inquiry take priority
function showHearingModal(){
  const s=_pendingHearing; if(!s) return;
  const cost=hearingFundCost(), fundOk=state.money>=cost;
  showModal(`${s.frontPage?frontPageHTML(s.frontPage, true)+'<div style="height:14px"></div>':''}<h2 style="color:var(--bad)">⚠ Budget hearing</h2>
    <p><b>${esc(s.mName)}</b> — a fatal loss draws a program review. How do you play it?</p>
    <button class="btn" onclick="resolveHearing('fund')" ${fundOk?'':'disabled'} title="${fundOk?'':'Not enough capital'}">Fund a safety program — ${fM(cost)} <span class="dim">· +${HEARING_SUPPORT_FUND} support</span></button>
    <button class="btn ghost" style="margin-top:8px" onclick="resolveHearing('defend')">Defend the program's record <span class="dim">· free, −${HEARING_REP_COST_DEFEND} rep, +${HEARING_SUPPORT_DEFEND} support</span></button>
    <button class="btn ghost" style="margin-top:8px" onclick="resolveHearing('blame')">Blame the vendor <span class="dim">· free, +${HEARING_SUPPORT_BLAME} support, staff morale hit</span></button>`, s.frontPage?'newspaper':undefined);
}
function resolveHearing(choice){
  const s=_pendingHearing; if(!s) return;
  if(choice==='fund'){
    const cost=hearingFundCost(); if(state.money<cost) return; // guarded; button disabled when unaffordable
    state.money-=cost; bookCash(-cost,'event',`Safety program after ${s.mName}`); addSupport(HEARING_SUPPORT_FUND,'hearingFunded');
    log('ok',`Budget hearing: funded a safety program after the ${s.mName} loss. −${fM(cost)}, +${HEARING_SUPPORT_FUND} support.`);
  } else if(choice==='defend'){
    state.rep=Math.max(0,state.rep-HEARING_REP_COST_DEFEND); addSupport(HEARING_SUPPORT_DEFEND,'hearingDefended');
    log('note',`Budget hearing: you defended the program's record. −${HEARING_REP_COST_DEFEND} rep, +${HEARING_SUPPORT_DEFEND} support.`);
  } else { // blame
    addSupport(HEARING_SUPPORT_BLAME,'hearingBlamed');
    (state.staff||[]).forEach(st=>{ st.morale=clampA((st.morale||50)-HEARING_MORALE_HIT_BLAME,0,100); });
    state.poachHeat=Math.max(state.poachHeat||0, HEARING_POACH_HEAT_BLAME); // spin over substance leaves staff rattled — rivals notice more than usual
    log('bad',`Budget hearing: you blamed the vendor. +${HEARING_SUPPORT_BLAME} support, but staff morale takes a hit — and it shows.`);
  }
  _pendingHearing=null; hideModal();
  if(typeof completeAdministrativeArrivalForeground==='function'&&completeAdministrativeArrivalForeground()) return;
  if(state.money<0) gameOver(); else render();
}
// Time Granularity epic — the simulation funnel iterates DAYS, not months. Each day runs the
// CONTINUOUS flows in `tickContinuousDay()` (slice 2: overhead, payroll, Belt royalty; slice 3a:
// public-support revert, gov funding, R&D progress; slice 3b: facility production payout) at
// perDay() strength; the discrete MONTHLY block (markets, facility supply/starvation bookkeeping,
// build queue, morale/attrition, events, rivals, snapshots) fires only when a whole month completes.
// Whole-month behaviour stays balance-preserving: 30·perDay(x)=x, and support reverts at the exact
// geometric day-rate that compounds to SUPPORT_REVERT/mo, so the monthly aggregates match the old
// economy within float ε (R&D/funding/facility output now read morale/support/supply a drift-step
// earlier within the month — a deliberately tiny shift, this being the day-resolution retune slice).
// The whole money economy now flows daily. Still monthly-gated (genuinely month-quantized concepts):
// supply drain + starvation/abandon counters, morale drift, market RNG walks, build/event cadence.
// DAYS_PER_MONTH is now a NOMINAL duration unit (see the block comment above MONTH_LENGTHS), not
// the calendar's own truth -- the calendar itself uses monthLength(y,m)/isLeapYear(y). "30·perDay(x)
// = x" above is no longer exactly 30, but the same identity holds at whatever this nominal value is.
const DAYS_PER_MONTH=GREGORIAN_YEAR_DAYS/12; // ~30.4368d -- see GAME_TRUTH.calendar.nominalMonthDays
const SUPPORT_REVERT_DAY = 1 - Math.pow(1-SUPPORT_REVERT, 1/DAYS_PER_MONTH); // per-day rate that compounds to SUPPORT_REVERT over a month
function perDay(monthlyRate){ return monthlyRate/DAYS_PER_MONTH; } // a monthly rate spread across the month
function daysFor(months){ return Math.round(months*DAYS_PER_MONTH); } // a duration in months → whole days
// Real Gregorian day-of-epoch: epoch is 1 Jan 1942 = absDay 0. daysBeforeYear is O(1) via a
// closed-form leap-year count (NOT a year-by-year loop): a linear walk from 1942 was the first
// version of this function and was a genuine performance bug -- a late-game state near year
// 2100 did ~160 loop iterations on every single date lookup, which is exactly what caused
// tests/test-gate3-reorganization-contract.js and others to time out during verification.
// leapCountBefore(y) counts leap years strictly before year y, using years 1..y-1.
function leapCountBefore(y){ const yy=y-1; return Math.floor(yy/4) - Math.floor(yy/100) + Math.floor(yy/400); }
function daysBeforeYear(y){ return (y-1942)*365 + (leapCountBefore(y) - leapCountBefore(1942)); }
function daysBeforeMonth(y,m){ let d=0; for(let mm=0; mm<m; mm++) d+=monthLength(y,mm); return d; } // <=12 iterations, not the bottleneck
// General form, usable for any (year, 0-indexed month, 0-indexed day-of-month), not just the
// live state -- reorganization.js's setCampaignAbsDay and data.js's Gate 3 invariant check both
// used to re-derive this with the OLD flat-30-day formula (`((y-1942)*12+m)*DAYS_PER_MONTH+d`),
// which silently broke when DAYS_PER_MONTH stopped being an integer calendar constant. One
// shared implementation instead of three separately-maintained copies of the same math.
function absDayOf(y,m,d){ return daysBeforeYear(y)+daysBeforeMonth(y,m)+(d||0); }
function absDay(){ return absDayOf(state.year, state.month, state.day); }
// format a fractional month-count as a human countdown — e.g. 2.9 → "2 mo 27 d", 0.4 → "12 d", 1 → "1 mo".
// Days round UP so the readout counts down to completion (… "1 mo 1 d" → "1 mo" → "29 d" …).
function fmtTimeLeft(months){
  // DAYS_PER_MONTH is a fractional nominal average (~30.4368) since the Gregorian calendar
  // rework, so this splits on whole months first and converts only the remainder to days.
  // Deriving both parts from a ceil'd total-day count (the previous approach) produced both
  // fractional days ("1 mo 0.5631249999999994 d") and a rounding artifact where an exact
  // 1-month duration read "1 mo 1 d".
  const v=Math.max(0, months||0);
  let mo=Math.floor(v), d=Math.round((v-mo)*DAYS_PER_MONTH);
  if(d>=Math.round(DAYS_PER_MONTH)){ mo++; d=0; }
  if(mo<=0) return Math.max(v>0?1:0, Math.ceil(v*DAYS_PER_MONTH))+' d';
  if(d<=0) return mo+' mo';
  return mo+' mo '+d+' d';
}
/* Months of work done on a project per month. #6: partnerships, orbital labs and science staff add speed; B4: a Talent Exodus crisis slows it. */
function researchRate(node){ return (1+engRdSpeedBonus()+stationRdSpeedBonus()+divisionSpeedBonus(node)+partnerSpeedBonus(node)+sciStaffRdBonus())*crisisResearchMult(); }
function advance(months){ advanceDays(daysFor(months)); }
function advanceDays(days){
  if(typeof ordinaryActionsSuspended==='function'&&ordinaryActionsSuspended()&&!(typeof reorganizationClockRunning==='function'&&reorganizationClockRunning())){
    // A launch/inquiry already owned by Gate 2 may impose time while the company
    // is in administration. That time uses the narrow clock; ordinary player
    // time controls and action-side advances are rejected before mutation.
    if(_launchMutationDepth>0||_flightResolving) return advanceReorganizationClock(absDay()+Math.max(0,Math.round(days||0)));
    guardOrdinaryAction('Advancing ordinary campaign time'); return false;
  }
  for(let i=0; i<days; i++){
    state.day=(state.day||0)+1;
    const monthEnd = state.day>=monthLength(state.year, state.month);
    if(monthEnd){ state.day=0; state.month++; if(state.month>11){state.month=0;state.year++;} } // a month completed
    tickContinuousDay();              // per-day money flows (overhead, payroll, royalty)
    if(monthEnd) tickMonthlyBoundary(); // discrete monthly subsystems — same order as the old tick
    if(state.delegation){ const did=delegationDay(); if(did){ i+=did.days; if(did.stop) break; } } /* OV-C4.5: a delegated launch uses days of its own; a stop leaves the rest of the step */
    checkCareer(); /* OV-C5.1 */
    freeDay(); /* OV-X1: air and cold propellant */ thinTick(); /* OV-P4d-4: thin air */ ocDay(); /* OV-P4d: orbits that dip into the air */
    if(moonDay()) break; /* OV-W4: a flight at the Moon needs the player */
    // Outside a launch transaction, stop on the first unsafe day. Launch-owned
    // preparation/cruise keeps Gate 2's existing deferred terminal settlement.
    if(state.money<0&&!state.over&&_launchMutationDepth===0&&!_flightResolving&&!activeLaunchTransaction()){
      gameOver(); break;
    }
  }
  if(state.money<0 && !state.over){ gameOver(); }
  if(!state.over){ pumpFlightArrivals(); autosave(); ringAutosave(); } // P1 1.2a: resolve arrivals; S1: fast localStorage autosave (throttled); E0.2 Slice B: coarse IndexedDB autosave ring (month+3min cadence, idle-deferred)
}
// the smooth daily flows — inputs are stable within a month, so 30 days sum to the monthly total.
function tickContinuousDay(){
  { const fixed=fixedMonthlyCosts(); state.money-=perDay(fixed.total); for(const k in fixed.parts) bookFlow(-perDay(fixed.parts[k]),k); } // step 5b: fixed overhead grows with the era // overhead (difficulty + market events + #7 production upkeep + CE4(a) empire carrying cost + CE4(c) bridge-loan interest + #6 research-partnership upkeep + #89 tracking-station upkeep)
  loanRepayDay(); /* P1: bridge-loan service pays the balance down */
  if(state.pgmRoyalty>0){ state.money+=perDay(state.pgmRoyalty); bookFlow(perDay(state.pgmRoyalty),'royalty'); } // M7: platinum-group royalties from an established Belt claim
  state.staff.forEach(s=>{ const p=personById(s.id); if(p){ state.money-=perDay(p.salary); bookFlow(-perDay(p.salary),'payroll'); } }); // M6: personnel salary
  { const rate=publicSupport()>SUPPORT_BASE ? SUPPORT_REVERT_DAY*0.5 : SUPPORT_REVERT_DAY; // earned goodwill fades half as fast as bad blood heals
    state.publicSupport=clampA(publicSupport()+(SUPPORT_BASE-publicSupport())*rate, SUPPORT_MIN, SUPPORT_MAX); } // #8: mood reverts toward neutral
  { const grant=perDay(govMonthlyFunding()); state.money+=grant; bookFlow(grant,'grant'); } // #8: public support buys government funding (slice 3a: accrues daily)
  rescueDay(); /* OV-C5.3 */ quietDay(); /* OV-C6.5 */
  tickInvestigations(); /* Phase 2: investigation programs finish on their day */
  restStaff(); /* Phase 5: fatigue recovers with rest */
  if(state.activeResearch && !_pendingSetback){ // #26: R&D progresses daily; a pending setback freezes it
    const _rdNode=RESEARCH.find(r=>r.id===state.activeResearch.id);
    state.activeResearch.monthsLeft-=perDay(researchRate(_rdNode)); // rate reads (monthly-drifting) morale — stable within a month
    if(state.activeResearch.monthsLeft<=0) completeResearch();
  }
  // M17: persistent facilities produce daily (slice 3b). The supply factor is stable within a month —
  // supply drain + starvation/abandon bookkeeping stay on the monthly boundary. Accumulate raw (no
  // per-day round2 — rounding tiny daily fuel/sci increments would inflate the monthly total).
  for(const fid in (state.facilities||{})){
    if(!facilityBuilt(fid)||facilityMothballed(fid)) continue; /* Phase 7: a mothballed facility produces nothing */
    const factor=facilitySupplyFactor(fid)*crisisFacilityMult(), pr=facilityProduction(facilityById(fid), facilityState(fid)); // B4: an ISRU Supply Shock crisis cuts every stream this facility produces
    state.money+=perDay(pr.income*factor); bookFlow(perDay(pr.income*factor),'sites'); state.rep+=perDay(pr.rep*factor);
    const left=leaseDay(fid,pr,factor); /* OV-B7: tenants are served first */
    if(left.fuel>0) state.depot+=tankFill(fid,perDay(left.fuel)); /* OV-C7.3: its own tank first */
    if(left.sci>0) state.science=(state.science||0)+perDay(left.sci);
  }
  leaseDue(); supplyDay(); landersDay();
  { const ss=sciStaffMonthly(); if(ss>0) state.science=(state.science||0)+perDay(ss); } /* spine step 8: the Science Division produces science directly */
  // Gate 3 support is an expense-side daily offset, never an upfront cash
  // grant. Applying it here—before the daily insolvency check—makes its 90-day
  // promise independent of the calendar day on which reorganization succeeds.
  if(typeof applyOperatingSupportDay==='function') applyOperatingSupportDay();
  tickBuildQueue(); // #7 final: progress queued vehicle builds (slice 3c: per-day); finished ones go to the hangar
  satelliteDegradeDay(); // #116-A: persistent satellites age one day
}
// the monthly subsystem tick — the original advance() body minus the now-continuous flows (≈22
// subsystems), fired once per completed month instead of per loop iteration.
function tickMonthlyBoundary(){
    craftTick(); // OV-B3: what you built and sent up
    tickPassiveContracts(); // passive-income contracts pay monthly, then age toward expiry/cooldown
    leaseTick(); // OV-B7: outpost tenants pay for the month
    supplyMonth(); // OV-C7.3: lines to bases being reopened, and cargo that waited
    tickScienceProgram(); // E1.7: space telescope standing program — monthly drip + discovery-event roll
    for(const fid in (state.facilities||{})){ // M17: facility bookkeeping — supply drain + starvation/abandon (production payout is now the daily flow in tickContinuousDay)
      if(!facilityBuilt(fid)||facilityMothballed(fid)||facilityState(fid).empty) continue; /* Phase 7: mothballed or empty — no provisions consumed, no starvation */
      const fdef=facilityById(fid), fst=facilityState(fid);
      fst.supply=Math.max(0,(fst.supply!=null?fst.supply:FAC_SUPPLY_MONTHS)-facilitySupplyDrain(fid)); // CE4(b): consume a month of provisions
      if(fst.autoResupply) lineMonth(fid); // 2.4 auto-reorder, OV-C7.3: near Earth it fills the stores before the check below; a far base has the next ship sent in time
      if(fst.supply<=0) rescueSite(fid); /* OV-C5.3 */
      if(fst.supply<=0){ // CE4(b): an unsupplied crewed outpost decays — rep/politics bleed, then crew evacuate a module
        fst.starvedMonths=(fst.starvedMonths||0)+1;
        state.rep=Math.max(0, state.rep-FAC_STARVE_REP);
        state.publicSupport=clampA(publicSupport()-FAC_STARVE_SUPPORT, SUPPORT_MIN, SUPPORT_MAX);
        if(fst.starvedMonths===1) log('bad',`${fdef.icon} ${fdef.name} has run out of supplies — the crew are on emergency reserves. Resupply now or you'll start losing modules.`);
        if(fst.starvedMonths>=FAC_STARVE_ABANDON_MONTHS){
          fst.starvedMonths=0;
          // FIXED 2026-07-28: this branch used to do `fst.modules-=1` and nothing else. But moduleList
          // is the canonical store — facilityModuleList() re-derives `fst.modules` from it on EVERY read
          // (29 call sites, several on the render path), so the decrement was reverted within the same
          // frame and the mid-tier starvation penalty never actually landed. Evacuate from the list
          // itself and let the count follow, which is the invariant facilityModuleList already asserts.
          const mods=facilityModuleList(fst); // canonical list; also lazily seeds it on legacy saves
          if(baseTierFor(fdef,fst)>=4){ log('bad',`${fdef.icon} ${fdef.name} is running lean on its own greenhouse and ISRU — no module lost, but output stays cut until it is resupplied.`); }
          else if(mods.length>1){ mods.pop(); fst.modules=mods.length; log('bad',`${fdef.icon} ${fdef.name}: a module was evacuated and mothballed — capacity cut to ${fst.modules}. Resupply to halt the decline.`); }
          else { fst.built=false; recordEvent('site','bad',`${fdef.name} abandoned for want of supplies.`,[aboutSite(fid)]); log('bad',`${fdef.icon} ${fdef.name} was abandoned — the outpost is lost. Re-establish it to return.`); }
        }
      } else if(fst.starvedMonths){ fst.starvedMonths=0; }
    }
    tickStationOperations();
    checkBaseTiers(); /* Phase 4: announce base promotions */
    state.depot=round2(state.depot); state.science=round2(state.science||0); state.rep=round2(state.rep); // tidy the daily facility accruals (depot/science/rep) once a month
    exportDepotOverflow(); /* Phase 4/7: surplus propellant is exported, not stored at a loss */
    // M2: LEO propellant price — mean-reverting random walk, plus buyer-order countdown
    state.fuelPrevPrice=state.fuelPrice;
    state.fuelPrice=clampA(round2(state.fuelPrice+(FUEL_BASE-state.fuelPrice)*0.12+(campaignRandom()-0.5)*0.05), FUEL_MIN, FUEL_MAX);
    if(state.fuelBuyer){ state.fuelBuyer.monthsLeft--; if(state.fuelBuyer.monthsLeft<=0 || state.fuelBuyer.cap<=0){ log('note',`Market — ${state.fuelBuyer.name}'s propellant buy order has closed.`); state.fuelBuyer=null; } }
    // #7 slice 6: raw-material spot prices wander; active contracts tick toward expiry
    materialPriceTick();
    checkJuggernaut(); tickStandingProduction(); // CE2(c): juggernaut milestone + standing self-funding production line

    // M6: morale tick — slow drift toward 50 and commend cooldown
    state.staff.forEach(s=>{
      if(s.morale>50) s.morale=Math.max(50,s.morale-1);
      else if(s.morale<50) s.morale=Math.min(50,s.morale+1);
      if(s.commendCooldown>0) s.commendCooldown--;
    });
    accrueStaffXp(); // #19 slice B: career progression — banked monthly, accelerated by dept training

    // M6: attrition — personnel quit after sustained low morale
    state.staff=state.staff.filter(s=>{
      if(s.morale<20){ s.lowMoraleMonths=(s.lowMoraleMonths||0)+1; }
      else{ s.lowMoraleMonths=0; }
      if(s.lowMoraleMonths>=MORALE_QUIT_MONTHS&&!isCrewDeployed(s.id)){ /* nobody leaves the company from space: they do it when they are home */
        const p=personById(s.id);
        if(state.assignedAstronaut===s.id) state.assignedAstronaut=null;
        recordLeaving(s.id,'bad','quit over low morale'); log('bad',`${p?p.name:'A staff member'} quit due to low morale.`);
        return false;
      }
      return true;    });
    tickRetirements(); // BACKLOG #68: age-based retirement, spawns a procedural replacement
    reconcileDeptLeads(); // #19 slice C: a lead who quit is succeeded by the best remaining member

    // #4 division: morale drift toward baseline (R&D progress itself is now a continuous daily flow)
    tickDivisionMorale();

    // #18 (Home): snapshot this month's recurring cashflow for the ops-summary panel
    const recurring=liveRecurringEconomy();
    state.lastMonth={revenue:recurring.revenue, expenses:recurring.expenses, net:recurring.net, flights:0};
    // Economy tension: warn (once per threshold crossing) when the runway gets short.
    const rw=runwayMonths();
    if(rw<=6 && state._runwayWarned!==6){ state._runwayWarned=6; timeInterrupt('About six months of cash left'); log('bad',`⚠ Treasury critical — about ${Math.max(1,Math.round(rw))} months of runway at current burn. Fly something, sign a contract, or cut payroll.`); }
    else if(rw<=12 && rw>6 && state._runwayWarned!==12){ state._runwayWarned=12; log('note',`Treasury warning — roughly ${Math.round(rw)} months of runway at current burn.`); }
    else if(rw>18 && state._runwayWarned){ state._runwayWarned=null; }

    tickRivals(); // CE1: rival agents (budget + reactive momentum) — replaces calendar-only firing
    tickPoachHeat(); // E1.1: decay the post-fatal-loss poach-heat window
    checkPoaching();
    checkPersonnelEvents();
    checkDivisionBreakthroughs(); // #5: division-driven R&D breakthroughs (sibling of #9)
    checkResearchSetback(); // #26: experimental research failures (negative sibling of breakthroughs)
    checkEvents();
    tickMandate(); // mandates: offer / deadline check (economy tension pass)
    checkScoringDate(); // chronicle: the soft scoring date fires once
    tickSpecialContract(); // special contracts: limited-time commercial variants
    tickContractOffers(); // E1.3: procedural filler contracts — era + capability keyed
    tickRivalSnatch(); // E1.1: a surging rival may bid on an uncommitted procedural contract offer
    tickCrisis(); // P11: the one late-game crisis — trigger check, then escalate/remediate if active
    tryStartQueuedResearch(); // I5: retry monthly in case the queued pick just became affordable/unlocked (the immediate try lives in completeResearch)
    pushMetricHistory(); // #28: snapshot this month's core metrics for the dashboard sparklines
    if(state.month===0) annualReviewTick(); // spine step 7: the yearly heartbeat
    closeLedgerMonth(); // OV-C3.1: last, so the month's books include everything above
    lookMonth(); // OV-C7.4: reads the closed books
}
// #28/E0.5-B: keep the dashboard's recent monthly window, but roll evicted samples into
// quarter-sized averages for the Chronicle. This preserves a lightweight full-campaign trend instead
// of silently throwing away everything older than two years.
function pushMetricHistory(){
  if(!state.metricHist) state.metricHist=defaultMetricHist();
  if(!state.metricArchive) state.metricArchive=defaultMetricArchive();
  if(!state.metricArchivePending) state.metricArchivePending=defaultMetricArchivePending();
  const h=state.metricHist, archive=state.metricArchive, pending=state.metricArchivePending;
  const push=(key,v)=>{
    if(!Array.isArray(h[key])) h[key]=[];
    if(!Array.isArray(archive[key])) archive[key]=[];
    if(!Array.isArray(pending[key])) pending[key]=[];
    h[key].push(round2(v));
    while(h[key].length>METRIC_HISTORY_LEN){
      pending[key].push(h[key].shift());
      if(pending[key].length>=METRIC_ARCHIVE_BUCKET){
        const bucket=pending[key].splice(0,METRIC_ARCHIVE_BUCKET);
        archive[key].push(round2(bucket.reduce((sum,n)=>sum+n,0)/bucket.length));
      }
    }
  };
  push('money', state.money);
  push('rep', state.rep);
  push('support', publicSupport());
  const lm=state.lastMonth||{revenue:0,expenses:0,net:0}; // Finances tab: recurring monthly flow history
  push('revenue', lm.revenue||0); push('expenses', lm.expenses||0); push('net', lm.net||0);
  push('success', state.flights>0 ? 100*state.successes/state.flights : 0);
  push('science', state.science||0);
}
// Chronicle-facing series: completed archived quarters followed by quarter-sized buckets made from
// the not-yet-archived tail and the current 24-month dashboard window. The final partial quarter is
// intentionally retained so the line always ends at the current campaign.
function chronicleMetricSeries(key){
  const archive=(state.metricArchive&&Array.isArray(state.metricArchive[key]))?state.metricArchive[key]:[];
  const pending=(state.metricArchivePending&&Array.isArray(state.metricArchivePending[key]))?state.metricArchivePending[key]:[];
  const recent=(state.metricHist&&Array.isArray(state.metricHist[key]))?state.metricHist[key]:[];
  const tail=pending.concat(recent), out=archive.slice();
  for(let i=0;i<tail.length;i+=METRIC_ARCHIVE_BUCKET){
    const bucket=tail.slice(i,i+METRIC_ARCHIVE_BUCKET);
    if(bucket.length) out.push(round2(bucket.reduce((sum,n)=>sum+n,0)/bucket.length));
  }
  return out;
}


/* ---------- Milestone "FIRST!" celebrations (KSP-style fanfare with the space-race angle) ----------
   Fires once per first-time mission completion. Frames the achievement against the rival
   timeline: did you beat them to it, match them, or arrive after being scooped? */
function rivalRaceLine(missionId){
  for(const r of RIVALS){
    const f=(r.firsts||[]).find(x=>x.missionId===missionId);
    if(!f) continue;
    const claimed=!!state.rivalFired[r.id+'|'+f.name]&&!!state.scooped[missionId]; /* they can also match it after us */
    if(claimed) return `<span style="color:var(--muted)">${r.name} did it first, in ${rivalClaimYear(r,f)}.</span>`;
    const mo=_raceLead[missionId]; if(mo===undefined) return `<span style="color:var(--ok)">You got there before ${r.name}.</span>`;
    if(mo>2) return `<span style="color:var(--ok)">You beat ${r.name} to it by about ${gapText(mo*DAYS_PER_MONTH)}.</span>`;
    return `<span style="color:var(--ok)">You got there just before ${r.name}.</span>`;
  }
  return '';
}
function showMilestoneModal(m, payout, rep){
  const race=rivalRaceLine(m.id);
  const hist=(m.blurb||'').match(/<span class="hist">(?:<span class="context-label">[^<]*<\/span>)?(?:↳\s*)?([\s\S]*?)<\/span>/); /* what really happened, without its label */
  const e=fileFirstPage(m,'✦');
  // shared payout/rep summary strip (identical in both the compact and front-page layouts)
  const strip=`<div style="display:flex;gap:14px;justify-content:center;font-family:var(--mono);font-size:13px;margin:12px 0">
      <span style="color:var(--ok)">+${fM(payout)}</span><span style="color:var(--readout)">+${rep} rep</span>
    </div>`;
  // Slice A: significant firsts (same rep≥15 bar the Chronicle uses) get the full "Agency Wire"
  // front page, reusing the entry we just filed above so the modal and the Chronicle scoop match.
  if((m.rep||0)>=15){
    showModal(`${frontPageHTML(e, true)}
    ${hist?`<p class="muted" style="font-family:Georgia,'Times New Roman',serif;font-size:13px;text-align:center;margin:8px 0">${hist[1]}</p>`:''}
    ${strip}${nextBenchLineHTML()}
    <div class="page-actions">${pageEvidenceHTML(e)}<button class="btn launch" type="button" data-first onclick="hideModal()">Onward ▸</button></div>`, 'newspaper');
    return;
  }
  showModal(`<div style="text-align:center">
    <div style="font-size:12px;letter-spacing:.35em;color:var(--ignite);text-transform:uppercase;margin-bottom:6px">✦ Milestone ✦</div>
    <h2 style="margin:0 0 2px">${m.name}</h2>
    <div class="dim" style="font-family:var(--mono);font-size:12px;margin-bottom:10px">${dateStr()} · Era ${eraIndex(currentEra())+1}: ${currentEra().name}</div>
    ${race?`<p style="font-size:13px;margin:8px 0">${race}</p>`:''}
    ${hist?`<p class="muted" style="font-size:12px;margin:8px 0">${hist[1]}</p>`:''}
    ${pageFactsHTML(e)}${strip}${nextBenchLineHTML()}
    <button class="btn launch" onclick="hideModal()">Onward ▸</button>
  </div>`);
}

/* ---------- Government mandates (economy tension + Stellaris-style arriving decisions) ----------
   Every so often the government offers a MANDATE: complete a specific not-yet-flown mission by a
   deadline for a cash bonus + support boost. Decline freely (small cooldown); accept and miss the
   deadline and support takes a real hit. Mandates are the designed bridge financing for an ACTIVE
   agency — the replacement for the old ambient grants — and they make the calendar matter. */
const MANDATE_COOLDOWN_MO=15;     // months between offers (after resolve/decline)
const MANDATE_BONUS_MULT=0.65;    // bonus = mission payout × this (+ era scaling)
const MANDATE_SUPPORT_WIN=8;      // support gained on fulfilment
const MANDATE_SUPPORT_MISS=-10;   // support lost on a missed deadline
// P10: schedule-pressure premium — flying a mandate close to its deadline (instead of comfortably
// early, fully de-risked) pays up to this much more on top of the base bonus. 0 at the moment you
// accept it, ramping to +SCHEDULE_PRESSURE_MAX right at the wire.
const SCHEDULE_PRESSURE_MAX=0.5;
// P10: first-flight-of-design prestige — flying a vehicle configuration that has never flown before
// (vs. re-flying the same proven design) pays a small premium, restoring a real choice once
// reliability alone is ground down to ~97%+ and stops being an interesting decision on its own.
const FIRST_DESIGN_PAYOUT_BONUS=0.10;
const FIRST_DESIGN_REP_BONUS=2;
function mandateCandidate(){
  // a mission the player hasn't flown, whose research gate is already met (or nearly-met via
  // an affordable node), and whose rep gate is within reach — i.e. plausibly achievable
  return MISSIONS.filter(m=>!state.completed[m.id] && (m.payout||0)>0
      && (!m.reqResearch || state.research[m.reqResearch] || (RESEARCH.find(r=>r.id===m.reqResearch && reqsMet(r))))
      && state.rep >= (m.minRep||0)*0.5)
    .sort((a,b)=>(a.minRep||0)-(b.minRep||0))[0]||null;
}
/* ---------- Spine step 7: the Annual Review ----------
   Every January (from 1943) one screen grades last year's objectives and pays them, summarises the year and
   the rivals, states next year's government funding, and offers three objectives for the coming year of which
   the player commits to two. Objectives are judged by deltas from a snapshot taken at the review, so they need
   no per-event bookkeeping beyond two counters (serviceDelivered, procDelivered). The "mission" objective is the
   old government mandate (same bonus formula and support), which no longer arrives as a random pop-up. A met
   objective pays money at era prices, reputation and support; a missed one costs REVIEW_MISS_SUPPORT support.
   Chosen objectives sit in Up Next with progress and a year-end deadline — a goal always within 12 turns. */
const REVIEW_MISS_SUPPORT=1, REVIEW_PICK=2, REVIEW_OFFER=3;
function reviewSnapshot(){ return {year:state.year, successes:state.successes||0, flights:state.flights||0, firsts:Object.keys(state.completed||{}).length,
  research:Object.keys(state.research||{}).length, service:state.serviceDelivered||0, proc:state.procDelivered||0, money:round2(state.money), rep:Math.round(state.rep||0),
  support:Math.round(publicSupport()), rivalFirsts:Object.keys(state.rivalFired||{}).length}; }
function objectiveProgress(o, snap){
  snap=snap||(state.review&&state.review.snap)||reviewSnapshot();
  switch(o.kind){
    case 'mission': return {have:state.completed[o.missionId]?1:0, need:1};
    case 'flights': return {have:(state.successes||0)-snap.successes, need:o.target};
    case 'research': return {have:Object.keys(state.research||{}).length-snap.research, need:o.target};
    case 'service': return {have:(state.serviceDelivered||0)-snap.service, need:o.target};
    case 'contracts': return {have:(state.procDelivered||0)-snap.proc, need:o.target};
    case 'support': return {have:Math.round(publicSupport()), need:o.target};
  }
  return {have:0,need:1};
}
function objectiveMet(o,snap){ const p=objectiveProgress(o,snap); return p.have>=p.need; }
function objectiveLabel(o){
  switch(o.kind){
    case 'mission': return `Fly ${o.name}`;
    case 'flights': return `Fly ${o.target} successful missions`;
    case 'research': return `Complete ${o.target} research project${o.target>1?'s':''}`;
    case 'service': return `Deliver ${o.target} service flights`;
    case 'contracts': return `Fly ${o.target} contract missions`;
    case 'support': return `Keep public support at ${o.target}% or more through year end`;
  }
  return o.kind;
}
function reviewOffers(prevSnap){
  const out=[], ec=eraCostMult(), lastSucc=prevSnap?Math.max(0,(state.successes||0)-prevSnap.successes):1;
  const add=(o)=>{ o.id=o.kind+(o.missionId?':'+o.missionId:''); if(!out.some(x=>x.id===o.id)) out.push(o); };
  // 1. the mandate: the next Program mission, or another plausible one
  const no=nextObjective(), mm=(no&&no.mission&&!state.completed[no.mission.id]&&no.mission)||mandateCandidate();
  if(mm){ const bonus=round2((mm.payout||2)*MANDATE_BONUS_MULT*(1+0.15*eraIndex(currentEra()))*(1+execMandateBonus()));
    add({kind:'mission', missionId:mm.id, name:mm.name, reward:{money:bonus, rep:0, support:MANDATE_SUPPORT_WIN}}); }
  const pool=[];
  const nFl=Math.max(2,lastSucc); pool.push( // calibrated by the bot: +25% a year was met 35-39% of the time
   {kind:'flights', target:nFl, reward:{money:round2(1.5*nFl*ec), rep:2*nFl, support:2}});
  const openR=RESEARCH.filter(r=>!state.research[r.id]&&reqsMet(r)&&researchEraMet(r)).length;
  if(openR>=2) pool.push({kind:'research', target:openR>=4?3:2, reward:{money:round2(2*ec), rep:4, support:1}});
  const svc=(state.passiveContracts||[]).filter(c=>c.service&&c.monthsLeft>=12); // only contracts that run all year
  if(svc.length){ const due=svc.reduce((a,c)=>{ const d=passiveDef(c.id); return a+(d?Math.floor(12/d.service.every):0); },0), tgt=Math.max(1,Math.round(due*0.75)); if(due>0) pool.push({kind:'service', target:tgt, reward:{money:round2(1.2*tgt*ec), rep:3, support:2}}); } // 75%: every flight due was met 4-32% of the time
  if((state.procDelivered||0)>0||(state.contractOffers||[]).some(o=>!o.service)) pool.push({kind:'contracts', target:2, reward:{money:round2(2.5*ec), rep:3, support:1}});
  const sup=Math.round(publicSupport()); pool.push({kind:'support', target:Math.max(50,sup), reward:{money:round2(1*ec), rep:2, support:0}}); // hold it: support drifts to 50 daily, so +6 was met 8-12% of the time
  // fill to REVIEW_OFFER with a deterministic-per-year shuffle of the pool
  const rnd=mulberry(state.year*7919+((state.procSeq||0)%97));
  pool.sort(()=>rnd()-0.5).forEach(o=>{ if(out.length<REVIEW_OFFER) add(o); });
  return out;
}
// Calendar decisions can arrive during a launch-owned time advance. Surface
// them after the flight, any terminal action and other foreground decisions.
function resumeCampaignNotice(){
  if(!state||state.over||ordinaryActionsSuspended()||activeLaunchTransaction()||_flightResolving||animState||modalOpen()) return false;
  if(reviewSetAside()) return false; /* put down to look something up; the clock waits */
  if(state.review?.pending) showAnnualReview();
  else if(state.mandate?.noticePending&&!state.mandate.accepted) showMandateModal();
  else if(state.crisis?.noticePending) showCrisisModal();
  else if(state.look?.due.length) showLookDue();
  else return false;
  return true;
}
function annualReviewTick(){
  if(state.over||state.year<=1942) return;
  const prev=state.review, graded=[], away=!!prev&&administrationDuring(prev.year); /* OV-C3.5: no charge for a year spent partly in administration */
  if(prev&&prev.chosen){
    for(const o of prev.chosen){ const met=objectiveMet(o,prev.snap);
      if(met){ state.money=round2(state.money+(o.reward.money||0)); bookCash(o.reward.money||0,'bonus','Annual objective met'); state.rep+=(o.reward.rep||0); if(o.reward.support) addSupport(o.reward.support,'reviewObjective'); }
      else if(!away) addSupport(-REVIEW_MISS_SUPPORT,'reviewObjectiveMissed');
      graded.push(Object.assign({},o,!met&&away?{away}:null,{met, progress:objectiveProgress(o,prev.snap)})); }
  }
  const last=prev&&prev.snap||null, now=reviewSnapshot();
  state.review={year:state.year, snap:now, last, graded, offered:reviewOffers(last), chosen:null, pending:true};
  recordReview(state.year-1,graded); const met=graded.filter(g=>g.met).length;
  log('note',`📋 Annual Review ${state.year-1}: ${graded.length?`${met}/${graded.length} objectives met. `:''}Choose next year's objectives.`);
  timeInterrupt('Annual Review: choose next year’s objectives');
  _reviewPick=[];
  resumeCampaignNotice();
}
function chooseReviewObjectives(ids){
  const rv=state.review; if(!rv||!rv.pending) return false;
  const pick=(ids||[]).map(id=>rv.offered.find(o=>o.id===id)).filter(Boolean).slice(0,REVIEW_PICK);
  if(pick.length<Math.min(REVIEW_PICK,rv.offered.length)) return false;
  rv.chosen=pick; rv.pending=false; hideModal();
  log('note',`📋 Objectives for ${state.year}: ${pick.map(objectiveLabel).join(' · ')}.`);
  render(); return true;
}
let _reviewPick=[];
function toggleReviewPick(id){ const i=_reviewPick.indexOf(id); if(i>=0) _reviewPick.splice(i,1); else { _reviewPick.push(id); if(_reviewPick.length>REVIEW_PICK) _reviewPick.shift(); } showAnnualReview(); }
function showAnnualReview(){
  const rv=state.review; if(!rv||!rv.pending) return; _reviewAside=null;
  _reviewPick=_reviewPick.filter(id=>rv.offered.some(o=>o.id===id));
  const s=rv.snap, l=rv.last, d=(k)=>l?s[k]-l[k]:null, sign=v=>v==null?'—':(v>=0?'+':'')+v;
  const stat=(k,v)=>`<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  const paid=(rv.graded||[]).map(g=>g.met?`+${fM(g.reward.money)}${g.reward.rep?` · +${g.reward.rep} rep`:''}${g.reward.support?` · +${g.reward.support} support`:''}`:g.away?'not counted: company was closed':`${Math.min(g.progress.have,g.progress.need)} of ${g.progress.need}, −${REVIEW_MISS_SUPPORT} support`);
  const rivals=RIVALS.map(r=>{ const all=Object.keys(state.rivalFired||{}).filter(k=>k.indexOf(r.id+'|')===0).length; const p=rivalProjectedYear(r);
    return `<div class="row" style="justify-content:space-between;font-size:12px;padding:2px 0"><span>${r.flag} ${esc(r.name)} · ${all} firsts</span><span class="dim">${p?`next: ${esc(p.goal.name)} ~${p.year}`:'no goals left'}</span></div>`; }).join('');
  const offers=rv.offered.map(o=>{ const on=_reviewPick.includes(o.id);
    return `<button class="btn ${on?'':'ghost'}" type="button" role="checkbox" data-first aria-checked="${on}" onclick="toggleReviewPick('${o.id}')" style="width:100%;text-align:left;margin-bottom:6px;${on?'border-color:var(--ignite)':''}">
      <div style="display:flex;justify-content:space-between;gap:10px"><b>${on?'☑':'☐'} ${esc(objectiveLabel(o))}</b><span style="color:var(--ok);white-space:nowrap">+${fM(o.reward.money)}${o.reward.rep?` · +${o.reward.rep} rep`:''}${o.reward.support?` · +${o.reward.support} support`:''}</span></div></button>`; }).join('');
  const need=Math.min(REVIEW_PICK,rv.offered.length), ready=_reviewPick.length===need;
  showModal(`<div class="yr"><h2>📋 Annual Review — ${rv.year-1}</h2>${yearHTML(yearView(rv.year-1),paid)}
    <details class="att-more" data-fold="review-figures"><summary>Figures, rivals and budget</summary>
    <div class="stats" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0 10px">
      ${stat('Flights',`${l?s.flights-l.flights:s.flights} (${l?s.successes-l.successes:s.successes} successful)`)}${stat('Firsts',`${l?s.firsts-l.firsts:s.firsts}`)}${stat('Research',`${l?s.research-l.research:s.research} done`)}
      ${stat('Treasury',`${fM(s.money)} <span class="dim">(${l?(d('money')>=0?'+':'')+fM(d('money')):'—'})</span>`)}${stat('Reputation',`${s.rep} <span class="dim">(${sign(d('rep'))})</span>`)}${stat('Public support',`${s.support}%`)}
    </div>
    <div class="mission-tag">Rivals</div>${rivals}
    <div class="mission-tag" style="margin-top:10px">Budget</div>
    <div style="font-size:13px">Government funding next year ≈ <b>${fM(round2(govMonthlyFunding()*12))}</b> at ${s.support}% public support. Meeting objectives lifts support; missing them costs it.</div></details>
    <div class="mission-tag" style="margin-top:12px">Commit to ${need} objectives for ${state.year}</div>
    ${offers}
    <button class="btn launch" style="width:100%;margin-top:6px" onclick="chooseReviewObjectives(_reviewPick.slice())" ${ready?'':'disabled'}>${ready?`Commit to these ${need} ▸`:`Pick ${need}`}</button></div>`, true);
}
function offerMandate(){
  if(state.mandate || (state.mandateCooldown||0)>0) return;
  const m=mandateCandidate(); if(!m) return;
  const lead=Math.max(24, Math.round(buildMonths(m)*3+18)); // generous: 3× build + margin
  const bonus=round2((m.payout||2)*MANDATE_BONUS_MULT*(1+0.15*eraIndex(currentEra()))*(1+execMandateBonus()));
  state.mandate={missionId:m.id, name:m.name, bonus, deadlineAbs:absMonth()+lead, offeredAbs:absMonth()};
  timeInterrupt(`Government mandate offered: ${m.name}`); // smart time: an offer on the table stops the clock
  log('note',`📜 Government mandate offered: fly ${m.name} within ${lead} months for a ${fM(bonus)} bonus.`);
  state.mandate.noticePending=true;
  resumeCampaignNotice();
}
function showMandateModal(){
  const md=state.mandate; if(!md) return;
  delete md.noticePending;
  const left=md.deadlineAbs-absMonth();
  showModal(`<h2>📜 Government mandate</h2>
    <p>The national space directorate offers a mandate: <b>${md.name}</b> within <b>${left} months</b>.</p>
    <p>Fulfil it for a <b style="color:var(--ok)">${fM(md.bonus)} bonus</b> and <b style="color:var(--ok)">+${MANDATE_SUPPORT_WIN} public support</b>.
    Accept and miss the deadline, and support takes a <b style="color:var(--bad)">${MANDATE_SUPPORT_MISS}</b> hit.</p>
    <button class="btn launch" onclick="acceptMandate()">Accept the mandate</button>
    <button class="btn ghost" onclick="declineMandate()" style="margin-top:8px">Decline (no penalty)</button>`);
}
function acceptMandate(){ if(!guardOrdinaryAction('Government mandates')) return false; if(state.mandate) state.mandate.accepted=true; hideModal(); log('note',`Mandate accepted: ${state.mandate.name} by ${dateOfAbs(state.mandate.deadlineAbs)}.`); render(); }
function declineMandate(){ if(!guardOrdinaryAction('Government mandates')) return false; if(state.mandate){ log('note',`Mandate declined: ${state.mandate.name}.`); state.mandate=null; state.mandateCooldown=MANDATE_COOLDOWN_MO; } hideModal(); render(); }
function dateOfAbs(abs){ const y=1942+Math.floor(abs/12), mo=abs%12; return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][mo]+' '+y; }
// called monthly from the tick + on mission completion
function tickMandate(){
  if(state.mandateCooldown>0) state.mandateCooldown--;
  const md=state.mandate;
  if(md){
    if(!md.accepted){ // An unanswered offer lapses after six months.
      if(absMonth()-md.offeredAbs>6){ state.mandate=null; state.mandateCooldown=MANDATE_COOLDOWN_MO; }
    } else if(absMonth()>md.deadlineAbs){
      addSupport(MANDATE_SUPPORT_MISS,'mandateMissed');
      log('bad',`📜 Mandate FAILED — ${md.name} was not flown by the deadline. Public support ${MANDATE_SUPPORT_MISS}.`);
      state.mandate=null; state.mandateCooldown=MANDATE_COOLDOWN_MO;
    }
  } // spine step 7: no new random offers — the Annual Review's mission objective replaces them
}
function mandateScheduleMultiplier(md,month){
  const lead=Math.max(1,md.deadlineAbs-md.offeredAbs);
  return 1+SCHEDULE_PRESSURE_MAX*(1-clampA((md.deadlineAbs-month)/lead,0,1));
}
function fulfillMandateIfMatch(missionId){
  if(sponsoredLaunchTransaction()) return; /* the sponsor's flight, not ours: our own promise still stands */
  const md=state.mandate; if(!md || !md.accepted || md.missionId!==missionId) return;
  if(absMonth()<=md.deadlineAbs){
    const scheduleMult=mandateScheduleMultiplier(md,absMonth());
    const bonus=round2(md.bonus*scheduleMult);
    state.money+=bonus; bookCash(bonus,'bonus','Government mandate met'); addSupport(MANDATE_SUPPORT_WIN,'mandateWon');
    const pressureTxt=scheduleMult>1.01?` (schedule-pressure premium ×${scheduleMult.toFixed(2)} — cut it close)`:'';
    log('ok',`📜 Mandate fulfilled: ${md.name}. +${fM(bonus)} bonus${pressureTxt}, +${MANDATE_SUPPORT_WIN} public support.`);
  }
  state.mandate=null; state.mandateCooldown=MANDATE_COOLDOWN_MO;
}

/* ---------- ambient events (economy + rival expansion) ---------- */
function econPayoutMult(){ return (state.econEvents||[]).reduce((a,e)=>a*(e.payoutMult||1),1); }
function econOverheadAdd(){ return (state.econEvents||[]).reduce((a,e)=>a+(e.overheadAdd||0),0); }
function round2(v){ return Math.round(v*100)/100; }
// #18 (Home): fold a flown mission's lumpy revenue/cost onto the current month's ledger
function recordFlightLedger(revenue, expense){
  if(!state.lastMonth) state.lastMonth={revenue:0,expenses:0,net:0,flights:0};
  state.lastMonth.revenue=round2(state.lastMonth.revenue+(revenue||0));
  state.lastMonth.expenses=round2(state.lastMonth.expenses+(expense||0));
  state.lastMonth.net=round2(state.lastMonth.revenue-state.lastMonth.expenses);
  state.lastMonth.flights=(state.lastMonth.flights||0)+1;
}
// #8 Program politics helpers
function publicSupport(){ return clampA(state.publicSupport==null?SUPPORT_BASE:state.publicSupport, SUPPORT_MIN, SUPPORT_MAX); }
function publicMood(){ const s=publicSupport(); return SUPPORT_TIERS.find(t=>s>=t.min)||SUPPORT_TIERS[SUPPORT_TIERS.length-1]; }
const SUPPORT_LEDGER_CAP=30; // #53: same windowed-history idiom E0.5 established for hull events (cap 24)
function supportLedgerList(){ return Array.isArray(state.supportLedger)?state.supportLedger:(state.supportLedger=[]); }
// #53: every addSupport() call now records WHY, in a bounded ledger, so "Public Support" stops
// being a single unexplained number. `reason` is a short key into SUPPORT_REASON_LABELS (data.js);
// an unrecognized or omitted reason still moves support (never silently drops a real delta) but is
// grouped under 'other' in the breakdown, so a caller that forgets to tag stays visible as a gap
// rather than being misattributed to something specific.
function addSupport(delta, reason){
  state.publicSupport=clampA(publicSupport()+delta, SUPPORT_MIN, SUPPORT_MAX);
  if(delta){ // a zero-delta call (rare, but SUPPORT_DELTA can be tuned to 0) isn't a driver worth logging
    const log=supportLedgerList();
    log.push({abs:absDay(), delta:round2(delta), reason:(reason&&SUPPORT_REASON_LABELS[reason])?reason:'other'});
    if(log.length>SUPPORT_LEDGER_CAP) state.supportLedger=log.slice(-SUPPORT_LEDGER_CAP);
  }
  return state.publicSupport;
}
// Aggregates the ledger by reason for display: [{reason, label, total, count, lastAbs}], sorted by
// |total| descending so the biggest driver of recent support movement leads.
function supportLedgerBreakdown(){
  const byReason=new Map();
  for(const e of supportLedgerList()){
    const cur=byReason.get(e.reason)||{reason:e.reason, total:0, count:0, lastAbs:0};
    cur.total=round2(cur.total+e.delta); cur.count++; cur.lastAbs=Math.max(cur.lastAbs,e.abs||0);
    byReason.set(e.reason, cur);
  }
  return Array.from(byReason.values())
    .map(r=>Object.assign(r,{label:SUPPORT_REASON_LABELS[r.reason]||'Other'}))
    .sort((a,b)=>Math.abs(b.total)-Math.abs(a.total));
}
// monthly government grant: scales with support (linear, 0 at no support) and era
// Economy tension pass: government funding is EARNED, not ambient. Only support above
// neutral (50) buys funding — an idle agency reverts to neutral and the grants dry up,
// leaving overhead to eat the balance sheet. Napkin difficulty keeps a small floor grant
// (still below its overhead, so idling stays net-negative — just slower to bite).
function govMonthlyFunding(){
  const excess=Math.max(0, publicSupport()-SUPPORT_BASE);
  const earned=GOV_FUNDING_BASE*Math.min(1,excess/30)*(1+0.15*eraIndex(currentEra()))*doctrineMult('gov')*(1+execGovBonus())*crisisGovFundingMult()*investorConfidenceFundMult(); // full grant at 80 support — every point above neutral pays; executives lift the earned grant (0 when unstaffed); I3: a Funding Collapse crisis cuts the earned grant, not the difficulty floor below; Option C: a recent loss streak also shakes investor/gov confidence
  return round2(earned + (diff().govFloor||0));
} // CE3(a): Statecraft +, Commercial −
// Canonical current recurring economy. Projections read this live authority so a
// hire, contract, facility, or upkeep change is reflected immediately;
// state.lastMonth remains the historical completed-month ledger.
function liveRecurringEconomy(){
  const revenue=round2(totalFacilityIncome()+(state.pgmRoyalty||0)+govMonthlyFunding()+passiveMonthlyIncome()+leaseIncome());
  const expenses=round2(Math.max(0,diff().overhead*eraCostMult()+econOverheadAdd()+productionUpkeep()+empireOpex()+loanInterest()+partnershipUpkeep()+trackingUpkeep()+rescueUpkeepNow()+rescueWorkNow()+quietCost())+monthlyPayroll());
  return {revenue,expenses,net:round2(revenue-expenses)};
}
// Months of cash left at the live recurring monthly burn (Infinity when cash-positive).
function runwayMonths(){
  const net=liveRecurringEconomy().net;
  if(net>=0) return Infinity;
  return state.money/(-net);
}

/* ---------- passive-income contracts (repeatable · cooldown · diminishing) ---------- */
function passiveDef(id){ return PASSIVE_CONTRACT_DEFS.find(c=>c.id===id); }
function passiveActive(id){ return (state.passiveContracts||[]).find(c=>c.id===id); }
function passiveSignings(id){ return (state.contractSignings||{})[id]||0; }
function passiveCooldownLeft(id){ return (state.contractCooldown||{})[id]||0; }
// diminishing multiplier applied to the NEXT signing, given how many times it's been signed
function passiveDiminish(id){ return clampA(Math.pow(PASSIVE_DIMINISH, Math.max(0,passiveSignings(id)-clientWaived(id))), PASSIVE_FLOOR, 1); }
// income the contract would pay if signed right now (base × diminishing, rounded)
function passiveIncomeNow(id){ const d=passiveDef(id); return d?round2(d.income*passiveDiminish(id)):0; }
function passiveReqMet(d){
  if(!d) return false;
  if(d.reqMission && !state.completed[d.reqMission]) return false;
  if(d.reqResearch && !state.research[d.reqResearch]) return false;
  if(d.reqSynergy && !synergyUnlocked(d.reqSynergy)) return false; // P8: cross-track synergy unlock
  if(d.reqDoctrine && state.doctrine!==d.reqDoctrine) return false; // P9: doctrine-exclusive contract
  if(d.minRep && state.rep<d.minRep) return false;
  if(d.frameOf ? !networkEarned(d.frameOf) : networkRunning(d.id)) return false; // OV-C5.3: one contract per customer at a time
  return true;
}
function passiveActiveCount(){ return (state.passiveContracts||[]).length; }
// 'active' (running) · 'cooldown' (resting) · 'capped' (portfolio full) · 'available' (signable) · 'unaffordable' · 'locked'
function passiveStatus(id){
  const d=passiveDef(id); if(!d) return 'locked';
  if(passiveActive(id)) return 'active';
  if(!passiveReqMet(d)) return 'locked';
  if(passiveCooldownLeft(id)>0) return 'cooldown';
  if(passiveActiveCount()>=passiveMaxActive()) return 'capped';
  if(state.money < passiveSetupCost(d)) return 'unaffordable';
  return 'available';
}
function signPassiveContract(id){
  if(!guardOrdinaryAction('Signing a contract')) return false;
  const d=passiveDef(id); if(!d || passiveStatus(id)!=='available') return false;
  const mult=passiveDiminish(id);
  const income=round2(d.income*mult);
  state.money=round2(state.money-passiveSetupCost(d)); bookCash(-passiveSetupCost(d),'deal',passiveContractDisplay(d).name);
  state.passiveContracts=state.passiveContracts||[];
  const rec={id, monthsLeft:d.term, income};
  if(isServiceContract(d)){ rec.service=true; rec.seq=0; rec.missed=0; rec.flown=0; }
  state.passiveContracts.push(rec);
  if(rec.service){ clientSigned(rec,d,passiveSetupCost(d)); postServiceFlight(rec,d); }
  recordEvent('customer','ok',`Signed ${passiveContractDisplay(d).name}${d.client?` with ${d.client}`:''}.`,[aboutContract(id)]); // the first delivery is due straight away
  state.contractSignings=state.contractSignings||{};
  const n=(state.contractSignings[id]=passiveSignings(id)+1);
  if(d.support) addSupport(d.support,'contractSigned');
  // #116-A: a satellite contract now puts a real, persistent object in orbit rather than being a
  // pure income abstraction. This is deliberately presentation/registry-only for now -- the
  // satellite degrades and is visible in the Fleet Registry, but income is still governed
  // entirely by the contract's own term. Tying income to satellite health is option (C) in the
  // #116 scoping and is a separate, balance-affecting slice.
  if(d.cat==='sat') deploySatelliteForContract(d, income);
  log('ok', isServiceContract(d)
    ? `Signed ${passiveContractDisplay(d).name} — ${fM(serviceFee(rec,d))} per ${d.service.label}, one every ${d.service.every} months for ${d.term} months${n>1?` (renewal #${n-1}, ${Math.round(mult*100)}% of base)`:''}. The first is on the board now.`
    : `Signed ${passiveContractDisplay(d).name} — +${fM(income)}/mo for ${d.term} months${n>1?` (renewal #${n-1}, ${Math.round(mult*100)}% of base)`:''}.`);
  render();
  return true;
}
function passiveMonthlyIncome(){ return round2((state.passiveContracts||[]).filter(c=>!c.service).reduce((a,c)=>a+(c.income||0),0)); } // service contracts pay per flight, not monthly
// ---- step 5a: service flights ----
const ORBIT_ALLOW=.9; // OV-P2: rockets to orbit cost about a tenth less since the flight decides, and the customer knows
function serviceFee(c,d){ return round2((c.income||0)*d.service.every+(d.service.allow||0)*(missionReachesOrbit(serviceMission(c,d))?ORBIT_ALLOW:1)*eraCostMult()); } // cost-plus: margin + launch allowance (allowance follows era costs, 5b)
function serviceMission(c,d){
  const sv=d.service, like=sv.like&&MISSIONS.find(m=>m.id===sv.like);
  const base=like?{reqDv:like.reqDv,payload:like.payload||0,crew:like.crew||0,days:like.days||0,modules:like.modules,profile:like.profile,reqResearch:like.reqResearch}
                 :{reqDv:sv.reqDv||9400,payload:sv.payload||0,crew:sv.crew||0,days:sv.days||0};
  return Object.assign(base,{inclination:sv.inclination});
}
function postServiceFlight(c,d){
  c.seq=(c.seq||0)+1; state.procSeq=(state.procSeq||0)+1;
  const disp=passiveContractDisplay(d), every=d.service.every;
  const offer=Object.assign({id:'pc_'+state.procSeq, proc:true, service:{contractId:c.id, seq:c.seq},
    name:`${disp.name} — ${d.service.label}`, minRep:0, payout:serviceFee(c,d), rep:d.service.rep||2, expiresAbs:absMonth()+every,
    blurb:`Service flight ${c.seq} under the ${disp.name} contract. Fly it before the next one is due (${every} months), or it pays nothing and they bill you its fee.`}, serviceMission(c,d));
  (state.contractOffers=state.contractOffers||[]).push(offer);
  c.dueIn=every; clientPromised(offer);
  log('note',`${disp.name}: service flight ${c.seq} is on the board — ${fM(offer.payout)} on delivery, due within ${every} months.`);
}
function serviceOfferFor(c){ return (state.contractOffers||[]).find(o=>o.service&&o.service.contractId===c.id); }
// A service flight flew successfully: credit the contract (called from finalizeLaunch on a proc success).
function serviceFlightDelivered(m){
  if(!m||!m.service) return; const c=(state.passiveContracts||[]).find(x=>x.id===m.service.contractId&&x.service); if(!c) return;
  c.flown=(c.flown||0)+1; c.missed=0; state.serviceDelivered=(state.serviceDelivered||0)+1;
}
function serviceMissCharge(fee){ return round2(Math.min(Math.max(0,fee||0),Math.max(0,state.money)*SERVICE_MISS_CASH)); }
/* months a customer stays away after cancelling, given the times they have cancelled since a contract last ran its term */
function serviceAwayMonths(id,times){ const d=passiveDef(id); return Math.min(SERVICE_AWAY_MAX,((d&&d.cooldown)||PASSIVE_COOLDOWN)*Math.pow(2,times)); }
function serviceCancels(id){ return (state.contractCancels||{})[id]||0; }
function serviceFlightMissed(o){
  const bill=serviceMissCharge(o.payout); if(bill>0){ state.money=round2(state.money-bill); bookCash(-bill,'broken',`${o.name}, not delivered`); const f=clientPromise(o.id); if(f) f.p.billed=bill; }
  const c=(state.passiveContracts||[]).find(x=>x.id===o.service.contractId&&x.service); const d=c&&passiveDef(c.id);
  state.rep=Math.max(0,state.rep-SERVICE_MISS_REP); { const live=(state.passiveContracts||[]).find(x=>x.id===o.service.contractId&&x.service); clientMissed(o,!!live&&(live.missed||0)+1>=SERVICE_MISS_LIMIT); }
  if(!c||!d){ log('bad',`${o.name}: the service flight went unflown. They billed you ${fM(bill)}.`); return; }
  c.missed=(c.missed||0)+1;
  if(c.missed>=SERVICE_MISS_LIMIT){
    state.passiveContracts=(state.passiveContracts||[]).filter(x=>x!==c);
    state.contractCooldown=state.contractCooldown||{}; const times=serviceCancels(c.id)+1, away=serviceAwayMonths(c.id,times); (state.contractCancels=state.contractCancels||{})[c.id]=times; state.contractCooldown[c.id]=away; clientTermEnded(c.id,'cancelled'); recordEvent('customer','bad',`${passiveContractDisplay(d).name} cancelled${d.client?` by ${d.client}`:''}: ${SERVICE_MISS_LIMIT} deliveries missed in a row.`,[aboutContract(c.id)]);
    timeInterrupt(`${passiveContractDisplay(d).name}: the customer cancelled`);
    log('bad',`${passiveContractDisplay(d).name}: ${SERVICE_MISS_LIMIT} service flights missed in a row — they billed you ${fM(bill)} and cancelled the contract (−${SERVICE_MISS_REP} rep). They will not talk to you for ${away} months.`);
  } else { recordEvent('customer','bad',`${passiveContractDisplay(d).name}: delivery ${o.service.seq} was never made.`,[aboutContract(c.id)]); log('bad',`${passiveContractDisplay(d).name}: service flight ${o.service.seq} was never flown — they bought it elsewhere and billed you ${fM(bill)}, −${SERVICE_MISS_REP} rep. Miss ${SERVICE_MISS_LIMIT-c.missed} more in a row and the client walks.`); }
}
// monthly tick: pay each active contract, expire it onto cooldown, count cooldowns down
function tickPassiveContracts(){
  const still=[];
  (state.passiveContracts||[]).forEach(c=>{
    if(c.service){ // step 5a: pays on delivery; post the next service flight when due (the open one then expires as missed)
      c.dueIn=(c.dueIn||0)-1;
      if(c.dueIn<=0 && c.monthsLeft>1){ const d=passiveDef(c.id); if(d) postServiceFlight(c,d); }
    } else { state.money=round2(state.money+(c.income||0)); bookFlow(c.income||0,'contract'); }
    c.monthsLeft--;
    if(c.monthsLeft<=0){
      const d=passiveDef(c.id);
      state.contractCooldown=state.contractCooldown||{};
      const cd=(d&&d.cooldown)||PASSIVE_COOLDOWN;
      state.contractCooldown[c.id]=cd; clientTermEnded(c.id,'completed'); if(state.contractCancels) delete state.contractCancels[c.id];
      if(d) recordEvent('customer','ok',`${passiveContractDisplay(d).name} ran its full term.`,[aboutContract(c.id)]);
      if(d) log('note',`${passiveContractDisplay(d).name} contract has run its term — renewable in ${cd} months.`);
    } else still.push(c);
  });
  state.passiveContracts=still;
  const cool=state.contractCooldown||{};
  for(const k in cool){ if(cool[k]>0){ cool[k]--; if(!cool[k]&&clientRecord(k)) log('note',`${clientName(k)} is ready to talk about a new contract. See Commercial.`); } }
}
function monthlyPayroll(){ return round2((state.staff||[]).reduce((a,s)=>{const p=personById(s.id);return a+(p?p.salary:0);},0)); }
/* ---------- Special contracts: the game comes to you ----------
   Between mission-ladder rungs, a client arrives with a limited-time variant of a mission
   you can already fly: procedural body (mission × modifier × deadline), hand-authored
   historical flavor. One live at a time, era-appropriate, real money for flying NOW.
   The commercial cousin of mandates — short-horizon goals that make the calendar matter. */
const SPECIAL_MODS=[
  {id:'rush',   name:'Rush order',        mult:0.9,  lead:8,
   flavors:["A customer's original launch provider blew up on the pad — they need a ride and they need it yesterday.",
            "A treaty deadline looms; the ministry will pay handsomely for a flight before the signing."]},
  {id:'polar',  name:'Polar insertion',   mult:1.2,  lead:12,
   flavors:["A mapping agency wants full-globe coverage — a polar-corridor flight at premium rates.",
            "Weather service requirement: sun-synchronous coverage, and they're paying for the plane change."]},
  {id:'media',  name:'Broadcast charter', mult:1.0,  lead:10, reqCrew:true,
   flavors:["A television network wants cameras on this flight — live coverage, worldwide audience, appearance fees.",
            "A film studio has chartered seats and coverage rights. The premiere date is not negotiable."]},
  {id:'science',name:'Instrument ride',   mult:1.1,  lead:14,
   flavors:["A university consortium has an instrument package ready and a grant expiring — they'll pay for the manifest slot.",
            "An observatory needs its detector above the atmosphere before the comet arrives."]},
  {id:'prestige',name:'State showcase',   mult:1.4,  lead:10, minRep:60,
   flavors:["A state visit is scheduled — the government wants a flawless flight to show off, and will pay like it.",
            "An international exposition wants a launch timed to its opening ceremony. National prestige budgets are generous."]},
  // P10: insurance underwriters pay the biggest premium of any special contract precisely because
  // they're pricing in the risk, not despite it — the "reward for flying risky" lever alongside the
  // first-of-design bonus and the mandate schedule-pressure premium. Flavor-only like every other
  // mod here (no mechanical risk check) — a deliberate scope boundary, not an oversight.
  {id:'insurance',name:'High-risk underwriting', mult:1.6, lead:8, minRep:80,
   flavors:["A reinsurer is pricing next year's launch-liability book off this flight — they'll cover the premium if you fly it now, margins as they stand.",
            "An underwriting syndicate wants the loss data before a competitor's; they'll pay top rate for a flight on your current, unproven margins."]},
];
const SPECIAL_COOLDOWN_MO=9;
function specialCandidateMissions(){
  return MISSIONS.filter(m=>(m.payout||0)>0 && state.completed[m.id] && state.rep>=(m.minRep||0));
}
function tickSpecialContract(){
  if(state.specialCooldown>0) state.specialCooldown--;
  const sc=state.specialContract;
  if(sc){
    if(absMonth()>sc.deadlineAbs){ log('note',`★ The ${sc.title} window closed — the client went elsewhere.`);
      state.specialContract=null; state.specialCooldown=SPECIAL_COOLDOWN_MO; }
    return;
  }
  if((state.specialCooldown||0)>0) return;
  if(campaignRandom()>0.5) return; // arrives within ~2 months of eligibility, not like clockwork
  const pool=specialCandidateMissions(); if(!pool.length) return;
  const m=pool[Math.floor(campaignRandom()*pool.length)];
  const mods=SPECIAL_MODS.filter(md=>(!md.reqCrew || (m.crew||0)>0) && state.rep>=(md.minRep||0));
  if(!mods.length) return;
  const mod=mods[Math.floor(campaignRandom()*mods.length)];
  const bonus=round2(m.payout*mod.mult);
  state.specialContract={ missionId:m.id, modId:mod.id, bonus, deadlineAbs:absMonth()+mod.lead,
    title:`${mod.name}: ${m.name}`, flavor:mod.flavors[Math.floor(campaignRandom()*mod.flavors.length)] };
  timeInterrupt(`Special contract: ${state.specialContract.title}`);
  log('note',`★ Special contract: ${state.specialContract.title} — ${fM(bonus)} bonus if flown within ${mod.lead} months. ${state.specialContract.flavor}`);
}
const SPECIAL_BONUS_REP=2;
function fulfillSpecialIfMatch(missionId){
  if(sponsoredLaunchTransaction()) return;
  const sc=state.specialContract; if(!sc || sc.missionId!==missionId) return;
  if(absMonth()<=sc.deadlineAbs){
    state.money+=sc.bonus; bookCash(sc.bonus,'bonus',sc.title); addSupport(3,'scoopBonus'); state.rep+=SPECIAL_BONUS_REP;
    log('ok',`★ Special contract fulfilled: ${sc.title}. +${fM(sc.bonus)} bonus, +3 support, +${SPECIAL_BONUS_REP} rep.`);
  }
  state.specialContract=null; state.specialCooldown=SPECIAL_COOLDOWN_MO;
}

/* ---------- E1.3: procedural filler contracts ----------
   A rotating board of era + capability-gated repeatable contracts (see CONTRACT_ARCHETYPES,
   data.js) — the "no station in range" filler between authored missions. Deliberately simpler
   than special contracts: no modifier layer, no deadline-vs-existing-mission bonus — each offer
   IS the flyable mission, priced below its authored counterpart, expiring and rotating on its own. */
const CONTRACT_OFFER_LEAD=6; // months an offer stays open before the client goes elsewhere
function contractOfferCap(){ return eraIndex(currentEra())>=4 ? 3 : 2; } // Slice B balance pass: a 3rd concurrent slot opens Commercial era onward, once there's enough mission variety to fill it
function contractOfferReferenced(id){
  return state.activeMission===id
    || (state.buildQueue||[]).some(o=>o.missionId===id)
    || (state.hangar||[]).some(h=>h.missionId===id)
    // A hangar launch moves its record into the launch transaction, and a long contract flight cruises for
    // months; an offer that expired under either left the launch unable to resolve (it needs its mission),
    // and an open launch blocks every later one — a soft-lock found by the bot (2026-11-16).
    || !!(state.launchTxn&&state.launchTxn.missionId===id&&state.launchTxn.phase!=='resolved'&&state.launchTxn.phase!=='rolled-back')
    || (state.activeFlights||[]).some(f=>f&&(f.mission===id||f.missionId===id))
    || !!(state.committedWindow&&state.committedWindow.missionId===id); // eval #2: a Mars base contract you committed a window to
}
function tickContractOffers(){
  state.contractOffers=(state.contractOffers||[]).filter(o=>{
    if(o.deliverModule||o.stationVisit||o.orbitDeployment||o.vehicleDocking||o.probe) return true; // player-committed infrastructure/docking missions keep their exact target reservation until flown or cancelled
    if(clientReleased(o)) return false; /* the client cancelled and expects nothing more */
    if(absMonth()<=o.expiresAbs || contractOfferReferenced(o.id)) return true; // still open, or committed to (build queue/hangar/selected) — don't yank it out from under a build
    if(o.service){ serviceFlightMissed(o); return false; }
    log('note',`${o.name}: contract window closed — the client went elsewhere.`);
    return false;
  });
  for(const k in (state.windows||{})) if(/^pc_/.test(k)&&!(state.contractOffers||[]).some(o=>o.id===k)) delete state.windows[k]; // a lapsed offer's window cache
  tickOutpostCustomers();
  if(state.contractOffers.filter(o=>!o.service&&!o.customer).length>=contractOfferCap()) return; // step 5a: service flights don't take board slots (nor, 2026-11-26, station customers)
  if(campaignRandom()>0.4) return; // arrives every few months, not like clockwork
  const eraIdx=eraIndex(currentEra());
  const pool=CONTRACT_ARCHETYPES.filter(a=>!a.lane && eraIdx>=a.minEra && a.req(state));
  if(!pool.length) return;
  const totalW=pool.reduce((s,a)=>s+a.weight(state),0);
  let r=campaignRandom()*totalW, pick=pool[pool.length-1];
  for(const a of pool){ r-=a.weight(state); if(r<=0){ pick=a; break; } }
  state.procSeq=(state.procSeq||0)+1;
  const built=pick.build(eraIdx);
  const offer=Object.assign({id:'pc_'+state.procSeq, proc:true, expiresAbs:absMonth()+CONTRACT_OFFER_LEAD}, built);
  (state.contractOffers=state.contractOffers||[]).push(offer);
  log('note',`New contract offer: ${offer.name} — ${fM(offer.payout)}, open ${CONTRACT_OFFER_LEAD} months.`);
}
/* Station customers (2026-11-26): the station's own demand stream. Measured: dealt from the shared board, station offers
   were rare and crowded out (one flown in a whole bot game). Each lane archetype keeps at most one open offer; a new one
   arrives each month with a chance that grows with the station's labs. Your own station's customers can't be snatched. */
function stationCustomerChance(){ const n=stationCustomerLabs(); return n?Math.min(0.5, 0.15+0.1*n):0; }
/* eval follow-up #2: a Research Base beyond the Moon draws customers too — 15% a month at tier 2, +5% per tier (30% at a Logistics Hub) */
function baseCustomerChance(fid){ if(!facilityBuilt(fid)||facilityMothballed(fid)||facilityStarved(fid)) return 0; const t=baseTier(fid); return t>=2?0.05+0.05*t:0; }
function customerChance(a){ return a.lane==='station'?stationCustomerChance():a.lane==='base'?baseCustomerChance(a.facility):0; }
/* a windowed offer stays open through the first transfer window at least six months out (time to build), plus a month */
function customerOfferExpiry(a, offer){
  if(!a.window) return absMonth()+(a.lead||CONTRACT_OFFER_LEAD);
  const ws=windowsFor(offer.id), w=ws.find(x=>x.abs>absDay()+180)||ws[ws.length-1];
  return absMonth()+Math.ceil(Math.max(0,w.abs-absDay())/DAYS_PER_MONTH)+1;
}
function tickOutpostCustomers(){
  const eraIdx=eraIndex(currentEra());
  for(const a of CONTRACT_ARCHETYPES){
    if(!a.lane || eraIdx<a.minEra || !a.req(state)) continue;
    if((state.contractOffers||[]).some(o=>o.customer===a.kind)) continue;
    const p=customerChance(a); if(!p || campaignRandom()>=p) continue;
    state.procSeq=(state.procSeq||0)+1;
    const offer=Object.assign({id:'pc_'+state.procSeq, proc:true, customer:a.kind}, a.build(eraIdx));
    offer.expiresAbs=customerOfferExpiry(a, offer);
    (state.contractOffers=state.contractOffers||[]).push(offer);
    const left=offer.expiresAbs-absMonth();
    log('note',`${a.lane==='station'?'Station':'Base'} customer: ${offer.name} — ${fM(offer.payout)}, open ${left} months${offer.window?' (through the next Mars window)':''}.`);
  }
}
function tickStationCustomers(){ return tickOutpostCustomers(); } // 2026-11-26 name, kept for callers/tests
/* ---------- E1.1: rivals bid on your procedural contract offers ----------
   A surging rival can snatch an open, uncommitted contract offer out from under you — a two-beat
   warning (bid placed) then take (offer lost) unless you commit to it first. Committing is the whole
   counter: contractOfferReferenced() (the same guard tickContractOffers uses to protect a build in
   progress) makes a bid-on offer immune the instant you select/queue/hangar it. Reward is a small
   rival CAPITAL bump, not momentum — momentum drives the MC-tuned firsts-claiming pace (data.js),
   and a snatch shouldn't touch that. Never touches authored missions, the special contract, or
   mandates — only state.contractOffers. */
const RIVAL_SNATCH_MOM_THRESHOLD=1.1, RIVAL_SNATCH_WARN_MONTHS=2, RIVAL_SNATCH_CAPITAL_BUMP=1.0;
function tickRivalSnatch(){
  for(const o of (state.contractOffers||[]).slice()){
    if(!o.rivalBid) continue;
    if(contractOfferReferenced(o.id)){ o.rivalBid=null; continue; } // committed in time — bid falls through
    if(absMonth()<o.rivalBid.snatchAbs) continue;
    const r=RIVALS.find(x=>x.id===o.rivalBid.rivalId);
    state.contractOffers=(state.contractOffers||[]).filter(x=>x.id!==o.id);
    if(r){ const rs=rivalStateFor(r); rs.capital=(rs.capital||0)+RIVAL_SNATCH_CAPITAL_BUMP;
      log('bad',`${r.flag} ${r.name} snatched the ${o.name} contract out from under you.`);
      pushFrontPage('rival', r.flag, `${r.name} wins ${o.name}`, 'A contract you left on the table.',{about:['rival',r.id]});
    }
  }
  if(campaignRandom()>0.5) return; // loose cadence, matching the other monthly rolls in this block
  const candidates=(state.contractOffers||[]).filter(o=>!o.rivalBid && !o.service && !o.customer && !contractOfferReferenced(o.id)); // step 5a: your own service flights can't be snatched
  if(!candidates.length) return;
  const surging=RIVALS.filter(r=>rivalMomentumOf(r)>=RIVAL_SNATCH_MOM_THRESHOLD);
  if(!surging.length) return;
  const rival=surging[Math.floor(campaignRandom()*surging.length)];
  const target=candidates[Math.floor(campaignRandom()*candidates.length)];
  target.rivalBid={rivalId:rival.id, snatchAbs:absMonth()+RIVAL_SNATCH_WARN_MONTHS};
  log('note',`${rival.flag} ${rival.name} is bidding on your ${target.name} contract — commit within ${RIVAL_SNATCH_WARN_MONTHS} months or lose it.`);
}
function rollEconEvent(){
  // Economy tension: positive windfalls require a recently ACTIVE program (a flight in the
  // last 24 months or support above neutral). Nobody grants money to an agency going nowhere.
  const activeProgram = (absMonth()-(state.lastFlightAbs??-999))<=36 || !!state.activeResearch || publicSupport()>SUPPORT_BASE+3;
  // P6 6.2: per-era gating — optional minEra/maxEra are ERA INDEX bounds (inclusive). Absent ⇒ no era
  // restriction (backward compatible: every pre-6.2 entry has neither, so its eligibility is unchanged).
  const eraIdx=eraIndex(currentEra()); // step 1: the world era (frontier), like every other era reader
  const elig=ECONOMY_EVENTS.filter(e=> state.year>=(e.minYear||0) && state.rep>=(e.minRep||0) && state.flights>=(e.reqFlights||0) && (!e.reqDepot || state.research.orbital_depot) && (!e.reqLogi || logiFlightsInTransit().length>0) && eraIdx>=(e.minEra||0) && eraIdx<=(e.maxEra??(ERAS.length-1)) && !(e.kind==='good' && e.money && !activeProgram));
  if(!elig.length) return null;
  const tot=elig.reduce((a,e)=>a+e.weight,0);
  let r=campaignRandom()*tot, pick=elig[0];
  for(const e of elig){ if((r-=e.weight)<=0){ pick=e; break; } }
  const inst={id:pick.id, label:pick.label, kind:pick.kind, blurb:pick.blurb};
  if(pick.money) inst.money=round2(pick.money[0]+campaignRandom()*(pick.money[1]-pick.money[0]));
  if(pick.dur)   inst.monthsLeft=Math.round(pick.dur[0]+campaignRandom()*(pick.dur[1]-pick.dur[0]));
  if(pick.payoutMult!=null) inst.payoutMult=pick.payoutMult;
  if(pick.overheadAdd!=null) inst.overheadAdd=pick.overheadAdd;
  if(pick.fuelShock!=null) inst.fuelShock=pick.fuelShock;
  if(pick.buyer) inst.buyer=true;
  if(pick.logiMishap) inst.logiMishap=true;
  return inst;
}
function applyEconEvent(inst){
  if(inst.fuelShock!=null){ // M2: immediate propellant price shock (mean reversion pulls it back)
    state.fuelPrice=clampA(round2(state.fuelPrice*inst.fuelShock), FUEL_MIN, FUEL_MAX);
    log(inst.kind==='good'?'ok':'bad', `Market — ${inst.label}: propellant now ${fM(state.fuelPrice)}/t. ${inst.blurb}`);
  } else if(inst.buyer){ // M2: a rival posts a premium standing buy order at your depot
    const r=RIVALS[Math.floor(campaignRandom()*RIVALS.length)];
    const premium=round2(state.fuelPrice*(1.3+campaignRandom()*0.35));
    const months=4+Math.floor(campaignRandom()*4);
    state.fuelBuyer={name:r.name, color:r.color, price:premium, monthsLeft:months, cap:round2(20+campaignRandom()*40)};
    log('ok', `Market — ${r.name} is buying propellant at ${fM(premium)}/t for ${months} mo (up to ${state.fuelBuyer.cap} t). ${inst.blurb}`);
  } else if(inst.logiMishap){ // 2.3: raise a route-interruption decision (applied/logged in triggerLogiMishap; modal shown post-tick)
    triggerLogiMishap(inst);
  } else if(inst.money!=null){
    state.money+=inst.money; bookCash(inst.money,'event',inst.label);
    log(inst.kind==='good'?'ok':'bad', `Market — ${inst.label}: ${inst.money>=0?'+':'−'}${fM(Math.abs(inst.money))}. ${inst.blurb}`);
  } else {
    state.econEvents.push(inst);
    const eff=inst.payoutMult!=null ? `payouts ×${inst.payoutMult}`
            : inst.overheadAdd!=null ? `overhead ${inst.overheadAdd>=0?'+':'−'}${fM(Math.abs(inst.overheadAdd))}/mo` : '';
    log(inst.kind==='good'?'ok':'bad', `Market — ${inst.label}: ${eff} for ${inst.monthsLeft} mo. ${inst.blurb}`);
  }
}
function checkEvents(){
  // tick down active temporary events, expiring the ones that run out
  state.econEvents=(state.econEvents||[]).filter(e=>{
    e.monthsLeft--;
    if(e.monthsLeft<=0){ log('note', `Market — ${e.label} has passed; conditions normalise.`); return false; }
    return true;
  });
  // roll a new event, rate-limited by a cooldown
  state.eventCooldown=(state.eventCooldown||0)-1;
  if(state.eventCooldown<=0 && campaignRandom()<EVENT_CHANCE){
    const inst=rollEconEvent();
    if(inst){ applyEconEvent(inst); state.eventCooldown=EVENT_MIN_GAP; }
  }
}
// rivals whose fired "firsts" reached a given body, most recent first
function rivalsAtBody(bodyId){
  const out=[];
  for(const r of RIVALS){
    for(const f of r.firsts){
      if(f.body===bodyId && state.rivalFired[r.id+'|'+f.name]) out.push({rival:r, year:rivalClaimYear(r,f), name:f.name});
    }
  }
  return out.sort((a,b)=>b.year-a.year);
}
/* ---------- programs & ambition ---------- */
function programComplete(p){ return p.missions.every(mid=>state.completed[mid]); }
function currentAmbition(){ return AMBITIONS.find(a=>a.id===state.ambition) || AMBITIONS.find(a=>a.id==='flag'); }
function ambitionDone(a){ return a.met?a.met():!!state.completed[a.capstone]; }
function setAmbition(id){ if(!guardOrdinaryAction('Changing program ambition')) return false; if(!AMBITIONS.find(a=>a.id===id)) return; state.ambition=id; aimChosen(AMBITIONS.find(a=>a.id===id)); log('info',`Long-term ambition set: ${AMBITIONS.find(a=>a.id===id).name}.`); render(); }
// the next unfinished objective across the program ladder (drives the one-more-turn nudge)
function nextObjective(){
  for(const p of PROGRAMS){
    for(const mid of p.missions){
      if(!state.completed[mid]) return {program:p, missionId:mid, mission:MISSIONS.find(m=>m.id===mid)};
    }
  }
  return null;
}
// progress toward the chosen ambition: completed objective-missions up to and
// including the program that holds the capstone, as a fraction.
function ambitionProgress(){
  const amb=currentAmbition(); if(amb.count){ const [done,total]=amb.count(); return {done,total,pct:Math.round(100*done/total),capstoneDone:ambitionDone(amb),unit:'agreements kept'}; }
  const path=[]; let found=false;
  for(const p of PROGRAMS){ for(const mid of p.missions){ path.push(mid); } if(p.missions.includes(amb.capstone)){ found=true; break; } }
  if(!found){ path.length=0; for(const p of PROGRAMS) for(const mid of p.missions) path.push(mid); }
  const done=path.filter(mid=>state.completed[mid]).length;
  return {done, total:path.length, pct: path.length?Math.round(100*done/path.length):0, capstoneDone:!!state.completed[amb.capstone]};
}
// award any newly-completed programs and the ambition capstone (each once); nudge the next goal.
function checkPrograms(){
  for(const p of PROGRAMS){
    if(programComplete(p) && !state.programsAwarded[p.id]){
      state.programsAwarded[p.id]=true;
      state.money+=p.reward.money; bookCash(p.reward.money,'bonus',`${p.name} complete`); state.rep+=p.reward.rep;
      log('ok',`★ ${p.name} complete — all objectives flown. Program bonus: +${fM(p.reward.money)}, +${p.reward.rep} rep.`);
    }
  }
  checkAmbition();
  const nx=nextObjective();
  if(nx) log('note',`Next objective: ${nx.mission.name} — ${nx.program.name}.`);
}
/* Each ambition is news once. Its screen waits its turn (OV-C7.4), so the milestone's own screen cannot replace it. */
function checkAmbition(){
  const amb=currentAmbition(), met=lookState().met; if(!ambitionDone(amb)||met[amb.id]!==undefined) return false;
  met[amb.id]=absDay(); state.ambitionFulfilled=true; lookDue('aim',amb.id);
  log('ok',`✦ AMBITION FULFILLED — “${amb.name}.” The dream you set out to chase is real.`); return true;
}
/* ---------- persistent infrastructure ---------- */
function facilityById(id){ return FACILITY_DEFS.find(f=>f.id===id); }
function facilityState(id){ return (state.facilities||{})[id]; }
function facilityBuilt(id){ const fs=facilityState(id); return !!(fs&&fs.built); }
function missionBody(mid){ for(const b of BODIES){ if((b.missions||[]).includes(mid)) return b.id; } return null; }
// One destination authority for body targets, non-body boundaries, and the
// original Earth-orbit fallback. A boundary stays off the body map while still
// supplying truthful player-facing labels and decision-bearing environment data.
function missionDestination(ref){
  const m=typeof ref==='string'?missionById(ref):ref;
  if(m&&m.destination){
    const env=plainRecord(m.destination.environment||{});
    return {id:String(m.destination.id||''),name:String(m.destination.name||'the destination'),kind:String(m.destination.kind||'boundary'),bodyId:null,environment:env};
  }
  const bodyId=missionBody(m&&m.id), body=bodyId&&BODIES.find(b=>b.id===bodyId);
  if(body) return {id:body.id,name:body.name,kind:body.kind||'body',bodyId:body.id,environment:{}};
  return {id:'earth_orbit',name:'Earth orbit',kind:'orbit',bodyId:'earth',environment:{solarFlux:1}};
}
// monthly output of a built facility, scaling with its module count

/* ---------- Station assembly (slice 2): typed modules on real facilities ----------
   Every built facility carries fs.moduleList — the core Habitat plus whatever you've
   docked since. Legacy saves migrate lazily (generic modules become Habitats).
   Production is typed per module (scaled by the facility body's multiplier), power
   must balance or output suffers, ports cap growth, greenhouses cut resupply. */
function stationModuleDef(id){ return STATION_MODULES.find(m=>m.id===id)||ownModuleDef(id)||undefined; } // OV-B5: yours too
function facilityModuleList(fs){
  if(!fs.moduleList){ fs.moduleList=Array(Math.max(1,fs.modules||1)).fill('can_std'); }
  fs.modules=fs.moduleList.length; // keep the legacy count in lockstep
  return fs.moduleList;
}
// Shared renderer-neutral facility scene. The assembly editor supplies its
// saved layout; flight settlement freezes these exact nodes for playback.
function facilityAssemblySceneSpec(sceneId,cur,saved){
  const ids=facilityModuleList(cur.fs).slice(), layout=saved||{};
  if(sceneId==='station'){
    const nodes=ids.map((id,i)=>{
      const slot=STATION_LAYOUT_SLOTS[i]||[i%5-2,Math.floor(i/5)+1], p=layout[i];
      const parent=i===0?-1:(i<=4?0:Math.max(0,Math.floor((i-1)/4)));
      return {id,index:i,parent:p&&Number.isInteger(p.parent)?p.parent:parent,x:p&&Number.isFinite(p.x)?p.x:slot[0]*5.2,
        y:p&&Number.isFinite(p.y)?p.y:(i%3-1)*0.28,z:p&&Number.isFinite(p.z)?p.z:slot[1]*5.2,
        yaw:p&&Number.isFinite(p.yaw)?p.yaw:0,dockTargetPort:p&&p.dockTargetPort,dockOwnPort:p&&p.dockOwnPort,hidden:!!(p&&p.hidden)};
    });
    for(const n of nodes){
      const parent=nodes[n.parent];
      if(parent&&!Number.isFinite(layout[n.index]?.yaw)) n.yaw=-Math.atan2(n.z-parent.z,n.x-parent.x);
    }
    return {sceneId,body:'earth',ids,nodes};
  }
  const cols=Math.min(5,Math.max(1,Math.ceil(Math.sqrt(ids.length*1.5))));
  const nodes=ids.map((id,i)=>{
    const row=Math.floor(i/cols), col=i%cols, inRow=Math.min(cols,ids.length-row*cols), p=layout[i];
    return {id,index:i,parent:p&&Number.isInteger(p.parent)?p.parent:(i?i-1:-1),x:p&&Number.isFinite(p.x)?p.x:(col-(inRow-1)/2)*5.5,
      y:0,z:p&&Number.isFinite(p.z)?p.z:(row-(Math.ceil(ids.length/cols)-1)/2)*6.0+(col%2?0.45:-0.45),
      yaw:p&&Number.isFinite(p.yaw)?p.yaw:0,dockTargetPort:p&&p.dockTargetPort,dockOwnPort:p&&p.dockOwnPort,hidden:!!(p&&p.hidden)};
  });
  return {sceneId,body:(cur.def&&cur.def.body)||'moon',ids,nodes};
}
function dockingVehicleSnapshot(launchSpec,kind){
  const src=launchSpec||{};
  return plainRecord({kind:kind||'pod',crewed:kind==='capsule'||!!src.crewed,
    stages:Array.isArray(src.stages)?src.stages.map(s=>({prop:s.prop||0,count:s.count||1,dia:s.dia||1,eng:s.eng||''})):[],
    boosters:src.boosters||{count:0},transferProp:src.transferProp||(src.transfer&&src.transfer.prop)||0,
    transferEng:src.transferEng||(src.transfer&&src.transfer.eng)||'',livery:src.livery||null,...(src.outside?{outside:src.outside}:null)});
}
function dockingFacilitySnapshot(facId){
  const fd=facilityById(facId), fs=facilityState(facId); if(!fd||!fs) return null;
  const layout=((state.assemblyLayouts||{})[`station:${facId}`])||{}, scene=facilityAssemblySceneSpec('station',{def:fd,fs},layout);
  scene.modules=scene.nodes.map(node=>{ const md=stationModuleDef(node.id)||stationModuleDef('can_std'); return Object.assign({},node,{name:md.name,short:md.short,color:md.color}); });
  return plainRecord(scene);
}
// Station operations are lazy so existing facilities keep their established output until the
// player explicitly assigns crew or signs a resupply contract. New facilities opt into condition
// tracking immediately; new fields are persisted with the facility and remain harmless to older saves.
const STATION_ROTATION_MONTHS=12;
const STATION_RESUPPLY_CONTRACT_TERM=24, STATION_RESUPPLY_CONTRACT_SETUP=0.45;
const STATION_RESUPPLY_CONTRACT_PREMIUM=0.12;
function stationOps(fs){
  if(!fs) return {crewIds:[], crewManaged:false, rotationDueAbs:absMonth()+STATION_ROTATION_MONTHS, resupplyContract:null,dockReservations:[],dockedVisitors:[],visitingBerths:[]};
  if(!Array.isArray(fs.crewIds)) fs.crewIds=[];
  if(fs.crewManaged==null) fs.crewManaged=false;
  if(fs.rotationDueAbs==null) fs.rotationDueAbs=absMonth()+STATION_ROTATION_MONTHS;
  if(fs.rotationNotifiedAbs==null) fs.rotationNotifiedAbs=-1;
  if(fs.resupplyContract===undefined) fs.resupplyContract=null;
  if(!Array.isArray(fs.dockReservations)) fs.dockReservations=[];
  if(!Array.isArray(fs.dockedVisitors)) fs.dockedVisitors=[];
  if(!Array.isArray(fs.visitingBerths)) fs.visitingBerths=[];
  return fs;
}
// Docking D2: visiting spacecraft never consume permanent module capacity.
// The core Habitat exposes one visiting berth; each Docking Node exposes two
// more, independent of facilityPortCap()'s permanent growth calculation.
function facilityVisitingBerthCount(fs){
  if(!fs) return 0;
  return 1+modCount(facilityModuleList(fs),'node_hub')*2+facilityModuleList(fs).reduce((n,id)=>n+(modGearOf(stationModuleDef(id)).fixed.visits||0),0);
}
function facilityVisitingBerths(facId){
  const fs=facilityState(facId), def=facilityById(facId);
  if(!fs||!def||!fs.built||def.body!=='earth') return [];
  const ops=stationOps(fs), count=facilityVisitingBerthCount(fs), prior=new Map(ops.visitingBerths.map(b=>[b&&b.id,b]));
  const berths=[];
  for(let i=0;i<count;i++){
    const id=`${facId}:visit:${i+1}`, old=prior.get(id);
    berths.push(makeDockBerth({id,ownerId:`facility:${facId}`,label:`Visiting berth ${i+1}`,kind:'visiting',enabled:true,
      interface:{id:`${id}:port`,standard:'androgynous',size:'standard',role:'androgynous',
        services:dockingServices('crew','cargo','fuel','power','data','permanent'),occupiedBy:old&&old.interface&&old.interface.occupiedBy||null}}));
  }
  ops.visitingBerths=berths;
  return ops.visitingBerths;
}
function facilityOpenVisitingBerth(facId,operationId,preferredId){
  const berths=facilityVisitingBerths(facId), preferred=preferredId&&berths.find(b=>b.id===preferredId);
  if(preferred&&dockBerthAvailability(preferred,operationId).ok) return preferred;
  return berths.find(b=>dockBerthAvailability(b,operationId).ok)||null;
}
function stationDockReservation(facId,operationId){
  const fs=facilityState(facId); if(!fs) return null;
  return stationOps(fs).dockReservations.find(r=>r&&r.operationId===operationId)||null;
}
function reserveStationVisit(facId,missionId,purpose,preferredBerthId){
  const fs=facilityState(facId), def=facilityById(facId);
  if(!fs||!fs.built||!def||def.body!=='earth') return {ok:false,why:'Only an operating orbital station can accept a docking visit.'};
  const operationId=`${missionId}:station-visit`, existing=stationDockReservation(facId,operationId);
  if(existing){
    const berth=facilityOpenVisitingBerth(facId,operationId,existing.berthId);
    return berth?{ok:true,reservation:existing,berth}:{ok:false,why:'The reserved visiting berth no longer exists.'};
  }
  const berth=facilityOpenVisitingBerth(facId,operationId,preferredBerthId);
  if(!berth) return {ok:false,why:`${def.name} has no open visiting berth. Add a Docking Node or return a docked visitor to flight.`};
  berth.interface.occupiedBy=operationId;
  const reservation=makeStationDockReservation({id:`reserve:${operationId}`,operationId,missionId,facilityId:facId,berthId:berth.id,purpose,createdAbs:absDay()});
  stationOps(fs).dockReservations.push(reservation);
  return {ok:true,reservation,berth};
}
function releaseStationVisitReservation(facId,operationId){
  const fs=facilityState(facId); if(!fs) return false;
  const ops=stationOps(fs), visitor=ops.dockedVisitors.find(v=>v&&v.operationId===operationId);
  ops.dockReservations=ops.dockReservations.filter(r=>r&&r.operationId!==operationId);
  const berth=facilityVisitingBerths(facId).find(b=>b.interface.occupiedBy===operationId);
  if(berth&&!visitor) berth.interface.occupiedBy=null;
  return true;
}
function stationVisitBerthSummary(facId){
  const fs=facilityState(facId); if(!fs) return {total:0,occupied:0,reserved:0,visitors:0,open:0};
  const ops=stationOps(fs), berths=facilityVisitingBerths(facId), occupied=berths.filter(b=>b.interface.occupiedBy).length;
  return {total:berths.length,occupied,reserved:ops.dockReservations.length,visitors:ops.dockedVisitors.length,open:Math.max(0,berths.length-occupied)};
}
// Docking D3: persistent spacecraft between launches. Every consumer reads
// this same collection; no map/registry-only satellite copies are minted.
function orbitAssetList(snapshot){ const list=(snapshot||state).orbitAssets; return Array.isArray(list)?list:[]; }
function orbitAssetById(id,snapshot){ return orbitAssetList(snapshot).find(asset=>asset&&asset.id===id)||null; }
function orbitAssetKindLabel(kind){ return ({capsule:'Crew capsule',pod:'Cargo pod',tug:'Orbital tug',target:'Docking target'})[kind]||'Orbital craft'; }
function orbitAssetServices(kind){
  return kind==='capsule'?['crew','cargo','power','data']:(['pod','tug'].includes(kind)?['cargo','fuel','power','data']:['cargo','power','data']);
}
function orbitAssetPort(kind,id){
  return makeDockInterface({id:id||'forward_port',standard:'androgynous',size:'standard',role:'androgynous',services:dockingServices(...orbitAssetServices(kind))});
}
function orbitAssetActor(asset){
  return asset&&makeDockActor({id:`orbit-asset:${asset.id}`,label:asset.name||orbitAssetKindLabel(asset.kind),interfaces:asset.interfaces});
}
function nextOrbitAssetId(){
  state.orbitAssetSeq=Math.max(0,finiteRecordNumber(state.orbitAssetSeq));
  let id; do{ id=`orb_${++state.orbitAssetSeq}`; }while(orbitAssetById(id));
  return id;
}
function orbitAssetVehicleSnapshot(ctx,source){
  const tx=state.launchTxn&&ctx&&state.launchTxn.missionId===ctx.m.id?state.launchTxn:null;
  return {source:String(source||'launch'),missionId:ctx&&ctx.m&&ctx.m.id||null,ship:ctx&&ctx.m?shipDesign(ctx.m,tx&&tx.spec||queueSpecSnapshot(ctx.m)):null,launchSpec:plainRecord(tx&&tx.spec||{}),
    vehicle:plainRecord(ctx&&ctx.v||{}),createdAbs:absDay()};
}
/* ---------- #116-A: persistent satellite objects ----------
   Satellites are the first PAYLOAD-kind orbit asset: deployed by a launch that then departs, so
   unlike every other kind they own no hull (see orbitAssetIsHullBound in data.js). They carry a
   `health` field that decays daily, and they expose a servicing port so the existing docking
   system can reach them -- that's the "servicing tie-in" #116 asks for, obtained for free by
   reusing orbitAssets rather than building a parallel satellite array.
   SATELLITE_LIFE_DAYS is the nominal design life: health falls from 1.0 to 0 over that span, at
   which point the satellite is 'retired' but stays in the registry as a dead object rather than
   vanishing -- a defunct satellite is still a real thing in orbit. */
const SATELLITE_LIFE_DAYS = 12*365; // ~12 real years of nominal design life
const SATELLITE_ORBITS = {
  sat_weather:{band:'high',inclination:98.7},   // sun-synchronous-ish polar
  sat_comms:{band:'high',inclination:0.5},      // geostationary belt
  sat_imaging:{band:'low',inclination:97.4},    // sun-synchronous imaging
  svc_orbit:{band:'low',inclination:28.5}       // servicing fleet parks near the launch inclination
};
function satelliteList(snapshot){ return orbitAssetList(snapshot).filter(a=>a&&a.kind==='satellite'); }
function deploySatelliteForContract(def, income){
  if(!def||def.cat!=='sat') return null;
  const orbit=SATELLITE_ORBITS[def.id]||{band:'low',inclination:28.5};
  return appendOrbitAsset({
    id:nextOrbitAssetId(), hullId:'', kind:'satellite', name:passiveContractDisplay(def).name,
    bodyId:'earth', orbit:{band:orbit.band,inclination:orbit.inclination},
    vehicleSnapshot:{source:'passive-contract',contractId:def.id,income:finiteRecordNumber(income),createdAbs:absDay()},
    interfaces:[makeDockInterface({id:'svc',standard:'probe_drogue',size:'standard',role:'passive',
      services:{power:true,data:true}})],
    status:'free', resources:{rendezvousDv:0,fuel:0,power:1}, health:1, createdAbs:absDay()
  });
}
// Runs once per day from advance(). Pure state math, no DOM -- headless-testable.
function satelliteDegradeDay(){
  for(const sat of satelliteList()){
    if(sat.status==='retired') continue;
    // NOT rounded per-step: the daily decrement (1/SATELLITE_LIFE_DAYS ~= 0.000228) is smaller
    // than 4dp granularity, so rounding here truncated it to 0.0002 and compounded -- decay ran
    // ~12% slow and a satellite outlived its design life. Health is stored at full precision and
    // rounded only where it's displayed.
    sat.health=Math.max(0, sat.health - 1/SATELLITE_LIFE_DAYS);
    sat.resources.power=sat.health;
    if(sat.health<=0){
      sat.status='retired';
      log('warn',`${sat.name} has reached end of life and is no longer operational.`);
    }
  }
}
function appendOrbitAsset(input){
  const asset=makeOrbitAsset(input), hullBound=orbitAssetIsHullBound(asset.kind), hull=hullBound?hullById(asset.hullId):null;
  // #116-A: satellites carry no hull, so the hull-existence and one-asset-per-hull checks below
  // don't apply to them (every satellite's hullId is '', which would otherwise collide).
  if(orbitAssetErrors(asset).length||orbitAssetById(asset.id)) return null;
  if(hullBound&&(!hull||orbitAssetList().some(other=>other&&other.hullId===asset.hullId))) return null;
  state.orbitAssets=orbitAssetList(); state.orbitAssets.push(asset); return asset;
}
function orbitAssetCompatibleInterface(asset,operationId,actorKind,services,preferredPortId){
  if(!asset) return {ok:false,why:'The target spacecraft no longer exists.'};
  const actorPort=orbitAssetPort(actorKind,'approach_port'), ports=asset.interfaces||[];
  const ordered=preferredPortId?[...ports.filter(p=>p.id===preferredPortId),...ports.filter(p=>p.id!==preferredPortId)]:ports.slice();
  let firstReasons=[];
  for(const port of ordered){
    const fit=dockCompatibility(actorPort,port,{operationId,services});
    if(fit.ok) return {ok:true,port,services:fit.services};
    if(!firstReasons.length) firstReasons=fit.reasons.slice();
  }
  return {ok:false,why:firstReasons.length?`No compatible target interface: ${firstReasons.join(', ')}.`:'The target has no docking interface.',reasons:firstReasons};
}
function reserveOrbitAssetDocking(targetAssetId,missionId,actorKind,services,preferredPortId){
  const asset=orbitAssetById(targetAssetId), operationId=`${missionId}:orbit-dock`, requested=(services||['cargo','power','data']).slice();
  if(!asset) return {ok:false,why:'The target spacecraft no longer exists.'};
  if(asset.reservation&&asset.reservation.operationId===operationId){
    const port=asset.interfaces.find(p=>p.id===asset.reservation.targetPortId&&p.occupiedBy===operationId);
    return port?{ok:true,asset,port,reservation:asset.reservation}:{ok:false,why:'The target reservation is stale.'};
  }
  if(asset.status!=='free') return {ok:false,why:`${asset.name} is ${asset.status.replace('-', ' ')} and cannot accept another approach.`};
  const fit=orbitAssetCompatibleInterface(asset,operationId,actorKind,requested,preferredPortId);
  if(!fit.ok) return fit;
  fit.port.occupiedBy=operationId;
  asset.reservation=makeOrbitAssetReservation({operationId,missionId,actorKind,targetPortId:fit.port.id,services:requested,createdAbs:absDay()});
  asset.status='reserved';
  return {ok:true,asset,port:fit.port,reservation:asset.reservation};
}
function releaseOrbitAssetReservation(targetAssetId,operationId){
  const asset=orbitAssetById(targetAssetId); if(!asset) return false;
  const reservation=asset.reservation;
  if(!reservation||reservation.operationId!==operationId) return false;
  const port=asset.interfaces.find(p=>p.id===reservation.targetPortId);
  if(port&&port.occupiedBy===operationId) port.occupiedBy=null;
  asset.reservation=null;
  if(asset.status==='reserved') asset.status='free';
  return true;
}
function orbitAssetCrewAssigned(id){ return !!id&&orbitAssetList().some(asset=>asset&&(asset.crewId===id||(asset.guests||[]).includes(id)))||!!id&&Object.values(state.facilities||{}).some(fs=>fs&&(fs.dockedVisitors||[]).some(v=>v&&v.kept&&(v.kept.guests||[]).includes(id))); }
const STATION_VISITOR_RENDEZVOUS_DV=350;
function releaseStationVisitorToOrbit(facId,operationId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Releasing a station visitor to orbit')) return false;
  const fs=facilityState(facId), def=facilityById(facId), ops=fs&&stationOps(fs), index=ops&&ops.dockedVisitors.findIndex(v=>v&&v.operationId===operationId);
  if(!ops||index<0) return false;
  const visitor=ops.dockedVisitors[index], hull=hullById(visitor.hullId); if(!hull) return false;
  const id=nextOrbitAssetId(), interfaces=visitor.actor.interfaces.map(port=>makeDockInterface(Object.assign({},port,{occupiedBy:null})));
  const record=makeOrbitAsset({id,hullId:visitor.hullId,name:visitor.kept&&visitor.kept.name||`${orbitAssetKindLabel(visitor.kind)} ${hull.serial}`,kind:visitor.kind,bodyId:'earth',path:orbFromStation(facId),
    orbit:{band:'low',inclination:28.5},vehicleSnapshot:{source:'station-visitor',missionId:visitor.missionId,ship:visitor.kept&&visitor.kept.ship||null,actor:plainRecord(visitor.actor)},interfaces,status:'free',
    crewId:visitor.crewId,guests:visitor.kept&&visitor.kept.guests,cargo:visitor.transfer&&visitor.transfer.cargo||{},resources:visitor.kept&&visitor.kept.resources||{rendezvousDv:STATION_VISITOR_RENDEZVOUS_DV,fuel:0,power:100},createdAbs:absDay()});
  if(orbitAssetErrors(record).length||orbitAssetById(id)||orbitAssetList().some(asset=>asset&&asset.hullId===record.hullId)) return false;
  if(record.crewId&&record.resources.air!=null) record.resources.spent=(record.resources.spent||0)+Math.max(0,absDay()-visitor.arrivedAbs); // OV-X6: the days at the station were days in space too
  ops.dockedVisitors.splice(index,1);
  const berth=facilityVisitingBerths(facId).find(b=>b.id===visitor.berthId); if(berth&&berth.interface.occupiedBy===operationId) berth.interface.occupiedBy=null;
  state.orbitAssets=orbitAssetList(); state.orbitAssets.push(record);
  hull.status='in-orbit'; addHullEvent(hull,'released to orbit',visitor.missionId);
  log('ok',`${def?def.icon+' '+def.name:'Station'}: ${record.name} undocked into free ${record.orbit.band} orbit; ${visitor.berthId.split(':').pop()} is open.`);
  render(); return record;
}
// Docking D4: durable operations for craft that already exist in orbit. The
// operation ledger is simulation authority; modals merely call these actions.
const ORBIT_RENDEZVOUS_ATTEMPT_DV=25;
const ORBIT_BAND_ORDER=Object.freeze(['low','medium','high','geosynchronous']);
function orbitOperationList(snapshot){ const list=(snapshot||state).orbitOps; return Array.isArray(list)?list:[]; }
function orbitOperationById(id,snapshot){ return orbitOperationList(snapshot).find(operation=>operation&&operation.id===id)||null; }
function orbitOperationByRequest(requestId,snapshot){ return requestId&&orbitOperationList(snapshot).find(operation=>operation&&operation.requestId===requestId)||null; }
function orbitOperationForAsset(assetId,snapshot){
  return orbitOperationList(snapshot).slice().reverse().find(operation=>operation&&
    ((operation.actor.type==='orbit-asset'&&operation.actor.id===assetId)||(operation.target.type==='orbit-asset'&&operation.target.id===assetId)))||null;
}
function activeOrbitDockOperationForAsset(assetId,snapshot){
  const s=snapshot||state, asset=orbitAssetById(assetId,s);
  return orbitOperationList(s).slice().reverse().find(operation=>operation&&operation.kind==='dock'&&
    ['stationkeeping','soft_capture','hard_dock','wave_off'].includes(operation.phase)&&
    ((operation.actor.type==='orbit-asset'&&operation.actor.id===assetId)||(operation.target.type==='orbit-asset'&&operation.target.id===assetId))&&
    (operation.phase!=='hard_dock'||(asset&&asset.status==='docked'&&asset.dockOperation?.id===operation.dockOperation?.id)))||null;
}
function nextOrbitOperationId(){
  state.orbitOpSeq=Math.max(0,finiteRecordNumber(state.orbitOpSeq));
  let id; do{ id=`oop_${++state.orbitOpSeq}`; }while(orbitOperationById(id));
  return id;
}
function orbitOperationRequestReplay(requestId,kind){
  const prior=orbitOperationByRequest(requestId);
  if(!prior) return null;
  return prior.kind===kind?{ok:true,replay:true,operation:prior}:{ok:false,why:`Request ${requestId} already belongs to a ${prior.kind} operation.`,operation:prior};
}
function appendOrbitOperationRecord(input){
  input=input||{};
  const explicit=String(input.requestId||''), replay=explicit&&orbitOperationRequestReplay(explicit,input.kind);
  if(replay) return replay;
  const id=String(input.id||nextOrbitOperationId()), requestId=explicit||`request:${id}`;
  const operation=makeOrbitOperation(Object.assign({},input,{id,requestId}));
  const errors=orbitOperationErrors(operation);
  if(errors.length) return {ok:false,why:`Invalid orbital operation: ${errors.join(', ')}.`,errors,operation};
  state.orbitOps=orbitOperationList(); state.orbitOps.push(operation);
  return {ok:true,replay:false,operation};
}
function appendOrbitOperationReceipt(operation,requestId,action,details){
  if(!operation) return {ok:false,why:'The orbital operation no longer exists.'};
  const id=String(requestId||`${operation.id}:${action}`), prior=operation.receipts.find(receipt=>receipt.requestId===id);
  if(prior) return {ok:true,replay:true,receipt:prior};
  const receipt=makeOrbitOperationReceipt({requestId:id,action,atAbs:absDay(),details:details||{}});
  if(orbitOperationReceiptErrors(receipt).length) return {ok:false,why:'The operation receipt is invalid.'};
  operation.receipts.push(receipt); operation.updatedAbs=absDay();
  return {ok:true,replay:false,receipt};
}
function orbitDockOperationAssets(operation){
  if(!operation||operation.kind!=='dock'||operation.actor.type!=='orbit-asset'||operation.target.type!=='orbit-asset') return null;
  const actor=orbitAssetById(operation.actor.id), target=orbitAssetById(operation.target.id);
  return actor&&target?{actor,target}:null;
}
function orbitDockPortPair(actor,target,operationId,services,preferredActorPortId,preferredTargetPortId){
  if(!actor||!target) return {ok:false,why:'Both orbital craft must still exist.'};
  const actorPorts=(actor.interfaces||[]).filter(port=>!preferredActorPortId||port.id===preferredActorPortId);
  const targetPorts=(target.interfaces||[]).filter(port=>!preferredTargetPortId||port.id===preferredTargetPortId);
  let reasons=[];
  for(const actorPort of actorPorts) for(const targetPort of targetPorts){
    const fit=dockCompatibility(actorPort,targetPort,{operationId,services});
    if(fit.ok) return {ok:true,actorPort,targetPort,services:fit.services};
    if(!reasons.length) reasons=fit.reasons.slice();
  }
  return {ok:false,why:reasons.length?`No compatible interface pair: ${reasons.join(', ')}.`:'No compatible interfaces remain.',reasons};
}
function canPlanOrbitDocking(actorAssetId,targetAssetId){
  const actor=orbitAssetById(actorAssetId), target=orbitAssetById(targetAssetId);
  if(!actor||!target) return {ok:false,why:'Both orbital craft must still exist.'};
  if(actor.id===target.id) return {ok:false,why:'A spacecraft cannot dock with itself.'};
  if(ownTrip(actor)||ownTrip(target)) return {ok:false,why:'One of them is away from the Earth.'}; /* OV-X2a */
  if(actor.status!=='free'||target.status!=='free') return {ok:false,why:'Both spacecraft must be free before rendezvous planning.'};
  if(activeOrbitDockOperationForAsset(actor.id)||activeOrbitDockOperationForAsset(target.id)) return {ok:false,why:'Close or retry the existing waved-off rendezvous before planning another.'};
  if(actor.bodyId!==target.bodyId||actor.orbit.band!==target.orbit.band) return {ok:false,why:'Move both spacecraft into the same body and orbit band before rendezvous.'};
  if(ocLeft(actor)<orbitAttemptDv(actor,target)) return {ok:false,why:`${actor.name} needs ${fI(orbitAttemptDv(actor,target))} m/s to reach it.`};
  if(actor.bent||target.bent) return {ok:false,why:`The docking port of ${(actor.bent?actor:target).name} is bent.`}; /* OV-P4d-2 */
  const pair=orbitDockPortPair(actor,target,'orbit-operation-preview',null);
  return pair.ok?{ok:true,actor,target,actorPort:pair.actorPort,targetPort:pair.targetPort,services:pair.services}:pair;
}
function clearOrbitAssetOperationState(asset,operationId){
  if(!asset) return;
  for(const port of (asset.interfaces||[])) if(port.occupiedBy===operationId) port.occupiedBy=null;
  if(asset.reservation&&asset.reservation.operationId===operationId) asset.reservation=null;
  if(asset.dockOperation&&asset.dockOperation.id===operationId){ asset.dockOperation=null; asset.dockedTo=null; }
  if(asset.status!=='free'&&(!asset.reservation&&!asset.dockOperation)) asset.status='free';
}
function reserveExactOrbitPair(operation,requestId,action){
  const pair=orbitDockOperationAssets(operation); if(!pair) return {ok:false,why:'One of the rendezvous craft no longer exists.'};
  const actor=pair.actor, target=pair.target, dockId=operation.dockOperation.id;
  if(actor.status!=='free'||target.status!=='free') return {ok:false,why:'Both spacecraft must be free before another approach.'};
  const cost=orbitAttemptDv(actor,target); if(ocLeft(actor)<cost) return {ok:false,why:`${actor.name} lacks the ${fI(cost)} m/s for another approach.`};
  const ports=orbitDockPortPair(actor,target,dockId,operation.services,operation.actorPortId,operation.targetPortId);
  if(!ports.ok) return ports;
  ports.actorPort.occupiedBy=dockId; ports.targetPort.occupiedBy=dockId;
  const missionId=`orbit-op:${operation.id}`;
  actor.reservation=makeOrbitAssetReservation({operationId:dockId,missionId,actorKind:target.kind,targetPortId:ports.actorPort.id,services:operation.services,createdAbs:absDay()});
  target.reservation=makeOrbitAssetReservation({operationId:dockId,missionId,actorKind:actor.kind,targetPortId:ports.targetPort.id,services:operation.services,createdAbs:absDay()});
  actor.status='reserved'; target.status='reserved';
  ocSpend(actor,cost); actor.resources.rendezvousDv=round2(actor.resources.rendezvousDv); if(cost>0) ocTogether(actor,target); /* OV-P4d */
  operation.phase='stationkeeping'; operation.dockOperation=makeDockOperation(Object.assign({},operation.dockOperation,{status:'approach'}));
  operation.payload.attempts=Math.max(0,finiteRecordNumber(operation.payload.attempts))+1;
  operation.payload.rendezvousDvSpent=round2(finiteRecordNumber(operation.payload.rendezvousDvSpent)+cost);
  const receipt=appendOrbitOperationReceipt(operation,requestId,action||'stationkeeping',{attempt:operation.payload.attempts,rendezvousDv:cost});
  return {ok:true,operation,actor,target,receipt:receipt.receipt,replay:receipt.replay};
}
function planOrbitDockingOperation(actorAssetId,targetAssetId,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Planning an orbital rendezvous')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'dock'); if(replay) return replay;
  const check=canPlanOrbitDocking(actorAssetId,targetAssetId); if(!check.ok) return check;
  const id=nextOrbitOperationId(), dockId=`${id}:dock`, services=check.services.slice();
  const dockOperation=makeDockOperation({id:dockId,missionId:`orbit-op:${id}`,purpose:'Persistent orbital rendezvous',status:'planned',
    actorId:`orbit-asset:${check.actor.id}`,actorPortId:check.actorPort.id,targetId:`orbit-asset:${check.target.id}`,targetPortId:check.targetPort.id,
    services,reliability:1,source:'orbit_operation'});
  const appended=appendOrbitOperationRecord({id,requestId:requestId||`request:${id}`,kind:'dock',phase:'stationkeeping',
    actor:{type:'orbit-asset',id:check.actor.id},target:{type:'orbit-asset',id:check.target.id},actorPortId:check.actorPort.id,targetPortId:check.targetPort.id,
    services,dockOperation,payload:{attempts:0,rendezvousDvSpent:0},receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  const reserved=reserveExactOrbitPair(appended.operation,appended.operation.requestId,'stationkeeping');
  if(!reserved.ok){ state.orbitOps=orbitOperationList().filter(operation=>operation!==appended.operation); return reserved; }
  log('note',`${check.actor.name}: stationkeeping with ${check.target.name}; exact ports reserved (−${appended.operation.payload.rendezvousDvSpent} m/s).`);
  if(typeof render==='function') render();
  return reserved;
}
function linkOrbitOperationPair(operation,status){
  const pair=orbitDockOperationAssets(operation); if(!pair) return {ok:false,why:'One of the rendezvous craft no longer exists.'};
  const dockId=operation.dockOperation.id, actorPort=pair.actor.interfaces.find(port=>port.id===operation.actorPortId), targetPort=pair.target.interfaces.find(port=>port.id===operation.targetPortId);
  if(!actorPort||!targetPort||actorPort.occupiedBy!==dockId||targetPort.occupiedBy!==dockId) return {ok:false,why:'The exact docking-port reservation is no longer intact.'};
  const dockStatus=status==='soft-captured'?'soft_capture':'hard_dock', dockOperation=makeDockOperation(Object.assign({},operation.dockOperation,{status:dockStatus}));
  for(const asset of [pair.actor,pair.target]){ asset.reservation=null; asset.status=status; asset.dockOperation=makeDockOperation(dockOperation); }
  ocTogether(pair.actor,pair.target); pair.actor.dockedTo=pair.target.id; pair.target.dockedTo=pair.actor.id; operation.dockOperation=dockOperation;
  return {ok:true,actor:pair.actor,target:pair.target};
}
function softCaptureOrbitOperation(operationId,requestId){
  const operation=orbitOperationById(operationId); if(!operation||operation.kind!=='dock') return {ok:false,why:'The rendezvous operation no longer exists.'};
  if(operation.phase==='soft_capture'||operation.phase==='hard_dock') return {ok:true,replay:true,operation};
  if(operation.phase!=='stationkeeping') return {ok:false,why:'The craft must be in stationkeeping before soft capture.'};
  const attempt=Math.max(1,finiteRecordNumber(operation.payload.attempts)), req=requestId||`${operation.id}:soft-capture:${attempt}`;
  const prior=operation.receipts.find(receipt=>receipt.requestId===req); if(prior) return {ok:true,replay:true,operation,receipt:prior};
  const linked=linkOrbitOperationPair(operation,'soft-captured'); if(!linked.ok) return linked;
  operation.phase='soft_capture'; const receipt=appendOrbitOperationReceipt(operation,req,'soft_capture',{attempt});
  log('note',`${linked.actor.name} and ${linked.target.name}: soft capture confirmed; no transfer has occurred.`);
  if(typeof render==='function') render();
  return {ok:true,operation,actor:linked.actor,target:linked.target,receipt:receipt.receipt};
}
function hardDockOrbitOperation(operationId,requestId){
  const operation=orbitOperationById(operationId); if(!operation||operation.kind!=='dock') return {ok:false,why:'The rendezvous operation no longer exists.'};
  if(operation.phase==='hard_dock') return {ok:true,replay:true,operation};
  if(!['stationkeeping','soft_capture'].includes(operation.phase)) return {ok:false,why:'The craft are not in a capturable approach state.'};
  const attempt=Math.max(1,finiteRecordNumber(operation.payload.attempts)), req=requestId||`${operation.id}:hard-dock:${attempt}`;
  const prior=operation.receipts.find(receipt=>receipt.requestId===req); if(prior) return {ok:true,replay:true,operation,receipt:prior};
  const linked=linkOrbitOperationPair(operation,'docked'); if(!linked.ok) return linked;
  operation.phase='hard_dock'; const receipt=appendOrbitOperationReceipt(operation,req,'hard_dock',{attempt});
  log('ok',`${linked.actor.name} hard-docked with ${linked.target.name}; shared services: ${operation.services.join(', ')}.`);
  if(typeof render==='function') render();
  return {ok:true,operation,actor:linked.actor,target:linked.target,receipt:receipt.receipt};
}
function waveOffOrbitOperation(operationId,requestId){
  const operation=orbitOperationById(operationId); if(!operation||operation.kind!=='dock') return {ok:false,why:'The rendezvous operation no longer exists.'};
  if(operation.phase==='wave_off') return {ok:true,replay:true,operation};
  if(!['stationkeeping','soft_capture'].includes(operation.phase)) return {ok:false,why:'Only an active approach or soft capture can wave off.'};
  const attempt=Math.max(1,finiteRecordNumber(operation.payload.attempts)), req=requestId||`${operation.id}:wave-off:${attempt}`;
  const pair=orbitDockOperationAssets(operation); if(!pair) return {ok:false,why:'One of the rendezvous craft no longer exists.'};
  clearOrbitAssetOperationState(pair.actor,operation.dockOperation.id); clearOrbitAssetOperationState(pair.target,operation.dockOperation.id);
  operation.phase='wave_off'; operation.dockOperation=makeDockOperation(Object.assign({},operation.dockOperation,{status:'failed'}));
  const receipt=appendOrbitOperationReceipt(operation,req,'wave_off',{attempt});
  log('note',`${pair.actor.name}: approach to ${pair.target.name} waved off; both exact ports are free.`);
  if(typeof render==='function') render();
  return {ok:true,operation,actor:pair.actor,target:pair.target,receipt:receipt.receipt};
}
function retryOrbitOperation(operationId,requestId){
  const operation=orbitOperationById(operationId); if(!operation||operation.kind!=='dock') return {ok:false,why:'The rendezvous operation no longer exists.'};
  if(operation.phase==='stationkeeping') return {ok:true,replay:true,operation};
  if(!['wave_off','soft_capture'].includes(operation.phase)) return {ok:false,why:'Retry is available after a wave-off or soft capture.'};
  const pair=orbitDockOperationAssets(operation); if(!pair) return {ok:false,why:'One of the rendezvous craft no longer exists.'};
  if(ocLeft(pair.actor)<ORBIT_RENDEZVOUS_ATTEMPT_DV) return {ok:false,why:`${pair.actor.name} lacks the ${ORBIT_RENDEZVOUS_ATTEMPT_DV} m/s retry reserve.`};
  const nextAttempt=Math.max(1,finiteRecordNumber(operation.payload.attempts))+1, req=requestId||`${operation.id}:retry:${nextAttempt}`;
  const prior=operation.receipts.find(receipt=>receipt.requestId===req); if(prior) return {ok:true,replay:true,operation,receipt:prior};
  if(operation.phase==='soft_capture'){
    clearOrbitAssetOperationState(pair.actor,operation.dockOperation.id); clearOrbitAssetOperationState(pair.target,operation.dockOperation.id);
  }
  const retried=reserveExactOrbitPair(operation,req,'retry');
  if(!retried.ok) return retried;
  log('note',`${pair.actor.name}: retry established stationkeeping with ${pair.target.name} (−${ORBIT_RENDEZVOUS_ATTEMPT_DV} m/s).`);
  if(typeof render==='function') render();
  return retried;
}
function cancelOrbitOperation(operationId,requestId){
  const operation=orbitOperationById(operationId); if(!operation||operation.kind!=='dock') return {ok:false,why:'The rendezvous operation no longer exists.'};
  if(operation.phase==='cancelled') return {ok:true,replay:true,operation};
  if(operation.phase==='hard_dock') return {ok:false,why:'Hard-docked craft must undock rather than cancel.'};
  const req=requestId||`${operation.id}:cancel`, pair=orbitDockOperationAssets(operation);
  if(pair){ clearOrbitAssetOperationState(pair.actor,operation.dockOperation.id); clearOrbitAssetOperationState(pair.target,operation.dockOperation.id); }
  operation.phase='cancelled'; operation.dockOperation=makeDockOperation(Object.assign({},operation.dockOperation,{status:'released'}));
  const receipt=appendOrbitOperationReceipt(operation,req,'cancel',{});
  if(typeof render==='function') render();
  return {ok:true,operation,receipt:receipt.receipt};
}
function undockOrbitAssets(assetId,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Undocking orbital spacecraft')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'undock'); if(replay) return replay;
  const actor=orbitAssetById(assetId), target=actor&&orbitAssetById(actor.dockedTo), source=actor&&actor.dockOperation;
  if(!actor||actor.status!=='docked'||!target||target.status!=='docked'||!source||!target.dockOperation||target.dockOperation.id!==source.id) return {ok:false,why:'The spacecraft is not part of a reciprocal hard dock.'};
  const stableRequest=requestId||`undock:${source.id}`, prior=orbitOperationByRequest(stableRequest); if(prior) return {ok:true,replay:true,operation:prior};
  const appended=appendOrbitOperationRecord({requestId:stableRequest,kind:'undock',phase:'undocked',actor:{type:'orbit-asset',id:actor.id},target:{type:'orbit-asset',id:target.id},
    actorPortId:source.actorId===`orbit-asset:${actor.id}`?source.actorPortId:source.targetPortId,targetPortId:source.actorId===`orbit-asset:${actor.id}`?source.targetPortId:source.actorPortId,
    services:source.services,sourceOperationId:source.id,payload:{},receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  clearOrbitAssetOperationState(actor,source.id); clearOrbitAssetOperationState(target,source.id);
  appendOrbitOperationReceipt(appended.operation,stableRequest,'undock',{sourceOperationId:source.id});
  log('note',`${actor.name} undocked from ${target.name}; the exact shared ports are free.`);
  if(typeof render==='function') render();
  return {ok:true,operation:appended.operation,actor,target};
}
function orbitRelocationCost(asset,destination){
  /* OV-P4d: what the move really takes, the same as flying it there by hand */
  const F=ocFigures(ocPathOf(asset)), here=F?(F.apo+F.peri)/2:OC_BANDS.low, there=destination.band===asset.orbit.band?here:OC_BANDS[destination.band]||here;
  return round2(Math.max(10,ocMoveCost(here,there,Math.abs(finiteRecordNumber(destination.inclination)-asset.orbit.inclination))));
}
function relocateOrbitAsset(assetId,destination,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Relocating an orbital spacecraft')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'relocate'); if(replay) return replay;
  const asset=orbitAssetById(assetId); if(!asset) return {ok:false,why:'The orbital spacecraft no longer exists.'};
  if(asset.status!=='free') return {ok:false,why:'Undock or cancel the current approach before relocating.'}; if(ownTrip(asset)) return {ok:false,why:'It is away from the Earth.'};
  const requested=typeof destination==='string'?{band:destination,inclination:asset.orbit.inclination}:(destination||{});
  const targetOrbit={band:String(requested.band||asset.orbit.band),inclination:finiteRecordNumber(requested.inclination,asset.orbit.inclination)};
  if(!ORBIT_BAND_ORDER.includes(targetOrbit.band)||targetOrbit.inclination<0||targetOrbit.inclination>180) return {ok:false,why:'Choose a supported orbit band and inclination from 0° to 180°.'};
  if(targetOrbit.band===asset.orbit.band&&targetOrbit.inclination===asset.orbit.inclination) return {ok:false,why:'The spacecraft is already in that orbit.'};
  const cost=orbitRelocationCost(asset,targetOrbit); if(ocLeft(asset)<cost) return {ok:false,why:`Relocation needs ${fI(cost)} m/s; ${fI(ocLeft(asset))} m/s remains.`};
  const from=plainRecord(asset.orbit), appended=appendOrbitOperationRecord({requestId,kind:'relocate',phase:'relocated',actor:{type:'orbit-asset',id:asset.id},target:{type:'facility',id:`${asset.bodyId}:${targetOrbit.band}`},
    services:[],payload:{from,to:targetOrbit,rendezvousDv:cost},receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  ocSpend(asset,cost); asset.resources.rendezvousDv=round2(asset.resources.rendezvousDv); asset.orbit=targetOrbit; asset.path=null;
  appendOrbitOperationReceipt(appended.operation,appended.operation.requestId,'relocate',{from,to:targetOrbit,rendezvousDv:cost});
  log('note',`${asset.name}: relocated to ${targetOrbit.band} orbit at ${targetOrbit.inclination.toFixed(1)}° (−${cost} m/s).`);
  if(typeof render==='function') render();
  return {ok:true,operation:appended.operation,asset,cost};
}
function returnOrbitAsset(assetId,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Returning an orbital spacecraft')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'return'); if(replay) return replay;
  const asset=orbitAssetById(assetId); if(!asset) return {ok:false,why:'The orbital spacecraft no longer exists.'};
  if(asset.status!=='free') return {ok:false,why:'The spacecraft must be free before return.'}; if(ownTrip(asset)) return {ok:false,why:'It is away from the Earth. Change its plan on the world map.'};
  const hull=hullById(asset.hullId); if(!hull) return {ok:false,why:'The spacecraft no longer owns a physical hull.'};
  const disposition=(asset.kind==='capsule'||asset.resources&&asset.resources.back||(hull.cameBack!=null?hull.cameBack:hull.recoveryFitted))?'recovered':'expended';
  const appended=appendOrbitOperationRecord({requestId,kind:'return',phase:'returned',actor:{type:'orbit-asset',id:asset.id},target:{type:'facility',id:`${asset.bodyId}:recovery`},
    services:[],payload:{hullId:hull.id,crewId:asset.crewId,disposition,orbit:plainRecord(asset.orbit)},receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  state.orbitAssets=orbitAssetList().filter(item=>item!==asset); freeHome(asset); hull.status=disposition; addHullEvent(hull,disposition,'orbit-return',appended.operation.id);
  appendOrbitOperationReceipt(appended.operation,appended.operation.requestId,'return',{hullId:hull.id,crewId:asset.crewId,disposition});
  log(disposition==='recovered'?'ok':'note',`${asset.name}: return complete; hull ${hull.serial} ${disposition}${asset.crewId?' and crew available':''}.`);
  if(typeof render==='function') render();
  return {ok:true,operation:appended.operation,hull,disposition};
}
function hardDockServicePair(sourceAssetId,targetAssetId,service){
  const source=orbitAssetById(sourceAssetId), target=orbitAssetById(targetAssetId||(source&&source.dockedTo));
  if(!source||!target||source.status!=='docked'||target.status!=='docked'||source.dockedTo!==target.id||target.dockedTo!==source.id||
     !source.dockOperation||!target.dockOperation||source.dockOperation.id!==target.dockOperation.id) return {ok:false,why:'A reciprocal hard dock is required for transfer.'};
  if(!source.dockOperation.services.includes(service)) return {ok:false,why:`The shared docking interface does not carry ${service}.`};
  return {ok:true,source,target,dockOperation:source.dockOperation};
}
function transferOrbitServices(sourceAssetId,targetAssetId,transfer,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Transferring orbital services')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'transfer'); if(replay) return replay;
  transfer=transfer||{};
  const kinds=[transfer.crewId!=null?'crew':null,transfer.cargo?'cargo':null,transfer.fuel!=null?'fuel':null].filter(Boolean);
  if(kinds.length!==1) return {ok:false,why:'Transfer exactly one defined crew, cargo, or propellant item per request.'};
  const service=kinds[0], pair=hardDockServicePair(sourceAssetId,targetAssetId,service); if(!pair.ok) return pair;
  const payload={service,sourceOperationId:pair.dockOperation.id}, details={};
  if(service==='crew'){
    const crewId=String(transfer.crewId||pair.source.crewId||'');
    if(!crewId||pair.source.crewId!==crewId||pair.target.crewId) return {ok:false,why:'The named crew member must be aboard the source and the destination seat must be open.'};
    payload.crewId=crewId; details.crewId=crewId;
  }else if(service==='cargo'){
    const key=String(transfer.cargo.key||''), amount=round2(Math.max(0,finiteRecordNumber(transfer.cargo.amount)));
    if(!key||amount<=0||finiteRecordNumber(pair.source.cargo[key])<amount) return {ok:false,why:'The source does not hold that defined cargo quantity.'};
    payload.cargo={key,amount}; details.cargo=payload.cargo;
  }else{
    const amount=round2(Math.max(0,finiteRecordNumber(transfer.fuel)));
    if(pair.target.resources.tank!=null&&pair.target.resources.fuel+amount>pair.target.resources.tank+.01) return {ok:false,why:`${pair.target.name} has no room for that.`};
    if(amount<=0||pair.source.resources.fuel<amount) return {ok:false,why:'The source does not hold that propellant quantity.'};
    payload.fuel=amount; details.fuel=amount;
  }
  const appended=appendOrbitOperationRecord({requestId,kind:'transfer',phase:'transferred',actor:{type:'orbit-asset',id:pair.source.id},target:{type:'orbit-asset',id:pair.target.id},
    services:[service],sourceOperationId:pair.dockOperation.id,payload,receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  if(service==='crew'){ if(pair.source.resources.seats==null||!crewCross(pair.source,pair.target).ok){ pair.target.crewId=pair.source.crewId; pair.source.crewId=null; } }
  else if(service==='cargo'){
    const cargo=payload.cargo; pair.source.cargo[cargo.key]=round2(finiteRecordNumber(pair.source.cargo[cargo.key])-cargo.amount);
    pair.target.cargo[cargo.key]=round2(finiteRecordNumber(pair.target.cargo[cargo.key])+cargo.amount);
  }else{ pair.source.resources.fuel=round2(pair.source.resources.fuel-payload.fuel); pair.target.resources.fuel=round2(pair.target.resources.fuel+payload.fuel); }
  appendOrbitOperationReceipt(appended.operation,appended.operation.requestId,'transfer',details);
  log('ok',`${pair.source.name} → ${pair.target.name}: ${service} transfer complete.`);
  if(typeof render==='function') render();
  return {ok:true,operation:appended.operation,source:pair.source,target:pair.target,service};
}
function transferOrbitCrew(sourceAssetId,targetAssetId,crewId,requestId){ return transferOrbitServices(sourceAssetId,targetAssetId,{crewId},requestId); }
function transferOrbitCargo(sourceAssetId,targetAssetId,key,amount,requestId){ return transferOrbitServices(sourceAssetId,targetAssetId,{cargo:{key,amount}},requestId); }
function transferOrbitPropellant(sourceAssetId,targetAssetId,amount,requestId){ return transferOrbitServices(sourceAssetId,targetAssetId,{fuel:amount},requestId); }
function transferStationVisitorCrew(facId,visitorOperationId,direction,crewId,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Transferring station crew')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'transfer'); if(replay) return replay;
  const fs=facilityState(facId), def=facilityById(facId), ops=fs&&stationOps(fs), visitor=ops&&ops.dockedVisitors.find(item=>item&&item.operationId===visitorOperationId);
  if(!fs||!def||!visitor||!visitor.services.includes('crew')) return {ok:false,why:'A crew-capable docked station visitor is required.'};
  const toStation=direction==='to-station', id=String(crewId||(toStation?visitor.crewId:'')||'');
  if(!id||!staffRecord(id)||roleOf(id)!=='astro') return {ok:false,why:'Choose a hired astronaut for transfer.'};
  if(toStation){
    const cap=facilityModuleList(fs).reduce((sum,moduleId)=>sum+finiteRecordNumber(stationModuleDef(moduleId)?.stats?.crew),0);
    if(visitor.crewId!==id||ops.crewIds.includes(id)||ops.crewIds.length>=cap) return {ok:false,why:'The visitor must carry that astronaut and the station must have an open crew berth.'};
  }else if(visitor.crewId||!ops.crewIds.includes(id)) return {ok:false,why:'The visitor seat must be open and the astronaut must be assigned to this station.'};
  const appended=appendOrbitOperationRecord({requestId,kind:'transfer',phase:'transferred',
    actor:{type:toStation?'station-visitor':'facility',id:toStation?visitor.operationId:facId},target:{type:toStation?'facility':'station-visitor',id:toStation?facId:visitor.operationId},
    services:['crew'],sourceOperationId:visitor.operationId,payload:{direction,crewId:id},receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  if(toStation){ visitor.crewId=null; ops.crewIds.push(id); }
  else{ ops.crewIds=ops.crewIds.filter(item=>item!==id); visitor.crewId=id; visitor.arrivedAbs=absDay(); if(visitor.kept&&visitor.kept.resources){ visitor.kept.resources.spent=0; delete visitor.kept.resources.from; } /* OV-X6: another person's days begin */ }
  ops.crewManaged=true; ops.rotationDueAbs=absMonth()+crewTour(fs); ops.rotationNotifiedAbs=-1;
  appendOrbitOperationReceipt(appended.operation,appended.operation.requestId,'transfer',{direction,crewId:id,facilityId:facId,visitorOperationId});
  log('ok',`${def.icon} ${def.name}: ${personById(id)?.name||id} transferred ${toStation?'from the visitor to station duty':'from station duty into the docked visitor'}.`);
  if(typeof render==='function') render();
  return {ok:true,operation:appended.operation,visitor,crewId:id};
}
function refuelOrbitAssetFromDepot(assetId,amount,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Refueling an orbital spacecraft')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'refuel'); if(replay) return replay;
  const asset=orbitAssetById(assetId), tons=round2(Math.max(0,finiteRecordNumber(amount)));
  if(!asset) return {ok:false,why:'The orbital spacecraft no longer exists.'};
  if(asset.bodyId!=='earth'||asset.orbit.band!=='low') return {ok:false,why:'Depot transfers are currently available only in low Earth orbit.'};
  if(!(asset.resources.tank>0)&&!(asset.interfaces||[]).some(port=>port.services&&port.services.fuel)) return {ok:false,why:'The spacecraft has no propellant-transfer interface.'};
  if(asset.resources.tank!=null&&asset.resources.fuel+tons>asset.resources.tank+.01) return {ok:false,why:asset.resources.tank>0?`Its tank has room for ${Math.max(0,asset.resources.tank-asset.resources.fuel).toFixed(1)} t more.`:'It has no tank for propellant.'}; // OV-X1
  if(tons<=0||finiteRecordNumber(state.depot)<tons) return {ok:false,why:'The depot does not hold that propellant quantity.'};
  const appended=appendOrbitOperationRecord({requestId,kind:'refuel',phase:'refueled',actor:{type:'depot',id:'leo-propellant-depot'},target:{type:'orbit-asset',id:asset.id},
    services:['fuel'],payload:{tons},receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  state.depot=round2(state.depot-tons); asset.resources.fuel=round2(asset.resources.fuel+tons);
  appendOrbitOperationReceipt(appended.operation,appended.operation.requestId,'refuel',{tons,depotRemaining:state.depot,assetFuel:asset.resources.fuel});
  log('ok',`${asset.name}: received ${tons.toFixed(1)} t from the LEO depot; ${state.depot.toFixed(1)} t remains.`);
  if(typeof render==='function') render();
  return {ok:true,operation:appended.operation,asset,tons};
}
function recordOrbitAssetService(providerAssetId,targetAssetId,service,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Servicing an orbital spacecraft')) return {ok:false,why:'Ordinary actions are suspended.'};
  const replay=requestId&&orbitOperationRequestReplay(requestId,'service'); if(replay) return replay;
  if(!['power','data'].includes(service)) return {ok:false,why:'Use the defined crew, cargo, or propellant transfer action for material services.'};
  const pair=hardDockServicePair(providerAssetId,targetAssetId,service); if(!pair.ok) return pair;
  const appended=appendOrbitOperationRecord({requestId,kind:'service',phase:'serviced',actor:{type:'orbit-asset',id:pair.source.id},target:{type:'orbit-asset',id:pair.target.id},
    services:[service],sourceOperationId:pair.dockOperation.id,payload:{service},receipts:[],createdAbs:absDay(),updatedAbs:absDay()});
  if(!appended.ok||appended.replay) return appended;
  if(service==='power') pair.target.resources.power=Math.max(100,pair.target.resources.power);
  appendOrbitOperationReceipt(appended.operation,appended.operation.requestId,'service',{service});
  log('ok',`${pair.source.name} serviced ${pair.target.name}'s ${service} connection.`);
  if(typeof render==='function') render();
  return {ok:true,operation:appended.operation,source:pair.source,target:pair.target,service};
}
function serviceOrbitAsset(assetId,service,requestId){
  const asset=orbitAssetById(assetId); return recordOrbitAssetService(asset&&asset.dockedTo,assetId,service,requestId);
}
function stationCrewIds(fs){
  const ops=stationOps(fs);
  ops.crewIds=ops.crewIds.filter(id=>staffRecord(id)&&!isCrewDeployed(id));
  return ops.crewIds;
}
function stationCrewCount(fs){ return stationOps(fs).crewManaged?stationCrewIds(fs).length:0; }
function stationCrewAssigned(id){
  return Object.keys(state.facilities||{}).some(fid=>stationCrewIds(facilityState(fid)).includes(id));
}
function stationVisitorCrewAssigned(id){
  return !!id&&Object.values(state.facilities||{}).some(fs=>Array.isArray(fs&&fs.dockedVisitors)&&fs.dockedVisitors.some(v=>v&&v.crewId===id));
}
function stationCrewCandidates(){
  return (state.staff||[]).filter(s=>roleOf(s.id)==='astro' && !isCrewDeployed(s.id) && !stationCrewAssigned(s.id) && !stationVisitorCrewAssigned(s.id));
}
function stationRotationDue(fs){ return stationOps(fs).crewManaged && absMonth()>=stationOps(fs).rotationDueAbs; }
function rotateStationCrew(facId){
  if(!guardOrdinaryAction('Station crew rotation')) return false;
  const fs=facilityState(facId), def=facilityById(facId); if(!fs||!def) return;
  const ops=stationOps(fs), ids=stationCrewIds(fs), candidates=stationCrewCandidates();
  if(!ops.crewManaged||!ids.length||!candidates.length){
    ops.rotationDueAbs=absMonth()+crewTour(fs);
    log('note',`${def.icon} ${def.name}: rotation cycle logged; no replacement was available.`);
    render(); return;
  }
  const outgoing=ids[0], incoming=candidates.sort((a,b)=>effSkill(b.id)-effSkill(a.id))[0].id;
  ops.crewIds=[...ids.slice(1),incoming]; ops.rotationDueAbs=absMonth()+crewTour(fs); ops.rotationNotifiedAbs=-1;
  log('ok',`${def.icon} ${def.name}: crew rotation complete — ${personById(outgoing)?.name||outgoing} relieved, ${personById(incoming)?.name||incoming} aboard.`);
  render();
}
function assignStationCrew(facId, id){
  if(!guardOrdinaryAction('Station crew assignment')) return false;
  const fs=facilityState(facId), def=facilityById(facId), p=personById(id);
  if(!fs||!def||!p||roleOf(id)!=='astro'||!isHired(id)||isCrewDeployed(id)||stationCrewAssigned(id)||stationVisitorCrewAssigned(id)) return;
  if(fs.empty){ announceAction(`${def.name}: send a crew to repair it first.`); return; }
  const ops=stationOps(fs), cap=facilityModuleList(fs).reduce((n,mid)=>n+((stationModuleDef(mid)?.stats?.crew)||0),0);
  if(ops.crewIds.length>=cap) return;
  ops.crewManaged=true; ops.crewIds.push(id); ops.rotationDueAbs=absMonth()+crewTour(fs);
  log('note',`${def.icon} ${def.name}: ${p.name} assigned to station duty.`); render();
}
function removeStationCrew(facId, id){
  if(!guardOrdinaryAction('Station crew assignment')) return false;
  const fs=facilityState(facId), def=facilityById(facId); if(!fs||!def) return;
  const ops=stationOps(fs); ops.crewIds=ops.crewIds.filter(x=>x!==id);
  log('note',`${def.icon} ${def.name}: ${personById(id)?.name||id} rotated off station duty.`); render();
}
function resupplyContractCost(facId){
  const fs=facilityState(facId); return fs?round2(STATION_RESUPPLY_CONTRACT_SETUP*Math.max(1,facilityModuleList(fs).length)):0;
}
function stationContractActive(fs){ const c=stationOps(fs).resupplyContract; return !!(c&&absMonth()<c.untilAbs); }
function signResupplyContract(facId){
  if(!guardOrdinaryAction('Station resupply contracts')) return false;
  const fs=facilityState(facId), def=facilityById(facId), cost=resupplyContractCost(facId); if(!fs||!def||stationContractActive(fs)||state.money<cost) return;
  stationOps(fs).resupplyContract={untilAbs:absMonth()+STATION_RESUPPLY_CONTRACT_TERM, premium:STATION_RESUPPLY_CONTRACT_PREMIUM};
  state.money-=cost; bookCash(-cost,'supply',`${def.name} supply contract`,facId);
  log('ok',`${def.icon} ${def.name}: signed a ${STATION_RESUPPLY_CONTRACT_TERM}-month resupply contract (−${fM(cost)} setup). It will reorder at ${AUTO_RESUPPLY_THRESHOLD} months.`);
  render();
}
function cancelResupplyContract(facId){
  if(!guardOrdinaryAction('Station resupply contracts')) return false;
  const fs=facilityState(facId), def=facilityById(facId); if(!fs||!def) return;
  stationOps(fs).resupplyContract=null; log('note',`${def.icon} ${def.name}: resupply contract cancelled.`); render();
}
function facilityPortCap(fs, def){
  // E1.8 D fix: slice C excluded node_hub (the orbital berth-sphere) from surface benches, which
  // left surface bases hard-capped at STATION_PORT_BASE forever — no growth module was reachable.
  // Ports are an orbital-assembly metaphor (finite berths on a stack); a ground base just spreads
  // out, so surface facilities get no cap instead of inventing a parallel "surface port" module.
  if(def && def.body!=='earth') return Infinity;
  if(state.research.megastructure_construction) return Infinity; /* Phase 3: Megastructure Construction */
  const nodes=modCount(facilityModuleList(fs),'node_hub');
  return STATION_PORT_BASE + nodes*(((stationModuleDef('node_hub').ports)||3)+(state.research.large_space_stations?2:0)); /* Phase 3: Large Space Stations */
}
function facilityPower(fs){ const F=stationFacts(fs), gen=Math.round(F.gen*10)/10, draw=Math.round(F.draw*10)/10; return {gen, draw, net:Math.round((gen-draw)*10)/10}; }
function facilityGreenhouses(fs){ return modCount(facilityModuleList(fs),'greenhouse'); }
// Crew balance: Habitats supply crew capacity; labs/depot/greenhouse demand crew to run.
// Under-crewed stations degrade output (soft) rather than shutting modules off.
function facilityCrew(fs){
  let cap=0, req=0;
  facilityModuleList(fs).forEach(id=>{ const d=stationModuleDef(id); if(!d) return;
    cap+=d.stats.crew||0; req+=d.stats.crewReq||0; });
  const ops=stationOps(fs), actual=fs.empty?0:ops.crewManaged?stationCrewCount(fs):cap;
  return {cap:actual, req, factor: req<=0?1:Math.min(1, Math.max(0.4, actual/req))}; // legacy facilities use module capacity until crew management is enabled
}
// Module synergies: thoughtful composition earns aggregate multipliers.
//  - Lab + Habitat: crewed research runs hotter (+science)
//  - Greenhouse + Habitat: closed-loop life support (+income efficiency, already cuts resupply)
//  - Power surplus: a well-powered station (net ≥ +8kW) runs a small efficiency bonus
//  - Depot + Power Truss: pumping propellant needs power headroom (+fuel)
function facilitySynergies(fs){
  const list=facilityModuleList(fs);
  const has=id=>modHas(list,id), n=id=>modCount(list,id);
  const pw=facilityPower(fs);
  const syn=[];
  if(has('lab_mod')&&has('can_std')) syn.push({key:'crewed_research', label:'Crewed research', sci:0.20});
  if(has('greenhouse')&&has('can_std')) syn.push({key:'closed_loop', label:'Closed-loop life support', income:0.15});
  if(pw.net>=8) syn.push({key:'power_surplus', label:'Power surplus', income:0.10, sci:0.10});
  if(has('depot_mod')&&n('power_truss')>=1) syn.push({key:'active_depot', label:'Active depot pumping', fuel:0.25});
  return syn;
}
function facilitySynergyMult(fs){
  const m={income:1, fuel:1, rep:1, sci:1};
  facilitySynergies(fs).forEach(s=>{ for(const k in m) if(s[k]) m[k]+=s[k]; });
  return m;
}
// per-body production multiplier: preserves the old LEO/lunar/Mars scaling (perModule.income 0.5/1.0/1.8)
function facilityBodyMult(def){ return Math.max(1, (def.perModule&&def.perModule.income||0.5)/0.5); }
function stationModuleCost(def, fs, modDef){
  // escalates with station size, scaled by how expensive this body is to build at
  const n=facilityModuleList(fs).length;
  return round2(modDef.cost*facilityBodyMult(def)*(1+0.25*(n-1)));
}
// E1.8 C: surface/orbital module compatibility — shared by all three module-acquire gates
// (canAddStationModule / canContractStationModule / canFlyModuleDelivery) so they can't drift.
// Surface modules only mount on a Moon/Mars base; the orbital berth-sphere Node has no place on a
// surface base. Guards save-edits and stale delivery offers, not just the (already-filtered) palette.
function moduleFacilityCompatible(def, md){
  const onSurface = def && def.body!=='earth';
  if(md.surface && !onSurface) return {ok:false, why:'Surface module — only builds on a Moon/Mars base'};
  if(md.orbit && onSurface) return {ok:false, why:'Built for orbit — some of it does nothing on the ground'};
  if(!md.surface && onSurface && md.id==='node_hub') return {ok:false, why:'Orbital structure — no place on a surface base'};
  return {ok:true};
}
/* Phase 4b: a module the crew can't run is not for sale — add a habitat (or crew) first */
function moduleCrewCheck(fs, md){
  if(!fs||!md) return {ok:true};
  const c=facilityCrew(fs), d=md.stats||{}, need=c.req+(d.crewReq||0), cap=c.cap+(d.crew||0);
  if(need>cap) return {ok:false, why:`Needs crew for ${need} (capacity ${cap}) — add a habitat first`, need, cap};
  return {ok:true, need, cap};
}
function canAddStationModule(facId, modId){
  const def=facilityById(facId), fs=facilityState(facId), md=stationModuleDef(modId);
  if(!def||!fs||!md) return {ok:false, why:'—'};
  { const compat=moduleFacilityCompatible(def, md); if(!compat.ok) return compat; } // E1.8 C
  if(md.reqResearch && !state.research[md.reqResearch]) return {ok:false, why:'Needs '+((RESEARCH.find(r=>r.id===md.reqResearch)||{}).name||md.reqResearch)};
  if(facilityModuleList(fs).length>=facilityPortCap(fs,def) && !modIs(modId,'node_hub')) return {ok:false, why:'All ports occupied — dock a Node for growth room'};
  { const cr=moduleCrewCheck(fs,md); if(!cr.ok) return cr; } /* Phase 4b */
  const cost=stationModuleCost(def, fs, md);
  if(state.money<cost) return {ok:false, why:'Needs '+fM(cost)};
  return {ok:true, cost};
}
// Docks a module onto a built facility RIGHT NOW — shared by the instant "dock"/"contract" purchases
// and by a successful "fly it yourself" delivery mission (#73 Slice 1, finalizeLaunch). Caller has
// already charged (or, for a flown delivery, is about to charge) money; this only handles the
// module-list/supply/logging side, so the three callers can't drift out of sync with each other.
function dockModuleNow(facId, modId, note){
  const def=facilityById(facId), fs=facilityState(facId), md=stationModuleDef(modId);
  // A "fly it yourself" delivery can outlive its destination: a long cruise can resolve after the target
  // was abandoned by the starvation branch (built=false) or, on a malformed save, never existed at all.
  // The old code went straight to facilityModuleList(fs) and threw on a missing fs — inside finalizeLaunch,
  // which has no try/catch, so the throw also skipped autoAdvanceMission() and the rest of resolution.
  // Docking into an abandoned base is equally wrong: it silently restores capacity the abandon just took,
  // and foundFacility() overwrites the whole record on re-establish, so the module vanishes later anyway.
  // Refuse and say so plainly. The cost is deliberately NOT refunded — the flight flew and the cargo is lost.
  if(!def || !md || !fs || !fs.built){
    log('bad',`${def?def.name:'Target facility'}: ${md?md.name:'module'} delivery lost — the destination is no longer in service. The launch cost is not recovered.`);
    return false;
  }
  facilityModuleList(fs).push(modId); fs.modules=fs.moduleList.length;
  fs.supply=supplyMax(facId); fs.starvedMonths=0; // fresh provisions ride along with any delivery
  const pw=facilityPower(fs);
  recordEvent('site','ok',`${md.name} added to ${def.name}.`,[aboutSite(facId)]);
  log('ok',`${def.name}: ${md.name} docked${note?` (${note})`:''}. ${fs.moduleList.length} modules · power ${pw.net>=0?'+':''}${pw.net} kW.`);
  if(pw.net<0) log('note',`${def.name} is power-starved — production is running at 60%. Dock a Solar Power Truss.`);
  return true;
}
function addStationModule(facId, modId){
  if(!guardOrdinaryAction('Facility module construction')) return false;
  const chk=canAddStationModule(facId, modId); if(!chk.ok) return;
  const def=facilityById(facId), md=stationModuleDef(modId);
  // #119: this used to call advance(md.buildMo||4), which fast-forwarded the ENTIRE game clock --
  // every other build, contract and crew system jumped forward too, just to buy one module. It now
  // queues into the same assembly bays vehicles use, so a module build competes for bay capacity
  // and time passes only when the player chooses to advance it.
  const mo=md.buildMo||4;
  state.money-=chk.cost; bookCash(-chk.cost,'sitebuild',md.name,facId);
  buildQueueList().push(makeOrderRecord({ id:'ord'+(state.orderSeq=(state.orderSeq||0)+1),
    kind:'station-module', name:`${md.name} → ${def.name}`, facilityId:facId, moduleId:modId,
    units:1, monthsTotal:mo, monthsLeft:mo, cost:chk.cost, status:'queued', started:false }));
  log('ok',`Manufacturing — queued ${md.name} for ${def.name} (${fmtTimeLeft(mo)}, ${fM(chk.cost)}). It builds in the assembly bays alongside your vehicles.`);
  render();
}

/* ---------- #73 Slice 1 (2026-07-11): module delivery is a real launch, player's choice ----------
   Docking the FIRST module of a given type on a facility is now a genuine "launch modules, dock"
   choice: fly it yourself (design/launch a real delivery mission — base module cost, no premium, but
   you pay for the vehicle+launch) or contract it (pay a premium, instant, no flight — the old
   one-click behavior). Repeats of an already-proven type on that facility skip this fork entirely and
   keep using addStationModule() unchanged, above — see stationModuleCard()'s `first` gate. */
const MODULE_CONTRACT_PREMIUM=0.35; // pay 35% over base to skip a real delivery flight
function contractedModuleCost(def, fs, md){ return round2(stationModuleCost(def, fs, md)*(1+MODULE_CONTRACT_PREMIUM)); }
function canContractStationModule(facId, modId){
  const def=facilityById(facId), fs=facilityState(facId), md=stationModuleDef(modId);
  if(!def||!fs||!md) return {ok:false, why:'—'};
  { const compat=moduleFacilityCompatible(def, md); if(!compat.ok) return compat; } // E1.8 C
  if(md.reqResearch && !state.research[md.reqResearch]) return {ok:false, why:'Needs '+((RESEARCH.find(r=>r.id===md.reqResearch)||{}).name||md.reqResearch)};
  if(facilityModuleList(fs).length>=facilityPortCap(fs,def) && !modIs(modId,'node_hub')) return {ok:false, why:'All ports occupied — dock a Node for growth room'};
  const cost=contractedModuleCost(def, fs, md);
  if(state.money<cost) return {ok:false, why:'Needs '+fM(cost)};
  return {ok:true, cost};
}
function contractStationModule(facId, modId){
  if(!guardOrdinaryAction('Facility module contracts')) return false;
  const chk=canContractStationModule(facId, modId); if(!chk.ok) return;
  const md=stationModuleDef(modId);
  state.money-=chk.cost; bookCash(-chk.cost,'sitebuild',md.name,facId);
  advance(md.buildMo||4); if(state.over){ render(); return; }
  dockModuleNow(facId, modId, `${fM(chk.cost)} contracted delivery, ${md.buildMo} mo`);
  render();
}
// Raw materials + size-escalation only — no body/distance multiplier. The multiplier represents the
// cost of getting the module THERE; flying it yourself pays for that trip via a real launch instead (a
// real Δv/cruise-time cost, not a dollar one), so charging the multiplier again here would double-count
// delivery. stationModuleCost (with the multiplier) is unchanged for repeat-of-type instant dockings,
// and is still what contractedModuleCost is built from — the multiplier there correctly represents
// "someone else makes that same trip for you," which IS worth paying extra for.
function flyModuleCost(def, fs, md){ const n=facilityModuleList(fs).length; return round2(md.cost*(1+0.25*(n-1))); }
// Structural-only check for "fly it yourself" — no money changes hands until the delivery actually
// lands (finalizeLaunch), so this doesn't gate on current affordability the way the instant paths do.
function canFlyModuleDelivery(facId, modId){
  const def=facilityById(facId), fs=facilityState(facId), md=stationModuleDef(modId);
  if(!def||!fs||!md) return {ok:false, why:'—'};
  { const compat=moduleFacilityCompatible(def, md); if(!compat.ok) return compat; } // E1.8 C
  if(md.reqResearch && !state.research[md.reqResearch]) return {ok:false, why:'Needs '+((RESEARCH.find(r=>r.id===md.reqResearch)||{}).name||md.reqResearch)};
  if(facilityModuleList(fs).length>=facilityPortCap(fs,def) && !modIs(modId,'node_hub')) return {ok:false, why:'All ports occupied — dock a Node for growth room'};
  if(def.body==='earth'&&!facilityOpenVisitingBerth(facId,'availability-check')) return {ok:false,why:`${def.name} has no open visiting berth`};
  { const cr=moduleCrewCheck(fs,md); if(!cr.ok) return cr; } /* Phase 4b */
  return {ok:true, cost:flyModuleCost(def, fs, md)};
}
function pendingModuleDelivery(facId, modId){
  return (state.contractOffers||[]).find(o=>o.deliverModule && o.deliverModule.facId===facId && o.deliverModule.modId===modId);
}
function stationVisitPurpose(kind){
  return ({crew_rotation:'Crew rotation',resupply:'Provisions transfer',module_delivery:'Permanent module delivery'})[kind]||'Station visit';
}
function stationVisitServices(kind){
  return kind==='crew_rotation'?['crew','cargo','power','data']:(kind==='module_delivery'?['cargo','power','data','permanent']:['cargo','power','data']);
}
function attachStationVisitPlan(m,facId,kind,transfer,remainDocked){
  const reservation=reserveStationVisit(facId,m.id,stationVisitPurpose(kind));
  if(!reservation.ok) return reservation;
  const disposition=remainDocked?'remain':'return';
  m.stationVisit={facilityId:facId,berthId:reservation.berth.id,operationId:reservation.reservation.operationId,kind,
    actorKind:kind==='crew_rotation'?'capsule':'pod',disposition:DOCKING_VISIT_DISPOSITIONS.includes(disposition)?disposition:'return',transfer:plainRecord(transfer||{})};
  return {ok:true,mission:m,reservation:reservation.reservation,berth:reservation.berth};
}
function pendingStationVisit(facId,kind){
  return (state.contractOffers||[]).find(o=>o.stationVisit&&o.stationVisit.facilityId===facId&&o.stationVisit.kind===kind)||null;
}
function canFlyStationVisit(facId,kind){
  const def=facilityById(facId), fs=facilityState(facId);
  if(!def||!fs||!fs.built||def.body!=='earth') return {ok:false,why:'Station visits require an operating orbital station.'};
  if(!['crew_rotation','resupply'].includes(kind)) return {ok:false,why:'Unsupported station visit.'};
  const existing=pendingStationVisit(facId,kind);
  if(existing) return {ok:true,existing};
  if(!facilityOpenVisitingBerth(facId,'availability-check')) return {ok:false,why:`${def.name} has no open visiting berth.`};
  if(kind==='crew_rotation'){
    if(fs.empty) return {ok:false,why:'Send a crew to repair it first.'};
    if(!state.research.crew_capsule) return {ok:false,why:'Crew Capsule research is required.'};
    if(!stationOps(fs).crewManaged||!stationCrewIds(fs).length) return {ok:false,why:'Assign station crew before scheduling a rotation.'};
    if(!stationCrewCandidates().length) return {ok:false,why:'No replacement astronaut is available.'};
  }
  if(kind==='resupply'){
    if(facilitySupply(facId)>=supplyMax(facId)) return {ok:false,why:'The station is fully provisioned.'};
    /* Phase 4b: a flown delivery needs no provisions purchase — the station's tenants pay for it (the offer's payout) */
  }
  return {ok:true};
}
/* Phase 4b: flying your own provisions pays. The flight carries what you would otherwise buy (no package charge)
   and the station's tenants pay the package's value as the mission payout — so a full load on a cheap cargo
   rocket beats buying, and a half-empty one on an expensive rocket doesn't. */
function stationResupplyPayout(packageCost){ return round2(Math.max(0,packageCost||0)); }
/* what the tenants pay for a delivery of `months` of provisions, at today's package price */
function stationDeliveryValue(facId, months){ return round2(resupplyCostFull(facId)*Math.max(0,months||0)/FAC_SUPPLY_MONTHS); }
function flyStationVisit(facId,kind,remainDocked){
  if(!guardOrdinaryAction('Station visit planning')) return false;
  const chk=canFlyStationVisit(facId,kind);
  if(!chk.ok){ announceAction(chk.why); return false; }
  if(chk.existing){
    const visit=chk.existing.stationVisit;
    if(!stationDockReservation(facId,visit.operationId)){
      const rebound=reserveStationVisit(facId,chk.existing.id,stationVisitPurpose(kind),visit.berthId);
      if(!rebound.ok){ announceAction(rebound.why); return false; }
      visit.berthId=rebound.berth.id; visit.operationId=rebound.reservation.operationId;
    }
    selectMission(chk.existing.id); return chk.existing;
  }
  const def=facilityById(facId), fs=facilityState(facId);
  state.stationVisitSeq=(state.stationVisitSeq||0)+1;
  const id=`sv_${state.stationVisitSeq}`, rotation=kind==='crew_rotation';
  const missing=Math.max(0,supplyMax(facId)-facilitySupply(facId));
  const transfer=rotation?{kind,crewSlots:1}:{kind,monthsShipped:missing,cost:resupplyCost(facId)};
  /* Phase 4b: a cargo pod carries a full load and tops the station up when it docks; the tenants pay for what it
     delivers at docking (settled in the transfer, so the offer's own payout stays 0 — estPayout is for display) */
  const offer={id,proc:true,crew:rotation?1:0,days:rotation?3:1,reqDv:9400,payload:rotation?0:round2(supplyMax(facId)*0.08),minRep:0,payout:0,estPayout:rotation?0:stationResupplyPayout(transfer.cost),rep:0,
    reqResearch:rotation?'crew_capsule':undefined,name:`${stationVisitPurpose(kind)} — ${def.name}`,
    blurb:rotation
      ? `Fly a crew capsule to ${def.name}, hard-dock at a reserved visiting berth, exchange one named astronaut, then ${remainDocked?'remain attached':'undock and return with the relieved crewmember'}.`
      : `Fly a cargo pod to ${def.name}, hard-dock and unload provisions, then ${remainDocked?'remain attached':'undock and return'}. No provisions to buy: the pod carries a full load, tops the station up on docking, and the tenants pay for what it delivers (about ${fM(stationResupplyPayout(transfer.cost))} at today's stock).`};
  const attached=attachStationVisitPlan(offer,facId,kind,transfer,remainDocked);
  if(!attached.ok){ announceAction(attached.why); return false; }
  (state.contractOffers=state.contractOffers||[]).push(offer);
  selectMission(id);
  return offer;
}
function cancelStationVisitMission(missionId){
  const offer=(state.contractOffers||[]).find(o=>o.id===missionId&&o.stationVisit);
  if(!offer) return false;
  releaseStationVisitReservation(offer.stationVisit.facilityId,offer.stationVisit.operationId);
  state.contractOffers=state.contractOffers.filter(o=>o.id!==missionId);
  if(state.activeMission===missionId) autoAdvanceMission();
  log('note',`${offer.name}: visit cancelled; its reserved berth is open again.`); render(); return true;
}
function canFlyOrbitAssetDeployment(kind){
  if(!['capsule','pod','target'].includes(kind)) return {ok:false,why:'Only a capsule, cargo pod, or docking target can be deployed.'};
  if(kind==='capsule'&&!state.research.crew_capsule) return {ok:false,why:'Crew Capsule research is required to build an orbital capsule.'};
  return {ok:true};
}
function flyOrbitAssetDeployment(kind){
  if(!guardOrdinaryAction('Orbital asset deployment planning')) return false;
  const chk=canFlyOrbitAssetDeployment(kind); if(!chk.ok){ announceAction(chk.why); return false; }
  state.orbitMissionSeq=(state.orbitMissionSeq||0)+1;
  const id=`oa_${state.orbitMissionSeq}`, label=orbitAssetKindLabel(kind), payload=kind==='capsule'?1.5:(kind==='pod'?0.8:0.3);
  const offer={id,proc:true,crew:0,days:1,reqDv:9400,payload,minRep:0,payout:0,rep:0,name:`Deploy ${label}`,
    orbitDeployment:{kind,bodyId:'earth',orbit:{band:'low',inclination:28.5}},
    blurb:`Launch an uncrewed ${label.toLowerCase()} into low Earth orbit and leave it there as a persistent, separately targetable spacecraft. Its fitted forward interface and exact hull identity survive between turns.`};
  (state.contractOffers=state.contractOffers||[]).push(offer); selectMission(id); return offer;
}
function pendingVehicleDocking(targetAssetId){
  return (state.contractOffers||[]).find(offer=>offer&&offer.vehicleDocking&&offer.vehicleDocking.targetAssetId===targetAssetId)||null;
}
function canFlyVehicleDocking(targetAssetId,actorKind){
  actorKind=actorKind||'capsule'; const target=orbitAssetById(targetAssetId), existing=pendingVehicleDocking(targetAssetId);
  if(!target) return {ok:false,why:'The target spacecraft no longer exists.'}; if(target.bent) return {ok:false,why:`The docking port of ${target.name} is bent.`};
  if(existing){
    const visit=existing.vehicleDocking, reservation=target.reservation;
    if(!reservation||reservation.operationId!==visit.operationId){
      const rebound=reserveOrbitAssetDocking(targetAssetId,existing.id,visit.actorKind,visit.services,visit.targetPortId);
      if(!rebound.ok) return rebound;
      visit.targetPortId=rebound.port.id; visit.operationId=rebound.reservation.operationId;
    }
    return {ok:true,existing,target};
  }
  if(!['capsule','pod','tug'].includes(actorKind)) return {ok:false,why:'Unsupported approaching spacecraft.'};
  if(actorKind==='capsule'&&!state.research.crew_capsule) return {ok:false,why:'Crew Capsule research is required for the approaching capsule.'};
  if(target.status!=='free') return {ok:false,why:`${target.name} is ${target.status.replace('-', ' ')} and cannot accept another approach.`};
  const fit=orbitAssetCompatibleInterface(target,'availability-check',actorKind,['cargo','power','data']);
  return fit.ok?{ok:true,target}:{ok:false,why:fit.why};
}
function flyVehicleDocking(targetAssetId,actorKind){
  if(!guardOrdinaryAction('Vehicle docking planning')) return false;
  actorKind=actorKind||'capsule'; const chk=canFlyVehicleDocking(targetAssetId,actorKind);
  if(!chk.ok){ announceAction(chk.why); return false; }
  if(chk.existing){ selectMission(chk.existing.id); return chk.existing; }
  state.orbitMissionSeq=(state.orbitMissionSeq||0)+1;
  const id=`od_${state.orbitMissionSeq}`, services=['cargo','power','data'];
  const reservation=reserveOrbitAssetDocking(targetAssetId,id,actorKind,services);
  if(!reservation.ok){ announceAction(reservation.why); return false; }
  const label=orbitAssetKindLabel(actorKind), target=reservation.asset;
  const offer={id,proc:true,crew:0,days:1,reqDv:9400,payload:actorKind==='capsule'?1.5:.8,minRep:0,payout:0,rep:0,
    name:`Rendezvous ${label} — ${target.name}`,
    vehicleDocking:{targetAssetId,targetPortId:reservation.port.id,operationId:reservation.reservation.operationId,actorKind,services},
    blurb:`Launch a separately built ${label.toLowerCase()}, rendezvous with ${target.name}, and establish a persistent hard-dock link at its reserved ${reservation.port.id}. Both physical hulls remain in orbit.`};
  (state.contractOffers=state.contractOffers||[]).push(offer); selectMission(id); return offer;
}
function cancelOrbitMission(missionId){
  const offer=(state.contractOffers||[]).find(item=>item&&item.id===missionId&&(item.orbitDeployment||item.vehicleDocking));
  if(!offer) return false;
  if(offer.vehicleDocking) releaseOrbitAssetReservation(offer.vehicleDocking.targetAssetId,offer.vehicleDocking.operationId);
  state.contractOffers=state.contractOffers.filter(item=>item!==offer);
  if(state.activeMission===missionId) autoAdvanceMission();
  log('note',`${offer.name}: mission cancelled${offer.vehicleDocking?'; the target interface is free again':''}.`); render(); return true;
}
/* ---------- #73 Slice 2 (2026-07-11): Moon/Mars delivery is a real profile-based cargo cruise ----------
   User chose the mechanically-consistent option over a cheap simple-mission reskin: Moon/Mars delivery
   flies leg-by-leg exactly like every authored Moon/Mars mission (Ascent→TLI/TMI→Orbit Insertion), via
   a genuinely new, reusable mechanic — m.cargo, an uncrewed payload mass carried through every leg of a
   profile mission (see lvPayload()/simulateMission()'s stackMass()). One-way: no Trans-Earth/Earth
   return leg, since nothing/no one needs to come home. Ends at ORBIT INSERTION, not a surface landing —
   this game has no landing/descent simulation anywhere yet (even the abstracted Mars resupply system
   stops at "shipment arrives"), so inventing one just for this would be its own separate mechanic;
   "docking" at a surface base's orbit is the same abstraction boundary the existing logistics system
   already draws. Lunar days (8, matching luna_orbit) stay under DEFER_CRUISE_DAYS(60) — resolves
   synchronously, same turn, like LEO. Mars days (210, reusing LOGI_TRANSIT_DAYS.mars's existing one-way
   figure) crosses that threshold — proceedLaunch's EXISTING missionDays>=DEFER_CRUISE_DAYS branch
   automatically defers it into state.activeFlights with full cruise telemetry / abort-in-cruise /
   mishap-pool eligibility, with ZERO new deferred-flight code: it's a normal ctx-bearing flight record,
   resolved on arrival via the same pumpFlightArrivals()→beginResolve()→finalizeLaunch() chain any other
   deferred mission uses — m.deliverModule's dock-on-success hook (Slice 1) fires identically either way.
   Deliberately NOT window-gated (unlike the authored Mars missions) — payout is 0 either way, so synodic
   timing has no economic stake here; a documented simplification, not an oversight. */
// Generates a real, flyable delivery mission (reuses the E1.3 procedural-contract machinery: proc:true,
// lives in state.contractOffers, resolved via missionById/finalizeLaunch's m.proc consumption) and takes
// the player straight to the bench with it active. Re-selecting an already-pending delivery (rather than
// creating a duplicate) if they navigate away and click again.
function flyModuleDelivery(facId, modId){
  const existing=pendingModuleDelivery(facId, modId);
  if(existing){
    if(facilityById(facId)?.body==='earth'){
      if(!existing.stationVisit){
        const rebound=attachStationVisitPlan(existing,facId,'module_delivery',{kind:'module_delivery',modId,moduleCost:existing.moduleCost},false);
        if(!rebound.ok){ announceAction(rebound.why); return false; }
      }else if(!stationDockReservation(facId,existing.stationVisit.operationId)){
        const rebound=reserveStationVisit(facId,existing.id,stationVisitPurpose('module_delivery'),existing.stationVisit.berthId);
        if(!rebound.ok){ announceAction(rebound.why); return false; }
        existing.stationVisit.berthId=rebound.berth.id; existing.stationVisit.operationId=rebound.reservation.operationId;
      }
    }
    selectMission(existing.id); return existing;
  }
  const chk=canFlyModuleDelivery(facId, modId); if(!chk.ok) return;
  const def=facilityById(facId), md=stationModuleDef(modId);
  state.mdSeq=(state.mdSeq||0)+1;
  const id='md_'+state.mdSeq;
  const cargoTxt=`${md.name.toLowerCase()} (${md.stats.mass.toFixed(1)} t)`, payTxt=`Pays only the module's base cost (${fM(chk.cost)}) on success — no contracted-delivery premium, but you're footing the launch.`;
  const base={ id, proc:true, deliverModule:{facId, modId}, moduleCost:chk.cost, crew:0, minRep:0, payout:0, rep:0,
    name:`Deliver ${md.name} — ${def.name}` };
  let offer;
  if(def.body==='moon'){
    offer=Object.assign(base, { days:8, modules:['lv','transfer'], cargo:md.stats.mass,
      profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Lunar Injection', dv:3120, by:'transfer'},{name:'Lunar Orbit Insertion', dv:900, by:'transfer'}],
      blurb:`A real cargo cruise: loft the ${cargoTxt} to lunar orbit and dock it at ${def.name} on arrival — one-way, no return burn needed. ${payTxt}` });
  }else if(def.body==='mars'){
    offer=Object.assign(base, { days:210, modules:['lv','transfer'], cargo:md.stats.mass,
      profile:[{name:'Ascent to LEO', dv:9400, by:'lv'},{name:'Trans-Mars Injection', dv:3600, by:'transfer'},{name:'Mars Orbit Insertion', dv:1400, by:'transfer'}],
      blurb:`A real cargo cruise: loft the ${cargoTxt} toward Mars and dock it at ${def.name} on arrival — a ~210-day one-way cruise (the flight departs and resolves on arrival; you'll see it in the cruise telemetry panel). ${payTxt}` });
  }else{ // earth/LEO — Slice 1's simple synchronous mission, unchanged
    offer=Object.assign(base, { days:0, reqDv:9400, payload:md.stats.mass,
      blurb:`A real delivery flight: loft the ${cargoTxt} to ${def.name} and dock it on arrival. ${payTxt}` });
  }
  if(def.body==='earth'){
    const attached=attachStationVisitPlan(offer,facId,'module_delivery',{kind:'module_delivery',modId,moduleCost:chk.cost},false);
    if(!attached.ok){ announceAction(attached.why); return false; }
  }
  (state.contractOffers=state.contractOffers||[]).push(offer);
  selectMission(id);
  return offer;
}

/* ---------- Phase 4 (comprehensive evaluation 2026-11-19): surface-base progression ----------
   Measured problem: a base was a generic income/science/fuel producer with nothing only a base can do — the bot that built
   one went bankrupt first (1967/1974/1981), and adding modules never changed what the base WAS. Tiers are derived from
   what is built (no new stored state beyond the announced tier), each one a capability the program can feel:
     1 Outpost         — founded.
     2 Research Base   — a habitat, a science module (lab or rover garage) and room for 4 crew: science ×1.25.
     3 Industrial Base — + an ISRU plant and a surface reactor, power in surplus: makes its own propellant and spares,
                         resupply ×0.75, and missions to this world build 10% cheaper on top of the per-module discount.
     4 Self-Sufficient — + a greenhouse and room for 8 crew: food grown locally, resupply ×0.5, and it can no longer be
                         abandoned for want of supplies (it only runs lean).
     5 Logistics Hub   — 8+ modules: the next world's base is founded 30% cheaper staged from here.
   The orbital station has its own ladder — STATION_TIERS below. */
const BASE_TIERS=[
  {n:1, name:'Outpost',          need:'Founded.'},
  {n:2, name:'Research Base',    need:'A habitat, a lab or rover garage, and room for 4 crew.', gain:'Science ×1.25.'},
  {n:3, name:'Industrial Base',  need:'An ISRU plant and a surface reactor, with power in surplus.', gain:'Resupply ×0.75 · missions here build 10% cheaper.'},
  {n:4, name:'Self-Sufficient',  need:'A greenhouse and room for 8 crew.', gain:'Resupply ×0.5 · can no longer be abandoned for want of supplies.'},
  {n:5, name:'Logistics Hub',    need:'Eight or more modules.', gain:'The next world\'s base is founded 30% cheaper.'},
];
function isSurfaceBase(def){ return !!(def&&def.body&&def.body!=='earth'); }
function baseTierFor(def, fs){
  if(!isSurfaceBase(def)||!fs) return 0;
  const list=facilityModuleList(fs), has=id=>modHas(list,id), crew=facilityCrew(fs), pw=facilityPower(fs);
  let t=1;
  if((has('hab_dome')||has('can_std')) && (has('lab_mod')||has('rover_garage')) && crew.cap>=4) t=2; else return t;
  if(has('isru_plant') && has('reactor_pad') && pw.net>=0) t=3; else return t;
  if(has('greenhouse') && crew.cap>=8) t=4; else return t;
  if(list.length>=8) t=5;
  return t;
}
function baseTier(id){ const def=facilityById(id), fs=facilityState(id); return siteOpen(id)?baseTierFor(def,fs):0; } /* OV-C7.3: a closed base offers nothing */
function baseTierResupplyMult(t){ return t>=4?0.5:t>=3?0.75:1; }
/* ---------- Eval follow-up #6 (2026-12-22): station tiers ----------
   A station's modules each earned less than they cost to run and never changed what the station WAS. Like a base, its tier is
   DERIVED from what is docked (fs.tierSeen / fs.tierBest only record announcements), so every assembly flight works toward
   a capability the rest of the program feels. Each rung lists its own checks so the panel can say exactly what is missing.
   Crew is judged by berths (module capacity), not who is aboard: a rotation gap must not cost the station its tier. */
const STATION_YARD_DISCOUNT=0.10, STATION_TIER_NODE='node_hub';
const stationHas=(list,id)=>modHas(list,id);
const STATION_TIERS=[
  {n:1, name:'Outpost', need:[]},
  {n:2, name:'Orbital Laboratory', gain:'Science ×1.25.', need:[
    {label:'a Research Laboratory', ok:x=>stationHas(x.list,'lab_mod')},
    {label:'crew berths for its labs', ok:x=>x.berths>=x.crewReq},
    {label:'power in surplus', ok:x=>x.power>=0}]},
  {n:3, name:'Orbital Depot', gain:'Propellant is stored free of holding cost · resupply ×0.75.', need:[
    {label:'a Propellant Depot Module', ok:x=>stationHas(x.list,'depot_mod')},
    {label:'a Solar Power Truss', ok:x=>stationHas(x.list,'power_truss')}]},
  {n:4, name:'Orbital Shipyard', gain:`Deep-space vehicles build ${Math.round(STATION_YARD_DISCOUNT*100)}% cheaper · orbital assembly adds no build time and half the docking risk.`, need:[
    {label:'a Docking Node', ok:x=>stationHas(x.list,STATION_TIER_NODE)},
    {label:'berths for 6 crew', ok:x=>x.berths>=6},
    {label:'eight modules', ok:x=>x.list.length>=8},
    {label:'Orbital Assembly & Docking research', ok:()=>!!state.research.orbital_assembly}]},
];
function isOrbitalStation(def){ return !!(def&&def.body==='earth'); }
function stationTierFacts(fs){ const list=facilityModuleList(fs); let berths=0, crewReq=0; list.forEach(id=>{ const s=(stationModuleDef(id)||{}).stats||{}; berths+=s.crew||0; crewReq+=s.crewReq||0; }); return {list, berths, crewReq, power:facilityPower(fs).net}; }
function stationTierFor(def,fs){ if(!isOrbitalStation(def)||!fs) return 0; const x=stationTierFacts(fs); let t=1;
  for(const T of STATION_TIERS.slice(1)){ if(!T.need.every(q=>q.ok(x))) break; t=T.n; } return t; }
/* what the rest of the program can use right now: a mothballed or starved station offers nothing */
function stationServiceTier(){ const id='leo_station'; return facilityBuilt(id)&&!facilityMothballed(id)&&!facilityStarved(id)&&!facilityState(id).empty?stationTierFor(facilityById(id),facilityState(id)):0; }
function shipyardDiscount(m){ return m&&m.profile&&!m.tanker&&(m.modules||[]).includes('transfer')&&stationServiceTier()>=4?STATION_YARD_DISCOUNT:0; }
/* one authority for either ladder */
function outpostTiers(def){ return isSurfaceBase(def)?BASE_TIERS:STATION_TIERS; }
function outpostTierFor(def,fs){ return isSurfaceBase(def)?baseTierFor(def,fs):stationTierFor(def,fs); }
function hubDiscountFor(id){ const def=facilityById(id); if(!isSurfaceBase(def)) return 0; return FACILITY_DEFS.some(f=>f.id!==id&&isSurfaceBase(f)&&baseTier(f.id)>=5)?0.3:0; }
/* Station customers (2026-11-26): the LEO station's cash side. Measured with the bot (seeds 2/5/8 → 2010): a lunar
   base nets ≈ +$0.6B over a game, while an LEO station nets ≈ −$1.7B because its modules earn $0.3–0.5M/mo against
   $0.45M/mo of running cost and nothing turned its science into money. As at a Research Base on the Moon, partner
   agencies and labs now buy seats and rack space at a staffed laboratory station; the offers (data.js station_crew /
   station_cargo) pay more per lab. A mothballed or starved station has no customers. */
const STATION_CUSTOMER_LAB_CAP=4, STATION_CUSTOMER_PER_LAB=0.15;
function stationCustomerLabs(){
  const id='leo_station'; if(!facilityBuilt(id)||facilityMothballed(id)||facilityStarved(id)) return 0;
  const list=facilityModuleList(facilityState(id)); if(facilityState(id).empty||!modHas(list,'can_std')) return 0;
  return Math.min(STATION_CUSTOMER_LAB_CAP, modCount(list,'lab_mod'));
}
function baseCustomerTierMult(fid){ return 1+0.1*Math.max(0,baseTier(fid)-2); }
function stationCustomerMult(){ const n=stationCustomerLabs(); return n?1+STATION_CUSTOMER_PER_LAB*(n-1):0; }
function facilityFoundCost(id){ const def=facilityById(id); return def?round2(def.foundCost*(1-hubDiscountFor(id))):0; }
function checkBaseTiers(){
  for(const fid in (state.facilities||{})){
    if(!facilityBuilt(fid)) continue; const def=facilityById(fid), fs=facilityState(fid);
    const t=outpostTierFor(def,fs), seen=fs.tierSeen||1;
    if(t>seen){ fs.tierSeen=t; const T=outpostTiers(def)[t-1], first=t>(fs.tierBest||1); /* rep is for reaching a tier, not for regaining it */
      if(first){ fs.tierBest=t; state.rep+=5*t; }
      log('ok',`${def.icon} ${def.name} is now ${/^[AEIOU]/.test(T.name)?'an':'a'} ${T.name} — ${T.gain}${first?` +${5*t} rep.`:''}`);
      if(typeof pushFrontPage==='function') pushFrontPage('milestone',def.icon,`${def.name} becomes ${/^[AEIOU]/.test(T.name)?'an':'a'} ${T.name}`,T.gain); }
    else if(t<seen) fs.tierSeen=t; /* a lost module can drop it back; the next promotion is announced again */
  }
}
function facilityProduction(def, fs){
  const list=facilityModuleList(fs), mult=facilityBodyMult(def), core=stationModuleDef(list[0]);
  const pw=facilityPower(fs), starve=pw.net<0?0.6:1; // power-starved stations run at 60%
  const crew=facilityCrew(fs), syn=facilitySynergyMult(fs);
  const sum={income:0,fuel:0,rep:0,sci:0};
  list.forEach((id,i)=>{ if(i===0) return; const p=modNow(fs,i); for(const k in sum) sum[k]+=p[k]; });
  if(core&&core.design){ const p=modNow(fs,0), s=stationModuleDef('can_std').prod; for(const k in sum) sum[k]+=p[k]-(s[k]||0); } // OV-B6: def.base is the work of the ready-made core; your own counts for what it does beyond that
  const work=stationFacts(fs,def.body).work; // OV-B5: heat, dark, steadiness and how fit the crew is
  const tierSci=outpostTierFor(def,fs)>=2?1.25:1; /* Phase 4: a Research Base; eval #6: an Orbital Laboratory */
  const add=(k)=> Math.max(0,(def.base[k]||0) + sum[k]*mult)*starve*crew.factor*work*(syn[k]||1)*(k==='sci'?tierSci:1);
  return {income:round2(add('income')), fuel:round2(add('fuel')), rep:round2(add('rep')), sci:round2(add('sci')),
    modules:list.length, powerNet:pw.net, crew, synergies:facilitySynergies(fs)};
}
// home-field bonus for missions to a body that hosts one of your bases
function facilityBonus(body){
  const def=FACILITY_DEFS.find(f=>f.body===body);
  if(!def || !siteOpen(def.id)&&!siteRemembered(def.id)) return {buildDiscount:0, relBump:0};
  const mod=Math.max(1, facilityState(def.id).modules||1);
  return {buildDiscount:Math.min(0.25, 0.05*mod)+(baseTier(def.id)>=3?0.10:0), relBump:Math.min(0.03, 0.008*mod)}; /* Phase 4: an Industrial Base builds the hardware it needs on-site */
}
function expandCost(id){ const def=facilityById(id), fs=facilityState(id); const mod=(fs&&fs.modules)||1; return round2(def.foundCost*0.45*mod); }
function expandMonths(def){ return Math.max(2, Math.round(def.foundMonths*0.4)); }
function totalFacilityIncome(){ let s=0; for(const id in (state.facilities||{})){ if(facilityBuilt(id)&&!facilityMothballed(id)) s+=facilityProduction(facilityById(id), facilityState(id)).income*facilitySupplyFactor(id)*crisisFacilityMult(); } return s; }
/* ---------- CE4(b): standing resupply obligations — a base is a commitment, not a trophy ----------
   A crewed outpost is not a one-time win: it consumes consumables every month and must be
   resupplied or it decays. Each built facility carries a supply meter (months of provisions);
   `advance()` burns one month per calendar month. While stocked it produces normally; once it
   runs dry it runs on emergency reserves (output cut to FAC_STARVE_PROD), bleeds reputation and
   public support every month, and after FAC_STARVE_ABANDON_MONTHS of neglect the crew evacuate a
   module — and a single-module outpost is abandoned outright. Resupply is a contracted launch
   whose cost scales with size AND distance (a Mars run costs far more than a LEO top-up), so the
   bigger and farther your empire, the heavier the standing logistics burden. Derived from a new
   per-facility `supply` field defaulting to full for legacy saves, so nothing already built is
   retroactively starved; a fresh company has no facilities, so the early game is untouched. */
const FAC_SUPPLY_MONTHS=8;            // a fully-provisioned facility holds 8 months of consumables
const FAC_RESUPPLY_PER_MODULE=0.95;  // $M to fully provision one module from empty (before distance)
const FAC_STARVE_PROD=0.4;           // production multiplier while a facility is starved (out of supply)
const FAC_STARVE_REP=2;              // reputation lost each month a crewed facility goes unsupplied
const FAC_STARVE_SUPPORT=1.5;        // public support lost per starved month
const FAC_STARVE_ABANDON_MONTHS=6;   // consecutive starved months before crew evacuate a module
const BODY_RESUPPLY_MULT={earth:1.0, moon:2.2, mars:4.2, callisto:9.5, titan:12.0}; // launch-logistics multiplier by destination
/* ---------- C8: per-body environmental hazard ----------
   A hostile environment is a COST OF PRESENCE, not a random failure — the player can plan against it
   (budget more maintenance, more resupply) rather than being ambushed. Two effects, both feeding hooks
   that already existed:
     - condition decay (tickStationOperations) scales by (1 + hazard*HAZARD_DECAY_MULT): a base in a
       radiation bath or a cryogenic atmosphere wears out faster.
     - resupply cost (resupplyCostFull) scales by (1 + hazard*HAZARD_RESUPPLY_MULT): keeping it alive
       costs more per module per month.
   Earth/Moon/Mars are deliberately 0 — this mechanic ships numerically inert for every facility that
   existed before it, which is what makes it safe to add to live economy paths. Unlisted bodies also
   read 0 via the `||0` fallback, so a future body is inert until explicitly given a hazard number. */
const BODY_HAZARD={earth:0, moon:0, mars:0, callisto:0.55, titan:0.40};
const HAZARD_DECAY_MULT=0.8;    // at hazard 0.55 (Callisto) condition decays ~1.44× as fast
const HAZARD_RESUPPLY_MULT=0.5; // at hazard 0.55 resupply costs ~1.28× more per module
function bodyHazard(body){ return BODY_HAZARD[body]||0; }
function facilityHazard(id){ const def=facilityById(id); return def?bodyHazard(def.body):0; }
function hazardDecayMult(body){ return 1 + bodyHazard(body)*HAZARD_DECAY_MULT; }
function hazardResupplyMult(body){ return 1 + bodyHazard(body)*HAZARD_RESUPPLY_MULT; }
function bodyResupplyMult(body){ return BODY_RESUPPLY_MULT[body]||1; }
// Slice 2.1: resupply cruise time by destination body. Earth/Moon top up instantly (< DEFER_CRUISE_DAYS);
// Mars ships across a Hohmann-class transit and arrives ~210 d later as a live logistics flight. No existing
// one-way Earth→Mars constant to reuse (mars_flyby.days:420 is a round trip), so 210 d is a fresh figure.
const LOGI_TRANSIT_DAYS={earth:0, moon:4, mars:210, callisto:1000, titan:1400}; // C8: an outer-system resupply is a multi-year commitment — the base must be provisioned for the wait, which is the real difficulty of holding one
function logiTransitDays(body){ return LOGI_TRANSIT_DAYS[body]||0; }
function facilitySupply(id){ const fs=facilityState(id); if(!fs) return 0; return fs.supply!=null?fs.supply:FAC_SUPPLY_MONTHS; } // legacy facilities default to fully provisioned
function facilitySupplyDrain(id){ return (1+leaseEats(id))*((facilityState(id)||{}).ration?RATION_EATS:1); } // one month of provisions consumed per calendar month, and what a hub's guests eat (OV-B7)
function facilityStarved(id){ return facilityBuilt(id) && facilitySupply(id)<=0; }
function facilitySupplyFactor(id){ return facilityStarved(id)?FAC_STARVE_PROD:(facilityState(id)||{}).ration?RATION_WORK:1; } // starved bases run at reduced output
function facilitySupplyMonths(id){ return Math.round(facilitySupply(id)/facilitySupplyDrain(id)); } // months of runway remaining
// Slice 2.2: resupply cost now floats with the live propellant market and cryo boil-off.
const LOGI_FUEL_FRAC=0.45;           // fraction of a resupply's cost that is propellant (rest: food/spares/crew consumables)
// Shared cryogenic boil-off rates — used by BOTH the mission simulator (computeMissionOutcome) and the resupply cost model.
const BOILOFF_RATE_BASE=0.015;       // per month, uncontrolled LH₂ (CH₄ at half); the flat resupply cost implicitly assumes this rate
const BOILOFF_RATE_CONTROLLED=0.004; // per month, with cryo_boiloff_control research (~4× cut)
const BOILOFF_CAP=0.30;              // max fractional propellant loss over a cruise
function boiloffMargin(months, controlled){ // extra-propellant factor needed to still arrive full after boil-off
  const rate=controlled?BOILOFF_RATE_CONTROLLED:BOILOFF_RATE_BASE;
  const frac=Math.min(BOILOFF_CAP, rate*months); // linear accrual + cap, identical to the sim's loss model
  return 1/(1-frac);
}
const FUEL_BUY_BASE=round2(FUEL_BASE*(1+FUEL_SPREAD)); // baseline buy price the flat resupply cost implicitly assumed
function resupplyCostFull(id,as){ const def=facilityById(id), fs=as||facilityState(id); if(!def||!fs) return 0; const mod=Math.max(1,fs.modules||1); const fission=state.research.surface_fission_power?0.75:1; /* a base that makes its own power ships fewer consumables */ const tierMult=isSurfaceBase(def)?baseTierResupplyMult(baseTierFor(def,fs)):(stationTierFor(def,fs)>=3?0.75:1); /* Phase 4: industrial / self-sufficient bases ship less */ const grn=Math.max(0.5, 1-stationFacts(fs,def.body).cut); /* greenhouses grow food on-site */ const feedMod=Math.max(1, mod-facilityGreenhouses(fs)); /* a greenhouse feeds itself */
  const base=FAC_RESUPPLY_PER_MODULE*feedMod*bodyResupplyMult(def.body)*hazardResupplyMult(def.body)*fission*grn*tierMult; // pre-2.2 flat cost; C8: hostile environments cost more to sustain (inert at hazard 0, i.e. every pre-C8 body)
  // 2.2: fold in the live fuel market (marketRatio) and cryo boil-off margin (boiloffRatio) on the propellant fraction only.
  const marketRatio=fuelBuyPrice()/FUEL_BUY_BASE;                         // 1.0 at baseline fuel price → neutral
  const months=logiTransitDays(def.body)/30;                             // cruise duration; ~0 for LEO/Moon → neutral
  const controlled=!!state.research.cryo_boiloff_control;
  const boiloffRatio=boiloffMargin(months, controlled)/boiloffMargin(months, false); // 1.0 without cryo (base assumes uncontrolled); <1 with cryo → discount
  return round2(base*(1-LOGI_FUEL_FRAC + LOGI_FUEL_FRAC*marketRatio*boiloffRatio));
}
function resupplyCost(id,fast){ const load=shipLoad(id,fast); return round2(resupplyCostFull(id)*(load/FAC_SUPPLY_MONTHS)*(feedsNow(id,load)?FEED_PRICE:1)*(fast?LINE_FAST_PRICE:1)); } // pay for what you actually ship up
// Slice 2.1: a resupply shipment already in cruise toward this facility. OV-C7.3: a far base has several, see shipsTo()
function resupplyInTransit(id){ return (state.activeFlights||[]).find(f=>f&&f.kind==='logistics'&&f.facId===id)||null; }
// 2.3: every resupply shipment still genuinely in cruise (not yet at its arrival) — the reqLogi gate + mishap target pool
function logiFlightsInTransit(){ return (state.activeFlights||[]).filter(f=>f&&f.kind==='logistics'&&f.deferred&&absDay()<(f.arriveAbs||0)); }
function canResupply(id,fast){
  if(!facilityBuilt(id)) return {ok:false,why:'No facility.'};
  if(facilityMothballed(id)&&!facilityState(id).restart) return {ok:false,why:'Mothballed — reactivate it first.'};
  if(!lineFar(id)&&resupplyInTransit(id)) return {ok:false,why:'Resupply en route.'}; // near Earth, one shipment at a time
  if(lineFar(id)?shipLoad(id,fast)<LINE_LEAST:facilitySupply(id)>=supplyMax(id)) return {ok:false,why:lineFar(id)?'The stores will still be full when it lands.':'Fully provisioned.'};
  if(state.money<resupplyCost(id,fast)) return {ok:false,why:'Not enough capital.'};
  return {ok:true};
}
function resupplyFacility(id, source){
  if(!guardOrdinaryAction('Facility resupply')) return false;
  const fast=source==='fast'&&lineFar(id), chk=canResupply(id,fast); if(!chk.ok) return;
  const def=facilityById(id), fs=facilityState(id);
  const premium=source==='contract' ? (stationOps(fs).resupplyContract?.premium||STATION_RESUPPLY_CONTRACT_PREMIUM) : 0;
  const cost=round2(resupplyCost(id,fast)*(1+premium));
  if(state.money<cost) return;
  const missing=shipLoad(id,fast), from=feedsNow(id,missing); // months actually shipped (matches the cost basis), and the outpost that sends them, if not Earth
  const transit=shipDays(id,fast);
  if(from) facilityState(from).tank=round2(facilityState(from).tank-feedTons(id,missing));
  state.money-=cost; bookCash(-cost,'supply',`${def.name} resupply`,id); // 2.1: pay on order, regardless of whether the run is instant or a live cruise
  if(transit<DEFER_CRUISE_DAYS){ // Earth/Moon: resolves instantly, byte-identical to pre-2.1 behavior
    fs.supply=supplyMax(id); fs.starvedMonths=0;
    log('ok',`${def.icon} ${def.name} resupplied — ${fs.supply} months of provisions aboard (−${fM(cost)}).`);
    render();
    return;
  }
  // Mars: the shipment becomes a live logistics flight, applied on arrival by pumpFlightArrivals()
  state.activeFlights=state.activeFlights||[];
  const launchAbs=absDay();
  state.activeFlights.push({ id:'flt'+(++_flightSeq), kind:'logistics', deferred:true, facId:id,
    monthsShipped:missing, launchAbs, arriveAbs:launchAbs+transit,
    name:`Resupply — ${def.name}`, crew:0 });
  log('note',`${def.icon} ${def.name}: resupply shipment launched${source==='contract'?' under contract':''} — arrival in ~${Math.round(transit/30)} mo (${transit} d), ${missing.toFixed(1)} mo of provisions aboard${from?`, from ${facilityById(from).name}`:''} (−${fM(cost)}).`);
  render();
}
function tickStationOperations(){
  for(const fid in (state.facilities||{})){
    if(!facilityBuilt(fid)||facilityMothballed(fid)) continue; /* Phase 7: safed systems don't wear or rotate crew */
    const fs=facilityState(fid), def=facilityById(fid), ops=stationOps(fs), modules=facilityModuleList(fs).length;
    gearTick(fid); // OV-B5: named parts wear, and the crew mends them
    refitTick(fid); stayTick(fid); // OV-B6: work on what is there, and how the crew bears up
    if(ops.crewManaged && stationRotationDue(fs) && ops.rotationNotifiedAbs!==absMonth()){
      const names=stationCrewIds(fs).map(id=>personById(id)?.name||id).join(', ')||'station crew';
      log('note',`${def.icon} ${def.name}: crew rotation due for ${names}.`);
      ops.rotationNotifiedAbs=absMonth();
    }
    const c=ops.resupplyContract;
    if(c && absMonth()>=c.untilAbs){ ops.resupplyContract=null; log('note',`${def.icon} ${def.name}: resupply contract expired.`); }
    const contractCost=round2(resupplyCost(fid)*(1+(ops.resupplyContract?.premium||STATION_RESUPPLY_CONTRACT_PREMIUM)));
    if(stationContractActive(fs) && !fs.autoResupply && (!canResupply(fid).ok || state.money>=contractCost)) lineMonth(fid,'contract');
  }
}
// Slice 2.4: per-facility auto-reorder. When fs.autoResupply is ON, the monthly tick auto-fires
// resupplyFacility() the moment supply falls to/below this many months — identical cost/gate/lifecycle
// to a manual order (respects canResupply, so it never double-orders while a shipment is in transit and
// never fires if the base can't afford it). Easy to retune: 6 (of FAC_SUPPLY_MONTHS=8) leaves a ~2-month
// reaction buffer on instant LEO/Moon bodies and fires as early as the shortfall-shipped model usefully
// can for Mars (a single in-flight shipment carries only the shortfall, so Mars stays marginal by design).
const AUTO_RESUPPLY_THRESHOLD=6;
function toggleAutoResupply(id){ if(!guardOrdinaryAction('Facility resupply controls')) return false; const fs=facilityState(id); if(!fs) return; fs.autoResupply=!fs.autoResupply; const def=facilityById(id); log('info',`${def.icon} ${def.name}: auto-resupply ${fs.autoResupply?'enabled':'disabled'}.`); render(); }
/* ---------- Decision-loop Phase 4b: the supply manifest (2026-11-18) ----------
   A 12–36 month plan for one facility, built from what is already scheduled: provisions on hand and the
   monthly drain, shipments in transit, cargo-pod visits being built or waiting in the hangar, auto-reorder or
   a resupply contract, crew rotations due, and station modules under construction. It projects the stock
   month by month, finds the first shortfall, counts the launches the window needs (supply / crew /
   construction) next to the revenue flights already queued, and offers the recoveries that would cover it.
   Read-only: it plans, the existing actions do. */
const MANIFEST_MONTHS_DEFAULT=24;
function facilityOpex(id){ const fs=facilityState(id); if(!facilityBuilt(id)||!fs||fs.mothballed) return 0; return round2(tourCost(id)+EMPIRE_FAC_OPEX_BASE+EMPIRE_FAC_OPEX_MODULE*(Math.max(1,fs.modules||1)-1)); }
function supplyManifest(facId, months){
  months=Math.max(12,Math.min(36,months||MANIFEST_MONTHS_DEFAULT));
  const def=facilityById(facId), fs=facilityState(facId); if(!def||!fs||!facilityBuilt(facId)) return null;
  const now=absDay(), DPM=DAYS_PER_MONTH, drain=facilitySupplyDrain(facId), ops=stationOps(fs);
  const events=[]; /* {abs, kind:'supply'|'crew'|'construction'|'revenue', label, months?} */
  for(const f of (state.activeFlights||[])) if(f&&f.kind==='logistics'&&f.facId===facId&&f.arriveAbs>now) events.push({abs:f.arriveAbs, kind:'supply', label:`Shipment arrives (${(f.monthsShipped||0).toFixed(1)} mo)`, months:f.monthsShipped||0});
  const visit=pendingStationVisit(facId,'resupply');
  if(visit){ const q=buildQueueList().find(o=>o.missionId===visit.id), h=hangarList().find(o=>o.missionId===visit.id);
    const eta=h?now+DPM:q?Math.round(orderReadyDay(q)+DPM):null; const mo=(visit.stationVisit.transfer||{}).monthsShipped||0;
    events.push({abs:eta, kind:'supply', pod:!!eta, label:eta?`Cargo pod tops up — ${h?'in the hangar':'building'}`:`Cargo pod planned — not yet built`, months:eta?mo:0, unbuilt:!eta}); }
  for(const o of buildQueueList()) if(o.kind==='station-module'&&o.facilityId===facId){ const md=stationModuleDef(o.moduleId);
    events.push({abs:orderReadyDay(o), kind:'construction', label:`${md?md.name:o.moduleId} docks`}); }
  if(ops.crewManaged){ let t=now+Math.max(0,((ops.rotationDueAbs!=null?ops.rotationDueAbs:absMonth())-absMonth()))*DPM;
    while(t<now+months*DPM){ events.push({abs:t, kind:'crew', label:'Crew rotation due'}); t+=crewTour(fs)*DPM; } }
  const revenue=[...buildQueueList(),...hangarList()].filter(o=>o.missionId&&!(missionById(o.missionId)||{}).stationVisit&&o.kind!=='station-module').length;
  /* month-by-month stock; auto-reorder or an active contract tops up at the threshold (instant near Earth) */
  const auto=!!fs.autoResupply||stationContractActive(fs), instant=logiTransitDays(def.body)<DEFER_CRUISE_DAYS;
  for(const q of lineAhead(facId,months)) events.push({abs:now+q.at, kind:'supply', label:`Next ship lands (${q.load.toFixed(1)} mo)`, months:q.load, ahead:true}); /* OV-C7.3 */
  let stock=facilitySupply(facId), shortfall=null, low=null, reorders=0; const curve=[];
  for(let m=1;m<=months;m++){
    const t0=now+(m-1)*DPM, t1=now+m*DPM;
    for(const e of events) if(e.kind==='supply'&&e.abs!=null&&e.abs>t0&&e.abs<=t1) stock=e.pod?supplyMax(facId):Math.min(supplyMax(facId),stock+(e.months||0));
    stock=Math.max(0,stock-drain);
    if(auto&&instant&&stock<=supplyOrderAt(facId)){ stock=supplyMax(facId); reorders++; }
    curve.push(round2(stock));
    if(low==null&&stock<=2) low=t1;
    if(shortfall==null&&stock<=0) shortfall=t1;
  }
  if(shortfall!=null&&!instant){ const g=lineGap(facId); if(g!=null&&Math.abs(g-shortfall)<45) shortfall=g; } /* one date for one thing */
  /* launches the window needs: a cargo pod carries a full load (FAC_SUPPLY_MONTHS) at best */
  const supplyNeed=auto?0:Math.max(0,Math.ceil((months*drain-facilitySupply(facId))/supplyMax(facId))-events.filter(e=>e.kind==='supply'&&!e.unbuilt).length);
  const launches={supply:supplyNeed, crew:events.filter(e=>e.kind==='crew').length, construction:events.filter(e=>e.kind==='construction').length, revenue};
  const recoveries=[];
  if(shortfall!=null||low!=null){
    const buy=canResupply(facId);
    if(instant||shipLoad(facId)>=LINE_LEAST) recoveries.push({id:'buy', label:`Buy provisions now — ${fM(resupplyCost(facId))}`, detail:instant?'arrives at once':`ships now, arrives in ~${Math.round(logiTransitDays(def.body)/30)} mo`, action:`resupplyFacility('${facId}')`, ok:buy.ok, why:buy.ok?'':buy.why});
    if(!instant&&shipLoad(facId,true)>=LINE_LEAST){ const fast=canResupply(facId,true); recoveries.push({id:'fast', label:`Send a fast ship — ${fM(resupplyCost(facId,true))}`, detail:`arrives in ~${Math.round(shipDays(facId,true)/30)} mo`, action:`resupplyFacility('${facId}','fast')`, ok:fast.ok, why:fast.ok?'':fast.why}); }
    if(!fs.ration) recoveries.push({id:'ration', label:'Short rations', detail:'the stores last two thirds longer, and a quarter less work gets done', action:`setRation('${facId}',true)`, ok:true, why:''});
    if(def.body==='earth'&&!visit){ const fv=canFlyStationVisit(facId,'resupply'); recoveries.push({id:'fly', label:'Fly a cargo pod', detail:`tops the station up on docking; the tenants pay for what it delivers — build it before the shortfall`, action:`flyStationVisit('${facId}','resupply',false)`, ok:fv.ok, why:fv.ok?'':fv.why}); }
    if(!fs.autoResupply) recoveries.push({id:'auto', label:'Turn on auto-reorder', detail:instant?`buys provisions whenever stock falls to ${AUTO_RESUPPLY_THRESHOLD} mo`:'sends ships in time, several at once', action:`toggleAutoResupply('${facId}')`, ok:true, why:''});
  }
  events.sort((a,b)=>(a.abs==null?1e12:a.abs)-(b.abs==null?1e12:b.abs));
  return {facId, months, stockNow:round2(facilitySupply(facId)), drain, curve, shortfall, low, auto, reorders, events, launches, recoveries,
    income:facilityProduction(def,fs).income, opex:facilityOpex(facId)};
}
/* Phase 7 (comprehensive evaluation 2026-11-19): mothballing — the recovery tool a cash-strapped program lacked.
   Measured: a company that lost its cash with a station and base built had no way to cut their carrying cost short of
   letting them starve module by module (3/3 "broke in 1960" seeds went bankrupt). A mothballed facility produces nothing
   and costs nothing — no opex, no provisions consumed, no wear — and reactivating it costs 10% of its founding price. */
const MOTHBALL_REACTIVATE_FRAC=0.10;
function facilityMothballed(id){ const fs=facilityState(id); return !!(fs&&fs.mothballed); }
function reactivateCost(id){ const at=(facilityState(id)||{}).closed; return round2(facilityFoundCost(id)*Math.min(RESTART_MOST,MOTHBALL_REACTIVATE_FRAC+RESTART_AGE*Math.floor(at?(absDay()-at)/365:0))); } /* OV-C7.3: 1% more for every year it stood empty */
function mothballFacility(id){
  if(!guardOrdinaryAction('Mothballing a facility')) return false;
  const fs=facilityState(id), def=facilityById(id); if(!fs||!facilityBuilt(id)||fs.mothballed) return false;
  fs.mothballed=true; fs.lineWas=!!fs.autoResupply; fs.autoResupply=false; fs.starvedMonths=0; fs.closed=absDay(); fs.crewIds=[]; fs.crewManaged=false; crewStints(fs); /* OV-C7.3: your own people come home */ if(def.body==='earth'){ fs.high=STATION_PARK; fs.sank=0; } /* OV-P4d-4: the last thing they do is push it up */
  recordEvent('site','note',`${def.name} mothballed.`,[aboutSite(id)]);
  log('note',`${def.icon} ${def.name} mothballed — systems safed, crew stood down. No output and no carrying cost until you reactivate it (${fM(reactivateCost(id))}).`);
  render(); return true;
}
function reactivateFacility(id){
  if(!guardOrdinaryAction('Reactivating a facility')) return false;
  const fs=facilityState(id), def=facilityById(id), cost=reactivateCost(id), days=restartDays(id); if(!fs||!fs.mothballed||fs.restart) return false;
  if(state.money<cost){ log('note',`Reactivating ${def.name} needs ${fM(cost)}.`); render(); return false; }
  state.money-=cost; bookCash(-cost,'sitebuild',`${def.name} reactivated`,id); fs.restart=absDay()+days;
  if(lineFar(id)) fs.lineWas=true; recordEvent('site','ok',`${def.name} reactivated.`,[aboutSite(id)]);
  log('ok',`${def.icon} ${def.name}: a crew is on its way to open it again (−${fM(cost)}). It opens ${dayToDate(fs.restart)}, with ${facilitySupplyMonths(id)} months of supplies in the stores${lineFar(id)?', and ships follow':''}.`);
  render(); return true;
}
function canFound(id){
  const def=facilityById(id); if(!def) return {ok:false,why:'Unknown facility.'};
  if(facilityBuilt(id)) return {ok:false,why:'Already established.'};
  if(def.reqMission && !state.completed[def.reqMission]) return {ok:false,why:`Requires a completed ${MISSIONS.find(m=>m.id===def.reqMission).name}.`};
  if(state.money<foundTotal(id)) return {ok:false,why:'Not enough capital.'};
  return {ok:true};
}
function foundFacility(id){ // OV-B6: with the first module picked in pickCore(), or the ready-made one
  if(!guardOrdinaryAction('Founding a facility')) return false;
  const chk=canFound(id); if(!chk.ok) return;
  const def=facilityById(id), core=coreFor(id);
  { const cost=coreCost(id); state.money-=cost; bookCash(-cost,'sitebuild',`${def.name} founded`,id); const food=aheadCost(id); if(food){ state.money=round2(state.money-food); bookCash(-food,'supply',`${def.name}, supplies sent ahead`,id); } } /* Phase 4: a Logistics Hub elsewhere stages the founding cheaper */
  advance(def.foundMonths); // construction — facility is not yet producing
  if(state.over){ render(); return; }
  state.facilities[id]={built:true, modules:1, since:state.year, supply:FAC_SUPPLY_MONTHS, starvedMonths:0, autoResupply:false, crewIds:[], crewManaged:false, rotationDueAbs:absMonth()+STATION_ROTATION_MONTHS}; // CE4(b): founded fully provisioned; 2.4: auto-resupply opt-in, off by default
  if(core) state.facilities[id].moduleList=[core.id]; state.facilities[id].supply=supplyMax(id); if(lineFar(id)){ state.facilities[id].autoResupply=true; sendAhead(id); } /* OV-C7.3: nobody founds a far base without a line to it */ if(state.coreFor) delete state.coreFor[id];
  log('ok',`★ ${def.name} established — your first permanent presence at ${BODIES.find(b=>b.id===def.body).name}. It will grow and produce for decades.`);
  recordEvent('site','ok',`${def.name} founded at ${BODIES.find(b=>b.id===def.body).name}.`,[aboutSite(id),aboutJob(missionById(def.reqMission))]);
  render();
}
function expandFacility(id){
  if(!guardOrdinaryAction('Expanding a facility')) return false;
  if(!facilityBuilt(id)) return;
  const def=facilityById(id), cost=expandCost(id);
  if(state.money<cost) return;
  state.money-=cost; bookCash(-cost,'sitebuild',`${def.name} expansion`,id);
  advance(expandMonths(def)); // construction at the current module count
  if(state.over){ render(); return; }
  const fs=facilityState(id); facilityModuleList(fs).push('can_std'); fs.modules=fs.moduleList.length;
  fs.supply=supplyMax(id); fs.starvedMonths=0; // CE4(b): the expansion ships up fresh provisions
  const pr=facilityProduction(def, fs);
  recordEvent('site','ok',`${def.name} expanded to ${fs.modules} modules.`,[aboutSite(id)]);
  log('ok',`${def.name} expanded to ${fs.modules} modules — now +${fM(pr.income)}/mo${pr.fuel>0?`, +${pr.fuel.toFixed(1)} t fuel/mo`:''}.`);
  render();
}
/* ---------- #7: Manufacturing capacity helpers & actions ---------- */
function prodDef(key){ return PRODUCTION_DEFS.find(d=>d.key===key); }
function prodLevel(key){ return Math.max(1, (state.production&&state.production[key])||1); }
// integration "units" a vehicle needs — the same components buildMonths counts, +1 core
function vehicleUnits(m){
  let extra=Math.max(0, state.stages.length-1);
  if(boostersFitted()) extra+=state.boosters.count; // each strap-on is an integration unit
  if(m && m.profile){
    if(m.modules.includes('transfer')) extra+=1;
    if(m.modules.includes('lander')) extra+=1;
    if(m.modules.includes('crew')) extra+=1;
  }
  extra+=assemblyFlights(m);
  return extra+1;
}
function bayCapacity(){ return BAY_CAP_BASE + BAY_CAP_PER*(prodLevel('bays')-1); }
// build-time months added (overstretch) or removed (roomy plant) by assembly-bay capacity
function bayBuildDelta(m){
  const units=vehicleUnits(m), cap=bayCapacity();
  if(units>cap) return units-cap;                       // overstretched: +1 mo per unit over
  return -Math.min(BAY_SPEED_CAP, Math.floor((cap-units)/3)); // surplus: streamlined, bounded
}
function foundryCostMult(){ return Math.max(FOUNDRY_FLOOR, 1 - FOUNDRY_PER*(prodLevel('foundry')-1)); }
function padLaunchMult(){ return Math.max(PAD_FLOOR, 1 - PAD_PER*(prodLevel('pads')-1)); }
// CE2 slice (b) — launch CADENCE. A launch normally costs a calendar month (advance(+1)).
// Extra pads let *prebuilt, rapid* launches (hangar vehicle, no test campaign, no rehearsal,
// no transfer window) share a month: the first flight of a month advances the calendar; up to
// launchPadCap()-1 further flights that same month fly in parallel off the other pads with no
// extra month charged. So launches/month == Launch Pads level — a late juggernaut sustains a
// tempo (5/mo at L5) a one-pad startup (1/mo, today's exact behavior) can't match. This is
// throughput growth, not a stat buff: Δv/reliability are untouched. Build throughput already
// scales the same way via buildSlots()==Assembly Bays (parallel in-progress orders).
// BACKLOG #39: per-pad damage tracking. state.padDamage maps pad index (1..prodLevel('pads')) to
// the absMonth() its repair completes. A pad counts as healthy once absMonth() reaches that month.
function padDamageMap(){ return (state.padDamage && typeof state.padDamage==='object') ? state.padDamage : (state.padDamage={}); }
function padRepairMonths(level){ return Math.max(1, Math.round(PAD_REPAIR_BASE_MONTHS - PAD_REPAIR_PER_LEVEL*(level-1))); }
function isPadDamaged(idx){ const until=padDamageMap()[idx]; return until!=null && absMonth()<until; }
function damagedPadCount(){ const total=prodLevel('pads'); let n=0; for(let i=1;i<=total;i++){ if(isPadDamaged(i)) n++; } return n; }
// A catastrophic pad-phase loss (full vehicle loss, no escape-tower save) damages one currently-
// healthy pad. Picks the lowest-index healthy pad for determinism; if every pad is already down
// (edge case on a 1-pad startup), extends that pad's repair instead of silently doing nothing.
function damageAPad(){
  const total=prodLevel('pads'), map=padDamageMap(), months=padRepairMonths(total===0?1:total);
  let target=null;
  for(let i=1;i<=total;i++){ if(!isPadDamaged(i)){ target=i; break; } }
  if(target==null) target=1; // all pads already down — extend the first rather than no-op
  const base=Math.max(absMonth(), map[target]||0);
  map[target]=base+months;
  return {pad:target, until:map[target]};
}
function launchPadCap(){ return Math.max(1, prodLevel('pads')-damagedPadCount())+(state.research.fleet_autonomy?1:0); } /* Phase 3: Fleet Autonomy */  // flights you can fly in one calendar month
function curMonthPadUsed(){ return state.padMonthAbs===absMonth() ? (state.padMonthUsed||0) : 0; } // slots reset each new month
function padSlotsLeft(){ return Math.max(0, launchPadCap()-curMonthPadUsed()); }
// a prebuilt, rapid flight can share the month iff a pad already flew this month and a slot is free
function canParallelLaunch(prebuilt, tl, rehMo, buildMo, m){
  if(!prebuilt || buildMo>0 || rehMo>0) return false;               // real multi-month work can't be parallelised
  if(tl && tl.months>0) return false;                               // a test campaign serialises the flight
  if(m && m.window) return false;                                   // a transfer window pins the launch to its date
  const used=curMonthPadUsed();
  return used>=1 && used<launchPadCap();                            // 1st flight of the month is normal; extras up to the cap are free
}
function recordPadLaunch(){ // call AFTER the launch's advance(); stamps the calendar month this flight occupied
  if(state.padMonthAbs!==absMonth()){ state.padMonthAbs=absMonth(); state.padMonthUsed=0; }
  state.padMonthUsed=(state.padMonthUsed||0)+1;
}
// #7 slice 2: production-quality bridge into reliability (QA helps; overstretching the bays hurts)
function qaRelBonus(){ return Math.min(QA_REL_CAP, QA_REL_PER*(prodLevel('qa')-1)); }
function qaFragMult(){ return 1 - Math.min(QA_FRAG_CAP, QA_FRAG_PER*(prodLevel('qa')-1)); } // #7→#16: QA shrinks mfg-subsystem weight share; lvl 1 → 1.00, lvl 5 → 0.80
function overstretchRelPenalty(m){ const d=bayBuildDelta(m); return d>0?Math.min(OVERSTRETCH_REL_CAP, OVERSTRETCH_REL_PER*d):0; }
function productionRelMod(m){ return qaRelBonus() - overstretchRelPenalty(m); }
// #7 slice 5: build cadence. The rolling buffer is summed against sustainable throughput
// (bayCapacity units/month × CADENCE_WINDOW months). load=1.0 means you've been running flat-out;
// past that you start paying overtime, expediting parts, etc. — modeled as a buildCost surcharge.
function cadenceRecent(){ const list=state&&state.recentBuilds; if(!Array.isArray(list)) return []; const cutoff=absMonth()-CADENCE_WINDOW; return list.filter(r=>r&&r.at>cutoff); }
function cadenceUnits(){ return cadenceRecent().reduce((a,r)=>a+(r.units||0),0); }
function cadenceLoad(){ const cap=bayCapacity()*CADENCE_WINDOW; return cap>0?cadenceUnits()/cap:0; }
function cadenceSurcharge(){ const over=cadenceLoad()-1; if(over<=0) return 0; return Math.min(CADENCE_SURCHARGE_CAP, over*(CADENCE_SURCHARGE_PER/0.10)); }
// Option C: "investor confidence" — a rolling loss-streak surcharge, same shape as cadence above
// (rolling window, self-decaying as old entries age out, capped). recordLoss() is called from
// finalizeLaunch's loss branches (abort/strand/rescued/catastrophe); severity is lower for a crewed
// loss since those already carry rep/era-stakes/hearing consequences the uncrewed case lacks.
function recordLoss(severity){ (state.recentLosses=state.recentLosses||[]).push({at:absMonth(), severity}); }
function recentLossSeverity(){ const list=state&&state.recentLosses; if(!Array.isArray(list)) return 0; const cutoff=absMonth()-INVESTOR_CONF_WINDOW; return list.filter(l=>l&&l.at>cutoff).reduce((a,l)=>a+(l.severity||0),0); }
function investorConfidenceBuildPenalty(){ return Math.min(INVESTOR_CONF_BUILD_CAP, recentLossSeverity()*INVESTOR_CONF_BUILD_RATE); }
function investorConfidenceFundMult(){ return 1-Math.min(INVESTOR_CONF_FUND_CAP, recentLossSeverity()*INVESTOR_CONF_FUND_RATE); }
// Bottleneck = whichever line is hurting the player the most right now. Bays cover both
// overstretch (single-build, too big) and cadence (long-run, too many).
function bottleneckLine(m){
  if(cadenceSurcharge()>0) return 'bays';
  if(m && bayBuildDelta(m)>0) return 'bays';
  return null;
}
/* ---------- #7 final: production queue & manifest ----------
   Decouples building from launching. Queue a vehicle from the bench: the build cost is
   paid up front and the order builds over its buildMonths during advance(), occupying a
   bay slot. Assembly Bays level sets how many orders build in PARALLEL (L1=1 → sequential,
   exactly today's feel; each level adds a slot). Finished vehicles go to the hangar and
   launch on demand, skipping the build wait — the timing lever for tight launch windows
   and sustained cadence. Total cost is identical to building on demand (no discount). */
const QUEUE_MAX=8;
function buildSlots(){ return prodLevel('bays')+(state.research.modular_design?1:0); } /* Phase 3: Modular Design adds a build line */   // parallel build capacity = Assembly Bays level
function buildQueueList(){ return Array.isArray(state.buildQueue)?state.buildQueue:(state.buildQueue=[]); }
function hangarList(){ return Array.isArray(state.hangar)?state.hangar:(state.hangar=[]); }
/* E4.4: families describe designs; hulls are the individual physical vehicles.  This
   records identity without changing the existing recovery/refurbishment economics. */
function hullList(){ return Array.isArray(state.hulls)?state.hulls:(state.hulls=[]); }
function hullById(id){ return id?hullList().find(h=>h&&h.id===id):null; }
function rocketName(id){ const h=hullById(id); return h?h.serial:String(id||''); } /* OV-C4.1: the serial is the one name a player sees; ids stay in the code */
function hullSerial(n){ return 'OVH-'+String(n).padStart(4,'0'); }
function stableRecordJson(value){
  if(value===null||typeof value!=='object') return JSON.stringify(value);
  if(Array.isArray(value)) return '['+value.map(stableRecordJson).join(',')+']';
  return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stableRecordJson(value[k])).join(',')+'}';
}
function requestIntentFingerprint(kind,payload){
  return String(kind||'mutation')+':'+stableRecordJson(plainRecord(payload||{}));
}
function requestReceipt(id){ return id&&state.requestReceipts&&state.requestReceipts[id]||null; }
function inspectRequestReceipt(id,kind,fingerprint){
  if(!id) return {ok:true,receipt:null};
  const prior=requestReceipt(id);
  if(!prior) return {ok:true,receipt:null};
  if(prior.kind===kind&&prior.fingerprint===fingerprint) return {ok:true,replay:true,receipt:prior};
  const why=`Request ${id} was already used for a different ${prior.kind||'mutation'}; refresh the action before trying again.`;
  announceAction(why); log('bad',why); return {ok:false,collision:true,receipt:prior,why};
}
function recordRequestReceipt(id,kind,fingerprint,resultId,missionId,subjectId){
  if(!id) return null;
  state.requestReceipts=state.requestReceipts||{};
  const prior=state.requestReceipts[id];
  if(prior) return prior;
  return state.requestReceipts[id]={requestId:id,kind,fingerprint,resultId:resultId||null,missionId:missionId||null,subjectId:subjectId||null,atAbs:absDay()};
}
function activeLaunchTransaction(snapshot){
  const tx=(snapshot||state).launchTxn;
  return !!(tx&&tx.phase!=='resolved'&&tx.phase!=='rolled-back');
}
function launchTransactionContextSnapshot(ctx){
  const copy=plainRecord(ctx||{}); if(copy) delete copy.m; return copy;
}
function mergedLaunchTransactionContext(tx,ctx){
  return launchTransactionContextSnapshot(Object.assign({},tx&&tx.context||{},ctx||{}));
}
function launchTransactionContext(tx){
  if(!tx) return null;
  const m=missionById(tx.missionId)||plainRecord(tx.mission); if(!m) return null;
  return Object.assign({},plainRecord(tx.context||{}),{m});
}
function beginLaunchTransaction(input){
  input=input||{};
  const fingerprint=input.intentFingerprint||requestIntentFingerprint('launch',{missionId:input.missionId,orderId:input.orderId||null,hullId:input.hullId||null,quote:input.quote||null,spec:input.spec||null,source:input.source||'hangar'});
  const replay=inspectRequestReceipt(input.requestId,'launch',fingerprint);
  if(!replay.ok) return replay;
  if(replay.replay){
    const tx=state.launchTxn&&state.launchTxn.id===replay.receipt.resultId?state.launchTxn:null;
    announceAction(`Request ${input.requestId} already owns ${replay.receipt.resultId||'this launch'}; no launch effect was repeated.`);
    return {ok:true,replay:true,receipt:replay.receipt,txn:tx};
  }
  if(activeLaunchTransaction()){
    const why=`Launch ${state.launchTxn.id} already owns ${state.launchTxn.hullId||state.launchTxn.missionId}; resolve it before starting another.`;
    announceAction(why); return {ok:false,why};
  }
  const id='ltx'+(state.launchTxnSeq=(state.launchTxnSeq||0)+1);
  const mission=missionById(input.missionId);
  const tx=makeLaunchTransactionRecord(Object.assign({},input,{id,intentFingerprint:fingerprint,mission:plainRecord(input.mission||mission),phase:'preparing',revision:0,nextAction:'prepare'}));
  state.launchTxn=tx;
  recordRequestReceipt(input.requestId,'launch',fingerprint,id,input.missionId,input.hullId||input.orderId||input.missionId);
  return {ok:true,txn:tx};
}
function checkpointLaunchTransaction(phase,nextAction){
  const tx=state.launchTxn; if(!tx) return null;
  if(phase) tx.phase=phase;
  tx.nextAction=nextAction||null;
  return tx;
}
function checkpointLaunchSave(){
  try{ if(typeof autosave==='function') autosave(true); }catch(e){}
}
// A decision selection and every cost/time/effect it authorizes are one write
// barrier. Time advancement invokes autosave internally, so callers that cross
// time must use this helper and expose only the next resumable phase afterward.
function runLaunchMutationGroup(apply){
  const outer=_launchMutationDepth===0;
  _launchMutationDepth++;
  let completed=false;
  try{
    const result=apply(); completed=true; return result;
  }finally{
    _launchMutationDepth=Math.max(0,_launchMutationDepth-1);
    if(outer&&completed) checkpointLaunchSave();
  }
}
function setLaunchTransactionContext(ctx){ const tx=state.launchTxn; if(tx) tx.context=mergedLaunchTransactionContext(tx,ctx); return tx; }
function setLaunchTransactionDecision(kind,ctx,data,optionIds){
  const tx=state.launchTxn; if(!tx) return null;
  tx.revision=(tx.revision||0)+1;
  tx.context=mergedLaunchTransactionContext(tx,ctx);
  tx.decision={id:`${tx.id}:d${tx.revision}:${kind}`,kind,revision:tx.revision,options:(optionIds||[]).map(String),selected:null,resolvedEffect:null,data:plainRecord(data||{})};
  tx.phase='decision'; tx.nextAction=`decide:${kind}`; tx.applied.decision=false;
  return tx.decision;
}
function ensureLaunchTransactionDecision(kind,ctx,data,optionIds){
  const tx=state.launchTxn;
  if(!tx) return null;
  const current=tx.decision;
  if(current&&current.kind===kind&&current.selected==null){
    tx.context=mergedLaunchTransactionContext(tx,ctx);
    return current;
  }
  const decision=setLaunchTransactionDecision(kind,ctx,data,optionIds);
  checkpointLaunchSave();
  return decision;
}
function validateLaunchDecision(kind,txnId,revision,optionId){
  const tx=state.launchTxn, d=tx&&tx.decision;
  if(!tx||!d||d.kind!==kind) return {ok:false,why:'That launch decision is no longer active.'};
  if(txnId!=null&&String(txnId)!==tx.id) return {ok:false,why:'That control belongs to an older launch transaction.'};
  if(revision!=null&&Number(revision)!==Number(d.revision)) return {ok:false,why:'That control belongs to an older decision revision.'};
  if(optionId!=null&&d.options.length&&!d.options.includes(String(optionId))) return {ok:false,why:'That option is not valid for the active launch decision.'};
  if(d.selected!=null){
    if(String(d.selected)===String(optionId)) return {ok:true,replay:true,decision:d,txn:tx};
    return {ok:false,why:'This decision has already been resolved with a different option.'};
  }
  return {ok:true,decision:d,txn:tx};
}
function selectLaunchDecision(kind,optionId,txnId,revision,resolvedEffect){
  const check=validateLaunchDecision(kind,txnId,revision,optionId);
  if(!check.ok){ announceAction(check.why); return check; }
  if(check.replay) return check;
  check.decision.selected=String(optionId);
  if(resolvedEffect!==undefined) check.decision.resolvedEffect=plainRecord(resolvedEffect);
  check.txn.applied.decision=true;
  check.txn.nextAction=`apply:${kind}:${optionId}`;
  return check;
}
function launchDecisionArgs(decision){
  const tx=state.launchTxn;
  return decision&&tx?{txnId:tx.id,revision:decision.revision}:{};
}
function auditLifecycleState(snapshot){
  const s=snapshot||state, errors=[];
  const collections=[['family',[...(s.vehicles||[]),...(s.retiredVehicles||[])]],['order',s.buildQueue||[]],['hangar order',s.hangar||[]],['hull',s.hulls||[]]];
  for(const [kind,list] of collections){ const ids=new Set(); for(const rec of list){ if(!rec||!rec.id){ errors.push(`${kind}: missing id`); continue; } if(ids.has(rec.id)) errors.push(`${kind}: duplicate ${rec.id}`); ids.add(rec.id); } }
  const hulls=new Map((s.hulls||[]).filter(Boolean).map(h=>[h.id,h]));
  const owned=new Set(), refits=new Set();
  for(const o of (s.buildQueue||[])){ if(!o||!o.refit) continue; /* OV-C4.4: one recovered rocket, one order */
    if((hulls.get(o.refit)||{}).status!=='recovered') errors.push(`order ${o.id}: refit hull ${o.refit} is not in storage`); if(refits.has(o.refit)) errors.push(`hull ${o.refit}: refitted by two orders`); refits.add(o.refit); }
  for(const rec of (s.hangar||[])){
    if(!rec||!rec.hullId){ errors.push(`hangar ${rec&&rec.id||'?'}: missing hullId`); continue; }
    const hull=hulls.get(rec.hullId);
    if(!hull) errors.push(`hangar ${rec.id}: unknown hull ${rec.hullId}`);
    else if(hull.status!=='hangar') errors.push(`hangar ${rec.id}: hull ${rec.hullId} is ${hull.status}`);
    if(owned.has(rec.hullId)) errors.push(`hull ${rec.hullId}: multiple hangar owners`); owned.add(rec.hullId);
  }
  for(const [facId,fs] of Object.entries(s.facilities||{})){
    const berths=Array.isArray(fs&&fs.visitingBerths)?fs.visitingBerths:[], reservations=Array.isArray(fs&&fs.dockReservations)?fs.dockReservations:[], visitors=Array.isArray(fs&&fs.dockedVisitors)?fs.dockedVisitors:[];
    const berthMap=new Map();
    for(const berth of berths){
      if(dockBerthErrors(berth).length) errors.push(`facility ${facId}: invalid visiting berth ${berth&&berth.id||'?'}`);
      if(berthMap.has(berth&&berth.id)) errors.push(`facility ${facId}: duplicate visiting berth ${berth.id}`);
      if(berth) berthMap.set(berth.id,berth);
    }
    const opOwners=new Set();
    for(const reservation of reservations){
      if(stationDockReservationErrors(reservation).length) errors.push(`facility ${facId}: invalid docking reservation`);
      if(reservation&&reservation.facilityId!==facId) errors.push(`facility ${facId}: reservation facility mismatch`);
      const berth=reservation&&berthMap.get(reservation.berthId);
      if(!berth||berth.interface.occupiedBy!==reservation.operationId) errors.push(`facility ${facId}: reservation does not own berth ${reservation&&reservation.berthId||'?'}`);
      if(reservation&&opOwners.has(reservation.operationId)) errors.push(`facility ${facId}: duplicate docking operation ${reservation.operationId}`);
      if(reservation) opOwners.add(reservation.operationId);
    }
    for(const visitor of visitors){
      if(stationDockVisitorErrors(visitor).length) errors.push(`facility ${facId}: invalid docked visitor`);
      if(visitor&&visitor.facilityId!==facId) errors.push(`facility ${facId}: visitor facility mismatch`);
      const berth=visitor&&berthMap.get(visitor.berthId);
      if(!berth||berth.interface.occupiedBy!==visitor.operationId) errors.push(`facility ${facId}: visitor does not own berth ${visitor&&visitor.berthId||'?'}`);
      if(visitor&&opOwners.has(visitor.operationId)) errors.push(`facility ${facId}: docking operation ${visitor.operationId} has two owners`);
      if(visitor) opOwners.add(visitor.operationId);
      if(visitor&&visitor.hullId){
        const hull=hulls.get(visitor.hullId);
        if(!hull) errors.push(`facility ${facId}: visitor owns unknown hull ${visitor.hullId}`);
        else if(hull.status!=='docked') errors.push(`facility ${facId}: visitor hull ${visitor.hullId} is ${hull.status}`);
        if(owned.has(visitor.hullId)) errors.push(`hull ${visitor.hullId}: multiple lifecycle owners`);
        owned.add(visitor.hullId);
      }
    }
  }
  const assetIds=new Set(), assetMap=new Map(), orbitReservations=new Map();
  for(const asset of orbitAssetList(s)){
    if(!asset||!asset.id){ errors.push('orbit asset: missing id'); continue; }
    if(assetIds.has(asset.id)) errors.push(`orbit asset: duplicate ${asset.id}`);
    assetIds.add(asset.id); assetMap.set(asset.id,asset);
    if(orbitAssetErrors(asset).length) errors.push(`orbit asset ${asset.id}: invalid record`);
    // #116-A: satellites are payloads with no hull, so the hull-ownership invariants below don't
    // apply. Skipping them here (rather than loosening them) keeps the checks strict for every
    // hull-bound kind, where a missing or double-owned hull is still a real corruption.
    if(orbitAssetIsHullBound(asset.kind)){
      const hull=hulls.get(asset.hullId);
      if(!hull) errors.push(`orbit asset ${asset.id}: unknown hull ${asset.hullId}`);
      else if(hull.status!=='in-orbit') errors.push(`orbit asset ${asset.id}: hull ${asset.hullId} is ${hull.status}`);
      if(owned.has(asset.hullId)) errors.push(`hull ${asset.hullId}: multiple lifecycle owners`);
      owned.add(asset.hullId);
    }
    if(asset.reservation){
      const owners=orbitReservations.get(asset.reservation.operationId)||[]; owners.push(asset.id); orbitReservations.set(asset.reservation.operationId,owners);
      const offer=(s.contractOffers||[]).find(item=>item&&item.id===asset.reservation.missionId&&item.vehicleDocking);
      const persistent=orbitOperationList(s).find(operation=>operation&&operation.kind==='dock'&&operation.phase==='stationkeeping'&&
        operation.actor&&operation.target&&operation.dockOperation&&operation.dockOperation.id===asset.reservation.operationId&&asset.reservation.missionId===`orbit-op:${operation.id}`&&
        [operation.actor.id,operation.target.id].includes(asset.id));
      if((!offer||offer.vehicleDocking.targetAssetId!==asset.id||offer.vehicleDocking.operationId!==asset.reservation.operationId)&&!persistent)
        errors.push(`orbit asset ${asset.id}: reservation has no pending mission owner`);
    }
  }
  for(const asset of assetMap.values()){
    if(asset.status!=='docked'&&asset.status!=='soft-captured') continue;
    const partner=assetMap.get(asset.dockedTo), operationId=asset.dockOperation&&asset.dockOperation.id;
    if(!partner||partner.dockedTo!==asset.id||!partner.dockOperation||partner.dockOperation.id!==operationId) errors.push(`orbit asset ${asset.id}: dock link is not reciprocal`);
    if(operationId&&!asset.interfaces.some(port=>port.occupiedBy===operationId)) errors.push(`orbit asset ${asset.id}: dock operation owns no interface`);
  }
  const orbitOpIds=new Set(), orbitRequestIds=new Set();
  for(const operation of orbitOperationList(s)){
    const operationErrors=orbitOperationErrors(operation);
    if(operationErrors.length) errors.push(`orbit operation ${operation&&operation.id||'?'}: invalid record`);
    if(operation&&orbitOpIds.has(operation.id)) errors.push(`orbit operation: duplicate ${operation.id}`);
    if(operation) orbitOpIds.add(operation.id);
    if(operation&&orbitRequestIds.has(operation.requestId)) errors.push(`orbit request: duplicate ${operation.requestId}`);
    if(operation) orbitRequestIds.add(operation.requestId);
    if(operationErrors.length) continue;
    if(!operation||operation.kind!=='dock'||!operation.dockOperation) continue;
    const actor=assetMap.get(operation.actor.id), target=assetMap.get(operation.target.id), dockId=operation.dockOperation.id;
    if(operation.phase==='stationkeeping'){
      if(!actor||!target||actor.status!=='reserved'||target.status!=='reserved'||actor.reservation?.operationId!==dockId||target.reservation?.operationId!==dockId)
        errors.push(`orbit operation ${operation.id}: stationkeeping does not own both craft`);
      if((orbitReservations.get(dockId)||[]).length!==2) errors.push(`orbit operation ${operation.id}: stationkeeping does not own two exact ports`);
    }
    if(['soft_capture','hard_dock'].includes(operation.phase)){
      const released=orbitOperationList(s).some(candidate=>candidate&&candidate.kind==='undock'&&candidate.sourceOperationId===dockId);
      if(!released&&(!actor||!target||actor.dockedTo!==target.id||target.dockedTo!==actor.id||actor.dockOperation?.id!==dockId||target.dockOperation?.id!==dockId))
        errors.push(`orbit operation ${operation.id}: capture link is not reciprocal`);
    }
  }
  for(const [operationId,owners] of orbitReservations){
    const persistent=orbitOperationList(s).find(operation=>operation&&operation.kind==='dock'&&operation.dockOperation?.id===operationId&&operation.phase==='stationkeeping');
    if((persistent&&owners.length!==2)||(!persistent&&owners.length!==1)) errors.push(`orbit asset reservation ${operationId}: invalid owner count ${owners.length}`);
  }
  for(const hull of hulls.values()){
    const hasOwner=owned.has(hull.id);
    if(hull.status==='hangar'&&!hasOwner) errors.push(`hull ${hull.id}: hangar status has no hangar owner`);
    if(hull.status==='docked'&&!hasOwner) errors.push(`hull ${hull.id}: docked status has no station visitor owner`);
    if(hull.status==='in-orbit'&&!hasOwner) errors.push(`hull ${hull.id}: in-orbit status has no orbit asset owner`);
    if(!['hangar','docked','in-orbit'].includes(hull.status)&&hasOwner) errors.push(`hull ${hull.id}: ${hull.status} hull has an incompatible durable owner`);
  }
  if(s.launchTxn){
    errors.push(...lifecycleRecordErrors('transaction',s.launchTxn).map(e=>`launchTxn: ${e}`));
    if(s.launchTxn.spec&&s.launchTxn.spec.docking) errors.push(...dockingReservationErrors(s.launchTxn.spec.docking).map(e=>`launchTxn docking fitment: ${e}`));
    if(s.launchTxn.context&&s.launchTxn.context.docking) errors.push(...dockingReservationErrors(s.launchTxn.context.docking).map(e=>`launchTxn docking operation: ${e}`));
    if(s.launchTxn.phase==='decision'&&s.launchTxn.decision&&s.launchTxn.decision.selected!=null)
      errors.push('launchTxn: selected decision is a transient mutation state, not a resumable checkpoint');
    if(activeLaunchTransaction(s)&&s.launchTxn.applied.ownership&&!s.launchTxn.applied.hull&&s.launchTxn.hullId&&owned.has(s.launchTxn.hullId)) errors.push(`hull ${s.launchTxn.hullId}: owned by a durable record and transaction`);
    const txHull=s.launchTxn.hullId&&hulls.get(s.launchTxn.hullId);
    if(activeLaunchTransaction(s)&&s.launchTxn.hullId&&!txHull) errors.push(`launchTxn: unknown hull ${s.launchTxn.hullId}`);
    if(activeLaunchTransaction(s)&&s.launchTxn.applied.ownership&&txHull&&!s.launchTxn.applied.hull&&!['preparing','in-flight'].includes(txHull.status)) errors.push(`launchTxn: active hull ${txHull.id} is ${txHull.status}`);
    if(activeLaunchTransaction(s)&&!s.launchTxn.applied.ownership&&s.launchTxn.hullId&&!owned.has(s.launchTxn.hullId)) errors.push(`launchTxn: unclaimed hull ${s.launchTxn.hullId} is not in Hangar`);
    if(activeLaunchTransaction(s)&&s.launchTxn.applied.ownership&&!s.launchTxn.applied.hull&&s.launchTxn.hullId) owned.add(s.launchTxn.hullId);
  }
  for(const rec of (s.activeFlights||[])){
    if(!rec||!rec.deferred||rec.kind==='logistics'||rec.kind==='own') continue;
    if(!rec.ctx||!rec.txn){ errors.push(`flight ${rec.id||'?'}: missing resumable context/transaction owner`); continue; }
    errors.push(...lifecycleRecordErrors('transaction',rec.txn).map(e=>`flight ${rec.id||'?'} txn: ${e}`));
    if(rec.ctx&&rec.ctx.docking) errors.push(...dockingReservationErrors(rec.ctx.docking).map(e=>`flight ${rec.id||'?'} docking: ${e}`));
    if(rec.txn.phase!=='cruise') errors.push(`flight ${rec.id||'?'} txn: phase ${rec.txn.phase} is not cruise`);
    const hullId=rec.txn.hullId;
    if(hullId){
      const hull=hulls.get(hullId);
      if(!hull) errors.push(`flight ${rec.id||'?'} txn: unknown hull ${hullId}`);
      else if(hull.status!=='in-flight') errors.push(`flight ${rec.id||'?'} txn: hull ${hullId} is ${hull.status}`);
      if(owned.has(hullId)) errors.push(`hull ${hullId}: multiple lifecycle owners`);
      owned.add(hullId);
    }
  }
  for(const hull of hulls.values()){
    if(['preparing','in-flight','docked','in-orbit'].includes(hull.status)&&!owned.has(hull.id))
      errors.push(`hull ${hull.id}: ${hull.status} status has no transaction or flight owner`);
  }
  const receiptIds=new Set();
  for(const id of Object.keys(s.requestReceipts||{})){
    const rec=s.requestReceipts[id];
    if(!rec||rec.requestId!==id||!rec.kind||!rec.fingerprint) errors.push(`request receipt ${id}: malformed`);
    if(receiptIds.has(id)) errors.push(`request receipt ${id}: duplicate`); receiptIds.add(id);
  }
  if(!s.history||Array.isArray(s.history)) errors.push('mission history must be an id→year map');
  if(!Array.isArray(s.annals)) errors.push('annals must be an array');
  return errors;
}
function addHullEvent(h,outcome,missionId,transactionId){ if(h){ h.history=Array.isArray(h.history)?h.history:[]; if(transactionId&&h.history.some(e=>e&&e.transactionId===transactionId&&e.outcome===outcome)) return; h.history.push(makeHullHistoryEvent({abs:absDay(),outcome,missionId:missionId||null,transactionId:transactionId||null})); if(h.history.length>24) h.history=h.history.slice(-24); } }
function makeHull(spec,source,m=curMission(),number,config){ /* `number`: a serial reserved when the rocket was ordered */
  const n=number||(state.hullSeq=(state.hullSeq||0)+1), fam=familyForSpec(spec,m,config);
  const h=makeHullRecord({id:'hull_'+n,serial:hullSerial(n),familyId:fam?fam.id:null,familyName:fam?fam.name:'Untracked vehicle',builtAbs:absDay(),status:'hangar',flights:0,reuseCount:0,recoveryFitted:!!(spec&&spec.recovery&&!(spec.stages&&spec.stages.length<2)),history:[]});
  h.back=spec&&spec.outside?outReturn(spec.outside):null; addHullEvent(h,source||'rollout'); hullList().push(h); return h;
}
function assignHullToHangar(rec){
  const m=missionWithArch(rec.missionId)||null, r=state.reorganization;
  let h=rec.refit?hullById(rec.refit):null; /* OV-C4.4: only the recovered rocket this order was priced on */
  if(h&&h.status==='recovered'){ h.status='hangar'; h.back=rec.spec&&rec.spec.outside?outReturn(rec.spec.outside):null; addHullEvent(h,'refurbished',rec.missionId); }
  else h=makeHull(rec.spec,'rollout',m,rec.serial,rec.config);
  rec.hullId=h.id; recordBuild(h,rec.spec,m,rec.id,r&&r.mission&&r.mission.orderId===rec.id?0:orderWorth(rec),rec.config); return h;
}
function markHullPreparing(id){ const h=hullById(id); if(h&&h.status==='hangar') h.status='preparing'; return h; }
function markHullLaunched(id,missionId,transactionId){ const h=hullById(id); if(h&&h.status!=='in-flight'){ h.status='in-flight'; h.flights=(h.flights||0)+1; h.reuseCount=Math.max(0,h.flights-1); addHullEvent(h,'launched',missionId,transactionId); } return h; }
function hullRecoveryFitted(id){ const h=hullById(id); return !!(h&&h.recoveryFitted); }
function recoveryDispositionText(hullId,crewed,crewCanEscape){
  if(hullRecoveryFitted(hullId)) return crewed?'crew survival and vehicle recovery are expected, subject to the abort profile':'the fitted recovery system can return the vehicle';
  if(crewed) return crewCanEscape?'the launch-escape system protects the crew, but this launch vehicle will be expended':'no launch-escape system is fitted; the crew cannot separate safely and the launch vehicle will be lost';
  return 'this launch vehicle has no fitted recovery system and will be expended';
}
function settleHullFlight(id,m,outcome,transactionId,disposition,home){ /* home: what its first stage did, OV-E7b */ const h=hullById(id); if(!h) return; const survived=/^(success|partial|scrub)$/.test(outcome||''); const fell=survived&&h.recoveryFitted&&!!(h.back&&h.back.topple)&&!(home&&home.by==='chute'), gone=survived&&h.recoveryFitted&&!fell&&!!home&&!home.ok, recoverable=survived&&h.recoveryFitted&&!fell&&!gone, wear=home&&home.ok&&home.wear||1; if(recoverable) h.spared=round2((h.spared||0)+1-wear+(h.back?h.back.care*wear:0)); if(survived&&h.recoveryFitted) h.cameBack=recoverable; if(gone) log('bad',`${h.serial}: the first stage did not make it back. ${home.why}${home.tip?' '+home.tip:''}`); if(fell) log('bad',`${h.serial} came down and fell over: its landing legs were too few or uneven. The booster is lost.`); h.status=disposition==='docked'&&survived?'docked':(disposition==='orbit'&&survived?'in-orbit':(recoverable?'recovered':(survived?'expended':'lost'))); addHullEvent(h,h.status,m&&m.id,transactionId); }
// snapshot the full bench design (incl. boosters/recovery/family/docking fitment) so a queued order builds
// the design as it was when ordered, even if the bench changes afterward. Also carries
// testLevel/rehearsal — irrelevant to the original build-ahead-of-time use, but load-bearing
// now that a committed Launch (see queueBuild's `committed` flag) routes through this same
// snapshot: the test campaign/rehearsal choice made at commit time must survive to the later
// Fly click even if the player changes the Bench's live toggles for a different design meanwhile.
function queueSpecSnapshot(m){
  m=m||curMission();
  return JSON.parse(JSON.stringify({stages:state.stages, transfer:state.transfer, descent:state.descent,
    ascent:state.ascent, eclss:state.eclss, boosters:state.boosters, recovery:!!state.recovery, landBy:state.recovery?state.landBy||null:null, activeVehicle:state.activeVehicle,
    parts:curParts(), powerSource:state.powerSource, engineOut:!!state.engineOut, livery:curLivery(),
    docking:dockingBuildCapability(m),testLevel:state.testLevel, rehearsal:!!state.rehearsal, cutoff:state.cutoff||null, rider:state.rider||0, lander:state.lander||null, robot:state.robot||null, outside:state.outside||null, capsule:state.capsule||null, craft:craftSpec(m), build:buildKept()}));
}
function loadOrderSpec(s){
  if(!s) return;
  if(s.stages) state.stages=JSON.parse(JSON.stringify(s.stages));
  if(s.transfer) state.transfer=JSON.parse(JSON.stringify(s.transfer));
  if(s.descent) state.descent=JSON.parse(JSON.stringify(s.descent));
  if(s.ascent) state.ascent=JSON.parse(JSON.stringify(s.ascent));
  if(s.eclss) state.eclss=s.eclss;
  if(s.boosters) state.boosters=JSON.parse(JSON.stringify(s.boosters));
  if(typeof s.recovery==='boolean') state.recovery=s.recovery; if('landBy' in s&&(s.recovery||s.landBy)) state.landBy=s.landBy?plainRecord(s.landBy):null;
  if('activeVehicle' in s) state.activeVehicle=s.activeVehicle;
  if(s.parts) state.parts=Object.assign(defaultParts(),plainRecord(s.parts));
  if(s.powerSource) state.powerSource=s.powerSource;
  if(typeof s.engineOut==='boolean') state.engineOut=s.engineOut;
  if(s.livery) state.livery=Object.assign(defaultLivery(),plainRecord(s.livery));
  if(s.testLevel!=null) state.testLevel=s.testLevel;
  if(typeof s.rehearsal==='boolean') state.rehearsal=s.rehearsal;
  state.cutoff=s.cutoff||null; // OV-F2: belongs to one rocket, so it never carries over
  if('craft' in s) state.craftNow=s.craft?plainRecord(s.craft):null; // OV-B3: the satellite this rocket was built to carry
  if('lander' in s) state.lander=s.lander?plainRecord(s.lander):null; if('robot' in s) state.robot=s.robot?plainRecord(s.robot):null; if('outside' in s) state.outside=s.outside?plainRecord(s.outside):null; if('capsule' in s) state.capsule=s.capsule?plainRecord(s.capsule):null; // OV-B1, OV-B2, OV-P4b
  if('build' in s&&JSON.stringify(s.build)!==JSON.stringify(buildKept())){ state.build=s.build?benchClone(s.build):null; _benchBuild=null; } // the parts it was put together from
  state.rider=s.rider||0; // OV-C6.5: tonnes of probe aboard this one rocket
}
// Gate 1 quote authority. `calculateLaunchQuote` is deliberately pure: it
// receives a frozen numeric snapshot and cannot read or mutate campaign state.
function calculateLaunchQuote(input){
  const x=Object.assign({prebuilt:false,trackedBuild:false,window:false,stockAdjustedBuild:false,buildCost:0,buildCredit:0,buildSaveDays:0,buildFloorCost:0,buildFloorDays:0,stock:null,launchCost:0,testCost:0,rehearsalCost:0,buildMonths:0,testMonths:0,rehearsalMonths:0,launchMonths:1,missionDays:0,monthlyBurn:0,money:0,nowAbsDay:0,windowAbs:null,reliability:0},input||{});
  const money=v=>round2(Math.max(0,finiteRecordNumber(v)));
  const listedBuildCost=x.prebuilt?0:money(x.buildCost);
  const buildCredit=(x.prebuilt||!x.stockAdjustedBuild)?0:Math.min(listedBuildCost,money(x.buildCredit));
  const buildCost=x.prebuilt?0:money(Math.max(money(x.buildFloorCost),listedBuildCost-buildCredit));
  const listedBuildDays=daysFor(x.prebuilt?0:Math.max(0,finiteRecordNumber(x.buildMonths)));
  const buildSaveDays=(x.prebuilt||!x.stockAdjustedBuild)?0:Math.max(0,Math.round(finiteRecordNumber(x.buildSaveDays)));
  const buildDays=x.prebuilt?0:Math.max(Math.round(finiteRecordNumber(x.buildFloorDays)),listedBuildDays-buildSaveDays);
  const flightBurn=money(x.launchCost+x.testCost+x.rehearsalCost);
  const buildCarry=money(x.monthlyBurn*buildDays/DAYS_PER_MONTH);
  const launchCarry=money(x.monthlyBurn*(x.testMonths+x.rehearsalMonths+x.launchMonths));
  const missionDays=Math.max(0,Math.round(finiteRecordNumber(x.missionDays)));
  const missionCarry=money(x.monthlyBurn*missionDays/DAYS_PER_MONTH);
  const directCommit=money(buildCost+flightBurn);
  const requiredAtCommit=(x.trackedBuild&&!x.prebuilt&&!x.window)?buildCost:money(directCommit+buildCarry+launchCarry);
  const requiredAtFlight=money(flightBurn+launchCarry);
  const preparationDays=daysFor(Math.max(0,finiteRecordNumber(x.testMonths)+finiteRecordNumber(x.rehearsalMonths)));
  const launchDays=daysFor(Math.max(0,finiteRecordNumber(x.launchMonths)));
  const nominalReadyAbs=x.nowAbsDay+buildDays;
  const nominalFlightAbs=x.window&&x.windowAbs!=null?Math.max(nominalReadyAbs+preparationDays+launchDays,x.windowAbs):nominalReadyAbs+preparationDays+launchDays;
  // The calendar also advances through any gap before a committed window.
  // Include it in the forecast only. The cash gate and launch debit stay unchanged.
  const waitDays=nominalFlightAbs-nominalReadyAbs-preparationDays-launchDays;
  const waitCarry=money(x.monthlyBurn*waitDays/DAYS_PER_MONTH);
  const endToEndRunway=money(buildCost+buildCarry+flightBurn+launchCarry+waitCarry+missionCarry);
  const canCommit=x.money+0.0001>=requiredAtCommit;
  const shortfall=money(requiredAtCommit-x.money);
  let rejection=null;
  if(!canCommit){
    if(x.prebuilt) rejection={code:'FLIGHT_RUNWAY',shortfall,message:`Need ${fM(flightBurn)} for flight/test operations plus ${fM(launchCarry)} operating reserve (${fM(requiredAtCommit)} available cash required; ${fM(shortfall)} short).`};
    else if(x.trackedBuild&&!x.window) rejection={code:'BUILD_CASH',shortfall,message:`Need ${fM(buildCost)} now to commit this manufacturing order (${fM(shortfall)} short).`};
    else rejection={code:'MISSION_RUNWAY',shortfall,message:`Need ${fM(directCommit)} for hardware and flight operations plus ${fM(buildCarry+launchCarry)} operating reserve (${fM(shortfall)} short).`};
  }
  return {schema:1,prebuilt:!!x.prebuilt,trackedBuild:!!x.trackedBuild,window:!!x.window,stockAdjustedBuild:!!x.stockAdjustedBuild,cashNow:(x.trackedBuild&&!x.prebuilt&&!x.window)?buildCost:directCommit,listedBuildCost,buildCredit,buildCost,buildCarry,flightBurn,testCost:money(x.testCost),rehearsalCost:money(x.rehearsalCost),launchCarry,waitDays,waitCarry,missionCarry,requiredAtCommit,requiredAtFlight,endToEndRunway,listedBuildDays,buildSaveDays,buildDays,preparationDays,launchDays,missionDays,nominalReadyAbs,nominalFlightAbs,successProbability:finiteRecordNumber(x.reliability),stock:plainRecord(x.stock||null),canCommit,rejection};
}
function operatingMonthlyBurn(){
  return round2(Math.max(0,-liveRecurringEconomy().net));
}
function projectedLaunchMonthlyNet(prebuilt){
  // A ready article stops accruing parked-fleet maintenance the instant its exact
  // hull transfers out of Hangar. Quote the post-transfer month, not the stale
  // pre-click fleet snapshot. Other operating obligations remain unchanged.
  const departingHullOpex=prebuilt?EMPIRE_HANGAR_OPEX*(1-execOpexCut()):0;
  return round2(liveRecurringEconomy().net+departingHullOpex);
}
function projectedLaunchMonthlyBurn(prebuilt){
  return Math.max(0,-projectedLaunchMonthlyNet(prebuilt));
}
function launchCommitmentQuote(m,v,sim,prebuilt,frozenDockingBuild){
  m=asFlown(m);
  const tl=TEST_LEVELS[state.testLevel]||TEST_LEVELS[0];
  const buildMo=prebuilt?0:buildMonths(m), rehMo=state.rehearsal?REHEARSAL_MONTHS:0;
  const launchMo=canParallelLaunch(!!prebuilt,tl,rehMo,buildMo,m)?0:1;
  const {engines,parts}=prebuilt?NO_YARD_FIT:yardFit(m,v.buildCost), stockAdjustedBuild=!prebuilt&&(!!m.window||engines.total+parts.total>0); /* OV-C4.4: every order uses matching yard parts */
  const docking=dockingMissionCapability(m,frozenDockingBuild);
  const monthlyNet=projectedLaunchMonthlyNet(!!prebuilt);
  const quote=calculateLaunchQuote({prebuilt:!!prebuilt,trackedBuild:!prebuilt&&!m.window,window:!!m.window,stockAdjustedBuild,buildCost:v.buildCost,buildCredit:engines.credit+parts.credit,buildSaveDays:engines.saveDays+parts.saveDays,buildFloorCost:stockAdjustedBuild?BUILD_FLOOR_COST:0,buildFloorDays:stockAdjustedBuild?ENGINE_BUILD_FLOOR_DAYS:0,stock:{engines,parts},launchCost:v.launchCost,testCost:tl.cost||0,rehearsalCost:state.rehearsal?rehearsalCost(m):0,buildMonths:buildMo,testMonths:tl.months||0,rehearsalMonths:rehMo,launchMonths:launchMo,missionDays:m.free?0:m.days||0,monthlyBurn:Math.max(0,-monthlyNet),money:state.money,nowAbsDay:absDay(),windowAbs:state.committedWindow&&state.committedWindow.missionId===m.id?state.committedWindow.abs:null,reliability:effectiveReliability(m,v,sim,!!m.crew,docking)});
  return {...quote,monthlyNet};
}
function launchCommitmentActionView(m,v,sim){
  if(!m) return null;
  v=v||computeVehicle(); sim=sim===undefined?(m.profile?simulateMission(m):null):sim;
  const check=canLaunch(v,m,sim,false), quote=check.quote||launchCommitmentQuote(m,v,sim,false);
  const label=quote.trackedBuild
    ? `■ Commit build — ${fM(quote.buildCost)} now · flight later ${fM(quote.flightBurn)} + ${fM(quote.launchCarry)} reserve`
    : `■ Build & launch ${m.tanker?'tanker':(v.crewed?'crewed mission':'mission')} — ${fM(quote.cashNow)} now + ${fM(quote.buildCarry+quote.launchCarry)} reserve`;
  const action=makeActionDescriptor({id:`commit:${m.id}:${(state.orderSeq||0)+1}`,label,role:'primary',enabled:check.ok,disabledReason:check.ok?'':check.why,subjectType:'mission',subjectId:m.id,quote});
  return {kind:'commit',mission:m,vehicle:v,simulation:sim,check,quote,action,label};
}
function withOrderSpec(rec,work){
  const previousMission=state.activeMission, previousSpec=queueSpecSnapshot();
  return withOrderFit(rec.spec&&rec.spec.fitted||NO_FIT,()=>{ try{ state.activeMission=rec.missionId; loadOrderSpec(rec.spec); return work(); }
  finally{ state.activeMission=previousMission; loadOrderSpec(previousSpec); } });
}
function readyHullActionView(rec){
  if(!rec||!rec.id||!rec.hullId) return null;
  if(!missionById(rec.missionId)) return null; // its contract offer has been flown or has lapsed: nothing to launch it on (the Command Center used to crash here)
  return withOrderSpec(rec,()=>{
    const m=curMission(), v=computeVehicle(), sim=m&&m.profile?simulateMission(m):null;
    const check=canLaunch(v,m,sim,true,rec.spec&&rec.spec.docking), quote=check.quote||launchCommitmentQuote(m,v,sim,true);
    const label=`Fly ${rocketName(rec.hullId)} — ${fM(quote.flightBurn)} flight + ${fM(quote.launchCarry)} reserve`;
    const action=makeActionDescriptor({id:`fly:${rec.id}:${rec.hullId}`,label,role:'primary',enabled:check.ok,disabledReason:check.ok?'':check.why,subjectType:'hull',subjectId:rec.hullId,quote});
    // Project while the ordered design and its family are loaded, before restoring the draft.
    const economics=missionNetEconomics(m,v,sim,quote,orderWorth(rec));
    return {kind:'ready',record:rec,mission:m,vehicle:v,simulation:sim,check,quote,action,label,economics};
  });
}
function primaryLaunchActionView(){
  const m=curMission(); if(!m) return null;
  const ready=hangarFor(m)[0];
  return ready?readyHullActionView(ready):launchCommitmentActionView(m);
}
/* ---------- Decision-loop Phase 1: the go/no-go authority (2026-11-18) ----------
   One answer to "should I fly this?" for the bench's primary action — the waiting hull when there is one,
   else a new build. Go / risky / blocked, plus the four things the decision turns on: money (now, at the
   flight, what is left after), odds (modeled success, the team ceiling, anomaly and weather), the test
   campaign and the launch-call policy. The button's enabled state is check.ok, so the block and the button
   can't disagree; the Last Flight card's reserve and the first-flight checklist's attempt cost read
   flightAttemptCost() so every "keep this much to fly" in the game is one number. Read-only. */
const GO_REL_TARGET=0.70, GO_REL_TARGET_CREWED=0.80; /* the "recommended" bar the Flight plan and card use */
function goRelTarget(m){ return m&&m.crew>0?GO_REL_TARGET_CREWED:GO_REL_TARGET; }
/* everything it takes to build and fly the bench rocket once, carry included: the quote's end-to-end runway */
function flightAttemptCost(m){
  try{ m=m||curMission(); if(!m) return 0; const v=computeVehicle(), sim=m.profile?simulateMission(m):null;
    return launchCommitmentQuote(m,v,sim,false).endToEndRunway||0; }catch(e){ return 0; }
}
/* the success odds a given test campaign would buy on the bench design (computeVehicle carries the test bonus) */
function goTestOptions(m){
  const keep=state.testLevel, out=[];
  try{ TEST_LEVELS.forEach((t,i)=>{ state.testLevel=i; const v=computeVehicle(), sim=m.profile?simulateMission(m):null;
    out.push({level:i, name:t.name, cost:t.cost, months:t.months, rel:t.rel, odds:effectiveReliability(m,v,sim,!!m.crew), locked:!testLevelUnlocked(i)}); }); }
  finally{ state.testLevel=keep; }
  return out;
}
function launchGoNoGo(given){ /* given: a specific finished hull (Operations); otherwise the bench's own action */
  const view=given||primaryLaunchActionView(); if(!view) return null;
  const m=view.mission, q=view.quote, chk=view.check, hull=view.kind==='ready';
  const spec=hull&&view.record&&view.record.spec||null;
  const odds=q.successProbability||0, target=goRelTarget(m), ceil=teamRelCeiling();
  let rd=null; try{ rd=flightReadiness(m); }catch(e){}
  const rehearsed=hull?!!(spec&&spec.rehearsal):!!state.rehearsal, testLevel=hull?((spec&&spec.testLevel)||0):(state.testLevel||0);
  const anomaly=rd?(rehearsed?rd.anomalyRehearsed:rd.anomaly):0;
  const now=round2(q.cashNow||0), runway=round2(Math.max(q.endToEndRunway||0, now)), atFlight=round2(runway-now);
  const after=round2(state.money-runway);
  const risks=[];
  if(chk.ok){
    { const x=capsuleDoom(m); if(x) risks.push(x.text.replace(/\.$/,'').replace(/^./,c=>c.toLowerCase())); } /* OV-P4b */
    if(after<0) risks.push(hull?`you can't yet cover the flight — ${fM(-after)} short`:`you can commit the build but can't yet pay to fly it — ${fM(-after)} short`);
    if(odds<target) risks.push(`${Math.round(odds*100)}% to succeed is below the ${Math.round(target*100)}% recommended${m.crew>0?' for a crewed flight':''}`);
    if(m.crew>0&&!state.research.launch_escape) risks.push('no escape system — a failure loses the crew');
    if(ceil<1&&odds>=ceil-0.005) risks.push(`your engineering team caps this flight at ${Math.round(ceil*100)}% — staff the core departments to lift it`);
    { const present=new Set(subsystemFragilities(m,view.vehicle||computeVehicle(),view.simulation||null,!!m.crew).map(f=>f.key));
      const open=(state.investigations||[]).filter(x=>x.status==='open'&&present.has(x.sub)&&x.finding!=='oneoff');
      { const tm=plannedTeam(m), cls=missionFamClass(m); /* Phase 5: a tired team is a risk worth naming */
        [tm.director,...CONSOLE_SEATS.map(sx=>tm.console[sx.key])].filter(Boolean).forEach(id=>{ if(staffFatigue(id)>=60) risks.push(`${(personById(id)||{}).name||id} is worn out (${Math.round(staffFatigue(id))}% fatigue) — rest them or swap them out`); }); }
      open.forEach(x=>risks.push(x.finding==='flaw'?`a confirmed ${(SUBSYS_LABEL[x.sub]||x.sub).toLowerCase()} design flaw is still unfixed`:`the ${(SUBSYS_LABEL[x.sub]||x.sub).toLowerCase()} investigation is open — ${Math.round(x.est*100)}% it's a design flaw`)); } /* Phase 2 */
    unprovenParts(spec&&spec.parts,testLevel).forEach(u=>risks.push(`${u.name} is new technology — ${u.flights}/${PART_QUAL_FLIGHTS} qualification flights`)); /* eval #5: last, so a graver risk leads */
  }
  return {verdict:!chk.ok?'blocked':risks.length?'risky':'go', why:!chk.ok?(chk.why||'Not ready to fly.'):(risks[0]||''), risks,
    reason:chk.reason||null, hull, mission:m, view, check:chk, quote:q,
    economics:view.economics||missionNetEconomics(m,view.vehicle,view.simulation,q),
    money:{now, atFlight, runway, after, cash:round2(state.money)},
    odds:{success:odds, target, ceiling:ceil<1?ceil:null, anomaly, anomalyBase:rd?rd.anomaly:0, anomalyRehearsed:rd?rd.anomalyRehearsed:0, weatherGo:rd?rd.goPct:null, rehearsed},
    test:{level:testLevel, fixed:hull, options:hull?[]:goTestOptions(m)},
    team:{plan:plannedTeam(m), major:isMajorFlight(m), cls:missionFamClass(m)},
    rehearsal:{on:rehearsed, fixed:hull, cost:rehearsalCost(m), useful:!!(rd&&rd.anomaly>0)},
    policy:launchPolicy()};
}
// feasibility to queue: the design must be able to do the mission (same core checks as
// canLaunch, minus window/test/weather, which are resolved at launch), plus pay the build now.
function canQueue(m,v,sim,spare){ /* `spare`: a rocket with no job yet, built to this job's needs */
  if(!m) return {ok:false,why:'no mission'};
  // a contract offer is one flight: a second vehicle for it would be orphaned the moment the first flies
  if(!spare && jobHasRocket(m)) return {ok:false,why:'A vehicle for this contract is already being built or waiting in the hangar.'};
  if(m.tanker){
    if(v.totalDv < m.reqDv) return {ok:false,why:'Δv shortfall'};
    if(v.twr<=1.0) return {ok:false,why:'TWR ≤ 1'};
  }else if(m.profile){
    const pw=powerViable(m); if(!pw.ok) return {ok:false,why:pw.why};
    if(!sim||!sim.ok) return {ok:false,why:'a mission leg falls short'};
  }else{
    if(v.totalDv < effectiveReqDv(m)) return {ok:false,why:'Δv shortfall'};
    if(v.twr<=1.0) return {ok:false,why:'TWR ≤ 1'};
  }
  if(buildQueueList().length>=QUEUE_MAX) return {ok:false,why:'queue full'};
  const quote=launchCommitmentQuote(m,v,sim,false);
  if(!quote.canCommit) return {ok:false,why:quote.rejection.message,reason:quote.rejection.code,quote};
  return {ok:true};
}
// `committed` (new): true when this build was started by a "Launch" commit rather than the
// build-ahead-of-time "Queue this build" button — same machinery either way, just a clearer
// log line and an order flag the Command Center progress card can use if it ever wants to
// distinguish them (it currently doesn't need to).
function queueBuild(committed,requestId,opts){ /* opts (OV-C4.4): {count, source}, a run of several; source 'new' or 'refit' */
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Manufacturing')) return null;
  const m=curMission(), spec=queueSpecSnapshot(m), count=opts&&opts.count||1, source=opts&&opts.source||null;
  const intent=requestIntentFingerprint('build',Object.assign({missionId:m&&m.id,committed:!!committed,spec},opts?{count,source}:{}));
  const replay=inspectRequestReceipt(requestId,'build',intent);
  if(!replay.ok) return null;
  if(replay.replay){
    const existing=[...buildQueueList(),...hangarList()].find(rec=>rec&&rec.id===replay.receipt.resultId);
    announceAction(`Request ${requestId} already created order ${replay.receipt.resultId}; no second build or debit was applied.`);
    return existing||Object.assign({replay:true},plainRecord(replay.receipt));
  }
  if(opts){ const plan=runPlan(m,count,source); if(plan.orders.length<count){ announceAction(plan.why||'Build unavailable.'); return null; } }
  else { const v=computeVehicle(), chk=canQueue(m,v,m&&m.profile?simulateMission(m):null); if(!chk.ok){ announceAction(chk.why||'Build unavailable.'); return null; } }
  { const _ac=flightAttemptCost(m); if(_ac>0){ state.lastAttemptCost=state.lastAttemptCost||{}; state.lastAttemptCost[m.id]=round2(_ac); } } /* Phase 8: the advisor knows what a retry costs */
  const placed=withBuildSource(source,()=>placeRun(m,count,{committed:!!committed,requestId:requestId||null},order=>bookCash(-order.cost,'build',m.name,order.id))), order=placed[0], paid=round2(placed.reduce((t,o)=>t+o.cost,0)), used=placed.reduce((t,o)=>t+(o.stock?o.stock.total:0),0);
  recordRequestReceipt(requestId,'build',intent,order.id,m.id,order.id);
  log('note', count>1
    ? `Manufacturing: ordered ${count} rockets, ${serialRange(placed)}, for ${fM(paid)}. They build while you work.`
    : committed
    ? `Launch committed: ${order.name} — building now (${fmtTimeLeft(order.monthsTotal)}, ${fM(order.cost)}). Fly it from the hangar once it rolls out.`
    : `Manufacturing — queued ${order.name} (${fmtTimeLeft(order.monthsTotal)}, ${fM(order.cost)}). It builds while you work.`);
  if(used) log('note',`Assembly: ${plural(used,'part')} came from the yard, already paid for.`);
  announceAction(count>1?`${count} rockets ordered. ${fM(paid)} paid.`:`${order.name} committed once. ${fM(order.cost)} paid; order ${order.id} now owns the build.`);
  render();
  return order;
}
// runs each month in advance(): fill bay slots FIFO, progress active orders, retire finished ones to the hangar
// Time Granularity slice 3c: builds progress per DAY (parallel to per-day R&D). Slot assignment
// (FIFO into free bays) runs daily too, so an order starts the moment a bay frees. 30 days of
// perDay(1) = one month — the old monthly cadence — but step-by-day now visibly advances the build.
function tickBuildQueue(){
  const q=buildQueueList(); if(!q.length) return;
  let active=q.filter(orderWorking).length;
  for(const o of q){ if(active>=buildSlots()) break; if(!orderWorking(o)&&o.status!=='paused'){ o.started=true; o.status='building'; active++; } }
  const done=[];
  for(const o of q){ if(orderWorking(o)){ o.monthsLeft-=perDay(1); if(o.monthsLeft<=0) done.push(o); } }
  if(done.length){
    for(const o of done){
      // #119: a station-module order finishes by docking onto its facility, not by acquiring a
      // hull and landing in the hangar. Routed through dockModuleNow() -- the same function the
      // instant-contract and fly-it-yourself paths already use -- so all three stay in sync.
      if(o.kind==='station-module'){
        dockModuleNow(o.facilityId, o.moduleId, `${fM(o.cost)}, built in the assembly bays`);
        continue;
      }
      const ready=makeOrderRecord(Object.assign({},o,{status:'fulfilled',started:true,monthsLeft:0,builtAbs:absDay()}));
      assignHullToHangar(ready); hangarList().push(ready);
      log('ok',`Manufacturing — ${o.name} rolled out, ready to fly.`);
    }
    const told=done.filter(o=>!delegationOwns(o)); if(told.length) timeInterrupt(`Rolled out: ${told.map(o=>o.name).join(', ')}`); // smart time: a finished vehicle is a decision point
    state.buildQueue=q.filter(o=>o.monthsLeft>0);
  }
}
function cancelOrder(id){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Cancelling production')) return false;
  const q=buildQueueList(); const i=q.findIndex(o=>o.id===id); if(i<0) return;
  const o=q[i];
  if(!o.started){ const back=releaseOrder(o); state.money+=o.cost; bookCash(o.cost,'build',`${o.name} cancelled, refund`,o.id); log('note',`Manufacturing — cancelled ${o.name}; ${fM(o.cost)} refunded (build not yet started)${back?`, and ${plural(back,'part')} went back to the yard`:''}.`); }
  else { recordCancelled(o); log('note',`Manufacturing — scrapped ${o.name} mid-build; the committed ${fM(o.cost)} is lost.${o.refit?` ${rocketName(o.refit)} is back in storage, not refitted.`:''}`); }
  q.splice(i,1); render();
}
function scrapHangar(id){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Scrapping a vehicle')) return false;
  const h=hangarList(); const i=h.findIndex(x=>x.id===id); if(i<0) return;
  const rec=h[i], hull=hullById(rec.hullId);
  if(hull){ hull.status='scrapped'; addHullEvent(hull,'scrapped',rec.missionId); }
  log('note',`Manufacturing — scrapped ${rec.name} from the hangar${rec.hullId?` (${rocketName(rec.hullId)})`:''}.`);
  h.splice(i,1); render();
}
function hangarToBench(id){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('Opening an ordinary hangar article')) return false;
  const h=hangarList().find(x=>x.id===id); if(h){ if(!missionById(h.missionId)){ announceAction(`${rocketName(h.hullId)} has no job. Give it one in Production.`); return false; } state.activeMission=h.missionId; setTab('bench'); return true; }
  return false;
}
function hangarFor(m){ return m?hangarList().filter(h=>h.missionId===m.id):[]; }
// launch a finished vehicle: load its snapshot into the bench, validate, then fly prebuilt
function launchFromHangar(id,exactHullId,requestId){
  if(typeof guardOrdinaryAction==='function'&&!guardOrdinaryAction('An ordinary launch')) return false;
  const h=hangarList().find(x=>x.id===id); if(!h) return;
  if(!exactHullId||!requestId){ announceAction('Launch rejected: this action does not identify an exact hull and request. Refresh the owning surface and try again.'); return false; }
  if(exactHullId&&h.hullId!==exactHullId){ announceAction(`Launch rejected: action expected hull ${exactHullId}, but order ${id} owns ${h.hullId||'no hull'}.`); return false; }
  if(!missionById(h.missionId)){ announceAction(`${rocketName(h.hullId)} has no job. Give it one in Production.`); return false; }
  state.activeMission=h.missionId; loadOrderSpec(h.spec);
  const m=curMission(), chk=withOrderFit(h.spec&&h.spec.fitted||NO_FIT,()=>canLaunch(computeVehicle(),m,m.profile?simulateMission(m):null,true,h.spec&&h.spec.docking)); // prebuilt-aware (build cost already paid); docking fitment is frozen with this hull
  if(!chk.ok){ log('note',`Can’t fly ${h.name}: ${chk.why}`); announceAction(chk.why); render(); return false; }
  // Check launch()'s own early-return conditions BEFORE taking ownership of the hull. Otherwise a pending
  // decision (e.g. a research setback whose dialog hadn't surfaced yet) made launch() return after the
  // transaction was opened, stranding the hull in 'preparing' and blocking every later launch (bot, 2026-11-16).
  if(_pendingLaunch||_pendingLive||_pendingOrbitOps||_pendingSetback||_pendingRivalDisaster){
    announceAction('Resolve the decision waiting for you before launching.');
    try{ maybeShowSetback(); maybeShowRivalDisaster(); }catch(e){}
    return false;
  }
  if(knockHolds(h,m,requestId,chk.quote)) return false; /* OV-C6.7: nothing is spent until the player answers */
  const begun=beginLaunchTransaction({requestId,source:'hangar',missionId:m.id,orderId:h.id,hullId:h.hullId,
    quote:chk.quote,spec:h.spec,timing:{startedAbs:absDay()}});
  if(!begun.ok) return false;
  if(begun.replay) return true;
  state.hangar=hangarList().filter(x=>x.id!==id); // consumed by this flight
  markHullPreparing(h.hullId);
  begun.txn.applied.ownership=true;
  begun.txn.nextAction='continue-preparation';
  announceAction(`${h.name}, ${rocketName(h.hullId)}, transferred from Hangar to launch preparation.`);
  render(); // ownership changes immediately; a later decision overlay must never leave a stale Fly control behind it
  checkpointLaunchSave();
  launch(true, h.hullId, requestId, chk.quote);
  return true;
}
// ---------- CE2 slice (c): the JUGGERNAUT capstone — standing, self-funding production ----------
// The payoff for maxing the whole production tree. A juggernaut (all four production lines at
// PROD_MAX_LEVEL *and* the automated_factory research node — "the line that builds itself")
// unlocks a qualitatively new VERB: designate ONE proven design for STANDING PRODUCTION and the
// factory builds it on its own — a finished copy rolls into the hangar every month (instant: the
// self-replicating-line fantasy), up to a stock cap that scales with launch cadence, paying full
// build cost each time and never dipping below a cash reserve. Set-and-forget: paired with slice
// (b) launch cadence it sustains a standing megafleet no hand-queued company could. It can't print
// money (it SPENDS capital to make vehicles) and is bounded by the stock cap + reserve — no runaway.
const STANDING_RESERVE = 3.0;                 // never auto-spend below this much cash on hand
function isJuggernaut(){
  for(const d of PRODUCTION_DEFS){ if(prodLevel(d.key) < PROD_MAX_LEVEL) return false; }
  return !!(state.research && state.research.automated_factory);
}
function standingStockCap(){ return Math.max(2, launchPadCap()*2); } // keep ~2 months of launch tempo stocked
function standingHangarCount(){ const sp=state.standingProd; if(!sp) return 0; return hangarList().filter(h=>h.missionId===sp.missionId).length; }
// snapshot the CURRENT bench design as the standing line (must be a juggernaut + a flyable design)
function setStandingProduction(missionId){
  if(!guardOrdinaryAction('Standing production controls')) return false;
  if(!isJuggernaut()) return;
  const m = (missionId && missionById(missionId)) || curMission(); if(!m || m.proc) return; // E1.3: procedural contracts expire/rotate — not a fit for a standing repeat-build line
  const v = withOrderFit(NO_FIT,computeVehicle); const sim=m.profile?simulateMission(m):null; /* its copies are always new */
  const chk=canQueue(m,v,sim); if(!chk.ok && chk.why!=='can’t afford the build' && chk.why!=='queue full'){ log('note',`Can’t set standing production: ${chk.why}`); return; }
  const fam = activeFamily();
  state.standingProd = { missionId:m.id, missionName:m.name, name:(fam?fam.name:'Vehicle')+' — '+m.name,
    spec:queueSpecSnapshot(m.id===state.activeMission?curMission():m), units:vehicleUnits(m), buildCost:round2(v.buildCost), enabled:true };
  log('ok',`🏭 Standing production online — ${state.standingProd.name}. The line builds itself now, ${fM(state.standingProd.buildCost)}/copy, up to ${standingStockCap()} in stock.`);
  render();
}
function toggleStandingProduction(){ if(!guardOrdinaryAction('Standing production controls')) return false; if(state.standingProd){ state.standingProd.enabled=!state.standingProd.enabled; log('note',`Standing production ${state.standingProd.enabled?'resumed':'paused'}.`); render(); } }
function clearStandingProduction(){ if(!guardOrdinaryAction('Standing production controls')) return false; if(state.standingProd){ log('note',`Standing production line cleared (${state.standingProd.name}).`); state.standingProd=null; render(); return true; } return false; }
// runs each month in advance(): the line rolls one finished copy into the hangar if there's stock
// room and cash stays above the reserve. Pays full build cost and logs cadence load — real work.
function tickStandingProduction(){
  const sp=state.standingProd;
  if(!sp || !sp.enabled || !isJuggernaut()) return;
  if(standingHangarCount() >= standingStockCap()) return;        // stock full — idle until a copy is flown
  if(state.money - sp.buildCost < STANDING_RESERVE) return;      // protect the cash reserve
  state.money = round2(state.money - sp.buildCost); bookCash(-sp.buildCost,'build',`${sp.name}, standing order`);
  const ready=makeOrderRecord({ id:'sp'+(state.orderSeq=(state.orderSeq||0)+1), name:sp.name, missionId:sp.missionId,
    missionName:sp.missionName, spec:sp.spec, units:sp.units, cost:sp.buildCost, status:'fulfilled', started:true, standing:true, builtAbs:absDay() });
  assignHullToHangar(ready); hangarList().push(ready);
  state.recentBuilds=state.recentBuilds||[];                     // the standing line still loads the cadence buffer
  state.recentBuilds.push({at:absMonth(), units:sp.units});
  const _cut=absMonth()-CADENCE_WINDOW; state.recentBuilds=state.recentBuilds.filter(r=>r&&r.at>_cut);
}
// fire a one-time milestone the first time juggernaut status is reached (whichever action completes the set)
function checkJuggernaut(){
  if(isJuggernaut() && !state.juggernautReached){
    state.juggernautReached=true;
    log('info','🏆 JUGGERNAUT — every production line is maxed and the automated factory is online. Standing production unlocked: set a design and the line builds itself.');
  }
}
// bench affordance: a "queue this build" button + a "fly a ready hangar vehicle" shortcut
function benchQueueHTML(m){
  if(!m) return '';
  const v=computeVehicle(); const sim=m.profile?simulateMission(m):null;
  const cq=canQueue(m,v,sim); const ready=hangarFor(m); const slots=buildSlots(), quote=launchCommitmentQuote(m,v,sim,false);
  let html='';
  if(ready.length){
    const rec=ready[0], view=readyHullActionView(rec), q=view.quote, chk=view.check, action=view.action;
    html+=`<div class="flag ok" style="margin-top:6px">✓ ${ready.length} ${m.name} vehicle${ready.length>1?'s':''} built &amp; waiting — <button class="btn launch" style="padding:2px 8px;font-size:12px" onclick="launchFromHangar('${rec.id}','${rec.hullId}','${action.id}')" ${actionButtonAttrs(action)}>Fly from hangar · ${fM(q.flightBurn)} + ${fM(q.launchCarry)} reserve</button> <span class="dim">${esc(rocketName(rec.hullId))}</span>${chk.ok?'':`<div class="flag warn" style="margin-top:4px">${esc(chk.why)}</div>`}</div>`;
  }
  const buildLabel=`Queue ${m.name} build — ${fM(quote.buildCost)} now`;
  const buildAction=makeActionDescriptor({id:`queue:${m.id}:${(state.orderSeq||0)+1}`,label:buildLabel,role:'secondary',enabled:cq.ok,disabledReason:cq.ok?'':cq.why,subjectType:'mission',subjectId:m.id,quote});
  if(!quote.trackedBuild) html += cq.ok /* OV-F1: otherwise Commit build is this same order */
    ? `<button class="btn ghost" style="width:100%;margin-top:6px" onclick="queueBuild(false,'${buildAction.id}')" ${actionButtonAttrs(buildAction)}>⊕ Queue this build — ${fM(quote.buildCost)} now · ${fmtTimeLeft(orderMonths(m,quote))}${slots>1?` · ${slots} bay slots`:''}</button>`
    : `<button class="btn ghost" style="width:100%;margin-top:6px" ${actionButtonAttrs(buildAction)}>Queue build — ${esc(cq.why)}</button>`;
  const spare=ready.length?null:spareFor(m); if(spare) html+=`<div class="flag ok" style="margin-top:6px">✓ ${esc(orderSerial(spare))} has no job and can fly this one. <button class="link-btn" type="button" onclick="setTab('production')">Give it this job</button></div>`;
  html+=`<div style="margin-top:5px;font-size:12px"><button class="link-btn" type="button" onclick="setTab('production')">Compare ways to get this rocket, or order several</button></div>`;
  return html;
}
// CE2(c): the standing-production control — only shown to a juggernaut
function standingProductionHTML(){
  if(!isJuggernaut()) return '';
  const sp=state.standingProd, cap=standingStockCap();
  let body;
  if(sp){
    const stock=standingHangarCount();
    const stateTxt = !sp.enabled ? '<span class="dim">paused</span>'
      : stock>=cap ? `<span class="dim">stock full (${stock}/${cap}) — fly a copy to resume</span>`
      : `<span class="flag-ok-text" style="color:var(--ok)">building — ${stock}/${cap} in stock · ${fM(sp.buildCost)}/copy</span>`;
    body = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0">
        <div><b>${sp.name}</b><br><span style="font-size:12px">${stateTxt}</span></div>
        <div style="display:flex;gap:4px">
          <button class="btn ghost" style="padding:2px 8px;font-size:12px" onclick="toggleStandingProduction()">${sp.enabled?'Pause':'Resume'}</button>
          <button class="btn ghost" style="padding:2px 8px;font-size:12px" onclick="clearStandingProduction()">Clear</button>
        </div></div>`;
  }else{
    const m=curMission();
    const can = m ? (()=>{ const v=computeVehicle(); const sim=m.profile?simulateMission(m):null; const c=canQueue(m,v,sim); return c.ok||c.why==='can’t afford the build'||c.why==='queue full'; })() : false;
    body = `<div style="padding:5px 0">${can
      ? `<button class="btn" style="width:100%;padding:4px 8px;font-size:12px" onclick="setStandingProduction()">⚙ Put “${m.name}” into standing production — the line auto-builds up to ${cap} copies</button>`
      : `<span class="dim" style="font-size:12px">Bench a flyable design, then set it as your standing line — the factory builds it on its own.</span>`}</div>`;
  }
  return `<div style="margin-top:12px;border-top:1px solid #3a3320;padding-top:8px">
    <div style="font-weight:600;font-size:12px;color:#e6c14a">🏭 Standing production <span class="dim" style="font-weight:400">· juggernaut capstone · self-funding line</span></div>
    ${body}</div>`;
}
// #7 slice 6: raw-material supply chains. Each commodity wanders on a spot market;
// a contract trades a small premium for predictability over a year.
function defaultMaterialsState(){ const o={}; for(const d of MATERIAL_DEFS) o[d.key]={spot:1.0, prev:1.0, contract:null, history:[]}; return o; }
function materialState(key){ const ms=state&&state.materials; if(!ms) return null; if(!ms[key]) ms[key]={spot:1.0, prev:1.0, contract:null, history:[]}; const s=ms[key]; if(!Array.isArray(s.history)) s.history=[]; return s; }
function materialEffectivePrice(key){
  const s=materialState(key); if(!s) return 1.0;
  if(s.contract && s.contract.monthsLeft>0) return s.contract.lockedPrice;
  return s.spot;
}
/* OV-C4.4: nothing is stockpiled. An order pays the day's price and keeps it, so a cheap spell is a reason to order a run. */
function isMaterialDip(key){ const s=materialState(key); return !!(s && s.spot<=MATERIAL_DIP_THRESHOLD); }
/* ---------- #7 sub-assemblies: the Engine Yard ----------
   Named engines you pre-manufacture during downtime and stock. A vehicle build draws matching
   engines from the yard, cutting assembly TIME (the engines are already made) — and since you paid
   for them when you stocked them, the at-launch build cost drops by exactly what you pre-paid, so
   the total is unchanged (a cadence/timing tool, not a discount). Pairs with day-granular time +
   windows: build engines while you wait out a transfer window, then assemble fast when it opens. */
const ENGINE_BUILD_DAYS_BASE=20;      // days to manufacture one engine at foundry L1
const ENGINE_BUILD_DAYS_PER_FOUNDRY=3;// each foundry level shaves this off
const ENGINE_BUILD_DAYS_MIN=6;        // floor on per-engine build time
const ENGINE_ASSEMBLY_SAVE_DAYS=6;    // days shaved off a vehicle's assembly per pre-built engine fitted
const ENGINE_BUILD_FLOOR_DAYS=8;      // a vehicle still needs this much assembly even with every engine on hand
const ENGINE_STOCK_CAP=24;            // yard holds at most this many of one engine type
// #7 sub-assemblies slice 3 — bench-tested / flight-proven components. A stocked component can be
// run through a proof/static-fire campaign during downtime: it costs more and takes longer, but a
// bench-tested component fitted to a build adds a reliability bump to that flight (heritage you can
// bank). Default (untested) stock is unchanged → balance-neutral when you never bench-test.
const BENCH_TEST_COST_MULT=0.6;       // bench-testing adds this fraction of the component's unit cost
const BENCH_TEST_DAYS_MULT=0.5;       // …and this fraction of its build time (the test campaign)
const BENCH_REL_PER=0.015;            // each fitted bench-tested component adds +1.5% flight reliability
const BENCH_REL_CAP=0.06;             // …capped at +6% from proven hardware on hand
function engineUnitCost(engId){ const e=ENGINES[engId]; return e? round2(e.cost*diff().buildCostMult*eraCostMult()) : 0; } // stock charge == vehicle-build credit → cost-neutral
// #7 sub-assemblies: a propulsion-type icon for each engine so the yard reads at a glance
function engineIcon(engId){ const e=ENGINES[engId]||{};
  if(e.solid) return '🧨';                              // solid motor
  if(e.transferOnly && e.lowThrust) return '⚡';         // ion / Hall / NEP electric
  if(e.transferOnly) return '☢️';                       // nuclear-thermal (NERVA)
  if(/LH₂/.test(e.prop||'')) return '❄️';               // cryogenic hydrolox upper
  return '🔥';                                          // chemical liquid (kerolox / hypergolic / methalox)
}
function engineBuildDays(){ return Math.max(ENGINE_BUILD_DAYS_MIN, Math.round(ENGINE_BUILD_DAYS_BASE-ENGINE_BUILD_DAYS_PER_FOUNDRY*(prodLevel('foundry')-1))); }
function engineParallel(){ return prodLevel('foundry'); } // foundry level = engines built in parallel
function engineBuildBatchDays(count){ return engineBuildDays()*Math.max(1, Math.ceil(count/engineParallel())); }
function engineStockCount(engId){ const s=state.engineStock; return s? Math.max(0, Math.floor(s[engId]||0)) : 0; }
function engineStockTestedCount(engId){ const s=state.engineStockTested; return s? Math.min(engineStockCount(engId), Math.max(0, Math.floor(s[engId]||0))) : 0; } // bench-tested subset, never exceeds total
function unlockedEngines(){ return Object.keys(ENGINES).filter(id=>state.unlocked&&state.unlocked[id]); }
// every engine the current vehicle design needs (stages + boosters + transfer/lander) → {engId:count}
function vehicleEngineNeeds(m){
  const need={}, add=(eng,n)=>{ if(eng&&ENGINES[eng]&&n>0) need[eng]=(need[eng]||0)+n; };
  for(const s of (state.stages||[])) add(s.eng, s.count);
  if(boostersFitted()) add(state.boosters.eng, state.boosters.count);
  if(m && m.profile && m.modules){
    if(m.modules.includes('transfer')) add(state.transfer.eng, 1);
    if(m.modules.includes('lander')){ add(state.descent.eng,1); add(state.ascent.eng,1); }
  }
  return need;
}
function consumeEngineStock(draw){ state.engineStock=Object.assign({},state.engineStock); state.engineStockTested=Object.assign({},state.engineStockTested); /* new containers: a run is first priced on a copy */
  for(const eng in draw){ const fitTested=Math.min(draw[eng], engineStockTestedCount(eng)); // proven units are fitted (and consumed) first
    state.engineStockTested[eng]=Math.max(0, engineStockTestedCount(eng)-fitTested); state.engineStock[eng]=Math.max(0, engineStockCount(eng)-draw[eng]); } }
function canBuildEngineStock(engId, count, tested){
  count=count||1;
  if(!ENGINES[engId] || !(state.unlocked&&state.unlocked[engId])) return {ok:false, why:'Engine not unlocked.'};
  if(count<=0) return {ok:false, why:'No engines selected.'};
  if(engineStockCount(engId)+count>ENGINE_STOCK_CAP) return {ok:false, why:`Yard holds at most ${ENGINE_STOCK_CAP} of a type.`};
  const cost=round2(engineUnitCost(engId)*(tested?1+BENCH_TEST_COST_MULT:1)*count);
  if(state.money<cost) return {ok:false, why:'Not enough capital.'};
  const base=engineBuildBatchDays(count), days=base+(tested?Math.ceil(base*BENCH_TEST_DAYS_MULT):0);
  return {ok:true, cost, days};
}
function buildEngineStock(engId, count, tested){
  if(!guardOrdinaryAction('Engine-stock manufacturing')) return false;
  count=count||1;
  const chk=canBuildEngineStock(engId,count,tested); if(!chk.ok) return;
  state.money-=chk.cost; bookCash(-chk.cost,'stock',`${count} × ${(ENGINES[engId]||{}).name||'engine'}`);
  state.engineStock=state.engineStock||{};
  state.engineStock[engId]=engineStockCount(engId)+count;
  if(tested){ state.engineStockTested=state.engineStockTested||{}; state.engineStockTested[engId]=engineStockTestedCount(engId)+count; }
  const proven=engineStockTestedCount(engId);
  log('ok', `Engine yard — manufacturing ${count}× ${engineIcon(engId)} ${ENGINES[engId].name}${tested?' (bench-tested)':''} (${fM(chk.cost)}, ${chk.days} d). Stock now ${engineStockCount(engId)}${proven>0?` · ${proven} proven`:''}.`);
  advanceDays(chk.days); // the engines take calendar time to build (do it during downtime)
  if(!state.over){ render(); maybeShowSetback(); maybeShowMishap(); maybeShowRivalDisaster(); maybeShowEraInterstitial(); maybeShowDiscovery(); }
}
// OV-C4.4: tested parts help the rocket they are fitted to, and no other. An order carries its own count; the bench shows
// what the next order would take from the yard. `listed` is the rocket's price before yard parts.
function benchRelBonus(m,listed){
  if(!m) return 0;
  const f=orderFit(), y=f?null:yardFit(m,listed===undefined?computeVehicle().buildCost:listed);
  return Math.min(BENCH_REL_CAP, BENCH_REL_PER*(f?f.tested||0:y.engines.tested+y.parts.tested));
}

/* ===== #7 sub-assemblies slice 2 — structures & habitats ==============================
   The same cadence-tool pattern as the Engine Yard, extended to the rest of the airframe:
   pre-fabricate named STRUCTURAL sub-assemblies during downtime and stock them. A vehicle
   assembly draws matching components — a stage TANK SET per stage (keyed by tank material)
   and a crew-module HABITAT per crewed flight (keyed by ECLSS tier). Cost-neutral (charged
   when stocked, credited at assembly → only the payment TIMING shifts) and each fitted
   component shaves PART_ASSEMBLY_SAVE_DAYS off the build. state.partStock is keyed by a
   composite "kind:sub" key ("tank:steel", "hab:closed"). Foundry level builds in parallel
   and shortens per-unit build time, exactly like the engine yard. */
const PART_BUILD_DAYS_BASE=16;        // days to fabricate one structural component at foundry L1
const PART_BUILD_DAYS_PER_FOUNDRY=2;  // each foundry level shaves this off
const PART_BUILD_DAYS_MIN=5;          // floor on per-component build time
const PART_ASSEMBLY_SAVE_DAYS=5;      // days shaved off assembly per pre-built component fitted
const PART_STOCK_CAP=12;              // yard holds at most this many of one component type
const TANK_UNIT_BASE=0.15;            // representative stage tank-set fabrication cost ($M, before material × difficulty)
const HAB_UNIT_BASE=0.3;             // representative crew-module pressure-vessel fabrication cost ($M)
                                     // kept modest so a fitted component's credit never exceeds even a small vehicle's buildCost
function partCompName(key){ const [kind,sub]=key.split(':');
  if(kind==='tank') return (TANK_MATERIALS[sub]||TANK_MATERIALS.standard).name+' tank set';
  if(kind==='hab')  return (ECLSS[sub]||ECLSS.open).name+' crew module';
  return key; }
// an icon per structural sub-assembly — tank materials read by their property, crew modules by their recycling tier
function partCompIcon(key){ const [kind,sub]=key.split(':');
  if(kind==='tank') return sub==='alli'?'🪶':sub==='steel'?'🔩':'🛢️';   // lightweight Al-Li / rugged steel / baseline aluminum
  if(kind==='hab')  return sub==='closed'?'🌱':sub==='partial'?'♻️':'🧑‍🚀'; // closed-loop / recovery / open-loop life support
  return '🛠️'; }
// per-unit fabrication cost — charged at stock, credited at assembly (cost-neutral, like engines)
function partCompCost(key){ const [kind,sub]=key.split(':');
  if(kind==='tank'){ const t=TANK_MATERIALS[sub]||TANK_MATERIALS.standard; return round2(TANK_UNIT_BASE*t.costMult*diff().buildCostMult*eraCostMult()); }
  if(kind==='hab'){  const t=ECLSS[sub]||ECLSS.open; return round2((HAB_UNIT_BASE+0.4*t.sysBase)*diff().buildCostMult*eraCostMult()); }
  return 0; }
function partCompBuildable(key){ const [kind,sub]=key.split(':');
  if(kind==='tank') return !!TANK_MATERIALS[sub]&&partUnlocked('tank',sub);
  if(kind==='hab'){ const t=ECLSS[sub]; return !!(t && (!t.research || (state.research&&state.research[t.research]))); }
  return false; }
function partStockCount(key){ const s=state.partStock; return s? Math.max(0, Math.floor(s[key]||0)) : 0; }
function partStockTestedCount(key){ const s=state.partStockTested; return s? Math.min(partStockCount(key), Math.max(0, Math.floor(s[key]||0))) : 0; } // bench-tested subset
function partBuildDays(){ return Math.max(PART_BUILD_DAYS_MIN, Math.round(PART_BUILD_DAYS_BASE-PART_BUILD_DAYS_PER_FOUNDRY*(prodLevel('foundry')-1))); }
function partParallel(){ return prodLevel('foundry'); } // foundry level = components built in parallel
function partBuildBatchDays(count){ return partBuildDays()*Math.max(1, Math.ceil(count/partParallel())); }
// the structural components the catalog can stock right now (current tank material + reachable ECLSS tiers)
function stockablePartKeys(){
  const keys=['tank:'+curParts().tank];
  for(const id in ECLSS){ if(partCompBuildable('hab:'+id)) keys.push('hab:'+id); }
  return keys;
}
// every structural sub-assembly the current vehicle design needs → {compKey:count}
function vehiclePartNeeds(m){
  const need={};
  const stageN=(state.stages||[]).length + (boostersFitted()?1:0); // one tank set per stage + a booster set
  if(stageN>0) need['tank:'+curParts().tank]=stageN;
  if(m && m.crew>0) need['hab:'+state.eclss]=1; // a crewed flight needs its pressurized crew module
  return need;
}
function consumePartStock(draw){ state.partStock=Object.assign({},state.partStock); state.partStockTested=Object.assign({},state.partStockTested);
  for(const key in draw){ const fitTested=Math.min(draw[key], partStockTestedCount(key)); // proven units fitted (and consumed) first
    state.partStockTested[key]=Math.max(0, partStockTestedCount(key)-fitTested); state.partStock[key]=Math.max(0, partStockCount(key)-draw[key]); } }
function canBuildPartStock(key, count, tested){
  count=count||1;
  if(!partCompBuildable(key)) return {ok:false, why:'Component not available.'};
  if(count<=0) return {ok:false, why:'Nothing selected.'};
  if(partStockCount(key)+count>PART_STOCK_CAP) return {ok:false, why:`Yard holds at most ${PART_STOCK_CAP} of a type.`};
  const cost=round2(partCompCost(key)*(tested?1+BENCH_TEST_COST_MULT:1)*count);
  if(state.money<cost) return {ok:false, why:'Not enough capital.'};
  const base=partBuildBatchDays(count), days=base+(tested?Math.ceil(base*BENCH_TEST_DAYS_MULT):0);
  return {ok:true, cost, days};
}
function buildPartStock(key, count, tested){
  if(!guardOrdinaryAction('Component-stock manufacturing')) return false;
  count=count||1;
  const chk=canBuildPartStock(key,count,tested); if(!chk.ok) return;
  state.money-=chk.cost; bookCash(-chk.cost,'stock','Tanks and modules');
  state.partStock=state.partStock||{};
  state.partStock[key]=partStockCount(key)+count;
  if(tested){ state.partStockTested=state.partStockTested||{}; state.partStockTested[key]=partStockTestedCount(key)+count; }
  const proven=partStockTestedCount(key);
  log('ok', `Structures yard — fabricating ${count}× ${partCompIcon(key)} ${partCompName(key)}${tested?' (bench-tested)':''} (${fM(chk.cost)}, ${chk.days} d). Stock now ${partStockCount(key)}${proven>0?` · ${proven} proven`:''}.`);
  advanceDays(chk.days); // structural components take calendar time to fabricate (do it during downtime)
  if(!state.over){ render(); maybeShowSetback(); maybeShowMishap(); maybeShowRivalDisaster(); maybeShowEraInterstitial(); maybeShowDiscovery(); }
}
function materialBlendMult(){
  let acc=MATERIAL_BASELINE_SHARE;
  for(const d of MATERIAL_DEFS) acc += d.share * materialEffectivePrice(d.key);
  return acc;
}
function materialCostMult(){ return materialBlendMult(); }
function materialPriceTick(){
  if(!state.materials) state.materials=defaultMaterialsState();
  for(const d of MATERIAL_DEFS){
    const s=materialState(d.key);
    s.prev=s.spot;
    s.spot=clampA(round2(s.spot + (1.0 - s.spot)*MATERIAL_PRICE_REVERT + (campaignRandom()-0.5)*2*MATERIAL_PRICE_WALK), MATERIAL_PRICE_MIN, MATERIAL_PRICE_MAX);
    s.history.push(s.spot);
    if(s.history.length>MATERIAL_HISTORY_LEN) s.history.splice(0, s.history.length-MATERIAL_HISTORY_LEN);
    if(s.contract){ s.contract.monthsLeft--; if(s.contract.monthsLeft<=0){ log('note', `Supply — ${d.name} contract expired; back to spot pricing (${s.spot.toFixed(2)}×).`); s.contract=null; } }
  }
}
// Note: the 12-mo contract-lock offer was retired with the market collapse (weak-pull surface).
// materialPriceTick() above still resolves/decrements any contract already on a legacy save so an
// in-progress lock finishes out and expires cleanly; nothing can newly sign one.
function materialSparklineSVG(key, width, height){
  width = width||120; height = height||24;
  const s = materialState(key); if(!s) return '';
  const pts = (s.history && s.history.length) ? s.history.slice(-MATERIAL_HISTORY_LEN) : [s.spot];
  const lo = MATERIAL_PRICE_MIN, hi = MATERIAL_PRICE_MAX, range = hi - lo;
  const pad = 2, w = width-pad*2, h = height-pad*2;
  const xFor = i => pad + (pts.length<=1 ? w/2 : (i/(pts.length-1))*w);
  const yFor = v => pad + h - ((Math.max(lo,Math.min(hi,v))-lo)/range)*h;
  const path = pts.map((v,i)=>(i===0?'M':'L')+xFor(i).toFixed(1)+' '+yFor(v).toFixed(1)).join(' ');
  const baselineY = yFor(1.0).toFixed(1);
  const cur = pts[pts.length-1];
  const color = cur>1.05?'var(--bad)':(cur<0.95?'var(--ok)':'var(--ink)');
  const last = pts.length ? `<circle cx="${xFor(pts.length-1).toFixed(1)}" cy="${yFor(cur)}" r="1.8" fill="${color}"/>` : '';
  // Legacy contract-lock band: only drawn if an old save still has one resolving out
  // (new locks can no longer be signed — the offer was retired with the market collapse).
  const lockColor = '#e6c14a';
  let lockLine = '';
  if (s.contract && isFinite(s.contract.lockedPrice)) {
    const y = yFor(s.contract.lockedPrice).toFixed(1);
    lockLine = `<line x1="${pad}" x2="${width-pad}" y1="${y}" y2="${y}" stroke="${lockColor}" stroke-width="0.9" opacity="0.95"/>`;
  }
  // Dip-band shading: the buying threshold, so the strip reads "on sale" at a glance.
  const dipY = yFor(MATERIAL_DIP_THRESHOLD).toFixed(1);
  const dipBand = `<rect x="${pad}" y="${dipY}" width="${width-pad*2}" height="${(pad+h-parseFloat(dipY)).toFixed(1)}" fill="var(--ok)" opacity="0.08"/>`;
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block" aria-label="${key} spot-price history">
    ${dipBand}
    <line x1="${pad}" x2="${width-pad}" y1="${baselineY}" y2="${baselineY}" stroke="#444" stroke-width="0.6" stroke-dasharray="2 2"/>
    ${lockLine}
    <path d="${path}" fill="none" stroke="${color}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${last}
  </svg>`;
}
// #28: a generic auto-scaling sparkline for any numeric series (dashboard trend lines).
// Auto-fits to the data's own min/max (optionally clamped via opts.min/opts.max, e.g. 0..100
// for a percentage), draws a flat centred line for empty/constant series, and tints the
// stroke green when the series ended up rising vs its start, red when falling.
function sparklineSVG(points, opts){
  opts=opts||{};
  const width=opts.width||124, height=opts.height||30, pad=3;
  let pts=(points&&points.length)?points.slice():[0];
  if(pts.length===1) pts=[pts[0],pts[0]]; // a single sample → a flat line, not a dot
  let lo=Math.min.apply(null,pts), hi=Math.max.apply(null,pts);
  if(opts.min!=null) lo=Math.min(lo,opts.min);
  if(opts.max!=null) hi=Math.max(hi,opts.max);
  if(hi-lo<1e-9){ hi=lo+1; lo=lo-1; }              // constant series → centre the line
  const w=width-pad*2, h=height-pad*2, range=hi-lo;
  const xFor=i=> pad + (i/(pts.length-1))*w;
  const yFor=v=> pad + h - ((v-lo)/range)*h;
  const path=pts.map((v,i)=>(i===0?'M':'L')+xFor(i).toFixed(1)+' '+yFor(v).toFixed(1)).join(' ');
  const cur=pts[pts.length-1], first=pts[0];
  const color=opts.color || (cur>=first?'var(--ok)':'var(--bad)');
  const area=`<path d="${path} L ${xFor(pts.length-1).toFixed(1)} ${(height-pad).toFixed(1)} L ${xFor(0).toFixed(1)} ${(height-pad).toFixed(1)} Z" fill="${color}" opacity="0.10"/>`;
  const dot=`<circle cx="${xFor(pts.length-1).toFixed(1)}" cy="${yFor(cur).toFixed(1)}" r="1.9" fill="${color}"/>`;
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block;width:100%" preserveAspectRatio="none" aria-label="${opts.label||'trend'}">${area}<path d="${path}" fill="none" stroke="${color}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/>${dot}</svg>`;
}
// Finances tab: a diverging bar chart around a zero baseline — unlike sparklineSVG (one line,
// one trend color), monthly net can cross zero month to month, so each bar gets its own
// green/red rather than the series as a whole reading as one color.
function netFlowBarsSVG(points, opts){
  opts=opts||{};
  const width=opts.width||520, height=opts.height||70, pad=4;
  const pts=(points&&points.length)?points.slice():[0];
  const lo=Math.min(0,...pts), hi=Math.max(0,...pts);
  const range=(hi-lo)||1;
  const w=width-pad*2, h=height-pad*2;
  const zeroY=pad+h-((0-lo)/range)*h;
  const bw=Math.max(1.5, (w/pts.length)*0.7);
  const bars=pts.map((v,i)=>{
    const cx=pad+(i+0.5)*(w/pts.length);
    const vy=pad+h-((v-lo)/range)*h;
    const y=Math.min(vy,zeroY), bh=Math.max(0.6,Math.abs(vy-zeroY));
    const col=v>=0?'var(--ok)':'var(--bad)';
    return `<rect x="${(cx-bw/2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${col}" opacity="0.85"/>`;
  }).join('');
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block;width:100%" preserveAspectRatio="none" aria-label="${opts.label||'monthly net cash flow'}">
    <line x1="${pad}" y1="${zeroY.toFixed(1)}" x2="${width-pad}" y2="${zeroY.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>
    ${bars}</svg>`;
}
// #28: one labelled sparkline cell for the dashboard trend strip.
function metricSpark(label, arr, opts){
  return `<div class="spark-cell"><div class="spark-k">${label}</div>${sparklineSVG(arr||[], opts)}</div>`;
}
// #7 visualization #1: cadence load gauge — horizontal bar of recent-build load
// vs. sustainable capacity, with the 100% surcharge threshold marked. Visual scale
// runs 0..1.5 so over-capacity overflow is visible without dwarfing normal ops.
function cadenceGaugeSVG(width, height){
  width = width||160; height = height||10;
  const load = Math.max(0, cadenceLoad());
  const surch = cadenceSurcharge();
  const maxScale = 1.5;
  const pad = 1, w = width - pad*2, h = height - pad*2;
  const fillFrac = Math.min(load, maxScale) / maxScale;
  const thresholdX = pad + (1.0/maxScale)*w;
  const color = surch>0?'var(--bad)':(load>0.8?'var(--warn)':(load>0?'var(--ok)':'#3a3a3a'));
  const overFrac = Math.max(0, Math.min(load, maxScale) - 1.0) / maxScale;
  const okW  = Math.min(fillFrac, 1.0/maxScale) * w;
  const overW = overFrac * w;
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block" aria-label="Build cadence load gauge">
    <rect x="${pad}" y="${pad}" width="${w}" height="${h}" rx="2" fill="#1b1b1b" stroke="#333" stroke-width="0.6"/>
    <rect x="${pad}" y="${pad}" width="${okW.toFixed(1)}" height="${h}" rx="2" fill="${load>0.8&&surch===0?'var(--warn)':'var(--ok)'}" opacity="0.85"/>
    ${overW>0?`<rect x="${thresholdX.toFixed(1)}" y="${pad}" width="${overW.toFixed(1)}" height="${h}" fill="var(--bad)" opacity="0.9"/>`:''}
    <line x1="${thresholdX.toFixed(1)}" x2="${thresholdX.toFixed(1)}" y1="0" y2="${height}" stroke="#e6c14a" stroke-width="1" stroke-dasharray="2 1"/>
  </svg>`;
}
function productionUpkeep(){ let u=0; for(const d of PRODUCTION_DEFS) u+=d.upkeep*(prodLevel(d.key)-1); return round2(u); }
/* ---------- CE4(a): empire operating expense — the cost of HOLDING ambition ----------
   Late game, passive income (facility production, Belt royalties, gov funding, passive
   contracts) stacked against a FLAT overhead, so a sprawling company coasted to victory.
   empireOpex() is a carrying cost that scales with the size of what you've built: every
   off-world facility module, every tonne parked in the LEO depot, the Belt mining
   operation, every vehicle idling in the hangar, and every research division you've stood
   up. It is derived ENTIRELY from existing state — a fresh company owns none of these — so
   it is exactly $0 early and the early-game tuning is untouched. It bends the curve only as
   the empire grows: ambition is no longer free to hold. (add-to, don't-take-away: a NEW
   monthly cost; the old overhead path is unchanged.) No new state, no SAVE bump. */
const EMPIRE_FAC_OPEX_BASE=0.6;    // $M/mo to operate a built off-world facility (life support, comms, staff rotation)
const EMPIRE_FAC_OPEX_MODULE=0.45; // + per additional module — expansion buys income AND carrying cost
const EMPIRE_DEPOT_OPEX=0.02;      // $M/mo per tonne held in the LEO depot (boil-off management, station-keeping)
/* Phase 4/7 (comprehensive evaluation 2026-11-19): the depot has a capacity, and production beyond it is exported.
   Measured: a lunar ISRU plant pours ~3.2 t/mo into the LEO depot; with no cap and holding opex per tonne, ten years
   of an Industrial base cost ~$7.7M/mo in storage unless the player kept selling by hand — the bot never did, and its
   infrastructure strategy went bankrupt every seed. Now the overflow is sold at the market rate each month (vented if
   the program has no Orbital Depot research to trade with), so ISRU is an export business, not a storage bill. */
const DEPOT_CAP_BASE=40, DEPOT_CAP_PER_MODULE=60;
function depotCapacity(){ const fs=facilityState('leo_station'); const n=fs&&facilityBuilt('leo_station')?facilityModuleList(fs).filter(id=>modIs(id,'depot_mod')).length:0; return DEPOT_CAP_BASE+DEPOT_CAP_PER_MODULE*n; }
function exportDepotOverflow(){
  const over=round2((state.depot||0)-depotCapacity()); if(!(over>0)) return 0;
  state.depot=round2(state.depot-over);
  if(state.research&&state.research.orbital_depot){ const rev=round2(over*fuelSellPrice()); state.money+=rev; bookCash(rev,'sale','Surplus propellant'); if(over>=0.5) log('ok',`Depot full (${depotCapacity()} t) — exported ${over.toFixed(1)} t of propellant for +${fM(rev)}.`); return rev; }
  if(over>=0.5) log('note',`Depot full (${depotCapacity()} t) — ${over.toFixed(1)} t of propellant vented. Orbital Depot research lets you sell the surplus.`);
  return 0;
}
const EMPIRE_BELT_OPEX=1.5;        // $M/mo to keep the platinum-group Belt claim operating (against its +$4.5M royalty)
const EMPIRE_HANGAR_OPEX=0.15;     // $M/mo to keep each parked vehicle flight-ready
const EMPIRE_DIV_OPEX=0.25;        // $M/mo standing overhead per research division you've actually invested in
function capitalizedDivisionCount(){ return DIVISIONS.filter(d=>divisionCapitalized(d.id)).length; }
function expandedDivisionOpex(){ return round2(capitalizedDivisionCount()*EMPIRE_DIV_OPEX*(1-execOpexCut())); }
function empireOpex(){
  let o=0;
  for(const id in (state.facilities||{})){ // off-world facilities: every module costs to run
    if(!facilityBuilt(id)||facilityMothballed(id)) continue; /* Phase 7: mothballed — no carrying cost */
    const mod=Math.max(1, facilityState(id).modules||1);
    o += EMPIRE_FAC_OPEX_BASE + EMPIRE_FAC_OPEX_MODULE*(mod-1) + tourCost(id); // OV-B6: longer tours mean fewer rides
  }
  if(stationServiceTier()<3) o += EMPIRE_DEPOT_OPEX*Math.max(0, state.depot||0);  /* eval #6: an Orbital Depot looks after it */               // LEO propellant holding
  if((state.pgmRoyalty||0)>0) o += EMPIRE_BELT_OPEX;                  // Belt mining operation
  o += EMPIRE_HANGAR_OPEX*hangarList().length;                       // standing fleet maintenance
  for(const id in (state.divisions||{})){                            // only explicitly trained/capitalized divisions carry standing operations
    if(divisionCapitalized(id)) o += EMPIRE_DIV_OPEX;                // experience alone remains a quality gain, not a hidden subscription
  }
  return round2(o*(1-execOpexCut())); // executives trim monthly overhead (0 when unstaffed; opex is already $0 early)
}
function prodUpgradeCost(key){ const d=prodDef(key); return round2(d.baseCost*prodLevel(key)); } // escalates with level
function canUpgradeProduction(key){
  const d=prodDef(key); if(!d) return {ok:false,why:'Unknown line.'};
  if(prodLevel(key)>=PROD_MAX_LEVEL) return {ok:false,why:'At maximum capacity.'};
  if(state.money<prodUpgradeCost(key)) return {ok:false,why:'Not enough capital.'};
  return {ok:true};
}
function upgradeProduction(key){
  if(!guardOrdinaryAction('Production expansion')) return false;
  const chk=canUpgradeProduction(key); if(!chk.ok) return;
  const d=prodDef(key), cost=prodUpgradeCost(key);
  state.money-=cost; bookCash(-cost,'factory',d.name);
  advance(d.months); // construction/installation — capacity comes online after the build
  if(state.over){ render(); return; }
  if(!state.production) state.production={bays:1,foundry:1,pads:1};
  state.production[key]=prodLevel(key)+1; recordEvent('site','ok',`${d.name} expanded to level ${state.production[key]}.`,[],{note:`The company paid ${fM(cost)} for it.`});
  log('ok',`${d.icon} ${d.name} expanded to level ${state.production[key]} — +${fM(d.upkeep)}/mo upkeep.`);
  render();
}
/* ---------- M2: LEO propellant market ---------- */
function fuelBuyPrice(){ return round2(state.fuelPrice*(1+FUEL_SPREAD)); }          // what you pay to acquire fuel in LEO
function fuelSellPrice(){ return round2(state.fuelPrice*(1-FUEL_SPREAD)); }         // baseline market rate you receive
function buyFuel(t){
  if(!guardOrdinaryAction('Propellant trading')) return false;
  if(!state.research.orbital_depot) return;
  t=round2(t); if(t<=0) return;
  const cost=round2(t*fuelBuyPrice());
  if(state.money<cost) return;
  state.money-=cost; bookCash(-cost,'supply',`${t.toFixed(1)} t of propellant`); state.depot=round2(state.depot+t);
  log('note',`Bought ${t.toFixed(1)} t propellant for −${fM(cost)} at ${fM(fuelBuyPrice())}/t — depot now ${state.depot.toFixed(1)} t.`);
  render();
}
function sellFuel(t){
  if(!guardOrdinaryAction('Propellant trading')) return false;
  if(!state.research.orbital_depot) return;
  t=round2(Math.min(t, state.depot)); if(t<=0) return;
  let revenue=0, premiumSold=0;
  if(state.fuelBuyer && state.fuelBuyer.cap>0){ // fill a rival's premium buy order first
    const bt=round2(Math.min(t, state.fuelBuyer.cap));
    revenue+=bt*state.fuelBuyer.price; premiumSold=bt;
    state.fuelBuyer.cap=round2(state.fuelBuyer.cap-bt);
    if(state.fuelBuyer.cap<=0){ log('note',`Market — ${state.fuelBuyer.name}'s buy order is filled.`); }
  }
  const rest=round2(t-premiumSold); if(rest>0) revenue+=rest*fuelSellPrice();
  revenue=round2(revenue);
  state.depot=round2(state.depot-t); state.money+=revenue; bookCash(revenue,'sale',`${t.toFixed(1)} t of propellant`);
  log('ok',`Sold ${t.toFixed(1)} t propellant for +${fM(revenue)}${premiumSold>0?` (${premiumSold.toFixed(1)} t to ${state.fuelBuyer?state.fuelBuyer.name:'a buyer'} at premium)`:''}.`);
  render();
}

// CE1: apply the effects of a rival claiming a "first" (extracted so both the agent
// loop and any future trigger share one path). Fires once per goal, recorded in
// state.rivalFired so it survives across months and isn't re-logged.
function fireRivalFirst(r, f){
  const key=r.id+'|'+f.name;
  if(state.rivalFired[key]) return;
  state.rivalFired[key]=true; (state.rivalDates=state.rivalDates||{})[key]=absMonth();
  state.rivalThreat=state.rivalThreat||{}; state.rivalThreat[r.id]=(state.rivalThreat[r.id]||0)+1;
  log('rival', `${r.flag} ${r.name} claims: ${f.name} (${state.year})`);
  const _taunt=rivalVoiceLine(r,'taunt'); // P4: per-profile communiqué (flavor only)
  if(_taunt) log('rival', `${r.flag} ${r.name}: “${_taunt}”`);
  // #8: national prestige — a rival's first stings the home crowd, but far less if you'd already done it
  const ours=!!f.missionId&&featDone(f.missionId);
  recordEvent('rival','rival',`${r.name}: ${f.name}.`,[aboutRival(r),aboutJob(missionById(f.missionId))],{note:ours?'You had already done it.':f.missionId?'You had not done it yet.':''});
  addSupport(ours ? supportDelta('rivalFirstDone') : supportDelta('rivalFirst'), ours ? 'rivalFirstDone' : 'rivalFirst');
  if(f.missionId && !ours && !state.scooped[f.missionId]){
    state.scooped[f.missionId]=true;
    const mm=MISSIONS.find(x=>x.id===f.missionId);
    log('bad', `Scooped: ${r.name} beat you to "${mm.name}" — its first-time payout is cut to ${Math.round(SCOOP_PAYOUT_MULT*100)}% (rep reward unaffected).`);
    pushFrontPage('scoop', '📰', `Scooped: ${r.name} claims ${mm.name}`, `Their first-time payout on it is cut to ${Math.round(SCOOP_PAYOUT_MULT*100)}%.`,{about:['rival',r.id]});
  } else pushFrontPage('rival', r.flag, `${r.name} claims: ${f.name}`, ours ? `${state.year} — ${r.name} matches a milestone your program reached first.` : `${state.year} — ${r.name} reaches a milestone your own program hasn't.`,{about:['rival',r.id]});
  if(f.marketImpact){ // M5: a rival's cost/reuse breakthrough triggers an industry price war
    state.rivalThreat[r.id]+=1;
    state.econEvents.push({id:'pricewar_'+r.id, label:`${r.name} price pressure`, kind:'bad', payoutMult:f.marketImpact.payoutMult, monthsLeft:f.marketImpact.months});
    log('rival', `${r.flag} ${r.name}: ${f.marketImpact.note} — industry launch payouts ×${f.marketImpact.payoutMult} for ${f.marketImpact.months} mo. Adapt or be undercut.`);
  }
}
// CE1: how many flagship "firsts" the PLAYER has banked — the rival's race yardstick.
function playerFirstsScore(){ return Object.keys(state.completed||{}).length; }
// CE1: seed (or migrate) a rival's agent state. Back-compat: a save with goals already
// fired by the OLD calendar code (state.rivalFired) advances `idx` past them so they're
// never re-fired, and prevYear picks up where the timeline left off.
/* credit the savings a rival would have made over the years the world clock skipped */
function creditRivalLead(r,rs,jump,year){
  if(rs.idx>=r.firsts.length) return;
  const f=r.firsts[rs.idx], prof=RIVAL_PROFILES[r.id]||{income:1};
  const open=(rs.prevYear==null)?f.year-RIVAL_FIRST_RUNWAY:rs.prevYear;
  const yrs=Math.max(0, Math.min(jump, year-open));
  const window=Math.max(RIVAL_MIN_WINDOW, f.year-open), cost=prof.income*12*window;
  if(rs.prevYear==null) rs.prevYear=open;
  rs.capital=Math.max(rs.capital||0, Math.min(cost*RIVAL_CATCHUP_CAP, (rs.capital||0)+prof.income*12*yrs*(rs.momentum||1)));
}
function syncRivalLead(){
  const lead=frontierLeadYears(), prev=state.rivalLead||0;
  if(lead<=prev) return 0;
  const jump=lead-prev; state.rivalLead=lead;
  for(const r of RIVALS) creditRivalLead(r,rivalStateFor(r),jump,rivalYear());
  log('rival',`The world has caught up with your program — rival agencies are ${lead} years ahead of history now too.`);
  return jump;
}
function seedRivalState(r){
  const rs={ capital:0, momentum:1.0, idx:0, prevYear:null };
  for(let i=0;i<r.firsts.length;i++){ if(state.rivalFired[r.id+'|'+r.firsts[i].name]) rs.idx=i+1; else break; }
  if(rs.idx>0){ const last=r.firsts[rs.idx-1]; rs.prevYear=Math.max(last.year, rivalYear()); } // step 6: the world clock
  return rs;
}
function rivalStateFor(r){
  state.rivalState=state.rivalState||{};
  if(!state.rivalState[r.id]) state.rivalState[r.id]=seedRivalState(r);
  return state.rivalState[r.id];
}
// CE1 slice (a): the rival AGENT turn — replaces the calendar-only checkRivalFirsts.
// Each rival accrues budget·momentum into capital and buys its next goal when capital
// clears the cost; momentum tracks the race (ahead → faster, dominated → rubber-banded).
function tickRivals(options){
  options=options||{};
  const playerScore=playerFirstsScore();
  const crowd=rivalCrowdFactor(); // CE1(b): contract crowding slows every rival's saving
  syncRivalLead(); // step 6: rivals keep pace with the frontier
  for(const r of RIVALS){
    const f=rivalMonth(r,rivalStateFor(r),rivalYear(),playerScore,crowd,options.administration?null:maybeRivalDisaster); // transient rescue decisions cannot safely interrupt the persisted administrative clock
    if(f) fireRivalFirst(r,f);
  }
}
/* One month of one rival. OV-C3.4: the forecast runs this same rule on a copy, so it can only be wrong about what has not
   happened yet (a disaster, a poached team, a Program that moves the world clock). Returns the first it claims, if any. */
function rivalMonth(r,rs,year,playerScore,crowd,disaster){
  const prof=RIVAL_PROFILES[r.id]||{income:1.0};
  // --- momentum: drift toward a target set by how far ahead/behind the rival is ---
  const lead=rs.idx-playerScore; // >0 rival ahead of player on firsts, <0 player ahead
  let targetMom=clampA(1.0+lead*RIVAL_MOM_SENS, RIVAL_MOM_MIN, RIVAL_MOM_MAX);
  if(lead<0) targetMom=Math.max(targetMom, RIVAL_MOM_RUBBER); // rubber-band: never fully stall
  rs.momentum+=(targetMom-rs.momentum)*RIVAL_MOM_DRIFT;
  if(rs.idx>=r.firsts.length) return null; // rival has claimed all its goals
  const f=r.firsts[rs.idx];
  if(rs.prevYear==null) rs.prevYear=f.year-RIVAL_FIRST_RUNWAY; // debut saving window opens here
  if(year<rs.prevYear) return null; // saving window not open yet (keeps early game quiet) — step 6: world clock
  if(disaster) disaster(r, rs);
  const window=Math.max(RIVAL_MIN_WINDOW, f.year-rs.prevYear), cost=prof.income*12*window;
  rs.capital+=prof.income*rs.momentum*crowd; // monthly accrual, sped/slowed by momentum & market crowding
  if(rs.capital<cost||year<f.year-RIVAL_MAX_PULL_IN) return null; // historical floor — no absurdly early firsts
  rs.capital-=cost; rs.prevYear=year; rs.idx++;
  return f;
}
// CE1(b) · Contract crowding — every active passive contract you hold removes income from
// the market the rivals draw on, slowing their saving (cap RIVAL_CROWD_CAP). 1.0 = no squeeze.
function rivalCrowdFactor(){
  const n=(state.passiveContracts||[]).length;
  return 1 - Math.min(RIVAL_CROWD_CAP, n*RIVAL_CROWD_PER);
}
// CE1(b) · Firsts-denial — when you complete a mission, any rival still chasing it as a goal
// loses momentum (and, if it was their *active* target, the capital saved toward it). Beating
// a rival to a first doesn't just cut your scoop penalty — it materially slows their program.
/* OV-C5.4: a feat is who did it first; a contract is a job with its own orbit, pay and Program credit. A crew that has spent a week in orbit has been
   to orbit, whichever job they flew, so no rival can be first any more. The contract itself stays open and pays as if unflown. */
const FEAT_SHOWN_BY={first_sat:m=>missionReachesOrbit(m), crew_orbit:m=>m.crew>0&&missionReachesOrbit(m), jupiter_flyby:m=>m.id==='jupiter_orbit', belt_survey:m=>m.id==='belt_mining'};
function featDone(mid,except){ const by=FEAT_SHOWN_BY[mid]; return !!(state.completed[mid]&&mid!==except)||(!!by&&MISSIONS.some(m=>m.id!==except&&state.completed[m.id]&&by(m))); }
let _raceLead={}; /* months a rival was behind when we got there, for the message that follows */
function creditFeats(m){
  for(const r of RIVALS) for(const f of r.firsts){ const mid=f.missionId; if(!mid||(mid!==m.id&&!(FEAT_SHOWN_BY[mid]&&FEAT_SHOWN_BY[mid](m)))||featDone(mid,m.id)) continue;
    const p=rivalFullProjection(r).find(x=>x.goal===f); delete _raceLead[mid]; if(p) _raceLead[mid]=p.abs-absMonth();
    if(mid!==m.id&&!state.rivalFired[r.id+'|'+f.name]) log('ok',`${m.name} was also “${f.name}”. ${missionById(mid).name} is still open, and still pays in full.`);
    denyRivalGoal(mid); }
}
function denyRivalGoal(missionId){
  if(!missionId) return;
  for(const r of RIVALS){
    const rs=rivalStateFor(r);
    let idxOfGoal=-1;
    for(let i=rs.idx;i<r.firsts.length;i++){ if(r.firsts[i].missionId===missionId){ idxOfGoal=i; break; } }
    if(idxOfGoal<0) continue;
    const pending=(idxOfGoal===rs.idx);
    rs.momentum=Math.max(RIVAL_MOM_MIN, rs.momentum-(pending?RIVAL_DENY_MOM:RIVAL_DENY_MOM*0.5));
    if(pending) rs.capital*=RIVAL_DENY_DRAIN;
    log('rival', `${r.flag} ${r.name} loses ground — you were first to “${r.firsts[idxOfGoal].name}”, a goal they were chasing.`);
    const _def=rivalVoiceLine(r,'defiant'); // P4: per-profile defiant reply (flavor only)
    if(_def) log('rival', `${r.flag} ${r.name}: “${_def}”`);
  }
}
/* ---------- P5 · Rival disasters + rescue-their-crew ----------
   A rival can now fail publicly while actively saving toward a goal. Two kinds:
   UNCREWED loss (flavor + a small momentum knock) and, once a rival has claimed a
   CREWED first, a CREWED strand — a lightweight rescue-offer decision that resolves
   INSTANTLY on click (mirrors the #20 rescue pipeline's levers/formula shape, but does
   NOT reuse its mission-context machinery). Cadence tuned by Monte Carlo (see below).
   No persisted state: _pendingRivalDisaster is transient like _pendingRescue; the
   momentum/rep/support deltas resolve within the tick. Modal-priority: deferred if a
   setback / mishap / inquiry is already pending (rolled again a later month). */
const RIVAL_DISASTER_BASE_P=0.0055;   // base monthly disaster prob while actively saving — MC-tuned: ~1 per 15.1 active-saving yr at ×1.0 (band 12-18)
const RIVAL_DISASTER_MULT={vostochny:1.0, meridian:0.6, halcyon:1.5}; // per-archetype rate multiplier (→ ~15 / ~25 / ~10 yr mean intervals)
const RIVAL_DISASTER_CREWED_FRAC=0.5; // when a rival has claimed a crewed first, this share of its disasters are crewed strands (else uncrewed)
const RIVAL_DISASTER_MOM_UNCREWED=RIVAL_DENY_MOM*0.5; // 0.15 momentum knock for an uncrewed loss (half a firsts-denial)
const RIVAL_DISASTER_MOM_CREWED=RIVAL_DENY_MOM;       // 0.30 full momentum knock for a crewed loss — applied regardless of any rescue outcome
const RIVAL_STRAND_PAYOUT=25;         // synthetic mission scale for a rival strand (feeds rescueCost's payout·0.6 shape → 15 cost)
const RIVAL_STRAND_DIFFICULTY=0.20;   // fixed synthetic distance/difficulty penalty on rescueChance's 0.55 base (a rival strand is a hard, less-prepared reach)
const RIVAL_RESCUE_REP=6;             // player rep windfall on a successful rival-crew rescue
const RIVAL_RESCUE_SUPPORT=-SUPPORT_DELTA.rivalFirst*2; // +5.0 support windfall = 2× |SUPPORT_DELTA.rivalFirst| (2.5)
const RIVAL_DECLINE_REP=2;            // callousness: rep hit for declining ≈ 1/3 of the +6 windfall
const RIVAL_DECLINE_SUPPORT=1.5;      // callousness: support hit for declining ≈ 1/3 of the +5 windfall
let _pendingRivalDisaster=null;       // a crewed rival strand paused at the rescue-offer decision (transient, NOT persisted — like _pendingRescue)
// Has this rival already claimed a crewed first? (gates crewed strands.) Checks FIRED firsts only.
function rivalHasCrewedFirst(r, rs){
  for(let i=0;i<rs.idx;i++){ const f=r.firsts[i];
    if(/crew/i.test(f.name)) return true;                                   // name flags the crewed milestones ("crewed orbital flight", etc.)
    if(f.missionId){ const mm=MISSIONS.find(x=>x.id===f.missionId); if(mm && (mm.crew||0)>0) return true; } // and the mission's own crew field, belt-and-braces
  }
  return false;
}
// Synthetic rescue cost/chance — mirror the #20 rescueCost/rescueChance formula SHAPE with a fixed
// rival-strand difficulty (no mission object to key off), reusing the same real levers.
function rivalRescueCost(){ return rescueCan(2)?0:Math.max(3, Math.round(RIVAL_STRAND_PAYOUT*0.6)); }
function rivalRescueChance(){
  if(rescueCan(2)) return RESCUE_CREW_CHANCE;
  let c=0.55 - RIVAL_STRAND_DIFFICULTY;                        // mirror rescueChance's 0.55 base, minus the fixed synthetic strand difficulty
  c += Math.min(0.15, (state.rep||0)/600);                     // a well-funded agency mounts a better effort
  if(state.research&&state.research.auto_rendezvous) c+=0.10;  // rapid automated rendezvous
  if(state.research&&state.research.nuclear_thermal) c+=0.10;  // fast-transit rescue craft
  if((state.facilities||[]).length>0) c+=0.08;                 // standing infrastructure = contingency capability
  c += ctrlRescueScore()*CTRL_RESCUE_BONUS_MAX;                // mission controllers run a tighter rescue (0 when unstaffed)
  return Math.max(0.10, Math.min(0.90, c));
}
// Monthly disaster roll for one rival (called from tickRivals while it is actively saving).
function maybeRivalDisaster(r, rs){
  if(_pendingSetback||_pendingLogiMishap||_pendingRivalDisaster) return; // modal-priority: defer if a decision is already pending (roll again later)
  const mult=RIVAL_DISASTER_MULT[r.id]||1.0;
  if(campaignRandom() >= RIVAL_DISASTER_BASE_P*mult) return;                  // no disaster this month
  const crewed=rivalHasCrewedFirst(r, rs) && campaignRandom()<RIVAL_DISASTER_CREWED_FRAC;
  rs.momentum=Math.max(RIVAL_MOM_MIN, rs.momentum-(crewed?RIVAL_DISASTER_MOM_CREWED:RIVAL_DISASTER_MOM_UNCREWED)); // the disaster's own consequence — happens regardless of any rescue
  const distress=rivalVoiceLine(r,'distress'); // P5: per-profile distress line (flavor only)
  if(!crewed){
    recordEvent('rival','rival',`${r.name} lost an uncrewed vehicle.`,[aboutRival(r)]);
    log('rival', `${r.flag} ${r.name} suffers a public failure — an uncrewed vehicle is lost, denting its program.`);
    if(distress) log('rival', `${r.flag} ${r.name}: “${distress}”`);
    return;
  }
  recordEvent('rival','rival',`${r.name} had a crew stranded in deep space.`,[aboutRival(r)]);
  log('bad', `${r.flag} ${r.name} DISASTER — a crewed vehicle is stranded in deep space. A decision is needed.`);
  if(distress) log('rival', `${r.flag} ${r.name}: “${distress}”`);
  pushFrontPage('disaster', r.flag, `${r.name} crew stranded in deep space`, 'The world is watching to see if anyone will help.',{about:['rival',r.id]});
  _pendingRivalDisaster={ rivalId:r.id }; // surfaced by maybeShowRivalDisaster() after the advance settles
}
function maybeShowRivalDisaster(){ if(_pendingRivalDisaster && !_pendingSetback && !_pendingLogiMishap) showRivalDisasterModal(); } // setback/mishap/inquiry take priority
function showRivalDisasterModal(){
  const s=_pendingRivalDisaster; if(!s) return;
  const r=RIVALS.find(x=>x.id===s.rivalId); if(!r){ _pendingRivalDisaster=null; return; }
  const cost=rivalRescueCost(), chance=Math.round(rivalRescueChance()*100), afford=state.money>=cost;
  const mountBtn=afford
    ? `<button class="btn" onclick="mountRivalRescue()">Mount a rescue (${cost?fM(cost):'standby ship'}, ${chance}% chance)</button>`
    : `<div class="dim" style="font-size:12px;margin:8px 0">A rescue would cost ${fM(cost)} — you can't afford one.</div>`;
  showModal(`<h2 style="color:var(--bad)">${r.flag} ${r.name} crew stranded</h2>
    <p><b>${r.name}</b> has lost a crewed vehicle in deep space — their astronauts are stranded but alive. The world is watching to see if anyone will help.</p>
    <p class="muted">You could divert your own contingency assets to reach them. A successful rescue is a global goodwill coup; declining reads as cold. The rival's program already carries the loss either way.</p>
    ${mountBtn}
    <button class="btn ghost" onclick="declineRivalRescue()" style="margin-top:8px">Stand down (not our fight)</button>`);
}
function mountRivalRescue(){
  const s=_pendingRivalDisaster; if(!s) return;
  const r=RIVALS.find(x=>x.id===s.rivalId);
  const cost=rivalRescueCost(), chance=rivalRescueChance();
  if(state.money<cost) return;                     // guarded; the button is hidden when unaffordable
  _pendingRivalDisaster=null; hideModal();
  state.money-=cost; bookCash(-cost,'rival','Rescue for a rival crew');                               // cost is committed whether or not the rescue succeeds
  log('note', `Rescue launched toward ${r?r.name:'the stranded crew'} — ${cost?fM(cost)+' committed':'the standby ship is on its way'}; your contingency teams scramble.`);
  if(campaignRandom()<chance){
    state.rep+=RIVAL_RESCUE_REP; addSupport(RIVAL_RESCUE_SUPPORT,'rivalRescue'); if(rescueCan(2)) rescueSaved(`a standby ship brought ${r?r.name+'’s':'a rival'} crew home.`);
    log('ok', `Your crews reached ${r?r.name+"'s":'the stranded'} astronauts and brought them home alive — a global goodwill coup (+${RIVAL_RESCUE_REP} rep).`);
    const humbled=r&&rivalVoiceLine(r,'humbled'); if(humbled) log('rival', `${r.flag} ${r.name}: “${humbled}”`);
  } else {
    log('bad', `The rescue fell short — ${r?r.name+"'s":'the'} crew could not be reached in time. The cost is sunk; the rival's loss stands.`);
  }
  if(state.money<0) gameOver(); else { render(); if(!state.over) pumpFlightArrivals(); }
}
function declineRivalRescue(){
  const s=_pendingRivalDisaster; if(!s) return;
  const r=RIVALS.find(x=>x.id===s.rivalId);
  _pendingRivalDisaster=null; hideModal();
  state.rep=Math.max(0, state.rep-RIVAL_DECLINE_REP); addSupport(-RIVAL_DECLINE_SUPPORT,'rivalDecline'); // small callousness hit (≈1/3 of the windfall)
  log('note', `You stood down from ${r?r.name+"'s":'the'} crew emergency — commentators call it cold (−${RIVAL_DECLINE_REP} rep).`);
  render(); if(!state.over) pumpFlightArrivals();
}
/* ---------- P6 6.1: era-transition interstitial ----------
   A full-screen retrospective/preview card when the calendar carries the company into a new era.
   No persisted transient (the trigger is derived: currentEra index > state.eraSeen), so it can
   never be "lost" — if a higher-priority decision (setback > mishap > inquiry > rival-disaster)
   is pending, maybeShowEraInterstitial() defers and a later settle-point surfaces it. Balance-neutral:
   purely a notification; state.eraSeen only advances when the player clicks Continue. */
function maybeShowEraInterstitial(){
  if(_pendingSetback||_pendingLogiMishap||_pendingRivalDisaster) return; // lowest priority — any pending decision wins this tick
  if(state.over) return;
  const cur=eraIndex(currentEra());
  const seen=(state.eraSeen==null?0:state.eraSeen);
  if(cur<=seen) return;            // nothing new to acknowledge
  showEraInterstitial(seen+1);     // one boundary at a time (chained on dismiss if several were crossed at once)
}
function eraDelta(v, kind){
  const s=v>=0?'+':'−', a=Math.abs(v);
  if(kind==='money') return `${s}$${a.toFixed(2)}M`;
  if(kind==='rep') return `${s}${Math.round(a)}`;
  return `${s}${a}`;
}
function showEraInterstitial(toIdx){
  const to=ERAS[toIdx], from=ERAS[toIdx-1];
  const snap=state.eraStartSnapshot||eraSnapshot();
  const dF=(state.flights||0)-(snap.flights||0);
  const dPF=Object.keys(state.completed||{}).length-(snap.playerFirsts||0);
  const dRF=Object.keys(state.scooped||{}).length-(snap.rivalFirsts||0);
  const dMoney=round2((state.money||0)-(snap.money||0));
  const dRep=(state.rep||0)-(snap.rep||0);
  const yr=(e)=>`${e.from}–${e.to>=9999?'…':e.to}`;
  const retro=`
    <div style="display:flex;flex-direction:column;gap:4px;font-size:13px">
      <div><span style="color:var(--muted)">Flights flown</span> · <b>${dF}</b></div>
      <div><span style="color:var(--muted)">Firsts claimed</span> · <b>${dPF}</b>${dRF>0?` <span class="dim">(rivals scooped ${dRF})</span>`:''}</div>
      <div><span style="color:var(--muted)">Treasury</span> · <b>${eraDelta(dMoney,'money')}</b></div>
      <div><span style="color:var(--muted)">Reputation</span> · <b>${eraDelta(dRep,'rep')}</b></div>
    </div>`;
  showModal(`<div style="text-align:center">
    <div class="dim" style="font-family:var(--mono);font-size:11px;text-transform:uppercase;letter-spacing:.15em;margin-bottom:4px">A new era · ${state.year}${state.year<to.from?` · ${to.from-state.year} years ahead of history`:''}</div>
    <h2 style="margin:0 0 2px;font-size:26px">${to.name}</h2>
    <p class="muted" style="font-size:12px;margin:0 0 14px">${yr(to)}</p>
    <p style="font-size:14px;line-height:1.5;margin:0 0 16px">${to.blurb}</p>
    ${(()=>{ const src=eraSource(); if(src.kind!=='program'||!src.program||src.program.opensEra<toIdx||calendarEraIndex()>=toIdx) return ''; const own=src.program.missions.every(mid=>state.completed[mid]); return `<p style="font-size:13px;line-height:1.5;margin:-6px 0 16px;color:var(--readout)">${own?`Your ${src.program.name} proved the way — the world follows.`:`The ${src.program.name}'s goals have been met — the world has moved on.`} New research, contracts and rival targets open now.</p>`; })()}
    <div style="text-align:left;background:var(--panel2);border-radius:8px;padding:12px 14px;margin-bottom:16px">
      <div class="cc-panel-h" style="margin:0 0 8px">◈ The ${from.name} era, in review</div>
      ${retro}
    </div>
    <button class="btn launch" style="width:100%" onclick="dismissEraInterstitial(${toIdx})">Continue ▸</button>
  </div>`, true);
}
function dismissEraInterstitial(toIdx){
  state.eraSeen=toIdx;                     // acknowledged
  state.eraStartSnapshot=eraSnapshot();    // baseline for the era just entered → scopes the NEXT retrospective
  hideModal(); render();
  maybeShowEraInterstitial();              // chain: surface the next boundary if the clock jumped several eras at once
}
// CE1(b) · Counter-poach — spend capital to hire away a rival's engineers: knocks the rival's
// momentum, lifts your own staff's morale (you fight for talent), and earns a little rep.
// Logic lives here; the trigger button arrives with the slice (c) Standings panel.
function counterPoach(rivalId){
  const r=RIVALS.find(x=>x.id===rivalId); if(!r) return false;
  if(state.money<RIVAL_COUNTERPOACH_COST){ log('note','Not enough capital to counter-poach right now.'); return false; }
  const rs=rivalStateFor(r);
  state.money=round2(state.money-RIVAL_COUNTERPOACH_COST); bookCash(-RIVAL_COUNTERPOACH_COST,'rival',`Counter-offer against ${r.name}`);
  rs.momentum=Math.max(RIVAL_MOM_MIN, rs.momentum-RIVAL_COUNTERPOACH_MOM);
  (state.staff||[]).forEach(s=>{ s.morale=clampA((s.morale||50)+RIVAL_COUNTERPOACH_MORALE,0,100); });
  state.rep+=2;
  log('ok', `${r.flag} You hired away ${r.name}'s engineers — their program loses momentum, your team is energised. −${fM(RIVAL_COUNTERPOACH_COST)}, +2 rep.`);
  render();
  return true;
}
/* WHEN a rival will claim each remaining goal (CE1(c), E1.1; rebuilt in OV-C3.4). It plays rivalMonth() forward on a copy, holding only
   what the player controls: firsts flown and contracts held. The first entry is free everywhere; the rest is the paid dossier.
   `lead` asks "what if the world clock had moved this far": see rivalCatchUp(). Reading a forecast never changes the campaign. */
const RIVAL_FORECAST_MONTHS=2400;
function rivalProjectedYear(r){ return rivalFullProjection(r)[0]||null; }
/* OV-C5.4: when a rival really did something. Saves from before v91 did not record it, so those fall back to the historical year. */
function rivalClaimAbs(r,f){ const d=(state.rivalDates||{})[r.id+'|'+f.name]; return d===undefined?(f.year-1942)*12:d; }
function rivalClaimYear(r,f){ return 1942+Math.floor(rivalClaimAbs(r,f)/12); }
function rivalFullProjection(r,lead){
  const rs=Object.assign({},(state.rivalState||{})[r.id]||seedRivalState(r)), now=absMonth(), had=state.rivalLead||0, L=Math.max(had,lead||0), score=playerFirstsScore(), crowd=rivalCrowdFactor(), out=[];
  if(L>had) creditRivalLead(r,rs,L-had,state.year+L);
  for(let n=1;n<=RIVAL_FORECAST_MONTHS&&rs.idx<r.firsts.length;n++){
    const year=1942+Math.floor((now+n)/12), f=rivalMonth(r,rs,year+L,score,crowd);
    if(f) out.push({goal:f, year, abs:now+n, nominal:f.year}); // calendar years and months
  }
  return out;
}
/* The next Program that moves the world clock, and how far it would move it if finished today. Rivals jump with it. */
function rivalCatchUp(){
  const p=PROGRAMS.filter(x=>x.opensEra!=null&&x.opensEra>frontierEraIndex()&&!programDoneByWorld(x)).sort((a,b)=>a.opensEra-b.opensEra)[0]; if(!p) return null;
  const lead=p.opensEra>calendarEraIndex()?ERAS[p.opensEra].from-state.year:0;
  return lead>(state.rivalLead||0)?{program:p,lead}:null;
}
// E1.1 slice B — has the player bought the intel dossier for this rival? (lazy-default, no migrate)
function rivalIntelOwned(id){ return !!(state.rivalIntel && state.rivalIntel[id]); }
// E1.1 slice B — buy the one-time intel dossier: unlocks the full projected remaining-firsts
// timeline (rivalFullProjection) for this rival, permanent for the rest of the playthrough.
function buyRivalIntel(rivalId){
  if(!guardOrdinaryAction('Rival intelligence purchases')) return false;
  const r=RIVALS.find(x=>x.id===rivalId); if(!r) return false;
  if(rivalIntelOwned(rivalId)){ log('note',`You already hold an intel dossier on ${r.name}.`); return false; }
  if(state.money<RIVAL_INTEL_COST){ log('note','Not enough capital to buy an intel dossier right now.'); return false; }
  state.money=round2(state.money-RIVAL_INTEL_COST); bookCash(-RIVAL_INTEL_COST,'rival',`Dossier on ${r.name}`);
  state.rivalIntel=state.rivalIntel||{};
  state.rivalIntel[rivalId]=true;
  log('ok', `${r.flag} Intel dossier acquired on ${r.name} — their full remaining program timeline is now projected. −${fM(RIVAL_INTEL_COST)}.`);
  render();
  return true;
}
// M5 + CE1(b): rivals poach your most vulnerable (lowest-morale) staff — morale is your
// defence. The talent war is now reactive: a high-MOMENTUM rival (well-funded, on a roll)
// courts harder, and a successful poach feeds its momentum (it got your people).
const POACH_CHANCE = 0.10; // monthly chance a rival looks at your bench
// E1.1: a fatal crewed loss opens a "poach heat" window — instability rivals notice and press harder on.
const POACH_HEAT_ON_FATAL=6, POACH_HEAT_MULT=2.5;
function tickPoachHeat(){ if((state.poachHeat||0)>0) state.poachHeat--; }
function rivalMomentumOf(r){ return ((state.rivalState||{})[r.id]||{}).momentum||1.0; }
// pick a rival weighted by momentum — the company that's surging is the one knocking on your door
function poachingRival(){
  const w=RIVALS.map(r=>Math.max(0.1, rivalMomentumOf(r)));
  let roll=campaignRandom()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<RIVALS.length;i++){ roll-=w[i]; if(roll<=0) return RIVALS[i]; }
  return RIVALS[RIVALS.length-1];
}
function checkPoaching(){
  if(!state.staff || !state.staff.length) return;
  const chance=POACH_CHANCE*((state.poachHeat||0)>0?POACH_HEAT_MULT:1); // E1.1: hotter right after a fatal loss
  if(campaignRandom()>chance) return;
  const target=state.staff.filter(s=>!isCrewDeployed(s.id)).sort((a,b)=>(a.morale||50)-(b.morale||50))[0]; if(!target) return;
  const p=personById(target.id); if(!p) return;
  const morale=target.morale||50;
  const rival=poachingRival();
  const mom=rivalMomentumOf(rival);
  // a surging rival (momentum>1) presses harder; a stalled one (momentum<1) less so — clamped sane
  const leaveProb=clampA((55-morale)/55,0,0.9)*(0.4+0.6*p.skill)*clampA(mom,0.6,1.4);
  if(campaignRandom()<leaveProb){
    state.staff=state.staff.filter(s=>s.id!==target.id);
    if(state.assignedAstronaut===target.id) state.assignedAstronaut=null;
    reconcileDeptLeads(); // #19 slice C: a poached lead is succeeded by the best remaining member
    state.rivalThreat=state.rivalThreat||{}; state.rivalThreat[rival.id]=(state.rivalThreat[rival.id]||0)+1;
    const rs=rivalStateFor(rival); rs.momentum=Math.min(RIVAL_MOM_MAX, rs.momentum+RIVAL_POACH_MOM_BUMP); // they gained your talent
    recordLeaving(target.id,'bad',`left for ${rival.name}`,aboutRival(rival));
    log('bad',`${rival.flag} ${rival.name} poached ${p.name} (${roleLabel(p)}) — low morale made the offer easy to take, and it feeds their momentum. Keep your people happy (or counter-poach).`);
  } else if(morale<45){
    log('rival',`${rival.flag} ${rival.name} is courting ${p.name}. Raise morale (Raise/Commend) or risk losing them.`);
  }
}
function completeResearch(){
  const r=RESEARCH.find(x=>x.id===state.activeResearch.id);
  state.research[r.id]=true; state.activeResearch=null;
  recordEvent('research','note',`Researched ${r.name}.`);
  if(state.researchGoal===r.id){ log('ok',`🎯 Goal reached: ${r.name}!`); state.researchGoal=null; } // #14: pinned goal achieved — auto-unpin
  divisionGainExp(r); // #4: the covering division gains experience from completing a project
  if(isLeveledTech(r.id)){ if(!state.techLevel) state.techLevel={}; state.techLevel[r.id]=1; } // #3: leveled techs start at L1
  timeInterrupt(`Research finished: ${r.name}`); // smart time: a research completion is a decision point
  reconcileEngineMods(); // engine-stat research (e.g. Megawatt Electric) reflects immediately
  if(r.effect.engines){ r.effect.engines.forEach(id=>state.unlocked[id]=true); log('note',`R&D complete: ${r.name}. New engines available — ${r.effect.engines.map(id=>ENGINES[id].name).join(', ')}.`);}
  else if(r.effect.engine){state.unlocked[r.effect.engine]=true; log('note',`R&D complete: ${r.name}. New engine available — ${ENGINES[r.effect.engine].name}.`);}
  else if(r.effect.sigma){state.sigma=r.effect.sigma; log('note',`R&D complete: ${r.name}. σ is now ${r.effect.sigma}.`);}
  else if(r.effect.reliability){log('note',`R&D complete: ${r.name}. Launch reliability improved.`);}
  else if(r.effect.isp||r.effect.thrust){log('note',`R&D complete: ${r.name}. Engine performance improved${r.effect.isp?` (+${Math.round(r.effect.isp*100)}% Isp)`:''}${r.effect.thrust?`${r.effect.isp?',':''} (+${Math.round(r.effect.thrust*100)}% thrust)`:''}.`);}
  else { log('note',`R&D complete: ${r.name}.`); }
  if(techParts(r.id).length) log('note',`New parts for your builders: ${techPartNames(r.id)}.`); techPartGains(r.id).forEach(t=>log('note',t));
  _lastUnlockedTech=r.id; // #31 Slice 2: flag for tech-tree glow on next renderTechTree()
  queueResearchNotice(r.id); // additive: queue a small completion pop-up (surfaced from stepTime; log above is unchanged)
  tryStartQueuedResearch(); // I5: auto-start the queued "next" pick if it's already affordable/eligible right now
}
// R&D epic slice 2: when the tech tree is re-shaped (nodes added / re-parented),
// an existing save can hold a completed node whose NEW prerequisites it never
// researched — which would soft-lock the tree. Reconcile by transitively granting
// every completed node's prerequisites, then re-applying engine/capability unlocks.
// Idempotent and safe to run on every load (a fresh game is a no-op).
function reconcileResearch(){
  if(!state.research) state.research={};
  if(!state.unlocked) state.unlocked={a4:true};
  let changed=true, guard=0;
  while(changed && guard++<100){
    changed=false;
    for(const r of RESEARCH){
      if(!state.research[r.id]) continue;
      for(const q of (r.req||[])){ if(!state.research[q]){ state.research[q]=true; changed=true; } }
    }
  }
  for(const r of RESEARCH){ if(state.research[r.id] && r.effect){ if(r.effect.engine) state.unlocked[r.effect.engine]=true; if(r.effect.engines) r.effect.engines.forEach(id=>state.unlocked[id]=true); } }
}
// R&D completion notice — a small, dismiss-only pop-up so a finished tech node isn't missed in the ops
// log (the log line below in completeResearch is kept exactly as-is; this is additive). Transient (not
// persisted). It's an ARRAY so a batch of completions inside one time-step collapses to ONE modal
// instead of stacking N. Lowest priority: surfaced from stepTime AFTER every decision modal, and only
// when no decision is pending and nothing is already on screen — so it never stacks on the flight
// overlay, a pending setback/mishap/inquiry/hearing, or a celebration. Reuses the plain compact .modal
// (no 'newspaper'/frontPageHTML), and rides the global ESC handler for free like every other modal.
let _pendingResearchDone=[];
function queueResearchNotice(id){ if(id) _pendingResearchDone.push(id); }
function maybeShowResearchNotice(){
  if(!_pendingResearchDone.length) return;
  if(_pendingSetback||_pendingLogiMishap||_pendingHearing) return; // real decisions come first
  const me=$('modal'); if(me&&me.classList&&!me.classList.contains('hidden')) return; // never clobber an open modal
  const ids=_pendingResearchDone.slice(); _pendingResearchDone.length=0;
  showResearchNoticeModal(ids);
}
function showResearchNoticeModal(ids){
  const nodes=(ids||[]).map(id=>RESEARCH.find(r=>r.id===id)).filter(Boolean);
  if(!nodes.length) return;
  // 🔬 emoji stands in for a per-node icon (RESEARCH nodes have none); r.name/r.desc are injected raw
  // to match renderTechTree exactly — the names/descs already carry HTML entities & the .hist span.
  const eyebrow=`<div style="font-size:12px;letter-spacing:.35em;color:var(--readout);text-transform:uppercase;margin-bottom:6px">🔬 R&amp;D Complete 🔬</div>`;
  const body = nodes.length===1
    ? `<h2 style="margin:0 0 8px">${nodes[0].name}</h2>
       <div class="sub" style="text-align:left;font-size:13px;margin:8px 0 4px">${nodes[0].desc}</div>`
    : `<h2 style="margin:0 0 8px">${nodes.length} technologies completed</h2>
       <div style="text-align:left;font-size:13px;margin:8px 0 4px">${nodes.map(r=>`<div style="margin:9px 0"><b>${r.name}</b><div class="dim" style="font-size:12px">${r.desc}</div></div>`).join('')}</div>`;
  showModal(`<div style="text-align:center">${eyebrow}${body}
    <button class="btn launch" onclick="hideModal()" style="margin-top:6px">Onward ▸</button>
  </div>`);
}

// Time Granularity slice 2: the player's time control. Advance N days, then render + surface any
// pending R&D setback (the one decision the monthly tick can raise). Overhead accrues per day, so
// short steps cost proportionally — there is no free time.
function stepTime(days){ if(reviewHoldsClock()) return; beginTimeRun(); try{ advanceDays(days); }finally{ endTimeRun(''); } settleClock(); }
/* OV-C5.5: every way of moving the clock ends here. "Next event" used to skip it, so a setback stopped the clock with no dialog and held it there. */
function settleClock(){ if(state.over) return; render(); maybeShowSetback(); maybeShowMishap(); maybeShowRivalDisaster(); maybeShowEraInterstitial(); maybeShowResearchNotice(); maybeShowDiscovery(); }
function advanceMonth(){ stepTime(DAYS_PER_MONTH); } // #26: one-month step (used by the advisor nudge)
// Header time arrows: ▸ day / ▸▸ week / ▸▸▸ month. First click on an arrow steps once; a second
// click on the same arrow starts auto-advancing that unit at 1 step/sec; a third click (or clicking
// it while it's running) stops. Clicking a different arrow drops back to single-step on the new unit.
const TIME_UNIT_DAYS={day:1,week:7,month:DAYS_PER_MONTH};

/* ---------- Smart time: the clock stops when the game needs you ----------
   timeInterrupt() halts auto-run and flags any run-to-event skip. It fires from every
   decision modal, plus non-modal completions (research done, build done, window open,
   treasury warnings, mandate/special offers). runToNextEvent() is the Stellaris button:
   fast-forward synchronously until the next outliner item lands or an interrupt fires. */
let _timeInterrupted=false;
function timeInterrupt(why){ _timeInterrupted=true; noteTimeStop(why); try{ stopTimeAuto(); }catch(e){} }
const NEXT_EVENT_GRACE_DAYS=35;
function runToNextEvent(){
  if(state.over||reviewHoldsClock()) return;
  stopTimeAuto(); _timeInterrupted=false; beginTimeRun();
  /* OV-C2.4: only dated items, one day per step. This used to count days but advance months, so a deadline with
     nothing before it could be passed by a year, and any standing "now" item turned the button into a month step. */
  const next=stopItems()[0], key=next&&attentionKey(next), target=next?Math.max(1,Math.ceil(next.etaDays)):30, cap=Math.min(target,365*3);
  const landed=()=>{ const it=stopItems().find(x=>attentionKey(x)===key); return !it||!(it.etaDays>0); };
  let d=0, reached=false;
  while(!_timeInterrupted && !state.over && !_pendingSetback && !_pendingLogiMishap && !_pendingRivalDisaster){
    if(d>=cap){ reached=!next||!!next.job||landed(); /* a last call is kept on the day shown, even if the date has since moved */ if(reached||d>=cap+NEXT_EVENT_GRACE_DAYS) break; } /* month-end work can land a few days after its estimate */
    advanceDays(1); d++;
    if(modalOpen()) break; // a decision opened
  }
  if(reached&&next&&next.job) calledJobs().add(key);
  endTimeRun(next?(reached?next.label:''):'30 days'); _timeInterrupted=false;
  if(state.over) render(); else settleClock();
}

let timeAuto={unit:null,timer:null};
function stopTimeAuto(){ if(timeAuto.timer) clearInterval(timeAuto.timer); timeAuto={unit:null,timer:null}; updateTimeArrows(); }
function startTimeAuto(unit){ stopTimeAuto(); timeAuto.unit=unit;
  timeAuto.timer=setInterval(()=>{ if(state.over){ stopTimeAuto(); return; } stepTime(TIME_UNIT_DAYS[unit]); }, 1000);
  updateTimeArrows(); }
// Keyboard path: single step only (F1/F2/F3). No auto-run from keyboard — hold the mouse button for that.
function clickTimeArrow(unit){
  if(!TIME_UNIT_DAYS[unit]||state.over) return;
  if(timeAuto.unit) stopTimeAuto(); // cancel any running auto-advance first
  stepTime(TIME_UNIT_DAYS[unit]);
}
// Mouse path: press → immediate single step + start hold timer; release → stop.
// The release listener is registered on document so it fires even if the pointer
// drifts off the button, preventing runaway auto-advance after a quick tap.
const HOLD_DELAY_MS=450;
let _holdTimer=null;
function holdTimeArrow(unit){
  if(!TIME_UNIT_DAYS[unit]||state.over) return;
  stopTimeAuto(); stepTime(TIME_UNIT_DAYS[unit]);
  _holdTimer=setTimeout(()=>{ _holdTimer=null; startTimeAuto(unit); }, HOLD_DELAY_MS);
  function onRelease(){ document.removeEventListener('pointerup',onRelease); document.removeEventListener('pointercancel',onRelease); releaseTimeArrow(); }
  document.addEventListener('pointerup',onRelease);
  document.addEventListener('pointercancel',onRelease);
}
function releaseTimeArrow(){ if(_holdTimer){ clearTimeout(_holdTimer); _holdTimer=null; } stopTimeAuto(); }
function updateTimeArrows(){ for(const u in TIME_UNIT_DAYS){ const b=$('tArrow'+u[0].toUpperCase()+u.slice(1)); if(b) b.classList.toggle('running', timeAuto.unit===u); } }
// E0.5: pause both simulation auto-advance and every sustained visual renderer while hidden.
// Browsers throttle RAF, but they do not promise to fully suspend every compositor/WebGL path; Phaser
// scenes in particular must be slept to stop postFX rendering. Each visual loop snapshots whether it
// was active, so visibility return resumes only work that this handler itself stopped.
let _timeAutoHiddenUnit=null;
function handleVisibilityChange(){
  if(document.hidden){
    if(timeAuto.unit){ _timeAutoHiddenUnit=timeAuto.unit; stopTimeAuto(); } // was auto-running → remember + stop
    try{ if(typeof pauseVisualLoopsForHidden==='function') pauseVisualLoopsForHidden(); }catch(e){}
  } else {
    try{ if(typeof resumeVisualLoopsFromHidden==='function') resumeVisualLoopsFromHidden(); }catch(e){}
    if(_timeAutoHiddenUnit){
      const u=_timeAutoHiddenUnit; _timeAutoHiddenUnit=null;                // resume ONLY what hidden-pause stopped
      if(!state.over) startTimeAuto(u);
    }
  }
}
try{ document.addEventListener('visibilitychange', handleVisibilityChange); }catch(e){}
function skipResearch(){ if(!state.activeResearch) return;
  let n=state.activeResearch.monthsLeft+1; // each month removes ≥1; +1 guarantees completion absent a setback
  while(n-->0 && state.activeResearch && !_pendingSetback && !_pendingLogiMishap && !_pendingRivalDisaster && !state.over) advance(1); // #26: stop the skip at a setback (or 2.3 mishap) decision
  if(!state.over){ render(); maybeShowSetback(); maybeShowMishap(); maybeShowRivalDisaster(); maybeShowEraInterstitial(); maybeShowDiscovery(); }
}

/* ---------- E4.1: on-rails Keplerian ephemeris (A1) ----------
   Replaces the old fake synodic model (a fixed 780-day spacing + random jitter +
   RANDOM window "quality") with real orbital mechanics: each planet moves on real
   Keplerian elements, launch windows open at the true Earth→target phase geometry,
   and window quality comes from where the (eccentric-orbit) target actually is at
   the encounter — a perihelic opposition is favorable, an aphelic one marginal.
   That's the real, textbook reason Mars windows differ, so the existing
   quality→payout mechanic now rides on physics instead of campaignRandom.

   Time base: the game uses a real Gregorian calendar (variable month lengths, leap years;
   see MONTH_LENGTHS/isLeapYear near the top of this file). The ephemeris rides the same
   game-day unit — no dual calendar — but scales each planet's period from the REAL
   orbital-period ratio (a^1.5 by Kepler's 3rd law) against a real 365.2425-day year.
   Earth = 365.24 game-days (this is now literally the real length of a year, not a game
   abstraction); Mars = 365.2425 × 1.524^1.5 ≈ 687.16; the Earth–Mars synodic period then
   falls out to ≈779.6 game-days. In nominal months (the duration unit builds/research use,
   not the calendar) that's ≈25.6 — essentially unchanged from the old flat-360-day figure,
   since Earth and Mars periods both scale by the same ratio and synodic period is
   scale-insensitive. Still derived, not asserted.

   Absolute epoch is J2000-flavored real elements evaluated at absDay 0: the game
   is not a real-history sim, so what matters is real RELATIVE geometry + real
   eccentricity structure, not calendar-accurate 1942 positions. Angles in degrees
   in the data table (readable), radians internally.

   This also gives every planet a real heliocentric position(absDay) — the exact
   thing the E4.3 3D solar-system view will render — so A1 is the shared foundation
   for both "deeper orbital mechanics" and the 3D viewport, not just window math. */
const GAME_YEAR_DAYS = DAYS_PER_MONTH * 12; // = GREGORIAN_YEAR_DAYS (365.2425) by construction — one real game-year in game-days, feeds the ephemeris below
const D2R = Math.PI / 180;
// a: semi-major axis (AU); e: eccentricity; inc: inclination; node: ascending node;
// lop: longitude of perihelion ϖ (all angles degrees); L0: mean longitude at absDay 0.
// Real mean elements. L0 is where each planet really was on 1 January 1942: the J2000 value carried back 21,184.5 days (OV-C5.6;
// before that the year-2000 longitudes were used for 1942 and Mars windows opened about four months early).
const ORBITAL_ELEMENTS = {
  mercury: { a: 0.3871, e: 0.2056, inc:7.005, node: 48.33, lop:  77.46, L0: 318.10 },
  venus:   { a: 0.7233, e: 0.0068, inc:3.395, node: 76.68, lop: 131.53, L0:  81.65 },
  earth:   { a: 1.0000, e: 0.0167, inc:0.000, node:  0.00, lop: 102.94, L0: 100.82 },
  mars:    { a: 1.5237, e: 0.0934, inc:1.851, node: 49.58, lop: 336.06, L0:  54.05 },
  belt:    { a: 2.7660, e: 0.0758, inc:10.59, node: 80.31, lop:  73.60, L0: 240.77 }, // Ceres
  jupiter: { a: 5.2026, e: 0.0484, inc:1.304, node:100.56, lop:  14.73, L0:  74.25 },
  saturn:  { a: 9.5549, e: 0.0539, inc:2.485, node:113.72, lop:  92.43, L0:  60.89 },
  uranus:  { a:19.2184, e: 0.0473, inc:0.773, node: 74.01, lop: 170.96, L0:  64.71 },
  neptune: { a:30.1104, e: 0.0086, inc:1.770, node:131.78, lop:  44.97, L0: 178.17 },
  pluto:   { a:39.4820, e: 0.2488, inc:17.16, node:110.30, lop: 224.07, L0: 154.71 },
};
// Kepler's 3rd law in game-days: T = 360 · a^1.5 (Earth a=1 → exactly one game-year).
function planetPeriodDays(bodyId){
  const el = ORBITAL_ELEMENTS[bodyId]; if(!el) return null;
  return GAME_YEAR_DAYS * Math.pow(el.a, 1.5);
}
// Solve Kepler's equation M = E − e·sinE for the eccentric anomaly E (Newton).
// Converges fast for the modest eccentricities here (max e≈0.21, Mercury).
function solveKepler(M, e){
  M = ((M % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI);
  let E = e < 0.8 ? M : Math.PI; // good starting guess
  for(let i=0;i<12;i++){
    const dE = (E - e*Math.sin(E) - M) / (1 - e*Math.cos(E));
    E -= dE;
    if(Math.abs(dE) < 1e-10) break;
  }
  return E;
}
// Heliocentric position of a body at an absDay: true-anomaly longitude θ (radians,
// measured from a fixed reference direction) and Sun-distance r (AU). Moons resolve
// to their parent planet's heliocentric position (fine for solar-system-scale
// geometry and window math; a moon shares its planet's transfer window).
function planetHelio(bodyId, absD){
  let el = ORBITAL_ELEMENTS[bodyId];
  if(!el){
    // a moon or sub-body — use its parent planet if we know one
    const b = (typeof BODIES!=='undefined') && BODIES.find(x=>x.id===bodyId);
    if(b && b.around && ORBITAL_ELEMENTS[b.around]){ bodyId = b.around; el = ORBITAL_ELEMENTS[bodyId]; }
    else return null;
  }
  const T = planetPeriodDays(bodyId);
  const n = 2*Math.PI / T; // mean motion (rad/game-day)
  const lop = el.lop * D2R, L0 = el.L0 * D2R;
  const M = (L0 - lop) + n * absD;        // mean anomaly at absD
  const E = solveKepler(M, el.e);
  // true anomaly ν from eccentric anomaly E
  const nu = 2 * Math.atan2(Math.sqrt(1+el.e)*Math.sin(E/2), Math.sqrt(1-el.e)*Math.cos(E/2));
  const r = el.a * (1 - el.e*Math.cos(E)); // heliocentric distance (AU)
  let theta = nu + lop;                     // heliocentric longitude
  theta = ((theta % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI);
  return { theta, r };
}
// Perihelion / aphelion distances (AU) — endpoints for mapping encounter distance → quality.
function bodyPeriAp(bodyId){
  const el = ORBITAL_ELEMENTS[bodyId]; if(!el) return null;
  return { peri: el.a*(1-el.e), ap: el.a*(1+el.e) };
}
// Ideal Hohmann departure phase angle (target ahead of Earth, radians) for an
// Earth→target transfer, from the semi-major axes. Transfer half-orbit time sets how
// far the target moves during cruise; the target must lead by π minus that sweep.
function hohmannPhaseLead(targetId){
  const eE = ORBITAL_ELEMENTS.earth, eT = ORBITAL_ELEMENTS[targetId];
  if(!eE || !eT) return null;
  const aT = (eE.a + eT.a) / 2;                 // transfer-orbit semi-major axis (AU)
  const tofDays = 0.5 * GAME_YEAR_DAYS * Math.pow(aT, 1.5); // half the transfer period, game-days
  const nT = 2*Math.PI / planetPeriodDays(targetId);        // target mean motion
  const targetSweep = nT * tofDays;             // radians target moves during cruise
  let lead = Math.PI - targetSweep;             // required lead at departure
  lead = ((lead % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI);
  return { lead, tofDays };
}
// Signed smallest angular difference a−b, in (−π, π].
function angDiff(a, b){
  let d = (a - b) % (2*Math.PI);
  if(d <= -Math.PI) d += 2*Math.PI;
  if(d >   Math.PI) d -= 2*Math.PI;
  return d;
}
// Which body does this window-gated mission target? (all current window missions are
// Mars, but derive it rather than hardcode, so new outer-planet windows just work.)
function missionTargetBody(missionId){
  if(typeof BODIES==='undefined') return 'mars';
  const b = BODIES.find(x=> Array.isArray(x.missions) && x.missions.includes(missionId));
  if(b) return ORBITAL_ELEMENTS[b.id] ? b.id : (b.around || 'mars');
  return 'mars';
}
// E4.5: general mission→body lookup for the 3D ship-marker trajectory, distinct from
// missionTargetBody above (which exists for window math and always falls back to Mars —
// wrong for a marker: an Apollo mission should head to the Moon, not collapse to Mars).
// Returns the body id that is a meaningful transfer destination, or null when
// there isn't one (unknown mission, or a schematic non-point body like the Oort shell/cloud —
// 'kind':'cloud' bodies have no single position for a marker to arrive at).
function flightTargetBody(missionId){
  if(typeof BODIES==='undefined') return null;
  const b = BODIES.find(x=> Array.isArray(x.missions) && x.missions.includes(missionId));
  if(!b || b.kind==='cloud') return null;
  return b.id;
}
// Real transfer windows for a target body from a given absDay: scan forward, find each
// crossing of the ideal Hohmann phase lead, and rate quality by the target's Sun-distance
// at that encounter (perihelic = favorable, aphelic = marginal). Returns up to `count`
// upcoming {abs, quality} in the SAME shape the old windowsFor produced.
function computeWindows(targetId, fromAbs, count){
  const H = hohmannPhaseLead(targetId); if(!H) return [];
  const ap = bodyPeriAp(targetId);
  const out = [];
  const step = 2; // game-days; fine enough — synodic drift is slow
  const maxDays = Math.ceil(planetPeriodDays(targetId) * 0 + 20*GAME_YEAR_DAYS); // cap the scan (20 game-years)
  let prev = null, d = fromAbs;
  for(let scanned=0; scanned<=maxDays && out.length<count; scanned+=step, d+=step){
    const pe = planetHelio('earth', d), pt = planetHelio(targetId, d);
    if(!pe || !pt) break;
    const phase = angDiff(pt.theta, pe.theta);       // target lead over Earth now
    const err = angDiff(phase, H.lead);              // distance to the ideal lead
    if(prev !== null && ((prev.err <= 0 && err > 0) || (prev.err >= 0 && err < 0)) && Math.abs(err - prev.err) < Math.PI){
      // sign change → the ideal geometry occurred between prev and now; linear-interpolate the day
      const frac = prev.err / (prev.err - err);
      const wAbs = Math.round(prev.d + frac*step);
      // quality: target Sun-distance at ARRIVAL (departure + transfer time) maps peri→1.15, ap→0.85
      const arr = planetHelio(targetId, wAbs + H.tofDays);
      let q = 1.0;
      if(arr && ap && ap.ap > ap.peri){
        const t = (arr.r - ap.peri) / (ap.ap - ap.peri); // 0 at perihelion, 1 at aphelion
        q = 1.15 - Math.max(0, Math.min(1, t)) * 0.30;   // → [0.85, 1.15]
      }
      out.push({ abs: wAbs, quality: round2(q) });
    }
    prev = { err, d };
  }
  return out;
}

/* ---------- M3b: launch windows ---------- */
function absMonth(){ return (state.year-1942)*12+state.month; }
function windowsFor(missionId){
  /* 2026-11-26: the cache was computed once and never refreshed — 4 windows (~8 years for Mars) after a mission was first
     viewed, every window had closed and the mission could never be flown again (found while teaching the bot Mars). Recompute
     when fewer than two upcoming windows remain. Dates come from the ephemeris, so a committed future window keeps its date. */
  const cached=state.windows[missionId], now=absDay(), tm=missionById(missionId), terms=tripKind(tm)?tripTermsKey(tripTerms(tm)):null; /* OV-C5.6: also when research changes what the trip needs */
  if(cached && (cached.filter(w=>w.abs>now).length<2 || terms&&(cached[0]||{}).terms!==terms)) delete state.windows[missionId];
  if(!state.windows[missionId]){
    // E4.1: real phase-geometry windows for this mission's target body, replacing the
    // old fixed-cadence + random-quality synthesis. Keeps the {abs, quality} shape and
    // the ~4-upcoming-windows count every consumer already expects.
    const target = missionTargetBody(missionId);
    let list = terms ? tripWindows(tm, absDay(), 4) : computeWindows(target, absDay(), 4); /* OV-C5.6 */
    if(!list.length){
      // ultra-defensive fallback (unknown/elementless target): a single far window so the
      // mission never becomes permanently unlaunchable. Should not happen for authored bodies.
      list = [{ abs: absDay()+daysFor(26), quality: 1.0 }];
    }
    state.windows[missionId]=list;
  }
  return state.windows[missionId];
}
function monthToDate(abs){ const y=1942+Math.floor(abs/12), mo=((abs%12)+12)%12; return MONTHS[mo]+' '+y; }
// day-precise date from an absDay (sibling of monthToDate) — "14 Mar 1962"
// Inverse of absDay(): given an absolute epoch-day count, find its real (year, 0-indexed
// month, 0-indexed day-of-month). Year-finding is estimate + correction against the now-O(1)
// daysBeforeYear -- verified (Python cross-check before porting) to need at most 1 correction
// step even from a deliberately crude estimate, so this is effectively O(1), not O(years).
function yearForDay(absD){
  let y = 1942 + Math.floor(absD/365);
  while(daysBeforeYear(y) > absD) y--;
  while(daysBeforeYear(y+1) <= absD) y++;
  return y;
}
function absDayToParts(absD){
  const d = Math.round(absD);
  const y = yearForDay(d);
  let remaining = d - daysBeforeYear(y);
  let m=0;
  while(remaining>=monthLength(y,m)){ remaining-=monthLength(y,m); m++; }
  return {y, m, d:remaining};
}
function dayToDate(absD){ const p=absDayToParts(absD); return (p.d+1)+' '+MONTHS[p.m]+' '+p.y; }
function commitWindow(missionId, idx){
  if(!guardOrdinaryAction('Transfer-window commitments')) return false;
  const w=windowsFor(missionId)[idx];
  if(w.trip) return commitTrip(missionId,w.trip);
  state.committedWindow={missionId, abs:w.abs, quality:w.quality};
  log('note',`Committed to the ${dayToDate(w.abs)} window for ${(missionById(missionId)||{name:missionId}).name}. Build and test before it closes.`);
  render();
}
function cancelWindow(){ if(!guardOrdinaryAction('Transfer-window commitments')) return false; state.committedWindow=null; render(); }

/* ---------- #13: map as a planning surface ----------
   Pure planners (no DOM) that turn the selected body into actionable plans:
   the next transfer window, propellant routes (LEO depot / on-site ISRU), and
   per-mission lead time + economics. The world map's panel (world-plan.js) shows these, so the
   solar map becomes a place you plan, not just read. Headless-testable. */
function bodyMissions(bodyId){
  const b=BODIES.find(x=>x.id===bodyId); if(!b) return [];
  return (b.missions||[]).map(id=>MISSIONS.find(m=>m.id===id)).filter(Boolean);
}
function windowLabel(w){ return w.trip?'Open':w.quality>1.08?'Favorable':(w.quality<0.95?'Marginal':'Average'); }
function nextWindowFor(missionId){
  const wins=windowsFor(missionId), now=absDay();
  let best=-1;
  for(let i=0;i<wins.length;i++){ if(wins[i].abs>=now && (best<0||wins[i].abs<wins[best].abs)) best=i; }
  if(best<0) return null;
  const w=wins[best];
  const q = windowLabel(w);
  return {idx:best, abs:w.abs, daysAway:w.abs-now, monthsAway:Math.round((w.abs-now)/DAYS_PER_MONTH), quality:w.quality, qLabel:q, date:dayToDate(w.abs)};
}
// propellant routes that serve a body: the LEO depot (top-off) and on-site ISRU (free return leg)
function bodyRoutes(bodyId){
  const depotResearch=!!state.research.orbital_depot;
  let isru=null;
  for(const m of bodyMissions(bodyId)){
    const f=ISRU_FREE_LEG[m.id];
    if(f){ const known=!!state.research[f.research]; isru={mission:m.id, leg:f.leg, label:f.label, research:f.research, site:f.site||null, known, tons:f.site&&facilityBuilt(f.site)?tankFree(f.site):0, online:known&&(!f.site||siteOpen(f.site))}; break; }
  }
  return {depotResearch, depotTons:round2(state.depot||0), isru};
}
// lead time + economics for a single mission, estimated against the current bench
function missionPlan(m){
  const tl=TEST_LEVELS[state.testLevel]||TEST_LEVELS[0];
  const lead=buildMonths(m)+1+tl.months;
  const win = m.window ? nextWindowFor(m.id) : null;
  const base=m.payout||0;
  return {
    id:m.id, name:m.name, crew:m.crew||0, days:m.days||0,
    available:missionFlyable(m), done:!!state.completed[m.id],
    leadMonths:lead, travelMonths:Math.round((m.days||0)/30),
    window:win, payout:base, adjPayout: win?round2(base*win.quality):base,
    minRep:m.minRep||0, reqResearch:m.reqResearch||null
  };
}
function bodyPlan(bodyId){
  const b=BODIES.find(x=>x.id===bodyId); if(!b) return null;
  const missions=bodyMissions(bodyId).map(missionPlan);
  const transferLeg=(b.legs||[]).find(l=>/Injection|Trans-|transfer/i.test(l.label))||null;
  const totalDv=(b.legs||[]).reduce((s,l)=>s+l.dv,0);
  // soonest window across all window-gated missions to this body
  let nextWin=null;
  for(const mp of missions){ if(mp.window && (!nextWin || mp.window.abs<nextWin.abs)) nextWin=mp.window; }
  const tm=bodyTripMission(bodyId); if(tm){ const mp=missions.find(x=>x.window&&(x.mission||x.m||x).id===tm.id); if(mp) nextWin=mp.window; } /* OV-C5.6: the dates of one mission, not whichever comes first */
  return { body:b, transferLeg, totalDv, routes:bodyRoutes(bodyId), missions,
           anyWindows:missions.some(x=>x.window), nextWindow:nextWin };
}

/* ---------- physics ---------- */
function tankStruct(prop, dia){const s=curSigma();return s/(1-s)*prop*geoStructMult(dia);} // BC3: diameter scales tank structure
function stageMasses(st,i){ // i: which stage of the rocket, for what is fixed to its outside (OV-B2)
  const e=ENGINES[st.eng], o=i>=0&&state.outside?outStage(i):null, prop=st.prop+(o?o.prop:0);
  const dry=Math.max(e.mass*st.count, e.mass*st.count + tankStruct(st.prop, stageDia(st))+(o?o.dry:0));
  const h=i===0?backMasses(st,dry):null; if(h) return Object.assign({dry:dry+h.kit+h.keep,wet:dry+h.kit+prop,eng:e,prop:prop-h.keep,home:h},o&&o.drop?{drop:o.drop}:null); // OV-E7b: what brings it home, and the propellant held back for it
  return Object.assign({dry, wet:dry+prop, eng:e, prop},o&&o.drop?{drop:o.drop}:null); // OV-B2b: tanks that fall away before the stage is spent
}
// Parallel strap-on boosters (a "stage 0"): `count` identical liquid units, each with its
// own engine + `prop` tonnes of propellant. Default count:0 = no boosters (today's behaviour).
function boostersFitted(){ const b=state.boosters; return !!(b && b.count>0 && b.eng && ENGINES[b.eng]); }
function boosterMasses(){
  const b=state.boosters;
  if(!boostersFitted()) return null;
  const e=ENGINES[b.eng];
  const perDry=e.mass + tankStruct(b.prop);
  const dry=perDry*b.count, propTotal=b.prop*b.count;
  return {dry, wet:dry+propTotal, eng:e, count:b.count, propEach:b.prop, propTotal};
}
// #16: boosters are extra failure points (ignition + separation). More boosters → lower
// reliability; a high-reliability engine (solids ignite very reliably) costs less per unit.
// Bounded so boosters stay a cost/thrust trade, never a reliability cliff.
// vehicle-spec booster descriptor (count/prop + solid flag for drawing), or null when none fitted
function boosterSpec(){ return boostersFitted()?{count:state.boosters.count, prop:state.boosters.prop, eng:state.boosters.eng, solid:!!(ENGINES[state.boosters.eng]&&ENGINES[state.boosters.eng].solid)}:null; }
const BOOST_REL_CAP=0.12; // boosters never cost more than 12% reliability
function boosterRelPenalty(){
  if(!boostersFitted()) return 1;
  const e=ENGINES[state.boosters.eng]||ENGINES.a4;
  const perBooster=Math.max(0.005, 0.015*(1+(0.96-e.rel)*8));
  return 1 - Math.min(BOOST_REL_CAP, state.boosters.count*perBooster);
}
/* ---------- M3: in-space modules & multi-leg missions ---------- */
function inSpaceDry(mod){const e=ENGINES[mod.eng]||ENGINES.a4;const s=curSigma();return e.mass + s/(1-s)*mod.prop;}
function inSpaceWet(mod){return inSpaceDry(mod)+mod.prop;}
// The mass manifest is a fresh value object: simulations may consume and detach its entries
// without mutating the selected mission or vehicle configuration.  The launch quote and profile
// simulator share it, so their definition of what left the pad cannot drift.
function missionMassManifest(m){
  m=asFlown(m);
  if(!(m&&m.profile)) return null;
  const modules=m.modules||[];
  const fixed={crew:lifeSupport(m,state.eclss).total,cargo:craftLoad(m,Math.max(0,m.cargo||0)),power:powerSystemMass(m),avionics:avionicsPart().mass,fairing:m.crew>0?0:fairingPart().mass};
  const stages={};
  if(modules.includes('transfer')) stages.transfer={eng:state.transfer.eng,dry:inSpaceDry(state.transfer)+releaseMass(m),prop:state.transfer.prop}; // OV-W5c: what lets the lander go stays on it
  if(modules.includes('lander')){
    const kit=landerExtra(m); stages.descent={eng:state.descent.eng,dry:inSpaceDry(state.descent)+kit.dry,prop:state.descent.prop+kit.fuel}; // OV-B1
    stages.ascent={eng:state.ascent.eng,dry:inSpaceDry(state.ascent),prop:state.ascent.prop};
  }
  const assembled=assemblyOn(m)?new Set(assemblyModules(m)):new Set();
  let launchMass=Object.values(fixed).reduce((sum,mass)=>sum+mass,0);
  for(const key in stages) if(!assembled.has(key==='transfer'?'transfer':'lander')) launchMass+=stages[key].dry+stages[key].prop;
  { const c=coverMass(m,launchMass-fixed.avionics-fixed.fairing); fixed.fairing+=c; launchMass+=c; } // OV-P2
  return {fixed,stages,assembled,launchMass};
}
/* OV-P2: the cover over the cargo weighs something too, more over a bigger cargo (about what real ones do). A flight to orbit drops it in thin air. A short hop wears only a light nose cone. */
const COVER_SHARE={standard:.08,heavy:.12};
/* OV-W5b: a cover bigger or smaller than the rocket's own weighs that much more or less, but never less than .55 of it. */
const coverOn=m=>!!(m&&!(m.crew>0)&&!m.tanker&&missionReachesOrbit(m)), coverLeast=.55;
function coverMass(m,load){ if(!coverOn(m)) return 0; const c=(COVER_SHARE[curParts().fairing]||0)*load; return c?Math.round(Math.max(c*coverLeast,c+coverMore(m))*1000)/1000:0; }
/* The cover's part of a launch weight that already holds it. */
function coverIn(m,all){ const k=coverOn(m)?COVER_SHARE[curParts().fairing]||0:0, at=Math.max(0,all-partsExtraMass(m)-(state.rider||0)), more=k?coverMore(m):0; return !k?0:!more?at*k/(1+k):Math.max(at*k*coverLeast/(1+k*coverLeast),(at*k+more)/(1+k)); }
function lvPayload(m){
  // what the launch vehicle must loft to LEO
  if(m&&m.tanker) return inSpaceWet(state.transfer)+partsExtraMass(m); // the tank itself is the cargo
  const manifest=missionMassManifest(m);
  if(manifest) return manifest.launchMass+(state.rider||0);
  const p=(m&&m.crew>0)?lifeSupport(m,state.eclss).total:(m?craftLoad(m,m.payload):0.05);
  return p+partsExtraMass(m)+coverMass(m,p)+(state.rider||0); // BC2: avionics + fairing add lofted mass
}
function legCoastDays(leg){ return leg&&leg.by!=='lv'&&Number.isFinite(leg.coastDays)?Math.max(0,leg.coastDays):0; }
// Gravity-loss model: a low-TWR burn spends longer fighting gravity, so it delivers less of its
// ideal Δv. Mission reqDv ALREADY budgets a nominal gravity/drag loss (LEO 9400 vs ~7800 m/s
// orbital velocity), so this is a penalty applied ONLY BELOW a nominal TWR — a sensibly-thrusted
// stage (TWR ≥ nominal) is unchanged, and only an anemic stage bleeds Δv. Stage 1 keys off the
// booster-assisted liftoff TWR; upper stages off their own ignition TWR.
const GRAV_NOM_TWR0=1.25, GRAV_NOM_TWR_UP=0.40, GRAV_LOSS_K=0.55, GRAV_LOSS_CAP=0.40;
function gravLossFrac(twr, nom){ return clampA(GRAV_LOSS_K*Math.max(0,(nom-twr)/nom), 0, GRAV_LOSS_CAP); }

/* ---------- Phase 3: pad structural limits ----------
   The pad, hold-downs and flame handling can only take so much rocket. Ground-track research
   raises the ceiling — Cape investment becomes the gate to Saturn-class ambition:
     bare field 350 t → Reinforced Pads 900 t → Flame Trenches 2,000 t → Service Towers unlimited. */
function padMassCap(){
  if(state.research.mobile_service_tower) return Infinity;
  if(state.research.flame_trenches) return 2000;
  if(state.research.concrete_pads) return 900;
  return 350;
}
function padCapNext(){
  if(!state.research.concrete_pads) return 'Reinforced Launch Pads (ground R&D)';
  if(!state.research.flame_trenches) return 'Flame Trenches & Deluge (ground R&D)';
  if(!state.research.mobile_service_tower) return 'Mobile Service Towers (ground R&D)';
  return null;
}

/* ---------- #114: orbital inclination as a Δv cost ----------
   A launch reaches, for free, an orbit inclined at ≈ the launch site's latitude, and can steer to any
   HIGHER inclination for free by changing azimuth — UP TO a range-safety ceiling: the ascent ground
   track can't overfly populated areas, so a real coastal site (Cape Canaveral: azimuth ~35°-120°) can
   only reach inclinations of about latitude..~57° directly. This is exactly why real polar/sun-sync
   missions fly from Vandenberg (ocean to the south), not the Cape. Target inclinations on EITHER side
   of that [floor, ceiling] band cost a burn: below the floor, a plane change; above the ceiling, a
   dogleg (an inefficient ascent-trajectory kink to dodge land) — approximated with the same
   Δv ≈ 2·v·sin(Δi/2) formula on the assumption a dogleg costs roughly what a partial plane change would.
   LAUNCH_SITE_LAT/LAUNCH_SITE_MAX_DIRECT_INCL are consts now; #30 (second launch site) later swaps both
   for per-site values.
   Missions opt in with an optional m.inclination (degrees). Missions without it are completely untouched:
   inclinationDv returns 0, so effectiveReqDv === m.reqDv — an identity the tests pin across every mission.
   IMPORTANT: this feeds the *budget* (effectiveReqDv), NOT the *classification* checks. The reqDv>=9000
   "is this an orbital-class mission" tests (isOrbital / sepEvents / isLeoClassMission / recovery-when)
   must keep reading raw m.reqDv, or a surcharge would spuriously reclassify a mission. */
const LAUNCH_SITE_LAT=28.4;              // Cape Canaveral, °N — #30 seam (per-site latitude later)
const LAUNCH_SITE_MAX_DIRECT_INCL=57;    // range-safety azimuth ceiling — beyond this, a dogleg is needed
const INCLINATION_LEO_V=7800;            // m/s, orbital velocity the plane-change/dogleg is priced against
function inclinationDv(m){
  if(!m || m.inclination==null) return 0;
  const incl=m.inclination;
  let dOff=0;
  if(incl < LAUNCH_SITE_LAT) dOff=LAUNCH_SITE_LAT-incl;              // below the floor → plane change
  else if(incl > LAUNCH_SITE_MAX_DIRECT_INCL) dOff=incl-LAUNCH_SITE_MAX_DIRECT_INCL; // above the ceiling → dogleg
  if(dOff<=0) return 0;                    // inside [floor, ceiling] → free (just change azimuth)
  return Math.round(2*INCLINATION_LEO_V*Math.sin((dOff*Math.PI/180)/2));
}
// the Δv a design must actually beat for mission m: its base reqDv plus any plane-change surcharge.
// Every BUDGET gate/display reads through this; classification (reqDv>=9000) still reads raw m.reqDv.
function effectiveReqDv(m){ return (m&&m.reqDv||0) + inclinationDv(m); }

/* ---------- E4.6 (A2 slice 1): depot rendezvous/phasing as a Δv cost ----------
   The LEO propellant depot (#7/M3b-ii) tops off a mission's transfer stage for free today,
   regardless of orbital plane — a real gap MIGRATION.md flagged ("rendezvous & phasing for
   reuse/refuel" is unmodeled). A depot can hand over propellant once you're alongside it, but it
   can't pay for the plane-change burn YOUR vehicle needs to actually get there: real rendezvous
   phasing is a maneuver the visiting spacecraft's own engine performs, not something the depot
   supplies. This closes that gap using the exact 2·v·sin(Δi/2) physics inclinationDv already
   uses, applied to the mismatch between a mission's own plane and the depot's.

   The depot has no separate orbital-plane field of its own: Tanker Run flights (which fill it)
   carry no .inclination, so by the same "unset ⇒ the free/default plane" convention inclinationDv
   uses, the depot naturally sits at LAUNCH_SITE_LAT — the plane any unmodified launch reaches.

   Unlike inclinationDv (a STATIC per-mission surcharge, always present in effectiveReqDv), this
   is a DYNAMIC cost: it only exists when the player actually chooses to draw from the depot this
   flight (state.depotUse>0). A mission that never touches the depot is completely unaffected.
   Also unlike inclinationDv's floor/ceiling (free to steer to any HIGHER inclination via azimuth,
   since that's a launch-day choice), a rendezvous has no such free band — meeting a specific
   existing depot in a specific existing plane costs a burn in EITHER direction, so this is a
   plain symmetric Δv≈2·v·sin(Δi/2) on the angular mismatch, no direction-dependent asymmetry.

   IDENTITY GUARANTEE (checked in tests): depotPhasingDv requires the mission be .profile-shaped
   (the only category the depot benefits at all) — a flat-reqDv mission like crew_orbit or
   Comsat Block Buy (which DO carry .inclination, for the unrelated launch-azimuth tax above) is
   therefore provably 0 regardless of state.depotUse, since the depot mechanic doesn't apply to
   them at all. And no mission today combines .profile with .inclination, so depotPhasingDv is
   provably 0 for EVERY mission in MISSIONS, regardless of what the player sets state.depotUse to.
   This is mechanism-only, exactly like inclinationDv's slice 1: no existing mission's numbers move. */
const DEPOT_INCLINATION=LAUNCH_SITE_LAT; // no depot vehicle carries its own .inclination — it forms in the launch site's default/free plane
function depotPhasingDv(m){
  if(!m || !m.profile || !(state.depotUse>0)) return 0; // opt-in: only meaningful for depot-eligible (.profile) missions, and only a cost of USING the depot this flight, not a static mission property
  const incl = m.inclination==null ? DEPOT_INCLINATION : m.inclination; // no .inclination ⇒ assumed to already share the depot's plane
  const dOff = Math.abs(incl-DEPOT_INCLINATION);
  if(dOff<=0) return 0;
  return Math.round(2*INCLINATION_LEO_V*Math.sin((dOff*Math.PI/180)/2));
}
// #45: ground-track math for a mission with a known .inclination — the classic sinusoidal lat/lon path
// a satellite traces under it, for a circular orbit (standard argument-of-latitude parametrization).
// LEO_PERIOD_MIN is a flavor approximation for the per-orbit westward drift (Earth rotating under the
// orbit plane) — the game doesn't model altitude/period, so this is illustrative, not precision orbit
// prediction. Returns `passes` arrays of {lon,lat} points; pass 0's ascending node is at ascNodeLon,
// later passes drift west (successive orbits, Earth having rotated further beneath them).
const LEO_PERIOD_MIN=90;
function groundTrackPasses(inclDeg, ascNodeLon, passes){
  const incl=inclDeg*Math.PI/180, driftPerPass=360*(LEO_PERIOD_MIN/1440), out=[];
  for(let p=0;p<passes;p++){
    const nodeLon=ascNodeLon - p*driftPerPass, seg=[];
    for(let u=0;u<=360;u+=4){
      const ur=u*Math.PI/180;
      const lat=Math.asin(Math.sin(incl)*Math.sin(ur))*180/Math.PI;
      let lon=nodeLon + Math.atan2(Math.cos(incl)*Math.sin(ur), Math.cos(ur))*180/Math.PI;
      lon=((lon+180)%360+360)%360-180;
      seg.push({lon,lat});
    }
    out.push(seg);
  }
  return out;
}
/* ---------- Physics-realism #2: one-way communication light-lag ----------
   Distance-from-Sun (AU) is a static per-body constant — real orbital position/ephemeris isn't modeled
   anywhere else in this game (see #114's own note that altitude/period aren't tracked either), so
   Earth-to-body distance is approximated as a min/max RANGE (closest opposition vs. farthest
   conjunction: |bodyAU−1| and bodyAU+1) rather than a single live-simulated figure — same
   "representative, not simulated" spirit as reqDv's flat Δv numbers. Moons share their parent planet's
   AU (the moon-to-planet leg is negligible at interplanetary scale); Earth's own Moon is the one
   exception — its table entry IS already an Earth-distance, not a Sun-distance, handled specially below.
   Feeds display only (mission control flavor) — no gameplay number reads this. */
// NOTE (E4.1): this flat AU table + synodicDays() below are the light-lag / conjunction "flavor"
// model — real-DAY periods, all bodies incl. moons/Pluto/Oort, epoch = opposition-for-all. E4.1 added
// a separate, more precise ORBITAL_ELEMENTS + planetHelio() (real elements w/ eccentricity, game-day
// periods, planets only) for launch windows and the future 3D view. Kept deliberately separate for now
// — unifying would move the shipped conjunction blackout dates. Unification target is E4.3, when the 3D
// scene needs real positions for every body (moons included) and BODY_AU can fold into an extended
// ORBITAL_ELEMENTS. Until then: BODY_AU for light-lag/conjunction, ORBITAL_ELEMENTS for windows/3D.
const BODY_AU={mercury:0.39, venus:0.72, moon:0.00257, mars:1.52, phobos:1.52, belt:2.77,
  jupiter:5.20, io:5.20, europa:5.20, ganymede:5.20, callisto:5.20,
  saturn:9.58, titan:9.58, rhea:9.58, uranus:19.2, titania:19.2, oberon:19.2,
  neptune:30.1, triton:30.1, pluto:39.5, oort:2000};
const C_KM_S=299792.458; // speed of light, km/s
function lightLagMinutes(bodyId, farthest){
  const au=BODY_AU[bodyId]; if(au==null) return null;
  const distAU = bodyId==='moon' ? au : (farthest ? au+1 : Math.abs(au-1));
  return round2(distAU*149597870.7/C_KM_S/60);
}
/* ---------- Physics realism #3: solar conjunction blackout ----------
   When a body passes near-directly behind the Sun as seen from Earth, radio comms degrade or black out
   entirely — real and well-documented (NASA suspends commanding Mars rovers for ~2-3 weeks roughly every
   26 months, at each conjunction). Orbital period derived from BODY_AU via Kepler's third law
   (T_years ≈ AU^1.5 — a flavor approximation, not a precision ephemeris, same spirit as lightLagMinutes);
   synodic period (time between successive conjunctions) follows from that. Anchored to a fixed epoch
   (absDay 0 = opposition/best-geometry for every body — a simplification, not synchronized real
   astronomy) with conjunctions falling at the midpoint of each synodic cycle. Excludes Earth (trivial)
   and the Moon (its BODY_AU entry is an Earth-distance, not a Sun-distance — Kepler doesn't apply, and
   the Moon doesn't have a meaningful solar-conjunction blackout regardless of Earth's position).
   CONJUNCTION_BLACKOUT_HALFDAYS is a flat representative half-window (~Mars' real ballpark), used for
   every body rather than deriving each one's true angular-sweep rate. Display-only, like light-lag. */
const CONJUNCTION_BLACKOUT_HALFDAYS=10; // ±10 days around exact conjunction ≈ 20-day blackout window
function synodicDays(bodyId){
  const au=BODY_AU[bodyId]; if(au==null || bodyId==='moon') return null;
  const tYears=Math.pow(au,1.5);
  const sYears=1/Math.abs(1-1/tYears);
  return Math.round(sYears*365.25);
}
function nextConjunction(bodyId){
  const syn=synodicDays(bodyId); if(syn==null) return null;
  const half=syn/2;
  const phase=((absDay()-half)%syn+syn)%syn; // days since the most recent conjunction epoch, in [0,syn)
  const distToNearest=Math.min(phase, syn-phase);
  const inBlackout=distToNearest<=CONJUNCTION_BLACKOUT_HALFDAYS;
  return { syn, inBlackout,
    daysRemaining: inBlackout ? Math.round(CONJUNCTION_BLACKOUT_HALFDAYS-distToNearest) : 0,
    daysToNext: Math.round(syn-phase) };
}

function stackPerformance(stages, payload){
  const sm=stages.map(stageMasses);
  // strap-on boosters lift the full wet stack then jettison; the liftoff TWR they add reduces the
  // boost-phase gravity loss. Compute liftoff mass + combined liftoff TWR up front so stage 1's
  // gravity loss can use it. Zero boosters == exactly the prior (loss-free-for-good-TWR) numbers.
  const bm=boosterMasses();
  const stackWet=sm.reduce((a,b)=>a+b.wet,0);
  const liftoff=payload+stackWet+(bm?bm.wet:0);
  const engOut=!!state.engineOut && stages[0].count>=3 && !!state.research.redundant_avionics; /* Phase 3: needs Redundant Avionics */ // Phase 3: reserve margin to survive an engine failure
  const coreThrust=sm[0].eng.thrustSL*stages[0].count*(engOut?(stages[0].count-1)/stages[0].count:1);
  const boostThrust=bm?bm.eng.thrustSL*bm.count:0;
  const twr=((coreThrust+boostThrust)*thrustMult())/(liftoff*G0); // #2b research scales liftoff thrust
  let totalDv=0; const stageDv=[], stageTwr=[], stageGravLoss=[];
  for(let i=0;i<stages.length;i++){
    let above=payload;
    for(let j=i+1;j<stages.length;j++) above+=sm[j].wet;
    const m0=above+sm[i].wet, mf=above+sm[i].dry, e=sm[i].eng;
    const isp=((i===0)?(e.ispSL+e.ispVac)/2:e.ispVac)*ispMult(); // first stage flies through atmosphere; #2b research scales Isp
    const d=sm[i].drop, ideal=(mf>0 && m0>mf)? isp*G0*(d?Math.log(m0/(m0-d.prop))+Math.log((m0-d.prop-d.dry)/(mf-d.dry)):Math.log(m0/mf)):0;
    // per-stage ignition TWR (SL thrust for stage 1, vac for uppers)
    const th=((i===0)?e.thrustSL:e.thrustVac)*stages[i].count*thrustMult();
    const ignTwr=m0>0? th/(m0*G0):0;
    stageTwr.push(ignTwr);
    // gravity loss: stage 1 keyed to the booster-assisted liftoff TWR, uppers to ignition TWR
    const lossFrac=gravLossFrac((i===0)?twr:ignTwr, (i===0)?GRAV_NOM_TWR0:GRAV_NOM_TWR_UP);
    const loss=ideal*lossFrac; stageGravLoss.push(loss);
    stageDv.push(ideal-loss); totalDv+=ideal-loss;
  }
  // booster boost segment — shares stage 1's boost-phase gravity loss (same low, vertical phase)
  let boostDv=0, boostGravLoss=0;
  if(bm){
    const e=bm.eng;
    const isp=((e.ispSL+e.ispVac)/2)*ispMult(); // boosters fly through the atmosphere → SL/Vac average
    const m0=payload+stackWet+bm.wet, mf=payload+stackWet+bm.dry;
    const idealB=(mf>0 && m0>mf)? isp*G0*Math.log(m0/mf):0;
    boostGravLoss=idealB*gravLossFrac(twr, GRAV_NOM_TWR0); boostDv=idealB-boostGravLoss;
    totalDv+=boostDv;
  }
  const gravLoss=stageGravLoss.reduce((a,b)=>a+b,0)+boostGravLoss;
  return {sm,stageDv,totalDv,stageTwr,stageGravLoss,gravLoss,liftoff,twr,boostDv,boosters:bm};
}
// Legs that can use propellant made on the spot once the tech is researched, keyed by mission id. OV-C7.3: with a `site`, the
// tonnes come out of that base's tank (localFuelFor in supply.js). The Belt has no base: its claim is the plant.
const ISRU_FREE_LEG = {
  luna_landing: {site:'lunar_base', leg:'Ascent to Lunar Orbit', research:'lunar_isru', label:'Lunar ISRU'},
  mars_orbit:   {site:'mars_base', leg:'Trans-Earth Injection', research:'mars_isru',  label:'Mars ISRU'},
  mars_landing: {site:'mars_base', leg:'Ascent to Mars Orbit', research:'mars_isru',  label:'Mars ISRU'}, // I1: ISRU fuels the ascent vehicle, not just TEI — the classic Mars-architecture application
  belt_mining:  {leg:'Trans-Earth Injection', research:'belt_volatiles', label:'Belt Volatiles ISRU'},
};
// I6: orbital-capture legs at atmosphere-bearing bodies — Mars, Jupiter, Saturn — that Aerocapture
// research cuts by 70% once researched (see legBurn()). Airless-body captures
// (Ceres, the Moon, etc.) are correctly untouched — there's no atmosphere there to skim.
const AEROCAPTURE_LEG_RE=/Mars Orbit Insertion|Jovian Orbit Insertion|Saturn System Capture/;
/* What one burn really costs this company, m/s. Other planets give a push on the long ways out; braking in the air is a different burn, so both can count in one trip. */
function legBurn(leg){
  let dv=leg.dv; if(state.research.gravity_assist_planning && leg.by!=='lv' && /Jupiter|Trans-Belt|Saturn/i.test(leg.name||'')) dv=Math.round(dv*.92);
  if(state.research.aerocapture && AEROCAPTURE_LEG_RE.test(leg.name||'')) dv=Math.round(dv*.3); return dv;
}
function missionAerocaptureLeg(m){ const l=(m&&m.profile||[]).find(x=>AEROCAPTURE_LEG_RE.test(x.name||'')); return l?l.name:null; }
// walk a mission profile leg by leg; in-space stages spend propellant while carrying the surviving stack
// #6: orbital-assembly route — pre-position the heavy in-space modules on separate
// launches and dock them in LEO, so the main launch never has to loft them. Trades
// raw lift for extra flights, integration time, and docking risk.
const ASSEMBLY_LAUNCH_COST=0.5;  // $M per extra dedicated assembly flight
const ASSEMBLY_DOCK_REL=0.97;    // reliability factor per docking (halved by auto_rendezvous)
function assemblyAvailable(m){ return !!(state.research.orbital_assembly && m && m.profile && m.modules && m.modules.includes('transfer') && !(m._arch&&m._arch.id==='eor')); }
function assemblyOn(m){ return !!(state.assembleOrbit && assemblyAvailable(m)); }
function assemblyModules(m){ const mods=[]; if(!assemblyAvailable(m)) return mods; if(m.modules.includes('transfer')) mods.push('transfer'); if(m.modules.includes('lander')) mods.push('lander'); return mods; }
function assemblyFlights(m){ return assemblyOn(m)?assemblyModules(m).length:0; }
function dockingServices(){ const out={}; for(const key of DOCKING_SERVICE_KEYS) out[key]=false; for(const key of arguments) if(key in out) out[key]=true; return out; }
function dockingBuildCapability(m){
  if(!m) return makeDockingCapability({missionId:'unknown'});
  const actors=[], actorMap={};
  function actor(id,label){ if(!actorMap[id]){ actorMap[id]={id,label,interfaces:[]}; actors.push(actorMap[id]); } return actorMap[id]; }
  function port(ownerId,ownerLabel,id,standard,size,role,services){ actor(ownerId,ownerLabel).interfaces.push({id,standard,size,role,services}); }
  const arch=m._arch&&m._arch.id;
  // LOR/EOR hardware is mission-integrated: an early directional crew-transfer
  // interface between the lunar ascent craft and its command capsule.
  if(arch==='lor'||arch==='eor'){
    port('lunar_ascent','Lunar ascent craft','lunar_ascent_nose','probe_drogue','standard','active',dockingServices('crew','cargo','power','data'));
    port('command_capsule','Command capsule','command_capsule_nose','probe_drogue','standard','passive',dockingServices('crew','cargo','power','data'));
  }
  // EOR inherently carries assembly fitment. Other transfer missions only
  // freeze these ports when Orbital Assembly was available at build time.
  const assemblyFitted=arch==='eor'||assemblyAvailable(m);
  if(assemblyFitted){
    port('departure_stack','Departure stack','departure_transfer_port','androgynous','standard','androgynous',dockingServices('fuel','power','data','permanent'));
    port('transfer_module','Transfer stage','transfer_module_port','androgynous','standard','androgynous',dockingServices('fuel','power','data','permanent'));
    if(m.modules&&m.modules.includes('lander')){
      port('departure_stack','Departure stack','departure_lander_port','androgynous','standard','androgynous',dockingServices('cargo','power','data','permanent'));
      port('lander_module','Lander','lander_module_port','androgynous','standard','androgynous',dockingServices('cargo','power','data','permanent'));
    }
  }
  // D2 station visits carry an explicit capsule/pod interface and the exact
  // facility berth reserved when the player created the mission. A generic
  // fairing or probe core never silently acquires cargo-transfer capability.
  if(m.stationVisit){
    const visit=m.stationVisit, def=facilityById(visit.facilityId), berth=facilityVisitingBerths(visit.facilityId).find(b=>b.id===visit.berthId);
    const actorId=`station-visitor:${m.id}`, actorLabel=visit.actorKind==='capsule'?'Crew capsule':'Cargo pod';
    port(actorId,actorLabel,'visitor_port','androgynous','standard','androgynous',dockingServices(...stationVisitServices(visit.kind)));
    if(def&&berth) port(`facility:${visit.facilityId}`,def.name,berth.interface.id,berth.interface.standard,berth.interface.size,berth.interface.role,berth.interface.services);
  }
  if(m.orbitDeployment){
    const deploy=m.orbitDeployment, actorId=`orbit-deploy:${m.id}`;
    port(actorId,orbitAssetKindLabel(deploy.kind),'forward_port','androgynous','standard','androgynous',dockingServices(...orbitAssetServices(deploy.kind)));
  }
  if(m.vehicleDocking){
    const visit=m.vehicleDocking, target=orbitAssetById(visit.targetAssetId), actorId=`orbit-visitor:${m.id}`;
    port(actorId,orbitAssetKindLabel(visit.actorKind),'approach_port','androgynous','standard','androgynous',dockingServices(...orbitAssetServices(visit.actorKind)));
    if(target){
      const targetActor=orbitAssetActor(target), targetPort=targetActor&&targetActor.interfaces.find(p=>p.id===visit.targetPortId);
      if(targetPort) port(targetActor.id,targetActor.label,targetPort.id,targetPort.standard,targetPort.size,targetPort.role,targetPort.services);
    }
  }
  return makeDockingCapability({missionId:m.id,guidance:state.research.auto_rendezvous?'automated':(state.research.orbital_assembly?'assisted':'manual'),actors});
}
function frozenDockingBuildCapability(m,snapshot){
  if(snapshot==null) return dockingBuildCapability(m);
  if(snapshot.missionId===m.id&&dockingCapabilityErrors(snapshot).length===0) return makeDockingCapability(snapshot);
  // A malformed or wrong-mission frozen record never gains live hardware by
  // fallback. It will produce an exact missing-interface launch rejection.
  return makeDockingCapability({missionId:m.id,guidance:'manual'});
}
function dockingOperationRecord(m,id,purpose,actorId,actorPortId,targetId,targetPortId,services,source,reliability){
  return makeDockOperation({id:`${m.id}:${id}`,missionId:m.id,purpose,status:'planned',actorId,actorPortId,targetId,targetPortId,services,source,reliability});
}
function dockingMissionOperations(m,build){
  if(!m) return [];
  const ops=[], arch=m._arch&&m._arch.id;
  // Architecture reliability modifiers remain at their established balance in
  // D1; per-operation tuning belongs to D5. The operation records still make
  // the real rendezvous authoritative for phase attribution and anomalies.
  if(arch==='eor'){
    ops.push(dockingOperationRecord(m,'eor-transfer','Earth-orbit transfer-stage assembly','transfer_module','transfer_module_port','departure_stack','departure_transfer_port',['fuel','power','data','permanent'],'architecture',1));
    if(m.modules&&m.modules.includes('lander')) ops.push(dockingOperationRecord(m,'eor-lander','Earth-orbit lander assembly','lander_module','lander_module_port','departure_stack','departure_lander_port',['cargo','power','data','permanent'],'architecture',1));
  }
  if(arch==='lor'||arch==='eor') ops.push(dockingOperationRecord(m,'lunar-rendezvous','Lunar-orbit crew rendezvous','lunar_ascent','lunar_ascent_nose','command_capsule','command_capsule_nose',['crew','cargo','power','data'],'architecture',1));
  // The optional assembly route retains its existing per-module operation and
  // reliability. EOR already includes those assembly operations above.
  if(assemblyOn(m)&&arch!=='eor'){
    const p=1-(1-ASSEMBLY_DOCK_REL)*(build.guidance==='automated'?0.5:1)*(stationServiceTier()>=4?0.5:1); /* eval #6: docked by the shipyard's crew */
    if(assemblyModules(m).includes('transfer')) ops.push(dockingOperationRecord(m,'assembly-transfer','Orbital transfer-stage assembly','transfer_module','transfer_module_port','departure_stack','departure_transfer_port',['fuel','power','data','permanent'],'orbital_assembly_route',p));
    if(assemblyModules(m).includes('lander')) ops.push(dockingOperationRecord(m,'assembly-lander','Orbital lander assembly','lander_module','lander_module_port','departure_stack','departure_lander_port',['cargo','power','data','permanent'],'orbital_assembly_route',p));
  }
  if(m.stationVisit){
    const visit=m.stationVisit, berthId=`${visit.berthId}:port`;
    ops.push(dockingOperationRecord(m,'station-visit',stationVisitPurpose(visit.kind),`station-visitor:${m.id}`,'visitor_port',`facility:${visit.facilityId}`,berthId,stationVisitServices(visit.kind),'station_visit',1));
  }
  if(m.vehicleDocking){
    const visit=m.vehicleDocking;
    ops.push(dockingOperationRecord(m,'orbit-dock',`Vehicle rendezvous with ${orbitAssetById(visit.targetAssetId)?.name||'orbital target'}`,
      `orbit-visitor:${m.id}`,'approach_port',`orbit-asset:${visit.targetAssetId}`,visit.targetPortId,visit.services,'orbit_asset_visit',1));
  }
  return ops;
}
function dockingMissionCapability(m,frozenBuild){
  const build=frozenDockingBuildCapability(m,frozenBuild), operations=dockingMissionOperations(m,build);
  let actors=build.actors.map(makeDockActor); const reserved=[], rejections=[];
  for(const operation of operations){
    if(operation.source==='station_visit'){
      const visit=m.stationVisit, fs=visit&&facilityState(visit.facilityId), def=visit&&facilityById(visit.facilityId);
      const berth=visit&&facilityVisitingBerths(visit.facilityId).find(b=>b.id===visit.berthId);
      if(!fs||!fs.built||!def){ rejections.push({operationId:operation.id,reasons:['target-missing']}); continue; }
      if(!berth||!dockBerthAvailability(berth,operation.id).ok){ rejections.push({operationId:operation.id,reasons:['berth-unavailable']}); continue; }
      const frozenTarget=findDockInterface(actors,operation.targetId,operation.targetPortId);
      if(!frozenTarget){ rejections.push({operationId:operation.id,reasons:['interface-not-found']}); continue; }
      frozenTarget.port.occupiedBy=berth.interface.occupiedBy;
    }
    if(operation.source==='orbit_asset_visit'){
      const visit=m.vehicleDocking, target=visit&&orbitAssetById(visit.targetAssetId);
      if(!target){ rejections.push({operationId:operation.id,reasons:['target-missing']}); continue; }
      const reservation=target.reservation, livePort=target.interfaces.find(port=>port.id===visit.targetPortId);
      if(target.status!=='reserved'||!reservation||reservation.operationId!==operation.id||reservation.missionId!==m.id||!livePort||livePort.occupiedBy!==operation.id){
        rejections.push({operationId:operation.id,reasons:['target-reservation-stale']}); continue;
      }
      const frozenTarget=findDockInterface(actors,operation.targetId,operation.targetPortId);
      if(!frozenTarget){ rejections.push({operationId:operation.id,reasons:['interface-not-found']}); continue; }
      frozenTarget.port.occupiedBy=livePort.occupiedBy;
    }
    const result=reserveDockingOperation(operation,actors);
    if(!result.ok){ rejections.push({operationId:operation.id,reasons:result.reasons.slice()}); continue; }
    actors=result.actors; reserved.push(result.operation);
  }
  const assemblyFactor=reserved.filter(op=>op.source==='orbital_assembly_route').reduce((factor,op)=>factor*op.reliability,1);
  const archDockingAdd=(m&&m._arch&&m._arch.id==='eor')?finiteRecordNumber(m._arch.relMod):0;
  const presentation=reserved.map(op=>dockingPresentationSpec(op,actors,/^Earth-orbit/.test(op.purpose)?'earth':((missionDestination(m).bodyId)||'earth'))).filter(Boolean);
  return makeDockingCapability({missionId:m.id,guidance:build.guidance,actors,operations:reserved,presentation,
    reliability:{factor:assemblyFactor,additive:archDockingAdd},rejections});
}
function dockingReliabilityAdjustment(m,capability){
  const cap=capability&&capability.missionId===m.id?capability:dockingMissionCapability(m);
  const rel=cap&&cap.reliability||{};
  return {factor:Math.max(0,finiteRecordNumber(rel.factor,1)),additive:finiteRecordNumber(rel.additive),operations:(cap&&cap.operations||[]).length};
}
function assemblyDockPenalty(m,capability){ return dockingReliabilityAdjustment(m,capability).factor; }
function dockingOperationFromContext(ctx){
  const operations=ctx&&ctx.docking&&Array.isArray(ctx.docking.operations)?ctx.docking.operations:[];
  return operations.find(op=>dockOperationErrors(op).length===0&&['reserved','approach','soft_capture','hard_dock'].includes(op.status))||null;
}
function dockingRejectionText(capability){
  const first=capability&&capability.rejections&&capability.rejections[0]; if(!first) return '';
  const labels={'standard-mismatch':'wrong docking standard','size-mismatch':'wrong docking-port size','role-mismatch':'both ports have incompatible active/passive roles','actor-port-unavailable':'the spacecraft port is already reserved','target-port-unavailable':'the target port is already reserved','service-mismatch':'the ports do not share the required transfer service','interface-not-found':'the built vehicle lacks a required docking interface','target-missing':'the target spacecraft or station no longer exists','target-reservation-stale':'the exact target interface reservation is stale','berth-unavailable':'the reserved station berth is no longer available','invalid-operation':'the docking plan is invalid'};
  return `Docking unavailable — ${(first.reasons||[]).map(reason=>labels[reason]||reason).join(', ')}.`;
}
function stationVisitDockingSnapshot(m,ctx){
  const cap=ctx&&ctx.docking&&ctx.docking.missionId===m.id?makeDockingCapability(ctx.docking):dockingMissionCapability(m,dockingBuildCapability(m));
  const operation=(cap.operations||[]).find(op=>op.source==='station_visit');
  if(!operation) return null;
  const actor=findDockInterface(cap.actors,operation.actorId,operation.actorPortId), target=findDockInterface(cap.actors,operation.targetId,operation.targetPortId);
  return actor&&target?{cap,operation,actor:actor.actor,target:target.actor}:null;
}
function applyStationVisitTransfer(m,ctx,snapshot){
  const visit=m.stationVisit, fs=facilityState(visit.facilityId), def=facilityById(visit.facilityId), services=snapshot.operation.services;
  if(!fs||!fs.built||!def) return makeDockTransferReceipt({kind:visit.kind,status:'none',services});
  if(visit.kind==='crew_rotation'){
    const ops=stationOps(fs), current=stationCrewIds(fs), incoming=ctx.crewId&&staffRecord(ctx.crewId)?ctx.crewId:null, outgoing=current[0]||null;
    if(!incoming||!outgoing||incoming===outgoing||!services.includes('crew')) return makeDockTransferReceipt({kind:visit.kind,status:'none',services});
    ops.crewManaged=true; ops.crewIds=[...current.slice(1),incoming];
    ops.rotationDueAbs=absMonth()+crewTour(fs); ops.rotationNotifiedAbs=-1;
    log('ok',`${def.icon} ${def.name}: hard-dock crew transfer complete — ${personById(incoming)?.name||incoming} aboard; ${personById(outgoing)?.name||outgoing} returning in the capsule.`);
    return makeDockTransferReceipt({kind:visit.kind,status:'applied',services,crewInId:incoming,crewOutId:outgoing,appliedAbs:absDay()});
  }
  if(visit.kind==='resupply'){
    const transfer=visit.transfer||{}, cost=round2(Math.max(0,finiteRecordNumber(transfer.cost))), months=Math.max(0,finiteRecordNumber(transfer.monthsShipped));
    if(!services.includes('cargo')) return makeDockTransferReceipt({kind:visit.kind,status:'none',services});
    /* Phase 4b: a full pod tops the station up to full; the provisions aren't bought, and the tenants pay for what was delivered */
    const delivered=Math.max(0,supplyMax(visit.facilityId)-facilitySupply(visit.facilityId)), paid=stationDeliveryValue(visit.facilityId,delivered);
    fs.supply=supplyMax(visit.facilityId); fs.starvedMonths=0; state.money=round2(state.money+paid); bookCash(paid,'payout',`${def.name} supply delivery`);
    log('ok',`${def.icon} ${def.name}: cargo pod hard-docked and transferred ${delivered.toFixed(1)} months of provisions — the station's tenants paid ${fM(paid)}.`);
    return makeDockTransferReceipt({kind:visit.kind,status:'applied',services,cargo:{monthsShipped:delivered,cost:0,paid},appliedAbs:absDay()});
  }
  if(visit.kind==='module_delivery'){
    const modId=visit.transfer&&visit.transfer.modId||m.deliverModule&&m.deliverModule.modId, cost=m.moduleCost;
    state.money-=cost; bookCash(-cost,'sitebuild',(stationModuleDef(modId)||{}).name||'Site module',visit.facilityId);
    const applied=services.includes('permanent')&&dockModuleNow(visit.facilityId,modId,`${fM(cost)}, flown`);
    return makeDockTransferReceipt({kind:visit.kind,status:applied?'applied':'none',services,cargo:{modId,moduleCost:cost},appliedAbs:applied?absDay():null});
  }
  return makeDockTransferReceipt({kind:'none',status:'none',services});
}
function settleStationVisit(m,ctx){
  const visit=m&&m.stationVisit, snapshot=visit&&stationVisitDockingSnapshot(m,ctx);
  if(!visit||!snapshot) return {ok:false,reason:'missing-docking-operation'};
  const fs=facilityState(visit.facilityId), prior=fs&&stationOps(fs).dockedVisitors.find(v=>v&&v.operationId===visit.operationId);
  if(prior) return {ok:prior.transfer.status==='applied',hardDock:true,remained:true,disposition:'remain',operation:snapshot.operation,actors:snapshot.cap.actors,transfer:prior.transfer,visitor:prior,replay:true};
  const berth=facilityVisitingBerths(visit.facilityId).find(b=>b.id===visit.berthId);
  if(!fs||!berth||berth.interface.occupiedBy!==snapshot.operation.id){
    releaseStationVisitReservation(visit.facilityId,visit.operationId);
    return {ok:false,reason:'target-unavailable',operation:snapshot.operation,actors:snapshot.cap.actors};
  }
  const operation=makeDockOperation(Object.assign({},snapshot.operation,{status:'hard_dock'}));
  const transfer=applyStationVisitTransfer(m,ctx,Object.assign({},snapshot,{operation}));
  const mayRemain=visit.disposition==='remain'&&visit.kind!=='module_delivery'&&ctx.hullId&&hullById(ctx.hullId);
  let visitor=null;
  if(mayRemain){
    visitor=makeStationDockVisitor({id:`visitor:${operation.id}`,operationId:operation.id,missionId:m.id,facilityId:visit.facilityId,berthId:visit.berthId,
      hullId:ctx.hullId,kind:visit.actorKind,actor:snapshot.actor,target:snapshot.target,services:operation.services,arrivedAbs:absDay(),transfer,
      crewId:visit.kind==='crew_rotation'?transfer.crewOutId:null,kept:{ship:shipLeaving(m)}});
    stationOps(fs).dockedVisitors.push(visitor);
  }
  releaseStationVisitReservation(visit.facilityId,operation.id);
  if(!visitor){ const live=facilityVisitingBerths(visit.facilityId).find(b=>b.id===visit.berthId); if(live) live.interface.occupiedBy=null; }
  return {ok:transfer.status==='applied'||visit.kind==='none',hardDock:true,remained:!!visitor,disposition:visitor?'remain':'return',operation,actors:snapshot.cap.actors,transfer,visitor};
}
function failStationVisit(m){
  if(!m||!m.stationVisit) return false;
  const visit=m.stationVisit;
  releaseStationVisitReservation(visit.facilityId,visit.operationId);
  return true;
}
function orbitDeploymentActor(m,ctx){
  const actors=ctx&&ctx.docking&&ctx.docking.actors||[];
  return actors.find(actor=>actor&&actor.id===`orbit-deploy:${m.id}`)||null;
}
function settleOrbitAssetDeployment(m,ctx){
  if(!m||!m.orbitDeployment||!ctx||!ctx.hullId) return {ok:false,reason:'missing-deployment'};
  const actor=orbitDeploymentActor(m,ctx); if(!actor) return {ok:false,reason:'missing-built-interface'};
  const hull=hullById(ctx.hullId); if(!hull) return {ok:false,reason:'missing-hull'};
  const deploy=m.orbitDeployment, id=nextOrbitAssetId();
  const asset=appendOrbitAsset({id,hullId:hull.id,name:m.free?m.name:`${orbitAssetKindLabel(deploy.kind)} ${hull.serial}`,kind:deploy.kind,bodyId:deploy.bodyId,
    orbit:deploy.orbit,vehicleSnapshot:orbitAssetVehicleSnapshot(ctx,'launch-deployment'),interfaces:actor.interfaces.map(port=>Object.assign({},port,{occupiedBy:null})),
    status:'free',crewId:m.free&&ctx.crewed?ctx.crewId||null:null,cargo:{},resources:m.free?freeStores(m,ctx):{rendezvousDv:500,fuel:0,power:100},createdAbs:absDay()});
  if(!asset) return {ok:false,reason:'asset-rejected'};
  if(asset.crewId&&state.assignedAstronaut===asset.crewId) state.assignedAstronaut=null; // OV-X1: they are up there
  const aim=m.free&&freeAim(m), way=TRIP_TO[aim]&&ownAimWay(aim), by=freeWith(aim)?freeWithWay(aim)||undefined:aim==='moon'||way?moonLaunch(absDay(),state.orbitSec||0,way?()=>way:undefined):undefined; asset.path=ocFromLaunch(m,ctx,by)||(by?ocFromLaunch(m,ctx):null); if(by&&asset.path) asset.orbit.inclination=Math.round(ocFigures(asset.path).tilt*100)/100; /* OV-X2a */ clockToLaunch(asset.path); // OV-P4d: the orbit the rocket really reached. OV-W3: at the moment it really got there
  log('ok',`${asset.name} established in ${asset.orbit.band} ${asset.bodyId} orbit as a persistent, targetable craft.`);
  return {ok:true,asset,disposition:'orbit'};
}
function vehicleDockingSnapshot(m,ctx){
  const cap=ctx&&ctx.docking&&ctx.docking.missionId===m.id?makeDockingCapability(ctx.docking):dockingMissionCapability(m,dockingBuildCapability(m));
  const operation=(cap.operations||[]).find(op=>op.source==='orbit_asset_visit');
  if(!operation) return null;
  const actor=findDockInterface(cap.actors,operation.actorId,operation.actorPortId), target=findDockInterface(cap.actors,operation.targetId,operation.targetPortId);
  return actor&&target?{cap,operation,actor:actor.actor,target:target.actor}:null;
}
function settleVehicleDocking(m,ctx){
  const visit=m&&m.vehicleDocking, snapshot=visit&&vehicleDockingSnapshot(m,ctx);
  if(!visit||!snapshot||!ctx.hullId) return {ok:false,reason:'missing-docking-operation'};
  const target=orbitAssetById(visit.targetAssetId), reservation=target&&target.reservation;
  const targetPort=target&&target.interfaces.find(port=>port.id===visit.targetPortId);
  if(!target||target.status!=='reserved'||!reservation||reservation.operationId!==snapshot.operation.id||!targetPort||targetPort.occupiedBy!==snapshot.operation.id){
    releaseOrbitAssetReservation(visit.targetAssetId,visit.operationId);
    return {ok:false,reason:'target-unavailable'};
  }
  const hull=hullById(ctx.hullId), operation=makeDockOperation(Object.assign({},snapshot.operation,{status:'hard_dock'}));
  if(!hull) { releaseOrbitAssetReservation(visit.targetAssetId,visit.operationId); return {ok:false,reason:'missing-hull'}; }
  const id=nextOrbitAssetId();
  const actorAsset=appendOrbitAsset({id,hullId:hull.id,name:`${orbitAssetKindLabel(visit.actorKind)} ${hull.serial}`,kind:visit.actorKind,bodyId:target.bodyId,
    orbit:target.orbit,vehicleSnapshot:orbitAssetVehicleSnapshot(ctx,'vehicle-docking'),interfaces:snapshot.actor.interfaces,
    status:'docked',dockedTo:target.id,dockOperation:operation,crewId:null,cargo:{},resources:{rendezvousDv:250,fuel:0,power:100},createdAbs:absDay()});
  if(!actorAsset){ releaseOrbitAssetReservation(visit.targetAssetId,visit.operationId); return {ok:false,reason:'asset-rejected'}; }
  target.status='docked'; target.dockedTo=actorAsset.id; target.dockOperation=operation; target.reservation=null;
  log('ok',`${actorAsset.name} hard-docked with ${target.name}; both exact hulls remain linked in ${target.orbit.band} orbit.`);
  return {ok:true,hardDock:true,asset:actorAsset,target,operation,disposition:'orbit'};
}
function failVehicleDocking(m){
  if(!m||!m.vehicleDocking) return false;
  return releaseOrbitAssetReservation(m.vehicleDocking.targetAssetId,m.vehicleDocking.operationId);
}
function removeOrbitAsset(assetId,outcome,force){
  const asset=orbitAssetById(assetId); if(!asset) return {ok:false,why:'Orbit asset not found.'};
  if((asset.status==='docked'||asset.status==='soft-captured')&&!force) return {ok:false,why:'Undock the linked craft before removing it.'};
  const linked=asset.dockedTo&&orbitAssetById(asset.dockedTo), opId=asset.dockOperation&&asset.dockOperation.id||asset.reservation&&asset.reservation.operationId;
  const persistent=opId&&orbitOperationList().find(operation=>operation&&operation.kind==='dock'&&operation.dockOperation?.id===opId&&
    ['stationkeeping','soft_capture','hard_dock'].includes(operation.phase));
  if(persistent){
    const pair=orbitDockOperationAssets(persistent);
    if(pair){ clearOrbitAssetOperationState(pair.actor,opId); clearOrbitAssetOperationState(pair.target,opId); }
    persistent.phase='cancelled'; persistent.dockOperation=makeDockOperation(Object.assign({},persistent.dockOperation,{status:'failed'}));
    appendOrbitOperationReceipt(persistent,`${persistent.id}:asset-loss:${asset.id}`,'asset_loss',{assetId:asset.id,outcome:outcome||'lost'});
  }
  if(linked&&opId){
    linked.interfaces.forEach(port=>{ if(port.occupiedBy===opId) port.occupiedBy=null; });
    linked.status='free'; linked.dockedTo=null; linked.dockOperation=null; linked.reservation=null;
  }
  const cancelled=(state.contractOffers||[]).filter(offer=>offer&&offer.vehicleDocking&&offer.vehicleDocking.targetAssetId===asset.id);
  for(const offer of cancelled) releaseOrbitAssetReservation(asset.id,offer.vehicleDocking.operationId);
  if(cancelled.length) state.contractOffers=state.contractOffers.filter(offer=>!cancelled.includes(offer));
  if(cancelled.some(offer=>offer.id===state.activeMission)) autoAdvanceMission();
  state.orbitAssets=orbitAssetList().filter(item=>item!==asset);
  const hull=hullById(asset.hullId), terminal=outcome==='scrapped'?'scrapped':'lost';
  if(hull){ hull.status=terminal; addHullEvent(hull,terminal,null,opId||null); }
  log(terminal==='lost'?'bad':'note',`${asset.name} removed from orbital control${cancelled.length?`; ${cancelled.length} pending rendezvous cancelled`:''}.`);
  return {ok:true,asset,cancelled:cancelled.map(offer=>offer.id),released:linked&&linked.id||null};
}
// #6: the strategic routes to a deep-space destination, with unlocked/in-use status
function marsRoutes(m){
  if(!m || !m.profile) return [];
  const nuclearEng=!!((ENGINES[state.transfer.eng]||{}).transferOnly); // NTR/NEP transfer engine
  return [
    {key:'heavy',    name:'Heavy-lift',        color:trackColor('propulsion'), available:true,
     active:!assemblyOn(m)&&!(state.depotUse>0)&&!nuclearEng,
     note:(state.research.super_heavy||state.research.cryo_upper)?'Brute-force chemical stack lifted from the pad.':'Bigger chemical engines (cryo upper / F-1) make this route practical.'},
    {key:'refuel',   name:'Refueling (depot)', color:trackColor('refueling'),  available:!!state.research.orbital_depot,
     active:state.depotUse>0,
     note:state.research.orbital_depot?'Top off the transfer stage from the LEO depot — launch it nearly dry.':'Needs Orbital Propellant Depot.'},
    {key:'nuclear',  name:'Nuclear (NTR/NEP)', color:trackColor('nuclear'),    available:!!state.research.nuclear_thermal,
     active:nuclearEng,
     note:state.research.nuclear_thermal?'High-Isp nuclear transfer engine — far less propellant mass.':'Needs Nuclear Thermal Propulsion.'},
    {key:'assembly', name:'Orbital Assembly',  color:trackColor('assembly'),   available:!!state.research.orbital_assembly,
     active:assemblyOn(m),
     note:state.research.orbital_assembly?'Assemble the stack in LEO from several launches — no giant booster.':'Needs Orbital Assembly & Docking.'},
  ];
}
function simulateMission(m){
  m=asFlown(m);
  const manifest=missionMassManifest(m), crewMass=manifest.fixed.crew;
  const present={};
  for(const key in manifest.stages){ const stage=manifest.stages[key]; present[key]={eng:stage.eng,dry:stage.dry,propLeft:stage.prop,boiloffFraction:0}; }
  const carried=Object.assign({},manifest.fixed);
  // Profile legs have no authored ephemeris. Optional coastDays is coast immediately before that
  // leg. Otherwise legacy m.days is one post-departure coast before the next burn (or tail coast).
  // Explicit coastDays consumes m.days; only an unallocated remainder is tail coast.
  let coastBudget=Math.max(0,Number.isFinite(m.days)?m.days:0);
  const hasExplicitCoast=m.profile.some(leg=>legCoastDays(leg)>0);
  let legacyCoastPending=!hasExplicitCoast, boiloffLost=0;
  const applyCoast=(days)=>{
    const months=Math.max(0,Number.isFinite(days)?days:0)/30;
    if(!(months>0)) return;
    const rate=state.research.cryo_boiloff_control?BOILOFF_RATE_CONTROLLED:BOILOFF_RATE_BASE;
    for(const key in present){
      const stage=present[key], prop=(ENGINES[stage.eng]||{}).prop||'', cryo=/LH₂/.test(prop)?1:(/CH₄|methal/i.test(prop)?0.5:0);
      if(!cryo) continue;
      // Fractional loss is applied to what remains after earlier burns.  Advancing the cumulative
      // fraction this way makes split coast phases equivalent to one uninterrupted coast and keeps
      // the 30% cap cumulative rather than renewing it for every authored phase.
      const oldFraction=stage.boiloffFraction, newFraction=Math.min(BOILOFF_CAP,oldFraction+rate*cryo*months);
      const loss=Math.min(stage.propLeft,stage.propLeft*(newFraction-oldFraction)/Math.max(1-oldFraction,1e-9));
      stage.propLeft-=loss; stage.boiloffFraction=newFraction; boiloffLost+=loss;
    }
  };
  const stackMass=()=>{let s=0; for(const key in carried) s+=carried[key]; for(const key in present) s+=present[key].dry+present[key].propLeft; return s;};
  const legs=[]; let ok=true, inSpaceLegs=0, lift=null;
  const legDv=legBurn;
  for(let index=0;index<m.profile.length;index++){
    const leg=m.profile[index];
    const authoredCoast=legCoastDays(leg);
    if(authoredCoast>0){ const coast=Math.min(authoredCoast,coastBudget); applyCoast(coast); coastBudget-=coast; }
    else if(legacyCoastPending && leg.by!=='lv' && m.profile.slice(0,index).some(item=>item.by!=='lv')){ applyCoast(coastBudget); coastBudget=0; legacyCoastPending=false; }
    if(leg.by==='lv'){
      const upper=stackMass()-Object.keys(present).reduce((sum,key)=>sum+(manifest.assembled.has(key==='transfer'?'transfer':'lander')?(present[key].dry+present[key].propLeft):0),0);
      const perf=withAeroDrag(stackPerformance(state.stages, upper), m); // E3.7: same drag the bench readout shows
      // E4.6: a mission drawing from the depot (state.depotUse>0) whose own plane differs from the
      // depot's pays the rendezvous phasing burn HERE, on the same leg that reaches LEO — the depot
      // tops off tanks after this leg passes, but can't supply the plane-change itself. Zero for
      // every mission today (see depotPhasingDv); only non-zero once a future mission combines
      // .profile with .inclination AND the player opts into depotUse>0 for that flight.
      const phasingDv = (leg.name==='Ascent to LEO') ? depotPhasingDv(m) : 0;
      const legDvNeed = leg.dv + phasingDv;
      const flown=orbitFigures({},m,upper,perf); lift={name:leg.name, dv:legDvNeed, by:'lv', mass:upper, twr:perf.twr, phasingDv:phasingDv||undefined}; // OV-P2: flown when somebody asks
      const can=()=>perf.twr>1.0&&flown.totalDv>=legDvNeed; Object.defineProperties(lift,{cap:{enumerable:true,configurable:true,get:()=>Math.round(flown.totalDv)},pass:{enumerable:true,configurable:true,get:can}}); legs.push(lift);
      // depot top-off happens once in LEO — added after this leg, not counted in the LV's lift mass
      if(present.transfer && state.depotUse>0 && leg.name==='Ascent to LEO'){
        const prior=present.transfer.propLeft, topoff=state.depotUse;
        present.transfer.propLeft+=topoff;
        // Fresh depot fuel begins with no exposure.  Mixing by current inventory preserves the
        // already-accrued loss while allowing the added propellant to participate in later coasts.
        present.transfer.boiloffFraction=prior?present.transfer.boiloffFraction*prior/(prior+topoff):0;
      }
    }else{
      inSpaceLegs++;
      const mod=present[leg.by];
      if(!mod){ legs.push({name:leg.name,dv:legDv(leg),by:leg.by,cap:0,mass:0,pass:false}); ok=false; }
      else{
        const mBefore=stackMass()-(leg.alone&&present.transfer?present.transfer.dry+present.transfer.propLeft:0); // OV-B1b: the transfer stage waits in orbit
        const isp=(ENGINES[mod.eng]||ENGINES.a4).ispVac;
        const dvNeed=legDv(leg); const ga=dvNeed<leg.dv;
        /* OV-C7.3: fuel made there makes up what its own tanks lack. The transfer stage waits in orbit while the ascent stage climbs. */
        const local=localFuelFor(m,leg,stackMass()-((leg.alone||leg.by==='ascent')&&present.transfer?present.transfer.dry+present.transfer.propLeft:0),mod.propLeft,isp,dvNeed);
        if(local&&local.ok){ legs.push({name:leg.name, dv:dvNeed, cap:dvNeed, by:leg.by, mass:mBefore, pass:true, isru:local.label, local:local.site?local:undefined}); mod.propLeft=0; if(leg.dropAfter) for(const d of leg.dropAfter) if(d!=='lv') delete present[d]; continue; }
        const burned=mBefore-(mBefore/Math.exp(dvNeed/(isp*G0)));
        const cap=isp*G0*Math.log(mBefore/Math.max(mBefore-mod.propLeft, mBefore*0.001));
        const pass=burned<=mod.propLeft+1e-9;
        legs.push({name:leg.name, dv:dvNeed, cap:Math.round(cap), by:leg.by, mass:mBefore, pass, ga, alone:leg.alone||undefined, local:!pass&&local||undefined});
        if(pass) mod.propLeft-=burned; else ok=false;
      }
    }
    if(leg.dropAfter) for(const d of leg.dropAfter) if(d!=='lv') delete present[d];
    if(leg.by==='lv') delete carried.fairing; // fairings protect ascent only; avionics remains aboard
  }
  if(coastBudget>0) applyCoast(coastBudget);
  const boiloff=boiloffLost>0.01?{lost:Math.round(boiloffLost*100)/100,controlled:!!state.research.cryo_boiloff_control}:null;
  const out={boiloff, legs, crewMass, inSpaceLegs}; Object.defineProperty(out,'ok',{enumerable:true,configurable:true,get:()=>ok&&(!lift||lift.pass)}); return out;
}

// #7 manufacturing-visualisation: a step-by-step waterfall of how buildCost is built up.
// Mirrors the buildCost math in computeVehicle exactly — a validation test pins
// breakdown.total to v.buildCost across many state shapes, so the two stay in sync.

/* ---------- Mission net economics: the true margin after everything ----------
   A mission's real profit isn't just payout − build. It ties up capital for the whole
   build + flight campaign, during which the recurring monthly burn keeps running, and
   the direct build/launch/test spend lands up front. This estimates the net so the
   player can see whether a prestige mission actually pays or quietly bleeds the treasury.
   Uses the SAME payout formula as proceedLaunch so the estimate matches the payday. */
/* ---------- Spine step 2: re-flights saturate ----------
   Re-flying a completed milestone used to pay 40% of its payout forever, so re-flying your best mission
   was the dominant strategy for decades (the bot flew Endurance ~170 times). The first re-flight still
   pays 40%; each further paid re-flight within REFLIGHT_MEMORY_MONTHS takes REFLIGHT_STEP off, down to
   REFLIGHT_FLOOR, and the rate recovers as flights age out. Procedural contracts are new work every
   time and are unaffected. One function feeds the estimate, the payday and the bench label. */
const REFLIGHT_BASE=0.4, REFLIGHT_STEP=0.1, REFLIGHT_FLOOR=0.1, REFLIGHT_MEMORY_MONTHS=36;
function recentReflights(id){ const now=absMonth(); return ((state.reflights&&state.reflights[id])||[]).filter(t=>now-t<REFLIGHT_MEMORY_MONTHS); }
function reflightPayoutFrac(m){ return Math.max(REFLIGHT_FLOOR, REFLIGHT_BASE-REFLIGHT_STEP*recentReflights(m.id).length); }
// when the rate next improves: the month the oldest recent re-flight drops out of memory (null = already at base)
function reflightRecoveryAbs(m){ const r=recentReflights(m.id); return r.length?Math.min(...r)+REFLIGHT_MEMORY_MONTHS:null; }
function reflightTitle(m){
  const n=recentReflights(m.id).length, rec=reflightRecoveryAbs(m), f=Math.round(reflightPayoutFrac(m)*100);
  if(!n) return `Re-flying a completed milestone pays ${f}% of its payout. Each further re-flight within ${REFLIGHT_MEMORY_MONTHS/12} years pays ${Math.round(REFLIGHT_STEP*100)} points less, down to ${Math.round(REFLIGHT_FLOOR*100)}%. Contracts are new work and pay in full.`;
  return `${n} paid re-flight${n===1?'':'s'} in the last ${REFLIGHT_MEMORY_MONTHS/12} years — the market for this one is saturating: ${f}% of the payout. The rate improves from ${MONTHS[rec%12]} ${1942+Math.floor(rec/12)} as old flights age out. Contracts are new work and pay in full.`;
}
function recordReflight(m){ state.reflights=state.reflights||{}; const keep=recentReflights(m.id); keep.push(absMonth()); state.reflights[m.id]=keep; }
function estMissionPayout(m,maiden=false){
  const routine=!!state.completed[m.id];
  const wq=(m.window && state.committedWindow?.missionId===m.id)?(state.committedWindow.quality??1):1;
  let p=(routine?m.payout*reflightPayoutFrac(m):m.payout)*wq*diff().payoutMult*econPayoutMult()*doctrineMult('payout');
  if(m.crew>0){ const ab=astroBonus?astroBonus():{payoutMult:1}; p*=ab.payoutMult||1; }
  if(!routine && state.scooped && state.scooped[m.id]) p*=SCOOP_PAYOUT_MULT;
  if(maiden) p*=1+FIRST_DESIGN_PAYOUT_BONUS;
  return round2(p);
}
// One job's contribution includes already-paid hardware. The change in company
// cash starts now and includes recurring cash flow over this interval only.
function missionNetEconomics(m,v,sim,quote,paidHullCost){
  if(!quote){
    v=v||computeVehicle();
    if(!sim && m.profile) sim=simulateMission(m);
    quote=launchCommitmentQuote(m,v,sim,false);
  }
  const q=quote, paidBuild=round2(q.prebuilt?finiteRecordNumber(paidHullCost):q.listedBuildCost-q.buildCost);
  const remainingCost=round2(q.buildCost+q.flightBurn);
  const directCost=round2(paidBuild+remainingCost);
  const campaignDays=q.buildDays+q.preparationDays+q.launchDays+q.waitDays+q.missionDays;
  const campaignMo=campaignDays/DAYS_PER_MONTH;
  const monthlyNet=q.monthlyNet;
  // For a burn, use the exact staged reserves (including their rounding).
  // Positive recurring income is never counted as cash available to commit.
  const carryCost=monthlyNet<0?round2(q.endToEndRunway-remainingCost):round2(-monthlyNet*campaignMo);
  const routine=!!state.completed[m.id];
  const maiden=!m.tanker && maidenEligible(m);
  const payout=m.tanker?round2(0.4*tankerDelivery()):estMissionPayout(m,maiden);
  const md=state.mandate;
  let mandateBonus=0;
  if(!routine && !m.proc && md?.accepted && md.missionId===m.id){
    const arrival=absDayToParts(q.nominalFlightAbs+q.missionDays);
    const month=(arrival.y-1942)*12+arrival.m;
    if(month<=md.deadlineAbs) mandateBonus=round2(md.bonus*mandateScheduleMultiplier(md,month));
  }
  const contribution=round2(payout+mandateBonus-directCost);
  const net=round2(contribution+paidBuild-carryCost);
  return {quote:q,payout,maiden,mandateBonus,paidBuild,remainingCost,directCost,contribution,
    campaignDays,campaignMo,monthlyNet,carryCost,net,routine};
}
function missionNetHTML(m,v,sim,e=missionNetEconomics(m,v,sim)){
  const q=e.quote;
  const line=(label,value,strong=false)=>`<div class="row" style="justify-content:space-between;${strong?'font-weight:bold;border-top:1px solid var(--line)':''}">
    <span class="${strong?'':'dim'}">${label}</span><span style="font-family:var(--mono);color:${value<0?'var(--bad)':'var(--ok)'}">${value<0?'−':'+'}${fM(Math.abs(value))}</span></div>`;
  const rate=e.routine&&!m.tanker?` <span title="${esc(reflightTitle(m))}">(re-flight ×${reflightPayoutFrac(m).toFixed(2)})</span>`:'';
  const build=q.prebuilt?'Hull already paid':q.buildCredit?'Build incl. prepaid stock':'Build';
  return `<div class="mission-tag" style="margin-top:8px">If successful · ${q.prebuilt?'ready hull':'new build'}</div>
    <div style="font-size:12px;padding:2px 0">
      ${line('Payout'+rate+(e.maiden?' incl. maiden premium':''),e.payout)}
      ${e.mandateBonus?line('Mandate bonus',e.mandateBonus):''}
      ${line(build,-round2(q.buildCost+e.paidBuild))}
      ${line('Launch',-round2(q.flightBurn-q.testCost-q.rehearsalCost))}
      ${q.testCost?line('Test campaign',-q.testCost):''}
      ${q.rehearsalCost?line('Rehearsal',-q.rehearsalCost):''}
      ${line('Job contribution',e.contribution,true)}
      ${e.paidBuild?line('Already paid · add back',e.paidBuild):''}
      ${line('Company cash flow · '+e.campaignDays+' d',-e.carryCost)}
      ${line('Cash change from now',e.net,true)}
      <div class="dim">At today's rates, including ${q.preparationDays} d prep${q.waitDays?' and '+q.waitDays+' d window wait':''}. Count shared cash flow once across overlapping jobs.</div>
    </div>`;
}

/* ---------- Engine differentiation: heritage, solid simplicity, insertion precision ----------
   Two levers give engines distinct identities beyond raw stats:
   1. HERITAGE — every engine accrues successful flights (state.engineHeritage[id]). A proven
      engine earns a manufacturing discount and a small reliability edge, so old workhorses
      (F-1, kerolox) stay relevant after newer engines unlock. Diminishing, capped.
   2. SOLIDS — dead-simple to build (no turbopumps): a flat build-cost discount. But no
      throttle or shutdown once lit, so using a solid as the FINAL orbital-insertion stage
      carries a small precision reliability tax (you can't trim the burn).
   All multipliers are pure functions of state — safe across save/load. */
const ENG_HERITAGE_MAX_FLIGHTS=20;   // heritage saturates here
const ENG_HERITAGE_COST_MAX=0.20;    // up to −20% build cost when fully proven
const ENG_HERITAGE_REL_MAX=0.03;     // up to +3% reliability contribution
const SOLID_SIMPLICITY_DISCOUNT=0.15;// −15% build cost — no turbopumps or plumbing
const SOLID_INSERTION_REL_TAX=0.04;  // −4% reliability if a solid is the final insertion stage

/* Early-program learning (comprehensive evaluation 2026-11-19, P1): a green company's failures teach. While it has
   fewer than EARLY_LESSON_WINDOW successes, each failed flight adds EARLY_LESSON_REL to the next attempt (stacking
   to EARLY_LESSON_MAX stacks); the next success consumes them. Measured reason: on Engineer ~half of all openings went
   insolvent and a quarter died outright from a 0.65-reliability failure streak, then the survivors were rich by 1950
   (lethal-then-forgiven). After the window, failures feed the Phase 2 investigation loop instead. */
const EARLY_LESSON_WINDOW=5, EARLY_LESSON_REL=0.04, EARLY_LESSON_MAX=3;
function earlyLessonRel(){ return EARLY_LESSON_REL*Math.min(EARLY_LESSON_MAX, state.earlyLessons||0); }
function noteEarlyLesson(success, kind){
  if(success){ state.earlyLessons=0; return; }
  if(kind==='partial') return;
  if((state.successes||0)<EARLY_LESSON_WINDOW) state.earlyLessons=Math.min(EARLY_LESSON_MAX,(state.earlyLessons||0)+1);
}
/* ---------- Phase 3 (comprehensive evaluation 2026-11-19): hardware maturity ----------
   Measured problem: company-process reliability (heritage + every reliability node) blows through the difficulty cap
   by the end of Early Orbital, so 81–94% of all flights flew AT the cap, and an engine's own rated reliability never
   touched the odds (an A/B of five engines on one rocket gave 0.650 each). Engine choice was cost-vs-Δv only and a
   brand-new engine was as safe as a veteran one — methalox simply replaced every kerosene engine the day it arrived.
   Now the vehicle's hardware multiplies the capped process number:
     • rating: each engine type scales by its rated reliability vs the fleet norm (0.96, the V-2), within ×0.96–×1.02;
     • qualification: an engine type you have not flown carries up to NEW_ENGINE_RISK on its first flight (scaled by how
       new the technology is — engineNewRisk), falling to 0 over QUAL_FLIGHTS flights. The base V-2 is already qualified. Test campaigns and Engine Test Stands
       research credit qualification flights, so the Testing track and the static fire stay useful all game.
   Every distinct engine type on the vehicle (launch stages, strap-ons, transfer, lander) contributes — the least
   proven engine is what bites, not the most proven one. */
const QUAL_FLIGHTS=8, NEW_ENGINE_RISK=0.10, ENGINE_REL_NORM=0.96;
const TEST_QUAL_CREDIT=[0,3,6]; // per TEST_LEVELS index: a static fire / uncrewed test flight counts as qualification flights for this flight
const RESEARCH_QUAL_CREDIT={engine_test_stands:2, flight_qualification:1, autonomous_test_program:2}; /* Phase 6: the Testing track keeps paying after the process cap — new engines arrive better qualified */
function researchQualCredit(){ let c=0; for(const k in RESEARCH_QUAL_CREDIT) if(state.research&&state.research[k]) c+=RESEARCH_QUAL_CREDIT[k]; return c; }
function engineQualCredit(){ return (TEST_QUAL_CREDIT[state.testLevel]||0) + researchQualCredit(); }
function engineQualFlights(id){ const e=ENGINES[id]; if(!e) return QUAL_FLIGHTS; if(e.base) return QUAL_FLIGHTS; return Math.min(QUAL_FLIGHTS, engineHeritageFlights(id)+engineQualCredit()); }
/* How new the technology is to the WORLD, not just to you: 1940s–50s industrial engines (era 0–1) carry 40% of the
   risk, era-2 hardware 80%, and anything two eras behind the frontier is off-the-shelf (no qualification risk).
   Measured: a flat 10% on every unflown engine sent 6/30 Engineer openings bankrupt by 1951 as they moved off the V-2. */
function engineUnlockEra(id){ const r=RESEARCH.find(x=>x.effect&&(x.effect.engine===id||(x.effect.engines||[]).includes(id))); return r?(r.eraMin||0):0; }
function engineNewRisk(id){ const e=ENGINES[id]; if(!e||e.base) return 0; const ue=engineUnlockEra(id), we=eraIndex(currentEra());
  if(we-ue>=2) return 0; return NEW_ENGINE_RISK*(ue<=1?0.4:ue===2?0.8:1); }
function engineQualFactor(id){ return 1-engineNewRisk(id)*Math.max(0,1-engineQualFlights(id)/QUAL_FLIGHTS); }
function engineRatingFactor(id){ const e=ENGINES[id]; if(!e) return 1; return Math.max(0.96,Math.min(1.02,(e.rel||ENGINE_REL_NORM)/ENGINE_REL_NORM)); }
function vehicleEngineIds(m){
  const ids=(state.stages||[]).map(s=>s.eng);
  if(typeof boostersFitted==='function'&&boostersFitted()) ids.push(state.boosters.eng);
  const mods=(m&&m.profile&&m.modules)||[];
  if(mods.includes('transfer')&&state.transfer&&state.transfer.eng) ids.push(state.transfer.eng);
  if((mods.includes('lander')||mods.includes('descent'))&&state.descent&&state.descent.eng) ids.push(state.descent.eng);
  if((mods.includes('lander')||mods.includes('ascent'))&&state.ascent&&state.ascent.eng) ids.push(state.ascent.eng);
  return [...new Set(ids.filter(id=>ENGINES[id]))];
}
function hardwareMaturity(m){
  const rows=vehicleEngineIds(m).map(id=>({id, name:ENGINES[id].name, rating:engineRatingFactor(id), qual:engineQualFactor(id), flights:engineHeritageFlights(id), qualFlights:engineQualFlights(id)}));
  const factor=rows.reduce((f,r)=>f*r.rating*r.qual,1);
  return {factor, rows};
}
function engineHeritageFlights(id){ return (state.engineHeritage&&state.engineHeritage[id])||0; }
function engineHeritageFrac(id){ return Math.min(1, engineHeritageFlights(id)/ENG_HERITAGE_MAX_FLIGHTS); }
function engineCostMult(id){
  const e=ENGINES[id]; if(!e) return 1;
  let m=1;
  m -= ENG_HERITAGE_COST_MAX*engineHeritageFrac(id); // proven hardware is cheaper to build
  if(e.solid) m -= SOLID_SIMPLICITY_DISCOUNT;         // solids: no turbopumps, cheap to cast
  return Math.max(0.5, m);
}
function engineHeritageRelBonus(id){ return ENG_HERITAGE_REL_MAX*engineHeritageFrac(id); }
// fleet-wide heritage reliability edge: the best-proven engine on the current LV stack
function fleetHeritageRelBonus(){
  const ids=(state.stages||[]).map(s=>s.eng);
  if(boostersFitted&&boostersFitted()) ids.push(state.boosters.eng);
  if(!ids.length) return 0;
  return Math.max(...ids.map(id=>engineHeritageRelBonus(id)));
}
// effective per-unit engine cost used everywhere build cost is summed
function engCost(id){ const e=ENGINES[id]; return e?e.cost*engineCostMult(id):0; }
// record a successful flight's engines toward heritage (called on mission success)
function creditEngineHeritage(spec,mission){
  if(!state.engineHeritage) state.engineHeritage={};
  const ids=new Set();
  const frozen=spec||{}, stages=Array.isArray(frozen.stages)?frozen.stages:(state.stages||[]);
  stages.forEach(s=>ids.add(s.eng));
  const boosters=frozen.boosters||state.boosters;
  if(boosters&&boosters.count>0) ids.add(boosters.eng);
  const m=mission||curMission(), transfer=frozen.transfer||state.transfer, descent=frozen.descent||state.descent, ascent=frozen.ascent||state.ascent;
  if(m&&m.profile){ if(m.modules.includes('transfer')) ids.add(transfer.eng);
    if(m.modules.includes('lander')){ ids.add(descent.eng); ids.add(ascent.eng); } }
  ids.forEach(id=>{ if(ENGINES[id]) state.engineHeritage[id]=Math.min(ENG_HERITAGE_MAX_FLIGHTS,(state.engineHeritage[id]||0)+1); });
}
/* ---------- Eval follow-up #5 (2026-12-22): proven vs advanced parts ----------
   state.partHeritage['slot:id'] counts successful flights of each ADVANCED part. partHazard() is the multiplier the part
   puts on its subsystem's failure hazard right now; partsHazardMult() feeds subsysHazardMult. */
function partUnlocked(slot,id){ const p=(PART_TABLES[slot]||{})[id]; return !!p&&(!p.research||!!(state.research&&state.research[p.research])); }
function partQualCredit(){ return (PART_TEST_CREDIT[state.testLevel]||0)+researchQualCredit(); }
function partQualFlights(slot,id){ const p=(PART_TABLES[slot]||{})[id]; if(!p||!p.adv||eraIndex(currentEra())-p.adv.era>=2) return PART_QUAL_FLIGHTS;
  return Math.min(PART_QUAL_FLIGHTS,((state.partHeritage&&state.partHeritage[slot+':'+id])||0)+partQualCredit()); }
function partHazard(slot,id){ const p=(PART_TABLES[slot]||{})[id]; if(!p) return 1; if(!p.adv) return p.haz;
  return p.haz+(p.adv.haz-p.haz)*(1-partQualFlights(slot,id)/PART_QUAL_FLIGHTS); }
function partsHazardMult(sub,m){ const p=curParts(); let k=1;
  for(const slot in PART_TABLES){ if(PART_SUBSYS[slot]!==sub||(slot==='fairing'&&m&&m.crew>0)) continue; k*=partHazard(slot,p[slot]); } /* crewed flights carry a capsule, not a fairing */
  return k; }
function partsHazardActive(){ const p=curParts(); return Object.keys(PART_TABLES).some(s=>partHazard(s,p[s])!==1); }
/* the frozen spec of the vehicle that flew earns the credit, not whatever is on the bench when a long cruise settles */
function creditPartHeritage(spec){
  const parts=Object.assign(defaultParts(),spec&&spec.parts||curParts()); state.partHeritage=state.partHeritage||{};
  for(const slot in PART_TABLES){ const p=PART_TABLES[slot][parts[slot]]; if(!p||!p.adv) continue;
    const key=slot+':'+parts[slot]; state.partHeritage[key]=Math.min(PART_QUAL_FLIGHTS,(state.partHeritage[key]||0)+1); }
}
function unprovenParts(parts,testLevel){ const p=Object.assign(defaultParts(),parts||curParts()), keep=state.testLevel;
  try{ if(testLevel!=null) state.testLevel=testLevel;
    return Object.keys(PART_TABLES).filter(s=>partQualFlights(s,p[s])<PART_QUAL_FLIGHTS).map(s=>({slot:s,id:p[s],name:PART_TABLES[s][p[s]].name,flights:partQualFlights(s,p[s])})); }
  finally{ state.testLevel=keep; } }
/* success odds and delta-v the bench rocket would have with each option of one slot (same authority as the go/no-go block) */
function partOptions(slot,m){
  const keep=state.parts, base=curParts(), out={};
  try{ for(const id in PART_TABLES[slot]){ state.parts=Object.assign({},base,{[slot]:id}); const v=computeVehicle(), sim=m.profile?simulateMission(m):null;
    out[id]={odds:effectiveReliability(m,v,sim,m.crew>0), dv:v.totalDv, cost:v.buildCost}; } }
  finally{ state.parts=keep; }
  return out;
}
// is a solid the final stage doing orbital insertion? (last stage, non-profile orbital-class mission)
function solidInsertionTax(m){
  const last=(state.stages||[])[ (state.stages||[]).length-1 ];
  if(!last||!ENGINES[last.eng]||!ENGINES[last.eng].solid) return 0;
  if(m&&m.profile) return 0; // deep missions insert with the transfer stage, not the LV
  if(m&&(m.reqDv||0)<7000) return 0; // sub-orbital / low-energy: no precise insertion needed
  return SOLID_INSERTION_REL_TAX;
}

function buildCostBreakdown(m){
  if(!m) m=curMission();
  const rows=[];
  let cost=state.stages.reduce((a,s)=>a+engCost(s.eng)*s.count+0.02*s.prop,0.1);
  const bmCost=boosterMasses();
  if(bmCost) cost+=engCost(bmCost.eng.id)*bmCost.count + 0.02*bmCost.propTotal;
  if(m && m.tanker){ cost+=0.02*state.transfer.prop; }
  else if(m && m.profile){
    if(m.modules.includes('transfer')) cost+=engCost(state.transfer.eng)+0.02*state.transfer.prop;
    if(m.modules.includes('lander')){
      cost+=engCost(state.descent.eng)+0.02*state.descent.prop;
      cost+=engCost(state.ascent.eng)+0.02*state.ascent.prop+landerExtra(asFlown(m)).cost;
    }
  }
  cost+=freeCost(m)+capsuleCost(m)+outCost()+craftCost(m)+coverCost(m)+releaseCost(asFlown(m)); // OV-B2, OV-B3, OV-W5
  rows.push({label:'Base hardware (engines + props + modules)', kind:'base', factor:null, delta:cost, running:cost});

  function mult(label, factor){
    if(!isFinite(factor) || factor===1) return;
    const prev=cost; cost=cost*factor;
    rows.push({label, kind:'mult', factor, delta:cost-prev, running:cost});
  }
  function add(label, amount){
    if(!isFinite(amount) || amount===0) return;
    const prev=cost; cost=cost+amount;
    rows.push({label, kind:'add', factor:null, delta:cost-prev, running:cost});
  }

  const d=diff().buildCostMult; if(d!==1) mult(`Difficulty (×${d.toFixed(2)})`, d);
  { const ec=eraCostMult(); if(ec!==1) mult(`${currentEra().name}-era costs (×${ec.toFixed(2)})`, ec); } // step 5b
  const facDisc=facilityBonus((m&&m.body)||missionBody(m&&m.id)).buildDiscount;
  if(facDisc>0) mult(`Home-field facility (−${(facDisc*100).toFixed(0)}%)`, 1-facDisc);
  { const yd=shipyardDiscount(m); if(yd>0) mult(`Orbital Shipyard (−${Math.round(yd*100)}%)`, 1-yd); }
  const fam=activeFamily(), famMult=familyBuildMult(fam);
  if(famMult<1) mult(`Family heritage${fam?` "${esc(fam.name)}"`:''} (×${famMult.toFixed(2)})`, famMult);
  const foundry=foundryCostMult();
  if(foundry<1) mult(`Foundry L${prodLevel('foundry')} (×${foundry.toFixed(2)})`, foundry);
  const cad=cadenceSurcharge();
  if(cad>0) mult(`Cadence rush surcharge (+${(cad*100).toFixed(0)}%)`, 1+cad);
  const matMult=materialCostMult();
  if(matMult!==1){
    mult(`Metal and electronics today (×${matMult.toFixed(2)})`, matMult);
  }
  const mfg=mfgBuildMult();
  if(mfg<1) mult(`Manufacturing R&D (×${mfg.toFixed(2)})`, mfg);
  if(recoveryActive(m)){
    if(recoveryRefly(m)){
      const r=refurbCostMult();
      const wear=refurbWear();
      mult(`Refly refurbishment${wear>0?` (wear ${wear.toFixed(1)} of ${REFLY_WEAR_MAX})`:''} (×${r.toFixed(2)})`, r);
    }
    add(`Bringing the first stage back (${BACK_KITS[backBy()].short.toLowerCase()})`, BACK_KITS[backBy()].price);
  }
  return {rows, total: cost};
}
function buildCostBreakdownHTML(m){
  const bd=buildCostBreakdown(m);
  if(!bd.rows.length) return '';
  // Scale mini-bars against the largest |delta| in non-base rows so the smallest step still reads.
  const deltas=bd.rows.slice(1).map(r=>Math.abs(r.delta));
  const maxAbs=Math.max(0.01, ...deltas, Math.abs(bd.rows[0].delta));
  const rowsHTML=bd.rows.map((r,i)=>{
    const isBase=(i===0);
    const sign = r.delta>=0?'+':'';
    const deltaColor = isBase?'var(--ink)':(r.delta>0?'var(--bad)':'var(--ok)');
    const barFrac = Math.min(1, Math.abs(r.delta)/maxAbs);
    const barW = (barFrac*100).toFixed(1)+'%';
    const barColor = isBase?'var(--readout)':(r.delta>0?'var(--bad)':'var(--ok)');
    const side = r.delta>0?'left':(r.delta<0?'right':'left');
    return `<tr>
      <td style="padding:2px 6px;color:${isBase?'var(--ink)':'var(--dim)'};font-size:12px">${r.label}</td>
      <td style="padding:2px 4px;text-align:right;color:${deltaColor};font-size:12px;font-weight:600;white-space:nowrap">${sign}${fM(r.delta)}</td>
      <td style="padding:2px 6px;width:120px">
        <div style="position:relative;height:8px;background:#1a1a1a;border-radius:2px">
          <div style="position:absolute;top:0;${side}:0;width:${barW};height:100%;background:${barColor};border-radius:2px"></div>
        </div>
      </td>
      <td style="padding:2px 6px;text-align:right;color:var(--ink);font-size:12px;font-weight:${isBase?'400':'600'};white-space:nowrap">${fM(r.running)}</td>
    </tr>`;
  }).join('');
  return `<details style="margin:6px 0 10px"><summary style="cursor:pointer;color:var(--dim);font-size:12px;user-select:none;padding:4px 0">▸ Build-cost breakdown — ${bd.rows.length} step${bd.rows.length===1?'':'s'} · final ${fM(bd.total)}</summary>
    <table style="width:100%;margin-top:4px;border-collapse:collapse;background:var(--panel2);border-radius:4px">
      <thead><tr style="color:var(--dim);font-size:11px;text-transform:uppercase">
        <th style="padding:4px 6px;text-align:left;font-weight:500">Step</th>
        <th style="padding:4px 6px;text-align:right;font-weight:500">Δ</th>
        <th style="padding:4px 6px;text-align:left;font-weight:500">Effect</th>
        <th style="padding:4px 6px;text-align:right;font-weight:500">Running</th>
      </tr></thead>
      <tbody>${rowsHTML}</tbody>
    </table>
    <div class="dim" style="font-size:11px;padding:4px 6px;font-style:italic">Green bars are cuts (production R&amp;D, family heritage, inventory). Red bars are adds (difficulty, cadence rush, hot materials, recovery hardware).</div>
  </details>`;
}

// E3.7 (2026-11-14): stage-1 aero drag applied on top of stackPerformance() — never inside it, which the
// E3.0 slider/graph equivalence harness locks. aeroLossFrac() (parts.js) is the fraction of stage-1 Δv lost.
function withAeroDrag(perf, m){
  const f=outDrag((typeof aeroLossFrac==='function')?aeroLossFrac(m):0);
  if(!(f>0) || !perf || !perf.stageDv || !perf.stageDv.length) return Object.assign({}, perf, {dragLoss:0});
  const dragLoss=perf.stageDv[0]*f;
  const stageDv=perf.stageDv.slice(); stageDv[0]=Math.max(0, stageDv[0]-dragLoss);
  return Object.assign({}, perf, {stageDv, totalDv:Math.max(0, perf.totalDv-dragLoss), dragLoss});
}
function computeVehicle(){
  const m=curMission();
  const crewed=!!(m && m.crew>0);
  const payload=lvPayload(m);
  const perf=withAeroDrag(stackPerformance(state.stages, payload), m); // E3.7: aero drag is real flight physics
  const totalEng=state.stages.reduce((a,s)=>a+s.count,0);
  let totalProp=state.stages.reduce((a,s)=>a+s.prop,0);
  let buildCost=state.stages.reduce((a,s)=>a+engCost(s.eng)*s.count+0.02*s.prop,0.1);
  const bmCost=boosterMasses();
  if(bmCost){ buildCost+=engCost(bmCost.eng.id)*bmCost.count + 0.02*bmCost.propTotal; totalProp+=bmCost.propTotal; }
  if(m && m.tanker){
    buildCost+=0.02*state.transfer.prop; // cost of the cargo propellant itself, no engine needed
    totalProp+=state.transfer.prop;
  } else if(m && m.profile){
    if(m.modules.includes('transfer')){ buildCost+=engCost(state.transfer.eng)+0.02*state.transfer.prop; totalProp+=state.transfer.prop; }
    if(m.modules.includes('lander')){
      buildCost+=engCost(state.descent.eng)+0.02*state.descent.prop;
      buildCost+=engCost(state.ascent.eng)+0.02*state.ascent.prop+landerExtra(asFlown(m)).cost;   totalProp+=state.ascent.prop;
    }
  }
  buildCost+=partsBuildCost(crewed)+coverCost(m)+releaseCost(asFlown(m))+outCost()+craftCost(m)+freeCost(m)+capsuleCost(m); totalProp+=outProp()+freeProp(m); // BC2: avionics + fairing hardware cost. OV-B2: what is fixed outside
  const enginePenalty=Math.pow(0.975,totalEng-1);
  const testBonus=TEST_LEVELS[state.testLevel].rel;
  buildCost*=tankMaterial().costMult; // BC2: tank material cost factor
  buildCost*=diff().buildCostMult; // difficulty: hardware-cost scaling
  buildCost*=eraCostMult(); // step 5b: hardware costs grow with the era
  buildCost*=(1-facilityBonus((m&&m.body)||missionBody(m&&m.id)).buildDiscount); // M17: home-field build discount from a base at the destination
  buildCost*=(1-shipyardDiscount(m)); // eval #6: an Orbital Shipyard outfits deep-space vehicles
  buildCost*=familyBuildMult(activeFamily()); // #3: a proven lineage gets cheaper to build (manufacturing knowledge)
  buildCost*=foundryCostMult(); // #7: engine-foundry economies of scale cut marginal build cost
  const cadence=cadenceSurcharge(); if(cadence>0) buildCost*=1+cadence; // #7 slice 5: rush surcharge if recent build volume exceeds sustainable cadence
  const investorPenalty=investorConfidenceBuildPenalty(); if(investorPenalty>0) buildCost*=1+investorPenalty; // Option C: recent-loss-streak surcharge — investors get skittish after a run of failures
  buildCost*=materialCostMult(); // #7 slice 6: raw-material market price (alloys + electronics, blended with non-material baseline)
  buildCost*=mfgBuildMult(); // #6b: Manufacturing/Reuse research lowers build cost
  buildCost*=doctrineMult('build'); // CE3(a): Heavy-Lift doctrine builds cheaper
  if(recoveryActive(m)){ // M5: reusability — recovery hardware every flight; reflown booster on routine missions
    if(recoveryRefly(m)) buildCost*=refurbCostMult(); // refurbish a recovered booster: 45% of new, rising with wear (each refly chips +8%)
    buildCost+=BACK_KITS[backBy()].price; // OV-E7b: legs and grid fins, or parachutes and a float
  }
  const processRel=Math.min(diff().relCap,Math.max(diff().relFloor,(curRel()+testBonus+geoRelBonus()+benchRelBonus(m,buildCost)+doctrineRelMod()+fleetHeritageRelBonus()+earlyLessonRel())*enginePenalty*boosterRelPenalty()*(crewed?(state.research.orbital_eva?0.95:0.92):1)*(1-solidInsertionTax(m))+productionRelMod(m)+((state.engineOut&&state.stages[0].count>=3)?0.025:0))); // Phase 3 engine-out: a stage-1 engine failure becomes survivable; #7: QA bonus − bay-overstretch penalty + bench-tested sub-assembly heritage; #16: booster failure-point penalty; BC2 parts + BC3 geometry reliability; CE3(a) doctrine early-reliability delta
  const hardware=hardwareMaturity(m); const reliability=Math.max(diff().relFloor*0.85, Math.min(diff().relCap, processRel*hardware.factor)); /* Phase 3: hardware maturity applies AFTER the company-process cap, so engine choice and engine experience matter all game */
  const launchCost=(((0.12+0.01*totalProp)*padLaunchMult()*groundLaunchMult()*doctrineMult('launch')) + assemblyFlights(m)*ASSEMBLY_LAUNCH_COST)*eraCostMult(); // step 5b: range costs grow with the era // #7: pads + #6b: Ground/Reuse research amortize launch ops; #6: dedicated assembly flights; CE3(a) doctrine launch-cost factor
  const vehicle={payload, dragLoss:perf.dragLoss||0, sm:perf.sm, stageDv:perf.stageDv, stageTwr:perf.stageTwr, stageGravLoss:perf.stageGravLoss, gravLoss:perf.gravLoss, totalDv:perf.totalDv, liftoff:perf.liftoff, twr:perf.twr,
          boostDv:perf.boostDv||0, boosters:perf.boosters||null,
          totalEng, totalProp, reliability, processRel, hardware, buildCost, launchCost, crewed,
          dryTotal:perf.sm.reduce((a,b)=>a+b.dry,0)};
  return m?orbitFigures(vehicle,m,payload,perf):vehicle;
}

// Freeze the physical launch stack into mission playback. The renderer must not infer flight
// performance from a mission label: it receives the exact engines, propellant, structural mass,
// payload and current research multipliers that were used to approve this vehicle at launch.
/* flown: how it was flown (OV-F2: cutoff, thrustK, ispK). Without it, the flight as commanded. */
function flightPhysicsSpec(m, vehicle, flown){
  const v=vehicle||computeVehicle(), thrustK=thrustMult()*(flown&&flown.thrustK||1), ispK=ispMult()*(flown&&flown.ispK||1), cutoff=flown?flown.cutoff||0:cutoffCommand(m,v);
  const stages=state.stages.map((st,i)=>{
    const e=ENGINES[st.eng]||ENGINES.a4, masses=(v.sm&&v.sm[i])||stageMasses(st,i), dia=stageDia(st);
    return {engine:e.id,prop:masses.prop,dry:masses.dry,wet:masses.wet,...(masses.drop?{drop:masses.drop}:null),...(masses.home?{home:masses.home}:null),count:st.count,diameterM:hangarTankSize(st.prop,'small',dia).D,thrustSL:e.thrustSL*st.count*thrustK,thrustVac:e.thrustVac*st.count*thrustK,ispSL:e.ispSL*ispK,ispVac:e.ispVac*ispK,solid:!!e.solid};
  });
  const bm=boosterMasses(), boosters=bm?{engine:bm.eng.id,count:bm.count,prop:bm.propTotal,dry:bm.dry,wet:bm.wet,diameterM:hangarBoosterSize(bm.propEach).D,thrustSL:bm.eng.thrustSL*bm.count*thrustK,thrustVac:bm.eng.thrustVac*bm.count*thrustK,ispSL:bm.eng.ispSL*ispK,ispVac:bm.eng.ispVac*ispK,solid:!!bm.eng.solid}:null;
  // Presentation descriptor only (read by the 3D flight to draw/jettison the right shroud); no physics uses it.
  // Crewed flights fly a capsule, so they carry no payload fairing.
  const fairing=(m&&m.crew>0)?null:((typeof curParts==='function'&&curParts().fairing)||'standard');
  /* OV-P2: what the flight model also needs: the nose, what is fixed outside, the cover's weight and the pad's push */
  const goal=subGoal(m), orbit=m?{nose:m.crew>0?'crew':fairing==='none'&&designHasNose(m)?'standard':fairing,side:(outStages()||[]).map(t=>Math.round(t.drag*1e4)/1e4),fairingMass:m.crew>0?(towerFitted()?CAPSULE.les:0):goal?0:(fairingPart().mass||0)+coverIn(m,v.payload),lid:m.crew>0?(towerFitted()?'tower':''):fairing==='none'?'':'cover',spin:padSpin(m)}:null;
  const spec=Object.assign({payload:v.payload,liftoff:v.liftoff,stages,boosters,fairing},cutoff?{cutoff}:null,orbit,goal?{goal}:null); if(m&&!(m.crew>0)){ const k=coverDrag(m); if(k!==1) spec.noseK=k; } // OV-W5b
  if(goal&&flown&&(flown.thrustK||flown.ispK)) spec.kick=subPath(flightPhysicsSpec(m,v,{}),goal).kick; // a weak engine does not know it is weak: it flies the turn that was planned
  const body=m&&!orbitSketch&&!steerBlind?steerBody(m,spec):null; if(body){ spec.body=body; if(spec.kick) spec.kick=bodyKick(flightPhysicsSpec(m,v,{}),goal); }
  if(flown&&flown.day&&body) spec.day=flown.day; { const c=coverDrawn(m); if(c) spec.cover=c; } return spec;
}
// #37 Max-Q structural check: the real peak dynamic pressure (kPa) THIS vehicle experiences flying
// THIS mission's ascent, from the same integrated trajectory the 3D flight uses (drag/thrust/gravity-
// turn, per-vehicle diameter and mass) — not the old cosmetic `35 + reqDv*0.003` display approximation.
// Reused for the structural-load fragility term below and surfaced on the bench so the fairing/tank
// choice reads against a real number. Returns 0 if the trajectory can't be built (degenerate vehicle).
function vehicleMaxQ(m, vehicle){
  try{
    const phys=flightPhysicsSpec(m, vehicle||computeVehicle()), flown=phys.cutoff?null:bodySolve(phys,missionReachesOrbit(m)?null:phys.goal); if(flown&&flown.maxQ>0) return flown.maxQ; if(missionReachesOrbit(m)) return orbitSolve(phys).maxQ; if(!phys.cutoff) return subPath(phys,phys.goal).maxQ;
    const plan=(typeof cape3dTrajectoryPlan==='function') ? cape3dTrajectoryPlan(phys, {isOrbital:missionReachesOrbit(m), reqDv:(m&&m.reqDv)||0}) : null;
    return plan && isFinite(plan.maxQKpa) ? plan.maxQKpa : 0;
  }catch(e){ return 0; }
}
// #37: the shared structural-load read used by BOTH the outcome model (structures fragility weight)
// and the bench readout, so they can never disagree. Combines the real peak Max-Q of
// the powered climb with the fairing's tolerance: a no-fairing vehicle is more sensitive to a high-Q
// ascent, an extended fairing less so. OV-F1: orbital rockets climb at about 25-45 kPa, a full V-2
// near 80 and the 2 t starter (a big engine on a small tank) at 400, so stress goes by doublings of
// MAXQ_REF. Crewed flights carry a capsule (no fairing choice), so they use neutral sensitivity.
// weightMult ∈ [0.6, 2.4] scales the structures failure SHARE only.
const MAXQ_REF=60, MAXQ_STEP=0.25;
function structuralLoadAssessment(m, v, crewed){
  const maxQ=vehicleMaxQ(m, v), qRatio=maxQ>0?maxQ/MAXQ_REF:1;
  const fairing=(curParts&&curParts().fairing)||'standard';
  const sens = crewed ? 1.0 : ({none:1.6, standard:1.0, heavy:0.65})[fairing] || 1.0;
  const load=MAXQ_STEP*Math.log2(qRatio), qStress=load>0?load*sens:load/sens, weightMult=clampA(1+qStress, 0.6, 2.4);
  const band = qStress>=0.7?'Severe' : qStress>=0.3?'High' : qStress>=-0.15?'Nominal' : 'Low';
  return {maxQ, qRatio, sens, qStress, weightMult, band, fairing};
}
// One immutable, player-facing flight card.  It is built from the same mission/vehicle/outcome
// snapshots that resolve the launch, so overlay telemetry and the debrief never invent a number.
// Launch-day suborbital flights: the debrief distance is the landing downrange of the SAME integrated
// trajectory the overlay's DRANGE telemetry samples (cape3dTrajectoryPlan), so the card and the HUD
// agree. 2026-11-14: was a Δv×0.006 heuristic (First Flight debriefed 6 km after flying 86 km).
// cape3dTrajectoryPlan lives in render.js (later in the bundle); called at runtime only, guarded.
function launchDayDownrangeKm(m, v){
  const fallback=Math.max(5,Math.round((m.reqDv||0)*0.006));
  try{
    if(typeof cape3dTrajectoryPlan!=='function') return fallback;
    const plan=cape3dTrajectoryPlan(flightPhysicsSpec(m,v),{isOrbital:false,reqDv:m.reqDv||0});
    if(!plan||!plan.points||!plan.points.length) return fallback;
    const x=plan.points.reduce((mx,pt)=>Math.max(mx,Number(pt.xKm)||0),0);
    return x>0?Math.max(1,Math.round(x)):fallback;
  }catch(e){ return fallback; }
}
function flightReport(m, vehicle, sim, outcome, dockingCapability){
  const v=vehicle||computeVehicle(), legs=(sim&&sim.legs)||[];
  const requiredDv=legs.length?legs.reduce((n,l)=>n+(Number(l.dv)||0),0):(m.reqDv||0);
  const payload=v.payload||0, days=Math.round(m.days||0), delivered=m.tanker?tankerDelivery():payload;
  const target=missionDestination(m).name;
  const kind=(outcome&&outcome.kind)||'planned';
  const docking=dockingCapability&&dockingCapability.missionId===m.id?dockingCapability:dockingMissionCapability(m);
  const report={mission:m.name,target,payload,delivered,days,requiredDv,liftoff:v.liftoff||0,totalDv:v.totalDv||0,twr:v.twr||0,
    stages:(v.sm||[]).length,crew:m.crew||0,outcome:kind,failure:(outcome&&outcome.story)||'',subsystem:(outcome&&outcome.subsystem)||'',
    distanceKm: days>0 ? Math.round(days*86400*29.78) : (m.reqDv>=9000?40000:launchDayDownrangeKm(m,v)) };
  if(outcome&&outcome.flown&&days===0){ report.planKm=Math.max(1,Math.round(outcome.flown.planKm)); report.distanceKm=Math.max(1,Math.round(outcome.flown.km)); report.flown=outcome.flown; }
  else if(outcome&&outcome.hand&&days===0&&(m.reqDv||0)<9000) report.distanceKm=Math.max(1,Math.round(outcome.hand.km));
  if(endedInClimb(outcome)) report.lost=outcome.lost||ascentLossPoint(m,v,flownBy(outcome),outcome.fault&&outcome.fault.t);
  if(outcome&&outcome.torn) report.torn=tornText(outcome.torn);
  if(docking.operations.length) report.docking={phase:FLIGHT_PHASE_LABEL.docking,count:docking.operations.length,guidance:docking.guidance,
    operations:docking.presentation.map(plainRecord)};
  return report;
}

// M-Complexity: base build time is 2 months for a single-stage vehicle with
// no extra modules. Each additional stage beyond the first, and each extra
// module a mission profile requires (transfer stage, lander — descent+ascent
// counts as one module, crew systems), adds a month of integration/assembly
// time. This is on top of the fixed 1-month launch campaign and any test
// campaign months from TEST_LEVELS.
const BASE_BUILD_MONTHS=2;
// M5: reusability & rapid cadence — first-stage recovery economics
const RECOVERY_REFLY_MULT=0.45;// a reflown (routine-mission) booster costs 45% of building new (1st refly)
// #7 slice 4 — refurbishment wear: each refly costs more and chips reliability; bounded so old boosters
// stay flyable but eventually want retirement. Foundry/QA still apply (foundryCostMult discounts
// buildCost unconditionally; the QA→#16 bridge tightens per-subsystem weights every flight).
const REFLY_WEAR_MAX=5;        // counter saturates at 5 reflights
const REFLY_WEAR_COST_PER=0.08;// cost mult rises +0.08/refly (0.45 → 0.85 at full wear)
const REFLY_WEAR_COST_CAP=0.85;
const REFLY_WEAR_REL_PER=0.008;// reliability hit per refly (0 → −4% at full wear)
const REFLY_WEAR_REL_CAP=0.04;
function recoveryAvailable(){ return backCan('legs')||backCan('chute'); }
function recoveryActive(m){ return backFitted(); } // recovery fitted to this design
/* OV-C4.4: the lower price needs a real recovered rocket. An order holds its own; the bench shows the one the next order would get. */
function recoveryRefly(m){ const f=orderFit(); return f?!!f.reflown:recoveryActive(m)&&!!refitCandidate(m); }
// #7 slice 4: wear is the rocket's own: none on its first refit, one more for each flight after that
function hullWear(h){ return h?Math.min(REFLY_WEAR_MAX,Math.max(0,(h.flights||0)-1-(h.spared||0))):0; } // OV-B2b: parts for the return spare it some
function refurbWear(){ const f=orderFit(); return f?f.wear||0:hullWear(refitCandidate(curMission())); }
function refurbCostMult(){ return Math.min(REFLY_WEAR_COST_CAP, RECOVERY_REFLY_MULT + (backBy()==='chute'?.15:0) /* rinsed of salt, and dried */ + REFLY_WEAR_COST_PER*refurbWear()); }
function refurbRelPenalty(){ return Math.min(REFLY_WEAR_REL_CAP, REFLY_WEAR_REL_PER*refurbWear()); }
function buildMonths(m){
  const extra=vehicleUnits(m)-1; // stages beyond the first + profile modules + assembly flights
  let mo=BASE_BUILD_MONTHS+extra+bayBuildDelta(m)-(stationServiceTier()>=4?assemblyFlights(m):0); /* eval #6: the shipyard mates them in orbit */ // #7: assembly-bay capacity speeds or stretches the build
  if(recoveryRefly(m)) mo-=1; // M5: reflying a recovered booster shortens turnaround (floored below)
  mo-=Math.round(buildTimeCut()); // #6c: Manufacturing/Ground research shortens build/turnaround time
  mo=Math.round(mo*crisisBuildMult()); // B4: an Orbital Traffic Regulation crisis stretches every build (pure fn, so this shows live in the UI's build-time readouts too, and does NOT retroactively extend already-queued builds)
  // Time Granularity 4c: was Math.max(1, mo) -- a hard 1-month floor that made a heavily
  // researched, bay-accelerated, booster-reflown build take a full month anyway. The build
  // pipeline was ALREADY day-scale internally (orders decrement o.monthsLeft by perDay(1)
  // daily, and fmtTimeLeft renders sub-month durations as "N d"), so the floor was the only
  // thing forcing a whole month. Now floored in days, reusing the same
  // ENGINE_BUILD_FLOOR_DAYS constant the launch-quote pipeline already applies to
  // stock-adjusted builds -- one authority for "a vehicle still needs this much assembly".
  return Math.max(ENGINE_BUILD_FLOOR_DAYS/DAYS_PER_MONTH, mo);
}

/* ---------- M16: subsystem-based reliability & story failures ----------
   The single success/fail roll becomes a set of subsystem rolls. Each subsystem's
   reliability is distributed so the PRODUCT equals the same overall mission
   reliability the game already computes (balance preserved) — but WHICH subsystem
   fails, weighted by how fragile your design makes it, determines the outcome:
   guidance faults degrade the orbit (partial), engine/structure/staging faults
   lose the vehicle (abort if a launch-escape system is fitted), and deep-space
   propulsion or life-support faults strand a crew on the way home. */
const PARTIAL_PAYOUT_MULT = 0.45;
const SUBSYS_LABEL = {propulsion:'Propulsion', boosters:'Boosters', structures:'Structures', separation:'Staging', avionics:'Guidance', deep_propulsion:'Deep-space propulsion', docking:'Rendezvous & docking', life_support:'Life support', capsule:'Capsule'}; // capsule: OV-P4b, only ever the way home
// Which engineering specialties reduce each vehicle subsystem's fragility. New disciplines fold
// into an existing subsystem: materials strengthens structures, software strengthens avionics.
// A subsystem with only its original specialty behaves exactly as before (byte-identical when the
// new disciplines aren't hired).
const SUBSYS_SPECIALISTS = {propulsion:['propulsion'], structures:['structures','materials'], avionics:['avionics','software']};
// best (morale-scaled) skill among hired engineers who cover a given subsystem, 0..~1
function bestSpecialistSkill(spec){
  const specs=SUBSYS_SPECIALISTS[spec]||[spec];
  let best=0;
  for(const s of (state.staff||[])){ const p=personById(s.id); if(p && specs.includes(p.specialty)){ const tr=traitOf(s.id); best=Math.max(best, effSkill(s.id)*(0.5+0.5*((s.morale||50)/100))*(tr.rel||1)); } }
  return best;
}
function specialistFactor(spec){ return 1 - 0.45*bestSpecialistSkill(spec); } // a strong specialist cuts that subsystem's fragility
// overall mission reliability actually used at launch (vehicle rel + deep-leg penalty + astronaut bonus)
/* ---------- Radiation: dose = environment × duration, impacting equipment
   (avionics) and personnel (life-support + astronaut career dose), bought down by
   shielding/countermeasures/rad-hard avionics. Negligible in LEO/short flights;
   severe on long deep-space missions — so existing early/mid balance is preserved. */
const RAD_ENV = {earth:1, moon:2, venus:3, mars:3, phobos:3, belt:4, jupiter:9};
const RAD_K=6;             // saturation constant (env·years) → severity in [0,1)
const RAD_EQUIP_MAX=2.2;   // max extra avionics fragility from radiation
const RAD_CREW_MAX=2.8;    // max extra life-support fragility from radiation
const RAD_REL_MAX=0.12;    // max overall-reliability penalty from radiation
const DOSE_EXPO_DIVISOR=37, DOSE_PER_MISSION_CAP=60, RAD_CAREER_LIMIT=100, RAD_CAREER_WARN=75;
const RAD_REACTOR_CREW=1.2, REACTOR_DOSE_K=0.04; // onboard reactor/RTG radiation on the crew
function reactorCrewLoad(m){ return RAD_REACTOR_CREW*powerRad(m)*Math.min(1.5,(Math.max(0,(m&&m.days)||0))/365); } // proximity dose, duration-weighted
function radEnvironment(m){
  const d=missionDestination(m), explicit=d.environment&&d.environment.radiation;
  if(explicit!=null) return explicit;
  // An unmapped mission is labeled as the Earth-orbit planning fallback, but
  // profile-shaped missions historically use the generic deep-space radiation
  // environment. Do not let the UI fallback silently rebalance that branch.
  if(d.kind==='orbit') return m&&m.profile?3:1;
  return (d.bodyId&&RAD_ENV[d.bodyId]) || (m&&m.profile?3:1);
}
function radLoad(m){ return radEnvironment(m)*(Math.max(0,(m&&m.days)||0)/365); } // env·years
function radSeverity(m){ const L=radLoad(m); return L/(L+RAD_K); }                  // 0..1, saturating
function radShieldEquip(){ return (state.research.rad_shielding?0.5:1)*(state.research.redundant_avionics?0.8:1); } // ↓ = better shielded
function radShieldCrew(){ return (state.research.rad_shielding?0.5:1)*(state.research.radiation_countermeasures?0.6:1)*(state.research.closed_ecology?0.85:1); }
function radEquipMult(m){ return 1 + RAD_EQUIP_MAX*radSeverity(m)*radShieldEquip(); } // avionics fragility ×
function radCrewMult(m){ return 1 + (RAD_CREW_MAX*radSeverity(m) + reactorCrewLoad(m))*radShieldCrew(); } // ambient + onboard-reactor radiation on the crew (shielding mitigates both)
function radRelPenalty(m,crewed){ const f = crewed ? (radShieldEquip()+radShieldCrew())/2 : radShieldEquip(); return 1 - RAD_REL_MAX*radSeverity(m)*f; }
/* ---------- Power (Phase 1): solar-electric propulsion needs sunlight. Solar flux
   falls ~1/r² from the Sun, so ion/Hall drives power up fine inner-system but can't
   run their thrusters in the outer system — which forces a nuclear-electric (NEP)
   reactor drive there. Ties the electric and nuclear tracks together. */
const SOLAR_FLUX = {earth:1, moon:1, venus:1.9, mars:0.43, phobos:0.43, belt:0.11, jupiter:0.037};
const SOLAR_MIN_FLUX = 0.2; // below this a solar array can't deploy enough to be practical
function destSolarFlux(m){ const d=missionDestination(m), explicit=d.environment&&d.environment.solarFlux; return explicit!=null?explicit:((d.bodyId!=null&&SOLAR_FLUX[d.bodyId]!=null)?SOLAR_FLUX[d.bodyId]:1); }
function usesTransfer(m){ return !!(m && m.profile && m.modules && m.modules.includes('transfer')); }
function transferEng(){ return ENGINES[state.transfer.eng]||ENGINES.a4; }
// Phase 2 power budget: a chosen source (solar/RTG/reactor) must supply the vehicle's
// demand (baseline comms + ECLSS + electric-propulsion draw). Source mass adds to payload
// (rocket equation). Solar dies with distance; a nuclear-electric (NEP) drive self-powers.
const POWER_SOURCES = {
  solar:   {id:'solar',   name:'Solar Arrays',     kwPerTonne:12,  distScaled:true,  research:null,             rad:0,    blurb:'Light and cheap, but output falls with distance from the Sun.'},
  rtg:     {id:'rtg',     name:'RTGs',             kwPerTonne:0.6, distScaled:false, research:null,             rad:0.15, blurb:'A steady trickle of power anywhere — but very heavy per kilowatt.'},
  reactor: {id:'reactor', name:'Fission Reactor',  kwPerTonne:6,   distScaled:false, research:'nuclear_electric',rad:0.4,  blurb:'High output anywhere — the only practical source for power-hungry electric propulsion in the deep outer system.'},
};
function powerSourceDef(id){ return POWER_SOURCES[id]||POWER_SOURCES.solar; }
// Megawatt Electric Propulsion: +10% Isp on every electric drive. Applied by reconciliation
// against captured base values (safe across newGame / loadGame — never double-applies).
const _ELECTRIC_ENGS=['hall_thruster','ion_xenon','nep_snap'];
const _ELECTRIC_BASE_ISP={}; _ELECTRIC_ENGS.forEach(id=>{ if(ENGINES[id]) _ELECTRIC_BASE_ISP[id]=ENGINES[id].ispVac; });
function reconcileEngineMods(){
  const mult=(state&&state.research&&state.research.megawatt_electric)?1.10:1;
  _ELECTRIC_ENGS.forEach(id=>{ if(ENGINES[id]) ENGINES[id].ispVac=Math.round(_ELECTRIC_BASE_ISP[id]*mult); });
}
function selfPoweredCraft(m){ return usesTransfer(m) && !!transferEng().selfPowered; } // NEP carries its own reactor
// radiation from the onboard power source — a self-powered NEP counts as a full reactor
function powerRad(m){ if(!(m&&m.profile)) return 0; return selfPoweredCraft(m) ? POWER_SOURCES.reactor.rad : powerSourceDef(state.powerSource).rad; }
function eclssPowerPerCrew(){ const r=(ECLSS[state.eclss]||ECLSS.open).recovery; return 0.2 + r*1.4; } // closed-loop is power-hungry
function powerDemand(m){
  if(!(m&&m.profile)) return 0;
  let kw = 1.5 + (radEnvironment(m)>=4?1.5:0);          // avionics/comms baseline (more deep-space)
  if(m.crew>0) kw += m.crew*eclssPowerPerCrew();         // life support
  if(usesTransfer(m) && transferEng().powerDraw) kw += transferEng().powerDraw; // electric thruster draw
  return kw;
}
function powerSpecific(m){ const s=powerSourceDef(state.powerSource); return s.kwPerTonne*(s.distScaled?destSolarFlux(m):1); } // kW per tonne at this destination
const craftPowered=m=>!!craftOf(m)&&!(usesTransfer(m)&&transferEng().powerDraw); // OV-B3: a probe of your own brings its own power
function powerSystemMass(m){ if(!(m&&m.profile)||selfPoweredCraft(m)||craftPowered(m)) return 0; const sp=powerSpecific(m); return sp>0? powerDemand(m)/sp : 0; }
function powerViable(m){
  if(!(m&&m.profile) || selfPoweredCraft(m) || craftPowered(m)) return {ok:true};
  const s=powerSourceDef(state.powerSource);
  if(s.research && !state.research[s.research]) return {ok:false, why:`${s.name} needs the ${s.research} research before it can be fitted.`};
  if(s.distScaled && destSolarFlux(m) < SOLAR_MIN_FLUX){ const bn=missionDestination(m).name;
    return {ok:false, why:`Solar Arrays can't power the spacecraft this far from the Sun (~${Math.round(destSolarFlux(m)*100)}% sunlight at ${bn}). Fit RTGs or a Fission Reactor.`}; }
  return {ok:true};
}
/* OV-C4.3: the fix belongs to the engine that was tested, and is spent by the next launch that carries it, whatever happens to it. */
function staticFixFor(m){ const b=state.staticFixBonus||0; return b&&(!state.staticFixEng||vehicleEngineIds(m).includes(state.staticFixEng))?b:0; }
/* OV-C5.4: the team ceiling is what a rocket of standard parts can reach. Safer or riskier parts move it by their share of the danger, or an
   unstaffed company would pay for better guidance and get nothing. */
function teamRelLimit(m,v,sim,crewed,dockingCapability){
  const c=teamRelCeiling(); if(c>=1||!partsHazardActive()&&!state.outside) return c;
  let w=0,k=0; for(const f of subsystemFragilities(m,v,sim,crewed,dockingCapability)){ w+=f.weight/outHaz(f.key,m); k+=f.weight*partsHazardMult(f.key,m); } // f.weight already carries what is fixed outside
  return w>0?Math.min(TEAM_REL_CEIL_FULL,Math.pow(c,k/w)):c;
}
let _climbOnly=0; // above zero while a flight is settled as far as orbit; the way home is judged after it (capsuleReturns)
function effectiveReliability(m,v,sim,crewed,dockingCapability,noTeamLimit){
  if(!_climbOnly&&capsuleDoom(m)) return .01; // OV-P4b: it would fly, and the crew would not come home
  if(outDoom(m)) return .01; // OV-B2: a fault the hangar has already named. It will not get there
  let rel=v.reliability;
  if(sim) rel=Math.max(0.30, rel*Math.pow(0.985, sim.inSpaceLegs));
  rel*=radRelPenalty(m,crewed); // radiation degrades reliability on long deep missions (bought down by shielding)
  rel*=(1-crisisRelPenalty(m)); // P11/I3: whichever crisis is active taxes reliability (0 unless it's active AND this mission matches its effect — LEO-class or deep-space)
  if(crewed){ const ab=astroBonus(); rel=Math.min(0.99, rel+ab.rel); }
  rel=Math.min(0.995, rel + facilityBonus((m&&m.body)||missionBody(m&&m.id)).relBump); // M17: home-field operational bonus
  rel=Math.min(0.995, rel + familyRelBonus(activeFamily(m))); // #3: reliability heritage of a proven lineage
  rel=Math.min(0.995, rel + synergyRelBonus()); // P8: cross-track research synergies (0 unless both/all requires are researched)
  { const fix=staticFixFor(m); if(fix) rel=Math.min(0.995, rel + fix); } // Phase 2: fault found & fixed on the test stand
  if(recoveryRefly(m)) rel=Math.max(diff().relFloor, rel - refurbRelPenalty()); // #7 slice 4: refurbishment wear — each refly chips a little reliability (bounded; mitigated by retiring the airframe)
  const dockingRel=dockingReliabilityAdjustment(m,dockingCapability);
  rel*=dockingRel.factor; // D1: the established orbital-assembly penalty now comes from exact reserved operations
  if(dockingRel.additive) rel=clampA(rel+dockingRel.additive,0.1,0.995); // EOR's established −2% is owned by the docking phase
  if(m && m._arch && m._arch.relMod && m._arch.id!=='eor') rel=clampA(rel + m._arch.relMod, 0.1, 0.995); // other M12 architecture modifiers remain unchanged
  { const hr=subsysHazardRatio(m,v,sim,crewed,dockingCapability); if(hr!==1) rel=Math.pow(rel,hr); } /* Phase 2: subsystem hazard (flaw / redesign / test credit) */
  if(!noTeamLimit) rel=Math.min(rel, teamRelLimit(m,v,sim,crewed,dockingCapability)); /* spine step 8: an unstaffed engineering team caps what any flight can achieve */
  return rel;
}
// does this mission actually reach orbital velocity (or fly a deep-space profile)? Suborbital/ballistic
// missions (First Flight, Sounding Rocket, Reach Space, High-Altitude Science, Reentry Test, First
// Astronaut) never circularize, so orbit/deep-space framing (wrong-orbit drift, a deep-space strand,
// a long coast home) shouldn't be able to fire on them.
function missionReachesOrbit(m){ return !!(m&&m.profile) || ((m&&m.reqDv)||0)>=9000; }
// relative fragility weights per subsystem (higher = likelier culprit), reflecting the design
function subsystemFragilities(m,v,sim,crewed,dockingCapability){
  const stages=state.stages, totalEng=stages.reduce((a,s)=>a+s.count,0);
  let er=0,ec=0; stages.forEach(s=>{ const e=ENGINES[s.eng]||ENGINES.a4; er+=e.rel*s.count; ec+=s.count; });
  const avgEngRel=ec?er/ec:0.95;
  const list=[];
  let wp=(1.0+0.22*(totalEng-1))*(1+(0.96-avgEngRel)*7);
  if(state.research.test_program) wp*=0.7;
  wp*=specialistFactor('propulsion');
  list.push({key:'propulsion', label:SUBSYS_LABEL.propulsion, phase:'ascent', severity:'loss', weight:Math.max(0.05,wp)});
  if(boostersFitted()){ // #16: strap-on boosters are a distinct ascent failure point (ignition + separation)
    const eb=ENGINES[state.boosters.eng]||ENGINES.a4;
    const wb=0.14*state.boosters.count*(1+(0.95-eb.rel)*6)*specialistFactor('propulsion');
    list.push({key:'boosters', label:SUBSYS_LABEL.boosters, phase:'ascent', severity:'loss', weight:Math.max(0.05,wb)});
  }
  let ws=0.5;
  if(state.research.balloon_tanks) ws*=0.6; else if(state.research.alloy_tanks) ws*=0.78;
  ws*=specialistFactor('structures');
  // #37 Max-Q structural check vs. fairing choice: modulate the structures failure SHARE by how hard
  // this specific ascent actually loads the airframe (real peak dynamic pressure) against how well the
  // payload/structure choice tolerates it. Shifts ATTRIBUTION only — subsystemReport renormalizes so
  // ∏rel_i = R, so aggregate difficulty is unchanged; this just makes the fairing choice read against
  // a real number. (The fairing's own effect on R is its structures hazard — partsHazardMult.)
  ws *= structuralLoadAssessment(m, v, crewed).weightMult;
  list.push({key:'structures', label:SUBSYS_LABEL.structures, phase:'ascent', severity:'loss', weight:Math.max(0.04,ws)});
  const sepEvents=Math.max(0,stages.length-1)+((m.profile&&m.modules.includes('lander'))?2:0)+((m.profile||m.reqDv>=9000)?1:0);
  if(sepEvents>0) list.push({key:'separation', label:SUBSYS_LABEL.separation, phase:'ascent', severity:'loss', weight:0.18*sepEvents});
  let wa=0.6;
  if(state.research.deep_space) wa*=0.7;
  wa*=specialistFactor('avionics');
  wa*=radEquipMult(m); // radiation upsets the electronics on long deep flights (mitigated by shielding / rad-hard avionics)
  list.push({key:'avionics', label:SUBSYS_LABEL.avionics, phase:'ascent', severity:'partial', weight:Math.max(0.05,wa)});
  if(m.profile && sim){
    const te=ENGINES[state.transfer.eng]||ENGINES.a4;
    const wd=0.4*(sim.inSpaceLegs||1)*(1+(0.96-te.rel)*6);
    list.push({key:'deep_propulsion', label:SUBSYS_LABEL.deep_propulsion, phase:'deep', severity:'deep', weight:Math.max(0.05,wd)});
  }
  const docking=dockingCapability&&dockingCapability.missionId===m.id?dockingCapability:dockingMissionCapability(m);
  if(docking.operations.length) list.push({key:'docking',label:SUBSYS_LABEL.docking,phase:'docking',severity:'partial',weight:Math.max(0.12,0.22*docking.operations.length)});
  if(crewed){
    const orbital=missionReachesOrbit(m); // suborbital hops (e.g. First Astronaut) don't get a deep-space "strand" — there's nowhere to be stranded on a 15-minute ballistic arc
    const rec=(ECLSS[state.eclss]||ECLSS.open).recovery;
    const stress=Math.min(3,(m.days||1)/45)*(1-rec*0.6);
    const lsWeight = orbital ? 0.45*Math.max(0.3,stress)*radCrewMult(m) : 0.45*stress*radCrewMult(m); // no floor on a suborbital hop — risk should track its (near-zero) duration
    list.push({key:'life_support', label:SUBSYS_LABEL.life_support, phase: orbital?'deep':'ascent', severity: orbital?'deep':'loss', weight:lsWeight}); // radiation is a crew-health stressor (mitigated by countermeasures/shielding)
  }
  const qm=qaFragMult(); // #7→#16: a QA-heavy line catches manufacturing defects, so mfg-subsystem failures lose share of the residual risk (avionics/life-support/deep-prop unchanged — QA can't fix software or radiation)
  if(qm<1) for(const e of list) if(QA_MFG_SUBSYS.has(e.key)) e.weight*=qm;
  if(hazardModsActive()) for(const e of list) e.weight*=subsysHazardMult(e.key,_hazardTruth,m); /* Phase 2: flaws, redesigns, test credits */
  return list;
}
// distribute the mission failure probability across subsystems so the product of
// their reliabilities equals the overall R (rel_i = R^(weight_i / sum_weights))
function subsystemReport(m,v,sim,crewed,relMult=1,dockingCapability){
  let R; _climbOnly++; try{ R=effectiveReliability(m,v,sim,crewed,dockingCapability)*(relMult||1); } finally{ _climbOnly--; } // #20: weather/ops penalties scale R for one flight
  const frs=subsystemFragilities(m,v,sim,crewed,dockingCapability);
  const W=frs.reduce((a,f)=>a+f.weight,0)||1, doom=outDoom(m), doomed=doom&&(frs.find(f=>f.key===doom.sub)||frs[0]).key;
  if(doom) return {R, subsystems:frs.map(f=>Object.assign({},f,f.key===doomed?{rel:0,p:1}:{rel:1,p:0}))};
  return {R, subsystems:frs.map(f=>{ const rel=Math.pow(R, f.weight/W); return Object.assign({}, f, {rel, p:1-rel}); })};
}
const SUBSYS_PRIORITY=['propulsion','boosters','structures','separation','avionics','deep_propulsion','docking','life_support'];
// CE5(a): the flight resolves as an ordered sequence of PHASES, each owning a set of subsystems.
// Per-phase reliability = the product of its subsystems' reliabilities, so the product across all
// phases equals the overall R (∏ phaseRel = R) — provably balance-neutral. This is the seam CE5(b)
// hooks a live abort / press-on call into; here the outcome selection is unchanged from the
// single-roll model (same rolls, same governing-priority pick).
const FLIGHT_PHASE_ORDER=['pad','ascent','staging','coast','deep','docking','return'];
// Tier 1.2: a surviving subsystem whose draw landed within this of its reliability threshold is
// reported as a near miss on an otherwise clean success. Single tunable knob for how often that
// feedback surfaces. MEASURED at 0.05 (5000 seeded flights, Engineer start): ~11% of successful
// flights carry one early on — 3 subsystems at 81-91% reliability. The rate RISES through the
// campaign as staging/boosters/deep-propulsion/life-support add subsystems (each an independent
// chance to land in the band) even as individual reliabilities improve; expect roughly 25-30% by
// late game with 7 subsystems. Raise it for more frequent feedback, lower it to reserve the moment
// for genuine squeakers. Purely presentational: it gates a message, never a roll.
const NEAR_MISS_MARGIN=0.05;
const FLIGHT_PHASE_LABEL={pad:'Pad & ignition', ascent:'Ascent', staging:'Staging', coast:'Orbit / coast', deep:'Deep space', docking:'Rendezvous & docking', return:'Reentry / return'};
const SUBSYS_PHASE={propulsion:'ascent', boosters:'ascent', structures:'ascent', avionics:'ascent', separation:'staging', deep_propulsion:'deep', docking:'docking', life_support:'deep'};
function livePhaseOf(key){ return SUBSYS_PHASE[key]||'ascent'; }
// group a subsystemReport into ordered phases, each carrying its product reliability (∏ phaseRel = R)
function flightPhaseBreakdown(rep){
  const byPhase={};
  for(const s of rep.subsystems){ const ph=livePhaseOf(s.key); (byPhase[ph]=byPhase[ph]||[]).push(s); }
  const phases=[];
  for(const ph of FLIGHT_PHASE_ORDER){ const subs=byPhase[ph]; if(!subs||!subs.length) continue;
    const rel=subs.reduce((a,s)=>a*s.rel,1);
    phases.push({phase:ph, label:FLIGHT_PHASE_LABEL[ph], rel, p:1-rel, subsystems:subs}); }
  return phases;
}
// E1.5: render a flightPhaseBreakdown as plain-text lines (one per phase) — e.g.
//   "Ascent 91% — Propulsion 94%, Structures 97%, Separation 99%"
// Plain text only (no HTML): this feeds native title= tooltips and the log's detail field, neither
// of which renders markup. If govKey (the governing/failed subsystem) is supplied and present in a
// phase, that phase and that subsystem are marked unambiguously so a failure reads as a causal chain:
//   "✕ Ascent 91% — Propulsion 94% ✕FAILED, Structures 97%, Separation 99%"
function phaseBreakdownLines(phases, govKey){
  if(!phases || !phases.length) return [];
  return phases.map(ph=>{
    const failedHere = !!govKey && ph.subsystems.some(s=>s.key===govKey);
    const subs = ph.subsystems.map(s=>{
      const pc=Math.round(s.rel*100);
      return s.key===govKey ? `${s.label} ${pc}% ✕FAILED` : `${s.label} ${pc}%`;
    }).join(', ');
    return `${failedHere?'✕ ':''}${ph.label} ${Math.round(ph.rel*100)}% — ${subs}`;
  });
}
// ── DEV/CHEAT hooks (2026-07-11) — single-shot force flags for the dev menu (Ctrl+Shift+D). ──
// All are plain module-level vars (NOT state.*), consumed & reset the moment they're read, so they
// never touch the save file. resolveFlight/liveCallFlag/deepCallFlag/rollWeather each check "their"
// flag at the top; the dev panel (shell.js) sets one and fires a single launch to exercise the flow.
let _devForceOutcome=null; // 'success' | 'partial' | 'loss' | 'strand' — forces the next resolveFlight
let _devForceLiveCall=false;   // forces the next liveCallFlag() to fire (marginal-subsystem live call)
let _devForceReserve=false;    // forces the next deepCallFlag() to fire (deep-space reserve call)
let _devForceWeather=false;    // forces the next rollWeather() to return an adverse (scrub) condition
// Synthesize an outcome of the requested kind, matching resolveFlight's real return shape/fields so
// the whole downstream chain (live/reserve/anomaly hooks, finalizeLaunch, rescue) reads it correctly.
// Reuses the REAL per-phase machinery (subsystemReport/flightPhaseBreakdown) for `phases` so nothing
// that iterates outcome.phases chokes. 'strand' is crewed-deep-failure-shaped, so a forced strand on
// a crewed flight reaches finalizeLaunch's _pendingRescue branch exactly like a natural one.
function devSynthOutcome(kind, m, v, sim, crewed, relPenalty, dockingCapability){
  const rep=subsystemReport(m,v,sim,crewed,1-(relPenalty||0),dockingCapability);
  const phases=flightPhaseBreakdown(rep);
  let out;
  if(kind==='success') out={kind:'success', rel:Math.max(rep.R,0.98), failPhase:null, subsystem:null};
  else if(kind==='partial') out={kind:'partial', subsystem:'avionics', failPhase:null, rel:rep.R,
      story:'(dev) forced partial — guidance drifted; the payload reached space but off the planned trajectory.'};
  else if(kind==='strand') out={kind:'strand', subsystem:'life_support', failPhase:'deep', rel:rep.R,
      story:'(dev) forced strand — a life-support failure on the long coast home left the crew stranded but alive.'};
  else out={kind:'loss', subsystem:'propulsion', failPhase:'ascent', rel:rep.R,
      story:'(dev) forced loss — an engine failed during powered ascent.'};
  out.phases=phases; out.govPhase=out.subsystem?livePhaseOf(out.subsystem):null;
  return out;
}
// Tier 1.2: the near-miss line appended to a successful flight's log entry. Names the subsystem and
// how close it came, in points of reliability — the honest, derivable signal. Deliberately does NOT
// claim which investment saved the flight: reliability aggregates research, engineer score, QA level,
// test campaigns, era and weather into a single R before subsystemReport() splits it per-subsystem by
// weight, so no seam attributes a surviving margin to a specific choice the player made.
function nearMissText(nm){
  if(!nm) return '';
  const pts=Math.max(0.1, nm.margin*100);
  const pretty = pts<1 ? pts.toFixed(1) : Math.round(pts).toString();
  return ` ⚠ Close call — ${nm.label} held at ${Math.round(nm.rel*100)}%, ${pretty} point${pretty==='1'?'':'s'} from failing.`;
}
/* OV-F1: where a rocket that fails in the climb is lost. The flight on screen, the debrief and the last-flight card all read this. */
function ascentLossPoint(m,v,flown,t){
  try{ const plan=cape3dTrajectoryPlan(flightPhysicsSpec(m,v,flown),{isOrbital:missionReachesOrbit(m),reqDv:(m&&m.reqDv)||0}), q=t!=null&&plan?cape3dTrajectorySample(plan,'ascent',t/plan.burnoutTime):cape3dAscentAt(plan,ASCENT_FAIL_FRAC);
    return q?{t:Math.round(q.t*10)/10,altitudeKm:q.altitudeKm,distanceKm:q.xKm,speedMps:Math.round(q.speedMps)}:null; }catch(e){ return null; }
}
const endedInClimb=o=>!!o&&o.failPhase==='ascent'&&/^(loss|abort|scrub)$/.test(o.kind); // a partial flew on
const lossPointText=p=>`T+${Math.round(p.t)} s, ${kmText(p.altitudeKm)} up, ${kmText(p.distanceKm)} downrange`;
const kmText=x=>x<1?`${Math.round(x*1000)} m`:x<100?`${x.toFixed(1)} km`:`${Math.round(x).toLocaleString()} km`;
function resolveFlight(m,v,sim,crewed,relPenalty=0,dockingCapability,sky){ /* Phase 2: the roll uses the hidden truth; everything else shows belief */
  let out; _hazardTruth=true; try{ out=resolveFlightCore(m,v,sim,crewed,relPenalty,dockingCapability); } finally{ _hazardTruth=false; }
  /* OV-F1: the odds the player was shown. The true ones would say whether a hidden flaw exists, which an inspection charges for */
  const known=subsystemReport(m,v,sim,crewed,1-(relPenalty||0),dockingCapability), shown={rel:capsuleDoom(m)?.01:known.R,phases:flightPhaseBreakdown(known)};
  out.shown=shown;
  if(out.nearMiss){ const s=known.subsystems.find(x=>x.key===out.nearMiss.key); if(s) out.nearMiss.rel=s.rel; }
  out=outTell(out,m); if(!out.certain) out=abortToOrbit(out,m);
  /* OV-F2: what broke and how the flight went. The seed comes from the campaign's own stream without advancing it, so the odds and every later draw are untouched */
  const rnd=sideDraws(((Number(state.randomState)||0)^((state.flights||0)*7919)^0x5bd1e995)>>>0);
  const day=sky&&!out.steer?skyDay(m,sky):null, flown=drawFlown(m,v,out,rnd,day); if(flown) out.flown=flown; out=dayTell(m,v,out,crewed,day);
  const fault=out.kind!=='success'&&out.subsystem?drawFault(m,v,out,rnd,flownBy(out)):null; if(fault) out.fault=fault;
  if(endedInClimb(out)){ const at=ascentLossPoint(m,v,flownBy(out),fault&&fault.t); if(at) out.lost=at; }
  return out;
}
/* Phase 3 — Digital Computer: a flight computer that can re-plan the ascent saves some upper-stage and staging
   losses on orbital missions as a partial (wrong orbit, payload alive). Separate roll; never touches a success. */
const ABORT_TO_ORBIT_CHANCE=0.4;
function abortToOrbit(out,m){
  if(!out||out.kind!=='loss'||!state.research.digital_computer) return out;
  if(!(out.subsystem==='separation'||(out.subsystem==='propulsion'&&out.failPhase!=='pad'))) return out;
  if(!(m&&(m.profile||(m.reqDv||0)>=9000))) return out;
  if(campaignRandom()>=ABORT_TO_ORBIT_CHANCE) return out;
  return Object.assign({},out,{kind:'partial', abortToOrbit:true, story:`${out.story?String(out.story).replace(/\.$/,''):'an ascent failure'} — the flight computer re-planned the ascent and salvaged a lower orbit.`});
}
function resolveFlightCore(m,v,sim,crewed,relPenalty=0,dockingCapability){  if(_devForceOutcome){ const k=_devForceOutcome; _devForceOutcome=null; return devSynthOutcome(k,m,v,sim,crewed,relPenalty,dockingCapability); } // dev menu: single-shot forced outcome
  const rep=subsystemReport(m,v,sim,crewed,1-(relPenalty||0),dockingCapability);
  const phases=flightPhaseBreakdown(rep); // CE5(a): per-phase decomposition (outcome unchanged)
  const failed={};
  // Tier 1.2: capture the narrowest surviving margin as we go. Same loop, same single campaign draw
  // per subsystem, same order — the roll sequence and therefore every outcome is byte-identical to
  // before. We simply stop discarding a number we already computed: for each subsystem that SURVIVED,
  // how close its draw came to its reliability threshold. The tightest of those is the one that
  // nearly ended the flight, and is the only honest "this is why it held" signal available (see the
  // scope note in ROADMAP.md 1.2 — reliability aggregates before it splits, so no per-investment
  // attribution is derivable).
  let nearMiss=null;
  for(const s of rep.subsystems){
    const roll=campaignRandom();
    if(roll>s.rel) failed[s.key]=s;
    else { const margin=s.rel-roll; if(!nearMiss || margin<nearMiss.margin) nearMiss={key:s.key, label:s.label, rel:s.rel, margin}; }
  }
  let gov=null; for(const k of SUBSYS_PRIORITY){ if(failed[k]){ gov=failed[k]; break; } }
  let out;
  if(!gov) out={kind:'success', rel:rep.R, failPhase:null, subsystem:null};
  else if(gov.severity==='partial'){
    out={kind:'partial', subsystem:gov.key, failPhase:gov.key==='docking'?'docking':null, rel:rep.R, story: gov.key==='docking'
      ? 'the rendezvous reached soft capture, but the docking interface could not complete a hard dock.'
      : missionReachesOrbit(m)
      ? 'guidance drifted during ascent — the payload reached space but in the wrong orbit.'
      : 'guidance drifted during ascent — the payload reached space but well off the planned trajectory.'};
  }
  else if(gov.phase==='deep')
    out={kind:crewed?'strand':'loss', subsystem:gov.key, failPhase:'deep', rel:rep.R,
      story: gov.key==='life_support' ? 'a life-support failure on the long coast home.'
           : (crewed ? 'the return burn failed and the crew could not get home.' : 'the deep-space stage failed mid-cruise.') };
  else {
    const solidBoost=boostersFitted() && ENGINES[state.boosters.eng] && ENGINES[state.boosters.eng].solid;
    const storyMap={propulsion:'an engine failed during powered ascent.', structures:'a structural failure under max-q.', separation:'a stage failed to separate cleanly.',
      boosters: solidBoost ? 'a solid strap-on booster burned through its casing — with no way to shut it down, the vehicle was lost.' : 'a strap-on booster failed during the boost phase and took the vehicle with it.',
      life_support:'a cabin environmental-control fault surfaced during the brief flight.'};
    if(crewed && state.research.launch_escape)
      out={kind:'abort', subsystem:gov.key, failPhase:'ascent', rel:rep.R, story:storyMap[gov.key]+' The escape system pulled the crew clear.'};
    else out={kind:'loss', subsystem:gov.key, failPhase:'ascent', rel:rep.R, story:storyMap[gov.key]};
  }
  out.phases=phases; out.govPhase=gov?livePhaseOf(gov.key):null; // CE5(a) seam for the live-call hook
  // Tier 1.2: attribution rides only on a CLEAN success. On any failure the outcome already carries a
  // subsystem + causal story, and a "what nearly went wrong" note alongside "what did go wrong" would
  // only muddy it. Near-miss-only, not every success — see NEAR_MISS_MARGIN for the measured rate.
  if(out.kind==='success' && nearMiss && nearMiss.margin<NEAR_MISS_MARGIN) out.nearMiss=nearMiss;
  return out;
}
// CE5(b): the near-miss live call. A loss-severity subsystem on an early phase (pad/ascent/
// staging) sitting in the amber band, on a flight that is still a real gamble, is the marginal
// flag the player can act on mid-launch. Eligibility is DETERMINISTIC (read off the per-phase
// breakdown, no RNG). Pressing on retains the rolled outcome in every playback mode.
const LIVE_CALL_SUB_HI=0.94;  // a loss-severity early subsystem at/under this reads as "amber"
// E1.2 slice A: routine reflights get a WIDER amber band, not the same one — a proven design
// isn't immune to a bad day, and this is the one lever that fixes decision frequency trending to
// zero as the player's engineering (and habit of reflying the same proven design) matures. Doesn't
// touch the underlying reliability roll at all, only how forgivingly it's read on a reflight.
const LIVE_CALL_SUB_HI_ROUTINE=0.97;
const LIVE_CALL_R_FLOOR=0.40; // ...but only fire when the flight overall is still a real gamble
const LIVE_CALL_PHASES={pad:1, ascent:1, staging:1}; // early phases where a controlled abort can still limit consequences
// dev menu: synthesize a live-call flag from an early-phase subsystem (or a last-resort fake), so
// "force live call" fires even when nothing is naturally amber. Matches the real {sub, phase} shape.
function devSynthLiveFlag(outcome){
  if(outcome && outcome.phases){
    for(const ph of outcome.phases){ if(!LIVE_CALL_PHASES[ph.phase]) continue;
      for(const s of ph.subsystems){ if(s.severity==='partial') continue; return {sub:s, phase:ph}; } }
    for(const ph of outcome.phases){ if(LIVE_CALL_PHASES[ph.phase] && ph.subsystems[0]) return {sub:ph.subsystems[0], phase:ph}; }
  }
  return {sub:{key:'propulsion', rel:0.9, label:'Propulsion', severity:'loss'}, phase:{phase:'ascent', label:'Ascent'}};
}
function liveCallFlag(outcome, routine){
  if(_devForceLiveCall){ _devForceLiveCall=false; return devSynthLiveFlag(outcome); } // dev menu: single-shot forced live call
  // the weakest loss-severity early-phase subsystem in the amber band, or null
  const seen=outcome&&(outcome.shown||outcome); if(!seen || !seen.phases || (seen.rel||0)<LIVE_CALL_R_FLOOR) return null;
  const subHi=routine?LIVE_CALL_SUB_HI_ROUTINE:LIVE_CALL_SUB_HI;
  let worst=null;
  for(const ph of seen.phases){
    if(!LIVE_CALL_PHASES[ph.phase]) continue;
    for(const s of ph.subsystems){
      if(s.severity==='partial') continue;          // a partial-severity flag can't lose the vehicle — nothing to abort for
      if(s.rel>subHi) continue;                      // green enough — no call
      if(!worst || s.rel<worst.sub.rel) worst={sub:s, phase:ph};
    }
  }
  return worst;
}
// CE5(c): the deep-leg reserve-margin call. Far from home a deep-phase subsystem (deep propulsion
// or life support) can drift; if the flight was built carrying spare margin on its in-space burns,
// the player can BURN that reserve to nurse it through — salvaging a degraded result instead of
// gambling on the full roll. Like (b) this is deterministic eligibility + a balance-neutral default:
// banking preserves the rolled outcome regardless of playback.
const RESERVE_MARGIN_MIN=0.08; // min spare dV fraction on the tightest deep leg to have a reserve worth spending
// the tightest spare-dV fraction across the in-space (deep) legs — the mission's reserve margin
function deepReserveMargin(sim){
  if(!sim || !sim.legs) return 0;
  let worst=Infinity;
  for(const lg of sim.legs){ if(lg.by==='lv' || !lg.dv) continue;
    const frac=(lg.cap-lg.dv)/lg.dv; if(frac<worst) worst=frac; }
  return worst===Infinity ? 0 : Math.max(0, worst);
}
// the weakest drifting deep-phase subsystem on a flight that carries reserve margin, or null
// dev menu: synthesize a deep-phase reserve-call flag (or a last-resort fake), for "force reserve call".
function devSynthDeepFlag(outcome){
  if(outcome && outcome.phases){
    for(const ph of outcome.phases){ if(ph.phase!=='deep') continue; if(ph.subsystems[0]) return {sub:ph.subsystems[0], phase:ph}; }
  }
  return {sub:{key:'life_support', rel:0.9, label:'Life support', severity:'loss'}, phase:{phase:'deep', label:'Deep space'}};
}
function deepCallFlag(outcome, sim, routine){
  if(_devForceReserve){ _devForceReserve=false; return devSynthDeepFlag(outcome); } // dev menu: single-shot forced reserve call
  const seen=outcome&&(outcome.shown||outcome); if(!seen || !seen.phases || (seen.rel||0)<LIVE_CALL_R_FLOOR) return null;
  if(deepReserveMargin(sim) < RESERVE_MARGIN_MIN) return null; // no reserve to burn → no call
  const subHi=routine?LIVE_CALL_SUB_HI_ROUTINE:LIVE_CALL_SUB_HI; // E1.2 slice A: same wider-net-on-a-reflight idiom as liveCallFlag
  let worst=null;
  for(const ph of seen.phases){
    if(ph.phase!=='deep') continue;
    for(const s of ph.subsystems){
      if(s.rel>subHi) continue;                           // not drifting — holding fine
      if(!worst || s.rel<worst.sub.rel) worst={sub:s, phase:ph};
    }
  }
  return worst;
}
function reserveKindWord(key){ return key==='life_support' ? 'consumables and power' : 'propellant'; }
function loseAssignedCrew(crewId, mission, story){
  crewId = crewId || state.assignedAstronaut; // 1.2b: an arriving deferred flight passes its own snapshotted crew
  if(!crewId) return;
  const p=personById(crewId);
  state.staff=(state.staff||[]).filter(s=>s.id!==crewId);
  if(p){ log('bad',`Astronaut ${p.name} was lost with the vehicle.`); addMemorial(crewId, p.name, mission, story); spawnReplacementFor(crewId); } // E1.4: memorial wall; BACKLOG #68: keeps the corps pool from running dry
  if(state.assignedAstronaut===crewId) state.assignedAstronaut=null; // only clear the live slot if it's this crew (don't clobber a concurrent flight)
}
// E1.4: memorial wall — name snapshotted at death (independent of the static pool, matching how
// front-page headlines snapshot their text) so it displays even if pool data ever changes.
function addMemorial(id, name, mission, story){
  (state.memorial=state.memorial||[]);
  state.memorial.push({id, name, when:dateStr(), mission:mission||'', story:story||''});
}
function memorialRoll(){ return state.memorial||[]; }
// E1.4: per-astronaut flight log — keyed by id so it survives the person leaving state.staff (death/fire/quit)
function logAstronautFlight(id,mission,outcome){
  (state.astronautLog=state.astronautLog||{});
  (state.astronautLog[id]=state.astronautLog[id]||[]).push({when:dateStr(),mission,outcome});
}
function astronautFlights(id){ return (state.astronautLog&&state.astronautLog[id])||[]; }
// the assigned astronaut accumulates radiation dose across their career; reaching the
// limit forces retirement (deep, long, unshielded missions cost the most).
function applyCrewDose(m, crewId){
  crewId = crewId || state.assignedAstronaut; // 1.2b: deferred arrival supplies the crew that actually flew
  if(!(m && m.crew>0) || !crewId) return;
  const sr=staffRecord(crewId); if(!sr) return;
  const days=Math.max(0,(m.days||0));
  const ambient=radEnvironment(m)*days/DOSE_EXPO_DIVISOR;
  const reactor=powerRad(m)*days*REACTOR_DOSE_K; // proximity dose from the onboard reactor/RTG
  const gain=Math.min(DOSE_PER_MISSION_CAP, (ambient+reactor)*radShieldCrew());
  if(gain<=0) return;
  const before=sr.dose||0; sr.dose=before+gain;
  const p=personById(sr.id), nm=p?p.name:'Astronaut';
  if(sr.dose>=RAD_CAREER_LIMIT){
    state.staff=(state.staff||[]).filter(s=>s.id!==sr.id);
    if(state.assignedAstronaut===sr.id) state.assignedAstronaut=null;
    reconcileDeptLeads(); // #19 slice C: a retiring corps lead is succeeded by the best remaining astronaut
    recordLeaving(sr.id,'note','retired from flying at the radiation limit');
    log('bad',`${nm} has reached the career radiation limit (${Math.round(sr.dose)} units) — grounded for good. They retire from the astronaut corps.`);
  } else if(before<RAD_CAREER_WARN && sr.dose>=RAD_CAREER_WARN){
    log('note',`${nm} is nearing the career radiation limit (${Math.round(sr.dose)}/${RAD_CAREER_LIMIT}) — one more deep mission may end their flying career.`);
  } else {
    log('note',`${nm} absorbed ${gain.toFixed(0)} units of radiation (career ${Math.round(sr.dose)}/${RAD_CAREER_LIMIT}).`);
  }
}
function subsystemBreakdownHTML(m,v){
  const sim=m.profile?simulateMission(m):null;
  const rep=subsystemReport(m,v,sim,v.crewed);
  const qaLvl=prodLevel('qa'), qaChip=qaLvl>1?` <span class="pill ok" title="QA L${qaLvl}: catches manufacturing defects on this subsystem before flight">🔬 QA L${qaLvl}</span>`:'';
  const rows=rep.subsystems.map(s=>{
    const pc=Math.round(s.rel*100), col=pc>=97?'var(--ok)':(pc>=92?'var(--warn)':'var(--bad)');
    const sev=s.key==='docking'?'rendezvous incomplete':(s.severity==='partial'?'wrong orbit':(s.phase==='deep'?'lost in deep space':'loss of vehicle'));
    const chip=QA_MFG_SUBSYS.has(s.key)?qaChip:'';
    return `<div class="leg"><span class="legname">${s.label}${chip}</span><span class="legdv" style="color:${col}">${pc}%</span><span class="legdetail">fault → ${sev}</span></div>`;
  }).join('');
  const fam=activeFamily();
  const famNote=fam&&familyRelBonus(fam)>0?` <span style="color:var(--ok)">${esc(fam.name)} heritage adds +${(familyRelBonus(fam)*100).toFixed(1)}% from ${fam.successes} proven flight${fam.successes===1?'':'s'}.</span>`:'';
  return `<div class="mission-tag" style="margin-top:12px">Subsystem reliability — the weakest link is where it breaks</div>
    <div class="legs" style="margin-top:6px">${rows}</div>
    <div class="dim" style="font-size:12px;margin-top:6px">Overall ${(rep.R*100)|0}% = the product of all subsystems. Test campaigns, tank/guidance research, and matching engineer specialists each harden a specific link.${famNote}</div>`;
}

/* ---------- Spine step 3: launch commit policy ----------
   About 1.5 decision stops per launch, most of them answered the same way every time, taught players to
   click through — which blunted the stops that matter. A standing policy, set once on the bench or in the
   Menu, answers the routine calls (weather hold, live call, deep-space reserve, orbit plan) and logs what
   it did. In-flight anomalies are one-off situations a blanket rule can't judge, so they always ask.
   'manual' is the old behaviour. Each answer is the same selection a player's click makes, through the
   same resolver, so outcomes, receipts and replays are unchanged. */
const LAUNCH_POLICIES={
  manual:  {label:'Manual',   tip:'Ask me on every call — weather holds, live calls, reserves and orbit plans.'},
  cautious:{label:'Cautious', tip:'Stand down for any adverse weather, abort on an amber flag when the abort saves the crew or recovers the vehicle, burn reserves to save the mission, fly the planned orbit.'},
  nominal: {label:'Nominal',  tip:'Stand down for weather costing 6% reliability or more, otherwise fly. Abort amber flags only with crew aboard. Burn reserves with crew aboard. Raise the orbit when margin allows.'},
  bold:    {label:'Bold',     tip:'Launch through weather, press on through amber flags, bank reserves, raise the orbit when margin allows.'},
};
const POLICY_WEATHER_SCRUB_AT=0.06;
function launchPolicy(){ const agreed=delegationPolicy(); if(agreed) return agreed; return LAUNCH_POLICIES[state&&state.launchPolicy]?state.launchPolicy:'nominal'; }
function setLaunchPolicy(id){ if(!LAUNCH_POLICIES[id]) return; state.launchPolicy=id; render(); if(typeof activeModal==='function'&&$('modal')&&!$('modal').classList.contains('hidden')) activeModal(); }
// The option id the standing policy picks for this call, or null when the player should be asked.
function policyChoice(kind, info){
  const p=launchPolicy(); if(p==='manual'||kind==='anomaly'||kind==='rescue') return null;
  info=info||{};
  if(kind==='weather'){ if(p==='cautious') return 'scrub'; if(p==='bold') return (info.penalty||0)>=.5?'scrub':'launch'; /* nobody flies into a wind that is sure to break it */ return (info.penalty||0)>=POLICY_WEATHER_SCRUB_AT?'scrub':'launch'; }
  if(kind==='live'){ if(!info.survivableAbort) return 'press'; if(p==='cautious') return (info.crewed||info.recoverable)?'abort':'press'; if(p==='bold') return 'press'; return info.crewed?'abort':'press'; } /* P1 fix: an abort of an uncrewed, unrecoverable vehicle saves nothing — press on rolls the flight as-is, the abort guarantees the loss */
  if(kind==='reserve'){ if(p==='cautious') return 'burn'; if(p==='bold') return 'bank'; return info.crewed?'burn':'bank'; }
  if(kind==='orbit'){ const ok=id=>(info.enabled||[]).includes(id); if(p!=='cautious'&&ok('raise')) return 'raise'; return ok('circularize')?'circularize':null; }
  return null;
}
function cycleLaunchPolicy(){ const ks=Object.keys(LAUNCH_POLICIES); setLaunchPolicy(ks[(ks.indexOf(launchPolicy())+1)%ks.length]); }
function launchPolicyChipsHTML(){
  const cur=launchPolicy();
  return `<div style="display:flex;gap:6px;flex-wrap:wrap" role="radiogroup" aria-label="Launch call policy">${Object.keys(LAUNCH_POLICIES).map(k=>`<button class="btn ghost" type="button" role="radio" aria-checked="${cur===k}" onclick="setLaunchPolicy('${k}')" title="${esc(LAUNCH_POLICIES[k].tip)}" style="flex:1;font-size:12px;${cur===k?'border-color:var(--ignite);color:var(--ignite)':''}">${LAUNCH_POLICIES[k].label}</button>`).join('')}</div>
    <div class="dim" style="font-size:11px;margin-top:4px">${esc(LAUNCH_POLICIES[cur].tip)} In-flight anomalies always ask.</div>`;
}
function policyNote(m, what){ log('note',`${m.name}: launch policy (${LAUNCH_POLICIES[launchPolicy()].label}) — ${what}.`); }

/* ---------- #20 launch weather (go / no-go) ---------- */
// Slice 1 of Interactive Mission Control. On launch day the range is clear (GO) or
// hits an adverse condition; adverse weather is a player decision — scrub & wait
// (costs schedule) or launch anyway at a reliability penalty on this flight only.
// The rocket equation is untouched; weather scales reliability and time, nothing else.
let _pendingLaunch=null; // launch held at the weather gate, awaiting the go/no-go call
const WEATHER_CONDITIONS=[
  {id:'go',    weight:62,               label:'GO for launch'},
  {id:'wind',  weight:9, penalty:0.06,  clear:1, label:'High winds aloft',          detail:'Upper-level winds are over the airframe load limit — flying now overstresses the structure.'},
  {id:'storm', weight:8, penalty:0.08,  clear:1, label:'Thunderstorms in the area', detail:'Lightning is within the field. A strike during ascent would be catastrophic.'},
  {id:'cloud', weight:8, penalty:0.035, clear:1, label:'Heavy cloud cover',         detail:'Thick cloud blocks optical tracking and triggers cloud-electrification flight rules.'},
  {id:'shear', weight:7, penalty:0.05,  clear:1, label:'Wind shear aloft',          detail:'A shear layer could push the vehicle off its load-bearing attitude through max-q.'},
  {id:'cold',  weight:6, penalty:0.07,  clear:1, label:'Sub-limit low temperatures',detail:'Temperatures are below qualification — seals and joints stiffen in the cold.'},
];
function rollWeather(m){
  if(_devForceWeather){ _devForceWeather=false; // dev menu: single-shot forced adverse weather (a real WEATHER_CONDITIONS entry)
    const adv=WEATHER_CONDITIONS.find(c=>c.id==='storm')||WEATHER_CONDITIONS[0];
    const sky={kind:adv.id,seed:skySeed(m)}; _sky=sky; return skyCheck(m,{id:adv.id, label:adv.label, adverse:true, penalty:adv.penalty||0.1, clear:adv.clear||1, detail:(adv.detail||'')+' (dev-forced scrub)'},sky);
  }
  const total=WEATHER_CONDITIONS.reduce((a,c)=>a+c.weight,0);
  let r=campaignRandom()*total, pick=WEATHER_CONDITIONS[0];
  for(const c of WEATHER_CONDITIONS){ r-=c.weight; if(r<0){ pick=c; break; } }
  let penalty=pick.penalty||0, detail=pick.detail||'';
  // Challenger anchor: cold + solid strap-on boosters → field-joint O-ring risk
  const solidBoost=boostersFitted() && ENGINES[state.boosters.eng] && ENGINES[state.boosters.eng].solid;
  if(pick.id==='cold' && solidBoost){ penalty+=0.06; detail+=' The solid boosters’ field-joint O-rings stiffen dangerously in the cold (the Challenger lesson, 1986).'; }
  const sky={kind:pick.id,seed:skySeed(m)}; _sky=sky; return skyCheck(m,{id:pick.id, label:pick.label, adverse:pick.id!=='go', penalty, clear:pick.clear||1, detail},sky);
}
// E1.2 slice C: holds at pad-start (before the countdown even ramps) instead of a page modal
// before the overlay opens at all — the range-weather call is the very first thing about a launch.
function showWeatherModal(m,wx){
  const p=_pendingLaunch||{m,wx};
  const btb=directorTraitKey(m)==='bythebook'; /* Phase 5: a By-the-Book director can run a short procedural recycle */
  const decision=ensureLaunchTransactionDecision('weather',p,{weather:wx},btb?['scrub','launch','recycle']:['scrub','launch']);
  const args=launchDecisionArgs(decision);
  const auto=delegationWeather(m,wx,policyChoice('weather',{penalty:wx.penalty}));
  if(auto){ policyNote(m, auto==='scrub'?`stood down for ${wx.label.toLowerCase()}`:`flew through ${wx.label.toLowerCase()}`); return auto==='scrub'?scrubLaunch(args.txnId,args.revision):launchAnyway(args.txnId,args.revision); }
  openFlightForDecision({m, crewed:(m.crew||0)>0}, { holdAt:'pad-start', buildPanel:()=>{
    const pen=Math.round(wx.penalty*100);
    // Slice B reskin: frame the existing pad-start weather hold as the built-in T-31s hold (the last
    // hold before terminal count). Additive flavor only — the go/no-go decision + buttons are unchanged.
    return { title:'HOLD AT T-31s — WEATHER GO / NO-GO', color:themeColor('warn'),
      lines:[ `Countdown holding at the built-in T-31s hold for the range poll.`,
              `Range weather: ${wx.label}.`, wx.detail,
              `Scrubbing waits ~${wx.clear} month${wx.clear>1?'s':''}. ${wx.breaks?'A pilot by hand might do better.':wx.flown?'Nothing else about the odds changes.':`Flying through it costs −${pen}% reliability, this flight only.`}` ],
      buttons:[
        {label:`Stand down & recycle (${wx.clear} mo) — retain this hull`, ghost:true, action:()=>scrubLaunch(args.txnId,args.revision)},
        {label:wx.breaks?'Launch anyway — it is likely to be lost':wx.flown?'Launch anyway':`Launch anyway (−${pen}% reliability)`, action:()=>launchAnyway(args.txnId,args.revision)},
        ...(btb?[{label:`${directorName(m)} (By-the-Book): procedural recycle — ${WX_RECYCLE_DAYS} days${wx.flown||wx.breaks?'':`, −${Math.round(pen*WX_RECYCLE_PENALTY_MULT)}%`}`, ghost:true, action:()=>procRecycleLaunch(args.txnId,args.revision)}]:[]),
      ] };
  }});
}
function launchAnyway(txnId,revision){
  if(!_pendingLaunch) return; const p=_pendingLaunch;
  if(state.launchTxn){ const selected=selectLaunchDecision('weather','launch',txnId,revision); if(!selected.ok||selected.replay) return; }
  _pendingLaunch=null; hideModal();
  log('note',`${p.m.name}: launch director polled GO despite ${p.wx.label.toLowerCase()} — ${p.wx.flown||p.wx.breaks?'the wind will tell':`flying with a ${Math.round(p.wx.penalty*100)}% reliability penalty`}.`);
  _sky=p.wx.sky||null; proceedLaunch(p.m,p.v,p.sim,p.windowQuality,p.wx.flown?0:p.wx.breaks?.08:p.wx.penalty,p.prebuilt,p.hullId);
}
const WX_RECYCLE_DAYS=7, WX_RECYCLE_PENALTY_MULT=0.5;
function procRecycleLaunch(txnId,revision){
  if(!_pendingLaunch) return; const p=_pendingLaunch;
  return runLaunchMutationGroup(()=>{
    if(state.launchTxn){ const selected=selectLaunchDecision('weather','recycle',txnId,revision); if(!selected.ok||selected.replay) return false; }
    _pendingLaunch=null; hideModal(); dismissAnim();
    advanceTransactionDays(WX_RECYCLE_DAYS);
    log('note',`${p.m.name}: ${directorName(p.m)} ran a procedural recycle — ${WX_RECYCLE_DAYS} days, and the worst of the ${p.wx.label.toLowerCase()} passed.`);
    _sky=null; proceedLaunch(p.m,p.v,p.sim,p.windowQuality,p.wx.flown?0:round2((p.wx.breaks?.08:p.wx.penalty)*WX_RECYCLE_PENALTY_MULT),p.prebuilt,p.hullId);
    return true;
  });
}
function scrubLaunch(txnId,revision){
  if(!_pendingLaunch) return; const p=_pendingLaunch;
  return runLaunchMutationGroup(()=>{
    if(state.launchTxn){ const selected=selectLaunchDecision('weather','scrub',txnId,revision); if(!selected.ok||selected.replay) return false; }
    _pendingLaunch=null; hideModal();
    dismissAnim(); // E1.2 slice C: scrubbing skips months ahead to retry — that's a new attempt later, not a continuation of this held pad frame, so don't try to resume it across the time-skip
    const weatherDays=daysFor(p.wx.clear);
    if(typeof sponsorWeatherDebit==='function') sponsorWeatherDebit(state.launchTxn,weatherDays);
    advanceTransactionDays(weatherDays);
    if(state.launchTxn){
      state.launchTxn.timing.weatherWaitDays=(state.launchTxn.timing.weatherWaitDays||0)+daysFor(p.wx.clear);
      state.launchTxn.receipts.weatherRecycle={applied:true,days:daysFor(p.wx.clear),atAbs:absDay()};
    }
    log('note',`${p.m.name}: scrubbed for weather (${p.wx.label}). Waited ${p.wx.clear} mo; the front passed.`);
    _sky=null; proceedLaunch(p.m,p.v,p.sim,p.windowQuality,0,p.prebuilt,p.hullId);
    return true;
  });
}

/* ---------- #20 slice 2: in-flight anomaly decisions ---------- */
// Independent in-space incidents on missions that reach their operational phase. The
// player's call modifies the result (payout/rep, or at worst a downgrade to partial —
// or, on a crewed life-support gamble, a strand). The base #16 failure model still
// governs hardware loss; anomalies are an ops-skill layer on top, and the safe option
// is always available. The rocket equation is untouched.
let _pendingOps=null; // a flight paused at an in-flight anomaly modal
let _pendingOrbitOps=null; // Earth-orbit flight paused at orbital insertion for a maneuver call
const ANOMALY_CHANCE_BASE=0.26;
const MISSION_ANOMALIES=[
  { id:'solar_array', title:'Solar array failed to deploy',
    when:c=> (c.m.profile || (!c.m.tanker && (c.m.reqDv||0)>=9000)),
    detail:'One solar wing is stuck half-latched and the power margin is falling — the payload can’t run every system.',
    options:c=>{ const o=[];
      if(c.crewed) o.push({id:'eva', label:'Send the crew on an EVA to free it', resolve:rng=> rng()<opsLuck(0.82)
        ? {repDelta:2, log:'a spacewalk freed the stuck wing — full power restored, mission nominal.'}
        : {payoutMult:0.8, outcomeOverride:'partial', log:'the EVA couldn’t free the array and burned consumables — the mission limps on at reduced output.'} });
      o.push({id:'reboot', label:'Command a deploy-motor reboot', resolve:rng=> rng()<opsLuck(0.55)
        ? {log:'the reboot cycled the motor and the wing latched — power restored.'}
        : {payoutMult:0.8, outcomeOverride:'partial', log:'the motor wouldn’t cycle; the array stays half-deployed and the payload runs degraded.'} });
      o.push({id:'degraded', label:'Accept it and run on reduced power', resolve:()=>
        ({payoutMult:0.82, outcomeOverride:'partial', log:'you fly a reduced-power mission — the objective is only partly met.'}) });
      return o; } },
  { id:'ls_leak', title:'Life-support leak detected',
    when:c=> c.crewed && (c.m.days||0)>=10,
    detail:'A slow cabin leak is bleeding atmosphere. At this rate the margins won’t last the whole flight.',
    options:c=>[
      {id:'reserves', label:'Tap emergency reserves and patch it', resolve:rng=> rng()<opsLuck(0.9)
        ? {repDelta:1, log:'the crew patched the leak and rode the reserves home — shaken but safe.'}
        : {payoutMult:0.7, outcomeOverride:'partial', log:'the patch held but reserves ran thin; the crew cut the mission short.'} },
      {id:'press_on', label:'Press on and hope it holds', resolve:rng=> rng()<opsLuck(0.6)
        ? {log:'the leak stabilized on its own — a lucky break, mission complete.'}
        : {outcomeOverride:'strand', log:'the leak worsened catastrophically far from home — the crew was lost.'} },
      {id:'abort', label:'Abort and bring the crew home now', resolve:()=>
        ({payoutMult:0, outcomeOverride:'partial', log:'you called it early — the crew is safe but the objective is forfeit.'}) },
    ] },
  { id:'guidance', title:'Terminal guidance radar malfunction',
    when:c=> !!c.m.profile,
    detail:'The terminal guidance radar is dropping out at the worst possible moment.',
    options:c=>{ const o=[];
      if(c.crewed) o.push({id:'manual', label:'Crew takes manual control', resolve:rng=> rng()<opsLuck(0.75)
        ? {repDelta:3, log:'steady hands flew it in by hand — a textbook result.'}
        : {payoutMult:0.8, outcomeOverride:'partial', log:'the manual approach drifted off-target — a partial result.'} });
      o.push({id:'retry', label:'Cycle the radar and retry the automated sequence', resolve:rng=> rng()<opsLuck(0.6)
        ? {log:'the radar recovered on the retry — nominal.'}
        : {payoutMult:0.82, outcomeOverride:'partial', log:'the automated system settled for a safe but off-target result.'} });
      return o; } },
  /* ---------- Tier 1.1 (2026-08-04): pool expansion, 3 → 10 ----------
     Same shape and conventions as the three above: `when(ctx)` eligibility, `options(ctx)` returning
     branching calls whose `resolve(rng)` yields {payoutMult?, repDelta?, outcomeOverride?, log}.
     Odds run through opsLuck() so mission-controller staffing improves them, exactly as before.
     ANOMALY_CHANCE_BASE and every frequency modifier are untouched — this adds variety, not risk.
     Two standing conventions preserved in every entry: (1) a safe option is always available that
     doesn't gamble the crew, and (2) anything presupposing a capability gates on state.research, so
     e.g. a docking-latch fault can't fire in an era that has no docking. */
  { id:'thruster_stuck', title:'Attitude thruster stuck open',
    // Gemini 8, 1966: a stuck-on OAMS thruster spun the docked stack to nearly one revolution per
    // second. Armstrong killed the tumble on the reentry control system and made an emergency return.
    when:c=> !!(c.m.profile || (c.m.reqDv||0)>=9000),
    detail:'One attitude thruster is firing continuously. The spacecraft is building a roll rate and the propellant is draining with it.',
    options:c=>{ const o=[];
      o.push({id:'isolate', label:'Isolate the thruster ring and damp the roll', resolve:rng=> rng()<opsLuck(0.7)
        ? {repDelta:2, log:'the bad ring was isolated and the roll damped out — control restored on the backup set.'}
        : {payoutMult:0.75, outcomeOverride:'partial', log:'isolating the ring cost most of the attitude propellant; what was left only covered a conservative, reduced mission.'} });
      if(c.crewed) o.push({id:'manual_null', label:'Crew nulls the rates on the reentry control system', resolve:rng=> rng()<opsLuck(0.62)
        ? {repDelta:4, log:'the crew nulled the rates by hand on the reentry system — the tumble stopped a long way past where the training said it would.'}
        : {payoutMult:0.5, outcomeOverride:'partial', log:'the rates were caught, but burning the reentry propellant to do it forced an immediate return — the objective went unmet.'} });
      o.push({id:'ride_it', label:'Let it drain and fly what remains', resolve:rng=> rng()<opsLuck(0.45)
        ? {payoutMult:0.9, log:'the thruster ran itself dry and the vehicle stabilized with just enough control authority to finish.'}
        : {payoutMult:0.6, outcomeOverride:'partial', log:'the roll rate built past what the sensors could track; the mission was salvaged only in part.'} });
      return o; } },
  { id:'guidance_alarm', title:'Guidance computer alarm during descent',
    // Apollo 11, 1969: 1202/1203 executive overflow alarms during powered descent. The computer was
    // shedding low-priority tasks and still flying the trajectory — Bales called go on that reasoning.
    when:c=> !!(c.m.profile && state.research && state.research.digital_computer),
    detail:'The flight computer is throwing executive overflow alarms and restarting its task list mid-burn. Nobody on the loop has seen this one in training.',
    options:c=>{ const o=[];
      o.push({id:'go_on_alarm', label:'Call go — the alarms are overflow, not failure', resolve:rng=> rng()<opsLuck(0.72)
        ? {repDelta:4, log:'the alarms were task overflow, not a guidance fault — the computer was shedding low-priority work and still flying the trajectory. The call held.'}
        : {payoutMult:0.7, outcomeOverride:'partial', log:'the overflow was a symptom of a real load fault; the burn ran long before it was caught, and the result was off-nominal.'} });
      o.push({id:'abort_burn', label:'Abort the burn and reassess from a safe trajectory', resolve:()=>
        ({payoutMult:0.35, outcomeOverride:'partial', log:'the burn was aborted on the alarms. The vehicle is intact on a safe trajectory, but the objective was given up.'}) });
      if(c.crewed) o.push({id:'manual_takeover', label:'Crew flies it manually, computer as reference only', resolve:rng=> rng()<opsLuck(0.66)
        ? {repDelta:3, log:'the crew took it manually with the computer demoted to reference — flown in past the alarms by hand.'}
        : {payoutMult:0.72, outcomeOverride:'partial', log:'hand-flying without full guidance ate the margins; the result was safe but well off plan.'} });
      return o; } },
  { id:'thermal_loss', title:'Thermal control lost — vehicle overheating',
    // Skylab, 1973: the micrometeoroid/sun shield tore away at launch, and interior temperatures
    // climbed toward unsurvivable until the first crew deployed an improvised parasol through an airlock.
    when:c=> !!((c.m.days||0)>=3 && (c.m.profile || (c.m.reqDv||0)>=9000)),
    detail:'The thermal shield is gone and the interior temperature is climbing past what the systems — and any crew aboard — are rated for.',
    options:c=>{ const o=[];
      if(c.crewed) o.push({id:'parasol', label:'Improvise and deploy a sun shade', resolve:rng=> rng()<opsLuck(0.68)
        ? {repDelta:4, log:'an improvised parasol went out through the airlock and took hold — temperatures fell back into limits and the mission was saved.'}
        : {payoutMult:0.6, outcomeOverride:'partial', log:'the improvised shade only partly deployed; the interior stayed hot enough to curtail the work plan.'} });
      o.push({id:'attitude_shade', label:'Roll the vehicle to shade the hot face', resolve:rng=> rng()<opsLuck(0.75)
        ? {payoutMult:0.92, log:'a slow thermal roll spread the load and held temperatures inside limits — at some cost to the pointing schedule.'}
        : {payoutMult:0.7, outcomeOverride:'partial', log:'the roll traded one hot face for another; systems ran at their limits and output suffered.'} });
      o.push({id:'power_down', label:'Power down non-essential systems and ride it out', resolve:()=>
        ({payoutMult:0.72, outcomeOverride:'partial', log:'non-essential systems were shut down to survive the heat load — the vehicle came through, the objective only partly.'}) });
      return o; } },
  { id:'comms_blackout', title:'Deep-space link lost before a critical burn',
    // Tracking gaps and light-lag: with the link down, a burn either runs on its stored onboard
    // sequence or waits for reacquisition — and the window won't wait.
    when:c=> !!(c.m.profile && (c.m.days||0)>=5),
    detail:'The link dropped and reacquisition is not coming before the burn window closes. Whatever is loaded onboard is what will execute.',
    options:c=>[
      {id:'trust_sequence', label:'Let the stored sequence execute unsupervised', resolve:rng=> rng()<opsLuck(0.7)
        ? {repDelta:2, log:'the onboard sequence executed on time and clean — the link came back to a vehicle already on the new trajectory.'}
        : {payoutMult:0.75, outcomeOverride:'partial', log:'the stored sequence ran on stale state; the burn was off enough to cost a chunk of the mission.'} },
      {id:'wait_reacquire', label:'Wait for reacquisition and take a later window', resolve:rng=> rng()<opsLuck(0.6)
        ? {payoutMult:0.88, log:'the link came back in time for a later window — the burn ran late but supervised and correct.'}
        : {payoutMult:0.55, outcomeOverride:'partial', log:'reacquisition took too long and the window was lost; a degraded backup trajectory had to do.'} },
      {id:'safe_mode', label:'Command safe mode and preserve the vehicle', resolve:()=>
        ({payoutMult:0.4, outcomeOverride:'partial', log:'the vehicle was put into safe mode with the burn skipped — hardware preserved, objective forfeited.'}) },
    ] },
  { id:'dock_latch', title:'Docking latches will not capture',
    // Soft capture without hard latch: soft dock holds, but the hard-latch ring won't drive home,
    // and every retry costs propellant with the two vehicles station-keeping metres apart.
    when:c=> !!dockingOperationFromContext(c),
    detail:'Soft capture is holding, but the hard-latch ring will not drive home. Every retry burns propellant with two vehicles metres apart.',
    options:c=>{ const o=[];
      o.push({id:'retry_latch', label:'Back off and retry the capture sequence', resolve:rng=> rng()<opsLuck(0.7)
        ? {repDelta:2, log:'a clean back-off and second approach drove the ring home — hard dock confirmed.'}
        : {payoutMult:0.75, outcomeOverride:'partial', log:'repeated attempts wouldn\u2019t seat the ring and drank the approach propellant; the vehicles separated with the transfer only partly done.'} });
      if(c.crewed && state.research.orbital_eva) o.push({id:'eva_latch', label:'EVA to the interface and drive the latches by hand', resolve:rng=> rng()<opsLuck(0.78)
        ? {repDelta:4, log:'a spacewalker got to the interface and drove the latches manually — hard dock achieved the hard way.'}
        : {payoutMult:0.7, outcomeOverride:'partial', log:'the EVA reached the ring but couldn\u2019t seat it; consumables were spent for a partial result.'} });
      o.push({id:'soft_only', label:'Work the soft capture and skip hard dock', resolve:()=>
        ({payoutMult:0.78, outcomeOverride:'partial', log:'the operation was run on soft capture alone — enough to transfer some of the load, not all of it.'}) });
      return o; } },
  { id:'transfer_leak', title:'Transfer stage venting propellant',
    // Cryogenic boil-off and seal failures on a loaded stage: the longer it coasts, the less is left
    // to burn — which is precisely the tension cryo_boiloff_control is meant to answer.
    when:c=> !!(c.m.profile && c.m.modules && c.m.modules.includes('transfer')),
    detail:'The transfer stage is venting. Telemetry has the tank dropping faster than boil-off explains, and the burn is still ahead.',
    options:c=>{ const o=[];
      o.push({id:'burn_early', label:'Burn early, before more is lost', resolve:rng=> rng()<opsLuck(0.68)
        ? {repDelta:2, log:'the burn was moved up and caught most of the remaining propellant — off the ideal window, but on the right trajectory.'}
        : {payoutMult:0.7, outcomeOverride:'partial', log:'burning early off an unfavourable geometry cost more than the leak would have; the trajectory came out degraded.'} });
      o.push({id:'isolate_seal', label:'Isolate the suspect feed line and re-pressurize', resolve:rng=> rng()<opsLuck(0.6)
        ? {log:'the leaking feed line was isolated and the tank held — the burn ran on schedule.'}
        : {payoutMult:0.72, outcomeOverride:'partial', log:'isolation didn\u2019t stop the vent; the burn ran short on what was left.'} });
      o.push({id:'downgrade_target', label:'Re-plan for a lower-energy objective', resolve:()=>
        ({payoutMult:0.65, outcomeOverride:'partial', log:'the flight plan was rewritten around the propellant actually remaining — a lesser objective, reliably met.'}) });
      return o; } },
  { id:'micrometeoroid', title:'Micrometeoroid strike',
    // A hypervelocity particle strike: small mass, enormous energy. The damage is rarely where the
    // shielding is, and the first sign is usually a pressure or power trend rather than a bang.
    when:c=> !!((c.m.days||0)>=7 && (c.m.profile || (c.m.reqDv||0)>=9000)),
    detail:'Something hit. Small, fast, and not where the shielding is — telemetry is showing a trend that is going the wrong way.',
    options:c=>{ const o=[];
      o.push({id:'survey', label:'Survey the damage before committing to anything', resolve:rng=> rng()<opsLuck(0.72)
        ? {repDelta:2, log:'the survey found the strike had missed anything critical — the trend was a sensor artifact, and the mission carried on.'}
        : {payoutMult:0.75, outcomeOverride:'partial', log:'the survey found real damage to a system that couldn\u2019t be worked around; the mission continued at reduced capability.'} });
      if(c.crewed) o.push({id:'patch', label:'Crew patches the breach from inside', resolve:rng=> rng()<opsLuck(0.8)
        ? {repDelta:3, log:'the crew found the breach and patched it from inside — pressure stabilized and the flight went on.'}
        : {payoutMult:0.62, outcomeOverride:'partial', log:'the patch slowed the loss without stopping it; the flight plan was cut back to preserve margin.'} });
      o.push({id:'seal_and_continue', label:'Seal off the affected section and press on', resolve:()=>
        ({payoutMult:0.8, outcomeOverride:'partial', log:'the affected section was sealed off and the mission continued without it — safe, and short of the full objective.'}) });
      return o; } },
];
function rollMissionEvents(ctx, rng){
  rng=rng||campaignRandom;
  const eligible=MISSION_ANOMALIES.filter(a=>{ try{ return a.when(ctx) && a.options(ctx).length>0; }catch(e){ return false; } });
  if(!eligible.length) return null;
  let chance=ANOMALY_CHANCE_BASE + (ctx.crewed?0.06:0) + (ctx.m.profile?0.06:0);
  if(ctx.rehearsed) chance*=REHEARSAL_ANOMALY_MULT; // #20 slice 4: rehearsal buys down ops risk
  chance*=(1-ctrlAnomScore()*CTRL_ANOMALY_CUT_MAX); // mission controllers prevent anomalies (0 when unstaffed → identical)
  if(rng()>=chance) return null;
  return eligible[Math.min(eligible.length-1, Math.floor(rng()*eligible.length))];
}
/* Phase 3 — Autonomous Navigation adds a third call to every anomaly; AI Mission Management takes the call */
function anomalyOptions(ev,ctx){
  const o=ev.options(ctx).slice();
  if(state.research.autonomous_navigation) o.push({id:'autonav', label:'Hand it to the autonomous navigator', resolve:rng=> rng()<opsLuck(0.85)
    ? {log:'the autonomous navigator worked the problem — mission nominal.'}
    : {payoutMult:0.8, outcomeOverride:'partial', log:'the autonomous navigator contained it, but the mission ran degraded.'}});
  return o;
}
function aiAnomalyChoice(opts){ if(!state.research.ai_mission_management) return null; const a=opts.find(x=>x.id==='autonav'); return (a||opts[0]||{}).id||null; }
function showAnomalyModal(ev, ctx){
  const opts=anomalyOptions(ev,ctx);
  if(_pendingOps){ _pendingOps.ev=ev; _pendingOps.opts=opts; } // resolveAnomaly reads _pendingOps.opts
  const active=state.launchTxn&&state.launchTxn.decision&&state.launchTxn.decision.kind==='anomaly'?state.launchTxn.decision:null;
  const decision=ensureLaunchTransactionDecision('anomaly',ctx,{eventId:ev.id,roll:state.launchTxn?(active&&active.data?active.data.roll:campaignRandom()):null},opts.map(o=>o.id));
  const args=launchDecisionArgs(decision);
  { const auto=aiAnomalyChoice(opts); if(auto){ const o=opts.find(x=>x.id===auto); log('note',`${ctx.m.name}: ${ev.title.toLowerCase()} — AI mission management took the call (${o?o.label.toLowerCase():auto}).`); return resolveAnomaly(auto,args.txnId,args.revision); } }
  // E1.2 slice C: anomaly now plays in the flight overlay (like live-call/reserve/rescue) rather
  // than a page-level showModal. Hold at orbit-start for orbital missions, cislunar-start for
  // deep/profile missions — same hold point as reserve and rescue, since anomalies fire in that
  // same late-mission operational zone. resolveAnomaly() is unchanged; its hideModal() is a no-op
  // when no page modal is up.
  const holdAt=ctx.m.profile?'cislunar-start':'orbit-start';
  openFlightForDecision(ctx, { holdAt, buildPanel:()=>{
    const det=ev.detail, maxCh=62; // ~62 chars ≈ 420 px panel at 11 px monospace
    const cut=det.length>maxCh?Math.max(10,det.lastIndexOf(' ',maxCh)):det.length;
    const detLines=det.length>maxCh?[det.slice(0,cut).trim(),det.slice(cut).trim()]:[det];
    return { title:'\u26a0 IN-FLIGHT ANOMALY', color:themeColor('warn'),
      lines:[ctx.m.name+' \u2014 '+ev.title+'.', ...detLines, 'Mission Control needs a call.'],
      buttons:opts.map((o,i)=>({label:o.label, ghost:i>0, action:()=>resolveAnomaly(o.id,args.txnId,args.revision)})) };
  }});
}
function resolveAnomaly(i,txnId,revision){
  if(!_pendingOps||!_pendingOps.opts) return;
  const ctx=_pendingOps, o=typeof i==='number'?ctx.opts[i]:ctx.opts.find(opt=>opt.id===i); if(!o) return;
  const txDecision=state.launchTxn&&state.launchTxn.decision&&state.launchTxn.decision.kind==='anomaly'?state.launchTxn.decision:null;
  const roll=txDecision&&txDecision.data&&Number.isFinite(txDecision.data.roll)?txDecision.data.roll:campaignRandom();
  const eff=o.resolve(()=>roll)||{}, prior=ctx._priorOrbitOps||null; ctx._priorOrbitOps=null;
  if(prior){
    if(prior.log) log('note',`${ctx.m.name}: ${prior.log}`);
    eff.payoutMult=(prior.payoutMult==null?1:prior.payoutMult)*(eff.payoutMult==null?1:eff.payoutMult);
    eff.repDelta=(prior.repDelta||0)+(eff.repDelta||0);
    if(prior.outcomeOverride&&!eff.outcomeOverride) eff.outcomeOverride=prior.outcomeOverride;
  }
  if(state.launchTxn){ const selected=selectLaunchDecision('anomaly',o.id,txnId,revision,eff); if(!selected.ok||selected.replay) return; }
  _pendingOps=null; hideModal();
  finalizeLaunch(ctx, eff);
}

/* ---------- Flight 3D: Earth-orbit maneuver decisions ---------- */
function orbitalManeuverBudget(ctx){
  if(!ctx||!ctx.m||!ctx.v) return 0;
  return Math.max(0,Math.round((Number(ctx.v.totalDv)||0)-effectiveReqDv(ctx.m)));
}
function orbitalManeuverOptions(ctx){
  const budget=orbitalManeuverBudget(ctx), inc=Number(ctx&&ctx.m&&ctx.m.inclination)||LAUNCH_SITE_LAT;
  const make=(id,label,cost,profile,effect)=>({id,label,cost,enabled:budget>=cost,profile:Object.assign({inclination:inc,remainingDv:Math.max(0,budget-cost)},profile),effect:effect||{}});
  const recovery=hullRecoveryFitted(ctx&&ctx.hullId);
  const opts=[
    make('circularize','Execute planned circularization',0,{label:'NOMINAL ORBIT',periapsis:200,apoapsis:205},{repDelta:1,log:'Mission Control completed the insertion correction; the spacecraft is stable in its target orbit.'}),
    make('raise','Raise orbit · 120 m/s',120,{label:'ORBIT RAISE',periapsis:205,apoapsis:420},{payoutMult:1.05,repDelta:2,log:'Mission Control used the available margin to raise apogee and expand the mission envelope.'}),
    make('lower','Lower orbit · 70 m/s',70,{label:'LOW ORBIT',periapsis:155,apoapsis:205},{payoutMult:.9,outcomeOverride:'partial',log:'Mission Control lowered the orbit; the payload is safe, but lifetime and coverage are reduced.'}),
    make('deorbit',recovery?'Deorbit / recover fitted vehicle':'Deorbit / terminate mission',0,{label:'DEORBIT',periapsis:35,apoapsis:190},{outcomeOverride:'scrub',log:recovery
      ?'Mission Control commanded an early deorbit; the fitted recovery system returned the vehicle and the objective was forfeited.'
      :`Mission Control commanded an early deorbit; ${ctx&&ctx.crewed?'the crew-return system brought the crew home, but ':''}the launch vehicle was expended because no compatible recovery system was fitted.`})
  ];
  return opts;
}
function showOrbitalManeuverDecision(ctx){
  const opts=orbitalManeuverOptions(ctx), budget=orbitalManeuverBudget(ctx);
  _pendingOrbitOps={ctx,opts};
  const decision=ensureLaunchTransactionDecision('orbit',ctx,{budget,options:opts},opts.filter(o=>o.enabled).map(o=>o.id));
  const args=launchDecisionArgs(decision);
  const auto=policyChoice('orbit',{enabled:opts.filter(o=>o.enabled).map(o=>o.id)});
  if(auto){ policyNote(ctx.m, auto==='raise'?'used the spare margin to raise the orbit':'flew the planned orbit'); return resolveOrbitalManeuver(auto,args.txnId,args.revision); }
  openFlightForDecision(ctx,{holdAt:'orbit-start',buildPanel:()=>({
    title:'ORBITAL INSERTION · MANEUVER GO/NO-GO',
    lines:[`Tracking confirms insertion. ${budget.toLocaleString()} m/s of maneuver margin remains.`,
      'Select the orbit plan. Mission elapsed time is paused while Mission Control evaluates the burn.'],
    buttons:opts.filter(o=>o.enabled).map(o=>({label:o.label,ghost:o.id!=='circularize',action:()=>resolveOrbitalManeuver(o.id,args.txnId,args.revision)}))
  })});
}
function resolveOrbitalManeuver(id,txnId,revision){
  const pending=_pendingOrbitOps; if(!pending) return false;
  const opt=pending.opts.find(o=>o.id===id&&o.enabled); if(!opt) return false;
  if(state.launchTxn){ const selected=selectLaunchDecision('orbit',id,txnId,revision,opt.effect); if(!selected.ok||selected.replay) return false; }
  _pendingOrbitOps=null; hideModal();
  pending.ctx.orbitOps=Object.assign({id:opt.id,cost:opt.cost},opt.profile);
  setLaunchTransactionContext(pending.ctx);
  if(opt.id==='deorbit'&&state.launchTxn) state.launchTxn.resolution=Object.assign({},state.launchTxn.resolution||{},{command:'commanded-deorbit',stage:'orbit'});
  // A commanded deorbit ends orbital operations immediately; do not roll a later payload anomaly
  // after Mission Control has already elected to recover the vehicle and forfeit the objective.
  if(opt.id==='deorbit') finalizeLaunch(pending.ctx,opt.effect);
  else maybeAnomaly(pending.ctx,opt.effect);
  return true;
}

/* ---------- CE5(b): the live abort / press-on call ---------- */
// A marginal early-phase subsystem flags amber mid-launch. The player chooses, BEFORE the
// outcome is revealed, to press on (fly the flight as resolveFlight already rolled it — the
// balance-neutral default the headless path also takes) or abort now: a precautionary `scrub`
// that protects crew and only recovers a vehicle carrying compatible hardware. Amber ≠ doomed, so the abort trades
// a possibly-successful mission for certainty — genuine agency with a real opportunity cost.
let _pendingLive=null; // a flight paused at the live abort / press-on call
// E1.2 slice C: lives IN the flight overlay (opened early by openFlightForDecision, held at the
// pad→ascent handoff by drawScene) instead of a page-level showModal popping up before the overlay
// even opens. buildPanel() is called once, at hold-time, by drawDecisionPanel — canvas fillText, not
// innerHTML, so no esc() needed (there's no markup parsing to inject into either way).
function showLiveCallModal(ctx, flag){
  const tx=state.launchTxn, launchEscape=tx&&tx.resolution&&typeof tx.resolution.launchEscapeFitted==='boolean'
    ? tx.resolution.launchEscapeFitted : !!(state.research&&state.research.launch_escape);
  const survivableAbort=!ctx.crewed||launchEscape;
  const cool=directorTraitKey(ctx.m)==='coolhead'; /* Phase 5: a Cool Head director can nurse the subsystem through */
  const decision=ensureLaunchTransactionDecision('live',ctx,{flag,launchEscapeFitted:launchEscape},(survivableAbort?['press','abort']:['press']).concat(cool?['nurse']:[]));
  const args=launchDecisionArgs(decision);
  const auto=policyChoice('live',{survivableAbort,crewed:!!ctx.crewed,recoverable:!!(ctx.hullId&&hullRecoveryFitted(ctx.hullId))});
  if(auto){ policyNote(ctx.m, auto==='abort'?`aborted when ${(SUBSYS_LABEL[flag.sub.key]||flag.sub.label||'a subsystem').toLowerCase()} flagged amber`:`pressed on through an amber ${(SUBSYS_LABEL[flag.sub.key]||flag.sub.label||'subsystem').toLowerCase()} flag`); return resolveLiveCall(auto==='press',args.txnId,args.revision); }
  openFlightForDecision(ctx, { buildPanel:()=>{
    const m=ctx.m, sub=flag.sub, ph=flag.phase, pc=Math.round(sub.rel*100);
    const subName=SUBSYS_LABEL[sub.key]||sub.label;
    const crewLine=ctx.crewed?' Crew strapped in, awaiting your call.':'';
    const routineLine=ctx.routine?' A proven design isn\'t immune to a bad day.':'';
    const noEscapeLine=ctx.crewed&&!launchEscape?' No launch-escape system is fitted; Mission Control has no survivable ascent-abort option.':'';
    const buttons=[{label:'Press on — fly it', action:()=>resolveLiveCall(true,args.txnId,args.revision)}];
    if(cool) buttons.push({label:`${directorName(ctx.m)} (Cool Head): nurse it — throttle back; a failure becomes a partial, a success pays 10% less`, ghost:true, action:()=>resolveLiveCallNurse(args.txnId,args.revision)});
    if(survivableAbort) buttons.push({label:`Abort now — ${hullRecoveryFitted(ctx.hullId)?(ctx.crewed?'save crew; recover fitted vehicle':'recover fitted vehicle'):(ctx.crewed?'save crew; expend vehicle':'terminate flight')}`, ghost:true, action:()=>resolveLiveCall(false,args.txnId,args.revision)});
    return { title:'⚠ MARGINAL SUBSYSTEM — LIVE CALL', color:themeColor('warn'),
      lines:[ `${subName} flagging amber on ${ph.label.toLowerCase()}, holding at just ${pc}%.`,
              `It may hold — or let go and take the vehicle with it.${crewLine}${routineLine}${noEscapeLine}` ],
      buttons };
  }});
}
function resolveLiveCall(pressOn,txnId,revision){
  const ctx=_pendingLive; if(!ctx) return;
  if(state.launchTxn){ const selected=selectLaunchDecision('live',pressOn?'press':'abort',txnId,revision); if(!selected.ok||selected.replay) return; }
  _pendingLive=null; hideModal();
  if(pressOn){ postResolve(ctx); return; } // fly the outcome resolveFlight already rolled (balance-neutral)
  const flag=ctx.liveFlag, ph=flag?flag.phase:null, subKey=flag?flag.sub.key:null;
  const subName=(SUBSYS_LABEL[subKey]||'systems').toLowerCase();
  const launchEscape=state.launchTxn&&state.launchTxn.resolution?!!state.launchTxn.resolution.launchEscapeFitted:!!(state.research&&state.research.launch_escape);
  ctx.outcome=Object.assign({}, ctx.outcome, { kind:'scrub', subsystem:subKey,
    // The renderer's early-loss phase is `ascent`; keep the exact pad/ascent/
    // staging decision point separately in resolution.stage.
    failPhase:'ascent',
    story:`a precautionary abort on ${(ph?ph.label:'ascent').toLowerCase()} after the ${subName} flagged marginal — ${recoveryDispositionText(ctx.hullId,ctx.crewed,launchEscape)}.` });
  if(state.launchTxn){ state.launchTxn.outcome=plainRecord(ctx.outcome); setLaunchTransactionContext(ctx); }
  if(state.launchTxn) state.launchTxn.resolution=Object.assign({},state.launchTxn.resolution||{},{command:'live-abort',stage:ph?ph.phase:'ascent'});
  finalizeLaunch(ctx, null);
}

function resolveLiveCallNurse(txnId,revision){
  const ctx=_pendingLive; if(!ctx) return;
  if(state.launchTxn){ const selected=selectLaunchDecision('live','nurse',txnId,revision); if(!selected.ok||selected.replay) return; }
  _pendingLive=null; hideModal();
  const o=ctx.outcome||{}, subName=(SUBSYS_LABEL[ctx.liveFlag&&ctx.liveFlag.sub.key]||'systems').toLowerCase();
  if(o.kind==='loss'||o.kind==='abort'||o.kind==='strand'){
    ctx.outcome=Object.assign({},o,{kind:'partial', nursed:true, story:`the ${subName} was nursed through at reduced thrust — it held long enough for a degraded result instead of a loss.`});
    if(state.launchTxn){ state.launchTxn.outcome=plainRecord(ctx.outcome); setLaunchTransactionContext(ctx); }
    log('note',`${ctx.m.name}: ${directorName(ctx.m)} nursed the ${subName} through — a partial instead of a loss.`);
    finalizeLaunch(ctx, null); return;
  }
  log('note',`${ctx.m.name}: ${directorName(ctx.m)} throttled back to nurse the ${subName}; it held, at a cost to the result.`);
  finalizeLaunch(ctx, {payoutMult:0.9, log:`throttled back to protect the ${subName}.`});
}
/* ---------- CE5(c): the deep-leg reserve-margin call ---------- */
// Far from home a deep-phase subsystem is drifting. With reserve margin aboard the player can
// BURN it to nurse the system through — guaranteeing a salvaged `partial` instead of gambling on
// the full roll (which could come home a clean success or a deep loss / crew strand). Banking the
// reserve flies the exact outcome resolveFlight already rolled — the balance-neutral default the
// headless path also takes. The trade is real: spend and the system would have held, you've burned
// margin for a degraded result; bank and it lets go, you eat the loss. Carrying reserves (extra
// propellant = more mass, a rocket-equation cost paid at build time) is what buys this option.
let _pendingReserve=null; // a flight paused at the deep-leg reserve call
// E1.2 slice C: holds at cislunar-start (entering the deep cruise) — its own "far from home" moment.
function showReserveModal(ctx, flag){
  const decision=ensureLaunchTransactionDecision('reserve',ctx,{flag},['burn','bank']);
  const args=launchDecisionArgs(decision);
  const auto=policyChoice('reserve',{crewed:!!ctx.crewed});
  if(auto){ policyNote(ctx.m, auto==='burn'?'burned the reserve to nurse a drifting system home':'banked the reserve and flew as built'); return resolveReserveCall(auto==='burn',args.txnId,args.revision); }
  openFlightForDecision(ctx, { holdAt:'cislunar-start', buildPanel:()=>{
    const m=ctx.m, sub=flag.sub, ph=flag.phase, pc=Math.round(sub.rel*100);
    const subName=SUBSYS_LABEL[sub.key]||sub.label;
    const word=reserveKindWord(sub.key);
    const marginPct=Math.round(deepReserveMargin(ctx.sim)*100);
    return { title:'⚠ DEEP-SPACE DRIFT — RESERVE CALL', color:themeColor('warn'),
      lines:[ `${subName} drifting far from home, holding at ${pc}%. ~${marginPct}% reserve margin aboard.`,
              `Burn the reserve ${word} to nurse it through for certain, or bank it and fly as built.` ],
      buttons:[
        {label:'Burn the reserve — salvage a partial', action:()=>resolveReserveCall(true,args.txnId,args.revision)},
        {label:'Bank the reserve — fly it as built', ghost:true, action:()=>resolveReserveCall(false,args.txnId,args.revision)},
      ] };
  }});
}
function resolveReserveCall(spend,txnId,revision){
  const ctx=_pendingReserve; if(!ctx) return;
  if(state.launchTxn){ const selected=selectLaunchDecision('reserve',spend?'burn':'bank',txnId,revision); if(!selected.ok||selected.replay) return; }
  _pendingReserve=null; hideModal();
  if(!spend){ maybeAnomaly(ctx); return; } // bank → today's flow (balance-neutral), anomaly may still fire
  const f=ctx.deepFlag, subKey=f?f.sub.key:null;
  const subName=(SUBSYS_LABEL[subKey]||'systems').toLowerCase();
  ctx.outcome=Object.assign({}, ctx.outcome, { kind:'partial', subsystem:subKey, failPhase:null,
    story:`reserve ${reserveKindWord(subKey)} was burned deep in the cruise to nurse the drifting ${subName} through — the objective was salvaged, degraded.` });
  if(state.launchTxn){ state.launchTxn.outcome=plainRecord(ctx.outcome); setLaunchTransactionContext(ctx); }
  finalizeLaunch(ctx, null); // the deep-space decision was the drama; resolve it directly
}

/* ---------- #20 slice 3: rescue missions & contingency ---------- */
// A strand (deep-space crew that can't get home) is no longer an automatic loss: the
// player can mount a rescue — capital + months + a success chance. The chance is the
// "contingency planning" lever — it rises with rendezvous/propulsion tech, standing
// infrastructure (facilities), and reputation, so a prepared agency saves more crews.
// A successful rescue is the new `rescued` outcome (crew home, vehicle/mission lost).
let _pendingRescue=null; // a strand paused at the rescue decision
function rescueChance(m){
  if(rescueCan(2)) return RESCUE_CREW_CHANCE;
  let c=0.55;
  c -= Math.min(0.35, (m.days||0)/2000*0.35);                  // farther / longer → harder to reach in time
  c += Math.min(0.15, (state.rep||0)/600);                     // a well-funded agency mounts a better effort
  if(state.research&&state.research.auto_rendezvous) c+=0.10;  // rapid automated rendezvous
  if(state.research&&state.research.nuclear_thermal) c+=0.10;  // fast-transit rescue craft
  if((state.facilities||[]).length>0) c+=0.08;                 // standing infrastructure = contingency capability
  c += ctrlRescueScore()*CTRL_RESCUE_BONUS_MAX;                // mission controllers run a tighter rescue (0 when unstaffed)
  return Math.max(0.10, Math.min(0.90, c));
}
function rescueCost(m){ return rescueCan(2)?0:Math.max(3, Math.round((m.payout||10)*0.6)); }
function rescueMonths(m){ return m.profile?6:3; }
// E1.2 slice C: holds at cislunar-start — same "far from home" moment as the reserve call.
function showRescueModal(ctx, outcome){
  const current=state.launchTxn&&state.launchTxn.decision&&state.launchTxn.decision.kind==='rescue'?state.launchTxn.decision:null;
  const cost=rescueCost(ctx.m), months=rescueMonths(ctx.m), chance=rescueChance(ctx.m);
  const afford=current&&current.data?!!current.data.afford:state.money>=cost;
  const impro=directorTraitKey(ctx.m)==='improviser'; /* Phase 5: an Improviser director can try a jury-rigged return */
  const decision=ensureLaunchTransactionDecision('rescue',ctx,{cost,months,chance,roll:state.launchTxn?(current&&current.data?current.data.roll:campaignRandom()):null,afford,outcome,ops:_pendingRescue&&_pendingRescue.ops||null},(afford?['mount','abandon']:['abandon']).concat(impro?['improvise']:[]));
  const args=launchDecisionArgs(decision);
  openFlightForDecision(ctx, { holdAt:'cislunar-start', buildPanel:()=>{
    const m=ctx.m, chancePct=Math.round(chance*100);
    const sub=outcome.subsystem?(SUBSYS_LABEL[outcome.subsystem]||'systems').toLowerCase():'systems';
    const buttons=[];
    if(afford) buttons.push({label:`Mount a rescue (${cost?fM(cost):'standby ship'}, ~${months} mo, ${chancePct}%)`, action:()=>mountRescue(args.txnId,args.revision)});
    if(impro) buttons.push({label:`${directorName(m)} (Improviser): jury-rig a return — free, ~${IMPROVISE_MONTHS} mo, ${Math.round(chance*IMPROVISE_CHANCE_MULT*100)}%`, action:()=>improviseRescue(args.txnId,args.revision)});
    buttons.push({label:'Abandon the mission (crew lost)', ghost:true, action:()=>abandonRescue(args.txnId,args.revision)});
    return { title:outcome.capsule==='stuck'?'CREW STUCK IN ORBIT':'CREW STRANDED IN DEEP SPACE', color:themeColor('bad'),
      lines:[ `A ${sub} failure left the crew stranded but alive — they can't get home alone.`,
              afford ? 'A rescue is a long shot: a fast-tracked launch, a hard rendezvous, the clock against you.'
                     : `A rescue would cost ${fM(cost)} — not affordable right now.` ],
      buttons };
  }});
}
function mountRescue(txnId,revision){
  if(!_pendingRescue) return;
  const {ctx}=_pendingRescue;
  const d=state.launchTxn&&state.launchTxn.decision&&state.launchTxn.decision.kind==='rescue'?state.launchTxn.decision:null;
  const m=ctx.m, cost=d&&d.data?d.data.cost:rescueCost(m), months=d&&d.data?d.data.months:rescueMonths(m), chance=d&&d.data?d.data.chance:rescueChance(m);
  const roll=d&&d.data&&Number.isFinite(d.data.roll)?d.data.roll:campaignRandom();
  const result=roll<chance
    ? {rescueResolved:true,outcomeOverride:'rescued',story:`After ${months} tense months a rescue craft reached the stranded crew and brought them home alive.`}
    : {rescueResolved:true,outcomeOverride:'strand',story:`a rescue launched but couldn't reach the crew in time — they were lost ${months} months into the ordeal.`};
  return runLaunchMutationGroup(()=>{
    if(state.launchTxn){ const selected=selectLaunchDecision('rescue','mount',txnId,revision,result); if(!selected.ok||selected.replay) return false; }
    _pendingRescue=null; hideModal(); if(roll<chance&&rescueCan(2)) rescueSaved(`a standby ship brought the ${m.name} crew home.`);
    state.money-=cost; bookCash(-cost,'event',`${m.name} crew rescue`);
    log('note',`${m.name}: emergency rescue launched — ${cost?fM(cost)+' committed':'the standby ship is on its way'}; crews work around the clock.`);
    advance(months);
    finalizeLaunch(ctx, result);
    return true;
  });
}
const IMPROVISE_CHANCE_MULT=0.75, IMPROVISE_MONTHS=2;
function improviseRescue(txnId,revision){
  if(!_pendingRescue) return;
  const {ctx}=_pendingRescue;
  const d=state.launchTxn&&state.launchTxn.decision&&state.launchTxn.decision.kind==='rescue'?state.launchTxn.decision:null;
  const chance=(d&&d.data?d.data.chance:rescueChance(ctx.m))*IMPROVISE_CHANCE_MULT;
  const roll=d&&d.data&&Number.isFinite(d.data.roll)?d.data.roll:campaignRandom();
  const result=roll<chance
    ? {rescueResolved:true,outcomeOverride:'rescued',story:`Mission Control talked the crew through a jury-rigged return with what was aboard — they made it home.`}
    : {rescueResolved:true,outcomeOverride:'strand',story:`a jury-rigged return was tried with what was aboard, and it wasn't enough — the crew was lost.`};
  return runLaunchMutationGroup(()=>{
    if(state.launchTxn){ const selected=selectLaunchDecision('rescue','improvise',txnId,revision,result); if(!selected.ok||selected.replay) return false; }
    _pendingRescue=null; hideModal();
    log('note',`${ctx.m.name}: ${directorName(ctx.m)} is improvising a return with what the crew has aboard.`);
    advance(IMPROVISE_MONTHS);
    finalizeLaunch(ctx, result);
    return true;
  });
}
function abandonRescue(txnId,revision){
  if(!_pendingRescue) return;
  const {ctx, ops}=_pendingRescue;
  const result=Object.assign({},ops||{},{rescueResolved:true});
  if(state.launchTxn){ const selected=selectLaunchDecision('rescue','abandon',txnId,revision,result); if(!selected.ok||selected.replay) return; }
  _pendingRescue=null; hideModal();
  finalizeLaunch(ctx, result);
}

/* ---------- #20 slice 4: pre-flight rehearsal & readiness ---------- */
// A test campaign buys down hardware reliability; a rehearsal buys down OPERATIONS risk —
// rehearsing contingencies cuts the in-flight anomaly chance (slice 2) for a cost + a month.
// The readiness readout is the "tools" layer: weather GO odds, anomaly risk, and rescue odds.
const REHEARSAL_ANOMALY_MULT=0.4; // a rehearsed flight runs anomalies at 40% of the base chance
const REHEARSAL_MONTHS=1;
function rehearsalCost(m){ return Math.max(1, Math.round((m.payout||10)*0.15)); }
function toggleRehearsal(){ if(!guardOrdinaryAction('Mission rehearsal planning')) return false; state.rehearsal=!state.rehearsal; render(); }
function flightReadiness(m){
  const wTotal=WEATHER_CONDITIONS.reduce((a,c)=>a+c.weight,0);
  const goPct=Math.round((WEATHER_CONDITIONS.find(c=>c.id==='go').weight/wTotal)*100);
  const crewed=m.crew>0, ctx={m,crewed};
  const eligible=MISSION_ANOMALIES.some(a=>{ try{ return a.when(ctx)&&a.options(ctx).length>0; }catch(e){ return false; } });
  const anomaly=eligible?Math.min(0.99, (ANOMALY_CHANCE_BASE+(crewed?0.06:0)+(m.profile?0.06:0))*(1-ctrlAnomScore()*CTRL_ANOMALY_CUT_MAX)):0;
  return {goPct, anomaly, anomalyRehearsed:Math.min(0.99, anomaly*REHEARSAL_ANOMALY_MULT),
          crewed, rescue:crewed?rescueChance(m):null};
}
function rehearsalHTML(m){
  const on=!!state.rehearsal, cost=rehearsalCost(m), rd=flightReadiness(m);
  const anomTxt=rd.anomaly>0
    ? `${Math.round(rd.anomaly*100)}%${on?` → <b style="color:var(--ok)">${Math.round(rd.anomalyRehearsed*100)}%</b> (rehearsed)`:''}`
    : 'none likely for this profile';
  return `<div class="mission-tag" style="margin-top:8px">Mission readiness & rehearsal</div>
    <div style="font-size:12px;line-height:1.8;margin:4px 0;color:var(--muted)">
      <div>Weather GO odds: <b style="color:var(--ink)">${rd.goPct}%</b> <span class="dim">(else a launch-day go/no-go call)</span></div>
      <div>In-flight anomaly risk: <b style="color:var(--ink)">${anomTxt}</b></div>
      ${rd.crewed?`<div>Deep-space rescue odds if stranded: <b style="color:var(--ink)">${Math.round(rd.rescue*100)}%</b></div>`:''}
    </div>
    <button class="btn" style="font-size:12px;padding:4px 10px;${on?'border-color:var(--ok);color:var(--ok)':''}" onclick="toggleRehearsal()">${on?'✓ Rehearsal ON':'Rehearsal OFF'}</button>
    <span class="dim" style="font-size:12px;margin-left:8px">Rehearse contingencies — ${fM(cost)} · +${REHEARSAL_MONTHS} mo · anomaly risk × ${REHEARSAL_ANOMALY_MULT}.</span>`;
}

/* ---------- launch ---------- */
function canLaunch(v,m,sim,prebuilt,frozenDockingBuild){
  if(!prebuilt){ const no=freeWhy(m); if(no) return {ok:false,why:no,reason:'CAPSULE'}; } // OV-X1
  if(!prebuilt){ const why=coverWhy(m); if(why) return {ok:false,why,reason:'CARGO_TOO_BIG'}; } // OV-W5b: a finished rocket fitted when it was ordered
  if(m.stationVisit&&m.stationVisit.kind==='crew_rotation'){
    const crewId=state.assignedAstronaut;
    if(!crewId||!staffRecord(crewId)) return {ok:false,why:'Assign the replacement astronaut who will fly to the station.'};
    if(stationCrewAssigned(crewId)||stationVisitorCrewAssigned(crewId)) return {ok:false,why:'That astronaut is already at a station; assign an available replacement.'};
  }
  if(m.tanker){
    if(v.totalDv < m.reqDv) return {ok:false,why:'Δv shortfall — this design can\'t reach LEO to deliver propellant.'};
    if(v.twr<=1.0) return {ok:false,why:'Thrust-to-weight ≤ 1 — it will not leave the pad.'};
  }else if(m.profile){
    const pw=powerViable(m); if(!pw.ok) return {ok:false,why:pw.why};
    if(!sim||!sim.ok){ const dry=sim&&sim.legs.find(l=>!l.pass), home=dry&&dry.local; return {ok:false,why:'A mission leg falls short — size the launch vehicle and transfer stage for every burn.'+(home?' '+localFuelText(home):'')}; }
    if((state.depotUse||0) > state.depot) return {ok:false,why:`Depot only holds ${state.depot.toFixed(1)} t — reduce the depot draw.`};
  }else{
    { const cap=padMassCap();
      if(v.liftoff>cap) return {ok:false,why:`Pad limit — ${v.liftoff.toFixed(0)} t on a ${cap} t pad. The ground can't take this vehicle: research ${padCapNext()} to raise the ceiling.`}; }
    { const need=effectiveReqDv(m);
      if(v.totalDv < need) return {ok:false,why:`Δv shortfall — ${Math.round(v.totalDv).toLocaleString()} of ${need.toLocaleString()} m/s (${Math.round(need-v.totalDv).toLocaleString()} short). Add propellant, engines, or a stage on the bench.`}; }
    if(v.twr<=1.0) return {ok:false,why:'Thrust-to-weight ≤ 1 — it will not leave the pad.'};
  }
  const docking=dockingMissionCapability(m,frozenDockingBuild);
  if(docking.rejections.length) return {ok:false,why:dockingRejectionText(docking),reason:'DOCKING_INCOMPATIBLE',docking};
  if(prebuilt||m.window){ const cr=crewReadiness(m); if(!cr.ok) return {ok:false,why:cr.why,reason:'NO_ASTRONAUT'}; } /* spine step 8: the flight itself needs a trained astronaut */
  const quote=launchCommitmentQuote(m,v,sim,!!prebuilt,frozenDockingBuild);
  if(m.window){
    const cw=state.committedWindow;
    if(!cw||cw.missionId!==m.id) return {ok:false,why:'No launch window committed — pick one from the Launch Window Planner below.'};
    const leadDays=quote.buildDays+quote.preparationDays+quote.launchDays;
    if(absDay()+leadDays>cw.abs) return {ok:false,why:'Too late for the committed window — build time would carry you past it. Cancel and pick a later one.'};
    if(absDay()+leadDays<cw.abs-DAYS_PER_MONTH) return {ok:false,why:`Window not yet open — ${dayToDate(cw.abs)}. Advance time (research keeps progressing) or build closer to launch.`};
  }
  if(!quote.canCommit) return {ok:false,why:quote.rejection.message,reason:quote.rejection.code,quote};
  return {ok:true,quote};
}
function tankerDelivery(){
  // the transfer-stage tank IS the cargo on a tanker run: its propellant is delivered to the depot.
  return state.transfer.prop;
}
function launch(prebuilt,hullId,requestId,validatedQuote){
  if(_pendingLaunch||_pendingLive||_pendingOrbitOps||_pendingSetback||_pendingRivalDisaster) return; // a decision modal owns the flow — no re-entry
  if(vehPopoutOpen) closeVehPopout(); // launching from the pop-out returns to the normal flight flow
  const m=curMission();
  const v=computeVehicle();
  const sim=m.profile?simulateMission(m):null;
  // A ready-hull caller already validated one exact pre-transfer quote. Reuse it:
  // removing the hull before re-quoting would subtract its departing-hangar opex
  // credit a second time. Fresh/window launches still validate here as before.
  const suppliedQuote=!!(prebuilt&&validatedQuote&&validatedQuote.prebuilt&&recordIsJsonSafe(validatedQuote));
  const chk=suppliedQuote?{ok:true,quote:validatedQuote}:canLaunch(v,m,sim,prebuilt);
  if(!chk.ok){ announceAction(chk.why||'Launch unavailable.'); return false; }
  if(prebuilt||m.window) autoAssignCrew(m); /* spine step 8: no astronaut picked → the best flight-ready one commands */
  const quote=chk.quote||launchCommitmentQuote(m,v,sim,!!prebuilt);
  // User request: a fresh (non-prebuilt) commit now builds as a tracked, real-time campaign instead
  // of resolving the whole build+test+launch span in one instant jump — reuses the exact same
  // queue/hangar machinery "Queue this build" already has (progress bar, per-day ticking, hangar
  // landing), just flagged `committed` for clearer log text. Flying from the hangar (prebuilt=true,
  // below) is untouched — that's still a deliberate, separate manual click once it's ready.
  // Window missions (m.window) are excluded on purpose: their build/test timing has to land exactly
  // on the committed transfer-window date (see canLaunch's window checks above), which the generic
  // queue has no notion of — those keep today's exact single-jump behavior.
  if(!prebuilt && !m.window){
    if(buildQueueList().length>=QUEUE_MAX){ log('note','Manufacturing queue is full — cancel or wait for a build to finish before committing another launch.'); return; }
    return !!queueBuild(true,requestId);
  }
  const effectiveRequestId=requestId||`launch:${m.id}:${(state.launchTxnSeq||0)+1}`;
  let tx=state.launchTxn;
  if(!(activeLaunchTransaction()&&tx.requestId===effectiveRequestId&&tx.missionId===m.id&&(tx.hullId||null)===(hullId||null))){
    const begun=beginLaunchTransaction({requestId:effectiveRequestId,source:m.window?'window':'hangar',missionId:m.id,hullId:hullId||null,
      quote,spec:Object.assign(queueSpecSnapshot(m),prebuilt?{}:{fitted:fitFor(m,quote)}),timing:{startedAbs:absDay()}});
    if(!begun.ok) return false;
    if(begun.replay) return true;
    tx=begun.txn;
  }
  if(typeof ordinaryActionsSuspended==='function'&&ordinaryActionsSuspended()&&!(typeof sponsoredLaunchTransaction==='function'&&sponsoredLaunchTransaction(tx))){
    announceAction('Only the exact sponsor-directed return-to-flight article may launch during administration.'); return false;
  }
  _flightResolving=true; // P1 1.2a: hold the arrival pump until this launch fully resolves (released in finish()/on defer)
  _launchMutationDepth++;
  const tl=TEST_LEVELS[state.testLevel];
  const rehMo=state.rehearsal?REHEARSAL_MONTHS:0; // #20 slice 4: rehearsal adds cost + a month of prep
  const buildMo=prebuilt?0:buildMonths(m); // #7 final: a hangar vehicle is already built & paid for
  // #7 sub-assemblies: a non-prebuilt build pulls matching engines from the yard — already paid for
  // (credit cuts the build cost to keep it cost-neutral) and already made (shaves assembly days).
  const draw = prebuilt ? {draw:{},total:0,credit:0,saveDays:0} : ((quote.stock&&quote.stock.engines)||{draw:{},total:0,credit:0,saveDays:0});
  const pdraw = prebuilt ? {draw:{},total:0,credit:0,saveDays:0} : ((quote.stock&&quote.stock.parts)||{draw:{},total:0,credit:0,saveDays:0}); // #7 slice 2: tank/habitat sub-assemblies
  if(!tx.applied.cash){
    const sponsored=typeof sponsoredLaunchTransaction==='function'&&sponsoredLaunchTransaction(tx);
    if(sponsored){
      if(!(typeof sponsorLaunchCashDebit==='function'&&sponsorLaunchCashDebit(tx,quote))){
        _launchMutationDepth=Math.max(0,_launchMutationDepth-1); _flightResolving=false;
        announceAction('The restricted sponsor escrow could not fund this exact launch; no campaign Capital was substituted.');
        return false;
      }
    }else{ state.money-=(quote.buildCost+quote.flightBurn); { const hull=(prebuilt&&prebuilt.hullId)||tx.hullId||''; bookCash(-quote.buildCost,'build',m.name,hull); bookCash(-quote.flightBurn,'flight',m.name,hull); } tx.applied.cash=true; }
  }
  if(!tx.applied.stock){
    if(draw.total>0){ consumeEngineStock(draw.draw); log('note',`Assembly — fitted ${draw.total} pre-built engine${draw.total===1?'':'s'} from the yard (${fM(draw.credit)} pre-paid, ~${draw.saveDays} d faster).`); }
    if(pdraw.total>0){ consumePartStock(pdraw.draw); log('note',`Assembly — fitted ${pdraw.total} pre-built structural component${pdraw.total===1?'':'s'} from the yard (${fM(pdraw.credit)} pre-paid, ~${pdraw.saveDays} d faster).`); }
    tx.applied.stock=true;
  }
  // CE2(b): an extra pad lets a prebuilt rapid flight share this calendar month (cadence); else the launch costs its usual +1 month
  const leadDays = quote.buildDays+quote.preparationDays+quote.launchDays;
  let windowQuality=1;
  if(!tx.applied.time){
    if(m.window){
      windowQuality=state.committedWindow.quality;
      const gap=state.committedWindow.abs-absDay(); // days until the committed window (slice 4b)
      advanceTransactionDays(Math.max(leadDays, gap)); // wait out the rest of the window if build finishes early
      state.committedWindow=null;
    }else{
      advanceTransactionDays(leadDays); // build (complexity-scaled, minus pre-built engines) + launch + test campaign + rehearsal
    }
    tx.applied.time=true; tx.timing.readyAbs=absDay(); tx.timing.windowQuality=windowQuality;
  }else windowQuality=tx.timing.windowQuality==null?1:tx.timing.windowQuality;
  // Window-bound launches still use the immediate build path (they cannot enter the generic
  // queue without losing their committed date), so create their physical article here rather
  // than leaving them as the one class of launch with no serial identity.
  if(!prebuilt && !hullId){ const builtSpec=(tx&&tx.spec)||queueSpecSnapshot(m), old=builtSpec.fitted&&hullById(builtSpec.fitted.refit), refit=old&&old.status==='recovered', builtHull=refit?old:makeHull(builtSpec,'rollout',m); if(refit){ old.status='hangar'; addHullEvent(old,'refurbished',m.id); } recordBuild(builtHull,builtSpec,m,null,round2(quote.buildCost+draw.credit+pdraw.credit)); hullId=builtHull.id; markHullPreparing(hullId); tx.hullId=hullId; tx.applied.ownership=true; }
  // #20 slice 1: launch-day weather go/no-go — the vehicle is built and rolled out
  const wx=tx.draws.weather&&tx.draws.weather.id?plainRecord(tx.draws.weather):rollWeather(m);
  tx.draws.weather=plainRecord(wx);
  _launchMutationDepth=Math.max(0,_launchMutationDepth-1);
  if(wx.adverse){
    _pendingLaunch={m,v,sim,windowQuality,wx,prebuilt,hullId};
    showWeatherModal(m,wx);
    return true;
  }
  proceedLaunch(m,v,sim,windowQuality,0,prebuilt,hullId);
  return true;
}
// P1 slice 1.1: persistent in-flight mission entity model (groundwork).
// A flight is registered for the duration of its cruise. In 1.1 this lifecycle is
// SYNCHRONOUS — registered right before the cruise fast-forward and completed right
// after, within proceedLaunch, never spanning a modal or a save — so activeFlights is
// always empty between turns. That adds no persisted state and is provably byte-identical
// (nothing reads the record yet). Slice 1.2 defers arrival across turns and surfaces
// day-by-day progress (and is where the SAVE_VERSION bump + lazy migration land).
let _flightSeq=0;
function registerFlight(m,crewed,missionDays){
  state.activeFlights=state.activeFlights||[];
  const launchAbs=absDay();
  const rec={
    id:'flt'+(++_flightSeq),
    mission:m.id,
    name:m.name,
    launchAbs,
    arriveAbs:launchAbs+Math.max(0,missionDays),
    phase:'cruise',
    ship:shipLeaving(m), // OV-W5: how it looks
    crew:crewed?(m.crew||0):0,
    marginSnapshot:null // populated in slice 1.4 (cruise telemetry)
  };
  if(m.trip) rec.trip=Object.assign(plainRecord(m.trip),{abs:rec.launchAbs}); /* OV-C5.6: the path it is really on, from the day it really left */
  state.activeFlights.push(rec);
  return rec;
}
function completeFlight(rec){
  if(!rec||!state.activeFlights) return;
  const i=state.activeFlights.indexOf(rec);
  if(i>=0) state.activeFlights.splice(i,1);
}
function isCrewDeployed(id){ return !!id && ((state.activeFlights||[]).some(f=>f&&f.crewId===id)||orbitAssetCrewAssigned(id)); } // deferred transit or a persistent free/docked orbital craft
// P1 1.2a: deferred-arrival plumbing. A long uncrewed cruise resolves on ARRIVAL, not at launch.
const DEFER_CRUISE_DAYS=60; // ≥ this many cruise days ⇒ the flight goes "live" (interplanetary); shorter stays synchronous
let _flightResolving=false;  // true while a launch OR an arrival resolution is mid-flight — blocks the pump from stacking modals
let _launchMutationDepth=0;  // no save boundary may observe a partially applied launch mutation group
// The resolution chain from a built ctx onward (live-call → reserve → anomaly → finalize). Shared by the
// synchronous launch path and deferred arrivals so both reproduce the exact same outcome flow.
function beginResolve(ctx){
  // E1.2 slice A: routine uncrewed reflights are now eligible too (previously the only excluded
  // case) — liveCallFlag's routine-aware threshold is what actually controls how often it fires.
  const flag=ctx.byHand?null:liveCallFlag(ctx.outcome, ctx.routine); // the pilot has made those calls already
  if(flag){ _pendingLive=ctx; ctx.liveFlag=flag; showLiveCallModal(ctx, flag); return; }
  postResolve(ctx);
}
// Resolve one deferred flight that has reached its arrival day. A resolution may open a modal / animation
// and pause; the chain re-pumps from finish() when it completes, so arrivals sequence one at
// a time. Guards prevent reentrancy (a strand/loss calls advance() → advanceDays → here) and modal stacking.
function pumpFlightArrivals(){
  if(_flightResolving) return;
  if(_pendingLive||_pendingReserve||_pendingOrbitOps||_pendingOps||_pendingRescue||_pendingSetback||_pendingLogiMishap||_pendingLaunch||_pendingRivalDisaster) return;
  try{ if($('modal') && !$('modal').classList.contains('hidden')) return; }catch(e){} // a modal is on screen — wait
  const rec=(state.activeFlights||[]).filter(f=>f&&f.deferred&&flightDue(f))
    .sort((a,b)=>finiteRecordNumber(a.arriveAbs)-finiteRecordNumber(b.arriveAbs))[0];
  if(!rec) return;
  if(isOwn(rec)){ _flightResolving=true; try{ ownReaches(rec); }finally{ _flightResolving=false; } return pumpFlightArrivals(); } /* OV-X2a */
  if(rec.kind==='logistics'){ // 2.1: a resupply shipment reaching its destination — top up provisions, no ctx/modal
    const fs=facilityState(rec.facId), def=facilityById(rec.facId);
    if(fs){
      fs.supply=Math.min(supplyMax(rec.facId), (fs.supply!=null?fs.supply:FAC_SUPPLY_MONTHS)+(rec.monthsShipped||0));
      fs.starvedMonths=0;
      log('ok',`${def?def.icon+' '+def.name:'Facility'} resupply shipment arrived — ${facilitySupplyMonths(rec.facId)} months of provisions aboard.`);
    }
    completeFlight(rec); render(); return pumpFlightArrivals();
  }
  if(!rec.ctx){ completeFlight(rec); return pumpFlightArrivals(); } // S1: a corrupt/re-hydrated record without a ctx — drop it, don't crash the arrival
  _flightResolving=true;
  const arrivalTxn=rec.txn
    ? makeLaunchTransactionRecord(Object.assign({},rec.txn,{phase:'settling',source:'arrival',context:launchTransactionContextSnapshot(rec.ctx),decision:null,nextAction:'begin-resolution'}))
    : makeLaunchTransactionRecord({id:'ltx'+(state.launchTxnSeq=(state.launchTxnSeq||0)+1),requestId:`arrival:${rec.id}`,source:'arrival',phase:'settling',missionId:rec.mission,hullId:rec.ctx.hullId||null,context:launchTransactionContextSnapshot(rec.ctx),outcome:rec.ctx.outcome,applied:{ownership:true,cash:true,stock:true,time:true,pad:true,liftoff:true,cruise:true},nextAction:'begin-resolution'});
  state.launchTxn=(typeof markArrivalUnderAdministration==='function')?markArrivalUnderAdministration(arrivalTxn):arrivalTxn;
  completeFlight(rec);
  checkpointLaunchSave();
  if(moonOf(rec)) moonReaches(rec); else beginResolve(rec.ctx);
}
// P1 1.4: cruise telemetry panel — a live read-out of every mission in flight, with an abort verb.
function flightsPanelHTML(){
  const list=(state.activeFlights||[]).filter(f=>f&&f.deferred).sort((a,b)=>(a.arriveAbs||0)-(b.arriveAbs||0));
  if(!list.length) return '<p class="muted" style="font-size:13px">No missions in flight. Long interplanetary cruises appear here while they travel.</p>';
  const now=absDay();
  return list.map(fl=>{
    const eta=(fl.arriveAbs||0)-now, total=(fl.arriveAbs||0)-(fl.launchAbs||0);
    const pct=total>0?Math.min(100,Math.max(0,Math.round((now-(fl.launchAbs||0))/total*100))):0;
    if(fl.kind==='logistics'){ // 2.1: an uncrewed resupply shipment — no crew/Δv telemetry, no recall (a future slice)
      return `<div class="card" style="margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <b style="font-size:14px">📦 ${fl.name||'Resupply'}</b>
          <span class="pill">cargo</span>
        </div>
        <div class="dim" style="font-size:12px;margin:5px 0">Progress ${pct}% · arrival in ${outlinerEtaText(eta)} · ${(fl.monthsShipped||0).toFixed(1)} mo of provisions aboard</div>
        <div style="height:6px;background:var(--panel2);border-radius:3px;overflow:hidden;margin:5px 0"><div style="height:100%;width:${pct}%;background:var(--ignite)"></div></div>
      </div>`;
    }
    if(isOwn(fl)){ const P=moonOf(fl); return `<div class="card" style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:14px">🚀 ${esc(fl.name)}</b><span class="pill">${fl.crew>0?`crew ${fl.crew}`:'uncrewed'}</span></div><div class="dim" style="font-size:12px;margin:5px 0">${moonWhere(P,ocNow())}${P.open||P.short?'':` · home ${dayToDate(fl.arriveAbs)}`}</div><button class="btn" style="font-size:12px;margin-top:2px" onclick="hideModal();moonGoTo('${fl.id}')">Go to it</button></div>`; } /* OV-X2a */
    const ms=fl.marginSnapshot||{};
    const relTxt=ms.rel!=null?`${Math.round(ms.rel*100)}%`:'—';
    const dvTxt=ms.tightDv!=null?`${ms.tightDv} m/s`:'—';
    return `<div class="card" style="margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <b style="font-size:14px">🚀 ${fl.name||'Mission'}</b>
        <span class="pill">${fl.crew>0?`crew ${fl.crew}`:'uncrewed'}</span>
      </div>
      <div class="dim" style="font-size:12px;margin:5px 0">Progress ${pct}% · arrival in ${outlinerEtaText(eta)} · reliability ${relTxt} · tightest Δv margin ${dvTxt}</div>
      <div style="height:6px;background:var(--panel2);border-radius:3px;overflow:hidden;margin:5px 0"><div style="height:100%;width:${pct}%;background:var(--ignite)"></div></div>
      ${moonOf(fl)?`<button class="btn" style="font-size:12px;margin-top:2px" onclick="hideModal();moonGoTo('${fl.id}')">Go to it</button> `:''}<button class="btn ghost" style="font-size:12px;margin-top:2px" onclick="confirmAbortFlight('${fl.id}')">⦻ Recall / abort mission</button>
    </div>`;
  }).join('');
}
function showFlightsModal(){ showModal(`<h2>🛰 Missions in flight</h2>${flightsPanelHTML()}<div style="text-align:right;margin-top:10px"><button class="btn ghost" onclick="hideModal()">Close</button></div>`, true); }

// #115: icon per passive-contract category (satellites, tourism, licensing, military, doctrine)
function catIcon(cat){ return {sat:'🛰', tour:'👨‍🚀', lic:'📜', mil:'🎖', doct:'⚖'}[cat] || '📡'; }
/* ---------- #115 Fleet Registry: unified asset collector ----------
   Returns a normalized list of every trackable asset, grouped by class, each with a one-line status and
   a rich detail payload. Pure data — no DOM — so it's headless-testable independent of rendering. The
   detail objects are plain field maps; render.js turns them into the accordion. Slice 1 covers the
   classes with real existing state: in-flight vehicles, in-flight logistics, facilities, depot, and the
   space-telescope program. (Standing-ops/"satellites" and the crew roster are slice 2.)
   Status-line design: each class shows its single most decision-relevant stat — the thing that, left
   unattended, ends the asset. Flights: ETA. Facilities: whichever of condition/supply/crew is most at
   risk. Depot: tonnage. Telescope: health or term, whichever is closer to failing. */
function assetRegistryGroups(){
  const now=absDay(), groups=[];
  const flights=(state.activeFlights||[]).filter(f=>f&&f.deferred);

  // #116-A: satellites get their own group -- they're payloads with a different decision-relevant
  // stat (remaining life) than crewed/dockable spacecraft (docking state), and mixing them would
  // bury a dying satellite among tugs and capsules.
  const orbital=orbitAssetList().filter(a=>a&&a.kind!=='satellite').slice().sort((a,b)=>(b.createdAbs||0)-(a.createdAbs||0));
  const sats=satelliteList().slice().sort((a,b)=>(a.health||0)-(b.health||0)); // most degraded first: the one that needs attention
  if(sats.length) groups.push({key:'satellites',label:'Satellites',icon:'🛰',items:sats.map(sat=>{
    const pct=Math.round((sat.health||0)*100), daysLeft=Math.max(0,Math.round((sat.health||0)*SATELLITE_LIFE_DAYS));
    const snap=sat.vehicleSnapshot||{};
    return {id:sat.id,icon:'🛰',name:sat.name,
      status:sat.status==='retired'?'defunct · end of life':`${pct}% health · ~${fmtTimeLeft(daysLeft/DAYS_PER_MONTH)} of design life`,
      detail:{'Status':sat.status==='retired'?'defunct':'operational','Health':pct+'%',
        'Remaining design life':sat.status==='retired'?'—':fmtTimeLeft(daysLeft/DAYS_PER_MONTH),
        'Orbit':`${sat.orbit.band} · ${sat.orbit.inclination.toFixed(1)}°`,
        'Deployed':dayToDate(sat.createdAbs||0),
        'Contract':snap.contractId||'—',
        'Servicing port':(sat.interfaces||[]).length?'available':'none'},action:{label:'Watch it',fn:`openOrbit('${sat.id}')`}};
  })});
  { const own=craftRegistry(); if(own) groups.push(own); }
  if(orbital.length) groups.push({key:'orbit-assets',label:'Spacecraft in orbit',icon:'◈',items:orbital.map(asset=>{
    const hull=hullById(asset.hullId), partner=asset.dockedTo&&orbitAssetById(asset.dockedTo), operation=activeOrbitDockOperationForAsset(asset.id);
    const status=ownTrip(asset)?moonWhere(moonOf(ownTrip(asset)),now*OC_DAY+(state.orbitSec||0)).toLowerCase():asset.status==='free'?`free · ${asset.orbit.band} orbit`:asset.status==='reserved'?(operation?'stationkeeping':'target reserved'):asset.status==='docked'?`docked to ${partner?partner.name:asset.dockedTo}`:'soft captured';
    return {id:asset.id,icon:asset.kind==='capsule'?'◉':asset.kind==='pod'?'◇':'◈',name:asset.name,status,
      detail:{'Kind':orbitAssetKindLabel(asset.kind),'Hull':hull?hull.serial:asset.hullId,'Location':ownTrip(asset)?moonWhere(moonOf(ownTrip(asset)),ocNow()):`${asset.bodyId} · ${asset.orbit.band} orbit · ${asset.orbit.inclination.toFixed(1)}°`,'Docking state':operation?operation.phase.replace('_',' '):asset.status,'Linked craft':partner?partner.name:'—','Rendezvous reserve':`${asset.resources.rendezvousDv} m/s`,'Propellant':`${asset.resources.fuel.toFixed(1)} t`},
      action:{label:'Manage orbital craft',fn:`showOrbitAssetOperations('${asset.id}')`}};
  })});

  const activeHulls=hullList().filter(h=>h&&['hangar','preparing','recovered','in-flight','docked'].includes(h.status));
  if(activeHulls.length) groups.push({key:'hulls',label:'Launch vehicles',icon:'🚀',items:activeHulls.sort((a,b)=>(b.builtAbs||0)-(a.builtAbs||0)).map(h=>({
    id:h.id,icon:'🚀',name:h.serial+(h.familyName?' · '+h.familyName:''),
    status:h.status==='hangar'?'ready in hangar':h.status==='preparing'?'assigned to launch preparation':h.status==='recovered'?`recovered · ${h.flights||0} flight${(h.flights||0)===1?'':'s'}`:h.status==='docked'?'docked at station':'in flight',
    detail:{'Serial':h.serial,'Family':h.familyName||'untracked','Status':h.status,'Flights':String(h.flights||0),'Reuse count':String(h.reuseCount||0),'Recovery hardware':h.recoveryFitted?'fitted':'none'},
    action:{label:'Open its record',fn:`openFleet('rocket','${h.id}')`}
  }))});

  // --- In flight: crewed/uncrewed missions ---
  const missionFlights=flights.filter(f=>f.kind!=='logistics').sort((a,b)=>(a.arriveAbs||0)-(b.arriveAbs||0));
  if(missionFlights.length){
    groups.push({ key:'flights', label:'In flight', icon:'🚀', items:missionFlights.map(fl=>{
      const eta=(fl.arriveAbs||0)-now, total=(fl.arriveAbs||0)-(fl.launchAbs||0);
      const pct=total>0?Math.min(100,Math.max(0,Math.round((now-(fl.launchAbs||0))/total*100))):0;
      const ms=fl.marginSnapshot||{};
      const bodyId=missionBody(fl.mission);
      const detail={
        'Progress': pct+'%',
        'Arrival': outlinerEtaText(eta),
        'Crew': fl.crew>0?String(fl.crew):'uncrewed',
        'Reliability (at launch)': ms.rel!=null?Math.round(ms.rel*100)+'%':'—',
        'Tightest Δv margin': ms.tightDv!=null?ms.tightDv+' m/s':'—',
      };
      if(bodyId && bodyId!=='earth'){
        const lag=lightLagMinutes(bodyId,false);
        if(lag!=null) detail['Signal delay (one-way, closest)']=lag<1?Math.round(lag*60)+' s':(lag<90?lag.toFixed(1)+' min':(lag/60).toFixed(1)+' hr');
        const cj=nextConjunction(bodyId);
        if(cj&&cj.inBlackout) detail['Comms']=`solar conjunction blackout · ~${cj.daysRemaining}d`;
      }
      return { id:fl.id, icon:'🚀', name:fl.name||'Mission',
        status:`${pct}% · ETA ${outlinerEtaText(eta)}${fl.crew>0?` · crew ${fl.crew}`:''}`,
        pct, detail, action:{label:'⦻ Recall / abort', fn:`confirmAbortFlight('${fl.id}')`} };
    })});
  }

  // --- In flight: logistics/resupply ---
  const logi=flights.filter(f=>f.kind==='logistics').sort((a,b)=>(a.arriveAbs||0)-(b.arriveAbs||0));
  if(logi.length){
    groups.push({ key:'logistics', label:'Resupply in transit', icon:'📦', items:logi.map(fl=>{
      const eta=(fl.arriveAbs||0)-now, total=(fl.arriveAbs||0)-(fl.launchAbs||0);
      const pct=total>0?Math.min(100,Math.max(0,Math.round((now-(fl.launchAbs||0))/total*100))):0;
      const destDef=fl.facId?facilityById(fl.facId):null;
      return { id:fl.id, icon:'📦', name:fl.name||'Resupply',
        status:`${pct}% · ETA ${outlinerEtaText(eta)}`,
        pct, detail:{
          'Progress': pct+'%',
          'Arrival': outlinerEtaText(eta),
          'Destination': destDef?destDef.name:(fl.facId||'—'),
          'Provisions aboard': (fl.monthsShipped||0).toFixed(1)+' mo',
        } };
    })});
  }

  // --- Bases & stations ---
  const facIds=Object.keys(state.facilities||{}).filter(id=>facilityBuilt(id));
  if(facIds.length){
    groups.push({ key:'facilities', label:'Bases & stations', icon:'🏗', items:facIds.map(id=>{
      const def=facilityById(id), fs=facilityState(id);
      const pr=facilityProduction(def, fs);
      const down=gearList(id).filter(g=>g.left<=0).length, danger=stationWarnings(fs,def.body).find(w=>w.bad);
      const supply=facilitySupplyMonths(id);
      const crew=pr.crew||{cap:0,req:0};
      const bodyName=(BODIES.find(b=>b.id===def.body)||{}).name||def.body;
      // status line = the most at-risk of the three failure modes, else healthy output
      let status;
      if(supply<=2) status=`⚠ supply ${supply} mo`;
      else if(danger||down) status=`⚠ ${danger?danger.text:`${down} broken part${down===1?'':'s'}`}`;
      else if(crew.req>crew.cap) status=`⚠ under-crewed ${crew.cap}/${crew.req}`;
      else status=`${def.modules||fs.modules||1} mod · +${fM(pr.income)}/mo`;
      const visitorCount=stationOps(fs).dockedVisitors.length;
      return { id, icon:def.icon||'🏗', name:def.name,
        status, detail:{
          'Location': bodyName,
          'Modules': String(pr.modules),
          'Worn out': down?`${down} part${down===1?'':'s'}`:'nothing', 'Spares': `${fs.spares} of ${stationFacts(fs,def.body).crates} crates`,
          'Supply remaining': supply+' mo',
          'Crew': crew.req>0?`${crew.cap}/${crew.req}`:'none needed',
          'Income': '+'+fM(pr.income)+'/mo',
          'Fuel': pr.fuel>0?'+'+pr.fuel.toFixed(1)+' t/mo':'—',
          'Science': pr.sci>0?'+'+pr.sci.toFixed(1)+'/mo':'—',
          'Power balance': (pr.powerNet>=0?'+':'')+pr.powerNet+' kW',
          'Docked visitors':String(visitorCount),
        }, action:visitorCount?{label:'Manage docked visitors',fn:`showStationVisitorOperations('${id}')`}:null };
    })});
  }

  // --- LEO propellant depot ---
  if((state.depot||0)>0.05){
    const t=round2(state.depot);
    groups.push({ key:'depot', label:'Propellant depot', icon:'⛽', items:[{
      id:'depot', icon:'⛽', name:'LEO Propellant Depot',
      status:`${t.toFixed(1)} t held`,
      detail:{ 'Location':'Low Earth orbit', 'Propellant held':t.toFixed(1)+' t',
        'Holding cost':stationServiceTier()>=3?'free — Orbital Depot':fM(round2(EMPIRE_DEPOT_OPEX*t))+'/mo', 'Note':'Boil-off + station-keeping priced into the holding cost.' } }] });
  }

  // --- Science program / space telescope ---
  const sp=state.scienceProgram;
  if(sp){
    const h=Math.round(sp.health);
    groups.push({ key:'programs', label:'Standing programs', icon:'🔭', items:[{
      id:'telescope', icon:'🔭', name:'Orbital Observatory',
      status:`${h}% health · ${sp.monthsLeft} mo left`,
      detail:{ 'Instrument health':h+'%', 'Term remaining':sp.monthsLeft+' mo',
        'Science output':'+'+sp.sciPerMonth+'/mo' } }] });
  }

  // --- Standing operations (passive contracts — "satellites" & other retainers, option A) ---
  const pcs=(state.passiveContracts||[]);
  if(pcs.length){
    groups.push({ key:'standing', label:'Standing operations', icon:'📡', items:pcs.map((cn,i)=>{
      const d=passiveDef(cn.id);
      const disp=d?passiveContractDisplay(d):null;
      const catName=(d&&PASSIVE_CATS[d.cat])||'Operations';
      const near=cn.monthsLeft<=3;
      return { id:'standing_'+cn.id+'_'+i, icon:d?catIcon(d.cat):'📡', name:disp?disp.name:cn.id,
        status:`+${fM(cn.income)}/mo · ${cn.monthsLeft} mo left${near?' ⚠':''}`,
        detail:{ 'Category':catName, 'Income':'+'+fM(cn.income)+'/mo', 'Term remaining':cn.monthsLeft+' mo',
          'Note': (disp&&disp.blurb)? disp.blurb : 'A standing retainer — recurring revenue, no per-object telemetry tracked.' } };
    })});
  }

  // --- Astronaut roster (who is where) ---
  const astros=(state.staff||[]).filter(s=>roleOf(s.id)==='astro');
  if(astros.length){
    groups.push({ key:'crew', label:'Astronaut corps', icon:'🧑‍🚀', items:astros.map(s=>{
      const p=personById(s.id); const nm=(p&&p.name)||s.id;
      let where='available', whereDetail='On the ground, available for assignment.';
      if(isCrewDeployed(s.id)){
        const fl=(state.activeFlights||[]).find(f=>f&&f.crewId===s.id);
        const asset=orbitAssetList().find(item=>item&&item.crewId===s.id);
        where=asset?'in orbit':'in flight'; whereDetail=asset?`Aboard ${asset.name}${ownTrip(asset)?', on its way':` in ${asset.orbit.band} orbit`}.`:(fl?`Aboard ${fl.name||'a mission'} in cruise.`:'Aboard an active mission.');
      } else {
        const facId=Object.keys(state.facilities||{}).find(fid=>stationCrewIds(facilityState(fid)).includes(s.id));
        if(facId){ const def=facilityById(facId); where='on station'; whereDetail=`Stationed at ${def?def.name:facId}.`; }
      }
      const dose=s.dose;
      const detail={ 'Status':whereDetail, 'Flights flown':String(astronautFlights(s.id).length) };
      if(dose!=null) detail['Career radiation dose']=Math.round(dose)+' units';
      return { id:'crew_'+s.id, icon:'🧑‍🚀', name:nm,
        status:where, detail };
    })});
  }

  return groups;
}
function assetRegistryCount(){ return assetRegistryGroups().reduce((a,g)=>a+g.items.length,0); }

function confirmAbortFlight(id){
  const rec=(state.activeFlights||[]).find(f=>f&&f.id===id); if(!rec) return;
  const fitted=hullRecoveryFitted(rec.ctx&&rec.ctx.hullId);
  showModal(`<h2>Recall ${rec.name||'the mission'}?</h2>
    <p class="muted" style="font-size:13px">Abort the mission in cruise. ${rec.crew>0?'The crew-return system will bring the crew home. ':''}${fitted?'Fitted recovery hardware can return the vehicle.':'The launch vehicle has no fitted recovery system and will be expended.'} The objective is forfeit and the flight's costs are sunk — a reputation dent applies.</p>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn" onclick="abortFlight('${id}')" style="flex:1">Recall the mission</button>
      <button class="btn ghost" onclick="showFlightsModal()" style="flex:1">Keep flying</button>
    </div>`);
}
function abortFlight(id){
  const rec=(state.activeFlights||[]).find(f=>f&&f.id===id); if(!rec||!rec.ctx||isOwn(rec)){ hideModal(); return; }
  if(activeLaunchTransaction()){ announceAction(`Launch ${state.launchTxn.id} already owns Mission Control; finish it before recalling another flight.`); return false; }
  hideModal();
  const recallTxn=rec.txn
    ? makeLaunchTransactionRecord(Object.assign({},rec.txn,{phase:'settling',source:'recall',context:launchTransactionContextSnapshot(rec.ctx),decision:null,nextAction:'resolve-recall'}))
    : makeLaunchTransactionRecord({id:'ltx'+(state.launchTxnSeq=(state.launchTxnSeq||0)+1),requestId:`recall:${rec.id}`,source:'recall',phase:'settling',missionId:rec.mission,hullId:rec.ctx.hullId||null,context:launchTransactionContextSnapshot(rec.ctx),outcome:rec.ctx.outcome,applied:{ownership:true,cash:true,stock:true,time:true,pad:true,liftoff:true,cruise:true},nextAction:'resolve-recall'});
  state.launchTxn=recallTxn;
  state.launchTxn.resolution=Object.assign({},state.launchTxn.resolution||{},{command:'cruise-recall',stage:'cruise'});
  completeFlight(rec);
  checkpointLaunchSave();
  _flightResolving=true; // hold the pump; finalize's finish() releases it and resolves the next arrival
  const fitted=hullRecoveryFitted(rec.ctx.hullId);
  finalizeLaunch(rec.ctx, {outcomeOverride:'scrub', log:`mission recalled in cruise — ${rec.crew>0?'crew returned safely; ':''}${fitted?'fitted recovery hardware returned the vehicle':'the launch vehicle was expended'}; the objective is forfeit.`});
  return true;
}
function proceedLaunch(m,v,sim,windowQuality,weatherPenalty,prebuilt,hullId){
  const tx=state.launchTxn&&state.launchTxn.missionId===m.id?state.launchTxn:null;
  if(tx&&tx.applied.liftoff){ announceAction(`Launch transaction ${tx.id} has already crossed liftoff; replay ignored.`); return false; }
  _launchMutationDepth++;
  checkpointLaunchTransaction('liftoff','resolve-outcome');
  _liftoffArmed=animEnabled; // arm the iso-view liftoff lead-in for this interactive launch (headless never arms)
  const tl=TEST_LEVELS[state.testLevel];
  if(tx&&!tx.applied.pad){ recordPadLaunch(); tx.applied.pad=true; }
  else if(!tx) recordPadLaunch();
  if(tx) markHullLaunched(hullId,m.id,tx.id);
  else markHullLaunched(hullId,m.id);
  const sky=_sky||{kind:'go',seed:skySeed(m)}; _sky=null; /* OV-P3c: the wind it goes into */
  state.flights++;
  state.lastFlightAbs=absMonth(); // economy tension: windfall events require recent activity
  if(!prebuilt){ // #7 final: a hangar vehicle already registered its cadence load + materials when it was queued
    // #7 slice 5: log this build into the cadence buffer (units are the assembly load), then prune the window
    state.recentBuilds=state.recentBuilds||[];
    state.recentBuilds.push({at:absMonth(), units:vehicleUnits(m)});
    const _cutoff=absMonth()-CADENCE_WINDOW;
    state.recentBuilds=state.recentBuilds.filter(r=>r&&r.at>_cutoff);
  }
  const flightExpense=(prebuilt?0:v.buildCost)+v.launchCost+tl.cost+(state.rehearsal?rehearsalCost(m):0); // #18: this flight's outlay for the ops ledger
  const routine=!!state.completed[m.id];
  const crewed=m.crew>0;
  const docking=dockingMissionCapability(m,tx&&tx.spec&&tx.spec.docking);
  // M16: subsystem-based reliability — which subsystem (if any) fails decides the story
  const team=freezeFlightTeam(m,tx); _flightTeamLive=team; /* Phase 5 */
  const outcome=tx&&tx.outcome?plainRecord(tx.outcome):resolveFlight(m,v,sim,crewed,weatherPenalty,docking,sky); // outcome locks at launch-time tech and frozen docking fitment
  if(staticFixFor(m)){ state.staticFixBonus=0; state.staticFixEng=null; }
  consumeSubsysTestCredits(m,v,sim,crewed); /* Phase 2: an integrated-test credit is spent by each real flight that flies its subsystem */
  // Time Granularity slice 4: the flight now occupies its REAL calendar duration — the cruise/ops days.
  // Early/suborbital missions are days:0 (early game provably unchanged); deep missions become major
  // time commitments (overhead, R&D, rivals, facilities all advance during the mission). Intentional
  // payoff of daily time. If the long cruise bankrupts the company, the gameOver modal is already up.
  const ctx={m,v,sim,windowQuality,flightExpense,routine,crewed,outcome,team,capsule:crewed?plainRecord(capsuleOf(m)):null,rehearsed:!!state.rehearsal,docking:plainRecord(docking),
             depotUse:state.depotUse||0,assembleOrbit:!!state.assembleOrbit,localFuel:localFuelUsed(sim), /* OV-C7.3 */
             transactionId:tx&&tx.id||null, famId:(activeFamily(m)||{}).id||null, maiden:maidenEligible(m), hullId:hullId||null,
             crewId:crewed?state.assignedAstronaut:null, ab:crewed?astroBonus():{rel:0,payoutMult:1}}; // 1.2b/S1: snapshot crew + bonus at launch; store famId (not the object) so a mid-cruise save round-trips cleanly
  if(hullRecoveryFitted(hullId)) ctx.stageHome=backOfFlight(m,v,outcome); // OV-E7b: settled as it leaves
  recordLiftoff(m,tx,hullId,ctx);
  (state.flownArchs=state.flownArchs||{})[designArchKey(hardwareConfig(state,m))]=true; // after ctx froze its maiden status
  if(tx){
    tx.outcome=plainRecord(outcome); tx.draws.outcome=plainRecord(outcome); tx.context=mergedLaunchTransactionContext(tx,ctx);
    tx.resolution={command:'nominal',stage:'liftoff',liftoffOccurred:true,vehicleRecoveryFitted:hullRecoveryFitted(hullId),
      crewCapsuleFitted:!!(state.research.crew_capsule||crewed),launchEscapeFitted:!!state.research.launch_escape,
      vehicleDisposition:'in-flight',crewDisposition:crewed?'aboard':'not-applicable',recoveryMethod:null};
    tx.applied.liftoff=true; tx.nextAction='begin-resolution';
  }
  _launchMutationDepth=Math.max(0,_launchMutationDepth-1);
  if(holdOnPad(ctx)) return true; // OV-P3b: on the pad until somebody launches it
  return continueLaunch(ctx);
}
/* The rest of a launch, once the rocket has gone: by the autopilot, or by hand and then with what came of it in ctx.outcome. */
function continueLaunch(ctx){
  const {m,sim,crewed,outcome}=ctx, tx=state.launchTxn&&state.launchTxn.id===ctx.transactionId?state.launchTxn:null, missionDays=ctx.byHand&&endedInClimb(outcome)||farTrip(m)&&!ctx.moonless||m.free?0:Math.round(m.days||0); /* OV-W4: a flight to the Moon or Mars takes its days out there */
  // P1 1.2a/1.2b: a long interplanetary cruise (crewed or not) becomes a live flight. The outcome is already
  // locked (resolved above at launch-time tech); it is APPLIED on arrival as the player runs the clock, via
  // pumpFlightArrivals() — instead of one fast-forward. Short flights stay fully synchronous (byte-identical).
  // One-flight bench settings are consumed here at launch, since finalize (which normally resets them) is deferred.
  if(missionDays>=DEFER_CRUISE_DAYS){
    const rec=registerFlight(m,crewed,missionDays); rec.deferred=true; rec.ctx=ctx; rec.crewId=ctx.crewId||null;
    rec.marginSnapshot={ rel:(outcome&&outcome.rel!=null)?(outcome.shown||outcome).rel:null, tightDv:(sim&&sim.legs)?(()=>{let mn=Infinity;for(const l of sim.legs){if(l&&l.cap!=null&&l.dv!=null){const s=l.cap-l.dv;if(s<mn)mn=s;}}return isFinite(mn)?Math.round(mn):null;})():null }; // 1.4: cruise telemetry — reliability + tightest Δv margin, snapshotted at launch
    state.testLevel=0; state.rehearsal=false; state.depotUse=0; state.assembleOrbit=false;
    if(ctx.crewId) state.assignedAstronaut=null; // 1.2b: crew is committed to this flight — free the live slot so another concurrent mission can crew up
    if(tx){ tx.phase='cruise'; tx.nextAction='await-arrival'; tx.applied.cruise=true; rec.txn=plainRecord(tx); state.launchTxn=null; checkpointLaunchSave(); }
    _liftoffArmed=false; // a deferred cruise resolves on arrival (turns later) — no liftoff lead-in when it lands
    log('note',`${m.name}: departed — arrival in ~${Math.round(missionDays/30)} mo (${missionDays} d).${ctx.crewId?` Crew of ${m.crew} aboard.`:''} The cruise plays out as you run the clock; the outcome lands on arrival.`);
    // Slice B: end the launch-day session with a "cruise begins / ETA" outro card in the overlay, then
    // settle. Animation-off / headless takes the byte-identical synchronous settle below (balance-neutral).
    const settle=()=>{ _flightResolving=false; if(!evaluateTerminalAfterTransaction()){ render(); pumpFlightArrivals(); resumeCampaignNotice(); } }; // release launch-day atomicity; cruise ownership remains durable on the flight
    if(animEnabled){ const spec=buildDepartSpec(m, crewed, missionDays, rec.arriveAbs); spec.physics=handPhysics(ctx)||spec.physics; if(!resumeFlightForDecision(spec,settle)) playMission(spec,settle); }
    else settle();
    return;
  }
  // synchronous path — today's behavior, provably byte-identical
  const _flight=registerFlight(m,crewed,missionDays); // the flight is "in cruise" for this span
  if(missionDays>=1){ advanceDays(missionDays); }
  completeFlight(_flight);
  if(tx){ tx.phase='settling'; tx.nextAction='begin-resolution'; checkpointLaunchSave(); }
  beginResolve(ctx);
  return true;
}
// the post-resolve flow shared by the headless path and the live-call's "press on".
function postResolve(ctx){
  // CE5(c): a drifting deep-phase subsystem on a flight carrying reserve margin → a bank/spend call.
  // E1.2 slice A: routine reflights are now eligible too (see deepCallFlag's routine-aware threshold);
  // Playback only selects the presentation once policy has been applied.
  const dflag=deepCallFlag(ctx.outcome, ctx.sim, ctx.routine);
  if(dflag){ _pendingReserve=ctx; ctx.deepFlag=dflag; showReserveModal(ctx, dflag); return; }
  if(!ctx.m.profile && (ctx.m.reqDv||0)>=9000 && (ctx.outcome.kind==='success'||ctx.outcome.kind==='partial')){
    showOrbitalManeuverDecision(ctx); return;
  }
  maybeAnomaly(ctx);
}
// an in-flight anomaly may still fire on a flight that reaches its operational phase, else apply the outcome.
function maybeAnomaly(ctx, priorOps){
  const {outcome}=ctx;
  // #20 slice 2: an in-flight anomaly can occur once the mission reaches its operational phase
  if(outcome.kind==='success'||outcome.kind==='partial'){
    const ev=rollMissionEvents(ctx);
    if(ev){ ctx._priorOrbitOps=priorOps||null; _pendingOps=ctx; showAnomalyModal(ev,ctx); return; }
  }
  finalizeLaunch(ctx,priorOps||null);
}
// Slice B: build the purely-visual spec for a deferred departure's "cruise begins" outro card. Mirrors the
// finalizeLaunch flight spec (same vehicle geometry / livery / rng shape, so the pad + ascent render exactly
// as a normal launch does) but is ALWAYS shown as a clean successful launch — the real, resolved-at-launch
// outcome is a spoiler that lands on arrival, not here. Carries mode:'depart' + the ETA fields the card reads.
function buildDepartSpec(m, crewed, transitDays, etaAbs){
  const rnd=()=>Math.random();
  return { title:m.name, crewed, crew:crewed?(m.crew||0):0, success:true, failPhase:null, comeback:comebackMark(state.launchTxn&&state.launchTxn.id),
    mode:'depart', transitDays, etaAbs, destName:m.name,
    stages: state.stages.map(s=>({prop:s.prop,count:s.count,dia:s.dia,eng:s.eng})), livery:curLivery(), outside:state.outside, craft:craftOf(m)||modCargo(m), ...vehicleExtras(m),
    boosters: boosterSpec(),
    transferProp: (rideStage(m)||{prop:0}).prop,
    transferEng: (rideStage(m)||{eng:''}).eng,
    recovering: recoveryActive(m)&&(backRead(m)||{ok:true}).ok,
    hasCapsule: !!(state.research.crew_capsule || crewed),
    isCislunar: !!m.profile, isOrbital: (!m.profile && m.reqDv>=9000),
    reqDv: m.reqDv||9400, physics:flightPhysicsSpec(m,null,flownBy(state.launchTxn&&state.launchTxn.outcome)),
    night: rnd()<nightLaunchChance(), // #38: era-scaled chance of a night launch (visuals only)
    rng: { wind:(rnd()-0.5)*0.9, windFreq:1.4+rnd()*1.6, windPhase:rnd()*6.283,
           pitchJitter:(rnd()-0.5)*0.16, sep:state.stages.map(()=>(rnd()-0.5)*0.06),
           apogee:0.86+rnd()*0.28, bow:(rnd()-0.5)*0.9 } };
}
function resolvedLaunchDisposition(tx,ctx,outcome){
  const survived=/^(success|partial|scrub)$/.test(outcome&&outcome.kind||'');
  const prior=tx&&tx.resolution||{};
  const recovery=tx&&tx.resolution?!!prior.vehicleRecoveryFitted:hullRecoveryFitted(ctx&&ctx.hullId);
  const home=ctx&&ctx.stageHome, hull=ctx&&hullById(ctx.hullId), back=recovery&&(!home||home.ok)&&!(hull&&hull.back&&hull.back.topple&&!(home&&home.by==='chute')), vehicle=survived?(back?'recovered':'expended'):'lost';
  const earlyLiveAbort=prior.command==='live-abort'&&['pad','ascent','staging'].includes(prior.stage);
  const liveAbortWithoutEscape=ctx&&ctx.crewed&&outcome&&outcome.kind==='scrub'&&earlyLiveAbort&&!prior.launchEscapeFitted;
  const crew=ctx&&ctx.crewed?((/^(loss|strand)$/.test(outcome&&outcome.kind||'')||liveAbortWithoutEscape)?'lost':'safe'):'not-applicable';
  const crewRecovery=crew==='safe'?(earlyLiveAbort?'launch-escape':'capsule'):null;
  return Object.assign({},prior, {vehicleDisposition:vehicle,crewDisposition:crew,
    recoveryMethod:vehicle==='recovered'?(home&&home.by==='chute'?'parachute':'propulsive'):crewRecovery});
}
function finishLaunchTransaction(tx,success,outcome,pendingCelebration){
  if(state&&state.onboarding&&state.onboarding.seen){ state.onboarding.seen.debrief=true; // #4: runs once the debrief is closed (or at once with animation off)
    setTimeout(()=>{ try{ renderCoach(); }catch(e){} },0); } // after this transaction clears, so the checklist ticks without waiting for the next render
  const administrative=!!(tx&&typeof settleAdministrativeArrival==='function'&&settleAdministrativeArrival(tx));
  const sponsored=!!(tx&&typeof settleSponsoredAttempt==='function'&&settleSponsoredAttempt(tx,outcome));
  if(tx){
    tx.phase='resolved'; tx.nextAction=null; tx.applied.terminal=true;
    tx.receipts.resolved={applied:true,atAbs:absDay(),outcome:outcome&&outcome.kind||null};
    const receipt=requestReceipt(tx.requestId);
    if(receipt){ receipt.status='resolved'; receipt.outcome=outcome&&outcome.kind||null; receipt.resolvedAbs=absDay(); }
    if(state.launchTxn&&state.launchTxn.id===tx.id) state.launchTxn=null;
    delegationSettled(); /* OV-C4.5: the player's own bench comes back */
    checkCareer();
  }
  _flightResolving=false;
  checkpointLaunchSave(); // save the released owner before a bankruptcy modal latches state.over
  const terminal=evaluateTerminalAfterTransaction();
  if(!terminal){
    returnResultToHeadquarters();
    _missionPulse=success?'ok':(outcome&&(/^(loss|strand)$/.test(outcome.kind)))?'bad':null;
    if(!flyOnNow) render(); /* OV-W3: the orbit screen covers the page, and draws it again when it closes */
    const reorganizationResult=!!(sponsored&&success&&typeof showReorganizationSuccessModal==='function'&&showReorganizationSuccessModal(pendingCelebration));
    if(pendingCelebration&&!reorganizationResult) pendingCelebration();
    maybeShowHearing(); maybeShowSampleDecision();
    pumpFlightArrivals();
    resumeCampaignNotice();
  }else if(administrative&&!sponsored){
    // Physical settlement remains ordinary. If it opened a durable consequence
    // decision, show that before returning foreground ownership to administration.
    maybeShowHearing(); maybeShowSampleDecision();
    if(typeof completeAdministrativeArrivalForeground==='function') completeAdministrativeArrivalForeground();
  }
  return !terminal;
}
function completePersistedLaunchPresentation(tx){
  if(!tx) return false;
  return finishLaunchTransaction(tx,tx.outcome&&tx.outcome.kind==='success',tx.outcome||{},null);
}
// applies the (possibly anomaly-modified) outcome: money/rep/science, logs, family heritage,
// the ops ledger, and the flight animation. `ops` carries the in-flight decision's effect.
/* OV-X6: something is done for the first time, by a mission or by a ship of your own (goals.js). The one writer of state.completed. Returns the page that celebrates it. */
function firstReached(m,payout,rep,pendingCelebration){
  state.completed[m.id]=true;
  (state.firstDates=state.firstDates||{})[m.id]=absMonth(); // chronicle: when each first happened
  fulfillSpecialIfMatch(m.id); // special contract bonus on a matching first
  fulfillMandateIfMatch(m.id); // mandate bonus if this was the mandated mission, in time
  creditFeats(m); // CE1(b): beating a rival to its goal blunts that rival's momentum
  state.history=state.history||{}; state.history[m.id]=state.year; // #18: record the year for the Home timeline
  if(m.pgm && state.pgmRoyalty<4.5){ state.pgmRoyalty=4.5; log('ok','Platinum-group royalties established — the Belt claim now pays +$4.5M/mo in standing income.'); }
  if(m.id==='first_sat' && !state.won){ state.won=true; pendingCelebration=victory; }
  // KSP-style milestone fanfare for every OTHER first (epoch victories keep their own modals)
  if(!pendingCelebration){ const _pm=payout,_pr=rep; pendingCelebration=()=>showMilestoneModal(m,_pm,_pr); }
  if(m.id==='endurance' && !state.wonM2){ state.wonM2=true; pendingCelebration=victoryM2; }
  if(m.id==='luna_orbit' && !state.wonM3a){ state.wonM3a=true; pendingCelebration=victoryM3a; }
  if(m.id==='luna_landing' && !state.wonM3aii){ state.wonM3aii=true; pendingCelebration=()=>victoryM3aii(m); }
  if(m.id==='mars_orbit' && !state.wonM3b){ state.wonM3b=true; pendingCelebration=()=>victoryM3b(m); }
  checkPrograms(); // program bonuses + ambition capstone + next-objective nudge
  return pendingCelebration;
}
function finalizeLaunch(ctx, ops){
  ops=ops||{};
  const tx=state.launchTxn&&state.launchTxn.missionId===ctx.m.id&&(!ctx.transactionId||state.launchTxn.id===ctx.transactionId)?state.launchTxn:null;
  if(!tx&&ctx.transactionId){
    const receipt=Object.values(state.requestReceipts||{}).find(r=>r&&r.resultId===ctx.transactionId);
    if(receipt&&receipt.status==='resolved') return false;
  }
  if(tx&&tx.applied.outcome) return false;
  let {m,v,sim,windowQuality,flightExpense,routine,crewed,outcome}=ctx;
  if(!routine&&!m.proc&&state.completed[m.id]) routine=ctx.routine=true; // OV-X6: a ship of your own was there first, and a goal pays once
  if(ops.outcomeOverride && ops.outcomeOverride!==outcome.kind)
    outcome=Object.assign({},outcome,{kind:ops.outcomeOverride, story:(ops.story||ops.log||outcome.story)});
  { const o=capsuleReturns(ctx,m,outcome,ops,true); if(o!==outcome) ctx.outcome=outcome=o; } // OV-P4b: a capsule that cannot leave orbit
  if(moonGoes(ctx,ops,outcome,tx)) return; // OV-W4: it is on its way to the Moon, or still out there
  // #20 slice 3: a strand becomes a rescue decision — the crew is alive but can't get home
  if(outcome.kind==='strand' && crewed && ctx.crewId && !ops.rescueResolved){
    _pendingRescue={ctx, ops, outcome}; showRescueModal(ctx, outcome); return;
  }
  if(!ops.landing&&holdForLanding(ctx,ops,outcome)) return; // OV-F3: the last kilometre is flown before anything is paid
  if(!ops.home&&holdForHome(ctx,ops,outcome)) return; // OV-E4: the player flies them home before anything is paid
  outcome=capsuleReturns(ctx,m,outcome,ops); // OV-P4b: and one that does not bring them home
  const _craft=craftArrives(m,outcome,ops,tx,ctx.hullId); outcome=_craft.outcome; ops=_craft.ops; // OV-B3: what the satellite you built can do once it is there
  outcome=rescueWrongOrbit(m,outcome,ops); /* OV-C5.3: a company tug may put a wrong orbit right */
  _launchMutationDepth++;
  const _debriefBefore=debriefSnapshot(); /* one-more-launch debrief: what this flight changed */
  if(tx){
    tx.outcome=plainRecord(outcome);
    // Preserve durable transaction-owner metadata (for example Gate 3's
    // restricted-funding and administrative-arrival tags) when the richer
    // flight context replaces the preparation snapshot at settlement.
    tx.context=mergedLaunchTransactionContext(tx,Object.assign({},ctx,{outcome}));
    if(ctx.stageHome&&handPhysics(ctx)) ctx.stageHome=backOfFlight(m,v,outcome,handPhysics(ctx))||ctx.stageHome; // flown by hand
    tx.resolution=resolvedLaunchDisposition(tx,ctx,outcome);
  }
  if(ops.log) log(/strand|loss|abort/.test(ops.outcomeOverride||'')?'bad':'note', `${m.name}: ${ops.log}`);
  const opsPayoutMult=(ops.payoutMult==null?1:ops.payoutMult);
  const opsRep=ops.repDelta||0;
  const ab=ctx.ab||(crewed?astroBonus():{rel:0,payoutMult:1}); // 1.2b: astronaut bonus snapshotted at launch (deferred crewed flights free the live slot)
  let flightRevenue=0, flightNote=''; const settledDay=absDay();
  const success=outcome.kind==='success';
  noteEarlyLesson(success, outcome.kind); /* P1: a green company's failure makes the next attempt likelier */
  const rel=(outcome.shown||outcome).rel; /* OV-F1: the odds as shown, never the hidden flaw */
  let pendingCelebration=null, failPhase=outcome.failPhase, stationSettlement=null, orbitSettlement=null;
  // E1.5: the per-phase / per-subsystem causal chain for a failed flight, threaded into the failure
  // log lines below as the 4th (detail) arg so hovering the log entry reveals WHY it failed (not just
  // the flavor story). Guarded on .phases — every real resolveFlight AND the dev-forced outcomes carry it.
  // Tier 1.2 widened this from failures to EVERY outcome. phaseBreakdownLines marks the governing
  // subsystem only when one is supplied, so on a clean success (subsystem null) it renders as a plain
  // per-phase reliability breakdown with nothing flagged — exactly the "what were my odds, and where"
  // detail that makes reliability investment legible. Transient/UI-only, never persisted.
  const phaseDetail = outcome.phases ? phaseBreakdownLines((outcome.shown||outcome).phases, outcome.subsystem).join('\n') : null;
  if(success){
    if(m.stationVisit) stationSettlement=settleStationVisit(m,ctx);
    if(m.orbitDeployment) orbitSettlement=settleOrbitAssetDeployment(m,ctx);
    if(m.vehicleDocking) orbitSettlement=settleVehicleDocking(m,ctx);
    personnelMissionEvent(true); // M6: morale boost on success
    state.successes++;
    if(m.crew>0){ state.crewFlown=(state.crewFlown||0)+m.crew; } // chronicle: souls carried
    if(isLeoClassMission(m)) state.leoFlights=(state.leoFlights||0)+1; // P11: the crisis trigger's own counter — the empire's launch history creating its own hazard
    if(m.profile) state.deepFlights=(state.deepFlights||0)+1; // I3: solar-storm crisis's own trigger counter
    creditPartHeritage(tx&&tx.spec||null);
    creditEngineHeritage(tx&&tx.spec||null,m); // the exact launched engines earn heritage, even if the Bench changes during a deferred cruise

    // M14: missions yield science — more for novel, deep, or first-time flights
    let sciGain=m.free?0:Math.max(1, Math.round(((routine||m.proc)?0.3:1)*((m.rep||5)*0.12 + (m.profile?5:1))*sciYieldMult()*doctrineMult('sci'))); // #6b: Science track multiplies mission science yield; CE3(a) Science doctrine boosts it — E1.3: procedural contracts are perpetual filler, not a first, so they get the routine-tier rate too
    if(m.sciYield && !routine && !m.proc) triggerSampleDecision(m, Math.round(m.sciYield*sciYieldMult()*doctrineMult('sci'))); // #81: prestige science missions now offer a bank/sell decision instead of an automatic sci add (first flight only — not farmable on routine reflights, and not on a regenerating procedural offer either)
    state.science=round2((state.science||0)+sciGain);
    // E1.7: flying the Orbital Observatory also stands up a passive science program (steady monthly
    // drip + occasional discovery events) — one slot; re-flying it while one's already running just
    // banks the normal sciGain above, no stacking a second instrument.
    if(m.id==='space_telescope' && !state.scienceProgram){
      state.scienceProgram={monthsLeft:TELESCOPE_TERM, sciPerMonth:TELESCOPE_SCI_BASE, health:100};
      log('ok','🔭 The Orbital Observatory is operational — a standing science program, returning data every month.');
    }
    let payout=(routine?m.payout*reflightPayoutFrac(m):m.payout)*windowQuality*diff().payoutMult*econPayoutMult()*opsPayoutMult*doctrineMult('payout'); // CE3(a): Commercial +, Statecraft/Science −; step 2: re-flights saturate
    if(routine) recordReflight(m);
    if(crewed) payout*=ab.payoutMult; // M6: astronaut payout bonus
    if(!routine && state.scooped[m.id]) payout*=SCOOP_PAYOUT_MULT;
    // P10: first-flight-of-design prestige — fam.flights is still pre-increment here (bumped later
    // at creditFamilySuccess), so ===0 means this vehicle configuration has never flown before. Flying
    // something new (vs. re-flying the same proven design forever) earns a premium — this is the
    // "reward for risk" lever once reliability alone stops being the interesting choice.
    const firstOfDesign=!!ctx.maiden; // OV-C1.4: frozen at liftoff with the exact hardware flown
    if(firstOfDesign) payout*=(1+FIRST_DESIGN_PAYOUT_BONUS);
    if(outcome.flown&&outcome.flown.hit) payout*=(1+AIM_BONUS); // OV-F2: it came down where the ship was waiting
    const rep=Math.max(0,Math.round(((routine?2:m.rep)+opsRep+(firstOfDesign?FIRST_DESIGN_REP_BONUS:0))*doctrineMult('rep')))*(m.free?0:1); // CE3(a): Statecraft lifts reputation gain
    if(!m.free) addSupport(routine?supportDelta('routineSuccess'):clampA(2+(m.rep||5)*0.05,2,10), 'routineSuccess'); // #8: a win lifts public mood, scaled by how big a win
    if(m.tanker){
      const delivered=tankerDelivery();
      state.depot+=delivered;
      payout = 0.4*delivered; // tankers earn by the tonne delivered, not a flat contract fee
      state.money+=payout; bookCash(payout,'payout',m.name,ctx.hullId); state.rep+=rep; flightRevenue=payout;
      log('ok',`${m.name}: SUCCESS. Delivered ${delivered.toFixed(1)} t to the LEO depot (now ${state.depot.toFixed(1)} t). +${fM(payout)}, +${rep} rep, +${sciGain} sci.${nearMissText(outcome.nearMiss)}`, null, phaseDetail);
      flightNote=` (${delivered.toFixed(1)} t to LEO depot)`;
    }else{
      payout=settleAtSite(m,payout); /* OV-C7.3: is anybody there? */
      state.money+=payout; bookCash(payout,'payout',m.name,ctx.hullId); state.rep+=rep; flightRevenue=payout;
      fulfillSpecialIfMatch(m.id); // special contract bonus on a matching routine/repeat flight
      const qTxt = m.window?(windowQuality>1.05?' Favorable window geometry boosted the payload value.':windowQuality<0.92?' A marginal window cut into the payload value.':''):'';
      const scoopTxt = (!routine && state.scooped[m.id]) ? ' (scooped — reduced first-time payout)' : '';
      const firstTxt = firstOfDesign && !m.free ? ` This vehicle's maiden flight — a +${Math.round(FIRST_DESIGN_PAYOUT_BONUS*100)}% prestige premium and +${FIRST_DESIGN_REP_BONUS} rep for flying it new.` : '';
      const crewResult=crewed?(m.stationVisit&&stationSettlement&&stationSettlement.transfer&&stationSettlement.transfer.status==='applied'?' Crew transfer complete.':m.free?` Crew of ${m.crew} in orbit.`:` Crew of ${m.crew} home safe.`):'';
      log('ok',`${m.name}: SUCCESS.${crewResult}${m.free?'':` +${fM(payout)}, +${rep} rep, +${sciGain} sci.`} (reliability ${(rel*100|0)}%)${qTxt}${scoopTxt}${firstTxt}${outcome.flown&&outcome.flown.hit?' '+aimText(outcome.flown):''}${nearMissText(outcome.nearMiss)}`, null, phaseDetail);
    }
    const launchedDepotUse=ctx.depotUse==null?(state.depotUse||0):ctx.depotUse;
    if(m.profile && launchedDepotUse>0){ state.depot=Math.max(0,state.depot-launchedDepotUse);
      if(!state.wonM3bii && !pendingCelebration){ state.wonM3bii=true; pendingCelebration=()=>victoryM3bii('depot'); } }
    localFuelSpend(ctx);
    if(m.profile && !routine){
      const isru=ISRU_FREE_LEG[m.id];
      if(isru && state.research[isru.research] && (!isru.site||ctx.localFuel) && !state.wonM3bii && !pendingCelebration){ state.wonM3bii=true; pendingCelebration=()=>victoryM3bii('isru'); }
    }
    if(!routine && !m.proc){ // E1.3: a procedural contract is neither an authored "first" nor a routine reflight — no firsts/milestone tracking, see below
      pendingCelebration=firstReached(m,payout,rep,pendingCelebration);
    }
    if(m.free) pendingCelebration=goalSat(m,ctx)||pendingCelebration; // OV-X6
    if(m.proc) state.contractOffers=(state.contractOffers||[]).filter(o=>o.id!==m.id); // E1.3: one-shot — consumed on success, not reflown
    if(m.proc&&!m.free) state.procDelivered=(state.procDelivered||0)+1; // step 7: counted for annual objectives
    if(m.proc&&m.service) serviceFlightDelivered(m); // step 5a
    flightRevenue+=craftDelivered(m,_craft.craft); probeArrived(m); // OV-B3
    if(m.deliverModule&&!m.stationVisit){ // surface delivery keeps the established settlement path; orbital station transfer is handled atomically by settleStationVisit above
      // The cost is charged unconditionally and deliberately: you built and flew the module, so it is
      // sunk whether or not the destination survived the cruise. dockModuleNow returns false (and logs
      // the loss) if the target was abandoned mid-flight — no refund, no throw. See dockModuleNow.
      state.money-=m.moduleCost; bookCash(-m.moduleCost,'sitebuild',(stationModuleDef(m.deliverModule.modId)||{}).name||'Site module',m.deliverModule.facId);
      dockModuleNow(m.deliverModule.facId, m.deliverModule.modId, `${fM(m.moduleCost)}, flown`);
    }
    autoAdvanceMission();
  }else if(outcome.kind==='partial'){
    // reached space but off-target — salvage some value, but the objective is not complete
    let payout=(routine?m.payout*reflightPayoutFrac(m):m.payout)*windowQuality*diff().payoutMult*econPayoutMult()*PARTIAL_PAYOUT_MULT*opsPayoutMult*doctrineMult('payout')*(outcome.quit?0:1); // OV-X5: nothing for a flight called back. CE3(a): doctrine payout factor; step 2
    if(routine) recordReflight(m);
    state.money+=payout; bookCash(payout,'payout',`${m.name}, partial`,ctx.hullId); flightRevenue=payout;
    const rep=outcome.quit?0:Math.max(0,Math.round((routine?2:m.rep)*0.25)+opsRep);
    state.rep+=rep;
    if(!outcome.quit) addSupport(supportDelta('partial'), 'partial'); // #8: a salvaged flight still reads as progress
    if(outcome.quit) log('note',`${m.name}: ${outcome.story} Nothing is paid.`,null,phaseDetail); else log('note',`${m.name}: PARTIAL SUCCESS — ${outcome.story} Salvaged value +${fM(payout)}, +${rep} rep, but the objective is not complete.`, null, phaseDetail);
  }else if(outcome.kind==='scrub'){
    // A controlled abort is only crew-safe when the persisted launch snapshot
    // actually contains the capability needed at that phase. The live-call UI
    // suppresses an unsafe ascent-abort, but settlement remains defensive for
    // imported/replayed records and never upgrades a missing LES into survival.
    const disposition=tx&&tx.resolution||resolvedLaunchDisposition(null,ctx,outcome);
    personnelMissionEvent(false);
    if(crewed&&disposition.crewDisposition==='lost'){
      const rep=Math.min(state.rep,40); state.rep-=rep;
      addSupport(supportDelta('lossCrewed'), 'lossCrewed');
      recordLoss(INVESTOR_CONF_SEV_CREWED);
      loseAssignedCrew(ctx.crewId,m.name,outcome.story);
      advance(6);
      state.crewLost=(state.crewLost||0)+m.crew;
      log('bad',`${m.name}: ABORT COMMAND FAILED. No fitted launch-escape system could pull the crew clear during ascent. ${outcome.story} Vehicle and crew lost; six-month stand-down, −${rep} rep.`,null,phaseDetail);
      crewLossPage(ctx,m,outcome);
      applyEraStakes('loss of the crew and vehicle');
      state.poachHeat=Math.max(state.poachHeat||0,POACH_HEAT_ON_FATAL);
      triggerHearing(ctx);
    }else{
      const rep=Math.min(state.rep, crewed?8:5); state.rep-=rep;
      addSupport(supportDelta('abort'), 'abort'); // a controlled abort dents mood less than a catastrophic loss
      const crewText=crewed?' Crew returned safely.':'';
      const vehicleText=disposition.vehicleDisposition==='recovered'?' The first stage came back.':' The launch vehicle was expended.';
      log('note',`${m.name}: ABORTED IN FLIGHT — ${outcome.story}${crewText}${vehicleText} The mission is forfeit, −${rep} rep.`);
    }
  }else if(outcome.kind==='abort'){
    personnelMissionEvent(false);
    const rep=Math.min(state.rep,12); state.rep-=rep;
    addSupport(supportDelta('abort'), 'abort'); // #8: a failure dents mood, but a safe crew limits the damage
    recordLoss(crewed?INVESTOR_CONF_SEV_CREWED:INVESTOR_CONF_SEV_UNCREWED); // Option C: vehicle lost either way
    log('bad',`${m.name}: MISSION FAILURE — crew safe. The ${SUBSYS_LABEL[outcome.subsystem].toLowerCase()} gave out — ${outcome.story} Vehicle and mission lost, −${rep} rep.`, null, phaseDetail);
  }else if(outcome.kind==='strand'){
    personnelMissionEvent(false);
    const rep=Math.min(state.rep,40); state.rep-=rep;
    addSupport(supportDelta('strand'), 'strand'); // #8: a crew stranded in deep space is a national shock
    recordLoss(INVESTOR_CONF_SEV_CREWED); // Option C: always crewed by definition
    loseAssignedCrew(ctx.crewId, m.name, outcome.story);
    advance(6); // grounding + investigation
    log('bad',`${m.name}: ${outcome.capsule?'LOST IN ORBIT':'LOST IN DEEP SPACE'} — ${outcome.story} A long inquiry follows, −${rep} rep.`, null, phaseDetail);
    crewLossPage(ctx,m,outcome);
    applyEraStakes('loss of the crew'); // CE4(c): era-scaled compounding setback
    state.poachHeat=Math.max(state.poachHeat||0, POACH_HEAT_ON_FATAL); // E1.1: instability rivals press on
    triggerHearing(ctx); // E1.1: the political response to a fatal crewed loss (inquiry above is the engineering one, uncrewed-only)
  }else if(outcome.kind==='rescued'){
    // #20 slice 3: a deep-space rescue brought the crew home — mission & vehicle lost, crew safe
    personnelMissionEvent(false);
    const rep=Math.min(state.rep,10); state.rep-=rep;
    addSupport(supportDelta('abort'), 'abort'); // relief tempered by a lost mission
    recordLoss(INVESTOR_CONF_SEV_CREWED); // Option C: always crewed by definition
    log('ok',`${m.name}: CREW RESCUED — ${outcome.story} The mission and vehicle are lost, but the crew is home. −${rep} rep.`);
  }else{ // loss of vehicle on ascent — full loss, no escape-tower save: catastrophic
    personnelMissionEvent(false);
    if(failPhase==='ascent'){ // BACKLOG #39: catastrophic ascent loss damages a pad
      const dmg=damageAPad(), monthsLeft=Math.max(1, dmg.until-absMonth());
      log('bad',`🔥 The failure damaged Pad ${dmg.pad} — offline for repairs, ${monthsLeft} month${monthsLeft===1?'':'s'}.`);
    }
    recordLoss(crewed?INVESTOR_CONF_SEV_CREWED:INVESTOR_CONF_SEV_UNCREWED); // Option C: the catastrophic-loss branch, both crewed and uncrewed
    if(crewed){
      const rep=Math.min(state.rep,40); state.rep-=rep;
      addSupport(supportDelta('lossCrewed'), 'lossCrewed'); // #8: losing a crew is the worst political blow
      loseAssignedCrew(ctx.crewId, m.name, outcome.story);
      advance(6); // grounding + investigation
      state.crewLost=(state.crewLost||0)+m.crew; // chronicle: the price paid
      log('bad',`${m.name}: CATASTROPHE. ${ops.landing||failPhase==='return'?'':`The ${SUBSYS_LABEL[outcome.subsystem].toLowerCase()} failed — `}${outcome.story} Vehicle lost with all ${m.crew} aboard. Six-month stand-down, −${rep} rep.${ops.landing||failPhase==='return'?'':' Fit a launch-escape system before flying crew again.'}`, null, phaseDetail);
      crewLossPage(ctx,m,outcome);
      applyEraStakes('loss of the crew and vehicle'); // CE4(c): era-scaled compounding setback
      state.poachHeat=Math.max(state.poachHeat||0, POACH_HEAT_ON_FATAL); // E1.1: instability rivals press on
      triggerHearing(ctx); // E1.1: the political response to a fatal crewed loss
    }else{
      const rep=Math.min(state.rep, routine?3:8); state.rep-=rep;
      addSupport(supportDelta('lossUncrewed'), 'lossUncrewed'); // #8: an uncrewed loss costs some goodwill
      log('bad',`${m.name}: FAILURE. The ${SUBSYS_LABEL[outcome.subsystem].toLowerCase()} failed — ${outcome.story} Vehicle cost forfeit, −${rep} rep.`, null, phaseDetail);
      if(m.profile) applyEraStakes('loss of a flagship mission'); // CE4(c): a deep-space robotic flagship is a real setback late
    }
  }
  if(m.stationVisit&&!success) failStationVisit(m);
  if(m.vehicleDocking&&!success) failVehicleDocking(m);
  if(crewed && (outcome.kind==='success'&&!m.free||outcome.kind==='partial')) applyCrewDose(m.free?Object.assign({},m,{days:1}):m, ctx.crewId); // surviving crew take a radiation dose
  if(crewed && ctx.crewId && !(m.free&&outcome.kind==='success')) logAstronautFlight(ctx.crewId, m.name, outcome.kind); // E1.4: per-astronaut flight log, survives the person leaving state.staff
  const persistentDisposition=stationSettlement&&stationSettlement.remained?'docked':(orbitSettlement&&orbitSettlement.ok?'orbit':null);
  settleHullFlight(ctx.hullId, m, outcome.kind,tx&&tx.id,persistentDisposition,ctx.stageHome);
  if(tx&&stationSettlement&&stationSettlement.remained) tx.resolution=Object.assign({},tx.resolution,{vehicleDisposition:'docked',recoveryMethod:null});
  if(tx&&orbitSettlement&&orbitSettlement.ok) tx.resolution=Object.assign({},tx.resolution,{vehicleDisposition:'in-orbit',recoveryMethod:null,orbitAssetId:orbitSettlement.asset.id});
  if(tx) tx.applied.hull=true;
  // #3: attribute this flight to the active vehicle family and accrue/dent its heritage
  const fam=ctx.famId?familyById(ctx.famId):null; // never the live bench: a null famId flew untracked. 1.2a/S1: resolve the launched family by id at finalize (save-safe — a deferred flight stores famId, not a detachable object ref, and finalize mutates the live family)
  if(fam){
    fam.flights=(fam.flights||0)+1;
    if(success){
      fam.successes=(fam.successes||0)+1;
      if(tx?tx.resolution&&tx.resolution.vehicleDisposition==='recovered':recoveryRefly(m)) fam.reflights=(fam.reflights||0)+1; // exact launched capability, never the mutable live Bench on deferred arrival
      if(FAM_MILESTONES.includes(fam.successes)){
        const brandRep=fam.successes; // 5 / 10 / 20 rep as the lineage becomes a household name
        state.rep+=brandRep;
        log('ok',`${fam.name} reaches ${fam.successes} successful flights — a trusted name now. +${brandRep} rep (brand heritage).`);
      }
    }else if(outcome.kind!=='partial' && outcome.kind!=='scrub'){ // abort / strand / loss — a veteran going down stings more (a scrub saved the airframe, so the lineage is intact)
      const exp=familyExperience(fam); // proven-ness before recording the loss
      fam.losses=(fam.losses||0)+1;
      const extra=Math.round(Math.min(15, 2*exp));
      if(extra>0){
        const hit=Math.min(state.rep, extra); state.rep-=hit;
        log('bad',`Losing ${fam.name} — a ${familySuccessRate(fam)!=null?familySuccessRate(fam)+'%-record':'veteran'} airframe — is a public blow. −${hit} rep beyond the mission penalty.`);
      }
    }
  }
  /* Phase 2: any flight that fell short with a named subsystem opens an investigation (no modal — it lives on the
     Last Flight card): known fact = what failed and when; unknown = a design flaw that will recur, or a one-off */
  const _inv=(outcome.kind!=='success'&&outcome.subsystem&&!outcome.certain)?openInvestigation(ctx,outcome):null;
  applyTeamHistory(ctx.team||(state.launchTxn&&state.launchTxn.team), m); _flightTeamLive=null; /* Phase 5 */
  // Report the actual debit after stock credits. Keep the hardware basis for
  // investigation costs separate from the cash ledger.
  const postedCost=tx?.quote?.buildCost+tx?.quote?.flightBurn;
  recordFlightLedger(flightRevenue, Number.isFinite(postedCost)?postedCost:flightExpense);
  clientFlightSettled(m,outcome.kind,settledDay,ctx.hullId,flightRevenue); recordLanding(ctx,m,outcome,tx,settledDay,flightRevenue,ops,flightNote);
  if(crewed&&/^(success|partial|scrub)$/.test(outcome.kind)){ const M=meetMission(ctx,m,ops); if(M){ if(M.told) log('note',`${m.name}: ${M.told}`); meetBook(M,m.name,[ctx.crewId]); } } // OV-E5: how hard they came down, and how far from the ships
  if(tx) tx.applied.ledger=true;
  recordFlightDebrief(ctx, outcome, _debriefBefore, flightRevenue, tx&&tx.spec&&tx.spec.testLevel!=null?tx.spec.testLevel:state.testLevel, ops, _inv);
  quietFlown(outcome,ctx.hullId||tx&&tx.hullId||''); // OV-C6.5
  state.testLevel=0; // campaign applies to one flight
  state.rehearsal=false; // #20 slice 4: rehearsal applies to one flight
  state.depotUse=0;
  state.assembleOrbit=false; // #6: assembly choice applies to one flight
  if(tx){
    tx.applied.outcome=true; tx.phase='presentation'; tx.nextAction='finish-presentation';
    tx.receipts.outcome={applied:true,atAbs:absDay(),kind:outcome.kind};
  }
  _launchMutationDepth=Math.max(0,_launchMutationDepth-1);
  if(tx) checkpointLaunchSave();
  const rnd=()=>Math.random();
  const launchSpec=tx&&tx.spec||{};
  const snapStages=Array.isArray(launchSpec.stages)?launchSpec.stages:state.stages;
  const snapBoost=launchSpec.boosters&&launchSpec.boosters.count>0
    ? {count:launchSpec.boosters.count,prop:launchSpec.boosters.prop,eng:launchSpec.boosters.eng,solid:!!(ENGINES[launchSpec.boosters.eng]&&ENGINES[launchSpec.boosters.eng].solid)}
    : boosterSpec();
  const resolution=tx&&tx.resolution||resolvedLaunchDisposition(null,ctx,outcome);
  const spec={ title:m.name, crewed, success, failPhase, comeback:comebackMark(ctx.transactionId), home:homeOf(m,ctx.capsule||null),
    crewEscaped: crewed && resolution.launchEscapeFitted && /^(abort|scrub)$/.test(outcome.kind) && failPhase==='ascent',
    stages: snapStages.map(s=>({prop:s.prop,count:s.count,dia:s.dia,eng:s.eng})), livery:launchSpec.livery||curLivery(), outside:launchSpec.outside!==undefined?launchSpec.outside:state.outside, craft:launchSpec.craft?launchSpec.craft.design:modCargo(m), ...vehicleExtras(m,launchSpec.stages?launchSpec:null),
    boosters: snapBoost,
    transferProp: (rideStage(m,launchSpec.transfer?launchSpec:null)||{prop:0}).prop,
    transferEng: (rideStage(m,launchSpec.transfer?launchSpec:null)||{eng:''}).eng, stays:!!(m.free&&success)||undefined,
    recovering: resolution.vehicleDisposition==='recovered' && snapStages.length>1 && failPhase!=='ascent',
    hasCapsule: resolution.crewCapsuleFitted!=null?resolution.crewCapsuleFitted:!!(state.research.crew_capsule || crewed),
    stageHome:ctx.stageHome||undefined,
    isCislunar: !!m.profile, isOrbital: (!m.profile && m.reqDv>=9000),
    reqDv: m.reqDv||9400, failT:endedInClimb(outcome)?outcome.failAt!=null?outcome.failAt:outcome.fault?outcome.fault.t:null:null, physics:handPhysics(ctx)||flightPhysicsSpec(m,v,flownBy(outcome)), report:flightReport(m,v,sim,outcome,ctx.docking), orbitOps:ctx.orbitOps||null,
    docking:plainRecord(ctx.docking||null),rendezvous:plainRecord(ctx.docking&&ctx.docking.presentation||[]),
    // #38: reuse the earlier roll if a live decision (weather/live-call/rescue) already opened this
    // overlay — resumeFlightForDecision's Object.assign would otherwise clobber A.spec.night mid-flight,
    // flipping the sky partway through a launch already being watched.
    night: (typeof animState!=='undefined' && animState && animState._openedForDecision && animState.spec) ? animState.spec.night : rnd()<nightLaunchChance(),
    rng: { wind:(rnd()-0.5)*0.9, windFreq:1.4+rnd()*1.6, windPhase:rnd()*6.283,
           pitchJitter:(rnd()-0.5)*0.16, sep:state.stages.map(()=>(rnd()-0.5)*0.06),
           apogee:0.86+rnd()*0.28, bow:(rnd()-0.5)*0.9 } };
  if(state.lastDebrief&&state.lastDebrief.flight===(ctx.transactionId||null)&&animEnabled) try{ state.lastDebrief.fell=fellOf(spec); }catch(e){} // OV-E7a: what it dropped, and where
  const actorVehicle=dockingVehicleSnapshot(Object.assign({},spec,{livery:launchSpec.livery||curLivery()}),m.stationVisit&&m.stationVisit.actorKind||m.vehicleDocking&&m.vehicleDocking.actorKind||'pod');
  // D2: the terminal card consumes one generalized, frozen actor/target/
  // interface/transfer spec. Surface-base module flights retain their visual
  // arrival beat, but label it as a cargo handoff rather than literal docking.
  if(success&&stationSettlement&&stationSettlement.hardDock){
    const visit=m.stationVisit, fd=facilityById(visit.facilityId), fs=facilityState(visit.facilityId), md=m.deliverModule&&stationModuleDef(m.deliverModule.modId);
    const base=dockingPresentationSpec(stationSettlement.operation,stationSettlement.actors,(fd&&fd.body)||'earth')||{};
    const transfer=stationSettlement.transfer;
    spec.dock=Object.assign(base,{captureMode:'hard_dock',facId:visit.facilityId,facName:fd?fd.name:'Station',facColor:(fd&&fd.color)||'#aeb6bd',
      actorKind:visit.actorKind,disposition:stationSettlement.disposition,hardDock:true,transfer:plainRecord(transfer),
      transferLabel:visit.kind==='crew_rotation'?'Crew exchanged':visit.kind==='resupply'?'Provisions unloaded':'Module installed',
      modName:md?md.name:(visit.actorKind==='capsule'?'Crew capsule':'Cargo pod'),modShort:md?md.short:(visit.actorKind==='capsule'?'CREW':'POD'),
      modColor:(md&&md.color)||(visit.actorKind==='capsule'?'#e5edf2':'#79b7d8'),moduleCount:fs?facilityModuleList(fs).length:0,
      reserveMps:STATION_VISITOR_RENDEZVOUS_DV,scene:{targetType:'facility',actorVehicle,facility:dockingFacilitySnapshot(visit.facilityId)}});
  }else if(success&&m.vehicleDocking&&orbitSettlement&&orbitSettlement.hardDock){
    const snapshot=vehicleDockingSnapshot(m,ctx), target=orbitSettlement.target, actor=orbitSettlement.asset;
    const base=snapshot?dockingPresentationSpec(orbitSettlement.operation,[snapshot.actor,snapshot.target],target.bodyId||'earth')||{}:{};
    spec.dock=Object.assign(base,{captureMode:'hard_dock',hardDock:true,actorKind:m.vehicleDocking.actorKind,targetKind:target.kind,
      disposition:'remain',transfer:null,transferLabel:null,modName:actor.name,modShort:m.vehicleDocking.actorKind==='capsule'?'CREW':'POD',
      modColor:m.vehicleDocking.actorKind==='capsule'?'#e5edf2':'#79b7d8',reserveMps:actor.resources.rendezvousDv,
      scene:{targetType:'vehicle',actorVehicle:dockingVehicleSnapshot(actor.vehicleSnapshot&&actor.vehicleSnapshot.launchSpec||actorVehicle,m.vehicleDocking.actorKind),
        targetVehicle:dockingVehicleSnapshot(target.vehicleSnapshot&&target.vehicleSnapshot.launchSpec||{},target.kind)}});
  }else if(m.deliverModule&&success){
    const fd=facilityById(m.deliverModule.facId), fs=facilityState(m.deliverModule.facId), md=stationModuleDef(m.deliverModule.modId);
    spec.dock={schema:DOCKING_SCHEMA_VERSION,phase:'delivery',captureMode:'surface_handoff',purpose:'Surface cargo handoff',body:(fd&&fd.body)||'earth',
      services:['cargo','permanent'],actor:{id:`delivery:${m.id}`,label:md?md.name:'Cargo module',portId:null,role:'cargo'},
      target:{id:`facility:${m.deliverModule.facId}`,label:fd?fd.name:'Facility',portId:null,role:'surface'},
      facId:m.deliverModule.facId,facName:fd?fd.name:'Facility',facColor:(fd&&fd.color)||'#aeb6bd',actorKind:'pod',disposition:'delivered',hardDock:false,
      transfer:makeDockTransferReceipt({kind:'module_delivery',status:'applied',services:['cargo','permanent'],cargo:{modId:m.deliverModule.modId,moduleCost:m.moduleCost},appliedAbs:absDay()}),transferLabel:'Cargo delivered',
      modName:md?md.name:'Module',modShort:md?md.short:'MOD',modColor:(md&&md.color)||'#b8c0c7',moduleCount:fs?facilityModuleList(fs).length:1};
  }
  if(spec.dock&&spec.dock.hardDock){
    const history=state.dockingPresentation||(state.dockingPresentation={successful:0}), prior=Math.max(0,history.successful||0);
    spec.dock.ceremony=prior===0;
    spec.dock.routineSkipEligible=prior>0&&!!(ctx.docking&&ctx.docking.guidance==='automated');
    history.successful=prior+1;
  }
  if(success&&m.orbitDeployment&&orbitSettlement&&orbitSettlement.ok&&orbitSettlement.asset.path){ spec.flyOn=orbitSettlement.asset.id; if(!(animState&&animState._openedForDecision)) spec.night=launchInDark(orbitSettlement.asset.path); } /* OV-W3 */
  let finished=false;
  const finish=()=>{ if(finished) return; finished=true; finishLaunchTransaction(tx,success,outcome,pendingCelebration); };
  if(ctx.moon){ spec.mode='arrive'; spec.homeOnly=true; } /* OV-W4 */
  if(ops.landingSeen||ctx.moon&&!flightHasReentry(spec)&&!spec.dock){ if(animState){ cancelAnimationFrame(animState.raf); animState.done=null; dismissAnim(); } finish(); } // OV-F3: the player has just landed it; the film does not go back to the launch
  else if(animEnabled){
    // E1.2 slice C: if a live-flight decision (live call/reserve/weather/rescue) opened this overlay
    // early (openFlightForDecision), resume that SAME animation in place with the now-known outcome
    // instead of opening a second, fresh one. resumeFlightForDecision itself checks _openedForDecision.
    if(!resumeFlightForDecision(spec, finish)){
      _liftoffArmed=false; // Slice A: the pad phase now lives inside the overlay itself (setupFlightState's padDur) —
      playMission(spec, finish); // the old iso-view CC-popout liftoff (playLiftoff) is retired for launches, left defined-but-unused
    }
  } else finish();
}
function autoAdvanceMission(){
  // nudge player toward the next available, uncompleted mission they can actually fly
  const next=MISSIONS.find(m=>!state.completed[m.id] && state.rep>=m.minRep && missionTechMet(m));
  if(next) state.activeMission=next.id;
  else if(!missionById(state.activeMission)) state.activeMission=((state.contractOffers||[])[0]||MISSIONS.filter(m=>state.completed[m.id]).pop()||MISSIONS[0]).id; // the job is gone and nothing new is open yet: never leave the bench without one
}

/* ---------- actions ---------- */
// Shared Mission Control shell contract. This is the single source for every primary
// scene's identity and shell placement; renderers deliberately keep their existing,
// specialized content hosts. Tab/number-key order follows build→fly flow.
const SCENE_DEFS = Object.freeze({
  bench:   Object.freeze({ id:'bench',   label:'Design Bench',   icon:'✎', layout:'workspace',  viewId:'benchView',   navId:'tabBench',   badgeId:'badgeBench',   railId:'railBench',   leftSlot:'workspaceContext', dockOrder:2,
    workspace:Object.freeze({ contextId:'benchWorkspaceContext', contextHomeId:'benchWorkspaceHome' }) }),
  station: Object.freeze({ id:'station', label:'Outposts',       icon:'⬡', layout:'assembly',   viewId:'stationView', navId:'tabStation', badgeId:'badgeStation', railId:'railStation', leftSlot:'assemblyPalette', dockOrder:5,
    assembly:Object.freeze({ title:'Outposts — orbital station', summary:'Orbit the camera around the live station model. Every hull, docking node, truss, array and module is generated from the current assembly.', hostId:'station3dHost', canvasId:'stationCanvas', inspectorId:'stationStats', paletteHomeId:'stationPaletteHome', zoomLabelId:'stationZoomLabel', expandId:'stationExpandBtn', popout:'openStationPopout', expand:'toggleStationExpand', zoom:'zoomStation', reset:'resetStationView' }) }),
  base:    Object.freeze({ id:'base',    label:'Outposts',       icon:'⛰', navAlias:'station', layout:'assembly',   viewId:'baseView',    navId:'tabBase',    badgeId:'badgeBase',    railId:'railBase',    leftSlot:'assemblyPalette', dockOrder:6,
    assembly:Object.freeze({ title:'Outposts — surface base', summary:'Orbit across the Moon or Mars site. Habitats, reactors, ISRU hardware, garages, arrays and corridors sit directly on the local terrain.', hostId:'base3dHost', canvasId:'baseCanvas', inspectorId:'baseStats', paletteHomeId:'basePaletteHome', zoomLabelId:'baseZoomLabel', expandId:'baseExpandBtn', popout:'openBasePopout', expand:'toggleBaseExpand', zoom:'zoomBase', reset:'resetBaseView' }) }),
  map:     Object.freeze({ id:'map',     label:'Map',            icon:'☉', layout:'over', navId:'tabMap', badgeId:'badgeMap', dockOrder:4 }), /* OV-W11b: no page of its own. setTab('map') opens the world map over whatever page is there */
  command: Object.freeze({ id:'command', label:'Command Center',icon:'⌂', layout:'immersive', viewId:'commandView', navId:'tabCommand', badgeId:'badgeCommand', railId:'railCommand', dockOrder:1 }),
  rnd:     Object.freeze({ id:'rnd',     label:'R&D',            icon:'⚛', layout:'workspace',  viewId:'rndView',     navId:'tabRnd',     badgeId:'badgeRnd',     railId:'railRnd',     leftSlot:'workspaceContext', dockOrder:3,
    workspace:Object.freeze({ contextId:'rndWorkspaceContext', contextHomeId:'rndWorkspaceHome' }) }),
  commercial: Object.freeze({ id:'commercial', label:'Commercial', icon:'✍', layout:'page', viewId:'commercialView', navId:'tabCommercial', badgeId:'badgeCommercial', railId:'outlinerCard', dockOrder:7 }), /* OV-C2.3 */
  production: Object.freeze({ id:'production', label:'Production', icon:'⚙', layout:'page', viewId:'productionView', navId:'tabProduction', badgeId:'badgeProduction', railId:'outlinerCard', dockOrder:8 }), /* OV-C2.3 */
  operations: Object.freeze({ id:'operations', label:'Operations', icon:'🚀', layout:'page', viewId:'operationsView', navId:'tabOperations', badgeId:'badgeOperations', railId:'outlinerCard', dockOrder:9 }), /* OV-C2.3 */
  finance: Object.freeze({ id:'finance', label:'Finance', icon:'$', layout:'page', viewId:'financeView', navId:'tabFinance', badgeId:'badgeFinance', railId:'outlinerCard', dockOrder:10 }), /* OV-C2.6 */
  personnel: Object.freeze({ id:'personnel', label:'Personnel', icon:'👥', layout:'page', viewId:'personnelView', navId:'tabPersonnel', badgeId:'badgePersonnel', railId:'outlinerCard', dockOrder:11 }), /* OV-C2.6 */
  sites: Object.freeze({ id:'sites', label:'Infrastructure', icon:'⬡', navAlias:'station', layout:'page', viewId:'sitesView', navId:'tabSites', badgeId:'badgeSites', railId:'outlinerCard', dockOrder:12 }), /* OV-C2.6 */
  history: Object.freeze({ id:'history', label:'Company History', icon:'▤', layout:'page', viewId:'historyView', navId:'tabHistory', badgeId:'badgeHistory', railId:'outlinerCard', dockOrder:13 }), /* OV-C2.6 */
  rivals: Object.freeze({ id:'rivals', label:'Rivals', icon:'◆', navAlias:'commercial', layout:'page', viewId:'rivalsView', navId:'tabRivals', badgeId:'badgeRivals', railId:'outlinerCard', dockOrder:14 }), /* OV-C3.4 */
  doctrine: Object.freeze({ id:'doctrine', label:'Doctrine', icon:'⚑', navAlias:'command', layout:'page', viewId:'doctrineView', navId:'tabDoctrine', badgeId:'badgeDoctrine', railId:'outlinerCard', dockOrder:15 }), /* OV-C3.4 */
  fleet: Object.freeze({ id:'fleet', label:'Fleet', icon:'▤', navAlias:'bench', layout:'page', viewId:'fleetView', navId:'tabFleet', badgeId:'badgeFleet', railId:'outlinerCard', dockOrder:16 }), /* OV-C4.1 */
  testing: Object.freeze({ id:'testing', label:'Testing', icon:'🧪', navAlias:'bench', layout:'page', viewId:'testingView', navId:'tabTesting', badgeId:'badgeTesting', railId:'outlinerCard', dockOrder:17 }), /* OV-C4.3 */
  craft: Object.freeze({ id:'craft', label:'Satellites and probes', icon:'🛰', navAlias:'bench', layout:'page', viewId:'craftView', navId:'tabCraft', badgeId:'badgeCraft', railId:'outlinerCard', dockOrder:18 }), /* OV-W1 */
  modules: Object.freeze({ id:'modules', label:'Stations and bases', icon:'⬡', navAlias:'bench', layout:'page', viewId:'modulesView', navId:'tabModules', badgeId:'badgeModules', railId:'outlinerCard', dockOrder:19 }), /* OV-W1 */
});
const SCENE_TABS = Object.keys(SCENE_DEFS);
/* Phase 4c: the Station and Base boards share one "Outposts" nav stop (base carries navAlias:'station'); both
   scenes stay, because orbital and surface assembly are different 3D renderers. */
function sceneNavOwner(t){ const d=sceneDef(t); return d&&d.navAlias?d.navAlias:t; }
function isOutpostTab(t){ return t==='station'||t==='base'; }
/* the Outposts nav button reopens whichever board was last used */
function openOutposts(){ return setTab(isOutpostTab(state.outpostTab)?state.outpostTab:'station'); }
/* jump to one outpost from the shared switcher: orbital facilities open the station board, surface ones the base board */
function goOutpost(id){ const def=facilityById(id); if(!def) return; if(def.body==='earth'){ state.stationFocus=id; setTab('station'); } else { state.baseFocus=id; setTab('base'); } }
function sceneDef(t){ return SCENE_DEFS[t]||null; }
// Retired tab ids → where they now live, so legacy saves / stray setTab calls resolve.
// slice 4: Planner folded into the left-rail advisor. slice 5: Missions → the Command
// Center "Mission Control" drill. slice 6: Programs/Rivals/Personnel → modals + hub drills.
// All land on Command Center (their new homes hang off the hub).
const RETIRED_TABS = { planner:'command', missions:'commercial', programs:'history', infra:'sites', settings:'command' };
function isSceneTab(t){ return !!sceneDef(t); }
// slice 5/6: a legacy "go to tab X" intent → the onclick expression for X's new home
// (a hub drill or a modal). Used by the advisor, alerts, planner steps and hub buildings.
function tabIntent(t){
  if(t==='missions')  return "setTab('commercial')";
  if(t==='programs')  return "openPrograms()";
  if(t==='infra')     return "setTab('sites')";
  if(t==='settings')  return "showSettingsMenu()";
  return `setTab('${t}')`;
}
// slice 6: some deep views are live modals (Rivals and Doctrine became pages in OV-C3.4). activeModal is a thunk
// that rebuilds the open modal's body; render() re-runs it so the modal tracks state changes.
// Navigation (setTab/openHubPanel/flyTo/selectMission) clears it so leaving closes the modal.
let activeModal=null;
function closeLiveModal(){ if(!activeModal) return; const mb=$('modalBody'); _navClosedDialog={show:activeModal,top:(mb&&mb.scrollTop)||0}; hideModal(); } // navigation dismisses an open deep-view modal and restores its trigger focus
function modalClose(){ return `<div style="text-align:right;margin-top:12px"><button class="btn ghost" onclick="hideModal()">Close</button></div>`; }
// slice 8: the HUD ⚙ menu — display toggles + save/load/new + the full Settings panel.
// A live modal: the display toggles call render() to refresh in place; Settings controls
// (difficulty/detail/sliders) refresh via renderSettings() on the same re-run. Save/Load/New
// close the menu first (they open their own dialogs).
function showSettingsMenu(){
  activeModal=()=>{
    const fs=inFullscreen();
    showModal(`<h2 style="text-align:left">⚙ Menu</h2>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:4px">
        <button class="btn ghost" onclick="toggleAnim();render()" title="Flight playback changes only the presentation. Launch policy still applies.">Flight playback · ${animEnabled?'Animated':'Instant'}</button>
        <button class="btn ghost" onclick="toggleSound();render()">🔊 Sound: ${soundOn?'On':'Off'}</button>
        <button class="btn ghost" onclick="toggleWide();render()">↔ Wide: ${wideOn?'On':'Off'}</button>
        <button class="btn ghost" onclick="toggleFullscreen();render()">${fs?'⛶ Exit full screen':'⛶ Full screen'}</button>
        <button class="btn ghost" onclick="hideModal();saveGame()">💾 Save</button>
        <button class="btn ghost" onclick="hideModal();loadGame()">📂 Load</button>
        <button class="btn ghost" onclick="hideModal();confirmNew()">New Game</button>
      </div>
      <button class="btn ghost" onclick="showHotkeyHelp()" style="width:100%;margin:4px 0 2px" title="Keyboard shortcuts — press ? anywhere outside a dialog">⌨ Keyboard shortcuts <span class="dim">[?]</span></button>
      <button class="btn ghost" onclick="hideModal();restartCoach()" style="width:100%;margin:4px 0 2px" title="Show the First Flight checklist again (or, in Basic view after your first flight, the Next step card)">▶ Show the getting-started checklist</button>
      <button class="btn ghost" onclick="hideModal();setTab('production')" style="width:100%;margin:4px 0 2px">🏭 Manufacturing capacity</button>
      <div style="margin:10px 0 2px">
        <div class="cc-panel-h" style="margin-bottom:6px">Launch calls</div>
        ${launchPolicyChipsHTML()}
      </div>
      <div style="margin:10px 0 2px" ${THEMES_SELECTABLE?'':'hidden'}>
        <div class="cc-panel-h" style="margin-bottom:6px">Theme</div>
        <div style="display:flex;gap:6px">
          ${Object.keys(THEMES).map(k=>`<button class="btn ghost" onclick="pickTheme('${k}')" style="flex:1;font-size:12px;${currentTheme===k?'border-color:var(--ignite);color:var(--ignite)':''}">${THEMES[k]}</button>`).join('')}
        </div>
      </div>
      <div id="settingsCard" style="margin-top:12px"></div>
      ${modalClose()}`,true);
    renderSettings();
  };
  activeModal();
}
// 'scene' = owns the center viewport; 'panel' = secondary view (future rail/modal home).
let _tabTransitionTimer=null, _campaignGeneration=0;
/* Fade a screen in, then drop the transition. On a starved browser the fade can stick at its first frame and leave
   the page invisible; a screen must never depend on an animation finishing. */
function revealViewport(vp){ vp.style.opacity='1'; setTimeout(()=>{ if(!_tabTransitionTimer) vp.style.transition='none'; },250); }
function setTab(t){
  t=RETIRED_TABS[t]||t;
  if(typeof ordinaryActionsSuspended==='function'&&ordinaryActionsSuspended()){
    guardOrdinaryAction('Navigation'); resumeReorganizationUI(); return false;
  }
  if(t==='map') return openWorld('earth'); /* OV-W11b */
  if(worldView) closeWorld(true); /* the world map lies over every page */
  closeLiveModal();
  if(state.tab===t) _navClosedDialog=null; /* same screen underneath: nothing to come back to */
  if(typeof onboardingMark==='function'){ if(t==='bench') onboardingMark('bench'); if(t==='commercial') onboardingMark('job'); } // #4 checklist step 1
  if(isOutpostTab(t)) state.outpostTab=t; /* Phase 4c: remember the board for the Outposts button */
  if(state.tab===t){render();return;}
  notePage(state.tab,t); /* OV-C5.5 */
  const vp=document.querySelector('.viewport');
  if(_tabTransitionTimer){ clearTimeout(_tabTransitionTimer); _tabTransitionTimer=null; }
  if(vp){ const owner=state, generation=_campaignGeneration; vp.style.transition=''; vp.style.opacity='0'; _tabTransitionTimer=setTimeout(()=>{
      _tabTransitionTimer=null;
      if(state!==owner||generation!==_campaignGeneration){ revealViewport(vp); return; }
      state.tab=t;render();revealViewport(vp);
    },150); }
  else{state.tab=t;render();}
} // nav resets the hub drill + closes any live modal (slice 5/6)
function addStage(){
  if(!guardOrdinaryAction('Vehicle redesign')) return false;
  try{ sfxThunk(); }catch(e){} if(state.stages.length>=3)return; state.stages.push({eng:firstUnlocked(),count:1,prop:2.0}); collapsedStages={}; render(); }
function removeStage(i){
  if(!guardOrdinaryAction('Vehicle redesign')) return false;
  try{ sfxThunk(); }catch(e){} if(state.stages.length<=1)return; state.stages.splice(i,1); collapsedStages={}; render(); }
// #27: reorder the stage stack (drag-to-reorder). Indices are validated; a no-op move
// just re-renders. Collapse flags are keyed by position, so reset them on a structural change.
function moveStage(from,to){
  if(!guardOrdinaryAction('Vehicle redesign')) return false;
  const n=state.stages.length;
  if(from==null||to==null||from===to||from<0||to<0||from>=n||to>=n) return;
  const [s]=state.stages.splice(from,1);
  state.stages.splice(to,0,s);
  collapsedStages={};
  render();
}
// #27: transient drag/collapse UI (not persisted)
let stageDrag=null, collapsedStages={};
function stageDragStart(e,i){ stageDrag=i; if(e&&e.dataTransfer){ e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',String(i)); }catch(_){} } }
function stageDragOver(e){ if(e){ e.preventDefault(); if(e.dataTransfer) e.dataTransfer.dropEffect='move'; const t=e.currentTarget; if(t&&t.classList) t.classList.add('drag-over'); } }
function stageDragLeave(e){ const t=e&&e.currentTarget; if(t&&t.classList) t.classList.remove('drag-over'); }
function stageDrop(e,i){ if(e){ e.preventDefault(); const t=e.currentTarget; if(t&&t.classList) t.classList.remove('drag-over'); } if(stageDrag!=null) moveStage(stageDrag,i); stageDrag=null; }
function stageDragEnd(){ stageDrag=null; }
function toggleStageCollapse(i){ collapsedStages[i]=!collapsedStages[i]; render(); }
function firstUnlocked(){return Object.keys(ENGINES).find(k=>state.unlocked[k])||'a4';}
function setEngine(i,v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.stages[i].eng=v;render();}
function setCount(i,d){
  if(!guardOrdinaryAction('Vehicle redesign')) return false;try{ sfxThunk(); }catch(e){}state.stages[i].count=Math.max(1,Math.min(8,state.stages[i].count+d));render();}
/* ---------- Decision-loop Phase 2: failure learning (2026-11-18) ----------
   Every flight that falls short with a named subsystem opens an investigation. What failed, and in which phase,
   is a known fact. Whether it was a DESIGN FLAW (it will recur: that subsystem's share of the failure hazard is
   ×FLAW_MULT until it is redesigned) or a ONE-OFF is decided, hidden, when the failure happens. The player sees an
   estimate (FLAW_PRIOR, or FLAW_REPEAT_EST when the same subsystem has failed before with nothing fixed) and
   chooses: inspect (cheap, quick — finds out which), integrated testing (halves that subsystem's hazard for the
   next few flights), redesign (removes a flaw; a small permanent gain either way), or accept the risk.
   Hazard model: a multiplier k on one subsystem's weight w scales the flight's failure hazard, so
   R' = R^(Σ w·k / Σ w) — subsystem-specific by construction, and the subsystem weights the outcome roll uses
   carry the same k, so attribution follows. Displayed odds use the player's BELIEF (expected k over an
   uninspected flaw); only the outcome roll (resolveFlight) uses the truth. */
const FLAW_PRIOR=0.35, FLAW_REPEAT_EST=0.75, FLAW_MULT=3; /* 1.6 until 2026-12-25: a warning (OV-C6.7) has to be worth heeding */
const INV_TEST_MULT=0.5, INV_TEST_FLIGHTS=3, INV_TEST_FLIGHTS_AUTO=5, INV_TRIM=0.85, INV_TRIM_FLOOR=0.6, INV_KEEP=12;
const INV_PROGRAMS={
  inspect: {icon:'🔍', label:'Inspect the hardware', months:1, costFrac:0.15, floor:0.2},
  test:    {icon:'🧪', label:'Integrated testing',   months:1, costFrac:0.35, floor:0.4},
  fix:     {icon:'🔧', label:'Fix one part',         months:1.5, costFrac:0.35, floor:0.4}, // OV-F2: for a player who has read the evidence
  redesign:{icon:'🛠', label:'Redesign',             months:3, costFrac:0.70, floor:0.8},
};
let _hazardTruth=false; /* true only while resolveFlight rolls an outcome */
function hazardModsActive(){ const st=state; if(st.outside||st.lander||st.robot||teamConsoleActive()||researchHazardActive()||partsHazardActive()) return true; return !!(st.flaws&&Object.keys(st.flaws).length||st.flawBelief&&Object.keys(st.flawBelief).length||st.subsysTrim&&Object.keys(st.subsysTrim).length||st.subsysTest&&Object.keys(st.subsysTest).length); }
/* Eval follow-up #4 (2026-11-26): eleven "Improvement" nodes outside the Testing track used to add a flat +2–3% to process
   reliability, which is capped by the end of Early Orbital — measured, they changed nothing on most flights. Each now cuts
   the failure hazard of ONE subsystem (effect.hazard {sub, mult, when}), applied after the cap through the same Σw·k/Σw
   ratio as flaws and test credit, and only when the flight carries what the node improves. Stacking floors at ×0.5. */
const RESEARCH_HAZARD_FLOOR=0.5;
const HAZARD_NODES=RESEARCH.filter(r=>r.effect&&r.effect.hazard);
function hazardCondMet(when,m){
  if(!when) return true;
  const p=((ENGINES[state.transfer&&state.transfer.eng]||{}).prop)||'', xfer=usesTransfer(m);
  if(when==='deep') return !!(m&&m.profile);
  if(when==='nuclear') return xfer&&/nuclear/.test(p);
  if(when==='ntr') return xfer&&/nuclear-thermal/.test(p);
  if(when==='solar_electric') return xfer&&/solar-electric/.test(p);
  if(when==='hydrolox_transfer') return xfer&&/^LH₂\/LOX/.test(p);
  if(when==='methalox_lv') return (state.stages||[]).some(st=>/^CH₄/.test((ENGINES[st.eng]||{}).prop||''));
  return false;
}
function researchHazardMult(sub,m){ let k=1; for(const r of HAZARD_NODES){ const h=r.effect.hazard; if(h.sub===sub&&state.research[r.id]&&hazardCondMet(h.when,m)) k*=h.mult; } return Math.max(RESEARCH_HAZARD_FLOOR,k); }
function researchHazardActive(){ return HAZARD_NODES.some(r=>state.research[r.id]); }
function subsysHazardMult(sub, truth, m){
  let k=1; const st=state;
  k*=landerHazardMult(sub,m)*outHaz(sub,m); /* OV-B1, OV-B2 */ k*=partsHazardMult(sub,m); /* eval #5: tank material, avionics, fairing */
  k*=researchHazardMult(sub,m); /* eval #4: known, so it counts in the planner's belief and in the roll alike */
  if(truth){ if(st.flaws&&st.flaws[sub]) k*=FLAW_MULT; }
  else { const b=st.flawBelief&&st.flawBelief[sub]||0; if(b>0) k*=1+b*(FLAW_MULT-1); }
  if(st.subsysTrim&&st.subsysTrim[sub]) k*=st.subsysTrim[sub];
  const t=st.subsysTest&&st.subsysTest[sub]; if(t&&t.flights>0) k*=t.mult;
  k*=consoleHazardMult(sub); /* Phase 5: the console engineer for this subsystem */
  return k;
}
/* Σ w·k / Σ w over the subsystems this flight carries (w = the un-modified weights) */
function subsysHazardRatio(m,v,sim,crewed,dockingCapability){
  if(!hazardModsActive()) return 1;
  const list=subsystemFragilities(m,v,sim,crewed,dockingCapability); let wk=0, w=0;
  for(const f of list){ const k=subsysHazardMult(f.key,_hazardTruth,m)||1; wk+=f.weight; w+=f.weight/k; }
  return w>0?wk/w:1;
}
function flawEstimate(sub){
  const prev=(state.investigations||[]).some(x=>x.sub===sub&&!(x.finding==='oneoff')&&!(x.status==='closed'&&x.closedWhy==='redesigned'));
  return prev?FLAW_REPEAT_EST:FLAW_PRIOR;
}
function openInvestigation(ctx,outcome){
  const sub=outcome&&outcome.subsystem; if(!sub||!ctx||!ctx.m) return null;
  state.flaws=state.flaws||{}; state.flawBelief=state.flawBelief||{}; state.investigations=state.investigations||[];
  const est=flawEstimate(sub);
  const flaw=state.flaws[sub]?true:campaignRandom()<FLAW_PRIOR;
  if(flaw) state.flaws[sub]=true;
  state.flawPart=state.flawPart||{}; if(flaw&&!state.flawPart[sub]&&outcome.fault) state.flawPart[sub]=outcome.fault.part; /* never shown: the readings are */
  /* an earlier open investigation of the same subsystem folds into this one */
  state.investigations.forEach(x=>{ if(x.sub===sub&&x.status==='open'&&!x.program){ x.status='closed'; x.closedWhy='superseded'; } });
  const known=state.flawBelief[sub]===1; /* already confirmed by an inspection */
  state.flawBelief[sub]=known?1:est;
  state.invSeq=(state.invSeq||0)+1;
  const inv={id:'inv'+state.invSeq, missionId:ctx.m.id, mName:ctx.m.name, sub, abs:absDay(), kind:outcome.kind, flight:ctx.transactionId||null,
    basis:round2(Math.max(0.5,ctx.flightExpense||0)), est:known?1:est, finding:known?'flaw':null, status:'open', program:null, closedWhy:null, reads:outcome.fault?plainRecord(outcome.fault.reads):null, sound:[]};
  state.investigations.push(inv);
  if(state.investigations.length>INV_KEEP) state.investigations=state.investigations.slice(-INV_KEEP);
  log('bad',`Investigation opened — ${ctx.m.name}: ${(SUBSYS_LABEL[sub]||sub).toLowerCase()}. ${known?'A known design flaw struck again.':`Design flaw or one-off? Estimate ${Math.round(est*100)}% flaw.`}`);
  return inv;
}
function invTestFlights(){ return state.research.autonomous_test_program?INV_TEST_FLIGHTS_AUTO:INV_TEST_FLIGHTS; }
function investigationById(id){ return (state.investigations||[]).find(x=>x.id===id)||null; }
function invProgramQuote(inv,kind){
  const p=INV_PROGRAMS[kind]; if(!inv||!p) return null;
  let months=p.months, cost=round2(Math.max(p.floor, p.costFrac*inv.basis));
  let note='';
  if(kind==='inspect'&&state.research.engine_test_stands){ months=1/3; cost=round2(cost*0.5); note='failure telemetry: half price, ~10 days'; } /* Phase 3 */
  if(kind==='test'&&state.research.autonomous_test_program){ cost=round2(cost*0.5); note=`autonomous testing: half price, ${INV_TEST_FLIGHTS_AUTO} flights`; } /* Phase 3 */
  if(kind==='redesign'&&SUBSYS_SPECIALISTS[inv.sub]&&!(bestSpecialistSkill(inv.sub)>0)){ months+=1; cost=round2(cost*1.3); note=`no ${(SUBSYS_LABEL[inv.sub]||inv.sub).toLowerCase()} specialist: +1 mo, +30%`; }
  return {kind, icon:p.icon, label:p.label, months, cost, note};
}
/* OV-F2: repair the part the readings point to. Half the price of a redesign, and it does nothing if the guess is wrong */
function partFixQuote(inv,part){ const def=inv&&FAULTS[inv.sub]; return inv&&inv.status==='open'&&!inv.program&&inv.reads&&def&&def.parts[part]&&!(inv.sound||[]).includes(part)?Object.assign(invProgramQuote(inv,'fix'),{part}):null; }
function completePartFix(inv,name,flaw){
  const sub=inv.sub, part=inv.program.part, label=FAULTS[sub].parts[part], was=state.flawPart&&state.flawPart[sub];
  if(flaw&&(!was||was===part)){ delete state.flaws[sub]; delete state.flawPart[sub]; delete state.flawBelief[sub];
    inv.finding='flaw'; inv.fixed=part; inv.status='closed'; inv.closedWhy='redesigned'; recordInvestigation(inv,'ok',`the ${label} had a design flaw, now fixed`); log('ok',`🔧 ${inv.mName}: the ${label} did have a design flaw. It is fixed.`); return; }
  const left=Object.keys(FAULTS[sub].parts).length-(inv.sound=inv.sound||[]).length; inv.sound.push(part);
  if(!flaw&&left<=1){ delete state.flawBelief[sub]; inv.finding='oneoff'; inv.est=0; inv.status='closed'; inv.closedWhy='oneoff'; recordInvestigation(inv,'ok',`every suspect part of the ${name} was sound`); log('ok',`🔧 ${inv.mName}: the ${label} was sound too. The ${name} failure was a one-off.`); return; }
  if(inv.finding!=='flaw'){ const e=inv.est*(left-1)/left; inv.est=Math.round(e/(e+1-inv.est)*1000)/1000; state.flawBelief[sub]=inv.est; }
  log('note',`🔧 ${inv.mName}: the ${label} was sound. ${inv.finding==='flaw'?'The flaw is in another part.':'It was another part, or a one-off.'}`);
}
function investigationActions(inv){
  if(!inv||inv.status!=='open'||inv.program) return [];
  const out=[];
  if(inv.finding==null) out.push(invProgramQuote(inv,'inspect'));
  out.push(invProgramQuote(inv,'test'));
  out.push(invProgramQuote(inv,'redesign'));
  return out;
}
function startInvestigationProgram(id,kind,part){
  if(!guardOrdinaryAction('Failure investigation')) return false;
  const inv=investigationById(id), q=inv&&(kind==='fix'?partFixQuote(inv,part):investigationActions(inv).find(x=>x.kind===kind));
  if(!q||state.money<q.cost) return false;
  state.money=round2(state.money-q.cost); bookCash(-q.cost,'tests',`Investigation: ${inv.mName}`); recordInquiry(inv,q.cost);
  inv.program={kind, part:q.part||null, cost:q.cost, startAbs:absDay(), doneAbs:absDay()+Math.round(q.months*DAYS_PER_MONTH)};
  log('note',`${q.icon} ${q.label} — ${(SUBSYS_LABEL[inv.sub]||inv.sub).toLowerCase()} (${inv.mName}): ${fM(q.cost)}, results ${dayToDate(inv.program.doneAbs)}.`);
  render(); return true;
}
function acceptInvestigationRisk(id){
  const inv=investigationById(id); if(!inv||inv.status!=='open'||inv.program) return false;
  inv.status='closed'; inv.closedWhy='accepted'; knockAccepted(inv); recordInvestigation(inv,'note',`risk accepted on the ${(SUBSYS_LABEL[inv.sub]||inv.sub).toLowerCase()}${inv.finding==='flaw'?', with its flaw known':', with the cause unproven'}`);
  log('note',`Risk accepted on the ${(SUBSYS_LABEL[inv.sub]||inv.sub).toLowerCase()} (${inv.mName}) — flying it as it is.`);
  render(); return true;
}
function completeInvestigationProgram(inv){
  const kind=inv.program.kind, sub=inv.sub, name=(SUBSYS_LABEL[sub]||sub).toLowerCase(), flaw=!!(state.flaws&&state.flaws[sub]);
  inv.program.done=true;
  if(kind==='inspect'){
    inv.finding=flaw?'flaw':'oneoff'; inv.est=flaw?1:0;
    if(flaw){ state.flawBelief[sub]=1; recordInvestigation(inv,'bad',`a design flaw in the ${name}`); log('bad',`🔍 Inspection result — ${inv.mName}: a design flaw in the ${name}. Until it is redesigned, ${name} failures are ${FLAW_MULT}× as likely.`); }
    else { delete state.flawBelief[sub]; inv.status='closed'; inv.closedWhy='oneoff'; recordInvestigation(inv,'ok',`the ${name} failure was a one-off`); log('ok',`🔍 Inspection result — ${inv.mName}: the ${name} failure was a one-off. Nothing to fix; fly with confidence.`); }
    inv.program=null; /* the investigation stays open on a flaw: redesign, test, or accept */
  } else if(kind==='test'){
    const nFl=invTestFlights();
    state.subsysTest=state.subsysTest||{}; state.subsysTest[sub]={mult:INV_TEST_MULT, flights:nFl};
    inv.status='closed'; inv.closedWhy='tested'; recordInvestigation(inv,'ok',`${name} tested for the next ${nFl} flights${inv.finding==='flaw'?', the flaw still there':''}`);
    log('ok',`🧪 Integrated testing done — ${name} failures halved on the next ${nFl} flights that fly it.${inv.finding==='flaw'?' The flaw itself is still there.':''}`);
  } else if(kind==='fix'){ completePartFix(inv,name,flaw); inv.program=null;
  } else if(kind==='redesign'){
    if(state.flawPart) delete state.flawPart[sub]; if(state.flaws) delete state.flaws[sub]; if(state.flawBelief) delete state.flawBelief[sub];
    state.subsysTrim=state.subsysTrim||{}; state.subsysTrim[sub]=Math.max(INV_TRIM_FLOOR, round2((state.subsysTrim[sub]||1)*INV_TRIM));
    inv.finding=flaw?'flaw':(inv.finding||'oneoff'); inv.status='closed'; inv.closedWhy='redesigned'; recordInvestigation(inv,'ok',`${name} redesigned, ${flaw?'flaw removed':'no flaw found'}`);
    log('ok',`🛠 Redesign complete — ${inv.mName}: ${flaw?`the ${name} design flaw is gone`:`no flaw found, but the ${name} is sturdier`}; ${name} failures permanently ×${state.subsysTrim[sub]}.`);
  }
  if(kind==='inspect'||kind==='redesign') knockProven(inv,flaw); /* OV-C6.7 */
  try{ timeInterrupt(`Investigation results: ${name}`); }catch(e){} /* results are worth stopping the clock for */
}
function tickInvestigations(){
  const list=state.investigations; if(!list||!list.length) return;
  const now=absDay();
  for(const inv of list) if(inv.program&&!inv.program.done&&inv.program.doneAbs<=now) completeInvestigationProgram(inv);
}
function consumeSubsysTestCredits(m,v,sim,crewed){
  const t=state.subsysTest; if(!t||!Object.keys(t).length) return;
  const present=new Set(subsystemFragilities(m,v,sim,crewed).map(f=>f.key));
  for(const sub of Object.keys(t)){ if(!present.has(sub)) continue; t[sub].flights--; if(t[sub].flights<=0) delete t[sub]; }
}
/* the believed odds with and without the open flaw estimate — what "accept the risk" costs on the bench rocket */
function investigationRiskOdds(inv){
  try{ const m=curMission(), v=computeVehicle(), sim=m.profile?simulateMission(m):null;
    const now=effectiveReliability(m,v,sim,!!m.crew); const b=state.flawBelief[inv.sub]; delete state.flawBelief[inv.sub];
    const clean=effectiveReliability(m,v,sim,!!m.crew); if(b!=null) state.flawBelief[inv.sub]=b;
    const present=subsystemFragilities(m,v,sim,!!m.crew).some(f=>f.key===inv.sub);
    return {now, clean, present}; }catch(e){ return null; }
}
/* ---------- One-more-launch: the flight debrief (2026-11-18) ----------
   Every settled flight leaves state.lastDebrief: what happened (outcome, the subsystem that governed it,
   the reliability it flew at, a close call on a success), what it earned (payout, rep, science) and what it
   opened (missions that became flyable). The Design Bench turns it into up to three concrete next moves
   (debriefNextMoves in render.js). Presentation and planning only: it never changes an outcome. */
function debriefSnapshot(){
  let flyable=[]; try{ flyable=MISSIONS.filter(x=>!state.completed[x.id]&&missionFlyable(x)).map(x=>x.id); }catch(e){}
  return {money:state.money, rep:state.rep, sci:state.science||0, flyable};
}
function recordFlightDebrief(ctx, outcome, before, revenue, testLevel, ops, inv){
  if(!ctx||!ctx.m||!outcome) return null;
  const m=ctx.m, after=debriefSnapshot(), kind=outcome.kind||'success';
  const nm=outcome.nearMiss;
  state.lastDebrief={v:1, abs:absDay(), missionId:m.id, name:m.name, kind, success:kind==='success',
    subsystem:outcome.subsystem||null, phase:outcome.failPhase||(outcome.subsystem?livePhaseOf(outcome.subsystem):null),
    rel:Math.round(((outcome.shown||outcome).rel||0)*1000)/1000, lost:endedInClimb(outcome)&&kind!=='scrub'&&outcome.lost||null, flown:/^(success|partial)$/.test(kind)&&outcome.flown||null, landing:ops&&ops.landing||null, story:outcome.story?String(outcome.story).slice(0,240):null,
    nearMiss:nm?{key:nm.key, label:nm.label, margin:Math.round((nm.margin||0)*1000)/1000}:null,
    first:!ctx.routine&&kind==='success', crewed:!!ctx.crewed, testLevel:testLevel||0, rehearsed:!!ctx.rehearsed,
    /* an in-flight anomaly call: an operations story, not a hardware one — the card offers ops remedies */
    invId:inv?inv.id:null, flight:ctx.transactionId||null,
    anomaly:ops&&ctx.ev?{id:ctx.ev.id, title:String(ctx.ev.title||'in-flight anomaly'), decided:!!ops.outcomeOverride}:null,
    revenue:round2(revenue||0), rep:Math.round(after.rep-((before&&before.rep)||0)), sci:round2(after.sci-((before&&before.sci)||0)),
    opened:after.flyable.filter(id=>id!==m.id&&!((before&&before.flyable)||[]).includes(id)), dismissed:false};
  return state.lastDebrief;
}
function dismissDebrief(){ if(state.lastDebrief){ state.lastDebrief.dismissed=true; render(); } }
/* Bench "Resize": the smallest propellant change that closes a Δv shortfall (1% margin) while keeping
   TWR > 1.05 and the pad limit. Single-leg missions size one launch-vehicle stage. Multi-leg missions
   (decision-loop Phase 0, 2026-11-18) can also size the transfer stage or lander, and when one tank can't
   do it alone, size the short in-space stage for its own burns and then the launch vehicle that lifts it.
   The cheapest build wins. A planning aid; the player still decides whether to commit. Probes candidate
   loads on state and always restores. When nothing fits it says which leg is short and by how much. */
const AUTOSIZE_MARGIN=1.01, AUTOSIZE_MIN_TWR=1.05, AUTOSIZE_CHAIN_MARGIN=1.02; /* a little headroom per coupled stage so the chain settles */
const AUTOSIZE_MODULE_SLOTS={transfer:{key:'transfer', label:'transfer stage', max:400},
  descent:{key:'descent', label:'descent stage', max:60}, ascent:{key:'ascent', label:'ascent stage', max:40}};
function autoSizeSlots(m){
  const slots=state.stages.map((s,i)=>({id:'lv'+i, stage:i, label:`stage ${i+1}`, max:1000,
    get:()=>state.stages[i].prop, set:p=>{ state.stages[i].prop=p; }}));
  if(m.profile){ const mods=m.modules||[], want=[];
    if(mods.includes('transfer')) want.push('transfer');
    if(mods.includes('lander')) want.push('descent','ascent');
    want.forEach(k=>{ const d=AUTOSIZE_MODULE_SLOTS[k]; if(state[d.key]) slots.push({id:k, module:k, label:d.label, max:d.max,
      get:()=>state[d.key].prop, set:p=>{ state[d.key].prop=p; }}); }); }
  return slots;
}
function autoSizeLegShort(sim){
  const l=(sim&&sim.legs||[]).find(x=>!x.pass); if(!l) return null;
  return {name:l.name, by:l.by, cap:l.cap||0, dv:l.dv, short:Math.max(0,Math.round(l.dv-(l.cap||0)))};
}
function autoSizePlan(m){
  m=m||curMission();
  if(!m) return {ok:false, why:'No mission on the bench.'};
  const multi=!!m.profile, need=multi?null:effectiveReqDv(m), cap=padMassCap();
  const legsOK=sim=>!!sim&&sim.ok&&sim.legs.every(l=>l.isru||l.cap>=l.dv*AUTOSIZE_MARGIN);
  const measure=()=>{ const v=computeVehicle(), sim=multi?simulateMission(m):null;
    const fly=v.twr>AUTOSIZE_MIN_TWR&&v.liftoff<=cap;
    return {v, sim, ok:fly&&(multi?legsOK(sim):v.totalDv>=need*AUTOSIZE_MARGIN)}; };
  const odds=(v,sim)=>effectiveReliability(m,v,sim,m.crew>0); /* the go/no-go figure, taken while that design is loaded */
  const v0=computeVehicle(), sim0=multi?simulateMission(m):null, rel0=odds(v0,sim0);
  if(multi?(sim0&&sim0.ok):v0.totalDv>=need) return {ok:false, fits:true, why:multi?'Every leg already closes.':'This rocket already has the Δv.'};
  const slots=autoSizeSlots(m), orig=slots.map(s=>s.get()), restore=()=>slots.forEach((s,i)=>s.set(orig[i]));
  /* the smallest load on one slot (others as they stand) that makes test() pass, rounded up to 0.1 t */
  const minLoad=(slot,test)=>{ const p0=slot.get(); let hi=p0, ok=false;
    for(let k=0;k<24&&hi<slot.max;k++){ hi=Math.min(slot.max, hi*1.4+0.1); slot.set(hi); if(test()){ ok=true; break; } }
    if(!ok){ slot.set(p0); return null; }
    const found=hi; let lo=p0; for(let k=0;k<32&&hi-lo>.004;k++){ const mid=(lo+hi)/2; slot.set(mid); if(test()) hi=mid; else lo=mid; }
    let to=Math.min(slot.max, Math.ceil(hi*10-1e-9)/10); slot.set(to);
    /* tank structure steps can make Δv non-monotonic in load: walk up to the load that is known to pass */
    while(!test()&&to<found){ to=Math.min(found, Math.round(to*10+1)/10); slot.set(to); }
    if(!test()){ slot.set(p0); return null; } return to; };
  const full=()=>measure().ok;
  let best=null, chainShort=null;
  const consider=changes=>{ const r=measure(); if(r.ok&&(!best||r.v.buildCost<best.cost)) best={changes, v:r.v, sim:r.sim, cost:r.v.buildCost, rel:odds(r.v,r.sim)}; };
  try{
    /* one tank */
    slots.forEach((s,i)=>{ restore(); const to=minLoad(s,full); if(to!=null) consider([{slot:s.id, stage:s.stage, module:s.module, label:s.label, from:orig[i], to}]); });
    /* multi-leg: size each short in-space stage for its own burns (uppermost first — its mass is what the
       stages below must push), then the launch-vehicle stage that lifts the result */
    if(multi&&!best){ restore(); const chain=[];
      const own=mod=>()=>simulateMission(m).legs.filter(l=>l.by===mod).every(l=>l.isru||l.cap>=l.dv*AUTOSIZE_CHAIN_MARGIN);
      /* the in-space stages ride on each other (a fuller transfer stage is more mass for the lander to
         carry, and the reverse), so repeat the pass until every stage closes its own burns */
      const mods=slots.filter(x=>x.module).reverse(); let stuck=false;
      for(let round=0;round<12&&!stuck;round++){ let changed=false;
        mods.forEach(sl=>{ if(stuck||own(sl.module)()) return; if(minLoad(sl,own(sl.module))==null) stuck=true; else changed=true; });
        if(!changed) break; }
      if(!stuck&&mods.every(sl=>own(sl.module)())) mods.forEach(sl=>{ const i=slots.indexOf(sl); if(sl.get()!==orig[i]) chain.unshift({slot:sl.id, module:sl.module, label:sl.label, from:orig[i], to:sl.get()}); });
      else stuck=true;
      if(!stuck&&chain.length) chainShort=autoSizeLegShort(simulateMission(m));
      if(!stuck&&chain.length){
        if(full()) consider(chain.slice());
        else slots.forEach((lv,j)=>{ if(lv.module) return; const keep=lv.get(), lvTo=minLoad(lv,full);
          if(lvTo!=null) consider(chain.concat([{slot:lv.id, stage:lv.stage, label:lv.label, from:orig[j], to:lvTo}]));
          lv.set(keep); });
      } }
  } finally { restore(); }
  if(!best){
    const leg=multi?autoSizeLegShort(sim0):null;
    if(chainShort) return {ok:false, leg:chainShort, why:`Sizing the in-space stages for their own burns leaves ${chainShort.name} ${fI(chainShort.short)} m/s short (${fI(chainShort.cap)} of ${fI(chainShort.dv)}), and launch-vehicle propellant alone can’t make it up — it needs a stronger engine or another stage.`};
    return {ok:false, leg, why:leg
      ?`${leg.name} is ${fI(leg.short)} m/s short (${fI(leg.cap)} of ${fI(leg.dv)}) and more propellant alone can’t close it — a stronger engine or another stage is needed.`
      :'More propellant alone can’t close the gap — add an engine or a stage.'};
  }
  const c0=best.changes[0];
  return {ok:true, missionId:m.id, multi, need, dvBefore:v0.totalDv, costBefore:v0.buildCost, twrBefore:v0.twr, relBefore:rel0, legsBefore:sim0?sim0.legs.filter(l=>l.pass).length:0, changes:best.changes,
    stage:c0.stage, module:c0.module, from:c0.from, to:c0.to, dv:best.v.totalDv, cost:best.cost, twr:best.v.twr, rel:best.rel,
    legs:multi&&best.sim?best.sim.legs.length:0};
}
function autoSizeChangeText(p){ return (p.changes||[]).map(c=>`${c.label} propellant ${c.from.toFixed(1)} → ${c.to.toFixed(1)} t`).join(' + '); }
function applyAutoSize(){
  if(!guardOrdinaryAction('Vehicle redesign')) return false;
  const p=autoSizePlan(); if(!p.ok) return false;
  const m=missionById(p.missionId);
  log('note',`Resized for ${m?m.name:'this mission'}: ${autoSizeChangeText(p)} (${p.multi?(p.legs===2?'both legs close':`all ${p.legs} legs close`):`Δv ${Math.round(p.dvBefore).toLocaleString()} → ${Math.round(p.dv).toLocaleString()} m/s`}, build ${fM(p.costBefore)} → ${fM(p.cost)}).`);
  const slots=autoSizeSlots(m||curMission());
  p.changes.forEach(c=>{ const s=slots.find(x=>x.id===c.slot); if(s) s.set(c.to); });
  render();
  return true;
}
function setProp(i,v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.stages[i].prop=Math.max(0.1,Math.min(1000,parseFloat(v)||0.1));render();}
function setStageDia(i,v){ if(!guardOrdinaryAction('Vehicle redesign')) return false;if(!state.stages[i])return; state.stages[i].dia=clampA(parseFloat(v)||1,GEO_DIA_MIN,GEO_DIA_MAX); render(); } // BC3: per-stage diameter
// Bench customization slice 1: livery controls (cosmetic only)
function ensureLivery(){ if(!state.livery) state.livery=defaultLivery(); return state.livery; }
function setLiveryBody(v){ if(!guardOrdinaryAction('Vehicle redesign')) return false;ensureLivery().body=v; render(); }
function setLiveryAccent(v){ if(!guardOrdinaryAction('Vehicle redesign')) return false;ensureLivery().accent=v; render(); }
function setLiveryNose(v){ if(!guardOrdinaryAction('Vehicle redesign')) return false;ensureLivery().nose=v; render(); }
function setLiveryName(v){ if(!guardOrdinaryAction('Vehicle redesign')) return false;ensureLivery().name=(v||'').slice(0,24); render(); }
// Saved designs (blueprints) card
function renderBlueprints(){
  const el=$('blueprintsCard'); if(!el) return;
  const list=blueprints();
  const seen=hangarCardTab()==='keep'?curMission():null;
  const rows=list.map(b=>{ const fit=seen&&designFits(b.spec,seen); return `<div style="display:flex;align-items:center;gap:8px;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)">
      <span style="min-width:0"><b>${esc(b.name)}</b> <span class="dim" style="font-size:12px">${b.summary||''} · ${b.born||''}</span>${fit?`<br><span style="font-size:12px;color:var(${fit.ok?'--ok':'--warn'})">${esc(fit.text)}</span>`:''}</span>
      <span style="display:flex;gap:5px;flex-shrink:0">
        <button class="btn" style="font-size:12px;padding:3px 9px" onclick="loadBlueprint('${b.id}')">Load</button>
        <button class="btn ghost danger" style="font-size:12px;padding:3px 8px" onclick="deleteBlueprint('${b.id}')" title="Delete">✕</button>
      </span></div>`; }).join('') || '<div class="dim" style="font-size:12px;margin-top:4px">No saved designs yet — save the current build to reload it later (captures stages, geometry, boosters, livery & parts).</div>';
  el.innerHTML=`<h2>💾 Saved Designs</h2>
    <div class="row"><input type="text" id="bpName" maxlength="28" placeholder="Name this design" style="flex:1"><button class="btn" onclick="saveBlueprint()">Save current</button></div>
    ${rows}`;
}
// BC2: performance-parts controls
function ensureParts(){ if(!state.parts) state.parts=defaultParts(); return state.parts; }
function setPart(slot,value){ if(!guardOrdinaryAction('Vehicle redesign')) return false; if(!partUnlocked(slot,value)) return false; ensureParts()[slot]=value; render(); }
function partHazardText(slot,id){
  const p=PART_TABLES[slot][id], k=partHazard(slot,id), pct=Math.round((k-1)*100), sub=(SUBSYS_LABEL[PART_SUBSYS[slot]]||'').toLowerCase();
  const now=pct===0?'':`${pct>0?'+':'−'}${Math.abs(pct)}% ${sub} failure risk.`;
  const q=partQualFlights(slot,id); if(!p.adv||q>=PART_QUAL_FLIGHTS) return now;
  const end=Math.round((p.haz-1)*100);
  return `<span style="color:var(--warn)">New technology: ${now} Qualified ${q}/${PART_QUAL_FLIGHTS} — each success brings it toward ${end>0?'+':'−'}${Math.abs(end)}%.</span>`;
}
function renderParts(){
  const el=$('partsCard'); if(!el) return;
  const p=curParts();
  const crewed=!!(curMission()&&curMission().crew>0);
  const m=curMission();
  const group=(slot, table, sel, opts)=>{
    const ignored=slot==='fairing'&&crewed;
    let o=null; try{ o=m&&!ignored?partOptions(slot,m):null; }catch(e){}
    const btns=Object.keys(table).map(k=>{ const open=partUnlocked(slot,k), need=open?null:RESEARCH.find(r=>r.id===table[k].research);
      return `<button class="btn ${sel===k?'':'ghost'}" ${open?'':'disabled'} title="${open?'':'Needs '+(need?need.name:table[k].research)}" style="font-size:12px;padding:4px 8px" onclick="setPart('${slot}','${k}')">${open?'':'🔒 '}${table[k].name}${open&&o&&o[k]?` · ${(o[k].odds*100).toFixed(1)}%`:''}</button>`; }).join(' ');
    return `<div style="margin-top:8px"><div class="mission-tag" style="text-align:left">${opts.label}</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin:4px 0">${btns}</div>
      <div class="dim" style="font-size:12px">${table[sel].desc}${ignored?'':' '+partHazardText(slot,sel)}</div>${opts.note||''}</div>`;
  };
  el.innerHTML=`<h2>🔧 Performance Parts</h2>
    ${group('tank', TANK_MATERIALS, p.tank, {label:'Tank material (structure σ) · odds with each'})}
    ${group('avionics', AVIONICS, p.avionics, {label:'Avionics / guidance · odds with each'})}
    ${group('fairing', FAIRINGS, p.fairing, {label:'Payload fairing', note:crewed?`<div class="dim" style="font-size:12px;color:var(--warn)">Crewed flight — flies a capsule; fairing choice is ignored this mission.</div>`:coverNote(m)})}`;
}
function renderLivery(){
  const el=$('liveryCard'); if(!el) return;
  const l=curLivery();
  const noseBtn=(id,label)=>`<button class="btn ${l.nose===id?'':'ghost'}" style="font-size:12px;padding:4px 9px" onclick="setLiveryNose('${id}')">${label}</button>`;
  el.innerHTML=`<h2>🎨 Livery</h2>
    <div class="row"><label>Name</label><input type="text" maxlength="24" value="${esc(l.name||'')}" placeholder="e.g. Vanguard" onchange="setLiveryName(this.value)" style="flex:1"></div>
    <div class="row"><label>Body</label><input type="color" value="${l.body}" onchange="setLiveryBody(this.value)" style="width:46px;padding:2px"><span class="dim" style="font-size:12px">hull color</span></div>
    <div class="row"><label>Accent</label><input type="color" value="${l.accent}" onchange="setLiveryAccent(this.value)" style="width:46px;padding:2px"><span class="dim" style="font-size:12px">stripe + roundel</span></div>
    <div class="row"><label>Nose</label><div style="display:flex;gap:5px;flex-wrap:wrap">${noseBtn('auto','Ogive')}${noseBtn('cone','Cone')}${noseBtn('blunt','Blunt')}</div></div>
    <div class="dim" style="font-size:12px;margin-top:2px">Nose style applies to uncrewed payload fairings; crewed flights fly a capsule.</div>`;
}
function setTransferEng(v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.transfer.eng=v;render();}
function setTransferProp(v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.transfer.prop=Math.max(0.1,Math.min(400,parseFloat(v)||0.1));render();}
function setDepotUse(v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.depotUse=Math.max(0,Math.min(state.depot,parseFloat(v)||0));render();}
function setAssembleOrbit(on){ if(!guardOrdinaryAction('Vehicle redesign')) return false;state.assembleOrbit=!!on; render(); } // #6: orbital-assembly route toggle
function toggleRecovery(){ if(!guardOrdinaryAction('Vehicle redesign')) return false;if(!recoveryAvailable()) return; state.recovery=!state.recovery; if(state.recovery&&!(state.landBy&&backCan(state.landBy.by))) state.landBy={by:backBy(),keep:.1}; render(); } // M5: fit/remove first-stage recovery
function setDescentEng(v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.descent.eng=v;render();}
function setDescentProp(v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.descent.prop=Math.max(0.1,Math.min(60,parseFloat(v)||0.1));render();}
function setAscentEng(v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.ascent.eng=v;render();}
function setAscentProp(v){if(!guardOrdinaryAction('Vehicle redesign')) return false;state.ascent.prop=Math.max(0.1,Math.min(40,parseFloat(v)||0.1));render();}
function setEclss(id){ if(!guardOrdinaryAction('Vehicle redesign')) return false;const t=ECLSS[id]; if(t.research && !state.research[t.research]) return; state.eclss=id; render(); }
function testLevelUnlocked(i){ return !(i>=2&&!state.research.flight_qualification); } /* Phase 3: the uncrewed test flight needs Flight Qualification */
function setTestLevel(n){ if(!guardOrdinaryAction('Test-campaign planning')) return false; if(!testLevelUnlocked(n)) return false; state.testLevel=n; render(); }
function selectMission(id){if(!guardOrdinaryAction('Mission selection')) return false;const m=missionById(id); if(!m||state.rep<m.minRep)return; if(!missionTechMet(m))return; state.activeMission=id; closeLiveModal(); state.tab='bench'; render();}
function reqsMet(r){
  return r.req.every(q=>state.research[q]) && (!r.reqMissionDone || state.completed[r.reqMissionDone]);
}
// I5: shared "actually start it" mutation for both the manual buy and the queued auto-start.
function startResearchProject(r, viaQueue, crash){
  const sciNeed=sciGateCost(r), cost=crash?crashCost(r):rdCostOf(r), months=crash?crashMonths(r):r.months;
  state.money=round2(state.money-cost); bookCash(-cost,'research',r.name,r.id);
  if(sciNeed) state.science=round2((state.science||0)-sciNeed);
  state.activeResearch={id:r.id, monthsLeft:months, rushed:0, crash:!!crash||undefined};
  if(crash) log('note',`Crash program started: ${r.name} — ${eraName(r.eraMin)}-era technology pulled forward (${fM(cost)}, ${months} mo)${sciNeed?` · ${sciNeed} ⚛ science invested`:''}.`);
  else log('note',`R&D started: ${r.name} (${r.months} mo)${sciNeed?` · ${sciNeed} ⚛ science invested`:''}.${viaQueue?' Auto-started from the queue.':' It advances while you build and fly.'}`);
}
/* ---------- Spine step 5b: crash programs ----------
   A node from the NEXT era (one beyond the world's current era) can be pulled forward at a steep premium:
   CRASH_COST_MULT the price and CRASH_TIME_MULT the time. The design doc's own pillar ("an aggressive player
   can pull future tech forward at high R&D cost and risk"), and a permanent use for surplus cash. Only one era
   ahead; prerequisites and science gates still apply. */
const CRASH_COST_MULT=2.5, CRASH_TIME_MULT=1.5;
function crashCost(r){ return round2(rdCostOf(r)*CRASH_COST_MULT); }
function crashMonths(r){ return Math.ceil((r.months||1)*CRASH_TIME_MULT); }
function crashEligible(r){ return !!(r && !state.research[r.id] && !researchEraMet(r) && (r.eraMin||0)===eraIndex(currentEra())+1 && reqsMet(r)); }
function crashResearch(id){
  if(!guardOrdinaryAction('Starting research')) return false;
  const r=RESEARCH.find(x=>x.id===id);
  if(!crashEligible(r) || state.activeResearch) return false;
  if(state.money<crashCost(r) || !sciGateMet(r)) return false;
  startResearchProject(r, false, true);
  if(state.money<0) gameOver(); else render();
  return true;
}
function buyResearch(id){
  if(!guardOrdinaryAction('Starting research')) return false;
  const r=RESEARCH.find(x=>x.id===id);
  if(state.research[id]||state.activeResearch) return; // one project at a time
  if(!researchEraMet(r)) return; // C6(b): the era gate is enforced here, not only in the UI state
  if(!reqsMet(r)) return;
  if(state.money < rdCostOf(r)) return; // CE3(a): doctrine-adjusted R&D price
  if(!sciGateMet(r)) return; // #1: flagship deep-tech also costs banked science to start
  startResearchProject(r, false);
  if(state.money<0) gameOver(); else render();
}
// I5: research queue (depth 1) — "queue this as next" works even on a currently-locked node
// (the common case: you're mid-project and already know the next step in the chain), since the
// real eligibility/affordability check happens for real at start time, not at queue time.
function queueResearchNext(id){
  if(!guardOrdinaryAction('Research planning')) return false;
  if(state.research[id] || (state.activeResearch && state.activeResearch.id===id)) return;
  state.researchNext=id; render();
}
function clearResearchNext(){ if(!guardOrdinaryAction('Research planning')) return false; state.researchNext=null; render(); }
// #14: pin/unpin a (possibly still-locked) node as the standing planning goal. Unlike researchNext
// (a depth-1 auto-start queue), this doesn't buy anything — it's purely a highlight/tracking aid over
// the node's full prereq chain, so it's fine to pin something many steps away that isn't reqsMet yet.
function pinResearchGoal(id){
  if(!guardOrdinaryAction('Research planning')) return false;
  const r=RESEARCH.find(x=>x.id===id); if(!r || state.research[id]) return; // no such node, or already researched — nothing to plan toward
  state.researchGoal=(state.researchGoal===id)?null:id; render();
}
function clearResearchGoal(){ if(!guardOrdinaryAction('Research planning')) return false; if(state.researchGoal){ state.researchGoal=null; render(); } }
// Tried right after a project completes (the common case) AND every monthly tick (the "became
// affordable/unlocked later" case) — idempotent either way since it no-ops once activeResearch
// is set. Leaves the pick queued (retried later) rather than clearing it if reqs/cost aren't met
// yet; only clears it if the node turns out to already be researched (stale pick).
function tryStartQueuedResearch(){
  if(state.activeResearch || !state.researchNext) return;
  const r=RESEARCH.find(x=>x.id===state.researchNext);
  if(!r || state.research[r.id]){ state.researchNext=null; return; }
  if(!researchEraMet(r) || !reqsMet(r) || !sciGateMet(r) || state.money<rdCostOf(r)) return; // C6(b): era gate here too — this path calls startResearchProject directly, bypassing buyResearch's check. Left queued (not cleared), same as the other not-yet-met cases, so it fires when the era arrives.
  state.researchNext=null;
  startResearchProject(r, true);
  if(state.money<0) gameOver();
}

// M-Rush: pour extra capital into the active R&D project to shave a month off
// its timeline. Cost scales quadratically with how many months have already
// been rushed off THIS project, so rushing the last month of a long project
// costs much more than the first. Floors at 1 month remaining (can't rush to
// instant completion in the same tick — completeResearch() still needs the
// final advance() to land).
const RUSH_BASE_COST = 0.8; // $M for the 1st month rushed off any project
function rushCost(rushedSoFar){ return RUSH_BASE_COST*Math.pow(rushedSoFar+1,2); }
function rushResearch(){
  if(!guardOrdinaryAction('R&D acceleration')) return false;
  const ar=state.activeResearch; if(!ar) return;
  if(ar.monthsLeft<=1) return; // floor: can't rush below 1 month
  const cost=rushCost(ar.rushed||0);
  if(state.money<cost) return;
  state.money-=cost; bookCash(-cost,'research',`${(RESEARCH.find(x=>x.id===ar.id)||{}).name} rushed`,ar.id); ar.monthsLeft--; ar.rushed=(ar.rushed||0)+1;
  const r=RESEARCH.find(x=>x.id===ar.id);
  log('note',`R&D rush: spent ${fM(cost)} to shave a month off ${r.name} — ${fmtTimeLeft(ar.monthsLeft)} left.`);
  if(state.money<0) gameOver(); else render();
}
// M14: spend accumulated science (not money) to complete a month of research
const SCI_RUSH_BASE = 6;
function sciRushCost(rushedSoFar){ return Math.round(SCI_RUSH_BASE*(rushedSoFar+1)); } // 6, 12, 18, ...
function applyScience(){
  if(!guardOrdinaryAction('R&D acceleration')) return false;
  const ar=state.activeResearch; if(!ar) return;
  if(ar.monthsLeft<=1) return;
  const cost=sciRushCost(ar.sciRushed||0);
  if((state.science||0)<cost) return;
  state.science=round2(state.science-cost); ar.monthsLeft--; ar.sciRushed=(ar.sciRushed||0)+1;
  const r=RESEARCH.find(x=>x.id===ar.id);
  log('note',`Applied ${cost} science to ${r.name} — a month of lab work done, ${fmtTimeLeft(ar.monthsLeft)} left.`);
  render();
}

/* ---------- M6: personnel helpers ---------- */
function personById(id){
  for(const P of STAFF_POOLS){ const p=P.list.find(x=>x.id===id); if(p) return p; }
  return proceduralDefs().find(x=>x.id===id);
}
function staffRecord(id){ return state.staff.find(s=>s.id===id); }
function isHired(id){ return !!staffRecord(id); }

/* ---------- BACKLOG #68: staff aging/retirement + procedural replacement pool ----------
   Age is derived, not stored per-tick: a staff record stamps birthYear once at hire (self-heals on
   an older save that predates this field — see staffBirthYear). Age/retirement thresholds are
   deterministic per person id (hash-based, no per-record fields needed on the ~40 hand-authored
   named characters). A retirement OR a death (loseAssignedCrew) spawns one procedural candidate of
   the same role/specialty into state.proceduralStaffDefs so the small named rosters never run
   permanently dry across a long campaign; the departure itself is a quiet log line only. */
function staffBirthYear(sr){ if(sr.birthYear==null) sr.birthYear=state.year-startingHireAge(sr.id); return sr.birthYear; }
function staffAge(id){ const sr=staffRecord(id); if(!sr) return null; return state.year-staffBirthYear(sr); }
let _procStaffSeq=0;
function rehydrateProceduralStaffSeq(){
  let max=0;
  for(const p of (state.proceduralStaffDefs||[])){ const m=String(p&&p.id||'').match(/_(\d+)$/); if(m) max=Math.max(max,Number(m[1])||0); }
  _procStaffSeq=max;
}
function _usedStaffNames(){ return new Set(STAFF_POOLS.flatMap(P=>P.list).concat(proceduralDefs()).map(p=>p.name)); }
function generateProceduralCandidate(role, specialty){
  const meta=roleMeta(role); if(!meta) return null;
  const ei=eraIndex(currentEra());
  const used=_usedStaffNames();
  let name, tries=0;
  do{
    const seed=_procStaffSeq+(tries++);
    name=`${FIRST_NAMES[(seed*7+3)%FIRST_NAMES.length]} ${LAST_NAMES[(seed*13+5)%LAST_NAMES.length]}`;
  } while(used.has(name) && tries<40);
  const id=`p_${role}_${++_procStaffSeq}`;
  // Skill/salary track the era's going rate (later hires are trained on more capable tooling),
  // with modest per-hire variance — same shape as the hand-authored roster's skill/salary pairing.
  const variance=(_hashStr(id)%21-10)/100; // ±0.10
  const skill=clampA(0.58+ei*0.045+variance, 0.5, 0.97);
  const salary=clampA(0.44*skill-0.24, 0.04, 0.22);
  const specText=specialty?`${specialty[0].toUpperCase()+specialty.slice(1)} specialist. `:'';
  const def={id, role, name, skill:round2(skill), salary:round2(salary), era:Math.min(ei,7),
    specialty:specialty||undefined, bio:`${specText}New to the program, trained in the current generation of hardware and ready to carry the work forward.`};
  proceduralDefs().push(def);
  return def;
}
// Retirement/replacement for a staffer who is departing (retiring or dying). Generates a same-role
// (and, for engineers, same-specialty) procedural candidate into the hire pool.
function spawnReplacementFor(id){
  const role=roleOf(id); if(!role) return;
  const p=personById(id);
  generateProceduralCandidate(role, p&&p.specialty);
}
// Called from the monthly tick: retires anyone past their (deterministic) retirement age.
function tickRetirements(){
  const retiring=(state.staff||[]).filter(s=>staffAge(s.id)>=retirementAge(s.id)&&!isCrewDeployed(s.id));
  if(!retiring.length) return;
  retiring.forEach(s=>{
    const p=personById(s.id);
    recordLeaving(s.id,'note','retired'); log('note',`${p?p.name:'A staff member'} retired after a long career.`);
    if(state.assignedAstronaut===s.id) state.assignedAstronaut=null;
    spawnReplacementFor(s.id);
  });
  const ids=new Set(retiring.map(s=>s.id));
  state.staff=state.staff.filter(s=>!ids.has(s.id));
  reconcileDeptLeads(); // #19 slice C: succession, same as any other departure
}

/* #19 slice B: career progression. A hired person's EFFECTIVE skill rises above their fixed
   hire-day base as they accrue experience (capped). xp is 0 until slice B starts accruing it,
   so effSkill()==base for a fresh game / slice-A state (balance-neutral). */
const XP_SKILL_SLOPE = 0.0016;  // effective-skill gain per xp point
const XP_SKILL_MAX   = 0.15;    // most a veteran can add over their hire-day base
const SKILL_HARD_CAP = 0.99;    // no one is perfect
const XP_PER_MONTH    = 3;      // base experience a working staff member banks each month
const TRAIN_ACCEL     = 0.5;    // each department training level adds +50% xp accrual for its members
const TRAIN_MAX_LEVEL = 4;      // cap on a department's training investment
const TRAIN_COST_BASE = 1.5;    // $M for the first training level (scales with level + headcount)
const TRAIN_XP_BUMP   = 40;     // immediate xp granted to each member when a training level is bought
const TRAIN_MORALE_BUMP = 4;    // morale lift from a training investment
function staffXp(id){ const sr=staffRecord(id); return sr?(sr.xp||0):0; }
function effSkill(id){
  const p=personById(id); if(!p) return 0;
  const bonus=Math.min(XP_SKILL_MAX, staffXp(id)*XP_SKILL_SLOPE);
  return Math.min(SKILL_HARD_CAP, p.skill + bonus);
}
// veteran gain (effSkill above hire-day base), 0..XP_SKILL_MAX — surfaced in the UI
function skillGain(id){ const p=personById(id); return p?Math.max(0, effSkill(id)-p.skill):0; }
// #19 slice B: department training investment (persistent level that accelerates its xp accrual)
function trainDepartmentCost(deptId){ const lvl=deptState(deptId).training, n=deptMembers(deptId).length; return round2(TRAIN_COST_BASE*(lvl+1)*(1+0.3*n)); }
function canTrainDepartment(deptId){
  const def=departmentDef(deptId); if(!def) return {ok:false,why:'Unknown department.'};
  const ds=deptState(deptId);
  if(deptMembers(deptId).length===0) return {ok:false,why:'No one to train — hire into this department first.'};
  if(ds.training>=TRAIN_MAX_LEVEL) return {ok:false,why:`Training maxed (L${TRAIN_MAX_LEVEL}).`};
  const cost=trainDepartmentCost(deptId);
  if(state.money<cost) return {ok:false,why:'Not enough capital.'};
  return {ok:true,cost};
}
function trainDepartment(deptId){
  if(!guardOrdinaryAction('Department training')) return false;
  const chk=canTrainDepartment(deptId); if(!chk.ok) return;
  state.departments=state.departments||defaultDepartments();
  state.departments[deptId]=state.departments[deptId]||{lead:null,training:0};
  state.money-=chk.cost; bookCash(-chk.cost,'people',`${departmentDef(deptId).name} training`);
  state.departments[deptId].training++;
  deptMembers(deptId).forEach(sr=>{ sr.xp=(sr.xp||0)+TRAIN_XP_BUMP; sr.morale=clampA((sr.morale||50)+TRAIN_MORALE_BUMP,0,100); });
  const def=departmentDef(deptId);
  log('ok', `${def.name} training invested — now L${state.departments[deptId].training}/${TRAIN_MAX_LEVEL} (${fM(chk.cost)}). Members gained experience and morale.`);
  render();
}
// monthly experience accrual for all hired staff (scaled by morale × their department's training level)
function accrueStaffXp(){
  (state.staff||[]).forEach(s=>{
    const dep=deptOfPerson(s.id); const tl=dep?deptState(dep).training:0;
    const mf=Math.max(0.2,(s.morale||50)/100);
    s.xp=(s.xp||0)+XP_PER_MONTH*mf*(1+tl*TRAIN_ACCEL);
  });
}

// Available to hire: not already hired, era unlocked
function availablePool(){
  const ei=eraIndex(currentEra());
  const all=STAFF_POOLS.flatMap(P=>P.list).concat(proceduralDefs());
  return all.filter(p=>{
    if(isHired(p.id)) return false;
    if(p.era>ei) return false;
    return true;
  });
}

// Engineer team aggregate — skill weighted by morale (low morale = skill degraded)
function engTeam(){ return (state.staff||[]).filter(s=>roleOf(s.id)==='eng'); }

/* ---------- #19 departments: derived membership + promotable leads ---------- */
function deptState(id){ const d=(state.departments&&state.departments[id])||{}; return {lead:d.lead!=null?d.lead:null, training:d.training||0}; }
// derived membership: hired staff records belonging to this department
function deptMembers(id){
  const def=departmentDef(id); if(!def) return [];
  return (state.staff||[]).filter(sr=>{
    const p=personById(sr.id); if(!p) return false;
    // engineering departments match by specialty; every other department maps 1:1 to a role.
    if(def.kind==='eng') return roleOf(sr.id)==='eng' && p.specialty===def.specialty;
    return roleOf(sr.id)===def.kind;
  });
}
// which department a hired person belongs to
function deptOfPerson(id){
  const p=personById(id); if(!p) return null;
  const role=roleOf(id);
  if(role==='eng') return p.specialty;
  const def=DEPARTMENTS.find(d=>d.kind===role); // non-eng roles map 1:1 to their department
  return def?def.id:null;
}
// the lead's staff record for a department, or null — self-heals if the lead has left the roster
function deptLeadRecord(id){
  const ds=deptState(id); if(!ds.lead) return null;
  const sr=staffRecord(ds.lead);
  const stillMember = sr && deptMembers(id).some(m=>m.id===ds.lead);
  if(!stillMember){ if(state.departments&&state.departments[id]) state.departments[id].lead=null; return null; }
  return sr;
}
function isDeptLead(personId){ const dep=deptOfPerson(personId); return !!(dep && deptState(dep).lead===personId); }
function canPromoteLead(personId){
  const dep=deptOfPerson(personId); if(!dep) return {ok:false,why:'Not a hired staff member.'};
  if(deptState(dep).lead===personId) return {ok:false,why:'Already leads this department.'};
  return {ok:true, dep};
}
function promoteLead(personId){
  if(!guardOrdinaryAction('Department leadership')) return false;
  const chk=canPromoteLead(personId); if(!chk.ok) return;
  state.departments=state.departments||defaultDepartments();
  state.departments[chk.dep]=state.departments[chk.dep]||{lead:null,training:0};
  state.departments[chk.dep].lead=personId;
  const p=personById(personId), def=departmentDef(chk.dep);
  log('ok', `${p?p.name:'A lead'} promoted to head of ${def?def.name:chk.dep}.`);
  render();
}
function stepDownLead(deptId){
  if(!guardOrdinaryAction('Department leadership')) return false;
  if(state.departments&&state.departments[deptId]){ state.departments[deptId].lead=null; render(); }
}
// lead influence factor for a department: 1.0 with no lead (balance-neutral), else scaled by
// the lead's live skill×morale. Used to weight the lead's own contribution and, for the corps,
// to grant a small flat crewed-reliability steadiness.
function deptLeadStrength(id){
  const sr=deptLeadRecord(id); if(!sr) return 0;
  const p=personById(sr.id); if(!p) return 0;
  return effSkill(sr.id)*Math.max(0.2,(sr.morale||50)/100); // 0..~1
}
// Astronaut Corps lead → flat crewed reliability steadiness (0 with no corps lead)
function corpsLeadRelBonus(){ return deptLeadStrength('astronaut')*CORPS_LEAD_REL_BONUS_MAX; }

/* ---------- #19 slice C: succession & workforce planning ---------- */
// When a lead leaves the roster (fired / quit / poached / retired), the strongest remaining
// member of that department automatically steps up. Call at every staff-removal point.
function bestSuccessor(deptId){
  const members=deptMembers(deptId); if(!members.length) return null;
  return members.slice().sort((a,b)=>(effSkill(b.id)*Math.max(0.2,(b.morale||50)/100))-(effSkill(a.id)*Math.max(0.2,(a.morale||50)/100)))[0];
}
function reconcileDeptLeads(){
  if(!state.departments) return;
  DEPARTMENTS.forEach(def=>{
    const ds=state.departments[def.id]; if(!ds||!ds.lead) return;
    if(deptMembers(def.id).some(m=>m.id===ds.lead)) return; // lead still present — nothing to do
    const succ=bestSuccessor(def.id);
    if(succ){ ds.lead=succ.id; const p=personById(succ.id); log('note', `${p?p.name:'Someone'} stepped up to lead ${def.name} after the previous lead departed.`); }
    else ds.lead=null;
  });
}
function deptStaffed(id){ return deptMembers(id).length>0; }
function deptLed(id){ return !!deptLeadRecord(id); }
// Which departments are critical right now: the three core engineering specialties every vehicle
// exercises, plus the Astronaut Corps when the active mission is crewed.
function criticalDepts(){
  const core=['propulsion','structures','avionics'];
  const m=(typeof MISSIONS!=='undefined')?missionById(state.activeMission):null;
  if(m && m.crew>0) core.push('astronaut');
  return core;
}
// Gaps worth surfacing: an unstaffed critical department (a real reliability risk) or a staffed-but-
// leaderless critical department (an advisory nudge).
function workforceGaps(){
  const gaps=[];
  criticalDepts().forEach(id=>{
    if(!deptStaffed(id)) gaps.push({id, kind:'understaffed'});
    else if(!deptLed(id)) gaps.push({id, kind:'leaderless'});
  });
  return gaps;
}
// Spine step 8: the team reliability ceiling (replaces #19 slice C's subtractive penalty). No flight can
// beat it; it is 1-capped (no effect) through Early Orbital, so the opening is unchanged.
const CORE_DEPTS=['propulsion','structures','avionics'];
function teamRelCeiling(){
  const u=TEAM_REL_CEIL_UNSTAFFED[Math.min(TEAM_REL_CEIL_UNSTAFFED.length-1, eraIndex(currentEra()))];
  if(u>=TEAM_REL_CEIL_FULL) return 1;
  const missing=CORE_DEPTS.filter(id=>!deptStaffed(id)).length;
  return missing? Math.round((TEAM_REL_CEIL_FULL-(TEAM_REL_CEIL_FULL-u)*missing/CORE_DEPTS.length)*1000)/1000 : 1;
}
// how far the ceiling sits below full — the "unstaffed costs you" number the UI shows (0 = no effect yet)
function deptStaffingRelPenalty(){ const c=teamRelCeiling(); return c>=1?0:Math.round((TEAM_REL_CEIL_FULL-c)*1000)/1000; }

// M9: two trait-weighted team scores — one for reliability, one for R&D speed.
function engScores(){
  const team=engTeam(); if(!team.length) return {rel:0, rd:0, avg:0};
  let mentor=0; team.forEach(s=>{ const tr=traitOf(s.id); if(tr.team) mentor+=tr.team; });
  const mult=1+Math.min(0.3, mentor); // mentors lift the whole team, capped
  let relSum=0, rdSum=0, avgSum=0, wSum=0;
  team.forEach(s=>{
    const p=personById(s.id), tr=traitOf(s.id);
    const mf=Math.max(0.2,(s.morale||50)/100), base=effSkill(s.id)*mf;
    // #19: a department lead's contribution is weighted more heavily, so promoting your
    // strongest-trait engineer amplifies that trait across the team score. Weight is 1.0
    // for everyone when no leads are declared → identical to the pre-#19 average.
    const w=isDeptLead(s.id)?DEPT_LEAD_WEIGHT:1;
    relSum+=base*(tr.rel||1)*w; rdSum+=base*(tr.rd||1)*w; avgSum+=base*w; wSum+=w;
  });
  const denom=wSum||team.length;
  return {rel:Math.min(1,relSum/denom*mult), rd:Math.min(1,rdSum/denom*mult), avg:Math.min(1,avgSum/denom)};
}
function engTeamScore(){ return engScores().avg; }
function engRelBonus(){ return engScores().rel*ENG_REL_BONUS_MAX; }
function engRdSpeedBonus(){
  // returns fractional extra R&D months per calendar month (0–ENG_RD_SPEED_MAX)
  return engScores().rd*ENG_RD_SPEED_MAX;
}
/* ===== Generic role team score (scientists / executives / controllers) — mirrors the #19
   engineer scoring: a lead-weighted average of effSkill×morale, optionally multiplied by a
   role-specific trait channel (e.g. 'yield'). Returns 0 when nobody of that role is hired, so
   every effect built on it is balance-neutral until the role is staffed. */
/* ---------- Decision-loop Phase 5: flight teams (2026-11-18) ----------
   A flight is worked by one flight director and up to three console engineers (propulsion, guidance,
   structures). Readiness = skill × morale × (1 + familiarity with this kind of mission) × (1 − 0.6 × fatigue/100).
   The director replaces the pooled Mission Control bonus on that flight (live calls, anomaly prevention,
   rescues); each console engineer cuts their subsystems' failure hazard by up to CONSOLE_HAZARD_CUT through the
   Phase 2 hazard multiplier. Flying adds fatigue and familiarity; rest recovers fatigue. Major flights (firsts,
   crewed, deep space) put the team up for review in the go/no-go block; routine flights use the auto-pick.
   The director's trait adds one option to in-flight decisions (see TRAIT_OPTIONS). */
const FAM_PER_FLIGHT=0.06, FAM_CAP=0.30, FATIGUE_PER_FLIGHT=35, FATIGUE_REST_PER_MONTH=12, FATIGUE_MAX=100, CONSOLE_HAZARD_CUT=0.40, FATIGUE_READINESS_COST=0.6; /* tuned so a rested vs a tired engineer is a real difference */
const CONSOLE_SEATS=[
  {key:'propulsion', label:'Propulsion', subs:['propulsion','boosters'], spec:['propulsion']},
  {key:'guidance',   label:'Guidance',   subs:['avionics','docking'],    spec:['avionics','software']},
  {key:'structures', label:'Structures', subs:['structures','separation'], spec:['structures','materials']},
];
let _flightTeamLive=null; /* the frozen team of the flight being resolved (decisions included) */
function missionFamClass(m){ if(!m) return 'suborbital'; if(m.profile) return /mars|jupiter|saturn|titan|belt|oort/i.test(m.id)?'planetary':'lunar'; if(m.stationVisit) return 'station'; if(m.crew>0) return 'crewed'; return (m.reqDv||0)>=9000?'orbital':'suborbital'; }
const FAM_CLASS_LABEL={suborbital:'suborbital',orbital:'orbital',crewed:'crewed',lunar:'lunar',planetary:'planetary',station:'station'};
function isMajorFlight(m){ return !!m && (!state.completed[m.id] || (m.crew||0)>0 || !!m.profile); }
function staffFatigue(id){ const r=staffRecord(id); return r?Math.max(0,Math.min(FATIGUE_MAX,r.fatigue||0)):0; }
function staffFamiliarity(id, cls){ const r=staffRecord(id); return Math.min(FAM_CAP, FAM_PER_FLIGHT*((r&&r.fam&&r.fam[cls])||0)); }
function staffReadiness(id, cls){
  const r=staffRecord(id); if(!r) return 0;
  return Math.max(0, effSkill(id)*Math.max(0.2,(r.morale||50)/100)*(1+staffFamiliarity(id,cls))*(1-FATIGUE_READINESS_COST*staffFatigue(id)/FATIGUE_MAX));
}
function teamCandidates(role, seat){
  return (state.staff||[]).filter(sr=>roleOf(sr.id)===role && !isCrewDeployed(sr.id) && (!seat || seat.spec.includes((personById(sr.id)||{}).specialty))).map(sr=>sr.id);
}
function autoPickTeam(m){
  const cls=missionFamClass(m), used=new Set(), best=(ids)=>ids.filter(id=>!used.has(id)).sort((a,b)=>staffReadiness(b,cls)-staffReadiness(a,cls))[0]||null;
  const director=best(teamCandidates('controller')); if(director) used.add(director);
  const console={}; for(const seat of CONSOLE_SEATS){ const id=best(teamCandidates('eng',seat)); console[seat.key]=id; if(id) used.add(id); }
  return {missionId:m?m.id:null, director, console, auto:true};
}
/* the team the next flight of m will fly with: the player's pick when it is still valid, else the auto-pick */
function plannedTeam(m){
  if(!m) return null;
  const t=state.flightTeam;
  if(t&&t.missionId===m.id){ const ok=id=>!id||(isHired(id)&&!isCrewDeployed(id));
    if(ok(t.director)&&CONSOLE_SEATS.every(s=>ok((t.console||{})[s.key]))) return t; }
  return autoPickTeam(m);
}
function setTeamSeat(missionId, seat, id){
  if(!guardOrdinaryAction('Flight team assignment')) return false;
  const m=missionById(missionId); if(!m) return false;
  const t=JSON.parse(JSON.stringify(plannedTeam(m))); t.auto=false; t.missionId=m.id;
  const clear=x=>{ if(t.director===x) t.director=null; for(const k in t.console) if(t.console[k]===x) t.console[k]=null; };
  if(id) clear(id); /* one seat per person */
  if(seat==='director') t.director=id||null; else t.console[seat]=id||null;
  state.flightTeam=t; render(); return true;
}
function activeFlightTeam(){ return _flightTeamLive||(state.launchTxn&&state.launchTxn.team)||null; }
/* the team whose numbers apply right now: the flight in progress, else the bench mission's planned team */
function teamInScope(){ const a=activeFlightTeam(); if(a) return a; try{ const m=curMission(); return m?plannedTeam(m):null; }catch(e){ return null; } }
function teamClass(t){ const m=t&&missionById(t.missionId); return missionFamClass(m||(typeof curMission==='function'?curMission():null)); }
function consoleHazardMult(sub){
  const t=teamInScope(); if(!t||!t.console) return 1;
  const seat=CONSOLE_SEATS.find(x=>x.subs.includes(sub)); if(!seat) return 1;
  const id=t.console[seat.key]; if(!id||!isHired(id)) return 1;
  return 1-CONSOLE_HAZARD_CUT*Math.min(1,staffReadiness(id,teamClass(t)));
}
function teamConsoleActive(){ const t=teamInScope(); return !!(t&&t.console&&CONSOLE_SEATS.some(s=>t.console[s.key])); }
function directorScore(chan){
  const t=teamInScope(); if(!t||!t.director||!isHired(t.director)) return null;
  const tr=traitOf(t.director)||{};
  return Math.min(1, staffReadiness(t.director,teamClass(t))*(chan&&tr[chan]?tr[chan]:1));
}
function directorTraitKey(m){ const t=activeFlightTeam()||(m?plannedTeam(m):null); return t&&t.director&&isHired(t.director)?traitKeyOf(t.director):null; }
function directorName(m){ const t=activeFlightTeam()||(m?plannedTeam(m):null); const p=t&&t.director&&personById(t.director); return p?p.name:'The flight director'; }
/* frozen at launch: the planned team becomes this flight's team (and the manual pick is spent) */
function freezeFlightTeam(m, tx){
  const t=tx&&tx.team?tx.team:JSON.parse(JSON.stringify(plannedTeam(m)||{missionId:m.id,director:null,console:{}}));
  if(tx) tx.team=t;
  if(state.flightTeam&&state.flightTeam.missionId===m.id) state.flightTeam=null;
  return t;
}
/* after the flight: the people who worked it are tired and know this kind of mission a little better */
function applyTeamHistory(team, m){
  if(!team) return; const cls=missionFamClass(m);
  [team.director, ...CONSOLE_SEATS.map(s=>(team.console||{})[s.key])].filter(Boolean).forEach(id=>{ const r=staffRecord(id); if(!r) return;
    r.fatigue=Math.min(FATIGUE_MAX,(r.fatigue||0)+FATIGUE_PER_FLIGHT); r.fam=r.fam||{}; r.fam[cls]=(r.fam[cls]||0)+1; r.lastFlightAbs=absDay(); });
}
function restStaff(){ for(const r of (state.staff||[])) if(r.fatigue>0) r.fatigue=Math.max(0, r.fatigue-perDay(FATIGUE_REST_PER_MONTH)); }
function roleTeamScore(role, chan){
  if(role==='controller'){ const d=directorScore(chan); if(d!=null) return d; } /* Phase 5: the flight's director, not the pool */
  const members=(state.staff||[]).filter(s=>roleOf(s.id)===role);
  if(!members.length) return 0;
  let sum=0, w=0;
  for(const s of members){ const tr=traitOf(s.id); const mf=Math.max(0.2,(s.morale||50)/100); const base=effSkill(s.id)*mf; const ww=isDeptLead(s.id)?DEPT_LEAD_WEIGHT:1; sum+=base*(chan&&tr[chan]?tr[chan]:1)*ww; w+=ww; }
  return Math.min(1, sum/(w||members.length));
}
// Scientists: lift science yield and (modestly) R&D speed. Both 0 when none are hired.
const SCI_STAFF_YIELD_MAX=0.25, SCI_STAFF_RD_MAX=0.10;
function sciStaffYieldBonus(){ return roleTeamScore('sci','yield')*SCI_STAFF_YIELD_MAX; }
function sciStaffRdBonus(){ return roleTeamScore('sci','rd')*SCI_STAFF_RD_MAX; }
// Spine step 8: each scientist also produces science every month (skill × morale × trait yield), so the
// Science Division is a real input to the tech race, not a multiplier on a trickle. 0 when none hired.
const SCI_STAFF_PER_MONTH=1.6;
function sciStaffMonthly(){
  let t=0;
  for(const s of (state.staff||[])){ if(roleOf(s.id)!=='sci') continue; const tr=traitOf(s.id); t+=effSkill(s.id)*Math.max(0.2,(s.morale||50)/100)*(tr.yield||1)*SCI_STAFF_PER_MONTH; }
  return t*(1+Math.min(SCI_YIELD_CAP, researchEffectSum('sciYield')))*doctrineMult('sci');
}
// Executives: lift the earned government grant, cut monthly opex, sweeten mandate bonuses. All 0 when none hired.
const EXEC_GOV_FUNDING_MAX=0.20, EXEC_OPEX_CUT_MAX=0.15, EXEC_MANDATE_BONUS_MAX=0.15;
function execGovBonus(){ return roleTeamScore('exec','gov')*EXEC_GOV_FUNDING_MAX; }
function execOpexCut(){ return roleTeamScore('exec','opex')*EXEC_OPEX_CUT_MAX; }
function execMandateBonus(){ return roleTeamScore('exec','mandate')*EXEC_MANDATE_BONUS_MAX; }
// Mission Controllers: prevent anomalies, improve live-call odds, and boost rescue chances. All 0
// when none are hired, so the launch flow is byte-identical unstaffed — and the CE5 invariant holds:
// controllers only shift CHANCE (anomaly rate / call threshold / rescue odds), never how a call resolves.
const CTRL_ANOMALY_CUT_MAX=0.35, CTRL_CALL_BONUS_MAX=0.10, CTRL_RESCUE_BONUS_MAX=0.08;
function ctrlAnomScore(){ return roleTeamScore('controller','anom'); }
function ctrlCallScore(){ return roleTeamScore('controller','call'); }
function ctrlRescueScore(){ return roleTeamScore('controller','rescue'); }
// improves a live-call success threshold; identical to p when no controllers are on the loop
function opsLuck(p){ return Math.min(0.98, p + ctrlCallScore()*CTRL_CALL_BONUS_MAX); }
// Aggregate active specialist-staff effects, for the exec-overview dashboard (empty when none are staffed).
function staffEffectsHTML(){
  const b=[];
  if(sciStaffYieldBonus()>0) b.push('sci yield +'+((sciStaffYieldBonus()*100)|0)+'%');
  if(sciStaffRdBonus()>0) b.push('R&D +'+((sciStaffRdBonus()*100)|0)+'%');
  if(execGovBonus()>0) b.push('funding +'+((execGovBonus()*100)|0)+'%');
  if(execOpexCut()>0) b.push('opex −'+((execOpexCut()*100)|0)+'%');
  if(ctrlAnomScore()>0) b.push('anomaly −'+((ctrlAnomScore()*CTRL_ANOMALY_CUT_MAX*100)|0)+'%');
  return b.length?'<div><span class="dim">Staff bonuses:</span> <b style="color:var(--ok)">'+b.join(' · ')+'</b></div>':'';
}
// Orbital research stations accelerate R&D: total station science output above a threshold
// contributes fractional research speed. Capped so it complements (not replaces) engineers.
const STATION_RD_SPEED_MAX=0.25;
function stationRdSpeedBonus(){
  let sci=0;
  for(const fid in (state.facilities||{})){ if(!facilityBuilt(fid)) continue;
    const pr=facilityProduction(facilityById(fid), facilityState(fid)); sci+=Math.max(0,pr.sci*facilitySupplyFactor(fid)-leaseTakes(fid,pr).sci); } // OV-B7: a tenant's work is not yours
  // 6 sci/mo of orbital research ≈ full bonus
  return Math.min(STATION_RD_SPEED_MAX, sci/6*STATION_RD_SPEED_MAX);
}

/* ---------- Spine step 8: a crewed flight needs a trained astronaut ----------
   Every crewed mission (m.crew>0) flies with a named astronaut. A new hire spends ASTRO_TRAIN_MONTHS in
   training before they're flight-ready, so a crewed programme is a pipeline to plan, not a click. The
   check bites at the moment of flight (a hangar hull, or a window mission's single jump) — a tracked
   build may be committed while the crew is still training. If none is assigned, the best flight-ready
   astronaut is assigned automatically at launch. */
const ASTRO_TRAIN_MONTHS=6;
function astroTrainedAbs(sr){ return (sr&&sr.trainedAbs)||0; }
function astroInTraining(sr){ return absDay()<astroTrainedAbs(sr); }
function astroFlightReady(id){
  const sr=staffRecord(id);
  return !!(sr && roleOf(id)==='astro' && !astroInTraining(sr) && !crewHurtUntil(sr) && !isCrewDeployed(id) && !stationCrewAssigned(id) && !stationVisitorCrewAssigned(id));
}
function readyAstronauts(){ return (state.staff||[]).filter(s=>astroFlightReady(s.id)).sort((a,b)=>effSkill(b.id)-effSkill(a.id)); }
function missionNeedsAstronaut(m){ return !!(m && (m.crew||0)>0); }
function crewReadiness(m){
  if(!missionNeedsAstronaut(m)) return {ok:true};
  const a=state.assignedAstronaut;
  if(a && astroFlightReady(a)) return {ok:true, id:a};
  if(a && staffRecord(a) && astroInTraining(staffRecord(a))) return {ok:false, why:`${personById(a).name} is still in astronaut training until ${dayToDate(astroTrainedAbs(staffRecord(a)))}.`};
  const r=readyAstronauts()[0]; if(r) return {ok:true, id:r.id, auto:true};
  const hurt=(state.staff||[]).filter(s=>roleOf(s.id)==='astro'&&!isCrewDeployed(s.id)&&crewHurtUntil(s)).sort((x,y)=>x.hurtUntil-y.hurtUntil)[0]; /* OV-E5 */
  if(hurt) return {ok:false, why:`No flight-ready astronaut. ${personById(hurt.id).name} ${hurt.hurtWhy} and is off duty until ${dayToDate(hurt.hurtUntil)}.`};
  const tr=(state.staff||[]).filter(s=>roleOf(s.id)==='astro' && astroInTraining(s)).sort((x,y)=>astroTrainedAbs(x)-astroTrainedAbs(y))[0];
  if(tr) return {ok:false, why:`No flight-ready astronaut — ${personById(tr.id).name} finishes training ${dayToDate(astroTrainedAbs(tr))}.`};
  if((state.staff||[]).some(s=>roleOf(s.id)==='astro')) return {ok:false, why:'Every astronaut is already flying or posted to a station — hire another, or wait for a crew to come home.'};
  return {ok:false, why:`A crewed flight needs an astronaut — hire one (Personnel); training takes ${ASTRO_TRAIN_MONTHS} months.`};
}
function autoAssignCrew(m){
  const c=crewReadiness(m);
  if(c.ok && c.auto && c.id){ state.assignedAstronaut=c.id; const p=personById(c.id); log('note',`${p?p.name:'An astronaut'} assigned to command ${m.name}.`); }
}

function assignedAstroRecord(){
  if(!state.assignedAstronaut) return null;
  return staffRecord(state.assignedAstronaut);
}

function astroBonus(){
  const sr=assignedAstroRecord(); if(!sr) return {rel:0,payoutMult:1};
  const p=personById(sr.id), tr=traitOf(sr.id);
  const moraleFactor=Math.max(0.2,(sr.morale||50)/100);
  const score=effSkill(sr.id)*moraleFactor;
  return {
    rel: score*ASTRO_REL_BONUS_MAX*(tr.rel||1) + corpsLeadRelBonus(), // #19: corps lead adds flat steadiness (0 with no lead)
    payoutMult: 1+score*ASTRO_PAYOUT_BONUS_MAX*(tr.pay||1),
  };
}

function newHireRecord(id){
  const rec={id, morale:70, lowMoraleMonths:0, commendCooldown:0, xp:0, birthYear:state.year-startingHireAge(id)};
  if(roleOf(id)==='astro') rec.trainedAbs=Math.round(absDay()+ASTRO_TRAIN_MONTHS*DAYS_PER_MONTH); // spine step 8: astronaut training pipeline
  return rec;
}
function hirePersonnel(id){
  if(!guardOrdinaryAction('Hiring personnel')) return false;
  if(isHired(id)) return;
  const rec=newHireRecord(id);
  state.staff.push(rec);
  const p=personById(id);
  recordEvent('person','ok',`${p.name} joined (${roleLabel(p)}${roleOf(id)==='eng'?' engineer':''}).`,[aboutPerson(id)],{joined:true});
  log('note',`Hired ${p.name} (${p.salary.toFixed(2)}M/mo salary).${rec.trainedAbs?` In astronaut training until ${dayToDate(rec.trainedAbs)}.`:''}`);
  render();
}

function firePersonnel(id){
  if(!guardOrdinaryAction('Changing personnel')) return false;
  const p=personById(id);
  state.staff=state.staff.filter(s=>s.id!==id);
  if(state.assignedAstronaut===id) state.assignedAstronaut=null;
  reconcileDeptLeads(); // #19 slice C: succession if the fired person was a department lead
  recordLeaving(id,'note','was let go');
  log('note',`${p?p.name:'Staff'} let go. Monthly burn reduced.`);
  render();
}

function giveRaise(id){
  if(!guardOrdinaryAction('Personnel compensation')) return false;
  const p=personById(id); const sr=staffRecord(id); if(!p||!sr) return;
  p.salary+=RAISE_SALARY_BUMP;
  sr.morale=Math.min(100,sr.morale+RAISE_MORALE_BUMP);
  state.money-=0.05; bookCash(-0.05,'people',`Raise for ${p.name}`); // signing cost
  log('note',`Raise given to ${p.name}: salary now ${p.salary.toFixed(2)}M/mo. Morale +${RAISE_MORALE_BUMP}.`);
  render();
}

function commendPersonnel(id){
  if(!guardOrdinaryAction('Personnel management')) return false;
  const p=personById(id); const sr=staffRecord(id); if(!p||!sr) return;
  if(sr.commendCooldown>0) return;
  sr.morale=Math.min(100,sr.morale+COMMEND_MORALE_BUMP);
  sr.commendCooldown=COMMEND_COOLDOWN_MONTHS;
  log('note',`${p.name} commended. Morale +${COMMEND_MORALE_BUMP}.`);
  render();
}

function assignAstronaut(id){
  if(!guardOrdinaryAction('Astronaut assignment')) return false;
  if(!isHired(id)) return;
  if(isCrewDeployed(id)){ const dp=personById(id); log('note',`${dp?dp.name:'That astronaut'} is on a mission — they can be assigned again once the flight returns.`); return; } // 1.2b: no double-booking a deployed astronaut
  if(stationCrewAssigned(id)||stationVisitorCrewAssigned(id)){ const dp=personById(id); log('note',`${dp?dp.name:'That astronaut'} is at a station — rotate them home before assigning another mission.`); return; }
  state.assignedAstronaut=(state.assignedAstronaut===id)?null:id;
  const p=personById(id);
  log('note', state.assignedAstronaut
    ? `${p.name} assigned as mission astronaut.`
    : `${p.name} unassigned.`);
  render();
}

// Called on mission success/failure to affect morale
function personnelMissionEvent(success){
  state.staff.forEach(s=>{
    if(success) s.morale=Math.min(100,s.morale+2);
    else s.morale=Math.max(0,s.morale-5);
  });
}
// M9: personal events — trait-flavoured incidents for a hired staffer, rate-limited
const PERS_EVENT_CHANCE=0.11, PERS_EVENT_GAP=4;
function checkPersonnelEvents(){
  state.persEventCooldown=(state.persEventCooldown||0)-1;
  if(!state.staff || !state.staff.length || state.persEventCooldown>0) return;
  if(campaignRandom()>PERS_EVENT_CHANCE) return;
  const s=state.staff[Math.floor(campaignRandom()*state.staff.length)];
  const p=personById(s.id); if(!p) return;
  const tr=traitOf(s.id), trKey=traitKeyOf(s.id);
  const riskish=(trKey==='risk_taker'||trKey==='daredevil');
  const brilliant=(trKey==='visionary'||trKey==='perfectionist'||trKey==='mentor');
  const roll=campaignRandom();
  let type;
  if(riskish)        type = roll<0.45?'mistake':(roll<0.70?'raise':'breakthrough');
  else if(brilliant) type = roll<0.50?'breakthrough':(roll<0.75?'accolade':'raise');
  else               type = roll<0.34?'breakthrough':(roll<0.67?'raise':'accolade');
  state.persEventCooldown=PERS_EVENT_GAP;
  if(type==='breakthrough'){
    state.rep+=3; s.morale=Math.min(100,s.morale+6);
    if(state.activeResearch && state.activeResearch.monthsLeft>1){ state.activeResearch.monthsLeft=Math.max(1,state.activeResearch.monthsLeft-1);
      log('ok',`${p.name} (${tr.name}) had a breakthrough — a month shaved off ${RESEARCH.find(r=>r.id===state.activeResearch.id).name}, +3 rep.`); }
    else log('ok',`${p.name} (${tr.name}) published a breakthrough — +3 rep, morale up.`);
  } else if(type==='mistake'){
    const loss=round2(0.3+campaignRandom()*0.9); state.money-=loss; bookCash(-loss,'event',`Mistake by ${p.name}`); s.morale=Math.max(0,s.morale-6);
    log('bad',`${p.name} (${tr.name}) made a costly mistake — −${fM(loss)}, morale down.`);
  } else if(type==='raise'){
    s.morale=Math.max(0,s.morale-5);
    log('note',`${p.name} is angling for a raise — morale slipping. A Raise in Personnel would keep them happy.`);
  } else {
    state.rep+=2; s.morale=Math.min(100,s.morale+5);
    log('ok',`${p.name} (${tr.name}) earned an industry accolade — +2 rep.`);
  }
}


/* ---------- modals ---------- */
// OV-C1.5: say what was achieved, then the advisor's own next step, so the screen can never point at work that is
// already done, locked or unaffordable. Facts that vary by route (landers, days away) come from the mission flown.
function victoryNextHTML(){
  let rec=null; try{ rec=recommendedAction(); }catch(e){}
  if(!rec||rec.kind==='advance') return '';
  return `<p class="muted">Next step · <b>${rec.title}</b>${rec.detail?`<br>${rec.detail}`:''}</p>`;
}
/* OV-C6.4: the front page leads, and is filed once however often the screen is shown. */
function showVictory(title, body, icon, id, dek, headline){
  const m=missionById(id)||{id,name:title}, page=firstPage(m,icon,dek,headline), known=frontPages().find(x=>x.kind==='milestone'&&(page.more?x.key===page.more.key&&x.icon===icon:x.headline===page.headline)), e=known||fileFirstPage(m,icon,dek,headline);
  showModal(`${frontPageHTML(e,true)}<h2 style="margin-top:14px">${title}</h2>
    <p>${body}</p>
    ${victoryNextHTML()}
    <div class="page-actions">${pageEvidenceHTML(e)}<button class="btn launch" type="button" data-first onclick="hideModal()">Keep flying ▸</button></div>`,'newspaper');
}
function victory(){
  showVictory('Orbit achieved.',
    `${esc(state.company||'The company')} has put its first payload into orbit. Staying up takes about 7.8 km/s of sideways speed, and climbing through the air and gravity cost more on top. Your rocket had enough for both.`,
    '🛰','first_sat','Its first payload is circling the Earth.');
}
function victoryM2(){
  showVictory('Endurance achieved.',
    'Three crew spent four months in orbit and came home alive. Every day of air, water and food rode up with them as payload, and the rocket had to lift all of it.',
    '👩‍🚀','endurance','Three crew, four months in orbit, home alive.');
}
function victoryM3a(){
  showVictory('The Moon, orbited.',
    'You flew a crew to lunar orbit and brought them home. One transfer stage left Earth, braked at the Moon and burned for home again, carrying the propellant for each later burn through every earlier one.',
    '🌙','luna_orbit','A crew reaches lunar orbit and comes home again.');
}
function victoryM3aii(m=missionWithArch('luna_landing')){
  const lander=(m.modules||[]).includes('lander'), crew=`${['','One','Two','Three','Four'][m.crew]||m.crew} crew`;
  showVictory('Boots on the Moon.', lander
    ? `${crew} rode the descent stage down, walked on another world and lifted off in the ascent stage to meet the transfer stage waiting in orbit. The descent stage is still standing where they landed.`
    : 'Two crew rode the transfer stage down to the surface, walked on another world and flew the same stage back up and home, with no separate lander.',
    '🌙','luna_landing',lander?`${crew} walk on another world and fly the ascent stage home.`:'Two crew walk on another world and fly the same ship home.');
}
function victoryM3b(m=missionWithArch('mars_orbit')){
  showVictory('Mars, and back.',
    `Three crew spent ${m.days} days away from Earth. They braked into Mars orbit, held there until the planets lined up, then burned for home.`,
    '🔴','mars_orbit',`Three crew, ${m.days} days away, home again.`);
}
function victoryM3bii(reason){
  showVictory('Propellant from beyond the pad.', reason==='depot'
    ? 'This mission drew propellant from your orbital depot, so the launch vehicle did not have to lift it from the ground along with everything else.'
    : 'One of this mission\'s burns used propellant made at the destination. That propellant never had to leave Earth or be carried through the burns before it.',
    '⛽',(flightLog().filter(f=>f.kind==='success').pop()||{}).missionId,reason==='depot'?'It took on propellant waiting in orbit.':'It burned propellant made away from Earth.',`${state.company} flies on propellant it did not launch from Earth with`);
}
// ── CE4(c): era-scaled failure stakes + bailout retune ────────────────────────────────
// "Stakes rise, they don't shift earlier": every term is keyed to eraStakesFrac(), which is 0 in
// the Pioneer era — so the early game is provably unchanged (add-don't-take-away).
const CE4_LOSS_REP_FRAC=0.22;   // severe loss also bites this fraction of CURRENT rep at the final era
const CE4_LOSS_SUPPORT=8;       // extra public-support collapse on a severe loss (× era frac)
const CE4_LOSS_RIVAL_MOM=0.22;  // rivals capitalize: momentum spike on a severe loss (× era frac)
const BAILOUT_BASE=3.0;         // base bridge-loan principal
const BAILOUT_REP_BASE=12;      // base rep cost (rises with era and each successive loan)
const BAILOUT_INTEREST=0.06;    // permanent monthly debt service added per loan (fraction of principal)
function eraStakesFrac(){ return clampA(eraIndex(currentEra())/Math.max(1,ERAS.length-1), 0, 1); } // 0 = Pioneer, 1 = final era
function loanInterest(){ return Math.max(0, state.loanInterest||0); } // CE4(c): recurring bridge-loan debt service (legacy saves → 0)
/* P1 (comprehensive evaluation 2026-11-19): bridge loans amortize. The service used to be permanent — a $3M loan cost
   $0.18M/mo forever (~72%/yr, never repaid), so two loans quadrupled a young company's burn and the bot measured the
   loans themselves as the death spiral. Each loan now books LOAN_REPAY_MULT × principal to state.loanBalance; the
   monthly service pays it down and stops when it is cleared (≈22 months at 6%/mo). Service with no recorded balance
   (set directly, e.g. by a reorganization workout on an older save) keeps the old perpetual behaviour. */
const LOAN_REPAY_MULT=1.35;
function loanRepayDay(){
  if(!(state.loanBalance>0) || !(loanInterest()>0)) return;
  state.loanBalance=round2(Math.max(0,state.loanBalance-perDay(loanInterest())));
  if(state.loanBalance<=0){ state.loanInterest=0; state.loanBalance=0; log('ok','Bridge loans repaid in full — the monthly debt service ends.'); }
}
// A severe late-game loss reverberates: a proportional rep bite, a support collapse, and a rival
// momentum spike — all × era frac, so a beginner's loss is unchanged but a late catastrophe is a
// genuine, compounding setback rather than forfeit-and-regrind. Returns the extra rep lost.
function applyEraStakes(label){
  const frac=eraStakesFrac(); if(frac<=0) return 0;
  const repBite=Math.round(CE4_LOSS_REP_FRAC*state.rep*frac);
  if(repBite>0) state.rep=Math.max(0,state.rep-repBite);
  addSupport(-CE4_LOSS_SUPPORT*frac, 'reorganizationLoss');
  let spiked=false;
  for(const r of RIVALS){ const rs=rivalStateFor(r); const b=rs.momentum; rs.momentum=clampA(rs.momentum+CE4_LOSS_RIVAL_MOM*frac, RIVAL_MOM_MIN, RIVAL_MOM_MAX); if(rs.momentum>b+1e-9) spiked=true; }
  if(repBite>0||spiked) log('bad',`The ${label} reverberates through the program — −${repBite} rep beyond the mission penalty${spiked?'; rivals press their advantage':''}.`);
  return repBite;
}
// CE4(c): bridge-loan terms scale with era — bigger principal (you need more to survive late), but a
// steeper rep cost AND a permanent monthly interest drag, so late-game insolvency is truly losable.
function bailoutTerms(){
  const era=eraIndex(currentEra()), uses=state.bailouts||0;
  return { amount:round2(BAILOUT_BASE*(1+era*0.6)), repCost:Math.round(BAILOUT_REP_BASE*(1+era*0.5)*(1+uses*0.5)), interest:round2(BAILOUT_BASE*(1+era*0.6)*BAILOUT_INTEREST) };
}

// ── P11/I3: a generalized late-game crisis roster (P11 shipped one one-time debris crisis; this
// makes crises a recurring feature of a mature empire, drawn from a small rotating set instead of a
// single demo event). Same skeleton throughout — era+threshold-gated trigger, a severity that rises
// unfunded/falls funded, resolves 'mitigated' or 'endured' after CRISIS_ENDURE_MONTHS, never a hard
// lockout — now data-driven across 3 distinct effects instead of one hardcoded LEO-reliability tax.
// Only one crisis is ever active at a time; the SAME crisis type won't immediately repeat itself.
const CRISIS_TRIGGER_CHANCE=0.02;   // monthly chance once eligible (unpredictable, not the instant you cross the threshold)
const CRISIS_SEVERITY_RISE=0.05;    // per month while unfunded
const CRISIS_SEVERITY_FALL=0.12;    // per month while a remediation program is funded and active
const CRISIS_FUND_MONTHS=6;         // one funding term's duration
const CRISIS_ENDURE_MONTHS=36;      // resolves as "endured" after this long if never fully mitigated
const CRISES=[
  { id:'debris_cascade', name:'Debris Cascade', icon:'⚠',
    eraMin:4, thresholdStat:'leoFlights', threshold:40, fundCostBase:6.0, maxPenalty:0.12, effectKey:'leoRel',
    remedyName:'Debris Remediation Program', effectLabel:'LEO reliability tax',
    modalTitle:'Debris Cascade — LEO',
    modalDesc:'A cascading debris field is fouling low Earth orbit. Every LEO-class mission flies at reduced reliability while it\'s active — the fallout of a mature launch industry catching up with itself.',
    triggerMsg:'⚠ Tracking stations report a debris cascade forming in LEO — decades of launch traffic catching up with the industry. Left unfunded, low orbit gets steadily less safe to operate in.',
    mitigatedMsg:'✅ The debris field has been cleared — LEO operations are back to full safety margins. A defining moment for the venture.',
    enduredMsg:'The debris field has settled into a permanent, manageable hazard — the venture adapted and operations continue.' },
  { id:'solar_storm', name:'Solar Storm Season', icon:'☀',
    eraMin:5, thresholdStat:'deepFlights', threshold:15, fundCostBase:7.0, maxPenalty:0.15, effectKey:'deepRel',
    remedyName:'Shielding Surge Program', effectLabel:'Deep-space reliability tax',
    modalTitle:'Solar Storm Season',
    modalDesc:'An extended run of severe space weather is battering every deep-space mission with radiation and charged-particle upsets while it lasts.',
    triggerMsg:'☀ Solar physicists warn of an extended run of severe space weather — years of radiation storms and charged-particle upsets bearing down on every deep-space mission in flight.',
    mitigatedMsg:'✅ The storm season has passed its peak — deep-space operations are back to full safety margins.',
    enduredMsg:'The storm season has become a fact of deep-space life — crews and hardware have adapted, at a permanent cost.' },
  { id:'funding_collapse', name:'Funding Collapse', icon:'📉',
    eraMin:3, thresholdStat:null, threshold:0, fundCostBase:5.0, maxPenalty:0.5, effectKey:'govFunding',
    remedyName:'Emergency Outreach Campaign', effectLabel:'Government funding cut',
    modalTitle:'Funding Collapse',
    modalDesc:'A hostile political shift is squeezing government funding — the earned grant is cut while this lasts.',
    triggerMsg:'📉 A change in government has put your public funding on notice — a hostile legislature is threatening to slash the program\'s budget.',
    mitigatedMsg:'✅ Public confidence has been rebuilt — government funding is restored to its normal level.',
    enduredMsg:'The funding cut has become permanent political reality — the venture has learned to operate leaner.' },
  /* ---------- Tier 2 B4 (2026-08-04): pool expansion, 3 → 9 ----------
     The three above cover eras 3-5 and leave the Interplanetary (2060+) and Speculative (2100+) eras
     — the back half of a 158-year campaign — with no crisis content at all. Same shape, same
     fund-or-endure structure, same severity ramp; ANY frequency constant (CRISIS_TRIGGER_CHANCE) is
     untouched, so this is more variety at the same rate, matching the discipline used for Tier 1.1's
     anomaly pool.

     Four NEW effect axes were added for these (crewRel, research, facilityOut, buildTime), each with
     exactly one application site in live code — see crisisRelPenalty/crisisResearchMult/
     crisisFacilityMult/crisisBuildMult below. Two entries deliberately REUSE an existing axis
     (govFunding, deepRel) with a new fiction and, more importantly, a new TRIGGER — the trigger is
     what makes a crisis feel distinct, not only the tax.

     Every threshold uses a counter that ALREADY EXISTS and is already incremented (leoFlights,
     deepFlights, crewFlown, crewLost, flights). No new counters were introduced: a threshold that
     counts something the player did is the design principle here, and the existing five cover it
     without adding new bookkeeping that could drift out of sync. */
  { id:'crew_attrition', name:'Long-Duration Crew Crisis', icon:'☣',
    eraMin:6, thresholdStat:'crewFlown', threshold:30, fundCostBase:8.0, maxPenalty:0.14, effectKey:'crewRel',
    remedyName:'Crew Health & Countermeasures Program', effectLabel:'Crewed-mission reliability tax',
    modalTitle:'Long-Duration Crew Crisis',
    modalDesc:'Cumulative radiation dose, bone loss and the psychological toll of multi-year flights are catching up with your astronaut corps. Every crewed mission flies at reduced reliability while this lasts.',
    triggerMsg:'☣ Flight surgeons report the crew corps is accumulating damage faster than it recovers — years of long-duration missions arriving as a medical reckoning.',
    mitigatedMsg:'✅ The countermeasures programme is working — crew health metrics have recovered and crewed operations are back to full margins.',
    enduredMsg:'Long-duration crew attrition has become an accepted cost of the programme — the corps flies on, diminished.' },
  { id:'isru_supply_shock', name:'ISRU Supply Shock', icon:'⛏',
    eraMin:6, thresholdStat:'deepFlights', threshold:30, fundCostBase:9.0, maxPenalty:0.35, effectKey:'facilityOut',
    remedyName:'Supply Chain Hardening', effectLabel:'Facility output cut',
    modalTitle:'ISRU Supply Shock',
    modalDesc:'The off-world production chain your bases depend on has faltered — reagent stocks, spares and consumables are all short at once. Every facility produces at reduced output while this lasts.',
    triggerMsg:'⛏ Off-world production has stalled across the network — the supply chain that took decades to build turns out to have had a single point of failure after all.',
    mitigatedMsg:'✅ Redundant supply lines are in place — facility output has recovered and the network is more resilient than before.',
    enduredMsg:'The production shortfall has settled into the baseline — facilities run permanently leaner than designed.' },
  { id:'talent_exodus', name:'Talent Exodus', icon:'🎓',
    eraMin:6, thresholdStat:'flights', threshold:80, fundCostBase:8.0, maxPenalty:0.30, effectKey:'research',
    remedyName:'Retention & Fellowship Programme', effectLabel:'R&D rate cut',
    modalTitle:'Talent Exodus',
    modalDesc:'A booming commercial sector is hiring your researchers faster than you can replace them. Research progresses more slowly while this lasts.',
    triggerMsg:'🎓 Your best researchers are leaving for commercial ventures that can pay what you cannot — the industry your programme created is now competing with it for people.',
    mitigatedMsg:'✅ The fellowship programme has stemmed the outflow — R&D throughput is back to normal.',
    enduredMsg:'The brain drain has stabilised at a permanently lower level — the venture does more with fewer good people.' },
  { id:'orbital_congestion', name:'Orbital Traffic Regulation', icon:'⚖',
    eraMin:7, thresholdStat:'leoFlights', threshold:80, fundCostBase:10.0, maxPenalty:0.40, effectKey:'buildTime',
    remedyName:'Regulatory Compliance Office', effectLabel:'Build-time penalty',
    modalTitle:'Orbital Traffic Regulation',
    modalDesc:'A new international regime governs everything that reaches orbit. Certification, review and compliance add time to every vehicle you build while this lasts.',
    triggerMsg:'⚖ A new orbital traffic regime has come into force — every vehicle now needs certification your programme was never built to produce.',
    mitigatedMsg:'✅ The compliance office is running smoothly — certification is routine again and build times are back to normal.',
    enduredMsg:'Regulatory overhead has become a permanent line in every build schedule — the paperwork is simply part of spaceflight now.' },
  { id:'safety_backlash', name:'Public Safety Backlash', icon:'🕯',
    eraMin:5, thresholdStat:'crewLost', threshold:3, fundCostBase:6.0, maxPenalty:0.30, effectKey:'govFunding',
    remedyName:'Independent Safety Review', effectLabel:'Government funding cut',
    modalTitle:'Public Safety Backlash',
    modalDesc:'The accumulated cost in lives has broken public patience. Government funding is cut while the programme is under scrutiny.',
    triggerMsg:'🕯 The names of the dead have become a political argument — public confidence in the programme has collapsed and the funding follows.',
    mitigatedMsg:'✅ The independent review has reported and been accepted — public trust and funding are restored.',
    enduredMsg:'The programme carries its losses as permanent political weight — funding never fully returned.' },
  { id:'deep_comms_saturation', name:'Deep Space Network Saturation', icon:'📡',
    eraMin:7, thresholdStat:'deepFlights', threshold:45, fundCostBase:10.0, maxPenalty:0.13, effectKey:'deepRel',
    remedyName:'Network Expansion Programme', effectLabel:'Deep-space reliability tax',
    modalTitle:'Deep Space Network Saturation',
    modalDesc:'You have more spacecraft in deep space than you have antenna time to talk to them. Contact windows are short and contended, and every deep-space mission flies at reduced reliability while this lasts.',
    triggerMsg:'📡 The tracking network is oversubscribed — your own fleet is now competing with itself for antenna time, and something will be out of contact when it matters.',
    mitigatedMsg:'✅ The expanded network is online — every spacecraft has the contact time it needs again.',
    enduredMsg:'Contention for antenna time is permanent now — deep-space operations plan around the gaps.' },
];
function isLeoClassMission(m){ return !!(m && !m.profile && (m.reqDv||0)>=9000); }
function crisisDef(id){ return CRISES.find(c=>c.id===id); }
function activeCrisisDef(){ return state.crisis ? crisisDef(state.crisis.id) : null; }
// The resolved-crisis log. Lazily backfilled from P11's original singular state.crisisDone the first
// time it's touched, so an old save's one already-resolved crisis just becomes history entry #1 —
// no explicit migration function, no SAVE_VERSION bump.
function crisisHistory(){
  const h=state.crisisHistory=state.crisisHistory||[];
  if(state.crisisDone && !h.length){ h.push(state.crisisDone); }
  while(h.length>CRISIS_HISTORY_CAP) archiveCrisisRecord(h.shift());
  return h;
}
const CRISIS_HISTORY_CAP=48;
function crisisArchive(){
  const a=state.crisisArchive=state.crisisArchive||{};
  a.resolved=Math.max(0,Number(a.resolved)||0);
  a.mitigated=Math.max(0,Number(a.mitigated)||0);
  a.bonus=Number(a.bonus)||0;
  return a;
}
function archiveCrisisRecord(record){
  if(!record) return;
  const a=crisisArchive();
  a.resolved++;
  if(record.outcome==='mitigated') a.mitigated++;
  a.bonus+=record.outcome==='mitigated'?18:8;
}
function crisisFundCost(def){ def=def||activeCrisisDef(); if(!def) return Infinity; return round2(def.fundCostBase*(1+eraStakesFrac()*1.2)); } // scales with era like bailoutTerms
// eligible candidates right now: era-gated, threshold-gated (if any), and not an immediate repeat
// of whichever crisis type just resolved (variety over a full game, not the same one on loop)
// Tier 2 A3 (2026-08-04): progress-toward-eligibility, for display — deliberately NOT the same query
// as crisisCandidates() below, which returns crises already past their threshold (ready to trigger).
// This returns every ERA-eligible crisis regardless of threshold, with how close each one is. Era-
// ineligible crises are omitted entirely (no spoilers for content not yet reachable). Returns [] while
// a crisis is already active — that state is already surfaced elsewhere (the Outliner strip and
// agencyAlerts() both read state.crisis directly), so this card would be redundant, not just quiet.
// Deliberately does NOT account for the "not an immediate repeat" variety rule in crisisCandidates() —
// that's a mechanical exclusion on what can trigger *next*, not a reason to hide a real, rising number.
function crisisProximity(){
  if(state.crisis) return [];
  const era=eraIndex(currentEra());
  return CRISES.filter(c=>era>=c.eraMin).map(c=>{
    const has=!!c.thresholdStat;
    const val=has?(state[c.thresholdStat]||0):null;
    const pct=has?Math.min(100,Math.round(val/c.threshold*100)):null;
    return {c, val, pct};
  });
}
function crisisCandidates(){
  if(state.crisis) return [];
  const era=eraIndex(currentEra());
  const hist=crisisHistory(), lastId=hist.length?hist[hist.length-1].id:null;
  return CRISES.filter(c=>{
    if(era<c.eraMin) return false;
    if(c.thresholdStat && (state[c.thresholdStat]||0)<c.threshold) return false;
    if(c.id===lastId) return false;
    return true;
  });
}
function crisisRelPenalty(m){
  const def=activeCrisisDef(); if(!def) return 0;
  if(def.effectKey==='leoRel' && isLeoClassMission(m)) return def.maxPenalty*state.crisis.severity;
  if(def.effectKey==='deepRel' && !!m.profile) return def.maxPenalty*state.crisis.severity;
  if(def.effectKey==='crewRel' && (m.crew||0)>0) return def.maxPenalty*state.crisis.severity; // B4: crewed-only tax, same shape as the two above
  return 0;
}
/* ---------- Tier 2 B4: three further effect axes, each with ONE application site ----------
   All three follow crisisGovFundingMult's contract exactly: return the neutral value (1) unless a
   crisis is active AND it is the one that owns this axis, so every call site is a safe unconditional
   multiply. Severity ramps them the same way it ramps the reliability taxes. */
function crisisResearchMult(){   // applied at the daily R&D tick
  const def=activeCrisisDef(); if(!def || def.effectKey!=='research') return 1;
  return 1-(def.maxPenalty*state.crisis.severity);
}
function crisisFacilityMult(){   // applied to the daily facility production loop
  const def=activeCrisisDef(); if(!def || def.effectKey!=='facilityOut') return 1;
  return 1-(def.maxPenalty*state.crisis.severity);
}
function crisisBuildMult(){      // applied in buildMonths() — note this one INCREASES (>=1)
  const def=activeCrisisDef(); if(!def || def.effectKey!=='buildTime') return 1;
  return 1+(def.maxPenalty*state.crisis.severity);
}
function crisisGovFundingMult(){
  const def=activeCrisisDef(); if(!def || def.effectKey!=='govFunding') return 1;
  return 1-(def.maxPenalty*state.crisis.severity);
}
function tickCrisisTrigger(){
  const cands=crisisCandidates(); if(!cands.length || campaignRandom()>=CRISIS_TRIGGER_CHANCE) return;
  const def=cands[Math.floor(campaignRandom()*cands.length)];
  state.crisis={id:def.id, phase:'building', startAbs:absMonth(), severity:0.15, peakSeverity:0.15, fundedUntilAbs:null};
  timeInterrupt(`Crisis: ${def.name}`);
  log('bad', def.triggerMsg);
  appendAnnal('bad',`${def.name} — crisis began.`);
  state.crisis.noticePending=true;
  resumeCampaignNotice();
}
function resolveCrisis(outcome){
  const c=state.crisis; if(!c) return;
  const def=crisisDef(c.id);
  const record={id:c.id, outcome, peakSeverity:c.peakSeverity||0, months:absMonth()-c.startAbs};
  crisisHistory().push(record);
  while(state.crisisHistory.length>CRISIS_HISTORY_CAP) archiveCrisisRecord(state.crisisHistory.shift());
  state.crisisDone=record; // kept in sync for anything still reading the old singular field
  state.crisis=null;
  if(outcome==='mitigated'){ addSupport(6,'crisisMitigated'); state.rep+=8; log('ok', def?def.mitigatedMsg:'Crisis resolved.'); appendAnnal('ok',`${def?def.name:'Crisis'} — resolved.`); }
  else { addSupport(2,'crisisEndured'); log('note', def?def.enduredMsg:'Crisis endured.'); appendAnnal('note',`${def?def.name:'Crisis'} — endured, its cost now permanent.`); }
}
function tickCrisis(){
  tickCrisisTrigger();
  const c=state.crisis; if(!c) return;
  if(c.fundedUntilAbs!=null && absMonth()<c.fundedUntilAbs) c.severity=clampA(c.severity-CRISIS_SEVERITY_FALL,0,1);
  else { c.fundedUntilAbs=null; c.severity=clampA(c.severity+CRISIS_SEVERITY_RISE,0,1); }
  c.peakSeverity=Math.max(c.peakSeverity||0, c.severity);
  if(c.severity<=0){ resolveCrisis('mitigated'); return; }
  if(absMonth()-c.startAbs>=CRISIS_ENDURE_MONTHS){ resolveCrisis('endured'); return; }
}
function canFundCrisisRemediation(){ const def=activeCrisisDef(); return !!def && state.money>=crisisFundCost(def); }
function fundCrisisRemediation(){
  if(!guardOrdinaryAction('Crisis spending')) return false;
  const def=activeCrisisDef(); if(!def || !canFundCrisisRemediation()) return;
  const cost=crisisFundCost(def);
  state.money=round2(state.money-cost); bookCash(-cost,'event',`${def.name} response`);
  state.crisis.fundedUntilAbs=absMonth()+CRISIS_FUND_MONTHS;
  log('note',`${def.remedyName} funded — ${fM(cost)}, active for ${CRISIS_FUND_MONTHS} months.`);
  render();
}
function showCrisisModal(){
  const c=state.crisis; if(!c) return;
  delete c.noticePending;
  const def=crisisDef(c.id); if(!def) return;
  const pct=Math.round(c.severity*100);
  const funded=c.fundedUntilAbs!=null && absMonth()<c.fundedUntilAbs;
  const cost=crisisFundCost(def), afford=state.money>=cost;
  showModal(`<h2 style="color:var(--warn)">${def.icon} ${def.modalTitle}</h2>
    <p class="muted">${def.modalDesc}</p>
    <div class="metrics" style="margin:10px 0">
      <div class="metric"><div class="k">Severity</div><div class="v" style="color:var(--bad)">${pct}%</div></div>
      <div class="metric"><div class="k">${def.effectLabel}</div><div class="v">−${Math.round(def.maxPenalty*c.severity*100)}%</div></div>
    </div>
    ${funded?`<div class="dim" style="font-size:12px;margin-bottom:8px">${def.remedyName} active — severity falling, funded through month ${c.fundedUntilAbs}.</div>`
      :`<button class="btn" onclick="fundCrisisRemediation();showCrisisModal()" ${afford?'':'disabled'}>Fund ${def.remedyName} (${fM(cost)}, ${CRISIS_FUND_MONTHS} mo)</button>`}
    <button class="btn ghost" style="width:100%;margin-top:8px" onclick="hideModal()">Close — keep flying through it</button>`);
}
function evaluateTerminalAfterTransaction(){
  if(typeof activeReorganization==='function'&&activeReorganization()){
    state.over=true;
    if(!activeLaunchTransaction()) resumeReorganizationUI();
    return true;
  }
  const insolvent=state.money<0||!!(state.insolvency&&state.insolvency.status==='open');
  if(!insolvent){ state.over=false; return false; }
  if(!state.insolvency) createInsolvencyRecord(state.launchTxn&&state.launchTxn.id||null,state.money);
  state.over=true; showInsolvencyContinuityModal(); return true;
}
function gameOver(){
  if(_launchMutationDepth>0||_flightResolving||activeLaunchTransaction()){
    if(state.launchTxn) state.launchTxn.terminalPending=true;
    return false;
  }
  return evaluateTerminalAfterTransaction();
}
function bailout(){
  const ins=state.insolvency||createInsolvencyRecord(null,state.money);
  return chooseBridgeLoan(ins.id,`loan:${ins.id}:${state.bailouts||0}`);
}
function rehydrateLaunchTransaction(){
  if(!state.launchTxn) return false;
  state.launchTxn=makeLaunchTransactionRecord(state.launchTxn);
  if(state.launchTxn.phase==='resolved'||state.launchTxn.phase==='rolled-back'){ state.launchTxn=null; return false; }
  _flightResolving=true;
  return true;
}
function resumeLaunchTransactionUI(){
  const tx=state.launchTxn;
  if(!tx||!activeLaunchTransaction()) return false;
  _flightResolving=true;
  if(tx.phase==='presentation'&&tx.applied.outcome){ completePersistedLaunchPresentation(tx); return true; }
  if(tx.phase==='preparing'){
    state.activeMission=tx.missionId;
    if(tx.spec) loadOrderSpec(tx.spec);
    launch(tx.source==='hangar',tx.hullId,tx.requestId,tx.quote);
    return true;
  }
  const ctx=launchTransactionContext(tx);
  if(!ctx){ announceAction(`Launch ${tx.id} cannot resume because mission ${tx.missionId} is unavailable.`); return true; }
  const d=tx.decision;
  if(tx.phase==='decision'&&d&&d.selected==null){
    const data=d.data||{};
    if(d.kind==='weather'){
      const wx=data.weather||tx.draws.weather;
      _pendingLaunch=Object.assign({},ctx,{wx,prebuilt:tx.source==='hangar',hullId:tx.hullId});
      showWeatherModal(ctx.m,wx); return true;
    }
    if(d.kind==='live'){
      ctx.liveFlag=data.flag; _pendingLive=ctx; showLiveCallModal(ctx,data.flag); return true;
    }
    if(d.kind==='reserve'){
      ctx.deepFlag=data.flag; _pendingReserve=ctx; showReserveModal(ctx,data.flag); return true;
    }
    if(d.kind==='orbit'){
      _pendingOrbitOps={ctx,opts:(data.options||orbitalManeuverOptions(ctx))};
      showOrbitalManeuverDecision(ctx); return true;
    }
    if(d.kind==='landing'){ openLanding(ctx,d); return true; }
    if(d.kind==='home'){ openHome(ctx,d); return true; } // OV-E4
    if(d.kind==='pilot'){ if(animEnabled&&flight3dAvailable()) openPad(ctx,d); else { selectLaunchDecision('pilot','auto',tx.id,d.revision); continueLaunch(ctx); } return true; }
    if(d.kind==='anomaly'){
      const ev=MISSION_ANOMALIES.find(x=>x.id===data.eventId);
      if(ev){ _pendingOps=ctx; showAnomalyModal(ev,ctx); return true; }
    }
    if(d.kind==='rescue'){
      _pendingRescue={ctx,ops:data.ops||null,outcome:data.outcome||ctx.outcome};
      showRescueModal(ctx,_pendingRescue.outcome); return true;
    }
  }
  tx.phase='settling'; tx.nextAction='begin-resolution';
  beginResolve(ctx);
  return true;
}
// One campaign replacement boundary for every non-persisted simulation owner.
// This deliberately abandons old callbacks/decisions; it never resolves them
// against the incoming campaign. Gate 2 will make launchTxn resumable.
function resetSimTransients(){
  _campaignGeneration++; _timeNote=''; _timeWhy=''; _timeRunning=false; _attOpen={}; resetCompare(); resetCapital(); resetFleetPage(); resetRecordPage(); resetLook(); resetRevisionCompare(); resetTestingPage(); resetProductionPage(); resetDelegation();
  try{ navReset(); }catch(e){} /* Back never crosses into another campaign */
  try{ if(typeof resetBenchTransients==='function') resetBenchTransients(); }catch(e){} // E3.7: no graph/undo leaks across campaigns
  if(_tabTransitionTimer){ try{ clearTimeout(_tabTransitionTimer); }catch(e){} _tabTransitionTimer=null; }
  try{ stopTimeAuto(); }catch(e){}
  if(_holdTimer){ try{ clearTimeout(_holdTimer); }catch(e){} _holdTimer=null; }
  _reviewPick=[];
  _pendingSetback=null; _setbackCooldown=SETBACK_GAP;
  _pendingLogiMishap=null; _pendingSampleDecision=null;
  _pendingDiscovery=null; _pendingHearing=null; _pendingRivalDisaster=null;
  _pendingResearchDone=[]; _timeInterrupted=false; _timeAutoHiddenUnit=null;
  _devForceOutcome=null; _devForceLiveCall=false; _devForceReserve=false; _devForceWeather=false;
  _landing=null; handReset(); closeLandView(); _pendingLaunch=null; _pendingOps=null; _pendingOrbitOps=null; _pendingLive=null;
  _pendingReserve=null; _pendingRescue=null; _flightResolving=false; _launchMutationDepth=0; _flightSeq=0;
  try{ _reorganizationClockDepth=0; _reorganizationModalLocked=false; _administrativeArrivalHold=null; }catch(e){}
  _procStaffSeq=0; _victoryWire=null; activeModal=null;
  _modalReturnFocus=null; _modalReturnFocusId=null;
  try{ const me=$('modal'); if(me&&me.classList){ me.classList.add('hidden'); me.setAttribute('aria-hidden','true'); } }catch(e){}
}
function restart(difficulty){archiveCampaign('left');hideModal();newGame(difficulty);render();}
// ── E0.4 Slice B: focus trap for the shared modal system ──
// Standard focus-trap selector (buttons, links, form fields, and anything explicitly tab-stoppable).
const MODAL_FOCUSABLE_SEL='button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function modalFocusableElements(root){
  if(!root||!root.querySelectorAll) return [];
  return Array.from(root.querySelectorAll(MODAL_FOCUSABLE_SEL)).filter(el=>{
    if(!el||el.disabled||el.hidden||(el.getAttribute&&el.getAttribute('aria-hidden')==='true')) return false;
    try{ if(el.closest&&el.closest('.hidden,[hidden],[aria-hidden="true"]')) return false; }catch(e){}
    return !!(el.offsetWidth||el.offsetHeight||(el.getClientRects&&el.getClientRects().length));
  });
}
// The control that had focus before the modal opened, so hideModal can hand focus back. We keep both
// the element reference AND (if it has one) its id: render() frequently rebuilds DOM regions, so the
// original reference can go stale/disconnected before the modal closes — the id is a re-lookup fallback.
let _modalReturnFocus=null, _modalReturnFocusId=null;
// Pure, headless-testable: given the saved element + id fallback, pick where hideModal should return
// focus. Prefer the still-connected original element; else re-resolve by id; else the body fallback.
function resolveReturnFocus(savedEl, savedId, getById, body){
  if(savedEl && savedEl.isConnected) return savedEl;
  if(savedId){ const byId=getById && getById(savedId); if(byId && byId.isConnected) return byId; }
  return body||null;
}
// view: true → the wide, left-aligned, scrollable deep-view layout (.modal.view); a non-empty string →
// that literal modal modifier class (e.g. 'newspaper' → .modal.newspaper, the large era-evolving front
// page); anything falsy → the plain centered .modal. Pure + headless-testable (see test-era-visual).
function modalClassName(view){ return 'modal'+(view===true?' view':view?(' '+view):''); }
function showModal(html,view,locked){
  if(_instantCall) return false;
  try{ timeInterrupt(); }catch(e){}
  try{ _reorganizationModalLocked=locked===true; }catch(e){}
  const modalEl=$('modal');
  // Only treat a closed→open transition as "opening": while a deep-view modal is open, render() re-invokes
  // activeModal() (which calls showModal again) on every tick — we must NOT re-capture the trigger (it'd now
  // be an in-modal element) nor yank focus back to the first control on each live re-render.
  const wasOpen=!!(modalEl && modalEl.classList && !modalEl.classList.contains('hidden'));
  if(!wasOpen){ try{ const prev=document.activeElement; _modalReturnFocus=prev||null; _modalReturnFocusId=(prev&&prev.id)?prev.id:null; }catch(e){ _modalReturnFocus=null; _modalReturnFocusId=null; } }
  const mb=$('modalBody');mb.className=modalClassName(view);
  // E0.3 Slice 2: while a deep-view modal is open, render() re-invokes activeModal() (→ showModal
  // again) on every tick, so this used to unconditionally rebuild the body AND replay the entrance
  // animation on every single re-render, even when nothing in the modal actually changed (the
  // literal bug this slice targets). setHTML() skips the DOM write when the html is byte-identical
  // to last time, preserving any in-modal focus/scroll; the entrance class + initial-focus grab
  // are now gated on a genuine closed→open transition only, matching the trigger-focus capture
  // above which already made that same distinction.
  setHTML(mb, html);
  try{
    mb.setAttribute('role','dialog'); mb.setAttribute('aria-modal','true');
    const heading=mb.querySelector('h1,h2,h3');
    if(heading){ heading.id='ovModalTitle'; mb.setAttribute('aria-labelledby','ovModalTitle'); mb.removeAttribute('aria-label'); }
    else { mb.removeAttribute('aria-labelledby'); mb.setAttribute('aria-label','Orbital Ventures dialog'); }
    modalEl.setAttribute('aria-hidden','false');
  }catch(e){}
  modalEl.classList.remove('hidden');
  if(!wasOpen){ mb.classList.add('modal-entering'); mb.addEventListener('animationend',()=>mb.classList.remove('modal-entering'),{once:true}); }
  try{ if(!mb.getAttribute('tabindex')) mb.setAttribute('tabindex','-1'); }catch(e){}
  if(!wasOpen){ try{ const f=modalFocusableElements(mb); if(f.length){ (f.find(x=>x.hasAttribute&&x.hasAttribute('data-first'))||f[0]).focus({preventScroll:true}); } else { mb.focus({preventScroll:true}); } mb.scrollTop=0; modalEl.scrollTop=0; }catch(e){} } /* a long dialog opens at its heading, not at its first button */
} // view=true → wide, left-aligned, scrollable deep-view layout
function hideModal(){
  // A flight call is released by its resolver. Escape cannot orphan it.
  if(_instantCall&&_instantCall.tx===state.launchTxn&&_instantCall.decision?.selected==null) return false;
  if(landingHolds()) return false; // nor a landing
  _instantCall=null;
  try{ if(_reorganizationModalLocked) return false; }catch(e){}
  activeModal=null;$('modal').classList.add('hidden');
  try{ $('modal').setAttribute('aria-hidden','true'); }catch(e){}
  try{ const el=resolveReturnFocus(_modalReturnFocus,_modalReturnFocusId,id=>document.getElementById(id),document.body); if(el && typeof el.focus==='function') el.focus(); }catch(e){}
  if(state&&(state.review?.pending||state.mandate?.noticePending||state.crisis?.noticePending||state.look?.due.length)){
    const owner=state;
    queueMicrotask(()=>{ if(owner===state) resumeCampaignNotice(); });
  }
  _modalReturnFocus=null; _modalReturnFocusId=null; return true;
} // slice 6: closing clears the live-modal thunk; slice B: also returns focus to the modal's trigger
