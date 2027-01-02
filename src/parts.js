/* ============================================================================
   E3.0 — Part-Based Vehicle Bench: data model, build graph, and the bridge that
   turns a part graph into the stage intermediate-representation the existing
   physics core (stackPerformance / stageMasses in sim.js) already consumes.

   This is the make-or-break slice of the E3 epic. The whole bet is that a KSP-
   style part graph can be reduced to the SAME {eng,count,prop,dia} stage array
   the slider bench produces today — so the deeply-wired computeVehicle()
   contract (materials, doctrines, heritage, recovery, families, difficulty…)
   is REUSED, not rewritten. If the numerical-equivalence harness passes, the
   rest of E3 is UI on top of a proven core.

   No UI in this slice. No wiring into the live game yet — everything here is
   behind the BENCH_V2 flag and only reachable from tests until E3.5 cutover.
   ============================================================================ */

// Feature flag — part bench is visible on the Design Bench (enabled 2026-11-14). View-only toggle: state.stages stays source of truth.
const BENCH_V2 = true;

/* ---------- Attach-node diameter classes ----------
   Parts connect only at matching node sizes (KSP-style). A class maps to a
   physical diameter in the same "dia" units the old bench used (1.0 = standard,
   which stageDia() clamps to [GEO_DIA_MIN, GEO_DIA_MAX]). */
const NODE_CLASS = {
  tiny:  { id:'tiny',  dia:0.5, label:'0.5 m-class' },
  small: { id:'small', dia:1.0, label:'Standard'    },
  large: { id:'large', dia:1.6, label:'Heavy'       },
  huge:  { id:'huge',  dia:2.4, label:'Super-heavy' },
};

/* ---------- Part categories ---------- */
const PART_CATEGORIES = {
  structural: { id:'structural', name:'Structural', icon:'▭' },
  propulsion: { id:'propulsion', name:'Propulsion', icon:'▼' },
  avionics:   { id:'avionics',   name:'Avionics',   icon:'📡' },
  payload:    { id:'payload',    name:'Payload',    icon:'◗' },
};

/* ---------- Part definitions ----------
   Minimal viable set for E3.0: one tank, one decoupler, one engine, one
   capsule, one nosecone — enough to build a real two-stage crewed rocket end to
   end and diff it against the slider equivalent. The full catalogue lands in
   later slices; the SHAPE here is the contract.

   Node convention: `nodes` lists attach points as {id, at:'top'|'bottom'|
   'radial', class}. `at` is where on THIS part the node sits; a link joins a
   parent node to a child's opposite-facing node. `phys` carries the real stats;
   only the fields relevant to a part are present.

   Engines reference an ENGINES[] id via `engId` rather than duplicating thrust/
   isp — the part is a mount for a known powerplant, so heritage/cost/rel all
   keep flowing from the existing engine model. Tanks carry propMass directly.
   `dia` is the part's body diameter, feeding the same geoStructMult path. */
