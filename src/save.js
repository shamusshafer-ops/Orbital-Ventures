/* ---------- save / load ---------- */
const SAVE_KEY='orbital_ventures_save';
const SAVE_VERSION=155; // v155: what the small jets burn (free.rcs {gas, dv}; capsule.gas, lander.gas; orbitAssets resources.rcs; flight.ship rcs). v154: how tanks are built (parts.wall, parts.dome; wall and dome of a recorded configuration, only when they are not the usual ones). v153: the days of a crew in space (orbitAssets resources.from). v152: low orbits that decay (orbitAssets hold and told; facility high and sank; lastDebrief.fell items with last). v151: how the first stage comes back (landBy, spec.landBy, config.landBy; hulls cameBack; a flight's ctx.stageHome; lastDebrief.fell items with home). v150: what a rocket dropped (lastDebrief.fell). v149: slowing down in the air to stay (free.brake; orbitAssets resources.brake; ctx.moon what.skim, redo, given_, legs with skim, the moment `dip`). v148: what a lander can do and who is in it (landers k.fast, k.crew). v147: a lander in air bags (free.land bags; landers k.bags; landed bagK and tip). v146: meeting the water and the ground (staff hurtUntil and hurtWhy; capsule bags and right). v145: the way down by hand (homeHand; path.hand and path.aim of a craft in a fall; launch decision 'home'). v144: shields, parachutes and landing motors of your choice (capsule kind, cloth, drogue, soft; free.land.gear may be a set; free.back; orbitAssets resources.back). v143: what a craft lost on a pass through the air (orbitAssets vehicleSnapshot.ship.lost). v142: a lander that came down in liquid keeps `wet`. v141: `legState` on a lander, and `fold` on one that landed with its legs in. v140: `standing`, the records of landers; one that stands keeps worth, sci and seen. v139: a lander that stands keeps `sec`, the second it landed, and `hurt`. v138: the Moon, Mars and Mercury have their measured heights, so whatever stands there stands higher or lower. v137: a lander stands on real ground (landed high, rest, tilt, slid; landers from base, body, way, top, ground0, rest). v136: landers that come up again, with a crew or without (free.land up, seats; landers rise, crew, rec, until, site0; landed rec, crew, up, lift, gone, back, asked; ctx.moon walked). v135: landers of your own, under way and on the ground (landers, landed, landSeq), one aboard a ship (free.land, orbitAssets resources.lander). v134: every Moon flight keeps its job as a planet's does (ctx.moon what, at), and a mission may be called back (ctx.moon.quit, outcome.quit). v133: a trip of its own may go to a moon of a planet (P.what.moon, moonLow), past a world for good, into it, or past one to another (P.what.next), with orbits of its own height (low, far, pass, fly). v132: a trip of its own may go to Mercury, Venus, Uranus, Neptune or Pluto, and free.aim may be one of them. v131: refuelling in orbit and space walks (free.go.fill, free.aim 'with:' a craft, walks, guests aboard an orbit asset and in kept). v130: a trip of its own may go to a planet (ctx.moon to, at, last; what with to, kind, trip, air; free.aim may be a planet). v129: a craft in orbit on a trip of its own (activeFlights kind 'own' with craft, ctx.moon.own, what, open; orbitAssets resources.deep; free.aim). v128: launches without a mission (contractOffers with `free`, freeSeq) and what such a ship has left (orbitAssets resources dry, ve, tank, eng, seats, air, spent). v127: where a Mars flight lands (ctx.moon.site, and the moments part and up) and what stands on Mars (marsSites). v126: a Mars flight by hand (ctx.moon.what, at, and the fuel fields of a Moon flight). v125: real trips beyond Mars (ctx.moon.to and legs of belt, jupiter or saturn). v124: a trip may go beyond Mars (trip.to: belt, jupiter or saturn; none means Mars). v123: a real trip to Mars (ctx.moon with to:'mars', legs round the sun and mars, `turn` on an orbit there). v122: how an ordered rocket was put together (spec.build; null is just its stages). v121: how the lander comes out (parts.release, ctx.moon release, bot, seat, the moment `pull`, flight.ship rel, last). v120: the size of the fairing (parts.size). v119: how a craft looks (flight.ship, orbitAssets vehicleSnapshot.ship). v118: where a Moon flight lands (ctx.moon place, spot, down, design) and what stands on the Moon (moonSites). v117: what a Moon flight has in its tanks, and a burn by hand (ctx.moon fuel, spare, over, live, given, bad). v116: a flight to the Moon keeps its real path (activeFlights ctx.moon). v115: a bent docking port (orbitAssets bent) and what a craft at a station had (dockedVisitors kept). v114: a craft's real orbit (orbitAssets path, orbitSec). v113: the capsule you build (capsule, spec.capsule, a flight's ctx.capsule; null is the stock one). v112: looking back (look; ledger years carry grant). v111: supply lines (facility from, ration, tank, restart, closed, lineWas, lineBroke; held; a flight's ctx.localFuel; an offer's site). v110: outpost tenants (leases, leaseAway, leaseTold). v109: how long crews stay, refits and first modules (facility tour, aboard, tired, crewSince, refit; ownModules.site; coreFor, crewHome). v108: modules you design (ownModules, modSeq, modDraft) and what wears in an outpost, in place of its condition (facility gear, spares, sparesDue, keepSpares, selfMend, mends, thin, empty, boats, boatsUsed). v107: satellites and probes you build (crafts, craftNow, craftUp, craftSeq, probes, probeSeq; an order's spec.craft). v106: what a design is made of (outside.mat, lander.mat, robot.mat; absent is plain metal), and the wear a returned rocket was spared (hull.spared, hull.back). v105: what is fixed to the outside of the rocket (state.outside, spec.outside; null is the rocket as it always was). v104: the lander you build (state.lander, spec.lander; null is the stock one). v103: warnings given the night before a launch (state.knocks), and what settles them (inv.sense, inv.knock). v102: the probe that asks for nothing (state.quiet), and its mass on one rocket (spec.rider, state.rider). v101: which Moon landing place comes next (state.landing.flown) and where the bonus spot has been landed on by hand (state.landing.rims, in place of rim). v100: a landing's orders may carry a fourth number, the lean to the right, and how one went keeps z. v99: who flies Moon landings (state.landing), a landing under way (launchTxn.decision of kind 'landing': env, ops, cmds, n) and how one went (state.lastDebrief.landing). v98: a rocket's engine cutoff (order.spec.cutoff, state.cutoff), how a flight went and what broke (outcome.flown, outcome.fault, state.lastDebrief.flown), the flawed part (state.flawPart) and an investigation's readings (reads, sound, fixed). v97: a flight that ends in the climb keeps where (state.lastDebrief.lost), and a flight under way keeps the odds as shown (outcome.shown). v96: front pages keep their flight, day and facts (state.frontPages[].key, day, facts, about); a yearly 'review' entry in state.annals. v95: a flight that fell short keeps its design and what was concluded, and the next attempt keeps what was different (state.flightLog[].built, paint, phase, lessons, back). v94: history entries carry a day, links and notes (state.annals[].about). v93: how the clock and pages are used (state.career.use). v92: the chosen Mars trip travels with its window and its flight (committedWindow.trip, activeFlights[].trip).
// v91: when each rival first happened (state.rivalDates). v90: cancelled contracts (state.contractCancels) and the Rescue Service (state.rescue). See docs/SAVE-VERSIONS.md.
// Pre-v62 saves with in-progress flight ownership are rejected rather than assigned a fabricated
// outcome; ordinary v61 lifecycle records are remapped through the schema-2 factories on load.
//
// v60: Tier 3.2 persistent history archive (state.annals) — additive; absent on
// existing saves, which is the correct default (appendAnnal and chronicleAnnalsHTML both guard with
// `state.annals||[]`, so an old save simply starts an empty archive and records forward from load).
// No migration code and no retroactive reconstruction — history begins accumulating at v60.
//
// FULL PER-VERSION HISTORY (v26 → v58) LIVES IN `docs/SAVE-VERSIONS.md`. It used to sit here as a single
// ~12,800-character inline comment — one line of which was 9,459 characters — which made this file 42%
// comment by volume and the block impossible to diff. Moved verbatim on 2026-07-28; nothing was dropped.
//
// When you add persisted state: bump the constant above AND add an entry at the top of that doc. The
// convention throughout is lazy defaults — new fields are read through `||`/falsy guards so a pre-bump
// save loads unchanged and needs no migrate function. Write an explicit migrate*() only when a value must
// be TRANSFORMED rather than defaulted (see migrateWindowsToDays / migrateEraSeen / migrateEphemerisWindows).
function writeSave(){ countPlay(Date.now()); keepCareer(); localStorage.setItem(SAVE_KEY, JSON.stringify({v:SAVE_VERSION, ts:Date.now(), state})); } // state is JSON-safe by design (stores ids, not object refs); the outer stringify snapshots the whole graph, so no inner clone is needed
// S1: silent throttled autosave so "Continue last game" always resumes the most recent session.
// Skips a transient mid-flight-resolution snapshot; forced on page close.
let _lastAutosaveT=0, _gameStarted=false; const AUTOSAVE_MIN_MS=4000;
// M2 (audit 2026-07-13): autosave used to swallow write failures forever. Track consecutive failures
// and surface ONE in-game warning at the 3rd (quota/private-mode/eviction — real, persistent trouble,
// not a transient blip), then stay quiet. Counter resets on any successful write, so a recovered
// browser re-arms the warning for a future failure streak.
let _autosaveFails=0, _autosaveWarned=false;
const CAMPAIGN_SCHEMA_ID='ov-campaign-v1';
function saveCompatibility(payload){
  if(!payload || typeof payload!=='object') return {ok:false,reason:'Save payload is not an object.'};
  const saved=payload.state||payload;
  if(!saved || typeof saved!=='object' || !saved.year || !saved.company) return {ok:false,reason:'Save is missing its company or campaign date.'};
  if(saved.schemaId && saved.schemaId!==CAMPAIGN_SCHEMA_ID) return {ok:false,reason:`Unsupported campaign schema “${saved.schemaId}”; this build requires “${CAMPAIGN_SCHEMA_ID}”.`};
  if((payload.v||0)>SAVE_VERSION) return {ok:false,reason:`Save version v${payload.v} is newer than this build (v${SAVE_VERSION}). Open it with the build that created it.`};
  if((payload.v||0)<62){
    const activeHull=(saved.hulls||[]).find(h=>h&&['preparing','in-flight'].includes(h.status));
    const activeMission=(saved.activeFlights||[]).find(f=>f&&f.deferred&&f.kind!=='logistics');
    if(saved.launchTxn||saved.pendingLaunch||activeHull||activeMission) return {ok:false,reason:'This older save was made during a launch or cruise and does not record enough to finish the flight. Load a save from before that launch or start a new campaign.'};
  }
  return {ok:true,legacy:!saved.schemaId};
}
function resetSaveTransients(){
  _lastAutosaveT=0; _autosaveFails=0; _autosaveWarned=false; _lastRingWrite=null;
}
function autosave(force){
  try{
    if(!_gameStarted) return; // S2: never autosave the boot placeholder before the player picks Continue/Open/New (would clobber the real save)
    if(!state||!state.company||(state.over&&!(typeof continuityStateOwnsSave==='function'&&continuityStateOwnsSave(state)))) return;
    if(_launchMutationDepth>0) return;
    const now=Date.now();
    if(!force && now-_lastAutosaveT<AUTOSAVE_MIN_MS) return;
    _lastAutosaveT=now; writeSave();
    _autosaveFails=0; _autosaveWarned=false; // a good write re-arms the failure warning
  }catch(e){
    _autosaveFails++;
    if(_autosaveFails>=3 && !_autosaveWarned){
      _autosaveWarned=true;
      try{ log('bad','⚠ Autosave is failing (browser storage full or restricted). Your progress since the last successful save is at risk — use Menu → Export save to a file.'); }catch(_){}
    }
  }
}
try{ window.addEventListener('beforeunload', ()=>autosave(true)); }catch(e){}
// M4 (audit 2026-07-13): iOS Safari / Android tab-discard frequently never fire beforeunload, and
// everything done since the last time-advance (bench edits, purchases, hires) rides only on it.
// pagehide + visibility→hidden are the lifecycle events those platforms DO fire — flush on both.
// autosave(true) is idempotent-cheap, so overlapping events are harmless.
try{ window.addEventListener('pagehide', ()=>autosave(true)); }catch(e){}
try{ document.addEventListener('visibilitychange', ()=>{ if(document.hidden) autosave(true); }); }catch(e){}
// S1: on load, re-link in-flight records to canonical mission defs, restore the flight-id counter, and
// drop any corrupt/incomplete in-flight record so an arrival can't crash.
function rehydrateFlights(){
  if(!Array.isArray(state.activeFlights)){ state.activeFlights=[]; return; }
  let maxSeq=0;
  state.activeFlights=state.activeFlights.filter(rec=>{
    if(!rec||!rec.deferred) return false;
    if(rec.kind==='logistics'){ if(!facilityById(rec.facId)) return false; } // 2.1: keep resupply shipments; drop ones whose facility no longer exists
    else if(rec.kind==='own'){ if(!moonOf(rec)||!orbitAssetById(rec.craft)) return false; } /* OV-X2a */
    else if(!rec.ctx||!rec.txn) return false; // v62 mission flights carry exact context plus transaction ownership
    else if(rec.ctx.m && rec.ctx.m.id){ const cm=MISSIONS.find(x=>x.id===rec.ctx.m.id); if(cm) rec.ctx.m=cm; }
    if(rec.txn) rec.txn=makeLaunchTransactionRecord(rec.txn);
    const n=parseInt(String(rec.id||'').replace(/\D/g,''),10); if(!isNaN(n)&&n>maxSeq) maxSeq=n;
    return true;
  });
  if(_flightSeq<maxSeq) _flightSeq=maxSeq;
}
function saveGame(){
  try{
    _gameStarted=true;
    writeSave();
    log('info','Game saved.');
    announceAction(`Game saved for ${state.company}, ${dateStr()}.`);
    render();
    showModal(`<h2>Game Saved</h2><p class="muted">${dateStr()} — ${esc(state.company)}</p>
      <p class="dim" style="font-size:12px">Saved to browser local storage. Clearing browser data will erase it.</p>
      <button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`);
  }catch(e){
    showModal(`<h2>Save Failed</h2><p class="muted">${e.message}</p>
      <button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`);
  }
}
// Time Granularity 4b: launch windows moved from absMonth to absDay. Pre-v34 saves stored
// window/committedWindow .abs in months — scale to days, and drop the (regenerable) windows cache.
function migrateWindowsToDays(saved, ver){
  if((ver||0) >= 34) return;
  // Historical literal, deliberately NOT DAYS_PER_MONTH: this converts a save written when the
  // game's month unit was exactly 30 (pre real-Gregorian-calendar). DAYS_PER_MONTH is now a
  // ~30.4368 nominal average and using it here would misconvert every pre-v34 save.
  if(saved.committedWindow && saved.committedWindow.abs!=null) saved.committedWindow.abs*=30;
  saved.windows={};
}
// E4.1 (v57): the launch-window model changed from fixed-cadence + random quality to real
// phase geometry. state.windows is a regenerable cache keyed by missionId — clear it so any
// pre-v57 save regenerates windows from the new ephemeris on next access. committedWindow is a
// concrete {abs, quality} the player already chose, so leave it intact (honor the commitment;
// only the not-yet-committed candidate list regenerates). Idempotent; no-op on v57+ saves.
function migrateEphemerisWindows(saved, ver){
  if((ver||0) < 92){ saved.windows={}; const cw=saved.committedWindow; if(cw&&cw.missionId&&!cw.trip) saved.committedWindow=null; } /* OV-C5.6: the planets moved to where they really were; choose the trip again */
  if((ver||0) >= 57) return;
  saved.windows={};
}
// 2.4 (v42): lazy per-facility field default. loadDefaults only seeds top-level state keys, so a
// pre-v42 facility carries no autoResupply — default it OFF (undefined is already falsy, this just
// makes it an explicit boolean so the toggle/UI reads cleanly). Idempotent; no-op on newer saves.
function migrateFacilityAutoResupply(saved){ const f=saved.facilities; if(!f) return; for(const id in f){ if(f[id] && f[id].autoResupply===undefined) f[id].autoResupply=false; } }
// P6 6.1 (v44): era-transition interstitial. Pre-v44 saves lack eraSeen/eraStartSnapshot. CRITICAL:
// backfill eraSeen to the save's CURRENT era index (from its own year), NOT 0 — otherwise loading a
// late-game save fires a backlog of stale interstitials for eras already lived through. Seed the
// snapshot from the save's current metrics as this era's baseline (historical values are unrecoverable).
function migrateEraSeen(saved){
  if(saved.eraSeen===undefined) saved.eraSeen=eraIndexForYear(saved.year);
  if(saved.eraStartSnapshot===undefined) saved.eraStartSnapshot={
    flights: saved.flights||0,
    playerFirsts: Object.keys(saved.completed||{}).length,
    rivalFirsts: Object.keys(saved.scooped||{}).length,
    money: saved.money||0,
    rep: saved.rep||0
  };
}
function migrateHulls(saved){
  if(!Array.isArray(saved.hulls)) saved.hulls=[];
  let max=0;
  saved.hulls.forEach(h=>{ const n=parseInt(String(h&&h.id||'').replace(/\D/g,''),10); if(n>max) max=n; });
  (saved.hangar||[]).forEach(rec=>{
    if(!rec || (rec.hullId&&saved.hulls.some(h=>h&&h.id===rec.hullId))) return;
    const n=++max, spec=rec.spec||{}, fam=(saved.vehicles||[]).find(f=>f&&f.id===spec.activeVehicle);
    const h=makeHullRecord({id:'hull_'+n,serial:'OVH-'+String(n).padStart(4,'0'),familyId:spec.activeVehicle||null,familyName:fam?fam.name:'Untracked vehicle',builtAbs:0,status:'hangar',flights:0,reuseCount:0,recoveryFitted:!!spec.recovery,history:[{abs:0,outcome:'legacy rollout',missionId:rec.missionId||null}]});
    saved.hulls.push(h); rec.hullId=h.id;
  });
  saved.hullSeq=Math.max(saved.hullSeq||0,max);
}
// v60 orders predate the complete Gate 1 physical snapshot. Historical per-order
// values cannot be reconstructed, so best-effort compatibility freezes each
// missing field once from the save's current Bench/defaults. It never overwrites
// a value already carried by an order.
function backfillLegacyOrderSpecs(saved){
  const fallback={parts:plainRecord(saved.parts||defaultParts()),powerSource:saved.powerSource||'solar',
    engineOut:!!saved.engineOut,livery:plainRecord(saved.livery||defaultLivery())};
  for(const rec of [...(saved.buildQueue||[]),...(saved.hangar||[])]){
    if(!rec||!rec.spec||typeof rec.spec!=='object'||Array.isArray(rec.spec)) continue;
    if(rec.spec.parts===undefined) rec.spec.parts=plainRecord(fallback.parts);
    if(rec.spec.powerSource===undefined) rec.spec.powerSource=fallback.powerSource;
    if(rec.spec.engineOut===undefined) rec.spec.engineOut=fallback.engineOut;
    if(rec.spec.livery===undefined) rec.spec.livery=plainRecord(fallback.livery);
  }
}
function migrateLifecycleV62(saved,ver){
  if((ver||0)>=62) return;
  saved.vehicles=(saved.vehicles||[]).map(makeFamilyRecord);
  saved.buildQueue=(saved.buildQueue||[]).map(makeOrderRecord);
  saved.hangar=(saved.hangar||[]).map(makeOrderRecord);
  saved.hulls=(saved.hulls||[]).map(makeHullRecord);
  saved.annals=(saved.annals||[]).map(makeCampaignAnnal);
  saved.launchTxn=null; saved.requestReceipts={}; saved.launchTxnSeq=0;
}
// v63 introduces a durable recovery-program owner. Older saves cannot contain
// a legitimate active attempt, so they become Standard campaigns with empty
// continuity history. Current-version records are validated before any
// normalization so NaN/Infinity, lossy values, or contradictory identities are
// rejected instead of silently repaired into a different recovery state.
// #116-A (v68): orbit-asset records went from schema v1 to v2 -- added a `health` field (1.0 =
// as-new) and a 'satellite' kind. Pre-v68 records have neither, and orbitAssetErrors() now
// rejects a record whose schema/health don't match, so every existing asset needs upgrading or
// auditLifecycleState() would report the whole fleet as invalid on load. Every pre-v68 asset is
// by definition a hull-bound kind (satellites didn't exist yet), so health backfills to 1.0 --
// no existing asset silently starts degraded. Idempotent; no-op on v68+ saves.
function migrateOrbitAssetsV68(saved,ver){
  if((ver||0) >= 68) return;
  const list=Array.isArray(saved.orbitAssets)?saved.orbitAssets:[];
  for(const asset of list){
    if(!asset||typeof asset!=='object') continue;
    asset.schema=ORBIT_ASSET_SCHEMA_VERSION;
    if(asset.health==null) asset.health=1;
  }
}
function migrateReorganizationV63(saved,ver){
  if((ver||0)>=63){
    const continuityKeys=['campaignRules','debtRenegotiated','legacyPenalty','insolvencySeq','insolvency','lastInsolvency','reorganizationSeq','reorganizationAttempts','reorganizationSuccesses','reorganization','lastReorganization','operatingSupport'];
    const missing=continuityKeys.filter(key=>saved[key]===undefined);
    if(missing.length) throw new Error(`Save reorganization state is inconsistent: missing ${missing.slice(0,3).join(', ')}`);
    const errors=auditReorganizationState(saved);
    if(errors.length) throw new Error(`Save reorganization state is inconsistent: ${errors.slice(0,3).join('; ')}`);
    return;
  }
  saved.campaignRules=makeCampaignRules({ironman:false});
  saved.debtRenegotiated=false; saved.legacyPenalty=0;
  saved.insolvencySeq=0; saved.insolvency=null; saved.lastInsolvency=null;
  saved.reorganizationSeq=0; saved.reorganizationAttempts=0; saved.reorganizationSuccesses=0;
  saved.reorganization=null; saved.lastReorganization=null; saved.operatingSupport=null;
}
function rehydrateReorganizationRecords(saved){
  saved.campaignRules=makeCampaignRules(saved.campaignRules);
  if(saved.insolvency) saved.insolvency=makeInsolvencyRecord(saved.insolvency);
  if(saved.lastInsolvency) saved.lastInsolvency=makeInsolvencyRecord(saved.lastInsolvency);
  if(saved.reorganization) saved.reorganization=makeReorganizationRecord(saved.reorganization);
  if(saved.lastReorganization) saved.lastReorganization=makeReorganizationRecord(saved.lastReorganization);
  if(saved.operatingSupport) saved.operatingSupport=makeOperatingSupportRecord(saved.operatingSupport);
}
// Forward-compat defaults come from the same factory as New Game. Only undefined
// keys are copied into a loaded save, so live values are never overwritten.
function loadDefaults(){ return createFreshState('engineer'); }

