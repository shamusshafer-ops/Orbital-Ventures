# I2 — current spacecraft and Blender asset integration — 2 January 2027

G7i remains paused at G7h. I2 inherits current reviewed owner main
`ff408161fbd5a8a16f6616670725a273dfe15d93`, save v154, and I1b predecessor `af1e97f`.
All changes confined to native/. No modifications to Claude's source, models,
engineering design, game HTML or production saves. User's current G7h/I1b
physics, all old vehicle packages and V4 disposable career are intact.

## Owner-resolved meshes, not substitute shapes

| Asset | Parts | Triangles | Mass at reference wet state |
| --- | ---: | ---: | ---: |
| RD-107 / RD-0110 · basic tank | 9 | 23,898 | 107,387.45 kg |
| RD-107 / RD-0110 · Al-Li isogrid | 9 | 23,898 | 103,123.14 kg |
| RD-107 / RD-0110 · exterior equipment | 13 | 26,442 | 124,088.40 kg |
| Crew capsule · 3 seats / carbon shield | 12 | 33,688 | unresolved — geometry only |
| Transfer pod · storable propulsion / solar wings | 9 | 21,420 | unresolved — geometry only |
| LEO station · four-module assembly | 7 | 207,966 | unresolved — geometry only |

Total: 59 assembly parts, 337,312 triangles,
472,418 vertices and 415 material surfaces across
six independent selectable assets. 4 surfaces
retain original packed joint IDs/pivots as metadata; no native joint animation.
Station is 207,966 triangles and not a collision mesh.

The adapter invokes the actual owner `cape3dVehicleMesh` from
`vehicleBuild/vehicleLayout`, the current `shipPlan/shipMesh` (whole
assembly cross-checked against each canonical row), and `stationPlan/stationMesh`.
Drawn geometry includes compiled Blender-derived ship/craft/outpost/fairing
and exterior kit pieces plus the owner's existing procedural shapes; no
invented geometry fills a missing model. Source kit hashes agree with I1b;
normals, triangle winding, physical anchors, stage ownership, color,
metallic/roughness, opacity/emissive/double-sided flags, source texture and
UV transforms retained. Current materials use only supported base channels;
lighting/rendering differs between engines. Metrics/bounds match within
0.1 mm. Station node origins validated against the owner's orbital transform.
Independent replay of owner `fbMass` across 36 combinations matched at
recorded precision (max mass error 0 kg,
COM error 0 m and pitch/roll error
0 kg·m² here). These are original
lumped reference properties, not a mesh-derived full tensor.

Basic/advanced rocket use the exact I1b stage/resolved design: 2 RD-107
whole engines / 8 visual chambers, 1 RD-0110 whole engine / 4 chambers.
Resolved first-stage vacuum totals 2,180 and 2,280 kN, not nameplate per-chamber
multiplication. The advanced tank reduces reference wet mass by
4,264.32 kg. Exterior variation uses actual
owner editor placement checks: side tank, opposing verniers and upper
recorder, 20,965.26 kg extra wet mass,
approx 0.457 m off-axis COM. Side tank includes resolved exterior fuel.
Nozzle and port axes +Y-up mesh frame, exhaust opposite thrust; owner
docking boxes retained verbatim, no collision/contact claim. Capsule and pod
each retain 16 visual RCS nozzles; no force or mass ratings inferred.

## Native inspector

Launch > Integration > I2 Current spacecraft / Blender assets.
Select six assets, orbit/zoom, top/reset, show/hide nozzle and COM/port
markers, inspect part pivots and isolate individual parts. For rockets,
select upper stack, show/hide fairing and change active-stage fuel fraction
to inspect the source mass ledger. All data read-only. The underlying
original flight/bridge is unchanged, no way to launch these new fixtures
or settle a career with them yet.

## Reproduction and verification

From a clean checkout of owner main pinned above, run `node build.js`
(ignored generated browser artifacts only) and then from the native branch:
```sh
node native/integration/export-i2.cjs /path/to/clean-main /path/to/empty-output native/godot/integration/engineering.ovdata
```
Node and `@napi-rs/canvas` are required (canvas used only for the source
textures). Seven generated asset/manifest files reproduced byte-identically.
Native `--i2-check` and `--i2-ui-check` validate the packaged data and inspector.
The source catalog export remains separate.

| Check | Result |
| --- | --- |
| Owner-source checks | 642/642 in 8 relevant suites |
| Source asset/case hashes and geometry | 6 imports, 7 repeated files |
| Semantic rejection | 9 invalid rehashed fixtures rejected |
| Mass, COM, pitch/roll inertia | 36 source-model references |
| I2 UI controls and read-only | Pass (headless) |
| Previous G0–G7h + I1b | 187 + 12 = 199 exact prior records |
| Prior career | 25 byte-identical receipts; all 6 permutations and fresh live native worker campaign |
| Release | Windows x64 PE, same PCK / Range.dll as tested Linux release; 8 I2 check/UI records identical |
| Desktop visual/interactive | Not run; X virtual display unavailable. Owner Windows review pending. |

## Hold points

Current static inspection assets do not become live native craft or collide
physically in I2. No generalized dynamic asset importer, current arbitrary
user-designed hull, actual flight mass for orbital craft, whole engine to
chamber assignment, articulated joints, actual aerodynamic surface forces
or validated collision shapes. Those require owner data and the I3–I5 gates.
No new render performance claims. Existing flight uses its original pinned
fixtures and production browser remains the sole career authority. See
[handoff](HANDOFF.md) for the specific requested owner mappings and
[contract](CONTRACT.md) for units, identities and layout.