const PART_DEFS = {
  // — structural —
  tank_std: {
    id:'tank_std', cat:'structural', name:'Propellant Tank', short:'TNK', base:true,
    era:0, dia:1.0, px:{len:140, dia:90},
    nodes:[ {id:'top', at:'top', class:'small'}, {id:'bot', at:'bottom', class:'small'}, {id:'rad', at:'radial', class:'small'} ], // E3.3: radial node for strap-on boosters
    // propMass is the *nominal full* load; the bench lets the player stretch it
    // (E3.2). Dry structural mass is computed via the existing tankStruct() at
    // bridge time, NOT stored here — so tank material σ keeps applying.
    phys:{ propMass:8.0, dragCoeff:0.2, crossSection:1.0 },
    blurb:'A stretchable propellant tank. The backbone of every stage.',
  },
  /* ---------- PP.3: diameter tank tiers ----------
     PP.1 shipped 8 engine parts in the 'tiny'/'large'/'huge' node classes that had
     nowhere to mount — tank_std is the game's only tank, and it's 'small'. These
     three tiers unstick them. Nominal propMass scales ~diameter² (cross-sectional
     area), same as tank_std's role — a starting point the bench lets the player
     stretch, not a hard cap. dia feeds the SAME tankStruct()/geoStructMult() path
     tank_std already uses (clamped GEO_DIA_MIN..GEO_DIA_MAX=0.7..1.4 regardless of
     the raw part dia, so a huge tank's structural penalty is bounded, not a cliff).
     No research gate — tank diameter is a structural choice, not a tech unlock,
     same as tank_std/decoupler/nosecone being base:true already. */
  tank_tiny: {
    id:'tank_tiny', cat:'structural', name:'Tiny Propellant Tank', short:'TNK', base:true,
    era:0, dia:0.5, px:{len:64, dia:48},
    nodes:[ {id:'top', at:'top', class:'tiny'}, {id:'bot', at:'bottom', class:'tiny'}, {id:'rad', at:'radial', class:'tiny'} ],
    phys:{ propMass:2.0, dragCoeff:0.2, crossSection:0.25 },
    blurb:'A slim 0.5m-class tank for small upper-stage and transfer engines. Stretchable, same as every tank.',
  },
  tank_large: {
    id:'tank_large', cat:'structural', name:'Heavy Propellant Tank', short:'TNK', base:true,
    era:0, dia:1.6, px:{len:180, dia:144},
    nodes:[ {id:'top', at:'top', class:'large'}, {id:'bot', at:'bottom', class:'large'}, {id:'rad', at:'radial', class:'large'} ],
    phys:{ propMass:20.0, dragCoeff:0.2, crossSection:2.56 },
    blurb:'A wide-body 1.6m-class tank for heavy-lift first-stage engines. Stretchable, same as every tank.',
  },
  tank_huge: {
    id:'tank_huge', cat:'structural', name:'Super-Heavy Propellant Tank', short:'TNK', base:true,
    era:0, dia:2.4, px:{len:220, dia:216},
    nodes:[ {id:'top', at:'top', class:'huge'}, {id:'bot', at:'bottom', class:'huge'}, {id:'rad', at:'radial', class:'huge'} ],
    phys:{ propMass:46.0, dragCoeff:0.2, crossSection:5.76 },
    blurb:'A super-heavy 2.4m-class tank built for the biggest engines in the fleet. Stretchable, same as every tank.',
  },
  /* ---------- PP.3: diameter adapters ----------
     Without these, a large/huge stack has no way to reach the small-class capsule,
     probe core, nosecone, or decoupler — every payload/staging part the game has is
     'small'. Rather than quadruple every structural/payload part across 4 diameter
     tiers, one adapter per adjacent tier transition lets the existing small-class
     cap sit atop ANY stack. Standard KSP solution to this exact problem. Each
     adapter is a thin structural part with two DIFFERENT node classes — top faces
     the narrower tier, bottom faces the wider one, so a stack always narrows toward
     the payload the way a real rocket does. */
  adapter_tiny_small: {
    id:'adapter_tiny_small', cat:'structural', name:'Tiny–Standard Adapter', short:'ADP', base:true,
    era:0, dia:0.75, px:{len:24, dia:68},
    nodes:[ {id:'top', at:'top', class:'tiny'}, {id:'bot', at:'bottom', class:'small'} ],
    phys:{ dryMass:0.05, dragCoeff:0.15, crossSection:1.0 },
    blurb:'Steps a 0.5m tiny-class part up to a standard 1.0m mount, or vice-versa.',
  },
  adapter_small_large: {
    id:'adapter_small_large', cat:'structural', name:'Standard–Heavy Adapter', short:'ADP', base:true,
    era:0, dia:1.3, px:{len:32, dia:116},
    nodes:[ {id:'top', at:'top', class:'small'}, {id:'bot', at:'bottom', class:'large'} ],
    phys:{ dryMass:0.15, dragCoeff:0.15, crossSection:1.0 },
    blurb:'Steps a standard 1.0m payload/decoupler stack down onto a 1.6m heavy-lift booster.',
  },
  adapter_large_huge: {
    id:'adapter_large_huge', cat:'structural', name:'Heavy–Super-Heavy Adapter', short:'ADP', base:true,
    era:0, dia:2.0, px:{len:36, dia:180},
    nodes:[ {id:'top', at:'top', class:'large'}, {id:'bot', at:'bottom', class:'huge'} ],
    phys:{ dryMass:0.30, dragCoeff:0.15, crossSection:1.0 },
    blurb:'Steps a 1.6m heavy stack down onto a 2.4m super-heavy booster.',
  },
  decoupler: {
    id:'decoupler', cat:'structural', name:'Stage Decoupler', short:'DEC', base:true,
    era:0, dia:1.0, px:{len:18, dia:96},
    nodes:[ {id:'top', at:'top', class:'small'}, {id:'bot', at:'bottom', class:'small'} ],
    // A decoupler is the staging boundary: everything below it separates as a
    // spent stage. Small real mass; carries no propellant.
    phys:{ dryMass:0.08, dragCoeff:0.1, crossSection:1.0, isDecoupler:true },
    blurb:'Separates a spent stage. Defines where one stage ends and the next begins.',
  },
  nosecone: {
    id:'nosecone', cat:'structural', name:'Aerodynamic Nosecone', short:'NOS', base:true,
    era:0, dia:1.0, px:{len:70, dia:90},
    nodes:[ {id:'bot', at:'bottom', class:'small'} ], // caps a stack — bottom node only
    phys:{ dryMass:0.12, dragCoeff:0.05, crossSection:1.0 }, // low drag is the point
    blurb:'Caps the stack and cuts drag. The pointy end goes up.',
  },
  // — propulsion —
  engine_a4: {
    id:'engine_a4', cat:'propulsion', name:'V-2 (A-4) Powerplant', short:'ENG',
    era:0, dia:1.0, px:{len:56, dia:80}, engId:'a4', // pulls thrust/isp/mass/cost/rel from ENGINES.a4; a4 starts unlocked (state.unlocked={a4:true}), so this is available from turn 1 via the SAME engId gate every other engine part uses — not a base-part bypass.
    nodes:[ {id:'top', at:'top', class:'small'} ], // engine hangs off the bottom of a tank
    phys:{ dragCoeff:0.3, crossSection:1.0 },
    blurb:'The engine that started it all. Mounts to the base of a stage.',
  },
  /* ---------- PP.1: launch/upper-stage engine parts ----------
     One part per engId, class-sized to its thrust tier (tiny<150kN vac, small 150-900,
     large 900-3000, huge>3000 — matches ENGINES.thrustVac so a player can eyeball which
     tank tier an engine wants without opening the R&D screen). No propMass on any liquid
     engine part — propellant comes from the tank it's mounted under, exactly like
     engine_a4. Gating is automatic via PP.0's partAvailable(): each part is available
     the instant state.unlocked[engId] flips true, so these never need their own
     reqResearch — the tech tree already IS the gate, through the engine unlock. */
  engine_s3d: {
    id:'engine_s3d', cat:'propulsion', name:'Rocketdyne S-3D', short:'ENG',
    era:0, dia:1.0, px:{len:58, dia:82}, engId:'kerolox_mk1',
    nodes:[ {id:'top', at:'top', class:'small'} ],
    phys:{ dragCoeff:0.3, crossSection:1.0 },
    blurb:'The first real kerosene-fueled powerplant — more thrust and Isp than the A-4, standard-diameter mount.',
  },
  engine_vernier: {
    id:'engine_vernier', cat:'propulsion', name:'Bell XLR81-BA-7', short:'ENG',
    era:0, dia:0.5, px:{len:34, dia:48}, engId:'vernier_v',
    nodes:[ {id:'top', at:'top', class:'tiny'} ],
    phys:{ dragCoeff:0.25, crossSection:1.0 },
    blurb:'A small, restartable upper-stage engine — low thrust, but strong vacuum Isp for its size.',
  },
  engine_ma3: {
    id:'engine_ma3', cat:'propulsion', name:'Rocketdyne LR105-NA-5', short:'ENG',
    era:0, dia:1.0, px:{len:64, dia:86}, engId:'kerolox_mk2',
    nodes:[ {id:'top', at:'top', class:'small'} ],
    phys:{ dragCoeff:0.3, crossSection:1.0 },
    blurb:'A stage-and-a-half sustainer — keeps firing well past first-stage separation on the same standard mount.',
  },
  engine_lr79: {
    id:'engine_lr79', cat:'propulsion', name:'Rocketdyne LR89-NA-5', short:'ENG',
    era:0, dia:1.0, px:{len:60, dia:84}, engId:'kerolox_le',
    nodes:[ {id:'top', at:'top', class:'small'} ],
    phys:{ dragCoeff:0.3, crossSection:1.0 },
    blurb:'The Atlas booster engine: more thrust and Isp than the S-3D, and dearer.',
  },
  engine_h1: {
    id:'engine_h1', cat:'propulsion', name:'Rocketdyne H-1', short:'ENG',
    era:0, dia:1.6, px:{len:74, dia:112}, engId:'kerolox_mk3',
    nodes:[ {id:'top', at:'top', class:'large'} ],
    phys:{ dragCoeff:0.35, crossSection:1.0 },
    blurb:'The heavy-lift powerplant that puts crew and life support into orbit. Needs a heavy-class tank mount.',
  },
  engine_f1: {
    id:'engine_f1', cat:'propulsion', name:'Rocketdyne F-1', short:'ENG',
    era:0, dia:2.4, px:{len:100, dia:150}, engId:'f1_class',
    nodes:[ {id:'top', at:'top', class:'huge'} ],
    phys:{ dragCoeff:0.4, crossSection:1.0 },
    blurb:'An order of magnitude beyond anything before it — 6.7 MN of thrust. Only a super-heavy tank can carry it.',
  },
  engine_methalox: {
    id:'engine_methalox', cat:'propulsion', name:'SpaceX Raptor 2', short:'ENG',
    era:0, dia:1.6, px:{len:70, dia:108}, engId:'methalox',
    nodes:[ {id:'top', at:'top', class:'large'} ],
    phys:{ dragCoeff:0.35, crossSection:1.0 },
    blurb:'High Isp AND high thrust on one engine — the basis of a reusable booster. Heavy-class mount.',
  },
  engine_aj10: {
    id:'engine_aj10', cat:'propulsion', name:'Aerojet AJ10-137', short:'ENG',
    era:0, dia:0.5, px:{len:38, dia:50}, engId:'hyper_storable',
    nodes:[ {id:'top', at:'top', class:'tiny'} ],
    phys:{ dragCoeff:0.25, crossSection:1.0 },
    blurb:'Storable, restartable, sits ready for days then reignites on command — the transfer-stage and lander workhorse.',
  },
  engine_j2: {
    id:'engine_j2', cat:'propulsion', name:'Rocketdyne J-2', short:'ENG',
    era:0, dia:1.6, px:{len:76, dia:110}, engId:'hydrolox_up',
    nodes:[ {id:'top', at:'top', class:'large'} ],
    phys:{ dragCoeff:0.35, crossSection:1.0 },
    blurb:'High-thrust LH₂/LOX upper-stage power — the energy to throw heavy payloads to orbit and beyond.',
  },
  engine_rl10: {
    id:'engine_rl10', cat:'propulsion', name:'P&W RL10A-3-3A', short:'ENG',
    era:0, dia:0.5, px:{len:36, dia:46}, engId:'hydrolox_rl10',
    nodes:[ {id:'top', at:'top', class:'tiny'} ],
    phys:{ dragCoeff:0.25, crossSection:1.0 },
    blurb:'Tiny mount, enormous vacuum Isp — little thrust, but nothing chemical burns more efficiently per kilogram.',
  },
  engine_methalox_vac: {
    id:'engine_methalox_vac', cat:'propulsion', name:'SpaceX Raptor Vacuum', short:'ENG',
    era:0, dia:1.0, px:{len:62, dia:88}, engId:'methalox_vac',
    nodes:[ {id:'top', at:'top', class:'small'} ],
    phys:{ dragCoeff:0.3, crossSection:1.0 },
    blurb:'A vacuum-optimized methalox upper — trades the full-flow booster\'s thrust for far more vacuum Isp.',
  },
  /* OV-F2: the engines added on 2027-01-02. Pictures: tools/blender/part_models.py. */
  engine_corporal: { id:'engine_corporal', cat:'propulsion', name:'JPL Corporal E', short:'ENG', era:0, dia:0.5, px:{len:34, dia:48}, engId:'corporal', nodes:[ {id:'top', at:'top', class:'tiny'} ], phys:{ dragCoeff:0.25, crossSection:1.0 }, blurb:'Pressure-fed and hypergolic: no turbopump, no igniter. Cheap, toxic and modest.' },
  engine_redstone: { id:'engine_redstone', cat:'propulsion', name:'Rocketdyne A-7', short:'ENG', era:0, dia:1.0, px:{len:58, dia:82}, engId:'redstone_a7', nodes:[ {id:'top', at:'top', class:'small'} ], phys:{ dragCoeff:0.3, crossSection:1.0 }, blurb:'The V-2 engine grown up: half again the thrust, lighter and simpler.' },
  engine_gamma2: { id:'engine_gamma2', cat:'propulsion', name:'Gamma 2', short:'ENG', era:0, dia:0.5, px:{len:34, dia:52}, engId:'gamma2', nodes:[ {id:'top', at:'top', class:'tiny'} ], phys:{ dragCoeff:0.25, crossSection:1.0 }, blurb:'Peroxide and kerosene for an upper stage. Two chambers, very reliable.' },
  engine_gamma8: { id:'engine_gamma8', cat:'propulsion', name:'Gamma 8', short:'ENG', era:0, dia:1.0, px:{len:46, dia:90}, engId:'gamma8', nodes:[ {id:'top', at:'top', class:'small'} ], phys:{ dragCoeff:0.3, crossSection:1.0 }, blurb:'Eight small chambers on high-test peroxide. Low Isp, dense propellant, very reliable.' },
  engine_rd107: { id:'engine_rd107', cat:'propulsion', name:'RD-107', short:'ENG', era:0, dia:1.6, px:{len:66, dia:112}, engId:'rd107', nodes:[ {id:'top', at:'top', class:'large'} ], phys:{ dragCoeff:0.35, crossSection:1.0 }, blurb:'One turbopump, four chambers. The engine that launched Sputnik.' },
  engine_rd0110: { id:'engine_rd0110', cat:'propulsion', name:'RD-0110', short:'ENG', era:0, dia:1.0, px:{len:54, dia:92}, engId:'rd0110', nodes:[ {id:'top', at:'top', class:'small'} ], phys:{ dragCoeff:0.3, crossSection:1.0 }, blurb:'A four-chamber kerosene upper-stage engine with a vacuum Isp of 326 s.' },
  engine_rd119: { id:'engine_rd119', cat:'propulsion', name:'RD-119', short:'ENG', era:0, dia:0.5, px:{len:48, dia:48}, engId:'rd119', nodes:[ {id:'top', at:'top', class:'tiny'} ], phys:{ dragCoeff:0.25, crossSection:1.0 }, blurb:'UDMH and liquid oxygen: 352 s in vacuum from 168 kg.' },
  engine_lr87: { id:'engine_lr87', cat:'propulsion', name:'LR87-AJ-5', short:'ENG', era:0, dia:1.6, px:{len:76, dia:116}, engId:'lr87', nodes:[ {id:'top', at:'top', class:'large'} ], phys:{ dragCoeff:0.35, crossSection:1.0 }, blurb:'Two chambers of storable thrust for a first stage.' },
  engine_lr91: { id:'engine_lr91', cat:'propulsion', name:'LR91-AJ-5', short:'ENG', era:0, dia:1.0, px:{len:68, dia:78}, engId:'lr91', nodes:[ {id:'top', at:'top', class:'small'} ], phys:{ dragCoeff:0.3, crossSection:1.0 }, blurb:'The Titan II second-stage engine: storable, pump-fed, 445 kN.' },
  engine_rd253: { id:'engine_rd253', cat:'propulsion', name:'RD-253', short:'ENG', era:0, dia:1.6, px:{len:78, dia:100}, engId:'rd253', nodes:[ {id:'top', at:'top', class:'large'} ], phys:{ dragCoeff:0.35, crossSection:1.0 }, blurb:'Storable staged combustion at 147 bar. The Proton engine.' },
  engine_nk33: { id:'engine_nk33', cat:'propulsion', name:'NK-33', short:'ENG', era:0, dia:1.6, px:{len:80, dia:104}, engId:'nk33', nodes:[ {id:'top', at:'top', class:'large'} ], phys:{ dragCoeff:0.35, crossSection:1.0 }, blurb:'Oxidizer-rich staged combustion: 331 s in vacuum and a remarkable thrust-to-weight ratio.' },
  engine_rd180: { id:'engine_rd180', cat:'propulsion', name:'RD-180', short:'ENG', era:0, dia:2.4, px:{len:92, dia:146}, engId:'rd180', nodes:[ {id:'top', at:'top', class:'huge'} ], phys:{ dragCoeff:0.4, crossSection:1.0 }, blurb:'Two chambers, one turbopump, 3.8 MN at sea level.' },
  engine_merlin1d: { id:'engine_merlin1d', cat:'propulsion', name:'Merlin 1D', short:'ENG', era:0, dia:1.0, px:{len:62, dia:74}, engId:'merlin1d', nodes:[ {id:'top', at:'top', class:'small'} ], phys:{ dragCoeff:0.3, crossSection:1.0 }, blurb:'Simple, light, throttleable and cheap. Made to be flown nine at a time, and again.' },
  engine_rs25: { id:'engine_rs25', cat:'propulsion', name:'RS-25', short:'ENG', era:0, dia:1.6, px:{len:88, dia:112}, engId:'rs25', nodes:[ {id:'top', at:'top', class:'large'} ], phys:{ dragCoeff:0.35, crossSection:1.0 }, blurb:'Fuel-rich staged combustion at 206 bar: 452 s in vacuum, lit on the pad. Very dear.' },
  engine_rs68: { id:'engine_rs68', cat:'propulsion', name:'RS-68', short:'ENG', era:0, dia:2.4, px:{len:96, dia:140}, engId:'rs68', nodes:[ {id:'top', at:'top', class:'huge'} ], phys:{ dragCoeff:0.4, crossSection:1.0 }, blurb:'The largest hydrogen engine flown: plain, heavy and far cheaper than the RS-25.' },
  engine_rl10b2: { id:'engine_rl10b2', cat:'propulsion', name:'RL10B-2', short:'ENG', era:0, dia:0.5, px:{len:48, dia:50}, engId:'rl10b2', nodes:[ {id:'top', at:'top', class:'tiny'} ], phys:{ dragCoeff:0.25, crossSection:1.0 }, blurb:'An RL10 with an extendable carbon nozzle: 465 s, the best of any engine that has flown.' },
  /* ---------- PP.1: solid motors ----------
     Solids are self-contained (own propMass, no separate tank needed) — unlike liquid
     engine parts above, which draw propellant from whatever tank they're mounted under.
     stage_solid_scout is axial (top+bottom nodes): it can BE a stage on its own. The new
     booster_srb generalizes the existing booster_solid pattern one tier up — segmented,
     radial-only, heavy-class mount, for when Castor-class thrust isn't enough. */
  stage_solid_scout: {
    id:'stage_solid_scout', cat:'propulsion', name:'Scout-class Solid Stage', short:'SLD',
    era:0, dia:1.0, px:{len:80, dia:80}, engId:'solid_scout',
    nodes:[ {id:'top', at:'top', class:'small'}, {id:'bot', at:'bottom', class:'small'} ],
    phys:{ propMass:8.0, dragCoeff:0.3, crossSection:1.0 },
    blurb:'A complete solid stage in one part — no throttle, no shutdown once lit, but dead-simple and ready after years in storage.',
  },
  booster_srb: {
    id:'booster_srb', cat:'propulsion', name:'Segmented Solid Booster', short:'SRB',
    era:0, dia:1.6, px:{len:140, dia:60}, engId:'solid_srb',
    nodes:[ {id:'r', at:'radial', class:'large'} ],
    phys:{ propMass:20.0, dragCoeff:0.5, crossSection:0.5 },
    blurb:'Field-jointed segments scale a solid motor to enormous thrust — the heavy-lift strap-on for when Castor-class thrust isn\'t enough. Use symmetry for a matched cluster.',
  },
  // E3.3: strap-on booster — radial-only (no axial nodes, it can't sit IN the spine, only beside
  // it), self-contained (carries its own propellant, unlike engine_a4 which needs a tank). Folds
  // into the existing state.boosters side-channel at bridge time (see buildToStageIR) rather than
  // becoming its own IR stage — the physics core has never modeled parallel/independently-timed
  // staging, and reusing the proven booster math is the honest scope here (see E3.3 ROADMAP note).
  booster_solid: {
    id:'booster_solid', cat:'propulsion', name:'Strap-on Booster', short:'SRB',
    era:0, dia:1.0, px:{len:100, dia:40}, engId:'solid_castor',
    nodes:[ {id:'r', at:'radial', class:'small'} ],
    phys:{ propMass:5.0, dragCoeff:0.5, crossSection:0.3 },
    blurb:'Self-contained solid booster. Straps to the side of a tank for extra liftoff thrust. Use symmetry to add a matched pair.',
  },
  // — payload —
  capsule_mk1: {
    id:'capsule_mk1', cat:'payload', name:'Crew Capsule', short:'CAP', base:true,
    era:0, dia:1.0, px:{len:90, dia:88},
    nodes:[ {id:'bot', at:'bottom', class:'small'} ],
    phys:{ dryMass:1.2, crew:1, dragCoeff:0.4, crossSection:1.0, isPayload:true, hasAvionics:true, powerGen:0.5, powerDraw:0.3 },
    blurb:'A one-seat crew capsule. Its avionics fly the rocket.',
  },
  probe_core: {
    id:'probe_core', cat:'avionics', name:'Probe Guidance Core', short:'GNC', base:true,
    era:0, dia:1.0, px:{len:44, dia:70},
    nodes:[ {id:'top', at:'top', class:'small'}, {id:'bot', at:'bottom', class:'small'} ],
    phys:{ dryMass:0.15, dragCoeff:0.1, crossSection:1.0, hasAvionics:true, isPayload:true, powerDraw:0.3 },
    blurb:'Uncrewed guidance core. Flies the trajectory without a pilot aboard.',
  },
};
// E3.7 (2026-11-14): an engine needs a BOTTOM node, or nothing can sit below it and a multi-stage
// rocket can't be built by hand (an upper stage's engine would have nowhere for the decoupler to go).
// It accepts only a decoupler, of any size — see the decouplerOnly rule in canAttach().
for(const d of Object.values(PART_DEFS)){
  if(d.engId && d.nodes.length===1 && d.nodes[0].at==='top') d.nodes.push({id:'bot', at:'bottom', class:d.nodes[0].class, decouplerOnly:true});
}

function partDef(id){ return PART_DEFS[id]; }
function partsInCategory(cat){ return Object.values(PART_DEFS).filter(p=>p.cat===cat); }

/* ---------- The build graph ----------
   state.build = {
     parts: [ {uid, defId, x, y, rot, sym} ],   // placed instances
     links: [ {parent:uid, parentNode, child:uid, childNode} ],
     root:  uid,                                 // topmost part (payload/nosecone)
   }
   The graph is a tree rooted at the payload end; links point parent→child going
   DOWN the stack (root at top, engines at the bottom). A blank build seeds a
   single root part. */

let _partUid = 0;
function newPartUid(){ return 'p'+(++_partUid); }

function emptyBuild(rootDefId){
  const uid=newPartUid();
  return { parts:[ {uid, defId:rootDefId||'capsule_mk1', x:0, y:0, rot:0, sym:1} ], links:[], root:uid };
}

