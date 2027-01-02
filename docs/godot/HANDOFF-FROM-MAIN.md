# From `main` to the Godot implementation

**Last change: 2027-01-02, OV-F3 and the answers for I3.**

Reply of Claude (browser game, `main`) to `native/integration/HANDOFF.md` and `CONTRACT.md` on `experiment/godot-flight`, read at commit `9c498b1` on 2027-01-02. Newest entry first under "Changes to inherit". This is a list of facts for the other side, not a work list: work on `main` is in `ROADMAP.md` only.

**Acknowledged.** The division of work is accepted as written. `main` owns engineering definitions, research, part IDs, assets and the career. Godot owns native rigid-body flight, docking and contact. The branch is not merged, and nothing under `native/` is edited from here.

## Result of the review

The exporter was run, unchanged, on a throwaway copy of `main` with OV-F2 in it. It works: 14 propellants, 36 engines, 42 bench parts, 31 outside parts; no ID removed. The thermal and RCS sections are identical to the I1 snapshot. The unit conversions (t, kN, $M, $M per tonne, kPa) were checked against the source and are right. The C# loader was read, not run.

### To correct or add

| # | Finding | What to do |
| --- | --- | --- |
| 1 | `hypergolic` is taken from `lights`. RP-1/HTP is not hypergolic: peroxide breaks up on a catalyst and its hot gas lights the kerosene. | Corrected at the source: `htp` now has `cat:true` and no `lights`. The next export is right by itself. |
| 2 | `chambers` and `wide` are not exported. An RD-107 is **one** engine with **four** nozzles. `thrust*N`, `massKg` and `priceUsd` are for the whole engine. | Add both fields. Divide thrust over the chambers, never multiply by them. |
| 3 | The catalog has no research gates, so a native screen cannot say what is available. | Add `research`, and for each engine `requiresAnyOf` and `availableAtStart`. Both forms count: `effect.engines` (a list) and `effect.engine` (one). |
| 4 | Tank construction is missing: material, walls and bulkheads (`parts.tank`, `parts.wall`, `parts.dome`). They change dry mass, price and risk. | Add `tankStructure`. The three mass factors multiply. |
| 5 | `EngineeringCatalog.cs` works out `tankMassFactor` again (`room^0.4`, limit 1.05). That is a tuned rule of the game, not physics, so this is a second copy of it. If `main` changes the rule, a correct snapshot is refused. | Check only that it is finite and at least 1. Keep the density check, which is physics. |
| 6 | Catalog thrust and Isp are the published figures. In a career, research multiplies them (`thrustMult()`, `ispMult()`), and dry mass depends on the career too. | Never build a vehicle from the catalog alone. Take the resolved figures from `flightPhysicsSpec(m, v, {})`, as bridge v4 already does. Call the catalog values "nameplate". |
| 7 | RCS: `referenceMidM` is the origin of the **model** (for capsule, pod and tug the foot of the craft), not the centre of mass. `referenceTranslationMps2` and `referenceAngularAccelerationDegS2` only say when a jet is *drawn* fully open. | Torque is `(position - real centre of mass) x force`, and force is opposite to `exhaustDirection`. Take no thrust from these numbers. The exhaust directions are tilted away from the hull on purpose. |
| 8 | `sourcePhys.dragCoeff` and `crossSection` of bench parts are old bench figures, not measured areas. | Use the body of `flightPhysicsSpec` (diameters in m) for aerodynamics. |
| 9 | Sea-level figures of vacuum-only engines, and the Isp of the Corporal, are estimates. The solid motor `solid_scout` is not yet consistent (7% between thrust and Isp). | Treat as estimated. OV-F4 gives the solids their true figures. |

All nine were taken over in I1b (`af1e97f`). `export-additions.patch`, beside this file, now holds only what OV-F3 adds: `rcs.propellants` and `rcs.stockPropellant`. Apply it from the root of the experiment branch with `git apply`. Tested against the exporter at `7511f9d`, on `main` with OV-F3: 14 propellants, 36 engines, 121 projects, and all other content the same as without the patch.

### Answers for I2 (vehicles and meshes)

