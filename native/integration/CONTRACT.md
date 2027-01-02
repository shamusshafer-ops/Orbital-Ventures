# Shared engineering snapshot contract v1 (I1b)

Generated (never hand-edit): `native/godot/integration/{manifest,engineering,thermal-reference}.ovdata`.
All three are UTF-8 JSON. To regenerate into an empty external destination:
```bash
node native/integration/export-engineering.cjs /path/to/clean-main /path/to/empty-output FULL_MAIN_COMMIT
```
Use a separate read-only worktree, review changes and update the generated triple
together. Exporter refuses dirty source, wrong pin or nonempty output. Main's exact
module order and functions are evaluated with its Node test harness and actual
mesh kits; no personal career is read. File hashes pin source and model provenance;
hashes detect mismatches, not cryptographic authentication of a hostile author.
The I1b exporter targets the v154 additions. To reproduce original I1 use the
I1 commit `9c498b1` and main `5c2e93f`, never regenerate older fixtures with new data.

## Versioning, ownership and pins

- Adding a field or ID with existing semantics is compatible and does not require
  a new schema number. Removing/renaming an ID, changing a field's unit or
  meaning, or other breaking semantics requires a new schema and explicit
  migration plan. Display names are not identifiers and can change; use keys.
  An additive block can have its own completeness checks. A new loader accepts
  the original I1 snapshot without pretending absent fields are known; this
  does not promise that older applications understand newer optional features.
- Main can change values while retaining IDs. A fixture carries its original
  commit+save version+digest; do not substitute or compare as the same fixture
  across revisions where its inputs changed. I1b retains all 87 prior core IDs
  unchanged by name plus newly exported definitions/gates.
- Source of truth: main defines engineering, research, asset geometry and
  career. Native owns the numerical flight/contact model. Canonical fields
  carry their source units and source commit. Derived or estimated values
  are labelled; no silent substitute or independent tunable game rules.

## Snapshot envelopes

- **Manifest** protocol `ov-integration-manifest-v1`: commit, save version,
  exact SHA-256 of both generated files, counts (including new I1b categories).
- **Catalog** protocol `ov-engineering-catalog-v1`, schema 1: stable IDs for
  fuels, engines, bench/exterior parts, thermal materials/pieces, shields,
  canopies; I1b adds research gates, tank construction, catalytic ignition
  flags and two resolved synthetic examples. Cross-links use main's same
  identifiers. Canonical physical field names carry units; `definition` /
  `sourcePhys` preserve original game units and are not automatically SI.
  Engine t→kg, kN→N, degrees→rad, millions USD→USD; fuel price in millions
  per tonne→USD/kg; external mass t→kg and tolerance kPa→Pa. Thermal source
  values retain explicitly specified source units. Save version describes
  browser data; it does not imply native career import capability.
- **Propellants**: directly exported density/mixture, volume and source-defined
  tankMassFactor. Native validates physics density and volume; tuned tank
  factor must be finite and ≥1, not recalculated by a duplicate game formula.
  RP-1/HTP has catalyticIgnition true, hypergolic false in v154.
- **Engines**: mass, cost, thrust and Isp are nameplate ratings for ONE complete
  engine, regardless of its chamber count. `chambers` counts nozzles;
  `vacuumNozzle` is the source wide-nozzle flag. Never multiply whole-engine
  thrust by chambers. Equal-share chamber thrust is an illustrative allocation,
  not measured per-nozzle engineering (actual force distribution is I2/I4).
  Vacuum-only SL figures and Corporal Isp are estimates; solid_scout has a
  reported 7% inconsistency pending OV-F4. Retain source truth/spec flags.
- **Research**: keyed project definitions, prerequisite IDs, era, track and raw
  effect. `requiresAnyOf` is an OR list of projects granting the engine,
  derived from BOTH effect.engines and effect.engine; `availableAtStart`
  is main's base flag. This is gate metadata, not a native career authority.
  Native checks prerequisites (including cycle detection), exact inverse
  engine links, and grant/start coverage. Use actual state.unlocked and the
  frozen browser vehicle for dispatch, not a simulated native research tree.