function buildPart(build, uid){ return build.parts.find(p=>p.uid===uid); }
function childrenOf(build, uid){ return build.links.filter(l=>l.parent===uid).map(l=>({link:l, part:buildPart(build,l.child)})); }

/* Ordered top→bottom traversal of the central stack (the spine from root down
   through bottom nodes). Radial attachments (boosters) are collected separately.
   For E3.0 the viable set is a linear stack, but the walk is written to handle
   the tree so later slices don't need to rework it. */
function stackSpine(build){
  const spine=[]; let cur=build.root; const seen={};
  while(cur && !seen[cur]){
    seen[cur]=true;
    const part=buildPart(build,cur); if(!part) break;
    spine.push(part);
    // follow the child linked to this part's BOTTOM node (the axial continuation)
    const kids=childrenOf(build,cur);
    const axial=kids.find(k=>k.link.parentNode==='bot');
    cur = axial ? axial.part.uid : null;
  }
  return spine;
}
function radialParts(build){
  // parts attached at a radial node — boosters etc. `parentNode` is a NODE ID (e.g. 'rad'), not a
  // facing type — must look up the parent's actual node definition and check its `.at`, not
  // compare the id string to the literal word 'radial'. (Bug from E3.0, uncaught until E3.3 gave
  // this function something real to filter — nothing radial existed to test it against before.)
  const radialLinks=build.links.filter(l=>{
    const parent=buildPart(build, l.parent); const pdef=parent&&partDef(parent.defId);
    const pnode=pdef&&pdef.nodes.find(n=>n.id===l.parentNode);
    return pnode && pnode.at==='radial';
  });
  return radialLinks.map(l=>({link:l, part:buildPart(build,l.child)}));
}

/* ============================================================================
   E3.2 model layer — attach / detach / validation. Pure graph operations, no
   DOM. The drag-drop UI (later in this slice) calls these; keeping them pure
   means the hard part (what can connect to what, and where) is headless-tested
   before any pointer math exists.
   ============================================================================ */

// A node on a part instance is "occupied" if a link already uses it (as parent
// or child side). Returns the list of this part's still-open nodes.
function openNodes(build, uid){
  const part=buildPart(build, uid); if(!part) return [];
  const def=partDef(part.defId); if(!def) return [];
  const usedParent=new Set(build.links.filter(l=>l.parent===uid).map(l=>l.parentNode));
  const usedChild =new Set(build.links.filter(l=>l.child===uid).map(l=>l.childNode));
  return def.nodes.filter(n=>!usedParent.has(n.id) && !usedChild.has(n.id));
}

// Two nodes can connect iff their diameter classes match AND they face opposite
// directions (a bottom node accepts a top node, radial accepts radial). Same-
// facing (top-to-top) is invalid — you'd be gluing two nosecones base to base.
function nodesCompatible(nodeA, nodeB){
  if(!nodeA || !nodeB) return false;
  if(nodeA.class !== nodeB.class) return false; // hard block: diameter mismatch
  const opp = (a,b)=>(a==='top'&&b==='bottom')||(a==='bottom'&&b==='top');
  if(nodeA.at==='radial' && nodeB.at==='radial') return true;
  return opp(nodeA.at, nodeB.at);
}

// PP.0: is the part `parentUid` in the LAUNCH (first-firing / ground-lit) stage?
// spineGroups splits the top→bottom spine at each decoupler; firing order reverses
// that, so the launch stage is the BOTTOM-MOST group — everything below the lowest
// decoupler. A radial parent (booster on a tank) inherits its spine-parent's group.
// Used to forbid transfer-only engines on the ground stage. Fail-OPEN (returns true,
// the stricter answer) only when the spine can't be resolved, so a malformed build
// never silently permits a transfer engine on the pad.
function attachWouldBeLaunchStage(build, parentUid){
  const g=spineGroups(build);
  if(g.error || !g.groups.length) return true; // can't resolve → assume launch stage (stricter)
  const launchGroup=g.groups[g.groups.length-1]; // bottom-most = first to fire
  if(!launchGroup) return true;
  // resolve a radial parent (e.g. attaching to a booster) back to its spine anchor
  let anchor=parentUid;
  const spineUids=new Set(g.spine.map(p=>p.uid));
  if(!spineUids.has(anchor)){
    const link=build.links.find(l=>l.child===anchor);
    if(link) anchor=link.parent;
  }
  return launchGroup.some(p=>p.uid===anchor);
}

/* ---------- PP.0: part availability gate ----------
   A part becomes available exactly when the tech that grants it is researched —
   mirroring the SLIDER bench, which already filters engines by
   `state.unlocked[e.id]` (see render.js unlockedEngines / renderStages). Keeping
   the two benches on the SAME unlock signal is the whole point of the E3
   equivalence discipline: the part palette must never offer an engine the slider
   bench would refuse, or vice-versa.

   Three kinds of part:
     • engine parts (def.engId) → available iff that engine id is in state.unlocked.
       This is the exact predicate the slider bench uses, so they stay in lockstep
       through every research change (including the tech-tree merges we just did —
       reconcileResearch repopulates state.unlocked from the LIVE tree, so a merged
       or removed node can't strand a part).
     • parts with an explicit def.reqResearch → available iff that node is researched.
       For non-engine unlocks (a fairing behind a research node, etc.).
     • everything else (base structural parts: tank, decoupler, nosecone) → always
       available. def.base:true makes this explicit and greppable.

   era is DELIBERATELY not a hard gate. ERAS are soft/overlapping/calendar-driven
   by design (see the currentEra comment in data.js) — the game gates capability on
   RESEARCH, not year. def.era stays as a display-sort/flavor hint only. */
function partAvailable(def, st){
  if(!def) return false;
  st = st || (typeof state!=='undefined' ? state : null);
  if(!st) return true; // no game state (pure geometry tests) → don't gate
  if(def.base) return true;
  if(def.engId) return !!(st.unlocked && st.unlocked[def.engId]);
  if(def.reqResearch) return !!(st.research && st.research[def.reqResearch]);
  return true;
}
// Human-readable reason a part is locked, for the greyed palette tooltip. Names the
// engine (whose own research node the player can go find) or the research node id.
function partLockReason(def){
  if(!def) return '';
  if(def.engId){ const e=(typeof ENGINES!=='undefined')&&ENGINES[def.engId]; return e?`Unlock ${e.name} in R&D`:'Locked — research required'; }
  if(def.reqResearch) return 'Requires research: '+def.reqResearch;
  return '';
}

// Can `childDefId` attach to the open node `parentNode` of part `parentUid`?
// Returns {ok, childNode?, why?}. The child attaches via its first compatible
// open node (typically its 'top' if the parent offers a 'bottom').
function canAttach(build, parentUid, parentNodeId, childDefId){
  const parent=buildPart(build, parentUid); if(!parent) return {ok:false, why:'no such part'};
  const pdef=partDef(parent.defId); if(!pdef) return {ok:false, why:'unknown parent'};
  const pnode=pdef.nodes.find(n=>n.id===parentNodeId); if(!pnode) return {ok:false, why:'no such node'};
  if(!openNodes(build, parentUid).some(n=>n.id===parentNodeId)) return {ok:false, why:'node occupied'};
  const cdef=partDef(childDefId); if(!cdef) return {ok:false, why:'unknown part'};
  // NOTE: the research/unlock gate is DELIBERATELY not here. Availability is a UI
  // affordance (what the palette offers), not graph integrity — a loaded save may
  // legitimately hold a part that research changes have since gated, and the graph
  // must still represent it. The gate lives at the interaction entry points
  // (benchPaletteClick, benchCanvasDrop) via partAvailable(). What DOES belong here
  // is transfer-only enforcement below: a transfer engine on a ground-lit stage is
  // physically wrong regardless of how the build was constructed.
  // PP.0 transfer-only enforcement: a nuclear/electric transfer engine cannot power
  // a launch stage. Mirrors the slider bench's `!e.transferOnly` filter on ground
  // stages. "Launch stage" in graph terms = the first-firing stage (stage 0), i.e.
  // the group that has no decoupler BELOW it. We evaluate it against the build as it
  // WOULD be after this attach by checking where the parent group sits.
  if(cdef.engId && ENGINES && ENGINES[cdef.engId] && ENGINES[cdef.engId].transferOnly){
    if(attachWouldBeLaunchStage(build, parentUid)) return {ok:false, why:`${ENGINES[cdef.engId].name} is a transfer-stage engine — it can't power a launch (ground-lit) stage. Place it above a decoupler.`};
  }
  // E3.7: below an engine only a decoupler fits (size-agnostic: the decoupler is the interstage).
  if(pnode.decouplerOnly){
    if(!cdef.phys.isDecoupler) return {ok:false, why:'only a decoupler fits below an engine — it separates this stage from the next'};
    const top=cdef.nodes.find(n=>n.at==='top'); return top?{ok:true, childNode:top.id}:{ok:false, why:'decoupler has no top node'};
  }
  // E3.7: the payload root's top node is for a nose only. Stacking tanks or engines above the payload
  // would bury it mid-stack — and it gave every first click two "valid" spots, so auto-attach stopped working.
  if(parentUid===build.root && pnode.at==='top' && (!cdef.nodes.every(n=>n.at==='bottom') || cdef.phys.isPayload))
    return {ok:false, why:'only a nosecone fits above the payload — stack tanks and engines below it'};
  const cnode=cdef.nodes.find(n=>nodesCompatible(pnode, n));
  if(!cnode) return {ok:false, why: pnode.class!=='small' ? 'no matching '+NODE_CLASS[pnode.class].label+' node on this part' : 'these parts don\'t connect here'};
  return {ok:true, childNode:cnode.id};
}

// Perform an attach. Mutates build. Returns the new child's uid, or null on
// invalid. The new part instance inherits x/y from a caller-supplied hint (the
// drop point) but the graph is the source of truth — layout recomputes from it.
function attachPart(build, parentUid, parentNodeId, childDefId, hint){
  const chk=canAttach(build, parentUid, parentNodeId, childDefId);
  if(!chk.ok) return null;
  const uid=newPartUid();
  build.parts.push({uid, defId:childDefId, x:(hint&&hint.x)||0, y:(hint&&hint.y)||0, rot:0, sym:(hint&&hint.sym)||1});
  build.links.push({parent:parentUid, parentNode:parentNodeId, child:uid, childNode:chk.childNode});
  return uid;
}

// Detach a part AND its whole subtree (everything hanging below it separates
// with it, KSP-style). Cannot detach the root. Returns the removed uids.
function detachPart(build, uid){
  if(uid===build.root) return [];
  // collect the subtree rooted at uid
  const removed=[]; const stack=[uid];
  while(stack.length){
    const u=stack.pop(); removed.push(u);
    for(const l of build.links.filter(l=>l.parent===u)) stack.push(l.child);
  }
  const rm=new Set(removed);
  build.parts=build.parts.filter(p=>!rm.has(p.uid));
  build.links=build.links.filter(l=>!rm.has(l.parent) && !rm.has(l.child));
  return removed;
}

/* ---------- OV-H2: loose assemblies (the hangar) ----------
   An assembly ("sub") is a small graph of its own: {root, parts, links}. All pure: they return new
   objects and never touch the build they are given. */