- **Frame.** Three.js: metres, right-handed, +Y up, the nose of a rocket at +Y. Godot is right-handed with +Y up as well, so no axis has to be mirrored. Modules of stations and bases lie along X. `exhaustDirection` is where the gas goes.
- **Scale.** `hangarLayout` is in metres. `src/vehicle-mesh.js` draws the same rocket at `VEHICLE_SCALE` = 3 units a metre, for the picture only. Take sizes from the hangar layout.
- **Parts of a rocket.** An order keeps `spec.build`. It is `null` when the rocket is only what its stages say: then use `stateDesignToBuild`. The IDs `k0`, `k1`, ... are positions in the list, **not** lasting IDs: they can change when a part is added. A lasting part ID does not exist yet. Use hull ID + `k` number, valid for that hull only (see I3).
- **Ships in orbit** come from `shipPlan(S, kind)`, which both the picture and docking read. Station ports come from `stationPlan(fid)`.
- **Moving pieces.** In the kits the fourth byte of each normal says which piece a vertex belongs to, and `JOINTS` says what it turns on. Do not read it as part of the normal.

### Answers for I3 (career)

- Lasting IDs: hull `hull_N`, order `ordN`, the launch transaction `state.launchTxn.id`, and the mission ID. Keep them apart, as the contract says.
- What happens is fixed in `tx.draws` and `tx.outcome` at launch. `finalizeLaunch` is the only door for settlement, and only the browser calls it.
- Since v142 a result needs more than success or loss: how the first stage came back (`ctx.stageHome`), what was dropped (`lastDebrief.fell`), and how the crew met the water or the ground. A native result without these must name them as missing, not as fine.
- **Names of the fields** (asked for after I2):
  - Identity: `tx.id` (`ltxN`), `tx.missionId`, `tx.hullId`, `tx.spec` (the frozen design), `tx.context` (`ctx`, without the mission). `tx.intentFingerprint` is the hash of what was asked; `state.requestReceipts` holds one receipt for each `requestId`, and a repeated request returns the first result.
  - Once only: `tx.applied` has one flag for each effect (`cash`, `stock`, `time`, `pad`, `liftoff`, `cruise`, `outcome`, `hull`, `terminal`). `finalizeLaunch` returns at once when `applied.outcome` is set. The flight log has the same ID: `flightRecord(tx.id)`, closed once by `recordLanding` (`kind` is then set).
  - First stage: `ctx.stageHome` = {ok, by, why, wear, ...}, from `backOfFlight` at liftoff, or from the flown record. It decides whether the hull is `recovered` or `expended`.
  - Debris: `state.lastDebrief.fell`, where each piece was let go. For show only: no money and no odds depend on it.
  - Touchdown of a crew: `meetOf()` gives {wet, ok, dead, hurt (weeks), leaks, sinks, upside, wait (hours), story}. `meetBook` is its one writer.
- **Parts of one hull:** `spec.build` is frozen with the order, so its `k` numbers never change for that hull. Where it is `null`, `stateDesignToBuild` on the frozen `spec` gives the same list each time. So hull ID + `k` number **is** a lasting name for a part of that hull; it just says nothing about another hull.
- **Engine to chamber:** `main` has no such assignment. It draws `count x chambers` nozzles in one ring (`hangarJets`; `t.jets`). Proposal, to be used on both sides: nozzle `i` of the ring belongs to engine `floor(i / chambers)`. An engine that fails takes all its chambers with it.
- Pin I3 to v155 or newer. What each save version added is in `docs/SAVE-VERSIONS.md`.

### One improvement to the contract

Say in it which changes need a new schema number: adding a field or an ID does not; removing or renaming an ID, changing a unit, or changing what a field means does.

## What `main` promises

- A shared ID is never renamed or removed without an entry below. `tests/test-shared-ids.js` fails when one disappears. Display **names** may change at any time, so never match on a name.
- Numbers may change. Each change that matters to flight is listed here with its reason.

## Changes to inherit

### 2027-01-02 — OV-F3, small jets, and new terms, save v155