/* ---------- Session bookend: "where you left off" ----------
   On load, 30 seconds of re-orientation: date/treasury, the top of the Outliner (what's
   about to land), and the advisor's current recommendation — so the player is back in the
   loop instead of re-reading five tabs. */
function showRecap(){
  const items=outlinerItems().slice(0,3);
  const rows=items.length?items.map(it=>`<div style="display:flex;align-items:center;gap:8px;padding:2px 0;font-size:12px">
      <span style="width:16px;text-align:center">${it.icon}</span>
      <span style="flex:1;color:${it.color||'var(--muted)'}">${it.label}</span>
      <b style="font-family:var(--mono);font-size:11px;color:var(--readout)">${outlinerEtaText(it.etaDays)}</b>
    </div>`).join('') : '<div class="dim" style="font-size:12px">Nothing on the clock yet.</div>';
  let recHtml='';
  try{ const rec=nextAction(); if(rec&&rec.title) recHtml=`<div style="margin-top:10px;padding:8px 10px;background:var(--panel2);border-radius:6px;border-left:2px solid var(--ignite)">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin-bottom:2px">Next step</div>
      <div style="font-size:13px;color:var(--ink)">▸ ${rec.title}</div>
      ${rec.detail?`<div class="dim" style="font-size:12px;margin-top:2px">${rec.detail}</div>`:''}</div>`; }catch(e){}
  const grade=(()=>{ try{ return legacyScore().grade; }catch(e){ return null; } })();
  showModal(`<div>
    <h2 style="margin-bottom:2px">Where you left off</h2>
    <p class="muted" style="font-size:12px;margin:0 0 10px">${dateStr()} · ${esc(state.company)}${grade?` · legacy ${grade}`:''}</p>
    <div class="metrics" style="margin-bottom:10px">
      <div class="metric"><div class="k">Treasury</div><div class="v">${fM(state.money)}</div></div>
      <div class="metric"><div class="k">Reputation</div><div class="v">${Math.round(state.rep)}</div></div>
      <div class="metric"><div class="k">Flights</div><div class="v">${state.flights}</div></div>
    </div>
    <div class="cc-panel-h" style="margin:0 0 4px">◈ About to land</div>
    ${rows}
    ${recHtml}
    <button class="btn launch" style="width:100%;margin-top:12px" onclick="hideModal()">Back to it ▸</button>
  </div>`, true);
}

