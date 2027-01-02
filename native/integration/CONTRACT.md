# I1 shared engineering snapshot contract v1

Generated (never hand-edit): `native/godot/integration/{manifest,engineering,thermal-reference}.ovdata`.
All three are UTF-8 JSON. To regenerate into an empty external destination:
```bash
node native/integration/export-engineering.cjs /path/to/clean-main /path/to/empty-output FULL_MAIN_COMMIT
```
Use a separate read-only worktree (no main checkout modifications), review
differences and update the generated triple together. Exporter refuses dirty
source, wrong pin or nonempty output. Main's exact module order and original
functions are evaluated with its Node test harness and actual mesh kits;
no personal career is read. File hashes pin source and relevant model
provenance; hashes of generated files detect mismatches, not cryptographic
authentication of a hostile author.

- **Manifest** protocol `ov-integration-manifest-v1`: commit, save version,
  exact SHA-256 of both generated files, counts.
- **Catalog** protocol `ov-engineering-catalog-v1`, schema 1: stable IDs for
  fuels, engines, bench parts, exterior parts and thermal materials/pieces,
  shields and canopies. Cross-links use main's same identifiers. Canonical
  physical fields name units explicitly; original source definitions preserved
  in `definition` / `sourcePhys` (game units, not assumed SI). Source engine
  t→kg, kN→N, degrees→rad, millions USD→USD; fuel price in millions per tonne
  →USD/kg; external mass t→kg and pressure tolerance kPa→Pa; thermal source
  values retain units specified directly in the owner code. Integer version
  describes browser data but does not imply save import capability.
- **RCS layouts** are actual resolved nozzle position and unit exhaust vector
  in the owner's source model frame for five reference craft; not a full
  coordinate conversion or thrust rating. Geometry, reference angles and
  acceleration documented in catalog. No force inferred from mouth radius.
- **Thermal reference** protocol `ov-thermal-reference-v1`: commit, catalog
  digest, ordered input columns time s, step s, altitude m, flux W/m², pressure
  Pa; cases contain owner-initialized pieces, original integrator air samples,
  material state, loss events, per-piece temperature samples and ending state.
  `HeatReference.cs` ports the actual heatRun step, comparing every sampled
  surviving temperature to 1e-7 °C absolute and checking loss order, reason,
  time, rounded temperature, altitude, mass, area, end and energy state.
  No claim of full reentry parity: trajectory, shield deployment/ablation,
  parachutes, aero loads/drag and career damage settlement are future I4 work.
- Native loader validates protocol, digest, units, counts, density/volume/tank
  computation, material/fuel/part links, and RCS vector norms. Any rejected
  snapshot is displayed as an error, not quietly loaded with stock values.
  Native flight and previous V4 bridge remain independent until accepted gates.

## Future envelope fields (proposal, not implemented)
I2 vehicle: source commit, catalog digest, vehicle/hull/durable part instance
IDs, geometry/material references, meter transforms + handedness, connection
graph, tank/engine IDs, dry mass, propellant mass and reference inertia, nozzles,
collision simplification and per-part thermal IDs. Distinguish derived,
estimated and canonical values.

I3 job: protocol revision, source commit, catalog and vehicle digest, browser
save version, immutable job ID, hull/mission IDs, initial state + frame/epoch,
frozen weather/failures, allowed program and expected result schema. Result:
same identity + input hash, solver revision, final/terminal state, measured
resource/failure/telemetry deltas, event log, explicit limitations. Browser
alone verifies and applies; unknown version/replay/tamper rejects without
mutation. Do not confuse plan IDs, physical instance IDs and career IDs.

I4 shared reference traces include heat flux, Mach, dynamic pressure, attitude,
material state, loss events and conservation checks. I5 state persistence
includes frame, epoch, position, velocity, orientation, angular velocity,
propellant by tank and docking graph. No native save writer before owner gate.