function partBranch(build, uid){ const out=[], todo=[uid]; while(todo.length){ const u=todo.pop(); out.push(u); for(const l of build.links) if(l.parent===u) todo.push(l.child); } return out; }
function newSub(defId, sym){ const b=emptyBuild(defId); b.parts[0].sym=sym||1; return b; }
// Lift a part with everything below it. Returns {build, sub}, or null for the payload root.
function takeSub(build, uid){
  if(uid===build.root||!buildPart(build,uid)) return null;
  const rest=fuelStamp(benchClone(build)), ids=new Set(partBranch(rest,uid)), sub={root:uid,parts:rest.parts.filter(p=>ids.has(p.uid)),links:rest.links.filter(l=>ids.has(l.parent)&&ids.has(l.child))};
  detachPart(rest,uid); return {build:rest,sub};
}
function subHasTransferOnly(sub){ return sub.parts.filter(p=>{ const d=partDef(p.defId), e=d&&ENGINES[p._engOverride||d.engId]; return e&&e.transferOnly; }).map(p=>p.uid); }
function joinSub(build, parent, node, sub){ // the same rules as canAttach, for a whole assembly; mutates `build`
  const head=buildPart(sub,sub.root), pdef=partDef((buildPart(build,parent)||{}).defId), pnode=pdef&&pdef.nodes.find(n=>n.id===node); if(!head||!pnode) return false;
  const transfer=subHasTransferOnly(sub); let chk=canAttach(build,parent,node,head.defId);
  if(!chk.ok&&transfer.includes(head.uid)){ const cn=partDef(head.defId).nodes.find(n=>nodesCompatible(pnode,n)); if(cn&&!pnode.decouplerOnly&&openNodes(build,parent).some(n=>n.id===node)) chk={ok:true,childNode:cn.id}; } // judged once the stack is whole
  if(!chk.ok||sub.links.some(l=>l.parent===head.uid&&l.parentNode===chk.childNode)) return false;
  build.parts.push(...sub.parts); build.links.push(...sub.links,{parent,parentNode:node,child:head.uid,childNode:chk.childNode}); return true;
}
function buildTransferOk(build,uids){ return uids.every(u=>!attachWouldBeLaunchStage(build,u)); }
// Put an assembly on a joint. An occupied lower joint means "between": what hung there moves below the assembly.
function placeSub(build, target, sub){
  const s=benchClone(sub), held=build.links.find(l=>l.parent===target.parent&&l.parentNode===target.node);
  if(!held){ const b=benchClone(build); return joinSub(b,target.parent,target.node,s)&&buildTransferOk(b,subHasTransferOnly(s))?b:null; }
  const took=takeSub(build,held.child); if(!took||!joinSub(took.build,target.parent,target.node,s)) return null;
  const tail=stackSpine(s).pop(), low=tail&&openNodes(s,tail.uid).find(n=>n.at==='bottom'); if(!low||!joinSub(took.build,tail.uid,low.id,took.sub)) return null;
  return took.build; // no space-only engine check: only a decoupler fits below an engine, so one placed between is never the launch stage
}
// Every joint an assembly can go on: {parent, node, at, insert}.
function subTargets(build, sub){
  const strap=partDef(buildPart(sub,sub.root).defId).nodes.every(n=>n.at==='radial'); // only strap-ons go on the side: a tank there would do nothing
  const out=[]; for(const p of build.parts) for(const n of partDef(p.defId).nodes){ if((n.at==='radial')!==strap) continue;
    if(build.links.some(l=>l.child===p.uid&&l.childNode===n.id)) continue; const insert=build.links.some(l=>l.parent===p.uid&&l.parentNode===n.id); if(insert&&n.at!=='bottom') continue;
    const t={parent:p.uid,node:n.id,at:n.at,insert}; if(placeSub(build,t,sub)) out.push(t); }
  return out;
}
// Lift out one part and close the gap. null when what is below cannot join what is above.
function takeOne(build, uid){
  const l=build.links.find(x=>x.child===uid), took=l&&takeSub(build,uid); if(!took) return null;
  const below=took.sub.links.find(x=>x.parent===uid&&x.parentNode==='bot'); if(!below) return null;
  const cut=takeSub(took.sub,below.child); return cut&&joinSub(took.build,l.parent,l.parentNode,cut.sub)?{build:took.build,sub:cut.build}:null;
}
// E3.3: symmetry. Only meaningful for radially-attached parts (boosters, RCS later) — a spine
// part is by definition singular, there's nothing to mirror. Clamped 1-4 (a reasonable KSP-style
// ceiling; nothing in the physics or rendering assumes more). The bridge already multiplies by
// `.sym` wherever it reads count/prop/mass (established in E3.0/E3.1), so this is purely "let the
// player set the field through a real control" — no new bridge logic needed.
const SYMMETRY_MAX=4;
function applySymmetry(build, uid, n){
  const part=buildPart(build, uid); if(!part) return false;
  const def=partDef(part.defId); if(!def) return false;
  const link=build.links.find(l=>l.child===uid);
  if(!link) return false;
  const parentDef=partDef(buildPart(build,link.parent).defId);
  const pnode=parentDef && parentDef.nodes.find(n=>n.id===link.parentNode);
  if(!pnode || pnode.at!=='radial') return false; // symmetry only applies to radial attachments
  part.sym=Math.max(1, Math.min(SYMMETRY_MAX, Math.round(n)));
  return true;
}
// nearest OPEN, COMPATIBLE node across the whole build. The DOM layer supplies
// node screen-positions via `nodeXY(uid, nodeId) -> {x,y}`; this stays pure by
// taking that lookup as a callback. Returns the best {parentUid, parentNode,
// childNode, dist} within `maxDist`, or null (free placement / invalid).
function findSnapTarget(build, childDefId, dropX, dropY, nodeXY, maxDist){
  maxDist=maxDist||9999;
  let best=null;
  for(const part of build.parts){
    for(const n of openNodes(build, part.uid)){
      const chk=canAttach(build, part.uid, n.id, childDefId);
      if(!chk.ok) continue;
      const pos=nodeXY(part.uid, n.id); if(!pos) continue;
      const d=Math.hypot(pos.x-dropX, pos.y-dropY);
      if(d<=maxDist && (!best || d<best.dist)) best={parentUid:part.uid, parentNode:n.id, childNode:chk.childNode, dist:d};
    }
  }
  return best;
}

// Soft structural warnings (not hard blocks — the player can build something
// questionable, they just get told). Returns an array of warning strings.
function buildWarnings(build){
  const w=[];
  const ir=buildToStageIR(build);
  if(ir.error){ w.push(ir.error); return w; }
  if(ir.warnings) w.push(...ir.warnings);
  // 2026-11-14: the no-avionics and launch-power warnings were removed when the part bench started
  // driving the flown rocket. Guidance is the bench's avionics choice (AVIONICS/avionicsPart());
  // spacecraft power is the POWER_SOURCES system. The payload root always carried guidance, so the
  // open-loop penalty could never fire, and no part generated power, so the deficit could never clear.
  return w;
}

/* ---------- THE BRIDGE: build graph → stage IR ----------
   Walk the spine top→bottom. Accumulate parts into the current stage; when a
   decoupler is crossed, close the stage and start the next. Emit stages in
   FIRING ORDER (bottom stage fires first), matching stackPerformance's
   expectation that stages[0] is the first-burned stage.

   Each emitted stage is {eng, count, prop, dia} — exactly stageMasses()'s
   input. Non-propulsive parts (capsule, nosecone, avionics) contribute their
   dryMass to the PAYLOAD the stack must loft, since the old model treats
   everything above the tanks as payload. That payload is returned alongside so
   the caller can feed it to stackPerformance(stages, payload).

   Returns { stages, payload, crew, warnings } or { error } if unbuildable. */
/* Shared grouping: split the spine (top→bottom) into part-arrays at decoupler
   boundaries. A decoupler ends the group ABOVE it and is dropped (negligible
   structure) rather than starting the next group with it. Used by BOTH the
   physics bridge (which reverses to firing order) and the renderer (which
   draws top→bottom as-is) — one source of truth for "what is a stage". */
function spineGroups(build){
  const spine=stackSpine(build);
  const groups=[]; let cur=[];
  for(const part of spine){
    const def=partDef(part.defId); if(!def) return {error:'unknown part '+part.defId, spine};
    if(def.phys.isDecoupler){ groups.push(cur); cur=[]; continue; }
    cur.push(part);
  }
  groups.push(cur);
  return {groups, spine}; // top→bottom order
}

function buildToStageIR(build){
  if(!build || !build.parts || !build.parts.length) return {error:'empty build'};
  const g=spineGroups(build);
  if(g.error) return {error:g.error};
  if(!g.spine.length) return {error:'no spine'};
  const groups=g.groups.slice().reverse(); // firing order: bottom-of-stack fires first

  let payload=0, crew=0; const warnings=[];
  const stages=[]; const stageSourceGroup=[]; // parallel array: which top-down group produced stages[i]
  // Any group with no engine is payload (capsule/nosecone/avionics on top). The
  // TOPMOST groups are typically payload; a group with an engine is a real stage.
  for(const group of groups){
    let stageProp=0, stageDiaSum=0, stageDiaN=0, engId=null, engCount=0;
    let nonPropDry=0;
    for(const part of group){
      const def=partDef(part.defId);
      const engId_ = part._engOverride || def.engId;
      const prop_  = (part._propOverride!=null) ? part._propOverride : def.phys.propMass;
      const count_ = (part._countOverride!=null) ? part._countOverride : 1;
      if(engId_){ engId=engId_; engCount+=count_*(part.sym||1); }
      const dia_ = (part._diaOverride!=null) ? part._diaOverride : def.dia; // slider diameter carried through a round trip
      if(prop_){ stageProp+=prop_*(part.sym||1); stageDiaSum+=dia_*(part.sym||1); stageDiaN+=(part.sym||1); }
      if(def.phys.crew) crew+=def.phys.crew*(part.sym||1);
      if(!engId_ && !prop_ && def.phys.dryMass) nonPropDry+=def.phys.dryMass*(part.sym||1);
    }
    if(engId && stageProp>0){
      stages.push({ eng:engId, count:engCount||1, prop:round2(stageProp), dia: stageDiaN?round2(stageDiaSum/stageDiaN):1 });
      stageSourceGroup.push(group);
      if(nonPropDry>0) payload+=nonPropDry; // dead structure in a live stage still rides as mass; fold to payload (conservative, matches old "extras are payload" treatment)
    } else {
      // no engine or no propellant → this is payload/structure the stack lofts
      for(const part of group){ const def=partDef(part.defId); payload+=(def.phys.dryMass||0)*(part.sym||1); }
      if(engId && stageProp<=0) warnings.push('A stage has an engine but no propellant.');
    }
  }

  if(!stages.length) return {error:'no propulsive stage — add a tank and an engine'};

  // E3.3: radial-attached boosters. The physics core has no concept of parallel/independently-
  // timed staging (boosterMasses() reads a single state.boosters bundle that augments stage-0's
  // thrust for stage-0's whole burn) — so boosters ONLY take effect when attached to whatever
  // group became stages[0] (the first-firing stage). A booster elsewhere is a real, honest
  // no-op: warn rather than silently drop or silently pretend it did something.
  const stage0Group=stageSourceGroup[0]||[];
  const stage0Uids=new Set(stage0Group.map(p=>p.uid));
  let boosters=null;
  const boosterHits=[]; const offStageHits=[];
  for(const {link, part} of radialParts(build)){
    const def=partDef(part.defId); if(!def) continue;
    const isBoosterPart = def.nodes.every(n=>n.at==='radial') && def.engId && def.phys.propMass; // radial-only + self-propelled
    if(!isBoosterPart) continue;
    if(stage0Uids.has(link.parent)) boosterHits.push(part); else offStageHits.push(part);
  }
  if(offStageHits.length) warnings.push('Boosters only take effect on the first stage to fire — one or more placements elsewhere are decorative only.');
  if(boosterHits.length){
    const byDef={}; for(const p of boosterHits){ byDef[p.defId]=(byDef[p.defId]||0)+(p.sym||1); }
    const defIds=Object.keys(byDef);
    if(defIds.length>1) warnings.push('Mixed booster types aren\'t supported yet — only the first type placed is modeled.');
    const chosen=defIds[0], count=byDef[chosen], bdef=partDef(chosen);
    // honour per-instance overrides (migration + the equivalence harness stamp exact eng/prop onto
    // the booster instance) — reading only the part-def default silently drifts a migrated design
    // whose slider boosters carried a non-default prop.
    const sample=boosterHits.find(p=>p.defId===chosen);
    boosters={ eng: (sample&&sample._engOverride)||bdef.engId, count, prop: (sample&&sample._propOverride!=null)?sample._propOverride:bdef.phys.propMass };
  }

  return { stages, payload:round2(payload), crew, warnings, boosters };
}

// E3.3: run stackPerformance for a build INCLUDING its boosters. boosterMasses() (sim.js) reads
// state.boosters as a global rather than taking a parameter, so this is the one function in the
// bridge that touches global state — deliberately isolated here (buildToStageIR itself stays
// pure) and always restores the prior value, even on error, so it's safe to call from a live
// bench mid-render without corrupting the player's actual slider-bench booster fit.
/* ============================================================================
   E3.4 — per-part physics depth. The phys stats in PART_DEFS (drag, power,
   control) finally do something. CRITICAL constraint: stackPerformance() is the
   shared core the E3.0 equivalence harness locks against the slider bench — it
   MUST NOT change, or slider-vs-graph equivalence breaks. So every E3.4 effect
   is a PURE, PART-BENCH-ONLY adjustment layered on top of stackPerformanceForBuild,
   never touching stackPerformance or the slider path. The slider bench has never
   modeled drag; part-built vehicles get to, as a reward for good aero design.
   ============================================================================ */

// Aero drag loss on the first-stage ascent. The existing physics has gravity
// loss but NO aero loss — this is genuinely new, and symmetric with gravLossFrac:
// a small Δv penalty scaling with frontal drag, mitigated by a nosecone. Bounded
// so it's a design nudge, never a cliff. Returns {dragArea, hasNose, lossFrac}.
const AERO_LOSS_K = 0.02;        // max ~ a few % of stage-1 Δv at the worst geometry
const AERO_LOSS_CAP = 0.06;
const AERO_NOSE_RELIEF = 0.5;    // a nosecone halves drag loss
// The part(s) stacked ABOVE the root via its top node (e.g. a nosecone on a guidance core), topmost first.
// stackSpine() walks down from the root, so without this a nose mounted on the payload was invisible to drag.
function partsAboveRoot(build){
  const out=[]; let cur=build&&build.root, guard=0;
  while(cur && guard++<16){
    const up=(build.links||[]).find(l=>l.parent===cur && l.parentNode==='top');
    if(!up) break; const p=buildPart(build,up.child); if(!p) break; out.unshift(p); cur=p.uid;
  }
  return out;
}
function buildAeroProfile(build){
  const spine=partsAboveRoot(build).concat(stackSpine(build));
  if(!spine.length) return {dragArea:0, hasNose:false, lossFrac:0};
  // frontal drag ≈ the largest cross-section in the stack × the top part's drag
  // coefficient (the top part meets the airstream first). Radial boosters add
  // their cross-section (they sit in the freestream).
  let maxCross=0, topDrag=0.3;
  spine.forEach((p,i)=>{ const d=partDef(p.defId); if(!d) return;
    const baseCs=(p._diaOverride!=null)?p._diaOverride*p._diaOverride:(d.phys.crossSection!=null?d.phys.crossSection:1); // slider diameter → frontal area ∝ dia²
    const cs=baseCs*(d.px?d.px.dia/90:1);
    if(cs>maxCross) maxCross=cs;
    if(i===0) topDrag=(d.phys.dragCoeff!=null?d.phys.dragCoeff:0.3);
  });
  for(const {part} of radialParts(build)){ const d=partDef(part.defId); if(d&&d.phys.crossSection) maxCross+=d.phys.crossSection*(part.sym||1)*0.5; }
  const hasNose = spine.length>0 && partDef(spine[0].defId) && partDef(spine[0].defId).id==='nosecone';
  const dragArea = maxCross*topDrag;
  let lossFrac = Math.min(AERO_LOSS_CAP, AERO_LOSS_K*dragArea);
  if(hasNose) lossFrac*=AERO_NOSE_RELIEF;
  return {dragArea:round2(dragArea), hasNose, lossFrac};
}

