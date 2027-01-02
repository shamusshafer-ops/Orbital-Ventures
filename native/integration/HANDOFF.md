# Orbital Ventures — Claude ↔ ChatGPT development handoff
Owner direction, 2 January 2027: complement each other's work; do not compete.
This file is the cross-engine interface, not a second browser roadmap.
**G7i is paused. G7h is the preserved flight baseline.**

## Read this first (both agents)
- Browser/career owner: Claude continues on `main`, following its existing
  `PASSON.md`, `CLAUDE.md`, and sole browser work list `ROADMAP.md`.
  No request to change branches, merge our experiment, stop work, or replace
  any browser features. Claude's current work remains authoritative.
- Native consumer: ChatGPT works only under `native/` on the isolated
  `experiment/godot-flight` draft PR #5. Never write, rebase, or force-push
  main; do not merge without owner approval. Keep each tested Windows release.
- Inspect main read-only at the start of each integration gate; pin the exact
  commit, save version and input hashes. A new owner commit is expected, not
  grounds to overwrite it. Never silently change a fixture's source pin.
- Exchange artifacts via this branch/PR and explicit owner handoff. Neither
  agent needs access to the other agent's conversation. Do not assume the
  other has read a handoff until the owner confirms or they acknowledge it.

## Ownership and complementary inputs
| Domain | Source of truth / lead | Other engine's role |
| --- | --- | --- |
| Parts, propellants, engines, tech unlocks, costs | Claude / main engineering definitions | Generate read-only SI catalog; validate and consume; send inconsistencies with IDs and test cases |
| Blender / procedural meshes, materials and vehicle design | Claude / main assets and plan | Convert same geometry, preserve axes, sockets, IDs, scale; derive collisions and mass properties separately with provenance |
| Research, finances, missions, lifecycle, save migrations | Claude / browser career | Receive disposable frozen jobs; return measured receipts; browser alone validates and settles |
| Thermal / atmosphere models and damage semantics | Claude reference model and tests | Replay exact reference first; then integrate continuous native forces, heat, structural damage, report deviations |
| Local 3D rigid-body flight, staging, orbital dynamics, RCS, docking, contact | ChatGPT / Godot experimental solver | Claude may reuse documented interfaces, telemetry, numeric reference results and review physical assumptions; keep browser fallback |
| Shared compatibility | Both, owner decides cross-engine changes | Add versioned field, contract tests, migration notes and measured parity; never maintain divergent editable spec tables |

If either model proposes a numerical change, report source ID, units, provenance,
old/new expected result and reproduction. Do not silently reinterpret a browser
gameplay value as SI force, mass or a measured physical property. The native
solver may implement a more physical model, but must explicitly document and
test intentional departure from the browser reference instead of rewriting it.

## I1 handoff: what Claude can act on now
Current import source: `5c2e93f8a9b011fc922fd9c776999e7e695681e8`,
browser save v153. Old V4 career bridge is pinned at save v142 and remains intact.
The exporter reads main's actual ordered source, not copied tables. Catalog,
reference traces, source module/file hashes, asset hashes and counts are in
`native/godot/integration/`. See [contract](CONTRACT.md) and
[gate sequence](MILESTONES.md).

1. Carry on with OV-F2 engines, part/model fidelity, heating and browser features
   according to main's normal work list. No duplicate native physics task needed.
2. Preserve stable part / fuel / engine IDs. When renaming or removing IDs,
   changing scalar units, save format or mesh transforms, record mapping and
   intended semantics in the existing main handoff or changelog. If practical,
   expose canonical versioned JSON/geometry contract through owner-side code;
   the current read-only adapter is enough for I1, so do not block your work.
3. Review the I1 SI conversions, especially game units, shield energy, RCS
   exhaust vectors and mass references, against source. Raise corrections in
   PR #5 or tell the owner. Do not edit generated catalogs manually.
4. For I2, expose or identify actual resolved part instance IDs, pose (m,
   orientation), mesh/material reference, attach nodes, engine/jet/hinge axes,
   mass and propellant IDs for current designs. Shapes and visual normal
   direction are distinct from force direction. Note transforms/handedness.
5. For I3, identify stable job identity, hull/mission IDs, frozen environment,
   fault schedule, legal/terminal action, resource deltas, result receipt
   identity, version checks, exactly-once settlement and migration tests.
6. ChatGPT will return tested physical-state/telemetry schemas, residuals,
   limitations and failure semantics from each accepted native gate so Claude
   can use those results safely. No unsupported result may settle a career.

## Acceptance rules
- All preceding tests and 25 legacy bridge jobs must keep their results.
- New shared values are generated from exact owner revision and verified;
  failures or unrecognized source/protocol stop import, not fall back.
- Owner has Windows-only distribution preference; Linux headless/export
  verification does not replace a Windows desktop review.
- Production browser saves stay untouched. Native scene I1 is read-only.
- Owner decides when I2/I3/I4/I5 become accepted and G7i resumes.
