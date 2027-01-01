# G4a — the rocket lab

**1 January 2027 · vehicle import and preflight inspection; owner review before G4b.** The owner verified G3 on Windows and enjoyed the landing bounce. G3's three physics modes have been retained without changing their calculations. This phase imports the first two-stage satellite launcher from the current hangar; it does not fly an ascent yet.

The source for this phase is [01c229d](https://github.com/shamusshafer-ops/Orbital-Ventures/tree/01c229da6d460ff7797189dfcfc7f46462d09f23), main at G4a kickoff. The original reference tests and G3 terrain remain pinned to their original revision. No edits or merges into main or Claude's handoff. The draft branch contains only native study code/data.

## Try the build

Extract everything to a fresh directory. Run RocketLab.exe. The first view shows the real two-stage first_sat stack, as configured in tests/test-hand.js: six kerolox_mk1 engines using 95 t on the first stage and one hyper_storable using 14 t on the upper stage. The game resolves its dry mass, payload and fairing mass; these are not guessed mass values. A second case, **Asymmetric equipment test**, is the same rocket with one large side tank, two vernier engines and a flight data recorder, fixed using the original outside editor placement rules. It is a constructed stress-test design, NOT a saved player vehicle.

- Right-mouse drag orbits the camera; mouse wheel zooms; C cycles overall, engines, and stage joint views.
- Stage-gap slider pulls the upper stage away vertically for inspection; separation ring stays with the lower stage. This is a view transformation only, not a staging simulation.
- F opens/closes the fairing halves to see the payload. The **Fairing attached** toggle changes both visibility and the mass ledger. F alone changes the presentation, not mass.
- Choose Full stack / stage 1 or Upper stage only. Use the active stage fuel slider to see the resolved mass, center of mass, TWR, and hardware available to steer, without actually burning fuel. Amber COM is based on the intact configuration; hidden during an exploded full-stack view. Cyan markers indicate nozzle thrust axes and external attachment pivots. The ruler refers to the assembled full stack.
- Load package accepts a local .ovvehicle export, not a career save. The example custom design file and its exported package in the Windows ZIP can be loaded with this button. Reset with R. Esc exits.
- Use G3 Lunar flight to return to the existing lunar range, and Rocket lab in that range to come back. Command-line modes `-- --g3`, `-- --g2` and `-- --g01` remain available; `-- --benchmark` continues to run the G3 checks.

## What is measured

| Metric | first_sat | Asymmetric fixture |
|---|---:|---:|
| Physical height | 29.268 m | 29.268 m |
| Core tank diameter | 3.399 m | 3.399 m |
| Stage joint top above pad | 16.389 m | 16.389 m |
| Launch mass | 130,967.636 kg | 155,162.135 kg |
| Full-fuel COM height | 9.924 m | 9.721 m |
| Lateral COM offset | 0.000 m | 0.443 m |
| First/upper stage nozzles | 6 / 1 | 6 / 1 |
| Major pieces (including fairing and payload) | 9 | 13 |
| Triangles | 20,378 | 22,922 |

The first stage's reference SL thrust is 2,462.4 kN; upper-stage vacuum thrust is 114 kN. Engines and their nozzle direction, positions and radius came from the actual hangar draw calls. Flight physics fields came from flightPhysicsSpec, fmVehicleOf, and steerBody. The native mass routine independently translates fbMass (including the source's simplifying assumptions). It matches all 12 states per vehicle (two stages × three fill levels × attached/removed fairing) to within 0.1 g mass, 0.01 mm COM and 0.01 kg·m² inertia, at the precision of exported data and displayed vector floats. The 44 cm offset is substantial; the static gimbal calculation displayed is only a rough thrust/lever-arm comparison, not a prediction of dynamic stability or a validated flight verdict. Vernier, fin and jet hardware are listed as in the actual game; their time-varying forces are G4b/G4c work.

## Physical scale and mesh

The original cape3dVehicleMesh uses VEHICLE_SCALE=3. G4a exports the actual mesh tree, converts every world vertex/translation and scale to physical metres exactly once, preserves source material/UVs, flips triangle winding for Godot and retains two separate stage groups, ring, payload, and fairing halves. Outside kit geometry is re-based to the actual attachment origin, with the original attachment matrix stored separately. The source layout, nozzle calls, source group ownership and mass properties are independently recorded. The imported surface bounds match source bounds within 0.1 mm; stage joint and distinct nozzle positions match the layout. The slightly wider visible cylinder edges than nominal tank diameter are real drawn trim, not a scale change. Both fixture exports were repeated and compared byte for byte.