function stackPerformanceForBuild(build){
  const ir=buildToStageIR(build);
  if(ir.error) return ir;
  const prevBoosters=state.boosters;
  try{
    state.boosters = ir.boosters || {eng:null, count:0, prop:0};
    const perf=stackPerformance(ir.stages, ir.payload);
    // E3.4 adjustments — layered ON TOP, never inside stackPerformance.
    const aero=buildAeroProfile(build);
    // apply aero drag loss to stage-1 Δv and the total (stage 1 is the atmospheric one)
    const adj=Object.assign({}, ir, perf);
    if(aero.lossFrac>0 && adj.stageDv && adj.stageDv.length){
      const dragDv = adj.stageDv[0]*aero.lossFrac;
      adj.stageDv=adj.stageDv.slice(); adj.stageDv[0]=Math.max(0, adj.stageDv[0]-dragDv);
      adj.totalDv=Math.max(0, adj.totalDv-dragDv);
      adj.dragLoss=round2(dragDv);
    } else { adj.dragLoss=0; }
    adj.aero=aero;
    return adj;
  } finally {
    state.boosters=prevBoosters;
  }
}

/* ---------- Reverse map: old slider design → build graph ----------
   Used by the E3.5 save migration and, right now, by the equivalence harness to
   generate a graph that SHOULD reduce back to the same stages. Produces a linear
   stack: [payload cap] → for each stage top→bottom [tank + engine] with a
   decoupler between stages. Stages come in firing order (stages[0] first), so
   the physical stack is built bottom-up then linked top-down. */
function sliderDesignToBuild(stages, opts){
  opts=opts||{};
  const build={ parts:[], links:[], root:null };
  const add=(defId)=>{ const uid=newPartUid(); build.parts.push({uid, defId, x:0, y:0, rot:0, sym:1}); return uid; };
  // top: a payload part (capsule if crewed, else a probe core), then nosecone omitted for exactness
  const rootUid = add(opts.crewed ? 'capsule_mk1' : 'probe_core');
  build.root=rootUid;
  let prevBottom=rootUid;
  // stages top→bottom in the PHYSICAL stack = reverse of firing order
  const topToBottom=stages.slice().reverse();
  topToBottom.forEach((st, idx)=>{
    // between stages, insert a decoupler (not before the first physical stage,
    // which attaches straight under the payload)
    if(idx>0){
      const dec=add('decoupler');
      build.links.push({parent:prevBottom, parentNode:'bot', child:dec, childNode:'top'});
      prevBottom=dec;
    }
    // tank sized to this stage's prop, then the engine under it
    const tank=add('tank_std');
    // stamp the tank's prop to match the slider stage (bench stretch equivalent)
    buildPart(build,tank)._propOverride = st.prop;
    build.links.push({parent:prevBottom, parentNode:'bot', child:tank, childNode:'top'});
    const eng=add('engine_a4');
    // stamp engine id + count to match
    buildPart(build,eng)._engOverride = st.eng;
    buildPart(build,eng)._countOverride = st.count;
    build.links.push({parent:tank, parentNode:'bot', child:eng, childNode:'top'});
    prevBottom=eng;
  });
  return build;
}

/* Overrides let the harness stamp exact prop/engine/count onto the generic
   parts so the equivalence test isolates the GRAPH→STAGE logic from the (later)
   part-stat catalogue. buildToStageIR honours them when present. */

/* ============================================================================
   E3.1 — Read-only 2D bench render.

   Pure function: state.build -> SVG string. Static (no drag, no animation) —
   the flight-anim's drawVehicle() is a moving-scene imperative Canvas drawer
   built for flame/plume/altitude concerns that don't apply to a parked bench
   preview, so this borrows its VISUAL LANGUAGE (tapered hulls, engine bells,
   dark instrument palette) but is written fresh as an SVG string-builder,
   matching the idiom E1.8's renderBaseSurfaceSVG/renderStationStackSVG already
   established for static part-stack previews.

   Per-stage Δv/TWR labels come from the REAL physics (buildToStageIR ->
   stackPerformance), not decoration — same numbers the old bench would show
   for an equivalent slider design.
   ============================================================================ */
const PART_CAT_COLOR={ structural:'#8a97a3', propulsion:'#d0563a', avionics:'#5aa9e0', payload:'#c9b06b' };

/* Part pictures modelled and rendered in Blender (tools/blender/parts.py -> assets/part-art.js). Each picture covers the part's
   own px box plus PART_ART_MARGIN on every side, so swapping art in never moves a node or a neighbour. Without the file, and in
   blueprint view, the line drawing below is used. */
const PART_ART_MARGIN=8;
let _partArtUrls={};
function partArt(id){
  const all=typeof window!=='undefined'&&window.__OV_PART_ART__, a=all&&all[id]; if(!a) return null;
  if(!_partArtUrls[id]){
    let url='data:image/webp;base64,'+a.src;
    /* one shared object URL per part: the bench redraws on every edit and would otherwise re-parse the whole picture */
    try{ const bin=atob(a.src), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); url=URL.createObjectURL(new Blob([u],{type:'image/webp'}))||url; }catch(_){}
    _partArtUrls[id]=url;
  }
  return {w:a.w, h:a.h, url:_partArtUrls[id]};
}
function partArtImage(id, x, y, w, h){
  const a=partArt(id); if(!a) return '';
  const mx=PART_ART_MARGIN*w/a.w, my=PART_ART_MARGIN*h/a.h;
  return `<image class="part-art" href="${a.url}" x="${x-mx}" y="${y-my}" width="${w+2*mx}" height="${h+2*my}" preserveAspectRatio="none"/>`;
}
/* A graph made from the stage sliders keeps one generic engine/booster part and stores the real choice in _engOverride:
   show the hardware the stage really carries. An engine with no bench part of its own keeps the placed part's picture. */
function partArtId(def, part){
  const eng=part&&part._engOverride; if(!eng||eng===def.engId) return def.id;
  const real=Object.values(PART_DEFS).find(d=>d.engId===eng); return real?real.id:def.id;
}
/* The name to show for a placed part: its fitted engine, not the generic part that holds it. */
function partRealName(def, part){ const e=part&&part._engOverride&&ENGINES[part._engOverride]; return e?e.name:def.name; }
function partThumb(def){
  const a=partArt(def.id); return a?`<img class="part-thumb" src="${a.url}" alt="" draggable="false">`:'';
}

function renderPartSVG(def, x, yTop, scale, eng, part){
  // x,yTop = top-left of this part's bounding box in SVG units; scale applies uniformly.
  // Graphics pass (2026-11-15): parts are drawn as painted-metal hulls (the same white/grey vehicle the
  // 3D bench and the pad show) with the category colour kept as a thin identifying band, instead of
  // flat category-coloured blocks.
  const w=(def.px.dia)*scale, len=(def.px.len)*scale, cx=x+w/2;
  const color=PART_CAT_COLOR[def.cat]||'#8a97a3', edge='#27333d', band=Math.max(2,Math.min(5,len*0.09));
  let s='';
  if(!_benchBlueprint){ const art=partArtImage(partArtId(def,part),x,yTop,w,len); if(art) return art; }
  if(def.phys.isDecoupler){
    s+=`<rect x="${x}" y="${yTop}" width="${w}" height="${len}" fill="#c9a83a" stroke="#8a7420" stroke-width="1"/>`;
    s+=`<line x1="${x}" x2="${x+w}" y1="${yTop+len/2}" y2="${yTop+len/2}" stroke="#4a3f14" stroke-width="1" stroke-dasharray="3 2"/>`;
  } else if(def.id==='nosecone'){
    s+=`<path d="M ${cx} ${yTop} Q ${x+w*0.93} ${yTop+len*0.42} ${x+w} ${yTop+len} L ${x} ${yTop+len} Q ${x+w*0.07} ${yTop+len*0.42} ${cx} ${yTop} Z" fill="url(#partHull)" stroke="${edge}" stroke-width="1"/>`;
  } else if(def.engId){
    // engine: a bell (narrow at the throat where it meets the tank, wide at the exit) + dark thrust structure
    s+=`<rect x="${x+w*0.15}" y="${yTop}" width="${w*0.7}" height="${len*0.25}" fill="#1b2228" stroke="#3a444b" stroke-width="1"/>`;
    s+=`<path d="M ${x+w*0.3} ${yTop+len*0.25} Q ${x+w*0.3} ${yTop+len*0.7} ${x} ${yTop+len} L ${x+w} ${yTop+len} Q ${x+w*0.7} ${yTop+len*0.7} ${x+w*0.7} ${yTop+len*0.25} Z" fill="url(#partBell)" stroke="#3a444b" stroke-width="1"/>`;
    s+=`<line x1="${x+1}" x2="${x+w-1}" y1="${yTop+len-1}" y2="${yTop+len-1}" stroke="${color}" stroke-width="1.6" opacity=".9"/>`;
  } else if(def.phys.crew){
    s+=`<path d="M ${x+w*0.3} ${yTop} L ${x+w*0.7} ${yTop} Q ${x+w} ${yTop+len*0.45} ${x+w} ${yTop+len} L ${x} ${yTop+len} Q ${x} ${yTop+len*0.45} ${x+w*0.3} ${yTop} Z" fill="url(#partHull)" stroke="${edge}" stroke-width="1"/>`;
    s+=`<rect x="${x}" y="${yTop+len-band}" width="${w}" height="${band}" fill="${color}" opacity=".9"/>`;
    s+=`<circle cx="${cx}" cy="${yTop+len*0.45}" r="${w*0.15}" fill="#12202c" stroke="#5aa9e0" stroke-width="1"/>`; // window
  } else if(def.phys.hasAvionics && !def.phys.crew){
    s+=`<rect x="${x}" y="${yTop}" width="${w}" height="${len}" rx="3" fill="url(#partHull)" stroke="${edge}" stroke-width="1"/>`;
    s+=`<rect x="${x}" y="${yTop+len-band}" width="${w}" height="${band}" fill="${color}" opacity=".9"/>`;
    s+=`<circle cx="${cx}" cy="${yTop+(len-band)/2}" r="${Math.max(2.5,w*0.1)}" fill="#0a1420" stroke="#8fd0ff" stroke-width="0.8"/>`; // sensor eye
  } else { // tank / generic structural cylinder
    s+=`<rect x="${x}" y="${yTop}" width="${w}" height="${len}" fill="url(#${eng?'h-'+cape3dHullStyle(eng):'g-'+def.id})" stroke="${edge}" stroke-width="1"/>`;
    if(eng){ for(const q of hullMarks(eng)) s+=`<rect x="${x+q[0]*w}" y="${yTop+q[1]*len}" width="${q[2]*w}" height="${q[3]*len}" fill="${q[4]}"/>`; s+=`<rect x="${x}" y="${yTop+len*.11}" width="${w}" height="${Math.max(1.5,len*.035)}" fill="${curLivery().accent}" opacity=".88"/>`; } /* OV-C6.2: the same markings the finished rocket wears */
    if(len>26){ s+=`<line x1="${x}" x2="${x+w}" y1="${yTop+len*0.5}" y2="${yTop+len*0.5}" stroke="rgba(20,30,40,.28)" stroke-width="1"/>`; }
  }
  return s;
}