// Single load pipeline shared by every entry point (loadSaveFromText + autoLoad): migrate → apply
// forward-compat defaults → install as state → reconcile → rehydrate. Keeping this in ONE place means a
// future migration/default step can never be added to one load path but forgotten on the other (which
// would silently produce two classes of loaded-save behavior). Accepts either a {v,ts,state} wrapper or a
// bare state object (payload.state||payload). Callers own their OWN validity handling (throw vs. return
// false) and post-load UI — this is only the shared transform. Returns the installed state.
function applyLoadedSave(payload){
  const compatibility=saveCompatibility(payload);
  if(!compatibility.ok) throw new Error(compatibility.reason);
  const saved=payload.state||payload;
  migrateWindowsToDays(saved, payload.v); // 4b: month→day window abs
  migrateEphemerisWindows(saved, payload.v); // E4.1 (v57): clear regenerable window cache → real phase-geometry windows
  migrateFacilityAutoResupply(saved); // 2.4 (v42): default per-facility autoResupply OFF on pre-v42 saves
  migrateEraSeen(saved); // P6 6.1 (v44): backfill eraSeen to the save's CURRENT era + seed era baseline snapshot
  migrateHulls(saved); groundSettle(saved); /* v138: what stands on a world stands on the measured ground */ // E4.4: preserve ready hardware identities without fabricating history
  backfillLegacyOrderSpecs(saved); // Gate 1 best effort: freeze newly canonical physical fields once
  migrateLifecycleV62(saved,payload.v); // Gate 2: active pre-v62 launches were rejected before mutation
  migrateReorganizationV63(saved,payload.v); // Gate 3: pre-v63 is Standard/no active recovery; v63 is strict
  migrateOrbitAssetsV68(saved,payload.v); // #116-A: orbit-asset schema v1 -> v2 (health backfill)
  if(saved.tab==='map') saved.tab='command'; /* OV-W11b: the Solar System page is gone */
  const defaults=loadDefaults();
  for(const k in defaults){ if(saved[k]===undefined) saved[k]=defaults[k]; }
  rehydrateReorganizationRecords(saved); // copy only validated JSON state into canonical record shapes
  // H1 hardening: user-typed strings are length-clamped at input (setLiveryName slices to 24), but an
  // imported save file bypasses that — re-clamp here so no sink ever sees an unbounded user string.
  // (Sinks still esc() — this is defense in depth, not the primary fix.)
  if(saved.livery && typeof saved.livery.name==='string') saved.livery.name=saved.livery.name.slice(0,24);
  if(typeof saved.company==='string') saved.company=saved.company.slice(0,48);
  const incomingLifecycleErrors=auditLifecycleState(saved);
  if(incomingLifecycleErrors.length) throw new Error(`Save lifecycle is inconsistent: ${incomingLifecycleErrors.slice(0,3).join('; ')}`);
  const incomingReorganizationErrors=auditReorganizationState(saved);
  if(incomingReorganizationErrors.length) throw new Error(`Save reorganization state is inconsistent: ${incomingReorganizationErrors.slice(0,3).join('; ')}`);
  resetSessionTransients();
  state=saved;
  if(!Number.isInteger(state.randomState)) state.randomState=newCampaignSeed();
  migrateStateToBuild(state); // E3.5: derive state.build from state.stages (additive, never throws, stages stays source of truth)
  reconcileResearch(); // close any prerequisite gaps opened by tech-tree changes
  rehydrateFlights(); // S1: re-link in-flight records after load
  rehydrateLaunchTransaction(); // Gate 2: reconstruct only durable ownership; the UI resumes after render
  rehydrateProceduralStaffSeq(); // Gate 1: derived IDs resume above persisted candidates
  const lifecycleErrors=auditLifecycleState();
  if(lifecycleErrors.length) throw new Error(`Save lifecycle is inconsistent: ${lifecycleErrors.slice(0,3).join('; ')}`);
  const reorganizationErrors=auditReorganizationState(state);
  if(reorganizationErrors.length) throw new Error(`Save reorganization state is inconsistent: ${reorganizationErrors.slice(0,3).join('; ')}`);
  adoptClients();
  careerLoaded();
  if(!state.ledger) startLedger(); // a save from before v81 starts its books today
  for(const d of MATERIAL_DEFS){ const s=(state.materials||{})[d.key]; if(!s) continue; const back=round2((s.stock||0)*(s.avgCost||0)); delete s.stock; delete s.avgCost; /* v87: the stockpile is gone, refunded at what it cost */
    if(back>0){ state.money+=back; bookCash(back,'stock',`${d.name} stockpile sold back at cost`); log('note',`Supply: the ${d.name.toLowerCase()} stockpile was sold back for ${fM(back)}, what it cost.`); } }
  return saved;
}
function _applySaveFromPayload(payload, srcLabel){
  const compatibility=saveCompatibility(payload);
  if(!compatibility.ok) throw new Error(compatibility.reason);
  snapshotLiveToRing(); // E0.2 Slice B import-safety net: preserve the current live game in the ring before this overwrite (payload captured synchronously, so it lands the pre-import state)
  applyLoadedSave(payload);
  _gameStarted=true;
  log('info', srcLabel||'Game loaded.');
  announceAction(`${srcLabel||'Game loaded.'} ${state.company}, ${dateStr()}.`);
  render();
  if(!resumeLaunchTransactionUI()&&!resumeReorganizationUI()&&!evaluateTerminalAfterTransaction()&&!resumeCampaignNotice()) showRecap(); // transaction → administration → derived terminal owns the post-load surface
}
function loadSaveFromText(raw, srcLabel){
  try{
    const payload=JSON.parse(raw);
    const compatibility=saveCompatibility(payload);
    if(!compatibility.ok) throw new Error(compatibility.reason);
    _applySaveFromPayload(payload, srcLabel);
    return true;
  }catch(e){
    announceAction(`Save not loaded. ${e.message}`);
    showModal(`<h2>Save Not Loaded</h2><p class="muted">${esc(e.message)}</p>
      <button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`);
    return false;
  }
}
function loadGame(){
  const raw=localStorage.getItem(SAVE_KEY);
  if(!raw){ showModal(`<h2>No Save Found</h2><p class="muted">No saved game in this browser.</p>
    <button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); return; }
  loadSaveFromText(raw, 'Game loaded.');
}
// S2: startup screen — the game ALWAYS asks on launch (Continue last game / Open a save file / New game).
function savedGameMeta(){
  try{ const raw=localStorage.getItem(SAVE_KEY); if(!raw) return null; const p=JSON.parse(raw); const s=p.state||p;
    const compatibility=saveCompatibility(p);
    if(!compatibility.ok) return {incompatible:true,reason:compatibility.reason,company:s&&s.company,ts:p.ts||0,year:s&&s.year};
    return {company:s.company, ts:p.ts||0, year:s.year}; }catch(e){ return {incompatible:true,reason:'The stored save is corrupt and cannot be read.'}; }
}
function showStartup(){
  const meta=savedGameMeta();
  const when=meta&&meta.ts?new Date(meta.ts).toLocaleString():'';
  const cont = meta&&!meta.incompatible ? `<button class="btn launch" style="width:100%;margin-bottom:8px" onclick="startupContinue()">▸ Continue last game<br><span class="dim" style="font-size:11px">${esc(meta.company)} · year ${meta.year}${when?` · saved ${when}`:''}</span></button>` : '';
  const incompatible = meta&&meta.incompatible ? `<div class="flag warn" role="status" style="margin-bottom:10px">Stored save not loaded: ${esc(meta.reason)} Start a new campaign or open a compatible export.</div>` : '';
  showModal(`<div style="text-align:center">
    <h2 style="margin-bottom:2px">Orbital Ventures</h2>
    <p class="muted" style="font-size:12px;margin:0 0 5px">${truthBadge('fiction')} Found a government-enabled public-private space venture in alternate-history 1942.</p>
    <p class="dim" style="font-size:11px;margin:0 0 10px">${truthModelNote()}</p>
    <p class="dim" style="font-size:11px;margin:0 0 14px">Build real hardware, manage probabilistic flight risk, and reach the planets before rival programs.</p>
    ${incompatible}
    ${cont}
    <button class="btn ghost" style="width:100%;margin-bottom:8px" onclick="importSave()">📂 Open a save file…</button>
    <button class="btn ghost" style="width:100%;margin-bottom:8px" onclick="showManageSaves()">🗂 Manage saves…</button>
    <button class="btn ghost" style="width:100%;margin-bottom:8px" onclick="showPastCompanies()">📖 Past companies…</button>
    <button class="btn ghost" style="width:100%" onclick="startupNew()">✦ New game</button>
    ${meta?'':'<p class="dim" style="font-size:11px;margin-top:12px">No saved game found in this browser yet.</p>'}
  </div>`);
}
function startupContinue(){ if(autoLoad()){ _gameStarted=true; hideModal(); render(); if(!resumeLaunchTransactionUI()&&!resumeReorganizationUI()&&!evaluateTerminalAfterTransaction()&&!resumeCampaignNotice()) showRecap(); } else { showStartup(); } }
function startupNew(){
  showModal(`<h2>New Game</h2>
    <p class="muted" style="font-size:12px">${truthBadge('fiction')} Found a government-enabled public-private space venture in an alternate 1942. Choose a difficulty (changeable later in Settings):</p>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn ghost" onclick="startupBegin('napkin')" style="flex:1">Napkin<br><span class="dim" style="font-size:11px">forgiving · ${fM(DIFFICULTY.napkin.startMoney)} start</span></button>
      <button class="btn" onclick="startupBegin('engineer')" style="flex:1">Engineer<br><span class="dim" style="font-size:11px">detailed &amp; unforgiving · ${fM(DIFFICULTY.engineer.startMoney)} start</span></button>
      <button class="btn ghost" onclick="startupBegin('custom')" style="flex:1">Custom<br><span class="dim" style="font-size:11px">your rules · tune in Settings</span></button>
    </div>
    <p class="muted" style="font-size:12px;margin:10px 0 0">First time? <b>Napkin</b> is the learning setting. A short First Flight checklist will walk you through your first launch.</p>
    <button class="btn ghost" onclick="showStartup()" style="width:100%;margin-top:10px">← Back</button>`);
}
// #4 (2026-11-14): no Manufacturing Capacity pop-up at the start any more — the First Flight checklist
// takes over. Manufacturing stays one click away (Cape building, Up Next production rows, Menu).
function startupBegin(diff){ if(_gameStarted) archiveCampaign('left'); else archiveStored(); hideModal(); newGame(diff); _gameStarted=true; render(); }
function exportSave(){
  try{
    const payload=JSON.stringify({v:SAVE_VERSION, ts:Date.now(), state}); // single-pass; state is JSON-safe (see writeSave) so the inner clone was pure waste
    const blob=new Blob([payload], {type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    const stamp=(state.company||'orbital').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    a.href=url; a.download=`orbital-ventures-${stamp}-y${state.year||''}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url), 1500);
    log('info','Save exported to a file.');
  }catch(e){ showModal(`<h2>Export Failed</h2><p class="muted">${e.message}</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }
}
function importSave(){
  try{
    const inp=document.createElement('input'); inp.type='file'; inp.accept='application/json,.json';
    inp.onchange=()=>{ const file=inp.files&&inp.files[0]; if(!file) return;
      const reader=new FileReader();
      reader.onload=()=>loadSaveFromText(String(reader.result), 'Save loaded from file.');
      reader.onerror=()=>showModal('<h2>Import Failed</h2><p class="muted">Could not read that file.</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>');
      reader.readAsText(file);
    };
    inp.click();
  }catch(e){ showModal(`<h2>Import Failed</h2><p class="muted">${e.message}</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }
}
function confirmNew(){
  const cur=(state&&state.difficulty)||'engineer';
  showModal(`<h2>New Game</h2>
    <p class="muted">${truthBadge('fiction')} Found a new government-enabled public-private space venture in the alternate 1942 timeline. ${state.flights>0?`${esc(state.company)} is kept under Past companies, and you can take it up again.`:'Nothing has flown yet, so the current company is not kept.'}</p>
    <p class="dim" style="font-size:12px;margin-top:10px">Choose a difficulty (changeable later in Settings):</p>
    <div style="display:flex;gap:8px;margin-top:8px">
      <button class="btn ${cur==='napkin'?'':'ghost'}" onclick="restart('napkin')" style="flex:1">Napkin<br><span class="dim" style="font-size:11px">forgiving · ${fM(DIFFICULTY.napkin.startMoney)} start</span></button>
      <button class="btn ${cur==='engineer'?'':'ghost'}" onclick="restart('engineer')" style="flex:1">Engineer<br><span class="dim" style="font-size:11px">detailed &amp; unforgiving · ${fM(DIFFICULTY.engineer.startMoney)} start</span></button>
      <button class="btn ${cur==='custom'?'':'ghost'}" onclick="restart('custom')" style="flex:1">Custom<br><span class="dim" style="font-size:11px">your rules · tune in Settings</span></button>
    </div>
    <button class="btn ghost" onclick="hideModal()" style="width:100%;margin-top:8px">Cancel</button>`);
}
function autoLoad(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw) return false;
    const payload=JSON.parse(raw);
    const compatibility=saveCompatibility(payload);
    if(!compatibility.ok) return false;
    applyLoadedSave(payload);
    return true;
  }catch(e){ return false; }
}