The original game generates its rocket textures using Canvas2D. The exporter uses the game's own drawing routines and a real Node canvas adapter to generate PNGs, not a screenshot or an approximation with hand-drawn geometry. Font/raster details can differ from a live browser; native illumination/material response also differs. The separate Blender preview visualizes the exported geometry and textures, not a live Godot/HTML screenshot. No in-game graphical rendering comparison was possible in the headless execution environment.

## Scope and safety

This is currently a two-stage liquid, uncrewed first_sat test on an artificial pad, not an ascent scene. No real-flight collision bodies have been enabled; no aerodynamic integration, stage impulse, propellant consumption over time, engine failure, fairing release in flight, time warp, orbit, or career handoff. The two independent stages are assembled scene roots; splitting them in the inspector does not release physics bodies or consume mass. Drop tanks, boosters, crewed vehicles and transfer stages are not yet supported by this importer. External geometry uses the actual game attachments. A user-supplied design was not available, so an extra independently generated compatible variant was used to test the package importer. User designs can be supplied as compatible JSON using the sample below, or the owner can share their design for extraction later. The exporter uses the test harness's all-research-unlocked sandbox, not the player's research/career; arbitrary saves are deliberately not loaded. No string from a loaded package is executed.

## Reproduce

Godot 4.8 .NET, .NET 10 SDK and matching export templates from G3. Node 24 and the real Canvas2D adapter `@napi-rs/canvas` are needed for recapture. From the experiment root:

```sh
git worktree add --detach ../ov-g4-start 01c229da6d460ff7797189dfcfc7f46462d09f23
(cd ../ov-g4-start && node build.js && node --check build/game.js)
node native/reference/export-g4a.cjs ../ov-g4-start ../g4-new
diff -qr native/godot/vehicles ../g4-new
node native/reference/verify-g4a.cjs
node native/reference/export-g4a.cjs ../ov-g4-start ../custom-new native/reference/example-g4a-design.json
# Optional offline review:
blender -b -t 4 --factory-startup -P native/reference/render-g4a.py -- "$PWD/native/godot/vehicles" "$PWD/rocket-preview.png"
cd native/godot
dotnet build Range.csproj
godot --headless --editor --import --path .
godot --headless --path . -- --g4a-check
godot --headless --path . -- --g4a-check-package "$PWD/../../../custom-new/custom.ovvehicle"
godot --headless --fixed-fps 200 --path . -- --benchmark
godot --headless --path . -- --g2 --smoke-test
godot --headless --path . -- --g01 --smoke-test
```

The source exporter refuses a nonpinned or dirty source checkout, invalid editor attachments, nonmatching stage counts or unsupported stage types. The package reader checks revision, schema, limits, stage ledger, IDs, surfaces, physical bounds, native mass states and nozzle data. The bundled fixture SHA-256 is checked; a modified mass ledger intentionally fails import. Custom packages are validated for structural/numerical consistency rather than provenance authenticity; the importer cannot authorize a campaign result.

## Validation results

[Full check evidence](evidence/01c229d/g4a-checks.json). Editor and Linux release checks and the Windows PCK hosted on Linux match exactly. Both x64 exports completed; the managed libraries are byte-identical. All 15 G3 benchmark records match the previous G3 release byte-for-byte, G2 still passes all 1,428 samples, and G0–G1 still passes six cases and the Jolt gravity probe. The custom design package passed; a deliberately inconsistent mass ledger failed. Windows PE architecture and bundled runtime dependencies were verified. Live Windows visuals and performance still need owner review.

## Owner review

1. Launch the Windows build, compare both cases, view engines, open/close the fairing and stage gap. Change fuel level and observe COM. Load Examples/custom.ovvehicle.
2. Click G3 Lunar flight and confirm normal controls and bounce remain. Note any visual discrepancies and desktop performance.
3. Approve G4b ascent and stage separation after you are satisfied with dimensions and geometry. G4b will add forces, thrust, atmosphere, wind, guidance, and independent staged bodies one at a time; G5 will add orbital continuation and docking. Do not merge into main.