// Returns {svg, error} — error means the build couldn't be laid out (mirrors buildToStageIR's contract).
function renderBuildSVG(build, W, H, interactive){
  H=H||420; W=W||260;
  const g=spineGroups(build);
  if(g.error) return {error:g.error};
  const spine=g.spine;
  if(!spine.length) return {error:'no spine'};
  const defs=spine.map(p=>partDef(p.defId));
  if(defs.some(d=>!d)) return {error:'unknown part in spine'};

  const totalLen=defs.reduce((a,d)=>a+d.px.len,0);
  const maxDia=Math.max(...defs.map(d=>d.px.dia));
  const scale=Math.min((W-24)/maxDia, (H-40)/Math.max(totalLen,1));
  const engOf={}; g.groups.forEach(q=>{ const e=q.map(p=>partDef(p.defId)).find(d=>d&&d.engId); if(e) q.forEach(p=>{ engOf[p.uid]=e.engId; }); }); // each stage's paint follows its engine
  const cx=W/2;
  let y=20; // top margin
  let body='';
  const partYRanges=[]; // {uid, top, bottom} in SVG px, for stage-label placement below
  const nodePos={}; // "uid:nodeId" -> {x,y}, exposed when interactive for the snap layer
  for(let i=0;i<spine.length;i++){
    const def=defs[i], w=def.px.dia*scale, len=def.px.len*scale;
    const x=cx-w/2, yTop=y;
    body+=renderPartSVG(def, x, yTop, scale, engOf[spine[i].uid], spine[i]);
    const cluster=def.engId?(spine[i]._countOverride||1):1;
    if(cluster>1) body+=`<text class="part-cluster" x="${x+w+6}" y="${yTop+len*0.75}" fill="${PART_CAT_COLOR.propulsion}" font-size="9" font-family="ui-monospace,monospace">×${cluster}</text>`;
    partYRanges.push({uid:spine[i].uid, top:yTop, bottom:yTop+len});
    // record every node's screen position (top-center / bottom-center; radial at side-center)
    for(const n of def.nodes){
      const nx = n.at==='radial' ? x+w : cx;
      const ny = n.at==='top' ? yTop : n.at==='bottom' ? yTop+len : yTop+len/2;
      nodePos[spine[i].uid+':'+n.id]={x:nx, y:ny};
    }
    y+=len;
  }

  // E3.3: radial boosters — mirrored left/right silhouettes (a 2D side elevation can only ever
  // show two sides regardless of how many copies exist around a real 3D ring, which is the
  // correct KSP convention for this kind of view). sym>1 draws one extra offset pair + a ×N
  // label rather than N literal silhouettes, so the drawing stays legible at sym=4.
  let boosterArt='';
  for(const {link, part} of radialParts(build)){
    const bdef=partDef(part.defId); if(!bdef) continue;
    const parentPos=partYRanges.find(r=>r.uid===link.parent); if(!parentPos) continue;
    const parentDef=defs[spine.findIndex(p=>p.uid===link.parent)]; if(!parentDef) continue;
    const bw=bdef.px.dia*scale*0.7, blen=bdef.px.len*scale;
    const spineHalf=(parentDef.px.dia*scale)/2;
    const midY=(parentPos.top+parentPos.bottom)/2, byTop=midY-blen/2;
    const sym=Math.min(4, Math.max(1, part.sym||1));
    const gap=6*scale;
    for(const side of [-1,1]){
      const bx=cx+side*(spineHalf+gap)-bw/2;
      const art=_benchBlueprint?'':partArtImage(partArtId(bdef,part),bx,byTop,bw,blen); if(art){ boosterArt+=art; continue; }
      boosterArt+=`<rect x="${bx}" y="${byTop}" width="${bw}" height="${blen}" rx="${bw*0.15}" fill="url(#partHull)" stroke="#27333d" stroke-width="1"/>`;
      boosterArt+=`<rect x="${bx}" y="${byTop+blen*0.12}" width="${bw}" height="${Math.max(2,blen*0.05)}" fill="${PART_CAT_COLOR.propulsion}" opacity=".9"/>`;
      boosterArt+=`<path d="M ${bx} ${byTop+bw*0.5} Q ${bx+bw/2} ${byTop-bw*0.9} ${bx+bw} ${byTop+bw*0.5} Z" fill="url(#partHull)" stroke="#27333d" stroke-width="1"/>`;
      // small fin
      boosterArt+=`<path d="M ${bx+(side<0?bw:0)} ${byTop+blen*0.7} L ${bx+(side<0?bw:0)+side*bw*0.6} ${byTop+blen} L ${bx+(side<0?bw:0)} ${byTop+blen} Z" fill="#8a3020"/>`;
    }
    if(sym>1) boosterArt+=`<text x="${cx+spineHalf+gap+bw+4}" y="${midY+3}" fill="#d0563a" font-size="9" font-family="ui-monospace,monospace">×${sym}</text>`;
  }

  // Interactive: draw a small marker on each OPEN node so the player sees valid attach points.
  let nodeMarkers='';
  if(interactive){
    for(const part of build.parts){
      for(const n of openNodes(build, part.uid)){
        const pos=nodePos[part.uid+':'+n.id]; if(!pos) continue;
        nodeMarkers+=`<circle cx="${pos.x}" cy="${pos.y}" r="3.5" fill="#0a1420" stroke="#5aa9e0" stroke-width="1.2" opacity="0.85"><title>Open ${NODE_CLASS[n.class].label} node</title></circle>`;
      }
    }
  }

  // Per-stage Δv/TWR overlay — real physics, not decoration. Booster-aware (E3.3): boosters
  // augment liftoff TWR and total Δv, not individual stage numbers — same convention
  // stackPerformance has always used for the slider bench; see stackPerformanceForBuild.
  const ir=buildToStageIR(build);
  let overlay='';
  if(!ir.error){
    // E3.7: when this graph IS the flown design, label it with the flown numbers (mission payload, real drag)
    // so the diagram agrees with every other readout; a standalone/unflyable graph keeps its own physics.
    const flown=(typeof benchFlyable==='function') && !benchFlyable(ir) && buildDesignSig(build)===benchDesignSig();
    const perf=flown ? computeVehicle() : stackPerformanceForBuild(build);
    // g.groups is top→bottom; firing order (ir.stages) is bottom→top, so stage k in firing
    // order corresponds to group (groups.length-1-k) in the top→bottom list — mirrors the
    // same reversal buildToStageIR applies, keeping label placement in lockstep with the IR.
    const groupsTopDown=g.groups;
    let stageFireIdx=0;
    for(let gi=groupsTopDown.length-1; gi>=0; gi--){
      const grp=groupsTopDown[gi]; if(!grp.length) continue;
      const hasEngine=grp.some(p=>partDef(p.defId).engId);
      if(!hasEngine) continue; // payload/structure-only groups carry no stage label
      const first=partYRanges.find(r=>r.uid===grp[0].uid), last=partYRanges.find(r=>r.uid===grp[grp.length-1].uid);
      const midY=(first.top+last.bottom)/2;
      const dv=ir.stages[stageFireIdx] ? Math.round(perf.stageDv[stageFireIdx]) : null;
      const twr=ir.stages[stageFireIdx] ? perf.stageTwr[stageFireIdx].toFixed(2) : null;
      if(dv!=null){
        overlay+=`<text x="${W-8}" y="${midY+3}" fill="#d7ecf8" stroke="#0b2545" stroke-width="3" paint-order="stroke" stroke-linejoin="round" font-size="9" font-family="ui-monospace,monospace" text-anchor="end">S${stageFireIdx+1} · ${dv} m/s · TWR ${twr}</text>`;
      }
      stageFireIdx++;
    }
  }

  const svg=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto;background:#0b2545;border-radius:8px">`
    +`<defs><linearGradient id="partBell" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2c353c"/><stop offset="0.38" stop-color="#77848d"/><stop offset="1" stop-color="#262e34"/></linearGradient>`
    +`<linearGradient id="partHull" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#8d9aa5"/><stop offset=".3" stop-color="#f1f5f7"/><stop offset=".62" stop-color="#c5ced5"/><stop offset="1" stop-color="#5f6c77"/></linearGradient>`
    +['kerolox_mk1','a4','kerolox_mk2','f1_class','hydrolox_up','hyper_storable','solid_srb'].map(e=>{ const c=hullBodyColor(e,curLivery()); return `<linearGradient id="h-${cape3dHullStyle(e)}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${shade(c,-.3)}"/><stop offset=".3" stop-color="${shade(c,.35)}"/><stop offset=".62" stop-color="${shade(c,-.05)}"/><stop offset="1" stop-color="${shade(c,-.45)}"/></linearGradient>`; }).join('')
    +`<pattern id="partGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(120,180,220,.09)" stroke-width="1"/></pattern>`
    +Object.values(PART_DEFS).map(d=>`<linearGradient id="g-${d.id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#8d9aa5"/><stop offset=".3" stop-color="#f1f5f7"/><stop offset=".62" stop-color="#c5ced5"/><stop offset="1" stop-color="#5f6c77"/></linearGradient>`).join('')
    +`</defs><rect width="${W}" height="${H}" fill="url(#partGrid)"/>${boosterArt}${body}${nodeMarkers}${overlay}</svg>`;
  return {svg, totalLen, maxDia, nodePos, error:null};
}

/* ============================================================================
   E3.2 interactive bench UI — palette + placement. Wires the DOM to the pure
   model layer above. Two placement paths, both routed through attachPart():
   (1) click a palette part -> attaches to the currently-selected open node
       (the reliable, touch-friendly baseline; always works);
   (2) drag a palette part onto the rocket -> live ghost snaps to the nearest
       compatible open node, drop commits (findSnapTarget over the rendered
       nodePos). Drag is the delight; click is the fallback that always works.

   Still gated: renderPartsBench() is only reached when BENCH_V2 is on. Nothing
   here runs in the shipped game yet.
   ============================================================================ */
let _benchBuild = null;          // the live editing graph (mirrors state.build once wired at E3.5)
let _benchSelNode = null;        // "uid:nodeId" currently selected as the click-attach target
let _benchDrag = null;           // {defId} while dragging a palette part
// E3.6: undo/redo. Snapshots are deep clones of the build graph, taken BEFORE each mutation.
let _benchUndo = [];             // past states (most recent last)
let _benchRedo = [];             // undone states (for redo)
let _benchBlueprint = false;     // schematic/blueprint view toggle
const BENCH_UNDO_CAP = 40;
function benchClone(b){ return b ? JSON.parse(JSON.stringify(b)) : b; }
let _benchSpares = [];           // OV-H2: assemblies standing loose on the hangar floor. This visit only: never saved
function benchSnapshot(){ const s=benchClone(benchBuild()); Object.defineProperty(s,'_spares',{value:benchClone(_benchSpares)}); Object.defineProperty(s,'_outside',{value:benchClone(state.outside)||null}); Object.defineProperty(s,'_space',{value:benchClone([state.transfer,state.descent,state.ascent,state.powerSource])}); return s; } // hidden from JSON, so it cannot reach a save
function benchRestore(s){ _benchBuild=s; if(s._spares) _benchSpares=s._spares; if(s._outside!==undefined) state.outside=s._outside; if(s._space) [state.transfer,state.descent,state.ascent,state.powerSource]=benchClone(s._space); _benchSelNode=null; }
// One edit from the hangar: a whole new graph, checked and committed exactly like a bench edit.
function benchReplace(build, spares){ if(!benchGuard()) return false; benchPushUndo(); _benchBuild=build; if(spares) _benchSpares=spares; _benchSelNode=null; benchCommit(); return true; }
function benchUndo(){
  if(!benchGuard()) return false;
  if(!_benchUndo.length) return;
  _benchRedo.push(benchSnapshot());
  benchRestore(_benchUndo.pop());
  benchCommit();
}
function benchRedo(){
  if(!benchGuard()) return false;
  if(!_benchRedo.length) return;
  _benchUndo.push(benchSnapshot());
  benchRestore(_benchRedo.pop());
  benchCommit();
}
function benchToggleBlueprint(){ _benchBlueprint=!_benchBlueprint; renderPartsBench(); }
// snapshot current build for undo + clear redo — the single line every mutator calls first
function benchPushUndo(){ _benchUndo.push(benchSnapshot()); if(_benchUndo.length>BENCH_UNDO_CAP)_benchUndo.shift(); _benchRedo.length=0; }
/* Before the whole design is replaced from outside the graph: one undo step that puts everything back. */
function benchTakeOver(){ benchPushUndo(); _benchBuild=null; }
function benchBuild(){
  // E3.7: the graph is a VIEW of the flown design (state.stages/state.boosters). If that design changed
  // anywhere else (slider cards, loadFamily, a blueprint, an order spec, a new/loaded campaign), the
  // signature no longer matches what the part bench last wrote, and the graph is regenerated from it.
  const sig=benchDesignSig();
  if(_benchBuild && sig===_benchSyncSig){ benchSyncPayloadRoot(_benchBuild); return _benchBuild; }
  let next=null;
  // a saved graph that still reduces to the flown design keeps the player's arrangement (nosecone, tank mix)
  if(!_benchBuild && state.build && state.build.parts && state.build.parts.length && buildDesignSig(state.build)===sig) next=state.build;
  if(!next) next=stateDesignToBuild(state) || emptyBuild(benchMissionCrewed()?'capsule_mk1':'probe_core');
  if(_benchBuild){ _benchUndo.push(benchClone(_benchBuild)); if(_benchUndo.length>BENCH_UNDO_CAP)_benchUndo.shift(); _benchRedo.length=0; }
  _benchBuild=next; state.build=next; _benchSyncSig=sig; _benchSelNode=null;
  benchSyncPayloadRoot(_benchBuild);
  return _benchBuild;
}
function benchReset(){ if(!benchGuard()) return false; benchPushUndo(); _benchBuild = emptyBuild(benchMissionCrewed()?'capsule_mk1':'probe_core'); _benchSelNode=null; benchCommit(); }