/* ============================================================================
   E0.2 Slice B — IndexedDB autosave ring + import-safety net.

   localStorage stays the CANONICAL live save (writeSave/autosave/beforeunload —
   all untouched, all synchronous). The ring below is a SECOND, coarser, purely
   additive durability layer in IndexedDB: 3 rolling slots (auto:0/1/2), written
   at most once per in-game month AND once per 3 real minutes, on idle time so it
   never competes with the turn advance. Every path degrades to an in-memory Map
   (and never throws) when indexedDB is absent or errors, so the whole feature is
   testable headlessly and can never break the game loop.
   ============================================================================ */
const IDB_DB='orbital_ventures', IDB_STORE='saves', IDB_VER=1;
const RING_SLOTS=['auto:0','auto:1','auto:2'];
const RING_MIN_REAL_MS=3*60*1000; // second gate: ≥3 real minutes between ring writes
// In-memory fallback store — exposes the SAME shape the object store does, so the promise API on top
// is identical in Node/private-browsing and in a real browser. Session-only (fine: the ring's real
// durability comes from IDB; mem is just the graceful-degradation path).
const _idbMem=new Map();
let _idbMemMode=(typeof indexedDB==='undefined'); // no IDB at all (harness / older engines) → mem from the start
let _idbWarned=false, _idbOpenPromise=null;
// P: surface any IDB trouble ONCE, then degrade silently — never spam the console or the in-game log.
function _idbWarnOnce(e){ if(_idbWarned) return; _idbWarned=true; try{ console.warn('Orbital Ventures: IndexedDB autosave unavailable — using in-memory fallback.', (e&&e.message)||e||''); }catch(_){} }
// Lazily open the DB once; resolve to the db handle, or to null (⇒ callers use the mem fallback). Any
// failure flips _idbMemMode so we stop retrying. Never rejects.
function _idbConn(){
  if(_idbMemMode) return Promise.resolve(null);
  if(_idbOpenPromise) return _idbOpenPromise;
  _idbOpenPromise=new Promise((resolve)=>{
    try{
      const req=indexedDB.open(IDB_DB, IDB_VER);
      req.onupgradeneeded=()=>{ try{ const db=req.result; if(!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE,{keyPath:'id'}); }catch(_){} };
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>{ _idbMemMode=true; _idbWarnOnce(req.error); resolve(null); };
      req.onblocked=()=>{ _idbMemMode=true; _idbWarnOnce('open blocked'); resolve(null); };
    }catch(e){ _idbMemMode=true; _idbWarnOnce(e); resolve(null); }
  });
  return _idbOpenPromise;
}
// The 4 adapter primitives. Each returns a Promise, never throws, and transparently falls back to _idbMem
// on absence or any IDB error (so anything built on top is naturally testable without IDB scaffolding).
function idbPut(record){
  return _idbConn().then(db=>{
    if(!db){ _idbMem.set(record.id, record); return record.id; }
    return new Promise((resolve)=>{
      try{
        const tx=db.transaction(IDB_STORE,'readwrite'); tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete=()=>resolve(record.id);
        tx.onerror=()=>{ _idbWarnOnce(tx.error); _idbMem.set(record.id, record); resolve(record.id); };
        tx.onabort=()=>{ _idbWarnOnce(tx.error); _idbMem.set(record.id, record); resolve(record.id); };
      }catch(e){ _idbWarnOnce(e); _idbMem.set(record.id, record); resolve(record.id); }
    });
  }).catch(e=>{ _idbWarnOnce(e); _idbMem.set(record.id, record); return record.id; });
}
function idbGet(id){
  return _idbConn().then(db=>{
    if(!db){ return _idbMem.get(id)||null; }
    return new Promise((resolve)=>{
      try{
        const req=db.transaction(IDB_STORE,'readonly').objectStore(IDB_STORE).get(id);
        req.onsuccess=()=>resolve(req.result||null);
        req.onerror=()=>{ _idbWarnOnce(req.error); resolve(_idbMem.get(id)||null); };
      }catch(e){ _idbWarnOnce(e); resolve(_idbMem.get(id)||null); }
    });
  }).catch(e=>{ _idbWarnOnce(e); return _idbMem.get(id)||null; });
}
function idbGetAll(){
  return _idbConn().then(db=>{
    if(!db){ return Array.from(_idbMem.values()); }
    return new Promise((resolve)=>{
      try{
        const req=db.transaction(IDB_STORE,'readonly').objectStore(IDB_STORE).getAll();
        req.onsuccess=()=>resolve(req.result||[]);
        req.onerror=()=>{ _idbWarnOnce(req.error); resolve(Array.from(_idbMem.values())); };
      }catch(e){ _idbWarnOnce(e); resolve(Array.from(_idbMem.values())); }
    });
  }).catch(e=>{ _idbWarnOnce(e); return Array.from(_idbMem.values()); });
}
function idbDelete(id){
  return _idbConn().then(db=>{
    if(!db){ _idbMem.delete(id); return; }
    return new Promise((resolve)=>{
      try{
        const tx=db.transaction(IDB_STORE,'readwrite'); tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete=()=>resolve();
        tx.onerror=()=>{ _idbWarnOnce(tx.error); _idbMem.delete(id); resolve(); };
      }catch(e){ _idbWarnOnce(e); _idbMem.delete(id); resolve(); }
    });
  }).catch(e=>{ _idbWarnOnce(e); _idbMem.delete(id); });
}