- **Tank construction**: separate material, wall and dome IDs, source-provided
  structural mass, build cost and nominal hazard factors; research IDs and
  compatible material IDs. Three structural/cost factors multiply, checked
  against actual main tankBuild examples. Do not recalculate curSigma,
  qualification hazard, career risk or price; rely on main's resolved figures.
- **Resolved references** (I1b, two synthetic disposable cases, not jobs):
  source main flightPhysicsSpec(m,v,{}) and tankBuild outputs for RD-107
  two-engine first stage plus RD-0110 second stage, reference research IDs,
  material/wall/dome choices, multiplier values, SI wet/dry/propellant masses,
  diameter, whole-stage resolved thrust and Isp. The captured research
  multipliers are not locally recalculated. The native validator checks
  total whole-engine nameplate × engine count × captured thrust multiplier,
  Isp × captured Isp multiplier, resolved mass closure, gate and compatibility.
  Use real flightPhysicsSpec for I2/I3, never reconstruct actual vehicles from
  nameplate ratings. Bench sourcePhys dragCoeff/crossSection are old gameplay
  values, not measured aerodynamic area; use flightPhysicsSpec.body and actual
  diameters/station geometry. These examples are not a proposed universal
  vehicle package nor an independent trajectory simulation.
- **RCS layouts**: resolved nozzle positions and unit exhaust vectors in
  main's source model frame. `referenceMidM` is MODEL origin (often foot of
  body), explicitly not true center of mass. Force = -exhaustDirection ×
  supplied physical thrust, torque = (position − actual COM) × force. Visual
  reference accelerations and mouth radius do not provide force/impulse ratings.
  The 1 N wrench check is synthetic, not a measurement; await OV-F3 true
  RCS forces and fuel/Isp. Earlier native training RCS remains pinned.
- **Thermal reference** protocol `ov-thermal-reference-v1`: commit, catalog
  digest, ordered input time s, step s, altitude m, flux W/m², pressure Pa;
  owner-initialized pieces, original integrator air samples, state, loss events
  and ending state. HeatReference.cs compares all sampled surviving temperatures
  to 1e-7 °C absolute and loss order, reason, time, rounded temperature, altitude,
  mass, area, end and energy state. No claim of live reentry trajectory,
  shield ablation, chute or career damage parity (I4). The actual I1 inputs
  and outputs, plus RCS/thermal catalog sections, regenerated identically at
  v154, but each snapshot has its own envelope digest and source pin.

Native checks protocol/digests/links/counts/units/physical ranges, including the
new optional extension block. Rejection is visible; no stock-data fallback.
The old v153 snapshot remains valid. G7h live flight and V4 bridge are unchanged.

## I2 envelope requirements (proposal, not implemented)

Use source commit + catalog digest + vehicle/hull IDs and revision-scoped part
instances. Three.js and Godot are right-handed, metres, +Y up; rocket nose +Y,
station modules along X. `hangarLayout` uses metres; `VEHICLE_SCALE=3`
is visualization only and must not affect flight geometry. Capture
`spec.build` or `stateDesignToBuild`, actual resolved `flightPhysicsSpec`,
mass ledger, materials, transforms, connection graph, nozzles and collision
simplifications. `kN` list positions are not lasting IDs (N is an index);
until main adds durable IDs use hull ID + revision + k index scoped to that
vehicle. Ship plans use shipPlan, station ports stationPlan. Kit packed normal
fourth byte encodes piece ID; JOINTS describes pivot, not a normal component.
Part areas, masses, inertia and thermal IDs retain provenance. Live force
coordinates and dry mass come from real resolved vehicles; geometrical
simplification clearly distinguished from source meshes.

## I3 and future envelope requirements (proposal)

I3 pin v154 or newer at the time of work, keep V4 at v142. Job identity
distinct from hull hull_N, order ordN, launch transaction state.launchTxn.id
and mission ID; pin source/catalog/vehicle and immutable input, frozen
tx.draws/outcome, weather and failures. Results bind job ID and input hash,
solver revision, terminal/initial state frame and epoch, measured resources,
failure/event log, recovery of stage (ctx.stageHome), dropped parts
(lastDebrief.fell) and crew touchdown. Unsupported data explicitly missing,
never report recovered/safe; browser finalizeLaunch is sole settlement.
Unknown/replay/tampered/unsupported versions reject without mutation.