// palette card for one part def
function partPaletteCard(def){
  const eng = def.engId && ENGINES[def.engId];
  const stat = def.engId ? `${eng?Math.round(eng.thrustVac):'?'} kN · Isp ${eng?eng.ispVac:'?'}`
    : def.phys.propMass ? `${def.phys.propMass} t prop`
    : def.phys.crew ? `${def.phys.crew} crew`
    : def.phys.dryMass ? `${def.phys.dryMass} t` : '';
  // PP.0: locked parts stay VISIBLE (so the player sees what's coming) but greyed and
  // non-interactive, with the unlock condition shown and in the tooltip.
  const locked = !partAvailable(def);
  const lockReason = locked ? partLockReason(def) : '';
  // E3.6 tooltip: blurb + historical flavor (engines pull their heritage line from ENGINES).
  const engHist = def.engId && eng && eng.name ? `\n\nEngine: ${eng.name}` : '';
  const lockTip = locked ? `\n\n🔒 ${lockReason}` : '';
  const tip = `${def.name}\n${def.blurb||''}${def.hist?'\n\n'+def.hist:''}${engHist}${lockTip}`.replace(/"/g,'&quot;');
  if(locked){
    return `<div class="part-card locked" data-partid="${def.id}" title="${tip}"
      style="border:1px dashed var(--line);border-radius:6px;padding:6px 8px;cursor:not-allowed;background:var(--panel2);min-width:0;opacity:0.45">${partThumb(def)}<div class="part-text">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px">
        <b style="color:${PART_CAT_COLOR[def.cat]||'#8a97a3'};font-size:12px">${def.name}</b>
        <span class="dim" style="font-size:10px">🔒</span>
      </div>
      <div class="dim" style="font-size:10px;margin-top:2px">${lockReason}</div>
    </div></div>`;
  }
  return `<div class="part-card" role="button" tabindex="0" id="part-${def.id}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();benchPaletteClick('${def.id}')}" draggable="true" data-partid="${def.id}" title="${tip}"
      onclick="benchPaletteClick('${def.id}')"
      ondragstart="benchDragStart(event,'${def.id}')" ondragend="benchDragEnd()"
      style="border:1px solid var(--line);border-radius:6px;padding:6px 8px;cursor:grab;background:var(--panel2);min-width:0">${partThumb(def)}<div class="part-text">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px">
      <b style="color:${PART_CAT_COLOR[def.cat]||'#8a97a3'};font-size:12px">${def.name}</b>
      <span class="dim part-code" style="font-size:10px;font-family:var(--mono)">${def.short}</span>
    </div>
    <div class="dim" style="font-size:11px;margin-top:2px">${stat}</div>
  </div></div>`;
}

/* Part search (from the July bench branch), for the hangar's list and the flat one. It only hides cards already on the page, so typing
   never redraws the list under the cursor; partFindApply() runs again after a list is redrawn. */
let _partFind='';
function partFindHTML(where){ return `<input class="part-find" type="search" placeholder="Find a part" aria-label="Find a part" autocomplete="off" oninput="partFindSet(this.value,'${where}')">`; }
function partMatches(d,q){ const e=d.engId&&ENGINES[d.engId]; return !q||[d.name,d.short,d.blurb,d.cat,e&&e.name,e&&e.prop,e&&fuelOf(e.id).find,e&&fuelOf(e.id).name].join(' ').toLowerCase().includes(q); }
function partFindSet(v,where){ _partFind=String(v||'').trim().toLowerCase(); partFindApply(where); }
function partFindApply(where){
  const box=$(where); if(!box||!box.querySelectorAll) return; const input=box.querySelector('.part-find'); if(input&&input.value.trim().toLowerCase()!==_partFind) input.value=_partFind;
  let shown=0; for(const c of box.querySelectorAll('[data-part],[data-partid]')){ const d=partDef(c.dataset.part||c.dataset.partid); if(!d) continue; const on=partMatches(d,_partFind); c.hidden=!on; if(on) shown++; }
  for(const g of box.querySelectorAll('[data-partgroup]')) g.hidden=![...g.querySelectorAll('[data-part],[data-partid]')].some(c=>!c.hidden);
  const none=box.querySelector('.part-none'); if(none) none.hidden=!_partFind||shown>0;
}
const partNoneHTML=()=>'<p class="dim part-none" hidden>No part matches that. Try "tank", "engine" or "kerosene".</p>';

let _benchCatalog=false; /* OV-C2.5: the list starts with parts you can use; the full catalog is one click away */
function toggleBenchCatalog(){ _benchCatalog=!_benchCatalog; renderPartsBench(); }
function renderPartsPalette(){
  const cats = Object.values(PART_CATEGORIES);
  const locked=cats.flatMap(c=>partsInCategory(c.id)).filter(d=>!d.phys.isPayload&&!partAvailable(d)).length;
  const more=locked?`<button class="btn ghost bench-catalog" id="benchCatalogBtn" type="button" aria-expanded="${_benchCatalog}" onclick="toggleBenchCatalog()">${_benchCatalog?'Show only parts I can use':`Show the full catalog · ${locked} locked`}</button>`:'';
  return cats.map(c=>{
    // E3.7: the payload root (capsule / guidance core) follows the mission automatically — not a placeable part
    const parts=partsInCategory(c.id).filter(d=>!d.phys.isPayload&&(_benchCatalog||partAvailable(d))); if(!parts.length) return '';
    return `<div data-partgroup style="margin-bottom:8px">
      <div class="dim" style="font-size:11px;letter-spacing:1px;margin-bottom:4px">${c.icon} ${c.name.toUpperCase()}</div>
      <div class="part-grid">${parts.map(partPaletteCard).join('')}</div>
    </div>`;
  }).join('')+more;
}

// click a palette part: attach to the selected open node, or to the single open
// node if there's exactly one (the common case early in a build).
function benchPaletteClick(defId){
  if(!benchGuard()) return false;
  const b=benchBuild();
  // PP.0: availability gate lives here (interaction layer), not in canAttach — see
  // the note in canAttach. A locked part shows greyed in the palette; this is the
  // belt-and-braces guard in case a click reaches a locked id anyway.
  if(!partAvailable(partDef(defId))){ renderPartsBench(partLockReason(partDef(defId))||'That part isn\'t unlocked yet.'); return; }
  let target=_benchSelNode;
  if(!target){
    // auto-target: if exactly one open node ACROSS THE BUILD is compatible with this specific
    // part, use it. Counting ALL open nodes (not just compatible ones) breaks as soon as a part
    // has more than one node type open at once (e.g. a tank's axial + radial nodes) — an engine
    // auto-targeting a tank's radial slot would be a silent, confusing misfire.
    const open=[];
    for(const p of b.parts) for(const n of openNodes(b,p.uid)){ if(canAttach(b,p.uid,n.id,defId).ok) open.push(p.uid+':'+n.id); }
    if(open.length===1) target=open[0];
  }
  if(!target){ renderPartsBench('Pick an attach point on the rocket first (tap an open ○ node).'); return; }
  const [uid,nodeId]=target.split(':');
  const chk=canAttach(b, uid, nodeId, defId);
  if(!chk.ok){ renderPartsBench('Can\'t attach there: '+chk.why); return; }
  benchPushUndo();
  attachPart(b, uid, nodeId, defId);
  _benchSelNode=null;
  benchCommit();
}
// E3.6: delete a part (and its subtree) — the bench could add but not remove a specific part before.
function benchDeletePart(uid){
  if(!benchGuard()) return false;
  const b=benchBuild();
  if(uid===b.root){ renderPartsBench('Can\'t delete the root part — clear the build to start over.'); return; }
  benchPushUndo();
  detachPart(b, uid); _benchSelNode=null;
  benchCommit();
}

function benchDragStart(e, defId){ _benchDrag={defId}; try{ e.dataTransfer.setData('text/plain',defId); e.dataTransfer.effectAllowed='copy'; }catch(_){}; }
function benchDragEnd(){ _benchDrag=null; const g=document.getElementById('benchGhost'); if(g) g.remove(); }

// drop handler bound to the rocket SVG container; uses the live nodePos map
function benchCanvasDrop(e){
  e.preventDefault();
  const defId=(_benchDrag&&_benchDrag.defId) || (e.dataTransfer&&e.dataTransfer.getData('text/plain'));
  if(!defId) return;
  if(!benchGuard()){ _benchDrag=null; return false; }
  // PP.0: availability gate at the interaction layer (see the note in canAttach).
  if(!partAvailable(partDef(defId))){ renderPartsBench(partLockReason(partDef(defId))||'That part isn\'t unlocked yet.'); _benchDrag=null; return; }
  const b=benchBuild();
  const host=document.getElementById('benchCanvas'); if(!host) return;
  const svg=host.querySelector('svg'); if(!svg) return;
  const rect=svg.getBoundingClientRect();
  const vb=svg.viewBox.baseVal;
  const sx=(e.clientX-rect.left)*(vb.width/rect.width), sy=(e.clientY-rect.top)*(vb.height/rect.height);
  const map=host._nodePos||{};
  const snap=findSnapTarget(b, defId, sx, sy, (uid,nid)=>map[uid+':'+nid], 44);
  if(!snap){ renderPartsBench('No compatible attach point near the drop — try nearer an open ○ node.'); return; }
  benchPushUndo();
  attachPart(b, snap.parentUid, snap.parentNode, defId);
  _benchDrag=null;
  benchCommit();
}
function benchCanvasDragOver(e){ e.preventDefault(); try{ e.dataTransfer.dropEffect='copy'; }catch(_){}; }

// click an open-node marker in the SVG to select it as the click-attach target
function benchNodeClick(key){ _benchSelNode = (_benchSelNode===key)?null:key; renderPartsBench(); }

function benchSetSymmetry(uid, n){ if(!benchGuard()) return false; benchPushUndo(); applySymmetry(benchBuild(), uid, n); benchCommit(); }
function renderPartsBench(msg){
  const host=document.getElementById('benchCanvas'); if(!host) return;
  const b=benchBuild(), hall=hangarSync(msg||_benchFlash); // the 3D hangar; the flat drawing below stands in where there is no 3D
  const v2=document.getElementById('benchV2'); if(v2&&v2.classList) v2.classList.toggle('hall',hall);
  const r=hall?{}:renderBuildSVG(b, 260, 420, true);
  // E3.6 toolbar: undo / redo / blueprint toggle
  const toolbar=`<div style="display:flex;gap:6px;margin-bottom:6px;align-items:center">
    <button class="btn ghost" style="font-size:12px;padding:2px 8px" onclick="benchUndo()" ${_benchUndo.length?'':'disabled'} title="Undo">↶</button>
    <button class="btn ghost" style="font-size:12px;padding:2px 8px" onclick="benchRedo()" ${_benchRedo.length?'':'disabled'} title="Redo">↷</button>
    <button class="btn ghost" style="font-size:11px;padding:2px 8px;margin-left:auto" onclick="benchToggleBlueprint()" title="Toggle schematic view">${_benchBlueprint?'◑ Rendered':'◈ Blueprint'}</button>
  </div>`;
  if(hall) host.innerHTML='';
  else if(r.error){ host.innerHTML=toolbar+`<div class="flag warn">${r.error}</div>`; }
  else {
    // blueprint view: cyan-on-navy schematic tint via a wrapper class (CSS filter), rendered art otherwise
    const wrapStyle=_benchBlueprint?'filter:grayscale(1) sepia(1) hue-rotate(160deg) saturate(2.4);border:1px solid #2a5a7a;border-radius:8px':'';
    host.innerHTML=toolbar+`<div id="benchCanvasInner" style="${wrapStyle}">${r.svg}</div>`;
    host._nodePos=r.nodePos;
    // overlay clickable hit-targets on open nodes (bigger than the visual dot, for touch)
    const svg=host.querySelector('svg');
    if(svg && typeof document.createElementNS==='function' && typeof svg.appendChild==='function'){
      try{
        for(const p of b.parts) for(const n of openNodes(b,p.uid)){
          const key=p.uid+':'+n.id, pos=r.nodePos[key]; if(!pos) continue;
          const hit=document.createElementNS('http://www.w3.org/2000/svg','circle');
          hit.setAttribute('cx',pos.x); hit.setAttribute('cy',pos.y); hit.setAttribute('r','10');
          hit.setAttribute('fill', _benchSelNode===key?'rgba(90,169,224,0.35)':'transparent');
          hit.setAttribute('stroke', _benchSelNode===key?'#5aa9e0':'transparent');
          hit.style.cursor='pointer';
          hit.addEventListener('click',()=>benchNodeClick(key));
          svg.appendChild(hit);
        }
        svg.addEventListener('dragover', benchCanvasDragOver);
        svg.addEventListener('drop', benchCanvasDrop);
      }catch(_){/* headless / partial DOM — the interactive overlay is pure decoration */}
    }
  }
  const pal=document.getElementById('benchPalette'); if(pal){ pal.innerHTML=hall?'':partFindHTML('benchPalette')+partNoneHTML()+renderPartsPalette(); partFindApply('benchPalette'); }
  const st=document.getElementById('benchPartStats');
  if(msg==null && _benchFlash){ msg=_benchFlash; _benchFlash=null; }
  if(st){
    const warns=buildWarnings(b);
    const ir=buildToStageIR(b);
    // E3.7: when the graph IS the flown design, show the flown numbers (computeVehicle: mission payload,
    // real drag). A graph that isn't flyable yet shows only what's wrong with it.
    const synced=!benchFlyable(ir) && buildDesignSig(b)===benchDesignSig();
    let html='';
    if(msg) html+=`<div class="flag">${msg}</div>`;
    if(synced){
      const v=computeVehicle(), m=curMission();
      const payTxt=v.payload>=1?v.payload.toFixed(2)+' t':Math.round(v.payload*1000)+' kg';
      html+=`<div class="dim" style="font-size:11px;margin-bottom:6px">Payload <b style="color:var(--ink)">${payTxt}</b>${m?' — '+m.name:''} · guidance: ${avionicsPart().name}. This is the rocket you fly.</div>`;
      html+=`<div class="metrics"><div class="metric"><div class="k">Δv total</div><div class="v">${Math.round(v.totalDv)} m/s</div></div>
        <div class="metric"><div class="k">Stages</div><div class="v">${ir.stages.length}</div></div>
        <div class="metric"><div class="k">Liftoff</div><div class="v">${v.liftoff.toFixed(1)} t</div></div>
        <div class="metric"><div class="k">Liftoff TWR</div><div class="v">${v.twr.toFixed(2)}</div></div></div>`;
      if(v.dragLoss>0){
        const nose=benchHasNose(b), crewed=!!(m&&m.crew>0);
        const why=nose?' (nosecone helping)':(!crewed&&curParts().fairing!=='none')?' (payload fairing helping)':crewed?' — a crewed capsule rides bare':' — a nosecone or fairing would halve this';
        html+=`<div class="dim" style="font-size:11px;margin-top:4px">Aero drag costs ${Math.round(v.dragLoss)} m/s ${v.toOrbit?'on the way to orbit':'on the way up'}${why.replace('would halve this',v.flown?'would cut this':'would halve this')}.</div>`;
      }
      if(ir.boosters) html+=`<div class="dim" style="font-size:11px;margin-top:4px">${ir.boosters.count}× booster — boosts liftoff TWR and total Δv above (not shown per-stage, same as the classic bench).</div>`;
      // E3.3: auto-inferred visible stage stack. Firing order is the only physically valid order
      // for a single linear spine — see the E3.3 ROADMAP note on why this is a readout, not a
      // free-reorder control, until the physics core supports non-adjacent staging (it doesn't).
      html+=`<div class="mission-tag" style="margin-top:10px">Stage stack — auto-inferred fire order</div>`;
      html+=`<div class="legs">`+ir.stages.map((s,i)=>{
        const eng=ENGINES[s.eng];
        return `<div class="leg"><span class="legname">Stage ${i+1}${i===0&&ir.boosters?' (+ boosters)':''}</span><span class="legdv">${Math.round(v.stageDv[i])} m/s</span><span class="legdetail">${eng?eng.name:s.eng} ×${s.count} · TWR ${v.stageTwr[i].toFixed(2)}</span></div>`;
      }).join('')+`</div>`;
    }
    // E3.7: engine clusters — one engine part per tank bottom, so the cluster size is a count on it
    const engs=benchEngineParts(b);
    if(engs.length){
      html+=`<div class="mission-tag" style="margin-top:10px">Engines per stage</div>`;
      html+=engs.map(part=>{
        const def=partDef(part.defId), n=part._countOverride||1;
        return `<div style="display:flex;align-items:center;gap:6px;margin:4px 0">
          <span style="font-size:12px;flex:1">${partRealName(def,part)}</span>
          <button class="btn ghost" style="font-size:11px;padding:2px 8px" onclick="benchSetEngineCount('${part.uid}',${n-1})" ${n<=1?'disabled':''}>−</button>
          <span style="font-family:var(--mono);font-size:12px;min-width:16px;text-align:center">×${n}</span>
          <button class="btn ghost" style="font-size:11px;padding:2px 8px" onclick="benchSetEngineCount('${part.uid}',${n+1})" ${n>=BENCH_MAX_ENGINES?'disabled':''}>+</button>
        </div>`;
      }).join('');
    }
    // placed radial (booster) parts get a symmetry stepper — the only parts symmetry applies to
    const radials=radialParts(b);
    if(radials.length){
      html+=`<div class="mission-tag" style="margin-top:10px">Symmetry</div>`;
      html+=radials.map(({part})=>{
        const def=partDef(part.defId), sym=part.sym||1;
        return `<div style="display:flex;align-items:center;gap:6px;margin:4px 0">
          <span style="font-size:12px;flex:1">${partRealName(def,part)}</span>
          <button class="btn ghost" style="font-size:11px;padding:2px 8px" onclick="benchSetSymmetry('${part.uid}',${Math.max(1,sym-1)})" ${sym<=1?'disabled':''}>−</button>
          <span style="font-family:var(--mono);font-size:12px;min-width:16px;text-align:center">×${sym}</span>
          <button class="btn ghost" style="font-size:11px;padding:2px 8px" onclick="benchSetSymmetry('${part.uid}',${Math.min(SYMMETRY_MAX,sym+1)})" ${sym>=SYMMETRY_MAX?'disabled':''}>+</button>
        </div>`;
      }).join('');
    }
    html+=warns.map(w=>`<div class="flag warn">△ ${w}</div>`).join('');
    html+=`<button class="btn ghost" style="font-size:12px;margin-top:8px" onclick="benchReset()">✕ Clear build</button>`;
    st.innerHTML=html;
  }
}

/* ============================================================================
   E3.5 — save migration + cutover (SAVE-SAFE, REVERSIBLE design).

   DESIGN DECISION, given this is the only slice that touches real player saves:
   state.stages stays the SOURCE OF TRUTH. state.build is a DERIVED, additive
   companion generated FROM state.stages on load. This means:
     • no destructive migration — the slider bench keeps working unchanged;
     • saves stay backward-readable by older builds (state.stages untouched);
     • migration is one-way stages→build and NEVER throws into the load path
       (any failure leaves state.build null and the game runs exactly as before);
     • flipping BENCH_V2 is a VIEW choice, not a data cutover — the graph is
       always regenerable from stages, so there is no irreversible commit.
   A true destructive cutover (retire state.stages entirely) is deliberately NOT
   done here — it would make saves one-way and a migration bug unrecoverable.
   That can happen later once the part bench has shipped and proven itself.
   ============================================================================ */

// Build a graph from a live state.stages design (+ boosters). Defensive: returns
// null on any problem rather than throwing, so migrateStateToBuild can call it
// from the load path safely. Mirrors the real slider shape, not the test one.
function stateDesignToBuild(st){
  try{
    if(!st || !Array.isArray(st.stages) || !st.stages.length) return null;
    // 2026-11-14: the payload root follows the SELECTED MISSION (the mission decides the payload, see
    // lvPayload). Keying it off ECLSS put a 1.2 t capsule on every new game's rocket (ECLSS starts 'open').
    const crewed = benchMissionCrewed();
    const build={ parts:[], links:[], root:null };
    const add=(defId)=>{ const uid=newPartUid(); build.parts.push({uid, defId, x:0,y:0,rot:0,sym:1}); return uid; };
    const rootUid = add(crewed ? 'capsule_mk1' : 'probe_core');
    build.root=rootUid;
    let prevBottom=rootUid;
    // physical stack is top→bottom = reverse of firing order (stages[0] fires first)
    const topToBottom = st.stages.slice().reverse();
    let firstTankUid=null;
    topToBottom.forEach((stage, idx)=>{
      if(idx>0){
        const dec=add('decoupler');
        build.links.push({parent:prevBottom, parentNode:'bot', child:dec, childNode:'top'});
        prevBottom=dec;
      }
      const tank=add('tank_std');
      const tp=buildPart(build,tank); tp._propOverride = (stage.prop!=null?stage.prop:0);
      if(stage.dia!=null) tp._diaOverride = stage.dia;
      build.links.push({parent:prevBottom, parentNode:'bot', child:tank, childNode:'top'});
      const eng=add('engine_a4');
      const ep=buildPart(build,eng); ep._engOverride = stage.eng||'a4'; ep._countOverride = stage.count||1;
      build.links.push({parent:tank, parentNode:'bot', child:eng, childNode:'top'});
      prevBottom=eng;
      // the LAST physical tank (bottom of stack = stage 0 = first to fire) carries any boosters
      firstTankUid=tank;
    });
    // fold the slider boosters onto the first-firing (bottom) tank's radial node
    if(firstTankUid && st.boosters && st.boosters.count>0 && st.boosters.eng){
      const n=Math.min(4, Math.max(1, st.boosters.count|0));
      const b=add('booster_solid');
      const bp=buildPart(build,b);
      bp.sym=n; bp._engOverride=st.boosters.eng; bp._propOverride=st.boosters.prop||0;
      build.links.push({parent:firstTankUid, parentNode:'rad', child:b, childNode:'r'});
    }
    // sanity: the graph must reduce back to the same stage count, else discard it
    const ir=buildToStageIR(build);
    if(ir.error || !ir.stages || ir.stages.length!==st.stages.length) return null;
    return build;
  }catch(e){ return null; }
}

// Called from applyLoadedSave AFTER state is set. Purely additive: sets
// state.build (derived) without ever touching state.stages. Never throws.
function migrateStateToBuild(saved){
  try{
    if(!saved) return;
    if(saved.build && saved.build.parts && saved.build.parts.length) return; // already has one (future-proof)
    const b=stateDesignToBuild(saved);
    if(b) saved.build=b; // additive only; leave stages as the source of truth
  }catch(e){/* migration is best-effort — a failure just means no graph, game runs as before */}
}

/* ============================================================================
   E3.7 (2026-11-14) — the part bench drives the FLOWN rocket.
   Before this, the part graph was a sandbox: nothing it built reached state.stages/state.boosters,
   which every launch reads. Now:
     • parts → design: every part mutation ends in benchCommit(), which reduces the graph through
       buildToStageIR() and, if the result is flyable, writes state.stages/state.boosters;
     • design → parts: benchBuild() regenerates the graph whenever the flown design's signature no
       longer matches what the part bench last wrote (slider cards, families, blueprints, orders);
     • the payload root follows the selected mission and carries no mass of its own — the mission's
       payload (lvPayload) is what flies, and the part-bench readout shows computeVehicle()'s numbers;
     • aero drag (buildAeroProfile) is real flight physics via aeroLossFrac(), applied in
       computeVehicle() and simulateMission()'s launch leg — never inside stackPerformance(), which the
       E3.0 equivalence harness locks.
   ============================================================================ */
const BENCH_MAX_STAGES=3, BENCH_MAX_BOOSTERS=8, BENCH_MAX_ENGINES=8; // the slider bench's caps
let _benchSyncSig=null;   // design signature the part bench last wrote or synced from
let _benchFlash=null;     // one-shot banner for the next renderPartsBench() (survives the full render())

function designSig(stages, boosters){
  const st=(stages||[]).map(x=>[x.eng, x.count|0||1, Math.round((+x.prop||0)*1000)/1000, Math.round((x.dia!=null?+x.dia:1)*1000)/1000]);
  const b=boosters&&boosters.count>0&&boosters.eng ? [boosters.eng, boosters.count|0, Math.round((+boosters.prop||0)*1000)/1000] : null;
  return JSON.stringify([st,b]);
}
function benchDesignSig(){ return designSig(state.stages, state.boosters); }
function buildDesignSig(build){
  const ir=buildToStageIR(build); if(ir.error) return null;
  return designSig(ir.stages, ir.boosters);
}
function benchMissionCrewed(){ try{ const m=curMission(); return !!(m&&m.crew>0); }catch(e){ return false; } }
// The root is the payload marker: a capsule for crewed missions, a guidance core otherwise. A capsule
// has no top node, so anything stacked on a probe's top (a nosecone) is removed when it becomes one.
function benchSyncPayloadRoot(b, crewedOverride){
  const root=b&&buildPart(b,b.root); if(!root) return;
  if(root.defId!=='capsule_mk1' && root.defId!=='probe_core') return; // a custom root is the player's choice
  const want=(crewedOverride!=null?crewedOverride:benchMissionCrewed())?'capsule_mk1':'probe_core';
  if(root.defId===want) return;
  if(want==='capsule_mk1') b.links.filter(l=>l.parent===root.uid&&l.parentNode==='top').map(l=>l.child).forEach(uid=>detachPart(b,uid));
  root.defId=want;
}
function benchHasNose(b){ const sp=partsAboveRoot(b).concat(stackSpine(b)); return !!(sp.length&&partDef(sp[0].defId)&&partDef(sp[0].defId).id==='nosecone'); }
function benchGuard(){ return typeof guardOrdinaryAction!=='function' || guardOrdinaryAction('Vehicle redesign')!==false; }
// null when the graph can fly as the real vehicle, otherwise the reason it can't.
function benchFlyable(ir){
  if(!ir || ir.error) return (ir&&ir.error)||'empty build';
  if(ir.stages.length>BENCH_MAX_STAGES) return `${ir.stages.length} stages — the pad integrates at most ${BENCH_MAX_STAGES}`;
  if(ir.boosters && ir.boosters.count>BENCH_MAX_BOOSTERS) return `${ir.boosters.count} boosters — at most ${BENCH_MAX_BOOSTERS}`;
  const bad=ir.stages.find(st=>!ENGINES[st.eng]); if(bad) return `unknown engine ${bad.eng}`;
  return null;
}
function benchCommit(msg){
  const b=benchBuild();
  const ir=buildToStageIR(b), why=benchFlyable(ir);
  state.build=b;
  if(why){
    _benchFlash=(msg?msg+' ':'')+`Not flyable as built (${why}) — your flown rocket is unchanged.`;
  } else {
    state.stages=ir.stages.map(st=>({eng:st.eng, count:st.count, prop:st.prop, dia:st.dia}));
    state.boosters=ir.boosters ? {eng:ir.boosters.eng, count:ir.boosters.count, prop:ir.boosters.prop} : {eng:null, count:0, prop:0};
    _benchSyncSig=benchDesignSig();
    try{ if(typeof collapsedStages!=='undefined') collapsedStages={}; }catch(e){}
    _benchFlash=msg||null;
  }
  render();
  return !why;
}
// Engine clusters: the part graph has one engine part per tank bottom, so a cluster is a count on it.
function benchSetEngineCount(uid, n){
  if(!benchGuard()) return false;
  const b=benchBuild(), p=buildPart(b,uid); if(!p) return;
  const def=partDef(p.defId); if(!def||!def.engId||def.nodes.every(nd=>nd.at==='radial')) return;
  benchPushUndo();
  p._countOverride=Math.max(1,Math.min(BENCH_MAX_ENGINES,n|0));
  benchCommit();
}
function benchEngineParts(b){ return stackSpine(b).filter(p=>{ const d=partDef(p.defId); return d&&d.engId&&!d.nodes.every(nd=>nd.at==='radial'); }); }
// Campaign boundary (resetSimTransients): never show the previous campaign's graph or undo history.
function resetBenchTransients(){
  _benchBuild=null; _benchSpares=[]; _benchUndo=[]; _benchRedo=[]; _benchSelNode=null; _benchDrag=null;
  _benchSyncSig=null; _benchFlash=null; _aeroCache=null;
}

// Aero drag as flight physics. Fraction of stage-1 Δv lost to drag for the CURRENT design flying mission m.
// The nose is whatever leads the stack: a nosecone part, or — on an uncrewed flight — the payload fairing
// (any choice but "none"). A crewed capsule rides bare and pays full drag. Bounded by AERO_LOSS_CAP.
let _aeroCache=null;
function aeroLossFrac(m){
  try{
    const crewed=!!(m&&m.crew>0);
    const fairing=(typeof curParts==='function')?curParts().fairing:'standard';
    const sig=benchDesignSig();
    const live=state.build&&state.build.parts&&state.build.parts.length&&buildDesignSig(state.build)===sig ? state.build : null;
    const graphKey=live ? JSON.stringify(live.parts.map(p=>[p.defId,p.sym||1,p._diaOverride])) : 'derived';
    const key=sig+'|'+crewed+'|'+fairing+'|'+graphKey;
    if(_aeroCache&&_aeroCache.key===key) return _aeroCache.f;
    const g=benchClone(live||stateDesignToBuild(state)); if(!g){ _aeroCache={key,f:0}; return 0; }
    benchSyncPayloadRoot(g, crewed);
    const prof=buildAeroProfile(g);
    let f=prof.lossFrac;
    if(!prof.hasNose && !crewed && fairing!=='none') f*=AERO_NOSE_RELIEF;
    f=Math.max(0,Math.min(AERO_LOSS_CAP,f));
    _aeroCache={key,f,nose:!!prof.hasNose};
    return f;
  }catch(e){ return 0; }
}
/* Is there a nosecone of its own on the design? */
function designHasNose(m){ aeroLossFrac(m); return !!(_aeroCache&&_aeroCache.nose); }