// PURE eviction policy — overwrite-oldest. Given the current ring entries (0–3, each {id,ts}), return
// the slot id to write next: first free slot if any, else the slot with the oldest ts (ties resolve to
// the lowest slot index, deterministically). No IDB calls — directly unit-testable.
function pickRingSlot(entries){
  entries=entries||[];
  const byId={}; for(const e of entries){ if(e&&e.id) byId[e.id]=e; }
  for(const id of RING_SLOTS){ if(!byId[id]) return id; } // a free slot
  let oldest=RING_SLOTS[0], oldestTs=byId[RING_SLOTS[0]].ts||0; // all full → oldest ts
  for(const id of RING_SLOTS){ const ts=byId[id].ts||0; if(ts<oldestTs){ oldestTs=ts; oldest=id; } }
  return oldest;
}
// PURE cadence gate — write a ring entry only when the in-game month has advanced AND ≥3 real minutes
// have elapsed since the last ring write. `last` is {absMonth,wallMs} or null (never written this
// session). Directly testable with synthetic last/now, no wall-clock dependency.
function ringCadenceDue(last, nowAbsMonth, nowWallMs){
  if(!last) return true; // first eligible advance of the session writes one
  if(nowAbsMonth===last.absMonth) return false; // same in-game month → too soon
  return (nowWallMs-last.wallMs)>=RING_MIN_REAL_MS;
}
let _lastRingWrite=null; // {absMonth,wallMs} — session-only module state (not persisted; ring is the durability)

