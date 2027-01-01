# Reference build and validation

[Study overview](README.md) · [Proposed milestones](ROADMAP.md)

## Recorded source

| Item | Planning reference |
|---|---|
| Review date | 31 December 2026 |
| HTML source | [b26d556cf59dd2d3e204f05d347694237e411afd](https://github.com/shamusshafer-ops/Orbital-Ventures/tree/b26d556cf59dd2d3e204f05d347694237e411afd) |
| Save layout | 141 at this commit |
| Review status | Source reviewed. G0 test run, native build, timings and owner playtest pending. |
| Historical context | [Project handoff at this revision](https://github.com/shamusshafer-ops/Orbital-Ventures/blob/b26d556cf59dd2d3e204f05d347694237e411afd/PASSON.md) |

At kickoff record the implementation branch's starting commit separately. Run the original and current references independently if they differ. Report any inherited failures including individual reruns. The earlier handoff describes an intermittent far-flight test and a skipped progression test. Check both at the revision used.

## First reproducible cases

Use the three lunar cases defined in [G1](ROADMAP.md) and the [original joint suite](https://github.com/shamusshafer-ops/Orbital-Ventures/blob/b26d556cf59dd2d3e204f05d347694237e411afd/tests/test-joints.js). Preserve the surface heights, craft definition, exact epoch, local velocity, leg state, controls and step durations. A folded or jammed leg must never count as locked. Collect results for all three before drawing conclusions about Godot.

## Evidence to retain per run

| Field | Record |
|---|---|
| Revision | HTML commit, experiment commit, save and exchange versions, asset revision |
| Environment | OS, engine, SDK, exporter, browser, graphics settings and hardware |
| Scenario | Case ID, starting state, input log, solver and timestep sequence |
| Result | Expected and observed grade, first discrepancy, event times, fuel, tilt and drift |
| Review | Test counts, failures, reruns, unmeasured items, owner observations and decision |

## Comparison criteria

The numbers below are **proposed starting targets**, with no benchmark results implied. Confirm them against repeated browser runs at G0. Use the same inputs, terrain, camera, scene complexity and elapsed simulation time. For deliberate changes in physics, report how the result differs and why.

| Check | Proposed acceptance target |
|---|---|
| Assembly and recording | Same part counts and identities. Socket and foot placement within 1 cm of the reference geometry. Playback events within one recorded step. |
| Touchdown | L1–L3 classifications correct on 10 consecutive repetitions each. No unexplained change of grade on slope, skid and lift-off cases. Report slide and tilt differences separately. |
| Ascent | Same event order. Stage times within one input step. Peak dynamic pressure within 2% and remaining propellant difference within 0.5% of starting propellant for matched flights. |
| Orbit | Same bound or unbound result. For matched Earth parking orbits, apoapsis and periapsis within 1 km. No unexplained impulse at time warp or frame changes. |
| Docking | Match the accepted and rejected approaches. Recenter with less than 1 cm of change in relative port position. Test near the capture threshold separately. |
| Career | No duplicate charge, payout, time advance or craft. No silent save conversion. Original career unchanged across all experiment runs. |
| Performance | Aim for 60 fps at 1920 × 1080 on the target desktop. Compare median and 95th-percentile frame time, worst hitch, load time, peak RAM and VRAM. Report actual values for each build. |

**Performance method.** Use the same target desktop for both builds and record its configuration locally. Compare Firefox with a Windows release export, outside the editor. Match graphics settings and frame caps. Run three 90-second trials after warm-up, plus a cold startup. Repeat a scripted descent during each trial. Check both 1366 × 768 and 1920 × 1080 for readable instruments. Repeat the simulation with rendering capped at 30 and 60 fps to catch frame-dependent outcomes.

## Code and test references


The paths below refer to the [reviewed source tree](https://github.com/shamusshafer-ops/Orbital-Ventures/tree/b26d556cf59dd2d3e204f05d347694237e411afd). Source names are under `src/` and test names under `tests/`. Existing tests provide scenarios for the native build. They do not execute C# directly.

| Area | Source | Start with these tests |
|---|---|---|
| Browser release | `build.js` at root and `shell.html` | `test-build-parity.js`, `test-offline-build.js` |
| Moon landing | `ground.js`, `touch.js`, `joints.js`, `relief.js` | `test-joints.js`, `test-ground.js`, `test-relief.js`, `test-rise.js` |
| Construction | `hangar-build.js`, `vehicle-mesh.js`, `steering.js` | `test-hangar-build.js`, `test-steering.js`, `test-flight3d-vehicle-sync.js` |
| Ascent | `flight-model.js`, `flight-body.js`, `hand.js`, `separation.js` | `test-flight-model.js`, `test-hand.js`, `test-separation.js` |
| Orbit | `launch-orbit.js`, `orbit-fly.js`, `orbit-dock.js` | `test-launch-orbit.js`, `test-orbit-dock.js`, `test-refuel.js` |
| Career | `sim.js`, `save.js`, `ledger.js`, `delegation.js` | `test-save.js`, `test-save-ring.js`, `test-save-slots.js`, `test-finance-ledger.js` |