I4 traces include flux, Mach/Q, attitude, material state, losses and
conservation. Native tumbling-stage drag/spin requested by main; return
measured conditions/uncertainties, do not invent steady spin. I5 state
persistence: frame, epoch, position, velocity, orientation, angular velocity,
propellant and docking graph. Main also requested post-contact settling;
G7h ideal rigid latch is not validated flexible-contact settling. Deliver
a separate qualified benchmark rather than equating them. No native save
writer before owner gate.

## I2 — resolved spacecraft asset snapshot (schema 2)

The native-only I2 manifest and six gzip JSON `.ovvehicle` bundles
(`native/godot/integration/i2/`) are read-only inspection snapshots, not
career launch jobs and not schema-1 G4a vehicles. The loader binds source
commit, save version, asset hashes and each compressed and expanded digest
to the I1b catalog; unknown/changed data must be regenerated, not silently
substituted. The exact owner revision is required. The native importer uses
the current owner draw functions, not a new model or hard-coded part meshes.

- Rocket groups: `vehicleBuild`, `vehicleLayout`, `cape3dVehicleMesh`;
  scale 3 removed exactly once. Each part has a scoped `hull id + source
  revision + local part id`, stage ownership, physical-space anchor, mesh
  material surface indices, and source matrix (column-major). A matrix
  describes the draw, not a second transform to apply to baked vertices.
  External geometry already contains the owner rotation and scale; use
  `attachmentMatrix` and source `extern` for its attachment pivot and mass
  centre. Preserve the separate browser graph definition and engine design id
  (e.g. generic engine graph node vs RD-107 actual whole engine).
- Ship groups: `shipMesh` partitions each canonical `shipPlan` row; owner
  row ordinals are snapshot-local, not globally durable. Whole-ship and row
  hierarchies agree. Station `stationMesh` uses module index and
  `stationPlan` transform: `x=2*(node.x-front.x)`,
  `y=2*(front.z-node.z)`, `z=2*(node.y-front.y)`. The module's generator
  is along X; these equations capture the owner orbital pose. Docking
  datum +Y is stored in mesh coordinates. Raw `shipDock` boxes are retained
  in owner docking coordinates, not applied as Godot collision shapes.
- Positions (m) and normal vectors are in a right-handed +Y-up frame.
  Surface vertices are world-baked relative to their part anchor; Godot
  triangle winding is reversed from Three.js (taking account of reflected
  transforms) and normals are inverse-transpose transformed and normalized.
  Base-color textures/UV, material roughness, metalness, opacity,
  emissive and double-sided flags are carried. Source material support is
  deliberately limited to the captured standard-material channels (fail
  closed on unknown map/vertex features); lighting/rendering is not a
  pixel-parity promise. Static mesh joint IDs/pivots, where present, are
  retained separately from XYZ normals, with source matrices. They are
  metadata only; current import does not animate joints.
- `flightPhysicsSpec` / `fmVehicleOf` remains the whole-stage engineering
  authority: kg, N, s, physical diameter, original body, stage propellant
  and fairing ledgers, owner `fbMass` references at 3 fuel fractions for each
  stage with/without hood. C# validates all 36 mass/COM/pitch/roll samples.
  This is the owner's lumped mass model, not a full inertia tensor from
  geometry. RD-107 2 engines -> 8 visual chambers, RD-0110 1 -> 4; do not
  multiply the already-resolved thrust by number of mouths. The source
  visual layout does not establish which chamber belongs to which whole
  engine for engine-out behavior.
- `rcsNozzles` positions/exhaust directions are visual references only;
  no force, resource, flight or collision authority. Orbital snapshots have
  no resolved mass/inertia because no actual flight record is bound.
  Do not infer mass from material colors or geometric volume, or execute
  orbital burns on these assets yet.

I2 intentionally leaves all G0–G7h solvers, previous fixtures, and V4
career bridge unchanged. The I2 inspector is a static reconstruction; I3
binds current job/save data on disposable copies, I4 connects actual thermal
and dynamic part behavior, and I5 binds persistent mass/inertia and docking
state. This is not a basis to settle a career result yet.