// Compact metadata written ALONGSIDE the payload so the restore list renders without parsing full saves.
function ringMeta(){
  let era=null; try{ era=currentEra().name; }catch(e){}
  return { company:state.company, year:state.year, era:era, money:state.money, flights:state.flights, difficulty:state.difficulty };
}
// Perform ONE ring write now (bypasses the cadence gate — the caller decides when). Reuses the exact
// {v,ts,state} wrapper writeSave/exportSave produce as the payload. The payload + meta are snapshotted
// SYNCHRONOUSLY here, so even when the actual idbPut is deferred (idle) or the live state is about to be
// overwritten (import-safety net), the record still captures state AS OF this call. Never throws.
function writeRingEntry(){
  try{
    if(!state||!state.company) return Promise.resolve(null);
    const payload=JSON.stringify({v:SAVE_VERSION, ts:Date.now(), state}); // state is JSON-safe (see writeSave)
    const meta=ringMeta(), name=(state.company||'save')+' · y'+(state.year||'');
    return idbGetAll().then(entries=>{
      const rec={ id:pickRingSlot(entries), kind:'auto', name, ts:Date.now(), meta, payload };
      return idbPut(rec).then(()=>rec);
    }).catch(e=>{ _idbWarnOnce(e); return null; });
  }catch(e){ _idbWarnOnce(e); return Promise.resolve(null); }
}
// requestIdleCallback shim — run fn when idle, else a short timeout. Never lets a missing API throw.
function _ringIdle(fn){
  try{ if(typeof requestIdleCallback==='function'){ requestIdleCallback(fn); return; } }catch(e){}
  try{ setTimeout(fn, 200); }catch(e){}
}
// Cadence-driven ring write, called from the same post-turn hook as autosave() (sim.js advanceDays).
// Layered ON TOP of the fast synchronous localStorage autosave — this one is coarse and idle-deferred,
// and must never touch or delay the fast path. Never throws.
function ringAutosave(){
  try{
    if(!_gameStarted || !state || !state.company || (state.over&&!(typeof continuityStateOwnsSave==='function'&&continuityStateOwnsSave(state))) || _launchMutationDepth>0) return;
    const nowMonth=absMonth(), nowMs=Date.now();
    if(!ringCadenceDue(_lastRingWrite, nowMonth, nowMs)) return;
    _lastRingWrite={ absMonth:nowMonth, wallMs:nowMs }; // set synchronously so a burst of advances can't re-trigger
    _ringIdle(()=>{ try{ writeRingEntry(); }catch(e){ _idbWarnOnce(e); } });
  }catch(e){}
}
// Import-safety net: UNCONDITIONALLY (bypassing the cadence gate) snapshot the CURRENT live save into
// the ring right before anything overwrites live state — a file import or a restore-from-ring. Closes
// the footgun where importing a file "just to look" silently destroys the real save on the next fast
// autosave. Guarded so a fresh boot / game-over never snapshots a placeholder. Payload is captured
// synchronously inside writeRingEntry, so the async put lands the PRE-overwrite state. Never throws.
function snapshotLiveToRing(){
  try{ if(_gameStarted && state && state.company && (!state.over||(typeof continuityStateOwnsSave==='function'&&continuityStateOwnsSave(state)))) return writeRingEntry(); }catch(e){ _idbWarnOnce(e); }
  return Promise.resolve(null);
}
// Restore UI — a small modal listing the ring's meta (newest first) with a per-entry restore. Async
// because idbGetAll is; shows a sensible empty state when the ring hasn't filled yet.
function showRestoreRing(){
  idbGetAll().then(entries=>{
    entries=(entries||[]).filter(e=>e&&e.kind==='auto').sort((a,b)=>(b.ts||0)-(a.ts||0));
    let body;
    if(!entries.length){
      body=`<p class="muted" style="font-size:12px">No autosaves yet. The game keeps a rolling set of automatic checkpoints as you play — check back after a few in-game months.</p>`;
    } else {
      body=entries.map(e=>{ const m=e.meta||{}; const when=e.ts?new Date(e.ts).toLocaleString():'';
        return `<div class="card" style="background:var(--panel2);margin-bottom:6px;display:flex;align-items:center;gap:8px">
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;color:var(--ink)">${esc(m.company||'—')} · year ${m.year||'—'}${m.era?` · ${m.era}`:''}</div>
            <div class="dim" style="font-size:11px">${fM(m.money||0)} · ${m.flights||0} flights${m.difficulty?` · ${m.difficulty}`:''}${when?` · ${when}`:''}</div>
          </div>
          <button class="btn" style="font-size:12px" onclick="restoreRingEntry('${e.id}')">↻ Restore</button>
        </div>`; }).join('');
    }
    showModal(`<h2>Restore an autosave</h2>
      <p class="muted" style="font-size:12px;margin:2px 0 10px">Roll back to an earlier automatic checkpoint. Your current game is snapshotted into the ring first, so restoring won't lose your live progress.</p>
      ${body}
      <button class="btn ghost" style="width:100%;margin-top:8px" onclick="hideModal()">Close</button>`);
  }).catch(e=>{ try{ showModal(`<h2>Restore</h2><p class="muted">Autosaves are unavailable in this browser.</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} });
}
// Restore one ring entry through the UNIFIED load path (loadSaveFromText → applyLoadedSave). We read the
// entry into memory first, so the import-safety snapshot inside loadSaveFromText can freely overwrite any
// slot without harming the restore. Never throws.
function restoreRingEntry(id){
  idbGet(id).then(rec=>{
    if(!rec||!rec.payload){ try{ showModal(`<h2>Restore Failed</h2><p class="muted">That autosave could not be read.</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} return; }
    loadSaveFromText(rec.payload, 'Autosave restored.'); // unified load path + import-safety net snapshot of the current game
  }).catch(e=>{ try{ showModal(`<h2>Restore Failed</h2><p class="muted">${(e&&e.message)||'Unknown error'}</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} });
}

/* ============================================================================
   E0.2 Slice C — 5 manual save slots (slot:1..slot:5).

   Reuses Slice B's exact IndexedDB adapter + record shape ({id,kind,name,ts,
   meta,payload}) in the SAME object store as the autosave ring — the two are
   distinguished ONLY by kind:'slot' vs kind:'auto', so every listing filters by
   kind (a slot picker must never show ring entries, and vice versa). The payload
   is the same already-stringified {v,ts,state} wrapper writeSave/writeRingEntry
   produce, so save/export/load all share one serialization + one load pipeline:
     - save   → writeSlotEntry() (a synchronous snapshot, like writeRingEntry)
     - load   → loadSaveFromText() (the unified path, which ALSO fires the
                import-safety snapshotLiveToRing() before overwriting live state)
     - export → the same file-download mechanics as exportSave, but sourced from
                the chosen slot's payload rather than live state.
   Every path degrades through the adapter's in-memory fallback and never throws,
   so a slot op can never break the game loop. Destructive actions (overwrite an
   occupied slot, delete a slot) route through an explicit confirm modal — the
   same two-button showModal pattern confirmNew() already uses for New Game.
   ============================================================================ */
const SLOT_IDS=['slot:1','slot:2','slot:3','slot:4','slot:5'];
function slotNum(id){ return String(id||'').replace('slot:',''); }
// Snapshot the CURRENT live state into one slot, overwriting whatever was there. Mirrors
// writeRingEntry (synchronous {v,ts,state} + compact meta) but with kind:'slot' and the caller's id.
// Reuses ringMeta() for the dashboard fields. Never throws; resolves to the record (or null).
function writeSlotEntry(id){
  try{
    if(!state||!state.company) return Promise.resolve(null);
    const payload=JSON.stringify({v:SAVE_VERSION, ts:Date.now(), state}); // state is JSON-safe (see writeSave)
    const rec={ id, kind:'slot', name:(state.company||'save')+' · y'+(state.year||''), ts:Date.now(), meta:ringMeta(), payload };
    return idbPut(rec).then(()=>rec).catch(e=>{ _idbWarnOnce(e); return null; });
  }catch(e){ _idbWarnOnce(e); return Promise.resolve(null); }
}
// Slot-picker modal. Lists all 5 slots (empty ones as a clear empty state, occupied ones with the same
// meta-card style the ring's restore UI uses). Save actions are only offered when there's a real live
// game to capture — from the startup screen (before Continue/New) there's nothing worth saving, so those
// buttons are withheld; Load/Export/Delete stay available so a player can jump straight into a slot.
function showManageSaves(){
  const canSave=!!(_gameStarted && state && state.company && (!state.over||(typeof continuityStateOwnsSave==='function'&&continuityStateOwnsSave(state))));
  idbGetAll().then(entries=>{
    const byId={}; for(const e of (entries||[])){ if(e && e.kind==='slot' && e.id) byId[e.id]=e; } // kind filter: ring entries never leak in
    const rows=SLOT_IDS.map((id,i)=>{ const n=i+1, e=byId[id];
      if(e){ const m=e.meta||{}; const when=e.ts?new Date(e.ts).toLocaleString():'';
        return `<div class="card" style="background:var(--panel2);margin-bottom:6px">
          <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:2px">
            <b style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em">Slot ${n}</b>
            <span style="font-size:13px;color:var(--ink)">${esc(m.company||'—')} · year ${m.year||'—'}${m.era?` · ${m.era}`:''}</span>
          </div>
          <div class="dim" style="font-size:11px;margin-bottom:6px">${fM(m.money||0)} · ${m.flights||0} flights${m.difficulty?` · ${m.difficulty}`:''}${when?` · ${when}`:''}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn" style="font-size:12px" onclick="slotLoad('${id}')">▸ Load</button>
            ${canSave?`<button class="btn ghost" style="font-size:12px" onclick="slotSaveConfirm('${id}')">💾 Overwrite</button>`:''}
            <button class="btn ghost" style="font-size:12px" onclick="slotExport('${id}')">⬇ Export</button>
            <button class="btn ghost danger" style="font-size:12px" onclick="slotDeleteConfirm('${id}')">🗑 Delete</button>
          </div>
        </div>`;
      }
      return `<div class="card" style="background:var(--panel2);margin-bottom:6px;display:flex;align-items:center;gap:8px">
        <div style="flex:1;min-width:0">
          <b style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em">Slot ${n}</b>
          <span class="dim" style="font-size:12px;margin-left:8px">empty — no save here yet</span>
        </div>
        ${canSave?`<button class="btn" style="font-size:12px" onclick="slotSave('${id}')">💾 Save here</button>`:''}
      </div>`;
    }).join('');
    showModal(`<h2>Manage saves</h2>
      <p class="muted" style="font-size:12px;margin:2px 0 10px">Five manual save slots, kept in this browser (separate from the automatic checkpoints).${canSave?' Saving into a slot overwrites whatever is there.':' Continue or start a game to save into a slot.'}</p>
      ${rows}
      <button class="btn ghost" style="width:100%;margin-top:8px" onclick="hideModal()">Close</button>`);
  }).catch(e=>{ try{ showModal(`<h2>Manage saves</h2><p class="muted">Save slots are unavailable in this browser.</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} });
}
// Save into a slot (direct — used for an empty slot and as the confirmed action for an overwrite), then
// re-render the picker so the new meta shows immediately. Never throws.
function slotSave(id){
  return writeSlotEntry(id).then(rec=>{ try{ if(rec) log('info','Saved to slot '+slotNum(id)+'.'); }catch(_){} showManageSaves(); return rec; })
    .catch(e=>{ _idbWarnOnce(e); showManageSaves(); return null; });
}
// Overwriting an OCCUPIED slot destroys a save with no undo — gate it behind the same two-button confirm
// modal confirmNew() uses. Cancel returns to the picker (no data touched).
function slotSaveConfirm(id){ const n=slotNum(id);
  showModal(`<h2>Overwrite slot ${n}?</h2>
    <p class="muted" style="font-size:12px">The save currently in slot ${n} will be replaced with your current game. This can't be undone.</p>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn danger" style="flex:1" onclick="slotSave('${id}')">Overwrite slot ${n}</button>
      <button class="btn ghost" style="flex:1" onclick="showManageSaves()">Cancel</button>
    </div>`);
}
// Load a slot through the UNIFIED load path (loadSaveFromText → snapshotLiveToRing + applyLoadedSave), so
// the current live game is snapshotted into the autosave ring BEFORE this overwrite — identical
// import-safety behaviour to a file import or a ring restore. Read into memory first (mirrors
// restoreRingEntry) so that pre-load snapshot can freely write without harming the read. Never throws.
function slotLoad(id){
  return idbGet(id).then(rec=>{
    if(!rec||!rec.payload){ try{ showModal(`<h2>Load Failed</h2><p class="muted">That slot could not be read.</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} return; }
    loadSaveFromText(rec.payload, 'Loaded from slot '+slotNum(id)+'.'); // unified path + pre-load ring snapshot of the current game
  }).catch(e=>{ try{ showModal(`<h2>Load Failed</h2><p class="muted">${(e&&e.message)||'Unknown error'}</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} });
}
// Delete is destructive with no undo — confirm first (same pattern as overwrite). slotDelete clears ONLY
// the targeted slot (idbDelete by exact id) and leaves the other slots and the ring entries untouched.
function slotDeleteConfirm(id){ const n=slotNum(id);
  showModal(`<h2>Delete slot ${n}?</h2>
    <p class="muted" style="font-size:12px">This permanently removes the save in slot ${n}. This can't be undone.</p>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn danger" style="flex:1" onclick="slotDelete('${id}')">Delete slot ${n}</button>
      <button class="btn ghost" style="flex:1" onclick="showManageSaves()">Cancel</button>
    </div>`);
}
function slotDelete(id){
  return idbDelete(id).then(()=>{ try{ log('info','Deleted slot '+slotNum(id)+'.'); }catch(_){} showManageSaves(); })
    .catch(e=>{ _idbWarnOnce(e); showManageSaves(); });
}
// Export one slot's save to a file. Reuses exportSave's download mechanics + filename convention
// (orbital-ventures-<company>-y<year>.json) but sources the payload from the slot record rather than live
// state — rec.payload is ALREADY the {v,ts,state} wrapper, so no re-serialization is needed. Never throws.
function slotExport(id){
  return idbGet(id).then(rec=>{
    if(!rec||!rec.payload){ try{ showModal(`<h2>Export Failed</h2><p class="muted">That slot could not be read.</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} return; }
    try{
      const m=rec.meta||{};
      const blob=new Blob([rec.payload], {type:'application/json'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      const stamp=(m.company||'orbital').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
      a.href=url; a.download=`orbital-ventures-${stamp}-y${m.year||''}.json`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(()=>URL.revokeObjectURL(url), 1500);
      try{ log('info','Slot '+slotNum(id)+' exported to a file.'); }catch(_){}
    }catch(e){ try{ showModal(`<h2>Export Failed</h2><p class="muted">${e.message}</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} }
  }).catch(e=>{ try{ showModal(`<h2>Export Failed</h2><p class="muted">${(e&&e.message)||'Unknown error'}</p><button class="btn" onclick="hideModal()" style="margin-top:8px">OK</button>`); }catch(_){} });
}