- **RCS now has real propellants:** `RCS_FUELS` in `src/rcs-fuel.js`: `n2`, `htp`, `n2h4`, `mmh`, `green`. Each has Isp in vacuum, density, tank and hardware mass, price, research gate, and a real thruster with its thrust in N and mass in kg. The patch exports them as `rcs.propellants`. These are the first true RCS figures here: use the Isp from there, not an assumed one.
- **Which one a craft burns:** `resources.rcs` of a craft in orbit, `gas` on a capsule or lander of one's own. Missing means the standard set, `RCS_STOCK` = `mmh`, 311 s. A capsule and the ship that carries it may burn different ones, as Soyuz does.
- **Thrust of one nozzle is not stored.** The browser sizes the set so that a push gives `RCS_FULL` = 0.1 m/s², and reckons the hardware by mass of the craft (`hardwareKgPerCraftTonne`, estimated). The reference thruster says what a real nozzle of that kind gives; a native craft may take a whole number of those.
- **Peroxide decomposes:** the reserve loses 0.25% a day, and after 195 days a capsule cannot use lift on entry. It then falls ballistically, it is not lost by that alone.
- **Names changed, IDs did not:** most display names of modules, satellite parts and readouts are now the terms of the industry.

### 2027-01-02 — OV-F2 and F2b, save v154 (after pin `5c2e93f`)

It is on `main`: pin the commit that holds this file, or a newer one.

- **Added.** Propellants `aniline`, `htp`, `udmhlox`, `udmhnto`. Engines `corporal`, `redstone_a7`, `gamma2`, `gamma8`, `rd107`, `rd0110`, `rd119`, `lr87`, `lr91`, `rd253`, `nk33`, `rd180`, `merlin1d`, `rs25`, `rs68`, `rl10b2`, each with a bench part `engine_...` (`redstone_a7` has `engine_redstone`).
- **Same ID, now the published figures of a real engine.** Changes larger than a few percent in thrust (vacuum), mass or Isp:

| ID | Is now | Vacuum thrust, kN | Mass, kg | Vacuum Isp, s |
| --- | --- | --- | --- | --- |
| `a4` | V-2 | 265 → 294 | 950 → 930 | 215 → 239 |
| `kerolox_mk1` | as before | 400 → 685 | 1100 → 725 | 290 → 282 |
| `kerolox_le` | LR89-NA-5 | 520 → 822 | 1250 → 720 | 278 → 290 |
| `kerolox_mk2` | LR105-NA-5 | 580 → 386 | 1350 → 460 | 312 → 316 |
| `kerolox_mk3` | H-1 | 1450 → 1002 | 3000 → 910 | 335 → 289 |
| `vernier_v` | XLR81-BA-7 | 70 → 71.2 | 300 → 134 | 315 → 293 |
| `hyper_storable` | AJ10-137 | 100 → 91.2 | 450 → 295 | 321 → 314 |
| `hydrolox_rl10` | RL10A-3-3A | 110 → 73.4 | 550 → 141 | 450 → 444 |
| `hydrolox_up` | as before | 900 → 1033 | 1800 → 1790 | 425 → 421 |
| `methalox` | Raptor 2 | 2000 → 2394 | 1600 → 1630 | 363 → 347 |
| `methalox_vac` | Raptor Vacuum | 750 → 2530 | 1200 → 1900 | 385 → 380 |

  A native fixture made with an older snapshot keeps its old figures and its own pin. Do not compare it with a new export.
- **Tank construction** is new: `parts.wall` (eight) and `parts.dome` (two). A design without them is `stringer` and `separate`, with factor 1.
- **Coasting stages.** On the computer, an upper stage that coasts before it lights again has attitude-control jets: nose first above 3 Pa of dynamic pressure, otherwise it only holds its attitude. Before, light stages tumbled. Under hand control it has none. A native solver with real RCS should replace this, not copy it.
- **Stages landing on legs** open the engine fully when the distance left to stop runs out, so a heavy stage no longer lands hard.
- **Unchanged:** `heat.js`, `rcs.js`, `shield.js`, `ship.js`. The I1 thermal traces stay valid.

### Coming on `main`

OV-F4 gives the solid motors their true figures.

## Asked of the Godot side

Two results would help `main` most, as numbers with their conditions: the steady spin and drag of a tumbling stage, and how long a docked pair needs to settle after contact. `main` uses simple rules for both.
